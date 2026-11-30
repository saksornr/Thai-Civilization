"""Build the offline game catalogue from the researched subjects and authored map staging."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
research = {
    row["id"]: row
    for letter in "abcd"
    for row in json.loads((root / f"docs/research-part-{letter}.json").read_text())
}
provinces = {
    row["id"]: row
    for row in json.loads((root / "data/provinces.json").read_text())["provinces"]
}

def points(text):
    lon, lat = map(float, text.split())
    if not (97 < lon < 106 and 5 < lat < 21):
        raise ValueError(f"Coordinate outside Thailand: {text}")
    return [lon, lat]

catalogue = {}
for line in (root / "tools/provincial-sites.txt").read_text().splitlines():
    if not line or line.startswith("#"):
        continue
    province_id, event_point, scene, landmark_point, model, *aliases = line.split("|")
    if province_id in catalogue:
        raise ValueError(f"Repeated province: {province_id}")
    row = research[province_id]
    previous_ids = aliases[0].split() if aliases else ["-", "-"]
    entries = {}
    for kind, source_key, point, style, previous_id in (
        ("event", "event", event_point, scene, previous_ids[0]),
        ("landmark", "city", landmark_point, model, previous_ids[1]),
    ):
        subject = row[source_key]
        entry = {
            "id": previous_id if previous_id != "-" else f"province-{province_id}-{kind}",
            "kind": kind,
            "style": style,
            "coordinates": points(point),
            **subject,
        }
        entries[kind] = entry
    catalogue[province_id] = {
        "provinceId": province_id,
        **entries,
        "images": [
            {key: image[key] for key in ("file", "title", "creator", "source", "license", "licenseUrl", "modifications")}
            for image in row["images"]
        ],
    }
if catalogue.keys() != provinces.keys() or catalogue.keys() != research.keys():
    raise ValueError("The map staging, research, and atlas province sets must match")
destination = root / "data/provincial-culture.json"
destination.write_text(
    json.dumps([catalogue[p] for p in provinces], ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print(f"Wrote {len(catalogue)} provinces and {2 * len(catalogue)} cultural destinations")
