import { treeLoops } from './festival-assembly.js'
import { pennants, halo, studio } from './festival-illustration.js'
import { rivalTime, workshopPalette } from './mastery.js'
import { button, drag, element, fieldSelect, nearSegment, outline, oval, polygon, slider, width } from './culture-workshop-ui.js'

export const regionalInstructions={
  'buffalo-race':[
    'You’re in the lower lane. Tap the track or press Stride when the bar turns gold.',
    'คุณอยู่ลู่ล่าง แตะลู่หรือกดเร่งฝีเท้าเมื่อแถบเป็นสีทอง',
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
const trackStart=59, trackEnd=312

function racetrack(canvas) {
  const plate=document.createElement('canvas')
  plate.width=canvas.width
  plate.height=canvas.height
  const ctx=plate.getContext('2d')
  ctx.scale(plate.width/360,plate.height/170)
  const sky=ctx.createLinearGradient(0,0,0,42)
  sky.addColorStop(0,'#68bbb8')
  sky.addColorStop(.7,'#ffc37c')
  sky.addColorStop(1,'#f89053')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,width,50)
  halo(ctx,247,23,39,'#ffe793')
  oval(ctx,247,23,14,14,'#fff3c5')
  for(const i of [1,2,3]){
    const x=20+i*92
    oval(ctx,x,16+i*3,27,1.3,'#fff4c37d')
    oval(ctx,x+18,13+i*3,16,1.1,'#fff4c36c')
  }
  polygon(ctx,[[0,35],[38,20],[58,29],[100,20],[144,35],[193,22],[243,33],[283,18],[360,36],[360,56],[0,56]],'#618577')
  for(let i=0;i<25;i++){
    const x=i*15,y=34-Math.sin(i*4)*5
    oval(ctx,x,y+6,13,11,'#366457')
    oval(ctx,x-3,y+3,9,9,'#477961')
  }
  pennants(ctx,-5,3)
  const dyes=['#e3b75e','#ecd8af','#b54a3f','#177978','#ec9a52','#5e4151','#fff1b7']
  for(let i=0;i<46;i++){
    const x=i*8+(i%3),y=32+(i*7)%6
    oval(ctx,x,y+9,4,7,dyes[(i*13)%7])
    oval(ctx,x,y,3.15,3.8,i%2?'#ab6146':'#d99862')
    if(i%4){
      polygon(ctx,[[x-5,y-1],[x,y-6],[x+5,y-1]],i%3?'#e9b764':'#ffd67f')
      outline(ctx,[[x-5,y-1],[x+5,y-1]],'#975832',.85)
    }else oval(ctx,x,y-2,3.6,2.3,'#583c36')
  }
  for(const y of [42,48])outline(ctx,[[0,y],[360,y]],'#98653f',3)
  for(let i=0;i<17;i++)outline(ctx,[[i*23,40],[i*23,51]],'#674734',2.3)
  for(const y of [50,98]){
    const clay=ctx.createLinearGradient(0,y,0,y+49)
    clay.addColorStop(0,y===50?'#b96948':'#c77945')
    clay.addColorStop(.5,y===50?'#dc8957':'#eea562')
    clay.addColorStop(1,y===50?'#bf714d':'#ce8051')
    ctx.fillStyle=clay
    ctx.fillRect(0,y,width,50)
    outline(ctx,[[0,y],[360,y]],'#ffda9e',1.8)
  }
  for(let i=0;i<85;i++){
    const x=(i*59+11)%width
    oval(ctx,x,55+(i*37)%89,1.3+i%7,.68,i%3?'#fde2a040':'#68352247')
  }
  outline(ctx,[[trackStart,53],[trackStart,145]],'#f9ca90',1.4)
  for(let row=0;row<16;row++)for(let j=0;j<2;j++){
    ctx.fillStyle=(row+j)%2?'#fff3cc':'#613d37'
    ctx.fillRect(trackEnd+j*6,51+row*6,6,6)
  }
  outline(ctx,[[trackEnd+3,53],[trackEnd+3,12]],'#523b3a',2.8)
  oval(ctx,trackEnd+3,11,2,2,'#ffcf63')
  polygon(ctx,[[trackEnd+4,13],[trackEnd+32,19],[trackEnd+4,29]],'#d33838')
  polygon(ctx,[[trackEnd+7,15],[trackEnd+24,19],[trackEnd+7,25]],'#ffb84e')
  ctx.fillStyle='#173a37'
  ctx.fillRect(0,147,width,23)
  return plate
}

function buffalo(ctx,x,y,rider,step){
  ctx.save()
  ctx.translate(x,y)
  oval(ctx,0,8,27,4,'#6042376e')
  for(const leg of [-15,-8,10,17]){
    const swing=step*(leg%2?1:-1)
    outline(ctx,[[leg,-4],[leg+swing*.45,2],[leg+swing,8]],'#443a3a',3)
  }
  ctx.translate(0,-Math.abs(step)*.32)
  oval(ctx,-2,-11,24,10,'#45434c')
  oval(ctx,-6,-13,17,6,'#5d5c65')
  polygon(ctx,[[-15,-20],[6,-19],[5,-8],[-12,-7]],rider)
  outline(ctx,[[-15,-19],[-12,-7],[4,-8]],'#ffcf72',1.4)
  outline(ctx,[[15,-17],[14,-10],[17,-7]],'#e8b24e',2)
  oval(ctx,16,-6,1.8,1.8,'#ffde76')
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
  oval(ctx,1,-34,5,3,'#503636')
  outline(ctx,[[-3,-32],[6,-33]],rider,2.4)
  polygon(ctx,[[-3,-32],[-12,-36],[-16,-35+step*.33],[-4,-30]],rider)
  outline(ctx,[[-5,-22],[1,-23]],'#ffdc78',1.4)
  ctx.restore()
}

function buffaloWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  const plate=racetrack(canvas)
  state.distance??=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const controls=element(stage,'div',undefined,'workshop-tools')
  const run=button(controls,'',stride)
  run.className='workshop-finish'
  const readout=element(controls,'label',say('Race progress','ระยะทางในการแข่ง'),'workshop-field')
  const progress=element(readout,'progress')
  progress.max=100
  progress.value=0
  const result=element(stage,'p')
  result.hidden=true
  let frame=0

  function playerAt(now){
    if(reduced||state.from===undefined||state.finishedAt!==undefined)return state.distance
    const part=Math.min(1,Math.max(0,(now-state.last)/strideGlide))
    return state.from+(state.distance-state.from)*part
  }
  function draw(now){
    const time=state.finishedAt??now
    const effort=state.start===undefined?0:Math.max(0,time-state.last)
    const rival=state.start===undefined?0:Math.min(100,(time-state.start)/rivalTime*100)
    const player=playerAt(time)
    ctx.drawImage(plate,0,0,360,170)
    const running=state.start!==undefined&&!state.finishedAt&&!reduced
    const stridePhase=running&&effort<strideGlide?Math.sin(effort/27)*4.5:0
    const rivalPhase=running&&rival<100?Math.sin((time-state.start)/62)*4.1:0
    const position=ratio=>trackStart-16+(trackEnd-trackStart)*ratio/100
    function gallop(at,y,color,phase){
      const x=position(at)
      if(running&&at<100&&phase){
        for(let i=0;i<10;i++){
          const trail=((time/13+i*7)%37)
          ctx.globalAlpha=(1-trail/37)*.8
          oval(ctx,x-18-trail,y+7-trail*(i%4)*.11,2+trail*.11,1+trail*.05,'#ffdaa1')
        }
        ctx.globalAlpha=1
      }
      buffalo(ctx,x,y,color,phase)
    }
    gallop(rival,84,'#b82d38',rivalPhase)
    gallop(player,133,'#087266',stridePhase)
    const arrow=position(player)-5
    polygon(ctx,[[arrow-6,138],[arrow,131],[arrow+6,138]],'#fff6c4')
    outline(ctx,[[arrow-4,143],[arrow,139],[arrow+4,143]],'#fff6c4',1.7)
    const ready=state.start!==undefined&&effort>=strideDelay&&effort<=strideWindow
    const seconds=state.start===undefined?0:Math.max(0,time-state.start)/1000
    ctx.fillStyle='#fff0c9'
    ctx.font='bold 12px sans-serif'
    ctx.textAlign='left'
    ctx.fillText(seconds.toFixed(2)+say(' s',' วิ'),10,163)
    const x=69,w=225
    ctx.fillStyle='#0c2727'
    ctx.fillRect(x,155,w,7)
    const mark=w*strideDelay/strideWindow
    ctx.fillStyle=ready?'#ffcf57':'#947039'
    ctx.fillRect(x+mark,155,w-mark,7)
    const cursor=x+w*Math.min(1,effort/strideWindow)
    ctx.fillStyle='#fff6d7'
    ctx.fillRect(cursor-1.5,152,3,13)
    ctx.textAlign='center'
    ctx.fillStyle=ready?'#ffdf75':'#fbe9c9'
    ctx.fillText(state.start===undefined?say('Ready','เตรียม'):effort<strideDelay?say('Wait','รอ'):say('Stride!','เร่ง!'),327,163)
    ctx.textAlign='left'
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
      // Let the animation catch up without charging the player for it.
      state.finishedAt=state.last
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
      report(say('Watch the stride bar.','ดูแถบจังหวะ'))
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
    studio(ctx,'tree')
    const complete=state.hung.every(Boolean)
    if(!complete){
      ctx.fillStyle='#482327'
      ctx.fillRect(20,25,77,130)
      for(let i=0;i<5;i++){
        ctx.fillStyle=i%2?'#7d4938':'#734033'
        ctx.fillRect(22+i*14.6,27,14,125)
      }
      ctx.strokeStyle='#ce9358';ctx.lineWidth=2
      ctx.strokeRect(24,29,69,121)
      outline(ctx,[[24,89],[93,89]],'#ca8051',2)
      for(const y of [58,121]){
        oval(ctx,58,y,24,23,'#42212a')
        oval(ctx,58,y-1,21,21,'#204541')
        ctx.beginPath();ctx.arc(58,y-1,21,0,Math.PI*2)
        ctx.strokeStyle='#ebb565';ctx.lineWidth=1.4;ctx.stroke()
      }
    }
    oval(ctx,224,154,76,6,'#32131aa0')
    oval(ctx,225,151,36,5,'#d69853')
    oval(ctx,225,149,36,5,'#914630')
    polygon(ctx,[[205,148],[215,135],[235,135],[245,148]],'#ad5938')
    outline(ctx,[[214,138],[236,138]],'#ffcb6b',2)
    const stem=225
    outline(ctx,[[stem,137],[stem,25]],'#b46e3a',6)
    outline(ctx,[[stem-1,137],[stem-1,25]],'#ffcf7a',2)
    for(let y=33;y<138;y+=11)outline(ctx,[[stem-3,y],[stem+3,y+3]],'#f1ab5e',1.5)
    if(complete)halo(ctx,225,21,50,'#ffb243')
    polygon(ctx,[[193,28],[205,22],[217,17],[225,8],[233,17],[245,22],[257,28]],'#dc5543')
    for(const x of [201,214,225,236,249])outline(ctx,[[225,12],[x,28]],'#ffad54',1.2)
    outline(ctx,[[193,28],[257,28]],'#ffcf75',2)
    for(const x of [195,202,248,255]){
      outline(ctx,[[x,29],[x,37]],'#ef9d40',1.2)
      oval(ctx,x,38,1.6,2,'#ffe47d')
    }
    for(const [index,{at:[x,y],kind,color}] of treeLoops.entries()){
      outline(ctx,[[stem,y+5],[x,y-13]],'#edb962',2)
      if(state.hung[index]){
        halo(ctx,x,y,21,'#f89539')
        ornament(ctx,x,y,kind,color)
      }
      else{
        outline(ctx,[[x,y-13],[x,y-7]],'#ffda86',1.1)
        oval(ctx,x,y,8.5,8.5,'#321d28e8')
        ctx.beginPath()
        if(kind==='paper')ctx.arc(x,y,held===kind?7.2:5.9,0,Math.PI*2)
        else ctx.rect(x-5,y-5,10,10)
        ctx.strokeStyle=held===kind?'#fff7b6':'#ebb677'
        ctx.lineWidth=held===kind?2:1.2
        ctx.stroke()
      }
    }
    for(const [index,kind] of ['paper','packet'].entries()){
      if(held!==kind&&treeLoops.some((loop,i)=>loop.kind===kind&&!state.hung[i]))
        ornament(ctx,58,58+index*63,kind,kind==='paper'?'#d9a858':'#b68355')
    }
    if(held)ornament(ctx,...position,held,held==='paper'?'#d9a858':'#b68355')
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
    state.order=(state.order??'')+index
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

const boatColours=workshopPalette('kolae-paint')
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
    studio(ctx,'kolae')
    oval(ctx,177,147,140,7,'#2d191fa6')
    for(const x of [113,244]){
      polygon(ctx,[[x-15,124],[x+15,124],[x+8,145],[x-8,145]],'#492930')
      outline(ctx,[[x-9,136],[x+9,136]],'#da9946',2)
    }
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
