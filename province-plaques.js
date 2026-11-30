// Province data stays attached to its capital anchor at every camera scale.
import { icon } from './icons.js'
import { formatMetric, sectorInfo } from './atlas-metrics.js'

const exact = new Intl.NumberFormat('en')
const figures = ['agriculture', 'manufacturing', 'gpp', 'education', 'arts']
const sectorTitle = p => p.leadingSector ? sectorInfo(p.leadingSector)?.title : null

function part(tag, cls, text) {
  const el = document.createElement(tag)
  el.className = cls
  if (text != null) el.textContent = text
  return el
}
function glyph(key, cls) {
  const el = part('i', cls)
  el.innerHTML = icon(key)
  return el
}
export function provinceTooltip(p) {
  if(document.documentElement.lang==='th')return [p.thai||p.name,'ที่ตั้งศาลากลางหรือศูนย์กลางจังหวัด',Number.isFinite(p.population)?'ประชากร '+exact.format(p.population)+' คน':''].filter(Boolean).join(' · ')
  const lines = [p.name + ' Province · capital marker']
  if (Number.isFinite(p.population)) lines.push(exact.format(p.population) + ' provincial residents')
  if (Number.isFinite(p.growthRate)) lines.push('Annual population change ' + formatMetric('growthRate', p.growthRate))
  if (sectorTitle(p)) lines.push(sectorTitle(p) + ' · largest GPP sector')
  return lines.join('\n')
}

export function showMapTip(tip, text, x, y, width, height) {
  if (tip.textContent !== text) tip.textContent = text
  tip.hidden = false
  const w = tip.offsetWidth, h = tip.offsetHeight
  tip.style.left = Math.max(4, x + 14 + w > width ? x - w - 8 : x + 14) + 'px'
  tip.style.top = Math.max(4, y + 15 + h > height ? y - h - 8 : y + 15) + 'px'
}

export function createProvincePlaque(p, tier) {
  const el = part('div', 'world-map-label national-city-banner province-plaque')
  el.dataset.id = String(p.id)
  el.dataset.region = p.region || ''
  el.dataset.sector = p.leadingSector || ''
  el.dataset.tier = tier
  el.title = provinceTooltip(p)
  el.tabIndex = 0
  el.setAttribute('role', 'button')
  const row = part('b', 'plaque-main')
  const cap = part('b', 'plaque-pop', Number.isFinite(p.population) ? formatMetric('population', p.population, true) : '—')
  if (Number.isFinite(p.growthRate)) {
    const direction = Math.sign(p.growthRate)
    const arrow = part('i', 'plaque-trend')
    arrow.dataset.direction = direction > 0 ? 'up' : direction < 0 ? 'down' : 'flat'
    arrow.innerHTML = '<svg viewBox="0 0 10 8" aria-hidden="true"><path d="' +
      (direction > 0 ? 'M1 4 5 1.2 9 4v2.5L5 4 1 6.5Z' : direction < 0 ? 'M1 1.5 5 4 9 1.5V4L5 6.8 1 4Z' : 'm2 4 3-3 3 3-3 3z') + '"/></svg>'
    cap.append(arrow)
  }
  const name = part('strong', 'plaque-name', document.documentElement.lang==='th' ? p.thai||p.name : p.name)
  if (String(p.id) === '10') name.prepend(part('i', 'plaque-star', '★'))
  row.append(cap, name)
  if (tier === 'local' && Number.isFinite(p.growthRate)) {
    const rate = part('small', 'plaque-growth', formatMetric('growthRate', p.growthRate))
    rate.dataset.negative = String(p.growthRate < 0)
    row.append(rate)
  }
  if (p.leadingSector && sectorTitle(p)) {
    const { title, icon: key } = sectorInfo(p.leadingSector)
    const medal = glyph(key, 'plaque-medal')
    medal.title = title + ' · largest GPP sector'
    row.append(medal)
    if (tier === 'local') el.append(part('small', 'plaque-sector', title))
  }
  el.append(row)
  if (tier === 'local') {
    const strip = part('b', 'plaque-ledger')
    for (const key of figures) {
      const amount = key === 'gpp' ? p.gpp : p.sectors?.[key]
      const info = key === 'gpp' ? { icon: 'coins', title: 'Gross provincial product' } : sectorInfo(key)
      const stat = part('small', 'plaque-stat')
      stat.dataset.metric = key
      const available = Number.isFinite(amount)
      stat.title = info.title + ' · ' + (available ? '฿' + exact.format(amount) + ' million' : 'unavailable')
      stat.setAttribute('role', 'img')
      stat.setAttribute('aria-label', stat.title)
      stat.append(glyph(info.icon, 'plaque-symbol'), document.createTextNode(available ? formatMetric(key === 'gpp' ? key : 'sector-' + key, amount, true) : '—'))
      strip.append(stat)
    }
    if (strip.childElementCount) el.append(strip)
  }
  const labels = Array.from(el.querySelectorAll('.plaque-stat'), stat => stat.title)
  el.setAttribute('aria-label', document.documentElement.lang==='th'?el.title+' · เปิดจังหวัด':[el.title, ...labels, 'Open province'].join('. '))
  return el
}
