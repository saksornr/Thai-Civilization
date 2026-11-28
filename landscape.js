import { piece, project } from './terrain.js'
export const BAKED_BOUNDS = [-2000, -690, 2400, 900]
export const TERRAIN_TILE_SIZE = 224
const harbors = [
  [100.59, 13.12, 'longtail', 14],
  [100.31, 12.53, 'sailboat', 22],
  [101.58, 12.41, 'longtail', 12],
  [98.36, 7.69, 'sailboat', 16],
  [99.97, 9.26, 'longtail', 14],
]
const overlap = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]
export function compileGeometry(geometry, projection) {
  const path = new Path2D()
  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  const line = geometry.type === 'LineString' || geometry.type === 'MultiLineString'
  let parts
  if (geometry.type === 'MultiPolygon') parts = geometry.coordinates.flat()
  else if (geometry.type === 'Polygon' || geometry.type === 'MultiLineString')
    parts = geometry.coordinates
  else if (geometry.type === 'LineString') parts = [geometry.coordinates]
  else parts = []
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      const [x, y] = projection(part[i])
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

export function paintTerrainTile(surface, { col, row, res }, scene) {
  const size = TERRAIN_TILE_SIZE
  const pixels = Math.ceil(size * res)
  const scale = pixels / size
  const left = col * size, top = row * size
  const pad = 1 / scale
  surface.width = surface.height = pixels + 2
  const brush = surface.getContext('2d', { alpha: false })
  brush.setTransform(scale, 0, 0, scale, 1 - left * scale, 1 - top * scale)
  paintLandscape(brush, [left - pad, top - pad, left + size + pad, top + size + pad], scene, res > 0.83)
  return surface
}
// Used by streamed high-resolution chunks and by the optional overview bake tool.
export function paintLandscape(
  brush,
  bounds,
  { world, countries, thailand, rivers, layers },
  detail = true,
) {
  brush.fillStyle = '#327f8a'
  brush.fillRect(bounds[0], bounds[1], bounds[2] - bounds[0], bounds[3] - bounds[1])
  world.water(brush, bounds, layers.grid, detail)
  const region = countries.filter((c) => overlap(c.bounds, bounds))
  const inTile = [true, false]
    .map((outer) => {
      const mask = new Path2D()
      const included = region.filter((c) => (c !== thailand) === outer)
      for (const c of included) mask.addPath(c.path)
      return { mask, outer, included }
    })
    .filter((item) => item.included.length)
  brush.lineJoin = brush.lineCap = 'round'
  for (const { mask } of inTile) {
    for (const [width, color] of [
      [13, 'rgba(137,206,179,.25)'],
      [7.0, 'rgba(125,197,164,.59)'],
      [3.2, '#95c3a3'],
      [1.7, '#e5d69d'],
    ]) {
      brush.lineWidth = width
      brush.strokeStyle = color
      brush.stroke(mask)
    }
  }
  for (const { mask, outer } of inTile) {
    brush.save()
    brush.clip(mask)
    world.ground(brush, bounds, outer, layers.grid, detail)
    brush.restore()
  }
  if (layers.rivers) {
    for (const river of rivers)
      if (overlap(river.bounds, bounds)) {
        const width = river.rank < 5 ? 2.12 : 1.05
        for (const [weight, color] of [
          [width + 1.35, 'rgba(89,111,58,.66)'],
          [width + 0.66, '#c9d097'],
          [width, '#4d9d9c'],
          [width * 0.35, '#a1d6bd'],
        ]) {
          brush.lineWidth = weight
          brush.strokeStyle = color
          brush.stroke(river.path)
        }
      }
  }
  if (layers.relief) {
    for (const { mask, outer } of inTile) {
      brush.save()
      brush.clip(mask)
      world.objects(brush, bounds, outer)
      brush.restore()
    }
    for (const [lon, lat, name, width] of harbors) {
      const [x, y] = project([lon, lat])
      if (overlap(bounds, [x - width, y - width, x + width, y + width])) piece(brush, name, x, y, width)
    }
  }
}
