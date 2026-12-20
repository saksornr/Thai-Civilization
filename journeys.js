import { designLengths, palettes, masteryGoal } from './mastery.js'

// The order is a suggested itinerary. Ownership comes from completed games,
// so a stamp collected away from a route (or before journeys existed) counts.
export const regions = {
  North:['North','ภาคเหนือ'], Central:['Central','ภาคกลาง'], East:['East','ภาคตะวันออก'],
  Northeast:['Northeast','ภาคตะวันออกเฉียงเหนือ'], West:['West','ภาคตะวันตก'], South:['South','ภาคใต้']
}

function journey(region, id, stops, title, story, firstGame) {
  return {region, id, stops:stops.split(' '), title, story, firstGame}
}

export const journeys = [
  journey('North','lanna','50 51 52',['Lights of Lanna','แสงแห่งล้านนา'],
    ['Light a lantern by the Ping, dress an offering tree and paint a rooster bowl.','จุดโคมริมปิง ประดับต้นสลากย้อม แล้วระบายสีชามตราไก่']),
  journey('East','coast','20 21 22 23',['The eastern shore','เลียบฝั่งตะวันออก'],
    ['Race at Chon Buri, open a riverside shop and follow the candlelight to the coast.','วิ่งควายที่ชลบุรี เปิดร้านริมน้ำ แล้วตามแสงเทียนไปถึงชายฝั่ง'],'chon-buri-buffalo'),
  journey('Central','islands','10 12 13',['River artisans','ช่างฝีมือริมเจ้าพระยา'],
    ['Fit porcelain at Wat Arun, shape a pot on Ko Kret and hoist a centipede flag.','ต่อกระเบื้องวัดอรุณ ปั้นหม้อที่เกาะเกร็ด แล้วชักธงตะขาบขึ้นเสา']),
  journey('Northeast','masks','42 39 41 43',['Masks at dusk','สีสันยามพลบค่ำ'],
    ['Paint a mask in Dan Sai and carry the colors of the fair to the Mekong.','แต้มสีหน้ากากที่ด่านซ้าย แล้วตามสีสันของงานรื่นเริงไปถึงโขง']),
  journey('South','andaman','83 82 81 92',['Andaman passage','ลัดเลาะอันดามัน'],
    ['Build a shaded arcade, float a lamp and taste a bowl of ko tao in Trang.','ต่อทางเดินใต้ตึก ลอยกระทง แล้วชิมโก้เต้าถ้วยหนึ่งที่ตรัง']),
  journey('West','timber','72 71 70',['Timber and shadow','เรือนไม้กับเงาหนัง'],
    ['Fit the timbers of a house, span the river and put on a shadow play at Wat Khanon.','เข้าไม้เรือนขุนช้าง ต่อสะพานข้ามแคว แล้วเชิดหนังใหญ่ที่วัดขนอน']),

  journey('North','mist','58 57 56',['Above the mist','เหนือสายหมอก'],
    ['Carry a bright parasol through the hills, then cross Kwan Phayao by candlelight.','กางร่มสีสดกลางขุนเขา แล้วพายเรือเวียนเทียนกลางกว๊านพะเยา']),
  journey('North','indigo','55 54 53',['The indigo trail','เส้นทางสีคราม'],
    ['Race a longboat in Nan, dye mo hom cloth and curate a local exhibit.','แข่งเรือที่น่าน ย้อมผ้าหม้อห้อม แล้วจัดนิทรรศการที่อุตรดิตถ์']),
  journey('North','flame','63 64 62 60',['A river of fire','สายน้ำแห่งแสงไฟ'],
    ['Float a coconut shell in Tak and follow the drums to a dragon parade.','ลอยกระทงกะลาที่ตาก ตามเสียงกลองไปชมขบวนแห่มังกร']),
  journey('North','oars','67 65 66 61',['The boatmen','ฝีพายแห่งลำน้ำ'],
    ['Trace a procession on the Pa Sak and join the paddlers below Wat Yai.','ตามขบวนเรือในลำน้ำป่าสัก แล้วลงเรือกับฝีพายหน้าวัดใหญ่']),

  journey('Central','capital','14 15 19',['Bricks and blossoms','อิฐเก่าและดอกไม้'],
    ['Raise a brick prang, test a drum and tie a bundle of flowers for the temple.','ก่อปรางค์อิฐ ลองตีกลอง แล้วมัดดอกไม้เตรียมตักบาตร']),
  journey('Central','harvest','16 17 18',['Harvest parade','ขบวนหลังเก็บเกี่ยว'],
    ['Set out a feast for monkeys, sort the catch and turn rice straw into a bird.','จัดโต๊ะเลี้ยงลิง แยกปลาที่จับได้ แล้วมัดฟางข้าวเป็นนก']),
  journey('Central','floating','73 74 11',['Floating markets','ตลาดกลางสายน้ำ'],
    ['Steer past stalls, escort a river procession and toss lotus flowers into a boat.','พายเรือผ่านแผงตลาด ร่วมขบวนแห่ทางน้ำ แล้วโยนบัวลงเรือ']),
  journey('East','woven','26 25 27 24',['Wrapped by hand','ห่อด้วยมือ'],
    ['Follow a thread from the loom to a rice parcel and a woven bamboo sleeve.','ตามเส้นด้ายจากกี่ทอผ้าไปห่อข้าว แล้วสานไม้ไผ่หุ้มหม้อ']),

  journey('Northeast','sunrise','30 31 32',['Sunrise in stone','แสงเช้าผ่านหิน'],
    ['Learn a fan dance, catch the sunrise at Phanom Rung and find an elephant track.','ฝึกรำพัด ถ่ายแสงแรกที่พนมรุ้ง แล้วพิมพ์รอยเท้าช้าง']),
  journey('Northeast','wax','33 34 35 37',['Wax and sky','ลายเทียนและบั้งไฟ'],
    ['Build a lamduan blossom, carve wax, launch rockets and paddle on the Mekong.','ประกอบดอกลำดวน แกะเทียน จุดบั้งไฟ แล้วพายเรือในโขง']),
  journey('Northeast','silk','36 40 46',['The silk road','สายไหมอีสาน'],
    ['String a garland and weave your way from a silk fair to the Phrae Wa loom.','ร้อยมาลัย แล้วตามเส้นไหมจากงานไหมไปยังกี่ทอผ้าแพรวา']),
  journey('Northeast','stories','44 45 49',['Stories by the river','เรื่องเล่าริมฝั่ง'],
    ['Shelter a flame, open a story cloth and keep pace with a longboat crew.','บังลมให้เทียน คลี่ผ้าผะเหวด แล้วพายเรือให้พร้อมกับเพื่อน']),
  journey('Northeast','stars','38 47 48',['Stars on the Mekong','ดาวเหนือโขง'],
    ['Weave a cotton sample, light a paper star and finish an illuminated boat.','ทอผ้าฝ้าย จุดดาวกระดาษ แล้วแต่งเรือไฟให้สว่างไสว']),

  journey('West','salt','75 76 77',['Beyond the palms','จากสวนมะพร้าวสู่อ่าว'],
    ['Paddle a coconut boat, photograph fireworks and piece together a bay at sunset.','พายเรือมะพร้าว ถ่ายภาพพลุ แล้วต่อภาพอ่าวยามเย็น']),
  journey('South','current','86 85 84 80',['Southern currents','ล่องน้ำแดนใต้'],
    ['Reach the Lang Suan flag and steady a procession boat on the way south.','พายเรือไปชิงธงที่หลังสวน แล้วถ่วงเรือขบวนแห่ให้สมดุล']),
  journey('South','night','93 90 91',['Night market','ค่ำคืนที่ตลาด'],
    ['Stage a puppet show, serve a festival tray and pack snacks at a night market.','เชิดหนังตะลุง จัดถาดอาหารเจ แล้วจัดกล่องขนมในตลาดกลางคืน']),
  journey('South','prow','94 95 96',['The painted prow','ลายเรือกอและ'],
    ['Build a pointed arch, listen to the doves and paint a kolae boat for launch.','ต่อซุ้มโค้งแหลม ฟังเสียงนกเขา แล้วระบายสีเรือกอและก่อนลงน้ำ'])
]

export const stampKey='thaiciv-culture-passport-v1'
export const journalKey='thaiciv-journeys-v1'

export const journalFileLimit=64*1024
export function createJourneyBook(groups, storage) {
  const games=new Map(groups.flatMap(group=>group.games.map(stop=>[stop.id,stop])))
  const known=new Set(groups.flatMap(group=>group.stops.map(stop=>stop.id)))
  const byProvince=new Map(groups.map(group=>[group.province.id,group]))
  const routes=journeys.map(route=>({...route,groups:route.stops.map(id=>byProvince.get(id))}))
  const routeOf=new Map(routes.flatMap(route=>route.stops.map(id=>[id,route])))
  let completed, gold, records, latest, measures, active, designs, pawprints, stored=true
  function validDesign(id,colors){
    const craft=games.get(id)?.game.steps[0].craft
    return Array.isArray(colors)&&colors.length===designLengths[craft]&&
      colors.every(n=>Number.isInteger(n)&&n>=0&&n<palettes[craft].length)
  }
  const validTime=(id,ms)=>games.get(id)?.game.steps[0].craft==='buffalo-race'&&Number.isFinite(ms)&&ms>0
  function improves(id,measure){
    if(!measure?.unit||!Number.isFinite(measure.value)||measure.value<0)return false
    const stop=games.get(id)
    return stop&&masteryGoal(stop.game.steps.at(-1),stop.province.id)?.unit===measure.unit
      && (!measures.has(id)||measure.value<measures.get(id).value)
  }
  function read(key) {
    try {return JSON.parse(storage.getItem(key))} catch {return null}
  }
  function write(key,value) {
    try { storage.setItem(key,JSON.stringify(value)); return true }
    catch {return false}
  }
  function absorb(raw,details,merge,keepLocal){
    const saved=Array.isArray(raw)?raw.filter(id=>known.has(id)):[]
    completed=new Set(merge?[...completed,...saved]:saved)
    // Old passports can contain a non-playable field note alongside a game.
    const wins=Array.isArray(details?.gold)?details.gold.filter(id=>games.has(id)&&completed.has(id)):[]
    gold=new Set(merge?[...gold,...wins]:wins)
    if(!merge){
      active=routes.find(route=>route.id===details?.active)
        ??routes.find(route=>route.groups.some(group=>group.games.every(g=>!completed.has(g.id))))??routes[0]
      if(active.groups.every(group=>group.games.some(g=>completed.has(g.id)))){
        active=routes.find(route=>route.groups.some(group=>group.games.every(g=>!completed.has(g.id))))??active
      }
      records=new Map()
      latest=new Map()
      measures=new Map()
      designs=new Map()
      pawprints=new Map()
    }
    for(const [id,ms] of Object.entries(details?.records??{})){
      if(completed.has(id)&&validTime(id,ms))
        records.set(id,Math.min(ms,records.get(id)??Infinity))
    }
    for(const [id,ms] of Object.entries(details?.latest??{})){
      if(completed.has(id)&&validTime(id,ms)&&!(keepLocal&&latest.has(id)))latest.set(id,ms)
    }
    for(const [id,item] of Object.entries(details?.measures??{})){
      if(completed.has(id)&&improves(id,item))measures.set(id,{unit:item.unit,value:item.value})
    }
    for(const [id,colors] of Object.entries(details?.designs??{})){
      if(completed.has(id)&&validDesign(id,colors)&&!(keepLocal&&designs.has(id)))
        designs.set(id,colors)
    }
    // A sighting belongs to the journey of a completed, playable stop.
    // Older passports intentionally start with no sightings.
    for(const id of Array.isArray(details?.pawprints)?details.pawprints:[]){
      const stop=games.get(id)
      if(!stop||!completed.has(id))continue
      const routeId=routeOf.get(stop.province.id).id
      if(!keepLocal||!pawprints.has(routeId))pawprints.set(routeId,id)
    }
  }
  // If the last save failed, keep the latest designs and times from this tab.
  const sync=(merge=false)=>absorb(read(stampKey),read(journalKey),merge||!stored,!stored)
  const details=()=>({active:active.id,gold:[...gold],records:Object.fromEntries(records),
    latest:Object.fromEntries(latest),measures:Object.fromEntries(measures),designs:Object.fromEntries(designs),
    pawprints:[...pawprints.values()]})
  function save(includeStamps=false){
    const stampsSaved=(!includeStamps&&stored)||write(stampKey,[...completed])
    stored=stampsSaved&&write(journalKey,details())
  }
  sync()
  const earned=group=>group.games.some(g=>completed.has(g.id))
  const count=route=>route.groups.filter(earned).length
  const finished=route=>count(route)===route.stops.length
  const featured=group=>group.games.find(g=>g.id===routeOf.get(group.province.id).firstGame)??group.games[0]
  function next(route=active) {
    const group=route.groups.find(g=>!earned(g))
    return group?featured(group):null
  }
  function following(route=active) {
    const start=routes.indexOf(route)
    for(let i=1;i<=routes.length;i++){
      const item=routes[(i+start)%routes.length]
      if(!finished(item))return item
    }
    return null
  }
  function totals(){
    return {stamps:groups.filter(earned).length, games:[...completed].filter(id=>games.has(id)).length,
      gold:gold.size,postcards:routes.filter(finished).length}
  }
  function select(route) {
    sync(true)
    active=route
    save()
  }
  function complete(id,{won=false,ms,colors,measure}={}) {
    const stop=games.get(id)
    if(!stop)throw Error('No game at '+id)
    sync(true)
    const group=byProvince.get(stop.province.id)
    const route=routeOf.get(group.province.id)
    const firstStamp=!earned(group),firstGame=!completed.has(id),firstGold=won&&!gold.has(id)
    const previous=records.get(id)
    const best=validTime(id,ms)&&(!previous||ms<previous)
    if(validTime(id,ms))latest.set(id,ms)
    if(best)records.set(id,ms)
    const improved=Boolean(improves(id,measure))
    if(improved)measures.set(id,measure)
    if(validDesign(id,colors))designs.set(id,colors.slice())
    completed.add(id)
    if(won)gold.add(id)
    const postcard=firstStamp&&finished(route)
    const region=postcard&&routes.every(r=>r.region!==route.region||finished(r))
    const all=region&&routes.every(finished)
    // Replaying a souvenir from a completed journey shouldn't change the itinerary.
    if(!finished(route))active=route
    else if(postcard||finished(active))active=following(route)??route
    save(true)
    return {id,route,firstStamp,firstGame,firstGold,won,ms,best,record:records.get(id),postcard,region,all,
      next:next(),stored,measure,improved,personal:measures.get(id)}
  }
  const sighting=route=>games.get(pawprints.get(route.id))
  function findMali(id){
    const stop=games.get(id)
    if(!stop)return null
    sync(true)
    if(!completed.has(id))return null
    const route=routeOf.get(stop.province.id)
    if(!sighting(route)){
      pawprints.set(route.id,id)
      save()
    }
    return {stop:sighting(route),count:pawprints.size,stored}
  }
  function decorations(){
    const sites=new Map()
    for(const id of completed)if(games.has(id)){
      const steps=games.get(id).game.steps
      sites.set(id,{gold:gold.has(id),colors:designs.get(id),craft:steps[0].craft,keys:steps.map(s=>s.key),
        lit:steps.filter(s=>s.craft==='light'||s.craft==='fireboat').map(s=>s.key)})
    }
    return sites
  }
  function backup(){
    sync(true)
    return JSON.stringify({format:'ThaiCiv',version:1,stamps:[...completed],journeys:details()})
  }
  function previewBackup(text){
    if(typeof text!=='string'||text.length>journalFileLimit)return null
    let file
    try{file=JSON.parse(text)}catch{return null}
    // Accept the original passport array too. Rebuild through the same filters as
    // local saves so only recognized game data reaches the journal or renderer.
    if(Array.isArray(file))file={format:'ThaiCiv',version:1,stamps:file,journeys:{}}
    if(file?.format!=='ThaiCiv'||file.version!==1||!Array.isArray(file.stamps)
      ||!file.journeys||typeof file.journeys!=='object'||Array.isArray(file.journeys))return null
    const imported=createJourneyBook(groups,{getItem:key=>JSON.stringify(key===stampKey?file.stamps:file.journeys)})
    const counts=imported.totals()
    if(!counts.games)return null
    const clean=JSON.parse(imported.backup())
    return {...counts,pawprints:imported.pawprints(),merge(){
      // Another tab may have played a game while the preview was open.
      sync(true)
      const fresh=!totals().games
      absorb(clean.stamps,clean.journeys,true,true)
      if(fresh)active=routes.find(route=>route.id===clean.journeys.active)??active
      if(finished(active))active=following(active)??active
      save(true)
      return stored
    }}
  }
  return {games,routes,routeOf,byProvince,earned,count,finished,featured,complete,next,following,select,totals,decorations,
    backup,previewBackup,
    sighting,findMali,pawprints:()=>pawprints.size,
    active:()=>active,played:id=>completed.has(id),won:id=>gold.has(id),best:id=>records.get(id),
    last:id=>latest.get(id),colors:id=>designs.get(id),measure:id=>measures.get(id),reload:()=>sync(),stored:()=>stored}
}
