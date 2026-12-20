import { element, button, glyph, saveFile } from './journey-art.js'
import { journalFileLimit } from './journeys.js'

// These files travel with the player. Nothing is sent to the server.
export function journalTransfer(parent,book,t,merged,onMerge){
  const box=element('details',null,parent,'journal-transfer')
  const toggle=element('summary',null,box)
  glyph(toggle,'book')
  element('strong',t('Back up or move your journal','สำรองหรือย้ายบันทึกการเดินทาง'),toggle)
  glyph(toggle,'chevron')
  const stored=book.stored()
  element('p',stored?t('Progress saves in this browser. Take a copy to another device or bring a journal here.',
    'เกมบันทึกความคืบหน้าไว้ในเบราว์เซอร์นี้ เก็บสำเนาไปเล่นต่อบนเครื่องอื่น หรือนำเข้าบันทึกจากเครื่องเดิม'):
    t('This browser couldn’t save all your progress. Back up your journal before closing this tab.',
      'เบราว์เซอร์เก็บข้อมูลได้ไม่ครบ สำรองบันทึกก่อนปิดแท็บนี้'),box)
  const controls=element('div',null,box,'transfer-buttons')
  if(book.totals().games){
    const save=button(controls,null,()=>{
      const file=new Blob([book.backup()],{type:'application/json'})
      saveFile(file,'ThaiCiv-journal.json')
    },'journal-export')
    glyph(save,'download')
    element('span',t('Save a copy','บันทึกสำเนา'),save)
  }
  const file=element('input',null,box)
  file.type='file'
  file.accept='.json,application/json'
  file.hidden=true
  const open=button(controls,t('Open a file','เปิดไฟล์'),()=>file.click(),'journal-import')
  const message=element('div',null,box,'transfer-status')
  message.setAttribute('role','status')
  message.tabIndex=-1
  const actions=element('div',null,box,'transfer-buttons')
  function reveal(){
    message.focus({preventScroll:true})
    box.scrollIntoView({block:'nearest'})
  }
  file.onchange=async()=>{
    const selected=file.files[0]
    if(!selected)return
    file.value=''
    open.disabled=true
    actions.replaceChildren()
    message.textContent=''
    let preview
    try{
      if(selected.size<=journalFileLimit)preview=book.previewBackup(await selected.text())
    }catch{/* The file may no longer be available. */}
    open.disabled=false
    if(!box.isConnected||!box.open)return
    if(!preview){
      message.textContent=t('Choose a ThaiCiv journal file with saved games. Your progress is unchanged.',
        'เลือกไฟล์บันทึก ThaiCiv ที่มีเกมที่เล่นจบแล้ว ข้อมูลเดิมยังอยู่ครบ')
      reveal()
      return
    }
    element('strong',t('In this file','ข้อมูลในไฟล์นี้'),message)
    element('p',[preview.stamps+t(' / 77 stamps',' / 77 ตรา'),preview.gold+t(' / 81 gold',' / 81 เหรียญทอง'),
      preview.postcards+t(' / 23 postcards',' / 23 โปสการ์ด'),preview.pawprints+t(' / 23 pawprints',' / 23 รอยเท้า')].join(' · '),message)
    element('p',t('Merge to add missing rewards. You keep the better scores and the designs already on this device.',
      'รวมบันทึกเพื่อรับรางวัลที่ยังไม่มี เก็บสถิติที่ดีกว่าและลวดลายที่เคยทำไว้ในเครื่องนี้'),message)
    button(actions,t('Merge journals','รวมบันทึก'),()=>{
      preview.merge()
      onMerge()
    },'journal-merge')
    button(actions,t('Cancel','ยกเลิก'),()=>{
      message.replaceChildren()
      actions.replaceChildren()
      open.focus()
    },'journal-cancel')
    reveal()
  }
  if(!stored||merged)box.open=true
  if(merged){
    message.textContent=stored?t('Journals merged and saved.','รวมบันทึกและบันทึกข้อมูลแล้ว'):
      t('Journals merged in this tab only. Save a copy to keep them.','รวมข้อมูลไว้ในแท็บนี้เท่านั้น กดบันทึกสำเนาเพื่อเก็บไว้')
    reveal()
  }
}
