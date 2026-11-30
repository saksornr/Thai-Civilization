// Route coordinates match the perspective map's point-up, 22-unit hex grid.
const radius = 22
const width = Math.sqrt(3) * radius
const rowHeight = radius * 1.5
const longitudeScale = 96.5926
const neighbors = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]
export const keyOf = ({ q, r }) => q + ',' + r
export const distance = (a, b) => Math.max(Math.abs(a.q-b.q), Math.abs(a.r-b.r), Math.abs(a.q+a.r-b.q-b.r))
export const centerOf = ({ q, r }) => [100 + width * (q + r / 2) / longitudeScale, 15 - r * rowHeight / 100]
export function hexFor(lon, lat) {
  const z = (15 - lat) * 100
  const x = (lon - 100) * longitudeScale
  const row = Math.round(z / rowHeight)
  let best, error = Infinity
  for (let r = row - 1; r <= row + 1; r++) {
    const q = Math.round(x / width - r / 2)
    const d = (x - width * (q + r / 2)) ** 2 + (z - r * rowHeight) ** 2
    if (d < error) {
      best = { q, r }
      error = d
    }
  }
  return best
}
const stepFrom = (cell, [dq, dr]) => ({ q: cell.q + dq, r: cell.r + dr })

function polygonIndex(features) {
  return features.flatMap(({ geometry }) => (geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates])
    .map(rings => {
      const [outer] = rings
      let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity
      for (const [lon, lat] of outer) {
        west = Math.min(west, lon); east = Math.max(east, lon)
        south = Math.min(south, lat); north = Math.max(north, lat)
      }
      return { rings, west, east, south, north }
    }))
}

function inRing(ring, lon, lat) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
function covers(polygons, lon, lat) {
  return polygons.some(({ rings, west, east, south, north }) => lon >= west && lon <= east &&
    lat >= south && lat <= north && inRing(rings[0], lon, lat) &&
    !rings.slice(1).some(ring => inRing(ring, lon, lat)))
}

export function createElephantGrid({ countries, provinces }) {
  const thailand = countries.filter(c => c.code === 'THA' || c.name === 'Thailand')
  const land = polygonIndex([...thailand, ...provinces])
  const other = polygonIndex(countries.filter(c => !thailand.includes(c)))
  const classifications = new Map(), distances = new Map()
  function kind(cell) {
    const key = keyOf(cell)
    if (!classifications.has(key)) {
      const [lon, lat] = centerOf(cell)
      const type = covers(land, lon, lat) ? 'land' : covers(other, lon, lat) ? 'foreign' : 'water'
      classifications.set(key, type)
    }
    return classifications.get(key)
  }
  function shoreDistance(cell) {
    const key = keyOf(cell)
    if (!distances.has(key)) {
      let nearest = Infinity
      for (let dq = -2; dq <= 2; dq++) {
        for (let dr = -2; dr <= 2; dr++) {
          const candidate = stepFrom(cell, [dq, dr])
          const steps = distance(cell, candidate)
          if (steps <= 2 && steps < nearest && kind(candidate) === 'land') nearest = steps
        }
      }
      distances.set(key, nearest)
    }
    return distances.get(key)
  }
  function passable(cell) {
    const type = kind(cell)
    return type === 'land' || (type === 'water' && shoreDistance(cell) <= 2)
  }
  function route(start, target, walkingOnly = false) {
    const allowed = walkingOnly ? cell => kind(cell) === 'land' : passable
    if (!allowed(start) || !allowed(target)) return null
    const end = keyOf(target)
    const startKey = keyOf(start)
    const open = new Map([[startKey, { cell: start, score: distance(start, target) }]])
    const costs = new Map([[startKey, 0]])
    const from = new Map()
    while (open.size) {
      let nextKey, next
      for (const [key, entry] of open) {
        if (!next || entry.score < next.score) {
          nextKey = key
          next = entry
        }
      }
      if (nextKey === end) {
        const path = [target]
        while (from.has(keyOf(path.at(-1)))) path.push(from.get(keyOf(path.at(-1))))
        return path.reverse()
      }
      open.delete(nextKey)
      for (const step of neighbors) {
        const cell = stepFrom(next.cell, step)
        if (!allowed(cell)) continue
        const key = keyOf(cell)
        const cost = costs.get(nextKey) + (kind(cell) === 'land' ? 1 : 1.5)
        if (cost >= (costs.get(key) ?? Infinity)) continue
        costs.set(key, cost)
        from.set(key, next.cell)
        open.set(key, { cell, score: cost + distance(cell, target) })
      }
    }
    return null
  }
  function nearestLand(lon, lat) {
    const origin = hexFor(lon, lat)
    if (kind(origin) === 'land') return origin
    for (let ring = 1; ring <= 4; ring++) {
      for (let dq = -ring; dq <= ring; dq++) {
        for (let dr = -ring; dr <= ring; dr++) {
          const cell = stepFrom(origin, [dq, dr])
          if (distance(origin, cell) === ring && kind(cell) === 'land') return cell
        }
      }
    }
    throw new Error('No Thai land close to the elephant camp')
  }
  return { kind, shoreDistance, passable, route, nearestLand }
}
