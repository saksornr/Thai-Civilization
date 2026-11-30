import { background, button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const journeyInstructions={
  'songkran-petals':[
    'Float three blossoms in the silver Songkran bowl, then swirl the water once clockwise. Drag the flowers into the bowl, then trace the ring, or use the buttons and Swirl slider.',
    'ลอยดอกไม้สามดอกในขันเงินสงกรานต์ แล้ววนน้ำตามเข็มนาฬิกาหนึ่งรอบ ลากดอกไม้ลงขันแล้วลากตามวงกลม หรือใช้ปุ่มกับแถบเลื่อนวนน้ำ',
  ],
  'mekong-survey':[
    'Scan three stretches of the Mekong in this illustrated legend. Drag the viewer or use its slider, observe the highlighted stretch, then log how many lights appear.',
    'สำรวจแม่น้ำโขงสามช่วงในภาพประกอบตำนาน ลากช่องมองหรือใช้แถบเลื่อน สังเกตช่วงที่เน้นไว้ แล้วบันทึกจำนวนแสงที่เห็น',
  ],
  'na-dun-flame':[
    'Keep the candle lit on the model path around the chedi. Move the shield to the side the breeze is coming from, then take a step. Drag the shield around the flame or use its angle slider.',
    'ประคองเปลวเทียนบนทางเดินรอบพระธาตุจำลอง เลื่อนที่กำบังไปด้านที่ลมพัดมาแล้วจึงเดินต่อ ลากที่กำบังไปรอบเปลวไฟหรือใช้แถบเลื่อนปรับมุม',
  ],
  'pasak-route':[
    'Trace the procession’s route from Wat Trai Phum to the Pa Sak landing. Follow the current clue and connect one stop at a time. You can also select a stop and press Move procession.',
    'ลากตามเส้นทางขบวนจากวัดไตรภูมิไปยังท่าน้ำป่าสัก ทำตามคำใบ้และเชื่อมจุดทีละแห่ง หรือเลือกจุดแล้วกดเคลื่อนขบวน',
  ],
}

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const pointAt=(x,y,rx,ry,deg)=>[x+rx*Math.cos(deg*Math.PI/180),y+ry*Math.sin(deg*Math.PI/180)]
const turnAt=([x,y],cx,cy,rx,ry)=>(Math.atan2((y-cy)/ry,(x-cx)/rx)*180/Math.PI+360)%360
const petals=[['Jasmine','ดอกมะลิ','#e9dbb8'],['Rose','ดอกกุหลาบ','#d99b99'],['Gold blossom','ดอกไม้สีทอง','#d2a560']]
const petalHome=[40,78,116]

function floatingFlower(ctx,i,x,y){
  for(let j=0;j<5;j++){
    const [px,py]=pointAt(x,y,5,4,j*72)
    oval(ctx,px,py,4,3.5,petals[i][2])
  }
  oval(ctx,x,y,2.5,2.5,'#c09067')
}
function songkranWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.floatingPetals??=[]
  state.swirlAngle??=0
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const pick=fieldSelect(controls,say('Blossom','ดอกไม้'))
  for(const [i,[en,th]] of petals.entries())element(pick,'option',say(en,th)).value=i
  const float=button(controls,say('Float blossom','ลอยดอกไม้'),()=>add(Number(pick.value)))
  const row=element(controls,'label',say('Swirl the water','วนน้ำ'),'workshop-field')
  const swirl=slider(row,say('Swirl the water','วนน้ำ'),0,360)
  swirl.oninput=()=>rotate(swirl.valueAsNumber)
  const done=button(controls,say('Set out the bowl','จัดวางขันน้ำ'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const loaded=()=>state.floatingPetals.length===petals.length
  const complete=()=>loaded()&&state.swirlAngle>=350
  let held=-1,previous,pointer,swirling=false

  function draw(){
    background(ctx,'#769c8d','#477674')
    oval(ctx,227,105,106,51,'#7e8887')
    oval(ctx,227,99,106,51,'#d2cac0')
    oval(ctx,227,97,94,44,'#8aaea8')
    oval(ctx,227,97,83,37,'#9bbab0')
    for(let j=0;j<25;j++){
      const [x,y]=pointAt(227,98,98,46,j*14.4)
      oval(ctx,x,y,2.2,1.3,'#efdfbc')
    }
    for(const i of state.floatingPetals){
      const [x,y]=pointAt(227,97,30+i*13,13+i*6,state.swirlAngle+i*120)
      outline(ctx,[[x-9,y+4],[x+3,y+4]],'#d2d9b6',.8)
      floatingFlower(ctx,i,x,y)
    }
    if(loaded()&&!complete()){
      const [x,y]=pointAt(227,97,76,32,state.swirlAngle)
      oval(ctx,x,y,5,4,'#f3d78f')
    }
    for(const [i,x] of petalHome.entries()){
      if(state.floatingPetals.includes(i)||held===i)continue
      oval(ctx,x,141,15,10,'#d3ae80')
      floatingFlower(ctx,i,x,139)
    }
    if(held>=0)floatingFlower(ctx,held,...pointer)
    for(const option of pick.options)option.disabled=state.floatingPetals.includes(Number(option.value))
    if(pick.selectedOptions[0]?.disabled)pick.value=[...pick.options].find(option=>!option.disabled)?.value??''
    pick.parentElement.hidden=float.hidden=loaded()
    row.hidden=!loaded()||complete()
    swirl.value=state.swirlAngle
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The petals have floated around the bowl.','ดอกไม้ลอยครบรอบขันแล้ว'):
      loaded()?say('Clockwise circle ', 'วนน้ำตามเข็ม ')+Math.round(state.swirlAngle/360*100)+'%':
        say('Blossoms afloat ', 'ดอกไม้ที่ลอยแล้ว ')+state.floatingPetals.length+' / 3'
  }
  function add(i){
    if(recorded||loaded()||state.floatingPetals.includes(i))return
    state.floatingPetals.push(i)
    draw()
    if(loaded())swirl.focus()
  }
  function rotate(value){
    if(recorded||!loaded()||complete())return
    state.swirlAngle=clamp(Math.round(value),0,360)
    draw()
    if(complete()){
      report(say('The Songkran bowl is ready.', 'ขันน้ำสงกรานต์พร้อมแล้ว'))
      done.focus()
    }
  }
  if(!recorded)drag(canvas,{
    start(point){
      const [x,y]=point
      if(complete())return false
      if(loaded()){
        if(Math.hypot((x-227)*.43,y-97)>48||Math.hypot((x-227)*.43,y-97)<11)return false
        previous=turnAt(point,227,97,76,32)
        swirling=true
        return
      }
      if(y<125)return false
      held=petalHome.findIndex((at,i)=>!state.floatingPetals.includes(i)&&Math.abs(x-at)<=17)
      if(held<0)return false
      pointer=point;draw()
    },
    move(previousPoint,next){
      if(swirling){
        const nextAngle=turnAt(next,227,97,76,32)
        const delta=(nextAngle-previous+540)%360-180
        previous=nextAngle
        if(Math.abs(delta)<110)rotate(state.swirlAngle+delta)
      }else{pointer=next;draw()}
    },
    end([x,y]){
      if(swirling){swirling=false;return}
      const i=held
      held=-1
      if(Math.hypot((x-227)*.46,y-97)<43)add(i)
      else draw()
    },
    cancel(){held=-1;swirling=false;draw()},
  })
  draw()
  return {control:pick}
}

const stretches=[
  {x:72,n:3,name:['Upstream','เหนือน้ำ']},
  {x:180,n:1,name:['Midstream','กลางลำน้ำ']},
  {x:288,n:4,name:['Downstream','ท้ายน้ำ']},
]
function surveyWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.logs??=0
  state.mekongAim??=180
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const row=element(controls,'label',say('Viewer position','ตำแหน่งช่องมอง'),'workshop-field')
  const aim=slider(row,say('Viewer position','ตำแหน่งช่องมอง'),31,329)
  const observe=button(controls,say('Observe stretch','สังเกตช่วงน้ำ'),look)
  const count=fieldSelect(controls,say('Lights counted','จำนวนแสง'))
  for(let i=1;i<=5;i++)element(count,'option',String(i)).value=i
  const log=button(controls,say('Log count','บันทึกจำนวน'),save)
  const done=button(controls,say('Finish the observer’s log','จบการบันทึก'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const note=element(stage,'p')
  const complete=()=>state.logs===stretches.length
  const over=()=>!complete()&&Math.abs(state.mekongAim-stretches[state.logs].x)<=27
  let seen=false
  function draw(){
    background(ctx,'#354058','#637779')
    polygon(ctx,[[0,89],[39,79],[76,86],[111,74],[143,83],[174,79],[202,91],[236,83],[282,70],[312,79],[360,74],[360,103],[0,103]],'#455949')
    ctx.fillStyle='#657a7e'
    ctx.fillRect(0,103,360,67)
    for(let i=0;i<16;i++){
      const x=(i*71+17)%360,y=108+i%4*11
      outline(ctx,[[x,y],[x+13,y]],'#a6ae9459',.8)
    }
    for(const [i,stretch] of stretches.entries()){
      const {x,n}=stretch
      oval(ctx,x,148,10,6,i<state.logs?'#a1b38e':i===state.logs?'#f2d38d':'#8d9787')
      if(i<state.logs||i===state.logs&&seen){
        for(let j=0;j<n;j++){
          const cx=x+(j-(n-1)/2)*16,cy=84-(j%3)*16
          oval(ctx,cx,cy,5,5,'#eeab6f44')
          oval(ctx,cx,cy,2.5,2.5,'#f1bb84')
        }
      }
    }
    if(!complete()){
      const x=state.mekongAim
      for(const dir of [-1,1]){
        const edge=x+dir*36
        outline(ctx,[[edge-dir*12,40],[edge,40],[edge,108],[edge-dir*12,108]],over()?'#f2d08b':'#e2c7a3',1.8)
      }
    }
    aim.value=state.mekongAim
    aim.setAttribute('aria-valuetext',over()?say('At highlighted stretch','ตรงช่วงที่เน้นไว้'):
      !complete()&&state.mekongAim<stretches[state.logs].x?say('Scan to the right','เลื่อนไปทางขวา'):say('Scan to the left','เลื่อนไปทางซ้าย'))
    row.hidden=observe.hidden=complete()
    count.parentElement.hidden=log.hidden=complete()||!seen
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('All three illustrated observations recorded.','บันทึกภาพสังเกตครบทั้งสามช่วงแล้ว'):
      say(...stretches[state.logs].name)+' · '+(state.logs+1)+' / 3'
    note.textContent=seen&&!complete()?say('Sample seen. Count the lit dots.', 'เห็นภาพตัวอย่างแล้ว นับจุดสว่างในภาพ'):''
  }
  function move(x){
    state.mekongAim=clamp(Math.round(x),31,329)
    if(!over())seen=false
    draw()
  }
  aim.oninput=()=>move(aim.valueAsNumber)
  function look(){
    if(recorded||complete())return
    if(!over())return report(say('Move the viewer to the highlighted stretch.', 'เลื่อนช่องมองไปยังช่วงน้ำที่เน้นไว้'))
    seen=true
    draw()
    count.focus()
  }
  function save(){
    if(recorded||complete()||!seen)return
    if(Number(count.value)!==stretches[state.logs].n)
      return report(say('Count the illuminated dots in the illustration again.', 'ลองนับจุดสว่างในภาพอีกครั้ง'))
    state.logs++
    seen=false
    draw()
    if(complete())done.focus()
    else aim.focus()
  }
  if(!recorded)drag(canvas,{
    start([x]){if(complete())return false;move(x)},
    move(previous,[x]){move(x)},
  })
  draw()
  return {control:aim}
}

const breezes=[213,277,329,250,308,199]
function candleWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.shieldAngle??=270
  state.candleSteps??=0
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const row=element(controls,'label',say('Shield angle','มุมที่กำบัง'),'workshop-field')
  const aim=slider(row,say('Shield angle','มุมที่กำบัง'),180,359)
  const onward=button(controls,say('Carry the candle','เดินพร้อมเทียน'),step)
  const done=button(controls,say('Finish the circuit','เดินครบรอบแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.candleSteps===breezes.length
  const source=()=>breezes[Math.min(state.candleSteps,breezes.length-1)]
  const covered=()=>Math.abs(state.shieldAngle-source())<=13
  const at=angle=>pointAt(180,96,67,51,angle)
  function draw(){
    background(ctx,'#545963','#8d8172')
    polygon(ctx,[[153,54],[208,54],[202,48],[197,48],[194,40],[190,40],
      [187,31],[184,31],[181,9],[179,31],[176,31],[173,40],[168,40],[163,48],[158,48]],'#c9c3a3')
    outline(ctx,[[143,58],[218,58]],'#f0ce8b',1.4)
    oval(ctx,180,96,71,49,'#b0a08458')
    ctx.setLineDash([3,5])
    outline(ctx,Array.from({length:21},(_,i)=>at(180+i*8.95)),'#dbc69a',1.2)
    ctx.setLineDash([])
    if(!complete()){
      const end=at(source()),outside=pointAt(180,96,104,72,source())
      outline(ctx,[outside,end],'#f7d085',2)
      const back=pointAt(180,96,79,61,source())
      outline(ctx,[[back[0]-4,back[1]],[end[0],end[1]],[back[0]+4,back[1]]],'#f7d085',1.75)
    }
    ctx.fillStyle='#dbc697'
    ctx.fillRect(175,104,10,20)
    outline(ctx,[[180,104],[180,99]],'#8d6853',1.1)
    const offset=covered()||complete()?0:source()<270?6:-6
    polygon(ctx,[[176,99],[174+offset,94],[180+offset,82],[186+offset,94],[185,100]],'#ecd084')
    oval(ctx,180+offset*.4,95,3,4,'#fff0be')
    const a=state.shieldAngle
    const guard=[at(a-12),at(a),at(a+12)]
    outline(ctx,guard,covered()?'#f2cf87':'#a3896a',9)
    outline(ctx,guard,'#c5aa7c',2)
    for(let i=0;i<breezes.length;i++)oval(ctx,117+i*25,148,4,3,i<state.candleSteps?'#f2ce89':'#aa9a81')
    aim.value=state.shieldAngle
    aim.setAttribute('aria-valuetext',covered()?say('Flame sheltered','กำบังเปลวเทียนแล้ว'):
      state.shieldAngle<source()?say('Turn clockwise','หมุนตามเข็ม'):say('Turn counterclockwise','หมุนทวนเข็ม'))
    row.hidden=onward.hidden=complete()
    onward.classList.toggle('workshop-finish',covered())
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The candle is still lit at the end of the circuit.','เทียนยังติดอยู่เมื่อเดินครบรอบ'):
      say('Steps around the chedi ', 'ก้าวรอบพระธาตุ ')+state.candleSteps+' / '+breezes.length
  }
  function position(value){state.shieldAngle=clamp(Math.round(value),180,359);draw()}
  function step(){
    if(recorded||complete())return
    if(!covered())return report(say('Put the shield between the breeze arrow and the flame.',
      'เลื่อนที่กำบังให้อยู่ระหว่างลูกศรลมกับเปลวเทียน'))
    state.candleSteps++
    draw()
    if(complete())done.focus()
  }
  aim.oninput=()=>position(aim.valueAsNumber)
  function move(point){
    const value=turnAt(point,180,96,67,51)
    if(value>=175)position(value)
  }
  if(!recorded)drag(canvas,{
    start(point){if(complete())return false;move(point)},
    move(previous,next){move(next)},
  })
  draw()
  return {control:aim}
}

const routeNodes=[
  {at:[59,105],name:['Wat Trai Phum','วัดไตรภูมิ']},
  {at:[117,72],name:['Procession street','ถนนขบวนแห่'],clue:['Leave the temple by the procession street.','ออกจากวัดไปตามถนนขบวนแห่']},
  {at:[193,101],name:['Riverbank','ริมแม่น้ำ'],clue:['Follow the street to the bank of the Pa Sak.','ตามถนนไปยังริมแม่น้ำป่าสัก']},
  {at:[254,78],name:['Ceremony landing','ท่าน้ำประกอบพิธี'],clue:['Walk along the bank to the landing.','เดินเลียบฝั่งไปยังท่าน้ำ']},
  {at:[298,105],name:['Boat on the Pa Sak','เรือในแม่น้ำป่าสัก'],clue:['From the landing, reach the boat in the river.','จากท่าน้ำไปยังเรือในแม่น้ำ']},
  {at:[121,129],name:['Market lane','ตรอกตลาด']},
  {at:[200,47],name:['Town square','ลานเมือง']},
]
const routeLinks=[[0,1],[1,2],[2,3],[3,4],[0,5],[1,6],[5,2],[6,3]]
const routeEnd=4
function routeWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.pasakStep??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const stop=fieldSelect(controls,say('Next stop','จุดถัดไป'))
  for(const [i,node] of routeNodes.entries())element(stop,'option',say(...node.name)).value=i
  const advance=button(controls,say('Move procession','เคลื่อนขบวน'),()=>moveTo(Number(stop.value)))
  const done=button(controls,say('Finish at the river','จบเส้นทางริมแม่น้ำ'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.pasakStep===routeEnd
  let tracing=false
  const hit=(x,y)=>routeNodes.findIndex(({at:[px,py]})=>Math.hypot(x-px,y-py)<=16)
  function draw(){
    background(ctx,'#9aab8e','#728779')
    polygon(ctx,[[260,0],[294,41],[277,80],[319,121],[360,146],[360,170],[294,170],[255,130],[227,104],[231,58],[223,0]],'#688e93')
    for(const [a,b] of routeLinks)outline(ctx,[routeNodes[a].at,routeNodes[b].at],
      b===a+1&&b<=state.pasakStep?'#ebce8e':'#b6aa83',b===a+1&&b<=state.pasakStep?5:2.5)
    for(const [i,{at:[x,y]}] of routeNodes.entries()){
      oval(ctx,x,y,13,11,i<=state.pasakStep?'#e8c380':'#697866')
      if(i===0)polygon(ctx,[[x-7,y+2],[x,y-6],[x+7,y+2]],'#795e49')
      if(i===4)polygon(ctx,[[x-9,y-1],[x+10,y-1],[x+5,y+4],[x-5,y+4]],'#a57451')
      if(i>0&&i<4){
        ctx.fillStyle=i<=state.pasakStep?'#775741':'#f2d8a5'
        ctx.font='bold 11px system-ui,sans-serif'
        ctx.textAlign='center'
        ctx.fillText(i,x,y+4)
      }
      if(i===state.pasakStep){
        outline(ctx,[[x-5,y-8],[x-5,y-25]],'#7b644e',2)
        polygon(ctx,[[x-4,y-24],[x+9,y-20],[x-4,y-15]],'#bd6d57')
      }
    }
    stop.parentElement.hidden=advance.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The model procession reached the Pa Sak.', 'ขบวนจำลองมาถึงแม่น้ำป่าสักแล้ว'):
      say(...routeNodes[state.pasakStep+1].clue)
  }
  function moveTo(i){
    if(recorded||complete()||i===state.pasakStep)return
    if(i!==state.pasakStep+1)
      return report(say('Follow the clue from the last checkpoint.', 'ตามคำใบ้จากจุดล่าสุด'))
    state.pasakStep++
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      tracing=hit(x,y)===state.pasakStep&&!complete()
      return tracing
    },
    move(previous,[x,y]){
      if(!tracing)return
      const i=hit(x,y)
      if(i>=0)moveTo(i)
    },
    end(){tracing=false},
    cancel(){tracing=false},
  })
  draw()
  return {control:stop}
}

export const journeyWorkshops={
  'songkran-petals':songkranWorkshop,'mekong-survey':surveyWorkshop,
  'na-dun-flame':candleWorkshop,'pasak-route':routeWorkshop,
}
