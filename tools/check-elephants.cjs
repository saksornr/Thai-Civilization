// Run against the local preview with Playwright Core and Chromium installed.
const assert = require('node:assert/strict')
const { readFile, mkdir } = require('node:fs/promises')
const { resolve } = require('node:path')
const { chromium, devices } = require('playwright-core')
const url = process.env.ATLAS_URL || 'http://127.0.0.1:5173/'
const output = process.env.ATLAS_SCREENSHOTS
const cities = ['Bangkok', 'Chiang Mai', 'Khon Kaen', 'Ubon Ratchathani', 'Phuket', 'Songkhla']
const modes = ['webgl', 'canvas']
const viewports = [[1440, 900], [390, 844], [844, 390]]
const getTroop = page => page.evaluate(() => window.thaiCiv.troop())
const waitForMode = (page, mode) => page.waitForFunction(mode =>
  window.thaiCiv && document.body.dataset.mapMode === mode, mode)

async function open(browser, mode, [width, height], reducedMotion = 'reduce') {
  const mobile = width < 1000
  const context = await browser.newContext({
    ...(mobile ? devices['Pixel 7'] : {}),
    viewport: { width, height }, reducedMotion,
  })
  await context.addInitScript(mode => localStorage.setItem('thaiciv-renderer', mode), mode)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/api/conditions**', route => route.abort())
  await page.route('https://*.open-meteo.com/**', route => route.abort())
  await page.goto(url)
  await waitForMode(page, mode)
  return { page, context, errors, mobile }
}

async function search(page, city) {
  await page.locator('#search-btn').click()
  await page.getByRole('button', { name: 'Open ' + city + ' on the map', exact: true }).click()
}

async function chooseCell(page, cells, centerOf) {
  return page.evaluate(points => {
    const canvas = document.querySelector('.atlas-canvas')
    const bounds = canvas.getBoundingClientRect()
    for (const { cell, point } of points) {
      const projected = window.thaiCiv.project(...point)
      const x = bounds.left + projected.x
      const y = bounds.top + projected.y
      if (projected.visible && document.elementFromPoint(x, y) === canvas) return { x, y, cell }
    }
    return null
  }, cells.map(cell => ({ cell, point: centerOf(cell) })))
}

async function capture(page, name) {
  if (output) await page.screenshot({ path: resolve(output, name + '.jpg'), quality: 88 })
}

async function verifyMovement(browser, mode, size, cells, centerOf) {
  const { page, context, errors, mobile } = await open(browser, mode, size)
  const tap = ({ x, y }) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
  const arrive = cell => page.waitForFunction(({ q, r }) => {
    const state = window.thaiCiv.troop()
    return !state.moving && state.cell.q === q && state.cell.r === r
  }, cell, { timeout: 7000 })
  async function move(candidates) {
    // Leave time between adjacent country-scale taps. A rapid double tap is a camera gesture.
    await page.waitForTimeout(425)
    const spot = await chooseCell(page, candidates, centerOf)
    assert.ok(spot, 'A route destination is clear of the HUD')
    await tap(spot)
    await arrive(spot.cell).catch(async error => {
      throw new Error('Expected ' + JSON.stringify(spot.cell) + ' but got ' + JSON.stringify(await getTroop(page)), { cause: error })
    })
    return spot.cell
  }
  try {
    const camp = await getTroop(page)
    assert.equal(camp.selected, false)
    await page.getByRole('button', { name: 'Elephants', exact: true }).click()
    await page.waitForFunction(() => window.thaiCiv.troop().selected &&
      !window.thaiCiv.state().fittingCountry)
    assert.deepEqual((await getTroop(page)).cell, camp.cell)
    await page.waitForFunction(() => document.querySelector('#elephant-orders').textContent.includes('destination'))
    if (!mobile) {
      for (let i = 0; i < 3; i++) await page.locator('#zoom-in').click()
      await capture(page, mode + '-elephant-camp')
      for (let i = 0; i < 3; i++) await page.locator('#zoom-out').click()
    }
    await move(cells.nearCamp)
    // Fit leaves movement mode active and places both coastal rings in view.
    await page.locator('#zoom-reset').click()
    await page.waitForFunction(() => window.thaiCiv.state().fittingCountry)
    await move(cells.first)
    assert.equal((await getTroop(page)).wet, 1)
    const coastal = await move(cells.second)
    assert.equal((await getTroop(page)).wet, 1)
    if (output && !mobile) {
      await page.locator('#elephants-btn').click()
      for (let i = 0; i < 3; i++) await page.locator('#zoom-in').click()
      await capture(page, mode + '-elephant-swimming')
      await page.locator('#zoom-reset').click()
    }
    await page.waitForTimeout(425)
    const deep = await chooseCell(page, cells.deep, centerOf)
    assert.ok(deep, 'A deep-water hex is clear of the HUD')
    await tap(deep)
    await page.waitForFunction(() => /up to two hexes/.test(window.thaiCiv.troop().message))
    assert.deepEqual((await getTroop(page)).cell, coastal)
    await move(cells.shore)
    assert.equal((await getTroop(page)).wet, 0)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !window.thaiCiv.troop().selected)
    await search(page, 'Phuket')
    assert.equal(await page.locator('#province-name').textContent(), 'Phuket')
    assert.deepEqual(errors, [])
    console.log(mode, size.join('×'), 'tap movement, both swim rings, deep-water rejection and return to shore passed')
  } finally { await context.close() }
}

async function verifySwitch(browser, cells, centerOf) {
  const { page, context, errors } = await open(browser, 'canvas', viewports[0], 'no-preference')
  try {
    await page.locator('#elephants-btn').click()
    await page.waitForFunction(() => !document.querySelector('.elephant-sprites').hidden)
    const idle = await page.locator('.elephant-sprites').evaluate(node => node.toDataURL())
    await page.waitForFunction(idle => document.querySelector('.elephant-sprites').toDataURL() !== idle, idle)
    const camp = (await getTroop(page)).cell
    const canvas = page.locator('.atlas-canvas')
    // Keep all five key events in one frame so the overlay still has the old pose.
    await canvas.evaluate(node => {
      node.focus()
      for (const key of [...Array(4).fill('ArrowRight'), 'Enter'])
        node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    })
    await page.waitForFunction(({ q, r }) => {
      const { destination } = window.thaiCiv.troop()
      return destination.q !== q || destination.r !== r
    }, camp)
    // Send a longer order so the journey continues during lazy WebGL startup.
    await page.locator('#zoom-reset').click()
    await page.waitForTimeout(440)
    const spot = await chooseCell(page, cells.second, centerOf)
    assert.ok(spot)
    await page.mouse.click(spot.x, spot.y)
    const ordered = await getTroop(page)
    assert.equal(ordered.moving, true)
    assert.deepEqual(ordered.destination, spot.cell)
    await page.locator('#layers-btn').click()
    await page.locator('#lightweight-btn').click()
    await waitForMode(page, 'webgl')
    const switched = await getTroop(page)
    assert.equal(switched.selected, true)
    assert.deepEqual(switched.destination, ordered.destination)
    assert.notDeepEqual(switched.point, ordered.point, 'The same journey progresses across the switch')
    if (!await page.locator('#lightweight-btn').isVisible()) await page.locator('#layers-btn').click()
    await page.locator('#lightweight-btn').click()
    await waitForMode(page, 'canvas')
    assert.deepEqual((await getTroop(page)).destination, ordered.destination)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.keyboard.press('Escape')
    assert.equal((await getTroop(page)).selected, false)
    await page.locator('#elephants-btn').click()
    await page.locator('#adventure-open').click()
    await page.locator('.side-expeditions').click()
    await page.locator('[data-route="highlands"]').click()
    assert.equal((await getTroop(page)).selected, false)
    assert.equal(await page.locator('#elephants-btn').isDisabled(), true)
    assert.deepEqual(errors, [])
    console.log('Idle animation, keyboard ordering, renderer switching and expedition priority passed')
  } finally { await context.close() }
}

async function photographCities(browser, mode) {
  const { page, context, errors } = await open(browser, mode, viewports[0])
  try {
    for (const city of cities) {
      await search(page, city)
      for (let i = 0; i < 3; i++) await page.locator('#zoom-in').click()
      await page.waitForTimeout(500)
      await capture(page, mode + '-' + city.toLowerCase().replaceAll(' ', '-'))
      await page.locator('#map-nav').click()
    }
    assert.deepEqual(errors, [])
  } finally { await context.close() }
}

async function main() {
  const { centerOf, createElephantGrid, distance, hexFor } = await import('../elephant-grid.js')
  const geo = JSON.parse(await readFile(resolve(__dirname, '../data/geo.json'), 'utf8'))
  const grid = createElephantGrid(geo)
  const camp = grid.nearestLand(103.49675, 15.26658)
  const cells = { nearCamp: [], shore: [], first: [], second: [], deep: [] }
  const phuket = hexFor(98.39, 7.88)
  for (let q = camp.q - 1; q <= camp.q + 1; q++) for (let r = camp.r - 1; r <= camp.r + 1; r++) {
    const cell = { q, r }
    if (distance(cell, camp) === 1 && grid.kind(cell) === 'land') cells.nearCamp.push(cell)
  }
  for (let dr = -2; dr <= 2; dr++) for (let dq = -5; dq <= 3; dq++) {
    const cell = { q: phuket.q + dq, r: phuket.r + dr }
    if (grid.kind(cell) === 'foreign') continue
    const key = ['shore', 'first', 'second'][grid.shoreDistance(cell)] ?? 'deep'
    cells[key].push(cell)
  }
  for (const values of Object.values(cells)) assert.ok(values.length)
  for (const cell of [...cells.first, ...cells.second]) {
    const route = grid.route(camp, cell)
    assert.ok(route && route.every(grid.passable))
    assert.ok(route.slice(1).every((cell, i) => distance(cell, route[i]) === 1))
    assert.ok(grid.route(cell, camp)?.every(grid.passable))
  }
  assert.ok(cells.deep.every(cell => grid.route(camp, cell) === null))
  const foreign = hexFor(104.9, 16.55)
  assert.equal(grid.kind(foreign), 'foreign')
  assert.equal(grid.route(camp, foreign), null)

  if (output) await mkdir(output, { recursive: true })
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    if (output) for (const mode of modes) await photographCities(browser, mode)
    for (const mode of modes) for (const size of viewports) await verifyMovement(browser, mode, size, cells, centerOf)
    await verifySwitch(browser, cells, centerOf)
  } finally { await browser.close() }
}
main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
