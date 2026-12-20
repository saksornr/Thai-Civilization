import { cultureAnchor } from './culture-scenes.js'
import { venuePlan } from './festival-stage.js'
import { assemblyState } from './festival-assembly.js'
import { festivalCamera } from './festival-camera.js'
import { createCatVisit } from './mali-festival.js'
import { gradeStep, formatMeasure, craftDesign, palettes, raceClock } from './mastery.js'
import { mountGoal } from './mastery-ui.js'
import { rhythmStage } from './rhythm-stage.js'
import { icon } from './icons.js'
import { provincialGame } from './provincial-activities.js'
import { createPuppetStage, reachesPuppetCue } from './culture-puppet.js'

let crafts, loading
const craftSounds={
  'kolae-paint':'brush',paint:'brush','rooster-bowl':'brush','elephant-rubbing':'brush',
  weave:'shuttle',straw:'cloth',lace:'cloth',dye:'splash','chedi-cloth':'cloth',
  'songkran-pour':'splash','songkran-petals':'splash',toss:'splash','river-pilot':'splash',float:'splash',
  decorate:'fold','salak-tree':'fold','rice-parcel':'fold','flower-alms':'fold','phawet-scroll':'fold',
  'centipede-flag':'wood','teak-joinery':'wood','shop-shutters':'wood','lanta-stilts':'wood',
  'stone-mortar':'wood','bridge-model':'wood','bamboo-sleeve':'wood','brick-prang':'wood',
  shape:'pottery','arun-mosaic':'pottery','ko-tao':'pottery','egg-tray':'pottery',
  'na-dun-flame':'lit','nine-star-offerings':'lit',light:'lit','festival-launch':'whistle',
}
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

export function createCultureFieldwork({mapElement,placeById,regionFor,progress,strikeDrum,sound,takePhoto,reframe}){
  const panel=add(mapElement.parentElement,'aside',null,'fieldwork-panel')
  panel.hidden=true
  const panorama=add(mapElement.parentElement,'div',null,'festival-view')
  panorama.hidden=true
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let task,stage,boatFrame=0,syncGoal
  const camera=festivalCamera(mapElement,{read:()=>task,takePhoto,sound,update:camera=>{
    task.venue={...task.venue,camera}
    updateScene()
    reframe?.()
  }})
  const cat=createCatVisit(mapElement,{read:()=>task,refresh:updateScene,sound,resetCamera:camera.reset})
  const t=(en,th)=>task.thai?th:en
  const step=()=>task.game.steps[task.index]

  function clearStage(){
    stage?.destroy?.()
    stage=null
    panel.replaceChildren()
    panel.onkeydown=null
    syncGoal=null
  }
  function clear(){
    if(!task)return
    task=null
    camera.close()
    cat.close()
    clearStage()
    cancelAnimationFrame(boatFrame)
    boatFrame=0
    panel.hidden=true
    panorama.hidden=true
    delete document.body.dataset.fieldwork
    delete document.body.dataset.festivalLight
    progress(null)
  }
  function back(){
    if(!panorama.hidden&&!task?.spectator){showResults();return}
    const leave=task?.onBack
    clear()
    leave?.()
  }
  function showResults(){
    camera.close()
    cat.close()
    updateScene()
    panorama.hidden=true
    panel.hidden=false
    document.body.dataset.fieldwork='result'
    panel.querySelector('.fieldwork-visit')?.focus({preventScroll:true})
  }
  function showFestival(){
    panel.hidden=true
    panorama.hidden=false
    document.body.dataset.fieldwork='festival'
    camera.open()
    cat.open()
    updateScene()
    panorama.replaceChildren()
    const label=add(panorama,'span',t(task.place.provinceName,task.place.provinceNameTh))
    label.insertAdjacentHTML('afterbegin',icon(task.hasGold()?'medal':'stamp'))
    const lighting=button(panorama,null,()=>{
      task.venue={...task.venue,night:!task.venue.night}
      sound?.(task.venue.night?'night':'sun')
      updateScene()
      labelLight()
    })
    function labelLight(){
      lighting.textContent=task.venue.night?t('Day','กลางวัน'):t('Night','กลางคืน')
      lighting.setAttribute('aria-label',task.venue.night?t('See in daylight','ชมตอนกลางวัน'):t('See at night','ชมตอนกลางคืน'))
    }
    labelLight()
    const resume=task.spectator?button(panorama,t('Play again','เล่นอีกครั้ง'),()=>{
      startActivity(task.place.id,{...task.callbacks,thai:task.thai})
    }):button(panorama,t('Results','ผลการเล่น'),showResults)
    button(panorama,t('Back to map','กลับสู่แผนที่'),()=>{panorama.hidden=true;back()})
    resume.className='festival-results'
    resume.focus({preventScroll:true})
  }
  function updateScene(){
    document.body.dataset.festivalLight=task.venue.night?'night':'day'
    const colors=task.finished?null:craftDesign(task.craft)
    progress({id:task.place.id,venue:task.venue,
      mali:cat.current(),aim:cat.position,
      assembly:task.finished?null:assemblyState(task.craft),
      design:colors?{craft:task.craft.kind,colors,gold:task.hasGold?.(),lit:task.craft.lit}:null,
      race:task.craft?.kind==='buffalo-race'&&!task.finished?
        {start:task.craft.start,from:task.craft.from,last:task.craft.last,distance:task.craft.distance??0}:null,mode:task.game.mode,pieces:task.game.steps.slice(0,task.index).map(s=>s.key),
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
    task.rhythm=task.craft||task.puppet?null:{kind:current.key}
    task.hits=0
    updateScene()
    render(true)
  }
  function finish(){
    if(!task||task.finished)return
    const current=step()
    task.scores.push(gradeStep(current,task.place.provinceId,task.craft??task.puppet??task.rhythm))
    if(['light','fireboat'].includes(current.craft))task.lit.add(current.key)
    task.index++
    if(task.index<task.game.steps.length){sound?.('part');beginStep();return}
    task.finished=true
    updateScene()
    task.result=task.onComplete(task.place.id,{...task.scores.at(-1),won:task.scores.every(s=>s.won)})
    render(true)
  }
  function instruction(text,manual){
    const split=manual?text.search(task.thai?/\s*(?:ถ้าใช้แป้นพิมพ์|หากใช้แป้นพิมพ์|เมื่อใช้แป้นพิมพ์)/:/\s*With (?:a |the )?keyboard/i):-1
    add(panel,'p',split>0?text.slice(0,split).trim():text,'fieldwork-instruction').id='fieldwork-instruction'
    if(split>0){
      const help=add(panel,'details',null,'input-help')
      add(help,'summary',t('Keyboard controls','วิธีใช้แป้นพิมพ์'))
      add(help,'p',text.slice(split).trim())

    }
  }
  function render(focus=false){
    clearStage()
    panel.hidden=false
    panel.lang=task.thai?'th':'en'
    panel.dataset.game=task.place.id
    document.body.dataset.fieldwork=task.finished?'result':'activity'
    panel.scrollTop=0
    const eyebrow=add(panel,'div',null,'workshop-location')
    const place=add(eyebrow,'span',t(task.place.provinceName,task.place.provinceNameTh))
    place.insertAdjacentHTML('afterbegin',icon('pin'))
    if(!task.finished&&task.game.steps.length>1){
      const parts=add(eyebrow,'span',t('Part ','ส่วนที่ ')+(task.index+1)+' / '+task.game.steps.length)
      for(const score of task.scores)parts.insertAdjacentHTML('beforeend',icon(score.won?'medal':'tick'))
    }else if(!task.finished){
      const best=task.best()
      if(best)add(eyebrow,'span',t('Best · ','ดีที่สุด · ')+raceClock(best)+t(' s',' วิ'))
      else if(task.personal())add(eyebrow,'span',t('Best · ','ดีที่สุด · ')+formatMeasure(task.personal(),t))
    }
    const heading=add(panel,'h3',task.game.title[panel.lang])
    heading.id='workshop-title'
    panel.setAttribute('aria-labelledby',heading.id)
    heading.tabIndex=-1
    if(task.finished){
      task.renderReward(panel,task.result)
      const actions=add(panel,'div',null,'fieldwork-actions')
      button(actions,t('Back to map','กลับสู่แผนที่'),back,'fieldwork-back')
      button(actions,t('View festival','ชมงาน'),showFestival,'fieldwork-visit')
      button(actions,t('Replay','เล่นอีกครั้ง'),()=>{
        startActivity(task.place.id,{...task.callbacks,thai:task.thai})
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
      const report=text=>{
        if(!active())return
        if(status)status.textContent=text
        const kind=task.craft?.kind
        if(kind==='buffalo-race'||kind==='salak-tree'||kind==='fireboat'||palettes[kind])updateScene()
        if(text&&kind&&kind!=='fair-rhythm'&&kind!=='dove-calls'){
          const now=performance.now()
          if(kind==='buffalo-race'){
            if(task.strideAt!==task.craft.last){
              task.strideAt=task.craft.last
              sound?.(task.craft.distance?'gallop':'whistle')
            }
          }else if(now-(task.cueAt??-Infinity)>78){
            task.cueAt=now
            sound?.(craftSounds[kind]??'tap')
          }
        }
        syncGoal?.()
      }
      const goal=()=>{
        syncGoal=mountGoal(panel,current,task.craft??task.puppet??task.rhythm,task,t,sound)
      }
      if(current.craft){
        instruction(crafts.craftInstruction(task.craft,task.thai),true)
        goal()
        stage=crafts.createCraftStage(panel,task.craft,{thai:task.thai,recorded:false,onStatus:report,
          onFloat(amount){if(active()){task.float={key:current.key==='pond'?'coconut':current.key,amount};updateScene()}},
          onComplete(){if(active())finish()}})
      }else if(current.key==='puppet'){
        instruction(t('Move the puppet to the right-hand dot, then back to the left. Drag it or use the slider.',
          'เชิดตัวหนังไปยังจุดด้านขวา แล้วกลับมาที่จุดด้านซ้าย ลากตัวหนังหรือใช้แถบเลื่อน'),false)
        goal()
        stage=createPuppetStage(panel,{...task.puppet,thai:task.thai,small:task.place.provinceId==='93',
          onMove(position){
            if(!active())return
            task.puppet.position=position
            if(position>=94&&!task.puppet.farRight){
              task.puppet.farRight=true
              sound?.('part')
            }
            if(reachesPuppetCue(position,task.puppet.cue)){
              if(++task.puppet.cue===2){finish();return}
              report(t('Now bring the puppet back to the left.','เลื่อนตัวหนังกลับไปที่จุดด้านซ้าย'))
            }
            stage.paint(position,task.puppet.cue,task.puppet.farRight)
            updateScene()
          }})
      }else{
        const paddle=current.key==='paddle'
        instruction(paddle?t('Paddle the boat across the water.','พายเรือไปตามลำน้ำ'):t('Strike the drum and listen to each beat.','ตีกลองแล้วฟังเสียงแต่ละจังหวะ'),false)
        goal()
        stage=rhythmStage(panel,current,task,{t,reduced:reduced.matches,strike(isPaddle){
          if(!active())return
          if(isPaddle){row();sound?.('splash')}
          else strikeDrum?.(task.place.provinceId)
          report(task.hits+' / '+current.count+(task.rhythm.error!=null?' · '+formatMeasure({unit:'ms',value:task.rhythm.error},t):''))
          if(task.hits===current.count)finish()
          else updateScene()
        }})
      }
      syncGoal()
      status=add(panel,'p',null,'fieldwork-status')
      status.setAttribute('role','status')
      const actions=add(panel,'div',null,'fieldwork-actions')
      button(actions,t('Back to map','กลับสู่แผนที่'),back,'fieldwork-back')
      button(actions,t('Restart','เริ่มใหม่'),()=>{
        startActivity(task.place.id,{...task.callbacks,thai:task.thai})
      },'fieldwork-restart')
      // On a short landscape screen the guide sits below the live venue,
      // leaving the entire other column for the game and its controls.
      const guide=add(panel,'div',null,'workshop-guide')
      const board=add(panel,'div',null,'workshop-board')
      for(const child of [...panel.children]){
        if(child===guide||child===board)continue
        if(child.matches('.fieldwork-theater,.fieldwork-status,.fieldwork-actions'))board.append(child)
        else guide.append(child)
      }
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
  function startActivity(id,callbacks,spectator=false){
    const place=placeById.get(id),game=place&&provincialGame(place)
    if(!game)return
    clear()
    task={...callbacks,callbacks,place,game,venue:venuePlan(place,game.steps,cultureAnchor(place)),scores:[],index:0,hits:0,lit:new Set(),boat:0,paddleTotal:game.steps.find(s=>s.key==='paddle')?.count}
    task.venue.region=regionFor?.(place.provinceId)
    if(spectator){
      // Reopen a saved celebration without generating a new finish or score.
      task.index=game.steps.length
      task.finished=task.spectator=true
      task.paddleTotal=0
      for(const s of game.steps)if(['light','fireboat'].includes(s.craft))task.lit.add(s.key)
      updateScene()
      showFestival()
    }else prepare(task)
  }
  for(const type of ['input','click','pointerup','pointermove']){
    panel.addEventListener(type,event=>{
      if(type==='pointermove'&&!event.buttons)return
      syncGoal?.()
      if(type==='click'&&task&&!task.finished&&panel.contains(event.target)&&
         performance.now()-(task.cueAt??-Infinity)>78&&event.target.closest('.fieldwork-workshop button')&&
         !event.target.closest('[data-craft="dove-calls"],[data-craft="fair-rhythm"],[data-craft="buffalo-race"]'))sound?.('tap')
    })
  }
  return {startActivity,clear,back:()=>{panorama.hidden=true;back()},dismiss:back,active:()=>Boolean(task),setLanguage(language){
    if(task&&task.thai!==(language==='th')){
      const viewing=!panorama.hidden
      task.thai=language==='th'
      if(!task.spectator)render()
      if(viewing)showFestival()
    }
  }}
}
