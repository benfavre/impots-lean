/**
 * 100% client-side official French statistical benchmarks (INSEE / DGFiP / Observatoire des inégalités).
 * Zero network calls, zero telemetry — purely static reference distributions.
 *
 * Sources (indexed indicative 2026 repères):
 * - INSEE, « Les salaires dans le secteur privé » (EQTP net mensuel, D1–D9, P95, P99, médiane & moyenne)
 * - INSEE, ERFS / Revenus fiscaux et sociaux (niveau de vie mensuel par UC — échelle OCDE, seuil de pauvreté à 60 % de la médiane)
 * - Observatoire des inégalités, « Rapport sur les riches en France » (seuil de richesse = 2 × niveau de vie médian)
 * - INSEE, Enquête Histoire de vie et Patrimoine (patrimoine net total des ménages, D1–D9, P95, P99, médiane & moyenne)
 * - DGFiP, Statistiques IR (44,5 % de foyers fiscaux imposables ; concentration de l'IR sur D10 & P99)
 */

export interface PercentileResult {
  percentile: number; // 1..99
  topPct: number;     // 100 - percentile
  decile: number;     // 1..10 (D1..D10)
  median: number;
  mean: number;
  vsMedianPct: number; // e.g. +44 means 44% above median
  vsMeanPct: number;   // e.g. +18 means 18% above mean
  nextThreshold: { label: string; value: number; gap: number } | null;
  labelFr: string;
  labelEn: string;
}

export interface DecilePoint {
  code: string;
  percentile: number;
  value: number;
  noteFr?: string;
  noteEn?: string;
}

export interface LivingStandardTier {
  id: 'pauvrete' | 'modeste' | 'moyenneInf' | 'moyenneSup' | 'aise' | 'riche' | 'top1';
  labelFr: string;
  labelEn: string;
  minUcMonth: number;
  maxUcMonth: number | null;
  sharePopPct: string;
  tone: 'alert' | 'warn' | 'base' | 'blue' | 'good';
}

export const FRANCE_SALARY_MEDIAN = 2240;
export const FRANCE_SALARY_MEAN = 2735;

export const FRANCE_UC_POVERTY_60 = 1288;   // 60% of median living standard
export const FRANCE_UC_MEDIAN = 2147;       // Median disposable living standard / UC
export const FRANCE_UC_MEAN = 2465;         // Mean disposable living standard / UC
export const FRANCE_UC_RICH_2X = 4294;      // 2× median (Observatoire des inégalités)
export const FRANCE_UC_TOP1 = 8650;         // Top 1% living standard / UC

export const FRANCE_WEALTH_MEDIAN = 132000;
export const FRANCE_WEALTH_MEAN = 295000;
export const FRANCE_IFI_THRESHOLD = 1300000;

export const FRANCE_SALARY_DECILES: DecilePoint[] = [
  { code: 'D1', percentile: 10, value: 1480, noteFr: '~SMIC net mensuel', noteEn: '~French net minimum wage (SMIC)' },
  { code: 'D2', percentile: 20, value: 1680 },
  { code: 'D3', percentile: 30, value: 1850 },
  { code: 'D4', percentile: 40, value: 2040 },
  { code: 'D5', percentile: 50, value: 2240, noteFr: 'Salaire médian (50 % gagnent moins, 50 % plus)', noteEn: 'Median salary (50% earn less, 50% more)' },
  { code: 'D6', percentile: 60, value: 2490 },
  { code: 'D7', percentile: 70, value: 2840, noteFr: 'Au-dessus de la moyenne (2 735 €/m)', noteEn: 'Above national mean (€2,735/mo)' },
  { code: 'D8', percentile: 80, value: 3340, noteFr: 'Top 20 % des salariés', noteEn: 'Top 20% of employees' },
  { code: 'D9', percentile: 90, value: 4320, noteFr: 'Top 10 % des salariés', noteEn: 'Top 10% of employees' },
  { code: 'P95', percentile: 95, value: 5550, noteFr: 'Top 5 %', noteEn: 'Top 5%' },
  { code: 'P99', percentile: 99, value: 10400, noteFr: 'Top 1 %', noteEn: 'Top 1%' },
];

export const FRANCE_LIVING_STANDARD_DECILES: DecilePoint[] = [
  { code: 'D1', percentile: 10, value: 1140, noteFr: 'Sous le seuil de pauvreté (1 288 €)', noteEn: 'Below poverty line (€1,288)' },
  { code: 'D2', percentile: 20, value: 1440 },
  { code: 'D3', percentile: 30, value: 1690 },
  { code: 'D4', percentile: 40, value: 1920 },
  { code: 'D5', percentile: 50, value: 2147, noteFr: 'Niveau de vie médian France', noteEn: 'France median living standard' },
  { code: 'D6', percentile: 60, value: 2390 },
  { code: 'D7', percentile: 70, value: 2680, noteFr: 'Au-dessus de la moyenne (2 465 €)', noteEn: 'Above mean (€2,465)' },
  { code: 'D8', percentile: 80, value: 3060, noteFr: 'Catégorie aisée (Top 20 %)', noteEn: 'Affluent (Top 20%)' },
  { code: 'D9', percentile: 90, value: 3820, noteFr: 'Top 10 % niveau de vie', noteEn: 'Top 10% living standard' },
  { code: 'P93', percentile: 93, value: 4294, noteFr: 'Seuil de richesse (2 × médiane)', noteEn: 'Wealthy threshold (2× median)' },
  { code: 'P99', percentile: 99, value: 8650, noteFr: 'Top 1 % niveau de vie', noteEn: 'Top 1% living standard' },
];

export const FRANCE_WEALTH_DECILES: DecilePoint[] = [
  { code: 'D1', percentile: 10, value: 4500, noteFr: 'Épargne de précaution uniquement', noteEn: 'Basic cash savings only' },
  { code: 'D2', percentile: 20, value: 18500 },
  { code: 'D3', percentile: 30, value: 44000 },
  { code: 'D4', percentile: 40, value: 85000 },
  { code: 'D5', percentile: 50, value: 132000, noteFr: 'Patrimoine net médian des ménages', noteEn: 'Median household net wealth' },
  { code: 'D6', percentile: 60, value: 195000 },
  { code: 'D7', percentile: 70, value: 278000 },
  { code: 'D8', percentile: 80, value: 392000, noteFr: 'Au-dessus de la moyenne (295 k€)', noteEn: 'Above mean (€295k)' },
  { code: 'D9', percentile: 90, value: 630000, noteFr: 'Top 10 % patrimoine net', noteEn: 'Top 10% net wealth' },
  { code: 'P95', percentile: 95, value: 980000, noteFr: 'Top 5 % (~1 M€)', noteEn: 'Top 5% (~€1M)' },
  { code: 'P99', percentile: 99, value: 2300000, noteFr: 'Top 1 % (au-delà du seuil IFI 1,3 M€)', noteEn: 'Top 1% (above €1.3M IFI threshold)' },
];

export const FRANCE_LIVING_STANDARD_TIERS: LivingStandardTier[] = [
  { id: 'pauvrete', labelFr: 'Sous le seuil de pauvreté', labelEn: 'Below poverty line (60% median)', minUcMonth: 0, maxUcMonth: 1288, sharePopPct: '~14,4 %', tone: 'alert' },
  { id: 'modeste', labelFr: 'Catégorie modeste', labelEn: 'Modest income (D2–D3)', minUcMonth: 1288, maxUcMonth: 1690, sharePopPct: '~16 %', tone: 'warn' },
  { id: 'moyenneInf', labelFr: 'Classe moyenne inférieure', labelEn: 'Lower middle class (D4–D5)', minUcMonth: 1690, maxUcMonth: 2147, sharePopPct: '~20 %', tone: 'base' },
  { id: 'moyenneSup', labelFr: 'Classe moyenne supérieure', labelEn: 'Upper middle class (D6–D7)', minUcMonth: 2147, maxUcMonth: 3060, sharePopPct: '~30 %', tone: 'blue' },
  { id: 'aise', labelFr: 'Catégorie aisée', labelEn: 'Affluent (D8–D9)', minUcMonth: 3060, maxUcMonth: 4294, sharePopPct: '~13 %', tone: 'blue' },
  { id: 'riche', labelFr: 'Au-dessus du seuil de richesse', labelEn: 'Wealthy (> 2× median)', minUcMonth: 4294, maxUcMonth: 8650, sharePopPct: '~6 %', tone: 'good' },
  { id: 'top1', labelFr: 'Très hauts revenus (Top 1 %)', labelEn: 'Top 1% incomes', minUcMonth: 8650, maxUcMonth: null, sharePopPct: '1 %', tone: 'good' },
];

export const FRANCE_HOUSEHOLD_THRESHOLDS = [
  { labelFr: 'Personne seule', labelEn: 'Single adult', uc: 1.0 },
  { labelFr: 'Parent isolé + 1 enfant (< 14 ans)', labelEn: 'Single parent + 1 child (< 14)', uc: 1.3 },
  { labelFr: 'Couple sans enfant', labelEn: 'Couple, no children', uc: 1.5 },
  { labelFr: 'Couple + 1 enfant (< 14 ans)', labelEn: 'Couple + 1 child (< 14)', uc: 1.8 },
  { labelFr: 'Couple + 2 enfants (< 14 ans)', labelEn: 'Couple + 2 children (< 14)', uc: 2.1 },
  { labelFr: 'Couple + 2 ados (≥ 14 ans)', labelEn: 'Couple + 2 teens (≥ 14)', uc: 2.5 },
];

export const FRANCE_IR_CONCENTRATION = [
  { groupFr: '55,5 % des foyers (les moins aisés)', groupEn: 'Bottom 55.5% of households', shareTaxPct: '0 %', noteFr: 'Non imposables à l’IR (décote & tranche 0 %)', noteEn: 'Pay €0 income tax' },
  { groupFr: '34,5 % suivants (D6 à D9)', groupEn: 'Next 34.5% (D6–D9)', shareTaxPct: '~30 %', noteFr: 'Taux effectif moyen 2 % à 11 %', noteEn: 'Effective IR rate 2%–11%' },
  { groupFr: 'Top 10 % des foyers (D10)', groupEn: 'Top 10% households (D10)', shareTaxPct: '~70 %', noteFr: 'Concentrent les deux tiers de l’impôt sur le revenu', noteEn: 'Pay ~70% of all income tax' },
  { groupFr: 'Top 1 % des foyers (P99)', groupEn: 'Top 1% households (P99)', shareTaxPct: '~31 %', noteFr: 'Inclut CEHR (3–4 %) et CDHR 20 %', noteEn: 'Includes CEHR & 20% CDHR' },
];

interface Anchor {
  p: number;
  v: number;
  code?: string;
}

const SALARY_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  ...FRANCE_SALARY_DECILES.map((d) => ({ p: d.percentile, v: d.value, code: d.code })),
  { p: 100, v: 25000 },
];

const UC_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  ...FRANCE_LIVING_STANDARD_DECILES.map((d) => ({ p: d.percentile, v: d.value, code: d.code })),
  { p: 100, v: 24000 },
];

const WEALTH_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  ...FRANCE_WEALTH_DECILES.map((d) => ({ p: d.percentile, v: d.value, code: d.code })),
  { p: 100, v: 8000000 },
];

const EFFECTIVE_IR_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  { p: 55, v: 0 },
  { p: 60, v: 1.5, code: 'D6' },
  { p: 70, v: 4.2, code: 'D7' },
  { p: 80, v: 7.5, code: 'D8' },
  { p: 90, v: 12.8, code: 'D9' },
  { p: 95, v: 18.0, code: 'P95' },
  { p: 99, v: 29.5, code: 'P99' },
  { p: 100, v: 45.0 },
];

function interpolatePercentile(value: number, anchors: Anchor[]): number {
  const v = Math.max(0, value);
  if (v <= anchors[0].v) return 1;
  for (let i = 1; i < anchors.length; i++) {
    const prev = anchors[i - 1];
    const curr = anchors[i];
    if (v <= curr.v) {
      if (curr.v === prev.v) return Math.max(1, Math.min(99, Math.round(curr.p)));
      const ratio = (v - prev.v) / (curr.v - prev.v);
      return Math.max(1, Math.min(99, Math.round(prev.p + ratio * (curr.p - prev.p))));
    }
  }
  return 99;
}

function findNextThreshold(value: number, anchors: Anchor[]): { label: string; value: number; gap: number } | null {
  for (const a of anchors) {
    if (a.code && a.v > value) {
      return { label: a.code, value: a.v, gap: Math.round(a.v - value) };
    }
  }
  return null;
}

function buildResult(value: number, anchors: Anchor[], median: number, mean: number): PercentileResult {
  const percentile = interpolatePercentile(value, anchors);
  const topPct = Math.max(1, 100 - percentile);
  const decile = Math.min(10, Math.max(1, Math.floor(percentile / 10) + 1));
  const vsMedianPct = median > 0 ? Math.round(((value - median) / median) * 100) : 0;
  const vsMeanPct = mean > 0 ? Math.round(((value - mean) / mean) * 100) : 0;
  const nextThreshold = findNextThreshold(value, anchors);
  const labelFr = percentile >= 50
    ? `Top ${topPct}\u202f% · Décile D${decile}`
    : `Décile D${decile} · Au-dessus de ${percentile}\u202f%`;
  const labelEn = percentile >= 50
    ? `Top ${topPct}% · Decile D${decile}`
    : `Decile D${decile} · Above ${percentile}%`;
  return { percentile, topPct, decile, median, mean, vsMedianPct, vsMeanPct, nextThreshold, labelFr, labelEn };
}

/**
 * OECD-modified equivalence scale (INSEE standard):
 * 1.0 for first adult + 0.5 for second adult + 0.3 per child (< 14 yrs assumed by default).
 */
export function computeOecdUc(adults: number, children: number): number {
  const a = Math.max(1, Math.round(adults));
  const c = Math.max(0, Math.round(children));
  return Number((1 + (a - 1) * 0.5 + c * 0.3).toFixed(2));
}

export function classifyLivingStandardTier(monthlyPerUc: number): LivingStandardTier {
  const v = Math.max(0, monthlyPerUc);
  for (const tier of FRANCE_LIVING_STANDARD_TIERS) {
    if (tier.maxUcMonth === null || v < tier.maxUcMonth) return tier;
  }
  return FRANCE_LIVING_STANDARD_TIERS[FRANCE_LIVING_STANDARD_TIERS.length - 1];
}

export interface FranceBenchmarkSummary {
  salaryNetMonthly: PercentileResult;
  livingStandard: PercentileResult & {
    uc: number;
    monthlyPerUc: number;
    tier: LivingStandardTier;
    povertyRatio: number; // e.g. 2.1× poverty threshold
    richGapMonthlyUc: number; // >0 means below rich threshold, <=0 means above
  };
  effectiveIrRate: PercentileResult & { isTaxable: boolean };
  netWealth: PercentileResult | null;
  sourceFr: string;
  sourceEn: string;
}

export function computeFranceBenchmarks2026(input: {
  netMonthlyBeforeIr: number;
  netMonthlyAfterIr?: number;
  effectiveIrPct: number;
  netWealthTotal: number;
  adults?: number;
  children?: number;
}): FranceBenchmarkSummary {
  const salaryNetMonthly = buildResult(
    input.netMonthlyBeforeIr,
    SALARY_ANCHORS,
    FRANCE_SALARY_MEDIAN,
    FRANCE_SALARY_MEAN,
  );

  const uc = computeOecdUc(input.adults ?? 1, input.children ?? 0);
  const netDispMonth = input.netMonthlyAfterIr ?? input.netMonthlyBeforeIr * (1 - Math.max(0, input.effectiveIrPct) / 100);
  const monthlyPerUc = Math.round(netDispMonth / uc);
  const ucRes = buildResult(monthlyPerUc, UC_ANCHORS, FRANCE_UC_MEDIAN, FRANCE_UC_MEAN);
  const tier = classifyLivingStandardTier(monthlyPerUc);
  const povertyRatio = Number((monthlyPerUc / FRANCE_UC_POVERTY_60).toFixed(2));
  const richGapMonthlyUc = Math.round(FRANCE_UC_RICH_2X - monthlyPerUc);

  const isTaxable = input.effectiveIrPct > 0.05;
  const irRaw = isTaxable
    ? buildResult(input.effectiveIrPct, EFFECTIVE_IR_ANCHORS, 0, 8.4)
    : {
        percentile: 55,
        topPct: 45,
        decile: 5,
        median: 0,
        mean: 8.4,
        vsMedianPct: 0,
        vsMeanPct: -100,
        nextThreshold: { label: 'D6', value: 1.5, gap: 2 },
        labelFr: 'Non imposable (comme 55,5\u202f% des foyers)',
        labelEn: '0% IR (like 55.5% of French households)',
      };

  const netWealth = input.netWealthTotal > 0
    ? buildResult(input.netWealthTotal, WEALTH_ANCHORS, FRANCE_WEALTH_MEDIAN, FRANCE_WEALTH_MEAN)
    : null;

  return {
    salaryNetMonthly,
    livingStandard: {
      ...ucRes,
      uc,
      monthlyPerUc,
      tier,
      povertyRatio,
      richGapMonthlyUc,
    },
    effectiveIrRate: { ...irRaw, isTaxable },
    netWealth,
    sourceFr: 'Repères INSEE (salaires EQTP, niveaux de vie ERFS, patrimoine), DGFiP (IR) & Observatoire des inégalités · 100\u202f% local',
    sourceEn: 'INSEE (EQTP wages, ERFS living standards, wealth), DGFiP (IR) & Observatoire des inégalités · 100% local',
  };
}
