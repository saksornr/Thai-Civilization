import { reservePlayPin } from './culture-pins.js'
import { createProvincePlaque } from './province-plaques.js'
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
export const countryPlaqueZoom = 1.25
export const detailTileRadius = 24

const thaiMapNames={Myanmar:'เมียนมา',Laos:'ลาว',Cambodia:'กัมพูชา','Gulf of Thailand':'อ่าวไทย','Andaman Sea':'ทะเลอันดามัน',Vietnam:'เวียดนาม',Malaysia:'มาเลเซีย','Khorat Plateau':'ที่ราบสูงโคราช','Northern Hills':'ทิวเขาภาคเหนือ','Central Plain':'ที่ราบภาคกลาง','Malay Peninsula':'คาบสมุทรมลายู'}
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
function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}
function move(node, x, y) {
  const transform = 'translate(' + Math.round(x) + 'px, ' + Math.round(y) + 'px)'
  if (node.style.transform !== transform) node.style.transform = transform
}
function box(left, top, w, h) {
  return { left, top, right: left + w, bottom: top + h }
}
function overlaps(a, b, gap = 0) {
  return a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap
}
const hudSelector = '.world-heading,.lens-dock,.camera-tools,.camera-menu,.dossier,.mission-strip,.command-dock,.overview-frame,.discover-visit,#minigames-open,#layer-menu,[data-map-occluder]'
function hudRects(container, elements, width, height) {
  const rect = container.getBoundingClientRect(),
    out = []
  for (const el of elements) {
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue
    if (r.width > width * 0.94 && r.height > height * 0.94) continue
    out.push(box(r.x - rect.x - 4, r.y - rect.y - 4, r.width + 8, r.height + 8))
  }
  return out
}

export function createNationalLabels(container, { provinceData, heritage = [], onActivate, onInvalidate }) {
  const records = Array.isArray(provinceData) ? provinceData : provinceData.provinces
  const byId = new Map(records.map((p) => [String(p.id), p]))
  const root = document.createElement('div')
  root.className = 'national-label-layer'
  root.addEventListener('keydown', event => {
    const pill = event.target.closest('.province-plaque')
    if (!pill || event.repeat || !['Enter', ' '].includes(event.key)) return
    event.preventDefault()
    onActivate?.(byId.get(pill.dataset.id))
  })
  root.hidden = true
  const marks = svg('svg', { class: 'national-label-engraving', 'aria-hidden': 'true' })
  const leaders = svg('path', { class: 'national-label-leaders' }),
    dots = svg('g', { class: 'national-survey-dots' }),
    sites = svg('g', { class: 'national-heritage-marks' })
  marks.append(leaders, dots, sites)
  root.append(marks)
  container.append(root)
  const game = container.closest('.game') || container.parentElement
  const hudElements = [...game.querySelectorAll(hudSelector)]
  let hudLayout,pinObstacles=[]
  function obstacles(width, height) {
    if (!hudLayout || hudLayout.width !== width || hudLayout.height !== height)
      hudLayout = { width, height, rects: hudRects(container, hudElements, width, height) }
    return hudLayout.rects
  }
  const entries = new Map(),
    lettering = new Map(),
    glyphs = new Map()
  const measure = document.createElement('canvas').getContext('2d')
  const textWidths = new Map()
  function textWidth(str, font, spacing = 0) {
    const key = JSON.stringify([str, font, spacing])
    if (!textWidths.has(key)) {
      measure.font = font
      textWidths.set(key, Math.ceil(measure.measureText(str).width + Math.max(0, str.length - 1) * spacing))
    }
    return textWidths.get(key)
  }
  const plaques = new Map()
  function provinceBadge(p, tier) {
    const key = p.id + '-' + tier + '-' + document.documentElement.lang
    let entry = plaques.get(key)
    if (!entry) {
      const el = createProvincePlaque(p, tier)
      el.hidden = true
      root.append(el)
      entry = { el, width: 0, height: 0 }
      plaques.set(key, entry)
    }
    const statistics=document.body.classList.contains('statistical-lens')
    if(entry.statistics!==statistics){
      entry.statistics=statistics
      entry.width=0
    }
    return entry
  }
  function measurePlaques(entries) {
    if (!entries.size) return
    // Reveal all new plaques before the first size read. Measuring them one
    // at a time would force layout again for every newly visible province.
    for (const entry of entries) {
      entry.wasHidden = entry.el.hidden
      entry.el.hidden = false
    }
    for (const entry of entries) {
      entry.width = entry.el.offsetWidth
      entry.height = entry.el.offsetHeight
    }
    for (const entry of entries) entry.el.hidden = entry.wasHidden
  }
  let previous = new Set()
  let visible = new Set()
  function begin() {
    if (root.hidden) root.hidden = false
  }
  function finish() {
    for (const el of previous) if (!visible.has(el)) el.setAttribute('hidden', '')
    const reusable = previous
    previous = visible
    visible = reusable
    visible.clear()
  }
  function reveal(el) {
    if (el.hasAttribute('hidden')) el.removeAttribute('hidden')
    visible.add(el)
  }
  function show(entry, rect, selected) {
    reveal(entry.el)
    const state = String(Boolean(selected))
    if (entry.el.dataset.selected !== state) entry.el.dataset.selected = state
    move(entry.el, rect.left, rect.top)
  }
  function local({ width, height, points, reserved = [], active, hovered, picked }) {
    begin()
    const occupied = [...obstacles(width, height), ...reserved]
    const buildings = points.map(pt => pt.buildingBounds).filter(Boolean)
    const hits = [], lines = []
    const limit = Math.min(26, Math.max(6, Math.round(width / 76)))
    // The selected and hovered provinces get the first opportunity for a full plaque.
    const priority = p => p.id === active && picked ? 2 : p.id === hovered ? 1 : 0
    const ordered = points.filter(({ x, y }) => x >= 0 && y >= 0 && x <= width && y <= height)
      .sort((a, b) => priority(b.p) - priority(a.p))
    const unmeasured = new Set()
    for (const point of ordered) {
      const { p, radius } = point
      const base = radius < 8 ? 'country' : 'region'
      point.badges = radius > detailTileRadius ? [provinceBadge(p, 'local'), provinceBadge(p, base)] : [provinceBadge(p, base)]
      for (const entry of point.badges) if (!entry.width) unmeasured.add(entry)
    }
    measurePlaques(unmeasured)
    for (const { p, x, y, badges } of ordered) {
      if (hits.length >= limit) break
      for (const entry of badges) {
        const { width: w, height: h } = entry
        const inside = left => Math.max(3, Math.min(width - w - 3, left))
        const left = inside(x - w / 2)
        const slots = [[left, y - h - 6]]
        if (entry.el.dataset.tier === 'local') {
          const centered = box(Math.round(left), Math.round(y - h - 6), w, h)
          if (occupied.some(other => overlaps(other, centered, 4))) continue
          // Move sideways around another building, keeping the pointer over
          // our own roof. A competing plaque takes precedence and stays put.
          for (const pointerX of [0.75, 0.25, 0.95, 0.05])
            slots.push([inside(x - w * pointerX), y - h - 6])
        } else slots.push([x + 6, y - h - 6], [x - w - 6, y - h - 6])
        let rect
        for (const [slotX, slotY] of slots) {
          let candidate = box(Math.round(slotX), Math.round(slotY), w, h)
          if (occupied.some(other => overlaps(other, candidate, 4))) continue
          // A nearby roof can sit just behind this one. Raise the plaque a
          // short distance while keeping the pointer on its own settlement.
          for (const roof of buildings.filter(r => overlaps(r, candidate, 4))) {
            candidate = box(candidate.left, Math.min(candidate.top, Math.floor(roof.top - h - 5)), w, h)
          }
          if (slotY - candidate.top > 30 || candidate.left < 3 || candidate.top < 3 ||
              candidate.right > width - 3 || candidate.bottom > height - 3) continue
          if (buildings.some(other => overlaps(other, candidate, 4)) ||
              occupied.some(other => overlaps(other, candidate, 4))) continue
          rect = candidate
          break
        }
        if (!rect) continue
        const pointerX = Math.max(6, Math.min(w - 6, x - rect.left)) + 'px'
        if (entry.el.style.getPropertyValue('--pointer-x') !== pointerX) entry.el.style.setProperty('--pointer-x', pointerX)
        const pointer = rect.bottom <= y ? 'bottom' : 'none'
        if (entry.el.dataset.pointer !== pointer) entry.el.dataset.pointer = pointer
        show(entry, rect, p.id === active && picked)
        const tx = Math.max(rect.left + 2, Math.min(rect.right - 2, x))
        const ty = Math.min(rect.bottom, Math.max(rect.top, y))
        lines.push('M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1))
        occupied.push(rect)
        hits.push({ ...rect, bottom: rect.bottom + (pointer === 'bottom' ? 4 : 0), p })
        break
      }
    }
    leaders.setAttribute('d', lines.join(' '))
    finish()
    return hits
  }
  function placeBadge(p) {
    const key = p.id
    if (entries.has(key)) return entries.get(key)
    const el = document.createElement('span'),
      name = document.createElement('b')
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
    seal.innerHTML = '<path d="m9 2 5.3 5.4L9 13l-5.2-5.6z"/><circle cx="9" cy="7.5" r="1.6"/>'
    el.className = 'world-map-label national-city-banner'
    el.dataset.id = String(p.id)
    el.dataset.seal = 'place'
    name.className = 'national-city-name'
    el.append(seal, name)
    root.append(el)
    const entry = { el, name }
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
    reveal(node)
    const transform = 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'
    if (node.getAttribute('transform') !== transform) node.setAttribute('transform', transform)
  }

  function layout({
    width,
    height,
    project,
    active,
    layers = {},
    discovery,
    discoveryLanguage = 'en',
    picked = false,
    marker,
    itinerary,
    places = [],
  }) {
    begin()
    const noLabels = layers.labels === false
    const compactView = height < 490 || width < 570,
      portrait = width < 570 && height >= width
    root.classList.toggle('national-compact', compactView)
    const margin = compactView ? 5 : 10
    const occupied = [...obstacles(width, height), ...(marker?[marker]:[])],
      hits = [],
      anchors = []
    const play=layers.culture&&reservePlayPin(itinerary,project,width,height,occupied)
    if(play)occupied.push(play)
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
      const word = document.documentElement.lang==='th'?thaiMapNames[ink.text]:ink.kind==='sea'?ink.text:ink.text.toUpperCase()
      const w = textWidth(word, (ink.kind === 'sea' ? 'italic ' : '') + size + 'px Georgia, serif', track)
      const radians = (ink.tilt * Math.PI) / 180
      const w2 = Math.abs(w * Math.cos(radians)) + Math.abs(size * Math.sin(radians))
      const h2 = Math.abs(w * Math.sin(radians)) + Math.abs(size * Math.cos(radians))
      for (const xy of ink.anchors) {
        const p = project(xy, 0)
        if (!p || p.visible === false) continue
        const rect = box(p.x - w2 / 2, p.y - h2 / 2, w2, h2)
        if (!fits(rect, compactView ? 3 : 6)) continue
        let el = lettering.get(word)
        if (!el) {
          el = document.createElement('i')
          el.className = 'national-map-ink ink-' + ink.kind
          el.setAttribute('aria-hidden', 'true')
          el.textContent = word
          root.prepend(el)
          lettering.set(word, el)
        }
        reveal(el)
        const styles = {
          fontSize: size + 'px',
          letterSpacing: track + 'px',
          left: Math.round(p.x) + 'px',
          top: Math.round(p.y) + 'px',
          transform: 'translate(-50%, -50%) rotate(' + ink.tilt + 'deg)',
        }
        for (const [property, value] of Object.entries(styles)) {
          if (el.style[property] !== value) el.style[property] = value
        }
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
    const unmeasured = new Set()
    for (const p of list) {
      if (!p || p.isPlace) continue
      const entry = provinceBadge(p, 'country')
      if (!entry.width) unmeasured.add(entry)
    }
    measurePlaques(unmeasured)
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
        p.isPlace && discoveryLanguage === 'th' ? p.nameTh || p.name : p.name
      const entry = p.isPlace ? placeBadge(p) : provinceBadge(p, 'country')
      const labelH = p.isPlace ? (compactView ? 17 : 20) : entry.height
      const w = p.isPlace ? (compactView ? 15 : 18) + 9 +
        textWidth(title, '600 ' + (compactView ? 10.5 : 12) + 'px Barlow, "Noto Sans Thai", sans-serif') : entry.width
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
      if (p.isPlace) {
        if (entry.name.textContent !== title) entry.name.textContent = title
        if (entry.el.style.width !== w + 'px') entry.el.style.width = w + 'px'
        if (entry.el.style.height !== labelH + 'px') entry.el.style.height = labelH + 'px'
      }
      if (entry.el.dataset.pointer !== 'none') entry.el.dataset.pointer = 'none'
      show(entry, rect, pickedHere)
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
    finish()
    pinObstacles=occupied.filter(r=>r!==play)
    return hits
  }
  function invalidate() {
    hudLayout = undefined
    onInvalidate?.()
  }
  const resized = new ResizeObserver(invalidate)
  const hudChanged = new MutationObserver(invalidate)
  resized.observe(container)
  for (const el of hudElements) {
    resized.observe(el)
    hudChanged.observe(el, { attributeFilter: ['hidden', 'aria-expanded'] })
  }
  hudChanged.observe(document.body, { attributeFilter: ['data-map-tier', 'data-province-picked'] })
  document.addEventListener('atlas:hud-layout', invalidateFonts)
  function invalidateFonts() {
    for (const entry of plaques.values()) entry.width = 0
    textWidths.clear()
    invalidate()
  }
  document.fonts?.addEventListener('loadingdone', invalidateFonts)
  document.fonts?.ready.then(() => { if (root.isConnected) invalidateFonts() })
  return {
    layout,
    pinObstacles:()=>pinObstacles,
    local,
    destroy() {
      resized.disconnect()
      hudChanged.disconnect()
      document.removeEventListener('atlas:hud-layout', invalidateFonts)
      document.fonts?.removeEventListener('loadingdone', invalidateFonts)
      root.remove()
      entries.clear()
      plaques.clear()
      glyphs.clear()
      lettering.clear()
    },
  }
}
