import { hideout, maliSticker } from './mali.js'
import { button, element, glyph } from './journey-art.js'

// A transparent target follows the actual mesh or sprite. Keep keyboard
// focus, screen reader descriptions and the optional hint outside the art.
export function createCatVisit(mapElement,{read,refresh,sound,resetCamera}){
  const bar=element('div',null,mapElement.parentElement,'mali-game')
  const target=button(mapElement,null,pet,'mali-target')
  bar.hidden=target.hidden=true
  let spot,timer,hint=0
  const t=(en,th)=>read().thai?th:en

  function position(x,y,size){
    if(bar.hidden||!spot||!Number.isFinite(x+y+size))return
    target.hidden=false
    const edge=Math.max(44,Math.min(128,size*1.32))
    target.style.setProperty('--diameter',edge.toFixed(1)+'px')
    target.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-50%)'
  }
  function view(){
    if(!spot)return
    const {found,count,title}=read().mali()
    bar.lang=read().thai?'th':'en'
    bar.replaceChildren()
    const clue=button(bar,null,()=>{
      hint=found?2:(hint+1)%3
      view()
      if(hint===2){
        resetCamera()
        target.focus({preventScroll:true})
      }
      else bar.querySelector('button').focus({preventScroll:true})
    },'mali-clue')
    clue.append(maliSticker())
    const label=found?t('Mali','มะลิ'):hint===0?t('Find Mali','ตามหามะลิ'):
      hint===1?t(...spot.hint):t('Tap the cat','แตะที่แมว')
    element('span',label,clue)
    if(found||!hint){
      glyph(clue,'paw')
      element('span',count+' / 23',clue,'paw-count')
    }
    clue.title=found?title:t('Look for the cat. Tap here for a hint.','หาแมวในงาน แตะที่นี่เพื่อดูคำใบ้')
    target.setAttribute('aria-label',t('Pet Mali the cat','ลูบหัวมะลิ'))
    target.classList.toggle('hinted',hint===2)
    bar.classList.toggle('found',found)
  }
  function pet(){
    if(!spot||spot.pet||bar.hidden)return
    const task=read()
    const already=task.mali().found
    const result=task.spot()
    if(!result)return
    hint=0
    spot.pet=true
    target.classList.add('happy')
    view()
    const status=element('span',null,bar,'mali-message')
    status.setAttribute('role','status')
    status.textContent=!result.stored?t('In this tab only','เก็บในแท็บนี้เท่านั้น'):
      already?t('Purr…','เมี้ยว…'):result.count===23?t('All 23 pawprints!','ครบ 23 รอยเท้าแล้ว!'):
      t('Pawprint collected!','ได้รอยเท้ามะลิแล้ว!')
    sound?.('meow')
    refresh()
    clearTimeout(timer)
    timer=setTimeout(()=>{
      if(!spot||bar.hidden)return
      spot.pet=false
      target.classList.remove('happy')
      status.remove()
      refresh()
    },2200)
  }
  function open(){
    const task=read()
    if(!task.mali)return
    if(!spot)spot=hideout(task.venue,task.place.provinceId,task.mali().found)
    bar.hidden=false
    view()
  }
  function close(){
    clearTimeout(timer)
    spot=null
    hint=0
    bar.hidden=target.hidden=true
    target.classList.remove('happy','hinted')
  }
  return {open,close,position,current:()=>spot}
}
