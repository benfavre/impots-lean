import { describe, expect, test } from 'bun:test';
import allProofs from '../data/all_lean_proofs.json';
import {
  CORPORATE_HUBS,
  calcCorporateExtraction,
  calcFranceHoldingReinvestment,
} from './founderEngine';

describe('Corporate Extraction & Unified Lean 4 Proof Registry (exact parity)', () => {
  test('Matches CorporateExtraction.lean exact values at €200,000 pre-tax profit', () => {
    const fr = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'fr-sasu')!, 200000);
    const sg = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'sg-pte')!, 200000);
    const ch = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'ch-zug')!, 200000);
    const de = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'de-gmbh')!, 200000);
    const ae = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'ae-fz')!, 200000);
    const ee = calcCorporateExtraction(CORPORATE_HUBS.find((h) => h.id === 'ee-ou')!, 200000);

    expect(fr.citEur).toBe(45750);
    expect(fr.founderNetEur).toBe(105816);
    expect(sg.founderNetEur).toBe(166000);
    expect(sg.founderNetEur - fr.founderNetEur).toBe(60184);
    expect(ch.founderNetEur).toBe(156996);
    expect(ch.founderNetEur - fr.founderNetEur).toBe(51180);
    expect(de.founderNetEur).toBe(103068);
    expect(fr.founderNetEur).toBeGreaterThan(de.founderNetEur);
    expect(ae.founderNetEur).toBe(200000);
    expect(ee.retainedCitEur).toBe(0);
    expect(ee.retainedCapitalEur).toBe(200000);
  });

  test('Matches France Holding Régime Mère-Fille (CGI 145/216) exact reinvestment gain', () => {
    const h = calcFranceHoldingReinvestment(200000);
    expect(h.upstreamTaxEur).toBe(1928);
    expect(h.savedVsDirectPfuEur).toBe(46506);
  });

  test('Unified all_lean_proofs.json contains ≥ 440 kernel-verified theorems with 0 sorry', () => {
    expect(allProofs.sorryCount).toBe(0);
    expect(allProofs.totalTheorems).toBeGreaterThanOrEqual(440);
    expect(allProofs.theorems.length).toBe(allProofs.totalTheorems);
    expect(allProofs.theorems.every((t) => t.url.startsWith('https://github.com/benfavre/impots-lean/'))).toBe(true);
  });
});
