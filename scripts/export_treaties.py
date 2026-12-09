#!/usr/bin/env python3
"""
Parses lean/ImpotsLean/World/BilateralTreaties.lean and exports structured
France bilateral tax treaty metadata with Lean 4 GitHub line anchors and
official impots.gouv.fr links into:
  - site/src/data/bilateral_treaties.json
  - site/public/api/treaties.json
"""
import json
import re
from pathlib import Path

ROOT = Path("/home/pc1/dev/impots-lean")
LEAN_FILE = ROOT / "lean/ImpotsLean/World/BilateralTreaties.lean"
OUT_SITE = ROOT / "site/src/data/bilateral_treaties.json"
OUT_API = ROOT / "site/public/api/treaties.json"
REPO_BLOB = "https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean/World/BilateralTreaties.lean"

TREATY_NOTES = {
    "CHE": dict(
        iso2="CH", nameFr="Suisse", nameDe="Schweiz", nameEs="Suiza",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 20) · Pensions publiques dans l’État payeur",
        pensionEn="Private pensions taxed in residence state (Art. 20) · Government pensions in paying state",
        teleworkFr="Accord 2023 : jusqu’à 40 % de télétravail (~100 j/an) sans remise en cause du régime frontalier",
        teleworkEn="2023 accord: up to 40% remote work (~100 days/yr) without breaking commuter status",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "DEU": dict(
        iso2="DE", nameFr="Allemagne", nameDe="Deutschland", nameEs="Alemania",
        pensionFr="Pensions légales (retraite obligatoire) imposables dans l’État source (avenant 2015)",
        pensionEn="Statutory social-security pensions taxed in source state (2015 protocol)",
        teleworkFr="Zone frontalière (Art. 13(5)) : imposition dans l’État de résidence, tolérance ~20–45 jours hors zone",
        teleworkEn="Border zone rule (Art. 13(5)): taxed in residence state with cross-border day tolerance",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "GBR": dict(
        iso2="GB", nameFr="Royaume-Uni", nameDe="Vereinigtes Königreich", nameEs="Reino Unido",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 18) · Pensions publiques dans l’État payeur",
        pensionEn="Private pensions taxed in residence state (Art. 18) · Government pensions in paying state",
        teleworkFr="Règle standard OCDE 183 jours · Pas de régime frontalier spécial",
        teleworkEn="Standard 183-day OECD rule · No special cross-border commuter regime",
        officialUrl="https://www.gov.uk/government/publications/france-tax-treaties",
    ),
    "USA": dict(
        iso2="US", nameFr="États-Unis", nameDe="Vereinigte Staaten", nameEs="Estados Unidos",
        pensionFr="Pensions & Social Security imposables exclusivement dans l’État source (Art. 18 — exception majeure !)",
        pensionEn="Pensions & Social Security taxed exclusively in source state (Art. 18 — major carve-out!)",
        teleworkFr="Règle 183 jours · Clause de citoyenneté US (Saving Clause Art. 29) pour les US Persons",
        teleworkEn="183-day rule · US Saving Clause (Art. 29) applies to US citizens",
        officialUrl="https://www.irs.gov/businesses/international-businesses/france-tax-treaty-documents",
    ),
    "ESP": dict(
        iso2="ES", nameFr="Espagne", nameDe="Spanien", nameEs="España",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 18) · Pensions publiques dans l’État source",
        pensionEn="Private pensions taxed in residence state (Art. 18) · Public pensions in source state",
        teleworkFr="Règle standard OCDE 183 jours · Imposition en Espagne des revenus immobiliers espagnols",
        teleworkEn="Standard 183-day OECD rule · Spanish real estate taxed in Spain",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "ITA": dict(
        iso2="IT", nameFr="Italie", nameDe="Italien", nameEs="Italia",
        pensionFr="Pensions privées : résidence · Retraites sécurité sociale obligatoire : imposition partagée + crédit",
        pensionEn="Private pensions: residence · Statutory social security pensions: shared with credit",
        teleworkFr="Accord frontalier zone 20 km · Règle 183 jours ailleurs",
        teleworkEn="20 km border zone rule · Standard 183-day rule elsewhere",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "BEL": dict(
        iso2="BE", nameFr="Belgique", nameDe="Belgien", nameEs="Bélgica",
        pensionFr="Nouvelle convention 2021 : pensions privées dans l’État de résidence · Pensions publiques à la source",
        pensionEn="New 2021 treaty: private pensions in residence state · Public pensions in source state",
        teleworkFr="Tolérance télétravail portée à 34 jours/an pour les travailleurs transfrontaliers",
        teleworkEn="Remote-work tolerance raised to 34 days/year for cross-border workers",
        officialUrl="https://finances.belgium.be/fr/international/conventions-preventives-de-double-imposition",
    ),
    "LUX": dict(
        iso2="LU", nameFr="Luxembourg", nameDe="Luxemburg", nameEs="Luxemburgo",
        pensionFr="Pensions sécurité sociale (CNAP) imposables au Luxembourg · Pensions privées en résidence",
        pensionEn="Statutory CNAP social-security pensions taxed in Luxembourg · Private pensions in residence",
        teleworkFr="Plafond strict de 34 jours de télétravail/an depuis la France (avenant 2022)",
        teleworkEn="Strict 34-day/year remote-work ceiling from France (2022 protocol)",
        officialUrl="https://impotsdirects.public.lu/fr/conventions/conv_vig.html",
    ),
    "NLD": dict(
        iso2="NL", nameFr="Pays-Bas", nameDe="Niederlande", nameEs="Países Bajos",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 18) · AOW/publiques à la source",
        pensionEn="Private pensions taxed in residence state (Art. 18) · Public pensions at source",
        teleworkFr="Règle standard OCDE 183 jours",
        teleworkEn="Standard 183-day OECD rule",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "PRT": dict(
        iso2="PT", nameFr="Portugal", nameDe="Portugal", nameEs="Portugal",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 19) · Fin de l’exonération RNH 0 % (10 % puis barème)",
        pensionEn="Private pensions taxed in residence state (Art. 19) · Legacy 0% NHR ended",
        teleworkFr="Règle standard OCDE 183 jours · Régime IFICI (ex-RNH) pour profils R&D/tech",
        teleworkEn="Standard 183-day OECD rule · IFICI skilled regime for R&D/tech",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "SGP": dict(
        iso2="SG", nameFr="Singapour", nameDe="Singapur", nameEs="Singapur",
        pensionFr="Pensions privées imposables dans l’État de résidence (Art. 17) · Pensions publiques dans l’État payeur",
        pensionEn="Private pensions taxed in residence state (Art. 17) · Government pensions in paying state",
        teleworkFr="Règle 183 jours · Remittance clause sur revenus non rapatriés à Singapour",
        teleworkEn="183-day rule · Remittance clause applies to unremitted foreign income",
        officialUrl="https://www.iras.gov.sg/taxes/international-tax/list-of-dtas-limited-dtas-and-eoi-arrangements",
    ),
    "ARE": dict(
        iso2="AE", nameFr="Émirats arabes unis", nameDe="Vereinigte Arabische Emirate", nameEs="Emiratos Árabes Unidos",
        pensionFr="Pensions privées imposables exclusivement dans l’État de résidence (Art. 15) · 0 % IR aux Émirats",
        pensionEn="Private pensions taxed exclusively in residence state (Art. 15) · 0% PIT in UAE",
        teleworkFr="0 % retenue à la source sur dividendes, intérêts et redevances · Résidence fiscale stricte (certificat FTA)",
        teleworkEn="0% withholding on dividends, interest, royalties · Strict FTA tax residency certificate required",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "MCO": dict(
        iso2="MC", nameFr="Monaco", nameDe="Monaco", nameEs="Mónaco",
        pensionFr="Convention 1963 Art. 7 : les nationaux français à Monaco restent soumis à l’IR français !",
        pensionEn="1963 Convention Art. 7: French nationals in Monaco remain subject to French income tax!",
        teleworkFr="Frontaliers vivant en France : cotisations CSM monégasques + IR français (CGI Art. 197)",
        teleworkEn="Commuters living in France: Monaco CSM social security + French CGI Art. 197 income tax",
        officialUrl="https://legimonaco.mc/",
    ),
    "MAR": dict(
        iso2="MA", nameFr="Maroc", nameDe="Marokko", nameEs="Marruecos",
        pensionFr="Pensions privées imposables dans l’État de résidence (abattement marocain jusqu’à 70 % + 80 % transfert dirhams)",
        pensionEn="Private pensions taxed in residence state (Morocco up to 70% allowance + 80% MAD remittance relief)",
        teleworkFr="Crédit d’impôt forfaitaire sur certains dividendes/intérêts (Art. 25)",
        teleworkEn="Tax-sparing credit applies to qualifying dividends/interest (Art. 25)",
        officialUrl="https://www.impots.gouv.fr/les-conventions-internationales",
    ),
    "CAN": dict(
        iso2="CA", nameFr="Canada", nameDe="Kanada", nameEs="Canadá",
        pensionFr="Pensions imposables dans l’État source (sécurité sociale) ou résidence avec plafonnement (Art. 18)",
        pensionEn="Pensions taxed in source or residence state with treaty caps (Art. 18)",
        teleworkFr="Entente spécifique France–Québec sur la sécurité sociale (totalisation des trimestres retraite)",
        teleworkEn="Dedicated France–Quebec social security totalization agreement",
        officialUrl="https://www.canada.ca/en/department-finance/programs/tax-policy/tax-treaties/country/france-convention-consolidated-1975-1987-1995-2010.html",
    ),
}

lines = LEAN_FILE.read_text(encoding="utf-8").splitlines()
def_re = re.compile(r"^def\s+(fr[A-Za-z0-9_]+)\s*:\s*BilateralTreaty\s*:=")
iso_re = re.compile(r'partnerIso3\s*:=\s*"([A-Z]{3})"')
name_re = re.compile(r'partnerNameEn\s*:=\s*"([^"]+)"')
yr_re = re.compile(r'treatyYear\s*:=\s*(\d+)')
eu_re = re.compile(r'euMember\s*:=\s*(true|false)')
divp_re = re.compile(r'divPortfolioBps\s*:=\s*(\d+)')
divq_re = re.compile(r'divQualifyingBps\s*:=\s*(\d+)')
int_re = re.compile(r'interestBps\s*:=\s*(\d+)')
roy_re = re.compile(r'royaltyBps\s*:=\s*(\d+)')
rel_re = re.compile(r'relief\s*:=\s*\.([A-Za-z0-9_]+)')
tw_re = re.compile(r'teleworkCapDays\s*:=\s*(\d+)')

treaties = []
for i, line in enumerate(lines):
    m = def_re.match(line)
    if not m:
        continue
    block = "\n".join(lines[i : i + 5])
    iso = iso_re.search(block).group(1)
    meta = TREATY_NOTES[iso]
    treaties.append({
        "partnerIso3": iso,
        "partnerIso2": meta["iso2"],
        "partnerNameEn": name_re.search(block).group(1),
        "partnerNameFr": meta["nameFr"],
        "partnerNameDe": meta["nameDe"],
        "partnerNameEs": meta["nameEs"],
        "treatyYear": int(yr_re.search(block).group(1)),
        "euMember": eu_re.search(block).group(1) == "true",
        "divPortfolioPct": int(divp_re.search(block).group(1)) / 100.0,
        "divQualifyingPct": int(divq_re.search(block).group(1)) / 100.0,
        "interestPct": int(int_re.search(block).group(1)) / 100.0,
        "royaltyPct": int(roy_re.search(block).group(1)) / 100.0,
        "relief": rel_re.search(block).group(1),
        "teleworkCapDays": int(tw_re.search(block).group(1)),
        "pensionFr": meta["pensionFr"],
        "pensionEn": meta["pensionEn"],
        "teleworkFr": meta["teleworkFr"],
        "teleworkEn": meta["teleworkEn"],
        "officialUrl": meta["officialUrl"],
        "leanDef": m.group(1),
        "leanLine": i + 1,
        "leanUrl": f"{REPO_BLOB}#L{i + 1}",
    })

payload = {
    "apiVersion": "1.0",
    "baseCountry": "FRA",
    "treatyCount": len(treaties),
    "leanSource": REPO_BLOB,
    "theorems": [
        {"name": "france_treaties_all_15_portfolio_div_le_15pct", "url": f"{REPO_BLOB}#L124"},
        {"name": "eu_parent_subsidiary_zero_wht_all_7", "url": f"{REPO_BLOB}#L130"},
        {"name": "oecd_dividend_wht_credit_exact_neutrality", "url": f"{REPO_BLOB}#L149"},
    ],
    "treaties": treaties,
}

OUT_SITE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
OUT_API.parent.mkdir(parents=True, exist_ok=True)
OUT_API.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Wrote {OUT_SITE} & {OUT_API}: {len(treaties)} France bilateral treaties")
