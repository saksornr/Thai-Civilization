// Local equirectangular map in hundredths of a degree at 15°N.
// The regular hexes have centers about 25 km apart. Terrain is sampled at their centers.
const DEG_X = 100 * Math.cos((15 * Math.PI) / 180)
const RADIUS = 13
const HEX_WIDTH = RADIUS * Math.sqrt(3)
const ROW_HEIGHT = RADIUS * 1.5
const TILE = 280
const RAMP = ['#d9ce8b', '#b4c17a', '#7ba375', '#4d846b', '#2d625a']
const landPalettes = {
  low: ['#b4b977', '#c1c181', '#afba76', '#b5ba71', '#bfc078', '#b9bd7b', '#b0b977'],
  upland: ['#98ac71', '#9aab6b', '#a1af72', '#a8b176', '#94aa72', '#90a56e'],
  hill: ['#7b995f', '#83a167', '#89a367', '#80985f', '#8c9e68', '#8a9d66'],
  mountain: ['#a39e80', '#989480', '#a5a186', '#989c7d', '#979680', '#8d987a'],
  outerLow: ['#929e81', '#939e83', '#9ba588', '#94a185', '#8b9980', '#a1a78b'],
  outerHigh: ['#828d76', '#89927c', '#909780', '#86927b', '#838d79', '#8c947d']
}
const hexCorners = Array.from({ length: 6 }, (_, i) => {
  const angle = ((i * 60 - 90) * Math.PI) / 180
  return [Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS]
})
const majorCities = ['10', '50', '30', '40', '90', '83', '65', '57', '84', '71', '80', '34', '41', '20']
const countryLabels = [
  ['MYANMAR', 96.63, 17.17, -0.2],
  ['LAOS', 104.45, 18.9, -0.18],
  ['CAMBODIA', 104.67, 12.5, 0.02],
  ['VIETNAM', 108.08, 15.0, -0.5],
  ['MALAYSIA', 102.15, 4.55, 0],
  ['THAILAND', 101.48, 15.75, -0.04]
]
const seaLabels = [
  ['Gulf of Thailand', 101.4, 10.65, -0.16],
  ['Andaman Sea', 96.85, 10.95, -0.32],
  ['South China Sea', 111.25, 10.0, -0.2]
]
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const project = ([lon, lat]) => [(lon - 100) * DEG_X, (15 - lat) * 100]
const unproject = ([x, y]) => [100 + x / DEG_X, 15 - y / 100]
const overlap = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]
const contains = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]
const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/^th-/, '')
    .replace(/[^a-z0-9ก-๙]/g, '')
function random(col, row, seed = 0) {
  let n = Math.imul(col + 3719, 374761393) + Math.imul(row + 1733, 668265263) + Math.imul(seed, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function compileGeometry(geometry) {
  const path = new Path2D()
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  const line = geometry.type === 'LineString' || geometry.type === 'MultiLineString'
  let parts
  if (geometry.type === 'MultiPolygon') parts = geometry.coordinates.flat()
  else if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString') parts = geometry.coordinates
  else if (geometry.type === 'LineString') parts = [geometry.coordinates]
  else parts = []
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      const [x, y] = project(part[i])
      if (i === 0) path.moveTo(x, y)
      else path.lineTo(x, y)
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], y)
      bounds[2] = Math.max(bounds[2], x)
      bounds[3] = Math.max(bounds[3], y)
    }
    if (!line) path.closePath()
  }
  return { path, bounds }
}
function polygon(ctx, pts, color) {
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}
function elevationAt(grid, x, y) {
  if (!grid?.values) return 0
  const [lon, lat] = unproject([x, y])
  const col = Math.round((lon - grid.west) / grid.step),
    row = Math.round((grid.north - lat) / grid.step)
  if (col < 0 || col >= grid.cols || row < 0 || row >= grid.rows) return 0
  return grid.values[row * grid.cols + col] ?? 0
}
function mountain(ctx, x, y, size, outer) {
  const peakY = y - size,
    left = x - size * 0.86,
    right = x + size * 0.93
  polygon(
    ctx,
    [
      [left + size * 0.23, y + size * 0.04],
      [right, y - size * 0.18],
      [right + size * 0.47, y + size * 0.11],
      [x + size * 0.05, y + size * 0.21]
    ],
    'rgba(39,50,42,.20)'
  )
  polygon(
    ctx,
    [
      [left, y],
      [x - size * 0.38, y - size * 0.46],
      [x - size * 0.23, y - size * 0.47],
      [x + size * 0.03, peakY],
      [right, y]
    ],
    outer ? '#a4ab94' : '#b8b59a'
  )
  polygon(
    ctx,
    [
      [x + size * 0.03, peakY],
      [x + size * 0.19, y - size * 0.59],
      [x + size * 0.3, y - size * 0.49],
      [right, y],
      [x + size * 0.18, y - size * 0.05],
      [x - size * 0.08, y - size * 0.29]
    ],
    outer ? '#737d72' : '#7d8275'
  )
  polygon(
    ctx,
    [
      [left, y],
      [x - size * 0.23, y - size * 0.47],
      [x - size * 0.19, y - size * 0.28],
      [x - size * 0.02, y - size * 0.23],
      [x + size * 0.18, y - size * 0.05],
      [x - size * 0.34, y - size * 0.02]
    ],
    outer ? '#909984' : '#a0a48b'
  )
  polygon(
    ctx,
    [
      [x + size * 0.03, peakY],
      [x + size * 0.22, y - size * 0.58],
      [x + size * 0.09, y - size * 0.63],
      [x, y - size * 0.55],
      [x - size * 0.09, y - size * 0.63],
      [x - size * 0.19, y - size * 0.55]
    ],
    outer ? '#c4c6ab' : '#d6d0ac'
  )
}
function tree(ctx, x, y, size, outer, round = false) {
  const base = outer ? '#586f5e' : '#416747',
    sun = outer ? '#84967b' : '#83a063',
    dark = outer ? '#627c67' : '#537c4e'
  polygon(
    ctx,
    [
      [x - size * 0.35, y],
      [x + size * 0.82, y + size * 0.14],
      [x + size * 0.31, y + size * 0.25],
      [x - size * 0.44, y + size * 0.13]
    ],
    'rgba(51,67,45,.20)'
  )
  ctx.fillStyle = outer ? '#686f58' : '#736b45'
  ctx.fillRect(x - size * 0.07, y - size * 0.37, size * 0.14, size * 0.49)
  if (round) {
    polygon(
      ctx,
      [
        [x - size * 0.55, y - size * 0.44],
        [x - size * 0.48, y - size * 0.78],
        [x - size * 0.18, y - size * 1.08],
        [x + size * 0.19, y - size],
        [x + size * 0.47, y - size * 0.9],
        [x + size * 0.57, y - size * 0.5],
        [x + size * 0.32, y - size * 0.3],
        [x - size * 0.28, y - size * 0.28]
      ],
      base
    )
    polygon(
      ctx,
      [
        [x - size * 0.55, y - size * 0.44],
        [x - size * 0.48, y - size * 0.78],
        [x - size * 0.18, y - size * 1.08],
        [x + size * 0.11, y - size * 0.96],
        [x + size * 0.07, y - size * 0.61],
        [x - size * 0.18, y - size * 0.45]
      ],
      sun
    )
    polygon(
      ctx,
      [
        [x + size * 0.11, y - size * 0.96],
        [x + size * 0.43, y - size * 0.9],
        [x + size * 0.49, y - size * 0.66],
        [x + size * 0.1, y - size * 0.48],
        [x - size * 0.12, y - size * 0.58]
      ],
      dark
    )
  } else {
    polygon(
      ctx,
      [
        [x, y - size * 1.18],
        [x + size * 0.5, y - size * 0.23],
        [x + size * 0.12, y - size * 0.12],
        [x - size * 0.5, y - size * 0.24]
      ],
      base
    )
    polygon(
      ctx,
      [
        [x, y - size * 1.18],
        [x, y - size * 0.2],
        [x - size * 0.5, y - size * 0.24]
      ],
      sun
    )
    polygon(
      ctx,
      [
        [x, y - size * 1.18],
        [x + size * 0.34, y - size * 0.55],
        [x + size * 0.08, y - size * 0.47]
      ],
      dark
    )
  }
}
function settlement(ctx, x, y, size, outer) {
  const w = size,
    h = size * 0.8
  polygon(
    ctx,
    [
      [x - w, y],
      [x, y - h * 0.5],
      [x + w, y],
      [x, y + h * 0.47]
    ],
    outer ? '#a5a18a' : '#c7b689'
  )
  polygon(
    ctx,
    [
      [x - w, y],
      [x, y + h * 0.47],
      [x, y + h],
      [x - w, y + h * 0.49]
    ],
    outer ? '#8d8f7c' : '#a69d7b'
  )
  polygon(
    ctx,
    [
      [x + w, y],
      [x, y + h * 0.47],
      [x, y + h],
      [x + w, y + h * 0.49]
    ],
    outer ? '#76816f' : '#85876b'
  )
  polygon(
    ctx,
    [
      [x - w * 1.12, y],
      [x - w * 0.16, y - h * 0.82],
      [x + w * 0.98, y - h * 0.27],
      [x + w * 0.12, y + h * 0.27]
    ],
    outer ? '#a0947c' : '#b28863'
  )
}
function landHex(ctx, geo, col, row, outer, showGrid, relief) {
  const x = (col + (row & 1) * 0.5) * HEX_WIDTH,
    y = row * ROW_HEIGHT
  const elevation = elevationAt(geo.elevation, x, y)
  const cover = elevationAt(geo.landCover, x, y)
  const woodland = (cover >= 1 && cover <= 6) || cover === 14
  const farmland = cover >= 11 && cover <= 13
  const h = Math.max(0, elevation)
  const rng = (n) => random(col, row, n)
  const palette = outer
    ? h > 270
      ? landPalettes.outerHigh
      : landPalettes.outerLow
    : h > 760
      ? landPalettes.mountain
      : h > 340
        ? landPalettes.hill
        : h > 115
          ? landPalettes.upland
          : landPalettes.low
  const pts = hexCorners.map(([dx, dy]) => [x + dx, y + dy])
  polygon(ctx, pts, palette[Math.floor(rng(3) * palette.length)])
  // Shared edges are softly inked as on a printed board.
  ctx.lineWidth = showGrid ? 0.52 : 0.19
  ctx.strokeStyle = showGrid ? (outer ? 'rgba(52,68,55,.29)' : 'rgba(63,74,41,.32)') : 'rgba(102,115,72,.28)'
  ctx.stroke()
  const seam = [x + (rng(8) - 0.5) * 9, y + (rng(9) - 0.5) * 6]
  polygon(ctx, [pts[0], pts[1], seam, pts[5]], 'rgba(252,243,189,.08)')
  polygon(ctx, [pts[2], pts[3], seam, pts[1]], 'rgba(43,65,39,.045)')
  if (!relief) return
  // Symbol placement within each elevation class is illustrative.
  if (h > 480 && rng(10) < clamp(0.35 + h / 1900, 0.35, 0.91)) {
    const size = 8 + Math.min(h, 1900) * 0.0047 + rng(11) * 4
    if (rng(21) > 0.35) mountain(ctx, x + 3.4, y - 1, size * 0.64, outer)
    mountain(ctx, x - 1, y + 4, size, outer)
  } else if (cover === 18) {
    settlement(ctx, x + 2, y - 2, 3.5, outer)
    settlement(ctx, x - 3.6, y + 0.4, 4.3, outer)
    settlement(ctx, x + 2.8, y + 3.5, 3.8, outer)
  } else if (woodland && rng(12) < (cover === 6 ? 0.44 : 0.76)) {
    const count = 2 + Math.floor(rng(13) * 4)
    const trees = []
    for (let i = 0; i < count; i++)
      trees.push([x + (rng(22 + i) - 0.5) * 14, y + (rng(35 + i) - 0.5) * 8, 4.2 + rng(46 + i) * 4.6])
    trees.sort((a, b) => a[1] - b[1])
    for (const [tx, ty, s] of trees) tree(ctx, tx, ty, s, outer, h < 500)
  } else if (farmland && rng(15) < (cover === 12 ? 0.66 : 0.43)) {
    const px = x - 2 + rng(16) * 2,
      py = y + rng(18) * 2
    polygon(
      ctx,
      [
        [px - 6, py],
        [px + 0.5, py - 3.5],
        [px + 6, py - 1],
        [px - 0.2, py + 2.6]
      ],
      outer ? 'rgba(149,151,110,.54)' : 'rgba(171,165,86,.66)'
    )
    ctx.strokeStyle = outer ? 'rgba(201,201,160,.59)' : 'rgba(220,212,143,.85)'
    ctx.lineWidth = 0.64
    ctx.beginPath()
    for (let j = 0; j < 4; j++) {
      ctx.moveTo(px - 4 + j * 1.4, py + 0.4 + j * 0.65)
      ctx.lineTo(px + 1.7 + j * 1.4, py - 2.8 + j * 0.65)
    }
    ctx.stroke()
  } else if (rng(90) > 0.4) {
    ctx.fillStyle = outer ? 'rgba(79,97,72,.28)' : 'rgba(96,112,61,.28)'
    for (let i = 0; i < 5; i++) {
      const ax = x + (rng(120 + i) - 0.5) * 12,
        ay = y + (rng(131 + i) - 0.5) * 9
      ctx.fillRect(ax, ay, 1.0, 0.66)
    }
  }
}
function waterHex(ctx, grid, col, row, showGrid) {
  const x = (col + (row & 1) * 0.5) * HEX_WIDTH,
    y = row * ROW_HEIGHT
  const depth = -elevationAt(grid, x, y)
  const value = Math.floor(random(col, row, 2) * 5)
  const shallow = 1 - clamp(Math.log1p(Math.max(0, depth)) / Math.log(2200), 0, 1)
  const blue = [32 + 23 * shallow, 71 + 46 * shallow, 88 + 34 * shallow]
  const pts = hexCorners.map(([dx, dy]) => [x + dx, y + dy])
  polygon(ctx, pts, `rgb(${blue.map((c) => Math.round(c + value)).join(',')})`)
  ctx.lineWidth = showGrid ? 0.6 : 0.24
  ctx.strokeStyle = showGrid ? 'rgba(169,211,197,.12)' : 'rgba(75,121,131,.17)'
  ctx.stroke()
  if (random(col, row, 31) < 0.3) {
    const cy = y + (random(col, row, 43) - 0.5) * 7
    ctx.lineCap = 'round'
    ctx.lineWidth = 0.8
    ctx.strokeStyle = 'rgba(169,208,194,.33)'
    ctx.beginPath()
    ctx.moveTo(x - 3, cy)
    ctx.quadraticCurveTo(x - 1.2, cy + 0.8, x + 0.8, cy - 0.1)
    ctx.quadraticCurveTo(x + 2.2, cy - 0.6, x + 4.4, cy + 0.05)
    if (random(col, row, 51) > 0.6) {
      ctx.moveTo(x + 1.4, cy + 2)
      ctx.lineTo(x + 3.4, cy + 2)
    }
    ctx.stroke()
  }
}
function eachHex(bounds, draw) {
  const firstCol = Math.floor(bounds[0] / HEX_WIDTH) - 2,
    lastCol = Math.ceil(bounds[2] / HEX_WIDTH) + 2
  for (
    let row = Math.floor(bounds[1] / ROW_HEIGHT) - 2;
    row <= Math.ceil(bounds[3] / ROW_HEIGHT) + 2;
    row++
  ) {
    for (let col = firstCol; col <= lastCol; col++) draw(col, row)
  }
}
function wat(ctx, x, y, size) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.strokeStyle = '#4a4a33'
  ctx.lineWidth = 0.8
  ctx.lineJoin = 'round'
  for (const [dx, s] of [
    [-5, 0.48],
    [5, 0.48],
    [0, 1]
  ]) {
    ctx.save()
    ctx.translate(dx, 0)
    ctx.scale(s, s)
    const pts = [
      [-5.5, 0],
      [-5.5, -2],
      [-4, -2],
      [-4, -4],
      [-2.8, -4],
      [-2.8, -7],
      [-1.7, -9],
      [-1, -13],
      [0, -20],
      [1, -13],
      [1.7, -9],
      [2.8, -7],
      [2.8, -4],
      [4, -4],
      [4, -2],
      [5.5, -2],
      [5.5, 0]
    ]
    polygon(ctx, pts, '#e8ca7b')
    ctx.stroke()
    polygon(
      ctx,
      [
        [0, -18],
        [1.6, -9],
        [2.8, -7],
        [2.8, -4],
        [4, -4],
        [4, -2],
        [5.5, -2],
        [5.5, 0],
        [0.5, 0]
      ],
      '#a4824a'
    )
    ctx.fillStyle = '#f9de92'
    ctx.fillRect(-4, -3.5, 8, 1.2)
    ctx.fillRect(-5.3, -1.4, 10.6, 1)
    ctx.restore()
  }
  ctx.restore()
}
export function createMap(
  container,
  {
    geo,
    provinceData = [],
    heritage = [],
    selected = 'Bangkok',
    onSelect = () => {},
    onZoom = () => {},
    onHover = () => {}
  } = {}
) {
  if (!geo?.provinces?.length) throw new Error('Province boundaries are required to draw the atlas.')
  const canvas = document.createElement('canvas')
  canvas.className = 'atlas-canvas'
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'region')
  canvas.setAttribute(
    'aria-label',
    'Interactive Thailand map. Drag to move. Arrow keys pan, plus and minus zoom, Home resets. Select provinces using the province directory or a map marker.'
  )
  Object.assign(canvas.style, {
    width: '100%',
    height: '100%',
    display: 'block',
    touchAction: 'none',
    cursor: 'grab'
  })
  container.append(canvas)
  const ctx = canvas.getContext('2d', { alpha: false })
  const hitCtx = document.createElement('canvas').getContext('2d')
  const records = Array.isArray(provinceData) ? provinceData : (provinceData.provinces ?? [])
  const meta = new Map(records.map((p) => [normalize(p.id), p]))
  const provinces = geo.provinces.map((p) => {
    const stats = meta.get(normalize(p.id)) ?? {}
    const capital = Array.isArray(stats.capital) ? stats.capital : p.center
    return { ...p, ...stats, capital, ...compileGeometry(p.geometry) }
  })
  const lookup = new Map()
  for (const p of provinces)
    for (const k of [p.id, p.iso, p.name, p.nameTh, p.thai, geo.provinces.find((g) => g.id === p.id)?.name])
      if (k) lookup.set(normalize(k), p)
  const countries = geo.countries.map((c) => ({ ...c, ...compileGeometry(c.geometry) }))
  const thailand = countries.find((c) => c.code === 'THA' || c.name === 'Thailand')
  const [westEdge, southEdge, eastEdge, northEdge] = geo.extent ?? [88, -1, 116, 27]
  const coverage = [...project([westEdge, northEdge]), ...project([eastEdge, southEdge])]
  const provinceBounds = [
    Math.min(...provinces.map((p) => p.bounds[0])),
    Math.min(...provinces.map((p) => p.bounds[1])),
    Math.max(...provinces.map((p) => p.bounds[2])),
    Math.max(...provinces.map((p) => p.bounds[3]))
  ]
  let fittingCountry = false
  const sites = Array.isArray(heritage) ? heritage : (heritage.sites ?? [])
  let rivers = []
  let active = lookup.get(normalize(selected)) ?? lookup.get('10') ?? provinces[0],
    lens = 'terrain'
  let hovered = null,
    hoverPoint = null,
    labelHits = [],
    displayedSite = null
  const layers = { labels: true, grid: true, borders: true, relief: true, rivers: true, heritage: true }
  const tiles = new Map(),
    numericColors = new Map()
  const state = { cx: 0, cy: 0, zoom: 1, w: 0, h: 0, base: 1, scale: 1, dpr: 1 }
  const pointers = new Map()
  let lastGesture = null,
    pointerDragged = false,
    dragStart = null,
    frame = 0,
    destroyed = false
  const controller = new AbortController()
  const listen = (type, fn, options = {}) =>
    canvas.addEventListener(type, fn, { ...options, signal: controller.signal })
  fetch(new URL('./data/rivers.json', import.meta.url), { signal: controller.signal })
    .then((r) => (r.ok ? r.json() : []))
    .then((lines) => {
      rivers = lines.map((l) => ({
        rank: l.rank,
        ...compileGeometry({ type: 'LineString', coordinates: l.points })
      }))
      schedule()
    })
    .catch(() => {})

  function homeCenter() {
    return project([state.w < 500 ? 101.03 : 101.1, 15.53])
  }
  function setGeometry() {
    state.scale = state.base * state.zoom
    // Keep the frame within the downloaded country polygons at every zoom level.
    const [left, top, right, bottom] = coverage
    const [west, north] = project([95, 21.5])
    const [east, south] = project([108, 5])
    const halfW = state.w / (2 * state.scale),
      halfH = state.h / (2 * state.scale)
    if (!fittingCountry) {
      const xLo = Math.max(west, left + halfW),
        xHi = Math.min(east, right - halfW)
      const yLo = Math.max(north, top + halfH),
        yHi = Math.min(south, bottom - halfH)
      state.cx = clamp(state.cx, xLo <= xHi ? xLo : west, xLo <= xHi ? xHi : east)
      state.cy = clamp(state.cy, yLo <= yHi ? yLo : north, yLo <= yHi ? yHi : south)
    }
    schedule()
  }
  function worldAt(x, y) {
    return [state.cx + (x - state.w / 2) / state.scale, state.cy + (y - state.h / 2) / state.scale]
  }
  function screenAt(x, y) {
    return [(x - state.cx) * state.scale + state.w / 2, (y - state.cy) * state.scale + state.h / 2]
  }
  function resize() {
    const w = Math.round(container.clientWidth),
      h = Math.round(container.clientHeight)
    if (!w || !h || destroyed) return
    const first = !state.w
    state.w = w
    state.h = h
    state.dpr = clamp(window.devicePixelRatio || 1, 1, 2.25)
    const coverageScale = Math.max(w / (coverage[2] - coverage[0]), h / (coverage[3] - coverage[1]))
    state.base = Math.max(coverageScale, Math.min(w / ((w < 520 ? 7.3 : 9.6) * DEG_X), h / 1030))
    state.minimumZoom = Math.min(countryZoom(), Math.max(0.54, coverageScale / state.base))
    state.zoom = Math.max(state.zoom, state.minimumZoom)
    canvas.width = Math.round(w * state.dpr)
    canvas.height = Math.round(h * state.dpr)
    if (first) [state.cx, state.cy] = homeCenter()
    if (fittingCountry) fitCountry()
    else setGeometry()
  }
  function schedule() {
    if (!frame && !destroyed) frame = requestAnimationFrame(render)
  }
  function countryZoom() {
    const padX = Math.max(12, Math.min(48, state.w * 0.075)),
      padY = Math.max(14, Math.min(46, state.h * 0.08))
    return (
      Math.min(
        (state.w - 2 * padX) / (provinceBounds[2] - provinceBounds[0]),
        (state.h - 2 * padY) / (provinceBounds[3] - provinceBounds[1])
      ) / state.base
    )
  }
  function fitCountry() {
    if (!state.w || !state.h) return
    fittingCountry = true
    state.zoom = countryZoom()
    state.cx = (provinceBounds[0] + provinceBounds[2]) / 2
    state.cy = (provinceBounds[1] + provinceBounds[3]) / 2
    setGeometry()
    onZoom(state.zoom)
  }
  function reset() {
    fittingCountry = false
    state.zoom = 1
    ;[state.cx, state.cy] = homeCenter()
    setGeometry()
    onZoom(state.zoom)
  }
  function zoomBy(factor, x = state.w / 2, y = state.h / 2) {
    if (!Number.isFinite(factor) || factor <= 0) return
    fittingCountry = false
    const before = worldAt(x, y),
      zoom = clamp(state.zoom * factor, state.minimumZoom, 6.4)
    state.zoom = zoom
    state.scale = state.base * zoom
    state.cx = before[0] - (x - state.w / 2) / state.scale
    state.cy = before[1] - (y - state.h / 2) / state.scale
    setGeometry()
    onZoom(zoom)
  }
  function tileAt(col, row, res) {
    const key = col + ',' + row + ',' + res
    if (tiles.has(key)) {
      const cached = tiles.get(key)
      tiles.delete(key)
      tiles.set(key, cached)
      return cached
    }
    const pixelSize = Math.ceil(TILE * res),
      actual = pixelSize / TILE
    const surface = document.createElement('canvas')
    surface.width = surface.height = pixelSize + 2
    const brush = surface.getContext('2d', { alpha: false })
    const left = col * TILE,
      top = row * TILE
    brush.setTransform(actual, 0, 0, actual, 1 - left * actual, 1 - top * actual)
    const bounds = [left - 1 / actual, top - 1 / actual, left + TILE + 1 / actual, top + TILE + 1 / actual]
    brush.fillStyle = '#315d6a'
    brush.fillRect(bounds[0], bounds[1], TILE + 4 / actual, TILE + 4 / actual)
    eachHex(bounds, (x, y) => waterHex(brush, geo.elevation, x, y, layers.grid))
    const region = countries.filter((c) => overlap(c.bounds, bounds))
    for (const c of region) {
      // These inset shelves shade the coastline without shifting the data underneath.
      brush.strokeStyle = 'rgba(115,167,158,.28)'
      brush.lineWidth = 5.2
      brush.stroke(c.path)
      brush.lineWidth = 2.3
      brush.strokeStyle = '#a7b49b'
      brush.stroke(c.path)
    }
    for (const outer of [true, false]) {
      const land = new Path2D()
      let any = false
      for (const c of region)
        if ((c !== thailand) === outer) {
          land.addPath(c.path)
          any = true
        }
      if (!any) continue
      brush.save()
      brush.clip(land)
      brush.fillStyle = outer ? '#929d80' : '#b4b977'
      brush.fillRect(bounds[0], bounds[1], TILE + 4 / actual, TILE + 4 / actual)
      eachHex(bounds, (x, y) => landHex(brush, geo, x, y, outer, layers.grid, layers.relief))
      brush.restore()
    }
    const maxTiles = Math.min(160, Math.ceil((48 * 1024 * 1024) / (4 * surface.width * surface.height)))
    if (tiles.size >= maxTiles) {
      const oldest = tiles.keys().next().value
      const old = tiles.get(oldest)
      old.width = old.height = 0
      tiles.delete(oldest)
    }
    tiles.set(key, surface)
    return surface
  }
  function paintTerrain(view) {
    const scale = state.scale * state.dpr
    const res = scale > 2.2 ? 2.8 : scale > 1.2 ? 1.7 : scale > 0.57 ? 1.1 : 0.75
    ctx.fillStyle = '#44534f'
    ctx.fillRect(view[0], view[1], view[2] - view[0], view[3] - view[1])
    ctx.save()
    ctx.beginPath()
    ctx.rect(coverage[0], coverage[1], coverage[2] - coverage[0], coverage[3] - coverage[1])
    ctx.clip()
    for (
      let row = Math.floor(Math.max(view[1], coverage[1]) / TILE);
      row <= Math.floor(Math.min(view[3], coverage[3]) / TILE);
      row++
    ) {
      for (
        let col = Math.floor(Math.max(view[0], coverage[0]) / TILE);
        col <= Math.floor(Math.min(view[2], coverage[2]) / TILE);
        col++
      ) {
        const tile = tileAt(col, row, res)
        const pad = TILE / (tile.width - 2)
        // Include a one-pixel bleed to prevent fractional zoom seams.
        ctx.drawImage(tile, col * TILE - pad, row * TILE - pad, TILE + 2 * pad, TILE + 2 * pad)
      }
    }
    ctx.restore()
  }
  function setLens(name) {
    const aliases = { economy: 'gpp', economic: 'gpp', people: 'population', land: 'terrain' }
    lens = aliases[name] ?? name
    numericColors.clear()
    const values = provinces
      .map((p) => p[lens])
      .filter((n) => typeof n === 'number' && Number.isFinite(n))
      .sort((a, b) => a - b)
    for (const p of provinces) {
      const n = p[lens]
      if (typeof n !== 'number' || !Number.isFinite(n)) {
        numericColors.set(p.id, '#969a90')
        continue
      }
      const rank = values.findIndex((v) => v === n)
      numericColors.set(p.id, RAMP[Math.min(4, Math.floor((5 * rank) / values.length))])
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
    if (layers.rivers) {
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      for (const river of rivers)
        if (overlap(river.bounds, view)) {
          const width = river.rank < 5 ? 1.9 : 1.1
          ctx.lineWidth = width + 1.1
          ctx.strokeStyle = 'rgba(216,218,168,.65)'
          ctx.stroke(river.path)
          ctx.lineWidth = width
          ctx.strokeStyle = '#4d8991'
          ctx.stroke(river.path)
        }
    }
    if (layers.borders) {
      ctx.strokeStyle = 'rgba(65,75,49,.59)'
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
        ctx.strokeStyle = 'rgba(61,72,49,.77)'
        ctx.stroke(thailand.path)
        ctx.lineWidth = 1.1 / s
        ctx.strokeStyle = '#ebdeb0'
        ctx.stroke(thailand.path)
      }
    }
    function highlight(p, selected) {
      if (!p || !overlap(p.bounds, view)) return
      ctx.fillStyle = selected ? 'rgba(226,165,60,.24)' : 'rgba(255,246,184,.19)'
      ctx.fill(p.path)
      ctx.strokeStyle = selected ? '#554c2d' : '#a18f55'
      ctx.lineWidth = (selected ? 2.8 : 1.9) / s
      ctx.stroke(p.path)
      ctx.strokeStyle = selected ? '#ffe49a' : '#f3dda2'
      ctx.lineWidth = (selected ? 1.5 : 1) / s
      ctx.stroke(p.path)
    }
    highlight(active, true)
    if (hovered !== active) highlight(hovered, false)
  }
  function plaque(ctx, x, y, w, h) {
    const inset = 3.5
    ctx.beginPath()
    ctx.moveTo(x + inset, y)
    ctx.lineTo(x + w - inset, y)
    ctx.lineTo(x + w, y + inset)
    ctx.lineTo(x + w, y + h - inset)
    ctx.lineTo(x + w - inset, y + h)
    ctx.lineTo(x + inset, y + h)
    ctx.lineTo(x, y + h - inset)
    ctx.lineTo(x, y + inset)
    ctx.closePath()
    ctx.fillStyle = '#27342d'
    ctx.fill()
    ctx.strokeStyle = '#ddc281'
    ctx.lineWidth = 1
    ctx.stroke()
  }
  function placeName(text, lon, lat, angle, sea) {
    const [x, y] = screenAt(...project([lon, lat]))
    if (x < -50 || x > state.w + 50 || y < 2 || y > state.h + 10) return
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (sea) {
      ctx.font = `italic ${clamp(16 * state.zoom ** 0.2, 14, 20)}px Georgia,serif`
      ctx.fillStyle = '#c0d0bb'
      ctx.shadowColor = '#2e5d65'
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
  function drawLabels() {
    const occupied = []
    const siteBoxes = layers.heritage
      ? sites
          .filter((site) => Array.isArray(site.coordinates))
          .map((site) => {
            const [x, y] = screenAt(...project(site.coordinates))
            return [x - 6, y - 14, x + 6, y + 4]
          })
      : []
    let activeBox
    labelHits = []
    displayedSite = null
    if (layers.labels) {
      for (const params of countryLabels) placeName(...params, false)
      for (const params of seaLabels) placeName(...params, true)
    }
    const markerPoint = (p) => screenAt(...project(p.capital ?? p.center))
    const visible = (x, y) => x > -15 && x < state.w + 15 && y > -15 && y < state.h + 15
    const mapCities =
      state.zoom >= 2.5 ? provinces : [...majorCities.map((id) => lookup.get(id)).filter(Boolean)]
    const ordered = Array.from(new Set([active, ...mapCities]))
    for (const p of ordered) {
      if (!p) continue
      const chosen = p === active
      if (!chosen && !layers.labels) continue
      const [x, y] = markerPoint(p)
      if (!visible(x, y)) continue
      const name = p.name
      ctx.font = chosen ? '600 13px Barlow, Arial, sans-serif' : '600 12px Barlow, Arial, sans-serif'
      const width = ctx.measureText(name).width
      const rightBox = [x + 4, y - 10, x + width + 10, y + 8]
      const leftBox = [x - width - 10, y - 10, x - 4, y + 8]
      let box
      if (chosen) {
        box = [x - width / 2 - 9, y + 8, x + width / 2 + 9, y + 28]
        activeBox = [x - 12, y - 27, x + 12, y + 6]
        occupied.push(activeBox)
      } else {
        box = [rightBox, leftBox].find(
          (candidate) => ![...occupied, ...siteBoxes].some((b) => overlap(candidate, b))
        )
        if (!box) continue
      }
      occupied.push(box)
      labelHits.push({
        p,
        bounds: [
          Math.min(x - 6, box[0]),
          Math.min(y - 9, box[1]),
          Math.max(x + 6, box[2]),
          Math.max(y + 6, box[3])
        ]
      })
      if (chosen) {
        ctx.beginPath()
        ctx.ellipse(x, y + 1, 11.5, 4.8, 0, 0, Math.PI * 2)
        ctx.fillStyle = '#536749'
        ctx.fill()
        ctx.lineWidth = 1.2
        ctx.strokeStyle = '#f4d594'
        ctx.stroke()
        if (p.id === '10') {
          wat(ctx, x, y, 25)
        } else {
          ctx.beginPath()
          ctx.moveTo(x, y - 16)
          ctx.lineTo(x + 5, y - 10)
          ctx.lineTo(x, y - 2)
          ctx.lineTo(x - 5, y - 10)
          ctx.closePath()
          ctx.fillStyle = '#e6c371'
          ctx.fill()
          ctx.lineWidth = 1.2
          ctx.strokeStyle = '#52513a'
          ctx.stroke()
        }
        plaque(ctx, box[0], box[1], box[2] - box[0], box[3] - box[1])
        ctx.fillStyle = '#f7edcd'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(name, x, y + 18)
      } else {
        ctx.beginPath()
        ctx.arc(x, y, 3, 0, Math.PI * 2)
        ctx.fillStyle = '#e9d99e'
        ctx.fill()
        ctx.lineWidth = 1.15
        ctx.strokeStyle = '#515b3d'
        ctx.stroke()
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.strokeStyle = 'rgba(221,221,174,.94)'
        ctx.lineWidth = 2.75
        ctx.lineJoin = 'round'
        const textX = box === leftBox ? x - width - 6 : x + 6
        ctx.strokeText(name, textX, y - 1)
        ctx.fillStyle = '#344936'
        ctx.fillText(name, textX, y - 1)
      }
    }
    if (layers.heritage)
      for (const site of sites) {
        const coordinates = site.coordinates
        if (!Array.isArray(coordinates)) continue
        const [x, y] = screenAt(...project(coordinates))
        if (!visible(x, y) || (activeBox && overlap(activeBox, [x - 5, y - 12, x + 5, y + 3]))) continue
        if (site.id === 575 || site.id === 1507) {
          // Ban Chiang pottery and Phu Phrabat's sandstone shelters are archaeological sites.
          const silhouette =
            site.id === 575
              ? [
                  [-2.2, -9],
                  [2.2, -9],
                  [1.6, -7],
                  [3.5, -4],
                  [3, -1],
                  [1, 0],
                  [-1, 0],
                  [-3, -1],
                  [-3.5, -4],
                  [-1.6, -7]
                ]
              : [
                  [-6, -6],
                  [-3, -8],
                  [4, -7],
                  [6, -5],
                  [3, -4],
                  [1.4, -4],
                  [2.6, -1],
                  [4, 0],
                  [-2, 0],
                  [-0.6, -4],
                  [-4, -4]
                ]
          polygon(
            ctx,
            silhouette.map(([dx, dy]) => [x + dx, y + dy]),
            '#d2b37a'
          )
          ctx.strokeStyle = '#5e5943'
          ctx.lineWidth = 0.8
          ctx.stroke()
        } else if (site.category === 'Cultural') wat(ctx, x, y, clamp(13 * state.zoom ** 0.2, 10, 19))
        else {
          ctx.save()
          ctx.translate(x, y)
          polygon(
            ctx,
            [
              [0, -8],
              [5, -1],
              [0, 3],
              [-5, -1]
            ],
            '#4b6751'
          )
          ctx.lineWidth = 0.85
          ctx.strokeStyle = '#ead7a2'
          ctx.stroke()
          polygon(
            ctx,
            [
              [0, -5.5],
              [2.4, -0.7],
              [-2.4, -0.7]
            ],
            '#cccb95'
          )
          ctx.restore()
        }
        const markerBox = [x - 6, y - 12, x + 6, y + 4]
        const p = provinceAt(...project(coordinates))
        if (p) labelHits.push({ p, site, bounds: markerBox })
        if (hoverPoint && contains(markerBox, ...hoverPoint)) displayedSite = site
      }
  }
  function render() {
    frame = 0
    if (!state.w || !state.h) return
    const { dpr, scale: s, cx, cy, w, h } = state
    ctx.setTransform(dpr * s, 0, 0, dpr * s, (w / 2 - cx * s) * dpr, (h / 2 - cy * s) * dpr)
    const view = [...worldAt(0, 0), ...worldAt(w, h)]
    paintTerrain(view)
    geography(view)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawLabels()
    if (hoverPoint && !pointers.size && (displayedSite || (hovered && hovered !== active))) {
      const name = displayedSite?.name ?? hovered.name
      ctx.font = '600 13px Barlow, Arial, sans-serif'
      const bw = Math.min(ctx.measureText(name).width + 18, w - 12)
      const bx = clamp(hoverPoint[0] + 12, 6, w - bw - 6),
        by = clamp(hoverPoint[1] + 14, 6, h - 32)
      plaque(ctx, bx, by, bw, 24)
      ctx.fillStyle = '#f8efd7'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(name, bx + 9, by + 12, bw - 16)
    }
  }
  function provinceAt(x, y) {
    return provinces.find((p) => contains(p.bounds, x, y) && hitCtx.isPointInPath(p.path, x, y)) ?? null
  }
  function hit(x, y) {
    const marker = labelHits.find((m) => contains(m.bounds, x, y))
    return marker?.p ?? provinceAt(...worldAt(x, y))
  }
  function choose(p, notify = false, center = false) {
    if (!p) return
    active = p
    hovered = null
    hoverPoint = null
    if (center) {
      fittingCountry = false
      const [x, y] = project(p.capital ?? p.center)
      state.cx = x
      state.cy = y
      setGeometry()
    }
    schedule()
    if (notify) onSelect(p.name, p.id)
  }
  function cursor(e) {
    const rect = canvas.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  function gesture() {
    const [a, b] = [...pointers.values()]
    if (!a) return null
    return b
      ? { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }
      : { x: a[0], y: a[1], d: 0 }
  }
  listen('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    const xy = cursor(e)
    if (!pointers.size) {
      dragStart = xy
      pointerDragged = false
    } else pointerDragged = true
    pointers.set(e.pointerId, xy)
    lastGesture = gesture()
    hoverPoint = null
    hovered = null
    canvas.style.cursor = 'grabbing'
    schedule()
  })
  listen('pointermove', (e) => {
    const xy = cursor(e)
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'touch') return
      const p = hit(...xy)
      if (p !== hovered) onHover(p?.name ?? null)
      hovered = p
      hoverPoint = p ? xy : null
      canvas.style.cursor = p ? 'pointer' : 'grab'
      schedule()
      return
    }
    pointers.set(e.pointerId, xy)
    const current = gesture(),
      prev = lastGesture
    if (dragStart && Math.hypot(xy[0] - dragStart[0], xy[1] - dragStart[1]) > 4) pointerDragged = true
    if (prev && pointerDragged) {
      fittingCountry = false
      state.cx -= (current.x - prev.x) / state.scale
      state.cy -= (current.y - prev.y) / state.scale
      if (current.d > 0 && prev.d > 0) zoomBy(current.d / prev.d, current.x, current.y)
      else setGeometry()
    }
    lastGesture = current
  })
  function release(e, cancelled) {
    if (!pointers.has(e.pointerId)) return
    const xy = cursor(e)
    if (!cancelled && pointers.size === 1 && !pointerDragged) choose(hit(...xy), true)
    pointers.delete(e.pointerId)
    lastGesture = gesture()
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    canvas.style.cursor = pointers.size ? 'grabbing' : 'grab'
    schedule()
  }
  listen('pointerup', (e) => release(e, false))
  listen('pointercancel', (e) => release(e, true))
  listen('lostpointercapture', (e) => release(e, true))
  listen('pointerleave', () => {
    if (pointers.size) return
    hovered = null
    hoverPoint = null
    onHover(null)
    schedule()
  })
  listen(
    'wheel',
    (e) => {
      e.preventDefault()
      const [x, y] = cursor(e)
      zoomBy(Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -250, 250) * 0.0024), x, y)
    },
    { passive: false }
  )
  listen('dblclick', (e) => {
    e.preventDefault()
    zoomBy(1.45, ...cursor(e))
  })
  listen('keydown', (e) => {
    const k = e.key
    if (!['+', '=', '-', 'Home', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k))
      return
    e.preventDefault()
    if (k === '+' || k === '=') zoomBy(1.28)
    else if (k === '-') zoomBy(1 / 1.28)
    else if (k === 'Home') reset()
    else if (k === 'Enter') choose(provinceAt(state.cx, state.cy), true)
    else {
      fittingCountry = false
      const step = 60 / state.scale
      state.cx += (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0) * step
      state.cy += (k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0) * step
      setGeometry()
    }
  })
  function clearTiles() {
    for (const tile of tiles.values()) tile.width = tile.height = 0
    tiles.clear()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()
  document.fonts?.ready.then(schedule)
  return {
    select(name, options = {}) {
      choose(lookup.get(normalize(name)), false, options.focus === true)
    },
    focus(name) {
      choose(lookup.get(normalize(name)), false, true)
    },
    zoomBy,
    reset,
    fitCountry,
    setLens,
    setLayer(key, enabled) {
      if (!(key in layers) || layers[key] === Boolean(enabled)) return
      layers[key] = Boolean(enabled)
      if (key === 'relief' || key === 'grid') clearTiles()
      schedule()
    },
    getState() {
      const [west, north] = unproject(worldAt(0, 0))
      const [east, south] = unproject(worldAt(state.w, state.h))
      return {
        bounds: [west, south, east, north],
        selected: active?.id,
        zoom: state.zoom,
        center: unproject([state.cx, state.cy]),
        lens,
        layers: { ...layers }
      }
    },
    destroy() {
      destroyed = true
      observer.disconnect()
      controller.abort()
      cancelAnimationFrame(frame)
      clearTiles()
      canvas.remove()
    }
  }
}
