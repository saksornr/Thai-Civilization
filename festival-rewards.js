import { stampPlates } from './journal-stamps.js'
import { palettes } from './mastery.js'

export function pigments(reward){
  const palette=palettes[reward?.craft]
  if(palette)return reward.colors?.map(i=>palette[i]??'#958678')
}
const designedObjects=new Set(['mask','star','kolae','loom','cloth','souvenir-cloth'])
export function designKey({kind,award}){
  if(!award||!designedObjects.has(kind))return ''
  return '-'+(award.gold?'gold':'plain')+'-'+(award.colors??[]).map(n=>n??'_').join('')
}

// Generate the venue's own double-sided festival pennant from its stamp plate.
export function makePennant({provinceId,award}){
  const canvas=document.createElement('canvas')
  canvas.width=192;canvas.height=256
  const ctx=canvas.getContext('2d')
  const gilt=award.gold
  const color=gilt?'#ffcb50':'#be4837',line=gilt?'#884221':'#ffe6ae'
  ctx.fillStyle='#643c26'
  ctx.fillRect(4,12,184,9)
  ctx.fillStyle=color
  ctx.fill(new Path2D('M16 20H176V245L96 211L16 245Z'))
  ctx.strokeStyle=line;ctx.lineWidth=4
  ctx.stroke(new Path2D('M25 31H167V230L96 200L25 230Z'))
  ctx.fillStyle=gilt?'#fff4bf':'#ffd37c'
  for(const x of [5,187]){
    ctx.beginPath();ctx.arc(x,16,5,0,Math.PI*2);ctx.fill()
  }
  const pattern=pigments(award)??[line,color,line]
  for(let i=0;i<9;i++){
    ctx.fillStyle=pattern[i%pattern.length]
    ctx.fillRect(29+i*15,37,14,13)
    ctx.fillRect(29+i*15,177,14,13)
  }
  ctx.translate(96,112)
  ctx.beginPath();ctx.arc(0,0,58,0,Math.PI*2);ctx.stroke()
  ctx.scale(1.92,1.92)
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=2.8
  ctx.translate(-32,-32)
  ctx.stroke(new Path2D(stampPlates.get(provinceId).path))
  return canvas
}

const luminous=new Set(['lantern','candle','candle-tower','krathong','star','fireworks','rocket','sunrise'])
const water=new Set(['boat','paddle','kolae','pond'])
const flowers=new Set(['lotus','flowers','bowl','salak-tower','bird','bronze','rice'])
export function addCelebration(result,site,award,time,coarse){
  const [cx,cz]=site.at
  const key=award.keys[0]
  const race=site.id==='chon-buri-buffalo'
  const x=race?3.52:site.provincialKind==='landmark'?3.2:-3.3
  const z=race?-.75:1.15
  function add(kind,dx,dz,size,lift=0,yaw=0,color='#ffc551'){
    const item={id:site.id,kind,x:cx+dx,z:cz+dz,originX:cx,originZ:cz,size,lift,yaw,
      color,pose:0,celebration:true,provinceId:site.provinceId,award}
    result.push(item)
    return item
  }
  const tint=award.gold?'#ffcc4a':'#cc452f'
  add('festival-standard',x,z,race?1.24:1,0,-.22,tint)
  if(race)add('race-pennant',x,z,1.16,0,-.16,tint)
  else add('souvenir-cloth',x,z,1,2.2+.035*Math.sin(time*3),-.22,tint)
  const n=coarse?4:7
  if(luminous.has(key)){
    for(let i=0;i<n;i++){
      const phase=(i/n+time*.085)%1
      const size=.63+.24*Math.sin(i*3+time)
      add('sky-lantern',-3+i*6/n+Math.cos(i+time*.62)*.45,-1.55+.54*Math.sin(i*7),size,
        .65+phase*4.7,i*.69,award.gold?'#ffda5b':'#ff8b4c')
    }
  }else if(water.has(key)){
    for(let i=0;i<3;i++){
      const at=(time*.057+i/3)%1
      const [px,pz,yaw]=site.path?.(at,(i%2)*.65)??[cx+4*at-2,cz+.86+Math.sin(i+time)*.18,0]
      const light=add('krathong',px-cx,pz-cz,.97,.11,yaw)
      light.river=true
    }
  }else if(key==='mask'){
    for(let i=0;i<3;i++){
      const wave=time*3+i*1.6
      const dancer=add('mask',(i-1)*1.2,2.25+.12*Math.cos(wave),1.32,.18*Math.abs(Math.sin(wave)),.28*Math.sin(wave),tint)
      dancer.pose=Math.floor((time*3+i)%3)
    }
  }else if(flowers.has(key)){
    for(const side of [-1,1])for(let i=0;i<3;i++)add('lotus',side*(1.85+.4*i),1.84+.22*(i%2),.77,.05+i*.04)
  }else if(!race){
    for(const side of [-1,1]){
      add('lantern',side*2.15,1.88,.87)
      add('wick-light',side*2.15+.45,1.98,.8,1.8)
    }
  }
  if(award.gold){
    for(let i=0;i<n;i++){
      const phase=i*2.4+time
      const scale=.55+.32*Math.sin(phase*3)
      add('festival-spark',3*Math.sin(phase),.74+1.6*Math.cos(phase),scale,
        1.15+((time+i*1.91)%3.2),phase*.5)
    }
  }
}
