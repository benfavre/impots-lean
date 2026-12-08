<script lang="ts">
  import { fmtEur, type Locale } from '../i18n/translations';
  import {
    calcSalaireBrutNet2026,
    calcIR2026,
    calcNichesFiscales2026,
    calcPFU2026,
    calcPER2026,
    calcIFI2026,
    type SitIR,
  } from '../lib/tax2026';
  import type { FiscalProfile2026 } from '../lib/profileStore';
  import type { PQVaultRecord } from '../lib/pqVault';
  import { computeEstateAndSuccession, computeTaxOptimizations } from '../lib/wealthOptimizer';
  import { computeClaimableAides2026 } from '../lib/aides2026';
  import defects from '../data/defects.json';

  export type RichCalcKind =
    | 'profile'
    | 'succession'
    | 'optimize'
    | 'aides'
    | 'salaire'
    | 'ir'
    | 'niches'
    | 'pfu'
    | 'per'
    | 'ifi'
    | 'pq'
    | 'sunset'
    | 'cat';

  export interface RichCalcRun {
    id: number;
    kind: RichCalcKind;
    cmd: string;
    durationMs: number;
    engine: 'wasm' | 'cli';
    /** Optional numeric overrides when invoked from manual CLI commands */
    overrideNum?: number;
    overrideNum2?: number;
    sitOverride?: SitIR;
  }

  interface Props {
    run: RichCalcRun;
    profile: FiscalProfile2026;
    vault: PQVaultRecord | null;
    lang?: Locale;
    onDismiss?: () => void;
    onRunCmd?: (cmd: string) => void;
  }

  let { run, profile, vault, lang = 'fr', onDismiss, onRunCmd }: Props = $props();

  // Compute exact Lean-4-parity domain figures & SVG chart geometry client-side
  let view = $derived.by(() => {
    const p = profile;
    const isFr = lang === 'fr';
    const isDe = lang === 'de';
    const isEs = lang === 'es';
    const L = (fr: string, en: string, de?: string, es?: string) =>
      isFr ? fr : isDe ? (de ?? en) : isEs ? (es ?? en) : en;

    if (run.kind === 'succession') {
      const est = computeEstateAndSuccession(p);
      const total = Math.max(1, est.patrimoineNetTotal);
      const maxTax = Math.max(1, est.droitsSuccessionTotal, est.droitsAvecDemembrement);
      return {
        kind: 'succession' as const,
        eyebrow: 'CGI 777 · 779 · 990 I · 757 B · 669',
        title: L(
          `Succession & Patrimoine (${est.nbHeritiers} héritier${est.nbHeritiers > 1 ? 's' : ''})`,
          `Inheritance & Estate (${est.nbHeritiers} heir${est.nbHeritiers > 1 ? 's' : ''})`,
        ),
        cards: [
          { lbl: L('Patrimoine net', 'Net estate'), val: fmtEur(est.patrimoineNetTotal, lang, 0), tone: 'base' as const },
          { lbl: L('Droits totaux', 'Total tax'), val: fmtEur(est.droitsSuccessionTotal, lang, 0), tone: est.droitsSuccessionTotal > 0 ? ('alert' as const) : ('good' as const) },
          { lbl: L('Net transmis', 'Net to heirs'), val: fmtEur(est.netTransmisTotal, lang, 0), tone: 'good' as const },
          { lbl: L('Gain Art. 669', 'Art. 669 save'), val: est.economieDemembrement > 0 ? `-${fmtEur(est.economieDemembrement, lang, 0)}` : '0\u202f€', tone: est.economieDemembrement > 0 ? ('good' as const) : ('base' as const) },
        ],
        chartTitle: L('Répartition du patrimoine net transmis', 'Net estate breakdown'),
        segments: [
          { label: L('Immobilier net', 'Net real estate'), val: est.immoNet, pct: (est.immoNet / total) * 100, color: '#000091' },
          { label: L('Assurance-Vie', 'Life insurance'), val: est.avTotale, pct: (est.avTotale / total) * 100, color: '#059669' },
          { label: L('Épargne & Liquid.', 'Savings & cash'), val: est.epargneTotaleHorsAV, pct: (est.epargneTotaleHorsAV / total) * 100, color: '#64748b' },
        ].filter((s) => s.val > 0),
        compareRows: [
          { label: L('Succession sans préparation', 'Unplanned succession'), val: est.droitsSuccessionTotal, pct: (est.droitsSuccessionTotal / maxTax) * 100, color: est.droitsSuccessionTotal > 0 ? '#e1000f' : '#059669' },
          { label: L(`Avec nue-propriété Art. 669 (${est.demembrementNpPct} %)`, `With Art. 669 bare ownership (${est.demembrementNpPct}%)`), val: est.droitsAvecDemembrement, pct: (est.droitsAvecDemembrement / maxTax) * 100, color: '#059669' },
        ],
        note: est.conjointExonere
          ? L('Conjoint marié / PACS : exonération totale (CGI Art. 796-0 bis — 0 € de droits).', 'Married / PACS spouse: full statutory exemption (CGI Art. 796-0 bis — €0 tax).')
          : est.concubinageRisque60
            ? L('Alerte concubinage : 60 % de droits entre partenaires non mariés/pacsés ! Envisagez PACS + testament.', 'Unmarried partner alert: 60% inheritance tax! Consider PACS + will.')
            : L(`Droits civils : ${fmtEur(est.droitsCivilsTotal, lang, 0)} · AV 990 I : ${fmtEur(est.droitsAV990ITotal, lang, 0)} · Taux moyen : ${est.tauxMoyenTransmissionPct.toFixed(1)}\u202f%.`, `Civil tax: ${fmtEur(est.droitsCivilsTotal, lang, 0)} · Life ins. 990 I: ${fmtEur(est.droitsAV990ITotal, lang, 0)} · Eff. rate: ${est.tauxMoyenTransmissionPct.toFixed(1)}%.`),
      };
    }

    if (run.kind === 'aides') {
      const rep = computeClaimableAides2026(p);
      const byCat: Record<string, { label: string; val: number; color: string }> = {
        famille: { label: L('Famille (CAF)', 'Family'), val: 0, color: '#000091' },
        fiscal: { label: L('Crédits DGFiP', 'Tax credits'), val: 0, color: '#059669' },
        logement: { label: L('Logement', 'Housing'), val: 0, color: '#d97706' },
        revenus: { label: L('Activité/Santé', 'Income/Health'), val: 0, color: '#7c3aed' },
        energie: { label: L('Énergie/LEP', 'Energy/LEP'), val: 0, color: '#0284c7' },
      };
      for (const a of rep.aides) {
        if (a.status !== 'eligible' || a.id === 'anah-mpr') continue;
        const bucket = a.category === 'epargne' ? 'energie' : a.category;
        if (byCat[bucket]) byCat[bucket].val += a.annualEstimateEuros;
      }
      const totalChart = Math.max(1, Object.values(byCat).reduce((acc, b) => acc + b.val, 0));
      const segments = Object.values(byCat)
        .filter((b) => b.val > 0)
        .map((b) => ({ ...b, pct: (b.val / totalChart) * 100 }));

      return {
        kind: 'aides' as const,
        eyebrow: 'CAF · DGFIP · ANAH · ÉNERGIE · LEP (BARÈMES 2026)',
        title: L('Aides & droits que vous pouvez réclamer', '2026 Claimable Aides & Benefits'),
        cards: [
          { lbl: L('Éligibles', 'Eligible'), val: `${rep.eligibleCount}`, tone: rep.eligibleCount > 0 ? ('good' as const) : ('base' as const) },
          { lbl: L('Total / an', 'Est. / yr'), val: fmtEur(rep.totalAnnualEligibleEuros, lang, 0), tone: rep.totalAnnualEligibleEuros > 0 ? ('good' as const) : ('base' as const) },
          { lbl: 'MaPrimeRénov’', val: rep.maPrimeRenovProfil, tone: rep.maPrimeRenovProfil === 'Bleu' || rep.maPrimeRenovProfil === 'Jaune' ? ('good' as const) : ('base' as const) },
          { lbl: 'RFR / UC', val: fmtEur(rep.rfrParUc, lang, 0), tone: 'base' as const },
        ],
        chartTitle: L(`Répartition annuelle estimée (RFR ~${fmtEur(rep.rfrEstime, lang, 0)} · ${rep.uc} UC)`, `Estimated annual breakdown (RFR ~${fmtEur(rep.rfrEstime, lang, 0)} · ${rep.uc} UC)`),
        segments,
        items: rep.aides,
        note: L('Barèmes avril 2026 (revalorisation +0,8 % CAF, plafonds LEP & MaPrimeRénov’ 2026). Vérifiez vos droits officiels sur mesdroitssociaux.gouv.fr.', 'April 2026 statutory French scales (CAF +0.8%, LEP & MaPrimeRénov’ 2026). Confirm official entitlement on mesdroitssociaux.gouv.fr.'),
      };
    }

    if (run.kind === 'optimize') {
      const rep = computeTaxOptimizations(p);
      const maxSave = Math.max(1, ...rep.suggestions.map((s) => s.estimatedSavingsEuros));
      return {
        kind: 'optimize' as const,
        eyebrow: L('OPTIMISEUR FISCAL 2026 · NOYAU LEAN 4', '2026 TAX OPTIMIZER · LEAN 4 KERNEL'),
        title: L('Leviers détectés pour réduire vos impôts', 'Detected Tax & Succession Optimizations'),
        cards: [
          { lbl: L('Économies / an', 'Annual IR'), val: fmtEur(rep.totalAnnualSavings, lang, 0), tone: rep.totalAnnualSavings > 0 ? ('good' as const) : ('base' as const) },
          { lbl: L('Transmission', 'Succession'), val: fmtEur(rep.totalTransmissionSavings, lang, 0), tone: rep.totalTransmissionSavings > 0 ? ('good' as const) : ('base' as const) },
          { lbl: L('Total potentiel', 'Total upside'), val: fmtEur(rep.totalCombinedSavings, lang, 0), tone: rep.totalCombinedSavings > 0 ? ('good' as const) : ('base' as const) },
          { lbl: L('Leviers actifs', 'Levers found'), val: String(rep.suggestions.length), tone: 'base' as const },
        ],
        items: rep.suggestions.slice(0, 6).map((s) => ({
          ...s,
          pct: (s.estimatedSavingsEuros / maxSave) * 100,
        })),
        note: rep.suggestions.length
          ? L('Estimations déterministes calculées localement sur votre profil chiffré (0 octet serveur).', 'Deterministic local calculations run on your decrypted profile (0 bytes to server).')
          : L('Votre profil est déjà bien optimisé — ajoutez vos biens, épargnes ou revenus pour détecter de nouveaux leviers.', 'Your profile is already well optimized — add assets, savings, or income to uncover more levers.'),
      };
    }

    if (run.kind === 'profile') {
      const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
      const ir = calcIR2026(Math.round(sal.netAvantIREuros), p.sitIR, p.domIR, p.fraisPro10);
      const niches = calcNichesFiscales2026(
        p.depensesEmploiDomicile, p.nbEnfantsCharge, p.depensesGardeEnfant,
        p.nbEnfantsMoins6Ans, p.autresNichesPlafonnees, p.donColuche, p.donInteretGeneral,
        ir.rni, p.plafondOutreMerSofica,
      );
      const irApres = Math.max(0, ir.totalCents / 100 - niches.totalRetenuEuros);
      const netApresAnnuel = Math.max(0, sal.netAvantIREuros - irApres);
      const cotisSal = Math.max(0, sal.brutEuros - sal.netAvantIREuros);
      const cotisPat = Math.max(0, sal.superbrutEuros - sal.brutEuros);
      const total = Math.max(1, sal.superbrutEuros);
      return {
        kind: 'stacked' as const,
        eyebrow: L('SYNTHÈSE 2026 · NOYAU LEAN 4', '2026 SYNTHESIS · LEAN 4 KERNEL', 'SYNTHESE 2026 · LEAN 4', 'SÍNTESIS 2026 · LEAN 4'),
        title: p.label || L('Profil fiscal 2026', '2026 Fiscal Profile'),
        cards: [
          { lbl: L('Net / mois', 'Net / mo'), val: fmtEur(netApresAnnuel / 12, lang, 0), tone: 'good' as const },
          { lbl: L('IR après niches', 'IR net'), val: fmtEur(irApres, lang, 0), tone: 'base' as const },
          { lbl: L('Superbrut', 'Employer cost'), val: fmtEur(sal.superbrutEuros, lang, 0), tone: sal.above3Smic ? ('alert' as const) : ('base' as const) },
          { lbl: L('Coin fiscal', 'Tax wedge'), val: `${sal.coinFiscalPct.toFixed(1)}\u202f%`, tone: sal.coinFiscalPct >= 52 ? ('warn' as const) : ('base' as const) },
        ],
        chartTitle: L('Décomposition du superbrut employeur (100 %)', 'Employer superbrut breakdown (100%)'),
        segments: [
          { label: L('Net en poche', 'Take-home'), val: netApresAnnuel, pct: (netApresAnnuel / total) * 100, color: '#059669' },
          { label: L('IR net', 'Income tax'), val: irApres, pct: (irApres / total) * 100, color: '#000091' },
          { label: L('Cotis. sal.', 'Employee SS'), val: cotisSal, pct: (cotisSal / total) * 100, color: '#64748b' },
          { label: L('Cotis. pat.', 'Employer SS'), val: cotisPat, pct: (cotisPat / total) * 100, color: '#d97706' },
        ],
        note: sal.above3Smic
          ? L('Falaise RGDU 3×SMIC franchie (> 65 629 €) : réduction employeur = 0 €.', '3×SMIC RGDU cliff crossed (> €65,629): employer reduction = €0.')
          : L(`Réduction RGDU active : ${fmtEur(sal.rgduReductionEuros, lang, 0)} · Niches retenues : ${fmtEur(niches.totalRetenuEuros, lang, 0)}.`, `Active RGDU reduction: ${fmtEur(sal.rgduReductionEuros, lang, 0)} · Tax credits kept: ${fmtEur(niches.totalRetenuEuros, lang, 0)}.`),
      };
    }

    if (run.kind === 'salaire') {
      const brut = run.overrideNum ?? p.salaireBrutAnnuel;
      const r = calcSalaireBrutNet2026(brut, p.estCadre, p.effectif50Plus, p.sitIR);
      // Sample 45 points from 24k to 96k (with exact cliff points 65628 & 65629!)
      const minX = 24000;
      const maxX = Math.max(95000, Math.ceil(brut / 10000) * 10000 + 10000);
      const xs: number[] = [];
      for (let i = 0; i <= 32; i++) xs.push(Math.round(minX + ((maxX - minX) * i) / 32));
      if (65628 >= minX && 65628 <= maxX) xs.push(65628, 65629);
      xs.push(Math.max(minX, Math.min(maxX, brut)));
      const uniq = Array.from(new Set(xs)).sort((a, b) => a - b);
      const pts = uniq.map((x) => {
        const s = calcSalaireBrutNet2026(x, p.estCadre, p.effectif50Plus, p.sitIR);
        return { x, ySuper: s.superbrutEuros, yNet: s.netMensuelApresIR * 12 };
      });
      const maxY = Math.max(...pts.map((pt) => pt.ySuper), 1);
      const W = 380;
      const H = 112;
      const padL = 8;
      const padR = 8;
      const padT = 10;
      const padB = 18;
      const sx = (x: number) => padL + ((x - minX) / (maxX - minX)) * (W - padL - padR);
      const sy = (y: number) => H - padB - (y / maxY) * (H - padT - padB);
      const pathSuper = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.x).toFixed(1)},${sy(pt.ySuper).toFixed(1)}`).join(' ');
      const pathNet = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.x).toFixed(1)},${sy(pt.yNet).toFixed(1)}`).join(' ');
      const clampedBrut = Math.max(minX, Math.min(maxX, brut));
      const dotX = sx(clampedBrut);
      const dotYSuper = sy(r.superbrutEuros);
      const dotYNet = sy(r.netMensuelApresIR * 12);
      const cliffX = sx(65629);
      return {
        kind: 'curve' as const,
        eyebrow: 'CSS L241-13 · RGDU 2026',
        title: L(`Salaire Brut ${fmtEur(brut, lang, 0)}`, `Gross Salary ${fmtEur(brut, lang, 0)}`),
        cards: [
          { lbl: L('Net / mois', 'Net / mo'), val: fmtEur(r.netMensuelApresIR, lang, 0), tone: 'good' as const },
          { lbl: L('Superbrut', 'Employer cost'), val: fmtEur(r.superbrutEuros, lang, 0), tone: r.above3Smic ? ('alert' as const) : ('base' as const) },
          { lbl: 'RGDU 2026', val: fmtEur(r.rgduReductionEuros, lang, 0), tone: r.above3Smic ? ('alert' as const) : ('good' as const) },
          { lbl: L('Coin fiscal', 'Tax wedge'), val: `${r.coinFiscalPct.toFixed(1)}\u202f%`, tone: 'base' as const },
        ],
        chartTitle: L('Superbrut vs Net annuel · Falaise 3×SMIC (65 629 €)', 'Employer Cost vs Net · 3×SMIC Cliff (€65,629)'),
        W, H, pathPrimary: pathSuper, pathSecondary: pathNet,
        primaryLbl: L('Superbrut', 'Superbrut'),
        secondaryLbl: L('Net après IR', 'Net after IR'),
        dotX, dotY: dotYSuper, dotY2: dotYNet,
        cliffX, cliffLbl: '3×SMIC (+1 313 €)',
        xMinLbl: `${Math.round(minX / 1000)}k€`,
        xMaxLbl: `${Math.round(maxX / 1000)}k€`,
        note: r.above3Smic
          ? L('Au-dessus du seuil 3×SMIC : perte brutale de +1 313 € de réduction RGDU.', 'Above 3×SMIC cliff: sharp +€1,313 RGDU employer cost jump.')
          : L(`Coefficient RGDU : ${r.rgduCoeffPct.toFixed(2)}\u202f% (${fmtEur(r.rgduReductionEuros, lang, 0)} économisés).`, `RGDU coefficient: ${r.rgduCoeffPct.toFixed(2)}% (${fmtEur(r.rgduReductionEuros, lang, 0)} saved).`),
      };
    }

    if (run.kind === 'ir') {
      const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
      const rev = run.overrideNum ?? Math.round(sal.netAvantIREuros);
      const sit = run.sitOverride ?? p.sitIR;
      const r = calcIR2026(rev, sit, p.domIR, p.fraisPro10);
      const q = r.rni / Math.max(1, r.parts);
      const brackets = [
        { label: '0 %', rate: 0, lo: 0, hi: 11600 },
        { label: '11 %', rate: 11, lo: 11600, hi: 29579 },
        { label: '30 %', rate: 30, lo: 29579, hi: 84577 },
        { label: '41 %', rate: 41, lo: 84577, hi: 181917 },
        { label: '45 %', rate: 45, lo: 181917, hi: Math.max(250000, q + 20000) },
      ];
      let tmi = 0;
      const bars = brackets.map((b) => {
        const span = Math.max(1, b.hi - b.lo);
        const inside = Math.max(0, Math.min(q, b.hi) - b.lo);
        if (q > b.lo) tmi = b.rate;
        const taxSlice = (inside * b.rate) / 100 * r.parts;
        return {
          label: b.label,
          pct: Math.min(100, (inside / span) * 100),
          val: taxSlice,
          active: inside > 0,
          isTop: q > b.lo && q <= b.hi,
        };
      });
      const effPct = rev > 0 ? ((r.totalCents / 100) / rev) * 100 : 0;
      return {
        kind: 'bars' as const,
        eyebrow: 'CGI ART. 197 · LF 2026',
        title: L(`Impôt sur le Revenu (${r.parts} part${r.parts > 1 ? 's' : ''})`, `Income Tax (${r.parts} part${r.parts > 1 ? 's' : ''})`),
        cards: [
          { lbl: L('Total IR + CEHR', 'Total IR + CEHR'), val: fmtEur(r.totalCents / 100, lang, 0), tone: 'base' as const },
          { lbl: 'TMI', val: `${tmi}\u202f%`, tone: tmi >= 41 ? ('alert' as const) : ('base' as const) },
          { lbl: L('Taux moyen', 'Eff. rate'), val: `${effPct.toFixed(1)}\u202f%`, tone: 'base' as const },
          { lbl: L('Décote', 'Décote'), val: fmtEur(r.decCents / 100, lang, 0), tone: r.decCents > 0 ? ('good' as const) : ('base' as const) },
        ],
        chartTitle: L(`Remplissage des tranches (QF = ${fmtEur(q, lang, 0)} / part)`, `Bracket fill (QF = ${fmtEur(q, lang, 0)} / part)`),
        bars,
        note: L(`RNI après abattement : ${fmtEur(r.rni, lang, 0)} · CEHR : ${fmtEur(r.cehrCents / 100, lang, 0)}.`, `Taxable RNI: ${fmtEur(r.rni, lang, 0)} · CEHR: ${fmtEur(r.cehrCents / 100, lang, 0)}.`),
      };
    }

    if (run.kind === 'niches') {
      const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
      const ir = calcIR2026(Math.round(sal.netAvantIREuros), p.sitIR, p.domIR, p.fraisPro10);
      const r = calcNichesFiscales2026(
        p.depensesEmploiDomicile, p.nbEnfantsCharge, p.depensesGardeEnfant,
        p.nbEnfantsMoins6Ans, p.autresNichesPlafonnees, p.donColuche, p.donInteretGeneral,
        ir.rni, p.plafondOutreMerSofica,
      );
      const fillPct = Math.min(100, (r.retenuPlafonneEuros / Math.max(1, r.plafondGlobalEuros)) * 100);
      return {
        kind: 'gauge' as const,
        eyebrow: 'CGI ART. 200-0 A · PLAFONNEMENT',
        title: L('Niches Fiscales & Dons 2026', '2026 Tax Credits & Gifts'),
        cards: [
          { lbl: L('Total retenu', 'Total kept'), val: fmtEur(r.totalRetenuEuros, lang, 0), tone: 'good' as const },
          { lbl: L('Plafond utilisé', 'Cap used'), val: `${Math.round(fillPct)}\u202f%`, tone: r.isCapped ? ('alert' as const) : ('base' as const) },
          { lbl: L('Écrêté (perdu)', 'Capped loss'), val: fmtEur(r.ecreteEuros, lang, 0), tone: r.ecreteEuros > 0 ? ('alert' as const) : ('good' as const) },
          { lbl: L('Dons hors plaf.', 'Gifts uncapped'), val: `+${fmtEur(r.reductionDonsEuros, lang, 0)}`, tone: 'good' as const },
        ],
        chartTitle: L(`Plafond global : ${fmtEur(r.retenuPlafonneEuros, lang, 0)} / ${fmtEur(r.plafondGlobalEuros, lang, 0)}`, `Global cap: ${fmtEur(r.retenuPlafonneEuros, lang, 0)} / ${fmtEur(r.plafondGlobalEuros, lang, 0)}`),
        fillPct,
        isCapped: r.isCapped,
        extraBarLbl: L('Dons Coluche 75 % + 66 % (hors plafond 10 k€)', 'Charitable gifts 75% + 66% (outside €10k cap)'),
        extraVal: fmtEur(r.reductionDonsEuros, lang, 0),
        note: r.isCapped
          ? L(`Plafond dépassé : ${fmtEur(r.ecreteEuros, lang, 0)} d'avantages perdus.`, `Global cap exceeded: ${fmtEur(r.ecreteEuros, lang, 0)} forfeited.`)
          : L(`Marge disponible sous le plafond : ${fmtEur(Math.max(0, r.plafondGlobalEuros - r.retenuPlafonneEuros), lang, 0)}.`, `Remaining headroom under cap: ${fmtEur(Math.max(0, r.plafondGlobalEuros - r.retenuPlafonneEuros), lang, 0)}.`),
      };
    }

    if (run.kind === 'pfu') {
      const div = run.overrideNum ?? p.dividendesBruts;
      const tmi = run.overrideNum2 ?? p.tmiEstime;
      const r = calcPFU2026(div, tmi);
      const maxVal = Math.max(1, r.pfuTotal, r.baremeTotal);
      const saving = Math.abs(r.pfuTotal - r.baremeTotal);
      return {
        kind: 'compare' as const,
        eyebrow: 'LFSS 2026 · PFU 31,4 % VS BARÈME',
        title: L(`Arbitrage Dividendes (${fmtEur(div, lang, 0)})`, `Dividend Comparison (${fmtEur(div, lang, 0)})`),
        cards: [
          { lbl: 'PFU 31,4 %', val: fmtEur(r.pfuTotal, lang, 0), tone: !r.winnerIsBar ? ('good' as const) : ('base' as const) },
          { lbl: L('Barème (40 %)', 'Scale (40%)'), val: fmtEur(r.baremeTotal, lang, 0), tone: r.winnerIsBar ? ('good' as const) : ('base' as const) },
          { lbl: L('Optimal', 'Winner'), val: r.winnerIsBar ? L('Barème', 'Scale') : 'PFU 31,4\u202f%', tone: 'good' as const },
          { lbl: L('Économie', 'Saving'), val: fmtEur(saving, lang, 0), tone: 'good' as const },
        ],
        chartTitle: L(`Comparaison impôt total (TMI ${tmi} %, PS 18,6 %)`, `Total tax comparison (TMI ${tmi}%, 18.6% PS)`),
        rows: [
          { label: 'PFU 31,4 %', val: r.pfuTotal, pct: (r.pfuTotal / maxVal) * 100, color: !r.winnerIsBar ? '#059669' : '#64748b' },
          { label: L('Barème progressif', 'Progressive scale'), val: r.baremeTotal, pct: (r.baremeTotal / maxVal) * 100, color: r.winnerIsBar ? '#059669' : '#000091' },
        ],
        note: L('Hausse LFSS 2026 : prélèvements sociaux capital passés de 17,2 % à 18,6 % (PFU = 31,4 %).', 'LFSS 2026 hike: capital social levies rose from 17.2% to 18.6% (PFU = 31.4%).'),
      };
    }

    if (run.kind === 'per') {
      const rev = run.overrideNum ?? p.perRevenuProN1;
      const verse = run.overrideNum2 ?? p.perVersement;
      const r = calcPER2026(rev, verse, p.perReport3Ans, p.tmiEstime, Math.max(0, p.tmiEstime - 11));
      const fillPct = Math.min(100, (verse / Math.max(1, r.plafondTotal)) * 100);
      return {
        kind: 'gauge' as const,
        eyebrow: 'CGI 163 QUATERVICIES · PASS 48 060 €',
        title: L('Plafond & Économie PER 2026', '2026 PER Cap & Tax Saving'),
        cards: [
          { lbl: L('Plafond 2026', '2026 Cap'), val: fmtEur(r.plafondTotal, lang, 0), tone: 'base' as const },
          { lbl: L('Déductible', 'Deductible'), val: fmtEur(r.deductible, lang, 0), tone: 'base' as const },
          { lbl: L('Économie IR', 'IR Saving'), val: fmtEur(r.economieEntree, lang, 0), tone: 'good' as const },
          { lbl: L('Gain net', 'Net gain'), val: fmtEur(r.gainNetArbitrage, lang, 0), tone: r.gainNetArbitrage >= 0 ? ('good' as const) : ('warn' as const) },
        ],
        chartTitle: L(`Versement ${fmtEur(verse, lang, 0)} / Plafond ${fmtEur(r.plafondTotal, lang, 0)}`, `Deposit ${fmtEur(verse, lang, 0)} / Cap ${fmtEur(r.plafondTotal, lang, 0)}`),
        fillPct,
        isCapped: verse > r.plafondTotal,
        extraBarLbl: L(`Économie d'impôt immédiate à TMI ${p.tmiEstime} %`, `Immediate IR reduction at ${p.tmiEstime}% TMI`),
        extraVal: fmtEur(r.economieEntree, lang, 0),
        note: L(`Plancher 10 % PASS = 4 806 € · Plafond 8×PASS = 38 448 €. Report N-3 inclus : ${fmtEur(p.perReport3Ans, lang, 0)}.`, `10% PASS floor = €4,806 · 8×PASS cap = €38,448.`),
      };
    }

    if (run.kind === 'ifi') {
      const pat = run.overrideNum ?? p.patrimoineImmoNetIFI;
      const r = calcIFI2026(pat);
      const minX = 800000;
      const maxX = Math.max(2500000, Math.ceil(pat / 500000) * 500000 + 300000);
      const xs: number[] = [];
      for (let i = 0; i <= 30; i++) xs.push(Math.round(minX + ((maxX - minX) * i) / 30));
      xs.push(1300000, 1300001, 1400000, Math.max(minX, Math.min(maxX, pat)));
      const uniq = Array.from(new Set(xs)).sort((a, b) => a - b);
      const pts = uniq.map((x) => ({ x, y: calcIFI2026(x).ifiEuros }));
      const maxY = Math.max(...pts.map((pt) => pt.y), 2000);
      const W = 380;
      const H = 112;
      const padL = 8;
      const padR = 8;
      const padT = 10;
      const padB = 18;
      const sx = (x: number) => padL + ((x - minX) / (maxX - minX)) * (W - padL - padR);
      const sy = (y: number) => H - padB - (y / maxY) * (H - padT - padB);
      const pathIfi = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.x).toFixed(1)},${sy(pt.y).toFixed(1)}`).join(' ');
      const clampedPat = Math.max(minX, Math.min(maxX, pat));
      return {
        kind: 'curve' as const,
        eyebrow: 'CGI ART. 964 & 977 · IFI 2026',
        title: L(`IFI sur ${fmtEur(pat, lang, 0)}`, `Wealth Tax on ${fmtEur(pat, lang, 0)}`),
        cards: [
          { lbl: 'IFI 2026', val: fmtEur(r.ifiEuros, lang, 0), tone: r.ifiEuros > 0 ? ('alert' as const) : ('good' as const) },
          { lbl: L('Décote', 'Décote'), val: fmtEur(r.decoteEuros, lang, 0), tone: 'base' as const },
          { lbl: L('Taux eff.', 'Eff. rate'), val: `${pat > 0 ? ((r.ifiEuros / pat) * 100).toFixed(2) : '0.00'}\u202f%`, tone: 'base' as const },
          { lbl: L('Statut', 'Status'), val: r.ifiEuros === 0 ? L('Exonéré', 'Exempt') : r.inDecoteBand ? L('Décote', 'Décote') : L('Barème', 'Scale'), tone: r.ifiEuros === 0 ? ('good' as const) : ('warn' as const) },
        ],
        chartTitle: L('Courbe IFI · Falaise d’entrée à 1 300 001 € (+1 250 €)', 'IFI Curve · €1,300,001 Entry Cliff (+€1,250)'),
        W, H, pathPrimary: pathIfi, pathSecondary: '',
        primaryLbl: 'IFI 2026', secondaryLbl: '',
        dotX: sx(clampedPat), dotY: sy(r.ifiEuros), dotY2: null as number | null,
        cliffX: sx(1300001), cliffLbl: '1,3 M€ (+1 250 €)',
        xMinLbl: '0,8 M€',
        xMaxLbl: `${(maxX / 1_000_000).toFixed(1)} M€`,
        note: r.ifiEuros === 0
          ? L(`Sous le seuil d'entrée de 1 300 000 € (marge : ${fmtEur(Math.max(0, 1300000 - pat), lang, 0)}).`, `Below the €1,300,000 entry cliff (${fmtEur(Math.max(0, 1300000 - pat), lang, 0)} headroom).`)
          : L('Falaise prouvée en Lean 4 : passer de 1 300 000 € à 1 300 001 € déclenche +1 250,02 €.', 'Lean 4 proven cliff: crossing €1,300,000 → €1,300,001 triggers +€1,250.02.'),
      };
    }

    if (run.kind === 'sunset') {
      const top = defects.top_cliffs
        .filter((c) => c.target_date_fin === '2027-01-01')
        .slice(0, 5);
      const maxCallers = Math.max(1, ...top.map((c) => c.referencing_vigueur_count));
      return {
        kind: 'compare' as const,
        eyebrow: 'ABROGE_DIFF · RADAR 2027-01-01',
        title: L('Articles expirant au 1er janvier 2027', 'Articles expiring on 2027-01-01'),
        cards: [
          { lbl: L('Falaises 2027', '2027 Cliffs'), val: '984', tone: 'alert' as const },
          { lbl: L('Top appelants', 'Top callers'), val: `${top[0]?.referencing_vigueur_count ?? 0}`, tone: 'warn' as const },
          { lbl: L('Date limite', 'Sunset'), val: '2027-01-01', tone: 'base' as const },
          { lbl: L('Source', 'Source'), val: 'Légifrance', tone: 'base' as const },
        ],
        chartTitle: L('Articles en vigueur pointant vers des textes expirant en 2027', 'Live articles referencing texts expiring on 2027-01-01'),
        rows: top.map((c) => ({
          label: c.target_id,
          val: c.referencing_vigueur_count,
          valText: `${c.referencing_vigueur_count} refs`,
          pct: (c.referencing_vigueur_count / maxCallers) * 100,
          color: '#e1000f',
        })),
        note: L('Extrait en temps réel par impots-audit sunset depuis le graphe des 13 050 renvois.', 'Extracted live by impots-audit sunset from the 13,050 cross-reference graph.'),
      };
    }

    // PQ verification / 9p inspect attestation card
    return {
      kind: 'attest' as const,
      eyebrow: run.kind === 'cat' ? '9P RAM-ONLY · /IMPOTS/PROFILE.JSON' : 'NIST FIPS 203 & 204 · ATTESTATION PQ',
      title: run.kind === 'cat' ? L('Montage 9p RAM-only actif', 'Live 9p RAM-only Mount') : L('Signature ML-DSA-87 vérifiée ✓', 'ML-DSA-87 Signature Valid ✓'),
      cards: [
        { lbl: 'KEM', val: 'ML-KEM-1024', tone: 'good' as const },
        { lbl: 'Signature', val: 'ML-DSA-87', tone: 'good' as const },
        { lbl: L('Chiffrement', 'Cipher'), val: 'AES-256-GCM', tone: 'base' as const },
        { lbl: L('Réseau', 'Network'), val: L('0 octet', '0 bytes'), tone: 'good' as const },
      ],
      fingerprint: vault?.publicKeys.fingerprintHex ?? 'RAM-session',
      mode: vault?.webauthn ? `${vault.webauthn.keyLabel} (${vault.unlockMode})` : (vault?.unlockMode ?? 'passphrase-only'),
      updated: vault?.updatedAt ?? profile.updatedAt,
      note: L('Intégrité vérifiée localement avant déchiffrement. Aucun secret ne quitte votre navigateur.', 'Integrity verified locally before decryption. Zero secrets leave your browser.'),
    };
  });
</script>

<section class="rc-card" aria-live="polite">
  <div class="rc-head">
    <div class="rc-head-left">
      <span class="rc-eyebrow">{view.eyebrow}</span>
      <h4 class="rc-title">{view.title}</h4>
    </div>
    <div class="rc-head-right">
      <span class="rc-badge {run.engine === 'wasm' ? 'is-wasm' : ''}">
        {run.engine === 'wasm' ? 'Linux 7.x' : 'CLI'} · {run.durationMs}ms
      </span>
      {#if onDismiss}
        <button type="button" class="rc-close" onclick={onDismiss} aria-label="Close">✕</button>
      {/if}
    </div>
  </div>

  <!-- Rich Metric Cards -->
  <div class="rc-metrics">
    {#each view.cards as c}
      <div class="rc-metric">
        <span class="rc-metric-val {c.tone === 'good' ? 'is-good' : c.tone === 'alert' ? 'is-alert' : c.tone === 'warn' ? 'is-warn' : ''}">{c.val}</span>
        <span class="rc-metric-lbl">{c.lbl}</span>
      </div>
    {/each}
  </div>

  <!-- Client-Side Generated Visual Graph -->
  {#if view.kind === 'succession'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      {#if view.segments.length}
        <svg class="rc-svg-bar" viewBox="0 0 380 22" preserveAspectRatio="none" role="img" aria-label={view.chartTitle}>
          {#each view.segments as seg, i}
            {@const offset = view.segments.slice(0, i).reduce((acc, s) => acc + s.pct, 0)}
            <rect x={(offset * 3.8).toFixed(2)} y="2" width={Math.max(1, seg.pct * 3.8).toFixed(2)} height="18" rx={i === 0 || i === view.segments.length - 1 ? 3 : 0} fill={seg.color} />
          {/each}
        </svg>
        <div class="rc-legend">
          {#each view.segments as seg}
            <span class="rc-legend-item">
              <i style="background:{seg.color};"></i>
              <span>{seg.label}</span>
              <strong>{fmtEur(seg.val, lang, 0)}</strong>
            </span>
          {/each}
        </div>
      {/if}
      <div class="rc-cmp-list" style="margin-top:4px;">
        {#each view.compareRows as row}
          <div class="rc-cmp-row">
            <div class="rc-cmp-top">
              <span>{row.label}</span>
              <strong>{fmtEur(row.val, lang, 0)}</strong>
            </div>
            <div class="rc-cmp-track">
              <div class="rc-cmp-fill" style={`width:${Math.max(row.val > 0 ? 5 : 2, row.pct).toFixed(1)}%; background:${row.color};`}></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {:else if view.kind === 'aides'}
    {#if view.segments.length}
      <div class="rc-chart-box">
        <div class="rc-chart-lbl">{view.chartTitle}</div>
        <svg class="rc-svg-bar" viewBox="0 0 380 22" preserveAspectRatio="none" role="img" aria-label={view.chartTitle}>
          {#each view.segments as seg, i}
            {@const offset = view.segments.slice(0, i).reduce((acc, s) => acc + s.pct, 0)}
            <rect x={(offset * 3.8).toFixed(2)} y="2" width={Math.max(1, seg.pct * 3.8).toFixed(2)} height="18" rx={i === 0 || i === view.segments.length - 1 ? 3 : 0} fill={seg.color} />
          {/each}
        </svg>
        <div class="rc-legend">
          {#each view.segments as seg}
            <span class="rc-legend-item">
              <i style="background:{seg.color};"></i>
              <span>{seg.label}</span>
              <strong>{fmtEur(seg.val, lang, 0)}</strong>
            </span>
          {/each}
        </div>
      </div>
    {/if}
    <div class="rc-opt-list">
      {#each view.items as item}
        <div class="rc-opt-item">
          <div class="rc-opt-top">
            <span class="rc-opt-title">
              <i class="rc-opt-dot {item.status === 'eligible' ? 'is-high' : item.status === 'possible' ? 'is-med' : ''}"></i>
              <strong>{item.name}</strong>
            </span>
            <span class="rc-opt-save {item.status === 'eligible' ? '' : 'is-muted'}">
              {#if item.status === 'eligible' && item.annualEstimateEuros > 0}
                +{fmtEur(item.annualEstimateEuros, lang, 0)}/an
              {:else if item.status === 'possible'}
                À vérifier
              {:else}
                Hors seuil
              {/if}
            </span>
          </div>
          <p class="rc-opt-desc">{item.reason}</p>
          <div class="rc-opt-meta">
            <span>{item.agency} · {item.article}</span>
            <a class="rc-opt-btn" href={item.claimUrl} target="_blank" rel="noopener noreferrer">{item.claimLabel} ↗</a>
          </div>
        </div>
      {/each}
    </div>
  {:else if view.kind === 'optimize'}
    <div class="rc-opt-list">
      {#each view.items as item}
        <div class="rc-opt-item">
          <div class="rc-opt-top">
            <span class="rc-opt-title">
              <i class="rc-opt-dot {item.priority === 'high' ? 'is-high' : item.priority === 'medium' ? 'is-med' : ''}"></i>
              <strong>{item.title}</strong>
            </span>
            <span class="rc-opt-save">-{fmtEur(item.estimatedSavingsEuros, lang, 0)}</span>
          </div>
          <div class="rc-cmp-track">
            <div class="rc-cmp-fill" style={`width:${Math.max(8, item.pct).toFixed(1)}%; background:${item.priority === 'high' ? '#059669' : '#000091'};`}></div>
          </div>
          <p class="rc-opt-desc">{item.summary}</p>
          <div class="rc-opt-meta">
            <span>{item.article} · {item.horizon}</span>
            {#if onRunCmd}
              <button type="button" class="rc-opt-btn" onclick={() => onRunCmd?.(item.actionCmd)}>▶ Simuler</button>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {:else if view.kind === 'stacked'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      <svg class="rc-svg-bar" viewBox="0 0 380 22" preserveAspectRatio="none" role="img" aria-label={view.chartTitle}>
        {#each view.segments as seg, i}
          {@const offset = view.segments.slice(0, i).reduce((acc, s) => acc + s.pct, 0)}
          <rect x={(offset * 3.8).toFixed(2)} y="2" width={Math.max(1, seg.pct * 3.8).toFixed(2)} height="18" rx={i === 0 || i === view.segments.length - 1 ? 3 : 0} fill={seg.color} />
        {/each}
      </svg>
      <div class="rc-legend">
        {#each view.segments as seg}
          <span class="rc-legend-item">
            <i style="background:{seg.color};"></i>
            <span>{seg.label}</span>
            <strong>{seg.pct.toFixed(0)}&#8239;%</strong>
          </span>
        {/each}
      </div>
    </div>
  {:else if view.kind === 'curve'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      <svg class="rc-svg-curve" viewBox={`0 0 ${view.W} ${view.H}`} role="img" aria-label={view.chartTitle}>
        <!-- Grid lines -->
        <line x1="8" y1="14" x2={view.W - 8} y2="14" stroke="currentColor" stroke-opacity="0.08" />
        <line x1="8" y1="54" x2={view.W - 8} y2="54" stroke="currentColor" stroke-opacity="0.08" />
        <line x1="8" y1="94" x2={view.W - 8} y2="94" stroke="currentColor" stroke-opacity="0.14" />

        <!-- Cliff vertical marker -->
        <line x1={view.cliffX} y1="10" x2={view.cliffX} y2="94" stroke="#e1000f" stroke-width="1.2" stroke-dasharray="3 3" />
        <text x={Math.min(view.W - 88, Math.max(10, view.cliffX + 4))} y="20" fill="#e1000f" font-size="8.5" font-family="var(--mono)" font-weight="600">{view.cliffLbl}</text>

        <!-- Curves -->
        {#if view.pathSecondary}
          <path d={view.pathSecondary} fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" />
        {/if}
        <path d={view.pathPrimary} fill="none" stroke="#000091" stroke-width="2.2" stroke-linecap="round" />

        <!-- Live user profile marker(s) -->
        <line x1={view.dotX} y1="10" x2={view.dotX} y2="94" stroke="#000091" stroke-opacity="0.25" stroke-width="1" />
        <circle cx={view.dotX} cy={view.dotY} r="4.5" fill="#000091" stroke="#ffffff" stroke-width="1.8" />
        {#if view.dotY2 !== null}
          <circle cx={view.dotX} cy={view.dotY2} r="4" fill="#059669" stroke="#ffffff" stroke-width="1.6" />
        {/if}

        <!-- Axis labels -->
        <text x="8" y={view.H - 3} fill="currentColor" fill-opacity="0.55" font-size="8.5" font-family="var(--mono)">{view.xMinLbl}</text>
        <text x={view.W - 8} y={view.H - 3} text-anchor="end" fill="currentColor" fill-opacity="0.55" font-size="8.5" font-family="var(--mono)">{view.xMaxLbl}</text>
      </svg>
      {#if view.secondaryLbl}
        <div class="rc-legend">
          <span class="rc-legend-item"><i style="background:#000091;"></i><span>{view.primaryLbl}</span></span>
          <span class="rc-legend-item"><i style="background:#059669;"></i><span>{view.secondaryLbl}</span></span>
        </div>
      {/if}
    </div>
  {:else if view.kind === 'bars'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      <div class="rc-bars">
        {#each view.bars as b}
          <div class="rc-bar-col">
            <div class="rc-bar-track">
              <div class="rc-bar-fill {b.isTop ? 'is-top' : b.active ? 'is-on' : ''}" style={`height:${Math.max(b.active ? 8 : 3, b.pct).toFixed(0)}%;`}></div>
            </div>
            <span class="rc-bar-lbl">{b.label}</span>
          </div>
        {/each}
      </div>
    </div>
  {:else if view.kind === 'gauge'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      <div class="rc-gauge-track">
        <div class="rc-gauge-fill {view.isCapped ? 'is-alert' : ''}" style={`width:${view.fillPct.toFixed(1)}%;`}></div>
      </div>
      <div class="rc-gauge-extra">
        <span>{view.extraBarLbl}</span>
        <strong>{view.extraVal}</strong>
      </div>
    </div>
  {:else if view.kind === 'compare'}
    <div class="rc-chart-box">
      <div class="rc-chart-lbl">{view.chartTitle}</div>
      <div class="rc-cmp-list">
        {#each view.rows as row}
          <div class="rc-cmp-row">
            <div class="rc-cmp-top">
              <span>{row.label}</span>
              <strong>{'valText' in row && row.valText ? row.valText : fmtEur(row.val, lang, 0)}</strong>
            </div>
            <div class="rc-cmp-track">
              <div class="rc-cmp-fill" style={`width:${Math.max(4, row.pct).toFixed(1)}%; background:${row.color};`}></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {:else if view.kind === 'attest'}
    <div class="rc-attest-box">
      <div><span>FP SHA-256</span><code>{view.fingerprint.slice(0, 24)}…</code></div>
      <div><span>Auth</span><code>{view.mode}</code></div>
      <div><span>Sealed</span><code>{view.updated.slice(0, 19).replace('T', ' ')}</code></div>
    </div>
  {/if}

  <p class="rc-note">{view.note}</p>
</section>

<style>
  .rc-card {
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    padding: 14px 15px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.10);
  }
  .rc-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  .rc-head-left { min-width: 0; }
  .rc-eyebrow {
    display: block;
    font-family: var(--mono);
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: var(--blue);
    font-weight: 600;
  }
  .rc-title {
    margin: 3px 0 0;
    font-family: var(--serif);
    font-size: 1.06rem;
    font-weight: 600;
    line-height: 1.24;
    color: var(--text);
  }
  .rc-head-right {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
  }
  .rc-badge {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 4px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-soft);
    white-space: nowrap;
  }
  .rc-badge.is-wasm {
    color: var(--green);
    border-color: rgba(5, 150, 105, 0.3);
    background: rgba(5, 150, 105, 0.08);
  }
  .rc-close {
    width: 22px;
    height: 22px;
    border-radius: 4px;
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 12px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .rc-close:hover { background: var(--surface-2); color: var(--text); }

  .rc-metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    padding: 10px 11px;
    border-radius: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
  }
  @media (max-width: 520px) {
    .rc-card {
      padding: 12px;
      gap: 10px;
    }
    .rc-metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 12px;
      padding: 10px 12px;
    }
    .rc-metric-val {
      font-size: clamp(0.95rem, 13cqi, 1.15rem);
    }
    .rc-metric-lbl {
      font-size: 11px;
    }
    .rc-opt-top,
    .rc-opt-meta {
      flex-wrap: wrap;
      gap: 4px 8px;
    }
  }
  .rc-metric {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    container-type: inline-size;
  }
  .rc-metric-val {
    font-family: var(--sans);
    font-size: clamp(0.82rem, 16cqi, 1.08rem);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    color: var(--text);
    white-space: nowrap;
  }
  .rc-metric-val.is-good { color: var(--green); }
  .rc-metric-val.is-alert { color: var(--red); }
  .rc-metric-val.is-warn { color: var(--amber); }
  .rc-metric-lbl {
    font-size: 10.5px;
    color: var(--text-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .rc-chart-box {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .rc-chart-lbl {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-soft);
  }
  .rc-svg-bar {
    width: 100%;
    height: 20px;
    display: block;
    border-radius: 4px;
    overflow: hidden;
  }
  .rc-svg-curve {
    width: 100%;
    height: 108px;
    display: block;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 6px;
    color: var(--text);
  }
  .rc-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    font-size: 10.5px;
    color: var(--text-soft);
  }
  .rc-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .rc-legend-item i {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    display: inline-block;
  }
  .rc-legend-item strong {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--text);
  }

  /* Vertical IR bracket bars */
  .rc-bars {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 8px;
    align-items: end;
    height: 80px;
    padding: 8px 10px 4px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 6px;
  }
  .rc-bar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    height: 100%;
  }
  .rc-bar-track {
    flex: 1;
    width: 100%;
    max-width: 34px;
    background: rgba(148, 163, 184, 0.16);
    border-radius: 4px;
    display: flex;
    align-items: flex-end;
    overflow: hidden;
  }
  .rc-bar-fill {
    width: 100%;
    background: rgba(148, 163, 184, 0.35);
    border-radius: 3px;
    transition: height 0.25s ease;
  }
  .rc-bar-fill.is-on { background: var(--blue); }
  .rc-bar-fill.is-top { background: var(--red); }
  .rc-bar-lbl {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--muted);
  }

  /* Gauge */
  .rc-gauge-track {
    height: 12px;
    border-radius: 99px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .rc-gauge-fill {
    height: 100%;
    background: var(--blue);
    border-radius: 99px;
    transition: width 0.25s ease;
  }
  .rc-gauge-fill.is-alert { background: var(--red); }
  .rc-gauge-extra {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--text-soft);
  }
  .rc-gauge-extra strong {
    font-family: var(--mono);
    color: var(--green);
  }

  /* Horizontal comparison bars */
  .rc-cmp-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .rc-cmp-row { display: flex; flex-direction: column; gap: 3px; }
  .rc-cmp-top {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--text-soft);
  }
  .rc-cmp-top strong { font-family: var(--mono); color: var(--text); }
  .rc-cmp-track {
    height: 9px;
    border-radius: 99px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .rc-cmp-fill {
    height: 100%;
    border-radius: 99px;
    transition: width 0.25s ease;
  }

  /* PQ Attestation box */
  .rc-attest-box {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font-size: 11px;
  }
  .rc-attest-box > div {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }
  .rc-attest-box span { color: var(--muted); }
  .rc-attest-box code {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--text);
  }

  .rc-note {
    margin: 0;
    font-size: 12px;
    line-height: 1.48;
    color: var(--text-soft);
  }

  /* Optimization levers & aides list — flows naturally inside parent scroll (zero nested scrollbar traps) */
  .rc-opt-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .rc-opt-item {
    padding: 10px 11px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .rc-opt-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  .rc-opt-title {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font-size: 12.5px;
    font-weight: 600;
    line-height: 1.32;
    color: var(--text);
  }
  .rc-opt-dot {
    width: 7px;
    height: 7px;
    border-radius: 99px;
    background: var(--blue);
    flex-shrink: 0;
    display: inline-block;
  }
  .rc-opt-dot.is-high { background: var(--green); }
  .rc-opt-dot.is-med { background: var(--amber); }
  .rc-opt-save {
    font-family: var(--mono);
    font-size: 12px;
    font-weight: 700;
    color: var(--green);
    white-space: nowrap;
    flex-shrink: 0;
  }
  .rc-opt-save.is-muted {
    color: var(--text-soft);
    font-weight: 600;
  }
  .rc-opt-desc {
    margin: 0;
    font-size: 11.5px;
    line-height: 1.45;
    color: var(--text-soft);
  }
  .rc-opt-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--muted);
  }
  .rc-opt-btn {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--blue);
    border-radius: 4px;
    padding: 3px 8px;
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .rc-opt-btn:hover { border-color: var(--blue); }
</style>
