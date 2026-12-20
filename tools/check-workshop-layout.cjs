// Exercise the actual page styles and focus paths for every opening board.
// The map stays idle so layout checks don't depend on GPU timing.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.env.ATLAS_URL||'http://127.0.0.1:5173/'

async function mount(){
  const {createCultureFieldwork}=await import('./culture-fieldwork.js')
  const {combineProvincialPlaces}=await import('./provincial-culture.js')
  const {culturePlaces}=await import('./culture-places.js')
  const {provincialGame}=await import('./provincial-activities.js')
  const data=async name=>(await fetch('./data/'+name+'.json')).json()
  const catalogue=await data('provincial-culture')
  const places=combineProvincialPlaces([...await data('places'),...culturePlaces],catalogue)
  const provinces=new Map((await data('provinces')).provinces.map(p=>[p.id,p]))
  const games=places.filter(p=>provincialGame(p))
  const work=createCultureFieldwork({mapElement:document.querySelector('#map'),progress(){},
    placeById:new Map(places.map(p=>[p.id,{...p,provinceName:provinces.get(p.provinceId)?.name,
      provinceNameTh:provinces.get(p.provinceId)?.thai}]))})
  const panel=document.querySelector('.fieldwork-panel')
  const options={hasGold:()=>false,best:()=>null,personal:()=>null,onComplete(){},renderReward(){}}
  work.startActivity(games.find(p=>provincialGame(p).steps[0].craft).id,options)
  window.inspectBoards=thai=>{
    const errors=[]
    let controls=0
    document.documentElement.lang=thai?'th':'en'
    for(const place of games){
      const id=place.id
      work.startActivity(id,{...options,thai})
      const board=panel.querySelector('.workshop-board')
      if(!board){errors.push([id,'missing board']);continue}
      for(const el of panel.querySelectorAll('details'))el.open=true
      for(const el of [panel,board,panel.querySelector('.workshop-guide'),panel.querySelector('.fieldwork-theater')]){
        if(el.scrollWidth>el.clientWidth+2)errors.push([id,el.className,'horizontal overflow',el.scrollWidth-el.clientWidth])
      }
      for(const el of panel.querySelectorAll('button:enabled,input:enabled,select:enabled,summary')){
        if(!el.getClientRects().length)continue
        controls++
        el.scrollIntoView({block:'nearest',behavior:'instant'})
        const {x,y,width,height}=el.getBoundingClientRect()
        const hit=document.elementFromPoint(x+width/2,y+height/2)
        if(!hit||!el.contains(hit))errors.push([id,el.className||el.innerText||el.tagName,'blocked by',hit?.className])
      }
    }
    work.clear()
    return {errors,controls,boards:games.length}
  }
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME})
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',error=>errors.push(String(error)))
    await page.route('**/app.js',route=>route.fulfill({contentType:'text/javascript',body:''}))
    await page.route(/^https:/,route=>route.abort())
    await page.goto(url)
    await page.evaluate(mount)
    await page.locator('.workshop-board').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    let boards=0,controls=0
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height})
      for(const thai of [false,true]){
        const report=await page.evaluate(thai=>window.inspectBoards(thai),thai)
        assert.equal(report.boards,81)
        if(report.errors.length){
          console.log(width,height,thai?'Thai':'English',report.errors.length,JSON.stringify(report.errors.slice(0,7)))
          errors.push(...report.errors)
        }
        boards+=report.boards
        controls+=report.controls
      }
    }
    assert.equal(errors.length,0,JSON.stringify(errors.slice(0,3)))
    console.log('Workshop layout OK ·',boards,'boards,',controls,'reachable controls · both languages, six viewport sizes')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
