import { threadColors, threadNames } from './mastery.js'
import { riverScene, halo } from './festival-illustration.js'
import { createWorkshopStage, workshopInstruction } from './culture-workshops.js'

const width = 360, height = 132
const rounds = 4
const wick = 82
const current = 60
const bankLimit = 68

const copy = {
  weave: {
    instructions:['Drag the shuttle from one end of the loom to the other. Make four passes, alternating directions. You can also use the slider or arrow keys.',
      'ลากกระสวยสลับไปมาจากปลายกี่ด้านหนึ่งถึงอีกด้านให้ครบสี่เที่ยว หรือใช้แถบเลื่อนหรือปุ่มลูกศร'],
    control:['Shuttle position','ตำแหน่งกระสวย'],
    success:['Swatch woven.','ทอผ้าตัวอย่างเสร็จแล้ว'],
  },
  light:{
    instructions:['Drag the flame to the wick and leave it there until it catches. You can also use the slider or arrow keys.',
      'ลากเปลวไฟไปแตะไส้แล้วค้างไว้จนไฟติด หรือใช้แถบเลื่อนหรือปุ่มลูกศร'],
    control:['Flame position','ตำแหน่งเปลวไฟ'],
    success:['The wick is lit.','จุดไส้ติดแล้ว'],
  },
  float:{
    instructions:['Drag the krathong from the bank to the marked current and let go. With the slider, move it into the current and use Release.',
      'ลากกระทงจากฝั่งไปยังจุดที่ทำเครื่องหมายไว้ในน้ำแล้วปล่อยมือ ถ้าใช้แถบเลื่อน ให้เลื่อนไปถึงจุดในน้ำแล้วกดปล่อย'],
    control:['Krathong position','ตำแหน่งกระทง'],
    success:['The krathong is floating away.','กระทงลอยไปตามน้ำแล้ว'],
  },
}

export function craftInstruction(state, thai) {
  const workshop=workshopInstruction(state.kind,thai)
  if(workshop)return workshop
  return state.kind==='float'&&state.key==='pond'
    ? (thai?'ลากกระทงกะลาจากฝั่งไปยังจุดที่ทำเครื่องหมายไว้ในน้ำแล้วปล่อยมือ ถ้าใช้แถบเลื่อน ให้เลื่อนไปถึงจุดในน้ำแล้วกดปล่อย'
      :'Drag the coconut-shell lamp to the marked current and let go. With the slider, move it into the current and use Release.')
    : copy[state.kind].instructions[thai?1:0]
}

function gradient(ctx, top, bottom) {
  const paint=ctx.createLinearGradient(0,0,0,height)
  paint.addColorStop(0,top)
  paint.addColorStop(1,bottom)
  ctx.fillStyle=paint
  ctx.fillRect(0,0,width,height)
}

function oval(ctx, x,y,rx,ry,color) {
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  ctx.fill()
}

function flame(ctx,x,y,scale) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  ctx.fillStyle='#f4a74d'
  ctx.beginPath()
  ctx.moveTo(0,-17)
  ctx.bezierCurveTo(-2,-9,-8,-5,-5,-1)
  ctx.bezierCurveTo(-1,5,9,0,4,-7)
  ctx.closePath()
  ctx.fill()
  oval(ctx,0,-3,2.5,5,'#fff0a7')
  ctx.restore()
}

function weave(ctx,state) {
  gradient(ctx,'#463129','#241e21')
  const silk=['40','46'].includes(state.provinceId)
  const colors=silk?['#9b3e52','#f0c477','#e59459']:['#38677b','#f3d6a3','#9fb9ba']
  const rail=ctx.createLinearGradient(0,20,0,115)
  rail.addColorStop(0,'#b77145')
  rail.addColorStop(.5,'#75472b')
  rail.addColorStop(1,'#996039')
  ctx.fillStyle=rail
  ctx.fillRect(26,14,308,12)
  ctx.fillRect(26,107,308,13)
  ctx.fillRect(29,23,11,85)
  ctx.fillRect(320,23,11,85)
  for(let x=46;x<318;x+=5){
    ctx.fillStyle=x%3?'#bd9d73':'#f3d7a6'
    ctx.fillRect(x,25,1,82)
  }
  for(let pass=0;pass<state.passes;pass++){
    const y=104-pass*15
    ctx.fillStyle=threadColors[state.threads[pass]]??colors[0]
    ctx.fillRect(44,y-14,272,15)
    for(let x=48;x<313;x+=5){
      ctx.fillStyle=colors[1+((Math.floor(x/5)+pass)%2)]
      const pattern=Math.abs(Math.floor(x/5)%8-4)
      ctx.fillRect(x,y-7+(pass%2?pattern:-pattern),3,3)
    }
    ctx.fillStyle=colors[1]
    ctx.fillRect(44,y-13,272,.8)
  }
  const y=Math.max(43,93-state.passes*15)
  if(state.finished)return
  const toRight=state.passes%2===0
  const target=toRight?309:51
  ctx.strokeStyle='#f4d999'
  ctx.lineWidth=2
  ctx.beginPath()
  ctx.moveTo(target+(toRight?-9:9),y-6)
  ctx.lineTo(target,y)
  ctx.lineTo(target+(toRight?-9:9),y+6)
  ctx.stroke()
  const x=48+state.position*2.64
  oval(ctx,x,y,15,6,'#bd7345')
  oval(ctx,x,y-1,7,2.6,threadColors[state.thread])
}

function light(ctx,state) {
  riverScene(ctx,{night:true,festival:true})
  ctx.fillStyle='#10192755'
  ctx.fillRect(0,0,width,height)
  const lamp=state.key==='lantern'
  const x=248, y=81
  if(state.finished){
    const glow=ctx.createRadialGradient(x,y,0,x,y,99)
    glow.addColorStop(0,'#ffce699e')
    glow.addColorStop(1,'#ffce6900')
    ctx.fillStyle=glow
    ctx.fillRect(x-99,0,198,height)
  }
  if(lamp){
    const paper=ctx.createLinearGradient(214,0,282,0)
    paper.addColorStop(0,state.finished?'#d16a2d':'#893c30')
    paper.addColorStop(.49,state.finished?'#ffda73':'#dc9151')
    paper.addColorStop(1,state.finished?'#d56f33':'#893c30')
    ctx.fillStyle='#d6a464'
    ctx.fillRect(x-1,0,2,30)
    ctx.fillStyle=paper
    ctx.beginPath()
    ctx.moveTo(x-19,31)
    ctx.lineTo(x+19,31)
    ctx.lineTo(x+34,57)
    ctx.lineTo(x+24,91)
    ctx.lineTo(x-24,91)
    ctx.lineTo(x-34,57)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle=state.finished?'#ffdc93':'#f1c479'
    ctx.lineWidth=1.3
    ctx.stroke()
    ctx.fillStyle='#f4ce77'
    ctx.fillRect(x-20,30,40,3)
    ctx.fillRect(x-24,90,48,3)
    for(let i=-2;i<=2;i++){
      ctx.fillStyle=i%2?'#d45135':'#ffc761'
      ctx.fillRect(x+i*10-2,93,4,12-Math.abs(i)*2)
      oval(ctx,x+i*10,64,2,3,'#fce399')
    }
    for(const offset of [-17,0,17]){
      ctx.beginPath()
      ctx.moveTo(x+offset*.65,32)
      ctx.quadraticCurveTo(x+offset*1.45,58,x+offset,90)
      ctx.stroke()
    }
  }else{
    oval(ctx,x,102,20,3,'#a97642')
    ctx.fillStyle=state.finished?'#ffe5a6':'#d6b78d'
    ctx.fillRect(x-7,81,14,20)
  }
  ctx.fillStyle='#3a2321'
  ctx.fillRect(x-1,y-4,2,6)
  if(state.finished){
    halo(ctx,x,y-12,43)
    flame(ctx,x,y-.5,1.13)
  }else{
    const px=47+Math.min(state.position,wick)*(201/wick)
    const py=111-(px-47)*30/201
    ctx.strokeStyle='#f4d999'
    ctx.lineWidth=1.25
    ctx.setLineDash([2,3])
    ctx.beginPath()
    ctx.arc(x,y-6,11,0,Math.PI*2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle='#a87244'
    ctx.fillRect(px-1,py,3,15)
    halo(ctx,px,py-6,22)
    flame(ctx,px,py,1.12)
    ctx.fillStyle='#f6cd7d';ctx.fillRect(45,124,247,2)
    ctx.fillStyle='#ffc046';ctx.fillRect(246,121,24,8)
    oval(ctx,47+state.position*2.45,125,4,4,'#fffbe4')
  }
}

function water(ctx,state) {
  ctx.save()
  ctx.translate(0,-53)
  ctx.scale(1,1.2)
  riverScene(ctx,{night:true,festival:true})
  ctx.restore()
  const shore=ctx.createLinearGradient(0,0,119,0)
  shore.addColorStop(0,'#705238')
  shore.addColorStop(1,'#3a594b')
  ctx.fillStyle=shore
  ctx.beginPath()
  ctx.moveTo(0,0)
  ctx.lineTo(103,0)
  ctx.bezierCurveTo(112,39,58,83,95,132)
  ctx.lineTo(0,132)
  ctx.fill()
  const shell=state.key==='pond'
  const x=53+state.position*2.62
  const y=85+Math.sin(state.position*.092)*3
  for(let i=0;i<15;i++){
    const px=109+(i*71)%248
    const py=14+(i*17)%104
    oval(ctx,px,py,9+(i%4)*4,.55,'#73b7ad65')
  }
  if(shell){
    for(const [a,b] of [[259,29],[290,48],[307,61],[336,73]]){
      oval(ctx,a,b,8,2,'#a97848')
      flame(ctx,a,b-1,.47)
    }
  }
  if(!state.released){
    ctx.strokeStyle='#f9e0a2'
    ctx.setLineDash([3,3])
    ctx.beginPath()
    ctx.ellipse(53+64*2.62,85,28,10,0,0,Math.PI*2)
    ctx.stroke()
    ctx.setLineDash([])
  }
  if(!state.released){
    ctx.fillStyle='#f5e1ad';ctx.fillRect(53,119,68*2.62,2)
    ctx.fillStyle='#ffbf42';ctx.fillRect(53+62*2.62,116,11,8)
    oval(ctx,x,120,4,4,'#fffbe4')
  }
  halo(ctx,x,y-11,28)
  oval(ctx,x,y+5,25,3.5,'#8ac5b87d')
  oval(ctx,x,y+1,19,6,shell?'#8e5936':'#345c38')
  if(!shell){
    for(const offset of [-12,-6,0,6,12]){
      oval(ctx,x+offset,y-4,4,8,'#777e43')
      oval(ctx,x+offset,y-9,3,5,'#e19375')
    }
  }else oval(ctx,x,y-3,15,3,'#c89659')
  oval(ctx,x,y-2,11,3,'#ffc16942')
  flame(ctx,x,y-(shell?4:10),shell?.76:.94)
}

const paintCraft = {weave,light,float:water}

export function createCraftStage(parent,state,{thai,recorded,onComplete,onStatus,onFloat}) {
  if(workshopInstruction(state.kind,thai))return createWorkshopStage(parent,state,{thai,recorded,onComplete,onStatus})
  const label=(en,th)=>thai?th:en
  const words=copy[state.kind]
  const floating=state.kind==='float'
  const weaving=state.kind==='weave'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const stage=document.createElement('div')
  stage.className='fieldwork-theater fieldwork-craft'
  stage.dataset.craft=state.kind
  const canvas=document.createElement('canvas')
  canvas.width=width*2
  canvas.height=height*2
  canvas.setAttribute('aria-hidden','true')
  const slider=document.createElement('input')
  slider.type='range'
  slider.max=floating?bankLimit:100
  const accessible=floating&&state.key==='pond'?label('Coconut-shell lamp position','ตำแหน่งกระทงกะลา'):label(...words.control)
  slider.setAttribute('aria-label',accessible)
  slider.setAttribute('aria-describedby','fieldwork-instruction')
  stage.append(canvas,slider)
  let release
  let shuttles
  if(weaving){
    state.threads??=[]
    state.thread??=0
    const colors=document.createElement('div')
    colors.className='workshop-tools shuttle-colors'
    colors.setAttribute('aria-label',label('Thread color','สีด้าย'))
    colors.setAttribute('role','group')
    shuttles=threadNames.map((names,i)=>{
      const choice=document.createElement('button')
      choice.type='button'
      const chip=document.createElement('i')
      chip.style.background=threadColors[i]
      choice.append(chip,label(...names))
      choice.onclick=()=>{state.thread=i;paint()}
      colors.append(choice)
      return choice
    })
    stage.insertBefore(colors,slider)
  }
  if(floating){
    release=document.createElement('button')
    release.type='button'
    release.className='workshop-finish'
    release.textContent=label('Release into the current','ปล่อยลงน้ำ')
    stage.append(release)
  }
  parent.append(stage)
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  let frame=0, timer=0, drag=null

  function paint() {
    slider.value=state.position
    slider.disabled=state.finished||state.released
    const destination=floating?current:wick
    const percent=Math.round(Math.min(1,state.position/destination)*100)
    slider.setAttribute('aria-valuetext',weaving?label(
      state.passes+' of 4 passes. '+(state.passes%2?'Move left.':'Move right.'),
      'ทอแล้ว '+state.passes+' จาก 4 เที่ยว '+(state.passes%2?'เลื่อนไปทางซ้าย':'เลื่อนไปทางขวา'))
      :label('Position '+state.position+' · '+percent+'% of the way to the target','ตำแหน่ง '+state.position+' · ถึงจุดหมาย '+percent+' เปอร์เซ็นต์'))
    shuttles?.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(state.thread===i))
      button.disabled=Boolean(state.finished)
    })
    if(release)release.disabled=state.released||state.position<current
    paintCraft[state.kind](ctx,state)
  }

  function finish() {
    state.finished=true
    paint()
    onStatus(label(...words.success))
    timer=setTimeout(onComplete,reduced?0:420)
  }

  function move(position) {
    if(state.finished||state.released)return
    state.position=Math.round(Math.max(0,Math.min(floating?bankLimit:100,position)))
    if(weaving&&(state.passes%2?state.position<=6:state.position>=94)){
      state.threads.push(state.thread)
      state.passes++
      if(state.passes===rounds){finish();return}
      onStatus(label(state.passes+' of 4 passes. '+(state.passes%2?'Move left.':'Move right.'),
        'ทอแล้ว '+state.passes+' จาก 4 เที่ยว '+(state.passes%2?'เลื่อนไปทางซ้าย':'เลื่อนไปทางขวา')))
    }
    if(state.kind==='light'){
      if(state.position>=wick&&!timer){
        onStatus(label('The flame is at the wick.','เปลวไฟอยู่ที่ไส้แล้ว'))
        timer=setTimeout(finish,380)
      }else if(state.position<wick&&timer){
        clearTimeout(timer)
        timer=0
        onStatus('')
      }
    }
    paint()
  }

  function drift() {
    const origin=state.releaseFrom
    function tick(time){
      const amount=reduced?1:Math.min(1,Math.max(0,(time-state.releaseTime)/920))
      state.position=origin+(98-origin)*amount
      onFloat(amount)
      if(amount===1){finish();return}
      paint()
      frame=requestAnimationFrame(tick)
    }
    if(reduced)tick(performance.now())
    else frame=requestAnimationFrame(tick)
  }

  function letGo() {
    if(state.released||state.position<current)return
    state.released=true
    state.releaseFrom=state.position
    state.releaseTime=performance.now()
    paint()
    drift()
  }

  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||state.finished||state.released)return
    const w=canvas.getBoundingClientRect().width
    const scale=w/width
    const sensitivity=state.kind==='light'?201/wick:weaving?2.64:2.62
    const origin=weaving?48:floating?53:47
    const hit=origin+Math.min(state.kind==='light'?wick:100,state.position)*sensitivity
    if(Math.abs((event.clientX-canvas.getBoundingClientRect().left)/scale-hit)>38)return
    drag={x:event.clientX,position:state.position,step:scale*sensitivity}
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove',event=>{
    if(drag&&canvas.hasPointerCapture(event.pointerId))move(drag.position+(event.clientX-drag.x)/drag.step)
  })
  canvas.addEventListener('pointerup',event=>{
    if(!drag||!canvas.hasPointerCapture(event.pointerId))return
    move(drag.position+(event.clientX-drag.x)/drag.step)
    drag=null
    if(floating)letGo()
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=null})
  slider.addEventListener('input',()=>move(slider.valueAsNumber))
  if(release)release.onclick=letGo
  paint()
  if(!recorded){
    if(state.finished)timer=setTimeout(onComplete,0)
    else if(state.released)frame=requestAnimationFrame(drift)
    else if(state.kind==='light'&&state.position>=wick)frame=requestAnimationFrame(()=>move(state.position))
  }
  return {
    focus:()=>slider.focus({preventScroll:true}),
    destroy(){clearTimeout(timer);cancelAnimationFrame(frame)},
  }
}
