# ThaiCiv

Travel across Thailand in 23 short journeys. Race buffaloes, weave cloth, light a fireboat and collect an illustrated stamp in each of the 77 provinces. Explore the map freely, compare census and economic measurements or play a geography expedition. ThaiCiv builds on Siam Atlas.

## Run locally

With Python 3 installed, run `python3 tools/preview.py`, then open [ThaiCiv](http://127.0.0.1:5173/). To use a different port, add `--port 5187`. The game uses native JavaScript modules and requires no build or API key. The browser can request model estimates directly from Open-Meteo.

### Offline desktop edition

To package a copy you can keep or move, run `node tools/build-portable.mjs ~/Downloads/ThaiCiv.html` with Node 20 or newer. Open the resulting file in a desktop browser. It contains the game, map, music, photos, illustrations and bilingual credits. Live conditions and sharing a map link are disabled. External source links still need an internet connection.

Browsers may store progress separately for each file or website. Use **Stamps → Back up or move your journal** to bring your progress with you before switching browsers, moving the file or changing between the hosted and offline editions.

## Your first journey

1. Choose **Play Chiang Mai** to begin *Lights of Lanna*. Bring the flame to the lantern, then float your krathong. **Next** takes you to Lamphun and then Lampang. Choose **Journeys** to follow a different route or **Minigames** to play any stop.
2. Finish to earn a province stamp. All six regions are open from the start. In provinces with two games, either earns the stamp. Each game has its own optional gold challenge and festival decoration. A missed challenge never blocks a journey.
3. Choose **View festival** after a finish. Switch between day and night, zoom in or drag to rotate the 3D view. With the festival canvas focused, use the arrow keys to turn and tilt, **+** or **−** to zoom and **Home** to reset the camera. **Save photo** exports a 1680 × 1240 PNG.
4. Find Mali, the cat hiding in the festival. Tap **Find Mali** for a clue, then again to reveal her. Pet her once on each journey to leave a pawprint on the back of the postcard. Revisit any completed game through **Stamps**.
5. Collect a stamp at every stop to unlock the journey’s postcard. Open **Postcards** and choose **Read note** to turn it over. You can save either side as a 1600 × 1000 PNG. Collect all 77 stamps to unlock a printable poster.

Try the eastern shore next. In Chon Buri, a finish earns the red pennant even in second place. Finish in 4.10 seconds or less for gold. The timer stops on the last accepted stride, so reduced motion leaves scoring unchanged. A slower run preserves the pennant and record. In Dan Sai, every finished mask joins the parade. Paint the hat red, the eyes blue and the mouth yellow for a gold crest. Paint again in any colors and the crest stays.

### Bringing your journal with you

Progress saves in this browser for this site, including its port. Earlier passports count toward journeys automatically. Their completed games receive stamps and decorations, and you can return to play for gold. The journal uses `thaiciv-culture-passport-v1` and `thaiciv-journeys-v1` in local storage.

At the bottom of **Stamps**, open **Back up or move your journal** and select **Save a copy**. On another device choose **Open a file**, review the counts and select **Merge journals**. This adds missing rewards, keeps better records and retains your local designs. The file stays on your device. If browser storage is blocked, save a copy before leaving the tab.

## Map controls

Drag to pan. Pinch with two fingers or use the wheel to zoom. The crosshair fits the country, and the Thailand crest returns to the national overview. On a small display, tap **Minimap** to expand it. With the map focused, the arrow keys pan, **+** and **−** zoom, **Enter** selects the center, **End** fits the country and **Home** returns to the opening view. Press **/** to search in English or Thai and **?** for the field guide. Right-drag or press **Q/E** to turn the 3D camera, and press **R** to point north. The compass opens touch controls for orbit, tilt and north reset. Open **Almanac** to find **Discover places**, the province index and source notes.

Choose **Elephants** to find and select the two elephants near Ban Ta Klang, Surin. Click or tap a destination hex, or press **Enter** to move to the center of the focused map. The troop can walk on Thai land and swim within two hex steps of the nearest Thai land. **Escape** returns to province selection. [Thailand Tourism Directory](https://www.thailandtourismdirectory.go.th/en/attraction/1084)

The two elephants fill one hex and move together. **Culture** in the Map menu controls villagers, festival animations and six Central Thai temple models. Festivals play as atlas illustrations whenever you approach them. Open **Culture** in Discover to read about each scene in English or Thai, visit it, and return to your previous view. The [Lang Suan](https://www.openstreetmap.org/way/37789222) and [Ping](https://www.openstreetmap.org/way/40142971) reaches use data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0.

## Provincial minigames

Select a province on the map or use **Find a province** to see its games and field notes. **Minigames** lists all 81 games across 77 provinces. Search in English or Thai, or filter by region and progress. **Back to map** returns to your previous view. **Replay** starts the same game again.

Each province has two field notes covering a landmark and a tradition. Open **Field notes** on the province card to read about either place, see a credited photograph, or visit it on the map.

At workshop stops, assemble local crafts, play a drum, or pilot a boat. On the five lake, river, and canal courses, drag or paddle through the marked channel. A missed turn sends you back to the last checkpoint.

Use **ไทย** or **English** on the map or in the games menu to switch the language of the games and field notes. The atlas saves your language and illustrated stamps in this browser. [Credits and sources](credits.html) lists the research and individual photo licenses.

The paddle advances your boat with each stroke. Drag the shadow puppet across its screen or use the arrow keys on the position slider. Each drum strike plays a sound. The speaker button controls game sounds. The music button toggles *River at Dusk*, an original Thai-inspired lo-fi loop. The game respects the device’s reduced motion setting.

At weaving and festival stops, pass the shuttle back and forth to build a swatch, bring a flame to the wick to light a lantern, or carry a krathong into the marked current and release it. The controls support dragging, touch, and keyboard sliders. Tak's river activity uses a lit coconut-shell float.

In Dan Sai, choose colours and paint a Phi Ta Khon mask for the procession. In Ubon Ratchathani, trace a lotus design in wax before mounting the candle on a float. On Ko Kret, shape the foot, belly and rim of an earthenware pot on the wheel. All three workshops support pointer, touch, and keyboard play.

At Ban Nam Chiao in Trat, lace nipah palm leaves around the brim of an ngop hat. In Ban Thung Hong, Phrae, dip cotton in hom dye and lift it to air between dips. In Chai Nat, tie bundles of rice straw to the bird frame before mounting it on a float.

At Bang Phli, aim two lotus offerings into the passing boat. In Nakhon Phanom, mount the fireboat frame and arrange its lamps. In Tha Rae, choose coloured paper for five Christmas-star points, switch the star on, and take it to the parade.

In Chon Buri, time your strides to race a buffalo to the finish line. In Lamphun, hang paper ornaments and offering packets on a salak yom tree. In Narathiwat, choose colours and trace three motifs along a kolae boat before launching it.

In Yasothon, swipe two Bun Bang Fai festival rockets into the sky. In Lop Buri, arrange fruit for the monkey buffet. At Lampang’s Kad Kong Ta stop, brush the rooster, peony and banana leaves onto a ceramic bowl.

At Wat Arun in Bangkok, turn porcelain pieces to fit a floral mosaic. In Bang Luang, Pathum Thani, slot bamboo crosspieces into a centipede flag and hoist it on the swan pole. At Phra Phutthabat in Saraburi, tie a bundle of Khao Phansa flowers, incense and a candle for the alms bowl.

At Wat Sothon in Chachoengsao, stack boiled eggs on an offering tray. In Prachin Buri, fold sticky rice into a banana-leaf parcel for Bun Khao Pradap Din. In Sing Buri, weigh Mae La snakehead fish and stock the festival stall by size.

In Ayutthaya, build a miniature brick prang from its stepped base to its crown. On Yomjinda Road in Rayong, fold the wooden shutters back to open the shop. At the Thai Phuan festival in Sai Mun, Nakhon Nayok, roll a sheet of krayasat and cut it into portions.

In Bangkok, guide a gentle Songkran pour over an elder’s hands. In Ang Sila, Chon Buri, chip granite and hollow out a mortar. In Chanthaburi, light the exhibit lantern and arrange candles on a simplified nine-star display.

In Sa Kaeo, alternate over and under upright bamboo strips to cover a ceramic pot. In Buri Ram, photograph the sunrise through the aligned sandstone doors of Phanom Rung. In Roi Et, unroll three illustrated episodes of the Vessantara Jataka on a Bun Phawet cloth. [Bamboo ceramic basketry](https://www.tourismthailand.org/Attraction/bamboo-ceramic-basketry-village) · [Phanom Rung sunrise](https://thai.tourismthailand.org/Articles/phanom-rung-2026) · [Bun Phawet cloth](https://www.culture.go.th/culture_th/ewt_news.php?filename=index&nid=5237)

In Kanchanaburi, fit steel spans into a bridge exhibit. In Phetchaburi, time photographs of the firework display over Khao Wang. In Nakhon Si Thammarat, move both ends of the procession cloth around a model chedi. In Yala, match the rhythm of synthesized dove calls by sound or by reading their lengths. [Bridge over the River Kwai](https://www.tourismthailand.org/Attraction/bridge-over-the-river-kwai) · [Phra Nakhon Khiri festival](https://www.tourismthailand.org/Events-and-Festivals/phra-nakhon-khiri-festival-phetchaburi-town) · [Hae Pha Khuen That](https://www.culture.go.th/culture_th/ewt_news.php?filename=in&nid=9450) · [Khwan Mueang Park](https://www.tourismthailand.org/Attraction/khwan-mueang-park)

In Mae Hong Son, keep a parasol over the child in the Poi Sang Long procession. In Uthai Thani, place wrapped rice parcels in bowls at the foot of the Tak Bat Thewo staircase. In Ranong, balance the pavilion and flags on a model of a Kra Buri procession boat. [Poi Sang Long](https://rituals.sac.or.th/detail.php?id=12&lang=en) · [Tak Bat Thewo](https://uti.onab.go.th/th/content/page/index/id/86402) · [Kra Buri procession](https://ranong.moc.go.th/th/content/category/detail/id/161/iid/18677)

In Prachuap Khiri Khan, join the panels of a bay panorama. In Lanta Old Town, level the piles for a waterfront balcony. In Phuket Old Town, rotate shophouse tiles to connect a covered walkway. In Pattani, build the pointed opening of a Krue Se Mosque exhibit model. [Prachuap Bay](https://www.tourismthailand.org/Destinations/Provinces/Prachuap-Khiri-Khan/231) · [Lanta Old Town](https://thai.tourismthailand.org/Events-and-Festivals/ลานตา-ลันตา-ครั้งที่-21-ประจำปี-2569) · [Phuket Old Town](https://www.tourismthailand.org/Attraction/phuket-old-town) · [Krue Se Mosque study](https://www.finearts.go.th/storage/contents/2021/07/detail_file/FzJ4ABIcxQPzEVfVyiNwpC9YFKUM5hWkGZmMwZ5B.pdf)

Serve sample vegetarian trays in Hat Yai, fit Khuan Don snack orders into boxes at Satun Halal Street, and mix a simplified vegetarian ko tao display in Trang. [Vegetarian festival](https://www.tatnews.org/2026/10/thailand-celebrates-vegetarian-festival-2026-across-the-country/) · [Satun Halal Street](https://radiosatun.prd.go.th/th/content/category/detail/id/6/iid/497827) · [Ko tao in Trang](https://radiotrang.prd.go.th/th/content/category/detail/id/38/iid/323860)

Follow fan cues at the Ya Mo fair in Nakhon Ratchasima, make a model elephant-track rubbing at Ban Ta Klang in Surin, fit the two rings of lamduan petals in Si Sa Ket, and thread a Phraya Lae tribute garland in Chaiyaphum. [Ya Mo fair](https://www.takhob.go.th/fileupload/2025-03-047381057399.pdf) · [Ban Ta Klang elephant museum](https://surin.m-culture.go.th/web-upload/migrate/surin/images/santak58.pdf) · [Lamduan](https://thbif.onep.go.th/taxons/detail/25691) · [Phraya Lae garlands](https://chaiyaphum.moc.go.th/th/content/category/detail/id/161/iid/159704)

Float blossoms in a Songkran bowl in Nong Bua Lam Phu, light fair scenes in Udon Thani, count sample lights in an illustrated Mekong legend in Nong Khai, and shield a candle on a model circuit at Na Dun in Maha Sarakham. [Lan Xang Songkran](https://calendar.m-culture.go.th/events/105027) · [Thung Si Mueang fair](https://udon.cdd.go.th/th/content/category/detail/id/8/iid/445973) · [Phon Phisai folklore](https://www.phonphisai.go.th/index/?category=menu8254&show_type=1) · [Na Dun candlelight circuit](https://mahasarakham.prd.go.th/th/content/category/detail/id/33/iid/364225)

Label a Phraya Phichai fair exhibit in Uttaradit, echo percussion cues in Kamphaeng Phet, trace a model route to the Pa Sak in Phetchabun, and fit the timber details of a house inspired by Khun Chang Khun Phaen in Suphan Buri. [Phraya Phichai fair](https://uttaradit.prd.go.th/th/content/category/detail/id/33/iid/347861) · [Nop Phra Len Phleng](https://kamphaengphet.prd.go.th/th/content/category/detail/id/33/iid/483179) · [Um Phra Dam Nam procession](https://www.phetchabunpao.go.th/index.php?Itemid=149&catid=37%3A2010-06-25-16-03-35&id=4684%3A2024-04-09&option=com_content&view=article)

The 3D world shows miniature landmarks and animated traditions with local details drawn from the reference collection. Select the stop name while visiting to open its source and a credited provincial photograph. Models are stylized, with shared architectural forms, and festival scenes run whenever you visit. The [provincial research guide](docs/provincial-culture-reference.md) records the subjects, localities and reference photographs.

## Side games

Open **Side games** to choose a geography expedition or a regional elephant walk. For an elephant walk, choose a region. Each trail has six landmarks and enough steps for its shortest complete walk. Isan starts at Ban Ta Klang with 18 steps. Each land hex costs one step. Choose a landmark in the journal or tap a land hex on the map. When the elephants arrive, talk to the local character and answer their quiz in English or Thai to collect a stamp.

**Finish & see scorecard** renders the hexes you walked over 3D terrain and marks the landmarks where you earned stamps. The 1080 × 1920 Story image uses regional artwork when the 3D render is unavailable. **Challenge a friend** opens the same version of the trail for the recipient. The player with the most stamps wins, with fewer steps deciding a stamp tie. **Copy challenge link** prepares the URL for a message or an Instagram Link sticker.

### Mobile Story sharing

The Capacitor projects in `mobile/` bundle the atlas and use Meta’s native Story handoff. The iOS and Android bundle ID is `org.thaiciv.adventure`. Register the matching mobile platforms in a ThaiCiv Meta app and use its numeric App ID when syncing. [Meta Sharing to Stories](https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories) · [Capacitor environment setup](https://capacitorjs.com/docs/getting-started/environment-setup)

```sh
npm ci --prefix mobile
THAICIV_META_APP_ID=YOUR_APP_ID npm run sync --prefix mobile
```

Open `mobile/ios/App/App.xcodeproj` in Xcode or `mobile/android` in Android Studio. The default challenge URL is `https://thaiciv.saksorn.com/`. Use `THAICIV_PUBLIC_URL` to point a mobile build at a different HTTPS environment. Builds without a Meta App ID offer the device share sheet and PNG. With the ID set, test **Share to Instagram Stories** on iOS and Android with Instagram installed. Confirm the regional image and movable score sticker appear, then return to ThaiCiv and verify **Copy challenge link**.

Run `node tools/check-adventure.cjs --routes-only` to verify trail budgets, quiz data, and challenge scoring. With Playwright Core and Chromium available, run the check without the flag for browser gameplay, clipboard, and PNG checks.

## Testing journeys

Use a recent Node.js release. These checks exercise the journal, save migration, artwork, province coverage, adventure routes and 3D models without starting a browser.

```sh
node tools/check-journeys.mjs
node tools/check-festivals.mjs
node tools/check-provincial-culture.cjs --data-only
node tools/check-adventure.cjs --routes-only
```

For browser checks, start the preview server and make `playwright-core` and a matching Chromium available to Node. Set `ATLAS_URL` if the server uses another port, and `ATLAS_CHROME` for a custom Chromium executable. The journey and transfer checks also accept `ATLAS_WEBKIT` pointing to the matching Playwright WebKit launcher. Set `ATLAS_SHOTS` to an output directory to keep screenshots from the playthroughs.

```sh
node tools/check-mastery.cjs
node tools/check-mastery.cjs --tour
ATLAS_MODE=webgl node tools/check-mastery.cjs --tour
node tools/check-workshop-layout.cjs
node tools/check-journey-play.cjs
node tools/check-creative-play.cjs
node tools/check-festival-camera.cjs
node tools/check-mali.cjs
node tools/check-album.cjs
node tools/check-transfer.cjs
```

The mastery check plays every game through its controls twice, including a finish that misses gold. It also checks race timing at 4.099, 4.100 and 4.101 seconds with both motion settings. The layout check opens each workshop in both languages across six screen sizes and verifies that its enabled controls are reachable. The integration checks cover full journeys, gestures, keyboard play, language changes, photos, printable images, the hidden cat and transferring a journal to a second browser context.

With `--tour`, the mastery check starts a fresh journal in the full game and follows the suggested itinerary through all 77 provinces without medals. It plays the four extra games, replays all 81 for gold, then reloads to verify the collection. The album check saves the front and back of every postcard and the province poster in English and Thai.

After packaging the desktop edition, run `node tools/check-portable.cjs ~/Downloads/ThaiCiv.html` to check the offline resources, background map renderer and credits. To play a full route with the network disabled, run `ATLAS_URL="file://$HOME/Downloads/ThaiCiv.html" node tools/check-journey-play.cjs`. Both checks also support `ATLAS_WEBKIT`.

## Rendering

The primary renderer is Three.js r185, served locally under its MIT license in `vendor/`. A perspective camera moves above a Y-up, elevation-sampled world. Terrain, settlements and landmarks share geographic coordinates. A steeper country fit and a north-up minimap with a projected footprint help the player travel between regions. The WebGL world uses resolution caps and respects reduced motion. The previous Canvas renderer is available under **Map layers → Use lightweight map** and opens automatically when WebGL 2 is unavailable.

The journal uses [24 AI-generated landscape illustrations and their prompts](assets/art/journeys/README.md). The province stamps, live workshops, festival courtyards, visitors and Mali are drawn in code. Festival views are playful interpretations of each place. Open a province’s field notes for local information and photo credits.

The [world decision brief](docs/thaiciv-decision.md) records sources, implementation gates and reference availability. The [visitor brief](docs/thaiciv-visitor.md) documents the curated places, coordinate sources and illustrative models. The [earlier visual study](docs/visual-direction.md) covers the original Siam Atlas redesign.

The city districts interpret Central Thai shophouses and temple precincts, Lanna halls, Isan sim and scripture libraries, and southern arcades and stilt waterfronts. Both renderers use the same regional building mix. [Silpakorn shophouse study](https://so01.tci-thaijo.org/index.php/damrong/article/view/282766) · [Grand Palace architecture](https://www.royalgrandpalace.th/en/discover/architecture/1/phra-sri-rattana-chedi) · [Fine Arts Department Ton Kwen study](https://www.finearts.go.th/storage/contents/2025/08/file/ZDQd14TS7lDZT7sZIV2264KszthrHFXqsMHm3SeT.pdf) · [Isan scripture library](https://www.finearts.go.th/architecture/view/34035-วัดทุ่งศรีเมือง) · [Phuket and Songkhla shophouses](https://sure.su.ac.th/xmlui/handle/123456789/20269) · [Ban Bang Phat](https://www.tourismthailand.org/Attraction/ban-bang-phat)

## Data and play

- The terrain uses NOAA ETOPO5 elevation, GLCNMO 2013 land cover, Natural Earth coastlines and rivers, and GeoThai administrative boundaries. Cartographic symbols illustrate the sampled grid. Statistical lenses show province-level quintiles.
- Nine UNESCO World Heritage properties have map markers. The three expeditions use real geographic clues, hints and browser-local scores.
- The province index supports English and Thai search, sorting, regional filters and a linked scatter plot.
- Weather and air quality are time-stamped model estimates for the provincial capital. Unavailable and stale values are labeled. Vercel supplies a same-origin endpoint at `/api/conditions` for the 77 supported locations.

### Provincial statistics

| Measure | Definition and original table |
| --- | --- |
| Population and growth | Census appendix table 4 supplies 2025 residents, area and density. Table 2 gives the comparable 2010 count and the average annual growth rate, calculated as `100 × ln(2025 count / 2010 count) / 15`. [NSO preliminary census](https://www.nso.go.th/nsoweb/storage/title_presentation/2026/20260720083156_80642.pdf) |
| Output and specialty | Gross provincial product is in millions of current-price baht. The per-person figure uses the economic accounts’ 2024 population. The specialty badge identifies the largest of 19 individual activities by output. In the NESDC workbook, use column `2024p` in each province’s current-price block on worksheets NE, NO, SO, EA, WE, CE and BKK&VIC. Omit subtotal rows. WK supplies Thailand’s totals. [GPP table 10.1](https://www.nso.go.th/nsoweb/storage/file_or_link/2026/20261002122823_35297.pdf) · [NESDC industry workbook](https://www.nesdc.go.th/wp-content/uploads/2026/03/GPP-2024-On-Web-1995-2024.xlsx) |
| Household income | Mean monthly income in baht per household, from the 2025 Household Socio-Economic Survey, appendix table C.1, printed pages 165–168. [NSO survey](https://www.nso.go.th/nsoweb/storage/survey_detail/2026/20260505141117_55523.pdf) |
| Education | Percentage of Thai people aged 25 or older who completed tertiary education. The Council’s 2568 CSV uses the third 2025 Labour Force Survey round and gives 77 provincial estimates. The national value is unavailable. [Office of the Education Council dataset](https://data.onec.go.th/en/dataset/25) |
| Unemployment | Percentage of the labour force unemployed in October–December 2025. Read the both-sexes rate in table 1 for Thailand, Bangkok and each regional section. Six provinces carry `n.a.` (unavailable or unobserved), and Maha Sarakham carries `--` (very small estimate). All seven display as unavailable. [NSO Labour Force Survey](https://www.nso.go.th/nsoweb/storage/survey_detail/2026/20260210103027_88755.pdf) |

Run `python3 tools/build-provinces.py` to regenerate `data/provinces.json` offline. It joins `tools/province-statistics.csv`, `tools/atlas-indicators.csv` and `tools/provincial-sectors.csv` by province ID. The latter two extracts use `TH` for the published national figures. The build checks coverage of all 77 areas, census growth against the two counts, and industry sums against provincial and national economic accounts.

Geography and river rebuild scripts are under `tools/`. Land-cover data © Geospatial Information Authority of Japan, Chiba University and Collaborating Organizations. Font license notices are in `assets/fonts/`. Dossier landscapes are original illustrations.
