const assert = require('node:assert/strict')
const { readFile, access } = require('node:fs/promises')
const { resolve } = require('node:path')
const root = resolve(__dirname, '..')
const data = async name => JSON.parse(await readFile(resolve(root, 'data', name + '.json')))
const thaiScript = /\p{Script=Thai}/u

async function verifyModels() {
  const [catalogue, { provinces }, rivers, waterways, basePlaces] = await Promise.all(
    ['provincial-culture', 'provinces', 'rivers', 'culture-waterways', 'places'].map(data),
  )
  const { culturePlaces } = await import('../culture-places.js')
  const { combineProvincialPlaces } = await import('../provincial-culture.js')
  const { provincialActivity } = await import('../provincial-activities.js')
  const { craftInstruction } = await import('../culture-crafts.js')
  const { thaiDirections } = await import('../provincial-directions-th.js')
  const { createCultureField } = await import('../culture-scenes.js')
  const { provincialPieces,pieceName } = await import('../provincial-pieces.js')
  const { stampPlates } = await import('../journal-stamps.js')
  assert.deepEqual([...stampPlates.keys()], provinces.map(p=>p.id))
  assert.equal(new Set([...stampPlates.values()].map(plate=>plate.path)).size,77)
  for(const plate of stampPlates.values())assert.ok(plate.en && /[ก-๙]/.test(plate.th) && plate.path.startsWith('M'))
  const { provincialPhoto } = await import('../provincial-reference-photos.js')
  const { createCultureWorld } = await import('../culture-world.js')
  const { Scene } = await import('../vendor/three.module.min.js')
  assert.deepEqual(catalogue.map(p => p.provinceId), provinces.map(p => p.id))
  assert.deepEqual(new Set(thaiDirections.keys()), new Set(provinces.map(p => p.id)))
  const subjects = catalogue.flatMap(p => [p.event, p.landmark])
  assert.equal(new Set(subjects.map(p => p.id)).size, 154)
  const places = combineProvincialPlaces([...basePlaces, ...culturePlaces], catalogue)
  const byId = new Map(places.map(place => [place.id, place]))
  const field = createCultureField(places, provinces, [...rivers, ...waterways])
  const scene = new Scene()
  const world = createCultureWorld(scene, field, () => 0)
  const localArrangements=new Set()
  const activityModes=new Set()
  const activityTitles=new Set()
  const activityInstructions=new Set()
  const handsOnProvinces=new Set()
  const crafts={weave:0,light:0,float:0,paint:0,carve:0,shape:0,lace:0,dye:0,straw:0,toss:0,fireboat:0,decorate:0,
    'buffalo-race':0,'salak-tree':0,'kolae-paint':0,'festival-launch':0,'fruit-buffet':0,'rooster-bowl':0,
    'arun-mosaic':0,'centipede-flag':0,'flower-alms':0,'egg-tray':0,'rice-parcel':0,'fish-stall':0,
    'brick-prang':0,'shop-shutters':0,'phuan-sweets':0,'songkran-pour':0,'stone-mortar':0,'nine-star-offerings':0,'river-pilot':0,
    'bamboo-sleeve':0,'sun-view':0,'phawet-scroll':0,'bridge-model':0,'sky-photos':0,'chedi-cloth':0,'dove-calls':0,
    'parasol-walk':0,'rice-alms':0,'bay-panorama':0,'lanta-stilts':0,'phuket-arcade':0,'balanced-boat':0,
    'vegetarian-orders':0,'halal-packs':0,'ko-tao':0,'krue-se-arch':0,
    'ya-mo-dance':0,'elephant-rubbing':0,'lamduan-model':0,'lae-garland':0,'songkran-petals':0,'fair-spotlight':0,
    'mekong-survey':0,'na-dun-flame':0,'memorial-labels':0,'fair-rhythm':0,'pasak-route':0,'teak-joinery':0}
  const riverStops=new Set(['56','73','74','75','84'].map(id=>'province-'+id+'-event'))
  const workshopPlaces={paint:'dan-sai-phi-ta-khon',carve:'province-34-event',shape:'province-12-landmark',
    lace:'province-23-event',dye:'province-54-event',straw:'province-18-event',
    toss:'province-11-event',fireboat:'province-48-event',decorate:'province-47-event',
    'buffalo-race':'chon-buri-buffalo','salak-tree':'province-51-event','kolae-paint':'province-96-event',
    'festival-launch':'yasothon-bun-bang-fai','fruit-buffet':'province-16-event','rooster-bowl':'province-52-landmark',
    'arun-mosaic':'wat-arun','centipede-flag':'province-13-event','flower-alms':'province-19-event',
    'egg-tray':'province-24-event','rice-parcel':'province-25-event','fish-stall':'province-17-event',
    'brick-prang':'province-14-landmark','shop-shutters':'province-21-landmark','phuan-sweets':'province-26-event',
    'songkran-pour':'bangkok-songkran','stone-mortar':'province-20-landmark','nine-star-offerings':'province-22-event',
    'bamboo-sleeve':'province-27-event','sun-view':'province-31-event','phawet-scroll':'province-45-event',
    'bridge-model':'province-71-landmark','sky-photos':'province-76-event','chedi-cloth':'province-80-event','dove-calls':'province-95-event',
    'parasol-walk':'province-58-event','rice-alms':'province-61-event','bay-panorama':'province-77-landmark',
    'lanta-stilts':'province-81-landmark','phuket-arcade':'province-83-landmark','balanced-boat':'province-85-event',
    'vegetarian-orders':'province-90-event','halal-packs':'province-91-event','ko-tao':'province-92-event','krue-se-arch':'province-94-landmark',
    'ya-mo-dance':'province-30-event','elephant-rubbing':'province-32-landmark','lamduan-model':'province-33-event',
    'lae-garland':'province-36-event','songkran-petals':'province-39-event','fair-spotlight':'province-41-event',
    'mekong-survey':'province-43-event','na-dun-flame':'province-44-event','memorial-labels':'province-53-event',
    'fair-rhythm':'province-62-event','pasak-route':'province-67-event','teak-joinery':'province-72-landmark'}
  await access(resolve(root, 'assets/audio/river-at-dusk.mp3'))
  for (const target of subjects) {
    const place = byId.get(target.id)
    assert.ok(place.model && place.interests.includes('culture'), target.id)
    assert.ok(place.direction.clue?.length>20,target.id)
    for (const key of ['clueTh', 'localityTh', 'descriptionTh']) {
      assert.match(place.direction[key], thaiScript, target.id + ' missing ' + key)
    }
    const pieces=provincialPieces(place)
    assert.equal(new Set(pieces.map(piece=>piece.key)).size,3,target.id)
    assert.ok(pieces.every(piece=>pieceName(piece.key)&&thaiScript.test(pieceName(piece.key,true))),target.id)
    const activity = provincialActivity(place)
    assert.ok(activity, target.id)
    const {mode, steps, title, instruction} = activity
    if(steps.some(step=>step.craft||['drum','paddle','puppet'].includes(step.key)))
      handsOnProvinces.add(place.provinceId)
    activityModes.add(mode)
    for (const [copy, seen] of [[title, activityTitles], [instruction, activityInstructions]]) {
      assert.match(copy.en, /^[A-Z]/, target.id)
      assert.match(copy.th, thaiScript, target.id)
      for (const value of [copy.en, copy.th]) {
        assert.ok(!seen.has(value), target.id + ' shares its activity copy')
        seen.add(value)
      }
    }
    assert.equal(steps.length, mode==='find' ? 2 : 3, target.id)
    assert.equal(new Set(steps.map(step=>step.key)).size,steps.length,target.id)
    assert.ok(steps.every(step=>pieces.some(piece=>piece.key===step.key) &&
      Number.isInteger(step.count) && step.count>=1 && step.count<=3),target.id)
    assert.equal(steps.some(step=>step.count>1),mode==='rhythm',target.id)
    for(const step of steps.filter(step=>step.craft)){
      assert.ok(Object.hasOwn(crafts,step.craft)&&step.count===1,target.id)
      crafts[step.craft]++
      const state={kind:step.craft,key:step.key}
      assert.match(craftInstruction(state,false),/^[A-Z]/,target.id)
      assert.match(craftInstruction(state,true),thaiScript,target.id)
      if(Object.hasOwn(workshopPlaces,step.craft))assert.equal(target.id,workshopPlaces[step.craft])
      if(step.craft==='river-pilot')assert.ok(riverStops.delete(target.id),target.id)
      const options={center:place.coordinates,level:2,visitId:place.id,visible:()=>true}
      if(step.craft==='light'||step.craft==='fireboat'){
        const fieldProgress={id:place.id,mode,pieces:[step.key],lit:[step.key]}
        assert.ok(field.collect({...options,fieldProgress}).some(item=>item.id===place.id&&item.kind==='wick-light'),target.id)
      }
      if(step.craft==='float'){
        const kind=step.key==='pond'?'detail:coconut':'krathong'
        const key=step.key==='pond'?'coconut':step.key
        const positions=[0,1].map(amount=>field.collect({...options,fieldProgress:{id:place.id,mode,pieces:[],float:{key,amount}}})
          .find(item=>item.id===place.id&&item.detail&&item.water&&item.kind===kind).x)
        assert.ok(positions[1]>positions[0],target.id)
      }
    }
    const removed = steps.filter(step=>step.remove).map(step=>step.key)
    for (const [key, copy] of Object.entries(activity.names)) {
      assert.ok(pieces.some(piece=>piece.key===key), target.id+' labels an unknown object')
      assert.match(copy.en, /^[A-Z]/, target.id)
      assert.match(copy.th, thaiScript, target.id)
    }
    const arrangement=target.kind+':'+pieces.map(piece=>piece.key).join(',')
    assert.ok(!localArrangements.has(arrangement),target.id+' duplicates a scene arrangement')
    localArrangements.add(arrangement)
    const photo=provincialPhoto(place)
    assert.ok(photo.creator&&photo.licenseUrl&&photo.source,target.id)
    await access(resolve(root,photo.preview))
    assert.equal(field.collect({center:place.coordinates,level:2,visitId:place.id,visible:()=>true})
      .filter(item=>item.id===target.id&&item.detail).length,3,target.id)
    if (removed.length) {
      const entries = field.collect({center:place.coordinates,level:2,visitId:place.id,visible:()=>true,
        fieldProgress:{id:place.id,mode,pieces:removed,removed}})
      assert.equal(entries.filter(item=>item.id===place.id&&item.detail).length,3-removed.length,target.id)
    }
    const paddle=steps.find(step=>step.key==='paddle')
    if (paddle) {
      const poses=Array.from({length:paddle.count+1},(_,stroke) => {
        const boat=stroke/paddle.count
        return field.collect({center:place.coordinates,level:2,visitId:place.id,visible:()=>true,
          fieldProgress:{id:place.id,mode,pieces:['boat'],boat}}).find(item=>item.id===place.id&&item.detail&&item.water)
      })
      assert.equal(new Set(poses.map(item=>item.x+','+item.z)).size,paddle.count+1,target.id)
    }
    if (steps.some(step=>step.key==='puppet')) {
      const positions=[20,80].map(puppet=>field.collect({center:place.coordinates,level:2,visitId:place.id,visible:()=>true,
        fieldProgress:{id:place.id,mode,pieces:['screen'],puppet}})
        .find(item=>item.id===place.id&&item.detail&&item.kind==='puppet').x)
      assert.ok(positions[0]<positions[1],target.id)
    }
    if (!place.activity || place.activity === 'temple') {
      assert.ok(basePlaces.some(p => p.id === target.id && p.model) ||
        culturePlaces.some(p => p.id === target.id && p.model), target.id)
      continue
    }
    const options = { center:place.coordinates, level:2, visitId:place.id, visible:()=>true, time:0 }
    const entries = field.collect(options).filter(item => item.id === place.id)
    assert.ok(entries.length, target.id)
    if (target.kind === 'landmark') assert.ok(entries.some(item => item.landmark), target.id)
    world.paint(options, place.id)
    assert.ok(world.stats().visibleIds.includes(place.id), place.id)
    for (const model of scene.children.filter(object => object.visible)) {
      const positions = model.geometry.attributes.position
      assert.ok(positions.count > 0 && positions.array.every(Number.isFinite), model.name)
      assert.ok(model.count > 0, model.name)
    }
  }
  world.dispose()
  assert.equal(riverStops.size,0)
  assert.deepEqual(handsOnProvinces,new Set(provinces.map(province=>province.id)))
  assert.deepEqual([...activityModes].sort(), ['build','find','rhythm','trail'])
  assert.deepEqual(crafts,{weave:4,light:8,float:4,paint:1,carve:1,shape:1,lace:1,dye:1,straw:1,toss:1,fireboat:1,decorate:1,
    'buffalo-race':1,'salak-tree':1,'kolae-paint':1,'festival-launch':1,'fruit-buffet':1,'rooster-bowl':1,
    'arun-mosaic':1,'centipede-flag':1,'flower-alms':1,'egg-tray':1,'rice-parcel':1,'fish-stall':1,
    'brick-prang':1,'shop-shutters':1,'phuan-sweets':1,'songkran-pour':1,'stone-mortar':1,'nine-star-offerings':1,'river-pilot':5,
    'bamboo-sleeve':1,'sun-view':1,'phawet-scroll':1,'bridge-model':1,'sky-photos':1,'chedi-cloth':1,'dove-calls':1,
    'parasol-walk':1,'rice-alms':1,'bay-panorama':1,'lanta-stilts':1,'phuket-arcade':1,'balanced-boat':1,
    'vegetarian-orders':1,'halal-packs':1,'ko-tao':1,'krue-se-arch':1,
    'ya-mo-dance':1,'elephant-rubbing':1,'lamduan-model':1,'lae-garland':1,'songkran-petals':1,'fair-spotlight':1,
    'mekong-survey':1,'na-dun-flame':1,'memorial-labels':1,'fair-rhythm':1,'pasak-route':1,'teak-joinery':1})
  await Promise.all(catalogue.map(p => access(resolve(root, 'assets/provincial-reference', p.provinceId + '.webp'))))
  console.log('77 province quests with hands-on play, 154 bilingual activities, scene geometry and 77 preview assets passed.')
}

async function verifyPlay() {
  const { chromium, devices } = require('playwright-core')
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || process.env.ATLAS_CHROME,
    args:['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    for (const mode of ['webgl', 'canvas']) {
      const profile = mode === 'canvas' ? devices['iPhone 13'] : { viewport:{ width:1280, height:800 } }
      const thai = mode === 'canvas'
      const t = (en, th) => thai ? th : en
      const context = await browser.newContext({ ...profile, reducedMotion:thai?'reduce':'no-preference' })
      try {
        await context.addInitScript(mode => localStorage.setItem('thaiciv-renderer', mode), mode)
        await context.addInitScript(() => {
          const start=AudioBufferSourceNode.prototype.start
          window.testDrumStrikes=[]
          AudioBufferSourceNode.prototype.start=function(...args){
            if(this.buffer)window.testDrumStrikes.push({length:this.buffer.length, peak:this.buffer.getChannelData(0).slice(0,1000).reduce(
              (value,sample)=>Math.max(value,Math.abs(sample)),0)})
            return start.apply(this,args)
          }
        })
        const page = await context.newPage()
        page.setDefaultTimeout(45000)
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        await page.route('**/api/conditions**', route => route.abort())
        await page.route('https://*.open-meteo.com/**', route => route.abort())
        await page.goto(process.env.ATLAS_URL || 'http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
        await page.waitForFunction(() => window.thaiCiv)
        assert.equal(await page.locator('body').getAttribute('data-map-mode'), mode)
        const journal = page.locator('#passport-dialog')
        const music=page.locator('#passport-soundtrack')
        const openPassport = async () => {
          await page.locator('#adventure-open').click()
          await page.locator('.adventure-passport').click()
        }
        await page.locator('#adventure-open').click()
        if (thai) await page.locator('#adventure-language').click()
        await page.locator('.adventure-passport').click()
        assert.equal(await journal.getAttribute('lang'), t('en', 'th'))
        const musicToggle=journal.getByRole('button',{name:t('Background music','เพลงประกอบ')})
        assert.equal(await musicToggle.getAttribute('aria-pressed'),'false')
        assert.equal(await music.evaluate(audio=>audio.paused),true)
        await musicToggle.click()
        await page.waitForFunction(()=>document.querySelector('#passport-soundtrack').currentTime>.15)
        assert.equal(await musicToggle.getAttribute('aria-pressed'),'true')
        assert.ok(await music.evaluate(audio=>audio.loop&&audio.duration>40))
        assert.equal(await journal.locator('.passport-province').count(), 77)
        await journal.getByRole('searchbox').fill(t('Pattani', 'ปัตตานี'))
        assert.equal(await journal.locator('.passport-province').count(), 1)
        await journal.locator('.passport-province').click()
        const panel=page.locator('.fieldwork-panel')
        for (const [index, id] of ['province-94-landmark', 'province-94-event'].entries()) {
          const clue = await journal.locator('.passport-clue').nth(index).innerText()
          assert.match(clue, t(/^[A-Z]/, thaiScript))
          await journal.locator('.passport-waypoints button').nth(index).click()
          if(!index){
            const mapMusic=page.locator('.passport-music-map')
            assert.equal(await mapMusic.getAttribute('aria-pressed'),'true')
            await mapMusic.click()
            assert.equal(await music.evaluate(audio=>audio.paused),true)
          }
          await panel.getByRole('heading',{name:t('Follow the clue', 'ตามคำใบ้')}).waitFor()
          assert.equal(await panel.locator('.fieldwork-instruction').innerText(), clue)
          assert.equal(await page.locator('.fieldwork-pins').getAttribute('lang'), t('en', 'th'))
          await panel.getByRole('button',{name:t('Show hint', 'แสดงคำใบ้')}).click()
          assert.match(await panel.getByRole('status').innerText(), t(/Search near/, index ? /เมืองปัตตานี/ : /ตันหยงลุโละ/))
          await panel.locator('[data-choice]:not([data-choice="'+id+'"])').first().click()
          assert.match(await panel.getByRole('status').innerText(),t(/different stop/, /ลองเทียบชื่อกับคำใบ้/))
          const pin=page.locator('.fieldwork-pins [data-marker="'+id+'"]')
          await pin.waitFor()
          if(mode==='webgl')await pin.click()
          else await panel.locator('[data-choice="'+id+'"]').click()
          await page.waitForFunction(id => {
            const view = window.thaiCiv.diagnostics()
            return view.visitId === id && view.culture.visibleIds.includes(id)
          }, id)
          const choice=key=>panel.locator('[data-choice="'+key+'"]')
          assert.equal(await panel.locator('.fieldwork-choice').count(),3)
          const instruction = await panel.locator('.fieldwork-instruction').innerText()
          assert.match(instruction, index ? t(/shrine incense/, /ธูปสักการะ/) : t(/historic brick facade/, /ผนังอิฐเก่า/))
          if(index){
            await choice('parade').click()
            assert.match(await panel.getByRole('status').innerText(),t(/waypoint comes later/, /จุดนั้นอยู่ถัดไป/))
            assert.equal(await panel.locator('.fieldwork-record').count(),0)
            await choice('incense').click()
            await choice('lantern').click()
            await page.locator('.fieldwork-route').waitFor()
            await choice('parade').click()
          }else{
            await choice('ruin').click()
            assert.match(await panel.getByRole('status').innerText(),t(/does not fit/, /ไม่ตรงกับคำบอกใบ้/))
            if(mode==='webgl')await page.locator('.fieldwork-pins [data-marker="rail"]').click()
            else await choice('rail').click()
            assert.equal(await choice('rail').isDisabled(),true)
            await choice('brick-arch').click()
            const arch=panel.locator('[data-craft="krue-se-arch"]')
            const piece=arch.getByRole('combobox',{name:t('Arch brick','อิฐซุ้ม')})
            const setBrick=arch.getByRole('button',{name:t('Set brick','วางอิฐ'),exact:true})
            await piece.selectOption('2')
            await setBrick.click()
            assert.match(await panel.getByRole('status').innerText(),t(/from the base/,/จากฐาน/))
            assert.equal(await panel.locator('.fieldwork-record').count(),0)
            for(const index of ['0','4','1','3','2']){
              await piece.selectOption(index)
              await setBrick.click()
            }
            await arch.getByRole('button',{name:t('Open the exhibit','เปิดแบบจัดแสดง')}).click()
          }
          await panel.getByRole('button',{name:t('Record stop', 'บันทึกจุดนี้')}).click()
          assert.match(await journal.locator('.passport-observation').innerText(), t(/^[A-Z]/, thaiScript))
          assert.match(await journal.getByRole('status').innerText(),index?t(/stamp earned/, /ได้รับตราประทับจังหวัด/):t(/Stop recorded/, /บันทึกจุดนี้แล้ว/))
          await journal.getByRole('button',{name:index?t('Back to map', 'กลับสู่แผนที่'):t('Province quest', 'ภารกิจจังหวัด'),exact:true}).click()
        }
        await page.locator('#discover-visit .visit-place').click()
        assert.equal(await page.locator('#discover-dialog').getAttribute('lang'), t('en', 'th'))
        const photo = page.locator('.discover-reference img')
        assert.ok(await photo.evaluate(img => img.decode().then(() => img.naturalWidth > 0)))
        await page.reload({waitUntil:'domcontentloaded'})
        await page.waitForFunction(() => window.thaiCiv)
        await openPassport()
        assert.equal(await journal.getAttribute('lang'), t('en','th'))
        assert.match(await journal.locator('.passport-tally').innerText(), t(/1 of 77/, /1 จาก 77/))
        if(thai) {
          await journal.locator('.passport-language').click()
          assert.equal(await journal.getAttribute('lang'), 'en')
        }
        assert.match(await journal.locator('.passport-tally').innerText(), /1 of 77/)
        await journal.getByRole('searchbox').fill('Chumphon')
        await journal.locator('.passport-province').click()
        await journal.locator('.passport-waypoints button').nth(1).click()
        await panel.locator('[data-choice="lang-suan-longboats"]').click()
        await panel.locator('[data-choice="boat"]').click()
        const paddle=panel.locator('[data-choice="paddle"]')
        for(const stroke of [1,2]){
          await paddle.click()
          assert.match(await panel.getByRole('status').innerText(),new RegExp(stroke+'/3'))
          assert.equal(await paddle.isDisabled(),false)
          assert.equal(await panel.locator('progress').getAttribute('value'),String(stroke+1))
        }
        await paddle.click()
        assert.equal(await paddle.isDisabled(),true)
        await panel.locator('[data-choice="flag"]').click()
        await panel.getByRole('button',{name:'Record stop'}).click()
        assert.match(await journal.getByRole('status').innerText(),/Stop recorded/)
        await journal.getByRole('button',{name:'Province quest',exact:true}).click()
        await journal.getByRole('button',{name:'All provinces',exact:true}).click()
        await journal.getByRole('searchbox').fill('Ratchaburi')
        await journal.locator('.passport-province').click()
        if(thai)await journal.locator('.passport-language').click()
        await journal.locator('.passport-waypoints button').nth(1).click()
        await panel.locator('[data-choice="wat-khanon-nang-yai"]').click()
        assert.match(await panel.locator('.fieldwork-instruction').innerText(),t(/carved hide puppet/,/ตัวหนังฉลุ/))
        await panel.locator('[data-choice="puppet"]').click()
        assert.match(await panel.getByRole('status').innerText(),t(/piece comes later/,/ชิ้นนั้นใช้ทีหลัง/))
        for(const key of ['stage','screen','puppet'])await panel.locator('[data-choice="'+key+'"]').click()
        const position=panel.getByRole('slider',{name:t('Shadow puppet position','ตำแหน่งตัวหนังบนจอ')})
        assert.equal(await panel.locator('.fieldwork-record').count(),0)
        if(mode==='webgl'){
          const screen=await panel.locator('.fieldwork-theater canvas').boundingBox()
          await page.mouse.move(screen.x+screen.width*.5,screen.y+screen.height*.5)
          await page.mouse.down()
          await page.mouse.move(screen.x+screen.width*.89,screen.y+screen.height*.5,{steps:5})
          assert.match(await panel.getByRole('status').innerText(),t(/Right cue reached/,/ถึงจุดขวาแล้ว/))
          await page.mouse.move(screen.x+screen.width*.12,screen.y+screen.height*.5,{steps:5})
          await page.mouse.up()
        }else{
          await position.press('End')
          assert.match(await panel.getByRole('status').innerText(),t(/Right cue reached/,/ถึงจุดขวาแล้ว/))
          await position.press('Home')
        }
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await journal.getByRole('button',{name:t('Province quest','ภารกิจจังหวัด'),exact:true}).click()
        await journal.getByRole('button',{name:t('All provinces','ทุกจังหวัด'),exact:true}).click()
        await journal.getByRole('searchbox').fill('Ang Thong')
        await journal.locator('.passport-province').click()
        await journal.locator('.passport-waypoints button').nth(1).click()
        await panel.locator('[data-choice="province-15-event"]').click()
        for(const key of ['timber','hide','drum','drum','drum'])await panel.locator('[data-choice="'+key+'"]').click()
        const hits=await page.evaluate(()=>window.testDrumStrikes)
        assert.equal(hits.length,3)
        assert.ok(hits.every(hit=>hit.length>10000&&hit.peak>.3))
        assert.equal(await music.evaluate(audio=>audio.paused),true)
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        const openStop=async (province,id,waypoint=1)=>{
          await journal.getByRole('button',{name:t('Province quest','ภารกิจจังหวัด'),exact:true}).click()
          await journal.getByRole('button',{name:t('All provinces','ทุกจังหวัด'),exact:true}).click()
          await journal.getByRole('searchbox').fill(province)
          await journal.locator('.passport-province').click()
          await journal.locator('.passport-waypoints button').nth(waypoint).click()
          await panel.locator('[data-choice="'+id+'"]').click()
        }
        const choosePiece=key=>panel.locator('[data-choice="'+key+'"]').click()
        await openStop(t('Kalasin','กาฬสินธุ์'),'province-46-event')
        await choosePiece('yarn')
        await choosePiece('loom')
        const shuttle=panel.getByRole('slider',{name:t('Shuttle position','ตำแหน่งกระสวย')})
        await shuttle.press('Home')
        assert.match(await shuttle.getAttribute('aria-valuetext'),t(/^0 of 4/,/ทอแล้ว 0/))
        if(mode==='webgl'){
          const loom=await panel.locator('.fieldwork-craft canvas').boundingBox()
          await page.mouse.move(loom.x+loom.width*.13,loom.y+loom.height*.7)
          await page.mouse.down()
          for(const edge of [.89,.13,.89,.13])await page.mouse.move(loom.x+loom.width*edge,loom.y+loom.height*.7,{steps:6})
          await page.mouse.up()
        }else{
          for(const key of ['End','Home','End','Home'])await shuttle.press(key)
        }
        await choosePiece('brocade')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Chiang Mai','เชียงใหม่'),'chiang-mai-loi-krathong')
        await choosePiece('lotus')
        await choosePiece('lantern')
        const flame=panel.getByRole('slider',{name:t('Flame position','ตำแหน่งเปลวไฟ')})
        await flame.evaluate(slider=>{
          for(const value of [100,0]){
            slider.value=value
            slider.dispatchEvent(new Event('input',{bubbles:true}))
          }
        })
        await page.waitForTimeout(450)
        assert.equal(await panel.locator('.fieldwork-craft[data-craft="light"]').isVisible(),true)
        await flame.press('End')
        await choosePiece('krathong')
        const release=panel.getByRole('button',{name:t('Release into the current','ปล่อยลงน้ำ')})
        assert.equal(await release.isDisabled(),true)
        await panel.getByRole('slider',{name:t('Krathong position','ตำแหน่งกระทง')}).press('End')
        assert.equal(await panel.locator('.fieldwork-record').count(),0)
        await release.click()
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Loei','เลย'),'dan-sai-phi-ta-khon')
        await choosePiece('mask')
        const workshop=panel.locator('.fieldwork-workshop')
        const finishMask=workshop.getByRole('button',{name:t('Finish mask','ลงสีเสร็จแล้ว')})
        assert.equal(await finishMask.isDisabled(),true)
        await workshop.getByRole('button',{name:t('Blue','น้ำเงิน'),exact:true}).click()
        if(mode==='webgl'){
          const mask=await workshop.locator('canvas').boundingBox()
          for(const y of [31,78,122]){
            await page.mouse.move(mask.x+mask.width*151/360,mask.y+mask.height*y/170)
            await page.mouse.down()
            await page.mouse.move(mask.x+mask.width*210/360,mask.y+mask.height*y/170,{steps:6})
            await page.mouse.up()
          }
        }else{
          for(const area of ['0','1','2']){
            await workshop.getByRole('combobox').selectOption(area)
            await workshop.getByRole('button',{name:'ระบายสีส่วนนี้'}).click()
          }
        }
        await finishMask.click()
        await choosePiece('parade')
        await choosePiece('stage')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Ubon Ratchathani','อุบลราชธานี'),'province-34-event')
        await choosePiece('wax')
        await choosePiece('candle-tower')
        const chisel=workshop.getByRole('slider',{name:t('Chisel position','ตำแหน่งสิ่ว')})
        const finishCarving=workshop.getByRole('button',{name:t('Finish carving','แกะสลักเสร็จแล้ว')})
        await chisel.press('End')
        assert.equal(await finishCarving.isDisabled(),true)
        for(let motif=0;motif<2;motif++)await chisel.press('End')
        await finishCarving.click()
        await choosePiece('parade')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Nonthaburi','นนทบุรี'),'province-12-landmark',0)
        for(const key of ['pier','stilt-house','pots'])await choosePiece(key)
        const width=workshop.getByRole('slider',{name:t('Clay width','ความกว้างของดิน')})
        const setShape=workshop.getByRole('button',{name:t('Set shape','ยืนยันรูปทรง')})
        assert.equal(await setShape.isDisabled(),true)
        for(const size of [34,67,30]){
          await width.evaluate((input,size)=>{
            input.value=size
            input.dispatchEvent(new Event('input',{bubbles:true}))
          },size)
          await setShape.click()
        }
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Trat','ตราด'),'province-23-event')
        for(const key of ['palm','mat','hat'])await choosePiece(key)
        const finishHat=workshop.getByRole('button',{name:t('Finish hat','สานงอบเสร็จแล้ว')})
        const lace=workshop.getByRole('button',{name:t('Lace next section','ร้อยส่วนถัดไป')})
        for(let section=0;section<6;section++){
          assert.equal(await finishHat.isDisabled(),true)
          await lace.press('Enter')
        }
        await finishHat.click()
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Phrae','แพร่'),'province-54-event')
        for(const key of ['dye','cloth'])await choosePiece(key)
        const depth=workshop.getByRole('slider',{name:t('Cloth depth','ระดับผ้าในหม้อย้อม')})
        const finishDye=workshop.getByRole('button',{name:t('Finish dyeing','ย้อมผ้าเสร็จแล้ว')})
        await depth.press('End')
        assert.equal(await finishDye.isDisabled(),true)
        await depth.press('Home')
        await panel.getByText(t('The cloth has turned blue. Dip it once more.','ผ้าเปลี่ยนเป็นสีน้ำเงินแล้ว จุ่มอีกครั้ง')).waitFor()
        await depth.press('End')
        await depth.press('Home')
        await finishDye.click()
        await choosePiece('yarn')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Chai Nat','ชัยนาท'),'province-18-event')
        for(const key of ['straw','bird'])await choosePiece(key)
        const bundle=workshop.getByRole('combobox',{name:t('Straw bundle','มัดฟาง')})
        const frame=workshop.getByRole('combobox',{name:t('Frame section','ส่วนของโครงนก')})
        const tie=workshop.getByRole('button',{name:t('Tie bundle','มัดฟางเข้ากับโครง')})
        const finishBird=workshop.getByRole('button',{name:t('Finish bird','ทำหุ่นนกเสร็จแล้ว')})
        await frame.selectOption('1')
        await tie.click()
        assert.match(await panel.getByRole('status').innerText(),t(/different part/,/อีกส่วนของโครงนก/))
        assert.equal(await finishBird.isDisabled(),true)
        for(const part of ['0','1','2']){
          await bundle.selectOption(part)
          await frame.selectOption(part)
          await tie.click()
        }
        await finishBird.click()
        await choosePiece('parade')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Samut Prakan','สมุทรปราการ'),'province-11-event')
        for(const key of ['lotus','offering','boat'])await choosePiece(key)
        const aim=workshop.getByRole('slider',{name:t('Lotus aim','ตำแหน่งเล็งดอกบัว')})
        const toss=workshop.getByRole('button',{name:t('Toss lotus','โยนดอกบัว')})
        await aim.press('Home')
        await toss.press('Enter')
        await panel.getByText(t('That lotus landed in the canal. Try again.','ดอกบัวตกลงคลอง ลองโยนอีกครั้ง')).waitFor()
        assert.equal(await panel.locator('.fieldwork-record').count(),0)
        await workshop.getByRole('button',{name:t('Aim at boat','เล็งไปที่เรือ')}).press('Enter')
        await toss.press('Enter')
        await panel.getByText(t('One lotus landed. Toss one more.','ดอกบัวลงเรือแล้วหนึ่งดอก โยนอีกหนึ่งดอก')).waitFor()
        await toss.press('Enter')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Nakhon Phanom','นครพนม'),'province-48-event')
        for(const key of ['boat','frame','candle'])await choosePiece(key)
        const placeLamp=workshop.getByRole('button',{name:t('Place lamp','วางประทีป')})
        const lightBoat=workshop.getByRole('button',{name:t('Light boat','จุดประทีปบนเรือ')})
        assert.equal(await placeLamp.isDisabled(),true)
        await workshop.getByRole('button',{name:t('Mount frame','ติดโครงเรือ')}).press('Enter')
        for(let lamp=0;lamp<7;lamp++){
          assert.equal(await lightBoat.isDisabled(),true)
          await placeLamp.press('Enter')
        }
        await lightBoat.click()
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Sakon Nakhon','สกลนคร'),'province-47-event')
        for(const key of ['frame','star'])await choosePiece(key)
        const colour=workshop.getByRole('combobox',{name:t('Paper colour','สีกระดาษ')})
        const apply=workshop.getByRole('button',{name:t('Apply paper','ติดกระดาษ')})
        const lightStar=workshop.getByRole('button',{name:t('Switch on star','เปิดไฟดาว')})
        for(const shade of ['0','1','2','3','0']){
          assert.equal(await lightStar.isDisabled(),true)
          await colour.selectOption(shade)
          await apply.press('Enter')
        }
        await lightStar.click()
        await workshop.getByRole('button',{name:t('Take to parade','นำไปเข้าขบวน')}).click()
        await choosePiece('parade')
        await panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')}).click()
        await openStop(t('Chon Buri','ชลบุรี'),'chon-buri-buffalo')
        for(const key of ['track','flag','buffalo'])await choosePiece(key)
        await workshop.evaluate(root=>{
          const control=root.querySelector('button')
          control.click()
          control.click()
        })
        assert.match(await panel.getByRole('status').innerText(),t(/next stride/,/จังหวะก้าวถัดไป/))
        const stride=workshop.getByRole('button',{name:t('Stride','เร่งฝีเท้า'),exact:true})
        const recordStop=panel.getByRole('button',{name:t('Record stop','บันทึกจุดนี้')})
        for(let step=0;step<11;step++){
          await page.waitForTimeout(275)
          if(await recordStop.count())break
          await stride.press('Enter')
        }
        await workshop.getByText(t(/First across|crossed the finish line/,/เข้าเส้นชัย/)).waitFor()
        await recordStop.click()
        await openStop(t('Lamphun','ลำพูน'),'province-51-event')
        for(const key of ['frame','cloth','salak-tower'])await choosePiece(key)
        const hang=workshop.getByRole('button',{name:t('Hang item','แขวนของ')})
        const finishTree=workshop.getByRole('button',{name:t('Finish tree','ประดับต้นเสร็จแล้ว')})
        for(let item=0;item<5;item++){
          assert.equal(await finishTree.isDisabled(),true)
          await hang.press('Enter')
        }
        await finishTree.click()
        await recordStop.click()
        await openStop(t('Narathiwat','นราธิวาส'),'province-96-event')
        await choosePiece('paint')
        const paint=workshop.getByRole('combobox',{name:t('Paint colour','สีสำหรับเขียนลาย')})
        const brush=workshop.getByRole('slider',{name:t('Brush position','ตำแหน่งพู่กัน')})
        const finishPainting=workshop.getByRole('button',{name:t('Finish painting','เขียนลายเสร็จแล้ว')})
        for(const shade of ['1','2','3']){
          assert.equal(await finishPainting.isDisabled(),true)
          await paint.selectOption(shade)
          await brush.press('End')
        }
        await finishPainting.click()
        for(const key of ['kolae','flag'])await choosePiece(key)
        await recordStop.click()
        await openStop(t('Yasothon','ยโสธร'),'yasothon-bun-bang-fai')
        for(const key of ['parade','rocket'])await choosePiece(key)
        const launchRocket=workshop.getByRole('button',{name:t('Launch rocket','ปล่อยบั้งไฟ'),exact:true})
        await launchRocket.press('Enter')
        await panel.getByText(t('First rocket launched. Launch one more.','ปล่อยบั้งไฟแล้วหนึ่งลูก ปล่อยอีกหนึ่งลูก'),{exact:true}).waitFor()
        assert.equal(await recordStop.count(),0)
        await launchRocket.press('Enter')
        await workshop.getByText(t('Both rockets reached the sky.','บั้งไฟทั้งสองลูกขึ้นฟ้าแล้ว')).waitFor()
        await recordStop.click()
        await openStop(t('Lop Buri','ลพบุรี'),'province-16-event')
        for(const key of ['table','fruit'])await choosePiece(key)
        const fruit=workshop.getByRole('combobox',{name:t('Fruit','ผลไม้'),exact:true})
        const servingSpot=workshop.getByRole('combobox',{name:t('Serving spot','ตำแหน่งบนจาน')})
        const placeFruit=workshop.getByRole('button',{name:t('Place fruit','วางผลไม้')})
        const servePlatter=workshop.getByRole('button',{name:t('Serve platter','นำจานไปเสิร์ฟ')})
        for(const [item,position] of [['3','0'],['1','3'],['0','2'],['2','1']]){
          assert.equal(await servePlatter.isDisabled(),true)
          await fruit.selectOption(item)
          await servingSpot.selectOption(position)
          await placeFruit.press('Enter')
          if(await servePlatter.isDisabled()){
            assert.equal(await fruit.locator('option[value="'+item+'"]').isDisabled(),true)
            assert.equal(await servingSpot.locator('option[value="'+position+'"]').isDisabled(),true)
          }
        }
        await servePlatter.click()
        await choosePiece('macaque')
        await recordStop.click()
        await openStop(t('Lampang','ลำปาง'),'province-52-landmark',0)
        for(const key of ['balcony','shutters','rooster-bowl'])await choosePiece(key)
        const bowlMotif=workshop.getByRole('combobox',{name:t('Bowl motif','ลายบนชาม')})
        const brushStroke=workshop.getByRole('button',{name:t('Brush stroke','ลงสีด้วยพู่กัน')})
        const finishBowl=workshop.getByRole('button',{name:t('Finish bowl','ระบายสีชามเสร็จแล้ว')})
        for(const motif of ['1','3','0','2']){
          assert.equal(await finishBowl.isDisabled(),true)
          await bowlMotif.selectOption(motif)
          for(let dab=0;dab<3;dab++)await brushStroke.press('Enter')
        }
        await finishBowl.click()
        await recordStop.click()
        await openStop(t('Bangkok','กรุงเทพมหานคร'),'wat-arun',0)
        for(const key of ['pier','spire','mosaic'])await choosePiece(key)
        const mosaicTile=workshop.getByRole('combobox',{name:t('Porcelain piece','ชิ้นกระเบื้องเคลือบ')})
        const rotateTile=workshop.getByRole('button',{name:t('Rotate piece','หมุนชิ้นกระเบื้อง')})
        const fitTile=workshop.getByRole('button',{name:t('Fit piece','ใส่ชิ้นกระเบื้อง')})
        const finishMosaic=workshop.getByRole('button',{name:t('Finish mosaic','ต่อลายเสร็จแล้ว')})
        await fitTile.press('Enter')
        assert.match(await panel.getByRole('status').innerText(),t(/match its outline/,/ให้ตรงกับช่อง/))
        for(const [piece,turns] of [['1',0],['3',2],['2',1],['0',3]]){
          assert.equal(await finishMosaic.isDisabled(),true)
          await mosaicTile.selectOption(piece)
          for(let n=0;n<turns;n++)await rotateTile.press('Enter')
          await fitTile.press('Enter')
        }
        await finishMosaic.click()
        await recordStop.click()
        await openStop(t('Pathum Thani','ปทุมธานี'),'province-13-event')
        for(const key of ['swan','flowers','flag'])await choosePiece(key)
        const bannerRow=workshop.getByRole('combobox',{name:t('Banner row','แถวบนผืนธง')})
        const attachCrosspiece=workshop.getByRole('button',{name:t('Attach crosspiece','ใส่ซี่ไม้ไผ่')})
        const hoistFlag=workshop.getByRole('slider',{name:t('Hoist flag','ชักธงขึ้น')})
        for(const row of ['1','0','2']){
          assert.equal(await hoistFlag.count(),0)
          await bannerRow.selectOption(row)
          await attachCrosspiece.press('Enter')
        }
        await hoistFlag.press('ArrowRight')
        assert.equal(await recordStop.count(),0)
        await hoistFlag.press('End')
        await recordStop.click()
        await openStop(t('Saraburi','สระบุรี'),'province-19-event')
        await choosePiece('flowers')
        const almsItem=workshop.getByRole('combobox',{name:t('Offering item','ของสำหรับตักบาตร')})
        const addToBundle=workshop.getByRole('button',{name:t('Add to bundle','ใส่ในช่อ')})
        const tieRibbon=workshop.getByRole('button',{name:t('Tie ribbon','มัดริบบิ้น')})
        const finishBundle=workshop.getByRole('button',{name:t('Finish bundle','จัดช่อเสร็จแล้ว')})
        for(const item of ['1','2','0','3']){
          assert.equal(await tieRibbon.count(),0)
          await almsItem.selectOption(item)
          await addToBundle.press('Enter')
        }
        await tieRibbon.press('Enter')
        assert.equal(await finishBundle.isDisabled(),true)
        await tieRibbon.press('Enter')
        await finishBundle.click()
        for(const key of ['stairs','bowl'])await choosePiece(key)
        await recordStop.click()
        await openStop(t('Chachoengsao','ฉะเชิงเทรา'),'province-24-event')
        for(const key of ['eggs','stage','offering'])await choosePiece(key)
        const eggSpot=workshop.getByRole('combobox',{name:t('Tray spot','ตำแหน่งบนพาน')})
        const placeEgg=workshop.getByRole('button',{name:t('Place egg','วางไข่')})
        const presentTray=workshop.getByRole('button',{name:t('Present tray','นำพานไปถวาย')})
        await eggSpot.selectOption('5')
        await placeEgg.press('Enter')
        assert.match(await panel.getByRole('status').innerText(),t(/supporting eggs/,/รองรับไข่/))
        for(const spot of ['1','0','2','4','3','5']){
          assert.equal(await presentTray.isDisabled(),true)
          await eggSpot.selectOption(spot)
          await placeEgg.press('Enter')
        }
        await presentTray.click()
        await recordStop.click()
        await openStop(t('Prachin Buri','ปราจีนบุรี'),'province-25-event')
        for(const key of ['leaf','rice'])await choosePiece(key)
        const scoopRice=workshop.getByRole('button',{name:t('Scoop rice','ตักข้าว')})
        const foldRice=workshop.getByRole('button',{name:t('Fold next flap','พับด้านถัดไป')})
        const finishRice=workshop.getByRole('button',{name:t('Finish parcel','ห่อข้าวเสร็จแล้ว')})
        assert.equal(await foldRice.count(),0)
        await scoopRice.press('Enter')
        for(let edge=0;edge<4;edge++){
          assert.equal(await finishRice.isDisabled(),true)
          await foldRice.press('Enter')
        }
        await finishRice.click()
        await choosePiece('offering')
        await recordStop.click()
        await openStop(t('Sing Buri','สิงห์บุรี'),'province-17-event')
        for(const key of ['basket','fish','stall'])await choosePiece(key)
        const weighFish=workshop.getByRole('button',{name:t('Weigh fish','ชั่งปลา')})
        const fishTray=workshop.getByRole('combobox',{name:t('Display tray','ถาดจัดปลา')})
        const stockTray=workshop.getByRole('button',{name:t('Stock tray','จัดปลาลงถาด')})
        const openFishStall=workshop.getByRole('button',{name:t('Open stall','เปิดแผงขายปลา')})
        for(const size of ['2','0','1']){
          assert.equal(await openFishStall.isDisabled(),true)
          assert.equal(await stockTray.count(),0)
          await weighFish.press('Enter')
          if(size==='2'){
            await fishTray.selectOption('0')
            await stockTray.press('Enter')
            assert.match(await panel.getByRole('status').innerText(),t(/matches the fish size/,/ตรงกับขนาดปลา/))
          }
          await fishTray.selectOption(size)
          await stockTray.press('Enter')
        }
        await openFishStall.click()
        await recordStop.click()
        await openStop(t('Ayutthaya','พระนครศรีอยุธยา'),'province-14-landmark',0)
        for(const key of ['pond','ruin','brick-tower'])await choosePiece(key)
        const prangSection=workshop.getByRole('combobox',{name:t('Brick section','ส่วนก่ออิฐ')})
        const placeBrick=workshop.getByRole('button',{name:t('Place section','วางส่วนก่ออิฐ')})
        const finishPrang=workshop.getByRole('button',{name:t('Finish prang','ก่อพระปรางค์เสร็จแล้ว')})
        await prangSection.selectOption('3')
        await placeBrick.press('Enter')
        assert.match(await panel.getByRole('status').innerText(),t(/below this one/,/ด้านล่างก่อน/))
        for(const section of ['0','1','2','3']){
          assert.equal(await finishPrang.isDisabled(),true)
          await prangSection.selectOption(section)
          await placeBrick.press('Enter')
        }
        await finishPrang.click()
        await recordStop.click()
        await openStop(t('Rayong','ระยอง'),'province-21-landmark',0)
        for(const key of ['sign','shutters'])await choosePiece(key)
        const leftShutter=workshop.getByRole('slider',{name:t('Left shutters','บานไม้ซ้าย')})
        const rightShutter=workshop.getByRole('slider',{name:t('Right shutters','บานไม้ขวา')})
        const openShop=workshop.getByRole('button',{name:t('Open shop','เปิดร้าน')})
        await leftShutter.press('End')
        assert.equal(await openShop.isDisabled(),true)
        await rightShutter.press('ArrowRight')
        assert.equal(await openShop.isDisabled(),true)
        await rightShutter.press('End')
        await openShop.click()
        await recordStop.click()
        await openStop(t('Nakhon Nayok','นครนายก'),'province-26-event')
        await choosePiece('rice')
        const rollRice=workshop.getByRole('slider',{name:t('Roll across tray','คลึงให้ทั่วถาด')})
        const cutRice=workshop.getByRole('button',{name:t('Cut next line','ตัดตามรอยถัดไป')})
        const packSweets=workshop.getByRole('button',{name:t('Pack sweets','จัดขนมใส่ตะกร้า')})
        await rollRice.press('ArrowRight')
        assert.equal(await cutRice.count(),0)
        await rollRice.press('End')
        await cutRice.press('Enter')
        assert.equal(await packSweets.isDisabled(),true)
        await cutRice.press('Enter')
        await packSweets.click()
        for(const key of ['basket','offering'])await choosePiece(key)
        await recordStop.click()
        await openStop(t('Bangkok','กรุงเทพมหานคร'),'bangkok-songkran')
        for(const key of ['pavilion','flowers','bowl'])await choosePiece(key)
        const bowlPosition=workshop.getByRole('slider',{name:t('Bowl position','ตำแหน่งขัน')})
        const bowlTilt=workshop.getByRole('slider',{name:t('Bowl tilt','เอียงขัน')})
        await bowlTilt.press('End')
        assert.match(await panel.getByRole('status').innerText(),t(/above the elder/,/เหนือมือผู้ใหญ่/))
        assert.equal(await workshop.locator('progress').evaluate(bar=>bar.value),0)
        assert.equal(await recordStop.count(),0)
        await bowlPosition.press('End')
        await recordStop.click()
        await openStop(t('Chon Buri','ชลบุรี'),'province-20-landmark',0)
        for(const key of ['pier','mortar'])await choosePiece(key)
        const chipEdge=workshop.getByRole('button',{name:t('Chip next edge','สกัดขอบถัดไป')})
        const hollowMortar=workshop.getByRole('slider',{name:t('Hollow the bowl','เซาะด้านในครก')})
        const finishMortar=workshop.getByRole('button',{name:t('Finish mortar','สกัดครกเสร็จแล้ว')})
        for(let edge=0;edge<4;edge++){
          assert.equal(await hollowMortar.count(),0)
          await chipEdge.press('Enter')
        }
        await hollowMortar.press('ArrowRight')
        assert.equal(await finishMortar.isDisabled(),true)
        await hollowMortar.press('End')
        await finishMortar.click()
        await recordStop.click()
        await openStop(t('Chanthaburi','จันทบุรี'),'province-22-event')
        await choosePiece('lantern')
        await panel.getByRole('slider',{name:t('Flame position','ตำแหน่งเปลวไฟ')}).press('End')
        for(const key of ['incense','offering'])await choosePiece(key)
        const offeringCandle=workshop.getByRole('combobox',{name:t('Offering candle','เทียนบูชา')})
        const celestialSign=workshop.getByRole('combobox',{name:t('Celestial sign','ดาวนพเคราะห์')})
        const placeCandle=workshop.getByRole('button',{name:t('Place candle','วางเทียน')})
        const finishDisplay=workshop.getByRole('button',{name:t('Finish display','จัดเครื่องบูชาเสร็จแล้ว')})
        await celestialSign.selectOption('1')
        await placeCandle.press('Enter')
        assert.match(await panel.getByRole('status').innerText(),t(/same number/,/หมายเลขตรงกับเทียน/))
        for(const candle of ['1','0','2','3','5','4','6','7','8']){
          assert.equal(await finishDisplay.isDisabled(),true)
          await offeringCandle.selectOption(candle)
          await celestialSign.selectOption(candle)
          await placeCandle.press('Enter')
        }
        await finishDisplay.click()
        await recordStop.click()
        assert.deepEqual(errors, [])
        console.log(mode, t('English', 'Thai'), 'passport, crafts, workshop controls, puppet control, audio and stamps passed.')
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
}

verifyModels().then(() => {
  if (!process.argv.includes('--data-only')) return verifyPlay()
}).catch(error => { console.error(error); process.exitCode = 1 })
