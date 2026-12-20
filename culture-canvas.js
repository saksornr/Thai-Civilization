import { drawFestival } from './festival-canvas.js'
import { makePennant, pigments, designKey } from './festival-rewards.js'
import { residentKinds } from './culture-scenes.js'

const people = residentKinds
const boats = new Set(['royal','escort','raceboat','fishing','kolae','light-boat'])
const cream = '#f4dfaa', dark = '#483334', gold = '#edb955', timber = '#9d6c48', skin = '#b8845f'
const spriteCache = new Map()
let cachedPixels=0
const tau = Math.PI * 2

function sprite(item,resolution=1) {
  const {kind,color,pose=0,award}=item
  const design=designKey(item)
  const key = [kind,color,pose,item.rider,design,kind==='souvenir-cloth'?item.id:'',resolution].join('|')
  if (spriteCache.has(key)) return spriteCache.get(key)
  const dyes=design?pigments(award):null
  const canvas = document.createElement('canvas')
  canvas.width = 100*resolution
  canvas.height = 90*resolution
  const ctx = canvas.getContext('2d')
  ctx.scale(resolution,resolution)
  ctx.translate(50, 72)
  const box = (x,y,w,h,fill) => { ctx.fillStyle=fill; ctx.fillRect(x,y,w,h) }
  function ellipse(x,y,rx,ry,fill) {
    ctx.fillStyle=fill; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,tau); ctx.fill()
  }
  function line(fill,w,...xy) {
    ctx.beginPath(); ctx.strokeStyle=fill; ctx.lineWidth=w; ctx.lineCap='round'; ctx.lineJoin='round'
    ctx.moveTo(...xy[0]); xy.slice(1).forEach(p=>ctx.lineTo(...p)); ctx.stroke()
  }
  function shape(fill,...xy) {
    ctx.beginPath(); ctx.fillStyle=fill; ctx.moveTo(...xy[0]); xy.slice(1).forEach(p=>ctx.lineTo(...p)); ctx.closePath(); ctx.fill()
  }
  function pavilion(x,y,w,h,roof='#963e35') {
    box(x-w/2,y-h*.57,w,h*.57,cream)
    box(x-w*.14,y-h*.43,w*.28,h*.43,dark)
    for(const at of [-.42,.42])box(x+w*at-1,y-h*.48,2,h*.48,gold)
    shape('#63363b',[x-w*.65,y-h*.56],[x+w*.63,y-h*.56],[x+w*.32,y-h*.86],[x-w*.24,y-h*.94])
    shape(roof,[x-w*.59,y-h*.63],[x+w*.52,y-h*.59],[x+w*.28,y-h*.81],[x-w*.25,y-h*.86])
    line(gold,1.35,[x-w*.66,y-h*.57],[x-w*.23,y-h*.91],[x+w*.36,y-h*.85],[x+w*.64,y-h*.58])
  }
  function bell(x,y,w,h,fill) {
    box(x-w/2,y-h*.1,w,h*.1,'#a7825e')
    shape(fill,[x-w*.47,y-h*.1],[x-w*.33,y-h*.32],[x-w*.25,y-h*.56],[x-w*.09,y-h*.61],
      [x-w*.08,y-h*.72],[x,y-h],[x+w*.08,y-h*.72],[x+w*.09,y-h*.61],[x+w*.25,y-h*.56],[x+w*.36,y-h*.31],[x+w*.47,y-h*.1])
    line('#f7d291',1.6,[x-w*.32,y-h*.25],[x+w*.31,y-h*.25])
  }
  function resident() {
    const step=pose===1?2.2:pose===2?-2.2:0
    const dancer=kind==='mask'||kind==='nora-dancer'
    ellipse(1,.6,9,2.1,'#463b3b48')
    for(const s of [-1,1]){
      line(dark,3,[s*2,-14],[s*3+s*step,-2],[s*4+s*step,0])
      line(skin,2.55,[s*4,-23],[s*(dancer?10:6),dancer?-21+s*step:-16])
    }
    shape(color,[-5,-25],[4,-25],[7,-11],[3,-9],[-4,-10],[-6,-14])
    shape('#f9dea4',[-5,-25],[5,-23],[6,-21],[-5,-23])
    if(kind==='formal'||kind==='nora-dancer')line(gold,2.1,[-4,-25],[3,-15])
    if(['lanna-cloth','coastal-sarong','woven-cloth'].includes(kind)){
      shape(color,[-5,-14],[5,-14],[6,-4],[-6,-4])
      for(let i=0;i<(kind==='woven-cloth'?3:2);i++)line(cream,1.1,[-5,-8+i*1.4],[5,-8+i*1.4])
      if(kind==='lanna-cloth')line('#f8d9ab',1.9,[-4,-24],[2,-13])
    }
    if(kind==='isan-cloth'){
      box(-4,-16,7,5,'#ab6166')
      for(const x of [-3,-1,1])line(cream,.6,[x,-16],[x,-11])
      for(const y of [-15,-13])line(cream,.6,[-4,y],[3,y])
    }
    ellipse(.4,-29,4.2,4.5,skin)
    ellipse(-.7,-31,4,2.6,kind==='elder'?'#ded0bb':dark)
    if(kind==='mask'){
      const [hat,eyes,mouth]=pigments(award)??['#d3a857',gold,'#c34931']
      shape(hat,[-6,-32],[-8,-44],[8,-44],[6,-32])
      box(-5,-34,10,5,eyes)
      shape(mouth,[-5,-29],[5,-29],[0,-23])
      for(const x of [-3,2])box(x,-32,2,1.6,dark)
      shape('#e27634',[0,-31],[3,-26],[-1,-26])
      if(award?.gold)shape('#ffda63',[-8,-47],[-4,-44],[0,-50],[4,-44],[8,-47],[6,-41],[-6,-41])
    }
    if(kind==='nora-dancer')shape(gold,[-4,-32],[-3,-36],[0,-42],[3,-36],[4,-32])
    if(kind==='researcher'){
      ellipse(0,-32,6.3,1.7,cream)
      ellipse(0,-34,4,2.5,cream)
    }
    if(kind==='coastal-hat')shape('#d1ad6e',[-8,-32],[0,-40],[8,-32])
  }
  function vessel() {
    const race=['raceboat','kolae','light-boat'].includes(kind), royal=kind==='royal'
    const length=race?38:royal?44:34, rowers=race?9:royal?8:5
    ellipse(0,0,length,5,'#a9d0bd83')
    shape(dark,[-length,-12],[-length*.7,-7],[length*.64,-7],[length,-16],[length*.8,-6],
      [length*.53,-1],[-length*.61,-1],[-length*.88,-6])
    shape(color??'#9f5a40',[-length*.84,-9],[length*.75,-10],[length*.62,-5],[-length*.58,-5])
    line(gold,1.7,[-length*.81,-8],[length*.58,-8],[length*.96,-15])
    for(let i=0;i<rowers;i++){
      const x=-length*.67+i*length*1.22/rowers
      ellipse(x,-13,2.05,2.25,cream)
      line(cream,1.25,[x,-11],[x+(pose-1)*4+2,-1],[x+(pose-1)*5+5,1])
    }
    if(kind==='light-boat')for(const x of [-24,-12,0,12,24])ellipse(x,-18,2.5,4,gold)
    if(kind==='kolae'&&dyes)for(const [i,tint] of dyes.entries()){
      const x=(i-1)*16
      box(x-8,-9,16,7,tint)
      line(cream,1,[x-7,-4],[x,-7.5],[x+7,-4])
    }
    if(royal){
      pavilion(0,-8,15,19,'#af5142')
      line(gold,2.4,[length*.82,-13],[length*.88,-27],[length*.95,-30],[length,-27])
      ellipse(length*.98,-27,2.5,1.6,gold)
    }else if(kind==='fishing'){
      box(-10,-15,13,7,cream)
      line('#493739',1.8,[-20,-8],[-39,-1])
    }
  }
  if(people.has(kind)) resident()
  else if(boats.has(kind)) vessel()
  else if(kind.startsWith('landmark:')){
    const [,style]=kind.split(':')
    if(style.endsWith('stupa')||style.includes('prang')) bell(0,0,48,61,gold)
    else if(style.endsWith('mosque')){
      box(-29,-35,58,35,cream); ellipse(0,-35,18,14,'#498f7b'); box(-4,-21,8,21,dark)
    }else if(style.endsWith('street')||style.endsWith('market')){
      for(const x of [-25,0,25])pavilion(x,0,24,37,x===0?'#447a65':undefined)
    }else if(style.endsWith('bridge')){
      box(-42,-24,84,6,dark)
      for(const x of [-34,0,34])box(x,-39,5,39,timber)
      line('#65a59b',5,[-44,1],[44,1])
    }else pavilion(0,0,57,58)
  }
  else if(kind.startsWith('detail:')){
    const key=kind.slice(7)
    if(key.endsWith('chedi')||key==='spire'||key==='tier')bell(0,0,37,45,key==='gold-chedi'?gold:cream)
    else if(key==='dome')ellipse(0,-10,16,15,'#57977d')
    else if(key==='rooster-bowl'){
      box(-20,-4,40,4,timber)
      shape(cream,[-22,-20],[-18,-11],[-9,-5],[9,-5],[18,-11],[22,-20])
      ellipse(0,-20,22,5,cream);ellipse(0,-20,18,3,'#aa8f68')
      ellipse(-2,-12,5,2.7,'#b9604e');ellipse(-5,-15,2,2.4,'#b9604e')
      line(dark,2,[0,-12],[7,-15],[10,-15])
    }
    else if(['gate','pavilion','gallery','gable','stilt-house','awning','shelter'].includes(key))pavilion(0,0,40,39)
    else if(key==='hill'||key==='trees'||key==='palm')shape('#7f8c67',[-22,0],[-12,-18],[0,-34],[10,-21],[20,0])
    else if(key.includes('arch')) {
      box(-18,-30,36,30,timber);shape(dark,[-9,0],[-9,-16],[0,-26],[9,-16],[9,0])
    }else if(['pier','plinth','rail','terrace','steps','stairs'].includes(key)){
      box(-20,-9,40,10,timber);box(-12,-14,24,5,cream)
    }else{
      box(-15,-5,30,5,timber);ellipse(0,-11,11,6,gold)
    }
  }
  else switch(kind){
    case 'cloth':
      box(-15,-29,30,9,'#ab4d3b'); box(-14,-29,2,29,timber); box(13,-29,2,29,timber)
      if(dyes)for(const [i,tint] of dyes.entries()){
        box(-12,-29+i*5,25,5,tint)
        for(let j=-2;j<=2;j++)ellipse(j*4,-26.5+i*5,1.1,1.2,cream)
      }
      break
    case 'drum': box(-8,-23,16,23,timber); ellipse(0,-23,10,3,cream); break
    case 'star':
      line(timber,2,[0,0],[0,-26])
      for(let i=0;i<5;i++){
        const at=(n,r)=>[Math.sin(tau*n/5)*r,-27-Math.cos(tau*n/5)*r]
        const points=[[0,-27],at(i-.5,7),at(i,18),at(i+.5,7)]
        shape(dyes?.[i]??gold,...points)
        line(cream,.77,...points,[0,-27])
      }
      break
    case 'basket': case 'offering': ellipse(0,-4,12,4,timber); ellipse(0,-7,10,4,gold); break
    case 'lotus': ellipse(0,-3,10,4,'#6d8a5b'); ellipse(0,-8,7,5,'#da8ca6'); break
    case 'bird': ellipse(0,-11,9,6,gold); ellipse(7,-19,4,5,gold); break
    case 'loom':
      box(-14,-19,28,15,timber); box(-12,-19,24,9,'#a65070')
      if(dyes)for(const [i,tint] of dyes.entries()){
        box(-12,-19+i*4,24,4,tint)
        line(cream,.6,[-12,-18.6+i*4],[12,-18.6+i*4])
      }
      break
    case 'sun-gate': box(-15,-47,30,11,timber); box(-15,-36,6,36,timber); box(9,-36,6,36,timber); break
    case 'sunrise': ellipse(0,-6,8,8,gold); break
    case 'dove-cage': ellipse(0,-5,12,5,timber); ellipse(0,-22,11,8,gold); box(-11,-23,22,18,timber); ellipse(0,-14,5,5,cream); break
    case 'salak-tower': bell(0,0,29,47,'#b6554c'); line(gold,2,[-10,-8],[10,-8]); line(cream,2,[-8,-17],[8,-17]); break
    case 'candle-tower': bell(0,0,22,31,gold); break
    case 'elephant-fair': ellipse(0,-18,18,13,'#77747f'); ellipse(15,-16,9,10,'#77747f'); line('#77747f',7,[20,-16],[23,-6],[25,-3]); box(-8,-31,15,7,'#aa523b'); break
    case 'festival-standard':
      line(timber,2.5,[0,0],[0,-59])
      line(gold,2,[-13,-53],[13,-53])
      ellipse(0,-59,3,4,gold)
      break
    case 'souvenir-cloth':ctx.drawImage(makePennant(item),-13,-17,26,35);break
    case 'race-pennant':
      shape(color,[1,-49],[35,-46],[23,-39],[35,-30],[1,-33])
      line(cream,1,[2,-48],[32,-45])
      break
    case 'sky-lantern':
      shape(color,[-6,-2],[-9,-16],[-5,-21],[5,-21],[9,-16],[6,-2])
      ellipse(0,-4,5,2,'#fff4ae')
      break
    case 'festival-spark':
      shape('#fff193',[0,-9],[2,-2],[6,0],[2,2],[0,9],[-2,2],[-6,0],[-2,-2])
      break
    case 'lantern':
      line(timber,3,[0,0],[0,-54],[16,-54])
      line(dark,1,[16,-54],[16,-50])
      shape('#f5ac58',[13,-50],[22,-48],[24,-38],[19,-32],[12,-36],[10,-44])
      ellipse(17,-41,4,8,'#ffc86a')
      line('#a64e43',1.4,[17,-32],[17,-28])
      break
    case 'krathong':
      ellipse(0,0,15,4,'#86b1a691'); ellipse(0,-4,9,4,'#5a7f46')
      ellipse(0,-7,5,3,'#d78a87'); box(-.7,-13,1.4,6,cream); ellipse(0,-15,1.5,2.4,gold)
      break
    case 'candle':
      ellipse(0,0,6,2,'#845929'); box(-2,-12,4,12,cream);ellipse(0,-15,2.7,5,gold)
      break
    case 'wick-light': {
      const glow=ctx.createRadialGradient(0,-16,2,0,-16,26)
      glow.addColorStop(0,'#ffe6a6')
      glow.addColorStop(.38,'#ffd088a0')
      glow.addColorStop(1,'#ffd08800')
      ellipse(0,-16,26,26,glow)
      break
    }
    case 'splash':
      for(let i=0;i<7;i++){
        const x=(i-3)*4,y=-7-(i%3)*4
        line('#c1e9ecb8',2,[0,0],[x,y]);ellipse(x,y-3,1.4,2.1,'#eff7e9')
      }
      break
    case 'smoke':
      for(let i=0;i<5;i++)ellipse((i-2)*4,-i*3,6+i*.5,3+i*.5,'#f8ebd1a3')
      break
    case 'rocket':
      shape(gold,[-3,1],[-3,-32],[0,-39],[4,-32],[4,1])
      box(-4,-13,8,4,'#a34937');line(timber,1.6,[3,-2],[6,6])
      break
    case 'naga':
      shape('#ad8d62',[-38,0],[35,0],[40,-6],[-32,-6])
      line('#315e58',7,[-37,-8],[-27,-14],[-15,-10],[-3,-14],[10,-11],[21,-23],[27,-39])
      line('#74ad75',4,[-34,-9],[-26,-13],[-15,-8],[-3,-14],[9,-9],[21,-25],[27,-38])
      shape(gold,[20,-34],[27,-42],[30,-49],[33,-42],[39,-37],[34,-32],[26,-31])
      ellipse(31,-39,1.6,1.8,dark)
      break
    case 'fossil':
      shape('#8a6245',[-39,-12],[-23,-30],[28,-31],[40,-14],[28,-4],[-24,-5])
      shape('#b79262',[-32,-13],[-20,-26],[24,-27],[33,-14],[22,-8],[-21,-9])
      line('#e8d6a0',3,[-25,-15],[-13,-18],[-1,-17],[18,-20])
      for(let j=0;j<5;j++){
        const x=-13+j*5
        line(cream,2,[x,-18],[x-2,-23]);line(cream,2,[x,-17],[x+4,-12])
      }
      ellipse(22,-20,6,4,cream);ellipse(23,-20,2,1,dark)
      break
    case 'flag':
      line(timber,2,[0,0],[0,-42]);shape('#b34d45',[0,-41],[20,-37],[20,-28],[0,-31])
      break
    case 'deck':
      shape('#8a6844',[-34,-12],[-14,-26],[34,-21],[14,-7])
      for(let i=0;i<6;i++)line('#b48755',1.1,[-31+i*7,-13],[-11+i*7,-24])
      for(const x of [-23,15,26])line(timber,2.8,[x,-10],[x,-1])
      break
    case 'net':
      line(timber,1.8,[-17,-3],[14,-26],[-14,-26],[17,-3])
      for(let i=0;i<7;i++)line('#dbc291a8',1,[i*4-12,-22],[i*4-14,-5])
      break
    case 'buffalo':
      for(const x of [-15,-8,6,13])line(dark,3,[x,-10],[x+(pose-1)*2,0])
      ellipse(-1,-16,20,8,color);ellipse(18,-15,8,6,color)
      line(cream,2.6,[17,-19],[25,-25],[29,-27]);line(cream,2.6,[16,-19],[10,-23],[6,-25])
      line(cream,1,[15,-19],[6,-21],[2,-21])
      ellipse(2,-26,5,5,item.rider??gold);ellipse(4,-32,3.3,3.3,skin)
      line(dark,2,[1,-34],[5,-35],[7,-34])
      line(item.rider??cream,2,[6,-33],[-2,-33],[-6,-35])
      break
    case 'screen':
      shape(timber,[-36,-2],[31,-2],[37,-8],[-28,-11])
      box(-29,-44,58,41,'#523b37'); box(-25,-40,50,33,'#e9b66e')
      box(-23,-37,46,28,'#f4d48d')
      break
    case 'puppet':
      shape('#493034',[-6,-8],[5,-9],[3,-23],[0,-31],[-5,-22])
      line(dark,2,[-4,-19],[-12,-26]);line(dark,2,[2,-20],[10,-26]);line(dark,1,[-1,-14],[-1,6])
      break
    case 'pan':
      ellipse(0,-1,16,3,'#7e5b44');box(-9,-11,18,10,timber)
      ellipse(0,-13,16,6,'#61616b');ellipse(0,-14,13,4,'#d8a751')
      line(timber,2,[-3+pose*3,-13],[13,-24])
      break
    case 'jars':
      for(let i=0;i<3;i++){
        const x=(i-1)*10,y=i%2*3
        ellipse(x,-6+y,5,7,'#a96249');ellipse(x,-12+y,3,1.5,'#df9a62')
      }
      break
    case 'market':
      box(-18,-10,35,7,timber)
      for(const x of [-16,16])line(timber,2,[x,1],[x,-35])
      shape(color,[-21,-24],[-14,-38],[15,-37],[21,-25])
      line(cream,1.8,[-21,-24],[21,-25])
      for(let i=0;i<5;i++)ellipse(i*6-12,-12,3,2.5,i%2?'#819455':gold)
      break
    case 'parade':
      box(-16,-14,33,9,timber);ellipse(-11,-4,5,5,dark);ellipse(11,-4,5,5,dark)
      pavilion(0,-13,22,25,'#b1533c')
      break
    case 'track':
      ellipse(0,-5,47,11,'#b8925f')
      line('#e4c585',1.8,[-41,-9],[39,-9]);line('#e4c585',1.8,[-40,1],[39,1])
      break
    case 'pond':
      ellipse(0,-5,43,14,'#b8c6a2');ellipse(0,-6,39,12,'#549b93')
      break
    case 'stage':
      shape(timber,[-34,-4],[-19,-15],[32,-15],[15,-3]);box(-32,-3,49,3,'#8b4e38')
      line(gold,1.6,[-31,-5],[15,-5])
      break
    case 'altar':
      box(-16,-10,32,9,timber)
      for(let i=0;i<3;i++)ellipse(i*9-9,-12,4.5,3,gold)
      break
    case 'wat-saket':
      shape('#a19774',[-34,-6],[-23,-24],[-12,-40],[11,-40],[22,-25],[34,-7])
      line(cream,2,[-27,-7],[-17,-15],[-18,-24],[-3,-36])
      bell(0,-39,32,30,gold)
      break
    case 'wat-muang':
      box(-31,-7,63,7,'#be8b4d')
      ellipse(0,-15,27,12,'#dfa94c')
      ellipse(0,-30,16,20,gold)
      ellipse(0,-54,8.6,11.2,'#f3d27e')
      ellipse(0,-66,4,6,'#edc36f')
      line('#f1cc75',6,[-13,-39],[-22,-13],[-7,-12])
      line('#f1cc75',6,[13,-39],[22,-13],[7,-12])
      break
    case 'wat-phra-phutthabat':
      for(let i=0;i<5;i++)box(-19+i,-1-i*3,38-i*2,3,'#dbc8a4')
      pavilion(0,-11,42,46,'#b78746')
      bell(0,-51,30,23,gold)
      break
    case 'wat-chaloem-phra-kiat':
      bell(9,-11,32,57,cream);pavilion(-16,0,41,26)
      break
    case 'wat-yai-chai-mongkhon':
      bell(0,0,51,70,'#b98155')
      for(let i=0;i<6;i++)box(-7,-4-i*4,14,2,'#ddbc89')
      bell(-29,-9,17,29,'#b6815a')
      break
    case 'phra-pathom-chedi':
      ellipse(0,-7,42,9,'#b08d68');bell(0,-6,55,65,'#db8d41')
      pavilion(-23,-2,23,15);pavilion(23,-1,22,15)
      break
  }
  // A player can try thousands of paper and dye combinations in one session.
  cachedPixels+=canvas.width*canvas.height
  while(spriteCache.size>=384||cachedPixels>8_000_000){
    const [old,image]=spriteCache.entries().next().value
    cachedPixels-=image.width*image.height
    spriteCache.delete(old)
  }
  spriteCache.set(key,canvas)
  return canvas
}

export function createCultureCanvas(container, field) {
  const canvas=document.createElement('canvas')
  canvas.className='culture-sprites'
  canvas.setAttribute('aria-hidden','true')
  container.append(canvas)
  const ctx=canvas.getContext('2d')
  let previous=[], lastKey='', ids=[], count=0, lastScene
  function paint(options, key, { width,height,scale,project,frame }) {
    if(key===lastKey) return
    lastKey=key
    const venue=options.fieldProgress?.venue
    const closeUp=venue&&venue.id===options.visitId&&frame&&options.level
    const dpi=closeUp?Math.min(devicePixelRatio||1,2):1
    const w=Math.round(width*dpi),h=Math.round(height*dpi)
    if(canvas.width!==w||canvas.height!==h) {
      canvas.width=w
      canvas.height=h
      previous=[]
    }
    ctx.setTransform(dpi,0,0,dpi,0,0)
    for(const b of previous)ctx.clearRect(b.left,b.top,b.right-b.left,b.bottom-b.top)
    previous=[]
    if(closeUp){
      const items=field.collect(options)
      lastScene={venue,items}
      drawFestival(ctx,items,venue,frame,project,sprite,people,
        (x,y,size)=>options.fieldProgress.aim?.(x/dpi,y/dpi,size/dpi))
      previous=[{left:0,top:0,right:width,bottom:height}]
      ids=[venue.id]
      count=items.length
      canvas.hidden=false
      return
    }
    lastScene=null
    const found=new Set(), bounds=new Map()
    const items=field.collect(options).map(item=>{
      const factor=item.river||item.temple?1:1.75
      const x=item.originX===undefined?item.x:item.originX+(item.x-item.originX)*factor
      const z=item.originZ===undefined?item.z:item.originZ+(item.z-item.originZ)*factor
      return {item,at:project(x,z)}
    })
      .sort((a,b)=>a.at.y-b.at.y)
    count=0
    for(const {item,at} of items){
      if(at.x<-48||at.x>width+48||at.y<-20||at.y>height+46)continue
      const actor=people.has(item.kind)
      const onWater=boats.has(item.kind)||item.kind==='krathong'
      const zoom=Math.min(7,Math.max(1.6,scale))
      const shapeSize=item.temple?Math.max(25,zoom*11.4):boats.has(item.kind)?item.size*Math.max(13,zoom*2.8):item.size*zoom*(actor?17:19)
      const size=item.playerBoat?Math.max(43,shapeSize):Math.min(actor?46:122,shapeSize)
      const heading=Math.sin(item.yaw)
      const mirror=onWater&&(item.playerBoat?heading<0:heading>0)
      const elevation=item.celebration?item.lift*zoom*3.5:item.lift*zoom
      const offsetX=at.x-size/2, offsetY=at.y-size*.72-elevation
      const source=sprite(item)
      if(mirror){
        ctx.save();ctx.translate(at.x*2,0);ctx.scale(-1,1)
        ctx.drawImage(source,offsetX,offsetY,size,size*.9);ctx.restore()
      }else ctx.drawImage(source,offsetX,offsetY,size,size*.9)
      const b=bounds.get(item.id)??{left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity}
      b.left=Math.min(b.left,Math.floor(offsetX)-1); b.top=Math.min(b.top,Math.floor(offsetY)-1)
      b.right=Math.max(b.right,Math.ceil(offsetX+size)+1); b.bottom=Math.max(b.bottom,Math.ceil(offsetY+size*.9)+1)
      bounds.set(item.id,b)
      if(!item.id.startsWith('villagers'))found.add(item.id)
      count++
    }
    previous=[...bounds.values()]
    ids=[...found]
    canvas.hidden=!count
  }
  async function festivalPhoto(venue){
    const start=performance.now()
    while(lastScene?.venue!==venue){
      if(!canvas.isConnected||performance.now()-start>4500)throw Error('Festival view changed')
      await new Promise(requestAnimationFrame)
    }
    const shot=document.createElement('canvas')
    shot.width=1600
    shot.height=1000
    drawFestival(shot.getContext('2d'),lastScene.items,venue,
      {width:1600,height:1000,print:true,zoom:venue.camera?.zoom},()=>({x:800,y:490}),sprite,people)
    return shot
  }
  return { paint, festivalPhoto, stats:()=>({visibleIds:ids,count}), destroy:()=>canvas.remove() }
}
