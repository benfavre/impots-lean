import type { Locale } from './translations';

export interface SimNew4 {
  children: string;
  fraisPro10: string;
  part15: string;
  part25: string;
  part4: string;
  amortLMNP: string;
  tvaMajorated: string;
  don: {
    badge: string; title: string; value: string; age: string; nbChildren: string;
    npVal: string; usVal: string; taxNP: string; taxPP: string; savings: string;
    chartTitle: string; p1: string; p2: string; p3: string; p4: string;
  };
  per: {
    badge: string; title: string; revPro: string; contrib: string; carry: string;
    tmiIn: string; tmiOut: string; capYear: string; deductible: string;
    saveEntry: string; exitTax: string; netGain: string; effort: string;
    chartTitle: string; p1: string; p2: string; p3: string;
  };
  bspce: {
    badge: string; title: string; modeBspce: string; modeAga: string;
    gain: string; seniority: string; taxDue: string; netKeep: string; cliffLbl: string;
    chartTitle: string; p1: string; p2: string; p3: string; p4: string;
  };
  cfe: {
    badge: string; title: string; ca: string; munRate: string;
    baseRange: string; cfeMin: string; cfeMax: string; nextCliff: string; exempt: string;
    chartTitle: string; p1: string; p2: string; p3: string; p4: string;
  };
  copyLink: string;
  copied: string;
  salaire: {
    badge: string; title: string; brut: string; status: string; nonCadre: string; cadre: string;
    size: string; sizeUnder50: string; size50Plus: string; household: string;
    netAvantIR: string; netApresIR: string; superbrut: string; rgdu: string;
    coinFiscal: string; chargesSal: string; chargesPat: string; irEstime: string;
    chartTitle: string; cliffNote: string;
    p1: string; p2: string; p3: string; p4: string;
  };
  niches: {
    badge: string; title: string; depDom: string; nbEnf: string; depGarde: string; nbGarde: string;
    autres: string; donColuche: string; donGen: string; rni: string; omSofica: string;
    creditDom: string; creditGarde: string; redDons: string; totalRetenu: string;
    ecrete: string; plafondLbl: string; uncappedNote: string; chartTitle: string;
    p1: string; p2: string; p3: string;
  };
}

export const SIM_NEW4: Record<Locale, SimNew4> = {
  fr: {
    children: 'Personnes à charge (+1 500 €/enf.)',
    fraisPro10: 'Appliquer l’abattement 10 % frais pro (salaires)',
    part15: '1,5 part (célib. 1 enf.)',
    part25: '2,5 parts (couple 1 enf.)',
    part4: '4 parts (couple 3 enf.)',
    amortLMNP: 'Amortissements LMNP réintégrés (LF 2025, €)',
    tvaMajorated: 'Seuil majoré immédiat',
    don: {
      badge: 'Prouvé Lean 4 : saut +10 pts à chaque dizaine d’âge (Art. 669)',
      title: 'Donation & Démembrement (Usufruit / Nue-propriété — CGI Art. 669)',
      value: 'Valeur pleine propriété (€)', age: 'Âge du donateur', nbChildren: 'Nombre d’enfants',
      npVal: 'Nue-propriété taxable', usVal: 'Usufruit conservé', taxNP: 'Droits (nue-propriété)',
      taxPP: 'Droits (pleine propriété)', savings: 'Économie du démembrement',
      chartTitle: 'Droits de donation selon l’âge du donateur (CGI Art. 669 — sauts à 51, 61, 71, 81 ans)',
      p1: '500 k€ · 60 ans', p2: '500 k€ · 61 ans (+10 k€ !)', p3: '200 k€ · 60 ans (0 €)', p4: '1 M€ · 2 enfants · 70 ans',
    },
    per: {
      badge: 'CGI Art. 163 quatervicies · PASS 2026 = 48 060 €',
      title: 'PER — Plafond 2026 & Arbitrage TMI Entrée / Sortie',
      revPro: 'Revenu pro net N-1 (€)', contrib: 'Versement PER (€)', carry: 'Plafond non utilisé 3 ans (€)',
      tmiIn: 'TMI à l’entrée', tmiOut: 'TMI à la retraite (sortie)', capYear: 'Plafond annuel 2026',
      deductible: 'Versement déductible', saveEntry: 'Économie IR à l’entrée', exitTax: 'IR estimé à la sortie (capital)',
      netGain: 'Gain fiscal net', effort: 'Effort d’épargne net',
      chartTitle: 'Comparaison économie IR à l’entrée vs. impôt à la sortie (capital)',
      p1: 'TMI 41 % → 30 % (10 k€)', p2: 'TMI 30 % → 11 % (10 k€)', p3: 'Plafond max 8 PASS (38 448 €)',
    },
    bspce: {
      badge: 'Prouvé Lean 4 : falaise 3 ans BSPCE (+17,2 pts) & seuil 300 k€ AGA',
      title: 'BSPCE & Actions Gratuites AGA (CGI Art. 163 bis G & 80 quaterdecies)',
      modeBspce: 'BSPCE (Art. 163 bis G · LFSS 2026)', modeAga: 'Actions Gratuites AGA (Art. 80 quaterdecies)',
      gain: 'Gain net d’exercice / acquisition (€)', seniority: 'Ancienneté dans l’entreprise (ans)',
      taxDue: 'Impôt & prélèvements (LFSS 2026)', netKeep: 'Net en poche', cliffLbl: 'Surcoût de seuil / ancienneté',
      chartTitle: 'Comparaison fiscale par régime et seuil (LFSS 2026 : 18,6 % PS)',
      p1: 'BSPCE 100 k€ · 2 ans (48,6 %)', p2: 'BSPCE 100 k€ · 3 ans (31,4 %)', p3: 'AGA 250 k€ (≤ 300 k€)', p4: 'AGA 500 k€ (> 300 k€)',
    },
    cfe: {
      badge: 'Prouvé Lean 4 : 6 falaises de chiffre d’affaires (CGI Art. 1647 D)',
      title: 'CFE — Cotisation Foncière des Entreprises 2026 (Base Minimum)',
      ca: 'Chiffre d’affaires N-2 (€)', munRate: 'Taux communal CFE (%)',
      baseRange: 'Fourchette légale base min.', cfeMin: 'CFE minimum', cfeMax: 'CFE plafond légal',
      nextCliff: 'Prochaine falaise CA', exempt: 'Exonéré ≤ 5 000 €',
      chartTitle: 'Plafond légal de base minimum CFE 2026 selon le CA (CGI Art. 1647 D)',
      p1: '5 000 € (Exonéré)', p2: '5 001 € (Falaise 597 €)', p3: '32 601 € (2 509 €)', p4: '100 001 € (4 183 €)',
    },
    copyLink: 'Copier le lien',
    copied: 'Lien copié ✓',
    salaire: {
      badge: 'Découverte Lean 4 : falaise +1 313 € Superbrut à 3 × SMIC (RGDU 2026)',
      title: 'Salaire Brut → Net → Superbrut → Net après IR (CSS L241-13 · Décret 2026-509)',
      brut: 'Salaire brut annuel (€)', status: 'Statut', nonCadre: 'Non-cadre (~22 %)', cadre: 'Cadre (~25 %)',
      size: 'Effectif entreprise', sizeUnder50: '< 50 salariés (Tmax 39,81 %)', size50Plus: '≥ 50 salariés (Tmax 40,21 %)',
      household: 'Foyer fiscal IR', netAvantIR: 'Net avant IR / an', netApresIR: 'Net après IR / mois',
      superbrut: 'Coût employeur (Superbrut)', rgdu: 'Allègement RGDU 2026',
      coinFiscal: 'Coin socio-fiscal total', chargesSal: 'Cotisations salariales', chargesPat: 'Cotisations patronales nettes',
      irEstime: 'Impôt sur le revenu (abatt. 10 %)',
      chartTitle: 'Coût employeur (Superbrut) & saut RGDU à 65 629 € (3 × SMIC · T_min = 2 % → 0 %)',
      cliffNote: 'Falaise RGDU +1 313 € à 65 629 €',
      p1: '1 SMIC (21 877 €)', p2: '45 k€ Cadre', p3: '65 628 € (Avant falaise)', p4: '65 629 € (+1 313 € !)',
    },
    niches: {
      badge: 'Prouvé Lean 4 : les dons Art. 200 échappent au plafond global de 10 000 €',
      title: 'Niches Fiscales & Crédits d’Impôt (CGI Art. 200-0 A, 199 sexdecies, 200)',
      depDom: 'Emploi à domicile (€)', nbEnf: 'Enfants à charge', depGarde: 'Garde enfant < 6 ans (€)',
      nbGarde: 'Enfants < 6 ans', autres: 'Autres niches plafonnées (€)', donColuche: 'Don Coluche 75 % (€)',
      donGen: 'Don intérêt général 66 % (€)', rni: 'Revenu net imposable (€)',
      omSofica: 'Plafond majoré 18 000 € (Outre-mer / SOFICA)',
      creditDom: 'Crédit emploi à domicile (50 %)', creditGarde: 'Crédit garde enfant (50 %)',
      redDons: 'Réduction dons (hors plafond 10 k€)', totalRetenu: 'Avantage fiscal total retenu',
      ecrete: 'Écrêtement perdu (> plafond)', plafondLbl: 'Plafond Art. 200-0 A',
      uncappedNote: 'Hors plafond global 10 k€',
      chartTitle: 'Décomposition des crédits plafonnés vs. dons hors plafond (CGI Art. 200-0 A)',
      p1: 'Famille 1 enfant (6 k€ dom. + garde)', p2: 'Saturation 10 k€ + Don Coluche 1 k€', p3: 'Outre-mer / SOFICA (18 k€)',
    },
  },
  en: {
    children: 'Dependents (+€1,500/child)',
    fraisPro10: 'Apply 10% standard salary deduction',
    part15: '1.5 parts (single + 1 child)',
    part25: '2.5 parts (couple + 1 child)',
    part4: '4 parts (couple + 3 children)',
    amortLMNP: 'Reintegrated LMNP depreciation (LF 2025, €)',
    tvaMajorated: 'Immediate VAT cutoff',
    don: {
      badge: 'Lean 4 Proven: +10 pt jump every 10 years (Art. 669)',
      title: 'Gift Tax & Usufruct Split (CGI Art. 669)',
      value: 'Full property value (€)', age: 'Donor age', nbChildren: 'Children',
      npVal: 'Taxable bare ownership', usVal: 'Retained usufruct', taxNP: 'Gift tax (bare ownership)',
      taxPP: 'Gift tax (full ownership)', savings: 'Split savings',
      chartTitle: 'Gift tax by donor age (Art. 669 — overnight jumps at ages 51, 61, 71, 81)',
      p1: '€500k · age 60', p2: '€500k · age 61 (+€10k!)', p3: '€200k · age 60 (€0)', p4: '€1M · 2 children · age 70',
    },
    per: {
      badge: 'CGI Art. 163 quatervicies · 2026 PASS = €48,060',
      title: 'PER Retirement Plan — 2026 Ceiling & Entry/Exit Arbitrage',
      revPro: 'Prior-year net income (€)', contrib: 'PER contribution (€)', carry: '3-yr unused allowance (€)',
      tmiIn: 'Entry MTR', tmiOut: 'Retirement MTR (exit)', capYear: '2026 annual ceiling',
      deductible: 'Deductible amount', saveEntry: 'Entry IR savings', exitTax: 'Estimated exit IR',
      netGain: 'Net tax arbitrage', effort: 'Net out-of-pocket cost',
      chartTitle: 'Entry IR deduction savings vs. retirement exit tax',
      p1: '41% → 30% MTR (€10k)', p2: '30% → 11% MTR (€10k)', p3: 'Max cap 8 PASS (€38,448)',
    },
    bspce: {
      badge: 'Lean 4 Proven: 3-yr BSPCE cliff (+17.2 pts) & €300k AGA jump',
      title: 'Startup Equity: BSPCE & Free Shares AGA (Art. 163 bis G & 80 quaterdecies)',
      modeBspce: 'BSPCE (Art. 163 bis G · LFSS 2026)', modeAga: 'Free Shares AGA (Art. 80 quaterdecies)',
      gain: 'Exercise / vesting gain (€)', seniority: 'Company seniority (years)',
      taxDue: 'Total tax & levies (LFSS 2026)', netKeep: 'Net in pocket', cliffLbl: 'Cliff / threshold surcharge',
      chartTitle: 'Tax load comparison across seniority & €300k threshold (18.6% PS)',
      p1: 'BSPCE €100k · 2y (48.6%)', p2: 'BSPCE €100k · 3y (31.4%)', p3: 'AGA €250k (≤ €300k)', p4: 'AGA €500k (> €300k)',
    },
    cfe: {
      badge: 'Lean 4 Proven: 6 turnover step-cliffs (CGI Art. 1647 D)',
      title: 'CFE — 2026 Local Business Minimum Tax (Art. 1647 D)',
      ca: 'N-2 Turnover (€)', munRate: 'Municipal CFE rate (%)',
      baseRange: 'Statutory min-base range', cfeMin: 'Min CFE', cfeMax: 'Max statutory CFE',
      nextCliff: 'Next turnover cliff', exempt: 'Exempt ≤ €5,000',
      chartTitle: '2026 statutory CFE maximum minimum-base by turnover (Art. 1647 D)',
      p1: '€5,000 (Exempt)', p2: '€5,001 (€597 cliff)', p3: '€32,601 (€2,509)', p4: '€100,001 (€4,183)',
    },
    copyLink: 'Copy link',
    copied: 'Link copied ✓',
    salaire: {
      badge: 'Lean 4 Discovery: +€1,313 employer Superbrut cliff at 3 × SMIC (2026 RGDU)',
      title: 'Gross → Net → Employer Cost (Superbrut) & 2026 RGDU (CSS L241-13)',
      brut: 'Annual gross salary (€)', status: 'Status', nonCadre: 'Non-executive (~22%)', cadre: 'Executive / Cadre (~25%)',
      size: 'Company size', sizeUnder50: '< 50 employees (Tmax 39.81%)', size50Plus: '≥ 50 employees (Tmax 40.21%)',
      household: 'IR tax household', netAvantIR: 'Net before IR / yr', netApresIR: 'Net after IR / mo',
      superbrut: 'Employer cost (Superbrut)', rgdu: '2026 RGDU reduction',
      coinFiscal: 'Total tax wedge', chargesSal: 'Employee social charges', chargesPat: 'Net employer charges',
      irEstime: 'Income tax (10% deduction)',
      chartTitle: 'Employer cost (Superbrut) & RGDU cliff at €65,629 (3 × SMIC · T_min = 2% → 0%)',
      cliffNote: 'RGDU cliff +€1,313 at €65,629',
      p1: '1 SMIC (€21,877)', p2: '€45k Cadre', p3: '€65,628 (Before cliff)', p4: '€65,629 (+€1,313!)',
    },
    niches: {
      badge: 'Lean 4 Proven: Art. 200 charity donations escape the €10,000 global cap',
      title: 'Tax Credits & €10k / €18k Global Cap (CGI Art. 200-0 A, 199 sexdecies, 200)',
      depDom: 'Home services spend (€)', nbEnf: 'Dependent children', depGarde: 'Childcare < 6 yrs (€)',
      nbGarde: 'Children < 6 yrs', autres: 'Other capped credits (€)', donColuche: 'Coluche 75% charity (€)',
      donGen: 'General 66% charity (€)', rni: 'Taxable net income (€)',
      omSofica: 'Extended €18,000 cap (Overseas / SOFICA)',
      creditDom: 'Home services credit (50%)', creditGarde: 'Childcare credit (50%)',
      redDons: 'Charity reduction (uncapped)', totalRetenu: 'Total retained tax benefit',
      ecrete: 'Clipped above cap (lost)', plafondLbl: 'Art. 200-0 A cap',
      uncappedNote: 'Exempt from €10k cap',
      chartTitle: 'Capped tax credits vs. uncapped Art. 200 donations (CGI Art. 200-0 A)',
      p1: 'Family 1 child (€6k home + care)', p2: '€10k cap hit + €1k Coluche gift', p3: 'Overseas / SOFICA (€18k cap)',
    },
  },
  de: {
    children: 'Abhängige Kinder (+1.500 €/Kind)',
    fraisPro10: '10 % Werbungskostenpauschale anwenden',
    part15: '1,5 Teile (Ledig 1 Kind)',
    part25: '2,5 Teile (Paar 1 Kind)',
    part4: '4 Teile (Paar 3 Kinder)',
    amortLMNP: 'Wiedereingerechnete LMNP-AfA (LF 2025, €)',
    tvaMajorated: 'Sofort-USt-Schwelle',
    don: {
      badge: 'Lean 4 bewiesen: +10 %-Sprung alle 10 Jahre (Art. 669)',
      title: 'Schenkung & Nießbrauch (CGI Art. 669)',
      value: 'Volleigentumswert (€)', age: 'Alter Schenker', nbChildren: 'Kinder',
      npVal: 'Steuerpfl. Nackteigentum', usVal: 'Nießbrauch', taxNP: 'Steuer (Nackteigentum)',
      taxPP: 'Steuer (Volleigentum)', savings: 'Ersparnis',
      chartTitle: 'Schenkungsteuer nach Alter des Schenkers (Sprünge bei 51, 61, 71, 81)',
      p1: '500k € · 60 J.', p2: '500k € · 61 J. (+10k €!)', p3: '200k € · 60 J. (0 €)', p4: '1 Mio. € · 2 Kinder · 70 J.',
    },
    per: {
      badge: 'CGI Art. 163 quatervicies · PASS 2026 = 48.060 €',
      title: 'PER Altersvorsorge — Höchstbetrag 2026 & Steuersatz-Arbitrage',
      revPro: 'Vorjahres-Nettoeinkommen (€)', contrib: 'PER-Einzahlung (€)', carry: '3-J.-Übertrag (€)',
      tmiIn: 'Eingangs-Grenzsteuersatz', tmiOut: 'Renten-Grenzsteuersatz', capYear: 'Jahresgrenze 2026',
      deductible: 'Abzugsfähig', saveEntry: 'Ersparnis Eingang', exitTax: 'Steuer Ausgang',
      netGain: 'Netto-Steuervorteil', effort: 'Netto-Eigenaufwand',
      chartTitle: 'Steuerersparnis bei Einzahlung vs. Besteuerung bei Auszahlung',
      p1: '41 % → 30 % (10k €)', p2: '30 % → 11 % (10k €)', p3: 'Max. 8 PASS (38.448 €)',
    },
    bspce: {
      badge: 'Lean 4 bewiesen: 3-J.-BSPCE-Klippe (+17,2 %) & 300k € AGA',
      title: 'BSPCE & Gratisaktien AGA (CGI Art. 163 bis G & 80 quaterdecies)',
      modeBspce: 'BSPCE (Art. 163 bis G · LFSS 2026)', modeAga: 'Gratisaktien AGA (Art. 80 quaterdecies)',
      gain: 'Gewinn (€)', seniority: 'Betriebszugehörigkeit (Jahre)',
      taxDue: 'Steuern & Abgaben (LFSS 2026)', netKeep: 'Netto-Auszahlung', cliffLbl: 'Schwellen-Aufschlag',
      chartTitle: 'Steuervergleich nach Zugehörigkeit & 300k €-Schwelle (18,6 % PS)',
      p1: 'BSPCE 100k € · 2 J. (48,6 %)', p2: 'BSPCE 100k € · 3 J. (31,4 %)', p3: 'AGA 250k € (≤ 300k)', p4: 'AGA 500k € (> 300k)',
    },
    cfe: {
      badge: 'Lean 4 bewiesen: 6 Umsatz-Stufenklippen (CGI Art. 1647 D)',
      title: 'CFE — Kommunale Mindestgewerbesteuer 2026 (Art. 1647 D)',
      ca: 'Umsatz N-2 (€)', munRate: 'Gemeindesatz CFE (%)',
      baseRange: 'Gesetzliche Mindestbasis', cfeMin: 'Min. CFE', cfeMax: 'Max. CFE',
      nextCliff: 'Nächste Umsatzstufe', exempt: 'Befreit ≤ 5.000 €',
      chartTitle: 'Gesetzliche CFE-Höchst-Mindestbasis 2026 nach Umsatz (Art. 1647 D)',
      p1: '5.000 € (Frei)', p2: '5.001 € (597 €)', p3: '32.601 € (2.509 €)', p4: '100.001 € (4.183 €)',
    },
    copyLink: 'Link kopieren',
    copied: 'Kopiert ✓',
    salaire: {
      badge: 'Lean-4-Fund: +1.313 € Arbeitgeber-Klippe bei 3 × SMIC (RGDU 2026)',
      title: 'Brutto → Netto → Arbeitgeberkosten & RGDU 2026 (CSS L241-13)',
      brut: 'Jahresbruttogehalt (€)', status: 'Status', nonCadre: 'Angestellt (~22 %)', cadre: 'Führungskraft / Cadre (~25 %)',
      size: 'Unternehmensgröße', sizeUnder50: '< 50 MA (Tmax 39,81 %)', size50Plus: '≥ 50 MA (Tmax 40,21 %)',
      household: 'Steuerhaushalt', netAvantIR: 'Netto vor ESt / Jahr', netApresIR: 'Netto nach ESt / Monat',
      superbrut: 'Arbeitgeberkosten (Superbrut)', rgdu: 'RGDU-Entlastung 2026',
      coinFiscal: 'Gesamte Abgabenkeil-Quote', chargesSal: 'AN-Sozialabgaben', chargesPat: 'AG-Abgaben netto',
      irEstime: 'Einkommensteuer (10 % Pausch.)',
      chartTitle: 'Arbeitgeberkosten (Superbrut) & RGDU-Klippe bei 65.629 € (3 × SMIC)',
      cliffNote: 'RGDU-Klippe +1.313 € bei 65.629 €',
      p1: '1 SMIC (21.877 €)', p2: '45k € Cadre', p3: '65.628 € (Vor Klippe)', p4: '65.629 € (+1.313 €!)',
    },
    niches: {
      badge: 'Lean 4 bewiesen: Spenden Art. 200 umgehen die 10.000-€-Deckelung',
      title: 'Steuergutschriften & 10k/18k-€-Deckel (CGI Art. 200-0 A, 199 sexdecies, 200)',
      depDom: 'Haushaltshilfe (€)', nbEnf: 'Kinder', depGarde: 'Kinderbetreuung < 6 J. (€)',
      nbGarde: 'Kinder < 6 J.', autres: 'Weitere gedeckelte Posten (€)', donColuche: 'Coluche-Spende 75 % (€)',
      donGen: 'Spende 66 % (€)', rni: 'Steuerpflichtiges Einkommen (€)',
      omSofica: 'Erhöhter Deckel 18.000 € (Übersee / SOFICA)',
      creditDom: 'Haushaltsgutschrift (50 %)', creditGarde: 'Betreuungsgutschrift (50 %)',
      redDons: 'Spendenabzug (ungedeckelt)', totalRetenu: 'Gesamter Steuervorteil',
      ecrete: 'Gekappt (> Deckel)', plafondLbl: 'Deckel Art. 200-0 A',
      uncappedNote: 'Außerhalb 10k-€-Deckel',
      chartTitle: 'Gedeckelte Steuergutschriften vs. ungedeckelte Spenden (Art. 200-0 A)',
      p1: 'Familie 1 Kind (6k € + Kita)', p2: '10k-€-Deckel + 1k € Coluche', p3: 'Übersee / SOFICA (18k €)',
    },
  },
  es: {
    children: 'Personas a cargo (+1 500 €/hijo)',
    fraisPro10: 'Aplicar deducción del 10 % gastos profesionales',
    part15: '1,5 partes (soltero 1 hijo)',
    part25: '2,5 partes (pareja 1 hijo)',
    part4: '4 partes (pareja 3 hijos)',
    amortLMNP: 'Amortizaciones LMNP reintegradas (LF 2025, €)',
    tvaMajorated: 'Umbral IVA inmediato',
    don: {
      badge: 'Demostrado en Lean 4: salto +10 pts cada 10 años (Art. 669)',
      title: 'Donación y Usufructo / Nuda Propiedad (CGI Art. 669)',
      value: 'Valor pleno dominio (€)', age: 'Edad donante', nbChildren: 'Hijos',
      npVal: 'Nuda propiedad gravable', usVal: 'Usufructo reservado', taxNP: 'Impuesto (nuda propiedad)',
      taxPP: 'Impuesto (pleno dominio)', savings: 'Ahorro desmembración',
      chartTitle: 'Impuesto según la edad del donante (saltos a los 51, 61, 71, 81 años)',
      p1: '500k € · 60 años', p2: '500k € · 61 años (+10k €!)', p3: '200k € · 60 años (0 €)', p4: '1 M€ · 2 hijos · 70 años',
    },
    per: {
      badge: 'CGI Art. 163 quatervicies · PASS 2026 = 48 060 €',
      title: 'PER Jubilación — Límite 2026 y Arbitraje TMI Entrada / Salida',
      revPro: 'Ingresos netos N-1 (€)', contrib: 'Aportación PER (€)', carry: 'Saldo no usado 3 años (€)',
      tmiIn: 'TMI entrada', tmiOut: 'TMI jubilación (salida)', capYear: 'Límite anual 2026',
      deductible: 'Deducible', saveEntry: 'Ahorro IR entrada', exitTax: 'IR estimado salida',
      netGain: 'Ganancia fiscal neta', effort: 'Esfuerzo neto',
      chartTitle: 'Ahorro IR en entrada frente a tributación en salida (capital)',
      p1: '41 % → 30 % (10k €)', p2: '30 % → 11 % (10k €)', p3: 'Límite 8 PASS (38 448 €)',
    },
    bspce: {
      badge: 'Demostrado en Lean 4: salto 3 años BSPCE (+17,2 pts) y 300k € AGA',
      title: 'BSPCE y Acciones Gratuitas AGA (Art. 163 bis G y 80 quaterdecies)',
      modeBspce: 'BSPCE (Art. 163 bis G · LFSS 2026)', modeAga: 'Acciones Gratuitas AGA (Art. 80 quaterdecies)',
      gain: 'Ganancia (€)', seniority: 'Antigüedad en empresa (años)',
      taxDue: 'Impuestos y cotizaciones (LFSS 2026)', netKeep: 'Neto recibido', cliffLbl: 'Sobrecoste de umbral',
      chartTitle: 'Comparativa fiscal por antigüedad y umbral 300k € (18,6 % PS)',
      p1: 'BSPCE 100k € · 2 años (48,6 %)', p2: 'BSPCE 100k € · 3 años (31,4 %)', p3: 'AGA 250k € (≤ 300k)', p4: 'AGA 500k € (> 300k)',
    },
    cfe: {
      badge: 'Demostrado en Lean 4: 6 saltos de facturación (CGI Art. 1647 D)',
      title: 'CFE — Contribución Local de Empresas 2026 (Base Mínima)',
      ca: 'Facturación N-2 (€)', munRate: 'Tipo municipal CFE (%)',
      baseRange: 'Rango legal base mín.', cfeMin: 'CFE mínima', cfeMax: 'CFE tope legal',
      nextCliff: 'Próximo salto CA', exempt: 'Exento ≤ 5 000 €',
      chartTitle: 'Base mínima máxima legal CFE 2026 por facturación (Art. 1647 D)',
      p1: '5 000 € (Exento)', p2: '5 001 € (597 €)', p3: '32 601 € (2 509 €)', p4: '100 001 € (4 183 €)',
    },
    copyLink: 'Copiar enlace',
    copied: 'Enlace copiado ✓',
    salaire: {
      badge: 'Hallazgo Lean 4: salto +1 313 € coste empresa en 3 × SMIC (RGDU 2026)',
      title: 'Salario Bruto → Neto → Coste Empresa y RGDU 2026 (CSS L241-13)',
      brut: 'Salario bruto anual (€)', status: 'Categoría', nonCadre: 'No ejecutivo (~22 %)', cadre: 'Ejecutivo / Cadre (~25 %)',
      size: 'Plantilla empresa', sizeUnder50: '< 50 empleados (Tmax 39,81 %)', size50Plus: '≥ 50 empleados (Tmax 40,21 %)',
      household: 'Hogar fiscal IR', netAvantIR: 'Neto antes IR / año', netApresIR: 'Neto tras IR / mes',
      superbrut: 'Coste empleador (Superbrut)', rgdu: 'Reducción RGDU 2026',
      coinFiscal: 'Cuña fiscal total', chargesSal: 'Cotizaciones empleado', chargesPat: 'Cotizaciones empresa netas',
      irEstime: 'IRPF estimado (deducc. 10 %)',
      chartTitle: 'Coste empleador (Superbrut) y salto RGDU en 65 629 € (3 × SMIC)',
      cliffNote: 'Salto RGDU +1 313 € en 65 629 €',
      p1: '1 SMIC (21 877 €)', p2: '45k € Cadre', p3: '65 628 € (Antes salto)', p4: '65 629 € (+1 313 €!)',
    },
    niches: {
      badge: 'Demostrado en Lean 4: donaciones Art. 200 escapan al tope de 10 000 €',
      title: 'Créditos Fiscales y Tope Global 10k / 18k € (CGI 200-0 A, 199 sexdecies, 200)',
      depDom: 'Empleo doméstico (€)', nbEnf: 'Hijos a cargo', depGarde: 'Guardería < 6 años (€)',
      nbGarde: 'Hijos < 6 años', autres: 'Otras deducciones con tope (€)', donColuche: 'Donación Coluche 75 % (€)',
      donGen: 'Donación general 66 % (€)', rni: 'Base imponible neta (€)',
      omSofica: 'Tope ampliado 18 000 € (Ultramar / SOFICA)',
      creditDom: 'Crédito hogar (50 %)', creditGarde: 'Crédito guardería (50 %)',
      redDons: 'Reducción donaciones (sin tope)', totalRetenu: 'Ventaja fiscal total retenida',
      ecrete: 'Recorte perdido (> tope)', plafondLbl: 'Tope Art. 200-0 A',
      uncappedNote: 'Fuera del tope 10k €',
      chartTitle: 'Créditos sujetos a tope frente a donaciones Art. 200 sin tope',
      p1: 'Familia 1 hijo (6k € + guardería)', p2: 'Tope 10k € + 1k € Coluche', p3: 'Ultramar / SOFICA (18k €)',
    },
  },
};
