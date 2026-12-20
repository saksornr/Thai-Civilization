// Actual pointer drags, keyboard play, rotation, replays and effect muting.
const assert=require('node:assert/strict')
const {mkdir}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium}=require('playwright-core')
const shots=process.env.ATLAS_SHOTS
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const weaver='province-38-event',star='province-47-event',boat='province-96-event'

async function test(browser,mode){
  const mobile=mode==='canvas'
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
  const cdp=mobile?await page.context().newCDPSession(page):null
  page.setDefaultTimeout(11000)
  const errors=[]
  page.on('pageerror',error=>errors.push(String(error)))
  page.on('console',message=>{
    if(/shader error|webgl: invalid|gl_invalid|program not valid/i.test(message.text()))errors.push(message.text())
  })
  await page.route(/^https:\/\//,r=>r.abort())
  await page.addInitScript(mode=>{
    localStorage.setItem('thaiciv-renderer',mode)
    window.cueCount=0
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){window.cueCount++;return start.apply(this,args)}
  },mode)
  const $=selector=>page.locator(selector)
  const cues=()=>page.evaluate(()=>window.cueCount)
  const work=$('.fieldwork-theater')
  const inks=async(colors)=>{
    const drawing=$('.game-reward .local-souvenir svg')
    const image=await drawing.evaluate(el=>el.outerHTML)
    for(const color of colors)assert(image.includes(color),'Missing souvenir ink '+color)
    assert(!image.includes('undefined'))
  }
  const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-journeys-v1')))
  const press=async control=>{
    const el=typeof control==='string'?$(control):control
    if(mobile)await el.tap()
    else await el.press('Enter')
  }
  const action=name=>press(work.getByRole('button',{name,exact:true}))
  const shot=async name=>{
    if(!shots)return
    await page.waitForTimeout(600)
    await page.screenshot({path:join(shots,mode+'-'+name+'.png')})
  }
  const waitKind=async kind=>$('.fieldwork-theater[data-craft="'+kind+'"]').waitFor()
  const open=async id=>{
    await press('#minigames-open')
    await press('.library-game[data-game="'+id+'"]')
    await work.waitFor()
  }
  const drag=async (x1,x2,y)=>{
    const canvas=work.locator('canvas')
    await canvas.scrollIntoViewIfNeeded()
    const rect=await canvas.boundingBox()
    const x=pos=>rect.x+pos*rect.width/360
    const center=rect.y+rect.height*y/132
    if(mobile){
      for(let i=0;i<=6;i++)
        await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
          touchPoints:[{x:x(x1+(x2-x1)*i/6),y:center}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      await page.mouse.move(x(x1),center)
      await page.mouse.down()
      await page.mouse.move(x(x2),center,{steps:6})
      await page.mouse.up()
    }
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
    await press('#journey-card .journey-play')
    await waitKind('light')
    await drag(47,258,89)
    await waitKind('float')
    await drag(53,218,85)
    await $('.game-reward').waitFor()
    assert.equal((await ledger()).gold.length,1)
    assert(await cues()>0)
    await shot('river')
    await press('.fieldwork-visit')
    await shot('festival')
    await press('.festival-view button:last-child')
    await press('.play-nav [data-game-effects]')
    const mutedCount=await cues()
    await press('#journeys-open')
    await press('.route-tile[data-route=stars]')
    await press('.route-left .journey-play')
    await waitKind('weave')
    for(const [i,color] of [...'2102'].entries()){
      await press(work.locator('.shuttle-colors button').nth(+color))
      await drag(i%2?311:48,i%2?48:311,93-i*15)
      if(i===2){
        assert.equal(await $('.gold-goal .matched').count(),3)
        await shot('loom')
      }
    }
    await $('.game-reward').waitFor()
    assert.deepEqual((await ledger()).designs[weaver],[2,1,0,2])
    assert((await ledger()).gold.includes(weaver))
    await inks(['#51a6b0','#efbe5a','#cf4454'])
    await shot('cloth')
    await press('.continue-journey')
    await waitKind('decorate')
    if(mobile)await page.setViewportSize({width:844,height:390})
    const color=work.locator('select').first()
    for(const hue of '10220'){
      await color.selectOption(hue)
      await action('Apply paper')
    }
    await action('Switch on star')
    assert.equal(await $('.gold-goal .matched').count(),5)
    await shot('star-preview')
    await action('Take to parade')
    await $('.game-reward').waitFor()
    assert.deepEqual((await ledger()).designs[star],[1,0,2,2,0])
    assert((await ledger()).gold.includes(star))
    await inks(['#edb952','#e45c6e','#5dbba1'])
    await shot('star')
    await press('.continue-journey')
    await waitKind('fireboat')
    await action('Mount frame')
    for(const slot of '6543210'){
      await work.locator('select').selectOption(slot)
      await action('Place lamp')
    }
    await action('Light boat')
    await $('.game-reward .souvenir').waitFor()
    assert.equal((await ledger()).gold.length,4)
    assert.equal(await cues(),mutedCount)
    await press('.fieldwork-visit')
    await shot('fireboat')
    await press('.festival-view button:last-child')
    await press('.play-nav [data-game-effects]')
    if(mobile)await page.setViewportSize({width:390,height:844})
    await open(boat)
    for(const hue of '210'){
      await work.locator('select').selectOption(hue)
      await work.locator('input[type=range]').press('End')
    }
    await shot('painted-boat')
    await action('Finish painting')
    await $('.game-reward').waitFor()
    const finished=await ledger()
    assert(finished.gold.includes(boat))
    assert.deepEqual(finished.designs[boat],[2,1,0])
    await inks(['#63d4b5','#f3c25b','#ed6871'])
    assert(await cues()>mutedCount)
    await shot('prow')
    await press('.fieldwork-replay')
    await waitKind('kolae-paint')
    await work.locator('select').selectOption('3')
    await work.locator('input[type=range]').press('End')
    await press('.fieldwork-back')
    assert.deepEqual(await ledger(),finished)
    await open('chon-buri-buffalo')
    await shot('race')
    await press('.fieldwork-back')
    assert.deepEqual(errors,[])
    console.log(mode,'passed · lantern drag, Stars on the Mekong gold, muted cues, rotation, custom boat and cancelled repaint')
  }catch(error){
    await shot('failed')
    console.error(await $('.fieldwork-panel').innerText({timeout:800}).catch(()=>''),errors)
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
