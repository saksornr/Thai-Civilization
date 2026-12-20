// Visit the first completed stop of all 23 journeys and spot Mali with
// touch, pointer or keyboard. No hidden app controls are used for the hunt.
const assert=require('node:assert/strict')
const {mkdir}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium}=require('playwright-core')
const shots=process.env.ATLAS_SHOTS
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'

async function run(browser,mode,ids,journeys){
  const light=mode==='canvas'
  const sizes=light?[[375,812],[844,390],[320,568],[568,320]]:[[1280,800],[390,844],[812,375],[360,740]]
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce',isMobile:light,hasTouch:true})
  page.setDefaultTimeout(13000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/shader error|gl_invalid|webgl: invalid|program not valid/i.test(m.text()))errors.push(m.text())})
  await page.route(/^https:/,request=>request.abort())
  await page.addInitScript(({mode,ids})=>{
    localStorage.setItem('thaiciv-renderer',mode)
    localStorage.setItem('thaiciv-culture-passport-v1',JSON.stringify(ids))
    localStorage.setItem('thaiciv-culture-passport-language',mode==='canvas'?'th':'en')
  },{mode,ids})
  const $=selector=>page.locator(selector)
  const shot=async label=>{
    if(!shots)return
    await page.screenshot({path:join(shots,mode+'-'+label+'.png')})
  }
  const press=async selector=>$(selector).press('Enter')
  const ready=async()=>{
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await $('body').getAttribute('data-map-mode'),mode)
  }
  const album=async()=>{
    await press('#journey-card .journey-play')
    await press('.mali-trail summary')
  }
  const cat=$('.mali-target')
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-journeys-v1')))
  let current
  try{
    await page.goto(url)
    await ready()
    for(const [i,route] of journeys.entries()){
      const [width,height]=sizes[i%4]
      current=route.id+' '+width+'x'+height
      await page.setViewportSize({width,height})
      await album()
      await press('[data-trail="'+route.id+'"]')
      await cat.waitFor()
      await page.waitForTimeout(light?100:380)
      const hit=await cat.evaluate(el=>{
        const r=el.getBoundingClientRect()
        const x=r.x+r.width/2,y=r.y+r.height/2
        const overlap=document.elementFromPoint(x,y)
        return {x,y,width:r.width,target:overlap?.className}
      })
      assert(Math.round(hit.width)>=44&&hit.x>0&&hit.x<width&&hit.y>0&&hit.y<height,JSON.stringify(hit))
      assert.equal(hit.target,'mali-target',JSON.stringify(hit))
      if(i<4)await shot(route.id)
      if(i%4===0){
        const zoomOut=await $('.festival-zoom').getAttribute('title')
        await press('.festival-zoom')
        assert.notEqual(await $('.festival-zoom').getAttribute('title'),zoomOut)
        await press('.mali-clue')
        await press('.mali-clue')
        assert.equal(await $('.festival-zoom').getAttribute('title'),zoomOut)
        assert(await cat.evaluate(el=>document.activeElement===el&&el.classList.contains('hinted')))
        await page.keyboard.press('Enter')
      }else if(i%3===1)await cat.tap()
      else await cat.click()
      await $('.mali-game.found').waitFor()
      assert.equal((await saved()).pawprints.length,i+1,current)
      if(i===1||i===22)await shot(route.id+'-found')
      await press('.festival-view button:last-child')
      await cat.waitFor({state:'hidden'})
      if(i===5)console.log(mode,'first six regions passed')
    }
    await page.reload()
    await ready()
    await album()
    assert.equal(await $('.mali-trail summary span').last().innerText(),'23 / 23')
    await shot('all')
    const book=await saved()
    await press('[data-trail=lanna]')
    await cat.waitFor()
    await cat.press('Enter')
    await press('.festival-view button:last-child')
    assert.deepEqual(await saved(),book)
    await press('#journeys-open')
    await press('.route-tile[data-route="lanna"]')
    await press('.turn-postcard')
    await $('.postmark-line').waitFor()
    await $('.travel-note .journey-icon').waitFor()
    const pending=page.waitForEvent('download')
    await press('.save-postcard')
    const print=await pending
    if(shots)await print.saveAs(join(shots,mode+'-mali.png'))
    assert.deepEqual(errors,[])
    console.log(mode,'Mali passed · 23 journeys, four viewport sizes, reload, repeated visits and postcard back')
  }catch(e){
    await shot('failure')
    console.error(current,errors)
    throw e
  }finally{await page.close()}
}

;(async()=>{
  const {journeyCatalogue}=await import('../journey-catalogue.js')
  const {journeys}=await import('../journeys.js')
  const groups=journeyCatalogue(require('../data/provinces.json').provinces,require('../data/provincial-culture.json'))
  const ids=groups.map(g=>g.games[0].id)
  if(shots)await mkdir(shots,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME,
    args:['--enable-unsafe-swiftshader']})
  try{
    for(const mode of ['canvas','webgl'])if(!process.env.ATLAS_MODE||mode===process.env.ATLAS_MODE)
      await run(browser,mode,ids,journeys)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
