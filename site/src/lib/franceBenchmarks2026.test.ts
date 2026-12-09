import { describe, expect, test } from 'bun:test';
import {
  classifyLivingStandardTier,
  computeFranceBenchmarks2026,
  computeOecdUc,
  FRANCE_SALARY_MEAN,
  FRANCE_SALARY_MEDIAN,
  FRANCE_UC_POVERTY_60,
  FRANCE_UC_RICH_2X,
} from './franceBenchmarks2026';

describe('INSEE / DGFiP Official France 2026 Benchmarks (100% Local)', () => {
  test('Positions median net salary at D5/50th percentile with exact median vs mean deltas', () => {
    const res = computeFranceBenchmarks2026({
      netMonthlyBeforeIr: FRANCE_SALARY_MEDIAN,
      effectiveIrPct: 0,
      netWealthTotal: 0,
    });
    expect(res.salaryNetMonthly.percentile).toBe(50);
    expect(res.salaryNetMonthly.vsMedianPct).toBe(0);
    expect(res.salaryNetMonthly.vsMeanPct).toBeLessThan(0);
    expect(res.salaryNetMonthly.mean).toBe(FRANCE_SALARY_MEAN);
    expect(res.effectiveIrRate.isTaxable).toBe(false);
    expect(res.netWealth).toBeNull();
  });

  test('Computes OECD equivalence units (UC) and classifies poverty, middle, affluent & wealthy tiers', () => {
    expect(computeOecdUc(1, 0)).toBe(1.0);
    expect(computeOecdUc(2, 0)).toBe(1.5);
    expect(computeOecdUc(2, 2)).toBe(2.1);

    expect(classifyLivingStandardTier(FRANCE_UC_POVERTY_60 - 100).id).toBe('pauvrete');
    expect(classifyLivingStandardTier(2000).id).toBe('moyenneInf');
    expect(classifyLivingStandardTier(2500).id).toBe('moyenneSup');
    expect(classifyLivingStandardTier(3600).id).toBe('aise');
    expect(classifyLivingStandardTier(FRANCE_UC_RICH_2X + 500).id).toBe('riche');
    expect(classifyLivingStandardTier(9500).id).toBe('top1');
  });

  test('Positions high salary & substantial wealth in upper deciles with next-decile gap', () => {
    const res = computeFranceBenchmarks2026({
      netMonthlyBeforeIr: 4500,
      netMonthlyAfterIr: 3850,
      effectiveIrPct: 14.5,
      netWealthTotal: 420000,
      adults: 1,
      children: 0,
    });
    expect(res.salaryNetMonthly.percentile).toBeGreaterThanOrEqual(90);
    expect(res.salaryNetMonthly.topPct).toBeLessThanOrEqual(10);
    expect(res.salaryNetMonthly.vsMedianPct).toBeGreaterThan(95);
    expect(res.livingStandard.tier.id).toBe('aise');
    expect(res.livingStandard.povertyRatio).toBeGreaterThan(2.5);
    expect(res.netWealth).not.toBeNull();
    expect(res.netWealth!.percentile).toBeGreaterThanOrEqual(80);
    expect(res.netWealth!.nextThreshold?.label).toBe('D9');
  });
});
