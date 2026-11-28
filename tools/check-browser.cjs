// Optional end-to-end check. Install playwright-core and @sparticuz/chromium
// in the test environment. No browser packages are needed to serve the atlas.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile, mkdir } = require('node:fs/promises');
const { resolve, extname, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const { checkCamera, findPaintedCity } = require('./check-camera.cjs');

const project = resolve(__dirname, '..');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff':'font/woff', '.svg':'image/svg+xml', '.webp':'image/webp' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = resolve(project, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(project + sep)) { res.writeHead(403).end(); return; }
  try {
    const contents = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'text/plain'}).end(contents);
  } catch { res.writeHead(404).end(); }
});
async function checkPage(browser, viewport, mobile = false, reduced = false) {
  const options = {viewport, reducedMotion:reduced ? 'reduce' : 'no-preference'};
  if (mobile) Object.assign(options, {
    hasTouch:true, isMobile:true, deviceScaleFactor:2,
    userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+browser.version()+' Mobile Safari/537.36'
  });
  const page = await browser.newPage(options);
  // This suite exercises the Canvas renderer and its province plaques.
  await page.addInitScript(() => localStorage.setItem('thaiciv-renderer','canvas'));
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  // Provider outages must leave the map and the expedition playable.
  await page.route('https://*.open-meteo.com/**', route => route.abort());
  const url = process.env.ATLAS_BASE_URL || 'http://127.0.0.1:' + server.address().port;
  await page.goto(url);
  await page.locator('#map-loading').waitFor({state:'hidden'});
  assert.ok(await page.evaluate(() => window.thaiCiv.state().fittingCountry), 'The lightweight map opens at national scale');
  assert.equal(await page.locator('#dossier-content').isVisible(), false, 'The fresh country view leaves the province dossier closed');
  assert.equal(await page.locator('.yield-value').count(), 4);
  await page.waitForFunction(() => document.querySelector('#province-art').naturalWidth > 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'horizontal overflow');
  if (process.env.ATLAS_SCREENSHOTS) {
    await page.evaluate(() => document.fonts.ready);
    await mkdir(process.env.ATLAS_SCREENSHOTS, {recursive:true});
    await page.screenshot({path:resolve(process.env.ATLAS_SCREENSHOTS,'atlas-'+viewport.width+'.jpg'), quality:78});
  }
  await checkCamera(page, {mobile, reduced});
  const canvas = page.locator('#map .atlas-canvas');
  const pixels = () => canvas.evaluate(el => {
    const thumbnail = document.createElement('canvas'); thumbnail.width = 100; thumbnail.height = 80;
    thumbnail.getContext('2d').drawImage(el,0,0,100,80);
    return thumbnail.toDataURL();
  });
  let initial = await pixels();
  for (const key of ['population','gpp','paddy','density']) {
    const quick = page.locator('#lenses [data-key="'+key+'"]');
    if (await quick.isVisible()) await quick.click();
    else {
      await page.locator('#all-lenses-btn').click();
      await page.locator('#lens-picker [data-key="'+key+'"]').click();
    }
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.notEqual(await pixels(), initial, key+' must change the map');
  }
  await page.getByRole('button',{name:'Terrain',exact:true}).click();
  await page.getByRole('button',{name:'Map layers',exact:true}).click();
  await page.getByLabel('Hex grid').uncheck();
  await page.getByLabel('Hex grid').check();
  await page.getByRole('button',{name:'Map layers',exact:true}).click();
  await page.getByRole('button',{name:'Fit all 77 provinces'}).click();
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();
  await page.getByRole('button',{name:'World map',exact:true}).click();
  await page.locator('#search-btn').click();
  assert.equal(await page.locator('.xp-table tbody tr').count(),77);
  await page.getByRole('button',{name:'Scatter plot'}).click();
  assert.ok(await page.locator('.xp-chart svg').isVisible());
  await page.getByRole('button',{name:'Table',exact:true}).click();
  await page.getByLabel('Search provinces in English or Thai').fill('ภูเก็ต');
  assert.equal(await page.locator('.xp-table tbody tr').count(),1);
  await page.getByRole('button',{name:'Open Phuket on the map'}).click();
  assert.equal(await page.locator('#province-name').innerText(),'Phuket');
  if (reduced) {
    // Selecting from the directory can move the camera synchronously. Enter
    // before the next paint must use newly projected hit boxes at both ends.
    for (const name of ['Chiang Rai','Phuket']) {
      await page.evaluate(() => new Promise(requestAnimationFrame));
      await page.locator('#search-btn').click();
      await page.getByLabel('Search provinces in English or Thai').fill(name);
      const immediate = await page.getByRole('button',{name:'Open '+name+' on the map',exact:true}).evaluate(button => {
        button.click();
        const canvas = document.querySelector('.atlas-canvas'); canvas.focus();
        canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
        return document.querySelector('#province-name').textContent;
      });
      assert.equal(immediate,name,'Same-frame center selection after a province change');
    }
  }
  await page.getByRole('button',{name:'View province details'}).click();
  await page.getByText('2025 census population').waitFor();
  await page.getByRole('button',{name:'Refresh field conditions'}).waitFor();
  await page.getByText('Weather model time', {exact:true}).waitFor();
  await page.getByRole('button',{name:'Close dialog'}).click();
  await page.getByRole('button',{name:'Start expedition',exact:true}).click();
  await page.locator('[data-route="highlands"]').click();
  for (const province of ['Chiang Rai','Chiang Mai','Mae Hong Son']) {
    const standard = page.locator('.expedition-standard');
    let previous = null;
    if (province === 'Chiang Mai') {
      // The briefing pauses the expedition marker while camera focus settles.
      await page.waitForTimeout(580);
      previous = await standard.getAttribute('transform');
    }
    await page.getByRole('button',{name:'Find on map'}).click();
    if (previous !== null) {
      await page.waitForTimeout(220);
      const midway = await standard.getAttribute('transform');
      if (reduced) assert.equal(midway,previous,'Reduced motion places the standard directly on the discovered stop');
      else {
        assert.notEqual(midway,previous,'Expedition standard moves after briefing closes');
        await page.waitForTimeout(900);
        assert.notEqual(await standard.getAttribute('transform'),midway,'Standard travels through intermediate positions');
      }
      assert.ok((await page.locator('.charted-route').getAttribute('d')).includes('L'));
      if (process.env.ATLAS_SCREENSHOTS && !reduced) await page.screenshot({
        path:resolve(process.env.ATLAS_SCREENSHOTS,'expedition-'+viewport.width+'.jpg'), quality:82
      });
    }
    await page.locator('#search-btn').click();
    await page.getByLabel('Search provinces in English or Thai').fill(province);
    await page.getByRole('button',{name:'Open '+province+' on the map',exact:true}).click();
  }
  assert.match(await page.locator('.exp-score strong').innerText(),/^300\s*\/\s*300 pts$/);
  if (!mobile) {
    await page.getByRole('button',{name:'Choose another route'}).click();
    await page.locator('[data-route="highlands"]').click();
    await page.getByRole('button',{name:'Find on map'}).click();
    await page.locator('#map-nav').click();
    await page.waitForTimeout(550);
    // Pick a visible city at the regional scale where labels and hexes are interactive.
    const countryZoom = await page.evaluate(() => window.thaiCiv.state().zoom);
    const steps = Math.ceil(Math.log(0.9 / countryZoom) / Math.log(1.32));
    for (let step = 0; step < steps; step++) {
      await page.locator('#zoom-in').click();
      await page.waitForTimeout(240);
    }
    const beforeDouble = await page.evaluate(() => window.thaiCiv.state().zoom);
    assert.ok(beforeDouble > countryZoom);
    const wrong = await findPaintedCity(page);
    assert.ok(wrong && wrong.name !== 'Chiang Rai');
    await page.mouse.dblclick(wrong.x,wrong.y);
    await page.waitForFunction(b => Math.abs(window.thaiCiv.state().zoom - b*1.45) < .01, beforeDouble);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('siam-atlas-expeditions-v1')).trip.wrong),1,
      'A double-click is one attempted answer');
  } else await page.getByRole('button',{name:'Close expeditions'}).click();
  await page.locator('#almanac-btn').click();
  await page.locator('#sources').click();
  await page.getByRole('button',{name:'Heritage register'}).click();
  assert.equal(await page.locator('#dialog-content .source-row').count(),9);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('Atlas browser checks passed at '+viewport.width+'x'+viewport.height+' including scoring, data, map, and search.');
}
(async () => {
  const pack = process.env.CHROMIUM_EXECUTABLE ? null : (await import(pathToFileURL(require.resolve('@sparticuz/chromium')).href)).default;
  if (!process.env.ATLAS_BASE_URL) await new Promise(ok => server.listen(0,'127.0.0.1',ok));
  const browser = await chromium.launch({args:pack ? pack.args : ['--no-sandbox'],
    executablePath:pack ? await pack.executablePath() : process.env.CHROMIUM_EXECUTABLE, headless:true});
  try {
    await checkPage(browser,{width:1440,height:900});
    await checkPage(browser,{width:844,height:390},true);
    await checkPage(browser,{width:390,height:844},true,true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; }).finally(()=>{ if (server.listening) server.close(); });
