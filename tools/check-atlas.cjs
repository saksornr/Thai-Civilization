// Verify the HUD and automatic plaques through ordinary browser input in both renderers.
const {chromium, devices} = require('playwright-core');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {resolve} = require('node:path');
const url = process.env.ATLAS_URL || 'http://127.0.0.1:5173/';
const output = process.env.ATLAS_SCREENSHOTS;

async function screenshot(page,name) {
  if (!output) return;
  await mkdir(output,{recursive:true});
  await page.screenshot({path:resolve(output,name+'.png')});
}

async function centerFromMinimap(page, capital, touch=false) {
  const mini=page.locator('#kingdom-overview');
  if (!await mini.isVisible()) await page.locator('#minimap-toggle').click();
  const box=await mini.boundingBox(), f=Math.cos(Math.PI/12), k=Math.min(box.width/(10.6*f),box.height/16.9);
  const x=box.x+box.width/2+(capital[0]-101.25)*k*f, y=box.y+box.height/2-(capital[1]-13)*k;
  if(touch) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await page.waitForFunction(([lon,lat])=>Math.hypot(window.thaiCiv.state().center[0]-lon,window.thaiCiv.state().center[1]-lat)<.22,capital);
}

async function zoomPlaques(page,mode) {
  const canvas=page.locator('.atlas-canvas');
  const national=page.locator('.province-plaque[data-tier="country"]:visible');
  assert.equal((await national.first().boundingBox()).height,22);
  await screenshot(page,mode+'-country');
  // Center from the minimap. No province has been selected when its full plaque appears.
  const data=await page.evaluate(async()=> (await (await fetch('./data/provinces.json')).json()).provinces);
  for(const id of ['10','83']){
    const province=data.find(p=>p.id===id);
    await centerFromMinimap(page,province.capital);
    const banner = page.locator('.province-plaque[data-id="'+id+'"][data-tier="local"]:visible');
    let sawRegional=false;
    for(let i=0;i<70 && !await banner.isVisible();i++){
      const regional=page.locator('.province-plaque[data-tier="region"]:visible');
      // Read visibility and height in one frame. A wheel transition can advance
      // from regional to local between two separate Playwright queries.
      const regionalHeight=!sawRegional&&await regional.evaluateAll(nodes=>nodes[0]?.getBoundingClientRect().height);
      if(regionalHeight){
        assert.equal(regionalHeight,22);
        sawRegional=true;
        if(id==='10')await screenshot(page,mode+'-regional');
      }
      // Zoom on the capital, keeping the point anchored through the projection change.
      const mouse=await page.evaluate(([lon,lat])=>{
        const pt=window.thaiCiv.project(lon,lat);
        const rect=document.querySelector('.atlas-canvas').getBoundingClientRect();
        return {x:pt.x+rect.x,y:pt.y+rect.y};
      },province.capital);
      await page.mouse.move(mouse.x,mouse.y);
      await page.mouse.wheel(0,-28);
      await page.waitForTimeout(110);
    }
    assert.ok(sawRegional,mode+' '+province.name+' must pass through the regional plaque scale');
    assert.ok(await banner.isVisible(),mode+' '+province.name+' expands before selection');
    assert.equal(await page.locator('body').getAttribute('data-province-picked'),'false');
    // Inspect the detailed settlement after passing the first expansion threshold.
    await canvas.focus();
    for(let i=0;i<15;i++){
      const close=await page.evaluate(mode=>mode==='webgl' ? window.thaiCiv.state().distance<175 : window.thaiCiv.state().zoom>1.65,mode);
      if(close)break;
      await page.keyboard.press('+');
      await page.waitForTimeout(100);
    }
    await page.mouse.move(1,1);
    await banner.waitFor();
    const plaque=await banner.boundingBox();
    assert.ok(plaque.width>=260 && plaque.width<=290,'Close plaque width '+plaque.width);
    assert.equal(await banner.locator('.plaque-stat').count(),5);
    assert.equal(await banner.locator('.plaque-ledger').evaluate(el=>el.offsetHeight),17);
    const tab=await banner.locator('.plaque-sector').boundingBox();
    assert.ok(Math.abs(tab.height-11)<=2,'Sector tab height '+tab.height);
    const overlapping=await page.locator('.province-plaque[data-tier="local"]:visible').evaluateAll(nodes=>{
      const boxes=nodes.map(el=>el.getBoundingClientRect());
      return boxes.some((a,i)=>boxes.slice(i+1).some(b=>
        a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top));
    });
    assert.equal(overlapping,false,'Expanded province plaques must stay disjoint');
    if(id==='10')assert.equal(await banner.locator('.plaque-growth').textContent(),'+0.50%');
    if(id==='83')assert.equal(await banner.locator('.plaque-sector').textContent(),'Hospitality');
    await screenshot(page,mode+'-'+province.name.toLowerCase()+'-close');
    await canvas.focus();
    await page.keyboard.press('ArrowRight');
    if(mode==='webgl')await page.keyboard.press('q');
    await page.waitForTimeout(160);
    const moved=await banner.boundingBox();
    assert.ok(moved,'Plaque stays visible during pan/orbit');
    assert.ok(Math.abs(moved.x-plaque.x)>2 || Math.abs(moved.y-plaque.y)>2,'Plaque follows the camera');
    await page.mouse.click(moved.x+moved.width/2,moved.y+moved.height/2);
    await page.waitForFunction(name=>document.getElementById('province-name').textContent===name,province.name);
    await page.waitForFunction(()=>document.body.dataset.provincePicked==='true');
    for(let i=0;i<18 && await banner.isVisible();i++) await page.locator('#zoom-out').click();
    assert.ok(!await banner.isVisible(),'Zoom-out collapses the plaque');
    await page.locator('#map-nav').click();
    await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry);
  }
}
async function pinchPhuket(page,mode) {
  const capital=await page.evaluate(async()=>{
    const {provinces}=await (await fetch('./data/provinces.json')).json();
    return provinces.find(p=>p.id==='83').capital;
  });
  await centerFromMinimap(page,capital,true);
  const compact=page.locator('.province-plaque[data-id="83"]:not([data-tier="local"]):visible');
  const local=page.locator('.province-plaque[data-id="83"][data-tier="local"]:visible');
  await compact.waitFor();
  const measurement=()=>page.evaluate(([lon,lat])=>{
    const origin=window.thaiCiv.project(lon,lat), east=window.thaiCiv.project(lon+.1,lat);
    const rect=document.querySelector('.atlas-canvas').getBoundingClientRect();
    return {x:rect.left+origin.x,y:rect.top+origin.y,
      scale:Math.hypot(east.x-origin.x,east.y-origin.y)};
  },capital);
  const start=await measurement();
  const cdp=await page.context().newCDPSession(page);
  // Real pointer events must reach the map at both finger positions on every gesture.
  async function pinch(from,to) {
    const {x,y}=await measurement();
    const points=span=>[-1,1].map((side,i)=>({id:i+1,x:x+side*span/2,y,radiusX:4,radiusY:4}));
    assert.ok(await page.evaluate(points=>points.every(pt=>document.elementFromPoint(pt.x,pt.y)===
      document.querySelector('.atlas-canvas')),points(from)),mode+' pinch starts on the map');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(from)});
    for(let step=1;step<=5;step++)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(from+(to-from)*step/5)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  }
  try {
    for(let i=0;i<12 && !await local.isVisible();i++) await pinch(62,96);
    await local.waitFor();
    const close=await measurement();
    assert.ok(close.scale>start.scale*1.35,mode+' pinch must increase projected scale at Phuket');
    assert.equal(await local.locator('.plaque-stat').count(),5);
    assert.equal(await local.locator('.plaque-sector').textContent(),'Hospitality');
    for(let i=0;i<12 && !await compact.isVisible();i++) await pinch(96,62);
    await compact.waitFor();
    assert.ok(!await local.isVisible() && !await compact.locator('.plaque-ledger').count());
    assert.ok((await measurement()).scale<close.scale*.9,mode+' pinch must reduce projected scale at Phuket');
    assert.equal(await page.locator('body').getAttribute('data-province-picked'),'false');
  } finally {await cdp.detach();}
}
async function checkMotion(page, mode, mobile) {
  // Start from the same zoom on each profile, before adding the pinch and button steps.
  await page.locator('#map-nav').click();
  await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#search-btn').click();
  await page.getByRole('button',{name:'Open Bangkok on the map',exact:true}).click();
  const map=page.locator('.atlas-canvas');
  const anchor=await page.evaluate(mode=>{
    const canvas=document.querySelector('.atlas-canvas'),rect=canvas.getBoundingClientRect();
    const [lon,lat]=window.thaiCiv.state().center;
    const {x,y}=window.thaiCiv.project(lon,lat);
    const ground=mode==='webgl'?window.thaiCiv.groundAt(x,y):[lon,lat];
    if(!ground)throw Error('No ground under the camera at Bangkok');
    return {ground,x:x+rect.x,y:y+rect.y};
  },mode);
  const position=()=>page.evaluate(([lon,lat,height])=>{
    const {x,y}=height===undefined?window.thaiCiv.project(lon,lat):window.thaiCiv.projectWorld(lon,lat,height);
    const rect=document.querySelector('.atlas-canvas').getBoundingClientRect();
    return [x+rect.left,y+rect.top];
  },anchor.ground);
  const zoom=()=>page.evaluate(()=>window.thaiCiv.state().zoom);
  async function near(x,y) {
    const at=await position();
    assert.ok(Math.hypot(at[0]-x,at[1]-y)<2.5,mode+' anchor drifted '+Math.hypot(at[0]-x,at[1]-y)+' px');
  }
  const initial=await zoom();
  if(mobile){
    const cdp=await page.context().newCDPSession(page);
    const fingers=(span,dx=0,dy=0)=>[-1,1].map((side,i)=>({
      id:i+1,x:anchor.x+dx+side*span/2,y:anchor.y+dy,radiusX:4,radiusY:4,
    }));
    try{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(68)});
      for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{
        type:'touchMove',touchPoints:fingers(68+i*4,4*i,2*i),
      });
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(initial=>window.thaiCiv.state().zoom>initial*1.2,initial);
      await near(anchor.x+20,anchor.y+10);
    }finally{await cdp.detach();}
  }else{
    await page.mouse.move(anchor.x,anchor.y);
    for(let i=0;i<6;i++)await page.mouse.wheel(0,-25);
    await page.waitForTimeout(320);
    assert.ok(await zoom()>initial*1.25);
    await near(anchor.x,anchor.y);
    for(let i=0;i<6;i++)await page.mouse.wheel(0,25);
    await page.waitForTimeout(320);
    assert.ok(Math.abs(await zoom()-initial)<.015);
    await near(anchor.x,anchor.y);
    await page.mouse.down();
    await page.mouse.move(anchor.x+36,anchor.y+22,{steps:5});
    await page.mouse.up();
    await near(anchor.x+36,anchor.y+22);
  }
  const released=await page.evaluate(()=>window.thaiCiv.state().center);
  await page.waitForTimeout(160);
  assert.deepEqual(await page.evaluate(()=>window.thaiCiv.state().center),released,'Pan stops on release');
  const beforeButton=await zoom();
  await page.locator('#zoom-in').click();
  await page.waitForFunction(prev=>window.thaiCiv.state().zoom>prev*1.30,beforeButton);
  const beforeKey=await zoom();
  await map.focus();
  await page.keyboard.press('-');
  await page.waitForFunction(prev=>window.thaiCiv.state().zoom<prev*.80,beforeKey);
}
async function panels(page,profile) {
  const header=page.locator('#atlas-topbar'), dock=page.locator('#atlas-dock');
  const view=page.viewportSize(), h=await header.boundingBox(), d=await dock.boundingBox();
  // The travel journal uses the taller desktop header and a second row on portrait phones.
  const topHeight=view.width>1050?54:view.width<600?70:40;
  assert.ok(Math.abs(h.height-topHeight)<2 && h.y<=1,'Persistent top bar at '+view.width+'px');
  assert.ok(d.x>=0 && d.x+d.width<=view.width+1 && d.y+d.height<=view.height,'Dock inside viewport');
  if(view.width>1000)assert.ok(Math.abs(view.width-d.x-d.width-18)<=3 && Math.abs(view.height-d.y-d.height-18)<=3,'Desktop dock inset');
  const reportBtn=page.locator('#national-totals button').first();
  await reportBtn.click();
  const report=page.locator('#metric-report');
  assert.ok(await report.isVisible());
  assert.equal(await report.locator('[data-province]').count(),77);
  assert.ok(await report.locator('a[href^="https://"]').count());
  await report.locator('[data-order="lowest"]').click();
  await page.keyboard.press('Escape');
  assert.ok(!await report.isVisible());
  assert.ok(await reportBtn.evaluate(el=>el===document.activeElement));
  // Scrolling the figures is an ordinary way to reach the full national bar on phones.
  const unemployment=page.locator('#national-totals [data-national-stat="unemployment"]');
  await unemployment.scrollIntoViewIfNeeded();
  await unemployment.click();
  assert.equal(await report.locator('[data-province]').count(),77,'Unavailable provinces remain navigable');
  assert.match(await report.innerText(),/70 provinces reporting/);
  assert.match(await report.innerText(),/Maha Sarakham/);
  await screenshot(page,profile+'-report');
  await page.keyboard.press('Escape');
  await page.locator('#council-btn').click();
  await page.locator('#council-panel [data-advisor="economy"]').first().click();
  const sectors=page.locator('#council-panel [data-industry]');
  assert.equal(await sectors.count(),19);
  await screenshot(page,profile+'-economy');
  await page.locator('#council-panel [data-industry="hospitality"]').click();
  assert.ok(await page.locator('#council-panel [data-province="83"]').count());
  await page.locator('#council-panel [data-province="83"]').click();
  await page.waitForFunction(()=>document.getElementById('province-name').textContent==='Phuket');
  assert.ok(!await page.locator('#council-panel').isVisible());
  await page.locator('#map-nav').click();
  await page.locator('#almanac-btn').click();
  assert.ok(await page.locator('#hud-almanac').isVisible());
  await page.locator('#almanac-chapters button').last().click();
  assert.ok(await page.locator('#almanac-article a').count()>5);
  await screenshot(page,profile+'-almanac');
  await page.keyboard.press('Escape');
  for(const id of ['share','help']){
    await page.locator('#'+id+'-btn').click();
    assert.ok(await page.locator(id==='help'?'#hud-help':'#share-panel').isVisible());
    await page.keyboard.press('Escape');
  }
  await page.locator('#layers-btn').click();
  await screenshot(page,profile+'-layers');
  const layer=page.locator('#layer-menu input').first();
  const count=Number(await page.locator('#layer-count').textContent());
  await layer.uncheck();
  assert.equal(Number(await page.locator('#layer-count').textContent()),count-1);
  await layer.check();
  await page.keyboard.press('Escape');
  await page.locator('#all-lenses-btn').click();
  await page.waitForFunction(()=>{
    const panel=document.querySelector('#lens-picker').getBoundingClientRect();
    return [...document.querySelectorAll('.province-plaque:not([hidden])')].every(el=>{
      const r=el.getBoundingClientRect();
      return r.right<=panel.left || r.left>=panel.right || r.bottom<=panel.top || r.top>=panel.bottom;
    });
  });
  await screenshot(page,profile+'-lenses');
  await page.locator('#lens-picker [data-key="income"]').click();
  const legend=page.locator('#legend');
  await legend.waitFor();
  assert.ok(await legend.locator('.hud-histogram i').count()>2);
  const mm=page.locator('#kingdom-overview');
  // On narrow screens the minimap starts folded and skips painting while hidden.
  if(!await mm.isVisible())await page.locator('#minimap-toggle').click();
  const image=()=>mm.evaluate(el=>el.toDataURL());
  const before=await image();
  const slider=legend.locator('input[type="range"]').first();
  await slider.focus();
  await slider.press('ArrowRight');
  assert.notEqual(await image(),before,'Filtering changes minimap colors');
  assert.ok(await legend.locator('.hud-source a').isVisible());
  await screenshot(page,profile+'-income');
  const canvas=page.locator('.atlas-canvas');
  await canvas.focus();
  const start=await page.evaluate(()=>window.thaiCiv.state().center);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(([a,b])=>{
    const [x,y]=window.thaiCiv.state().center;return Math.abs(x-a)+Math.abs(y-b)>.0001;
  },start);
  await page.locator('#all-lenses-btn').click();
  await page.locator('#lens-picker [data-key="education"]').click();
  assert.match(await legend.innerText(),/25/);
  await page.locator('#all-lenses-btn').click();
  await page.locator('#lens-picker [data-key="terrain"]').click();
  await page.locator('#map-nav').click();
  assert.ok(!await legend.isVisible());
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try {
    for(const mode of ['webgl','canvas']){
      for(const [width,height] of [[1440,900],[390,844],[844,390]]){
        const ctx=await browser.newContext({...(width<1000?devices['Pixel 7']:{}),viewport:{width,height},
          deviceScaleFactor:mode==='canvas'&&width<1000?2:1,reducedMotion:'reduce'});
        try {
          await ctx.addInitScript(mode=>localStorage.setItem('thaiciv-renderer',mode),mode);
          const page=await ctx.newPage(),errors=[];
          page.on('pageerror',e=>errors.push(e.message));
          await page.route('**/api/conditions**',route=>route.abort());
          await page.route('https://*.open-meteo.com/**',route=>route.abort());
          await page.goto(url);
          await page.waitForFunction(mode=>window.thaiCiv && document.body.dataset.mapMode===mode,mode,{timeout:60000});
          await page.evaluate(()=>document.fonts.ready);
          await panels(page,mode+'-'+width);
          if(width===1440)await zoomPlaques(page,mode);
          if(width===390)await pinchPhuket(page,mode);
          await checkMotion(page,mode,width<1000);
          assert.deepEqual(errors,[]);
          console.log(mode+' '+width+'×'+height+' atlas checks passed');
        } finally {await ctx.close();}
      }
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
