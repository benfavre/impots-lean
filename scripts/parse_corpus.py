#!/usr/bin/env python3
"""
High-precision parser for all 7 official French tax codes (DILA/Légifrance via Tricoteuses):
  - Code général des impôts (CGI)
  - CGI Annexes I, II, III, IV
  - Livre des procédures fiscales (LPF)
  - Code des impositions sur les biens et services (CIBS)

Extracts:
  - Full article metadata, status, effective dates, hierarchy, subdivisions
  - High-precision operative cross-references (with external-code & historical filtering)
  - Unicode anomaly / drafting typo checks (e.g. non-ASCII letters inside article numbers)
  - Reference-graph diagnostics ready for Git-blame tracing and Lean 4 formalization
"""

import glob
import json
import re
from collections import Counter, defaultdict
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

# Sorted LONGEST-FIRST so e.g. "terdecies" matches before "ter", "quaterdecies" before "quater"!
LATIN_LIST = sorted(
    [
        "bis", "ter", "quater", "quinquies", "sexies", "septies", "octies", "nonies", "novies",
        "decies", "undecies", "duodecies", "terdecies", "quaterdecies", "quindecies",
        "sexdecies", "septdecies", "octodecies", "novodecies", "vicies", "unvicies",
        "duovicies", "tervicies", "quatervicies", "quinvicies", "sexvicies", "septvicies",
        "octovicies", "novovicies", "tricies", "untricies", "duotricies", "tertricies",
        "quatertricies", "quintricies",
    ],
    key=len,
    reverse=True,
)
LATIN_ALT = "|".join(LATIN_LIST)
LATIN_SET = set(LATIN_LIST)

# Matches every real French tax article number shape (CGI, Annexes, LPF, CIBS), including:
#   197, 1er, 1594 A, 244 quater B bis, 1649 quater-0 B bis, 1723 ter-00 B,
#   238 bis-0 I, 235 ter ZAA, 10 G-0 bis, 1043-0 A,
#   L. 16-0 BA, L. 102 AG, R* 196-1, A. 10-0 AC-1, L. 312-104, D. 422-1
# Also captures non-ASCII uppercase letters (like Turkish İ) so statutory typos are detected!
SUFFIX_CHUNK = (
    r"(?:"
    r"-(?:00|0|\d+)(?:[A-Zİ]{1,2}(?![a-zà-ÿ]))?"
    r"|\s+(?:" + LATIN_ALT + r")(?![a-zà-ÿ])"
    r"|\s+[A-Zİ]{1,3}(?![a-zà-ÿ])"
    r")"
)

ART_NUM_RE = re.compile(
    r"(?P<num>"
    r"(?:[LRDA]\.?\s*\*?\s*\d+(?:er)?(?:-\d+)*" + SUFFIX_CHUNK + r"{0,5})"
    r"|"
    r"(?:\d+(?:er)?(?:-\d+)*" + SUFFIX_CHUNK + r"{0,5})"
    r")"
)

NON_SUFFIX_TOKENS = {
    "DU", "DE", "ET", "OU", "AU", "EN", "LE", "LA", "UN", "SI", "IL", "CE", "NE", "NI",
    "PAR", "SUR", "EST", "ONT", "SON", "SES", "AUX", "DES", "LES", "QUE", "QUI", "DONT",
    "LUI", "EUR", "TVA", "HT", "TTC",
}

EXTERNAL_CODE_RE = re.compile(
    r"(?:"
    r"\bde\s+la\s+loi\b|\bdes\s+lois\b|\bde\s+la\s+même\s+loi\b|\bde\s+ladite\s+loi\b|"
    r"\bde\s+l['’]ordonnance\b|\bde\s+la\s+même\s+ordonnance\b|\bde\s+ladite\s+ordonnance\b|"
    r"\bdu\s+décret\b|\bdu\s+même\s+décret\b|\bdu\s+présent\s+décret\b|\bdudit\s+décret\b|"
    r"\bde\s+l['’]arrêté\b|\bdudit\s+arrêté\b|\bde\s+l['’]instruction\b|\bde\s+la\s+circulaire\b|\bde\s+la\s+recommandation\b|\bde\s+ce\s+texte\b|"
    r"\bdu\s+règlement\b|\bdu\s+même\s+règlement\b|\bdudit\s+règlement\b|"
    r"\bde\s+la\s+directive\b|\bde\s+la\s+même\s+directive\b|\bde\s+ladite\s+directive\b|\bde\s+la\s+décision\b|"
    r"\bde\s+la\s+constitution\b|\bdu\s+traité\b|\bdudit\s+traité\b|\bde\s+la\s+convention\b|\bde\s+ladite\s+convention\b|\bde\s+l['’]accord\b|"
    r"\bdu\s+statut\b|\bde\s+la\s+charte\b|\bde\s+l['’]acte\b|\bdu\s+protocole\b|"
    r"\bdu\s+même\s+code\b|\bdudit\s+code\b|\bde\s+ce\s+code\b|\bd['’]un\s+code\b|"
    r"\bdu\s+nouveau\s+code\b|\bde\s+l['’]ancien\s+code\b|"
    r"\bdu\s+code\s+(?!général\s+des\s+impôts|des\s+impositions\s+sur\s+les\s+biens\s+et\s+services)"
    r")",
    re.I,
)

HISTORICAL_RE = re.compile(
    r"(?:dans\s+sa\s+rédaction\s+(?:antérieure|en\s+vigueur|applicable|résultant|issue)|"
    r"dans\s+leur\s+rédaction\s+(?:antérieure|en\s+vigueur|applicable|résultant|issue)|"
    r"en\s+vigueur\s+(?:au|avant|jusqu['’]au)|"
    r"antérieurement\s+au|ancien\s+article|anciens\s+articles|"
    r"abrogé\s+(?:par|à\s+compter)|tel\s+qu['’]il\s+résultait|"
    r"transféré\s+sous\s+l['’]article|repris\s+sous\s+l['’]article|"
    r"codifié\s+sous\s+l['’]article|devenu\s+l['’]article)",
    re.I,
)


def normalize_art_num(raw: str) -> str:
    s = raw.strip().replace("\u00a0", " ").replace("\u202f", " ")
    s = re.sub(r"\s+", " ", s).rstrip(".,;:()[]")
    # Normalize L. 80 A -> L80 A, R* 196-1 -> R*196-1, R. 196-1 -> R196-1
    m = re.match(r"^([LRDA])\.?\s*(\*?)\s*(\d.*)$", s)
    if m:
        prefix, star, rest = m.groups()
        s = f"{prefix}{star}{rest}"
    # Normalize spaces around hyphens (e.g. "quater -0" -> "quater-0")
    s = re.sub(r"\s*-\s*", "-", s)
    # Normalize "-0A" -> "-0 A" (e.g. "199 terdecies-0A" -> "199 terdecies-0 A")
    s = re.sub(r"(-0{1,2})([A-Zİ]{1,2})\b", r"\1 \2", s)
    tokens = s.split(" ")
    norm_tokens = []
    for i, tok in enumerate(tokens):
        tl = tok.lower()
        if tl in LATIN_SET:
            norm_tokens.append(tl)
        elif i == 0:
            norm_tokens.append(tok)
        else:
            # Handle hyphenated tokens like "quater-0" or "G-0"
            sub = tok.split("-")
            sub_norm = [
                p.lower() if p.lower() in LATIN_SET else p
                for p in sub
            ]
            norm_tokens.append("-".join(sub_norm))
    return " ".join(norm_tokens)


def parse_markdown_article(filepath: Path, repo_code: str, repo_root: Path) -> dict | None:
    text = filepath.read_text(encoding="utf-8", errors="replace")
    if not text.startswith("---"):
        return None
    parts = text.split("---", 2)
    if len(parts) < 3:
        return None
    fm_raw, rest = parts[1], parts[2]
    meta = {}
    for line in fm_raw.splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()

    num_raw = meta.get("Numéro", "")
    if not num_raw:
        return None

    body = rest
    nota = ""
    m_autres = re.search(r"\n##\s+\[Autres formats\]", body)
    if m_autres:
        body = body[: m_autres.start()]
    m_nota = re.search(r"\n###\s+Nota\b", body)
    if m_nota:
        nota = body[m_nota.end() :].strip()
        body = body[: m_nota.start()]

    body_lines = body.strip().splitlines()
    if body_lines and body_lines[0].startswith("# "):
        body_no_title = "\n".join(body_lines[1:]).strip()
    else:
        body_no_title = body.strip()

    clean_body = re.sub(r"<br\s*/?>", "\n", body_no_title)
    clean_body = re.sub(r"<[^>]+>", " ", clean_body)
    clean_body = clean_body.replace("\u00a0", " ").replace("\u202f", " ")

    rel_path = str(filepath.relative_to(repo_root))
    hierarchy = rel_path.split("/")[:-1]

    # Top-level Roman numeral subdivisions present in this article
    subdivisions = sorted(
        set(
            re.findall(
                r"(?:^|\n)\s*([IVX]+(?:\s+(?:bis|ter|quater))?)\s*[\.\-–]",
                clean_body,
            )
        )
    )

    norm_num = normalize_art_num(num_raw)
    return {
        "code": repo_code,
        "num_raw": num_raw,
        "num": norm_num,
        "id": f"{repo_code}:{norm_num}",
        "legi_id": meta.get("Identifiant", ""),
        "etat": meta.get("État", "UNKNOWN"),
        "date_debut": meta.get("Date de début", ""),
        "date_fin": meta.get("Date de fin", ""),
        "type": meta.get("Type", ""),
        "rel_path": rel_path,
        "hierarchy": hierarchy,
        "subdivisions": subdivisions,
        "body": clean_body,
        "nota": nota,
        "line_count": len(clean_body.splitlines()),
        "char_count": len(clean_body),
    }


def detect_target_code(before_text: str, after_text: str, source_code: str, art_num: str) -> str | None:
    """
    Determine which of our 7 tax codes a reference points to, or None if external.
    Inspects both immediate preceding context (e.g. 'Annexe II, art. 379')
    and immediate following clause (e.g. 'du livre des procédures fiscales').
    """
    # 1. Check immediate preceding text (last 55 chars) for "Annexe IV, art." / "même article" / "ce même article"
    prev = before_text[-55:]
    if re.search(r"\b(?:du|au|le|ce)\s+même\s+$", prev, re.I):
        return None  # "du même article 131-39" / "de ce même article 1er"

    m_prev_ann = re.search(r"\bannexe\s+(IV|III|II|I)\s*,?\s*$", prev, re.I)
    if m_prev_ann:
        roman_map = {"I": "CGI_ANNEXE_1", "II": "CGI_ANNEXE_2", "III": "CGI_ANNEXE_3", "IV": "CGI_ANNEXE_4"}
        return roman_map[m_prev_ann.group(1).upper()]

    # 2. Inspect immediate following clause — stop at sentence break or semicolon.
    #    Allow short coordinated "ou/et ... de l'article Y du <external code>" to propagate external code attribution!
    snippet = after_text[:220]
    m_sent = re.search(r"[;\.\n]", snippet)
    full_clause = snippet[: m_sent.start()] if m_sent else snippet
    m_stop = re.search(r"\b(?:à\s+l['’]|de\s+l['’]|aux\s+|des\s+)?articles?\b", full_clause, re.I)
    clause = full_clause[: m_stop.start()] if m_stop else full_clause
    close = clause[:120]

    # Check if followed by "précité"
    if re.match(r"^\s*précités?\b", close, re.I):
        return None

    # Guard against EU Regulation / Directive / Recommendation Annexes (not CGI Annexes!)
    if re.search(r"\bde\s+l['’]annexe\s+(?:IV|III|II|I|\d+)\s+(?:du|au|de\s+la)\s+(?:règlement|directive|décision|recommandation|convention)\b", close, re.I):
        return None

    # Handle "de la même annexe" by looking back in before_text for the referenced annex
    if re.search(r"\bde\s+la\s+même\s+annexe\b", close, re.I):
        m_back_ann = re.findall(r"\bannexe\s+(IV|III|II|I|4|3|2|1)\b", before_text, re.I)
        if m_back_ann:
            amap = {"I": "CGI_ANNEXE_1", "1": "CGI_ANNEXE_1", "II": "CGI_ANNEXE_2", "2": "CGI_ANNEXE_2", "III": "CGI_ANNEXE_3", "3": "CGI_ANNEXE_3", "IV": "CGI_ANNEXE_4", "4": "CGI_ANNEXE_4"}
            return amap[m_back_ann[-1].upper()]

    # Compare EARLIEST code attribution in `close` (internal vs external)
    candidates = []
    for pat, code_val in [
        (r"\bdu\s+livre\s+des\s+procédures\s+fiscales\b", "LPF"),
        (r"\bdu\s+code\s+des\s+impositions\s+sur\s+les\s+biens\s+et\s+services\b", "CIBS"),
        (r"\bde\s+l['’]annexe\s+(?:IV|4)\b", "CGI_ANNEXE_4"),
        (r"\bde\s+l['’]annexe\s+(?:III|3)\b", "CGI_ANNEXE_3"),
        (r"\bde\s+l['’]annexe\s+(?:II|2)\b", "CGI_ANNEXE_2"),
        (r"\bde\s+l['’]annexe\s+(?:I|1)\b", "CGI_ANNEXE_1"),
        (r"\bdu\s+code\s+général\s+des\s+impôts\b", "CGI"),
        (r"\bdu\s+présent\s+code\b", source_code),
        (r"\bde\s+la\s+présente\s+annexe\b", source_code),
    ]:
        mm = re.search(pat, close, re.I)
        if mm:
            candidates.append((mm.start(), code_val))

    m_ext = EXTERNAL_CODE_RE.search(close)
    if m_ext:
        candidates.append((m_ext.start(), None))

    if candidates:
        candidates.sort(key=lambda x: x[0])
        return candidates[0][1]

    # If `close` had no explicit code name, check if `full_clause` continues via "ou/et ... de l'article X du <EXTERNAL CODE>"
    # (e.g. "du 3 de l'article 77 ou des 3 et 4 de l'article 79 du code des douanes de l'Union")
    if m_stop and re.match(r"^\s*(?:ou|et)\s+", close, re.I):
        if EXTERNAL_CODE_RE.search(full_clause) and not re.search(
            r"\b(?:du\s+présent\s+code|du\s+code\s+général\s+des\s+impôts|du\s+livre\s+des\s+procédures\s+fiscales|du\s+code\s+des\s+impositions)\b",
            full_clause,
            re.I,
        ):
            return None

    # Also check if an external code name appears right after a long comma-separated list of articles in `full_clause`
    if EXTERNAL_CODE_RE.search(full_clause[:180]) and not re.search(
        r"\b(?:du\s+présent\s+code|du\s+code\s+général\s+des\s+impôts|du\s+livre\s+des\s+procédures\s+fiscales|du\s+code\s+des\s+impositions)\b",
        full_clause[:180],
        re.I,
    ):
        # Only suppress if there is no intervening verb phrase separating two distinct references
        ext_pos = EXTERNAL_CODE_RE.search(full_clause[:180]).start()
        if ext_pos < 90:
            return None

    # Check if preceded in the same sentence by an explicit external code attribution
    if re.search(r"\b(?:loi\s+n°|code\s+pénal|code\s+civil|code\s+de\s+commerce|code\s+monétaire|code\s+de\s+l['’]urbanisme|code\s+de\s+l['’]énergie|règlement\s+\(UE\)|directive\s+\()", before_text[-90:], re.I):
        return None

    # Handle L./R./D./A. prefixed article numbers
    if re.match(r"^[LRDA]\*?\d", art_num):
        if source_code in ("LPF", "CIBS"):
            return source_code
        return "PREFIX_RESOLVE"

    # In CGI Annexes I-IV, bare numeric refs usually point to CGI or own annexe
    if source_code.startswith("CGI_ANNEXE_"):
        return "ANNEXE_OR_CGI"

    # In LPF/CIBS, bare numeric refs without explicit code name can be external laws; skip unless explicit
    if source_code in ("LPF", "CIBS"):
        return None

    return "CGI"


def resolve_lpf_star_alias(norm: str, lpf_set: set[str]) -> str:
    """In LPF, R. 196-1 is sometimes stored as R*196-1 (décret en Conseil d'État)."""
    if norm in lpf_set:
        return norm
    if norm.startswith("R") and not norm.startswith("R*"):
        starred = "R*" + norm[1:]
        if starred in lpf_set:
            return starred
    if norm.startswith("R*"):
        unstarred = "R" + norm[2:]
        if unstarred in lpf_set:
            return unstarred
    return norm


def extract_references(article: dict, all_articles_by_code: dict[str, set[str]]) -> list[dict]:
    body = article["body"]
    source_code = article["code"]
    refs = []
    seen = set()

    art_kw_re = re.compile(
        r"\b(?P<subdiv>(?:[IVX]+|\d+°?|[a-z]\))\s+de\s+l['’])?"
        r"(?P<kw>articles?|art\.)\s+",
        re.I,
    )

    for m in art_kw_re.finditer(body):
        start_pos = m.start()
        tail_raw = body[m.end() : m.end() + 220]
        m_nl = re.search(r"[\n;]", tail_raw)
        tail = tail_raw[: m_nl.start()] if m_nl else tail_raw
        before = body[max(0, start_pos - 120) : start_pos]

        # Skip editorial "(Transféré sous l'article ...)" footnotes
        if re.search(r"\(\s*(?:transféré|repris|codifié)\s+sous\s+l['’]$", before, re.I):
            continue

        pos = 0
        extracted_nums = []
        is_range = False

        while pos < len(tail):
            nm = ART_NUM_RE.match(tail, pos)
            if not nm:
                break
            raw_num = nm.group("num").strip()
            after_nm = tail[nm.end() :]
            # Guard against comma-separated euro amounts / percentages / French decimals (e.g. "1,011", "2 928 €")
            if extracted_nums and re.match(r"^(?:,\d|\s*(?:\d{3}\b|€|%|euros?\b|francs?\b|ans?\b|mois\b|jours?\b|mètres?\b|°))", after_nm, re.I):
                break
            parts_tok = raw_num.split()
            while len(parts_tok) > 1 and parts_tok[-1].upper() in NON_SUFFIX_TOKENS:
                parts_tok.pop()
            raw_num = " ".join(parts_tok)
            norm = normalize_art_num(raw_num)
            extracted_nums.append((norm, raw_num))
            pos = nm.end()

            conn = re.match(r"^\s*(?:,|et|ou|à)\s+", tail[pos:], re.I)
            if conn:
                after_conn = tail[pos + conn.end() :]
                # Do NOT merge across a second explicit "article(s)" keyword or a subdivision like "et 2 de l'article 115"
                if re.match(r"^(?:à\s+l['’]|de\s+l['’]|aux\s+|des\s+)?(?:articles?|art\.)\b", after_conn, re.I):
                    break
                if re.match(r"^\d+°?(?:\s+(?:bis|ter|quater))?\s+de\s+l['’]article\b", after_conn, re.I):
                    break
                if "à" in conn.group(0).lower():
                    is_range = True
                pos += conn.end()
                continue
            break

        if not extracted_nums:
            continue

        after_list = tail[pos:]
        sentence_window = before[-90:] + tail[: pos + 130]
        is_historical = bool(HISTORICAL_RE.search(sentence_window))

        for norm, raw_num in extracted_nums:
            target_code = detect_target_code(before, after_list, source_code, norm)
            if target_code is None:
                continue

            if target_code == "PREFIX_RESOLVE":
                norm_lpf = resolve_lpf_star_alias(norm, all_articles_by_code["LPF"])
                in_lpf = norm_lpf in all_articles_by_code["LPF"]
                in_cibs = norm in all_articles_by_code["CIBS"]
                if in_lpf and not in_cibs:
                    target_code, norm = "LPF", norm_lpf
                elif in_cibs and not in_lpf:
                    target_code = "CIBS"
                elif in_lpf and in_cibs:
                    target_code, norm = "LPF", norm_lpf
                else:
                    continue

            if target_code == "ANNEXE_OR_CGI":
                if norm in all_articles_by_code["CGI"]:
                    target_code = "CGI"
                elif norm in all_articles_by_code[source_code]:
                    target_code = source_code
                else:
                    target_code = "CGI"

            if target_code == "LPF":
                norm = resolve_lpf_star_alias(norm, all_articles_by_code["LPF"])

            # Handle 1er <-> 1
            if norm == "1er" and "1" in all_articles_by_code[target_code] and "1er" not in all_articles_by_code[target_code]:
                norm = "1"
            elif norm == "1" and "1er" in all_articles_by_code[target_code] and "1" not in all_articles_by_code[target_code]:
                norm = "1er"

            # Strip trailing Roman numeral subdivision (e.g. "647 III", "38 II") if base exists and compound does not
            m_rom = re.match(r"^(.+?)\s+(I|II|III|IV|V|VI|VII|VIII)$", norm)
            if m_rom and norm not in all_articles_by_code[target_code] and m_rom.group(1) in all_articles_by_code[target_code]:
                norm = m_rom.group(1)

            # Sanity filter for CGI article numbers (CGI runs 001 to 1965, never starts with L/R/D/A)
            if target_code == "CGI":
                if re.match(r"^[LRDA]\*?\d", norm):
                    continue
                m_lead = re.match(r"^(\d+)", norm)
                if m_lead and (int(m_lead.group(1)) == 0 or int(m_lead.group(1)) > 2000):
                    continue
                if re.match(r"^\d+-\d+$", norm) and norm not in all_articles_by_code["CGI"]:
                    if not re.match(r"^\d+-0", norm):
                        continue

            has_unicode_anomaly = any(ord(ch) > 127 for ch in norm)
            is_editorial_footnote = bool(re.search(r"\(\d+\)\s*(?:voir\s+)?annexe\b", before[-40:], re.I))
            line_idx = body[:start_pos].count("\n") + 1
            context = body[max(0, start_pos - 40) : min(len(body), start_pos + 130)].replace("\n", " ").strip()

            key = (article["id"], f"{target_code}:{norm}")
            if key in seen:
                continue
            seen.add(key)

            refs.append({
                "source_id": article["id"],
                "source_code": source_code,
                "source_num": article["num"],
                "target_id": f"{target_code}:{norm}",
                "target_code": target_code,
                "target_num": norm,
                "raw_match": raw_num,
                "is_historical": is_historical,
                "is_editorial_footnote": is_editorial_footnote,
                "is_range_endpoint": is_range,
                "has_unicode_anomaly": has_unicode_anomaly,
                "subdiv_hint": (m.group("subdiv") or "").strip(),
                "line_in_body": line_idx,
                "context": context,
            })

    return refs


def main():
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    articles = []
    all_by_code: dict[str, set[str]] = defaultdict(set)

    for code, repo_name in REPOS.items():
        repo_root = DATA_DIR / repo_name
        md_files = sorted(glob.glob(str(repo_root / "**" / "article_*.md"), recursive=True))
        for mf in md_files:
            art = parse_markdown_article(Path(mf), code, repo_root)
            if art:
                articles.append(art)
                all_by_code[code].add(art["num"])

    art_map = {}
    for art in articles:
        if art["id"] not in art_map or art["etat"] == "VIGUEUR":
            art_map[art["id"]] = art
    articles = list(art_map.values())

    # Self-test: verify ART_NUM_RE fully matches all 7,439 real article numbers!
    unmatched_nums = []
    for a in articles:
        m = ART_NUM_RE.fullmatch(a["num"])
        if not m:
            unmatched_nums.append((a["code"], a["num"]))
    print(f"Parsed {len(articles)} unique articles across {len(REPOS)} codes.")
    print(f"Grammar self-test: {len(articles) - len(unmatched_nums)}/{len(articles)} real article nums matched ({len(unmatched_nums)} edge shapes: {unmatched_nums[:8]})")

    all_refs = []
    for art in articles:
        all_refs.extend(extract_references(art, all_by_code))

    resolved = []
    unresolved_active = []
    unresolved_historical = []
    self_refs = []
    target_abroge = []
    temporal_cliffs_concrete = []   # target date_fin is a real date < 2200 (e.g. 2027-01-01)
    temporal_cliffs_sentinel = []   # target date_fin == 2222-02-22 (pending conditional repeal)
    unicode_anomalies = []

    for ref in all_refs:
        src = art_map[ref["source_id"]]
        tgt = art_map.get(ref["target_id"])
        if ref["has_unicode_anomaly"]:
            unicode_anomalies.append(ref)
        if ref["source_id"] == ref["target_id"]:
            self_refs.append(ref)
        if tgt is None:
            if ref["is_historical"]:
                unresolved_historical.append(ref)
            else:
                unresolved_active.append(ref)
        else:
            resolved.append(ref)
            if src["etat"] == "VIGUEUR" and tgt["etat"] == "ABROGE":
                target_abroge.append({**ref, "target_etat": tgt["etat"], "target_date_fin": tgt["date_fin"]})
            elif (
                src["etat"] == "VIGUEUR"
                and src["date_fin"] == "2999-01-01"
                and tgt["etat"] == "ABROGE_DIFF"
                and not ref["is_historical"]
            ):
                entry = {
                    **ref,
                    "source_date_fin": src["date_fin"],
                    "target_etat": tgt["etat"],
                    "target_date_fin": tgt["date_fin"],
                }
                if tgt["date_fin"] and tgt["date_fin"] < "2200-01-01":
                    temporal_cliffs_concrete.append(entry)
                else:
                    temporal_cliffs_sentinel.append(entry)

    # Also detect mutual 2-cycles & SCCs (circular references) in the resolved reference graph!
    adj = defaultdict(set)
    for r in resolved:
        if r["source_id"] != r["target_id"]:
            adj[r["source_id"]].add(r["target_id"])

    # Tarjan's SCC algorithm
    index_counter = [0]
    stack = []
    lowlink = {}
    index = {}
    on_stack = set()
    sccs = []

    def strongconnect(v):
        # Iterative Tarjan to avoid recursion limit
        call_stack = [(v, iter(adj[v]))]
        index[v] = lowlink[v] = index_counter[0]
        index_counter[0] += 1
        stack.append(v)
        on_stack.add(v)
        while call_stack:
            node, neighbors = call_stack[-1]
            try:
                w = next(neighbors)
                if w not in index:
                    index[w] = lowlink[w] = index_counter[0]
                    index_counter[0] += 1
                    stack.append(w)
                    on_stack.add(w)
                    call_stack.append((w, iter(adj[w])))
                elif w in on_stack:
                    lowlink[node] = min(lowlink[node], index[w])
            except StopIteration:
                call_stack.pop()
                if call_stack:
                    parent = call_stack[-1][0]
                    lowlink[parent] = min(lowlink[parent], lowlink[node])
                if lowlink[node] == index[node]:
                    comp = []
                    while True:
                        w = stack.pop()
                        on_stack.remove(w)
                        comp.append(w)
                        if w == node:
                            break
                    if len(comp) > 1:
                        sccs.append(sorted(comp))

    for node in list(adj.keys()):
        if node not in index:
            strongconnect(node)
    sccs.sort(key=len, reverse=True)

    # Also find stale/zombie ABROGE articles still present in HEAD!
    zombie_abroge = [
        {"id": a["id"], "etat": a["etat"], "date_debut": a["date_debut"], "date_fin": a["date_fin"], "rel_path": a["rel_path"]}
        for a in articles
        if a["etat"] in ("ABROGE", "MODIFIE")
    ]

    stats = {
        "total_articles": len(articles),
        "by_code": dict(Counter(a["code"] for a in articles)),
        "by_etat": dict(Counter(a["etat"] for a in articles)),
        "total_refs": len(all_refs),
        "resolved_refs": len(resolved),
        "unresolved_active": len(unresolved_active),
        "unresolved_historical": len(unresolved_historical),
        "unicode_anomalies": len(unicode_anomalies),
        "self_refs": len(self_refs),
        "target_abroge": len(target_abroge),
        "temporal_cliffs_concrete": len(temporal_cliffs_concrete),
        "temporal_cliffs_sentinel": len(temporal_cliffs_sentinel),
        "zombie_abroge_in_head": len(zombie_abroge),
        "scc_cycle_count": len(sccs),
        "largest_scc_size": len(sccs[0]) if sccs else 0,
    }

    print("\n=== CORPUS & REFERENCE GRAPH SUMMARY ===")
    for k, v in stats.items():
        print(f"  {k:28s}: {v}")

    corpus_meta = {a["id"]: {k: v for k, v in a.items() if k != "body"} for a in articles}
    (BUILD_DIR / "corpus_meta.json").write_text(json.dumps(corpus_meta, ensure_ascii=False, indent=2), encoding="utf-8")
    (BUILD_DIR / "refs_summary.json").write_text(
        json.dumps(
            {
                "stats": stats,
                "resolved": resolved,
                "unresolved_active": unresolved_active,
                "unresolved_historical": unresolved_historical,
                "unicode_anomalies": unicode_anomalies,
                "self_refs": self_refs,
                "target_abroge": target_abroge,
                "temporal_cliffs_concrete": temporal_cliffs_concrete,
                "temporal_cliffs_sentinel": temporal_cliffs_sentinel,
                "zombie_abroge": zombie_abroge,
                "sccs": sccs,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print("\nSample unresolved active refs (first 30):")
    for r in unresolved_active[:30]:
        print(f"  {r['source_id']:18s} -> {r['target_id']:20s} | {r['context'][:90]}")


if __name__ == "__main__":
    main()
