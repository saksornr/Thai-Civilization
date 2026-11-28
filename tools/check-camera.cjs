// Exercise Chromium's real touch input pipeline and measure the rendered hex.
// All distances are CSS pixels, including on high-DPR Android viewports.
const assert = require('node:assert/strict');

const settled = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

async function hexCenter(page) {
  return page.locator('.hex-shadow').evaluate(el => {
    const r = el.getBoundingClientRect();
    return {x: r.x + r.width / 2, y: r.y + r.height / 2};
  });
}
async function clearPoint(page) {
  return page.locator('.atlas-canvas').evaluate(canvas => {
    const b = canvas.getBoundingClientRect();
    for (const y of [.49, .40, .58, .67])
      for (const x of [.53, .64, .42, .72]) {
        const cx = Math.round(b.x + b.width * x), cy = Math.round(b.y + b.height * y);
        if ([-62, 0, 62].every(dx => document.elementFromPoint(cx + dx, cy) === canvas)) return {x: cx, y: cy};
      }
    throw Error('No clear area for two fingers on the map');
  });
}
function predict(tile, start, end, ratio) {
  return {x: end.x + (tile.x - start.x) * ratio, y: end.y + (tile.y - start.y) * ratio};
}
async function pinch(page, cdp, start, end, ratio) {
  const before = await hexCenter(page), beforeZoom = parseInt(await page.locator('#zoom-value').textContent());
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints:points});
  const pair = (p, span) => [
    {x:p.x-span/2,y:p.y,id:1,radiusX:4,radiusY:4},
    {x:p.x+span/2,y:p.y,id:2,radiusX:4,radiusY:4}
  ];
  const span = ratio < 1 ? 108 : 76;
  await touch('touchStart', pair(start, span));
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    await touch('touchMove', pair({
      x:start.x+(end.x-start.x)*t, y:start.y+(end.y-start.y)*t
    }, span*(1+(ratio-1)*t)));
  }
  await touch('touchEnd', []);
  await settled(page);
  const error = distance(await hexCenter(page), predict(before, start, end, ratio));
  const afterZoom = parseInt(await page.locator('#zoom-value').textContent());
  assert.ok(error < 2, 'Moving pinch midpoint drifted ' + error.toFixed(2) + ' px');
  assert.ok(Math.abs(afterZoom - beforeZoom * ratio) <= 1.5, 'Pinch scale changed unexpectedly');
  return +error.toFixed(2);
}

// Inspect the actual painted city labels to locate one for a tap after moving.
// This records screen coordinates only and does not alter game behavior.
async function trackPaintedLabels(page) {
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    window.atlasTestLabels = {};
    CanvasRenderingContext2D.prototype.fillText = function(text, x, y, ...rest) {
      if (this.canvas.classList.contains('atlas-canvas')) {
        const width = this.measureText(text).width;
        const middle = x + (this.textAlign === 'center' ? 0 : this.textAlign === 'right' ? -width / 2 : width / 2);
        const p = new DOMPoint(middle, y).matrixTransform(this.getTransform());
        const rect = this.canvas.getBoundingClientRect();
        window.atlasTestLabels[text] = { x:rect.x + p.x * rect.width / this.canvas.width,
          y:rect.y + p.y * rect.height / this.canvas.height, time: performance.now() };
      }
      return fillText.call(this, text, x, y, ...rest);
    };
  });
}
async function findPaintedCity(page) {
  return page.evaluate(async () => {
    const { provinces } = await (await fetch('./data/provinces.json')).json();
    const labels = window.atlasTestLabels, current = document.querySelector('#province-name').textContent;
    const latest = Math.max(...Object.values(labels).map(pos => pos.time));
    for (const { name } of provinces) {
      const pos = labels[name] || labels[name.toUpperCase()];
      if (name === current || !pos || latest - pos.time > 70) continue;
      if (document.elementFromPoint(pos.x, pos.y)?.classList.contains('atlas-canvas')) return {...pos, name};
    }
    return null;
  });
}
async function checkCamera(page, { mobile, reduced }) {
  await settled(page);
  const country = await page.evaluate(() => window.thaiCiv.state());
  assert.ok(country.fittingCountry, 'A fresh root entry fits Thailand');
  const expectCountry = () => page.waitForFunction(original => {
    const {fittingCountry, zoom, center} = window.thaiCiv.state();
    return fittingCountry && Math.abs(zoom - original.zoom) < 1e-6 &&
      center.every((value, index) => Math.abs(value - original.center[index]) < 1e-6);
  }, country);
  async function openLocal() {
    await page.locator('#index-nav').click();
    await page.getByRole('button', {name:'Open Bangkok on the map', exact:true}).click();
    await page.waitForFunction(() => !window.thaiCiv.state().fittingCountry &&
      Math.abs(window.thaiCiv.state().zoom - 1) < 1e-6);
    await settled(page);
  }
  await openLocal();
  const selection = await page.locator('#province-name').innerText();
  const expectLocalZoom = target => page.waitForFunction(value =>
    Math.abs(window.thaiCiv.state().zoom - value) < 1e-6, target);
  const sleep = () => page.waitForTimeout(reduced ? 40 : 460);
  const errors = {};
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const p = await clearPoint(page);
  let tile = await hexCenter(page);
  if (mobile) {
    const moved = {x:p.x+17, y:p.y-12};
    errors.pinchOut = await pinch(page, cdp, p, moved, 1.5);
    errors.pinchIn = await pinch(page, cdp, moved, p, .8);
  } else {
    await page.mouse.move(p.x, p.y);
    await page.mouse.wheel(0, -125);
    await sleep();
    const factor = Math.exp(125 * .0024);
    errors.wheel = +distance(await hexCenter(page), predict(tile, p, p, factor)).toFixed(2);
    assert.ok(errors.wheel < 2.5, 'Wheel anchor drifted ' + errors.wheel + ' px');
  }
  const delta = {x:31, y:16};
  tile = await hexCenter(page);
  if (mobile) {
    const point = (x, y) => [{x, y, id:1, radiusX:3, radiusY:3}];
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:point(p.x,p.y)});
    for (let i=1; i<=4; i++)
      await cdp.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:point(p.x+delta.x*i/4,p.y+delta.y*i/4)});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  } else {
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x+delta.x, p.y+delta.y, {steps:4});
    await page.mouse.up();
  }
  await settled(page);
  const dragError = distance(await hexCenter(page), {x:tile.x+delta.x,y:tile.y+delta.y});
  assert.ok(dragError < 2, 'Drag translation error ' + dragError);
  assert.equal(await page.locator('#province-name').innerText(), selection, 'Dragging or pinching selected a province');

  let city = await findPaintedCity(page);
  if (!city) {
    await page.locator('#zoom-reset').click();
    await sleep();
    await page.locator('#zoom-in').click();
    await sleep();
    city = await findPaintedCity(page);
  }
  assert.ok(city, 'A visible Thai capital must be selectable');
  if (mobile) await page.touchscreen.tap(city.x, city.y);
  else await page.mouse.click(city.x, city.y);
  assert.equal(await page.locator('#province-name').innerText(), city.name, 'Map selection must match painted label');

  await page.locator('#map-nav').click();
  await expectCountry();
  await openLocal();
  await settled(page);
  await page.locator('#zoom-in').click();
  await expectLocalZoom(1.32);
  await settled(page);
  await page.locator('#zoom-out').click();
  await expectLocalZoom(1);
  await settled(page);
  if (!mobile) {
    const anchor = await clearPoint(page);
    await page.mouse.dblclick(anchor.x, anchor.y);
    await expectLocalZoom(1.45);
    await page.locator('#map-nav').click();
    await expectCountry();
    await openLocal();
  }
  const canvas = page.locator('.atlas-canvas');
  await canvas.focus();
  tile = await hexCenter(page);
  await page.keyboard.press('ArrowRight');
  await settled(page);
  assert.ok(Math.abs(tile.x - (await hexCenter(page)).x - 54) < 1, 'Keyboard panning');
  await page.keyboard.press('+');
  await expectLocalZoom(1.28);
  await settled(page);
  await page.keyboard.press('End');
  await page.waitForFunction(() => window.thaiCiv.state().fittingCountry);
  await sleep();
  await openLocal();
  await canvas.focus();
  await page.keyboard.press('Home');
  await expectCountry();
  const animation = page.locator('.hex-light');
  assert.equal(await animation.evaluate(el => getComputedStyle(el).animationName === 'none'), reduced);
  if (cdp) await cdp.detach();
  console.log('Camera ' + (mobile ? 'Android' : 'desktop') + ' ' + JSON.stringify({...errors,dragError:+dragError.toFixed(2),selected:city.name,reduced}));
}
module.exports = { checkCamera, trackPaintedLabels, findPaintedCity };
