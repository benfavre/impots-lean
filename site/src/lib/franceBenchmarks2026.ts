/**
 * 100% client-side official French statistical benchmarks (INSEE / DGFiP).
 * Zero network calls, zero telemetry — purely static reference distributions.
 *
 * Sources:
 * - INSEE, « Les salaires dans le secteur privé en 2023 » (Insee Première n°2018, EQTP net mensuel,
 *   actualisé IPC 2024–2026 ~+4 % pour repères 2026 indicatifs)
 * - DGFiP, Brochure pratique / Statistiques IR (44,5 % de foyers fiscaux imposables en France)
 * - INSEE, Enquête Histoire de vie et Patrimoine (patrimoine net des ménages en France, déciles D1–D9)
 */

export interface PercentileResult {
  percentile: number; // 1..99 (e.g. 72 means higher than 72% of reference population)
  topPct: number;     // 100 - percentile (e.g. 28 means Top 28%)
  decile: number;     // 1..10 (D1..D10)
  median: number;
  labelFr: string;
  labelEn: string;
}

interface Anchor {
  p: number; // percentile 0..100
  v: number; // value in euros or %
}

// Monthly net salary (EQTP, France private sector, indexed indicative 2026)
const SALARY_NET_MONTH_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  { p: 10, v: 1480 },  // D1 (~SMIC net)
  { p: 20, v: 1680 },  // D2
  { p: 30, v: 1850 },  // D3
  { p: 40, v: 2040 },  // D4
  { p: 50, v: 2240 },  // Median (D5)
  { p: 60, v: 2490 },  // D6
  { p: 70, v: 2840 },  // D7
  { p: 80, v: 3340 },  // D8
  { p: 90, v: 4320 },  // D9
  { p: 95, v: 5550 },  // P95
  { p: 99, v: 10400 }, // P99
  { p: 100, v: 25000 },
];

// Household net wealth (INSEE Enquête Patrimoine — patrimoine net total ménages)
const NET_WEALTH_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  { p: 10, v: 4500 },
  { p: 20, v: 18500 },
  { p: 30, v: 44000 },
  { p: 40, v: 85000 },
  { p: 50, v: 132000 }, // Median
  { p: 60, v: 195000 },
  { p: 70, v: 278000 },
  { p: 80, v: 392000 },
  { p: 90, v: 630000 },
  { p: 95, v: 980000 },
  { p: 99, v: 2300000 },
  { p: 100, v: 8000000 },
];

// Effective income tax rate (IR / revenu net avant IR, France foyers fiscaux — 55.5% pay 0% IR)
const EFFECTIVE_IR_ANCHORS: Anchor[] = [
  { p: 0, v: 0 },
  { p: 55, v: 0 },
  { p: 60, v: 1.5 },
  { p: 70, v: 4.2 },
  { p: 80, v: 7.5 },
  { p: 90, v: 12.8 },
  { p: 95, v: 18.0 },
  { p: 99, v: 29.5 },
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
      const raw = prev.p + ratio * (curr.p - prev.p);
      return Math.max(1, Math.min(99, Math.round(raw)));
    }
  }
  return 99;
}

function buildResult(value: number, anchors: Anchor[], median: number): PercentileResult {
  const percentile = interpolatePercentile(value, anchors);
  const topPct = Math.max(1, 100 - percentile);
  const decile = Math.min(10, Math.max(1, Math.floor(percentile / 10) + 1));
  const labelFr = percentile >= 50
    ? `Top ${topPct}\u202f% · Décile D${decile}`
    : `Décile D${decile} · Au-dessus de ${percentile}\u202f%`;
  const labelEn = percentile >= 50
    ? `Top ${topPct}% · Decile D${decile}`
    : `Decile D${decile} · Above ${percentile}%`;
  return { percentile, topPct, decile, median, labelFr, labelEn };
}

export interface FranceBenchmarkSummary {
  salaryNetMonthly: PercentileResult;
  effectiveIrRate: PercentileResult & { isTaxable: boolean };
  netWealth: PercentileResult | null;
  sourceFr: string;
  sourceEn: string;
}

export function computeFranceBenchmarks2026(input: {
  netMonthlyBeforeIr: number;
  effectiveIrPct: number;
  netWealthTotal: number;
}): FranceBenchmarkSummary {
  const salaryNetMonthly = buildResult(input.netMonthlyBeforeIr, SALARY_NET_MONTH_ANCHORS, 2240);

  const isTaxable = input.effectiveIrPct > 0.05;
  const irRaw = isTaxable
    ? buildResult(input.effectiveIrPct, EFFECTIVE_IR_ANCHORS, 0)
    : {
        percentile: 55,
        topPct: 45,
        decile: 5,
        median: 0,
        labelFr: 'Non imposable (comme 55,5\u202f% des foyers)',
        labelEn: '0% IR (like 55.5% of French households)',
      };

  const netWealth = input.netWealthTotal > 0
    ? buildResult(input.netWealthTotal, NET_WEALTH_ANCHORS, 132000)
    : null;

  return {
    salaryNetMonthly,
    effectiveIrRate: { ...irRaw, isTaxable },
    netWealth,
    sourceFr: 'Repères INSEE (salaires EQTP & patrimoine ménages) & DGFiP (44,5\u202f% de foyers imposables) · Calculé 100\u202f% localement',
    sourceEn: 'INSEE (EQTP wages & household wealth) & DGFiP benchmarks (44.5% IR-paying households) · 100% local',
  };
}
