<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    calcIR2026,
    calcCDHRPurePFU,
    calcPFU2026,
    calcIS2026,
    calcIFI2026,
    calcPVImmo2026,
    calcSuccession2026,
    calcTVA2026,
    calcDMTO2026,
    calcAssuranceVie2026,
    calcLMNPFoncier2026,
    calcDirigeant2026,
    calcTaxeSalaires2026,
    calcCrypto2026,
    calcMalusCIBS2026,
    calcLPFPrescription2026,
    calcDonationDemembrement2026,
    calcPER2026,
    calcBSPCEAGA2026,
    calcCFE2026,
    calcSalaireBrutNet2026,
    calcNichesFiscales2026,
    type SitIR,
    type DomIR,
    type TauxTVAKey,
    type RegimeDMTO,
    type TypeLoc,
    type ZoneTS,
    type ImpotLPF,
    type CircLPF,
    type ModeLPF,
  } from '../lib/tax2026';
  import { TRANSLATIONS, fmtNum, fmtEur, localePath, type Locale } from '../i18n/translations';
  import { SIM_UI, PROOF_FILE, type SimDomain } from '../i18n/simulators';
  import { SIM_EXTRA } from '../i18n/simExtra';
  import { SIM_NEW4 } from '../i18n/simNew4';
  import { simPagePath } from '../i18n/simSlugs';
  import {
    computeFranceBenchmarks2026,
    FRANCE_SALARY_MEAN,
    FRANCE_SALARY_MEDIAN,
    FRANCE_WEALTH_MEAN,
    FRANCE_WEALTH_MEDIAN,
  } from '../lib/franceBenchmarks2026';
  import type { SocialCardSpec } from '../lib/socialCard';
  import ShareCardModal from './ShareCardModal.svelte';

  interface Props {
    lang?: Locale;
    initialSim?: SimDomain;
    standalone?: boolean;
  }
  let { lang = 'fr', initialSim = 'SALAIRE', standalone = false }: Props = $props();
  let tc = $derived(TRANSLATIONS[lang].cliffs);
  let su = $derived(SIM_UI[lang]);
  let ex = $derived(SIM_EXTRA[lang]);
  let n4 = $derived(SIM_NEW4[lang]);

  type CatGroup = 'PARTICULIERS' | 'PATRIMOINE' | 'ENTREPRISES' | 'CIBS_LPF';

  let activeBenchmarkBar = $derived.by(() => {
    const isEn = lang === 'en';
    const fmtSign = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v)}\u202f%`;

    if (active === 'SALAIRE') {
      const b = computeFranceBenchmarks2026({
        netMonthlyBeforeIr: salRes.netAvantIREuros / 12,
        netMonthlyAfterIr: salRes.netMensuelApresIR,
        effectiveIrPct: salRes.netAvantIREuros > 0 ? (salRes.irEuros / salRes.netAvantIREuros) * 100 : 0,
        netWealthTotal: 0,
        adults: salSit.startsWith('couple') ? 2 : 1,
        children: salSit.endsWith('3') ? 3 : salSit.endsWith('2') ? 2 : salSit.endsWith('1') ? 1 : 0,
      });
      return {
        badge: isEn ? `INSEE · ${b.salaryNetMonthly.labelEn}` : `INSEE · ${b.salaryNetMonthly.labelFr}`,
        tier: isEn ? b.livingStandard.tier.labelEn : b.livingStandard.tier.labelFr,
        detail: isEn
          ? `${fmtSign(b.salaryNetMonthly.vsMedianPct)} vs median (€${FRANCE_SALARY_MEDIAN.toLocaleString('en-US')}/mo) · ${fmtSign(b.salaryNetMonthly.vsMeanPct)} vs mean (€${FRANCE_SALARY_MEAN.toLocaleString('en-US')}/mo)`
          : `${fmtSign(b.salaryNetMonthly.vsMedianPct)} vs médiane (${fmtEur(FRANCE_SALARY_MEDIAN, lang, 0)}/m) · ${fmtSign(b.salaryNetMonthly.vsMeanPct)} vs moyenne (${fmtEur(FRANCE_SALARY_MEAN, lang, 0)}/m)`,
        pct: b.salaryNetMonthly.percentile,
      };
    }

    if (active === 'IR') {
      const b = computeFranceBenchmarks2026({
        netMonthlyBeforeIr: irR / 12,
        netMonthlyAfterIr: Math.max(0, irR - irRes.totalCents / 100) / 12,
        effectiveIrPct: irEffRate,
        netWealthTotal: 0,
        adults: irSit.startsWith('couple') ? 2 : 1,
        children: irSit.endsWith('3') ? 3 : irSit.endsWith('2') ? 2 : irSit.endsWith('1') ? 1 : 0,
      });
      return {
        badge: isEn ? `DGFiP / INSEE · ${b.livingStandard.labelEn}` : `DGFiP / INSEE · ${b.livingStandard.labelFr}`,
        tier: isEn ? b.livingStandard.tier.labelEn : b.livingStandard.tier.labelFr,
        detail: isEn
          ? `55.5% of French households pay €0 IR · Living standard ${fmtEur(b.livingStandard.monthlyPerUc, lang, 0)}/mo/UC (${fmtSign(b.livingStandard.vsMedianPct)} vs median)`
          : `55,5\u202f% des foyers paient 0\u202f€ d’IR · Niveau de vie ${fmtEur(b.livingStandard.monthlyPerUc, lang, 0)}/m/UC (${fmtSign(b.livingStandard.vsMedianPct)} vs médiane)`,
        pct: b.livingStandard.percentile,
      };
    }

    if (active === 'IFI') {
      const b = computeFranceBenchmarks2026({
        netMonthlyBeforeIr: 0,
        effectiveIrPct: 0,
        netWealthTotal: ifiP,
      });
      const w = b.netWealth;
      return {
        badge: w ? (isEn ? `INSEE Wealth · ${w.labelEn}` : `Patrimoine INSEE · ${w.labelFr}`) : 'Patrimoine INSEE',
        tier: ifiP >= 1300000
          ? (isEn ? 'IFI liable (~Top 0.9% of households)' : 'Assujetti IFI (~Top 0,9\u202f% des foyers)')
          : (isEn ? 'Below €1.3M IFI threshold' : 'Sous le seuil IFI de 1,3 M€'),
        detail: isEn
          ? `France median net wealth ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Mean ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)} · D9 (Top 10%): €630,000`
          : `Patrimoine net médian ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Moyenne ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)} · D9 (Top 10\u202f%) : 630 000 €`,
        pct: w?.percentile ?? 50,
      };
    }

    if (active === 'SUCC') {
      const b = computeFranceBenchmarks2026({
        netMonthlyBeforeIr: 0,
        effectiveIrPct: 0,
        netWealthTotal: succPart,
      });
      const w = b.netWealth;
      return {
        badge: w ? (isEn ? `INSEE Estates · ${w.labelEn}` : `Patrimoine INSEE · ${w.labelFr}`) : 'Patrimoine INSEE',
        tier: succRes.taxEuros === 0
          ? (isEn ? '0% estate tax (like ~85% of French inheritances)' : '0 € de droits (comme ~85\u202f% des successions en ligne directe)')
          : (isEn ? `Taxable inheritance (~Top 15% of estates)` : `Succession taxée (au-dessus de l’abattement de 100 k€/parent)`),
        detail: isEn
          ? `Median household net wealth: ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Mean: ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)}`
          : `Patrimoine net médian : ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Moyen : ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)}`,
        pct: w?.percentile ?? 50,
      };
    }

    if (active === 'CDHR') {
      return {
        badge: isEn ? 'INSEE / DGFiP · Top 0.2% of French households' : 'INSEE / DGFiP · Top 0,2\u202f% des foyers fiscaux',
        tier: isEn ? 'Very High Income (> €250k RFR)' : 'Très hauts revenus (> 250 k€ RFR)',
        detail: isEn
          ? `Top 1% income threshold starts around €10,400/mo net · Top 1% pays ~31% of all French income tax`
          : `Le Top 1\u202f% des revenus débute vers 10 400 €/m net · Le Top 1\u202f% contribue à ~31\u202f% de l’IR total`,
        pct: 99,
      };
    }

    return null;
  });

  let active = $state<SimDomain>(untrack(() => initialSim));
  let mounted = $state(false);
  let copiedLink = $state(false);
  let simShareOpen = $state(false);

  // --- State for all 21 simulators ---
  let irR = $state(29585);
  let irSit = $state<SitIR>('celib');
  let irDom = $state<DomIR>('metro');
  let irWideRange = $state(false);
  let irFraisPro = $state(false);

  let cdhrR = $state(310000);
  let cdhrCouple = $state(false);
  let cdhrChildren = $state(0);

  let isBenef = $state(50000);
  let isCa = $state(10000001);

  let ifiP = $state(1300001);

  let pvGain = $state(100000);
  let pvYears = $state(0);
  let pvAmortLMNP = $state(0);

  let pfuDiv = $state(10000);
  let pfuTmi = $state(30);

  let succPart = $state(250000);
  let succLien = $state<'ligneDirecte' | 'frereSoeur' | 'nonParent' | 'conjoint'>('ligneDirecte');

  let microCa = $state(50000);
  let microAct = $state<'bicVente' | 'bicService' | 'meubleNonClasse' | 'bnc'>('bnc');

  let tvaAmount = $state(1000);
  let tvaRate = $state<TauxTVAKey>('normal20');
  let tvaMode = $state<'ht' | 'ttc' | 'marge'>('ht');
  let tvaAchat = $state(700);

  let dmtoPrix = $state(300000);
  let dmtoReg = $state<RegimeDMTO>('ancienDept500');

  let avPrimes = $state(150000);
  let avGains = $state(300000);
  let avAbat779 = $state(0);

  let lmnpType = $state<TypeLoc>('tourismeNonClasse');
  let lmnpLoyers = $state(15000);
  let lmnpCharges = $state(5500);
  let lmnpAmort = $state(8000);
  let lmnpTmi = $state(30);
  let lmnpRenov = $state(false);

  let dirBudget = $state(100000);
  let dirCap = $state(1000);
  let dirSit = $state<SitIR>('celib');

  let tsRem = $state(18627);
  let tsNb = $state(1);
  let tsZone = $state<ZoneTS>('metropole');
  let tsAssoc = $state(false);

  let crCess = $state(306);
  let crAcq = $state(30);
  let crVal = $state(306);
  let crTmi = $state(30);

  let malusCo2 = $state(155);
  let malusKg = $state(1750);
  let malusEnf = $state(0);
  let malusEv = $state(false);

  let lpfAnnee = $state(2026);
  let lpfImp = $state<ImpotLPF>('irIs');
  let lpfCirc = $state<CircLPF>('standard');
  let lpfMode = $state<ModeLPF>('spontanee1727V');
  let lpfDroits = $state(50000);
  let lpfMois = $state(24);

  // 4 new 2026 domains
  let donVal = $state(500000);
  let donAge = $state(60);
  let donKids = $state(1);

  let perRev = $state(100000);
  let perVerse = $state(10000);
  let perCarry = $state(0);
  let perTmiIn = $state(41);
  let perTmiOut = $state(30);

  let bspceMode = $state<'bspce' | 'aga'>('bspce');
  let bspceGain = $state(100000);
  let bspceYears = $state(2);
  let bspceTmi = $state(41);

  let cfeCa = $state(35000);
  let cfeRate = $state(26.5);

  // 2 flagship 2026 domains (#22 SALAIRE, #23 NICHES)
  let salBrut = $state(65629);
  let salCadre = $state(true);
  let salEff50 = $state(false);
  let salSit = $state<SitIR>('celib');

  let nichDepDom = $state(15000);
  let nichNbEnf = $state(2);
  let nichDepGarde = $state(3500);
  let nichNbGarde = $state(2);
  let nichAutres = $state(3000);
  let nichColuche = $state(1000);
  let nichGen = $state(0);
  let nichRni = $state(80000);
  let nichOm = $state(false);

  function resetCurrent() {
    switch (active) {
      case 'CDHR': cdhrR = 310000; cdhrCouple = false; cdhrChildren = 0; break;
      case 'IR': irR = 29585; irSit = 'celib'; irDom = 'metro'; irWideRange = false; irFraisPro = false; break;
      case 'PFU': pfuDiv = 10000; pfuTmi = 30; break;
      case 'CRYPTO': crCess = 306; crAcq = 30; crVal = 306; crTmi = 30; break;
      case 'IFI': ifiP = 1300001; break;
      case 'DMTO': dmtoPrix = 300000; dmtoReg = 'ancienDept500'; break;
      case 'PV': pvGain = 100000; pvYears = 0; pvAmortLMNP = 0; break;
      case 'LMNP': lmnpType = 'tourismeNonClasse'; lmnpLoyers = 15000; lmnpCharges = 5500; lmnpAmort = 8000; lmnpTmi = 30; lmnpRenov = false; break;
      case 'AV': avPrimes = 150000; avGains = 300000; avAbat779 = 0; break;
      case 'SUCC': succPart = 250000; succLien = 'ligneDirecte'; break;
      case 'DIR': dirBudget = 100000; dirCap = 1000; dirSit = 'celib'; break;
      case 'IS': isBenef = 50000; isCa = 10000001; break;
      case 'MICRO': microCa = 50000; microAct = 'bnc'; break;
      case 'TVA': tvaAmount = 1000; tvaRate = 'normal20'; tvaMode = 'ht'; tvaAchat = 700; break;
      case 'TS': tsRem = 18627; tsNb = 1; tsZone = 'metropole'; tsAssoc = false; break;
      case 'MALUS': malusCo2 = 155; malusKg = 1750; malusEnf = 0; malusEv = false; break;
      case 'LPF': lpfAnnee = 2026; lpfImp = 'irIs'; lpfCirc = 'standard'; lpfMode = 'spontanee1727V'; lpfDroits = 50000; lpfMois = 24; break;
      case 'DON': donVal = 500000; donAge = 60; donKids = 1; break;
      case 'PER': perRev = 100000; perVerse = 10000; perCarry = 0; perTmiIn = 41; perTmiOut = 30; break;
      case 'BSPCE': bspceMode = 'bspce'; bspceGain = 100000; bspceYears = 2; bspceTmi = 41; break;
      case 'CFE': cfeCa = 35000; cfeRate = 26.5; break;
      case 'SALAIRE': salBrut = 65629; salCadre = true; salEff50 = false; salSit = 'celib'; break;
      case 'NICHES': nichDepDom = 15000; nichNbEnf = 2; nichDepGarde = 3500; nichNbGarde = 2; nichAutres = 3000; nichColuche = 1000; nichGen = 0; nichRni = 80000; nichOm = false; break;
    }
  }

  // --- Reactive calculations ---
  let irRes = $derived(calcIR2026(irR, irSit, irDom, irFraisPro));
  let irMtr = $derived.by(() => {
    const next = calcIR2026(irR + 10, irSit, irDom, irFraisPro);
    return (next.totalCents - irRes.totalCents) / 10;
  });
  let irEffRate = $derived(irR > 0 ? ((irRes.totalCents / 100) / irR) * 100 : 0);

  let cdhrRes = $derived(calcCDHRPurePFU(cdhrR, cdhrCouple, cdhrChildren));
  let cdhrMtr = $derived.by(() => {
    const next = calcCDHRPurePFU(cdhrR + 100, cdhrCouple, cdhrChildren);
    return ((next.totalEuros - cdhrRes.totalEuros) / 100) * 100;
  });
  let cdhrEffRate = $derived(cdhrR > 0 ? (cdhrRes.totalEuros / cdhrR) * 100 : 0);

  let isRes = $derived(calcIS2026(isBenef, isCa));
  let isEffRate = $derived(isBenef > 0 ? (isRes.isEuros / isBenef) * 100 : 0);

  let ifiRes = $derived(calcIFI2026(ifiP));
  let ifiEffRate = $derived(ifiP > 0 ? (ifiRes.ifiEuros / ifiP) * 100 : 0);

  let pvRes = $derived(calcPVImmo2026(pvGain, pvYears, pvAmortLMNP));
  let pvEffRate = $derived(pvRes.pvTotal > 0 ? (pvRes.totalEuros / pvRes.pvTotal) * 100 : 0);

  let succRes = $derived(calcSuccession2026(succPart, succLien));
  let succEffRate = $derived(succPart > 0 ? (succRes.taxEuros / succPart) * 100 : 0);

  let tvaRes = $derived(calcTVA2026(tvaAmount, tvaRate, tvaMode, tvaAchat));

  let dmtoRes = $derived(calcDMTO2026(dmtoPrix, dmtoReg));
  let dmtoAllRegimes = $derived.by(() => {
    const list: { id: RegimeDMTO; label: string; res: ReturnType<typeof calcDMTO2026> }[] = [
      { id: 'ancienDept500', label: su.dmto.opt500, res: calcDMTO2026(dmtoPrix, 'ancienDept500') },
      { id: 'ancienDept450', label: su.dmto.opt450, res: calcDMTO2026(dmtoPrix, 'ancienDept450') },
      { id: 'ancienDept380', label: su.dmto.opt380, res: calcDMTO2026(dmtoPrix, 'ancienDept380') },
      { id: 'neufVEFA', label: su.dmto.optVefa, res: calcDMTO2026(dmtoPrix, 'neufVEFA') },
    ];
    return list;
  });
  let dmtoNeufCmp = $derived(dmtoAllRegimes[3].res);

  let avRes = $derived(calcAssuranceVie2026(avPrimes, avGains, avAbat779));
  let lmnpRes = $derived(calcLMNPFoncier2026(lmnpType, lmnpLoyers, lmnpCharges, lmnpAmort, lmnpTmi, lmnpRenov));
  let dirRes = $derived(calcDirigeant2026(dirBudget, dirCap, dirSit));
  let tsRes = $derived(calcTaxeSalaires2026(tsRem, tsNb, tsZone, tsAssoc));
  let crRes = $derived(calcCrypto2026(crCess, crAcq, crVal, crTmi));
  let malusRes = $derived(calcMalusCIBS2026(malusCo2, malusKg, malusEnf, malusEv));
  let lpfRes = $derived(calcLPFPrescription2026(lpfAnnee, lpfImp, lpfCirc, lpfMode, lpfDroits, lpfMois));
  let lpfBaseNoRelief = $derived(calcLPFPrescription2026(lpfAnnee, lpfImp, lpfCirc, 'aucune', lpfDroits, lpfMois));
  let pfuCompare = $derived(calcPFU2026(pfuDiv, pfuTmi));

  let donRes = $derived(calcDonationDemembrement2026(donVal, donAge, donKids));
  let perRes = $derived(calcPER2026(perRev, perVerse, perCarry, perTmiIn, perTmiOut));
  let bspceRes = $derived(calcBSPCEAGA2026(bspceMode, bspceGain, bspceYears, bspceTmi));
  let cfeRes = $derived(calcCFE2026(cfeCa, cfeRate));
  let salRes = $derived(calcSalaireBrutNet2026(salBrut, salCadre, salEff50, salSit));
  let nichRes = $derived(calcNichesFiscales2026(nichDepDom, nichNbEnf, nichDepGarde, nichNbGarde, nichAutres, nichColuche, nichGen, nichRni, nichOm));

  let microRes = $derived.by(() => {
    const cfg = {
      bicVente: { cap: 203100, abat: 71, tvaBase: 85000, tvaMaj: 93500 },
      bicService: { cap: 83600, abat: 50, tvaBase: 37500, tvaMaj: 41250 },
      meubleNonClasse: { cap: 15000, abat: 30, tvaBase: 85000, tvaMaj: 93500 },
      bnc: { cap: 83600, abat: 34, tvaBase: 37500, tvaMaj: 41250 },
    }[microAct];
    const eligMicro = microCa <= cfg.cap;
    const eligTva = microCa <= cfg.tvaBase;
    const abatEur = Math.min(microCa, Math.max(Math.floor((microCa * cfg.abat) / 100), 305));
    return { ...cfg, eligMicro, eligTva, abatEur, taxable: microCa - abatEur };
  });

  // --- Helper: interactive SVG scrubbing ---
  let scrubbing = $state(false);
  function scrubX(e: PointerEvent, xMinPx: number, xMaxPx: number, valMin: number, valMax: number, step: number, onSet: (v: number) => void) {
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * 700;
    const ratio = Math.max(0, Math.min(1, (svgX - xMinPx) / (xMaxPx - xMinPx)));
    const raw = valMin + ratio * (valMax - valMin);
    const snapped = Math.round(raw / step) * step;
    onSet(Math.max(valMin, Math.min(valMax, snapped)));
  }

  // --- SVG Chart Geometries (10 curves!) ---
  const X0 = 58;
  const X1 = 678;
  const Y0 = 22;
  const Y1 = 198;

  // 1. CDHR
  let cdhrMin = $derived(cdhrCouple ? 450000 : 200000);
  let cdhrMax = $derived(cdhrCouple ? 750000 : 400000);
  let cdhrP1 = $derived(cdhrCouple ? 615000 : 298000);
  let cdhrP2 = $derived(cdhrCouple ? 660000 : 330000);
  const cdhrX = (r: number, lo: number, hi: number) => X0 + ((Math.max(lo, Math.min(hi, r)) - lo) / (hi - lo)) * (X1 - X0);
  const cdhrY = (mtr: number) => Y1 - (Math.min(108, Math.max(0, mtr)) / 110) * (Y1 - Y0);
  let cdhrPts = $derived.by(() => {
    const lo = cdhrMin, hi = cdhrMax;
    const step = (hi - lo) / 100;
    const pts: string[] = [];
    for (let i = 0; i <= 100; i++) {
      const r = Math.round(lo + i * step);
      const a = calcCDHRPurePFU(r, cdhrCouple, cdhrChildren).totalEuros;
      const b = calcCDHRPurePFU(r + 100, cdhrCouple, cdhrChildren).totalEuros;
      pts.push(`${cdhrX(r, lo, hi).toFixed(1)},${cdhrY(((b - a) / 100) * 100).toFixed(1)}`);
    }
    return pts.join(' ');
  });
  let cdhrArea = $derived(`${X0},${Y1} ${cdhrPts} ${X1},${Y1}`);
  function toggleCdhrCouple(checked: boolean) {
    cdhrCouple = checked;
    cdhrR = checked ? 635000 : 310000;
  }

  // 2. IR
  let irMin = $derived(10000);
  let irMax = $derived(irWideRange ? 600000 : irSit === 'celib' ? 42000 : irSit === 'couple' ? 85000 : 120000);
  const irX = (r: number, lo: number, hi: number) => X0 + ((Math.max(lo, Math.min(hi, r)) - lo) / (hi - lo)) * (X1 - X0);
  const irY = (v: number) => Y1 - (Math.min(52, Math.max(0, v)) / 54) * (Y1 - Y0);
  let irPts = $derived.by(() => {
    const lo = irMin, hi = irMax;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 140; i++) {
      const r = Math.round(lo + ((hi - lo) * i) / 140);
      const a = calcIR2026(r, irSit, irDom, irFraisPro).totalCents;
      const b = calcIR2026(r + 10, irSit, irDom, irFraisPro).totalCents;
      pts.push([r, (b - a) / 10]);
    }
    if (!irWideRange && !irFraisPro && irSit === 'celib' && irDom === 'metro') pts.push([29580, 43.53]);
    pts.sort((u, v) => u[0] - v[0]);
    return pts.map(([r, v]) => `${irX(r, lo, hi).toFixed(1)},${irY(v).toFixed(1)}`).join(' ');
  });
  let irArea = $derived(`${X0},${Y1} ${irPts} ${X1},${Y1}`);

  // 3. CRYPTO step cliff (250 -> 400 €)
  const crX = (c: number) => X0 + ((Math.max(250, Math.min(400, c)) - 250) / 150) * (X1 - X0);
  let crChartMax = $derived(Math.max(120, calcCrypto2026(400, crAcq, Math.max(400, crVal), crTmi).pfuEuros * 1.15));
  const crY = (eur: number, maxE: number) => Y1 - (Math.min(maxE, Math.max(0, eur)) / maxE) * (Y1 - Y0);
  let crPts = $derived.by(() => {
    const maxE = crChartMax;
    const pts: [number, number][] = [[250, 0], [305, 0]];
    for (let c = 306; c <= 400; c += 2) {
      pts.push([c, calcCrypto2026(c, crAcq, Math.max(c, crVal), crTmi).pfuEuros]);
    }
    return pts.map(([c, y]) => `${crX(c).toFixed(1)},${crY(y, maxE).toFixed(1)}`).join(' ');
  });

  // 4. IFI
  const ifiX = (p: number) => X0 + ((Math.max(1250000, Math.min(1500000, p)) - 1250000) / 250000) * (X1 - X0);
  const ifiY = (v: number) => Y1 - (Math.min(4150, Math.max(0, v)) / 4200) * (Y1 - Y0);
  const ifiPts = (() => {
    const pts: [number, number][] = [];
    for (let p = 1250000; p <= 1500000; p += 5000) pts.push([p, calcIFI2026(p).ifiEuros]);
    pts.push([1300000, 0], [1300001, 1250.02]);
    pts.sort((u, v) => u[0] - v[0]);
    return pts.map(([p, v]) => `${ifiX(p).toFixed(1)},${ifiY(v).toFixed(1)}`).join(' ');
  })();
  const ifiArea = `${X0},${Y1} ${ifiPts} ${X1},${Y1}`;

  // 5. PV Immo (holding years 0 -> 30)
  const pvX = (y: number) => X0 + (Math.max(0, Math.min(30, y)) / 30) * (X1 - X0);
  let pvMaxTax = $derived(Math.max(1000, calcPVImmo2026(pvGain, 0, pvAmortLMNP).totalEuros * 1.1));
  const pvY = (eur: number, maxE: number) => Y1 - (Math.min(maxE, Math.max(0, eur)) / maxE) * (Y1 - Y0);
  let pvPtsTotal = $derived.by(() => {
    const maxE = pvMaxTax;
    return Array.from({ length: 31 }, (_, y) => `${pvX(y).toFixed(1)},${pvY(calcPVImmo2026(pvGain, y, pvAmortLMNP).totalEuros, maxE).toFixed(1)}`).join(' ');
  });
  let pvPtsIR = $derived.by(() => {
    const maxE = pvMaxTax;
    return Array.from({ length: 31 }, (_, y) => `${pvX(y).toFixed(1)},${pvY(calcPVImmo2026(pvGain, y, pvAmortLMNP).irEuros, maxE).toFixed(1)}`).join(' ');
  });

  // 6. Assurance-Vie crossover (gains 0 -> max(500k, avGains*1.25))
  let avMaxGain = $derived(Math.max(500000, Math.ceil((avGains * 1.25) / 50000) * 50000));
  const avX = (g: number, maxG: number) => X0 + (Math.max(0, Math.min(maxG, g)) / maxG) * (X1 - X0);
  let avMaxTax = $derived(Math.max(20000, calcAssuranceVie2026(avPrimes, avMaxGain, avAbat779).taxBefore70Euros * 1.12, calcAssuranceVie2026(avPrimes, avMaxGain, avAbat779).taxAfter70Euros * 1.12));
  const avY = (eur: number, maxT: number) => Y1 - (Math.min(maxT, Math.max(0, eur)) / maxT) * (Y1 - Y0);
  let avPtsBefore = $derived.by(() => {
    const maxG = avMaxGain, maxT = avMaxTax;
    return Array.from({ length: 41 }, (_, i) => {
      const g = (maxG * i) / 40;
      return `${avX(g, maxG).toFixed(1)},${avY(calcAssuranceVie2026(avPrimes, g, avAbat779).taxBefore70Euros, maxT).toFixed(1)}`;
    }).join(' ');
  });
  let avAfterLineY = $derived(avY(avRes.taxAfter70Euros, avMaxTax));

  // 7. Succession progressive curve (0 -> 1.2M€)
  let succMaxPart = $derived(Math.max(1200000, Math.ceil((succPart * 1.2) / 100000) * 100000));
  const succX = (p: number, maxP: number) => X0 + (Math.max(0, Math.min(maxP, p)) / maxP) * (X1 - X0);
  let succMaxTax = $derived(Math.max(50000, calcSuccession2026(succMaxPart, succLien).taxEuros * 1.1));
  const succY = (t: number, maxT: number) => Y1 - (Math.min(maxT, Math.max(0, t)) / maxT) * (Y1 - Y0);
  let succPts = $derived.by(() => {
    const maxP = succMaxPart, maxT = succMaxTax;
    return Array.from({ length: 61 }, (_, i) => {
      const p = (maxP * i) / 60;
      return `${succX(p, maxP).toFixed(1)},${succY(calcSuccession2026(p, succLien).taxEuros, maxT).toFixed(1)}`;
    }).join(' ');
  });

  // 8. IS PME turnover cliff (9.5M -> 10.5M €)
  const isX = (ca: number) => X0 + ((Math.max(9500000, Math.min(10500000, ca)) - 9500000) / 1000000) * (X1 - X0);
  let isTaxPme = $derived(calcIS2026(isBenef, 10000000).isEuros);
  let isTaxNorm = $derived(calcIS2026(isBenef, 10000001).isEuros);
  let isMaxTax = $derived(Math.max(10000, isTaxNorm * 1.25));
  const isY = (eur: number, maxE: number) => Y1 - (Math.min(maxE, Math.max(0, eur)) / maxE) * (Y1 - Y0);

  // 9. Taxe sur les Salaires
  const tsX = (brut: number) => X0 + ((Math.min(2500, Math.max(800, brut)) - 800) / 1700) * (X1 - X0);
  const tsY = (net: number) => Y1 - (Math.min(2600, Math.max(0, net)) / 2600) * (Y1 - Y0);
  const tsPts = ([[800, 0], [1200, 0], [1201, 571.75], [2040, 2040], [2500, 2500]] as [number, number][])
    .map(([x, y]) => `${tsX(x).toFixed(1)},${tsY(y).toFixed(1)}`).join(' ');
  let tsInWindow = $derived(tsRes.afterAbat >= 800 && tsRes.afterAbat <= 2500);

  // 10. Malus CO2
  const malusX = (g: number) => X0 + ((Math.max(100, Math.min(200, g)) - 100) / 100) * (X1 - X0);
  const malusY = (eur: number) => Y1 - (Math.min(82000, Math.max(0, eur)) / 84000) * (Y1 - Y0);
  const malusPts = Array.from({ length: 101 }, (_, i) => {
    const g = 100 + i;
    return `${malusX(g).toFixed(1)},${malusY(calcMalusCIBS2026(g, 1200, 0, false).malusCO2).toFixed(1)}`;
  }).join(' ');
  const malusArea = `${X0},${Y1} ${malusPts} ${X1},${Y1}`;

  // --- Grouped Navigation ---
  const groupLabels: Record<Locale, Record<CatGroup, string>> = {
    fr: {
      PARTICULIERS: 'Revenus, salaires & épargne',
      PATRIMOINE: 'Immobilier, famille & patrimoine',
      ENTREPRISES: 'Dirigeants, sociétés & indépendants',
      CIBS_LPF: 'Automobile & procédures fiscales',
    },
    en: {
      PARTICULIERS: 'Income, Salary & Savings',
      PATRIMOINE: 'Property, Family & Wealth',
      ENTREPRISES: 'Founders, Companies & Freelancers',
      CIBS_LPF: 'Vehicles & Tax Procedures',
    },
    de: {
      PARTICULIERS: 'Einkommen, Gehalt & Sparen',
      PATRIMOINE: 'Immobilien, Familie & Vermögen',
      ENTREPRISES: 'Gründer, Unternehmen & Selbstständige',
      CIBS_LPF: 'Fahrzeuge & Steuerverfahren',
    },
    es: {
      PARTICULIERS: 'Ingresos, salarios y ahorro',
      PATRIMOINE: 'Inmuebles, familia y patrimonio',
      ENTREPRISES: 'Fundadores, empresas y autónomos',
      CIBS_LPF: 'Automóvil y procedimientos fiscales',
    },
  };

  // 11. Donation Art. 669 age-cliff curve (25 -> 95 years)
  const donX = (age: number) => X0 + ((Math.max(25, Math.min(95, age)) - 25) / 70) * (X1 - X0);
  let donMaxTax = $derived(Math.max(10000, calcDonationDemembrement2026(donVal, 95, donKids).taxTotalNP * 1.12));
  const donY = (eur: number, maxE: number) => Y1 - (Math.min(maxE, Math.max(0, eur)) / maxE) * (Y1 - Y0);
  let donPts = $derived.by(() => {
    const maxE = donMaxTax;
    return Array.from({ length: 71 }, (_, i) => {
      const a = 25 + i;
      return `${donX(a).toFixed(1)},${donY(calcDonationDemembrement2026(donVal, a, donKids).taxTotalNP, maxE).toFixed(1)}`;
    }).join(' ');
  });

  // 12. CFE step-cliff chart (0 -> 600k €)
  const cfeX = (ca: number) => X0 + (Math.max(0, Math.min(600000, ca)) / 600000) * (X1 - X0);
  const cfeY = (base: number) => Y1 - (Math.min(8200, Math.max(0, base)) / 8200) * (Y1 - Y0);
  const cfeStepPts = (
    [[0, 0], [5000, 0], [5001, 597], [10000, 597], [10001, 1194], [32600, 1194], [32601, 2509],
     [100000, 2509], [100001, 4183], [250000, 4183], [250001, 5974], [500000, 5974], [500001, 7769], [600000, 7769]] as [number, number][]
  ).map(([c, b]) => `${cfeX(c).toFixed(1)},${cfeY(b).toFixed(1)}`).join(' ');

  // 13. Salaire Brut -> Superbrut & RGDU 3xSMIC cliff (20k -> 80k €)
  const salX = (b: number) => X0 + ((Math.max(20000, Math.min(80000, b)) - 20000) / 60000) * (X1 - X0);
  const salY = (sb: number) => Y1 - ((Math.max(18000, Math.min(120000, sb)) - 18000) / 102000) * (Y1 - Y0);
  let salPts = $derived.by(() => {
    const pts: [number, number][] = [];
    for (let b = 20000; b <= 80000; b += 1500) {
      pts.push([b, calcSalaireBrutNet2026(b, salCadre, salEff50, salSit).superbrutEuros]);
    }
    pts.push([65628, calcSalaireBrutNet2026(65628, salCadre, salEff50, salSit).superbrutEuros]);
    pts.push([65629, calcSalaireBrutNet2026(65629, salCadre, salEff50, salSit).superbrutEuros]);
    pts.sort((a, b) => a[0] - b[0]);
    return pts.map(([b, sb]) => `${salX(b).toFixed(1)},${salY(sb).toFixed(1)}`).join(' ');
  });

  const switcherCopy: Record<Locale, { back: string; switchLbl: string; sharePng: string; cockpit: string }> = {
    fr: { back: '← Tous les simulateurs', switchLbl: 'Changer de simulateur\u202f:', sharePng: 'Partager / PNG', cockpit: 'Mon bilan complet 2026 →' },
    en: { back: '← All simulators', switchLbl: 'Switch simulator:', sharePng: 'Share / PNG', cockpit: 'Full 2026 assessment →' },
    de: { back: '← Alle Simulatoren', switchLbl: 'Simulator wechseln:', sharePng: 'Teilen / PNG', cockpit: 'Steuerbilanz 2026 →' },
    es: { back: '← Todos los simuladores', switchLbl: 'Cambiar simulador:', sharePng: 'Compartir / PNG', cockpit: 'Mi balance 2026 →' },
  };
  let sw = $derived(switcherCopy[lang]);

  let simShareUrl = $derived.by(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://impots.dev';
    const url = new URL(simPagePath(active, lang), origin);
    for (const [k, v] of Object.entries(getActiveParams())) {
      url.searchParams.set(k, v);
    }
    return url.toString();
  });

  let simCardSpec = $derived.by((): SocialCardSpec => {
    const isEn = lang === 'en';
    const baseTitle = su.tabs[active].label;
    const tag = su.tabs[active].tag;
    const footerRight = `impots.dev${simPagePath(active, lang)}`;
    const footerLeft = isEn ? 'Verified Lean 4 · 2026 French Tax Law' : 'Vérifié Lean 4 · Barèmes officiels 2026';

    switch (active) {
      case 'SALAIRE':
        return {
          kicker: 'CSS L241-13 · RGDU 2026',
          title: isEn ? `Gross ${fmtEur(salBrut, lang, 0)} → Net Salary 2026` : `Salaire ${fmtEur(salBrut, lang, 0)} brut → Net 2026`,
          subtitle: isEn ? 'Exact take-home pay, income tax & employer Superbrut cost' : 'Net en poche, impôt sur le revenu & coût total employeur (Superbrut)',
          metrics: [
            { label: isEn ? 'Net after IR / month' : 'Net après IR / mois', value: fmtEur(salRes.netMensuelApresIR, lang, 0), tone: 'good' },
            { label: isEn ? 'Net before IR / yr' : 'Net avant IR / an', value: fmtEur(salRes.netAvantIREuros, lang, 0), tone: 'default' },
            { label: isEn ? 'Employer Superbrut' : 'Coût employeur', value: fmtEur(salRes.superbrutEuros, lang, 0), tone: salRes.above3Smic ? 'alert' : 'blue' },
            { label: isEn ? 'Income tax (IR)' : 'IR estimé / an', value: fmtEur(salRes.irEuros, lang, 0), tone: 'default' },
          ],
          footerLeft,
          footerRight,
        };
      case 'IR':
        return {
          kicker: 'CGI ART. 197 · IR 2026',
          title: isEn ? `French Income Tax 2026 — ${fmtEur(irR, lang, 0)}` : `Impôt sur le revenu 2026 — ${fmtEur(irR, lang, 0)}`,
          subtitle: isEn ? 'Brackets, décote, overseas relief & CEHR' : 'Barème progressif, décote, DOM & CEHR',
          metrics: [
            { label: isEn ? 'Total IR 2026' : 'Impôt total', value: fmtEur(irRes.totalCents / 100, lang, 0), tone: 'blue' },
            { label: isEn ? 'Effective rate' : 'Taux moyen', value: `${irEffRate.toFixed(1)}\u202f%`, tone: 'default' },
            { label: isEn ? 'Local marginal rate' : 'Taux marginal local', value: `${irMtr.toFixed(1)}\u202f%`, tone: irMtr > 40 ? 'alert' : 'default' },
            { label: isEn ? 'Net after IR' : 'Net après IR', value: fmtEur(Math.max(0, irR - irRes.totalCents / 100), lang, 0), tone: 'good' },
          ],
          footerLeft,
          footerRight,
        };
      case 'CDHR':
        return {
          kicker: 'CGI ART. 224 · LFSS 2026',
          title: isEn ? `CDHR 20% Minimum Tax — ${fmtEur(cdhrR, lang, 0)}` : `Contribution CDHR 20 % — ${fmtEur(cdhrR, lang, 0)}`,
          subtitle: isEn ? 'Proven 101.1% combined marginal plateau (82.5% + 18.6% PS)' : 'Plateau marginal confiscatoire prouvé à 101,1 %',
          metrics: [
            { label: isEn ? 'Total tax' : 'Impôt total', value: fmtEur(cdhrRes.totalEuros, lang, 0), tone: 'default' },
            { label: 'CDHR Art. 224', value: fmtEur(cdhrRes.cdhrEuros, lang, 0), tone: cdhrRes.cdhrEuros > 0 ? 'alert' : 'good' },
            { label: isEn ? 'Local marginal rate' : 'Taux marginal local', value: `${cdhrMtr.toFixed(1)}\u202f%`, tone: cdhrMtr >= 90 ? 'alert' : 'blue' },
            { label: isEn ? 'Net after tax' : 'Net après impôt', value: fmtEur(Math.max(0, cdhrR - cdhrRes.totalEuros), lang, 0), tone: 'good' },
          ],
          footerLeft,
          footerRight,
        };
      case 'DMTO':
        return {
          kicker: 'CGI ART. 1594 D · LF 2025/2026',
          title: isEn ? `Notary Fees 2026 — ${fmtEur(dmtoPrix, lang, 0)}` : `Frais de Notaire 2026 — ${fmtEur(dmtoPrix, lang, 0)}`,
          subtitle: isEn ? 'Transfer duties (DMTO), notary fees & VEFA comparison' : 'Droits de mutation (DMTO), émoluments & comparaison neuf VEFA',
          metrics: [
            { label: isEn ? 'Total closing fees' : 'Total frais de notaire', value: fmtEur(dmtoRes.totalEuros, lang, 0), tone: 'blue' },
            { label: isEn ? '% of price' : '% du prix', value: `${dmtoRes.totalPct.toFixed(2)}\u202f%`, tone: 'default' },
            { label: isEn ? 'DMTO tax' : 'Droits DMTO', value: fmtEur(dmtoRes.dmtoEuros, lang, 0), tone: 'default' },
            { label: isEn ? 'New build (VEFA)' : 'Équivalent neuf VEFA', value: fmtEur(dmtoNeufCmp.totalEuros, lang, 0), tone: 'good' },
          ],
          footerLeft,
          footerRight,
        };
      case 'SUCC':
        return {
          kicker: 'CGI ART. 777 & 779 · SUCCESSION 2026',
          title: isEn ? `Inheritance Tax 2026 — ${fmtEur(succPart, lang, 0)}` : `Droits de Succession 2026 — ${fmtEur(succPart, lang, 0)}`,
          subtitle: isEn ? 'Statutory allowances & progressive brackets' : 'Abattements légaux et barème progressif',
          metrics: [
            { label: isEn ? 'Inheritance tax' : 'Droits de succession', value: fmtEur(succRes.taxEuros, lang, 0), tone: succRes.taxEuros > 0 ? 'alert' : 'good' },
            { label: isEn ? 'Effective rate' : 'Taux moyen', value: `${succEffRate.toFixed(1)}\u202f%`, tone: 'blue' },
            { label: isEn ? 'Allowance' : 'Abattement', value: fmtEur(succRes.abattement, lang, 0), tone: 'default' },
            { label: isEn ? 'Net inherited' : 'Net transmis', value: fmtEur(Math.max(0, succPart - succRes.taxEuros), lang, 0), tone: 'good' },
          ],
          footerLeft,
          footerRight,
        };
      default:
        return {
          kicker: `SIMULATEUR 2026 · ${active}`,
          title: `${baseTitle} (${tag})`,
          subtitle: isEn ? 'Exact 2026 French tax simulator formally verified in Lean 4' : 'Simulateur fiscal français 2026 vérifié mathématiquement en Lean 4',
          metrics: [
            { label: isEn ? 'Domain' : 'Domaine', value: active, tone: 'blue' },
            { label: isEn ? 'Key highlight' : 'Repère clé', value: tag, tone: 'alert' },
            { label: isEn ? 'Privacy' : 'Confidentialité', value: isEn ? '100% local' : '100 % local', tone: 'good' },
          ],
          footerLeft,
          footerRight,
        };
    }
  });

  const groups: { id: CatGroup; items: SimDomain[] }[] = [
    { id: 'PARTICULIERS', items: ['SALAIRE', 'IR', 'NICHES', 'PER', 'PFU', 'CRYPTO', 'BSPCE', 'CDHR'] },
    { id: 'PATRIMOINE', items: ['DMTO', 'LMNP', 'SUCC', 'AV', 'DON', 'PV', 'IFI'] },
    { id: 'ENTREPRISES', items: ['DIR', 'IS', 'MICRO', 'TVA', 'CFE', 'TS'] },
    { id: 'CIBS_LPF', items: ['MALUS', 'LPF'] },
  ];

  const allSimIds: SimDomain[] = groups.flatMap((g) => g.items);

  let proofHref = $derived(`/lean/Rules/${PROOF_FILE[active]}`);

  function getActiveParams(): Record<string, string> {
    switch (active) {
      case 'CDHR': return { r: String(cdhrR), c: cdhrCouple ? '1' : '0', k: String(cdhrChildren) };
      case 'IR': return { r: String(irR), s: irSit, d: irDom, fp: irFraisPro ? '1' : '0' };
      case 'SALAIRE': return { b: String(salBrut), cad: salCadre ? '1' : '0', e50: salEff50 ? '1' : '0', s: salSit };
      case 'NICHES': return { dd: String(nichDepDom), ne: String(nichNbEnf), dg: String(nichDepGarde), ng: String(nichNbGarde), au: String(nichAutres), col: String(nichColuche), gen: String(nichGen), rni: String(nichRni), om: nichOm ? '1' : '0' };
      case 'PFU': return { div: String(pfuDiv), tmi: String(pfuTmi) };
      case 'CRYPTO': return { ces: String(crCess), acq: String(crAcq), val: String(crVal), tmi: String(crTmi) };
      case 'IFI': return { p: String(ifiP) };
      case 'DMTO': return { px: String(dmtoPrix), reg: dmtoReg };
      case 'PV': return { g: String(pvGain), y: String(pvYears), am: String(pvAmortLMNP) };
      case 'LMNP': return { t: lmnpType, l: String(lmnpLoyers), ch: String(lmnpCharges), am: String(lmnpAmort), tmi: String(lmnpTmi), ren: lmnpRenov ? '1' : '0' };
      case 'AV': return { pr: String(avPrimes), g: String(avGains), ab: String(avAbat779) };
      case 'SUCC': return { p: String(succPart), l: succLien };
      case 'DIR': return { b: String(dirBudget), cap: String(dirCap), s: dirSit };
      case 'IS': return { ben: String(isBenef), ca: String(isCa) };
      case 'MICRO': return { ca: String(microCa), act: microAct };
      case 'TVA': return { a: String(tvaAmount), r: tvaRate, m: tvaMode, ach: String(tvaAchat) };
      case 'TS': return { rem: String(tsRem), nb: String(tsNb), z: tsZone, as: tsAssoc ? '1' : '0' };
      case 'MALUS': return { co2: String(malusCo2), kg: String(malusKg), enf: String(malusEnf), ev: malusEv ? '1' : '0' };
      case 'LPF': return { yr: String(lpfAnnee), imp: lpfImp, circ: lpfCirc, mode: lpfMode, d: String(lpfDroits), m: String(lpfMois) };
      case 'DON': return { v: String(donVal), age: String(donAge), k: String(donKids) };
      case 'PER': return { rev: String(perRev), v: String(perVerse), car: String(perCarry), ti: String(perTmiIn), to: String(perTmiOut) };
      case 'BSPCE': return { m: bspceMode, g: String(bspceGain), y: String(bspceYears), tmi: String(bspceTmi) };
      case 'CFE': return { ca: String(cfeCa), r: String(cfeRate) };
    }
  }

  function applyParamsFromUrl(sp: URLSearchParams, dom: SimDomain) {
    const num = (k: string, fallback: number) => {
      const v = sp.get(k);
      if (v === null || v === '') return fallback;
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    };
    const bool = (k: string, fallback: boolean) => {
      const v = sp.get(k);
      if (v === null) return fallback;
      return v === '1' || v === 'true';
    };
    switch (dom) {
      case 'CDHR': cdhrR = num('r', cdhrR); cdhrCouple = bool('c', cdhrCouple); cdhrChildren = num('k', cdhrChildren); break;
      case 'IR': irR = num('r', irR); irSit = (sp.get('s') as SitIR) || irSit; irDom = (sp.get('d') as DomIR) || irDom; irFraisPro = bool('fp', irFraisPro); break;
      case 'SALAIRE': salBrut = num('b', salBrut); salCadre = bool('cad', salCadre); salEff50 = bool('e50', salEff50); salSit = (sp.get('s') as SitIR) || salSit; break;
      case 'NICHES':
        nichDepDom = num('dd', nichDepDom); nichNbEnf = num('ne', nichNbEnf); nichDepGarde = num('dg', nichDepGarde);
        nichNbGarde = num('ng', nichNbGarde); nichAutres = num('au', nichAutres); nichColuche = num('col', nichColuche);
        nichGen = num('gen', nichGen); nichRni = num('rni', nichRni); nichOm = bool('om', nichOm);
        break;
      case 'PFU': pfuDiv = num('div', pfuDiv); pfuTmi = num('tmi', pfuTmi); break;
      case 'CRYPTO': crCess = num('ces', crCess); crAcq = num('acq', crAcq); crVal = num('val', crVal); crTmi = num('tmi', crTmi); break;
      case 'IFI': ifiP = num('p', ifiP); break;
      case 'DMTO': dmtoPrix = num('px', dmtoPrix); dmtoReg = (sp.get('reg') as RegimeDMTO) || dmtoReg; break;
      case 'PV': pvGain = num('g', pvGain); pvYears = num('y', pvYears); pvAmortLMNP = num('am', pvAmortLMNP); break;
      case 'LMNP': lmnpType = (sp.get('t') as TypeLoc) || lmnpType; lmnpLoyers = num('l', lmnpLoyers); lmnpCharges = num('ch', lmnpCharges); lmnpAmort = num('am', lmnpAmort); lmnpTmi = num('tmi', lmnpTmi); lmnpRenov = bool('ren', lmnpRenov); break;
      case 'AV': avPrimes = num('pr', avPrimes); avGains = num('g', avGains); avAbat779 = num('ab', avAbat779); break;
      case 'SUCC': succPart = num('p', succPart); succLien = (sp.get('l') as typeof succLien) || succLien; break;
      case 'DIR': dirBudget = num('b', dirBudget); dirCap = num('cap', dirCap); dirSit = (sp.get('s') as SitIR) || dirSit; break;
      case 'IS': isBenef = num('ben', isBenef); isCa = num('ca', isCa); break;
      case 'MICRO': microCa = num('ca', microCa); microAct = (sp.get('act') as typeof microAct) || microAct; break;
      case 'TVA': tvaAmount = num('a', tvaAmount); tvaRate = (sp.get('r') as TauxTVAKey) || tvaRate; tvaMode = (sp.get('m') as typeof tvaMode) || tvaMode; tvaAchat = num('ach', tvaAchat); break;
      case 'TS': tsRem = num('rem', tsRem); tsNb = num('nb', tsNb); tsZone = (sp.get('z') as ZoneTS) || tsZone; tsAssoc = bool('as', tsAssoc); break;
      case 'MALUS': malusCo2 = num('co2', malusCo2); malusKg = num('kg', malusKg); malusEnf = num('enf', malusEnf); malusEv = bool('ev', malusEv); break;
      case 'LPF': lpfAnnee = num('yr', lpfAnnee); lpfImp = (sp.get('imp') as ImpotLPF) || lpfImp; lpfCirc = (sp.get('circ') as CircLPF) || lpfCirc; lpfMode = (sp.get('mode') as ModeLPF) || lpfMode; lpfDroits = num('d', lpfDroits); lpfMois = num('m', lpfMois); break;
      case 'DON': donVal = num('v', donVal); donAge = num('age', donAge); donKids = num('k', donKids); break;
      case 'PER': perRev = num('rev', perRev); perVerse = num('v', perVerse); perCarry = num('car', perCarry); perTmiIn = num('ti', perTmiIn); perTmiOut = num('to', perTmiOut); break;
      case 'BSPCE': bspceMode = (sp.get('m') as typeof bspceMode) || bspceMode; bspceGain = num('g', bspceGain); bspceYears = num('y', bspceYears); bspceTmi = num('tmi', bspceTmi); break;
      case 'CFE': cfeCa = num('ca', cfeCa); cfeRate = num('r', cfeRate); break;
    }
  }

  async function copyShareLink() {
    if (typeof window === 'undefined') return;
    const url = new URL(simPagePath(active, lang), window.location.origin);
    for (const [k, v] of Object.entries(getActiveParams())) {
      url.searchParams.set(k, v);
    }
    const str = url.toString();
    try {
      await navigator.clipboard.writeText(str);
    } catch {
      window.history.replaceState(null, '', url.pathname + url.search);
    }
    copiedLink = true;
    setTimeout(() => { copiedLink = false; }, 2200);
  }

  function selectSim(id: SimDomain) {
    if (standalone && typeof window !== 'undefined' && id !== active) {
      window.location.href = simPagePath(id, lang);
      return;
    }
    active = id;
    if (mounted && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('sim', id);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  onMount(() => {
    const sp = new URLSearchParams(window.location.search);
    const sim = sp.get('sim')?.toUpperCase() as SimDomain | undefined;
    if (!standalone && sim && allSimIds.includes(sim)) active = sim;
    applyParamsFromUrl(sp, active);
    mounted = true;
  });
</script>

<!-- Clean Top Simulator Switcher Bar (replaces busy left sidebar) -->
<div class="sim-switcher-bar">
  <a href={localePath(lang, '/simulateurs')} class="sim-back-link">{sw.back}</a>
  <div class="sim-switcher-right">
    <label class="sim-switcher-field">
      <span class="sim-switcher-lbl">{sw.switchLbl}</span>
      <select
        class="sim-switcher-select"
        aria-label={su.selectAria}
        value={active}
        onchange={(e) => selectSim((e.currentTarget as HTMLSelectElement).value as SimDomain)}
      >
        {#each groups as g}
          <optgroup label={groupLabels[lang][g.id]}>
            {#each g.items as id}
              <option value={id}>{su.tabs[id].label} · {su.tabs[id].tag}</option>
            {/each}
          </optgroup>
        {/each}
      </select>
    </label>
    <button type="button" class="sim-share-pill" onclick={() => { simShareOpen = true; }}>
      {sw.sharePng}
    </button>
    <a href={localePath(lang, '/cockpit')} class="sim-cockpit-pill">{sw.cockpit}</a>
  </div>
</div>

<div class="sim-single-wrap">
  {#if activeBenchmarkBar}
    <div class="sim-bench-strip">
      <div class="sim-bench-main">
        <div class="sim-bench-top">
          <span class="sim-bench-badge">{activeBenchmarkBar.badge}</span>
          <strong class="sim-bench-tier">{activeBenchmarkBar.tier}</strong>
        </div>
        <span class="sim-bench-detail">{activeBenchmarkBar.detail}</span>
      </div>
      <div class="sim-bench-right">
        <div class="sim-bench-bar" aria-hidden="true">
          <div class="sim-bench-fill" style={`width:${activeBenchmarkBar.pct}%;`}></div>
          <span class="sim-bench-med" style="left:50%;"></span>
        </div>
        <a href={localePath(lang, '/reperes')} class="sim-bench-link">
          {lang === 'en' ? 'Deciles & poverty/wealth →' : 'Déciles, médiane & richesse →'}
        </a>
      </div>
    </div>
  {/if}

  <!-- Spacious Full-Width Simulator Stage -->
  <section class="sim-stage" aria-live="polite">
    {#if active === 'CDHR'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.cdhr.badge}</span>
          <h2>{su.cdhr.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { cdhrCouple = false; cdhrR = 250000; }}>{ex.cdhr.p1}</button>
        <button type="button" class="pill" onclick={() => { cdhrCouple = false; cdhrR = 298000; }}>{ex.cdhr.p2}</button>
        <button type="button" class="pill" onclick={() => { cdhrCouple = false; cdhrR = 310000; }}>{ex.cdhr.p3}</button>
        <button type="button" class="pill" onclick={() => { cdhrCouple = false; cdhrR = 330000; }}>{ex.cdhr.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="cdhr-r">
            <span>{su.common.income}</span>
            <span class="sim-field-val">{fmtEur(cdhrR, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min={cdhrMin} max={cdhrMax} step="1000" bind:value={cdhrR} aria-label={su.common.income} />
            <input id="cdhr-r" type="number" bind:value={cdhrR} step="1000" />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-check">
            <input type="checkbox" checked={cdhrCouple} onchange={(e) => toggleCdhrCouple((e.currentTarget as HTMLInputElement).checked)} />
            {su.common.couple} ({cdhrCouple ? '500k–660k €' : '250k–330k €'})
          </label>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="cdhr-kids">{n4.children}</label>
          <input id="cdhr-kids" type="number" min="0" max="10" bind:value={cdhrChildren} />
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(cdhrRes.totalEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.totalTax} ({cdhrEffRate.toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {cdhrRes.cdhrEuros > 0 ? 'is-alert' : ''}">{fmtEur(cdhrRes.cdhrEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">CDHR Art. 224</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {cdhrMtr >= 90 ? 'is-alert' : ''}">{cdhrMtr.toFixed(1)}%</div>
          <div class="sim-metric-lbl">{tc.localMtr}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(Math.max(0, cdhrR - cdhrRes.totalEuros), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.netAfterTax}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.cdhr.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.cdhr.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, cdhrMin, cdhrMax, 1000, (v) => (cdhrR = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, cdhrMin, cdhrMax, 1000, (v) => (cdhrR = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <defs>
            <linearGradient id="g-cdhr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--red)" stop-opacity="0.16" />
              <stop offset="100%" stop-color="var(--red)" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <line x1={X0} y1={cdhrY(31.4)} x2={X1} y2={cdhrY(31.4)} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <line x1={X0} y1={cdhrY(101.1)} x2={X1} y2={cdhrY(101.1)} stroke="rgba(225,0,15,0.35)" stroke-dasharray="3 4" />
          <polygon points={cdhrArea} fill="url(#g-cdhr)" />
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={cdhrPts} />
          <line x1={cdhrX(cdhrR, cdhrMin, cdhrMax)} y1={Y0} x2={cdhrX(cdhrR, cdhrMin, cdhrMax)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={cdhrX(cdhrR, cdhrMin, cdhrMax)} cy={cdhrY(cdhrMtr)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          <text x="6" y={cdhrY(31.4) + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">31.4%</text>
          <text x="4" y={cdhrY(101.1) + 4} fill="var(--red)" font-size="10.5" font-weight="700" font-family="var(--mono)">101.1%</text>
          <text x="68" y="34" fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">{cdhrCouple ? su.cdhr.plateauCouple : su.cdhr.plateauSingle}</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(cdhrMin / 1000)}k €</text>
          <text x={cdhrX(cdhrP1, cdhrMin, cdhrMax) - 18} y="220" fill="var(--amber)" font-size="11" font-weight="600" font-family="var(--mono)">{Math.round(cdhrP1 / 1000)}k €</text>
          <text x={cdhrX(cdhrP2, cdhrMin, cdhrMax) - 14} y="220" fill="var(--amber)" font-size="11" font-weight="600" font-family="var(--mono)">{Math.round(cdhrP2 / 1000)}k €</text>
          <text x={X1 - 36} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(cdhrMax / 1000)}k €</text>
        </svg>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.cdhr.pfuIr}</span><span class="sim-breakdown-v">{fmtEur(cdhrRes.pfuIREuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.cdhr.ps}</span><span class="sim-breakdown-v">{fmtEur(cdhrRes.psEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.cdhr.cehr}</span><span class="sim-breakdown-v">{fmtEur(cdhrRes.cehrEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.cdhr.cdhrDue}</span><span class="sim-breakdown-v {cdhrRes.cdhrEuros > 0 ? 'is-alert' : ''}">{fmtEur(cdhrRes.cdhrEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{ex.totalTax}</span><span class="sim-breakdown-v">{fmtEur(cdhrRes.totalEuros, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem cdhr_pfu_combined_marginal_101_1pct_celib (R : Nat) (hlo : 298000 ≤ R) (hhi : R &lt; 330000) :
    totalTaxPurePFUWithCDHRTT .celibataire (R + 1) - totalTaxPurePFUWithCDHRTT .celibataire R = 10110</pre>
      </div>

    {:else if active === 'IR'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.ir.badge}</span>
          <h2>{su.ir.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { irWideRange = false; irSit = 'celib'; irDom = 'metro'; irR = 29585; }}>{ex.ir.p1}</button>
        <button type="button" class="pill" onclick={() => { irWideRange = false; irSit = 'couple'; irDom = 'metro'; irR = 45000; }}>{ex.ir.p2}</button>
        <button type="button" class="pill" onclick={() => { irWideRange = true; irSit = 'celib'; irDom = 'metro'; irR = 260000; }}>{ex.ir.p3}</button>
        <button type="button" class="pill" class:active={!irWideRange} onclick={() => { irWideRange = false; if (irR > 42000 && irSit === 'celib') irR = 29585; }}>{su.ir.zoomDecote}</button>
        <button type="button" class="pill" class:active={irWideRange} onclick={() => { irWideRange = true; if (irR < 50000) irR = 260000; }}>{su.ir.zoomCehr}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="ir-r">
            <span>{su.common.income}</span>
            <span class="sim-field-val">{fmtEur(irR, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min={irMin} max={irMax} step={irWideRange ? 1000 : 10} bind:value={irR} aria-label={su.common.income} />
            <input id="ir-r" type="number" bind:value={irR} step={irWideRange ? 1000 : 10} />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="ir-sit">{ex.fields.household}</label>
          <select id="ir-sit" bind:value={irSit}>
            <option value="celib">{su.common.part1}</option>
            <option value="celib1">{n4.part15}</option>
            <option value="isole1">{su.common.partIsole}</option>
            <option value="couple">{su.common.part2}</option>
            <option value="couple1">{n4.part25}</option>
            <option value="couple2">{su.common.part3}</option>
            <option value="couple3">{n4.part4}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="ir-dom">{ex.fields.territory}</label>
          <select id="ir-dom" bind:value={irDom}>
            <option value="metro">{su.common.metro}</option>
            <option value="dom30">{su.common.dom30}</option>
            <option value="dom40">{su.common.dom40}</option>
          </select>
        </div>
        <div class="sim-field is-wide">
          <label class="sim-check"><input type="checkbox" bind:checked={irFraisPro} /> {n4.fraisPro10}{irFraisPro ? ` (−${fmtEur(irRes.fraisProDeduction, lang, 0)} → RNI ${fmtEur(irRes.rni, lang, 0)})` : ''}</label>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(irRes.totalCents / 100, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.totalTax} ({irEffRate.toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {irMtr > 40 ? 'is-alert' : ''}">{irMtr.toFixed(2)}%</div>
          <div class="sim-metric-lbl">{tc.localMtr}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(irRes.cehrCents / 100, lang, 2)}</div>
          <div class="sim-metric-lbl">CEHR</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(Math.max(0, irR - irRes.totalCents / 100), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.netAfterTax}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.ir.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.ir.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, irMin, irMax, irWideRange ? 1000 : 10, (v) => (irR = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, irMin, irMax, irWideRange ? 1000 : 10, (v) => (irR = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <defs>
            <linearGradient id="g-ir" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--blue)" stop-opacity="0.16" />
              <stop offset="100%" stop-color="var(--blue)" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <line x1={X0} y1={irY(11)} x2={X1} y2={irY(11)} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <line x1={X0} y1={irY(30)} x2={X1} y2={irY(30)} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <line x1={X0} y1={irY(45)} x2={X1} y2={irY(45)} stroke="rgba(225,0,15,0.35)" stroke-dasharray="3 4" />
          <polygon points={irArea} fill="url(#g-ir)" />
          <polyline fill="none" stroke="var(--blue)" stroke-width="2.4" points={irPts} />
          {#if !irWideRange && irSit === 'celib' && irDom === 'metro'}
            <circle cx={irX(29580, irMin, irMax)} cy={irY(43.53)} r="4.5" fill="var(--red)" />
            <text x={irX(29580, irMin, irMax) + 10} y={irY(43.53) + 4} fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">{su.ir.spikeNote}</text>
          {/if}
          <line x1={irX(irR, irMin, irMax)} y1={Y0} x2={irX(irR, irMin, irMax)} y2={Y1} stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={irX(irR, irMin, irMax)} cy={irY(irMtr)} r="5.5" fill="var(--amber)" stroke="#fff" stroke-width="2" />
          <text x="12" y={irY(11) + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">11%</text>
          <text x="12" y={irY(30) + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">30%</text>
          <text x="12" y={irY(45) + 4} fill="var(--red)" font-size="11" font-family="var(--mono)">45%</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(irMin / 1000)}k €</text>
          <text x="346" y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round((irMin + irMax) / 2000)}k €</text>
          <text x={X1 - 36} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(irMax / 1000)}k €</text>
        </svg>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ir.brutAfterQf}</span><span class="sim-breakdown-v">{fmtEur((irRes.irCents + irRes.decCents + irRes.domRedCents) / 100, lang, 2)}</span></div>
        {#if irRes.domRedCents > 0}
          <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ir.domRed}</span><span class="sim-breakdown-v is-good">−{fmtEur(irRes.domRedCents / 100, lang, 2)}</span></div>
        {/if}
        {#if irRes.decCents > 0}
          <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ir.decote}</span><span class="sim-breakdown-v is-good">−{fmtEur(irRes.decCents / 100, lang, 2)}</span></div>
        {/if}
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ir.irNet}</span><span class="sim-breakdown-v">{fmtEur(irRes.irCents / 100, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ir.cehr}</span><span class="sim-breakdown-v">{fmtEur(irRes.cehrCents / 100, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{ex.totalTax}</span><span class="sim-breakdown-v">{fmtEur(irRes.totalCents / 100, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem cgi197_2026_decote_bracket_collision_43pct :
    impotNetCentimes cgi197_2026 .celibataire 29594 4 - impotNetCentimes cgi197_2026 .celibataire 29579 4 ≥ 650 := by decide</pre>
      </div>

    {:else if active === 'PFU'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">CGI Art. 200 A · Art. 158 3-2°</span>
          <h2>{su.pfu.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { pfuDiv = 10000; pfuTmi = 11; }}>{ex.pfu.p1}</button>
        <button type="button" class="pill" onclick={() => { pfuDiv = 10000; pfuTmi = 30; }}>{ex.pfu.p2}</button>
        <button type="button" class="pill" onclick={() => { pfuDiv = 50000; pfuTmi = 41; }}>{ex.pfu.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="pfu-div">
            <span>{su.pfu.dividend}</span>
            <span class="sim-field-val">{fmtEur(pfuDiv, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="1000" max="150000" step="500" bind:value={pfuDiv} aria-label={su.pfu.dividend} />
            <input id="pfu-div" type="number" bind:value={pfuDiv} step="500" />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pfu-tmi">{su.common.tmi}</label>
          <select id="pfu-tmi" bind:value={pfuTmi}>
            <option value={0}>{su.common.tmi} 0%</option>
            <option value={11}>{su.common.tmi} 11%</option>
            <option value={30}>{su.common.tmi} 30%</option>
            <option value={41}>{su.common.tmi} 41%</option>
            <option value={45}>{su.common.tmi} 45%</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(pfuCompare.pfuTotal, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.common.flatTax}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(pfuCompare.baremeTotal, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.pfu.baremeLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{pfuCompare.winnerIsBar ? su.common.progressive : su.common.flatTax}</div>
          <div class="sim-metric-lbl">{su.common.optimal} (−{fmtEur(pfuCompare.savings, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(pfuDiv - Math.min(pfuCompare.pfuTotal, pfuCompare.baremeTotal), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.pfu.netPocket}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.pfu.chartTitle}</div>
        {#each pfuCompare.allTmi as row}
          {@const maxV = Math.max(pfuCompare.allTmi[4].bar, pfuCompare.pfuTotal, 1)}
          <div class="sim-bar-row" class:is-best={row.tmi === pfuTmi}>
            <div class="sim-bar-lbl">{su.common.tmi} {row.tmi}% {row.tmi === pfuTmi ? '←' : ''}</div>
            <div class="sim-bar-track">
              <div class="sim-bar-fill {row.barWins ? 'is-good' : 'is-alert'}" style={`width:${(row.bar / maxV) * 100}%`}></div>
            </div>
            <div class="sim-bar-num">{fmtEur(row.bar, lang, 0)} ({((row.bar / Math.max(1, pfuDiv)) * 100).toFixed(1)}%)</div>
          </div>
        {/each}
        <div class="sim-bar-row is-best">
          <div class="sim-bar-lbl">{su.common.flatTax} (réf.)</div>
          <div class="sim-bar-track">
            <div class="sim-bar-fill is-blue" style={`width:${(pfuCompare.pfuTotal / Math.max(pfuCompare.allTmi[4].bar, pfuCompare.pfuTotal, 1)) * 100}%`}></div>
          </div>
          <div class="sim-bar-num">{fmtEur(pfuCompare.pfuTotal, lang, 0)} (31.4%)</div>
        </div>
        <p class="muted" style="font-size:var(--text-xs); margin:6px 0 0;">{ex.pfu.tippingNote}</p>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pfu.baseNet}</span><span class="sim-breakdown-v">{fmtEur(pfuDiv * 0.532, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pfu.irBar} ({pfuTmi}%)</span><span class="sim-breakdown-v">{fmtEur(pfuCompare.baremeIR, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pfu.ps}</span><span class="sim-breakdown-v">{fmtEur(pfuCompare.baremePS, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{ex.savings} ({pfuCompare.winnerIsBar ? su.common.progressive : su.common.flatTax})</span><span class="sim-breakdown-v is-good">{fmtEur(pfuCompare.savings, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem dividende_base_nette_53_2pct : baseNetteDividendePermille = 532 := by decide</pre>
      </div>

    {:else if active === 'CRYPTO'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.crypto.badge}</span>
          <h2>{su.crypto.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { crCess = 305; crAcq = 30; crVal = 305; }}>{ex.crypto.p1}</button>
        <button type="button" class="pill" onclick={() => { crCess = 306; crAcq = 30; crVal = 306; }}>{ex.crypto.p2}</button>
        <button type="button" class="pill" onclick={() => { crCess = 10000; crAcq = 4000; crVal = 25000; }}>{ex.crypto.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="cr-cess">{su.crypto.cession}</label>
          <input id="cr-cess" type="number" bind:value={crCess} step="1" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="cr-acq">{su.crypto.acq}</label>
          <input id="cr-acq" type="number" bind:value={crAcq} step="10" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="cr-val">{su.crypto.portfolio}</label>
          <input id="cr-val" type="number" bind:value={crVal} step="10" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="cr-tmi">{su.common.tmi}</label>
          <select id="cr-tmi" bind:value={crTmi}>
            <option value={0}>{su.common.tmi} 0%</option>
            <option value={11}>{su.common.tmi} 11%</option>
            <option value={30}>{su.common.tmi} 30%</option>
            <option value={41}>{su.common.tmi} 41%</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(crRes.pvEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.crypto.pvLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {crRes.exempt ? 'is-good' : 'is-alert'}">{fmtEur(crRes.pfuEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.crypto.pfuLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(crRes.baremeEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.crypto.barLbl} ({crTmi}% + 18.6%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{crRes.exempt ? su.crypto.exemptBadge : crRes.winner}</div>
          <div class="sim-metric-lbl">{su.crypto.optLbl}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.crypto.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.crypto.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 250, 400, 1, (v) => { crCess = v; if (crVal < v) crVal = v; }); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 250, 400, 1, (v) => { crCess = v; if (crVal < v) crVal = v; }); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <line x1={crX(305)} y1={Y0} x2={crX(305)} y2={Y1} stroke="rgba(225,0,15,0.4)" stroke-dasharray="3 4" />
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={crPts} />
          {#if crCess >= 250 && crCess <= 400}
            <line x1={crX(crCess)} y1={Y0} x2={crX(crCess)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
            <circle cx={crX(crCess)} cy={crY(crRes.pfuEuros, crChartMax)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          {/if}
          <text x={crX(306) + 10} y="48" fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">305 € → 0 € · 306 € → {fmtEur(calcCrypto2026(306, crAcq, Math.max(306, crVal), crTmi).pfuEuros, lang, 2)}</text>
          <text x="10" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(crChartMax)} €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">250 €</text>
          <text x={crX(305) - 16} y="220" fill="var(--red)" font-size="11" font-weight="600" font-family="var(--mono)">305 €</text>
          <text x={X1 - 36} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">400 €</text>
        </svg>
        <p class="muted" style="font-size:var(--text-xs); margin:6px 0 0;">{ex.crypto.formulaLbl}</p>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem crypto_305_eur_entry_cliff_86_66_eur :
    taxeCryptoPFUCentimes (plusValueCryptoEuros 305 30 305) = 0 ∧
    taxeCryptoPFUCentimes (plusValueCryptoEuros 306 30 306) = 8666 := by decide</pre>
      </div>

    {:else if active === 'IFI'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.ifi.badge}</span>
          <h2>{su.ifi.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => (ifiP = 1300000)}>{ex.ifi.p1}</button>
        <button type="button" class="pill" onclick={() => (ifiP = 1300001)}>{ex.ifi.p2}</button>
        <button type="button" class="pill" onclick={() => (ifiP = 1350000)}>{ex.ifi.p3}</button>
        <button type="button" class="pill" onclick={() => (ifiP = 1500000)}>{ex.ifi.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="ifi-p">
            <span>{ex.fields.ifiWealth}</span>
            <span class="sim-field-val">{fmtEur(ifiP, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="1250000" max="1500000" step="1000" bind:value={ifiP} aria-label="IFI taxable wealth" />
            <input id="ifi-p" type="number" bind:value={ifiP} step="1000" />
          </div>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {ifiRes.ifiEuros > 0 ? 'is-alert' : 'is-good'}">{fmtEur(ifiRes.ifiEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.ifi.net}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(ifiRes.decoteEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.ifi.decote}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{ifiEffRate.toFixed(2)}%</div>
          <div class="sim-metric-lbl">{ex.effectiveRate}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {ifiRes.inDecoteBand ? 'is-alert' : ''}">{ifiRes.inDecoteBand ? su.ifi.hump : su.common.standard}</div>
          <div class="sim-metric-lbl">{ex.fields.ifiRegime}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.ifi.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.ifi.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 1250000, 1500000, 1000, (v) => (ifiP = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 1250000, 1500000, 1000, (v) => (ifiP = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <defs>
            <linearGradient id="g-ifi" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--blue)" stop-opacity="0.16" />
              <stop offset="100%" stop-color="var(--blue)" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <line x1={ifiX(1300000)} y1={Y0} x2={ifiX(1300000)} y2={Y1} stroke="rgba(225,0,15,0.4)" stroke-dasharray="3 4" />
          <line x1={ifiX(1400000)} y1={Y0} x2={ifiX(1400000)} y2={Y1} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <polygon points={ifiArea} fill="url(#g-ifi)" />
          <polyline fill="none" stroke="var(--blue)" stroke-width="2.4" points={ifiPts} />
          <line x1={ifiX(ifiP)} y1={Y0} x2={ifiX(ifiP)} y2={Y1} stroke="var(--red)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={ifiX(ifiP)} cy={ifiY(ifiRes.ifiEuros)} r="5.5" fill="var(--red)" stroke="#fff" stroke-width="2" />
          <text x={ifiX(1300001) + 10} y={ifiY(1250) + 12} fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">{su.ifi.cliffSvg}</text>
          <text x="278" y="88" fill="var(--amber)" font-size="11" font-weight="600" font-family="var(--mono)">{su.ifi.slopeSvg}</text>
          <text x="10" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x="6" y={ifiY(4000) + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">4k €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">1.25 M€</text>
          <text x={ifiX(1300000) - 18} y="220" fill="var(--red)" font-size="11" font-weight="600" font-family="var(--mono)">1.30 M€</text>
          <text x={ifiX(1400000) - 18} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">1.40 M€</text>
          <text x={X1 - 44} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">1.50 M€</text>
        </svg>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ifi.brut}</span><span class="sim-breakdown-v">{fmtEur(ifiRes.ifiEuros + ifiRes.decoteEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.ifi.decote}</span><span class="sim-breakdown-v is-good">−{fmtEur(ifiRes.decoteEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{ex.ifi.net}</span><span class="sim-breakdown-v">{fmtEur(ifiRes.ifiEuros, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem ifi_entry_cliff_1250_euros :
    ifiNetTenThousandths 1300001 - ifiNetTenThousandths 1300000 = 12500195 := by decide</pre>
      </div>

    {:else if active === 'DMTO'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.dmto.badge}</span>
          <h2>{su.dmto.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => (dmtoPrix = 200000)}>{ex.dmto.p1}</button>
        <button type="button" class="pill" onclick={() => (dmtoPrix = 300000)}>{ex.dmto.p2}</button>
        <button type="button" class="pill" onclick={() => (dmtoPrix = 500000)}>{ex.dmto.p3}</button>
        <button type="button" class="pill" onclick={() => (dmtoPrix = 1000000)}>{ex.dmto.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="dmto-p">
            <span>{ex.fields.dmtoPrice}</span>
            <span class="sim-field-val">{fmtEur(dmtoPrix, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="80000" max="1500000" step="10000" bind:value={dmtoPrix} aria-label="Property price" />
            <input id="dmto-p" type="number" bind:value={dmtoPrix} step="10000" />
          </div>
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="dmto-reg">{ex.fields.dmtoRegime}</label>
          <select id="dmto-reg" bind:value={dmtoReg}>
            <option value="ancienDept500">{su.dmto.opt500}</option>
            <option value="ancienDept450">{su.dmto.opt450}</option>
            <option value="ancienDept380">{su.dmto.opt380}</option>
            <option value="neufVEFA">{su.dmto.optVefa}</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(dmtoRes.totalEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.dmto.totalLbl} · {dmtoRes.totalPct.toFixed(2)}%</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-alert">{fmtEur(dmtoRes.dmtoEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.dmto.dmtoLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(dmtoRes.emolumentsTTCEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.dmto.notaryLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(dmtoRes.totalEuros - dmtoNeufCmp.totalEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.dmto.vefaSaveLbl}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.dmto.chartTitle}</div>
        {#each dmtoAllRegimes as item}
          {@const maxT = Math.max(dmtoAllRegimes[0].res.totalEuros, 1)}
          <div class="sim-bar-row" class:is-best={item.id === dmtoReg}>
            <div class="sim-bar-lbl">{item.label} {item.id === dmtoReg ? '←' : ''}</div>
            <div class="sim-bar-track">
              <div class="sim-bar-fill {item.id === 'neufVEFA' ? 'is-good' : item.id === dmtoReg ? 'is-blue' : ''}" style={`width:${(item.res.totalEuros / maxT) * 100}%`}></div>
            </div>
            <div class="sim-bar-num">{fmtEur(item.res.totalEuros, lang, 0)} ({item.res.totalPct.toFixed(2)}%)</div>
          </div>
        {/each}
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{su.dmto.dmtoLbl}</span><span class="sim-breakdown-v">{fmtEur(dmtoRes.dmtoEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{su.dmto.notaryLbl}</span><span class="sim-breakdown-v">{fmtEur(dmtoRes.emolumentsTTCEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.dmto.csi}</span><span class="sim-breakdown-v">{fmtEur(dmtoRes.csiEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{su.dmto.totalLbl}</span><span class="sim-breakdown-v">{fmtEur(dmtoRes.totalEuros, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem dmto_lf2025_500_surcharge_on_300k_is_1535_eur :
    dmtoTaxCentimes .ancienDept500 300000 - dmtoTaxCentimes .ancienDept450 300000 = 153570 := by decide</pre>
      </div>

    {:else if active === 'PV'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.pv.badge}</span>
          <h2>{su.pv.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { pvGain = 50000; pvYears = 0; }}>{ex.pv.p1}</button>
        <button type="button" class="pill" onclick={() => { pvGain = 50001; pvYears = 0; }}>{ex.pv.p2}</button>
        <button type="button" class="pill" onclick={() => { pvGain = 150000; pvYears = 15; }}>{ex.pv.p3}</button>
        <button type="button" class="pill" onclick={() => { pvGain = 150000; pvYears = 22; }}>{ex.pv.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pv-gain">{su.pv.gain}</label>
          <input id="pv-gain" type="number" bind:value={pvGain} step="5000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pv-lmnp">{n4.amortLMNP}</label>
          <input id="pv-lmnp" type="number" min="0" bind:value={pvAmortLMNP} step="5000" />
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="pv-yr">
            <span>{su.pv.years}</span>
            <span class="sim-field-val">{pvYears} {ex.fields.yearsShort}</span>
          </label>
          <div class="sim-slider-row">
            <input id="pv-yr" type="range" min="0" max="30" step="1" bind:value={pvYears} />
          </div>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {pvRes.totalEuros === 0 ? 'is-good' : ''}">{fmtEur(pvRes.totalEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.totalTax} ({pvEffRate.toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {pvRes.surtaxeEuros > 0 ? 'is-alert' : ''}">{fmtEur(pvRes.surtaxeEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.pv.surtax}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">IR −{pvRes.abIR}% · PS −{pvRes.abPSPct.toFixed(1)}%</div>
          <div class="sim-metric-lbl">{ex.fields.reliefs} ({pvYears} {ex.fields.yearsShort})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(Math.max(0, pvGain - pvRes.totalEuros), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.pv.netSeller}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.pv.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.pv.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 0, 30, 1, (v) => (pvYears = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 0, 30, 1, (v) => (pvYears = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <line x1={pvX(22)} y1={Y0} x2={pvX(22)} y2={Y1} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <polyline fill="none" stroke="var(--blue)" stroke-width="1.8" stroke-dasharray="4 3" points={pvPtsIR} />
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={pvPtsTotal} />
          <line x1={pvX(pvYears)} y1={Y0} x2={pvX(pvYears)} y2={Y1} stroke="var(--text)" stroke-width="1.4" stroke-dasharray="3 3" />
          <circle cx={pvX(pvYears)} cy={pvY(pvRes.totalEuros, pvMaxTax)} r="5.5" fill="var(--red)" stroke="#fff" stroke-width="2" />
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(pvMaxTax / 1000)}k €</text>
          <text x="14" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 an</text>
          <text x={pvX(6) - 10} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">6 ans</text>
          <text x={pvX(22) - 24} y="220" fill="var(--blue)" font-size="11" font-weight="600" font-family="var(--mono)">22 ans (IR 0)</text>
          <text x={X1 - 36} y="220" fill="var(--green)" font-size="11" font-weight="600" font-family="var(--mono)">30 ans</text>
        </svg>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pv.abIr}</span><span class="sim-breakdown-v">−{pvRes.abIR}%</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pv.abPs}</span><span class="sim-breakdown-v">−{pvRes.abPSPct.toFixed(2)}%</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pv.ir19}</span><span class="sim-breakdown-v">{fmtEur(pvRes.irEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pv.ps172}</span><span class="sim-breakdown-v">{fmtEur(pvRes.psEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.pv.surtaxe}</span><span class="sim-breakdown-v {pvRes.surtaxeEuros > 0 ? 'is-alert' : ''}">{fmtEur(pvRes.surtaxeEuros, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{ex.totalTax}</span><span class="sim-breakdown-v">{fmtEur(pvRes.totalEuros, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem surtaxe_50k_entry_cliff_500_euros : surtaxeCentimes 50001 - surtaxeCentimes 50000 = 50007 := by decide</pre>
      </div>

    {:else if active === 'LMNP'}
      {@const lmMax = Math.max(lmnpRes.taxMicroEuros, lmnpRes.taxReelEuros, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.lmnp.badge}</span>
          <h2>{su.lmnp.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { lmnpType = 'tourismeNonClasse'; lmnpLoyers = 15000; lmnpCharges = 5500; lmnpAmort = 8000; }}>{ex.lmnp.p1}</button>
        <button type="button" class="pill" onclick={() => { lmnpType = 'tourismeNonClasse'; lmnpLoyers = 16000; lmnpCharges = 5500; lmnpAmort = 8000; }}>{ex.lmnp.p2}</button>
        <button type="button" class="pill" onclick={() => { lmnpType = 'meubleLongueDuree'; lmnpLoyers = 25000; lmnpCharges = 6000; lmnpAmort = 9500; }}>{ex.lmnp.p3}</button>
        <button type="button" class="pill" onclick={() => { lmnpType = 'nue'; lmnpLoyers = 12000; lmnpCharges = 20000; lmnpRenov = false; }}>{ex.lmnp.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="lmnp-type">{ex.fields.rentalType}</label>
          <select id="lmnp-type" bind:value={lmnpType}>
            <option value="tourismeNonClasse">{su.lmnp.optNonClasse}</option>
            <option value="tourismeClasse">{su.lmnp.optClasse}</option>
            <option value="meubleLongueDuree">{su.lmnp.optLong}</option>
            <option value="nue">{su.lmnp.optNue}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lmnp-l">{su.lmnp.rent}</label>
          <input id="lmnp-l" type="number" bind:value={lmnpLoyers} step="500" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lmnp-c">{su.lmnp.expenses}</label>
          <input id="lmnp-c" type="number" bind:value={lmnpCharges} step="500" />
        </div>
        {#if lmnpType !== 'nue'}
          <div class="sim-field">
            <label class="sim-field-lbl" for="lmnp-a">{su.lmnp.amort}</label>
            <input id="lmnp-a" type="number" bind:value={lmnpAmort} step="500" />
          </div>
        {:else}
          <div class="sim-field" style="justify-content:flex-end;">
            <label class="sim-check"><input type="checkbox" bind:checked={lmnpRenov} /> {su.lmnp.renov}</label>
          </div>
        {/if}
        <div class="sim-field">
          <label class="sim-field-lbl" for="lmnp-tmi">{su.common.tmi}</label>
          <select id="lmnp-tmi" bind:value={lmnpTmi}>
            <option value={11}>{su.common.tmi} 11%</option>
            <option value={30}>{su.common.tmi} 30%</option>
            <option value={41}>{su.common.tmi} 41%</option>
            <option value={45}>{su.common.tmi} 45%</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {lmnpRes.eligMicro ? '' : 'is-alert'}">{lmnpRes.eligMicro ? fmtEur(lmnpRes.taxMicroEuros, lang, 0) : su.common.outOfCap}</div>
          <div class="sim-metric-lbl">{su.lmnp.microLbl} (−{lmnpRes.abat}% · cap {fmtEur(lmnpRes.cap, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(lmnpRes.taxReelEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.lmnp.realLbl} (base {fmtEur(lmnpRes.baseReel, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{lmnpRes.bestRegime === 'Réel' ? su.common.realRegime : su.common.microRegime}</div>
          <div class="sim-metric-lbl">{su.lmnp.optLbl}</div>
        </div>
        {#if lmnpType === 'nue'}
          <div class="sim-metric">
            <div class="sim-metric-val">{fmtEur(lmnpRes.deficitGlobal, lang, 0)}</div>
            <div class="sim-metric-lbl">{su.lmnp.deficitLbl}</div>
          </div>
        {/if}
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.lmnp.chartTitle}</div>
        <div class="sim-bar-row" class:is-best={lmnpRes.bestRegime === 'Micro'}>
          <div class="sim-bar-lbl">{su.lmnp.microLbl} (−{lmnpRes.abat}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill {lmnpRes.eligMicro ? 'is-blue' : 'is-alert'}" style={`width:${(lmnpRes.taxMicroEuros / lmMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{lmnpRes.eligMicro ? fmtEur(lmnpRes.taxMicroEuros, lang, 0) : su.common.outOfCap}</div>
        </div>
        <div class="sim-bar-row" class:is-best={lmnpRes.bestRegime === 'Réel'}>
          <div class="sim-bar-lbl">{su.lmnp.realLbl}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-good" style={`width:${(lmnpRes.taxReelEuros / lmMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(lmnpRes.taxReelEuros, lang, 0)}</div>
        </div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem loi_le_meur_classe_vs_non_classe_tax_gap_at_15k_tmi30 :
    impotLocatifCentimes .tourismeNonClasse (baseImposableMicro .tourismeNonClasse 15000) 30 -
    impotLocatifCentimes .tourismeClasse (baseImposableMicro .tourismeClasse 15000) 30 = 145800 := by decide</pre>
      </div>

    {:else if active === 'AV'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.av.badge}</span>
          <h2>{su.av.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { avPrimes = 150000; avGains = 300000; avAbat779 = 0; }}>{ex.av.p1}</button>
        <button type="button" class="pill" onclick={() => { avPrimes = 150000; avGains = 50000; avAbat779 = 0; }}>{ex.av.p2}</button>
        <button type="button" class="pill" onclick={() => { avPrimes = 300000; avGains = 400000; avAbat779 = 100000; }}>{ex.av.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="av-pr">{su.av.primes}</label>
          <input id="av-pr" type="number" bind:value={avPrimes} step="10000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="av-g">{su.av.gains}</label>
          <input id="av-g" type="number" bind:value={avGains} step="10000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="av-ab">{su.av.abat779}</label>
          <input id="av-ab" type="number" bind:value={avAbat779} step="10000" />
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(avRes.taxBefore70Euros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.av.beforeLbl} {fmtEur(avRes.capitalTotal, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(avRes.taxAfter70Euros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.av.afterLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(avRes.savingsEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.av.saveLbl}: {avRes.taxAfter70Euros < avRes.taxBefore70Euros ? su.av.winAfter : su.av.winBefore}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(131865, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.av.giftLbl}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.av.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.av.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 0, avMaxGain, 10000, (v) => (avGains = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 0, avMaxGain, 10000, (v) => (avGains = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <line x1={X0} y1={avAfterLineY} x2={X1} y2={avAfterLineY} stroke="var(--green)" stroke-width="2.2" stroke-dasharray="6 4" />
          <polyline fill="none" stroke="var(--blue)" stroke-width="2.4" points={avPtsBefore} />
          <line x1={avX(avGains, avMaxGain)} y1={Y0} x2={avX(avGains, avMaxGain)} y2={Y1} stroke="var(--text)" stroke-width="1.4" stroke-dasharray="3 3" />
          <circle cx={avX(avGains, avMaxGain)} cy={avY(avRes.taxBefore70Euros, avMaxTax)} r="5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          <circle cx={avX(avGains, avMaxGain)} cy={avAfterLineY} r="5" fill="var(--green)" stroke="#fff" stroke-width="2" />
          <text x="68" y="34" fill="var(--blue)" font-size="11" font-weight="600" font-family="var(--mono)">— {ex.av.beforeLegend}</text>
          <text x="260" y="34" fill="var(--green)" font-size="11" font-weight="600" font-family="var(--mono)">-- {ex.av.afterLegend}</text>
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(avMaxTax / 1000)}k €</text>
          <text x="14" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 € gains</text>
          <text x={X1 - 68} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(avMaxGain / 1000)}k € gains</text>
        </svg>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem after70_beats_before70_on_high_growth_contract :
    taxe757BCentimes .ligneDirecte 150000 0 &lt; taxe990ICentimes 450000 ∧
    taxe990ICentimes 450000 - taxe757BCentimes .ligneDirecte 150000 0 = 3740565 := by decide</pre>
      </div>

    {:else if active === 'SUCC'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">CGI Art. 777 &amp; 779 · 14 théorèmes</span>
          <h2>{su.succ.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { succLien = 'ligneDirecte'; succPart = 100000; }}>{ex.succ.p1}</button>
        <button type="button" class="pill" onclick={() => { succLien = 'ligneDirecte'; succPart = 250000; }}>{ex.succ.p2}</button>
        <button type="button" class="pill" onclick={() => { succLien = 'ligneDirecte'; succPart = 500000; }}>{ex.succ.p3}</button>
        <button type="button" class="pill" onclick={() => { succLien = 'frereSoeur'; succPart = 100000; }}>{ex.succ.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="succ-p">
            <span>{su.succ.share}</span>
            <span class="sim-field-val">{fmtEur(succPart, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="0" max="1200000" step="10000" bind:value={succPart} aria-label={su.succ.share} />
            <input id="succ-p" type="number" bind:value={succPart} step="10000" />
          </div>
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="succ-lien">{ex.fields.kinship}</label>
          <select id="succ-lien" bind:value={succLien}>
            <option value="ligneDirecte">{su.succ.optDirect}</option>
            <option value="conjoint">{su.succ.optSpouse}</option>
            <option value="frereSoeur">{su.succ.optSibling}</option>
            <option value="nonParent">{su.succ.optNonRel}</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {succRes.taxEuros === 0 ? 'is-good' : ''}">{fmtEur(succRes.taxEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.totalTax} ({succEffRate.toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(succRes.abattement, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.succ.abatement}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(succRes.base, lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.succ.taxableBase}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(Math.max(0, succPart - succRes.taxEuros), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.succ.netHeir}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.succ.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.succ.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 0, succMaxPart, 10000, (v) => (succPart = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 0, succMaxPart, 10000, (v) => (succPart = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <polyline fill="none" stroke="var(--blue)" stroke-width="2.4" points={succPts} />
          <line x1={succX(succPart, succMaxPart)} y1={Y0} x2={succX(succPart, succMaxPart)} y2={Y1} stroke="var(--red)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={succX(succPart, succMaxPart)} cy={succY(succRes.taxEuros, succMaxTax)} r="5.5" fill="var(--red)" stroke="#fff" stroke-width="2" />
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(succMaxTax / 1000)}k €</text>
          <text x="14" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          <text x="342" y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(succMaxPart / 2000)}k €</text>
          <text x={X1 - 48} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{(succMaxPart / 1000000).toFixed(1)} M€</text>
        </svg>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem ligneDirecte_zero_up_to_100k (p : Nat) (h : p ≤ 100000) : droitsSuccessionCentimes .ligneDirecte p = 0</pre>
      </div>

    {:else if active === 'DIR'}
      {@const dirRows = [
        { id: 'SASU Salaire', label: su.dir.sasuSal, net: dirRes.sasuSalNet },
        { id: 'SASU Dividendes', label: su.dir.sasuDiv, net: dirRes.sasuDivNet },
        { id: 'EURL TNS Salaire', label: su.dir.eurlSal, net: dirRes.eurlSalNet },
        { id: 'EURL Dividendes', label: su.dir.eurlDiv, net: dirRes.eurlDivNet },
      ]}
      {@const dirMax = Math.max(...dirRows.map((r) => r.net), 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.dir.badge}</span>
          <h2>{su.dir.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { dirBudget = 60000; dirCap = 1000; }}>{ex.dir.p1}</button>
        <button type="button" class="pill" onclick={() => { dirBudget = 100000; dirCap = 1000; }}>{ex.dir.p2}</button>
        <button type="button" class="pill" onclick={() => { dirBudget = 180000; dirCap = 1000; }}>{ex.dir.p3}</button>
        <button type="button" class="pill" onclick={() => { dirBudget = 100000; dirCap = 100000; }}>{ex.dir.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="dir-b">
            <span>{su.dir.budget}</span>
            <span class="sim-field-val">{fmtEur(dirBudget, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="30000" max="250000" step="5000" bind:value={dirBudget} aria-label={su.dir.budget} />
            <input id="dir-b" type="number" bind:value={dirBudget} step="5000" />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="dir-cap">{su.dir.capital}</label>
          <input id="dir-cap" type="number" bind:value={dirCap} step="1000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="dir-sit">{ex.fields.household}</label>
          <select id="dir-sit" bind:value={dirSit}>
            <option value="celib">{su.common.part1}</option>
            <option value="couple">{su.common.part2}</option>
            <option value="couple2">{su.common.part3}</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{dirRes.best}</div>
          <div class="sim-metric-lbl">{ex.dir.bestStrategy}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(Math.max(...dirRows.map((r) => r.net)), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.netAfterTax} ({((Math.max(...dirRows.map((r) => r.net)) / Math.max(1, dirBudget)) * 100).toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {dirRes.penaltyEurlDiv > 0 ? 'is-alert' : ''}">{fmtEur(dirRes.penaltyEurlDiv, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.dir.over10Suffix}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(Math.floor(dirCap / 10), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.dir.capitalLimit}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.dir.chartTitle}</div>
        {#each dirRows as row}
          {@const isBest = row.id === dirRes.best}
          <div class="sim-bar-row" class:is-best={isBest}>
            <div class="sim-bar-lbl">{row.label} {isBest ? '★' : ''}</div>
            <div class="sim-bar-track">
              <div class="sim-bar-fill {isBest ? 'is-good' : 'is-blue'}" style={`width:${(row.net / dirMax) * 100}%`}></div>
            </div>
            <div class="sim-bar-num">{fmtEur(row.net, lang, 0)} ({((row.net / Math.max(1, dirBudget)) * 100).toFixed(1)}%)</div>
          </div>
        {/each}
      </div>

      <p class="muted" style="font-size:var(--text-xs); margin:10px 0;">{su.dir.assumption}</p>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem eurl_10pct_capital_dividend_penalty_at_100k :
    sasuDividendesNetCentimes 100000 - eurlDividendesNetCentimes 100000 1000 &gt; 950000 := by decide</pre>
      </div>

    {:else if active === 'IS'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.is.badge}</span>
          <h2>{su.is.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { isBenef = 50000; isCa = 10000000; }}>{ex.is.p1}</button>
        <button type="button" class="pill" onclick={() => { isBenef = 50000; isCa = 10000001; }}>{ex.is.p2}</button>
        <button type="button" class="pill" onclick={() => { isBenef = 200000; isCa = 4000000; }}>{ex.is.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="is-b">{su.is.profit}</label>
          <input id="is-b" type="number" bind:value={isBenef} step="1000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="is-ca">{su.is.turnover}</label>
          <input id="is-ca" type="number" bind:value={isCa} step="1" />
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(isRes.isEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">IS ({isEffRate.toFixed(2)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {isRes.eligiblePme ? 'is-good' : 'is-alert'}">{isRes.eligiblePme ? su.is.pme : su.is.normal}</div>
          <div class="sim-metric-lbl">{ex.fields.isRate}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(Math.max(0, isBenef - isRes.isEuros), lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.is.netProfit}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.is.chartTitle}</span>
        </div>
        <svg class="chart" viewBox="0 0 700 220" role="img" aria-label={su.is.title}>
          <line x1={isX(10000000)} y1={Y0} x2={isX(10000000)} y2={Y1} stroke="rgba(225,0,15,0.45)" stroke-dasharray="3 4" />
          <polyline
            fill="none"
            stroke="var(--red)"
            stroke-width="2.6"
            points={`${X0},${isY(isTaxPme, isMaxTax)} ${isX(10000000)},${isY(isTaxPme, isMaxTax)} ${isX(10000000)},${isY(isTaxNorm, isMaxTax)} ${X1},${isY(isTaxNorm, isMaxTax)}`}
          />
          {#if isCa >= 9500000 && isCa <= 10500000}
            <circle cx={isX(isCa)} cy={isY(isRes.isEuros, isMaxTax)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          {/if}
          <text x={isX(10000000) + 10} y={isY(isTaxNorm, isMaxTax) - 10} fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">+{fmtEur(isTaxNorm - isTaxPme, lang, 0)} à 10 000 001 €</text>
          <text x="6" y={isY(isTaxNorm, isMaxTax) + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">{Math.round(isTaxNorm / 1000)}k €</text>
          <text x={X0} y="212" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">9,5 M€</text>
          <text x={isX(10000000) - 24} y="212" fill="var(--red)" font-size="11" font-weight="600" font-family="var(--mono)">10,0 M€</text>
          <text x={X1 - 44} y="212" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">10,5 M€</text>
        </svg>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.is.t15}</span><span class="sim-breakdown-v">{fmtEur(isRes.eligiblePme ? Math.min(isBenef, 42500) * 0.15 : 0, lang, 2)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{ex.is.t25}</span><span class="sim-breakdown-v">{fmtEur(isRes.eligiblePme ? Math.max(0, isBenef - 42500) * 0.25 : isBenef * 0.25, lang, 2)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">IS total</span><span class="sim-breakdown-v">{fmtEur(isRes.isEuros, lang, 2)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem is_pme_10M_turnover_cliff_4250_euros :
    isCentimes 50000 10000001 true - isCentimes 50000 10000000 true = 425000 := by decide</pre>
      </div>

    {:else if active === 'MICRO'}
      {@const mScaleMax = Math.max(microRes.cap, microRes.tvaMaj) * 1.12}
      {@const mFillPct = Math.min(100, (microCa / mScaleMax) * 100)}
      {@const mTvaPct = (microRes.tvaBase / mScaleMax) * 100}
      {@const mTvaMajPct = (microRes.tvaMaj / mScaleMax) * 100}
      {@const mCapPct = (microRes.cap / mScaleMax) * 100}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">CGI Art. 50-0 · Art. 102 ter · Art. 293 B</span>
          <h2>{su.micro.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { microAct = 'bnc'; microCa = 35000; }}>{ex.micro.p1}</button>
        <button type="button" class="pill" onclick={() => { microAct = 'bnc'; microCa = 50000; }}>{ex.micro.p2}</button>
        <button type="button" class="pill" onclick={() => { microAct = 'bnc'; microCa = 90000; }}>{ex.micro.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="micro-ca">
            <span>{su.micro.turnover}</span>
            <span class="sim-field-val">{fmtEur(microCa, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="0" max={Math.round(mScaleMax)} step="1000" bind:value={microCa} aria-label={su.micro.turnover} />
            <input id="micro-ca" type="number" bind:value={microCa} step="1000" />
          </div>
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="micro-act">{ex.fields.activity}</label>
          <select id="micro-act" bind:value={microAct}>
            <option value="bnc">{su.micro.optBnc}</option>
            <option value="bicService">{su.micro.optBicSrv}</option>
            <option value="bicVente">{su.micro.optBicSale}</option>
            <option value="meubleNonClasse">{su.micro.optNonClasse}</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {microRes.eligMicro ? 'is-good' : 'is-alert'}">{microRes.eligMicro ? 'OK' : su.micro.exceeded}</div>
          <div class="sim-metric-lbl">{ex.micro.microCap} ({fmtEur(microRes.cap, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {microRes.eligTva ? 'is-good' : 'is-warn'}">{microRes.eligTva ? su.micro.vatExempt : su.micro.vatLiable}</div>
          <div class="sim-metric-lbl">{ex.micro.tvaThreshold} ({fmtEur(microRes.tvaBase, lang, 0)})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(microRes.abatEur, lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.micro.abatement} ({microRes.abat}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(microRes.taxable, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.micro.taxable}</div>
        </div>
      </div>

      <div class="sim-gauge">
        <div class="sim-chart-title">{ex.micro.gaugeTitle}</div>
        <div class="sim-gauge-track">
          <div class="sim-gauge-fill {!microRes.eligMicro ? 'is-alert' : !microRes.eligTva ? 'is-warn' : ''}" style={`width:${mFillPct}%`}></div>
          <div class="sim-gauge-marker is-warn" style={`left:${mTvaPct}%`}>
            <span class="sim-gauge-tag">TVA {fmtEur(microRes.tvaBase, lang, 0)}</span>
          </div>
          <div class="sim-gauge-marker is-alert" style={`left:${mTvaMajPct}%`}>
            <span class="sim-gauge-tag is-bottom">{n4.tvaMajorated} {fmtEur(microRes.tvaMaj, lang, 0)}</span>
          </div>
          <div class="sim-gauge-marker is-alert" style={`left:${mCapPct}%`}>
            <span class="sim-gauge-tag">Micro {fmtEur(microRes.cap, lang, 0)}</span>
          </div>
        </div>
        {#if microRes.eligMicro && !microRes.eligTva}
          <p class="muted" style="font-size:var(--text-xs); margin:6px 0 0; color:var(--amber);">{ex.micro.greyZone}</p>
        {/if}
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem micro_eligible_but_tva_liable_zone_2026 :
    eligibleMicro2026 .bnc 50000 = true ∧ eligibleFranchiseTVA .prestationsServices 50000 50000 = false := by decide</pre>
      </div>

    {:else if active === 'TVA'}
      {@const tvaPctOfTtc = tvaRes.ttc > 0 ? (tvaRes.tva / tvaRes.ttc) * 100 : 0}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.tva.badge}</span>
          <h2>{su.tva.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => (tvaAmount = 100)}>{ex.tva.p1}</button>
        <button type="button" class="pill" onclick={() => (tvaAmount = 1000)}>{ex.tva.p2}</button>
        <button type="button" class="pill" onclick={() => (tvaAmount = 10000)}>{ex.tva.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="tva-mode">{ex.fields.vatMode}</label>
          <select id="tva-mode" bind:value={tvaMode}>
            <option value="ht">{su.tva.optHt}</option>
            <option value="ttc">{su.tva.optTtc}</option>
            <option value="marge">{su.tva.optMargin}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="tva-amt">{tvaMode === 'marge' ? su.tva.saleTtc : su.tva.amount}</label>
          <input id="tva-amt" type="number" bind:value={tvaAmount} step="100" />
        </div>
        {#if tvaMode === 'marge'}
          <div class="sim-field">
            <label class="sim-field-lbl" for="tva-buy">{su.tva.buyTtc}</label>
            <input id="tva-buy" type="number" bind:value={tvaAchat} step="100" />
          </div>
        {/if}
        <div class="sim-field">
          <label class="sim-field-lbl" for="tva-rate">{ex.fields.vatRate}</label>
          <select id="tva-rate" bind:value={tvaRate}>
            {#each Object.entries(su.tva.rates) as [k, lbl]}
              <option value={k}>{lbl}</option>
            {/each}
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(tvaRes.ht, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.tva.htLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(tvaRes.tva, lang, 2)}</div>
          <div class="sim-metric-lbl">TVA ({tvaRes.ratePct}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(tvaRes.ttc, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.tva.ttcLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{tvaPctOfTtc.toFixed(2)}%</div>
          <div class="sim-metric-lbl">{ex.tva.vatShare}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.tva.barTitle}</div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{su.tva.htLbl}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${100 - tvaPctOfTtc}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(tvaRes.ht, lang, 2)} ({(100 - tvaPctOfTtc).toFixed(1)}%)</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">TVA ({tvaRes.ratePct}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-warn" style={`width:${tvaPctOfTtc}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(tvaRes.tva, lang, 2)} ({tvaPctOfTtc.toFixed(1)}%)</div>
        </div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem tva_additivity_exact (t : TauxTVA) (ht : Nat) :
    ttcFromHT_TT t ht = ht * 10000 + tvaFromHT_TT t ht := Nat.mul_add ht 10000 (tauxBps t)</pre>
      </div>

    {:else if active === 'TS'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{su.ts.badge}</span>
          <h2>{su.ts.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { tsZone = 'metropole'; tsNb = 1; tsAssoc = false; tsRem = 18619; }}>{su.ts.preset0}</button>
        <button type="button" class="pill" onclick={() => { tsZone = 'metropole'; tsNb = 1; tsAssoc = false; tsRem = 18627; }}>{su.ts.presetCliff}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="ts-rem">{su.ts.grossSalary}</label>
          <input id="ts-rem" type="number" bind:value={tsRem} step="100" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="ts-nb">{su.ts.headcount}</label>
          <input id="ts-nb" type="number" min="1" max="500" bind:value={tsNb} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="ts-zone">{ex.fields.zone}</label>
          <select id="ts-zone" bind:value={tsZone}>
            <option value="metropole">{su.ts.optMetro}</option>
            <option value="dom295">{su.ts.optDom}</option>
            <option value="guyaneMayotte">{su.ts.optGuyane}</option>
          </select>
        </div>
        <div class="sim-field" style="justify-content:flex-end;">
          <label class="sim-check"><input type="checkbox" bind:checked={tsAssoc} /> {su.ts.assoc}</label>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(tsRem * tsNb, lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.ts.payroll}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(tsRes.afterAbat, lang, 0)}</div>
          <div class="sim-metric-lbl">{ex.ts.grossBeforeDecote}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {tsRes.inDecote ? 'is-alert' : 'is-good'}">{fmtEur(tsRes.netEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{ex.ts.netDue}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.ts.chartTitle}</span>
          {#if !tsInWindow}<span class="sim-chart-hint" style="color:var(--amber);">{su.ts.markerOut}</span>{/if}
        </div>
        <svg class="chart" viewBox="0 0 700 232" role="img" aria-label={su.ts.title}>
          <line x1={tsX(1200)} y1={Y0} x2={tsX(1200)} y2={Y1} stroke="rgba(225,0,15,0.4)" stroke-dasharray="3 4" />
          <line x1={tsX(2040)} y1={Y0} x2={tsX(2040)} y2={Y1} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={tsPts} />
          {#if tsInWindow}
            <line x1={tsX(tsRes.afterAbat)} y1={Y0} x2={tsX(tsRes.afterAbat)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
            <circle cx={tsX(tsRes.afterAbat)} cy={tsY(tsRes.netEuros)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          {/if}
          <text x={tsX(1201) + 10} y={tsY(571.75) + 4} fill="var(--red)" font-size="11.5" font-weight="600" font-family="var(--mono)">{su.ts.cliffSvg}</text>
          <text x="342" y="92" fill="var(--amber)" font-size="11" font-weight="600" font-family="var(--mono)">{su.ts.slopeSvg}</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">800 €</text>
          <text x={tsX(1200) - 20} y="220" fill="var(--red)" font-size="11" font-weight="600" font-family="var(--mono)">1 200 €</text>
          <text x={tsX(2040) - 20} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">2 040 €</text>
          <text x={X1 - 44} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">2 500 €</text>
        </svg>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem taxe_salaires_1200_entry_cliff_571_75_eur :
    taxeApresFranchiseDecoteCentimes 1200 = 0 ∧ taxeApresFranchiseDecoteCentimes 1201 = 57175 := by decide</pre>
      </div>

    {:else if active === 'MALUS'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.malus.badge}</span>
          <h2>{su.malus.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { malusEv = false; malusCo2 = 115; malusKg = 1250; malusEnf = 0; }}>{ex.malus.p1}</button>
        <button type="button" class="pill" onclick={() => { malusEv = false; malusCo2 = 155; malusKg = 1750; malusEnf = 0; }}>{ex.malus.p2}</button>
        <button type="button" class="pill" onclick={() => { malusEv = false; malusCo2 = 192; malusKg = 1700; malusEnf = 0; }}>{ex.malus.p3}</button>
        <button type="button" class="pill" onclick={() => { malusEv = true; malusCo2 = 0; malusKg = 2100; malusEnf = 0; }}>{ex.malus.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="m-co2">
            <span>CO₂ WLTP</span>
            <span class="sim-field-val">{malusCo2} g/km</span>
          </label>
          <input id="m-co2" type="range" min="95" max="200" bind:value={malusCo2} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="m-kg">
            <span>{su.malus.mass}</span>
            <span class="sim-field-val">{fmtNum(malusKg, lang)} kg</span>
          </label>
          <input id="m-kg" type="range" min="1100" max="2500" step="25" bind:value={malusKg} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="m-enf">{su.malus.children}</label>
          <input id="m-enf" type="number" min="0" max="8" bind:value={malusEnf} />
        </div>
        <div class="sim-field" style="justify-content:flex-end;">
          <label class="sim-check"><input type="checkbox" bind:checked={malusEv} /> {su.malus.ev}</label>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {malusRes.malusCO2 > 0 ? 'is-alert' : 'is-good'}">{fmtEur(malusRes.malusCO2, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.malus.co2Lbl} (eff. {malusRes.co2Eff} g/km)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(malusRes.malusMasse, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.malus.massLbl} (eff. {fmtNum(malusRes.masseEff, lang)} kg)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {malusRes.total > 0 ? 'is-alert' : 'is-good'}">{fmtEur(malusRes.total, lang, 0)}</div>
          <div class="sim-metric-lbl">{su.malus.totalLbl}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{ex.malus.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={su.malus.title}
          onpointerdown={(e) => { if (!malusEv) { scrubbing = true; scrubX(e, X0, X1, 100, 200, 1, (v) => (malusCo2 = v)); } }}
          onpointermove={(e) => { if (scrubbing && !malusEv) scrubX(e, X0, X1, 100, 200, 1, (v) => (malusCo2 = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <defs>
            <linearGradient id="g-malus" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--red)" stop-opacity="0.16" />
              <stop offset="100%" stop-color="var(--red)" stop-opacity="0.01" />
            </linearGradient>
          </defs>
          <line x1={malusX(108)} y1={Y0} x2={malusX(108)} y2={Y1} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          <line x1={malusX(192)} y1={Y0} x2={malusX(192)} y2={Y1} stroke="rgba(225,0,15,0.4)" stroke-dasharray="3 4" />
          <polygon points={malusArea} fill="url(#g-malus)" />
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={malusPts} />
          {#if !malusEv}
            <line x1={malusX(malusRes.co2Eff)} y1={Y0} x2={malusX(malusRes.co2Eff)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
            <circle cx={malusX(malusRes.co2Eff)} cy={malusY(malusRes.malusCO2)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          {/if}
          <text x="10" y={malusY(80000) + 4} fill="var(--red)" font-size="11" font-weight="700" font-family="var(--mono)">80k €</text>
          <text x="10" y={malusY(40000) + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">40k €</text>
          <text x="380" y="54" fill="var(--amber)" font-size="11" font-weight="600" font-family="var(--mono)">{su.malus.slopeSvg}</text>
          <text x={malusX(108) - 12} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">108 g</text>
          <text x={malusX(150) - 12} y="220" fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">150 g</text>
          <text x={malusX(192) - 28} y="220" fill="var(--red)" font-size="11" font-weight="600" font-family="var(--mono)">192 g (80k)</text>
        </svg>
      </div>

      <p class="muted" style="font-size:var(--text-xs); margin:8px 0;">{su.malus.assumption}</p>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem malus_co2_top_slope_3111_eur_per_gram :
    malusCO2_2026 190 0 false - malusCO2_2026 189 0 false = 3111 := by decide</pre>
      </div>

    {:else if active === 'DON'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{n4.don.badge}</span>
          <h2>{n4.don.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { donVal = 500000; donAge = 60; donKids = 1; }}>{n4.don.p1}</button>
        <button type="button" class="pill" onclick={() => { donVal = 500000; donAge = 61; donKids = 1; }}>{n4.don.p2}</button>
        <button type="button" class="pill" onclick={() => { donVal = 200000; donAge = 60; donKids = 1; }}>{n4.don.p3}</button>
        <button type="button" class="pill" onclick={() => { donVal = 1000000; donAge = 70; donKids = 2; }}>{n4.don.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="don-val">{n4.don.value}</label>
          <input id="don-val" type="number" bind:value={donVal} step="10000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="don-kids">{n4.don.nbChildren}</label>
          <input id="don-kids" type="number" min="1" max="10" bind:value={donKids} />
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="don-age">
            <span>{n4.don.age}</span>
            <span class="sim-field-val">{donAge} {ex.fields.yearsShort} ({donRes.npPct}% NP / {donRes.usPct}% US)</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="25" max="95" step="1" bind:value={donAge} aria-label={n4.don.age} />
            <input id="don-age" type="number" min="18" max="105" bind:value={donAge} />
          </div>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(donRes.valeurNueProp, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.don.npVal} ({donRes.npPct}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {donRes.taxTotalNP === 0 ? 'is-good' : ''}">{fmtEur(donRes.taxTotalNP, lang, 2)}</div>
          <div class="sim-metric-lbl">{n4.don.taxNP}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(donRes.taxTotalPP, lang, 2)}</div>
          <div class="sim-metric-lbl">{n4.don.taxPP}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(donRes.savingsVsPleineProp, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.don.savings}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{n4.don.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={n4.don.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 25, 95, 1, (v) => (donAge = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 25, 95, 1, (v) => (donAge = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          {#each [51, 61, 71, 81] as cliffAge}
            <line x1={donX(cliffAge)} y1={Y0} x2={donX(cliffAge)} y2={Y1} stroke="rgba(225,0,15,0.28)" stroke-dasharray="3 4" />
          {/each}
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={donPts} />
          <line x1={donX(donAge)} y1={Y0} x2={donX(donAge)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={donX(donAge)} cy={donY(donRes.taxTotalNP, donMaxTax)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">{Math.round(donMaxTax / 1000)}k €</text>
          <text x="14" y={Y1 + 4} fill="var(--chart-axis)" font-size="11" font-family="var(--mono)">0 €</text>
          {#each [31, 51, 61, 71, 81, 91] as a}
            <text x={donX(a) - 10} y="220" fill={a === 61 ? 'var(--red)' : 'var(--chart-axis)'} font-size="10.5" font-weight={a === 61 ? '700' : '400'} font-family="var(--mono)">{a}</text>
          {/each}
        </svg>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem donation_500k_age_60_vs_61_cliff_10000_eur :
    droitsDonationNuePropLigneDirecteCentimes 500000 61 -
    droitsDonationNuePropLigneDirecteCentimes 500000 60 = 1000000 := by decide</pre>
      </div>

    {:else if active === 'PER'}
      {@const perBarMax = Math.max(perRes.economieEntree, perRes.impotSortieCapital, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{n4.per.badge}</span>
          <h2>{n4.per.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { perRev = 100000; perVerse = 10000; perCarry = 0; perTmiIn = 41; perTmiOut = 30; }}>{n4.per.p1}</button>
        <button type="button" class="pill" onclick={() => { perRev = 60000; perVerse = 10000; perCarry = 5000; perTmiIn = 30; perTmiOut = 11; }}>{n4.per.p2}</button>
        <button type="button" class="pill" onclick={() => { perRev = 450000; perVerse = 38448; perCarry = 0; perTmiIn = 45; perTmiOut = 30; }}>{n4.per.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="per-rev">{n4.per.revPro}</label>
          <input id="per-rev" type="number" bind:value={perRev} step="5000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="per-v">{n4.per.contrib}</label>
          <input id="per-v" type="number" bind:value={perVerse} step="500" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="per-c">{n4.per.carry}</label>
          <input id="per-c" type="number" bind:value={perCarry} step="1000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="per-in">{n4.per.tmiIn}</label>
          <select id="per-in" bind:value={perTmiIn}>
            {#each [11, 30, 41, 45] as t}<option value={t}>{su.common.tmi} {t}%</option>{/each}
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="per-out">{n4.per.tmiOut}</label>
          <select id="per-out" bind:value={perTmiOut}>
            {#each [0, 11, 30, 41, 45] as t}<option value={t}>{su.common.tmi} {t}%</option>{/each}
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(perRes.plafondAnnuel, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.per.capYear}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(perRes.economieEntree, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.per.saveEntry} ({perTmiIn}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(perRes.impotSortieCapital, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.per.exitTax} ({perTmiOut}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {perRes.gainNetArbitrage >= 0 ? 'is-good' : 'is-alert'}">{perRes.gainNetArbitrage >= 0 ? '+' : ''}{fmtEur(perRes.gainNetArbitrage, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.per.netGain}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{n4.per.chartTitle}</div>
        <div class="sim-bar-row is-best">
          <div class="sim-bar-lbl">{n4.per.saveEntry} ({perTmiIn}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-good" style={`width:${(perRes.economieEntree / perBarMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(perRes.economieEntree, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.per.exitTax} ({perTmiOut}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-alert" style={`width:${(perRes.impotSortieCapital / perBarMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(perRes.impotSortieCapital, lang, 0)}</div>
        </div>
      </div>

      <div class="sim-breakdown">
        <div class="sim-breakdown-title">{ex.breakdown}</div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{n4.per.deductible}</span><span class="sim-breakdown-v">{fmtEur(perRes.deductible, lang, 0)}</span></div>
        <div class="sim-breakdown-row"><span class="sim-breakdown-k">{n4.per.effort}</span><span class="sim-breakdown-v">{fmtEur(perRes.effortNet, lang, 0)}</span></div>
        <div class="sim-breakdown-row is-total"><span class="sim-breakdown-k">{n4.per.netGain}</span><span class="sim-breakdown-v {perRes.gainNetArbitrage >= 0 ? 'is-good' : 'is-alert'}">{perRes.gainNetArbitrage >= 0 ? '+' : ''}{fmtEur(perRes.gainNetArbitrage, lang, 0)}</span></div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem per_tmi_arbitrage_strictly_wins_iff (d tmiEntree tmiSortie : Nat) (hd : 0 &lt; d) :
    impotSortieCapitalCentimes d tmiSortie &lt; economieEntreeCentimes d tmiEntree ↔ tmiSortie &lt; tmiEntree</pre>
      </div>

    {:else if active === 'BSPCE'}
      {@const cmpB2 = calcBSPCEAGA2026('bspce', bspceGain, 2, bspceTmi)}
      {@const cmpB3 = calcBSPCEAGA2026('bspce', bspceGain, 3, bspceTmi)}
      {@const cmpAga = calcBSPCEAGA2026('aga', bspceGain, 3, bspceTmi)}
      {@const eqMax = Math.max(cmpB2.taxEuros, cmpB3.taxEuros, cmpAga.taxEuros, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{n4.bspce.badge}</span>
          <h2>{n4.bspce.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { bspceMode = 'bspce'; bspceGain = 100000; bspceYears = 2; }}>{n4.bspce.p1}</button>
        <button type="button" class="pill" onclick={() => { bspceMode = 'bspce'; bspceGain = 100000; bspceYears = 3; }}>{n4.bspce.p2}</button>
        <button type="button" class="pill" onclick={() => { bspceMode = 'aga'; bspceGain = 250000; bspceTmi = 41; }}>{n4.bspce.p3}</button>
        <button type="button" class="pill" onclick={() => { bspceMode = 'aga'; bspceGain = 500000; bspceTmi = 45; }}>{n4.bspce.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="eq-mode">Instrument</label>
          <select id="eq-mode" bind:value={bspceMode}>
            <option value="bspce">{n4.bspce.modeBspce}</option>
            <option value="aga">{n4.bspce.modeAga}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="eq-gain">{n4.bspce.gain}</label>
          <input id="eq-gain" type="number" bind:value={bspceGain} step="10000" />
        </div>
        {#if bspceMode === 'bspce'}
          <div class="sim-field">
            <label class="sim-field-lbl" for="eq-yr">{n4.bspce.seniority}</label>
            <input id="eq-yr" type="number" min="0" max="15" bind:value={bspceYears} />
          </div>
        {:else}
          <div class="sim-field">
            <label class="sim-field-lbl" for="eq-tmi">{su.common.tmi}</label>
            <select id="eq-tmi" bind:value={bspceTmi}>
              {#each [11, 30, 41, 45] as t}<option value={t}>{su.common.tmi} {t}%</option>{/each}
            </select>
          </div>
        {/if}
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val is-alert">{fmtEur(bspceRes.taxEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{n4.bspce.taxDue} ({bspceRes.effRatePct.toFixed(1)}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(bspceRes.netEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.bspce.netKeep}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(bspceRes.cliffGapEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.bspce.cliffLbl}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{n4.bspce.chartTitle}</div>
        <div class="sim-bar-row" class:is-best={bspceMode === 'bspce' && bspceYears >= 3}>
          <div class="sim-bar-lbl">BSPCE ≥ 3 ans (31,4 %)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-good" style={`width:${(cmpB3.taxEuros / eqMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(cmpB3.taxEuros, lang, 0)} (31.4%)</div>
        </div>
        <div class="sim-bar-row" class:is-best={bspceMode === 'bspce' && bspceYears < 3}>
          <div class="sim-bar-lbl">BSPCE &lt; 3 ans (48,6 %)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-alert" style={`width:${(cmpB2.taxEuros / eqMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(cmpB2.taxEuros, lang, 0)} (48.6%)</div>
        </div>
        <div class="sim-bar-row" class:is-best={bspceMode === 'aga'}>
          <div class="sim-bar-lbl">AGA (TMI {bspceTmi}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${(cmpAga.taxEuros / eqMax) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(cmpAga.taxEuros, lang, 0)} ({cmpAga.effRatePct.toFixed(1)}%)</div>
        </div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem bspce_3yr_seniority_cliff_17_2pct_on_100k :
    taxeBSPCECentimes 100000 2 - taxeBSPCECentimes 100000 3 = 1720000 := by decide</pre>
      </div>

    {:else if active === 'CFE'}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{n4.cfe.badge}</span>
          <h2>{n4.cfe.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => (cfeCa = 5000)}>{n4.cfe.p1}</button>
        <button type="button" class="pill" onclick={() => (cfeCa = 5001)}>{n4.cfe.p2}</button>
        <button type="button" class="pill" onclick={() => (cfeCa = 32601)}>{n4.cfe.p3}</button>
        <button type="button" class="pill" onclick={() => (cfeCa = 100001)}>{n4.cfe.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="cfe-ca">
            <span>{n4.cfe.ca}</span>
            <span class="sim-field-val">{fmtEur(cfeCa, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="0" max="600000" step="1000" bind:value={cfeCa} aria-label={n4.cfe.ca} />
            <input id="cfe-ca" type="number" bind:value={cfeCa} step="1000" />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="cfe-r">{n4.cfe.munRate}</label>
          <input id="cfe-r" type="number" min="5" max="50" step="0.5" bind:value={cfeRate} />
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val {cfeRes.exempt ? 'is-good' : ''}">{cfeRes.exempt ? n4.cfe.exempt : `${fmtEur(cfeRes.baseMin, lang, 0)} – ${fmtEur(cfeRes.baseMax, lang, 0)}`}</div>
          <div class="sim-metric-lbl">{n4.cfe.baseRange}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(cfeRes.cfeMinEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{n4.cfe.cfeMin} ({cfeRate}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {cfeRes.exempt ? 'is-good' : 'is-alert'}">{fmtEur(cfeRes.cfeMaxEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{n4.cfe.cfeMax} ({cfeRate}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{cfeRes.nextCliff ? fmtEur(cfeRes.nextCliff, lang, 0) : 'Max'}</div>
          <div class="sim-metric-lbl">{n4.cfe.nextCliff}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{n4.cfe.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={n4.cfe.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 0, 600000, 1000, (v) => (cfeCa = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 0, 600000, 1000, (v) => (cfeCa = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          {#each [32600, 100000, 250000, 500000] as th}
            <line x1={cfeX(th)} y1={Y0} x2={cfeX(th)} y2={Y1} stroke="var(--chart-grid)" stroke-dasharray="3 4" />
          {/each}
          <polyline fill="none" stroke="var(--red)" stroke-width="2.4" points={cfeStepPts} />
          <line x1={cfeX(cfeCa)} y1={Y0} x2={cfeX(cfeCa)} y2={Y1} stroke="var(--blue)" stroke-width="1.5" stroke-dasharray="3 3" />
          <circle cx={cfeX(cfeCa)} cy={cfeY(cfeRes.baseMax)} r="5.5" fill="var(--blue)" stroke="#fff" stroke-width="2" />
          <text x="6" y={cfeY(7769) + 4} fill="var(--red)" font-size="10.5" font-weight="700" font-family="var(--mono)">7 769 €</text>
          <text x="6" y={cfeY(4183) + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">4 183 €</text>
          <text x="14" y={Y1 + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">0 €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">0 €</text>
          <text x={cfeX(100000) - 16} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">100k</text>
          <text x={cfeX(250000) - 16} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">250k</text>
          <text x={cfeX(500000) - 16} y="220" fill="var(--red)" font-size="10.5" font-weight="600" font-family="var(--mono)">500k</text>
        </svg>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem cfe_all_6_turnover_cliffs_2026 :
    cfeBaseMinPlafond2026 5000 = 0 ∧ cfeBaseMinPlafond2026 5001 = 597 ∧
    cfeBaseMinPlafond2026 32600 = 1194 ∧ cfeBaseMinPlafond2026 32601 = 2509 ∧ ... := by decide</pre>
      </div>

    {:else if active === 'SALAIRE'}
      {@const salMaxBar = Math.max(salRes.superbrutEuros, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge is-alert">{n4.salaire.badge}</span>
          <h2>{n4.salaire.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { salBrut = 21877; salCadre = false; }}>{n4.salaire.p1}</button>
        <button type="button" class="pill" onclick={() => { salBrut = 45000; salCadre = true; }}>{n4.salaire.p2}</button>
        <button type="button" class="pill" onclick={() => { salBrut = 65628; salCadre = true; }}>{n4.salaire.p3}</button>
        <button type="button" class="pill" onclick={() => { salBrut = 65629; salCadre = true; }}>{n4.salaire.p4}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="sal-brut">
            <span>{n4.salaire.brut}</span>
            <span class="sim-field-val">{fmtEur(salBrut, lang, 0)}</span>
          </label>
          <div class="sim-slider-row">
            <input type="range" min="20000" max="120000" step="1" bind:value={salBrut} aria-label={n4.salaire.brut} />
            <input id="sal-brut" type="number" bind:value={salBrut} step="100" />
          </div>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="sal-stat">{n4.salaire.status}</label>
          <select id="sal-stat" value={salCadre ? '1' : '0'} onchange={(e) => (salCadre = (e.currentTarget as HTMLSelectElement).value === '1')}>
            <option value="0">{n4.salaire.nonCadre}</option>
            <option value="1">{n4.salaire.cadre}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="sal-eff">{n4.salaire.size}</label>
          <select id="sal-eff" value={salEff50 ? '1' : '0'} onchange={(e) => (salEff50 = (e.currentTarget as HTMLSelectElement).value === '1')}>
            <option value="0">{n4.salaire.sizeUnder50}</option>
            <option value="1">{n4.salaire.size50Plus}</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="sal-sit">{n4.salaire.household}</label>
          <select id="sal-sit" bind:value={salSit}>
            <option value="celib">{su.common.part1}</option>
            <option value="celib1">{n4.part15}</option>
            <option value="couple">{su.common.part2}</option>
            <option value="couple1">{n4.part25}</option>
            <option value="couple2">{su.common.part3}</option>
            <option value="couple3">{n4.part4}</option>
            <option value="parentIsole1">{su.common.partIsole}</option>
          </select>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(salRes.netMensuelApresIR, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.salaire.netApresIR}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(salRes.netAvantIREuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.salaire.netAvantIR}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {salRes.above3Smic ? 'is-alert' : ''}">{fmtEur(salRes.superbrutEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.salaire.superbrut}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {salRes.rgduReductionEuros > 0 ? 'is-good' : 'is-alert'}">
            {salRes.rgduReductionEuros > 0 ? '−' : ''}{fmtEur(salRes.rgduReductionEuros, lang, 0)} ({salRes.rgduCoeffPct.toFixed(2)} %)
          </div>
          <div class="sim-metric-lbl">{n4.salaire.rgdu}</div>
        </div>
      </div>

      <div class="sim-chart-wrap">
        <div class="sim-chart-head">
          <span class="sim-chart-title">{n4.salaire.chartTitle}</span>
          <span class="sim-chart-hint">{ex.scrubHint}</span>
        </div>
        <svg
          class="chart is-interactive"
          viewBox="0 0 700 232"
          role="img"
          aria-label={n4.salaire.title}
          onpointerdown={(e) => { scrubbing = true; scrubX(e, X0, X1, 20000, 80000, 250, (v) => (salBrut = v)); }}
          onpointermove={(e) => { if (scrubbing) scrubX(e, X0, X1, 20000, 80000, 250, (v) => (salBrut = v)); }}
          onpointerup={() => (scrubbing = false)}
          onpointerleave={() => (scrubbing = false)}
        >
          <line x1={salX(65629)} y1={Y0} x2={salX(65629)} y2={Y1} stroke="var(--red)" stroke-width="1.2" stroke-dasharray="3 4" />
          <polyline fill="none" stroke="var(--blue)" stroke-width="2.4" points={salPts} />
          {#if salBrut >= 20000 && salBrut <= 80000}
            <line x1={salX(salBrut)} y1={Y0} x2={salX(salBrut)} y2={Y1} stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="2 3" />
            <circle cx={salX(salBrut)} cy={salY(salRes.superbrutEuros)} r="5.5" fill={salRes.above3Smic ? 'var(--red)' : 'var(--blue)'} stroke="#fff" stroke-width="2" />
          {/if}
          <text x={salX(65629) - 175} y={Y0 + 16} fill="var(--red)" font-size="10.5" font-weight="700" font-family="var(--mono)">{n4.salaire.cliffNote}</text>
          <text x="6" y={Y0 + 8} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">120k €</text>
          <text x="6" y={salY(65000) + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">65k €</text>
          <text x="6" y={Y1 + 4} fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">18k €</text>
          <text x={X0} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">20k €</text>
          <text x={salX(45000) - 14} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">45k €</text>
          <text x={salX(65629) - 24} y="220" fill="var(--red)" font-size="10.5" font-weight="700" font-family="var(--mono)">65 629 €</text>
          <text x={X1 - 32} y="220" fill="var(--chart-axis)" font-size="10.5" font-family="var(--mono)">80k €</text>
        </svg>
      </div>

      <div class="sim-bars">
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.salaire.netApresIR} (×12)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-good" style={`width:${(salRes.netApresIREuros / salMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(salRes.netApresIREuros, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.salaire.irEstime}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-warn" style={`width:${(salRes.irEuros / salMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(salRes.irEuros, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.salaire.chargesSal}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${(salRes.chargesSalEuros / salMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(salRes.chargesSalEuros, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.salaire.chargesPat}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-alert" style={`width:${(salRes.chargesPatNetEuros / salMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(salRes.chargesPatNetEuros, lang, 0)}</div>
        </div>
        <div class="sim-breakdown-row" style="border-bottom:none; padding-bottom:0;">
          <span class="sim-breakdown-k">{n4.salaire.coinFiscal}</span>
          <span class="sim-breakdown-v">{salRes.coinFiscalPct.toFixed(1)} %</span>
        </div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem rgdu_3_smic_cliff_over_1300_eur :
    superbrutCentimes 65629 false - superbrutCentimes 65628 false &gt; 130000 := by decide</pre>
      </div>

    {:else if active === 'NICHES'}
      {@const nichMaxBar = Math.max(nichRes.brutPlafonneEuros + nichRes.reductionDonsEuros, nichRes.plafondGlobalEuros, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{n4.niches.badge}</span>
          <h2>{n4.niches.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { nichDepDom = 6000; nichNbEnf = 1; nichDepGarde = 3500; nichNbGarde = 1; nichAutres = 0; nichColuche = 500; nichGen = 0; nichOm = false; }}>{n4.niches.p1}</button>
        <button type="button" class="pill" onclick={() => { nichDepDom = 15000; nichNbEnf = 2; nichDepGarde = 3500; nichNbGarde = 2; nichAutres = 3000; nichColuche = 1000; nichGen = 0; nichOm = false; }}>{n4.niches.p2}</button>
        <button type="button" class="pill" onclick={() => { nichDepDom = 15000; nichNbEnf = 2; nichDepGarde = 3500; nichNbGarde = 2; nichAutres = 5000; nichColuche = 1000; nichGen = 1000; nichOm = true; }}>{n4.niches.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-dom">{n4.niches.depDom}</label>
          <input id="n-dom" type="number" min="0" step="500" bind:value={nichDepDom} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-enf">{n4.niches.nbEnf}</label>
          <input id="n-enf" type="number" min="0" max="10" bind:value={nichNbEnf} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-gar">{n4.niches.depGarde}</label>
          <input id="n-gar" type="number" min="0" step="250" bind:value={nichDepGarde} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-ng">{n4.niches.nbGarde}</label>
          <input id="n-ng" type="number" min="0" max="6" bind:value={nichNbGarde} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-au">{n4.niches.autres}</label>
          <input id="n-au" type="number" min="0" step="500" bind:value={nichAutres} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-col">{n4.niches.donColuche}</label>
          <input id="n-col" type="number" min="0" step="100" bind:value={nichColuche} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-gen">{n4.niches.donGen}</label>
          <input id="n-gen" type="number" min="0" step="100" bind:value={nichGen} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="n-rni">{n4.niches.rni}</label>
          <input id="n-rni" type="number" min="0" step="2000" bind:value={nichRni} />
        </div>
        <div class="sim-field is-wide">
          <label class="sim-check">
            <input type="checkbox" bind:checked={nichOm} />
            {n4.niches.omSofica}
          </label>
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val is-good">{fmtEur(nichRes.totalRetenuEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.niches.totalRetenu}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(nichRes.retenuPlafonneEuros, lang, 0)} / {fmtEur(nichRes.plafondGlobalEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.niches.plafondLbl}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {nichRes.isCapped ? 'is-alert' : ''}">{fmtEur(nichRes.ecreteEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.niches.ecrete}</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val is-good">+{fmtEur(nichRes.reductionDonsEuros, lang, 0)}</div>
          <div class="sim-metric-lbl">{n4.niches.redDons}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{n4.niches.chartTitle}</div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.niches.creditDom}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${(nichRes.creditDomEuros / nichMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(nichRes.creditDomEuros, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.niches.creditGarde}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${(nichRes.creditGardeEuros / nichMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(nichRes.creditGardeEuros, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.niches.autres}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-warn" style={`width:${(nichRes.autresNichesEuros / nichMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(nichRes.autresNichesEuros, lang, 0)}</div>
        </div>
        {#if nichRes.ecreteEuros > 0}
          <div class="sim-bar-row">
            <div class="sim-bar-lbl">{n4.niches.ecrete}</div>
            <div class="sim-bar-track"><div class="sim-bar-fill is-alert" style={`width:${(nichRes.ecreteEuros / nichMaxBar) * 100}%`}></div></div>
            <div class="sim-bar-num">−{fmtEur(nichRes.ecreteEuros, lang, 0)}</div>
          </div>
        {/if}
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{n4.niches.redDons}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-good" style={`width:${(nichRes.reductionDonsEuros / nichMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">+{fmtEur(nichRes.reductionDonsEuros, lang, 0)}</div>
        </div>
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem donations_escape_10000_global_niche_cap :
    avantageFiscalRetenuCentimes 15000 2 3500 2 300000 1000 0 80000 false = 1075000 := by decide</pre>
      </div>

    {:else}
      {@const lpfSave = Math.max(0, lpfBaseNoRelief.totalPenalitesEuros - lpfRes.totalPenalitesEuros)}
      {@const lpfMaxBar = Math.max(lpfDroits + lpfBaseNoRelief.totalPenalitesEuros, 1)}
      <div class="sim-stage-head">
        <div>
          <span class="sim-badge">{su.lpf.badge}</span>
          <h2>{su.lpf.title}</h2>
        </div>
        <div class="sim-stage-actions">
          <button type="button" class="sim-reset-btn" onclick={copyShareLink}>{copiedLink ? n4.copied : n4.copyLink}</button>
          <button type="button" class="sim-reset-btn" onclick={resetCurrent}>{ex.reset}</button>
          <a class="proof-link" href={proofHref} target="_blank" rel="noopener">{tc.viewProof}</a>
        </div>
      </div>

      <div class="sim-presets">
        <span class="sim-presets-lbl">{ex.scenarios}</span>
        <button type="button" class="pill" onclick={() => { lpfCirc = 'standard'; lpfMode = 'spontanee1727V'; lpfMois = 24; }}>{ex.lpf.p1}</button>
        <button type="button" class="pill" onclick={() => { lpfCirc = 'manquementDelibere'; lpfMode = 'aucune'; lpfMois = 24; }}>{ex.lpf.p2}</button>
        <button type="button" class="pill" onclick={() => { lpfCirc = 'activiteOcculte'; lpfMode = 'aucune'; lpfMois = 36; }}>{ex.lpf.p3}</button>
      </div>

      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-yr">{su.lpf.year}</label>
          <input id="lpf-yr" type="number" min="2015" max="2030" bind:value={lpfAnnee} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-imp">{ex.fields.taxType}</label>
          <select id="lpf-imp" bind:value={lpfImp}>
            {#each Object.entries(su.lpf.impOpts) as [k, lbl]}
              <option value={k}>{lbl}</option>
            {/each}
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-circ">{ex.fields.circumstance}</label>
          <select id="lpf-circ" bind:value={lpfCirc}>
            {#each Object.entries(su.lpf.circOpts) as [k, lbl]}
              <option value={k}>{lbl}</option>
            {/each}
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-mode">{ex.fields.regularization}</label>
          <select id="lpf-mode" bind:value={lpfMode}>
            {#each Object.entries(su.lpf.modeOpts) as [k, lbl]}
              <option value={k}>{lbl}</option>
            {/each}
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-d">{su.lpf.duties}</label>
          <input id="lpf-d" type="number" bind:value={lpfDroits} step="1000" />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="lpf-m">{su.lpf.months}</label>
          <input id="lpf-m" type="number" min="0" max="120" bind:value={lpfMois} />
        </div>
      </div>

      <div class="sim-metrics">
        <div class="sim-metric">
          <div class="sim-metric-val">31/12/{lpfRes.anneePrescription}</div>
          <div class="sim-metric-lbl">{su.lpf.endLbl} ({lpfRes.delaiAnnees} {su.lpf.yearsUnit})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(lpfRes.interetsEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.lpf.intLbl} ({lpfRes.tauxMensuelPct.toFixed(2)}%{su.lpf.perMonth})</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val {lpfRes.majorationEuros > 0 ? 'is-alert' : ''}">{fmtEur(lpfRes.majorationEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.lpf.majLbl} ({lpfRes.majPct}%)</div>
        </div>
        <div class="sim-metric">
          <div class="sim-metric-val">{fmtEur(lpfRes.totalPenalitesEuros, lang, 2)}</div>
          <div class="sim-metric-lbl">{su.lpf.totLbl}</div>
        </div>
      </div>

      <div class="sim-bars">
        <div class="sim-chart-title" style="margin-bottom:4px;">{ex.lpf.timelineTitle}</div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{su.lpf.duties}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-blue" style={`width:${(lpfDroits / lpfMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(lpfDroits, lang, 0)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{su.lpf.intLbl}</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-warn" style={`width:${(lpfRes.interetsEuros / lpfMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(lpfRes.interetsEuros, lang, 2)}</div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-lbl">{su.lpf.majLbl} ({lpfRes.majPct}%)</div>
          <div class="sim-bar-track"><div class="sim-bar-fill is-alert" style={`width:${(lpfRes.majorationEuros / lpfMaxBar) * 100}%`}></div></div>
          <div class="sim-bar-num">{fmtEur(lpfRes.majorationEuros, lang, 2)}</div>
        </div>
        {#if lpfSave > 0}
          <div class="sim-breakdown-row" style="border-bottom:none; padding-bottom:0;">
            <span class="sim-breakdown-k">{ex.lpf.errorRightSave}</span>
            <span class="sim-breakdown-v is-good">−{fmtEur(lpfSave, lang, 2)}</span>
          </div>
        {/if}
      </div>

      <div class="sim-proof-box">
        <span class="sim-badge">{ex.leanTheorem}</span>
        <pre>theorem droit_a_lerreur_halves_late_interest (droits mois : Nat) :
    interetsRetardCentimes droits mois .spontanee1727V .standard ≤
    interetsRetardCentimes droits mois .aucune .standard</pre>
      </div>
    {/if}
  </section>
</div>

<ShareCardModal
  open={simShareOpen}
  {lang}
  cardSpec={simCardSpec}
  shareUrl={simShareUrl}
  shareText={`${simCardSpec.title} — ${simCardSpec.subtitle}`}
  filename={`impots-dev-${active.toLowerCase()}-2026.png`}
  onClose={() => { simShareOpen = false; }}
/>
