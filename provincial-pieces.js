// Local details shown in the scene and used as field activity targets.
const names = {
  arch:'Archway|ซุ้มโค้ง', awning:'Market awning|กันสาดตลาด', balcony:'Balcony|ระเบียง',
  bamboo:'Bamboo|ไม้ไผ่', basket:'Woven basket|ตะกร้าสาน', baskets:'Basket display|ตะกร้าสาน',
  beds:'Flower beds|แปลงดอกไม้', bird:'Bird figure|หุ่นนก', boat:'Boat|เรือ',
  bowl:'Bowl|ขันหรือบาตร', 'brick-arch':'Brick arch|ซุ้มอิฐ', 'brick-tower':'Brick tower|ปรางค์อิฐ',
  brocade:'Patterned Phrae Wa silk|ผ้าไหมแพรวาลายขิด', 'bridge-arch':'Bridge span|ช่วงสะพาน', bronze:'Bronze monument|อนุสาวรีย์สำริด',
  buffalo:'Water buffalo|ควาย', cable:'Suspension cables|สายเคเบิล', candle:'Candle|เทียน',
  'candle-tower':'Carved candle|ต้นเทียนแกะสลัก', causeway:'Causeway|ทางดำเนิน',
  'city-wall':'City wall|กำแพงเมือง', clock:'Clock tower|หอนาฬิกา', cloth:'Cloth|ผืนผ้า',
  coconut:'Coconut shell|กะลามะพร้าว', cross:'Cross|ไม้กางเขน', dome:'Dome|โดม', 'dove-cage':'Dove cage|กรงนกเขา',
  dragon:'Dragon figure|หุ่นมังกร', drum:'Drum|กลอง', dye:'Indigo dye vat|หม้อย้อมคราม',
  eagle:'Eagle sculpture|รูปปั้นนกอินทรี', eggs:'Eggs|ไข่', elephant:'Elephant|ช้าง',
  filigree:'Carved wood trim|ไม้ฉลุลาย', fireworks:'Fireworks display|การแสดงดอกไม้ไฟ',
  fish:'Fish|ปลา', flag:'Procession banner|ธงขบวน', flowers:'Flowers|ดอกไม้',
  frame:'Float frame|โครงขบวนแห่', fruit:'Fruit|ผลไม้', gable:'Gabled roof|หลังคาหน้าจั่ว',
  gallery:'Gallery|ระเบียงคด', gate:'Gate|ประตู', 'gold-chedi':'Gold chedi|เจดีย์ทอง',
  hat:'Palm-leaf hat|งอบ', headrest:'Headrest|หมอนรองพระเศียร', hide:'Stretched hide|หนังขึง',
  hill:'Limestone hill|เขาหินปูน', incense:'Incense|ธูป', kolae:'Painted kolae boat|เรือกอและ',
  krathong:'Krathong|กระทง', lantern:'Lantern|โคมไฟ', leaf:'Leaf wrapping|ใบไม้ห่อ',
  loom:'Loom|กี่ทอผ้า', lotus:'Lotus|ดอกบัว', 'lotus-chedi':'Lotus-bud chedi|เจดีย์ทรงพุ่มข้าวบิณฑ์',
  macaque:'Macaque figure|หุ่นลิง', mask:'Painted mask|หน้ากาก', mat:'Woven mat|เสื่อสาน',
  mortar:'Stone mortar|ครกหิน', mosaic:'Porcelain mosaic|กระเบื้องเคลือบประดับ', mural:'Mural panel|ภาพจิตรกรรม',
  naga:'Naga figure|รูปพญานาค', 'ochre-chedi':'Ochre chedi|เจดีย์สีส้ม', offering:'Offering tray|พานเครื่องบูชา',
  paddle:'Paddle|ไม้พาย', paint:'Paint colours|สีสำหรับวาด', 'paired-pools':'Twin pools|สระคู่',
  palm:'Palm leaves|ใบตาล', parade:'Parade float|รถแห่', parasol:'Parasol|ร่ม',
  pavilion:'Pavilion|ศาลา', pier:'Landing|ท่าน้ำ', pillar:'City pillar pavilion|ศาลหลักเมือง',
  plinth:'Pedestal|ฐานอนุสาวรีย์', pole:'Hanging pole|เสาแขวน', pond:'Water feature|สระน้ำ',
  pots:'Earthenware pots|เครื่องปั้นดินเผา', puppet:'Shadow puppet|ตัวหนัง', rail:'Rail or railing|รางหรือราว',
  reclining:'Reclining Buddha|พระนอน', ribs:'Vertical ribs|แนวครีบตั้ง', rice:'Rice|ข้าว', rocket:'Festival rocket|บั้งไฟ',
  'rooster-bowl':'Rooster bowl|ชามตราไก่', ruin:'Ruined masonry|ซากกำแพง',
  'salak-tower':'Gift tree|ต้นสลากย้อม', sandstone:'Sandstone carving|หินทรายแกะสลัก',
  screen:'Shadow screen|จอหนัง', shelter:'Open shelter|เพิงพัก', shutters:'Timber shutters|บานเกล็ดไม้',
  sign:'Shop sign|ป้ายร้าน', spire:'Spire|ยอดปรางค์', stage:'Performance platform|เวที',
  stairs:'Stairway|บันได', stall:'Market stall|แผงตลาด', star:'Illuminated star|ดาวประดับไฟ',
  steps:'Stone steps|ขั้นบันไดหิน', 'stilt-house':'Stilt house|บ้านยกพื้น', 'stone-marker':'Stone marker|หลักหิน',
  straw:'Rice straw|ฟางข้าว', 'sun-gate':'Sanctuary doorway|ประตูปราสาท', sunrise:'Rising sun|ดวงอาทิตย์ขึ้น',
  swan:'Swan emblem|ตัวหงส์', table:'Buffet table|โต๊ะเลี้ยง', terrace:'Terrace|ลานริมน้ำ',
  tier:'Roof tiers|ชั้นหลังคา', timber:'Carved timber|ไม้แกะสลัก', track:'Race track|ลู่วิ่ง',
  trees:'Trees|ต้นไม้', tribute:'Memorial display|เครื่องรำลึก', 'twin-towers':'Twin towers|หอคู่',
  wax:'Wax blocks|ก้อนขี้ผึ้ง', 'white-chedi':'White chedi|เจดีย์สีขาว', yarn:'Thread skeins|เส้นด้าย',
}

const lift = new Set(['flag','lantern','pole','spire','palm','clock','star','dragon','sun-gate','twin-towers'])
const reused = {
  basket:'basket', baskets:'basket', bird:'bird', boat:'raceboat', buffalo:'buffalo', candle:'candle',
  'candle-tower':'candle-tower', cloth:'cloth', 'dove-cage':'dove-cage', drum:'drum', elephant:'elephant-fair',
  flag:'flag', kolae:'kolae', krathong:'krathong', lantern:'lantern', loom:'loom', lotus:'lotus',
  mask:'mask', naga:'naga', offering:'offering', parade:'parade', pier:'deck', pond:'pond', puppet:'puppet',
  rocket:'rocket', 'salak-tower':'salak-tower', screen:'screen', stage:'stage', stall:'market', star:'star',
  'sun-gate':'sun-gate', sunrise:'sunrise', track:'track', pots:'jars',
}

export const pieceName = (key, thai=false) => names[key].split('|')[thai?1:0]

export function provincialPieces(place) {
  const pieces = place.direction?.pieces ?? []
  const layout = place.provincialKind === 'event'
    ? [[-2.5,1.24],[.18,-1.78],[2.63,1.24]]
    : [[-3.8,1.85],[.25,3.26],[3.8,1.75]]
  const permutation = (Number(place.provinceId) + (place.provincialKind === 'event' ? 1 : 0)) % 3
  return pieces.map((key,index) => {
    const [x,z] = layout[(index + permutation) % layout.length]
    const size = (index === 2 && place.provincialKind === 'event') ? 1.19 : 1.05
    return {key,kind:reused[key] || 'detail:'+key,x,z,size,height:lift.has(key)?2.1:1.12}
  })
}
