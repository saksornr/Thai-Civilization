import { workshopPalette } from './mastery.js'
import { backdrop } from './workshop-scenery.js'
import { festivalInstructions, festivalWorkshops } from './culture-festival-workshops.js'
import { studio } from './festival-illustration.js'
import { regionalInstructions, regionalWorkshops } from './culture-regional-workshops.js'
import { localInstructions, localWorkshops } from './culture-local-workshops.js'
import { templeInstructions, templeWorkshops } from './culture-temple-workshops.js'
import { foodInstructions, foodWorkshops } from './culture-food-workshops.js'
import { heritageInstructions, heritageWorkshops } from './culture-heritage-workshops.js'
import { ceremonyInstructions, ceremonyWorkshops } from './culture-ceremony-workshops.js'
import { riverInstructions, riverWorkshop } from './culture-river-workshop.js'
import { viewInstructions, viewWorkshops } from './culture-view-workshops.js'
import { objectInstructions, objectWorkshops } from './culture-object-workshops.js'
import { storyInstructions, storyWorkshops } from './culture-story-workshops.js'
import { marketInstructions, marketWorkshops } from './culture-market-workshops.js'
import { processionInstructions, processionWorkshops } from './culture-procession-workshops.js'
import { architectureInstructions, architectureWorkshops } from './culture-architecture-workshops.js'
import { handcraftInstructions, handcraftWorkshops } from './culture-handcraft-workshops.js'
import { fairInstructions, fairWorkshops } from './culture-fair-workshops.js'
import { journeyInstructions, journeyWorkshops } from './culture-journey-workshops.js'
import { button, drag, element, height, nearSegment, outline, oval, polygon, slider, width } from './culture-workshop-ui.js'

const translate=(pair,thai)=>pair[thai?1:0]

const instructions={
  ...festivalInstructions,
  ...regionalInstructions,
  ...localInstructions,
  ...templeInstructions,
  ...foodInstructions,
  ...heritageInstructions,
  ...ceremonyInstructions,
  'river-pilot':riverInstructions,
  ...viewInstructions,
  ...objectInstructions,
  ...storyInstructions,
  ...marketInstructions,
  ...processionInstructions,
  ...architectureInstructions,
  ...handcraftInstructions,
  ...fairInstructions,
  ...journeyInstructions,
  paint:['Pick a colour and brush across the hat, eye surround, and mouth. With a keyboard, pick a colour and an area, then choose Paint.',
    'เลือกสีแล้วลากพู่กันระบายที่หวด รอบดวงตา และปาก ถ้าใช้แป้นพิมพ์ ให้เลือกสีและส่วนที่จะระบาย แล้วกดระบายสี'],
  carve:['Start at the bright dot and drag the chisel along each dotted lotus outline. You can also use the chisel slider.',
    'เริ่มที่จุดสว่างแล้วลากสิ่วตามเส้นประของดอกบัวทีละกลีบ หรือใช้แถบเลื่อนสิ่ว'],
  shape:['Drag the clay’s edge in or out to match the dashed outline at the foot, belly, and rim. With the slider, adjust the width and choose Set shape.',
    'ลากขอบดินเข้าหรือออกให้ตรงกับเส้นประที่ฐาน ท้องหม้อ และปากหม้อ ถ้าใช้แถบเลื่อน ให้ปรับความกว้างแล้วกดยืนยันรูปทรง'],
  lace:['Start at the bright dot and pull the strip clockwise around the brim, following the guide holes. With a keyboard, choose Lace next section.',
    'เริ่มที่จุดสว่างแล้วลากเส้นร้อยตามรูรอบปีกงอบตามเข็มนาฬิกา ถ้าใช้แป้นพิมพ์ ให้กดร้อยส่วนถัดไป'],
  dye:['Lower the cloth into the vat, then lift it all the way up to air. Make two dips and watch the cloth turn blue. You can also use the slider.',
    'ลากผ้าลงจุ่มในหม้อย้อม แล้วยกขึ้นจนสุดให้สัมผัสอากาศ จุ่มสองรอบแล้วดูผ้าเปลี่ยนเป็นสีน้ำเงิน หรือใช้แถบเลื่อน'],
  straw:['Drag each straw bundle from the tray to its matching outline on the bird. With a keyboard, choose a bundle and a frame section, then select Tie bundle.',
    'ลากฟางแต่ละมัดจากถาดไปวางที่ส่วนที่ตรงกันบนโครงนก ถ้าใช้แป้นพิมพ์ ให้เลือกมัดฟางและส่วนของโครง แล้วกดมัดฟางเข้ากับโครง'],
}

export const workshopInstruction=(kind,thai)=>instructions[kind]&&translate(instructions[kind],thai)

const maskParts=[
  {name:['Woven hat','หวด'], path:'M119 13 Q180 4 241 13 L222 58 Q180 69 138 58 Z'},
  {name:['Eye surround','รอบดวงตา'], path:'M138 57 Q180 64 222 57 L225 92 Q205 111 180 104 Q153 111 135 92 Z'},
  {name:['Mouth','ปาก'], path:'M135 91 Q155 108 180 103 Q205 108 225 91 Q220 128 196 151 L180 161 L164 151 Q140 128 135 91 Z'},
]
const palette=workshopPalette('paint')

function maskWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.colour??=0
  state.painted??=maskParts.map(()=>({coverage:0,strokes:[]}))
  const paths=maskParts.map(part=>new Path2D(part.path))
  const colours=element(stage,'div',undefined,'workshop-tools')
  colours.setAttribute('role','group')
  colours.setAttribute('aria-label',say('Paint colours','สีสำหรับระบาย'))
  const swatches=palette.map(({color,name},index)=>{
    const control=button(colours,say(...name),()=>{state.colour=index;render()})
    const chip=document.createElement('i')
    chip.setAttribute('aria-hidden','true')
    chip.style.background=color
    control.prepend(chip)
    return control
  })
  const controls=element(stage,'div',undefined,'workshop-tools')
  const area=element(controls,'select')
  area.setAttribute('aria-label',say('Mask area','ส่วนของหน้ากาก'))
  maskParts.forEach(({name},index)=>{element(area,'option',say(...name)).value=index})
  area.value=state.area??0
  area.onchange=()=>{state.area=Number(area.value)}
  const apply=button(controls,say('Paint area','ระบายสีส่วนนี้'),()=>fill(Number(area.value)))
  const done=button(controls,say('Finish mask','ลงสีเสร็จแล้ว'),finish)
  done.className='workshop-finish'

  function fill(index){
    const section=state.painted[index]
    section.colour=state.colour
    section.coverage=0
    section.strokes=[]
    const count=state.painted.filter(part=>part.colour!==undefined).length
    report(say(count+' of 3 areas painted.','ระบายสีแล้ว '+count+' จาก 3 ส่วน'))
    render()
  }

  function render(){
    studio(ctx,'mask')
    oval(ctx,180,160,36,4,'#321c2477')
    for(const path of paths){
      ctx.save()
      ctx.translate(2,3)
      ctx.fillStyle='#210f1680'
      ctx.fill(path)
      ctx.restore()
    }
    for(const [index,path] of paths.entries()){
      const part=state.painted[index]
      ctx.fillStyle=part.colour===undefined?['#af865c','#dfcbb0','#c4ad8a'][index]:palette[part.colour].color
      ctx.fill(path)
      ctx.save()
      ctx.clip(path)
      for(const stroke of part.strokes)outline(ctx,[stroke.start,stroke.end],palette[stroke.colour].color,12)
      if(index===0){
        for(let at=108;at<260;at+=7){
          outline(ctx,[[at,6],[at+22,66]],'#3e292e52',1)
          outline(ctx,[[at+22,6],[at,66]],'#f6d0955b',1)
        }
        outline(ctx,[[116,46],[180,59],[245,46]],'#f4da98',4)
        outline(ctx,[[116,42],[180,55],[245,42]],'#63302a',1.4)
        for(let i=-3;i<=3;i++){
          const x=180+i*13,y=43-Math.abs(i)*2.5
          polygon(ctx,[[x,y-6],[x+4,y],[x,y+6],[x-4,y]],'#ffe4a0')
          oval(ctx,x,y,1.8,2.2,'#913d31')
        }
      }
      if(index===1){
        outline(ctx,[[138,75],[153,73],[176,86],[156,81],[139,83]],'#4e302d',5)
        outline(ctx,[[222,75],[207,73],[184,86],[204,81],[221,83]],'#4e302d',5)
        oval(ctx,157,88,10,3.5,'#251c24')
        oval(ctx,203,88,10,3.5,'#251c24')
        for(const side of [-1,1]){
          oval(ctx,178+side*23,87,1.7,1.3,'#fff1c4')
          outline(ctx,[[180+side*15,93],[180+side*25,95],[180+side*35,91]],'#ffd883',1.6)
        }
      }
      if(index===2){
        ctx.fillStyle='#442535'
        ctx.fill(new Path2D('M141 104 Q180 142 219 104 Q217 128 180 146 Q144 128 141 104 Z'))
        for(const x of [152,160,169,191,200,208]){
          oval(ctx,x,114+(27-Math.abs(x-180))*.5,3.3,6,'#fff1cf')
        }
      }
      ctx.restore()
      ctx.strokeStyle='#35242a'
      ctx.lineWidth=2.2
      ctx.stroke(path)
    }
    ctx.fillStyle='#a65d37'
    ctx.fill(new Path2D('M177 83 Q184 79 187 87 L190 140 Q199 152 185 157 L181 149 Z'))
    outline(ctx,[[181,87],[184,139],[188,151]],'#e8b97a',2)
    const complete=state.painted.every(part=>part.colour!==undefined)
    done.disabled=recorded||!complete
    area.disabled=apply.disabled=recorded
    for(const [index,control] of swatches.entries()){
      control.setAttribute('aria-pressed',String(index===state.colour))
      control.disabled=recorded
    }
  }

  function region([x,y]){
    if(x<128||x>232||y<10||y>154)return -1
    return y<58?0:y<101?1:2
  }

  if(!recorded)drag(canvas,{
    start:position=>region(position)>=0,
    move(start,end){
      const index=region(end)
      if(index<0||region(start)!==index)return
      const part=state.painted[index]
      if(part.brush!==state.colour){
        part.brush=state.colour
        part.coverage=0
      }
      if(part.strokes.length===240)part.strokes.shift()
      part.strokes.push({start,end,colour:state.colour})
      part.coverage+=Math.hypot(end[0]-start[0],end[1]-start[1])
      if(part.colour!==state.colour&&part.coverage>=22){fill(index);return}
      render()
    },
  })
  render()
  return {control:swatches[state.colour]}
}

const lotus=[
  [[180,141],[171,127],[163,113],[161,101],[162,87],[170,70],[180,57],[190,70],[198,87],[199,101],[197,113],[189,127],[180,141]],
  [[174,142],[159,138],[144,133],[132,124],[121,113],[115,100],[111,85],[125,90],[140,99],[153,111],[165,126],[174,142]],
  [[186,142],[201,138],[216,133],[228,124],[239,113],[245,100],[249,85],[235,90],[220,99],[207,111],[195,126],[186,142]],
]

function candleWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.lines??=0
  state.cut??=0
  const tool=slider(stage,say('Chisel position','ตำแหน่งสิ่ว'),0,lotus[0].length)
  const done=button(stage,say('Finish carving','แกะสลักเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  function render(){
    backdrop(ctx,'wax')
    const wax=ctx.createLinearGradient(83,0,276,0)
    wax.addColorStop(0,'#a96129')
    wax.addColorStop(.32,'#e6a443')
    wax.addColorStop(.65,'#f6c36b')
    wax.addColorStop(1,'#b77431')
    ctx.fillStyle=wax
    ctx.fill(new Path2D('M82 151 L96 144 L98 59 Q100 45 119 43 L128 35 L145 35 L152 28 L167 28 L172 21 L180 17 L188 21 L193 28 L208 28 L215 35 L232 35 L241 43 Q260 45 262 59 L264 144 L278 151 L278 160 L82 160 Z'))
    for(const y of [46,151,155])outline(ctx,[[97,y],[263,y]],'#f3c472',2)
    for(const x of [105,255])outline(ctx,[[x,54],[x,140]],'#ca8a3f',2)
    for(const [index,points] of lotus.entries()){
      if(index===state.lines){
        ctx.setLineDash([3,4])
        outline(ctx,points,'#794c32',1.7)
        ctx.setLineDash([])
        const [x,y]=points[state.cut]
        oval(ctx,x,y,3.3,3.3,'#fff2c9')
        outline(ctx,[[x+7,y-6],[x+18,y-17]],'#69492f',4)
        outline(ctx,[[x+2,y-2],[x+8,y-8]],'#fff3d1',1.6)
      }
      const carved=index<state.lines?points:index===state.lines?points.slice(0,state.cut):[]
      outline(ctx,carved,'#a05a32',3.3)
      outline(ctx,carved.map(([x,y])=>[x+.6,y+.8]),'#ffda8b',1.35)
    }
    tool.max=lotus[state.lines]?.length??lotus.at(-1).length
    tool.value=state.lines===lotus.length?tool.max:state.cut
    tool.disabled=recorded||state.lines===lotus.length
    tool.hidden=tool.disabled
    tool.setAttribute('aria-valuetext',say(state.lines+' of 3 lotus outlines carved.','แกะลายกลีบบัวแล้ว '+state.lines+' จาก 3 กลีบ'))
    done.disabled=recorded||state.lines<lotus.length
  }
  function advance(count){
    if(state.lines===lotus.length)return
    const hadFocus=document.activeElement===tool
    state.cut=Math.max(state.cut,count)
    if(state.cut===lotus[state.lines].length){
      state.lines++
      state.cut=0
      report(say(state.lines+' of 3 lotus outlines carved.','แกะลายกลีบบัวแล้ว '+state.lines+' จาก 3 กลีบ'))
    }
    render()
    if(state.lines===lotus.length&&hadFocus)done.focus()
  }
  function trace(previous,next){
    const points=lotus[state.lines]
    if(!points)return
    let count=state.cut
    while(count<points.length&&nearSegment(points[count],previous,next))count++
    if(count>state.cut)advance(count)
  }
  if(!recorded)drag(canvas,{start:point=>{trace(point,point)},move:trace})
  tool.oninput=()=>advance(tool.valueAsNumber)
  render()
  return {control:tool}
}

const bands=[
  {y:124,width:34,name:['Foot','ฐานหม้อ']},
  {y:89,width:67,name:['Belly','ท้องหม้อ']},
  {y:46,width:30,name:['Rim','ปากหม้อ']},
]

function potWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.band??=0
  state.radii??=[43,44,44]
  const tool=slider(stage,say('Clay width','ความกว้างของดิน'),22,82)
  const controls=element(stage,'div',undefined,'workshop-tools')
  const part=element(controls,'span')
  const setShape=button(controls,say('Set shape','ยืนยันรูปทรง'),commit)
  const middle=180
  const close=()=>Math.abs(state.radii[state.band]-bands[state.band]?.width)<=4

  function render(){
    backdrop(ctx,'pottery')
    oval(ctx,180,152,110,9,'#141d23')
    oval(ctx,180,145,100,12,'#7f6753')
    oval(ctx,180,143,95,8,'#a2886b')
    oval(ctx,180,142,79,6,'#79604b')
    const [foot,belly,rim]=state.radii
    const right=n=>middle+n
    const left=n=>middle-n
    const body=ctx.createLinearGradient(105,0,259,0)
    body.addColorStop(0,'#8d4c37')
    body.addColorStop(.36,'#c78458')
    body.addColorStop(.65,'#d29469')
    body.addColorStop(1,'#804737')
    ctx.fillStyle=body
    ctx.fill(new Path2D(
      `M${left(rim)} 46 C${left(rim*.75)} 62 ${left(belly)} 61 ${left(belly)} 89 Q${left(belly)} 113 ${left(foot)} 124 L${left(foot*.91)} 137 Q180 148 ${right(foot*.91)} 137 L${right(foot)} 124 Q${right(belly)} 113 ${right(belly)} 89 C${right(belly)} 61 ${right(rim*.75)} 62 ${right(rim)} 46 Z`))
    oval(ctx,180,46,rim,8.5,'#dca17b')
    oval(ctx,180,46,Math.max(17,rim-6),5.5,'#63372e')
    oval(ctx,180,89,belly-2,.7,'#f7c09286')
    oval(ctx,180,94,belly-2,.7,'#77473686')
    oval(ctx,180,124,foot-2,1.2,'#8a503c')
    const band=bands[state.band]
    if(band){
      for(const side of [-1,1]){
        const edge=middle+band.width*side
        const hand=middle+state.radii[state.band]*side
        ctx.setLineDash([3,3])
        outline(ctx,[[edge,band.y-11],[edge,band.y+11]],'#ffe5a9',2)
        ctx.setLineDash([])
        oval(ctx,hand,band.y,4,4,close()?'#e0e6a0':'#fff1bf')
      }
    }
    part.textContent=band?say(...band.name):say('Pot shaped.','ขึ้นรูปหม้อเสร็จแล้ว')
    tool.value=state.radii[state.band]??state.radii.at(-1)
    tool.disabled=recorded||!band
    tool.hidden=setShape.hidden=tool.disabled
    tool.setAttribute('aria-valuetext',band?say(
      band.name[0]+(close()?' matches.':state.radii[state.band]<band.width?' is too narrow.':' is too wide.'),
      band.name[1]+(close()?'ตรงกับเส้นประแล้ว':state.radii[state.band]<band.width?'แคบไป':'กว้างไป')):say('Pot shaped.','ขึ้นรูปหม้อเสร็จแล้ว'))
    setShape.disabled=recorded||!close()
  }
  function shape(value){
    if(!bands[state.band])return
    state.radii[state.band]=Math.round(Math.max(22,Math.min(82,value)))
    render()
  }
  function commit(){
    if(!close())return
    state.error=Math.max(state.error??0,Math.abs(state.radii[state.band]-bands[state.band].width))
    state.radii[state.band]=bands[state.band].width
    state.band++
    if(state.band===bands.length){finish();return}
    report(say('Now shape the '+bands[state.band].name[0].toLowerCase()+'.','ต่อไปขึ้นรูป'+bands[state.band].name[1]))
    render()
    if(document.activeElement===setShape)tool.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){return Boolean(bands[state.band]&&Math.abs(y-bands[state.band].y)<=24&&
      Math.abs(Math.abs(x-middle)-state.radii[state.band])<=28)},
    move(previous,[x]){shape(Math.abs(x-middle))},
    end:commit,
  })
  tool.oninput=()=>shape(tool.valueAsNumber)
  render()
  return {control:tool}
}

const brimSections=6
const brimSteps=brimSections*3
const brimAngle=step=>-Math.PI/2+step*Math.PI*2/brimSteps
const brimPoint=(step,scale=1)=>{
  const angle=brimAngle(step)
  return [180+112*scale*Math.cos(angle),88+60*scale*Math.sin(angle)]
}
const brimGuides=Array.from({length:brimSteps+1},(_,step)=>brimPoint(step))

function hatWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.stitches??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const lace=button(controls,say('Lace next section','ร้อยส่วนถัดไป'),()=>{
    advance(Math.min(brimGuides.length,1+(sections()+1)*3))
  })
  const done=button(controls,say('Finish hat','สานงอบเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  const sections=()=>Math.floor(Math.max(0,state.stitches-1)/3)

  function render(){
    backdrop(ctx,'paper')
    oval(ctx,180,134,126,20,'#192b28')
    oval(ctx,180,88,119,66,'#75593e')
    oval(ctx,180,87,114,61,'#443d2e')
    for(const amount of [.64,.78,1]){
      ctx.beginPath()
      ctx.ellipse(180,88,112*amount,60*amount,0,0,Math.PI*2)
      ctx.strokeStyle='#9d8154'
      ctx.lineWidth=1.7
      ctx.stroke()
    }
    for(let i=0;i<brimSteps;i++)outline(ctx,[brimPoint(i,.43),brimGuides[i]],'#aa8b5a',1.6)
    for(let i=0;i<Math.max(0,state.stitches-1);i++){
      const begin=brimAngle(i), end=brimAngle(i+1)
      ctx.beginPath()
      ctx.ellipse(180,88,116,63,0,begin,end)
      ctx.ellipse(180,88,51,28,0,end,begin,true)
      ctx.fillStyle=i%2?'#d6ad69':'#e3bf7f'
      ctx.fill()
      const ribs=[i+.2,i+.44,i+.68,i+.91]
      for(const rib of ribs)outline(ctx,[brimPoint(rib,.47),brimPoint(rib,1.02)],'#b18750',.9)
      oval(ctx,...brimGuides[i],2.9,1.9,'#f4deb1')
    }
    oval(ctx,180,87,56,31,'#8b623d')
    oval(ctx,180,80,51,27,'#dab277')
    for(let row=-4;row<=4;row++){
      const half=Math.sqrt(1-(row/5)**2)*46
      outline(ctx,[[180-half,80+row*5],[180+half,80+row*5]],row%2?'#a97c4d':'#f4c98a',1.4)
    }
    if(state.stitches<brimGuides.length){
      for(const [x,y] of brimGuides.slice(state.stitches+1))oval(ctx,x,y,2,2,'#9e876b')
      const [x,y]=brimGuides[state.stitches]
      oval(ctx,x,y,5.5,5.5,'#f7df93')
      oval(ctx,x,y,2.3,2.3,'#713d2c')
      if(state.stitches)outline(ctx,[brimGuides[state.stitches-1],[x,y]],'#f5d293',2)
    }
    lace.disabled=recorded||state.stitches===brimGuides.length
    done.disabled=recorded||state.stitches<brimGuides.length
  }
  function advance(count){
    const before=sections()
    state.stitches=count
    render()
    if(sections()!==before)report(say(sections()+' of 6 brim sections laced.','ร้อยปีกงอบแล้ว '+sections()+' จาก 6 ส่วน'))
    if(state.stitches===brimGuides.length&&document.activeElement===lace)done.focus()
  }
  function trace(previous,next){
    let count=state.stitches
    while(count<brimGuides.length&&nearSegment(brimGuides[count],previous,next))count++
    if(count!==state.stitches)advance(count)
  }
  if(!recorded)drag(canvas,{start:point=>trace(point,point),move:trace})
  render()
  return {control:lace}
}

function dyeWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.dips??=0
  state.depth??=0
  const tool=slider(stage,say('Cloth depth','ระดับผ้าในหม้อย้อม'),0,100)
  const done=button(stage,say('Finish dyeing','ย้อมผ้าเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame=0, grip

  function render(air=1){
    backdrop(ctx,'dye')
    outline(ctx,[[100,10],[260,10]],'#a78a70',3)
    oval(ctx,180,151,100,10,'#19242e')
    oval(ctx,180,110,83,20,'#9b704f')
    oval(ctx,180,110,76,15.5,'#355453')
    for(const [x,y] of [[125,112],[152,118],[215,114],[232,108]])oval(ctx,x,y,9,1.1,'#99ad7d')
    const top=22+state.depth*.92
    const cotton=[241,221,184], wet=[116,143,92]
    const blue=state.dips>1?[43,73,121]:[91,119,142]
    const rgb=state.submerged?wet:state.dips?wet.map((channel,i)=>Math.round(channel+(blue[i]-channel)*air)):cotton
    outline(ctx,[[152,10],[152,top+4]],'#d9bc8d',1.5)
    outline(ctx,[[204,10],[204,top+4]],'#d9bc8d',1.5)
    outline(ctx,[[151,top-7],[205,top-7]],'#dcb38b',5)
    const cloth=new Path2D(
      `M140 ${top} Q179 ${top+8} 219 ${top} L221 ${top+53} Q177 ${top+61} 137 ${top+53} Z`)
    ctx.fillStyle=`rgb(${rgb.join(',')})`
    ctx.fill(cloth)
    ctx.save()
    ctx.clip(cloth)
    for(let x=146;x<220;x+=11)outline(ctx,[[x,top+4],[x-2,top+57]],'#eee5cd36',1)
    for(let y=top+8;y<top+59;y+=5)outline(ctx,[[135,y],[224,y]],'#24334a21',1)
    ctx.restore()
    const jar=ctx.createLinearGradient(97,0,264,0)
    jar.addColorStop(0,'#724a40')
    jar.addColorStop(.45,'#ae795b')
    jar.addColorStop(1,'#68463c')
    ctx.fillStyle=jar
    ctx.fill(new Path2D('M97 110 Q178 143 263 110 L251 145 Q179 174 109 145 Z'))
    ctx.beginPath()
    ctx.ellipse(180,109,82,21,0,0,Math.PI)
    ctx.strokeStyle='#d19a6c'
    ctx.lineWidth=2
    ctx.stroke()
    tool.value=state.depth
    tool.disabled=recorded||Boolean(state.airAt)||state.dips===2
    tool.hidden=recorded
    done.disabled=recorded||Boolean(state.airAt)||state.dips<2
    tool.setAttribute('aria-valuetext',say(
      state.submerged?'Cloth in the dye. Lift it to air.':state.depth+'% lowered. '+state.dips+' of 2 dips.',
      state.submerged?'ผ้าอยู่ในหม้อย้อม ยกขึ้นให้สัมผัสอากาศ':'ลดผ้าลง '+state.depth+' เปอร์เซ็นต์ ย้อมแล้ว '+state.dips+' จาก 2 รอบ'))
  }
  function airCloth(time){
    const mix=reduced?1:Math.min(1,Math.max(0,(time-state.airAt)/720))
    if(mix<1){
      render(mix)
      frame=requestAnimationFrame(airCloth)
      return
    }
    state.airAt=undefined
    render()
    report(say(state.dips===2?'The cloth is now a deeper blue.':'The cloth has turned blue. Dip it once more.',
      state.dips===2?'ผ้าเปลี่ยนเป็นสีน้ำเงินเข้มแล้ว':'ผ้าเปลี่ยนเป็นสีน้ำเงินแล้ว จุ่มอีกครั้ง'))
    if(state.keyboard) (state.dips===2?done:tool).focus({preventScroll:true})
  }
  function lower(depth,keyboard=false){
    if(state.airAt||state.dips===2)return
    state.depth=Math.max(0,Math.min(100,Math.round(depth)))
    if(state.depth===100)state.fullDip=true
    if(state.depth>=88&&!state.submerged){
      state.submerged=true
      report(say('The cloth is dipped. Lift it to air.','จุ่มผ้าลงหม้อแล้ว ยกขึ้นให้สัมผัสอากาศ'))
    }else if(state.depth<=9&&state.submerged){
      state.submerged=false
      if(state.fullDip)state.fullDips=(state.fullDips??0)+1
      state.fullDip=false
      state.dips++
      state.keyboard=keyboard
      state.airAt=performance.now()
      airCloth(state.airAt)
      return
    }
    render()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      const offset=y-state.depth*.92
      if(tool.disabled||x<126||x>233||offset<7||offset>90)return false
      grip=offset
    },
    move:(previous,[x,y])=>lower((y-grip)/.92),
  })
  tool.oninput=()=>lower(tool.valueAsNumber,true)
  if(state.airAt)frame=requestAnimationFrame(airCloth)
  render(state.airAt?0:1)
  return {control:state.dips===2?done:tool,destroy:()=>cancelAnimationFrame(frame)}
}

const birdParts=[
  {name:['Body','ลำตัว'], from:[66,44], to:[215,104],
    path:'M-45 3 Q-31 -11 -22 -17 L-28 -34 Q-42 -39 -41 -51 Q-39 -60 -25 -59 Q-9 -54 -7 -38 Q18 -24 38 -1 Q48 17 22 22 Q-22 29 -45 3 Z'},
  {name:['Wing','ปีก'], from:[66,83], to:[222,81],
    path:'M-23 15 Q-25 -6 -7 -20 Q9 -16 49 -28 Q41 -7 26 3 Q11 17 -23 15 Z'},
  {name:['Tail','หาง'], from:[66,123], to:[280,107],
    path:'M-26 2 Q-3 -15 33 -19 L25 -10 L44 -9 L32 -2 L43 3 Q6 22 -26 13 Z'},
]

function strawWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.tied??=[false,false,false]
  const paths=birdParts.map(part=>new Path2D(part.path))
  const controls=element(stage,'div',undefined,'workshop-tools')
  const bundleField=element(controls,'label',undefined,'workshop-field')
  element(bundleField,'span',say('Straw bundle','มัดฟาง'))
  const bundle=element(bundleField,'select')
  bundle.setAttribute('aria-label',say('Straw bundle','มัดฟาง'))
  const targetField=element(controls,'label',undefined,'workshop-field')
  element(targetField,'span',say('Frame section','ส่วนของโครงนก'))
  const target=element(targetField,'select')
  target.setAttribute('aria-label',say('Frame section','ส่วนของโครงนก'))
  for(const [i,{name}] of birdParts.entries()){
    element(bundle,'option',say(...name)).value=i
    element(target,'option',say(...name)).value=i
  }
  const tie=button(controls,say('Tie bundle','มัดฟางเข้ากับโครง'),()=>{
    if(bundle.value!==target.value){retry();return}
    attach(Number(bundle.value))
  })
  const done=button(controls,say('Finish bird','ทำหุ่นนกเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held=-1, position
  bundle.value=state.bundle??state.tied.indexOf(false)
  target.value=state.target??0
  bundle.onchange=()=>{state.bundle=Number(bundle.value)}
  target.onchange=()=>{state.target=Number(target.value)}

  function colourStraw(path,where,index){
    ctx.save()
    ctx.translate(...where)
    ctx.fillStyle=['#c89858','#e4bc78','#b4814e'][index]
    ctx.fill(path)
    ctx.clip(path)
    for(let offset=-83;offset<60;offset+=4){
      outline(ctx,[[offset,27],[offset+65,-65]],offset%3?'#f3ce916e':'#74573d6b',1)
    }
    ctx.restore()
  }
  function drawBundle(x,y,index){
    for(let i=0;i<7;i++){
      outline(ctx,[[x-25,y+(i-3)*3],[x+25,y+(i-3)*2.2]],i%2?'#e6bf79':'#ba8b4d',2)
    }
    outline(ctx,[[x-5,y-11],[x+3,y+11]],'#f5d69a',3)
    oval(ctx,x-4,y-3,2,2,['#8a5341','#6d8551','#9a5c4e'][index])
  }
  function render(){
    backdrop(ctx,'night-craft')
    ctx.fillStyle='#755641'
    ctx.fillRect(24,19,84,127)
    oval(ctx,229,153,106,9,'#262125')
    for(const x of [205,232])outline(ctx,[[x,109],[x-6,151],[x+5,151]],'#a5805e',3)
    for(const [i,part] of birdParts.entries()){
      const path=paths[i]
      if(state.tied[i])colourStraw(path,part.to,i)
      else{
        ctx.save()
        ctx.translate(...part.to)
        ctx.strokeStyle=held===i?'#ffe5aa':'#dfc29d'
        ctx.setLineDash([4,3])
        ctx.lineWidth=held===i?2.8:1.7
        ctx.stroke(path)
        ctx.restore()
        if(held!==i)drawBundle(...part.from,i)
      }
    }
    if(state.tied[0]){
      oval(ctx,182,54,2.9,2.9,'#372b2c')
      ctx.fillStyle='#a37949'
      ctx.fill(new Path2D('M178 52 L164 56 L179 60 Z'))
    }
    if(held!==-1)drawBundle(...position,held)
    const complete=state.tied.every(Boolean)
    for(const [i,option] of Array.from(bundle.options).entries())option.disabled=state.tied[i]
    if(state.tied[Number(bundle.value)]&&!complete)bundle.value=state.tied.indexOf(false)
    bundle.disabled=target.disabled=tie.disabled=recorded||complete
    done.disabled=recorded||!complete
  }
  function retry(){
    state.missed=true
    report(say('That bundle belongs on a different part of the frame.','มัดนี้ต้องใช้กับอีกส่วนของโครงนก'))
    render()
  }
  function attach(index){
    state.tied[index]=true
    render()
    const count=state.tied.filter(Boolean).length
    report(say(count+' of 3 bundles tied.','มัดฟางเข้ากับโครงแล้ว '+count+' จาก 3 มัด'))
    if(count===3&&document.activeElement===tie)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=birdParts.findIndex((part,index)=>!state.tied[index]&&Math.abs(x-part.from[0])<=33&&Math.abs(y-part.from[1])<=18)
      if(held<0)return false
      position=[x,y]
      render()
    },
    move(previous,next){position=next;render()},
    end([x,y]){
      const index=held
      held=-1
      const [aimX,aimY]=birdParts[index].to
      if(Math.abs(x-aimX)<=27&&Math.abs(y-aimY)<=17)attach(index)
      else retry()
    },
    cancel(){held=-1;render()},
  })
  render()
  return {control:bundle}
}

const workshops={
  ...festivalWorkshops,
  ...regionalWorkshops,
  ...localWorkshops,
  ...templeWorkshops,
  ...foodWorkshops,
  ...heritageWorkshops,
  ...ceremonyWorkshops,
  'river-pilot':riverWorkshop,
  ...viewWorkshops,
  ...objectWorkshops,
  ...storyWorkshops,
  ...marketWorkshops,
  ...processionWorkshops,
  ...architectureWorkshops,
  ...handcraftWorkshops,
  ...fairWorkshops,
  ...journeyWorkshops,
  paint:maskWorkshop,carve:candleWorkshop,shape:potWorkshop,lace:hatWorkshop,dye:dyeWorkshop,straw:strawWorkshop,
}

export function createWorkshopStage(parent,state,{thai,recorded,onComplete,onStatus}){
  const stage=element(parent,'div',undefined,'fieldwork-theater fieldwork-craft fieldwork-workshop')
  stage.dataset.craft=state.kind
  const canvas=element(stage,'canvas')
  canvas.width=width*2
  canvas.height=height*2
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  const {control,destroy}=workshops[state.kind](stage,canvas,ctx,state,{recorded,
    say:(en,th)=>thai?th:en,report:onStatus,finish:onComplete})
  return {focus:()=>control.focus({preventScroll:true}),destroy}
}
