export const width=360, height=170
const instructionId='fieldwork-instruction'

export function element(parent,tag,text,className){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(className)node.className=className
  parent.append(node)
  return node
}

export function button(parent,text,run){
  const control=element(parent,'button',text)
  control.type='button'
  control.onclick=run
  return control
}

export function slider(parent,label,min,max){
  const control=element(parent,'input')
  control.type='range'
  control.min=min
  control.max=max
  control.setAttribute('aria-label',label)
  control.setAttribute('aria-describedby',instructionId)
  return control
}

export function fieldSelect(parent,label){
  const wrapper=element(parent,'label',undefined,'workshop-field')
  element(wrapper,'span',label)
  const list=element(wrapper,'select')
  list.setAttribute('aria-label',label)
  return list
}

export function background(ctx,top,bottom){
  const gradient=ctx.createLinearGradient(0,0,0,height)
  gradient.addColorStop(0,top)
  gradient.addColorStop(1,bottom)
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,width,height)
}

export function oval(ctx,x,y,rx,ry,fill){
  ctx.beginPath()
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  ctx.fillStyle=fill
  ctx.fill()
}

export function outline(ctx,points,color,size){
  if(points.length<2)return
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for(const point of points.slice(1))ctx.lineTo(...point)
  ctx.strokeStyle=color
  ctx.lineWidth=size
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.stroke()
}

export function polygon(ctx,points,fill){
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for(const point of points.slice(1))ctx.lineTo(...point)
  ctx.closePath()
  ctx.fillStyle=fill
  ctx.fill()
}

export function nearSegment([x,y],[a,b],[c,d]){
  const dx=c-a,dy=d-b
  const length=dx*dx+dy*dy
  const t=length?Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/length)):0
  return Math.hypot(x-a-dx*t,y-b-dy*t)<=13
}

export function drag(canvas,{start,move,end,cancel}){
  let last,box
  function point(event){
    return [(event.clientX-box.left)*width/box.width,(event.clientY-box.top)*height/box.height]
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return
    box=canvas.getBoundingClientRect()
    const position=point(event)
    if(start(position)===false)return
    last=position
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove',event=>{
    if(!last||!canvas.hasPointerCapture(event.pointerId))return
    const position=point(event)
    move(last,position)
    last=position
  })
  canvas.addEventListener('pointerup',event=>{
    if(!last||!canvas.hasPointerCapture(event.pointerId))return
    const position=point(event)
    move(last,position)
    end?.(position)
    last=undefined
  })
  canvas.addEventListener('lostpointercapture',()=>{
    if(last)cancel?.()
    last=undefined
  })
}
