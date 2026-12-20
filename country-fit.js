// Preserve the entire Thai silhouette while letting corner controls share its
// surrounding sea. The capital and the box around the mainland alone miss islands.
export function countryBoundary(geo) {
  const features = [geo.countries.find((c) => c.code === 'THA'), ...geo.provinces].filter(Boolean)
  const seen = new Set(),
    points = []
  for (const { geometry } of features) {
    const rings = geometry.type === 'MultiPolygon' ? geometry.coordinates.flat() : geometry.coordinates
    for (const ring of rings)
      for (const p of ring) {
        const key = p[0] + ',' + p[1]
        if (!seen.has(key)) {
          seen.add(key)
          points.push(p)
        }
      }
  }
  return points
}

const hud =
  '.hud-council,.lens-dock,.overview-frame,.camera-tools,#dossier-content,#mission-strip,.discover-visit,.play-nav,#journey-card'
export function fitViewport(canvas, width, height) {
  const rect = canvas.getBoundingClientRect()
  const margin = Math.max(9, Math.min(28, Math.min(width, height) * 0.046))
  const obstacles = []
  for (const element of (canvas.closest('main') ?? document).querySelectorAll(hud)) {
    const b = element.getBoundingClientRect()
    if (!b.width || !b.height || getComputedStyle(element).visibility === 'hidden') continue
    const left = b.left - rect.left,
      top = b.top - rect.top
    if (left >= width || top >= height || left + b.width <= 0 || top + b.height <= 0) continue
    obstacles.push([left - 5, top - 5, left + b.width + 5, top + b.height + 5])
  }
  return { width, height, margin, obstacles }
}
export function observeFitHud(canvas, changed) {
  const observer = new ResizeObserver(changed)
  for (const el of (canvas.closest('main') ?? document).querySelectorAll(hud)) observer.observe(el)
  return observer
}

// Fit latitude bands rather than a solid rectangle: Phuket and the southern
// border can occupy the space between the minimap and the lens selector.
export function fitShape(points, { width, height, margin, obstacles }) {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity
  for (const [x, y] of points) {
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  const w = x1 - x0,
    h = y1 - y0,
    bandCount = 28
  const bands = Array.from({ length: bandCount }, () => [Infinity, -Infinity])
  for (const [x, y] of points) {
    const b = bands[Math.min(bandCount - 1, Math.floor(((y - y0) / h) * bandCount))]
    b[0] = Math.min(b[0], x - x0)
    b[1] = Math.max(b[1], x - x0)
  }
  function placement(scale) {
    const maxX = width - margin - scale * w,
      maxY = height - margin - scale * h
    const mx = (margin + maxX) / 2,
      my = (margin + maxY) / 2
    // At maximum occupancy the long axis has almost no slack. Try the middle
    // first, then use the available vertical slack to clear sticky edge controls.
    let best,
      cost = Infinity
    for (const f of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1]) {
      const y = my + (maxY - my) * f,
        blocked = []
      for (const [left, top, right, bottom] of obstacles) {
        const start = Math.max(0, Math.floor(((top - y) / (scale * h)) * bandCount))
        const end = Math.min(bandCount - 1, Math.floor(((bottom - y) / (scale * h)) * bandCount))
        let west = Infinity,
          east = -Infinity
        for (let j = start; j <= end; j++) {
          west = Math.min(west, bands[j][0])
          east = Math.max(east, bands[j][1])
        }
        if (east >= west) blocked.push([left - east * scale, right - west * scale])
      }
      blocked.sort((a, b) => a[0] - b[0])
      let low = margin
      function consider(left, right) {
        if (right < left) return
        const x = Math.max(left, Math.min(right, mx)),
          d = (x - mx) ** 2 + (y - my) ** 2
        if (d < cost) {
          best = { scale, x: x - x0 * scale, y: y - y0 * scale }
          cost = d
        }
      }
      for (const [l, r] of blocked) {
        consider(low, Math.min(maxX, l))
        low = Math.max(low, r)
      }
      consider(low, maxX)
      if (cost < 0.01) break
    }
    return best
  }
  const maximum = Math.min((width - 2 * margin) / w, (height - 2 * margin) / h)
  const largest = placement(maximum)
  if (largest) return largest
  let low = maximum * 0.12,
    high = maximum,
    best = placement(low)
  for (let i = 0; i < 11; i++) {
    const middle = (low + high) / 2,
      frame = placement(middle)
    if (frame) {
      low = middle
      best = frame
    } else high = middle
  }
  return (
    best ?? {
      scale: maximum,
      x: width / 2 - ((x0 + x1) * maximum) / 2,
      y: height / 2 - ((y0 + y1) * maximum) / 2,
    }
  )
}
