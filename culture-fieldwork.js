import { provincialGame } from './provincial-activities.js'
import { createPuppetStage, reachesPuppetCue } from './culture-puppet.js'

let crafts, loading
function loadCrafts(){
  return loading ??= import('./culture-crafts.js').then(module=>crafts=module).catch(error=>{
    loading=undefined
    throw error
  })
}

function add(parent,tag,text,className){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(className)node.className=className
  parent.append(node)
  return node
}
function button(parent,text,run,className){
  const node=add(parent,'button',text,className)
  node.type='button'
  node.onclick=run
  return node
}

export function createCultureFieldwork({mapElement,placeById,progress,strikeDrum}){
  const panel=add(mapElement.parentElement,'aside',null,'fieldwork-panel')
  panel.hidden=true
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let task,stage,boatFrame=0
  const t=(en,th)=>task.thai?th:en
  const step=()=>task.game.steps[task.index]

  function clearStage(){
    stage?.destroy?.()
    stage=null
    panel.replaceChildren()
    panel.onkeydown=null
  }
  function clear(){
    if(!task)return
    task=null
    clearStage()
    cancelAnimationFrame(boatFrame)
    boatFrame=0
    panel.hidden=true
    delete document.body.dataset.fieldwork
    progress(null)
  }
  function back(){
    const leave=task?.onBack
    clear()
    leave?.()
  }
  function updateScene(){
    progress({id:task.place.id,mode:task.game.mode,pieces:task.game.steps.slice(0,task.index).map(s=>s.key),
      removed:[],lit:[...task.lit],float:task.float,boat:task.paddleTotal?task.boat/task.paddleTotal:null,
      rowing:Boolean(boatFrame),puppet:task.puppet?.position,pulse:task.hits?step()?.key:null,hits:task.hits})
  }
  function row(){
    const target=task.hits
    cancelAnimationFrame(boatFrame)
    boatFrame=0
    if(reduced.matches){task.boat=target;return}
    const from=task.boat, start=performance.now(), owner=task
    function stroke(now){
      if(task!==owner)return
      const part=Math.min(1,(now-start)/290)
      task.boat=from+(target-from)*(1-(1-part)**2)
      boatFrame=part<1?requestAnimationFrame(stroke):0
      updateScene()
    }
    boatFrame=requestAnimationFrame(stroke)
  }
  function beginStep(){
    const current=step()
    task.craft=current.craft?{kind:current.craft,key:current.key,provinceId:task.place.provinceId,position:0,passes:0}:null
    task.puppet=current.key==='puppet'?{position:50,cue:0}:null
    task.hits=0
    updateScene()
    render(true)
  }
  function finish(){
    if(!task||task.finished)return
    const current=step()
    if(['light','fireboat'].includes(current.craft))task.lit.add(current.key)
    task.index++
    if(task.index<task.game.steps.length){beginStep();return}
    task.finished=true
    updateScene()
    task.onComplete(task.place.id)
    render(true)
  }
  function instruction(text,manual){
    const split=manual?text.search(task.thai?/\s*(?:ถ้าใช้แป้นพิมพ์|หากใช้แป้นพิมพ์|เมื่อใช้แป้นพิมพ์)/:/\s*With (?:a |the )?keyboard/i):-1
    add(panel,'p',split>0?text.slice(0,split).trim():text,'fieldwork-instruction').id='fieldwork-instruction'
    if(split>0){
      const help=add(panel,'details',null,'input-help')
      add(help,'summary',t('Keyboard controls','วิธีใช้แป้นพิมพ์'))
      add(help,'p',text.slice(split).trim())
      panel.onkeydown=event=>{if(event.key==='Tab'||event.key.startsWith('Arrow'))help.open=true}
    }
  }
  function render(focus=false){
    clearStage()
    panel.hidden=false
    panel.lang=task.thai?'th':'en'
    panel.dataset.game=task.place.id
    document.body.dataset.fieldwork=task.finished?'result':'activity'
    const heading=add(panel,'h3',task.game.title[panel.lang])
    heading.tabIndex=-1
    if(task.finished){
      task.renderReward(panel,task.place.id)
      const actions=add(panel,'div',null,'fieldwork-actions')
      button(actions,t('Back to map','กลับสู่แผนที่'),back,'fieldwork-back')
      button(actions,t('Replay','เล่นอีกครั้ง'),()=>{
        const {place,onBack,onComplete,renderReward,thai}=task
        startActivity(place.id,{onBack,onComplete,renderReward,thai})
      },'fieldwork-replay')
    }else if(task.loading){
      const message=add(panel,'p',task.failed?t('The workshop could not load.','โหลดกิจกรรมไม่สำเร็จ'):t('Opening the workshop…','กำลังเปิดกิจกรรม…'))
      message.setAttribute('role','status')
      if(task.failed)button(panel,t('Try again','ลองอีกครั้ง'),()=>prepare(task))
      button(panel,t('Back to map','กลับสู่แผนที่'),back,'fieldwork-back')
    }else{
      const current=step(), owner=task
      const active=()=>task===owner && step()===current && !task.finished
      let status
      const report=text=>{if(active()&&status)status.textContent=text}
      if(task.game.steps.length>1)add(panel,'small',t('Part ','ส่วนที่ ')+(task.index+1)+' / '+task.game.steps.length)
      if(current.craft){
        instruction(crafts.craftInstruction(task.craft,task.thai),true)
        stage=crafts.createCraftStage(panel,task.craft,{thai:task.thai,recorded:false,onStatus:report,
          onFloat(amount){if(active()){task.float={key:current.key==='pond'?'coconut':current.key,amount};updateScene()}},
          onComplete(){if(active())finish()}})
      }else if(current.key==='puppet'){
        instruction(t('Move the puppet to the right-hand dot, then back to the left. Drag it or use the slider.',
          'เชิดตัวหนังไปยังจุดด้านขวา แล้วกลับมาที่จุดด้านซ้าย ลากตัวหนังหรือใช้แถบเลื่อน'),false)
        stage=createPuppetStage(panel,{...task.puppet,thai:task.thai,small:task.place.provinceId==='93',
          onMove(position){
            if(!active())return
            task.puppet.position=position
            if(reachesPuppetCue(position,task.puppet.cue)){
              if(++task.puppet.cue===2){finish();return}
              report(t('Now bring the puppet back to the left.','เลื่อนตัวหนังกลับไปที่จุดด้านซ้าย'))
            }
            stage.paint(position,task.puppet.cue)
            updateScene()
          }})
      }else{
        const paddle=current.key==='paddle'
        instruction(paddle?t('Paddle the boat across the water.','พายเรือไปตามลำน้ำ'):t('Strike the drum and listen to each beat.','ตีกลองแล้วฟังเสียงแต่ละจังหวะ'),false)
        const hit=button(panel,paddle?t('Paddle','พายเรือ'):t('Strike the drum','ตีกลอง'),()=>{
          task.hits++
          if(paddle)row()
          else strikeDrum?.(task.place.provinceId)
          meter.value=task.hits
          report(task.hits+' / '+current.count)
          if(task.hits===current.count)finish()
          else updateScene()
        },'fieldwork-choice')
        hit.dataset.choice=current.key
        const meter=add(panel,'progress')
        meter.max=current.count
        meter.value=task.hits
        meter.setAttribute('aria-label',paddle?t('Paddle strokes','จำนวนครั้งที่พาย'):t('Drum beats','จำนวนครั้งที่ตี'))
      }
      status=add(panel,'p',null,'fieldwork-status')
      status.setAttribute('role','status')
      const actions=add(panel,'div',null,'fieldwork-actions')
      button(actions,t('Back to map','กลับสู่แผนที่'),back,'fieldwork-back')
    }
    if(focus)heading.focus({preventScroll:true})
  }
  function prepare(owner){
    if(owner.game.steps.some(s=>s.craft)&&!crafts){
      owner.loading=true
      owner.failed=false
      render(true)
      loadCrafts().then(()=>{
        if(task===owner){owner.loading=false;beginStep()}
      }).catch(()=>{if(task===owner){owner.failed=true;render(true)}})
    }else beginStep()
  }
  function startActivity(id,callbacks){
    const place=placeById.get(id),game=place&&provincialGame(place)
    if(!game)return
    clear()
    task={...callbacks,place,game,index:0,hits:0,lit:new Set(),boat:0,paddleTotal:game.steps.find(s=>s.key==='paddle')?.count}
    prepare(task)
  }
  return {startActivity,clear,back,active:()=>Boolean(task),setLanguage(language){
    if(task&&task.thai!==(language==='th')){task.thai=language==='th';render()}
  }}
}
