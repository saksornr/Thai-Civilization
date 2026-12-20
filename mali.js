// Mali is an optional hide-and-seek companion. Her location is deterministic
// within each festival and never changes while a player is looking for her.
const spots=[
  [-2.73,-2.01,2.31,'On the striped red roof','บนหลังคาผ้าใบลายแดง'],
  [2.74,-2.01,2.31,'On the striped green roof','บนหลังคาผ้าใบลายเขียว'],
  [3.83,3.16,.62,'Among the flowers on the right','ในดอกไม้ฝั่งขวา'],
  [-3.83,3.16,.62,'Among the flowers on the left','ในดอกไม้ฝั่งซ้าย'],
  [-.91,3.45,.01,'By the steps, on the left','ข้างบันไดฝั่งซ้าย'],
  [1.13,3.73,-.17,'By the steps, on the right','ข้างบันไดฝั่งขวา'],
  [-5.31,1.35,.02,'Beside the trees on the left','ริมต้นไม้ฝั่งซ้าย'],
  [5.31,1.19,.02,'Beside the trees on the right','ริมต้นไม้ฝั่งขวา'],
]
export function hideout(venue,provinceId,found){
  let index=(Number(provinceId)*13+venue.craft.length*3)%spots.length
  if(index<2&&venue.type==='landmark')index+=2
  // A familiar cat comes to meet you at the steps on future visits.
  if(found)index=4
  const [x,z,y,...hint]=spots[index]
  return {x,z,y,hint,index,found}
}

const cream='#fff1c8',silk='#e3b778',brown='#633928',mask='#492934',pink='#ef9b84'
const ink='#201d2a',sky='#52d9f4',gold='#ffbd37'

export function maliModel(m,pose){
  const swing=Math.sin(pose*Math.PI/2)
  const shut=pose===4
  // Curled tail, springing from the haunch and tapering near the tip.
  let previous=[.12,.16,-.18]
  for(let i=1;i<=9;i++){
    const t=i/9
    const next=[.12+.65*Math.sin(t*2.25)+swing*t*.16,.15+.54*t*t+.08*Math.sin(t*6),-.18-.15*Math.sin(t*5)]
    m.beam(previous,next,.093-i*.004,.089-i*.004,i<3?brown:mask,8)
    previous=next
  }
  m.profile(0,.04,-.055,[[0,.235],[.14,.328],[.37,.249],[.63,.177]],cream,10)
  for(const s of [-1,1]){
    m.profile(.22*s,.01,.06,[[0,.1],[.135,.139],[.267,.05]],silk,8)
    m.beam([s*.126,.41,.118],[s*.117,.087,.208],.078,.066,cream,8)
    m.profile(.13*s,.008,.23,[[0,.087],[.073,.094],[.116,.041]],mask,8)
  }
  m.profile(0,.439,.025,[[0,.246],[.103,.23]],'#c93436',10)
  m.profile(0,.377,.261,[[0,.05],[.07,.076],[.136,.031]],gold)
  // Pointed ears and the dark facial markings of a seal-point cat.
  m.profile(0,.501,.025,[[0,.21],[.11,.355],[.31,.38],[.477,.283],[.537,.12]],cream,12)
  m.profile(0,.555,.215,[[0,.157],[.119,.278],[.25,.292],[.38,.128]],brown,10)
  m.profile(0,.566,.319,[[0,.122],[.128,.227],[.24,.198],[.311,.074]],mask,10)
  for(const s of [-1,1]){
    m.beam([s*.229,.879,.062],[s*.334,1.243,.096],.172,.021,brown,6)
    m.tri([s*.163,.949,.212],[s*.343,.909,.184],[s*.325,1.181,.15],pink)
    const x=.122*s
    if(shut)m.beam([x-.067,.765,.517],[x+.066,.767,.517],.016,.013,cream,6)
    else{
      m.profile(x,.682,.48,[[0,.041],[.076,.078],[.16,.029]],sky,9)
      m.profile(x,.694,.534,[[0,.018],[.08,.043],[.136,.024]],ink,8)
      m.profile(x-.019,.765,.566,[[0,.014],[.023,.021],[.038,.015]],'#ffffff',6)
    }
    m.profile(s*.049,.576,.48,[[0,.043],[.052,.079],[.095,.052]],cream,8)
    for(const k of [-1,1])m.beam([s*.174,.636,.455],[s*.408,.656+k*.052,.439],.009,.004,cream,5)
  }
  m.tri([-.058,.682,.584],[.058,.682,.584],[0,.611,.59],pink)
}

// Same character for the light renderer, the journal and the print.
export function drawMali(ctx,pose=0){
  const swing=Math.sin(pose*Math.PI/2)
  function area(d,paint){
    ctx.fillStyle=paint
    ctx.fill(new Path2D(d))
  }
  function circle(x,y,r,paint,h=r){
    ctx.fillStyle=paint
    ctx.beginPath()
    ctx.ellipse(x,y,r,h,0,0,Math.PI*2)
    ctx.fill()
  }
  function line(d,paint,w){
    ctx.strokeStyle=paint;ctx.lineWidth=w
    ctx.stroke(new Path2D(d))
  }
  ctx.save()
  ctx.lineCap='round'
  line('M4 -3Q20 0 '+(19+swing*4)+' -13',mask,4)
  circle(0,-8,9,silk,7)
  circle(0,-10,6.5,cream,9)
  for(const s of [-1,1])circle(3.8*s,-1.68,3,mask,2.1)
  circle(0,-12,6.5,'#bf3b35',3)
  circle(0,-10,2.29,gold)
  circle(-.6,-10.8,.74,'#fff3bb')
  area('M-10-20L-11-34-1-26H1L11-34 10-20Z',brown)
  area('M-8-24L-9-30-3-25H3L9-30 8-24Z',pink)
  circle(0,-21,11.4,cream,9)
  area('M0-14Q-9-14-10-24L0-26 10-24Q9-14 0-14Z',mask)
  for(const s of [-1,1]){
    const x=4.75*s
    if(pose===4)line('M'+(x-2)+' -20q2-2 4 0',cream,1.36)
    else{
      circle(x,-21,2.65,sky,3.06)
      circle(x,-21,1.35,ink,2.36)
      circle(x-.71,-22,.76,'#fff')
    }
    circle(s*1.74,-16.45,2.83,cream,2.23)
    for(const a of [-1,1])line('M'+(s*6)+' -17l'+(s*7)+' '+a*1.75,cream,.79)
  }
  area('M-2-18.51H2L0-16Z',pink)
  ctx.restore()
}

export function maliSticker(size=132){
  const face=document.createElement('canvas')
  face.width=face.height=size
  face.className='mali-sticker'
  face.setAttribute('aria-hidden','true')
  const ctx=face.getContext('2d')
  ctx.scale(size/52,size/52)
  ctx.translate(24,43)
  drawMali(ctx)
  return face
}
