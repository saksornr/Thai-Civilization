// Exercise the public workshop controls in Chromium. No hidden state, game
// shortcuts or direct score changes. A paused browser clock keeps timing repeatable.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')

async function run(){
  const tour=process.argv.includes('--tour')
  const mode=process.env.ATLAS_MODE||'canvas'
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.ATLAS_CHROME,
    args:['--enable-unsafe-swiftshader','--mute-audio']})
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    const base=process.env.ATLAS_URL||'http://127.0.0.1:5173/'
    const errors=[]
    page.on('pageerror',error=>errors.push(String(error)))
    await page.clock.install({time:new Date('2026-03-01T00:00:00Z')})
    if(tour){
      await page.addInitScript(mode=>localStorage.setItem('thaiciv-renderer',mode),mode)
      await page.route(/^https:\/\//,route=>route.abort())
      await page.goto(base)
      await page.waitForFunction(()=>window.thaiCiv)
      assert.equal(await page.locator('body').getAttribute('data-map-mode'),mode)
      await page.locator('.play-nav [data-game-effects]').click()
      await page.exposeFunction('milestone',message=>console.log(mode,message))
    }else{
      await page.route('**/workshop-test.html',route=>route.fulfill({
        contentType:'text/html',body:'<!doctype html><main><div id="map"></div></main>',
      }))
      await page.goto(new URL('workshop-test.html',base).href)
    }
    await page.clock.pauseAt(new Date('2026-03-01T00:01:00Z'))
    await page.exposeFunction('advanceTime',async (ms,continuous=false)=>{
      // During a whole-country trip, skip idle map frames but still execute
      // nested completion timers and the last two frames of each movement.
      if(!tour||continuous||ms<=32)return page.clock.runFor(ms)
      await page.clock.fastForward(ms-32)
      await page.clock.runFor(32)
    })
    const results=await page.evaluate(solveAll,process.argv.slice(2))
    const failed=results.filter(row=>row.error)
    for(const row of failed)console.error(row.id,row.error,row.controls)
    if(process.argv.includes('--describe')){
      for(const row of results)console.log(row.kind,row.controls)
      return
    }
    assert.deepEqual(errors,[])
    assert.equal(failed.length,0)
    assert.equal(results.length,162)
    console.log('Played all 81 minigames twice, once casually and once to gold, via workshop controls, including every step and optional puzzle.')
    if(tour){
      await page.clock.resume()
      await page.reload()
      await page.waitForFunction(()=>window.thaiCiv)
      assert.deepEqual(await page.locator('.journal-totals span').allTextContents(),['77 / 77','23 / 23','81 / 81'])
      await page.locator('#minigames-open').click()
      assert.equal(await page.locator('.library-game.medallist').count(),81)
      await page.locator('.library-tabs button:nth-child(2)').click()
      assert.equal(await page.locator('.stamp-spread button').count(),77)
      assert.deepEqual(errors,[])
      console.log('All 77 stamps, 23 postcards and 81 medals survived a reload.')
      return
    }
    const reduced=await page.evaluate(solveAll,['--finish-line'])
    await page.emulateMedia({reducedMotion:'no-preference'})
    const animated=await page.evaluate(solveAll,['--finish-line'])
    assert.deepEqual(reduced,animated)
    assert.deepEqual(animated,[{ms:4099,won:true},{ms:4100,won:true},{ms:4101,won:false}])
    assert.deepEqual(errors,[])
    console.log('The last accepted stride scores identically at 4.099, 4.100 and 4.101 seconds with and without motion.')
  }finally{await browser.close()}
}
async function solveAll(args){
  const {createCultureFieldwork}=await import('./culture-fieldwork.js')
  const {combineProvincialPlaces}=await import('./provincial-culture.js')
  const {culturePlaces}=await import('./culture-places.js')
  const {provincialGame}=await import('./provincial-activities.js')
  await import('./culture-crafts.js')
  const data=async name=>(await fetch('./data/'+name+'.json')).json()
  const catalogue=await data('provincial-culture')
  const places=combineProvincialPlaces([...await data('places'),...culturePlaces],catalogue)
  const games=places.filter(p=>provincialGame(p))
  const tour=args.includes('--tour')
  let work
  if(!tour){
    document.querySelector('main').innerHTML='<div id="map"></div>'
    work=createCultureFieldwork({mapElement:document.querySelector('#map'),progress(){},
      placeById:new Map(places.map(p=>[p.id,{...p,provinceName:p.provinceId}]))})
  }
  const panel=document.querySelector('.fieldwork-panel')
  const find=(query)=>[...panel.querySelectorAll('.fieldwork-theater '+query)].filter(el=>!el.closest('[hidden]'))
  const describe=()=>find(':is(button,select,input)').map(n=>{
    const name=n.getAttribute('aria-label')||n.textContent
    return (n.disabled?'!':'')+name+(n.options?'['+[...n.options].map(o=>o.value).join(',')+']':n.type==='range'?'['+n.min+'..'+n.max+']':'')
  }).join(' ')
  const click=(label,n=1)=>{
    for(let i=0;i<n;i++){
      const control=typeof label==='string'?find('button').find(n=>n.textContent===label):find('button')[label]
      if(!control||control.disabled)throw Error('Cannot press '+label)
      control.click()
    }
  }
  const input=(type,index,v,event)=>{
    const node=find(type)[index]
    if(!node||node.disabled)throw Error('Cannot set '+type+' '+index+' to '+v)
    node.value=v
    if(Number(node.value)!==Number(v)||node.selectedOptions?.[0]?.disabled)throw Error('Unavailable '+type+' value '+v)
    node.dispatchEvent(new Event(event,{bubbles:true}))
  }
  const select=(v,i=0)=>input('select',i,v,'change')
  const slide=(v,i=0)=>input('input[type=range]',i,v,'input')
  const end=()=>slide(Number(find('input[type=range]')[0].max))
  const pick=(sequence,button,finish,n=1)=>{
    for(const index of sequence){select(index);click(button,n)}
    if(finish)click(finish)
  }
  const seal=()=>{
    const puzzle=panel.querySelector('.seal-puzzle')
    if(!puzzle)return
    puzzle.querySelector('summary').click()
    for(const tile of puzzle.querySelectorAll('button')){
      for(let turn=0;turn<3&&!tile.getAttribute('aria-label').endsWith('· 0°');turn++)tile.click()
    }
    if(!puzzle.classList.contains('solved'))throw Error('Stamp puzzle')
  }
  const advance=window.advanceTime
  const list=[]
  if(args.includes('--finish-line')){
    for(const lastGap of [499,500,501]){
      let score
      work.startActivity('chon-buri-buffalo',{thai:false,hasGold:()=>false,best:()=>null,personal:()=>null,
        onComplete:(id,value)=>{score=value},renderReward(){}})
      await advance(20)
      click('Start race')
      click('Stride') // An extra tap inside the cooldown must have no effect.
      for(let stride=0;stride<7;stride++){
        await advance(stride===6?lastGap:600)
        click('Stride')
      }
      await advance(260)
      list.push(score)
      work.clear()
    }
    return list
  }
  const visited=new Set(),provinces=new Set(),postcards=new Set()
  function nextPlace(casual,index){
    // A new player only needs the suggested Play button and 76 Next buttons.
    // The four extra games, and the second pass for gold, use the library.
    if(casual&&index<77){
      const launch=document.querySelector(index?'.game-reward .continue-journey':'#journey-card .journey-play')
      const place=games.find(p=>p.id===launch?.dataset.game)
      if(!place||provinces.has(place.provinceId))throw Error('Missing or repeated guided stop '+index)
      visited.add(place.id)
      provinces.add(place.provinceId)
      launch.click()
      return place
    }
    const place=casual?games.find(p=>!visited.has(p.id)):games[index]
    visited.add(place.id)
    panel.querySelector('.fieldwork-back').click()
    document.querySelector('#minigames-open').click()
    document.querySelector('.library-game[data-game="'+place.id+'"]').click()
    return place
  }
  function savedResult(id,casual,index){
    const title=panel.querySelector('.game-reward .result-title')?.textContent
    if(!title||panel.dataset.game!==id)throw Error('Missing result for '+id)
    const stampIds=JSON.parse(localStorage.getItem('thaiciv-culture-passport-v1'))
    const {gold}=JSON.parse(localStorage.getItem('thaiciv-journeys-v1'))
    if(!stampIds.includes(id)||stampIds.length!==visited.size||gold.length!==(casual?0:index+1))
      throw Error('Unexpected save after '+id)
    if(panel.querySelector('.postcard-link')){
      const route=panel.querySelector('.souvenir [data-art]').dataset.art
      if(postcards.has(route))throw Error('Repeated postcard '+route)
      postcards.add(route)
    }
    if(casual&&index===76){
      if(title!=='All 77 provinces!'||provinces.size!==77||postcards.size!==23||panel.querySelector('.continue-journey'))
        throw Error('Incomplete tour · '+title+' · '+postcards.size+' postcards')
      window.milestone('Guided trip complete · 77 different provinces, 23 postcards, no medals required')
    }
    return {won:gold.includes(id)}
  }
  for(const casual of (args.includes('--describe')?[false]:[true,false]))for(const [index,candidate] of games.entries()){
    const place=tour?nextPlace(casual,index):candidate
    const {id,provinceId}=place,game=provincialGame(place)
    let result,kind
    try{
      if(!tour)work.startActivity(id,{thai:false,hasGold:()=>false,best:()=>null,personal:()=>null,
        onComplete:(key,score)=>{if(key!==id||result)throw Error('Unexpected completion');return result=score},renderReward(){}})
      await advance(20)
      for(const step of game.steps){
        kind=step.craft||step.key
        if(args.includes('--describe'))break
        if(!casual)seal()
        switch(kind){
          case 'light':slide(casual?100:86);break
          case 'float':slide(casual?67:63);click('Release into the current');break
          case 'weave':{
            const order={26:'1201',38:'2102',40:'0101',46:'1021'}[provinceId]
            for(let i=0;i<4;i++){click(casual?0:+order[i]);slide(i%2?0:100)}
            break
          }
          case 'puppet':slide(casual?86:100);slide(0);break
          case 'paddle':
          case 'drum':{
            const period={15:720,52:560,55:860,65:810,66:680,37:750,49:620,86:650}[provinceId]
            for(let i=0;i<step.count;i++){if(i)await advance(casual?130:period);click(0)}
            break
          }
          case 'paint':
            for(const [i,c] of [0,2,1].entries()){click(casual?3:c);select(i);click('Paint area')}
            click('Finish mask');break
          case 'carve':for(let i=0;i<3;i++)end();click('Finish carving');break
          case 'shape':for(const size of [34,67,30]){slide(casual?size+3:size);click('Set shape')}break
          case 'lace':click('Lace next section',6);click('Finish hat');break
          case 'dye':for(const d of [100,0,100,0]){slide(casual&&d?92:d);await advance(1500)}click('Finish dyeing');break
          case 'straw':if(casual){select(1,1);click('Tie bundle')}for(let i=0;i<3;i++){select(i);select(i,1);click('Tie bundle')}click('Finish bird');break
          case 'toss':if(casual)click('Aim at boat');for(let i=0;i<2;i++){if(!casual)slide(i?63:40);click('Toss lotus');await advance(1100)}break
          case 'fireboat':click('Mount frame');pick(casual?'0123456':'6543210','Place lamp','Light boat');break
          case 'decorate':pick(casual?'03203':'10220','Apply paper','Switch on star');click('Take to parade');break
          case 'buffalo-race':click('Start race');for(let i=0;i<7;i++){await advance(casual?630:400);click('Stride')}break
          case 'salak-tree':pick(casual?'01234':'20134','Hang item','Finish tree');break
          case 'kolae-paint':for(const shade of '210'){select(casual?3:shade);end()}click('Finish painting');break
          case 'festival-launch':for(const angle of [67,34]){slide(casual?50:angle);click('Launch rocket');await advance(2000)}break
          case 'fruit-buffet':
            for(const [i,v] of (casual?[0,1,2,3]:[1,3,0,2]).entries()){select(v);select(i,1);click('Place fruit')}
            click('Serve platter');break
          case 'rooster-bowl':pick(casual?'0123':'1203','Brush stroke','Finish bowl',3);break
          case 'arun-mosaic':
            if(casual)click('Rotate piece',4)
            for(const [i,n] of [3,0,1,2].entries()){select(i);click('Rotate piece',n);click('Fit piece')}
            click('Finish mosaic');break
          case 'centipede-flag':pick(casual?'012':'210','Attach crosspiece');slide(100);break
          case 'flower-alms':pick(casual?'0123':'1032','Add to bundle');click('Tie ribbon',2);click('Finish bundle');break
          case 'egg-tray':pick(casual?'012345':'210435','Place egg','Present tray');break
          case 'rice-parcel':click('Scoop rice');click('Fold next flap',4);click('Finish parcel');break
          case 'fish-stall':for(const v of '201'){click('Weigh fish');if(casual&&v==='2'){select(0);click('Stock tray')}select(v);click('Stock tray')}click('Open stall');break
          case 'brick-prang':if(casual){select(2);click('Place section')}pick('0123','Place section','Finish prang');break
          case 'shop-shutters':
          case 'chedi-cloth':
            if(casual&&kind==='shop-shutters'){slide(100);slide(100,1)}
            else for(let i=casual?20:10;i<=100;i+=casual?20:10){slide(i);slide(i,1)}
            click(kind==='shop-shutters'?'Open shop':'Join the cloth ends');break
          case 'phuan-sweets':slide(100);click('Cut next line',2);click('Pack sweets');break
          case 'songkran-pour':slide(casual?90:100);slide(100,1);break
          case 'stone-mortar':pick(casual?'0123':'2301','Chip next edge');slide(100);click('Finish mortar');break
          case 'nine-star-offerings':
            if(casual){select(1,1);click('Place candle')}
            for(let i=0;i<9;i++){select(i);select(i,1);click('Place candle')}
            click('Finish display');break
          case 'river-pilot':{
            if(casual){
              for(let i=0;i<60&&find('button').at(-1).disabled;i++)click('Paddle')
              click('Finish route')
              break
            }
            const river={
              56:[[41,119],[108,113],[130,58],[200,37],[271,72],[245,124],[153,135]],
              73:[[34,105],[90,69],[151,119],[223,75],[301,105]],
              74:[[36,110],[102,122],[161,60],[222,109],[316,64]],
              75:[[36,103],[97,52],[154,100],[209,126],[267,63],[322,97]],
              84:[[37,124],[89,82],[150,56],[211,112],[274,119],[321,72]],
            }[provinceId]
            const paddle=find('button')[0]
            paddle.focus()
            for(let i=1;i<river.length;i++){
              const [x,y]=river[i-1],dx=river[i][0]-x,dy=river[i][1]-y
              let a=0,b=0
              // Interleave horizontal and vertical strokes proportionally to the slope.
              for(let k=0;Math.hypot(dx-a,dy-b)>10&&k<25;k++){
                const horizontal=Math.abs((a+9*Math.sign(dx))*dy-b*dx)<Math.abs(a*dy-(b+9*Math.sign(dy))*dx)
                const key=horizontal?dx>0?'ArrowRight':'ArrowLeft':dy>0?'ArrowDown':'ArrowUp'
                if(horizontal)a+=9*Math.sign(dx)
                else b+=9*Math.sign(dy)
                paddle.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
              }
            }
            click('Finish route');break
          }
          case 'bamboo-sleeve':
            if(casual)click('Under')
            for(let i=0;i<15;i++)click(i%2?'Under':'Over')
            click('Tuck the bamboo end');break
          case 'sun-view':slide(casual?34:28);slide(-22,1);click('Take alignment photo');break
          case 'phawet-scroll':
            if(casual)click('Read framed picture')
            for(const x of [82,244,402]){slide(x);click('Read framed picture')}
            click('Finish the story');break
          case 'bridge-model':
            if(casual){select(0);select(0,1);click('Fit span')}
            for(const [i,v] of [2,0,3,1].entries()){select(i);select(v,1);click('Fit span')}
            click('Open bridge exhibit');break
          case 'sky-photos':
            if(casual)click('Take skyline photo')
            for(const x of [77,185,287]){slide(x);click('Step through burst',3);click('Take skyline photo')}
            break
          case 'dove-calls':
            if(casual){click('Play reference call');click('Call A');click('Choose matching call')}
            for(const letter of 'BCA'){click('Play reference call');click('Call '+letter);click('Choose matching call')}
            click('Finish listening');break
          case 'parasol-walk':
            for(const x of [82,129,166,209,261,292]){slide(casual?x+12:x);click('Walk together')}
            click('Finish the walk');break
          case 'rice-alms':if(casual){select(2);click('Offer parcel')}pick('0123','Offer parcel','Finish offering');break
          case 'bay-panorama':
            if(casual)click('Flip panel',2)
            for(let i=0;i<3;i++){select(i);select(i,1);if(i)click('Flip panel');click('Place panel')}
            click('Save bay view');break
          case 'lanta-stilts':slide(casual?55:53);slide(70,1);slide(85,2);click('Set the house and balcony');break
          case 'phuket-arcade':
            if(casual)click('Turn tile',4)
            for(const [i,n] of [3,2,2,2,3,1].entries()){select(i);click('Turn tile',n)}
            click('Open the walkway');break
          case 'balanced-boat':
            for(const [i,v] of (casual?[2,4,1]:[2,0,3]).entries()){select(i);select(v,1);click('Place on deck')}
            click('Launch the model');break
          case 'vegetarian-orders':
          case 'halal-packs':{
            const packed=kind==='halal-packs'
            if(casual){click(packed?'Pack snack':'Add to tray');click('Remove last')}
            for(const order of ['02',packed?'113':'331','0123']){
              if(packed)select(order.length,1)
              pick(order,packed?'Pack snack':'Add to tray',packed?'Send box':'Serve order')
            }
            click('Finish the shift');break
          }
          case 'ko-tao':pick(casual?'012':'102','Add');click('Stir clockwise',8);click('Serve the ko tao');break
          case 'krue-se-arch':pick(casual?'40132':'04132','Set brick','Open the exhibit');break
          case 'ya-mo-dance':
            if(casual)click('Lift fan')
            for(const i of '01202102')click(+i)
            click('Finish practice');break
          case 'elephant-rubbing':pick(casual?'012345678':'402681357','Rub next section','Save the track rubbing');break
          case 'lamduan-model':
            for(const i of (casual?[0,1,2,3,4,5]:[3,4,5,0,1,2])){select(Number(i>=3));select(i,1);click('Fit petal')}
            click('Set out the flower');break
          case 'lae-garland':if(casual){select(1);click('Thread flower')}pick('01020102','Thread flower','Tie the garland');break
          case 'songkran-petals':pick(casual?'012':'201','Float blossom');slide(360);click('Set out the bowl');break
          case 'fair-spotlight':
            for(const [x,w] of [[73,26],[180,44],[285,62]]){slide(casual?x-7:x);slide(w,1);click('Set lighting cue')}
            click('Finish lighting');break
          case 'mekong-survey':
            for(const [x,n] of [[72,3],[180,1],[288,4]]){slide(x);click('Observe stretch');if(casual){select(5);click('Log count')}select(n);click('Log count')}
            click('Finish the observer’s log');break
          case 'na-dun-flame':
            for(const angle of [213,277,329,250,308,199]){slide(casual?angle-10:angle);click('Carry the candle')}
            click('Finish the circuit');break
          case 'memorial-labels':
            if(casual){select(0);select(1,1);click('Attach label')}
            for(let i=0;i<3;i++){select(i);select(i,1);click('Attach label')}
            click('Open the gallery');break
          case 'fair-rhythm':
            if(casual){click('Play practice cue');click('Wood click')}
            for(const phrase of ['010','1021','20120']){
              click('Play practice cue')
              for(const index of phrase)click(['Low drum','High drum','Wood click'][index])
            }
            click('Finish percussion practice');break
          case 'pasak-route':if(casual){select(5);click('Move procession')}pick('1234','Move procession','Finish at the river');break
          case 'teak-joinery':slide(casual?3:0);slide(0,1);slide(0,2);click('Fasten the model');break
          default:throw Error('Missing '+kind)
        }
        // Songkran measures a steady hand on every frame of the pour.
        await advance(1600,kind==='songkran-pour')
      }
      if(tour)result=savedResult(id,casual,index)
      if(!args.includes('--describe')&&(result?.won!==!casual||result.measure&&!Number.isFinite(result.measure.value)))
        throw Error((casual?'casual ':'gold ')+kind+' result '+JSON.stringify(result))
      list.push({id,kind,controls:describe()})
    }catch(error){
      list.push({id,kind,error:error.message,controls:describe()+' · '+panel.querySelector('[role=status]')?.textContent})
      if(tour)return list
    }finally{work?.clear()}
  }
  return list
}
run().catch(error=>{console.error(error);process.exitCode=1})
