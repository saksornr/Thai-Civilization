const stops = [80, 20]
const size = [360, 128]

export function createPuppetStage(parent, {thai, position, cue, small, onMove}) {
  const stage = document.createElement('div')
  stage.className = 'fieldwork-theater'
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = size
  canvas.setAttribute('aria-hidden', 'true')
  const slider = document.createElement('input')
  slider.type = 'range'
  slider.min = 0
  slider.max = 100
  slider.setAttribute('aria-label', thai ? 'ตำแหน่งตัวหนังบนจอ' : 'Shadow puppet position')
  stage.append(canvas, slider)
  parent.append(stage)

  const ctx = canvas.getContext('2d')
  function paint(x, next) {
    slider.value = x
    slider.setAttribute('aria-valuetext', thai ? x + ' เปอร์เซ็นต์จากด้านซ้าย' : x + '% from the left')
    const [w,h] = size
    const lantern = ctx.createRadialGradient(w/2,h*.53,10,w/2,h*.56,w*.57)
    lantern.addColorStop(0,'#ffeac1')
    lantern.addColorStop(.67,'#e9b967')
    lantern.addColorStop(1,'#ac6739')
    ctx.fillStyle = lantern
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle = '#b57840'
    ctx.fillRect(0,0,w,4)
    ctx.fillRect(0,h-4,w,4)
    for (const [index,stop] of stops.entries()) {
      const px = screenX(stop)
      ctx.fillStyle = index < next ? '#416449' : index === next ? '#faf4db' : '#7b532e'
      ctx.beginPath()
      ctx.arc(px,h-13,index===next?5:3.5,0,Math.PI*2)
      ctx.fill()
      if (index===next) {
        ctx.strokeStyle = '#6d482d'
        ctx.stroke()
      }
    }

    ctx.save()
    ctx.translate(screenX(x),h*.8)
    ctx.rotate((x-50)*.0027)
    if (small) ctx.scale(.81,.81)
    ctx.fillStyle = '#38201f'
    ctx.strokeStyle = '#38201f'
    ctx.lineWidth = 2.3
    ctx.lineJoin = 'round'
    const outline = new Path2D(small
      ? 'M -9 -9 Q -15 -23 -8 -35 L -4 -44 L -8 -49 L -6 -60 L 0 -70 L 3 -59 L 10 -54 L 15 -51 L 10 -48 L 11 -43 L 5 -39 L 14 -28 L 20 -35 L 25 -33 L 20 -22 L 10 -21 L 12 -8 L 23 0 L 9 3 L 0 -3 L -8 3 L -21 1 Z'
      : 'M -26 0 L -15 -10 L -12 -22 L -23 -34 L -27 -46 L -20 -49 L -15 -37 L -8 -34 L -6 -48 L -9 -55 L -7 -61 L -3 -67 L 0 -81 L 5 -67 L 9 -62 L 10 -58 L 17 -54 L 11 -49 L 7 -45 L 11 -34 L 19 -40 L 25 -53 L 31 -50 L 27 -36 L 16 -24 L 19 -10 L 30 0 L 13 3 L 4 -5 L -7 3 Z')
    ctx.fill(outline)
    ctx.beginPath()
    ctx.moveTo(-2,-11)
    ctx.lineTo(-4,25)
    ctx.moveTo(23,-34)
    ctx.lineTo(31,24)
    ctx.stroke()
    ctx.fillStyle = '#e0af65'
    for (const [x,y,r] of [[2,-58,1.4],[-3,-42,1.8],[3,-38,1.4],[0,-33,2.1],[-4,-27,1.4],[5,-25,1.3],
      [-7,-19,1.7],[1,-18,2],[7,-16,1.6],[-9,-12,1.3],[-4,-10,1.4],[4,-10,1.2],[10,-9,1.3]]) {
      ctx.beginPath()
      ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fill()
    }
    ctx.restore()
  }

  function screenX(x) { return 34 + x*(canvas.width-68)/100 }

  function aim(event) {
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX-rect.left)*canvas.width/rect.width
    onMove(Math.round(Math.min(100,Math.max(0,(x-34)*100/(canvas.width-68)))))
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    aim(event)
  })
  canvas.addEventListener('pointermove', event => {
    if (canvas.hasPointerCapture(event.pointerId)) aim(event)
  })
  slider.addEventListener('input', () => onMove(slider.valueAsNumber))
  paint(position,cue)
  return {paint, focus:()=>slider.focus({preventScroll:true})}
}

export function reachesPuppetCue(position,cue) {
  return cue === 0 ? position >= stops[0] : cue === 1 && position <= stops[1]
}
