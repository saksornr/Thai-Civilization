import { backdrop } from './workshop-scenery.js'
import { effectsEnabled } from './culture-audio.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const fairInstructions={
  'ya-mo-dance':[
    'Follow the practice cues at the Ya Mo fair stage. Swipe the fan left, up or right when its arrow appears, or use the matching button.',
    'ทำตามสัญญาณซ้อมที่เวทีงานย่าโม ปัดพัดไปทางซ้าย ขึ้น หรือขวาตามลูกศร หรือกดปุ่มทิศทางที่ตรงกัน',
  ],
  'fair-spotlight':[
    'Aim and focus the spotlight for each of the three scenes at the Thung Si Mueang fair. Drag across the scene or use the first slider to aim. Use the second slider to narrow or widen the beam.',
    'เล็งและปรับลำแสงไฟสำหรับฉากทั้งสามในงานทุ่งศรีเมือง ลากในฉากหรือใช้แถบเลื่อนแรกเพื่อเล็ง แล้วใช้แถบเลื่อนที่สองเพื่อปรับความกว้างของลำแสง',
  ],
  'memorial-labels':[
    'Match the three labels to the monument, fair banner and programme on the Phraya Phichai exhibit. Drag a card to its display, or select a label and display and press Attach label.',
    'จับคู่ป้ายสามใบกับอนุสาวรีย์ ธงงาน และกำหนดการในแบบจัดแสดงพระยาพิชัย ลากป้ายไปยังตำแหน่ง หรือเลือกป้ายกับตำแหน่งแล้วกดติดป้าย',
  ],
  'fair-rhythm':[
    'Play a practice cue and echo it on the three percussion pads. The numbered cue strip shows the same pattern with sound off. Tap the pads or use the buttons.',
    'เล่นสัญญาณซ้อมแล้วตีเครื่องเคาะสามตัวตามจังหวะ แถบตัวเลขแสดงลำดับเดียวกันเมื่อปิดเสียง แตะเครื่องเคาะหรือใช้ปุ่มก็ได้',
  ],
}

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const arrows=['←','↑','→']
const cues=[0,1,2,0,2,1,0,2]

function danceWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.fanSteps??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const names=[['Sweep left','ปัดซ้าย'],['Lift fan','ยกพัด'],['Sweep right','ปัดขวา']]
  const gestures=names.map((name,i)=>button(controls,say(...name),()=>gesture(i)))
  const done=button(controls,say('Finish practice','จบการซ้อม'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.fanSteps===cues.length
  let origin
  function draw(){
    backdrop(ctx,'dance')
    polygon(ctx,[[0,0],[63,0],[39,94],[0,137]],'#965f62')
    polygon(ctx,[[360,0],[298,0],[322,94],[360,137]],'#965f62')
    oval(ctx,180,140,108,18,'#ae8066')
    const posture=state.fanSteps?cues[state.fanSteps-1]:1
    const fan=[[-43,68],[0,33],[43,68]][posture]
    polygon(ctx,[[164,81],[195,81],[206,133],[152,133]],'#b76d62')
    outline(ctx,[[157,103],[201,103]],'#e9bc79',2.8)
    oval(ctx,180,67,10,12,'#d5a77d')
    polygon(ctx,[[167,62],[180,44],[193,62]],'#d3a261')
    outline(ctx,[[180,87],[180+fan[0]*.7,fan[1]+19],[180+fan[0],fan[1]+7]],'#deb083',3.5)
    const [x,y]=[180+fan[0],fan[1]]
    polygon(ctx,[[x,y+9],[x-23,y-5],[x-14,y-14],[x,y-18],[x+14,y-14],[x+23,y-5]],'#e4ba7a')
    for(const dx of [-18,-9,0,9,18])outline(ctx,[[x,y+9],[x+dx,y-10]],'#b37c63',.85)
    for(const [i,move] of cues.entries()){
      const px=77+i*29
      oval(ctx,px,154,10,8,i<state.fanSteps?'#9ba788':i===state.fanSteps?'#efd086':'#72605b')
      ctx.fillStyle=i===state.fanSteps?'#523f37':'#edcf9c'
      ctx.font='bold 12px system-ui,sans-serif'
      ctx.textAlign='center'
      ctx.fillText(i<state.fanSteps?'✓':arrows[move],px,158)
    }
    for(const control of gestures)control.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The practice phrase is complete.','ซ้อมครบชุดท่าแล้ว'):
      say('Cue ','ท่าที่ ')+(state.fanSteps+1)+' / '+cues.length+' · '+say(...names[cues[state.fanSteps]])
  }
  function gesture(i){
    if(recorded||complete())return
    if(i!==cues[state.fanSteps]){
      state.missed=true
      return report(say('Follow the highlighted arrow.','ทำตามลูกศรที่เน้นไว้'))
    }
    state.fanSteps++
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start(point){if(complete())return false;origin=point},
    move(){},
    end([x,y]){
      const dx=x-origin[0],dy=y-origin[1]
      if(Math.hypot(dx,dy)<23)return
      if(dy<0&&Math.abs(dy)>Math.abs(dx))gesture(1)
      else if(Math.abs(dx)>Math.abs(dy))gesture(dx<0?0:2)
    },
  })
  draw()
  return {control:gestures[0]}
}

const lightScenes=[
  {x:73,width:26,name:['Lantern entrance','ทางเข้าโคมไฟ']},
  {x:180,width:44,name:['Craft stall','แผงงานฝีมือ']},
  {x:285,width:62,name:['Performance stage','เวทีการแสดง']},
]
function spotlightWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.litScenes??=0
  state.lightX??=180
  state.lightWidth??=44
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const sliders=[['Aim light','เล็งไฟ',36,324,'lightX'],['Beam width','ความกว้างลำแสง',16,77,'lightWidth']].map(([en,th,min,max,key])=>{
    const label=element(controls,'label',say(en,th),'workshop-field')
    const input=slider(label,say(en,th),min,max)
    input.oninput=()=>{state[key]=input.valueAsNumber;draw()}
    return input
  })
  const mark=button(controls,say('Set lighting cue','บันทึกคิวไฟ'),setCue)
  const done=button(controls,say('Finish lighting','จัดไฟครบแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.litScenes===lightScenes.length
  const scene=()=>lightScenes[state.litScenes]
  const aligned=()=>!complete()&&Math.abs(state.lightX-scene().x)<=13
  const fitted=()=>!complete()&&Math.abs(state.lightWidth-scene().width)<=9
  function draw(){
    state.target=scene()
    backdrop(ctx,'spotlight')
    for(let x=60;x<=310;x+=14)oval(ctx,x,26+Math.sin(x/41)*8,2.2,2.2,'#d9ae79')
    for(const [i,target] of lightScenes.entries()){
      const {x,width}=target
      const bright=i<state.litScenes||i===state.litScenes&&aligned()&&fitted()
      ctx.fillStyle=bright?'#d7ad77':'#9f886c'
      ctx.fillRect(x-width*.55,87,width*1.1,46)
      polygon(ctx,[[x-width*.68,89],[x-width*.5,76],[x+width*.5,76],[x+width*.68,89]],
        i===1?'#b57760':'#856c67')
      if(i===0)oval(ctx,x,100,7,9,'#c18462')
      if(i===1)for(const dx of [-14,0,14])oval(ctx,x+dx,115,5,3,'#c5a86f')
      if(i===2)outline(ctx,[[x-17,126],[x-17,105],[x+16,105],[x+16,126]],'#59494b',2)
      if(i===state.litScenes){
        ctx.setLineDash([3,4])
        outline(ctx,[[x-width/2,143],[x+width/2,143]],'#f0cf93',1.6)
        ctx.setLineDash([])
      }
    }
    if(!complete()){
      const {lightX:x,lightWidth:w}=state
      polygon(ctx,[[167,14],[192,14],[x+w/2,143],[x-w/2,143]],aligned()&&fitted()?'#f5d58569':'#eadbaf38')
    }
    for(const [i,input] of sliders.entries()){
      input.value=i?state.lightWidth:state.lightX
      input.parentElement.hidden=complete()
    }
    if(!complete()){
      sliders[0].setAttribute('aria-valuetext',aligned()?say('Over the scene','ตรงกลางฉาก'):
        state.lightX<scene().x?say('Aim right','เล็งไปทางขวา'):say('Aim left','เล็งไปทางซ้าย'))
      sliders[1].setAttribute('aria-valuetext',fitted()?say('Beam fits','ขนาดพอดี'):
        state.lightWidth<scene().width?say('Widen the beam','เพิ่มความกว้าง'):say('Narrow the beam','ลดความกว้าง'))
    }
    mark.hidden=complete()
    mark.classList.toggle('workshop-finish',aligned()&&fitted())
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('All three fair scenes are lit.','จัดไฟครบทั้งสามฉากแล้ว'):
      say(...scene().name)+' · '+(state.litScenes+1)+' / '+lightScenes.length
  }
  function setCue(){
    if(recorded||complete())return
    if(!aligned())return report(say('Move the beam to the highlighted scene.', 'เลื่อนลำแสงไปยังฉากที่เน้นไว้'))
    if(!fitted())return report(say('Match the width of the dashed guide.', 'ปรับความกว้างให้พอดีกับเส้นประ'))
    state.error=Math.max(state.error??0,Math.abs(state.lightX-scene().x),Math.abs(state.lightWidth-scene().width))
    state.litScenes++
    draw()
    if(complete())done.focus()
  }
  const move=([x])=>{state.lightX=clamp(Math.round(x),36,324);draw()}
  if(!recorded)drag(canvas,{
    start(point){if(complete())return false;move(point)},
    move(previous,next){move(next)},
  })
  draw()
  return {control:sliders[0]}
}

const panels=[
  {name:['The memorial statue','อนุสาวรีย์'],label:['A bronze figure in memory of Phraya Phichai','รูปสำริดเพื่อรำลึกถึงพระยาพิชัย'],x:71,shelf:183},
  {name:['The fair banner','ธงงาน'],label:['A banner marking the entrance to the fair','ธงที่บอกทางเข้างาน'],x:181,shelf:292},
  {name:['The stage programme','กำหนดการเวที'],label:['A timetable for the performances','ตารางการแสดงบนเวที'],x:289,shelf:70},
]
function memorialWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.gallery??=[]
  const controls=element(stage,'div',undefined,'workshop-tools')
  const card=fieldSelect(controls,say('Caption card','ป้ายคำอธิบาย'))
  const display=fieldSelect(controls,say('Exhibit','แบบจัดแสดง'))
  for(const [i,panel] of panels.entries()){
    element(card,'option',say(...panel.label)).value=i
    element(display,'option',say(...panel.name)).value=i
  }
  const place=button(controls,say('Attach label','ติดป้าย'),()=>attach(Number(card.value),Number(display.value)))
  const done=button(controls,say('Open the gallery','เปิดนิทรรศการ'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.gallery.length===panels.length
  let held=-1,point
  function icon(i,x,y){
    if(i===0){
      polygon(ctx,[[x-19,y+17],[x+19,y+17],[x+24,y+26],[x-24,y+26]],'#d2b78f')
      polygon(ctx,[[x-7,y-9],[x+7,y-9],[x+9,y+15],[x-10,y+15]],'#8d7957')
      oval(ctx,x,y-14,6,7,'#a1906d')
    }else if(i===1){
      outline(ctx,[[x-12,y-21],[x-12,y+23]],'#cdb083',2)
      polygon(ctx,[[x-11,y-18],[x+20,y-18],[x+12,y-4],[x+18,y+9],[x-11,y+9]],'#ad7261')
    }else{
      ctx.fillStyle='#d1ba92'
      ctx.fillRect(x-14,y-17,28,38)
      for(let n=-10;n<=15;n+=6)outline(ctx,[[x-8,y+n],[x+8-n%3,y+n]],'#9d8267',1.3)
    }
  }
  function ticket(i,x,y){
    ctx.fillStyle='#e2cb9d'
    ctx.fillRect(x-30,y-9,60,18)
    ctx.fillStyle='#634e40'
    ctx.textAlign='center'
    ctx.font='bold 10px system-ui,sans-serif'
    ctx.fillText(String.fromCharCode(65+i),x-20,y+3)
    for(const dy of [-3,3])outline(ctx,[[x-9,y+dy],[x+22,y+dy]],'#ae9773',1)
  }
  function draw(){
    backdrop(ctx,'gallery')
    for(const [i,{x,shelf}] of panels.entries()){
      ctx.fillStyle='#61554b'
      ctx.fillRect(x-42,21,84,88)
      icon(i,x,54)
      if(state.gallery.includes(i))ticket(i,x,96)
      else{
        outline(ctx,[[x-24,101],[x+24,101]],'#b99b74',1.2)
        if(held!==i)ticket(i,shelf,142)
      }
    }
    if(held>=0)ticket(held,...point)
    for(const select of [card,display]){
      for(const option of select.options)option.disabled=state.gallery.includes(Number(option.value))
      if(select.selectedOptions[0]?.disabled)select.value=[...select.options].find(option=>!option.disabled)?.value??''
      select.parentElement.hidden=complete()
    }
    place.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('Every exhibit has its label.', 'ติดป้ายครบทุกแบบจัดแสดงแล้ว'):
      say('Labels placed ', 'ป้ายที่ติดแล้ว ')+state.gallery.length+' / '+panels.length
  }
  function attach(i,slot){
    if(recorded||complete())return
    if(i!==slot||state.gallery.includes(i)){
      state.missed=true
      return report(say('Read the label and try the display it describes.',
        'อ่านป้ายแล้วเลือกแบบจัดแสดงที่ตรงกับคำอธิบาย'))
    }
    state.gallery.push(i)
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(y<124||complete())return false
      held=panels.findIndex((panel,i)=>!state.gallery.includes(i)&&Math.abs(x-panel.shelf)<33)
      if(held<0)return false
      point=[x,y];draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const i=held
      held=-1
      const slot=panels.findIndex(panel=>Math.abs(panel.x-x)<41)
      if(slot>=0&&y<113){
        if(i!==slot)draw()
        attach(i,slot)
      }else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:card}
}

const rhythms=[[0,1,0],[1,0,2,1],[2,0,1,2,0]]
const drums=[
  {name:['Low drum','กลองเสียงต่ำ'],freq:106,x:86,color:'#bb845d'},
  {name:['High drum','กลองเสียงสูง'],freq:189,x:180,color:'#cfa269'},
  {name:['Wood click','เสียงไม้เคาะ'],freq:368,x:274,color:'#a57756'},
]
function rhythmWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.phrase??=0
  state.beats??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const hear=button(controls,say('Play practice cue','เล่นสัญญาณซ้อม'),listen)
  const pads=drums.map((drum,i)=>button(controls,say(...drum.name),()=>beat(i)))
  const done=button(controls,say('Finish percussion practice','ซ้อมเครื่องเคาะเสร็จแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const readout=element(stage,'p')
  const complete=()=>state.phrase===rhythms.length
  let ready=false,reveal=false,last=-1,tapped,context
  function silence(){
    context?.close().catch(()=>{})
    context=null
  }
  document.addEventListener('thaiciv:mute',silence)
  function play(sequence){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio||!effectsEnabled())return
    try{
      context??=new Audio()
      context.resume().catch(()=>{})
      const now=context.currentTime+.025
      for(const [i,id] of sequence.entries()){
        const tone=context.createOscillator(),envelope=context.createGain(),at=now+i*.21
        tone.type=id===2?'triangle':'sine'
        tone.frequency.setValueAtTime(drums[id].freq,at)
        tone.frequency.exponentialRampToValueAtTime(drums[id].freq*.65,at+.16)
        envelope.gain.setValueAtTime(.12,at)
        envelope.gain.exponentialRampToValueAtTime(.0001,at+.16)
        tone.connect(envelope).connect(context.destination)
        tone.start(at)
        tone.stop(at+.17)
        tone.onended=()=>{tone.disconnect();envelope.disconnect()}
      }
    }catch{}
  }
  function draw(){
    backdrop(ctx,'rhythm')
    for(const [i,drum] of drums.entries()){
      const {x,color}=drum,y=101
      polygon(ctx,[[x-28,y],[x+28,y],[x+20,y+36],[x-20,y+36]],color)
      oval(ctx,x,y,29,14,i===last?'#edc480':'#bdab87')
      for(const dx of [-17,17])outline(ctx,[[x+dx,y+8],[x+dx*.8,y+32]],'#e0b47e',1.25)
      ctx.font='bold 13px system-ui,sans-serif'
      ctx.textAlign='center'
      ctx.fillStyle='#584a43'
      ctx.fillText(i+1,x,y+4)
    }
    const phrase=rhythms[Math.min(state.phrase,rhythms.length-1)]
    for(const [i,id] of phrase.entries()){
      const x=180+(i-(phrase.length-1)/2)*29
      oval(ctx,x,42,10,9,complete()||i<state.beats?'#92a681':'#8d7b73')
      ctx.fillStyle='#f5d9a4'
      ctx.font='bold 12px system-ui,sans-serif'
      ctx.fillText(complete()||i<state.beats?'✓':reveal?String(id+1):'·',x,46)
    }
    for(const control of pads){control.disabled=!ready;control.hidden=complete()}
    hear.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('Three practice cues echoed.', 'เล่นตามสัญญาณครบสามชุดแล้ว'):
      say('Phrase ', 'ชุดจังหวะที่ ')+(state.phrase+1)+' / '+rhythms.length
    readout.textContent=!complete()&&reveal?phrase.map(id=>say(...drums[id].name)).join(' · '):''
  }
  function listen(){
    if(recorded||complete())return
    ready=reveal=true
    state.beats=0
    last=-1
    play(rhythms[state.phrase])
    draw()
  }
  function beat(i){
    if(recorded||complete()||!ready)return
    last=i
    play([i])
    reveal=false
    if(i!==rhythms[state.phrase][state.beats]){
      state.beats=0
      reveal=true
      state.missed=true
      report(say('Try the phrase again from its first beat.', 'ลองเล่นใหม่ตั้งแต่จังหวะแรกของชุด'))
      draw()
      return
    }
    state.beats++
    if(state.beats===rhythms[state.phrase].length){
      state.phrase++
      state.beats=0
      ready=false
      report(say('Phrase matched.', 'เล่นตรงกับชุดจังหวะแล้ว'))
      draw()
      if(complete())done.focus()
      else hear.focus()
      return
    }
    draw()
  }
  if(!recorded)drag(canvas,{
    start(point){if(!ready||complete())return false;tapped=point},
    move(){},
    end([x,y]){
      if(Math.hypot(x-tapped[0],y-tapped[1])>14||y<79||y>136)return
      const i=drums.findIndex(drum=>Math.abs(x-drum.x)<=34)
      if(i>=0)beat(i)
    },
  })
  draw()
  return {control:hear,destroy:()=>{
    document.removeEventListener('thaiciv:mute',silence)
    silence()
  }}
}

export const fairWorkshops={
  'ya-mo-dance':danceWorkshop,'fair-spotlight':spotlightWorkshop,
  'memorial-labels':memorialWorkshop,'fair-rhythm':rhythmWorkshop,
}
