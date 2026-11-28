# Siam Atlas visual direction

The first view should let a player read a place in Thailand from its river, fields and skyline. Zooming out should show where that province sits in the country.

## References reviewed

| Reference | What the screen or footage shows |
| --- | --- |
| Android gallery, six images | In the first two images, mountain peaks and dark tree clusters break up broad plains. Coastal settlements rise out of several neighboring tiles. In the first image the city name and a few unit badges remain legible below a thin row of counters. [Google Play gallery](https://play.google.com/store/apps/details?id=com.aspyr.civvi) |
| Aspyr mobile gallery, five images | *A Civ for All Players* shows a pale ring around a ship in dark coastal water. *Expansive Empires* shows a river, a ridge and roads continuing across tiles. The field rows still read at the wider scale. [Publisher gallery](https://innerspace.aspyr.com/games/civilization-vi-mobile) |
| Eight additional desktop references | Six Steam gallery images and two interface screenshots on manual pages 27–28 show how a pitched regional view gives peaks and buildings height. A wide aerial view keeps the coastline, ridges and fields recognizable as individual buildings become too small to read. [Steam gallery](https://store.steampowered.com/app/289070/Civilization_VI/) · [2K illustrated manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/289070/manuals/CIV_VI_25TH_ONLINE_MANUAL_ENG.pdf?t=1740607040) |
| Android video | The requested *Android Update Trailer* returned YouTube playback error 153. The Play listing embeds a separate *Android Launch Trailer*. At 0:05 the full launch trailer shows separate field and settlement clusters around a river city. At 0:14 feedback is local to a moving unit. The Play teaser at 0:05 shows a brief pulse over the newly founded city. [Requested update trailer](https://www.youtube.com/watch?v=y-N6k6W94X0) · [Launch trailer](https://www.youtube.com/watch?v=p91nx1TCTXo) · [Viewed launch footage](https://www.gamereactor.eu/video/513553/Civilization+VI+-+Android+Launch+Trailer/) · [Play teaser](https://play-games.googleusercontent.com/vp/mp4/1280x720/p91nx1TCTXo.mp4) |
| Firaxis district feature | At 0:19, fields and buildings occupy distinct hexes linked by roads. At 0:29, one hex stays in color while its surroundings fade. At 1:24, a placement lens highlights eligible tiles while the shore and mountains remain visible. [Unstacking Cities](https://www.youtube.com/watch?v=x_2CQxw4H20) · [Viewed footage](https://www.gamereactor.eu/video/268833/Civilization+VI+-+First+Look+Unstacking+Cities/) |
| Map navigation and data | Page 27 covers the advisor. Page 28 describes wheel zoom and centering the camera using a city banner. In the published *usaciv* app, yields and statistical views share a hex world. The original X post returned HTTP 403. [2K Australian manual](https://downloads.2kgames.com/civilization/vi/manuals/eu/CIV_VI_25TH_ONLINE_MANUAL_AUS.pdf) · [usaciv](https://karpathy.ai/usaciv/) · [Original post](https://x.com/karpathy/status/2125779541952246039) |

## Decisions for the Thai map

- **Ground and skyline.** Aim the regional view about 30° above the ground plane. Give ridges, groves, stilt settlements and temple roofs distinct silhouettes. Let rivers, shallows and paddy rows continue through the playable grid so several neighboring tiles read as one landscape.
- **Distance and detail.** At country scale, prioritize Thailand’s outline, major waterways and the selected province. Bring field patterns, settlement rooflines and resource details into view as the player approaches. Keep province names and numbers upright at both scales.
- **Map interaction.** Keep the center available for selection and exploration on a landscape phone. Anchor pinch and wheel zoom to the place being examined. Give keyboard and button users a way to zoom and return to the starting view.
- **Feedback and lenses.** Keep the terrain visible when a data lens is active. Locate selection and expedition feedback on the affected tile. Convey the same state with a persistent shape and label when reduced motion is enabled.
