// Run the app with npm run dev, then node tools/check-world.cjs.
// Test-only dependency: playwright-core with Chromium installed. CHROMIUM_PATH selects a system Chromium.
const assert = require('node:assert/strict')
const { chromium, devices } = require('playwright-core')
const url = process.env.ATLAS_URL || 'http://127.0.0.1:5173/'
const route = ['Chiang Rai', 'Chiang Mai', 'Mae Hong Son']
const pose = () => {
  const { center, distance, yaw, pitch } = window.thaiCiv.state()
  return [...center, distance, yaw, pitch]
}
async function waitForMap(page, mode) {
  await page.waitForFunction((mode) => window.thaiCiv && document.body.dataset.mapMode === mode, mode, {
    timeout: 60000,
  })
}
async function checkCountry(page) {
  const report = await page.evaluate(async () => {
    const geo = await (await fetch('./data/geo.json')).json()
    const geometries = [...geo.provinces, geo.countries.find((country) => country.code === 'THA')]
    const outerRings = geometries.flatMap(({ geometry }) =>
      geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map((poly) => poly[0]),
    )
    const rect = document.querySelector('.atlas-canvas').getBoundingClientRect()
    const points = outerRings.flat().map(([lon, lat]) => window.thaiCiv.project(lon, lat))
    return {
      fit: window.thaiCiv.state().fittingCountry,
      provinces: geo.provinces.length,
      allVisible: points.every((p) => p.visible && p.x >= 0 && p.x <= rect.width && p.y >= 0 && p.y <= rect.height),
      heightShare: (Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y))) / rect.height,
    }
  })
  assert.equal(report.provinces, 77)
  assert.ok(report.fit && report.allVisible, 'The complete national extent, including islands, must fit on entry')
  assert.ok(report.heightShare > 0.5, 'The country must occupy the map')
  assert.equal(await page.locator('#zoom-value').textContent(), '100%')
}
async function checkNationalBanner(page, press, touch) {
  await press('#lenses [data-key="population"]')
  const banner = page.locator('.province-plaque[data-tier="country"][data-id="50"]')
  await banner.waitFor()
  // Banners are drawn overlays. Exercise their map hit regions with an actual tap.
  const rect = await banner.boundingBox()
  await touch(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.waitForFunction(() => document.querySelector('#province-name').textContent === 'Chiang Mai')
  assert.ok(await page.locator('#dossier-content').isVisible())
  assert.match(await banner.locator('.plaque-pop').textContent(), /[KM]/)
  assert.match(await banner.getAttribute('aria-label'), /Chiang Mai Province/)
  assert.equal(await banner.locator('.plaque-ledger').count(), 0)
  await press('#map-nav')
  await press('#lenses [data-key="terrain"]')
  await page.waitForFunction(() => window.thaiCiv.state().fittingCountry)
}
async function visitLandmarks(page, press) {
  for (const id of ['wat-arun', 'wat-chaiwatthanaram']) {
    const before = await page.evaluate(pose)
    await press('#almanac-btn')
    await press('#discover-nav')
    await press('button[data-action="visit"][data-place-id="' + id + '"]')
    await page.waitForFunction((id) => window.thaiCiv.diagnostics().visitId === id, id)
    const close = await page.evaluate(pose)
    assert.ok(Math.hypot(close[0] - before[0], close[1] - before[1]) > 0.003)
    await press('#zoom-in')
    await page.waitForFunction((d) => window.thaiCiv.state().distance < d, close[2])
    await press('#discover-visit [data-action="return"]')
    await page.waitForFunction((p) => {
      const s = window.thaiCiv.state()
      return [...s.center, s.distance, s.yaw, s.pitch].every((n, i) => Math.abs(n - p[i]) < 1e-6)
    }, before)
  }
}
async function minimap(page, touch, province) {
  const map = page.locator('#kingdom-overview'),
    toggle = page.locator('#minimap-toggle')
  if (!(await map.isVisible())) await toggle.click()
  const [lon, lat] = province.capital
  const b = await map.boundingBox(),
    factor = Math.cos(Math.PI / 12),
    k = Math.min(b.width / (10.6 * factor), b.height / 16.9)
  await touch(b.x + b.width / 2 + (lon - 101.25) * k * factor, b.y + b.height / 2 - (lat - 13) * k)
  if ((await toggle.getAttribute('aria-expanded')) === 'true') await toggle.click()
  await page.waitForFunction(
    ({ lon, lat, precision }) => {
      const [x, y] = window.thaiCiv.state().center
      return Math.hypot(x - lon, y - lat) < precision
    },
    { lon, lat, precision: 1.8 / k },
  )
}
// Locate a visible piece of real terrain beside each provincial capital. City banners are excluded.
function onTerrain([lon, lat]) {
  const c = document.querySelector('#map .atlas-canvas'),
    r = c.getBoundingClientRect()
  const labels = [...document.querySelectorAll('.world-map-label:not([hidden])')].map((e) =>
    e.getBoundingClientRect(),
  )
  for (const step of [0, 0.035, 0.07, 0.11, 0.16])
    for (const [dx, dy] of [
      [0.2, 0.6],
      [0, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
      [-1, -1],
      [1, 1],
    ]) {
      const ll = [lon + dx * step, lat + dy * step],
        p = window.thaiCiv.project(...ll),
        x = r.x + p.x,
        y = r.y + p.y
      if (!p.visible || document.elementFromPoint(x, y) !== c) continue
      if (labels.some((b) => x > b.left - 5 && x < b.right + 5 && y > b.top - 5 && y < b.bottom + 5))
        continue
      const ground = window.thaiCiv.groundAt(p.x, p.y)
      if (ground && Math.hypot(ground[0] - ll[0], ground[1] - ll[1]) < 0.022) return [x, y]
    }
  return null
}
async function expedition(page, press, touch) {
  const provinces = await page.evaluate(
    async () => (await (await fetch('./data/provinces.json')).json()).provinces,
  )
  await press('#adventure-open')
  await press('.side-expeditions')
  await press('[data-route="highlands"]')
  for (const [index, name] of route.entries()) {
    await press('.exp-primary[data-exp="close"]')
    const province = provinces.find((p) => p.name === name)
    // Move from the country view to playable regional terrain using the ordinary camera controls.
    const distance = await page.evaluate(() => window.thaiCiv.state().distance)
    const steps = Math.ceil(Math.log(distance / 250) / Math.log(1.32))
    for (let step = 0; step < steps; step++) await press('#zoom-in')
    await minimap(page, touch, province)
    // Separate geographic guesses from the camera's 400 ms double-tap gesture.
    await page.waitForTimeout(450)
    const coords = await page.waitForFunction(onTerrain, province.capital)
    await touch(...(await coords.jsonValue()))
    const status = page.locator(index === 2 ? '.exp-score' : '.exp-status')
    await page
      .waitForFunction((n) => document.querySelector('#province-name').textContent === n, name, {
        timeout: 5500,
      })
      .catch(async () => {
        throw Error(
          'Map tap expected ' +
            name +
            ' but selected ' +
            (await page.locator('#province-name').textContent()),
        )
      })
    await status.waitFor()
    assert.match(await status.textContent(), new RegExp(String((index + 1) * 100)))
  }
  assert.match(await page.locator('.exp-score').textContent(), /Personal best 300/)
  await page.goto(url)
  await waitForMap(page, 'webgl')
  await press('#almanac-btn')
  await press('#exp-nav')
  assert.match(await page.locator('.exp-score').textContent(), /Personal best 300/)
}
async function profile(browser, mobile, fallback = false) {
  const viewport = mobile ? { width: 915, height: 412 } : { width: 1440, height: 900 }
  const ctx = await browser.newContext({
    ...(mobile ? devices['Pixel 7'] : {}),
    viewport,
    screen: viewport,
    reducedMotion: 'reduce',
    deviceScaleFactor: mobile ? 2 : 1,
  })
  try {
    if (fallback)
      await ctx.addInitScript(() => {
        const native = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind.includes('webgl') ? null : native.call(this, kind, ...args)
        }
      })
    const page = await ctx.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const press = (selector) => (mobile ? page.locator(selector).tap() : page.locator(selector).click())
    const touch = (x, y) => (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    await page.goto(url)
    await waitForMap(page, fallback ? 'canvas' : 'webgl')
    await checkCountry(page)
    await checkNationalBanner(page, press, touch)
    if (fallback) {
      await press('#almanac-btn')
      await press('#discover-nav')
      await press('button[data-action="visit"][data-place-id="wat-arun"]')
      assert.match(
        await page.locator('#discover-visit .visit-place small').textContent(),
        /map (pin|view)/i,
      )
      assert.equal(await page.locator('#discover-visit strong').textContent(), 'Wat Arun')
      assert.equal(
        await page
          .locator('#map canvas')
          .first()
          .evaluate((c) => !!c.getContext('2d')),
        true,
      )
    } else {
      const verified = await page.evaluate(() => {
        const d = window.thaiCiv.diagnostics(),
          gl = document.querySelector('.atlas-canvas').getContext('webgl2')
        return { version: gl.getParameter(gl.VERSION), ...d }
      })
      assert.match(verified.version, /WebGL 2/)
      assert.equal(verified.camera, 'PerspectiveCamera')
      assert.ok(verified.drawCalls > 0 && verified.triangles > 0)
      await visitLandmarks(page, press)
      await expedition(page, press, touch)
    }
    assert.deepEqual(errors, [])
    console.log(
      fallback
        ? 'Canvas fallback and visit passed'
        : (mobile ? 'Android' : 'Desktop') +
            ' WebGL, landmark return and 300-point map expedition passed',
    )
  } finally {
    await ctx.close()
  }
}
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    await profile(browser, false)
    await profile(browser, true)
    await profile(browser, true, true)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
