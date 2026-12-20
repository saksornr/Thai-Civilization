// Transfer a real download from a desktop browser to a fresh phone context.
// Preview and cancel are read-only. Re-import and reload preserve records.
const assert=require('node:assert/strict')
const {mkdir,readFile}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium,webkit}=require('playwright-core')
const shots=process.env.ATLAS_SHOTS
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const race='chon-buri-buffalo',mask='dan-sai-phi-ta-khon',lamp='chiang-mai-loi-krathong'
const stampKey='thaiciv-culture-passport-v1',journalKey='thaiciv-journeys-v1'

async function device(browser,mobile,backup){
  const language=mobile?'th':'en'
  const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:800},
    isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',acceptDownloads:true})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/^https:/,req=>req.abort())
  const $=selector=>page.locator(selector)
  const press=selector=>mobile?$(selector).tap():$(selector).click()
  const ready=async()=>{
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
  }
  const shot=async label=>{
    if(!shots)return
    await page.waitForTimeout(130)
    await page.screenshot({path:join(shots,'journal-'+language+'-'+label+'.png')})
  }
  const data=()=>page.evaluate(([stampKey,journalKey])=>({
    stamps:JSON.parse(localStorage.getItem(stampKey)),details:JSON.parse(localStorage.getItem(journalKey))
  }),[stampKey,journalKey])
  const fit=async selector=>assert(await $(selector).evaluate(el=>el.scrollWidth<=el.clientWidth+1),selector+' overflows')
  const pick=async buffer=>{
    const pending=page.waitForEvent('filechooser')
    await press('.journal-import')
    await (await pending).setFiles({name:'journal.json',mimeType:'application/json',buffer})
    await $('.transfer-status').waitFor()
  }
  try{
    await page.addInitScript(({stampKey,journalKey,language,race,mask,lamp})=>{
      if(localStorage.getItem(stampKey))return
      const phone=language==='th'
      localStorage.setItem('thaiciv-culture-passport-language',language)
      localStorage.setItem('thaiciv-renderer','canvas')
      localStorage.setItem(stampKey,JSON.stringify(phone?[mask,race]:[mask,race,lamp]))
      localStorage.setItem(journalKey,JSON.stringify({
        gold:phone?[]:[mask,race],active:'coast',records:{[race]:phone?4520:3800},
        latest:{[race]:phone?4550:4300},designs:{[mask]:phone?[3,3,3]:[0,2,1]},pawprints:phone?[]:[lamp]
      }))
    },{stampKey,journalKey,language,race,mask,lamp})
    await page.goto(url)
    await ready()
    if(!await $('#help-btn').isVisible())await press('#atlas-tools-toggle')
    await press('#help-btn')
    await $('.guide-picture').waitFor()
    assert.equal(await $('#hud-help').getAttribute('lang'),language)
    assert.equal(await $('.guide-step').count(),6)
    await fit('#hud-help')
    await shot('guide')
    await press('.guide-switch button:last-child')
    assert(await $('.guide-pages kbd').count()>8)
    await fit('#hud-help')
    await shot('keys')
    await press('#hud-help [data-modal-close]')
    if(mobile&&await $('#atlas-tools-toggle').getAttribute('aria-expanded')==='true')await press('#atlas-tools-toggle')
    await press('#minigames-open')
    await press('.library-tabs button:nth-child(2)')
    await press('.journal-transfer summary')
    if(backup){
      const before=await data()
      for(const bad of ['{}','not json','x'.repeat(65537)]){
        await pick(Buffer.from(bad))
        assert.equal(await $('.journal-merge').count(),0)
        assert.deepEqual(await data(),before)
      }
      await pick(backup)
      await $('.journal-merge').waitFor()
      await fit('.passport-content')
      await shot('preview')
      assert.deepEqual(await data(),before)
      await press('.journal-cancel')
      assert.deepEqual(await data(),before)
      for(let i=0;i<2;i++){
        await pick(backup)
        await press('.journal-merge')
        await $('.transfer-status').waitFor()
        assert.equal(await $('.stamp-spread button').count(),3)
        assert.equal(await $('.stamp-spread .journey-icon').count(),2)
      }
      await shot('merged')
      await page.reload()
      await ready()
      const {stamps,details}=await data()
      assert.equal(stamps.length,3)
      assert.deepEqual(details.gold,[mask,race])
      assert.deepEqual(details.pawprints,[lamp])
      assert.equal(details.records[race],3800)
      assert.equal(details.latest[race],4550)
      assert.deepEqual(details.designs[mask],[3,3,3])
    }else{
      const waiting=page.waitForEvent('download')
      await press('.journal-export')
      const file=await waiting
      assert.equal(file.suggestedFilename(),'ThaiCiv-journal.json')
      backup=await readFile(await file.path())
      assert.equal(JSON.parse(backup).format,'ThaiCiv')
      await pick(backup)
      await fit('.passport-content')
      await shot('preview')
    }
    assert.deepEqual(errors,[])
    return backup
  }catch(error){await shot('error');throw error}
  finally{await page.close()}
}
;(async()=>{
  if(shots)await mkdir(shots,{recursive:true})
  const browser=process.env.ATLAS_WEBKIT?await webkit.launch({executablePath:process.env.ATLAS_WEBKIT}):
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME})
  try{
    const backup=await device(browser,false)
    await device(browser,true,backup)
    console.log('Journal backup passed · English desktop to Thai phone · guide, validation, preview, cancel, merge, duplicate and reload')
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
