// Returning players should get every earned image, with no invented medals.
const assert=require('node:assert/strict')
const {readFile,mkdir}=require('node:fs/promises')
const {join}=require('node:path')
const {chromium,webkit}=require('playwright-core')
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
const shots=process.env.ATLAS_SHOTS

async function album(browser,language,ids) {
  const mobile=language==='th'
  const page=await browser.newPage({viewport:mobile?{width:360,height:780}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,offline:url.startsWith('file:'),acceptDownloads:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(String(error)))
  page.setDefaultTimeout(12000)
  if(!url.startsWith('file:'))await page.route(/^https:\/\//,route=>route.abort())
  await page.addInitScript(({ids,language})=>{
    localStorage.setItem('thaiciv-culture-passport-v1',JSON.stringify(ids))
    localStorage.setItem('thaiciv-culture-passport-language',language)
    localStorage.setItem('thaiciv-renderer','canvas')
  },{ids,language})
  const $=s=>page.locator(s)
  const shot=async name=>{
    if(!shots)return
    await page.waitForTimeout(200)
    await page.screenshot({path:join(shots,'album-'+language+'-'+name+'.png')})
  }
  const press=async s=>mobile?$(s).tap():$(s).click()
  try{
    await page.goto(url)
    await page.waitForFunction(()=>window.thaiCiv)
    await page.evaluate(()=>document.fonts.ready)
    assert.equal(await $('#journey-card .journey-art').getAttribute('data-art'),'thailand')
    await press('#journey-card .journey-play')
    await $('.save-atlas').waitFor()
    assert.equal(await $('.stamp-spread button').count(),77)
    assert.equal(await $('.stamp-spread .journey-icon').count(),0)
    assert.equal(await $('.album-regions .explored').count(),6)
    assert(await $('.passport-content').evaluate(node=>node.scrollWidth<=node.clientWidth+1))
    await shot('full')
    const pending=page.waitForEvent('download')
    await press('.save-atlas')
    const download=await pending
    assert.equal(download.suggestedFilename(),'ThaiCiv-77-provinces-'+language+'.png')
    const png=await readFile(await download.path())
    assert.equal(png.readUInt32BE(16),2100)
    assert.equal(png.readUInt32BE(20),3420)
    if(shots)await download.saveAs(join(shots,download.suggestedFilename()))
    await press('.album-regions button:first-child')
    assert.equal(await $('.route-tile').count(),5)
    await press('.library-tabs button:nth-child(4)')
    assert.equal(await $('.route-tile .souvenir').count(),23)
    const pictures=await $('.route-tile .journey-art').evaluateAll(nodes=>nodes.map(node=>{
      const style=getComputedStyle(node,'::before')
      if(node.clientHeight<64||style.backgroundImage==='none')return null
      return style.backgroundImage+' '+style.backgroundPosition
    }))
    assert(!pictures.includes(null))
    assert.equal(new Set(pictures).size,23)
    await shot('postcards')
    // Open the collection through its controls so the offline package gets
    // the same coverage as the hosted game, including both PNG downloads.
    const routes=await $('.route-tile').evaluateAll(nodes=>nodes.map(node=>node.dataset.route))
    assert.equal(new Set(routes).size,23)
    const exports=new Set()
    for(const route of routes){
      await press('.route-tile[data-route="'+route+'"]')
      await $('.postcard-holder .souvenir').waitFor()
      if(route==='prow')await shot('prow')
      for(const side of ['','-note']){
        if(side){
          await press('.turn-postcard')
          await $('.travel-note').waitFor()
          assert((await $('.travel-note p').textContent()).length>60,route+' note')
          if(route==='prow')await shot('written')
        }
        assert(await $('.passport-content').evaluate(node=>node.scrollWidth<=node.clientWidth+1),route+' overflows')
        const pending=page.waitForEvent('download')
        await press('.save-postcard')
        const image=await pending
        const name=image.suggestedFilename()
        assert.equal(name,'ThaiCiv-'+route+side+'-'+language+'.png')
        const bytes=await readFile(await image.path())
        assert.equal(bytes.toString('ascii',1,4),'PNG')
        assert.equal(bytes.readUInt32BE(16),1600)
        assert.equal(bytes.readUInt32BE(20),1000)
        if(shots&&route==='prow'&&side)await image.saveAs(join(shots,name))
        exports.add(name)
        await image.delete()
      }
      await press('.turn-postcard')
      await $('.postcard-holder .souvenir').waitFor()
      await press('.library-tabs button:nth-child(4)')
    }
    assert.equal(exports.size,46)
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('thaiciv-culture-passport-v1'))),ids)
    assert.deepEqual(errors,[])
    console.log('Full album passed ·',language,'· 77 old stamps, 6 regions, 46 postcard sides and poster download')
  }catch(error){await shot('failure');throw error}
  finally{await page.close()}
}

;(async()=>{
  const {journeyCatalogue}=await import('../journey-catalogue.js')
  const groups=journeyCatalogue(require('../data/provinces.json').provinces,require('../data/provincial-culture.json'))
  const ids=groups.map(g=>g.games[0].id)
  if(shots)await mkdir(shots,{recursive:true})
  const browser=process.env.ATLAS_WEBKIT?await webkit.launch({executablePath:process.env.ATLAS_WEBKIT}):await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME})
  try{for(const lang of ['en','th'])await album(browser,lang,ids)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
