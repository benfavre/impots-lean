/**
 * 1:1 exact integer mirror of lean/ImpotsLean/World/RealEstateRegimes.lean.
 * Compares all 6 French 2026 rental investment tax regimes:
 * - Location Nue (Micro-Foncier 30% & Réel — 17.2% PS)
 * - LMNP (Micro-BIC 50% & Réel Amortissement — 18.6% LFSS 2026 PS + CGI 150 VB III reintegration)
 * - SCI à l'IS (15%/25% IS + depreciation recapture at resale with NO 22/30-year abatement)
 * - SCPI (French unfurnished rental transparency — 17.2% PS)
 */

export const PS_FONCIER_BPS = 1720; // 17.2% (unfurnished real estate preserved under LFSS 2026)
export const PS_LMNP_BPS = 1860;    // 18.6% (LFSS 2026 furnished BIC & capital)

export function taxNuMicro(rentEur: number, tmiBps: number): number {
  const taxable = Math.floor((Math.max(0, Math.floor(rentEur)) * 70) / 100);
  return Math.floor((taxable * (tmiBps + PS_FONCIER_BPS)) / 10000);
}

export function taxNuReel(rentEur: number, chargesEur: number, tmiBps: number): number {
  const taxable = Math.max(0, Math.floor(rentEur) - Math.floor(chargesEur));
  return Math.floor((taxable * (tmiBps + PS_FONCIER_BPS)) / 10000);
}

export function taxLmnpMicro(rentEur: number, tmiBps: number): number {
  const taxable = Math.floor((Math.max(0, Math.floor(rentEur)) * 50) / 100);
  return Math.floor((taxable * (tmiBps + PS_LMNP_BPS)) / 10000);
}

export function taxLmnpReel(rentEur: number, chargesEur: number, amortEur: number, tmiBps: number): number {
  const taxable = Math.max(0, Math.floor(rentEur) - Math.floor(chargesEur) - Math.floor(amortEur));
  return Math.floor((taxable * (tmiBps + PS_LMNP_BPS)) / 10000);
}

export function taxSciIsAnnual(rentEur: number, chargesEur: number, amortEur: number): number {
  const profit = Math.max(0, Math.floor(rentEur) - Math.floor(chargesEur) - Math.floor(amortEur));
  const low = Math.min(profit, 42500);
  const high = profit - low;
  return Math.floor((low * 1500) / 10000) + Math.floor((high * 2500) / 10000);
}

export function privateResaleTax(rawGainEur: number, reintegratedAmortEur: number, yearsHeld: number): number {
  const pv = Math.max(0, Math.floor(rawGainEur)) + Math.max(0, Math.floor(reintegratedAmortEur));
  const y = Math.max(0, Math.floor(yearsHeld));
  const abIr = y >= 22 ? 100 : y >= 6 ? (y - 5) * 6 : 0;
  const abPsBps =
    y >= 30 ? 10000 : y >= 23 ? 2800 + (y - 22) * 900 : y === 22 ? 2800 : y >= 6 ? (y - 5) * 165 : 0;
  const baseIr = Math.floor((pv * (100 - abIr)) / 100);
  const basePs = Math.floor((pv * (10000 - abPsBps)) / 10000);
  return Math.floor((baseIr * 1900) / 10000) + Math.floor((basePs * 1720) / 10000);
}

export function sciIsResaleTax(rawGainEur: number, cumulativeAmortEur: number): number {
  const taxableGain = Math.max(0, Math.floor(rawGainEur)) + Math.max(0, Math.floor(cumulativeAmortEur));
  const low = Math.min(taxableGain, 42500);
  const high = taxableGain - low;
  return Math.floor((low * 1500) / 10000) + Math.floor((high * 2500) / 10000);
}

export interface RealEstateRegimeRow {
  id: string;
  nameFr: string;
  nameEn: string;
  psLabel: string;
  annualTaxEur: number;
  cumulativeRentalTaxEur: number;
  resaleTaxEur: number;
  totalTaxEur: number;
  netTotalProfitEur: number;
  noteFr: string;
  noteEn: string;
}

export function compareRealEstateRegimes(params: {
  rentAnnualEur: number;
  chargesAnnualEur: number;
  amortAnnualEur: number;
  yearsHeld: number;
  rawGainAtResaleEur: number;
  tmiPct: number;
}): RealEstateRegimeRow[] {
  const { rentAnnualEur, chargesAnnualEur, amortAnnualEur, yearsHeld, rawGainAtResaleEur, tmiPct } = params;
  const tmiBps = Math.round(tmiPct * 100);
  const years = Math.max(1, Math.floor(yearsHeld));
  const grossCashBeforeTax = Math.max(0, (rentAnnualEur - chargesAnnualEur) * years + rawGainAtResaleEur);
  const cumAmort = amortAnnualEur * years;

  const nuMicroAnn = taxNuMicro(rentAnnualEur, tmiBps);
  const nuReelAnn = taxNuReel(rentAnnualEur, chargesAnnualEur, tmiBps);
  const lmnpMicroAnn = taxLmnpMicro(rentAnnualEur, tmiBps);
  const lmnpReelAnn = taxLmnpReel(rentAnnualEur, chargesAnnualEur, amortAnnualEur, tmiBps);
  const sciIsAnn = taxSciIsAnnual(rentAnnualEur, chargesAnnualEur, amortAnnualEur);

  const privResaleNoReint = privateResaleTax(rawGainAtResaleEur, 0, years);
  const lmnpReelResale = privateResaleTax(rawGainAtResaleEur, cumAmort, years);
  const sciIsResale = sciIsResaleTax(rawGainAtResaleEur, cumAmort);

  const mk = (
    id: string,
    nameFr: string,
    nameEn: string,
    psLabel: string,
    ann: number,
    resale: number,
    noteFr: string,
    noteEn: string,
  ): RealEstateRegimeRow => {
    const cumRent = ann * years;
    const totalTax = cumRent + resale;
    return {
      id,
      nameFr,
      nameEn,
      psLabel,
      annualTaxEur: ann,
      cumulativeRentalTaxEur: cumRent,
      resaleTaxEur: resale,
      totalTaxEur: totalTax,
      netTotalProfitEur: grossCashBeforeTax - totalTax,
      noteFr,
      noteEn,
    };
  };

  return [
    mk(
      'lmnp-reel',
      'LMNP Réel (Amortissement)',
      'LMNP Actual (Depreciation)',
      '18,6 % PS',
      lmnpReelAnn,
      lmnpReelResale,
      'Amortissement gomme l’impôt annuel, mais réintégré à la revente (CGI 150 VB III) — exonéré après 22/30 ans !',
      'Depreciation shields annual tax, recaptured on resale (CGI 150 VB III) — fully exempt after 22/30 yrs!',
    ),
    mk(
      'nu-reel',
      'Location Nue — Réel Foncier',
      'Unfurnished — Actual Expenses',
      '17,2 % PS',
      nuReelAnn,
      privResaleNoReint,
      'Conserve 17,2 % PS (LFSS 2026) · Aucune réintégration d’amortissement à la revente.',
      'Keeps 17.2% PS under LFSS 2026 · Zero depreciation recapture at resale.',
    ),
    mk(
      'lmnp-micro',
      'LMNP Micro-BIC (50 %)',
      'LMNP Micro-BIC (50% flat)',
      '18,6 % PS',
      lmnpMicroAnn,
      privResaleNoReint,
      'Abattement forfaitaire 50 % (longue durée ≤ 77 700 €) · Pas d’amortissement donc pas de réintégration.',
      '50% flat abatement (long-term ≤ €77.7k) · No depreciation recapture.',
    ),
    mk(
      'sci-is',
      'SCI à l’IS (15 % / 25 %)',
      'SCI Corporate Tax (15%/25%)',
      'IS société',
      sciIsAnn,
      sciIsResale,
      'Impôt annuel très bas pour capitaliser, MAIS revente lourdement taxée (plus-value pro sans abattement 22/30 ans).',
      'Low annual tax for compounding, BUT heavy resale tax (full recapture, zero 22/30-yr exemption).',
    ),
    mk(
      'nu-micro',
      'Location Nue — Micro-Foncier (30 %)',
      'Unfurnished — Micro-Foncier (30%)',
      '17,2 % PS',
      nuMicroAnn,
      privResaleNoReint,
      'Plafonné à 15 000 € de loyers bruts/an · Abattement forfaitaire de 30 %.',
      'Capped at €15,000 gross rent/yr · Flat 30% deduction.',
    ),
  ].sort((a, b) => b.netTotalProfitEur - a.netTotalProfitEur);
}
