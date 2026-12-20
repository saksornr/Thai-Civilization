// All goals are evaluated only after the workshop reports a normal finish.
// A failed attempt can never gate the next step, stamp, or journey.
const goal=(en,th,test,extra)=>({text:[en,th],test,...extra})
const perfect=(en,th)=>goal(en,th,s=>!s.missed)
const sequence=(en,th,order)=>goal(en,th,s=>s.order===order,{order})
const seal=(en,th)=>goal(en,th,s=>Boolean(s.seal?.every(n=>n===0)),{seal:true})
const pattern=(s,property)=>s[property]?.join('')
const turns={unit:'turns',score:s=>s.rotations}
const precision={unit:'error',score:s=>s.error}
const noSpill={unit:'gap',score:s=>s.gap}
export const rivalTime=4100
// Near a tie, two decimals could make a second-place run look like a win.
export function raceClock(ms){
  const time=(ms/1000).toFixed(2)
  if(ms===rivalTime||time!==(rivalTime/1000).toFixed(2))return time
  return ((ms>rivalTime?Math.ceil(ms):Math.floor(ms))/1000).toFixed(3)
}
export const threadColors=['#cf4454','#efbe5a','#51a6b0']
export const palettes={
  weave:threadColors,
  paint:['#c6464a','#edb74e','#458ca5','#5d9e71'],
  decorate:['#e45c6e','#edb952','#5dbba1','#6798de'],
  'kolae-paint':['#ed6871','#f3c25b','#63d4b5','#7ab7f5'],
}
export const designLengths={weave:4,paint:3,decorate:5,'kolae-paint':3}
export function craftDesign(state){
  const kind=state?.kind
  const values=kind==='paint'?state.painted?.map(part=>part.colour):
    kind==='weave'?state.threads:kind==='decorate'?state.papers:
    kind==='kolae-paint'?state.painted:null
  if(!values?.some(Number.isInteger))return
  // Keep an empty space for each unpainted panel, including the first.
  return Array.from({length:designLengths[kind]},(_,i)=>values[i]??null)
}
function designGoal(en,th,target){
  return goal(en,th,s=>craftDesign(s)?.every((color,i)=>color===Number(target[i])),{target})
}
export const threadNames=[['Red','แดง'],['Gold','ทอง'],['Teal','เขียวอมฟ้า']]
export function workshopPalette(kind){
  const names=kind==='paint'?[threadNames[0],['Yellow','เหลือง'],['Blue','น้ำเงิน'],['Green','เขียว']]:
    [...threadNames,['Blue','น้ำเงิน']]
  return palettes[kind].map((color,i)=>({color,name:names[i]}))
}
export const weavingPatterns={'26':'1201','38':'2102','40':'0101','46':'1021'}
export const tempo={'15':720,'52':560,'55':860,'65':810,'66':680,'37':750,'49':620,'86':650}
export const raceTime=s=>s.finishedAt-s.start

const rules={
  light:goal('Hold the flame in the gold band at 82–91.','ค้างเปลวไฟไว้ในแถบสีทองที่ 82–91',s=>s.position>=82&&s.position<=91),
  float:goal('Release in the narrow gold current at 62–65.','ปล่อยในกระแสน้ำสีทองที่ 62–65',s=>s.releaseFrom>=62&&s.releaseFrom<=65),
  weave:null,drum:null,paddle:null,
  puppet:goal('Reach the gold star on the far right before returning.','เลื่อนไปให้ถึงดาวทองขวาสุดก่อนย้อนกลับ',s=>s.farRight===true),
  paint:designGoal('Festival colors · Red hat, blue eyes, yellow mouth.','สีงานเทศกาล · หมวกแดง รอบตาสีน้ำเงิน ปากเหลือง','021'),
  carve:seal('Align the lotus candle seal before the last cut.','ต่อภาพตราเทียนลายบัวให้ตรงก่อนแกะเส้นสุดท้าย'),
  shape:goal('Set the foot to 34, belly to 67 and rim to 30. One unit either way is fine.','ตั้งฐาน 34 ท้องหม้อ 67 ปากหม้อ 30 คลาดได้จุดละ 1',s=>s.error<=1,precision),
  lace:seal('Align the palm hat seal before finishing the brim.','ต่อภาพตรงอบใบจากให้ตรงก่อนเก็บขอบ'),
  dye:goal('Take both dips all the way down to 100.','จุ่มให้ลึกถึง 100 ทั้งสองครั้ง',s=>s.fullDips===2),
  straw:perfect('Tie each bundle to its matching part on the first try.','มัดฟางให้ตรงกับส่วนของตัวนกทุกครั้ง'),
  toss:perfect('Land both flowers on your first two throws with tracking off.','โยนบัวสองครั้งแรกให้ลงทั้งคู่โดยไม่ใช้ตัวช่วยเล็ง'),
  fireboat:sequence('Set all seven lamps from bow to stern, right to left.','วางประทีปทั้งเจ็ดจากหัวไปท้ายเรือ เริ่มทางขวา','6543210'),
  decorate:designGoal('Gold on top, red on both upper points and teal below.','แฉกบนสีทอง แฉกคู่บนสีแดง แฉกคู่ล่างสีเขียวอมฟ้า','10220'),
  'buffalo-race':goal('Gold pennant in 4.10 s or less.','รับธงทองเมื่อทำเวลาไม่เกิน 4.10 วิ',s=>raceTime(s)<=rivalTime),
  'salak-tree':goal('Hang paper on middle right, upper, then middle left. Add both packets last.',
    'แขวนกระดาษที่กิ่งกลางขวา กิ่งบน แล้วกิ่งกลางซ้าย ตามด้วยห่อของทั้งสอง',s=>s.order?.startsWith('201'),{order:'201'}),
  'kolae-paint':designGoal('Brush the three motifs in teal, gold, then red.','ระบายลายตามลำดับ เขียวอมฟ้า ทอง แล้วแดง','210'),
  'festival-launch':goal('Set each launch angle inside its gold arc.','ปรับมุมบั้งไฟทั้งสองให้อยู่ในส่วนโค้งสีทอง',s=>s.error<=3,precision),
  'fruit-buffet':goal('Back row · watermelon, orange. Front row · bananas, grapes.','หลังซ้ายแตงโม หลังขวาส้ม หน้าซ้ายกล้วย หน้าขวาองุ่น',s=>pattern(s,'spots')==='1302'),
  'rooster-bowl':sequence('Start the rooster, tail, peony and leaves in that order.','เริ่มแต้มตัวไก่ หางไก่ ดอกโบตั๋น แล้วจึงใบกล้วย','1203'),
  'arun-mosaic':goal('Fit all four pieces with just six quarter turns.','ใส่กระเบื้องครบโดยหมุนเพียง 6 ครั้ง',s=>s.rotations===6,turns),
  'centipede-flag':sequence('Attach the crosspieces from bottom to top.','ใส่ซี่ไม้ไผ่จากล่างขึ้นบน','210'),
  'flower-alms':sequence('Gather purple, white, candle, then incense.','หยิบดอกม่วง ดอกขาว เทียน แล้วธูป','1032'),
  'egg-tray':sequence('Make each layer from right to left, starting at the bottom.','วางไข่จากขวาไปซ้ายทีละชั้น เริ่มชั้นล่าง','210435'),
  'rice-parcel':seal('Align the parcel seal before you wrap the offering.','ต่อภาพตราห่อข้าวให้ตรงก่อนห่อเสร็จ'),
  'fish-stall':perfect('Send every fish to the right tray on the first try.','เลือกถาดถูกตั้งแต่ครั้งแรกทุกตัว'),
  'brick-prang':perfect('Set all four sections in place without a wrong fit.','ก่อทั้งสี่ส่วนให้ถูกชั้นโดยไม่วางผิด'),
  'shop-shutters':goal('Alternate sides. Keep the openings within 35 points of each other.','เลื่อนสลับซ้ายขวา ให้บานไม้เปิดต่างกันไม่เกิน 35 จุด',s=>s.gap<=35,noSpill),
  'phuan-sweets':seal('Align the sweet basket seal before packing.','ต่อภาพตราตะกร้าขนมให้ตรงก่อนจัดขนม'),
  'songkran-pour':perfect('Aim at 96 or higher, then pour in one unbroken stream.','เล็งที่ 96 ขึ้นไป แล้วรินน้ำให้ต่อเนื่องในครั้งเดียว'),
  'stone-mortar':sequence('Chip the two lower corners, left then right, before the upper pair.','สกัดมุมล่างซ้าย ล่างขวา แล้วบนซ้าย บนขวา','2301'),
  'nine-star-offerings':perfect('Seat every candle in its numbered spot first time.','วางเทียนให้ตรงหมายเลขตั้งแต่ครั้งแรกทุกเล่ม'),
  'river-pilot':perfect('Steer by dragging or arrow keys. Stay in the channel without auto-paddling.','ลากเรือหรือใช้ปุ่มลูกศร อยู่ในร่องน้ำและไม่ใช้ปุ่มพายอัตโนมัติ'),
  'bamboo-sleeve':perfect('Weave every crossing without a missed over or under.','ข้ามและสอดให้ถูกทุกจุดตลอดทั้งชิ้น'),
  'sun-view':goal('Center the sun within 4 of the target at 28, −22.','เล็งให้ห่างจากจุด 28, −22 ไม่เกิน 4',s=>s.error<=4,precision),
  'phawet-scroll':perfect('Frame the story in order, with no misplaced scenes.','จัดภาพเข้ากรอบตามเรื่องให้ถูกทุกฉาก'),
  'bridge-model':perfect('Fit each span into its gap in one try.','วางช่วงสะพานให้ถูกช่องในครั้งเดียวทุกชิ้น'),
  'sky-photos':perfect('Take all photos without missing a burst.','ถ่ายติดพลุทุกครั้งที่กดชัตเตอร์'),
  'chedi-cloth':goal('Move in pairs. Keep the holders within 10 points of each other.','เลื่อนปลายผ้าคู่กัน ให้ต่างกันไม่เกิน 10 จุด',s=>s.gap<=10,noSpill),
  'dove-calls':perfect('Match all three dove calls with no wrong guesses.','เลือกเสียงนกเขาถูกทั้งสามรอบในครั้งแรก'),
  'parasol-walk':goal('Keep the parasol within 8 of center at each bend.','เลื่อนร่มให้ห่างจากกึ่งกลางไม่เกิน 8 ทุกโค้ง',s=>s.error<=8,precision),
  'rice-alms':perfect('Offer every parcel to the correct bowl on your first try.','ใส่ข้าวต้มให้ถูกบาตรตั้งแต่ครั้งแรกทุกห่อ'),
  'bay-panorama':goal('Complete the view in two flips and three placements.','ต่อภาพให้เสร็จโดยพลิก 2 ครั้งและวาง 3 ครั้ง',s=>s.flips===2&&s.placements===3,{unit:'moves',score:s=>s.flips+s.placements}),
  'lanta-stilts':goal('Set the piles to 53, 70 and 85, within one unit.','ตั้งเสาทั้งสามที่ 53, 70 และ 85 คลาดได้ต้นละ 1',s=>s.error<=1,precision),
  'phuket-arcade':goal('Connect the full arcade in 13 turns or fewer.','ต่อทางเดินให้ครบด้วยการหมุนไม่เกิน 13 ครั้ง',s=>s.rotations<=13,turns),
  'balanced-boat':goal('Put the single flag far left and the double stand just right of center.','ปักธงเดี่ยวซ้ายสุด วางแท่นธงคู่ถัดจากตรงกลางไปทางขวา',s=>pattern(s,'decks')==='203'),
  'vegetarian-orders':perfect('Serve every tray correctly without removing a portion.','จัดถาดถูกทุกใบโดยไม่ตักคืน'),
  'halal-packs':perfect('Fill each smallest fitting box correctly without removing a portion.','จัดขนมลงกล่องเล็กที่สุดที่พอดีโดยไม่หยิบออกและส่งไม่ผิด'),
  'ko-tao':goal('Add shiitake, taro, then peanuts before stirring.','ใส่เห็ดหอม เผือก แล้วถั่วลิสงก่อนคน',s=>pattern(s,'mixedItems')==='102'),
  'krue-se-arch':goal('Fit both bases left to right, then both upper bricks left to right.','วางฐานซ้าย ขวา แล้วอิฐบนซ้าย ขวา ก่อนปิดยอด',s=>pattern(s,'archBricks')==='04132'),
  'ya-mo-dance':perfect('Follow all eight fan gestures without a wrong move.','รำพัดให้ถูกทั้งแปดท่าโดยไม่พลาด'),
  'elephant-rubbing':goal('Reveal the center first, then all four corners before the edges.','เริ่มถูตรงกลาง ตามด้วยมุมทั้งสี่ แล้วจึงถูขอบ',s=>s.rubbing[0]===4&&s.rubbing.slice(1,5).every(i=>i%2===0)),
  'lamduan-model':goal('Place all three inner petals before the outer ones.','วางกลีบวงในทั้งสามก่อนกลีบวงนอก',s=>s.bloom.slice(0,3).every(i=>i>=3)),
  'lae-garland':perfect('Match all eight flowers on your first try.','ร้อยดอกไม้ทั้งแปดให้ตรงลายในครั้งเดียว'),
  'songkran-petals':goal('Float gold blossom, jasmine, then rose.','ลอยดอกสีทอง มะลิ แล้วกุหลาบ',s=>pattern(s,'floatingPetals')==='201'),
  'fair-spotlight':goal('Keep aim and width within 4 of each guide.','ปรับตำแหน่งและความกว้างให้คลาดไม่เกิน 4 ทุกฉาก',s=>s.error<=4,precision),
  'mekong-survey':perfect('Count the lights correctly on your first try in every stretch.','นับแสงไฟให้ถูกตั้งแต่ครั้งแรกทุกช่วงน้ำ'),
  'na-dun-flame':goal('Keep the shield within 6° of the breeze at every step.','บังลมให้คลาดจากทิศลมไม่เกิน 6° ทุกก้าว',s=>s.error<=6,precision),
  'memorial-labels':perfect('Match every label without a wrong placement.','ติดป้ายให้ถูกทุกชิ้นโดยไม่ลองผิด'),
  'fair-rhythm':perfect('Echo every phrase without a wrong beat.','เล่นตามให้ถูกทุกชุดโดยไม่ตีผิดจังหวะ'),
  'pasak-route':perfect('Reach the river without a wrong turn.','ไปให้ถึงแม่น้ำโดยไม่เลี้ยวผิดทาง'),
  'teak-joinery':goal('Slide all three joints fully home to zero.','เลื่อนรอยต่อทั้งสามให้ชิดสุดที่ 0',s=>s.error===0,precision),
}

export function masteryGoal(step,provinceId){
  const kind=step.craft||step.key
  if(kind==='weave'){
    const target=weavingPatterns[provinceId]
    const words=lang=>[...target].map(i=>threadNames[i][lang]).join(' · ')
    return designGoal('Thread order · '+words(0),'สีด้ายตามลำดับ · '+words(1),target)
  }
  if(kind==='paddle'||kind==='drum'){
    const seconds=(tempo[provinceId]/1000).toFixed(2)
    return goal('After the first beat, tap in the gold band every '+seconds+' s.',
      'หลังจังหวะแรก แตะในแถบสีทองทุก '+seconds+' วินาที',s=>s.error<=120,{unit:'ms',score:s=>s.error})
  }
  return rules[kind]
}

export function gradeStep(step,provinceId,state){
  const goal=masteryGoal(step,provinceId)
  const score={won:Boolean(goal.test(state))}
  if(goal.score)score.measure={unit:goal.unit,value:goal.score(state)}
  if(step.craft==='buffalo-race')score.ms=raceTime(state)
  if(palettes[step.craft])score.colors=craftDesign({...state,kind:step.craft})
  return score
}

export function formatMeasure({unit,value},t) {
  const suffix={
    turns:t('turns','ครั้งที่หมุน'),moves:t('moves','ครั้ง'),error:t('off target','คลาดจากเป้า'),
    gap:t('max gap','ช่องห่างสูงสุด'),ms:t('ms off beat','มิลลิวินาทีจากจังหวะ')
  }
  return value+' '+suffix[unit]
}
