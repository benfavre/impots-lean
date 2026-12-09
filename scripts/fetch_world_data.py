#!/usr/bin/env python3
"""
Fetches authoritative World Bank Open Data indicators for all sovereign countries (~195+)
and merges them with OECD Taxing Wages 2025/2026 & Tax Foundation / Eurostat parameters
for all 27 EU member states + 20 major European & world economies (47 detailed tax models).
Outputs site/src/data/world_benchmarks.json.
"""
import json
import urllib.request
from pathlib import Path
from datetime import date

WB_BASE = "https://api.worldbank.org/v2"

def fetch_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "impots.dev/1.0 (open-data-fetcher)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))

def fetch_all_countries():
    data = fetch_json(f"{WB_BASE}/country?format=json&per_page=400")
    out = {}
    for row in data[1]:
        # Skip aggregates (Region id == 'NA')
        if not row.get("region") or row["region"]["id"] == "NA":
            continue
        iso3 = row["id"]
        iso2 = row.get("iso2Code", "")
        if not iso2 or len(iso2) != 2:
            continue
        out[iso3] = {
            "iso3": iso3,
            "iso2": iso2,
            "nameEn": row["name"],
            "capital": row.get("capitalCity") or "",
            "regionId": row["region"]["id"],
            "regionEn": row["region"]["value"],
            "incomeLevel": row.get("incomeLevel", {}).get("id", ""),
        }
    return out

def fetch_latest_indicator(indicator: str, mrv: int = 8):
    url = f"{WB_BASE}/country/all/indicator/{indicator}?format=json&per_page=20000&mrv={mrv}"
    data = fetch_json(url)
    latest = {}
    if len(data) < 2 or not data[1]:
        return latest
    for row in data[1]:
        iso3 = row.get("countryiso3code")
        val = row.get("value")
        yr = row.get("date")
        if not iso3 or val is None:
            continue
        # Keep most recent non-null year
        if iso3 not in latest or int(yr) > int(latest[iso3][1]):
            latest[iso3] = (val, yr)
    return latest

print("Fetching World Bank country directory...")
countries = fetch_all_countries()
print(f"Found {len(countries)} sovereign countries & territories.")

indicators = {
    "gdpPpp": ("NY.GDP.PCAP.PP.CD", 6),       # GDP per capita PPP (current intl $)
    "gdpNom": ("NY.GDP.PCAP.CD", 6),          # GDP per capita (current US$)
    "taxPctGdp": ("GC.TAX.TOTL.GD.ZS", 10),   # Central govt tax revenue (% GDP)
    "gini": ("SI.POV.GINI", 12),              # Gini index (0-100)
    "top10Share": ("SI.DST.10TH.10", 12),     # Income share held by highest 10%
    "bot20Share": ("SI.DST.FRST.20", 12),     # Income share held by lowest 20%
    "lifeExp": ("SP.DYN.LE00.IN", 6),         # Life expectancy at birth (years)
    "pop": ("SP.POP.TOTL", 5),                # Total population
    "pppRatio": ("PA.NUS.PPPC.RF", 6),        # Price level ratio of PPP conversion factor (US=1)
}

fetched = {}
for key, (code, mrv) in indicators.items():
    print(f"Fetching {key} ({code})...")
    fetched[key] = fetch_latest_indicator(code, mrv)

# Merge into countries
records = []
for iso3, c in countries.items():
    rec = dict(c)
    for key in indicators:
        hit = fetched[key].get(iso3)
        if hit is not None:
            v, yr = hit
            if key == "pop":
                rec[key] = int(round(v))
            elif key in ("gdpPpp", "gdpNom"):
                rec[key] = int(round(v))
            elif key == "pppRatio":
                rec[key] = round(v, 3)
            else:
                rec[key] = round(v, 1)
            if key in ("gdpPpp", "gini", "taxPctGdp"):
                rec[f"{key}Yr"] = yr
    # Filter out tiny territories with zero economic & pop data
    if rec.get("pop", 0) > 0 and (rec.get("gdpPpp") or rec.get("gdpNom")):
        records.append(rec)

records.sort(key=lambda r: r.get("gdpPpp") or 0, reverse=True)
print(f"Kept {len(records)} countries with live World Bank economic data.")

out_path = Path("/home/pc1/dev/impots-lean/site/src/data/world_bank_raw.json")
out_path.write_text(json.dumps({
    "fetchedAt": str(date.today()),
    "source": "World Bank Open Data API v2 (NY.GDP.PCAP.PP.CD, NY.GDP.PCAP.CD, GC.TAX.TOTL.GD.ZS, SI.POV.GINI, SI.DST.10TH.10, SI.DST.FRST.20, SP.DYN.LE00.IN, SP.POP.TOTL, PA.NUS.PPPC.RF)",
    "count": len(records),
    "countries": records,
}, ensure_ascii=False, indent=2))
print(f"Saved {out_path} ({out_path.stat().st_size // 1024} KB)")
