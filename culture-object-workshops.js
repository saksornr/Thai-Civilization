import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const objectInstructions={
  'bamboo-sleeve':[
    'Weave around the ceramic pot. Drag the loose end above or below the next upright strip, or choose Over or Under. Alternate at every crossing and start each new row opposite the previous row.',
    'สานตอกรอบภาชนะเซรามิกโดยลากปลายตอกไปเหนือหรือใต้เส้นตั้งถัดไป หรือกดข้ามหรือลอด สานสลับกันทุกช่อง และเริ่มแต่ละแถวสลับจากแถวก่อน',
  ],
  'bridge-model':[
    'Build the railway exhibit by fitting the curved and straight steel spans to the outlined gaps above the Khwae Yai. Drag each span onto its supports, or select a span and a gap and choose Fit span.',
    'จัดแบบจำลองสะพานรถไฟโดยวางช่วงสะพานเหล็กแบบโค้งและแบบตรงลงในช่องเหนือแม่น้ำแควใหญ่ ลากชิ้นส่วนไปวางบนตอม่อ หรือเลือกชิ้นส่วนและช่องแล้วกดวางช่วงสะพาน',
  ],
  'chedi-cloth':[
    'Take turns moving the two ends of the cloth around the model chedi. Keep the holders close to the same stage of the wrap. Drag either holder along its side of the ring, or use the left and right sliders.',
    'ผลัดกันพาผู้ถือปลายผ้าแต่ละด้านเดินรอบองค์พระบรมธาตุจำลอง ให้ทั้งสองคนเดินคืบหน้าใกล้เคียงกัน ลากผู้ถือผ้าตามวงแหวนของแต่ละด้าน หรือใช้แถบเลื่อนซ้ายและขวา',
  ],
}

const ribs=[118,149,180,211,242]
const bands=[79,106,133]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))

function bambooWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.crossings??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const over=button(tools,say('Over','ข้าม'),()=>cross(true))
  const under=button(tools,say('Under','ลอด'),()=>cross(false))
  const tie=button(tools,say('Tuck the bamboo end','เก็บปลายตอก'),()=>{
    if(!complete()||recorded)return
    state.tucked=true
    finish()
  })
  tie.className='workshop-finish'
  const readout=element(stage,'p')
  const row=()=>Math.floor(state.crossings/ribs.length)
  const complete=()=>row()===bands.length
  const crossing=()=>state.crossings%ribs.length
  const column=(r,c)=>r%2?ribs.length-1-c:c
  const nextOver=(r,c)=>(r+c)%2===0
  const handle=()=>{
    const y=bands[row()], index=crossing()
    const dir=row()%2?-1:1
    return [ribs[column(row(),index)]-(index?20:29)*dir,y]
  }
  let held

  function draw(){
    backdrop(ctx,'bamboo')
    oval(ctx,180,152,105,14,'#2d453b')
    ctx.beginPath()
    ctx.moveTo(154,27)
    ctx.bezierCurveTo(146,53,109,56,95,90)
    ctx.bezierCurveTo(87,111,98,144,133,149)
    ctx.quadraticCurveTo(180,156,227,149)
    ctx.bezierCurveTo(262,144,273,111,265,90)
    ctx.bezierCurveTo(251,56,214,53,206,27)
    const glaze=ctx.createLinearGradient(95,0,265,0)
    glaze.addColorStop(0,'#4e8d83')
    glaze.addColorStop(.52,'#a0bd9e')
    glaze.addColorStop(1,'#52786e')
    ctx.fillStyle=glaze
    ctx.fill()
    oval(ctx,180,27,27,7,'#bad2b4')
    oval(ctx,180,27,23,4,'#3d6c67')
    for(const x of ribs){
      const neck=180+(x-180)*.3
      outline(ctx,[[neck,35],[x,70],[x,144],[180+(x-180)*.76,151]],'#d3a76f',4.5)
      outline(ctx,[[neck+1,35],[x+1,70],[x+1,145]],'#f3c989',.8)
    }
    for(const [r,y] of bands.entries()){
      const dir=r%2?-1:1
      for(let step=0;step<ribs.length;step++){
        const x=ribs[column(r,step)]
        if(r*ribs.length+step>=state.crossings){
          outline(ctx,[[x-14,y],[x+14,y]],'#395f586f',1)
          continue
        }
        outline(ctx,[[x-17,y],[x+17,y]],r%2?'#c38149':'#f0c487',7.5)
        if(!nextOver(r,step))outline(ctx,[[x,y-6],[x,y+6]],'#ddb077',4.5)
        outline(ctx,[[x-dir*14,y+1],[x-dir*5,y+1]],'#8d603d',.8)
      }
    }
    if(!complete()){
      const x=ribs[column(row(),crossing())],y=bands[row()]
      for(const offset of [-10,10])oval(ctx,x,y+offset,7,6,offset<0?'#f6d198':'#947d55')
      const [hx,hy]=handle()
      const end=held??[hx,hy]
      outline(ctx,[[hx+(row()%2?13:-13),hy],end],'#f0ca8b',4.2)
      oval(ctx,...end,5,4,'#f7dfa6')
    }else if(state.tucked){
      outline(ctx,[[240,132],[250,133],[249,138]],'#ca9761',3)
    }
    tools.hidden=recorded
    over.hidden=under.hidden=complete()
    tie.disabled=!complete()
    readout.textContent=complete()?say('All three rows woven.','สานครบสามแถวแล้ว'):
      say('Row '+(row()+1)+' of 3 · Crossing '+(crossing()+1)+' of 5',
        'แถว '+(row()+1)+' จาก 3 · ช่อง '+(crossing()+1)+' จาก 5')
  }
  function cross(onTop){
    if(complete()||recorded)return
    if(onTop!==nextOver(row(),crossing())){
      state.missed=true
      report(say('Alternate over and under. Start each new row opposite the previous row.',
        'สานข้ามและลอดสลับกัน เมื่อขึ้นแถวใหม่ให้เริ่มสลับจากแถวก่อน'))
      draw()
      return
    }
    state.crossings++
    draw()
    if(complete()){
      tie.focus()
      report(say('Tuck the end to finish the sleeve.','เก็บปลายตอกเพื่อให้ชิ้นงานเรียบร้อย'))
    }else{
      report(say(onTop?'Over. Go under the next strip.':'Under. Go over the next strip.',
        onTop?'ข้ามแล้ว ช่องถัดไปให้ลอด':'ลอดแล้ว ช่องถัดไปให้ข้าม'))
    }
  }
  if(!recorded)drag(canvas,{
    start(point){
      if(complete()||distance(point,handle())>25)return false
      held=point
      draw()
    },
    move(previous,next){held=next;draw()},
    end([x,y]){
      held=undefined
      const dx=x-ribs[column(row(),crossing())],dy=y-bands[row()]
      if(Math.abs(dx)<=16&&Math.abs(dy)>=5&&Math.abs(dy)<=19)cross(dy<0)
      else draw()
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:over}
}

const bridgeGaps=[
  {x:73,type:'arch',span:61,name:['Left bank','ฝั่งซ้าย']},
  {x:143,type:'truss',span:79,name:['Left middle','ช่วงกลางด้านซ้าย']},
  {x:222,type:'truss',span:79,name:['Right middle','ช่วงกลางด้านขวา']},
  {x:285,type:'arch',span:48,name:['Right bank','ฝั่งขวา']},
]
const bridgeParts=[2,0,3,1].map((gap,index)=>({...bridgeGaps[gap],home:48+index*88}))

function steelSpan(ctx,x,y,span,type,color){
  const l=x-span/2,r=x+span/2
  if(type==='arch'){
    ctx.beginPath()
    ctx.moveTo(l,y)
    ctx.quadraticCurveTo(x,y-42,r,y)
    ctx.lineWidth=2.2
    ctx.strokeStyle=color
    ctx.stroke()
  }else{
    outline(ctx,[[l,y],[l+10,y-18],[r-10,y-18],[r,y]],color,2.2)
  }
  outline(ctx,[[l,y],[r,y]],color,2.8)
  const crown=type==='arch'?17:18
  outline(ctx,[[l,y],[l+span*.24,y-crown],[x,y],[r-span*.24,y-crown],[r,y]],color,1.2)
  outline(ctx,[[l+span*.24,y],[x,y-(type==='arch'?20.5:18)],[r-span*.24,y]],color,.9)
}

function bridgeWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.spans??=Array(bridgeGaps.length).fill(null)
  const complete=()=>state.spans.every(index=>index!==null)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const piece=fieldSelect(tools,say('Steel span','ช่วงสะพานเหล็ก'))
  const slot=fieldSelect(tools,say('Bridge gap','ช่องสะพาน'))
  const fit=button(tools,say('Fit span','วางช่วงสะพาน'),()=>place(Number(piece.value),Number(slot.value)))
  const done=button(tools,say('Open bridge exhibit','เปิดนิทรรศการสะพาน'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const partName=part=>part.type==='truss'?say('Straight truss','โครงเหล็กตรง'):
    part.span>50?say('Wide arch','โค้งกว้าง'):say('Narrow arch','โค้งแคบ')
  for(const [i,span] of bridgeParts.entries())
    element(piece,'option',String(i+1)+' · '+partName(span)).value=i
  for(const [i,gap] of bridgeGaps.entries())
    element(slot,'option',say(...gap.name)+' · '+partName(gap)).value=i
  let held=-1,position

  function draw(){
    backdrop(ctx,'bridge')
    polygon(ctx,[[0,40],[41,49],[58,60],[39,92],[0,105]],'#74845f')
    polygon(ctx,[[309,62],[329,48],[360,50],[360,108],[326,91]],'#74845f')
    for(const [x,y] of [[76,108],[150,91],[179,107],[238,90],[280,101]])outline(ctx,[[x-16,y],[x+16,y]],'#a1b6a37f',1)
    for(const x of [42,103,182,261,309]){
      polygon(ctx,[[x-5,63],[x+5,63],[x+7,91],[x-7,91]],'#a49c8c')
      outline(ctx,[[x-8,63],[x+8,63]],'#cebf9a',2)
    }
    for(const [i,gap] of bridgeGaps.entries()){
      if(state.spans[i]===null)ctx.setLineDash([3,3])
      steelSpan(ctx,gap.x,62,gap.span,gap.type,state.spans[i]===null?'#e5c995':'#363e3b')
      ctx.setLineDash([])
    }
    if(complete())outline(ctx,[[33,66],[326,66]],'#c5b696',1.2)
    else{
      ctx.fillStyle='#e7d6aa'
      ctx.fillRect(0,118,360,52)
    }
    ctx.textAlign='center'
    ctx.font='bold 11px system-ui,sans-serif'
    for(const [i,span] of bridgeParts.entries()){
      if(state.spans.includes(i)||held===i)continue
      steelSpan(ctx,span.home,151,span.span*.78,span.type,'#4c4f49')
      ctx.fillStyle='#5a5245'
      ctx.fillText(i+1,span.home,165)
    }
    if(held>=0){
      const part=bridgeParts[held]
      steelSpan(ctx,...position,part.span,part.type,'#544b3f')
    }
    for(const option of piece.options)option.disabled=state.spans.includes(Number(option.value))
    for(const option of slot.options)option.disabled=state.spans[Number(option.value)]!==null
    for(const list of [piece,slot]){
      if(list.selectedOptions[0]?.disabled)list.value=[...list.options].find(option=>!option.disabled)?.value??''
    }
    piece.parentElement.hidden=slot.parentElement.hidden=fit.hidden=complete()
    done.disabled=!complete()
    tools.hidden=recorded
    caption.textContent=complete()?say('The four spans show how the bridge crosses the river.',
      'ช่วงสะพานทั้งสี่แสดงให้เห็นว่าสะพานพาดข้ามแม่น้ำอย่างไร'):
      say('Match each span to its shape and width.','เทียบรูปทรงและความกว้างของช่วงสะพานกับช่องวาง')
  }
  function place(part,gap){
    if(recorded||complete()||state.spans.includes(part))return
    const a=bridgeParts[part],b=bridgeGaps[gap]
    if(!a||!b||a.type!==b.type||a.span!==b.span||state.spans[gap]!==null){
      state.missed=true
      report(say('Try an open gap with the same shape and width.','ลองช่องว่างที่รูปทรงและความกว้างตรงกับชิ้นส่วน'))
      draw()
      return
    }
    state.spans[gap]=part
    draw()
    if(complete())done.focus()
    report(say('Span fitted to the supports.','วางช่วงสะพานลงบนตอม่อแล้ว'))
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=bridgeParts.findIndex((part,i)=>!state.spans.includes(i)&&Math.abs(x-part.home)<=42&&y>=123)
      if(held<0)return false
      position=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const part=held
      held=-1
      const gap=bridgeGaps.findIndex(item=>Math.abs(x-item.x)<item.span/2&&Math.abs(y-58)<=31)
      if(gap>=0)place(part,gap)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:piece}
}

const wrapCenter=[180,96], ringRadii=[98,55], slack=25
const wrapAngle=(side,value)=>Math.PI/2+(side===0?1:-1)*Math.PI*value/100
function wrapPoint(side,value){
  const angle=wrapAngle(side,value)
  return [wrapCenter[0]+Math.cos(angle)*ringRadii[0],wrapCenter[1]+Math.sin(angle)*ringRadii[1]]
}

function chediWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.holders??=[0,0]
  const tools=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const controls=[['Left cloth holder','ผู้ถือผ้าด้านซ้าย'],['Right cloth holder','ผู้ถือผ้าด้านขวา']].map((name,index)=>{
    const field=element(tools,'label',say(...name),'workshop-field')
    const input=slider(field,say(...name),0,100)
    input.step=5
    input.oninput=()=>moveHolder(index,input.valueAsNumber)
    return input
  })
  const complete=()=>state.holders.every(value=>value===100)
  const done=button(tools,say('Join the cloth ends','ประสานปลายผ้า'),()=>{
    if(!recorded&&complete()){
      state.joined=true
      finish()
    }
  })
  done.className='workshop-finish'
  const progress=element(stage,'p')
  let held=-1

  function strokeArc(index,value,color,width){
    const end=wrapAngle(index,value)
    ctx.beginPath()
    ctx.ellipse(...wrapCenter,...ringRadii,0,Math.PI/2,end,index===1)
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  function draw(){
    backdrop(ctx,'dawn')
    oval(ctx,180,103,132,63,'#9f9c82')
    oval(ctx,180,99,124,58,'#b7b394')
    ctx.setLineDash([4,5])
    for(const i of [0,1])strokeArc(i,100,'#776e59',1.4)
    ctx.setLineDash([])
    for(const [i,value] of state.holders.entries()){
      strokeArc(i,value,'#af733b',8)
      strokeArc(i,value,'#ebbb6e',5)
      if(state.joined)continue
      const [x,y]=wrapPoint(i,value)
      oval(ctx,x,y,7,5,i?'#846555':'#477d73')
      oval(ctx,x,y-7,4.5,4.5,'#efd29c')
    }
    oval(ctx,180,105,64,25,'#98947e')
    oval(ctx,180,101,61,21,'#ddd2ad')
    polygon(ctx,[[142,98],[218,98],[206,88],[199,72],[191,59],[184,41],[180,15],
      [176,41],[169,59],[161,72],[154,88]],'#eee3c6')
    oval(ctx,180,98,38,7,'#e1d4ae')
    for(let y=29;y<65;y+=6)outline(ctx,[[180-(y-19)/7,y],[180+(y-19)/7,y]],'#af9570',1.3)
    if(state.joined){
      outline(ctx,[[151,92],[169,96],[190,96],[209,92]],'#bf813c',7.5)
      oval(ctx,180,94,5,4,'#f7d685')
    }
    for(const [i,control] of controls.entries())control.value=state.holders[i]
    done.disabled=!complete()
    tools.hidden=recorded
    progress.textContent=complete()?say('The ends have met.','ปลายผ้าทั้งสองด้านมาถึงจุดนัดแล้ว'):
      say('Left '+state.holders[0]+'% · Right '+state.holders[1]+'%',
        'ซ้าย '+state.holders[0]+'% · ขวา '+state.holders[1]+'%')
  }
  function moveHolder(index,requested){
    if(recorded||complete())return
    const other=state.holders[1-index]
    const next=clamp(requested,Math.max(0,other-slack),Math.min(100,other+slack))
    if(next!==requested)report(say('Keep the ends together. Move the other holder to catch up.',
      'รักษาระยะของปลายผ้าทั้งสองด้าน พาผู้ถืออีกด้านเดินให้ทัน'))
    state.gap=Math.max(state.gap??0,Math.abs(next-other))
    state.holders[index]=next
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start(point){
      if(complete())return false
      const candidates=state.holders.map((value,i)=>distance(point,wrapPoint(i,value)))
      held=candidates[0]===candidates[1]?Number(point[0]>wrapCenter[0]):Number(candidates[1]<candidates[0])
      if(candidates[held]>23){held=-1;return false}
    },
    move(previous,[x,y]){
      if(held<0)return
      const side=held===0?1:-1
      const dx=side*(wrapCenter[0]-x)/ringRadii[0],dy=(y-wrapCenter[1])/ringRadii[1]
      if(dx<-.14||Math.hypot(dx,dy)<.42)return
      moveHolder(held,5*Math.round(Math.atan2(Math.max(0,dx),dy)/Math.PI*20))
    },
    end(){held=-1},
    cancel(){held=-1},
  })
  draw()
  return {control:controls[0]}
}

export const objectWorkshops={'bamboo-sleeve':bambooWorkshop,'bridge-model':bridgeWorkshop,'chedi-cloth':chediWorkshop}
