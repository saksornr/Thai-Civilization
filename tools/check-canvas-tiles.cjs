// Verify terrain tiles through the normal lightweight map, including worker errors and touch zoom.
const assert = require('node:assert/strict')
const { chromium, devices } = require('playwright-core')
const url = process.env.ATLAS_URL || 'http://127.0.0.1:5173/'

async function openCanvas(browser, fallback) {
  const context = await browser.newContext({
    ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
  })
  await context.addInitScript(fallback => {
    localStorage.setItem('thaiciv-renderer', 'canvas')
    const workers = new WeakMap()
    const bitmaps = new WeakMap()
    const log = window.tileCheck = { requests: [], drawn: [], fallbackDraws: 0 }
    class TrackedWorker extends Worker {
      constructor(url, options) {
        super(url, options)
        workers.set(this, String(url).endsWith('/terrain-tile-worker.js'))
      }
      postMessage(data, ...options) {
        if (workers.get(this) && data.job) log.requests.push(data)
        return super.postMessage(data, ...options)
      }
      set onmessage(handler) {
        super.onmessage = event => {
          const { bitmap, job } = event.data
          if (!workers.get(this) || !bitmap) return handler(event)
          bitmaps.set(bitmap, job)
          if (!log.firstJob) {
            log.firstJob = job
            log.deliver = () => {
              handler(event)
              log.firstBitmapReleased = bitmap.width === 0
            }
          } else handler(event)
        }
      }
    }
    window.Worker = fallback ? class {
      constructor() { throw new Error('Worker disabled for the fallback check') }
    } : TrackedWorker
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas.classList.contains('atlas-canvas')) {
        if (bitmaps.has(image)) log.drawn.push(bitmaps.get(image))
        if (image instanceof HTMLCanvasElement && image !== this.canvas) log.fallbackDraws++
      }
      return drawImage.call(this, image, ...args)
    }
  }, fallback)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/api/conditions**', route => route.abort())
  await page.route('https://*.open-meteo.com/**', route => route.abort())
  await page.goto(url)
  await page.waitForFunction(() => window.thaiCiv && document.body.dataset.mapMode === 'canvas')
  await page.locator('#search-btn').tap()
  await page.getByRole('button', { name: 'Open Bangkok on the map', exact: true }).tap()
  return { page, context, errors }
}

async function checkWorker(browser) {
  const { page, context, errors } = await openCanvas(browser, false)
  try {
    await page.waitForFunction(() => window.tileCheck.firstJob)
    await page.locator('#layers-btn').tap()
    await page.locator('#layer-menu [data-layer="relief"]').uncheck()
    await page.evaluate(() => window.tileCheck.deliver())
    await page.waitForFunction(() => window.tileCheck.drawn.length > 0)
    const { requests, drawn, firstJob, firstBitmapReleased } = await page.evaluate(() => window.tileCheck)
    assert.ok(firstBitmapReleased, 'The bitmap made under the old layers is released')
    assert.ok(requests.some(job => job.layers.relief === false), 'The worker receives the updated layer')
    assert.ok(drawn.every(job => job.generation !== firstJob.generation), 'No stale bitmap is painted')
    assert.deepEqual(errors, [])
    console.log('The Canvas worker paints the current layer and releases stale bitmaps')
  } finally { await context.close() }
}

async function checkFallbackAndResolution(browser) {
  const { page, context, errors } = await openCanvas(browser, true)
  try {
    await page.waitForFunction(() => window.tileCheck.fallbackDraws > 0)
    const canvas = page.locator('.atlas-canvas')
    const box = await canvas.boundingBox()
    const fullWidth = await canvas.evaluate(el => el.width)
    assert.equal(fullWidth, Math.round(box.width * 2))
    const cdp = await context.newCDPSession(page)
    const x = box.x + box.width / 2, y = box.y + box.height * 0.44
    const fingers = span => [-1, 1].map((side, i) => ({
      x: x + side * span / 2, y, id: i + 1, radiusX: 4, radiusY: 4,
    }))
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', fingers(60))
    let softened = false
    for (let span = 66; span <= 108; span += 6) {
      // Space movement across slow frames while the two fingers are still down.
      await page.waitForTimeout(43)
      await touch('touchMove', fingers(span))
      softened ||= await canvas.evaluate((el, full) => el.width < full, fullWidth)
    }
    await touch('touchEnd', [])
    assert.ok(softened, 'A slow pinch uses a smaller backing buffer')
    await page.waitForFunction(full => document.querySelector('.atlas-canvas').width === full, fullWidth)
    assert.deepEqual(errors, [])
    console.log('Canvas fallback paints detail and restores full resolution after a slow pinch')
  } finally { await context.close() }
}

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-unsafe-swiftshader'],
  })
  try {
    await checkWorker(browser)
    await checkFallbackAndResolution(browser)
  } finally { await browser.close() }
})().catch(error => {
  console.error(error)
  process.exitCode = 1
})
