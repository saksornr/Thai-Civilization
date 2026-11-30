import { background, button, drag, element, fieldSelect, nearSegment, outline, oval, polygon, slider, width } from './culture-workshop-ui.js'

export const regionalInstructions={
  'buffalo-race':[
    'Start the race. Your rider is in the lower lane. Tap the track or press Stride when the bar turns gold to gain ground. Cross the finish line to complete the race.',
    'กดเริ่มแข่ง ผู้ขี่ของคุณอยู่ในลู่ล่าง แตะลู่หรือกดเร่งฝีเท้าเมื่อแถบเป็นสีทองเพื่อไปได้ไกลขึ้น วิ่งข้ามเส้นชัยเพื่อจบการแข่งขัน',
  ],
  'salak-tree':[
    'Drag paper ornaments and offering packets from the tray to their matching loops on the tree. With a keyboard, choose a branch and use Hang item.',
    'ลากกระดาษประดับและห่อของถวายจากถาดไปยังห่วงที่ตรงกันบนต้นสลากย้อม ถ้าใช้แป้นพิมพ์ ให้เลือกกิ่งแล้วกดแขวนของ',
  ],
  'kolae-paint':[
    'Choose a colour and drag the brush from the bright dot along each of the three hull motifs. You can also use the brush slider to trace the lines.',
    'เลือกสีแล้วลากพู่กันจากจุดสว่างตามลายทั้งสามบนลำเรือ หรือใช้แถบเลื่อนพู่กันเพื่อระบายตามเส้น',
  ],
}

const strideDelay=220
const strideWindow=650
const strideGlide=175
const rivalTime=4100
const trackStart=59, trackEnd=312

function buffalo(ctx,x,y,rider,step){
  ctx.save()
  ctx.translate(x,y)
  oval(ctx,0,8,27,4,'#6042376e')
  for(const leg of [-15,-8,10,17]){
    const swing=step*(leg%2?1:-1)
    outline(ctx,[[leg,-4],[leg+swing*.45,2],[leg+swing,8]],'#443a3a',3)
  }
  oval(ctx,-2,-11,24,10,'#62646a')
  oval(ctx,-6,-13,17,6,'#77767a')
  outline(ctx,[[-24,-13],[-29,-17],[-29,-22]],'#514746',2)
  oval(ctx,20,-13,9.5,7,'#5a5b63')
  oval(ctx,27,-11,6,3.7,'#797780')
  outline(ctx,[[17,-16],[13,-20],[11,-24]],'#e8ca97',2.3)
  outline(ctx,[[20,-17],[25,-22],[31,-24]],'#ead6aa',2.5)
  oval(ctx,22,-15,1.1,1.1,'#241e22')
  outline(ctx,[[-1,-14],[-4,-8],[4,-5]],'#2e2a30',3.1)
  polygon(ctx,[[-7,-16],[-9,-26],[2,-28],[9,-20],[7,-16]],rider)
  outline(ctx,[[1,-25],[10,-22],[15,-17]],'#c7875b',2.6)
  oval(ctx,2,-31,4.5,4.8,'#cf9366')
  outline(ctx,[[-3,-33],[2,-36],[9,-33]],'#f1cc85',2.3)
  ctx.restore()
}

function buffaloWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.distance??=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const controls=element(stage,'div',undefined,'workshop-tools')
  const run=button(controls,'',stride)
  run.className='workshop-finish'
  const readout=element(controls,'label',say('Race progress','ระยะทางในการแข่ง'),'workshop-field')
  const progress=element(readout,'progress')
  progress.max=100
  const result=element(stage,'p')
  result.hidden=true
  let frame=0

  function playerAt(now){
    if(reduced||state.from===undefined)return state.distance
    const part=Math.min(1,Math.max(0,(now-state.last)/strideGlide))
    return state.from+(state.distance-state.from)*part
  }
  function draw(now){
    const time=state.finishedAt??now
    const effort=state.start===undefined?0:Math.max(0,time-state.last)
    const rival=state.start===undefined?0:Math.min(100,(time-state.start)/rivalTime*100)
    const player=playerAt(time)
    background(ctx,'#87947d','#897257')
    polygon(ctx,[[0,35],[38,20],[58,29],[100,20],[144,35],[193,22],[243,30],[283,18],[360,36],[360,56],[0,56]],'#687c62')
    ctx.fillStyle='#ae7954'
    ctx.fillRect(0,49,width,99)
    ctx.fillStyle='#ba875e'
    ctx.fillRect(0,100,width,45)
    for(const y of [51,98,145])outline(ctx,[[0,y],[360,y]],'#e4b584',1.7)
    for(let y=58;y<146;y+=10){
      ctx.fillStyle=(Math.floor(y/10)%2)?'#f8dfad':'#624838'
      ctx.fillRect(trackEnd,y,5,8)
    }
    outline(ctx,[[trackStart,54],[trackStart,145]],'#f2d4a0',1.6)
    outline(ctx,[[trackEnd+3,53],[trackEnd+3,21]],'#543e3b',2.3)
    polygon(ctx,[[trackEnd+4,22],[trackEnd+23,27],[trackEnd+4,35]],'#ad5249')
    for(let index=0;index<20;index++){
      const x=(index*59+11)%width
      oval(ctx,x,62+(index*17)%77,4+index%3,.8,'#724a3855')
    }
    const running=state.start!==undefined&&!state.finishedAt&&!reduced
    const stridePhase=running&&effort<strideGlide?Math.sin(effort/27)*4.5:0
    const rivalPhase=running&&rival<100?Math.sin((time-state.start)/62)*4.1:0
    const position=ratio=>trackStart-16+(trackEnd-trackStart)*ratio/100
    buffalo(ctx,position(rival),81,'#a74846',rivalPhase)
    buffalo(ctx,position(player),129,'#2a7369',stridePhase)
    if(running&&effort<strideGlide){
      oval(ctx,position(player)-28,137,5+effort/36,2.5,'#e2b785a0')
    }
    if(!state.finishedAt&&state.start!==undefined){
      ctx.fillStyle='#563f37'
      ctx.fillRect(29,154,302,7)
      ctx.fillStyle=effort>=strideDelay&&effort<=strideWindow?'#ffdaa0':'#9fba88'
      ctx.fillRect(29,154,302*Math.min(1,effort/strideWindow),7)
    }
    if(progress.value!==Math.round(player))progress.value=Math.round(player)
    const label=state.start===undefined?say('Start race','เริ่มแข่ง'):say('Stride','เร่งฝีเท้า')
    if(run.textContent!==label)run.textContent=label
    controls.hidden=recorded||Boolean(state.finishedAt)
    result.hidden=!state.finishedAt
    if(state.finishedAt)result.textContent=state.finishedAt-state.start<=rivalTime
      ? say('First across the line!','เข้าเส้นชัยเป็นคนแรก!')
      : say('You crossed the finish line.','คุณเข้าเส้นชัยแล้ว')
  }
  function tick(now){
    if(state.distance===100&&(reduced||now>=state.last+strideGlide)){
      state.finishedAt=state.last+(reduced?0:strideGlide)
      draw(state.finishedAt)
      finish()
      return
    }
    draw(now)
    frame=requestAnimationFrame(tick)
  }
  function stride(){
    if(recorded||state.distance===100)return
    const now=performance.now()
    if(state.start===undefined){
      state.start=state.last=now
      report(say('The race has started. Watch the stride bar.','เริ่มแข่งแล้ว ดูแถบจังหวะ'))
      tick(now)
      return
    }
    const gap=now-state.last
    if(gap<strideDelay){
      report(say('Wait for the next stride.','รอจังหวะก้าวถัดไป'))
      return
    }
    state.from=playerAt(now)
    state.last=now
    state.distance=Math.min(100,state.distance+(gap<=strideWindow?15:10))
    report(say(gap<=strideWindow?'Good stride!':'Keep going toward the line.',
      gap<=strideWindow?'เร่งได้ตรงจังหวะ!':'วิ่งต่อไปให้ถึงเส้นชัย'))
    draw(now)
  }
  canvas.onclick=()=>{if(!recorded)stride()}
  draw(performance.now())
  if(!recorded&&state.start!==undefined&&!state.finishedAt)frame=requestAnimationFrame(tick)
  return {control:run,destroy:()=>cancelAnimationFrame(frame)}
}

const treeLoops=[
  {at:[222,51],kind:'paper',color:'#ecb459',name:['Upper branch','กิ่งบน']},
  {at:[192,79],kind:'paper',color:'#b95367',name:['Middle left branch','กิ่งกลางซ้าย']},
  {at:[263,90],kind:'paper',color:'#5ea590',name:['Middle right branch','กิ่งกลางขวา']},
  {at:[190,122],kind:'packet',color:'#b68355',name:['Lower left branch','กิ่งล่างซ้าย']},
  {at:[259,126],kind:'packet',color:'#996d90',name:['Lower right branch','กิ่งล่างขวา']},
]

function ornament(ctx,x,y,kind,color){
  outline(ctx,[[x,y-12],[x,y-6]],'#e6d09d',1.2)
  if(kind==='packet'){
    ctx.fillStyle=color
    ctx.fillRect(x-8,y-6,16,15)
    outline(ctx,[[x,y-6],[x,y+9]],'#f4d49b',2)
    outline(ctx,[[x-8,y],[x+8,y]],'#f4d49b',2)
  }else{
    polygon(ctx,[[x-9,y-6],[x+9,y-6],[x+8,y+8],[x+3,y+5],[x,y+10],[x-3,y+5],[x-8,y+8]],color)
    for(const dx of [-5,0,5])outline(ctx,[[x+dx,y-3],[x+dx,y+4]],'#ffe0a490',1)
  }
}

function salakWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.hung??=treeLoops.map(()=>false)
  const controls=element(stage,'div',undefined,'workshop-tools')
  const branch=fieldSelect(controls,say('Tree branch','กิ่งต้นสลากย้อม'))
  treeLoops.forEach(({name},index)=>{element(branch,'option',say(...name)).value=index})
  const hang=button(controls,say('Hang item','แขวนของ'),()=>attach(Number(branch.value)))
  const done=button(controls,say('Finish tree','ประดับต้นเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held,position

  function draw(){
    background(ctx,'#4c3c44','#302b35')
    ctx.fillStyle='#6a4c42'
    ctx.fillRect(21,25,75,128)
    oval(ctx,222,157,111,7,'#241f29')
    outline(ctx,[[110,152],[329,152]],'#8f6751',2)
    const stem=225
    outline(ctx,[[stem,151],[stem,25]],'#b99363',5)
    polygon(ctx,[[201,28],[209,20],[221,16],[225,12],[229,16],[242,20],[249,28]],'#bc6a61')
    outline(ctx,[[201,28],[249,28]],'#e4b577',1.7)
    for(const [index,{at:[x,y],kind,color}] of treeLoops.entries()){
      outline(ctx,[[stem,y+5],[x,y-13]],'#a98060',1.8)
      if(state.hung[index])ornament(ctx,x,y,kind,color)
      else{
        ctx.beginPath()
        ctx.arc(x,y,held===kind?6.2:4.6,0,Math.PI*2)
        ctx.strokeStyle=held===kind?'#ffe5a2':'#aa916d'
        ctx.lineWidth=held===kind?2:1.2
        ctx.stroke()
      }
    }
    for(const [index,kind] of ['paper','packet'].entries()){
      if(held!==kind&&treeLoops.some((loop,i)=>loop.kind===kind&&!state.hung[i]))
        ornament(ctx,58,58+index*63,kind,kind==='paper'?'#d9a858':'#b68355')
    }
    if(held)ornament(ctx,...position,held,held==='paper'?'#d9a858':'#b68355')
    const complete=state.hung.every(Boolean)
    for(const [i,option] of Array.from(branch.options).entries())option.disabled=state.hung[i]
    if(state.hung[Number(branch.value)]&&!complete)branch.value=state.hung.indexOf(false)
    branch.disabled=hang.disabled=recorded||complete
    branch.parentElement.hidden=hang.hidden=complete
    controls.hidden=recorded
    done.disabled=recorded||!complete
  }
  function attach(index){
    if(recorded||state.hung[index])return
    const focused=document.activeElement===hang
    state.hung[index]=true
    draw()
    const count=state.hung.filter(Boolean).length
    report(say(count+' of 5 items hung.','แขวนของแล้ว '+count+' จาก 5 ชิ้น'))
    if(focused&&count===treeLoops.length)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(x<24||x>93)return false
      const kind=y>=35&&y<=84?'paper':y>=97&&y<=145?'packet':undefined
      if(!treeLoops.some((loop,i)=>loop.kind===kind&&!state.hung[i]))return false
      held=kind
      position=[x,y]
      draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const item=held
      held=undefined
      const index=treeLoops.findIndex(({at:[sx,sy],kind},i)=>kind===item&&!state.hung[i]&&Math.hypot(x-sx,y-sy)<=18)
      if(index>=0){attach(index);return}
      draw()
      report(say('Try a matching loop on the tree.','ลองแขวนที่ห่วงที่ตรงกันบนต้นสลากย้อม'))
    },
    cancel(){held=undefined;draw()},
  })
  draw()
  return {control:branch}
}

const boatColours=[
  {name:['Red','แดง'],color:'#ed6871'},{name:['Gold','ทอง'],color:'#f3c25b'},
  {name:['Teal','เขียวอมฟ้า'],color:'#63d4b5'},{name:['Blue','น้ำเงิน'],color:'#7ab7f5'},
]
const hullMotifs=[
  [[48,83],[59,92],[73,99],[85,103],[96,100],[100,92],[94,88],[86,92]],
  [[114,101],[128,94],[143,96],[157,105],[171,105],[185,96],[199,94],[215,101],[230,103]],
  [[246,102],[257,105],[270,101],[283,95],[294,87],[305,78],[315,68],[326,55]],
]

function kolaeWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.motif??=0
  state.paintAt??=0
  state.colour??=0
  state.painted??=[]
  const tool=slider(stage,say('Brush position','ตำแหน่งพู่กัน'),0,hullMotifs[0].length)
  const controls=element(stage,'div',undefined,'workshop-tools')
  const colour=fieldSelect(controls,say('Paint colour','สีสำหรับเขียนลาย'))
  for(const [index,swatch] of boatColours.entries())element(colour,'option',say(...swatch.name)).value=index
  colour.value=state.colour
  colour.onchange=()=>{state.colour=Number(colour.value);draw()}
  const done=button(controls,say('Finish painting','เขียนลายเสร็จแล้ว'),finish)
  done.className='workshop-finish'

  function draw(){
    background(ctx,'#3a3c4c','#2c4950')
    outline(ctx,[[0,135],[360,135]],'#6b8e89',2)
    oval(ctx,177,147,140,7,'#1f353e')
    const hull=new Path2D('M25 48 Q51 76 108 79 L238 79 Q288 80 339 38 Q334 83 293 112 Q273 128 230 130 L117 130 Q52 125 25 48 Z')
    ctx.fillStyle='#7b4648'
    ctx.fill(hull)
    ctx.save()
    ctx.clip(hull)
    outline(ctx,[[24,55],[64,78],[110,87],[241,87],[285,78],[324,54],[345,36]],'#e0ae60',2.3)
    outline(ctx,[[53,113],[111,120],[230,120],[284,108],[328,70]],'#e2ac73',2)
    for(const x of [110,236]){
      outline(ctx,[[x,89],[x-2,117]],'#d7986a',1.3)
      polygon(ctx,[[x,93],[x+4,100],[x,107],[x-4,100]],'#ecc18a')
    }
    for(const [index,points] of hullMotifs.entries()){
      if(index===state.motif){
        ctx.setLineDash([3,4])
        outline(ctx,points,'#edd6ab',1.45)
        ctx.setLineDash([])
        const [x,y]=points[state.paintAt]
        oval(ctx,x,y,3.5,3.5,'#fff0bf')
      }
      const laid=index<state.motif?points:index===state.motif?points.slice(0,state.paintAt):[]
      const paint=boatColours[state.painted[index]??state.colour].color
      outline(ctx,laid,'#54383c',5.4)
      outline(ctx,laid,paint,3.25)
    }
    ctx.restore()
    ctx.lineWidth=1.15
    ctx.strokeStyle='#e8bd83'
    ctx.stroke(hull)
    const complete=state.motif>=hullMotifs.length
    tool.max=hullMotifs[state.motif]?.length??hullMotifs.at(-1).length
    tool.value=complete?tool.max:state.paintAt
    tool.disabled=colour.disabled=recorded||complete
    tool.hidden=colour.parentElement.hidden=complete
    tool.setAttribute('aria-valuetext',say(state.motif+' of 3 motifs painted.','เขียนลายแล้ว '+state.motif+' จาก 3 ลาย'))
    done.disabled=recorded||!complete
  }
  function advance(count){
    const points=hullMotifs[state.motif]
    if(!points)return
    const focused=document.activeElement===tool
    state.paintAt=Math.max(state.paintAt,count)
    if(state.paintAt===points.length){
      state.painted[state.motif]=state.colour
      state.motif++
      state.paintAt=0
      report(say(state.motif+' of 3 motifs painted.','เขียนลายแล้ว '+state.motif+' จาก 3 ลาย'))
    }
    draw()
    if(focused&&state.motif===hullMotifs.length)done.focus()
  }
  function brush(previous,next){
    const points=hullMotifs[state.motif]
    if(!points)return
    let count=state.paintAt
    while(count<points.length&&nearSegment(points[count],previous,next))count++
    if(count>state.paintAt)advance(count)
  }
  if(!recorded)drag(canvas,{start:point=>brush(point,point),move:brush})
  tool.oninput=()=>advance(tool.valueAsNumber)
  draw()
  return {control:colour}
}

export const regionalWorkshops={'buffalo-race':buffaloWorkshop,'salak-tree':salakWorkshop,'kolae-paint':kolaeWorkshop}
