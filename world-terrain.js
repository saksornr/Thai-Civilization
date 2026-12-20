import { gameFile } from './game-files.js'
import {createLensScale, metricValue} from './atlas-metrics.js'
import * as THREE from './vendor/three.module.min.js'
import { NATIONAL_ART } from './national-art.js'

const LON = 96.5926
const STEP = 12,
  CHUNK = 288,
  HEX = 22
export { HEX as tileRadius }
const INNER = [-1152, -1152, 1152, 1440]
const project = ([lon, lat]) => [(lon - 100) * LON, (15 - lat) * 100]
const clamp = THREE.MathUtils.clamp

function geometryRings(geometry) {
  return geometry.type === 'MultiPolygon' ? geometry.coordinates.flat() : geometry.coordinates
}
function shape(feature) {
  const path = new Path2D(),
    bounds = [Infinity, Infinity, -Infinity, -Infinity]
  const rings = geometryRings(feature.geometry).map((ring) => ring.map(project))
  for (const ring of rings) {
    ring.forEach(([x, z], i) => {
      if (i) path.lineTo(x, z)
      else path.moveTo(x, z)
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], z)
      bounds[2] = Math.max(bounds[2], x)
      bounds[3] = Math.max(bounds[3], z)
    })
    path.closePath()
  }
  return { id: feature.id, code: feature.code, path, rings, bounds }
}
function within([l, t, r, b], x, z) {
  return x >= l && x <= r && z >= t && z <= b
}
function source(grid, x, z, linear) {
  const c = (100 - grid.west + x / LON) / grid.step,
    r = (grid.north - 15 + z / 100) / grid.step
  if (c < 0 || r < 0 || c >= grid.cols - 1 || r >= grid.rows - 1) return 0
  if (!linear) return grid.values[Math.round(r) * grid.cols + Math.round(c)]
  const i = Math.floor(r) * grid.cols + Math.floor(c),
    fx = c % 1,
    fz = r % 1,
    v = grid.values
  return (
    (v[i] * (1 - fx) + v[i + 1] * fx) * (1 - fz) + (v[i + grid.cols] * (1 - fx) + v[i + grid.cols + 1] * fx) * fz
  )
}
function boundaryIndex(provinces, countries, bounds) {
  // Exact province hits use source polygons. Frequent scenery and elevation samples
  // use a raster index to avoid tens of thousands of path-containment checks.
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1326
  const ctx = canvas.getContext('2d', { willReadFrequently: true }),
    [l, t, r, b] = bounds
  ctx.setTransform(
    canvas.width / (r - l),
    0,
    0,
    canvas.height / (b - t),
    (-l * canvas.width) / (r - l),
    (-t * canvas.height) / (b - t),
  )
  ctx.fillStyle = 'rgb(1,255,0)'
  for (const c of countries) ctx.fill(c.path, 'evenodd')
  for (const p of provinces) {
    ctx.fillStyle = `rgb(${p.id},255,0)`
    ctx.fill(p.path, 'evenodd')
  }
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const width = canvas.width,
    height = canvas.height
  canvas.width = canvas.height = 1
  ctx.resetTransform()
  function code(x, z) {
    if (!within(bounds, x, z)) return 0
    const col = clamp(Math.floor(((x - l) * width) / (r - l)), 0, width - 1),
      row = clamp(Math.floor(((z - t) * height) / (b - t)), 0, height - 1)
    const i = (row * width + col) * 4
    return pixels[i + 3] >= 128 ? pixels[i] : 0
  }
  function provinceAt(x, z) {
    const p = provinces.find((p) => within(p.bounds, x, z) && ctx.isPointInPath(p.path, x, z, 'evenodd'))
    return p?.id ?? null
  }
  return { code, provinceAt }
}
function plottedFields() {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 640
  const pen = c.getContext('2d')
  const tones = [
    '#a7ad72',
    '#c6b97d',
    '#b0be75',
    '#8da368',
    '#bfc797',
    '#95ad7a',
    '#bbbc76',
    '#729c7d',
    '#aac09a',
    '#c6c28b',
  ]
  let seed = 34683
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  pen.fillStyle = '#a1a77a'
  pen.fillRect(0, 0, c.width, c.height)
  for (let row = -1; row < 14; row++) {
    const top = row * 51
    let x = -100 + rand() * 48
    while (x < 788) {
      const w = 37 + rand() * 69,
        h = 45 + rand() * 7,
        e = 8 + rand() * 4,
        wet = rand() > 0.68
      pen.beginPath()
      pen.moveTo(x + e, top)
      pen.lineTo(x + w + e, top + 1)
      pen.lineTo(x + w, top + h)
      pen.lineTo(x, top + h)
      pen.closePath()
      pen.fillStyle = tones[Math.floor(rand() * tones.length)]
      pen.fill()
      pen.save()
      pen.clip()
      const transverse = rand() < 0.4
      for (let k = 2; k < (transverse ? h : w); k += wet ? 5 : 4) {
        pen.beginPath()
        if (transverse) {
          pen.moveTo(x, top + k)
          pen.lineTo(x + w + e, top + k + 2)
        } else {
          pen.moveTo(x + e + k, top)
          pen.lineTo(x + k, top + h)
        }
        pen.strokeStyle = wet ? 'rgba(208,219,185,.72)' : 'rgba(74,101,53,.52)'
        pen.lineWidth = wet ? 1.9 : 1.3
        pen.stroke()
      }
      pen.restore()
      pen.beginPath()
      pen.moveTo(x, top + h)
      pen.lineTo(x + w, top + h)
      pen.lineTo(x + w + e, top)
      pen.strokeStyle = 'rgba(86,94,56,.71)'
      pen.lineWidth = 2.3
      pen.stroke()
      x += w + 2
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
function surfaceMaterial(uniforms, textures) {
  // Use the same scene lighting as the temples and trees. The texture contains
  // mapped biomes and shoreline, while field furrows and the grid are world-locked.
  const material = new THREE.MeshLambertMaterial({ map: textures.paint, color: 0xffffff })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 worldGround;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nworldGround = position;',
    )
    shader.fragmentShader =
      `varying vec3 worldGround;
      uniform sampler2D domainAtlas, soilTexture, fieldTexture, lensTable;
      uniform float terrainClock, showGrid, showLens, selectedId, countryView;
      vec2 hexOffset(vec2 p) {
        vec2 period=vec2(38.105118,66.0);
        vec2 a=mod(p+period*.5,period)-period*.5;
        vec2 b=mod(p,period)-period*.5;
        return dot(a,a)<dot(b,b)?a:b;
      }\n` + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec2 q=worldGround.xz;
      vec3 domains=texture2D(domainAtlas,vMapUv).rgb;
      float id=floor(domains.r*255.0+.5);
      float pixel=max(length(fwidth(q)),.0001);
      float detail=1.0-smoothstep(.7,3.7,pixel);
      if(id>.5){
        if(countryView<.96){
        vec2 fieldUv=mat2(.013,.003,-.005,.016)*q;
        vec3 planting=texture2D(fieldTexture,fieldUv).rgb;
        vec3 grain=texture2D(soilTexture,mat2(.029,.004,-.003,.029)*q).rgb;
        float soil=dot(grain,vec3(.3333));
        diffuseColor.rgb=mix(diffuseColor.rgb,planting,domains.g*(.23+.46*detail));
        diffuseColor.rgb*=mix(.83,1.19,soil)*(.98+.06*detail*soil);
        }
        if(id < 1.5){
          float lum=dot(diffuseColor.rgb,vec3(.26,.59,.15));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum*.82,lum*.96,lum*.84),.34+countryView*.56);
          diffuseColor.rgb*=1.-countryView*.18;
        } else {
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.56,.27),domains.b*countryView*.76);
        }
        float matchId=1.0-step(.45,abs(id-selectedId));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.52,.19),matchId*.11);
        if(id>2.0 && showLens>.5) diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(lensTable,vec2((id+.5)/128.0,.5)).rgb,.78);
      }else if(countryView<.96){
        float swell=sin(q.y*1.72+sin(q.x*.34+terrainClock*.14)*3.7+terrainClock*.80);
        float ripples=smoothstep(.83,.995,swell)*smoothstep(.0,.76,sin(q.x*.83+q.y*.19)*.61+sin(q.y*.41)*.39);
        float glint=(.021+.050*domains.b)*ripples*detail;
        diffuseColor.rgb+=vec3(glint*.63,glint,glint*.93);
      }
      if(showGrid>.5 && countryView<.96){
      vec2 h=abs(hexOffset(q));float edge=19.052559-max(h.x,dot(h,vec2(.5,.8660254)));
      float aa=max(fwidth(edge),.14);
      float line=(1.0-smoothstep(.12,.12+aa*.78,edge))*(1.0-smoothstep(2.7,8.5,pixel));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.69,.44),showGrid*(1.-.98*countryView)*line*(id>.5?.22:.15));}`,
    )
  }
  material.customProgramCacheKey = () => 'thaiciv-surface-1'
  return material
}
function quickCountrySheet(countries, provinces, bounds) {
  const canvas = document.createElement('canvas')
  canvas.width = 560
  canvas.height = 384
  const ctx = canvas.getContext('2d'),
    [l, t, r, b] = bounds
  ctx.fillStyle = '#16364e'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(
    canvas.width / (r - l),
    0,
    0,
    canvas.height / (b - t),
    (-l * canvas.width) / (r - l),
    (-t * canvas.height) / (b - t),
  )
  ctx.fillStyle = '#566354'
  for (const c of countries) ctx.fill(c.path, 'evenodd')
  for (const p of provinces) {
    ctx.fillStyle = ['#8fad68', '#9eae69', '#8faa68', '#9aaa6a'][Number(p.id) % 4]
    ctx.fill(p.path, 'evenodd')
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function strategicMaterial(uniforms, textures) {
  const [context, detail] = NATIONAL_ART.map((s) => s.extent)
  const w = context[2] - context[0],
    h = context[3] - context[1]
  const lookup = new THREE.Vector4(
    (detail[0] - context[0]) / w,
    (detail[1] - context[1]) / h,
    (detail[2] - detail[0]) / w,
    (detail[3] - detail[1]) / h,
  )
  // A synchronous geographic first frame is available even before image decode.
  const mat = new THREE.MeshBasicMaterial({ map: textures.initialCountry, fog: false })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, {
      detailSheet: { value: textures.countryDetail },
      detailWindow: { value: lookup },
    })
    shader.vertexShader =
      'varying vec2 strategicGround;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nstrategicGround=position.xz;',
      )
    shader.fragmentShader =
      `varying vec2 strategicGround;
      uniform vec4 detailWindow;
      uniform sampler2D detailSheet,domainAtlas,lensTable;
      uniform float detailLoaded,showGrid,showLens,selectedId;
      ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      vec2 local=(vMapUv-detailWindow.xy)/detailWindow.zw;
      if(detailLoaded>.5 && all(greaterThanEqual(local,vec2(0.))) && all(lessThanEqual(local,vec2(1.)))) {
        vec2 margin=min(local,1.-local);
        float opacity=smoothstep(0.,.055,min(margin.x,margin.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(detailSheet,local).rgb,opacity);
      }
      float id=floor(texture2D(domainAtlas,vMapUv).r*255.+.5);
      if(id>2.){
        if(showLens>.5)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(lensTable,vec2((id+.5)/128.,.5)).rgb,.76);
        if(abs(id-selectedId)<.4)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.63,.23),.16);
        if(showGrid>.5){
          vec2 period=vec2(38.105118,66.);
          vec2 a=mod(strategicGround+period*.5,period)-period*.5;
          vec2 b=mod(strategicGround,period)-period*.5;
          vec2 s=abs(dot(a,a)<dot(b,b)?a:b);
          float edge=19.052559-max(s.x,dot(s,vec2(.5,.8660254)));
          float line=1.-smoothstep(.03,.03+max(fwidth(edge)*.65,.12),edge);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.66,.39),line*.15);
        }
      }`,
      )
  }
  mat.customProgramCacheKey = () => 'thaiciv-country-biomes-1'
  return mat
}
function navigationMaterial(uniforms, textures) {
  // Software rasterizers benefit from a one-fetch, vertex-lit navigation pass.
  // Quantitative lenses preserve their actual province colors during a gesture.
  const mat = new THREE.MeshBasicMaterial({ map: textures.paint })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying float surveyLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsurveyLight=.77+.31*max(0., dot(normal,normalize(vec3(-.48,.84,-.36))));',
      )
    shader.fragmentShader =
      'varying float surveyLight;uniform sampler2D domainAtlas,lensTable;uniform float showLens,countryView;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      diffuseColor.rgb*=surveyLight*vec3(1.10,1.02,.91);
      if(showLens>.5 || countryView>.1){
        vec3 domains=texture2D(domainAtlas,vMapUv).rgb;
        float id=floor(domains.r*255.+.5);
        if(id==1.){float l=dot(diffuseColor.rgb,vec3(.26,.59,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l*.71,l*.83,l*.74),countryView*.88);}
        if(id>2.){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.56,.27),domains.b*countryView*.76);
          if(showLens>.5)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(lensTable,vec2((id+.5)/128.,.5)).rgb,.78);
        }
      }`,
      )
  }
  mat.customProgramCacheKey = () => 'thaiciv-moving-terrain-1'
  return mat
}
function loadTexture(manager, name, srgb = false) {
  const texture = new THREE.TextureLoader(manager).load(gameFile('./assets/world/' + name))
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
function polyline(points, maxStep = 6) {
  if (!points.length) return []
  const fine = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i],
      [px, pz] = fine.at(-1),
      d = Math.hypot(x - px, z - pz)
    if (d < 0.75 && i < points.length - 1) continue
    const count = Math.max(1, Math.ceil(d / maxStep))
    for (let j = 1; j <= count; j++) fine.push([px + ((x - px) * j) / count, pz + ((z - pz) * j) / count])
  }
  return fine
}
function linesOnSurface(features, height, offset, material) {
  const positions = []
  for (const f of features)
    for (const ring of f.rings) {
      const points = polyline(ring, 8)
      for (let i = 1; i < points.length; i++)
        for (const [x, z] of [points[i - 1], points[i]]) positions.push(x, height(x, z) + offset, z)
    }
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.computeBoundingSphere()
  return new THREE.LineSegments(geom, material)
}
function riverCurve(sourcePoints, tolerance) {
  if (sourcePoints.length < 3) return sourcePoints
  const keep = new Set([0, sourcePoints.length - 1]),
    stack = [[0, sourcePoints.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop(),
      p = sourcePoints[a],
      q = sourcePoints[b],
      vx = q[0] - p[0],
      vz = q[1] - p[1],
      len = vx * vx + vz * vz
    let max = tolerance * tolerance,
      index = -1
    for (let i = a + 1; i < b; i++) {
      const dx = sourcePoints[i][0] - p[0],
        dz = sourcePoints[i][1] - p[1],
        t = len ? clamp((dx * vx + dz * vz) / len, 0, 1) : 0,
        d = (dx - t * vx) ** 2 + (dz - t * vz) ** 2
      if (d > max) {
        max = d
        index = i
      }
    }
    if (index !== -1) {
      keep.add(index)
      stack.push([a, index], [index, b])
    }
  }
  const path = [...keep].sort((a, b) => a - b).map((i) => sourcePoints[i]),
    smooth = [path[0]]
  // Corner cutting preserves each winding reach and its endpoints without turning
  // a sequence of surveyed control points into sharp corners along a wide bank.
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    smooth.push(
      [a[0] * 0.72 + b[0] * 0.28, a[1] * 0.72 + b[1] * 0.28],
      [a[0] * 0.28 + b[0] * 0.72, a[1] * 0.28 + b[1] * 0.72],
    )
  }
  smooth.push(path.at(-1))
  return polyline(smooth, 8)
}
function riverMeshes(rivers, height, clock, national = false) {
  const batches = new Map(),
    material = new THREE.MeshBasicMaterial({
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
      depthTest: !national,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.riverClock = clock
    shader.vertexShader =
      'varying vec2 riverUv;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nriverUv = uv;')
    shader.fragmentShader =
      'varying vec2 riverUv;uniform float riverClock;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float side=abs(riverUv.x-.5)*2.;
      vec3 water=mix(${national ? 'vec3(.029,.142,.217)' : 'vec3(.052,.145,.132)'},${national ? 'vec3(.087,.264,.295)' : 'vec3(.13,.255,.214)'},smoothstep(.22,.86,side));
      vec3 clay=vec3(.314,.329,.183);float bank=smoothstep(.76,.96,side);
      float gleam=.011*(.5+.5*sin(riverUv.y*2.-riverClock*.95))*smoothstep(.22,.52,riverUv.x)*(1.-smoothstep(.52,.83,riverUv.x));
      diffuseColor.rgb=mix(water+gleam,clay,bank*.73);
      diffuseColor.a=1.-smoothstep(.88,1.,side);`,
      )
  }
  for (const river of rivers) {
    if (!river.points?.length) continue
    const major = river.name === 'Chao Phraya',
      detailed = river.name === 'Lang Suan' || river.cultureReach,
      route = riverCurve(river.points.map(project), national ? 3.7 : detailed ? 0.025 : major ? 0.19 : 0.77)
    const width = (major ? 2.45 : river.rank <= 4 ? 2.1 : 1.12) * (national ? 1.55 : 1)
    let distance = 0
    for (let j = 0; j < route.length - 1; j++) {
      const a = route[j],
        b = route[j + 1],
        key = national ? 'national' : Math.floor(a[0] / 250) + ',' + Math.floor(a[1] / 250)
      if (!batches.has(key)) batches.set(key, { pos: [], uv: [], idx: [] })
      const batch = batches.get(key),
        at = batch.pos.length / 3,
        before = route[Math.max(0, j - 1)],
        after = route[Math.min(route.length - 1, j + 2)]
      for (const [point, left, right, v] of [
        [a, before, b, distance],
        [b, a, after, distance + Math.hypot(b[0] - a[0], b[1] - a[1])],
      ]) {
        const d = Math.hypot(right[0] - left[0], right[1] - left[1]) || 1,
          dx = -(right[1] - left[1]) / d,
          dz = (right[0] - left[0]) / d
        for (const u of [0, 1]) {
          const x = point[0] + dx * width * (u - 0.5),
            z = point[1] + dz * width * (u - 0.5)
          batch.pos.push(x, height(x, z) + 0.12, z)
          batch.uv.push(u, v)
        }
      }
      batch.idx.push(at, at + 1, at + 2, at + 1, at + 3, at + 2)
      distance += Math.hypot(b[0] - a[0], b[1] - a[1])
    }
  }
  const group = new THREE.Group()
  group.name = 'Mapped waterways'
  for (const { pos, uv, idx } of batches.values()) {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geom.setIndex(idx)
    geom.computeBoundingSphere()
    geom.computeBoundingBox()
    const mesh = new THREE.Mesh(geom, material)
    mesh.name = 'River reach'
    group.add(mesh)
  }
  return group
}
function hexAt(x, z) {
  const row = Math.round(z / (HEX * 1.5)),
    w = HEX * Math.sqrt(3)
  let best,
    dist = Infinity
  for (let r = row - 1; r <= row + 1; r++) {
    const cx = (Math.round(x / w - (r & 1) * 0.5) + (r & 1) * 0.5) * w,
      cz = r * HEX * 1.5,
      d = Math.hypot(x - cx, z - cz)
    if (d < dist) {
      dist = d
      best = { q: Math.round(cx / w - r * 0.5), r, x: cx, z: cz }
    }
  }
  return best
}
export function createWorldTerrain({ geo, provinceData = [], rivers = [] }) {
  const group = new THREE.Group()
  group.name = 'Thailand geodetic terrain'
  const [west, south, east, north] = geo.extent
  const bounds = [...project([west, north]), ...project([east, south])]
  const provinces = geo.provinces.map(shape),
    countries = geo.countries.map(shape)
  const index = boundaryIndex(provinces, countries, bounds)
  const records = Array.isArray(provinceData) ? provinceData : provinceData.provinces
  const recordsById = new Map(records.map((p) => [String(p.id), p]))
  function sample(x, z) {
    const id = index.code(x, z)
    return {
      land: id > 0,
      elevation: source(geo.elevation, x, z, true),
      cover: source(geo.landCover, x, z, false),
      provinceId: id > 1 ? String(id) : null,
    }
  }
  function underlying(x, z) {
    if (!index.code(x, z)) return 0
    const meters = Math.max(0, source(geo.elevation, x, z, true))
    return 0.46 + Math.min(meters, 3100) * 0.0265
  }
  const cols = Math.round((INNER[2] - INNER[0]) / STEP) + 1,
    rows = Math.round((INNER[3] - INNER[1]) / STEP) + 1
  const field = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) field[j * cols + i] = underlying(INNER[0] + i * STEP, INNER[1] + j * STEP)
  const cellsPerChunk = CHUNK / STEP,
    chunkCols = (cols - 1) / cellsPerChunk,
    chunkRows = (rows - 1) / cellsPerChunk
  const strides = new Uint8Array(chunkCols * chunkRows).fill(1),
    chunks = []
  // Every LOD shares its edge silhouette so adjacent chunks never show cracks.
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (j % cellsPerChunk === 0 && i % 4) {
        const a = Math.floor(i / 4) * 4,
          f = (i - a) / 4
        field[j * cols + i] = field[j * cols + a] * (1 - f) + field[j * cols + a + 4] * f
      } else if (i % cellsPerChunk === 0 && j % 4) {
        const a = Math.floor(j / 4) * 4,
          f = (j - a) / 4
        field[j * cols + i] = field[a * cols + i] * (1 - f) + field[(a + 4) * cols + i] * f
      }
    }
  function height(x, z) {
    if (!within(INNER, x, z)) return underlying(x, z)
    const c = (x - INNER[0]) / STEP,
      r = (z - INNER[1]) / STEP
    const key =
        Math.min(chunkRows - 1, Math.floor(r / cellsPerChunk)) * chunkCols +
        Math.min(chunkCols - 1, Math.floor(c / cellsPerChunk)),
      step = strides[key]
    const i = Math.min(cols - 1 - step, Math.floor(c / step) * step),
      j = Math.min(rows - 1 - step, Math.floor(r / step) * step),
      fx = (c - i) / step,
      fz = (r - j) / step,
      at = j * cols + i,
      dz = step * cols
    if (fx + fz <= 1) return field[at] + (field[at + step] - field[at]) * fx + (field[at + dz] - field[at]) * fz
    const d = field[at + dz + step]
    return d + (1 - fx) * (field[at + dz] - d) + (1 - fz) * (field[at + step] - d)
  }
  const manager = new THREE.LoadingManager()
  const ready = new Promise((resolve) => {
    manager.onLoad = resolve
  })
  const textures = {
    paint: loadTexture(manager, 'world-pigments.webp', true),
    dom: loadTexture(manager, 'world-domains.png'),
    soil: loadTexture(manager, 'ground-grain.webp'),
    fields: plottedFields(),
    initialCountry: quickCountrySheet(countries, provinces, bounds),
    countryContext: loadTexture(manager, NATIONAL_ART[0].file.split('/').pop(), true),
    countryDetail: loadTexture(manager, NATIONAL_ART[1].file.split('/').pop(), true),
  }
  textures.dom.minFilter = THREE.NearestFilter
  textures.dom.magFilter = THREE.NearestFilter
  textures.dom.generateMipmaps = false
  textures.soil.wrapS = textures.soil.wrapT = THREE.RepeatWrapping
  const table = new THREE.DataTexture(new Uint8Array(128 * 4).fill(255), 128, 1)
  table.colorSpace = THREE.SRGBColorSpace
  table.needsUpdate = true
  const uniforms = {
    domainAtlas: { value: textures.dom },
    soilTexture: { value: textures.soil },
    fieldTexture: { value: textures.fields },
    lensTable: { value: table },
    terrainClock: { value: 0 },
    showGrid: { value: 1 },
    countryView: { value: 0 },
    showLens: { value: 0 },
    selectedId: { value: -1 },
    detailLoaded: { value: 0 },
  }
  const material = surfaceMaterial(uniforms, textures),
    fastMaterial = navigationMaterial(uniforms, textures),
    countryMaterial = strategicMaterial(uniforms, textures),
    pickMeshes = []
  function patch(x0, z0, x1, z1, density) {
    const nc = Math.ceil((x1 - x0) / density),
      nr = Math.ceil((z1 - z0) / density),
      pos = [],
      uv = [],
      normal = [],
      ix = []
    for (let j = 0; j <= nr; j++)
      for (let i = 0; i <= nc; i++) {
        const x = x0 + (i * (x1 - x0)) / nc,
          z = z0 + (j * (z1 - z0)) / nr,
          y = height(x, z)
        pos.push(x, y, z)
        uv.push((x - bounds[0]) / (bounds[2] - bounds[0]), (bounds[3] - z) / (bounds[3] - bounds[1]))
        const nx = (height(x - STEP, z) - height(x + STEP, z)) / (2 * STEP),
          nz = (height(x, z - STEP) - height(x, z + STEP)) / (2 * STEP),
          length = Math.hypot(nx, 1, nz)
        normal.push(nx / length, 1 / length, nz / length)
        if (i < nc && j < nr) {
          const a = j * (nc + 1) + i
          ix.push(a, a + nc + 1, a + 1, a + 1, a + nc + 1, a + nc + 2)
        }
      }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geom.setIndex(ix)
    geom.computeBoundingSphere()
    geom.computeBoundingBox()
    const mesh = new THREE.Mesh(geom, material)
    mesh.receiveShadow = true
    mesh.name = 'Surveyed surface'
    group.add(mesh)
    pickMeshes.push(mesh)
    if (density === STEP) {
      const indices = { 1: geom.index }
      for (const k of [2, 4]) {
        const reduced = []
        for (let j = 0; j < nr; j += k)
          for (let i = 0; i < nc; i += k) {
            const a = j * (nc + 1) + i,
              b = a + k,
              c = a + k * (nc + 1),
              d = c + k
            reduced.push(a, c, b, b, c, d)
          }
        indices[k] = new THREE.Uint16BufferAttribute(reduced, 1)
      }
      const key = Math.round((z0 - INNER[1]) / CHUNK) * chunkCols + Math.round((x0 - INNER[0]) / CHUNK)
      chunks.push({ mesh, geom, indices, key, x0, z0, x1, z1 })
    }
  }
  for (let z = INNER[1]; z < INNER[3]; z += CHUNK)
    for (let x = INNER[0]; x < INNER[2]; x += CHUNK) patch(x, z, x + CHUNK, z + CHUNK, STEP)
  patch(bounds[0], bounds[1], bounds[2], INNER[1], 96)
  patch(bounds[0], INNER[3], bounds[2], bounds[3], 96)
  patch(bounds[0], INNER[1], INNER[0], INNER[3], 96)
  patch(INNER[2], INNER[1], bounds[2], INNER[3], 96)
  const localPick = pickMeshes.slice()
  patch(...INNER, STEP * 4)
  const nationalPatch = pickMeshes.pop(),
    nationalPick = [nationalPatch, ...localPick.slice(-4)]
  nationalPatch.name = 'Country-scale terrain'
  nationalPatch.visible = false
  let usingNational = false,
    previousMaterial = material
  const waterways = riverMeshes(rivers, height, uniforms.terrainClock)
  const nationalRivers = riverMeshes(
    rivers.filter(
      (r) =>
        r.rank <= 4 ||
        ['Chao Phraya', 'Ping', 'Mekong', 'Mun', 'Nan', 'Yom', 'Chi', 'Mae Klong', 'Mae Nam Tapi'].includes(
          r.name,
        ),
    ),
    height,
    uniforms.terrainClock,
    true,
  )
  let showWaterways = true
  nationalRivers.visible = false
  group.add(waterways, nationalRivers)
  const borders = new THREE.Group()
  group.add(borders)
  borders.add(
    linesOnSurface(
      provinces,
      height,
      0.16,
      new THREE.LineBasicMaterial({
        color: '#475f46',
        transparent: true,
        opacity: 0.57,
        depthWrite: false,
      }),
    ),
  )
  const thailand = countries.find((c) => c.code === 'THA')
  if (thailand)
    borders.add(
      linesOnSurface(
        [thailand],
        height,
        0.22,
        new THREE.LineBasicMaterial({
          color: '#e1cb89',
          transparent: true,
          opacity: 0.87,
          depthWrite: false,
        }),
      ),
    )
  const ink = new THREE.LineBasicMaterial({
    color: '#ffda77',
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  })
  const selectedOutline = new THREE.LineSegments(new THREE.BufferGeometry(), ink)
  group.add(selectedOutline)
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: '#ffdf75',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), ringMaterial)
  ring.name = 'Selected survey hex'
  group.add(ring)
  let previousId = null
  function setSelected(id, point) {
    if (id == null) {
      previousId = null
      uniforms.selectedId.value = -1
      selectedOutline.visible = ring.visible = false
      return
    }
    selectedOutline.visible = true
    id = String(id)
    uniforms.selectedId.value = Number(id)
    const record = recordsById.get(id),
      province = provinces.find((p) => p.id === id)
    if (previousId !== id) {
      selectedOutline.geometry.dispose()
      selectedOutline.geometry = province
        ? linesOnSurface([province], height, 0.32, ink).geometry
        : new THREE.BufferGeometry()
      previousId = id
    }
    if (!record) return
    const at =
      point && Number.isFinite(point.x) && Number.isFinite(point.z) ? [point.x, point.z] : project(record.capital)
    const { x: cx, z: cz } = hexAt(...at),
      vertices = [],
      indices = []
    for (let side = 0; side < 6; side++) {
      const a = (side * Math.PI) / 3 - Math.PI / 2,
        b = a + Math.PI / 3
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          dx = Math.cos(a) * (1 - t) + Math.cos(b) * t,
          dz = Math.sin(a) * (1 - t) + Math.sin(b) * t,
          n = vertices.length / 3
        for (const r of [HEX - 0.92, HEX - 0.16]) {
          const x = cx + dx * r,
            z = cz + dz * r
          vertices.push(x, height(x, z) + 0.29, z)
        }
        if (j) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    }
    ring.geometry.dispose()
    ring.geometry = new THREE.BufferGeometry()
    ring.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    ring.geometry.setIndex(indices)
    ring.geometry.computeBoundingSphere()
  }
  function setLens(name, range = null) {
    uniforms.showLens.value = name === 'terrain' ? 0 : 1
    if (!uniforms.showLens.value) return
    const scale = createLensScale(records, name, range)
    for (const p of records) {
      const color = scale.color(metricValue(p, name)),
        n = parseInt(color.slice(1), 16),
        i = Number(p.id) * 4
      table.image.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i)
    }
    table.needsUpdate = true
  }
  return {
    group,
    pickMeshes,
    ready,
    height,
    sample,
    hexAt,
    provinceAt: index.provinceAt,
    setLens,
    setSelected,
    setLayer(name, on) {
      if (name === 'rivers') showWaterways = on
      if (name === 'borders') borders.visible = on
      if (name === 'grid') uniforms.showGrid.value = Number(on)
    },
    update({
      zoom = 1,
      time = 0,
      reduced = false,
      center = [100.5, 13.75],
      moving = false,
      software = false,
    } = {}) {
      uniforms.terrainClock.value = reduced ? 0 : time
      ringMaterial.opacity = reduced ? 0.91 : 0.88 + 0.1 * Math.sin(time * 2.1)
      ring.visible = previousId != null && zoom > 0.105
      uniforms.countryView.value = 1 - THREE.MathUtils.smoothstep(zoom, 0.11, 0.43)
      const far = zoom < 0.16,
        [x, z] = project(center)
      if (far !== usingNational) {
        nationalPatch.visible = far
        for (const border of borders.children) border.material.depthTest = !far
        selectedOutline.material.depthTest = !far
        for (const c of chunks) c.mesh.visible = !far
        pickMeshes.splice(0, pickMeshes.length, ...(far ? nationalPick : localPick))
        usingNational = far
      }
      if (far) {
        if (textures.countryContext.image?.naturalWidth) countryMaterial.map = textures.countryContext
        uniforms.detailLoaded.value = textures.countryDetail.image?.naturalWidth ? 1 : 0
      }
      const nextMaterial = far ? countryMaterial : moving && software ? fastMaterial : material
      if (nextMaterial !== previousMaterial) {
        for (const mesh of [...localPick, nationalPatch]) mesh.material = nextMaterial
        previousMaterial = nextMaterial
      }
      waterways.visible = showWaterways && !far
      nationalRivers.visible = showWaterways && far
      for (const patch of chunks) {
        const gap = Math.hypot(x - clamp(x, patch.x0, patch.x1), z - clamp(z, patch.z0, patch.z1))
        const k = far || gap > 620 ? 4 : zoom < 0.33 || gap > 185 ? 2 : 1
        if (strides[patch.key] !== k) {
          patch.geom.setIndex(patch.indices[k])
          strides[patch.key] = k
        }
      }
    },
    dispose() {
      const mats = new Set()
      group.traverse((obj) => {
        obj.geometry?.dispose()
        if (obj.material) mats.add(obj.material)
      })
      mats.add(material)
      mats.add(fastMaterial)
      mats.add(countryMaterial)
      for (const mat of mats) mat.dispose()
      for (const tx of Object.values(textures)) tx.dispose()
      table.dispose()
      group.clear()
    },
  }
}
