import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon } from './culture-workshop-ui.js'

export const foodInstructions={
  'egg-tray':[
    'Drag six boiled eggs from the basket onto the tray. Fill the bottom row first so it supports the upper eggs. With a keyboard, pick a spot and press Place egg. Present the tray when the stack is complete.',
    'ลากไข่ต้มจากตะกร้ามาวางบนพานให้ครบหกฟอง เริ่มจากแถวล่างเพื่อรองรับไข่แถวบน ถ้าใช้แป้นพิมพ์ ให้เลือกตำแหน่งแล้วกดวางไข่ เมื่อจัดเสร็จแล้วให้กดนำพานไปถวาย',
  ],
  'rice-parcel':[
    'Drag a spoonful of sticky rice from the bowl to the centre of the banana leaf. Fold the highlighted flap inward, one at a time, until the rice is covered. You can also use Scoop rice and Fold next flap.',
    'ลากช้อนข้าวเหนียวจากชามมาวางกลางใบตอง แล้วพับด้านที่สว่างเข้าด้านในทีละด้านจนปิดข้าวมิด หรือใช้ปุ่มตักข้าวและพับด้านถัดไป',
  ],
  'fish-stall':[
    'Drag a fish from the basket onto the scale, then move it to the display tray marked for its size. With a keyboard, weigh each fish, choose a tray, and press Stock tray.',
    'ลากปลาจากตะกร้าไปวางบนตาชั่ง แล้วลากไปลงถาดตามขนาดที่ระบุ ถ้าใช้แป้นพิมพ์ ให้ชั่งปลาทีละตัว เลือกถาด แล้วกดจัดปลาลงถาด',
  ],
}

const eggSpots=[
  {at:[183,103],name:['Bottom left','ล่างซ้าย'],supports:[]},
  {at:[217,103],name:['Bottom centre','ล่างกลาง'],supports:[]},
  {at:[251,103],name:['Bottom right','ล่างขวา'],supports:[]},
  {at:[200,78],name:['Middle left','กลางซ้าย'],supports:[0,1]},
  {at:[234,78],name:['Middle right','กลางขวา'],supports:[1,2]},
  {at:[217,53],name:['Top','บนสุด'],supports:[3,4]},
]

function egg(ctx,x,y,size=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  const glaze=ctx.createLinearGradient(-9,-12,10,11)
  glaze.addColorStop(0,'#fff1d4')
  glaze.addColorStop(1,'#bd8d67')
  oval(ctx,0,0,10,13,glaze)
  oval(ctx,-3,-5,3.2,4,'#fff4d387')
  ctx.restore()
}

function eggWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.eggs??=eggSpots.map(()=>false)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const spot=fieldSelect(tools,say('Tray spot','ตำแหน่งบนพาน'))
  eggSpots.forEach(({name},i)=>{element(spot,'option',say(...name)).value=i})
  const place=button(tools,say('Place egg','วางไข่'),()=>stack(Number(spot.value)))
  const present=button(tools,say('Present tray','นำพานไปถวาย'),finish)
  present.className='workshop-finish'
  let held, position

  function draw(){
    backdrop(ctx,'festival')
    polygon(ctx,[[89,75],[187,67],[237,72],[360,61],[360,86],[89,92]],'#81967d')
    polygon(ctx,[[258,69],[265,55],[271,56],[276,47],[285,46],[292,29],
      [299,46],[309,48],[312,55],[321,55],[328,68]],'#e4ceab')
    outline(ctx,[[292,29],[292,22]],'#f4ce8b',1.7)
    oval(ctx,218,151,74,7,'#684c49')
    polygon(ctx,[[179,113],[255,113],[233,133],[249,149],[186,149],[201,133]],'#b6874e')
    oval(ctx,217,115,72,12,'#97623e')
    oval(ctx,217,110,73,9,'#e2ab5e')
    oval(ctx,217,108,65,6,'#ecd099')
    for(const [index,{at:[x,y]}] of eggSpots.entries()){
      if(state.eggs[index])egg(ctx,x,y)
      else{
        const supported=eggSpots[index].supports.every(i=>state.eggs[i])
        oval(ctx,x,y,10,13,supported?'#f2cf936d':'#775b5677')
        ctx.beginPath()
        ctx.ellipse(x,y,10,13,0,0,Math.PI*2)
        ctx.strokeStyle=supported?'#f4d8a7':'#b39386'
        ctx.stroke()
      }
    }
    const left=state.eggs.filter(filled=>!filled).length
    oval(ctx,56,124,40,15,'#936447')
    for(let i=0;i<left-Number(Boolean(held));i++)egg(ctx,31+(i%3)*24,116-Math.floor(i/3)*16,.68)
    polygon(ctx,[[15,124],[29,142],[84,142],[96,124]],'#bd8d58')
    for(let x=26;x<93;x+=9)outline(ctx,[[x,125],[Math.max(31,Math.min(81,x)),141]],'#a2724d',1.1)
    if(held)egg(ctx,...position)
    const next=state.eggs.indexOf(false)
    for(const [i,option] of Array.from(spot.options).entries())option.disabled=state.eggs[i]
    if(next>=0&&state.eggs[Number(spot.value)])spot.value=next
    spot.parentElement.hidden=place.hidden=next<0
    spot.disabled=place.disabled=recorded||next<0
    present.disabled=recorded||next>=0
    tools.hidden=recorded
  }
  function stack(index){
    if(recorded||held||state.eggs[index])return
    if(!eggSpots[index].supports.every(i=>state.eggs[i])){
      report(say('Place the supporting eggs underneath first.','วางไข่ด้านล่างให้รองรับไข่ฟองนี้ก่อน'))
      return
    }
    const focused=document.activeElement===place
    state.order=(state.order??'')+index
    state.eggs[index]=true
    draw()
    const count=state.eggs.filter(Boolean).length
    report(say(count+' of 6 eggs placed.','วางไข่แล้ว '+count+' จาก 6 ฟอง'))
    if(focused&&count===eggSpots.length)present.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.eggs.every(Boolean)||x<13||x>98||y<72||y>144)return false
      held=true;position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      held=false
      draw()
      const index=eggSpots.findIndex(({at:[a,b]})=>Math.abs(x-a)<16&&Math.abs(y-b)<12)
      if(index>=0&&!state.eggs[index])stack(index)
      else report(say('Choose an empty spot on the tray.','เลือกตำแหน่งที่ยังว่างบนพาน'))
    },
    cancel(){held=false;draw()},
  })
  draw()
  return {control:spot}
}

const flaps=[
  {at:[148,89],fold:[192,89],name:['left edge','ด้านซ้าย']},
  {at:[285,89],fold:[241,89],name:['right edge','ด้านขวา']},
  {at:[217,37],fold:[217,68],name:['top edge','ด้านบน']},
  {at:[217,145],fold:[217,108],name:['bottom edge','ด้านล่าง']},
]

function riceGrains(ctx,x,y){
  oval(ctx,x,y+4,16,8,'#e8d4aa')
  for(const [a,b] of [[-11,0],[-7,-4],[-3,1],[1,-4],[5,0],[9,-3],[11,4],[3,5],[-5,5]])
    oval(ctx,x+a,y+b,2.5,1.3,'#fff2d0')
}

function riceWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.scooped??=false
  state.folds??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const scoop=button(tools,say('Scoop rice','ตักข้าว'),addRice)
  const fold=button(tools,say('Fold next flap','พับด้านถัดไป'),crease)
  const seal=button(tools,say('Finish parcel','ห่อข้าวเสร็จแล้ว'),finish)
  seal.className='workshop-finish'
  let held, position, progress=0

  function draw(){
    backdrop(ctx,'leaves')
    ctx.fillStyle='#c4a078'
    ctx.fillRect(113,23,212,133)
    for(let y=29;y<154;y+=5)outline(ctx,[[118,y],[321,y]],'#a88360',.65)
    oval(ctx,57,101,32,18,'#ab7f5c')
    oval(ctx,57,93,32,13,'#ead6ad')
    riceGrains(ctx,55,91)
    if(!state.scooped&&held!=='rice'){
      outline(ctx,[[51,92],[81,65]],'#9e674a',5)
      oval(ctx,50,93,10,6,'#ba8c62')
      riceGrains(ctx,50,92)
    }
    const bounds=[148,285,37,145]
    for(const [i,{at,fold:to}] of flaps.entries()){
      const amount=i<state.folds?1:i===state.folds&&held==='flap'?progress:0
      const axis=i<2?0:1
      bounds[i]=at[axis]+(to[axis]-at[axis])*amount
    }
    const [left,right,top,bottom]=bounds
    polygon(ctx,[[left+8,top],[right-7,top],[right,top+8],[right,bottom-6],
      [right-8,bottom],[left+8,bottom],[left,bottom-7],[left,top+7]],'#548064')
    for(let y=top+7;y<bottom-3;y+=6)
      outline(ctx,[[left+3,y],[217,y+2],[right-3,y]],'#a5af784e',1)
    outline(ctx,[[217,top+1],[217,bottom-2]],'#b4b987',1.8)
    if(state.scooped&&state.folds<4)riceGrains(ctx,217,89)
    if(state.folds>=1)polygon(ctx,[[192,top],[206,top+7],[206,bottom-7],[192,bottom]],'#376b52')
    if(state.folds>=2)polygon(ctx,[[241,top],[229,top+7],[229,bottom-7],[241,bottom]],'#416e52')
    if(state.folds>=3)polygon(ctx,[[left,top],[right,top],[right-6,top+15],[left+6,top+15]],'#659371')
    if(state.folds===4){
      polygon(ctx,[[left,bottom],[left+7,bottom-20],[right-7,bottom-20],[right,bottom]],'#48765c')
      outline(ctx,[[left+8,bottom-19],[right-8,bottom-19]],'#a4bd8b',1.3)
    }
    if(state.scooped&&state.folds<4&&held!=='flap'){
      const {at:[x,y],fold:to}=flaps[state.folds]
      oval(ctx,x,y,8,6,'#f4d48f')
      outline(ctx,[[x,y],to],'#fff0b1',1.8)
    }
    if(held==='rice'){
      const [x,y]=position
      outline(ctx,[[x,y],[x+27,y-22]],'#b4825d',5)
      riceGrains(ctx,x,y)
    }
    scoop.hidden=state.scooped
    fold.hidden=!state.scooped||state.folds===4
    scoop.disabled=recorded||state.scooped
    fold.disabled=recorded||!state.scooped||state.folds===4
    seal.disabled=recorded||state.folds!==4
    tools.hidden=recorded
  }
  function cue(){
    const {name}=flaps[state.folds]
    report(say('Fold the '+name[0]+' inward.','พับ'+name[1]+'เข้าด้านใน'))
  }
  function addRice(){
    if(recorded||held||state.scooped)return
    const focused=document.activeElement===scoop
    state.scooped=true
    draw()
    cue()
    if(focused)fold.focus()
  }
  function crease(){
    if(recorded||held||!state.scooped||state.folds===flaps.length)return
    const focused=document.activeElement===fold
    state.folds++
    draw()
    if(state.folds===4){
      report(say('The rice parcel is wrapped.','ห่อข้าวเรียบร้อยแล้ว'))
      if(focused)seal.focus()
    }else cue()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(!state.scooped){
        if(x<23||x>89||y<64||y>114)return false
        held='rice'
        position=[x,y]
      }else{
        if(state.folds===4)return false
        const {at:[a,b]}=flaps[state.folds]
        if(Math.hypot(x-a,y-b)>22)return false
        held='flap'
      }
      draw()
    },
    move(previous,[x,y]){
      position=[x,y]
      if(held==='flap'){
        const {at:[a,b],fold:[c,d]}=flaps[state.folds]
        const dx=c-a,dy=d-b
        progress=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
      }
      draw()
    },
    end([x,y]){
      const gesture=held
      held=undefined
      if(gesture==='rice'&&Math.hypot(x-217,y-89)<31){addRice();return}
      if(gesture==='flap'&&progress>=.85&&Math.hypot(x-flaps[state.folds].fold[0],y-flaps[state.folds].fold[1])<24){
        progress=0;crease();return
      }
      progress=0
      draw()
      report(gesture==='rice'?say('Place the rice in the centre of the leaf.','วางข้าวไว้กลางใบตอง'):
        say('Pull the flap farther inward.','พับใบตองเข้าด้านในอีกนิด'))
    },
    cancel(){held=undefined;progress=0;draw()},
  })
  draw()
  return {control:scoop}
}

const fishTrays=[
  {at:[270,52],name:['Small','เล็ก'],length:30,size:.7},
  {at:[270,91],name:['Medium','กลาง'],length:38,size:.88},
  {at:[270,130],name:['Large','ใหญ่'],length:46,size:1.06},
]
const catchOrder=[2,0,1]

function drawFish(ctx,x,y,size){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(size,size)
  polygon(ctx,[[-25,0],[-18,-6],[-8,-7],[5,-5],[21,-2],[28,-7],[27,7],[20,2],
    [8,5],[-7,7],[-18,6]],'#63887e')
  polygon(ctx,[[-24,2],[-14,2],[-3,3],[9,2],[17,1],[8,5],[-7,7],[-18,6]],'#aac3a3')
  outline(ctx,[[-14,-5],[-5,-7],[6,-6],[17,-3]],'#476b62',1.35)
  outline(ctx,[[-14,-3],[-11,0],[-15,4]],'#436158',1)
  for(const [a,b] of [[-8,-4],[1,-2],[8,-2],[12,1],[-3,1]])oval(ctx,a,b,1.8,1.2,'#526960')
  oval(ctx,-19,-1,1.8,1.8,'#e8ce8f')
  oval(ctx,-19,-1,1,1,'#324446')
  ctx.restore()
}

function fishWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.stocked??=0
  state.weighed??=false
  const tools=element(stage,'div',undefined,'workshop-tools')
  const weigh=button(tools,say('Weigh fish','ชั่งปลา'), weighFish)
  const tray=fieldSelect(tools,say('Display tray','ถาดจัดปลา'))
  fishTrays.forEach(({name},i)=>{element(tray,'option',say(...name)).value=i})
  const stock=button(tools,say('Stock tray','จัดปลาลงถาด'),()=>stockFish(Number(tray.value)))
  const ready=button(tools,say('Open stall','เปิดแผงขายปลา'),finish)
  ready.className='workshop-finish'
  let held, position

  function draw(){
    const stocked=catchOrder.slice(0,state.stocked)
    const complete=state.stocked===catchOrder.length
    const fish=fishTrays[catchOrder[state.stocked]]
    backdrop(ctx,'festival')
    polygon(ctx,[[0,139],[65,133],[115,137],[189,132],[360,139],[360,170],[0,170]],'#7f6b54')
    for(const x of [206,334])outline(ctx,[[x,21],[x,155]],'#8e6253',4)
    polygon(ctx,[[198,19],[341,19],[352,33],[190,33]],'#ba6957')
    for(let x=201;x<343;x+=23)polygon(ctx,[[x,19],[x+9,19],[x+13,33],[x+2,33]],'#f0c187')
    for(const [i,{at:[x,y],length,name,size}] of fishTrays.entries()){
      oval(ctx,x,y,length,9,stocked.includes(i)?'#b69f78':'#7d7563')
      oval(ctx,x,y-2,length-4,6.7,stocked.includes(i)?'#d7bf8c':'#a59a7e')
      if(stocked.includes(i))drawFish(ctx,x,y-4,size)
      ctx.fillStyle='#fff0c9'
      ctx.font='11px system-ui, sans-serif'
      ctx.textAlign='center'
      ctx.fillText(say(...name),x,y+19)
    }
    oval(ctx,55,120,34,11,'#6b584d')
    if(fish&&!state.weighed&&!held)drawFish(ctx,55,114,fish.size*.88)
    polygon(ctx,[[20,119],[28,140],[79,140],[90,119]],'#b08957')
    for(let x=30;x<86;x+=7)outline(ctx,[[x,120],[Math.max(29,Math.min(79,x)),139]],'#936c49',1)
    oval(ctx,149,144,23,5,'#5f5147')
    oval(ctx,149,128,17,16,'#a99b75')
    oval(ctx,149,128,13,12,'#e9d4ad')
    const indicator=state.weighed?catchOrder[state.stocked]-1:-1
    outline(ctx,[[149,129],[149+indicator*8,121]],'#ad5e52',1.8)
    oval(ctx,149,129,1.8,1.8,'#775d49')
    oval(ctx,149,106,36,7,fish&&!state.weighed&&held?'#eecf9b':'#bba783')
    if(fish&&state.weighed&&!held)drawFish(ctx,149,102,fish.size)
    if(held)drawFish(ctx,...position,fish.size)
    for(const [i,option] of Array.from(tray.options).entries())option.disabled=stocked.includes(i)
    if(!complete&&stocked.includes(Number(tray.value)))tray.value=Array.from(tray.options).find(option=>!option.disabled).value
    weigh.hidden=complete||state.weighed
    weigh.disabled=recorded||complete||state.weighed
    tray.parentElement.hidden=stock.hidden=complete||!state.weighed
    tray.disabled=stock.disabled=recorded||complete||!state.weighed
    ready.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function weighFish(){
    if(recorded||held||state.weighed||state.stocked===catchOrder.length)return
    const focused=document.activeElement===weigh
    state.weighed=true
    draw()
    const [en,th]=fishTrays[catchOrder[state.stocked]].name
    report(say('The scale shows '+en.toLowerCase()+'. Choose that tray.','ตาชั่งระบุขนาด'+th+' เลือกถาดขนาดนั้น'))
    if(focused)tray.focus()
  }
  function stockFish(index){
    if(recorded||held||!state.weighed)return
    if(index!==catchOrder[state.stocked]){
      state.missed=true
      report(say('Choose the tray that matches the fish size.','เลือกถาดให้ตรงกับขนาดปลา'))
      return
    }
    const focused=document.activeElement===stock
    state.stocked++
    state.weighed=false
    draw()
    const complete=state.stocked===catchOrder.length
    report(say(state.stocked+' of 3 trays stocked.','จัดปลาแล้ว '+state.stocked+' จาก 3 ถาด'))
    if(focused)(complete?ready:weigh).focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.stocked===catchOrder.length)return false
      const [a,b]=state.weighed?[149,103]:[55,115]
      if(Math.abs(x-a)>38||Math.abs(y-b)>21)return false
      held=true;position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      held=false
      draw()
      if(!state.weighed){
        if(Math.abs(x-149)<36&&Math.abs(y-106)<18)weighFish()
        else report(say('Set the fish on the scale first.','วางปลาบนตาชั่งก่อน'))
        return
      }
      const index=fishTrays.findIndex(({at:[a,b],length})=>Math.abs(x-a)<=length&&Math.abs(y-b)<15)
      if(index>=0)stockFish(index)
      else report(say('Move the fish to a display tray.','ลากปลาไปวางบนถาดจัดปลา'))
    },
    cancel(){held=false;draw()},
  })
  draw()
  return {control:weigh}
}

export const foodWorkshops={
  'egg-tray':eggWorkshop,
  'rice-parcel':riceWorkshop,
  'fish-stall':fishWorkshop,
}
