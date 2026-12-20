import * as THREE from './vendor/three.module.min.js'
import { countryBoundary, fitShape, fitViewport, observeFitHud } from './country-fit.js'
import { approachZoom } from './zoom-motion.js'

const DEG = Math.PI / 180
const LON = 96.5926
const FOV = 38
const HOME_DISTANCE = 154
const HOME_PITCH = 35
const COUNTRY_PITCH = 79
const clamp = THREE.MathUtils.clamp
const world = (lon, lat) => [(lon - 100) * LON, (15 - lat) * 100]
const geographic = (p) => [100 + p.x / LON, 15 - p.z / 100]
const halfway = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export function createWorldCamera(
  canvas,
  { geo, pick, groundHeight, onTap, onHover, invalidate, reduced },
) {
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.6, 16000)
  const caster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const sample = new THREE.Vector3()
  const focus = new THREE.Vector3()
  const pointers = new Map()
  const controller = new AbortController()
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  let width = 1,
    height = 1,
    distance = HOME_DISTANCE,
    pitch = HOME_PITCH,
    yaw = 0
  let flight,
    gesture,
    lastTap,
    fitting = true,
    dragged = false,
    pendingDrag = false,
    hoverFrame = 0,
    hoverPoint
  const lowMotion = () => (typeof reduced === 'boolean' ? reduced : !!reduced?.matches)

  function surface(lon, lat) {
    const [x, z] = world(lon, lat)
    return new THREE.Vector3(x, groundHeight(x, z), z)
  }
  const perimeter = countryBoundary(geo).map((p) => surface(...p))
  const bounds = new THREE.Box3().setFromPoints(perimeter)
  const countryMid = bounds.getCenter(new THREE.Vector3())
  focus.copy(countryMid)
  let nationalPose,
    frameSignature = ''

  function updateMatrix() {
    const h = distance * Math.cos(pitch * DEG)
    camera.position.set(
      focus.x + h * Math.sin(yaw * DEG),
      focus.y + distance * Math.sin(pitch * DEG),
      focus.z + h * Math.cos(yaw * DEG),
    )
    camera.lookAt(focus)
    camera.updateMatrixWorld()
  }
  updateMatrix()

  function ray(x, y) {
    ndc.set((2 * x) / width - 1, 1 - (2 * y) / height)
    caster.setFromCamera(ndc, camera)
    return caster
  }

  function project(x, y, z) {
    sample.set(x, y, z).project(camera)
    return {
      x: ((1 + sample.x) * width) / 2,
      y: ((1 - sample.y) * height) / 2,
      visible: Math.abs(sample.x) <= 1 && Math.abs(sample.y) <= 1 && Math.abs(sample.z) <= 1,
    }
  }

  function planeHit(x, y, elevation) {
    flat.constant = -elevation
    return ray(x, y).ray.intersectPlane(flat, new THREE.Vector3())
  }

  function anchorAt(x, y) {
    return pick(x, y)?.clone() ?? planeHit(x, y, focus.y) ?? focus.clone()
  }

  function anchorTo(anchor, x, y) {
    const hit = planeHit(x, y, anchor.y)
    if (!hit) return
    focus.x = clamp(focus.x + anchor.x - hit.x, -770, 1110)
    focus.z = clamp(focus.z + anchor.z - hit.z, -790, 1140)
    updateMatrix()
  }

  function pose() {
    return { focus: focus.clone(), distance, yaw, pitch }
  }

  function step(time) {
    applyDrag()
    if (!flight) return false
    const move = flight
    if (move.anchor) {
      const next = lowMotion() ? move.to.distance : approachZoom(distance, move.to.distance, time - move.zoomTime)
      pitch = clamp(pitch + surveyPitch(next) - surveyPitch(distance), 26, 81)
      distance = next
      move.zoomTime = time
      updateMatrix()
      anchorTo(move.anchor, move.x, move.y)
      if (distance === move.to.distance) flight = null
      return !!flight
    }
    const t = lowMotion() ? 1 : clamp((time - move.start) / move.duration, 0, 1)
    const ease = 1 - (1 - t) ** 3
    focus.lerpVectors(move.from.focus, move.to.focus, ease)
    distance = Math.exp(
      THREE.MathUtils.lerp(Math.log(move.from.distance), Math.log(move.to.distance), ease),
    )
    yaw = THREE.MathUtils.lerp(move.from.yaw, move.to.yaw, ease)
    pitch = THREE.MathUtils.lerp(move.from.pitch, move.to.pitch, ease)
    updateMatrix()
    if (t === 1) flight = null
    return !!flight
  }

  function transition(to, duration) {
    flight = {
      from: pose(),
      to,
      start: performance.now(),
      duration: Math.max(1, duration),
    }
    if (!duration || lowMotion()) step(Infinity)
    invalidate()
  }

  function measureCountry() {
    const viewport = fitViewport(canvas, width, height)
    const key = JSON.stringify(viewport)
    if (key === frameSignature) return false
    frameSignature = key
    const sin = Math.sin(COUNTRY_PITCH * DEG),
      cos = Math.cos(COUNTRY_PITCH * DEG)
    const focal = height / (2 * Math.tan((FOV * DEG) / 2))
    const at = countryMid.clone()
    at.y = 0
    let d = Math.max(1000, ((bounds.max.z - bounds.min.z) * focal) / height)
    // In a perspective overview the nearer peninsula appears larger than the
    // north. Reproject the measured coastline after every distance/target update.
    for (let pass = 0; pass < 5; pass++) {
      const silhouette = perimeter.map((p) => {
        const dz = p.z - at.z,
          dy = p.y - at.y
        const ratio = d / (d - dz * cos - dy * sin)
        return [(p.x - at.x) * ratio, (dz * sin - dy * cos) * ratio]
      })
      const frame = fitShape(silhouette, viewport),
        nextDistance = focal / frame.scale
      const dx = (width / 2 - frame.x) / frame.scale,
        dz = (height / 2 - frame.y) / (frame.scale * sin)
      at.x += dx
      at.z += dz
      if (Math.abs(nextDistance - d) < 0.1 && Math.abs(dx) + Math.abs(dz) < 0.1) {
        d = nextDistance
        break
      }
      d = nextDistance
    }
    nationalPose = { focus: at, distance: d, yaw: 0, pitch: COUNTRY_PITCH }
    return true
  }
  function countryDistance() {
    return nationalPose?.distance ?? 2500
  }
  function limitDistance(value) {
    return clamp(value, 24, countryDistance() * 1.25)
  }

  function surveyPitch(range) {
    const level = clamp(Math.log(range / 220) / Math.log(2050 / 220), 0, 1)
    return HOME_PITCH + (COUNTRY_PITCH - HOME_PITCH) * level * level * (3 - 2 * level)
  }

  function reset() {
    fitCountry()
  }
  function fitCountry(animate = true) {
    measureCountry()
    fitting = true
    transition(nationalPose, animate ? 350 : 0)
  }
  function setSize(w, h) {
    if (w <= 0 || h <= 0) return
    width = w
    height = h
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    measureCountry()
    if (fitting) transition(nationalPose, 0)
    else updateMatrix()
  }
  const hudObserver = observeFitHud(canvas, () => {
    if (fitting && width > 1 && measureCountry()) transition(nationalPose, 0)
  })
  function flyTo(lon, lat, focused = false) {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    fitting = false
    const to = pose()
    to.focus = surface(lon, lat)
    if (focused) {
      to.distance = Math.min(distance, HOME_DISTANCE)
      to.pitch = HOME_PITCH
    }
    transition(to, focused ? 0 : 320)
  }

  function capture() {
    return { focus: focus.toArray(), distance, pitch, yaw, fitting }
  }

  function restore(saved) {
    if (
      !Array.isArray(saved?.focus) ||
      saved.focus.length !== 3 ||
      ![...saved.focus, saved.distance, saved.pitch, saved.yaw].every(Number.isFinite)
    )
      return
    if (saved.fitting) {
      fitCountry()
      return
    }
    fitting = false
    transition(
      {
        focus: new THREE.Vector3().fromArray(saved.focus),
        distance: limitDistance(saved.distance),
        pitch: clamp(saved.pitch, 26, 81),
        yaw: clamp(saved.yaw, -72, 72),
      },
      650,
    )
  }

  function visit(lon, lat, targetDistance = 75, targetHeight = 3, view = {}) {
    if (![lon, lat, targetDistance, targetHeight].every(Number.isFinite)) return
    fitting = false
    const lookAt = surface(lon, lat)
    lookAt.y += targetHeight
    const yaw = view.yaw ?? 12 * Math.sin((lon * 2.8 + lat) * DEG * 17)
    const pitch=view.pitch??35, distance=view.frame?.zoom?Math.max(14,targetDistance/view.frame.zoom):limitDistance(targetDistance)
    if(view.frame){
      // Offset the focus along the ground plane. Projecting it through the
      // pitched camera places the venue at the requested screen coordinate.
      const {dx,dy}=view.frame
      const focal=height/(2*Math.tan(FOV*DEG/2))
      const depth=dy*distance/(focal*Math.sin(pitch*DEG)+dy*Math.cos(pitch*DEG))
      const side=dx*(distance-depth*Math.cos(pitch*DEG))/focal
      lookAt.x-=side*Math.cos(yaw*DEG)+depth*Math.sin(yaw*DEG)
      lookAt.z-=depth*Math.cos(yaw*DEG)-side*Math.sin(yaw*DEG)
    }
    transition({ focus: lookAt,distance,pitch,yaw },view.frame?.drag?0:view.frame?520:760)
  }

  function zoomBy(factor, x = width / 2, y = height / 2) {
    if (!Number.isFinite(factor) || factor <= 0) return
    const previous = flight?.anchor ? flight : null
    const target = limitDistance((previous?.to.distance ?? distance) / factor)
    if (target === (previous?.to.distance ?? distance)) return
    clearHover()
    fitting = false
    const anchor = previous?.x === x && previous.y === y ? previous.anchor : anchorAt(x, y)
    flight = { to: { distance: target }, x, y, anchor, zoomTime: previous?.zoomTime ?? performance.now() }
    if (lowMotion()) step(Infinity)
    invalidate()
  }

  function orbit(turn, tilt = 0) {
    fitting = false
    const to = pose()
    to.yaw = clamp(yaw + turn, -72, 72)
    to.pitch = clamp(pitch + tilt, 26, 81)
    transition(to, 170)
  }

  function north() {
    fitting = false
    transition({ ...pose(), yaw: 0, pitch: surveyPitch(distance) }, 220)
  }

  function getState() {
    // The four view rays define a trapezoid on the target plane, including during orbit.
    const footprint = [
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ].map(([x, y]) => geographic(planeHit(x, y, focus.y) ?? focus))
    const xs = footprint.map((p) => p[0]),
      ys = footprint.map((p) => p[1])
    return {
      zoom: HOME_DISTANCE / distance,
      displayZoom: countryDistance() / distance,
      fittingCountry: fitting,
      center: geographic(focus),
      distance,
      pitch,
      yaw,
      footprint,
      bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    }
  }

  const listen = (type, fn, extra) =>
    canvas.addEventListener(type, fn, { ...extra, signal: controller.signal })
  const local = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  function beginGesture(right = false) {
    const [a, b] = pointers.values()
    if (!a) {
      gesture = null
      return
    }
    const p = b ? halfway(a, b) : a
    gesture = { p, anchor: anchorAt(p.x, p.y), span: b ? apart(a, b) : 0, distance, yaw, pitch, right }
  }

  function pointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return
    applyDrag()
    flight = null
    const right = e.button === 2 || (e.pointerType === 'mouse' && e.shiftKey)
    dragged = pointers.size > 0 || right
    pointers.set(e.pointerId, local(e))
    canvas.setPointerCapture(e.pointerId)
    canvas.focus({ preventScroll: true })
    canvas.style.cursor = 'grabbing'
    clearHover(true)
    beginGesture(right)
  }

  function pointerMove(e) {
    const p = local(e)
    if (!pointers.has(e.pointerId)) {
      if (!pointers.size && e.pointerType !== 'touch') {
        hoverPoint = p
        if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
          hoverFrame = 0
          onHover?.(hoverPoint.x, hoverPoint.y)
        })
      }
      return
    }
    if (!gesture) return
    pointers.set(e.pointerId, p)
    if (!dragged && apart(p, gesture.p) > (e.pointerType === 'touch' ? 7 : 4)) {
      dragged = true
      clearHover()
    }
    if (!dragged) return
    pendingDrag = true
    invalidate()
  }

  function clearHover(keepPriority = false) {
    cancelAnimationFrame(hoverFrame)
    hoverFrame = 0
    onHover?.(null, null, keepPriority)
  }

  function applyDrag() {
    if (!pendingDrag) return
    pendingDrag = false
    const [a, b] = pointers.values()
    fitting = false
    if (gesture.right) {
      yaw = clamp(gesture.yaw - (a.x - gesture.p.x) * 0.25, -72, 72)
      pitch = clamp(gesture.pitch + (a.y - gesture.p.y) * 0.16, 26, 81)
      updateMatrix()
    } else {
      const at = b ? halfway(a, b) : a
      if (b && gesture.span > 1) {
        distance = limitDistance((gesture.distance * gesture.span) / Math.max(1, apart(a, b)))
        pitch = clamp(gesture.pitch + surveyPitch(distance) - surveyPitch(gesture.distance), 26, 81)
        updateMatrix()
      }
      anchorTo(gesture.anchor, at.x, at.y)
    }
  }

  function release(e, cancelled) {
    if (!pointers.has(e.pointerId)) return
    const p = local(e)
    const withinTap = apart(p, gesture.p) <= (e.pointerType === 'touch' ? 7 : 4)
    if (!cancelled && (dragged || !withinTap)) {
      dragged = true
      pointers.set(e.pointerId, p)
      pendingDrag = true
    }
    applyDrag()
    if (dragged) invalidate()
    const tap =
      !cancelled &&
      !dragged &&
      pointers.size === 1 &&
      withinTap
    pointers.delete(e.pointerId)
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    beginGesture()
    canvas.style.cursor = pointers.size ? 'grabbing' : 'grab'
    if (!tap) return
    const time = performance.now()
    // The second press of a double click zooms; it must never count as a second expedition guess.
    if (lastTap && time - lastTap.time < 400 && apart(lastTap, p) < 12 && lastTap.kind === e.pointerType)
      return
    lastTap = { ...p, time, kind: e.pointerType }
    onTap(p.x, p.y)
  }

  listen('pointerdown', pointerDown)
  listen('pointermove', pointerMove)
  listen('pointerup', (e) => release(e, false))
  listen('pointercancel', (e) => release(e, true))
  listen('lostpointercapture', (e) => release(e, true))
  listen('pointerleave', () => {
    if (!pointers.size) clearHover()
  })
  listen('contextmenu', (e) => e.preventDefault())
  listen(
    'wheel',
    (e) => {
      e.preventDefault()
      const p = local(e)
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1)
      zoomBy(Math.exp(-clamp(pixels, -250, 250) * 0.0024), p.x, p.y)
    },
    { passive: false },
  )
  listen('dblclick', (e) => {
    if (e.sourceCapabilities?.firesTouchEvents) return
    e.preventDefault()
    const p = local(e)
    zoomBy(1.45, p.x, p.y)
  })
  listen('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const k = e.key.toLowerCase()
    const cx = width / 2,
      cy = height / 2
    const offset = e.shiftKey ? 140 : 54
    const pan = {
      arrowleft: [offset, 0],
      arrowright: [-offset, 0],
      arrowup: [0, offset],
      arrowdown: [0, -offset],
    }[k]
    if (pan) {
      fitting = false
      flight = null
      anchorTo(anchorAt(cx, cy), cx + pan[0], cy + pan[1])
      invalidate()
    } else if (k === '+' || k === '=') zoomBy(1.28)
    else if (k === '-') zoomBy(1 / 1.28)
    else if (k === 'home') reset()
    else if (k === 'end') fitCountry()
    else if (k === 'q' || k === 'e') orbit(k === 'q' ? -15 : 15)
    else if (k === 'r') north()
    else if (k === 'enter') {
      if (!e.repeat) onTap(cx, cy, true)
    } else return
    e.preventDefault()
  })
  function destroy() {
    hudObserver.disconnect()
    controller.abort()
    for (const id of pointers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    pointers.clear()
    cancelAnimationFrame(hoverFrame)
    flight = null
  }
  return {
    camera,
    setSize,
    step,
    getState,
    reset,
    fitCountry,
    flyTo,
    zoomBy,
    orbit,
    north,
    capture,
    restore,
    visit,
    project,
    ray,
    destroy,
  }
}
