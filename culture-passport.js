import { gameFile } from './game-files.js'
import { stampImage } from './journal-stamps.js'
import { provincialPhoto } from './provincial-reference-photos.js'
import { journeyCatalogue } from './journey-catalogue.js'
import { createJourneyBook, regions, stampKey, journalKey } from './journeys.js'
import { journalTransfer } from './journal-transfer.js'
import { journeyUI } from './journey-ui.js'
import { element, button, glyph } from './journey-art.js'
import { vignette } from './journey-vignettes.js'
import { formatMeasure, raceClock, rivalTime } from './mastery.js'

const languageKey='thaiciv-culture-passport-language'
function read(key){
  try{return localStorage.getItem(key)}catch{return null}
}
function write(key,value){
  try{localStorage.setItem(key,value)}catch{/* Play also works without browser storage. */}
}

export function createCulturePassport({catalogue,provinces,fieldwork,enterGame,leaveGame,visitPlace,
  focusMap,followRoute,onLanguageChange,onProgress,sound}){
  const groups=journeyCatalogue(provinces,catalogue)
  const places=new Map(groups.flatMap(group=>group.stops.map(stop=>[stop.id,stop])))
  const book=createJourneyBook(groups,{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)})
  const dialog=document.querySelector('#passport-dialog')
  const body=dialog.querySelector('.passport-content'),heading=dialog.querySelector('h2')
  const toggle=dialog.querySelector('.passport-language'),close=dialog.querySelector('.passport-close')
  let language=read(languageKey)==='th'?'th':'en'
  let screen='games',notes=[],query='',region='',opener,gameOpener
  const t=(en,th)=>language==='en'?en:th
  const name=item=>t(item.name,item.thai||item.name)
  let filter=''
  const ui=journeyUI({book,t,name,lang:()=>language,present,play,choose,gameButton})
  function publish(){
    ui.home()
    onProgress(book.decorations(),book.active(),book.next())
  }
  function choose(route){
    opener=null
    dialog.close()
    fieldwork.back()
    book.select(route)
    publish()
    followRoute()
  }
  function complete(id,score){
    const result=book.complete(id,score)
    publish()
    sound?.(result.postcard?'postcard':result.firstGold?'gold':'stamp')
    return result
  }
  function setLanguage(next){
    if(!['th','en'].includes(next)||language===next)return
    language=next
    write(languageKey,next)
    fieldwork.setLanguage(next)
    onLanguageChange(next)
    ui.home()
    if(dialog.open)render()
  }
  function play(id,trigger,spectator=false){
    const stop=book.games.get(id)
    if(!stop||spectator&&!book.played(id))return
    const route=book.routeOf.get(stop.province.id)
    if(!fieldwork.active())gameOpener=dialog.open?opener:trigger
    if(dialog.open)dialog.close()
    enterGame(id)
    sound?.('depart')
    fieldwork.startActivity(id,{
      thai:language==='th',onComplete:complete,renderReward:ui.reward,
      hasGold:()=>book.won(id),best:()=>book.best(id),personal:()=>book.measure(id),
      mali:()=>({found:!!book.sighting(route),count:book.pawprints(),title:t(...route.title)}),
      spot:()=>book.findMali(id),
      onBack(){
        leaveGame()
        const target=gameOpener?.isConnected?gameOpener:document.querySelector('.journey-play')??focusMap()
        if(target?.getClientRects().length)target.focus({preventScroll:true})
        else focusMap()?.focus({preventScroll:true})
      }},spectator)
  }
  function gameButton(parent,stop,className){
    const node=button(parent,null,()=>play(stop.id,node),className)
    node.dataset.game=stop.id
    node.classList.toggle('medallist',book.won(stop.id))
    node.classList.toggle('played',book.played(stop.id))
    const text=element('span',stop.game.title[language],node)
    const best=book.best(stop.id)
    if(best)element('small',t('Best · ','ดีที่สุด · ')+raceClock(best)+t(' s',' วิ'),text)
    if(book.measure(stop.id))element('small',t('Best · ','ดีที่สุด · ')+formatMeasure(book.measure(stop.id),t),text)
    const status=book.won(stop.id)?t('Gold','เหรียญทอง'):book.played(stop.id)?t('Completed','เล่นแล้ว'):t('Play','เล่น')
    glyph(node,book.won(stop.id)?'medal':book.played(stop.id)?'tick':'play').title=status
    node.setAttribute('aria-label',text.textContent+' · '+status)
    return node
  }
  function present(view,trigger){
    if(!dialog.open)opener=trigger||document.activeElement
    screen=view
    render()
    body.scrollTop=0
    if(!dialog.open)dialog.showModal()
    heading.focus({preventScroll:true})
  }
  function openNotes(items,trigger){notes=items;present('notes',trigger)}
  function note(stop,parent){
    const section=element('section',null,parent,'place-note')
    if(stop.game&&book.played(stop.id))vignette(section,stop.id,book.won(stop.id),book.colors(stop.id),stop.game.steps[0].craft)
    element('h3',name(stop),section)
    element('p',t(stop.locality,stop.direction.localityTh),section,'passport-region')
    if(book.best(stop.id)){
      const stats=element('div',null,section,'race-records')
      for(const [label,ms] of [[t('Last run','ครั้งล่าสุด'),book.last(stop.id)],[t('Rival','คู่แข่ง'),rivalTime],
        [t('Best','ดีที่สุด'),book.best(stop.id)]]){
        if(ms)element('strong',raceClock(ms)+t(' s',' วิ'),element('span',label,stats))
      }
    }
    element('p',t(stop.description,stop.direction.descriptionTh),section,'passport-observation')
    const source=element('a',t('Read the source','อ่านแหล่งอ้างอิง'),section)
    source.href=stop.url
    source.target='_blank'
    source.rel='noopener'
    const actions=element('div',null,section,'passport-actions')
    if(stop.game&&book.played(stop.id)){
      const view=button(actions,null,()=>play(stop.id,view,true),'revisit-festival')
      glyph(view,book.won(stop.id)?'medal':'stamp')
      element('span',t('View festival','ชมงาน'),view)
    }
    if(stop.game)gameButton(actions,stop,'passport-primary')
    button(actions,t('Visit on map','ดูบนแผนที่'),()=>{opener=null;dialog.close();fieldwork.back();visitPlace(stop.id)})
    const photo=provincialPhoto({provinceId:stop.province.id,provincialKind:stop.kind,references:stop.images})
    if(!photo)return
    const figure=element('figure',null,section,'journal-photo')
    const img=element('img',null,figure)
    img.alt=photo.title
    img.loading='lazy'
    img.src=gameFile(photo.preview)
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
    for(const [id,label] of Object.entries(regions))select.add(new Option(t(...label),id))
    select.value=region
    const progress=element('select',null,filters)
    progress.setAttribute('aria-label',t('Game progress','ความคืบหน้า'))
    for(const [key,label] of [['',t('All games','ทุกเกม')],['new',t('Unplayed','ยังไม่เล่น')],['gold',t('Gold earned','ได้เหรียญทอง')],['challenge',t('Gold to earn','ยังไม่มีเหรียญทอง')]])
      progress.add(new Option(label,key))
    progress.value=filter
    const list=element('div',null,body,'games-list')
    function update(){
      const term=query.trim().toLocaleLowerCase()
      list.replaceChildren()
      for(const group of groups){
        const p=group.province
        if(region&&region!==p.region)continue
        const matches=group.games.filter(stop=>!filter||(filter==='new'?!book.played(stop.id):
          filter==='gold'?book.won(stop.id):!book.won(stop.id))).filter(stop=>[p.name,p.thai,stop.game.title.en,stop.game.title.th,stop.name,stop.thai]
          .some(word=>word?.toLocaleLowerCase().includes(term)))
        if(!matches.length)continue
        const section=element('section',null,list)
        const city=element('h3',null,section)
        const link=button(city,null,()=>openNotes(group.stops,link),'library-province')
        link.append(stampImage(p.id,language))
        element('span',name(p),link)
        element('small',t(...regions[p.region]),link)
        for(const stop of matches)gameButton(section,stop,'library-game')
      }
      if(!list.children.length)element('p',t('No matching games','ไม่พบเกมที่ตรงกัน'),list)
    }
    input.oninput=()=>{query=input.value;update()}
    progress.onchange=()=>{filter=progress.value;update()}
    select.onchange=()=>{region=select.value;update()}
    update()
  }
  function render(merged=false){
    body.replaceChildren()
    dialog.lang=language
    toggle.textContent=t('ไทย','English')
    toggle.lang=t('th','en')
    toggle.setAttribute('aria-label',t('Read in Thai','อ่านเป็นภาษาอังกฤษ'))
    close.setAttribute('aria-label',t('Back to map','กลับสู่แผนที่'))
    dialog.dataset.screen=screen
    heading.textContent=screen==='notes'?name(notes[0].province):t('Travel journal','บันทึกการเดินทาง')
    const nav=element('nav',null,body,'library-tabs')
    const counts=book.totals()
    for(const [key,title,count] of [
      ['games',t('Minigames','มินิเกม'),counts.games+' / 81'],
      ['stamps',t('Stamps','ตราประทับ'),counts.stamps+' / 77'],
      ['routes',t('Journeys','เส้นทาง'),book.routes.filter(r=>book.count(r)>0).length+t(' started',' ที่เริ่มแล้ว')],
      ['postcards',t('Postcards','โปสการ์ด'),counts.postcards+' / 23']
    ]){
      const tab=button(nav,title,()=>{if(key==='routes'||key==='postcards')ui.resetRegion();present(key)})
      element('small',count,tab)
      tab.setAttribute('aria-pressed',String(screen===key||screen==='route'&&key==='routes'))
    }
    if(screen==='notes'){
      const group=book.byProvince.get(notes[0].province.id)
      const route=book.routeOf.get(group.province.id)
      const linked=button(body,null,()=>ui.openRoute(route,linked),'note-route')
      glyph(linked,'route')
      element('span',t(...route.title),linked)
      glyph(linked,'chevron')
      const spread=element('div',null,body,'notes-spread')
      notes.forEach(stop=>note(stop,spread))
    }else if(screen==='games')library()
    else if(screen==='routes'||screen==='postcards')ui.routes(body,screen==='postcards')
    else if(screen==='route')ui.detail(body)
    else{
      const collected=groups.filter(book.earned)
      ui.album(body)
      if(!collected.length){
        const empty=element('div',null,body,'empty-stamps')
        for(const group of book.active().groups)empty.append(stampImage(group.province.id,language))
        element('p',t('Finish a game to press your first stamp.','เล่นเกมให้จบเพื่อรับตราประทับดวงแรก'),empty)
        const next=book.next()
        if(next)gameButton(empty,next,'route-game')
      }
      const spread=element('div',null,body,'stamp-spread')
      for(const group of collected){
        const ordered=[...group.stops].sort((a,b)=>Number(book.played(b.id))-Number(book.played(a.id)))
        const card=button(spread,'',()=>openNotes(ordered))
        card.dataset.province=group.province.id
        card.append(stampImage(group.province.id,language))
        if(group.games.some(stop=>book.won(stop.id)))glyph(card,'medal')
        element('span',name(group.province),card)
      }
      journalTransfer(body,book,t,merged,()=>{
        publish()
        render(true)
      })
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
    if(![stampKey,journalKey,null].includes(event.key))return
    book.reload()
    publish()
    if(dialog.open)render()
  })
  onLanguageChange(language)
  publish()
  return {setLanguage,play,open:trigger=>{query='';region='';filter='';present('games',trigger)},
    takeNote(id){const stop=places.get(id);if(stop)openNotes([stop])},
    provinceNote(id,parent,trigger){
      const group=groups.find(group=>group.province.id===id)
      parent.replaceChildren()
      for(const stop of group.games)gameButton(parent,stop,'note-play')
      trigger.onclick=()=>openNotes(group.stops,trigger)
    }}
}
