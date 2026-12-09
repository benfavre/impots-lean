import { describe, expect, test } from 'bun:test';
import citationGraph from '../data/citation_graph.json';
import {
  PS_FONCIER_BPS,
  PS_LMNP_BPS,
  compareRealEstateRegimes,
  privateResaleTax,
  sciIsResaleTax,
  taxLmnpMicro,
  taxLmnpReel,
  taxNuMicro,
} from './realEstateEngine';

describe('Real-Estate 2026 Regimes & 7-Code Citation Graph (exact Lean 4 parity)', () => {
  test('Matches RealEstateRegimes.lean exact LFSS 2026 & CGI 150 VB III values', () => {
    expect(PS_LMNP_BPS - PS_FONCIER_BPS).toBe(140);
    expect(taxNuMicro(14000, 3000)).toBe(4625);
    expect(taxLmnpMicro(14000, 3000)).toBe(3402);
    expect(taxLmnpReel(14000, 6000, 8000, 3000)).toBe(0);
    // Exact CGI 150 VB III resale recapture penalty at year 10
    expect(privateResaleTax(50000, 0, 10)).toBe(14540);
    expect(privateResaleTax(50000, 40000, 10)).toBe(26172);
    expect(privateResaleTax(50000, 40000, 10) - privateResaleTax(50000, 0, 10)).toBe(11632);
    // 30-year holding exemption for private vs zero exemption for SCI IS
    expect(privateResaleTax(100000, 120000, 30)).toBe(0);
    expect(sciIsResaleTax(100000, 120000)).toBe(50750);

    const compared = compareRealEstateRegimes({
      rentAnnualEur: 14000,
      chargesAnnualEur: 5000,
      amortAnnualEur: 6500,
      yearsHeld: 12,
      rawGainAtResaleEur: 60000,
      tmiPct: 30,
    });
    expect(compared.length).toBe(5);
    expect(compared[0].netTotalProfitEur).toBeGreaterThanOrEqual(compared[4].netTotalProfitEur);
  });

  test('Citation graph exports all 13,050 verified edges & indexed flagship hubs', () => {
    expect(citationGraph.totalEdgesInCorpus).toBe(13050);
    expect(citationGraph.totalNodesInCorpus).toBeGreaterThan(6000);
    expect(citationGraph.nodes.some((n) => n.id === 'CGI:197')).toBe(true);
    expect(citationGraph.nodes.some((n) => n.brokenCount > 0)).toBe(true);
  });
});
