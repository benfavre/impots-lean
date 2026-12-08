#!/usr/bin/env python3
"""
Cross-verifies official DGFiP BOFiP administrative doctrine (9,182 live publications on
data.economie.gouv.fr, legally opposable under LPF Art. L. 80 A) against the live Dec 2026 CGI:
  1. Detects live BOFiP documents still referencing repealed CGI articles (e.g. 199 quater B,
     235 ter ZAA, 1664, 1681 A, 1385, 39 quinquies H, 199 undecies).
  2. Checks for numeric threshold / parameter lag between live BOFiP doctrine and 2026 CGI
     (IR Art. 197 brackets & décote, Micro-BIC Art. 50-0, Micro-BNC Art. 102 ter, TVA Art. 293 B).
  3. Checks whether Turkish dotted 'İ' (U+0130) typos also leaked into BOFiP.
"""

import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")
BUILD_DIR = BASE_DIR / "build"
API_BASE = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/bofip-vigueur/records"


def query_bofip(where: str, limit: int = 10, select: str = "identifiant_juridique,titre,debut_de_validite,permalien,contenu") -> dict:
    params = urllib.parse.urlencode({"where": where, "limit": limit, "select": select})
    url = f"{API_BASE}?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "ImpotsLean-Audit/1.0"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    print("Querying official DGFiP BOFiP open-data API (bofip-vigueur)...")

    # 1. Check live BOFiP docs citing recently repealed CGI articles
    repealed_targets = [
        ("CGI:199 quater B", "199 quater B", "2025-02-16", "LOI n° 2025-127 (LF 2025)"),
        ("CGI:235 ter ZAA", "235 ter ZAA", "2026-07-01", "Décret n° 2026-562"),
        ("CGI:1664", "article 1664", "2019-01-01", "LOI n° 2016-1917 (LF 2017 / PAS)"),
        ("CGI:1681 A", "1681 A", "2019-01-01", "LOI n° 2016-1917 (LF 2017 / PAS)"),
        ("CGI:39 quinquies H", "39 quinquies H", "2019-01-01", "LOI n° 2018-1317 (LF 2019)"),
        ("CGI:1385", "article 1385", "2021-01-01", "LOI n° 2019-1479 (LF 2020)"),
        ("CGI:199 undecies", "article 199 undecies", "2003-08-31", "LOI n° 2003-590"),
    ]

    stale_bofip_citations = []
    for cid, phrase, rep_date, rep_law in repealed_targets:
        try:
            res = query_bofip(f'contenu LIKE "%{phrase}%"', limit=5)
            total = res.get("total_count", 0)
            samples = []
            for row in res.get("results", []):
                txt = row.get("contenu", "") or ""
                # Check if the mention is NOT explicitly marked as repealed/abrogé nearby
                m = re.search(re.escape(phrase), txt, re.I)
                snippet = ""
                mentions_abroge = False
                if m:
                    s0 = max(0, m.start() - 60)
                    s1 = min(len(txt), m.end() + 100)
                    snippet = txt[s0:s1].replace("\n", " ").strip()
                    mentions_abroge = bool(re.search(r"abrog|supprim|ancien|antérieur", snippet, re.I))
                samples.append({
                    "bofip_id": row.get("identifiant_juridique"),
                    "titre": row.get("titre"),
                    "debut_de_validite": row.get("debut_de_validite"),
                    "permalien": row.get("permalien"),
                    "mentions_abroge_nearby": mentions_abroge,
                    "snippet": snippet,
                })
            stale_bofip_citations.append({
                "repealed_cgi": cid,
                "repealed_date": rep_date,
                "repealed_by": rep_law,
                "live_bofip_doc_count": total,
                "samples": samples,
            })
            print(f"  BOFiP citing repealed {cid:20s}: {total:4d} live BOFiP doc(s)")
        except Exception as e:
            print(f"  [warn] query failed for {cid}: {e}")

    # 2. Check numeric threshold lag: 2026 CGI values vs live BOFiP doctrine
    threshold_checks = [
        {
            "domain": "Impôt sur le revenu — Barème (CGI Art. 197 I-1)",
            "cgi_article": "CGI:197",
            "cgi_2026_value": "11 600 € / 29 579 € / 84 577 € / 181 917 €",
            "bofip_id_prefix": "BOI-IR-LIQ-20-10",
            "expected_2026_token": "11 600",
            "stale_old_tokens": ["11 497", "11 294", "10 777"],
        },
        {
            "domain": "Impôt sur le revenu — Décote (CGI Art. 197 I-4-a)",
            "cgi_article": "CGI:197",
            "cgi_2026_value": "897 € (célibataire) / 1 483 € (couple), taux 45,25 %",
            "bofip_id_prefix": "BOI-IR-LIQ-20-20-30",
            "expected_2026_token": "897",
            "stale_old_tokens": ["889", "873", "833"],
        },
        {
            "domain": "Micro-BIC — Seuils triennaux 2026 (CGI Art. 50-0)",
            "cgi_article": "CGI:50-0",
            "cgi_2026_value": "203 100 € (ventes) / 83 600 € (services) / 15 000 € (meublés non classés)",
            "bofip_id_prefix": "BOI-BIC-DECLA-10-10-20",
            "expected_2026_token": "203 100",
            "stale_old_tokens": ["188 700", "176 200", "77 700"],
        },
        {
            "domain": "Micro-BNC — Seuil triennal 2026 (CGI Art. 102 ter)",
            "cgi_article": "CGI:102 ter",
            "cgi_2026_value": "83 600 € (abattement 34 %, min 305 €)",
            "bofip_id_prefix": "BOI-BNC-DECLA-20-10",
            "expected_2026_token": "83 600",
            "stale_old_tokens": ["77 700", "72 600"],
        },
        {
            "domain": "TVA — Franchise en base (CGI Art. 293 B)",
            "cgi_article": "CGI:293 B",
            "cgi_2026_value": "85 000 € / 93 500 € (biens) et 37 500 € / 41 250 € (services)",
            "bofip_id_prefix": "BOI-TVA-DECLA-40-10-20",
            "expected_2026_token": "85 000",
            "stale_old_tokens": ["91 900", "36 800"],
        },
    ]

    threshold_results = []
    for chk in threshold_checks:
        try:
            res = query_bofip(f'identifiant_juridique LIKE "{chk["bofip_id_prefix"]}%"', limit=5)
            rows = res.get("results", [])
            has_2026 = False
            found_stale = []
            docs = []
            for r in rows:
                txt = (r.get("contenu", "") or "").replace("\u00a0", " ").replace("\u202f", " ")
                if chk["expected_2026_token"] in txt:
                    has_2026 = True
                stale_here = [tok for tok in chk["stale_old_tokens"] if tok in txt]
                found_stale.extend(stale_here)
                docs.append({
                    "bofip_id": r.get("identifiant_juridique"),
                    "titre": r.get("titre"),
                    "debut_de_validite": r.get("debut_de_validite"),
                    "permalien": r.get("permalien"),
                    "has_2026_value": chk["expected_2026_token"] in txt,
                    "stale_values_found": stale_here,
                })
            status = "SYNCED" if has_2026 else ("DIVERGENT_STALE_BOFIP" if found_stale else "NOT_FOUND_IN_PREFIX")
            threshold_results.append({
                **chk,
                "status": status,
                "stale_tokens_found": sorted(set(found_stale)),
                "docs": docs,
            })
            print(f"  [{status:21s}] {chk['domain']} (docs={len(docs)}, stale={sorted(set(found_stale))})")
        except Exception as e:
            print(f"  [warn] threshold check failed for {chk['domain']}: {e}")

    # 3. Check Turkish İ typo in BOFiP
    bofip_unicode_hits = []
    for bad in ["1609 İ", "1383 İ", "1464 İ", "223 İ"]:
        try:
            res = query_bofip(f'contenu LIKE "%{bad}%"', limit=3, select="identifiant_juridique,titre,debut_de_validite,permalien")
            bofip_unicode_hits.append({"query": bad, "total_count": res.get("total_count", 0), "results": res.get("results", [])})
        except Exception:
            pass

    out = {
        "source": "data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/bofip-vigueur",
        "stale_bofip_citations": stale_bofip_citations,
        "threshold_divergences": threshold_results,
        "bofip_unicode_hits": bofip_unicode_hits,
    }
    (BUILD_DIR / "bofip_audit.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nSaved BOFiP audit to {BUILD_DIR / 'bofip_audit.json'}")


if __name__ == "__main__":
    main()
