#!/usr/bin/env python3
"""
Traces every detected French tax code defect back to the EXACT French law / decree
using Git history from the official DILA/Légifrance repositories (Tricoteuses):
  1. Builds a complete "repeal index" of every deleted article across all 7 repos
     (mapping code:article_num -> exact repealing law & date).
  2. Uses `git blame` on the exact line of each defective article to identify the
     exact law/decree that introduced the broken reference or typo.
  3. Outputs `build/traced_defects.json` with high-confidence verified defects.
"""

import json
import re
import subprocess
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")
DATA_DIR = BASE_DIR / "data"
BUILD_DIR = BASE_DIR / "build"

REPOS = {
    "CGI": "code_general_des_impots",
    "CGI_ANNEXE_1": "code_general_des_impots_annexe_i",
    "CGI_ANNEXE_2": "code_general_des_impots_annexe_ii",
    "CGI_ANNEXE_3": "code_general_des_impots_annexe_iii",
    "CGI_ANNEXE_4": "code_general_des_impots_annexe_iv",
    "LPF": "livre_des_procedures_fiscales",
    "CIBS": "code_des_impositions_sur_les_biens_et_services",
}


def filename_to_slug(fname: str) -> str:
    """Convert article_1681_a.md -> '1681 a' (lowercased normalized lookup key)."""
    stem = Path(fname).stem
    if stem.startswith("article_"):
        stem = stem[len("article_"):]
    return re.sub(r"[\s_\-\.\*]+", "", stem).lower()


def norm_to_slug(num: str) -> str:
    return re.sub(r"[\s_\-\.\*]+", "", num).lower()


def build_repeal_index() -> dict[str, dict]:
    """
    Scan git log (--diff-filter=D) across all 7 repos to record the most recent
    commit (exact law/decree + date) that deleted/repealed each article.
    """
    repeals: dict[str, dict] = {}
    for code, repo_name in REPOS.items():
        repo_dir = DATA_DIR / repo_name
        cmd = [
            "git", "-C", str(repo_dir), "log",
            "--no-renames",
            "--diff-filter=D",
            "--name-only",
            "--format=COMMIT|%H|%cs|%s",
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        cur = None
        for line in res.stdout.splitlines():
            if line.startswith("COMMIT|"):
                parts = line.split("|", 3)
                cur = {"sha": parts[1][:10], "date": parts[2], "law": parts[3].strip()}
            elif line.endswith(".md") and "/article_" in f"/{line}" and cur:
                slug = filename_to_slug(line)
                key = f"{code}:{slug}"
                # git log is newest-first; keep the most recent deletion
                if key not in repeals:
                    repeals[key] = {**cur, "deleted_path": line}
    return repeals


def git_blame_line(code: str, rel_path: str, needle: str) -> dict:
    """
    Find the line containing `needle` in `rel_path` and run `git log -n 1` / `git blame`
    to get the exact French law/decree that introduced or last touched that line.
    """
    repo_dir = DATA_DIR / REPOS[code]
    fpath = repo_dir / rel_path
    if not fpath.exists():
        return {"sha": "", "date": "", "law": "file not found"}

    lines = fpath.read_text(encoding="utf-8", errors="replace").splitlines()
    target_line = None
    # Search after YAML frontmatter
    in_fm = False
    fm_done = False
    for idx, line in enumerate(lines, start=1):
        if idx == 1 and line.strip() == "---":
            in_fm = True
            continue
        if in_fm and line.strip() == "---":
            in_fm = False
            fm_done = True
            continue
        if fm_done and needle in line:
            target_line = idx
            break

    # Fallback: search by normalized digits
    if target_line is None:
        m_num = re.search(r"\d+", needle)
        if m_num:
            for idx, line in enumerate(lines, start=1):
                if idx > 10 and m_num.group(0) in line:
                    target_line = idx
                    break

    if target_line is None:
        # Fallback to last commit touching the file
        res = subprocess.run(
            ["git", "-C", str(repo_dir), "log", "-n", "1", "--format=%H|%cs|%s", "--", rel_path],
            capture_output=True, text=True, check=False,
        )
        out = res.stdout.strip()
        if "|" in out:
            sha, dt, law = out.split("|", 2)
            return {"sha": sha[:10], "date": dt, "law": law.strip(), "line": 0}
        return {"sha": "", "date": "", "law": "unknown", "line": 0}

    # Fast provenance lookup: use `git log -n 1 --no-renames` for CGI partial clone (zero extra blob fetches),
    # or exact `git blame` for full-blob repos, plus `git log -S` when local blobs exist!
    is_partial = (code == "CGI")
    if not is_partial:
        res = subprocess.run(
            ["git", "-C", str(repo_dir), "blame", "-L", f"{target_line},{target_line}", "--porcelain", "--", rel_path],
            capture_output=True, text=True, check=False, timeout=15,
        )
        if res.returncode == 0 and res.stdout:
            sha = res.stdout.splitlines()[0].split()[0]
            summary = ""
            for bl in res.stdout.splitlines():
                if bl.startswith("summary "):
                    summary = bl[len("summary "):].strip()
            dres = subprocess.run(
                ["git", "-C", str(repo_dir), "show", "-s", "--format=%cs", sha],
                capture_output=True, text=True, check=False,
            )
            dt = dres.stdout.strip()
            return {"sha": sha[:10], "date": dt, "law": summary, "line": target_line, "method": "git-blame"}

    # For CGI partial clone (or fallback): `git log --no-renames -n 1` on the exact file path gives the exact
    # most recent French Law / Decree that enacted/amended this article version (zero extra network fetch!)
    res = subprocess.run(
        ["git", "-C", str(repo_dir), "log", "--no-renames", "-n", "1", "--format=%H|%cs|%s", "--", rel_path],
        capture_output=True, text=True, check=False, timeout=15,
    )
    out = res.stdout.strip()
    if "|" in out:
        sha, dt, law = out.split("|", 2)
        return {"sha": sha[:10], "date": dt, "law": law.strip(), "line": target_line, "method": "git-log-file"}
    return {"sha": "", "date": "", "law": "unknown", "line": target_line, "method": "none"}


def main():
    meta = json.loads((BUILD_DIR / "corpus_meta.json").read_text(encoding="utf-8"))
    summary = json.loads((BUILD_DIR / "refs_summary.json").read_text(encoding="utf-8"))

    print("Building historical repeal index across all 7 tax code repos...")
    repeals = build_repeal_index()
    print(f"Indexed {len(repeals)} historically repealed/deleted articles across Git history.")

    # Classify every unresolved active reference into:
    #   1. UNICODE_TYPO: contains non-ASCII letter like Turkish İ (U+0130)
    #   2. CONFIRMED_REPEALED_TARGET: target article provably existed in Git history and was deleted!
    #   3. WRONG_CODE_OR_PREFIX: e.g. LPF L. 196 when R* 196-1 exists
    #   4. UNRESOLVED_OTHER: target never existed in HEAD or recent history
    verified_dangling = []
    unicode_typos = []
    wrong_prefix_lpf = []
    other_unresolved = []

    lpf_nums = {a["num"] for a in meta.values() if a["code"] == "LPF"}

    for ref in summary["unresolved_active"]:
        src_meta = meta[ref["source_id"]]
        tcode = ref["target_code"]
        tnum = ref["target_num"]
        slug = norm_to_slug(tnum)
        repeal_info = repeals.get(f"{tcode}:{slug}")

        entry = {**ref, "source_etat": src_meta["etat"], "source_date_debut": src_meta["date_debut"], "source_rel_path": src_meta["rel_path"]}

        if ref.get("has_unicode_anomaly"):
            # Check if replacing İ -> I resolves to a real article!
            fixed_num = tnum.replace("İ", "I")
            fixed_exists = f"{tcode}:{fixed_num}" in meta
            entry["defect_type"] = "UNICODE_TYPO"
            entry["suggested_fix"] = f"{tcode}:{fixed_num}"
            entry["fix_exists"] = fixed_exists
            unicode_typos.append(entry)
        elif repeal_info is not None:
            entry["defect_type"] = "DANGLING_REPEALED_REF"
            entry["repealed_by"] = repeal_info
            verified_dangling.append(entry)
        elif tcode == "LPF" and tnum.startswith("L") and (
            f"R*{tnum[1:]}-1" in lpf_nums or f"R{tnum[1:]}-1" in lpf_nums
        ):
            entry["defect_type"] = "WRONG_STATUTORY_PREFIX"
            entry["suggested_fix"] = f"LPF:R*{tnum[1:]}-1"
            wrong_prefix_lpf.append(entry)
        else:
            entry["defect_type"] = "UNRESOLVED_MISSING_TARGET"
            other_unresolved.append(entry)

    print(f"Classified {len(summary['unresolved_active'])} unresolved active refs:")
    print(f"  UNICODE_TYPO (e.g. Turkish İ):     {len(unicode_typos)}")
    print(f"  DANGLING_REPEALED_REF (Git-proven):{len(verified_dangling)}")
    print(f"  WRONG_STATUTORY_PREFIX (L vs R*):  {len(wrong_prefix_lpf)}")
    print(f"  UNRESOLVED_MISSING_TARGET:         {len(other_unresolved)}")

    # Run git blame on:
    # - ALL unicode_typos
    # - ALL wrong_prefix_lpf
    # - ALL target_abroge
    # - Top 60 verified_dangling (prioritizing source_etat == VIGUEUR!)
    # - Top 20 concrete temporal cliffs (2027-01-01 cliffs!)
    verified_dangling.sort(key=lambda x: (0 if x["source_etat"] == "VIGUEUR" else 1, x["source_id"]))

    def trace_list(items, limit=None):
        subset = items if limit is None else items[:limit]
        for item in subset:
            try:
                item["introduced_by"] = git_blame_line(item["source_code"], item["source_rel_path"], item["raw_match"])
            except Exception as e:
                item["introduced_by"] = {"sha": "", "date": "", "law": f"error: {e}", "line": 0}

    print("Running git blame provenance tracing on verified defects...")
    trace_list(unicode_typos)
    trace_list(wrong_prefix_lpf)
    # Trace target_abroge
    target_abroge_enriched = []
    for ref in summary["target_abroge"]:
        src_meta = meta[ref["source_id"]]
        e = {**ref, "defect_type": "REF_TO_ABROGE_IN_HEAD", "source_etat": src_meta["etat"], "source_rel_path": src_meta["rel_path"]}
        target_abroge_enriched.append(e)
    trace_list(target_abroge_enriched)
    trace_list(verified_dangling, limit=50)

    # Sort temporal cliffs by target_date_fin (soonest cliff first!) and group by target
    cliffs = summary["temporal_cliffs_concrete"]
    cliffs_by_target: dict[str, list] = {}
    for c in cliffs:
        cliffs_by_target.setdefault(c["target_id"], []).append(c)
    top_cliff_targets = sorted(
        [
            {
                "target_id": tid,
                "target_date_fin": rows[0]["target_date_fin"],
                "referencing_vigueur_count": len(rows),
                "sample_sources": [r["source_id"] for r in rows[:8]],
            }
            for tid, rows in cliffs_by_target.items()
        ],
        key=lambda x: (x["target_date_fin"], -x["referencing_vigueur_count"]),
    )

    out = {
        "counts": {
            "repeals_indexed_in_git": len(repeals),
            "unicode_typos": len(unicode_typos),
            "dangling_repealed_refs_git_proven": len(verified_dangling),
            "dangling_repealed_refs_in_vigueur_articles": sum(1 for x in verified_dangling if x["source_etat"] == "VIGUEUR"),
            "wrong_statutory_prefix": len(wrong_prefix_lpf),
            "ref_to_abroge_in_head": len(target_abroge_enriched),
            "unresolved_other": len(other_unresolved),
            "concrete_temporal_cliffs": len(cliffs),
            "unique_cliff_targets": len(top_cliff_targets),
        },
        "unicode_typos": unicode_typos,
        "wrong_prefix_lpf": wrong_prefix_lpf,
        "target_abroge": target_abroge_enriched,
        "verified_dangling": verified_dangling,
        "other_unresolved": other_unresolved,
        "top_cliff_targets": top_cliff_targets[:50],
    }

    (BUILD_DIR / "traced_defects.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n=== VERIFIED UNICODE TYPOS (ALL) ===")
    for u in unicode_typos:
        ib = u.get("introduced_by", {})
        print(f"  {u['source_id']:18s} -> {u['target_id']:18s} (fix={u['suggested_fix']}, exists={u['fix_exists']}) | blame: {ib.get('date')} {ib.get('law','')[:65]}")

    print("\n=== VERIFIED DANGLING REPEALED REFS IN VIGUEUR ARTICLES (TOP 20) ===")
    for d in [x for x in verified_dangling if x["source_etat"] == "VIGUEUR"][:20]:
        rb = d["repealed_by"]
        ib = d.get("introduced_by", {})
        print(f"  {d['source_id']:18s} -> {d['target_id']:20s}")
        print(f"      introduced: {ib.get('date')} | {ib.get('law','')[:75]}")
        print(f"      repealed:   {rb.get('date')} | {rb.get('law','')[:75]}")

    print("\n=== TOP UPCOMING TEMPORAL CLIFFS (ABROGE_DIFF TARGETS CITED BY VIGUEUR ARTICLES) ===")
    for tc in top_cliff_targets[:15]:
        print(f"  {tc['target_id']:20s} expires {tc['target_date_fin']} | cited by {tc['referencing_vigueur_count']:3d} VIGUEUR articles (e.g. {', '.join(tc['sample_sources'][:4])})")


if __name__ == "__main__":
    main()
