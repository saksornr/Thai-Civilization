import { gameFile } from './game-files.js'
import { stampPlates, stampImage } from './journal-stamps.js'
import { icon } from './icons.js'
import { notes } from './journey-notes.js'
import { drawMali } from './mali.js'

export function element(tag, text, parent, className) {
  const node = document.createElement(tag)
  if(text!=null)node.textContent=text
  if(className)node.className=className
  parent.append(node)
  return node
}
export function button(parent,text,run,className) {
  const node=element('button',text,parent,className)
  node.type='button'
  node.onclick=run
  return node
}
export function glyph(parent,key) {
  const container=element('i',null,parent,'journey-icon')
  container.innerHTML=icon(key)
  return container
}
// Four widescreen panels per sheet. Keep the same crop in the journal,
// on a phone, and on the downloadable card.
const plates=[
  ['first-journeys','lanna','coast','islands','thailand'],
  ['northern-rivers','mist','indigo','flame','oars'],
  ['central-markets','capital','harvest','floating','woven'],
  ['isan-fairs','masks','sunrise','wax','silk'],
  ['river-stories','stories','stars','salt','timber'],
  ['southern-tides','andaman','current','night','prow'],
]
export const paintings=new Map(plates.flatMap(([file,...rows])=>rows.map((id,row)=>
  [id,{file:'./assets/art/journeys/'+file+'.webp',row}])))
export function landscape(parent,route) {
  const art=element('div',null,parent,'journey-art')
  const {file,row}=paintings.get(route.id)
  art.dataset.art=route.id
  art.style.setProperty('--landscape','url("'+gameFile(file)+'")')
  art.style.setProperty('--panel',100*row/3+'%')
  art.setAttribute('aria-hidden','true')
  if(route.id==='lanna'){
    for(let i=0;i<6;i++)element('i',null,art,'sky-lantern')
  }
  return art
}
export function postcard(parent,route,t,language) {
  const card=element('figure',null,parent,'souvenir')
  landscape(card,route)
  const caption=element('figcaption',null,card)
  element('strong',t(...route.title),caption)
  element('small',route.groups.map(g=>t(g.province.name,g.province.thai)).join(' · '),caption)
  const stamps=element('div',null,card,'souvenir-imprints')
  for(const id of route.stops)stamps.append(stampImage(id,language))
  return card
}

function imprint(ctx,id,x,y,scale,angle,ink){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.scale(scale,scale)
  ctx.strokeStyle=ink
  ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.lineCap='round'
  ctx.beginPath();ctx.arc(0,0,35,0,2*Math.PI);ctx.stroke()
  ctx.lineWidth=.7;ctx.setLineDash([.6,2])
  ctx.beginPath();ctx.arc(0,0,32,0,2*Math.PI);ctx.stroke()
  ctx.lineWidth=1.9;ctx.setLineDash([])
  ctx.translate(-32,-33)
  ctx.stroke(new Path2D(stampPlates.get(id).path))
  ctx.restore()
}
// Draw at print resolution from the same local paintings and engraving plates.
async function stationery(id,title,th,width,height){
  const art=new Image()
  const {file,row}=paintings.get(id)
  art.src=gameFile(file)
  await Promise.all([art.decode(),document.fonts.ready])
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#faf2db'
  ctx.fillRect(0,0,width,height)
  ctx.strokeStyle='#ac8747'
  ctx.lineWidth=2
  ctx.strokeRect(22,22,width-44,height-44)
  ctx.save()
  ctx.scale(width/1600,width/1600)
  const h=art.naturalHeight/4
  ctx.drawImage(art,6,h*row+2,art.naturalWidth-12,h-4,38,38,1524,572)
  const shade=ctx.createLinearGradient(0,300,0,610)
  shade.addColorStop(0,'#072d3100')
  shade.addColorStop(1,'#052627e6')
  ctx.fillStyle=shade
  ctx.fillRect(38,300,1524,310)
  ctx.fillStyle='#ffdf9d'
  ctx.font='600 32px Barlow, "Noto Sans Thai", sans-serif'
  ctx.fillText(th?'บันทึกการเดินทาง   /   ประเทศไทย':'THAICIV    /    THAILAND',84,448)
  ctx.font='86px "DM Serif Text", "Noto Sans Thai", serif'
  ctx.fillStyle='#fff6de'
  ctx.fillText(title,82,551,1430)
  ctx.restore()
  return ctx
}
function wrapMessage(ctx,text,language,width){
  const parts=Intl.Segmenter?Array.from(new Intl.Segmenter(language,{granularity:'word'}).segment(text),p=>p.segment):
    language==='th'?Array.from(text):text.split(/(\s+)/)
  const lines=[]
  let line=''
  for(const word of parts){
    if(line&&ctx.measureText((line+word).trimEnd()).width>width){
      lines.push(line.trim())
      line=''
    }
    line+=word
  }
  if(line.trim())lines.push(line.trim())
  return lines
}

// The written side of a completed journey. Use word boundaries in Thai
// as well as English so a postcard can be printed from either language.
export async function noteCard(route,language,seen){
  const th=language==='th',locale=Number(th)
  const art=new Image()
  const {file,row}=paintings.get(route.id)
  art.src=gameFile(file)
  await Promise.all([art.decode(),document.fonts.ready])
  const sheet=document.createElement('canvas')
  sheet.width=1600;sheet.height=1000
  const ctx=sheet.getContext('2d')
  ctx.fillStyle='#fff5d8'
  ctx.fillRect(0,0,1600,1000)
  ctx.strokeStyle='#bc8c46'
  ctx.lineWidth=2
  ctx.strokeRect(24,24,1552,952)
  ctx.fillStyle='#b69058'
  ctx.fillRect(1040,86,2,828)
  ctx.fillRect(84,232,866,2)
  ctx.fillStyle='#924129'
  ctx.font='600 32px Barlow, "Noto Sans Thai", sans-serif'
  ctx.fillText(th?'บันทึกการเดินทาง   /   ประเทศไทย':'FIELD NOTES    /    THAILAND',84,107)
  ctx.fillStyle='#1b413c'
  ctx.font='68px "DM Serif Text", "Noto Sans Thai", serif'
  ctx.fillText(route.title[locale],82,193,876)
  ctx.font='45px "DM Serif Text", "Noto Sans Thai", serif'
  const lines=wrapMessage(ctx,notes[route.id][locale],language,874)
  const rise=Math.min(78,494/lines.length)
  for(const [i,line] of lines.entries())ctx.fillText(line,84,321+i*rise,880)
  ctx.save()
  ctx.translate(1370,200);ctx.rotate(.079)
  ctx.fillStyle='#e2cda7';ctx.fillRect(-149,-129,298,258)
  ctx.lineWidth=6;ctx.setLineDash([9,7]);ctx.strokeStyle='#9b6936'
  ctx.strokeRect(-140,-120,280,240)
  const rh=art.naturalHeight/4
  ctx.drawImage(art,art.naturalWidth/2-rh*.62,rh*row+3,rh*1.24,rh-6,-126,-106,252,212)
  ctx.restore()
  imprint(ctx,route.stops.at(-1),1200,289,2.84,-.19,'#903e2b')
  if(seen){
    // Postmark the first province where the cat was found on this journey.
    ctx.save()
    ctx.translate(900,148)
    ctx.rotate(-.15)
    ctx.fillStyle='#e7b351'
    ctx.beginPath();ctx.arc(0,0,67,0,2*Math.PI);ctx.fill()
    ctx.translate(-3,44);ctx.scale(2.78,2.78)
    drawMali(ctx)
    ctx.restore()
  }
  const gap=852/route.stops.length
  for(const [i,{province:p}] of route.groups.entries()){
    imprint(ctx,p.id,93+(i+.5)*gap,868,1.93,i%2?.17:-.12,'#95472e')
    const y=491+i*94
    ctx.fillStyle='#1d473c';ctx.font='600 37px Barlow, "Noto Sans Thai", sans-serif'
    ctx.fillText(th?p.thai:p.name,1124,y,374)
    if(seen?.province.id===p.id){
      ctx.save()
      ctx.translate(1084,y-14);ctx.scale(1.8,1.8);ctx.translate(-12,-12)
      ctx.fillStyle='#994227'
      ctx.fill(new Path2D('M12 11C8 11 1 19 6 21Q12 19 18 21C23 19 16 11 12 11'))
      for(const [x,b] of [[4,10],[9,5],[15,5],[20,10]]){
        ctx.beginPath();ctx.ellipse(x,b,2.1,3,0,0,Math.PI*2);ctx.fill()
      }
      ctx.restore()
    }
    ctx.fillStyle='#c4a572';ctx.fillRect(1124,y+23,375,2)
  }
  ctx.fillStyle='#89502d'
  ctx.font='600 27px Barlow, "Noto Sans Thai",sans-serif'
  ctx.fillText(th?'ไทยซิฟ    /    โปสการ์ด':'THAICIV    /    POSTCARD',1124,917)
  return sheet
}
export async function savePostcard(route,language,back=false,seen) {
  if(back)return download(await noteCard(route,language,seen),route.id+'-note',language)
  const th=language==='th'
  const ctx=await stationery(route.id,route.title[Number(th)],th,1600,1000)
  const gap=1440/route.stops.length
  route.groups.forEach(({province},i)=>{
    const x=80+(i+.5)*gap
    imprint(ctx,province.id,x,766,3,(i%2?1:-1)*.072,'#9a4832')
    ctx.font='600 36px Barlow, "Noto Sans Thai", sans-serif'
    ctx.textAlign='center';ctx.fillStyle='#173f39'
    ctx.fillText(th?province.thai:province.name,x,932,gap-20)
  })
  return download(ctx.canvas,route.id,language)
}
export async function saveAtlas(book,language){
  const totals=book.totals()
  if(totals.stamps!==book.byProvince.size)return
  const th=language==='th'
  const title=th?'ท่องทั่วไทย 77 จังหวัด':'Across all 77 provinces'
  const ctx=await stationery('thailand',title,th,2100,3420)
  const ink={North:'#79496c',Northeast:'#953e39',East:'#a15a24',Central:'#245950',South:'#265175',West:'#6b6731'}
  const groups=[...book.byProvince.values()].sort((a,b)=>Number(a.province.id)-Number(b.province.id))
  ctx.textAlign='center'
  for(const [i,group] of groups.entries()){
    const {province:p}=group
    const x=210+(i%7)*280,y=940+Math.floor(i/7)*223
    imprint(ctx,p.id,x,y,2.03,Math.sin(i*2.7)*.128,ink[p.region])
    if(group.games.some(g=>book.won(g.id))){
      ctx.save()
      ctx.translate(x+62,y+49)
      ctx.fillStyle='#ffd46e';ctx.strokeStyle='#985329';ctx.lineWidth=2.4
      ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.fill();ctx.stroke()
      ctx.fillStyle='#985329'
      ctx.fill(new Path2D('M0 -14 L4 -5 L14 -4 L7 3 L9 13 L0 8 L-9 13 L-7 3 L-14 -4 L-4 -5Z'))
      ctx.restore()
    }
    ctx.font='600 26px Barlow, "Noto Sans Thai", sans-serif'
    ctx.fillStyle='#173f39'
    ctx.fillText(th?p.thai:p.name,x,y+114,269)
  }
  ctx.fillStyle='#173f39'
  ctx.fillRect(48,3307,2004,66)
  ctx.fillStyle='#ffda8b'
  ctx.font='600 29px Barlow, "Noto Sans Thai", sans-serif'
  ctx.fillText(th?'6 ภาค     ·     23 เส้นทาง     ·     '+totals.games+' เกม     ·     '+totals.gold+' เหรียญทอง':
    '6 regions     ·     23 journeys     ·     '+totals.games+' games     ·     '+totals.gold+' gold medals',1050,3350)
  return download(ctx.canvas,'77-provinces',language)
}
async function download(canvas,id,language){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('Unable to encode postcard')
  saveFile(blob,'ThaiCiv-'+id+'-'+language+'.png')
}
export function saveFile(blob,filename){
  const link=document.createElement('a')
  link.download=filename
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

// A player's own festival, photographed from the scene with the chosen
// angle and lighting. The original model stays in the player's journal.
export async function saveFestival(image,place,game,thai,gold){
  const sheet=document.createElement('canvas')
  sheet.width=1680
  sheet.height=1240
  const ctx=sheet.getContext('2d')
  ctx.fillStyle='#fff1cf'
  ctx.fillRect(0,0,sheet.width,sheet.height)
  ctx.fillStyle='#193e37'
  ctx.fillRect(35,35,1610,1010)
  ctx.drawImage(image,40,40,1600,1000)
  ctx.fillStyle='#23483e'
  ctx.textAlign='left'
  ctx.font=thai?'600 62px "Noto Sans Thai",sans-serif':'64px "DM Serif Text",serif'
  ctx.fillText(thai?place.provinceNameTh:place.provinceName,54,1136,1150)
  ctx.fillStyle='#80512f'
  ctx.font='500 34px Barlow,"Noto Sans Thai",sans-serif'
  ctx.fillText(game.title[thai?'th':'en'],55,1195,1100)
  ctx.textAlign='right'
  ctx.fillStyle='#285349'
  ctx.font='600 34px Barlow,"Noto Sans Thai",sans-serif'
  ctx.fillText(thai?'ประเทศไทย':'THAILAND',1418,1126)
  ctx.strokeStyle='#be9856'
  ctx.lineWidth=3
  ctx.beginPath();ctx.moveTo(1208,1143);ctx.lineTo(1418,1143);ctx.stroke()
  ctx.font='500 25px Barlow,"Noto Sans Thai",sans-serif'
  ctx.fillText(thai?'บันทึกการเดินทาง':'THAICIV',1418,1185)
  imprint(ctx,place.provinceId,1542,1142,2.16,-.12,gold?'#ad6918':'#a4412f')
  if(gold){
    ctx.save()
    ctx.translate(1604,1184)
    ctx.fillStyle='#f5c262'
    ctx.beginPath();ctx.arc(0,0,25,0,2*Math.PI);ctx.fill()
    ctx.strokeStyle=ctx.fillStyle='#814420'
    ctx.stroke()
    ctx.fill(new Path2D('M0 -18 5 -6 18 -6 8 3 11 16 0 9 -11 16 -8 3 -18 -6 -5 -6Z'))
    ctx.restore()
  }
  return download(sheet,'festival-'+place.id,thai?'th':'en')
}
