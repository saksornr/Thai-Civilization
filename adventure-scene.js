import * as THREE from './vendor/three.module.min.js'
import { centerOf } from './elephant-grid.js'
import { createWorldTerrain } from './world-terrain.js'

const width = 1080, height = 1920
const pitch = 65 * Math.PI / 180

function position(cell) {
  const [lon, lat] = centerOf(cell)
  return [(lon - 100) * 96.5926, (15 - lat) * 100]
}

// Sample between hex centers so the projected line follows hills and river valleys.
function groundTrail(points, elevation) {
  const surface = ([x, z]) => new THREE.Vector3(x, elevation(x, z) + .8, z)
  const line = [surface(points[0])]
  for (let i = 1; i < points.length; i++) {
    const [fromX, fromZ] = points[i - 1], [toX, toZ] = points[i]
    const samples = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / 4)
    for (let j = 1; j <= samples; j++) {
      const t = j / samples
      line.push(surface([fromX + (toX - fromX) * t, fromZ + (toZ - fromZ) * t]))
    }
  }
  return line
}

function frameCamera(geometry) {
  const focus = new THREE.Box3().setFromPoints(geometry).getCenter(new THREE.Vector3())
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000)
  camera.position.set(focus.x, focus.y + 1500 * Math.sin(pitch), focus.z + 1500 * Math.cos(pitch))
  camera.lookAt(focus)
  camera.updateMatrixWorld(true)
  const viewBounds = new THREE.Box3().setFromPoints(geometry.map(point =>
    point.clone().applyMatrix4(camera.matrixWorldInverse)))
  const center = viewBounds.getCenter(new THREE.Vector3())
  const bounds = viewBounds.getSize(new THREE.Vector3())
  const scale = Math.max(bounds.x / 816, bounds.y / 550, 0.13)
  // Put the route center below the title and sticker, above the landmark key.
  camera.left = center.x - width * scale / 2
  camera.right = center.x + width * scale / 2
  camera.top = center.y + 1155 * scale
  camera.bottom = camera.top - height * scale
  camera.updateProjectionMatrix()
  return camera
}

export async function renderWalkScene({ geo, rivers }, result) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha:false, antialias:false, powerPreference:'low-power' })
  if (!context) return null

  let terrain, renderer, timeout
  try {
    terrain = createWorldTerrain({ geo, rivers })
    const ready = await Promise.race([
      terrain.ready.then(() => true),
      new Promise(resolve => { timeout = setTimeout(() => resolve(false), 3500) }),
    ])
    if (!ready || context.isContextLost()) return null
    const points = result.walk.map(position)
    const center = [0, 1].map(axis => {
      const values = result.walk.map(cell => centerOf(cell)[axis])
      return (Math.min(...values) + Math.max(...values)) / 2
    })
    terrain.setLayer('grid', true)
    terrain.setLayer('borders', false)
    terrain.update({ center, reduced:true })

    const line = groundTrail(points, terrain.height)
    const pins = result.landmarks.map(({ cell }) => groundTrail([position(cell)], terrain.height)[0])
    const finish = groundTrail([position(result.finish)], terrain.height)[0]
    const camera = frameCamera([...line, ...pins, finish])
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#9abfc1')
    scene.add(new THREE.HemisphereLight(0xfff4d8, 0x819787, 1.63))
    const sun = new THREE.DirectionalLight(0xffe4ba, 2.15)
    sun.position.set(-180, 265, -150)
    scene.add(sun, terrain.group)

    renderer = new THREE.WebGLRenderer({ canvas, context })
    renderer.setSize(width, height, false)
    renderer.render(scene, camera)
    if (context.isContextLost()) return null

    // Copy synchronously while the WebGL framebuffer is still valid.
    const image = Object.assign(document.createElement('canvas'), { width, height })
    image.getContext('2d').drawImage(canvas, 0, 0)
    const project = point => {
      const { x, y } = point.clone().project(camera)
      return [width * (1 + x) / 2, height * (1 - y) / 2]
    }
    return { image, line:line.map(project), pins:pins.map(project), finish:project(finish) }
  } finally {
    clearTimeout(timeout)
    terrain?.dispose()
    renderer?.dispose()
    if (!context.isContextLost()) context.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
