import { backdrop } from './workshop-scenery.js'
import { effectsEnabled } from './culture-audio.js'
import { button, drag, element, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const storyInstructions={
  'phawet-scroll':[
    'Unroll the illustrated Bun Phawet cloth from right to left. Centre each picture in the reading frame and reveal it in story order. You can also use the cloth slider.',
    'ลากคลี่ผ้าผะเหวดจากขวาไปซ้าย จัดภาพให้อยู่กลางกรอบแล้วเปิดอ่านทีละภาพตามลำดับเรื่อง หรือใช้แถบเลื่อนคลี่ผ้า',
  ],
  'dove-calls':[
    'Play the reference dove call. Try the three sample calls and select the one with the same rhythm. The bars and short and long labels show the rhythm if you play with sound off.',
    'ฟังเสียงนกเขาตัวอย่าง แล้วลองฟังสามเสียงและเลือกเสียงที่มีจังหวะเหมือนกัน แถบภาพและคำว่าสั้นหรือยาวช่วยให้เทียบจังหวะได้เมื่อปิดเสียง',
  ],
}

const story=[
  {x:82,kind:'elephant',title:['The gift of the elephant','การให้ช้างเป็นทาน'],
    text:['Vessantara gives the royal elephant to visitors from another kingdom.','พระเวสสันดรพระราชทานช้างคู่บ้านคู่เมืองแก่ผู้มาเยือนจากต่างเมือง']},
  {x:244,kind:'forest',title:['Exile in the forest','การเดินทางไปอยู่ในป่า'],
    text:['Vessantara and his family leave the city and live in the forest.','พระเวสสันดรและครอบครัวออกจากเมืองไปอยู่ในป่า']},
  {x:402,kind:'city',title:['The return to the city','การเสด็จกลับเข้าเมือง'],
    text:['The family is reunited and returns to the city in a procession.','ครอบครัวได้กลับมาพร้อมหน้าและเดินทางกลับเข้าเมืองพร้อมขบวน']},
]

function paintStory(ctx,x,y,kind){
  ctx.save()
  ctx.translate(x,y)
  ctx.fillStyle='#efdaaa'
  ctx.fillRect(-62,-32,124,71)
  polygon(ctx,[[-62,24],[-41,4],[-20,9],[8,-2],[29,6],[62,4],[62,39],[-62,39]],'#c4b783')
  if(kind==='elephant'){
    oval(ctx,-10,6,30,17,'#768d88')
    oval(ctx,22,2,14,13,'#8faaa1')
    oval(ctx,14,7,7,9,'#a1b2a0')
    ctx.fillStyle='#b3805f'
    ctx.fillRect(-27,-6,30,18)
    outline(ctx,[[-25,-4],[0,-4]],'#f1c785',2)
    for(const leg of [-29,-11,5,16])outline(ctx,[[leg,15],[leg,31]],'#7f9a92',5)
    outline(ctx,[[31,4],[37,16],[35,23],[30,24]],'#8faaa1',5)
    outline(ctx,[[33,10],[40,11]],'#f3dab0',1.7)
    oval(ctx,27,-1,1.5,1.5,'#524f45')
  }else if(kind==='forest'){
    for(const [treeX,treeY] of [[-42,-8],[-23,-17],[42,-13],[56,2]]){
      outline(ctx,[[treeX,treeY],[treeX,25]],'#7d6b4d',3)
      oval(ctx,treeX,treeY,13,9,'#76876a')
    }
    polygon(ctx,[[0,5],[16,-7],[31,5]],'#8d5b48')
    ctx.fillStyle='#c79965'
    ctx.fillRect(4,5,24,22)
    ctx.fillStyle='#775e48'
    ctx.fillRect(12,12,7,15)
    oval(ctx,-12,8,4,4,'#aa7653')
    outline(ctx,[[-12,16],[-12,27]],'#ad634a',6)
  }else{
    polygon(ctx,[[-42,26],[-42,-6],[-31,-6],[-31,-12],[-18,-12],[-18,-16],[18,-16],
      [18,-12],[31,-12],[31,-6],[42,-6],[42,26]],'#ac7859')
    polygon(ctx,[[-24,-15],[0,-28],[24,-15]],'#8d634b')
    polygon(ctx,[[-10,26],[-10,10],[0,2],[10,10],[10,26]],'#e7c489')
    for(const [pX,color] of [[-47,'#ab624b'],[-29,'#be8d58'],[21,'#8e7553'],[42,'#96674f']]){
      oval(ctx,pX,16,3.4,3.4,'#9a6149')
      outline(ctx,[[pX,24],[pX,34]],color,6)
    }
  }
  ctx.restore()
}

function scrollWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.clothOffset??=0
  state.storySeen??=0
  const max=430
  const tools=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const field=element(tools,'label',say('Cloth position','ตำแหน่งผ้าผะเหวด'),'workshop-field')
  const view=slider(field,say('Cloth position','ตำแหน่งผ้าผะเหวด'),0,max)
  view.step=2
  const reveal=button(tools,say('Read framed picture','อ่านภาพในกรอบ'),read)
  const done=button(tools,say('Finish the story','อ่านเรื่องจบแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.storySeen===story.length
  const current=()=>story.findIndex(panel=>Math.abs(panel.x-state.clothOffset)<=20)
  let grab

  function draw(){
    backdrop(ctx,'gallery')
    const start=98-state.clothOffset, length=562, end=start+length
    ctx.fillStyle='#b78357'
    ctx.fillRect(start,30,length,108)
    outline(ctx,[[start,37],[end,37]],'#f4cc8b',2)
    outline(ctx,[[start,130],[end,130]],'#f4cc8b',2)
    for(const [i,panel] of story.entries()){
      const x=180+panel.x-state.clothOffset
      paintStory(ctx,x,79,panel.kind)
      outline(ctx,[[x-63,44],[x+63,44],[x+63,120],[x-63,120],[x-63,44]],
        i<state.storySeen?'#eec87c':'#946446',2)
    }
    for(const x of [start,end]){
      ctx.fillStyle='#7a4e3a'
      ctx.fillRect(x-7,20,14,129)
      oval(ctx,x,20,7,4,'#a97454')
    }
    const colour=current()===state.storySeen?'#f7dd9b':'#eae1c6'
    for(const side of [-1,1]){
      const edge=180+side*66
      outline(ctx,[[edge-side*13,40],[edge,40],[edge,53]],colour,2)
      outline(ctx,[[edge-side*13,124],[edge,124],[edge,111]],colour,2)
    }
    for(let i=0;i<story.length;i++)oval(ctx,164+i*16,151,4,4,i<state.storySeen?'#f2c579':'#8f7e67')
    view.value=state.clothOffset
    const index=current()
    view.setAttribute('aria-valuetext',index>=0?say(...story[index].title):
      say('Between pictures','อยู่ระหว่างภาพ'))
    caption.textContent=state.storySeen?say(...story[state.storySeen-1].text):
      say('First picture: look for the elephant.','ภาพแรก มองหาช้าง')
    view.disabled=reveal.disabled=complete()
    done.disabled=!complete()
    tools.hidden=recorded
  }
  function read(){
    if(recorded||complete())return
    const index=current()
    if(index<0){
      state.missed=true
      report(say('Centre a picture inside the frame.','เลื่อนให้ภาพอยู่กลางกรอบ'))
      return
    }
    if(index!==state.storySeen){
      state.missed=true
      report(say('Find the next picture in order. Look for '+story[state.storySeen].title[0].toLowerCase()+'.',
        'หาภาพถัดไปตามลำดับ มองหาภาพ'+story[state.storySeen].title[1]))
      return
    }
    state.clothOffset=story[index].x
    state.storySeen++
    draw()
    report(say(...story[index].title))
    if(complete())done.focus()
  }
  view.oninput=()=>{
    state.clothOffset=view.valueAsNumber
    draw()
  }
  if(!recorded)drag(canvas,{
    start([x]){
      if(complete())return false
      grab=[x,state.clothOffset]
    },
    move(previous,[x]){
      state.clothOffset=Math.max(0,Math.min(max,2*Math.round((grab[1]+(grab[0]-x)*2)/2)))
      draw()
    },
  })
  draw()
  return {control:view}
}

const rhythms=[
  [.15,.15,.38],
  [.37,.15,.15],
  [.15,.38,.15],
]
const callOrders=[[1,0,2],[0,2,1],[2,1,0]]

function doveWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.doveRound??=0
  let selected=-1,listened=false,context,voices=[]
  const reference=button(stage,say('Play reference call','เล่นเสียงตัวอย่าง'),()=>{
    listened=true
    play(rhythms[state.doveRound])
    describe(say('Reference','เสียงตัวอย่าง'),rhythms[state.doveRound])
    draw()
  })
  const tools=element(stage,'div',undefined,'workshop-tools')
  const options=['A','B','C'].map((letter,i)=>button(tools,say('Call '+letter,'เสียง '+letter),()=>{
    selected=i
    const rhythm=rhythms[callOrders[state.doveRound][i]]
    play(rhythm)
    describe(say('Call '+letter,'เสียง '+letter),rhythm)
    draw()
  }))
  const confirm=button(tools,say('Choose matching call','เลือกเสียงที่ตรงกัน'),check)
  confirm.className='workshop-finish'
  const done=button(stage,say('Finish listening','ฟังครบแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.doveRound===rhythms.length
  const describe=(name,rhythm)=>report(name+' · '+rhythm.map(t=>t>.25?say('long','ยาว'):say('short','สั้น')).join(' / '))

  function silence(){
    for(const source of voices){
      source.disconnect()
      source.stop()
    }
    voices=[]
  }
  document.addEventListener('thaiciv:mute',silence)
  function play(rhythm){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio||!effectsEnabled())return
    try{
      context??=new Audio()
      silence()
      context.resume().catch(()=>{})
      let at=context.currentTime+.045
      for(const [i,length] of rhythm.entries()){
        const voice=context.createOscillator()
        const envelope=context.createGain()
        voice.frequency.setValueAtTime(490+i*18,at)
        voice.frequency.linearRampToValueAtTime(355+i*12,at+length)
        envelope.gain.setValueAtTime(.0001,at)
        envelope.gain.exponentialRampToValueAtTime(.10,at+length*.24)
        envelope.gain.exponentialRampToValueAtTime(.0001,at+length)
        voice.connect(envelope).connect(context.destination)
        voice.start(at)
        voice.stop(at+length+.01)
        voice.onended=()=>{
          voice.disconnect()
          envelope.disconnect()
          voices=voices.filter(source=>source!==voice)
        }
        voices.push(voice)
        at+=length+.115
      }
    }catch{}
  }
  function track(x,y,rhythm,highlight){
    const colour=highlight?'#f0b970':'#d7c796'
    let offset=0
    for(const length of rhythm){
      const width=length*72
      outline(ctx,[[x+offset,y],[x+offset+width,y]],colour,5)
      offset+=width+7
    }
  }

  function draw(){
    backdrop(ctx,'doves')
    oval(ctx,178,155,190,34,'#6a8c80')
    for(const x of [32,83,285,325]){
      outline(ctx,[[x,101],[x,31]],'#6c7c64',2)
      for(const dir of [-1,1])outline(ctx,[[x,30],[x+dir*15,21],[x+dir*23,33]],'#7f916d',1.5)
    }
    const index=Math.min(state.doveRound,rhythms.length-1)
    ctx.textAlign='center'
    ctx.font='bold 12px system-ui,sans-serif'
    if(listened||complete())track(147,24,rhythms[index],true)
    for(const [i,rhythm] of callOrders[index].entries()){
      const x=64+i*116
      outline(ctx,[[x-30,112],[x-30,48],[x+24,48],[x+24,112]],'#b8aa81',1)
      polygon(ctx,[[x-34,49],[x-19,37],[x+14,37],[x+28,49]],'#b18e66')
      for(let bar=-25;bar<=20;bar+=7)outline(ctx,[[x+bar,50],[x+bar,103]],'#a69571',.7)
      oval(ctx,x-5,80,12,7,'#ffe9b8')
      oval(ctx,x-7,79,9,4,'#b79475')
      polygon(ctx,[[x+8,71],[x+14,75],[x+8,76]],'#eea65c')
      oval(ctx,x+4,74,6,6,'#f4d7a1')
      oval(ctx,x+5,73,1.2,1.2,'#251d22')
      outline(ctx,[[x-14,82],[x-23,87]],'#a48f76',3)
      outline(ctx,[[x-8,95],[x+10,95]],'#c0a789',2)
      ctx.fillStyle=selected===i?'#f4ca82':'#f5e7c7'
      ctx.fillText('ABC'[i],x-4,126)
      track(x-33,142,rhythms[rhythm],selected===i)
    }
    for(const [i,control] of options.entries()){
      control.hidden=complete()
      control.setAttribute('aria-pressed',String(i===selected))
    }
    reference.hidden=tools.hidden=recorded||complete()
    confirm.disabled=!listened||selected<0
    done.hidden=recorded||!complete()
    caption.textContent=complete()?say('Three matching rhythms found.','จับคู่จังหวะได้ครบสามเสียงแล้ว'):
      say('Round '+(index+1)+' of 3','รอบ '+(index+1)+' จาก 3')
  }
  function check(){
    if(recorded||complete()||!listened||selected<0)return
    if(callOrders[state.doveRound][selected]!==state.doveRound){
      state.missed=true
      report(say('Compare where the long note falls and try another call.',
        'ลองฟังว่าช่วงเสียงยาวอยู่ตรงไหน แล้วเลือกเสียงอื่น'))
      return
    }
    state.doveRound++
    selected=-1
    listened=false
    silence()
    draw()
    report(say('Rhythm matched.','จังหวะตรงกันแล้ว'))
    ;(complete()?done:reference).focus()
  }
  draw()
  return {control:reference,destroy:()=>{
    document.removeEventListener('thaiciv:mute',silence)
    silence()
    if(context)context.close().catch(()=>{})
  }}
}

export const storyWorkshops={'phawet-scroll':scrollWorkshop,'dove-calls':doveWorkshop}
