import { describe, expect, test } from 'bun:test';
import { createDefaultProfile } from './profileStore';
import { computeClaimableAides2026 } from './aides2026';

describe('2026 French Claimable Aides Engine (CAF, DGFiP, ANAH, Énergie, LEP)', () => {
  test('Detects CAF Allocations familiales, ARS, LEP, Chèque énergie, Prime d’activité & APL for modest 2-child tenant family', () => {
    const p = createDefaultProfile();
    p.sitIR = 'couple2';
    p.situationFamiliale = 'marie';
    p.nbEnfantsCharge = 2;
    p.nbEnfantsTotal = 2;
    p.salaireBrutAnnuel = 26000;
    p.dividendesBruts = 0;
    p.biens = []; // tenant (no RP)
    p.depensesEmploiDomicile = 0;
    p.donColuche = 0;
    p.donInteretGeneral = 0;

    const rep = computeClaimableAides2026(p);
    const ids = new Set(rep.aides.filter((a) => a.status === 'eligible').map((a) => a.id));

    expect(ids.has('caf-alloc-fam')).toBe(true);
    expect(ids.has('caf-ars')).toBe(true);
    expect(ids.has('caf-prime-activite')).toBe(true);
    expect(ids.has('bdf-lep')).toBe(true);
    expect(ids.has('energie-cheque')).toBe(true);
    expect(ids.has('caf-apl')).toBe(true);
    expect(rep.maPrimeRenovProfil).toBe('Bleu');
    expect(rep.totalAnnualEligibleEuros).toBeGreaterThan(4000);
  });

  test('Computes Tranche 2/3 Allocations familiales, Emploi à domicile 50%, Garde <6 ans & Éco-PTZ for higher-income homeowner', () => {
    const p = createDefaultProfile();
    p.sitIR = 'couple2';
    p.situationFamiliale = 'marie';
    p.nbEnfantsCharge = 2;
    p.nbEnfantsMoins6Ans = 1;
    p.salaireBrutAnnuel = 115000; // RFR ~94k € -> Tranche 2 (79 980 < RFR <= 106 604)
    p.depensesEmploiDomicile = 4000;
    p.depensesGardeEnfant = 3500;
    p.biens = [{ id: 'rp', label: 'RP', category: 'rp', valeurVenale: 500000, creditRestant: 150000, isRP: true }];

    const rep = computeClaimableAides2026(p);
    const alloc = rep.aides.find((a) => a.id === 'caf-alloc-fam');
    const dom = rep.aides.find((a) => a.id === 'dgfip-emploi-dom');
    const garde = rep.aides.find((a) => a.id === 'dgfip-garde-enfant');
    const ecoPtz = rep.aides.find((a) => a.id === 'logement-ecoptz-cee');

    expect(alloc?.status).toBe('eligible');
    expect(alloc?.monthlyEstimateEuros).toBeCloseTo(76.13, 1); // Tranche 2 (50% of 152.25)
    expect(dom?.annualEstimateEuros).toBe(2000);
    expect(garde?.annualEstimateEuros).toBe(1750);
    expect(ecoPtz?.status).toBe('eligible');
    expect(rep.maPrimeRenovProfil).toBe('Rose');
  });
});
