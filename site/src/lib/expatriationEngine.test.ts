import { describe, expect, test } from 'bun:test';
import {
  calcCountryCapitalCryptoTax,
  calcCountryEstateTaxOneChild,
  calcCountryWealthTax,
  runExpatriationComparison,
} from './expatriationEngine';
import { COUNTRY_BY_ISO3 } from './worldCompare';

describe('Expatriation, Frontalier, Wealth & Capital Engine (Lean 4 Parity)', () => {
  test('Matches Lean 4 EstateAndWealth theorems: France vs Germany vs Zero-Tax Club at €500k', () => {
    const fr = calcCountryEstateTaxOneChild('FRA', 500000);
    const de = calcCountryEstateTaxOneChild('DEU', 500000);
    const se = calcCountryEstateTaxOneChild('SWE', 500000);
    const us = calcCountryEstateTaxOneChild('USA', 500000);

    expect(fr).toBeGreaterThan(78000);
    expect(de).toBe(11000);
    expect(se).toBe(0);
    expect(us).toBe(0);
  });

  test('Matches Lean 4 CapitalAndCrypto theorems: Germany 12-month crypto cliff & NL Box 3 on €0 gain', () => {
    const deShort = calcCountryCapitalCryptoTax(COUNTRY_BY_ISO3.DEU, 0, 100000, 10);
    const deLong = calcCountryCapitalCryptoTax(COUNTRY_BY_ISO3.DEU, 0, 100000, 13);
    expect(deShort).toBe(42000);
    expect(deLong).toBe(0);

    const nlWealth = calcCountryWealthTax('NLD', 0, 500000);
    expect(nlWealth).toBeGreaterThan(9500);
  });

  test('Enforces 1963 Franco-Monegasque Convention Art. 7 and France Exit Tax CGI 167 bis', () => {
    const mcoFr = runExpatriationComparison({
      mode: 'relocate',
      targetIso3: 'MCO',
      isFrenchNational: true,
      grossSalaryEur: 120000,
      equityGainEur: 0,
      cryptoGainEur: 0,
      cryptoHoldMonths: 24,
      realEstateNetEur: 0,
      financialPortfolioEur: 900000,
      latentGainEur: 200000,
      estateForChildrenEur: 500000,
    });
    const mcoNonFr = runExpatriationComparison({
      mode: 'relocate',
      targetIso3: 'MCO',
      isFrenchNational: false,
      grossSalaryEur: 120000,
      equityGainEur: 0,
      cryptoGainEur: 0,
      cryptoHoldMonths: 24,
      realEstateNetEur: 0,
      financialPortfolioEur: 500000,
      latentGainEur: 200000,
      estateForChildrenEur: 500000,
    });

    expect(mcoNonFr.target.laborNetAnnualEur).toBeGreaterThan(mcoFr.target.laborNetAnnualEur + 15000);
    expect(mcoFr.exitTaxTriggered).toBe(true);
    expect(mcoFr.exitTaxAmountEur).toBe(62800);
    expect(mcoNonFr.exitTaxTriggered).toBe(false);
  });
});
