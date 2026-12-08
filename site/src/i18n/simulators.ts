import type { Locale } from './translations';

export type SimDomain =
  | 'CDHR' | 'IR' | 'SALAIRE' | 'NICHES' | 'PFU' | 'CRYPTO'
  | 'IFI' | 'DMTO' | 'PV' | 'LMNP' | 'AV' | 'SUCC'
  | 'DIR' | 'IS' | 'MICRO' | 'TVA' | 'TS'
  | 'MALUS' | 'LPF'
  | 'DON' | 'PER' | 'BSPCE' | 'CFE';

export const PROOF_FILE: Record<SimDomain, string> = {
  CDHR: 'CDHR.lean',
  IR: 'ImpotSurLeRevenu.lean',
  SALAIRE: 'SalaireBrutNet.lean',
  NICHES: 'NichesFiscales.lean',
  PFU: 'PFU.lean',
  CRYPTO: 'CryptoPlusValues.lean',
  IFI: 'IFI.lean',
  DMTO: 'DMTO.lean',
  PV: 'PlusValuesImmobilieres.lean',
  LMNP: 'LMNPFoncier.lean',
  AV: 'AssuranceVieDonations.lean',
  SUCC: 'DroitsSuccession.lean',
  DIR: 'DirigeantSASUEURL.lean',
  IS: 'ImpotSurLesSocietes.lean',
  MICRO: 'MicroEntrepriseTVA.lean',
  TVA: 'TVA.lean',
  TS: 'TaxeSalaires.lean',
  MALUS: 'CIBSMalusEco.lean',
  LPF: 'LPFPrescriptionPenalites.lean',
  DON: 'DonationDemembrement.lean',
  PER: 'PER.lean',
  BSPCE: 'BSPCEAGA.lean',
  CFE: 'CFE.lean',
};

export interface SimUi {
  selectAria: string;
  catAria: string;
  simAria: string;
  tabs: Record<SimDomain, { label: string; tag: string }>;
  common: {
    couple: string;
    standard: string;
    optimal: string;
    exempt: string;
    outOfCap: string;
    income: string;
    part1: string;
    part2: string;
    part3: string;
    partIsole: string;
    metro: string;
    dom30: string;
    dom40: string;
    tmi: string;
    progressive: string;
    flatTax: string;
    realRegime: string;
    microRegime: string;
  };
  cdhr: { title: string; badge: string; plateauSingle: string; plateauCouple: string };
  ir: { title: string; badge: string; zoomDecote: string; zoomCehr: string; spikeNote: string };
  pfu: { title: string; dividend: string; baremeLbl: string };
  crypto: {
    title: string; badge: string; cession: string; acq: string; portfolio: string;
    pvLbl: string; pfuLbl: string; barLbl: string; optLbl: string; exemptBadge: string;
  };
  ifi: { title: string; badge: string; hump: string; cliffSvg: string; slopeSvg: string };
  dmto: {
    title: string; badge: string;
    opt500: string; opt450: string; opt380: string; optVefa: string;
    totalLbl: string; dmtoLbl: string; notaryLbl: string; vefaSaveLbl: string;
  };
  pv: { title: string; badge: string; gain: string; years: string; surtax: string };
  lmnp: {
    title: string; badge: string;
    optNonClasse: string; optClasse: string; optLong: string; optNue: string;
    rent: string; expenses: string; amort: string; renov: string;
    microLbl: string; realLbl: string; optLbl: string; deficitLbl: string;
  };
  av: {
    title: string; badge: string; primes: string; gains: string; abat779: string;
    beforeLbl: string; afterLbl: string; saveLbl: string; giftLbl: string;
    winAfter: string; winBefore: string;
  };
  succ: {
    title: string; share: string; abatement: string;
    optDirect: string; optSpouse: string; optSibling: string; optNonRel: string;
  };
  dir: {
    title: string; badge: string; budget: string; capital: string;
    sasuSal: string; sasuDiv: string; eurlSal: string; eurlDiv: string;
    netSuffix: string; over10Suffix: string; assumption: string;
  };
  is: { title: string; badge: string; profit: string; turnover: string; pme: string; normal: string };
  micro: {
    title: string; turnover: string;
    optBnc: string; optBicSrv: string; optBicSale: string; optNonClasse: string;
    exceeded: string; vatExempt: string; vatLiable: string; taxable: string;
  };
  tva: {
    title: string; badge: string;
    optHt: string; optTtc: string; optMargin: string;
    amount: string; saleTtc: string; buyTtc: string;
    htLbl: string; ttcLbl: string;
    rates: Record<string, string>;
  };
  ts: {
    title: string; badge: string; grossSalary: string; headcount: string;
    assoc: string; grossTax: string; netDue: string;
    optMetro: string; optDom: string; optGuyane: string;
    preset0: string; presetCliff: string; cliffSvg: string; slopeSvg: string;
    markerOut: string;
  };
  malus: {
    title: string; badge: string; mass: string; children: string; ev: string;
    co2Lbl: string; massLbl: string; totalLbl: string; slopeSvg: string; assumption: string;
  };
  lpf: {
    title: string; badge: string; year: string; duties: string; months: string;
    endLbl: string; intLbl: string; majLbl: string; totLbl: string; yearsUnit: string; perMonth: string;
    impOpts: Record<string, string>;
    circOpts: Record<string, string>;
    modeOpts: Record<string, string>;
  };
}

export const SIM_UI: Record<Locale, SimUi> = {
  fr: {
    selectAria: 'Choisir un simulateur',
    catAria: 'Filtrer les simulateurs par catégorie',
    simAria: 'Sélectionner un simulateur fiscal',
    tabs: {
      CDHR: { label: 'CDHR 20 % (Art. 224)', tag: '101,1 %' },
      IR: { label: 'IR + DOM + CEHR (197)', tag: '43,5 %' },
      SALAIRE: { label: 'Salaire Brut → Net & RGDU', tag: '+1 313 €' },
      NICHES: { label: 'Niches & Crédits (200-0 A)', tag: '10k / 18k €' },
      PFU: { label: 'PFU vs Barème (200 A)', tag: '53,2 %' },
      CRYPTO: { label: 'Crypto-Actifs (150 VH bis)', tag: '305 €' },
      IFI: { label: 'IFI (964 / 977)', tag: '+1 250 €' },
      DMTO: { label: 'Frais de Notaire / DMTO', tag: '5,00 % LF26' },
      PV: { label: 'PV Immo & Surtaxe (150 VC)', tag: '67,2 %' },
      LMNP: { label: 'LMNP & Foncier (Le Meur)', tag: '15k / 83,6k €' },
      AV: { label: 'Assurance-Vie (990 I / 757 B)', tag: '±70 ans' },
      SUCC: { label: 'Succession (777 / 779)', tag: '14 preuves' },
      DIR: { label: 'SASU vs EURL Dirigeant', tag: 'seuil 10 %' },
      IS: { label: 'IS PME (Art. 219)', tag: '+4 250 €' },
      MICRO: { label: 'Micro & Franchise TVA', tag: '50-0 / 293 B' },
      TVA: { label: 'TVA & Marge (Art. 278)', tag: '20 % / DOM' },
      TS: { label: 'Taxe Salaires (231 / 1679)', tag: '+571,75 €' },
      MALUS: { label: 'CIBS Malus CO₂ & Masse', tag: '80k € max' },
      LPF: { label: 'LPF Prescription & Pénalités', tag: '3/6/10 ans' },
      DON: { label: 'Donation & Usufruit (669)', tag: '+10 % / 10 ans' },
      PER: { label: 'PER Retraite (163 quat.)', tag: '4,8k–38,4k €' },
      BSPCE: { label: 'BSPCE & AGA (163 bis G)', tag: '3 ans / 300k €' },
      CFE: { label: 'CFE Cotisation Min. (1647 D)', tag: '6 falaises CA' },
    },
    common: {
      couple: 'Couple', standard: 'Standard', optimal: 'Optimal', exempt: 'Exonéré', outOfCap: 'Hors plafond',
      income: 'Revenu (€)', part1: '1 part', part2: '2 parts', part3: '3 parts', partIsole: 'Parent isolé (2p)',
      metro: 'Métropole', dom30: 'DOM -30 %', dom40: 'Guyane/Mayotte -40 %',
      tmi: 'TMI', progressive: 'Barème', flatTax: 'PFU 31,4 %', realRegime: 'Réel', microRegime: 'Micro',
    },
    cdhr: {
      title: 'CDHR 20 % — CGI Art. 224 (LF 2025/2026)',
      badge: 'Prouvé Lean 4 : 101,1 % de taux marginal combiné',
      plateauSingle: 'Plateau 101,1 % : 298 k€ → 330 k€',
      plateauCouple: 'Plateau 101,1 % (couple) : 615 k€ → 660 k€',
    },
    ir: {
      title: 'IR + DOM + CEHR — CGI Art. 197 & 223 sexies',
      badge: 'Prouvé Lean 4 : pic à 43,5 % à 29 579 €',
      zoomDecote: 'Zoom Décote (10k–42k €)',
      zoomCehr: 'Vue étendue & CEHR (10k–600k €)',
      spikeNote: 'Pic 43,5 % (29 579 €)',
    },
    pfu: {
      title: 'PFU 31,4 % vs. Barème Progressif (CGI Art. 200 A & Art. 158 3-2°)',
      dividend: 'Dividende (€)',
      baremeLbl: 'Barème (40 % + 6,8 % CSG)',
    },
    crypto: {
      title: 'Plus-Values Crypto-Actifs — CGI Art. 150 VH bis & 200 C',
      badge: 'Prouvé Lean 4 : saut de +86,66 € à 306 €',
      cession: 'Cession (€)', acq: 'Prix acq. total (€)', portfolio: 'Portefeuille (€)',
      pvLbl: 'Plus-value imposable (Art. 150 VH bis)',
      pfuLbl: 'PFU 31,4 % (12,8 % IR + 18,6 % PS)',
      barLbl: 'Option Barème', optLbl: 'Régime optimal', exemptBadge: 'Exonéré ≤ 305 €',
    },
    ifi: {
      title: 'IFI — CGI Art. 964 & 977',
      badge: 'Prouvé Lean 4 : falaise +1 250 € & pente 1,95 % > 1,50 %',
      hump: 'Décote 1,95 % !',
      cliffSvg: 'Falaise +1 250,02 € à 1,3 M€',
      slopeSvg: 'Pente 1,95 % (> 1,50 % taux max !)',
    },
    dmto: {
      title: 'Frais de Notaire & DMTO 2026 — CGI Art. 1594 D, 1584, 1647 V & A444-91',
      badge: 'LF 2025/2026 Plafond 5,00 %',
      opt500: 'Ancien — Dépt. 5,00 % (LF 2025/2026)',
      opt450: 'Ancien — Dépt. 4,50 % / Primo-accédant',
      opt380: 'Ancien — Dépt. 3,80 % (Indre / Mayotte)',
      optVefa: 'Neuf / VEFA (TPF 0,715 %)',
      totalLbl: 'Total frais (hors débours)',
      dmtoLbl: 'Droits DMTO (Trésor public)',
      notaryLbl: 'Émoluments notaire TTC (A444-91)',
      vefaSaveLbl: 'Économie si Neuf / VEFA',
    },
    pv: {
      title: 'Plus-values immobilières & Surtaxe (CGI Art. 150 VC & 1609 nonies G)',
      badge: 'Prouvé Lean 4 : falaise +500 € & taux marginal 67,2 %',
      gain: 'Gain (€)', years: 'Années', surtax: 'Surtaxe',
    },
    lmnp: {
      title: 'Location Meublée (LMNP) vs. Nue & Loi Le Meur — CGI Art. 32, 50-0, 156 I-3°',
      badge: 'CGI Art. 50-0 (2026) : 15 000 € / 83 600 €',
      optNonClasse: 'Meublé tourisme non classé (Airbnb : 15 k€ / 30 %)',
      optClasse: 'Meublé tourisme classé (83,6 k€ / 50 %)',
      optLong: 'LMNP longue durée (83,6 k€ / 50 %)',
      optNue: 'Location nue / Micro-Foncier (15 k€ / 30 %)',
      rent: 'Loyers (€)', expenses: 'Charges (€)', amort: 'Amort. (€)', renov: 'Réno. énerg. (21,4 k€)',
      microLbl: 'Impôt Micro', realLbl: 'Impôt Régime Réel', optLbl: 'Régime optimal',
      deficitLbl: 'Déficit foncier imputable global (Art. 156)',
    },
    av: {
      title: 'Assurance-Vie : Avant 70 ans (990 I) vs. Après 70 ans (757 B)',
      badge: 'Croisement prouvé Lean 4 : gains 100 % exonérés après 70 ans',
      primes: 'Primes versées (€)', gains: 'Plus-values / gains (€)', abat779: 'Abattement 779 restant (€)',
      beforeLbl: 'Taxe Avant 70 ans (Art. 990 I sur',
      afterLbl: 'Taxe Après 70 ans (Art. 757 B, gains 0 € !)',
      saveLbl: 'Avantage',
      giftLbl: 'Plafond don exonéré / parent / 15 ans (779 + 790 G)',
      winAfter: 'Après 70 ans (Art. 757 B)',
      winBefore: 'Avant 70 ans (Art. 990 I)',
    },
    succ: {
      title: 'Droits de succession (CGI Art. 777 & 779 — 14 théorèmes noyau)',
      share: 'Part nette (€)', abatement: 'Abattement',
      optDirect: 'Ligne directe (100 k€)', optSpouse: 'Conjoint / PACS (0 €)',
      optSibling: 'Frère / Sœur (15 932 €)', optNonRel: 'Non-parent (60 %)',
    },
    dir: {
      title: 'Dirigeant SASU vs. EURL — Arbitrage Salaire / Dividendes',
      badge: 'CGI Art. 219, 200 A, 197 + CSS L131-6',
      budget: 'Budget société (€)', capital: 'Capital EURL (€)',
      sasuSal: 'SASU 100 % Salaire', sasuDiv: 'SASU 100 % Dividendes',
      eurlSal: 'EURL TNS 100 % Salaire', eurlDiv: 'EURL Dividendes',
      netSuffix: 'net', over10Suffix: 'surcoût > 10 % cap.',
      assumption: 'Hypothèses simplifiées : cotisations sociales estimées à taux moyens fixes (~82 % assimilé salarié SASU, ~45 % TNS EURL, hors tranches PASS et PUMA). Les formules IS/IR/PFU sont exactes.',
    },
    is: {
      title: 'IS PME — CGI Art. 219 I-b',
      badge: 'Prouvé Lean 4 : falaise +4 250 € à CA = 10 000 001 €',
      profit: 'Bénéfice (€)', turnover: 'CA (€)', pme: '15 % PME', normal: '25 % normal',
    },
    micro: {
      title: 'Micro-Entreprise & Franchise en base de TVA (CGI Art. 50-0, 102 ter, 293 B)',
      turnover: 'CA HT (€)',
      optBnc: 'Micro-BNC (83 600 € · 34 %)',
      optBicSrv: 'Micro-BIC Services (83 600 € · 50 %)',
      optBicSale: 'Micro-BIC Ventes (203 100 € · 71 %)',
      optNonClasse: 'Meublé non classé (15 000 € · 30 %)',
      exceeded: 'Dépassé', vatExempt: 'Franchise', vatLiable: 'Assujetti', taxable: 'Imposable',
    },
    tva: {
      title: 'TVA Métropole, DOM, Corse & Marge — CGI Art. 278, 296, 297 A',
      badge: '~46 % des recettes fiscales de l’État',
      optHt: 'HT → TTC', optTtc: 'TTC → HT', optMargin: 'TVA sur la marge (Art. 297 A)',
      amount: 'Montant (€)', saleTtc: 'Vente TTC (€)', buyTtc: 'Achat TTC (€)',
      htLbl: 'Montant HT', ttcLbl: 'Montant TTC',
      rates: {
        normal20: '20,0 % — Normal (Art. 278)',
        intermediaire10: '10,0 % — Intermédiaire (Art. 278 bis)',
        reduit55: '5,5 % — Réduit (Art. 278-0 bis)',
        superReduit21: '2,1 % — Super-réduit (Art. 281 quater)',
        domNormal85: '8,5 % — DOM Normal (Art. 296)',
        domReduit21: '2,1 % — DOM Réduit (Art. 296)',
        corse09: '0,9 % — Corse spécial (Art. 297)',
        exonere0: '0,0 % — Guyane / Mayotte / Export',
      },
    },
    ts: {
      title: 'Taxe sur les Salaires 2026 — CGI Art. 231, 1679 & 1679 A',
      badge: 'Découverte Lean 4 : falaise +571,75 € à 1 201 € !',
      grossSalary: 'Salaire brut/an (€)', headcount: 'Effectif', assoc: 'Association (-24 256 €)',
      grossTax: 'Brut', netDue: 'Net à payer',
      optMetro: 'Métropole (4,25 / 8,50 / 13,60 %)',
      optDom: 'Guadeloupe / Martinique / Réunion (2,95 %)',
      optGuyane: 'Guyane / Mayotte (2,55 %)',
      preset0: '1 200 € brut (0 € net)', presetCliff: '1 201 € brut (+571,75 € !)',
      cliffSvg: 'Saut +571,75 € à 1 201 €',
      slopeSvg: 'Pente marginale 1,75× (1 201 € → 2 040 €)',
      markerOut: 'Hors fenêtre 800–2 500 €',
    },
    malus: {
      title: 'Malus Écologique CO₂ & Masse 2026 — CIBS Art. L421-62, L421-75 & L421-79',
      badge: 'Barème CIBS 2026 exact (84 tranches) · 3 111 €/g max',
      mass: 'Masse', children: 'Enfants', ev: '100 % Électrique (L421-79)',
      co2Lbl: 'Malus CO₂', massLbl: 'Malus Masse', totalLbl: 'Total cumulé (plafond 80 000 €)',
      slopeSvg: '3 111 € / gramme (183–191 g)',
      assumption: 'Note : l’exonération 100 % électrique modélise le régime de base CIBS L421-79 (avant conditions d’éco-score applicables à compter du 1er juillet 2026).',
    },
    lpf: {
      title: 'Prescription Fiscale & Pénalités — LPF Art. L169, L176, L180, L186 + CGI 1727–1729',
      badge: 'Droit à l’erreur (-50 %) vs. 80 % Fraude',
      year: 'Année', duties: 'Droits (€)', months: 'Mois',
      endLbl: 'Fin du délai de reprise', intLbl: 'Intérêts de retard', majLbl: 'Majoration',
      totLbl: 'Coût total pénalités (hors principal)', yearsUnit: 'ans', perMonth: '/mois',
      impOpts: {
        irIs: 'IR / IS (LPF L169)', tva: 'TVA (LPF L176)',
        ifiEnregDeclare: 'IFI / Enreg. déclaré (LPF L180)', ifiEnregOmis: 'IFI / Enreg. non déclaré (LPF L186)',
      },
      circOpts: {
        standard: 'Bonne foi (0 % maj.)',
        depotTardifSansMD: 'Dépôt tardif sans mise en demeure (10 %)',
        manquementDelibere: 'Manquement délibéré (40 %)',
        activiteOcculte: 'Activité occulte / compte étranger (10 ans + 80 %)',
        manoeuvreFrauduleuse: 'Manœuvres frauduleuses / abus de droit (80 %)',
      },
      modeOpts: {
        spontanee1727V: 'Régul. spontanée Art. 1727 V (-50 % intérêts)',
        pendantControleL62: 'Régul. en contrôle LPF L62 (-30 %)',
        aucune: 'Redressement standard (0,20 %/mois)',
      },
    },
  },

  en: {
    selectAria: 'Choose a simulator',
    catAria: 'Filter simulators by category',
    simAria: 'Select a tax simulator',
    tabs: {
      CDHR: { label: 'CDHR 20% (Art. 224)', tag: '101.1%' },
      IR: { label: 'Income Tax + DOM + CEHR', tag: '43.5%' },
      SALAIRE: { label: 'Gross → Net Salary & RGDU', tag: '+€1,313' },
      NICHES: { label: 'Tax Credits & Cap (200-0 A)', tag: '€10k / €18k' },
      PFU: { label: 'Flat Tax vs Scale (200 A)', tag: '53.2%' },
      CRYPTO: { label: 'Crypto Gains (150 VH bis)', tag: '€305 cliff' },
      IFI: { label: 'IFI Wealth Tax (964/977)', tag: '+€1,250' },
      DMTO: { label: 'Notary Fees / DMTO', tag: '5.00% LF26' },
      PV: { label: 'Property Gains & Surtax', tag: '67.2%' },
      LMNP: { label: 'Rental LMNP & Le Meur', tag: '€15k / €83.6k' },
      AV: { label: 'Life Insurance (990 I / 757 B)', tag: '±70 yrs' },
      SUCC: { label: 'Inheritance Tax (777/779)', tag: '14 proofs' },
      DIR: { label: 'Founder SASU vs EURL', tag: '10% cap' },
      IS: { label: 'SME Corporate Tax (219)', tag: '+€4,250' },
      MICRO: { label: 'Micro-Business & VAT', tag: '50-0 / 293 B' },
      TVA: { label: 'VAT & Margin Scheme (278)', tag: '20% / DOM' },
      TS: { label: 'Payroll Tax (231 / 1679)', tag: '+€571.75' },
      MALUS: { label: 'CIBS CO₂ & Mass Malus', tag: '€80k max' },
      LPF: { label: 'LPF Audits & Penalties', tag: '3/6/10 yrs' },
      DON: { label: 'Gift & Usufruct (Art. 669)', tag: '+10% / 10 yrs' },
      PER: { label: 'PER Retirement (163 quat.)', tag: '€4.8k–38.4k' },
      BSPCE: { label: 'BSPCE & Free Shares (AGA)', tag: '3y / €300k' },
      CFE: { label: 'CFE Local Business Tax', tag: '6 CA cliffs' },
    },
    common: {
      couple: 'Couple', standard: 'Standard', optimal: 'Optimal', exempt: 'Exempt', outOfCap: 'Above cap',
      income: 'Income (€)', part1: '1 share (single)', part2: '2 shares (couple)', part3: '3 shares (family)', partIsole: 'Single parent (2p)',
      metro: 'Mainland France', dom30: 'Overseas -30%', dom40: 'Guiana/Mayotte -40%',
      tmi: 'MTR', progressive: 'Progressive', flatTax: '31.4% PFU', realRegime: 'Actual (Réel)', microRegime: 'Micro',
    },
    cdhr: {
      title: 'CDHR 20% Minimum Tax — CGI Art. 224 (LF 2025/2026)',
      badge: 'Lean 4 Proven: 101.1% Combined MTR',
      plateauSingle: '101.1% plateau: €298k → €330k',
      plateauCouple: '101.1% plateau (couple): €615k → €660k',
    },
    ir: {
      title: 'Income Tax + Overseas + CEHR — CGI Art. 197 & 223 sexies',
      badge: 'Lean 4 Proven: 43.5% Spike at €29,579',
      zoomDecote: 'Décote Zoom (€10k–€42k)',
      zoomCehr: 'Full Range & CEHR (€10k–€600k)',
      spikeNote: '43.5% spike (€29,579)',
    },
    pfu: {
      title: '31.4% Flat Tax (PFU) vs. Progressive Scale (CGI Art. 200 A & 158 3-2°)',
      dividend: 'Dividend (€)',
      baremeLbl: 'Progressive (40% + 6.8% CSG)',
    },
    crypto: {
      title: 'Crypto-Asset Capital Gains — CGI Art. 150 VH bis & 200 C',
      badge: 'Lean 4 Proven: +€86.66 Cliff at €306',
      cession: 'Sale proceeds (€)', acq: 'Total cost basis (€)', portfolio: 'Portfolio value (€)',
      pvLbl: 'Taxable gain (Art. 150 VH bis)',
      pfuLbl: '31.4% PFU (12.8% IR + 18.6% PS)',
      barLbl: 'Progressive Option', optLbl: 'Optimal Regime', exemptBadge: 'Exempt ≤ €305',
    },
    ifi: {
      title: 'Real Estate Wealth Tax (IFI) — CGI Art. 964 & 977',
      badge: 'Lean 4 Proven: +€1,250 Cliff & 1.95% > 1.50%',
      hump: '1.95% décote hump!',
      cliffSvg: '+€1,250.02 cliff at €1.3M',
      slopeSvg: '1.95% slope (> 1.50% top rate!)',
    },
    dmto: {
      title: 'Notary Fees & DMTO 2026 — CGI Art. 1594 D, 1584, 1647 V & A444-91',
      badge: 'LF 2025/2026 5.00% Cap',
      opt500: 'Resale — Dept. 5.00% (LF 2025/2026)',
      opt450: 'Resale — Dept. 4.50% / First-time buyer',
      opt380: 'Resale — Dept. 3.80% (Indre / Mayotte)',
      optVefa: 'New Build / VEFA (0.715% TPF)',
      totalLbl: 'Total fees (excl. disbursements)',
      dmtoLbl: 'Transfer Taxes (DMTO)',
      notaryLbl: 'Regulated Notary Fees incl. VAT (A444-91)',
      vefaSaveLbl: 'Savings vs. New Build / VEFA',
    },
    pv: {
      title: 'Real Estate Capital Gains & Surtax (CGI Art. 150 VC & 1609 nonies G)',
      badge: 'Lean 4 Proven: +€500 Cliff & 67.2% MTR',
      gain: 'Gain (€)', years: 'Holding years', surtax: 'Surtax',
    },
    lmnp: {
      title: 'Furnished Rental (LMNP) vs. Unfurnished & Loi Le Meur — CGI Art. 32, 50-0, 156 I-3°',
      badge: 'CGI Art. 50-0 (2026): €15,000 / €83,600',
      optNonClasse: 'Unclassified tourist rental (Airbnb: €15k / 30%)',
      optClasse: 'Classified tourist rental (€83.6k / 50%)',
      optLong: 'Long-term furnished LMNP (€83.6k / 50%)',
      optNue: 'Unfurnished / Micro-Foncier (€15k / 30%)',
      rent: 'Gross rent (€)', expenses: 'Expenses (€)', amort: 'Depr. (€)', renov: 'Energy retrofit (€21.4k)',
      microLbl: 'Micro Tax', realLbl: 'Actual Regime Tax', optLbl: 'Optimal Regime',
      deficitLbl: 'Deductible Rental Deficit (Art. 156)',
    },
    av: {
      title: 'Life Insurance: Before Age 70 (990 I) vs. After Age 70 (757 B)',
      badge: 'Lean 4 Crossover Proven: Gains 100% Exempt After 70',
      primes: 'Premiums paid (€)', gains: 'Investment gains (€)', abat779: 'Remaining Art. 779 allowance (€)',
      beforeLbl: 'Tax Before 70 (Art. 990 I on',
      afterLbl: 'Tax After 70 (Art. 757 B, €0 on gains!)',
      saveLbl: 'Advantage',
      giftLbl: 'Tax-free gift cap / parent / 15 yrs (779 + 790 G)',
      winAfter: 'After 70 (Art. 757 B)',
      winBefore: 'Before 70 (Art. 990 I)',
    },
    succ: {
      title: 'Inheritance Tax (CGI Art. 777 & 779 — 14 Kernel Theorems)',
      share: 'Net share (€)', abatement: 'Allowance',
      optDirect: 'Direct line (€100k)', optSpouse: 'Spouse / PACS (€0)',
      optSibling: 'Sibling (€15,932)', optNonRel: 'Unrelated (60%)',
    },
    dir: {
      title: 'Founder SASU vs. EURL — Salary vs. Dividends Arbitrage',
      badge: 'CGI Art. 219, 200 A, 197 + CSS L131-6',
      budget: 'Company budget (€)', capital: 'EURL share capital (€)',
      sasuSal: 'SASU 100% Salary', sasuDiv: 'SASU 100% Dividends',
      eurlSal: 'EURL TNS 100% Salary', eurlDiv: 'EURL Dividends',
      netSuffix: 'net', over10Suffix: 'penalty >10% cap.',
      assumption: 'Modeling assumptions: social contributions use flat average ratios (~82% SASU payroll, ~45% EURL TNS, excluding PASS ceilings & PUMA). Corporate tax, IR, and PFU formulas are exact.',
    },
    is: {
      title: 'SME Corporate Tax (IS) — CGI Art. 219 I-b',
      badge: 'Lean 4 Proven: +€4,250 Cliff at Turnover = €10,000,001',
      profit: 'Profit (€)', turnover: 'Turnover (€)', pme: '15% SME', normal: '25% standard',
    },
    micro: {
      title: 'Micro-Business & VAT Exemption Thresholds (CGI Art. 50-0, 102 ter, 293 B)',
      turnover: 'Annual Turnover excl. VAT (€)',
      optBnc: 'Micro-BNC (€83,600 · 34%)',
      optBicSrv: 'Micro-BIC Services (€83,600 · 50%)',
      optBicSale: 'Micro-BIC Goods (€203,100 · 71%)',
      optNonClasse: 'Unclassified tourist (€15,000 · 30%)',
      exceeded: 'Exceeded', vatExempt: 'VAT Exempt', vatLiable: 'VAT Liable', taxable: 'Taxable base',
    },
    tva: {
      title: 'French VAT (Mainland, DOM, Corsica & Margin) — CGI Art. 278, 296, 297 A',
      badge: '~46% of French State tax revenue',
      optHt: 'Excl. VAT → Incl. VAT', optTtc: 'Incl. VAT → Excl. VAT', optMargin: 'Margin scheme (Art. 297 A)',
      amount: 'Amount (€)', saleTtc: 'Sale incl. VAT (€)', buyTtc: 'Purchase incl. VAT (€)',
      htLbl: 'Net (HT)', ttcLbl: 'Gross (TTC)',
      rates: {
        normal20: '20.0% — Standard (Art. 278)',
        intermediaire10: '10.0% — Intermediate (Art. 278 bis)',
        reduit55: '5.5% — Reduced (Art. 278-0 bis)',
        superReduit21: '2.1% — Super-reduced (Art. 281 quater)',
        domNormal85: '8.5% — Overseas Standard (Art. 296)',
        domReduit21: '2.1% — Overseas Reduced (Art. 296)',
        corse09: '0.9% — Corsica Special (Art. 297)',
        exonere0: '0.0% — Guiana / Mayotte / Export',
      },
    },
    ts: {
      title: 'Payroll Tax (Taxe sur les Salaires 2026) — CGI Art. 231, 1679 & 1679 A',
      badge: 'Lean 4 Discovery: +€571.75 Cliff at €1,201!',
      grossSalary: 'Gross salary/yr (€)', headcount: 'Headcount', assoc: 'Non-profit (-€24,256)',
      grossTax: 'Gross', netDue: 'Net payable',
      optMetro: 'Mainland (4.25 / 8.50 / 13.60%)',
      optDom: 'Guadeloupe / Martinique / Réunion (2.95%)',
      optGuyane: 'Guiana / Mayotte (2.55%)',
      preset0: '€1,200 gross (€0 net)', presetCliff: '€1,201 gross (+€571.75!)',
      cliffSvg: '+€571.75 instant cliff at €1,201',
      slopeSvg: '1.75× marginal slope (€1,201 → €2,040)',
      markerOut: 'Outside €800–€2,500 chart window',
    },
    malus: {
      title: '2026 CO₂ & Mass Vehicle Malus — CIBS Art. L421-62, L421-75 & L421-79',
      badge: 'Exact 84-Point 2026 CIBS Curve · €3,111/g Top Slope',
      mass: 'Mass', children: 'Children', ev: '100% Electric (L421-79)',
      co2Lbl: 'CO₂ Malus', massLbl: 'Mass Malus', totalLbl: 'Combined Total (€80,000 cap)',
      slopeSvg: '€3,111 / gram (183–191 g)',
      assumption: 'Note: 100% electric exemption reflects base CIBS L421-79 rules (excluding post-July 2026 eco-score conditions on mass malus).',
    },
    lpf: {
      title: 'Tax Audit Limitation Periods & Penalties — LPF L169–L186 + CGI 1727–1729',
      badge: 'Right to Error (-50%) vs. 80% Fraud',
      year: 'Tax year', duties: 'Tax due (€)', months: 'Months',
      endLbl: 'Statute of limitations ends', intLbl: 'Late interest', majLbl: 'Surcharge',
      totLbl: 'Total penalties (excl. principal)', yearsUnit: 'yrs', perMonth: '/mo',
      impOpts: {
        irIs: 'Income / Corp Tax (LPF L169)', tva: 'VAT (LPF L176)',
        ifiEnregDeclare: 'IFI / Registration filed (LPF L180)', ifiEnregOmis: 'IFI / Registration omitted (LPF L186)',
      },
      circOpts: {
        standard: 'Good faith (0% surcharge)',
        depotTardifSansMD: 'Late filing w/o notice (10%)',
        manquementDelibere: 'Deliberate breach (40%)',
        activiteOcculte: 'Hidden activity / foreign account (10 yrs + 80%)',
        manoeuvreFrauduleuse: 'Fraudulent maneuvers / abuse of law (80%)',
      },
      modeOpts: {
        spontanee1727V: 'Spontaneous correction Art. 1727 V (-50% interest)',
        pendantControleL62: 'During audit LPF L62 (-30% interest)',
        aucune: 'Standard reassessment (0.20%/mo)',
      },
    },
  },

  de: {
    selectAria: 'Simulator auswählen',
    catAria: 'Simulatoren nach Kategorie filtern',
    simAria: 'Steuersimulator auswählen',
    tabs: {
      CDHR: { label: 'CDHR 20 % (Art. 224)', tag: '101,1 %' },
      IR: { label: 'ESt + DOM + CEHR (197)', tag: '43,5 %' },
      SALAIRE: { label: 'Brutto → Netto & RGDU', tag: '+1.313 €' },
      NICHES: { label: 'Steuergutschriften (200-0 A)', tag: '10k / 18k €' },
      PFU: { label: 'PFU vs. Tarif (200 A)', tag: '53,2 %' },
      CRYPTO: { label: 'Krypto-Gewinne (150 VH bis)', tag: '305 €' },
      IFI: { label: 'IFI Vermögensteuer', tag: '+1.250 €' },
      DMTO: { label: 'Notarkosten / DMTO', tag: '5,00 % LF26' },
      PV: { label: 'Immobiliengewinn & Zuschlag', tag: '67,2 %' },
      LMNP: { label: 'Vermietung LMNP & Le Meur', tag: '15k / 83,6k €' },
      AV: { label: 'Lebensversicherung (990 I/757 B)', tag: '±70 J.' },
      SUCC: { label: 'Erbschaftsteuer (777/779)', tag: '14 Beweise' },
      DIR: { label: 'Gründer SASU vs. EURL', tag: '10 %-Grenze' },
      IS: { label: 'KMU-Körperschaftsteuer', tag: '+4.250 €' },
      MICRO: { label: 'Micro-Unternehmen & USt', tag: '50-0 / 293 B' },
      TVA: { label: 'USt & Differenzbesteuerung', tag: '20 % / DOM' },
      TS: { label: 'Lohnsummensteuer (1679)', tag: '+571,75 €' },
      MALUS: { label: 'CIBS CO₂- & Gewichtsmalus', tag: '80k € max' },
      LPF: { label: 'LPF Verjährung & Strafen', tag: '3/6/10 J.' },
      DON: { label: 'Schenkung & Nießbrauch (669)', tag: '+10 % / 10 J.' },
      PER: { label: 'PER Altersvorsorge (163 q.)', tag: '4,8k–38,4k €' },
      BSPCE: { label: 'BSPCE & Gratisaktien (AGA)', tag: '3 J. / 300k €' },
      CFE: { label: 'CFE Mindestbemessung (1647 D)', tag: '6 Umsatz-Stufen' },
    },
    common: {
      couple: 'Paar', standard: 'Standard', optimal: 'Optimal', exempt: 'Steuerfrei', outOfCap: 'Über Grenze',
      income: 'Einkommen (€)', part1: '1 Anteil (Ledig)', part2: '2 Anteile (Paar)', part3: '3 Anteile (Familie)', partIsole: 'Alleinerziehend (2p)',
      metro: 'Festland', dom30: 'DOM -30 %', dom40: 'Guyana/Mayotte -40 %',
      tmi: 'Grenzsteuersatz', progressive: 'Tarif', flatTax: 'PFU 31,4 %', realRegime: 'Realer Satz', microRegime: 'Micro',
    },
    cdhr: {
      title: 'CDHR 20 % Mindeststeuer — CGI Art. 224 (LF 2025/2026)',
      badge: 'Lean 4 bewiesen: 101,1 % kombinierter Grenzsteuersatz',
      plateauSingle: '101,1 %-Plateau: 298 T€ → 330 T€',
      plateauCouple: '101,1 %-Plateau (Paar): 615 T€ → 660 T€',
    },
    ir: {
      title: 'Einkommensteuer + DOM + CEHR — CGI Art. 197 & 223 sexies',
      badge: 'Lean 4 bewiesen: 43,5 %-Spitze bei 29.579 €',
      zoomDecote: 'Décote-Zoom (10k–42k €)',
      zoomCehr: 'Vollbereich & CEHR (10k–600k €)',
      spikeNote: '43,5 %-Spitze (29.579 €)',
    },
    pfu: {
      title: 'PFU 31,4 % vs. Progressiver Tarif (CGI Art. 200 A & 158 3-2°)',
      dividend: 'Dividende (€)',
      baremeLbl: 'Tarif (40 % + 6,8 % CSG)',
    },
    crypto: {
      title: 'Krypto-Veräußerungsgewinne — CGI Art. 150 VH bis & 200 C',
      badge: 'Lean 4 bewiesen: +86,66 € Sprung bei 306 €',
      cession: 'Verkaufserlös (€)', acq: 'Anschaffungskosten (€)', portfolio: 'Portfoliowert (€)',
      pvLbl: 'Steuerpflichtiger Gewinn (Art. 150 VH bis)',
      pfuLbl: 'PFU 31,4 % (12,8 % ESt + 18,6 % PS)',
      barLbl: 'Tarif-Option', optLbl: 'Optimales Regime', exemptBadge: 'Steuerfrei ≤ 305 €',
    },
    ifi: {
      title: 'Immobilien-Vermögensteuer (IFI) — CGI Art. 964 & 977',
      badge: 'Lean 4 bewiesen: +1.250 € Sprung & 1,95 % > 1,50 %',
      hump: '1,95 %-Décote-Stufe!',
      cliffSvg: '+1.250,02 € Sprung bei 1,3 Mio. €',
      slopeSvg: '1,95 % Steigung (> 1,50 % Höchstsatz!)',
    },
    dmto: {
      title: 'Notarkosten & DMTO 2026 — CGI Art. 1594 D, 1584, 1647 V & A444-91',
      badge: 'LF 2025/2026 Obergrenze 5,00 %',
      opt500: 'Bestand — Dept. 5,00 % (LF 2025/2026)',
      opt450: 'Bestand — Dept. 4,50 % / Erstkäufer',
      opt380: 'Bestand — Dept. 3,80 % (Indre / Mayotte)',
      optVefa: 'Neubau / VEFA (0,715 % TPF)',
      totalLbl: 'Gesamtkosten (ohne Auslagen)',
      dmtoLbl: 'Grunderwerbsteuer (DMTO)',
      notaryLbl: 'Notargebühren inkl. USt (A444-91)',
      vefaSaveLbl: 'Ersparnis bei Neubau / VEFA',
    },
    pv: {
      title: 'Immobilien-Veräußerungsgewinne & Zuschlag (CGI Art. 150 VC & 1609 nonies G)',
      badge: 'Lean 4 bewiesen: +500 € Sprung & 67,2 % Grenzrate',
      gain: 'Gewinn (€)', years: 'Haltedauer (Jahre)', surtax: 'Zuschlag',
    },
    lmnp: {
      title: 'Möblierte Vermietung (LMNP) vs. Unmöbliert — CGI Art. 32, 50-0, 156 I-3°',
      badge: 'CGI Art. 50-0 (2026): 15.000 € / 83.600 €',
      optNonClasse: 'Nicht klassifiziertes Ferienobjekt (Airbnb: 15 T€ / 30 %)',
      optClasse: 'Klassifiziertes Ferienobjekt (83,6 T€ / 50 %)',
      optLong: 'Langzeit-LMNP (83,6 T€ / 50 %)',
      optNue: 'Unmöbliert / Micro-Foncier (15 T€ / 30 %)',
      rent: 'Mieteinnahmen (€)', expenses: 'Ausgaben (€)', amort: 'Abschr. (€)', renov: 'Energiesanierung (21,4 T€)',
      microLbl: 'Steuer Micro', realLbl: 'Steuer Real-Regime', optLbl: 'Optimales Regime',
      deficitLbl: 'Abziehbarer Verlust (Art. 156)',
    },
    av: {
      title: 'Lebensversicherung: Vor 70 Jahren (990 I) vs. Nach 70 Jahren (757 B)',
      badge: 'Lean 4 bewiesen: Gewinne nach 70 zu 100 % steuerfrei',
      primes: 'Einzahlungen (€)', gains: 'Wertzuwachs / Gewinne (€)', abat779: 'Restfreibetrag Art. 779 (€)',
      beforeLbl: 'Steuer vor 70 (Art. 990 I auf',
      afterLbl: 'Steuer nach 70 (Art. 757 B, 0 € auf Gewinne!)',
      saveLbl: 'Vorteil',
      giftLbl: 'Steuerfreie Schenkung / Elternteil / 15 J. (779 + 790 G)',
      winAfter: 'Nach 70 (Art. 757 B)',
      winBefore: 'Vor 70 (Art. 990 I)',
    },
    succ: {
      title: 'Erbschaftsteuer (CGI Art. 777 & 779 — 14 Kernel-Theoreme)',
      share: 'Netto-Erbteil (€)', abatement: 'Freibetrag',
      optDirect: 'Direkte Linie (100 T€)', optSpouse: 'Ehepartner / PACS (0 €)',
      optSibling: 'Geschwister (15.932 €)', optNonRel: 'Nicht verwandt (60 %)',
    },
    dir: {
      title: 'Gründer SASU vs. EURL — Gehalt vs. Dividende',
      badge: 'CGI Art. 219, 200 A, 197 + CSS L131-6',
      budget: 'Firmenbudget (€)', capital: 'EURL-Stammkapital (€)',
      sasuSal: 'SASU 100 % Gehalt', sasuDiv: 'SASU 100 % Dividende',
      eurlSal: 'EURL TNS 100 % Gehalt', eurlDiv: 'EURL Dividende',
      netSuffix: 'netto', over10Suffix: 'Aufschlag >10 % Kap.',
      assumption: 'Modellannahmen: Sozialabgaben mit pauschalen Durchschnittssätzen (~82 % SASU, ~45 % EURL TNS, ohne PASS-Grenzen/PUMA). KSt-, ESt- und PFU-Formeln sind exakt.',
    },
    is: {
      title: 'KMU-Körperschaftsteuer (IS) — CGI Art. 219 I-b',
      badge: 'Lean 4 bewiesen: +4.250 € Sprung bei Umsatz = 10.000.001 €',
      profit: 'Gewinn (€)', turnover: 'Umsatz (€)', pme: '15 % KMU', normal: '25 % regulär',
    },
    micro: {
      title: 'Micro-Unternehmen & USt-Kleinunternehmergrenze (CGI Art. 50-0, 102 ter, 293 B)',
      turnover: 'Umsatz netto (€)',
      optBnc: 'Micro-BNC (83.600 € · 34 %)',
      optBicSrv: 'Micro-BIC Dienste (83.600 € · 50 %)',
      optBicSale: 'Micro-BIC Handel (203.100 € · 71 %)',
      optNonClasse: 'Nicht klass. Ferienobjekt (15.000 € · 30 %)',
      exceeded: 'Überschritten', vatExempt: 'USt-befreit', vatLiable: 'USt-pflichtig', taxable: 'Steuerbasis',
    },
    tva: {
      title: 'Umsatzsteuer (Festland, DOM, Korsika & Marge) — CGI Art. 278, 296, 297 A',
      badge: '~46 % der französischen Staatseinnahmen',
      optHt: 'Netto → Brutto', optTtc: 'Brutto → Netto', optMargin: 'Differenzbesteuerung (Art. 297 A)',
      amount: 'Betrag (€)', saleTtc: 'Verkauf brutto (€)', buyTtc: 'Einkauf brutto (€)',
      htLbl: 'Netto (HT)', ttcLbl: 'Brutto (TTC)',
      rates: {
        normal20: '20,0 % — Regulär (Art. 278)',
        intermediaire10: '10,0 % — Zwischensatz (Art. 278 bis)',
        reduit55: '5,5 % — Ermäßigt (Art. 278-0 bis)',
        superReduit21: '2,1 % — Stark ermäßigt (Art. 281 quater)',
        domNormal85: '8,5 % — DOM Regulär (Art. 296)',
        domReduit21: '2,1 % — DOM Ermäßigt (Art. 296)',
        corse09: '0,9 % — Korsika Spezial (Art. 297)',
        exonere0: '0,0 % — Guyana / Mayotte / Export',
      },
    },
    ts: {
      title: 'Lohnsummensteuer 2026 (Taxe sur les Salaires) — CGI Art. 231, 1679 & 1679 A',
      badge: 'Lean-4-Fund: +571,75 € Sprung bei 1.201 €!',
      grossSalary: 'Bruttogehalt/Jahr (€)', headcount: 'Mitarbeiter', assoc: 'Verein (-24.256 €)',
      grossTax: 'Brutto', netDue: 'Netto fällig',
      optMetro: 'Festland (4,25 / 8,50 / 13,60 %)',
      optDom: 'Guadeloupe / Martinique / Réunion (2,95 %)',
      optGuyane: 'Guyana / Mayotte (2,55 %)',
      preset0: '1.200 € brutto (0 € netto)', presetCliff: '1.201 € brutto (+571,75 €!)',
      cliffSvg: '+571,75 € Sprung bei 1.201 €',
      slopeSvg: '1,75× Grenzsteigung (1.201 € → 2.040 €)',
      markerOut: 'Außerhalb 800–2.500 € Diagrammbereich',
    },
    malus: {
      title: 'CO₂- & Gewichtsmalus 2026 — CIBS Art. L421-62, L421-75 & L421-79',
      badge: 'Exakte 84-Punkte-CIBS-Tabelle 2026 · 3.111 €/g max.',
      mass: 'Gewicht', children: 'Kinder', ev: '100 % Elektrisch (L421-79)',
      co2Lbl: 'CO₂-Malus', massLbl: 'Gewichtsmalus', totalLbl: 'Gesamtsumme (Max. 80.000 €)',
      slopeSvg: '3.111 € / Gramm (183–191 g)',
      assumption: 'Hinweis: Die 100 %-Elektro-Befreiung bildet die Grundregel CIBS L421-79 ab (ohne Eco-Score-Bedingungen ab 1. Juli 2026).',
    },
    lpf: {
      title: 'Steuerverjährung & Zuschläge — LPF L169–L186 + CGI 1727–1729',
      badge: 'Recht auf Irrtum (-50 %) vs. 80 % Betrug',
      year: 'Steuerjahr', duties: 'Steuerbetrag (€)', months: 'Monate',
      endLbl: 'Ende der Festsetzungsfrist', intLbl: 'Verzugszinsen', majLbl: 'Zuschlag',
      totLbl: 'Gesamtkosten Strafen (ohne Hauptschuld)', yearsUnit: 'Jahre', perMonth: '/Monat',
      impOpts: {
        irIs: 'ESt / KSt (LPF L169)', tva: 'USt (LPF L176)',
        ifiEnregDeclare: 'IFI / Register erklärt (LPF L180)', ifiEnregOmis: 'IFI / Register unterlassen (LPF L186)',
      },
      circOpts: {
        standard: 'Guter Glaube (0 % Zuschlag)',
        depotTardifSansMD: 'Verspätet ohne Mahnung (10 %)',
        manquementDelibere: 'Vorsätzlicher Verstoß (40 %)',
        activiteOcculte: 'Verdeckte Tätigkeit / Auslandskonto (10 J. + 80 %)',
        manoeuvreFrauduleuse: 'Betrug / Rechtsmissbrauch (80 %)',
      },
      modeOpts: {
        spontanee1727V: 'Selbstanzeige Art. 1727 V (-50 % Zinsen)',
        pendantControleL62: 'Während Prüfung LPF L62 (-30 % Zinsen)',
        aucune: 'Standard-Nachforderung (0,20 %/Monat)',
      },
    },
  },

  es: {
    selectAria: 'Elegir un simulador',
    catAria: 'Filtrar simuladores por categoría',
    simAria: 'Seleccionar un simulador fiscal',
    tabs: {
      CDHR: { label: 'CDHR 20 % (Art. 224)', tag: '101,1 %' },
      IR: { label: 'IR + DOM + CEHR (197)', tag: '43,5 %' },
      SALAIRE: { label: 'Salario Bruto → Neto y RGDU', tag: '+1 313 €' },
      NICHES: { label: 'Deducciones y Tope (200-0 A)', tag: '10k / 18k €' },
      PFU: { label: 'PFU vs Baremo (200 A)', tag: '53,2 %' },
      CRYPTO: { label: 'Criptoactivos (150 VH bis)', tag: '305 €' },
      IFI: { label: 'IFI Patrimonio (964/977)', tag: '+1 250 €' },
      DMTO: { label: 'Notaría / DMTO', tag: '5,00 % LF26' },
      PV: { label: 'Plusvalía Inmo y Sobretasa', tag: '67,2 %' },
      LMNP: { label: 'Alquiler LMNP y Le Meur', tag: '15k / 83,6k €' },
      AV: { label: 'Seguro de Vida (990 I/757 B)', tag: '±70 años' },
      SUCC: { label: 'Sucesiones (777/779)', tag: '14 pruebas' },
      DIR: { label: 'Fundador SASU vs EURL', tag: 'umbral 10 %' },
      IS: { label: 'IS PYME (Art. 219)', tag: '+4 250 €' },
      MICRO: { label: 'Micro-Empresa e IVA', tag: '50-0 / 293 B' },
      TVA: { label: 'IVA y Margen (Art. 278)', tag: '20 % / DOM' },
      TS: { label: 'Taxe Salaires (231/1679)', tag: '+571,75 €' },
      MALUS: { label: 'Malus CO₂ y Masa CIBS', tag: '80k € máx' },
      LPF: { label: 'LPF Prescripción y Multas', tag: '3/6/10 años' },
      DON: { label: 'Donación y Usufructo (669)', tag: '+10 % / 10 años' },
      PER: { label: 'PER Jubilación (163 quat.)', tag: '4,8k–38,4k €' },
      BSPCE: { label: 'BSPCE y Acciones AGA', tag: '3 años / 300k €' },
      CFE: { label: 'CFE Base Mínima (1647 D)', tag: '6 saltos CA' },
    },
    common: {
      couple: 'Pareja', standard: 'Estándar', optimal: 'Óptimo', exempt: 'Exento', outOfCap: 'Fuera de tope',
      income: 'Ingresos (€)', part1: '1 parte (soltero)', part2: '2 partes (pareja)', part3: '3 partes (familia)', partIsole: 'Monoparental (2p)',
      metro: 'Metrópoli', dom30: 'DOM -30 %', dom40: 'Guayana/Mayotte -40 %',
      tmi: 'TMI', progressive: 'Baremo', flatTax: 'PFU 31,4 %', realRegime: 'Régimen Real', microRegime: 'Micro',
    },
    cdhr: {
      title: 'CDHR 20 % — CGI Art. 224 (LF 2025/2026)',
      badge: 'Demostrado en Lean 4: 101,1 % marginal combinado',
      plateauSingle: 'Meseta 101,1 %: 298 k€ → 330 k€',
      plateauCouple: 'Meseta 101,1 % (pareja): 615 k€ → 660 k€',
    },
    ir: {
      title: 'IR + DOM + CEHR — CGI Art. 197 y 223 sexies',
      badge: 'Demostrado en Lean 4: pico 43,5 % en 29 579 €',
      zoomDecote: 'Zoom Décote (10k–42k €)',
      zoomCehr: 'Vista completa y CEHR (10k–600k €)',
      spikeNote: 'Pico 43,5 % (29 579 €)',
    },
    pfu: {
      title: 'PFU 31,4 % vs. Baremo Progresivo (CGI Art. 200 A y 158 3-2°)',
      dividend: 'Dividendo (€)',
      baremeLbl: 'Baremo (40 % + 6,8 % CSG)',
    },
    crypto: {
      title: 'Plusvalías Criptoactivos — CGI Art. 150 VH bis y 200 C',
      badge: 'Demostrado en Lean 4: salto +86,66 € en 306 €',
      cession: 'Venta (€)', acq: 'Coste adquisición (€)', portfolio: 'Cartera (€)',
      pvLbl: 'Plusvalía imponible (Art. 150 VH bis)',
      pfuLbl: 'PFU 31,4 % (12,8 % IR + 18,6 % PS)',
      barLbl: 'Opción Baremo', optLbl: 'Régimen óptimo', exemptBadge: 'Exento ≤ 305 €',
    },
    ifi: {
      title: 'Impuesto Inmobiliario (IFI) — CGI Art. 964 y 977',
      badge: 'Demostrado en Lean 4: salto +1 250 € y 1,95 % > 1,50 %',
      hump: '¡Tramo décote 1,95 %!',
      cliffSvg: 'Salto +1 250,02 € en 1,3 M€',
      slopeSvg: 'Pendiente 1,95 % (> 1,50 % tipo máx.)',
    },
    dmto: {
      title: 'Gastos de Notaría y DMTO 2026 — CGI Art. 1594 D, 1584, 1647 V y A444-91',
      badge: 'LF 2025/2026 Tope 5,00 %',
      opt500: 'Segunda mano — Dept. 5,00 % (LF 2025/2026)',
      opt450: 'Segunda mano — Dept. 4,50 % / Primera vivienda',
      opt380: 'Segunda mano — Dept. 3,80 % (Indre / Mayotte)',
      optVefa: 'Obra nueva / VEFA (0,715 % TPF)',
      totalLbl: 'Gastos totales (sin suplidos)',
      dmtoLbl: 'Impuestos DMTO (Hacienda)',
      notaryLbl: 'Aranceles notariales IVA incl. (A444-91)',
      vefaSaveLbl: 'Ahorro en Obra nueva / VEFA',
    },
    pv: {
      title: 'Plusvalías inmobiliarias y Sobretasa (CGI Art. 150 VC y 1609 nonies G)',
      badge: 'Demostrado en Lean 4: salto +500 € y 67,2 % marginal',
      gain: 'Ganancia (€)', years: 'Años tenencia', surtax: 'Sobretasa',
    },
    lmnp: {
      title: 'Alquiler Amueblado (LMNP) vs. Vacío y Ley Le Meur — CGI Art. 32, 50-0, 156 I-3°',
      badge: 'CGI Art. 50-0 (2026): 15 000 € / 83 600 €',
      optNonClasse: 'Turístico no clasificado (Airbnb: 15 k€ / 30 %)',
      optClasse: 'Turístico clasificado (83,6 k€ / 50 %)',
      optLong: 'LMNP larga duración (83,6 k€ / 50 %)',
      optNue: 'Sin amueblar / Micro-Foncier (15 k€ / 30 %)',
      rent: 'Alquileres (€)', expenses: 'Gastos (€)', amort: 'Amort. (€)', renov: 'Reforma energ. (21,4 k€)',
      microLbl: 'Impuesto Micro', realLbl: 'Impuesto Régimen Real', optLbl: 'Régimen óptimo',
      deficitLbl: 'Déficit deducible base general (Art. 156)',
    },
    av: {
      title: 'Seguro de Vida: Antes de 70 años (990 I) vs. Después de 70 (757 B)',
      badge: 'Demostrado en Lean 4: ganancias 100 % exentas tras 70 años',
      primes: 'Primas aportadas (€)', gains: 'Plusvalías / ganancias (€)', abat779: 'Reducción 779 restante (€)',
      beforeLbl: 'Impuesto antes de 70 (Art. 990 I sobre',
      afterLbl: 'Impuesto tras 70 (Art. 757 B, ¡0 € sobre ganancias!)',
      saveLbl: 'Ventaja',
      giftLbl: 'Tope donación exenta / progenitor / 15 años (779 + 790 G)',
      winAfter: 'Después de 70 (Art. 757 B)',
      winBefore: 'Antes de 70 (Art. 990 I)',
    },
    succ: {
      title: 'Impuesto de Sucesiones (CGI Art. 777 y 779 — 14 teoremas)',
      share: 'Cuota neta (€)', abatement: 'Reducción',
      optDirect: 'Línea directa (100 k€)', optSpouse: 'Cónyuge / PACS (0 €)',
      optSibling: 'Hermano/a (15 932 €)', optNonRel: 'Sin parentesco (60 %)',
    },
    dir: {
      title: 'Fundador SASU vs. EURL — Salario frente a Dividendos',
      badge: 'CGI Art. 219, 200 A, 197 + CSS L131-6',
      budget: 'Presupuesto sociedad (€)', capital: 'Capital social EURL (€)',
      sasuSal: 'SASU 100 % Salario', sasuDiv: 'SASU 100 % Dividendos',
      eurlSal: 'EURL TNS 100 % Salario', eurlDiv: 'EURL Dividendos',
      netSuffix: 'neto', over10Suffix: 'sobrecoste >10 % cap.',
      assumption: 'Hipótesis simplificadas: cotizaciones sociales estimadas a tipos medios fijos (~82 % SASU, ~45 % EURL TNS, sin tramos PASS/PUMA). Las fórmulas IS/IR/PFU son exactas.',
    },
    is: {
      title: 'Impuesto de Sociedades PYME — CGI Art. 219 I-b',
      badge: 'Demostrado en Lean 4: salto +4 250 € en 10 000 001 €',
      profit: 'Beneficio (€)', turnover: 'Facturación (€)', pme: '15 % PYME', normal: '25 % general',
    },
    micro: {
      title: 'Micro-Empresa y Franquicia de IVA (CGI Art. 50-0, 102 ter, 293 B)',
      turnover: 'Facturación sin IVA (€)',
      optBnc: 'Micro-BNC (83 600 € · 34 %)',
      optBicSrv: 'Micro-BIC Servicios (83 600 € · 50 %)',
      optBicSale: 'Micro-BIC Ventas (203 100 € · 71 %)',
      optNonClasse: 'Turístico no clasif. (15 000 € · 30 %)',
      exceeded: 'Superado', vatExempt: 'Exento IVA', vatLiable: 'Sujeto IVA', taxable: 'Base imponible',
    },
    tva: {
      title: 'IVA Francia (Metrópoli, DOM, Córcega y Margen) — CGI Art. 278, 296, 297 A',
      badge: '~46 % de los ingresos fiscales del Estado',
      optHt: 'Sin IVA → Con IVA', optTtc: 'Con IVA → Sin IVA', optMargin: 'IVA sobre margen (Art. 297 A)',
      amount: 'Importe (€)', saleTtc: 'Venta con IVA (€)', buyTtc: 'Compra con IVA (€)',
      htLbl: 'Base imponible (HT)', ttcLbl: 'Total con IVA (TTC)',
      rates: {
        normal20: '20,0 % — General (Art. 278)',
        intermediaire10: '10,0 % — Intermedio (Art. 278 bis)',
        reduit55: '5,5 % — Reducido (Art. 278-0 bis)',
        superReduit21: '2,1 % — Superreducido (Art. 281 quater)',
        domNormal85: '8,5 % — DOM General (Art. 296)',
        domReduit21: '2,1 % — DOM Reducido (Art. 296)',
        corse09: '0,9 % — Córcega especial (Art. 297)',
        exonere0: '0,0 % — Guayana / Mayotte / Export',
      },
    },
    ts: {
      title: 'Impuesto Salarial 2026 (Taxe sur les Salaires) — CGI Art. 231, 1679 y 1679 A',
      badge: 'Hallazgo Lean 4: ¡salto +571,75 € en 1 201 €!',
      grossSalary: 'Salario bruto/año (€)', headcount: 'Plantilla', assoc: 'Asociación (-24 256 €)',
      grossTax: 'Bruto', netDue: 'Neto a pagar',
      optMetro: 'Metrópoli (4,25 / 8,50 / 13,60 %)',
      optDom: 'Guadalupe / Martinica / Reunión (2,95 %)',
      optGuyane: 'Guayana / Mayotte (2,55 %)',
      preset0: '1 200 € bruto (0 € neto)', presetCliff: '1 201 € bruto (+571,75 €)',
      cliffSvg: 'Salto +571,75 € en 1 201 €',
      slopeSvg: 'Pendiente marginal 1,75× (1 201 € → 2 040 €)',
      markerOut: 'Fuera del rango 800–2 500 €',
    },
    malus: {
      title: 'Malus Ecológico CO₂ y Masa 2026 — CIBS Art. L421-62, L421-75 y L421-79',
      badge: 'Baremo oficial CIBS 2026 (84 tramos) · 3 111 €/g máx.',
      mass: 'Masa', children: 'Hijos', ev: '100 % Eléctrico (L421-79)',
      co2Lbl: 'Malus CO₂', massLbl: 'Malus Masa', totalLbl: 'Total acumulado (tope 80 000 €)',
      slopeSvg: '3 111 € / gramo (183–191 g)',
      assumption: 'Nota: la exención 100 % eléctrica refleja el régimen base CIBS L421-79 (sin condiciones de eco-score vigentes desde el 1 de julio de 2026).',
    },
    lpf: {
      title: 'Prescripción Fiscal y Sanciones — LPF L169–L186 + CGI 1727–1729',
      badge: 'Derecho al error (-50 %) vs. 80 % Fraude',
      year: 'Ejercicio', duties: 'Cuota (€)', months: 'Meses',
      endLbl: 'Fin del plazo de prescripción', intLbl: 'Intereses de demora', majLbl: 'Recargo',
      totLbl: 'Coste total sanciones (sin principal)', yearsUnit: 'años', perMonth: '/mes',
      impOpts: {
        irIs: 'IR / IS (LPF L169)', tva: 'IVA (LPF L176)',
        ifiEnregDeclare: 'IFI / Registro declarado (LPF L180)', ifiEnregOmis: 'IFI / Registro omitido (LPF L186)',
      },
      circOpts: {
        standard: 'Buena fe (0 % recargo)',
        depotTardifSansMD: 'Presentación tardía sin requerimiento (10 %)',
        manquementDelibere: 'Incumplimiento deliberado (40 %)',
        activiteOcculte: 'Actividad oculta / cuenta extranjera (10 años + 80 %)',
        manoeuvreFrauduleuse: 'Maniobras fraudulentas / abuso (80 %)',
      },
      modeOpts: {
        spontanee1727V: 'Regul. espontánea Art. 1727 V (-50 % intereses)',
        pendantControleL62: 'En inspección LPF L62 (-30 %)',
        aucune: 'Liquidación estándar (0,20 %/mes)',
      },
    },
  },
};
