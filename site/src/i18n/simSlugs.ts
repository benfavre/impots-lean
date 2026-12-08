import type { Locale } from './translations';
import { PROOF_FILE, SIM_UI, type SimDomain } from './simulators';

export interface SimMeta {
  domain: SimDomain;
  slug: string;
  category: 'PARTICULIERS' | 'PATRIMOINE' | 'ENTREPRISES' | 'CIBS_LPF';
  statutes: string[];
  seo: Record<Locale, { title: string; h1: string; description: string; highlight: string }>;
}

export const SIM_CATALOG: SimMeta[] = [
  {
    domain: 'CDHR',
    slug: 'cdhr-2026',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 224', 'LF 2025/2026', 'LFSS 2026'],
    seo: {
      fr: {
        title: 'Simulateur CDHR 2026 (20 %) — Taux marginal 101,1 % prouvé Lean 4',
        h1: 'Simulateur CDHR 2026 — Contribution Différentielle Hauts Revenus',
        description: 'Calculez votre CDHR 2026 (CGI Art. 224) avec le lissage 250k–330k € (500k–660k € couple), les personnes à charge (+1 500 €) et le plateau confiscatoire de 101,1 % prouvé en Lean 4.',
        highlight: 'Plateau marginal confiscatoire prouvé à 101,1 % (LFSS 2026)',
      },
      en: {
        title: 'French CDHR 2026 Calculator (20%) — 101.1% Marginal Rate Proven in Lean 4',
        h1: 'CDHR 2026 Simulator — French 20% High-Income Minimum Tax',
        description: 'Calculate France’s 2026 CDHR (CGI Art. 224) including the €250k–€330k phase-in, dependent allowance, and the 101.1% combined marginal tax rate formally proven in Lean 4.',
        highlight: '101.1% combined confiscatory marginal tax rate proven in Lean 4',
      },
      de: {
        title: 'CDHR-Rechner 2026 Frankreich (20 %) — 101,1 % Grenzsteuersatz Lean 4',
        h1: 'CDHR-Simulator 2026 — Französische Mindeststeuer (Art. 224 CGI)',
        description: 'Berechnen Sie die französische CDHR 2026 inkl. Übergangszone 250k–330k € und dem in Lean 4 formal bewiesenen Grenzsteuersatz von 101,1 %.',
        highlight: '101,1 % Grenzsteuersatz in Lean 4 bewiesen',
      },
      es: {
        title: 'Simulador CDHR 2026 Francia (20 %) — 101,1 % marginal demostrado en Lean 4',
        h1: 'Simulador CDHR 2026 — Contribución Mínima Altos Ingresos',
        description: 'Calcule la CDHR francesa 2026 (CGI Art. 224) con la zona de transición 250k–330k € y la meseta confiscatoria del 101,1 % demostrada en Lean 4.',
        highlight: 'Meseta marginal del 101,1 % demostrada en Lean 4',
      },
    },
  },
  {
    domain: 'IR',
    slug: 'impot-sur-le-revenu',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 197', 'CGI Art. 193', 'CGI Art. 223 sexies'],
    seo: {
      fr: {
        title: 'Simulateur Impôt sur le Revenu 2026 — Barème, Décote, DOM & CEHR',
        h1: 'Simulateur Impôt sur le Revenu 2026 (Barème 197, Décote & CEHR)',
        description: 'Calculez votre impôt sur le revenu 2026 exact : 7 configurations familiales, abattement 10 % frais pro, réfaction DOM (-30 % / -40 %), CEHR et pic marginal de 43,5 % à 29 579 €.',
        highlight: 'Pic marginal prouvé de 43,5 % par interaction décote + tranche 30 %',
      },
      en: {
        title: 'French Income Tax 2026 Calculator — Brackets, Décote, DOM & CEHR',
        h1: 'French Income Tax 2026 Simulator (CGI Art. 197 & 223 sexies)',
        description: 'Exact 2026 French income tax calculator with 7 household configurations, 10% salary deduction, overseas reliefs, CEHR surtax, and the proven 43.5% marginal spike.',
        highlight: 'Proven 43.5% marginal rate spike at €29,579 from décote interaction',
      },
      de: {
        title: 'Einkommensteuer Frankreich 2026 Rechner — Tarif, Décote & CEHR',
        h1: 'Einkommensteuer-Simulator Frankreich 2026 (CGI Art. 197)',
        description: 'Exakter französischer Einkommensteuerrechner 2026 mit 7 Haushaltskonfigurationen, 10 %-Pauschale, DOM-Abschlag, CEHR und bewiesener 43,5 %-Spitze.',
        highlight: 'Bewiesene 43,5 %-Spitze bei 29.579 €',
      },
      es: {
        title: 'Simulador IRPF Francia 2026 — Tramos, Décote, DOM y CEHR',
        h1: 'Simulador Impuesto sobre la Renta Francia 2026 (CGI Art. 197)',
        description: 'Cálculo exacto del impuesto sobre la renta francés 2026: 7 configuraciones familiares, deducción 10 %, reducción DOM, CEHR y pico marginal del 43,5 %.',
        highlight: 'Pico marginal del 43,5 % demostrado en 29 579 €',
      },
    },
  },
  {
    domain: 'SALAIRE',
    slug: 'salaire-brut-net',
    category: 'PARTICULIERS',
    statutes: ['CSS Art. L241-13', 'Décret 2026-509', 'CGI Art. 197'],
    seo: {
      fr: {
        title: 'Simulateur Salaire Brut → Net → Superbrut 2026 & Falaise RGDU 3×SMIC',
        h1: 'Simulateur Salaire Brut en Net, Net après IR & Coût Employeur RGDU 2026',
        description: 'Convertissez votre salaire brut en net avant/après impôt et coût employeur (Superbrut) 2026 avec la nouvelle RGDU (ex-Fillon) et la falaise prouvée de +1 313 € à 65 629 € (3 × SMIC).',
        highlight: 'Découverte Lean 4 : falaise employeur +1 313 € au passage des 3 × SMIC (65 629 €)',
      },
      en: {
        title: 'French Gross to Net Salary & Employer Cost 2026 Calculator (RGDU)',
        h1: 'Gross → Net Salary, Take-Home Pay & 2026 RGDU Employer Cost',
        description: 'Convert French 2026 gross salary to net before/after income tax and employer Superbrut cost, featuring the newly proven +€1,313 RGDU cliff at 3 × SMIC (€65,629).',
        highlight: 'Lean 4 discovery: +€1,313 employer Superbrut cliff at 3 × SMIC (€65,629)',
      },
      de: {
        title: 'Brutto-Netto-Rechner Frankreich 2026 & Arbeitgeberkosten RGDU',
        h1: 'Brutto → Netto → Arbeitgeberkosten (Superbrut) & RGDU 2026',
        description: 'Französischer Brutto-Netto- und Arbeitgeberkostenrechner 2026 mit der neuen RGDU-Entlastung und dem bewiesenen +1.313-€-Sprung bei 3 × SMIC (65.629 €).',
        highlight: 'Lean-4-Fund: +1.313 € Arbeitgeber-Klippe bei 65.629 €',
      },
      es: {
        title: 'Calculadora Salario Bruto a Neto Francia 2026 y Coste Empresa RGDU',
        h1: 'Simulador Salario Bruto → Neto → Coste Empresa (RGDU 2026)',
        description: 'Convierta salario bruto francés 2026 a neto antes y después de IR y coste total empleador con la nueva RGDU y el salto de +1 313 € en 3 × SMIC (65 629 €).',
        highlight: 'Hallazgo Lean 4: salto +1 313 € de coste empresa en 65 629 €',
      },
    },
  },
  {
    domain: 'NICHES',
    slug: 'niches-fiscales',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 200-0 A', 'CGI Art. 199 sexdecies', 'CGI Art. 200', 'CGI Art. 200 quater B'],
    seo: {
      fr: {
        title: 'Simulateur Niches Fiscales & Crédits d’Impôt 2026 — Plafond 10 000 € / 18 000 €',
        h1: 'Simulateur Plafonnement Global des Niches Fiscales & Crédits d’Impôt 2026',
        description: 'Calculez vos crédits emploi à domicile (50 %), garde d’enfant (< 6 ans), dons Coluche (75 % / 66 %) et vérifiez l’écrêtement du plafond de 10 000 € / 18 000 € (CGI Art. 200-0 A).',
        highlight: 'Prouvé Lean 4 : les dons Art. 200 échappent au plafond global de 10 000 €',
      },
      en: {
        title: 'French Tax Credits & €10,000 Global Cap Simulator 2026 (CGI 200-0 A)',
        h1: 'French Tax Credits & €10k / €18k Global Niche Cap Simulator 2026',
        description: 'Compute French home-services (50%), childcare (50%), and Coluche charity (75%/66%) tax credits against the €10,000 / €18,000 global ceiling (CGI Art. 200-0 A).',
        highlight: 'Proven in Lean 4: Art. 200 charity donations escape the €10,000 cap',
      },
      de: {
        title: 'Steuergutschriften & 10.000-€-Deckel Frankreich 2026 (Art. 200-0 A)',
        h1: 'Simulator Steuergutschriften & 10k/18k-€-Deckel Frankreich 2026',
        description: 'Berechnen Sie französische Steuergutschriften für Haushaltshilfe, Kinderbetreuung und Spenden im Rahmen des 10.000-€-/18.000-€-Deckels.',
        highlight: 'Lean 4 bewiesen: Spenden Art. 200 bleiben außerhalb des 10k-€-Deckels',
      },
      es: {
        title: 'Simulador Créditos Fiscales y Tope 10 000 € Francia 2026 (CGI 200-0 A)',
        h1: 'Simulador Deducciones Fiscales y Tope Global 10k / 18k € 2026',
        description: 'Calcule créditos de empleo doméstico, guardería y donaciones Coluche frente al límite global francés de 10 000 € / 18 000 € (CGI Art. 200-0 A).',
        highlight: 'Demostrado en Lean 4: donaciones Art. 200 fuera del tope de 10 000 €',
      },
    },
  },
  {
    domain: 'PFU',
    slug: 'pfu-vs-bareme',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 200 A', 'CGI Art. 158 3-2°', 'LFSS 2026'],
    seo: {
      fr: {
        title: 'Simulateur PFU 31,4 % (Flat Tax 2026) vs Barème Progressif Dividendes',
        h1: 'Simulateur PFU 31,4 % (LFSS 2026) vs. Barème Progressif',
        description: 'Comparez la nouvelle Flat Tax 2026 à 31,4 % (12,8 % IR + 18,6 % PS) avec l’option au barème progressif (abattement 40 % + 6,8 % CSG déductible) selon votre TMI.',
        highlight: 'Hausse LFSS 2026 : PFU relevé à 31,4 % (18,6 % prélèvements sociaux)',
      },
      en: {
        title: 'French 31.4% Flat Tax (PFU 2026) vs Progressive Scale Calculator',
        h1: '2026 31.4% PFU Flat Tax vs. Progressive Income Scale Simulator',
        description: 'Compare France’s updated 2026 31.4% PFU (12.8% IR + 18.6% social levies) against progressive taxation with 40% dividend allowance and 6.8% deductible CSG.',
        highlight: 'LFSS 2026 update: PFU raised from 30% to 31.4%',
      },
      de: {
        title: 'PFU 31,4 % (Flat Tax 2026) vs. Tarif Frankreich Rechner',
        h1: 'PFU 31,4 % vs. Progressiver Einkommensteuertarif (Art. 200 A)',
        description: 'Vergleichen Sie die neue französische Flat Tax 2026 von 31,4 % mit dem progressiven Tarif (40 % Freibetrag + 6,8 % CSG).',
        highlight: 'LFSS 2026: PFU auf 31,4 % angehoben',
      },
      es: {
        title: 'Simulador PFU 31,4 % (Flat Tax 2026) vs Baremo Progresivo Francia',
        h1: 'Simulador PFU 31,4 % frente a Baremo Progresivo (CGI Art. 200 A)',
        description: 'Compare el nuevo PFU francés 2026 del 31,4 % con la opción de baremo progresivo (reducción 40 % + 6,8 % CSG deducible).',
        highlight: 'LFSS 2026: PFU elevado al 31,4 %',
      },
    },
  },
  {
    domain: 'CRYPTO',
    slug: 'crypto-actifs',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 150 VH bis', 'CGI Art. 200 C', 'LFSS 2026'],
    seo: {
      fr: {
        title: 'Simulateur Impôt Crypto 2026 (PFU 31,4 % & Seuil 305 € — Art. 150 VH bis)',
        h1: 'Simulateur Plus-Values Crypto-Actifs 2026 (CGI Art. 150 VH bis)',
        description: 'Calculez votre impôt crypto 2026 au PFU 31,4 % ou au barème progressif avec la formule exacte du portefeuille global et la falaise d’exonération à 305 €.',
        highlight: 'Falaise prouvée Lean 4 : +86,66 € d’impôt dès 306 € de cessions annuelles',
      },
      en: {
        title: 'French Crypto Tax 2026 Calculator — 31.4% PFU & €305 Exemption Cliff',
        h1: 'French Crypto-Asset Capital Gains Simulator 2026 (Art. 150 VH bis)',
        description: 'Calculate French 2026 crypto capital gains using the exact global portfolio formula, 31.4% PFU vs progressive option, and the proven €305 exemption cliff.',
        highlight: 'Lean 4 proof: +€86.66 instant tax jump at €306 annual disposals',
      },
      de: {
        title: 'Krypto-Steuer Frankreich 2026 Rechner — PFU 31,4 % & 305-€-Grenze',
        h1: 'Krypto-Veräußerungsgewinne Frankreich 2026 (Art. 150 VH bis)',
        description: 'Berechnen Sie französische Krypto-Steuern 2026 nach der exakten Gesamtportfolio-Formel mit 31,4 % PFU und der bewiesenen 305-€-Klippe.',
        highlight: 'Bewiesener Sprung von +86,66 € bei 306 € Verkaufserlös',
      },
      es: {
        title: 'Simulador Impuesto Cripto Francia 2026 — PFU 31,4 % y Umbral 305 €',
        h1: 'Simulador Plusvalías Criptoactivos Francia 2026 (Art. 150 VH bis)',
        description: 'Calcule impuestos cripto en Francia 2026 con la fórmula exacta de cartera global, PFU 31,4 % frente a baremo y salto en 305 €.',
        highlight: 'Salto demostrado en Lean 4 de +86,66 € al superar 305 €',
      },
    },
  },
  {
    domain: 'PER',
    slug: 'per-retraite',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 163 quatervicies', 'PASS 2026'],
    seo: {
      fr: {
        title: 'Simulateur PER 2026 — Plafond PASS 48 060 € & Arbitrage TMI Entrée/Sortie',
        h1: 'Simulateur Plan d’Épargne Retraite (PER) 2026 — CGI Art. 163 quatervicies',
        description: 'Calculez votre plafond de déduction PER 2026 (plancher 4 806 €, plafond 38 448 € basé sur PASS 48 060 €), l’économie d’IR immédiate et le gain net selon votre TMI à la retraite.',
        highlight: 'Plafond 2026 exact : 4 806 € min. à 38 448 € max. (8 PASS)',
      },
      en: {
        title: 'French PER Retirement Plan 2026 Calculator — PASS €48,060 Ceiling',
        h1: 'PER Retirement Tax Deduction & Arbitrage Simulator 2026',
        description: 'Calculate your 2026 French PER deductible allowance (€4,806–€38,448 based on €48,060 PASS), upfront tax savings, and net retirement MTR arbitrage.',
        highlight: '2026 statutory PER ceiling: €4,806 min to €38,448 max (8 PASS)',
      },
      de: {
        title: 'PER Altersvorsorge Frankreich 2026 Rechner — PASS 48.060 €',
        h1: 'PER-Simulator 2026 — Abzugshöchstbetrag & Steuersatz-Arbitrage',
        description: 'Berechnen Sie den französischen PER-Abzugsrahmen 2026 (4.806 €–38.448 €) und den Netto-Steuervorteil zwischen Ein- und Auszahlung.',
        highlight: 'Gesetzlicher Rahmen 2026: 4.806 € bis 38.448 €',
      },
      es: {
        title: 'Simulador PER Jubilación Francia 2026 — Límite PASS 48 060 €',
        h1: 'Simulador Plan de Ahorro Jubilación (PER) 2026 (CGI 163 quatervicies)',
        description: 'Calcule su límite de deducción PER 2026 en Francia (4 806 €–38 448 €), el ahorro inmediato de IR y el arbitraje neto en la jubilación.',
        highlight: 'Límite legal 2026: 4 806 € mín. a 38 448 € máx.',
      },
    },
  },
  {
    domain: 'BSPCE',
    slug: 'bspce-aga',
    category: 'PARTICULIERS',
    statutes: ['CGI Art. 163 bis G', 'CGI Art. 80 quaterdecies', 'LFSS 2026'],
    seo: {
      fr: {
        title: 'Simulateur BSPCE & Actions Gratuites AGA 2026 — Seuil 3 ans & 300 k€',
        h1: 'Simulateur BSPCE & Actions Gratuites (AGA) 2026 — LFSS 2026',
        description: 'Calculez l’impôt net sur vos BSPCE (48,6 % < 3 ans vs 31,4 % ≥ 3 ans) et Actions Gratuites AGA (abattement 50 % ≤ 300 k€) avec la hausse LFSS 2026 à 18,6 % de prélèvements sociaux.',
        highlight: 'Falaise 3 ans BSPCE (+17,2 pts) & bascule 300 k€ AGA prouvées en Lean 4',
      },
      en: {
        title: 'French BSPCE & Free Shares (AGA) 2026 Tax Calculator — LFSS 2026',
        h1: 'Startup Equity Simulator 2026: BSPCE & Free Shares (AGA)',
        description: 'Calculate 2026 French startup equity taxes on BSPCE (48.6% under 3 years vs 31.4% at 3+ years) and AGA free shares with LFSS 2026 18.6% social levies.',
        highlight: '3-year BSPCE cliff (+17.2 pts) & €300k AGA jump proven in Lean 4',
      },
      de: {
        title: 'BSPCE & Gratisaktien (AGA) Frankreich 2026 Steuerrechner',
        h1: 'BSPCE- & AGA-Simulator 2026 (CGI Art. 163 bis G & 80 quaterdecies)',
        description: 'Berechnen Sie französische Startup-Beteiligungssteuern 2026 für BSPCE (3-Jahres-Schwelle) und Gratisaktien AGA (300k-€-Grenze) inkl. 18,6 % PS.',
        highlight: '3-Jahres-BSPCE-Klippe (+17,2 Pkt.) in Lean 4 bewiesen',
      },
      es: {
        title: 'Simulador BSPCE y Acciones Gratuitas AGA Francia 2026 (LFSS 2026)',
        h1: 'Simulador BSPCE y Acciones Gratuitas AGA 2026',
        description: 'Calcule impuestos franceses 2026 sobre BSPCE (umbral 3 años: 48,6 % vs 31,4 %) y acciones gratuitas AGA (umbral 300 k€) con 18,6 % PS.',
        highlight: 'Salto de 3 años BSPCE (+17,2 pts) demostrado en Lean 4',
      },
    },
  },
  {
    domain: 'IFI',
    slug: 'ifi-2026',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 964', 'CGI Art. 977'],
    seo: {
      fr: {
        title: 'Simulateur IFI 2026 — Barème, Falaise 1,3 M€ (+1 250 €) & Décote 1,95 %',
        h1: 'Simulateur IFI 2026 — Impôt sur la Fortune Immobilière',
        description: 'Calculez votre IFI 2026 exact (CGI Art. 964 & 977) avec la décote 1,3–1,4 M€, la falaise d’entrée de +1 250,02 € et la pente marginale de 1,95 % supérieure au taux maximal de 1,50 %.',
        highlight: 'Prouvé Lean 4 : falaise +1 250,02 € à 1,3 M€ & taux marginal 1,95 %',
      },
      en: {
        title: 'French IFI Wealth Tax 2026 Calculator — €1.3M Cliff & 1.95% Slope',
        h1: 'IFI 2026 Simulator — French Real Estate Wealth Tax',
        description: 'Calculate France’s 2026 IFI real estate wealth tax with the €1.3M–€1.4M décote, the proven +€1,250.02 entry cliff, and the anomalous 1.95% marginal slope.',
        highlight: 'Proven in Lean 4: +€1,250.02 cliff at €1.3M & 1.95% > 1.50% slope',
      },
      de: {
        title: 'IFI Immobilien-Vermögensteuer Frankreich 2026 Rechner',
        h1: 'IFI-Simulator 2026 — Französische Immobilien-Vermögensteuer',
        description: 'Exakter IFI-Rechner 2026 inkl. 1,3–1,4 Mio.-€-Décote, bewiesenem +1.250,02-€-Sprung und 1,95 %-Grenzsteigung.',
        highlight: 'Lean 4 bewiesen: +1.250,02 € Sprung & 1,95 % Grenzsteigung',
      },
      es: {
        title: 'Simulador IFI Patrimonio Inmobiliario Francia 2026 (Art. 964 y 977)',
        h1: 'Simulador IFI 2026 — Impuesto sobre la Fortuna Inmobiliaria',
        description: 'Calcule el IFI francés 2026 con la décote 1,3–1,4 M€, el salto de +1 250,02 € y la pendiente marginal del 1,95 % demostrada en Lean 4.',
        highlight: 'Demostrado en Lean 4: salto +1 250,02 € y pendiente 1,95 %',
      },
    },
  },
  {
    domain: 'DMTO',
    slug: 'frais-de-notaire-dmto',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 1594 D', 'CGI Art. 1584', 'CGI Art. 1647 V', 'Code com. A444-91'],
    seo: {
      fr: {
        title: 'Simulateur Frais de Notaire & DMTO 2026 (Plafond 5,00 % LF 2025/2026)',
        h1: 'Simulateur Frais de Notaire & Droits de Mutation DMTO 2026',
        description: 'Calculez vos frais de notaire 2026 exacts dans l’ancien (départements à 5,00 %, primo-accédant 4,50 %, 3,80 %) ou le neuf / VEFA (0,715 % TPF) avec barème réglementé A444-91.',
        highlight: 'Plafond départemental DMTO relevé à 5,00 % (exonération primo-accédant)',
      },
      en: {
        title: 'French Notary Fees & DMTO Transfer Tax 2026 Calculator (5.00% Cap)',
        h1: 'French Notary Fees & Property Transfer Tax (DMTO) 2026 Simulator',
        description: 'Calculate exact 2026 French notary fees and DMTO transfer duties for resale properties (5.00% cap, 4.50% first-time buyer) vs new builds / VEFA (0.715% TPF).',
        highlight: 'Updated 2026 5.00% departmental DMTO ceiling & exact A444-91 notary scale',
      },
      de: {
        title: 'Notarkosten & Grunderwerbsteuer (DMTO) Frankreich 2026 Rechner',
        h1: 'Notarkosten- & DMTO-Simulator Frankreich 2026',
        description: 'Berechnen Sie exakte französische Notargebühren (A444-91) und DMTO-Steuern 2026 für Bestand (5,00 % / 4,50 %) und Neubau / VEFA.',
        highlight: 'Neuer DMTO-Höchstsatz 5,00 % (LF 2025/2026)',
      },
      es: {
        title: 'Simulador Gastos de Notaría y DMTO Francia 2026 (Tope 5,00 %)',
        h1: 'Simulador Gastos de Notaría y DMTO 2026 en Francia',
        description: 'Calcule gastos notariales franceses 2026 (A444-91) e impuestos DMTO en segunda mano (5,00 % / 4,50 %) frente a obra nueva / VEFA (0,715 %).',
        highlight: 'Nuevo tope departamental DMTO del 5,00 % (LF 2025/2026)',
      },
    },
  },
  {
    domain: 'PV',
    slug: 'plus-value-immobiliere',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 150 VC', 'CGI Art. 1609 nonies G', 'LF 2025 Art. 84'],
    seo: {
      fr: {
        title: 'Simulateur Plus-Value Immobilière 2026 — Abattements, Surtaxe & Amort. LMNP',
        h1: 'Simulateur Plus-Value Immobilière & Surtaxe 2026 (CGI Art. 150 VC)',
        description: 'Calculez votre impôt sur la plus-value immobilière 2026 (19 % IR + 17,2 % PS préservés), les abattements pour durée de détention (22 / 30 ans), la réintégration LMNP et la surtaxe.',
        highlight: 'Taux marginal prouvé de 67,2 % et saut +500 € dans les paliers de surtaxe',
      },
      en: {
        title: 'French Real Estate Capital Gains Tax 2026 Calculator — Surtax & LMNP',
        h1: 'French Real Estate Capital Gains & Surtax Simulator 2026',
        description: 'Calculate 2026 French property capital gains tax (19% IR + 17.2% preserved PS), 22/30-year holding allowances, LF 2025 LMNP depreciation recapture, and surtax cliffs.',
        highlight: 'Proven 67.2% marginal rate & +€500 cliff across surtax bands',
      },
      de: {
        title: 'Immobilien-Veräußerungsgewinn Frankreich 2026 Rechner (Art. 150 VC)',
        h1: 'Immobiliengewinn- & Zuschlags-Simulator Frankreich 2026',
        description: 'Berechnen Sie französische Immobilien-Veräußerungsgewinne 2026 (19 % ESt + 17,2 % PS), Haltedauer-Abschläge, LMNP-AfA-Hinzurechnung und Zuschlag.',
        highlight: 'Bewiesene 67,2 %-Grenzrate & +500-€-Sprung',
      },
      es: {
        title: 'Simulador Plusvalía Inmobiliaria Francia 2026 — Sobretasa y LMNP',
        h1: 'Simulador Plusvalía Inmobiliaria y Sobretasa Francia 2026',
        description: 'Calcule la plusvalía inmobiliaria francesa 2026 (19 % IR + 17,2 % PS), reducciones por tenencia (22/30 años), reintegración LMNP y sobretasa.',
        highlight: 'Tasa marginal del 67,2 % y salto de +500 € demostrados en Lean 4',
      },
    },
  },
  {
    domain: 'LMNP',
    slug: 'lmnp-foncier',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 50-0', 'CGI Art. 32', 'CGI Art. 156 I-3°', 'Loi Le Meur'],
    seo: {
      fr: {
        title: 'Simulateur LMNP vs Location Nue 2026 — Loi Le Meur (15 k€ / 83,6 k€) & Réel',
        h1: 'Simulateur Location Meublée (LMNP) vs. Nue & Loi Le Meur 2026',
        description: 'Comparez Micro-BIC, Régime Réel (amortissements) et Location Nue avec les seuils Loi Le Meur (15 000 € Airbnb non classé / 30 %) et le différentiel PS 18,6 % LMNP vs 17,2 % nu.',
        highlight: 'Intègre Loi Le Meur 15 k€ & différentiel LFSS 2026 (18,6 % LMNP vs 17,2 % nu)',
      },
      en: {
        title: 'French LMNP Furnished vs Unfurnished Rental Tax 2026 (Loi Le Meur)',
        h1: 'LMNP Furnished vs. Unfurnished Rental Simulator 2026 (Loi Le Meur)',
        description: 'Compare Micro-BIC, Actual Regime with depreciation, and unfurnished rentals under Loi Le Meur (€15k Airbnb cap) and the 2026 18.6% vs 17.2% social levy split.',
        highlight: 'Includes Loi Le Meur €15k cap & LFSS 2026 18.6% vs 17.2% PS split',
      },
      de: {
        title: 'LMNP Möblierte vs. Unmöblierte Vermietung Frankreich 2026 (Loi Le Meur)',
        h1: 'LMNP- & Vermietungs-Simulator Frankreich 2026 (Loi Le Meur)',
        description: 'Vergleichen Sie Micro-BIC, Real-Regime (AfA) und unmöblierte Vermietung inkl. Loi Le Meur (15k-€-Grenze) und 18,6 % vs. 17,2 % Sozialabgaben.',
        highlight: 'Inkl. Loi Le Meur (15k €) & LFSS 2026 (18,6 % vs. 17,2 % PS)',
      },
      es: {
        title: 'Simulador LMNP Alquiler Amueblado vs Sin Amueblar Francia 2026',
        h1: 'Simulador Alquiler LMNP y Ley Le Meur 2026 (CGI Art. 50-0)',
        description: 'Compare Micro-BIC, Régimen Real (amortizaciones) y alquiler sin amueblar con los límites Ley Le Meur (15 k€ Airbnb) y 18,6 % vs 17,2 % PS.',
        highlight: 'Incluye Ley Le Meur 15 k€ y brecha LFSS 2026 (18,6 % vs 17,2 %)',
      },
    },
  },
  {
    domain: 'AV',
    slug: 'assurance-vie',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 990 I', 'CGI Art. 757 B', 'CGI Art. 790 G'],
    seo: {
      fr: {
        title: 'Simulateur Assurance-Vie Succession 2026 — Avant 70 ans (990 I) vs Après 70 ans (757 B)',
        h1: 'Simulateur Fiscalité Transmission Assurance-Vie (Art. 990 I vs 757 B)',
        description: 'Comparez la transmission d’assurance-vie avant 70 ans (abattement 152 500 €, 20 % / 31,25 %) et après 70 ans (abattement 30 500 €, plus-values 100 % exonérées).',
        highlight: 'Croisement prouvé Lean 4 : gains 100 % exonérés après 70 ans (Art. 757 B)',
      },
      en: {
        title: 'French Assurance-Vie Inheritance Tax 2026 — Before vs After Age 70',
        h1: 'French Life Insurance (Assurance-Vie) Inheritance Simulator (990 I vs 757 B)',
        description: 'Compare French life-insurance succession taxes for premiums paid before age 70 (€152,500 allowance) vs after age 70 (€30,500 cap, investment gains 100% exempt).',
        highlight: 'Proven in Lean 4: investment gains are 100% tax-free after age 70',
      },
      de: {
        title: 'Assurance-Vie Erbschaftsteuer Frankreich 2026 — Vor vs. Nach 70',
        h1: 'Assurance-Vie Simulator: Vor 70 Jahren (990 I) vs. Nach 70 (757 B)',
        description: 'Vergleichen Sie die Besteuerung französischer Lebensversicherungen vor und nach dem 70. Lebensjahr (Gewinne nach 70 komplett steuerfrei).',
        highlight: 'Lean 4 bewiesen: Wertzuwächse nach 70 zu 100 % steuerfrei',
      },
      es: {
        title: 'Simulador Seguro de Vida Francia 2026 — Antes y Después de 70 años',
        h1: 'Simulador Sucesión Seguro de Vida (CGI Art. 990 I vs 757 B)',
        description: 'Compare la fiscalidad sucesoria del seguro de vida francés antes de los 70 años y después de los 70 años (plusvalías 100 % exentas).',
        highlight: 'Demostrado en Lean 4: plusvalías 100 % exentas tras los 70 años',
      },
    },
  },
  {
    domain: 'SUCC',
    slug: 'droits-de-succession',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 777', 'CGI Art. 779', 'CGI Art. 796-0 bis'],
    seo: {
      fr: {
        title: 'Simulateur Droits de Succession 2026 — Barème CGI Art. 777 & Abattements 779',
        h1: 'Simulateur Droits de Succession 2026 (CGI Art. 777 & 779)',
        description: 'Calculez vos droits de succession 2026 exacts en ligne directe (abattement 100 000 €), conjoint/PACS (exonéré), frère/sœur (15 932 €) ou non-parent (60 %) — 14 théorèmes prouvés.',
        highlight: '14 théorèmes prouvés en Lean 4 sur le barème progressif Art. 777',
      },
      en: {
        title: 'French Inheritance Tax 2026 Calculator — CGI Art. 777 & 779 Allowances',
        h1: 'French Inheritance Tax Simulator 2026 (CGI Art. 777 & 779)',
        description: 'Calculate exact 2026 French inheritance tax for direct-line heirs (€100k allowance), spouses/PACS (exempt), siblings (€15,932), and unrelated heirs (60%).',
        highlight: '14 kernel-verified Lean 4 theorems on CGI Art. 777 brackets',
      },
      de: {
        title: 'Erbschaftsteuer Frankreich 2026 Rechner — Freibeträge & Tarif Art. 777',
        h1: 'Erbschaftsteuer-Simulator Frankreich 2026 (CGI Art. 777 & 779)',
        description: 'Berechnen Sie die exakte französische Erbschaftsteuer 2026 für Kinder (100k € Freibetrag), Ehepartner (0 €), Geschwister und Dritte (60 %).',
        highlight: '14 Kernel-Theoreme in Lean 4 bewiesen',
      },
      es: {
        title: 'Simulador Impuesto de Sucesiones Francia 2026 (CGI Art. 777 y 779)',
        h1: 'Simulador Derechos de Sucesión Francia 2026 (Art. 777 y 779)',
        description: 'Calcule el impuesto de sucesiones francés 2026 en línea directa (100 000 €), cónyuge/PACS (exento), hermanos o terceros (60 %).',
        highlight: '14 teoremas demostrados en Lean 4 sobre el baremo Art. 777',
      },
    },
  },
  {
    domain: 'DON',
    slug: 'donation-demembrement',
    category: 'PATRIMOINE',
    statutes: ['CGI Art. 669', 'CGI Art. 777', 'CGI Art. 779'],
    seo: {
      fr: {
        title: 'Simulateur Donation & Démembrement (Usufruit / Nue-Propriété) — Barème Art. 669',
        h1: 'Simulateur Donation avec Réserve d’Usufruit 2026 (CGI Art. 669)',
        description: 'Calculez les droits de donation en nue-propriété selon le barème fiscal CGI Art. 669 et visualisez les sauts de +10 points d’assiette à 51, 61, 71 et 81 ans.',
        highlight: 'Prouvé Lean 4 : +10 000 € de droits du jour au lendemain à 61 ans (500 k€)',
      },
      en: {
        title: 'French Gift Tax & Usufruct Split (CGI Art. 669) 2026 Calculator',
        h1: 'Gift Tax & Usufruct / Bare-Ownership Simulator (CGI Art. 669)',
        description: 'Calculate French bare-ownership gift taxes using the Art. 669 statutory age scale and visualize overnight +10-point tax jumps at ages 51, 61, 71, and 81.',
        highlight: 'Lean 4 proof: +€10,000 overnight gift-tax jump at donor age 61 (€500k)',
      },
      de: {
        title: 'Schenkung & Nießbrauch Frankreich 2026 Rechner (CGI Art. 669)',
        h1: 'Schenkungsteuer & Nießbrauch-Simulator (CGI Art. 669)',
        description: 'Berechnen Sie französische Schenkungsteuer bei Nießbrauchsvorbehalt inkl. der +10-%-Alterssprünge bei 51, 61, 71 und 81 Jahren.',
        highlight: 'Lean 4 bewiesen: +10.000 € Sprung über Nacht mit 61 Jahren',
      },
      es: {
        title: 'Simulador Donación y Usufructo Francia 2026 (Baremo CGI Art. 669)',
        h1: 'Simulador Donación con Reserva de Usufructo (CGI Art. 669)',
        description: 'Calcule el impuesto de donación en nuda propiedad en Francia según el baremo Art. 669 y los saltos de +10 puntos a los 51, 61, 71 y 81 años.',
        highlight: 'Demostrado en Lean 4: +10 000 € de impuesto al cumplir 61 años',
      },
    },
  },
  {
    domain: 'DIR',
    slug: 'dirigeant-sasu-eurl',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 219', 'CGI Art. 200 A', 'CSS Art. L131-6'],
    seo: {
      fr: {
        title: 'Simulateur Dirigeant SASU vs EURL 2026 — Arbitrage Salaire / Dividendes',
        h1: 'Simulateur Rémunération Dirigeant SASU vs. EURL 2026',
        description: 'Comparez le revenu net en poche entre SASU (salaire / dividendes au PFU 31,4 %) et EURL TNS (cotisations sociales sur dividendes > 10 % du capital — CSS Art. L131-6).',
        highlight: 'Arbitrage complet IS + cotisations + IR + PFU 31,4 % (LFSS 2026)',
      },
      en: {
        title: 'French Founder SASU vs EURL 2026 Calculator — Salary vs Dividends',
        h1: 'SASU vs. EURL Founder Compensation Simulator 2026',
        description: 'Compare net take-home pay between French SASU (salary or 31.4% PFU dividends) and EURL TNS (social charges on dividends exceeding 10% share capital).',
        highlight: 'Full 2026 corporate tax + social charges + 31.4% PFU comparison',
      },
      de: {
        title: 'SASU vs. EURL Frankreich 2026 Rechner — Gehalt vs. Dividende',
        h1: 'Gründer-Simulator SASU vs. EURL 2026 (Gehalt / Dividenden)',
        description: 'Vergleichen Sie das Nettoeinkommen in SASU und EURL TNS (10-%-Kapitalgrenze nach CSS L131-6) inkl. 31,4 % PFU 2026.',
        highlight: 'Kompletter KSt- + Sozialabgaben- + PFU-31,4-%-Vergleich',
      },
      es: {
        title: 'Simulador Fundador SASU vs EURL Francia 2026 — Salario vs Dividendos',
        h1: 'Simulador Remuneración SASU frente a EURL 2026',
        description: 'Compare el ingreso neto en SASU y EURL TNS (cotizaciones sobre dividendos > 10 % del capital) con IS y PFU 31,4 % (LFSS 2026).',
        highlight: 'Arbitraje completo IS + cotizaciones + PFU 31,4 %',
      },
    },
  },
  {
    domain: 'IS',
    slug: 'impot-sur-les-societes',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 219 I-b'],
    seo: {
      fr: {
        title: 'Simulateur Impôt sur les Sociétés (IS) PME 2026 — Taux 15 % / 25 % & Falaise 10 M€',
        h1: 'Simulateur Impôt sur les Sociétés (IS) PME 2026 (CGI Art. 219)',
        description: 'Calculez votre IS 2026 exact (taux réduit PME 15 % jusqu’à 42 500 €, taux normal 25 %) et visualisez la falaise de +4 250 € au dépassement de 10 000 000 € de chiffre d’affaires.',
        highlight: 'Prouvé Lean 4 : falaise instantanée +4 250 € à CA = 10 000 001 €',
      },
      en: {
        title: 'French Corporate Tax (IS) 2026 Calculator — 15% SME Rate & €10M Cliff',
        h1: 'French Corporate Income Tax (IS) 2026 Simulator (CGI Art. 219)',
        description: 'Calculate 2026 French corporate tax (15% SME rate up to €42,500 profit, 25% standard rate) and see the proven +€4,250 cliff at €10,000,001 turnover.',
        highlight: 'Lean 4 proof: +€4,250 instant cliff at €10,000,001 turnover',
      },
      de: {
        title: 'Körperschaftsteuer Frankreich (IS) 2026 Rechner — 15 % KMU & 10-Mio.-Klippe',
        h1: 'Körperschaftsteuer-Simulator (IS) Frankreich 2026 (Art. 219)',
        description: 'Berechnen Sie die französische Körperschaftsteuer 2026 (15 % bis 42.500 € Gewinn, 25 % regulär) inkl. +4.250-€-Sprung bei 10 Mio. € Umsatz.',
        highlight: 'Lean 4 bewiesen: +4.250 € Sprung bei 10.000.001 € Umsatz',
      },
      es: {
        title: 'Simulador Impuesto de Sociedades (IS) Francia 2026 — 15 % PYME y 25 %',
        h1: 'Simulador Impuesto sobre Sociedades (IS) Francia 2026 (Art. 219)',
        description: 'Calcule el IS francés 2026 (15 % PYME hasta 42 500 €, 25 % general) y el salto de +4 250 € al superar 10 000 000 € de facturación.',
        highlight: 'Demostrado en Lean 4: salto de +4 250 € en 10 000 001 €',
      },
    },
  },
  {
    domain: 'MICRO',
    slug: 'micro-entreprise-tva',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 50-0', 'CGI Art. 102 ter', 'CGI Art. 293 B'],
    seo: {
      fr: {
        title: 'Simulateur Micro-Entreprise & Franchise en Base de TVA 2026 (Seuils & Abattements)',
        h1: 'Simulateur Micro-Entreprise & Franchise de TVA 2026 (Art. 50-0 & 293 B)',
        description: 'Vérifiez vos plafonds Micro-BIC / Micro-BNC 2026 (83 600 € / 203 100 € / 15 000 €), votre base imposable après abattement et vos seuils de base et majorés de TVA.',
        highlight: 'Inclut les seuils de franchise TVA base & majoré (37,5k / 41,25k / 85k / 93,5k €)',
      },
      en: {
        title: 'French Micro-Entrepreneur & VAT Exemption Thresholds 2026 Calculator',
        h1: 'Micro-Business & VAT Franchise Threshold Simulator 2026',
        description: 'Check 2026 French Micro-BIC/BNC ceilings (€83,600 / €203,100 / €15,000), flat deductions, and base vs immediate VAT thresholds (CGI Art. 293 B).',
        highlight: 'Tracks both base and immediate-cutoff VAT franchise thresholds',
      },
      de: {
        title: 'Micro-Entreprise & USt-Grenzen Frankreich 2026 Rechner (Art. 50-0 / 293 B)',
        h1: 'Micro-Unternehmen & USt-Kleinunternehmer-Simulator 2026',
        description: 'Prüfen Sie französische Micro-BIC/BNC-Grenzen 2026 (83,6k / 203,1k / 15k €), Pauschalen und USt-Schwellen (Art. 293 B).',
        highlight: 'Inkl. regulärer & sofortiger USt-Schwellen (Art. 293 B)',
      },
      es: {
        title: 'Simulador Micro-Empresa y Franquicia de IVA Francia 2026 (Art. 50-0 / 293 B)',
        h1: 'Simulador Micro-Empresa y Umbrales de IVA 2026',
        description: 'Verifique los topes franceses Micro-BIC/BNC 2026 (83,6k / 203,1k / 15k €), deducciones y umbrales base y reforzados de IVA.',
        highlight: 'Incluye umbrales base e inmediatos de franquicia de IVA',
      },
    },
  },
  {
    domain: 'TVA',
    slug: 'tva-2026',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 278', 'CGI Art. 296', 'CGI Art. 297 A'],
    seo: {
      fr: {
        title: 'Calculateur TVA 2026 — HT ↔ TTC, DOM, Corse & TVA sur la Marge (Art. 297 A)',
        h1: 'Simulateur TVA 2026 — Métropole, DOM, Corse & Régime de la Marge',
        description: 'Convertissez HT ↔ TTC sur tous les taux français (20 %, 10 %, 5,5 %, 2,1 %, DOM 8,5 %, Corse 0,9 %) ou calculez la TVA sur la marge (CGI Art. 297 A).',
        highlight: 'Tous les taux métropole, DOM, Corse & TVA sur marge (Art. 297 A)',
      },
      en: {
        title: 'French VAT 2026 Calculator — HT ↔ TTC, Overseas DOM, Corsica & Margin Scheme',
        h1: 'French VAT Simulator 2026 (Mainland, DOM, Corsica & Margin Scheme)',
        description: 'Convert net ↔ gross across all French VAT rates (20%, 10%, 5.5%, 2.1%, DOM 8.5%, Corsica 0.9%) or compute margin-scheme VAT (CGI Art. 297 A).',
        highlight: 'All Mainland, Overseas, Corsica rates + Art. 297 A margin scheme',
      },
      de: {
        title: 'Umsatzsteuer (TVA) Frankreich 2026 Rechner — Netto/Brutto & Marge',
        h1: 'TVA-Simulator Frankreich 2026 (Festland, DOM, Korsika & Marge)',
        description: 'Netto-Brutto-Umrechnung für alle französischen TVA-Sätze (20 %, 10 %, 5,5 %, 2,1 %, DOM 8,5 %) sowie Differenzbesteuerung (Art. 297 A).',
        highlight: 'Alle TVA-Sätze inkl. DOM, Korsika & Differenzbesteuerung',
      },
      es: {
        title: 'Calculadora IVA (TVA) Francia 2026 — HT/TTC, DOM, Córcega y Margen',
        h1: 'Simulador IVA Francia 2026 — Metrópoli, DOM, Córcega y Margen',
        description: 'Convierta HT ↔ TTC en todos los tipos franceses (20 %, 10 %, 5,5 %, 2,1 %, DOM 8,5 %) y calcule el régimen del margen (CGI Art. 297 A).',
        highlight: 'Todos los tipos de IVA franceses y régimen del margen (Art. 297 A)',
      },
    },
  },
  {
    domain: 'TS',
    slug: 'taxe-sur-les-salaires',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 231', 'CGI Art. 1679', 'CGI Art. 1679 A'],
    seo: {
      fr: {
        title: 'Simulateur Taxe sur les Salaires 2026 — Falaise +571,75 € à 1 201 € (Art. 1679)',
        h1: 'Simulateur Taxe sur les Salaires 2026 (CGI Art. 231 & 1679)',
        description: 'Calculez votre Taxe sur les Salaires 2026 (barème 4,25 / 8,50 / 13,60 %, franchise 1 200 €, décote 2 040 €, abattement associations -24 256 €) et la falaise prouvée de +571,75 €.',
        highlight: 'Découverte Lean 4 : falaise de +571,75 € au passage de 1 200 € à 1 201 €',
      },
      en: {
        title: 'French Payroll Tax (Taxe sur les Salaires) 2026 — +€571.75 Cliff Proven',
        h1: 'French Payroll Tax (Taxe sur les Salaires) 2026 Simulator',
        description: 'Calculate 2026 French Taxe sur les Salaires (4.25/8.50/13.60%, non-profit -€24,256 relief, DOM rates) and inspect the Lean 4-proven +€571.75 cliff at €1,201.',
        highlight: 'Lean 4 discovery: +€571.75 instant cliff from €1,200 to €1,201',
      },
      de: {
        title: 'Lohnsummensteuer Frankreich (Taxe sur les Salaires) 2026 Rechner',
        h1: 'Taxe sur les Salaires 2026 Simulator (CGI Art. 231 & 1679)',
        description: 'Berechnen Sie die französische Lohnsummensteuer 2026 inkl. Vereinsfreibetrag (-24.256 €) und dem in Lean 4 bewiesenen +571,75-€-Sprung bei 1.201 €.',
        highlight: 'Lean-4-Fund: +571,75 € Sprung bei 1.201 €',
      },
      es: {
        title: 'Simulador Taxe sur les Salaires Francia 2026 — Salto +571,75 €',
        h1: 'Simulador Taxe sur les Salaires 2026 (CGI Art. 231 y 1679)',
        description: 'Calcule la Taxe sur les Salaires francesa 2026 (asociaciones -24 256 €, DOM) y el salto de +571,75 € demostrado en Lean 4 en 1 201 €.',
        highlight: 'Hallazgo Lean 4: salto instantáneo de +571,75 € en 1 201 €',
      },
    },
  },
  {
    domain: 'CFE',
    slug: 'cfe-2026',
    category: 'ENTREPRISES',
    statutes: ['CGI Art. 1647 D'],
    seo: {
      fr: {
        title: 'Simulateur CFE 2026 — Cotisation Foncière Minimum & 6 Falaises CA (Art. 1647 D)',
        h1: 'Simulateur CFE 2026 — Barème Base Minimum (CGI Art. 1647 D)',
        description: 'Estimez votre Cotisation Foncière des Entreprises (CFE) 2026 selon les 6 tranches légales de chiffre d’affaires (exonération ≤ 5 000 €, plafonds jusqu’à 7 769 €) et votre taux communal.',
        highlight: '6 falaises de chiffre d’affaires formellement prouvées en Lean 4',
      },
      en: {
        title: 'French CFE Local Business Tax 2026 Calculator — 6 Turnover Cliffs',
        h1: 'CFE 2026 Minimum Local Business Tax Simulator (CGI Art. 1647 D)',
        description: 'Estimate 2026 French CFE minimum tax across all 6 statutory turnover brackets (exempt ≤ €5,000, up to €7,769 max base) and municipal rates.',
        highlight: 'All 6 statutory turnover step-cliffs proven in Lean 4',
      },
      de: {
        title: 'CFE Mindestgewerbesteuer Frankreich 2026 Rechner (Art. 1647 D)',
        h1: 'CFE-Simulator 2026 — Kommunale Mindestbemessung (Art. 1647 D)',
        description: 'Schätzen Sie die französische CFE 2026 über alle 6 gesetzlichen Umsatzstufen (frei ≤ 5.000 €, bis 7.769 € Basis) und Gemeindesätze.',
        highlight: 'Alle 6 Umsatz-Stufenklippen in Lean 4 bewiesen',
      },
      es: {
        title: 'Simulador CFE 2026 Francia — Base Mínima y 6 Saltos de Facturación',
        h1: 'Simulador CFE 2026 — Contribución Local de Empresas (Art. 1647 D)',
        description: 'Estime la CFE francesa 2026 en sus 6 tramos legales de facturación (exenta ≤ 5 000 €, base hasta 7 769 €) y tipo municipal.',
        highlight: '6 saltos legales de facturación demostrados en Lean 4',
      },
    },
  },
  {
    domain: 'MALUS',
    slug: 'malus-ecologique-2026',
    category: 'CIBS_LPF',
    statutes: ['CIBS Art. L421-62', 'CIBS Art. L421-75', 'CIBS Art. L421-79'],
    seo: {
      fr: {
        title: 'Simulateur Malus Écologique CO₂ & Poids 2026 — Barème CIBS Exact (80 000 € max)',
        h1: 'Simulateur Malus Écologique CO₂ & Masse 2026 (CIBS L421-62)',
        description: 'Calculez le malus écologique 2026 exact (barème CIBS 84 tranches dès 108 g/km jusqu’à 80 000 €), le malus au poids dès 1 500 kg et les abattements familles nombreuses.',
        highlight: 'Barème CIBS 2026 exact (84 tranches) · pente 3 111 €/g · plafond 80 000 €',
      },
      en: {
        title: 'French 2026 CO₂ & Weight Vehicle Malus Calculator — Exact CIBS Scale',
        h1: '2026 French CO₂ & Mass Vehicle Malus Simulator (CIBS L421-62)',
        description: 'Compute exact 2026 French car malus taxes across the 84-point CIBS CO₂ schedule (from 108 g/km up to €80,000), mass malus from 1,500 kg, and family allowances.',
        highlight: 'Exact 84-point 2026 CIBS schedule · €3,111/g peak slope · €80,000 cap',
      },
      de: {
        title: 'CO₂- & Gewichtsmalus Frankreich 2026 Rechner (CIBS L421-62)',
        h1: 'CO₂- & Gewichtsmalus-Simulator Frankreich 2026 (CIBS)',
        description: 'Berechnen Sie den exakten französischen Kfz-Malus 2026 (84 CIBS-Stufen ab 108 g/km bis 80.000 €), Gewichtsmalus ab 1.500 kg und Familienabzüge.',
        highlight: 'Exakte 84-Punkte-CIBS-Tabelle 2026 · max. 80.000 €',
      },
      es: {
        title: 'Simulador Malus Ecológico CO₂ y Peso Francia 2026 (CIBS L421-62)',
        h1: 'Simulador Malus Ecológico CO₂ y Masa 2026 (CIBS)',
        description: 'Calcule el malus francés 2026 exacto (84 tramos CIBS desde 108 g/km hasta 80 000 €), malus por peso desde 1 500 kg y bonificaciones familiares.',
        highlight: 'Baremo CIBS 2026 exacto (84 tramos) · tope 80 000 €',
      },
    },
  },
  {
    domain: 'LPF',
    slug: 'lpf-prescription-penalites',
    category: 'CIBS_LPF',
    statutes: ['LPF Art. L169', 'LPF Art. L176', 'LPF Art. L186', 'CGI Art. 1727–1729'],
    seo: {
      fr: {
        title: 'Simulateur Prescription Fiscale & Pénalités 2026 — LPF L169 & Droit à l’Erreur',
        h1: 'Simulateur Délais de Reprise (LPF) & Pénalités Fiscales (CGI 1727–1729)',
        description: 'Calculez la date de fin de prescription fiscale (3, 6 ou 10 ans : IR, IS, TVA, IFI), les intérêts de retard (0,20 %/mois), les majorations (10/40/80 %) et l’économie du droit à l’erreur (-50 %).',
        highlight: 'Prouvé Lean 4 : droit à l’erreur Art. 1727 V (-50 %) vs. 80 % fraude',
      },
      en: {
        title: 'French Tax Audit Limitation & Penalties 2026 Calculator (LPF L169–L186)',
        h1: 'Tax Audit Limitation Periods & Penalties Simulator (LPF & CGI 1727)',
        description: 'Compute French tax statute of limitations (3, 6, or 10 years), late-payment interest (0.20%/mo), surcharges (10%/40%/80%), and Art. 1727 V right-to-error relief (-50%).',
        highlight: 'Lean 4 proof: Art. 1727 V spontaneous correction halves late interest',
      },
      de: {
        title: 'Steuerverjährung & Strafen Frankreich 2026 Rechner (LPF L169–L186)',
        h1: 'Simulator Steuerverjährung & Zuschläge Frankreich (LPF & CGI 1727)',
        description: 'Berechnen Sie französische Verjährungsfristen (3/6/10 Jahre), Verzugszinsen, Zuschläge (10/40/80 %) und den Nachlass bei Selbstanzeige (-50 %).',
        highlight: 'Lean 4 bewiesen: Recht auf Irrtum (-50 % Zinsen) vs. 80 % Betrug',
      },
      es: {
        title: 'Simulador Prescripción Fiscal y Sanciones Francia 2026 (LPF L169)',
        h1: 'Simulador Prescripción Fiscal y Penalizaciones (LPF y CGI 1727)',
        description: 'Calcule los plazos de prescripción fiscal en Francia (3, 6 o 10 años), intereses de demora, recargos (10/40/80 %) y el derecho al error (-50 %).',
        highlight: 'Demostrado en Lean 4: derecho al error Art. 1727 V (-50 % intereses)',
      },
    },
  },
];

export const SIM_BY_DOMAIN: Record<SimDomain, SimMeta> = Object.fromEntries(
  SIM_CATALOG.map((m) => [m.domain, m]),
) as Record<SimDomain, SimMeta>;

export const SIM_BY_SLUG: Record<string, SimMeta> = Object.fromEntries(
  SIM_CATALOG.map((m) => [m.slug, m]),
);

export function simPagePath(domain: SimDomain, lang: Locale): string {
  const slug = SIM_BY_DOMAIN[domain].slug;
  return lang === 'fr' ? `/simulateur/${slug}/` : `/${lang}/simulateur/${slug}/`;
}

export function simProofHref(domain: SimDomain): string {
  return `/lean/Rules/${PROOF_FILE[domain]}`;
}

export function simLabel(domain: SimDomain, lang: Locale): string {
  return SIM_UI[lang].tabs[domain].label;
}
