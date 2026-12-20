// Reopen two saved festivals, compose a photograph, change the lighting
// and save it again. Exercise real WebGL readback and canvas re-rendering.
const assert=require('node:assert/strict')
const {mkdir,readFile}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium}=require('playwright-core')
const shots=process.env.ATLAS_SHOTS
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const thaiBoat='province-48-event'
const north='chiang-mai-loi-krathong'
async function test(browser,mode){
  const lightweight=mode==='canvas'
  const page=await browser.newPage({
    viewport:lightweight?{width:375,height:812}:{width:1280,height:800},
    isMobile:lightweight,hasTouch:lightweight,reducedMotion:'reduce',
  })
  page.setDefaultTimeout(11000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/shader error|gl_invalid|webgl: invalid|program not valid/i.test(m.text()))errors.push(m.text())})
  await page.route(/^https:/,request=>request.abort())
  await page.addInitScript(([mode,ids])=>{
    localStorage.setItem('thaiciv-renderer',mode)
    localStorage.setItem('thaiciv-culture-passport-v1',JSON.stringify(ids))
    localStorage.setItem('thaiciv-culture-passport-language',mode==='canvas'?'th':'en')
    localStorage.setItem('thaiciv-journeys-v1',JSON.stringify({gold:ids.slice(0,1)}))
  },[mode,[thaiBoat,north]])
  const $=selector=>page.locator(selector)
  async function press(selector){
    const element=$(selector)
    if(lightweight)await element.tap()
    else await element.press('Enter')
  }
  const shot=async id=>{
    if(!shots)return
    await page.waitForTimeout(530)
    await page.screenshot({path:join(shots,mode+'-'+id+'.png')})
  }
  const pose=()=>page.evaluate(()=>window.thaiCiv.diagnostics())
  async function save(id,light){
    const pending=page.waitForEvent('download')
    await press('.festival-photo')
    const file=await pending
    const suffix=lightweight?'th':'en'
    assert.equal(file.suggestedFilename(),'ThaiCiv-festival-'+id+'-'+suffix+'.png')
    const png=await readFile(await file.path())
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),1680)
    assert.equal(png.readUInt32BE(20),1240)
    assert(png.length>90000,'Photo is unexpectedly blank')
    if(shots)await file.saveAs(join(shots,light+'-'+file.suggestedFilename()))
    return png
  }
  try{
    await page.goto(url)
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
    const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-journeys-v1')))
    const stored=await ledger()
    for(const [region,id] of [[48,thaiBoat],[50,north]]){
      await press('#minigames-open')
      await press('.library-tabs button:nth-child(2)')
      await press('.stamp-spread [data-province="'+region+'"]')
      await press('.place-note .revisit-festival')
      await $('.festival-view').waitFor()
      await page.waitForFunction(()=>document.body.dataset.festivalLight==='night')
      await page.waitForTimeout(400)
      const before=await pose()
      await shot(region+'-night')
      const dusk=await save(id,'night')
      await press('.festival-view button:first-of-type')
      assert.equal(await $('body').getAttribute('data-festival-light'),'day')
      await press('.festival-zoom')
      if(!lightweight){
        await press('.festival-rotate.right')
        await page.waitForFunction(yaw=>window.thaiCiv.diagnostics().yaw>yaw,before.yaw)
        const yaw=(await pose()).yaw
        await page.mouse.move(610,396)
        await page.mouse.down()
        await page.mouse.move(750,435,{steps:6})
        await page.mouse.up()
        await page.waitForFunction(y=>window.thaiCiv.diagnostics().yaw<y,yaw)
        assert((await pose()).distance<before.distance)
      }
      await shot(region+'-near')
      const day=await save(id,'day')
      assert(!dusk.equals(day))
      await $('#map .atlas-canvas').press('Home')
      await page.waitForFunction(()=>document.querySelector('.festival-zoom').title===(
        document.documentElement.lang==='th'?'ซูมเข้า':'Zoom in'))
      assert.equal(await $('body').getAttribute('data-fieldwork'),'festival')
      if(!lightweight)await page.waitForFunction(old=>Math.abs(window.thaiCiv.diagnostics().yaw-old)<.01,before.yaw)
      await press('.festival-view button:last-child')
      await $('.festival-camera').waitFor({state:'hidden'})
      assert.deepEqual(await ledger(),stored)
      await page.waitForFunction(()=>!document.body.dataset.fieldwork)
    }
    assert.deepEqual(errors,[])
    console.log(mode,'festival camera OK · four 1680 × 1240 photographs, lighting, zoom and saved medals')
  }catch(error){
    console.log('Page errors',errors)
    console.log('Current view',await pose().then(p=>[p.renderer,p.yaw,p.distance]).catch(()=>null))
    await shot('error')
    throw error
  }finally{await page.close()}
}
;(async()=>{
  if(shots)await mkdir(shots,{recursive:true})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME,
    args:['--enable-unsafe-swiftshader']})
  try{
    for(const mode of ['canvas','webgl'])if(!process.env.ATLAS_MODE||mode===process.env.ATLAS_MODE)await test(browser,mode)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
