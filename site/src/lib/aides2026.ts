import { calcIR2026, calcSalaireBrutNet2026, calcNichesFiscales2026 } from './tax2026';
import type { FiscalProfile2026 } from './profileStore';

export type AideCategory = 'famille' | 'fiscal' | 'logement' | 'energie' | 'revenus' | 'epargne';
export type AideStatus = 'eligible' | 'possible' | 'ineligible';
export type MaPrimeRenovColor = 'Bleu' | 'Jaune' | 'Violet' | 'Rose';

export interface ClaimableAide2026 {
  id: string;
  name: string;
  agency: string;
  category: AideCategory;
  status: AideStatus;
  annualEstimateEuros: number;
  monthlyEstimateEuros: number;
  article: string;
  reason: string;
  claimUrl: string;
  claimLabel: string;
}

export interface AidesReport2026 {
  rfrEstime: number;
  partsFiscales: number;
  uc: number;
  rfrParUc: number;
  nbPersonnesFoyer: number;
  maPrimeRenovProfil: MaPrimeRenovColor;
  eligibleCount: number;
  possibleCount: number;
  totalAnnualEligibleEuros: number;
  aides: ClaimableAide2026[];
}

function getMaPrimeRenovBracketHorsIdf(nbPers: number, rfr: number): { color: MaPrimeRenovColor; maxPct: number } {
  const n = Math.max(1, Math.floor(nbPers));
  const bleu = [17363, 25393, 30540, 35676, 40835];
  const jaune = [22259, 32553, 39148, 45735, 52348];
  const violet = [31185, 45842, 55196, 64550, 73907];
  const cap = (arr: number[], step: number) => (n <= 5 ? arr[n - 1] : arr[4] + (n - 5) * step);
  if (rfr <= cap(bleu, 5151)) return { color: 'Bleu', maxPct: 90 };
  if (rfr <= cap(jaune, 6598)) return { color: 'Jaune', maxPct: 75 };
  if (rfr <= cap(violet, 9357)) return { color: 'Violet', maxPct: 60 };
  return { color: 'Rose', maxPct: 30 };
}

/**
 * Computes all major 2026 French social, family, housing, energy, savings & refundable tax-credit
 * aides claimable from the user's decrypted Post-Quantum Profile (100% client-side, barèmes avril 2026).
 */
export function computeClaimableAides2026(profile: FiscalProfile2026): AidesReport2026 {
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

  // Estimate Revenu Fiscal de Référence (RFR): RNI + gross dividends + net LMNP/foncier (approx)
  const rfrEstime = Math.max(0, Math.round(ir.rni + (profile.dividendesBruts || 0) + (profile.lmnpLoyers || 0) * 0.5));
  const isCouple =
    profile.sitIR.startsWith('couple') ||
    profile.situationFamiliale === 'marie' ||
    profile.situationFamiliale === 'pacse' ||
    profile.situationFamiliale === 'concubinage';
  const nbAdults = isCouple ? 2 : 1;
  const sitChildren = profile.sitIR.includes('3')
    ? 3
    : profile.sitIR.includes('2')
      ? 2
      : profile.sitIR.includes('1')
        ? 1
        : 0;
  const nbChildren = Math.max(profile.nbEnfantsCharge || 0, sitChildren);
  const nbYoungKids = Math.max(0, Math.min(nbChildren, profile.nbEnfantsMoins6Ans || 0));
  const nbPersonnesFoyer = nbAdults + nbChildren;

  // INSEE / Chèque énergie Unités de Consommation (UC): 1 + 0.5 for 2nd person + 0.3 per additional child
  const uc = 1 + (nbAdults > 1 ? 0.5 : 0) + nbChildren * (nbAdults === 1 ? 0.4 : 0.3);
  const rfrParUc = Math.round(rfrEstime / Math.max(1, uc));
  const mpr = getMaPrimeRenovBracketHorsIdf(nbPersonnesFoyer, rfrEstime);
  const hasRP = (profile.biens || []).some((b) => b.isRP || b.category === 'rp');
  const netMonthly = sal.netAvantIREuros / 12;

  const aides: ClaimableAide2026[] = [];

  // 1. Allocations Familiales (CAF — CSS L521-1, barème avril 2026 +0.8%)
  if (nbChildren >= 2) {
    const t1Cap = 79980 + Math.max(0, nbChildren - 2) * 6664;
    const t2Cap = 106604 + Math.max(0, nbChildren - 2) * 6664;
    const fullMonthly = nbChildren === 2 ? 152.25 : 347.32 + (nbChildren - 3) * 195.07;
    const mult = rfrEstime <= t1Cap ? 1 : rfrEstime <= t2Cap ? 0.5 : 0.25;
    const monthly = Math.round(fullMonthly * mult * 100) / 100;
    const trancheLbl = mult === 1 ? 'Tranche 1 (100 %)' : mult === 0.5 ? 'Tranche 2 (50 %)' : 'Tranche 3 (25 %)';
    aides.push({
      id: 'caf-alloc-fam',
      name: `Allocations familiales (${nbChildren} enfants)`,
      agency: 'CAF',
      category: 'famille',
      status: 'eligible',
      monthlyEstimateEuros: monthly,
      annualEstimateEuros: Math.round(monthly * 12),
      article: 'CSS Art. L521-1 (avril 2026)',
      reason: `${trancheLbl} — universelles dès 2 enfants à charge (<20 ans). Majoration +76,13 €/mois par enfant dès 14 ans.`,
      claimUrl: 'https://www.caf.fr/',
      claimLabel: 'caf.fr',
    });
  }

  // 2. Crédit d'impôt Emploi à Domicile 50% (URSSAF Avance Immédiate / DGFiP — CGI 199 sexdecies)
  const domCredit = Math.round(Math.min(profile.depensesEmploiDomicile || 0, Math.min(15000, 12000 + nbChildren * 1500)) * 0.5);
  aides.push({
    id: 'dgfip-emploi-dom',
    name: 'Crédit d’impôt Emploi à domicile (50 %)',
    agency: 'DGFiP / URSSAF',
    category: 'fiscal',
    status: domCredit > 0 ? 'eligible' : 'possible',
    annualEstimateEuros: domCredit,
    monthlyEstimateEuros: Math.round((domCredit / 12) * 100) / 100,
    article: 'CGI Art. 199 sexdecies',
    reason:
      domCredit > 0
        ? `Remboursable même si non imposable : ${domCredit.toLocaleString('fr-FR')} €/an (activable en temps réel via URSSAF Avance Immédiate).`
        : `Jusqu'à 6 000 € à 7 500 €/an remboursés (50 % de ménage, soutien scolaire, jardinage, garde à domicile).`,
    claimUrl: 'https://www.cesu.urssaf.fr/',
    claimLabel: 'cesu.urssaf.fr',
  });

  // 3. Crédit d'impôt Frais de Garde <6 ans (CGI 200 quater B) + PAJE / CMG
  if (nbYoungKids > 0 || (profile.depensesGardeEnfant || 0) > 0) {
    const gardeCredit = Math.round(Math.min(profile.depensesGardeEnfant || 0, Math.max(1, nbYoungKids) * 3500) * 0.5);
    aides.push({
      id: 'dgfip-garde-enfant',
      name: 'Crédit d’impôt Garde d’enfant <6 ans (50 %)',
      agency: 'DGFiP',
      category: 'fiscal',
      status: gardeCredit > 0 ? 'eligible' : 'possible',
      annualEstimateEuros: gardeCredit,
      monthlyEstimateEuros: Math.round((gardeCredit / 12) * 100) / 100,
      article: 'CGI Art. 200 quater B',
      reason:
        gardeCredit > 0
          ? `Crèche / assistante maternelle : ${gardeCredit.toLocaleString('fr-FR')} €/an remboursables (plafond 3 500 € de dépenses/enfant).`
          : `Jusqu'à 1 750 €/enfant/an remboursables pour crèche, halte-garderie ou assistante maternelle agréée.`,
      claimUrl: 'https://www.impots.gouv.fr/',
      claimLabel: 'impots.gouv.fr',
    });

    // PAJE Allocation de base (2026)
    const pajeCap = 37118 + Math.max(0, nbChildren - 1) * 6664 + (isCouple || nbAdults === 1 ? 11936 : 0);
    const pajeFullCap = Math.round(pajeCap * 0.8);
    if (rfrEstime <= pajeCap) {
      const m = rfrEstime <= pajeFullCap ? 198.16 : 99.09;
      aides.push({
        id: 'caf-paje-base',
        name: 'PAJE — Allocation de base (<3 ans) & CMG',
        agency: 'CAF',
        category: 'famille',
        status: 'eligible',
        monthlyEstimateEuros: m,
        annualEstimateEuros: Math.round(m * 12),
        article: 'CSS Art. L531-1 & L531-5',
        reason: `Sous le plafond PAJE (${pajeCap.toLocaleString('fr-FR')} €) : ${m.toFixed(2)} €/mois + Complément Libre Choix du Mode de Garde (CMG).`,
        claimUrl: 'https://www.caf.fr/',
        claimLabel: 'caf.fr',
      });
    } else {
      aides.push({
        id: 'caf-cmg',
        name: 'CMG — Complément Mode de Garde (universel)',
        agency: 'CAF / Pajemploi',
        category: 'famille',
        status: 'possible',
        monthlyEstimateEuros: 202,
        annualEstimateEuros: 2424,
        article: 'CSS Art. L531-5 (réforme 2025/2026)',
        reason: `Ouvert à tous les revenus si vous employez une assistante maternelle ou garde à domicile (taux horaire modulé selon ressources).`,
        claimUrl: 'https://www.pajemploi.urssaf.fr/',
        claimLabel: 'pajemploi.urssaf.fr',
      });
    }
  }

  // 4. Allocation de Rentrée Scolaire — ARS (CAF — CSS L543-1, 2026)
  if (nbChildren >= 1) {
    const arsCap = 28956 + (nbChildren - 1) * 6682;
    const arsPerKid = 445; // average of 426.87 / 450.41 / 466.02 € in 2026
    if (rfrEstime <= arsCap) {
      const total = arsPerKid * nbChildren;
      aides.push({
        id: 'caf-ars',
        name: `Allocation de Rentrée Scolaire (ARS · ${nbChildren} enf.)`,
        agency: 'CAF',
        category: 'famille',
        status: 'eligible',
        annualEstimateEuros: total,
        monthlyEstimateEuros: Math.round((total / 12) * 100) / 100,
        article: 'CSS Art. L543-1 (barème 2026)',
        reason: `RFR (${rfrEstime.toLocaleString('fr-FR')} €) ≤ plafond ARS (${arsCap.toLocaleString('fr-FR')} €) : 426,87 € à 466,02 € par enfant (6–18 ans).`,
        claimUrl: 'https://www.caf.fr/',
        claimLabel: 'caf.fr',
      });
    } else if (rfrEstime <= arsCap + 1500) {
      aides.push({
        id: 'caf-ars-diff',
        name: 'ARS différentielle (léger dépassement)',
        agency: 'CAF',
        category: 'famille',
        status: 'possible',
        annualEstimateEuros: Math.round(arsPerKid * 0.5),
        monthlyEstimateEuros: Math.round((arsPerKid * 0.5) / 12),
        article: 'CSS Art. L543-1',
        reason: `Dépassement modéré du plafond ARS (${arsCap.toLocaleString('fr-FR')} €) : éligible à l'ARS différentielle dégressive.`,
        claimUrl: 'https://www.caf.fr/',
        claimLabel: 'caf.fr',
      });
    }
  }

  // 5. Prime d'Activité (CAF — CSS L842-1, base 638.28 €/mois avril 2026)
  const paCapMonthly = 1950 + (isCouple ? 750 : 0) + nbChildren * 420;
  if (profile.salaireBrutAnnuel > 0 && netMonthly <= paCapMonthly) {
    // Simplified transparent estimate (real CAF formula mixes 61% activity income + individual bonus)
    const ratio = Math.max(0.12, Math.min(1, 1 - (netMonthly - 1100) / Math.max(600, paCapMonthly - 900)));
    const monthlyEst = Math.max(45, Math.round(ratio * (isCouple ? 310 : 225) + nbChildren * 45));
    aides.push({
      id: 'caf-prime-activite',
      name: 'Prime d’Activité (revenus d’activité)',
      agency: 'CAF',
      category: 'revenus',
      status: 'eligible',
      monthlyEstimateEuros: monthlyEst,
      annualEstimateEuros: monthlyEst * 12,
      article: 'CSS Art. L842-1 (base 638,28 €)',
      reason: `Revenu net mensuel (~${Math.round(netMonthly).toLocaleString('fr-FR')} €) sous le seuil indicatif (~${paCapMonthly.toLocaleString('fr-FR')} €/m). Déclaration trimestrielle sur caf.fr.`,
      claimUrl: 'https://www.caf.fr/allocataires/aides-et-demarches/droits-et-prestations/vie-professionnelle/la-prime-d-activite',
      claimLabel: 'caf.fr',
    });
  }

  // 6. Livret d'Épargne Populaire — LEP 2,5 % net (Banque de France — CMF L221-15, barème 2026)
  const lepCap =
    ir.parts <= 1
      ? 23028
      : ir.parts <= 1.5
        ? 26103
        : 35326 + Math.max(0, (ir.parts - 2) * 2) * 6149;
  const lepGainAnnual = (isCouple ? 2 : 1) * 250; // 2.5% net on 10,000 € cap per adult
  if (rfrEstime <= lepCap) {
    aides.push({
      id: 'bdf-lep',
      name: `Livret d’Épargne Populaire — LEP 2,5 % net`,
      agency: 'Banque de France',
      category: 'epargne',
      status: 'eligible',
      annualEstimateEuros: lepGainAnnual,
      monthlyEstimateEuros: Math.round((lepGainAnnual / 12) * 100) / 100,
      article: 'CMF Art. L221-15 (plafonds 2026)',
      reason: `RFR (${rfrEstime.toLocaleString('fr-FR')} €) ≤ plafond LEP (${Math.round(lepCap).toLocaleString('fr-FR')} € pour ${ir.parts} part${ir.parts > 1 ? 's' : ''}) : 10 000 € rémunérés à 2,5 % net d'impôt par adulte.`,
      claimUrl: 'https://www.service-public.fr/particuliers/vosdroits/F2367',
      claimLabel: 'service-public.fr',
    });
  } else if (rfrEstime <= lepCap + 4500) {
    aides.push({
      id: 'bdf-lep-near',
      name: 'LEP 2,5 % net (proche du plafond)',
      agency: 'Banque de France',
      category: 'epargne',
      status: 'ineligible',
      annualEstimateEuros: 0,
      monthlyEstimateEuros: 0,
      article: 'CMF Art. L221-15',
      reason: `RFR supérieur de ${Math.round(rfrEstime - lepCap).toLocaleString('fr-FR')} € au plafond LEP (${Math.round(lepCap).toLocaleString('fr-FR')} €). Un versement PER déductible peut réduire votre RFR sous le seuil.`,
      claimUrl: 'https://www.service-public.fr/particuliers/vosdroits/F2367',
      claimLabel: 'service-public.fr',
    });
  }

  // 7. Chèque Énergie 2026 (Code de l'énergie Art. R124-1: RFR/UC < 11 000 €)
  if (rfrParUc < 11000) {
    const amt =
      rfrParUc < 5700
        ? uc >= 2 ? 277 : uc > 1 ? 240 : 194
        : rfrParUc < 6800
          ? uc >= 2 ? 202 : uc > 1 ? 176 : 146
          : rfrParUc < 7850
            ? uc >= 2 ? 126 : uc > 1 ? 113 : 98
            : uc >= 2 ? 76 : uc > 1 ? 63 : 48;
    aides.push({
      id: 'energie-cheque',
      name: 'Chèque Énergie 2026',
      agency: 'Énergie',
      category: 'energie',
      status: 'eligible',
      annualEstimateEuros: amt,
      monthlyEstimateEuros: Math.round((amt / 12) * 100) / 100,
      article: 'Code de l’énergie Art. R124-1',
      reason: `RFR / UC (${rfrParUc.toLocaleString('fr-FR')} €) < 11 000 € (${uc.toFixed(1)} UC) : chèque de ${amt} € pour électricité, gaz ou fioul.`,
      claimUrl: 'https://chequeenergie.gouv.fr/',
      claimLabel: 'chequeenergie.gouv.fr',
    });
  }

  // 8. MaPrimeRénov' 2026 (ANAH — Profil couleur + rénovation énergétique)
  if (hasRP) {
    const estGrant = mpr.color === 'Bleu' ? 12000 : mpr.color === 'Jaune' ? 8000 : mpr.color === 'Violet' ? 4000 : 1500;
    aides.push({
      id: 'anah-mpr',
      name: `MaPrimeRénov’ 2026 — Profil ${mpr.color} (jusqu’à ${mpr.maxPct} %)`,
      agency: 'ANAH',
      category: 'logement',
      status: mpr.color === 'Rose' ? 'possible' : 'eligible',
      annualEstimateEuros: mpr.color === 'Rose' ? 0 : estGrant,
      monthlyEstimateEuros: 0,
      article: 'CCH Art. R321-12 (barème 2026)',
      reason:
        mpr.color === 'Rose'
          ? `Propriétaire RP en profil Rose : éligible au Parcours Accompagné (rénovation d'ampleur ≥2 classes DPE), aux Primes CEE et à l'Éco-PTZ 0 %.`
          : `Propriétaire RP en profil ${mpr.color} (${nbPersonnesFoyer} pers.) : jusqu'à ${mpr.maxPct} % de financement sur vos travaux de rénovation énergétique.`,
      claimUrl: 'https://www.maprimerenov.gouv.fr/',
      claimLabel: 'maprimerenov.gouv.fr',
    });

    // 9. Éco-PTZ 0% & Primes CEE (sans condition de ressources!)
    aides.push({
      id: 'logement-ecoptz-cee',
      name: 'Éco-PTZ à 0 % (jusqu’à 50 000 €) & Primes CEE',
      agency: 'France Rénov’',
      category: 'logement',
      status: 'eligible',
      annualEstimateEuros: 1200,
      monthlyEstimateEuros: 100,
      article: 'CGI Art. 244 quater U (sans cond. ressources)',
      reason: `Ouvert à TOUS les propriétaires sans plafond de revenus : prêt à taux zéro jusqu'à 50 000 € sur 20 ans + primes énergie CEE cumulables.`,
      claimUrl: 'https://france-renov.gouv.fr/',
      claimLabel: 'france-renov.gouv.fr',
    });
  } else {
    // 10. APL / ALS (Locataire sans RP) + PTZ Primo-accédant
    const aplCap = 18000 + (isCouple ? 7000 : 0) + nbChildren * 4500;
    if (rfrEstime <= aplCap) {
      const aplMonthly = Math.max(60, Math.round(180 + nbChildren * 65 - (rfrEstime / Math.max(1, aplCap)) * 120));
      aides.push({
        id: 'caf-apl',
        name: 'APL / ALS — Aide au Logement (locataire)',
        agency: 'CAF',
        category: 'logement',
        status: 'eligible',
        monthlyEstimateEuros: aplMonthly,
        annualEstimateEuros: aplMonthly * 12,
        article: 'CCH Art. L821-1',
        reason: `Sans résidence principale déclarée et RFR modéré (${rfrEstime.toLocaleString('fr-FR')} €) : simulez votre APL exacte selon votre loyer et zone.`,
        claimUrl: 'https://www.caf.fr/',
        claimLabel: 'caf.fr',
      });
    }
    const ptzCap = 49000 + (isCouple ? 24500 : 0) + nbChildren * 15000;
    if (rfrEstime <= ptzCap) {
      aides.push({
        id: 'logement-ptz',
        name: 'Prêt à Taux Zéro (PTZ 2026 · primo-accédant)',
        agency: 'ANIL / Banques',
        category: 'logement',
        status: 'possible',
        annualEstimateEuros: 0,
        monthlyEstimateEuros: 0,
        article: 'CCH Art. L31-10-1 (LF 2025/2026)',
        reason: `Non-propriétaire de votre RP et RFR sous plafond Zone A/B1 (~${ptzCap.toLocaleString('fr-FR')} €) : financez jusqu'à 50 % d'un premier achat neuf ou ancien avec travaux à 0 %.`,
        claimUrl: 'https://www.service-public.fr/particuliers/vosdroits/F10871',
        claimLabel: 'service-public.fr',
      });
    }
  }

  // 11. Complémentaire Santé Solidaire — CSS (Ameli — CSS L861-1)
  if (rfrParUc <= 13957) {
    const isFree = rfrParUc <= 10339;
    const saved = isFree ? 960 * nbAdults : 540 * nbAdults;
    aides.push({
      id: 'ameli-css',
      name: isFree ? 'Complémentaire Santé Solidaire (gratuite)' : 'Complémentaire Santé Solidaire (≤ 1 €/jour)',
      agency: 'Ameli',
      category: 'revenus',
      status: 'eligible',
      annualEstimateEuros: saved,
      monthlyEstimateEuros: Math.round(saved / 12),
      article: 'CSS Art. L861-1',
      reason: `RFR / UC (${rfrParUc.toLocaleString('fr-FR')} €) éligible à la mutuelle solidaire (${isFree ? '0 €/mois' : 'participation réduite ≤ 1 €/j'}) + tiers payant intégral.`,
      claimUrl: 'https://www.ameli.fr/',
      claimLabel: 'ameli.fr',
    });
  }

  // 12. Réduction Dons 75 % / 66 % (CGI 200) if active
  if (niches.reductionDonsEuros > 0) {
    aides.push({
      id: 'dgfip-dons',
      name: 'Réduction d’impôt Dons (75 % / 66 %)',
      agency: 'DGFiP',
      category: 'fiscal',
      status: 'eligible',
      annualEstimateEuros: Math.round(niches.reductionDonsEuros),
      monthlyEstimateEuros: Math.round((niches.reductionDonsEuros / 12) * 100) / 100,
      article: 'CGI Art. 200 (hors plafond 10 k€)',
      reason: `${Math.round(niches.reductionDonsEuros).toLocaleString('fr-FR')} € déduits directement de votre IR (déclaration case 7UD / 7UF).`,
      claimUrl: 'https://www.impots.gouv.fr/',
      claimLabel: 'impots.gouv.fr',
    });
  }

  // Sort: eligible first (by highest euro estimate), then possible, then ineligible
  const statusRank: Record<AideStatus, number> = { eligible: 0, possible: 1, ineligible: 2 };
  aides.sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) return statusRank[a.status] - statusRank[b.status];
    return b.annualEstimateEuros - a.annualEstimateEuros;
  });

  const eligibleAides = aides.filter((a) => a.status === 'eligible');
  const possibleAides = aides.filter((a) => a.status === 'possible');
  // Exclude one-off renovation grant from recurring annual total if needed, keep clean sum of recurring/annualized claimables
  const totalAnnualEligibleEuros = eligibleAides
    .filter((a) => a.id !== 'anah-mpr')
    .reduce((acc, a) => acc + a.annualEstimateEuros, 0);

  return {
    rfrEstime,
    partsFiscales: ir.parts,
    uc: Number(uc.toFixed(2)),
    rfrParUc,
    nbPersonnesFoyer,
    maPrimeRenovProfil: mpr.color,
    eligibleCount: eligibleAides.length,
    possibleCount: possibleAides.length,
    totalAnnualEligibleEuros: Math.round(totalAnnualEligibleEuros),
    aides,
  };
}
