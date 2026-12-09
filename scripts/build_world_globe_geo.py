#!/usr/bin/env python3
"""
Pulls 2024 country border polygons from https://histoglobe.staging.inklura.fr/
(data/borders/2024_2024.json & data/polities.json), maps polities to ISO3 codes
matching site/src/data/world_benchmarks.json, lightly simplifies rings for fast
60fps 3D orthographic Canvas rendering, and writes site/public/data/world_globe_geo.json.
"""
import json
import math
import re
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path("/home/pc1/dev/impots-lean")
WB_PATH = ROOT / "site/src/data/world_benchmarks.json"
OUT_PATH = ROOT / "site/public/data/world_globe_geo.json"
OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

BORDERS_URL = "https://histoglobe.staging.inklura.fr/data/borders/2024_2024.json"
POLITIES_URL = "https://histoglobe.staging.inklura.fr/data/polities.json"

def fetch_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "impots-dev-globe-builder/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))

def norm(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()

# Explicit overrides for HistoGlobe historical/official polity slugs -> World Bank ISO3
SLUG_OVERRIDES = {
    "french-fifth-republic": "FRA",
    "swiss-confederation": "CHE",
    "principality-of-monaco": "MCO",
    "democratic-republic-of-the-congo": "COD",
    "republic-of-the-congo": "COG",
    "republic-of-sudan": "SDN",
    "south-sudan": "SSD",
    "islamic-republic-of-iran": "IRN",
    "state-of-libya": "LBY",
    "republic-of-chad": "TCD",
    "venezuela": "VEN",
    "union-of-myanmar": "MMR",
    "federal-republic-of-somalia": "SOM",
    "republic-of-cameroon": "CMR",
    "republic-of-yemen": "YEM",
    "republic-of-iraq": "IRQ",
    "republic-of-uzbekistan": "UZB",
    "socialist-republic-of-vietnam": "VNM",
    "communist-laos": "LAO",
    "republic-of-uganda": "UGA",
    "republic-of-belarus": "BLR",
    "kyrgyzstan": "KGZ",
    "kingdom-of-cambodia": "KHM",
    "republic-of-tajikistan": "TJK",
    "democratic-people-s-republic-of-korea": "PRK",
    "state-of-eritrea": "ERI",
    "syria": "SYR",
    "republic-of-azerbaijan": "AZE",
    "mujahideen": "AFG",
    "kingdom-of-bhutan": "BTN",
    "republic-of-guinea-bissau": "GNB",
    "republic-of-el-salvador": "SLV",
    "republic-of-fiji": "FJI",
    "commonwealth-of-the-bahamas": "BHS",
    "east-timor": "TLS",
    "republic-of-the-gambia": "GMB",
    "republic-of-cabo-verde": "CPV",
    "sultanate-of-brunei": "BRN",
    "republic-of-trinidad-and-tobago": "TTO",
    "commonwealth-of-dominica": "DMA",
    "saint-lucia": "LCA",
    "saint-vincent": "VCT",
    "saint-kitts": "KNA",
    "micronesia": "FSM",
    "gaza-hamas": "PSE",
    "estado-novo": "PRT",
    "united-states-of-america": "USA",
    "russian-federation": "RUS",
    "people-s-republic-of-china": "CHN",
    "republic-of-korea": "KOR",
    "republic-of-turkey": "TUR",
    "egypt": "EGY",
    "arab-republic-of-egypt": "EGY",
    "slovak-republic": "SVK",
    "czech-republic": "CZE",
}

# Fallback lon/lat centroids for microstates & city-states whose polygons may be tiny or absent
PIN_CENTROIDS = {
    "SGP": (103.82, 1.35),
    "HKG": (114.17, 22.32),
    "MCO": (7.42, 43.74),
    "AND": (1.52, 42.51),
    "MLT": (14.51, 35.90),
    "LUX": (6.13, 49.61),
    "CYP": (33.43, 35.13),
    "QAT": (51.18, 25.35),
    "ARE": (53.85, 23.42),
    "BHR": (50.55, 26.07),
    "ISR": (34.85, 31.05),
    "CHE": (8.23, 46.82),
    "BEL": (4.47, 50.50),
    "NLD": (5.29, 52.13),
    "FRA": (2.21, 46.23),
}

def pt_seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

def simplify_ring(pts, tol):
    if len(pts) <= 6:
        return pts
    # Iterative Douglas-Peucker
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        max_d = 0.0
        idx = -1
        ax, ay = pts[s]
        bx, by = pts[e]
        for i in range(s + 1, e):
            d = pt_seg_dist(pts[i][0], pts[i][1], ax, ay, bx, by)
            if d > max_d:
                max_d = d
                idx = i
        if max_d > tol and idx != -1:
            keep[idx] = True
            stack.append((s, idx))
            stack.append((idx, e))
    return [pts[i] for i in range(len(pts)) if keep[i]]

def ring_area(pts):
    a = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5

def main():
    wb = json.loads(WB_PATH.read_text(encoding="utf-8"))
    wb_by_en = {norm(c["nameEn"]): c["iso3"] for c in wb["countries"]}
    wb_by_fr = {norm(c["nameFr"]): c["iso3"] for c in wb["countries"]}
    valid_iso3 = {c["iso3"] for c in wb["countries"]}

    # Also match stripped prefixes like "republic of ", "kingdom of ", "federal republic of "
    def lookup_iso(slug, pol):
        if slug in SLUG_OVERRIDES and SLUG_OVERRIDES[slug] in valid_iso3:
            return SLUG_OVERRIDES[slug]
        for candidate in (pol.get("n", ""), pol.get("fr", ""), slug.replace("-", " ")):
            nc = norm(candidate)
            if nc in wb_by_en:
                return wb_by_en[nc]
            if nc in wb_by_fr:
                return wb_by_fr[nc]
            # Strip common political prefixes
            stripped = re.sub(r"^(the |federal |islamic |democratic |socialist |people s |arab |bolivarian |co operative |plurinational |oriental |independent |sovereign )*(republic|kingdom|principality|grand duchy|duchy|commonwealth|state|federation|sultanate|emirate|union|confederation) of (the )?", "", nc).strip()
            if stripped in wb_by_en:
                return wb_by_en[stripped]
            if stripped in wb_by_fr:
                return wb_by_fr[stripped]
        return None

    borders = fetch_json(BORDERS_URL)
    polities = fetch_json(POLITIES_URL)
    q = borders.get("quantization", 100)

    by_iso = {}
    unmatched = []
    for row in borders["rows"]:
        slug = row["i"]
        pol = polities.get(slug, {})
        iso = lookup_iso(slug, pol)
        if not iso:
            unmatched.append(slug)
            continue

        rings_out = by_iso.setdefault(iso, [])
        # HistoGlobe format: row["p"] is list of polygons, each polygon is list of rings [outer, hole...], each ring is flat [lon*q, lat*q, ...]
        for poly in row.get("p", []):
            if not poly:
                continue
            outer = poly[0]
            if len(outer) < 6:
                continue
            pts = [(outer[k] / q, outer[k + 1] / q) for k in range(0, len(outer) - 1, 2)]
            area = ring_area(pts)
            # Keep main landmasses & notable islands; filter microscopic specks except if country has no larger ring yet
            if area < 0.08 and len(rings_out) >= 3:
                continue
            tol = 0.22 if area > 40 else (0.14 if area > 5 else 0.07)
            simp = simplify_ring(pts, tol)
            if len(simp) < 3:
                simp = pts[:min(len(pts), 6)]
            # Quantize to 0.1 deg (int * 10) for ultra-compact payload
            flat = []
            for lon, lat in simp:
                flat.append(round(lon * 10))
                flat.append(round(lat * 10))
            rings_out.append((area, flat))

    # Build final compact structure
    features = []
    for iso, ring_list in sorted(by_iso.items()):
        # Sort rings largest-first and cap at 12 largest rings per country (covers archipelagos cleanly)
        ring_list.sort(key=lambda r: -r[0])
        kept = ring_list[:12]
        # Compute centroid from largest ring (or override for clean France/US/etc. metropolitan focus)
        if iso in PIN_CENTROIDS:
            clon, clat = PIN_CENTROIDS[iso]
        else:
            main = kept[0][1]
            xs = [main[k] / 10.0 for k in range(0, len(main), 2)]
            ys = [main[k + 1] / 10.0 for k in range(0, len(main), 2)]
            clon = round(sum(xs) / len(xs), 2)
            clat = round(sum(ys) / len(ys), 2)
        features.append({
            "id": iso,
            "c": [round(clon * 10), round(clat * 10)],
            "r": [r[1] for r in kept],
        })

    # Add pin-only entries for key microstates/city-states not already in polygons (e.g. Hong Kong, Andorra)
    present = {f["id"] for f in features}
    for iso, (clon, clat) in PIN_CENTROIDS.items():
        if iso not in present and iso in valid_iso3:
            features.append({
                "id": iso,
                "c": [round(clon * 10), round(clat * 10)],
                "r": [],
            })

    out = {
        "source": "histoglobe.staging.inklura.fr (2024 borders)",
        "scale": 10,
        "count": len(features),
        "countries": features,
    }
    OUT_PATH.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {OUT_PATH}: {len(features)} countries ({OUT_PATH.stat().st_size // 1024} KB), unmatched slugs: {len(unmatched)} -> {unmatched}")

if __name__ == "__main__":
    main()
