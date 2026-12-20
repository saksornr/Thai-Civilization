import { regions } from './journeys.js'
import { notes } from './journey-notes.js'
import { maliSticker } from './mali.js'
import { element, button, glyph, landscape, postcard, savePostcard, saveAtlas } from './journey-art.js'
import { stampImage } from './journal-stamps.js'
import { vignette } from './journey-vignettes.js'
import { formatMeasure, rivalTime, raceClock } from './mastery.js'

// Offer natural breaks between syllables when four stamps share a narrow card.
// Keep the spelling intact for screen readers and wider layouts.
const stopBreaks=new Map([
  'Chantha|buri','Kanchana|buri','Sukho|thai','Phetcha|bun','Phitsa|nulok','Chum|phon',
  'Cha|choeng|sao','Phattha|lung','Chaiya|phum','Phetcha|buri','Narathi|wat','Nontha|buri',
  'กรุงเทพ|มหานคร','กำแพง|เพชร','นคร|สวรรค์','อุบล|ราชธานี','อำนาจ|เจริญ','สุราษฎร์|ธานี',
  'พระนคร|ศรีอยุธยา','นครศรี|ธรรมราช','หนองบัว|ลำภู','ฉะเชิง|เทรา','ประจวบ|คีรีขันธ์','สมุทร|สงคราม',
].map(label=>[label.replaceAll('|',''),label.split('|')]))

export function journeyUI({book, t, name, lang, present, play, choose, gameButton}) {
  const card=document.querySelector('#journey-card')
  const launcher=document.querySelector('#journeys-open')
  let folded=false,region='',selected
  const title=route=>t(...route.title)
  const number=route=>String(book.routes.indexOf(route)+1).padStart(2,'0')
  const caption=(route,compact=false)=>{
    const region=compact&&route.region==='Northeast'?t('Northeast','ภาคอีสาน'):t(...regions[route.region])
    return region+'  ·  '+t('Journey ','เส้นทาง ')+number(route)
  }
  const gold=group=>group.games.some(g=>book.won(g.id))
  launcher.onclick=()=>{region='';present('routes',launcher)}
  launcher.disabled=false

  function playButton(parent,stop,className='journey-play'){
    const node=button(parent,null,()=>play(stop.id,node),className)
    glyph(node,'play')
    element('span',t('Play ','เล่นที่')+name(stop.province),node)
    node.title=stop.game.title[lang()]
    node.dataset.game=stop.id
    return node
  }
  function marks(parent,route,interactive){
    const line=element('div',null,parent,'journey-stops')
    const next=book.next(route)
    for(const group of route.groups){
      const game=book.featured(group)
      const node=interactive?button(line,null,()=>play(game.id,node)):element('span',null,line)
      node.className='journey-stop'
      node.classList.toggle('collected',book.earned(group))
      node.classList.toggle('gilded',gold(group))
      if(game===next)node.setAttribute('aria-current','step')
      const disc=element('span',null,node,'stamp-disc')
      disc.append(stampImage(group.province.id,lang()))
      if(book.earned(group))glyph(disc,gold(group)?'medal':'tick')
      const province=name(group.province)
      const label=element('span',null,node,'stop-name')
      for(const part of stopBreaks.get(province)??[province]){
        if(label.firstChild)label.append(document.createElement('wbr'))
        label.append(part)
      }
      if(interactive){
        node.title=game.game.title[lang()]
        node.setAttribute('aria-label',province+' · '+node.title+(book.earned(group)?t(' · Collected',' · สะสมแล้ว'):''))
      }
    }
  }
  function summary(parent){
    const totals=book.totals()
    const row=element('div',null,parent,'journal-totals')
    for(const [key,icon,label,max] of [
      ['stamps','stamp',t('Stamps','ตราประทับ'),77],
      ['postcards','postcard',t('Postcards','โปสการ์ด'),23],
      ['games','medal',t('Gold','เหรียญทอง'),81]
    ]){
      const node=button(row,null,()=>present(key,node))
      const n=key==='postcards'?totals.postcards:key==='games'?totals.gold:totals.stamps
      glyph(node,icon)
      element('span',n+' / '+max,node)
      node.title=label
      node.setAttribute('aria-label',label+' · '+n+' / '+max)
    }
  }
  function home(){
    const active=book.active()
    const next=book.next(active)
    const heading=next?title(active):t('Across Thailand','ท่องทั่วไทย')
    card.replaceChildren()
    card.lang=lang()
    card.hidden=false
    card.classList.toggle('is-folded',folded)
    card.setAttribute('aria-label',t('Your journey','เส้นทางของคุณ'))
    document.querySelector('.play-nav').setAttribute('aria-label',t('Play','เล่นเกม'))
    launcher.querySelector('span').textContent=t('Journeys','เส้นทาง')
    if(folded){
      const expand=button(card,null,()=>{folded=false;home();card.querySelector('.journey-fold').focus()},'journey-expand')
      glyph(expand,'route')
      element('span',heading,expand)
      glyph(expand,'chevron')
      expand.setAttribute('aria-expanded','false')
      return
    }
    const hero=element('div',null,card,'journey-hero')
    landscape(hero,next?active:{id:'thailand'})
    const info=element('div',null,hero,'journey-heading')
    element('small',next?caption(active,true):t('All 77 provinces','ครบ 77 จังหวัด'),info,'journey-tag')
    element('h2',heading,info)
    const fold=button(hero,null,()=>{folded=true;home();card.querySelector('button').focus()},'journey-fold')
    glyph(fold,'minus')
    fold.title=t('Minimize journey','ย่อเส้นทาง')
    fold.setAttribute('aria-label',fold.title);fold.setAttribute('aria-expanded','true')
    const details=element('div',null,card,'journey-body')
    element('p',next?t(...active.story):t('Every province stamped. Revisit a favorite or try a gold challenge.',
      'เก็บตราครบทุกจังหวัดแล้ว กลับไปเล่นเกมโปรดหรือท้าชิงเหรียญทองได้เลย'),details,'journey-story')
    if(next)marks(details,active,true)
    const actions=element('div',null,details,'journey-controls')
    if(next)playButton(actions,next)
    else button(actions,t('View stamp poster','ดูโปสเตอร์ตราประทับ'),event=>present('stamps',event.currentTarget),'journey-play')
    const switcher=button(actions,null,()=>{region='';present('routes',switcher)},'journey-switch')
    glyph(switcher,'book')
    switcher.title=t('Open travel journal','เปิดบันทึกการเดินทาง')
    switcher.setAttribute('aria-label',switcher.title)
    summary(details)
    document.dispatchEvent(new Event('atlas:hud-layout'))
  }
  function openRoute(route,trigger){
    selected=route
    present('route',trigger)
  }
  function routes(parent,collection){
    const total=book.totals()
    const intro=element('div',null,parent,'journey-intro')
    element('p',collection?total.postcards?t('Open a postcard to read the note on the back or save a copy.','เปิดโปสการ์ดเพื่ออ่านบันทึกด้านหลังหรือบันทึกภาพ'):
      t('Complete a journey to keep its illustrated postcard.','เล่นให้ครบเส้นทางเพื่อสะสมโปสการ์ดภาพวาด'):
      t('Start anywhere. One game in each province earns the postcard.','เริ่มที่ไหนก็ได้ เล่นเกมจังหวัดละหนึ่งเกมจนครบเส้นทางเพื่อรับโปสการ์ด'),intro)
    const pick=element('select',null,intro)
    pick.setAttribute('aria-label',t('Region','ภูมิภาค'))
    pick.add(new Option(t('All regions','ทุกภูมิภาค'),''))
    for(const [id,label] of Object.entries(regions))pick.add(new Option(t(...label),id))
    pick.value=region
    const grid=element('div',null,parent,'route-grid')
    function update(){
      grid.replaceChildren()
      const matches=book.routes.filter(r=>!region||r.region===region)
      const prioritize=route=>collection?Number(book.finished(route)):Number(book.active()===route)
      matches.sort((a,b)=>prioritize(b)-prioritize(a))
      for(const route of matches){
        const done=book.finished(route),active=book.active()===route&&!done
        const tile=button(grid,null,()=>openRoute(route,tile),'route-tile')
        tile.dataset.route=route.id
        if(active)tile.setAttribute('aria-current','true')
        if(collection&&done)postcard(tile,route,t,lang())
        else{
          const cover=element('div',null,tile,'route-cover')
          landscape(cover,route)
          element('small',caption(route),cover,'journey-tag')
          element('strong',title(route),cover)
          const status=element('div',null,cover,'route-count')
          glyph(status,done?'postcard':active?'route':'stamp')
          element('span',done?t('Collected','สะสมแล้ว'):book.count(route)+' / '+route.stops.length,status)
          const cities=element('span',route.groups.map(g=>name(g.province)).join(' · '),tile,'route-cities')
          if(active)cities.prepend(t('Following · ','กำลังติดตาม · '))
        }
      }
    }
    pick.onchange=()=>{region=pick.value;update()}
    update()
    if(collection&&!total.postcards)grid.classList.add('uncollected')
  }
  function album(parent){
    const groups=[...book.byProvince.values()]
    const totals=book.totals()
    if(totals.stamps===groups.length){
      const prize=element('section',null,parent,'grand-tour')
      landscape(prize,{id:'thailand'})
      element('small',totals.gold===81?t('All 81 gold medals','ครบ 81 เหรียญทอง'):t('6 regions · 23 journeys','6 ภาค · 23 เส้นทาง'),prize,'journey-tag')
      element('strong',t('All 77 provinces','ครบ 77 จังหวัด'),prize)
      const save=button(prize,null,async()=>{
        save.disabled=true
        try{await saveAtlas(book,lang())}
        catch{element('p',t('Could not save the poster. Try again.','บันทึกโปสเตอร์ไม่ได้ โปรดลองอีกครั้ง'),prize)}
        finally{save.disabled=false}
      },'save-atlas')
      glyph(save,'download')
      element('span',t('Save my stamp poster','บันทึกโปสเตอร์ตราประทับ'),save)
    }
    const row=element('div',null,parent,'album-regions')
    for(const [key,label] of Object.entries(regions)){
      const local=groups.filter(g=>g.province.region===key)
      const completed=local.filter(book.earned).length
      const found=completed===local.length
      const show=button(row,null,()=>{region=key;present('routes',show)})
      show.classList.toggle('explored',found)
      show.title=t('Journeys · ','เส้นทาง · ')+t(...label)
      element('strong',t(...label),show)
      const count=element('span',null,show)
      glyph(count,found?'tick':'stamp')
      element('span',completed+' / '+local.length,count)
      show.style.setProperty('--complete',completed/local.length*100+'%')
    }
    if(totals.stamps){
      const hunt=element('details',null,parent,'mali-trail')
      const header=element('summary',null,hunt)
      header.append(maliSticker())
      element('strong',t('Mali’s trail','ตามรอยมะลิ'),header)
      glyph(header,'paw')
      element('span',book.pawprints()+' / 23',header)
      glyph(header,'chevron')
      const complete=book.pawprints()===book.routes.length
      element('p',complete?t('All 23 pawprints! Mali will meet you by the steps at every festival.',
        'เจอมะลิครบ 23 เส้นทางแล้ว มะลิจะมารอที่บันไดทุกงานเลย'):
        t('Find the cat at a festival. Pet Mali once on each journey to stamp the back of its postcard.',
          'ตามหาแมวมะลิในงานเทศกาล ลูบหัวมะลิเส้นทางละครั้งเพื่อเก็บรอยเท้าบนหลังโปสการ์ด'),hunt)
      const trails=element('div',null,hunt,'mali-stops')
      for(const route of book.routes){
        const seen=book.sighting(route)
        const stop=seen??visitedStop(route)
        const entry=button(trails,null,()=>stop?play(stop.id,entry,true):openRoute(route,entry))
        entry.dataset.trail=route.id
        glyph(entry,seen?'paw':stop?'camera':'route')
        const text=element('span',title(route),entry)
        element('small',seen?t('Found in ','พบที่')+name(stop.province):stop?
          t('Look in ','ตามหาที่')+name(stop.province):t('Start journey','เริ่มเส้นทาง'),text)
      }
    }
  }
  function visitedStop(route){
    for(const group of route.groups){
      const stop=group.games.find(game=>book.played(game.id))
      if(stop)return stop
    }
  }
  function detail(parent){
    const route=selected??book.active()
    const done=book.finished(route),next=book.next(route)
    const seen=book.sighting(route)
    const page=element('div',null,parent,'route-page')
    const left=element('div',null,page,'route-left')
    if(done){
      const holder=element('div',null,left,'postcard-holder')
      const front=postcard(holder,route,t,lang())
      const reverse=element('div',null,holder,'travel-note')
      reverse.hidden=true
      const heading=element('div',null,reverse,'postmark-line')
      element('strong',title(route),heading)
      const seal=element('div',null,heading,'postmark')
      seal.append(stampImage(route.stops.at(-1),lang()))
      element('p',t(...notes[route.id]),reverse)
      const mark=element('small',caption(route),reverse,'journey-tag')
      if(seen)glyph(mark,'paw')
      const controls=element('div',null,left,'souvenir-controls')
      const read=t('Read note','อ่านบันทึก')
      const photo=t('Show picture','ดูภาพ')
      const saveTitle=t('Save postcard','บันทึกโปสการ์ด')
      const flip=button(controls,null,()=>{
        front.hidden=!front.hidden
        reverse.hidden=!front.hidden
        reverse.setAttribute('aria-live','polite')
        flipLabel.textContent=front.hidden?photo:read
        saveLabel.textContent=front.hidden?t('Save note','บันทึกข้อความ'):saveTitle
        flip.setAttribute('aria-expanded',String(front.hidden))
      },'turn-postcard')
      flip.setAttribute('aria-expanded','false')
      glyph(flip,'rotate')
      const flipLabel=element('span',read,flip)
      const save=button(controls,null,async()=>{
        save.disabled=true
        try{await savePostcard(route,lang(),front.hidden,seen)}
        catch{element('p',t('Could not save the image. Try again.','บันทึกภาพไม่ได้ โปรดลองอีกครั้ง'),left)}
        finally{save.disabled=false}
      },'save-postcard')
      glyph(save,'download')
      const saveLabel=element('span',saveTitle,save)
      holder.onclick=()=>flip.click()
    }else{
      const hero=element('div',null,left,'journey-hero')
      landscape(hero,route)
      element('small',caption(route),hero,'journey-tag')
      element('strong',title(route),hero)
    }
    if(!done)element('p',t(...route.story),left,'route-story')
    if(next){
      playButton(left,next)
      button(left,t('Follow on map','ติดตามบนแผนที่'),()=>{
        folded=false;choose(route);home()
      },'follow-route')
    }
    const right=element('div',null,page,'route-games')
    for(const group of route.groups){
      const row=element('section',null,right)
      const city=element('h3',name(group.province),row)
      if(book.earned(group))glyph(city,'tick')
      if(group.games.length>1)element('small',t('Either game counts','เล่นเกมใดก็ได้'),city)
      for(const stop of group.games)gameButton(row,stop,'route-game')
    }
    const festival=seen??visitedStop(route)
    if(festival){
      const visit=button(right,null,()=>play(festival.id,visit,true),'mali-return')
      visit.append(maliSticker())
      const nameplate=element('span',seen?t('Visit Mali','ไปหามะลิ'):t('Find Mali','ตามหามะลิ'),visit)
      element('small',name(festival.province),nameplate)
      glyph(visit,seen?'paw':'chevron')
    }
  }
  function reward(parent,result){
    const {id,firstStamp,firstGold,won,ms,best,record,postcard:unlocked,region:regional,all,next,route,stored}=result
    const stop=book.games.get(id)
    const earnedGold=book.won(id)
    const wrap=element('div',null,parent,'game-reward')
    wrap.setAttribute('role','status')
    wrap.classList.toggle('new-gold',firstGold)
    const art=element('div',null,wrap,'reward-art')
    if(unlocked){
      postcard(art,route,t,lang())
    }else{
      vignette(art,id,earnedGold,book.colors(id),stop.game.steps[0].craft)
      if(!art.firstChild)landscape(art,route)
      const stamp=element('div',null,art,'reward-stamp')
      stamp.append(stampImage(stop.province.id,lang()))
      if(earnedGold)glyph(stamp,'medal')
    }
    const summary=element('div',null,wrap,'reward-copy')
    const outcome=all?t('All 77 provinces!','ครบทั้ง 77 จังหวัดแล้ว!'):
      regional?t(regions[route.region][0]+' complete!', 'เที่ยวครบ'+regions[route.region][1]+'แล้ว!'):
      unlocked?t('Postcard collected!','ได้โปสการ์ดแล้ว!'):
      firstGold?t('Gold medal!','ได้เหรียญทองแล้ว!'):
      ms?t(won?'First across the line!':'Across the line!',won?'เข้าเส้นชัยเป็นคนแรก!':'ถึงเส้นชัยแล้ว!'):
      firstStamp?t('Stamp collected!','ได้ตราประทับแล้ว!'):t('Complete!','สำเร็จแล้ว!')
    element('strong',outcome,summary,'result-title')
    const awarded=element('div',null,summary,'awards')
    glyph(awarded,'stamp')
    element('span',name(stop.province)+(firstStamp?'':t(' · Collected',' · สะสมแล้ว')),awarded)
    if(earnedGold){
      glyph(awarded,'medal')
      element('span',firstGold?t('Gold','เหรียญทอง'):won?t('Gold again','ได้เหรียญทองอีกครั้ง'):t('Gold kept','ยังมีเหรียญทอง'),awarded)
    }
    if(ms!=null){
      const records=element('div',null,summary,'race-records')
      for(const [label,time] of [[t('Your time','เวลาที่ใช้'),ms],[t('Rival','คู่แข่ง'),rivalTime],[t(best?'New best':'Best',best?'สถิติใหม่':'ดีที่สุด'),record]]){
        const stat=element('span',label,records)
        element('strong',raceClock(time)+t(' s',' วิ'),stat)
      }
      element('p',earnedGold?t('A gold pennant flies at your track.','ธงทองโบกสะบัดข้างลู่วิ่งแล้ว'):t('A red pennant flies at your track.','ธงแดงโบกสะบัดข้างลู่วิ่งแล้ว'),summary)
    }else if(result.measure){
      const now=formatMeasure(result.measure,t)
      const record=formatMeasure(result.personal,t)
      element('p',result.improved?t('Personal best · ','สถิติใหม่ · ')+now:now+t(' · Best ',' · ดีที่สุด ')+record,summary,'skill-score')
    }else if(id==='dan-sai-phi-ta-khon'){
      element('p',earnedGold?t('Your mask wears the gold crest in the parade.','หน้ากากของคุณติดยอดทองในขบวนแห่แล้ว'):t('Your mask has joined the parade.','หน้ากากของคุณเข้าร่วมขบวนแห่แล้ว'),summary)
    }
    if(!stored)element('p',t('Saving is unavailable. Your progress stays in this tab.','บันทึกไม่ได้ ความคืบหน้าจะอยู่ในแท็บนี้'),summary,'save-warning')
    if(unlocked){
      button(summary,t('Open postcard','เปิดโปสการ์ด'),event=>openRoute(route,event.currentTarget),'postcard-link')
    }else{
      const steps=element('div',null,summary,'result-steps')
      element('span',title(route),steps)
      element('span',book.count(route)+' / '+route.stops.length,steps)
      marks(summary,route,false)
    }
    if(next){
      const resume=playButton(wrap,next,'journey-play continue-journey')
      resume.querySelector('span').textContent=t('Next · ','ต่อไป · ')+name(next.province)
      if(next.province.region!==route.region||unlocked){
        const upcoming=element('small',t('Next journey · ','เส้นทางถัดไป · ')+title(book.routeOf.get(next.province.id)),wrap)
        wrap.insertBefore(upcoming,resume)
      }
    }else button(wrap,t('View stamp poster','ดูโปสเตอร์ตราประทับ'),event=>present('stamps',event.currentTarget),'journey-play')
  }
  return {home, routes, detail, reward, album, openRoute, resetRegion:()=>{region=''}}
}
