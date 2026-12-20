import { gameFile } from './game-files.js'
import {createLensScale, metricValue} from './atlas-metrics.js'
import { countryBoundary, fitShape, fitViewport, observeFitHud } from './country-fit.js'
import { approachZoom } from './zoom-motion.js'
import { provinceTooltip, showMapTip } from './province-plaques.js'
import { countryPlaqueZoom, createNationalLabels, detailTileRadius } from './national-labels.js'
import { NATIONAL_ART } from './national-art.js'
import { createMapMotion } from './map-motion.js'
import { createCanvasElephants, createElephantOverlay, hideElephantsWithDialog } from './elephant-visuals.js'
import { hexFor } from './elephant-grid.js'
import { createCultureField, cultureAnchor, cultureGeo } from './culture-scenes.js'
import { createCultureCanvas } from './culture-canvas.js'
import { createCulturePins } from './culture-pins.js'
import { heritageCity } from './heritage-cities.js'
import { drawHeritageCity } from './heritage-city-sprites.js'
import { createTerrainTileCache } from './canvas-terrain-cache.js'
import { BAKED_BOUNDS, TERRAIN_TILE_SIZE as TILE, compileGeometry, paintTerrainTile } from './landscape.js'
import { RADIUS as tileRadius, artReady, clamp, makeWorld, piece, polygon, project, unproject } from './terrain.js'
const majorCities = [
  '10',
  '50',
  '30',
  '40',
  '90',
  '83',
  '65',
  '57',
  '84',
  '71',
  '80',
  '34',
  '41',
  '20',
  '14',
  '60',
  '22',
  '77',
  '58',
  '64',
]
const countryLabels = [
  ['MYANMAR', 96.63, 17.17, -0.2],
  ['LAOS', 104.45, 18.9, -0.18],
  ['CAMBODIA', 104.67, 12.5, 0.02],
  ['VIETNAM', 108.08, 15.0, -0.5],
  ['MALAYSIA', 102.15, 4.55, 0],
  ['THAILAND', 101.48, 15.75, -0.04],
]
const seaLabels = [
  ['Gulf of Thailand', 101.4, 10.65, -0.16],
  ['Andaman Sea', 96.85, 10.95, -0.32],
  ['South China Sea', 111.25, 10.0, -0.2],
]
const overlap = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]
const contains = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]
const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/^th-/, '')
    .replace(/[^a-z0-9ก-๙]/g, '')
export function createMap(
  container,
  {
    geo,
    provinceData = [],
    heritage = [],
    rivers: riverLines = [],
    places = [],
    selected = 'Bangkok',
    troop,
    onTroopSelect,
    onSelect = () => {},
    onZoom = () => {},
    onView = () => {},
    onHover = () => {},
    onPlace = () => {},
  } = {},
) {
  if (!geo?.provinces?.length) throw new Error('Province boundaries are required to draw the atlas.')
  const canvas = document.createElement('canvas')
  canvas.className = 'atlas-canvas'
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'region')
  canvas.setAttribute(
    'aria-label',
    'Interactive Thailand map. Drag to move. Arrow keys pan, plus and minus zoom, Home resets, End fits Thailand, and Enter selects the center. You can also select provinces in the province index.',
  )
  Object.assign(canvas.style, {
    width: '100%',
    height: '100%',
    display: 'block',
    touchAction: 'none',
    cursor: 'grab',
  })
  container.append(canvas)
  const ctx = canvas.getContext('2d', { alpha: false })
  const hitCtx = document.createElement('canvas').getContext('2d')
  const world = makeWorld(geo)
  const { hexSurfaceAt } = world
  let national = true
  const projectSurface = (p) => (national ? project(p) : world.projectSurface(p))
  function compileViews(geometry) {
    const local = compileGeometry(geometry, world.projectSurface),
      country = compileGeometry(geometry, project)
    return { local, country, ...country }
  }
  const records = Array.isArray(provinceData) ? provinceData : (provinceData.provinces ?? [])
  const meta = new Map(records.map((p) => [normalize(p.id), p]))
  const provinces = geo.provinces.map((p) => {
    const stats = meta.get(normalize(p.id)) ?? {}
    const capital = Array.isArray(stats.capital) ? stats.capital : p.center
    return { ...p, ...stats, capital, ...compileViews(p.geometry) }
  })
  const lookup = new Map()
  for (const p of provinces)
    for (const k of [
      p.id,
      p.iso,
      p.name,
      p.nameTh,
      p.thai,
      geo.provinces.find((g) => g.id === p.id)?.name,
    ])
      if (k) lookup.set(normalize(k), p)
  const countries = geo.countries.map((c) => ({ ...c, ...compileViews(c.geometry) }))
  const thailand = countries.find((c) => c.code === 'THA' || c.name === 'Thailand')
  const [westEdge, southEdge, eastEdge, northEdge] = geo.extent ?? [88, -1, 116, 27]
  const coverage = [...project([westEdge, northEdge]), ...project([eastEdge, southEdge])]
  const nationalStretch = Math.sin((79 * Math.PI) / 180) / 0.5
  const perimeter = countryBoundary(geo).map((p) => {
    const [x, y] = project(p)
    return [x, y * nationalStretch]
  })
  let fittingCountry = true,
    countryFrame,
    viewportSignature = ''
  const sites = Array.isArray(heritage) ? heritage : (heritage.sites ?? [])
  const rivers = riverLines.map(line => ({
    rank: line.rank,
    ...compileViews({ type: 'LineString', coordinates: line.points }),
  }))
  let active = lookup.get(normalize(selected)) ?? lookup.get('10') ?? provinces[0],
    lens = 'terrain'
  let hovered = null,
    pendingHover = null,
    hoverFrame = 0,
    labelHits = [],
    labelStamp = '',
    cachedLabels = null
  const layers = { labels: true, grid: true, borders: true, relief: true, rivers: true, heritage: true, culture: true }
  const numericColors = new Map()
  const tileScene = {
    world, countries: countries.map(country => country.local), thailand: thailand?.local,
    rivers: rivers.map(river => ({ ...river.local, rank: river.rank })),
  }
  const tiles = createTerrainTileCache({
    geo,
    rivers: riverLines,
    onUpdate: schedule,
    paint: (job, tileLayers) => paintTerrainTile(document.createElement('canvas'), job, {
      ...tileScene, layers: tileLayers,
    }),
  })
  const state = { cx: 0, cy: 0, zoom: 1, w: 0, h: 0, base: 1, scale: 1, dpr: 1 }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const touchViewport = matchMedia('(pointer: coarse)')
  let lastPaintZoom, lastZoomFrame = 0, slowZoomFrames = 0, softZoom = false, sharpenTimer = 0
  const motion = createMapMotion(container, reduced)
  const troopOverlay = troop && createElephantOverlay(container, () => onTroopSelect(true))
  const drawElephants = troopOverlay && createCanvasElephants(troopOverlay.root)
  let troopTimer = 0
  const cultureView=createCultureCanvas(container,createCultureField(places,provinceData,riverLines))
  const culturePins=createCulturePins(container,places,onPlace)
  let cultureTimer=0, fieldProgress=null, fieldRevision=0, workshopFrame
  const nationalLabels = createNationalLabels(container, {
    provinceData: provinces, heritage: sites, onActivate: p => choose(p, true), onInvalidate: updatePlaques,
  })
  const tip = document.createElement('div')
  tip.className = 'world-hover-tip plaque-hover'
  tip.hidden = true
  container.append(tip)
  let discoveryLanguage = 'en',
    nationalHits = [],
    nationalLabelStamp = ''
  let visitMarker = null,
    discoverPlaces = []
  let selectionPoint = null,
    flight = null,
    gestureStart = null,
    viewStamp = ''
  let inExpedition = false,
    lastAttempt = null
  const pointers = new Map()
  let pointerDragged = false,
    pendingDrag = false,
    dragStart = null,
    frame = 0,
    destroyed = false
  const controller = new AbortController()
  const listen = (type, fn, options = {}) =>
    canvas.addEventListener(type, fn, { ...options, signal: controller.signal })
  const baked = new Image()
  baked.src = gameFile('./assets/world/overview.webp')
  baked
    .decode()
    .then(schedule)
    .catch(() => {})
  let sourcesReady = false

  const gridTile = document.createElement('canvas')
  const hexWidth = 22 * Math.sqrt(3)
  gridTile.width = Math.round(hexWidth * 3)
  gridTile.height = 99
  const gridCtx = gridTile.getContext('2d')
  gridCtx.setTransform(gridTile.width / hexWidth, 0, 0, 3, 0, 0)
  gridCtx.lineWidth = 0.7
  gridCtx.strokeStyle = 'rgba(44,65,49,.25)'
  gridCtx.beginPath()
  for (let r = -1; r <= 3; r++)
    for (let c = -1; c <= 1; c++) {
      const x = (c + (r & 1) / 2) * hexWidth,
        y = r * 16.5
      gridCtx.moveTo(x - hexWidth / 2, y - 5.5)
      gridCtx.lineTo(x, y - 11)
      gridCtx.lineTo(x + hexWidth / 2, y - 5.5)
      gridCtx.lineTo(x + hexWidth / 2, y + 5.5)
    }
  gridCtx.stroke()
  const gridPattern = ctx.createPattern(gridTile, 'repeat')
  gridPattern.setTransform(new DOMMatrix().scale(hexWidth / gridTile.width, 1 / 3))
  const nationalSheets = NATIONAL_ART.map(({ file, extent }, index) => {
    const image = new Image()
    const sheet={image,bounds:[...project([extent[0], extent[3]]), ...project([extent[2], extent[1]])]}
    image.src = gameFile(file)
    image
      .decode()
      .then(()=>{
        if(index){
          const layer=document.createElement('canvas')
          layer.width=image.naturalWidth
          layer.height=image.naturalHeight
          const ink=layer.getContext('2d')
          ink.drawImage(image,0,0)
          ink.globalCompositeOperation='destination-in'
          for(const [x,y] of [[layer.width,0],[0,layer.height]]){
            const fade=ink.createLinearGradient(0,0,x,y)
            for(const [stop,color] of [[0,'transparent'],[.055,'black'],[.945,'black'],[1,'transparent']])fade.addColorStop(stop,color)
            ink.fillStyle=fade
            ink.fillRect(0,0,layer.width,layer.height)
          }
          sheet.blend=layer
        }
        schedule()
      })
      .catch(() => {})
    return sheet
  })
  artReady.then(() => {
    sourcesReady = true
    if (!destroyed) schedule()
  })
  function isWaterAt(x, y) {
    return (
      contains(coverage, x, y) &&
      !countries.some((c) => contains(c.bounds, x, y) && hitCtx.isPointInPath(c.path, x, y))
    )
  }
  function measureCountry() {
    const viewport = fitViewport(canvas, state.w, state.h),
      key = JSON.stringify(viewport)
    if (key === viewportSignature) return false
    viewportSignature = key
    countryFrame = fitShape(perimeter, viewport)
    return true
  }
  function yScale(zoom) {
    const scale = state.base * zoom,
      fit = countryFrame?.scale ?? 0.45
    // At national scale the map is north-up. Move toward the regional
    // relief projection gradually, preserving gesture anchors at every scale.
    const t = 1 - clamp((scale / fit - 1.25) / 1.4, 0, 1)
    return scale * (1 + (nationalStretch - 1) * t * t * (3 - 2 * t))
  }
  function setGeometry() {
    state.scale = state.base * state.zoom
    state.ys = yScale(state.zoom)
    const atCountryScale = state.scale <= (countryFrame?.scale ?? 0.45) * 1.9
    if (national !== atCountryScale) {
      national = atCountryScale
      for (const shape of [...provinces, ...countries, ...rivers])
        Object.assign(shape, national ? shape.country : shape.local)
      selectionPoint = null
    }
    // At country fit the whole Thai extent is visible on any aspect ratio.
    // During exploration keep the center inside our downloaded geography.
    if (!fittingCountry) {
      const [left, top, right, bottom] = coverage
      const [west, north] = project([95, 21.5]),
        [east, south] = project([108, 4.8])
      const halfW = state.w / (2 * state.scale),
        halfH = state.h / (2 * state.ys)
      const minX = Math.max(west, left + halfW),
        maxX = Math.min(east, right - halfW)
      const minY = Math.max(north, top + halfH),
        maxY = Math.min(south, bottom - halfH)
      state.cx = clamp(state.cx, minX <= maxX ? minX : west, minX <= maxX ? maxX : east)
      state.cy = clamp(state.cy, minY <= maxY ? minY : north, minY <= maxY ? maxY : south)
    }
  }
  function worldAt(x, y) {
    return [state.cx + (x - state.w / 2) / state.scale, state.cy + (y - state.h / 2) / state.ys]
  }
  function screenAt(x, y) {
    return [(x - state.cx) * state.scale + state.w / 2, (y - state.cy) * state.ys + state.h / 2]
  }
  function schedule() {
    if (!frame && !destroyed) frame = requestAnimationFrame(render)
  }
  function countryZoom() {
    return countryFrame.scale / state.base
  }
  function resize() {
    const w = Math.round(container.clientWidth),
      h = Math.round(container.clientHeight),
      dpr=clamp(window.devicePixelRatio||1,1,2)
    if (!w || !h || destroyed) return
    if(w===state.w&&h===state.h&&dpr===state.dpr)return
    tiles.request(null)
    flight = null
    state.w = w
    state.h = h
    state.dpr = dpr
    state.base = w < 580 ? 1.42 : h < 470 ? 1.52 : 1.92
    measureCountry()
    state.minimumZoom = Math.min(countryZoom(), 0.55)
    state.zoom = Math.max(state.zoom, state.minimumZoom)
    canvas.width = Math.round(w * state.dpr)
    canvas.height = Math.round(h * state.dpr)
    if (fittingCountry) fitCountry(false)
    else {
      setGeometry()
      schedule()
    }
  }
  function moveCamera(x, y, zoom, duration = 350) {
    tiles.request(null)
    flight = null
    if (reduced.matches || duration <= 0) {
      state.cx = x
      state.cy = y
      state.zoom = zoom
      setGeometry()
    } else {
      flight = {
        x,
        y,
        zoom,
        fromX: state.cx,
        fromY: state.cy,
        fromZoom: state.zoom,
        start: performance.now(),
        duration,
      }
    }
    schedule()
  }
  function advanceFlight(time) {
    if (!flight) return
    const f = flight
    if (f.anchor) {
      state.zoom = reduced.matches ? f.zoom : approachZoom(state.zoom, f.zoom, time - f.zoomTime)
      f.zoomTime = time
      const { world, x, y } = f.anchor,
        s = state.base * state.zoom
      state.cx = world[0] - (x - state.w / 2) / s
      state.cy = world[1] - (y - state.h / 2) / yScale(state.zoom)
    } else {
      const t = reduced.matches ? 1 : clamp((time - f.start) / f.duration, 0, 1)
      const ease = 1 - (1 - t) ** 3
      state.zoom = f.fromZoom * (f.zoom / f.fromZoom) ** ease
      state.cx = f.fromX + (f.x - f.fromX) * ease
      state.cy = f.fromY + (f.y - f.fromY) * ease
      if (t === 1) flight = null
    }
    if (f.anchor && state.zoom === f.zoom) flight = null
    setGeometry()
    if (flight) schedule()
  }
  function fitCountry(animate = true) {
    if (!state.w || !state.h) return
    measureCountry()
    fittingCountry = true
    const { scale, x, y } = countryFrame
    moveCamera(
      (state.w / 2 - x) / scale,
      (state.h / 2 - y) / (scale * nationalStretch),
      countryZoom(),
      animate ? 360 : 0,
    )
  }
  function reset() {
    visitMarker = null
    fitCountry()
  }
  function flyTo(lon, lat, focused = false) {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return
    fittingCountry = false
    const [x, y] = focused ? world.projectSurface([lon, lat]) : projectSurface([lon, lat])
    const zoom = focused ? Math.max(1, state.zoom) : state.zoom
    moveCamera(x, y, zoom, focused ? 0 : 440)
  }
  function zoomBy(factor, x = state.w / 2, y = state.h / 2) {
    if (!Number.isFinite(factor) || factor <= 0) return
    const previous = flight?.anchor ? flight : null
    const target = previous?.zoom ?? state.zoom
    const zoom = clamp(target * factor, state.minimumZoom, 4)
    if (zoom === target) return
    tiles.request(null)
    clearHover()
    fittingCountry = false
    const anchor = previous?.anchor.x === x && previous.anchor.y === y
      ? previous.anchor
      : { world: worldAt(x, y), x, y }
    flight = { zoom, anchor, zoomTime: previous?.zoomTime ?? performance.now() }
    if (reduced.matches) advanceFlight(Infinity)
    schedule()
  }
  function drawTerrainSheet(image, bounds, view) {
    const [left, top, right, bottom] = bounds
    const x = Math.max(left, view[0]), y = Math.max(top, view[1])
    const w = Math.min(right, view[2]) - x, h = Math.min(bottom, view[3]) - y
    if (w <= 0 || h <= 0) return
    const sx = (image.naturalWidth || image.width) / (right - left)
    const sy = (image.naturalHeight || image.height) / (bottom - top)
    // Limit the scaled blit to the visible part of a country-sized image.
    ctx.drawImage(image, (x - left) * sx, (y - top) * sy, w * sx, h * sy, x, y, w, h)
  }
  function paintTerrain(view) {
    if (national && nationalSheets.some((sheet) => sheet.image.complete && sheet.image.naturalWidth)) {
      ctx.fillStyle = '#244652'
      ctx.fillRect(view[0], view[1], view[2] - view[0], view[3] - view[1])
      for (const { image, blend, bounds } of nationalSheets) {
        if (image.complete && image.naturalWidth) drawTerrainSheet(blend || image, bounds, view)
      }
      if (layers.grid && thailand) {
        ctx.fillStyle = gridPattern
        ctx.fill(thailand.path)
      }
      if (layers.rivers)
        for (const river of rivers) {
          if (!overlap(view, river.bounds)) continue
          ctx.lineWidth = (river.rank < 5 ? 1 : 0.55) / state.scale
          ctx.strokeStyle = river.rank < 5 ? '#689ba4' : '#759b9e'
          ctx.stroke(river.path)
        }
      return
    }
    const scale = state.scale * state.dpr
    const res = scale > 7 ? 4.0 : scale > 2.2 ? 2.6 : scale > 1.3 ? 1.85 : scale > 0.8 ? 1.2 : 0.7
    ctx.fillStyle = '#44534f'
    ctx.fillRect(view[0], view[1], view[2] - view[0], view[3] - view[1])
    ctx.save()
    ctx.beginPath()
    ctx.rect(coverage[0], coverage[1], coverage[2] - coverage[0], coverage[3] - coverage[1])
    ctx.clip()
    const bakedDefault =
      layers.grid && layers.relief && layers.rivers && baked.complete && baked.naturalWidth
    const [bl, bt, br, bb] = BAKED_BOUNDS
    // Country overview is rendered once from this same terrain by tools/bake-world.py.
    // The geographic vectors, statistical lenses, sites and selection are still live.
    if (bakedDefault) drawTerrainSheet(baked, BAKED_BOUNDS, view)
    if (!bakedDefault || view[0] < bl || view[1] < bt || view[2] > br || view[3] > bb) {
      ctx.save()
      const uncovered = new Path2D()
      uncovered.rect(view[0], view[1], view[2] - view[0], view[3] - view[1])
      if (bakedDefault) uncovered.rect(bl, bt, br - bl, bb - bt)
      ctx.clip(uncovered, 'evenodd')
      ctx.fillStyle = '#397f88'
      ctx.fillRect(...view.slice(0, 2), view[2] - view[0], view[3] - view[1])
      ctx.fillStyle = '#98ab74'
      for (const c of countries) if (overlap(c.bounds, view)) ctx.fill(c.path)
      ctx.restore()
    }
    if (!sourcesReady || (bakedDefault && (fittingCountry || state.scale <= 0.92))) {
      ctx.restore()
      return
    }
    const refine = !flight && !pointers.size && !softZoom
    let nearest, nearestDistance = Infinity
    const c0 = Math.floor(Math.max(view[0], coverage[0]) / TILE),
      c1 = Math.floor(Math.min(view[2], coverage[2]) / TILE)
    const r0 = Math.floor(Math.max(view[1], coverage[1]) / TILE),
      r1 = Math.floor(Math.min(view[3], coverage[3]) / TILE)
    for (let row = r0; row <= r1; row++)
      for (let col = c0; col <= c1; col++) {
        const prefix = col + ',' + row + ','
        const key = prefix + res
        let tile = tiles.get(key)
        if (!tile) {
          if (refine) {
            const distance = (col + 0.5 - state.cx / TILE) ** 2 + (row + 0.5 - state.cy / TILE) ** 2
            if (distance < nearestDistance) {
              nearestDistance = distance
              nearest = { col, row, res, key }
            }
          }
          // Keep the best cached tile on screen while the next resolution renders.
          for (const candidate of [4, 2.6, 1.85, 1.2, 0.7]) {
            if (candidate === res) continue
            tile = tiles.get(prefix + candidate)
            if (tile) break
          }
        }
        if (!tile) continue
        const pad = TILE / (tile.width - 2)
        ctx.drawImage(tile, col * TILE - pad, row * TILE - pad, TILE + 2 * pad, TILE + 2 * pad)
      }
    ctx.restore()
    return nearest
  }
  function setLens(name, range = null) {
    const aliases = { economy: 'gpp', economic: 'gpp', people: 'population', land: 'terrain' }
    lens = aliases[name] ?? name
    numericColors.clear()
    if (lens !== 'terrain') {
      const scale = createLensScale(provinces, lens, range)
      for (const province of provinces) numericColors.set(province.id, scale.color(metricValue(province, lens)))
    }
    schedule()
  }
  function geography(view) {
    const s = state.scale
    if (lens !== 'terrain') {
      ctx.save()
      ctx.globalAlpha = 0.79
      for (const p of provinces)
        if (overlap(view, p.bounds)) {
          ctx.fillStyle = numericColors.get(p.id) ?? '#969a90'
          ctx.fill(p.path)
        }
      ctx.restore()
    }
    if (layers.borders) {
      ctx.strokeStyle = 'rgba(53,71,44,.51)'
      ctx.lineWidth = 0.53 / s
      for (const p of provinces) if (overlap(p.bounds, view)) ctx.stroke(p.path)
      for (const country of countries)
        if (country !== thailand && overlap(country.bounds, view)) {
          ctx.strokeStyle = 'rgba(61,73,62,.42)'
          ctx.lineWidth = 0.72 / s
          ctx.stroke(country.path)
        }
      if (thailand) {
        ctx.lineWidth = 2.55 / s
        ctx.strokeStyle = 'rgba(60,78,46,.6)'
        ctx.stroke(thailand.path)
        ctx.lineWidth = 1.1 / s
        ctx.strokeStyle = '#e7d7a0'
        ctx.stroke(thailand.path)
      }
    }
    function highlight(p, selected) {
      if (!p?.bounds || !overlap(p.bounds, view)) return
      ctx.fillStyle = selected ? 'rgba(255,219,106,.16)' : 'rgba(252,246,181,.20)'
      ctx.fill(p.path)
      ctx.strokeStyle = selected ? '#554c2d' : '#a18f55'
      ctx.lineWidth = (selected ? 2.8 : 1.9) / s
      ctx.stroke(p.path)
      ctx.strokeStyle = selected ? '#ffe49a' : '#f3dda2'
      ctx.lineWidth = (selected ? 1.5 : 1) / s
      ctx.stroke(p.path)
    }
    if (!national || document.body.dataset.provincePicked === 'true') highlight(active, true)
    if (hovered !== active) highlight(hovered, false)
  }
  function placeName(text, lon, lat, angle, sea) {
    const [x, y] = screenAt(...projectSurface([lon, lat]))
    if (x < -50 || x > state.w + 50 || y < 2 || y > state.h + 10) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (sea) {
      ctx.font = `italic ${clamp(16 * state.zoom ** 0.2, 14, 20)}px Georgia,serif`
      ctx.fillStyle = '#e7e6c6'
      ctx.shadowColor = '#245a63'
      ctx.shadowBlur = 3
      ctx.fillText(text, 0, 0)
    } else {
      ctx.font = `500 ${clamp(13 * state.zoom ** 0.22, 11, 16)}px Georgia,serif`
      const tracked = text.split('').join('\u2009')
      ctx.strokeStyle = text === 'THAILAND' ? 'rgba(203,205,156,.70)' : 'rgba(179,189,164,.60)'
      ctx.lineWidth = 2.4
      ctx.strokeText(tracked, 0, 0)
      ctx.fillStyle = text === 'THAILAND' ? '#4b573a' : '#526453'
      ctx.fillText(tracked, 0, 0)
    }
    ctx.restore()
  }
  function labelState() {
    return [
      state.w,
      state.h,
      state.scale,
      state.cx,
      state.cy,
      active.id,
      document.body.dataset.provincePicked,
      hovered?.id,
      visitMarker?.id,
      discoverPlaces.map(p => p.id).join('-'),
      layers.labels,
      layers.relief,
      layers.heritage,
    ].join(',')
  }
  function layoutLabels() {
    const key = labelState()
    if (labelStamp === key && cachedLabels) return cachedLabels
    labelStamp = key
    labelHits = []
    const scale = state.scale
    const onScreen = (x, y) => x > -60 && x < state.w + 60 && y > -8 && y < state.h + 90
    const visibleSites = layers.heritage
      ? sites
          .map((site) => {
            const at = projectSurface(site.coordinates),
              [x, y] = screenAt(...at)
            return { site, at, x, y }
          })
          .filter((p) => onScreen(p.x, p.y))
      : []
    // Keep a few settlements as genuine pieces on the board; add names as space permits.
    const ordered = [...new Set([active, ...majorCities.map(id => lookup.get(id)), ...provinces])].filter(Boolean)
    const objects = []
    const points = []
    const occupied = []
    for (const p of ordered) {
      const chosen = p === active,
        [x, y] = screenAt(...projectSurface(p.capital ?? p.center))
      if (!onScreen(x, y)) continue
      const plan = heritageCity(p.id)
      const size = p.id === '10' ? clamp(66 * scale, 33, 158)
        : plan ? clamp(38 * scale, 20, 108)
          : chosen ? clamp(25 * scale, 23, 60) : clamp(14 * scale, 9, 35)
      const sprite = p.id === '22' ? 'market' : Number(p.id) % 3 === 0 ? 'wat' : 'quarter'
      const cluster = plan
        ? [x - size * .5, y - size * .50, x + size * .5, y + size * .18]
        : [x - size * .38, y - size * .68, x + size * .38, y + 3]
      const visible = chosen || !occupied.some(b => overlap(b, cluster))
      if (layers.labels && !visitMarker) {
        const roof = visible && layers.relief
        points.push({
          p, x, y: roof ? cluster[1] : y - 3, radius: tileRadius * scale,
          buildingBounds: roof ? {left: cluster[0], top: cluster[1], right: cluster[2], bottom: cluster[3]} : null,
        })
      }
      if (!visible) continue
      occupied.push(cluster)
      objects.push({ x, y, size, sprite, plan })
      labelHits.push({ p, bounds: cluster })
    }
    const markers = []
    for (const { site, at, x, y } of visibleSites) {
      const sz = scale > 1 ? 7 : 5.25
      const pos = [x - sz, y - 2 * sz, x + sz, y]
      // At Ayutthaya the clickable heritage pennant sits beside the settlement.
      const delta = occupied.some((b) => overlap(b, pos)) ? 15 : 0
      const cx = x + delta,
        cy = y - sz * 1.4
      markers.push({ site, cx, cy, sz })
      const box = [cx - sz, cy - sz, cx + sz, cy + sz],
        p = provinceAt(...at)
      if (p) labelHits.unshift({ p, site, bounds: box })
    }
    const reserved = markers.map(({ cx, cy, sz }) => ({
      left: cx - sz, right: cx + sz, top: cy - sz, bottom: cy + sz,
    }))
    for (const place of discoverPlaces) {
      const [x, y] = screenAt(...projectSurface(place.coordinates))
      reserved.push({ left: x - 13, right: x + 13, top: y - 28, bottom: y + 2 })
    }
    const badges = nationalLabels.local({
      width: state.w, height: state.h,
      points, reserved, active: active.id, hovered: hovered?.id,
      picked: document.body.dataset.provincePicked === 'true',
    })
    labelHits.unshift(...badges.map(r => ({
      p: r.p, badge: true, bounds: [r.left, r.top, r.right, r.bottom],
    })))
    cachedLabels = { objects, markers }
    return cachedLabels
  }
  function countryPlaques() {
    return national && state.zoom / countryZoom() <= countryPlaqueZoom
  }
  function renderNationalLabels() {
    const marker=troopOverlay?.markerBounds()
    const picked = document.body.dataset.provincePicked === 'true'
    const key =
      labelState() +
      ',' +
      lens +
      ',' +
      picked +
      ',' +
      discoveryLanguage +
      ',' +
      discoverPlaces.map((p) => p.id).join('-') + ',' + marker?.left + ',' + marker?.top + ',' + fieldProgress?.itinerary?.next
    if (key === nationalLabelStamp) return
    nationalLabelStamp = key
    labelStamp = ''
    labelHits = []
    nationalHits = nationalLabels.layout({
      marker,itinerary:fieldProgress?.itinerary,
      width: state.w,
      height: state.h,
      active,
      lens,
      layers,
      picked,
      discovery: discoverPlaces.length ? new Set(discoverPlaces.map((p) => p.id)) : null,
      discoveryLanguage,
      places: discoverPlaces,
      project: ([lon, lat]) => {
        const [x, y] = screenAt(...project([lon, lat]))
        return { x, y, visible: x >= 0 && y >= 0 && x <= state.w && y <= state.h }
      },
    })
  }
  function drawLabels() {
    const { objects, markers } = layoutLabels(),
      scale = state.scale
    if (layers.labels) {
      if (scale < 1.55) for (const item of countryLabels) placeName(...item, false)
      for (const item of seaLabels) placeName(...item, true)
    }
    for (const obj of objects.sort((a, b) => a.y - b.y)) {
      if (layers.relief) {
        ctx.fillStyle = 'rgba(50,64,34,.30)'
        ctx.beginPath()
        ctx.ellipse(
          obj.x + obj.size * 0.12,
          obj.y,
          obj.size * 0.43,
          obj.size * 0.1,
          -0.12,
          0,
          Math.PI * 2,
        )
        ctx.fill()
        const { x, y, size, sprite, plan } = obj
        if (plan) drawHeritageCity(ctx, x, y, size, plan)
        else {
          if (scale > 1.4)
            piece(
              ctx,
              sprite === 'market' ? 'palms' : 'village',
              x - size * 0.32,
              y - size * 0.06,
              size * 0.7,
            )
          piece(ctx, sprite, x, y, size)
        }
      } else {
        ctx.beginPath()
        ctx.arc(obj.x, obj.y, 3.5, 0, Math.PI * 2)
        ctx.fillStyle = '#f2d892'
        ctx.fill()
        ctx.strokeStyle = '#335447'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
    for (const { site, cx, cy, sz } of markers) {
      ctx.save()
      ctx.translate(cx, cy)
      polygon(
        ctx,
        [
          [0, -sz],
          [sz, 0],
          [0, sz],
          [-sz, 0],
        ],
        site.category === 'Natural' ? '#315f49' : '#8a5537',
      )
      ctx.strokeStyle = '#f4d996'
      ctx.lineWidth = 0.95
      ctx.stroke()
      if (site.category === 'Natural') {
        polygon(
          ctx,
          [
            [-sz * 0.5, sz * 0.28],
            [0, -sz * 0.5],
            [sz * 0.5, sz * 0.28],
          ],
          '#e7db9d',
        )
      } else {
        ctx.strokeStyle = '#ffdf9e'
        ctx.lineWidth = 1.15
        ctx.beginPath()
        ctx.moveTo(-sz * 0.46, sz * 0.28)
        ctx.lineTo(sz * 0.46, sz * 0.28)
        ctx.moveTo(-sz * 0.31, 0)
        ctx.lineTo(0, -sz * 0.43)
        ctx.lineTo(sz * 0.31, 0)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  function renderingRatio(time) {
    if (!touchViewport.matches || state.dpr <= 1.25) return state.dpr
    if (lastPaintZoom !== state.zoom) {
      const gap = time - lastZoomFrame
      slowZoomFrames = lastZoomFrame && gap > 25 && gap < 120 ? slowZoomFrames + 1 : 0
      if (slowZoomFrames >= 2) softZoom = true
      lastZoomFrame = time
      lastPaintZoom = state.zoom
    } else if (time - lastZoomFrame >= 120) {
      slowZoomFrames = 0
      softZoom = false
    }
    if (softZoom && !sharpenTimer) {
      sharpenTimer = setTimeout(() => {
        sharpenTimer = 0
        schedule()
      }, Math.max(1, 120 - (time - lastZoomFrame)))
    }
    return softZoom ? 1.25 : state.dpr
  }
  function render(time) {
    frame = 0
    applyDrag()
    advanceFlight(time)
    if (!state.w || !state.h) return
    const { scale: s, cx, cy, w, h } = state
    const dpr = renderingRatio(time)
    const pixelsWide = Math.round(w * dpr), pixelsHigh = Math.round(h * dpr)
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide
      canvas.height = pixelsHigh
    }
    ctx.setTransform(
      dpr * s,
      0,
      0,
      dpr * state.ys,
      (w / 2 - cx * s) * dpr,
      (h / 2 - cy * state.ys) * dpr,
    )
    const view = [...worldAt(0, 0), ...worldAt(w, h)]
    tiles.request(paintTerrain(view), layers)
    geography(view)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const spatial = [w, h, state.zoom, state.cx, state.cy, active.id].join(',')
    if (spatial !== viewStamp) {
      viewStamp = spatial
      onZoom(state.zoom / countryZoom())
      onView(getState())
    }
    paintTroop(time)
    if (countryPlaques()) renderNationalLabels()
    else {
      nationalLabelStamp = ''
      drawLabels()
    }
    for (const place of visitMarker ? [visitMarker] : countryPlaques() ? [] : discoverPlaces) {
      const [x,y]=screenAt(...projectSurface(place.coordinates))
      ctx.save();ctx.translate(x,y);ctx.fillStyle='#a14e34';ctx.strokeStyle='#ffe8a4';ctx.lineWidth=1.5
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-16,-17,-12,-26,0,-26)
      ctx.bezierCurveTo(12,-26,16,-17,0,0);ctx.fill();ctx.stroke()
      ctx.fillStyle='#fff0c7';ctx.beginPath();ctx.arc(0,-17,3.5,0,2*Math.PI);ctx.fill();ctx.restore()
    }
    const point = selectionPoint ?? projectSurface(active.capital ?? active.center)
    motion.render({
      width: w,
      height: h,
      worldAt,
      screenAt,
      scale: s,
      isWaterAt,
      terrain: Math.abs(state.ys - state.scale) < 0.001 && lens === 'terrain',
      selection: national ? null : hexSurfaceAt(...point),
      badges: labelHits.filter((mark) => mark.badge).map((mark) => mark.bounds),
    })
    paintCulture(time)
  }
  function paintCulture(time=performance.now()) {
    if(document.hidden||destroyed) return
    clearTimeout(cultureTimer)
    const show=layers.culture, country=countryPlaques()
    const level=!show||national||state.scale<1.02?0:state.scale>=1.75?2:1
    const {w:width,h:height,scale}=state
    const center=unproject([state.cx,state.cy])
    const project=(x,z)=>{
      const [sx,sy]=screenAt(...projectSurface(cultureGeo(x,z)))
      return {x:sx,y:sy,visible:sx>=-50&&sx<=width+50&&sy>=-60&&sy<=height+65}
    }
    const pins=show&&!inExpedition&&!visitMarker&&!troop?.snapshot(time).selected
    const elephant=troopOverlay?.markerBounds()
    const badges=country?nationalLabels.pinObstacles():labelHits.filter(item=>item.badge).map(({bounds:b})=>({left:b[0],top:b[1],right:b[2],bottom:b[3]}))
    culturePins.update({progress:fieldProgress,key:[fieldRevision,viewStamp,pins,country,discoveryLanguage,labelStamp,nationalLabelStamp,elephant?.left,elephant?.top].join(','),
      show:pins,country,blocked:elephant?[...badges,elephant]:badges,
      width,height,language:discoveryLanguage,project:point=>{
        const [x,y]=screenAt(...projectSurface(point))
        return {x,y,visible:x>=0&&x<=width&&y>=0&&y<=height}
      }})
    const still=reduced.matches||hideElephantsWithDialog()
    const cadence=fieldProgress?.venue?66:135
    const tick=still||!level?0:Math.floor(time/cadence)
    const moving=Boolean(flight||pointers.size)
    cultureView.paint({center,level,coarse:touchViewport.matches,visitId:visitMarker?.id,
      time:tick*cadence/1000,moving,fieldProgress,visible:(x,z)=>project(x,z).visible},
      [viewStamp,tick,level,visitMarker?.id,moving,fieldRevision].join(','),{width,height,scale,project,frame:workshopFrame})
    if(!still&&cultureView.stats().count)cultureTimer=setTimeout(paintCulture,cadence)
  }
  function paintTroop(time = performance.now()) {
    if (!troop || document.hidden || destroyed) return
    clearTimeout(troopTimer)
    const unit = troop.snapshot(time)
    const size = state.scale*tileRadius*Math.sqrt(3)
    const showMarker = countryPlaques() || size < 44
    const enabled = !inExpedition && !visitMarker
    const point = troopOverlay.update(unit, point => {
      const [x, y] = screenAt(...projectSurface(point))
      return { x, y, visible: x >= 0 && y >= 0 && x <= state.w && y <= state.h }
    }, showMarker, enabled, size * .47, viewStamp)
    const near = enabled && point.visible && !showMarker
    const animate = !reduced.matches && !hideElephantsWithDialog()
    drawElephants({ ...point, visible: near }, size, unit, time, !animate)
    if (unit.moving || (near && animate))
      troopTimer = setTimeout(paintTroop, near && animate ? 34 : 130)
  }
  function troopTap(x, y, keyboard = false) {
    if (!troop || inExpedition || visitMarker) return false
    const { selected, steps } = troop.snapshot()
    if (!keyboard && steps !== null) {
      const landmark = culturePins.hit(x, y) || hit(x, y).place
      if (landmark) { onPlace(landmark.id); return true }
    }
    const elephant=!selected&&troopOverlay.hit(x,y)
    if (elephant) {
      onTroopSelect(elephant==='marker')
      return true
    }
    if (!selected) return false
    const point = worldAt(x, y)
    troop.command(national ? hexFor(...unproject(point)) : hexSurfaceAt(...point))
    return true
  }
  document.addEventListener('visibilitychange', schedule, { signal: controller.signal })
  reduced.addEventListener('change', schedule, { signal: controller.signal })
  const animationDialogs = new MutationObserver(() => {paintTroop();paintCulture()})
  animationDialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  function provinceAt(x, y) {
    return provinces.find((p) => contains(p.bounds, x, y) && hitCtx.isPointInPath(p.path, x, y)) ?? null
  }
  function hit(x, y) {
    // Recenter or keyboard pan can precede the next paint, especially with
    // reduced motion. Hit-test the same label layout as the current camera.
    if (countryPlaques()) {
      renderNationalLabels()
      const badge = nationalHits.find(
        (b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom,
      )?.p
      if (badge?.isPlace) return { place: badge }
      if (badge?.site) {
        const point = project(badge.coordinates)
        return { p: provinceAt(...point), site: badge, point }
      }
      if (badge) return { p: lookup.get(normalize(badge.id)), badge: true, point: project(badge.capital) }
      const point = worldAt(x, y)
      return { p: provinceAt(...point), point }
    }
    for(const place of discoverPlaces){
      const [px,py]=screenAt(...projectSurface(place.coordinates))
      if(Math.abs(px-x)<13 && y>py-28 && y<py+2)return {place}
    }
    if (labelStamp !== labelState()) layoutLabels()
    const marker = labelHits.find((m) => contains(m.bounds, x, y))
    if (marker)
      return {
        p: marker.p, site: marker.site, badge: marker.badge,
        point: projectSurface(marker.site?.coordinates ?? marker.p.capital ?? marker.p.center),
      }
    const point = worldAt(x, y)
    return { p: provinceAt(...point), point }
  }
  function choose(p, notify = false, center = false, point = null) {
    if (!p) return
    if (point || p !== active || center || !selectionPoint)
      selectionPoint = point ?? projectSurface(p.capital ?? p.center)
    active = p
    clearHover()
    if (center) flyTo(...(p.capital ?? p.center), true)
    schedule()
    if (notify) onSelect(p.name, p.id)
  }
  function cursor(e) {
    const rect = canvas.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  function gesture() {
    const [a, b] = pointers.values()
    if (!a) return null
    return b
      ? { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, distance: Math.hypot(a[0] - b[0], a[1] - b[1]) }
      : { x: a[0], y: a[1], distance: 0 }
  }
  function startGesture() {
    const g = gesture()
    gestureStart = g && { ...g, world: worldAt(g.x, g.y), zoom: state.zoom }
  }
  function clearHover(keepPriority = false) {
    cancelAnimationFrame(hoverFrame)
    hoverFrame = 0
    tip.hidden = true
    if (keepPriority || !hovered) return
    hovered = null
    onHover(null)
    schedule()
  }
  function refreshHover() {
    hoverFrame = 0
    const { p, place, site, badge } = hit(...pendingHover)
    const target = place || site || p || null
    if (target !== hovered) {
      hovered = target
      onHover(target?.name ?? null)
      schedule()
    }
    if (target) showMapTip(tip, badge ? provinceTooltip(p) : target.name, ...pendingHover, state.w, state.h)
    else tip.hidden = true
    canvas.style.cursor = target ? 'pointer' : 'grab'
  }
  listen('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    tiles.request(null)
    applyDrag()
    flight = null
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    const xy = cursor(e)
    if (!pointers.size) {
      dragStart = xy
      pointerDragged = false
    } else {
      pointerDragged = true
    }
    pointers.set(e.pointerId, xy)
    startGesture()
    clearHover(true)
    canvas.style.cursor = 'grabbing'
    schedule()
  })
  listen('pointermove', (e) => {
    const xy = cursor(e)
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'touch' || pointers.size) return
      pendingHover = xy
      if (!hoverFrame) hoverFrame = requestAnimationFrame(refreshHover)
      return
    }
    pointers.set(e.pointerId, xy)
    if (
      dragStart &&
      Math.hypot(xy[0] - dragStart[0], xy[1] - dragStart[1]) > (e.pointerType === 'touch' ? 8 : 4)
    )
      pointerDragged = true
    if (!pointerDragged || !gestureStart) return
    pendingDrag = true
    schedule()
  })
  function applyDrag() {
    if (!pendingDrag) return
    pendingDrag = false
    hovered = null
    fittingCountry = false
    const g = gesture(),
      start = gestureStart
    if (g.distance > 0 && start.distance > 1)
      state.zoom = clamp((start.zoom * g.distance) / start.distance, state.minimumZoom, 4)
    const scale = state.base * state.zoom
    // Preserve the original world point under the changing touch midpoint,
    // even when Chrome reports each finger in a separate pointermove.
    state.cx = start.world[0] - (g.x - state.w / 2) / scale
    state.cy = start.world[1] - (g.y - state.h / 2) / yScale(state.zoom)
    setGeometry()
  }
  function release(e, cancelled) {
    if (!pointers.has(e.pointerId)) return
    const xy = cursor(e)
    const withinTap =
      dragStart &&
      Math.hypot(xy[0] - dragStart[0], xy[1] - dragStart[1]) <= (e.pointerType === 'touch' ? 8 : 4)
    if (!cancelled && (pointerDragged || !withinTap)) {
      pointerDragged = true
      pointers.set(e.pointerId, xy)
      pendingDrag = true
    }
    applyDrag()
    if (!cancelled && pointers.size === 1 && !pointerDragged && withinTap && !troopTap(...xy)) {
      const culture=culturePins.hit(...xy)
      const { p, point, place } = culture?{place:culture}:hit(...xy),
        time = performance.now()
      const sameTap =
        inExpedition &&
        lastAttempt?.id === p?.id &&
        lastAttempt?.type === e.pointerType &&
        time - lastAttempt.time < 400 &&
        Math.hypot(xy[0] - lastAttempt.xy[0], xy[1] - lastAttempt.xy[1]) < 12
      if(place)onPlace(place.id)
      else if (!sameTap && p) {
        if (inExpedition) lastAttempt = { id: p.id, type: e.pointerType, time, xy }
        choose(p, true, false, point)
      }
    }
    pointers.delete(e.pointerId)
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    startGesture()
    canvas.style.cursor = pointers.size ? 'grabbing' : 'grab'
    schedule()
  }
  listen('pointerup', (e) => release(e, false))
  listen('pointercancel', (e) => release(e, true))
  listen('lostpointercapture', (e) => release(e, true))
  listen('pointerleave', () => {
    if (pointers.size) return
    clearHover()
  })
  listen(
    'wheel',
    (e) => {
      e.preventDefault()
      const [x, y] = cursor(e)
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? state.h : 1)
      zoomBy(Math.exp(-clamp(pixels, -250, 250) * 0.0024), x, y)
    },
    { passive: false },
  )
  listen('dblclick', (e) => {
    if (e.sourceCapabilities?.firesTouchEvents) return
    e.preventDefault()
    zoomBy(1.45, ...cursor(e))
  })
  listen('keydown', (e) => {
    const k = e.key
    if (
      ![
        '+',
        '=',
        '-',
        'Home',
        'End',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Enter',
      ].includes(k)
    )
      return
    e.preventDefault()
    if (k === '+' || k === '=') zoomBy(1.28)
    else if (k === '-') zoomBy(1 / 1.28)
    else if (k === 'Home') reset()
    else if (k === 'End') fitCountry()
    else if (k === 'Enter') {
      if (e.repeat || troopTap(state.w / 2, state.h / 2, true)) return
      const { p, point, place } = hit(state.w / 2, state.h / 2)
      if(place)onPlace(place.id)
      else choose(p, true, false, point)
    } else {
      tiles.request(null)
      fittingCountry = false
      flight = null
      const step = (e.shiftKey ? 140 : 54) / state.scale
      state.cx += (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0) * step
      state.cy += ((k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0) * step * state.scale) / state.ys
      setGeometry()
      schedule()
    }
  })
  function getState() {
    const [west, north] = unproject(worldAt(0, 0))
    const [east, south] = unproject(worldAt(state.w, state.h))
    return {
      bounds: [west, south, east, north],
      fittingCountry,
      tier: national ? 'Country' : tileRadius * state.scale > detailTileRadius ? 'Local' : 'Region',
      selected: active?.id,
      zoom: state.zoom,
      displayZoom: state.zoom / countryZoom(),
      center: unproject([state.cx, state.cy]),
      lens,
      layers: { ...layers },
    }
  }
  function updatePlaques() {
    labelStamp = nationalLabelStamp = ''
    schedule()
  }
  const hudObserver = observeFitHud(canvas, () => {
    updatePlaques()
    if (fittingCountry && state.w && measureCountry()) fitCountry(false)
  })
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()
  return {
    kind: 'canvas',
    refreshTroop: schedule,
    setFieldProgress(progress){fieldProgress=progress;fieldRevision++;schedule()},
    festivalPhoto:venue=>cultureView.festivalPhoto(venue),
    projectGeographic(lon, lat) {
      const [x, y] = screenAt(...projectSurface([lon, lat]))
      return { x, y, visible: x >= 0 && y >= 0 && x <= state.w && y <= state.h }
    },
    setPlaces(list, language = 'en') {
      discoverPlaces = (list || []).filter(place=>!place.activity)
      discoveryLanguage = language
      schedule()
    },
    fitPlaces(list) {
      if(!list?.length)return
      const pts=list.map(p=>projectSurface(p.coordinates))
      const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
      const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...ys),south=Math.max(...ys)
      const fit=Math.min(state.w*.6/Math.max(80,east-west),state.h*.65/Math.max(45,south-north))/state.base
      fittingCountry=false;moveCamera((west+east)/2,(north+south)/2,clamp(fit,state.minimumZoom,1.6),320)
    },
    setGeographicView(view,place) {
      visitMarker = place ?? null
      if (!view?.center) return
      if (view.fittingCountry) { fitCountry(false); return }
      fittingCountry = false
      const atCountry = view.tier === 'Country' || view.distance > 1150
      const requestedZoom = atCountry && Number.isFinite(view.displayZoom)
        ? countryZoom() * view.displayZoom : (view.zoom || 1)
      const zoom = clamp(requestedZoom, state.minimumZoom, 4)
      const projectAtDestination = state.base * zoom <= countryFrame.scale * 1.9 ? project : world.projectSurface
      const [x,y] = projectAtDestination(view.center)
      moveCamera(x,y,zoom,260)
    },
    capture() { return {cx:state.cx,cy:state.cy,zoom:state.zoom,fittingCountry} },
    restore(saved,place) {
      visitMarker = place ?? null
      if (!saved || ![saved.cx,saved.cy,saved.zoom].every(Number.isFinite)) return
      if (saved.fittingCountry) { fitCountry(); return }
      fittingCountry = false
      moveCamera(saved.cx,saved.cy,saved.zoom,380)
    },
    visit(place,frame) {
      workshopFrame=frame
      visitMarker = place
      const point=place.activity?cultureGeo(...cultureAnchor(place)):place.coordinates
      const [x,y] = world.projectSurface(point)
      fittingCountry = false
      const zoom=frame?4:place.activity?Math.max(3.15,state.zoom):Math.max(1.5,state.zoom)
      const dx=frame?frame.dx/(state.base*zoom):0
      const dy=frame?(frame.dy+12)/yScale(zoom):0
      moveCamera(x-dx,y-dy,zoom,400)
    },
    select(name, options = {}) {
      choose(lookup.get(normalize(name)), false, options.focus === true)
    },
    focus(name) {
      choose(lookup.get(normalize(name)), false, true)
    },
    zoomBy,
    flyTo,
    setExpedition(s) {
      inExpedition = s.active
      if (!s.active || !s.attempts) lastAttempt = null
      const pointFor = (id) => {
        const p = lookup.get(normalize(id))
        return p && projectSurface(p.capital ?? p.center)
      }
      motion.setExpedition(s, pointFor, pointFor(active.id))
      schedule()
    },
    reset,
    fitCountry,
    setLens,
    setLayer(key, enabled) {
      if (!(key in layers) || layers[key] === Boolean(enabled)) return
      layers[key] = Boolean(enabled)
      if (key === 'relief' || key === 'grid' || key === 'rivers') tiles.clear()
      schedule()
    },
    getState,
    diagnostics:()=>({renderer:'Canvas2D',culture:cultureView.stats(),visitId:visitMarker?.id}),
    destroy() {
      destroyed = true
      hudObserver.disconnect()
      observer.disconnect()
      controller.abort()
      cancelAnimationFrame(frame)
      cancelAnimationFrame(hoverFrame)
      clearTimeout(sharpenTimer)
      clearTimeout(troopTimer)
      clearTimeout(cultureTimer)
      animationDialogs.disconnect()
      cultureView.destroy()
      culturePins.destroy()
      tiles.destroy()
      motion.destroy()
      troopOverlay?.destroy()
      nationalLabels.destroy()
      tip.remove()
      canvas.remove()
    },
  }
}
