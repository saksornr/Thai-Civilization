import { stageFestival } from './festival-stage.js'
import { addCelebration } from './festival-rewards.js'
import { provincialPieces } from './provincial-pieces.js'

const longitude = 96.5926
const tau = 2 * Math.PI
const toWorld = ([lon, lat]) => [(lon - 100) * longitude, (15 - lat) * 100]
export const cultureGeo = (x, z) => [100 + x / longitude, 15 - z / 100]
export function cultureAnchor(place) {
  const [x,z]=toWorld(place.coordinates)
  if(place.id==='wat-saket') return [x+5.7,z-8.8]
  if(place.id==='bangkok-songkran') return [x+8.1,z-5.9]
  // The city-scale Wat Arun model covers part of the mapped channel. Stage the
  // moving fleet upstream on the same river, with the pin at the temple reach.
  if(place.activity==='barges') return toWorld([100.495,13.865])
  if(place.id==='wat-yai-chai-mongkhon') return [x+6.8,z+2.3]
  if(place.stageOffset) return [x+place.stageOffset[0],z+place.stageOffset[1]]
  return [x,z]
}

export const clothing = {
  Central: ['#b13e43','#e8b757','#6d3971','#3e7887','#ece0bb','#5c8b4b'],
  North: ['#853c3e','#dbc08a','#4d566f','#867e54','#b77d70','#e6e0cf'],
  Northeast: ['#83385d','#923f41','#435875','#daa956','#754368','#e2c296'],
  South: ['#3b7775','#507d65','#e0a646','#a75464','#675a83','#ece0bd'],
  East: ['#4d687c','#a44b4a','#728b52','#dfa450','#69638b','#e6d0ad'],
  West: ['#923e42','#48587c','#d8ad5b','#627e65','#c88679','#eee0b8'],
}
const natural = {
  fishing: '#617b87', krathong: '#517c46', lantern: '#fcab48',
  candle: '#f2c561', splash: '#a6d6e2', smoke: '#ebe0cd', rocket: '#e7a83a',
  naga: '#399477', fossil: '#efdfb4', deck: '#a47751', net: '#bdbb8c',
  buffalo: '#57616b', flag: '#b54545', track: '#9f744d', screen: '#ecca83',
  puppet: '#583b35', pan: '#6b543e', jars: '#a45f36', market: '#b74b44',
  parade: '#a87b52', pond: '#528d89', stage: '#946344', altar: '#ba9770',
}
const folkStyles={Central:'formal',North:'lanna-cloth',Northeast:'isan-cloth',South:'coastal-sarong',East:'coastal-hat',West:'woven-cloth'}
export const residentKinds=new Set(['person','mask','nora-dancer','researcher','elder',...Object.values(folkStyles)])

const pathData = {
  fishing: [[98.5043,8.3332],[98.5052,8.3340],[98.5056,8.3350],[98.50545,8.3364],[98.5054,8.3370]],
  market: [[102.1147,12.6079],[102.1149,12.6094],[102.11462,12.6104],[102.1144,12.6112],[102.1139,12.6124]],
}
function makePath(points,center,extent=Infinity) {
  if (!points || points.length < 2) return null
  let length=0, nearest=Infinity, near=0
  const segments = []
  const world = points.map(toWorld)
  for (let i=1;i<world.length;i++) {
    const [x,z]=world[i-1], dx=world[i][0]-x, dz=world[i][1]-z
    const size=Math.hypot(dx,dz)
    if(!size)continue
    if(center){
      const offset=((center[0]-x)*dx+(center[1]-z)*dz)/(size*size)
      const mid=Math.max(0,Math.min(1,offset))
      const gap=Math.hypot(center[0]-x-dx*mid,center[1]-z-dz*mid)
      if(gap<nearest){nearest=gap;near=length+mid*size}
    }
    segments.push({x,z,dx,dz,from:length,to:length+=size,yaw:Math.atan2(dx,dz)})
  }
  if (!length) return null
  const start=Math.max(0,near-extent), end=Math.min(length,near+extent)
  function sample(position,lane=0) {
    const at=start+Math.max(0,Math.min(1,position))*(end-start)
    const s=segments.find(s=>s.to>=at)??segments.at(-1), f=(at-s.from)/(s.to-s.from)
    const width=Math.hypot(s.dx,s.dz)
    return [s.x+s.dx*f+(s.dz/width)*lane,s.z+s.dz*f-(s.dx/width)*lane,s.yaw]
  }
  return {nearest,sample}
}
function localPath(rivers,name,center,extent) {
  const detailed=rivers.filter(r=>r.cultureReach===name)
  const options=detailed.length?detailed:rivers.filter(r=>r.name===name)
  let best=null
  for(const {points} of options){
    const ordered=points[0][1]<points.at(-1)[1]?[...points].reverse():points
    const path=makePath(ordered,center,extent)
    if(path&&(!best||path.nearest<best.nearest))best=path
  }
  return best
}

function random(i,salt) {
  const n=Math.sin((i+1)*127.1+salt*311.7)*43758.5453
  return n-Math.floor(n)
}
const frac = value => value-Math.floor(value)

const sceneBounds = {
  songkran:[3.8,2.7], barges:[3.2,3], lanterns:[3.2,2.7], candles:[3.1,2.8],
  rockets:[5.0,3.0], masks:[4.1,2.7], naga:[2.6,2.5], fossils:[3,2.5],
  race:[2.1,1.8], fishing:[2.1,1.7], nora:[3.3,2.5], buffalo:[4.8,2.8],
  market:[3.0,2.5], puppets:[2.8,2.5], sugar:[2.4,2.4], village:[3.8,2.7],
  'provincial-event':[2.5,1.28],
}

export function createCultureField(places, provinces, rivers) {
  const region = new Map(provinces.map(p=>[p.id,p.region]))
  const scenes=places.filter(p=>p.activity||p.direction).map((p,i)=>{
    const at=cultureAnchor(p)
    const routes={
      barges:()=>localPath(rivers,'Chao Phraya',at,4.9),
      lanterns:()=>localPath(rivers,'Ping',at,3.1),
      race:()=>makePath(rivers.find(r=>r.name==='Lang Suan')?.points,at,2.7),
    }
    return {...p, at, index:i+1, region:region.get(p.provinceId),
      path:(routes[p.activity]?.()??makePath(pathData[p.activity]))?.sample}
  })
  const towns=provinces.map((p,i)=>({
    id:'villagers-'+p.id,index:i+25,region:p.region,activity:'village',
    at:toWorld(p.capital??p.center).map((v,k)=>v+(k?3.7:5.3)),
  }))
  function collect({center,level,visible,coarse=false,visitId,moving=false,time=0,fieldProgress}) {
    const result=[]
    if(!level) return result
    if(visitId&&fieldProgress?.venue?.id===visitId){
      const focus=scenes.find(s=>s.id===visitId)
      if(focus)return stageFestival(focus,fieldProgress,time,coarse,residentKinds,
        clothing[focus.region]??clothing.Central,folkStyles[focus.region]??'person')
    }
    const [cx,cz]=toWorld(center)
    const visibleSites = list => list.flatMap(site=>{
      const [x,z]=site.at, d=(x-cx)**2+(z-cz)**2
      return d < 230**2 && visible(x,z,site.activity==='temple'?9:5) ? [{site,d}] : []
    }).sort((a,b)=>a.site.id===visitId?-1:b.site.id===visitId?1:a.d-b.d)
    const sites=visibleSites(scenes)
    for(const {site} of sites.filter(({site})=>site.activity==='temple').slice(0,coarse?3:6))
      result.push({id:site.id,kind:site.id,x:site.at[0],z:site.at[1],size:1,yaw:0,color:'#dab167',temple:true})
    const landmarks=sites.filter(({site})=>site.activity==='provincial-landmark'||
      site.provincialKind==='landmark'&&site.activity==='market').slice(0,coarse?3:6)
    for(const {site} of landmarks) {
      result.push({id:site.id,kind:'landmark:'+site.provincialStyle+':'+site.provinceId,x:site.at[0]+(site.activity==='market'?-4.5:0),z:site.at[1],
        size:1.25,yaw:0,pose:0,lift:0,color:'#dab167',landmark:true})
    }
    const active=sites.filter(({site})=>site.activity&&site.activity!=='temple'&&
      site.activity!=='provincial-landmark').slice(0,coarse?2:3)
    for(const {site} of active) populate(site,result,level,time,coarse,moving)
    if(level===2){
      // Keep the foreground details visible at the selected stop even when nearby scenes are culled.
      for(const {site} of sites.filter(({site})=>site.direction).slice(0,coarse?3:5)){
        const award=fieldProgress?.awards?.get(site.id)
        const activity=fieldProgress?.id===site.id?fieldProgress:award?{pieces:award.keys,lit:award.lit}:null
        if(award)addCelebration(result,site,award,time,coarse)
        const details=provincialPieces(site)
        const screen=activity?.puppet===undefined?undefined:details.find(piece=>piece.key==='screen')
        for(const piece of details){
          if(activity?.removed?.includes(piece.key))continue
          const placed=activity?.pieces.includes(piece.key)||
            award?.craft==='kolae-paint'&&piece.key==='kolae'||award?.craft==='weave'&&piece.key==='cloth'
          const repeating=activity?.pulse===piece.key
          const selected=placed||repeating
          const scale = selected ? 1.13 : activity?.mode === 'build' ? .82 : 1
          const yaw = repeating ? (activity.hits % 2 ? .17 : -.17) : selected ? .14 : 0
          if(piece.key==='boat'&&activity?.boat!=null){
            const [x,z,heading]=site.path?.(.06+.88*activity.boat,.35) ??
              [site.at[0]+(activity.boat-.5)*4.5,site.at[1]+.58,Math.PI/2]
            result.push({id:site.id,kind:piece.kind,x,z,yaw:heading,size:1.64,
              pose:activity.rowing?Math.floor(activity.boat*24)%3:0,lift:.11,
              color:'#19766b',water:true,detail:true,selected:true,playerBoat:true})
            if(activity.rowing)
              result.push({id:site.id,kind:'splash',x:x-.9*Math.sin(heading),z:z-.9*Math.cos(heading),
                size:.48,yaw:heading,pose:0,lift:.052,color:natural.splash,water:true})
            continue
          }
          if(piece.key==='puppet'&&screen){
            result.push({id:site.id,kind:piece.kind,x:site.at[0]+screen.x+(activity.puppet-50)*.022,
              z:site.at[1]+screen.z+.16,size:1,yaw:0,pose:0,lift:1.06,
              color:natural.puppet,detail:true,selected:false})
            continue
          }
          if(activity?.float?.key===piece.key){
            const {amount}=activity.float
            const x=site.at[0]-1.8+amount*4.25
            const z=site.at[1]+.53-Math.sin(amount*1.5)*.42
            result.push({id:site.id,kind:piece.kind,x,z,size:1.3,yaw:0,pose:0,lift:.07,
              color:natural[piece.kind]??'#b57949',water:true,detail:true,selected:true})
            if(piece.key==='coconut')
              result.push({id:site.id,kind:'candle',x,z,size:.67,yaw:0,pose:0,lift:.39,color:natural.candle,water:true})
            continue
          }
          if(activity?.lit?.includes(piece.key))
            result.push({id:site.id,kind:'wick-light',x:site.at[0]+piece.x+(piece.key==='lantern'?.55:0),
              z:site.at[1]+piece.z+.10,size:piece.key==='lantern'?1.24:.67,yaw:0,pose:0,
              lift:piece.key==='lantern'?2.05:.61,color:'#ffd989'})
          result.push({id:site.id,kind:piece.kind,x:site.at[0]+piece.x,z:site.at[1]+piece.z,
            size:piece.size*scale,yaw,pose:0,lift:selected?.28:0,
            color:natural[piece.kind]??'#cf9d66',detail:true,selected,award:placed?award:null})
        }
      }
    }
    if(level===2) {
      for(const {site} of visibleSites(towns).slice(0,(coarse?3:6)-active.length))
        populate(site,result,level,time,coarse,moving)
    }
    return result
  }
  return { collect }
}

const fairProps = {
  'flag-parade':'flag', 'star-parade':'star', 'lantern-parade':'lantern',
  'candle-float':'candle-tower', 'candle-walk':'candle', 'cloth-procession':'cloth',
  'offering-tower':'salak-tower', 'flower-alms':'lotus', 'flower-fair':'lotus',
  'shrine-offerings':'offering', 'rice-offerings':'offering', 'fruit-feast':'offering',
  'heritage-fair':'flag', 'food-fair':'market', 'straw-birds':'bird',
  'bird-fair':'dove-cage', 'basketry':'basket', 'weaving':'loom', 'drums':'drum',
  'elephant-fair':'elephant-fair',
}
const waterEvents = new Set(['lotus-boat','longboats','kolae-race','river-lights','river-offering',
  'candle-boats','floating-market'])

function provincialEvent(site, add, actor, t, colors) {
  const style=site.provincialStyle
  if(site.provinceId==='34'){
    for(let n=0;n<2;n++){
      const x=(n-1)*2.2+Math.sin(t*.55+n)*.32
      add('parade',x,-.12,1.23,{color:'#d2a23c'})
      for(const offset of [-.44,0,.43])add('candle-tower',x+offset,-.05,offset===0?1.33:.77,{lift:.68})
    }
    return
  }
  if(site.provinceId==='63'){
    add('pond',0,0,2.7)
    for(let n=0;n<9;n++){
      const step=frac(n/9+t/20)
      add('detail:coconut',-2.35+step*4.7,Math.sin(step*2.1)*.48,.65)
      add('candle',-2.35+step*4.7,Math.sin(step*2.1)*.48,.46,{lift:.28})
    }
    return
  }
  if(site.provinceId==='43'){
    add('pond',0,0,2.65)
    add('naga',1.86,-1.37,1.12)
    for(let n=0;n<4;n++){
      const cycle=frac(t/6+n*.25)
      add('candle',-1.57+n*.7,.13+.22*n,.53,{lift:.14+cycle*1.23})
    }
    return
  }
  if(site.provinceId==='47'||site.provinceId==='60'){
    const x=Math.sin(t*.8)*.68
    add('parade',x,0,1.6,{color:'#be5241'})
    add(site.provinceId==='47'?'star':'detail:dragon',x,0,1.5,{lift:.55})
    for(const sign of [-1,1])add('lantern',sign*2.1,-.41,.8)
    return
  }
  if(site.provinceId==='58'){
    add('parade',0,.08,1.2)
    for(const sign of [-1,1])add('detail:parasol',sign*1.27+.24*Math.sin(t),.48,1.27,{lift:.4})
    return
  }
  if(site.provinceId==='80'){
    add('detail:white-chedi',0,-.2,1.65)
    add('cloth',-.82,.68,1.19)
    add('cloth',.85,.68,1.19)
    return
  }
  if(site.provinceId==='76'){
    add('stage',0,.12,1.33)
    for(const side of [-1,1]){
      add('lantern',side*1.9,-.57,.94)
      const phase=frac(t/4+.24*side)
      add('detail:fireworks',side*.82,-1.02,.63+phase*.84,{lift:1.15+phase*.87})
    }
    return
  }
  if(style==='solar-alignment'){
    add('sun-gate',0,-.3,1.36)
    add('sunrise',0,-.65,.82,{lift:.49+Math.sin(t*.67)*.27})
    for(const x of [-1.65,1.65])add('flag',x,.22,.72)
    return
  }
  if(style==='songkran'){
    add('altar',-.98,-.28)
    add('elder',-.95,.56,.97,{color:colors[4]})
    actor(1,-.4,.56,'formal','gather',1)
    for(const x of [-.47,.89])add('splash',x,1,.57,{lift:.37+Math.abs(Math.sin(t*3+x))*.31})
    return
  }
  if(style==='candles'){
    add('pond',0,0,1.8)
    for(let n=0;n<8;n++){
      const a=tau*n/8
      add(n%2?'krathong':'candle',Math.cos(a)*1.63,Math.sin(a)*1.58,.58)
    }
    return
  }
  if(waterEvents.has(style)){
    add('pond',0,0,2.45)
    const race=style==='longboats'||style==='kolae-race'
    for(let n=0;n<(race?2:3);n++){
      const x=(n-1)*(race?1.21:1.12), drift=Math.sin(t*1.06+n*.47)*.43
      const kind=race?(style==='kolae-race'?'kolae':'raceboat'):
        style==='floating-market'?'fishing':style==='river-lights'||style==='candle-boats'?'light-boat':'royal'
      add(kind,x,drift,.94,{lift:.13,pose:Math.floor(t*6)%3,yaw:.22+n*.14,color:colors[n]})
      if(style==='lotus-boat')add('lotus',x+.41,drift+.29,.46,{lift:.17})
    }
    return
  }
  if(style==='food-fair'||style==='heritage-fair')add('stage',0,-.63,1.23)
  const prop=fairProps[style]
  if(!prop)return
  const movingParade=['flag-parade','star-parade','cloth-procession','lantern-parade'].includes(style)
  for(let n=0;n<3;n++){
    const x=(n-1)*1.46+(movingParade?Math.sin(t+n)*.3:0)
    add(prop,x,-.11+(n%2)*.48,style==='elephant-fair'?1.17:.98,{
      color:colors[n], pose:Math.floor(t*4+n)%3,
      yaw:movingParade?Math.sin(t+n)*.15:0,
    })
    if(movingParade||style==='drums'||style==='weaving')actor(n,x,.92,'formal','gather',.86)
  }
}

function populate(site,out,level,t,coarse,moving) {
  const [x,z]=site.at
  const activity=site.activity
  const colors=clothing[site.region]??clothing.Central
  const [wide,deep]=sceneBounds[activity]
  const mascot=activity==='masks'?'mask':activity==='nora'?'nora-dancer':'person'
  function add(kind,dx,dz,size=1,options={}) {
    out.push({ id:site.id,kind,x:x+dx,z:z+dz,size,yaw:options.yaw??0,originX:x,originZ:z,
      color:options.color??natural[kind]??colors[0],lift:options.lift??0,
      pose:options.pose??0,water:options.water??false })
  }
  function actor(i,dx,dz,kind='person',mode='walk',size=.78) {
    const color=colors[i%colors.length]
    const phase=t*1.4+i*.27
    const wave=Math.sin(phase*6)
    const stride=mode==='walk'?Math.sin(phase*.9)*.54:Math.sin(phase*2)*.13
    add(kind,dx+stride,dz+Math.cos(phase)*.12,size,{
      color, yaw:phase%tau, pose:wave > .33?1:wave<-.33?2:0,
      lift:mode==='dance'?Math.abs(wave)*.18:0,
    })
  }
  function onWater(kind,position,size,options={},lane=0) {
    if(!site.path) return
    const [bx,bz,yaw]=site.path(position,lane)
    add(kind,bx-x,bz-z,size,{...options,yaw,water:activity==='fishing'})
    out.at(-1).river=true
  }
  switch(activity) {
    case 'provincial-event':
      provincialEvent(site,add,actor,t,colors)
      break
    case 'songkran':
      add('altar',-1.8,-.9,1.3)
      add('elder',-1.4,-.57,.89,{color:colors[4],yaw:.2})
      add('formal',-.83,-.42,.93,{color:colors[2],yaw:-Math.PI/2,pose:Math.floor(t*3)%3})
      add('splash',-1.19,-.34,.48,{lift:.64+Math.abs(Math.sin(t*2))*.21})
      for(let i=0;i<3;i++){
        actor(i,-1.75+i*.92,-.03,'formal','gather',.95)
        add('splash',-1.8+i*1.12,1.2,.62+Math.abs(Math.sin(t*3+i))*.34,{lift:.35+Math.abs(Math.sin(t*3+i))*.65})
      }
      break
    case 'barges':
      for(let i=0;i<5;i++) {
        const p=.10+i*.17+.115*frac(t/13)
        onWater(i===2?'royal':'escort',p,i===2?1.42:1,{pose:Math.floor(t*5)%3,lift:.11,color:i===2?'#c69848':'#a44d3e'},(i%2-.5)*.78)
      }
      break
    case 'lanterns':
      for(let i=0;i<7;i++) add('lantern',-2.6+(i%4)*1.5,(i<4?-1.25:1.15),.76,{lift:.12*Math.sin(t*2+i)})
      for(let i=0;i<8;i++) onWater('krathong',frac(i/8+t/22),.43,{},(i%3-1)*.28)
      break
    case 'candles':
      add('pond',0,0,2.2)
      for(let i=0;i<8;i++) {
        const angle=i*tau/8
        add(i%3?'candle':'krathong',Math.sin(angle)*1.45,Math.cos(angle)*1.11,.56,{lift:.08+.1*Math.abs(Math.sin(t*2+i))})
      }
      break
    case 'rockets': {
      const launch=frac(t/8)
      add('parade',-.8,.16,1.15,{yaw:Math.PI/2})
      add('rocket',1.5,-1.1,.9,{ lift:launch<.31?launch*22:0 })
      for(let i=0;i<3;i++) if(launch<.42) add('smoke',1.5+i*.25,-1.1,.6+i*.3,{lift:Math.max(.3,launch*14-i*.9)})
      break
    }
    case 'masks':
      for(let i=0;i<5;i++) actor(i,-1.8+i*.95,.32+i%2*.45,'mask','dance',1.25)
      add('parade',-.5,-1.35,.82,{color:'#b15c3d'})
      break
    case 'naga':
      add('naga',.25,-.15,1.42)
      add('altar',-1.1,.95,.85)
      break
    case 'fossils':
      add('fossil',.2,0,1.55)
      actor(2,-.94,.35,'researcher','gather',.92)
      actor(4,1.28,-.2,'researcher','gather',.92)
      break
    case 'race':
      for(let i=0;i<2;i++) onWater('raceboat',.32+frac(t/7+i*.05)*.48,.85,{pose:Math.floor(t*7)%3,color:i?'#b4484b':'#37768a'},i?.35:-.35)
      onWater('flag',.82,.7,{},.45)
      break
    case 'fishing':
      add('deck',0,0,1.45)
      add('net',.75,.3,1.1)
      add('jars',-.68,.35,.86)
      for(let i=0;i<2;i++) onWater('fishing',frac(t/17+i*.5),.53,{pose:Math.floor(t*4)%3})
      break
    case 'nora':
      add('stage',0,-.42,1.45)
      for(let i=0;i<3;i++) {
        const phase=t*4+i*1.3
        add('nora-dancer',(i-1)*.94,-.46,1.19,{color:colors[i],lift:.37+Math.abs(Math.sin(phase))*.15,pose:Math.floor(t*4+i)%3})
      }
      break
    case 'buffalo':
      add('track',0,0,1.45)
      for(let i=0;i<2;i++) add('buffalo',-3+frac(t/6+i*.09)*6,i?.55:-.55,1.1,
        {yaw:Math.PI/2,pose:Math.floor(t*6)%3,color:i?'#675049':'#4e5a61'})
      break
    case 'market':
      for(let i=0;i<3;i++) add('market',-2+i*1.48,-.55,.94,{color:colors[i]})
      onWater('fishing',frac(t/16),.43,{color:'#776044'})
      break
    case 'puppets':
      add('screen',0,-.4,1.35)
      for(let i=0;i<2;i++) add('puppet',-.65+i*1.3,-.14,1.0,{lift:1.05+Math.sin(t*2+i)*.22,yaw:Math.sin(t+i)*.23})
      break
    case 'sugar':
      add('market',-.6,-.41,1.0,{color:'#b48254'})
      add('pan',.65,.29,1.0,{pose:Math.floor(t*3)%3})
      add('jars',-.64,.69,.95)
      break
  }

  const simple=level===1
  const count=activity==='provincial-event'?(coarse?5:9):activity==='village'?(coarse?5:8):simple?(coarse?6:10):coarse?(moving?10:16):26
  for(let i=0;i<count;i++){
    const dir=(i%2 ? 1 : -1)
    let px=(random(i,site.index)*2-1)*wide
    let pz=dir*(.78+random(i,site.index+1)*deep)
    if(site.path&&['race','barges','lanterns'].includes(activity)){
      const [ax,az]=site.path(.19+random(i,site.index)*.62,dir*(1.8+random(i,site.index+1)*1.5))
      px=ax-x;pz=az-z
    }
    const style=i%7===0?mascot:i%3!==0?(folkStyles[site.region]??'person'):'person'
    actor(i,px,pz,style,i%3?'gather':'walk',.53+random(i,site.index+10)*.45)
  }
}
