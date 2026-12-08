#!/usr/bin/env python3
"""
CLI Pre-Enactment Bill Linter for French Finance Bills (Projet de loi de finances — PLF).

Usage:
  python3 scripts/lint_plf.py --repeal CGI:197 CGI:200
  python3 scripts/lint_plf.py --check-text "Les dispositions de l'article 1609 İ et de l'article 1664 s'appliquent."
  python3 scripts/lint_plf.py --plf-json examples/plf_2027_demo.json
"""

import argparse
import json
import re
import sys
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")
BUILD_DIR = BASE_DIR / "build"


def load_data():
    meta = json.loads((BUILD_DIR / "corpus_meta.json").read_text(encoding="utf-8"))
    summary = json.loads((BUILD_DIR / "refs_summary.json").read_text(encoding="utf-8"))
    traced = json.loads((BUILD_DIR / "traced_defects.json").read_text(encoding="utf-8"))
    refs = summary["resolved"] + summary["unresolved_active"]
    return meta, refs, traced


def lint_repeals(meta: dict, refs: list[dict], targets: list[str]) -> list[dict]:
    findings = []
    target_set = set(targets)
    for tgt in targets:
        if tgt not in meta:
            findings.append({
                "severity": "WARNING",
                "category": "REPEAL_NONEXISTENT",
                "target": tgt,
                "message": f"Proposed repeal target {tgt} does not exist in the current corpus.",
            })
            continue
        callers = sorted({
            r["source_id"]
            for r in refs
            if r["target_id"] == tgt and r["source_id"] not in target_set
        })
        if callers:
            findings.append({
                "severity": "ERROR",
                "category": "CASCADING_DANGLING_REF",
                "target": tgt,
                "broken_count": len(callers),
                "sample_callers": callers[:12],
                "message": (
                    f"Repealing {tgt} leaves {len(callers)} active cross-reference(s) dangling "
                    f"(e.g. {', '.join(callers[:8])})."
                ),
            })
    return findings


def lint_draft_text(meta: dict, text: str) -> list[dict]:
    from parse_corpus import extract_references
    all_by_code: dict[str, set[str]] = {}
    for a in meta.values():
        all_by_code.setdefault(a["code"], set()).add(a["num"])
    dummy = {
        "id": "PLF:DRAFT",
        "code": "CGI",
        "num": "DRAFT",
        "body": text,
    }
    refs = extract_references(dummy, all_by_code)
    findings = []
    for r in refs:
        if r.get("has_unicode_anomaly"):
            findings.append({
                "severity": "ERROR",
                "category": "UNICODE_HOMOGLYPH_TYPO",
                "target": r["target_id"],
                "message": f"Draft cites '{r['target_id']}' containing a non-ASCII homoglyph character (e.g. Turkish İ U+0130).",
            })
        elif r["target_id"] not in meta:
            findings.append({
                "severity": "ERROR",
                "category": "UNRESOLVED_REF",
                "target": r["target_id"],
                "message": f"Draft cites '{r['target_id']}', which does not exist in the active 2026 French tax corpus.",
            })
        else:
            tgt = meta[r["target_id"]]
            if tgt["etat"] == "ABROGE":
                findings.append({
                    "severity": "ERROR",
                    "category": "REF_TO_ABROGE",
                    "target": r["target_id"],
                    "message": f"Draft cites '{r['target_id']}', which is marked ABROGE (date_fin={tgt['date_fin']}).",
                })
            elif tgt["etat"] == "ABROGE_DIFF" and tgt["date_fin"] < "2200-01-01":
                findings.append({
                    "severity": "WARNING",
                    "category": "TEMPORAL_CLIFF",
                    "target": r["target_id"],
                    "message": f"Draft cites '{r['target_id']}', scheduled for repeal on {tgt['date_fin']}.",
                })
    return findings


def main():
    parser = argparse.ArgumentParser(description="Pre-enactment French Finance Bill (PLF) Linter")
    parser.add_argument("--repeal", nargs="*", default=[], help="Article IDs proposed for repeal (e.g. CGI:197 CGI:200)")
    parser.add_argument("--check-text", type=str, default="", help="Draft French statutory text to lint")
    parser.add_argument("--plf-json", type=str, default="", help="Path to a JSON draft PLF file")
    args = parser.parse_args()

    meta, refs, _ = load_data()
    findings = []

    if args.plf_json:
        bill = json.loads(Path(args.plf_json).read_text(encoding="utf-8"))
        print(f"=== Linting PLF: {bill.get('title', args.plf_json)} ===")
        findings.extend(lint_repeals(meta, refs, bill.get("repeals", [])))
        for art in bill.get("draft_articles", []):
            for f in lint_draft_text(meta, art.get("text", "")):
                f["draft_article"] = art.get("num", "?")
                findings.append(f)

    if args.repeal:
        findings.extend(lint_repeals(meta, refs, args.repeal))
    if args.check_text:
        findings.extend(lint_draft_text(meta, args.check_text))

    if not findings:
        print("OK: 0 errors or warnings found.")
        return

    errors = [f for f in findings if f["severity"] == "ERROR"]
    warnings = [f for f in findings if f["severity"] == "WARNING"]
    print(f"Found {len(errors)} ERROR(s) and {len(warnings)} WARNING(s):")
    for f in findings:
        print(f"  [{f['severity']}] ({f['category']}) {f['message']}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
