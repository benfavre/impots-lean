#!/usr/bin/env python3
"""
Exports clean, documented, zero-auth public Open-Data JSON feeds into site/public/api/:
  - /api/world-summary.json  (211 World Bank countries + 80 Lean-4-verified economies)
  - /api/lean-proofs.json    (101 Lean 4 international theorems + 80 official law URLs)
  - /api/france-2026.json    (CGI Art. 197 2026 brackets, INSEE D1-P99 benchmarks, key cliffs)
"""
import json
from pathlib import Path

ROOT = Path("/home/pc1/dev/impots-lean")
API_DIR = ROOT / "site/public/api"
API_DIR.mkdir(parents=True, exist_ok=True)

wb = json.loads((ROOT / "site/src/data/world_benchmarks.json").read_text(encoding="utf-8"))
lp = json.loads((ROOT / "site/src/data/world_lean_proofs.json").read_text(encoding="utf-8"))

# 1. /api/world-summary.json
world_summary = {
    "apiVersion": "1.0",
    "license": "CC-BY-4.0 / MIT (impots.dev)",
    "fetchedAt": wb["fetchedAt"],
    "coverage": {
        "worldBankCountries": wb["totalCountries"],
        "leanVerifiedCountries": lp["countryCount"],
        "eu27": lp["eu27Count"],
        "oecd": lp["oecdCount"],
        "g20Sovereign": lp["g20Count"],
        "gcc": lp["gccCount"],
        "leanInternationalTheorems": lp["theoremCount"],
        "sorryCount": lp["sorryCount"],
    },
    "sources": wb["sources"],
    "countries": wb["countries"],
}
(API_DIR / "world-summary.json").write_text(
    json.dumps(world_summary, ensure_ascii=False, separators=(",", ":")),
    encoding="utf-8",
)

# 2. /api/lean-proofs.json
lean_api = {
    "apiVersion": "1.0",
    "license": "MIT (github.com/benfavre/impots-lean)",
    **lp,
}
(API_DIR / "lean-proofs.json").write_text(
    json.dumps(lean_api, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

# 3. /api/france-2026.json
france_2026 = {
    "apiVersion": "1.0",
    "license": "MIT (impots.dev)",
    "law": "LOI n° 2026-103 du 19 février 2026 (LFI 2026) & LFSS 2026",
    "leanToolchain": lp["leanToolchain"],
    "irBrackets2026": [
        {"fromEur": 0, "toEur": 11600, "ratePct": 0},
        {"fromEur": 11600, "toEur": 29579, "ratePct": 11},
        {"fromEur": 29579, "toEur": 84577, "ratePct": 30},
        {"fromEur": 84577, "toEur": 181917, "ratePct": 41},
        {"fromEur": 181917, "toEur": None, "ratePct": 45},
    ],
    "keyThresholds2026": {
        "pfuRatePct": 31.4,
        "rgdu3SmicCliffEur": 65629,
        "ifiEntryThresholdEur": 1300000,
        "exitTaxPortfolioThresholdEur": 800000,
        "directChildEstateAllowanceEur": 100000,
        "cdhrSingleThresholdEur": 250000,
        "cdhrCoupleThresholdEur": 500000,
    },
    "inseeBenchmarksMonthlyNetEqtpEur": {
        "D1": 1460,
        "D2": 1650,
        "D3": 1840,
        "D4": 2030,
        "median_D5": 2240,
        "mean": 2780,
        "D6": 2480,
        "D7": 2790,
        "D8": 3240,
        "D9": 4360,
        "P95": 5650,
        "P99": 10450,
    },
    "inseeLivingStandardThresholdsMonthlyUcEur": {
        "poverty60Pct": 1288,
        "median": 2147,
        "wealthy2xMedian": 4294,
    },
}
(API_DIR / "france-2026.json").write_text(
    json.dumps(france_2026, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

for f in sorted(API_DIR.glob("*.json")):
    print(f"Wrote {f}: {f.stat().st_size // 1024} KB")
