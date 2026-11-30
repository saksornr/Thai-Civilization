import { thaiDirections } from './provincial-directions-th.js'

// The landmark notes draw on the province photographs and the culture guide.
// Event arrangements use documented features as subjects of small model exhibits.
const directions = `
10|Find the porcelain-covered river prang on the west bank of the Chao Phraya.|mosaic,spire,pier|Look for the Thai New Year gathering where water is used to offer blessings.|bowl,flowers,pavilion
11|Find the white chedi with galleries by the mouth of the Chao Phraya.|white-chedi,gallery,pier|Follow the canal to the procession that receives lotus flowers from the banks.|lotus,offering,boat
12|Look for earthenware and timber houses on an island in a bend of the Chao Phraya.|pots,stilt-house,pier|Find the island temple community where Mon families celebrate Songkran.|pots,bowl,flag
13|Look for a temple precinct in Bang Luang close to the Chao Phraya.|gate,pavilion,pier|Find the Songkran procession with a swan and a tall centipede flag.|swan,flag,flowers
14|Look for roofless brick prangs and temple ponds on the old capital’s island.|brick-tower,ruin,pond|Find the fair staged beside the old capital’s ruins after dark.|ruin,lantern,stage
15|Find the broad golden seated Buddha above the open fields of Wiset Chai Chan.|plinth,lotus,gallery|Find the Pa Mok village where drum bodies are carved and hides are stretched.|timber,hide,drum
16|Look for three joined brick prangs in the centre of Lop Buri.|brick-tower,gate,ruin|Find the macaques’ banquet near the ruins in the old city.|fruit,table,macaque
17|Find the long reclining Buddha with a sheltered hall and a raised headrest.|reclining,headrest,pavilion|Look for a fair where river fish, a staple of the province, fill the stalls.|fish,basket,stall
18|Find the lake and the large eagle sculpture at the bird park.|pond,eagle,pavilion|Find the parade where farmers’ straw becomes oversized bird figures.|straw,bird,parade
19|Find the golden pavilion and naga stairway made for a footprint pilgrimage.|stairs,naga,spire|Look for the pilgrimage where flowers are placed into monks’ alms bowls.|flowers,bowl,stairs
20|Find the fishing village where the coastal market is known for carved stone mortars.|pier,mortar,stall|Find the dirt course with water buffalo and riders near the provincial hall.|flag,track,buffalo
21|Look for low shopfronts along the old Yomjinda road by the Rayong River.|shutters,sign,stilt-house|Find the old-town celebration that fills Yomjinda Road with food and games.|stall,basket,stage
22|Find the row of timber shopfronts and shophouses facing the Chanthaburi River.|shutters,awning,pier|Look for offerings at the Chinese Buddhist temple that honours nine celestial bodies.|lantern,incense,offering
23|Find the quiet old temple near Trat town with a low hall and a historic collection.|gable,gallery,pots|Find the Laem Ngop community that makes broad hats from palm leaves.|palm,mat,hat
24|Look for the modern white temple with a tall gold-tipped spire beside the Bang Pakong.|white-chedi,spire,pier|Find the riverside temple where worshippers bring boiled eggs and sponsor dances.|eggs,offering,stage
25|Find an ancient pool and low Dvaravati remains in the Si Mahosot area.|pond,ruin,stone-marker|Find the merit-making tradition in which families prepare rice offerings for the departed.|rice,leaf,offering
26|Find the temple cultural centre that presents Thai Phuan cloth and performances in Pak Phli.|cloth,loom,pavilion|Find the Phuan gathering in Sai Mun where rice sweets are prepared to remember ancestors.|rice,basket,offering
27|Find two adjacent ponds on the west side of Sa Kaeo town.|paired-pools,steps,trees|Find a women’s cooperative in Wang Nam Yen that wraps ceramics in woven bamboo.|pots,bamboo,basket
30|Find the bronze heroine near the city’s white gate and red gables.|bronze,city-wall,gate|Find the city fair honouring Thao Suranari with tributes and local performances.|flowers,bronze,stage
31|Follow the sandstone causeway uphill to the Khmer sanctuary on an extinct volcano.|causeway,naga,sandstone|Find the sanctuary where the rising sun can line up with the doorways.|stairs,sun-gate,sunrise
32|Find the elephant village in Tha Tum district with open yards and raised houses.|stilt-house,elephant,shelter|Find the gathering in Surin city where elephants take part in the festival programme.|fruit,elephant,parade
33|Find a community market celebrating different cultural groups in the Si Sa Ket area.|cloth,stall,baskets|Look for the city celebration named after the fragrant lamduan blossom.|flowers,parade,stage
34|Find the city park where the candle procession gathers around an open civic space.|candle-tower,trees,plinth|Find the parade of elaborate carved candles set on floats.|wax,candle-tower,parade
35|Find the festival park where Yasothon’s rocket celebrations take place.|parade,trees,rocket|Look for the decorated floats and the launch site of the rain festival.|bamboo,parade,rocket
36|Find the tribute to Phraya Lae at the city monument in Chaiyaphum.|bronze,plinth,steps|Find the city festival honouring Phraya Lae where the gathering centres on his monument.|flowers,flag,bronze
37|Find the broad seated Buddha in the wooded Buddhist park.|plinth,shelter,trees|Find the longboats out on the Mekong at Chanuman district.|paddle,boat,pier
38|Find the trading area where market stalls look out towards Laos across the Mekong.|stall,pier,cloth|Find the Ho Kham community where handwoven cloth is made on local looms.|yarn,loom,cloth
39|Find the temple at the centre of the city’s Lan Xang Songkran celebrations.|gate,gable,white-chedi|Find the Isan Lan Xang gathering at Wat Mahachai and the nearby streets.|bowl,flowers,flag
40|Find the temple tower whose nine narrowing tiers rise above Kaen Nakhon lake.|tier,spire,pond|Find the Khon Kaen fair where silk makers display their fabrics.|yarn,cloth,stall
41|Find the city pillar pavilion near the open Thung Si Mueang grounds.|pillar,pavilion,plinth|Look for the civic fair held on the open grounds by the city pillar.|lantern,stall,stage
42|Find the stretch of old wooden shops in Chiang Khan above the Mekong.|shutters,balcony,pier|Look for tall woven hats and painted masks in Dan Sai.|mask,parade,stage
43|Find the temple in Nong Khai city where devotees honour Luang Pho Phra Sai.|gable,naga,offering|Look for the Mekong gathering in Phon Phisai associated with lights in Naga folklore.|naga,lantern,pond
44|Find the white stepped stupa in the open temple grounds of Na Dun.|white-chedi,steps,lotus|Find the evening worship gathering where candles circle the Na Dun stupa.|flowers,candle,white-chedi
45|Find the pavilions, walkways and greenery enclosed by Roi Et’s city lake.|pond,pavilion,pier|Look for the Bun Phawet celebrations at the lake with processions and long story banners.|cloth,flag,stage
46|Find a historic brick stupa rising from the open plain at Mueang Fa Daet.|brick-tower,plinth,steps|Follow the patterned Phrae Wa silk to the Phu Thai weavers in Ban Phon.|yarn,loom,brocade
47|Find the tall white cathedral with a pointed front and narrow vertical ribs in Tha Rae.|arch,ribs,cross|Look for the parade where large illuminated stars travel through Tha Rae.|frame,star,parade
48|Find the walkway and civic buildings that face the Mekong at Nakhon Phanom.|pier,balcony,terrace|Find the Mekong procession where lights outline boats after dark.|frame,boat,candle
49|Find a long riverside market selling regional goods on the Mekong in Mukdahan.|stall,terrace,pier|Find the longboat crews competing along the Mukdahan town waterfront.|boat,paddle,stall
50|Find the massive brick base of an old chedi in the walled city of Chiang Mai.|brick-tower,stairs,elephant|Follow the Lanna lanterns and floating krathongs to the Ping River.|lantern,lotus,krathong
51|Find the tall gold chedi set among gateways and halls in old Lamphun.|gold-chedi,gate,gallery|Find the merit-making gathering with tall gift trees decorated in bright colours.|frame,cloth,salak-tower
52|Find the timber shopfronts along Lampang’s old trading road near the Wang River.|balcony,shutters,rooster-bowl|Listen for the great drums in Lampang’s New Year celebration.|drum,offering,parade
53|Find the civic monument that commemorates the defender known for a broken sword.|bronze,plinth,tribute|Find the city fair named for the defender with the broken sword.|tribute,flag,stage
54|Find a gingerbread house with pale trim and a pink facade in central Phrae.|filigree,shutters,balcony|Find the Ban Thung Hong workshops where mo hom cloth takes on its indigo colour.|yarn,dye,cloth
55|Find the unusual temple with a cross-shaped plan and stairs at its entrances.|gable,stairs,mural|Find the longboats on the Nan River with decorated prows.|paint,paddle,boat
56|Find a broad lake with the remains of a temple above the water.|pond,ruin,pier|Find the candlelight procession that goes out onto the lake by boat.|candle,boat,ruin
57|Find the temple linked to the Emerald Buddha, with Lanna halls and gilded details.|gable,gold-chedi,gate|Look for the landscaped seasonal displays of flowers in Chiang Rai.|flowers,beds,lantern
58|Find the pair of lakeside temples with Shan roofs and ornate ornament.|tier,filigree,pond|Find the Shan community celebration where young novices wear bright garments.|cloth,parasol,parade
60|Find the old riverside trading district where the Ping and Nan meet.|stall,pier,paired-pools|Look for the illuminated dragon and lanterns at the Chinese New Year celebration.|lantern,dragon,parade
61|Find the steep stairway from Uthai Thani up to the temple on the hill.|stairs,gable,spire|Find the stairway where monks descend to receive alms at the end of Buddhist Lent.|stairs,rice,bowl
62|Find forested laterite ruins and low walls in the old city of Kamphaeng Phet.|ruin,city-wall,trees|Find the celebration that crosses between the old town and Nakhon Chum for worship and music.|flag,offering,stage
63|Find the suspension footbridge over the wide Ping River in Tak.|cable,pier,terrace|Find the Ping River tradition where rows of coconut-shell lamps float downstream.|coconut,candle,pond
64|Look for lotus-bud chedis and temple ponds among Old Sukhothai’s ruins.|lotus-chedi,ruin,pond|Find candlelight and floating krathongs beside the historic ponds.|lantern,candle,krathong
65|Find a temple with a gold prang above the Nan River in the city centre.|gold-chedi,gallery,pier|Look for the races on the Nan River beside the temple of Phra Buddha Chinnarat.|boat,paddle,pavilion
66|Find the temple beside the Nan where Luang Pho Phet is enshrined.|gable,plinth,pier|Find the longboat course beside Wat Tha Luang in Phichit.|paddle,boat,flag
67|Find the old temple in Phetchabun city associated with the provincial Buddha image.|plinth,gable,pavilion|Find the Pa Sak River ceremony associated with immersing a Buddha image.|plinth,parade,boat
70|Find old temple masonry and civic buildings near the Mae Klong in Ratchaburi.|brick-tower,terrace,pier|Find the great shadow play performed against a lit screen at Wat Khanon.|screen,puppet,stage
71|Find the steel railway bridge whose spans cross the Khwae Yai River.|rail,bridge-arch,pier|Find the wartime railway commemoration beside the bridge and river.|rail,tribute,lantern
72|Find the pavilion protecting a large seated Buddha and a literary teak house nearby.|plinth,gable,stilt-house|Find the temple festival honouring Luang Pho To at Wat Pa Lelai.|flowers,incense,offering
73|Find the orange bell-shaped chedi with a circular gallery in the provincial capital.|ochre-chedi,gallery,gate|Find the boat vendors on the Tha Chin River near Wat Lam Phaya.|basket,boat,stall
74|Find the ferry landings and seafood trading streets at Mahachai.|pier,fish,stall|Find the city pillar procession travelling by water at Mahachai.|pillar,flag,boat
75|Find the market built tight against a working railway in Mae Klong.|rail,awning,basket|Find the traditional produce boats at Tha Kha in Amphawa district.|coconut,basket,boat
76|Find white royal buildings and towers spread across the high peaks of Khao Wang.|terrace,white-chedi,arch|Find the old royal hill lit up during the city festival.|lantern,stage,fireworks
77|Look for a fishing waterfront backed by steep hills and a curved bay.|pier,fish,hill|Find the hilltop chedi where visitors bring a cloth to honour relics.|stairs,cloth,white-chedi
80|Find the white bell tower and the ring of smaller stupas in the old religious precinct.|white-chedi,gallery,spire|Find the procession that carries a long cloth to wrap the white chedi.|cloth,flag,white-chedi
81|Find the wooden houses on piles along the old Lanta waterfront.|stilt-house,balcony,pier|Find a coastal gathering whose food and music reflect several island communities.|stall,boat,stage
82|Find the narrow shophouses of the old Takua Pa tin trading town.|arch,shutters,sign|Find the public park celebration where candlelit floats go on the water.|pond,candle,krathong
83|Find pastel shophouses with covered arches on the streets of Phuket Old Town.|arch,shutters,balcony|Look for the streets where Chinese shrines hold vegetarian processions.|lantern,incense,parade
84|Find the promenade and bridge where the city meets the Tapi River.|pier,terrace,arch|Find the decorated Chak Phra floats near the Tapi River and Naris Bridge.|frame,parade,boat
85|Find a wooden replica of a royal residence in Ranong’s hill town.|stilt-house,balcony,steps|Find the communities that parade a Buddha image by boat along the Kra Buri River.|pavilion,flag,boat
86|Find the memorial shrine overlooking the coast near Sai Ri Beach.|pavilion,pier,tribute|Find the Lang Suan crews reaching for a flag from their longboat prows.|boat,paddle,flag
90|Find the old port streets at Songkhla with wooden and masonry houses near the water.|shutters,filigree,pier|Go inland to Hat Yai, where Chinese shrines gather for the Vegetarian Festival.|lantern,stall,incense
91|Find the old Kuden Mansion, now Satun’s museum, with its neoclassical frontage.|arch,balcony,steps|Find the Khuan Don food event bringing together local halal stalls.|basket,stall,stage
92|Follow the covered streets and clock tower to the historic centre of Trang.|arch,clock,awning|Find the Trang shrine celebrations with vegetarian food and processions.|stall,lantern,parade
93|Find the town’s shadow-puppet heritage near Phatthalung’s steep limestone backdrop.|hill,screen,puppet|Look for the community celebration where residents pull a decorated Buddha float.|frame,flag,parade
94|Find the weathered brick mosque with three pointed front arches and a pale rail.|brick-arch,rail,ruin|Find the procession associated with the shrine of Chao Mae Lim Ko Niao.|incense,lantern,parade
95|Find the central mosque with a dome, broad stairs and a tall minaret in Yala town.|dome,stairs,spire|Listen for Java doves in hanging cages in Khwan Mueang Park.|pole,dove-cage,bird
96|Find the fishing boats and houses around the mouth of the Bang Nara.|pier,stilt-house,kolae|Find the race featuring painted kolae boats near the river mouth.|paint,kolae,flag
`

const entries = directions.trim().split('\n').map(line => {
  const [id, landmarkClue, landmarkParts, eventClue, eventParts] = line.split('|')
  const {landmark, event} = thaiDirections.get(id)
  return [id, {
    landmark: { clue:landmarkClue, pieces:landmarkParts.split(','), ...landmark },
    event: { clue:eventClue, pieces:eventParts.split(','), ...event },
  }]
})
export const provincialDirections = new Map(entries)
