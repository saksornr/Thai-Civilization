const tat = 'https://www.tourismthailand.org/'
const directory = 'https://www.thailandtourismdirectory.go.th/en/attraction/'
const enTh = value => value.split('|')

function stop(place, role, clue, question, answer, distractor, other) {
  return { id:typeof place === 'string' ? place : place.id, place:typeof place === 'string' ? null : place,
    role:enTh(role), clue:enTh(clue), question:enTh(question),
    answers:[answer, distractor, other].map(enTh) }
}

function landmark(id, names, provinceId, coordinates, source) {
  const [name, nameTh] = enTh(names)
  return { id, name, nameTh, provinceId, coordinates, url:source, model:false, interests:['culture'] }
}

function route(id, names, campNames, start, budget, color, stops) {
  return { id, version:1, names:enTh(names), camp:enTh(campNames), start, budget, color, stops,
    art:'./assets/art/' + (id === 'isan' ? 'northeast' : id) + '.webp' }
}

export const routes = [
  route('north', 'North · Lanna towns and crafts|ภาคเหนือ · เมืองและงานช่างล้านนา',
    'Ban Hong|บ้านโฮ่ง', [98.821,18.318], 6, '#303e41', [
    stop(landmark('doi-suthep', 'Wat Phra That Doi Suthep|วัดพระธาตุดอยสุเทพ', '50', [98.922,18.805], tat+'Attraction/wat-phra-that-doi-suthep'),
      'temple caretaker|ผู้ดูแลวัด', 'The temple overlooks Chiang Mai from a mountainside.|วัดตั้งอยู่บนภูเขา มองลงไปเห็นเมืองเชียงใหม่',
      'Which city can you see below?|มองลงไปเห็นเมืองใด', 'Chiang Mai|เชียงใหม่', 'Lampang|ลำปาง', 'Chiang Rai|เชียงราย'),
    stop(landmark('bo-sang', 'Bo Sang Umbrella Village|หมู่บ้านร่มบ่อสร้าง', '50', [99.079,18.766], 'https://ipthailand.go.th/images/gibook/GI_Book_111.pdf'),
      'umbrella maker|ช่างทำร่ม', 'In Bo Sang, craftspeople paint flowers on handmade umbrellas.|ช่างบ่อสร้างวาดลายดอกไม้ลงบนร่มที่ทำด้วยมือ',
      'What do the artisans paint here?|ช่างที่นี่วาดลายลงบนอะไร', 'Umbrellas|ร่ม', 'Roof tiles|กระเบื้องมุงหลังคา', 'Silver trays|ถาดเงิน'),
    stop(landmark('doi-inthanon', 'Doi Inthanon|ดอยอินทนนท์', '50', [98.486,18.588], tat+'Trip-Planner/Suggestion-Detail/lampang-lamphun-chiang-mai-4-days'),
      'park ranger|เจ้าหน้าที่อุทยาน', 'Doi Inthanon rises higher than any other summit in Thailand.|ดอยอินทนนท์เป็นยอดเขาที่สูงที่สุดในประเทศไทย',
      'What record does this summit hold?|ยอดเขานี้มีสถิติอะไร', 'Highest in Thailand|สูงที่สุดในประเทศไทย', 'Lowest in Thailand|ต่ำที่สุดในประเทศไทย', 'Closest to the sea|อยู่ใกล้ทะเลที่สุด'),
    stop(landmark('lampang-luang', 'Wat Phra That Lampang Luang|วัดพระธาตุลำปางหลวง', '52', [99.389,18.217], tat+'Attraction/wat-phrathat-lampang-luang'),
      'temple custodian|ผู้ดูแลวัด', 'The temple is in Ko Kha district, in Lampang province.|วัดตั้งอยู่ในอำเภอเกาะคา จังหวัดลำปาง',
      'Which province are we in?|ตอนนี้เราอยู่จังหวัดใด', 'Lampang|ลำปาง', 'Nan|น่าน', 'Phayao|พะเยา'),
    stop(landmark('chiang-dao-cave', 'Chiang Dao Cave|ถ้ำเชียงดาว', '50', [98.965,19.400], tat+'Attraction/tham-chiang-dao'),
      'cave guide|มัคคุเทศก์ถ้ำ', 'Visitors enter the cave at the foot of Doi Chiang Dao.|นักท่องเที่ยวเข้าถ้ำที่เชิงดอยเชียงดาว',
      'Which mountain rises above the cave?|ถ้ำนี้อยู่เชิงดอยอะไร', 'Doi Chiang Dao|ดอยเชียงดาว', 'Doi Suthep|ดอยสุเทพ', 'Doi Inthanon|ดอยอินทนนท์'),
    stop(landmark('mae-kampong', 'Mae Kampong|แม่กำปอง', '50', [99.353,18.865], tat+'Articles/chiang-mai-s-lovely-mountains'),
      'villager|ชาวบ้าน', 'Mae Kampong grew in the hills where residents make miang from tea leaves.|แม่กำปองเป็นหมู่บ้านบนเขาที่ชาวบ้านนำใบชามาทำเมี่ยง',
      'What goes into miang here?|เมี่ยงที่นี่ทำจากอะไร', 'Tea leaves|ใบชา', 'Rice flour|แป้งข้าวเจ้า', 'Coconut flesh|เนื้อมะพร้าว'),
  ]),
  route('isan', 'Isan · Elephant trail|ภาคอีสาน · เส้นทางช้าง',
    'Ban Ta Klang|บ้านตากลาง', [103.49675,15.26658], 18, '#63474b', [
    stop('ban-tha-sawang', 'silk weaver|ช่างทอผ้าไหม', 'Look for gold threads in the woven pattern.|ลองมองหาเส้นสีทองในลายผ้า',
      'What do we weave into the silk?|เราทออะไรแทรกลงในผ้าไหม', 'Gold thread|เส้นไหมทอง', 'Sea shells|เปลือกหอย', 'Bamboo strips|ตอกไม้ไผ่'),
    stop('phanom-rung', 'site guide|มัคคุเทศก์', 'The sanctuary stands high on a hill formed by a volcano.|ปราสาทอยู่บนยอดเขาที่เกิดจากภูเขาไฟ',
      'What kind of hill supports the sanctuary?|ปราสาทสร้างบนเขาที่เกิดจากอะไร', 'A volcano|ภูเขาไฟ', 'A sand dune|เนินทราย', 'A burial mound|เนินฝังศพ'),
    stop('phimai', 'stonework guide|มัคคุเทศก์งานหิน', 'The pale central tower was built from sandstone.|ปรางค์ประธานสีอ่อนสร้างจากหินทราย',
      'What is the central tower made from?|ปรางค์ประธานสร้างจากวัสดุอะไร', 'Sandstone|หินทราย', 'Teak|ไม้สัก', 'Glass|แก้ว'),
    stop('yasothon-bun-bang-fai', 'festival volunteer|อาสาสมัครงานบุญ', 'The parade leads up to the launching of ceremonial rockets.|หลังขบวนแห่จะมีการจุดบั้งไฟตามประเพณี',
      'What is launched at Bun Bang Fai?|ในงานบุญบั้งไฟมีการจุดอะไร', 'Rockets|บั้งไฟ', 'Fishing boats|เรือประมง', 'Clay bowls|ชามดินเผา'),
    stop('phu-wiang-fossils', 'museum educator|เจ้าหน้าที่พิพิธภัณฑ์', 'Researchers uncovered dinosaur bones in the Phu Wiang area.|นักวิจัยพบกระดูกไดโนเสาร์ในพื้นที่ภูเวียง',
      'What did the researchers find?|นักวิจัยค้นพบอะไร', 'Dinosaur bones|กระดูกไดโนเสาร์', 'Gold coins|เหรียญทอง', 'Shipwreck timbers|ไม้จากซากเรือ'),
    stop('wat-thai-phaya-nak', 'riverside storyteller|นักเล่าเรื่องริมโขง', 'Here, a sculpture depicts the serpent guardian from Mekong folklore.|ที่นี่มีรูปปั้นพญานาค ผู้พิทักษ์ตามตำนานลุ่มน้ำโขง',
      'Who guards the river in the story?|ใครเป็นผู้พิทักษ์แม่น้ำในตำนาน', 'Phaya Nak|พญานาค', 'Hanuman|หนุมาน', 'Mae Nang Kwak|นางกวัก'),
  ]),
  route('central', 'Central · River communities|ภาคกลาง · ชุมชนริมน้ำ',
    'Pathum Thani|ปทุมธานี', [100.525,14.02], 8, '#395854', [
    stop('wat-arun', 'river guide|มัคคุเทศก์ริมน้ำ', 'Look across the Chao Phraya for the prang of Wat Arun.|มองข้ามแม่น้ำเจ้าพระยาไปจะเห็นพระปรางค์วัดอรุณ',
      'Which river runs past Wat Arun?|วัดอรุณตั้งอยู่ริมแม่น้ำใด', 'Chao Phraya|เจ้าพระยา', 'Ping|ปิง', 'Mekong|โขง'),
    stop('wat-chaiwatthanaram', 'ruins guide|มัคคุเทศก์โบราณสถาน', 'Brick towers surround the central prang beside the Chao Phraya.|ปรางค์อิฐรายรอบปรางค์ประธานริมแม่น้ำเจ้าพระยา',
      'What rises in the middle of the temple complex?|อะไรตั้งอยู่กลางกลุ่มโบราณสถาน', 'A prang|ปรางค์', 'A lighthouse|ประภาคาร', 'A clock tower|หอนาฬิกา'),
    stop('wat-muang', 'temple volunteer|อาสาสมัครวัด', 'The huge seated Buddha is the landmark you can see from far away.|พระพุทธรูปปางนั่งขนาดใหญ่เป็นจุดสังเกตที่เห็นได้แต่ไกล',
      'What is the figure’s posture?|พระพุทธรูปองค์ใหญ่ประทับในท่าใด', 'Seated|ประทับนั่ง', 'Standing|ประทับยืน', 'Reclining|บรรทม'),
    stop('wat-phra-phutthabat', 'pilgrim|ผู้มาสักการะ', 'Pilgrims come here to pay respect at a sacred footprint.|ผู้แสวงบุญมาสักการะรอยพระพุทธบาท',
      'What do pilgrims come to see?|ผู้แสวงบุญมาสักการะอะไร', 'A sacred footprint|รอยพระพุทธบาท', 'A bell tower|หอระฆัง', 'A royal barge|เรือพระที่นั่ง'),
    stop('phra-pathom-chedi', 'gallery caretaker|ผู้ดูแลระเบียงวัด', 'The orange chedi has the outline of a bell.|พระเจดีย์สีส้มมีรูปทรงคล้ายระฆัง',
      'What shape is the chedi?|พระเจดีย์มีรูปทรงอะไร', 'Bell-shaped|ทรงระฆัง', 'Star-shaped|ทรงดาว', 'Pyramid-shaped|ทรงพีระมิด'),
    stop(landmark('wat-bang-kung', 'Wat Bang Kung|วัดบางกุ้ง', '75', [99.942,13.445], tat+'Attraction/wat-bang-kung'),
      'village guide|มัคคุเทศก์ชุมชน', 'Tree roots wrap around the old chapel.|รากไม้โอบรอบโบสถ์เก่า',
      'What wraps around the chapel?|อะไรโอบรอบโบสถ์', 'Tree roots|รากไม้', 'Iron chains|โซ่เหล็ก', 'Fishing nets|อวนจับปลา'),
  ]),
  route('east', 'East · Coast and estuaries|ภาคตะวันออก · ชายฝั่งและปากแม่น้ำ',
    'Chachoengsao|ฉะเชิงเทรา', [101.07,13.69], 8, '#205d61', [
    stop('chon-buri-buffalo', 'race volunteer|อาสาสมัครสนามแข่ง', 'Watch the riders guide water buffalo down the track.|ลองดูคนขี่ควายควบไปตามลู่แข่ง',
      'Which animals race here?|สัตว์ชนิดใดลงแข่งที่นี่', 'Water buffalo|ควาย', 'Goats|แพะ', 'Horses|ม้า'),
    stop(landmark('nong-nooch', 'Nong Nooch Garden|สวนนงนุช', '20', [100.935,12.766], 'https://www.nongnoochpattaya.com/'),
      'gardener|คนสวน', 'The grounds are laid out as a series of themed gardens.|พื้นที่แบ่งเป็นสวนหลายแบบตามแนวคิดของแต่ละสวน',
      'What will you find here?|ที่นี่มีอะไรให้ชม', 'Themed gardens|สวนตามแนวคิดต่าง ๆ', 'A tin mine|เหมืองดีบุก', 'A fishing port|ท่าเรือประมง'),
    stop(landmark('prasae-mangroves', 'Tung Prong Thong|ทุ่งโปรงทอง', '21', [101.706,12.697], tat+'attraction/thung-prong-thong'),
      'boardwalk guide|มัคคุเทศก์ทางเดินป่าชายเลน', 'The boardwalk crosses mangroves at Pak Nam Prasae.|ทางเดินไม้พาข้ามป่าชายเลนที่ปากน้ำประแส',
      'What kind of forest grows here?|ที่นี่เป็นป่าชนิดใด', 'Mangrove forest|ป่าชายเลน', 'Pine forest|ป่าสน', 'Bamboo forest|ป่าไผ่'),
    stop(landmark('khao-chamao', 'Khao Chamao Waterfall|น้ำตกเขาชะเมา', '21', [101.725,12.963], tat+'Attraction/khao-chamao-khao-wong-national-park'),
      'park ranger|เจ้าหน้าที่อุทยาน', 'The trail climbs beside a waterfall with several tiers.|เส้นทางเดินเลียบธารน้ำตกที่ไหลลงมาหลายชั้น',
      'What natural feature does this trail follow?|ทางเดินเลียบลักษณะธรรมชาติอะไร', 'A waterfall|น้ำตก', 'A beach|ชายหาด', 'A hot spring|น้ำพุร้อน'),
    stop('chanthaboon-waterfront', 'market vendor|แม่ค้าริมน้ำ', 'From the shophouses you can watch boats pass on the Chanthaburi River.|จากตึกแถวจะเห็นเรือแล่นผ่านในแม่น้ำจันทบุรี',
      'Which river flows past the old waterfront?|แม่น้ำใดไหลผ่านชุมชนริมน้ำเก่า', 'Chanthaburi River|แม่น้ำจันทบุรี', 'Ping River|แม่น้ำปิง', 'Mae Klong River|แม่น้ำแม่กลอง'),
    stop(landmark('trat-museum', 'Trat Museum|พิพิธภัณฑสถานเมืองตราด', '23', [102.514,12.242], directory+'101583'),
      'museum educator|เจ้าหน้าที่พิพิธภัณฑ์', 'The museum tells the story of Trat and the communities of this province.|พิพิธภัณฑ์เล่าเรื่องเมืองตราดและชุมชนต่าง ๆ ในจังหวัด',
      'Which town’s history is told here?|พิพิธภัณฑ์เล่าประวัติของเมืองใด', 'Trat|ตราด', 'Rayong|ระยอง', 'Chon Buri|ชลบุรี'),
  ]),
  route('west', 'West · River valleys|ภาคตะวันตก · หุบเขาและสายน้ำ',
    'Ban Pong|บ้านโป่ง', [99.77,13.82], 10, '#4e592f', [
    stop(landmark('river-kwai-bridge', 'Bridge over the River Kwai|สะพานข้ามแม่น้ำแคว', '71', [99.503,14.041], tat+'Destinations/Provinces/Kanchanaburi/222'),
      'railway guide|มัคคุเทศก์รถไฟ', 'The famous bridge carries railway tracks over the river.|สะพานแห่งนี้มีรางรถไฟพาดข้ามแม่น้ำ',
      'What crosses the river on this bridge?|อะไรวิ่งข้ามแม่น้ำบนสะพานนี้', 'A train|รถไฟ', 'A ferry|เรือข้ามฟาก', 'A cable car|กระเช้าไฟฟ้า'),
    stop(landmark('erawan', 'Erawan Waterfall|น้ำตกเอราวัณ', '71', [99.145,14.37], directory+'1329'),
      'park ranger|เจ้าหน้าที่อุทยาน', 'This waterfall descends in seven tiers.|น้ำตกแห่งนี้ไหลลดหลั่นลงมาเจ็ดชั้น',
      'How many tiers are there?|น้ำตกมีกี่ชั้น', 'Seven|เจ็ด', 'Three|สาม', 'Twelve|สิบสอง'),
    stop(landmark('sai-yok-yai', 'Sai Yok Yai Waterfall|น้ำตกไทรโยคใหญ่', '71', [98.85,14.436], tat+'Attraction/sai-yok-national-park'),
      'river guide|มัคคุเทศก์ล่องแม่น้ำ', 'Sai Yok Yai falls straight into the Khwae Noi River.|น้ำตกไทรโยคใหญ่ไหลลงสู่แม่น้ำแควน้อยโดยตรง',
      'Where does the waterfall flow?|น้ำตกไหลลงสู่ที่ใด', 'Khwae Noi River|แม่น้ำแควน้อย', 'Songkhla Lake|ทะเลสาบสงขลา', 'Bang Pakong River|แม่น้ำบางปะกง'),
    stop(landmark('mon-bridge', 'Mon Bridge|สะพานมอญ', '71', [98.455,15.146], tat+'Destinations/Provinces/Kanchanaburi/222'),
      'bridge guide|มัคคุเทศก์ชุมชน', 'The long pedestrian bridge in Sangkhla Buri is built of wood.|สะพานคนเดินทอดยาวที่สังขละบุรีสร้างด้วยไม้',
      'What material is the bridge made of?|สะพานสร้างจากวัสดุอะไร', 'Wood|ไม้', 'Glass|กระจก', 'Marble|หินอ่อน'),
    stop('wat-khanon-nang-yai', 'puppeteer|คนเชิดหนังใหญ่', 'We hold the carved figures in front of a lit screen so the audience can see their shadows.|เราเชิดตัวหนังแกะสลักหน้าจอที่มีแสงส่องให้ผู้ชมเห็นเงา',
      'What does the audience see on the screen?|ผู้ชมเห็นอะไรบนจอ', 'Puppet shadows|เงาตัวหนัง', 'Painted tiles|กระเบื้องเขียนสี', 'Lantern reflections|เงาสะท้อนของโคมไฟ'),
    stop(landmark('kaeng-krachan', 'Kaeng Krachan Reservoir|อ่างเก็บน้ำแก่งกระจาน', '76', [99.63,12.91], 'https://www.egat.co.th/home/en/kaeng-krachan-dm/'),
      'reservoir guide|มัคคุเทศก์เขื่อน', 'Kaeng Krachan Dam holds back the Phetchaburi River.|เขื่อนแก่งกระจานกั้นแม่น้ำเพชรบุรี',
      'Which river feeds this reservoir?|อ่างเก็บน้ำนี้รับน้ำจากแม่น้ำใด', 'Phetchaburi River|แม่น้ำเพชรบุรี', 'Chao Phraya River|แม่น้ำเจ้าพระยา', 'Mekong River|แม่น้ำโขง'),
  ]),
  route('south', 'South · Markets and performance|ภาคใต้ · ตลาดและการแสดง',
    'Chumphon|ชุมพร', [99.179,10.49], 10, '#4d3b61', [
    stop('lang-suan-longboats', 'boat-race volunteer|อาสาสมัครแข่งเรือ', 'At the finish, a crew member reaches from the prow for the flag.|เมื่อถึงเส้นชัย ฝีพายจะขึ้นไปที่หัวเรือเพื่อชิงธง',
      'What does the crew reach for at the finish?|ฝีพายเอื้อมคว้าอะไรที่เส้นชัย', 'A flag|ธง', 'A bell|ระฆัง', 'A paddle|ไม้พาย'),
    stop(landmark('chaiya', 'Wat Phra Borommathat Chaiya|วัดพระบรมธาตุไชยา', '84', [99.194,9.385], tat+'Attraction/wat-phra-borommathat-chaiya-ratchaworawihan'),
      'temple caretaker|ผู้ดูแลวัด', 'The chedi at Chaiya is an example of Srivijaya architecture.|เจดีย์ที่ไชยาเป็นตัวอย่างสถาปัตยกรรมศรีวิชัย',
      'Which architectural tradition is associated with this chedi?|เจดีย์นี้เกี่ยวข้องกับสถาปัตยกรรมแบบใด', 'Srivijaya|ศรีวิชัย', 'Lanna|ล้านนา', 'European Gothic|กอทิกแบบยุโรป'),
    stop(landmark('khanom', 'Khanom coast|ชายฝั่งขนอม', '80', [99.866,9.203], tat+'Attraction/thong-yee-bay'),
      'coastal guide|มัคคุเทศก์ชายฝั่ง', 'Khanom’s beaches face the Gulf of Thailand.|ชายหาดขนอมอยู่ริมอ่าวไทย',
      'Which body of water lies offshore?|ชายหาดนี้หันออกสู่แหล่งน้ำใด', 'Gulf of Thailand|อ่าวไทย', 'Andaman Sea|ทะเลอันดามัน', 'Songkhla Lake|ทะเลสาบสงขลา'),
    stop(landmark('wat-phra-mahathat', 'Wat Phra Mahathat|วัดพระมหาธาตุวรมหาวิหาร', '80', [99.966,8.411], 'https://whc.unesco.org/en/list/1761/'),
      'temple caretaker|ผู้ดูแลวัด', 'The tall white chedi is the centerpiece of this temple complex.|พระบรมธาตุเจดีย์สีขาวสูงเด่นอยู่กลางวัด',
      'What is the main landmark at this temple?|จุดเด่นหลักของวัดคืออะไร', 'A white chedi|เจดีย์สีขาว', 'A wooden bridge|สะพานไม้', 'A brick fort|ป้อมอิฐ'),
    stop('phatthalung-nora', 'Nora performer|นักแสดงโนรา', 'Our costumes have beadwork and a tall crown called a thoet.|เครื่องแต่งกายของเราประดับลูกปัดและสวมเทริดทรงสูง',
      'What do Nora performers wear on their heads?|นักแสดงโนราสวมอะไรบนศีรษะ', 'A thoet crown|เทริด', 'A straw sun hat|หมวกฟาง', 'A silk scarf|ผ้าพันคอไหม'),
    stop(landmark('songkhla-old-town', 'Songkhla Old Town|เมืองเก่าสงขลา', '90', [100.591,7.195], directory+'379'),
      'shopkeeper|เจ้าของร้าน', 'The old town’s narrow streets are lined with historic shophouses.|ถนนแคบ ๆ ในเมืองเก่าเรียงรายด้วยตึกแถวเก่าแก่',
      'Which buildings line these streets?|อาคารแบบใดเรียงรายตามถนนในเมืองเก่า', 'Shophouses|ตึกแถว', 'Mountain huts|กระท่อมบนเขา', 'Stone castles|ปราสาทหิน'),
  ]),
]

export const adventureLandmarks = routes.flatMap(route => route.stops.flatMap(stop => {
  if (!stop.place) return []
  const [reason, reasonTh] = stop.clue
  return [{ ...stop.place, reason, reasonTh, authority:'Visitor reference' }]
}))
