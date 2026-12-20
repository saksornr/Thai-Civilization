import { gameFile } from './game-files.js'
// Orthographic camera looking north, 30° above the ground. Distances on the
// horizontal plane are hundredths of a degree at 15°N. Vertical exaggeration
// keeps the ETOPO5 relief legible at both survey and local scales.
const RAD = Math.PI / 180
const PITCH = 30 * RAD
const DEG_X = 100 * Math.cos(15 * RAD)
const DEG_Y = 100 * Math.sin(PITCH)
export const RADIUS = 22
export const HEX_WIDTH = RADIUS * Math.sqrt(3)
const ROW_HEIGHT = RADIUS * 1.5 * Math.sin(PITCH)
const VERTICAL_SCALE = 0.0155
const corners = Array.from({ length: 6 }, (_, i) => {
  const angle = (i * 60 - 90) * RAD
  return [Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS * Math.sin(PITCH)]
})
export const project = ([lon, lat]) => [(lon - 100) * DEG_X, (15 - lat) * DEG_Y]
export const unproject = ([x, y]) => [100 + x / DEG_X, 15 - y / DEG_Y]
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export function random(c, r, seed = 0) {
  let n = Math.imul(c + 3719, 374761393) + Math.imul(r + 1733, 668265263) + Math.imul(seed, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const SPRITES = {
  capital: [4, 6, 216, 212],
  chedi: [228, 16, 216, 191],
  village: [452, 22, 216, 179],
  wat: [676, 25, 216, 174],
  jungle: [4, 239, 216, 194],
  palms: [228, 240, 216, 192],
  karst: [452, 248, 216, 176],
  massif: [676, 254, 216, 164],
  terrace: [4, 470, 216, 179],
  paddy: [228, 480, 216, 159],
  longtail: [452, 485, 216, 149],
  sailboat: [680, 452, 207, 216],
}
const EXTENDED = {
  bamboo: [4, 52, 216, 119],
  bloom: [228, 47, 216, 130],
  outcrop: [452, 49, 216, 126],
  ridge: [676, 70, 216, 84],
  quarter: [4, 261, 216, 150],
  market: [228, 264, 216, 144],
  fort: [452, 280, 216, 112],
  lanna: [676, 265, 216, 142],
}
function loadImage(file) {
  const art = { image: null, ready: null }
  if (typeof Image === 'function') {
    const image = new Image()
    image.src = gameFile('./assets/world/' + file)
    art.ready = image.decode().then(() => { art.image = image })
  }
  return art
}
const original = loadImage('pieces.webp'),
  extended = loadImage('settlements.webp'),
  material = loadImage('ground-grain.webp')
const sheets = [original, extended, material]
export const artReady = Promise.allSettled(sheets.map(sheet => sheet.ready))

// Use the same decoded sheets for the main map and the terrain worker. Passing
// copies keeps the originals drawable and avoids a second fetch from the worker.
export async function copyTerrainArt() {
  await artReady
  return Promise.all(sheets.map(({ image }) => image ? createImageBitmap(image) : null))
}
export function receiveTerrainArt(bitmaps) {
  sheets.forEach((sheet, index) => { sheet.image = bitmaps[index] })
}
export function piece(ctx, name, x, y, width) {
  const image = (EXTENDED[name] ? extended : original).image
  if (!image) return
  const [sx, sy, sw, sh] = EXTENDED[name] ?? SPRITES[name]
  const h = (width * sh) / sw
  ctx.drawImage(image, sx, sy, sw, sh, x - width / 2, y - h * 0.92, width, h)
}
export function polygon(ctx, points, color) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}
function line(ctx, points, color, width) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function eachHex(bounds, draw) {
  // A southern hex can project ground and upright artwork well north of its base.
  const c0 = Math.floor((bounds[0] - 68) / HEX_WIDTH),
    c1 = Math.ceil((bounds[2] + 68) / HEX_WIDTH)
  const r0 = Math.floor((bounds[1] - 38) / ROW_HEIGHT),
    r1 = Math.ceil((bounds[3] + 104) / ROW_HEIGHT)
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) draw(c, r)
}
function containsPolygon(points, x, y) {
  let inside = false
  for (let a = points.length - 1, b = 0; b < points.length; a = b++) {
    const [x1, y1] = points[a],
      [x2, y2] = points[b]
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}
function rgb(base, factor) {
  return `rgb(${Math.round(base[0] * factor)} ${Math.round(base[1] * factor)} ${Math.round(base[2] * factor)})`
}
function raster(grid, x, y, interpolate = false) {
  if (!grid) return 0
  const col = (100 - grid.west + x / DEG_X) / grid.step
  const row = (grid.north - 15 + y / DEG_Y) / grid.step
  if (col < 0 || row < 0 || col >= grid.cols - 1 || row >= grid.rows - 1) return 0
  if (!interpolate) return grid.values[Math.round(row) * grid.cols + Math.round(col)]
  const c = Math.floor(col),
    r = Math.floor(row),
    dx = col - c,
    dy = row - r,
    i = r * grid.cols + c
  return (
    (grid.values[i] * (1 - dx) + grid.values[i + 1] * dx) * (1 - dy) +
    (grid.values[i + grid.cols] * (1 - dx) + grid.values[i + grid.cols + 1] * dx) * dy
  )
}
const palettes = {
  forest: [120, 150, 81],
  fields: [154, 163, 81],
  paddy: [161, 170, 87],
  plain: [143, 164, 90],
  hills: [127, 151, 85],
  mountain: [140, 149, 103],
  urban: [161, 160, 109],
}
// Compute lighting from two lifted edges in three dimensions. Sun from the northwest.
function faceLight(centerZ, a, b) {
  const ax = a.dx,
    ay = a.dy * 2,
    az = a.z - centerZ
  const bx = b.dx,
    by = b.dy * 2,
    bz = b.z - centerZ
  const nx = ay * bz - az * by,
    ny = az * bx - ax * bz,
    nz = ax * by - ay * bx
  return clamp(0.43 + (0.75 * (-0.53 * nx - 0.42 * ny + 0.74 * nz)) / Math.hypot(nx, ny, nz), 0.56, 1.19)
}
export function makeWorld(geo) {
  const cells = new Map()
  // These geographic materials are sampled independently of the playable hex grid.
  // Smooth bathymetry runs through coastal cells; planted areas follow GLCNMO pixels.
  function rasterMaterial(grid, pixels) {
    const img = makeSurface()
    img.width = grid.cols
    img.height = grid.rows
    const pen = img.getContext('2d'),
      data = pen.createImageData(img.width, img.height)
    for (let i = 0; i < grid.values.length; i++) data.data.set(pixels(grid.values[i]), i * 4)
    pen.putImageData(data, 0, 0)
    const [x, y] = project([grid.west - grid.step / 2, grid.north + grid.step / 2])
    const w = grid.cols * grid.step * DEG_X,
      h = grid.rows * grid.step * DEG_Y
    return { img, x, y, w, h }
  }
  const sea = rasterMaterial(geo.elevation, (n) => {
    const shallow = 1 / (1 + Math.pow(Math.max(0, -n) / 41, 1.06))
    return [22 + 46 * shallow, 78 + 94 * shallow, 103 + 55 * shallow, 255]
  })
  const cultivated = rasterMaterial(geo.landCover, (n) => [
    255,
    255,
    255,
    n === 12 ? 241 : n === 11 ? 213 : n === 13 ? 170 : 0,
  ])
  const farmSurface = makeSurface()
  let farmTexture
  function fieldPattern(ctx) {
    if (!farmTexture) {
      const surface = makeSurface()
      surface.width = 540
      surface.height = 300
      const pen = surface.getContext('2d')
      // Continuous, hand-plotted field parcels cross cell seams. Coordinates wrap at the edge of the material.
      const colors = [
        '#b2b864',
        '#bfc576',
        '#99ac69',
        '#c8b974',
        '#819d63',
        '#a0b475',
        '#9fa666',
        '#d0bf75',
        '#c1cb8b',
      ]
      for (let r = -1; r < 8; r++) {
        let x = -115 + (r % 2) * 36,
          j = 0
        while (x < 560) {
          const w = 35 + random(j, r, 35) * 65,
            y = r * 45,
            h = 28 + random(j, r, 36) * 17,
            skew = 15
          const poly = [
            [x + skew, y],
            [x + w + skew, y + 2],
            [x + w, y + h + 3],
            [x, y + h],
          ]
          polygon(pen, poly, colors[Math.floor(random(j, r, 18) * colors.length)])
          pen.strokeStyle = '#b8ad75'
          pen.lineWidth = 2
          pen.stroke()
          const across = random(j, r, 15) > 0.5
          for (let k = 4; k < (across ? w : h) - 2; k += 4) {
            const a = across ? [x + skew + k, y + 2] : [x + skew * (1 - k / h), y + k]
            const b = across ? [x + k, y + h] : [x + w + skew * (1 - k / h), y + k + 2]
            line(pen, [a, b], k % 8 ? 'rgba(48,88,50,.42)' : 'rgba(238,221,146,.64)', 1.4)
          }
          x += w + 3
          j++
        }
      }
      farmTexture = surface
    }
    const pattern = ctx.createPattern(farmTexture, 'repeat')
    pattern.setTransform(new DOMMatrix([0.22, 0.026, -0.16, 0.105, 0, 0]))
    return pattern
  }
  function height(x, y) {
    return Math.max(0, Math.min(2700, raster(geo.elevation, x, y, true))) * VERTICAL_SCALE
  }
  function lift(x, y) {
    return height(x, y) * Math.cos(PITCH)
  }
  function projectSurface(lonlat) {
    const [x, y] = project(lonlat)
    return [x, y - lift(x, y)]
  }
  function tile(c, r) {
    const key = c + r * 4096
    if (cells.has(key)) return cells.get(key)
    const x = (c + (r & 1) * 0.5) * HEX_WIDTH,
      y = r * ROW_HEIGHT
    const z = height(x, y),
      altitude = raster(geo.elevation, x, y, true),
      cover = raster(geo.landCover, x, y)
    const vertices = corners.map(([dx, dy]) => ({ dx, dy, z: height(x + dx, y + dy) }))
    const points = vertices.map((p) => [x + p.dx, y + p.dy - Math.cos(PITCH) * p.z])
    const center = [x, y - z * Math.cos(PITCH)]
    const kind =
      altitude > 720
        ? 'mountain'
        : cover === 18
          ? 'urban'
          : cover === 12
            ? 'paddy'
            : cover === 11 || cover === 13
              ? 'fields'
              : (cover > 0 && cover < 7) || cover === 14
                ? 'forest'
                : altitude > 270
                  ? 'hills'
                  : 'plain'
    const cell = { c, r, x, y, z, altitude, cover, points, center, vertices, kind }
    if (cells.size >= 18000) cells.clear()
    cells.set(key, cell)
    return cell
  }
  function hexSurfaceAt(x, y) {
    const row = Math.round(y / ROW_HEIGHT)
    let best = null,
      distance = Infinity
    for (let r = row + 4; r >= row - 2; r--) {
      const col = Math.round(x / HEX_WIDTH - (r & 1) / 2)
      for (let c = col - 1; c <= col + 1; c++) {
        const t = tile(c, r)
        if (containsPolygon(t.points, x, y)) return surface(t)
        const d = Math.hypot(x - t.center[0], (y - t.center[1]) * 2)
        if (d < distance) {
          distance = d
          best = t
        }
      }
    }
    return surface(best)
  }
  function surface(cell) {
    return { center: cell.center, corners: cell.points, q: cell.c - Math.floor(cell.r / 2), r: cell.r }
  }
  function water(ctx, bounds, grid, detail = true) {
    ctx.fillStyle = '#246474'
    ctx.fillRect(bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1])
    ctx.drawImage(sea.img, sea.x, sea.y, sea.w, sea.h)
    eachHex(bounds, (c, r) => {
      const x = (c + (r & 1) / 2) * HEX_WIDTH,
        y = r * ROW_HEIGHT
      if (grid) {
        const points = corners.map(([dx, dy]) => [x + dx, y + dy])
        line(ctx, [points[5], points[0], points[1], points[2]], 'rgba(183,229,209,.26)', 0.55)
      }
      if (!detail) return
      for (let j = 0; j < 6; j++) {
        const u = x + (random(c, r, 22 + j) - 0.5) * 29,
          v = y + (random(c, r, 29 + j) - 0.5) * 13
        const span = 1 + random(c, r, 41 + j) * 5.5
        ctx.beginPath()
        ctx.moveTo(u - span / 2, v)
        ctx.bezierCurveTo(u, v + 0.7, u + span * 0.18, v - 0.7, u + span / 2, v - 0.2)
        ctx.lineWidth = 0.2 + random(c, r, 55 + j) * 0.35
        ctx.strokeStyle = j % 3 === 0 ? 'rgba(21,85,103,.23)' : 'rgba(197,233,201,.30)'
        ctx.stroke()
      }
    })
  }
  function ground(ctx, bounds, outer, grid, detail = true) {
    const fieldInk = detail ? fieldPattern(ctx) : null
    const lattice = new Path2D()
    eachHex(bounds, (c, r) => {
      const t = tile(c, r),
        { points, center, vertices, z, kind } = t
      const base = palettes[kind],
        variation = 0.94 + random(c, r, 6) * 0.13
      const color = outer ? [base[0] * 0.94, base[1] * 0.96, base[2] * 1.06] : base
      polygon(ctx, points, rgb(color, variation))
      ctx.strokeStyle = rgb(color, variation)
      ctx.lineWidth = 0.45
      ctx.stroke()
      for (let j = 0; j < 6; j++) {
        const k = (j + 1) % 6,
          light = faceLight(z, vertices[j], vertices[k])
        polygon(ctx, [points[j], points[k], center], rgb(color, variation * light))
      }
      if (grid) {
        lattice.moveTo(...points[5])
        lattice.lineTo(...points[0])
        lattice.lineTo(...points[1])
        lattice.lineTo(...points[2])
      }
    })
    ctx.save()
    if (fieldInk) {
      const { canvas } = ctx
      farmSurface.width = canvas.width
      farmSurface.height = canvas.height
      const pen = farmSurface.getContext('2d')
      pen.setTransform(ctx.getTransform())
      pen.fillStyle = fieldInk
      pen.fillRect(bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1])
      pen.globalCompositeOperation = 'destination-in'
      pen.drawImage(cultivated.img, cultivated.x, cultivated.y, cultivated.w, cultivated.h)
      ctx.save()
      ctx.resetTransform()
      ctx.globalAlpha = 0.74
      ctx.drawImage(farmSurface, 0, 0)
      ctx.restore()
    }
    if (detail && material.image) {
      const grain = ctx.createPattern(material.image, 'repeat')
      grain.setTransform(new DOMMatrix([0.205, 0, 0, 0.113, 0, 0]))
      ctx.globalAlpha = 0.71
      ctx.globalCompositeOperation = 'soft-light'
      ctx.fillStyle = grain
      ctx.fillRect(bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1])
    }
    ctx.restore()
    if (grid) {
      ctx.strokeStyle = 'rgba(240,229,173,.43)'
      ctx.lineWidth = 0.62
      ctx.stroke(lattice)
    }
  }
  function objects(ctx, bounds, outer) {
    eachHex(bounds, (c, r) => {
      const { kind, altitude, center } = tile(c, r),
        [x, y] = center,
        chance = random(c, r, 13),
        scale = random(c, r, 22)
      let sprite, width
      if (altitude > 490 && chance < 0.2 + Math.min(altitude / 1650, 0.66)) {
        sprite = ['ridge', 'outcrop', 'massif', 'karst', 'ridge'][Math.floor(random(c, r, 42) * 5)]
        width = 30 + Math.min(altitude * 0.015, 21) + scale * 12
      } else if (kind === 'forest' && chance < 0.82) {
        sprite =
          altitude < 210 && scale < 0.23
            ? 'palms'
            : ['bamboo', 'jungle', 'bamboo', 'bloom', 'ridge'][Math.floor(random(c, r, 43) * 5)]
        width = 23 + scale * 20
      } else if (kind === 'urban' && chance < 0.64) {
        sprite = 'village'
        width = 16 + scale * 9
      } else if ((kind === 'fields' || kind === 'paddy') && chance < 0.085) {
        sprite = kind === 'paddy' ? 'paddy' : 'terrace'
        width = 17 + scale * 9
      } else if (altitude < 120 && chance > 0.91) {
        sprite = 'palms'
        width = 11 + scale * 9
      } else return
      if (outer) width *= 0.93
      const dx = (random(c, r, 60) - 0.5) * 12,
        dy = random(c, r, 61) * 4
      ctx.fillStyle = 'rgba(36,62,40,.22)'
      ctx.beginPath()
      ctx.ellipse(x + dx + width * 0.12, y + dy, width * 0.42, width * 0.099, -0.12, 0, Math.PI * 2)
      ctx.fill()
      piece(ctx, sprite, x + dx, y + dy, width)
      if (kind === 'forest' && chance < 0.29) {
        const companion = random(c, r, 25) > 0.45 ? 'bamboo' : 'jungle'
        piece(ctx, companion, x + dx - width * 0.27, y + dy + 2.8, width * (0.47 + scale * 0.18))
      }
    })
  }
  return { projectSurface, hexSurfaceAt, water, ground, objects }
}

function makeSurface() {
  return typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas')
}
