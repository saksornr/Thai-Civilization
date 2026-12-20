// Build first with tools/build-portable.mjs, then run this with the same path.
// Run check-journey-play.cjs with ATLAS_URL=file:///... for a full offline quest.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium,webkit}=require('playwright-core')
const url=process.argv[2]?pathToFileURL(process.argv[2]).href:process.env.ATLAS_URL
assert(url?.startsWith('file:'),'Provide a portable HTML file')
async function run(){
  const apple=process.env.ATLAS_WEBKIT
  const browser=apple?await webkit.launch({executablePath:apple}):await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME,args:['--mute-audio']
  })
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:850},acceptDownloads:true})
  const errors=[],requests=[],consoleErrors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text().slice(0,200))})
  await page.addInitScript(()=>{
    if(window!==window.top)return
    localStorage.setItem('thaiciv-renderer','canvas')
    localStorage.setItem('thaiciv-culture-passport-v1','["chon-buri-buffalo"]')
    window.Worker=class extends Worker{
      constructor(...args){
        super(...args)
        this.addEventListener('message',e=>{if(e.data.bitmap)window.drewTile=true})
      }
    }
  })
  const $=selector=>page.locator(selector)
  try{
    await page.goto(url)
    await page.waitForFunction(()=>window.thaiCiv)
    await $('#journey-card .journey-play').waitFor()
    const counts=await page.evaluate(async()=>{
      const counts={}
      for(const [path,url] of Object.entries(window.__thaiCivFiles)){
        const ext=path.split('.').pop()
        if(['webp','png','svg'].includes(ext)){
          const image=new Image()
          image.src=url
          await image.decode()
          if(!image.naturalWidth)throw new Error(path)
        }else if(ext==='json')await (await fetch(url)).json()
        else if(ext==='woff')await new FontFace('Test','url("'+url+'")').load()
        counts[ext]=(counts[ext]||0)+1
      }
      return counts
    })
    assert.equal(counts.json,7)
    assert.equal(counts.woff,4)
    assert(counts.webp>=118)
    assert.equal(await $('#share-btn').isVisible(),false)
    await $('#minigames-open').click()
    await $('.library-game').first().waitFor()
    assert.equal(await $('.library-game').count(),81)
    await $('#passport-soundtrack').evaluate(el=>{el.muted=true})
    await $('.passport-music-toggle').click()
    await page.waitForFunction(()=>document.querySelector('#passport-soundtrack').currentTime>0)
    await $('.passport-music-toggle').click()
    assert(await $('#passport-soundtrack').evaluate(el=>el.paused))
    await $('.library-tabs button:nth-child(2)').click()
    await $('.stamp-spread [data-province="20"]').click()
    await $('.journal-photo img').first().scrollIntoViewIfNeeded()
    await $('.journal-photo img').first().evaluate(img=>img.decode())
    await $('.journal-credits-link').click()
    const frame=page.frameLocator('.local-credits iframe')
    await frame.locator('html[lang=en] details').last().waitFor({state:'attached'})
    assert.equal(await frame.locator('details').count(),77)
    await frame.locator('#switch').click()
    await frame.locator('html[lang=th] details').last().waitFor({state:'attached'})
    assert.equal(await frame.locator('details').count(),77)
    await frame.locator('#back').click()
    await $('.local-credits').waitFor({state:'detached'})
    assert(await $('#passport-dialog').isVisible())
    await $('.passport-close').click()
    await $('#search-btn').click()
    await page.getByRole('button',{name:'Open Bangkok on the map',exact:true}).click()
    await page.waitForFunction(()=>window.drewTile)
    assert.deepEqual(requests,[])
    assert.deepEqual(errors,[])
    assert.deepEqual(consoleErrors,[])
    console.log(apple?'WebKit':'Chromium','offline · resources',counts,'· music, saved stamps, photos, credits in both languages, map tiles, no web requests')
  }finally{
    const resources=await page.evaluate(()=>Object.fromEntries(Object.entries(window.__thaiCivFiles||{}).map(([k,v])=>[v,k]))).catch(()=>({}))
    const reports=consoleErrors.map(e=>e.replace(/blob:[^ ]+?\/[\w-]+/g,ref=>resources[ref]||ref))
    if(reports.length||errors.length)console.log('Browser reports',reports.slice(0,12),errors)
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
