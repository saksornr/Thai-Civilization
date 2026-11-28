# Siam Atlas

A playable hex atlas of Thailand. Explore 77 provincial-level areas, compare census and economic measurements, and solve map expeditions. The in-game Data sources library includes original publications, survey years and map credits.

## Run locally

With Python 3 installed, run `python3 tools/preview.py`, then open http://127.0.0.1:5173. The web application uses native JavaScript modules and requires no build or API key. The browser can request model estimates directly from Open-Meteo.

## Map controls

Drag to pan. Pinch with two fingers or use the wheel to zoom at the point you are examining. The crosshair fits Thailand, and **World map** returns to Bangkok. With the map focused, the arrow keys pan, **+** and **−** zoom, **Enter** selects the center, **End** fits the country and **Home** returns to the opening view. Press **/** to search in English or Thai.

## Rendering

The map uses a fixed orthographic view 30° above the ground. Each hex has lifted vertices derived from the elevation grid. The Canvas renderer shades its triangular faces, draws the river courses, and anchors original painted settlements and vegetation to the surface. A separate overlay animates water, tile selection and the expedition standard. The reduced-motion setting keeps the active tile and route visible and makes camera changes immediate.

The [visual reference notes](docs/visual-direction.md) link the gallery, videos and manual pages that informed the composition and controls.

## Data and play

- The 2025 preliminary census supplies population, area and density. NESDC's 2024 economic accounts supply gross provincial product.
- The terrain uses NOAA ETOPO5 elevation, GLCNMO 2013 land cover, Natural Earth coastlines and rivers, and GeoThai administrative boundaries. Cartographic symbols illustrate the sampled grid. Statistical lenses show province-level quintiles.
- Nine UNESCO World Heritage properties have map markers. The three expeditions use real geographic clues, hints and browser-local scores.
- The province index supports English and Thai search, sorting, regional filters and a linked scatter plot.
- Weather and air quality are time-stamped model estimates for the provincial capital. Unavailable and stale values are labeled. Vercel supplies a same-origin endpoint at `/api/conditions` for the 77 supported locations.

The source snapshots are included under `data/`. Geography, rivers and provincial statistics have rebuild scripts under `tools/`. Land-cover data © Geospatial Information Authority of Japan, Chiba University and Collaborating Organizations. Font license notices are in `assets/fonts/`. Dossier landscapes are original illustrations.
