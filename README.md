# ThaiCiv

A 3D geographic strategy map of Thailand, built on Siam Atlas. Explore 77 provincial-level areas, compare census and economic measurements, and solve map expeditions. The in-game Data sources library includes original publications, survey years and map credits.

## Run locally

With Python 3 installed, run `python3 tools/preview.py`, then open http://127.0.0.1:5173. The web application uses native JavaScript modules and requires no build or API key. The browser can request model estimates directly from Open-Meteo.

## Map controls

Drag to pan. Pinch with two fingers or use the wheel to zoom at the point you are examining. The atlas opens with Thailand’s full outline in view. The crosshair fits the country, and **World map** returns to that national overview. With the map focused, the arrow keys pan, **+** and **−** zoom, **Enter** selects the center, **End** fits the country and **Home** returns to the opening view. Press **/** to search in English or Thai. Right-drag or press **Q/E** to turn the 3D camera, and press **R** to point north. The compass opens touch controls for orbit, tilt and north reset. Use **Discover** to filter bilingual recommendations, visit two illustrative temple models beside the Chao Phraya, and return to the preceding view.

Choose **Elephants** to find and select the two elephants near Ban Ta Klang, Surin. Click or tap a destination hex, or press **Enter** to move to the center of the focused map. The troop can walk on Thai land and swim within two hex steps of the nearest Thai land. **Escape** returns to province selection. [Thailand Tourism Directory](https://www.thailandtourismdirectory.go.th/en/attraction/1084)

The two elephants fill one hex and move together. **Culture** in the Map menu controls villagers, festival animations and six Central Thai temple models. Festivals play as atlas illustrations whenever you approach them. Open **Culture** in Discover to read about each scene in English or Thai, visit it, and return to your previous view. The [Lang Suan](https://www.openstreetmap.org/way/37789222) and [Ping](https://www.openstreetmap.org/way/40142971) reaches use data from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0.

## Rendering

The primary renderer is Three.js r185, served locally under its MIT license in `vendor/`. A perspective camera moves above a Y-up, elevation-sampled world. Terrain, settlements and landmarks share geographic coordinates. A steeper country fit and a north-up minimap with a projected footprint help the player travel between regions. The WebGL world uses resolution caps and respects reduced motion. The previous Canvas renderer is available under **Map layers → Use lightweight map** and opens automatically when WebGL 2 is unavailable.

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
