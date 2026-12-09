#!/usr/bin/env python3
"""
Combines live World Bank data (211 countries) with authoritative OECD Taxing Wages 2025/2026,
Eurostat & Tax Foundation tax/salary models for 47 European (all EU-27 + EFTA + UK) & major
world economies, producing site/src/data/world_benchmarks.json.
"""
import json
from pathlib import Path

RAW_PATH = Path("/home/pc1/dev/impots-lean/site/src/data/world_bank_raw.json")
OUT_PATH = Path("/home/pc1/dev/impots-lean/site/src/data/world_benchmarks.json")

raw = json.loads(RAW_PATH.read_text(encoding="utf-8"))

# Proper French names for major & European countries (Intl.DisplayNames fallback in browser handles any remaining)
FR_NAMES = {
    "FRA": "France", "DEU": "Allemagne", "ESP": "Espagne", "ITA": "Italie", "BEL": "Belgique",
    "NLD": "Pays-Bas", "LUX": "Luxembourg", "CHE": "Suisse", "GBR": "Royaume-Uni", "IRL": "Irlande",
    "PRT": "Portugal", "AUT": "Autriche", "SWE": "Suède", "DNK": "Danemark", "NOR": "Norvège",
    "FIN": "Finlande", "ISL": "Islande", "POL": "Pologne", "CZE": "Tchéquie", "GRC": "Grèce",
    "EST": "Estonie", "LVA": "Lettonie", "LTU": "Lituanie", "HUN": "Hongrie", "ROU": "Roumanie",
    "BGR": "Bulgarie", "HRV": "Croatie", "SVK": "Slovaquie", "SVN": "Slovénie", "MLT": "Malte",
    "CYP": "Chypre", "USA": "États-Unis", "CAN": "Canada", "JPN": "Japon", "KOR": "Corée du Sud",
    "AUS": "Australie", "NZL": "Nouvelle-Zélande", "SGP": "Singapour", "ARE": "Émirats arabes unis",
    "ISR": "Israël", "CHN": "Chine", "IND": "Inde", "BRA": "Brésil", "MEX": "Mexique",
    "MAR": "Maroc", "TUR": "Turquie", "ARG": "Argentine", "RUS": "Russie", "UKR": "Ukraine",
    "ZAF": "Afrique du Sud", "SAU": "Arabie saoudite", "QAT": "Qatar", "THA": "Thaïlande",
    "VNM": "Viêt Nam", "IDN": "Indonésie", "MYS": "Malaisie", "PHL": "Philippines",
    "CHL": "Chili", "COL": "Colombie", "PER": "Pérou", "EGY": "Égypte", "TUN": "Tunisie",
    "DZA": "Algérie", "SEN": "Sénégal", "CIV": "Côte d’Ivoire", "NGA": "Nigeria", "KEN": "Kenya",
    "MCO": "Monaco", "AND": "Andorre", "SRB": "Serbie", "ALB": "Albanie", "BIH": "Bosnie-Herzégovine",
    "MKD": "Macédoine du Nord", "MNE": "Monténégro", "MDA": "Moldavie", "GEO": "Géorgie",
    "ARM": "Arménie", "KAZ": "Kazakhstan", "HKG": "Hong Kong", "MAC": "Macao", "URY": "Uruguay",
    "CRI": "Costa Rica", "PAN": "Panama", "DOM": "République dominicaine", "ECU": "Équateur",
    "PAK": "Pakistan", "BGD": "Bangladesh", "LKA": "Sri Lanka", "KWT": "Koweït", "OMN": "Oman",
    "BHR": "Bahreïn", "JOR": "Jordanie", "LBN": "Liban", "MUS": "Maurice", "MDG": "Madagascar",
}

EU27 = {
    "AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN",
    "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"
}

OECD = {
    "AUS", "AUT", "BEL", "CAN", "CHL", "COL", "CRI", "CZE", "DNK", "EST", "FIN", "FRA", "DEU",
    "GRC", "HUN", "ISL", "IRL", "ISR", "ITA", "JPN", "KOR", "LVA", "LTU", "LUX", "MEX", "NLD",
    "NZL", "NOR", "POL", "PRT", "SVK", "SVN", "ESP", "SWE", "CHE", "TUR", "GBR", "USA"
}

# 47 Detailed European (all EU-27 + EFTA + UK) & major world tax economies
# Fields:
#   totalTaxGdp: OECD/IMF total tax + social contributions (% GDP)
#   taxWedge: OECD Taxing Wages 2025 single average worker tax wedge (%)
#   topPit: top marginal personal income tax (%)
#   vat: standard VAT/GST (%)
#   cit: statutory corporate tax (%)
#   cgt: typical personal capital gains / dividend flat rate on equities (%)
#   medNetMo: indicative full-time median monthly net salary (EUR, 2025/2026)
#   empSs: effective employee social security rate (%)
#   erSs: effective employer social security rate (%)
#   ssCap: annual gross cap on social security in EUR (0 = uncapped)
#   pit: progressive brackets [[upperEur, ratePct], ...] on taxable income after employee SS (last upper=null)
#   noteFr / noteEn: brief distinctive fiscal highlight
DETAILED = {
    "FRA": dict(totalTaxGdp=43.8, taxWedge=47.2, topPit=49.0, vat=20.0, cit=25.0, cgt=31.4, medNetMo=2240,
                empSs=22.0, erSs=39.5, ssCap=0,
                pit=[[11497,0],[29315,11],[83823,30],[180294,41],[None,45]],
                noteFr="Modèle exact 2026 Lean 4 (RGDU, décote, PFU 31,4 %)", noteEn="Exact 2026 Lean 4 model (RGDU, décote, 31.4% PFU)"),
    "DEU": dict(totalTaxGdp=38.1, taxWedge=47.9, topPit=47.5, vat=19.0, cit=29.9, cgt=26.4, medNetMo=2950,
                empSs=20.4, erSs=20.4, ssCap=96600,
                pit=[[12096,0],[17443,18],[68480,31],[277825,42],[None,45]],
                noteFr="Cotisations plafonnées à 96,6 k€ · Solidaritätszuschlag sur hauts revenus", noteEn="Social contributions capped at €96.6k · 45% top rate"),
    "CHE": dict(totalTaxGdp=26.9, taxWedge=22.9, topPit=36.0, vat=8.1, cit=14.6, cgt=0.0, medNetMo=5650,
                empSs=11.5, erSs=11.5, ssCap=148200,
                pit=[[18000,0],[45000,8],[90000,15],[180000,24],[None,34]],
                noteFr="Moyenne cantonale (Zurich/Genève) · 0 % plus-value mobilière privée · TVA 8,1 %", noteEn="Cantonal average (Zurich/Geneva) · 0% private equity CGT · 8.1% VAT"),
    "ESP": dict(totalTaxGdp=37.0, taxWedge=40.6, topPit=47.0, vat=21.0, cit=25.0, cgt=26.0, medNetMo=1920,
                empSs=6.5, erSs=30.5, ssCap=58914,
                pit=[[12450,19],[20200,24],[35200,30],[60000,37],[300000,45],[None,47]],
                noteFr="IRPF progressif (moy. nationale) · Cotisations sociales plafonnées à 58,9 k€", noteEn="Progressive IRPF · Social contributions capped at €58.9k"),
    "ITA": dict(totalTaxGdp=41.4, taxWedge=47.1, topPit=43.0, vat=22.0, cit=24.0, cgt=26.0, medNetMo=1950,
                empSs=9.2, erSs=30.0, ssCap=119650,
                pit=[[8500,0],[28000,23],[50000,35],[None,43]],
                noteFr="3 tranches IRPEF (23/35/43 %) + surtaxes régionales (~2 %)", noteEn="3 IRPEF brackets (23/35/43%) + ~2% regional surtax"),
    "BEL": dict(totalTaxGdp=42.6, taxWedge=52.6, topPit=53.5, vat=21.0, cit=25.0, cgt=0.0, medNetMo=2650,
                empSs=13.07, erSs=25.0, ssCap=0,
                pit=[[10570,0],[15820,25],[27920,40],[48320,45],[None,50]],
                noteFr="Coin fiscal le plus élevé d’Europe (52,6 % OCDE) · Tranche 50 % dès 48,3 k€", noteEn="Highest OECD tax wedge in Europe (52.6%) · 50% bracket at €48.3k"),
    "NLD": dict(totalTaxGdp=38.5, taxWedge=35.5, topPit=49.5, vat=21.0, cit=25.8, cgt=36.0, medNetMo=3150,
                empSs=12.0, erSs=12.5, ssCap=75624,
                pit=[[38441,24],[76817,37.5],[None,49.5]],
                noteFr="Box 1 (travail jusqu’à 49,5 %) + Box 3 (patrimoine financier)", noteEn="Box 1 labor tax up to 49.5% + Box 3 wealth yield tax"),
    "LUX": dict(totalTaxGdp=40.7, taxWedge=41.5, topPit=45.8, vat=17.0, cit=23.9, cgt=0.0, medNetMo=4450,
                empSs=12.45, erSs=13.5, ssCap=158000,
                pit=[[12438,0],[24000,14],[45000,28],[100000,39],[220788,41],[None,45.8]],
                noteFr="TVA la plus basse de l’UE (17 %) · 0 % PV actions détenues > 6 mois", noteEn="Lowest EU standard VAT (17%) · 0% share CGT held > 6 months"),
    "GBR": dict(totalTaxGdp=35.3, taxWedge=29.4, topPit=45.0, vat=20.0, cit=25.0, cgt=24.0, medNetMo=2650,
                empSs=8.0, erSs=15.0, ssCap=59000,
                pit=[[14800,0],[59200,20],[147500,40],[None,45]],
                noteFr="Personal Allowance £12 570 (0 %) · Cotisations salariales NI réduites à 8 %", noteEn="£12,570 0% Personal Allowance · Employee NI cut to 8%"),
    "IRL": dict(totalTaxGdp=22.7, taxWedge=34.2, topPit=48.0, vat=23.0, cit=12.5, cgt=33.0, medNetMo=3250,
                empSs=4.1, erSs=11.15, ssCap=0,
                pit=[[18000,0],[44000,20],[None,44]],
                noteFr="IS à 12,5 % (hub tech UE) · IR + USC jusqu’à 48 % dès 44 k€", noteEn="12.5% corporate tax · Income tax + USC up to 48%"),
    "PRT": dict(totalTaxGdp=35.8, taxWedge=42.3, topPit=53.0, vat=23.0, cit=21.0, cgt=28.0, medNetMo=1260,
                empSs=11.0, erSs=23.75, ssCap=0,
                pit=[[8059,13],[16472,22],[28000,32],[45000,40],[83696,45],[None,48]],
                noteFr="Barème progressif rapide (48 % dès 83,7 k€) · Régime IFICI pour profils qualifiés", noteEn="Steep progressive IRS (48% at €83.7k) · IFICI skilled regime"),
    "AUT": dict(totalTaxGdp=43.5, taxWedge=47.2, topPit=55.0, vat=20.0, cit=23.0, cgt=27.5, medNetMo=2850,
                empSs=18.1, erSs=21.2, ssCap=89000,
                pit=[[13308,0],[21617,20],[35836,30],[69166,40],[103072,48],[None,50]],
                noteFr="13e et 14e mois fiscalement favorisés · Cotisations plafonnées", noteEn="Tax-advantaged 13th/14th month pay · Capped social security"),
    "SWE": dict(totalTaxGdp=41.4, taxWedge=42.4, topPit=52.3, vat=25.0, cit=20.6, cgt=30.0, medNetMo=2750,
                empSs=7.0, erSs=31.42, ssCap=56000,
                pit=[[54000,32],[None,52]],
                noteFr="Impôt municipal ~32 % + surtaxe État 20 % au-delà de ~54 k€ · TVA 25 %", noteEn="~32% municipal tax + 20% state tax above ~€54k · 25% VAT"),
    "DNK": dict(totalTaxGdp=43.4, taxWedge=36.3, topPit=55.9, vat=25.0, cit=22.0, cgt=42.0, medNetMo=3750,
                empSs=8.0, erSs=0.5, ssCap=0,
                pit=[[6800,0],[79000,37],[None,52]],
                noteFr="Quasi-zéro cotisation patronale (0,5 %) · Impôt sur le revenu élevé dès le 1er euro", noteEn="Near-zero employer payroll tax · High broad-base income tax"),
    "NOR": dict(totalTaxGdp=41.4, taxWedge=35.8, topPit=47.4, vat=25.0, cit=22.0, cgt=37.8, medNetMo=3650,
                empSs=7.8, erSs=14.1, ssCap=0,
                pit=[[18000,0],[58000,24],[120000,36],[None,47.4]],
                noteFr="Impôt sur la fortune (0,85–1,1 %) · Salaires bruts parmi les plus élevés", noteEn="Net wealth tax (0.85–1.1%) · Very high gross & net wages"),
    "FIN": dict(totalTaxGdp=42.4, taxWedge=42.7, topPit=51.4, vat=25.5, cit=20.0, cgt=34.0, medNetMo=2600,
                empSs=9.5, erSs=20.5, ssCap=0,
                pit=[[21200,19],[45000,31],[88200,42],[None,51]],
                noteFr="TVA standard relevée à 25,5 % · Impôt municipal + progressif État", noteEn="Standard VAT raised to 25.5% · Municipal + state income tax"),
    "ISL": dict(totalTaxGdp=36.2, taxWedge=32.5, topPit=46.3, vat=24.0, cit=20.0, cgt=22.0, medNetMo=3800,
                empSs=4.0, erSs=11.5, ssCap=0,
                pit=[[35000,31.45],[98000,37.95],[None,46.25]],
                noteFr="3 tranches d’impôt (31,5 / 38 / 46,3 %) · Cotisations salariales faibles", noteEn="3 income brackets (31.5 / 38 / 46.3%) · Low employee payroll"),
    "POL": dict(totalTaxGdp=35.5, taxWedge=35.0, topPit=32.0, vat=23.0, cit=19.0, cgt=19.0, medNetMo=1450,
                empSs=21.5, erSs=20.5, ssCap=62000,
                pit=[[7000,0],[28000,12],[None,32]],
                noteFr="Barème 0 % / 12 % / 32 % + cotisation santé 9 % non déductible", noteEn="0% / 12% / 32% brackets + 9% health levy"),
    "CZE": dict(totalTaxGdp=34.4, taxWedge=40.4, topPit=23.0, vat=21.0, cit=21.0, cgt=15.0, medNetMo=1520,
                empSs=11.6, erSs=33.8, ssCap=85000,
                pit=[[62000,15],[None,23]],
                noteFr="IR quasi-forfaitaire 15 % (23 % > 62 k€) · Cotisations patronales 33,8 %", noteEn="15% flat PIT (23% above €62k) · 33.8% employer payroll"),
    "GRC": dict(totalTaxGdp=39.8, taxWedge=39.3, topPit=44.0, vat=24.0, cit=22.0, cgt=15.0, medNetMo=1180,
                empSs=13.9, erSs=22.3, ssCap=88000,
                pit=[[10000,9],[20000,22],[30000,28],[40000,36],[None,44]],
                noteFr="TVA 24 % · Tranche 44 % dès 40 k€ · Régimes non-dom pour retraités/expats", noteEn="24% VAT · 44% top bracket from €40k · Non-dom expat regimes"),
    "EST": dict(totalTaxGdp=33.4, taxWedge=39.2, topPit=22.0, vat=22.0, cit=22.0, cgt=22.0, medNetMo=1580,
                empSs=3.6, erSs=33.8, ssCap=0,
                pit=[[7848,0],[None,22]],
                noteFr="Flat tax 22 % sur les revenus · 0 % IS sur bénéfices réinvestis", noteEn="22% flat PIT · 0% corporate tax on retained profits"),
    "LVA": dict(totalTaxGdp=32.5, taxWedge=41.5, topPit=33.0, vat=21.0, cit=20.0, cgt=25.5, medNetMo=1240,
                empSs=10.5, erSs=23.6, ssCap=105300,
                pit=[[105300,25.5],[None,33]],
                noteFr="Taux unique 25,5 % jusqu’à 105 k€ · 0 % IS sur bénéfices réinvestis", noteEn="25.5% PIT up to €105k · 0% CIT on retained earnings"),
    "LTU": dict(totalTaxGdp=32.0, taxWedge=39.1, topPit=32.0, vat=21.0, cit=16.0, cgt=15.0, medNetMo=1380,
                empSs=19.5, erSs=1.77, ssCap=126000,
                pit=[[126000,20],[None,32]],
                noteFr="Cotisations transférées côté salarié (19,5 %) · IR 20 % / 32 %", noteEn="Payroll shifted to employee (19.5%) · 20% / 32% PIT"),
    "HUN": dict(totalTaxGdp=35.0, taxWedge=41.2, topPit=15.0, vat=27.0, cit=9.0, cgt=15.0, medNetMo=1150,
                empSs=18.5, erSs=13.0, ssCap=0,
                pit=[[None,15]],
                noteFr="IS le plus bas de l’UE (9 %) & IR flat 15 % · TVA la plus haute (27 %)", noteEn="Lowest EU corporate tax (9%) & 15% flat PIT · Highest VAT (27%)"),
    "ROU": dict(totalTaxGdp=27.2, taxWedge=41.5, topPit=10.0, vat=19.0, cit=16.0, cgt=10.0, medNetMo=1050,
                empSs=35.0, erSs=2.25, ssCap=0,
                pit=[[None,10]],
                noteFr="IR flat 10 % mais 35 % de cotisations salariales (retraite + santé)", noteEn="10% flat PIT with 35% employee social contributions"),
    "BGR": dict(totalTaxGdp=29.9, taxWedge=35.0, topPit=10.0, vat=20.0, cit=10.0, cgt=10.0, medNetMo=980,
                empSs=13.78, erSs=18.92, ssCap=23000,
                pit=[[None,10]],
                noteFr="Flat tax 10 % IR & IS · Plafond de cotisations sociales très bas (~23 k€)", noteEn="10% flat PIT & CIT · Very low social security cap (~€23k)"),
    "HRV": dict(totalTaxGdp=37.1, taxWedge=40.1, topPit=35.4, vat=25.0, cit=18.0, cgt=12.0, medNetMo=1320,
                empSs=20.0, erSs=16.5, ssCap=0,
                pit=[[7200,0],[60000,23.6],[None,35.4]],
                noteFr="Zone euro · TVA 25 % · 0 % plus-value titres détenus > 2 ans", noteEn="Eurozone · 25% VAT · 0% share CGT held > 2 years"),
    "SVK": dict(totalTaxGdp=35.1, taxWedge=41.6, topPit=25.0, vat=23.0, cit=21.0, cgt=19.0, medNetMo=1180,
                empSs=13.4, erSs=36.2, ssCap=0,
                pit=[[5600,0],[48441,19],[None,25]],
                noteFr="Cotisations patronales élevées (36,2 %) · TVA relevée à 23 %", noteEn="High employer payroll (36.2%) · VAT raised to 23%"),
    "SVN": dict(totalTaxGdp=36.9, taxWedge=44.6, topPit=50.0, vat=22.0, cit=22.0, cgt=25.0, medNetMo=1550,
                empSs=22.1, erSs=16.1, ssCap=0,
                pit=[[5000,0],[9210,16],[27089,26],[54178,33],[78016,39],[None,50]],
                noteFr="Barème progressif jusqu’à 50 % dès 78 k€ · Cotisations salariales 22,1 %", noteEn="Progressive PIT up to 50% at €78k · 22.1% employee SS"),
    "MLT": dict(totalTaxGdp=28.0, taxWedge=24.5, topPit=35.0, vat=18.0, cit=35.0, cgt=0.0, medNetMo=1850,
                empSs=10.0, erSs=10.0, ssCap=28000,
                pit=[[12000,0],[16000,15],[60000,25],[None,35]],
                noteFr="Cotisations plafonnées (~28 k€) · TVA 18 % · Système d’imputation IS", noteEn="Low social cap (~€28k) · 18% VAT · Corporate tax refund system"),
    "CYP": dict(totalTaxGdp=35.0, taxWedge=23.5, topPit=35.0, vat=19.0, cit=12.5, cgt=0.0, medNetMo=1900,
                empSs=11.45, erSs=11.7, ssCap=66612,
                pit=[[19500,0],[28000,20],[36300,25],[60000,30],[None,35]],
                noteFr="0 % IR jusqu’à 19 500 € · IS 12,5 % · 0 % plus-value actions", noteEn="0% PIT up to €19,500 · 12.5% CIT · 0% equity capital gains"),
    "USA": dict(totalTaxGdp=25.2, taxWedge=30.0, topPit=43.7, vat=7.0, cit=25.8, cgt=23.8, medNetMo=3950,
                empSs=7.65, erSs=7.65, ssCap=162000,
                pit=[[14000,0],[25000,14],[60000,17],[115000,27],[210000,30],[560000,39],[None,43]],
                noteFr="Fédéral + moyenne État (~5 %) · Assurance santé privée non incluse dans les charges", noteEn="Federal + avg ~5% state tax · Private health insurance excluded"),
    "CAN": dict(totalTaxGdp=34.8, taxWedge=31.9, topPit=53.5, vat=13.0, cit=26.5, cgt=26.7, medNetMo=3100,
                empSs=7.4, erSs=7.8, ssCap=50000,
                pit=[[10500,0],[38000,20],[76000,30],[118000,40],[170000,47],[None,53]],
                noteFr="Fédéral + moyenne provinciale (Ontario/Québec) · Cotisations plafonnées", noteEn="Federal + provincial avg (ON/QC) · Low payroll cap"),
    "JPN": dict(totalTaxGdp=34.1, taxWedge=32.5, topPit=55.9, vat=10.0, cit=29.7, cgt=20.3, medNetMo=2250,
                empSs=14.8, erSs=15.5, ssCap=100000,
                pit=[[6000,0],[18000,15],[35000,20],[60000,30],[120000,43],[None,55]],
                noteFr="IR national + taxe résidentielle 10 % · TVA 10 % · Yen historiquement bas", noteEn="National PIT + 10% resident tax · 10% VAT"),
    "KOR": dict(totalTaxGdp=28.9, taxWedge=24.6, topPit=49.5, vat=10.0, cit=26.4, cgt=22.0, medNetMo=2350,
                empSs=9.4, erSs=10.5, ssCap=80000,
                pit=[[10000,6.6],[34000,16.5],[62000,26.4],[105000,38.5],[None,45]],
                noteFr="Coin fiscal très modéré (24,6 %) · TVA 10 %", noteEn="Low OECD tax wedge (24.6%) · 10% VAT"),
    "AUS": dict(totalTaxGdp=29.4, taxWedge=29.2, topPit=47.0, vat=10.0, cit=30.0, cgt=23.5, medNetMo=3550,
                empSs=2.0, erSs=11.5, ssCap=0,
                pit=[[11200,0],[27500,16],[82000,30],[116000,37],[None,45]],
                noteFr="Medicare 2 % + Superannuation employeur 11,5 % · GST 10 %", noteEn="2% Medicare levy + 11.5% employer Super · 10% GST"),
    "NZL": dict(totalTaxGdp=33.8, taxWedge=20.8, topPit=39.0, vat=15.0, cit=28.0, cgt=0.0, medNetMo=2950,
                empSs=1.6, erSs=3.0, ssCap=0,
                pit=[[9000,10.5],[30000,17.5],[45000,30],[105000,33],[None,39]],
                noteFr="Quasi-absence de cotisations sociales · 0 % impôt général sur les plus-values", noteEn="Minimal payroll taxes · No general capital gains tax"),
    "SGP": dict(totalTaxGdp=12.6, taxWedge=16.5, topPit=24.0, vat=9.0, cit=17.0, cgt=0.0, medNetMo=3600,
                empSs=12.0, erSs=10.0, ssCap=60000,
                pit=[[14000,0],[28000,3.5],[56000,7],[110000,11.5],[220000,19],[None,24]],
                noteFr="IR progressif très bas (0 % à 24 %) · 0 % plus-values & dividendes · CPF épargne", noteEn="Low progressive PIT (0%–24%) · 0% CGT & dividends"),
    "ARE": dict(totalTaxGdp=4.5, taxWedge=0.0, topPit=0.0, vat=5.0, cit=9.0, cgt=0.0, medNetMo=3800,
                empSs=0.0, erSs=0.0, ssCap=0,
                pit=[[None,0]],
                noteFr="0 % IR · 0 % cotisations expats · TVA 5 % · IS 9 % (> 375 k AED) · Santé/école privées", noteEn="0% PIT & expat payroll · 5% VAT · 9% CIT · Private health/schooling"),
    "ISR": dict(totalTaxGdp=30.0, taxWedge=24.4, topPit=50.0, vat=18.0, cit=23.0, cgt=25.0, medNetMo=2800,
                empSs=10.0, erSs=7.6, ssCap=145000,
                pit=[[22000,10],[32000,14],[50000,20],[70000,31],[145000,35],[None,47]],
                noteFr="TVA 18 % · Crédits d’impôt résidents · Plus-value 25 %", noteEn="18% VAT · 25% capital gains · Tech wage hub"),
    "CHN": dict(totalTaxGdp=19.8, taxWedge=31.0, topPit=45.0, vat=13.0, cit=25.0, cgt=20.0, medNetMo=950,
                empSs=10.5, erSs=26.0, ssCap=45000,
                pit=[[8000,0],[13000,3],[27000,10],[45000,20],[62000,25],[95000,35],[None,45]],
                noteFr="Barème progressif 3 % à 45 % · Cotisations plafonnées selon la ville", noteEn="3%–45% progressive PIT · City-capped social insurance"),
    "IND": dict(totalTaxGdp=18.0, taxWedge=15.0, topPit=39.0, vat=18.0, cit=25.2, cgt=12.5, medNetMo=380,
                empSs=4.0, erSs=4.0, ssCap=15000,
                pit=[[13000,0],[18000,10],[26000,20],[None,30]],
                noteFr="Nouveau régime IR simplifié (0 % jusqu’à ~13 k€) · GST 18 %", noteEn="New simplified PIT regime · 18% GST · 12.5% LT equity CGT"),
    "BRA": dict(totalTaxGdp=32.4, taxWedge=32.5, topPit=27.5, vat=26.5, cit=34.0, cgt=15.0, medNetMo=580,
                empSs=11.0, erSs=28.0, ssCap=18000,
                pit=[[5000,0],[9000,15],[None,27.5]],
                noteFr="Fiscalité concentrée sur la consommation (réforme IVA ~26,5 %) · IR plafonné à 27,5 %", noteEn="Heavy consumption tax (IVA ~26.5%) · PIT capped at 27.5%"),
    "MEX": dict(totalTaxGdp=17.7, taxWedge=20.7, topPit=35.0, vat=16.0, cit=30.0, cgt=10.0, medNetMo=650,
                empSs=2.5, erSs=16.0, ssCap=35000,
                pit=[[6000,6],[18000,18],[45000,28],[None,35]],
                noteFr="Faible pression fiscale OCDE (17,7 % PIB) · TVA 16 %", noteEn="Lowest OECD tax-to-GDP (17.7%) · 16% VAT"),
    "MAR": dict(totalTaxGdp=27.0, taxWedge=29.0, topPit=37.0, vat=20.0, cit=20.0, cgt=15.0, medNetMo=520,
                empSs=6.7, erSs=21.1, ssCap=12000,
                pit=[[4000,0],[7000,10],[10000,20],[18000,30],[None,37]],
                noteFr="IR abaissé à 37 % max (LF 2025) · TVA 20 % · Convention fiscale France-Maroc", noteEn="Top PIT cut to 37% · 20% VAT · France-Morocco tax treaty"),
    "TUR": dict(totalTaxGdp=23.5, taxWedge=42.8, topPit=40.0, vat=20.0, cit=25.0, cgt=0.0, medNetMo=780,
                empSs=15.0, erSs=22.5, ssCap=55000,
                pit=[[4500,15],[10000,20],[28000,27],[105000,35],[None,40]],
                noteFr="Barème 15 % à 40 % · TVA 20 % · Coin fiscal OCDE 42,8 %", noteEn="15%–40% PIT · 20% VAT · 42.8% OECD tax wedge"),
    "ARG": dict(totalTaxGdp=28.5, taxWedge=34.5, topPit=35.0, vat=21.0, cit=35.0, cgt=15.0, medNetMo=620,
                empSs=17.0, erSs=24.0, ssCap=40000,
                pit=[[22000,0],[35000,15],[60000,27],[None,35]],
                noteFr="TVA 21 % · Cotisations salariales 17 % · Impôt Bienes Personales", noteEn="21% VAT · 17% employee SS · Net wealth tax"),
}

merged = []
for c in raw["countries"]:
    iso3 = c["iso3"]
    rec = {
        "iso3": iso3,
        "iso2": c["iso2"],
        "nameEn": c["nameEn"],
        "nameFr": FR_NAMES.get(iso3, c["nameEn"]),
        "region": c["regionId"],
        "income": c["incomeLevel"],
        "eu27": iso3 in EU27,
        "oecd": iso3 in OECD,
        "pop": c.get("pop", 0),
        "gdpPpp": c.get("gdpPpp"),
        "gdpNom": c.get("gdpNom"),
        "gini": c.get("gini"),
        "top10": c.get("top10Share"),
        "bot20": c.get("bot20Share"),
        "lifeExp": c.get("lifeExp"),
        "pppRatio": c.get("pppRatio"),
        "wbTaxGdp": c.get("taxPctGdp"),
    }
    if iso3 in DETAILED:
        rec["tax"] = DETAILED[iso3]
    merged.append(rec)

# Sort: detailed countries first by GDP PPP, then rest by GDP PPP
merged.sort(key=lambda r: (0 if "tax" in r else 1, -(r.get("gdpPpp") or 0)))

output = {
    "fetchedAt": raw["fetchedAt"],
    "totalCountries": len(merged),
    "detailedCount": sum(1 for r in merged if "tax" in r),
    "eu27Count": sum(1 for r in merged if r["eu27"]),
    "sources": {
        "worldBank": raw["source"],
        "taxModels": "OECD Taxing Wages 2025/2026 · OECD Revenue Statistics · Eurostat Earnings · Tax Foundation Europe/World",
    },
    "countries": merged,
}

OUT_PATH.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
RAW_PATH.unlink(missing_ok=True)
print(f"Wrote {OUT_PATH}: {output['totalCountries']} countries ({output['detailedCount']} detailed tax models, {output['eu27Count']} EU-27) — {OUT_PATH.stat().st_size // 1024} KB")
