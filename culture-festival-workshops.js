import { background, button, drag, element, fieldSelect, outline, oval, polygon, slider, width } from './culture-workshop-ui.js'

export const festivalInstructions={
  toss:['Drag a lotus from the bank toward the passing boat and release it. Land two in the receiving area. With a keyboard, use the aim slider or Aim at boat, then choose Toss lotus.',
    'ลากดอกบัวจากริมคลองไปทางเรือที่แล่นผ่านแล้วปล่อย ให้ลงจุดรับดอกบัวสองดอก ถ้าใช้แป้นพิมพ์ ให้ใช้แถบเลื่อนหรือกดเล็งไปที่เรือ แล้วกดโยนดอกบัว'],
  fireboat:['Drag the frame onto the hull, then drag lamps from the tray to the empty sockets. With a keyboard, mount the frame, choose a socket and place each lamp. Light the boat when the design is complete.',
    'ลากโครงไปติดบนลำเรือ แล้วลากประทีปจากถาดไปวางตามช่องบนโครง ถ้าใช้แป้นพิมพ์ ให้ติดโครง เลือกช่อง และวางประทีปทีละดวง เมื่อครบแล้วให้จุดประทีปบนเรือ'],
  decorate:['Drag coloured paper from the stack onto the five star points. With a keyboard, choose a colour and point, then apply the paper. Switch the star on before taking it to the parade.',
    'ลากกระดาษสีจากกองไปติดที่แฉกดาวทั้งห้า ถ้าใช้แป้นพิมพ์ ให้เลือกสีและแฉกดาวแล้วกดติดกระดาษ เปิดไฟดาวก่อนนำไปเข้าขบวนแห่'],
}

function glow(ctx,x,y,radius,color){
  const gradient=ctx.createRadialGradient(x,y,1,x,y,radius)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,'#fff0')
  ctx.fillStyle=gradient
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
}

function lotus(ctx,x,y,size=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  oval(ctx,0,3,12,3,'#6a8557')
  for(const dx of [-6,6])oval(ctx,dx,0,6,4.1,'#c76988')
  for(const dx of [-3,3])oval(ctx,dx,-3,4.5,5.2,'#e397aa')
  oval(ctx,0,-4,3,5.2,'#f5bcc6')
  oval(ctx,0,-1,3,1.8,'#f6d88d')
  ctx.restore()
}

const aimX=value=>58+value*2.52
const landingY=85
const flight=580

function lotusWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  state.aim??=50
  state.caught??=0
  state.sailingSince??=performance.now()
  const tool=slider(stage,say('Lotus aim','ตำแหน่งเล็งดอกบัว'),0,100)
  const controls=element(stage,'div',undefined,'workshop-tools')
  const aim=button(controls,say('Aim at boat','เล็งไปที่เรือ'),()=>{
    state.follow=!state.follow
    draw(performance.now())
  })
  const launch=button(controls,say('Toss lotus','โยนดอกบัว'),toss)
  launch.className='workshop-finish'
  let frame=0

  function boatX(now){
    if(state.stillAt!==undefined)return state.stillAt
    if(reduced)return 135+state.caught*60
    return 79+195*(1-Math.cos((now-state.sailingSince)*Math.PI*2/7800))/2
  }
  function canLand(x,now){return Math.abs(x-(boatX(now)+23))<=33}

  function draw(now){
    background(ctx,'#385668','#286b71')
    const x=boatX(now)
    const catchX=x+23
    ctx.fillStyle='#526c59'
    ctx.fillRect(0,13,width,29)
    polygon(ctx,[[0,43],[0,31],[48,23],[113,33],[153,28],[223,33],[300,25],[360,34],[360,44]],'#728361')
    for(let i=0;i<12;i++){
      const rippleX=(i*79+(reduced?0:now*.012))%width
      oval(ctx,rippleX,51+(i*31)%79,13+i%6,.8,'#86bac16b')
    }
    oval(ctx,x,105,65,6,'#a3c9bc6a')
    polygon(ctx,[[x-65,86],[x-45,91],[x+48,91],[x+65,84],[x+47,102],[x-45,102]],'#674039')
    outline(ctx,[[x-58,90],[x-42,95],[x+44,95],[x+58,91]],'#e6af5e',2)
    const canopy=x-21
    ctx.fillStyle='#b47f54'
    ctx.fillRect(canopy-14,58,28,29)
    ctx.fillStyle='#564346'
    ctx.fillRect(canopy-10,61,20,24)
    polygon(ctx,[[canopy-21,59],[canopy,43],[canopy+21,59]],'#d79c57')
    oval(ctx,canopy,74,4.3,3.7,'#e3b873')
    oval(ctx,canopy,68,2.4,3.4,'#edc98d')
    oval(ctx,catchX,landingY,20,5.7,'#8b694e')
    ctx.beginPath()
    ctx.ellipse(catchX,landingY,20,5.7,0,0,Math.PI*2)
    ctx.strokeStyle='#edba73'
    ctx.stroke()
    for(let i=0;i<state.caught;i++)lotus(ctx,catchX-6+i*13,85,.5)
    polygon(ctx,[[0,136],[70,131],[125,137],[200,132],[266,137],[360,131],[360,170],[0,170]],'#9b8463')
    outline(ctx,[[0,137],[70,132],[125,138],[200,133],[266,138],[360,132]],'#d0b389',2)
    if(state.caught<2){
      lotus(ctx,180,149,1.15)
      const aimAt=state.follow?boatX(now+flight)+23:aimX(state.aim)
      if(!state.shot){
        const marker=canLand(aimAt,now+flight)?'#fcdfa1':'#f3e6ba9a'
        ctx.setLineDash([3,4])
        outline(ctx,[[180,144],[aimAt,landingY]],marker,1.5)
        ctx.setLineDash([])
        oval(ctx,aimAt,landingY,4.6,2.4,marker)
      }
    }
    if(state.shot){
      const step=Math.min(1,Math.max(0,(now-state.shot.start)/flight))
      lotus(ctx,180+(state.shot.x-180)*step,141+(landingY-141)*step-47*Math.sin(step*Math.PI),.88)
    }
    if(state.splash&&now<state.splash.end)oval(ctx,state.splash.x,landingY+5,10,2.3,'#d0e4d888')
    tool.value=state.follow?Math.round((boatX(now+flight)+23-58)/2.52):state.aim
    const delta=aimX(state.aim)-(boatX(now+flight)+23)
    tool.setAttribute('aria-valuetext',state.follow?say('Tracking the boat','กำลังเล็งตามเรือ'):
      Math.abs(delta)<=33?say('Lined up with the boat','ตรงกับจุดรับบนเรือ'):
      delta<0?say('Move the aim right','เลื่อนไปทางขวา'):say('Move the aim left','เลื่อนไปทางซ้าย'))
    aim.setAttribute('aria-pressed',String(Boolean(state.follow)))
    tool.disabled=aim.disabled=launch.disabled=recorded||state.caught===2||Boolean(state.shot)
    tool.hidden=controls.hidden=recorded||state.caught===2
  }

  function tick(now){
    if(state.shot&&now>=state.shot.start+flight){
      const shot=state.shot
      state.shot=undefined
      if(canLand(shot.x,shot.start+flight)){
        const rest=boatX(shot.start+flight)
        state.caught++
        if(state.caught===2){
          state.stillAt=rest
          draw(now)
          finish()
          return
        }
        report(say('One lotus landed. Toss one more.','ดอกบัวลงเรือแล้วหนึ่งดอก โยนอีกหนึ่งดอก'))
      }else{
        state.splash={x:shot.x,end:now+450}
        report(say('That lotus landed in the canal. Try again.','ดอกบัวตกลงคลอง ลองโยนอีกครั้ง'))
      }
    }
    draw(now)
    if(!reduced)frame=requestAnimationFrame(tick)
  }
  function toss(){
    if(recorded||state.shot||state.caught===2)return
    const start=performance.now()
    state.shot={start,x:state.follow?boatX(start+flight)+23:aimX(state.aim)}
    if(reduced)tick(start+flight)
    else draw(start)
  }
  function moveAim(value){
    if(state.shot||state.caught===2)return
    state.follow=false
    state.aim=Math.max(0,Math.min(100,Math.round(value)))
    draw(performance.now())
  }
  tool.oninput=()=>moveAim(tool.valueAsNumber)
  if(!recorded)drag(canvas,{
    start:([x,y])=>!state.shot&&Math.abs(x-180)<=36&&y>=118,
    move:(previous,[x])=>moveAim((x-58)/2.52),
    end:([,y])=>{if(y<120)toss()},
  })
  draw(performance.now())
  if(!recorded&&!reduced)frame=requestAnimationFrame(tick)
  return {control:tool,destroy:()=>cancelAnimationFrame(frame)}
}

const sockets=[
  {at:[134,103],name:['Stern','ท้ายเรือ']},{at:[159,91],name:['Rear slope','ช่วงลาดท้าย']},
  {at:[185,74],name:['First crest','ยอดลายแรก']},{at:[211,94],name:['Middle','กลางเรือ']},
  {at:[236,91],name:['Front slope','ช่วงลาดหน้า']},{at:[261,68],name:['Second crest','ยอดลายที่สอง']},
  {at:[287,49],name:['Bow','หัวเรือ']},
]

function lamp(ctx,x,y,lit){
  if(lit)glow(ctx,x,y-4,15,'#ffc760bf')
  oval(ctx,x,y+2,5,2,'#805638')
  ctx.fillStyle='#e5bd78'
  ctx.fillRect(x-2,y-5,4,6)
  if(lit)oval(ctx,x,y-7,2.6,4.2,'#fff3ac')
}

function fireboatWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.lamps??=sockets.map(()=>false)
  const controls=element(stage,'div',undefined,'workshop-tools')
  const mount=button(controls,say('Mount frame','ติดโครงเรือ'),mountFrame)
  const slot=fieldSelect(controls,say('Lamp socket','ช่องวางประทีป'))
  sockets.forEach(({name},index)=>{element(slot,'option',say(...name)).value=index})
  const place=button(controls,say('Place lamp','วางประทีป'),()=>placeLamp(Number(slot.value)))
  const light=button(controls,say('Light boat','จุดประทีปบนเรือ'),()=>{
    if(!state.frame||!state.lamps.every(Boolean))return
    state.lit=true
    finish()
  })
  light.className='workshop-finish'
  let held,position

  function frameAt(x,y,scale){
    const pegs=sockets.map(({at:[sx,sy]})=>[x+(sx-211)*scale,y+(sy-105)*scale])
    outline(ctx,pegs,'#c09b65',2.1)
    for(const [px,py] of pegs)outline(ctx,[[px,y+6*scale],[px,py]],'#866b53',1.2)
  }
  function draw(){
    background(ctx,'#23334a','#173f47')
    ctx.fillStyle='#65513e'
    ctx.fillRect(20,27,75,120)
    for(let i=0;i<7;i++)oval(ctx,115+(i*42)%224,137+(i%3)*9,10+(i%4)*4,.7,'#809ea06e')
    if(state.lit){
      for(const {at:[x]} of sockets)oval(ctx,x,144,5,1.2,'#f0bd6285')
    }
    polygon(ctx,[[108,104],[132,113],[291,113],[318,100],[303,124],[126,124]],'#875339')
    outline(ctx,[[120,116],[299,116]],'#dbaf64',2.1)
    if(state.frame){
      frameAt(211,105,1)
      for(const [index,{at:[x,y]}] of sockets.entries()){
        if(state.lamps[index])lamp(ctx,x,y,state.lit)
        else{
          ctx.beginPath()
          ctx.arc(x,y,5.4,0,Math.PI*2)
          ctx.strokeStyle='#edc882'
          ctx.stroke()
        }
      }
    }else if(held!=='frame'){
      frameAt(57,85,.41)
      ctx.setLineDash([4,4])
      outline(ctx,[[133,103],[158,91],[185,74],[211,94],[236,91],[261,68],[287,49]],'#d3b58a',1.8)
      ctx.setLineDash([])
    }
    if(held==='frame')frameAt(...position,.65)
    else if(held==='lamp')lamp(ctx,...position,false)
    if(held!=='lamp'&&!state.lamps.every(Boolean))lamp(ctx,57,125,false)
    mount.hidden=state.frame
    slot.disabled=place.disabled=recorded||!state.frame||state.lamps.every(Boolean)
    for(const [i,option] of Array.from(slot.options).entries())option.disabled=state.lamps[i]
    if(state.lamps[Number(slot.value)]&&!state.lamps.every(Boolean))slot.value=state.lamps.indexOf(false)
    light.disabled=recorded||!state.lamps.every(Boolean)
    controls.hidden=recorded
  }
  function mountFrame(){
    if(recorded||state.frame)return
    const focused=document.activeElement===mount
    state.frame=true
    draw()
    report(say('Frame mounted. Fill the empty lamp sockets.','ติดโครงแล้ว วางประทีปลงในช่องว่าง'))
    if(focused)slot.focus()
  }
  function placeLamp(index){
    if(recorded||!state.frame||state.lamps[index])return
    const focused=document.activeElement===place
    state.lamps[index]=true
    draw()
    const count=state.lamps.filter(Boolean).length
    report(say(count+' of 7 lamps placed.','วางประทีปแล้ว '+count+' จาก 7 ดวง'))
    if(focused&&count===sockets.length)light.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(x<20||x>98||state.lit)return false
      if(!state.frame&&y>=29&&y<=89)held='frame'
      else if(state.frame&&y>=103&&y<=143&&!state.lamps.every(Boolean))held='lamp'
      else return false
      position=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const piece=held
      held=undefined
      if(piece==='frame'&&x>125&&x<304&&y>32&&y<119){mountFrame();return}
      if(piece==='lamp'){
        const at=sockets.findIndex(({at:[sx,sy]},index)=>!state.lamps[index]&&Math.hypot(x-sx,y-sy)<14)
        if(at>=0){placeLamp(at);return}
      }
      draw()
      report(say(piece==='frame'?'Set the frame above the hull.':'Try an empty lamp socket.',
        piece==='frame'?'วางโครงไว้เหนือลำเรือ':'ลองวางประทีปในช่องที่ยังว่าง'))
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:state.frame?slot:mount}
}

const paper=[
  {name:['Red','แดง'],color:'#e45c6e'},{name:['Gold','ทอง'],color:'#edb952'},
  {name:['Teal','เขียวอมฟ้า'],color:'#5dbba1'},{name:['Blue','น้ำเงิน'],color:'#6798de'},
]
const starNames=[['Top','แฉกบน'],['Upper right','แฉกขวาบน'],['Lower right','แฉกขวาล่าง'],
  ['Lower left','แฉกซ้ายล่าง'],['Upper left','แฉกซ้ายบน']]
const starCenter=[223,83]
const polar=(index,radius)=>{
  const angle=-Math.PI/2+Math.PI*2*index/5
  return [starCenter[0]+Math.cos(angle)*radius,starCenter[1]+Math.sin(angle)*radius]
}

function starWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.papers??=starNames.map(()=>null)
  state.colour??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const colour=fieldSelect(controls,say('Paper colour','สีกระดาษ'))
  const point=fieldSelect(controls,say('Star point','แฉกดาว'))
  paper.forEach(({name},index)=>{element(colour,'option',say(...name)).value=index})
  starNames.forEach((name,index)=>{element(point,'option',say(...name)).value=index})
  colour.value=state.colour
  colour.onchange=()=>{state.colour=Number(colour.value);draw()}
  const apply=button(controls,say('Apply paper','ติดกระดาษ'),()=>decorate(Number(point.value)))
  const light=button(controls,say('Switch on star','เปิดไฟดาว'),()=>{
    state.lit=true
    draw()
    report(say('The star is glowing. It’s ready for the procession.','ดาวสว่างแล้ว พร้อมเข้าขบวนแห่'))
    ready.focus({preventScroll:true})
  })
  light.className='workshop-finish'
  const ready=button(controls,say('Take to parade','นำไปเข้าขบวน'),finish)
  ready.className='workshop-finish'
  let held,position

  function draw(){
    background(ctx,'#2b3654','#292537')
    for(const [x,y,r] of [[113,25,1.5],[313,24,1.8],[330,59,1.3],[114,136,1.3],[305,141,1.5],[137,50,1.2]])
      oval(ctx,x,y,r,r,'#c5bad7')
    if(state.lit)glow(ctx,...starCenter,96,'#fdcd8d93')
    for(const [i] of starNames.entries()){
      const triangle=[starCenter,polar(i-.5,25),polar(i,66),polar(i+.5,25)]
      const paint=state.papers[i]===null?'#46536b':paper[state.papers[i]].color
      polygon(ctx,triangle,paint)
      outline(ctx,[...triangle,starCenter],state.lit?'#fff0ba':'#d7b586',state.lit?2.1:1.55)
      if(state.papers[i]===null)oval(ctx,...polar(i,42),2.4,2.4,'#f5d392')
    }
    const [x,y]=starCenter
    oval(ctx,x,y,12,12,state.lit?'#fff0b5':'#c0a67f')
    for(const [index,{color}] of paper.entries()){
      const py=34+index*33
      if(held!==index){
        ctx.fillStyle=color
        ctx.fillRect(38,py-10,39,20)
      }
      if(index===state.colour){
        ctx.strokeStyle='#f8d995'
        ctx.strokeRect(35,py-13,45,26)
      }
    }
    if(held!==undefined){
      ctx.fillStyle=paper[held].color
      ctx.fillRect(position[0]-13,position[1]-7,26,14)
    }
    apply.disabled=point.disabled=colour.disabled=recorded||Boolean(state.lit)
    colour.parentElement.hidden=point.parentElement.hidden=apply.hidden=Boolean(state.lit)
    light.hidden=Boolean(state.lit)
    light.disabled=recorded||state.papers.includes(null)
    ready.hidden=!state.lit
    ready.disabled=recorded
  }
  function decorate(index){
    if(recorded||state.lit)return
    state.papers[index]=state.colour
    const remaining=state.papers.indexOf(null)
    if(remaining>=0)point.value=remaining
    draw()
    const count=state.papers.filter(color=>color!==null).length
    report(say(count+' of 5 points covered.','ติดกระดาษแล้ว '+count+' จาก 5 แฉก'))
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.lit||x<30||x>84)return false
      const index=Math.round((y-34)/33)
      if(!paper[index]||Math.abs(y-34-index*33)>14)return false
      held=state.colour=index
      colour.value=index
      position=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      held=undefined
      const index=starNames.findIndex((name,i)=>{
        const [sx,sy]=polar(i,42)
        return Math.hypot(x-sx,y-sy)<=21
      })
      if(index>=0){decorate(index);return}
      draw()
      report(say('Drop the paper onto a star point.','วางกระดาษลงบนแฉกดาว'))
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:state.lit?ready:colour}
}

export const festivalWorkshops={toss:lotusWorkshop,fireboat:fireboatWorkshop,decorate:starWorkshop}
