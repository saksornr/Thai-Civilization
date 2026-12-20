import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const ceremonyInstructions={
  'songkran-pour':[
    'Drag the bowl right until it is above the elder’s hands, then pull down slightly to tilt it. Hold the pour until the bar fills. You can also use the bowl position and tilt sliders.',
    'ลากขันไปทางขวาให้อยู่เหนือมือผู้ใหญ่ แล้วลากลงเล็กน้อยเพื่อเอียงขัน ค้างไว้ให้น้ำไหลจนแถบเต็ม หรือใช้แถบเลื่อนตำแหน่งขันและแถบเลื่อนเอียงขัน',
  ],
  'stone-mortar':[
    'Tap each chisel mark to chip away rough granite around the body. Then drag the chisel across the dotted path to hollow the bowl. You can also use Chip next edge and the chisel slider.',
    'แตะรอยสิ่วทีละจุดเพื่อสกัดหินส่วนเกินรอบตัวครก แล้วลากสิ่วตามแนวประเพื่อเซาะด้านใน หรือใช้ปุ่มสกัดขอบถัดไปและแถบเลื่อนสิ่ว',
  ],
  'nine-star-offerings':[
    'Drag each candle to its matching number on the nine-star display. With a keyboard, choose the candle and celestial sign, then press Place candle.',
    'ลากเทียนแต่ละเล่มไปวางให้ตรงกับหมายเลขบนถาดจัดแสดงดาวนพเคราะห์ ถ้าใช้แป้นพิมพ์ ให้เลือกเทียนและดาว แล้วกดวางเทียน',
  ],
}

const bowlTravel=164
const tiltTravel=28
const pourDuration=1050

function blessingWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.aim??=0
  state.tilt??=0
  state.poured??=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const tools=element(stage,'div',undefined,'workshop-tools')
  const [aim,tilt]=[['Bowl position','ตำแหน่งขัน'],['Bowl tilt','เอียงขัน']].map(name=>{
    const label=element(tools,'label',say(...name),'workshop-field')
    return slider(label,say(...name),0,100)
  })
  const meterLabel=element(stage,'label',say('Blessing pour','น้ำที่รดแล้ว'),'workshop-field')
  const progress=element(meterLabel,'progress')
  progress.max=100
  let grab,frame=0,lastTime=0
  const bowlX=()=>66+state.aim*bowlTravel/100
  const bowlY=()=>58+state.tilt*.22
  const eligible=()=>!recorded&&state.poured<1&&state.aim>=88&&state.tilt>=55

  function draw(now=0){
    const x=bowlX(),y=bowlY()
    backdrop(ctx,'garden')
    polygon(ctx,[[0,14],[49,9],[71,16],[154,11],[242,14],[300,9],[360,16],[360,22],[0,22]],'#a77f65')
    outline(ctx,[[21,22],[21,149]],'#b48d71',5)
    outline(ctx,[[339,22],[339,145]],'#b48d71',5)
    polygon(ctx,[[0,142],[59,137],[156,143],[236,135],[360,143],[360,170],[0,170]],'#879175')
    oval(ctx,242,147,53,11,'#6d665e')
    oval(ctx,242,145,49,8,'#b8a080')
    oval(ctx,242,144,43,5,'#81a7ac')
    polygon(ctx,[[286,103],[333,101],[336,139],[289,142],[271,131]],'#a66c5e')
    polygon(ctx,[[280,104],[297,103],[303,141],[288,143],[276,131]],'#e1b890')
    polygon(ctx,[[286,117],[272,108],[258,101],[232,102],[223,108],[229,111],
      [245,111],[255,119],[271,127]],'#d59976')
    polygon(ctx,[[293,128],[278,120],[260,113],[234,115],[225,119],[228,124],
      [250,125],[261,133],[276,136]],'#e6ad82')
    outline(ctx,[[230,119],[243,119],[250,122]],'#b17d66',1.4)
    outline(ctx,[[229,107],[243,107],[251,110]],'#ad745f',1.4)
    if(state.poured<1){
      ctx.save()
      ctx.setLineDash([3,4])
      outline(ctx,[[209,44],[241,44]],'#f8e0af',1.6)
      ctx.restore()
    }
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(state.tilt/140)
    polygon(ctx,[[-21,-3],[-16,9],[-8,14],[10,14],[18,7],[22,-3]],'#bab7a8')
    oval(ctx,0,-3,22,7,'#e1d5b6')
    oval(ctx,0,-4,18,4.3,'#849fac')
    oval(ctx,-7,-5,3.3,1.8,'#f7e5a8')
    oval(ctx,4,-4,2.6,1.5,'#dea892')
    outline(ctx,[[-14,7],[0,11],[13,7]],'#f5e0b5',1.2)
    ctx.restore()
    if(eligible()){
      outline(ctx,[[x+17,y+10],[x+19,99],[x+13,115]],'#b9e3de',2)
      for(let i=0;i<4;i++){
        const drip=reduced?i/4:(i/4+now/420)%1
        oval(ctx,x+16+3*drip,y+12+(111-y-12)*drip,1.6,2.8,'#e0faf0')
      }
      outline(ctx,[[239,127],[238,141]],'#b9e3de',1.4)
    }
    if(state.poured>0)oval(ctx,239,144,10+state.poured*11,2.1,'#b8d1ca')
    progress.value=Math.round(state.poured*100)
    aim.value=state.aim
    tilt.value=state.tilt
    aim.setAttribute('aria-valuetext',state.aim>=88?say('Above the hands','อยู่เหนือมือ'):
      say('Move toward the hands','เลื่อนไปทางมือผู้ใหญ่'))
    tilt.setAttribute('aria-valuetext',state.tilt>=55?say('Tilted to pour','เอียงขันเพื่อรินน้ำ'):
      say('Upright','ขันยังตั้งตรง'))
    aim.disabled=tilt.disabled=tools.hidden=recorded||state.poured===1
  }
  function tick(now){
    frame=0
    const elapsed=Math.max(0,Math.min(65,now-lastTime))
    if(state.aim<96)state.missed=true
    state.poured=Math.min(1,state.poured+elapsed/pourDuration)
    lastTime=now
    if(state.poured===1){
      state.tilt=0
      draw(now)
      finish()
      return
    }
    draw(now)
    frame=requestAnimationFrame(tick)
  }
  function update(){
    const now=performance.now()
    if(eligible()&&!frame){
      lastTime=now
      frame=requestAnimationFrame(tick)
      report(say('Hold the bowl steady while the water pours.','ถือขันให้นิ่งขณะที่น้ำไหล'))
    }else if(!eligible()&&frame){
      if(state.poured>0)state.missed=true
      cancelAnimationFrame(frame)
      frame=0
      report(say('Keep the bowl tilted above the hands to finish.','เอียงขันเหนือมือผู้ใหญ่ต่อจนเสร็จ'))
    }else if(!eligible()&&state.tilt>=55){
      report(say('Move the bowl above the elder’s hands.','เลื่อนขันไปเหนือมือผู้ใหญ่'))
    }
    draw(now)
  }
  aim.oninput=()=>{
    if(!grab)state.aim=aim.valueAsNumber
    update()
  }
  tilt.oninput=()=>{
    if(!grab)state.tilt=tilt.valueAsNumber
    update()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(Math.abs(x-bowlX())>30||Math.abs(y-bowlY())>24)return false
      grab={x,y,aim:state.aim,tilt:state.tilt}
    },
    move(previous,[x,y]){
      state.aim=Math.min(100,Math.max(0,Math.round(grab.aim+(x-grab.x)*100/bowlTravel)))
      state.tilt=Math.min(100,Math.max(0,Math.round(grab.tilt+(y-grab.y)*100/tiltTravel)))
      update()
    },
    end(){grab=undefined;state.tilt=0;update()},
    cancel(){grab=undefined;state.tilt=0;update()},
  })
  draw()
  return {control:aim,destroy:()=>cancelAnimationFrame(frame)}
}

const graniteChips=[
  {at:[139,68],points:[[125,76],[122,59],[145,48],[163,60],[158,82],[133,87]]},
  {at:[294,68],points:[[275,64],[288,49],[310,56],[313,76],[301,89],[281,83]]},
  {at:[153,123],points:[[137,112],[154,106],[170,116],[170,141],[150,145],[135,134]]},
  {at:[280,123],points:[[265,111],[286,108],[298,118],[295,136],[277,145],[262,136]]},
]
const cutStart=168
const cutTravel=96

function mortarWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.chipped??=graniteChips.map(()=>false)
  state.hollow??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const edge=fieldSelect(tools,say('Corner','มุม'))
  for(const [i,label] of [['Upper left','บนซ้าย'],['Upper right','บนขวา'],['Lower left','ล่างซ้าย'],['Lower right','ล่างขวา']].entries())
    element(edge,'option',say(...label)).value=i
  const chip=button(tools,say('Chip next edge','สกัดขอบถัดไป'),()=>knock(Number(edge.value)))
  const chisel=slider(tools,say('Hollow the bowl','เซาะด้านในครก'),0,100)
  const done=button(tools,say('Finish mortar','สกัดครกเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  const stone=new Path2D('M146 78 L132 79 Q118 94 143 101 Q151 124 174 138 H257 Q283 125 290 101 Q312 97 302 80 L288 78 Q279 48 216 46 Q155 48 146 78 Z')
  let mark=-1,hollowing=false,grabX,from
  const tipX=()=>cutStart+cutTravel*state.hollow/100

  function draw(){
    const trimmed=state.chipped.every(Boolean)
    const complete=state.hollow===100
    backdrop(ctx,'stone')
    outline(ctx,[[0,45],[360,45]],'#9ca59690',2)
    polygon(ctx,[[11,127],[338,127],[356,150],[0,150]],'#b28c68')
    outline(ctx,[[0,150],[360,150]],'#70594c',2)
    oval(ctx,214,145,88,7,'#675a56')
    const shade=ctx.createLinearGradient(145,66,275,139)
    shade.addColorStop(0,'#bab9a9')
    shade.addColorStop(1,'#777d76')
    ctx.fillStyle=shade
    ctx.fill(stone)
    ctx.save()
    ctx.clip(stone)
    for(let i=0;i<134;i++)
      oval(ctx,124+(i*47)%182,51+(i*23)%90,1+i%3*.28,.85,i%3?'#696f68a0':'#ede0caa0')
    ctx.restore()
    oval(ctx,216,69,66,22,'#c7c4af')
    oval(ctx,216,68,58,16,'#a1a69a')
    if(state.hollow>0){
      ctx.save()
      ctx.beginPath()
      ctx.rect(149,43,151*state.hollow/100,62)
      ctx.clip()
      oval(ctx,216,68,54,14,'#626f6d')
      oval(ctx,217,73,42,8,'#89958c')
      oval(ctx,216,77,30,3.2,'#989e90')
      ctx.restore()
    }
    for(const [i,{at:[x,y],points}] of graniteChips.entries()){
      if(state.chipped[i])continue
      polygon(ctx,points,i%2?'#81857a':'#939587')
      outline(ctx,[...points,points[0]],'#c3b597',1.3)
      outline(ctx,[[x-5,y+3],[x+5,y-3]],'#ffe0a0',2.2)
      oval(ctx,x,y,1.65,1.65,'#f9db9e')
    }
    const toolX=trimmed&&!complete?tipX():74
    const toolY=trimmed&&!complete?68:116
    if(trimmed&&!complete){
      ctx.setLineDash([3,4])
      outline(ctx,[[toolX,68],[264,68]],'#f4e3ad',1.7)
      ctx.setLineDash([])
      oval(ctx,toolX,68,3.4,2.1,'#fff1b7')
    }
    if(!complete){
      outline(ctx,[[toolX,toolY],[toolX-13,toolY-21]],'#d8c6a9',3.6)
      outline(ctx,[[toolX-10,toolY-17],[toolX-26,toolY-39]],'#865e49',7)
    }
    chip.hidden=trimmed
    edge.parentElement.hidden=trimmed
    for(const option of edge.options)option.disabled=state.chipped[Number(option.value)]
    if(!trimmed&&state.chipped[Number(edge.value)])edge.value=state.chipped.indexOf(false)
    chip.disabled=recorded||trimmed
    chisel.hidden=!trimmed||complete
    chisel.disabled=recorded||!trimmed||complete
    chisel.value=state.hollow
    chisel.setAttribute('aria-valuetext',say(state.hollow+'% hollowed','เซาะแล้ว '+state.hollow+'%'))
    done.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function knock(index){
    if(recorded||hollowing||mark>=0||index<0||state.chipped[index])return
    const focused=document.activeElement===chip
    state.order=(state.order??'')+index
    state.chipped[index]=true
    draw()
    const count=state.chipped.filter(Boolean).length
    if(count===graniteChips.length){
      report(say('The body is shaped. Follow the dotted path to hollow it.','ได้รูปทรงครกแล้ว ลากสิ่วตามแนวประเพื่อเซาะด้านใน'))
      if(focused)chisel.focus()
    }else report(say(count+' of 4 edges shaped.','สกัดขอบแล้ว '+count+' จาก 4 ด้าน'))
  }
  function hollow(amount){
    if(recorded||state.hollow===100)return
    const focused=document.activeElement===chisel
    state.hollow=Math.min(100,Math.max(state.hollow,Math.round(amount)))
    draw()
    if(state.hollow===100){
      report(say('The stone bowl is hollowed.','เซาะด้านในครกเรียบร้อยแล้ว'))
      if(focused)done.focus()
    }
  }
  chisel.oninput=()=>{
    if(!hollowing&&state.chipped.every(Boolean))hollow(chisel.valueAsNumber)
    else chisel.value=state.hollow
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.chipped.every(Boolean)){
        if(state.hollow===100||Math.abs(x-tipX())>24||Math.abs(y-68)>25)return false
        hollowing=true
        grabX=x
        from=state.hollow
      }else{
        mark=graniteChips.findIndex(({at:[a,b]},i)=>!state.chipped[i]&&Math.hypot(x-a,y-b)<21)
        if(mark<0)return false
      }
    },
    move(previous,[x,y]){
      if(hollowing&&Math.abs(y-68)<24)hollow(from+(x-grabX)*100/cutTravel)
    },
    end([x,y]){
      const index=mark
      mark=-1
      hollowing=false
      if(index>=0){
        const [a,b]=graniteChips[index].at
        if(Math.hypot(x-a,y-b)<23)knock(index)
      }
    },
    cancel(){mark=-1;hollowing=false},
  })
  draw()
  return {control:chip}
}

const celestialSigns=[
  ['Sun','พระอาทิตย์'],['Moon','พระจันทร์'],['Mars','พระอังคาร'],
  ['Mercury','พระพุธ'],['Jupiter','พระพฤหัสบดี'],['Venus','พระศุกร์'],
  ['Saturn','พระเสาร์'],['Rahu','พระราหู'],['Ketu','พระเกตุ'],
]
const supplyPosition=i=>[30+i%3*38,52+Math.floor(i/3)*43]
const displayPosition=i=>[184+i%3*58,52+Math.floor(i/3)*43]

function numberedCandle(ctx,x,y,index){
  oval(ctx,x,y+8,9,3,'#a4684e')
  outline(ctx,[[x,y+6],[x,y-7]],'#e5bd7d',7.2)
  outline(ctx,[[x,y-9],[x,y-12]],'#584648',1.5)
  ctx.fillStyle='#ffebbc'
  ctx.font='bold 10px system-ui, sans-serif'
  ctx.textAlign='center'
  ctx.fillText(index+1,x,y+21)
}

function starWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.placed??=celestialSigns.map(()=>false)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const candles=fieldSelect(tools,say('Offering candle','เทียนบูชา'))
  const signs=fieldSelect(tools,say('Celestial sign','ดาวนพเคราะห์'))
  for(const [i,name] of celestialSigns.entries()){
    element(candles,'option',say('Candle '+(i+1),'เทียนหมายเลข '+(i+1))).value=i
    element(signs,'option',(i+1)+' · '+say(...name)).value=i
  }
  const place=button(tools,say('Place candle','วางเทียน'),()=>setCandle(Number(candles.value),Number(signs.value)))
  const done=button(tools,say('Finish display','จัดเครื่องบูชาเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held=-1,position

  function draw(){
    backdrop(ctx,'night-craft')
    ctx.fillStyle='#735556'
    ctx.fillRect(11,27,116,132)
    ctx.fillStyle='#993e49'
    ctx.fillRect(143,26,199,133)
    outline(ctx,[[146,28],[338,28],[338,156],[146,156],[146,28]],'#d59e69',2)
    for(const y of [32,74,118,153])outline(ctx,[[150,y],[335,y]],'#be785c',.8)
    outline(ctx,[[134,4],[134,13]],'#d5ac78',1.9)
    oval(ctx,134,22,10,9,'#e8946e')
    outline(ctx,[[129,14],[139,14]],'#f4c387',1.5)
    outline(ctx,[[134,30],[134,37]],'#db945f',1.6)
    for(let i=0;i<celestialSigns.length;i++){
      const [a,b]=supplyPosition(i)
      const [x,y]=displayPosition(i)
      if(state.placed[i])numberedCandle(ctx,x,y,i)
      else{
        if(held!==i)numberedCandle(ctx,a,b,i)
        oval(ctx,x,y,13,8,held===i?'#f0bc78':'#b36758')
        ctx.fillStyle=held===i?'#504044':'#ffe6b5'
        ctx.font='bold 11px system-ui, sans-serif'
        ctx.textAlign='center'
        ctx.fillText(i+1,x,y+4)
      }
    }
    if(held>=0)numberedCandle(ctx,...position,held)
    const next=state.placed.indexOf(false)
    for(const list of [candles,signs]){
      for(const [i,option] of Array.from(list.options).entries())option.disabled=state.placed[i]
      if(next>=0&&state.placed[Number(list.value)])list.value=next
      list.parentElement.hidden=next<0
      list.disabled=recorded||next<0
    }
    place.hidden=next<0
    place.disabled=recorded||next<0
    done.disabled=recorded||next>=0
    tools.hidden=recorded
  }
  function setCandle(index,destination){
    if(recorded||held>=0||state.placed[index])return
    if(index!==destination){
      state.missed=true
      report(say('Choose the same number as the candle.','เลือกตำแหน่งที่มีหมายเลขตรงกับเทียน'))
      return
    }
    const focused=document.activeElement===place
    state.placed[index]=true
    draw()
    const count=state.placed.filter(Boolean).length
    report(say(count+' of 9 candles arranged.','จัดเทียนแล้ว '+count+' จาก 9 เล่ม'))
    if(focused&&count===celestialSigns.length)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=celestialSigns.findIndex((_,i)=>{
        const [a,b]=supplyPosition(i)
        return !state.placed[i]&&Math.abs(x-a)<17&&Math.abs(y-b)<19
      })
      if(held<0)return false
      position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const index=held
      held=-1
      draw()
      const destination=celestialSigns.findIndex((_,i)=>{
        const [a,b]=displayPosition(i)
        return Math.abs(x-a)<23&&Math.abs(y-b)<19
      })
      setCandle(index,destination)
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:candles}
}

export const ceremonyWorkshops={
  'songkran-pour':blessingWorkshop,
  'stone-mortar':mortarWorkshop,
  'nine-star-offerings':starWorkshop,
}
