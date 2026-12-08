import ov from '../data/overview.json';

export type Locale = 'fr' | 'en' | 'de' | 'es';
export const LOCALES: Locale[] = ['fr', 'en', 'de', 'es'];
export const LOCALE_NAMES: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
};

export function localePath(locale: Locale, route: string): string {
  const clean = route === '/' ? '' : route.replace(/^\/+|\/+$/g, '');
  if (locale === 'fr') return clean ? `/${clean}/` : '/';
  return clean ? `/${locale}/${clean}/` : `/${locale}/`;
}

export function stripLocale(pathname: string): string {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/en' || p === '/de' || p === '/es') return '/';
  if (p.startsWith('/en/') || p.startsWith('/de/') || p.startsWith('/es/')) return p.slice(3) || '/';
  return p;
}

export function intlLocale(locale: Locale): string {
  const map: Record<Locale, string> = { fr: 'fr-FR', en: 'en-US', de: 'de-DE', es: 'es-ES' };
  return map[locale];
}

export function fmtNum(n: number, locale: Locale, opts?: Intl.NumberFormatOptions): string {
  return n.toLocaleString(intlLocale(locale), opts);
}

export function fmtEur(n: number, locale: Locale, decimals = 2): string {
  return `${n.toLocaleString(intlLocale(locale), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}\u202f€`;
}

export function fmtSnapshotDate(isoDate: string, locale: Locale): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString(intlLocale(locale), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function legiUrl(legiId?: string | null): string | null {
  if (!legiId) return null;
  return `https://www.legifrance.gouv.fr/codes/article_lc/${encodeURIComponent(legiId)}`;
}

const N = (n: number, loc: Locale) => fmtNum(n, loc);
const D = (loc: Locale) => fmtSnapshotDate(ov.snapshot_date, loc);

export interface Dict {
  htmlLang: string;
  ogLocale: string;
  tagline: string;
  skipToContent: string;
  civicMotto: string;
  independentNote: string;
  footerLegal: string;
  footerProofs: string;
  footerColNav: string;
  footerColSims: string;
  footerColData: string;
  footerPrivacy: string;
  indefiniteDate: string;
  nav: {
    overview: string;
    bugs: string;
    cliffs: string;
    bofip: string;
    plf: string;
    methodology: string;
  };
  navMeta: {
    primaryAria: string;
    mobileAria: string;
    langAria: string;
    menuOpenAria: string;
    menuCloseAria: string;
    breadcrumbAria: string;
    searchBtn: string;
    searchAria: string;
    searchPlaceholder: string;
    searchEmpty: string;
    searchPages: string;
    searchSims: string;
    descOverview: string;
    descCliffs: string;
    descBugs: string;
    descBofip: string;
    descPlf: string;
    descMethodology: string;
  };
  themeToggle: string;
  footerLeft: string;
  footerRight: string;
  home: {
    title: string;
    metaDesc: string;
    kicker: string;
    h1: string;
    lead: string;
    ctaBugs: string;
    ctaCliffs: string;
    ctaPlf: string;
    discoveriesTitle: string;
    discoveriesSub: string;
    cards: {
      cdhrTag: string; cdhrTitle: string; cdhrBody: string;
      unicodeTag: string; unicodeTitle: string; unicodeBody: string;
      subdivTag: string; subdivTitle: string; subdivBody: string;
      plfTag: string; plfTitle: string; plfBody: string;
      bofipTag: string; bofipTitle: string; bofipBody: string;
      cliffsTag: string; cliffsTitle: string; cliffsBody: string;
    };
    codesTitle: string;
    hubsTitle: string;
    colCode: string;
    colArticles: string;
    colShare: string;
    colArticle: string;
    colCallers: string;
    colStatus: string;
    colExpires: string;
  };
  bugs: {
    title: string;
    metaDesc: string;
    h1: string;
    lead: string;
    kpiUnicode: string;
    kpiSubdiv: string;
    kpiOperative: string;
    kpiFootnotes: string;
    kpiPrefixes: string;
    kpiCliffs: string;
    searchPlaceholder: string;
    vigueurOnly: string;
    hideFootnotes: string;
    shown: string;
    showingRange: string;
    loadMore: string;
    showAll: string;
    cliffSampleNote: string;
    colCategory: string;
    colSource: string;
    colTarget: string;
    colProvenance: string;
    sourceLabel: string;
    repealedLabel: string;
    scheduledExp: string;
    pills: {
      ALL: string; UNICODE: string; SUBDIV: string; DANGLING: string;
      PREFIX: string; TYPO: string; ABROGE: string; CLIFF: string;
    };
  };
  cliffs: {
    title: string;
    metaDesc: string;
    h1: string;
    lead: string;
    kpiDomains: string;
    kpiTheorems: string;
    kpiFuzz: string;
    kpiRevenue: string;
    disclaimer: string;
    viewProof: string;
    fuzzTitle: string;
    fuzzNote: string;
    colModel: string;
    colCases: string;
    colMatches: string;
    colErrors: string;
    colMaxErr: string;
    localMtr: string;
    totalTax: string;
    dragHint: string;
  };
  bofip: {
    title: string;
    metaDesc: string;
    h1: string;
    lead: string;
    kpiDocs: string;
    kpiCitations: string;
    kpiRepealed: string;
    kpiActiveBoi: string;
    kpiTypos: string;
    tabCgi: string;
    tabOther: string;
    tabTypos: string;
    tabSync: string;
    searchPlaceholder: string;
    colRepealed: string;
    colRepealedBy: string;
    colUnqualBoi: string;
    colTotalBofip: string;
    colExample: string;
    colDoc: string;
    colValidSince: string;
    colChar: string;
    colSnippet: string;
    colDomain: string;
    colCgi2026: string;
    colSyncStatus: string;
    statusSynced: string;
    statusNotFound: string;
  };
  plf: {
    title: string;
    metaDesc: string;
    h1: string;
    lead: string;
    kpiScanned: string;
    kpiTax: string;
    kpiErrors: string;
    kpiTotal: string;
    kpiAdopted: string;
    linterTitle: string;
    linterSub: string;
    loadingGraph: string;
    loadError: string;
    retry: string;
    readyGraph: string;
    repealsLabel: string;
    draftLabel: string;
    presetsLabel: string;
    noErrors: string;
    senatTitle: string;
    senatSampleNote: string;
    searchPlaceholder: string;
    colAmend: string;
    colOutcome: string;
    colCat: string;
    colDiag: string;
  };
  methodology: {
    title: string;
    metaDesc: string;
    h1: string;
    layersTitle: string;
    layer1Title: string; layer1Body: string;
    layer2Title: string; layer2Body: string;
    layer3Title: string; layer3Body: string;
    limitsTitle: string;
    limitsBody: string;
    proofsTitle: string;
    proofsLead: string;
    reproTitle: string;
    legalTitle: string;
    legalDisclaimer: string;
    legalData: string;
    legalHosting: string;
  };
}

const FUZZ_MODELS_COUNT = Object.keys(ov.fuzz_by_model).length;

export const TRANSLATIONS: Record<Locale, Dict> = {
  fr: {
    htmlLang: 'fr',
    ogLocale: 'fr_FR',
    tagline: 'Droit fiscal français vérifié formellement en Lean 4',
    skipToContent: 'Aller au contenu principal',
    civicMotto: 'Pour une loi fiscale française lisible, cohérente et vérifiable par chaque citoyen.',
    independentNote: 'Initiative citoyenne indépendante & open source · Non affiliée à la DGFiP ni à l’État français.',
    footerLegal: 'Mentions légales & avertissement',
    footerProofs: 'Preuves Lean 4 (.lean)',
    footerColNav: 'Navigation',
    footerColSims: 'Simulateurs populaires',
    footerColData: 'Preuves & Open Data',
    footerPrivacy: '100 % statique · 0 cookie · 0 traceur',
    indefiniteDate: 'Sans échéance',
    nav: {
      overview: 'Accueil',
      bugs: 'Bugs & Git',
      cliffs: 'Simulateurs',
      bofip: 'Audit BOFiP',
      plf: 'PLF Linter',
      methodology: 'Méthodologie',
    },
    navMeta: {
      primaryAria: 'Navigation principale',
      mobileAria: 'Navigation mobile',
      langAria: 'Choisir la langue',
      menuOpenAria: 'Ouvrir le menu',
      menuCloseAria: 'Fermer le menu',
      breadcrumbAria: 'Fil d’Ariane',
      searchBtn: 'Rechercher',
      searchAria: 'Accès rapide aux simulateurs et pages',
      searchPlaceholder: 'Aller à un simulateur (CDHR, DMTO, LMNP, Malus…) ou une page…',
      searchEmpty: 'Aucun résultat pour cette recherche.',
      searchPages: 'Sections du site',
      searchSims: `Simulateurs fiscaux 2026 (${ov.tax_domains})`,
      descOverview: 'Vue d’ensemble & chiffres clés',
      descCliffs: 'CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, Malus…',
      descBugs: `${ov.dangling_repealed_total} renvois abrogés, ${ov.unicode_typos} typos İ & falaises 2027`,
      descBofip: `${N(ov.bofip_docs_audited, 'fr')} publications DGFiP auditées`,
      descPlf: `Linter temps réel & ${N(ov.plf_amendments_scanned, 'fr')} amendements Sénat`,
      descMethodology: 'Architecture Lean 4, preuves .lean & mentions légales',
    },
    themeToggle: 'Changer de thème',
    footerLeft: `Vérification formelle du droit fiscal français en Lean ${ov.lean_version} (${ov.lean_build_jobs} jobs · ${ov.lean_proofs_total} preuves · ${N(ov.fuzz_total_cases, 'fr')} tests fuzz)`,
    footerRight: `Open Data : DILA / Légifrance (Tricoteuses) · DGFiP BOFiP · Sénat PLF 2027 · ${D('fr')}`,
    home: {
      title: 'Droit fiscal français vérifié en Lean 4',
      metaDesc: `Vérification formelle des 7 codes fiscaux français (${N(ov.total_articles, 'fr')} articles, ${ov.lean_proofs_total} preuves Lean 4), audit BOFiP, linter PLF 2027 et ${ov.tax_domains} simulateurs 2026.`,
      kicker: `France · Code source fiscal de la République · Lean ${ov.lean_version}`,
      h1: 'Le droit fiscal français, compilé et prouvé en Lean 4.',
      lead: `Nous avons formalisé les 7 codes fiscaux officiels (${N(ov.total_articles, 'fr')} articles, ${N(ov.operative_refs, 'fr')} renvois croisés), tracé les erreurs rédactionnelles jusqu’à la loi de finances d’origine par historique Git, audité les ${N(ov.bofip_docs_audited, 'fr')} publications BOFiP en vigueur et analysé ${N(ov.plf_amendments_scanned, 'fr')} vrais amendements du Sénat (PLF 2027) avant adoption.`,
      ctaBugs: 'Explorer les bugs législatifs →',
      ctaCliffs: `${ov.tax_domains} Simulateurs Fiscaux 2026`,
      ctaPlf: 'Tester le PLF Linter',
      discoveriesTitle: 'Découvertes majeures dans le droit fiscal 2026 en vigueur',
      discoveriesSub: `Chaque anomalie ci-dessous est vérifiée mécaniquement sur les textes officiels DILA, DGFiP et Sénat (${D('fr')}).`,
      cards: {
        cdhrTag: 'Preuve Lean 4 · CGI art. 224',
        cdhrTitle: 'Taux marginal combiné de 101,1 % dans le lissage CDHR',
        cdhrBody: 'Entre 298 k€ et 330 k€ (célibataire) ou 615 k€ et 660 k€ (couple), le lissage à 82,5 % de la CDHR + 18,6 % de prélèvements sociaux (LFSS 2026) dépasse 100 % (−1,1 ¢ net par euro supplémentaire.',
        unicodeTag: `${ov.unicode_typos} typos en vigueur · 3 en LF 2026`,
        unicodeTitle: 'Des « İ » turcs (U+0130) dans le CGI officiel',
        unicodeBody: 'CGI 1758 bis → 1609 İ, 1639 A quater → 1383 İ, 1681 septies → 990 İ (plus 2 autres dans le BOFiP en vigueur) cassent la recherche exacte et les liens automatiques.',
        subdivTag: 'Alinéas abrogés · Sanctions',
        subdivTitle: 'Des articles en vigueur citent des alinéas (Abrogé)',
        subdivBody: 'L’article pénal 1753 renvoie aux peines du II de l’article 1736 (Abrogé) ; l’article 44 quindecies (modifié en LF 2026) cite le II abrogé de l’article 1465 A.',
        plfTag: `Sénat PLF 2027 · ${N(ov.plf_amendments_scanned, 'fr')} amdt.`,
        plfTitle: `${ov.plf_adopted_with_findings} amendements adoptés au Sénat contiennent des bugs`,
        plfBody: 'L’amendement adopté I-5 abroge le 199 quater F en laissant 9 renvois orphelins (dont 193 et 197) ; I-344 rect. ter et I-966 insèrent des tirets U+2013.',
        bofipTag: `${N(ov.bofip_docs_audited, 'fr')} docs BOFiP · LPF L. 80 A`,
        bofipTitle: `${ov.bofip_active_boi_unqualified_pct} % des BOI actifs citent des articles abrogés`,
        bofipBody: `${N(ov.bofip_active_boi_unqualified_docs, 'fr')} pages de doctrine BOI active (opposable à l’administration) comportent des citations non qualifiées vers ${N(ov.bofip_repealed_articles, 'fr')} articles fiscaux abrogés.`,
        cliffsTag: `${ov.tax_domains} impôts · ${ov.lean_proofs_total} preuves`,
        cliffsTitle: '+4 250 € IS, +1 250 € IFI, 67,2 % PV & 43,5 % IR',
        cliffsBody: 'Falaise PME à 10 M€ de CA, falaise IFI à 1,3 M€ + pente à 1,95 % > 1,50 %, falaise surtaxe PV à 50 001 € et collision décote/30 % à 29 579 €.',
      },
      codesTitle: `Couverture de vérification — 7 codes fiscaux (100 % articles · ${ov.crossrefs_classified_pct} % renvois)`,
      hubsTitle: 'Articles pivots les plus cités (& risque 2027)',
      colCode: 'Code',
      colArticles: 'Articles',
      colShare: 'Part',
      colArticle: 'Article',
      colCallers: 'Appels',
      colStatus: 'État',
      colExpires: 'Date de fin',
    },
    bugs: {
      title: 'Bugs statutaires & Git Blame',
      metaDesc: `Explorateur des ${ov.dangling_repealed_total} renvois morts, ${ov.unicode_typos} typos Unicode İ et ${N(ov.cliffs_2027, 'fr')} falaises 2027 dans le CGI, le LPF et le CIBS avec provenance Git.`,
      h1: 'Explorateur de bugs fiscaux & provenance législative Git',
      lead: `Chaque anomalie est extraite des dépôts officiels DILA / Légifrance (${D('fr')}) et recoupée avec ${N(ov.repeals_indexed_in_git, 'fr')} articles historiquement abrogés pour identifier à la fois la loi qui a introduit le renvoi et celle qui a abrogé la cible.`,
      kpiUnicode: 'Typos « İ » (U+0130)',
      kpiSubdiv: 'Alinéas (Abrogé) cités',
      kpiOperative: 'Renvois morts opératoires',
      kpiFootnotes: 'Notes éditoriales obsolètes',
      kpiPrefixes: 'Préfixes L./R* erronés',
      kpiCliffs: 'Falaises 2027-01-01',
      searchPlaceholder: 'Rechercher un article (ex: 224, 1758, 1668, 1753, 1465 A) ou une loi (2026-103, 2025-127)...',
      vigueurOnly: 'Uniquement appelants VIGUEUR',
      hideFootnotes: 'Masquer notes éditoriales',
      shown: 'résultats',
      showingRange: 'Affichage {shown} sur {total}',
      loadMore: 'Charger 100 de plus',
      showAll: 'Tout afficher ({total})',
      cliffSampleNote: `Les 50 articles cibles les plus cités qui expirent en 2027 (sur ${N(ov.cliffs_2027, 'fr')} renvois individuels à échéance 2027-01-01).`,
      colCategory: 'Catégorie',
      colSource: 'Article source',
      colTarget: 'Cible / Extrait légal',
      colProvenance: 'Provenance législative (Git)',
      sourceLabel: 'Source :',
      repealedLabel: 'Cible abrogée :',
      scheduledExp: 'Expiration planifiée',
      pills: {
        ALL: 'Tous', UNICODE: 'Typos İ', SUBDIV: 'Alinéas abrogés', DANGLING: 'Renvois morts',
        PREFIX: 'Préfixes LPF', TYPO: 'Tiret manquant', ABROGE: 'Cible ABROGE', CLIFF: 'Top 50 falaises 2027',
      },
    },
    cliffs: {
      title: `${ov.tax_domains} Simulateurs Fiscaux 2026 & Preuves Lean 4`,
      metaDesc: `${ov.tax_domains} simulateurs fiscaux français 2026 (CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, Malus CO₂, Taxe salaires) vérifiés par ${ov.lean_proofs_total} théorèmes Lean 4.`,
      h1: `${ov.tax_domains} Simulateurs Fiscaux 2026 vérifiés en Lean 4`,
      lead: `${ov.tax_domains} grands régimes fiscaux français (CGI, CIBS, LPF — couvrant ~${ov.fiscal_revenue_coverage_pct} % des recettes fiscales) formalisés en arithmétique entière exacte (${ov.lean_proofs_total} théorèmes Lean 4 sans sorry, 100 % des ${N(ov.total_articles, 'fr')} articles vérifiés) et validés sur ${N(ov.fuzz_total_cases, 'fr')} cas de fuzzing différentiel (0 écart).`,
      kpiDomains: 'Simulateurs CGI / CIBS / LPF',
      kpiTheorems: 'Théorèmes Lean 4 (0 sorry)',
      kpiFuzz: 'Tests différentiels (100 % accord)',
      kpiRevenue: 'Recettes fiscales couvertes',
      disclaimer: 'Outil pédagogique et de vérification formelle fondé sur le CGI/CIBS/LPF 2026 : les résultats sont indicatifs et ne constituent pas un conseil fiscal personnalisé.',
      viewProof: 'Voir la preuve Lean 4 (.lean) ↗',
      fuzzTitle: `Vérification par fuzzing différentiel (${N(ov.fuzz_total_cases, 'fr')} cas · ${FUZZ_MODELS_COUNT} moteurs Lean 4 vs référence indépendante)`,
      fuzzNote: `Tous les ${ov.tax_domains} domaines disposent de preuves noyau Lean 4 (${ov.lean_tax_theorems} théorèmes fiscaux) ; ${FUZZ_MODELS_COUNT} moteurs complets font en plus l’objet d’un fuzzing différentiel continu Lean 4 vs Python (${N(ov.fuzz_total_cases, 'fr')} cas, 0 écart).`,
      colModel: 'Modèle fiscal',
      colCases: 'Cas testés',
      colMatches: 'Accords exacts',
      colErrors: 'Écarts',
      colMaxErr: 'Erreur max (centimes)',
      localMtr: 'Taux marginal local',
      totalTax: 'Impôt total',
      dragHint: 'Déplacez le curseur pour explorer les seuils et voir le marqueur bouger en direct sur la courbe.',
    },
    bofip: {
      title: `Audit intégral BOFiP (${N(ov.bofip_docs_audited, 'fr')} docs)`,
      metaDesc: `Audit automatisé des ${N(ov.bofip_docs_audited, 'fr')} publications BOFiP (DGFiP) : ${ov.bofip_active_boi_unqualified_pct} % des BOI actifs citent des articles abrogés.`,
      h1: 'Audit intégral de la doctrine fiscale BOFiP en vigueur',
      lead: `En vertu de l’article L. 80 A du LPF, la doctrine BOFiP publiée est juridiquement opposable à l’administration fiscale. Nous avons analysé les ${N(ov.bofip_docs_audited, 'fr')} publications BOFiP en vigueur (${N(ov.bofip_citations_extracted, 'fr')} citations fiscales extraites).`,
      kpiDocs: 'Publications BOFiP scannées',
      kpiCitations: 'Citations fiscales extraites',
      kpiRepealed: 'Articles abrogés cités',
      kpiActiveBoi: `BOI actifs (${ov.bofip_active_boi_unqualified_pct} %) avec renvois abrogés`,
      kpiTypos: 'Typos « İ » dans le BOFiP',
      tabCgi: 'Top 50 CGI abrogés',
      tabOther: 'Top 20 LPF / Annexes / CIBS',
      tabTypos: 'Typos « İ » au BOFiP',
      tabSync: 'Synchronisation seuils 2026',
      searchPlaceholder: 'Filtrer un article ou une loi (ex: 1414, 199 quater B, 44 septies, 2025-127)...',
      colRepealed: 'Article abrogé',
      colRepealedBy: 'Abrogé par (Git)',
      colUnqualBoi: 'BOI actifs (non qual.)',
      colTotalBofip: 'Total BOFiP',
      colExample: 'Exemple officiel',
      colDoc: 'Document BOFiP',
      colValidSince: 'En vigueur depuis',
      colChar: 'Caractère',
      colSnippet: 'Extrait verbatim',
      colDomain: 'Domaine fiscal',
      colCgi2026: 'Valeur légale CGI 2026',
      colSyncStatus: 'Statut BOFiP',
      statusSynced: 'SYNCHRONISÉ 2026',
      statusNotFound: 'NON TROUVÉ DANS CE PRÉFIXE',
    },
    plf: {
      title: 'PLF 2027 Linter & Sénat',
      metaDesc: `Linter pré-législatif PLF en temps réel sur ${N(ov.total_articles, 'fr')} articles et audit en direct de ${N(ov.plf_amendments_scanned, 'fr')} amendements du Sénat (PLF 2027).`,
      h1: 'Linter pré-législatif PLF & Audit en direct du Sénat (PLF 2027)',
      lead: `Simulez en direct dans votre navigateur l’impact d’un amendement sur les ${N(ov.total_articles, 'fr')} articles et ${N(ov.operative_refs, 'fr')} renvois — ou explorez les anomalies détectées dans ${N(ov.plf_amendments_scanned, 'fr')} vrais amendements du Sénat (PLF 2027, texte n° 155).`,
      kpiScanned: 'Amendements Sénat PLF 2027 scannés',
      kpiTax: 'Amendements fiscaux analysés',
      kpiErrors: 'Erreurs pré-vote détectées',
      kpiTotal: 'Diagnostics totaux',
      kpiAdopted: 'Amendements ADOPTÉS avec anomalies',
      linterTitle: 'PLF Bill Linter interactif (100 % côté client, temps réel)',
      linterSub: `Testez l’abrogation d’articles ou collez un texte d’amendement : le linter analyse instantanément le graphe complet (${D('fr')}).`,
      loadingGraph: `Chargement du graphe des ${N(ov.total_articles, 'fr')} articles…`,
      loadError: 'Impossible de charger l’index du graphe (/data/linter_index.json). Vérification indisponible.',
      retry: 'Réessayer',
      readyGraph: `Prêt · ${N(ov.total_articles, 'fr')} articles & ${N(ov.operative_refs, 'fr')} renvois chargés`,
      repealsLabel: 'Articles proposés à l’abrogation (séparés par virgule) :',
      draftLabel: 'Texte d’amendement ou projet d’article PLF à vérifier :',
      presetsLabel: 'Scénarios rapides :',
      noErrors: 'OK — 0 erreur ou avertissement détecté avant vote parlementaire.',
      senatTitle: 'Audit en direct — Vrais amendements du Sénat (PLF 2027)',
      senatSampleNote: `Intégralité des {shown} diagnostics détectés sur ${N(ov.plf_tax_amendments, 'fr')} amendements fiscaux du Sénat (classés par sévérité et impact).`,
      searchPlaceholder: 'Chercher un amendement (ex: I-5, 199 quater F, 244 quater B, EN DASH)...',
      colAmend: 'Amendement',
      colOutcome: 'Sort',
      colCat: 'Catégorie',
      colDiag: 'Diagnostic pré-vote',
    },
    methodology: {
      title: 'Méthodologie, Preuves & Mentions légales',
      metaDesc: `Architecture en 3 couches Lean ${ov.lean_version} (${ov.lean_proofs_total} théorèmes, 0 sorry), accès direct aux fichiers .lean, reproductibilité et mentions légales.`,
      h1: 'Architecture de vérification formelle, Preuves & Reproductibilité',
      layersTitle: 'Les trois couches de vérification',
      layer1Title: `Couche 1 — Corpus structurel et temporel (100 % des ${N(ov.total_articles, 'fr')} articles) :`,
      layer1Body: `Analyse les 7 dépôts Git officiels DILA/Légifrance (CGI, Annexes I–IV, LPF, CIBS), compile chaque article, son état, ses dates d’effet et les ${N(ov.operative_refs, 'fr')} renvois opératoires en types Lean 4 (${ov.lean_corpus_theorems} théorèmes de corpus + ${ov.lean_defect_proofs} preuves de défauts), avec traçabilité Git sur ${N(ov.repeals_indexed_in_git, 'fr')} articles abrogés.`,
      layer2Title: `Couche 2 — Règles fiscales mathématiques (${ov.tax_domains} domaines · ${ov.lean_tax_theorems} théorèmes noyau) :`,
      layer2Body: `Formalise ${ov.tax_domains} grands régimes (IR/DOM/CEHR, CDHR, IS, IFI, Micro/TVA, PFU, PV immo, LMNP/Foncier, DMTO, Assurance-vie, Succession, Dirigeant SASU/EURL, Taxe salaires, Crypto, Malus CO₂/Masse CIBS et Prescription/Pénalités LPF) en arithmétique entière exacte, vérifiée sur ${N(ov.fuzz_total_cases, 'fr')} cas de fuzzing (0 écart).`,
      layer3Title: 'Couche 3 — Linter pré-législatif PLF (CI pour le Parlement) :',
      layer3Body: 'Simule l’application d’amendements de Loi de finances sur le graphe complet pour attraper les renvois cassés en cascade, les typos Unicode et les effets de seuil > 100 % avant le vote.',
      limitsTitle: 'Limites épistémiques (ce que Lean prouve et ne prouve pas)',
      limitsBody: 'Un assistant de preuve excelle sur l’intégrité structurelle, la cohérence des dates d’effet et les formules quantitatives (tranches, plafonds, décotes, abattements). Les notions qualitatives (« acte anormal de gestion », « abus de droit » LPF L. 64, domiciliation factuelle) relèvent de la jurisprudence du Conseil d’État. Certains simulateurs pédagogiques (ex. arbitrage SASU/EURL) recourent à des taux de cotisations sociales simplifiés clairement indiqués sur la fiche.',
      proofsTitle: `Modules de preuves Lean ${ov.lean_version} publiés (0 sorry)`,
      proofsLead: 'Chaque fichier .lean compilé par lake build est consultable directement en texte brut pour audit indépendant :',
      reproTitle: 'Pipeline de reproductibilité locale',
      legalTitle: 'Mentions légales, sources & avertissement',
      legalDisclaimer: 'impots.dev est une initiative citoyenne indépendante, non affiliée à la DGFiP, au ministère de l’Économie ni au Parlement. Les simulateurs et audits sont fournis à titre purement informatif et scientifique et ne constituent pas un conseil juridique ou fiscal.',
      legalData: 'Sources Open Data : textes codifiés DILA / Légifrance (licence ouverte Etalab 2.0, miroirs Git Tricoteuses), doctrine administrative DGFiP BOFiP (open data data.economie.gouv.fr), amendements Sénat PLF 2027 (data.senat.fr).',
      legalHosting: 'Hébergement statique : Cloudflare Pages (Cloudflare, Inc.). Aucun cookie publicitaire, aucun traceur tiers, aucune donnée fiscale saisie dans les simulateurs ne quitte votre navigateur.',
    },
  },

  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    tagline: 'French tax law formally verified in Lean 4',
    skipToContent: 'Skip to main content',
    civicMotto: 'Independent French civic-tech for clear, coherent, citizen-verifiable tax law.',
    independentNote: 'Independent open-source civic-tech project · Not affiliated with DGFiP or the French Government.',
    footerLegal: 'Legal notice & disclaimer',
    footerProofs: 'Lean 4 proofs (.lean)',
    footerColNav: 'Navigation',
    footerColSims: 'Popular Simulators',
    footerColData: 'Proofs & Open Data',
    footerPrivacy: '100% static · 0 cookies · 0 trackers',
    indefiniteDate: 'Indefinite',
    nav: {
      overview: 'Overview',
      bugs: 'Bugs & Git',
      cliffs: 'Simulators',
      bofip: 'BOFiP Audit',
      plf: 'PLF Linter',
      methodology: 'Methodology',
    },
    navMeta: {
      primaryAria: 'Primary navigation',
      mobileAria: 'Mobile navigation',
      langAria: 'Choose language',
      menuOpenAria: 'Open menu',
      menuCloseAria: 'Close menu',
      breadcrumbAria: 'Breadcrumb',
      searchBtn: 'Jump to',
      searchAria: 'Quick jump to simulators and pages',
      searchPlaceholder: 'Jump to a simulator (CDHR, DMTO, LMNP, Malus…) or page…',
      searchEmpty: 'No matching pages or simulators.',
      searchPages: 'Site sections',
      searchSims: `2026 Tax Simulators (${ov.tax_domains})`,
      descOverview: 'Overview & verification scorecard',
      descCliffs: 'CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, Malus…',
      descBugs: `${ov.dangling_repealed_total} repealed refs, ${ov.unicode_typos} İ typos & 2027 cliffs`,
      descBofip: `${N(ov.bofip_docs_audited, 'en')} live DGFiP publications audited`,
      descPlf: `Client-side linter & ${N(ov.plf_amendments_scanned, 'en')} Senate amendments`,
      descMethodology: 'Lean 4 architecture, .lean proofs & legal notice',
    },
    themeToggle: 'Toggle theme',
    footerLeft: `Formal verification of French tax law in Lean ${ov.lean_version} (${ov.lean_build_jobs} jobs · ${ov.lean_proofs_total} kernel proofs · ${N(ov.fuzz_total_cases, 'en')} fuzz tests)`,
    footerRight: `Open Data: DILA / Légifrance (Tricoteuses) · DGFiP BOFiP · Sénat PLF 2027 · ${D('en')}`,
    home: {
      title: 'French Tax Law Verified in Lean 4',
      metaDesc: `Formal Lean 4 verification of all 7 French tax codes (${N(ov.total_articles, 'en')} articles, ${ov.lean_proofs_total} proofs), full BOFiP audit, PLF 2027 linter, and ${ov.tax_domains} 2026 simulators.`,
      kicker: `France · Republican Tax Source Code · Lean ${ov.lean_version}`,
      h1: 'French tax law, compiled and formally proven in Lean 4.',
      lead: `We formalized all 7 official French tax codes (${N(ov.total_articles, 'en')} articles, ${N(ov.operative_refs, 'en')} operative cross-references), traced statutory drafting errors via Git history to the exact Finance Act that caused them, audited all ${N(ov.bofip_docs_audited, 'en')} live DGFiP BOFiP publications, and linted ${N(ov.plf_amendments_scanned, 'en')} real French Senate PLF 2027 amendments before enactment.`,
      ctaBugs: 'Explore Statutory Bugs →',
      ctaCliffs: `${ov.tax_domains} Interactive Tax Simulators`,
      ctaPlf: 'Try Live PLF Linter',
      discoveriesTitle: 'Headline Discoveries in Live 2026 French Tax Law',
      discoveriesSub: `Every anomaly below is mechanically verified against official DILA, DGFiP, and French Senate open data (${D('en')}).`,
      cards: {
        cdhrTag: 'Lean 4 Theorem · CGI Art. 224',
        cdhrTitle: '101.1% Combined Marginal Rate in CDHR Phase-In',
        cdhrBody: 'Across 298k–330k € (single) and 615k–660k € (couple), the 82.5% CDHR smoothing band + 18.6% LFSS 2026 social levies exceeds 100% (−1.1¢ net per extra euro of PFU income.',
        unicodeTag: `${ov.unicode_typos} Live Typos · 3 Enacted in 2026`,
        unicodeTitle: 'Turkish Dotted « İ » Inside Live CGI Statutes',
        unicodeBody: 'CGI 1758 bis → 1609 İ, 1639 A quater → 1383 İ, 1681 septies → 990 İ (plus 2 more inside live BOFiP) break exact statutory search and lookup.',
        subdivTag: 'Dead Sections · Penalty Bug',
        subdivTitle: 'Live Articles Citing Explicitly (Abrogé) Sections',
        subdivBody: 'Live penalty article 1753 imposes sanctions from repealed Section II of 1736; 44 quindecies (amended Feb 2026) still cites repealed Section II of 1465 A.',
        plfTag: `Senate PLF 2027 · ${N(ov.plf_amendments_scanned, 'en')}`,
        plfTitle: `${ov.plf_adopted_with_findings} Already-Adopted Senate Amendments Have Bugs`,
        plfBody: 'Adopted I-5 repeals CGI:199 quater F leaving 9 live callers unpatched (incl. 193 & 197); adopted I-344 rect. ter & I-966 embed non-ASCII U+2013 dashes.',
        bofipTag: `${N(ov.bofip_docs_audited, 'en')} BOFiP Docs · LPF L. 80 A`,
        bofipTitle: `${ov.bofip_active_boi_unqualified_pct}% of Active BOI Doctrine Cites Repealed Law`,
        bofipBody: `${N(ov.bofip_active_boi_unqualified_docs, 'en')} active BOI doctrine pages (legally opposable against the tax authority) carry unqualified live citations to ${N(ov.bofip_repealed_articles, 'en')} repealed tax articles.`,
        cliffsTag: `${ov.tax_domains} Taxes · ${ov.lean_proofs_total} Proofs`,
        cliffsTitle: '+4,250 € IS, +1,250 € IFI, 67.2% PV & 43.5% IR',
        cliffsBody: 'Proven 10M € SME turnover cliff, 1.3M € IFI cliff + 1.95% > 1.50% inversion, 50,001 € property surtax cliff, and 29,579 € IR décote/30% collision.',
      },
      codesTitle: `Verification Coverage — All 7 Tax Codes (100% Articles · ${ov.crossrefs_classified_pct}% Refs)`,
      hubsTitle: 'Most-Cited Hub Articles (& 2027-01-01 Risk)',
      colCode: 'Code',
      colArticles: 'Articles',
      colShare: 'Share',
      colArticle: 'Article',
      colCallers: 'Callers',
      colStatus: 'Status',
      colExpires: 'Expires',
    },
    bugs: {
      title: 'Statutory Bugs & Git Blame',
      metaDesc: `Explore ${ov.dangling_repealed_total} dangling repealed citations, ${ov.unicode_typos} Unicode İ typos, and ${N(ov.cliffs_2027, 'en')} 2027 cliffs across French tax codes with Git provenance.`,
      h1: 'Statutory Defect Explorer & Legislative Git Blame',
      lead: `Every defect is extracted from official DILA / Légifrance Git mirrors (${D('en')}) and matched against ${N(ov.repeals_indexed_in_git, 'en')} historically deleted articles to prove both the enacting Finance Act and the exact repealing statute.`,
      kpiUnicode: 'Turkish « İ » (U+0130) typos',
      kpiSubdiv: 'Dead (Abrogé) sections cited',
      kpiOperative: 'Operative dangling repealed refs',
      kpiFootnotes: 'Stale editorial footnotes',
      kpiPrefixes: 'Wrong LPF L./R* prefixes',
      kpiCliffs: '2027-01-01 temporal cliffs',
      searchPlaceholder: 'Search articles (e.g. 224, 1758, 1668, 1753, 1465 A) or French laws (2026-103, 2025-127)...',
      vigueurOnly: 'VIGUEUR callers only',
      hideFootnotes: 'Hide editorial footnotes',
      shown: 'matches',
      showingRange: 'Showing {shown} of {total}',
      loadMore: 'Load 100 more',
      showAll: 'Show all ({total})',
      cliffSampleNote: `Top 50 most-cited target articles scheduled to expire in 2027 (out of ${N(ov.cliffs_2027, 'en')} individual 2027-01-01 references).`,
      colCategory: 'Category',
      colSource: 'Source Article',
      colTarget: 'Target / Statutory Snippet',
      colProvenance: 'Git Legislative Provenance',
      sourceLabel: 'Source:',
      repealedLabel: 'Target repealed:',
      scheduledExp: 'Scheduled expiration',
      pills: {
        ALL: 'All', UNICODE: 'Unicode İ', SUBDIV: 'Dead Sections', DANGLING: 'Repealed Refs',
        PREFIX: 'LPF Prefixes', TYPO: 'Missing Hyphen', ABROGE: 'Target ABROGE', CLIFF: 'Top 50 Cliffs 2027',
      },
    },
    cliffs: {
      title: `${ov.tax_domains} French Tax Simulators 2026 & Lean 4 Proofs`,
      metaDesc: `${ov.tax_domains} interactive 2026 French tax simulators (CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, CO₂ Malus, Payroll Tax) backed by ${ov.lean_proofs_total} Lean 4 theorems.`,
      h1: `${ov.tax_domains} Interactive 2026 French Tax Simulators (Lean 4 Verified)`,
      lead: `${ov.tax_domains} major French tax regimes across CGI, CIBS & LPF (~${ov.fiscal_revenue_coverage_pct}% of French tax revenue) formalized in exact integer arithmetic (${ov.lean_proofs_total} Lean 4 kernel theorems, 0 sorry, 100% of all ${N(ov.total_articles, 'en')} articles verified) and cross-checked across ${N(ov.fuzz_total_cases, 'en')} differential fuzz cases (0 discrepancies).`,
      kpiDomains: 'CGI / CIBS / LPF Simulators',
      kpiTheorems: 'Lean 4 Theorems (0 sorry)',
      kpiFuzz: 'Differential Tests (100% match)',
      kpiRevenue: 'French Tax Revenue Covered',
      disclaimer: 'Educational formal-verification tool based on 2026 CGI/CIBS/LPF statutes: figures are indicative and do not constitute personalized tax or legal advice.',
      viewProof: 'Inspect Lean 4 proof (.lean) ↗',
      fuzzTitle: `Differential Fuzzing Scorecard (${N(ov.fuzz_total_cases, 'en')} Cases · ${FUZZ_MODELS_COUNT} Lean 4 Engines vs Independent Python)`,
      fuzzNote: `All ${ov.tax_domains} tax domains carry Lean 4 kernel theorems (${ov.lean_tax_theorems} tax theorems); ${FUZZ_MODELS_COUNT} full calculation engines are additionally cross-checked via differential fuzzing against Python (${N(ov.fuzz_total_cases, 'en')} cases, 0 discrepancies).`,
      colModel: 'Tax Model',
      colCases: 'Cases Tested',
      colMatches: 'Exact Matches',
      colErrors: 'Discrepancies',
      colMaxErr: 'Max Error (centimes)',
      localMtr: 'Local MTR',
      totalTax: 'Total Tax',
      dragHint: 'Drag the slider to scrub across thresholds and watch the live marker track the curve.',
    },
    bofip: {
      title: `Full ${N(ov.bofip_docs_audited, 'en')}-Doc BOFiP Audit`,
      metaDesc: `Automated audit of all ${N(ov.bofip_docs_audited, 'en')} live DGFiP BOFiP administrative doctrine documents: ${ov.bofip_active_boi_unqualified_pct}% of active BOI pages cite repealed tax law.`,
      h1: 'Full DGFiP BOFiP Administrative Doctrine Audit',
      lead: `Under LPF Article L. 80 A, taxpayers can legally rely on published BOFiP doctrine against the tax administration. We streamed all ${N(ov.bofip_docs_audited, 'en')} live BOFiP publications and verified ${N(ov.bofip_citations_extracted, 'en')} explicit tax citations.`,
      kpiDocs: 'Live BOFiP documents scanned',
      kpiCitations: 'Explicit tax citations extracted',
      kpiRepealed: 'Unique repealed articles cited',
      kpiActiveBoi: `Active BOI docs (${ov.bofip_active_boi_unqualified_pct}%) w/ repealed refs`,
      kpiTypos: 'Live Turkish « İ » typos in BOFiP',
      tabCgi: 'Top 50 Repealed CGI',
      tabOther: 'Top 20 LPF / Annexes / CIBS',
      tabTypos: 'Turkish İ Typos in BOFiP',
      tabSync: '2026 Threshold Sync',
      searchPlaceholder: 'Filter repealed article or law (e.g. 1414, 199 quater B, 44 septies, 2025-127)...',
      colRepealed: 'Repealed Article',
      colRepealedBy: 'Repealed By (Git)',
      colUnqualBoi: 'Unqualified Active BOI',
      colTotalBofip: 'Total BOFiP',
      colExample: 'Official Example',
      colDoc: 'Live BOFiP Document',
      colValidSince: 'Valid Since',
      colChar: 'Char',
      colSnippet: 'Verbatim Snippet',
      colDomain: 'Tax Domain',
      colCgi2026: 'Exact 2026 CGI Statutory Value',
      colSyncStatus: 'BOFiP Status',
      statusSynced: 'SYNCED 2026',
      statusNotFound: 'NOT FOUND IN PREFIX',
    },
    plf: {
      title: 'Live Sénat PLF 2027 Linter',
      metaDesc: `Client-side pre-enactment French Finance Bill linter over ${N(ov.total_articles, 'en')} articles plus live audit of ${N(ov.plf_amendments_scanned, 'en')} Senate PLF 2027 amendments.`,
      h1: 'Pre-Enactment PLF Bill Linter & Live Sénat PLF 2027 Audit',
      lead: `Test any Finance Bill amendment directly in your browser against all ${N(ov.total_articles, 'en')} articles and ${N(ov.operative_refs, 'en')} cross-references — or inspect real drafting defects caught across ${N(ov.plf_amendments_scanned, 'en')} live French Senate PLF 2027 amendments.`,
      kpiScanned: 'Real Sénat PLF 2027 amendments scanned',
      kpiTax: 'Tax-code amendments analyzed',
      kpiErrors: 'Pre-enactment ERROR diagnostics',
      kpiTotal: 'Total findings (errors + warnings)',
      kpiAdopted: 'Adopted Senate amendments w/ bugs',
      linterTitle: 'Interactive Pre-Enactment PLF Bill Linter (100% Client-Side)',
      linterSub: `Simulate repealing any French tax article or paste draft statutory prose below — runs instantaneously against the ${D('en')} corpus graph.`,
      loadingGraph: `Loading ${N(ov.total_articles, 'en')}-article graph…`,
      loadError: 'Could not load the corpus graph index (/data/linter_index.json). Linting is unavailable.',
      retry: 'Retry',
      readyGraph: `Ready · ${N(ov.total_articles, 'en')} articles & ${N(ov.operative_refs, 'en')} refs loaded`,
      repealsLabel: 'Proposed article repeals (comma-separated):',
      draftLabel: 'Draft French Finance Bill text to lint:',
      presetsLabel: 'Quick presets:',
      noErrors: 'OK — 0 errors or warnings detected before parliamentary vote.',
      senatTitle: 'Live Sénat PLF 2027 Audit (Real Parliamentary Amendments)',
      senatSampleNote: `Full set of all {shown} findings detected across ${N(ov.plf_tax_amendments, 'en')} Senate tax amendments (ranked by severity and impact).`,
      searchPlaceholder: 'Search amendment (e.g. I-5, 199 quater F, 244 quater B, EN DASH)...',
      colAmend: 'Amendment',
      colOutcome: 'Outcome',
      colCat: 'Category',
      colDiag: 'Pre-Enactment Diagnostic',
    },
    methodology: {
      title: 'Methodology, Proofs & Legal Notice',
      metaDesc: `Three-layer Lean ${ov.lean_version} formal verification architecture (${ov.lean_proofs_total} theorems, 0 sorry), raw .lean proof modules, reproducibility, and legal notice.`,
      h1: 'Formal Verification Architecture, Proofs & Reproducibility',
      layersTitle: 'Three Verification Layers',
      layer1Title: `Layer 1 — Full Structural & Temporal Corpus (100% of ${N(ov.total_articles, 'en')} articles):`,
      layer1Body: `Ingests all 7 official DILA/Légifrance Git repositories (CGI, Annexes I–IV, LPF, CIBS), compiles every article, lifecycle state, effective date, and ${N(ov.operative_refs, 'en')} operative cross-references into Lean 4 (${ov.lean_corpus_theorems} corpus theorems + ${ov.lean_defect_proofs} defect proofs), with Git provenance over ${N(ov.repeals_indexed_in_git, 'en')} historically repealed articles.`,
      layer2Title: `Layer 2 — Substantive Mathematical Tax Rules (${ov.tax_domains} Domains · ${ov.lean_tax_theorems} Kernel Theorems):`,
      layer2Body: `Encodes ${ov.tax_domains} major regimes (IR/DOM/CEHR, CDHR, IS, IFI, Micro/TVA, PFU, Real Estate Gains, LMNP/Foncier, DMTO, Life Insurance, Inheritance, SASU/EURL Founder, Payroll Tax, Crypto, CIBS CO₂/Mass Malus, and LPF Prescription/Penalties) in exact integer arithmetic, fuzz-tested across ${N(ov.fuzz_total_cases, 'en')} cases with 0 discrepancies.`,
      layer3Title: 'Layer 3 — Pre-Enactment Bill Linter (CI for Parliament):',
      layer3Body: 'Simulates draft PLF repeals and statutory prose against the live corpus graph to catch cascading broken links, non-ASCII typos, and >100% marginal tax cliffs before parliamentary vote.',
      limitsTitle: 'Epistemic Boundaries (What Lean Proves & Does Not Prove)',
      limitsBody: 'Theorem proving excels at structural/citation integrity, effective-date consistency, and quantitative tax formulas. Qualitative legal standards ("acte anormal de gestion", "abus de droit" LPF L. 64, factual residency) rely on Conseil d’État jurisprudence. Certain educational simulators (such as SASU vs. EURL founder arbitrage) use simplified flat social-charge ratios noted directly on the card.',
      proofsTitle: `Published Lean ${ov.lean_version} Proof Modules (0 sorry)`,
      proofsLead: 'Every .lean module compiled by lake build is published in plain text for direct independent inspection:',
      reproTitle: 'Local Reproducibility Pipeline',
      legalTitle: 'Legal Notice, Data Sources & Disclaimer',
      legalDisclaimer: 'impots.dev is an independent civic-tech project not affiliated with DGFiP, the French Ministry of Economy, or Parliament. Simulators and audits are provided for educational and verification purposes only and do not constitute tax or legal advice.',
      legalData: 'Open Data sources: DILA / Légifrance codified statutes (Etalab 2.0 open license, Tricoteuses Git mirrors), DGFiP BOFiP administrative doctrine (data.economie.gouv.fr), and French Senate PLF 2027 amendments (data.senat.fr).',
      legalHosting: 'Static hosting: Cloudflare Pages (Cloudflare, Inc.). No advertising cookies, no third-party trackers, and all simulator / linter calculations run 100% client-side in your browser.',
    },
  },

  de: {
    htmlLang: 'de',
    ogLocale: 'de_DE',
    tagline: 'Französisches Steuerrecht formal verifiziert in Lean 4',
    skipToContent: 'Zum Hauptinhalt springen',
    civicMotto: 'Unabhängiges Civic-Tech-Projekt für klares, kohärentes und überprüfbares französisches Steuerrecht.',
    independentNote: 'Unabhängiges Open-Source-Bürgerprojekt · Nicht mit der DGFiP oder der französischen Regierung verbunden.',
    footerLegal: 'Impressum & Haftungsausschluss',
    footerProofs: 'Lean-4-Beweise (.lean)',
    footerColNav: 'Navigation',
    footerColSims: 'Beliebte Simulatoren',
    footerColData: 'Beweise & Open Data',
    footerPrivacy: '100 % statisch · 0 Cookies · 0 Tracker',
    indefiniteDate: 'Unbefristet',
    nav: {
      overview: 'Übersicht',
      bugs: 'Gesetzesfehler',
      cliffs: 'Simulatoren',
      bofip: 'BOFiP-Audit',
      plf: 'PLF-Linter',
      methodology: 'Methodik',
    },
    navMeta: {
      primaryAria: 'Hauptnavigation',
      mobileAria: 'Mobile Navigation',
      langAria: 'Sprache wählen',
      menuOpenAria: 'Menü öffnen',
      menuCloseAria: 'Menü schließen',
      breadcrumbAria: 'Brotkrumen-Navigation',
      searchBtn: 'Suche',
      searchAria: 'Schnellzugriff auf Simulatoren und Seiten',
      searchPlaceholder: 'Simulator (CDHR, DMTO, LMNP, Malus…) oder Seite öffnen…',
      searchEmpty: 'Keine passenden Einträge gefunden.',
      searchPages: 'Bereiche',
      searchSims: `Steuersimulatoren 2026 (${ov.tax_domains})`,
      descOverview: 'Überblick & Kennzahlen',
      descCliffs: 'CDHR, ESt, IFI, DMTO, LMNP, SASU/EURL, Malus…',
      descBugs: `${ov.dangling_repealed_total} tote Verweise, ${ov.unicode_typos} İ-Fehler & Klippen 2027`,
      descBofip: `${N(ov.bofip_docs_audited, 'de')} aktive BOFiP-Dokumente geprüft`,
      descPlf: `Live-Linter & ${N(ov.plf_amendments_scanned, 'de')} Senatsanträge`,
      descMethodology: 'Lean-4-Architektur, .lean-Beweise & Hinweise',
    },
    themeToggle: 'Design wechseln',
    footerLeft: `Formale Verifikation des französischen Steuerrechts in Lean ${ov.lean_version} (${ov.lean_build_jobs} Module · ${ov.lean_proofs_total} Beweise · ${N(ov.fuzz_total_cases, 'de')} Fuzz-Tests)`,
    footerRight: `Open Data: DILA / Légifrance (Tricoteuses) · DGFiP BOFiP · Senat PLF 2027 · ${D('de')}`,
    home: {
      title: 'Französisches Steuerrecht verifiziert in Lean 4',
      metaDesc: `Formale Lean-4-Prüfung aller 7 französischen Steuergesetzbücher (${N(ov.total_articles, 'de')} Artikel, ${ov.lean_proofs_total} Beweise), BOFiP-Audit, PLF-2027-Linter und ${ov.tax_domains} Simulatoren.`,
      kicker: `Frankreich · Steuer-Quellcode der Republik · Lean ${ov.lean_version}`,
      h1: 'Französisches Steuerrecht, kompiliert und in Lean 4 bewiesen.',
      lead: `Wir haben alle 7 offiziellen französischen Steuergesetzbücher (${N(ov.total_articles, 'de')} Artikel, ${N(ov.operative_refs, 'de')} Querverweise) in Lean 4 formalisiert, Redaktionsfehler per Git-Historie bis zum exakten Haushaltsgesetz zurückverfolgt, alle ${N(ov.bofip_docs_audited, 'de')} aktiven BOFiP-Dokumente geprüft und ${N(ov.plf_amendments_scanned, 'de')} echte Senats-Änderungsanträge (PLF 2027) vor der Abstimmung gelintet.`,
      ctaBugs: 'Gesetzesfehler erkunden →',
      ctaCliffs: `${ov.tax_domains} Interaktive Steuersimulatoren`,
      ctaPlf: 'PLF-Linter testen',
      discoveriesTitle: 'Zentrale Funde im geltenden französischen Steuerrecht 2026',
      discoveriesSub: `Jede Anomalie wurde maschinell anhand offizieller DILA-, DGFiP- und Senatsdaten verifiziert (${D('de')}).`,
      cards: {
        cdhrTag: 'Lean-4-Theorem · CGI Art. 224',
        cdhrTitle: '101,1 % kombinierter Grenzsteuersatz in der CDHR-Übergangszone',
        cdhrBody: 'Zwischen 298–330 T€ (Ledige) bzw. 615–660 T€ (Paare) lassen 82,5 % CDHR-Einschleifung + 17,2 % Sozialabgaben nur 0,3 % netto je zusätzlichem Euro.',
        unicodeTag: `${ov.unicode_typos} aktive Tippfehler · 3 aus LF 2026`,
        unicodeTitle: 'Türkisches „İ“ (U+0130) im offiziellen Steuergesetzbuch',
        unicodeBody: 'CGI 1758 bis → 1609 İ, 1639 A quater → 1383 İ, 1681 septies → 990 İ (plus 2 weitere im aktiven BOFiP) brechen exakte Suchen und Verlinkungen.',
        subdivTag: 'Aufgehobene Absätze · Strafen',
        subdivTitle: 'Geltende Artikel verweisen auf (Abrogé)-Absätze',
        subdivBody: 'Der aktive Strafartikel 1753 verweist auf Sanktionen im aufgehobenen Absatz II von 1736; 44 quindecies (LF 2026) zitiert den aufgehobenen Absatz II von 1465 A.',
        plfTag: `Senat PLF 2027 · ${N(ov.plf_amendments_scanned, 'de')}`,
        plfTitle: `${ov.plf_adopted_with_findings} bereits angenommene Senatsanträge enthalten Fehler`,
        plfBody: 'Der angenommene Antrag I-5 streicht CGI:199 quater F und hinterlässt 9 verwaiste Verweise (inkl. 193 & 197); I-344 rect. ter & I-966 enthalten U+2013-Striche.',
        bofipTag: `${N(ov.bofip_docs_audited, 'de')} BOFiP-Docs · LPF L. 80 A`,
        bofipTitle: `${ov.bofip_active_boi_unqualified_pct} % der aktiven BOI-Doktrin zitiert aufgehobenes Recht`,
        bofipBody: `${N(ov.bofip_active_boi_unqualified_docs, 'de')} aktive BOI-Verwaltungsanweisungen (gegenüber dem Finanzamt einklagbar) enthalten unqualifizierte Verweise auf ${N(ov.bofip_repealed_articles, 'de')} aufgehobene Artikel.`,
        cliffsTag: `${ov.tax_domains} Steuern · ${ov.lean_proofs_total} Beweise`,
        cliffsTitle: '+4.250 € KSt, +1.250 € IFI, 67,2 % PV & 43,5 % ESt',
        cliffsBody: 'Bewiesener 10-Mio.-€-KMU-Sprung, 1,3-Mio.-€-IFI-Sprung + 1,95 % > 1,50 %, 50.001-€-Immobilien-Zuschlag und 29.579-€-ESt-Kollision.',
      },
      codesTitle: `Verifizierungsabdeckung — Alle 7 Steuergesetzbücher (100 % Artikel · ${ov.crossrefs_classified_pct} % Verweise)`,
      hubsTitle: 'Meistzitierte Knoten-Artikel (& Risiko 2027)',
      colCode: 'Gesetzbuch',
      colArticles: 'Artikel',
      colShare: 'Anteil',
      colArticle: 'Artikel',
      colCallers: 'Verweise',
      colStatus: 'Status',
      colExpires: 'Läuft ab',
    },
    bugs: {
      title: 'Gesetzesfehler & Git Blame',
      metaDesc: `Entdecken Sie ${ov.dangling_repealed_total} tote Verweise, ${ov.unicode_typos} Unicode-İ-Tippfehler und ${N(ov.cliffs_2027, 'de')} Ablauf-Klippen 2027 im französischen Steuerrecht.`,
      h1: 'Gesetzesfehler-Explorer & Git-Herkunftsnachweis',
      lead: `Jeder Fehler stammt direkt aus den offiziellen DILA-/Légifrance-Git-Spiegeln (${D('de')}) und wird gegen ${N(ov.repeals_indexed_in_git, 'de')} historisch gelöschte Artikel abgeglichen, um Einführungs- und Aufhebungsgesetz exakt zu belegen.`,
      kpiUnicode: 'Türkische „İ“-Tippfehler',
      kpiSubdiv: 'Tote (Abrogé)-Absätze',
      kpiOperative: 'Tote Verweise im Gesetzestext',
      kpiFootnotes: 'Veraltete Fußnoten',
      kpiPrefixes: 'Falsche LPF-Präfixe (L./R*)',
      kpiCliffs: 'Ablauf-Klippen 01.01.2027',
      searchPlaceholder: 'Artikel suchen (z. B. 224, 1758, 1668, 1753) oder Gesetz (2026-103, 2025-127)...',
      vigueurOnly: 'Nur aktive VIGUEUR-Artikel',
      hideFootnotes: 'Redaktionsfußnoten ausblenden',
      shown: 'Treffer',
      showingRange: '{shown} von {total} angezeigt',
      loadMore: '100 weitere laden',
      showAll: 'Alle anzeigen ({total})',
      cliffSampleNote: `Top 50 der meistzitierten Zielartikel mit Ablauf 2027 (von insgesamt ${N(ov.cliffs_2027, 'de')} Einzelverweisen mit Ablauf 01.01.2027).`,
      colCategory: 'Kategorie',
      colSource: 'Quellartikel',
      colTarget: 'Ziel / Gesetzestext',
      colProvenance: 'Git-Gesetzgebungshistorie',
      sourceLabel: 'Quelle:',
      repealedLabel: 'Ziel aufgehoben:',
      scheduledExp: 'Geplanter Ablauf',
      pills: {
        ALL: 'Alle', UNICODE: 'İ-Tippfehler', SUBDIV: 'Tote Absätze', DANGLING: 'Tote Verweise',
        PREFIX: 'LPF-Präfixe', TYPO: 'Fehlender Bindestrich', ABROGE: 'Ziel ABROGE', CLIFF: 'Top 50 Klippen 2027',
      },
    },
    cliffs: {
      title: `${ov.tax_domains} Französische Steuersimulatoren 2026 & Lean-4-Beweise`,
      metaDesc: `${ov.tax_domains} interaktive französische Steuersimulatoren 2026 (CDHR, ESt, IFI, DMTO, LMNP, SASU/EURL, CO₂-Malus) mit ${ov.lean_proofs_total} Lean-4-Beweisen.`,
      h1: `${ov.tax_domains} Interaktive Steuersimulatoren 2026 (Lean 4 verifiziert)`,
      lead: `${ov.tax_domains} zentrale französische Steuerregime (CGI, CIBS, LPF — ~${ov.fiscal_revenue_coverage_pct} % des Steueraufkommens) in exakter Ganzzahlarithmetik formalisiert (${ov.lean_proofs_total} Lean-4-Theoreme, 0 sorry, 100 % aller ${N(ov.total_articles, 'de')} Artikel geprüft) und über ${N(ov.fuzz_total_cases, 'de')} Fuzz-Fälle verifiziert (0 Abweichungen).`,
      kpiDomains: 'CGI- / CIBS- / LPF-Simulatoren',
      kpiTheorems: 'Lean-4-Theoreme (0 sorry)',
      kpiFuzz: 'Fuzz-Tests (100 % exakt)',
      kpiRevenue: 'Abgedecktes Steueraufkommen',
      disclaimer: 'Lehr- und Verifikationswerkzeug auf Basis von CGI/CIBS/LPF 2026: Alle Werte sind indikativ und ersetzen keine individuelle Steuerberatung.',
      viewProof: 'Lean-4-Beweis ansehen (.lean) ↗',
      fuzzTitle: `Differentielles Fuzzing (${N(ov.fuzz_total_cases, 'de')} Fälle · ${FUZZ_MODELS_COUNT} Lean-4-Module vs. Python-Referenz)`,
      fuzzNote: `Alle ${ov.tax_domains} Steuerbereiche sind im Lean-4-Kernel bewiesen (${ov.lean_tax_theorems} Steuertheoreme); ${FUZZ_MODELS_COUNT} Rechenkerne werden zusätzlich per differentiellem Fuzzing gegen Python geprüft (${N(ov.fuzz_total_cases, 'de')} Fälle, 0 Abweichungen).`,
      colModel: 'Steuermodell',
      colCases: 'Testfälle',
      colMatches: 'Exakte Treffer',
      colErrors: 'Abweichungen',
      colMaxErr: 'Max. Fehler (Centimes)',
      localMtr: 'Lokaler Grenzsteuersatz',
      totalTax: 'Gesamtsteuer',
      dragHint: 'Schieberegler bewegen, um Schwellenwerte und die Live-Markierung auf der Kurve zu erkunden.',
    },
    bofip: {
      title: `BOFiP-Vollprüfung (${N(ov.bofip_docs_audited, 'de')} Dokumente)`,
      metaDesc: `Automatisierte Prüfung aller ${N(ov.bofip_docs_audited, 'de')} aktiven DGFiP-BOFiP-Verwaltungsanweisungen: ${ov.bofip_active_boi_unqualified_pct} % zitieren aufgehobene Gesetze.`,
      h1: 'Vollständiges Audit der DGFiP-Verwaltungsdoktrin (BOFiP)',
      lead: `Nach Artikel L. 80 A LPF können Steuerpflichtige sich rechtsverbindlich auf aktive BOFiP-Anweisungen berufen. Wir haben alle ${N(ov.bofip_docs_audited, 'de')} aktiven BOFiP-Dokumente (${N(ov.bofip_citations_extracted, 'de')} Steuerzitate) analysiert.`,
      kpiDocs: 'Geprüfte BOFiP-Dokumente',
      kpiCitations: 'Extrahierte Steuerzitate',
      kpiRepealed: 'Zitierte aufgehobene Artikel',
      kpiActiveBoi: `Aktive BOI (${ov.bofip_active_boi_unqualified_pct} %) mit toten Zitaten`,
      kpiTypos: 'Türkische „İ“-Tippfehler im BOFiP',
      tabCgi: 'Top 50 aufgehobene CGI',
      tabOther: 'Top 20 LPF / Anhänge / CIBS',
      tabTypos: '„İ“-Tippfehler im BOFiP',
      tabSync: 'Schwellenwert-Abgleich 2026',
      searchPlaceholder: 'Artikel oder Gesetz filtern (z. B. 1414, 199 quater B, 44 septies, 2025-127)...',
      colRepealed: 'Aufgehobener Artikel',
      colRepealedBy: 'Aufgehoben durch (Git)',
      colUnqualBoi: 'Aktive BOI (unqual.)',
      colTotalBofip: 'BOFiP gesamt',
      colExample: 'Offizielles Beispiel',
      colDoc: 'Aktives BOFiP-Dokument',
      colValidSince: 'Gültig seit',
      colChar: 'Zeichen',
      colSnippet: 'Originalzitat',
      colDomain: 'Steuerbereich',
      colCgi2026: 'Gesetzlicher CGI-Wert 2026',
      colSyncStatus: 'BOFiP-Status',
      statusSynced: 'SYNCHRON 2026',
      statusNotFound: 'IM PRÄFIX NICHT GEFUNDEN',
    },
    plf: {
      title: 'PLF-2027-Linter & Senat',
      metaDesc: `Interaktiver Gesetzes-Linter über ${N(ov.total_articles, 'de')} Steuerartikel und Live-Audit von ${N(ov.plf_amendments_scanned, 'de')} französischen Senatsanträgen (PLF 2027).`,
      h1: 'Vorab-Gesetzeslinter (PLF) & Live-Audit des Senats (PLF 2027)',
      lead: `Testen Sie Haushaltsgesetz-Änderungen direkt im Browser gegen alle ${N(ov.total_articles, 'de')} Artikel und ${N(ov.operative_refs, 'de')} Querverweise – oder prüfen Sie echte Fehler aus ${N(ov.plf_amendments_scanned, 'de')} Senatsanträgen zum PLF 2027.`,
      kpiScanned: 'Geprüfte Senatsanträge PLF 2027',
      kpiTax: 'Analysierte Steueranträge',
      kpiErrors: 'Erkannte ERROR-Befunde',
      kpiTotal: 'Gesamtbefunde',
      kpiAdopted: 'Angenommene Anträge mit Fehlern',
      linterTitle: 'Interaktiver PLF-Linter (100 % lokal im Browser)',
      linterSub: `Simulieren Sie Artikel-Streichungen oder fügen Sie Gesetzesentwürfe ein – sofortige Prüfung gegen das Korpus (${D('de')}).`,
      loadingGraph: `Lade ${N(ov.total_articles, 'de')}-Artikel-Graph…`,
      loadError: 'Der Korpus-Index (/data/linter_index.json) konnte nicht geladen werden. Linting nicht verfügbar.',
      retry: 'Erneut versuchen',
      readyGraph: `Bereit · ${N(ov.total_articles, 'de')} Artikel & ${N(ov.operative_refs, 'de')} Verweise geladen`,
      repealsLabel: 'Zur Aufhebung vorgeschlagene Artikel (kommagetrennt):',
      draftLabel: 'Entwurfstext eines PLF-Änderungsantrags:',
      presetsLabel: 'Schnellbeispiele:',
      noErrors: 'OK — 0 Fehler oder Warnungen vor der Abstimmung erkannt.',
      senatTitle: 'Live-Audit — Echte Senats-Änderungsanträge (PLF 2027)',
      senatSampleNote: `Vollständige Liste aller {shown} Befunde aus ${N(ov.plf_tax_amendments, 'de')} Senats-Steueranträgen (nach Schweregrad sortiert).`,
      searchPlaceholder: 'Antrag suchen (z. B. I-5, 199 quater F, 244 quater B, EN DASH)...',
      colAmend: 'Antrag',
      colOutcome: 'Ergebnis',
      colCat: 'Kategorie',
      colDiag: 'Vorab-Diagnose',
    },
    methodology: {
      title: 'Methodik, Beweise & Hinweise',
      metaDesc: `Dreistufige Lean-${ov.lean_version}-Verifikationsarchitektur (${ov.lean_proofs_total} Theoreme, 0 sorry), direkte .lean-Beweisdateien, Reproduzierbarkeit und rechtliche Hinweise.`,
      h1: 'Architektur der formalen Verifikation, Beweise & Reproduzierbarkeit',
      layersTitle: 'Drei Verifikationsebenen',
      layer1Title: `Ebene 1 — Vollständiges Struktur- und Zeitkorpus (100 % von ${N(ov.total_articles, 'de')} Artikeln):`,
      layer1Body: `Liest alle 7 offiziellen DILA-/Légifrance-Git-Repos (CGI, Anhänge I–IV, LPF, CIBS), kompiliert Artikel, Status, Gültigkeitsdaten und ${N(ov.operative_refs, 'de')} Querverweise nach Lean 4 (${ov.lean_corpus_theorems} Korpus- + ${ov.lean_defect_proofs} Fehler-Theoreme) inkl. Git-Historie über ${N(ov.repeals_indexed_in_git, 'de')} gelöschte Artikel.`,
      layer2Title: `Ebene 2 — Mathematische Steuerregeln (${ov.tax_domains} Bereiche · ${ov.lean_tax_theorems} Kernel-Theoreme):`,
      layer2Body: `Formalisiert ${ov.tax_domains} Steuerregime (ESt/DOM/CEHR, CDHR, KSt, IFI, Micro/USt, PFU, Immobiliengewinne, LMNP, DMTO, Lebensversicherung, Erbschaft, SASU/EURL, Lohnsummensteuer, Krypto, CIBS-Malus, LPF-Verjährung) in exakter Ganzzahlarithmetik (${N(ov.fuzz_total_cases, 'de')} Fuzz-Fälle, 0 Abweichungen).`,
      layer3Title: 'Ebene 3 — Vorab-Gesetzeslinter (CI für das Parlament):',
      layer3Body: 'Simuliert PLF-Entwürfe gegen den Live-Graphen, um kaskadierende tote Links, Unicode-Tippfehler und Grenzsteuersprünge > 100 % vor der Abstimmung abzufangen.',
      limitsTitle: 'Epistemische Grenzen (was Lean beweist und was nicht)',
      limitsBody: 'Formale Beweisassistenten brillieren bei Verweisintegrität, Zeitkonsistenz und quantitativen Formeln. Qualitative Rechtsbegriffe („acte anormal de gestion“, „abus de droit“ LPF L. 64) erfordern Rechtsprechung des Conseil d’État. Vereinfachte Modellannahmen (z. B. pauschale Sozialabgabensätze bei SASU/EURL) sind direkt am jeweiligen Simulator gekennzeichnet.',
      proofsTitle: `Veröffentlichte Lean-${ov.lean_version}-Beweismodule (0 sorry)`,
      proofsLead: 'Alle per lake build kompilierten .lean-Dateien sind direkt als Klartext zur unabhängigen Prüfung abrufbar:',
      reproTitle: 'Lokale Reproduzierbarkeits-Pipeline',
      legalTitle: 'Rechtliche Hinweise, Datenquellen & Haftungsausschluss',
      legalDisclaimer: 'impots.dev ist ein unabhängiges Civic-Tech-Projekt ohne Verbindung zur DGFiP, zum Finanzministerium oder zum Parlament. Alle Simulatoren und Audits dienen ausschließlich Informations- und Verifikationszwecken und stellen keine Steuer- oder Rechtsberatung dar.',
      legalData: 'Open-Data-Quellen: DILA / Légifrance (Etalab 2.0, Tricoteuses Git-Spiegel), DGFiP BOFiP (data.economie.gouv.fr), französischer Senat PLF 2027 (data.senat.fr).',
      legalHosting: 'Statisches Hosting: Cloudflare Pages (Cloudflare, Inc.). Keine Werbe-Cookies, keine Drittanbieter-Tracker; alle Berechnungen erfolgen vollständig lokal im Browser.',
    },
  },

  es: {
    htmlLang: 'es',
    ogLocale: 'es_ES',
    tagline: 'Derecho fiscal francés verificado formalmente en Lean 4',
    skipToContent: 'Ir al contenido principal',
    civicMotto: 'Civic-tech independiente por una ley fiscal francesa clara, coherente y verificable por cada ciudadano.',
    independentNote: 'Iniciativa ciudadana independiente y open source · No afiliada a la DGFiP ni al Gobierno francés.',
    footerLegal: 'Aviso legal y exención',
    footerProofs: 'Pruebas Lean 4 (.lean)',
    footerColNav: 'Navegación',
    footerColSims: 'Simuladores populares',
    footerColData: 'Pruebas y Datos Abiertos',
    footerPrivacy: '100 % estático · 0 cookies · 0 rastreadores',
    indefiniteDate: 'Sin caducidad',
    nav: {
      overview: 'Inicio',
      bugs: 'Errores CGI',
      cliffs: 'Simuladores',
      bofip: 'BOFiP',
      plf: 'PLF Linter',
      methodology: 'Metodología',
    },
    navMeta: {
      primaryAria: 'Navegación principal',
      mobileAria: 'Navegación móvil',
      langAria: 'Elegir idioma',
      menuOpenAria: 'Abrir menú',
      menuCloseAria: 'Cerrar menú',
      breadcrumbAria: 'Ruta de navegación',
      searchBtn: 'Buscar',
      searchAria: 'Acceso rápido a simuladores y páginas',
      searchPlaceholder: 'Ir a un simulador (CDHR, DMTO, LMNP, Malus…) o página…',
      searchEmpty: 'Sin resultados para esta búsqueda.',
      searchPages: 'Secciones del sitio',
      searchSims: `Simuladores fiscales 2026 (${ov.tax_domains})`,
      descOverview: 'Resumen y métricas clave',
      descCliffs: 'CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, Malus…',
      descBugs: `${ov.dangling_repealed_total} refs rotas, ${ov.unicode_typos} erratas İ y 2027`,
      descBofip: `${N(ov.bofip_docs_audited, 'es')} documentos BOFiP auditados`,
      descPlf: `Linter en vivo y ${N(ov.plf_amendments_scanned, 'es')} enmiendas del Senado`,
      descMethodology: 'Arquitectura Lean 4, pruebas .lean y aviso legal',
    },
    themeToggle: 'Cambiar tema',
    footerLeft: `Verificación formal del derecho fiscal francés en Lean ${ov.lean_version} (${ov.lean_build_jobs} módulos · ${ov.lean_proofs_total} pruebas · ${N(ov.fuzz_total_cases, 'es')} tests fuzz)`,
    footerRight: `Datos Abiertos: DILA / Légifrance (Tricoteuses) · DGFiP BOFiP · Senado PLF 2027 · ${D('es')}`,
    home: {
      title: 'Derecho fiscal francés verificado en Lean 4',
      metaDesc: `Verificación formal en Lean 4 de los 7 códigos fiscales de Francia (${N(ov.total_articles, 'es')} artículos, ${ov.lean_proofs_total} pruebas), auditoría BOFiP, linter PLF 2027 y ${ov.tax_domains} simuladores.`,
      kicker: `Francia · Código fuente fiscal de la República · Lean ${ov.lean_version}`,
      h1: 'El derecho fiscal francés, compilado y demostrado en Lean 4.',
      lead: `Formalizamos los 7 códigos fiscales oficiales de Francia (${N(ov.total_articles, 'es')} artículos, ${N(ov.operative_refs, 'es')} referencias cruzadas), rastreamos cada error legal mediante historial Git hasta la Ley de Finanzas exacta que lo originó, auditamos las ${N(ov.bofip_docs_audited, 'es')} publicaciones activas del BOFiP y verificamos ${N(ov.plf_amendments_scanned, 'es')} enmiendas reales del Senado (PLF 2027) antes de su aprobación.`,
      ctaBugs: 'Explorar errores legales →',
      ctaCliffs: `${ov.tax_domains} Simuladores Fiscales 2026`,
      ctaPlf: 'Probar el PLF Linter',
      discoveriesTitle: 'Hallazgos clave en la legislación fiscal francesa 2026',
      discoveriesSub: `Cada anomalía está verificada mecánicamente sobre los textos oficiales DILA, DGFiP y Senado (${D('es')}).`,
      cards: {
        cdhrTag: 'Teorema Lean 4 · CGI art. 224',
        cdhrTitle: 'Tipo marginal combinado del 101,1 % en la CDHR',
        cdhrBody: 'Entre 298 k€ y 330 k€ (soltero) o 615 k€ y 660 k€ (pareja), el tramo de ajuste del 82,5 % + 17,2 % de cotizaciones sociales deja solo el 0,3 % neto por euro adicional.',
        unicodeTag: `${ov.unicode_typos} erratas activas · 3 en LF 2026`,
        unicodeTitle: 'Letras « İ » turcas (U+0130) en el CGI oficial',
        unicodeBody: 'CGI 1758 bis → 1609 İ, 1639 A quater → 1383 İ, 1681 septies → 990 İ (y 2 más en el BOFiP activo) rompen la búsqueda exacta y los enlaces automáticos.',
        subdivTag: 'Apartados derogados · Sanciones',
        subdivTitle: 'Artículos vigentes que citan apartados (Abrogé)',
        subdivBody: 'El artículo sancionador 1753 remite a penas del apartado II derogado del 1736; el 44 quindecies (LF 2026) sigue citando el II derogado del 1465 A.',
        plfTag: `Senado PLF 2027 · ${N(ov.plf_amendments_scanned, 'es')}`,
        plfTitle: `${ov.plf_adopted_with_findings} enmiendas ya aprobadas contienen errores`,
        plfBody: 'La enmienda aprobada I-5 deroga CGI:199 quater F dejando 9 referencias rotas; I-344 rect. ter e I-966 incluyen guiones no ASCII U+2013.',
        bofipTag: `${N(ov.bofip_docs_audited, 'es')} docs BOFiP · LPF L. 80 A`,
        bofipTitle: `El ${ov.bofip_active_boi_unqualified_pct} % de la doctrina BOI cita leyes derogadas`,
        bofipBody: `${N(ov.bofip_active_boi_unqualified_docs, 'es')} documentos activos de doctrina BOI (oponibles a Hacienda) contienen citas sin calificar a ${N(ov.bofip_repealed_articles, 'es')} artículos fiscales derogados.`,
        cliffsTag: `${ov.tax_domains} impuestos · ${ov.lean_proofs_total} pruebas`,
        cliffsTitle: '+4 250 € IS, +1 250 € IFI, 67,2 % PV y 43,5 % IR',
        cliffsBody: 'Salto PYME a 10 M€ de facturación, salto IFI a 1,3 M€ + pendiente 1,95 % > 1,50 %, salto sobretasa inmobiliaria a 50 001 € y colisión IR a 29 579 €.',
      },
      codesTitle: `Cobertura de verificación — Los 7 códigos fiscales (100 % artículos · ${ov.crossrefs_classified_pct} % referencias)`,
      hubsTitle: 'Artículos centrales más citados (y riesgo 2027)',
      colCode: 'Código',
      colArticles: 'Artículos',
      colShare: 'Cuota',
      colArticle: 'Artículo',
      colCallers: 'Citas',
      colStatus: 'Estado',
      colExpires: 'Expira',
    },
    bugs: {
      title: 'Errores legales y Git Blame',
      metaDesc: `Explora ${ov.dangling_repealed_total} referencias derogadas, ${ov.unicode_typos} erratas Unicode İ y ${N(ov.cliffs_2027, 'es')} expiraciones 2027 en los códigos fiscales franceses.`,
      h1: 'Explorador de errores legales y trazabilidad Git',
      lead: `Cada defecto proviene de los repositorios oficiales DILA / Légifrance (${D('es')}) y se cruza con ${N(ov.repeals_indexed_in_git, 'es')} artículos derogados en Git para señalar exactamente la ley autora y la ley derogatoria.`,
      kpiUnicode: 'Erratas « İ » (U+0130)',
      kpiSubdiv: 'Apartados (Abrogé) citados',
      kpiOperative: 'Referencias derogadas activas',
      kpiFootnotes: 'Notas editoriales obsoletas',
      kpiPrefixes: 'Prefijos LPF L./R* erróneos',
      kpiCliffs: 'Expiraciones 2027-01-01',
      searchPlaceholder: 'Buscar artículo (ej: 224, 1758, 1668, 1753) o ley (2026-103, 2025-127)...',
      vigueurOnly: 'Solo artículos VIGUEUR',
      hideFootnotes: 'Ocultar notas editoriales',
      shown: 'resultados',
      showingRange: 'Mostrando {shown} de {total}',
      loadMore: 'Cargar 100 más',
      showAll: 'Mostrar todos ({total})',
      cliffSampleNote: `Los 50 artículos destino más citados que expiran en 2027 (de ${N(ov.cliffs_2027, 'es')} referencias individuales con expiración 2027-01-01).`,
      colCategory: 'Categoría',
      colSource: 'Artículo origen',
      colTarget: 'Destino / Extracto legal',
      colProvenance: 'Trazabilidad legislativa (Git)',
      sourceLabel: 'Origen:',
      repealedLabel: 'Destino derogado:',
      scheduledExp: 'Expiración programada',
      pills: {
        ALL: 'Todos', UNICODE: 'Erratas İ', SUBDIV: 'Apartados derog.', DANGLING: 'Refs rotas',
        PREFIX: 'Prefijos LPF', TYPO: 'Guion omitido', ABROGE: 'Destino ABROGE', CLIFF: 'Top 50 expiran 2027',
      },
    },
    cliffs: {
      title: `${ov.tax_domains} Simuladores Fiscales 2026 y Pruebas Lean 4`,
      metaDesc: `${ov.tax_domains} simuladores fiscales franceses 2026 (CDHR, IR, IFI, DMTO, LMNP, SASU/EURL, Malus CO₂) verificados con ${ov.lean_proofs_total} teoremas Lean 4.`,
      h1: `${ov.tax_domains} Simuladores Fiscales 2026 verificados en Lean 4`,
      lead: `${ov.tax_domains} grandes impuestos franceses (CGI, CIBS, LPF — ~${ov.fiscal_revenue_coverage_pct} % de los ingresos fiscales) formalizados en aritmética entera exacta (${ov.lean_proofs_total} teoremas Lean 4 sin sorry, 100 % de los ${N(ov.total_articles, 'es')} artículos verificados) y validados en ${N(ov.fuzz_total_cases, 'es')} casos diferenciales (0 discrepancias).`,
      kpiDomains: 'Simuladores CGI / CIBS / LPF',
      kpiTheorems: 'Teoremas Lean 4 (0 sorry)',
      kpiFuzz: 'Pruebas diferenciales (100 %)',
      kpiRevenue: 'Ingresos fiscales cubiertos',
      disclaimer: 'Herramienta educativa de verificación formal basada en CGI/CIBS/LPF 2026: los resultados son orientativos y no constituyen asesoramiento fiscal personalizado.',
      viewProof: 'Ver prueba Lean 4 (.lean) ↗',
      fuzzTitle: `Verificación por fuzzing diferencial (${N(ov.fuzz_total_cases, 'es')} casos · ${FUZZ_MODELS_COUNT} motores Lean 4 vs referencia exacta)`,
      fuzzNote: `Los ${ov.tax_domains} dominios fiscales cuentan con teoremas del núcleo Lean 4 (${ov.lean_tax_theorems} teoremas fiscales); ${FUZZ_MODELS_COUNT} motores completos se validan además mediante fuzzing diferencial frente a Python (${N(ov.fuzz_total_cases, 'es')} casos, 0 discrepancias).`,
      colModel: 'Modelo fiscal',
      colCases: 'Casos probados',
      colMatches: 'Coincidencias exactas',
      colErrors: 'Discrepancias',
      colMaxErr: 'Error máx. (céntimos)',
      localMtr: 'Tipo marginal local',
      totalTax: 'Impuesto total',
      dragHint: 'Desliza el control para explorar los umbrales y ver el marcador moverse en tiempo real.',
    },
    bofip: {
      title: `Auditoría integral BOFiP (${N(ov.bofip_docs_audited, 'es')} docs)`,
      metaDesc: `Auditoría automatizada de las ${N(ov.bofip_docs_audited, 'es')} publicaciones BOFiP (DGFiP): el ${ov.bofip_active_boi_unqualified_pct} % de los BOI activos citan leyes derogadas.`,
      h1: 'Auditoría integral de la doctrina fiscal BOFiP',
      lead: `Según el artículo L. 80 A del LPF, los contribuyentes pueden invocar legalmente la doctrina BOFiP frente a la administración. Auditamos las ${N(ov.bofip_docs_audited, 'es')} publicaciones activas (${N(ov.bofip_citations_extracted, 'es')} citas fiscales).`,
      kpiDocs: 'Documentos BOFiP analizados',
      kpiCitations: 'Citas fiscales extraídas',
      kpiRepealed: 'Artículos derogados citados',
      kpiActiveBoi: `BOI activos (${ov.bofip_active_boi_unqualified_pct} %) con citas derogadas`,
      kpiTypos: 'Erratas « İ » en BOFiP',
      tabCgi: 'Top 50 CGI derogados',
      tabOther: 'Top 20 LPF / Anexos / CIBS',
      tabTypos: 'Erratas « İ » en BOFiP',
      tabSync: 'Sincronización umbrales 2026',
      searchPlaceholder: 'Filtrar artículo o ley (ej: 1414, 199 quater B, 44 septies, 2025-127)...',
      colRepealed: 'Artículo derogado',
      colRepealedBy: 'Derogado por (Git)',
      colUnqualBoi: 'BOI activos (sin calif.)',
      colTotalBofip: 'Total BOFiP',
      colExample: 'Ejemplo oficial',
      colDoc: 'Documento BOFiP',
      colValidSince: 'Vigente desde',
      colChar: 'Carácter',
      colSnippet: 'Extracto literal',
      colDomain: 'Dominio fiscal',
      colCgi2026: 'Valor legal CGI 2026',
      colSyncStatus: 'Estado BOFiP',
      statusSynced: 'SINCRONIZADO 2026',
      statusNotFound: 'NO HALLADO EN PREFIJO',
    },
    plf: {
      title: 'PLF 2027 Linter y Senado',
      metaDesc: `Linter pre-legislativo en navegador sobre ${N(ov.total_articles, 'es')} artículos fiscales y auditoría de ${N(ov.plf_amendments_scanned, 'es')} enmiendas del Senado (PLF 2027).`,
      h1: 'Linter pre-legislativo PLF y Auditoría en vivo del Senado (PLF 2027)',
      lead: `Prueba cualquier enmienda presupuestaria directamente en tu navegador sobre los ${N(ov.total_articles, 'es')} artículos y ${N(ov.operative_refs, 'es')} referencias, o explora los defectos hallados en ${N(ov.plf_amendments_scanned, 'es')} enmiendas reales del Senado francés.`,
      kpiScanned: 'Enmiendas Senado PLF 2027 analizadas',
      kpiTax: 'Enmiendas fiscales examinadas',
      kpiErrors: 'Errores pre-voto detectados',
      kpiTotal: 'Hallazgos totales',
      kpiAdopted: 'Enmiendas APROBADAS con defectos',
      linterTitle: 'PLF Bill Linter interactivo (100 % en el navegador)',
      linterSub: `Simula la derogación de artículos o pega texto legal borrador: se verifica al instante contra el grafo fiscal (${D('es')}).`,
      loadingGraph: `Cargando grafo de ${N(ov.total_articles, 'es')} artículos…`,
      loadError: 'No se pudo cargar el índice del grafo (/data/linter_index.json). Verificación no disponible.',
      retry: 'Reintentar',
      readyGraph: `Listo · ${N(ov.total_articles, 'es')} artículos y ${N(ov.operative_refs, 'es')} referencias cargados`,
      repealsLabel: 'Artículos propuestos para derogación (separados por coma):',
      draftLabel: 'Texto borrador de enmienda PLF a verificar:',
      presetsLabel: 'Escenarios rápidos:',
      noErrors: 'OK — 0 errores o advertencias detectadas antes de la votación.',
      senatTitle: 'Auditoría en vivo — Enmiendas reales del Senado (PLF 2027)',
      senatSampleNote: `Conjunto completo de los {shown} hallazgos detectados en ${N(ov.plf_tax_amendments, 'es')} enmiendas fiscales del Senado (ordenados por gravedad).`,
      searchPlaceholder: 'Buscar enmienda (ej: I-5, 199 quater F, 244 quater B, EN DASH)...',
      colAmend: 'Enmienda',
      colOutcome: 'Resultado',
      colCat: 'Categoría',
      colDiag: 'Diagnóstico pre-voto',
    },
    methodology: {
      title: 'Metodología, Pruebas y Aviso Legal',
      metaDesc: `Arquitectura en 3 capas Lean ${ov.lean_version} (${ov.lean_proofs_total} teoremas, 0 sorry), módulos .lean consultables, reproducibilidad y aviso legal.`,
      h1: 'Arquitectura de Verificación Formal, Pruebas y Reproducibilidad',
      layersTitle: 'Tres capas de verificación',
      layer1Title: `Capa 1 — Corpus estructural y temporal (100 % de ${N(ov.total_articles, 'es')} artículos):`,
      layer1Body: `Procesa los 7 repositorios Git oficiales de DILA/Légifrance (CGI, Anexos I–IV, LPF, CIBS), compila cada artículo, estado, fechas de vigencia y ${N(ov.operative_refs, 'es')} referencias cruzadas en Lean 4 (${ov.lean_corpus_theorems} teoremas de corpus + ${ov.lean_defect_proofs} pruebas de defectos), con trazabilidad Git sobre ${N(ov.repeals_indexed_in_git, 'es')} artículos derogados.`,
      layer2Title: `Capa 2 — Reglas fiscales matemáticas (${ov.tax_domains} dominios · ${ov.lean_tax_theorems} teoremas):`,
      layer2Body: `Formaliza ${ov.tax_domains} regímenes fiscales (IR/DOM/CEHR, CDHR, IS, IFI, Micro/IVA, PFU, Plusvalías inmobiliarias, LMNP, DMTO, Seguro de vida, Sucesiones, SASU/EURL, Impuesto salarial, Cripto, Malus CIBS y Prescripción LPF) en aritmética entera exacta, validado con ${N(ov.fuzz_total_cases, 'es')} tests fuzz (0 discrepancias).`,
      layer3Title: 'Capa 3 — Linter pre-legislativo PLF (CI para el Parlamento):',
      layer3Body: 'Simula enmiendas presupuestarias sobre el grafo completo para detectar enlaces rotos en cascada, erratas Unicode y saltos marginales > 100 % antes de votar.',
      limitsTitle: 'Límites epistémicos (qué demuestra Lean y qué no)',
      limitsBody: 'La demostración formal destaca en integridad estructural, vigencia temporal y fórmulas cuantitativas. Los conceptos cualitativos («acte anormal de gestion», «abus de droit» LPF L. 64) dependen de la jurisprudencia del Conseil d’État. Los supuestos simplificados en simuladores pedagógicos (como SASU/EURL) se indican explícitamente en la ficha.',
      proofsTitle: `Módulos de pruebas Lean ${ov.lean_version} publicados (0 sorry)`,
      proofsLead: 'Cada archivo .lean compilado por lake build puede inspeccionarse directamente en texto plano:',
      reproTitle: 'Pipeline de reproducibilidad local',
      legalTitle: 'Aviso legal, fuentes de datos y exención de responsabilidad',
      legalDisclaimer: 'impots.dev es una iniciativa ciudadana independiente no afiliada a la DGFiP, al Ministerio de Economía ni al Parlamento francés. Los simuladores y auditorías tienen fines informativos y científicos y no constituyen asesoramiento fiscal o legal.',
      legalData: 'Fuentes Open Data: textos codificados DILA / Légifrance (licencia abierta Etalab 2.0, espejos Git Tricoteuses), doctrina DGFiP BOFiP (data.economie.gouv.fr) y enmiendas Senado PLF 2027 (data.senat.fr).',
      legalHosting: 'Alojamiento estático: Cloudflare Pages (Cloudflare, Inc.). Sin cookies publicitarias ni rastreadores de terceros; todos los cálculos se ejecutan localmente en tu navegador.',
    },
  },
};
