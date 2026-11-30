import { provincialDirections } from './provincial-directions.js'

import { stampImage, stampPlates } from './journal-stamps.js'
import { provincialActivity } from './provincial-activities.js'
import { provincialPhoto } from './provincial-reference-photos.js'

const storageKey = 'thaiciv-culture-passport-v1'
const languageKey = 'thaiciv-culture-passport-language'
const journeyKey = 'thaiciv-culture-passport-journey'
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

export function createCulturePassport({ catalogue, provinces, fieldwork, visiting, focusMap, onLanguageChange, onProgress }) {
  const regionById = new Map(provinces.map(province => [province.id, province]))
  const quests = catalogue.map(row => ({
    ...row, province:regionById.get(row.provinceId),
    event:{...row.event,direction:provincialDirections.get(row.provinceId).event},
    landmark:{...row.landmark,direction:provincialDirections.get(row.provinceId).landmark},
  }))
  const byPlace = new Map(quests.flatMap(quest => [[quest.landmark.id, quest], [quest.event.id, quest]]))
  const routes = new Map(Object.keys(regions).map(name => [name,quests.filter(quest=>quest.province.region===name)]))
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
  let lastProvince
  let milestone
  try { lastProvince = localStorage.getItem(journeyKey) } catch {}
  const found = new Set()
  const t = (en, th) => language === 'en' ? en : th
  const title = item => t(item.name, item.thai || item.name)
  const complete = quest => progress.has(quest.landmark.id) && progress.has(quest.event.id)
  const count = quest => Number(progress.has(quest.landmark.id)) + Number(progress.has(quest.event.id))
  const completedRoute = name => routes.get(name).every(complete)
  const regionTitle = name => t(name, regions[name])

  function remember(quest) {
    lastProvince = quest.provinceId
    try { localStorage.setItem(journeyKey,lastProvince) } catch {}
  }

  function setLanguage(next) {
    if ((next !== 'en' && next !== 'th') || next === language) return
    language = next
    try { localStorage.setItem(languageKey, language) } catch {}
    fieldwork.setLanguage(language)
    onLanguageChange?.(language)
    if(dialog.open)render()
  }

  function nextQuest(quest) {
    const unfinished = quests.filter(item => !complete(item))
    const nearby=unfinished.filter(item=>item.province.region===quest.province.region)
    return nearby.find(item=>count(item)===1)||nearby[0]||unfinished.find(item=>count(item)===1)||unfinished[0]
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

  function follow(waypoint) {
    remember(byPlace.get(waypoint.id))
    dialog.close()
    fieldwork.hunt(waypoint.id,callbacks(waypoint))
  }

  function takeNote(id, visitingLanguage) {
    const quest = byPlace.get(id)
    if (!quest || visiting() !== id) return
    setLanguage(visitingLanguage)
    active = quest
    const waypoint=quest.event.id === id ? quest.event : quest.landmark
    found.add(id)
    if(progress.has(id))open(waypoint)
    else {
      remember(quest)
      fieldwork.startActivity(id,callbacks(waypoint))
    }
  }

  function callbacks(waypoint) {
    return {
      thai:language==='th',
      onBack:()=>{active=byPlace.get(waypoint.id);open()},
      onRecord:id=>{
        active=byPlace.get(id)
        const isNew = !progress.has(id)
        found.add(id)
        progress.add(id)
        remember(active)
        milestone=isNew&&complete(active)&&completedRoute(active.province.region)?id:null
        try { localStorage.setItem(storageKey, JSON.stringify([...progress])) } catch {}
        onProgress?.()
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
      button(item, marked ? t('Replay stop','เล่นจุดนี้ซ้ำ') : t('Follow clue','ตามคำใบ้'),
        () => follow(waypoint), 'passport-primary')
    }
  }

  function printStamp(quest, parent) {
    const figure=element('figure',undefined,parent,'ink-print')
    figure.append(stampImage(quest.provinceId,language))
    element('figcaption',stampPlates.get(quest.provinceId)[language],figure)
  }

  function photoNote(quest, stop) {
    const photo=provincialPhoto({provinceId:quest.provinceId,provincialKind:stop.kind,references:quest.images})
    if(!photo)return
    const figure=element('figure',undefined,body,'journal-photo')
    const img=element('img',undefined,figure)
    img.alt=photo.title
    img.loading='lazy'
    img.src=photo.preview
    const caption=element('figcaption',undefined,figure)
    const subject=photo.subjectMatch?title(stop):t('Province view','ภาพจังหวัด')+' · '+title(quest.province)
    caption.append(subject+' · '+photo.creator+' · ')
    for(const [name,url] of [[photo.license,photo.licenseUrl],[t('Original','ต้นฉบับ'),photo.source]]){
      const a=element('a',name,caption)
      a.href=url
      a.target='_blank'
      a.rel='noopener'
      caption.append(' ')
    }
    caption.append(t('· resized preview','· ภาพย่อ'))
  }

  function stampSpread(questsToShow,parent) {
    const spread=element('div',undefined,parent,'stamp-spread')
    for(const quest of questsToShow){
      const entry=button(spread,'',()=>showQuest(quest))
      entry.append(stampImage(quest.provinceId,language))
      element('span',title(quest.province),entry)
    }
  }

  function renderQuest() {
    if(complete(active))printStamp(active,body)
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
    if(complete(active))printStamp(active,body)
    element('h3',title(question),body)
    element('p',t(question.locality,question.direction.localityTh),body,'passport-region')
    element('p',t(question.description,question.direction.descriptionTh),body,'passport-observation')
    const message=element('p',complete(active) ?
      t('Province stamp earned.','ได้รับตราประทับจังหวัดแล้ว') :
      t('Stop recorded. Follow the other clue to earn this stamp.',
        'บันทึกจุดนี้แล้ว ตามอีกคำใบ้เพื่อรับตราประทับ'),body,'passport-recorded')
    message.setAttribute('role','status')
    if(question.id===milestone){
      const regionName=regionTitle(active.province.region)
      const ending=quests.every(complete)
      element('p',ending?t('All 77 stamps collected. You finished the Thailand journey!',
        'สะสมตราครบ 77 จังหวัดแล้ว คุณเดินทางครบทั่วไทย!'):
        t(regionName+' journey complete.','เดินทางครบ'+regionName+'แล้ว'),
      body,'passport-milestone').setAttribute('role','status')
      stampSpread(ending?quests:routes.get(active.province.region),body)
    }
    const source = element('a', t('Read the source','อ่านแหล่งอ้างอิง'), body)
    source.href = question.url
    source.target = '_blank'
    source.rel = 'noopener noreferrer'
    const actions = element('div', undefined, body, 'passport-actions')
    button(actions, t('Province quest','ภารกิจจังหวัด'), () => showQuest(active))
    button(actions, t('Back to map','กลับสู่แผนที่'), () => dialog.close())
    if(visiting()===question.id){
      button(actions,t('Replay activity','เล่นกิจกรรมซ้ำ'),()=>{
        dialog.close()
        fieldwork.startActivity(question.id,callbacks(question))
      })
    }
    if(complete(active)){
      const next = nextQuest(active)
      if(next)button(actions,t('Next province','จังหวัดถัดไป'),()=>showQuest(next),'passport-primary')
      else button(actions,t('View stamp collection','ดูตราที่สะสม'),showList)
    }else{
      const next=[active.landmark,active.event].find(stop=>!progress.has(stop.id))
      button(actions,t('Follow next clue','ตามคำใบ้ถัดไป'),()=>follow(next),'passport-primary')
    }
    photoNote(active,question)
  }

  function renderProvinceList(list) {
    const term = query.toLocaleLowerCase().trim()
    const visible = quests.filter(({province}) => (!region || province.region === region) &&
      (province.name.toLocaleLowerCase().includes(term) || province.thai.includes(term)))
    list.replaceChildren()
    if(!visible.length)element('p',t('No provinces match.','ไม่พบจังหวัดที่ตรงกัน'),list)
    for(const quest of visible){
      const card = button(list, '', () => showQuest(quest), 'passport-province')
      if(complete(quest))card.append(stampImage(quest.provinceId,language))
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
    const journeys=element('section',undefined,body,'passport-journeys')
    element('h3',t('Regional journeys','เดินทางตามภูมิภาค'),journeys)
    const earned=[...routes.keys()].filter(completedRoute).length
    element('p',t(earned+' of '+routes.size+' regions complete', 'เดินทางครบ '+earned+' จาก '+routes.size+' ภูมิภาค'),
      journeys,'passport-regional-tally')
    const cards=element('div',undefined,journeys,'passport-route-cards')
    for(const [name,stops] of routes){
      const finished=stops.filter(complete).length
      const card=button(cards,'',()=>{
        region=region===name?'':name
        query=''
        select.value=region
        search.value=''
        for(const item of cards.children)item.setAttribute('aria-pressed',String(item.dataset.region===region))
        renderProvinceList(list)
      },'passport-route-card')
      card.dataset.region=name
      card.setAttribute('aria-pressed',String(name===region))
      if(finished===stops.length){card.classList.add('passport-route-complete');card.prepend(stampImage(stops[0].provinceId,language))}
      element('strong',regionTitle(name),card)
      element('span',finished===stops.length?t('Complete','ครบแล้ว'):finished+' / '+stops.length,card)
      const meter=element('progress',undefined,card)
      meter.max=stops.length
      meter.value=finished
      meter.setAttribute('aria-hidden','true')
    }
    if(stamps===quests.length){
      element('p',t('Thailand passport complete. Choose any province to play again.',
        'สะสมตราวัฒนธรรมครบทั่วไทยแล้ว เลือกจังหวัดใดก็ได้เพื่อเล่นซ้ำ'),journeys,'passport-milestone')
    }else{
      const previous=quests.find(quest=>quest.provinceId===lastProvince)
      const next=previous?(complete(previous)?nextQuest(previous):previous):
        quests.find(quest=>count(quest)===1)||quests.find(quest=>!complete(quest))
      const prefix=previous||stamps||count(next)?t('Continue in ','เดินทางต่อที่ '):t('Start in ','เริ่มที่ ')
      button(journeys,prefix+title(next.province),()=>showQuest(next),'passport-resume passport-primary')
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
    select.onchange=()=>{
      region=select.value
      for(const item of cards.children)item.setAttribute('aria-pressed',String(item.dataset.region===region))
      renderProvinceList(list)
    }
    search.oninput=()=>{query=search.value;renderProvinceList(list)}
    renderProvinceList(list)
    const credits=element('a',t('Credits & sources','ผู้จัดทำและแหล่งข้อมูล'),body,'journal-credits-link')
    credits.href='./credits.html'+(language==='th'?'?lang=th':'')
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
    setLanguage,
    provinceNote(id) {
      const quest=quests.find(item=>item.provinceId===id)
      if(!quest)return
      const stop=[quest.landmark,quest.event].find(item=>!progress.has(item.id))
      return {
        locality:stop?t(stop.locality,stop.direction.localityTh):regionTitle(quest.province.region),
        action:stop?provincialActivity({provinceId:id,provincialKind:stop.kind}).title[language]:t('View province stamp','ดูตราประทับจังหวัด'),
        play(){active=quest;if(stop)follow(stop);else open()},
      }
    },
    takeNote,
  }
}
