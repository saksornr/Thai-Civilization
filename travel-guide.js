import { button, element, glyph, landscape } from './journey-art.js'
import { maliSticker } from './mali.js'

function mapSections(t){
  return [
    [t('Camera','กล้อง'),[
      [t('Drag','ลาก'),t('Pan the map','เลื่อนแผนที่')],
      [t('Scroll / pinch / + / −','เลื่อนล้อเมาส์ / จีบสองนิ้ว / + / −'),t('Zoom','ย่อหรือขยาย')],
      [t('Arrow keys','ปุ่มลูกศร'),t('Pan the focused map','เลื่อนแผนที่เมื่อเลือกแผนที่อยู่')],
      [t('Q / E or right-drag','Q / E หรือลากด้วยปุ่มขวา'),t('Orbit in 3D','หมุนมุมกล้องสามมิติ')],
      ['R',t('Face north in 3D','หันกล้องไปทางเหนือ')],
      ['End',t('Fit Thailand','ดูแผนที่ประเทศไทย')],
    ]],
    [t('Atlas','แผนที่'),[
      ['/',t('Find a province in English or Thai','ค้นหาจังหวัดเป็นภาษาไทยหรืออังกฤษ')],
      ['Enter',t('Select the center of the focused map','เลือกจุดกลางแผนที่')],
      ['Home',t('Return to the national atlas','กลับแผนที่ประเทศไทย')],
      ['L',t('Cycle map lenses','สลับมุมมองข้อมูล')],
      ['?',t('Open the field guide','เปิดคู่มือ')],
      ['Esc',t('Close the active panel','ปิดหน้าต่างที่เปิดอยู่')],
    ]],
    [t('Elephant troop','โขลงช้าง'),[
      [t('Elephants','ช้าง'),t('Center and select the troop','เลื่อนแผนที่ไปที่โขลงช้างแล้วเลือก')],
      [t('Click / tap','คลิก / แตะ'),t('Move on Thai land or up to two hexes offshore','เดินบนแผ่นดินไทยหรือว่ายน้ำออกจากฝั่งได้สองช่อง')],
      ['Enter',t('Move to the center of the map','เดินไปยังช่องกลางแผนที่')],
      ['Esc',t('Deselect the troop','เลิกเลือกช้าง')],
    ]],
    [t('Explore','ออกสำรวจ'),[
      [t('Almanac','สารานุกรม'),t('Open the province index, Discover places and source notes.','เปิดรายชื่อจังหวัด แนะนำสถานที่ และแหล่งข้อมูล')],
      [t('Side games','เกมเสริม'),t('Navigate by clues in a geography expedition or guide your elephants on a regional walk.',
        'ใช้คำใบ้ในเกมสำรวจภูมิศาสตร์ หรือพาช้างเดินเที่ยวในแต่ละภาค')],
    ]],
  ]
}

function playSections(t){
  return [
    ['route',t('Pick a journey','เลือกเส้นทาง'),t(
      'Choose Play on the map or open Journeys for all 23 routes. Visit the stops in any order. Minigames lets you go straight to a favorite.',
      'กดเล่นบนแผนที่ หรือเปิดเส้นทางเพื่อเลือกจาก 23 เส้นทาง จะไปจังหวัดไหนก่อนก็ได้ เลือกมินิเกมเพื่อเข้าเกมโปรดโดยตรง')],
    ['stamp',t('Fill your journal','สะสมตราประทับ'),t(
      'Finish either game in a province to earn its stamp. Collect every stamp on a journey to read your postcard. Your journal saves in this browser. Open Stamps to back it up or move it to another device.',
      'เล่นเกมจบเพื่อรับตราประจำจังหวัด จังหวัดที่มีสองเกมเลือกเล่นเกมใดก็ได้ สะสมตราครบเส้นทางแล้วพลิกโปสการ์ดอ่านบันทึกได้ เกมบันทึกไว้ในเบราว์เซอร์นี้ เปิดหน้าตราประทับเพื่อสำรองหรือย้ายข้อมูล')],
    ['medal',t('Try for gold','ลองชิงเหรียญทอง'),t(
      'Gold is optional. Match the request in each part of a game. Your medal stays even if you change the design or get a different score next time.',
      'ชิงทองเมื่อพร้อม ทำตามโจทย์พิเศษให้ครบทุกขั้น ถึงจะเล่นใหม่แล้วเปลี่ยนลายหรือทำคะแนนได้ต่างจากเดิม เหรียญทองก็ยังอยู่')],
    ['camera',t('Photograph your festival','ถ่ายภาพงานเทศกาล'),t(
      'Choose View festival after a game or open a stamp to visit again. Switch day and night or zoom in. In 3D, drag to turn, or use the arrow keys and Home on the focused map. Save photo keeps a copy on your device.',
      'กดชมงานหลังเล่นจบ หรือเปิดตราประทับเพื่อกลับไปชมอีกครั้ง สลับกลางวันกลางคืนและซูมได้ ในฉากสามมิติให้ลากเพื่อหมุน หรือเลือกแผนที่แล้วใช้ปุ่มลูกศรและ Home กดบันทึกรูปเพื่อเก็บภาพไว้ในเครื่อง')],
    ['cat',t('Look for Mali','มองหามะลิ'),t(
      'Spot the cat and tap to pet her. Tap Find Mali for a clue, then again to show her hiding place. Collect one pawprint on each journey and check Mali’s trail in Stamps.',
      'เจอแมวแล้วแตะเพื่อลูบหัว กดตามหามะลิหนึ่งครั้งเพื่อดูคำใบ้ กดอีกครั้งเพื่อดูที่ซ่อน เก็บรอยเท้าเส้นทางละหนึ่งรอย ดูตามรอยมะลิในหน้าตราประทับ')],
    ['sound',t('Play your way','เล่นในแบบของคุณ'),t(
      'Use touch, a mouse or the labeled controls with Tab and Enter. Music and game sounds have separate switches. The game follows your device’s reduced motion setting.',
      'เล่นด้วยการแตะ เมาส์ หรือใช้ Tab และ Enter กับปุ่มต่าง ๆ เปิดปิดเพลงและเสียงเกมแยกกันได้ เกมใช้การตั้งค่าลดการเคลื่อนไหวของอุปกรณ์')],
  ]
}

export function showGuide(help){
  const thai=document.documentElement.lang==='th'
  const t=(en,th)=>thai?th:en
  help.lang=thai?'th':'en'
  help.querySelector('h2').textContent=t('Field guide','คู่มือแผนที่')
  help.querySelector('.hud-close').setAttribute('aria-label',t('Close field guide','ปิดคู่มือแผนที่'))
  const body=help.querySelector('.hud-guide-body')
  body.replaceChildren()
  const section=element('div',null,body,'guide-switch')
  const game=button(section,t('Playing ThaiCiv','วิธีเล่น'),()=>render(true))
  const atlas=button(section,t('Map controls','ควบคุมแผนที่'),()=>render(false))
  const pages=element('div',null,body,'guide-pages')
  function render(playing){
    pages.replaceChildren()
    game.setAttribute('aria-pressed',String(playing))
    atlas.setAttribute('aria-pressed',String(!playing))
    if(playing){
      const hero=element('div',null,pages,'guide-picture')
      landscape(hero,{id:'thailand'})
      for(const [image,title,text] of playSections(t)){
        const row=element('section',null,pages,'guide-step')
        if(image==='cat')row.append(maliSticker())
        else glyph(row,image)
        const copy=element('div',null,row)
        element('h3',title,copy)
        element('p',text,copy)
      }
    }else for(const [title,entries] of mapSections(t)){
      const block=element('section',null,pages)
      element('h3',title,block)
      const list=element('dl',null,block)
      for(const [key,action] of entries){
        const row=element('div',null,list)
        element('kbd',key,element('dt',null,row))
        element('dd',action,row)
      }
    }
    help.scrollTop=0
  }
  render(true)
}
