import { festivalModel } from './festival-models.js'
import { maliModel } from './mali.js'
import { festivalHeight } from './festival-stage.js'
import { festivalGlow } from './festival-glow.js'
import { makePennant, pigments, designKey } from './festival-rewards.js'
import * as THREE from './vendor/three.module.min.js'
import { Clay } from './thai-models.js'
import { residentKinds } from './culture-scenes.js'
import { buildProvincialLandmark, buildProvincialProp, buildProvincialDetail } from './provincial-models.js'

const gold='#edc66f', ivory='#ecdcac', wood='#9b693f', ink='#4f3840'
const tar='#616268', jade='#52947e', red='#ad4a36', skin='#bd8760'
const people=residentKinds

function person(m, kind, pose, award, shirt='#f9f2d7') {
  const gesture=pose===1?.24:pose===2?-.24:0
  m.profile(0,.61,0,[[0,.15],[.08,.24],[.56,.28],[.76,.22]],shirt,7)
  m.profile(0,.7,0,[[0,.26],[.056,.256]],gold,8)
  m.profile(0,1.35,.035,[[0,.115],[.09,.178],[.26,.174],[.3,.07]],skin,8)
  m.profile(0,1.57,0,[[0,.182],[.14,.17],[.18,.045]],kind==='elder'?'#d3c7ad':'#493736',7)
  for(const side of [-1,1]){
    const stride=gesture*side
    m.beam([side*.11,.69,0],[side*.13,.09,stride],.08,.065,kind==='formal'?'#a28775':ink)
    m.box(side*.13,.025,.055+stride,.145,.095,.22,'#593d32')
    const dance=kind==='nora-dancer'||kind==='mask'
    const elbow=[side*(dance?.43:.32),dance?1.12+gesture*side*.48:1.05,.04+stride*.35]
    m.beam([side*.2,1.25,0],elbow,.104,.078,shirt)
    m.beam(elbow,[side*(dance?.59:.33),dance?1.22+side*gesture:.86,.16+stride],.07,.055,skin)
    m.box(side*.075,1.506,.188,.035,.039,.027,'#30202a')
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
    const [hat,eyes,mouth]=pigments(award)??['#debf80','#e5bb5e','#ce6542']
    m.box(0,1.43,.17,.43,.28,.14,eyes)
    m.box(0,1.24,.16,.35,.21,.15,mouth)
    m.beam([0,1.5,.25],[0,1.29,.5],.069,.02,red)
    m.profile(0,1.66,.01,[[0,.25],[.21,.32],[.46,.31],[.51,.22]],hat,9)
    m.profile(0,1.7,.01,[[0,.277],[.057,.296]],gold,9)
    for(const side of [-1,1]) {
      m.box(side*.108,1.52,.244,.09,.065,.02,ink)
      m.box(side*.09,1.32,.244,.08,.043,.02,ivory)
      for(let n=0;n<4;n++){
        const x=side*(.21+n*.058),y=1.35-n*.04
        m.quad([x,y,.08],[x+side*.06,y,.08],[x+side*(.13+n*.018),.46+gesture,.08+.08*n],
          [x+side*.063,.39+gesture,.08+.08*n],[hat,eyes,mouth,gold][n])
      }
    }
    if(award?.gold)for(let i=-1;i<=1;i++)
      m.profile(i*.18,2.04,.16,[[0,.11],[i?.24:.41,.015]],'#ffcd50',6)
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

function racingBuffalo(m,pose,shirt){
  const step=pose===1?.21:pose===2?-.21:0
  const hide=shirt==='#de5343'?'#594948':'#464b58'
  const hoof='#302734'
  const bob=Math.abs(step)*.21
  m.beam([0,.59+bob,-.36],[0,.63+bob,.31],.335,.323,hide,10)
  m.profile(0,.31+bob,-.35,[[0,.11],[.18,.31],[.44,.33],[.58,.14]],hide,8)
  m.beam([0,.66+bob,.22],[0,.72+bob,.56],.26,.174,hide,8)
  m.profile(0,.5+bob,.59,[[0,.11],[.11,.19],[.28,.176],[.4,.091]],hide,8)
  m.beam([0,.66+bob,.59],[0,.55+bob,.782],.16,.139,hide,8)
  m.profile(0,.45+bob,.8,[[0,.081],[.052,.143],[.14,.13],[.17,.064]],'#796365',8)
  m.beam([0,.63,-.6],[.125,.35,-.82],.036,.017,hide)
  m.beam([.125,.35,-.82],[.18,.25,-.84+step*.22],.023,.046,hoof)
  for(const side of [-1,1]){
    for(const leg of [-1,1]){
      const z=leg*.29, dx=side*.21, stride=step*leg*side
      const joint=[dx,.26+Math.max(0,stride*.37),z+stride*.5+leg*.076]
      const foot=[dx,.099+Math.max(0,stride*.38),z+stride]
      m.beam([dx,.57+bob,z],joint,.125,.073,hide,7)
      m.beam(joint,foot,.071,.052,hide,6)
      m.box(dx,foot[1]-.075,foot[2]+.024,.14,.09,.174,hoof)
    }
    m.beam([side*.117,.78+bob,.53],[side*.404,.865+bob,.49],.071,.045,'#d3bda1')
    m.beam([side*.404,.865+bob,.49],[side*.522,1.023+bob,.365],.05,.008,ivory)
    m.beam([side*.108,.735+bob,.53],[side*.294,.687+bob,.47],.071,.029,hide)
    m.box(side*.143,.71+bob,.692,.036,.043,.04,hoof)
    m.box(side*.057,.548+bob,.919,.036,.026,.012,hoof)
    // Saddlecloth, bent knees and the rider's forward grip.
    m.box(side*.318,.698+bob,-.038,.047,.216,.493,shirt)
    m.box(side*.334,.665+bob,-.038,.041,.039,.494,gold)
    m.beam([side*.137,.986+bob,-.08],[side*.347,.849+bob,.072],.078,.056,ink)
    m.beam([side*.347,.849+bob,.072],[side*.385,.637+bob,-.03],.057,.046,skin)
    m.beam([side*.128,1.206+bob,.05],[side*.215,1.03+bob,.275],.056,.041,skin)
    m.beam([side*.215,1.03+bob,.275],[side*.14,.793+bob,.634],.012,.012,'#daa957')
  }
  m.beam([0,.927+bob,-.1],[0,1.23+bob,.08],.13,.166,shirt,8)
  m.profile(0,1.242+bob,.142,[[0,.067],[.079,.109],[.205,.097]],skin,8)
  m.profile(0,1.385+bob,.132,[[0,.119],[.078,.105],[.12,.043]],hoof,8)
  m.profile(0,1.356+bob,.132,[[0,.12],[.053,.127]],shirt,8)
  m.tri([0,1.399+bob,.01],[0,1.346+bob,.01],[0,1.437+bob+step*.25,-.235],shirt)
}
function objectShape(m,kind,pose,award,shirt){
  if(kind==='mali')return maliModel(m,pose)
  if(festivalModel(m,kind,pose))return
  if(kind.startsWith('landmark:')){
    const [,style,provinceId]=kind.split(':')
    return buildProvincialLandmark(m,style,provinceId)
  }
  if(kind.startsWith('detail:'))return buildProvincialDetail(m,kind.slice(7))
  if(kind==='light-boat'||kind==='kolae'){
    boat(m,'raceboat',pose)
    const dyes=pigments(award)
    if(kind==='kolae'&&dyes){
      for(const side of [-1,1])for(const [index,color] of dyes.entries()){
        const z=(index-1)*.44,x=side*.187
        m.box(x,.067,z,.034,.155,.432,color)
        m.box(x,.21,z,.053,.024,.44,ivory)
        for(const i of [-1,1]){
          m.beam([x*1.12,.115,z+i*.16],[x*1.12,.188,z],.015,.019,gold,5)
        }
      }
      return
    }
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
    return buildProvincialProp(m,kind,pose,pigments(award))
  if(people.has(kind))return person(m,kind,pose,award,shirt)
  if(['royal','escort','raceboat','fishing'].includes(kind))return boat(m,kind,pose)
  switch(kind){
    case 'festival-standard':
      m.profile(0,0,0,[[0,.27],[.1,.28],[.24,.14]],wood,8)
      m.box(0,.12,0,.068,2.95,.068,wood)
      m.profile(0,3,0,[[0,.09],[.15,.16],[.42,0]],gold,8)
      m.box(0,2.86,0,1.36,.07,.09,gold)
      break
    case 'race-pennant':
      m.quad([0,2.54,0],[1,2.45,.12],[1,1.82,.14],[0,1.98,0],'#ffffff')
      m.tri([1,1.82,.14],[1,2.45,.12],[1.61,2.52,-.1],'#ffffff')
      m.tri([1,1.82,.14],[1.62,1.74,-.12],[1.28,2.1,0],'#ffffff')
      break
    case 'festival-spark':
      for(const a of [0,Math.PI/2]){
        const x=Math.cos(a)*.21,z=Math.sin(a)*.21
        m.quad([0,.42,0],[x,.12,z],[0,-.23,0],[-x,.12,-z],'#fff5a7')
      }
      break
    case 'sky-lantern':
      m.profile(0,0,0,[[0,.22],[.19,.33],[.8,.32],[.94,.23]],'#ffffff',9)
      m.profile(0,.05,0,[[0,.26],[.11,.3]],'#fffbd4',9)
      break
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
      racingBuffalo(m,pose,shirt??'#af4937')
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
  const luminous=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})
  const halo=festivalGlow(scene)
  const banners=new Map()
  function banner(item,floor){
    let cloth=banners.get(item.id)
    const design=String(item.award.gold)+'-'+(item.award.colors??[]).join('')
    if(!cloth){
      cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.12,1.49),new THREE.MeshBasicMaterial({
        side:THREE.DoubleSide,alphaTest:.2,polygonOffset:true,polygonOffsetFactor:-1,
      }))
      cloth.name='Pennant · '+item.id
      banners.set(item.id,cloth)
      scene.add(cloth)
    }
    if(cloth.userData.design!==design){
      cloth.material.map?.dispose()
      const texture=new THREE.CanvasTexture(makePennant(item))
      texture.colorSpace=THREE.SRGBColorSpace
      cloth.material.map=texture
      cloth.material.needsUpdate=true
      cloth.userData.design=design
    }
    cloth.visible=true
    cloth.position.set(item.x,(floor??height(item.x,item.z)+.09)+item.lift,item.z+.07)
    cloth.rotation.y=item.yaw
  }
  let lastKey='', visibleIds=[], count=0
  function paint(options, key) {
    if (key===lastKey) return
    lastKey=key
    const venue=options.fieldProgress?.venue
    const floor=venue&&venue.id===options.visitId?festivalHeight(venue,height):null
    const buckets=new Map()
    visibleIds=[]
    count=0
    const ids=new Set(),patterns=new Set()
    for(const cloth of banners.values())cloth.visible=false
    const instances=field.collect(options)
    halo.paint(instances,venue?.night?floor:null)
    for(const item of instances){
      if(item.temple) continue
      if(item.kind==='souvenir-cloth'){
        if(typeof document!=='undefined')banner(item,floor)
        continue
      }
      const variant=designKey(item)
      if(variant)patterns.add(variant)
      const shirt=item.rider??(floor!=null&&people.has(item.kind)?item.color:null)
      const id=item.kind+'-'+item.pose+variant+(shirt??'')
      if(shirt)item.shirt=shirt
      if(!buckets.has(id))buckets.set(id,[])
      buckets.get(id).push(item)
      if(!item.id.startsWith('villagers'))ids.add(item.id)
      count++
    }
    visibleIds=[...ids]
    for(const [id,batch] of batches) if(!buckets.has(id)){
      batch.visible=false
      // Keep animation poses cached, release superseded paint combinations.
      if(batch.userData.pattern&&!patterns.has(batch.userData.pattern)){
        scene.remove(batch)
        batch.dispose()
        batch.geometry.dispose()
        batches.delete(id)
      }
    }
    for(const [id,items] of buckets){
      let batch=batches.get(id)
      if(!batch){
        const m=new Clay()
        objectShape(m,items[0].kind,items[0].pose,items[0].award,items[0].shirt)
        const glow=['festival-spark','sky-lantern','wick-light','race-pennant','paper-light','water-glint','star','lamp-reflection','firefly'].includes(items[0].kind)
        batch=new THREE.InstancedMesh(m.geometry(),glow?luminous:material,items[0].shirt?32:224)
        batch.userData.pattern=designKey(items[0])
        batch.name='Culture · '+id
        batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        batch.frustumCulled=false
        batches.set(id,batch)
        scene.add(batch)
      }
      batch.castShadow=floor!=null&&!items[0].ground&&batch.material===material
      batch.receiveShadow=Boolean(items[0].ground)
      batch.count=Math.min(items.length,batch.instanceMatrix.count)
      batch.visible=Boolean(batch.count)
      for(let i=0;i<batch.count;i++){
        const item=items[i]
        const ground=floor??((item.water ? .08 : height(item.x,item.z))+.09)
        viewObject.position.set(item.x,ground+item.lift,item.z)
        viewObject.rotation.y=item.yaw
        viewObject.scale.setScalar(item.size)
        viewObject.updateMatrix()
        batch.setMatrixAt(i,viewObject.matrix)
        white.set(people.has(item.kind)||item.kind==='market'||item.kind==='raceboat'||item.kind==='race-pennant'||item.kind==='sky-lantern'||item.kind==='paper-light'?item.color:'#ffffff')
        if(people.has(item.kind))white.lerp(neutral,.31)
        if(item.selected&&!item.award?.colors)white.lerp(selectedColor,item.award?.gold ? .77 : .28)
        if(item.shirt||item.kind==='mask'&&item.award)white.copy(neutral)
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
    for(const banner of banners.values()){
      scene.remove(banner)
      banner.geometry.dispose()
      banner.material.map?.dispose()
      banner.material.dispose()
    }
    luminous.dispose()
    halo.dispose()
    material.dispose()
  }
  return {paint, dispose, stats:()=>({visibleIds,count}), clear:()=>paint({level:0},'hidden')}
}
