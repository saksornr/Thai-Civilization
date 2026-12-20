import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, nearSegment, outline, oval, polygon, slider } from './culture-workshop-ui.js'
import { studio } from './festival-illustration.js'

export const localInstructions={
  'festival-launch':[
    'Swipe up from each decorated rocket to send it into the sky. You can also press Launch rocket. Watch both rockets rise to finish the festival display.',
    'ปัดขึ้นจากบั้งไฟประดับแต่ละลูกเพื่อส่งขึ้นฟ้า หรือกดปุ่มปล่อยบั้งไฟ ชมบั้งไฟทั้งสองลูกขึ้นฟ้าเพื่อจบการแสดง',
  ],
  'fruit-buffet':[
    'Drag the four fruits from the tray to any empty spots on the platter. With a keyboard, choose a fruit and a spot, then press Place fruit. Serve the platter when it is full.',
    'ลากผลไม้ทั้งสี่ชนิดจากถาดไปวางในช่องว่างช่องใดก็ได้บนจานใหญ่ ถ้าใช้แป้นพิมพ์ ให้เลือกผลไม้และตำแหน่ง แล้วกดวางผลไม้ เมื่อจัดครบแล้วให้กดนำจานไปเสิร์ฟ',
  ],
  'rooster-bowl':[
    'Brush over the guide dots to paint the rooster, its tail, the peony and the banana leaves. With a keyboard, choose a motif and press Brush stroke until its guide dots are filled.',
    'ลากพู่กันผ่านจุดนำทางเพื่อระบายสีตัวไก่ หางไก่ ดอกโบตั๋น และใบกล้วย ถ้าใช้แป้นพิมพ์ ให้เลือกลายแล้วกดลงสีด้วยพู่กันจนระบายครบทุกจุด',
  ],
}

const rocketPositions=[110,241]
const rocketPalettes=[['#ce6360','#f2ca7f'],['#498e88','#f4d078']]
const launchDuration=950

function festivalRocket(ctx,x,y,index){
  const [body,trim]=rocketPalettes[index]
  ctx.save()
  ctx.translate(x,y)
  polygon(ctx,[[-6,-12],[0,-21],[6,-12],[6,12],[-6,12]],body)
  outline(ctx,[[0,12],[0,24]],trim,1.6)
  for(const offset of [-10,-1,8]){
    outline(ctx,[[-5,offset],[5,offset]],trim,1.6)
    oval(ctx,0,offset-4,1.4,1.8,trim)
  }
  ctx.restore()
}

function rocketWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.launched??=0
  state.angle??=50
  const targets=[67,34]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const tools=element(stage,'div',undefined,'workshop-tools')
  const aim=element(tools,'label',undefined,'workshop-field rocket-aim')
  const gauge=element(aim,'span')
  const angle=slider(aim,say('Launch angle','มุมปล่อย'),0,100)
  angle.oninput=()=>{state.angle=angle.valueAsNumber;draw()}
  const launch=button(tools,say('Launch rocket','ปล่อยบั้งไฟ'),send)
  launch.className='workshop-finish'
  const result=element(stage,'p',say('Both rockets reached the sky.','บั้งไฟทั้งสองลูกขึ้นฟ้าแล้ว'))
  let frame=0, start, swiping=false

  function draw(progress=0){
    const complete=state.launched===rocketPositions.length
    backdrop(ctx,'rockets')
    for(const [x,y] of [[35,42],[182,62],[306,26]]){
      oval(ctx,x,y,24,4.5,'#f4d2ab88')
      oval(ctx,x+8,y-3,12,5,'#f4d2ab88')
    }
    polygon(ctx,[[0,126],[36,104],[59,111],[106,104],[153,119],[197,110],[234,116],
      [291,101],[330,113],[360,103],[360,170],[0,170]],'#62785f')
    polygon(ctx,[[0,145],[78,141],[150,147],[269,141],[360,145],[360,170],[0,170]],'#9d7858')
    outline(ctx,[[0,149],[360,149]],'#d1a276',2)
    for(const [index,x] of rocketPositions.entries()){
      const launched=index<state.launched
      const rising=index===state.launched&&start!==undefined
      const y=launched?26:rising?130-114*progress:130
      const offset=(state.angles?.[index]??state.angle)-50
      const travel=offset*(launched?1:rising?progress:0)
      if(launched||rising){
        for(let puffY=y+21;puffY<144;puffY+=10)
          oval(ctx,x+offset*(144-puffY)/114+3*Math.sin(puffY/11),puffY,4+puffY/60,3,'#f4e4bd9a')
      }
      if(rising&&progress>.05)oval(ctx,x+travel,y+17,3,8,'#ffd47c')
      festivalRocket(ctx,x+travel,y,index)
      if(launched){
        for(let ray=0;ray<10;ray++){
          const a=ray*Math.PI/5
          const r=17+ray%2*5
          oval(ctx,x+offset+Math.sin(a)*r,y+Math.cos(a)*r,1.4,1.4,'#ffe48f')
        }
      }
    }
    if(!complete&&start===undefined){
      const x=rocketPositions[state.launched]
      const target=targets[state.launched]
      const y=35
      const tx=x+target-50
      ctx.strokeStyle='#ffdd7f';ctx.lineWidth=3
      ctx.beginPath();ctx.arc(tx,y,11,0,Math.PI*2);ctx.stroke()
      ctx.setLineDash([2,4])
      outline(ctx,[[x,103],[x+state.angle-50,y]],'#fff4cb',1.5)
      ctx.setLineDash([])
      oval(ctx,x+state.angle-50,y,3,3,Math.abs(state.angle-target)<=3?'#ffda55':'#fff6dc')
      gauge.textContent=say('Angle ','มุม ')+state.angle+say(' · Target ',' · เป้า ')+target
      angle.value=state.angle
    }
    angle.disabled=launch.disabled=recorded||complete||start!==undefined
    tools.hidden=recorded||complete
    result.hidden=!complete
  }
  function settle(){
    start=undefined
    state.launched++
    draw()
    if(state.launched===rocketPositions.length)finish()
    else {
      launch.focus({preventScroll:true})
      report(say('First rocket launched. Launch one more.','ปล่อยบั้งไฟแล้วหนึ่งลูก ปล่อยอีกหนึ่งลูก'))
    }
  }
  function tick(now){
    const progress=Math.min(1,Math.max(0,(now-start)/launchDuration))
    if(progress===1){settle();return}
    draw(progress)
    frame=requestAnimationFrame(tick)
  }
  function send(){
    if(launch.disabled)return
    state.angles??=[]
    state.angles[state.launched]=state.angle
    state.error=Math.max(state.error??0,Math.abs(state.angle-targets[state.launched]))
    if(reduced){settle();return}
    start=performance.now()
    draw()
    frame=requestAnimationFrame(tick)
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(launch.disabled||Math.abs(x-rocketPositions[state.launched])>26||y<101||y>158)return false
      swiping=true
    },
    move(previous,[,y]){
      if(swiping&&y<=77){swiping=false;send()}
    },
    end(){swiping=false},
    cancel(){swiping=false},
  })
  draw()
  return {control:launch,destroy:()=>cancelAnimationFrame(frame)}
}

const fruits=[
  {name:['Bananas','กล้วย'],origin:[51,57],draw(ctx){
    outline(ctx,[[-12,-5],[-9,4],[-3,9],[5,9],[12,2]],'#c99142',6)
    outline(ctx,[[-12,-7],[-9,3],[-3,7],[4,7],[11,1]],'#f4cc67',4)
    outline(ctx,[[-9,-9],[-5,0],[2,3],[9,-1]],'#ffe18a',4)
    outline(ctx,[[-13,-9],[-9,-10]],'#80714a',3)
  }},
  {name:['Watermelon','แตงโม'],origin:[51,82],draw(ctx){
    polygon(ctx,[[-13,-5],[13,-5],[9,2],[4,8],[-3,8],[-9,4]],'#59876b')
    polygon(ctx,[[-11,-5],[11,-5],[7,1],[3,5],[-3,5],[-8,1]],'#eb7971')
    for(const [x,y] of [[-6,-2],[0,1],[6,-2]])oval(ctx,x,y,.8,1.3,'#653e4a')
  }},
  {name:['Grapes','องุ่น'],origin:[51,108],draw(ctx){
    outline(ctx,[[0,-10],[4,-13]],'#8c9b6b',1.5)
    for(const [x,y] of [[-6,-5],[0,-6],[6,-6],[-4,1],[3,1],[0,7]])
      oval(ctx,x,y,3.6,3.8,(x+y)%2?'#89639b':'#704e86')
  }},
  {name:['Orange','ส้ม'],origin:[51,134],draw(ctx){
    oval(ctx,0,0,9,9,'#ed9b4a')
    oval(ctx,-3,-3,2.4,1.6,'#ffbf6b')
    outline(ctx,[[0,-7],[2,-10]],'#71794d',1.7)
    oval(ctx,5,-8,4,1.8,'#83a062')
  }},
]
const platterSpots=[
  {at:[184,90],name:['Back left','ด้านหลังซ้าย']}, {at:[248,90],name:['Back right','ด้านหลังขวา']},
  {at:[168,119],name:['Front left','ด้านหน้าซ้าย']}, {at:[263,119],name:['Front right','ด้านหน้าขวา']},
]

function paintFruit(ctx,index,x,y,scale=1){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(scale,scale)
  fruits[index].draw(ctx)
  ctx.restore()
}

function buffetWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.spots??=platterSpots.map(()=>-1)
  const tools=element(stage,'div',undefined,'workshop-tools')
  const fruit=fieldSelect(tools,say('Fruit','ผลไม้'))
  const spot=fieldSelect(tools,say('Serving spot','ตำแหน่งบนจาน'))
  fruits.forEach(({name},i)=>{element(fruit,'option',say(...name)).value=i})
  platterSpots.forEach(({name},i)=>{element(spot,'option',say(...name)).value=i})
  const place=button(tools,say('Place fruit','วางผลไม้'),()=>serveAt(Number(fruit.value),Number(spot.value)))
  const serve=button(tools,say('Serve platter','นำจานไปเสิร์ฟ'),finish)
  serve.className='workshop-finish'
  let held=-1, position

  function draw(){
    backdrop(ctx,'holiday')
    polygon(ctx,[[100,63],[227,62],[273,81],[273,101],[78,101]],'#5f6545')
    for(const [x,y] of [[141,42],[174,28],[207,42]]){
      polygon(ctx,[[x-15,66],[x-13,y+2],[x-7,y-4],[x,y-13],[x+7,y-4],[x+13,y+2],[x+15,66]],'#977268')
      outline(ctx,[[x-11,y+8],[x+11,y+8]],'#ebb074',1.2)
      polygon(ctx,[[x-4,66],[x-4,57],[x,52],[x+4,57],[x+4,66]],'#523834')
    }
    polygon(ctx,[[103,88],[319,88],[344,147],[111,147]],'#ab6056')
    polygon(ctx,[[111,147],[344,147],[339,163],[112,163]],'#834e4a')
    for(const y of [144,152])outline(ctx,[[114,y],[337,y]],'#e1a674',1.6)
    oval(ctx,216,107,85,38,'#815850')
    oval(ctx,216,103,84,35,'#ecd9ae')
    oval(ctx,216,103,76,29,'#f6e6c0')
    ctx.fillStyle='#5f3631'
    ctx.fillRect(26,43,50,108)
    outline(ctx,[[26,43],[76,43],[76,151],[26,151],[26,43]],'#d2b88e',1.8)
    for(const [index,{origin:[x,y]}] of fruits.entries()){
      if(index!==held&&!state.spots.includes(index))paintFruit(ctx,index,x,y)
    }
    for(const [index,{at:[x,y]}] of platterSpots.entries()){
      const item=state.spots[index]
      oval(ctx,x,y,15,8,item>=0?'#d1be98':held>=0?'#d6ad69':'#e6cb98')
      if(item>=0)paintFruit(ctx,item,x,y,1.2)
    }
    if(held>=0)paintFruit(ctx,held,...position,1.15)
    const remaining=state.spots.indexOf(-1)
    for(const [index,option] of Array.from(fruit.options).entries())option.disabled=state.spots.includes(index)
    for(const [index,option] of Array.from(spot.options).entries())option.disabled=state.spots[index]>=0
    if(remaining>=0){
      if(fruit.selectedOptions[0]?.disabled)fruit.value=Array.from(fruit.options).find(option=>!option.disabled).value
      if(spot.selectedOptions[0]?.disabled)spot.value=remaining
    }
    const complete=remaining<0
    fruit.disabled=spot.disabled=place.disabled=recorded||complete
    fruit.parentElement.hidden=spot.parentElement.hidden=place.hidden=complete
    tools.hidden=recorded
    serve.disabled=recorded||!complete
  }
  function serveAt(index,destination){
    if(recorded||state.spots.includes(index)||state.spots[destination]!==-1)return
    const focused=document.activeElement===place
    state.spots[destination]=index
    draw()
    const count=state.spots.filter(item=>item>=0).length
    report(say(count+' of 4 fruits on the platter.','จัดผลไม้ลงจานแล้ว '+count+' จาก 4 ชนิด'))
    if(focused&&count===fruits.length)serve.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      const index=fruits.findIndex(({origin:[a,b]},i)=>Math.abs(x-a)<=24&&Math.abs(y-b)<=12&&!state.spots.includes(i))
      if(index<0)return false
      held=index;position=[x,y];draw()
    },
    move(previous,next){position=next;draw()},
    end([x,y]){
      const index=held
      held=-1
      const destination=platterSpots.findIndex(({at:[a,b]},i)=>state.spots[i]===-1&&Math.abs(x-a)<=24&&Math.abs(y-b)<=13)
      if(destination>=0){serveAt(index,destination);return}
      draw()
      report(say('Try an empty spot on the platter.','ลองวางในช่องว่างบนจาน'))
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:fruit}
}

const bowlMotifs=[
  {name:['Peony','ดอกโบตั๋น'],color:'#b75e77',dots:[[96,99],[109,112],[124,97]],
    path:'M108 114 C88 115 85 98 96 96 C93 84 110 84 114 94 C125 84 135 95 127 104 C126 115 116 119 108 114 Z'},
  {name:['Rooster','ตัวไก่'],color:'#bb5446',dots:[[178,110],[162,103],[151,83]],
    path:'M184 107 C178 97 171 100 166 96 Q161 91 158 83 L162 76 L154 78 L151 72 L146 79 L139 78 L144 87 L135 90 L146 94 C144 107 159 117 173 119 Q184 119 184 107 Z'},
  {name:['Tail feathers','หางไก่'],color:'#40383c',dots:[[178,109],[194,103],[211,92]],
    path:'M171 114 C188 104 185 86 218 87 Q216 94 204 95 Q216 96 219 100 Q215 106 201 103 Q209 106 208 111 Q196 110 185 117 Z'},
  {name:['Banana leaves','ใบกล้วย'],color:'#557757',dots:[[244,121],[258,109],[273,95]],
    path:'M240 127 Q244 110 253 100 Q242 103 235 95 Q245 85 257 98 Q264 86 281 89 Q277 104 260 107 Q252 115 247 128 Z'},
]

function bowlWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.dabs??=bowlMotifs.map(()=>[])
  const motifs=bowlMotifs.map(motif=>({...motif,shape:new Path2D(motif.path)}))
  const bowl=new Path2D('M41 62 Q54 107 91 122 Q122 139 156 140 L205 140 Q244 137 270 124 Q302 110 319 62 Z')
  const tools=element(stage,'div',undefined,'workshop-tools')
  const motifChoice=fieldSelect(tools,say('Bowl motif','ลายบนชาม'))
  motifs.forEach(({name},i)=>{element(motifChoice,'option',say(...name)).value=i})
  const stroke=button(tools,say('Brush stroke','ลงสีด้วยพู่กัน'),()=>{
    const index=Number(motifChoice.value)
    paint(index,motifs[index].dots.findIndex((_,i)=>!state.dabs[index].includes(i)))
    update()
  })
  const done=button(tools,say('Finish bowl','ระบายสีชามเสร็จแล้ว'),finish)
  done.className='workshop-finish'

  const decorated=index=>state.dabs[index].length===motifs[index].dots.length
  function draw(){
    studio(ctx,'bowl')
    oval(ctx,180,146,133,9,'#3a1e219e')
    oval(ctx,180,145,68,5,'#2a1518a0')
    const glaze=ctx.createLinearGradient(0,60,0,141)
    glaze.addColorStop(0,'#fff2d7')
    glaze.addColorStop(.46,'#fff9de')
    glaze.addColorStop(1,'#c7ae85')
    ctx.fillStyle=glaze
    ctx.fill(bowl)
    ctx.save()
    ctx.clip(bowl)
    const shine=ctx.createLinearGradient(40,0,320,0)
    for(const [at,color] of [[0,'#543c305e'],[.2,'#ffffff1a'],[.31,'#ffffff7a'],[.47,'#fffcee05'],[.88,'#39465e28'],[1,'#8264457c']])
      shine.addColorStop(at,color)
    ctx.fillStyle=shine
    ctx.fill(bowl)
    ctx.strokeStyle='#336e69';ctx.lineWidth=1.5
    ctx.stroke(new Path2D('M44 72 Q176 100 316 72 M78 117 Q170 157 284 117'))
    ctx.restore()
    oval(ctx,180,63,139,20,'#98632c')
    oval(ctx,180,62,139,20,'#f5e3bc')
    oval(ctx,180,60,129,14,'#b6a17f')
    oval(ctx,180,65,122,10,'#cbb995')
    ctx.beginPath()
    ctx.ellipse(180,61,134,17,0,0,Math.PI*2)
    ctx.strokeStyle='#357670';ctx.lineWidth=1.32;ctx.stroke()
    outline(ctx,[[153,141],[207,141]],'#7d6140',5)
    outline(ctx,[[155,142],[206,142]],'#e4cca3',4)
    for(const [index,{shape,color,dots}] of motifs.entries()){
      ctx.fillStyle='#a8886940'
      ctx.fill(shape)
      ctx.save()
      ctx.clip(shape)
      if(decorated(index)){ctx.fillStyle=color;ctx.fill(shape)}
      else for(const dab of state.dabs[index])oval(ctx,...dots[dab],12,12,color)
      ctx.restore()
      for(const [i,[x,y]] of dots.entries()){
        if(!state.dabs[index].includes(i)){
          oval(ctx,x,y,3.1,3.1,'#765e50')
          oval(ctx,x,y,1.9,1.9,'#fff0c6')
        }
      }
    }
    if(decorated(0)){
      for(const [x,y] of [[103,98],[116,99],[110,109]])oval(ctx,x,y,3.6,2.2,'#d48491')
    }
    if(decorated(1)){
      oval(ctx,151,87,1.45,1.45,'#543d39')
      outline(ctx,[[160,103],[168,106],[176,104]],'#d98f72',1.8)
      outline(ctx,[[162,115],[158,125],[153,125]],'#8e6549',1.5)
      outline(ctx,[[170,116],[171,126],[166,127]],'#8e6549',1.5)
    }
    if(decorated(3))outline(ctx,[[247,121],[258,101],[273,94]],'#97a16f',1.2)
  }
  function paint(index,dab){
    if(dab<0||recorded||state.dabs[index].includes(dab))return false
    if(!state.dabs[index].length)state.order=(state.order??'')+index
    state.dabs[index].push(dab)
    return true
  }
  function update(){
    const focused=document.activeElement===stroke
    const remaining=motifs.findIndex((_,i)=>!decorated(i))
    const complete=remaining===-1
    for(const [index,option] of Array.from(motifChoice.options).entries())option.disabled=decorated(index)
    if(remaining>=0&&decorated(Number(motifChoice.value)))motifChoice.value=remaining
    motifChoice.disabled=stroke.disabled=recorded||complete
    motifChoice.parentElement.hidden=stroke.hidden=complete
    tools.hidden=recorded
    done.disabled=recorded||!complete
    draw()
    if(!recorded){
      const count=motifs.filter((_,i)=>decorated(i)).length
      report(say(count+' of 4 motifs painted.','ระบายสีแล้ว '+count+' จาก 4 ลาย'))
    }
    if(focused&&complete)done.focus()
  }
  function brush(previous,next){
    let changed=false
    for(const [index,{dots}] of motifs.entries()){
      for(const [dab,point] of dots.entries()){
        if(nearSegment(point,previous,next)&&paint(index,dab))changed=true
      }
    }
    if(changed)update()
  }
  if(!recorded)drag(canvas,{start:point=>brush(point,point),move:brush})
  draw()
  if(recorded)tools.hidden=true
  else done.disabled=true
  return {control:motifChoice}
}

export const localWorkshops={
  'festival-launch':rocketWorkshop,
  'fruit-buffet':buffetWorkshop,
  'rooster-bowl':bowlWorkshop,
}
