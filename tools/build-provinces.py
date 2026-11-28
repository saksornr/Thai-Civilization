"""Build the browser's province dataset from the checked-in official table extracts.

Run with Python 3.9+. Numeric province IDs link the three CSV extracts and the
GeoThai administrative boundaries.
City coordinates are the matching named city in GeoNamesCache 3.0.2's 1,000
population extract, with Mueang Nonthaburi identified by its alternative name.
atlas-indicators.csv contains the source-reported census growth, income,
attainment and unemployment. provincial-sectors.csv contains 19 NESDC leaf
activities in millions of current-price baht, retained to one baht precision.
TH is the published national observation in each extract. No network requests
or third-party dependencies are necessary to reproduce the shipped JSON.
"""

import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [
    {
        "id": "population",
        "metrics": ["population", "density", "growthRate"],
        "title": "Population, land area and density",
        "name": "Thailand 2025 Population and Housing Census",
        "publisher": "Thailand National Statistical Office",
        "date": "2025 preliminary census, published 2026",
        "url": "https://www.nso.go.th/nsoweb/storage/title_presentation/2026/20260720083156_80642.pdf",
        "method": "Appendix tables 2 and 4 report preliminary census residents, area in km², density, and average annual population growth from 2010 to 2025. Growth is the natural log of the ratio of census counts divided by 15 years, expressed as a percent. The 2010 figures follow the province boundaries used in table 2, including Bueng Kan and Nong Khai.",
    },
    {
        "id": "gpp",
        "title": "Gross provincial product",
        "name": "Gross Regional and Provincial Product at Current Market Prices",
        "publisher": "NESDC, reproduced by Thailand National Statistical Office",
        "date": "2024, published 2026",
        "url": "https://www.nso.go.th/nsoweb/storage/file_or_link/2026/20261002122823_35297.pdf",
        "method": "Table 10.1 gives annual output in millions of baht at current prices and the published baht-per-person value. The per-person value uses the economic accounts' own 2024 population series.",
    },
    {
        "id": "sectors",
        "title": "Provincial output by industry",
        "name": "Gross Regional and Provincial Product, 2024 edition",
        "publisher": "National Economic and Social Development Council (NESDC)",
        "date": "2024 preliminary, released March 2026",
        "url": "https://www.nesdc.go.th/wp-content/uploads/2026/03/GPP-2024-On-Web-1995-2024.xlsx",
        "method": "The seven regional worksheets give gross value added at current market prices for 19 economic activities in every province. WK supplies the national accounts. Figures are millions of baht. The specialization badge shows the largest detailed activity by output, excluding subtotals.",
    },
    {
        "id": "income",
        "title": "Mean monthly income per household",
        "name": "2025 Household Socio-Economic Survey",
        "publisher": "Thailand National Statistical Office",
        "date": "2025, published 2026",
        "url": "https://www.nso.go.th/nsoweb/storage/survey_detail/2026/20260505141117_55523.pdf",
        "method": "Appendix table C.1, printed pages 165–168. Survey estimates are the arithmetic mean of monthly income in baht per household in each province. The national value is the published whole-kingdom estimate.",
    },
    {
        "id": "education",
        "title": "Tertiary attainment among Thai people aged 25 and older",
        "name": "2025 tertiary attainment indicator",
        "publisher": "Office of the Education Council, from the NSO Labour Force Survey",
        "date": "2025, third survey round",
        "url": "https://data.onec.go.th/en/dataset/25",
        "resourceUrl": "https://data.onec.go.th/dataset/a8adf1e3-4ae2-4fed-8011-e0084fbb53cd/resource/55b1099a-32e8-4b7d-8163-4fa0dfe636ae/download/untitled.csv",
        "license": "Creative Commons Attribution",
        "method": "The Council's 2568 CSV publishes the percentage of Thai people aged 25 and over with completed tertiary education in each province. It provides no national estimate.",
    },
    {
        "id": "unemployment",
        "title": "Quarterly unemployment rate",
        "name": "Provincial Labour Force Survey, fourth quarter 2025",
        "publisher": "Thailand National Statistical Office",
        "date": "October–December 2025",
        "url": "https://www.nso.go.th/nsoweb/storage/survey_detail/2026/20260210103027_88755.pdf",
        "method": "Table 1 reports the unemployment rate, as a percent of the labour force, for both sexes combined. The first table supplies the whole kingdom and Bangkok. The regional tables supply the other 76 provinces. The marks n.a. (unavailable or unobserved) and -- (very small estimate) are displayed as unavailable.",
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


def read_extract(name, ids):
    with (ROOT / "tools" / name).open(encoding="utf-8") as source:
        rows = list(csv.DictReader(source))
    values = {row["id"]: row for row in rows}
    if len(values) != len(rows) or set(values) != ids:
        raise ValueError(f"{name} must cover each of the 77 provinces and the whole kingdom exactly once")
    return values


def add_indicators(provinces):
    ids = {p["id"] for p in provinces} | {"TH"}
    indicators = read_extract("atlas-indicators.csv", ids)
    industries = read_extract("provincial-sectors.csv", ids)
    # Census table 4 and the whole-kingdom current-price accounts (sheet WK).
    national = {"id": "TH", "population": 70_275_751, "gpp": 18_683_885, "area": 513_139.5, "density": 137.0}
    for record in [*provinces, national]:
        key = record["id"]
        row = indicators[key]
        record["population2010"] = int(row["population2010"])
        record["growthRate"] = float(row["growthRate"])
        record["income"] = int(row["income"])
        record["education"] = None if key == "TH" and row["education"] == "" else float(row["education"])
        rate = row["unemployment"]
        record["unemployment"] = None if rate in {"n.a.", "--"} else float(rate)
        sectors = {k: float(v) for k, v in industries[key].items() if k != "id"}
        record["sectors"] = sectors
        record["leadingSector"] = max(sectors, key=sectors.get)

        assert len(sectors) == 19 and all(math.isfinite(v) and v >= 0 for v in sectors.values())
        assert abs(sum(sectors.values()) - record["gpp"]) <= 0.51, f"GPP disagreement for {key}"
        annual_growth = 100 * math.log(record["population"] / record["population2010"]) / 15
        assert abs(record["growthRate"] - annual_growth) <= 0.005, f"Census disagreement for {key}"
        assert record["income"] > 0
        assert record["education"] is None or 0 <= record["education"] <= 100
        assert record["unemployment"] is None or 0 <= record["unemployment"] <= 100
    for sector, total in national["sectors"].items():
        assert abs(sum(p["sectors"][sector] for p in provinces) - total) < 0.001, sector
    return national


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
        "national": add_indicators(provinces),
        "regionMethod": "NESDC economic regions. For the six-region map, Bangkok and Vicinities are grouped with Central.",
        "sources": SOURCES,
        "provinces": provinces,
    }
    destination = ROOT / "data/provinces.json"
    destination.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Built {len(provinces)} provinces at {destination}")


if __name__ == "__main__":
    main()
