import { backdrop } from './workshop-scenery.js'
import { button, drag, element, fieldSelect, outline, oval, polygon, slider } from './culture-workshop-ui.js'

export const handcraftInstructions={
  'elephant-rubbing':[
    'Rub across the nine sections of the paper to reveal a sample elephant track from the exhibit. Drag across the sheet, or press Rub next section.',
    'ถูให้ทั่วกระดาษทั้งเก้าส่วนเพื่อให้เห็นตัวอย่างรอยเท้าช้างจากแบบจัดแสดง ลากนิ้วไปบนกระดาษ หรือกดถูส่วนถัดไป',
  ],
  'lamduan-model':[
    'Build a model of a lamduan flower with three broad outer petals and three smaller inner petals. Drag a petal to its outline, or choose a petal and position and press Fit petal.',
    'ประกอบดอกลำดวนจำลองด้วยกลีบวงนอกขนาดใหญ่สามกลีบและกลีบวงในขนาดเล็กสามกลีบ ลากกลีบไปยังกรอบ หรือเลือกกลีบและตำแหน่งแล้วกดวางกลีบ',
  ],
  'lae-garland':[
    'Thread the flowers onto the cord in the order shown on the sample strip. Drag a blossom to the loose end, or choose a flower and press Thread flower.',
    'ร้อยดอกไม้ลงเชือกตามลำดับที่แถบตัวอย่าง ลากดอกไม้ไปยังปลายเชือก หรือเลือกดอกไม้แล้วกดร้อยดอก',
  ],
  'teak-joinery':[
    'Slide the stair, veranda railing and gable until they meet their outlines on the raised teak house model. Drag each piece or move its slider, then fasten the model.',
    'เลื่อนบันได ราวชาน และหน้าจั่วให้ตรงกับกรอบบนเรือนไม้สักยกพื้นจำลอง ลากชิ้นส่วนหรือใช้แถบเลื่อน แล้วกดประกอบให้เรียบร้อย',
  ],
}

function rubbingWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.rubbing??=[]
  const controls=element(stage,'div',undefined,'workshop-tools')
  const section=fieldSelect(controls,say('Paper section','ตำแหน่งบนกระดาษ'))
  const rows=[['Top','บน'],['Middle','กลาง'],['Bottom','ล่าง']]
  const columns=[['left','ซ้าย'],['center','กลาง'],['right','ขวา']]
  for(let i=0;i<9;i++){
    const name=i===4?say('Center','ตรงกลาง'):say(...rows[Math.floor(i/3)])+' '+say(...columns[i%3])
    element(section,'option',name).value=i
  }
  const rub=button(controls,say('Rub next section','ถูส่วนถัดไป'),()=>reveal(Number(section.value)))
  const done=button(controls,say('Save the track rubbing','เก็บภาพรอยเท้า'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.rubbing.length===9

  function draw(){
    backdrop(ctx,'handwork')
    ctx.fillStyle='#dfc9a4'
    ctx.fillRect(85,20,190,130)
    for(const i of state.rubbing){
      const x=90+i%3*60,y=25+Math.floor(i/3)*40
      ctx.save()
      ctx.beginPath()
      ctx.rect(x,y,60,40)
      ctx.clip()
      ctx.fillStyle='#d1b994'
      ctx.fillRect(x,y,60,40)
      oval(ctx,180,89,52,49,'#8c7d6a')
      for(const [tx,ty,rx] of [[140,56,11],[160,43,10],[184,41,11],[207,46,9],[224,61,8]])
        oval(ctx,tx,ty,rx,9,'#a8977a')
      for(let k=0;k<24;k++){
        const sx=x+(k*29+17)%59,sy=y+(k*13+8)%39
        outline(ctx,[[sx,sy],[sx+4,sy-1]],'#685d4b42',.65)
      }
      ctx.restore()
    }
    if(!complete()){
      ctx.setLineDash([3,5])
      for(let i=1;i<3;i++){
        outline(ctx,[[90+i*60,25],[90+i*60,145]],'#a9906e',.8)
        outline(ctx,[[90,25+i*40],[270,25+i*40]],'#a9906e',.8)
      }
      ctx.setLineDash([])
    }
    polygon(ctx,[[27,106],[39,101],[72,115],[68,121],[33,116]],'#4c4a44')
    section.parentElement.hidden=complete()
    for(const option of section.options)option.disabled=state.rubbing.includes(Number(option.value))
    if(!complete()&&section.selectedOptions[0]?.disabled)section.value=Array.from(section.options).find(option=>!option.disabled).value
    rub.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The exhibit’s sample track is visible.','เห็นรอยเท้าตัวอย่างจากแบบจัดแสดงแล้ว'):
      say('Paper sections rubbed ','ส่วนที่ถูแล้ว ')+state.rubbing.length+' / 9'
  }
  function reveal(i){
    if(recorded||i===undefined||state.rubbing.includes(i))return
    state.rubbing.push(i)
    draw()
    if(complete()){
      done.focus()
      report(say('The rubbing is ready to save.','ภาพถูรอยเท้าพร้อมเก็บแล้ว'))
    }
  }
  const inside=([x,y])=>x>=90&&x<270&&y>=25&&y<145
  if(!recorded)drag(canvas,{
    start(point){return !complete()&&inside(point)},
    move([x,y],[nx,ny]){
      const distance=Math.hypot(nx-x,ny-y)
      if(distance<1)return
      const steps=Math.ceil(distance/12)
      for(let i=1;i<=steps;i++){
        const px=x+(nx-x)*i/steps,py=y+(ny-y)*i/steps
        if(inside([px,py]))reveal(Math.floor((px-90)/60)+Math.floor((py-25)/40)*3)
      }
    },
  })
  draw()
  return {control:rub}
}

const petals=[
  [232,75,0],[155,117,2.09],[155,33,4.19],
  [194,100,1.05],[150,75,3.14],[194,50,5.24],
]
const petalTray=[[59,70],[59,122]]
function petal(ctx,x,y,small,angle,fill,stroke){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  const reach=small?15:26
  ctx.beginPath()
  ctx.moveTo(-reach,0)
  ctx.quadraticCurveTo(0,-reach,reach,0)
  ctx.quadraticCurveTo(0,reach,-reach,0)
  ctx.fillStyle=fill
  ctx.fill()
  ctx.strokeStyle=stroke
  ctx.lineWidth=1.2
  ctx.stroke()
  ctx.restore()
}
function lamduanWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.bloom??=[]
  const controls=element(stage,'div',undefined,'workshop-tools')
  const kind=fieldSelect(controls,say('Petal type','ชนิดกลีบ'))
  const slot=fieldSelect(controls,say('Flower position','ตำแหน่งบนดอก'))
  for(const [i,name] of [['Outer petal','กลีบวงนอก'],['Inner petal','กลีบวงใน']].entries())
    element(kind,'option',say(...name)).value=i
  for(let i=0;i<petals.length;i++)
    element(slot,'option',say(i<3?'Outer ':'Inner ',i<3?'วงนอก ':'วงใน ')+(i%3+1)).value=i
  const fit=button(controls,say('Fit petal','วางกลีบ'),()=>place(Number(kind.value),Number(slot.value)))
  const done=button(controls,say('Set out the flower','จัดแสดงดอกลำดวน'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.bloom.length===petals.length
  let held=-1,point
  function draw(){
    backdrop(ctx,'paper')
    oval(ctx,183,76,110,65,'#8aa087')
    for(const [i,[x,y,angle]] of petals.entries()){
      const filled=state.bloom.includes(i)
      ctx.setLineDash(filled?[]:[3,4])
      petal(ctx,x,y,i>=3,angle,filled?(i<3?'#e9ba71':'#f6da9a'):'#6f8b70','#f6dda0')
    }
    ctx.setLineDash([])
    if(complete())oval(ctx,178,76,6,5,'#ca9560')
    for(const [i,[x,y]] of petalTray.entries()){
      oval(ctx,x,y,32,23,'#c09b6c')
      petal(ctx,x,y,i===1,0,i===0?'#e9ba71':'#f6da9a','#f4d89c')
    }
    if(held>=0)petal(ctx,...point,held===1,0,'#f6da9a','#a78957')
    for(const option of slot.options)option.disabled=state.bloom.includes(Number(option.value))
    if(slot.selectedOptions[0]?.disabled)slot.value=[...slot.options].find(option=>!option.disabled)?.value??''
    kind.parentElement.hidden=slot.parentElement.hidden=fit.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('Three petals in each ring.','กลีบครบวงละสามกลีบแล้ว'):
      say('Petals fitted ','กลีบที่วางแล้ว ')+state.bloom.length+' / 6'
  }
  function place(type,i){
    if(recorded||complete()||state.bloom.includes(i))return
    if(type!==Number(i>=3)){
      report(say('The broad petal goes outside, and the smaller one inside.',
        'กลีบใหญ่ใช้วงนอก ส่วนกลีบเล็กใช้วงใน'))
      draw()
      return
    }
    state.bloom.push(i)
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(complete()||x>94)return false
      held=petalTray.findIndex(([,py])=>Math.abs(y-py)<=23)
      if(held<0)return false
      point=[x,y]
      draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const type=held
      held=-1
      const i=petals.findIndex(([px,py],i)=>!state.bloom.includes(i)&&Math.hypot(x-px,y-py)<=18)
      if(i>=0)place(type,i)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:kind}
}

const flowers=[['White bud','ดอกตูมสีขาว','#eadab6'],['Pink blossom','ดอกสีชมพู','#d98986'],['Gold blossom','ดอกสีทอง','#ddaa5c']]
const pattern=[0,1,0,2,0,1,0,2]
const sources=[59,110,161]
function blossom(ctx,x,y,i,size){
  for(let petal=0;petal<5;petal++){
    const angle=petal*Math.PI*.4
    oval(ctx,x+Math.sin(angle)*size*.5,y+Math.cos(angle)*size*.5,size*.47,size*.47,flowers[i][2])
  }
  oval(ctx,x,y,size*.35,size*.35,'#b48562')
}
function garlandWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.threaded??=0
  const controls=element(stage,'div',undefined,'workshop-tools')
  const pick=fieldSelect(controls,say('Flower','ดอกไม้'))
  for(const [i,[en,th]] of flowers.entries())element(pick,'option',say(en,th)).value=i
  const tie=button(controls,say('Thread flower','ร้อยดอก'),()=>thread(Number(pick.value)))
  const done=button(controls,say('Tie the garland','ผูกพวงมาลัย'),finish)
  done.className='workshop-finish'
  const caption=element(stage,'p')
  const complete=()=>state.threaded===pattern.length
  let held=-1,point
  function draw(){
    backdrop(ctx,'flowers')
    const cord=pattern.map((id,i)=>[58+i*35,81+Math.sin(i*Math.PI/7)*26])
    outline(ctx,[[36,81],...cord,[324,81]],'#d7b07c',2)
    for(const [i,[x,y]] of cord.entries()){
      oval(ctx,x,y,4,4,i===state.threaded?'#f3dc9b':'#b89772')
      if(i<state.threaded)blossom(ctx,x,y,pattern[i],12)
      blossom(ctx,x,27,pattern[i],i===state.threaded?9:7)
    }
    for(const [i,x] of sources.entries()){
      oval(ctx,x,146,19,14,'#b99a71')
      blossom(ctx,x,145,i,10)
    }
    if(held>=0)blossom(ctx,...point,held,11)
    pick.parentElement.hidden=tie.hidden=complete()
    done.hidden=!complete()
    controls.hidden=recorded
    caption.textContent=complete()?say('The garland is ready for the tribute display.','พวงมาลัยพร้อมจัดในเครื่องสักการะแล้ว'):
      say('Next flower · ','ดอกถัดไป · ')+say(...flowers[pattern[state.threaded]].slice(0,2))
  }
  function thread(i){
    if(recorded||complete())return
    if(i!==pattern[state.threaded]){
      state.missed=true
      report(say('Follow the next flower on the sample strip.',
        'เลือกดอกถัดไปตามแถบตัวอย่าง'))
      draw()
      return
    }
    state.threaded++
    draw()
    if(complete())done.focus()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      if(complete()||y<128)return false
      held=sources.findIndex(next=>Math.abs(x-next)<21)
      if(held<0)return false
      point=[x,y];draw()
    },
    move(previous,next){point=next;draw()},
    end([x,y]){
      const i=held,n=state.threaded
      held=-1
      if(Math.hypot(x-58-n*35,y-81-Math.sin(n*Math.PI/7)*26)<24)thread(i)
      else draw()
    },
    cancel(){held=-1;draw()},
  })
  draw()
  return {control:pick}
}

const houseParts=[
  {name:['Stair','บันได'],x:247,y:112,axis:0,out:48},
  {name:['Veranda railing','ราวชาน'],x:215,y:77,axis:0,out:85},
  {name:['Gable','หน้าจั่ว'],x:147,y:35,axis:1,out:52},
]
function housePart(ctx,i,x,y,color){
  if(i===0){
    outline(ctx,[[x-24,y-18],[x-17,y-18],[x-17,y-11],[x-8,y-11],[x-8,y-3],[x,y-3],[x,y+5],
      [x+9,y+5],[x+9,y+13],[x+22,y+13]],color,3)
  }else if(i===1){
    outline(ctx,[[x-37,y-12],[x+37,y-12]],color,2)
    for(let dx=-35;dx<=35;dx+=10)outline(ctx,[[x+dx,y-12],[x+dx,y+8]],color,2)
  }else{
    polygon(ctx,[[x-47,y+10],[x,y-19],[x+47,y+10],[x+30,y+12],[x-32,y+12]],color)
    outline(ctx,[[x-33,y+8],[x,y-12],[x+33,y+8]],'#dbc397',1.1)
  }
}
function houseWorkshop(stage,canvas,ctx,state,{say,report,finish,recorded}){
  state.joints??=houseParts.map(part=>part.out)
  const complete=()=>state.joints.every(value=>value<=5)
  const controls=element(stage,'div',undefined,'workshop-tools workshop-aim')
  const sliders=houseParts.map((part,i)=>{
    const name=say(...part.name),label=element(controls,'label',name,'workshop-field')
    const control=slider(label,name,0,part.out)
    control.oninput=()=>move(i,control.valueAsNumber)
    return control
  })
  const done=button(controls,say('Fasten the model','ประกอบเรือนจำลอง'),()=>{
    if(!complete())return report(say('Bring all three parts to their outlines.',
      'เลื่อนชิ้นส่วนทั้งสามให้ตรงกับกรอบ'))
    state.error=Math.max(state.error??0,...state.joints)
    state.joints=[0,0,0]
    finish()
  })
  const caption=element(stage,'p')
  let held=-1
  const at=(part,i)=>[part.x+(part.axis===0?state.joints[i]:0),part.y+(part.axis===1?state.joints[i]:0)]
  function draw(){
    backdrop(ctx,'teak')
    oval(ctx,161,145,133,13,'#77816b')
    ctx.fillStyle='#8d6852'
    ctx.fillRect(97,47,103,42)
    outline(ctx,[[75,87],[256,87]],'#bd986e',5)
    for(const x of [89,139,190,251])outline(ctx,[[x,91],[x,140]],'#6e5545',7)
    for(const x of [112,161]){
      ctx.fillStyle='#604f46'
      ctx.fillRect(x,59,22,16)
      outline(ctx,[[x+11,59],[x+11,75]],'#c7a270',1)
    }
    for(const [i,part] of houseParts.entries()){
      if(state.joints[i]>5)housePart(ctx,i,part.x,part.y,'#d9c39778')
      housePart(ctx,i,...at(part,i),state.joints[i]<=5?'#e7bb83':'#a4785b')
      sliders[i].value=state.joints[i]
      sliders[i].setAttribute('aria-valuetext',state.joints[i]<=5?say('Aligned','ตรงกรอบ'):
        say('Slide toward the outline','เลื่อนไปทางกรอบ'))
    }
    done.classList.toggle('workshop-finish',complete())
    controls.hidden=recorded
    caption.textContent=complete()?say('All timber pieces meet their outlines.','ชิ้นไม้ทั้งสามตรงกรอบแล้ว'):
      say('Match the stair, railing and gable to the house.', 'เทียบบันได ราวชาน และหน้าจั่วให้ตรงกับตัวเรือน')
  }
  function move(i,value){
    state.joints[i]=Math.max(0,Math.min(houseParts[i].out,Math.round(value)))
    draw()
  }
  if(!recorded)drag(canvas,{
    start([x,y]){
      held=houseParts.findIndex((part,i)=>{
        const [px,py]=at(part,i)
        return Math.abs(x-px)<34&&Math.abs(y-py)<16
      })
      return held>=0
    },
    move(previous,next){
      const {axis,x,y}=houseParts[held]
      move(held,next[axis]-(axis===0?x:y))
    },
  })
  draw()
  return {control:sliders[0]}
}

export const handcraftWorkshops={
  'elephant-rubbing':rubbingWorkshop,'lamduan-model':lamduanWorkshop,
  'lae-garland':garlandWorkshop,'teak-joinery':houseWorkshop,
}
