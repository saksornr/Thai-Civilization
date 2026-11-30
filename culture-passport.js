import { provincialDirections } from './provincial-directions.js'
import { stampImage, stampPlates } from './journal-stamps.js'
import { provincialGame } from './provincial-activities.js'
import { provincialPhoto } from './provincial-reference-photos.js'

const storageKey='thaiciv-culture-passport-v1'
const languageKey='thaiciv-culture-passport-language'
const regions={Central:'ภาคกลาง',North:'ภาคเหนือ',Northeast:'ภาคตะวันออกเฉียงเหนือ',East:'ภาคตะวันออก',West:'ภาคตะวันตก',South:'ภาคใต้'}

function element(tag,text,parent,className){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(className)node.className=className
  parent.append(node)
  return node
}
function button(parent,text,run,className){
  const node=element('button',text,parent,className)
  node.type='button'
  node.onclick=run
  return node
}
function read(key){
  try{return localStorage.getItem(key)}catch{return null}
}
function write(key,value){
  try{localStorage.setItem(key,value)}catch{/* Play also works without browser storage. */}
}

export function createCulturePassport({catalogue,provinces,fieldwork,enterGame,leaveGame,visitPlace,focusMap,onLanguageChange}){
  const provinceById=new Map(provinces.map(p=>[p.id,p]))
  const places=new Map()
  const groups=catalogue.map(row=>{
    const province=provinceById.get(row.provinceId)
    const stops=[row.landmark,row.event].map(subject=>{
      const game=provincialGame({provinceId:row.provinceId,provincialKind:subject.kind})
      const stop={...subject,province,game,direction:provincialDirections.get(province.id)[subject.kind],images:row.images}
      places.set(stop.id,stop)
      return stop
    })
    return {province,stops,games:stops.filter(stop=>stop.game)}
  })
  const dialog=document.querySelector('#passport-dialog')
  const body=dialog.querySelector('.passport-content'),heading=dialog.querySelector('h2')
  const toggle=dialog.querySelector('.passport-language'),close=dialog.querySelector('.passport-close')
  let language=read(languageKey)==='th'?'th':'en'
  let screen='games',notes=[],query='',region='',opener,gameOpener
  const t=(en,th)=>language==='en'?en:th
  const name=item=>t(item.name,item.thai||item.name)
  function saved(){
    try{const ids=JSON.parse(read(storageKey));return Array.isArray(ids)?ids.filter(id=>places.has(id)):[]}catch{return []}
  }
  let progress=new Set(saved())
  // Every old two-stop stamp includes a playable stop. A single played minigame also qualifies.
  const earned=group=>group.games.some(stop=>progress.has(stop.id))
  function complete(id){
    progress=new Set([...saved(),...progress,id])
    write(storageKey,JSON.stringify([...progress]))
  }
  function setLanguage(next){
    if(!['th','en'].includes(next)||language===next)return
    language=next
    write(languageKey,next)
    fieldwork.setLanguage(next)
    onLanguageChange(next)
    if(dialog.open)render()
  }
  function stamp(parent,province){
    const figure=element('figure',null,parent,'ink-print')
    figure.append(stampImage(province.id,language))
    element('figcaption',name(province)+' · '+stampPlates.get(province.id)[language],figure)
  }
  function play(id,trigger){
    const stop=places.get(id)
    if(!stop?.game)return
    gameOpener=dialog.open?opener:trigger
    if(dialog.open)dialog.close()
    enterGame(id)
    fieldwork.startActivity(id,{thai:language==='th',onComplete:complete,
      renderReward(parent){
        const result=element('div',null,parent,'game-reward')
        result.setAttribute('role','status')
        stamp(result,stop.province)
        element('p',t('Province stamp collected','เก็บตราประทับจังหวัดแล้ว'),result)
      },
      onBack(){
        leaveGame()
        const trigger=gameOpener?.isConnected?gameOpener:focusMap()
        trigger?.focus({preventScroll:true})
      }})
  }
  function gameButton(parent,stop,className){
    const node=button(parent,stop.game.title[language],()=>play(stop.id,node),className)
    node.dataset.game=stop.id
    return node
  }
  function present(view,trigger){
    if(!dialog.open)opener=trigger||document.activeElement
    screen=view
    render()
    if(!dialog.open)dialog.showModal()
    heading.focus({preventScroll:true})
  }
  function openNotes(items,trigger){notes=items;present('notes',trigger)}
  function note(stop){
    const section=element('section',null,body,'place-note')
    element('h3',name(stop),section)
    element('p',t(stop.locality,stop.direction.localityTh),section,'passport-region')
    element('p',t(stop.description,stop.direction.descriptionTh),section,'passport-observation')
    const source=element('a',t('Read the source','อ่านแหล่งอ้างอิง'),section)
    source.href=stop.url
    source.target='_blank'
    source.rel='noopener'
    const actions=element('div',null,section,'passport-actions')
    if(stop.game)gameButton(actions,stop,'passport-primary')
    button(actions,t('Visit on map','ดูบนแผนที่'),()=>{opener=null;dialog.close();visitPlace(stop.id)})
    const photo=provincialPhoto({provinceId:stop.province.id,provincialKind:stop.kind,references:stop.images})
    if(!photo)return
    const figure=element('figure',null,section,'journal-photo')
    const img=element('img',null,figure)
    img.alt=photo.title
    img.loading='lazy'
    img.src=photo.preview
    const caption=element('figcaption',(photo.subjectMatch?name(stop):t('Province view','ภาพจังหวัด')+' · '+name(stop.province))+' · '+photo.creator+' · ',figure)
    for(const [label,url] of [[photo.license,photo.licenseUrl],[t('Original','ต้นฉบับ'),photo.source]]){
      const a=element('a',label,caption)
      a.href=url;a.target='_blank';a.rel='noopener'
      caption.append(' ')
    }
    caption.append(t('· resized preview','· ภาพย่อ'))
  }
  function library(){
    const filters=element('div',null,body,'passport-filters')
    const input=element('input',null,filters)
    input.type='search';input.value=query
    input.placeholder=t('Find a province or game','ค้นหาจังหวัดหรือเกม')
    input.setAttribute('aria-label',input.placeholder)
    const select=element('select',null,filters)
    select.setAttribute('aria-label',t('Region','ภูมิภาค'))
    select.add(new Option(t('All regions','ทุกภูมิภาค'),''))
    for(const [en,th] of Object.entries(regions))select.add(new Option(t(en,th),en))
    select.value=region
    const list=element('div',null,body,'games-list')
    function update(){
      const term=query.trim().toLocaleLowerCase()
      list.replaceChildren()
      for(const group of groups){
        const p=group.province
        if(region&&region!==p.region)continue
        const matches=group.games.filter(stop=>[p.name,p.thai,stop.game.title.en,stop.game.title.th,stop.name,stop.thai]
          .some(word=>word?.toLocaleLowerCase().includes(term)))
        if(!matches.length)continue
        const section=element('section',null,list)
        element('h3',name(p),section)
        for(const stop of matches)gameButton(section,stop,'library-game')
      }
      if(!list.children.length)element('p',t('No matching games','ไม่พบเกมที่ตรงกัน'),list)
    }
    input.oninput=()=>{query=input.value;update()}
    select.onchange=()=>{region=select.value;update()}
    update()
  }
  function render(){
    body.replaceChildren()
    dialog.lang=language
    toggle.textContent=t('ไทย','English')
    toggle.lang=t('th','en')
    toggle.setAttribute('aria-label',t('Read in Thai','อ่านเป็นภาษาอังกฤษ'))
    close.setAttribute('aria-label',t('Back to map','กลับสู่แผนที่'))
    heading.textContent=screen==='notes'?name(notes[0].province):screen==='games'?t('Minigames','มินิเกม'):t('Stamp collection','สมุดสะสมตรา')
    if(screen==='notes'){notes.forEach(note);return}
    const nav=element('nav',null,body,'library-tabs')
    for(const [key,title] of [['games',t('Minigames','มินิเกม')],['stamps',t('Stamp collection','สมุดสะสมตรา')]]){
      const tab=button(nav,title,()=>present(key))
      tab.setAttribute('aria-pressed',String(screen===key))
    }
    if(screen==='games')library()
    else{
      const collected=groups.filter(earned)
      if(!collected.length)element('p',t('Play any minigame to collect its province stamp.','เล่นมินิเกมใดก็ได้เพื่อเก็บตราประทับของจังหวัดนั้น'),body)
      const spread=element('div',null,body,'stamp-spread')
      for(const group of collected){
        const card=button(spread,'',()=>openNotes(group.stops))
        card.dataset.province=group.province.id
        card.append(stampImage(group.province.id,language))
        element('span',name(group.province),card)
      }
    }
    const credits=element('a',t('Credits & sources','ผู้จัดทำและแหล่งข้อมูล'),body,'journal-credits-link')
    credits.href='./credits.html?lang='+language
  }
  close.onclick=()=>dialog.close()
  toggle.onclick=()=>setLanguage(t('th','en'))
  dialog.addEventListener('close',()=>{
    if(!fieldwork.active()&&opener?.isConnected)opener.focus({preventScroll:true})
  })
  window.addEventListener('storage',event=>{
    if(event.key!==storageKey&&event.key!==null)return
    progress=new Set(saved())
    if(dialog.open&&screen==='stamps')render()
  })
  onLanguageChange(language)
  return {setLanguage,open:trigger=>{query='';region='';present('games',trigger)},
    takeNote(id){const stop=places.get(id);if(stop)openNotes([stop])},
    provinceNote(id,parent,trigger){
      const group=groups.find(group=>group.province.id===id)
      parent.replaceChildren()
      for(const stop of group.games)gameButton(parent,stop,'note-play')
      trigger.onclick=()=>openNotes(group.stops,trigger)
    }}
}
