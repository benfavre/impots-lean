import type { Locale } from './translations';

export interface SimExtra {
  filterPlaceholder: string;
  noMatch: string;
  reset: string;
  scenarios: string;
  scrubHint: string;
  breakdown: string;
  effectiveRate: string;
  netAfterTax: string;
  totalTax: string;
  savings: string;
  leanTheorem: string;
  fields: {
    household: string;
    territory: string;
    ifiWealth: string;
    ifiRegime: string;
    dmtoPrice: string;
    dmtoRegime: string;
    reliefs: string;
    yearsShort: string;
    rentalType: string;
    kinship: string;
    isRate: string;
    activity: string;
    vatMode: string;
    vatRate: string;
    zone: string;
    taxType: string;
    circumstance: string;
    regularization: string;
  };
  // Per-simulator extra labels
  cdhr: {
    chartTitle: string;
    pfuIr: string;
    ps: string;
    cehr: string;
    cdhrDue: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  ir: {
    chartTitle: string;
    brutAfterQf: string;
    domRed: string;
    decote: string;
    irNet: string;
    cehr: string;
    p1: string; p2: string; p3: string;
  };
  pfu: {
    chartTitle: string;
    baseNet: string;
    irBar: string;
    ps: string;
    netPocket: string;
    tippingNote: string;
    p1: string; p2: string; p3: string;
  };
  crypto: {
    chartTitle: string;
    formulaLbl: string;
    p1: string; p2: string; p3: string;
  };
  ifi: {
    chartTitle: string;
    brut: string;
    decote: string;
    net: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  dmto: {
    chartTitle: string;
    csi: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  pv: {
    chartTitle: string;
    abIr: string;
    abPs: string;
    ir19: string;
    ps172: string;
    surtaxe: string;
    netSeller: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  lmnp: {
    chartTitle: string;
    capGauge: string;
    netMicro: string;
    netReel: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  av: {
    chartTitle: string;
    capital: string;
    beforeLegend: string;
    afterLegend: string;
    p1: string; p2: string; p3: string;
  };
  succ: {
    chartTitle: string;
    taxableBase: string;
    netHeir: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  dir: {
    chartTitle: string;
    bestStrategy: string;
    capitalLimit: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  is: {
    chartTitle: string;
    t15: string;
    t25: string;
    netProfit: string;
    p1: string; p2: string; p3: string;
  };
  micro: {
    gaugeTitle: string;
    tvaThreshold: string;
    microCap: string;
    abatement: string;
    greyZone: string;
    p1: string; p2: string; p3: string;
  };
  tva: {
    barTitle: string;
    vatShare: string;
    p1: string; p2: string; p3: string;
  };
  ts: {
    chartTitle: string;
    payroll: string;
    grossBeforeDecote: string;
    netDue: string;
  };
  malus: {
    chartTitle: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  lpf: {
    timelineTitle: string;
    originYear: string;
    expiresOn: string;
    errorRightSave: string;
    p1: string; p2: string; p3: string;
  };
}

export const SIM_EXTRA: Record<Locale, SimExtra> = {
  fr: {
    filterPlaceholder: 'Filtrer un simulateur…',
    noMatch: 'Aucun simulateur trouvé.',
    reset: 'Réinitialiser',
    scenarios: 'Scénarios',
    scrubHint: 'Cliquer ou glisser sur la courbe',
    breakdown: 'Décomposition légale',
    effectiveRate: 'Taux effectif',
    netAfterTax: 'Net après impôt',
    totalTax: 'Impôt total',
    savings: 'Économie',
    leanTheorem: 'Théorème noyau Lean 4',
    fields: {
      household: 'Foyer fiscal',
      territory: 'Territoire',
      ifiWealth: 'Patrimoine immobilier net taxable',
      ifiRegime: 'Régime Art. 977',
      dmtoPrice: 'Prix d’acquisition (€)',
      dmtoRegime: 'Régime départemental',
      reliefs: 'Abattements',
      yearsShort: 'ans',
      rentalType: 'Type de location',
      kinship: 'Lien de parenté',
      isRate: 'Taux Art. 219 I-b',
      activity: 'Activité',
      vatMode: 'Mode',
      vatRate: 'Taux légal',
      zone: 'Zone',
      taxType: 'Impôt',
      circumstance: 'Circonstance',
      regularization: 'Régularisation',
    },
    cdhr: {
      chartTitle: 'Taux marginal combiné (PFU + CEHR + CDHR)',
      pfuIr: 'PFU — Impôt sur le revenu (12,8 %)',
      ps: 'Prélèvements sociaux (18,6 %)',
      cehr: 'CEHR (Art. 223 sexies · 3 % / 4 %)',
      cdhrDue: 'CDHR 20 % (Art. 224 · différentiel)',
      p1: 'Seuil 250 k€', p2: 'Entrée 298 k€', p3: 'Plateau 310 k€', p4: 'Sortie 330 k€',
    },
    ir: {
      chartTitle: 'Taux marginal local IR + CEHR (%)',
      brutAfterQf: 'IR brut après quotient familial',
      domRed: 'Réduction DOM (Art. 197 I-3)',
      decote: 'Décote Art. 197 I-4',
      irNet: 'IR net dû',
      cehr: 'CEHR (Art. 223 sexies)',
      p1: 'Pic décote 29 585 €', p2: 'Médian 45 000 €', p3: 'Seuil CEHR 260 000 €',
    },
    pfu: {
      chartTitle: 'Comparaison PFU 31,4 % vs. Barème par tranche TMI',
      baseNet: 'Base IR nette après abattement 40 % & CSG 6,8 % (53,2 %)',
      irBar: 'IR au barème',
      ps: 'Prélèvements sociaux (18,6 %)',
      netPocket: 'Dividende net en poche (optimal)',
      tippingNote: 'Point de bascule : le barème bat le PFU pour TMI ≤ 11 % ; le PFU l’emporte dès TMI = 30 %.',
      p1: '10 000 € · TMI 11 %', p2: '10 000 € · TMI 30 %', p3: '50 000 € · TMI 41 %',
    },
    crypto: {
      chartTitle: 'Falaise de franchise annuelle Art. 150 VH bis (250 € → 400 €)',
      formulaLbl: 'Formule : Cession − Acq. × (Cession / Portefeuille)',
      p1: 'Exonéré 305 € (0 €)', p2: 'Falaise 306 € (+86,66 €)', p3: 'Cession 10 000 €',
    },
    ifi: {
      chartTitle: 'IFI net dû (1,25 M€ → 1,50 M€) — falaise & décote',
      brut: 'IFI brut barème Art. 977',
      decote: 'Décote (1,3 M€ – 1,4 M€)',
      net: 'IFI net exigible',
      p1: '1,30 M€ (0 €)', p2: '1 300 001 € (+1 250 €)', p3: '1,35 M€ (pente 1,95 %)', p4: '1,50 M€',
    },
    dmto: {
      chartTitle: 'Comparaison des 4 régimes DMTO + émoluments notaire',
      csi: 'Contribution de sécurité immobilière (0,10 %)',
      p1: '200 000 €', p2: '300 000 €', p3: '500 000 €', p4: '1 000 000 €',
    },
    pv: {
      chartTitle: 'Impôt total selon la durée de détention (0 → 30 ans)',
      abIr: 'Abattement IR (exonéré à 22 ans)',
      abPs: 'Abattement PS (exonéré à 30 ans)',
      ir19: 'Impôt sur le revenu (19 %)',
      ps172: 'Prélèvements sociaux immo (17,2 %)',
      surtaxe: 'Surtaxe Art. 1609 nonies G',
      netSeller: 'Gain net vendeur',
      p1: '50 000 € (0 € surtaxe)', p2: '50 001 € (+500 €)', p3: '15 ans détention', p4: '22 ans (IR = 0 €)',
    },
    lmnp: {
      chartTitle: 'Comparaison charge fiscale Micro vs. Régime Réel',
      capGauge: 'Position face au plafond Micro CGI Art. 50-0',
      netMicro: 'Loyer net après impôt (Micro)',
      netReel: 'Loyer net après impôt (Réel)',
      p1: 'Airbnb 15 k€ (plafond)', p2: 'Airbnb 16 k€ (hors Micro)', p3: 'LMNP longue durée 25 k€', p4: 'Nue déficit foncier',
    },
    av: {
      chartTitle: 'Croisement Art. 990 I (avant 70 ans) vs. Art. 757 B (après 70 ans)',
      capital: 'Capital transmis (primes + gains)',
      beforeLegend: 'Avant 70 ans (990 I)',
      afterLegend: 'Après 70 ans (757 B)',
      p1: 'Forte croissance (150k + 300k)', p2: 'Modéré (150k + 50k)', p3: 'Gros contrat (300k + 400k)',
    },
    succ: {
      chartTitle: 'Droits de succession progressifs (0 € → 1,2 M€)',
      taxableBase: 'Part taxable après abattement',
      netHeir: 'Net reçu par l’héritier',
      p1: '100 k€ (0 € direct)', p2: '250 k€ direct', p3: '500 k€ direct', p4: '100 k€ frère/sœur',
    },
    dir: {
      chartTitle: 'Revenu net en poche selon la stratégie (SASU vs. EURL)',
      bestStrategy: 'Stratégie optimale',
      capitalLimit: 'Seuil 10 % du capital social EURL',
      p1: 'Budget 60 k€', p2: 'Budget 100 k€', p3: 'Budget 180 k€', p4: 'Capital 100 k€',
    },
    is: {
      chartTitle: 'Falaise IS PME autour de CA = 10 000 000 € (+4 250 €)',
      t15: 'Tranche réduite PME 15 % (≤ 42 500 €)',
      t25: 'Tranche normale 25 %',
      netProfit: 'Bénéfice net après IS',
      p1: 'CA 10 000 000 € (PME)', p2: 'CA 10 000 001 € (+4 250 €)', p3: 'Bénéfice 200 k€',
    },
    micro: {
      gaugeTitle: 'Jauge des seuils 2026 : Franchise TVA vs. Plafond Micro',
      tvaThreshold: 'Franchise TVA',
      microCap: 'Plafond Micro',
      abatement: 'Abattement forfaitaire',
      greyZone: 'Zone intermédiaire : Micro-entreprise maintenue mais facturation de la TVA obligatoire.',
      p1: '35 k€ (Franchise TVA)', p2: '50 k€ (Zone TVA)', p3: '90 k€ (Hors Micro)',
    },
    tva: {
      barTitle: 'Décomposition HT / TVA dans le montant TTC',
      vatShare: 'Part TVA dans le TTC',
      p1: '100 €', p2: '1 000 €', p3: '10 000 €',
    },
    ts: {
      chartTitle: 'Saut de franchise/décote Art. 1679 (800 € → 2 500 € brut)',
      payroll: 'Masse salariale annuelle',
      grossBeforeDecote: 'Taxe brute après abattement',
      netDue: 'Taxe nette exigible',
    },
    malus: {
      chartTitle: 'Barème officiel CIBS CO₂ 2026 (100 → 200 g/km WLTP)',
      p1: 'Citadine 115 g / 1 250 kg', p2: 'SUV 155 g / 1 750 kg', p3: 'Sportive 192 g (80 k€)', p4: 'Électrique 0 g',
    },
    lpf: {
      timelineTitle: 'Fenêtre de reprise fiscale LPF & impact du droit à l’erreur',
      originYear: 'Fait générateur',
      expiresOn: 'Prescription acquise le',
      errorRightSave: 'Économie grâce au droit à l’erreur (Art. 1727 V)',
      p1: 'Spontanée -50 % (Art. 1727 V)', p2: 'Contrôle standard (40 %)', p3: 'Activité occulte (10 ans)',
    },
  },
  en: {
    filterPlaceholder: 'Filter simulator…',
    noMatch: 'No simulator found.',
    reset: 'Reset',
    scenarios: 'Scenarios',
    scrubHint: 'Click or drag along the curve',
    breakdown: 'Statutory breakdown',
    effectiveRate: 'Effective rate',
    netAfterTax: 'Net after tax',
    totalTax: 'Total tax',
    savings: 'Savings',
    leanTheorem: 'Lean 4 kernel theorem',
    fields: {
      household: 'Household',
      territory: 'Territory',
      ifiWealth: 'Net taxable real-estate wealth',
      ifiRegime: 'Art. 977 regime',
      dmtoPrice: 'Purchase price (€)',
      dmtoRegime: 'Departmental regime',
      reliefs: 'Allowances',
      yearsShort: 'yrs',
      rentalType: 'Rental category',
      kinship: 'Relationship',
      isRate: 'Art. 219 I-b rate',
      activity: 'Activity',
      vatMode: 'Mode',
      vatRate: 'Statutory rate',
      zone: 'Zone',
      taxType: 'Tax type',
      circumstance: 'Circumstance',
      regularization: 'Regularization',
    },
    cdhr: {
      chartTitle: 'Combined marginal rate (PFU + CEHR + CDHR)',
      pfuIr: 'PFU — Income tax component (12.8%)',
      ps: 'Social levies (18.6%)',
      cehr: 'CEHR high-income surtax (3% / 4%)',
      cdhrDue: 'CDHR 20% minimum tax (Art. 224)',
      p1: '€250k threshold', p2: '€298k cliff start', p3: '€310k plateau', p4: '€330k exit',
    },
    ir: {
      chartTitle: 'Local marginal IR + CEHR rate (%)',
      brutAfterQf: 'Gross tax after family quotient',
      domRed: 'DOM overseas reduction',
      decote: 'Décote Art. 197 I-4',
      irNet: 'Net income tax',
      cehr: 'CEHR surtax (Art. 223 sexies)',
      p1: '€29,585 spike', p2: '€45,000 median', p3: '€260,000 CEHR',
    },
    pfu: {
      chartTitle: '31.4% Flat Tax vs. Progressive Scale across all 5 TMI brackets',
      baseNet: 'Net IR base after 40% relief & 6.8% CSG (53.2%)',
      irBar: 'Progressive IR',
      ps: 'Social levies (18.6%)',
      netPocket: 'Net dividend in pocket (optimal)',
      tippingNote: 'Tipping point: progressive scale wins at TMI ≤ 11%; 31.4% PFU wins from TMI ≥ 30%.',
      p1: '€10k · 11% TMI', p2: '€10k · 30% TMI', p3: '€50k · 41% TMI',
    },
    crypto: {
      chartTitle: 'Art. 150 VH bis annual exemption cliff (€250 → €400)',
      formulaLbl: 'Formula: Disposal − Acq. × (Disposal / Portfolio)',
      p1: '€305 exempt (€0)', p2: '€306 cliff (+€86.66)', p3: '€10,000 disposal',
    },
    ifi: {
      chartTitle: 'Net IFI wealth tax (€1.25M → €1.50M) — cliff & décote',
      brut: 'Gross Art. 977 IFI',
      decote: 'Décote (€1.3M – €1.4M)',
      net: 'Net IFI payable',
      p1: '€1.30M (€0)', p2: '€1,300,001 (+€1,250)', p3: '€1.35M (1.95% slope)', p4: '€1.50M',
    },
    dmto: {
      chartTitle: '4-regime DMTO + notary fee comparison',
      csi: 'Land registry security contribution (0.10%)',
      p1: '€200,000', p2: '€300,000', p3: '€500,000', p4: '€1,000,000',
    },
    pv: {
      chartTitle: 'Total tax by holding period (0 → 30 years)',
      abIr: 'IR holding relief (exempt at 22y)',
      abPs: 'Social levies relief (exempt at 30y)',
      ir19: 'Capital gains IR (19%)',
      ps172: 'Real-estate social levies (17.2%)',
      surtaxe: 'Art. 1609 nonies G surtax',
      netSeller: 'Net gain kept',
      p1: '€50,000 (€0 surtax)', p2: '€50,001 (+€500)', p3: '15 years held', p4: '22 years (IR €0)',
    },
    lmnp: {
      chartTitle: 'Micro vs. Actual (Réel) tax load comparison',
      capGauge: 'Position vs. 2026 CGI Art. 50-0 Micro cap',
      netMicro: 'Net rental income (Micro)',
      netReel: 'Net rental income (Actual)',
      p1: 'Airbnb €15k (cap)', p2: 'Airbnb €16k (over cap)', p3: 'Long-term €25k', p4: 'Unfurnished deficit',
    },
    av: {
      chartTitle: 'Art. 990 I (before 70) vs. Art. 757 B (after 70) crossover',
      capital: 'Transferred capital (premiums + gains)',
      beforeLegend: 'Before 70 (990 I)',
      afterLegend: 'After 70 (757 B)',
      p1: 'High growth (€150k+€300k)', p2: 'Moderate (€150k+€50k)', p3: 'Large (€300k+€400k)',
    },
    succ: {
      chartTitle: 'Progressive inheritance tax (€0 → €1.2M)',
      taxableBase: 'Taxable base after allowance',
      netHeir: 'Net received by heir',
      p1: '€100k direct (€0)', p2: '€250k direct', p3: '€500k direct', p4: '€100k sibling',
    },
    dir: {
      chartTitle: 'Net take-home pay by structure (SASU vs. EURL)',
      bestStrategy: 'Optimal strategy',
      capitalLimit: '10% EURL share-capital threshold',
      p1: '€60k budget', p2: '€100k budget', p3: '€180k budget', p4: '€100k capital',
    },
    is: {
      chartTitle: 'SME Corporate Tax cliff around €10,000,000 turnover (+€4,250)',
      t15: 'Reduced 15% SME bracket (≤ €42,500)',
      t25: 'Standard 25% bracket',
      netProfit: 'Net profit after corporate tax',
      p1: '€10,000,000 (SME)', p2: '€10,000,001 (+€4,250)', p3: '€200k profit',
    },
    micro: {
      gaugeTitle: '2026 Statutory Thresholds: VAT Exemption vs. Micro Cap',
      tvaThreshold: 'VAT exemption',
      microCap: 'Micro cap',
      abatement: 'Flat allowance',
      greyZone: 'Middle zone: Micro-entreprise remains eligible, but VAT charging is mandatory.',
      p1: '€35k (VAT exempt)', p2: '€50k (VAT zone)', p3: '€90k (over cap)',
    },
    tva: {
      barTitle: 'Net (HT) vs. VAT split inside gross (TTC)',
      vatShare: 'VAT share of TTC',
      p1: '€100', p2: '€1,000', p3: '€10,000',
    },
    ts: {
      chartTitle: 'Art. 1679 payroll tax cliff (€800 → €2,500 gross)',
      payroll: 'Annual gross payroll',
      grossBeforeDecote: 'Gross tax after allowance',
      netDue: 'Net payroll tax due',
    },
    malus: {
      chartTitle: 'Official 2026 CIBS CO₂ curve (100 → 200 g/km WLTP)',
      p1: 'Compact 115g / 1,250kg', p2: 'SUV 155g / 1,750kg', p3: 'Sports 192g (€80k)', p4: 'Electric 0g',
    },
    lpf: {
      timelineTitle: 'LPF statute of limitations & right-to-error relief',
      originYear: 'Tax year',
      expiresOn: 'Statute expires on',
      errorRightSave: 'Savings from Right to Error (Art. 1727 V)',
      p1: 'Voluntary -50% (1727 V)', p2: 'Audit surcharge (40%)', p3: 'Hidden activity (10y)',
    },
  },
  de: {
    filterPlaceholder: 'Simulator filtern…',
    noMatch: 'Kein Simulator gefunden.',
    reset: 'Zurücksetzen',
    scenarios: 'Szenarien',
    scrubHint: 'Auf der Kurve klicken oder ziehen',
    breakdown: 'Gesetzliche Aufschlüsselung',
    effectiveRate: 'Effektivsatz',
    netAfterTax: 'Netto nach Steuern',
    totalTax: 'Gesamtsteuer',
    savings: 'Ersparnis',
    leanTheorem: 'Lean-4-Kernel-Theorem',
    fields: {
      household: 'Haushalt',
      territory: 'Gebiet',
      ifiWealth: 'Steuerpflichtiges Immobilienvermögen',
      ifiRegime: 'Regime Art. 977',
      dmtoPrice: 'Kaufpreis (€)',
      dmtoRegime: 'Département-Regime',
      reliefs: 'Abschläge',
      yearsShort: 'J.',
      rentalType: 'Vermietungsart',
      kinship: 'Verwandtschaftsgrad',
      isRate: 'Satz Art. 219 I-b',
      activity: 'Tätigkeit',
      vatMode: 'Modus',
      vatRate: 'Steuersatz',
      zone: 'Zone',
      taxType: 'Steuerart',
      circumstance: 'Umstand',
      regularization: 'Nachmeldung',
    },
    cdhr: {
      chartTitle: 'Kombinierter Grenzsteuersatz (PFU + CEHR + CDHR)',
      pfuIr: 'PFU — Einkommensteueranteil (12,8 %)',
      ps: 'Sozialabgaben (18,6 %)',
      cehr: 'CEHR-Zuschlag (3 % / 4 %)',
      cdhrDue: 'CDHR 20 % Mindeststeuer (Art. 224)',
      p1: '250k € Schwelle', p2: '298k € Start', p3: '310k € Plateau', p4: '330k € Ende',
    },
    ir: {
      chartTitle: 'Lokaler Grenzsteuersatz IR + CEHR (%)',
      brutAfterQf: 'Bruttosteuer nach Familienquotient',
      domRed: 'Übersee-Ermäßigung (DOM)',
      decote: 'Décote Art. 197 I-4',
      irNet: 'Netto-Einkommensteuer',
      cehr: 'CEHR-Zuschlag',
      p1: '29.585 € Spitze', p2: '45.000 € Mittel', p3: '260.000 € CEHR',
    },
    pfu: {
      chartTitle: 'PFU 31,4 % vs. Tarif über alle 5 TMI-Stufen',
      baseNet: 'IR-Bemessungsgrundlage nach 40 % & 6,8 % CSG (53,2 %)',
      irBar: 'Tarif-IR',
      ps: 'Sozialabgaben (18,6 %)',
      netPocket: 'Netto-Dividende (optimal)',
      tippingNote: 'Kipppunkt: Tarif gewinnt bis TMI 11 %; PFU 31,4 % gewinnt ab TMI 30 %.',
      p1: '10k € · TMI 11 %', p2: '10k € · TMI 30 %', p3: '50k € · TMI 41 %',
    },
    crypto: {
      chartTitle: 'Freigrenzen-Klippe Art. 150 VH bis (250 € → 400 €)',
      formulaLbl: 'Formel: Verkauf − Anschaffung × (Verkauf / Portfolio)',
      p1: '305 € frei (0 €)', p2: '306 € Sprung (+86,66 €)', p3: '10.000 € Verkauf',
    },
    ifi: {
      chartTitle: 'Netto-IFI (1,25 Mio. € → 1,50 Mio. €) — Klippe & Décote',
      brut: 'Brutto-IFI Art. 977',
      decote: 'Décote (1,3–1,4 Mio. €)',
      net: 'Fällige Netto-IFI',
      p1: '1,30 Mio. € (0 €)', p2: '1.300.001 € (+1.250 €)', p3: '1,35 Mio. € (1,95 %)', p4: '1,50 Mio. €',
    },
    dmto: {
      chartTitle: 'Vergleich der 4 DMTO-Regime + Notarkosten',
      csi: 'Grundbuch-Sicherheitsabgabe (0,10 %)',
      p1: '200.000 €', p2: '300.000 €', p3: '500.000 €', p4: '1.000.000 €',
    },
    pv: {
      chartTitle: 'Gesamtsteuer nach Haltedauer (0 → 30 Jahre)',
      abIr: 'IR-Abschlag (frei ab 22 J.)',
      abPs: 'PS-Abschlag (frei ab 30 J.)',
      ir19: 'Einkommensteuer (19 %)',
      ps172: 'Immobilien-Sozialabgaben (17,2 %)',
      surtaxe: 'Zuschlag Art. 1609 nonies G',
      netSeller: 'Netto-Gewinn',
      p1: '50.000 € (0 €)', p2: '50.001 € (+500 €)', p3: '15 Jahre', p4: '22 Jahre (IR 0 €)',
    },
    lmnp: {
      chartTitle: 'Steuerlast-Vergleich Micro vs. Réel',
      capGauge: 'Position zur Micro-Grenze CGI Art. 50-0',
      netMicro: 'Nettomiete (Micro)',
      netReel: 'Nettomiete (Réel)',
      p1: 'Airbnb 15k €', p2: 'Airbnb 16k € (über Grenze)', p3: 'Langzeit 25k €', p4: 'Unmöbliert Defizit',
    },
    av: {
      chartTitle: 'Schnittpunkt Art. 990 I (< 70 J.) vs. Art. 757 B (> 70 J.)',
      capital: 'Übertragenes Kapital (Beiträge + Gewinne)',
      beforeLegend: 'Vor 70 (990 I)',
      afterLegend: 'Nach 70 (757 B)',
      p1: 'Hohes Wachstum (150k+300k)', p2: 'Moderat (150k+50k)', p3: 'Groß (300k+400k)',
    },
    succ: {
      chartTitle: 'Progressive Erbschaftsteuer (0 € → 1,2 Mio. €)',
      taxableBase: 'Steuerpflichtiger Anteil nach Freibetrag',
      netHeir: 'Netto für Erben',
      p1: '100k € direkt (0 €)', p2: '250k € direkt', p3: '500k € direkt', p4: '100k € Geschwister',
    },
    dir: {
      chartTitle: 'Netto-Auszahlung nach Strategie (SASU vs. EURL)',
      bestStrategy: 'Optimale Strategie',
      capitalLimit: '10 %-Stammkapital-Schwelle EURL',
      p1: 'Budget 60k €', p2: 'Budget 100k €', p3: 'Budget 180k €', p4: 'Kapital 100k €',
    },
    is: {
      chartTitle: 'KMU-Körperschaftsteuer-Klippe bei 10 Mio. € Umsatz (+4.250 €)',
      t15: 'Ermäßigter KMU-Satz 15 % (≤ 42.500 €)',
      t25: 'Regelsatz 25 %',
      netProfit: 'Nettogewinn nach KSt',
      p1: '10.000.000 € (KMU)', p2: '10.000.001 € (+4.250 €)', p3: '200k € Gewinn',
    },
    micro: {
      gaugeTitle: 'Schwellenwerte 2026: USt-Befreiung vs. Micro-Obergrenze',
      tvaThreshold: 'USt-Freigrenze',
      microCap: 'Micro-Grenze',
      abatement: 'Pauschaler Abschlag',
      greyZone: 'Zwischenzone: Micro bleibt zulässig, aber USt-Pflicht greift bereits.',
      p1: '35k € (USt-frei)', p2: '50k € (USt-Zone)', p3: '90k € (über Grenze)',
    },
    tva: {
      barTitle: 'Netto / USt-Aufteilung im Bruttobetrag',
      vatShare: 'USt-Anteil am Brutto',
      p1: '100 €', p2: '1.000 €', p3: '10.000 €',
    },
    ts: {
      chartTitle: 'Lohnsummensteuer-Sprung Art. 1679 (800 € → 2.500 €)',
      payroll: 'Jahreslohnsumme',
      grossBeforeDecote: 'Bruttosteuer nach Freibetrag',
      netDue: 'Fällige Nettosteuer',
    },
    malus: {
      chartTitle: 'Offizielle CIBS-CO₂-Kurve 2026 (100 → 200 g/km WLTP)',
      p1: 'Kleinwagen 115g / 1.250kg', p2: 'SUV 155g / 1.750kg', p3: 'Sport 192g (80k €)', p4: 'Elektro 0g',
    },
    lpf: {
      timelineTitle: 'LPF-Verjährungsfrist & Recht auf Irrtum',
      originYear: 'Steuerjahr',
      expiresOn: 'Verjährung am',
      errorRightSave: 'Ersparnis durch Recht auf Irrtum (Art. 1727 V)',
      p1: 'Freiwillig -50 % (1727 V)', p2: 'Prüfung (40 %)', p3: 'Verdeckt (10 Jahre)',
    },
  },
  es: {
    filterPlaceholder: 'Filtrar simulador…',
    noMatch: 'Ningún simulador encontrado.',
    reset: 'Restablecer',
    scenarios: 'Escenarios',
    scrubHint: 'Haz clic o arrastra sobre la curva',
    breakdown: 'Desglose legal',
    effectiveRate: 'Tipo efectivo',
    netAfterTax: 'Neto tras impuestos',
    totalTax: 'Impuesto total',
    savings: 'Ahorro',
    leanTheorem: 'Teorema del núcleo Lean 4',
    fields: {
      household: 'Unidad familiar',
      territory: 'Territorio',
      ifiWealth: 'Patrimonio inmobiliario neto gravable',
      ifiRegime: 'Régimen Art. 977',
      dmtoPrice: 'Precio de compra (€)',
      dmtoRegime: 'Régimen departamental',
      reliefs: 'Reducciones',
      yearsShort: 'años',
      rentalType: 'Tipo de alquiler',
      kinship: 'Parentesco',
      isRate: 'Tipo Art. 219 I-b',
      activity: 'Actividad',
      vatMode: 'Modo',
      vatRate: 'Tipo legal',
      zone: 'Zona',
      taxType: 'Impuesto',
      circumstance: 'Circunstancia',
      regularization: 'Regularización',
    },
    cdhr: {
      chartTitle: 'Tipo marginal combinado (PFU + CEHR + CDHR)',
      pfuIr: 'PFU — Parte IRPF (12,8 %)',
      ps: 'Cotizaciones sociales (18,6 %)',
      cehr: 'Recargo CEHR (3 % / 4 %)',
      cdhrDue: 'CDHR mínimo 20 % (Art. 224)',
      p1: 'Umbral 250k €', p2: 'Inicio 298k €', p3: 'Meseta 310k €', p4: 'Salida 330k €',
    },
    ir: {
      chartTitle: 'Tipo marginal local IR + CEHR (%)',
      brutAfterQf: 'IR bruto tras cociente familiar',
      domRed: 'Reducción ultramar (DOM)',
      decote: 'Décote Art. 197 I-4',
      irNet: 'IR neto a pagar',
      cehr: 'Recargo CEHR',
      p1: 'Pico 29 585 €', p2: 'Medio 45 000 €', p3: 'CEHR 260 000 €',
    },
    pfu: {
      chartTitle: 'PFU 31,4 % vs. Escala progresiva en los 5 tramos TMI',
      baseNet: 'Base IR neta tras 40 % y CSG 6,8 % (53,2 %)',
      irBar: 'IR escala progresiva',
      ps: 'Cotizaciones sociales (18,6 %)',
      netPocket: 'Dividendo neto (óptimo)',
      tippingNote: 'Punto de inflexión: la escala gana con TMI ≤ 11 %; PFU 31,4 % gana desde TMI ≥ 30 %.',
      p1: '10k € · TMI 11 %', p2: '10k € · TMI 30 %', p3: '50k € · TMI 41 %',
    },
    crypto: {
      chartTitle: 'Salto de franquicia Art. 150 VH bis (250 € → 400 €)',
      formulaLbl: 'Fórmula: Venta − Adq. × (Venta / Cartera)',
      p1: '305 € exento (0 €)', p2: 'Salto 306 € (+86,66 €)', p3: 'Venta 10 000 €',
    },
    ifi: {
      chartTitle: 'IFI neto (1,25 M€ → 1,50 M€) — salto y décote',
      brut: 'IFI bruto Art. 977',
      decote: 'Décote (1,3–1,4 M€)',
      net: 'IFI neto exigible',
      p1: '1,30 M€ (0 €)', p2: '1 300 001 € (+1 250 €)', p3: '1,35 M€ (1,95 %)', p4: '1,50 M€',
    },
    dmto: {
      chartTitle: 'Comparativa de los 4 regímenes DMTO + notaría',
      csi: 'Contribución de seguridad inmobiliaria (0,10 %)',
      p1: '200 000 €', p2: '300 000 €', p3: '500 000 €', p4: '1 000 000 €',
    },
    pv: {
      chartTitle: 'Impuesto total según años de tenencia (0 → 30 años)',
      abIr: 'Reducción IR (exento a 22 años)',
      abPs: 'Reducción PS (exento a 30 años)',
      ir19: 'IR ganancia (19 %)',
      ps172: 'Cotizaciones inmobiliarias (17,2 %)',
      surtaxe: 'Recargo Art. 1609 nonies G',
      netSeller: 'Ganancia neta',
      p1: '50 000 € (0 €)', p2: '50 001 € (+500 €)', p3: '15 años', p4: '22 años (IR 0 €)',
    },
    lmnp: {
      chartTitle: 'Comparativa carga fiscal Micro vs. Régimen Real',
      capGauge: 'Posición respecto al límite Micro CGI Art. 50-0',
      netMicro: 'Alquiler neto (Micro)',
      netReel: 'Alquiler neto (Real)',
      p1: 'Airbnb 15k €', p2: 'Airbnb 16k € (fuera)', p3: 'Larga duración 25k €', p4: 'Déficit sin muebles',
    },
    av: {
      chartTitle: 'Cruce Art. 990 I (< 70 años) vs. Art. 757 B (> 70 años)',
      capital: 'Capital transmitido (primas + plusvalías)',
      beforeLegend: 'Antes de 70 (990 I)',
      afterLegend: 'Después de 70 (757 B)',
      p1: 'Alto crecimiento (150k+300k)', p2: 'Moderado (150k+50k)', p3: 'Alto capital (300k+400k)',
    },
    succ: {
      chartTitle: 'Impuesto de sucesiones progresivo (0 € → 1,2 M€)',
      taxableBase: 'Base imponible tras reducción',
      netHeir: 'Neto recibido por heredero',
      p1: '100k € directo (0 €)', p2: '250k € directo', p3: '500k € directo', p4: '100k € hermano',
    },
    dir: {
      chartTitle: 'Neto en bolsillo por estrategia (SASU vs. EURL)',
      bestStrategy: 'Estrategia óptima',
      capitalLimit: 'Umbral 10 % capital social EURL',
      p1: 'Presupuesto 60k €', p2: 'Presupuesto 100k €', p3: 'Presupuesto 180k €', p4: 'Capital 100k €',
    },
    is: {
      chartTitle: 'Salto IS PYME en facturación = 10 000 000 € (+4 250 €)',
      t15: 'Tramo reducido PYME 15 % (≤ 42 500 €)',
      t25: 'Tramo general 25 %',
      netProfit: 'Beneficio neto tras IS',
      p1: '10 000 000 € (PYME)', p2: '10 000 001 € (+4 250 €)', p3: '200k € beneficio',
    },
    micro: {
      gaugeTitle: 'Umbrales 2026: Franquicia IVA vs. Techo Micro',
      tvaThreshold: 'Franquicia IVA',
      microCap: 'Techo Micro',
      abatement: 'Deducción forfataria',
      greyZone: 'Zona intermedia: régimen Micro vigente pero facturación de IVA obligatoria.',
      p1: '35k € (Sin IVA)', p2: '50k € (Zona IVA)', p3: '90k € (Fuera Micro)',
    },
    tva: {
      barTitle: 'Desglose Base (HT) / IVA dentro del total (TTC)',
      vatShare: 'Peso del IVA en TTC',
      p1: '100 €', p2: '1 000 €', p3: '10 000 €',
    },
    ts: {
      chartTitle: 'Salto de franquicia Art. 1679 (800 € → 2 500 € bruto)',
      payroll: 'Masa salarial anual',
      grossBeforeDecote: 'Impuesto bruto tras reducción',
      netDue: 'Impuesto neto exigible',
    },
    malus: {
      chartTitle: 'Curva oficial CIBS CO₂ 2026 (100 → 200 g/km WLTP)',
      p1: 'Urbano 115g / 1 250kg', p2: 'SUV 155g / 1 750kg', p3: 'Deportivo 192g (80k €)', p4: 'Eléctrico 0g',
    },
    lpf: {
      timelineTitle: 'Plazo de prescripción LPF e impacto del derecho al error',
      originYear: 'Ejercicio fiscal',
      expiresOn: 'Prescripción el',
      errorRightSave: 'Ahorro por Derecho al Error (Art. 1727 V)',
      p1: 'Voluntaria -50 % (1727 V)', p2: 'Inspección (40 %)', p3: 'Actividad oculta (10 años)',
    },
  },
};
