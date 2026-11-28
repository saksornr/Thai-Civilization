# ThaiCiv

A 3D geographic strategy map of Thailand, built on Siam Atlas. Explore 77 provincial-level areas, compare census and economic measurements, and solve map expeditions. The in-game Data sources library includes original publications, survey years and map credits.

## Run locally

With Python 3 installed, run `python3 tools/preview.py`, then open http://127.0.0.1:5173. The web application uses native JavaScript modules and requires no build or API key. The browser can request model estimates directly from Open-Meteo.

## Map controls

Drag to pan. Pinch with two fingers or use the wheel to zoom at the point you are examining. The atlas opens with Thailand’s full outline in view. The crosshair fits the country, and **World map** returns to that national overview. With the map focused, the arrow keys pan, **+** and **−** zoom, **Enter** selects the center, **End** fits the country and **Home** returns to the opening view. Press **/** to search in English or Thai. Right-drag or press **Q/E** to turn the 3D camera, and press **R** to point north. The compass opens touch controls for orbit, tilt and north reset. Use **Discover** to filter bilingual recommendations, visit two illustrative temple models beside the Chao Phraya, and return to the preceding view.

## Rendering

The primary renderer is Three.js r185, served locally under its MIT license in `vendor/`. A perspective camera moves above a Y-up, elevation-sampled world. Terrain, settlements and landmarks share geographic coordinates. A steeper country fit and a north-up minimap with a projected footprint help the player travel between regions. The WebGL world uses resolution caps and respects reduced motion. The previous Canvas renderer is available under **Map layers → Use lightweight map** and opens automatically when WebGL 2 is unavailable.

The [world decision brief](docs/thaiciv-decision.md) records sources, implementation gates and reference availability. The [visitor brief](docs/thaiciv-visitor.md) documents the curated places, coordinate sources and illustrative models. The [earlier visual study](docs/visual-direction.md) covers the original Siam Atlas redesign.

## Data and play

- The 2025 preliminary census supplies population, area and density. NESDC's 2024 economic accounts supply gross provincial product.
- The terrain uses NOAA ETOPO5 elevation, GLCNMO 2013 land cover, Natural Earth coastlines and rivers, and GeoThai administrative boundaries. Cartographic symbols illustrate the sampled grid. Statistical lenses show province-level quintiles.
- Nine UNESCO World Heritage properties have map markers. The three expeditions use real geographic clues, hints and browser-local scores.
- The province index supports English and Thai search, sorting, regional filters and a linked scatter plot.
- Weather and air quality are time-stamped model estimates for the provincial capital. Unavailable and stale values are labeled. Vercel supplies a same-origin endpoint at `/api/conditions` for the 77 supported locations.

The source snapshots are included under `data/`. Geography, rivers and provincial statistics have rebuild scripts under `tools/`. Land-cover data © Geospatial Information Authority of Japan, Chiba University and Collaborating Organizations. Font license notices are in `assets/fonts/`. Dossier landscapes are original illustrations.
