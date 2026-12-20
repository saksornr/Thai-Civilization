import { gameFile } from './game-files.js'
import { icon } from './icons.js'
import { provincialPhoto } from './provincial-reference-photos.js'

const labels = {
  en: {
    title: 'Where to go',
    search: 'Search by place or province',
    note: 'Field note',
    empty: 'No places match your search.',
    photo: 'Reference photo from this province',
    resized: 'Resized for the atlas',
    original: 'Original photo',
    subtitle: 'เที่ยวไหนดี',
    all: 'All places',
    history: 'History & architecture',
    riverside: 'Riverside views',
    nature: 'Nature',
    culture: 'Culture',
    illustration: 'Atlas illustration',
    model: '3D landmark',
    lightweightModel: 'Landmark · map view',
    marker: 'Map pin',
    inspect: 'Explore in 3D',
    locate: 'Go to place',
    visiting: 'Source',
    return: 'Return',
    returnTitle: 'Return to previous map view',
    back: 'All places',
    detail: 'Place details',
    close: 'Close Discover',
    language: 'Read in Thai',
    languageButton: 'ไทย',
    results: 'Places',
    interests: 'Filter by interest',
    showMap: 'Show on map',
    fit: 'Fit places',
    fitTitle: 'Adjust the map to include matching places',
    showTitle: 'Keep the current map view',
  },
  th: {
    title: 'เที่ยวไหนดี',
    search: 'ค้นหาสถานที่หรือจังหวัด',
    note: 'บันทึกภาคสนาม',
    empty: 'ไม่พบสถานที่ที่ตรงกับการค้นหา',
    photo: 'ภาพอ้างอิงจากจังหวัดนี้',
    resized: 'ปรับขนาดสำหรับแผนที่',
    original: 'ภาพต้นฉบับ',
    subtitle: 'Where to go',
    all: 'ทุกแห่ง',
    history: 'ประวัติศาสตร์และสถาปัตยกรรม',
    riverside: 'วิวริมน้ำ',
    nature: 'ธรรมชาติ',
    culture: 'วัฒนธรรม',
    illustration: 'ฉากจำลองในแผนที่',
    model: 'สถานที่จำลอง 3 มิติ',
    lightweightModel: 'สถานที่สำคัญ · มุมแผนที่',
    marker: 'หมุดบนแผนที่',
    inspect: 'ชมแบบ 3 มิติ',
    locate: 'ไปยังสถานที่',
    visiting: 'แหล่งอ้างอิง',
    return: 'กลับ',
    returnTitle: 'กลับไปยังมุมมองเดิม',
    back: 'สถานที่ทั้งหมด',
    detail: 'รายละเอียดสถานที่',
    close: 'ปิดคู่มือ',
    language: 'Read in English',
    languageButton: 'English',
    results: 'สถานที่',
    interests: 'เลือกตามความสนใจ',
    showMap: 'ดูบนแผนที่',
    fit: 'ซูมให้เห็นหมุด',
    fitTitle: 'ปรับมุมมองให้เห็นสถานที่ตามตัวกรอง',
    showTitle: 'คงมุมมองแผนที่เดิม',
  },
}

function textElement(tag, text, className, lang) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (lang) node.lang = lang
  node.textContent = text
  return node
}

function button(text, action, className, symbol) {
  const node = document.createElement('button')
  node.type = 'button'
  node.dataset.action = action
  node.className = className
  if (symbol) node.innerHTML = icon(symbol)
  if (text) node.append(document.createTextNode(text))
  return node
}

export function createDiscover({ places, onVisit, onReturn, onFilter, onFit, getMode, onFieldNote, onLanguageChange }) {
  const catalogue = new Map(places.map((place) => [place.id, place]))
  const dialog = document.createElement('dialog')
  dialog.className = 'discover-dialog'
  dialog.id = 'discover-dialog'
  dialog.setAttribute('aria-labelledby', 'discover-title')
  document.body.append(dialog)
  const nav = document.getElementById('discover-nav')
  nav?.setAttribute('aria-haspopup', 'dialog')
  nav?.setAttribute('aria-controls', dialog.id)
  const chip = document.createElement('aside')
  chip.className = 'discover-visit'
  chip.id = 'discover-visit'
  chip.hidden = true
  document.querySelector('.game').append(chip)
  let lang = 'en'
  let filter = 'all'
  let detail = null
  let query = ''
  let active = null
  let opener = null
  let landingFocus = null

  function isModel(place) {
    return place.model && getMode() === 'webgl'
  }

  function representation(place) {
    const t = labels[lang]
    if (place.provincialKind === 'event' ||
      (!place.provincialKind && place.activity && place.activity !== 'temple')) return t.illustration
    if (isModel(place)) return t.model
    return place.model ? t.lightweightModel : t.marker
  }

  function name(place, language = lang) {
    return language === 'th' ? place.nameTh : place.name
  }

  function visitChip() {
    chip.hidden = !active
    chip.replaceChildren()
    if (!active) return
    const t = labels[lang]
    chip.lang = lang
    chip.setAttribute('aria-label', t.detail)
    const details = button('', 'details', 'visit-place', active.model ? 'lotus' : 'pin')
    details.setAttribute('aria-label', t.detail + ' · ' + name(active))
    const caption = document.createElement('span')
    caption.append(textElement('small', representation(active)), textElement('strong', name(active)))
    details.append(caption)
    const back = button(t.return, 'return', 'visit-return', 'orbit-left')
    back.title = t.returnTitle
    back.setAttribute('aria-label', t.returnTitle)
    chip.append(details)
    if(active.provincialKind && onFieldNote)chip.append(button(t.note, 'field-note', 'visit-field-note'))
    chip.append(back)
  }

  function card(place) {
    const t = labels[lang]
    const article = document.createElement('article')
    article.className = 'discover-card'
    article.dataset.placeId = place.id
    const location = textElement(
      'span',
      lang === 'th' ? place.localityTh || place.locality : place.locality,
      'discover-locality',
    )
    const title = textElement('h3', name(place))
    const other = lang === 'th' ? 'en' : 'th'
    title.append(textElement('span', name(place, other), 'discover-alt', other))
    const reason = textElement('p', lang === 'th' ? place.reasonTh || place.reason : place.reason,
      'discover-reason', lang === 'th' && !place.reasonTh ? 'en' : lang)
    const actions = document.createElement('div')
    actions.className = 'discover-actions'
    const model = isModel(place)
    const visit = button(
      model ? t.inspect : t.locate,
      'visit',
      'discover-go',
      model ? 'camera-orbit' : 'pin',
    )
    visit.dataset.placeId = place.id
    const guide = document.createElement('a')
    guide.href = place.url
    guide.target = '_blank'
    guide.rel = 'noopener noreferrer'
    guide.title = place.authority
    guide.append(document.createTextNode(t.visiting + ' ↗'))
    const type = textElement('span', representation(place), 'discover-kind')
    const meta = document.createElement('div')
    meta.className = 'discover-meta'
    meta.append(location, type)
    actions.append(visit, guide)
    article.append(meta, title, reason, actions)
    const reference = provincialPhoto(place)
    if(detail && reference){
      const figure = document.createElement('figure')
      figure.className = 'discover-reference'
      const photo = document.createElement('img')
      photo.src = gameFile(reference.preview)
      photo.alt = reference.title
      photo.decoding = 'async'
      const caption = textElement('figcaption', t.photo + ' · ' + reference.creator + ' · ')
      for(const [label,url] of [[reference.license,reference.licenseUrl],[t.original+' ↗',reference.source]]){
        const link=document.createElement('a')
        link.href=url
        link.textContent=label
        link.title=url===reference.source?reference.title:label
        link.target='_blank'
        link.rel='noopener noreferrer'
        caption.append(link,document.createTextNode(' '))
      }
      caption.append(document.createTextNode('· '+t.resized))
      figure.append(photo,caption)
      article.append(figure)
    }
    return article
  }

  function filteredPlaces() {
    const terms=query.toLocaleLowerCase().trim().split(/\s+/)
    return places.filter((place) => {
      if(filter !== 'all' && !place.interests.includes(filter))return false
      const text=[place.name,place.nameTh,place.locality,place.localityTh,
        place.provinceName,place.provinceNameTh].filter(Boolean).join(' ').toLocaleLowerCase()
      return terms.every(term=>text.includes(term))
    })
  }

  function renderList() {
    const list = dialog.querySelector('.discover-list')
    list.replaceChildren()
    const selectedPlaces = detail ? [detail] : filteredPlaces()
    for (const place of selectedPlaces) list.append(card(place))
    if(!selectedPlaces.length)list.append(textElement('p',labels[lang].empty,'discover-empty'))
    list.scrollTop = 0
    if (!detail) {
      const count = dialog.querySelector('.discover-count')
      count.textContent = labels[lang].results + ' · ' + selectedPlaces.length
      onFilter?.(selectedPlaces, { interest: filter, language: lang })
    }
  }

  function render() {
    const t = labels[lang]
    dialog.lang = lang
    const header = document.createElement('header')
    const heading = textElement('h2', detail ? t.detail : t.title)
    heading.id = 'discover-title'
    heading.tabIndex = -1
    if (!detail)
      heading.append(
        textElement('span', t.subtitle, 'discover-heading-alt', lang === 'en' ? 'th' : 'en'),
      )
    const language = button(t.languageButton, 'language', 'discover-language')
    language.setAttribute('aria-label', t.language)
    language.lang = lang === 'en' ? 'th' : 'en'
    const close = button('', 'close', 'discover-close', 'close')
    close.setAttribute('aria-label', t.close)
    header.append(heading, language, close)
    const filters = document.createElement('div')
    filters.className = 'discover-filters'
    if (detail) {
      filters.append(button('‹ ' + t.back, 'browse', 'discover-back'))
    } else {
      filters.setAttribute('role', 'group')
      filters.setAttribute('aria-label', t.interests)
      for (const key of ['all', 'history', 'riverside', 'nature', 'culture']) {
        const item = button(t[key], 'filter', 'discover-filter')
        item.dataset.interest = key
        item.setAttribute('aria-pressed', String(key === filter))
        filters.append(item)
      }
    }
    const list = document.createElement('div')
    list.className = 'discover-list'
    dialog.replaceChildren(header, filters)
    if(!detail){
      const search=document.createElement('input')
      search.className='discover-search'
      search.type='search'
      search.placeholder=t.search
      search.setAttribute('aria-label',t.search)
      search.value=query
      search.oninput=()=>{query=search.value;renderList()}
      dialog.append(search)
    }
    dialog.append(list)
    if (!detail) {
      const footer = document.createElement('div')
      footer.className = 'discover-map-actions'
      const count = textElement('span', '', 'discover-count')
      count.setAttribute('role', 'status')
      footer.append(count)
      if (onFit) {
        const fit = button(t.fit, 'fit-places', 'discover-fit', 'target')
        fit.title = t.fitTitle
        footer.append(fit)
      }
      const show = button(t.showMap, 'show-map', 'discover-show-map', 'map')
      show.title = t.showTitle
      footer.append(show)
      dialog.append(footer)
    }
    renderList()
  }

  function present(place = null) {
    if (!dialog.open) opener = document.activeElement
    detail = place
    render()
    if (!dialog.open) dialog.showModal()
    nav?.setAttribute('aria-expanded', 'true')
    dialog.querySelector('h2').focus()
  }

  function ended() {
    active = null
    visitChip()
  }

  function showPlace(id) {
    const place = catalogue.get(id)
    if (!place) return
    active = place
    onVisit(place)
    visitChip()
    const placeButton = chip.querySelector('.visit-place')
    if (dialog.open) {
      landingFocus = placeButton
      dialog.close()
    } else {
      placeButton.focus({ preventScroll: true })
    }
  }

  dialog.addEventListener('click', (event) => {
    const el = event.target.closest('button')
    if (!el) {
      const row = event.target.closest('.discover-card')
      if (row && !event.target.closest('a') && !window.getSelection()?.toString()) {
        showPlace(row.dataset.placeId)
        return
      }
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect()
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dialog.close()
      }
      return
    }
    switch (el.dataset.action) {
      case 'close':
        dialog.close()
        break
      case 'fit-places':
      case 'show-map':
        landingFocus = document.querySelector('#map canvas[tabindex="0"]') || nav
        dialog.close()
        if (el.dataset.action === 'fit-places') onFit?.(filteredPlaces())
        break
      case 'visit':
        showPlace(el.dataset.placeId)
        break
      case 'browse':
        present()
        break
      case 'language':
        setLanguage(lang === 'en' ? 'th' : 'en')
        onLanguageChange?.(lang)
        dialog.querySelector('.discover-language').focus()
        break
      case 'filter':
        filter = el.dataset.interest
        for (const choice of dialog.querySelectorAll('.discover-filter')) {
          choice.setAttribute('aria-pressed', String(choice === el))
        }
        renderList()
        break
    }
  })
  dialog.addEventListener('close', () => {
    nav?.setAttribute('aria-expanded', 'false')
    const target = landingFocus || (opener?.isConnected && opener !== document.body ? opener : nav)
    target?.focus({ preventScroll: true })
    landingFocus = opener = null
  })
  chip.addEventListener('click', (event) => {
    const action = event.target.closest('button')?.dataset.action
    if (action === 'details') present(active)
    if (action === 'field-note' && active) onFieldNote?.(active.id, lang)
    if (action === 'return') {
      ended()
      onReturn()
      ;(document.querySelector('#map canvas[tabindex="0"]') || nav)?.focus({ preventScroll: true })
    }
  })
  function setLanguage(next) {
    if (lang === next) return
    lang = next
    if (dialog.open) render()
    visitChip()
  }

  return {
    open: () => present(),
    showPlace,
    setLanguage,
    landmark(id) {
      const place = catalogue.get(id)
      if (place) present(place)
    },
    ended,
    modeChanged() {
      visitChip()
      if (dialog.open) renderList()
    },
  }
}
