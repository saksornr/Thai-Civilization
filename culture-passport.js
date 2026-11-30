import { provincialDirections } from './provincial-directions.js'

const storageKey = 'thaiciv-culture-passport-v1'
const languageKey = 'thaiciv-culture-passport-language'
const regions = {
  Central: 'ภาคกลาง', North: 'ภาคเหนือ', Northeast: 'ภาคตะวันออกเฉียงเหนือ',
  East: 'ภาคตะวันออก', West: 'ภาคตะวันตก', South: 'ภาคใต้',
}

function element(tag, content, parent, className) {
  const node = document.createElement(tag)
  if (content !== undefined) node.textContent = content
  if (className) node.className = className
  parent?.append(node)
  return node
}

function button(parent, label, run, className) {
  const node = element('button', label, parent, className)
  node.type = 'button'
  node.onclick = run
  return node
}

function loadProgress(ids) {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    return new Set(Array.isArray(stored) ? stored.filter(id => ids.has(id)) : [])
  } catch {
    return new Set()
  }
}

function loadLanguage() {
  try { return localStorage.getItem(languageKey) === 'th' ? 'th' : 'en' }
  catch { return 'en' }
}

export function createCulturePassport({ catalogue, provinces, fieldwork, visiting, focusMap, onLanguageChange }) {
  const regionById = new Map(provinces.map(province => [province.id, province]))
  const quests = catalogue.map(row => ({
    ...row, province:regionById.get(row.provinceId),
    event:{...row.event,direction:provincialDirections.get(row.provinceId).event},
    landmark:{...row.landmark,direction:provincialDirections.get(row.provinceId).landmark},
  }))
  const byPlace = new Map(quests.flatMap(quest => [[quest.landmark.id, quest], [quest.event.id, quest]]))
  const progress = loadProgress(byPlace)
  const dialog = document.querySelector('#passport-dialog')
  const body = dialog.querySelector('.passport-content')
  const heading = dialog.querySelector('h2')
  const toggle = dialog.querySelector('.passport-language')
  const close = dialog.querySelector('.passport-close')
  let language = loadLanguage()
  let region = ''
  let active = null
  let question = null
  let query = ''
  let opener = null
  const found = new Set()
  const t = (en, th) => language === 'en' ? en : th
  const title = item => t(item.name, item.thai || item.name)
  const complete = quest => progress.has(quest.landmark.id) && progress.has(quest.event.id)
  const count = quest => Number(progress.has(quest.landmark.id)) + Number(progress.has(quest.event.id))

  function setLanguage(next) {
    if ((next !== 'en' && next !== 'th') || next === language) return
    language = next
    try { localStorage.setItem(languageKey, language) } catch {}
    fieldwork.setLanguage(language)
    onLanguageChange?.(language)
  }

  function nextQuest(quest) {
    const unfinished = quests.filter(item => !complete(item))
    return unfinished.find(item => item.province.region === quest.province.region) || unfinished[0]
  }

  function open(nextQuestion = null) {
    question = nextQuestion
    if (!dialog.open) opener = document.activeElement
    render()
    if (!dialog.open) dialog.showModal()
    heading.focus({preventScroll:true})
  }

  function showList() {
    active = null
    question = null
    render()
    heading.focus({preventScroll:true})
  }

  function showQuest(quest) {
    active = quest
    question = null
    render()
    heading.focus({preventScroll:true})
  }

  function takeNote(id, visitingLanguage) {
    const quest = byPlace.get(id)
    if (!quest || visiting() !== id) return
    setLanguage(visitingLanguage)
    active = quest
    const waypoint=quest.event.id === id ? quest.event : quest.landmark
    found.add(id)
    if(progress.has(id))open(waypoint)
    else fieldwork.startActivity(id,callbacks(waypoint))
  }

  function callbacks(waypoint) {
    return {
      thai:language==='th',
      onBack:()=>{active=byPlace.get(waypoint.id);open()},
      onRecord:id=>{
        active=byPlace.get(id)
        found.add(id)
        progress.add(id)
        try { localStorage.setItem(storageKey, JSON.stringify([...progress])) } catch {}
        open(waypoint)
      },
    }
  }

  function waypoints() {
    const list = element('ul', undefined, body, 'passport-waypoints')
    for (const waypoint of [active.landmark, active.event]) {
      const item = element('li', undefined, list)
      const marked = progress.has(waypoint.id)
      element('small', waypoint.kind === 'event' ? t('Tradition','ประเพณี') : t('Landmark','สถานที่สำคัญ'), item)
      if(marked||found.has(waypoint.id))element('strong',title(waypoint),item)
      element('p',t(waypoint.direction.clue,waypoint.direction.clueTh),item,'passport-clue')
      if(marked)element('span',t('Recorded','บันทึกแล้ว'),item,'passport-recorded')
      button(item, marked ? t('Replay stop','เล่นจุดนี้ซ้ำ') : t('Follow clue','ตามคำใบ้'), () => {
        dialog.close()
        fieldwork.hunt(waypoint.id,callbacks(waypoint))
      }, 'passport-primary')
    }
  }

  function renderQuest() {
    element('p', t(active.province.region + ' Thailand', regions[active.province.region]), body, 'passport-region')
    element('p', complete(active) ?
      t('Province stamp earned.', 'ได้รับตราประทับจังหวัดแล้ว') :
      t('Follow both clues and complete the activities on the map to earn your stamp.',
        'ตามคำใบ้ทั้งสองและทำกิจกรรมบนแผนที่เพื่อรับตราประทับ'),
      body, complete(active) ? 'passport-recorded' : undefined)
    waypoints()
    button(body, t('All provinces', 'ทุกจังหวัด'), showList)
  }

  function renderNote() {
    element('p',t(question.description,question.direction.descriptionTh),body,'passport-observation')
    const message=element('p',complete(active) ?
      t('Province stamp earned.','ได้รับตราประทับจังหวัดแล้ว') :
      t('Stop recorded. Follow the other clue to earn this stamp.',
        'บันทึกจุดนี้แล้ว ตามอีกคำใบ้เพื่อรับตราประทับ'),body,'passport-recorded')
    message.setAttribute('role','status')
    const source = element('a', t('Read the source','อ่านแหล่งอ้างอิง'), body)
    source.href = question.url
    source.target = '_blank'
    source.rel = 'noopener noreferrer'
    const actions = element('div', undefined, body, 'passport-actions')
    button(actions, t('Province quest','ภารกิจจังหวัด'), () => showQuest(active), 'passport-primary')
    button(actions, t('Back to map','กลับสู่แผนที่'), () => dialog.close())
    if(visiting()===question.id){
      button(actions,t('Replay activity','เล่นกิจกรรมซ้ำ'),()=>{
        dialog.close()
        fieldwork.startActivity(question.id,callbacks(question))
      })
    }
    if(complete(active)){
      const next = nextQuest(active)
      if(next)button(actions,t('Next province','จังหวัดถัดไป'),()=>showQuest(next))
    }
  }

  function renderProvinceList(list) {
    const term = query.toLocaleLowerCase().trim()
    const visible = quests.filter(({province}) => (!region || province.region === region) &&
      (province.name.toLocaleLowerCase().includes(term) || province.thai.includes(term)))
    list.replaceChildren()
    if(!visible.length)element('p',t('No provinces match.','ไม่พบจังหวัดที่ตรงกัน'),list)
    for(const quest of visible){
      const card = button(list, '', () => showQuest(quest), 'passport-province')
      element('strong', title(quest.province), card)
      element('span', complete(quest) ? t('Stamp earned','ได้รับตราประทับ') : count(quest) + ' / 2', card)
    }
  }

  function renderJournal() {
    const stamps = quests.filter(complete).length
    element('p', t(stamps + ' of ' + quests.length + ' province stamps',
      'ตราประทับจังหวัด ' + stamps + ' จาก ' + quests.length), body, 'passport-tally')
    const progressBar = element('progress', undefined, body)
    progressBar.max = quests.length
    progressBar.value = stamps
    progressBar.setAttribute('aria-label', t('Province stamps','ตราประทับจังหวัด'))
    if(stamps === quests.length){
      element('p', t('Thailand passport complete.', 'สะสมตราวัฒนธรรมครบทั่วไทยแล้ว'), body, 'passport-recorded')
    }else{
      const unfinished = quests.find(quest => count(quest) === 1)
      if(unfinished){
        button(body, t('Continue in ','สำรวจต่อที่') + title(unfinished.province),
          () => showQuest(unfinished), 'passport-resume')
      }
    }
    const filters = element('div', undefined, body, 'passport-filters')
    const select = element('select', undefined, filters)
    select.setAttribute('aria-label',t('Region','ภูมิภาค'))
    for(const key of ['',...Object.keys(regions)]) {
      const regionalQuests = quests.filter(quest => quest.province.region === key)
      const label = key ? t(key,regions[key]) + ' · ' + regionalQuests.filter(complete).length +
        '/' + regionalQuests.length : t('All regions','ทุกภูมิภาค')
      element('option',label,select).value=key
    }
    select.value=region
    const search = element('input', undefined, filters)
    search.type='search'
    search.value=query
    search.placeholder=t('Search provinces','ค้นหาจังหวัด')
    search.setAttribute('aria-label',search.placeholder)
    const list = element('div',undefined,body,'passport-provinces')
    select.onchange=()=>{region=select.value;renderProvinceList(list)}
    search.oninput=()=>{query=search.value;renderProvinceList(list)}
    renderProvinceList(list)
  }

  function render() {
    toggle.textContent = t('ไทย','English')
    toggle.lang = t('th','en')
    toggle.setAttribute('aria-label',t('Read in Thai','อ่านเป็นภาษาอังกฤษ'))
    close.setAttribute('aria-label',t('Close Culture Passport','ปิดสมุดสะสมตราวัฒนธรรม'))
    dialog.lang=language
    heading.textContent = active ? title(active.province) : t('Culture Passport','สมุดสะสมตราวัฒนธรรม')
    body.replaceChildren()
    if(question)renderNote()
    else if(active)renderQuest()
    else renderJournal()
  }

  close.onclick=()=>dialog.close()
  toggle.onclick=()=>{
    setLanguage(t('th','en'))
    render()
  }
  dialog.addEventListener('close',()=>{
    if(fieldwork.active())return
    const target=opener?.isConnected ? opener : focusMap()
    target?.focus({preventScroll:true})
  })
  onLanguageChange?.(language)
  return {
    open(from, adventureLanguage) {
      setLanguage(adventureLanguage)
      active=null
      open()
      if(from)opener=from
    },
    takeNote,
  }
}
