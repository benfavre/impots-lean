import {
  calcIR2026,
  calcSalaireBrutNet2026,
  calcNichesFiscales2026,
  calcPFU2026,
  calcPER2026,
  calcIFI2026,
  calcSuccession2026,
  calcDonationDemembrement2026,
} from './tax2026';
import type { FiscalProfile2026, LienHeritiers } from './profileStore';

export interface EstateSummary {
  /** Real estate & tangible assets */
  immoBrut: number;
  immoDettes: number;
  immoNet: number;
  /** Taxable IFI base after statutory 30% RP discount (CGI Art. 973) & excluding non-immo/business assets */
  assietteIFI: number;
  abattementRP30: number;
  ifiEstime: number;

  /** Financial savings & insurance */
  avAvant70Valeur: number;
  avAvant70Primes: number;
  avApres70Valeur: number;
  avApres70Primes: number;
  epargneLivrets: number;
  epargnePEA: number;
  epargneCTO: number;
  epargnePER: number;
  epargneTotaleHorsAV: number;
  avTotale: number;
  patrimoineBrutTotal: number;
  patrimoineNetTotal: number;

  /** Succession 2026 (CGI Art. 777, 779, 796-0 bis, 990 I, 757 B, 669) */
  nbHeritiers: number;
  lienEffectif: LienHeritiers;
  conjointExonere: boolean;
  concubinageRisque60: boolean;
  masseCivileTransmise: number;
  partCivileParHeritier: number;
  abattementCivilParHeritier: number;
  droitsCivilsTotal: number;
  droitsAV990ITotal: number;
  droitsAV757BTotal: number;
  droitsSuccessionTotal: number;
  netTransmisTotal: number;
  tauxMoyenTransmissionPct: number;

  /** Optimized scenario with Art. 669 bare-ownership gift (démembrement) */
  demembrementNpPct: number;
  droitsAvecDemembrement: number;
  economieDemembrement: number;
}

export interface TaxOptimizationSuggestion {
  id: string;
  category: 'ir' | 'succession' | 'patrimoine' | 'salaire' | 'epargne';
  priority: 'high' | 'medium' | 'info';
  title: string;
  article: string;
  estimatedSavingsEuros: number;
  horizon: 'annuel' | 'transmission' | 'ponctuel';
  summary: string;
  actionCmd: string;
}

export interface OptimizationReport {
  totalAnnualSavings: number;
  totalTransmissionSavings: number;
  totalCombinedSavings: number;
  suggestions: TaxOptimizationSuggestion[];
}

/**
 * Keeps legacy flat fields (`patrimoineImmoNetIFI`, `avPrimes`, `avGains`) synchronized
 * with the itemized `biens` and `assurances` arrays.
 */
export function syncDerivedProfileTotals(profile: FiscalProfile2026): FiscalProfile2026 {
  let assietteIFI = 0;
  for (const b of profile.biens || []) {
    if (b.category === 'entreprise' || b.category === 'autre') continue;
    const val = Math.max(0, Number(b.valeurVenale) || 0);
    const dette = Math.max(0, Number(b.creditRestant) || 0);
    const valTaxable = b.isRP || b.category === 'rp' ? val * 0.7 : val;
    assietteIFI += Math.max(0, valTaxable - dette);
  }
  let avPrimes = 0;
  let avGains = 0;
  for (const a of profile.assurances || []) {
    if (a.type === 'avAvant70' || a.type === 'avApres70') {
      const pr = Math.max(0, Number(a.primesVersees) || 0);
      const val = Math.max(0, Number(a.valeurActuelle) || 0);
      avPrimes += pr;
      avGains += Math.max(0, val - pr);
    }
  }
  profile.patrimoineImmoNetIFI = Math.round(assietteIFI);
  profile.avPrimes = Math.round(avPrimes);
  profile.avGains = Math.round(avGains);
  return profile;
}

/**
 * Computes full net worth, IFI taxable base (with 30% RP discount CGI Art. 973),
 * civil succession tax (CGI Art. 777, 779, 796-0 bis), Assurance-Vie taxation (Art. 990 I & 757 B),
 * and Art. 669 démembrement optimization savings.
 */
export function computeEstateAndSuccession(profile: FiscalProfile2026): EstateSummary {
  const biens = profile.biens || [];
  const assurances = profile.assurances || [];

  let immoBrut = 0;
  let immoDettes = 0;
  let immoNet = 0;
  let assietteIFI = 0;
  let abattementRP30 = 0;

  for (const b of biens) {
    const val = Math.max(0, Number(b.valeurVenale) || 0);
    const dette = Math.max(0, Number(b.creditRestant) || 0);
    immoBrut += val;
    immoDettes += dette;
    immoNet += Math.max(0, val - dette);
    if (b.category !== 'entreprise' && b.category !== 'autre') {
      const isRp = Boolean(b.isRP || b.category === 'rp');
      if (isRp) abattementRP30 += val * 0.3;
      const valTax = isRp ? val * 0.7 : val;
      assietteIFI += Math.max(0, valTax - dette);
    }
  }

  let avAvant70Valeur = 0;
  let avAvant70Primes = 0;
  let avAvant70Benefs = 0;
  let avApres70Valeur = 0;
  let avApres70Primes = 0;
  let epargneLivrets = 0;
  let epargnePEA = 0;
  let epargneCTO = 0;
  let epargnePER = 0;

  for (const a of assurances) {
    const pr = Math.max(0, Number(a.primesVersees) || 0);
    const val = Math.max(0, Number(a.valeurActuelle) || 0);
    const benefs = Math.max(1, Math.floor(Number(a.nbBeneficiaires) || 1));
    switch (a.type) {
      case 'avAvant70':
        avAvant70Valeur += val;
        avAvant70Primes += pr;
        avAvant70Benefs = Math.max(avAvant70Benefs, benefs);
        break;
      case 'avApres70':
        avApres70Valeur += val;
        avApres70Primes += pr;
        break;
      case 'livrets':
        epargneLivrets += val;
        break;
      case 'pea':
        epargnePEA += val;
        break;
      case 'cto':
        epargneCTO += val;
        break;
      case 'per':
        epargnePER += val;
        break;
    }
  }

  const cryptoVal = Math.max(0, Number(profile.cryptoValeurPortefeuille) || 0);
  const epargneTotaleHorsAV = epargneLivrets + epargnePEA + epargneCTO + epargnePER + cryptoVal;
  const avTotale = avAvant70Valeur + avApres70Valeur;
  const patrimoineBrutTotal = immoBrut + epargneTotaleHorsAV + avTotale;
  const patrimoineNetTotal = immoNet + epargneTotaleHorsAV + avTotale;
  const ifiEstime = calcIFI2026(Math.round(assietteIFI)).ifiEuros;

  const isMarriedOrPacsed = profile.situationFamiliale === 'marie' || profile.situationFamiliale === 'pacse';
  const concubinageRisque60 = profile.situationFamiliale === 'concubinage';
  const nbChildren = Math.max(0, Math.floor(Number(profile.nbEnfantsTotal) || 0));

  // Determine effective heirs & succession link
  let lienEffectif: LienHeritiers = profile.lienHeritiers || 'ligneDirecte';
  if (nbChildren > 0 && lienEffectif === 'conjoint' && !isMarriedOrPacsed) {
    lienEffectif = 'ligneDirecte';
  }
  const nbHeritiers =
    lienEffectif === 'ligneDirecte'
      ? Math.max(1, nbChildren)
      : lienEffectif === 'conjoint'
        ? 1
        : Math.max(1, nbChildren || 1);

  const conjointExonere = lienEffectif === 'conjoint' && isMarriedOrPacsed;

  // In a couple with common property, one spouse's estate is roughly half of joint net worth on first death,
  // or full net worth transmitted across both parents (2 × 100k€ allowance per child!).
  // Here we model the full estate transmitted to the next generation (or partner if selected),
  // accounting for 2 parents' allowances when married/PACSed with children!
  const parentMultiplier = isMarriedOrPacsed && lienEffectif === 'ligneDirecte' ? 2 : 1;
  const masseCivileTransmise = immoNet + epargneTotaleHorsAV;
  const donationRecall = Math.max(0, Number(profile.donationAnterieure15Ans) || 0);

  let droitsCivilsTotal = 0;
  let abattementCivilParHeritier = 0;
  const partCivileParHeritier = masseCivileTransmise / nbHeritiers;

  if (conjointExonere) {
    abattementCivilParHeritier = masseCivileTransmise;
    droitsCivilsTotal = 0;
  } else if (concubinageRisque60 && lienEffectif === 'conjoint') {
    // Unmarried partner (concubin) is taxed as non-parent at 60% after 1 594 €!
    const r = calcSuccession2026(partCivileParHeritier, 'nonParent');
    abattementCivilParHeritier = r.abattement;
    droitsCivilsTotal = r.taxEuros;
  } else if (lienEffectif === 'ligneDirecte') {
    // Split equally across parentMultiplier (1 or 2 parents) so each parent's 100k€ allowance applies cleanly
    const partParParentParEnfant = partCivileParHeritier / parentMultiplier;
    // Rappel fiscal (<15 years) consumes allowance first by adding prior gifts to taxable part
    const taxUnParent = calcSuccession2026(partParParentParEnfant + donationRecall / parentMultiplier, 'ligneDirecte');
    const taxPriorOnly = calcSuccession2026(donationRecall / parentMultiplier, 'ligneDirecte');
    abattementCivilParHeritier = Math.max(0, 100000 * parentMultiplier - donationRecall);
    droitsCivilsTotal = Math.max(0, taxUnParent.taxEuros - taxPriorOnly.taxEuros) * parentMultiplier * nbHeritiers;
  } else {
    const r = calcSuccession2026(partCivileParHeritier, lienEffectif);
    abattementCivilParHeritier = r.abattement;
    droitsCivilsTotal = r.taxEuros * nbHeritiers;
  }

  // Assurance-Vie before age 70 (CGI Art. 990 I: 152,500 € per beneficiary; 0 € if exempt spouse)
  let droitsAV990ITotal = 0;
  if (avAvant70Valeur > 0 && !conjointExonere) {
    const benefs = Math.max(1, avAvant70Benefs || nbHeritiers);
    const partBenef = avAvant70Valeur / benefs;
    const taxable = Math.max(0, partBenef - 152500);
    const taxPerBenef = Math.min(taxable, 700000) * 0.2 + Math.max(0, taxable - 700000) * 0.3125;
    droitsAV990ITotal = Math.round(taxPerBenef * benefs * 100) / 100;
  }

  // Assurance-Vie after age 70 (CGI Art. 757 B: 30,500 € global allowance on premiums; gains 100% exempt)
  let droitsAV757BTotal = 0;
  if (avApres70Primes > 30500 && !conjointExonere) {
    const base757B = avApres70Primes - 30500;
    const perHeir757B = base757B / nbHeritiers;
    // Approximate marginal succession rate for Art. 757 B excess premiums
    const linkFor757 = concubinageRisque60 && lienEffectif === 'conjoint' ? 'nonParent' : lienEffectif;
    const with757 = calcSuccession2026(partCivileParHeritier + perHeir757B, linkFor757 === 'conjoint' ? 'ligneDirecte' : linkFor757).taxEuros;
    const without757 = calcSuccession2026(partCivileParHeritier, linkFor757 === 'conjoint' ? 'ligneDirecte' : linkFor757).taxEuros;
    droitsAV757BTotal = Math.max(0, (with757 - without757) * nbHeritiers);
  }

  const droitsSuccessionTotal = Math.round((droitsCivilsTotal + droitsAV990ITotal + droitsAV757BTotal) * 100) / 100;
  const netTransmisTotal = Math.max(0, Math.round((patrimoineNetTotal - droitsSuccessionTotal) * 100) / 100);
  const tauxMoyenTransmissionPct = patrimoineNetTotal > 0 ? (droitsSuccessionTotal / patrimoineNetTotal) * 100 : 0;

  // Compute Art. 669 démembrement scenario on net real estate (ligne directe only)
  const age = Math.max(18, Math.min(100, Math.floor(Number(profile.ageTitulaire) || 45)));
  const dem = calcDonationDemembrement2026(Math.round(immoNet / parentMultiplier), age, Math.max(1, nbChildren || 1));
  const droitsImmoPP = dem.taxTotalPP * parentMultiplier;
  const droitsImmoNP = dem.taxTotalNP * parentMultiplier;
  const economieDemembrement =
    lienEffectif === 'ligneDirecte' && !conjointExonere && immoNet > 0
      ? Math.max(0, Math.round(droitsImmoPP - droitsImmoNP))
      : 0;
  const droitsAvecDemembrement = Math.max(0, Math.round(droitsSuccessionTotal - economieDemembrement));

  return {
    immoBrut: Math.round(immoBrut),
    immoDettes: Math.round(immoDettes),
    immoNet: Math.round(immoNet),
    assietteIFI: Math.round(assietteIFI),
    abattementRP30: Math.round(abattementRP30),
    ifiEstime: Math.round(ifiEstime),
    avAvant70Valeur: Math.round(avAvant70Valeur),
    avAvant70Primes: Math.round(avAvant70Primes),
    avApres70Valeur: Math.round(avApres70Valeur),
    avApres70Primes: Math.round(avApres70Primes),
    epargneLivrets: Math.round(epargneLivrets),
    epargnePEA: Math.round(epargnePEA),
    epargneCTO: Math.round(epargneCTO),
    epargnePER: Math.round(epargnePER),
    epargneTotaleHorsAV: Math.round(epargneTotaleHorsAV),
    avTotale: Math.round(avTotale),
    patrimoineBrutTotal: Math.round(patrimoineBrutTotal),
    patrimoineNetTotal: Math.round(patrimoineNetTotal),
    nbHeritiers,
    lienEffectif,
    conjointExonere,
    concubinageRisque60,
    masseCivileTransmise: Math.round(masseCivileTransmise),
    partCivileParHeritier: Math.round(partCivileParHeritier),
    abattementCivilParHeritier: Math.round(abattementCivilParHeritier),
    droitsCivilsTotal: Math.round(droitsCivilsTotal),
    droitsAV990ITotal: Math.round(droitsAV990ITotal),
    droitsAV757BTotal: Math.round(droitsAV757BTotal),
    droitsSuccessionTotal: Math.round(droitsSuccessionTotal),
    netTransmisTotal: Math.round(netTransmisTotal),
    tauxMoyenTransmissionPct,
    demembrementNpPct: dem.npPct,
    droitsAvecDemembrement,
    economieDemembrement,
  };
}

/**
 * Generates ranked, legally-cited, quantified 2026 tax & succession optimization levers
 * directly from the user's decrypted profile.
 */
export function computeTaxOptimizations(profile: FiscalProfile2026): OptimizationReport {
  const estate = computeEstateAndSuccession(profile);
  const sal = calcSalaireBrutNet2026(profile.salaireBrutAnnuel, profile.estCadre, profile.effectif50Plus, profile.sitIR);
  const ir = calcIR2026(Math.round(sal.netAvantIREuros), profile.sitIR, profile.domIR, profile.fraisPro10);
  const niches = calcNichesFiscales2026(
    profile.depensesEmploiDomicile,
    profile.nbEnfantsCharge,
    profile.depensesGardeEnfant,
    profile.nbEnfantsMoins6Ans,
    profile.autresNichesPlafonnees,
    profile.donColuche,
    profile.donInteretGeneral,
    ir.rni,
    profile.plafondOutreMerSofica,
  );
  const per = calcPER2026(
    profile.perRevenuProN1 || profile.salaireBrutAnnuel,
    profile.perVersement,
    profile.perReport3Ans,
    profile.tmiEstime,
    Math.max(0, profile.tmiEstime - 11),
  );
  const pfu = calcPFU2026(profile.dividendesBruts, profile.tmiEstime);

  const suggestions: TaxOptimizationSuggestion[] = [];

  // 1. Concubinage 60% inheritance tax trap -> PACS + Testament (0 €)
  if (profile.situationFamiliale === 'concubinage' && estate.patrimoineNetTotal > 20000) {
    const potentialPartnerTax = calcSuccession2026(Math.round(estate.patrimoineNetTotal * 0.5), 'nonParent').taxEuros;
    suggestions.push({
      id: 'pacs-exoneration',
      category: 'succession',
      priority: 'high',
      title: 'PACS + Testament : passer de 60 % à 0 % de droits entre partenaires',
      article: 'CGI Art. 796-0 bis',
      estimatedSavingsEuros: Math.round(potentialPartnerTax),
      horizon: 'transmission',
      summary: `En concubinage, le partenaire survivant est taxé à 60 % après 1 594 €. Un PACS assorti d'un testament exonère intégralement la part transmise au partenaire.`,
      actionCmd: 'impots-calc succession',
    });
  }

  // 2. Art. 669 Démembrement (donation de nue-propriété)
  if (estate.economieDemembrement > 0) {
    const age = profile.ageTitulaire || 42;
    const nextAgeCliff = age < 51 ? 51 : age < 61 ? 61 : age < 71 ? 71 : 81;
    const yearsLeft = Math.max(0, nextAgeCliff - age);
    suggestions.push({
      id: 'demembrement-669',
      category: 'succession',
      priority: 'high',
      title: `Donation avec réserve d'usufruit (nue-propriété ${estate.demembrementNpPct} %)`,
      article: 'CGI Art. 669 & 779',
      estimatedSavingsEuros: estate.economieDemembrement,
      horizon: 'transmission',
      summary: `À ${age} ans, la nue-propriété ne vaut que ${estate.demembrementNpPct} % de la pleine propriété${yearsLeft <= 3 ? ` (alerte : palier Art. 669 +10 % dans ${yearsLeft} an${yearsLeft > 1 ? 's' : ''} !)` : ''}. L'usufruit rejoint la nue-propriété en franchise totale au décès.`,
      actionCmd: 'impots-calc succession',
    });
  }

  // 3. Assurance-Vie before age 70 (CGI Art. 990 I: 152,500 € per beneficiary)
  const age = profile.ageTitulaire || 42;
  const benefCount = Math.max(1, profile.nbEnfantsTotal || 1);
  const av990ICap = 152500 * benefCount;
  const avHeadroom = Math.max(0, av990ICap - estate.avAvant70Valeur);
  if (age < 70 && avHeadroom >= 10000 && estate.droitsCivilsTotal > 0 && estate.epargneTotaleHorsAV >= 10000) {
    const transferable = Math.min(avHeadroom, estate.epargneTotaleHorsAV);
    // Estimate marginal civil succession tax saved (typically 20% in direct line)
    const marginalRate = estate.lienEffectif === 'ligneDirecte' ? 0.2 : estate.lienEffectif === 'frereSoeur' ? 0.45 : 0.6;
    const saved = Math.min(estate.droitsCivilsTotal, Math.round(transferable * marginalRate));
    if (saved > 500) {
      suggestions.push({
        id: 'av-990i',
        category: 'succession',
        priority: 'high',
        title: `Abonder l'Assurance-Vie avant 70 ans (${Math.round(transferable / 1000)} k€ hors succession)`,
        article: 'CGI Art. 990 I',
        estimatedSavingsEuros: saved,
        horizon: 'transmission',
        summary: `Il reste ${Math.round(avHeadroom).toLocaleString('fr-FR')} € d'abattement 990 I (152 500 € × ${benefCount} bénéficiaire${benefCount > 1 ? 's' : ''}). Réallouer ${Math.round(transferable).toLocaleString('fr-FR')} € d'épargne liquide avant 70 ans réduit directement les droits civils.`,
        actionCmd: 'impots-calc succession',
      });
    }
  }

  // 4. Don familial de sommes d'argent (Art. 790 G) & petits-enfants (Art. 790 B)
  if (estate.droitsCivilsTotal > 0 && age < 80 && (profile.nbEnfantsTotal > 0 || profile.nbPetitsEnfants > 0)) {
    const nbDirect = Math.max(0, profile.nbEnfantsTotal || 0);
    const nbGrand = Math.max(0, profile.nbPetitsEnfants || 0);
    const extraAllowance = (nbDirect + nbGrand) * 31865;
    const saved = Math.min(estate.droitsCivilsTotal, Math.round(Math.min(estate.epargneTotaleHorsAV, extraAllowance) * 0.2));
    if (saved >= 500) {
      suggestions.push({
        id: 'don-790g',
        category: 'succession',
        priority: 'medium',
        title: `Dons familiaux exonérés (31 865 € / enfant${nbGrand > 0 ? ' & petit-enfant' : ''})`,
        article: nbGrand > 0 ? 'CGI Art. 790 G & 790 B' : 'CGI Art. 790 G',
        estimatedSavingsEuros: saved,
        horizon: 'transmission',
        summary: `Cumulable avec l'abattement de 100 000 €, le don d'argent en pleine propriété (donateur < 80 ans) exonère jusqu'à ${extraAllowance.toLocaleString('fr-FR')} € tous les 15 ans.`,
        actionCmd: 'impots-calc succession',
      });
    }
  }

  // 5. PER 2026 top-up (when TMI >= 30% and headroom remains)
  const perHeadroom = Math.max(0, per.plafondTotal - profile.perVersement);
  if (profile.tmiEstime >= 30 && perHeadroom >= 1000 && ir.totalCents > 0) {
    const suggestedTopUp = Math.min(perHeadroom, 12000);
    const extraIrSaving = Math.min(ir.totalCents / 100, Math.round((suggestedTopUp * profile.tmiEstime) / 100));
    if (extraIrSaving >= 300) {
      suggestions.push({
        id: 'per-topup',
        category: 'ir',
        priority: profile.tmiEstime >= 41 ? 'high' : 'medium',
        title: `Compléter votre PER 2026 (+${Math.round(suggestedTopUp).toLocaleString('fr-FR')} € déductibles)`,
        article: 'CGI Art. 163 quatervicies',
        estimatedSavingsEuros: extraIrSaving,
        horizon: 'annuel',
        summary: `À TMI ${profile.tmiEstime} %, il vous reste ${Math.round(perHeadroom).toLocaleString('fr-FR')} € de plafond disponible (PASS 48 060 €). Verser ${Math.round(suggestedTopUp).toLocaleString('fr-FR')} € économise immédiatement ${extraIrSaving.toLocaleString('fr-FR')} € d'IR.`,
        actionCmd: `impots-calc per ${Math.round(profile.perRevenuProN1 || profile.salaireBrutAnnuel)} ${Math.round(profile.perVersement + suggestedTopUp)} ${profile.tmiEstime}`,
      });
    }
  }

  // 6. PFU 31.4% vs Barème 40% dividend arbitrage
  const pfuSaving = Math.round(Math.abs(pfu.pfuTotal - pfu.baremeTotal));
  if (profile.dividendesBruts > 0 && pfuSaving >= 150) {
    suggestions.push({
      id: 'pfu-arbitrage',
      category: 'ir',
      priority: pfuSaving >= 800 ? 'high' : 'medium',
      title: pfu.winnerIsBar
        ? 'Opter pour le barème progressif sur vos dividendes (abattement 40 %)'
        : 'Conserver le PFU 31,4 % (LFSS 2026) sur vos dividendes',
      article: 'CGI Art. 200 A · LFSS 2026',
      estimatedSavingsEuros: pfuSaving,
      horizon: 'annuel',
      summary: pfu.winnerIsBar
        ? `Avec votre TMI (${profile.tmiEstime} %), l'abattement de 40 % + CSG déductible (6,8 %) bat le PFU 31,4 % de ${pfuSaving.toLocaleString('fr-FR')} €/an.`
        : `Le PFU 31,4 % économise ${pfuSaving.toLocaleString('fr-FR')} €/an par rapport au barème progressif à TMI ${profile.tmiEstime} %.`,
      actionCmd: `impots-calc pfu ${Math.round(profile.dividendesBruts)} ${profile.tmiEstime}`,
    });
  }

  // 7. RGDU 3×SMIC cliff warning (65 629 € -> 70 000 €)
  if (profile.salaireBrutAnnuel >= 65629 && profile.salaireBrutAnnuel <= 71000) {
    suggestions.push({
      id: 'rgdu-cliff',
      category: 'salaire',
      priority: 'high',
      title: 'Falaise employeur RGDU 3×SMIC (+1 313 €) : arbitrer en épargne salariale',
      article: 'CSS Art. L241-13 · Décret 2026-509',
      estimatedSavingsEuros: 1313,
      horizon: 'annuel',
      summary: `Votre brut (${profile.salaireBrutAnnuel.toLocaleString('fr-FR')} €) dépasse juste le seuil 3×SMIC (65 629 €), annulant 1 313 € de réduction employeur. Convertir l'excédent en intéressement/abondement PEE/PERCO préserve la réduction.`,
      actionCmd: `impots-calc salaire ${Math.round(profile.salaireBrutAnnuel)} ${profile.estCadre ? 'cadre' : 'non-cadre'}`,
    });
  }

  // 8. Niches fiscales 10k€ cap overflow OR unused emploi à domicile / dons 75%
  if (niches.isCapped && niches.ecreteEuros >= 200) {
    suggestions.push({
      id: 'niches-cap',
      category: 'ir',
      priority: 'high',
      title: `Écrêtement du plafond 10 000 € : ${Math.round(niches.ecreteEuros).toLocaleString('fr-FR')} € perdus`,
      article: 'CGI Art. 200-0 A',
      estimatedSavingsEuros: Math.round(niches.ecreteEuros),
      horizon: 'annuel',
      summary: `Échelonnez vos dépenses éligibles sur 2026/2027 ou orientez vos versements vers des dispositifs hors plafond (PER, dons 75 %/66 %) pour ne plus perdre ${Math.round(niches.ecreteEuros).toLocaleString('fr-FR')} €.`,
      actionCmd: `impots-calc niches ${Math.round(profile.depensesEmploiDomicile)} ${profile.nbEnfantsCharge} ${Math.round(profile.depensesGardeEnfant)} ${Math.round(profile.donColuche)}`,
    });
  } else if (ir.totalCents / 100 > 1500 && profile.donColuche < 1000) {
    const colucheDelta = Math.min(1000 - profile.donColuche, 1000);
    const saving = Math.round(colucheDelta * 0.75);
    suggestions.push({
      id: 'dons-coluche',
      category: 'ir',
      priority: 'info',
      title: `Réduction d'impôt Dons Coluche 75 % (hors plafond 10 k€)`,
      article: 'CGI Art. 200-1 ter',
      estimatedSavingsEuros: saving,
      horizon: 'annuel',
      summary: `Les dons aux organismes d'aide aux personnes en difficulté (plafond 1 000 €) réduisent votre IR de 75 % hors plafonnement des niches (jusqu'à ${saving} € d'IR réduit).`,
      actionCmd: `impots-calc niches ${Math.round(profile.depensesEmploiDomicile)} ${profile.nbEnfantsCharge} ${Math.round(profile.depensesGardeEnfant)} 1000`,
    });
  }

  // 9. IFI optimization (Art. 978 gifts 75% or entry cliff 1.3M€)
  if (estate.ifiEstime > 0) {
    const maxIfiGiftReduction = Math.min(estate.ifiEstime, 50000);
    suggestions.push({
      id: 'ifi-dons-978',
      category: 'patrimoine',
      priority: 'high',
      title: `Réduire votre IFI (${estate.ifiEstime.toLocaleString('fr-FR')} €) jusqu'à 75 % par dons IFI ou démembrement`,
      article: 'CGI Art. 978 & 968',
      estimatedSavingsEuros: maxIfiGiftReduction,
      horizon: 'annuel',
      summary: `Les dons aux fondations reconnues d'utilité publique s'imputent à 75 % sur l'IFI (plafond 50 000 €). Un don d'usufruit temporaire sort également le bien de votre assiette IFI.`,
      actionCmd: `impots-calc ifi ${estate.assietteIFI}`,
    });
  } else if (estate.assietteIFI >= 1150000 && estate.assietteIFI <= 1300000) {
    suggestions.push({
      id: 'ifi-threshold-watch',
      category: 'patrimoine',
      priority: 'medium',
      title: 'Veille seuil IFI 1 300 000 € (falaise d’entrée +1 250 €)',
      article: 'CGI Art. 964 & 977',
      estimatedSavingsEuros: 1250,
      horizon: 'annuel',
      summary: `Votre assiette IFI (${estate.assietteIFI.toLocaleString('fr-FR')} €, après abattement 30 % RP de ${estate.abattementRP30.toLocaleString('fr-FR')} €) approche le seuil critique de 1 300 001 €. Privilégiez les placements financiers (PEA/AV UC) plutôt que l'immobilier taxable.`,
      actionCmd: `impots-calc ifi ${estate.assietteIFI}`,
    });
  }

  // 10. CTO -> PEA 5-year IR exemption (12.8% IR saved on future gains)
  const peaHeadroom = Math.max(0, 150000 - estate.epargnePEA);
  if (estate.epargneCTO >= 10000 && peaHeadroom >= 10000) {
    const movable = Math.min(estate.epargneCTO, peaHeadroom);
    // Assume 6% annual yield -> 12.8% IR saved per year on gains inside PEA after 5 years
    const annualIrSaved = Math.round(movable * 0.06 * 0.128);
    if (annualIrSaved >= 80) {
      suggestions.push({
        id: 'cto-to-pea',
        category: 'epargne',
        priority: 'medium',
        title: `Basculer ${Math.round(movable / 1000)} k€ du CTO vers votre PEA (0 % d'IR après 5 ans)`,
        article: 'CGI Art. 157-5° bis',
        estimatedSavingsEuros: annualIrSaved,
        horizon: 'annuel',
        summary: `Votre PEA dispose encore de ${Math.round(peaHeadroom).toLocaleString('fr-FR')} € de plafond (150 000 €). Après 5 ans, les gains PEA échappent aux 12,8 % d'IR du PFU (seuls les prélèvements sociaux s'appliquent).`,
        actionCmd: 'impots-calc profile',
      });
    }
  }

  suggestions.sort((a, b) => {
    const pRank = { high: 0, medium: 1, info: 2 };
    if (pRank[a.priority] !== pRank[b.priority]) return pRank[a.priority] - pRank[b.priority];
    return b.estimatedSavingsEuros - a.estimatedSavingsEuros;
  });

  const totalAnnualSavings = suggestions
    .filter((s) => s.horizon === 'annuel')
    .reduce((acc, s) => acc + s.estimatedSavingsEuros, 0);
  const totalTransmissionSavings = suggestions
    .filter((s) => s.horizon === 'transmission')
    .reduce((acc, s) => acc + s.estimatedSavingsEuros, 0);

  return {
    totalAnnualSavings,
    totalTransmissionSavings,
    totalCombinedSavings: totalAnnualSavings + totalTransmissionSavings,
    suggestions,
  };
}
