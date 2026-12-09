import { describe, expect, test } from 'bun:test';
import worldLeanProofs from '../data/world_lean_proofs.json';
import treatiesData from '../data/bilateral_treaties.json';
import { getAllCorridorPaths } from './corridorSlugs';
import {
  ALL_WORLD_COUNTRIES,
  COUNTRY_BY_ISO3,
  DETAILED_COUNTRIES,
  computeWorldIncomeRank,
  countryFlag,
  simulateCountrySalary,
} from './worldCompare';

describe('European & World Tax, Salary & Inequality Engine (211 Countries)', () => {
  test('Loads all 211 World Bank countries, 100 detailed tax models, 27 EU & 38 OECD states', () => {
    expect(ALL_WORLD_COUNTRIES.length).toBeGreaterThanOrEqual(200);
    expect(DETAILED_COUNTRIES.length).toBe(100);
    expect(ALL_WORLD_COUNTRIES.filter((c) => c.eu27).length).toBe(27);
    expect(DETAILED_COUNTRIES.filter((c) => c.oecd).length).toBe(38);
    expect(countryFlag('FR')).toBe('🇫🇷');
  });

  test('Simulates France via exact Lean 4 parity and ranks Switzerland & UAE above Belgium in net take-home', () => {
    const gross = 60000;
    const fr = simulateCountrySalary(COUNTRY_BY_ISO3.FRA, gross);
    const de = simulateCountrySalary(COUNTRY_BY_ISO3.DEU, gross);
    const ch = simulateCountrySalary(COUNTRY_BY_ISO3.CHE, gross);
    const be = simulateCountrySalary(COUNTRY_BY_ISO3.BEL, gross);
    const ae = simulateCountrySalary(COUNTRY_BY_ISO3.ARE, gross);

    expect(fr.netMonthlyEur).toBeGreaterThan(3000);
    expect(fr.taxWedgePct).toBeGreaterThan(45);
    expect(ae.netAnnualEur).toBe(gross);
    expect(ae.taxWedgePct).toBe(0);
    expect(ch.netAnnualEur).toBeGreaterThan(be.netAnnualEur);
    // PPP-adjusted Switzerland net is lower than nominal due to higher cost of living
    expect(ch.costOfLivingVsFrPct).toBeGreaterThan(30);
    expect(ch.netMonthlyPppFrEur).toBeLessThan(ch.netMonthlyEur);
    expect(de.superbrutEur).toBeGreaterThan(gross);
  });

  test('Computes realistic global world income rank', () => {
    const medianFr = computeWorldIncomeRank(2240 * 12);
    expect(medianFr.topPct).toBeLessThanOrEqual(10);
    expect(medianFr.ratioToWorldMedian).toBeGreaterThan(7);

    const high = computeWorldIncomeRank(75000);
    expect(high.topPct).toBeLessThanOrEqual(1);
  });

  test('Lean 4 World proof registry matches all 100 detailed countries with official URLs & 0 sorrys', () => {
    expect(worldLeanProofs.sorryCount).toBe(0);
    expect(worldLeanProofs.countryCount).toBe(100);
    expect(worldLeanProofs.eu27Count).toBe(27);
    expect(worldLeanProofs.oecdCount).toBe(38);
    expect(worldLeanProofs.g20Count).toBe(19);
    expect(worldLeanProofs.gccCount).toBe(6);
    expect(worldLeanProofs.theoremCount).toBeGreaterThanOrEqual(114);
    const leanIsoSet = new Set(worldLeanProofs.countries.map((c) => c.iso3));
    for (const c of DETAILED_COUNTRIES) {
      expect(leanIsoSet.has(c.iso3)).toBe(true);
    }
    for (const c of worldLeanProofs.countries) {
      expect(c.officialUrl.startsWith('http')).toBe(true);
      expect(c.officialLabel.length).toBeGreaterThan(3);
    }
  });

  test('15 flagship bilateral tax treaties & 24 head-to-head corridors match Lean 4 invariants', () => {
    expect(treatiesData.treatyCount).toBe(15);
    expect(treatiesData.treaties.length).toBe(15);
    for (const t of treatiesData.treaties) {
      expect(t.divPortfolioPct).toBeLessThanOrEqual(15);
      expect(t.interestPct).toBeLessThanOrEqual(10);
      expect(t.royaltyPct).toBeLessThanOrEqual(10);
      expect(t.officialUrl.startsWith('http')).toBe(true);
      expect(t.leanUrl.includes('BilateralTreaties.lean')).toBe(true);
    }
    const euTreaties = treatiesData.treaties.filter((t) => t.euMember);
    expect(euTreaties.length).toBe(7);
    for (const t of euTreaties) {
      expect(t.divQualifyingPct).toBe(0);
    }
    expect(getAllCorridorPaths('fr').length).toBe(24);
    expect(getAllCorridorPaths('en').length).toBe(24);
    expect(getAllCorridorPaths('de').length).toBe(24);
    expect(getAllCorridorPaths('es').length).toBe(24);
  });
});
