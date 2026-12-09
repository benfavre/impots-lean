#!/usr/bin/env python3
"""
Fetches real multi-year World Bank Open Data time series (2000, 2005, 2010, 2015,
2020, 2024) for GDP per capita PPP (NY.GDP.PCAP.PP.CD), Gini inequality (SI.POV.GINI),
and Tax revenue % GDP (GC.TAX.TOTL.GD.ZS), producing compact site/public/data/world_history.json
for the HistoGlobe-style 3D globe time slider.
"""
import json
import urllib.request
from pathlib import Path

OUT_PATH = Path("/home/pc1/dev/impots-lean/site/public/data/world_history.json")
WB_BENCH = Path("/home/pc1/dev/impots-lean/site/src/data/world_benchmarks.json")

YEARS = [2000, 2005, 2010, 2015, 2020, 2024]
INDICATORS = {
    "gdp": "NY.GDP.PCAP.PP.CD",
    "gini": "SI.POV.GINI",
    "tax": "GC.TAX.TOTL.GD.ZS",
}

def fetch_indicator_range(code: str):
    url = f"https://api.worldbank.org/v2/country/all/indicator/{code}?date=1998:2024&format=json&per_page=10000"
    req = urllib.request.Request(url, headers={"User-Agent": "impots-dev-history/1.0"})
    with urllib.request.urlopen(req, timeout=45) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    if not isinstance(payload, list) or len(payload) < 2 or not payload[1]:
        return {}
    # Collect all non-null observations per iso3: {iso3: {year: value}}
    obs = {}
    for row in payload[1]:
        iso3 = row.get("countryiso3code")
        val = row.get("value")
        yr = row.get("date")
        if not iso3 or len(iso3) != 3 or val is None or not yr:
            continue
        obs.setdefault(iso3, {})[int(yr)] = float(val)
    return obs

def nearest_val(year_map: dict, target_yr: int, max_window: int = 3):
    if target_yr in year_map:
        return year_map[target_yr]
    for delta in range(1, max_window + 1):
        if target_yr - delta in year_map:
            return year_map[target_yr - delta]
        if target_yr + delta in year_map:
            return year_map[target_yr + delta]
    return None

def main():
    wb = json.loads(WB_BENCH.read_text(encoding="utf-8"))
    valid_iso = {c["iso3"] for c in wb["countries"]}

    raw_obs = {}
    for key, ind in INDICATORS.items():
        print(f"Fetching {ind} (1998–2024)...")
        raw_obs[key] = fetch_indicator_range(ind)

    # Output format: { years: [...], gdp: { ISO3: [v2000, v2005, ...] }, gini: {...}, tax: {...} }
    out = {
        "source": "World Bank Open Data API v2 (1998–2024)",
        "years": YEARS,
        "gdp": {},
        "gini": {},
        "tax": {},
    }

    for key in INDICATORS:
        series_map = {}
        for iso in sorted(valid_iso):
            ym = raw_obs[key].get(iso)
            if not ym:
                continue
            vals = []
            has_any = False
            for yr in YEARS:
                v = nearest_val(ym, yr, max_window=3 if key != "gdp" else 2)
                if v is not None:
                    has_any = True
                    vals.append(round(v) if key == "gdp" else round(v, 1))
                else:
                    vals.append(None)
            if has_any:
                series_map[iso] = vals
        out[key] = series_map

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(
        f"Wrote {OUT_PATH}: gdp={len(out['gdp'])}, gini={len(out['gini'])}, "
        f"tax={len(out['tax'])} countries ({OUT_PATH.stat().st_size // 1024} KB)"
    )

if __name__ == "__main__":
    main()
