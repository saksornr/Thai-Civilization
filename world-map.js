import { festivalHeight } from './festival-stage.js'
import { createFestivalVillage } from './festival-village.js'
import {formatMetric, metricValue, lensDefinitions} from './atlas-metrics.js'
import * as THREE from './vendor/three.module.min.js'
import { provinceTooltip, showMapTip } from './province-plaques.js'
import { countryPlaqueZoom, detailTileRadius, createNationalLabels } from './national-labels.js'
import { createWorldCamera } from './world-camera.js'
import { createWorldTerrain, tileRadius } from './world-terrain.js'
import { createWorldProps } from './world-props.js'
import { createElephantModels, elephantFormationScale } from './elephant-model.js'
import { createElephantOverlay, hideElephantsWithDialog } from './elephant-visuals.js'
import { createCultureField, cultureAnchor, cultureGeo } from './culture-scenes.js'
import { createCultureWorld } from './culture-world.js'
import { createCulturePins } from './culture-pins.js'

const LON = 96.5926
const district = ([lon, lat]) => [(lon - 100) * LON, (15 - lat) * 100]
const clamp = THREE.MathUtils.clamp

// Expedition state belongs to the journal. Here it only becomes a flag and a trail on the terrain.
function makeExpedition(scene, height, pointFor, reduced) {
  const standard = new THREE.Group()
  standard.name = 'Expedition standard'
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.19, 5, 6),
    new THREE.MeshLambertMaterial({ color: 0xe9cd82 }),
  )
  post.position.y = 2.5
  const cloth = new THREE.Shape()
  cloth.moveTo(0, 0)
  cloth.lineTo(2.7, -0.45)
  cloth.lineTo(2.1, -1)
  cloth.lineTo(2.7, -1.55)
  cloth.lineTo(0, -1.4)
  const banner = new THREE.Mesh(
    new THREE.ShapeGeometry(cloth),
    new THREE.MeshLambertMaterial({ color: 0xc85038, side: THREE.DoubleSide }),
  )
  banner.position.y = 4.9
  standard.add(post, banner)
  scene.add(standard)
  const line = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: 0xffe7a9, dashSize: 1.6, gapSize: 1 }),
  )
  scene.add(line)
  let title = '',
    route = [],
    origin,
    from,
    to,
    start = null
  standard.visible = line.visible = false
  function pointOnGround([x, z]) {
    return new THREE.Vector3(x, height(x, z) + 0.65, z)
  }
  function set(s, selected) {
    if (!s?.routeTitle || (!s.active && !s.completed)) {
      title = ''
      route = []
      start = null
      standard.visible = line.visible = false
      return
    }
    const points = s.charted.map(pointFor).filter(Boolean)
    if (s.routeTitle !== title || points.length < route.length || !origin) {
      origin = pointOnGround(points[0] || selected)
      to = points.length ? pointOnGround(points.at(-1)) : origin.clone()
      standard.position.copy(to)
      start = null
    } else if (points.length > route.length) {
      from = standard.position.clone()
      to = pointOnGround(points.at(-1))
      start = performance.now()
    }
    route = points
    title = s.routeTitle
    const vertices = [origin.clone()]
    for (const at of points) {
      const end = pointOnGround(at),
        a = vertices.at(-1).clone()
      const n = Math.max(1, Math.ceil(a.distanceTo(end) / 5))
      for (let i = 1; i <= n; i++) {
        const x = THREE.MathUtils.lerp(a.x, end.x, i / n),
          z = THREE.MathUtils.lerp(a.z, end.z, i / n)
        vertices.push(pointOnGround([x, z]))
      }
    }
    line.geometry.dispose()
    line.geometry = new THREE.BufferGeometry().setFromPoints(vertices)
    line.computeLineDistances()
    line.visible = vertices.length > 1
    standard.visible = true
  }
  function update(time, distance, yaw) {
    standard.scale.setScalar(clamp(distance / 185, 0.6, 9))
    standard.rotation.y = (yaw * Math.PI) / 180
    if (start === null) return false
    const t = reduced.matches ? 1 : clamp((time - start) / 750, 0, 1)
    standard.position.lerpVectors(from, to, t * t * (3 - 2 * t))
    standard.position.y = height(standard.position.x, standard.position.z) + 0.65
    if (t === 1) start = null
    return start !== null
  }
  return { set, update }
}

export function createWorldMap(
  container,
  {
    geo,
    provinceData,
    heritage,
    rivers,
    places = [],
    selected,
    troop,
    onTroopSelect,
    onSelect,
    onZoom,
    onView,
    onPlace,
    onLost,
  },
) {
  const canvas = document.createElement('canvas')
  canvas.className = 'atlas-canvas atlas-webgl'
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'region')
  canvas.setAttribute(
    'aria-label',
    '3D map of Thailand. Drag to pan, pinch or scroll to zoom, Q and E turn, R points north. Enter selects the center. Home returns to the national atlas and End fits all of Thailand.',
  )
  Object.assign(canvas.style, {
    width: '100%',
    height: '100%',
    display: 'block',
    touchAction: 'none',
    cursor: 'grab',
  })
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
    depth: true,
    stencil: false,
  })
  if (!context) throw new Error('WebGL 2 is unavailable')
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, alpha: false, antialias: true })
  } catch (error) {
    context.getExtension('WEBGL_lose_context')?.loseContext()
    throw error
  }
  const glInfo = context.getExtension('WEBGL_debug_renderer_info')
  const software =
    glInfo &&
    /swiftshader|llvmpipe|software rasterizer/i.test(
      context.getParameter(glInfo.UNMASKED_RENDERER_WEBGL),
    )
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const scene = new THREE.Scene()
  const village=createFestivalVillage(scene)
  let displayedVenue=null
  scene.background = new THREE.Color('#9abfc1')
  scene.fog = new THREE.Fog('#b4cdc3', 300, 920)
  const sky=new THREE.HemisphereLight(0xfff4d8, 0x819787, 1.63)
  const festiveLight=new THREE.PointLight(0xffd898,0,21,1.35)
  scene.add(sky,festiveLight)
  const sun = new THREE.DirectionalLight(0xffe4ba, 2.15)
  sun.position.set(-180, 265, -150)
  // Cache one directional shadow map around the current local scene. Moving the camera
  // does not move the sun; refresh the depth map only as a new neighborhood enters.
  sun.castShadow = true
  sun.shadow.mapSize.set(512, 512)
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.11
  sun.shadow.camera.near = 2
  sun.shadow.camera.far = 550
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = software ? THREE.BasicShadowMap : THREE.PCFShadowMap
  scene.add(sun.target)
  let shadowAnchor = null
  scene.add(sun)
  let terrain, props
  try {
    terrain = createWorldTerrain({ geo, provinceData, rivers })
    props = createWorldProps({ terrain, provinceData, heritage, rivers, places })
  } catch (error) {
    terrain?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
  scene.add(terrain.group, props.group)
  scene.updateMatrixWorld(true)
  const records = new Map(provinceData.map((p) => [p.id, p]))
  const pointFor = (id) => (records.has(id) ? district(records.get(id).capital) : null)
  const selectedRecord =
    provinceData.find((p) => [p.name, p.id, p.thai].includes(selected)) || records.get('10')
  let active = selectedRecord.id,
    lens = 'terrain',
    visitId = null,
    discovery = null,
    discoveryLanguage = 'en'
  const layers = { labels: true, grid: true, borders: true, relief: true, rivers: true, heritage: true, culture: true }
  const coarse = matchMedia('(pointer:coarse)').matches
  let width = 0,
    height = 0,
    frame = 0,
    ambientTimer = 0,
    ended = false,
    visible = true,
    stamp = '',
    zoomStamp = '',
    lastPose = '',
    lastView,
    lastDraw = 0
  let previousMove = 0,
    slowFrames = 0,
    ratio = 1,
    stillRatio = 1,
    interactiveRatio = 1,
    inputUntil = 0,
    camera,
    hitLabels = [],
    hoverProvince = null,
    lastAnswer = null,
    playing = false
  const labels = document.createElement('div')
  labels.className = 'world-label-layer'
  const tip = document.createElement('div')
  tip.className = 'world-hover-tip plaque-hover'
  tip.hidden = true
  labels.append(tip)
  container.append(canvas, labels)
  const culturePins=createCulturePins(container,places,onPlace)
  let fieldProgress=null, fieldRevision=0
  const cultureView=createCultureWorld(scene,createCultureField(places,provinceData,rivers),terrain.height)
  const troopOverlay = troop && createElephantOverlay(container, () => onTroopSelect(true))
  let troopModels
  const nationalLabels = createNationalLabels(labels, {
    provinceData, heritage, onActivate: p => onSelect(p.name, p.id),
    onInvalidate: () => { stamp = ''; schedule() },
  })
  const labelsById = new Map()
  const landmarkRecords = places.filter(place=>!place.activity).map((place) => ({ ...place, isPlace: true }))
  const heritageRecords = heritage.map((site) => ({
    id: 'unesco-' + site.id,
    name: site.name,
    coordinates: site.coordinates,
    site: true,
  }))
  const ranked = [...provinceData].sort((a, b) => b.population - a.population)
  const countryProminence = ['10', '50', '90', '40', '83', '30', '57', '65', '34', '84']
  function marked(p) {
    const key = (p.isPlace ? 'place-' : '') + p.id
    if (labelsById.has(key)) return labelsById.get(key)
    const el = document.createElement('span')
    el.className = 'world-map-label' + (p.isPlace || p.site ? ' world-site-label' : '')
    el.dataset.id = String(p.id)
    const label = document.createElement('span')
    label.textContent = p.name
    el.append(label)
    labels.append(el)
    const at = district(p.capital ?? p.coordinates)
    const entry = { el, at, p }
    labelsById.set(key, entry)
    return entry
  }
  function schedule() {
    clearTimeout(ambientTimer)
    ambientTimer = 0
    if (!ended && visible && !document.hidden && !frame) frame = requestAnimationFrame(draw)
  }
  function pick(x, y) {
    if (!camera) return null
    const ray = camera.ray(x, y)
    return ray.intersectObjects(terrain.pickMeshes, false)[0]?.point ?? null
  }
  function hitLabel(x, y) {
    return hitLabels.find((h) => x >= h.left && x <= h.right && y >= h.top && y <= h.bottom)?.p
  }
  function tap(x, y, keyboard = false) {
    if (troop && !playing && !visitId) {
      const { selected, steps } = troop.snapshot()
      if (!keyboard && steps !== null) {
        const label = hitLabel(x, y)
        const landmark = label?.isPlace ? label : culturePins.hit(x, y)
        if (landmark) { onPlace?.(landmark.id); return }
      }
      const elephant=!selected&&troopOverlay.hit(x,y)
      if (elephant) {
        onTroopSelect(elephant==='marker')
        return
      }
      if (selected) {
        const ground = pick(x, y)
        troop.command(ground && terrain.hexAt(ground.x, ground.z))
        schedule()
        return
      }
    }
    const badge = hitLabel(x, y)
    if (badge?.isPlace) {
      onPlace?.(badge.id)
      return
    }
    const culture=!keyboard&&!badge&&culturePins.hit(x,y)
    if(culture){onPlace?.(culture.id);return}
    const ground = pick(x, y)
    let id = badge && !badge.site ? badge.id : ground && terrain.provinceAt(ground.x, ground.z)
    if (badge?.site) {
      const [sx, sz] = district(badge.coordinates)
      id = terrain.provinceAt(sx, sz)
    }
    if (!id || !records.has(String(id))) return
    id = String(id)
    const now = performance.now()
    if (playing && lastAnswer?.id === id && now - lastAnswer.time < 330) return
    lastAnswer = { id, time: now }
    onSelect(records.get(id).name, id)
    if (ground && !badge) terrain.setSelected(id, ground)
    schedule()
  }
  function setHoverProvince(id) {
    if (id === hoverProvince) return
    hoverProvince = id
    if (!lastView || lastView.displayZoom <= countryPlaqueZoom || !layers.labels) return
    if (frame) stamp = ''
    else layout(lastView)
  }
  function hover(x, y, keepPriority) {
    if (x == null || y == null || !camera || document.querySelector('dialog[open]')) {
      if (!keepPriority) setHoverProvince(null)
      tip.hidden = true
      return
    }
    const badge = hitLabel(x, y)
    if (badge && !badge.site && !badge.isPlace) {
      setHoverProvince(badge.id)
      showMapTip(tip, provinceTooltip(badge), x, y, width, height)
      return
    }
    const pt = pick(x, y)
    if (!pt) {
      setHoverProvince(null)
      tip.hidden = true
      return
    }
    const coordinates = badge?.capital ?? badge?.coordinates,
      data = coordinates ? terrain.sample(...district(coordinates)) : terrain.sample(pt.x, pt.z),
      province = (badge && records.get(badge.id)) || records.get(String(data.provinceId ?? terrain.provinceAt(pt.x, pt.z)))
    setHoverProvince(province?.id ?? null)
    const name = badge?.name || province?.name
    if (!name) {
      tip.hidden = true
      return
    }
    const cover = data.cover
    const surface = !data.land
      ? 'Water'
      : cover >= 1 && cover <= 6
        ? 'Forest'
        : cover === 12
          ? 'Paddy'
          : cover === 11 || cover === 13
            ? 'Cropland'
            : cover === 18
              ? 'Built-up land'
              : 'Terrain'
    const definition = lensDefinitions.find(item => item.key === lens)
    const detail = lens !== 'terrain' && province
      ? definition.title + ' · ' + formatMetric(lens, metricValue(province, lens), true)
      : surface + ' · ' + Math.round(data.elevation).toLocaleString() + ' m'
    const text = name + ' · ' + detail
    if (tip.textContent !== text) tip.textContent = text
    tip.style.left = clamp(x + 14, 5, Math.max(5, width - 200)) + 'px'
    tip.style.top = clamp(y + 15, 5, height - 34) + 'px'
    tip.hidden = false
  }
  camera = createWorldCamera(canvas, {
    geo,
    pick,
    groundHeight: terrain.height,
    onTap: tap,
    onHover: hover,
    invalidate: schedule,
    reduced,
  })
  const expedition = makeExpedition(scene, terrain.height, pointFor, reduced)
  function projectGeographic(lon, lat, offset = 0) {
    const [x, z] = district([lon, lat])
    return camera.project(x, terrain.height(x, z) + offset, z)
  }
  function drawTroop(time, view) {
    if (!troop) return 0
    const state = troop.snapshot(time)
    const [x, z] = district(state.point)
    const ground = terrain.height(x, z)
    const basis=camera.camera.matrixWorld.elements
    const halfHex=tileRadius*Math.sqrt(3)/2
    const left=camera.project(x-halfHex*basis[0],ground,z-halfHex*basis[2])
    const right=camera.project(x+halfHex*basis[0],ground,z+halfHex*basis[2])
    const projectedSize=Math.abs(right.x-left.x)
    const showMarker = view.fittingCountry || projectedSize < 44
    const enabled = !playing && !visitId
    const point = troopOverlay.update(state, point => projectGeographic(...point, .55), showMarker,
      enabled, projectedSize * .47, lastPose)
    const near = enabled && point.visible && !showMarker
    if (near && !troopModels) {
      troopModels = createElephantModels()
      scene.add(troopModels.root)
    }
    if (troopModels) troopModels.root.visible = near
    const animate = !hideElephantsWithDialog() && !reduced.matches
    if (near) {
      troopModels.root.position.set(x, ground, z)
      troopModels.root.rotation.y = state.heading
      const cos = Math.cos(state.heading), sin = Math.sin(state.heading)
      troopModels.update(state, time, !animate,
        (dx, dz) => (terrain.height(x + (dx*cos+dz*sin)*elephantFormationScale,
          z + (dz*cos-dx*sin)*elephantFormationScale) - ground) / elephantFormationScale)
    }
    return animate && near ? 34 : state.moving ? 130 : 0
  }
  function drawCulture(time,view,key,inMotion) {
    const show=layers.culture
    const country=view.displayZoom<=countryPlaqueZoom
    const troopSelected=troop?.snapshot(time).selected
    const pins=show&&!visitId&&!playing&&!troopSelected
    const elephant=troopOverlay?.markerBounds()
    const badges=country?nationalLabels.pinObstacles():hitLabels
    culturePins.update({progress:fieldProgress,key:[fieldRevision,key,pins,country,discoveryLanguage,elephant?.left,elephant?.top].join(','),show:pins,country,
      language:discoveryLanguage,width,height,project:p=>projectGeographic(...p),blocked:elephant?[...badges,elephant]:badges})
    const level=!show||country||view.distance>235?0:view.distance<135?2:1
    if(!level){cultureView.clear();return false}
    const still=reduced.matches||hideElephantsWithDialog()
    const cadence=fieldProgress?.venue?66:135
    const tick=still?0:Math.floor(time/cadence)
    cultureView.paint({center:view.center,level,coarse,visitId,moving:inMotion,time:tick*cadence/1000,fieldProgress,
      visible:(x,z,margin)=>{
        const point=camera.project(x,terrain.height(x,z)+margin*.15,z)
        return point.visible || point.x>=-80&&point.x<=width+80&&point.y>=-70&&point.y<=height+80
      }},[key,tick,level,visitId,inMotion,fieldRevision].join(','))
    return !still&&cultureView.stats().count>0
  }
  function layout(view) {
    // Keep the country lettering for the fitted silhouette. A small zoom reveals the
    // regional nameplates even on tall displays before the individual tiles get large.
    if (view.displayZoom <= countryPlaqueZoom) {
      for (const e of labelsById.values()) if (!e.el.hidden) e.el.hidden = true
      hitLabels = nationalLabels.layout({
        marker:troopOverlay?.markerBounds(),itinerary:fieldProgress?.itinerary,
        width, height, project: ([lon,lat], offset) => projectGeographic(lon,lat,offset),
        active, lens, layers, discovery, discoveryLanguage, places: landmarkRecords,
        picked: document.body.dataset.provincePicked === 'true',
      })
      return
    }
    const hidden = new Set(labelsById.values()),
      occupied = []
    const candidates = []
    if (layers.heritage && view.distance < 670) candidates.push(...heritageRecords)
    if (discovery) candidates.unshift(...landmarkRecords.filter((p) => discovery.has(p.id)))
    else if (view.distance < 320 && layers.heritage)
      candidates.unshift(...landmarkRecords.filter((p) => p.model))
    if (visitId) {
      // The visitor chip already names the inspected temple. Clear city banners from
      // its silhouette while the camera is close enough to read architectural details.
      if (view.distance < 105) candidates.length = 0
      else candidates.unshift(landmarkRecords.find((p) => p.id === visitId))
    }
    const seen = new Set()
    const cap = Math.min(22, Math.max(5, width / 92))
    for (const p of candidates) {
      if (!p || seen.has(p) || occupied.length >= cap) continue
      seen.add(p)
      const e = marked(p)
      const model = p.model ? props.getLandmark?.(p.id) : null
      // A city banner is a marker, while an inspected building needs an unobstructed silhouette.
      const py =
        terrain.height(...e.at) +
        (model ? (model.height ?? 8) + 0.8 : Math.min(6, view.distance * 0.012))
      const projected = camera.project(e.at[0], py, e.at[1])
      if (!projected.visible) continue
      const title = p.isPlace && discoveryLanguage === 'th' ? p.nameTh : p.name
      if (e.el.firstChild.textContent !== title) e.el.firstChild.textContent = title
      const labelW = Math.min(158, Math.max(48, title.length * 6.4 + 20)),
        labelH = 22
      const x = projected.x,
        y = projected.y - 3
      const r = { left: x - labelW / 2, right: x + labelW / 2, top: y - labelH, bottom: y, p }
      if (r.left < 2 || r.right > width - 2 || r.top < 4 || r.bottom > height - 4) continue
      if (
        occupied.some(
          (o) =>
            r.left < o.right + 5 &&
            r.right + 5 > o.left &&
            r.top < o.bottom + 4 &&
            r.bottom + 4 > o.top,
        )
      )
        continue
      occupied.push(r)
      hidden.delete(e)
      e.el.hidden = false
      e.el.style.left = x.toFixed(1) + 'px'
      e.el.style.top = y.toFixed(1) + 'px'
      e.el.dataset.selected = String(visitId ? p.id === visitId : p.id === active)
    }
    hidden.forEach((e) => {
      e.el.hidden = true
    })
    // Nodes created after the hidden set snapshot must also start off when culled.
    for (const e of labelsById.values()) if (!occupied.some((h) => h.p === e.p)) e.el.hidden = true
    const points = []
    if (layers.labels && !(visitId && view.distance < 105)) {
      const order = new Set([records.get(active), ...countryProminence.map(id => records.get(id)), ...ranked])
      const basis = camera.camera.matrixWorld.elements
      const eye = camera.camera.matrixWorldInverse.elements
      for (const p of order) {
        if (!p) continue
        const [x,z] = district(p.capital)
        const y = terrain.height(x,z)
        const anchor = camera.project(x,y,z)
        const depth = -(eye[2]*x + eye[6]*y + eye[10]*z + eye[14])
        if (!anchor.visible || depth >= scene.fog.far) continue
        // Camera-right is horizontal even while orbiting. Both samples share a depth.
        const edge = camera.project(x + tileRadius*basis[0], y, z + tileRadius*basis[2])
        const radius = Math.hypot(edge.x - anchor.x, edge.y - anchor.y)
        const roof = layers.relief && props.settlementRoof(p.id)
        const point = roof ? camera.project(roof.peak.x, roof.peak.y, roof.peak.z) : anchor
        if (!point.visible) continue
        let buildingBounds
        if (roof && radius > detailTileRadius) {
          // The top of a temple is its real spire. The upper corners of a
          // bounding box would float above the sloping roof when orbiting.
          const silhouette = [point, ...roof.footprint.map(v => camera.project(v.x, v.y, v.z))]
          buildingBounds = {
            left: Math.min(...silhouette.map(c => c.x)), right: Math.max(...silhouette.map(c => c.x)),
            top: Math.min(...silhouette.map(c => c.y)), bottom: Math.max(...silhouette.map(c => c.y)),
          }
        }
        points.push({p, x: point.x, y: buildingBounds?.top ?? point.y, radius, buildingBounds})
      }
    }
    const reserved = discovery || visitId ? occupied : []
    const plaques = nationalLabels.local({
      width, height, points, reserved, active, hovered: hoverProvince,
      picked: document.body.dataset.provincePicked === 'true',
    })
    const visibleSites = occupied.filter(site => {
      if (!plaques.some(r => r.left < site.right && r.right > site.left && r.top < site.bottom && r.bottom > site.top)) return true
      marked(site.p).el.hidden = true
      return false
    })
    hitLabels = [...plaques, ...visibleSites]
  }
  function resize() {
    if (ended || !container.clientWidth || !container.clientHeight) return
    width = container.clientWidth
    height = container.clientHeight
    const pixelBudget=software?1350000:coarse?1900000:3200000
    ratio = Math.min(devicePixelRatio || 1, coarse ? 1.68 : 1.75, Math.sqrt(pixelBudget / (width * height)))
    stillRatio = ratio
    interactiveRatio = Math.min(
      stillRatio,
      software ? Math.sqrt(225000 / (width * height)) : stillRatio,
    )
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.setSize(width, height)
    stamp = ''
    schedule()
  }
  const tierAt = distance => distance > 1150 ? 'Country' : distance > 250 ? 'Region' : 'Local'
  function draw(t) {
    frame = 0
    if (ended || !visible || document.hidden) return
    const moving = camera.step(t),
      view = camera.getState()
    lastView = view
    scene.fog.near = Math.max(100, view.distance * 1.55)
    scene.fog.far = Math.max(440, view.distance * 4.7)
    const key = [...view.center, view.pitch, view.yaw, view.distance, width, height].join(',')
    const changed = key !== lastPose
    if (changed && previousMove && t - previousMove < 1800) {
      slowFrames = t - previousMove > 47 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (slowFrames >= 3 && interactiveRatio > 0.46) {
        interactiveRatio = Math.max(0.45, interactiveRatio * 0.75)
        slowFrames = 0
      }
    }
    if (changed && lastPose) inputUntil = t + 190
    const inMotion = moving || t < inputUntil
    const venue=visitId&&fieldProgress?.venue?.id===visitId?fieldProgress.venue:null
    const atFestival=!!venue&&view.distance<146
    // Keep the fine work legible even on a standard-density monitor.
    const quality=atFestival&&!software?Math.min(Math.max(stillRatio,1.25),Math.sqrt(3360000/(width*height))):stillRatio
    const targetRatio = inMotion ? interactiveRatio : quality
    if (Math.abs(targetRatio - ratio) > 0.01) {
      ratio = targetRatio
      renderer.setPixelRatio(ratio)
    }
    previousMove = changed ? t : 0
    lastPose = key
    const troopDelay = drawTroop(t, view)
    const marker=troopOverlay?.markerBounds()
    const layoutKey = [key, active, lens, visitId, fieldProgress?.itinerary?.next, marker?.left, marker?.top, document.body.dataset.provincePicked, layers.labels, layers.heritage].join(';')
    if (layoutKey !== stamp) {
      onView?.({
        ...view,
        selected: active,
        lens,
        layers: { ...layers },
        renderer: 'webgl',
        tier: tierAt(view.distance),
      })
      layout(view)
      stamp = layoutKey
    }
    if (view.displayZoom !== zoomStamp) {
      onZoom?.(view.displayZoom)
      zoomStamp = view.displayZoom
    }
    const dusk=atFestival&&venue.night
    const floor=atFestival?festivalHeight(venue,terrain.height):0
    sky.color.setHex(dusk?0x91adff:0xfff4d8)
    sky.groundColor.setHex(dusk?0x6868a3:0x819787)
    sky.intensity=dusk?.78:1.63
    sun.color.setHex(dusk?0x8ebaff:0xffe4ba)
    sun.intensity=dusk?1.12:2.15
    festiveLight.intensity=atFestival?(dusk?43:9):0
    festiveLight.distance=dusk?10.5:14
    if(atFestival){
      festiveLight.position.set(venue.x,floor+4.68,venue.z+.83)
      scene.fog.near=view.distance+2
      scene.fog.far=view.distance+22
    }
    const haze=dusk?0x213856:atFestival?0x9ac9b5:0xb4cdc3
    scene.fog.color.setHex(haze)
    scene.background.setHex(atFestival?haze:0x9abfc1)
    const params = {
      ...view,venue,
      time: reduced.matches ? 0 : t / 1000,
      reduced: reduced.matches,
      camera: camera.camera,
      moving: inMotion,
      software: !!software,
    }
    terrain.group.visible=props.group.visible=!atFestival
    village.update(atFestival?venue:null,floor,params.time)
    if(!atFestival){
      terrain.update(params)
      props.update(params)
    }
    const flagMoving = expedition.update(t, view.distance, view.yaw)
    const cultureMoving=drawCulture(t,view,key,inMotion)
    if(atFestival&&fieldProgress.mali){
      const {x,y,z}=fieldProgress.mali
      const head=camera.project(venue.x+x,floor+y+1.18,venue.z+z)
      const foot=camera.project(venue.x+x,floor+y,venue.z+z)
      fieldProgress.aim?.((head.x+foot.x)/2,(head.y+foot.y)/2,Math.abs(head.y-foot.y)*1.28)
    }
    const [cx, cz] = atFestival?[venue.x,venue.z]:district(view.center)
    const extent = atFestival?13:view.distance < 105 ? 46 : 106
    const local = view.distance < 240
    sun.castShadow = local
    if (
      local &&
      (!shadowAnchor ||
        shadowAnchor.extent !== extent ||
        Math.hypot(cx - shadowAnchor.x, cz - shadowAnchor.z) > extent * 0.32)
    ) {
      shadowAnchor = { x: cx, z: cz, extent }
      const y = atFestival?floor:terrain.height(cx, cz)
      sun.target.position.set(cx, y, cz)
      sun.position.set(cx - 106, y + 156, cz + (atFestival?79:-92))
      Object.assign(sun.shadow.camera, { left: -extent, right: extent, bottom: -extent, top: extent })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
    }
    if (!local) shadowAnchor = null
    if (atFestival&&!inMotion) renderer.shadowMap.needsUpdate=true
    renderer.render(scene, camera.camera)
    displayedVenue=atFestival?venue:null
    lastDraw = t
    if (!canvas.dataset.ready) {
      canvas.dataset.ready = 'true'
      performance.mark('thaiciv-world-ready')
    }
    if (moving || flagMoving) schedule()
    else if (troopDelay) ambientTimer = setTimeout(schedule, troopDelay)
    else if (inMotion) ambientTimer = setTimeout(schedule, 210)
    else if (cultureMoving) ambientTimer = setTimeout(schedule, venue?60:120)
    else if (!reduced.matches && !document.querySelector('dialog[open]'))
      ambientTimer = setTimeout(schedule, view.distance > 1100 ? 390 : 100)
  }
  function select(id, options = {}) {
    const p = records.get(String(id)) || provinceData.find((p) => p.name === id)
    if (!p) return
    active = p.id
    terrain.setSelected(document.body.dataset.provincePicked === 'true' ? active : null)
    if (options.focus) camera.flyTo(...p.capital, true)
    stamp = ''
    schedule()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  const dialogs = new MutationObserver(() => { stamp = ''; schedule() })
  dialogs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open', 'aria-expanded'] })
  for (const el of document.querySelectorAll('#mission-strip, #minimap-panel, .discover-visit')) {
    dialogs.observe(el, { attributes: true, attributeFilter: ['hidden'] })
  }
  function visibility() {
    visible = !document.hidden
    if (!visible) {
      cancelAnimationFrame(frame)
      clearTimeout(ambientTimer)
      frame = 0
      ambientTimer = 0
    } else schedule()
  }
  document.addEventListener('visibilitychange', visibility, { signal: listeners.signal })
  reduced.addEventListener('change', schedule, { signal: listeners.signal })
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      if (!ended) onLost?.()
    },
    { signal: listeners.signal },
  )
  for (const type of ['pointerdown', 'wheel', 'keydown']) {
    canvas.addEventListener(
      type,
      () => {
        inputUntil = performance.now() + 220
        schedule()
      },
      { passive: true, capture: true, signal: listeners.signal },
    )
  }
  resize()
  terrain.setSelected(null)
  terrain.ready?.then(schedule)
  return {
    kind: 'webgl',
    refreshTroop: schedule,
    select,
    focus: (id) => select(id, { focus: true }),
    getState() {
      const view = camera.getState()
      return { ...view, tier: tierAt(view.distance), selected: active, lens, layers: { ...layers } }
    },
    setPlaces(list, language = 'en') {
      discovery = list ? new Set(list.map((p) => p.id)) : null
      discoveryLanguage = language
      stamp = ''
      schedule()
    },
    setLens(name, range = null) {
      lens = name
      terrain.setLens(name, range)
      stamp = ''
      schedule()
    },
    setLayer(key, on) {
      if (!(key in layers)) return
      layers[key] = !!on
      terrain.setLayer(key, !!on)
      props.setLayer(key, !!on)
      stamp = ''
      schedule()
    },
    setExpedition(s) {
      playing = s.active
      if (!s.attempts) lastAnswer = null
      expedition.set(s, pointFor(active))
      schedule()
    },
    zoomBy: camera.zoomBy,
    flyTo: camera.flyTo,
    reset() {
      visitId = null
      terrain.setSelected(document.body.dataset.provincePicked === 'true' ? active : null)
      stamp = ''
      camera.reset()
    },
    fitCountry: camera.fitCountry,
    setFieldProgress(progress){fieldProgress=progress;fieldRevision++;schedule()},
    orbit: camera.orbit,
    north: camera.north,
    fitPlaces(list) {
      if (!list?.length) return
      const xs = list.map((p) => p.coordinates[0]),
        ys = list.map((p) => p.coordinates[1])
      const dx = (Math.max(...xs) - Math.min(...xs)) * LON,
        dz = (Math.max(...ys) - Math.min(...ys)) * 100
      const distance = Math.max(118, dx * 2.2 * Math.max(1, height / width), dz * 2.4)
      camera.visit(
        (Math.min(...xs) + Math.max(...xs)) / 2,
        (Math.min(...ys) + Math.max(...ys)) / 2,
        distance,
        0,
      )
    },
    setGeographicView(view,place) {
      visitId = place?.id ?? null
      if (!view?.center) return
      if (view.fittingCountry) {
        camera.fitCountry()
        return
      }
      const [x, z] = district(view.center)
      const current = camera.getState()
      const national = view.tier === 'Country' && view.displayZoom > 0
      const distance = national ? current.distance * current.displayZoom / view.displayZoom : 154 / (view.zoom || 1)
      camera.restore({
        focus: [x, terrain.height(x, z), z],
        pitch: Number.isFinite(view.pitch) ? view.pitch : national ? 79 : 35,
        yaw: Number.isFinite(view.yaw) ? view.yaw : 0,
        distance,
        fitting: false,
      })
    },
    capture: camera.capture,
    restore(pose,place) {
      visitId = place?.id ?? null
      terrain.setSelected(!place && document.body.dataset.provincePicked === 'true' ? active : null)
      stamp = ''
      camera.restore(pose)
    },
    visit(place,frame) {
      visitId = place.id
      tip.hidden = true
      stamp = ''
      terrain.setSelected(null)
      const landmark = props.getLandmark?.(place.id)
      const center=place.activity ? cultureGeo(...cultureAnchor(place)) : place.coordinates
      if(frame){
        const venue=fieldProgress?.venue
        const room=Math.min(frame.width,frame.height*1.58)
        const distance=Math.max(24,15.3*height/Math.max(100,room)*1.48)
        const lift=venue?festivalHeight(venue,terrain.height)-terrain.height(venue.x,venue.z):0
        camera.visit(...center,distance,1.32+lift,{pitch:frame.pitch??34,yaw:frame.yaw??-16,frame})
        return
      }
      camera.visit(
        ...center,
        landmark ? Math.max(42, landmark.radius * 4.1, (landmark.radius * 2.65 * height) / width) : place.activity ? (place.provincialKind ? Math.max(34, 26 * height / width) : 47) : 115,
        landmark ? landmark.height * 0.39 : place.provincialKind === 'landmark' ? 1.8 : 1,
        place.activity==='barges'?{pitch:59,yaw:-21}:undefined,
      )
    },
    async festivalPhoto(venue){
      // Render directly into a print-size buffer. Copy before the WebGL
      // drawing buffer is cleared, without enabling preserveDrawingBuffer.
      const start=performance.now()
      while(displayedVenue!==venue){
        if(ended||fieldProgress?.venue!==venue||performance.now()-start>4500)throw Error('Festival view changed')
        await new Promise(requestAnimationFrame)
      }
      const shot=document.createElement('canvas')
      shot.width=1600
      shot.height=1000
      const lens=new THREE.PerspectiveCamera(38,1.6,.6,120)
      const yaw=(venue.camera?.yaw??-16)*Math.PI/180
      const pitch=(venue.camera?.pitch??34)*Math.PI/180
      const distance=21.6/(venue.camera?.zoom??1)
      const along=distance*Math.cos(pitch)
      const y=festivalHeight(venue,terrain.height)+1.42
      lens.position.set(venue.x+along*Math.sin(yaw),y+distance*Math.sin(pitch),venue.z+along*Math.cos(yaw))
      lens.lookAt(venue.x,y,venue.z)
      const {near,far}=scene.fog
      try{
        scene.fog.near=distance+2
        scene.fog.far=distance+22
        renderer.setDrawingBufferSize(1600,1000,1)
        renderer.render(scene,lens)
        shot.getContext('2d').drawImage(canvas,0,0)
      }finally{
        scene.fog.near=near
        scene.fog.far=far
        renderer.setDrawingBufferSize(width,height,ratio)
        renderer.render(scene,camera.camera)
      }
      return shot
    },
    diagnostics() {
      const v = camera.getState(),
        at = pointFor(active),
        y = terrain.height(...at)
      return {
        ...v,
        renderer: 'WebGL2',
        camera: camera.camera.type,
        webglVersion: context.getParameter(context.VERSION),
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometry: renderer.info.memory.geometries,
        buffer: [canvas.width, canvas.height],
        frameTime: lastDraw,
        active,
        visitId,
        culture:cultureView.stats(),
        zoomTier: v.distance > 1150 ? 'country' : v.distance > 250 ? 'regional' : 'local',
        logicalHex: terrain.hexAt?.(...at),
        reliefProbe: {
          base: camera.project(at[0], y, at[1]),
          peak: camera.project(at[0], y + 10, at[1]),
        },
      }
    },
    projectGeographic,
    groundAt(x, y) {
      const pt = pick(x, y)
      return pt ? [100 + pt.x / LON, 15 - pt.z / 100, pt.y] : null
    },
    projectWorld(lon, lat, alt) {
      const [x, z] = district([lon, lat])
      return camera.project(x, alt, z)
    },
    destroy() {
      ended = true
      listeners.abort()
      dialogs.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(ambientTimer)
      nationalLabels.destroy()
      troopOverlay?.destroy()
      culturePins.destroy()
      cultureView.dispose()
      village.dispose()
      camera.destroy()
      terrain.dispose()
      props.dispose()
      scene.traverse((o) => {
        o.geometry?.dispose()
        if (o.material)
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      renderer.dispose()
      renderer.forceContextLoss()
      labels.remove()
      canvas.remove()
    },
  }
}
