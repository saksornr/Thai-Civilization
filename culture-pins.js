import { icon } from './icons.js'
import { regionalCulturePins } from './culture-places.js'

const svg='http://www.w3.org/2000/svg'
const offsets=[[13,-12],[-15,-12],[14,13],[-16,15],[0,-32],[0,28],
  [31,-19],[-31,-19],[34,20],[-34,20],[0,-51],[0,48]]
const playOffsets=[[0,0],[24,0],[-24,0],[0,-24],[0,24],[36,-16],[-36,-16],[36,16],[-36,16],
  [0,-42],[0,42],[48,0],[-48,0],[55,-28],[-55,-28],[55,28],[-55,28]]

// Give the next playable stop priority when there is only room for a few
// labels. Its original coordinates remain the anchor of the trail.
export function reservePlayPin(itinerary,project,width,height,blocked){
  if(!itinerary?.next||document.body.hasAttribute('data-walking')||
    document.body.dataset.provincePicked==='true'||document.body.classList.contains('statistical-lens'))return
  const stop=itinerary.points.find(p=>p.id===itinerary.next)
  const point=stop&&project(stop.coordinates,0)
  if(!point?.visible)return
  for(const [dx,dy] of playOffsets){
    const x=Math.round(point.x+dx),y=Math.round(point.y+dy)
    if(x<22||y<22||x>width-22||y>height-23)continue
    if(blocked.some(b=>x+18>b.left&&x-18<b.right&&y+18>b.top&&y-18<b.bottom))continue
    return {left:x-19,right:x+19,top:y-19,bottom:y+19}
  }
}

function createTrail(root){
  const track=document.createElementNS(svg,'svg')
  track.setAttribute('class','journey-trail')
  track.setAttribute('aria-hidden','true')
  const lines=[0,1].map(()=>document.createElementNS(svg,'polyline'))
  const dots=Array.from({length:4},()=>document.createElementNS(svg,'circle'))
  track.append(...lines,...dots)
  root.append(track)
  return function draw(route,project,marker){
    const visible=Boolean(route&&marker)
    track.style.display=visible?'':'none'
    if(!visible)return
    const points=route.points.map(stop=>stop.id===route.next?marker:project(stop.coordinates))
    const visiblePoints=points.filter(p=>p?.visible!==false)
    for(const line of lines)line.setAttribute('points',visiblePoints.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' '))
    for(const [i,dot] of dots.entries()){
      const p=points[i]
      dot.style.display=!p||p.visible===false||p===marker?'none':''
      if(p){
        dot.setAttribute('cx',p.x.toFixed(1))
        dot.setAttribute('cy',p.y.toFixed(1))
        dot.setAttribute('r',4.5)
        dot.classList.toggle('earned',route.points[i].earned)
      }
    }
  }
}
export function createCulturePins(container, places, onPlace) {
  const root=document.createElement('div')
  root.className='culture-pin-layer'
  root.setAttribute('aria-label','Culture sites')
  const drawTrail=createTrail(root)
  let route
  const entries=places.filter(p=>p.activity).map(place=>{
    const button=document.createElement('button')
    button.className='culture-pin'
    button.type='button'
    button.hidden=true
    button.dataset.cultureId=place.id
    const symbol=place.activity==='temple'||place.provincialKind==='landmark'?'landmark':'lotus'
    button.innerHTML=icon(symbol)
    button.onclick=()=>route?.next===place.id?route.play(button):onPlace?.(place.id)
    root.append(button)
    return {place,button,symbol}
  })
  container.append(root)
  let lastKey='', hits=[]
  function update({key,show,country,language,project,width,height,blocked=[],progress}) {
    if(lastKey===key)return
    lastKey=key
    const occupied=[]
    hits=[]
    route=show&&country&&!document.body.hasAttribute('data-walking')&&
      document.body.dataset.provincePicked!=='true'&&!document.body.classList.contains('statistical-lens')
      ?progress?.itinerary:null
    const next=route?.next&&entries.find(entry=>entry.place.id===route.next)
    const ordered=next?[next,...entries.filter(e=>e!==next)]:entries
    let marker
    for(const {place,button,symbol} of ordered){
      const active=place.id===route?.next, radius=active?18:11
      const point=show&&(active||!country||regionalCulturePins.has(place.id))&&project(place.coordinates)
      let chosen
      if(point&&point.visible){
        for(const [dx,dy] of active?playOffsets:offsets){
          const x=Math.round(point.x+dx),y=Math.round(point.y+dy)
          if(x<radius+4||x>width-radius-4||y<radius+4||y>height-radius-5)continue
          if(occupied.some(p=>Math.hypot(x-p.x,y-p.y)<p.radius+radius+3))continue
          if(blocked.some(b=>x+radius>b.left&&x-radius<b.right&&y+radius>b.top&&y-radius<b.bottom))continue
          chosen={x,y,radius}
          break
        }
      }
      button.hidden=!chosen
      if(!chosen)continue
      if(active)marker=chosen
      occupied.push(chosen)
      hits.push({...chosen,place})
      const award=progress?.awards?.get(place.id)
      const earned=award?(award.gold?'gold':'stamp'):null
      if(earned!==button.getAttribute('data-earned')){
        if(earned)button.setAttribute('data-earned',earned)
        else button.removeAttribute('data-earned')
      }
      const type=active?'play':earned==='gold'?'medal':earned?'tick':symbol
      if(button.dataset.symbol!==type){
        button.innerHTML=icon(type)
        button.dataset.symbol=type
        button.classList.toggle('next-stop',active)
      }
      const label=active?(language==='th'?'เล่นที่'+place.provinceNameTh:'Play '+place.provinceName)
        :language==='th'?place.nameTh:place.name
      if(button.title!==label){
        button.title=label
        button.setAttribute('aria-label',label)
        button.lang=language
      }
      const transform='translate('+chosen.x+'px, '+chosen.y+'px)'
      if(button.style.transform!==transform)button.style.transform=transform
    }
    drawTrail(route,project,marker)
  }
  return {update,hit:(x,y)=>hits.find(p=>Math.hypot(p.x-x,p.y-y)<=p.radius+1)?.place,destroy:()=>root.remove()}
}
