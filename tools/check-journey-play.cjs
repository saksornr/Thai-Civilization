// Browser integration for original saves, route selection, actual rewards,
// a completed journey, camera returns, bilingual replays and PNG export.
const assert=require('node:assert/strict')
const {readFile,mkdir}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium,webkit}=require('playwright-core')
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const shots=process.env.ATLAS_SHOTS
const race='chon-buri-buffalo',mask='dan-sai-phi-ta-khon'
async function check(browser,mode,th){
  const mobile=mode==='canvas'
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,offline:url.startsWith('file:'),
    reducedMotion:mobile?'reduce':'no-preference',acceptDownloads:true})
  page.setDefaultTimeout(13000)
  const errors=[]
  page.on('pageerror',error=>{errors.push(String(error));console.error(error)})
  if(!url.startsWith('file:'))await page.route(/^https?:\/\//,route=>{
    if(new URL(route.request().url()).origin===new URL(url).origin)return route.continue()
    return route.abort()
  })
  await page.addInitScript(({mode,th})=>{
    localStorage.setItem('thaiciv-renderer',mode)
    if(!localStorage.getItem('thaiciv-culture-passport-language'))
      localStorage.setItem('thaiciv-culture-passport-language',th?'th':'en')
  },{mode,th})
  const $=s=>page.locator(s)
  const t=(en,thai)=>th?thai:en
  const shot=async(name,delay=500)=>{
    if(!shots)return
    await page.waitForTimeout(delay)
    await page.screenshot({path:join(shots,mode+'-'+name+'.png')})
  }
  const press=async control=>{
    const node=typeof control==='string'?$(control):control
    if(mobile)await node.tap()
    else await node.click()
  }
  const panel=$('.fieldwork-panel')
  const work=panel.locator('.fieldwork-theater')
  const slide=value=>work.locator('input[type=range]').first().fill(String(value))
  const action=(en,thai)=>press(work.getByRole('button',{name:t(en,thai),exact:true}))
  const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-journeys-v1')))
  const stamps=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-culture-passport-v1')))
  const game=async id=>{
    await press('#minigames-open')
    await press('.library-game[data-game="'+id+'"]')
    await work.waitFor()
  }
  const ready=async()=>{
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
    await $('#journey-card .journey-play').waitFor()
    assert.equal(await page.evaluate(()=>document.body.dataset.mapMode),mode)
  }
  const result=async()=>$('.game-reward .result-title').waitFor()
  async function look(label){
    await press('.fieldwork-visit')
    await $('.festival-view').waitFor()
    assert.equal(await panel.isVisible(),false)
    await shot(label+'-venue',1250)
    const light=await $('body').getAttribute('data-festival-light')
    await press('.festival-view button:first-of-type')
    assert.notEqual(await $('body').getAttribute('data-festival-light'),light)
    if(label==='lanna'||label==='gold')await shot(label+'-alternate')
    await press('.festival-view .festival-results')
    await result()
  }
  try{
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await ready()
    await shot('map')
    const effects=$('.play-nav [data-game-effects]')
    assert.equal(await effects.getAttribute('aria-pressed'),'true')
    await press(effects)
    assert.equal(await effects.getAttribute('aria-pressed'),'false')
    await press('#journey-card .journey-play')
    await work.waitFor()
    await shot('lantern',1200)
    await slide(86)
    await panel.locator('[data-craft=float]').waitFor()
    await slide(63)
    await shot('float')
    await action('Release into the current','ปล่อยลงน้ำ')
    await result()
    assert.equal((await ledger()).gold.length,1)
    await shot('stamp',1100)
    await look('lanna')
    await press('.continue-journey')
    await panel.locator('[data-craft=salak-tree]').waitFor()
    // Finish this stop casually in the default order.
    for(let i=0;i<5;i++)await action('Hang item','แขวนของ')
    await shot('tree')
    await action('Finish tree','ประดับต้นเสร็จแล้ว')
    await result()
    assert.equal((await stamps()).length,2)
    assert.equal((await ledger()).gold.length,1)
    await press('.continue-journey')
    await panel.locator('[data-craft=rooster-bowl]').waitFor()
    for(const motif of '1203'){
      await work.locator('select').selectOption(motif)
      for(let i=0;i<3;i++)await action('Brush stroke','ลงสีด้วยพู่กัน')
    }
    await shot('bowl')
    await action('Finish bowl','ระบายสีชามเสร็จแล้ว')
    await result()
    assert.equal((await stamps()).length,3)
    assert.equal((await ledger()).gold.length,2)
    await shot('completed')
    await press('.postcard-link')
    await shot('postcard')
    const pending=page.waitForEvent('download')
    await press('.save-postcard')
    const download=await pending
    assert.equal(download.suggestedFilename(),'ThaiCiv-lanna-'+t('en','th')+'.png')
    const png=await readFile(await download.path())
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),1600)
    assert.equal(png.readUInt32BE(20),1000)
    if(shots)await download.saveAs(join(shots,download.suggestedFilename()))
    await press('.passport-close')
    await press('.fieldwork-back')
    await page.reload({waitUntil:'domcontentloaded'})
    await ready()
    assert.equal(await effects.getAttribute('aria-pressed'),'false')
    assert.equal(await $('#journey-card .journey-play').getAttribute('data-game'),race)
    await press('#journeys-open')
    await press('.library-tabs button:nth-child(4)')
    await shot('keepsakes')
    await press('.route-tile[data-route=lanna]')
    await $('.save-postcard').waitFor()
    await press('.passport-close')
    await press('#journey-card .journey-play')
    await panel.locator('[data-craft=buffalo-race]').waitFor()
    await shot('race',1200)
    const raceRun=async slow=>{
      await action('Start race','เริ่มแข่ง')
      if(slow)await page.waitForTimeout(2300)
      for(let i=0;i<10;i++){
        if(await $('.game-reward').count())break
        await page.waitForTimeout(300)
        if(await $('.game-reward').count())break
        await action('Stride','เร่งฝีเท้า')
      }
      await result()
      return (await ledger()).records[race]
    }
    const casual=await raceRun(true)
    assert(casual>4100)
    assert(!(await ledger()).gold.includes(race))
    await shot('red')
    await look('red')
    await press('.fieldwork-replay')
    const personal=await raceRun(false)
    assert(personal<=4100)
    assert((await ledger()).gold.includes(race))
    await shot('gold')
    await look('gold')
    await press('.fieldwork-replay')
    assert.equal(await raceRun(true),personal)
    const latest=(await ledger()).latest[race]
    assert(latest>4100)
    assert.equal((await stamps()).length,4)
    assert((await ledger()).gold.includes(race))
    assert((await $('.race-records').innerText()).includes((personal/1000).toFixed(2)))
    await press('.fieldwork-back')
    await game(mask)
    const paint=async colors=>{
      for(const [index,color] of colors.entries()){
        await press(work.locator('.workshop-tools').first().locator('button').nth(color))
        await work.locator('select').selectOption(String(index))
        await action('Paint area','ระบายสีส่วนนี้')
        if(index===1){
          await press('#atlas-language')
          await press('#atlas-language')
        }
      }
      await shot('mask-'+colors.join(''))
      await action('Finish mask','ลงสีเสร็จแล้ว')
      await result()
      assert.deepEqual((await ledger()).designs[mask],colors)
    }
    await paint([0,2,1])
    assert((await ledger()).gold.includes(mask))
    await press('.fieldwork-replay')
    await paint([3,1,2])
    assert((await ledger()).gold.includes(mask))
    await shot('mask-gold')
    await look('mask')
    await press('.fieldwork-back')
    await page.reload({waitUntil:'domcontentloaded'})
    await ready()
    await press('#minigames-open')
    await press('.library-tabs button:nth-child(2)')
    assert.equal(await $('.stamp-spread button').count(),5)
    await press('.stamp-spread [data-province="20"]')
    const journalRace=await $('.place-note .race-records strong').allTextContents()
    assert.deepEqual(journalRace.map(s=>parseFloat(s)),[latest,4100,personal].map(s=>Number((s/1000).toFixed(2))))
    await press('.library-tabs button:nth-child(2)')
    await press('.stamp-spread [data-province="42"]')
    await $('.place-note .local-souvenir').waitFor()
    await shot('mask-note')
    const before=await ledger()
    await press('.place-note .revisit-festival')
    await $('.festival-view').waitFor()
    await shot('return-to-festival',1100)
    await press('#atlas-language')
    await press('#atlas-language')
    await press('.festival-view button:last-child')
    await $('#journey-card .journey-play').waitFor()
    assert.deepEqual(await ledger(),before)
    assert.equal((await stamps()).length,5)
    await press('#journeys-open')
    await press('.route-tile[data-route=coast]')
    await press('.follow-route')
    await $('#journey-card .journey-play[data-game=province-21-landmark]').waitFor()
    await shot('return')
    assert.deepEqual(errors,[])
    console.log(mode,t('English','Thai'),'passed · full Lanna route, PNG, red & gold pennants, best time, custom crest, language and mute')
  }catch(error){
    console.error(mode,await panel.innerText({timeout:1200}).catch(()=>''),errors)
    await shot('failure',80)
    throw error
  }finally{await page.close()}
}
;(async()=>{
  if(shots)await mkdir(shots,{recursive:true})
  const browser=process.env.ATLAS_WEBKIT?await webkit.launch({executablePath:process.env.ATLAS_WEBKIT}):
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME,
    args:['--enable-unsafe-swiftshader']})
  try{
    for(const mode of ['canvas','webgl'])if(!process.env.ATLAS_MODE||mode===process.env.ATLAS_MODE)
      await check(browser,mode,mode==='canvas')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
