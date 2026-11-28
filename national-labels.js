// The country atlas uses actual capital and UNESCO coordinates. Labels may move
// sideways to keep the peninsula clear; the dot and its leader stay on the map.
const SVG = 'http://www.w3.org/2000/svg'
const prominence = [
  '10',
  '50',
  '40',
  '90',
  '57',
  '34',
  '65',
  '83',
  '30',
  '84',
  '71',
  '22',
  '41',
  '60',
  '86',
  '96',
  '58',
  '55',
  '49',
  '80',
  '20',
]
const phoneProminence = ['10', '50', '40', '83', '90', '34', '65', '57', '84', '71', '22', '86', '30']
const provincesForMarks = [
  '58',
  '55',
  '52',
  '53',
  '64',
  '63',
  '43',
  '47',
  '48',
  '49',
  '36',
  '45',
  '33',
  '31',
  '67',
  '60',
  '16',
  '14',
  '70',
  '76',
  '77',
  '20',
  '21',
  '23',
  '85',
  '80',
  '82',
  '81',
  '92',
  '96',
]
const sideOfPoint = new Map(
  Object.entries({
    10: 1,
    50: -1,
    57: 1,
    40: 1,
    30: -1,
    34: 1,
    65: -1,
    83: -1,
    90: 1,
    84: 1,
    71: -1,
    22: 1,
    41: -1,
    60: 1,
    86: -1,
    96: 1,
    58: -1,
    55: 1,
  }),
)
const seals = {
  capital:
    '<path d="M4 13h10M5 11h8M6 9.5h6L11 7H7zM7.5 7l1.5-5 1.5 5M4.3 11V9.6L5 8l.8 1.6M12.1 10 13 8l.8 1.7V11"/>',
  North: '<path d="m2.4 12 4.5-7 2.6 4L11.6 6l4 6zM5.8 7l1.3.9 1.1-.8"/><circle cx="11.8" cy="3.6" r="1"/>',
  Northeast:
    '<path d="M3 12.5h12M4.4 11V8.5l1.2-1.6 1.2 1.6V11m4.5 0V8.5l1.1-1.6 1.2 1.6V11M7.4 11V6.4L9 3l1.6 3.4V11"/>',
  Central:
    '<path d="m4 13 9-10m-4 5c-3 .2-4-1.5-3.6-3.6C8.1 4.6 9.2 6.3 9 8Zm-1.7 2.4c2.4-1.1 4.2-1 5.3.4-1.5 1.7-3.5 1.8-5.3-.4Z"/>',
  South: '<path d="m2.4 11.3 2 2h8.3l2-2zM8.6 10v-7l-4.3 7zM10.2 4.7v5.2h3.3z"/>',
  East: '<path d="M9 6.2c2-2 3.5-2.4 5.3-2.3-1 2.1-3.3 3-5.3 2.3Zm0 .8c-1.4-2-2.1-2.6-3.4-2.8"/><path d="M5 8.3c.8-1.7 3.3-2.2 4.7-1.3 2.7-.5 3.4 2.2 2 4.1-1.7 2.2-3.4 2.7-4.4 2.3-1.5-.6-2.8-2.9-2.3-5.1Z"/>',
  West: '<path d="M2.5 9c2.1 0 3.9-3.1 6.6-3.1 1.8 0 2.8.8 4.3 1.8M3 12.3c2.3.4 4.3-1.7 6.3-1.7 2.1 0 3.6 1.8 5.7 1.5M4.2 6.3l2.2-3 2.1 2"/>',
  place: '<path d="m9 2 5.3 5.4L9 13l-5.2-5.6z"/><circle cx="9" cy="7.5" r="1.6"/>',
}
const inks = [
  {
    text: 'Myanmar',
    kind: 'country',
    tilt: -16,
    anchors: [
      [96.75, 17.35],
      [95.35, 18.18],
      [95.1, 17.25],
      [96.15, 19.12],
      [95.1, 20.05],
      [97.25, 16.5],
    ],
  },
  {
    text: 'Laos',
    kind: 'country',
    tilt: -14,
    anchors: [
      [103.55, 19.5],
      [104.08, 18.85],
      [104.37, 18.12],
      [102.86, 20.1],
    ],
  },
  {
    text: 'Cambodia',
    kind: 'country',
    tilt: 4,
    anchors: [
      [105.0, 12.55],
      [105.8, 12.55],
      [105.05, 12.05],
      [104.85, 11.78],
    ],
  },
  {
    text: 'Gulf of Thailand',
    kind: 'sea',
    tilt: -13,
    anchors: [
      [101.53, 10.22],
      [101.6, 10.9],
      [102.0, 9.9],
    ],
  },
  {
    text: 'Andaman Sea',
    kind: 'sea',
    tilt: -15,
    anchors: [
      [96.12, 10.4],
      [95.84, 11.15],
      [95.6, 9.7],
      [96.2, 9.1],
    ],
  },
  {
    text: 'Vietnam',
    kind: 'country',
    tilt: -58,
    anchors: [
      [108.25, 14.65],
      [108.0, 13.0],
      [107.1, 16.0],
    ],
  },
  {
    text: 'Malaysia',
    kind: 'country',
    tilt: 8,
    anchors: [
      [102.03, 4.98],
      [101.95, 4.4],
      [101.54, 5.01],
    ],
  },
  {
    text: 'Khorat Plateau',
    kind: 'landform',
    tilt: -9,
    anchors: [
      [103.65, 16.05],
      [103.63, 15.36],
      [103.7, 16.95],
      [103.3, 15.6],
      [103.95, 16.29],
    ],
  },
  {
    text: 'Northern Hills',
    kind: 'landform',
    tilt: -16,
    anchors: [
      [99.75, 18.18],
      [100.14, 18.25],
      [99.1, 17.91],
    ],
  },
  {
    text: 'Central Plain',
    kind: 'landform',
    tilt: -12,
    anchors: [
      [100.24, 15.03],
      [100.1, 14.78],
    ],
  },
  {
    text: 'Malay Peninsula',
    kind: 'landform',
    tilt: 52,
    anchors: [
      [99.48, 8.25],
      [99.25, 8.85],
    ],
  },
]
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const rounded = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
function provinceMetric(p, lens) {
  if (lens === 'population' && Number.isFinite(p.population))
    return 'Prov. pop. ' + compact.format(p.population)
  if (lens === 'gpp' && Number.isFinite(p.gpp)) return 'Prov. GPP ฿' + compact.format(p.gpp * 1e6)
  if (lens === 'density' && Number.isFinite(p.density)) return 'Prov. ' + rounded.format(p.density) + '/km²'
  if (lens === 'paddy' && Number.isFinite(p.paddy)) return 'Prov. paddy ' + rounded.format(p.paddy) + '%'
  return ''
}
function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}
function move(node, x, y) {
  node.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'
}
function box(left, top, w, h) {
  return { left, top, right: left + w, bottom: top + h }
}
function overlaps(a, b, gap = 0) {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap
}
function hudRects(container, width, height) {
  const game = container.closest('.game') || container.parentElement
  if (!game) return []
  const rect = container.getBoundingClientRect(),
    out = []
  for (const el of game.querySelectorAll(
    '.world-heading,.lens-dock,.camera-tools,.camera-menu,.dossier,.mission-strip,.command-dock,.overview-frame,.discover-visit,#layer-menu,[data-map-occluder]',
  )) {
    if (!el.getClientRects().length) continue
    const r = el.getBoundingClientRect()
    if (r.width > width * 0.94 && r.height > height * 0.94) continue
    out.push(box(r.x - rect.x - 4, r.y - rect.y - 4, r.width + 8, r.height + 8))
  }
  return out
}

export function createNationalLabels(container, { provinceData, heritage = [] }) {
  const records = Array.isArray(provinceData) ? provinceData : provinceData.provinces
  const byId = new Map(records.map((p) => [String(p.id), p]))
  const root = document.createElement('div')
  root.className = 'national-label-layer'
  root.setAttribute('aria-hidden', 'true')
  root.hidden = true
  const marks = svg('svg', { class: 'national-label-engraving', 'aria-hidden': 'true' })
  const leaders = svg('path', { class: 'national-label-leaders' }),
    dots = svg('g', { class: 'national-survey-dots' }),
    sites = svg('g', { class: 'national-heritage-marks' })
  marks.append(leaders, dots, sites)
  root.append(marks)
  container.append(root)
  const entries = new Map(),
    lettering = new Map(),
    glyphs = new Map()
  const measure = document.createElement('canvas').getContext('2d')
  function textWidth(str, font, spacing = 0) {
    measure.font = font
    return Math.ceil(measure.measureText(str).width + Math.max(0, str.length - 1) * spacing)
  }
  function badge(p) {
    const key = (p.isPlace ? 'place-' : '') + p.id
    if (entries.has(key)) return entries.get(key)
    const el = document.createElement('span'),
      name = document.createElement('b'),
      value = document.createElement('small')
    const type = p.isPlace ? 'place' : String(p.id) === '10' ? 'capital' : p.region
    const seal = svg('svg', {
      class: 'national-seal',
      viewBox: '0 0 18 16',
      'aria-hidden': 'true',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.15',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    })
    seal.innerHTML = seals[type] || seals.Central
    el.className = 'world-map-label national-city-banner'
    el.dataset.id = String(p.id)
    el.dataset.seal = type
    name.className = 'national-city-name'
    value.className = 'national-city-metric'
    el.append(seal, name, value)
    root.append(el)
    const entry = { el, name, value }
    entries.set(key, entry)
    return entry
  }
  function minor(key, kind, x, y) {
    let node = glyphs.get(key)
    if (!node) {
      if (kind === 'site') {
        node = svg('path', { d: 'M0 -3.9L3.6 0 0 3.9 -3.6 0Z M0 -1.1V1.1', class: 'national-heritage-glyph' })
        sites.append(node)
      } else {
        node = svg('circle', { r: 1.8, class: 'national-survey-glyph' })
        dots.append(node)
      }
      glyphs.set(key, node)
    }
    node.style.display = ''
    node.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')')
  }

  function layout({
    width,
    height,
    project,
    active,
    lens = 'terrain',
    layers = {},
    discovery,
    discoveryLanguage = 'en',
    picked = false,
    places = [],
  }) {
    root.hidden = false
    for (const { el } of entries.values()) el.hidden = true
    for (const el of lettering.values()) el.hidden = true
    for (const node of glyphs.values()) node.style.display = 'none'
    const noLabels = layers.labels === false
    const compactView = height < 490 || width < 570,
      portrait = width < 570 && height >= width
    root.classList.toggle('national-compact', compactView)
    const margin = compactView ? 5 : 10
    const blocked = hudRects(container, width, height),
      occupied = [...blocked],
      hits = [],
      anchors = []
    const fits = (r, gap = 3) =>
      r.left >= margin &&
      r.top >= margin &&
      r.right <= width - margin &&
      r.bottom <= height - margin &&
      !occupied.some((o) => overlaps(r, o, gap))
    const activeId = String(active?.id ?? active ?? '')
    const selected = byId.get(activeId)
    const cap = portrait
      ? height > 600
        ? 10
        : 7
      : height < 420
        ? 7
        : compactView
          ? 9
          : width > 1150 && height > 650
            ? 13
            : 11
    const mapInks = new Set()
    function placeInk(ink) {
      if (mapInks.has(ink.text) || (compactView && ink.kind === 'landform')) return false
      const size =
        ink.kind === 'country' ? (compactView ? 13 : 19) : ink.kind === 'sea' ? (compactView ? 13 : 18) : 12
      const track = ink.kind === 'country' ? (compactView ? 2 : 3) : ink.kind === 'landform' ? 1.2 : 0.45
      const word = ink.kind === 'sea' ? ink.text : ink.text.toUpperCase()
      const w = textWidth(word, (ink.kind === 'sea' ? 'italic ' : '') + size + 'px Georgia, serif', track)
      const radians = (ink.tilt * Math.PI) / 180
      const w2 = Math.abs(w * Math.cos(radians)) + Math.abs(size * Math.sin(radians))
      const h2 = Math.abs(w * Math.sin(radians)) + Math.abs(size * Math.cos(radians))
      for (const xy of ink.anchors) {
        const p = project(xy, 0)
        if (!p || p.visible === false) continue
        const rect = box(p.x - w2 / 2, p.y - h2 / 2, w2, h2)
        if (!fits(rect, compactView ? 3 : 6)) continue
        let el = lettering.get(ink.text)
        if (!el) {
          el = document.createElement('i')
          el.className = 'national-map-ink ink-' + ink.kind
          el.textContent = word
          root.prepend(el)
          lettering.set(ink.text, el)
        }
        el.hidden = false
        el.style.fontSize = size + 'px'
        el.style.letterSpacing = track + 'px'
        el.style.left = Math.round(p.x) + 'px'
        el.style.top = Math.round(p.y) + 'px'
        el.style.transform = 'translate(-50%,-50%) rotate(' + ink.tilt + 'deg)'
        occupied.push(rect)
        mapInks.add(ink.text)
        return true
      }
      return false
    }
    const list = []
    if (discovery)
      list.push(
        ...places.filter((p) => discovery.has(p.id)).map((p) => (p.isPlace ? p : { ...p, isPlace: true })),
      )
    if (!noLabels)
      list.push(selected, ...(compactView ? phoneProminence : prominence).map((id) => byId.get(id)))
    const shownCities = new Set(),
      seen = new Set(),
      lineParts = []
    let reservedLandform = false
    for (const p of list) {
      if (!compactView && !reservedLandform && hits.length >= 7) {
        reservedLandform = true
        // Give the largest interior landform the same cartographic priority
        // as a secondary city, after the principal capitals are legible.
        for (const ink of inks.filter((i) => i.kind === 'landform')) if (placeInk(ink)) break
      }
      if (!p || hits.length >= cap) continue
      const id = String(p.id),
        uid = (p.isPlace ? 'place-' : '') + id
      if (seen.has(uid)) continue
      seen.add(uid)
      const pos = project(p.isPlace ? p.coordinates : p.capital, 0)
      if (!pos || pos.visible === false || pos.x < 0 || pos.y < 0 || pos.x > width || pos.y > height) continue
      const pickedHere = !p.isPlace && id === activeId && Boolean(picked)
      const title =
        p.isPlace && discoveryLanguage === 'th' ? p.nameTh || p.name : id === '14' ? 'Ayutthaya' : p.name
      const value = pickedHere ? provinceMetric(p, lens) : ''
      const fontSize = compactView ? 10.5 : 12,
        labelH = compactView ? 17 : 20,
        sealW = compactView ? 15 : 18
      const w =
        sealW +
        textWidth(title, '600 ' + fontSize + 'px Barlow, "Noto Sans Thai", sans-serif', 0.05) +
        9 +
        (value ? textWidth(value, '600 10px Barlow, sans-serif') + 9 : 0)
      const dx = sideOfPoint.get(id) || (p.isPlace ? -1 : 1)
      const atX = (side, gap) => (side > 0 ? pos.x + gap : pos.x - w - gap)
      const candidates = [
        [atX(dx, 5), pos.y - labelH * 0.53],
        [atX(-dx, 5), pos.y - labelH * 0.53],
        [atX(dx, 5), pos.y - labelH - 4],
        [atX(dx, 5), pos.y + 4],
        [atX(-dx, 5), pos.y - labelH - 4],
        [atX(-dx, 5), pos.y + 4],
        [pos.x - w / 2, pos.y - labelH - 5],
        [pos.x - w / 2, pos.y + 5],
        [atX(dx, 10), pos.y - labelH - 12],
        [atX(-dx, 10), pos.y + 11],
      ]
      let rect
      for (const [x, y] of candidates) {
        const r = box(Math.round(x), Math.round(y), w, labelH)
        if (fits(r, compactView ? 2 : 4)) {
          rect = r
          break
        }
      }
      if (!rect) continue
      const e = badge(p)
      e.el.hidden = false
      e.el.dataset.selected = String(pickedHere)
      if (e.name.textContent !== title) e.name.textContent = title
      if (e.value.textContent !== value) e.value.textContent = value
      e.value.hidden = !value
      e.el.style.width = w + 'px'
      e.el.style.height = labelH + 'px'
      move(e.el, rect.left, rect.top)
      const tx = Math.min(rect.right, Math.max(rect.left, pos.x)),
        ty = Math.min(rect.bottom, Math.max(rect.top, pos.y))
      lineParts.push(
        'M' + pos.x.toFixed(1) + ' ' + pos.y.toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1),
      )
      anchors.push([pos.x, pos.y])
      minor('capital-' + uid, 'province', pos.x, pos.y)
      hits.push({ ...rect, p })
      occupied.push(rect)
      if (!p.isPlace) shownCities.add(id)
    }
    leaders.setAttribute('d', lineParts.join(' '))
    if (!noLabels) {
      const capNames = compactView ? (portrait ? 6 : 5) : 10
      for (const ink of inks) {
        if (mapInks.size >= capNames) break
        placeInk(ink)
      }
    }
    // These province survey points do not consume taps. Ground picking remains
    // available throughout the country, including visually unlabelled provinces.
    const symbolRects = []
    function freeSymbol(pos, r, gap) {
      if (!pos || pos.visible === false) return false
      const rect = box(pos.x - r, pos.y - r, 2 * r, 2 * r)
      return (
        fits(rect, gap) &&
        !symbolRects.some((other) => overlaps(rect, other, gap)) &&
        !anchors.some(([x, y]) => Math.hypot(x - pos.x, y - pos.y) < gap + 4)
      )
    }
    if (layers.heritage !== false) {
      let count = 0
      for (const s of heritage) {
        if (count >= (compactView ? 4 : 8)) break
        const pos = project(s.coordinates, 0)
        if (!freeSymbol(pos, 4, compactView ? 2 : 3)) continue
        minor('heritage-' + s.id, 'site', pos.x, pos.y)
        symbolRects.push(box(pos.x - 4, pos.y - 4, 8, 8))
        count++
        const record = { ...s, site: true, id: 'unesco-' + s.id }
        hits.push({ ...box(pos.x - 5, pos.y - 5, 10, 10), p: record })
      }
    }
    if (!noLabels) {
      let pins = 0
      for (const id of provincesForMarks) {
        if (pins >= (compactView ? 8 : 20)) break
        const p = byId.get(id)
        if (!p || shownCities.has(id)) continue
        const pos = project(p.capital, 0)
        if (!freeSymbol(pos, 2, 5)) continue
        minor('minor-' + id, 'province', pos.x, pos.y)
        symbolRects.push(box(pos.x - 2, pos.y - 2, 4, 4))
        pins++
      }
    }
    return hits
  }
  return {
    layout,
    hide() {
      root.hidden = true
    },
    destroy() {
      root.remove()
      entries.clear()
      glyphs.clear()
      lettering.clear()
    },
  }
}
