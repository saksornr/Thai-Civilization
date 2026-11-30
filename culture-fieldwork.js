import { cultureAnchor, cultureGeo } from './culture-scenes.js'
import { provincialActivity } from './provincial-activities.js'
import { pieceName, provincialPieces } from './provincial-pieces.js'
import { createPuppetStage, reachesPuppetCue } from './culture-puppet.js'
import { craftInstruction, createCraftStage } from './culture-crafts.js'

function make(tag, parent, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  parent.append(node)
  return node
}

function action(parent,text,run,className) {
  const button=make('button',parent,text,className)
  button.type='button'
  button.onclick=run
  return button
}

const activityFeedback = {
  find:{ wrong:['That detail does not fit the observation.','รายละเอียดนี้ไม่ตรงกับคำบอกใบ้'], step:['Detail matched.','พบรายละเอียดที่ตรงแล้ว'] },
  trail:{ wrong:['That waypoint comes later. Follow the route in the instructions.','จุดนั้นอยู่ถัดไป ให้เดินตามลำดับในคำแนะนำ'], step:['Waypoint reached.','ถึงจุดหมายระหว่างทางแล้ว'] },
  build:{ wrong:['That piece comes later. Check the order in the instructions.','ชิ้นนั้นใช้ทีหลัง ลองดูลำดับในคำแนะนำ'], step:['Step finished.','ทำขั้นตอนนี้เสร็จแล้ว'] },
  rhythm:{ wrong:['That action comes later. Check the order in the instructions.','ยังไม่ถึงจังหวะนั้น ลองดูลำดับในคำแนะนำ'], step:['Step finished.','ทำขั้นตอนนี้เสร็จแล้ว'] },
}

export function createCultureFieldwork({mapElement, placeById, project, frame, visit, progress, strikeDrum}) {
  const pins=make('div',mapElement,undefined,'fieldwork-pins')
  const panel=make('aside',mapElement.parentElement,undefined,'fieldwork-panel')
  let task=null, markers=[], route=[], boatFrame=0, craftStage
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  panel.hidden=true
  pins.hidden=true

  function label(en,th) { return task.thai?th:en }
  function copy(words) { return label(words.en,words.th) }
  function completed() { return task.done.size===task.activity.steps.length }

  function clear() {
    if(!task)return
    cancelAnimationFrame(boatFrame)
    boatFrame=0
    craftStage?.destroy?.()
    craftStage=undefined
    task=null
    markers=[]
    route=[]
    panel.hidden=pins.hidden=true
    panel.replaceChildren()
    pins.replaceChildren()
    progress(null)
  }

  function layout() {
    if(!task||pins.hidden||!markers.length)return
    const occupied=[]
    const width=mapElement.clientWidth, height=mapElement.clientHeight
    for(const marker of markers){
      const {button,point,height:alt}=marker
      const pixel=project(point,alt)
      const valid=pixel?.visible && pixel.x>=12 && pixel.y>=20 && pixel.x<=width-12 && pixel.y<=height-10
      button.hidden=!valid
      marker.position=null
      if(!valid)continue
      let position
      // On a narrow view, offset an overlapping pin while keeping its stem close to the object.
      const candidates=[[0,-16],[-25,-26],[25,-26],[0,-52],[0,18],[-46,12],[46,12]]
      for(const [dx,dy] of candidates){
        const x=Math.max(23,Math.min(width-23,pixel.x+dx))
        const y=Math.max(26,Math.min(height-24,pixel.y+dy))
        if(occupied.every(p=>Math.hypot(p.x-x,p.y-y)>41)){position={x,y};break}
      }
      position ||= {x:pixel.x,y:pixel.y-16}
      marker.position=position
      occupied.push(position)
      button.style.left=position.x+'px'
      button.style.top=position.y+'px'
    }
    for(const {segment,from,to} of route){
      const a=from.position, b=to.position
      segment.hidden=!a||!b
      if(!a||!b)continue
      segment.style.left=a.x+'px'
      segment.style.top=a.y+'px'
      segment.style.width=Math.hypot(b.x-a.x,b.y-a.y)+'px'
      segment.style.transform='rotate('+Math.atan2(b.y-a.y,b.x-a.x)+'rad)'
    }
  }

  function huntCandidates(target) {
    const [lon,lat]=target.coordinates
    const distance = place => Math.hypot(place.coordinates[0]-lon,place.coordinates[1]-lat)
    const seen=new Set([target.name])
    const near=[...placeById.values()].filter(place=>place.direction&&place.id!==target.id&&distance(place)>.12)
      .sort((a,b)=>distance(a)-distance(b))
    const candidates=[target]
    for(const place of near){
      if(seen.has(place.name)||candidates.some(current=>Math.hypot(current.coordinates[0]-place.coordinates[0],
        current.coordinates[1]-place.coordinates[1])<.11))continue
      seen.add(place.name)
      candidates.push(place)
      if(candidates.length===3)break
    }
    const offset=Number(target.provinceId)%candidates.length
    return candidates.map((_,index)=>candidates[(index+offset)%candidates.length])
  }

  function status(message) {
    panel.querySelector('.fieldwork-status').textContent=message
  }

  function updateMeter() {
    const {steps,mode}=task.activity
    const current=task.done.size, total=steps.length
    const display=panel.querySelector('.fieldwork-progress')
    const text=display.querySelector('span')
    const progress=display.querySelector('progress')
    if(mode==='rhythm'){
      progress.max=steps.reduce((sum,step)=>sum+step.count,0)
      progress.value=steps.slice(0,current).reduce((sum,step)=>sum+step.count,task.hits)
      text.textContent=label(progress.value+' / '+progress.max+' actions','ทำแล้ว '+progress.value+' / '+progress.max+' ครั้ง')
    }else{
      progress.max=total
      progress.value=current
      text.textContent=label(current+' / '+total+' '+{find:'details found',trail:'waypoints reached',build:'steps finished'}[mode],
        {find:'พบรายละเอียด ',trail:'ถึงจุดหมาย ',build:'ทำเสร็จ '}[mode]+current+' / '+total)
    }
  }

  function draw({focusIndex=-1,focusPanel=false,focusManual=false}={}) {
    craftStage?.destroy?.()
    craftStage=undefined
    const hunt=task.mode==='hunt'
    const activity=task.activity
    const inBoat=Boolean(task.paddleTotal&&task.done?.has('boat'))
    const manual=Boolean(task.puppet||task.craft)
    panel.hidden=false
    pins.hidden=inBoat||manual
    pins.lang=panel.lang=task.thai?'th':'en'
    panel.replaceChildren()
    pins.replaceChildren()
    route=[]
    const heading=make('h3',panel,hunt?label('Follow the clue','ตามคำใบ้'):copy(activity.title))
    heading.tabIndex=-1
    const { direction, locality } = task.place
    let instruction=hunt?label(direction.clue,direction.clueTh):copy(activity.instruction)
    if(task.puppet&&!completed())
      instruction=label('Drag the puppet to the right dot, then back to the left. You can also use the slider or arrow keys.',
        'ลากตัวหนังไปที่จุดขวา แล้วกลับมาที่จุดซ้าย จะใช้แถบเลื่อนหรือปุ่มลูกศรก็ได้')
    if(task.craft&&!completed())instruction=craftInstruction(task.craft,task.thai)
    make('p',panel,instruction,'fieldwork-instruction').id='fieldwork-instruction'
    if(!hunt){
      const display=make('div',panel,undefined,'fieldwork-progress')
      const text=make('span',display)
      text.id='fieldwork-progress-text'
      make('progress',display).setAttribute('aria-labelledby',text.id)
      updateMeter()
    }
    const choices=make('div',panel,undefined,'fieldwork-choices')
    choices.hidden=manual
    const done=task.done??new Set()
    markers=task.options.map((option,index)=>{
      const taskId=hunt?option.id:option.key
      const pinText=String.fromCharCode(65+index)
      const localName=activity?.names[taskId]
      const optionName=hunt?label(option.name,option.nameTh):localName?copy(localName):pieceName(taskId,task.thai)
      const used=done.has(taskId)
      const text=(used?'✓ ':inBoat?'':pinText+' · ')+optionName
      const button=action(pins,used?'✓':pinText,()=>pick(option,index),'fieldwork-pin')
      button.dataset.marker=taskId
      button.title=optionName
      button.setAttribute('aria-label',text)
      button.disabled=used||manual||(!hunt&&completed())
      const key=action(choices,text,()=>pick(option,index),'fieldwork-choice')
      key.dataset.choice=taskId
      key.disabled=button.disabled
      return {id:taskId,button,key,point:option.coordinates,height:option.height??1}
    })
    let stage
    if(task.puppet){
      stage=createPuppetStage(panel,{
        ...task.puppet, thai:task.thai, small:task.place.provinceId==='93',
        onMove(position){
          task.puppet.position=position
          if(reachesPuppetCue(position,task.puppet.cue)){
            task.puppet.cue++
            if(task.puppet.cue===2){
              finishStep('puppet')
              return
            }
            status(label('Right cue reached. Bring the puppet back to the left dot.',
              'ถึงจุดขวาแล้ว เลื่อนตัวหนังกลับไปที่จุดซ้าย'))
          }
          stage.paint(position,task.puppet.cue)
          showProgress()
        },
      })
    }
    if(task.craft){
      const craft=task.craft
      craftStage=createCraftStage(panel,craft,{
        thai:task.thai,recorded:done.has(craft.key),onStatus:status,
        onFloat(amount){
          task.float={key:craft.key==='pond'?'coconut':craft.key,amount}
          showProgress()
        },
        onComplete(){
          if(craft.kind==='light'||craft.kind==='fireboat')task.lit.add(craft.key)
          if(done.size+1<activity.steps.length)task.craft=undefined
          finishStep(craft.key,craft.index)
        },
      })
      stage=craftStage
    }
    if(activity?.mode==='trail'){
      const visited=[...done].map(key=>markers.find(marker=>marker.id===key))
      route=visited.slice(1).map((to,index)=>{
        const segment=make('span',pins,undefined,'fieldwork-route')
        segment.setAttribute('aria-hidden','true')
        pins.prepend(segment)
        return {segment,from:visited[index],to}
      })
    }
    const readout=make('p',panel,undefined,'fieldwork-status')
    readout.role='status'
    const actions=make('div',panel,undefined,'fieldwork-actions')
    if(hunt){
      action(actions,label('Recenter clues','ปรับมุมมอง'),()=>frame(task.options))
      action(actions,label('Show hint','แสดงคำใบ้'),()=>{
        status(label('Search near '+locality+'.','มองหาบริเวณ'+direction.localityTh))
      })
    }else if(completed()){
      action(actions,label('Record stop','บันทึกจุดนี้'),()=>{
        const {onRecord,place}=task
        clear()
        onRecord(place.id)
      },'fieldwork-record')
      status(label('Activity complete. Record the stop to save it.','ทำกิจกรรมครบแล้ว บันทึกจุดนี้เพื่อเก็บความคืบหน้า'))
    }
    action(actions,label('Back to quest','กลับไปที่ภารกิจ'),()=>{
      const back=task.onBack
      clear()
      back()
    })
    layout()
    if(focusPanel)heading.focus({preventScroll:true})
    if(focusManual)stage.focus()
    if(focusIndex>=0){
      const next=markers.find((m,i)=>i>=focusIndex&&!m.key.disabled)||markers.find(m=>!m.key.disabled)
      ;(next?.key||panel.querySelector('.fieldwork-record'))?.focus({preventScroll:true})
    }
  }

  function pick(option,index) {
    if(task.mode==='hunt'){
      if(option.id!==task.place.id){
        status(label('That is a different stop. Compare its name with the clue.','นี่เป็นจุดอื่น ลองเทียบชื่อกับคำใบ้'))
        return
      }
      const {place,thai,onBack,onRecord}=task
      clear()
      visit(place.id)
      startActivity(place.id,{thai,onBack,onRecord})
      return
    }
    if(completed()||task.done.has(option.key))return
    const {mode,steps}=task.activity
    const step=mode==='find'?steps.find(step=>step.key===option.key):steps[task.done.size]
    const feedback=activityFeedback[mode]
    if(step?.key!==option.key){
      status(label(...feedback.wrong))
      return
    }
    if(option.key==='puppet'){
      task.puppet={position:50,cue:0}
      showProgress()
      draw({focusManual:true})
      return
    }
    if(step.craft){
      task.craft={key:option.key,kind:step.craft,index,provinceId:task.place.provinceId,position:0,passes:0}
      draw({focusManual:true})
      return
    }
    task.hits++
    if(option.key==='paddle')rowBoat()
    if(option.key==='drum')strikeDrum?.(task.place.provinceId)
    if(task.hits<step.count){
      task.pulse=option.key
      showProgress()
      updateMeter()
      const count=task.hits+'/'+step.count
      const feedback={
        paddle:['Stroke '+count+'. Tap the paddle again.','พายแล้ว '+count+' ครั้ง แตะไม้พายอีกครั้ง'],
        drum:['Strike '+count+'. Tap the drum again.','ตีแล้ว '+count+' ครั้ง แตะกลองอีกครั้ง'],
      }
      status(label(...(feedback[option.key]??['Again on the same marker ('+count+').',
        'เลือกจุดเดิมอีกครั้ง (ทำแล้ว '+count+')'])))
      return
    }
    finishStep(option.key,index)
  }

  function finishStep(key,index) {
    task.hits=0
    task.pulse=null
    task.done.add(key)
    showProgress()
    draw({focusIndex:index===undefined?0:index+1})
    if(!completed())status(label(...activityFeedback[task.activity.mode].step))
  }

  function rowBoat() {
    const target=++task.strokes
    cancelAnimationFrame(boatFrame)
    boatFrame=0
    if(reducedMotion.matches){
      task.boatPosition=target
      return
    }
    const start=performance.now(), from=task.boatPosition
    function drawStroke(time) {
      const fraction=Math.min(1,Math.max(0,(time-start)/290))
      task.boatPosition=from+(target-from)*(1-(1-fraction)**2)
      boatFrame=fraction<1?requestAnimationFrame(drawStroke):0
      showProgress()
    }
    boatFrame=requestAnimationFrame(drawStroke)
  }

  function showProgress() {
    const removed=task.activity.steps.filter(step=>step.remove&&task.done.has(step.key)).map(step=>step.key)
    const boat=task.paddleTotal&&task.done.has('boat')?task.boatPosition/task.paddleTotal:null
    progress({id:task.place.id,mode:task.activity.mode,pieces:[...task.done],pulse:task.pulse,hits:task.hits,removed,
      boat, rowing:Boolean(boatFrame), puppet:task.puppet?.position, lit:[...task.lit], float:task.float})
  }

  function startActivity(id,{thai,onBack,onRecord}) {
    if(task?.mode==='activity'&&task.place.id===id){
      panel.querySelector('h3').focus({preventScroll:true})
      return
    }
    const place=placeById.get(id)
    const activity=provincialActivity(place)
    const [x,z]=cultureAnchor(place)
    const options=provincialPieces(place).map(piece=>({
      ...piece,coordinates:cultureGeo(x+piece.x,z+piece.z),
    })).sort((a,b)=>a.x-b.x)
    clear()
    const paddleTotal=activity.steps.find(step=>step.key==='paddle')?.count??0
    task={mode:'activity',place,activity,options,done:new Set(),lit:new Set(),hits:0,
      paddleTotal,strokes:0,boatPosition:0,thai,onBack,onRecord}
    showProgress()
    draw({focusPanel:true})
  }

  return {
    hunt(id,{thai,onBack,onRecord}){
      const place=placeById.get(id)
      clear()
      task={mode:'hunt',place,options:huntCandidates(place),thai,onBack,onRecord}
      frame(task.options)
      draw({focusPanel:true})
    },
    setLanguage(language){
      const thai=language==='th'
      if(!task||task.thai===thai)return
      task.thai=thai
      draw()
    },
    startActivity, clear, layout,
    active:()=>Boolean(task),
  }
}
