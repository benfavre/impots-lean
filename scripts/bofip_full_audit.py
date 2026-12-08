#!/usr/bin/env python3
"""
Full BOFiP Corpus Audit across ALL ~9,182 live DGFiP administrative doctrine documents
(data.economie.gouv.fr `bofip-vigueur`, legally opposable under LPF Art. L. 80 A).

Workstream B of ImpotsLean:
  1. Downloads/streams all ~9,182 live BOFiP records from `bofip-vigueur/exports/jsonl`.
  2. Reuses `build_repeal_index()` from `git_blame_tracer.py` (6,629 repealed articles across
     all 7 official French tax code Git repos) + `build/corpus_meta.json` (7,439 live articles).
  3. Runs five high-precision audits across EVERY live BOFiP document (splitting `BOI-*`
     legally opposable doctrine vs `ACTU-*` dated publication notices):
       a. Live BOFiP documents citing repealed CGI / LPF / CGI Annexes I–IV / CIBS articles
          (explicit code attribution only -> near-zero false positives; distinguishes
          explicitly qualified historical mentions vs unqualified live citations).
       b. Live BOFiP documents citing the dead `(Abrogé)` statutory subdivisions
          (`CGI:1736 II` and `CGI:1465 A II`).
       c. Live BOFiP documents containing Turkish dotted `İ` (U+0130) homoglyph typos
          in article or subdivision numbers.
       d. Stale pre-2026 euro threshold audit across live BOFiP doctrine (checking the 6
          primary 2023–2025 IR/Micro-BIC/Micro-BNC/TVA ceilings + extended IS/BIC legacy
          ceilings, excluding multi-year comparative tables that include 2026 values and
          excluding dated `ACTU-*` news announcements).
       e. Full staleness distribution across all 9,182 documents by `debut_de_validite` year
          and by tax `serie`.
  4. Writes compact, structured results to `build/bofip_full_audit.json`.
"""

import argparse
import gzip
import html
import json
import re
import sys
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path("/home/pc1/dev/impots-lean")
BUILD_DIR = BASE_DIR / "build"
SCRIPTS_DIR = BASE_DIR / "scripts"
CACHE_PATH = BUILD_DIR / "bofip_vigueur.jsonl"
OUT_PATH = BUILD_DIR / "bofip_full_audit.json"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from git_blame_tracer import build_repeal_index, norm_to_slug  # noqa: E402
from parse_corpus import (  # noqa: E402
    ART_NUM_RE,
    LATIN_SET,
    NON_SUFFIX_TOKENS,
    normalize_art_num,
    resolve_lpf_star_alias,
)

EXPORT_URL = (
    "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/"
    "bofip-vigueur/exports/jsonl"
    "?select=identifiant_juridique,titre,debut_de_validite,serie,division,permalien,contenu"
)

# Stop-tokens that ART_NUM_RE's `[A-Zİ]{1,3}` suffix chunk must NEVER swallow as part of an article number.
# Verified strictly disjoint from all real 1–3 letter French tax article suffixes in corpus_meta.json!
BOFIP_STOP_UPPER = {
    "CGI", "LPF", "CIBS", "ANN", "ART", "BOI", "CF", "VOIR", "NOT", "NO",
    "IS", "IR", "BIC", "BNC", "CFE", "IF", "TFB", "TH", "ZRR", "PME", "DOM", "TOM",
    "UE", "CE", "SAS", "SCI", "SNC", "GIE", "SCR", "PEA", "PER", "CSG", "CRDS",
    "PAS", "DSN", "FEC", "TTC", "EUR", "TVA", "TFP", "TCA", "ENR", "PAT", "REC",
    "CTX", "RES", "DJC", "CAD", "TPS", "AIS", "IMG", "EAT", "RSA", "INT",
    "DU", "AUX", "DES", "LES", "ET", "OU", "EN", "UN", "UNE", "NI", "QUE", "QUI", "DONT", "LUI",
    "PAR", "SUR", "EST", "ONT", "SON", "SES", "POUR", "AVEC", "SANS", "DANS", "SELON", "SOUS", "PRIS",
}

ROMAN_SUBDIVS = {"I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"}

# Detects DGFiP withdrawn/tombstone BOI notices still hosted in `bofip-vigueur`
RETIRED_BOI_RE = re.compile(
    r"les\s+commentaires\s+contenus\s+dans\s+le\s+présent\s+(?:BOI|document)\s+sont\s+retirés",
    re.I,
)

# Local historical / repeal qualifier regex (distinguishes historical mentions from unqualified live refs)
HIST_QUALIFIER_RE = re.compile(
    r"(?:"
    r"\babrog[ée]s?\b|\babrogation\b|"
    r"\bsupprim[ée]s?\b|\bsuppression\b|"
    r"\bancien(?:ne)?s?\s+(?:articles?|art\.|dispositif|régime|CGI|LPF)\b|\banciennement\b|"
    r"\bantérieur(?:e|s|ement)?\b|"
    r"\bdans\s+(?:sa|leur)\s+rédaction\s+(?:antérieure|en\s+vigueur|applicable|issue|résultant)\b|"
    r"\ben\s+vigueur\s+(?:au|avant|jusqu['’]au)\b|"
    r"\b(?:n['’]est|ne\s+sont)\s+plus\s+(?:en\s+vigueur|applicable)\b|"
    r"\bcess[ée]\s+de\s+s['’]appliquer\b|\bne\s+s['’]applique(?:nt)?\s+plus\b|"
    r"\ba\s+été\s+(?:transfér|codifi|recodifi|repris|remplac|abrog|supprim)\w*|"
    r"\b(?:transfér[ée]s?|codifi[ée]s?|recodifi[ée]s?|repris)\s+(?:à|sous)\s+l['’]article\b|"
    r"\bdevenu\s+l['’]article\b|"
    r"\bpérim[ée]s?\b|\bcaduc\b|\bcaduque\b|\bmise?\s+en\s+extinction\b|"
    r"\btel(?:le)?s?\s+qu['’](?:il|elle)s?\s+résultai(?:t|ent)\b|"
    r"\b(?:exercices|revenus|opérations|dépenses|cessions|investissements)\s+"
    r"(?:antérieurs|clos\s+avant|réalis[ée]s?\s+avant|engag[ée]s?\s+avant)\b"
    r")",
    re.I,
)

# Pattern A: Narrative / inline citations ("l'article 199 quater B du CGI", "les articles X et Y de l'annexe II au CGI")
INLINE_ART_KW_RE = re.compile(r"\b(?:articles?|art\.)\s*", re.I)

# Explicit trailing code suffix right after an inline article number list
# Order matters: Annexe I..IV MUST be tested before bare CGI!
EXPLICIT_CODE_SUFFIX_RE = re.compile(
    r"^\s*(?:(?:,\s*)?(?:I{1,3}|IV|V|VI|al\.?\s*\d+|\d+°|[a-z]\)|\(\d+\)|précités?)\s*){0,2}"
    r"(?:"
    r"de\s+l['’]annexe\s+(?P<ann>IV|III|II|I)\s+(?:au|du)\s+(?:CGI\b|code\s+général\s+des\s+impôts\b)"
    r"|du\s+(?P<cgi>CGI\b|code\s+général\s+des\s+impôts\b)"
    r"|du\s+(?P<lpf>LPF\b|livre\s+des\s+procédures\s+fiscales\b)"
    r"|du\s+(?P<cibs>CIBS\b|code\s+des\s+impositions\s+sur\s+les\s+biens\s+et\s+services\b)"
    r")",
    re.I,
)

# Pattern B: Parenthetical / abbreviated BOFiP citations:
#   (CGI, art. 199 quater B)  |  (CGI, ann. II, art. 301 F)  |  (LPF, art. L. 80 A)  |  (CIBS, art. L. 422-13)
PAREN_CODE_PREFIX_RE = re.compile(
    r"(?:"
    r"\b(?P<cgi>CGI|code\s+général\s+des\s+impôts(?:\s*[\(\[]CGI[\)\]])?)\s*,?\s*"
    r"(?:ann(?:exe|\.)\s*(?P<ann>IV|III|II|I)\s*,?\s*)?"
    r"|"
    r"\b(?P<lpf>LPF|livre\s+des\s+procédures\s+fiscales(?:\s*[\(\[]LPF[\)\]])?)\s*,?\s*"
    r"|"
    r"\b(?P<cibs>CIBS|code\s+des\s+impositions\s+sur\s+les\s+biens\s+et\s+services(?:\s*[\(\[]CIBS[\)\]])?)\s*,?\s*"
    r")"
    r"art(?:icles?|\.)\s*",
    re.I,
)

# Dead (Abrogé) subdivisions identified in deep_audit.json: CGI:1736 II and CGI:1465 A II
DEAD_SUBDIV_PATTERNS = [
    (
        "CGI:1736",
        "II",
        re.compile(
            r"(?:"
            r"(?:\b(?:au|du|le|des|les|par\s+le)\s+(?:[A-Z]\s+du\s+)?II\s+de\s+l['’]article\s+1736\b)"
            r"|(?:\barticle\s+1736\s*(?:,|-|\s)\s*II\b)"
            r"|(?:\bCGI\s*,\s*art\.?\s*1736\s*,\s*II\b)"
            r")",
            re.I,
        ),
    ),
    (
        "CGI:1465 A",
        "II",
        re.compile(
            r"(?:"
            r"(?:\b(?:au|du|le|des|les|par\s+le)\s+(?:[A-Z]\s+du\s+)?II\s+de\s+l['’]article\s+1465\s+A\b)"
            r"|(?:\barticle\s+1465\s+A\s*(?:,|-|\s)\s*II\b)"
            r"|(?:\bCGI\s*,\s*art\.?\s*1465\s+A\s*,\s*II\b)"
            r")",
            re.I,
        ),
    ),
]

ANNEXE_MAP = {
    "I": "CGI_ANNEXE_1",
    "II": "CGI_ANNEXE_2",
    "III": "CGI_ANNEXE_3",
    "IV": "CGI_ANNEXE_4",
}

# Primary pre-2026 euro ceilings explicitly requested for audit (2023–2025 ceilings vs 2026 statutory values)
PRIMARY_STALE_THRESHOLDS = [
    {
        "id": "IR_BRACKET_2025",
        "token": "11 497",
        "regex": re.compile(r"(?<!\d)11\s?497(?:,00)?\s*(?:€|euros?\b)", re.I),
        "domain": "IR — 1re tranche du barème 2025 (CGI art. 197 I-1)",
        "expected_2026": ["11 600"],
        "target_series": {"IR", "RSA", "BIC", "BNC", "BA", "RFPI", "RPPM"},
    },
    {
        "id": "IR_BRACKET_2024",
        "token": "11 294",
        "regex": re.compile(r"(?<!\d)11\s?294(?:,00)?\s*(?:€|euros?\b)", re.I),
        "domain": "IR — 1re tranche du barème 2024 (CGI art. 197 I-1)",
        "expected_2026": ["11 600"],
        "target_series": {"IR", "RSA", "BIC", "BNC", "BA", "RFPI", "RPPM"},
    },
    {
        "id": "MICRO_BIC_VENTES_2023_2025",
        "token": "188 700",
        "regex": re.compile(r"(?<!\d)188\s?700(?:,00)?\s*(?:HT\s*)?(?:€|euros?\b)", re.I),
        "domain": "Micro-BIC — Seuil ventes 2023–2025 (CGI art. 50-0, 2026 = 203 100 €)",
        "expected_2026": ["203 100"],
        "target_series": {"BIC", "IR", "TVA", "BA", "IS"},
    },
    {
        "id": "MICRO_BIC_BNC_SERVICES_2023_2025",
        "token": "77 700",
        "regex": re.compile(r"(?<!\d)77\s?700(?:,00)?\s*(?:HT\s*)?(?:€|euros?\b)", re.I),
        "domain": "Micro-BIC/BNC — Seuil services 2023–2025 (CGI art. 50-0 / 102 ter, 2026 = 83 600 €)",
        "expected_2026": ["83 600"],
        "target_series": {"BIC", "BNC", "IR", "TVA", "IS"},
    },
    {
        "id": "TVA_FRANCHISE_SERVICES_2023_2024",
        "token": "36 800",
        "regex": re.compile(r"(?<!\d)36\s?800(?:,00)?\s*(?:HT\s*)?(?:€|euros?\b)", re.I),
        "domain": "TVA — Franchise en base services 2023–2024 (CGI art. 293 B, 2026 = 37 500 €)",
        "expected_2026": ["37 500"],
        "target_series": {"TVA", "BIC", "BNC"},
    },
    {
        "id": "TVA_FRANCHISE_VENTES_2023_2024",
        "token": "91 900",
        "regex": re.compile(r"(?<!\d)91\s?900(?:,00)?\s*(?:HT\s*)?(?:€|euros?\b)", re.I),
        "domain": "TVA — Franchise en base ventes 2023–2024 (CGI art. 293 B, 2026 = 85 000 €)",
        "expected_2026": ["85 000"],
        "target_series": {"TVA", "BIC", "BNC"},
    },
]

# Extended legacy statutory ceilings (older pre-2026 ceilings still embedded in untouched 2012–2021 active BOI docs)
EXTENDED_STALE_THRESHOLDS = [
    {
        "id": "IS_PME_15PCT_PRE2023",
        "token": "38 120",
        "regex": re.compile(r"(?<!\d)38\s?120(?:,00)?\s*(?:€|euros?\b)", re.I),
        "domain": "IS PME — Plafond bénéfice taux réduit 15 % pré-2023 (CGI art. 219 I-b, 2026 = 42 500 €)",
        "expected_2026": ["42 500"],
        "target_series": {"IS", "BIC", "CF", "INT", "RES", "SJ"},
    },
    {
        "id": "MICRO_BIC_VENTES_2011_2013",
        "token": "81 500",
        "regex": re.compile(r"(?<!\d)81\s?500(?:,00)?\s*(?:HT\s*)?(?:€|euros?\b)", re.I),
        "domain": "Micro-BIC — Ancien seuil ventes 2011–2013 (CGI art. 50-0, 2026 = 203 100 €)",
        "expected_2026": ["203 100"],
        "target_series": {"BIC", "IR", "TVA"},
    },
]


def normalize_text(raw: str | None) -> str:
    if not raw:
        return ""
    s = html.unescape(raw)
    s = s.replace("\u00a0", " ").replace("\u202f", " ").replace("\r", " ")
    return re.sub(r"\s+", " ", s).strip()


def download_bofip_jsonl(dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(
        EXPORT_URL,
        headers={
            "User-Agent": "ImpotsLean-BOFiP-FullAudit/1.0",
            "Accept-Encoding": "gzip",
        },
    )
    print(f"Downloading full BOFiP JSONL export to {dest}...")
    with urllib.request.urlopen(req, timeout=180) as resp:
        is_gzip = resp.headers.get("Content-Encoding", "").lower() == "gzip"
        stream = gzip.GzipFile(fileobj=resp) if is_gzip else resp
        written = 0
        with dest.open("wb") as out:
            while True:
                chunk = stream.read(1 << 18)
                if not chunk:
                    break
                out.write(chunk)
                written += len(chunk)
    print(f"Downloaded {written / (1024 * 1024):.1f} MB to {dest}")


def clean_article_num(raw_num: str, after_nm: str) -> str:
    """Trim accidentally swallowed trailing stop-tokens or Roman subdivision suffixes."""
    parts = raw_num.split()
    while len(parts) > 1 and parts[-1].upper() in BOFIP_STOP_UPPER:
        parts.pop()
    # If trailing token is a Roman numeral followed by punctuation like '.' or '-' or '§'
    if len(parts) > 1 and parts[-1] in ROMAN_SUBDIVS and re.match(r"^\s*[\.\-–,;:§]", after_nm):
        parts.pop()
    return " ".join(parts)


def extract_explicit_citations(norm_text: str) -> list[dict]:
    """
    Extract ONLY explicit CGI / LPF / CGI Annexes I-IV / CIBS citations from normalized BOFiP text.
    Returns list of dicts: {target_code, target_num, raw_match, pos, is_range, style, context, is_historical}.
    """
    citations: list[dict] = []
    n = len(norm_text)

    # --- Pass 1: Narrative / inline citations ("article(s) X [et Y] du CGI / du LPF / de l'annexe II au CGI / du CIBS") ---
    for m in INLINE_ART_KW_RE.finditer(norm_text):
        pos = m.end()
        tail = norm_text[pos : min(n, pos + 240)]
        # Stop at sentence boundary or semicolon
        m_stop = re.search(r"[;\n]", tail)
        if m_stop:
            tail = tail[: m_stop.start()]

        cur = 0
        extracted = []
        is_range = False
        while cur < len(tail):
            nm = ART_NUM_RE.match(tail, cur)
            if not nm:
                break
            raw_num = nm.group("num").strip()
            after_nm = tail[nm.end() :]
            # Guard against euro amounts / decimals / percentages / years after a comma
            if extracted and re.match(
                r"^(?:,\d|\s*(?:\d{3}\b|€|%|euros?\b|francs?\b|ans?\b|mois\b|jours?\b|°))",
                after_nm,
                re.I,
            ):
                break
            cleaned = clean_article_num(raw_num, after_nm)
            if not cleaned:
                break
            # Compute actual consumed end offset if we trimmed tokens from raw_num
            consumed_len = len(cleaned)
            # Use nm.end() if untouched, else advance past the trimmed prefix
            end_cur = nm.end() if cleaned == raw_num else cur + consumed_len
            extracted.append((normalize_art_num(cleaned), cleaned, pos + cur))
            cur = end_cur

            conn = re.match(r"^\s*(?:,|et|ou|à)\s+", tail[cur:], re.I)
            if conn:
                # Do NOT bridge across a second explicit "article(s)" keyword (might be another code!)
                nxt_seg = tail[cur + conn.end() :]
                if re.match(r"^(?:à\s+l['’]|de\s+l['’]|aux\s+|des\s+)?(?:articles?|art\.)\b", nxt_seg, re.I):
                    break
                # Stop if followed by a single-digit subdivision like ", 1°" or ", 2 " before code name
                if re.match(r"^\d+°", nxt_seg):
                    break
                if "à" in conn.group(0).lower():
                    is_range = True
                cur += conn.end()
                continue
            break

        if not extracted:
            continue

        after_list = tail[cur:]
        sm = EXPLICIT_CODE_SUFFIX_RE.match(after_list)
        if not sm:
            continue

        if sm.group("ann"):
            tcode = ANNEXE_MAP[sm.group("ann").upper()]
        elif sm.group("cgi"):
            tcode = "CGI"
        elif sm.group("lpf"):
            tcode = "LPF"
        elif sm.group("cibs"):
            tcode = "CIBS"
        else:
            continue

        # Local window for historical qualification
        win_start = max(0, m.start() - 120)
        win_end = min(n, pos + cur + sm.end() + 140)
        window = norm_text[win_start:win_end]
        is_hist = bool(HIST_QUALIFIER_RE.search(window))
        ctx = norm_text[max(0, m.start() - 45) : min(n, pos + cur + sm.end() + 55)].strip()

        for norm_num, raw_num, abs_pos in extracted:
            citations.append({
                "target_code": tcode,
                "target_num": norm_num,
                "raw_match": raw_num,
                "pos": abs_pos,
                "is_range": is_range,
                "style": "inline",
                "is_historical": is_hist,
                "context": ctx,
            })

    # --- Pass 2: Parenthetical / abbreviated citations ("(CGI, art. 199 quater B)", "(CGI, ann. II, art. 301 F)", "(LPF, art. L. 80 A)") ---
    for m in PAREN_CODE_PREFIX_RE.finditer(norm_text):
        if m.group("ann"):
            tcode = ANNEXE_MAP[m.group("ann").upper()]
        elif m.group("cgi"):
            tcode = "CGI"
        elif m.group("lpf"):
            tcode = "LPF"
        elif m.group("cibs"):
            tcode = "CIBS"
        else:
            continue

        pos = m.end()
        tail = norm_text[pos : min(n, pos + 160)]
        # Stop at closing paren, semicolon, BOI cross-ref, or another code tag
        m_stop = re.search(r"[\);]|\bBOI-|\b(?:CGI|LPF|CIBS)\b", tail)
        if m_stop:
            tail = tail[: m_stop.start()]

        cur = 0
        extracted = []
        is_range = False
        while cur < len(tail):
            nm = ART_NUM_RE.match(tail, cur)
            if not nm:
                break
            raw_num = nm.group("num").strip()
            after_nm = tail[nm.end() :]
            cleaned = clean_article_num(raw_num, after_nm)
            if not cleaned:
                break
            end_cur = nm.end() if cleaned == raw_num else cur + len(cleaned)
            extracted.append((normalize_art_num(cleaned), cleaned, pos + cur))
            cur = end_cur

            # In parentheticals, carefully avoid misparsing subdivisions like "(CGI, art. 150-0 A, 1)" or "(CGI, art. 182 A ter, III-1)"
            conn_art = re.match(r"^\s*(?:,|et|ou|à)\s*(?:art(?:icles?|\.)\s*)", tail[cur:], re.I)
            if conn_art:
                if "à" in conn_art.group(0).lower():
                    is_range = True
                cur += conn_art.end()
                continue

            conn_word = re.match(r"^\s*(?:et|ou|à)\s+", tail[cur:], re.I)
            if conn_word:
                nxt_seg = tail[cur + conn_word.end() :]
                # Must look like an article number (not "suiv.", "al.", "1°", "I")
                if re.match(r"^(?:[LRDA]\.?\s*\*?\s*\d|\d{2,})", nxt_seg):
                    if "à" in conn_word.group(0).lower():
                        is_range = True
                    cur += conn_word.end()
                    continue
            break

        if not extracted:
            continue

        win_start = max(0, m.start() - 120)
        win_end = min(n, pos + cur + 140)
        window = norm_text[win_start:win_end]
        is_hist = bool(HIST_QUALIFIER_RE.search(window))
        ctx = norm_text[max(0, m.start() - 45) : min(n, pos + cur + 65)].strip()

        for norm_num, raw_num, abs_pos in extracted:
            citations.append({
                "target_code": tcode,
                "target_num": norm_num,
                "raw_match": raw_num,
                "pos": abs_pos,
                "is_range": is_range,
                "style": "parenthetical",
                "is_historical": is_hist,
                "context": ctx,
            })

    return citations


def main() -> None:
    parser = argparse.ArgumentParser(description="Full BOFiP Corpus Audit (all ~9,182 live docs)")
    parser.add_argument("--force-download", action="store_true", help="Re-download bofip_vigueur.jsonl even if cached")
    parser.add_argument("--cleanup-cache", action="store_true", help="Delete bofip_vigueur.jsonl if >50 MB after audit")
    args = parser.parse_args()

    # 1. Ensure BOFiP JSONL dataset is available
    if args.force_download or not CACHE_PATH.exists() or CACHE_PATH.stat().st_size == 0:
        download_bofip_jsonl(CACHE_PATH)
    else:
        print(f"Using cached BOFiP corpus: {CACHE_PATH} ({CACHE_PATH.stat().st_size / (1024 * 1024):.1f} MB)")

    # 2. Load corpus_meta.json and build full Git repeal index (6,629 repealed articles)
    meta = json.loads((BUILD_DIR / "corpus_meta.json").read_text(encoding="utf-8"))
    print(f"Loaded corpus_meta.json: {len(meta)} articles across 7 tax codes.")

    live_by_code: dict[str, set[str]] = defaultdict(set)
    live_slugs_by_code: dict[str, dict[str, str]] = defaultdict(dict)
    abroge_in_head: dict[str, dict] = {}  # key: f"{code}:{slug}" -> article meta

    for aid, art in meta.items():
        code = art["code"]
        num = art["num"]
        slug = norm_to_slug(num)
        if art.get("etat") == "ABROGE":
            abroge_in_head[f"{code}:{slug}"] = art
        else:
            live_by_code[code].add(num)
            live_slugs_by_code[code][slug] = num

    print("Building full Git repeal index across all 7 tax code repositories...")
    repeal_index = build_repeal_index()
    print(f"Indexed {len(repeal_index)} repealed/deleted articles in Git history (+ {len(abroge_in_head)} ABROGE in HEAD).")

    # 3. Scan ALL live BOFiP documents
    total_docs = 0
    boi_docs = 0
    active_boi_docs = 0
    withdrawn_boi_docs = 0
    actu_docs = 0
    empty_content_docs = 0

    year_hist_all: Counter[str] = Counter()
    year_hist_boi: Counter[str] = Counter()
    year_hist_active_boi: Counter[str] = Counter()
    year_hist_withdrawn_boi: Counter[str] = Counter()
    year_hist_actu: Counter[str] = Counter()
    serie_counts: Counter[str] = Counter()
    serie_old_2012_2015: Counter[str] = Counter()

    # Citation stats
    total_explicit_citations = 0
    citations_by_code: Counter[str] = Counter()
    resolved_live_citations = 0
    repealed_citation_mentions_total = 0

    # Per-repealed-article aggregation (key = f"{code}:{slug}")
    repealed_agg: dict[str, dict] = {}
    docs_with_any_repealed_all: set[str] = set()
    docs_with_unqualified_repealed_all: set[str] = set()
    docs_with_any_repealed_active_boi: set[str] = set()
    docs_with_unqualified_repealed_active_boi: set[str] = set()
    docs_with_repealed_withdrawn_boi: set[str] = set()
    docs_with_unqualified_repealed_by_serie: Counter[str] = Counter()

    # Dead (Abrogé) subdivisions hits
    dead_subdiv_hits: list[dict] = []

    # Turkish İ (U+0130) homoglyph hits
    unicode_hits: list[dict] = []

    # Stale pre-2026 euro threshold hits
    primary_threshold_stats = {
        t["id"]: {
            "id": t["id"],
            "token": f"{t['token']} €",
            "domain": t["domain"],
            "expected_2026": t["expected_2026"],
            "all_docs_with_euro_token": 0,
            "excluded_2026_docs_or_comparative_tables": 0,
            "excluded_actu_notices": 0,
            "stale_pre2026_boi_docs": 0,
            "hits": [],
        }
        for t in PRIMARY_STALE_THRESHOLDS
    }
    extended_threshold_stats = {
        t["id"]: {
            "id": t["id"],
            "token": f"{t['token']} €",
            "domain": t["domain"],
            "expected_2026": t["expected_2026"],
            "all_docs_with_euro_token": 0,
            "excluded_2026_docs_or_comparative_tables": 0,
            "excluded_actu_notices": 0,
            "stale_pre2026_boi_docs": 0,
            "hits": [],
        }
        for t in EXTENDED_STALE_THRESHOLDS
    }

    print("Auditing all live BOFiP documents...")
    with CACHE_PATH.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            total_docs += 1

            bid = rec.get("identifiant_juridique") or ""
            titre = (rec.get("titre") or "").strip()
            dv = (rec.get("debut_de_validite") or "").strip()
            serie = rec.get("serie") or "NONE"
            permalien = rec.get("permalien") or ""
            raw_content = rec.get("contenu") or ""
            is_actu = bid.startswith("ACTU-")
            norm_text = normalize_text(raw_content) if raw_content.strip() else ""
            is_withdrawn_boi = (not is_actu) and bool(RETIRED_BOI_RE.search(norm_text))
            is_active_boi = (not is_actu) and (not is_withdrawn_boi)
            doc_kind = "ACTU" if is_actu else ("BOI_WITHDRAWN" if is_withdrawn_boi else "BOI_ACTIVE")

            if is_actu:
                actu_docs += 1
            else:
                boi_docs += 1
                if is_withdrawn_boi:
                    withdrawn_boi_docs += 1
                else:
                    active_boi_docs += 1

            year = dv[:4] if len(dv) >= 4 and dv[:4].isdigit() else "UNKNOWN"
            year_hist_all[year] += 1
            if is_actu:
                year_hist_actu[year] += 1
            else:
                year_hist_boi[year] += 1
                if is_withdrawn_boi:
                    year_hist_withdrawn_boi[year] += 1
                else:
                    year_hist_active_boi[year] += 1

            serie_counts[serie] += 1
            if year in ("2012", "2013", "2014", "2015"):
                serie_old_2012_2015[serie] += 1

            if not norm_text:
                empty_content_docs += 1
                continue

            # --- Audit (c): Turkish İ (U+0130) homoglyph typos ---
            if "\u0130" in norm_text:
                for um in re.finditer("\u0130", norm_text):
                    snip = norm_text[max(0, um.start() - 55) : min(len(norm_text), um.end() + 55)].strip()
                    in_art = bool(re.search(r"(?:art(?:icle|\.)?\s*\d+|\b(?:du|au|le)\s+İ\s+du\b)", snip, re.I))
                    unicode_hits.append({
                        "bofip_id": bid,
                        "doc_kind": doc_kind,
                        "serie": serie,
                        "titre": titre,
                        "debut_de_validite": dv,
                        "permalien": permalien,
                        "char": "U+0130 (İ)",
                        "in_statutory_citation": in_art,
                        "snippet": snip,
                    })

            # --- Audit (b): Dead (Abrogé) subdivisions (CGI:1736 II, CGI:1465 A II) ---
            if "1736" in norm_text or "1465 A" in norm_text:
                seen_dead_in_doc = set()
                for target_art, target_subdiv, pat in DEAD_SUBDIV_PATTERNS:
                    anchor = "1736" if "1736" in target_art else "1465 A"
                    if anchor not in norm_text:
                        continue
                    for dm in pat.finditer(norm_text):
                        # Verify CGI context nearby and not an external code
                        local = norm_text[max(0, dm.start() - 60) : min(len(norm_text), dm.end() + 90)]
                        if not re.search(r"\b(?:CGI|code\s+général\s+des\s+impôts)\b", local, re.I):
                            continue
                        hist_win = norm_text[max(0, dm.start() - 120) : min(len(norm_text), dm.end() + 140)]
                        is_hist = bool(HIST_QUALIFIER_RE.search(hist_win)) or is_withdrawn_boi
                        k = (bid, target_art, target_subdiv, is_hist)
                        if k in seen_dead_in_doc:
                            continue
                        seen_dead_in_doc.add(k)
                        dead_subdiv_hits.append({
                            "target_article": target_art,
                            "target_subdiv": target_subdiv,
                            "bofip_id": bid,
                            "doc_kind": doc_kind,
                            "serie": serie,
                            "titre": titre,
                            "debut_de_validite": dv,
                            "permalien": permalien,
                            "is_historical_qualified": is_hist,
                            "snippet": local.strip(),
                        })

            # --- Audit (d): Stale pre-2026 euro thresholds ---
            year_int = int(year) if year.isdigit() else 9999
            for tlist, stats_map in (
                (PRIMARY_STALE_THRESHOLDS, primary_threshold_stats),
                (EXTENDED_STALE_THRESHOLDS, extended_threshold_stats),
            ):
                for t in tlist:
                    tok_prefix = t["token"].split()[0]
                    if tok_prefix not in norm_text:
                        continue
                    tm = t["regex"].search(norm_text)
                    if not tm:
                        continue
                    st = stats_map[t["id"]]
                    st["all_docs_with_euro_token"] += 1
                    if is_actu or is_withdrawn_boi:
                        st["excluded_actu_notices"] += 1
                        continue
                    has_2026_val = any(v in norm_text for v in t["expected_2026"])
                    if year_int >= 2026 or has_2026_val:
                        st["excluded_2026_docs_or_comparative_tables"] += 1
                        continue
                    snip_win = norm_text[max(0, tm.start() - 90) : min(len(norm_text), tm.end() + 110)]
                    st["stale_pre2026_boi_docs"] += 1
                    if len(st["hits"]) < 25:
                        st["hits"].append({
                            "bofip_id": bid,
                            "serie": serie,
                            "titre": titre,
                            "debut_de_validite": dv,
                            "permalien": permalien,
                            "matched_amount": tm.group(0).strip(),
                            "is_historical_qualified": bool(HIST_QUALIFIER_RE.search(snip_win)),
                            "snippet": snip_win.strip(),
                        })

            # --- Audit (a): High-precision explicit CGI / LPF / Annexe / CIBS citation cross-check ---
            cits = extract_explicit_citations(norm_text)
            if not cits:
                continue

            # Deduplicate per (doc, target_code, slug) keeping strongest status (unqualified > qualified)
            doc_repealed_best: dict[tuple[str, str], dict] = {}

            for c in cits:
                tcode = c["target_code"]
                norm_num = c["target_num"]

                # Normalize LPF R. <-> R* and CGI 1 <-> 1er
                if tcode == "LPF":
                    norm_num = resolve_lpf_star_alias(norm_num, live_by_code["LPF"])
                if norm_num == "1er" and "1" in live_by_code[tcode] and "1er" not in live_by_code[tcode]:
                    norm_num = "1"
                elif norm_num == "1" and "1er" in live_by_code[tcode] and "1" not in live_by_code[tcode]:
                    norm_num = "1er"

                # Sanity guards for CGI numbers (1..2000, never L/R/D/A prefix)
                if tcode == "CGI":
                    if re.match(r"^[LRDA]\*?\d", norm_num):
                        continue
                    m_lead = re.match(r"^(\d+)", norm_num)
                    if not m_lead or int(m_lead.group(1)) == 0 or int(m_lead.group(1)) > 2000:
                        continue
                elif tcode in ("LPF", "CIBS"):
                    if not re.match(r"^[LRDA]\*?\d", norm_num):
                        continue

                # Check if currently LIVE in corpus_meta.json
                # First handle trailing Roman subdivision accidentally attached when base IS live
                # (ONLY strip if exact full slug is NOT a real live article AND NOT a real repealed article!)
                slug = norm_to_slug(norm_num)
                rep_key = f"{tcode}:{slug}"

                if slug not in live_slugs_by_code[tcode]:
                    m_rom = re.match(r"^(.+?)\s+(I|II|III|IV|V|VI|VII|VIII)$", norm_num)
                    if m_rom:
                        base_slug = norm_to_slug(m_rom.group(1))
                        # If the compound slug is NOT in repeal_index (e.g., "647 III") and base IS live, strip Roman subdiv!
                        if rep_key not in repeal_index and rep_key not in abroge_in_head and base_slug in live_slugs_by_code[tcode]:
                            norm_num = m_rom.group(1)
                            slug = base_slug
                            rep_key = f"{tcode}:{slug}"

                total_explicit_citations += 1
                citations_by_code[tcode] += 1

                if slug in live_slugs_by_code[tcode]:
                    resolved_live_citations += 1
                    continue

                # Check if Turkish İ typo in citation -> also check ASCII-fixed version against live / repeal!
                repeal_info = None
                repeal_source = None
                if rep_key in abroge_in_head:
                    art_ab = abroge_in_head[rep_key]
                    repeal_info = {
                        "date": art_ab.get("date_fin") or art_ab.get("date_debut") or "",
                        "law": "ABROGE in HEAD corpus_meta",
                        "sha": "",
                    }
                    repeal_source = "ABROGE_IN_HEAD"
                elif rep_key in repeal_index:
                    repeal_info = repeal_index[rep_key]
                    repeal_source = "GIT_REPEAL_INDEX"
                elif "\u0130" in norm_num:
                    fixed_slug = norm_to_slug(norm_num.replace("\u0130", "I"))
                    fixed_key = f"{tcode}:{fixed_slug}"
                    if fixed_key in repeal_index:
                        repeal_info = repeal_index[fixed_key]
                        repeal_source = "GIT_REPEAL_INDEX_VIA_UNICODE_FIX"

                if repeal_info is None:
                    continue

                repealed_citation_mentions_total += 1
                dkey = (tcode, slug)
                existing = doc_repealed_best.get(dkey)
                # Prefer unqualified over historical-qualified if a doc mentions the same repealed article twice
                if existing is None or (existing["is_historical"] and not c["is_historical"]):
                    doc_repealed_best[dkey] = {
                        "target_code": tcode,
                        "target_num": norm_num,
                        "slug": slug,
                        "repeal_info": repeal_info,
                        "repeal_source": repeal_source,
                        "is_historical": c["is_historical"],
                        "is_range": c["is_range"],
                        "style": c["style"],
                        "context": c["context"],
                    }

            # Aggregate per-document repealed hits
            doc_has_unqual = False
            for (tcode, slug), info in doc_repealed_best.items():
                agg_key = f"{tcode}:{slug}"
                if agg_key not in repealed_agg:
                    repealed_agg[agg_key] = {
                        "target_code": tcode,
                        "target_slug": slug,
                        "num_variants": Counter(),
                        "repealed_date": info["repeal_info"].get("date", ""),
                        "repealed_by": info["repeal_info"].get("law", ""),
                        "repeal_source": info["repeal_source"],
                        "total_docs_all": 0,
                        "unqualified_docs_all": 0,
                        "historical_docs_all": 0,
                        "total_docs_active_boi": 0,
                        "unqualified_docs_active_boi": 0,
                        "historical_docs_active_boi": 0,
                        "withdrawn_tombstone_boi_docs": 0,
                        "actu_notice_docs": 0,
                        "range_docs_active_boi": 0,
                        "sample_unqualified_active_boi": [],
                        "sample_historical_active_boi": [],
                    }
                agg = repealed_agg[agg_key]
                agg["num_variants"][info["target_num"]] += 1
                agg["total_docs_all"] += 1
                if info["is_historical"] or is_withdrawn_boi:
                    agg["historical_docs_all"] += 1
                else:
                    agg["unqualified_docs_all"] += 1
                    doc_has_unqual = True

                if is_actu:
                    agg["actu_notice_docs"] += 1
                elif is_withdrawn_boi:
                    agg["withdrawn_tombstone_boi_docs"] += 1
                else:
                    agg["total_docs_active_boi"] += 1
                    if info["is_historical"]:
                        agg["historical_docs_active_boi"] += 1
                        if len(agg["sample_historical_active_boi"]) < 3:
                            agg["sample_historical_active_boi"].append({
                                "bofip_id": bid,
                                "serie": serie,
                                "debut_de_validite": dv,
                                "permalien": permalien,
                                "snippet": info["context"][:220],
                            })
                    else:
                        agg["unqualified_docs_active_boi"] += 1
                        if info["is_range"]:
                            agg["range_docs_active_boi"] += 1
                        if len(agg["sample_unqualified_active_boi"]) < 5:
                            agg["sample_unqualified_active_boi"].append({
                                "bofip_id": bid,
                                "serie": serie,
                                "titre": titre[:140],
                                "debut_de_validite": dv,
                                "permalien": permalien,
                                "style": info["style"],
                                "is_range": info["is_range"],
                                "snippet": info["context"][:220],
                            })

            if doc_repealed_best:
                docs_with_any_repealed_all.add(bid)
                if is_withdrawn_boi:
                    docs_with_repealed_withdrawn_boi.add(bid)
                elif is_active_boi:
                    docs_with_any_repealed_active_boi.add(bid)
                if doc_has_unqual:
                    docs_with_unqualified_repealed_all.add(bid)
                    if is_active_boi:
                        docs_with_unqualified_repealed_active_boi.add(bid)
                        docs_with_unqualified_repealed_by_serie[serie] += 1

    # 4. Finalize & rank repealed articles
    repealed_list = []
    repealed_by_code_summary: dict[str, dict] = defaultdict(
        lambda: {"unique_repealed_articles": 0, "unqualified_active_boi_doc_citations": 0, "total_all_doc_citations": 0}
    )
    for agg in repealed_agg.values():
        canonical_num = agg["num_variants"].most_common(1)[0][0]
        tid = f"{agg['target_code']}:{canonical_num}"
        entry = {
            "target_id": tid,
            "target_code": agg["target_code"],
            "target_num": canonical_num,
            "repealed_date": agg["repealed_date"],
            "repealed_by": agg["repealed_by"],
            "repeal_source": agg["repeal_source"],
            "total_docs_all": agg["total_docs_all"],
            "unqualified_docs_all": agg["unqualified_docs_all"],
            "historical_docs_all": agg["historical_docs_all"],
            "total_docs_active_boi": agg["total_docs_active_boi"],
            "unqualified_docs_active_boi": agg["unqualified_docs_active_boi"],
            "historical_docs_active_boi": agg["historical_docs_active_boi"],
            "withdrawn_tombstone_boi_docs": agg["withdrawn_tombstone_boi_docs"],
            "actu_notice_docs": agg["actu_notice_docs"],
            "range_docs_active_boi": agg["range_docs_active_boi"],
            "sample_unqualified_active_boi": agg["sample_unqualified_active_boi"],
            "sample_historical_active_boi": agg["sample_historical_active_boi"],
        }
        repealed_list.append(entry)
        cs = repealed_by_code_summary[agg["target_code"]]
        cs["unique_repealed_articles"] += 1
        cs["unqualified_active_boi_doc_citations"] += agg["unqualified_docs_active_boi"]
        cs["total_all_doc_citations"] += agg["total_docs_all"]

    # Sort primarily by unqualified ACTIVE BOI doctrine citations desc, then total docs desc
    repealed_list.sort(
        key=lambda x: (-x["unqualified_docs_active_boi"], -x["unqualified_docs_all"], -x["total_docs_all"], x["target_id"])
    )
    top50_all_codes = repealed_list[:50]
    top50_cgi = [x for x in repealed_list if x["target_code"] == "CGI"][:50]
    top20_lpf_annexes = [x for x in repealed_list if x["target_code"] != "CGI"][:20]

    # Year staleness summary
    sorted_years = sorted(year_hist_all.keys())
    year_histogram = [
        {
            "year": y,
            "total_docs": year_hist_all[y],
            "active_boi_doctrine_docs": year_hist_active_boi[y],
            "withdrawn_boi_tombstone_docs": year_hist_withdrawn_boi[y],
            "actu_notice_docs": year_hist_actu[y],
            "pct_of_total": round(100.0 * year_hist_all[y] / max(1, total_docs), 2),
        }
        for y in sorted_years
    ]

    def sum_years(counter: Counter, ys: tuple[str, ...]) -> int:
        return sum(counter.get(y, 0) for y in ys)

    staleness_buckets = {
        "untouched_since_2012_launch": {
            "total_docs": year_hist_all.get("2012", 0),
            "active_boi_doctrine_docs": year_hist_active_boi.get("2012", 0),
            "pct_of_all_docs": round(100.0 * year_hist_all.get("2012", 0) / max(1, total_docs), 2),
            "pct_of_active_boi_docs": round(100.0 * year_hist_active_boi.get("2012", 0) / max(1, active_boi_docs), 2),
        },
        "decade_old_2012_2015": {
            "total_docs": sum_years(year_hist_all, ("2012", "2013", "2014", "2015")),
            "active_boi_doctrine_docs": sum_years(year_hist_active_boi, ("2012", "2013", "2014", "2015")),
            "pct_of_all_docs": round(100.0 * sum_years(year_hist_all, ("2012", "2013", "2014", "2015")) / max(1, total_docs), 2),
            "pct_of_active_boi_docs": round(100.0 * sum_years(year_hist_active_boi, ("2012", "2013", "2014", "2015")) / max(1, active_boi_docs), 2),
        },
        "older_2016_2020": {
            "total_docs": sum_years(year_hist_all, ("2016", "2017", "2018", "2019", "2020")),
            "active_boi_doctrine_docs": sum_years(year_hist_active_boi, ("2016", "2017", "2018", "2019", "2020")),
        },
        "recent_2021_2025": {
            "total_docs": sum_years(year_hist_all, ("2021", "2022", "2023", "2024", "2025")),
            "active_boi_doctrine_docs": sum_years(year_hist_active_boi, ("2021", "2022", "2023", "2024", "2025")),
        },
        "updated_in_2026": {
            "total_docs": year_hist_all.get("2026", 0),
            "active_boi_doctrine_docs": year_hist_active_boi.get("2026", 0),
            "pct_of_all_docs": round(100.0 * year_hist_all.get("2026", 0) / max(1, total_docs), 2),
            "pct_of_active_boi_docs": round(100.0 * year_hist_active_boi.get("2026", 0) / max(1, active_boi_docs), 2),
        },
    }

    serie_breakdown = [
        {
            "serie": s,
            "total_docs": cnt,
            "docs_2012_2015": serie_old_2012_2015[s],
            "pct_2012_2015": round(100.0 * serie_old_2012_2015[s] / max(1, cnt), 1),
            "active_boi_docs_with_unqualified_repealed_ref": docs_with_unqualified_repealed_by_serie[s],
        }
        for s, cnt in serie_counts.most_common()
    ]

    dead_subdiv_unqual = [x for x in dead_subdiv_hits if not x["is_historical_qualified"]]
    dead_subdiv_hist = [x for x in dead_subdiv_hits if x["is_historical_qualified"]]

    total_unqual_pairs_all = sum(x["unqualified_docs_all"] for x in repealed_list)
    total_hist_pairs_all = sum(x["historical_docs_all"] for x in repealed_list)
    total_unqual_pairs_active_boi = sum(x["unqualified_docs_active_boi"] for x in repealed_list)
    total_hist_pairs_active_boi = sum(x["historical_docs_active_boi"] for x in repealed_list)

    out = {
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/bofip-vigueur/exports/jsonl",
        "corpus_summary": {
            "total_bofip_docs_audited": total_docs,
            "active_boi_doctrine_docs": active_boi_docs,
            "withdrawn_boi_tombstone_docs_in_vigueur": withdrawn_boi_docs,
            "actu_notice_docs": actu_docs,
            "empty_content_docs": empty_content_docs,
            "tax_articles_in_corpus_meta": len(meta),
            "git_repeal_index_size": len(repeal_index),
            "abroge_articles_in_head": len(abroge_in_head),
            "total_explicit_tax_citations_extracted": total_explicit_citations,
            "explicit_citations_by_code": dict(citations_by_code.most_common()),
            "resolved_live_citations": resolved_live_citations,
        },
        "headline_counts": {
            "unique_repealed_articles_cited_in_bofip": len(repealed_list),
            "unique_repealed_cgi_articles_cited": sum(1 for x in repealed_list if x["target_code"] == "CGI"),
            "unique_repealed_articles_cited_unqualified_in_active_boi": sum(1 for x in repealed_list if x["unqualified_docs_active_boi"] > 0),
            "bofip_docs_citing_any_repealed_article_all": len(docs_with_any_repealed_all),
            "bofip_docs_citing_unqualified_repealed_article_all": len(docs_with_unqualified_repealed_all),
            "active_boi_docs_citing_any_repealed_article": len(docs_with_any_repealed_active_boi),
            "active_boi_docs_citing_unqualified_repealed_article": len(docs_with_unqualified_repealed_active_boi),
            "pct_active_boi_with_unqualified_repealed_ref": round(100.0 * len(docs_with_unqualified_repealed_active_boi) / max(1, active_boi_docs), 2),
            "withdrawn_boi_tombstones_citing_repealed": len(docs_with_repealed_withdrawn_boi),
            "doc_article_repealed_pairs_unqualified_all": total_unqual_pairs_all,
            "doc_article_repealed_pairs_historical_all": total_hist_pairs_all,
            "doc_article_repealed_pairs_unqualified_active_boi": total_unqual_pairs_active_boi,
            "doc_article_repealed_pairs_historical_active_boi": total_hist_pairs_active_boi,
            "dead_subdivision_hits_total": len(dead_subdiv_hits),
            "dead_subdivision_hits_unqualified": len(dead_subdiv_unqual),
            "dead_subdivision_hits_historical": len(dead_subdiv_hist),
            "turkish_dotted_i_hits_total": len(unicode_hits),
            "turkish_dotted_i_in_statutory_citations": sum(1 for x in unicode_hits if x["in_statutory_citation"]),
            "primary_stale_pre2026_threshold_boi_hits": sum(v["stale_pre2026_boi_docs"] for v in primary_threshold_stats.values()),
            "extended_stale_pre2026_threshold_boi_hits": sum(v["stale_pre2026_boi_docs"] for v in extended_threshold_stats.values()),
        },
        "repealed_by_code": dict(repealed_by_code_summary),
        "staleness_distribution": {
            "buckets": staleness_buckets,
            "by_year": year_histogram,
            "by_serie": serie_breakdown,
        },
        "top_50_repealed_cgi_articles": top50_cgi,
        "top_50_repealed_all_codes": top50_all_codes,
        "top_20_repealed_lpf_annexes_cibs": top20_lpf_annexes,
        "dead_subdivision_citations": {
            "targets_checked": ["CGI:1736 II", "CGI:1465 A II"],
            "unqualified_live_hits": dead_subdiv_unqual,
            "historically_qualified_hits": dead_subdiv_hist,
        },
        "turkish_dotted_i_typos": unicode_hits,
        "stale_pre2026_thresholds": {
            "primary_2023_2025_ceilings": list(primary_threshold_stats.values()),
            "extended_legacy_ceilings": list(extended_threshold_stats.values()),
        },
    }

    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    out_kb = OUT_PATH.stat().st_size / 1024
    print(f"\nSaved structured full audit to {OUT_PATH} ({out_kb:.1f} KB)")

    # Print crisp console summary
    hc = out["headline_counts"]
    print("\n================ FULL BOFiP CORPUS AUDIT SUMMARY ================")
    print(f"Live BOFiP docs audited:      {total_docs:,} ({active_boi_docs:,} active BOI + {withdrawn_boi_docs:,} withdrawn tombstones + {actu_docs:,} ACTU)")
    print(f"Explicit tax citations found: {total_explicit_citations:,} (live-resolved: {resolved_live_citations:,})")
    print(f"Unique repealed articles cited: {hc['unique_repealed_articles_cited_in_bofip']:,} "
          f"(CGI: {hc['unique_repealed_cgi_articles_cited']:,}; unqualified in active BOI: {hc['unique_repealed_articles_cited_unqualified_in_active_boi']:,})")
    print(f"ACTIVE BOI doctrine docs citing >=1 UNQUALIFIED repealed article: "
          f"{hc['active_boi_docs_citing_unqualified_repealed_article']:,} / {active_boi_docs:,} "
          f"({hc['pct_active_boi_with_unqualified_repealed_ref']}%)")
    print(f"All BOFiP docs citing >=1 UNQUALIFIED repealed article:           "
          f"{hc['bofip_docs_citing_unqualified_repealed_article_all']:,} / {total_docs:,}")
    print(f"Doc-article repealed pairs (active BOI): {total_unqual_pairs_active_boi:,} unqualified vs {total_hist_pairs_active_boi:,} historically qualified")
    print(f"Dead (Abrogé) subdivisions (1736 II, 1465 A II): {len(dead_subdiv_unqual)} unqualified live + {len(dead_subdiv_hist)} historical")
    print(f"Turkish İ (U+0130) typos:     {len(unicode_hits)} hit(s)")
    print(f"Stale pre-2026 euro ceilings: primary={hc['primary_stale_pre2026_threshold_boi_hits']}, "
          f"extended={hc['extended_stale_pre2026_threshold_boi_hits']}")
    print(f"Staleness: 2012 launch={staleness_buckets['untouched_since_2012_launch']['total_docs']:,} "
          f"({staleness_buckets['untouched_since_2012_launch']['pct_of_all_docs']}%), "
          f"2012–2015={staleness_buckets['decade_old_2012_2015']['total_docs']:,} "
          f"({staleness_buckets['decade_old_2012_2015']['pct_of_all_docs']}%), "
          f"2026={staleness_buckets['updated_in_2026']['total_docs']:,} "
          f"({staleness_buckets['updated_in_2026']['pct_of_all_docs']}%)")

    print("\n--- Top 15 Most-Cited Repealed CGI Articles (Unqualified ACTIVE BOI Doctrine) ---")
    for item in top50_cgi[:15]:
        print(
            f"  {item['target_id']:22s} | rep {item['repealed_date'] or '?':10s} | "
            f"unqual active BOI={item['unqualified_docs_active_boi']:3d} "
            f"(hist={item['historical_docs_active_boi']:2d}, tomb={item['withdrawn_tombstone_boi_docs']:2d}, all={item['total_docs_all']:3d}) | "
            f"{item['repealed_by'][:48]}"
        )

    if args.cleanup_cache and CACHE_PATH.exists():
        mb = CACHE_PATH.stat().st_size / (1024 * 1024)
        if mb > 50.0:
            CACHE_PATH.unlink()
            print(f"\nDeleted large raw cache {CACHE_PATH} ({mb:.1f} MB > 50 MB).")


if __name__ == "__main__":
    main()
