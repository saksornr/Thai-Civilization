import { icon } from './icons.js'
import { regionalCulturePins } from './culture-places.js'

export function createCulturePins(container, places, onPlace) {
  const root=document.createElement('div')
  root.className='culture-pin-layer'
  root.setAttribute('aria-label','Culture sites')
  const entries=places.filter(p=>p.activity).map(place=>{
    const button=document.createElement('button')
    button.className='culture-pin'
    button.type='button'
    button.hidden=true
    button.dataset.cultureId=place.id
    button.innerHTML=icon(place.activity==='temple'||place.provincialKind==='landmark'?'landmark':'lotus')
    button.onclick=()=>onPlace?.(place.id)
    root.append(button)
    return {place,button}
  })
  container.append(root)
  let lastKey='', hits=[]
  function update({key,show,country,language,project,width,height,blocked=[]}) {
    if(lastKey===key) return
    lastKey=key
    const occupied=[]
    hits=[]
    for(const {place,button} of entries){
      const point=show&&(!country||regionalCulturePins.has(place.id))&&project(place.coordinates)
      let chosen
      if(point&&point.visible){
        for(const [dx,dy] of [[13,-12],[-15,-12],[14,13],[-16,15],[0,-32],[0,28],
          [31,-19],[-31,-19],[34,20],[-34,20],[0,-51],[0,48]]){
          const x=Math.round(point.x+dx), y=Math.round(point.y+dy)
          if(x<15||x>width-15||y<14||y>height-18)continue
          if(occupied.some(p=>Math.hypot(x-p.x,y-p.y)<24))continue
          if(blocked.some(b=>x+11>b.left&&x-11<b.right&&y+11>b.top&&y-11<b.bottom))continue
          chosen={x,y}
          break
        }
      }
      button.hidden=!chosen
      if(!chosen)continue
      occupied.push(chosen)
      hits.push({...chosen,place})
      const label=language==='th'?place.nameTh:place.name
      if(button.title!==label){
        button.title=label
        button.setAttribute('aria-label',label)
        button.lang=language
      }
      const transform='translate('+chosen.x+'px, '+chosen.y+'px)'
      if(button.style.transform!==transform)button.style.transform=transform
    }
  }
  return {update,hit:(x,y)=>hits.find(p=>Math.hypot(p.x-x,p.y-y)<=12)?.place,destroy:()=>root.remove()}
}
