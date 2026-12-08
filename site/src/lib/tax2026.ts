/**
 * Exact 2026 French Tax Calculators — 1:1 exact integer arithmetic mirror of
 * our 21 Lean 4.33.1 formalization modules in lean/ImpotsLean/Rules/*.lean
 * (LF 2026 + LFSS 2026: 18.6% PS / 31.4% PFU on capital & LMNP, 17.2% PS on unfurnished real estate).
 */

export type SitIR = 'celib' | 'celib1' | 'couple' | 'couple1' | 'couple2' | 'couple3' | 'isole1';
export type DomIR = 'metro' | 'dom30' | 'dom40';

export function baremeParPartCents(r: number): number {
  const rr = Math.max(0, Math.floor(r));
  return (
    Math.max(0, Math.min(rr, 29579) - 11600) * 11 +
    Math.max(0, Math.min(rr, 84577) - 29579) * 30 +
    Math.max(0, Math.min(rr, 181917) - 84577) * 41 +
    Math.max(0, rr - 181917) * 45
  );
}

/** CGI Art. 83 3° — 10% standard salaried expenses deduction (2026 floor 495 €, cap 14,426 €). */
export function applyFraisPro10(salaryNet: number): { deduction: number; rni: number } {
  const s = Math.max(0, Math.floor(salaryNet));
  if (s === 0) return { deduction: 0, rni: 0 };
  const raw = Math.floor(s / 10);
  const deduction = Math.min(s, Math.min(14426, Math.max(495, raw)));
  return { deduction, rni: s - deduction };
}

export function calcIR2026(R: number, sit: SitIR, dom: DomIR, apply10Pct = false) {
  const gross = Math.max(0, Math.floor(R));
  const fp = apply10Pct ? applyFraisPro10(gross) : { deduction: 0, rni: gross };
  const rr = fp.rni;

  const cfg = {
    celib: { baseQ: 4, q: 4, couple: false, isole: false },
    celib1: { baseQ: 4, q: 6, couple: false, isole: false },
    couple: { baseQ: 8, q: 8, couple: true, isole: false },
    couple1: { baseQ: 8, q: 10, couple: true, isole: false },
    couple2: { baseQ: 8, q: 12, couple: true, isole: false },
    couple3: { baseQ: 8, q: 16, couple: true, isole: false },
    isole1: { baseQ: 4, q: 8, couple: false, isole: true },
  }[sit];

  const brut = (q: number) => Math.floor((baremeParPartCents(Math.floor((rr * 4) / q)) * q) / 4);
  const taxBase = brut(cfg.baseQ);
  const taxQF = brut(cfg.q);

  let cap = 0;
  if (cfg.q > cfg.baseQ) {
    const ex = cfg.q - cfg.baseQ;
    cap = cfg.isole
      ? Math.floor((Math.min(ex, 4) * 426200) / 4) + Math.floor((Math.max(0, ex - 4) * 180700) / 2)
      : Math.floor((ex * 180700) / 2);
  }
  const afterQF = Math.max(taxQF, Math.max(0, taxBase - cap));

  let domRed = 0;
  if (dom === 'dom30') domRed = Math.min(Math.floor((afterQF * 30) / 100), 245000);
  if (dom === 'dom40') domRed = Math.min(Math.floor((afterQF * 40) / 100), 405000);
  const afterDom = afterQF - domRed;

  const seuil = cfg.couple ? 148300 : 89700;
  const dec = Math.min(afterDom, Math.max(0, seuil - Math.floor((afterDom * 4525) / 10000)));
  const irCents = afterDom - dec;

  const [cs1, cs2] = cfg.couple ? [500000, 1000000] : [250000, 500000];
  const cehrCents = Math.max(0, Math.min(rr, cs2) - cs1) * 3 + Math.max(0, rr - cs2) * 4;

  return {
    rni: rr,
    fraisProDeduction: fp.deduction,
    parts: cfg.q / 4,
    irCents,
    decCents: dec,
    domRedCents: domRed,
    cehrCents,
    totalCents: irCents + cehrCents,
  };
}

/** CGI Art. 224 — CDHR 20% minimum tax on pure PFU capital income (LFSS 2026: 18.6% PS → 101.1% marginal plateau!). */
export function calcCDHRPurePFU(R: number, couple: boolean, nbChildren = 0) {
  const rr = Math.max(0, Math.floor(R));
  const dep = Math.max(0, Math.floor(nbChildren));
  const seuil = couple ? 500000 : 250000;
  const lissage = couple ? 660000 : 330000;
  // Ten-thousandths of a euro (10000 = 1 €)
  const pfuIR = rr * 1280;
  const ps = rr * 1860; // LFSS 2026: 18.6% PS (CSG 10.6% + CRDS 0.5% + PS 7.5%)
  const [cs1, cs2] = couple ? [500000, 1000000] : [250000, 500000];
  const cehr = Math.max(0, Math.min(rr, cs2) - cs1) * 300 + Math.max(0, rr - cs2) * 400;
  const maj = (couple ? 125000000 : 0) + dep * 15000000; // 12,500 € couple + 1,500 € / dependent

  let cdhr = 0;
  if (rr > seuil) {
    const cible = rr <= lissage ? (rr - seuil) * 8250 : rr * 2000;
    const pre = pfuIR + cehr + maj;
    cdhr = Math.max(0, cible - pre);
  }
  const totalTT = pfuIR + ps + cehr + cdhr;
  return {
    cdhrEuros: cdhr / 10000,
    pfuIREuros: pfuIR / 10000,
    psEuros: ps / 10000,
    cehrEuros: cehr / 10000,
    majorationEuros: maj / 10000,
    totalEuros: totalTT / 10000,
  };
}

/** CGI Art. 200 A & 158 3-2° — PFU 31.4% (LFSS 2026) vs Barème (40% abatement + 6.8% CSG déductible + 18.6% PS). */
export function calcPFU2026(dividende: number, tmiPct: number) {
  const d = Math.max(0, Math.floor(dividende));
  const pfuIR = (d * 1280) / 10000;
  const ps = (d * 1860) / 10000;
  const pfuTotal = pfuIR + ps;
  const baremeIR = (d * 532 * tmiPct) / 100000;
  const baremeTotal = baremeIR + ps;
  const allTmi = [0, 11, 30, 41, 45].map((t) => {
    const bar = (d * 532 * t) / 100000 + ps;
    return { tmi: t, bar, pfu: pfuTotal, barWins: bar < pfuTotal };
  });
  return {
    pfuIR,
    ps,
    pfuTotal,
    baremeIR,
    baremePS: ps,
    baremeTotal,
    winnerIsBar: baremeTotal < pfuTotal,
    savings: Math.abs(pfuTotal - baremeTotal),
    allTmi,
  };
}

/** CGI Art. 219 — IS Corporate Tax (matches ImpotSurLesSocietes.lean). */
export function calcIS2026(benefice: number, ca: number, pmeOwnership = true) {
  const b = Math.max(0, Math.floor(benefice));
  const eligiblePme = ca <= 10000000 && pmeOwnership;
  const cents = eligiblePme
    ? Math.min(b, 42500) * 15 + Math.max(0, b - 42500) * 25
    : b * 25;
  return { eligiblePme, isEuros: cents / 100 };
}

/** CGI Art. 964 & 977 — IFI Real Estate Wealth Tax (matches IFI.lean; rounded to nearest centime). */
export function calcIFI2026(P: number) {
  const p = Math.max(0, Math.floor(P));
  if (p <= 1300000) return { ifiEuros: 0, decoteEuros: 0, inDecoteBand: false };
  const brutTT =
    Math.max(0, Math.min(p, 1300000) - 800000) * 50 +
    Math.max(0, Math.min(p, 2570000) - 1300000) * 70 +
    Math.max(0, Math.min(p, 5000000) - 2570000) * 100 +
    Math.max(0, Math.min(p, 10000000) - 5000000) * 125 +
    Math.max(0, p - 10000000) * 150;
  const inDecoteBand = p >= 1300000 && p < 1400000;
  const decTT = inDecoteBand ? 175000000 - p * 125 : 0;
  return {
    ifiEuros: Math.round((brutTT - decTT) / 100) / 100,
    decoteEuros: decTT / 10000,
    inDecoteBand,
  };
}

/** CGI Art. 150 VC, 150 VB III (LMNP reintegration) & 1609 nonies G — Exact integer arithmetic! */
export function calcPVImmo2026(pvBrute: number, years: number, amortLMNP = 0) {
  const pv = Math.max(0, Math.floor(pvBrute)) + Math.max(0, Math.floor(amortLMNP));
  const y = Math.max(0, Math.floor(years));
  let abIR = 0;
  if (y >= 22) abIR = 100;
  else if (y >= 6) abIR = (y - 5) * 6;
  let abPSBps = 0; // basis points (10000 = 100%)
  if (y >= 30) abPSBps = 10000;
  else if (y >= 23) abPSBps = 2800 + (y - 22) * 900;
  else if (y === 22) abPSBps = 2800;
  else if (y >= 6) abPSBps = (y - 5) * 165;

  const baseIR = Math.floor((pv * (100 - abIR)) / 100);
  const basePS = Math.floor((pv * (10000 - abPSBps)) / 10000);
  // Real-estate gains remain at 19% IR + 17.2% PS under LFSS 2026!
  const irCents = baseIR * 19;
  const psCents = Math.floor((basePS * 172) / 10);

  // Exact integer centimes for CGI Art. 1609 nonies G surtaxe
  let surtaxeCents = 0;
  if (baseIR > 50000) {
    if (baseIR <= 60000) surtaxeCents = Math.max(0, 2 * baseIR - (60000 - baseIR) * 5);
    else if (baseIR <= 100000) surtaxeCents = 2 * baseIR;
    else if (baseIR <= 110000) surtaxeCents = Math.max(0, 3 * baseIR - (110000 - baseIR) * 10);
    else if (baseIR <= 150000) surtaxeCents = 3 * baseIR;
    else if (baseIR <= 160000) surtaxeCents = Math.max(0, 4 * baseIR - (160000 - baseIR) * 15);
    else if (baseIR <= 200000) surtaxeCents = 4 * baseIR;
    else if (baseIR <= 210000) surtaxeCents = Math.max(0, 5 * baseIR - (210000 - baseIR) * 20);
    else if (baseIR <= 250000) surtaxeCents = 5 * baseIR;
    else if (baseIR <= 260000) surtaxeCents = Math.max(0, 6 * baseIR - (260000 - baseIR) * 25);
    else surtaxeCents = 6 * baseIR;
  }

  return {
    pvTotal: pv,
    abIR,
    abPSPct: abPSBps / 100,
    baseIR,
    irEuros: irCents / 100,
    psEuros: psCents / 100,
    surtaxeEuros: surtaxeCents / 100,
    totalEuros: (irCents + psCents + surtaxeCents) / 100,
  };
}

/** CGI Art. 777 & 779 — Inheritance Tax (Droits de succession). */
export function calcSuccession2026(partNette: number, lien: 'ligneDirecte' | 'frereSoeur' | 'nonParent' | 'conjoint') {
  const p = Math.max(0, Math.floor(partNette));
  if (lien === 'conjoint') return { abattement: p, base: 0, taxEuros: 0 };
  if (lien === 'ligneDirecte') {
    const ab = 100000;
    const x = Math.max(0, p - ab);
    const cents =
      Math.min(x, 8072) * 5 +
      Math.max(0, Math.min(x, 12109) - 8072) * 10 +
      Math.max(0, Math.min(x, 15932) - 12109) * 15 +
      Math.max(0, Math.min(x, 552324) - 15932) * 20 +
      Math.max(0, Math.min(x, 902838) - 552324) * 30 +
      Math.max(0, Math.min(x, 1805677) - 902838) * 40 +
      Math.max(0, x - 1805677) * 45;
    return { abattement: ab, base: x, taxEuros: cents / 100 };
  }
  if (lien === 'frereSoeur') {
    const ab = 15932;
    const x = Math.max(0, p - ab);
    const cents = Math.min(x, 24430) * 35 + Math.max(0, x - 24430) * 45;
    return { abattement: ab, base: x, taxEuros: cents / 100 };
  }
  const ab = 1594;
  const x = Math.max(0, p - ab);
  return { abattement: ab, base: x, taxEuros: (x * 60) / 100 };
}

export type TauxTVAKey =
  | 'normal20'
  | 'intermediaire10'
  | 'reduit55'
  | 'superReduit21'
  | 'domNormal85'
  | 'domReduit21'
  | 'corse09'
  | 'exonere0';

const TVA_BPS: Record<TauxTVAKey, number> = {
  normal20: 2000,
  intermediaire10: 1000,
  reduit55: 550,
  superReduit21: 210,
  domNormal85: 850,
  domReduit21: 210,
  corse09: 90,
  exonere0: 0,
};

/** CGI Art. 278, 278-0 bis, 278 bis, 296, 297 A — TVA HT↔TTC & Margin scheme (matches TVA.lean). */
export function calcTVA2026(amount: number, rateKey: TauxTVAKey, mode: 'ht' | 'ttc' | 'marge', achatTTC = 0) {
  const bps = TVA_BPS[rateKey];
  const a = Math.max(0, amount);
  if (mode === 'ht') {
    const tva = Math.floor((a * bps) / 100) / 100;
    return { ratePct: bps / 100, ht: a, tva, ttc: a + tva };
  }
  if (mode === 'ttc') {
    const cents = Math.round(a * 100);
    const htCents = Math.floor((cents * 10000) / (10000 + bps));
    return { ratePct: bps / 100, ht: htCents / 100, tva: (cents - htCents) / 100, ttc: cents / 100 };
  }
  const margeCents = Math.max(0, Math.round((a - achatTTC) * 100));
  const htMarge = Math.floor((margeCents * 10000) / (10000 + bps));
  const tvaCents = margeCents - htMarge;
  return { ratePct: bps / 100, ht: htMarge / 100, tva: tvaCents / 100, ttc: margeCents / 100 };
}

export type RegimeDMTO = 'ancienDept500' | 'ancienDept450' | 'ancienDept380' | 'neufVEFA';

/** CGI Art. 1594 D, 1584, 1647 V, 879, 1594 F quinquies & Art. A444-91 (matches DMTO.lean). */
export function calcDMTO2026(prix: number, regime: RegimeDMTO) {
  const p = Math.max(0, Math.floor(prix));
  const ppm = { ancienDept500: 63185, ancienDept450: 58066, ancienDept380: 50901, neufVEFA: 7150 }[regime];
  const dmtoCents = Math.floor((p * ppm) / 10000);
  const csiCents = Math.max(1500, Math.floor(p / 10));
  const emHT100k =
    Math.min(p, 6500) * 3870 +
    Math.max(0, Math.min(p, 17000) - 6500) * 1596 +
    Math.max(0, Math.min(p, 60000) - 17000) * 1064 +
    Math.max(0, p - 60000) * 799;
  const emTTCCents = Math.floor((emHT100k * 12) / 10000);
  const totalCents = dmtoCents + csiCents + emTTCCents;
  return {
    dmtoEuros: dmtoCents / 100,
    csiEuros: csiCents / 100,
    emolumentsTTCEuros: emTTCCents / 100,
    totalEuros: totalCents / 100,
    totalPct: p > 0 ? (totalCents / (p * 100)) * 100 : 0,
  };
}

/** CGI Art. 990 I (before 70) vs Art. 757 B (after 70) + Art. 790 G (matches AssuranceVieDonations.lean). */
export function calcAssuranceVie2026(primes: number, gains: number, abattement779Restant: number) {
  const pr = Math.max(0, Math.floor(primes));
  const ga = Math.max(0, Math.floor(gains));
  const cap = pr + ga;
  const tx990 = Math.max(0, cap - 152500);
  const taxBefore70Cents = Math.floor((Math.min(tx990, 700000) * 2000 + Math.max(0, tx990 - 700000) * 3125) / 100);
  const baseAfter70 = Math.max(0, Math.max(0, pr - 30500) - Math.max(0, Math.floor(abattement779Restant)));
  const taxAfter70Euros = calcSuccession2026(baseAfter70 + 100000, 'ligneDirecte').taxEuros;
  return {
    capitalTotal: cap,
    taxBefore70Euros: taxBefore70Cents / 100,
    taxAfter70Euros,
    winner: taxAfter70Euros < taxBefore70Cents / 100 ? 'Après 70 ans (Art. 757 B)' : 'Avant 70 ans (Art. 990 I)',
    savingsEuros: Math.abs(taxBefore70Cents / 100 - taxAfter70Euros),
  };
}

export type TypeLoc = 'nue' | 'meubleLongueDuree' | 'tourismeClasse' | 'tourismeNonClasse';

/** CGI Art. 32, 50-0, 39 C II, 156 I-3° — LMNP (18.6% LFSS 2026 PS) vs Location Nue (17.2% PS). */
export function calcLMNPFoncier2026(
  typeLoc: TypeLoc,
  loyers: number,
  chargesReelles: number,
  amortissement: number,
  tmiPct: number,
  renovEnergetique: boolean,
) {
  const l = Math.max(0, Math.floor(loyers));
  const ch = Math.max(0, Math.floor(chargesReelles));
  const am = Math.max(0, Math.floor(amortissement));
  const cfg = {
    nue: { cap: 15000, abat: 30, psPermille: 172 },
    meubleLongueDuree: { cap: 83600, abat: 50, psPermille: 186 },
    tourismeClasse: { cap: 83600, abat: 50, psPermille: 186 },
    tourismeNonClasse: { cap: 15000, abat: 30, psPermille: 186 },
  }[typeLoc];
  const eligMicro = l <= cfg.cap;
  const baseMicro = l - Math.floor((l * cfg.abat) / 100);
  const taxMicroEuros = Math.floor((baseMicro * (tmiPct * 10 + cfg.psPermille)) / 10) / 100;

  let baseReel = 0;
  let deficitGlobal = 0;
  if (typeLoc === 'nue') {
    baseReel = Math.max(0, l - ch);
    const capDef = renovEnergetique ? 21400 : 10700;
    deficitGlobal = Math.min(Math.max(0, ch - l), capDef);
  } else {
    const avantAmort = Math.max(0, l - ch);
    baseReel = avantAmort - Math.min(avantAmort, am);
  }
  const taxReelEuros = Math.floor((baseReel * (tmiPct * 10 + cfg.psPermille)) / 10) / 100;
  return {
    ...cfg,
    psPct: cfg.psPermille / 10,
    eligMicro,
    baseMicro,
    taxMicroEuros,
    baseReel,
    taxReelEuros,
    deficitGlobal,
    bestRegime: !eligMicro || taxReelEuros < taxMicroEuros ? 'Réel' : 'Micro',
  };
}

/** CGI Art. 219, 200 A, 62, 197 + CSS L131-6 — SASU vs EURL Founder Arbitrage (LFSS 2026: 31.4% PFU → 68.6% net). */
export function calcDirigeant2026(budget: number, capitalSocial: number, sit: SitIR) {
  const b = Math.max(0, Math.floor(budget));
  const sasuNetAvIR = Math.floor((b * 100) / 182);
  const sasuIrCents = calcIR2026(Math.floor((sasuNetAvIR * 9) / 10), sit, 'metro').irCents;
  const sasuSalNet = (sasuNetAvIR * 100 - sasuIrCents) / 100;

  const isCents = Math.round(calcIS2026(b, b, true).isEuros * 100);
  const distribCents = b * 100 - isCents;
  const sasuDivNet = Math.floor((distribCents * 686) / 1000) / 100;

  const eurlNetAvIR = Math.floor((b * 100) / 145);
  const eurlIrCents = calcIR2026(Math.floor((eurlNetAvIR * 9) / 10), sit, 'metro').irCents;
  const eurlSalNet = (eurlNetAvIR * 100 - eurlIrCents) / 100;

  const distribEur = Math.floor(distribCents / 100);
  const seuil10 = Math.floor(Math.max(0, capitalSocial) / 10);
  const partPfu = Math.min(distribEur, seuil10);
  const partTns = Math.max(0, distribEur - seuil10);
  const eurlDivNet = (Math.floor((partPfu * 686) / 10) + Math.floor((partTns * 562) / 10)) / 100;

  const rows = [
    { id: 'SASU Salaire', net: sasuSalNet },
    { id: 'SASU Dividendes', net: sasuDivNet },
    { id: 'EURL TNS Salaire', net: eurlSalNet },
    { id: 'EURL Dividendes', net: eurlDivNet },
  ];
  const best = rows.reduce((a, c) => (c.net > a.net ? c : a), rows[0]);
  return { sasuSalNet, sasuDivNet, eurlSalNet, eurlDivNet, best: best.id, penaltyEurlDiv: Math.max(0, sasuDivNet - eurlDivNet) };
}

export type ZoneTS = 'metropole' | 'dom295' | 'guyaneMayotte';

/** CGI Art. 231, 1679, 1679 A — Taxe sur les Salaires 2026 & +571.75€ cliff (matches TaxeSalaires.lean). */
export function calcTaxeSalaires2026(remEuros: number, nbSalaries: number, zone: ZoneTS, estAssoc: boolean) {
  const r = Math.max(0, Math.floor(remEuros));
  const n = Math.max(1, Math.floor(nbSalaries));
  let indivTT = 0;
  if (zone === 'metropole') {
    indivTT =
      Math.min(r, 9229) * 425 +
      Math.max(0, Math.min(r, 18423) - 9229) * 850 +
      Math.max(0, r - 18423) * 1360;
  } else if (zone === 'dom295') {
    indivTT = r * 295;
  } else {
    indivTT = r * 255;
  }
  const brutEuros = Math.floor((indivTT * n) / 10000);
  const afterAbat = estAssoc ? Math.max(0, brutEuros - 24256) : brutEuros;
  let netCents = 0;
  let inDecote = false;
  if (afterAbat <= 1200) netCents = 0;
  else if (afterAbat <= 2040) {
    inDecote = true;
    netCents = 175 * afterAbat - 153000;
  } else {
    netCents = afterAbat * 100;
  }
  return { brutEuros, afterAbat, netEuros: netCents / 100, inDecote };
}

/** CGI Art. 150 VH bis & 200 C — Crypto-Asset Capital Gains & 305 € cliff (LFSS 2026: 31.4% PFU / 18.6% PS). */
export function calcCrypto2026(prixCession: number, prixTotalAcq: number, valPortef: number, tmiPct: number) {
  const c = Math.max(0, Math.floor(prixCession));
  const acq = Math.max(0, Math.floor(prixTotalAcq));
  const val = Math.max(1, Math.floor(valPortef));
  const exempt = c <= 305;
  const pv = exempt ? 0 : Math.max(0, c - Math.floor((acq * c) / val));
  const pfuEuros = Math.floor((pv * 314) / 10) / 100;
  const baremeEuros = Math.floor((pv * (tmiPct * 10 + 186)) / 10) / 100;
  return {
    exempt,
    pvEuros: pv,
    pfuEuros,
    baremeEuros,
    winner: baremeEuros < pfuEuros ? 'Barème' : 'PFU 31,4 %',
  };
}

const CIBS_CO2_2026: number[] = [50, 75, 100, 125, 150, 170, 190, 210, 230, 240, 260, 280, 310, 330, 360, 400, 450, 540, 650, 740, 818, 898, 983, 1074, 1172, 1276, 1386, 1504, 1629, 1761, 1901, 2049, 2205, 2370, 2544, 2726, 2918, 3119, 3331, 3552, 3784, 4026, 4279, 4543, 4818, 5105, 5404, 5715, 6126, 6637, 7248, 7959, 8770, 9681, 10692, 11803, 13014, 14325, 15736, 17247, 18858, 20569, 22380, 24291, 26302, 28413, 30624, 32935, 35346, 37857, 40468, 43179, 45990, 48901, 51912, 55023, 58134, 61245, 64356, 67467, 70578, 73689, 76800, 79911];

/** CIBS Art. L421-62, L421-75, L421-79 — Official 2026 Malus CO₂ & Malus Masse (matches CIBSMalusEco.lean). */
export function calcMalusCIBS2026(co2Grams: number, masseKg: number, nbEnfants: number, estElectrique: boolean) {
  if (estElectrique) return { malusCO2: 0, malusMasse: 0, total: 0, co2Eff: 0, masseEff: 0 };
  const abCO2 = nbEnfants >= 3 ? nbEnfants * 20 : 0;
  const abKg = nbEnfants >= 3 ? nbEnfants * 200 : 0;
  const co2Eff = Math.max(0, Math.floor(co2Grams) - abCO2);
  const masseEff = Math.max(0, Math.floor(masseKg) - abKg);

  let malusCO2 = 0;
  if (co2Eff >= 192) malusCO2 = 80000;
  else if (co2Eff >= 108) malusCO2 = CIBS_CO2_2026[co2Eff - 108] ?? 80000;

  let malusMasse = 0;
  if (masseEff >= 1500) {
    malusMasse =
      (Math.min(masseEff, 1699) - 1499) * 10 +
      Math.max(0, Math.min(masseEff, 1799) - 1699) * 15 +
      Math.max(0, Math.min(masseEff, 1899) - 1799) * 20 +
      Math.max(0, Math.min(masseEff, 1999) - 1899) * 25 +
      Math.max(0, masseEff - 1999) * 30;
  }
  return { malusCO2, malusMasse, total: Math.min(80000, malusCO2 + malusMasse), co2Eff, masseEff };
}

export type ImpotLPF = 'irIs' | 'tva' | 'ifiEnregDeclare' | 'ifiEnregOmis';
export type CircLPF = 'standard' | 'depotTardifSansMD' | 'manquementDelibere' | 'activiteOcculte' | 'manoeuvreFrauduleuse';
export type ModeLPF = 'aucune' | 'pendantControleL62' | 'spontanee1727V';

/** LPF Art. L169, L176, L180, L186 + CGI Art. 1727-1729 (matches LPFPrescriptionPenalites.lean). */
export function calcLPFPrescription2026(
  annee: number,
  impot: ImpotLPF,
  circ: CircLPF,
  mode: ModeLPF,
  droitsEuros: number,
  nbMois: number,
) {
  const delai = circ === 'activiteOcculte' ? 10 : impot === 'ifiEnregOmis' ? 6 : 3;
  const majPct = { standard: 0, depotTardifSansMD: 10, manquementDelibere: 40, activiteOcculte: 80, manoeuvreFrauduleuse: 80 }[circ];
  const goodFaith = circ === 'standard' || circ === 'depotTardifSansMD';
  const bps = !goodFaith ? 20 : mode === 'spontanee1727V' ? 10 : mode === 'pendantControleL62' ? 14 : 20;
  const d = Math.max(0, Math.floor(droitsEuros));
  const m = Math.max(0, Math.floor(nbMois));
  const interetsCents = Math.floor((d * m * bps) / 100);
  const majCents = d * majPct;
  return {
    delaiAnnees: delai,
    anneePrescription: Math.floor(annee) + delai,
    tauxMensuelPct: bps / 100,
    majPct,
    interetsEuros: interetsCents / 100,
    majorationEuros: majCents / 100,
    totalPenalitesEuros: (interetsCents + majCents) / 100,
  };
}

// ============================================================================
// 4 NEW 2026 FORMALLY VERIFIED CALCULATORS (Domains #18–#21)
// ============================================================================

/** CGI Art. 669, 777, 779 — Donation avec réserve d'usufruit / démembrement (matches DonationDemembrement.lean). */
export function calcDonationDemembrement2026(valeurPleine: number, ageDonateur: number, nbEnfants = 1) {
  const v = Math.max(0, Math.floor(valeurPleine));
  const age = Math.max(18, Math.min(105, Math.floor(ageDonateur)));
  const n = Math.max(1, Math.min(10, Math.floor(nbEnfants)));
  const npPct =
    age < 21 ? 10 : age < 31 ? 20 : age < 41 ? 30 : age < 51 ? 40 :
    age < 61 ? 50 : age < 71 ? 60 : age < 81 ? 70 : age < 91 ? 80 : 90;
  const usPct = 100 - npPct;
  const valeurNueProp = Math.floor((v * npPct) / 100);
  const partParEnfantNP = Math.floor(valeurNueProp / n);
  const partParEnfantPP = Math.floor(v / n);
  const taxNPParEnfant = calcSuccession2026(partParEnfantNP, 'ligneDirecte').taxEuros;
  const taxPPParEnfant = calcSuccession2026(partParEnfantPP, 'ligneDirecte').taxEuros;
  const taxTotalNP = taxNPParEnfant * n;
  const taxTotalPP = taxPPParEnfant * n;
  return {
    npPct,
    usPct,
    valeurNueProp,
    valeurUsufruit: v - valeurNueProp,
    partParEnfantNP,
    taxTotalNP,
    taxTotalPP,
    savingsVsPleineProp: Math.max(0, taxTotalPP - taxTotalNP),
  };
}

/** CGI Art. 163 quatervicies — PER 2026 (PASS = 48,060 €, matches PER.lean). */
export function calcPER2026(revPro: number, versement: number, report3Ans: number, tmiEntree: number, tmiSortie: number) {
  const r = Math.max(0, Math.floor(revPro));
  const v = Math.max(0, Math.floor(versement));
  const rep = Math.max(0, Math.floor(report3Ans));
  const pass2026 = 48060;
  const plafondAnnuel = Math.max(4806, Math.floor(Math.min(r, 8 * pass2026) / 10));
  const plafondTotal = plafondAnnuel + rep;
  const deductible = Math.min(v, plafondTotal);
  const economieEntree = (deductible * tmiEntree) / 100;
  const effortNet = Math.max(0, v - economieEntree);
  const impotSortieCapital = (deductible * tmiSortie) / 100;
  const gainNetArbitrage = economieEntree - impotSortieCapital;
  return {
    pass2026,
    plafondAnnuel,
    plafondTotal,
    deductible,
    excedentNonDeductible: Math.max(0, v - deductible),
    economieEntree,
    effortNet,
    impotSortieCapital,
    gainNetArbitrage,
  };
}

/** CGI Art. 163 bis G (BSPCE) & Art. 80 quaterdecies (AGA) — LFSS 2026 18.6% PS (matches BSPCEAGA.lean). */
export function calcBSPCEAGA2026(mode: 'bspce' | 'aga', gainEuros: number, ancienneteAns: number, tmiPct: number) {
  const g = Math.max(0, Math.floor(gainEuros));
  const ans = Math.max(0, Math.floor(ancienneteAns));
  if (mode === 'bspce') {
    const irRate = ans >= 3 ? 12.8 : 30.0;
    const psRate = 18.6;
    const totalRate = irRate + psRate;
    const taxCents = Math.floor((g * Math.round(totalRate * 10)) / 10);
    const altTaxCents = Math.floor((g * (ans >= 3 ? 486 : 314)) / 10);
    return {
      mode,
      irEuros: Math.floor((g * Math.round(irRate * 10)) / 10) / 100,
      socialEuros: Math.floor((g * 186) / 10) / 100,
      taxEuros: taxCents / 100,
      netEuros: g - taxCents / 100,
      effRatePct: g > 0 ? (taxCents / (g * 100)) * 100 : 0,
      cliffGapEuros: Math.abs(altTaxCents - taxCents) / 100,
    };
  }
  const partBas = Math.min(g, 300000);
  const partHaut = Math.max(0, g - 300000);
  const irBasCents = Math.floor((partBas * tmiPct * 5) / 10);
  const psBasCents = Math.floor((partBas * 186) / 10);
  const irHautCents = partHaut * tmiPct;
  const socHautCents = Math.floor((partHaut * 197) / 10); // 9.7% salary CSG/CRDS + 10% CSS L137-14
  const taxCents = irBasCents + psBasCents + irHautCents + socHautCents;
  return {
    mode,
    irEuros: (irBasCents + irHautCents) / 100,
    socialEuros: (psBasCents + socHautCents) / 100,
    taxEuros: taxCents / 100,
    netEuros: g - taxCents / 100,
    effRatePct: g > 0 ? (taxCents / (g * 100)) * 100 : 0,
    cliffGapEuros: partHaut > 0 ? Math.floor((partHaut * (tmiPct * 5 + 11)) / 10) / 100 : 0,
  };
}

/** CGI Art. 1647 D (LEGIARTI000054373077) — 2026 CFE minimum base & 6 step-cliffs (matches CFE.lean). */
export function calcCFE2026(caEuros: number, tauxMunicipalPct: number) {
  const ca = Math.max(0, Math.floor(caEuros));
  const tauxBps = Math.max(0, Math.round(tauxMunicipalPct * 100));
  const exempt = ca <= 5000;
  const baseMin = exempt ? 0 : 250;
  const baseMax =
    ca <= 5000 ? 0 :
    ca <= 10000 ? 597 :
    ca <= 32600 ? 1194 :
    ca <= 100000 ? 2509 :
    ca <= 250000 ? 4183 :
    ca <= 500000 ? 5974 : 7769;
  const trancheIdx =
    ca <= 5000 ? 0 : ca <= 10000 ? 1 : ca <= 32600 ? 2 :
    ca <= 100000 ? 3 : ca <= 250000 ? 4 : ca <= 500000 ? 5 : 6;
  const cfeMinEuros = Math.floor((baseMin * tauxBps) / 100) / 100;
  const cfeMaxEuros = Math.floor((baseMax * tauxBps) / 100) / 100;
  const nextThresholds = [5000, 10000, 32600, 100000, 250000, 500000];
  const nextCliff = nextThresholds.find((th) => ca <= th) ?? null;
  return {
    exempt,
    trancheIdx,
    baseMin,
    baseMax,
    cfeMinEuros,
    cfeMaxEuros,
    nextCliff,
  };
}

// ============================================================================
// 22. Salaire Brut -> Net -> Superbrut -> Net après IR + RGDU 2026 (CSS L241-13)
// Exact 1:1 parity with ImpotsLean.Rules.SalaireBrutNet
// ============================================================================
export const SMIC_REF_RGDU_2026 = 21877;
export const SEUIL_SORTIE_RGDU_2026 = 65629;

export function calcSalaireBrutNet2026(
  brutAnnuelEuros: number,
  estCadre: boolean,
  effectif50Plus: boolean,
  sit: SitIR = 'celib',
) {
  const b = Math.max(0, Math.round(brutAnnuelEuros));
  let rgduCoeffBps = 0;
  if (b < SEUIL_SORTIE_RGDU_2026) {
    const tDelta = effectif50Plus ? 3821 : 3781;
    const tMin = 200;
    if (b <= SMIC_REF_RGDU_2026) {
      rgduCoeffBps = tMin + tDelta;
    } else {
      const span = SEUIL_SORTIE_RGDU_2026 - SMIC_REF_RGDU_2026;
      const rem = SEUIL_SORTIE_RGDU_2026 - b;
      const quad = Math.floor((tDelta * rem * rem) / (span * span));
      rgduCoeffBps = tMin + quad;
    }
  }
  const rgduReductionCents = Math.floor((b * rgduCoeffBps) / 100);
  const tauxPatBps = effectif50Plus ? 4240 : 4200;
  const chargesPatAvantCents = Math.floor((b * tauxPatBps) / 100);
  const chargesPatNetCents = Math.max(0, chargesPatAvantCents - rgduReductionCents);
  const superbrutCents = b * 100 + chargesPatNetCents;
  const keepPct = estCadre ? 75 : 78;
  const netAvantIRCents = b * keepPct;
  const chargesSalCents = b * 100 - netAvantIRCents;
  const ir = calcIR2026(Math.floor(netAvantIRCents / 100), sit, 'metro', true);
  const irCents = ir.totalCents;
  const netApresIRCents = Math.max(0, netAvantIRCents - irCents);
  const coinFiscalPct = superbrutCents > 0 ? ((superbrutCents - netApresIRCents) / superbrutCents) * 100 : 0;

  return {
    brutEuros: b,
    rgduCoeffPct: rgduCoeffBps / 100,
    rgduCoeffBps,
    rgduReductionCents,
    rgduReductionEuros: rgduReductionCents / 100,
    chargesPatAvantEuros: chargesPatAvantCents / 100,
    chargesPatNetEuros: chargesPatNetCents / 100,
    superbrutCents,
    superbrutEuros: superbrutCents / 100,
    chargesSalEuros: chargesSalCents / 100,
    netAvantIRCents,
    netAvantIREuros: netAvantIRCents / 100,
    irCents,
    irEuros: irCents / 100,
    netApresIRCents,
    netApresIREuros: netApresIRCents / 100,
    netMensuelApresIR: netApresIRCents / 1200,
    coinFiscalPct,
    above3Smic: b >= SEUIL_SORTIE_RGDU_2026,
  };
}

// ============================================================================
// 23. Niches Fiscales & Plafonnement Global 10k / 18k € (CGI 200-0 A, 199 sexdecies, 200)
// Exact 1:1 parity with ImpotsLean.Rules.NichesFiscales
// ============================================================================
export function calcNichesFiscales2026(
  depDomEuros: number,
  nbEnfants: number,
  depGardeEuros: number,
  nbEnfantsGarde: number,
  autresNichesEuros: number,
  donColucheEuros: number,
  donGenEuros: number,
  rniEuros: number,
  avecOutreMerSofica: boolean,
) {
  const dDom = Math.max(0, Math.round(depDomEuros));
  const nEnf = Math.max(0, Math.round(nbEnfants));
  const dGarde = Math.max(0, Math.round(depGardeEuros));
  const nGarde = Math.max(0, Math.round(nbEnfantsGarde));
  const autresCents = Math.max(0, Math.round(autresNichesEuros * 100));
  const dCol = Math.max(0, Math.round(donColucheEuros));
  const dGen = Math.max(0, Math.round(donGenEuros));
  const rni = Math.max(0, Math.round(rniEuros));

  const plafondGlobalEuros = avecOutreMerSofica ? 18000 : 10000;
  const plafondDepDom = Math.min(15000, 12000 + nEnf * 1500);
  const creditDomCents = Math.min(dDom, plafondDepDom) * 50;
  const creditGardeCents = Math.min(dGarde, nGarde * 3500) * 50;
  const brutPlafonneCents = creditDomCents + creditGardeCents + autresCents;
  const capCents = plafondGlobalEuros * 100;
  const retenuPlafonneCents = Math.min(brutPlafonneCents, capCents);
  const ecreteCents = Math.max(0, brutPlafonneCents - retenuPlafonneCents);

  const part75 = Math.min(dCol, 1000);
  const colucheOverflow = dCol - part75;
  const cap20Pct = Math.floor((rni * 20) / 100);
  const part66 = Math.min(dGen + colucheOverflow, cap20Pct - Math.min(cap20Pct, part75));
  const reductionDonsCents = part75 * 75 + part66 * 66;
  const totalRetenuCents = retenuPlafonneCents + reductionDonsCents;

  return {
    plafondGlobalEuros,
    plafondDepDom,
    creditDomEuros: creditDomCents / 100,
    creditGardeEuros: creditGardeCents / 100,
    autresNichesEuros: autresCents / 100,
    brutPlafonneEuros: brutPlafonneCents / 100,
    retenuPlafonneEuros: retenuPlafonneCents / 100,
    ecreteEuros: ecreteCents / 100,
    reductionDonsEuros: reductionDonsCents / 100,
    totalRetenuCents,
    totalRetenuEuros: totalRetenuCents / 100,
    isCapped: ecreteCents > 0,
    part75Euros: part75,
    part66Euros: part66,
  };
}
