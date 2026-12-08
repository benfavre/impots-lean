import {
  calcIR2026,
  calcCDHRPurePFU,
  calcPFU2026,
  calcIFI2026,
  calcDMTO2026,
  calcIS2026,
  calcCFE2026,
  calcPER2026,
  calcBSPCEAGA2026,
  calcSalaireBrutNet2026,
  calcNichesFiscales2026,
  calcMalusCIBS2026,
  calcTaxeSalaires2026,
  type SitIR,
} from './tax2026';
import type { FiscalProfile2026 } from './profileStore';
import { computeEstateAndSuccession, computeTaxOptimizations } from './wealthOptimizer';
import { computeClaimableAides2026 } from './aides2026';
import { verifyPQVaultSignature, type PQVaultRecord, CIPHER_SUITE, VAULT_VERSION } from './pqVault';
import ov from '../data/overview.json';
import defects from '../data/defects.json';

export interface HostCommandState {
  getProfile: () => FiscalProfile2026 | null;
  getVault: () => PQVaultRecord | null;
}

export function runImpotsCalc(args: string[], state: HostCommandState): string {
  const [cmdRaw, ...rest] = args;
  const cmd = (cmdRaw || 'help').toLowerCase();
  const n = (idx: number, def: number) => {
    const v = Number(rest[idx]);
    return Number.isFinite(v) ? v : def;
  };

  switch (cmd) {
    case 'salaire': {
      const brut = n(0, 65629);
      const cadre = rest[1] !== 'non-cadre';
      const eff50 = rest[2] === '50+';
      const r = calcSalaireBrutNet2026(brut, cadre, eff50, 'celib');
      return JSON.stringify({
        domain: 'SALAIRE (CSS L241-13 · RGDU 2026)',
        brutAnnuel: r.brutEuros,
        netAvantIR: r.netAvantIREuros,
        irAnnuel: r.irEuros,
        netMensuelApresIR: Number(r.netMensuelApresIR.toFixed(2)),
        superbrutEmployeur: r.superbrutEuros,
        rgduReduction: r.rgduReductionEuros,
        rgduCoeffPct: r.rgduCoeffPct,
        above3SmicCliff: r.above3Smic,
        coinFiscalPct: Number(r.coinFiscalPct.toFixed(2)),
      }, null, 2) + '\n';
    }
    case 'ir': {
      const rev = n(0, 50000);
      const sit = (rest[1] as SitIR) || 'celib';
      const fp = rest[2] !== 'nofp';
      const r = calcIR2026(rev, sit, 'metro', fp);
      return JSON.stringify({
        domain: 'IR 2026 (CGI Art. 197)',
        revenuDeclare: rev,
        fraisProDeduction: r.fraisProDeduction,
        rni: r.rni,
        parts: r.parts,
        irEuros: r.irCents / 100,
        decoteEuros: r.decCents / 100,
        cehrEuros: r.cehrCents / 100,
        totalEuros: r.totalCents / 100,
      }, null, 2) + '\n';
    }
    case 'cdhr': {
      const rev = n(0, 310000);
      const couple = rest[1] === 'couple';
      const kids = n(2, 0);
      return JSON.stringify({ domain: 'CDHR 2026 (CGI 224 · LFSS 2026)', ...calcCDHRPurePFU(rev, couple, kids) }, null, 2) + '\n';
    }
    case 'niches': {
      const dom = n(0, 15000);
      const enf = n(1, 2);
      const garde = n(2, 3500);
      const coluche = n(3, 1000);
      return JSON.stringify({
        domain: 'NICHES FISCALES (CGI 200-0 A)',
        ...calcNichesFiscales2026(dom, enf, garde, Math.min(enf, 2), 3000, coluche, 0, 80000, false),
      }, null, 2) + '\n';
    }
    case 'ifi':
      return JSON.stringify({ domain: 'IFI 2026 (CGI 964/977)', ...calcIFI2026(n(0, 1300001)) }, null, 2) + '\n';
    case 'dmto':
      return JSON.stringify({ domain: 'DMTO 2026 (5.00% LF26)', ...calcDMTO2026(n(0, 300000), 'ancienDept500') }, null, 2) + '\n';
    case 'pfu':
      return JSON.stringify({ domain: 'PFU 31.4% vs Barème', ...calcPFU2026(n(0, 10000), n(1, 30)) }, null, 2) + '\n';
    case 'is':
      return JSON.stringify({ domain: 'IS PME (CGI 219)', ...calcIS2026(n(0, 50000), n(1, 10000001)) }, null, 2) + '\n';
    case 'cfe':
      return JSON.stringify({ domain: 'CFE 2026 (CGI 1647 D)', ...calcCFE2026(n(0, 35000), n(1, 26.5)) }, null, 2) + '\n';
    case 'per':
      return JSON.stringify({ domain: 'PER 2026 (PASS 48 060 €)', ...calcPER2026(n(0, 100000), n(1, 10000), 0, n(2, 41), n(3, 30)) }, null, 2) + '\n';
    case 'bspce':
      return JSON.stringify({ domain: 'BSPCE (LFSS 2026)', ...calcBSPCEAGA2026('bspce', n(0, 100000), n(1, 2), 30) }, null, 2) + '\n';
    case 'malus':
      return JSON.stringify({ domain: 'CIBS Malus 2026', ...calcMalusCIBS2026(n(0, 155), n(1, 1750), 0, false) }, null, 2) + '\n';
    case 'ts':
      return JSON.stringify({ domain: 'Taxe sur les Salaires 2026', ...calcTaxeSalaires2026(n(0, 18627), 1, 'metropole', false) }, null, 2) + '\n';
    case 'succession': {
      const p = state.getProfile();
      if (!p) {
        return 'PQ Vault locked. Unlock your Post-Quantum Profile to compute succession & estate taxes from /impots/profile.json.\n';
      }
      const est = computeEstateAndSuccession(p);
      return JSON.stringify({
        domain: 'SUCCESSION & PATRIMOINE 2026 (CGI 777, 779, 796-0 bis, 990 I, 669)',
        situationFamiliale: p.situationFamiliale,
        nbHeritiers: est.nbHeritiers,
        lienEffectif: est.lienEffectif,
        patrimoineBrutTotal: est.patrimoineBrutTotal,
        dettesImmobilieres: est.immoDettes,
        patrimoineNetTotal: est.patrimoineNetTotal,
        assietteIFI: est.assietteIFI,
        abattementRP30: est.abattementRP30,
        ifiEstime: est.ifiEstime,
        droitsCivilsTotal: est.droitsCivilsTotal,
        droitsAV990ITotal: est.droitsAV990ITotal,
        droitsAV757BTotal: est.droitsAV757BTotal,
        droitsSuccessionTotal: est.droitsSuccessionTotal,
        netTransmisTotal: est.netTransmisTotal,
        tauxMoyenTransmissionPct: Number(est.tauxMoyenTransmissionPct.toFixed(2)),
        demembrementArt669NpPct: est.demembrementNpPct,
        economieDemembrement: est.economieDemembrement,
      }, null, 2) + '\n';
    }
    case 'aides': {
      const p = state.getProfile();
      if (!p) {
        return 'PQ Vault locked. Unlock your Post-Quantum Profile to check all 2026 claimable aides.\n';
      }
      const rep = computeClaimableAides2026(p);
      return JSON.stringify({
        domain: 'AIDES & DROITS RÉCLAMABLES 2026 (CAF · DGFiP · ANAH · Énergie · LEP)',
        rfrEstime: rep.rfrEstime,
        partsFiscales: rep.partsFiscales,
        unitesConsommation: rep.uc,
        rfrParUc: rep.rfrParUc,
        maPrimeRenovProfil: rep.maPrimeRenovProfil,
        aidesEligibles: rep.eligibleCount,
        totalAnnuelEstimeEuros: rep.totalAnnualEligibleEuros,
        aides: rep.aides.map((a) => ({
          id: a.id,
          statut: a.status,
          nom: a.name,
          organisme: a.agency,
          estimationAnnuelleEuros: a.annualEstimateEuros,
          article: a.article,
          portail: a.claimUrl,
        })),
      }, null, 2) + '\n';
    }
    case 'optimize': {
      const p = state.getProfile();
      if (!p) {
        return 'PQ Vault locked. Unlock your Post-Quantum Profile to generate tax & succession optimizations.\n';
      }
      const rep = computeTaxOptimizations(p);
      return JSON.stringify({
        domain: 'OPTIMISATION FISCALE & PATRIMONIALE 2026 (noyau Lean 4)',
        economiesAnnuellesIR: rep.totalAnnualSavings,
        economiesTransmission: rep.totalTransmissionSavings,
        totalPotentiel: rep.totalCombinedSavings,
        leviersDetectes: rep.suggestions.map((s) => ({
          id: s.id,
          priorite: s.priority,
          article: s.article,
          titre: s.title,
          economieEstimeeEuros: s.estimatedSavingsEuros,
          horizon: s.horizon,
        })),
      }, null, 2) + '\n';
    }
    case 'profile': {
      const p = state.getProfile();
      if (!p) {
        return 'PQ Vault locked. Unlock your Post-Quantum Profile on /profile/ (or via Security Key) to mount /impots/profile.json.\n';
      }
      const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
      const ir = calcIR2026(Math.round(sal.netAvantIREuros), p.sitIR, p.domIR, p.fraisPro10);
      const niches = calcNichesFiscales2026(
        p.depensesEmploiDomicile, p.nbEnfantsCharge, p.depensesGardeEnfant,
        p.nbEnfantsMoins6Ans, p.autresNichesPlafonnees, p.donColuche, p.donInteretGeneral,
        ir.rni, p.plafondOutreMerSofica,
      );
      const ifi = calcIFI2026(p.patrimoineImmoNetIFI);
      const pfu = calcPFU2026(p.dividendesBruts, p.tmiEstime);
      const per = calcPER2026(p.perRevenuProN1, p.perVersement, p.perReport3Ans, p.tmiEstime, Math.max(0, p.tmiEstime - 11));
      return JSON.stringify({
        profileLabel: p.label,
        encryptedSource: '/impots/profile.json (RAM-only 9p mount)',
        salaireNetMensuelApresIR: Number(sal.netMensuelApresIR.toFixed(2)),
        superbrutEmployeur: sal.superbrutEuros,
        rgduReduction: sal.rgduReductionEuros,
        irEstimeAnnuel: ir.totalCents / 100,
        nichesRetenues: niches.totalRetenuEuros,
        nichesEcretees: niches.ecreteEuros,
        ifiEstime: ifi.ifiEuros,
        dividendesOptimal: pfu.winnerIsBar ? 'Barème' : 'PFU 31.4%',
        perPlafond2026: per.plafondAnnuel,
      }, null, 2) + '\n';
    }
    default:
      return [
        'impots-calc — Lean 4.33.1 verified 2026 French tax CLI (running inside unkernel.dev)',
        'Usage:',
        '  impots-calc salaire [brut=65629] [cadre|non-cadre] [50+]',
        '  impots-calc ir [revenu=50000] [celib|couple|couple2] [nofp]',
        '  impots-calc cdhr [revenu=310000] [couple] [enfants]',
        '  impots-calc niches [dom=15000] [enf=2] [garde=3500] [coluche=1000]',
        '  impots-calc ifi [patrimoine=1300001]',
        '  impots-calc dmto [prix=300000] | pfu [div=10000] [tmi=30]',
        '  impots-calc is [benef=50000] [ca=10000001] | cfe [ca=35000]',
        '  impots-calc per [rev=100000] [verse=10000] | bspce [gain=100000] [ans=2]',
        '  impots-calc malus [co2=155] [kg=1750] | ts [rem=18627]',
        '  impots-calc profile     (evaluates unlocked Post-Quantum Profile)',
        '  impots-calc succession  (estate, AV 990 I/757 B & Art. 669 démembrement)',
        '  impots-calc optimize    (ranked 2026 IR & succession tax optimizations)',
        '  impots-calc aides       (CAF, DGFiP, ANAH, LEP & Chèque énergie 2026)',
        '',
      ].join('\n');
  }
}

export function runImpotsAudit(args: string[]): string {
  const sub = (args[0] || 'summary').toLowerCase();
  if (sub === 'sunset') {
    const rows = defects.top_cliffs
      .filter((c) => c.target_date_fin === '2027-01-01')
      .slice(0, 12)
      .map((c) => `${c.target_id.padEnd(20)} callers=${String(c.referencing_vigueur_count).padStart(3)}  date_fin=${c.target_date_fin}`);
    return ['=== 2027-01-01 SUNSET RADAR (ABROGE_DIFF) ===', ...rows, ''].join('\n');
  }
  if (sub === 'css') {
    const css = ((ov as any).css_verified_articles || []) as { article: string; legi_id: string; role: string }[];
    return [
      `=== CODE DE LA SÉCURITÉ SOCIALE (${(ov as any).css_articles_indexed || 0} articles) ===`,
      ...css.map((c) => `${c.article.padEnd(12)} ${(c.legi_id || '').padEnd(22)} ${c.role}`),
      '',
    ].join('\n');
  }
  if (sub === 'defects') {
    return JSON.stringify({
      unicodeTypos: ov.unicode_typos,
      danglingRepealedOperative: ov.dangling_repealed_operative,
      deadSubdivisions: ov.dead_subdivisions,
      wrongPrefixes: ov.wrong_prefixes,
      mutualCycles: ov.mutual_cycles,
      cliffs2027: ov.cliffs_2027,
      plfFindingsTotal: ov.plf_findings_total,
    }, null, 2) + '\n';
  }
  return JSON.stringify({
    leanVersion: ov.lean_version,
    leanBuildJobs: ov.lean_build_jobs,
    leanTheorems: ov.lean_proofs_total,
    taxDomains: ov.tax_domains,
    fuzzTotalCases: ov.fuzz_total_cases,
    fuzzDiscrepancies: ov.fuzz_discrepancies,
    totalArticles: ov.total_articles,
    cssArticlesIndexed: (ov as any).css_articles_indexed,
    bofipDocsAudited: ov.bofip_docs_audited,
    plfFindingsTotal: ov.plf_findings_total,
  }, null, 2) + '\n';
}

export function runImpotsPq(args: string[], state: HostCommandState): string {
  const sub = (args[0] || 'status').toLowerCase();
  const vault = state.getVault();
  const profile = state.getProfile();
  if (sub === 'verify') {
    if (!vault) return 'No local Post-Quantum Vault found in IndexedDB. Create one at /profile/.\n';
    const check = verifyPQVaultSignature(vault);
    return JSON.stringify({
      version: vault.version,
      cipherSuite: vault.cipherSuite,
      fingerprintHex: vault.publicKeys.fingerprintHex,
      mlDsa87Valid: check.valid,
      fingerprintMatches: check.fingerprintMatches,
      unlockMode: vault.unlockMode,
      updatedAt: vault.updatedAt,
    }, null, 2) + '\n';
  }
  return JSON.stringify({
    vaultVersion: VAULT_VERSION,
    cipherSuite: CIPHER_SUITE,
    vaultPresentInIDB: Boolean(vault),
    unlockedInRam: Boolean(profile),
    mountedAt: profile ? '/impots/profile.json' : null,
    unlockMode: vault?.unlockMode ?? null,
    webauthnKey: vault?.webauthn ? {
      label: vault.webauthn.keyLabel,
      prfSupported: vault.webauthn.prfSupported,
      rpId: vault.webauthn.rpId,
    } : null,
    fingerprintHex: vault?.publicKeys.fingerprintHex ?? null,
  }, null, 2) + '\n';
}
