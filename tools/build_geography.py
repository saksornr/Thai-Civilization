#!/usr/bin/env python3
"""Build the offline atlas geometry. Requires Python 3, GDAL Python bindings and SciPy.

Use an optional download cache: python3 tools/build_geography.py /tmp/siam-geodata
Coordinates are WGS84. Each raster sample belongs to the exact latitude and longitude
at its index; the west and north values are the centers of the first sample.
"""
import hashlib
import json
import sys
import tempfile
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from osgeo import gdal, ogr
from scipy.io import netcdf_file

ROOT = Path(__file__).resolve().parents[1]
WEST, SOUTH, EAST, NORTH = 91, 2, 111, 24
COUNTRY_EXTENT = [68, -8, 137, 38]
ogr.UseExceptions()
gdal.UseExceptions()
INPUTS = {
    "provinces.topojson": (
        "https://raw.githubusercontent.com/GeoThai/boundaries/v2026.10.23/datawrapper/provinces.topojson",
        "86ab1131b50d84089e3ce7a48a83f725c7d6ff2e4b4a0b5e72d04d3f0f5f2230",
    ),
    "world.geojson": (
        "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson",
        "3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb",
    ),
    "etopo5.nc": (
        "https://raw.githubusercontent.com/gustavo-marques/3D_global_visualization/master/etopo5.nc",
        "23600e422d59bbf7c3666090166a0d468c8ee16092f4f14e32c4e928fbcd627b",
    ),
    "gm_lc_v3_1_2.zip": (
        "https://raw.githubusercontent.com/globalmaps/gm_lc_v3/master/gm_lc_v3_1_2.zip",
        "8f72399b63aec0d27c422026c844594f06114716880d9b360bcc0af58577bf06",
    ),
}
SOURCES = [
    {"title": "Thailand provincial boundaries", "publisher": "GeoThai, from OCHA COD-AB and the Royal Thai Survey Department", "date": "2022 boundaries; GeoThai v2026.10.23", "url": "https://github.com/GeoThai/boundaries/tree/v2026.10.23", "license": "CC BY 3.0 IGO (lines); CC BY 4.0 (GeoThai codes and names)", "licenseUrl": "https://creativecommons.org/licenses/by/3.0/igo/", "method": "GeoThai dissolved province outlines, simplified along shared arcs for this atlas. Interior points serve as province markers."},
    {"title": "Neighboring countries and coastlines", "publisher": "Natural Earth", "date": "v5.1.2", "url": "https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/", "license": "Public domain", "method": "1:50 million administrative polygons clipped to southern and eastern Asia. The Thailand outline is the union of its province boundaries."},
    {"title": "Elevation and seafloor depth", "publisher": "NOAA National Geophysical Data Center", "date": "ETOPO5, 1988", "url": "https://www.pacioos.hawaii.edu/metadata/etopo5.html", "license": "Public domain, US government work", "method": "Original 5 arc-minute global relief samples in meters, cropped to Southeast Asia. A sample represents roughly 9 km; local summits, islands and shallow coasts can be smoothed at this scale."},
    {"title": "Forest, rice paddies and other land cover", "publisher": "Global Land Cover by National Mapping Organizations: GLCNMO Version 3 © Geospatial Information Authority of Japan, Chiba University and Collaborating Organizations", "date": "2013 MODIS Terra/Aqua observations; version 3", "url": "https://globalmaps.github.io/glcnmo.html", "license": "Global Map terms; attribution required", "method": "Each atlas land-cover grid cell displays the most frequent of 400 underlying 15 arc-second pixels. Province percentages allocate original pixel centers to province polygons and weight each pixel by latitude. Cropland, paddy, and crop mosaic are separate classes."},
]


def download(cache, name):
    url, checksum = INPUTS[name]
    target = cache / name
    if not target.exists():
        with urlopen(url, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != checksum:
            raise ValueError(f"Unexpected bytes downloaded for {name}")
        target.write_bytes(data)
    if hashlib.sha256(target.read_bytes()).hexdigest() != checksum:
        raise ValueError(f"Unexpected cached bytes for {name}")
    return target


def geographic_json(geom):
    return json.loads(geom.ExportToJson(options=["COORDINATE_PRECISION=4"]))


def polygons(geom):
    if geom.GetGeometryName() == "POLYGON":
        yield geom
    elif geom.GetGeometryName() in ("MULTIPOLYGON", "GEOMETRYCOLLECTION"):
        for child in geom:
            yield from polygons(child)


def multi(geom):
    result = ogr.Geometry(ogr.wkbMultiPolygon)
    for part in polygons(geom):
        if not part.IsEmpty() and part.GetArea() > 0:
            result.AddGeometry(part)
    return result


def load_provinces(topology):
    sx, sy = topology["transform"]["scale"]
    tx, ty = topology["transform"]["translate"]
    arcs = []
    for arc in topology["arcs"]:
        x = y = 0
        coords = []
        for dx, dy in arc:
            x += dx
            y += dy
            coords.append([round(x * sx + tx, 4), round(y * sy + ty, 4)])
        # Simplify each shared arc once so neighboring provinces keep identical edges.
        line = ogr.Geometry(ogr.wkbLineString)
        for lon, lat in coords:
            line.AddPoint_2D(lon, lat)
        simplified = line.Simplify(0.006).GetPoints()
        if coords[0] != coords[-1] or len(simplified) >= 4:
            coords = [list(point[:2]) for point in simplified]
        arcs.append(coords)

    records = []
    national_parts = ogr.Geometry(ogr.wkbMultiPolygon)
    for f in topology["objects"]["provinces"]["geometries"]:
        polygon_arcs = f["arcs"] if f["type"] == "MultiPolygon" else [f["arcs"]]
        geometry = []
        for polygon in polygon_arcs:
            rings = []
            for arc_ids in polygon:
                ring = []
                for i in arc_ids:
                    path = arcs[i] if i >= 0 else arcs[~i][::-1]
                    ring.extend(path[1:] if ring else path)
                rings.append(ring)
            geometry.append(rings)
        shape = ogr.CreateGeometryFromJson(json.dumps({"type": "MultiPolygon", "coordinates": geometry}))
        shape = multi(shape.MakeValid())
        assert not shape.IsEmpty()
        # A point from the largest component stays on the mainland for most provinces.
        main = max(polygons(shape), key=lambda p: p.GetArea())
        pt = main.PointOnSurface()
        p = f["properties"]
        records.append({
            "id": p["code"], "iso": "TH-" + p["code"],
            "name": p["name_en"], "nameTh": p["name_th"],
            "center": [round(pt.GetX(), 4), round(pt.GetY(), 4)], "geometry": geographic_json(shape),
        })
        for polygon in polygons(shape):
            national_parts.AddGeometry(polygon)
    assert len({r["id"] for r in records}) == 77
    return sorted(records, key=lambda r: r["id"]), multi(national_parts.UnionCascaded())


def load_countries(features, thailand):
    left, bottom, right, top = COUNTRY_EXTENT
    clip = ogr.CreateGeometryFromWkt(f"POLYGON (({left} {bottom},{right} {bottom},{right} {top},{left} {top},{left} {bottom}))")
    output = []
    for feature in features:
        p = feature["properties"]
        shape = ogr.CreateGeometryFromJson(json.dumps(feature["geometry"]))
        if not shape.Intersects(clip):
            continue
        shape = thailand if p["ADM0_A3"] == "THA" else multi(shape.Intersection(clip).SimplifyPreserveTopology(0.018))
        if shape.IsEmpty():
            continue
        output.append({"name": p["NAME_EN"], "code": p["ADM0_A3"], "geometry": geographic_json(shape)})
    return output


def load_elevation(path):
    with netcdf_file(path, mmap=False) as grid:
        lat = grid.variables["topo_lat"].data
        lon = grid.variables["topo_lon"].data
        iy = np.flatnonzero((lat >= SOUTH) & (lat <= NORTH))[::-1]
        ix = np.flatnonzero((lon >= WEST) & (lon <= EAST))
        assert (lat[iy[0]], lon[ix[0]]) == (NORTH, WEST)
        assert (lat[iy[-1]], lon[ix[-1]]) == (SOUTH, EAST)
        data = grid.variables["topo"].data[np.ix_(iy, ix)]
        assert data.shape == (265, 241) and data.min() > -10000
        return {"west": WEST, "south": SOUTH, "east": EAST, "north": NORTH, "step": 1/12,
                "rows": len(iy), "cols": len(ix), "units": "m", "values": data.ravel().tolist()}


def load_land_cover(path, elevation, provinces):
    raster = gdal.Open(f"/vsizip/{path.resolve()}/gm_lc_v3_1_2.tif")
    origin_x, px, _, origin_y, _, py = raster.GetGeoTransform()
    step = elevation["step"]
    rows, cols = elevation["rows"], elevation["cols"]
    # The land-cover window aligns with the edges around the ETOPO sample centers.
    left, top = WEST - step / 2, NORTH + step / 2
    factor = round(step / px)
    assert factor == 20
    x0, y0 = round((left - origin_x) / px), round((top - origin_y) / py)
    width, height = cols * factor, rows * factor
    land = raster.ReadAsArray(x0, y0, width, height)
    assert land.min() >= 1 and land.max() <= 20

    # Aggregate the 20x20 source pixels of each atlas cell without averaging class codes.
    blocks = land.reshape(rows, factor, cols, factor)
    best_count = np.zeros((rows, cols), dtype=np.int16)
    dominant = np.zeros((rows, cols), dtype=np.uint8)
    for code in range(1, 21):
        count = (blocks == code).sum(axis=(1, 3))
        replace = count > best_count
        dominant[replace] = code
        best_count[replace] = count[replace]

    # Keep source resolution for province summaries, including small coastal provinces.
    zones = gdal.GetDriverByName("MEM").Create("", width, height, 1, gdal.GDT_Byte)
    zones.SetProjection(raster.GetProjection())
    zones.SetGeoTransform([left, px, 0, top, 0, py])
    vector = ogr.GetDriverByName("Memory").CreateDataSource("")
    layer = vector.CreateLayer("provinces", srs=raster.GetSpatialRef(), geom_type=ogr.wkbMultiPolygon)
    layer.CreateField(ogr.FieldDefn("code", ogr.OFTInteger))
    for p in provinces:
        feature = ogr.Feature(layer.GetLayerDefn())
        feature.SetField("code", int(p["id"]))
        feature.SetGeometry(ogr.CreateGeometryFromJson(json.dumps(p["geometry"])))
        layer.CreateFeature(feature)
    gdal.RasterizeLayer(zones, [1], layer, options=["ATTRIBUTE=code"])
    counts = np.zeros(100 * 21)
    for y in range(0, height, 100):
        nrows = min(100, height - y)
        code = zones.ReadAsArray(0, y, width, nrows).astype(np.int32) * 21 + land[y:y+nrows]
        weights = np.cos(np.deg2rad(top + (np.arange(y, y + nrows) + 0.5) * py))
        counts += np.bincount(code.ravel(), weights=np.repeat(weights, width), minlength=counts.size)
    for p in provinces:
        areas = counts.reshape(100, 21)[int(p["id"])]
        assert areas.sum() > 0
        percent = 100 * areas / areas.sum()
        p["coverPct"] = {"forest": round(float(sum(percent[1:6])), 1), "cropland": round(float(percent[11]), 1),
                         "paddy": round(float(percent[12]), 1), "cropMosaic": round(float(percent[13]), 1),
                         "mangrove": round(float(percent[14]), 1), "urban": round(float(percent[18]), 1)}
    return {"west": WEST, "south": SOUTH, "east": EAST, "north": NORTH, "step": step,
            "rows": rows, "cols": cols, "values": dominant.ravel().tolist()}


def build(cache):
    cache.mkdir(parents=True, exist_ok=True)
    provinces, outline = load_provinces(json.loads(download(cache, "provinces.topojson").read_text()))
    countries = load_countries(json.loads(download(cache, "world.geojson").read_text())["features"], outline)
    elevation = load_elevation(download(cache, "etopo5.nc"))
    cover = load_land_cover(download(cache, "gm_lc_v3_1_2.zip"), elevation, provinces)
    destination = ROOT / "data" / "geo.json"
    destination.parent.mkdir(exist_ok=True)
    destination.write_text(json.dumps({"extent": COUNTRY_EXTENT, "provinces": provinces, "countries": countries, "elevation": elevation, "landCover": cover,
                                       "sources": SOURCES}, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Built {destination}: {len(provinces)} provinces, {len(countries)} countries, {len(elevation['values'])} elevation samples")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        build(Path(sys.argv[1]))
    else:
        with tempfile.TemporaryDirectory() as tmp:
            build(Path(tmp))
