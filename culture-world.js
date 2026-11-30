import * as THREE from './vendor/three.module.min.js'
import { Clay } from './thai-models.js'
import { residentKinds } from './culture-scenes.js'
import { buildProvincialLandmark, buildProvincialProp, buildProvincialDetail } from './provincial-models.js'

const gold='#edc66f', ivory='#ecdcac', wood='#9b693f', ink='#4f3840'
const tar='#616268', jade='#52947e', red='#ad4a36', skin='#bd8760'
const people=residentKinds

function person(m, kind, pose) {
  const gesture=pose===1?.24:pose===2?-.24:0
  m.profile(0,.61,0,[[0,.15],[.08,.24],[.56,.28],[.76,.22]],'#f9f2d7',7)
  m.profile(0,1.35,.035,[[0,.115],[.09,.178],[.26,.174],[.3,.07]],skin,8)
  m.profile(0,1.57,0,[[0,.182],[.14,.17],[.18,.045]],kind==='elder'?'#d3c7ad':'#493736',7)
  for(const side of [-1,1]){
    const stride=gesture*side
    m.beam([side*.11,.69,0],[side*.13,.09,stride],.08,.065,kind==='formal'?'#a28775':ink)
    m.box(side*.13,.025,.055+stride,.145,.095,.22,'#593d32')
    const dance=kind==='nora-dancer'||kind==='mask'
    m.beam([side*.27,1.26,0],[side*(dance?.58:.32),dance?1.2+side*gesture: .88,.16+stride],.075,.055,skin)
  }
  if(kind==='formal'||kind==='nora-dancer'){
    m.beam([-.23,1.39,.12],[.19,.72,.225],.087,.063,gold,5)
    m.profile(0,.66,0,[[0,.23],[.12,.24]],'#d5a65e',7)
  }
  if(['lanna-cloth','coastal-sarong','woven-cloth'].includes(kind)){
    m.profile(0,.26,0,[[0,.22],[.08,.23],[.42,.25]],'#ecd4a3',7)
    for(let i=0;i<(kind==='woven-cloth'?3:2);i++)
      m.profile(0,.32+i*.055,0,[[0,.23],[.03,.235]],kind==='coastal-sarong'?'#536a70':'#9a5148',7)
    if(kind==='lanna-cloth')m.beam([-.17,1.3,.13],[.13,.73,.22],.065,.045,ivory,5)
  }
  if(kind==='isan-cloth'){
    m.box(-.13,.70,.21,.21,.20,.04,'#d48e7f')
    for(const x of [-.20,-.12,-.04])m.box(x,.73,.239,.026,.14,.012,ivory)
    for(const y of [.75,.83])m.box(-.13,y,.246,.22,.018,.013,'#7c4b54')
  }
  if(kind==='coastal-hat')m.profile(0,1.57,0,[[0,.32],[.04,.31],[.27,.014]],'#d1b382',9)
  if(kind==='mask'){
    m.box(0,1.38,.17,.37,.3,.115,'#e5bb5e')
    m.beam([0,1.46,.22],[0,1.42,.45],.065,.015,red)
    m.profile(0,1.67,.01,[[0,.25],[.21,.32],[.46,.22],[.52,.03]],'#debf80',7)
    for(const side of [-1,1]) m.box(side*.101,1.52,.235,.09,.065,.016,ink)
  }
  if(kind==='nora-dancer')m.profile(0,1.62,0,[[0,.19],[.09,.23],[.15,.15],[.45,.018]],gold,7)
  if(kind==='researcher')m.profile(0,1.52,0,[[0,.26],[.04,.25],[.07,.16],[.18,.14]],ivory,8)
  if(kind==='elder')m.box(0,.12,-.12,.63,.25,.45,wood)
}
function boat(m, kind, pose) {
  const royal=kind==='royal', escort=kind==='escort', racing=kind==='raceboat'
  const length=royal?1.55:escort?1.37:racing?1.57:1.32, w=racing?.16:.27
  const tip=royal?.57:.29
  m.quad([-w,.12,-length/2],[w,.12,-length/2],[w,.12,length*.36],[-w,.12,length*.36],'#c4884d')
  for(const s of [-1,1]) {
    m.quad([s*.025,.01,-length*.59],[s*.025,.01,length*.56],[s*w,.20,length*.34],[s*w,.20,-length*.40],wood)
    m.tri([s*w,.20,length*.34],[s*.025,tip,length*.58],[s*.025,.01,length*.56],royal?gold:red)
    m.beam([s*w,.20,-length*.44],[s*w,.20,length*.37],.025,.025,gold,4)
  }
  if(royal) {
    m.beam([0,.22,length*.4],[0,.55,length*.52],.052,.052,gold)
    m.beam([0,.55,length*.52],[0,.66,length*.45],.052,.036,gold)
    m.beam([0,.66,length*.45],[0,.65,length*.65],.034,.008,gold)
    m.box(0,.14,.04,.29,.13,.38,red)
    for(const side of [-1,1]) m.box(side*.13,.26,.02,.027,.25,.25,gold)
    m.profile(0,.49,.02,[[0,.24],[.095,.28],[.23,.03]],gold,4)
  }
  if(kind==='fishing'){
    m.box(0,.17,-.15,.31,.19,.42,'#c6ad79')
    m.beam([.04,.13,-length*.48],[.10,.03,-length*.8],.032,.019,ink)
  }
  const count=royal?3:racing?5:3
  for(let i=0;i<count;i++){
    const z=-length*.38+i*length*.76/count
    if(kind==='fishing'&&i===1)continue
    for(const s of [-1,1]){
      m.box(s*w*.56,.16,z,.086,.1,.08,royal?ivory:'#e9c582')
      m.profile(s*w*.56,.26,z,[[0,.036],[.07,.039],[.09,.012]],skin,5)
      const stroke=pose===1?.14:pose===2?-.13:0
      m.beam([s*w*.57,.22,z],[s*(w+.23),.035,z+stroke],.013,.022,royal?gold:ivory,4)
    }
  }
}

function objectShape(m,kind,pose){
  if(kind.startsWith('landmark:')){
    const [,style,provinceId]=kind.split(':')
    return buildProvincialLandmark(m,style,provinceId)
  }
  if(kind.startsWith('detail:'))return buildProvincialDetail(m,kind.slice(7))
  if(kind==='light-boat'||kind==='kolae'){
    boat(m,'raceboat',pose)
    for(let n=0;n<5;n++){
      const z=(n-2)*.27
      if(kind==='light-boat')m.profile(0,.28,z,[[0,.09],[.18,.11],[.3,.065],[.37,0]],gold,7)
      else for(const side of [-1,1])m.box(side*.14,.14,z,.055,.1,.12,n%2?gold:jade)
    }
    return
  }
  if(kind==='elephant-fair'){
    const finish='#77747f'
    m.beam([0,.75,-.43],[0,.78,.32],.42,.36,finish,10)
    for(const x of [-.24,.24])for(const z of [-.38,.23]){
      m.beam([x,.67,z],[x,.06,z+(pose-1)*.09],.13,.102,finish,7)
    }
    m.beam([0,.81,.36],[0,.72,.68],.31,.25,finish,8)
    m.beam([0,.69,.69],[0,.32,.86],.15,.08,finish,7)
    m.box(0,1.04,-.03,.64,.14,.59,'#aa523b')
    return
  }
  if(['cloth','drum','star','lotus','offering','bird','loom','basket','candle-tower','sun-gate','sunrise','dove-cage','salak-tower'].includes(kind))
    return buildProvincialProp(m,kind,pose)
  if(people.has(kind))return person(m,kind,pose)
  if(['royal','escort','raceboat','fishing'].includes(kind))return boat(m,kind,pose)
  switch(kind){
    case 'lantern':
      m.box(0,0,0,.075,2.7,.075,wood)
      m.beam([0,2.65,0],[.51,2.65,.11],.034,.02,wood)
      m.profile(.51,1.89,.11,[[0,.07],[.11,.24],[.51,.23],[.65,.047]],'#ffb856',6)
      m.beam([.51,1.89,.11],[.51,1.71,.11],.023,.013,red)
      break
    case 'krathong':
      m.profile(0,.01,0,[[0,.2],[.07,.29],[.11,.22]],'#769b54',7)
      m.profile(0,.12,0,[[0,.05],[.06,.13],[.12,.045]],'#dc9878',6)
      m.profile(0,.22,0,[[0,.026],[.105,.042],[.17,.001]],gold,5)
      break
    case 'candle':
      m.profile(0,.02,0,[[0,.1],[.23,.075]],ivory,6)
      m.profile(0,.25,0,[[0,.033],[.05,.061],[.15,.001]],gold,6)
      break
    case 'wick-light':
      m.profile(0,0,0,[[0,.10],[.17,.16],[.32,.09],[.48,0]],'#ffc969',9)
      m.profile(0,.02,.045,[[0,.05],[.13,.075],[.32,0]],'#fff4ba',8)
      break
    case 'splash':
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3, x=Math.cos(a)*.42,z=Math.sin(a)*.42
        m.beam([0,-.45,0],[x,.21+(i%3)*.13,z],.025,.047,'#d4eff0',5)
      }
      break
    case 'rocket':
      m.profile(0,0,0,[[0,.14],[1.1,.115],[1.4,0]],gold,7)
      m.box(.13,-.14,.01,.05,.83,.05,red)
      m.box(-.1,.1,.01,.06,.28,.19,red)
      break
    case 'smoke':
      for(let i=0;i<3;i++)m.profile((i-1)*.16,.03,0,[[0,.13],[.22,.27],[.44,.09],[.49,.01]],'#e1dcc9',7)
      break
    case 'naga':{
      m.box(0,0,0,2.9,.18,1.1,'#b89a75')
      for(let k=0;k<10;k++) {
        const x=-1.27+k*.255,z=Math.sin(k*.68)*.29, y=.29+Math.max(0,k-6)*.23
        m.profile(x,y-.13,z,[[0,.12],[.12,.19],[.29,.14],[.32,.035]],jade,8)
      }
      m.beam([.96,.66,.07],[1.28,1.58,.13],.19,.23,jade,8)
      m.beam([1.22,1.48,.13],[1.62,1.51,.13],.14,.052,gold,7)
      m.beam([1.28,1.72,.13],[1.34,1.97,.13],.105,.009,gold,6)
      for(const side of [-1,1])m.box(1.36,1.56,.13+side*.16,.112,.076,.037,red)
      break
    }
    case 'fossil':
      m.box(0,0,0,3.1,.09,2.23,'#926746')
      m.box(0,.09,0,2.59,.04,1.75,'#c19767')
      for(let i=0;i<8;i++){
        const x=-.99+i*.24,z=Math.sin(i*.56)*.17
        m.box(x,.13,z,.19,.10,.19,ivory)
        if(i>1&&i<7)for(const side of [-1,1])
          m.beam([x,.17,z],[x-.15,.145,z+side*.44],.037,.023,ivory,5)
      }
      m.profile(.93,.12,-.02,[[0,.2],[.11,.24],[.14,.12]],ivory,8)
      m.box(1.01,.14,.15,.105,.034,.085,ink)
      for(const x of [-1.46,1.46]) for(const z of [-1,1])m.box(x,.08,z,.045,.37,.04,wood)
      break
    case 'flag':
      m.box(0,0,0,.06,2.05,.06,wood)
      m.quad([0,2,0],[.6,1.88,.03],[.6,1.53,.02],[0,1.66,0],red)
      break
    case 'deck':
      for(const x of [-.9,.9])for(const z of [-.58,.58])m.box(x,0,z,.085,.58,.08,wood)
      m.box(0,.52,0,2.18,.14,1.62,'#ba8958')
      for(const x of [-.97,.97])m.box(x,.63,-.15,.06,.28,1.14,wood)
      break
    case 'net':
      m.beam([-.63,0,0],[.64,1.24,.28],.033,.025,wood)
      m.beam([.63,0,0],[-.64,1.24,.28],.033,.025,wood)
      for(let i=0;i<5;i++)m.beam([-.53+i*.24,.2,.01],[-.55+i*.25,.85,.25],.013,.013,'#bb9e68')
      break
    case 'buffalo':
      m.profile(0,.36,0,[[0,.34],[.21,.46],[.45,.35],[.52,.125]],tar,8)
      m.beam([0,.62,.18],[0,.55,.59],.18,.16,tar,7)
      for(const s of [-1,1]){
        m.beam([s*.09,.67,.54],[s*.39,.77,.60],.058,.011,ivory)
        for(const z of [-.24,.24])m.beam([s*.23,.49,z],[s*.22,.04,z+(pose-1)*.10],.068,.049,tar)
      }
      m.place(0,.72,-.09,0,.38,()=>person(m,'person',pose))
      break
    case 'track':
      m.box(0,.01,0,4.76,.065,1.45,'#ac8453')
      for(const s of [-1,1])m.box(0,.075,s*.68,4.75,.024,.03,ivory)
      break
    case 'screen':
      m.box(0,0,0,2.5,.16,1.15,wood)
      m.box(0,.45,0,2.28,1.33,.05,'#f0c77b')
      for(const s of [-1,1])m.box(s*1.2,.15,0,.08,1.8,.1,ink)
      m.box(0,1.85,.035,2.55,.1,.11,ink)
      break
    case 'puppet':
      m.profile(0,.14,.1,[[0,.055],[.18,.2],[.53,.15],[.65,.02]],ink,4)
      m.beam([-.14,.42,.12],[-.37,.65,.12],.043,.018,ink,4)
      m.beam([.13,.41,.12],[.37,.51,.12],.043,.018,ink,4)
      m.beam([0,.22,.11],[0,-.51,.11],.017,.018,ink,4)
      break
    case 'pan':
      m.profile(0,.02,0,[[0,.4],[.32,.45],[.44,.37]],wood,8)
      m.profile(0,.45,0,[[0,.21],[.13,.41],[.2,.43]],tar,10)
      m.profile(0,.646,0,[[0,.34],[.012,.35]],gold,10)
      m.beam([Math.sin(pose)*.23,.65,.1],[.47,1.01,.21],.026,.025,wood)
      break
    case 'jars':
      for(let i=0;i<3;i++)m.profile((i-1)*.31,.01,i%2*.23,[[0,.09],[.12,.17],[.29,.16],[.35,.082]],red,8)
      break
    case 'market':
      m.box(0,.4,0,1.33,.17,.66,wood)
      for(const x of [-.59,.59]) {
        m.box(x,0,-.25,.055,1.48,.055,wood)
        m.box(x,0,.25,.055,1.23,.055,wood)
      }
      m.quad([-.72,1.47,-.31],[.72,1.47,-.31],[.72,1.24,.38],[-.72,1.24,.38],'#ffead0')
      for(let i=0;i<5;i++)m.profile((i-2)*.22,.56,.09,[[0,.08],[.12,.11],[.15,.046]],i%2?jade:gold,6)
      break
    case 'parade':
      m.box(0,.27,0,1.62,.19,.77,wood)
      for(const x of [-.65,.65])for(const z of [-.4,.4])m.profile(x,.06,z,[[0,.15],[.38,.15]],ink,7)
      m.profile(0,.48,0,[[0,.33],[.15,.31],[.59,.26],[.83,.03]],gold,7)
      break
    case 'pond':
      m.profile(0,.025,0,[[0,.9],[.055,.92]],'#609e9e',14)
      break
    case 'stage':
      m.box(0,0,0,2.56,.31,1.45,wood)
      m.box(0,.31,-.64,2.56,.06,.16,gold)
      break
    case 'altar':
      m.box(0,.07,0,1.62,.22,.64,wood)
      for(let i=0;i<3;i++)m.profile((i-1)*.46,.29,-.08,[[0,.125],[.13,.25],[.17,.217]],gold,8)
      break
  }
}
export function createCultureWorld(scene, field, height) {
  const batches = new Map(), viewObject = new THREE.Object3D()
  const white = new THREE.Color(), neutral=new THREE.Color('#ffffff'), selectedColor=new THREE.Color('#f4cc77')
  const material = new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide })
  let lastKey='', visibleIds=[], count=0
  function paint(options, key) {
    if (key===lastKey) return
    lastKey=key
    const buckets=new Map()
    visibleIds=[]
    count=0
    const ids=new Set()
    for(const item of field.collect(options)){
      if(item.temple) continue
      const id=item.kind+'-'+item.pose
      if(!buckets.has(id))buckets.set(id,[])
      buckets.get(id).push(item)
      if(!item.id.startsWith('villagers'))ids.add(item.id)
      count++
    }
    visibleIds=[...ids]
    for(const [id,batch] of batches) if(!buckets.has(id))batch.visible=false
    for(const [id,items] of buckets){
      let batch=batches.get(id)
      if(!batch){
        const m=new Clay()
        objectShape(m,items[0].kind,items[0].pose)
        batch=new THREE.InstancedMesh(m.geometry(),material,224)
        batch.name='Culture · '+id
        batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        batch.frustumCulled=false
        batches.set(id,batch)
        scene.add(batch)
      }
      batch.count=Math.min(items.length,224)
      batch.visible=Boolean(batch.count)
      for(let i=0;i<batch.count;i++){
        const item=items[i]
        const ground=item.water?.08:height(item.x,item.z)
        viewObject.position.set(item.x,ground+.09+item.lift,item.z)
        viewObject.rotation.y=item.yaw
        viewObject.scale.setScalar(item.size)
        viewObject.updateMatrix()
        batch.setMatrixAt(i,viewObject.matrix)
        white.set(people.has(item.kind)||item.kind==='market'||item.kind==='raceboat'?item.color:'#ffffff')
        if(people.has(item.kind))white.lerp(neutral,.31)
        if(item.selected)white.lerp(selectedColor,.45)
        batch.setColorAt(i,white)
      }
      batch.instanceMatrix.needsUpdate=true
      batch.instanceColor.needsUpdate=true
    }
  }
  function dispose() {
    for(const batch of batches.values()){
      scene.remove(batch)
      batch.dispose()
      batch.geometry.dispose()
    }
    material.dispose()
  }
  return {paint, dispose, stats:()=>({visibleIds,count}), clear:()=>paint({level:0},'hidden')}
}
