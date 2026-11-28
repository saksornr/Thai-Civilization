import * as THREE from './vendor/three.module.min.js'

const DEG = Math.PI / 180
const LON = 96.5926
const FOV = 38
const HOME_DISTANCE = 154
const HOME_PITCH = 35
const HOME = [100.5167, 13.75]
const COUNTRY = [101.45, 13.05]
const clamp = THREE.MathUtils.clamp
const world = (lon, lat) => [(lon - 100) * LON, (15 - lat) * 100]
const geographic = (p) => [100 + p.x / LON, 15 - p.z / 100]
const halfway = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export function createWorldCamera(canvas, { pick, groundHeight, onTap, onHover, invalidate, reduced }) {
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
    fitting = false,
    dragged = false
  const lowMotion = () => (typeof reduced === 'boolean' ? reduced : !!reduced?.matches)

  function surface(lon, lat) {
    const [x, z] = world(lon, lat)
    return new THREE.Vector3(x, groundHeight(x, z), z)
  }
  focus.copy(surface(...HOME))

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
    if (!flight) return false
    const move = flight
    const t = lowMotion() ? 1 : clamp((time - move.start) / move.duration, 0, 1)
    const ease = 1 - (1 - t) ** 3
    focus.lerpVectors(move.from.focus, move.to.focus, ease)
    distance = Math.exp(
      THREE.MathUtils.lerp(Math.log(move.from.distance), Math.log(move.to.distance), ease),
    )
    yaw = THREE.MathUtils.lerp(move.from.yaw, move.to.yaw, ease)
    pitch = THREE.MathUtils.lerp(move.from.pitch, move.to.pitch, ease)
    updateMatrix()
    if (move.anchor) anchorTo(move.anchor, move.x, move.y)
    if (t === 1) flight = null
    return !!flight
  }

  function transition(to, duration, anchor, x, y) {
    flight = {
      from: pose(),
      to,
      start: performance.now(),
      duration: Math.max(1, duration),
      anchor,
      x,
      y,
    }
    if (!duration || lowMotion()) step(Infinity)
    invalidate()
  }

  function countryDistance() {
    // Enclose all Thai extrema in a 76-degree overview, with room for coastal islands.
    const horizontalFov = Math.tan((FOV * DEG) / 2) * camera.aspect
    return Math.max(2570, 475 / horizontalFov + 235)
  }
  function limitDistance(value) {
    return clamp(value, 24, countryDistance() * 1.25)
  }

  function surveyPitch(range) {
    const level = clamp(Math.log(range / 220) / Math.log(2050 / 220), 0, 1)
    return HOME_PITCH + (76 - HOME_PITCH) * level * level * (3 - 2 * level)
  }

  function reset() {
    fitting = false
    transition({ focus: surface(...HOME), distance: HOME_DISTANCE, yaw: 0, pitch: HOME_PITCH }, 330)
  }

  function fitCountry(animate = true) {
    fitting = true
    transition(
      { focus: surface(...COUNTRY), distance: countryDistance(), yaw: 0, pitch: 76 },
      animate ? 350 : 0,
    )
  }

  function setSize(w, h) {
    if (w <= 0 || h <= 0) return
    width = w
    height = h
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    if (fitting) fitCountry(false)
    else updateMatrix()
  }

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
    fitting = saved.fitting === true
    transition(
      {
        focus: new THREE.Vector3().fromArray(saved.focus),
        distance: fitting ? countryDistance() : limitDistance(saved.distance),
        pitch: clamp(saved.pitch, 26, 78),
        yaw: clamp(saved.yaw, -72, 72),
      },
      650,
    )
  }

  function visit(lon, lat, targetDistance = 75, targetHeight = 3) {
    if (![lon, lat, targetDistance, targetHeight].every(Number.isFinite)) return
    fitting = false
    const lookAt = surface(lon, lat)
    lookAt.y += targetHeight
    const viewYaw = 12 * Math.sin((lon * 2.8 + lat) * DEG * 17)
    transition({ focus: lookAt, distance: limitDistance(targetDistance), pitch: 35, yaw: viewYaw }, 760)
  }

  function zoomBy(factor, x = width / 2, y = height / 2) {
    if (!Number.isFinite(factor) || factor <= 0) return
    fitting = false
    const anchor = anchorAt(x, y)
    const to = pose()
    to.distance = limitDistance((flight?.anchor ? flight.to.distance : distance) / factor)
    to.pitch = clamp(pitch + surveyPitch(to.distance) - surveyPitch(distance), 26, 78)
    transition(to, 145, anchor, x, y)
  }

  function orbit(turn, tilt = 0) {
    fitting = false
    const to = pose()
    to.yaw = clamp(yaw + turn, -72, 72)
    to.pitch = clamp(pitch + tilt, 26, 78)
    transition(to, 170)
  }

  function north() {
    fitting = false
    transition({ ...pose(), yaw: 0, pitch: HOME_PITCH }, 220)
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
    flight = null
    const right = e.button === 2 || (e.pointerType === 'mouse' && e.shiftKey)
    dragged = pointers.size > 0 || right
    pointers.set(e.pointerId, local(e))
    canvas.setPointerCapture(e.pointerId)
    canvas.focus({ preventScroll: true })
    canvas.style.cursor = 'grabbing'
    onHover?.(null)
    beginGesture(right)
  }

  function pointerMove(e) {
    const p = local(e)
    if (!pointers.has(e.pointerId)) {
      if (!pointers.size && e.pointerType !== 'touch') onHover?.(p.x, p.y)
      return
    }
    pointers.set(e.pointerId, p)
    if (!gesture) return
    const [a, b] = pointers.values()
    if (apart(p, gesture.p) > (e.pointerType === 'touch' ? 7 : 4)) dragged = true
    if (!dragged) return
    fitting = false
    if (gesture.right) {
      yaw = clamp(gesture.yaw - (p.x - gesture.p.x) * 0.25, -72, 72)
      pitch = clamp(gesture.pitch + (p.y - gesture.p.y) * 0.16, 26, 78)
      updateMatrix()
    } else {
      const at = b ? halfway(a, b) : a
      if (b && gesture.span > 1) {
        distance = limitDistance((gesture.distance * gesture.span) / Math.max(1, apart(a, b)))
        pitch = clamp(gesture.pitch + surveyPitch(distance) - surveyPitch(gesture.distance), 26, 78)
        updateMatrix()
      }
      anchorTo(gesture.anchor, at.x, at.y)
    }
    invalidate()
  }

  function release(e, cancelled) {
    if (!pointers.has(e.pointerId)) return
    const p = local(e)
    const tap =
      !cancelled &&
      !dragged &&
      pointers.size === 1 &&
      apart(p, gesture.p) <= (e.pointerType === 'touch' ? 7 : 4)
    pointers.delete(e.pointerId)
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    beginGesture()
    canvas.style.cursor = pointers.size ? 'grabbing' : 'grab'
    if (!tap) return
    const time = performance.now()
    // The second press of a double click zooms; it must never count as a second expedition guess.
    if (
      lastTap &&
      time - lastTap.time < 400 &&
      apart(lastTap, p) < 12 &&
      lastTap.kind === e.pointerType
    )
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
    if (!pointers.size) onHover?.(null)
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
      if (!e.repeat) onTap(cx, cy)
    } else return
    e.preventDefault()
  })
  function destroy() {
    controller.abort()
    for (const id of pointers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    pointers.clear()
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
