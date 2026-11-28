"""Build the browser's province dataset from the two published NSO table extracts.

Run with Python 3.9+. The CSV preserves values as printed. Thai province names
join the census and national accounts. Numeric ISO codes join GeoThai boundaries.
City coordinates are the matching named city in GeoNamesCache 3.0.2's 1,000
population extract, with Mueang Nonthaburi identified by its alternative name.
No network requests are necessary to reproduce the shipped JSON.
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [
    {
        "title": "Population, land area and density",
        "name": "Thailand 2025 Population and Housing Census",
        "publisher": "Thailand National Statistical Office",
        "date": "2025 preliminary census, published 2026",
        "url": "https://www.nso.go.th/nsoweb/storage/title_presentation/2026/20260720083156_80642.pdf",
        "method": "Table 4 reports preliminary resident counts, area in km² and published density in residents per km². The census national total is 70,275,751.",
    },
    {
        "title": "Gross provincial product",
        "name": "Gross Regional and Provincial Product at Current Market Prices",
        "publisher": "NESDC, reproduced by Thailand National Statistical Office",
        "date": "2024, published 2026",
        "url": "https://www.nso.go.th/nsoweb/storage/file_or_link/2026/20261002122823_35297.pdf",
        "method": "Table 10.1 gives annual output in millions of baht at current prices and the published baht-per-person value. The per-person value uses the economic accounts' own 2024 population series.",
    },
    {
        "title": "Capital city coordinates",
        "name": "GeoNames geographical database",
        "publisher": "GeoNames contributors, distributed by GeoNamesCache",
        "date": "GeoNamesCache 3.0.2",
        "url": "https://www.geonames.org/countries/TH/",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "method": "Named provincial capitals matched against GeoNames and checked against province boundaries. GeoNames IDs link to individual gazetteer records.",
    },
]


def load_provinces():
    provinces = []
    with (ROOT / "tools/province-statistics.csv").open(encoding="utf-8") as source:
        for row in csv.DictReader(source):
            province = {key: row[key] for key in ("id", "name", "thai", "region")}
            province["capital"] = [float(row["longitude"]), float(row["latitude"])]
            for key in ("geonameId", "population", "gpp", "gppPerCapita"):
                province[key] = int(row[key])
            for key in ("area", "density"):
                province[key] = float(row[key])
            provinces.append(province)
    return provinces


def main():
    provinces = load_provinces()
    assert len(provinces) == len({p["id"] for p in provinces}) == 77
    assert len({p["geonameId"] for p in provinces}) == 77
    assert sum(p["population"] for p in provinces) == 70_275_751
    # Province areas and current-price output are rounded independently of totals.
    assert abs(sum(p["area"] for p in provinces) - 513_139.5) < 1
    assert abs(sum(p["gpp"] for p in provinces) - 18_683_885) < 10
    data = {
        "populationYear": 2025,
        "gppYear": 2024,
        "regionMethod": "NESDC economic regions. For the six-region map, Bangkok and Vicinities are grouped with Central.",
        "sources": SOURCES,
        "provinces": provinces,
    }
    destination = ROOT / "data/provinces.json"
    destination.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Built {len(provinces)} provinces at {destination}")


if __name__ == "__main__":
    main()
