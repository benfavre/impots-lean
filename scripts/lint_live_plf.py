#!/usr/bin/env python3
"""
Live Assemblée Nationale / Sénat PLF Amendment Linter (Workstream A of ImpotsLean).

Fetches the official live Sénat PLF 2027 amendment open-data CSV
(Projet de loi de finances pour 2027, texte n° 155, session 2026-2027):
  https://www.senat.fr/amendements/2026-2027/155/jeu_complet_2026-2027_155.csv

Caches cleanly under build/plf_cache/, then scans every operative amendment's
`Dispositif` against the full 7,439-article French tax corpus (CGI, Annexes I-IV,
LPF, CIBS) using `lint_repeals` and `lint_draft_text` from `scripts/lint_plf.py`.

Outputs a structured JSON audit report to:
  /home/pc1/dev/impots-lean/build/live_plf_audit.json

Usage:
  python3 scripts/lint_live_plf.py
  python3 scripts/lint_live_plf.py --refresh
"""

import argparse
import csv
import datetime as dt
import html
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
from collections import Counter
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")
BUILD_DIR = BASE_DIR / "build"
CACHE_DIR = BUILD_DIR / "plf_cache"
SCRIPTS_DIR = BASE_DIR / "scripts"
DATA_DIR = BASE_DIR / "data"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from lint_plf import lint_draft_text, lint_repeals, load_data  # noqa: E402
from parse_corpus import (  # noqa: E402
    ART_NUM_RE,
    REPOS,
    extract_references,
    normalize_art_num,
    resolve_lpf_star_alias,
)

SENAT_PLF_CSV_URL = "https://www.senat.fr/amendements/2026-2027/155/jeu_complet_2026-2027_155.csv"
SENAT_PLF_DOSSIER_URL = "https://www.senat.fr/dossier-legislatif/pjlf2027.html"
SENAT_PLF_DOSSIER_NAME = "Projet de loi de finances pour 2027 (PLF 2027 — Sénat, texte n° 155, session 2026-2027)"
CACHE_CSV_PATH = CACHE_DIR / "jeu_complet_2026-2027_155.csv"
CACHE_META_PATH = CACHE_DIR / "jeu_complet_2026-2027_155.meta.json"
OUTPUT_JSON_PATH = BUILD_DIR / "live_plf_audit.json"

TAX_CODES = {
    "CGI",
    "CGI_ANNEXE_1",
    "CGI_ANNEXE_2",
    "CGI_ANNEXE_3",
    "CGI_ANNEXE_4",
    "LPF",
    "CIBS",
}
STATUTORY_CODES = {"CGI", "LPF", "CIBS"}

# Extra external-law / bill-internal phrasings in parliamentary amendments that
# are outside the 7 tax codes.
EXTRA_EXTERNAL_RE = re.compile(
    r"(?:"
    r"\b(?:au|du)\s+règlement\s*\(UE\)|"
    r"\bde\s+cette\s+même\s+loi\b|\bde\s+la\s+présente\s+loi\b|"
    r"\bdu\s+présent\s+projet\s+de\s+loi\b|\bdu\s+présent\s+article\b|"
    r"\bde\s+l['’]article\s+précédent\b|\bde\s+la\s+loi\s+de\s+finances\b|"
    r"\bdans\s+sa\s+rédaction\s+résultant\s+de\s+l['’]ordonnance\b|"
    r"\bde\s+l['’]ordonnance\s+n°"
    r")",
    re.I,
)

# Matches whole-article repeal clauses inside a scoped tax-code section.
REPEAL_CLAUSE_RE = re.compile(
    r"(?:^|[\n:;]\s*|\d+°\s+|[a-z]\)\s+|\.\s+)"
    r"(?:L['’]article|Les\s+articles)\s+"
    r"(?P<span_txt>[^\n;:]{1,220}?)\s+"
    r"(?:est\s+abrogé|sont\s+abrogés)\b",
    re.I | re.M,
)

# Detects non-ASCII hyphens (e.g. U+2010 HYPHEN, U+2012..U+2015) or non-ASCII
# homoglyph letters directly inside an article number (excluding standard
# French HTML U+2011 non-breaking hyphen used systematically by Sénat Ameli).
UNICODE_ART_ANOMALY_RE = re.compile(
    r"\b(?:articles?|art\.)\s+"
    r"(?P<raw>(?:[LRDA]\.?\s*\*?\s*)?\d+[^\s,;:.()«»]{0,18}(?:\s+(?:bis|ter|quater|quinquies|sexies|septies|octies|nonies|novies|[A-Z]{1,3}))?)",
    re.I,
)


def fetch_plf_csv(refresh: bool = False) -> tuple[Path, dict]:
    """Download the official Sénat PLF 2027 CSV into build/plf_cache/ (or reuse cache)."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    if CACHE_CSV_PATH.exists() and CACHE_CSV_PATH.stat().st_size > 1_000_000 and not refresh:
        meta_info = {}
        if CACHE_META_PATH.exists():
            meta_info = json.loads(CACHE_META_PATH.read_text(encoding="utf-8"))
        else:
            # Populate metadata via lightweight HEAD request if cache predates meta file
            try:
                req = urllib.request.Request(
                    SENAT_PLF_CSV_URL, method="HEAD", headers={"User-Agent": "ImpotsLean-LivePLF/1.0"}
                )
                with urllib.request.urlopen(req, timeout=15) as resp:
                    meta_info = {
                        "url": SENAT_PLF_CSV_URL,
                        "last_modified": resp.headers.get("Last-Modified", ""),
                        "etag": resp.headers.get("ETag", ""),
                        "content_length": int(resp.headers.get("Content-Length") or CACHE_CSV_PATH.stat().st_size),
                        "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    }
                    CACHE_META_PATH.write_text(json.dumps(meta_info, indent=2), encoding="utf-8")
            except Exception:
                meta_info = {
                    "url": SENAT_PLF_CSV_URL,
                    "last_modified": "",
                    "content_length": CACHE_CSV_PATH.stat().st_size,
                    "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                }
        return CACHE_CSV_PATH, meta_info

    req = urllib.request.Request(SENAT_PLF_CSV_URL, headers={"User-Agent": "ImpotsLean-LivePLF/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        last_mod = resp.headers.get("Last-Modified", "")
        etag = resp.headers.get("ETag", "")
        with open(CACHE_CSV_PATH, "wb") as out:
            while True:
                chunk = resp.read(1 << 16)
                if not chunk:
                    break
                out.write(chunk)
    meta_info = {
        "url": SENAT_PLF_CSV_URL,
        "last_modified": last_mod,
        "etag": etag,
        "content_length": CACHE_CSV_PATH.stat().st_size,
        "fetched_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    CACHE_META_PATH.write_text(json.dumps(meta_info, indent=2), encoding="utf-8")
    return CACHE_CSV_PATH, meta_info


def clean_html_text(raw_html: str, normalize_u2010: bool = False) -> str:
    """Strip Ameli HTML markup into clean plain text while preserving paragraph breaks."""
    if not raw_html:
        return ""
    s = re.sub(r"</p>\s*<p[^>]*>", "\n", raw_html, flags=re.I)
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    # Normalize standard French non-breaking spaces and Sénat Ameli's U+2011 non-breaking hyphen
    s = s.replace("\u00a0", " ").replace("\u202f", " ").replace("\u2011", "-")
    if normalize_u2010:
        s = s.replace("\u2010", "-")
    s = unicodedata.normalize("NFC", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    return s.strip()


def normalize_senat_url(raw_url: str) -> str:
    u = (raw_url or "").strip()
    if u.startswith("//"):
        return "https:" + u
    return u


def split_code_scopes(text: str) -> list[tuple[str | None, str]]:
    """
    Partition an amendment's operative text into chunks labeled with the active
    target code: CGI, LPF, CIBS, CGI_ANNEXE_1..4, CIBS_2027_PENDING, EXTERNAL,
    GAGE, APPLICATION, or None.

    Crucial for zero false positives:
    - Never mistakes PLF bill headers ("Après l'article 2") for CGI Art. 2.
    - Never switches scope inside quoted statutory text ("« ...").
    - Recognizes "du même code" / "dudit code" as inheriting the active tax scope.
    - Excludes CIBS Livre II (ordonnance n° 2026-671) not yet in force in 2026.
    """
    lines = text.splitlines()
    chunks: list[tuple[str | None, str]] = []
    cur_scope: str | None = None
    last_tax_scope: str | None = None
    cur_lines: list[str] = []

    def detect_scope_change(line: str) -> tuple[str | None, str]:
        l = line.strip()
        if not l:
            return None, l
        # Never change code scope on a quoted statutory line ("« Art. ...")
        if l.startswith("«"):
            return None, l

        # Strip inline amendment directive prefix when operative text starts on same line
        m_inline = re.match(
            r"^(?:Insérer\s+un\s+article\s+additionnel\s+ainsi\s+rédigé\s*:|"
            r"Rédiger\s+ainsi\s+cet\s+article\s*:|"
            r"Compléter\s+cet\s+article\s+par\s+[^:]+:)\s*(.+)$",
            l,
            re.I,
        )
        if m_inline:
            l = m_inline.group(1).strip()
        elif re.match(
            r"^(?:Après\s+l['’]article|Avant\s+l['’]article|Alinéa\s+\d+|"
            r"Insérer\s+un\s+article|Rédiger\s+ainsi|Compléter\s+cet\s+article|"
            r"Supprimer\s+(?:cet|l['’])|Remplacer\s+cet\s+alinéa)",
            l,
            re.I,
        ):
            return "HEADER", ""

        if re.search(r"\bLa\s+perte\s+de\s+recettes\b", l, re.I):
            return "GAGE", l

        is_lead = bool(
            re.search(
                r"\b(?:est\s+ainsi\s+modifiée?|sont\s+ainsi\s+modifiée?s|"
                r"est\s+complétée?|sont\s+complétée?s|est\s+abrogée?|sont\s+abrogée?s|"
                r"est\s+rétablie?|sont\s+rétablie?s|est\s+insérée?|est\s+ajoutée?|"
                r"il\s+est\s+inséré|il\s+est\s+ajouté|il\s+est\s+rétabli|"
                r"est\s+supprimée?|sont\s+supprimée?s|est\s+ainsi\s+rédigée?)\b",
                l,
                re.I,
            )
        )
        if not is_lead:
            return None, l

        # Pending 2027 CIBS Livre II (TVA recodification by Ordonnance n° 2026-671)
        if re.search(r"dans\s+sa\s+rédaction\s+résultant\s+de\s+l['’]ordonnance\s+n°\s*2026-671", l, re.I):
            return "CIBS_2027_PENDING", l

        for pat, sc in [
            (r"\bl['’]annexe\s+IV\s+au\s+code\s+général\s+des\s+impôts\b", "CGI_ANNEXE_4"),
            (r"\bl['’]annexe\s+III\s+au\s+code\s+général\s+des\s+impôts\b", "CGI_ANNEXE_3"),
            (r"\bl['’]annexe\s+II\s+au\s+code\s+général\s+des\s+impôts\b", "CGI_ANNEXE_2"),
            (r"\bl['’]annexe\s+I\s+au\s+code\s+général\s+des\s+impôts\b", "CGI_ANNEXE_1"),
            (r"\bcode\s+général\s+des\s+impôts\b", "CGI"),
            (r"\blivre\s+des\s+procédures\s+fiscales\b", "LPF"),
            (r"\bcode\s+des\s+impositions\s+sur\s+les\s+biens\s+et\s+services\b", "CIBS"),
            (r"\b(?:du\s+même\s+code|dudit\s+code)\b", "SAME_CODE"),
            (
                r"\b(?:code\s+(?:de|du|des|d['’]|civil|pénal|rural|forestier|minier|"
                r"général\s+des\s+collectivités|monétaire)|loi\s+n°|ordonnance\s+n°)\b",
                "EXTERNAL",
            ),
        ]:
            if re.search(pat, l, re.I):
                return sc, l
        return None, l

    for line in lines:
        stripped = line.strip()
        is_roman = bool(re.match(r"^[IVX]+(?:\s+(?:bis|ter))?\.\s*[–\-]", stripped))
        sc, eff = detect_scope_change(line)
        if sc == "HEADER":
            if cur_lines:
                chunks.append((cur_scope, "\n".join(cur_lines)))
                cur_lines = []
            cur_scope = None
            continue
        if sc == "GAGE":
            if cur_lines:
                chunks.append((cur_scope, "\n".join(cur_lines)))
                cur_lines = []
            cur_scope = "GAGE"
            continue
        if sc == "SAME_CODE":
            sc = last_tax_scope if last_tax_scope else cur_scope
        if sc is not None:
            if cur_lines:
                chunks.append((cur_scope, "\n".join(cur_lines)))
                cur_lines = []
            cur_scope = sc
            if sc in TAX_CODES:
                last_tax_scope = sc
            cur_lines.append(eff)
        elif is_roman and not stripped.startswith("«"):
            if cur_lines:
                chunks.append((cur_scope, "\n".join(cur_lines)))
                cur_lines = []
            cur_scope = "APPLICATION"
            cur_lines.append(eff)
        else:
            cur_lines.append(eff)

    if cur_lines:
        chunks.append((cur_scope, "\n".join(cur_lines)))
    return chunks


def extract_created_or_restored_articles(full_text: str, all_by_code: dict[str, set[str]]) -> set[str]:
    """
    Collect article IDs explicitly created, inserted, added, or restored anywhere
    within this amendment so self-references to new/restored articles are not
    falsely flagged as UNRESOLVED_REF.
    """
    created: set[str] = set()

    def register(raw_num: str) -> None:
        norm = normalize_art_num(raw_num)
        if not norm:
            return
        if re.match(r"^[LRDA]\*?\d", norm):
            lpf_norm = resolve_lpf_star_alias(norm, all_by_code.get("LPF", set()))
            created.add(f"LPF:{lpf_norm}")
            created.add(f"CIBS:{norm}")
        else:
            created.add(f"CGI:{norm}")
            for ann in ("CGI_ANNEXE_1", "CGI_ANNEXE_2", "CGI_ANNEXE_3", "CGI_ANNEXE_4"):
                created.add(f"{ann}:{norm}")
            # Guard against parse_corpus stripping trailing single Roman numeral (e.g. "885 I" -> "885")
            m_rom = re.match(r"^(\d+(?:-\d+)?)\s+(?:I|II|III|IV|V|X)$", norm)
            if m_rom:
                created.add(f"CGI:{m_rom.group(1)}")

    # 1. Quoted headings: « Art. 885 V bis. – ...  or  « Art. L. 312-106-2. – ...
    for m in re.finditer(
        r"«\s*Art\.\s*([LRDA]?\.?\s*\*?\s*\d+[^\.\–\n;:]{0,32}?)\s*(?:[\.\–]|-\s)",
        full_text,
        re.I,
    ):
        cand = m.group(1).strip()
        if "…" not in cand and "..." not in cand:
            register(cand)

    # 2. Insertion / addition / restoration lead-ins (singular or plural)
    for m in re.finditer(
        r"(?:il\s+est\s+(?:inséré|ajouté|rétabli)|est\s+complétée?\s+par|"
        r"insérer|rétablir|il\s+est\s+créé)\s+"
        r"(?:un|deux|trois|quatre|des|l['’])\s*articles?\s+"
        r"([^\n;:.]{1,120}?)\s+(?:ainsi\s+rédigé|est\s+ainsi|sont\s+ainsi)",
        full_text,
        re.I,
    ):
        span = m.group(1)
        for nm in ART_NUM_RE.finditer(span):
            register(nm.group("num"))

    # 3. Direct restoration: "L'article X est ainsi rétabli" / "Les articles X et Y sont rétablis"
    for m in re.finditer(
        r"(?:L['’]article|Les\s+articles)\s+([^\n;:.]{1,120}?)\s+"
        r"(?:est\s+(?:ainsi\s+)?rétabli|sont\s+(?:ainsi\s+)?rétablis)\b",
        full_text,
        re.I,
    ):
        for nm in ART_NUM_RE.finditer(m.group(1)):
            register(nm.group("num"))

    return created


def expand_letter_range(code: str, start_norm: str, end_norm: str, code_set: set[str]) -> list[str]:
    """
    Expand ranges like '302 bis N' à '302 bis W' against actual corpus articles
    so co-repealed intermediate articles are included in target_set.
    """
    m1 = re.match(r"^(.+\s+)([A-Z])$", start_norm)
    m2 = re.match(r"^(.+\s+)([A-Z])$", end_norm)
    if m1 and m2 and m1.group(1) == m2.group(1) and ord(m1.group(2)) < ord(m2.group(2)):
        prefix = m1.group(1)
        expanded = []
        for ch_ord in range(ord(m1.group(2)), ord(m2.group(2)) + 1):
            cand = f"{prefix}{chr(ch_ord)}"
            if cand in code_set or ch_ord in (ord(m1.group(2)), ord(m2.group(2))):
                expanded.append(f"{code}:{cand}")
        return expanded
    return [f"{code}:{start_norm}", f"{code}:{end_norm}"]


def parse_repeal_span(span_txt: str, default_code: str, all_by_code: dict[str, set[str]]) -> list[str]:
    """Parse the article number list inside 'L'article <span_txt> est abrogé'."""
    code = default_code
    if re.search(r"\bdu\s+code\s+général\s+des\s+impôts\b", span_txt, re.I):
        code = "CGI"
    elif re.search(r"\bdu\s+livre\s+des\s+procédures\s+fiscales\b", span_txt, re.I):
        code = "LPF"
    elif re.search(r"\bdu\s+code\s+des\s+impositions\s+sur\s+les\s+biens\s+et\s+services\b", span_txt, re.I):
        code = "CIBS"
    elif re.search(r"\b(?:de\s+la\s+loi|du\s+code\s+|de\s+l['’]ordonnance|du\s+décret)\b", span_txt, re.I):
        return []

    s = re.sub(
        r"\s+(?:du\s+code\b|du\s+livre\b|du\s+même\s+code|dudit\s+code|du\s+présent\s+code).*$",
        "",
        span_txt,
        flags=re.I,
    ).strip()

    out: list[str] = []
    pos = 0
    prev_norm: str | None = None
    in_range = False
    code_set = all_by_code.get(code, set())

    while pos < len(s):
        m = ART_NUM_RE.match(s, pos)
        if not m:
            break
        norm = normalize_art_num(m.group("num").strip())
        if code == "LPF":
            norm = resolve_lpf_star_alias(norm, all_by_code.get("LPF", set()))
        if in_range and prev_norm is not None:
            out.extend(expand_letter_range(code, prev_norm, norm, code_set))
            in_range = False
        else:
            out.append(f"{code}:{norm}")
        prev_norm = norm
        pos = m.end()
        conn = re.match(r"^\s*(?:,|et|ou|à)\s+", s[pos:], re.I)
        if conn:
            if "à" in conn.group(0).lower():
                in_range = True
            pos += conn.end()
        else:
            break

    # Must consume the entire span cleanly (avoid partial prose matches)
    if pos < len(s) and s[pos:].strip():
        return []
    return list(dict.fromkeys(out))


def extract_modified_articles(chunks: list[tuple[str | None, str]], all_by_code: dict[str, set[str]]) -> set[str]:
    """
    Identify articles that are explicitly edited/modified inside the same amendment
    (used to recognize coordinated repeals that patch callers in the same text).
    """
    modified: set[str] = set()
    for scope, txt in chunks:
        if scope not in TAX_CODES:
            continue
        dummy = {"id": "PLF:MOD", "code": scope, "num": "MOD", "body": txt}
        for rf in extract_references(dummy, all_by_code):
            ctx = rf.get("context", "")
            # Check for modification verbs near the cited article
            if re.search(
                r"\b(?:remplacée?s?|supprimée?s?|modifiée?s?|complétée?s?|rédigée?s?|abrogée?s?|insérée?s?)\b",
                ctx,
                re.I,
            ):
                modified.add(rf["target_id"])
    return modified


def check_raw_unicode_article_anomalies(
    chunks: list[tuple[str | None, str]],
) -> list[dict]:
    """
    Detect non-ASCII punctuation/homoglyphs directly inside tax article numbers
    (e.g. U+2010 HYPHEN '278‐0 bis' or Turkish 'İ' U+0130).
    """
    findings = []
    seen = set()
    for scope, txt in chunks:
        if scope not in TAX_CODES:
            continue
        for m in UNICODE_ART_ANOMALY_RE.finditer(txt):
            raw = m.group("raw")
            # Ignore placeholder ellipses like "1519…" or "L. 213-…"
            if "…" in raw:
                continue
            bad_chars = [ch for ch in raw if ord(ch) > 127]
            if not bad_chars:
                continue
            key = (scope, raw)
            if key in seen:
                continue
            seen.add(key)
            s0 = max(0, m.start() - 40)
            s1 = min(len(txt), m.end() + 90)
            excerpt = txt[s0:s1].replace("\n", " ").strip()
            codes_str = ", ".join(f"U+{ord(c):04X} ({unicodedata.name(c, '?')})" for c in bad_chars)
            findings.append({
                "severity": "ERROR",
                "category": "UNICODE_HOMOGLYPH_TYPO",
                "target": f"{scope}:{raw}",
                "message": (
                    f"Amendment cites '{scope}:{raw}' containing non-ASCII character(s) {codes_str} "
                    f"inside the article number (breaks standard ASCII article-number parsers)."
                ),
                "excerpt": excerpt,
            })
    return findings


def build_repeal_history_lookup(traced: dict) -> dict[str, dict]:
    """Build lookup of previously repealed articles from traced_defects.json + lazy git check."""
    lookup: dict[str, dict] = {}
    for d in traced.get("verified_dangling", []):
        tid = d.get("target_id")
        rep = d.get("repealed_by")
        if tid and rep and tid not in lookup:
            lookup[tid] = rep
    return lookup


def lookup_git_repeal(target_id: str, cache: dict[str, dict | None]) -> dict | None:
    """Check Tricoteuses local DILA git history for a deleted article_<slug>.md."""
    if target_id in cache:
        return cache[target_id]
    if ":" not in target_id:
        cache[target_id] = None
        return None
    code, num = target_id.split(":", 1)
    repo_name = REPOS.get(code)
    if not repo_name:
        cache[target_id] = None
        return None
    repo_dir = DATA_DIR / repo_name
    if not (repo_dir / ".git").exists():
        cache[target_id] = None
        return None
    slug = re.sub(r"[\s*]+", "_", num.lower())
    try:
        p = subprocess.run(
            [
                "git",
                "-C",
                str(repo_dir),
                "log",
                "--diff-filter=D",
                "-n",
                "1",
                "--format=%H|%ad|%s",
                "--date=short",
                "--",
                f"**/article_{slug}.md",
            ],
            capture_output=True,
            text=True,
            timeout=10,
        )
        line = p.stdout.strip().splitlines()[0] if p.stdout.strip() else ""
        if line and "|" in line:
            sha, date_s, law = line.split("|", 2)
            info = {"sha": sha[:10], "date": date_s, "law": law}
            cache[target_id] = info
            return info
    except Exception:
        pass
    cache[target_id] = None
    return None


def make_excerpt(text: str, needle: str, radius_before: int = 55, radius_after: int = 120) -> str:
    idx = text.lower().find(needle.lower())
    if idx < 0:
        return text[:180].replace("\n", " ").strip()
    s0 = max(0, idx - radius_before)
    s1 = min(len(text), idx + len(needle) + radius_after)
    return text[s0:s1].replace("\n", " ").strip()


def lint_amendment(
    row: dict,
    meta: dict,
    refs: list[dict],
    all_by_code: dict[str, set[str]],
    repeal_history: dict[str, dict | None],
) -> tuple[bool, list[dict], int]:
    """
    Lint a single Sénat PLF amendment using `lint_repeals` and `lint_draft_text`
    from `scripts/lint_plf.py`.

    Returns:
      (is_tax_scoped, findings_list, clean_coordinated_repeals_count)
    """
    raw_disp = row.get("Dispositif", "")
    if not raw_disp:
        return False, [], 0

    # Keep U+2010 intact first for Unicode anomaly detection, then clean
    disp_raw_u2010 = clean_html_text(raw_disp, normalize_u2010=False)
    chunks_u2010 = split_code_scopes(disp_raw_u2010)
    tax_chunks_u2010 = [(sc, txt) for sc, txt in chunks_u2010 if sc in TAX_CODES]

    disp = clean_html_text(raw_disp, normalize_u2010=True)
    chunks = split_code_scopes(disp)
    tax_chunks = [(sc, txt) for sc, txt in chunks if sc in TAX_CODES]
    if not tax_chunks:
        return False, [], 0

    amend_meta = {
        "amendment_num": row.get("Numéro", ""),
        "sort": row.get("Sort", "") or "En attente",
        "subdivision": row.get("Subdivision", ""),
        "author": row.get("Auteur", ""),
        "group": row.get("Au nom de", ""),
        "date_depot": row.get("Date de dépôt", ""),
        "official_url": normalize_senat_url(row.get("Url amendement", "")),
    }

    findings: list[dict] = []
    clean_coord_repeals = 0

    # 1. Raw Unicode anomalies in article numbers (e.g. U+2010 hyphen in 278‐0 bis)
    for uf in check_raw_unicode_article_anomalies(tax_chunks_u2010):
        findings.append({**amend_meta, **uf})

    # 2. Extract whole-article repeals and run `lint_repeals` from lint_plf.py
    repeal_targets: list[str] = []
    repeal_excerpts: dict[str, str] = {}
    for scope, txt in tax_chunks:
        for m in REPEAL_CLAUSE_RE.finditer(txt):
            before_m = txt[max(0, m.start() - 15) : m.start()]
            if re.search(r"\b(?:de|du|des)\s+$", before_m, re.I):
                continue
            parsed = parse_repeal_span(m.group("span_txt"), scope, all_by_code)
            if parsed:
                ex = txt[max(0, m.start() - 25) : min(len(txt), m.end() + 80)].replace("\n", " ").strip()
                for tid in parsed:
                    repeal_targets.append(tid)
                    repeal_excerpts.setdefault(tid, ex)

    repeal_targets = list(dict.fromkeys(repeal_targets))
    if repeal_targets:
        modified_in_amend = extract_modified_articles(tax_chunks, all_by_code)
        raw_repeal_findings = lint_repeals(meta, refs, repeal_targets)
        target_set = set(repeal_targets)

        for rf in raw_repeal_findings:
            tgt = rf["target"]
            if rf["category"] == "CASCADING_DANGLING_REF":
                all_callers = sorted(
                    {
                        r["source_id"]
                        for r in refs
                        if r["target_id"] == tgt and r["source_id"] not in target_set
                    }
                )
                patched = [c for c in all_callers if c in modified_in_amend]
                unpatched = [c for c in all_callers if c not in modified_in_amend]
                if not unpatched:
                    # 100% of active callers were cleanly updated in the same amendment!
                    clean_coord_repeals += 1
                    continue
                stat_unpatched = [c for c in unpatched if c.split(":", 1)[0] in STATUTORY_CODES]
                reg_unpatched = [c for c in unpatched if c.split(":", 1)[0] not in STATUTORY_CODES]
                patch_note = (
                    f" ({len(patched)}/{len(all_callers)} caller(s) patched in this amendment; "
                    f"{len(unpatched)} unpatched: {len(stat_unpatched)} statutory, {len(reg_unpatched)} regulatory)"
                    if patched
                    else f" ({len(stat_unpatched)} statutory, {len(reg_unpatched)} regulatory; 0 patched in amendment)"
                )
                findings.append({
                    **amend_meta,
                    "severity": "ERROR",
                    "category": "CASCADING_DANGLING_REF",
                    "target": tgt,
                    "broken_count": len(unpatched),
                    "total_caller_count": len(all_callers),
                    "statutory_unpatched_count": len(stat_unpatched),
                    "regulatory_unpatched_count": len(reg_unpatched),
                    "patched_callers": patched[:10],
                    "unpatched_callers": unpatched[:12],
                    "message": (
                        f"Repealing {tgt} leaves {len(unpatched)} active cross-reference(s) unpatched "
                        f"(e.g. {', '.join(unpatched[:6])}){patch_note}."
                    ),
                    "excerpt": repeal_excerpts.get(tgt, make_excerpt(disp, tgt.split(":", 1)[1])),
                })
            else:
                findings.append({
                    **amend_meta,
                    "severity": rf["severity"],
                    "category": rf["category"],
                    "target": tgt,
                    "message": rf["message"],
                    "excerpt": repeal_excerpts.get(tgt, make_excerpt(disp, tgt.split(":", 1)[1])),
                })

    # 3. Extract articles created/restored in this amendment (to avoid false positives)
    created_in_amend = extract_created_or_restored_articles(disp, all_by_code)

    # 4. Run `lint_draft_text` from lint_plf.py on CGI-scoped text, plus same rules for LPF/CIBS/Annexes
    seen_ref_findings: set[tuple[str, str]] = set()

    def record_ref_finding(cat: str, sev: str, tgt: str, msg: str, ctx: str, extra: dict | None = None) -> None:
        key = (cat, tgt)
        if key in seen_ref_findings:
            return
        seen_ref_findings.add(key)
        entry = {
            **amend_meta,
            "severity": sev,
            "category": cat,
            "target": tgt,
            "message": msg,
            "excerpt": ctx,
        }
        if extra:
            entry.update(extra)
        findings.append(entry)

    # 4a. CGI-scoped text -> call `lint_draft_text(meta, cgi_text)` directly!
    cgi_text = "\n".join(txt for sc, txt in tax_chunks if sc == "CGI")
    if cgi_text:
        raw_refs = extract_references({"id": "PLF:DRAFT", "code": "CGI", "num": "DRAFT", "body": cgi_text}, all_by_code)
        ref_by_tgt = {rf["target_id"]: rf for rf in raw_refs}
        for df in lint_draft_text(meta, cgi_text):
            tgt = df["target"]
            if tgt in created_in_amend:
                continue
            rf = ref_by_tgt.get(tgt, {})
            if rf.get("is_historical"):
                continue
            ctx = rf.get("context", "")
            if "…" in ctx or "..." in ctx or EXTRA_EXTERNAL_RE.search(ctx):
                continue
            # Also ignore if target is being repealed by this very amendment (only for TEMPORAL_CLIFF)
            if df["category"] == "TEMPORAL_CLIFF" and tgt in repeal_targets:
                continue
            if df["category"] == "UNRESOLVED_REF":
                # Check if target is a known previously repealed article in DILA git history!
                rep_info = repeal_history.get(tgt)
                if rep_info is None and tgt not in repeal_history:
                    rep_info = lookup_git_repeal(tgt, repeal_history)
                if rep_info:
                    record_ref_finding(
                        "REF_TO_ABROGE",
                        "ERROR",
                        tgt,
                        (
                            f"Amendment cites '{tgt}', which was repealed on {rep_info['date']} "
                            f"by {rep_info['law']} and no longer exists in the 2026 CGI."
                        ),
                        ctx,
                        {"repealed_by": rep_info},
                    )
                    continue
                # Check for missing-space drafting typo like "article 4B" -> parsed as "CGI:4"
                raw_m = rf.get("raw_match", "")
                if raw_m and re.search(rf"\barticle\s+{re.escape(raw_m)}[A-Z]\b", ctx):
                    m_typo = re.search(rf"\barticle\s+({re.escape(raw_m)}[A-Z])\b", ctx)
                    typo_tok = m_typo.group(1) if m_typo else raw_m
                    record_ref_finding(
                        "UNRESOLVED_REF",
                        "ERROR",
                        tgt,
                        (
                            f"Missing-space drafting typo: amendment writes 'article {typo_tok}' instead of "
                            f"'article {raw_m} {typo_tok[len(raw_m):]}', resolving to nonexistent '{tgt}'."
                        ),
                        ctx,
                    )
                    continue
            extra = {}
            if df["category"] == "TEMPORAL_CLIFF" and tgt in meta:
                extra["date_fin"] = meta[tgt]["date_fin"]
            record_ref_finding(df["category"], df["severity"], tgt, df["message"], ctx, extra)

    # 4b. LPF / CIBS / CGI_ANNEXE_* scoped text -> exact same checks via extract_references + meta
    for sc in ("LPF", "CIBS", "CGI_ANNEXE_1", "CGI_ANNEXE_2", "CGI_ANNEXE_3", "CGI_ANNEXE_4"):
        sc_text = "\n".join(txt for s, txt in tax_chunks if s == sc)
        if not sc_text:
            continue
        raw_refs = extract_references({"id": "PLF:DRAFT", "code": sc, "num": "DRAFT", "body": sc_text}, all_by_code)
        for rf in raw_refs:
            tgt = rf["target_id"]
            if tgt in created_in_amend or rf.get("is_historical"):
                continue
            # Skip CIBS Livre II (L2xx/D2xx/R2xx/A2xx) pending 2027 TVA recodification
            if rf["target_code"] == "CIBS" and re.match(r"^[LRDA]2\d\d-", rf["target_num"]):
                continue
            ctx = rf.get("context", "")
            if "…" in ctx or "..." in ctx or EXTRA_EXTERNAL_RE.search(ctx):
                continue
            if rf.get("has_unicode_anomaly"):
                record_ref_finding(
                    "UNICODE_HOMOGLYPH_TYPO",
                    "ERROR",
                    tgt,
                    f"Amendment cites '{tgt}' containing a non-ASCII homoglyph character.",
                    ctx,
                )
            elif tgt not in meta:
                rep_info = repeal_history.get(tgt)
                if rep_info is None and tgt not in repeal_history:
                    rep_info = lookup_git_repeal(tgt, repeal_history)
                if rep_info:
                    record_ref_finding(
                        "REF_TO_ABROGE",
                        "ERROR",
                        tgt,
                        (
                            f"Amendment cites '{tgt}', which was repealed on {rep_info['date']} "
                            f"by {rep_info['law']}."
                        ),
                        ctx,
                        {"repealed_by": rep_info},
                    )
                else:
                    record_ref_finding(
                        "UNRESOLVED_REF",
                        "ERROR",
                        tgt,
                        f"Amendment cites '{tgt}', which does not exist in the active 2026 French tax corpus.",
                        ctx,
                    )
            else:
                tmeta = meta[tgt]
                if tmeta["etat"] == "ABROGE":
                    record_ref_finding(
                        "REF_TO_ABROGE",
                        "ERROR",
                        tgt,
                        f"Amendment cites '{tgt}', which is marked ABROGE (date_fin={tmeta['date_fin']}).",
                        ctx,
                    )
                elif (
                    tmeta["etat"] == "ABROGE_DIFF"
                    and tmeta["date_fin"] < "2200-01-01"
                    and tgt not in repeal_targets
                ):
                    record_ref_finding(
                        "TEMPORAL_CLIFF",
                        "WARNING",
                        tgt,
                        f"Amendment cites '{tgt}', scheduled for repeal/expiry on {tmeta['date_fin']}.",
                        ctx,
                        {"date_fin": tmeta["date_fin"]},
                    )

    # 4c. Check CGI L.-prefix drafting bug (e.g. "Après l'article 777 du CGI, il est inséré un article L. 777 bis")
    if cgi_text:
        for m in re.finditer(
            r"(?:code\s+général\s+des\s+impôts[^\n]{0,80}|Après\s+l['’]article\s+\d+[^\n]{0,40})"
            r"(?:il\s+est\s+inséré|est\s+ajouté)\s+un\s+article\s+(L\.?\s*\d+[^\s,;:.]{0,20}(?:\s+bis|\s+ter)?)",
            cgi_text,
            re.I,
        ):
            bad_num = normalize_art_num(m.group(1))
            ex = cgi_text[max(0, m.start() - 20) : min(len(cgi_text), m.end() + 80)].replace("\n", " ").strip()
            record_ref_finding(
                "UNRESOLVED_REF",
                "ERROR",
                f"CGI:{bad_num}",
                (
                    f"Wrong codification prefix: amendment inserts '{m.group(1).strip()}' into the CGI "
                    f"(CGI articles never carry an 'L.' prefix; only LPF/CIBS do)."
                ),
                ex,
            )

    return True, findings, clean_coord_repeals


def sort_all_findings(all_findings: list[dict]) -> list[dict]:
    """
    Return ALL findings deterministically ranked by severity and legislative impact:
      1. ERRORs first (UNICODE_HOMOGLYPH_TYPO, CASCADING_DANGLING_REF, REF_TO_ABROGE,
         UNRESOLVED_REF, REPEAL_NONEXISTENT), with Adopted amendments & largest cascades first.
      2. WARNINGs next (TEMPORAL_CLIFF), Adopted first, soonest sunset date_fin first.
    """
    cat_order = {
        "UNICODE_HOMOGLYPH_TYPO": 0,
        "CASCADING_DANGLING_REF": 1,
        "REF_TO_ABROGE": 2,
        "UNRESOLVED_REF": 3,
        "REPEAL_NONEXISTENT": 4,
        "TEMPORAL_CLIFF": 5,
    }

    def rank_key(f: dict) -> tuple:
        sev = 0 if f["severity"] == "ERROR" else 1
        is_adopted = 0 if f.get("sort") == "Adopté" else 1
        stat_cnt = f.get("statutory_unpatched_count", 0)
        brk_cnt = f.get("broken_count", 0)
        dfin = f.get("date_fin", "9999-99-99")
        return (sev, cat_order.get(f["category"], 9), is_adopted, -stat_cnt, -brk_cnt, dfin, f["amendment_num"], f["target"])

    return sorted(all_findings, key=rank_key)


def main() -> None:
    parser = argparse.ArgumentParser(description="Live Sénat PLF 2027 Amendment Linter (ImpotsLean)")
    parser.add_argument("--refresh", action="store_true", help="Re-download the official Sénat CSV")
    parser.add_argument("--limit", type=int, default=0, help="Optional cap on operative amendments scanned (0 = all)")
    args = parser.parse_args()

    print("Loading 7,439-article French tax corpus metadata & reference graph...")
    meta, refs, traced = load_data()
    all_by_code: dict[str, set[str]] = {}
    for a in meta.values():
        all_by_code.setdefault(a["code"], set()).add(a["num"])
    repeal_history = build_repeal_history_lookup(traced)

    print(f"Fetching/loading official Sénat PLF 2027 dataset ({SENAT_PLF_CSV_URL})...")
    csv_path, cache_meta = fetch_plf_csv(refresh=args.refresh)

    with open(csv_path, "r", encoding="cp1252", errors="replace", newline="") as f:
        first_line = f.readline()
        if not first_line.lower().startswith("sep="):
            f.seek(0)
        reader = csv.DictReader(f, delimiter="\t")
        all_rows = [{k.strip(): (v.strip() if v else "") for k, v in r.items()} for r in reader]

    operative_rows = [r for r in all_rows if r.get("Dispositif")]
    if args.limit > 0:
        operative_rows = operative_rows[: args.limit]

    print(f"Scanning {len(operative_rows)} operative PLF 2027 amendments (out of {len(all_rows)} dossier rows)...")

    all_findings: list[dict] = []
    tax_amendments_count = 0
    clean_coord_repeals_total = 0
    amendments_with_findings: set[str] = set()
    adopted_amendments_with_findings: set[str] = set()

    for row in operative_rows:
        is_tax, f_list, clean_coord = lint_amendment(row, meta, refs, all_by_code, repeal_history)
        if is_tax:
            tax_amendments_count += 1
        clean_coord_repeals_total += clean_coord
        if f_list:
            all_findings.extend(f_list)
            amendments_with_findings.add(row["Numéro"])
            if row.get("Sort") == "Adopté":
                adopted_amendments_with_findings.add(row["Numéro"])

    cat_counts = Counter(f["category"] for f in all_findings)
    sev_counts = Counter(f["severity"] for f in all_findings)
    sort_counts = Counter(f["sort"] for f in all_findings)

    counts = {
        "total_findings": len(all_findings),
        "total_errors": sev_counts["ERROR"],
        "total_warnings": sev_counts["WARNING"],
        "cascading_repeals": cat_counts["CASCADING_DANGLING_REF"],
        "repeal_nonexistent": cat_counts["REPEAL_NONEXISTENT"],
        "clean_coordinated_repeals": clean_coord_repeals_total,
        "unicode_typos": cat_counts["UNICODE_HOMOGLYPH_TYPO"],
        "unresolved_refs": cat_counts["UNRESOLVED_REF"],
        "repealed_article_refs": cat_counts["REF_TO_ABROGE"],
        "temporal_cliffs": cat_counts["TEMPORAL_CLIFF"],
        "amendments_with_findings": len(amendments_with_findings),
        "adopted_amendments_with_findings": len(adopted_amendments_with_findings),
        "by_sort": dict(sort_counts.most_common()),
    }

    top_findings = sort_all_findings(all_findings)

    report = {
        "source": {
            "chamber": "Sénat",
            "dossier": SENAT_PLF_DOSSIER_NAME,
            "dossier_url": SENAT_PLF_DOSSIER_URL,
            "csv_url": SENAT_PLF_CSV_URL,
            "last_modified": cache_meta.get("last_modified", ""),
            "fetched_at": cache_meta.get("fetched_at", ""),
            "corpus_articles": len(meta),
        },
        "amendments_in_dossier": len(all_rows),
        "amendments_scanned": len(operative_rows),
        "tax_code_amendments_analyzed": tax_amendments_count,
        "counts": counts,
        "top_findings": top_findings,
    }

    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_JSON_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n=== LIVE PLF 2027 AUDIT SUMMARY ===")
    print(f"  Source                    : {SENAT_PLF_DOSSIER_NAME}")
    print(f"  Amendments scanned        : {len(operative_rows)} (tax-code scoped: {tax_amendments_count})")
    print(f"  Total ERRORs / WARNINGs   : {counts['total_errors']} ERROR(s), {counts['total_warnings']} WARNING(s)")
    print(f"  Cascading repeals         : {counts['cascading_repeals']} (plus {counts['clean_coordinated_repeals']} clean coordinated repeals)")
    print(f"  Unicode typos             : {counts['unicode_typos']}")
    print(f"  Repealed-article refs     : {counts['repealed_article_refs']}")
    print(f"  Unresolved refs           : {counts['unresolved_refs']}")
    print(f"  Temporal cliffs (WARN)    : {counts['temporal_cliffs']}")
    print(f"  Adopted amts w/ findings  : {counts['adopted_amendments_with_findings']}")
    print(f"  Report written to         : {OUTPUT_JSON_PATH}")


if __name__ == "__main__":
    main()
