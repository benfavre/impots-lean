/**
 * 1:1 exact integer mirror of lean/ImpotsLean/World/CorporateExtraction.lean.
 * End-to-end corporate profit extraction (Pre-Tax Profit -> CIT -> Dividend Distribution -> Personal Net)
 * + France Holding Régime Mère-Fille (CGI Art. 145/216) + OECD Pillar Two (15% QDMTT).
 */

export interface CorporateHub {
  id: string;
  iso3: string;
  iso2: string;
  nameFr: string;
  nameEn: string;
  nameDe: string;
  nameEs: string;
  structureName: string;
  citSmallCapEur: number;
  citSmallBps: number;
  citStdBps: number;
  personalDivTaxBps: number;
  retainedCitBps: number;
  noteFr: string;
  noteEn: string;
  leanLine: number;
}

export const CORPORATE_HUBS: CorporateHub[] = [
  {
    id: 'fr-sasu',
    iso3: 'FRA',
    iso2: 'FR',
    nameFr: 'France (SASU)',
    nameEn: 'France (SASU)',
    nameDe: 'Frankreich (SASU)',
    nameEs: 'Francia (SASU)',
    structureName: 'SASU (IS 15%/25% + PFU 31,4%)',
    citSmallCapEur: 42500,
    citSmallBps: 1500,
    citStdBps: 2500,
    personalDivTaxBps: 3140,
    retainedCitBps: 2500,
    noteFr: 'IS PME 15 % jusqu’à 42 500 € puis 25 % · PFU 31,4 % (LFSS 2026) sur dividendes',
    noteEn: '15% SME CIT up to €42,500 then 25% · 31.4% PFU (LFSS 2026) on dividends',
    leanLine: 48,
  },
  {
    id: 'ee-ou',
    iso3: 'EST',
    iso2: 'EE',
    nameFr: 'Estonie (OÜ)',
    nameEn: 'Estonia (OÜ)',
    nameDe: 'Estland (OÜ)',
    nameEs: 'Estonia (OÜ)',
    structureName: 'OÜ (0% réinvesti / 22% distribué)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 2200,
    personalDivTaxBps: 0,
    retainedCitBps: 0,
    noteFr: '0 % d’IS tant que les bénéfices restent réinvestis · 22 % à la distribution, 0 % personnel',
    noteEn: '0% CIT while profits stay reinvested · 22% upon distribution, 0% personal dividend tax',
    leanLine: 53,
  },
  {
    id: 'ch-zug',
    iso3: 'CHE',
    iso2: 'CH',
    nameFr: 'Suisse — Zoug (AG/GmbH)',
    nameEn: 'Switzerland — Zug (AG/GmbH)',
    nameDe: 'Schweiz — Zug (AG/GmbH)',
    nameEs: 'Suiza — Zug (AG/GmbH)',
    structureName: 'AG / GmbH (IS ~11,8% + div. partiel)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 1180,
    personalDivTaxBps: 1100,
    retainedCitBps: 1180,
    noteFr: 'IS cantonal + fédéral ~11,8 % à Zoug · Imposition partielle des dividendes qualifiés (~11 %)',
    noteEn: '~11.8% combined CIT in Canton Zug · Qualifying dividend partial exemption (~11% eff.)',
    leanLine: 63,
  },
  {
    id: 'sg-pte',
    iso3: 'SGP',
    iso2: 'SG',
    nameFr: 'Singapour (Pte Ltd)',
    nameEn: 'Singapore (Pte Ltd)',
    nameDe: 'Singapur (Pte Ltd)',
    nameEs: 'Singapur (Pte Ltd)',
    structureName: 'Pte Ltd (Système One-Tier)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 1700,
    personalDivTaxBps: 0,
    retainedCitBps: 1700,
    noteFr: 'IS 17 % (abattements start-up possibles) · 0 % d’impôt personnel sur les dividendes (One-Tier)',
    noteEn: '17% CIT (startup exemptions available) · 0% personal tax on dividends (One-Tier)',
    leanLine: 68,
  },
  {
    id: 'ae-fz',
    iso3: 'ARE',
    iso2: 'AE',
    nameFr: 'Émirats — Free Zone (FZCO)',
    nameEn: 'UAE — Dubai Free Zone (FZCO)',
    nameDe: 'VAE — Dubai Free Zone (FZCO)',
    nameEs: 'EAU — Zona Franca Dubái (FZCO)',
    structureName: 'FZCO (QFZP 0% + 0% pers.)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 0,
    personalDivTaxBps: 0,
    retainedCitBps: 0,
    noteFr: '0 % IS pour Qualifying Free Zone Person (activité éligible) · 0 % IR / dividendes',
    noteEn: '0% CIT for Qualifying Free Zone Person · 0% personal dividend tax',
    leanLine: 73,
  },
  {
    id: 'ae-main',
    iso3: 'ARE',
    iso2: 'AE',
    nameFr: 'Émirats — Mainland (LLC)',
    nameEn: 'UAE — Mainland (LLC)',
    nameDe: 'VAE — Mainland (LLC)',
    nameEs: 'EAU — Mainland (LLC)',
    structureName: 'LLC (0% ≤ 95k € / 9% au-delà)',
    citSmallCapEur: 95000,
    citSmallBps: 0,
    citStdBps: 900,
    personalDivTaxBps: 0,
    retainedCitBps: 900,
    noteFr: '0 % jusqu’à 375 000 AED (~95k €), puis 9 % d’IS · 0 % impôt personnel',
    noteEn: '0% up to AED 375,000 (~€95k), then 9% CIT · 0% personal dividend tax',
    leanLine: 78,
  },
  {
    id: 'us-del',
    iso3: 'USA',
    iso2: 'US',
    nameFr: 'États-Unis — Delaware (C-Corp)',
    nameEn: 'United States — Delaware (C-Corp)',
    nameDe: 'USA — Delaware (C-Corp)',
    nameEs: 'EE. UU. — Delaware (C-Corp)',
    structureName: 'C-Corp (21% féd. + 23,8% div.)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 2100,
    personalDivTaxBps: 2380,
    retainedCitBps: 2100,
    noteFr: 'IS fédéral 21 % (hors state tax) + 20 % qualified dividend + 3,8 % NIIT',
    noteEn: '21% federal CIT (excl. state tax) + 20% qualified dividend + 3.8% NIIT',
    leanLine: 88,
  },
  {
    id: 'uk-ltd',
    iso3: 'GBR',
    iso2: 'GB',
    nameFr: 'Royaume-Uni (Ltd)',
    nameEn: 'United Kingdom (Ltd)',
    nameDe: 'Vereinigtes Königreich (Ltd)',
    nameEs: 'Reino Unido (Ltd)',
    structureName: 'Ltd (19%/25% + 33,75% div.)',
    citSmallCapEur: 58000,
    citSmallBps: 1900,
    citStdBps: 2500,
    personalDivTaxBps: 3375,
    retainedCitBps: 2500,
    noteFr: '19 % ≤ £50k (~58k €), 25 % au-delà · Dividendes higher rate 33,75 %',
    noteEn: '19% ≤ £50k (~€58k), 25% above · Higher-rate dividend tax 33.75%',
    leanLine: 83,
  },
  {
    id: 'ie-ltd',
    iso3: 'IRL',
    iso2: 'IE',
    nameFr: 'Irlande (Ltd)',
    nameEn: 'Ireland (Ltd)',
    nameDe: 'Irland (Ltd)',
    nameEs: 'Irlanda (Ltd)',
    structureName: 'Ltd (12,5% IS + 52% div.)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 1250,
    personalDivTaxBps: 5200,
    retainedCitBps: 1250,
    noteFr: 'IS trading ultra-bas (12,5 %) pour réinvestir, mais dividendes personnels fortement taxés (~52 %)',
    noteEn: 'Ultra-low 12.5% trading CIT for reinvestment, but heavy ~52% personal dividend rate',
    leanLine: 58,
  },
  {
    id: 'es-sl',
    iso3: 'ESP',
    iso2: 'ES',
    nameFr: 'Espagne (SL)',
    nameEn: 'Spain (SL)',
    nameDe: 'Spanien (SL)',
    nameEs: 'España (SL)',
    structureName: 'SL (25% IS + 26% ahorro)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 2500,
    personalDivTaxBps: 2600,
    retainedCitBps: 2500,
    noteFr: 'IS 25 % (15 % nouvelles entreprises 2 ans) + base del ahorro 19 %–28 % (~26 % eff.)',
    noteEn: '25% CIT (15% new startups 2 yrs) + savings dividend tax ~26%',
    leanLine: 98,
  },
  {
    id: 'pt-lda',
    iso3: 'PRT',
    iso2: 'PT',
    nameFr: 'Portugal (Lda)',
    nameEn: 'Portugal (Lda)',
    nameDe: 'Portugal (Lda)',
    nameEs: 'Portugal (Lda)',
    structureName: 'Lda (17%/21% + 28% div.)',
    citSmallCapEur: 50000,
    citSmallBps: 1700,
    citStdBps: 2100,
    personalDivTaxBps: 2800,
    retainedCitBps: 2100,
    noteFr: 'IS PME 17 % jusqu’à 50k € puis 21 % + taux libératoire 28 % sur dividendes',
    noteEn: '17% SME CIT up to €50k then 21% + 28% flat tax on dividends',
    leanLine: 103,
  },
  {
    id: 'de-gmbh',
    iso3: 'DEU',
    iso2: 'DE',
    nameFr: 'Allemagne (GmbH)',
    nameEn: 'Germany (GmbH)',
    nameDe: 'Deutschland (GmbH)',
    nameEs: 'Alemania (GmbH)',
    structureName: 'GmbH (~30% KSt+GewSt + 26,38%)',
    citSmallCapEur: 0,
    citSmallBps: 0,
    citStdBps: 3000,
    personalDivTaxBps: 2638,
    retainedCitBps: 3000,
    noteFr: 'KSt 15 % + Soli + Gewerbesteuer (~30 % total) + Abgeltungsteuer 26,375 %',
    noteEn: '15% KSt + Soli + municipal trade tax (~30% total) + 26.375% Abgeltungsteuer',
    leanLine: 93,
  },
];

export interface CorporateExtractionResult {
  hub: CorporateHub;
  profitEur: number;
  citEur: number;
  afterCitEur: number;
  personalDivTaxEur: number;
  founderNetEur: number;
  combinedTaxPct: number;
  retainedCitEur: number;
  retainedCapitalEur: number;
  pillarTwoTopUpBps: number;
}

export function calcCorporateExtraction(hub: CorporateHub, profitEur: number): CorporateExtractionResult {
  const p = Math.max(0, Math.floor(profitEur));
  let citEur = 0;
  if (hub.citSmallCapEur === 0) {
    citEur = Math.floor((p * hub.citStdBps) / 10000);
  } else {
    const low = Math.min(p, hub.citSmallCapEur);
    const high = p - low;
    citEur = Math.floor((low * hub.citSmallBps) / 10000) + Math.floor((high * hub.citStdBps) / 10000);
  }
  const afterCitEur = p - citEur;
  const personalDivTaxEur = Math.floor((afterCitEur * hub.personalDivTaxBps) / 10000);
  const founderNetEur = afterCitEur - personalDivTaxEur;
  const combinedTaxPct = p > 0 ? ((p - founderNetEur) / p) * 100 : 0;

  const retainedCitEur =
    hub.retainedCitBps === 0
      ? 0
      : hub.citSmallCapEur > 0
        ? citEur
        : Math.floor((p * hub.retainedCitBps) / 10000);
  const retainedCapitalEur = p - retainedCitEur;
  const pillarTwoTopUpBps = Math.max(0, 1500 - hub.citStdBps);

  return {
    hub,
    profitEur: p,
    citEur,
    afterCitEur,
    personalDivTaxEur,
    founderNetEur,
    combinedTaxPct,
    retainedCitEur,
    retainedCapitalEur,
    pillarTwoTopUpBps,
  };
}

/** Exact mirror of franceHoldingUpstreamTax in CorporateExtraction.lean (CGI Art. 145 & 216). */
export function calcFranceHoldingReinvestment(profitEur: number) {
  const sasu = calcCorporateExtraction(CORPORATE_HUBS[0], profitEur);
  const upstreamTaxEur = Math.floor((Math.floor((sasu.afterCitEur * 5) / 100) * 25) / 100);
  const holdingCashEur = sasu.afterCitEur - upstreamTaxEur;
  const savedVsDirectPfuEur = holdingCashEur - sasu.founderNetEur;
  return {
    citEur: sasu.citEur,
    afterCitEur: sasu.afterCitEur,
    upstreamTaxEur,
    holdingCashEur,
    directPersonalNetEur: sasu.founderNetEur,
    savedVsDirectPfuEur,
  };
}
