import { describe, expect, test } from 'bun:test';
import {
  calcIR2026,
  calcCDHRPurePFU,
  calcPFU2026,
  calcIS2026,
  calcIFI2026,
  calcPVImmo2026,
  calcSuccession2026,
  calcTVA2026,
  calcDMTO2026,
  calcAssuranceVie2026,
  calcLMNPFoncier2026,
  calcDirigeant2026,
  calcTaxeSalaires2026,
  calcCrypto2026,
  calcMalusCIBS2026,
  calcLPFPrescription2026,
  calcDonationDemembrement2026,
  calcPER2026,
  calcBSPCEAGA2026,
  calcCFE2026,
  calcSalaireBrutNet2026,
  calcNichesFiscales2026,
} from './tax2026';

describe('Lean 4 ↔ TypeScript exact 2026 parity (all 23 domains)', () => {
  test('IR 2026: décote collision 43.5% spike & 10% frais pro', () => {
    const a = calcIR2026(29579, 'celib', 'metro');
    const b = calcIR2026(29594, 'celib', 'metro');
    expect(b.irCents - a.irCents).toBeGreaterThanOrEqual(650);
    expect(calcIR2026(11600, 'celib', 'metro').irCents).toBe(0);
    const withFp = calcIR2026(50000, 'couple1', 'metro', true);
    expect(withFp.fraisProDeduction).toBe(5000);
    expect(withFp.rni).toBe(45000);
    expect(withFp.parts).toBe(2.5);
  });

  test('CDHR 2026 (LFSS 2026 18.6% PS): 101.1% confiscatory marginal plateau', () => {
    const a = calcCDHRPurePFU(300000, false, 0);
    const b = calcCDHRPurePFU(300001, false, 0);
    expect(Math.round((b.totalEuros - a.totalEuros) * 10000)).toBe(10110);
    const c1 = calcCDHRPurePFU(630000, true, 0);
    const c2 = calcCDHRPurePFU(630001, true, 0);
    expect(Math.round((c2.totalEuros - c1.totalEuros) * 10000)).toBe(10110);
    // Child majoration reduces CDHR by up to 1,500 € per child
    const withKids = calcCDHRPurePFU(310000, false, 2);
    expect(a.cdhrEuros).toBeGreaterThan(0);
    expect(withKids.majorationEuros).toBe(3000);
  });

  test('PFU 2026 (LFSS 2026): 31.4% flat tax vs barème 53.2% base + 18.6% PS', () => {
    const t11 = calcPFU2026(10000, 11);
    const t30 = calcPFU2026(10000, 30);
    expect(t11.pfuTotal).toBe(3140);
    expect(t11.winnerIsBar).toBe(true);
    expect(t30.winnerIsBar).toBe(false);
    expect(Number(t30.baremeTotal.toFixed(2))).toBe(3456);
  });

  test('Crypto 2026 (LFSS 2026 31.4%): 305 € → 306 € cliff = +86.66 €', () => {
    const r305 = calcCrypto2026(305, 30, 305, 30);
    const r306 = calcCrypto2026(306, 30, 306, 30);
    expect(r305.exempt).toBe(true);
    expect(r305.pfuEuros).toBe(0);
    expect(r306.exempt).toBe(false);
    expect(r306.pvEuros).toBe(276);
    expect(r306.pfuEuros).toBe(86.66);
  });

  test('IFI 2026: exact 1,250.02 € entry cliff at 1,300,001 €', () => {
    expect(calcIFI2026(1300000).ifiEuros).toBe(0);
    expect(calcIFI2026(1300001).ifiEuros).toBe(1250.02);
    expect(calcIFI2026(1400000).decoteEuros).toBe(0);
  });

  test('PV Immo 2026: exact integer surtaxe cliff +500.07 € & LMNP reintegration', () => {
    expect(calcPVImmo2026(50000, 0).surtaxeEuros).toBe(0);
    expect(calcPVImmo2026(50001, 0).surtaxeEuros).toBe(500.07);
    expect(calcPVImmo2026(100000, 22).irEuros).toBe(0);
    expect(calcPVImmo2026(100000, 30).totalEuros).toBe(0);
    expect(calcPVImmo2026(40000, 0, 20000).pvTotal).toBe(60000);
  });

  test('IS PME: +4,250 € turnover cliff at 10,000,001 €', () => {
    expect(calcIS2026(50000, 10000001).isEuros - calcIS2026(50000, 10000000).isEuros).toBe(4250);
  });

  test('DMTO 2026: +1,535.70 € LF 2025 surcharge on 300k €', () => {
    const d500 = calcDMTO2026(300000, 'ancienDept500');
    const d450 = calcDMTO2026(300000, 'ancienDept450');
    expect(Math.round((d500.dmtoEuros - d450.dmtoEuros) * 100)).toBe(153570);
  });

  test('LMNP & Foncier 2026: 18.6% LMNP PS vs 17.2% nue PS & 1,458 € Le Meur gap', () => {
    const nc = calcLMNPFoncier2026('tourismeNonClasse', 15000, 5500, 8000, 30, false);
    const cl = calcLMNPFoncier2026('tourismeClasse', 15000, 5500, 8000, 30, false);
    const nue = calcLMNPFoncier2026('nue', 15000, 5500, 0, 30, false);
    expect(nc.psPct).toBe(18.6);
    expect(nue.psPct).toBe(17.2);
    expect(nc.taxMicroEuros - cl.taxMicroEuros).toBe(1458);
  });

  test('Assurance-Vie, Succession, TVA, Taxe Salaires, Malus, LPF, Dirigeant', () => {
    expect(calcAssuranceVie2026(150000, 300000, 0).savingsEuros).toBe(37405.65);
    expect(calcSuccession2026(100000, 'ligneDirecte').taxEuros).toBe(0);
    expect(calcTVA2026(1000, 'normal20', 'ht').ttc).toBe(1200);
    expect(calcTaxeSalaires2026(18619, 1, 'metropole', false).netEuros).toBe(0);
    expect(calcTaxeSalaires2026(18627, 1, 'metropole', false).netEuros).toBe(571.75);
    expect(calcMalusCIBS2026(190, 1200, 0, false).malusCO2 - calcMalusCIBS2026(189, 1200, 0, false).malusCO2).toBe(3111);
    expect(calcLPFPrescription2026(2026, 'irIs', 'standard', 'spontanee1727V', 50000, 24).interetsEuros).toBe(1200);
    expect(calcDirigeant2026(100000, 1000, 'celib').penaltyEurlDiv).toBeGreaterThan(9500);
  });

  test('New Domain #18 — Donation Art. 669: age 60→61 cliff = +10,000 € on 500k €', () => {
    const a60 = calcDonationDemembrement2026(500000, 60, 1);
    const a61 = calcDonationDemembrement2026(500000, 61, 1);
    expect(a60.npPct).toBe(50);
    expect(a61.npPct).toBe(60);
    expect(a61.taxTotalNP - a60.taxTotalNP).toBe(10000);
    expect(calcDonationDemembrement2026(200000, 60, 1).taxTotalNP).toBe(0);
  });

  test('New Domain #19 — PER 2026 (PASS 48,060 €): floor 4,806 € / cap 38,448 €', () => {
    expect(calcPER2026(20000, 10000, 0, 30, 11).plafondAnnuel).toBe(4806);
    expect(calcPER2026(500000, 50000, 0, 45, 30).plafondAnnuel).toBe(38448);
    expect(calcPER2026(100000, 10000, 0, 41, 30).gainNetArbitrage).toBe(1100);
  });

  test('New Domain #20 — BSPCE & AGA: 3yr cliff +17,200 € & AGA 300k € marginal jump', () => {
    const b2 = calcBSPCEAGA2026('bspce', 100000, 2, 30);
    const b3 = calcBSPCEAGA2026('bspce', 100000, 3, 30);
    expect(b2.taxEuros - b3.taxEuros).toBe(17200);
    const agaLo = calcBSPCEAGA2026('aga', 300000, 3, 45).taxEuros - calcBSPCEAGA2026('aga', 299000, 3, 45).taxEuros;
    const agaHi = calcBSPCEAGA2026('aga', 301000, 3, 45).taxEuros - calcBSPCEAGA2026('aga', 300000, 3, 45).taxEuros;
    expect(Math.round((agaHi - agaLo) * 100)).toBe(23600);
  });

  test('New Domain #21 — CFE 2026 (CGI 1647 D): all 6 turnover step-cliffs', () => {
    expect(calcCFE2026(5000, 25).baseMax).toBe(0);
    expect(calcCFE2026(5001, 25).baseMax).toBe(597);
    expect(calcCFE2026(10001, 25).baseMax).toBe(1194);
    expect(calcCFE2026(32601, 25).baseMax).toBe(2509);
    expect(calcCFE2026(100001, 25).baseMax).toBe(4183);
    expect(calcCFE2026(250001, 25).baseMax).toBe(5974);
    expect(calcCFE2026(500001, 25).baseMax).toBe(7769);
  });

  test('New Domain #22 — Salaire Brut/Net/Superbrut & RGDU 2026 (CSS L241-13)', () => {
    const rSmall = calcSalaireBrutNet2026(21877, false, false);
    const rLarge = calcSalaireBrutNet2026(21877, false, true);
    expect(rSmall.rgduCoeffBps).toBe(3981);
    expect(rLarge.rgduCoeffBps).toBe(4021);
    const before = calcSalaireBrutNet2026(65628, true, false);
    const after = calcSalaireBrutNet2026(65629, true, false);
    expect(before.rgduCoeffBps).toBe(200);
    expect(after.rgduCoeffBps).toBe(0);
    expect(after.superbrutCents - before.superbrutCents).toBeGreaterThan(130000);
    expect(calcSalaireBrutNet2026(50000, false, false).netAvantIREuros).toBe(39000);
    expect(calcSalaireBrutNet2026(50000, true, false).netAvantIREuros).toBe(37500);
  });

  test('New Domain #23 — Niches Fiscales & Plafonnement Global (CGI 200-0 A)', () => {
    const capped = calcNichesFiscales2026(15000, 2, 3500, 2, 3000, 1000, 0, 80000, false);
    expect(capped.creditDomEuros).toBe(7500);
    expect(capped.creditGardeEuros).toBe(1750);
    expect(capped.brutPlafonneEuros).toBe(12250);
    expect(capped.retenuPlafonneEuros).toBe(10000);
    expect(capped.ecreteEuros).toBe(2250);
    expect(capped.reductionDonsEuros).toBe(750);
    expect(capped.totalRetenuCents).toBe(1075000);
    const om = calcNichesFiscales2026(15000, 2, 3500, 2, 3000, 0, 0, 80000, true);
    expect(om.plafondGlobalEuros).toBe(18000);
    expect(om.ecreteEuros).toBe(0);
    expect(om.totalRetenuEuros).toBe(12250);
  });
});
