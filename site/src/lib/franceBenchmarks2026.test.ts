import { describe, expect, test } from 'bun:test';
import { computeFranceBenchmarks2026 } from './franceBenchmarks2026';

describe('INSEE / DGFiP Official France 2026 Benchmarks (100% Local)', () => {
  test('Positions median net salary near D5/50th percentile and marks 0% IR households accurately', () => {
    const res = computeFranceBenchmarks2026({
      netMonthlyBeforeIr: 2240,
      effectiveIrPct: 0,
      netWealthTotal: 0,
    });
    expect(res.salaryNetMonthly.percentile).toBe(50);
    expect(res.effectiveIrRate.isTaxable).toBe(false);
    expect(res.netWealth).toBeNull();
  });

  test('Positions high salary & substantial wealth in upper deciles', () => {
    const res = computeFranceBenchmarks2026({
      netMonthlyBeforeIr: 4500,
      effectiveIrPct: 14.5,
      netWealthTotal: 420000,
    });
    expect(res.salaryNetMonthly.percentile).toBeGreaterThanOrEqual(90);
    expect(res.salaryNetMonthly.topPct).toBeLessThanOrEqual(10);
    expect(res.effectiveIrRate.isTaxable).toBe(true);
    expect(res.effectiveIrRate.percentile).toBeGreaterThanOrEqual(90);
    expect(res.netWealth).not.toBeNull();
    expect(res.netWealth!.percentile).toBeGreaterThanOrEqual(80);
  });
});
