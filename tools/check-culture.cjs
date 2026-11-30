// The same scenes and guide routes must work in both renderers.
const assert = require('node:assert/strict')
const { readFile, mkdir } = require('node:fs/promises')
const { resolve } = require('node:path')
const { chromium, devices } = require('playwright-core')
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const output=process.env.ATLAS_SCREENSHOTS
const profiles=[[1440,900],[390,844],[844,390]]

async function open(browser,mode,[width,height]) {
  const context=await browser.newContext({
    ...(width<1000?devices['Pixel 7']:{}),viewport:{width,height},reducedMotion:'reduce',
  })
  await context.addInitScript(mode=>localStorage.setItem('thaiciv-renderer',mode),mode)
  const page=await context.newPage(), errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/api/conditions**',route=>route.abort())
  await page.route('https://*.open-meteo.com/**',route=>route.abort())
  await page.goto(url)
  await page.waitForFunction(mode=>window.thaiCiv&&document.body.dataset.mapMode===mode,mode)
  return {context,page,errors}
}

async function openDiscover(page) {
  await page.locator('#almanac-btn').click()
  await page.locator('#discover-nav').click()
}

async function visit(page, id, openGuide=true) {
  if(openGuide) await openDiscover(page)
  const item=page.locator('.discover-card[data-place-id="'+id+'"] [data-action="visit"]')
  await item.click()
  await page.waitForFunction(id=>window.thaiCiv.diagnostics().visitId===id,id)
  await page.locator('#discover-visit').waitFor()
}

async function checkCityElephants(page, mode) {
  const {centerOf,hexFor}=await import('../elephant-grid.js')
  const cell=hexFor(100.50144,13.75398)
  await page.locator('#elephants-btn').click()
  await page.locator('#zoom-reset').click()
  await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry&&window.thaiCiv.troop().selected)
  const spot=await page.evaluate(point=>{
    const b=document.querySelector('.atlas-canvas').getBoundingClientRect()
    const p=window.thaiCiv.project(...point)
    return {x:b.left+p.x,y:b.top+p.y}
  },centerOf(cell))
  await page.mouse.click(spot.x,spot.y)
  await page.waitForFunction(({q,r})=>{
    const troop=window.thaiCiv.troop()
    return troop.cell.q===q&&troop.cell.r===r&&troop.selected
  },cell,{timeout:8000})
  await page.locator('#elephants-btn').click()
  for(let i=0;i<3;i++)await page.locator('#zoom-in').click()
  await page.waitForFunction(()=>!document.querySelector('.elephant-marker:not([hidden])'))
  if(mode==='canvas')await page.locator('.elephant-sprites').waitFor()
  if(output)await page.screenshot({path:resolve(output,mode+'-elephants-in-bangkok.jpg'),quality:88})
  await page.keyboard.press('Escape')
  await page.locator('#map-nav').click()
  await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry)
}
async function checkProfile(browser,mode,size,places,cultureCount) {
  const {page,context,errors}=await open(browser,mode,size)
  try {
    await page.waitForFunction(()=>document.querySelectorAll('.culture-pin:not([hidden])').length>=5)
    assert.equal(await page.evaluate(()=>window.thaiCiv.diagnostics().culture.count),0)
    const pin=page.locator('.culture-pin[data-culture-id="yasothon-bun-bang-fai"]')
    await pin.waitFor()
    if(size[0]<1000){
      const box=await pin.boundingBox()
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
    }else{
      // Pointer gestures reach the map, and Tab and Enter can still open the pin.
      await pin.focus()
      await page.keyboard.press('Enter')
    }
    await page.waitForFunction(()=>window.thaiCiv.diagnostics().visitId==='yasothon-bun-bang-fai'&&
      window.thaiCiv.diagnostics().culture.visibleIds.includes('yasothon-bun-bang-fai'))
    await page.locator('#discover-visit [data-action="return"]').click()
    await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry)

    await openDiscover(page)
    await page.locator('button[data-interest="culture"]').click()
    assert.equal(await page.locator('.discover-card').count(),cultureCount)
    await page.locator('button[data-action="language"]').click()
    assert.equal(await page.locator('button[data-interest="culture"]').textContent(),'วัฒนธรรม')
    await page.locator('button[data-action="language"]').click()
    const selected=size[0]>1000?places:places.filter(p=>['lang-suan-longboats','wat-saket'].includes(p.id))
    for(const [i,place] of selected.entries()){
      await visit(page,place.id,i!==0)
      if(place.activity!=='temple'||mode==='canvas'){
        await page.waitForFunction(id=>window.thaiCiv.diagnostics().culture.visibleIds.includes(id),place.id,{
          timeout:9000,
        }).catch(async error=>{
          throw new Error('Scene not visible at '+place.id+' '+JSON.stringify(await page.evaluate(()=>({
            view:window.thaiCiv.state(),culture:window.thaiCiv.diagnostics().culture,
          }))),{cause:error})
        })
      }
      if(place.activity==='temple'&&mode==='webgl'){
        const distance=await page.evaluate(()=>window.thaiCiv.state().distance)
        assert.ok(distance<60,'Inspect the actual temple model in '+place.id)
      }
      if(output&&size[0]>1000)await page.screenshot({path:resolve(output,mode+'-'+place.id+'.jpg'),quality:86})
      if(i===0){
        await page.locator('#layers-btn').click()
        const toggle=page.getByRole('switch',{name:'Culture',exact:true})
        await toggle.uncheck()
        await page.waitForFunction(()=>window.thaiCiv.diagnostics().culture.count===0)
        await toggle.check()
        await page.waitForFunction(()=>window.thaiCiv.diagnostics().culture.count>0)
        await page.keyboard.press('Escape')
      }
      await page.locator('#discover-visit [data-action="return"]').click()
      await page.waitForFunction(()=>window.thaiCiv.state().fittingCountry)
    }
    if(size[0]>1000)await checkCityElephants(page,mode)
    await page.emulateMedia({reducedMotion:'no-preference'})
    // A fresh view near Yasothon animates without first opening Discover.
    const capital=page.getByRole('button',{name:'Open Yasothon on the map',exact:true})
    await page.locator('#search-btn').click()
    if(!(await capital.isVisible()))await page.getByRole('searchbox',{name:'Search provinces in English or Thai'}).fill('Yasothon')
    await capital.click()
    await page.waitForFunction(()=>window.thaiCiv.diagnostics().culture.visibleIds.includes('yasothon-bun-bang-fai'))
    assert.deepEqual(errors,[])
    console.log(mode,size.join('×'),selected.length,'scenes, layer switch, automatic display and bilingual navigation passed')
  }finally{await context.close()}
}
async function main(){
  const {culturePlaces}=await import('../culture-places.js')
  const {adventureLandmarks}=await import('../adventure-routes.js')
  const {createCultureField}=await import('../culture-scenes.js')
  const data=async name=>JSON.parse(await readFile(resolve(__dirname,'../data/'+name+'.json'),'utf8'))
  const [ dataset,rivers,cultureRivers ]=await Promise.all([data('provinces'),data('rivers'),data('culture-waterways')])
  const {combineProvincialPlaces}=await import('../provincial-culture.js')
  const cultureCount=combineProvincialPlaces([...await data('places'),...culturePlaces,...adventureLandmarks],
    await data('provincial-culture')).filter(place=>place.interests.includes('culture')).length
  const provinces=new Map(dataset.provinces.map(p=>[p.id,p]))
  assert.equal(new Set(culturePlaces.map(p=>p.id)).size,21)
  assert.equal(new Set(culturePlaces.map(p=>provinces.get(p.provinceId).region)).size,6)
  assert.equal(culturePlaces.filter(p=>p.model).length,6)
  const field=createCultureField(culturePlaces,dataset.provinces,[...rivers,...cultureRivers])
  for(const [activity,types] of Object.entries({
    barges:['royal','escort'], race:['raceboat'], lanterns:['krathong'], fishing:['fishing'],
  })){
    const place=culturePlaces.find(p=>p.activity===activity)
    const sample=time=>field.collect({center:place.coordinates,level:2,visible:()=>true,visitId:place.id,time})
      .filter(item=>item.id===place.id&&types.includes(item.kind)&&item.river)
    const first=sample(0), later=sample(2)
    assert.ok(first.length>1)
    assert.notEqual(first[0].z,later[0].z)
    assert.ok(first.every(item=>Number.isFinite(item.x)&&Number.isFinite(item.z)))
    if(activity==='barges')assert.equal(first.length,5)
    if(activity==='race')assert.equal(first.length,2)
  }
  if(output)await mkdir(output,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']})
  try{
    for(const mode of ['webgl','canvas'])for(const size of profiles)await checkProfile(browser,mode,size,culturePlaces,cultureCount)
  }finally{await browser.close()}
}
main().catch(error=>{ console.error(error);process.exitCode=1 })
