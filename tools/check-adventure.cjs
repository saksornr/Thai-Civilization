// Run with --routes-only for the offline route and challenge checks.
const assert = require('node:assert/strict')
const { readFile, writeFile } = require('node:fs/promises')
const { join } = require('node:path')

async function verifyRoutes() {
  const { routes, adventureLandmarks } = await import('../adventure-routes.js')
  const { culturePlaces } = await import('../culture-places.js')
  const { createElephantGrid, keyOf } = await import('../elephant-grid.js')
  const { compareScores, parseChallenge, challengeUrl } = await import('../adventure-sharing.js')
  const readData = async name => JSON.parse(await readFile(join(__dirname, '..', 'data', name + '.json')))
  const geo = await readData('geo')
  const grid = createElephantGrid(geo)
  const { createElephantTroop } = await import('../elephant-troop.js')
  global.matchMedia = () => ({ matches:true })
  const troop = createElephantTroop(geo, () => {})
  troop.beginWalk(1)
  const start = troop.snapshot().cell
  assert.equal(troop.command(troop.landmarkCell([102.942,14.532])), false)
  assert.equal(troop.snapshot().steps, 1)
  assert.equal(troop.command(troop.landmarkCell([103.435,14.948])), true)
  assert.equal(troop.snapshot().steps, 0)
  assert.equal(troop.command(start), false)
  troop.endWalk()
  assert.equal(troop.command(start), true)
  const camp = grid.nearestLand(103.49675,15.26658)
  const waypoints = [[102.942,14.532], [102.494,15.221]].map(point => grid.nearestLand(...point))
  const expected = [camp]
  for (const target of [...waypoints, camp]) {
    expected.push(...grid.route(expected.at(-1), target, true).slice(1))
  }
  for (const reducedMotion of [true, false]) {
    global.matchMedia = () => ({ matches:reducedMotion })
    const walker = createElephantTroop(geo, () => {})
    walker.beginWalk(18)
    assert.deepEqual(walker.walkedCells(), [camp])
    for (const [index, target] of [...waypoints, camp].entries()) {
      const time = index * 10000
      const prior = walker.walkedCells()
      assert.equal(walker.command(target, time), true)
      if (!reducedMotion) {
        walker.snapshot(time + 100)
        assert.deepEqual(walker.walkedCells(), prior)
      }
      walker.snapshot(time + 9000)
    }
    assert.deepEqual(walker.walkedCells(), expected)
    assert.equal(walker.snapshot(40000).steps, 19 - expected.length)
    walker.beginWalk(18)
    assert.deepEqual(walker.walkedCells(), [camp])
  }
  const places = new Map([...(await readData('places')), ...culturePlaces, ...adventureLandmarks].map(place => [place.id, place]))
  const walks = new Map()
  for (const route of routes) {
    assert.equal(route.stops.length, 6)
    const coords = [route.start]
    for (const stop of route.stops) {
      const place = places.get(stop.id)
      assert.ok(place?.url.startsWith('https://'), stop.id)
      for (const text of [stop.role, stop.clue, stop.question, ...stop.answers]) {
        assert.equal(text.length, 2, stop.id)
        assert.match(text[1], /[ก-๙]/, stop.id)
      }
      assert.equal(stop.answers.length, 3)
      coords.push(place.coordinates)
    }
    const cells = coords.map(point => grid.nearestLand(...point))
    assert.equal(new Set(cells.map(keyOf)).size, 7, route.id)
    const distances = cells.map(from => cells.map(to => grid.route(from, to, true)?.length - 1))
    assert.ok(distances.flat().every(Number.isFinite), route.id)
    let fastest = { cost:Infinity }
    function search(from, order, cost, remaining) {
      if (cost >= fastest.cost) return
      if (!remaining.length) { fastest = { order, cost }; return }
      for (const next of remaining) {
        search(next, [...order, next], cost + distances[from][next], remaining.filter(item => item !== next))
      }
    }
    search(0, [], 0, [1, 2, 3, 4, 5, 6])
    assert.equal(fastest.cost, route.budget, route.id)
    const score = { stamps:6, steps:route.budget }
    const url = new URL(challengeUrl('https://example.com/#province=10', route, score))
    assert.equal(url.hash, '')
    assert.deepEqual(parseChallenge(url.searchParams, routes), { trail:route, ...score })
    walks.set(route.id, fastest.order.map(i => route.stops[i - 1]))
  }
  assert.equal(walks.size, 6)
  for (const token of ['isan.2.5.16','isan.1.7.18','isan.1.6.17','isan.1.5.20','west.1.4.-1','north.1.4.2']) {
    assert.deepEqual(parseChallenge(new URLSearchParams({ adventure:token }), routes), { invalid:true })
  }
  assert.equal(compareScores({ stamps:4, steps:7 }, { stamps:3, steps:4 }), 1)
  assert.equal(compareScores({ stamps:3, steps:7 }, { stamps:3, steps:4 }), -1)
  assert.equal(compareScores({ stamps:3, steps:4 }, { stamps:3, steps:4 }), 0)
  console.log('Six shortest complete walks, 36 bilingual quiz definitions, and challenge links passed.')
  return { routes, walks, places }
}

async function verifyBrowser({ routes, walks, places }) {
  const { chromium } = require('playwright-core')
  const origin = process.env.ATLAS_URL || 'http://127.0.0.1:5173'
  const browser = await chromium.launch({ executablePath:process.env.ATLAS_CHROME, args:['--enable-unsafe-swiftshader'] })
  async function open(mode, path = '', motion = 'reduce', fallback = false) {
    const context = await browser.newContext({ viewport:{ width:390,height:844 }, reducedMotion:motion,
      permissions:['clipboard-read','clipboard-write'] })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(({ mode, fallback }) => {
      localStorage.setItem('thaiciv-renderer', mode)
      const getContext = HTMLCanvasElement.prototype.getContext
      window.storyContexts = 0
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind === 'webgl2' && !this.isConnected && this.className !== 'atlas-canvas') {
          window.storyContexts++
          if (fallback) return null
        }
        return getContext.call(this, kind, ...args)
      }
    }, { mode, fallback })
    await page.route(/open-meteo|api\/conditions/, route => route.abort())
    await page.goto(origin + '/' + path)
    await page.waitForFunction(mode => window.thaiCiv && document.body.dataset.mapMode === mode, mode)
    return { page, context, errors }
  }
  async function runTrail(mode, route, options = {}) {
    const { page, context, errors } = await open(mode, options.path, options.motion, options.fallback)
    try {
      const dialog = page.locator('#adventure-dialog')
      if (!options.path) {
        await page.locator('#adventure-open').click()
        await dialog.getByRole('button', { name:new RegExp('^' + route.names[0]) }).click()
      }
      await dialog.getByRole('button', { name:'Start trail' }).click()
      assert.match(await dialog.locator('.adventure-tally').innerText(), new RegExp('Steps left ' + route.budget))
      const actionAt = stop => dialog.getByRole('button', { name:new RegExp('^Talk to the ' + stop.role[0]) })
      const walkTo = stop => dialog.getByRole('button', { name:new RegExp('^' + places.get(stop.id).name) }).click()
      if (options.detour) {
        for (const stop of route.stops.slice(0, 2)) {
          await walkTo(stop)
          await actionAt(stop).waitFor()
        }
      }
      const stops = options.empty ? [] : options.detour ? route.stops.slice(0, 1) : walks.get(route.id)
      for (const [index, stop] of stops.entries()) {
        await walkTo(stop)
        await actionAt(stop).click()
        await dialog.getByRole('button', { name:stop.answers[1][0],exact:true }).click()
        await dialog.getByText('Hint · Look for ' + stop.answers[0][0]).waitFor()
        await dialog.getByRole('button', { name:'ไทย',exact:true }).click()
        await dialog.getByText(stop.question[1], { exact:true }).waitFor()
        await dialog.getByRole('button', { name:stop.answers[0][1],exact:true }).click()
        await dialog.getByText('ได้รับตราประทับ · ' + stop.answers[0][1]).waitFor()
        await dialog.getByRole('button', { name:'English',exact:true }).click()
        await dialog.getByRole('button', { name:'Back to trail' }).click()
        await dialog.getByRole('button', { name:new RegExp('^Talk to the ' + stop.role[0]) }).click()
        await dialog.getByText('Stamp collected · ' + stop.answers[0][0]).waitFor()
        await dialog.getByRole('button', { name:'Back to trail' }).click()
        assert.match(await dialog.locator('.adventure-tally').innerText(), new RegExp((index + 1) + ' / 6 stamps'))
      }
      if (!options.empty && !options.detour) {
        assert.equal(await page.evaluate(() => window.thaiCiv.troop().steps), 0)
        assert.equal(await dialog.locator('.walk-list button:disabled').count(), 5)
      }
      await page.emulateMedia({ reducedMotion:'reduce' })
      const readCamera = () => page.evaluate(() => {
        const { center, pitch, yaw, distance } = window.thaiCiv.state()
        return { center, pitch, yaw, distance }
      })
      const camera = await readCamera()
      const contextsBefore = await page.evaluate(() => window.storyContexts)
      await dialog.getByRole('button', { name:'Finish & see scorecard' }).click()
      if (options.outcome) await dialog.getByRole('heading', { name:options.outcome }).waitFor()
      await dialog.getByRole('button', { name:'Copy challenge link' }).click()
      const url = new URL(await page.evaluate(() => navigator.clipboard.readText()))
      assert.equal(url.origin, 'https://thaiciv.saksorn.com')
      assert.match(url.searchParams.get('adventure'), new RegExp('^' + route.id + '\\.'))
      if (options.detour) assert.equal(url.searchParams.get('adventure'), 'isan.1.1.5')
      const image = dialog.locator('.adventure-scorecard')
      assert.equal(await image.getAttribute('data-backdrop'), options.fallback ? 'illustration' : 'terrain')
      assert.deepEqual(await readCamera(), camera)
      const download = page.waitForEvent('download')
      const preview = await image.evaluate(canvas => canvas.toDataURL('image/png').split(',')[1])
      await dialog.getByRole('link', { name:'Save Story PNG' }).click()
      const png = await readFile(await (await download).path())
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080,1920])
      assert.deepEqual(png, Buffer.from(preview, 'base64'))
      if (route.id === 'central' && process.env.ATLAS_STORY_PREVIEW) {
        await writeFile(process.env.ATLAS_STORY_PREVIEW, png)
      }
      await dialog.getByRole('button', { name:'ไทย', exact:true }).click()
      await dialog.getByRole('link', { name:'บันทึก PNG' }).waitFor()
      assert.equal(await image.getAttribute('data-backdrop'), options.fallback ? 'illustration' : 'terrain')
      assert.equal(await page.evaluate(() => window.storyContexts), contextsBefore + 1)
      await dialog.getByRole('button', { name:'English', exact:true }).click()
      await dialog.getByRole('button', { name:'Try this route again' }).click()
      assert.match(await dialog.locator('.adventure-tally').innerText(), /0 \/ 6 stamps/)
      assert.deepEqual(errors, [])
      console.log(mode, route.id, options.outcome || (options.detour ? 'detour' : 'full walk'), 'passed')
      return url.search
    } finally { await context.close() }
  }
  try {
    const isan = routes.find(route => route.id === 'isan')
    const invitations = new Map()
    for (const route of routes) invitations.set(route.id, await runTrail('canvas', route))
    const invitation = invitations.get('isan')
    await runTrail('webgl', isan, { path:invitation, outcome:'Draw', motion:'no-preference' })
    await runTrail('webgl', isan, { path:'?adventure=isan.1.5.16', outcome:'You win' })
    await runTrail('canvas', isan, { path:invitation, outcome:'Your friend wins', empty:true })
    await runTrail('canvas', isan, { path:invitation, outcome:'Your friend wins', empty:true, fallback:true })
    await runTrail('canvas', isan, { detour:true })
    const invalid = await open('canvas', '?adventure=isan.2.6.18#province=50')
    await invalid.page.getByText('That challenge is unavailable. Choose a trail to play.').waitFor()
    await invalid.context.close()
  } finally { await browser.close() }
}

verifyRoutes().then(data => {
  if (!process.argv.includes('--routes-only')) return verifyBrowser(data)
}).catch(error => { console.error(error); process.exitCode = 1 })
