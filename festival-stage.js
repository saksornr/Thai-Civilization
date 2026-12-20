import { rivalTime } from './mastery.js'
import { dressTree, floatFireboat } from './festival-assembly.js'
import { marketBoats } from './festival-environs.js'
// Local festival courtyards are only used by the close-up workshop camera.
// Keep the geographic positions and river paths on the free world map.
import { addCelebration } from './festival-rewards.js'
import { provincialPieces } from './provincial-pieces.js'

const waterGames=new Set(['river-pilot','toss','fireboat','kolae-paint','balanced-boat','float','paddle'])
const eveningGames=new Set(['light','float','fireboat','decorate','puppet','fair-spotlight','sky-photos','na-dun-flame','mekong-survey'])
const craftHouses=new Set(['salak-tree','carve','weave','rooster-bowl','dye','lace','straw','stone-mortar','bamboo-sleeve'])
const marketDays=new Set(['phuan-sweets','vegetarian-orders','halal-packs','ko-tao','fish-stall','fruit-buffet','rice-parcel'])
const frac=value=>value-Math.floor(value)
export function venuePlan(place,steps,at){
  const crafts=steps.map(step=>step.craft||step.key)
  const night=crafts.some(c=>eveningGames.has(c))
  const craft=crafts[0]
  const type=craft==='buffalo-race'?'track':craft==='paint'?'parade':
    crafts.some(c=>waterGames.has(c))?'river':
    marketDays.has(craft)?'market':craftHouses.has(craft)?'craft':
    place.provincialKind==='landmark'?'landmark':'fair'
  return {id:place.id,x:at[0],z:at[1],craft,type,night,keys:steps.map(s=>s.key)}
}

export function stageFestival(site,progress,time,coarse,people,colors,clothing){
  const {venue}=progress
  const {x,z,type,keys,night}=venue
  const award=progress.awards?.get(site.id)
  // Preview new designs on the stage. Only a finish changes the saved banner.
  const design=progress.design??award
  const out=[]
  function add(kind,dx,dz,size=1,extra={}){
    const item={id:site.id,kind,x:x+dx,z:z+dz,size,lift:0,yaw:0,pose:0,color:'#ffffff',...extra}
    out.push(item)
    return item
  }
  const tint=colors[(+site.provinceId+1)%colors.length]
  add('court:'+type,0,0,1,{ground:true})
  if(progress.mali){
    const {x,z,y,pet}=progress.mali
    add('mali',x,z,.91,{lift:y,yaw:x>0?-.46:.16,pose:pet?4:Math.floor(time*3)%4})
  }
  // Two-way foot traffic on the bridge. Pause and turn at the foot of the
  // stairs so people leave the track and all of the craft tables clear.
  for(let i=0;i<6;i++){
    const phase=time*.31+i*Math.PI/3
    const dz=10.42+5.79*Math.cos(phase)
    const dx=.77*Math.sin(phase)+.08*Math.sin(3*phase)
    const lift=dz<6.91?-.45-(dz-4.59)*.092:-.665
    add(i%3?clothing:'formal',dx,dz,.76+(i%2)*.08,{
      lift,color:colors[i%colors.length],pose:Math.floor(time*4.8+i)%3,
      yaw:Math.atan2(.77*Math.cos(phase),-5.79*Math.sin(phase)),visitor:true,
    })
    if(night&&i%2)add('paper-light',dx-.24,dz-.18,.54,{lift:lift+.59,color:'#ffb13b'})
  }
  for(let i=0;i<(coarse?11:20);i++){
    const a=i*2.4+time*.066
    const dx=Math.sin(a)*(7+.14*(i%7)),dz=Math.cos(a)*6
    const lift=.21+Math.abs(Math.cos(a*5+time*.77))*1.22
    const size=.72+.22*Math.sin(i*4+time*2.1)
    if(night)add('firefly',dx,dz,size,{lift})
    else if(i%3===0)add('butterfly',dx,dz,size,{lift,yaw:a*3,pose:Math.floor(time*9+i)%2})
  }
  // Trees and a string of paper lights frame the back edge.
  for(const side of [-1,1]){
    add('grove',side*4.58,-2.62,side===1?1.1:1,{yaw:side*.93})
    add('grove',side*5.15,-1.3,.7,{yaw:side*1.4})
    add('planter',side*4.38,2.52,1.18,{yaw:side*-.52})
    for(let n=0;n<3;n++)add('planter',side*(3.83-.92*n),3.16,.95)
  }
  add('festoon',0,-3)
  for(let i=-5;i<=5;i++){
    const shift=Math.abs(i)*.17
    add('paper-light',i*.81,-3+.048*Math.sin(i+time),.85,{
      lift:2.94+shift,color:['#ffb040','#ffef8b','#ff7856'][Math.abs(i+Number(site.provinceId))%3]})
  }
  if(type!=='landmark'){
    for(const side of [-1,1]){
      add('fair-stall',side*2.74,-2.17,1.07,{yaw:side*-.22,color:side<0?'#e17456':'#419e8c',pose:side<0?0:1})
      add(clothing,side*2.58,-1.9,.64,{color:side<0?tint:'#ffad72'})
    }
  }
  const count=coarse?12:18
  for(let i=0;i<count;i++){
    const side=i%2?1:-1,rank=Math.floor(i/2)
    const phase=time*2.16+i*1.7
    const back=rank<3
    const across=rank<6
    const dx=back?side*(.46+rank*.54):across?side*(4.26+.28*Math.sin(rank*3)):side*(.6+(rank-6)*.8)
    const dz=back?-1.8+.19*Math.sin(i):across?-.63+(rank-3)*1.1:2.57
    const walking=!back&&across
    add(i%4===0?'formal':clothing,dx+Math.sin(phase*.58)*(walking?.23:.065),
      dz+Math.cos(phase*.46)*(walking?.32:.085),.57+i%4*.042,{
        color:colors[(i+Number(site.provinceId))%colors.length],pose:Math.floor(phase)%3,
        yaw:back?-.16*side:across?-1.26*side:2.76*side,
      })
  }
  function object(piece,dx,dz,size=1,extra={}){
    const placed=progress.pieces.includes(piece.key)||award?.keys.includes(piece.key)
    const match=keys.includes(piece.key)||(venue.craft==='weave'&&piece.key==='cloth')
    add(piece.kind,dx,dz,size*(placed?1.1:1),{detail:true,selected:placed,award:match?design:null,...extra})
  }
  const pieces=provincialPieces(site)
  const focal=pieces.find(p=>keys.includes(p.key))??pieces.at(-1)
  if(type==='track'){
    for(let i=0;i<2;i++){
      const {race}=progress
      const now=performance.now()
      const current=race&&race.from!=null&&time?race.from+(race.distance-race.from)*Math.min(1,Math.max(0,(now-race.last)/175)):race?.distance
      const ratio=race?i?current/100:race.start==null?0:Math.min(1,(now-race.start)/rivalTime):time?frac(time/5+i*.08):.46+i*.23
      add('buffalo',-3.22+ratio*6.44,i?.62:-.62,1.29,{
        yaw:Math.PI/2,pose:!race||race.start!=null?Math.floor(time*7+i)%3:0,color:i?'#607276':'#765346',rider:i?'#1fa487':'#de5343',
      })
    }
    if(!award)add('flag',3.44,-1.3,1.16,{color:'#e57745'})
  }else if(type==='parade'){
    add('parade',-.65,-1.25,1.33,{yaw:.32})
    for(let i=-2;i<=2;i++){
      const phase=time*3.5+i*1.16
      add('mask',i*1.01+.09*Math.sin(phase),.08+.32*Math.cos(i*1.7),1.06,{
        color:colors[i+2],pose:Math.floor(phase+6)%3,lift:.06+.16*Math.abs(Math.sin(phase)),yaw:.36*Math.sin(phase*.7),award:design,
      })
    }
  }else if(type==='river'){
    marketBoats(venue,time,add)
    for(let i=0;i<14;i++){
      const pos=frac(i/14+time*.038)
      add('water-glint',(pos-.5)*7,-.72+(i%5)*.47,.55+.36*Math.cos(i+time*1.8),{lift:.034})
    }
    if(venue.craft==='fireboat'){
      floatFireboat(add,progress.assembly,time)
    }else if(venue.craft==='light'||venue.craft==='float'){
      for(let i=0;i<7;i++){
        const at=frac(i/7+time*.037)
        add('krathong',-3.33+at*6.66,i%2?.84:-.39,.71,{lift:.052,yaw:i*2})
        add('wick-light',-3.33+at*6.66,i%2?.84:-.39,.53,{lift:.39})
      }
      if(progress.float)add('krathong',-3+progress.float.amount*6,.25,1.25,{lift:.09})
      for(const side of [-1,1])add('lantern',side*2.67,-1.14,.94)
    }else{
      const pos=progress.boat??frac(.31+time*.062)
      const boat=venue.craft==='kolae-paint'?'kolae':'raceboat'
      add(boat,(pos-.5)*4.27,.65,1.86,{
        yaw:Math.PI/2,pose:Math.floor(time*4)%3,lift:.18,color:'#edaf66',award:design,detail:true,playerBoat:true,water:true})
      add('raceboat',1.4-3.1*frac(.16+time*.052),-.38,1.43,{
        yaw:-Math.PI/2,pose:Math.floor(time*5)%3,lift:.15,color:'#a6d2c9'})
    }
  }else if(venue.craft==='salak-tree'){
    dressTree(add,progress.assembly,time)
    for(const side of [-1,1])add('formal',side*2.23,.67,.94,{color:side<0?'#efa243':tint,yaw:-side*.93,pose:Math.floor(time*3)%3})
  }else if(venue.craft==='puppet'){
    add('screen',0,-.35,1.8)
    add('puppet',((progress.puppet??50)-50)*.034,-.06,1.09,{detail:true,lift:1.41,yaw:Math.sin(time)*.28})
    for(const side of [-1,1])add('wick-light',side*1.78,-.14,1.15,{lift:.8})
  }else if(type==='landmark'||site.provincialKind==='landmark'&&type!=='craft'){
    if(site.provincialStyle)add('landmark:'+site.provincialStyle+':'+site.provinceId,0,-.41,.84,{landmark:true})
    else for(let i=-1;i<=1;i++)add('detail:spire',i*1.25,-.7,i?1.54:2.6)
    if(focal)object(focal,.36,1.87,1.19)
  }else{
    const palette=pieces.filter(piece=>piece!==focal)
    const elevated=type==='craft'||type==='market'
    if(elevated)add('display-table',0,.3,1.3)
    if(focal){
      const lifted=venue.craft==='festival-launch'?Math.max(0,Math.sin(time*1.25))*3:0
      object(focal,0,.3,1.62,{yaw:.22*Math.sin(time*.84),lift:(elevated?.6:.01)+lifted,pose:Math.floor(time*4)%3})
    }
    for(const [i,piece] of palette.entries()){
      const side=i?1:-1
      object(piece,side*2.28,.22,1.02,{yaw:-side*.44})
    }
    for(const side of [-1,1])add('formal',side*1.54,1.03,.76,{color:side<0?'#efa243':tint,yaw:-side*.83,pose:Math.floor(time*3)%3})
  }
  if(award){
    const extra=[]
    addCelebration(extra,site,award,time,coarse)
    for(const item of extra){
      if(item.river)continue
      if(item.kind==='sky-lantern'&&venue.craft==='fireboat')continue
      if(item.kind==='festival-standard'||item.kind==='souvenir-cloth'||item.kind==='race-pennant'){
        item.x=x+(type==='track'?3.42:-3.46)
        item.z=z+(type==='track'?-1.05:1.79)
        item.yaw=-.07
      }else if(item.kind==='mask'){
        item.z=z+1.64
        item.yaw+=.17
      }
      out.push(item)
    }
  }
  if(night){
    for(const side of [-1,1])for(let n=0;n<2;n++){
      add('paper-light',side*(4-n*2.5),2.77+.59*n,.65,{lift:.2,color:'#ffbc51'})
    }
  }
  for(const item of out){
    item.originX=x
    item.originZ=z
    if(!item.ground&&!item.lift&&people.has(item.kind))item.lift=.04
  }
  return out
}

// Use one floor elevation across the entire footprint. Several city sites
// straddle a river bank or two sloping terrain triangles.
export function festivalHeight(venue,height){
  let high=-Infinity
  for(const dx of [-5.95,-3,0,3,5.95])for(const dz of [-3.75,-1.5,0,1.5,3.75]){
    high=Math.max(high,height(venue.x+dx,venue.z+dz))
  }
  return Math.max(.15,high)+.12
}
