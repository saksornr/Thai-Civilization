import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const heritageInstructions={
  'brick-prang':[
    'Drag each brick section from the tray into its matching outline. Start with the stepped base and build upward to the crown. With a keyboard, choose a section and press Place section.',
    'ลากส่วนก่ออิฐจากถาดไปใส่ในช่องที่มีรูปตรงกัน เริ่มจากฐานซ้อนชั้นแล้วก่อขึ้นไปจนถึงยอด ถ้าใช้แป้นพิมพ์ ให้เลือกส่วนแล้วกดวางส่วนก่ออิฐ',
  ],
  'shop-shutters':[
    'Drag the left handle left and the right handle right to fold the timber shutters against the doorposts. You can also use the two shutter sliders. Open the shop when both sides are folded back.',
    'ลากมือจับซ้ายไปทางซ้ายและมือจับขวาไปทางขวาเพื่อพับบานไม้ชิดวงกบ หรือใช้แถบเลื่อนบานไม้ทั้งสองด้าน เมื่อพับครบแล้วให้กดเปิดร้าน',
  ],
  'phuan-sweets':[
    'Drag the wooden roller all the way across the tray to press the krayasat flat. Then drag down each marked line to cut three pieces. You can also use the roller slider and Cut next line.',
    'ลากลูกกลิ้งไม้ให้สุดถาดเพื่อคลึงกระยาสารทให้เรียบ แล้วลากลงตามรอยที่ทำไว้ทีละเส้นเพื่อตัดเป็นสามชิ้น หรือใช้แถบเลื่อนลูกกลิ้งและปุ่มตัดตามรอยถัดไป',
  ],
}

const prangSections=[
  {at:[228,134],tray:[65,132],name:['Stepped base','ฐานซ้อนชั้น'],
    points:[[-57,13],[-57,4],[-49,4],[-49,-4],[-41,-4],[-41,-13],[41,-13],[41,-4],[49,-4],[49,4],[57,4],[57,13]]},
  {at:[228,103],tray:[65,97],name:['Arched niche','ส่วนซุ้มโค้ง'],
    points:[[-41,18],[-36,11],[-36,-17],[36,-17],[36,11],[41,18]]},
  {at:[228,80],tray:[65,63],name:['Decorative cornice','บัวคั่นชั้น'],
    points:[[-36,6],[-41,1],[-37,-3],[-32,-3],[-32,-8],[32,-8],[32,-3],[37,-3],[41,1],[36,6]]},
  {at:[228,49],tray:[65,27],name:['Tapered crown','ยอดสอบ'],
    points:[[-32,23],[-31,14],[-26,14],[-25,5],[-21,5],[-19,-4],[-15,-4],[-13,-13],[-9,-13],
      [-6,-22],[0,-29],[6,-22],[9,-13],[13,-13],[15,-4],[19,-4],[21,5],[25,5],[26,14],[31,14],[32,23]]},
]

function masonry(ctx,index,x,y,scale=1,outlineColor){
  const points=prangSections[index].points
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  if(outlineColor){
    polygon(ctx,points,'#a38d7935')
    ctx.setLineDash([4,4])
    outline(ctx,[...points,points[0]],outlineColor,1.3)
  }else{
    const shape=new Path2D()
    shape.moveTo(...points[0])
    for(const point of points.slice(1))shape.lineTo(...point)
    shape.closePath()
    const terracotta=ctx.createLinearGradient(-43,-20,44,16)
    terracotta.addColorStop(0,'#d49b74')
    terracotta.addColorStop(1,'#935645')
    ctx.fillStyle=terracotta
    ctx.fill(shape)
    ctx.save()
    ctx.clip(shape)
    for(let row=0;row<9;row++){
      const y=row*6-29
      outline(ctx,[[-59,y],[59,y]],'#f4c89975',.8)
      for(let joint=-54+row%2*8;joint<59;joint+=16)
        outline(ctx,[[joint,y],[joint,y+6]],'#f6c99a65',.7)
    }
    ctx.restore()
    outline(ctx,[...points,points[0]],'#edb68a',1)
    if(index===1){
      const arch=new Path2D('M-12 16 L-12 -3 Q-8 -12 0 -15 Q8 -12 12 -3 L12 16 Z')
      ctx.fillStyle='#855448'
      ctx.fill(arch)
      ctx.lineWidth=2.3
      ctx.strokeStyle='#dfab7e'
      ctx.stroke(arch)
      outline(ctx,[[-16,16],[16,16]],'#e7b284',2)
    }
  }
  ctx.restore()
}

function prangWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.layers??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const section=fieldSelect(tools,say('Brick section','ส่วนก่ออิฐ'))
  prangSections.forEach(({name},i)=>{element(section,'option',say(...name)).value=i})
  const place=button(tools,say('Place section','วางส่วนก่ออิฐ'),()=>build(Number(section.value)))
  const done=button(tools,say('Finish prang','ก่อพระปรางค์เสร็จแล้ว'),finish)
  done.className='workshop-finish'
  let held=-1,position

  function draw(){
    backdrop(ctx,'masonry')
    polygon(ctx,[[0,141],[59,127],[110,135],[157,130],[255,139],[314,121],[360,126],[360,170],[0,170]],'#78896d')
    oval(ctx,284,155,71,7,'#7b9b8e')
    oval(ctx,227,148,72,8,'#4d624c77')
    ctx.fillStyle='#806e5e'
    ctx.fillRect(23,10,84,140)
    for(const [i,part] of prangSections.entries()){
      if(i<state.layers)masonry(ctx,i,...part.at)
      else{
        masonry(ctx,i,...part.at,1,i===state.layers?'#fff0bb':'#dbceb890')
        if(i!==held)masonry(ctx,i,...part.tray,.62)
      }
    }
    if(held>=0)masonry(ctx,held,...position,.8)
    const complete=state.layers===prangSections.length
    for(const [i,option] of Array.from(section.options).entries())option.disabled=i<state.layers
    if(!complete&&Number(section.value)<state.layers)section.value=state.layers
    section.parentElement.hidden=place.hidden=complete
    section.disabled=place.disabled=recorded||complete
    done.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function build(index){
    if(recorded||held>=0||state.layers===prangSections.length)return
    if(index!==state.layers){
      state.missed=true
      report(say('Build the section below this one first.','ก่อส่วนที่อยู่ด้านล่างก่อน'))
      return
    }
    const focused=document.activeElement===place
    state.layers++
    draw()
    report(say(state.layers+' of 4 sections built.','ก่อแล้ว '+state.layers+' จาก 4 ส่วน'))
    if(focused&&state.layers===prangSections.length)done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=prangSections.findIndex(({tray:[a,b]},i)=>i>=state.layers&&Math.abs(x-a)<39&&Math.abs(y-b)<16)
      if(held<0)return false
      position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const index=held
      held=-1
      draw()
      const [a,b]=prangSections[index].at
      if(Math.abs(x-a)<43&&Math.abs(y-b)<16)build(index)
      else{
        state.missed=true
        report(say('Fit the section into its matching outline.','วางส่วนก่ออิฐให้ตรงกับช่องของมัน'))
      }
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:section}
}

const shutterSides=[['Left shutters','บานไม้ซ้าย'],['Right shutters','บานไม้ขวา']]
const shutterTravel=95

function shopWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.openings??=[0,0]
  const tools=element(stage,'div',undefined,'workshop-tools')
  const shutters=shutterSides.map(name=>{
    const label=element(tools,'label',say(...name),'workshop-field')
    return slider(label,say(...name),0,100)
  })
  const open=button(tools,say('Open shop','เปิดร้าน'),finish)
  open.className='workshop-finish'
  let held=-1,grabX,from
  const handleX=index=>index===0?174-state.openings[0]*shutterTravel/100:186+state.openings[1]*shutterTravel/100

  function draw(){
    backdrop(ctx,'shutters')
    oval(ctx,180,153,154,10,'#6a5a57a0')
    ctx.fillStyle='#8b6252'
    ctx.fillRect(54,26,251,119)
    for(let y=28;y<144;y+=5)outline(ctx,[[54,y],[305,y]],'#ba8e68',.85)
    polygon(ctx,[[41,27],[55,14],[304,14],[319,27]],'#523e40')
    for(const x of [92,151,209,268]){
      ctx.fillStyle='#544b4b'
      ctx.fillRect(x-19,33,38,25)
      ctx.fillStyle='#8a9876'
      ctx.fillRect(x-15,37,30,17)
      for(let y=39;y<=52;y+=4)outline(ctx,[[x-14,y],[x+14,y]],'#576f61',.85)
    }
    ctx.fillStyle='#4d4242'
    ctx.fillRect(65,72,230,70)
    outline(ctx,[[70,112],[290,112]],'#c09b71',4)
    for(const [x,y,colour] of [[110,97,'#bc795e'],[144,99,'#cf965d'],[226,99,'#7e9b7d'],[251,97,'#9e6c61']]){
      oval(ctx,x,y+8,9,8,colour)
      oval(ctx,x,y,6,2,'#d7ae7d')
    }
    polygon(ctx,[[133,117],[223,117],[226,138],[128,138]],'#a27455')
    for(const x of [70,286]){
      ctx.fillStyle='#ce9c6b'
      ctx.fillRect(x,64,4,81)
    }
    outline(ctx,[[52,65],[308,65]],'#ddb181',3)
    outline(ctx,[[51,145],[309,145]],'#c39770',3.2)
    for(const i of [0,1]){
      const h=handleX(i),outer=i===0?74:286,edge=h+(i===0?6:-6)
      const panelWidth=(edge-outer)/4
      for(let leaf=0;leaf<4;leaf++){
        const a=outer+leaf*panelWidth,b=a+panelWidth
        const bevel=state.openings[i]*.04*(leaf%2?1:-1)
        polygon(ctx,[[a,72],[b,72+bevel],[b,141-bevel],[a,141]],leaf%2?'#648479':'#759085')
        outline(ctx,[[a,72],[a,141]],'#9bad8b',1.2)
        outline(ctx,[[a+panelWidth*.5,77],[a+panelWidth*.5,136]],'#4f756d',.8)
      }
      if(state.openings[i]<100){
        oval(ctx,h,106,4.5,5.5,'#f2cc82')
        if(held<0){
          const dir=i===0?-1:1
          outline(ctx,[[h+dir*7,106],[h+dir*18,106],[h+dir*14,102]],'#f4d8a7',1.4)
          outline(ctx,[[h+dir*18,106],[h+dir*14,110]],'#f4d8a7',1.4)
        }
      }
    }
    const complete=state.openings.every(amount=>amount===100)
    shutters.forEach((control,i)=>{
      control.value=state.openings[i]
      control.parentElement.hidden=complete
      control.disabled=recorded||complete
      control.setAttribute('aria-valuetext',say(state.openings[i]+'% open','เปิด '+state.openings[i]+'%'))
    })
    open.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function turn(index,amount){
    if(recorded)return
    const previous=state.openings[index]
    const focused=document.activeElement===shutters[index]
    state.openings[index]=Math.min(100,Math.max(0,Math.round(amount)))
    state.gap=Math.max(state.gap??0,Math.abs(state.openings[1]-state.openings[0]))
    draw()
    if(previous===100||state.openings[index]!==100)return
    const complete=state.openings.every(value=>value===100)
    report(complete?say('Both sides are fully open.','พับบานไม้เปิดครบทั้งสองด้านแล้ว'):
      say('One side is open. Open the other side.','เปิดแล้วหนึ่งด้าน เปิดอีกด้านให้สุด'))
    if(focused)(complete?open:shutters[1-index]).focus()
  }
  for(const [i,control] of shutters.entries())control.oninput=()=>{
    if(held<0)turn(i,control.valueAsNumber)
    else control.value=state.openings[i]
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      const index=x<180?0:1
      if(y<73||y>143||state.openings[index]===100||Math.abs(x-handleX(index))>24)return false
      held=index
      grabX=x
      from=state.openings[index]
    },
    move(previous,[x]){turn(held,from+(x-grabX)*(held===0?-1:1)*100/shutterTravel)},
    end(){held=-1;draw()},
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:shutters[0]}
}

const riceCuts=[146,224]
const rollerStart=86
const rollerTravel=199
const cutTop=52
const cutBottom=126

function sweetsWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.rolled??=0
  state.cuts??=0
  const tools=element(stage,'div',undefined,'workshop-tools')
  const roller=slider(tools,say('Roll across tray','คลึงให้ทั่วถาด'),0,100)
  const cut=button(tools,say('Cut next line','ตัดตามรอยถัดไป'),slice)
  const done=button(tools,say('Pack sweets','จัดขนมใส่ตะกร้า'),finish)
  done.className='workshop-finish'
  let gesture,grabX,from,cutAligned,cutY=cutTop
  const rollerX=()=>rollerStart+state.rolled*rollerTravel/100

  function draw(){
    const rolled=state.rolled===100
    const complete=state.cuts===riceCuts.length
    backdrop(ctx,'kitchen')
    oval(ctx,180,145,139,10,'#58464088')
    ctx.fillStyle='#8f674c'
    ctx.fillRect(56,41,258,98)
    ctx.fillStyle='#d7ac75'
    ctx.fillRect(61,45,248,88)
    ctx.fillStyle='#805d49'
    ctx.fillRect(69,51,232,77)
    ctx.fillStyle='#b27a48'
    ctx.fillRect(71,53,228,73)
    const pressed=rollerX()
    ctx.fillStyle='#cc965a'
    ctx.fillRect(71,53,rolled?228:pressed-71,73)
    for(let i=0;i<112;i++){
      const x=76+(i*47)%218,y=57+(i*23)%64
      const flat=rolled||x<=pressed
      oval(ctx,x,y,flat?2.2:3.2,flat?1.15:1.7,['#e2b67d','#68463a','#eed098','#ad6947'][i%4])
    }
    if(!rolled){
      outline(ctx,[[pressed,37],[pressed,144]],'#a36a46',5)
      const rollShade=ctx.createLinearGradient(pressed-8,0,pressed+8,0)
      rollShade.addColorStop(0,'#d59965')
      rollShade.addColorStop(.45,'#f6c98d')
      rollShade.addColorStop(1,'#a76c4c')
      ctx.fillStyle=rollShade
      ctx.fillRect(pressed-8,45,16,88)
      if(!gesture){
        outline(ctx,[[pressed+13,37],[pressed+26,37],[pressed+23,33]],'#f8dbab',1.5)
        outline(ctx,[[pressed+26,37],[pressed+23,41]],'#f8dbab',1.5)
      }
    }else{
      for(const [i,x] of riceCuts.entries()){
        if(i<state.cuts){
          ctx.fillStyle='#7d5947'
          ctx.fillRect(x-2,cutTop,4,cutBottom-cutTop)
        }else{
          ctx.setLineDash([3,4])
          outline(ctx,[[x,cutTop],[x,cutBottom]],i===state.cuts?'#fff1b4':'#e2ba86',1.7)
          ctx.setLineDash([])
        }
      }
      if(gesture==='cut'&&!complete){
        const x=riceCuts[state.cuts]
        if(cutY>cutTop)outline(ctx,[[x,cutTop],[x,cutY]],'#745041',2.8)
        polygon(ctx,[[x-5,cutY-7],[x+11,cutY-7],[x+6,cutY+1],[x-7,cutY+1]],'#ede0c5')
        outline(ctx,[[x+10,cutY-4],[x+25,cutY-4]],'#a1684a',4)
      }
    }
    roller.value=state.rolled
    roller.hidden=rolled
    roller.disabled=recorded||rolled
    roller.setAttribute('aria-valuetext',say(state.rolled+'% pressed','คลึงแล้ว '+state.rolled+'%'))
    cut.hidden=!rolled||complete
    cut.disabled=recorded||!rolled||complete
    done.disabled=recorded||!complete
    tools.hidden=recorded
  }
  function roll(amount){
    if(recorded||state.rolled===100)return
    const focused=document.activeElement===roller
    state.rolled=Math.max(0,Math.min(100,Math.round(amount)))
    draw()
    if(state.rolled===100){
      report(say('The sheet is even. Follow the first cutting guide.','คลึงเรียบแล้ว ตัดตามรอยแรก'))
      if(focused)cut.focus()
    }
  }
  function slice(){
    if(recorded||gesture||state.rolled!==100||state.cuts===riceCuts.length)return
    const focused=document.activeElement===cut
    state.cuts++
    draw()
    const complete=state.cuts===riceCuts.length
    report(complete?say('Three pieces are ready for the basket.','ขนมสามชิ้นพร้อมจัดใส่ตะกร้าแล้ว'):
      say('First cut complete. Follow the next line.','ตัดรอยแรกแล้ว ตัดตามรอยถัดไป'))
    if(focused&&complete)done.focus()
  }
  roller.oninput=()=>{
    if(!gesture)roll(roller.valueAsNumber)
    else roller.value=state.rolled
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(state.rolled<100){
        if(Math.abs(x-rollerX())>25||y<33||y>145)return false
        gesture='roll'
        grabX=x
        from=state.rolled
      }else{
        if(state.cuts===riceCuts.length||Math.abs(x-riceCuts[state.cuts])>19||Math.abs(y-cutTop)>20)return false
        gesture='cut'
        cutAligned=true
        cutY=cutTop
      }
      draw()
    },
    move(previous,[x,y]){
      if(gesture==='roll')roll(from+(x-grabX)*100/rollerTravel)
      else{
        cutAligned=cutAligned&&Math.abs(x-riceCuts[state.cuts])<22
        cutY=cutAligned?Math.max(cutTop,Math.min(cutBottom,y)):cutTop
        draw()
      }
    },
    end([x,y]){
      const cutting=gesture==='cut'
      gesture=undefined
      if(cutting){
        if(cutAligned&&cutY>=cutBottom-5&&Math.abs(x-riceCuts[state.cuts])<22&&y>=cutBottom-5){slice();return}
        report(say('Draw the cut all the way down the marked line.','ลากตัดให้สุดตามรอยที่ทำไว้'))
      }
      draw()
    },
    cancel(){gesture=undefined;cutY=cutTop;draw()},
  })
  draw()
  return {control:roller}
}

export const heritageWorkshops={
  'brick-prang':prangWorkshop,
  'shop-shutters':shopWorkshop,
  'phuan-sweets':sweetsWorkshop,
}
