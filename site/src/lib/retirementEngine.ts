/**
 * 2026 French Retirement Pension (CNAV + Agirc-Arrco) & CSG Retraités 4-Tier Cliff Engine
 * Exact 1:1 integer mirror of lean/ImpotsLean/Rules/Retirement2026.lean (CSS Art. L136-8 III, L351-1).
 */

export const PASS_2026_EUR = 48060;
export const FULL_RATE_QUARTERS = 172;
export const AGIRC_ARRCO_POINT_VALUE_2026 = 1.4386; // € per point (revalued Nov 2025/2026)
export const AGIRC_ARRCO_REF_SALARY_2026 = 20.1877; // € purchase price per point

export interface CsgThresholdTier {
  id: 'exempt' | 'reduced' | 'medium' | 'normal';
  rateBps: number; // combined CSG + CRDS + CASA in basis points (10000 = 100%)
  csgPct: number;
  crdsPct: number;
  casaPct: number;
  maxRfrSingle: number; // inclusive upper bound (Infinity for top tier)
  maxRfrCouple: number; // inclusive upper bound for 2 parts
}

/**
 * 2026 CSG + CRDS + CASA tiers on retirement pensions (Metropolitan France, CSS L136-8 III).
 * Single (1 part): ≤ 12,817 € (0%), ≤ 16,755 € (4.3%), ≤ 26,002 € (7.4%), > 26,002 € (9.1%).
 * Couple (2 parts): ≤ 19,661 € (0%), ≤ 25,702 € (4.3%), ≤ 39,885 € (7.4%), > 39,885 € (9.1%).
 */
export const CSG_RETRAITE_TIERS_2026: readonly CsgThresholdTier[] = [
  { id: 'exempt', rateBps: 0, csgPct: 0.0, crdsPct: 0.0, casaPct: 0.0, maxRfrSingle: 12817, maxRfrCouple: 19661 },
  { id: 'reduced', rateBps: 430, csgPct: 3.8, crdsPct: 0.5, casaPct: 0.0, maxRfrSingle: 16755, maxRfrCouple: 25702 },
  { id: 'medium', rateBps: 740, csgPct: 6.6, crdsPct: 0.5, casaPct: 0.3, maxRfrSingle: 26002, maxRfrCouple: 39885 },
  { id: 'normal', rateBps: 910, csgPct: 8.3, crdsPct: 0.5, casaPct: 0.3, maxRfrSingle: Infinity, maxRfrCouple: Infinity },
] as const;

/** Exact mirror of `ImpotsLean.Rules.Retirement2026.csgRetraiteRateBpsSingle`. */
export function csgRetraiteRateBpsSingle(rfrEur: number): number {
  const r = Math.max(0, Math.floor(rfrEur));
  if (r <= 12817) return 0;
  if (r <= 16755) return 430;
  if (r <= 26002) return 740;
  return 910;
}

/** Couple (2 parts) CSG + CRDS + CASA rate in basis points. */
export function csgRetraiteRateBpsCouple(rfrEur: number): number {
  const r = Math.max(0, Math.floor(rfrEur));
  if (r <= 19661) return 0;
  if (r <= 25702) return 430;
  if (r <= 39885) return 740;
  return 910;
}

/** Exact mirror of `ImpotsLean.Rules.Retirement2026.csgRetraiteLevySingle`. */
export function csgRetraiteLevySingle(grossPensionEur: number, rfrEur: number): number {
  const g = Math.max(0, Math.floor(grossPensionEur));
  return Math.floor((g * csgRetraiteRateBpsSingle(rfrEur)) / 10000);
}

/** Exact mirror of `ImpotsLean.Rules.Retirement2026.cnavRatePer100k` (50000 = 50.000%, floor 37500 = 37.500%). */
export function cnavRatePer100k(missingQuarters: number): number {
  const m = Math.min(Math.max(0, Math.floor(missingQuarters)), 20);
  return 50000 - m * 625;
}

/** Exact mirror of `ImpotsLean.Rules.Retirement2026.cnavAnnualPension`. */
export function cnavAnnualPension(
  samEur: number,
  validatedQuarters: number,
  missingQuarters: number,
  extraSurcoteQuarters: number,
): number {
  const cappedSam = Math.min(Math.max(0, Math.floor(samEur)), PASS_2026_EUR);
  const rate100k = cnavRatePer100k(missingQuarters);
  const qCapped = Math.min(Math.max(0, Math.floor(validatedQuarters)), FULL_RATE_QUARTERS);
  const base = Math.floor((Math.floor((cappedSam * rate100k) / 100000) * qCapped) / FULL_RATE_QUARTERS);
  const surcoteBps = Math.max(0, Math.floor(extraSurcoteQuarters)) * 125;
  return base + Math.floor((base * surcoteBps) / 10000);
}

export interface RetirementSimulationInput {
  /** Average annual gross salary over 25 best years (SAM, €) */
  samEur: number;
  /** Final gross annual salary before retirement (€) for replacement rate */
  lastSalaryGrossEur: number;
  /** Validated quarters at liquidation (typically 80–188) */
  validatedQuarters: number;
  /** Liquidation age (62–67; 67 = automatic full rate regardless of quarters) */
  retirementAge: number;
  /** Household status for CSG Retraités RFR thresholds */
  household: 'single' | 'couple';
  /** Reference Tax Income (RFR N-2, €) used for CSG Retraités tier */
  rfrEur: number;
  /** Years until retirement (for PER/PEA savings gap plan, 1–40) */
  yearsToRetirement: number;
  /** Target monthly net income ratio (e.g. 0.75 = 75% of pre-retirement net) */
  targetReplacementPct: number;
}

export interface RetirementSimulationResult {
  cnavAnnualGross: number;
  agircArrcoAnnualGross: number;
  totalAnnualGross: number;
  totalMonthlyGross: number;
  missingQuartersForRate: number;
  surcoteQuarters: number;
  cnavRatePct: number;
  csgTier: CsgThresholdTier;
  csgRatePct: number;
  annualSocialLevy: number;
  totalAnnualNetBeforeIr: number;
  totalMonthlyNetBeforeIr: number;
  /** Pre-retirement estimated monthly net salary (~77% of gross) */
  activeMonthlyNetEst: number;
  /** Net replacement rate (%) */
  replacementRatePct: number;
  /** Distance in € of RFR to the next CSG cliff (null if already in top 9.1% tier) */
  distanceToNextCliffEur: number | null;
  /** Next cliff threshold RFR (€) */
  nextCliffThresholdEur: number | null;
  /** Exact annual € social levy jump if crossing the next cliff by +1 € */
  nextCliffJumpEur: number;
  /** Monthly income gap to reach targetReplacementPct */
  monthlyGapEur: number;
  /** Capital needed at retirement (4% safe withdrawal / 25x annual gap) */
  capitalNeededEur: number;
  /** Required monthly savings into PER/PEA at 5% real return to bridge the gap */
  monthlySavingsNeededEur: number;
}

/**
 * Full 2026 French private-sector pension simulation (CNAV + Agirc-Arrco + CSG Retraités + PER/PEA gap).
 */
export function simulateRetirement2026(input: RetirementSimulationInput): RetirementSimulationResult {
  const sam = Math.max(0, Math.round(input.samEur));
  const lastGross = Math.max(1, Math.round(input.lastSalaryGrossEur));
  const q = Math.max(0, Math.round(input.validatedQuarters));
  const age = Math.min(70, Math.max(62, Math.round(input.retirementAge)));

  // Automatic full rate at age 67; otherwise missing quarters is min(172 - q, (67 - age) * 4)
  const missingByQuarters = Math.max(0, FULL_RATE_QUARTERS - q);
  const missingByAge = Math.max(0, (67 - age) * 4);
  const missingQuartersForRate = age >= 67 ? 0 : Math.min(missingByQuarters, missingByAge);

  // Surcote: quarters worked past both legal age 64 AND 172 quarters
  const quartersPast64 = Math.max(0, (age - 64) * 4);
  const surcoteQuarters = missingQuartersForRate === 0 ? Math.min(Math.max(0, q - FULL_RATE_QUARTERS), quartersPast64) : 0;

  const cnavAnnualGross = cnavAnnualPension(sam, q, missingQuartersForRate, surcoteQuarters);
  const cnavRatePct = cnavRatePer100k(missingQuartersForRate) / 1000;

  // Agirc-Arrco points estimation (2026 Tranche 1 = 6.20% up to PASS, Tranche 2 = 17.00% from 1× to 8× PASS)
  const careerYears = Math.min(45, q / 4);
  const t1Salary = Math.min(sam, PASS_2026_EUR);
  const t2Salary = Math.min(Math.max(0, sam - PASS_2026_EUR), PASS_2026_EUR * 7);
  const annualContribPoints = (t1Salary * 0.062 + t2Salary * 0.17) / AGIRC_ARRCO_REF_SALARY_2026;
  const totalPoints = annualContribPoints * careerYears;
  // Permanent Agirc-Arrco abattement when missing quarters (approx -1% per missing quarter up to 12, then -1.25%)
  const aaCoeff =
    missingQuartersForRate === 0
      ? 1
      : Math.max(0.78, 1 - Math.min(missingQuartersForRate, 12) * 0.01 - Math.max(0, missingQuartersForRate - 12) * 0.0125);
  const agircArrcoAnnualGross = Math.round(totalPoints * AGIRC_ARRCO_POINT_VALUE_2026 * aaCoeff);

  const totalAnnualGross = cnavAnnualGross + agircArrcoAnnualGross;
  const totalMonthlyGross = Math.round(totalAnnualGross / 12);

  // CSG Retraités tier lookup
  const rfr = Math.max(0, Math.round(input.rfrEur));
  const rateBps = input.household === 'couple' ? csgRetraiteRateBpsCouple(rfr) : csgRetraiteRateBpsSingle(rfr);
  const tierIdx = CSG_RETRAITE_TIERS_2026.findIndex((t) => t.rateBps === rateBps);
  const csgTier = CSG_RETRAITE_TIERS_2026[tierIdx >= 0 ? tierIdx : 3];
  const annualSocialLevy = Math.floor((totalAnnualGross * rateBps) / 10000);
  const totalAnnualNetBeforeIr = Math.max(0, totalAnnualGross - annualSocialLevy);
  const totalMonthlyNetBeforeIr = Math.round(totalAnnualNetBeforeIr / 12);

  // Next CSG cliff calculation
  let distanceToNextCliffEur: number | null = null;
  let nextCliffThresholdEur: number | null = null;
  let nextCliffJumpEur = 0;
  if (tierIdx >= 0 && tierIdx < CSG_RETRAITE_TIERS_2026.length - 1) {
    const bound = input.household === 'couple' ? csgTier.maxRfrCouple : csgTier.maxRfrSingle;
    const nextTier = CSG_RETRAITE_TIERS_2026[tierIdx + 1];
    nextCliffThresholdEur = bound + 1;
    distanceToNextCliffEur = Math.max(0, bound + 1 - rfr);
    const levyAtBound = Math.floor((totalAnnualGross * csgTier.rateBps) / 10000);
    const levyAfterBound = Math.floor((totalAnnualGross * nextTier.rateBps) / 10000);
    nextCliffJumpEur = levyAfterBound - levyAtBound;
  }

  // Replacement rate & savings gap
  const activeMonthlyNetEst = Math.round((lastGross * 0.77) / 12);
  const replacementRatePct = activeMonthlyNetEst > 0 ? Math.round((totalMonthlyNetBeforeIr / activeMonthlyNetEst) * 1000) / 10 : 0;

  const targetMonthlyNet = Math.round(activeMonthlyNetEst * (input.targetReplacementPct / 100));
  const monthlyGapEur = Math.max(0, targetMonthlyNet - totalMonthlyNetBeforeIr);
  // 25x annual gap (4% real withdrawal rate over 25–30 yrs)
  const capitalNeededEur = monthlyGapEur * 12 * 25;
  const years = Math.max(1, Math.min(45, Math.round(input.yearsToRetirement)));
  const rMonthly = 0.05 / 12; // 5% real annual return (global equity ETF inside PEA/PER)
  const nMonths = years * 12;
  const fvFactor = (Math.pow(1 + rMonthly, nMonths) - 1) / rMonthly;
  const monthlySavingsNeededEur = capitalNeededEur > 0 ? Math.round(capitalNeededEur / fvFactor) : 0;

  return {
    cnavAnnualGross,
    agircArrcoAnnualGross,
    totalAnnualGross,
    totalMonthlyGross,
    missingQuartersForRate,
    surcoteQuarters,
    cnavRatePct,
    csgTier,
    csgRatePct: rateBps / 100,
    annualSocialLevy,
    totalAnnualNetBeforeIr,
    totalMonthlyNetBeforeIr,
    activeMonthlyNetEst,
    replacementRatePct,
    distanceToNextCliffEur,
    nextCliffThresholdEur,
    nextCliffJumpEur,
    monthlyGapEur,
    capitalNeededEur,
    monthlySavingsNeededEur,
  };
}
