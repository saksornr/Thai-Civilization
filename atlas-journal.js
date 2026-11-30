const byId = id => document.getElementById(id)
const controls = {
  'map-nav':['Fit Thailand','ดูแผนที่ประเทศไทย'], 'share-btn':['Share','แชร์แผนที่'],
  'help-btn':['Field guide','คู่มือแผนที่'], 'almanac-btn':['Almanac','สารานุกรม'],
  'council-btn':['Council advisors','ที่ปรึกษา'], 'search-btn':['Find a province','ค้นหาจังหวัด'],
  'layers-btn':['Map layers','ชั้นข้อมูล'], 'all-lenses-btn':['Lenses','ชุดข้อมูล'],
  'heritage-btn':['Heritage','มรดก'], 'zoom-in':['Zoom in','ซูมเข้า'], 'zoom-out':['Zoom out','ซูมออก'],
  'zoom-reset':['Fit Thailand','ดูแผนที่ประเทศไทย'], 'camera-menu-btn':['Camera controls','มุมกล้อง'],
  'dossier-btn':['Province statistics','สถิติจังหวัด'], 'minimap-toggle':['Minimap','แผนที่ย่อ'],
  'play-btn':['Start expedition','เริ่มสำรวจ'], 'elephants-btn':['Elephants','ช้าง'],
}
const regionNames={Central:'ภาคกลาง',North:'ภาคเหนือ',Northeast:'ภาคตะวันออกเฉียงเหนือ',East:'ภาคตะวันออก',West:'ภาคตะวันตก',South:'ภาคใต้'}

export function createAtlasJournal({provinces,choose,getProvince,passport}){
  const finder=byId('province-finder'), input=byId('finder-search'), results=byId('finder-results')
  let language='en'
  const t=(en,th)=>language==='th'?th:en
  function note(){
    const p=getProvince()
    if(!p||!passport())return
    const entry=passport().provinceNote(p.id)
    byId('province-name').textContent=t(p.name,p.thai)
    byId('thai').textContent=t(p.thai,p.name)
    byId('thai').lang=t('th','en')
    byId('region').textContent=t(p.region+' Thailand',regionNames[p.region])
    byId('note-locality').textContent=entry.locality
    byId('note-play').textContent=entry.action
    byId('note-play').onclick=entry.play
    byId('note-book').textContent=t('Culture Passport','สมุดสะสมตราวัฒนธรรม')
    byId('note-book').onclick=()=>passport().open(byId('note-book'),language)
  }
  function renderResults(){
    const term=input.value.toLocaleLowerCase().trim()
    results.replaceChildren()
    for(const p of provinces.filter(p=>p.name.toLowerCase().includes(term)||p.thai.includes(term))){
      const button=document.createElement('button')
      button.type='button'
      const name=document.createElement('strong'), other=document.createElement('span')
      name.textContent=t(p.name,p.thai)
      other.textContent=t(p.thai,p.name)
      other.lang=t('th','en')
      button.append(name,other)
      button.setAttribute('aria-label',t('Open '+p.name+' on the map','เปิดแผนที่'+p.thai))
      button.onclick=()=>{finder.close();choose(p.id);byId('note-play').focus({preventScroll:true})}
      results.append(button)
    }
    if(!results.children.length)results.textContent=t('No matching province','ไม่พบจังหวัดที่ตรงกัน')
  }
  function openFinder(){
    input.value=''
    renderResults()
    finder.showModal()
    input.focus()
  }
  function setLanguage(next){
    language=next
    document.documentElement.lang=next
    byId('atlas-language').textContent=t('ไทย','English')
    byId('atlas-language').lang=t('th','en')
    byId('atlas-tools-toggle').textContent=t('Map tools','เครื่องมือ')
    byId('journal-invite').textContent=t('Choose a province to explore','เลือกจังหวัดที่อยากสำรวจ')
    byId('finder-title').textContent=t('Find a province','ค้นหาจังหวัด')
    byId('finder-close').setAttribute('aria-label',t('Close','ปิด'))
    input.placeholder=t('Province name in English or Thai','ชื่อจังหวัดภาษาไทยหรืออังกฤษ')
    byId('copy-link').textContent=t('Copy link','คัดลอกลิงก์')
    const share=byId('share-panel')
    share.querySelector('h2').textContent=t('Share this map','แชร์แผนที่นี้')
    share.querySelector('label').textContent=t('Link to this view','ลิงก์แผนที่มุมมองนี้')
    for(const [id,pair] of Object.entries(controls)){
      const el=byId(id), label=t(...pair)
      el.setAttribute('aria-label',label)
      el.title=label
      const span=el.querySelector(id==='minimap-toggle'?'.minimap-title':'span')
      if(span&&!span.querySelector('img')&&id!=='map-nav')span.textContent=label
    }
    const launcher=byId('adventure-open')
    for(const node of launcher.childNodes)if(node.nodeType===3)node.textContent=t('Thailand Adventure','ผจญภัยทั่วไทย')
    document.querySelector('.hud-country').textContent=t('Thailand','ประเทศไทย')
    const lenses={terrain:'ภูมิประเทศ',population:'ประชากร',income:'รายได้',education:'การศึกษา'}
    for(const button of document.querySelectorAll('#lenses [data-key]')){
      const label=button.querySelector('span')
      button.dataset.english??=label.textContent
      label.textContent=t(button.dataset.english,lenses[button.dataset.key]||button.dataset.english)
      button.setAttribute('aria-label',label.textContent)
    }
    document.dispatchEvent(new Event('atlas:hud-layout'))
    if(finder.open)renderResults()
    note()
  }
  byId('journal-invite').hidden=false
  byId('journal-invite').onclick=byId('search-btn').onclick=openFinder
  byId('finder-close').onclick=()=>finder.close()
  input.oninput=renderResults
  input.onkeydown=event=>{if(event.key==='Enter')results.querySelector('button')?.click()}
  byId('atlas-language').onclick=()=>passport().setLanguage(t('th','en'))
  byId('atlas-tools-toggle').onclick=event=>{
    event.currentTarget.setAttribute('aria-expanded',String(document.body.classList.toggle('map-tools-open')))
  }
  return {setLanguage,note,openFinder}
}
