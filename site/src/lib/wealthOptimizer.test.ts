import { describe, expect, test } from 'bun:test';
import { createDefaultProfile, normalizeProfile } from './profileStore';
import { computeEstateAndSuccession, computeTaxOptimizations, syncDerivedProfileTotals } from './wealthOptimizer';

describe('Wealth, Succession & Tax Optimization Engine (2026)', () => {
  test('Computes 30% RP IFI allowance (CGI 973) and direct-line succession with Assurance-Vie 990 I', () => {
    const p = createDefaultProfile();
    p.situationFamiliale = 'celibataire';
    p.ageTitulaire = 58;
    p.nbEnfantsTotal = 2;
    p.lienHeritiers = 'ligneDirecte';
    p.biens = [
      { id: 'rp', label: 'RP', category: 'rp', valeurVenale: 1000000, creditRestant: 100000, isRP: true },
      { id: 'loc', label: 'Locatif', category: 'locatif', valeurVenale: 500000, creditRestant: 0, isRP: false },
    ];
    p.assurances = [
      { id: 'av1', label: 'AV', type: 'avAvant70', primesVersees: 200000, valeurActuelle: 260000, nbBeneficiaires: 2 },
      { id: 'liv', label: 'Livrets', type: 'livrets', primesVersees: 40000, valeurActuelle: 40000, nbBeneficiaires: 2 },
    ];
    syncDerivedProfileTotals(p);

    const est = computeEstateAndSuccession(p);
    // RP 1M * 0.7 - 100k = 600k; Loc 500k -> assietteIFI = 1,100,000 (< 1.3M => IFI 0)
    expect(est.abattementRP30).toBe(300000);
    expect(est.assietteIFI).toBe(1100000);
    expect(est.ifiEstime).toBe(0);
    expect(est.immoNet).toBe(1400000);
    // AV avant 70 ans: 260k / 2 = 130k < 152,500 € => 0 € Art. 990 I tax!
    expect(est.droitsAV990ITotal).toBe(0);
    // Civil estate: 1,400,000 + 40,000 = 1,440,000 / 2 = 720,000 per child -> huge tax > 0 & Art. 669 saves 50%!
    expect(est.droitsCivilsTotal).toBeGreaterThan(200000);
    expect(est.demembrementNpPct).toBe(50);
    expect(est.economieDemembrement).toBeGreaterThan(100000);
  });

  test('Flags concubinage 60% inheritance trap and quantifies PACS + Testament savings', () => {
    const p = createDefaultProfile();
    p.situationFamiliale = 'concubinage';
    p.lienHeritiers = 'conjoint';
    p.nbEnfantsTotal = 0;
    p.biens = [{ id: 'rp', label: 'Maison', category: 'rp', valeurVenale: 400000, creditRestant: 0, isRP: true }];
    p.assurances = [];
    const est = computeEstateAndSuccession(p);
    expect(est.conjointExonere).toBe(false);
    expect(est.concubinageRisque60).toBe(true);
    expect(est.droitsCivilsTotal).toBeGreaterThan(230000);

    const opt = computeTaxOptimizations(p);
    const pacs = opt.suggestions.find((s) => s.id === 'pacs-exoneration');
    expect(pacs).toBeDefined();
    expect(pacs!.estimatedSavingsEuros).toBeGreaterThan(100000);
  });

  test('Exempts married / PACSed spouse (CGI 796-0 bis) completely from succession tax', () => {
    const p = createDefaultProfile();
    p.situationFamiliale = 'marie';
    p.lienHeritiers = 'conjoint';
    p.nbEnfantsTotal = 0;
    const est = computeEstateAndSuccession(p);
    expect(est.conjointExonere).toBe(true);
    expect(est.droitsSuccessionTotal).toBe(0);
  });

  test('Backward-compatible normalizeProfile upgrades legacy v1 vaults cleanly', () => {
    const legacy = { label: 'Ancien profil', salaireBrutAnnuel: 70000, patrimoineImmoNetIFI: 600000, avPrimes: 80000, avGains: 20000 };
    const norm = normalizeProfile(legacy as any);
    expect(norm.biens.length).toBeGreaterThan(0);
    expect(norm.biens[0].valeurVenale).toBe(600000);
    expect(norm.assurances[0].valeurActuelle).toBe(100000);
    expect(norm.ageTitulaire).toBe(42);
  });
});
