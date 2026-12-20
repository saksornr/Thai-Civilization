import { backdrop } from './workshop-scenery.js'
import { background, button, drag, element, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const viewInstructions={
  'sun-view':[
    'Drag the view until the sandstone doorways line up around the sun, then take a photo. You can also adjust the horizontal and vertical sliders.',
    'ลากปรับมุมมองจนช่องประตูหินทรายซ้อนตรงกันและเห็นดวงอาทิตย์ตรงกลาง แล้วถ่ายภาพ หรือใช้แถบเลื่อนแนวนอนและแนวตั้ง',
  ],
  'sky-photos':[
    'Aim the camera at the highlighted part of the Khao Wang skyline. Take a photo when the burst reaches the gold section of the timing bar. Drag to aim or use the slider. You can step through each burst at your own pace.',
    'เล็งกล้องไปยังตำแหน่งที่เน้นไว้เหนือแนวเขาวัง ถ่ายภาพเมื่อดอกไม้ไฟบานถึงช่วงสีทองบนแถบจังหวะ ลากเพื่อเล็งหรือใช้แถบเลื่อน และกดเดินทีละจังหวะได้ตามสะดวก',
  ],
}

const sunView={x:28,y:-22}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))

function sunriseWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.aimX??=0
  state.aimY??=0
  const tools=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const controls=[
    ['aimX',say('Horizontal view','มุมมองแนวนอน')],
    ['aimY',say('Vertical view','มุมมองแนวตั้ง')],
  ].map(([key,label])=>{
    const field=element(tools,'label',label,'workshop-field')
    const range=slider(field,label,-60,60)
    range.oninput=()=>{
      state[key]=range.valueAsNumber
      draw()
    }
    return [key,range]
  })
  const shutter=button(tools,say('Take alignment photo','ถ่ายภาพแสงลอดประตู'),capture)
  shutter.className='workshop-finish'
  const aligned=()=>Math.hypot(state.aimX-sunView.x,state.aimY-sunView.y)<=9
  let origin

  function draw(){
    const dx=state.aimX-sunView.x,dy=state.aimY-sunView.y
    background(ctx,'#e5a17c','#4e5142')
    oval(ctx,180-dx,82-dy,13,13,'#ffe6ad')
    for(let depth=14;depth>=0;depth--){
      const factor=.2+depth*.048
      const x=180-dx*factor,y=82-dy*factor
      const half=112-depth*6.25,top=y-68+depth*3.85,bottom=y+77-depth*4.2
      const shade=depth%2?'#9c6954':'#b07b5d'
      const wall=Math.max(2,26-depth*1.7)
      const left=x-half,right=x+half
      ctx.fillStyle=shade
      ctx.fillRect(left-wall,top,wall,bottom-top)
      ctx.fillRect(right,top,wall,bottom-top)
      ctx.fillRect(left-wall,top-wall*.6,2*(half+wall),wall*.6)
      outline(ctx,[[left-wall,top],[right+wall,top]],'#d39c78',Math.max(.7,2-depth*.09))
      outline(ctx,[[left,bottom],[right,bottom]],'#785b4b',Math.max(.5,2-depth*.1))
      if(depth>2)continue
      for(const side of [-1,1]){
        const border=x+side*(half+wall*.52)
        outline(ctx,[[border-side*wall*.35,bottom-7],[border+side*wall*.35,bottom-7]],'#d69f78',2.6)
        outline(ctx,[[border-side*wall*.28,bottom-11],[border+side*wall*.28,bottom-11]],'#cf9771',1.8)
        for(const y of [top+13,top+24,top+35]){
          outline(ctx,[[border-4,y],[border,y-3],[border+4,y],[border,y+3],[border-4,y]],'#d7a37e',1.1)
        }
      }
      for(let r=1;r<=5;r++){
        const rowY=top+(bottom-top)*r/6
        outline(ctx,[[left-wall,rowY],[left,rowY]],'#845d4e',.75)
        outline(ctx,[[right,rowY],[right+wall,rowY]],'#845d4e',.75)
      }
    }
    if(state.photographed){
      polygon(ctx,[[174,83],[186,83],[242,169],[117,169]],'#f6c4754c')
      oval(ctx,180,82,5,5,'#fff2cf')
    }
    const color=aligned()?'#f5e399':'#f8f3da'
    for(const side of [-1,1]){
      outline(ctx,[[180+side*17,76],[180+side*17,70],[180+side*10,70]],color,1.7)
      outline(ctx,[[180+side*17,88],[180+side*17,94],[180+side*10,94]],color,1.7)
    }
    for(const [key,range] of controls)range.value=state[key]
    tools.hidden=recorded
  }

  function capture(){
    if(recorded)return
    if(!aligned()){
      report(say('Follow the brightest opening and bring the sun into the centre of the frame.',
        'มองหาช่องประตูที่สว่างที่สุด แล้วปรับให้ดวงอาทิตย์อยู่กลางกรอบ'))
      return
    }
    state.error=Math.ceil(Math.hypot(state.aimX-sunView.x,state.aimY-sunView.y))
    state.aimX=sunView.x
    state.aimY=sunView.y
    state.photographed=true
    finish()
  }

  if(!recorded)drag(canvas,{
    start(point){origin=[...point,state.aimX,state.aimY]},
    move(previous,[x,y]){
      state.aimX=clamp(Math.round(origin[2]+(x-origin[0])),-60,60)
      state.aimY=clamp(Math.round(origin[3]+(y-origin[1])),-60,60)
      draw()
    },
  })
  draw()
  return {control:controls[0][1]}
}

const bursts=[
  {x:77,y:43,color:'#f4ac71',name:['West peak','ยอดเขาฝั่งตะวันตก']},
  {x:185,y:32,color:'#f5cf8d',name:['Middle peak','ยอดเขากลาง']},
  {x:287,y:45,color:'#d599bc',name:['East peak','ยอดเขาฝั่งตะวันออก']},
]
const skyLength=2600, cueStart=.63, cueEnd=.84

function drawHill(ctx,x,y,shape){
  if(shape==='chedi'){
    polygon(ctx,[[x-19,y],[x+19,y],[x+9,y-11],[x+7,y-23],[x,y-44],[x-7,y-23],[x-9,y-11]],'#d1bd8f')
    outline(ctx,[[x-12,y-8],[x+12,y-8]],'#f1d59d',1.2)
    for(const [rise,half] of [[13,8],[17,7],[22,6],[27,4]])
      outline(ctx,[[x-half,y-rise],[x+half,y-rise]],'#edd29d',.9)
    return
  }
  ctx.fillStyle='#c7ae80'
  ctx.fillRect(x-18,y-13,36,13)
  polygon(ctx,[[x-23,y-12],[x-15,y-21],[x+15,y-21],[x+23,y-12]],'#7a8b69')
  outline(ctx,[[x-23,y-12],[x-15,y-21],[x+15,y-21],[x+23,y-12]],'#dfbd84',1.35)
  if(shape==='palace'){
    ctx.fillStyle='#c6b79a'
    ctx.fillRect(x-31,y-25,10,25)
    oval(ctx,x-26,y-25,5,3,'#e0c88f')
    polygon(ctx,[[x-10,y-21],[x,y-29],[x+10,y-21]],'#ebc88f')
  }else{
    const tower=x+28
    polygon(ctx,[[tower-12,y],[tower+12,y],[tower+9,y-9],[tower+8,y-21],[tower+5,y-27],
      [tower,y-37],[tower-5,y-27],[tower-8,y-21],[tower-9,y-9]],'#a86b58')
    outline(ctx,[[tower-9,y-9],[tower+9,y-9]],'#dc9b68',1.2)
    outline(ctx,[[tower-7,y-21],[tower+7,y-21]],'#dc9b68',1.1)
  }
  for(const dx of [-10,0,10]){
    ctx.fillStyle='#6c6558'
    ctx.fillRect(x+dx-2,y-8,4,8)
  }
}

function burstShape(ctx,x,y,amount,color){
  if(amount<=.32)return
  const reach=Math.min(1,(amount-.32)/.38)
  for(let i=0;i<18;i++){
    const angle=i*Math.PI/9
    const radius=(13+6*(i%3))*reach
    const cx=x+Math.cos(angle)*radius,cy=y+Math.sin(angle)*radius
    outline(ctx,[[x+(cx-x)*.65,y+(cy-y)*.65],[cx,cy]],color,1.25)
    oval(ctx,cx,cy,1.35,1.35,'#fae7b9')
  }
  oval(ctx,x,y,2.6,2.6,'#fff1bc')
}

function skyWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.skyShots??=0
  state.skyAim??=180
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let manual=reduced,frame=0,epoch,phase=0
  const tools=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const field=element(tools,'label',say('Camera aim','ตำแหน่งเล็งกล้อง'),'workshop-field')
  const aim=slider(field,say('Camera aim','ตำแหน่งเล็งกล้อง'),20,340)
  const shutter=button(tools,say('Take skyline photo','ถ่ายภาพแนวเขา'),capture)
  shutter.className='workshop-finish'
  const step=button(tools,say('Step through burst','เดินทีละจังหวะ'),()=>{
    manual=true
    cancelAnimationFrame(frame)
    const next=[.24,.46,.73,.94].find(value=>value>phase+.005)
    phase=next??0
    draw()
  })
  const readout=element(stage,'p')
  const completed=()=>state.skyShots===bursts.length
  const ready=()=>phase>=cueStart&&phase<=cueEnd

  function draw(){
    backdrop(ctx,'fireworks')
    for(let i=0;i<30;i++)oval(ctx,(i*47+13)%360,(i*37+7)%98,.65,.65,'#e5dbc993')
    polygon(ctx,[[0,138],[30,124],[57,93],[76,88],[113,113],[144,120],[164,100],[185,88],[216,112],[249,117],[270,99],[295,94],[330,122],[360,129],[360,170],[0,170]],'#394644')
    drawHill(ctx,77,91,'palace')
    drawHill(ctx,185,93,'chedi')
    drawHill(ctx,286,98,'hall')
    for(const [i,burst] of bursts.entries()){
      if(i<state.skyShots)burstShape(ctx,burst.x,burst.y,.78,burst.color)
      if(i!==state.skyShots)continue
      burstShape(ctx,burst.x,burst.y,phase,burst.color)
      outline(ctx,[[burst.x-25,burst.y-6],[burst.x-25,burst.y+8]],'#ead2af',1)
      outline(ctx,[[burst.x+25,burst.y-6],[burst.x+25,burst.y+8]],'#ead2af',1)
    }
    if(!completed()){
      const x=state.skyAim
      const color=ready()&&Math.abs(x-bursts[state.skyShots].x)<=25?'#f6cf81':'#e7e2d8'
      for(const side of [-1,1]){
        outline(ctx,[[x+side*30,66],[x+side*30,16],[x+side*18,16]],color,1.7)
      }
    }
    const start=64, span=232
    ctx.fillStyle='#2b343e'
    ctx.fillRect(start,150,span,6)
    ctx.fillStyle='#d4a158'
    ctx.fillRect(start+cueStart*span,150,(cueEnd-cueStart)*span,6)
    oval(ctx,start+phase*span,153,4,4,'#f9e5b5')
    aim.value=state.skyAim
    tools.hidden=recorded
    const caption=completed()?say('All three photos captured.','ถ่ายภาพครบสามภาพแล้ว'):
      (state.skyShots+1)+' / '+bursts.length+' · '+say(...bursts[state.skyShots].name)+' · '+
      (ready()?say('Photo cue','ถึงจังหวะถ่ายภาพ'):say('Watch the timing bar','ดูแถบจังหวะ'))
    if(caption!==readout.textContent)readout.textContent=caption
  }

  function capture(){
    if(recorded||completed())return
    if(Math.abs(state.skyAim-bursts[state.skyShots].x)>25){
      state.missed=true
      report(say('Move the frame to the highlighted peak.','เลื่อนกรอบกล้องไปยังยอดเขาที่ไฮไลต์ไว้'))
      return
    }
    if(!ready()){
      state.missed=true
      report(say('Wait for the gold section of the timing bar and try again.','รอให้จุดเลื่อนถึงช่วงสีทองบนแถบจังหวะ แล้วลองอีกครั้ง'))
      return
    }
    state.skyShots++
    if(completed()){
      cancelAnimationFrame(frame)
      finish()
      return
    }
    epoch=undefined
    phase=0
    report(say('Photo saved. Frame the next peak.','บันทึกภาพแล้ว เล็งกล้องไปยังยอดเขาถัดไป'))
    draw()
  }
  function tick(time){
    epoch??=time
    phase=((time-epoch)%skyLength)/skyLength
    draw()
    frame=requestAnimationFrame(tick)
  }
  aim.oninput=()=>{
    state.skyAim=aim.valueAsNumber
    draw()
  }
  if(!recorded)drag(canvas,{
    start([x]){state.skyAim=clamp(Math.round(x),20,340);draw()},
    move(previous,[x]){state.skyAim=clamp(Math.round(x),20,340);draw()},
  })
  if(!recorded&&!manual)frame=requestAnimationFrame(tick)
  step.setAttribute('aria-describedby','fieldwork-instruction')
  draw()
  return {control:aim,destroy:()=>cancelAnimationFrame(frame)}
}

export const viewWorkshops={'sun-view':sunriseWorkshop,'sky-photos':skyWorkshop}
