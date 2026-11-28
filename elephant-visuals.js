import { centerOf } from './elephant-grid.js'
import { icon } from './icons.js'

export const hideElephantsWithDialog = () => document.hidden || Boolean(document.querySelector('dialog[open]'))
const indigo = '#344873'
const brass = '#d9ae62'
const tau = Math.PI * 2
const svgNS = 'http://www.w3.org/2000/svg'
const wave = (phase, offset) => Math.sin(phase + offset)

export function elephantPose(t, state, index, reduced) {
  const time = reduced ? 0 : t / 1000 + index * .37
  const walking = state.moving ? 1 : 0
  const wet = state.wet
  const gait = time * tau * (1.35 - wet * .45)
  return {
    legs: [1, 3, 0, 2].map(step => wave(gait, step * Math.PI / 2) * walking * (.32 + wet * .2)),
    lift: wave(time * 3.3, 0) * (.04 + walking * .09) - wet * 1.4,
    sway: wave(time * 2.1, 0) * .035,
    ear: wave(time * 3.6, 0) * .11,
    trunk: wet * .94 + wave(time * 2.8, 0) * (.12 + walking * .07) * (1 - wet),
    tail: wave(time * 3, .3) * .23,
  }
}

export function createElephantOverlay(container, activate) {
  const root = document.createElement('div')
  root.className = 'elephant-overlay'
  const route = document.createElementNS(svgNS, 'svg')
  route.setAttribute('aria-hidden', 'true')
  const line = document.createElementNS(svgNS, 'path')
  route.append(line)
  const marker = document.createElement('button')
  marker.type = 'button'
  marker.className = 'elephant-marker'
  marker.setAttribute('aria-label', 'Select elephant troop')
  marker.title = 'Select elephant troop'
  marker.innerHTML = icon('elephant')
  marker.hidden = true
  marker.onclick = () => activate()
  root.append(route, marker)
  container.append(root)
  let hit = null, routeTail = '', drawnPath = '', first, destination, routeView
  function update(state, project, showMarker, enabled, modelRadius, view) {
    const point = project(state.point)
    const interact = enabled && point.visible
    const hidden = !interact || !showMarker
    if (marker.hidden !== hidden) marker.hidden = hidden
    if (!marker.hidden) {
      const transform = 'translate(' + Math.round(point.x) + 'px, ' + Math.round(point.y) + 'px)'
      const pressed = String(state.selected)
      if (marker.style.transform !== transform) marker.style.transform = transform
      if (marker.getAttribute('aria-pressed') !== pressed) marker.setAttribute('aria-pressed', pressed)
    }
    hit = interact ? { ...point, radius: showMarker ? 15 : modelRadius, marker: showMarker } : null
    let path = ''
    if (enabled && state.selected && state.route.length) {
      const coordinate = p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)
      if (routeView !== view || first !== state.route[0] || destination !== state.destination) {
        first = state.route[0]
        destination = state.destination
        routeView = view
        routeTail = state.route.map(cell => 'L' + coordinate(project(centerOf(cell)))).join('')
      }
      path = 'M' + coordinate(point) + routeTail
    }
    if (drawnPath !== path) {
      line.setAttribute('d', path)
      drawnPath = path
    }
    return point
  }
  function markerBounds() {
    if(!hit?.marker)return null
    return {left:hit.x-16,right:hit.x+16,top:hit.y-16,bottom:hit.y+16}
  }
  return {
    root, update, markerBounds,
    hit: (x,y) => hit&&Math.hypot(x-hit.x,y-hit.y+(hit.marker?0:hit.radius*.45))<hit.radius
      ? hit.marker?'marker':'model' : null,
    destroy: () => root.remove(),
  }
}

export function createCanvasElephants(overlay) {
  const canvas = document.createElement('canvas')
  canvas.className = 'elephant-sprites'
  canvas.width = 260
  canvas.height = 186
  canvas.setAttribute('aria-hidden', 'true')
  canvas.hidden = true
  overlay.append(canvas)
  const ctx = canvas.getContext('2d')
  function oval(x, y, w, h, fill, turn = 0) {
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, turn, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
  }
  function stroke(fill, width, points) {
    ctx.strokeStyle = fill
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(...points[0])
    for (const point of points.slice(1)) ctx.lineTo(...point)
    ctx.stroke()
  }
  function draw(x, y, scale, facing, state, pose) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(facing * scale, scale)
    if (state.wet > .45) {
      for (const offset of [-13, 2, 14])
        oval(offset, -offset * .1, 15, 2.3, '#d3efed90', -.08)
    } else oval(1, -2, 16, 4, '#151c2580')
    ctx.translate(0, pose.lift * -3.5)
    if (state.wet > .42) {
      ctx.beginPath()
      ctx.rect(-50, -65, 100, 56 - state.wet * 5 + pose.lift * 3.5)
      ctx.clip()
    }
    for (const [i, at] of [12, -12, 9, -9].entries()) {
      const knee = pose.legs[i] * 7
      stroke(i < 2 ? '#444951' : '#656974', i < 2 ? 5 : 6,
        [[at, -18], [at + knee * .5, -8], [at + knee, -2 - Math.max(0, knee * .5)]])
    }
    stroke('#5c616a', 2.3, [[-16, -21], [-21, -16], [-22 + pose.tail * 5, -9]])
    oval(-2, -20, 18, 10.5, '#626672', -.08)
    oval(-3, -23, 15, 7, '#787b82', -.1)
    oval(8, -24.5, 8, 8, '#656974', -.12)
    oval(15, -24, 7.6, 8.4, '#787a81', .21)
    oval(9, -23, 5.5, 7.8, '#585d6a', .34 + pose.ear)
    oval(10, -23.5, 3.8, 5.8, '#99808a', .35 + pose.ear)
    const trunkLift = pose.trunk * 19
    stroke('#757681', 4.6, [[20,-22],[22,-15],[24,-8-trunkLift],[27,-12-trunkLift]])
    stroke('#e6d7ad', 2.3, [[19,-20],[24,-18],[27,-21]])
    oval(17, -25.4, 1, .85, '#211d25')
    ctx.fillStyle = indigo
    ctx.fillRect(-13, -28, 19, 13)
    ctx.fillStyle = brass
    ctx.fillRect(-13, -17, 19, 2)
    ctx.fillRect(-12, -28, 1.5, 12)
    ctx.fillRect(3, -28, 1.5, 12)
    ctx.fillStyle = '#815331'
    ctx.fillRect(-8, -34, 12, 7)
    ctx.fillStyle = brass
    ctx.fillRect(-8,-35,12,1.5)
    oval(-2, -37, 2.2, 4.3, '#be914f')
    oval(-.7, -42.2, 1.8, 2.2, '#8e6145')
    oval(-1, -44, 2.3, 1, '#ead7ad')
    ctx.restore()
  }
  return (point, size, state, time, reduced) => {
    const hidden = !point.visible
    if (canvas.hidden !== hidden) canvas.hidden = hidden
    if (canvas.hidden) return
    const footprint = 58
    const zoom = Math.max(.46,size*.88/104)
    const transform = 'translate(' + Math.round(point.x - 65*zoom) + 'px, ' + Math.round(point.y - 59*zoom) + 'px) scale(' + zoom.toFixed(4) + ')'
    if (canvas.style.transform !== transform) canvas.style.transform = transform
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, 130, 93)
    const facing = Math.sin(state.heading) >= 0 ? 1 : -1
    const scale = footprint / 44
    if (state.selected) oval(65, 59, footprint * .82, footprint * .26, '#ffe49a53')
    draw(65 - footprint * .22, 58 - footprint * .13, scale * .86, facing, state, elephantPose(time, state, 1, reduced))
    draw(65 + footprint * .18, 59 + footprint * .10, scale, facing, state, elephantPose(time, state, 0, reduced))
  }
}
