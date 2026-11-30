import { background, button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const processionInstructions={
  'parasol-walk':[
    'Move the parasol over the Sang Long and walk together to the next bend. Keep the golden shade centred on the child. Drag the canopy or use the slider, then press Walk together.',
    'เลื่อนร่มให้อยู่เหนือส่างลอง แล้วเดินไปด้วยกันถึงโค้งถัดไป ให้ร่มสีทองบังแดดแก่เด็กอยู่เสมอ ลากร่มหรือใช้แถบเลื่อน แล้วกดเดินไปด้วยกัน',
  ],
  'rice-alms':[
    'Place one wrapped rice parcel in each bowl, in the order the monks reach the foot of the staircase. Drag a parcel to the highlighted bowl, or select a bowl and press Offer parcel.',
    'ใส่ข้าวต้มลูกโยนหนึ่งห่อลงในบาตรแต่ละใบ ตามลำดับที่พระสงฆ์เดินมาถึงเชิงบันได ลากข้าวต้มไปยังบาตรที่เน้นไว้ หรือเลือกบาตรแล้วกดถวายข้าวต้ม',
  ],
  'balanced-boat':[
    'Fit the pavilion over the middle of the model boat. Move the two flag stands until the boat sits level. Drag the pieces onto the deck, or choose a piece and a position and press Place on deck.',
    'ตั้งบุษบกไว้กลางเรือจำลอง ขยับแท่นธงสองชิ้นจนเรืออยู่ในแนวระดับ ลากชิ้นส่วนลงดาดฟ้า หรือเลือกชิ้นส่วนและตำแหน่งแล้วกดวางบนดาดฟ้า',
  ],
}

const procession=[82,129,166,209,261,292]
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))

function parasolWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.parasolStep??=0
  state.parasolX??=150
  const completed=()=>state.parasolStep===procession.length
  const target=()=>procession[Math.min(state.parasolStep,procession.length-1)]
  const shaded=()=>Math.abs(state.parasolX-target())<=19
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const label=element(controls,'label',say('Parasol position','ตำแหน่งร่ม'),'workshop-field')
  const position=slider(label,say('Parasol position','ตำแหน่งร่ม'),40,320)
  position.oninput=()=>{
    state.parasolX=position.valueAsNumber
    draw()
  }
  const walk=button(controls,say('Walk together','เดินไปด้วยกัน'),step)
  const done=button(controls,say('Finish the walk','จบการเดินขบวน'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  let start

  function draw(){
    background(ctx,'#a7ae8a','#718c77')
    polygon(ctx,[[0,95],[45,69],[87,87],[114,63],[157,79],[188,100],[0,117]],'#758e75')
    polygon(ctx,[[162,105],[207,88],[263,60],[301,82],[340,71],[360,95],[360,118]],'#66846e')
    ctx.fillStyle='#b8a682'
    ctx.fillRect(0,117,360,53)
    for(const shift of [0,273]){
      const x=42+shift
      for(let i=0;i<3;i++){
        const y=111-i*11
        polygon(ctx,[[x-27+i*6,y],[x,y-10],[x+27-i*6,y],[x+18,y+4],[x-18,y+4]],'#6d5846')
        outline(ctx,[[x-22+i*6,y+1],[x+22-i*6,y+1]],'#dac18a',1.2)
      }
    }
    const x=target()
    for(const [i,at] of procession.entries())oval(ctx,at,151,4,3,i<state.parasolStep?'#678676':'#dbc596')
    oval(ctx,x,137,18,5,'#796e5c')
    outline(ctx,[[x-4,115],[x-8,133],[x-14,137]],'#4e624c',5)
    outline(ctx,[[x+5,115],[x+10,133],[x+16,136]],'#4e624c',5)
    polygon(ctx,[[x-12,96],[x+11,96],[x+10,122],[x-10,122]],'#728669')
    oval(ctx,x,91,7,8,'#d6a876')
    polygon(ctx,[[x-10,77],[x+10,77],[x+12,88],[x-12,88]],'#a9535e')
    oval(ctx,x,73,7,8,'#dfad81')
    polygon(ctx,[[x-10,68],[x-6,60],[x,56],[x+6,60],[x+10,68]],'#be6b62')
    for(const dx of [-4,0,4])oval(ctx,x+dx,64,1.2,1.2,'#f3ca7a')
    outline(ctx,[[x-4,73],[x+4,73]],'#514b49',2.9)
    const p=state.parasolX
    if(shaded())polygon(ctx,[[p-31,54],[p+31,54],[x+17,95],[x-17,95]],'#f5d79543')
    outline(ctx,[[p+18,48],[p+18,109]],'#876849',2)
    polygon(ctx,[[p-35,53],[p-26,41],[p-15,37],[p,31],[p+15,37],[p+26,41],[p+35,53]],'#d59d54')
    outline(ctx,[[p-35,53],[p+35,53]],'#ecc377',1.8)
    for(let dx=-28;dx<=28;dx+=7)outline(ctx,[[p+dx,53],[p+dx,58]],'#f4d18b',1)
    position.value=p
    position.setAttribute('aria-valuetext',shaded()?say('In shade','อยู่ใต้ร่ม'):
      p>x?say('Move the parasol left','เลื่อนร่มไปทางซ้าย'):say('Move the parasol right','เลื่อนร่มไปทางขวา'))
    position.parentElement.hidden=walk.hidden=completed()
    walk.classList.toggle('workshop-finish',shaded())
    done.hidden=!completed()
    controls.hidden=recorded
    caption.textContent=completed()?say('The group reached the temple courtyard.','ขบวนมาถึงลานวัดแล้ว'):
      say('Bend ','โค้งที่ ')+(state.parasolStep+1)+' / '+procession.length+
      ' · '+position.getAttribute('aria-valuetext')
  }
  function step(){
    if(recorded||completed())return
    if(!shaded()){
      report(say('Centre the parasol over the child before walking on.','เลื่อนร่มมาไว้เหนือเด็กก่อนเดินต่อ'))
      return
    }
    state.parasolStep++
    draw()
    if(completed())done.focus()
    else report(say('Move the parasol with the group at the next bend.','เลื่อนร่มตามขบวนไปที่โค้งถัดไป'))
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(completed()||y>72||Math.abs(x-state.parasolX)>49)return false
      start=state.parasolX-x
    },
    move(previous,[x]){
      state.parasolX=clamp(Math.round(x+start),40,320)
      draw()
    },
  })
  draw()
  return {control:position}
}

const bowls=[[108,126],[158,107],[207,89],[256,70]]
const baskets=[[52,151],[81,149],[108,153],[135,152]]
function wrapParcel(ctx,x,y){
  polygon(ctx,[[x-10,y+5],[x-8,y-5],[x,y-9],[x+7,y-3],[x+11,y+4],[x+1,y+7]],'#7c9555')
  outline(ctx,[[x+1,y+5],[x-3,y-1],[x-2,y-7]],'#a8b96d',1)
  outline(ctx,[[x+3,y+4],[x+10,y+8],[x+16,y+6]],'#d9be7f',1.5)
}

function almsWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.parcels??=0
  const completed=()=>state.parcels===bowls.length
  const controls=element(stage,'div',undefined,'workshop-tools')
  const select=fieldSelect(controls,say('Alms bowl','บาตร'))
  for(const [i] of bowls.entries())element(select,'option',say('Bowl ','บาตรใบที่ ')+(i+1)).value=i
  const offer=button(controls,say('Offer parcel','ถวายข้าวต้ม'),()=>place(Number(select.value)))
  const done=button(controls,say('Finish offering','ถวายครบแล้ว'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  let held=false,carry

  function draw(){
    background(ctx,'#8f9f83','#6a8b76')
    polygon(ctx,[[71,126],[273,45],[315,45],[155,133]],'#b9ad86')
    for(let i=0;i<9;i++)outline(ctx,[[83+i*23,122-i*9],[156+i*18,129-i*9]],'#93866e',1.45)
    polygon(ctx,[[247,45],[269,31],[290,45]],'#8f684f')
    outline(ctx,[[272,37],[272,25]],'#d3b076',1.5)
    polygon(ctx,[[0,140],[151,137],[193,149],[169,170],[0,170]],'#c0a479')
    for(const [i,at] of baskets.entries()){
      if(i>=state.parcels&&(!held||i!==state.parcels))wrapParcel(ctx,...at)
    }
    for(const [i,[x,y]] of bowls.entries()){
      const active=i===state.parcels
      oval(ctx,x,y+4,20,10,'#795c42')
      oval(ctx,x,y,21,8,active?'#f4cd7e':'#bb9464')
      oval(ctx,x,y,17,5,'#5d5852')
      if(i<state.parcels)wrapParcel(ctx,x-1,y-3)
      ctx.fillStyle=active?'#ffedb1':'#e0cf9e'
      ctx.textAlign='center'
      ctx.font='bold 11px system-ui,sans-serif'
      ctx.fillText(i+1,x,y-14)
    }
    if(held)wrapParcel(ctx,...carry)
    for(const option of select.options)option.disabled=Number(option.value)<state.parcels
    if(select.selectedOptions[0]?.disabled)
      select.value=[...select.options].find(option=>!option.disabled)?.value??''
    select.parentElement.hidden=offer.hidden=completed()
    done.hidden=!completed()
    controls.hidden=recorded
    caption.textContent=completed()?say('Every bowl has an offering.','ถวายครบทุกบาตรแล้ว'):
      say('Next bowl ','บาตรถัดไป ')+(state.parcels+1)+' / '+bowls.length
  }
  function place(index){
    if(recorded||completed())return
    if(index!==state.parcels){
      report(say('Use the highlighted bowl so each monk receives a parcel in turn.',
        'ถวายลงในบาตรที่เน้นไว้ เพื่อให้พระสงฆ์ได้รับข้าวต้มตามลำดับ'))
      draw()
      return
    }
    state.parcels++
    draw()
    report(say('Parcel offered.', 'ถวายข้าวต้มแล้ว'))
    if(completed())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(completed()||y<139||x<36||x>150)return false
      held=true
      carry=[x,y]
      draw()
    },
    move(previous,next){carry=next;draw()},
    end([x,y]){
      held=false
      const index=bowls.findIndex(([bx,by])=>Math.abs(bx-x)<=24&&Math.abs(by-y)<=14)
      if(index<0)draw()
      else place(index)
    },
    cancel(){held=false;draw()},
  })
  draw()
  return {control:select}
}

const deckX=[69,125,180,235,291]
const boatParts=[
  {name:['Pavilion','บุษบก'],weight:3,shelfX:69,color:'#d6a461'},
  {name:['Single pennant','ธงเดี่ยว'],weight:1,shelfX:180,color:'#d7886a'},
  {name:['Double pennant stand','แท่นธงคู่'],weight:2,shelfX:290,color:'#cca35e'},
]
function boatPiece(ctx,index,x,y){
  const part=boatParts[index]
  if(index===0){
    ctx.fillStyle='#b98760'
    ctx.fillRect(x-18,y-18,36,16)
    polygon(ctx,[[x-26,y-16],[x-15,y-27],[x-9,y-27],[x,y-38],[x+9,y-27],[x+15,y-27],[x+26,y-16]],part.color)
    for(const dx of [-15,0,15])outline(ctx,[[x+dx,y-14],[x+dx,y]],'#e6ba7b',1.5)
  }else{
    for(const dx of index===1?[0]:[-7,7]){
      const poleX=x+dx
      outline(ctx,[[poleX,y],[poleX,y-25]],'#c39e73',2)
      polygon(ctx,[[poleX,y-25],[poleX+12,y-21],[poleX,y-17]],part.color)
    }
  }
}

function boatWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.decks??=[-1,-1,-1]
  const total=()=>state.decks.reduce((sum,bay,i)=>sum+(bay<0?0:(bay-2)*boatParts[i].weight),0)
  const ready=()=>state.decks.every(bay=>bay>=0)&&total()===0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const select=fieldSelect(controls,say('Boat piece','ชิ้นส่วนเรือ'))
  const bay=fieldSelect(controls,say('Deck position','ตำแหน่งบนเรือ'))
  for(const [i,part] of boatParts.entries())element(select,'option',say(...part.name)).value=i
  for(let i=0;i<deckX.length;i++)element(bay,'option',i===2?say('Centre','ตรงกลาง'):say('Position ','ตำแหน่งที่ ')+(i+1)).value=i
  button(controls,say('Place on deck','วางบนดาดฟ้า'),()=>install(Number(select.value),Number(bay.value)))
  const launch=button(controls,say('Launch the model','ปล่อยเรือจำลอง'),()=>{
    if(ready()&&!recorded)finish()
  })
  launch.className='workshop-finish'
  const caption=element(stage,'p')
  let held=-1,point

  function draw(){
    background(ctx,'#74968f','#4e777b')
    polygon(ctx,[[0,75],[29,51],[64,69],[96,42],[134,70],[0,104]],'#688879')
    polygon(ctx,[[250,90],[291,66],[324,48],[360,73],[360,108]],'#77937d')
    for(let i=0;i<12;i++){
      const x=(17+i*53)%360,y=101+i%3*9
      outline(ctx,[[x,y],[x+17,y]],'#9abba789',1)
    }
    ctx.save()
    ctx.translate(180,82)
    ctx.rotate(clamp(total()*.043,-.20,.20))
    ctx.translate(-180,-82)
    polygon(ctx,[[35,77],[325,77],[308,95],[282,105],[79,105],[56,95]],'#8c5845')
    outline(ctx,[[42,83],[318,83]],'#d9b47b',3)
    for(const [i,x] of deckX.entries()){
      oval(ctx,x,76,7,3,i===2?'#e8b970':'#e4c894')
      const part=state.decks.indexOf(i)
      if(part>=0&&part!==held)boatPiece(ctx,part,x,75)
    }
    ctx.restore()
    for(const [i,part] of boatParts.entries()){
      if(state.decks[i]>=0||i===held)continue
      oval(ctx,part.shelfX,148,24,5,'#86aaa06d')
      boatPiece(ctx,i,part.shelfX,145)
    }
    if(held>=0)boatPiece(ctx,held,...point)
    for(const option of bay.options){
      const i=Number(option.value),occupant=state.decks.indexOf(i)
      option.disabled=occupant>=0&&occupant!==Number(select.value)
    }
    if(bay.selectedOptions[0]?.disabled)bay.value=[...bay.options].find(option=>!option.disabled).value
    launch.disabled=!ready()
    controls.hidden=recorded
    caption.textContent=total()===0?say('The deck is level.','ดาดฟ้าอยู่ในแนวระดับ'):
      total()<0?say('The left end dips.','ด้านซ้ายเอียงลง'):say('The right end dips.','ด้านขวาเอียงลง')
  }
  function install(part,index){
    if(recorded)return
    const other=state.decks.indexOf(index)
    if((other>=0&&other!==part)||(part===0)!==(index===2)){
      report(say('Reserve the centre for the pavilion and use the open deck for flags.',
        'วางบุษบกไว้กลางเรือ แล้วใช้พื้นที่ว่างด้านข้างสำหรับธง'))
      draw()
      return
    }
    state.decks[part]=index
    draw()
    if(ready())report(say('Balanced and ready to launch.', 'เรืออยู่ในแนวระดับและพร้อมลงน้ำ'))
  }
  select.onchange=draw
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=boatParts.findIndex((part,i)=>state.decks[i]<0?
        y>=111&&y<=155&&Math.abs(x-part.shelfX)<=31:
        y>=40&&y<=97&&Math.abs(x-deckX[state.decks[i]])<=24)
      if(held<0)return false
      point=[x,y]
      draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const part=held
      held=-1
      const i=deckX.findIndex(deck=>Math.abs(x-deck)<=26)
      if(i>=0&&y>=55&&y<=100)install(part,i)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:select}
}

export const processionWorkshops={'parasol-walk':parasolWorkshop,'rice-alms':almsWorkshop,'balanced-boat':boatWorkshop}
