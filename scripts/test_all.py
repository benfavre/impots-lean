#!/usr/bin/env python3
"""End-to-end verification suite for ImpotsLean (Lean 4 binary, all 8 rule modules,
BOFiP full audit, Live Sénat PLF 2027 audit, 10,526-case fuzzing, Web Explorer API, and report.html)."""

import json
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")


def test_lean_cli():
    for sub in ["audit", "rules", "lint"]:
        res = subprocess.run(
            ["lake", "exe", "impots-check", sub],
            cwd=str(BASE_DIR / "lean"),
            capture_output=True, text=True, check=True, timeout=30,
        )
        assert res.returncode == 0, f"impots-check {sub} failed"
        if sub == "audit":
            assert "7439" in res.stdout and "13063" in res.stdout
            assert "Kernel-witnessed defects:     31" in res.stdout
        elif sub == "rules":
            assert "+4250.00 € cliff" in res.stdout
            assert "+1,250 € entry cliff" in res.stdout
            assert "43.5% décote/30% bracket collision" in res.stdout
            assert "+9970.00 €" in res.stdout
            assert "+500 € entry cliff" in res.stdout
            assert "18194.35 €" in res.stdout
        elif sub == "lint":
            assert "CASCADING_DANGLING_REF" in res.stdout
            assert "EFFET_DE_SEUIL_OVER_100PCT" in res.stdout
    print("[PASS] Lean 4 compiled binary (`lake exe impots-check audit|rules|lint` — all 8 tax domains)")


def test_phase1_artifacts():
    plf = json.loads((BASE_DIR / "build" / "live_plf_audit.json").read_text())
    assert plf["amendments_scanned"] >= 5000
    assert plf["counts"]["total_findings"] >= 300
    assert plf["counts"]["adopted_amendments_with_findings"] >= 15

    bf = json.loads((BASE_DIR / "build" / "bofip_full_audit.json").read_text())
    assert bf["corpus_summary"]["total_bofip_docs_audited"] >= 9000
    assert bf["headline_counts"]["unique_repealed_articles_cited_in_bofip"] >= 600
    assert bf["headline_counts"]["turkish_dotted_i_hits_total"] >= 2

    fz = json.loads((BASE_DIR / "build" / "fuzz_report.json").read_text())
    assert fz["summary"]["total_cases"] >= 10000
    assert fz["summary"]["discrepancy_count"] == 0
    assert fz["summary"]["exact_agreement_rate_pct"] == 100.0

    # Check setup_data.sh syntax
    r = subprocess.run(["bash", "-n", str(BASE_DIR / "scripts" / "setup_data.sh")], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    print("[PASS] Phase 1 artifacts (Live Sénat PLF 2027, 9,182-doc BOFiP, 10,526 fuzz cases, setup_data.sh)")


def test_report_html():
    txt = (BASE_DIR / "report.html").read_text(encoding="utf-8")
    m = re.search(r"<script>([\s\S]+)</script>", txt)
    assert m, "No script block in report.html"
    r = subprocess.run(["node", "--check"], input=m.group(1), text=True, capture_output=True)
    assert r.returncode == 0, f"report.html JS error: {r.stderr}"
    for needle in ["13,063", "227", "984", "99.7%", "67.2%", "5,107", "10,526", "622"]:
        assert needle in txt, f"Missing expected content in report.html: {needle}"
    print("[PASS] Standalone report.html JS syntax & synced metrics")


def test_web_explorer_api():
    proc = subprocess.Popen(
        [sys.executable, str(BASE_DIR / "scripts" / "serve_explorer.py"), "--port", "18765"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    try:
        for _ in range(30):
            try:
                with urllib.request.urlopen("http://127.0.0.1:18765/api/health", timeout=2) as r:
                    health = json.loads(r.read().decode())
                    if health.get("ok"):
                        break
            except Exception:
                time.sleep(0.15)
        else:
            raise RuntimeError("Web explorer failed to start")

        assert health["articles"] == 7439
        assert health["refs"] == 13063

        html_page = urllib.request.urlopen("http://127.0.0.1:18765/", timeout=3).read().decode()
        assert "ImpotsLean" in html_page and "PLF 2027" in html_page

        data = json.loads(urllib.request.urlopen("http://127.0.0.1:18765/api/data", timeout=5).read().decode())
        assert len(data["unicode_typos"]) == 11
        assert len(data["dead_subdivisions"]) == 3
        assert len(data["wrong_prefixes"]) == 4
        assert len(data["dangling_repealed"]) == 227
        assert data["bofip_full_summary"]["corpus_summary"]["total_bofip_docs_audited"] == 9182
        assert data["live_plf"]["amendments_scanned"] == 5107
        assert data["fuzz_summary"]["summary"]["discrepancy_count"] == 0

        req = urllib.request.Request(
            "http://127.0.0.1:18765/api/lint",
            data=json.dumps({
                "repeals": ["CGI:197", "CGI:39"],
                "draft_text": "Les taxes de l'article 1609 İ et de l'article 1664 s'appliquent.",
            }).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        lint_res = json.loads(urllib.request.urlopen(req, timeout=5).read().decode())
        cats = {f["category"] for f in lint_res["findings"]}
        assert "CASCADING_DANGLING_REF" in cats
        assert "UNICODE_HOMOGLYPH_TYPO" in cats
        assert "UNRESOLVED_REF" in cats
        assert lint_res["error_count"] >= 4
        print("[PASS] Web Explorer HTML + /api/health + /api/data (full BOFiP/PLF/Fuzz) + POST /api/lint")
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def main():
    test_lean_cli()
    test_phase1_artifacts()
    test_report_html()
    test_web_explorer_api()
    print("\nALL END-TO-END TESTS PASSED!")


if __name__ == "__main__":
    main()
