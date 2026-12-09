import { describe, expect, it } from 'bun:test';
import {
  cnavAnnualPension,
  cnavRatePer100k,
  csgRetraiteLevySingle,
  csgRetraiteRateBpsSingle,
  PASS_2026_EUR,
  simulateRetirement2026,
} from './retirementEngine';

describe('Retirement2026 — 1:1 parity with Lean 4 ImpotsLean.Rules.Retirement2026', () => {
  it('matches Theorem 1: CSG Cliff #1 (+€774 jump at RFR 12,817 → 12,818 € on €18,000 pension)', () => {
    expect(csgRetraiteLevySingle(18000, 12817)).toBe(0);
    expect(csgRetraiteLevySingle(18000, 12818)).toBe(774);
    expect(csgRetraiteLevySingle(18000, 12818) - csgRetraiteLevySingle(18000, 12817)).toBe(774);
  });

  it('matches Theorem 2: CSG Cliff #2 (+€620 jump at RFR 16,755 → 16,756 € on €20,000 pension)', () => {
    expect(csgRetraiteLevySingle(20000, 16755)).toBe(860);
    expect(csgRetraiteLevySingle(20000, 16756)).toBe(1480);
    expect(csgRetraiteLevySingle(20000, 16756) - csgRetraiteLevySingle(20000, 16755)).toBe(620);
  });

  it('matches Theorem 3: CSG Cliff #3 (+€510 jump at RFR 26,002 → 26,003 € on €30,000 pension)', () => {
    expect(csgRetraiteLevySingle(30000, 26002)).toBe(2220);
    expect(csgRetraiteLevySingle(30000, 26003)).toBe(2730);
    expect(csgRetraiteLevySingle(30000, 26003) - csgRetraiteLevySingle(30000, 26002)).toBe(510);
  });

  it('matches Theorem 4: CSG levy rate is non-decreasing across all RFR levels', () => {
    const samples = [0, 10000, 12817, 12818, 16755, 16756, 26002, 26003, 50000, 200000];
    for (let i = 1; i < samples.length; i++) {
      expect(csgRetraiteRateBpsSingle(samples[i - 1])).toBeLessThanOrEqual(csgRetraiteRateBpsSingle(samples[i]));
    }
  });

  it('matches Theorem 5: 2026 CNAV basic pension ceiling is €24,030/yr at PASS €48,060', () => {
    expect(cnavAnnualPension(60000, 172, 0, 0)).toBe(24030);
    expect(cnavAnnualPension(PASS_2026_EUR, 172, 0, 0)).toBe(24030);
  });

  it('matches Theorem 6: CNAV décote floor is 37.500% (37500 per 100k)', () => {
    expect(cnavRatePer100k(0)).toBe(50000);
    expect(cnavRatePer100k(20)).toBe(37500);
    expect(cnavRatePer100k(40)).toBe(37500);
  });

  it('matches Theorem 7: 1-year surcote (+4 quarters) adds exactly +€1,201/yr at PASS ceiling', () => {
    expect(cnavAnnualPension(PASS_2026_EUR, 172, 0, 4)).toBe(25231);
    expect(cnavAnnualPension(PASS_2026_EUR, 172, 0, 4) - cnavAnnualPension(PASS_2026_EUR, 172, 0, 0)).toBe(1201);
  });

  it('computes full private-sector simulation without NaN and accurate next-cliff distance', () => {
    const res = simulateRetirement2026({
      samEur: 48060,
      lastSalaryGrossEur: 60000,
      validatedQuarters: 172,
      retirementAge: 64,
      household: 'single',
      rfrEur: 25800,
      yearsToRetirement: 15,
      targetReplacementPct: 75,
    });
    expect(res.cnavAnnualGross).toBe(24030);
    expect(res.agircArrcoAnnualGross).toBeGreaterThan(8000);
    expect(res.csgTier.id).toBe('medium');
    expect(res.distanceToNextCliffEur).toBe(203); // 26003 - 25800
    expect(res.nextCliffJumpEur).toBeGreaterThan(500);
    expect(Number.isFinite(res.monthlySavingsNeededEur)).toBe(true);
  });
});
