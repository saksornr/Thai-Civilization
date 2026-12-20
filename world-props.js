// Instanced, fully volumetric Thai settlements and vegetation. Positions are
// anchored in geographic world space; the camera can pass around every feature.
import * as THREE from './vendor/three.module.min.js'
import { modelGeometry, distantGeometry, cultureTempleTypes } from './thai-models.js'
import { heritageCity } from './heritage-cities.js'
import { cultureAnchor } from './culture-scenes.js'

const LON = 96.5926
const geoWorld = ([lon, lat]) => [(lon - 100) * LON, (15 - lat) * 100]
const regionalCapital = new Set([
  '10',
  '14',
  '30',
  '40',
  '50',
  '57',
  '58',
  '64',
  '65',
  '71',
  '80',
  '82',
  '83',
  '90',
])
const northRoute = new Set(['50', '51', '52', '54', '57', '58', '64', '65'])
const nearBangkok = (x, z) => x > -56 && x < 155 && z > 2 && z < 219
const nearNorth = (x, z) => x > -243 && x < -7 && z > -516 && z < -345
const andamanBay = (x, z) => x > -174 && x < -61 && z > 609 && z < 733
const focusArea = (x, z) => nearBangkok(x, z) || nearNorth(x, z)
const localFields = [12, 11, 13]
const vector = new THREE.Object3D()

function seed(a, b, c = 0) {
  let n = Math.imul(a + 1709, 374761393) + Math.imul(b + 9187, 668265263) + Math.imul(c, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export const landmarkSites = [
  { id: 'wat-arun', coordinates: [100.48892, 13.74369], yaw: -0.12, scale: 1, bankOffset: -1.4 },
  { id: 'wat-chaiwatthanaram', coordinates: [100.54194, 14.34306], yaw: 0.15, scale: 1, bankOffset: 0 },
]
const forestCover = (c) => (c >= 1 && c <= 6) || c === 14
const architecture = new Set([
  'wat-arun',
  'wat-chaiwatthanaram',
  'wat',
  'lanna',
  'village',
  'coast',
  'market',
  'farmstead',
  'pier',
])
const wooded = new Set(['grove', 'teak', 'orchard', 'palm', 'karst'])
const isLandmark = k => k === 'wat-arun' || k === 'wat-chaiwatthanaram' || cultureTempleTypes.has(k)
const isCity = type => type.startsWith('street-') || type.startsWith('precinct-')

function contactTexture() {
  const n = 48,
    data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot((2 * (x + 0.5)) / n - 1, (2 * (y + 0.5)) / n - 1),
        i = (y * n + x) * 4
      data[i] = 38
      data[i + 1] = 44
      data[i + 2] = 22
      data[i + 3] = Math.round(112 * Math.max(0, 1 - r * r) ** 1.8)
    }
  const t = new THREE.DataTexture(data, n, n)
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearFilter
  t.colorSpace = THREE.SRGBColorSpace
  t.needsUpdate = true
  return t
}

// Original repeatable ceramic floral relief and lime-mortar brick bonds.
// A tiny mipmapped swatch supplies close detail without more triangles.
function masonryMaterial(ivory) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = ivory ? '#f2ead6' : '#e0c7aa'
  ctx.fillRect(0, 0, 128, 128)
  if (ivory) {
    for (let y = -1; y < 5; y++)
      for (let x = -1; x < 5; x++) {
        const px = x * 32 + (y % 2) * 16,
          py = y * 32
        ctx.strokeStyle = '#d0c7ae'
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.moveTo(px - 16, py)
        ctx.lineTo(px, py - 15)
        ctx.lineTo(px + 16, py)
        ctx.lineTo(px, py + 15)
        ctx.closePath()
        ctx.stroke()
        const glaze = (x + y) % 3 === 0 ? '#63968b' : (x + y) % 2 === 0 ? '#c89f80' : '#aab49d'
        for (let k = 0; k < 4; k++) {
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate((k * Math.PI) / 2)
          ctx.fillStyle = glaze
          ctx.beginPath()
          ctx.ellipse(0, -5, 2.65, 4.25, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
        ctx.fillStyle = '#bc985f'
        ctx.fillRect(px - 1.7, py - 1.7, 3.4, 3.4)
      }
  } else {
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 4; x++) {
        const v = seed(x, y, 91),
          px = x * 36 + (y % 2) * 18,
          py = y * 16
        ctx.fillStyle =
          'rgb(' +
          Math.floor(226 + v * 26) +
          ' ' +
          Math.floor(207 + v * 30) +
          ' ' +
          Math.floor(186 + v * 36) +
          ')'
        ctx.fillRect(px + 1, py + 1, 34.8, 13.6)
        ctx.fillStyle = 'rgba(102,82,68,.12)'
        ctx.fillRect(px + 2, py + 13, 31, 1)
      }
  }
  for (let j = 0; j < 850; j++) {
    ctx.fillStyle = seed(j, 7) > 0.43 ? 'rgba(105,99,76,.15)' : 'rgba(255,252,231,.22)'
    ctx.fillRect(seed(j, 1) * 128, seed(j, 2) * 128, 1 + seed(j, 3) * 1.5, 0.8 + seed(j, 4))
  }
  const map = new THREE.CanvasTexture(canvas)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float masonry; varying float vMasonry;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMasonry=masonry;')
    shader.fragmentShader =
      'varying float vMasonry;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.rgb*=mix(vec3(1.0),texture2D(map,vMapUv).rgb,vMasonry);',
      )
  }
  return mat
}

function waterways(rivers) {
  const lines = [],
    bins = new Map()
  for (const river of rivers || []) {
    const name = river.name || ''
    if (!/Chao Phraya|^Ping$|^Nan$|^Mekong|^Mae Klong|^Pa Sak|^Mun$|^Chi$|^Kok$/i.test(name)) continue
    const pts = river.points.map(geoWorld)
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz)
      if (!length) continue
      const s = { a, b, dx, dz, length, yaw: Math.atan2(dx, dz), name }
      lines.push(s)
      const x0 = Math.floor((Math.min(a[0], b[0]) - 20) / 40),
        x1 = Math.floor((Math.max(a[0], b[0]) + 20) / 40)
      const z0 = Math.floor((Math.min(a[1], b[1]) - 20) / 40),
        z1 = Math.floor((Math.max(a[1], b[1]) + 20) / 40)
      for (let j = z0; j <= z1; j++)
        for (let k = x0; k <= x1; k++) {
          const id = k + ',' + j
          if (!bins.has(id)) bins.set(id, [])
          bins.get(id).push(s)
        }
    }
  }
  return {
    lines,
    nearest(x, z) {
      const list = bins.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)) || []
      let best = Infinity,
        answer
      for (const s of list) {
        const f = Math.max(
          0,
          Math.min(1, ((x - s.a[0]) * s.dx + (z - s.a[1]) * s.dz) / (s.length * s.length)),
        )
        const px = s.a[0] + f * s.dx,
          pz = s.a[1] + f * s.dz,
          d = Math.hypot(x - px, z - pz)
        if (d < best) {
          best = d
          answer = { x: px, z: pz, d, yaw: s.yaw, name: s.name }
        }
      }
      return answer
    },
  }
}

export function createWorldProps({ terrain, provinceData, rivers = [], places = [] }) {
  const group = new THREE.Group()
  group.name = 'Thai settlements and working landscapes'
  const lit = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
  })
  const materials = new Map([
    ['wat-arun', masonryMaterial(true)],
    ['wat-chaiwatthanaram', masonryMaterial(false)],
  ])
  const texture = contactTexture()
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  const shadowQuad = new THREE.PlaneGeometry(1, 1)
  shadowQuad.rotateX(-Math.PI / 2)
  const shapes = new Map(),
    batches = new Map(),
    objects = [],
    landmarks = new Map(),
    settlementRoofs = new Map(),
    painted = new Set()
  const waters = waterways(rivers),
    towns = provinceData.map((p) => ({ ...p, pos: geoWorld(p.capital ?? p.center) }))
  const regions = new Map(towns.map((t) => [String(t.id), t.region]))
  const catalog = new Map(),
    frustum = new THREE.Frustum(),
    projection = new THREE.Matrix4(),
    sphere = new THREE.Sphere(),
    tint = new THREE.Color()
  let lastCenter,
    relief = true,
    culture = true,
    expanded = false,
    stamp = '',
    shadowMesh
  const visibleBoats = []
  const cityLots = []
  const activityGround=places.filter(p=>p.activity&&p.activity!=='temple').map(p=>({
    at:cultureAnchor(p),radius:p.activity==='barges'?10:7,
  }))

  function geometry(type, tier) {
    const id = type + ':' + tier
    if (!shapes.has(id))
      shapes.set(id, tier === 2 ? distantGeometry(type) : modelGeometry(type, tier === 0))
    return shapes.get(id)
  }
  function add(
    type,
    x,
    z,
    { yaw = 0, scale = 1, y = terrain.height(x, z) + 0.075, shade = 1, phase = 0 } = {},
  ) {
    if (!catalog.has(type)) catalog.set(type, [])
    catalog.get(type).push({ x, y, z, yaw, scale, shade, phase })
  }
  function footprint(type) {
    if (isLandmark(type)) return [18, 17]
    if (isCity(type)) return type.startsWith('precinct-') ? [11, 11] : [9, 7]
    if (type === 'paddy' || type === 'longtail') return null
    if (type === 'pier') return [3, 6]
    return type === 'lanna' || type === 'wat' ? [9.5, 10] : [9, 8.5]
  }
  function matrix(x, y, z, yaw, s, sY = s, sZ = s) {
    vector.position.set(x, y, z)
    vector.rotation.set(0, yaw, 0)
    vector.scale.set(s, sY, sZ)
    vector.updateMatrix()
    return vector.matrix.clone()
  }
  function batchMesh(geo, material, count, name) {
    const mesh = new THREE.InstancedMesh(geo, material, count)
    mesh.name = name
    mesh.count = 0
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    objects.push(mesh)
    return mesh
  }
  function flush() {
    // Only in-frustum sites enter these shared GPU batches. A near temple
    // view therefore doesn't submit an entire district's distant houses.
    let shadowCount = 0
    for (const [type, list] of catalog) {
      const layers = []
      for (let i = 0; i < 3; i++) {
        const g = geometry(type, i),
          mesh = batchMesh(
            g,
            i < 2 && materials.has(type) ? materials.get(type) : lit,
            list.length,
            type + ' • ' + ['near', 'middle', 'far'][i],
          )
        mesh.receiveShadow = true
        mesh.castShadow = isLandmark(type) || (i < 2 && (architecture.has(type) || wooded.has(type) || isCity(type)))
        layers.push(mesh)
      }
      const size = footprint(type)
      for (const p of list) {
        p.matrix = matrix(p.x, p.y, p.z, p.yaw, p.scale)
        if (size) {
          p.shadow = matrix(
            p.x + 0.74 * p.scale,
            p.y + 0.04,
            p.z + 0.55 * p.scale,
            p.yaw,
            size[0] * p.scale,
            1,
            size[1] * p.scale,
          )
          shadowCount++
        }
      }
      batches.set(type, { list, layers })
    }
    shadowMesh = batchMesh(shadowQuad, shadowMaterial, shadowCount, 'Contact shadows')
    stamp = ''
  }

  function protectedGround(x, z, extra = 0) {
    for (const l of landmarks.values()) if (Math.hypot(x - l.x, z - l.z) < l.radius + extra) return true
    for(const {at,radius} of activityGround)if(Math.hypot(x-at[0],z-at[1])<radius+extra)return true
    return false
  }
  for (const l of landmarkSites) {
    const [sx, z] = geoWorld(l.coordinates),
      x = sx + l.bankOffset,
      y = terrain.height(x, z) + 0.09
    const g = geometry(l.id, 0),
      height = g.boundingBox.max.y * l.scale,
      radius = l.id === 'wat-arun' ? 11 : 10
    landmarks.set(l.id, { x, y, z, height, radius, coordinates: l.coordinates })
    add(l.id, x, z, { y, yaw: l.yaw, scale: l.scale })
  }
  for (const place of places.filter(p=>cultureTempleTypes.has(p.id))) {
    // Separate precincts whose real-world footprints collapse at atlas scale.
    const [x,z]=cultureAnchor(place), y=terrain.height(x,z)+.09
    const scale=place.id==='wat-saket'?.72:1
    const height=geometry(place.id,0).boundingBox.max.y*scale
    landmarks.set(place.id,{x,y,z,height,radius:4.8*scale,coordinates:place.coordinates})
    add(place.id,x,z,{y,scale})
  }
  // Attach labels to a roof on the actual placed model, including villages displaced
  // from the geographic capital to keep buildings on dry land.
  const roofPeaks = new Map()
  function rememberRoof(id, type, x, z, yaw, scale) {
    let peak = roofPeaks.get(type)
    if (!peak) {
      const vertices = geometry(type, 0).getAttribute('position')
      peak = new THREE.Vector3(0, -Infinity, 0)
      for (let i = 0; i < vertices.count; i++)
        if (vertices.getY(i) > peak.y) peak.fromBufferAttribute(vertices, i)
      roofPeaks.set(type, peak)
    }
    const pose = matrix(x, terrain.height(x,z)+0.075, z, yaw, scale)
    const peakPosition = peak.clone().applyMatrix4(pose)
    const bounds = geometry(type, 0).boundingBox
    const footprint = []
    for (const dx of [bounds.min.x, bounds.max.x])
      for (const dz of [bounds.min.z, bounds.max.z])
        footprint.push(new THREE.Vector3(dx, bounds.min.y, dz).applyMatrix4(pose))
    settlementRoofs.set(id, {peak: peakPosition, footprint})
  }
  function villageAt(x, z, region, rotation, s, important = false, provinceId) {
    const near = waters.nearest(x, z),
      cover = terrain.sample(x, z)
    if (!cover.land || protectedGround(x, z, 1) || (near && near.d < 3.4 * s)) return
    const chance = seed(Math.round(x), Math.round(z)),
      type =
        region === 'South'
          ? 'coast'
          : near && near.d < 11 && chance < 0.67
            ? 'market'
            : chance > 0.45
              ? 'farmstead'
              : 'village'
    add(type, x, z, { yaw: rotation, scale: s, shade: 0.83 + chance * 0.28 })
    if (provinceId && !settlementRoofs.has(provinceId)) rememberRoof(provinceId,type,x,z,rotation,s)
    if (important || chance > 0.71) {
      const foliage =
        region === 'East'
          ? 'orchard'
          : region === 'North' || region === 'Northeast'
            ? 'teak'
            : region === 'South' || chance < 0.24
              ? 'palm'
              : 'grove'
      add(foliage, x - 2.8 * s, z + 2.6 * s, { yaw: rotation + 1.5, scale: s * (0.56 + chance * 0.16) })
    }
  }
  function buildCity(p, x, z, plan) {
    const river = waters.nearest(x, z)
    const angle = river && river.d < 36 ? river.yaw : 0
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const step = p.id === '10' ? 10.8 : 9.5
    const slots = []
    const spread = p.id === '10' ? 5 : 4
    for (let row = -spread; row <= spread; row++) for (let col = -spread; col <= spread; col++) {
      const dx = col * step + (row & 1) * 1.7, dz = row * step
      const a = x + dx * cos + dz * sin
      const b = z + dz * cos - dx * sin
      slots.push({ a, b, distance: Math.hypot(dx, dz) })
    }
    slots.sort((a, b) => a.distance - b.distance)
    const dry = (a, b, margin) => {
      if (protectedGround(a, b, margin) || cityLots.some(lot => Math.hypot(a - lot.x, b - lot.z) < margin + lot.radius))
        return false
      const mid = terrain.height(a, b)
      for (const [dx, dz] of [[0,0], [-margin,0], [margin,0], [0,-margin], [0,margin]]) {
        if (!terrain.sample(a + dx, b + dz).land || Math.abs(terrain.height(a + dx, b + dz) - mid) > 2.7)
          return false
      }
      return (waters.nearest(a, b)?.d ?? Infinity) > margin + 1.2
    }
    function place(type, a, b, yaw, scale, radius, roof = false) {
      add(type, a, b, { yaw, scale, shade: 0.91 + seed(Math.round(a), Math.round(b), 18) * .17 })
      cityLots.push({ x: a, z: b, radius })
      if (roof || !settlementRoofs.has(p.id)) rememberRoof(p.id, type, a, b, yaw, scale)
    }
    if (plan.precinct) {
      const scale = p.id === '10' ? 1.35 : 1.06
      const margin = 5.4 * scale
      const palace = p.id === '10' ? { a: x + 15, b: z - 12 } : null
      const lot = [...(palace ? [palace] : []), ...slots].find(({ a, b }) => dry(a, b, margin))
      if (lot) place('precinct-' + plan.precinct, lot.a, lot.b, angle, scale, margin, true)
    }
    let waterfront = 0
    if (plan.waterfront || plan.style === 'harbor') {
      const shore = []
      for (const lot of slots) {
        const { a, b } = lot
        if (!terrain.sample(a, b).land || protectedGround(a, b, 5)) continue
        const direction = [0, Math.PI / 2, Math.PI, Math.PI * 1.5]
          .find(yaw => !terrain.sample(a + Math.sin(yaw) * 6, b + Math.cos(yaw) * 6).land)
        if (direction !== undefined) shore.push({ ...lot, direction })
      }
      for (const { a, b, direction } of shore) {
        if (waterfront >= 3) break
        if (terrain.height(a, b) > 3.2 || cityLots.some(lot => Math.hypot(a - lot.x, b - lot.z) < lot.radius + 4.4))
          continue
        place('street-harbor', a, b, direction, .9, 4.4)
        const bx = a + Math.sin(direction) * 9, bz = b + Math.cos(direction) * 9
        if (!terrain.sample(bx, bz).land)
          add('longtail', bx, bz, { y: .14, yaw: direction + .55, scale: .66, phase: waterfront * 2 })
        waterfront++
      }
    }
    let count = 0
    for (const { a, b } of slots) {
      if (count >= plan.blocks - (plan.style === 'harbor' ? waterfront : 0)) break
      const scale = p.id === '10' ? 1.06 : .92
      const margin = 3.9 * scale
      if (!dry(a, b, margin)) continue
      const yaw = angle + (count % 4 < 2 ? 0 : Math.PI)
      const style = plan.style === 'harbor' ? 'songkhla' : plan.style
      place('street-' + style, a, b, yaw, scale, margin)
      count++
    }
  }
  function sitesAndTowns(outside) {
    for (const p of towns) {
      const [x, z] = p.pos,
        local = focusArea(x, z) || northRoute.has(p.id)
      if (outside === local) continue
      const plan = heritageCity(p.id)
      if (plan) {
        buildCity(p, x, z, plan)
        // The actual Wat Arun remains the province plaque's recognizable anchor.
        if (p.id === '10') {
          const model = landmarks.get('wat-arun')
          const site = landmarkSites[0]
          rememberRoof(p.id, site.id, model.x, model.z, site.yaw, site.scale)
        }
        continue
      }
      const n = Number(p.id),
        yaw = (seed(n, 8) - 0.5) * 1.3,
        near = waters.nearest(x, z)
      const amount = p.id === '10' ? 5 : regionalCapital.has(p.id) ? 3 : 1
      const boundary = p.id === '10' || p.id === '14' ? 13 : 6
      for (let i = 0; i < amount; i++) {
        const a = (TAU * i) / amount + yaw + (seed(n, i, 3) - 0.5) * 0.62,
          r = boundary + seed(n, i, 5) * 3.7
        villageAt(
          x + Math.cos(a) * r,
          z + Math.sin(a) * r,
          p.region,
          yaw + (i % 3) * 0.57,
          0.72 + seed(n, i, 6) * 0.31,
          i === 0, p.id,
        )
      }
      // Wat Arun and Chaiwatthanaram already represent their two cities.
      if (p.id === '10' || p.id === '14') {
        const type = p.id === '10' ? 'wat-arun' : 'wat-chaiwatthanaram'
        const model = landmarks.get(type)
        const site = landmarkSites.find(site => site.id === type)
        rememberRoof(p.id,type,model.x,model.z,site.yaw,site.scale)
        continue
      }
      if (!regionalCapital.has(p.id)) continue
      const v = near && near.d < 4 ? 5 : 0
      const type = p.region === 'North' ? 'lanna' : 'wat'
      add(type, x + v, z, { yaw, scale: 1.03 })
      rememberRoof(p.id,type,x+v,z,yaw,1.03)
    }
  }
  function district(gx, gz, step) {
    const id = gx + ',' + gz + ',' + step
    if (painted.has(id)) return
    painted.add(id)
    const rand = (k) => seed(gx, gz, k)
    const x = (gx + (rand(1) - 0.5) * 0.52) * step,
      z = (gz + (rand(2) - 0.5) * 0.52) * step
    const sample = terrain.sample(x, z)
    if (!sample.land || !sample.provinceId || protectedGround(x, z, 1.5)) return
    if (cityLots.some(lot => Math.hypot(x - lot.x, z - lot.z) < lot.radius + 2)) return
    if (towns.some((p) => Math.abs(x - p.pos[0]) < 10 && Math.abs(z - p.pos[1]) < 9)) return
    const bank = waters.nearest(x, z),
      angle = (Math.floor(gx / 3) + Math.floor(gz / 4)) * 0.27
    if (bank && bank.d < 2.6) return
    const region = regions.get(sample.provinceId)
    const rockyCoast =
      andamanBay(x, z) &&
      [
        [-8, 0],
        [8, 0],
        [0, 8],
        [0, -8],
      ].some(([dx, dz]) => !terrain.sample(x + dx, z + dz).land)
    if (rockyCoast && rand(12) > 0.55 && sample.elevation > 24) {
      add('karst', x, z, { yaw: rand(4) * TAU, scale: 1.06 + rand(5) * 0.74 })
      if (rand(5) > 0.42) add('grove', x - 2.68, z + 1.38, { yaw: rand(9) * TAU, scale: 0.52 })
    } else if (
      region === 'South' &&
      sample.elevation > 95 &&
      sample.elevation < 500 &&
      rand(12) > 0.67 &&
      [82, 81, 83, 92].includes(Number(sample.provinceId))
    ) {
      add('karst', x, z, { yaw: rand(4) * TAU, scale: 0.92 + rand(5) * 0.8 })
    } else if (forestCover(sample.cover) || sample.elevation > 490) {
      const size = 0.92 + rand(3) * 0.48
      add(sample.elevation > 230 ? 'teak' : z > 180 && rand(7) > 0.66 ? 'palm' : 'grove', x, z, {
        yaw: rand(5) * 6.28,
        scale: size,
        shade: 0.89 + rand(6) * 0.23,
      })
      if (rand(8) > 0.74)
        add('grove', x + 4.3, z + 3.7, {
          yaw: rand(7) * 6.28,
          scale: size * 0.77,
          shade: 0.83 + rand(9) * 0.16,
        })
    } else if (localFields.includes(sample.cover)) {
      const soilHeight = terrain.height(x, z)
      const flatDry =
        (!bank || bank.d > 7) &&
        [
          [-4, -4],
          [4, -4],
          [-4, 4],
          [4, 4],
        ].every(
          ([dx, dz]) =>
            terrain.sample(x + dx, z + dz).land &&
            Math.abs(terrain.height(x + dx, z + dz) - soilHeight) < 0.32,
        )
      if (flatDry && rand(11) < 0.23)
        add('paddy', x, z, {
          yaw: angle,
          scale: 0.85 + rand(3) * 0.34,
          shade: 0.91 + rand(4) * 0.15,
          y: soilHeight + 0.022,
        })
      if (rand(8) > 0.63) {
        const type =
          region === 'East'
            ? 'orchard'
            : region === 'Northeast' || region === 'North'
              ? 'teak'
              : rand(7) < 0.4
                ? 'palm'
                : 'grove'
        add(type, x - 1.75, z - 1.2, { yaw: angle, scale: 0.6 + rand(11) * 0.27 })
      }
    } else if (sample.cover === 18) {
      if (rand(11) > 0.35) villageAt(x, z, region, angle, 0.72 + rand(5) * 0.28)
    } else if (rand(8) > 0.42) {
      add('grove', x, z, {
        yaw: rand(9) * 6.28,
        scale: 0.6 + rand(5) * 0.34,
        shade: 0.88 + rand(3) * 0.15,
      })
    }
  }
  function fillRect(x0, z0, x1, z1, step, accept) {
    for (let gz = Math.floor(z0 / step); gz <= Math.ceil(z1 / step); gz++)
      for (let gx = Math.floor(x0 / step); gx <= Math.ceil(x1 / step); gx++) {
        if (accept(gx * step, gz * step)) district(gx, gz, step)
      }
  }
  function riverLife(outside) {
    const last = new Map()
    for (const line of waters.lines) {
      const x = line.a[0],
        z = line.a[1]
      if (outside === focusArea(x, z)) continue
      const prev = last.get(line.name)
      if (prev && Math.hypot(x - prev[0], z - prev[1]) < (line.name === 'Chao Phraya' ? 24 : 45))
        continue
      const s = terrain.sample(x, z)
      if (!s.provinceId || line.length < 0.42) continue
      last.set(line.name, [x, z])
      let yaw = line.yaw
      const berth = 1.47,
        dx = Math.cos(yaw),
        dz = -Math.sin(yaw),
        bankX = x + dx * berth,
        bankZ = z + dz * berth
      if (protectedGround(bankX, bankZ, 2)) continue
      add('longtail', x, z, {
        yaw,
        scale: 0.89,
        y: terrain.height(x, z) + 0.14,
        phase: seed(Math.round(x), Math.round(z)) * TAU,
      })
      add('pier', bankX + dx, bankZ + dz, { yaw: yaw + Math.PI / 2, scale: 0.74 })
      if (line.name === 'Chao Phraya' || line.name === 'Ping')
        villageAt(x + dx * 7.5, z + dz * 7.5, 'Central', yaw, 0.78)
    }
  }
  function coastLife() {
    // Move out from actual regional capitals to the first sea sample and
    // establish a skiff on water and a separate stilt hamlet on dry ground.
    for (const id of [
      '20',
      '21',
      '22',
      '23',
      '77',
      '80',
      '81',
      '82',
      '83',
      '84',
      '90',
      '91',
      '92',
      '93',
      '94',
      '96',
    ]) {
      const town = towns.find((p) => p.id === id)
      if (!town) continue
      const [x, z] = town.pos
      let coast
      for (let r = 3; r <= 50 && !coast; r += 2) {
        for (let j = 0; j < 16; j++) {
          const a = (TAU * j) / 16,
            dx = Math.cos(a),
            dz = Math.sin(a)
          if (terrain.sample(x + dx * r, z + dz * r).land) continue
          coast = { dx, dz, r, a }
          break
        }
      }
      if (!coast) continue
      const { dx, dz, r, a } = coast
      for (let i = 0; i < 2; i++) {
        const bx = x + dx * (r + 2 + i * 1.65) + dz * i * 2.9,
          bz = z + dz * (r + 2 + i * 1.65) - dx * i * 2.9
        if (!terrain.sample(bx, bz).land)
          add('longtail', bx, bz, {
            yaw: Math.PI / 2 - a + 0.28 * i,
            scale: 0.88 + i * 0.19,
            y: 0.07,
            phase: i,
          })
      }
      const lx = x + dx * (r - 4.6),
        lz = z + dz * (r - 4.6)
      if (r > 7 && terrain.sample(lx, lz).land) {
        add('coast', lx, lz, { yaw: -a, scale: 0.89 })
        add('palm', lx - 2.4 * dx, lz - 2.4 * dz, { scale: 0.66, yaw: a })
      }
    }
  }
  const TAU = Math.PI * 2
  sitesAndTowns(false)
  // Garden groves and a river landing complete the precinct around the temple.
  const arun = landmarks.get('wat-arun')
  add('grove', arun.x - 8.8, arun.z + 3.9, { scale: 0.64, yaw: 1.8 })
  add('palm', arun.x - 3.4, arun.z - 7.0, { scale: 0.66, yaw: 0.6 })
  add('teak', arun.x - 8.6, arun.z - 5.4, { scale: 0.58, yaw: 2.6 })
  fillRect(-56, 2, 155, 219, 12.8, focusArea)
  fillRect(-243, -516, -7, -345, 14.3, focusArea)
  riverLife(false)

  function update(view = {}) {
    lastCenter = view
    group.visible = relief
    if (!relief) return
    const center = view.center ?? [100.52, 13.75]
    const [cx, cz] = Array.isArray(center) ? geoWorld(center) : [center.x, center.z]
    const distance = view.distance ?? 154,
      softwareMotion = Boolean(view.moving && view.software)
    const camera = view.camera
    const signature = [
      Math.round(cx * 3),
      Math.round(cz * 3),
      Math.round(distance * 2),
      Math.round((view.yaw ?? 0) * 3),
      Math.round((view.pitch ?? 35) * 3),
      camera?.aspect,
      softwareMotion,view.venue?.id,
    ].join(',')
    if (signature !== stamp) {
      stamp = signature
      if (camera)
        frustum.setFromProjectionMatrix(
          projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
        )
      visibleBoats.length = 0
      shadowMesh.count = 0
      for (const [type, b] of batches) {
        const landmark = isLandmark(type),
          built = architecture.has(type) || isCity(type),
          small = ['village', 'market', 'farmstead', 'coast'].includes(type)
        const high = landmark ? 210 : small ? 54 : built ? 94 : 52,
          mid = landmark ? 540 : small ? 125 : built ? 210 : 108
        const maximum = landmark ? 2200 : built ? 690 : type === 'paddy' ? 300 : 460
        for (const mesh of b.layers) {
          mesh.count = 0
          mesh.visible = false
        }
        if (!culture && cultureTempleTypes.has(type)) continue
        for (const p of b.list) {
          const radial = Math.hypot(cx - p.x, cz - p.z),
            depth = distance + 0.58 * radial
          if (depth > maximum || radial > distance * 2.2 + 90) continue
          // At the workshop scale, an entire settlement can occupy one hex.
          // Clear its footprint only while this particular venue is in focus.
          if(view.venue&&Math.hypot(p.x-view.venue.x,p.z-view.venue.z)<7.5+(landmark?7:3.6)*p.scale)continue
          sphere.center.set(p.x, p.y + (landmark ? 5 : 2) * p.scale, p.z)
          sphere.radius = (landmark ? 14 : 7) * p.scale
          if (camera && !frustum.intersectsSphere(sphere)) continue
          let tier = depth < high ? 0 : depth < mid ? 1 : 2
          if (softwareMotion && !landmark) tier = 2
          const mesh = b.layers[tier],
            i = mesh.count++
          mesh.setMatrixAt(i, p.matrix)
          mesh.setColorAt(i, tint.setScalar(p.shade))
          if (p.shadow && depth < 280 && (!softwareMotion || landmark)) {
            shadowMesh.setMatrixAt(shadowMesh.count++, p.shadow)
          }
          if (type === 'longtail' && distance < 260) visibleBoats.push({ mesh, i, p })
        }
        for (const mesh of b.layers) {
          mesh.visible = mesh.count > 0
          if (mesh.visible) {
            mesh.instanceMatrix.needsUpdate = true
            mesh.instanceColor.needsUpdate = true
          }
        }
      }
      shadowMesh.visible = shadowMesh.count > 0
      shadowMesh.instanceMatrix.needsUpdate = true
    }
    if (visibleBoats.length) {
      const seconds = view.reduced ? 0 : (view.time ?? 0)
      for (const { mesh, i, p } of visibleBoats) {
        const wave = view.reduced ? 0 : Math.sin(seconds * 0.55 + p.phase) * 0.045
        vector.matrix.copy(p.matrix)
        vector.matrix.elements[13] += wave
        mesh.setMatrixAt(i, vector.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  function expand() {
    if (expanded) return
    expanded = true
    sitesAndTowns(true)
    fillRect(-272, -555, 583, 965, 23, (x, z) => !focusArea(x, z) && !andamanBay(x, z))
    fillRect(-174, 609, -61, 733, 11.5, andamanBay)
    coastLife()
    riverLife(true)
    flush()
    update(lastCenter)
  }
  expand()
  return {
    group,
    update,
    expand,
    getLandmark: (id) => landmarks.get(id),
    settlementRoof: (id) => settlementRoofs.get(id),
    setLayer(k, v) {
      if (k === 'relief') {
        relief = Boolean(v)
        update(lastCenter)
      }
      if(k==='culture' && culture!==Boolean(v)) {
        culture=Boolean(v)
        stamp=''
        update(lastCenter)
      }
    },
    dispose() {
      group.removeFromParent()
      for (const mesh of objects) mesh.dispose()
      for (const g of shapes.values()) g.dispose()
      for (const m of materials.values()) {
        m.map.dispose()
        m.dispose()
      }
      texture.dispose()
      shadowMaterial.dispose()
      shadowQuad.dispose()
      lit.dispose()
      group.clear()
    },
  }
}
