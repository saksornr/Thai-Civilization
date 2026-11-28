"""Extract the atlas rivers from Natural Earth's public-domain 1:10m linework."""
import itertools
import json
from pathlib import Path
import urllib.request

url = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson"
source = json.load(urllib.request.urlopen(url))
rivers = []
for feature in source["features"]:
    geometry = feature["geometry"]
    lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
    for line in lines:
        for in_frame, grouped in itertools.groupby(line, lambda p: 90 <= p[0] <= 112 and 1 <= p[1] <= 26):
            if not in_frame:
                continue
            points = [[round(x, 3), round(y, 3)] for x, y in grouped]
            if len(points) > 1:
                props = feature["properties"]
                rivers.append({"name": props["name_en"] or props["name"], "rank": int(props["scalerank"]), "points": points})
out = Path(__file__).resolve().parents[1] / "data" / "rivers.json"
out.write_text(json.dumps(rivers, separators=(",", ":")) + "\n")
