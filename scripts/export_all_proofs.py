#!/usr/bin/env python3
"""Scan all Lean 4 files under lean/ImpotsLean/ and export a unified searchable catalog
of every kernel-verified theorem & lemma for /preuves/ and /api/all-proofs.json."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEAN_DIR = ROOT / "lean" / "ImpotsLean"
SITE_OUT = ROOT / "site" / "src" / "data" / "all_lean_proofs.json"
API_OUT = ROOT / "site" / "public" / "api" / "all-proofs.json"
GITHUB_BASE = "https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean"

THEOREM_RE = re.compile(r"^(?:private\s+)?(theorem|lemma)\s+([A-Za-z0-9_']+)")
DOC_RE = re.compile(r"/--\s*(.*?)\s*-/", re.DOTALL)

CATEGORY_MAP = {
    "Rules": ("France 2026 (CGI / CSS / LPF)", "France 2026 (CGI / CSS / LPF)"),
    "World": ("International (100 pays & Traités)", "International (100 Countries & Treaties)"),
    "Checks": ("Audit Corpus & Anomalies", "Corpus & Defect Proofs"),
    "Linter": ("Linter Pré-Législatif PLF", "PLF Legislative Linter"),
    "Corpus": ("Graphe des 7 Codes Fiscaux", "7 Tax Codes Graph"),
}


def classify_file(rel_path: str) -> tuple[str, str, str]:
    parts = rel_path.split("/")
    top = parts[0] if len(parts) > 1 else "Core"
    cat_fr, cat_en = CATEGORY_MAP.get(top, ("Noyau Lean 4", "Lean 4 Core"))
    module_name = Path(rel_path).stem
    return top, cat_fr, cat_en, module_name


def extract_doc_above(lines: list[str], idx: int) -> str:
    # Look back up to 8 lines for a `/-- ... -/` doc comment immediately above theorem
    buf = []
    i = idx - 1
    while i >= 0 and i >= idx - 8:
        s = lines[i].strip()
        if not s:
            if buf:
                break
            i -= 1
            continue
        if s.startswith("--") and not s.startswith("-- ==="):
            buf.append(s.lstrip("- ").strip())
            i -= 1
            continue
        if s.endswith("-/"):
            # Collect back to /--
            doc_lines = [s]
            j = i - 1
            while j >= 0 and "/--" not in doc_lines[0]:
                doc_lines.insert(0, lines[j].strip())
                j -= 1
            joined = " ".join(doc_lines)
            m = DOC_RE.search(joined)
            if m:
                return re.sub(r"\s+", " ", m.group(1)).strip()
            break
        break
    return " ".join(reversed(buf)) if buf else ""


def main() -> None:
    theorems = []
    sorry_count = 0
    file_counts: dict[str, int] = {}

    for path in sorted(LEAN_DIR.rglob("*.lean")):
        rel = path.relative_to(LEAN_DIR).as_posix()
        text = path.read_text(encoding="utf-8")
        lines = text.splitlines()

        # Strip /- ... -/ block comments & -- line comments before checking for real `sorry` tactic
        stripped = re.sub(r"/-.*?-/", "", text, flags=re.DOTALL)
        for ln in stripped.splitlines():
            code_part = ln.split("--")[0]
            if re.search(r"\bsorry\b", code_part):
                sorry_count += 1

        top, cat_fr, cat_en, module_name = classify_file(rel)

        for idx, line in enumerate(lines):
            m = THEOREM_RE.match(line.strip())
            if not m:
                continue
            kind, name = m.group(1), m.group(2)
            doc = extract_doc_above(lines, idx)
            # Capture signature preview (up to `:= by` or 2 lines)
            sig_lines = [line.strip()]
            k = idx + 1
            while k < len(lines) and k <= idx + 3 and ":= by" not in sig_lines[-1] and ":= " not in sig_lines[-1]:
                sig_lines.append(lines[k].strip())
                k += 1
            sig = " ".join(sig_lines)
            sig = re.sub(r":=\s*by.*$", "", sig).strip()
            if len(sig) > 190:
                sig = sig[:187] + "…"

            file_counts[top] = file_counts.get(top, 0) + 1
            theorems.append(
                {
                    "name": name,
                    "kind": kind,
                    "group": top,
                    "categoryFr": cat_fr,
                    "categoryEn": cat_en,
                    "module": module_name,
                    "file": rel,
                    "line": idx + 1,
                    "doc": doc,
                    "signature": sig,
                    "url": f"{GITHUB_BASE}/{rel}#L{idx + 1}",
                }
            )

    payload = {
        "apiVersion": "1.0",
        "leanToolchain": "Lean 4.33.1",
        "totalTheorems": len(theorems),
        "sorryCount": sorry_count,
        "groupCounts": file_counts,
        "theorems": theorems,
    }

    SITE_OUT.parent.mkdir(parents=True, exist_ok=True)
    API_OUT.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(payload, ensure_ascii=False, indent=2)
    SITE_OUT.write_text(raw, encoding="utf-8")
    API_OUT.write_text(raw, encoding="utf-8")
    print(f"Exported {len(theorems)} Lean 4 theorems (sorry={sorry_count}) across {file_counts}")


if __name__ == "__main__":
    main()
