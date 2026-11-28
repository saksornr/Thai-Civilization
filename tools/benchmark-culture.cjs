// Compare a served baseline with the candidate using three warmed mobile gesture runs.
const { chromium,devices }=require('playwright-core')
const assert=require('node:assert/strict')
const sides=[['before',process.env.ATLAS_BASELINE_URL||'http://127.0.0.1:5694'],['after',process.env.ATLAS_URL||'http://127.0.0.1:5173']]
const sizes=[[390,844],[844,390]]
const scene='yasothon-bun-bang-fai'
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
async function profile(browser,mode,side,[width,height]){
 const [label,url]=side
 const context=await browser.newContext({...devices['Pixel 7'],viewport:{width,height},screen:{width,height},deviceScaleFactor:2,reducedMotion:'reduce'})
 try{
  await context.addInitScript(mode=>localStorage.setItem('thaiciv-renderer',mode),mode)
  const page=await context.newPage()
  await page.route('**/api/conditions**',r=>r.abort())
  await page.route('https://*.open-meteo.com/**',r=>r.abort())
  await page.goto(url)
  await page.waitForFunction(mode=>window.thaiCiv&&document.body.dataset.mapMode===mode,mode,{timeout:60000})
  await page.locator('#search-btn').click()
  await page.getByRole('searchbox',{name:'Search provinces in English or Thai'}).fill('Yasothon')
  await page.getByRole('button',{name:'Open Yasothon on the map',exact:true}).click()
  for(let i=0;i<2;i++)await page.locator('#zoom-in').click()
  await page.emulateMedia({reducedMotion:'no-preference'})
  const cdp=await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  const box=await page.locator('.atlas-canvas').boundingBox()
  const x=Math.round(box.x+box.width*.49), y=Math.round(box.y+box.height*.44)
  const finger=(x,y,id)=>({x,y,id,radiusX:4,radiusY:4})
  const fingerPair=(span,dx=0,dy=0)=>[finger(x+dx-span/2,y+dy,1),finger(x+dx+span/2,y+dy,2)]
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function pinch(a,b,dir){
    await touch('touchStart',fingerPair(a))
    for(let i=1;i<=12;i++)await touch('touchMove',fingerPair(a+(b-a)*i/12,dir*i*.55,dir*i*.25))
    await touch('touchEnd',[])
  }
  async function cycle(){
    await pinch(64,96,1)
    await wait(120)
    await pinch(96,64,-1)
    await wait(120)
    await touch('touchStart',[finger(x,y,1)])
    for(let i=1;i<=12;i++)await touch('touchMove',[finger(x+Math.sin(i*Math.PI/12)*26,y-Math.sin(i*Math.PI/12)*14,1)])
    await touch('touchEnd',[])
  }
  if(label==='after')await page.waitForFunction(id=>window.thaiCiv.diagnostics().culture.visibleIds.includes(id),scene)
  await cycle()
  const runs=[]
  for(let i=0;i<3;i++){
    await wait(380)
    await page.evaluate((scene)=>{
      window.sample={gaps:[],visible:0,frames:0,running:true}
      let last
      function frame(t){
        const s=window.sample
        if(!s.running)return
        if(last!==undefined)s.gaps.push(t-last)
        last=t
        s.frames++
        if(s.frames%8===0&&window.thaiCiv.diagnostics().culture?.visibleIds.includes(scene))s.visible++
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    },scene)
    await cycle()
    const {gaps,visible,frames}=await page.evaluate(()=>{
      window.sample.running=false
      return window.sample
    })
    gaps.sort((a,b)=>a-b)
    runs.push({p95:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1),over25:gaps.filter(g=>g>25).length,frames,visible})
  }
  console.log(JSON.stringify({label,mode,width,height,runs}))
  return runs
 }finally{await context.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
 try{
   const median=rows=>rows.map(row=>row.p95).sort((a,b)=>a-b)[1]
   for(const mode of ['webgl','canvas'])for(const size of sizes){
     const before=await profile(browser,mode,sides[0],size)
     const after=await profile(browser,mode,sides[1],size)
     assert.ok(after.every(row=>row.visible>0),'The crowd is visible during each candidate run')
     assert.ok(median(after)<=median(before)*1.10,
       mode+' '+size.join('×')+' exceeds the 10% p95 budget')
   }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
