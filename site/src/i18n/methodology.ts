import ov from '../data/overview.json';
import { fmtNum, fmtSnapshotDate, type Locale } from './translations';

const N = (n: number, loc: Locale) => fmtNum(n, loc);
const D = (loc: Locale) => fmtSnapshotDate(ov.snapshot_date, loc);
const LINES = (ov as any).lean_total_lines || 4019;
const FUZZ_MODELS = Object.keys(ov.fuzz_by_model).length;

export interface MethodologyContent {
  lead: string;
  toc: { id: string; label: string }[];
  stats: { num: string; color?: string; title: string; sub: string }[];
  pipelineTitle: string;
  pipelineSub: string;
  pipeline: { step: string; title: string; meta: string; body: string }[];
  layersCta: [string, string, string];
  layersMetric: [string, string, string];
  techTitle: string;
  arithTitle: string;
  arithBadge: string;
  arithBody: string;
  arithBullets: string[];
  fuzzCardTitle: string;
  fuzzCardBadge: string;
  fuzzCardBody: string;
  fuzzBullets: string[];
  proofColModule: string;
  proofColScope: string;
  proofColThms: string;
  proofColLines: string;
  proofColStatus: string;
  proofColActions: string;
  proofOpenSim: string;
  proofOpenRaw: string;
  proofTotals: string;
  epistemicInTitle: string;
  epistemicIn: string[];
  epistemicOutTitle: string;
  epistemicOut: string[];
  sourcesTitle: string;
  sources: { name: string; license: string; stats: string; desc: string; href: string; linkLabel: string }[];
  copyBtn: string;
  copiedBtn: string;
  legalCards: { title: string; body: string }[];
}

export const METHODOLOGY_CONTENT: Record<Locale, MethodologyContent> = {
  fr: {
    lead: `Comment impots.dev compile les 7 codes fiscaux officiels (${N(ov.total_articles, 'fr')} articles) en types Lean ${ov.lean_version}, vérifie ${ov.lean_proofs_total} théorèmes sans sorry et contrôle ${N(ov.fuzz_total_cases, 'fr')} cas de fuzzing différentiel à 0,0 centime d’écart.`,
    toc: [
      { id: 'pipeline', label: 'Pipeline' },
      { id: 'architecture', label: '3 couches' },
      { id: 'arithmetic', label: 'Arithmétique & Fuzzing' },
      { id: 'proofs', label: `Registre des preuves (${ov.lean_proofs_total})` },
      { id: 'epistemics', label: 'Limites épistémiques' },
      { id: 'repro', label: 'Sources & Reproductibilité' },
      { id: 'legal', label: 'Mentions légales' },
    ],
    stats: [
      { num: String(ov.lean_proofs_total), color: 'var(--green)', title: 'Théorèmes noyau Lean 4', sub: `${ov.lean_build_jobs} jobs Lake · 0 sorry · 0 erreur` },
      { num: N(LINES, 'fr'), color: 'var(--blue)', title: 'Lignes de Lean 4 publiées', sub: `${(ov.lean_modules || []).length} modules auditables en texte brut` },
      { num: N(ov.fuzz_total_cases, 'fr'), color: 'var(--green)', title: 'Cas de fuzzing différentiel', sub: `${N(Math.round(ov.fuzz_throughput_cps), 'fr')} cas/s (${ov.fuzz_eval_seconds}s) · 0 écart` },
      { num: '100%', color: 'var(--purple)', title: 'Articles des 7 codes vérifiés', sub: `${N(ov.total_articles, 'fr')} articles · ${ov.crossrefs_classified_pct}% renvois` },
    ],
    pipelineTitle: 'Pipeline de vérification de bout en bout',
    pipelineSub: `Exécuté de façon déterministe sur les données publiques officielles du ${D('fr')}.`,
    pipeline: [
      {
        step: '01',
        title: 'Ingestion Open Data',
        meta: `${N(ov.total_articles, 'fr')} articles · ${N(ov.bofip_docs_audited, 'fr')} BOFiP`,
        body: 'Extraction des 7 miroirs Git DILA/Légifrance (Tricoteuses), de l’historique de 6 629 abrogations, de la doctrine BOFiP active et du flux CSV Sénat PLF 2027.',
      },
      {
        step: '02',
        title: 'Compilation noyau Lean 4',
        meta: `Lean ${ov.lean_version} · ${ov.lean_build_jobs} jobs`,
        body: 'Génération des structures d’articles, graphes de renvois et 23 modules fiscaux en arithmétique entière exacte, compilés par le noyau Lean sans aucun sorry.',
      },
      {
        step: '03',
        title: 'Fuzzing différentiel & Git Blame',
        meta: `${N(ov.fuzz_total_cases, 'fr')} cas · 0,0¢ max`,
        body: `Comparaison binaire natif impots-check vs oracle Python indépendant sur ${FUZZ_MODELS} moteurs complets, croisement Git des lois d’origine et détection des renvois morts.`,
      },
      {
        step: '04',
        title: 'Export statique & Linter client',
        meta: '100 % statique · 0 serveur',
        body: 'Export des datasets JSON compacts, publication directe des 26 fichiers .lean et exécution temps réel des 23 simulateurs et du linter PLF dans le navigateur.',
      },
    ],
    layersCta: ['Explorer les bugs & Git →', 'Ouvrir les 23 simulateurs →', 'Tester le PLF Linter →'],
    layersMetric: [
      `${N(ov.total_articles, 'fr')} articles · ${ov.lean_corpus_theorems + ov.lean_defect_proofs} théorèmes`,
      `${ov.tax_domains} domaines · ${ov.lean_tax_theorems} théorèmes · 0,0¢`,
      `${N(ov.plf_amendments_scanned, 'fr')} amendements · 100 % navigateur`,
    ],
    techTitle: 'Garanties mathématiques & validation différentielle',
    arithTitle: 'Arithmétique entière exacte (zéro flottant IEEE-754)',
    arithBadge: 'Nat / Int · Centimes & 10⁻⁴ €',
    arithBody: 'Toutes les formules fiscales Lean 4 évitent les nombres à virgule flottante. Les montants sont représentés en centimes (× 100) ou en dix-millièmes d’euro (× 10 000) pour reproduire exactement les arrondis légaux du CGI.',
    arithBullets: [
      'Aucun sorry ni axiome personnalisé : preuves fermées par decide, omega et lemmes arithmétiques standard.',
      'Invariants structurels prouvés universellement (monotonie, plancher zéro, continuité ou sauts exacts à 1 € près).',
      'Miroir TypeScript 1:1 (tax2026.ts) reprenant la même arithmétique entière dans les simulateurs navigateur.',
    ],
    fuzzCardTitle: 'Fuzzing différentiel Lean 4 natif vs. Python',
    fuzzCardBadge: `${N(ov.fuzz_total_cases, 'fr')} cas · 100 % accord`,
    fuzzCardBody: `Au-delà des preuves internes au noyau, le binaire natif compilé (lake exe impots-check) et le moteur TypeScript sont confrontés à un oracle Python indépendant sur ${FUZZ_MODELS} moteurs complets et ${(ov.golden_test_vectors || []).length} vecteurs officiels 2026.`,
    fuzzBullets: [
      `Débit mesuré : ${N(Math.round(ov.fuzz_throughput_cps), 'fr')} cas/seconde (${ov.fuzz_eval_seconds} s pour l’évaluation Lean complète).`,
      'Écart maximal observé : 0,0000 centime sur les 20 500 cas aléatoires et aux bornes critiques.',
      'Détection automatique des pics de taux marginal (CDHR 101,1 %, IR 43,5 %, IFI 1,95 %, TS +571,75 €).',
    ],
    proofColModule: 'Module Lean 4',
    proofColScope: 'Base légale / Périmètre',
    proofColThms: 'Théorèmes',
    proofColLines: 'Lignes',
    proofColStatus: 'Statut',
    proofColActions: 'Accès direct',
    proofOpenSim: 'Simulateur',
    proofOpenRaw: 'Voir .lean ↗',
    proofTotals: `Total vérifié : ${(ov.lean_modules || []).length} modules publiés · ${ov.lean_proofs_total} théorèmes · ${N(LINES, 'fr')} lignes · 0 sorry`,
    epistemicInTitle: 'Ce que Lean 4 prouve mécaniquement',
    epistemicIn: [
      'Intégrité structurelle et existence des 13 050 renvois croisés sur les 7 codes fiscaux officiels.',
      'Cohérence temporelle (états VIGUEUR / ABROGE / ABROGE_DIFF et falaises planifiées au 01/01/2027).',
      'Détection exacte des anomalies de caractères (İ turc U+0130, tiret U+2013) et alinéas abrogés.',
      'Exactitude quantitative des barèmes, décotes, plafonds, surtaxes et effets de seuil (> 100 % marginal).',
      'Propriétés algébriques globales : monotonie, additivité TVA, absence de déficit artificiel par amortissement.',
    ],
    epistemicOutTitle: 'Hors preuve formelle (appréciation juridique)',
    epistemicOut: [
      'Notions qualitatives et jurisprudentielles : acte anormal de gestion, abus de droit (LPF L. 64), intention frauduleuse.',
      'Domiciliation fiscale factuelle et conventions fiscales bilatérales internationales.',
      'Délibérations locales propres à chaque commune ou département hors plafonds nationaux du CGI.',
      'Taux de cotisations sociales simplifiés (~82 % SASU / ~45 % TNS) utilisés à titre pédagogique dans l’arbitrage Dirigeant.',
      'Règles d’éco-score post-juillet 2026 pour certains véhicules électriques dans le malus masse.',
    ],
    sourcesTitle: 'Sources Open Data officielles',
    sources: [
      {
        name: 'DILA / Légifrance (Tricoteuses)',
        license: 'Licence Ouverte Etalab 2.0',
        stats: `${N(ov.total_articles, 'fr')} articles · 7 codes · ${N(ov.repeals_indexed_in_git, 'fr')} abrogations Git`,
        desc: 'Textes consolidés officiels CGI, Annexes I–IV, LPF et CIBS avec identifiants LEGIARTI et historique législatif par commit.',
        href: 'https://www.legifrance.gouv.fr/',
        linkLabel: 'legifrance.gouv.fr ↗',
      },
      {
        name: 'DGFiP — BOFiP-Impôts',
        license: 'Open Data data.economie.gouv.fr',
        stats: `${N(ov.bofip_docs_audited, 'fr')} publications · ${N(ov.bofip_citations_extracted, 'fr')} citations`,
        desc: 'Doctrine fiscale administrative opposable au titre de l’article L. 80 A du LPF, analysée intégralement avec permaliens officiels.',
        href: 'https://bofip.impots.gouv.fr/',
        linkLabel: 'bofip.impots.gouv.fr ↗',
      },
      {
        name: 'Sénat — PLF 2027 (Texte n° 155)',
        license: 'Open Data data.senat.fr',
        stats: `${N(ov.plf_amendments_scanned, 'fr')} amendements · ${N(ov.plf_tax_amendments, 'fr')} fiscaux`,
        desc: 'Jeu complet CSV des amendements parlementaires en session 2026–2027 passé au linter pré-législatif avant adoption.',
        href: 'https://www.senat.fr/dossier-legislatif/pjlf2027.html',
        linkLabel: 'senat.fr ↗',
      },
    ],
    copyBtn: 'Copier les commandes',
    copiedBtn: 'Copié ✓',
    legalCards: [
      {
        title: 'Indépendance & non-affiliation',
        body: 'impots.dev est une initiative citoyenne indépendante & open source. Ce site n’est affilié ni à la DGFiP, ni au ministère de l’Économie, ni au Parlement français.',
      },
      {
        title: 'Portée indicative (hors conseil fiscal)',
        body: 'Les simulateurs, audits BOFiP et diagnostics PLF sont fournis à des fins pédagogiques et scientifiques de vérification formelle. Ils ne remplacent pas un avis d’avocat fiscaliste ou d’expert-comptable.',
      },
      {
        title: 'Hébergement & vie privée (zéro traceur)',
        body: 'Site 100 % statique hébergé sur Cloudflare Pages (Cloudflare, Inc.). Aucun cookie publicitaire, aucun outil d’analytics tiers, et toutes les saisies dans les simulateurs ou le linter restent localement dans votre navigateur.',
      },
    ],
  },

  en: {
    lead: `How impots.dev compiles all 7 official French tax codes (${N(ov.total_articles, 'en')} articles) into Lean ${ov.lean_version} types, proves ${ov.lean_proofs_total} sorry-free kernel theorems, and cross-checks ${N(ov.fuzz_total_cases, 'en')} differential fuzz cases at 0.0¢ max discrepancy.`,
    toc: [
      { id: 'pipeline', label: 'Pipeline' },
      { id: 'architecture', label: '3 Layers' },
      { id: 'arithmetic', label: 'Arithmetic & Fuzzing' },
      { id: 'proofs', label: `Proof Registry (${ov.lean_proofs_total})` },
      { id: 'epistemics', label: 'Epistemic Scope' },
      { id: 'repro', label: 'Data & Reproducibility' },
      { id: 'legal', label: 'Legal Notice' },
    ],
    stats: [
      { num: String(ov.lean_proofs_total), color: 'var(--green)', title: 'Lean 4 Kernel Theorems', sub: `${ov.lean_build_jobs} Lake jobs · 0 sorry · 0 errors` },
      { num: N(LINES, 'en'), color: 'var(--blue)', title: 'Lines of Published Lean 4', sub: `${(ov.lean_modules || []).length} directly inspectable .lean modules` },
      { num: N(ov.fuzz_total_cases, 'en'), color: 'var(--green)', title: 'Differential Fuzz Cases', sub: `${N(Math.round(ov.fuzz_throughput_cps), 'en')} cases/s (${ov.fuzz_eval_seconds}s) · 0 diff` },
      { num: '100%', color: 'var(--purple)', title: 'Articles Across 7 Codes', sub: `${N(ov.total_articles, 'en')} articles · ${ov.crossrefs_classified_pct}% refs` },
    ],
    pipelineTitle: 'End-to-End Verification Pipeline',
    pipelineSub: `Deterministically executed against official public open data as of ${D('en')}.`,
    pipeline: [
      {
        step: '01',
        title: 'Open Data Ingestion',
        meta: `${N(ov.total_articles, 'en')} articles · ${N(ov.bofip_docs_audited, 'en')} BOFiP`,
        body: 'Parses all 7 official DILA/Légifrance Git mirrors (Tricoteuses), 6,629 historical repeals, live DGFiP BOFiP doctrine, and the Senate PLF 2027 CSV feed.',
      },
      {
        step: '02',
        title: 'Lean 4 Kernel Compilation',
        meta: `Lean ${ov.lean_version} · ${ov.lean_build_jobs} jobs`,
        body: 'Compiles article ASTs, cross-reference graphs, and 23 exact-integer tax rule modules through the Lean 4 kernel with zero sorry placeholders.',
      },
      {
        step: '03',
        title: 'Differential Fuzzing & Git Blame',
        meta: `${N(ov.fuzz_total_cases, 'en')} cases · 0.0¢ max`,
        body: `Cross-checks the compiled native impots-check binary and TypeScript engine against an independent Python oracle across ${FUZZ_MODELS} full engines, tracing defects to enacting laws.`,
      },
      {
        step: '04',
        title: 'Static Export & Client Linter',
        meta: '100% static · 0 backend',
        body: 'Exports pruned JSON bundles, publishes all 26 raw .lean proof files, and runs all 23 simulators and the PLF Bill Linter client-side.',
      },
    ],
    layersCta: ['Explore Statutory Bugs →', 'Open 23 Simulators →', 'Try PLF Bill Linter →'],
    layersMetric: [
      `${N(ov.total_articles, 'en')} articles · ${ov.lean_corpus_theorems + ov.lean_defect_proofs} theorems`,
      `${ov.tax_domains} domains · ${ov.lean_tax_theorems} theorems · 0.0¢`,
      `${N(ov.plf_amendments_scanned, 'en')} amendments · 100% client-side`,
    ],
    techTitle: 'Mathematical Guarantees & Differential Validation',
    arithTitle: 'Exact Integer Arithmetic (Zero IEEE-754 Float Drift)',
    arithBadge: 'Nat / Int · Centimes & 10⁻⁴ €',
    arithBody: 'Every Lean 4 tax model avoids floating-point arithmetic altogether. Amounts are encoded in centimes (× 100) or ten-thousandths of a euro (× 10,000) to mirror statutory CGI truncation and rounding rules.',
    arithBullets: [
      'Zero sorry and zero custom axioms: proofs close via decide, omega, and standard arithmetic lemmas.',
      'Universal structural invariants proved over all inputs (monotonicity, zero floor, continuity, and exact 1 € cliffs).',
      '1:1 TypeScript mirror (tax2026.ts) executing identical integer formulas in the browser simulators.',
    ],
    fuzzCardTitle: 'Native Lean 4 vs. Independent Python Fuzzing',
    fuzzCardBadge: `${N(ov.fuzz_total_cases, 'en')} cases · 100% match`,
    fuzzCardBody: `Beyond internal kernel theorems, the compiled native Lean binary (lake exe impots-check) and TypeScript engine are differentially fuzzed against an independent Python oracle across ${FUZZ_MODELS} engines and ${(ov.golden_test_vectors || []).length} official 2026 golden vectors.`,
    fuzzBullets: [
      `Measured throughput: ${N(Math.round(ov.fuzz_throughput_cps), 'en')} cases/sec (${ov.fuzz_eval_seconds}s full Lean evaluation).`,
      'Maximum observed discrepancy: 0.0000 centimes across all 20,500 randomized and boundary test vectors.',
      'Automated discovery of marginal-rate extrema (101.1% CDHR, 43.5% IR, 1.95% IFI, +€571.75 payroll tax).',
    ],
    proofColModule: 'Lean 4 Module',
    proofColScope: 'Statutory Scope',
    proofColThms: 'Theorems',
    proofColLines: 'Lines',
    proofColStatus: 'Status',
    proofColActions: 'Inspect',
    proofOpenSim: 'Simulator',
    proofOpenRaw: 'View .lean ↗',
    proofTotals: `Verified total: ${(ov.lean_modules || []).length} published modules · ${ov.lean_proofs_total} theorems · ${N(LINES, 'en')} lines · 0 sorry`,
    epistemicInTitle: 'Mechanically Proved by Lean 4',
    epistemicIn: [
      'Structural integrity and resolution of all 13,050 cross-references across all 7 official French tax codes.',
      'Temporal lifecycle consistency (VIGUEUR / ABROGE / ABROGE_DIFF states and scheduled 2027-01-01 cliffs).',
      'Exact character-level defect detection (Turkish İ U+0130, U+2013 dashes) and repealed section citations.',
      'Quantitative exactness of brackets, décotes, ceilings, surtaxes, and >100% marginal tax cliffs.',
      'Global algebraic properties: monotonicity, exact VAT additivity, and depreciation non-negativity.',
    ],
    epistemicOutTitle: 'Outside Formal Proof (Legal Judgment Required)',
    epistemicOut: [
      'Qualitative Conseil d’État standards: "acte anormal de gestion", "abus de droit" (LPF L. 64), fraudulent intent.',
      'Factual tax residency assessments and bilateral international tax treaties.',
      'Local municipal or departmental rate votes outside national CGI statutory ceilings.',
      'Simplified flat social-charge ratios (~82% SASU / ~45% EURL TNS) used for founder comparison.',
      'Post-July 2026 eco-score eligibility conditions for electric vehicles under the mass malus.',
    ],
    sourcesTitle: 'Authoritative Open Data Sources',
    sources: [
      {
        name: 'DILA / Légifrance (Tricoteuses)',
        license: 'Etalab 2.0 Open License',
        stats: `${N(ov.total_articles, 'en')} articles · 7 codes · ${N(ov.repeals_indexed_in_git, 'en')} Git repeals`,
        desc: 'Official codified CGI, Annexes I–IV, LPF, and CIBS statutes with LEGIARTI identifiers and per-commit legislative Git history.',
        href: 'https://www.legifrance.gouv.fr/',
        linkLabel: 'legifrance.gouv.fr ↗',
      },
      {
        name: 'DGFiP — BOFiP-Impôts',
        license: 'Open Data data.economie.gouv.fr',
        stats: `${N(ov.bofip_docs_audited, 'en')} publications · ${N(ov.bofip_citations_extracted, 'en')} citations`,
        desc: 'Binding administrative tax doctrine opposable under LPF Art. L. 80 A, audited in full with official permalinks.',
        href: 'https://bofip.impots.gouv.fr/',
        linkLabel: 'bofip.impots.gouv.fr ↗',
      },
      {
        name: 'French Senate — PLF 2027 (Bill No. 155)',
        license: 'Open Data data.senat.fr',
        stats: `${N(ov.plf_amendments_scanned, 'en')} amendments · ${N(ov.plf_tax_amendments, 'en')} tax-code`,
        desc: 'Complete 2026–2027 parliamentary amendment CSV feed scanned through the pre-enactment statutory linter.',
        href: 'https://www.senat.fr/dossier-legislatif/pjlf2027.html',
        linkLabel: 'senat.fr ↗',
      },
    ],
    copyBtn: 'Copy commands',
    copiedBtn: 'Copied ✓',
    legalCards: [
      {
        title: 'Independence & Non-Affiliation',
        body: 'impots.dev is an independent open-source civic-tech project. It is not affiliated with DGFiP, the French Ministry of Economy, or Parliament.',
      },
      {
        title: 'Indicative Scope (Not Tax Advice)',
        body: 'Simulators, BOFiP audits, and PLF diagnostics are provided for educational and formal-verification purposes only and do not constitute personalized legal or tax advice.',
      },
      {
        title: 'Static Hosting & Zero-Tracking Privacy',
        body: '100% static site hosted on Cloudflare Pages (Cloudflare, Inc.). No advertising cookies, no third-party analytics, and all simulator/linter inputs remain strictly in your browser.',
      },
    ],
  },

  de: {
    lead: `Wie impots.dev alle 7 französischen Steuergesetzbücher (${N(ov.total_articles, 'de')} Artikel) in Lean-${ov.lean_version}-Typen kompiliert, ${ov.lean_proofs_total} Theoreme ohne sorry beweist und ${N(ov.fuzz_total_cases, 'de')} Fuzz-Fälle mit 0,0 Centime Abweichung prüft.`,
    toc: [
      { id: 'pipeline', label: 'Pipeline' },
      { id: 'architecture', label: '3 Ebenen' },
      { id: 'arithmetic', label: 'Arithmetik & Fuzzing' },
      { id: 'proofs', label: `Beweisregister (${ov.lean_proofs_total})` },
      { id: 'epistemics', label: 'Grenzen' },
      { id: 'repro', label: 'Daten & Reproduktion' },
      { id: 'legal', label: 'Hinweise' },
    ],
    stats: [
      { num: String(ov.lean_proofs_total), color: 'var(--green)', title: 'Lean-4-Kernel-Theoreme', sub: `${ov.lean_build_jobs} Lake-Jobs · 0 sorry · 0 Fehler` },
      { num: N(LINES, 'de'), color: 'var(--blue)', title: 'Veröffentlichte Lean-Zeilen', sub: `${(ov.lean_modules || []).length} direkt prüfbare .lean-Module` },
      { num: N(ov.fuzz_total_cases, 'de'), color: 'var(--green)', title: 'Differentielle Fuzz-Fälle', sub: `${N(Math.round(ov.fuzz_throughput_cps), 'de')} Fälle/s (${ov.fuzz_eval_seconds}s) · 0 Diff` },
      { num: '100%', color: 'var(--purple)', title: 'Artikel über 7 Gesetze', sub: `${N(ov.total_articles, 'de')} Artikel · ${ov.crossrefs_classified_pct} % Verweise` },
    ],
    pipelineTitle: 'Durchgängige Verifikations-Pipeline',
    pipelineSub: `Deterministisch ausgeführt auf den offiziellen Open-Data-Ständen vom ${D('de')}.`,
    pipeline: [
      {
        step: '01',
        title: 'Open-Data-Einlesung',
        meta: `${N(ov.total_articles, 'de')} Artikel · ${N(ov.bofip_docs_audited, 'de')} BOFiP`,
        body: 'Liest alle 7 DILA-/Légifrance-Git-Spiegel (Tricoteuses), 6.629 historische Aufhebungen, aktive BOFiP-Doktrin und Senats-PLF-2027-Anträge ein.',
      },
      {
        step: '02',
        title: 'Lean-4-Kernel-Kompilierung',
        meta: `Lean ${ov.lean_version} · ${ov.lean_build_jobs} Jobs`,
        body: 'Kompiliert Artikel-ASTs, Verweisgraphen und 23 Steuermodule in exakter Ganzzahlarithmetik ohne sorry-Platzhalter.',
      },
      {
        step: '03',
        title: 'Fuzzing & Git Blame',
        meta: `${N(ov.fuzz_total_cases, 'de')} Fälle · 0,0¢ max`,
        body: 'Prüft das native impots-check-Binary gegen ein unabhängiges Python-Orakel über 11 Kerne und ordnet jeden Defekt dem Ursprungsgesetz zu.',
      },
      {
        step: '04',
        title: 'Statischer Export & Linter',
        meta: '100 % statisch · 0 Server',
        body: 'Exportiert kompakte JSON-Daten, veröffentlicht alle 20 .lean-Dateien und führt Simulatoren sowie PLF-Linter lokal im Browser aus.',
      },
    ],
    layersCta: ['Gesetzesfehler erkunden →', '23 Simulatoren öffnen →', 'PLF-Linter testen →'],
    layersMetric: [
      `${N(ov.total_articles, 'de')} Artikel · ${ov.lean_corpus_theorems + ov.lean_defect_proofs} Theoreme`,
      `${ov.tax_domains} Bereiche · ${ov.lean_tax_theorems} Theoreme · 0,0¢`,
      `${N(ov.plf_amendments_scanned, 'de')} Anträge · 100 % Browser`,
    ],
    techTitle: 'Mathematische Garantien & Differentialprüfung',
    arithTitle: 'Exakte Ganzzahlarithmetik (null Fließkomma-Drift)',
    arithBadge: 'Nat / Int · Centimes & 10⁻⁴ €',
    arithBody: 'Alle Lean-4-Steuermodelle verzichten vollständig auf Gleitkommazahlen. Beträge werden in Centimes (× 100) oder Zehntausendstel Euro (× 10.000) gerechnet.',
    arithBullets: [
      'Kein sorry, keine benutzerdefinierten Axiome: Beweise schließen per decide, omega und Standard-Lemmata.',
      'Universelle Invarianten über alle Eingaben (Monotonie, Null-Untergrenze, exakte 1-€-Sprünge).',
      '1:1-TypeScript-Spiegel (tax2026.ts) mit identischer Ganzzahlarithmetik im Browser.',
    ],
    fuzzCardTitle: 'Natives Lean 4 vs. unabhängiges Python-Orakel',
    fuzzCardBadge: `${N(ov.fuzz_total_cases, 'de')} Fälle · 100 % exakt`,
    fuzzCardBody: `Das native Lean-Binary (lake exe impots-check) wird über ${FUZZ_MODELS} vollständige Rechenkerne und 26 offizielle 2026-Referenzvektoren gegen Python geprüft.`,
    fuzzBullets: [
      `Durchsatz: ${N(Math.round(ov.fuzz_throughput_cps), 'de')} Fälle/Sekunde (${ov.fuzz_eval_seconds} s Gesamtlaufzeit).`,
      'Maximale Abweichung: 0,0000 Centime über alle 20.500 Zufalls- und Grenzfälle.',
      'Automatische Erkennung von Grenzsteuerspitzen (CDHR 101,1 %, ESt 43,5 %, IFI 1,95 %, TS +571,75 €).',
    ],
    proofColModule: 'Lean-4-Modul',
    proofColScope: 'Rechtsgrundlage / Bereich',
    proofColThms: 'Theoreme',
    proofColLines: 'Zeilen',
    proofColStatus: 'Status',
    proofColActions: 'Direktzugriff',
    proofOpenSim: 'Simulator',
    proofOpenRaw: '.lean öffnen ↗',
    proofTotals: `Geprüft gesamt: ${(ov.lean_modules || []).length} Module · ${ov.lean_proofs_total} Theoreme · ${N(LINES, 'de')} Zeilen · 0 sorry`,
    epistemicInTitle: 'Mechanisch durch Lean 4 bewiesen',
    epistemicIn: [
      'Strukturelle Integrität und Auflösung aller 13.050 Querverweise über 7 Steuergesetzbücher.',
      'Zeitkonsistenz (Status VIGUEUR / ABROGE / ABROGE_DIFF sowie geplante Abläufe zum 01.01.2027).',
      'Zeichengenaue Erkennung von Unicode-Fehlern (İ U+0130, U+2013) und aufgehobenen Absätzen.',
      'Exakte Tarif-, Décote-, Zuschlags- und Schwellenwertberechnung (> 100 % Grenzbelastung).',
      'Algebraische Invarianten: Monotonie, exakte USt-Additivität, nicht-negative Abschreibungsbasis.',
    ],
    epistemicOutTitle: 'Außerhalb formaler Beweise (Rechtsauslegung)',
    epistemicOut: [
      'Qualitative Rechtsprechung des Conseil d’État („acte anormal de gestion“, „abus de droit“ LPF L. 64).',
      'Tatsächliche steuerliche Ansässigkeit und bilaterale Doppelbesteuerungsabkommen.',
      'Kommunale/departementale Hebesätze außerhalb nationaler CGI-Obergrenzen.',
      'Vereinfachte Sozialabgaben-Pauschalen (~82 % SASU / ~45 % TNS) im Gründer-Vergleich.',
      'Eco-Score-Regeln ab Juli 2026 für Elektrofahrzeuge beim Gewichtsmalus.',
    ],
    sourcesTitle: 'Offizielle Open-Data-Quellen',
    sources: [
      {
        name: 'DILA / Légifrance (Tricoteuses)',
        license: 'Offene Lizenz Etalab 2.0',
        stats: `${N(ov.total_articles, 'de')} Artikel · 7 Bücher · ${N(ov.repeals_indexed_in_git, 'de')} Git-Aufhebungen`,
        desc: 'Offizielle kodifizierte Gesetzestexte (CGI, Anhänge I–IV, LPF, CIBS) mit LEGIARTI-IDs und Git-Historie.',
        href: 'https://www.legifrance.gouv.fr/',
        linkLabel: 'legifrance.gouv.fr ↗',
      },
      {
        name: 'DGFiP — BOFiP-Impôts',
        license: 'Open Data data.economie.gouv.fr',
        stats: `${N(ov.bofip_docs_audited, 'de')} Dokumente · ${N(ov.bofip_citations_extracted, 'de')} Zitate`,
        desc: 'Rechtsverbindliche Verwaltungsdoktrin nach LPF Art. L. 80 A mit offiziellen Permalinks.',
        href: 'https://bofip.impots.gouv.fr/',
        linkLabel: 'bofip.impots.gouv.fr ↗',
      },
      {
        name: 'Senat — PLF 2027 (Text Nr. 155)',
        license: 'Open Data data.senat.fr',
        stats: `${N(ov.plf_amendments_scanned, 'de')} Anträge · ${N(ov.plf_tax_amendments, 'de')} steuerlich`,
        desc: 'Vollständiger CSV-Datensatz der Senatsanträge 2026–2027, geprüft vor der Abstimmung.',
        href: 'https://www.senat.fr/dossier-legislatif/pjlf2027.html',
        linkLabel: 'senat.fr ↗',
      },
    ],
    copyBtn: 'Befehle kopieren',
    copiedBtn: 'Kopiert ✓',
    legalCards: [
      {
        title: 'Unabhängigkeit',
        body: 'impots.dev ist ein unabhängiges Open-Source-Bürgerprojekt ohne Verbindung zur DGFiP, zum Finanzministerium oder zum Parlament.',
      },
      {
        title: 'Keine Steuerberatung',
        body: 'Alle Simulatoren, BOFiP-Audits und PLF-Diagnosen dienen ausschließlich Bildungs- und Verifikationszwecken und ersetzen keine individuelle Beratung.',
      },
      {
        title: 'Hosting & Datenschutz (0 Tracker)',
        body: '100 % statische Website auf Cloudflare Pages (Cloudflare, Inc.). Keine Werbe-Cookies, keine Dritt-Tracker; alle Eingaben bleiben lokal im Browser.',
      },
    ],
  },

  es: {
    lead: `Cómo impots.dev compila los 7 códigos fiscales franceses (${N(ov.total_articles, 'es')} artículos) en tipos Lean ${ov.lean_version}, demuestra ${ov.lean_proofs_total} teoremas sin sorry y valida ${N(ov.fuzz_total_cases, 'es')} casos diferenciales con 0,0 céntimos de desvío.`,
    toc: [
      { id: 'pipeline', label: 'Pipeline' },
      { id: 'architecture', label: '3 capas' },
      { id: 'arithmetic', label: 'Aritmética y Fuzzing' },
      { id: 'proofs', label: `Registro de pruebas (${ov.lean_proofs_total})` },
      { id: 'epistemics', label: 'Límites' },
      { id: 'repro', label: 'Fuentes y Reproducibilidad' },
      { id: 'legal', label: 'Aviso legal' },
    ],
    stats: [
      { num: String(ov.lean_proofs_total), color: 'var(--green)', title: 'Teoremas Lean 4', sub: `${ov.lean_build_jobs} jobs Lake · 0 sorry · 0 errores` },
      { num: N(LINES, 'es'), color: 'var(--blue)', title: 'Líneas de Lean 4 publicadas', sub: `${(ov.lean_modules || []).length} módulos .lean auditables` },
      { num: N(ov.fuzz_total_cases, 'es'), color: 'var(--green)', title: 'Pruebas diferenciales', sub: `${N(Math.round(ov.fuzz_throughput_cps), 'es')} casos/s (${ov.fuzz_eval_seconds}s) · 0 error` },
      { num: '100%', color: 'var(--purple)', title: 'Artículos de los 7 códigos', sub: `${N(ov.total_articles, 'es')} artículos · ${ov.crossrefs_classified_pct} % refs` },
    ],
    pipelineTitle: 'Pipeline de verificación de extremo a extremo',
    pipelineSub: `Ejecutado de forma determinista sobre los datos abiertos oficiales del ${D('es')}.`,
    pipeline: [
      {
        step: '01',
        title: 'Ingesta Open Data',
        meta: `${N(ov.total_articles, 'es')} artículos · ${N(ov.bofip_docs_audited, 'es')} BOFiP`,
        body: 'Procesa los 7 espejos Git oficiales DILA/Légifrance (Tricoteuses), 6 629 derogaciones históricas, la doctrina BOFiP y el CSV del Senado PLF 2027.',
      },
      {
        step: '02',
        title: 'Compilación núcleo Lean 4',
        meta: `Lean ${ov.lean_version} · ${ov.lean_build_jobs} jobs`,
        body: 'Compila el grafo de artículos y 23 módulos fiscales en aritmética entera exacta, verificados por el núcleo Lean sin ningún sorry.',
      },
      {
        step: '03',
        title: 'Fuzzing diferencial y Git Blame',
        meta: `${N(ov.fuzz_total_cases, 'es')} casos · 0,0¢ máx`,
        body: `Compara el binario nativo impots-check y el motor TypeScript con un oráculo Python independiente en ${FUZZ_MODELS} motores completos y rastrea cada error hasta su ley de origen.`,
      },
      {
        step: '04',
        title: 'Exportación estática y Linter',
        meta: '100 % estático · 0 servidor',
        body: 'Publica datasets JSON compactos, los 26 módulos .lean en texto plano y ejecuta los 23 simuladores y el linter PLF localmente en el navegador.',
      },
    ],
    layersCta: ['Explorar errores legales →', 'Abrir 23 simuladores →', 'Probar PLF Linter →'],
    layersMetric: [
      `${N(ov.total_articles, 'es')} artículos · ${ov.lean_corpus_theorems + ov.lean_defect_proofs} teoremas`,
      `${ov.tax_domains} dominios · ${ov.lean_tax_theorems} teoremas · 0,0¢`,
      `${N(ov.plf_amendments_scanned, 'es')} enmiendas · 100 % navegador`,
    ],
    techTitle: 'Garantías matemáticas y validación diferencial',
    arithTitle: 'Aritmética entera exacta (cero coma flotante)',
    arithBadge: 'Nat / Int · Céntimos y 10⁻⁴ €',
    arithBody: 'Todas las reglas fiscales en Lean 4 evitan números flotantes IEEE-754. Los importes se calculan en céntimos (× 100) o diezmilésimas de euro (× 10 000) replicando el redondeo legal del CGI.',
    arithBullets: [
      'Cero sorry y cero axiomas propios: pruebas cerradas con decide, omega y lemas estándar.',
      'Invariantes universales demostrados (monotonía, suelo cero y saltos exactos al euro).',
      'Espejo TypeScript 1:1 (tax2026.ts) con la misma aritmética entera en los simuladores.',
    ],
    fuzzCardTitle: 'Fuzzing diferencial Lean 4 nativo vs. Python',
    fuzzCardBadge: `${N(ov.fuzz_total_cases, 'es')} casos · 100 % acuerdo`,
    fuzzCardBody: `El binario nativo Lean (lake exe impots-check) y el motor TypeScript se contrastan con una implementación Python independiente en ${FUZZ_MODELS} motores y ${(ov.golden_test_vectors || []).length} vectores oficiales 2026.`,
    fuzzBullets: [
      `Rendimiento: ${N(Math.round(ov.fuzz_throughput_cps), 'es')} casos/segundo (${ov.fuzz_eval_seconds} s de evaluación total).`,
      'Discrepancia máxima observada: 0,0000 céntimos en los 20 500 casos aleatorios y de frontera.',
      'Detección automática de saltos marginales (CDHR 101,1 %, IR 43,5 %, IFI 1,95 %, TS +571,75 €).',
    ],
    proofColModule: 'Módulo Lean 4',
    proofColScope: 'Base legal / Ámbito',
    proofColThms: 'Teoremas',
    proofColLines: 'Líneas',
    proofColStatus: 'Estado',
    proofColActions: 'Acceso directo',
    proofOpenSim: 'Simulador',
    proofOpenRaw: 'Ver .lean ↗',
    proofTotals: `Total verificado: ${(ov.lean_modules || []).length} módulos publicados · ${ov.lean_proofs_total} teoremas · ${N(LINES, 'es')} líneas · 0 sorry`,
    epistemicInTitle: 'Demostrado mecánicamente por Lean 4',
    epistemicIn: [
      'Integridad estructural y resolución de las 13 050 referencias cruzadas en los 7 códigos fiscales.',
      'Coherencia temporal (estados VIGUEUR / ABROGE / ABROGE_DIFF y expiraciones del 01/01/2027).',
      'Detección exacta de caracteres anómalos (İ turca U+0130, guion U+2013) y apartados derogados.',
      'Exactitud cuantitativa de tramos, deducciones, topes, sobretasas y saltos marginales > 100 %.',
      'Propiedades algebraicas globales: monotonía, aditividad exacta del IVA y no negatividad.',
    ],
    epistemicOutTitle: 'Fuera de la prueba formal (criterio jurídico)',
    epistemicOut: [
      'Criterios cualitativos del Conseil d’État («acte anormal de gestion», «abus de droit» LPF L. 64).',
      'Residencia fiscal fáctica y convenios internacionales de doble imposición.',
      'Tipos locales aprobados por municipios o departamentos fuera de los topes nacionales del CGI.',
      'Cotizaciones sociales medias simplificadas (~82 % SASU / ~45 % TNS) en la comparativa de fundador.',
      'Condiciones de eco-score posteriores a julio 2026 para vehículos eléctricos en el malus de masa.',
    ],
    sourcesTitle: 'Fuentes Open Data oficiales',
    sources: [
      {
        name: 'DILA / Légifrance (Tricoteuses)',
        license: 'Licencia Abierta Etalab 2.0',
        stats: `${N(ov.total_articles, 'es')} artículos · 7 códigos · ${N(ov.repeals_indexed_in_git, 'es')} derogaciones Git`,
        desc: 'Textos codificados oficiales (CGI, Anexos I–IV, LPF, CIBS) con identificadores LEGIARTI e historial Git.',
        href: 'https://www.legifrance.gouv.fr/',
        linkLabel: 'legifrance.gouv.fr ↗',
      },
      {
        name: 'DGFiP — BOFiP-Impôts',
        license: 'Datos Abiertos data.economie.gouv.fr',
        stats: `${N(ov.bofip_docs_audited, 'es')} publicaciones · ${N(ov.bofip_citations_extracted, 'es')} citas`,
        desc: 'Doctrina administrativa oponible conforme al art. L. 80 A LPF, auditada íntegramente con enlaces permanentes.',
        href: 'https://bofip.impots.gouv.fr/',
        linkLabel: 'bofip.impots.gouv.fr ↗',
      },
      {
        name: 'Senado — PLF 2027 (Texto n.º 155)',
        license: 'Datos Abiertos data.senat.fr',
        stats: `${N(ov.plf_amendments_scanned, 'es')} enmiendas · ${N(ov.plf_tax_amendments, 'es')} fiscales`,
        desc: 'Archivo CSV completo de enmiendas parlamentarias 2026–2027 analizado antes de votación.',
        href: 'https://www.senat.fr/dossier-legislatif/pjlf2027.html',
        linkLabel: 'senat.fr ↗',
      },
    ],
    copyBtn: 'Copiar comandos',
    copiedBtn: 'Copiado ✓',
    legalCards: [
      {
        title: 'Independencia y no afiliación',
        body: 'impots.dev es una iniciativa ciudadana independiente y open source sin vinculación con la DGFiP, el Ministerio de Economía ni el Parlamento francés.',
      },
      {
        title: 'Carácter orientativo (no asesoramiento)',
        body: 'Los simuladores, auditorías BOFiP y diagnósticos PLF tienen fines educativos y de verificación formal; no sustituyen el asesoramiento fiscal profesional.',
      },
      {
        title: 'Alojamiento estático y privacidad (0 rastreadores)',
        body: 'Sitio 100 % estático en Cloudflare Pages (Cloudflare, Inc.). Sin cookies publicitarias ni analítica externa; todos los cálculos se ejecutan en tu navegador.',
      },
    ],
  },
};
