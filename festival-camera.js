import { icon } from './icons.js'
import { saveFestival } from './journey-art.js'

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const normal={yaw:-16,pitch:34,zoom:1}
export function festivalCamera(parent,{read,update,takePhoto,sound}){
  const bar=document.createElement('div')
  bar.className='festival-camera'
  bar.hidden=true
  bar.setAttribute('role','group')
  parent.parentElement.append(bar)
  const available=()=>!bar.hidden&&document.body.dataset.fieldwork==='festival'
  const spatial=()=>document.body.dataset.mapMode==='webgl'
  let gesture,feedback
  function change(next,drag=false){
    if(!available())return
    const pose={...normal,...read().venue.camera,...next,drag}
    pose.yaw=clamp(pose.yaw,-39,39)
    pose.pitch=clamp(pose.pitch,24,53)
    pose.zoom=clamp(pose.zoom,1,1.28)
    update(pose)
    labelZoom()
  }
  function button(name,style,perform){
    const node=document.createElement('button')
    node.type='button'
    node.title=name
    node.className=style
    node.setAttribute('aria-label',name)
    node.addEventListener('click',perform)
    bar.append(node)
    return node
  }
  const t=(en,th)=>read()?.thai?th:en
  function labelZoom(){
    const zoom=bar.querySelector('.festival-zoom')
    if(!zoom)return
    const closer=read()?.venue.camera?.zoom>1.1
    zoom.innerHTML=icon(closer?'shrink':'zoom')
    zoom.title=closer?t('Zoom out','ซูมออก'):t('Zoom in','ซูมเข้า')
    zoom.setAttribute('aria-label',zoom.title)
  }
  function open(){
    bar.hidden=false
    bar.lang=read().thai?'th':'en'
    bar.replaceChildren()
    bar.setAttribute('aria-label',t('Festival camera','กล้องถ่ายงานเทศกาล'))
    const save=t('Save photo','บันทึกรูป')
    const snap=button(save,'festival-photo',async()=>{
      const {venue,place,game,thai,hasGold}=read()
      snap.disabled=true
      clearTimeout(feedback)
      state.textContent=t('Taking photo…','กำลังถ่ายภาพ…')
      try{
        const photo=await takePhoto(venue)
        if(!available()||read().venue!==venue)return
        await saveFestival(photo,place,game,thai,hasGold())
        state.textContent=t('Photo saved','บันทึกรูปแล้ว')
        sound?.('stamp')
      }catch{
        state.textContent=t('Try again','ลองอีกครั้ง')
      }finally{
        snap.disabled=false
        feedback=setTimeout(()=>{state.textContent=save},2100)
      }
    })
    snap.innerHTML=icon('camera')
    const state=document.createElement('span')
    state.setAttribute('aria-live','polite')
    state.textContent=save
    snap.append(state)
    button('','festival-zoom',()=>change({zoom:read().venue.camera?.zoom>1.1?1:1.28}))
    labelZoom()
    for(const side of [-1,1]){
      const name=side<0?t('Rotate left','หมุนซ้าย'):t('Rotate right','หมุนขวา')
      const rotate=button(name,'festival-rotate',()=>{
        const old=read().venue.camera?.yaw??normal.yaw
        change({yaw:Math.abs(old)>=39&&Math.sign(old)===side?-39*side:old+side*17})
      })
      rotate.innerHTML=icon('rotate')
      if(side>0)rotate.classList.add('right')
    }
  }
  function close(){
    gesture=null
    bar.hidden=true
    clearTimeout(feedback)
  }
  // While a workshop is open, leave the atlas camera parked at that stop.
  // Dragging the festival or the arrow keys adjust only the local view.
  function handle(e){
    if(!read()||!e.target.closest('.atlas-canvas'))return
    const key=e.type==='keydown'?e.key:null
    if(key&&(!['Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(key)
      ||e.altKey||e.metaKey||e.ctrlKey)){
      if(!['Tab','Escape'].includes(key))e.stopPropagation()
      return
    }
    e.stopPropagation()
    if(e.cancelable)e.preventDefault()
    if(!available())return
    const pose=read().venue.camera??normal
    if(key==='Home')change(normal)
    if(key==='+'||key==='=')change({zoom:1.28})
    if(key==='-')change({zoom:1})
    if(!spatial())return
    if(key==='ArrowLeft'||key==='ArrowRight')change({yaw:pose.yaw+(key==='ArrowLeft'?-8:8)})
    if(key==='ArrowUp'||key==='ArrowDown')change({pitch:pose.pitch+(key==='ArrowUp'?5:-5)})
    if(e.type==='pointerdown'&&e.isPrimary&&e.button===0){
      e.target.setPointerCapture(e.pointerId)
      gesture={x:e.clientX,y:e.clientY,pose,id:e.pointerId}
    }else if(gesture?.id===e.pointerId&&gesture){
      if(e.type==='pointermove'){
        change({yaw:gesture.pose.yaw+(gesture.x-e.clientX)*.23,pitch:gesture.pose.pitch+(e.clientY-gesture.y)*.19},true)
      }else gesture=null
    }
  }
  for(const event of ['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick','keydown'])
    parent.addEventListener(event,handle,{capture:true,passive:false})
  return {open,close,reset:()=>change(normal)}
}
