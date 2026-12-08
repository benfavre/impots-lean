<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import {
    calcIR2026,
    calcSalaireBrutNet2026,
    calcNichesFiscales2026,
    calcIFI2026,
    calcPFU2026,
    calcPER2026,
    type SitIR,
    type DomIR,
  } from '../lib/tax2026';
  import {
    createDefaultProfile,
    getGuestDraft,
    setGuestDraft,
    clearGuestDraft,
    subscribeUnlockedSession,
    setUnlockedSession,
    updateSessionProfile,
    lockAndZeroizeSession,
    normalizeProfile,
    type FiscalProfile2026,
    type UnlockedSession,
  } from '../lib/profileStore';
  import { computeEstateAndSuccession, computeTaxOptimizations, syncDerivedProfileTotals } from '../lib/wealthOptimizer';
  import { computeClaimableAides2026 } from '../lib/aides2026';
  import {
    loadVaultFromIDB,
    saveVaultToIDB,
    unlockPQVault,
    updatePQVaultPayload,
    authenticateSecurityKey,
    zeroize,
    type PQVaultRecord,
  } from '../lib/pqVault';
  import { runImpotsAudit, runImpotsCalc, runImpotsPq } from '../lib/unkernelCommands';
  import { downloadFiscalDossierPdf, printFiscalDossier } from '../lib/pdfReport';
  import DockResultCard, { type RichCalcKind, type RichCalcRun } from './DockResultCard.svelte';
  import ov from '../data/overview.json';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const copy = {
    fr: {
      title: 'unkernel.dev · Profil PQ',
      tabProfile: 'Profil',
      tabCalc: 'Calculs',
      tabMachine: 'Machine',
      bootWasm: 'Boot Linux 7.x',
      booting: 'Boot…',
      haltWasm: 'Stop VM',
      wasmLive: 'Linux 7.x Wasm',
      cliMode: 'CLI local',
      autoRun: 'Auto-run',
      saveBtn: 'Chiffrer & sauver',
      savedOk: 'Scellé ML-DSA-87 ✓',
      dirtyTag: 'Modifié en RAM',
      syncedTag: 'ML-KEM-1024 ✓',
      exportBtn: 'Export .pq',
      lockTitle: 'Verrouiller & effacer RAM',
      minTitle: 'Réduire (barre Gmail)',
      expandTitle: 'Ouvrir en dock flottant',
      sideTitle: 'Ancrer en panneau droit (pousse le site)',
      composeTitle: 'Revenir en dock flottant',
      fullTitle: 'Plein écran',
      exitFullTitle: 'Quitter le plein écran',
      pdfBtn: 'PDF',
      pdfTitle: 'Télécharger le dossier complet en PDF (100 % local)',
      printTitle: 'Imprimer le dossier / Sauvegarder PDF A4',
      closeUnlock: 'Fermer',
      consoleTitle: 'Sortie machine unkernel.dev',
      cmdPlaceholder: 'impots-calc salaire 65629, cat /impots/profile.json, uname -a…',
      run: 'Run',
      clear: 'Effacer',
      subTabs: ['Famille', 'Biens', 'Assur. & Épargne', 'Revenus', 'Pro'],
      kpiNet: 'Net / mois',
      kpiIr: 'IR estimé',
      kpiSuper: 'Superbrut',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Déverrouiller votre coffre PQ',
      unlockDesc: 'Accédez à votre profil chiffré et à la machine unkernel.dev directement depuis cette page.',
      unlockPasskey: 'Déverrouiller avec Passkey / FIDO2',
      unlockPass: 'Déverrouiller le coffre',
      passPlaceholder: 'Phrase secrète du coffre…',
      fullProfile: 'Ouvrir la page complète /profile/ →',
      calcActions: [
        { key: 'aides', title: 'Mes aides 2026', sub: 'CAF, DGFiP, ANAH, LEP & Énergie' },
        { key: 'optimize', title: 'Optimiser mes impôts', sub: 'Leviers IR, PER, AV & Art. 669' },
        { key: 'succession', title: 'Droits de succession', sub: 'CGI 777/779, AV 990 I & Art. 669' },
        { key: 'profile', title: 'Synthèse complète', sub: 'impots-calc profile' },
        { key: 'salaire', title: 'Salaire & RGDU', sub: 'Brut → Net + falaise 3×SMIC' },
        { key: 'ir', title: 'IR 2026 (Art. 197)', sub: 'Barème, décote & CEHR' },
        { key: 'niches', title: 'Niches (10 k€)', sub: 'Plafonnement global & dons' },
        { key: 'pfu', title: 'PFU 31,4 % vs Barème', sub: 'Arbitrage dividendes' },
        { key: 'per', title: 'Plafond PER 2026', sub: 'PASS 48 060 € & économie IR' },
        { key: 'ifi', title: 'IFI 2026 (CGI 964)', sub: 'Abatt. 30 % RP & seuil 1,3 M€' },
      ],
    },
    en: {
      title: 'unkernel.dev · PQ Profile',
      tabProfile: 'Profile',
      tabCalc: 'Run Calcs',
      tabMachine: 'Machine',
      bootWasm: 'Boot Linux 7.x',
      booting: 'Booting…',
      haltWasm: 'Halt VM',
      wasmLive: 'Linux 7.x Wasm',
      cliMode: 'Local CLI',
      autoRun: 'Auto-run',
      saveBtn: 'Encrypt & Save',
      savedOk: 'ML-DSA-87 Sealed ✓',
      dirtyTag: 'Edited in RAM',
      syncedTag: 'ML-KEM-1024 ✓',
      exportBtn: 'Export .pq',
      lockTitle: 'Lock & Zeroize RAM',
      minTitle: 'Minimize dock',
      expandTitle: 'Open floating dock',
      sideTitle: 'Dock right sidepanel (pushes site left)',
      composeTitle: 'Switch to floating compose dock',
      fullTitle: 'Fullscreen cockpit',
      exitFullTitle: 'Exit fullscreen',
      pdfBtn: 'PDF',
      pdfTitle: 'Download complete PDF dossier (100% client-side)',
      printTitle: 'Print A4 dossier / Save as PDF',
      closeUnlock: 'Close',
      consoleTitle: 'unkernel.dev machine stream',
      cmdPlaceholder: 'impots-calc salaire 65629, cat /impots/profile.json, uname -a…',
      run: 'Run',
      clear: 'Clear',
      subTabs: ['Family', 'Assets', 'Insurance', 'Income', 'Business'],
      kpiNet: 'Net / mo',
      kpiIr: 'Est. IR',
      kpiSuper: 'Employer cost',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Unlock your PQ Vault',
      unlockDesc: 'Access your encrypted fiscal profile and live unkernel.dev machine right from this page.',
      unlockPasskey: 'Unlock with Passkey / FIDO2',
      unlockPass: 'Unlock Vault',
      passPlaceholder: 'Vault passphrase…',
      fullProfile: 'Open full /profile/ workspace →',
      calcActions: [
        { key: 'aides', title: 'Claimable Aides 2026', sub: 'CAF, DGFiP, ANAH, LEP & Energy' },
        { key: 'optimize', title: 'Optimize My Taxes', sub: 'IR, PER, Life Ins. & Art. 669' },
        { key: 'succession', title: 'Inheritance Tax', sub: 'CGI 777/779, 990 I & Art. 669' },
        { key: 'profile', title: 'Full Profile Synthesis', sub: 'impots-calc profile' },
        { key: 'salaire', title: 'Salary & RGDU Cliff', sub: 'Gross → Net + 3×SMIC cliff' },
        { key: 'ir', title: 'Income Tax 2026', sub: 'CGI 197 brackets & décote' },
        { key: 'niches', title: 'Tax Credits (10k cap)', sub: 'CGI 200-0 A cap & gifts' },
        { key: 'pfu', title: 'PFU 31.4% vs Scale', sub: 'Dividend optimization' },
        { key: 'per', title: 'PER 2026 Cap', sub: 'PASS €48,060 & IR saving' },
        { key: 'ifi', title: 'Wealth Tax IFI 2026', sub: '30% RP discount & €1.3M cliff' },
      ],
    },
    de: {
      title: 'unkernel.dev · PQ-Profil',
      tabProfile: 'Profil',
      tabCalc: 'Rechner',
      tabMachine: 'Maschine',
      bootWasm: 'Linux 7.x starten',
      booting: 'Startet…',
      haltWasm: 'VM stoppen',
      wasmLive: 'Linux 7.x Wasm',
      cliMode: 'Lokale CLI',
      autoRun: 'Auto-run',
      saveBtn: 'Verschlüsseln',
      savedOk: 'ML-DSA-87 signiert ✓',
      dirtyTag: 'Im RAM geändert',
      syncedTag: 'ML-KEM-1024 ✓',
      exportBtn: 'Export .pq',
      lockTitle: 'Sperren & RAM löschen',
      minTitle: 'Minimieren',
      expandTitle: 'Dock öffnen',
      sideTitle: 'Rechtes Seitenpanel (schiebt Seite links)',
      composeTitle: 'Schwebendes Dock',
      fullTitle: 'Vollbildmodus',
      exitFullTitle: 'Vollbild beenden',
      pdfBtn: 'PDF',
      pdfTitle: 'Komplettes PDF-Dossier lokal herunterladen',
      printTitle: 'A4-Dossier drucken / als PDF speichern',
      closeUnlock: 'Schließen',
      consoleTitle: 'unkernel.dev Maschinen-Stream',
      cmdPlaceholder: 'impots-calc salaire 65629, cat /impots/profile.json, uname -a…',
      run: 'Run',
      clear: 'Leeren',
      subTabs: ['Familie', 'Immobilien', 'Vers./Sparen', 'Einkommen', 'Firma'],
      kpiNet: 'Netto / Mon.',
      kpiIr: 'IR 2026',
      kpiSuper: 'AG-Kosten',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'PQ-Tresor entsperren',
      unlockDesc: 'Entsperren Sie Ihr Profil und die unkernel.dev-Maschine direkt auf dieser Seite.',
      unlockPasskey: 'Mit Passkey / FIDO2 entsperren',
      unlockPass: 'Tresor entsperren',
      passPlaceholder: 'Passphrase…',
      fullProfile: 'Vollständige /profile/-Seite →',
      calcActions: [
        { key: 'aides', title: 'Förderungen 2026', sub: 'CAF, DGFiP, ANAH, LEP & Energie' },
        { key: 'optimize', title: 'Steuern optimieren', sub: 'IR, PER, AV & Art. 669' },
        { key: 'succession', title: 'Erbschaftsteuer', sub: 'CGI 777/779, 990 I & Art. 669' },
        { key: 'profile', title: 'Gesamtsynthese', sub: 'impots-calc profile' },
        { key: 'salaire', title: 'Gehalt & RGDU', sub: 'Brutto → Netto + 3×SMIC' },
        { key: 'ir', title: 'Einkommensteuer 2026', sub: 'CGI 197 Tarif & Décote' },
        { key: 'niches', title: 'Steuerabzüge (10k)', sub: 'CGI 200-0 A & Spenden' },
        { key: 'pfu', title: 'PFU 31,4 % vs Tarif', sub: 'Dividendenvergleich' },
        { key: 'per', title: 'PER-Limit 2026', sub: 'PASS 48.060 €' },
        { key: 'ifi', title: 'IFI 2026', sub: '30 % RP-Abzug & 1,3-Mio.-Schwelle' },
      ],
    },
    es: {
      title: 'unkernel.dev · Perfil PQ',
      tabProfile: 'Perfil',
      tabCalc: 'Cálculos',
      tabMachine: 'Máquina',
      bootWasm: 'Iniciar Linux 7.x',
      booting: 'Iniciando…',
      haltWasm: 'Detener VM',
      wasmLive: 'Linux 7.x Wasm',
      cliMode: 'CLI local',
      autoRun: 'Auto-run',
      saveBtn: 'Cifrar y guardar',
      savedOk: 'Sellado ML-DSA-87 ✓',
      dirtyTag: 'Editado en RAM',
      syncedTag: 'ML-KEM-1024 ✓',
      exportBtn: 'Exportar .pq',
      lockTitle: 'Bloquear y borrar RAM',
      minTitle: 'Minimizar dock',
      expandTitle: 'Abrir dock flotante',
      sideTitle: 'Panel lateral derecho (empuja el sitio)',
      composeTitle: 'Volver a dock flotante',
      fullTitle: 'Pantalla completa',
      exitFullTitle: 'Salir de pantalla completa',
      pdfBtn: 'PDF',
      pdfTitle: 'Descargar dossier PDF completo (100 % local)',
      printTitle: 'Imprimir dossier A4 / Guardar PDF',
      closeUnlock: 'Cerrar',
      consoleTitle: 'Consola en vivo unkernel.dev',
      cmdPlaceholder: 'impots-calc salaire 65629, cat /impots/profile.json, uname -a…',
      run: 'Run',
      clear: 'Limpiar',
      subTabs: ['Familia', 'Bienes', 'Seguros/Ahorro', 'Ingresos', 'Empresa'],
      kpiNet: 'Neto / mes',
      kpiIr: 'IR 2026',
      kpiSuper: 'Coste emp.',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Desbloquear bóveda PQ',
      unlockDesc: 'Abre tu perfil cifrado y la máquina unkernel.dev directamente desde esta página.',
      unlockPasskey: 'Desbloquear con Passkey / FIDO2',
      unlockPass: 'Desbloquear bóveda',
      passPlaceholder: 'Frase secreta…',
      fullProfile: 'Abrir página completa /profile/ →',
      calcActions: [
        { key: 'aides', title: 'Ayudas 2026', sub: 'CAF, DGFiP, ANAH, LEP y Energía' },
        { key: 'optimize', title: 'Optimizar impuestos', sub: 'IR, PER, Seguro Vida y Art. 669' },
        { key: 'succession', title: 'Sucesiones 2026', sub: 'CGI 777/779, 990 I y Art. 669' },
        { key: 'profile', title: 'Síntesis completa', sub: 'impots-calc profile' },
        { key: 'salaire', title: 'Salario y RGDU', sub: 'Bruto → Neto + 3×SMIC' },
        { key: 'ir', title: 'IR 2026 (Art. 197)', sub: 'Tramos, décote y CEHR' },
        { key: 'niches', title: 'Deducciones (10k)', sub: 'Tope global y donaciones' },
        { key: 'pfu', title: 'PFU 31,4 % vs Escala', sub: 'Optimización dividendos' },
        { key: 'per', title: 'Tope PER 2026', sub: 'PASS 48 060 €' },
        { key: 'ifi', title: 'IFI 2026', sub: 'Dto. 30 % RP y umbral 1,3 M€' },
      ],
    },
  };
  let t = $derived(copy[lang]);

  type DockMode = 'minimized' | 'compose' | 'sidepanel' | 'fullscreen';
  type DockTab = 'profile' | 'calc' | 'machine';

  const MODE_STORAGE_KEY = 'impots-unkernel-dock-mode-v1';
  const WIDTH_STORAGE_KEY = 'impots-unkernel-dock-width-v1';
  const CONSOLE_OPEN_KEY = 'impots-unkernel-console-open-v1';
  const CONSOLE_H_KEY = 'impots-unkernel-console-h-v1';
  const MISSIONS_STORAGE_KEY = 'impots-gamify-missions-v1';

  type MissionId = 'aides' | 'optimize' | 'succession' | 'edit' | 'pdf' | 'vault';

  interface MissionDef {
    id: MissionId;
    xp: number;
    label: string;
    badge: string;
  }

  let missionsOpen = $state(false);
  let completedMissions = $state<MissionId[]>([]);
  let xpToast = $state<string | null>(null);
  let xpToastTimer: ReturnType<typeof setTimeout> | null = null;

  const missionDefs = $derived<MissionDef[]>(
    lang === 'en'
      ? [
          { id: 'aides', xp: 15, label: 'Claim 2026 Aides', badge: 'Aides' },
          { id: 'optimize', xp: 15, label: 'Find Tax Savings', badge: 'Optimizer' },
          { id: 'succession', xp: 15, label: 'Simulate Inheritance', badge: 'Art. 669' },
          { id: 'edit', xp: 20, label: 'Customize Family / Assets', badge: 'Custom' },
          { id: 'pdf', xp: 15, label: 'Export A4 PDF Dossier', badge: 'PDF A4' },
          { id: 'vault', xp: 20, label: 'Seal PQ Vault / Boot Linux', badge: 'PQ / Linux' },
        ]
      : lang === 'de'
        ? [
            { id: 'aides', xp: 15, label: 'Förderungen 2026 prüfen', badge: 'Förderung' },
            { id: 'optimize', xp: 15, label: 'Steuerersparnis finden', badge: 'Optimierer' },
            { id: 'succession', xp: 15, label: 'Erbschaft simulieren', badge: 'Art. 669' },
            { id: 'edit', xp: 20, label: 'Familie / Vermögen anpassen', badge: 'Profil' },
            { id: 'pdf', xp: 15, label: 'PDF-Dossier exportieren', badge: 'PDF A4' },
            { id: 'vault', xp: 20, label: 'PQ-Tresor / Linux starten', badge: 'PQ / Linux' },
          ]
        : lang === 'es'
          ? [
              { id: 'aides', xp: 15, label: 'Descubrir ayudas 2026', badge: 'Ayudas' },
              { id: 'optimize', xp: 15, label: 'Detectar ahorros fiscales', badge: 'Optimizador' },
              { id: 'succession', xp: 15, label: 'Simular sucesiones', badge: 'Art. 669' },
              { id: 'edit', xp: 20, label: 'Editar familia / bienes', badge: 'A medida' },
              { id: 'pdf', xp: 15, label: 'Exportar dossier PDF', badge: 'PDF A4' },
              { id: 'vault', xp: 20, label: 'Sellar bóveda PQ / Linux', badge: 'PQ / Linux' },
            ]
          : [
              { id: 'aides', xp: 15, label: 'Débloquer mes aides 2026', badge: 'Aides' },
              { id: 'optimize', xp: 15, label: 'Détecter mes économies IR', badge: 'Optimiseur' },
              { id: 'succession', xp: 15, label: 'Simuler succession & Art. 669', badge: 'Art. 669' },
              { id: 'edit', xp: 20, label: 'Personnaliser famille / biens', badge: 'Sur-mesure' },
              { id: 'pdf', xp: 15, label: 'Exporter mon dossier PDF', badge: 'Dossier PDF' },
              { id: 'vault', xp: 20, label: 'Sceller Coffre PQ ou Linux 7.x', badge: 'PQ / Linux' },
            ],
  );

  function completeMission(id: MissionId) {
    if (completedMissions.includes(id)) return;
    completedMissions = [...completedMissions, id];
    try {
      window.sessionStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(completedMissions));
    } catch {}
    const def = missionDefs.find((m) => m.id === id);
    if (def) {
      xpToast = `✓ +${def.xp} XP · ${def.label}`;
      if (xpToastTimer) clearTimeout(xpToastTimer);
      xpToastTimer = setTimeout(() => { xpToast = null; }, 2600);
    }
  }

  function launchMission(id: MissionId) {
    switch (id) {
      case 'aides':
        activeTab = 'calc';
        runProfileAction('aides');
        break;
      case 'optimize':
        activeTab = 'calc';
        runProfileAction('optimize');
        break;
      case 'succession':
        activeTab = 'calc';
        runProfileAction('succession');
        break;
      case 'edit':
        activeTab = 'profile';
        break;
      case 'pdf':
        handleDownloadPdf();
        break;
      case 'vault':
        if (session) completeMission('vault');
        else window.location.href = localePath(lang, '/profile');
        break;
    }
  }

  let session = $state<UnlockedSession | null>(null);
  let draft = $state<FiscalProfile2026>(createDefaultProfile());
  let lockedVault = $state<PQVaultRecord | null>(null);
  let showQuickUnlock = $state(false);
  let unlockPass = $state('');
  let unlockBusy = $state(false);
  let unlockErr = $state('');

  let dockMode = $state<DockMode>('sidepanel');
  let activeTab = $state<DockTab>('calc');
  let profileSubTab = $state(0);
  let panelWidth = $state(470);
  let consoleExpanded = $state(false);
  let consoleHeight = $state(200);
  let autoRun = $state(true);
  let dirty = $state(false);
  let saving = $state(false);
  let savedFlash = $state(false);
  let saveErr = $state('');
  let activeResult = $state<RichCalcRun | null>(null);
  let runSeq = 0;

  // Unkernel live machine state
  let vmState = $state<'cli' | 'booting' | 'wasm' | 'error'>('cli');
  let bootPhase = $state('');
  let bootMs = $state<number | null>(null);
  let runningCmd = $state(false);
  let lastRunMs = $state<number | null>(null);
  let lastCmdName = $state('');
  let lastFullCmd = $state('');
  let execFlash = $state(false);
  let execFlashTimer: ReturnType<typeof setTimeout> | null = null;
  let cmdInput = $state('');
  let cmdHistory = $state<string[]>([]);
  let histIdx = $state(-1);
  let hasJspi = $state(false);
  let hasCoi = $state(false);
  let logs = $state<string[]>([
    '# impots.dev × unkernel.dev — Zero-Knowledge Fiscal Machine',
    '# Profile mounted in RAM at /impots/profile.json (9p). Click any calc or edit values to watch live runs.',
  ]);

  let vmRef: any = null;
  let memFsRef: any = null;
  let termEl = $state<HTMLPreElement | null>(null);
  let unsubSession: (() => void) | null = null;
  let autoRunTimer: ReturnType<typeof setTimeout> | null = null;
  let draggingResize = false;
  let draggingConsole = false;

  function toggleConsole() {
    if (activeTab === 'machine') return;
    consoleExpanded = !consoleExpanded;
    try {
      window.sessionStorage.setItem(CONSOLE_OPEN_KEY, consoleExpanded ? '1' : '0');
    } catch {}
  }

  function startConsoleResize(ev: MouseEvent) {
    if (!consoleExpanded || activeTab === 'machine') return;
    ev.preventDefault();
    draggingConsole = true;
    const startY = ev.clientY;
    const startH = consoleHeight;
    const maxH = Math.min(540, Math.round(window.innerHeight * 0.65));
    const onMove = (m: MouseEvent) => {
      if (!draggingConsole) return;
      const delta = startY - m.clientY;
      consoleHeight = Math.max(110, Math.min(maxH, Math.round(startH + delta)));
    };
    const onUp = () => {
      draggingConsole = false;
      try { window.sessionStorage.setItem(CONSOLE_H_KEY, String(consoleHeight)); } catch {}
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  let estate = $derived.by(() => (draft ? computeEstateAndSuccession(draft) : null));
  let optSummary = $derived.by(() => (draft ? computeTaxOptimizations(draft) : null));
  let aidesSummary = $derived.by(() => (draft ? computeClaimableAides2026(draft) : null));

  let totalXp = $derived(
    missionDefs.reduce((acc, m) => acc + (completedMissions.includes(m.id) ? m.xp : 0), 0),
  );
  let masteryRank = $derived.by(() => {
    const xp = totalXp;
    if (lang === 'en') {
      if (xp >= 95) return { lvl: 5, name: 'PQ Sovereign' };
      if (xp >= 75) return { lvl: 4, name: 'CGI Master' };
      if (xp >= 50) return { lvl: 3, name: 'Wealth Architect' };
      if (xp >= 25) return { lvl: 2, name: 'Tax Strategist' };
      return { lvl: 1, name: 'Explorer' };
    }
    if (xp >= 95) return { lvl: 5, name: 'Souverain PQ' };
    if (xp >= 75) return { lvl: 4, name: 'Maître CGI' };
    if (xp >= 50) return { lvl: 3, name: 'Architecte' };
    if (xp >= 25) return { lvl: 2, name: 'Stratège' };
    return { lvl: 1, name: 'Explorateur' };
  });
  let totalEurosUnlocked = $derived(
    (optSummary?.totalCombinedSavings ?? 0) + (aidesSummary?.totalAnnualEligibleEuros ?? 0),
  );

  let synth = $derived.by(() => {
    if (!draft) return null;
    const sal = calcSalaireBrutNet2026(draft.salaireBrutAnnuel, draft.estCadre, draft.effectif50Plus, draft.sitIR);
    const ir = calcIR2026(Math.round(sal.netAvantIREuros), draft.sitIR, draft.domIR, draft.fraisPro10);
    const niches = calcNichesFiscales2026(
      draft.depensesEmploiDomicile,
      draft.nbEnfantsCharge,
      draft.depensesGardeEnfant,
      draft.nbEnfantsMoins6Ans,
      draft.autresNichesPlafonnees,
      draft.donColuche,
      draft.donInteretGeneral,
      ir.rni,
      draft.plafondOutreMerSofica,
    );
    const ifi = calcIFI2026(draft.patrimoineImmoNetIFI);
    const pfu = calcPFU2026(draft.dividendesBruts, draft.tmiEstime);
    const per = calcPER2026(draft.perRevenuProN1, draft.perVersement, draft.perReport3Ans, draft.tmiEstime, Math.max(0, draft.tmiEstime - 11));
    const irApresNiches = Math.max(0, ir.totalCents / 100 - niches.totalRetenuEuros);
    return { sal, ir, niches, ifi, pfu, per, irApresNiches };
  });

  function syncLayoutClass() {
    if (typeof document === 'undefined') return;
    const isSide = dockMode === 'sidepanel';
    const isFull = dockMode === 'fullscreen';
    document.documentElement.classList.toggle('has-unkernel-sidepanel', isSide);
    document.documentElement.classList.toggle('has-unkernel-fullscreen', isFull);
    document.documentElement.style.setProperty('--dock-panel-w', `${panelWidth}px`);
  }

  $effect(() => {
    // Keep body push-left layout synchronized with dockMode, panelWidth & session state
    void session;
    void dockMode;
    void panelWidth;
    syncLayoutClass();
  });

  function setMode(next: DockMode) {
    dockMode = next;
    try {
      window.sessionStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {}
  }

  function stripAnsi(s: string): string {
    return s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
  }

  function appendLog(text: string) {
    const clean = stripAnsi(text);
    logs = [...logs.slice(-260), ...clean.split('\n')];
    setTimeout(() => {
      if (termEl) termEl.scrollTop = termEl.scrollHeight;
    }, 12);
  }

  function sync9pProfile(p: FiscalProfile2026 | null) {
    if (!memFsRef) return;
    try {
      if (p) {
        memFsRef.writeFile('/profile.json', JSON.stringify(p, null, 2) + '\n');
      } else {
        try { memFsRef.unlink('/profile.json'); } catch {}
      }
    } catch {}
  }

  const hostState = {
    getProfile: () => draft ?? session?.profile ?? null,
    getVault: () => session?.vault ?? lockedVault,
  };

  async function bootWasmKernel() {
    if (vmState === 'booting' || vmState === 'wasm') return;
    vmState = 'booting';
    bootPhase = 'loading unkernel SDK…';
    const t0 = performance.now();
    appendLog('\n$ boot unkernel.dev --kernel=/unkernel/unkernel.wasm --mem=128M --no-net --mount=9p:/impots');

    try {
      const mod: any = await import('unkernel/web');
      const { createKernel, MemoryFs } = mod;
      const mem = new MemoryFs();
      memFsRef = mem;
      mem.writeFile('/overview.json', JSON.stringify(ov, null, 2) + '\n');
      mem.mkdir('/lean');
      await Promise.all(
        ['SalaireBrutNet.lean', 'NichesFiscales.lean', 'CDHR.lean', 'ImpotSurLeRevenu.lean'].map(async (fn) => {
          try {
            const resp = await fetch(`/lean/Rules/${fn}`);
            if (resp.ok) mem.writeFile(`/lean/${fn}`, await resp.text());
          } catch {}
        }),
      );
      if (draft) {
        mem.writeFile('/profile.json', JSON.stringify(draft, null, 2) + '\n');
      }

      bootPhase = 'booting Linux 7.x Wasm…';
      const vm = await createKernel({
        kernel: '/unkernel/unkernel.wasm',
        memoryMiB: 128,
        mounts: { '/impots': mem },
        commands: {
          'impots-calc': (c: { args: string[] }) => runImpotsCalc(c.args, hostState),
          'impots-audit': (c: { args: string[] }) => runImpotsAudit(c.args),
          'impots-pq': (c: { args: string[] }) => runImpotsPq(c.args, hostState),
        },
        onProgress: (p: any) => {
          if (p?.stage) bootPhase = `${p.stage}${p.loaded && p.total ? ` ${Math.round((p.loaded / p.total) * 100)}%` : ''}`;
        },
      });
      vmRef = vm;
      const probe = await vm.exec('uname', ['-srm']);
      bootMs = Math.round(performance.now() - t0);
      vmState = 'wasm';
      bootPhase = '';
      completeMission('vault');
      appendLog(`[unkernel.dev] Linux 7.x booted in ${bootMs} ms — ${probe.stdout.trim()}`);
      appendLog('[9p] mounted /impots/profile.json (RAM-only, air-gapped)');
    } catch (err: any) {
      vmState = 'cli';
      bootPhase = '';
      appendLog(`[wasm-fallback] ${err?.message || String(err)} — continuing with local CLI engine.`);
    }
  }

  async function haltWasmKernel() {
    if (vmRef) {
      try { await vmRef.stop?.(); } catch {}
      vmRef = null;
    }
    memFsRef = null;
    vmState = 'cli';
    bootMs = null;
    appendLog('[unkernel.dev] Linux 7.x VM halted & guest RAM released.');
  }

  function parseRichRun(cmd: string, durationMs: number, engine: 'wasm' | 'cli', explicitKind?: RichCalcKind): RichCalcRun | null {
    const tokens = cmd.trim().split(/\s+/);
    const bin = (tokens[0] || '').toLowerCase();
    const sub = (tokens[1] || '').toLowerCase();
    const n1 = Number(tokens[2]);
    const n2 = Number(tokens[3]);
    let kind: RichCalcKind | null = explicitKind ?? null;
    if (!kind) {
      if (bin === 'impots-calc') {
        if (
          sub === 'profile' ||
          sub === 'succession' ||
          sub === 'optimize' ||
          sub === 'aides' ||
          sub === 'salaire' ||
          sub === 'ir' ||
          sub === 'niches' ||
          sub === 'pfu' ||
          sub === 'per' ||
          sub === 'ifi'
        ) {
          kind = sub;
        }
      } else if (bin === 'impots-pq') {
        kind = 'pq';
      } else if (bin === 'impots-audit' && sub === 'sunset') {
        kind = 'sunset';
      } else if (bin === 'cat' && sub === '/impots/profile.json') {
        kind = 'cat';
      }
    }
    if (!kind) return null;
    return {
      id: ++runSeq,
      kind,
      cmd,
      durationMs,
      engine,
      overrideNum: Number.isFinite(n1) ? n1 : undefined,
      overrideNum2: Number.isFinite(n2) ? n2 : undefined,
      sitOverride:
        kind === 'ir' && tokens[3] && ['celib', 'celib1', 'couple', 'couple1', 'couple2', 'couple3', 'isole1'].includes(tokens[3])
          ? (tokens[3] as SitIR)
          : undefined,
    };
  }

  async function executeCommand(raw: string, tag?: string, explicitKind?: RichCalcKind) {
    const cmd = raw.trim();
    if (!cmd || runningCmd) return;
    cmdHistory = [cmd, ...cmdHistory.filter((x) => x !== cmd)].slice(0, 40);
    histIdx = -1;
    cmdInput = '';
    lastCmdName = tag || cmd.split(/\s+/).slice(0, 2).join(' ');
    lastFullCmd = cmd;
    execFlash = true;
    if (execFlashTimer) clearTimeout(execFlashTimer);
    execFlashTimer = setTimeout(() => { execFlash = false; }, 900);
    const t0 = performance.now();
    appendLog(`\nroot@impots-unkernel:~# ${cmd}`);

    if (vmState === 'wasm' && vmRef) {
      runningCmd = true;
      try {
        sync9pProfile(draft);
        const res = await vmRef.exec('sh', ['-c', cmd]);
        if (res.stdout) appendLog(res.stdout.trimEnd());
        if (res.stderr) appendLog(`[stderr] ${res.stderr.trimEnd()}`);
        if (res.exitCode !== 0) appendLog(`[exit ${res.exitCode}]`);
      } catch (err: any) {
        appendLog(`[exec error] ${err?.message || String(err)}`);
      } finally {
        lastRunMs = Number((performance.now() - t0).toFixed(1));
        const parsed = parseRichRun(cmd, lastRunMs, 'wasm', explicitKind);
        if (parsed) activeResult = parsed;
        runningCmd = false;
      }
      return;
    }

    // Fast deterministic local CLI mirror (same exact host command handlers as Linux 7.x Wasm)
    runningCmd = true;
    try {
      const parts = cmd.split('&&').map((s) => s.trim()).filter(Boolean);
      for (const part of parts) {
        const tokens = part.split(/\s+/);
        const bin = tokens[0];
        const args = tokens.slice(1);
        if (bin === 'impots-calc') {
          appendLog(runImpotsCalc(args, hostState).trimEnd());
        } else if (bin === 'impots-audit') {
          appendLog(runImpotsAudit(args).trimEnd());
        } else if (bin === 'impots-pq') {
          appendLog(runImpotsPq(args, hostState).trimEnd());
        } else if (bin === 'cat' && args[0] === '/impots/profile.json') {
          appendLog(draft ? JSON.stringify(draft, null, 2) : 'cat: /impots/profile.json: locked');
        } else if (bin === 'ls') {
          appendLog('overview.json  lean/  profile.json (RAM-only 9p)');
        } else if (bin === 'uname') {
          appendLog('Linux impots-unkernel 7.x wasm32 (CLI bridge — click "Boot Linux 7.x" for full kernel)');
        } else if (bin === 'clear') {
          logs = [];
        } else {
          appendLog(`[cli] "${bin}" requires full Linux 7.x Wasm — click "Boot Linux 7.x" above, or run impots-calc / impots-audit / impots-pq.`);
        }
      }
    } finally {
      lastRunMs = Number((performance.now() - t0).toFixed(1));
      const parsed = parseRichRun(cmd, lastRunMs, 'cli', explicitKind);
      if (parsed) activeResult = parsed;
      runningCmd = false;
    }
  }

  function runProfileAction(key: string) {
    if (!draft) return;
    const sal = synth?.sal;
    switch (key) {
      case 'aides':
        completeMission('aides');
        executeCommand('impots-calc aides', 'aides', 'aides');
        break;
      case 'optimize':
        completeMission('optimize');
        executeCommand('impots-calc optimize', 'optimize', 'optimize');
        break;
      case 'succession':
        completeMission('succession');
        executeCommand('impots-calc succession', 'succession', 'succession');
        break;
      case 'profile':
        executeCommand('impots-calc profile', 'profile', 'profile');
        break;
      case 'salaire':
        executeCommand(
          `impots-calc salaire ${Math.round(draft.salaireBrutAnnuel)} ${draft.estCadre ? 'cadre' : 'non-cadre'}${draft.effectif50Plus ? ' 50+' : ''}`,
          'salaire',
          'salaire',
        );
        break;
      case 'ir':
        executeCommand(
          `impots-calc ir ${Math.round(sal ? sal.netAvantIREuros : draft.salaireBrutAnnuel * 0.78)} ${draft.sitIR}${draft.fraisPro10 ? '' : ' nofp'}`,
          'ir',
          'ir',
        );
        break;
      case 'niches':
        executeCommand(
          `impots-calc niches ${Math.round(draft.depensesEmploiDomicile)} ${draft.nbEnfantsCharge} ${Math.round(draft.depensesGardeEnfant)} ${Math.round(draft.donColuche)}`,
          'niches',
          'niches',
        );
        break;
      case 'pfu':
        executeCommand(`impots-calc pfu ${Math.round(draft.dividendesBruts)} ${draft.tmiEstime}`, 'pfu', 'pfu');
        break;
      case 'per':
        executeCommand(`impots-calc per ${Math.round(draft.perRevenuProN1)} ${Math.round(draft.perVersement)} ${draft.tmiEstime}`, 'per', 'per');
        break;
      case 'ifi':
        executeCommand(`impots-calc ifi ${Math.round(draft.patrimoineImmoNetIFI)}`, 'ifi', 'ifi');
        break;
      case 'pq':
        executeCommand('impots-pq verify', 'ml-dsa-87', 'pq');
        break;
      case 'cat':
        executeCommand('cat /impots/profile.json', '9p-inspect', 'cat');
        break;
      case 'sunset':
        executeCommand('impots-audit sunset', 'sunset', 'sunset');
        break;
    }
  }

  function onDraftEdited(domainCmd?: string) {
    if (!draft) return;
    completeMission('edit');
    syncDerivedProfileTotals(draft);
    dirty = true;
    draft.updatedAt = new Date().toISOString();
    if (session) {
      updateSessionProfile(draft);
    } else {
      setGuestDraft(draft);
    }
    sync9pProfile(draft);
    if (autoRun) {
      if (autoRunTimer) clearTimeout(autoRunTimer);
      autoRunTimer = setTimeout(() => {
        if (!draft) return;
        appendLog(`[9p-sync] updated /impots/profile.json in RAM (${draft.label})`);
        runProfileAction(domainCmd || 'profile');
      }, 380);
    }
  }

  function addBien() {
    if (!draft) return;
    draft.biens = [
      ...(draft.biens || []),
      {
        id: `bien-${Date.now()}`,
        label: 'Nouveau bien immobilier',
        category: 'locatif',
        valeurVenale: 200000,
        creditRestant: 0,
        isRP: false,
      },
    ];
    onDraftEdited('succession');
  }

  function removeBien(id: string) {
    if (!draft) return;
    draft.biens = (draft.biens || []).filter((b) => b.id !== id);
    onDraftEdited('succession');
  }

  function addAssurance() {
    if (!draft) return;
    draft.assurances = [
      ...(draft.assurances || []),
      {
        id: `av-${Date.now()}`,
        label: 'Assurance-Vie / Épargne',
        type: 'avAvant70',
        primesVersees: 30000,
        valeurActuelle: 35000,
        nbBeneficiaires: Math.max(1, draft.nbEnfantsTotal || 1),
      },
    ];
    onDraftEdited('succession');
  }

  function removeAssurance(id: string) {
    if (!draft) return;
    draft.assurances = (draft.assurances || []).filter((a) => a.id !== id);
    onDraftEdited('succession');
  }

  async function saveDraftToVault() {
    if (!session || !draft || saving) return;
    saving = true;
    saveErr = '';
    try {
      const updatedVault = await updatePQVaultPayload(session.vault, draft, session.keys);
      await saveVaultToIDB(updatedVault);
      updateSessionProfile(draft, updatedVault);
      sync9pProfile(draft);
      dirty = false;
      savedFlash = true;
      appendLog(`[pq-vault] re-encapsulated ML-KEM-1024 + X25519 + AES-256-GCM & signed ML-DSA-87 ✓ (${updatedVault.updatedAt})`);
      setTimeout(() => { savedFlash = false; }, 2200);
    } catch (e: any) {
      saveErr = e?.message || String(e);
    } finally {
      saving = false;
    }
  }

  function exportEncryptedVault() {
    const v = session?.vault ?? lockedVault;
    if (!v) return;
    const blob = new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `impots-profile-${v.publicKeys.fingerprintHex.slice(0, 8)}.impots-pq.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleQuickUnlock() {
    if (!lockedVault || unlockBusy) return;
    unlockBusy = true;
    unlockErr = '';
    try {
      let prfSecret: Uint8Array | undefined;
      if (lockedVault.webauthn) {
        const auth = await authenticateSecurityKey(
          lockedVault.webauthn.credentialIdB64,
          lockedVault.webauthn.prfSaltB64,
          false,
        );
        if (!auth.verified) throw new Error('Passkey / Security Key verification failed.');
        prfSecret = auth.prfSecret;
        if (lockedVault.unlockMode === 'webauthn-prf' && !prfSecret) {
          throw new Error('Authenticator did not return WebAuthn PRF output.');
        }
      }
      const res = await unlockPQVault(lockedVault, {
        prfSecret,
        passphrase: unlockPass.trim() || undefined,
      });
      zeroize(prfSecret);
      unlockPass = '';
      showQuickUnlock = false;
      setUnlockedSession({ profile: res.profile, keys: res.keys, vault: lockedVault });
      clearGuestDraft();
      setMode(dockMode === 'minimized' ? (window.innerWidth >= 980 ? 'sidepanel' : 'compose') : dockMode);
      appendLog(`[pq-vault] ML-DSA-87 verified & unlocked (${res.keys.fingerprintHex.slice(0, 12)}…)`);
      setTimeout(() => runProfileAction('profile'), 120);
    } catch (e: any) {
      unlockErr = e?.message || String(e);
    } finally {
      unlockBusy = false;
    }
  }

  function handleDownloadPdf() {
    if (!draft) return;
    completeMission('pdf');
    downloadFiscalDossierPdf({ profile: draft, vault: session?.vault ?? lockedVault, lang });
    appendLog(`[pdf] generated binary PDF-1.4 dossier (${draft.label}) — 0 bytes sent to server ✓`);
  }

  function handlePrintDossier() {
    if (!draft) return;
    completeMission('pdf');
    appendLog(`[print] formatting A4 editorial dossier + SVG charts for print/PDF…`);
    printFiscalDossier({
      profile: draft,
      vault: session?.vault ?? lockedVault,
      lang,
      machineLog: logs.slice(-26).join('\n'),
    });
  }

  function onGlobalKeydown(ev: KeyboardEvent) {
    if (ev.key === 'Escape' && dockMode === 'fullscreen') {
      setMode(window.innerWidth >= 980 ? 'sidepanel' : 'compose');
    }
  }

  function handleLock() {
    if (session) {
      haltWasmKernel();
      lockAndZeroizeSession();
      dirty = false;
      showQuickUnlock = false;
      draft = getGuestDraft() ?? createDefaultProfile();
      setMode('minimized');
    } else {
      setMode('minimized');
    }
    syncLayoutClass();
  }

  function onCmdKeydown(ev: KeyboardEvent) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      executeCommand(cmdInput);
    } else if (ev.key === 'ArrowUp' && cmdHistory.length) {
      ev.preventDefault();
      histIdx = Math.min(cmdHistory.length - 1, histIdx + 1);
      cmdInput = cmdHistory[histIdx] ?? '';
    } else if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      histIdx = Math.max(-1, histIdx - 1);
      cmdInput = histIdx === -1 ? '' : (cmdHistory[histIdx] ?? '');
    }
  }

  // Draggable resize handle for right sidepanel
  function startResize(ev: MouseEvent) {
    if (dockMode !== 'sidepanel') return;
    ev.preventDefault();
    draggingResize = true;
    const onMove = (m: MouseEvent) => {
      if (!draggingResize) return;
      const next = Math.max(360, Math.min(680, window.innerWidth - m.clientX));
      panelWidth = next;
    };
    const onUp = () => {
      draggingResize = false;
      try { window.sessionStorage.setItem(WIDTH_STORAGE_KEY, String(panelWidth)); } catch {}
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  function onExternalDockOpen(ev: Event) {
    const detail = (ev as CustomEvent)?.detail || {};
    if (detail.unlock && !session && lockedVault) {
      showQuickUnlock = true;
      return;
    }
    const targetMode: DockMode = detail.mode || (dockMode === 'minimized' ? (window.innerWidth >= 980 ? 'sidepanel' : 'compose') : dockMode);
    setMode(targetMode);
    if (detail.tab) activeTab = detail.tab;
  }

  function onExternalDockLock() {
    handleLock();
  }

  onMount(() => {
    hasCoi = Boolean(typeof window !== 'undefined' && window.crossOriginIsolated);
    hasJspi = typeof WebAssembly !== 'undefined' && typeof (WebAssembly as any).Suspending === 'function';

    try {
      const savedMode = window.sessionStorage.getItem(MODE_STORAGE_KEY) as DockMode | null;
      if (savedMode === 'minimized' || savedMode === 'compose' || savedMode === 'sidepanel' || savedMode === 'fullscreen') {
        dockMode = savedMode;
      } else {
        dockMode = window.innerWidth >= 980 ? 'sidepanel' : 'compose';
      }
      const savedW = Number(window.sessionStorage.getItem(WIDTH_STORAGE_KEY));
      if (Number.isFinite(savedW) && savedW >= 360 && savedW <= 680) {
        panelWidth = savedW;
      }
      const savedConsoleOpen = window.sessionStorage.getItem(CONSOLE_OPEN_KEY);
      if (savedConsoleOpen === '1') consoleExpanded = true;
      else if (savedConsoleOpen === '0') consoleExpanded = false;
      const savedConsoleH = Number(window.sessionStorage.getItem(CONSOLE_H_KEY));
      if (Number.isFinite(savedConsoleH) && savedConsoleH >= 110 && savedConsoleH <= 540) {
        consoleHeight = savedConsoleH;
      }
      const savedMissions = window.sessionStorage.getItem(MISSIONS_STORAGE_KEY);
      if (savedMissions) {
        const parsed = JSON.parse(savedMissions);
        if (Array.isArray(parsed)) completedMissions = parsed as MissionId[];
      }
    } catch {}

    loadVaultFromIDB().then((v) => { lockedVault = v; }).catch(() => {});

    unsubSession = subscribeUnlockedSession((s) => {
      const wasLocked = !session;
      session = s;
      if (s) {
        lockedVault = s.vault;
        if (!draft || !dirty) {
          draft = normalizeProfile(s.profile);
        }
        sync9pProfile(draft);
        if (wasLocked) {
          showQuickUnlock = false;
          completeMission('vault');
          appendLog(`[session] PQ Profile "${s.profile.label}" mounted in RAM (FP ${s.keys.fingerprintHex.slice(0, 12)}…)`);
          setTimeout(() => {
            if (!activeResult && draft) runProfileAction('profile');
          }, 80);
        }
      } else {
        const guest = getGuestDraft();
        draft = guest ?? createDefaultProfile();
        dirty = Boolean(guest);
        sync9pProfile(draft);
        if (!activeResult) runProfileAction('profile');
      }
      syncLayoutClass();
    });

    window.addEventListener('impots:dock-open', onExternalDockOpen);
    window.addEventListener('impots:dock-lock', onExternalDockLock);
    window.addEventListener('keydown', onGlobalKeydown);
  });

  onDestroy(() => {
    unsubSession?.();
    if (autoRunTimer) clearTimeout(autoRunTimer);
    if (xpToastTimer) clearTimeout(xpToastTimer);
    if (execFlashTimer) clearTimeout(execFlashTimer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('impots:dock-open', onExternalDockOpen);
      window.removeEventListener('impots:dock-lock', onExternalDockLock);
      window.removeEventListener('keydown', onGlobalKeydown);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('has-unkernel-sidepanel', 'has-unkernel-fullscreen');
    }
    if (vmRef) {
      try { vmRef.stop?.(); } catch {}
    }
  });
</script>

{#if showQuickUnlock && lockedVault && !session}
  <!-- Compact Gmail-style Quick Unlock Pop-up when user chooses to unlock their locked vault -->
  <div class="uk-dock uk-dock-unlock" role="dialog" aria-label={t.unlockTitle}>
    <div class="uk-head">
      <div class="uk-head-left">
        <span class="uk-led is-cli" aria-hidden="true"></span>
        <div class="uk-head-titles">
          <span class="uk-head-name">{t.unlockTitle}</span>
          <span class="uk-head-sub">FP {lockedVault.publicKeys.fingerprintHex.slice(0, 12)} · {lockedVault.unlockMode}</span>
        </div>
      </div>
      <button type="button" class="uk-icon-btn" onclick={() => { showQuickUnlock = false; }} title={t.closeUnlock} aria-label={t.closeUnlock}>✕</button>
    </div>
    <div class="uk-unlock-body">
      <p class="uk-unlock-desc">{t.unlockDesc}</p>
      {#if lockedVault.unlockMode !== 'webauthn-prf'}
        <input
          type="password"
          class="uk-unlock-input"
          bind:value={unlockPass}
          placeholder={t.passPlaceholder}
          onkeydown={(e) => { if (e.key === 'Enter') handleQuickUnlock(); }}
        />
      {/if}
      {#if unlockErr}
        <p class="uk-err">{unlockErr}</p>
      {/if}
      <button type="button" class="uk-btn-primary uk-unlock-cta" onclick={handleQuickUnlock} disabled={unlockBusy}>
        {unlockBusy ? '…' : lockedVault.webauthn ? t.unlockPasskey : t.unlockPass}
      </button>
      <a href={localePath(lang, '/profile')} class="uk-unlock-link">{t.fullProfile}</a>
    </div>
  </div>
{:else if dockMode === 'minimized'}
    <!-- Gmail-compose style minimized bar at bottom-right -->
    <div class="uk-dock uk-dock-min" role="region" aria-label={t.title}>
      <button type="button" class="uk-min-main" onclick={() => setMode('compose')} title={t.expandTitle}>
        <span class="uk-led {vmState === 'wasm' ? 'is-wasm' : runningCmd ? 'is-busy' : 'is-cli'}" aria-hidden="true"></span>
        <span class="uk-min-title">{draft.label || t.title}</span>
        {#if synth}
          <span class="uk-min-pill">{fmtEur(synth.sal.netMensuelApresIR, lang, 0)}/m</span>
        {/if}
      </button>
      <div class="uk-win-actions">
        <button type="button" class="uk-icon-btn" onclick={() => setMode('compose')} title={t.expandTitle} aria-label={t.expandTitle}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
        </button>
        <button type="button" class="uk-icon-btn" onclick={() => setMode('sidepanel')} title={t.sideTitle} aria-label={t.sideTitle}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
        </button>
        <button type="button" class="uk-icon-btn is-danger" onclick={handleLock} title={t.lockTitle} aria-label={t.lockTitle}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </button>
      </div>
    </div>
  {:else}
    <!-- Gmail-compose floating window OR full-height right sidepanel OR fullscreen 2-column cockpit -->
    <aside
      class="uk-dock {dockMode === 'fullscreen' ? 'uk-dock-full' : dockMode === 'sidepanel' ? 'uk-dock-side' : 'uk-dock-compose'}"
      style={dockMode === 'sidepanel' ? `width:${panelWidth}px;` : undefined}
      role="region"
      aria-label={t.title}
    >
      {#if dockMode === 'sidepanel'}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="uk-resize-handle" onmousedown={startResize} title="Resize sidepanel"></div>
      {/if}

      <!-- Window Chrome -->
      <div class="uk-head">
        <div class="uk-head-left">
          <span class="uk-led {vmState === 'wasm' ? 'is-wasm' : runningCmd ? 'is-busy' : 'is-cli'}" aria-hidden="true"></span>
          <div class="uk-head-titles">
            <span class="uk-head-name">{draft.label || t.title}</span>
            <span class="uk-head-sub">
              {vmState === 'wasm' ? `${t.wasmLive}${bootMs ? ` · ${bootMs}ms` : ''}` : vmState === 'booting' ? (bootPhase || t.booting) : t.cliMode}
              · {session ? `FP ${session.keys.fingerprintHex.slice(0, 8)}` : lockedVault ? 'Coffre verrouillé' : 'Mode invité (RAM)'}
            </span>
          </div>
        </div>
        <div class="uk-win-actions">
          {#if vmState === 'wasm'}
            <button type="button" class="uk-pill-btn is-wasm" onclick={haltWasmKernel}>{t.haltWasm}</button>
          {:else}
            <button type="button" class="uk-pill-btn" onclick={bootWasmKernel} disabled={vmState === 'booting'}>
              {vmState === 'booting' ? t.booting : t.bootWasm}
            </button>
          {/if}
          <button type="button" class="uk-pill-btn" onclick={handleDownloadPdf} title={t.pdfTitle} aria-label={t.pdfTitle}>
            {t.pdfBtn}
          </button>
          <button type="button" class="uk-icon-btn" onclick={handlePrintDossier} title={t.printTitle} aria-label={t.printTitle}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          </button>
          <button type="button" class="uk-icon-btn" onclick={() => setMode('minimized')} title={t.minTitle} aria-label={t.minTitle}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <button
            type="button"
            class="uk-icon-btn {dockMode === 'sidepanel' ? 'is-active' : ''}"
            onclick={() => setMode(dockMode === 'sidepanel' ? 'compose' : 'sidepanel')}
            title={dockMode === 'sidepanel' ? t.composeTitle : t.sideTitle}
            aria-label={dockMode === 'sidepanel' ? t.composeTitle : t.sideTitle}
          >
            {#if dockMode === 'sidepanel'}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="11" y="11" width="7" height="7" rx="1"/></svg>
            {:else}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
            {/if}
          </button>
          <button
            type="button"
            class="uk-icon-btn {dockMode === 'fullscreen' ? 'is-active' : ''}"
            onclick={() => setMode(dockMode === 'fullscreen' ? 'sidepanel' : 'fullscreen')}
            title={dockMode === 'fullscreen' ? t.exitFullTitle : t.fullTitle}
            aria-label={dockMode === 'fullscreen' ? t.exitFullTitle : t.fullTitle}
          >
            {#if dockMode === 'fullscreen'}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            {:else}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            {/if}
          </button>
          <button type="button" class="uk-icon-btn is-danger" onclick={handleLock} title={t.lockTitle} aria-label={t.lockTitle}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </button>
        </div>
      </div>

      <!-- Workspace Tabs & Live Sync Status -->
      <div class="uk-tabs-bar">
        <div class="uk-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={activeTab === 'calc'} class="uk-tab {activeTab === 'calc' ? 'is-active' : ''}" onclick={() => { activeTab = 'calc'; }}>
            {t.tabCalc}
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'profile'} class="uk-tab {activeTab === 'profile' ? 'is-active' : ''}" onclick={() => { activeTab = 'profile'; }}>
            {t.tabProfile}
            {#if dirty}<span class="uk-dirty-dot" aria-hidden="true"></span>{/if}
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'machine'} class="uk-tab {activeTab === 'machine' ? 'is-active' : ''}" onclick={() => { activeTab = 'machine'; }}>
            {t.tabMachine}
          </button>
        </div>
        <label class="uk-autorun" title="Automatically run impots-calc in unkernel when editing values">
          <input type="checkbox" bind:checked={autoRun} />
          <span>{t.autoRun}</span>
        </label>
      </div>

      <!-- Gamified Mastery Progress & Missions Strip -->
      <div class="uk-gamify">
        <div class="uk-gamify-row">
          <button type="button" class="uk-rank-btn" onclick={() => { missionsOpen = !missionsOpen; }} aria-expanded={missionsOpen}>
            <span class="uk-rank-pill">Niv.{masteryRank.lvl} · {masteryRank.name}</span>
            <span class="uk-xp-num">{totalXp}/100 XP</span>
            <span class="uk-mission-cnt">{completedMissions.length}/{missionDefs.length} {missionsOpen ? '▴' : '▾'}</span>
          </button>
          <span class="uk-euros-chip" title="Économies fiscales + aides annuelles détectées">
            +{fmtEur(totalEurosUnlocked, lang, 0)}
          </span>
        </div>
        <div class="uk-xp-track" role="progressbar" aria-valuenow={totalXp} aria-valuemin={0} aria-valuemax={100}>
          <div class="uk-xp-fill" style={`width:${Math.max(4, totalXp)}%;`}></div>
        </div>
        {#if xpToast}
          <div class="uk-xp-toast" role="status">{xpToast}</div>
        {/if}
        {#if missionsOpen}
          <div class="uk-missions-box">
            {#each missionDefs as m}
              {@const done = completedMissions.includes(m.id)}
              <button type="button" class="uk-mission-item {done ? 'is-done' : ''}" onclick={() => launchMission(m.id)}>
                <span class="uk-mission-check">{done ? '✓' : '○'}</span>
                <span class="uk-mission-lbl">{m.label}</span>
                <span class="uk-mission-xp">+{m.xp} XP</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Main Workspace Shell (1-col vertical in compose/sidepanel; 2-col split in fullscreen) -->
      <div class="uk-shell {dockMode === 'fullscreen' && activeTab !== 'machine' ? 'is-split' : ''}">
      <div class="uk-body {activeTab === 'machine' ? 'is-machine-full' : ''}">
        {#if activeTab === 'calc'}
          <div class="uk-calc-grid">
            {#each t.calcActions as act}
              <button
                type="button"
                class="uk-calc-btn {activeResult?.kind === act.key ? 'is-selected' : ''}"
                onclick={() => runProfileAction(act.key)}
                disabled={runningCmd}
              >
                <span class="uk-calc-play" aria-hidden="true">▶</span>
                <span class="uk-calc-copy">
                  <strong>{act.title}</strong>
                  <span>{act.sub}</span>
                </span>
              </button>
            {/each}
          </div>

          <div class="uk-foot-links">
            <a href={localePath(lang, '/profile')}>{t.fullProfile}</a>
            <button type="button" class="uk-link-btn" onclick={exportEncryptedVault}>{t.exportBtn}</button>
          </div>
        {:else if activeTab === 'profile'}
          <div class="uk-subtabs">
            {#each t.subTabs as lbl, i}
              <button type="button" class="uk-subtab {profileSubTab === i ? 'is-active' : ''}" onclick={() => { profileSubTab = i; }}>{lbl}</button>
            {/each}
          </div>

          <div class="uk-form-grid">
            {#if profileSubTab === 0}
              <!-- Famille, Régime matrimonial & Héritiers -->
              <label class="uk-field uk-span-2">
                <span>Nom du profil</span>
                <input type="text" bind:value={draft.label} oninput={() => onDraftEdited('profile')} />
              </label>
              <label class="uk-field">
                <span>Situation familiale</span>
                <select bind:value={draft.situationFamiliale} onchange={() => onDraftEdited('succession')}>
                  <option value="celibataire">Célibataire</option>
                  <option value="marie">Marié(e)</option>
                  <option value="pacse">Pacsé(e)</option>
                  <option value="concubinage">Concubinage (union libre)</option>
                  <option value="divorce">Divorcé(e)</option>
                  <option value="veuf">Veuf / Veuve</option>
                </select>
              </label>
              <label class="uk-field">
                <span>Régime matrimonial</span>
                <select bind:value={draft.regimeMatrimonial} onchange={() => onDraftEdited('succession')}>
                  <option value="communauteReduite">Communauté réduite aux acquêts</option>
                  <option value="separationBiens">Séparation de biens</option>
                  <option value="communauteUniverselle">Communauté universelle</option>
                  <option value="participationAcquets">Participation aux acquêts</option>
                </select>
              </label>
              <label class="uk-field">
                <span>Foyer fiscal IR</span>
                <select bind:value={draft.sitIR} onchange={() => onDraftEdited('ir')}>
                  <option value="celib">Célibataire (1 part)</option>
                  <option value="celib1">Célibataire + 1 enf. (1,5)</option>
                  <option value="isole1">Parent isolé + 1 enf. (2)</option>
                  <option value="couple">Couple (2 parts)</option>
                  <option value="couple1">Couple + 1 enf. (2,5)</option>
                  <option value="couple2">Couple + 2 enf. (3)</option>
                  <option value="couple3">Couple + 3 enf. (4)</option>
                </select>
              </label>
              <label class="uk-field">
                <span>Votre âge (Art. 669 &amp; 990 I)</span>
                <input type="number" min="18" max="100" bind:value={draft.ageTitulaire} oninput={() => onDraftEdited('succession')} />
              </label>
              <label class="uk-field">
                <span>Enfants héritiers (total)</span>
                <input type="number" min="0" max="12" bind:value={draft.nbEnfantsTotal} oninput={() => onDraftEdited('succession')} />
              </label>
              <label class="uk-field">
                <span>Petits-enfants (Art. 790 B)</span>
                <input type="number" min="0" max="20" bind:value={draft.nbPetitsEnfants} oninput={() => onDraftEdited('optimize')} />
              </label>
              <label class="uk-field">
                <span>Bénéficiaire succession</span>
                <select bind:value={draft.lienHeritiers} onchange={() => onDraftEdited('succession')}>
                  <option value="ligneDirecte">Enfants (ligne directe · 100 k€)</option>
                  <option value="conjoint">Conjoint / Partenaire</option>
                  <option value="frereSoeur">Frère / Sœur (35–45 %)</option>
                  <option value="nonParent">Tiers / Non-parent (60 %)</option>
                </select>
              </label>
              <label class="uk-field">
                <span>Donations &lt;15 ans / héritier (€)</span>
                <input type="number" min="0" step="5000" bind:value={draft.donationAnterieure15Ans} oninput={() => onDraftEdited('succession')} />
              </label>
            {:else if profileSubTab === 1}
              <!-- Biens immobiliers & actifs (itemized) -->
              <div class="uk-list-head uk-span-2">
                <span>
                  Net immo : <strong>{fmtEur(estate?.immoNet ?? 0, lang, 0)}</strong> · Assiette IFI : <strong>{fmtEur(estate?.assietteIFI ?? 0, lang, 0)}</strong>
                </span>
                <button type="button" class="uk-add-btn" onclick={addBien}>+ Bien</button>
              </div>
              <div class="uk-item-list uk-span-2">
                {#each draft.biens as bien (bien.id)}
                  <div class="uk-item-row">
                    <div class="uk-item-top">
                      <input type="text" class="uk-item-name" bind:value={bien.label} oninput={() => onDraftEdited('succession')} />
                      <select
                        bind:value={bien.category}
                        onchange={() => { bien.isRP = bien.category === 'rp'; onDraftEdited('succession'); }}
                      >
                        <option value="rp">Rés. Principale (-30 % IFI)</option>
                        <option value="locatif">Locatif</option>
                        <option value="secondaire">Rés. Secondaire</option>
                        <option value="scpi">SCPI / Pierre-Papier</option>
                        <option value="entreprise">Parts Entreprise</option>
                        <option value="autre">Autre actif</option>
                      </select>
                      <button type="button" class="uk-del-btn" onclick={() => removeBien(bien.id)} aria-label="Supprimer">✕</button>
                    </div>
                    <div class="uk-item-nums">
                      <label>
                        <span>Valeur (€)</span>
                        <input type="number" min="0" step="10000" bind:value={bien.valeurVenale} oninput={() => onDraftEdited('succession')} />
                      </label>
                      <label>
                        <span>Crédit restant (€)</span>
                        <input type="number" min="0" step="5000" bind:value={bien.creditRestant} oninput={() => onDraftEdited('succession')} />
                      </label>
                    </div>
                  </div>
                {/each}
              </div>
            {:else if profileSubTab === 2}
              <!-- Assurances-Vie & Épargne Financière (itemized) -->
              <div class="uk-list-head uk-span-2">
                <span>
                  AV : <strong>{fmtEur(estate?.avTotale ?? 0, lang, 0)}</strong> · Épargne : <strong>{fmtEur(estate?.epargneTotaleHorsAV ?? 0, lang, 0)}</strong>
                </span>
                <button type="button" class="uk-add-btn" onclick={addAssurance}>+ Contrat</button>
              </div>
              <div class="uk-item-list uk-span-2">
                {#each draft.assurances as contr (contr.id)}
                  <div class="uk-item-row">
                    <div class="uk-item-top">
                      <input type="text" class="uk-item-name" bind:value={contr.label} oninput={() => onDraftEdited('succession')} />
                      <select bind:value={contr.type} onchange={() => onDraftEdited('succession')}>
                        <option value="avAvant70">AV avant 70 ans (990 I)</option>
                        <option value="avApres70">AV après 70 ans (757 B)</option>
                        <option value="livrets">Livret A / LDDS / LEP</option>
                        <option value="pea">PEA (0 % IR &gt;5 ans)</option>
                        <option value="cto">Compte-Titres (CTO)</option>
                        <option value="per">PER (épargne retraite)</option>
                      </select>
                      <button type="button" class="uk-del-btn" onclick={() => removeAssurance(contr.id)} aria-label="Supprimer">✕</button>
                    </div>
                    <div class="uk-item-nums uk-item-nums-3">
                      <label>
                        <span>Versé (€)</span>
                        <input type="number" min="0" step="2000" bind:value={contr.primesVersees} oninput={() => onDraftEdited('succession')} />
                      </label>
                      <label>
                        <span>Valeur (€)</span>
                        <input type="number" min="0" step="2000" bind:value={contr.valeurActuelle} oninput={() => onDraftEdited('succession')} />
                      </label>
                      <label>
                        <span>Bénéf.</span>
                        <input type="number" min="1" max="10" bind:value={contr.nbBeneficiaires} oninput={() => onDraftEdited('succession')} />
                      </label>
                    </div>
                  </div>
                {/each}
              </div>
            {:else if profileSubTab === 3}
              <!-- Revenus, Capitaux, PER & Niches -->
              <label class="uk-field">
                <span>Salaire brut (€/an)</span>
                <input type="number" min="0" step="500" bind:value={draft.salaireBrutAnnuel} oninput={() => onDraftEdited('salaire')} />
              </label>
              <label class="uk-field">
                <span>TMI estimé (%)</span>
                <select bind:value={draft.tmiEstime} onchange={() => onDraftEdited('optimize')}>
                  <option value={0}>0 %</option>
                  <option value={11}>11 %</option>
                  <option value={30}>30 %</option>
                  <option value={41}>41 %</option>
                  <option value={45}>45 %</option>
                </select>
              </label>
              <label class="uk-field">
                <span>Dividendes bruts (€)</span>
                <input type="number" min="0" step="500" bind:value={draft.dividendesBruts} oninput={() => onDraftEdited('pfu')} />
              </label>
              <label class="uk-field">
                <span>Versement PER (€)</span>
                <input type="number" min="0" step="500" bind:value={draft.perVersement} oninput={() => onDraftEdited('per')} />
              </label>
              <label class="uk-field">
                <span>Emploi domicile (€)</span>
                <input type="number" min="0" step="250" bind:value={draft.depensesEmploiDomicile} oninput={() => onDraftEdited('niches')} />
              </label>
              <label class="uk-field">
                <span>Dons Coluche 75 % (€)</span>
                <input type="number" min="0" step="50" bind:value={draft.donColuche} oninput={() => onDraftEdited('niches')} />
              </label>
              <label class="uk-field">
                <span>Enfants à charge IR</span>
                <input type="number" min="0" max="10" bind:value={draft.nbEnfantsCharge} oninput={() => onDraftEdited('niches')} />
              </label>
              <label class="uk-field">
                <span>Zone IR</span>
                <select bind:value={draft.domIR} onchange={() => onDraftEdited('ir')}>
                  <option value="metro">Métropole</option>
                  <option value="dom30">DOM 30 %</option>
                  <option value="dom40">DOM 40 %</option>
                </select>
              </label>
              <div class="uk-checks uk-span-2">
                <label><input type="checkbox" bind:checked={draft.estCadre} onchange={() => onDraftEdited('salaire')} /> Cadre</label>
                <label><input type="checkbox" bind:checked={draft.effectif50Plus} onchange={() => onDraftEdited('salaire')} /> 50+ sal.</label>
                <label><input type="checkbox" bind:checked={draft.fraisPro10} onchange={() => onDraftEdited('ir')} /> Frais pro 10 %</label>
              </div>
            {:else}
              <label class="uk-field">
                <span>Budget dirigeant (€)</span>
                <input type="number" min="0" step="5000" bind:value={draft.dirigeantBudget} oninput={() => onDraftEdited('profile')} />
              </label>
              <label class="uk-field">
                <span>CA entreprise (€)</span>
                <input type="number" min="0" step="5000" bind:value={draft.entrepriseCA} oninput={() => onDraftEdited('profile')} />
              </label>
              <label class="uk-field">
                <span>Bénéfice IS (€)</span>
                <input type="number" min="0" step="2500" bind:value={draft.entrepriseBeneficeIS} oninput={() => onDraftEdited('profile')} />
              </label>
              <label class="uk-field">
                <span>Taux CFE (%)</span>
                <input type="number" min="0" step="0.5" bind:value={draft.cfeTauxCommunal} oninput={() => onDraftEdited('profile')} />
              </label>
              <label class="uk-field uk-span-2">
                <span>Notes chiffrées (AES-256-GCM)</span>
                <textarea rows="2" bind:value={draft.notes} oninput={() => onDraftEdited('profile')}></textarea>
              </label>
            {/if}
          </div>

          <div class="uk-save-bar">
            <span class="uk-save-status {dirty || !session ? 'is-dirty' : ''}">
              {#if session}
                {savedFlash ? t.savedOk : dirty ? t.dirtyTag : t.syncedTag}
              {:else}
                {lockedVault ? 'Coffre PQ verrouillé' : 'Mode invité (RAM)'}
              {/if}
            </span>
            <div class="uk-save-actions">
              <button type="button" class="uk-btn-ghost" onclick={() => runProfileAction('optimize')}>▶ Optimiser</button>
              {#if session}
                <button type="button" class="uk-btn-primary" onclick={saveDraftToVault} disabled={saving}>
                  {saving ? '…' : t.saveBtn}
                </button>
              {:else if lockedVault}
                <button type="button" class="uk-btn-primary" onclick={() => { showQuickUnlock = true; }}>
                  Déverrouiller PQ
                </button>
              {:else}
                <a href={localePath(lang, '/profile')} class="uk-btn-primary" style="text-decoration:none;">
                  Sceller en Coffre PQ →
                </a>
              {/if}
            </div>
          </div>
          {#if saveErr}
            <p class="uk-err">{saveErr}</p>
          {/if}
        {:else}
          <!-- Machine tab: quick Linux/Audit presets -->
          <div class="uk-machine-presets">
            <button type="button" onclick={() => executeCommand('uname -a && ls -la /impots', 'uname')}>uname &amp; ls /impots</button>
            <button type="button" onclick={() => executeCommand('cat /impots/profile.json', 'cat')}>cat profile.json</button>
            <button type="button" onclick={() => executeCommand('impots-calc profile', 'profile')}>impots-calc profile</button>
            <button type="button" onclick={() => executeCommand('impots-pq verify', 'verify')}>impots-pq verify</button>
            <button type="button" onclick={() => executeCommand('impots-audit sunset', 'sunset')}>audit sunset</button>
            <button type="button" onclick={() => { logs = []; }}>{t.clear}</button>
          </div>
          <div class="uk-cap-line">
            <span>COI: {hasCoi ? 'OK' : 'OFF'}</span>
            <span>JSPI: {hasJspi ? 'OK' : 'CLI'}</span>
            <span>9p: /impots/profile.json</span>
          </div>
        {/if}

        {#if dockMode !== 'fullscreen' && activeResult && activeTab !== 'machine'}
          <div class="uk-result-stage">
            <DockResultCard
              run={activeResult}
              profile={draft}
              vault={session?.vault ?? lockedVault}
              {lang}
              onDismiss={() => { activeResult = null; }}
              onRunCmd={(c) => executeCommand(c)}
            />
          </div>
        {/if}
      </div>

      <!-- Right / Bottom Machine Stage (in fullscreen: Result Card + Live Console side-by-side with controls!) -->
      <div class="uk-stage-col {activeTab === 'machine' ? 'is-full' : ''}">
        {#if dockMode === 'fullscreen' && activeResult && activeTab !== 'machine'}
          <div class="uk-result-stage is-fullscreen">
            <DockResultCard
              run={activeResult}
              profile={draft}
              vault={session?.vault ?? lockedVault}
              {lang}
              onDismiss={() => { activeResult = null; }}
              onRunCmd={(c) => executeCommand(c)}
            />
          </div>
        {/if}

        <!-- Persistent Live Machine Terminal Stream (closed by default, toggleable & top-edge resizable!) -->
        <div
          class="uk-console {activeTab === 'machine' ? 'is-full' : consoleExpanded ? 'is-open' : 'is-collapsed'} {execFlash ? 'is-flash' : ''}"
          style={activeTab !== 'machine' && consoleExpanded ? `height:${consoleHeight}px;` : undefined}
        >
        {#if activeTab !== 'machine' && consoleExpanded}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="uk-console-resize" onmousedown={startConsoleResize} title="Glisser pour redimensionner le terminal"></div>
        {/if}
        <div class="uk-console-head">
          <button
            type="button"
            class="uk-console-toggle"
            onclick={toggleConsole}
            aria-expanded={activeTab === 'machine' || consoleExpanded}
          >
            <span class="uk-led {runningCmd || execFlash ? 'is-busy' : vmState === 'wasm' ? 'is-wasm' : 'is-cli'}" aria-hidden="true"></span>
            {#if !consoleExpanded && activeTab !== 'machine' && lastFullCmd}
              <span class="uk-console-cmd">$ {lastFullCmd}</span>
              {#if lastRunMs !== null}
                <span class="uk-console-meta">✓ {lastRunMs}ms</span>
              {/if}
            {:else}
              <span>{t.consoleTitle}</span>
              {#if lastFullCmd}
                <span class="uk-console-cmd">$ {lastFullCmd}</span>
              {/if}
              {#if lastRunMs !== null}
                <span class="uk-console-meta">✓ {lastRunMs}ms</span>
              {/if}
            {/if}
          </button>
          <div class="uk-console-tools">
            {#if activeTab === 'machine' || consoleExpanded}
              <button type="button" onclick={() => { logs = []; }}>{t.clear}</button>
            {/if}
            {#if activeTab !== 'machine'}
              <button
                type="button"
                class="uk-console-expand-btn"
                onclick={toggleConsole}
                aria-label={consoleExpanded ? 'Réduire le terminal' : 'Afficher le terminal'}
              >
                {consoleExpanded ? '▾ Masquer' : '▴ Terminal'}
              </button>
            {/if}
          </div>
        </div>

        {#if activeTab === 'machine' || consoleExpanded}
          <pre class="uk-term" bind:this={termEl}>{logs.join('\n')}</pre>
          <form class="uk-cmd-row" onsubmit={(e) => { e.preventDefault(); executeCommand(cmdInput); }}>
            <span class="uk-prompt">#</span>
            <input
              type="text"
              bind:value={cmdInput}
              onkeydown={onCmdKeydown}
              placeholder={t.cmdPlaceholder}
              autocomplete="off"
              spellcheck="false"
            />
            <button type="submit" disabled={runningCmd || !cmdInput.trim()}>{t.run}</button>
          </form>
        {/if}
      </div>
      </div>
      </div>
    </aside>
{/if}

<style>
  .uk-dock {
    position: fixed;
    z-index: 95;
    background: var(--surface);
    color: var(--text);
    border: 1px solid var(--border);
    box-shadow: 0 22px 54px -12px rgba(6, 11, 28, 0.32);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    font-family: var(--sans);
  }
  :global([data-theme="dark"]) .uk-dock {
    box-shadow: 0 24px 58px -12px rgba(0, 0, 0, 0.78);
  }

  /* Minimized Gmail-compose bar */
  .uk-dock-min {
    bottom: 0;
    right: 20px;
    width: min(350px, calc(100vw - 24px));
    height: 44px;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    background: #0a1022;
    color: #f1f5f9;
    border-color: rgba(148, 175, 235, 0.22);
    padding: 0 8px 0 12px;
  }
  .uk-min-main {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
    background: transparent;
    border: none;
    color: inherit;
    cursor: pointer;
    text-align: left;
    padding: 6px 0;
    font-family: var(--sans);
  }
  .uk-min-title {
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-min-pill {
    font-family: var(--mono);
    font-size: 0.7rem;
    font-weight: 600;
    color: #6ee7b7;
    background: rgba(16, 185, 129, 0.14);
    border: 1px solid rgba(16, 185, 129, 0.28);
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  /* Gmail-compose floating window */
  .uk-dock-compose {
    bottom: 0;
    right: 20px;
    width: min(520px, calc(100vw - 24px));
    height: min(600px, calc(100vh - 80px));
    border-bottom: none;
    border-radius: 10px 10px 0 0;
  }

  /* Full-height Right Sidepanel (pushes site left on >= 980px) */
  .uk-dock-side {
    top: 0;
    right: 0;
    bottom: 0;
    max-width: 100vw;
    border-top: none;
    border-right: none;
    border-bottom: none;
    border-radius: 0;
    box-shadow: -8px 0 30px -12px rgba(6, 11, 28, 0.22);
  }
  /* Fullscreen Executive Cockpit */
  .uk-dock-full {
    inset: 0;
    width: 100vw;
    height: 100vh;
    border: none;
    border-radius: 0;
    z-index: 110;
  }
  .uk-shell {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .uk-shell.is-split {
    display: grid;
    grid-template-columns: minmax(380px, 0.92fr) minmax(0, 1.15fr);
  }
  .uk-shell.is-split .uk-body {
    border-right: 1px solid var(--border);
    padding: 18px 22px;
  }
  .uk-stage-col {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    min-height: 0;
  }
  .uk-stage-col.is-full,
  .uk-shell.is-split .uk-stage-col {
    flex: 1;
    min-height: 0;
  }
  .uk-result-stage.is-fullscreen {
    margin-top: 0;
    padding: 18px 22px;
    background: var(--surface-2);
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }
  @media (max-width: 920px) {
    .uk-shell.is-split {
      display: flex;
      flex-direction: column;
    }
    .uk-shell.is-split .uk-body {
      border-right: none;
    }
  }
  .uk-resize-handle {
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 5px;
    cursor: col-resize;
    z-index: 4;
    transition: background 0.14s ease;
  }
  .uk-resize-handle:hover {
    background: var(--blue);
  }

  /* Compact Quick Unlock dialog */
  .uk-dock-unlock {
    bottom: 0;
    right: 20px;
    width: min(370px, calc(100vw - 24px));
    border-bottom: none;
    border-radius: 10px 10px 0 0;
  }
  .uk-unlock-body {
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .uk-unlock-desc {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--muted);
    line-height: 1.45;
  }
  .uk-unlock-input {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface-2);
    color: var(--text);
    font-family: var(--sans);
    font-size: var(--text-sm);
  }
  .uk-unlock-cta {
    width: 100%;
    justify-content: center;
  }
  .uk-unlock-link {
    font-family: var(--mono);
    font-size: var(--text-2xs);
    color: var(--blue);
    text-align: center;
  }

  /* Dark editorial chrome bar */
  .uk-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 10px 9px 13px;
    background: #0a1022;
    color: #f1f5f9;
    border-bottom: 1px solid rgba(148, 175, 235, 0.16);
    flex-shrink: 0;
  }
  .uk-head-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .uk-head-titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .uk-head-name {
    font-size: 0.82rem;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-head-sub {
    font-family: var(--mono);
    font-size: 10.5px;
    color: #94a3b8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .uk-led {
    width: 8px;
    height: 8px;
    border-radius: 99px;
    flex-shrink: 0;
  }
  .uk-led.is-wasm { background: #34d399; box-shadow: 0 0 8px rgba(52, 211, 153, 0.7); }
  .uk-led.is-cli { background: #60a5fa; }
  .uk-led.is-busy { background: #fbbf24; animation: ukPulse 0.9s infinite; }
  @keyframes ukPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.45; transform: scale(0.82); }
  }

  .uk-win-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
  .uk-pill-btn {
    height: 26px;
    padding: 0 8px;
    border-radius: 5px;
    border: 1px solid rgba(148, 175, 235, 0.28);
    background: rgba(255, 255, 255, 0.06);
    color: #e2e8f0;
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.14s ease, border-color 0.14s ease;
  }
  .uk-pill-btn:hover { background: rgba(96, 165, 250, 0.2); border-color: rgba(96, 165, 250, 0.5); }
  .uk-pill-btn.is-wasm { border-color: rgba(52, 211, 153, 0.45); color: #6ee7b7; }
  .uk-icon-btn {
    width: 26px;
    height: 26px;
    border-radius: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: #cbd5e1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease;
  }
  .uk-icon-btn:hover { background: rgba(255, 255, 255, 0.11); color: #ffffff; }
  .uk-icon-btn.is-active { background: rgba(96, 165, 250, 0.22); color: #93c5fd; }
  .uk-icon-btn.is-danger:hover { background: rgba(239, 68, 68, 0.22); color: #fca5a5; }

  /* Tabs bar */
  .uk-tabs-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 12px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
    flex-shrink: 0;
  }
  .uk-tabs {
    display: inline-flex;
    gap: 2px;
  }
  .uk-tab {
    position: relative;
    padding: 9px 11px;
    border: none;
    background: transparent;
    color: var(--muted);
    font-family: var(--sans);
    font-size: var(--text-xs);
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .uk-tab:hover { color: var(--text); }
  .uk-tab.is-active { color: var(--blue); }
  .uk-tab.is-active::after {
    content: '';
    position: absolute;
    left: 6px;
    right: 6px;
    bottom: -1px;
    height: 2px;
    background: var(--blue);
  }
  .uk-dirty-dot {
    width: 6px;
    height: 6px;
    border-radius: 99px;
    background: var(--amber);
  }
  .uk-autorun {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--muted);
    cursor: pointer;
    user-select: none;
  }
  .uk-autorun input { accent-color: var(--blue); }

  /* Gamified Mastery Progress & Missions Strip */
  .uk-gamify {
    padding: 8px 12px 9px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex-shrink: 0;
  }
  .uk-gamify-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .uk-rank-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: none;
    background: transparent;
    padding: 0;
    cursor: pointer;
    font-family: var(--sans);
    min-width: 0;
  }
  .uk-rank-pill {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(0, 0, 145, 0.08);
    color: var(--blue);
    border: 1px solid rgba(0, 0, 145, 0.22);
    white-space: nowrap;
  }
  :global([data-theme="dark"]) .uk-rank-pill {
    background: rgba(96, 165, 250, 0.14);
    border-color: rgba(96, 165, 250, 0.3);
  }
  .uk-xp-num {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
  }
  .uk-mission-cnt {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--muted);
    white-space: nowrap;
  }
  .uk-euros-chip {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    color: var(--green);
    background: rgba(5, 150, 105, 0.09);
    border: 1px solid rgba(5, 150, 105, 0.24);
    padding: 2px 7px;
    border-radius: 4px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .uk-xp-track {
    height: 5px;
    border-radius: 99px;
    background: var(--surface-2);
    overflow: hidden;
  }
  .uk-xp-fill {
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, var(--blue) 0%, var(--green) 100%);
    transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .uk-xp-toast {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    color: var(--green);
    background: rgba(5, 150, 105, 0.08);
    border: 1px solid rgba(5, 150, 105, 0.24);
    border-radius: 5px;
    padding: 4px 8px;
  }
  .uk-missions-box {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
    padding-top: 3px;
  }
  .uk-mission-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 7px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    cursor: pointer;
    text-align: left;
    font-family: var(--sans);
    font-size: 10.5px;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .uk-mission-item:hover { border-color: var(--blue); }
  .uk-mission-item.is-done {
    border-color: rgba(5, 150, 105, 0.3);
    background: rgba(5, 150, 105, 0.06);
  }
  .uk-mission-check {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
    flex-shrink: 0;
  }
  .uk-mission-item.is-done .uk-mission-check { color: var(--green); }
  .uk-mission-lbl {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-mission-xp {
    font-family: var(--mono);
    font-size: 9.5px;
    font-weight: 600;
    color: var(--blue);
    flex-shrink: 0;
  }
  .uk-mission-item.is-done .uk-mission-xp { color: var(--green); }

  /* Main scrollable workspace */
  .uk-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .uk-body.is-machine-full {
    flex: 0 0 auto;
    padding: 10px 12px;
    gap: 8px;
    border-bottom: 1px solid var(--border);
  }

  /* 1-click Calculation Trigger Grid */
  .uk-calc-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }
  .uk-calc-btn {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 9px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    font-family: var(--sans);
    transition: border-color 0.14s ease, background 0.14s ease, transform 0.12s ease;
  }
  .uk-calc-btn:hover {
    border-color: var(--blue);
    background: var(--surface-2);
    transform: translateY(-1px);
  }
  .uk-calc-btn.is-selected {
    border-color: var(--blue);
    background: rgba(0, 0, 145, 0.05);
  }
  :global([data-theme="dark"]) .uk-calc-btn.is-selected {
    background: rgba(96, 165, 250, 0.12);
  }

  .uk-result-stage {
    margin-top: auto;
    padding-top: 4px;
    flex-shrink: 0;
  }
  .uk-calc-play {
    font-size: 10px;
    color: var(--blue);
    margin-top: 3px;
    flex-shrink: 0;
  }
  .uk-calc-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .uk-calc-copy strong {
    font-size: 0.78rem;
    font-weight: 600;
    line-height: 1.25;
  }
  .uk-calc-copy span {
    font-family: var(--mono);
    font-size: 10px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .uk-foot-links {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-family: var(--mono);
    font-size: 11px;
    padding-top: 4px;
  }
  .uk-foot-links a { color: var(--blue); }
  .uk-link-btn {
    border: none;
    background: transparent;
    color: var(--muted);
    font-family: var(--mono);
    font-size: 11px;
    cursor: pointer;
  }
  .uk-link-btn:hover { color: var(--blue); }

  /* Profile Sub-tabs & Compact Form */
  .uk-subtabs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .uk-subtab {
    padding: 4px 9px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  .uk-subtab.is-active {
    background: var(--blue);
    border-color: var(--blue);
    color: #ffffff;
  }
  :global([data-theme="dark"]) .uk-subtab.is-active {
    color: #060913;
  }

  .uk-form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .uk-span-2 { grid-column: span 2; }
  .uk-field {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .uk-field span {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--muted);
  }
  .uk-field input,
  .uk-field select,
  .uk-field textarea {
    width: 100%;
    padding: 6px 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-family: var(--sans);
    font-size: 0.8rem;
  }
  .uk-field input:focus,
  .uk-field select:focus,
  .uk-field textarea:focus {
    outline: none;
    border-color: var(--blue);
  }
  .uk-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-size: 0.78rem;
    color: var(--text-soft);
    padding: 2px 0;
  }
  .uk-checks label { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
  .uk-checks input { accent-color: var(--blue); }

  /* Itemized Biens & Assurances-Vie / Épargne editor */
  .uk-list-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    color: var(--muted);
  }
  .uk-list-head strong {
    font-family: var(--mono);
    color: var(--text);
  }
  .uk-add-btn {
    padding: 4px 9px;
    border-radius: 5px;
    border: 1px solid var(--blue);
    background: rgba(0, 0, 145, 0.06);
    color: var(--blue);
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }
  .uk-add-btn:hover { background: var(--blue); color: #ffffff; }
  .uk-item-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
    max-height: 220px;
    overflow-y: auto;
  }
  .uk-item-row {
    padding: 8px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .uk-item-top {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .uk-item-name {
    flex: 1;
    min-width: 0;
    padding: 5px 7px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 11.5px;
    font-weight: 600;
  }
  .uk-item-top select {
    max-width: 155px;
    padding: 5px 6px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 11px;
  }
  .uk-del-btn {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--muted);
    font-size: 11px;
    cursor: pointer;
    flex-shrink: 0;
  }
  .uk-del-btn:hover { border-color: var(--red); color: var(--red); }
  .uk-item-nums {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .uk-item-nums.uk-item-nums-3 {
    grid-template-columns: 1fr 1fr 56px;
  }
  .uk-item-nums label {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .uk-item-nums span {
    font-size: 9.5px;
    color: var(--muted);
  }
  .uk-item-nums input {
    width: 100%;
    padding: 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-family: var(--mono);
    font-size: 11px;
  }

  .uk-save-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    margin-top: auto;
  }
  .uk-save-status {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--green);
  }
  .uk-save-status.is-dirty { color: var(--amber); }
  .uk-save-actions {
    display: inline-flex;
    gap: 6px;
  }
  .uk-btn-primary {
    padding: 7px 12px;
    border-radius: 6px;
    border: 1px solid var(--blue-deep);
    background: var(--blue-deep);
    color: #ffffff;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .uk-btn-primary:hover { filter: brightness(1.12); }
  :global([data-theme="dark"]) .uk-btn-primary {
    background: var(--blue);
    border-color: var(--blue);
    color: #060913;
  }
  .uk-btn-ghost {
    padding: 7px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
  }
  .uk-btn-ghost:hover { border-color: var(--blue); color: var(--blue); }
  .uk-err {
    margin: 0;
    font-size: 11px;
    color: var(--red);
  }

  /* Machine tab presets */
  .uk-machine-presets {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .uk-machine-presets button {
    padding: 4px 8px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 10.5px;
    cursor: pointer;
  }
  .uk-machine-presets button:hover { border-color: var(--blue); color: var(--blue); }
  .uk-cap-line {
    display: flex;
    gap: 10px;
    font-family: var(--mono);
    font-size: 10px;
    color: var(--muted);
  }

  /* Persistent Bottom Live Unkernel Machine Console */
  .uk-console {
    position: relative;
    display: flex;
    flex-direction: column;
    background: #070c18;
    color: #dbe7ff;
    border-top: 1px solid rgba(148, 175, 235, 0.22);
    flex-shrink: 0;
    transition: border-color 0.2s ease;
  }
  .uk-console-resize {
    position: absolute;
    top: -3px;
    left: 0;
    right: 0;
    height: 7px;
    cursor: row-resize;
    z-index: 5;
  }
  .uk-console-resize::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 50%;
    transform: translateX(-50%);
    width: 36px;
    height: 2px;
    border-radius: 99px;
    background: rgba(148, 175, 235, 0.35);
    transition: background 0.14s ease, width 0.14s ease;
  }
  .uk-console-resize:hover::after {
    width: 64px;
    background: #60a5fa;
  }
  .uk-console.is-flash {
    border-top-color: #34d399;
  }
  .uk-console.is-open { height: 200px; }
  .uk-console.is-full { flex: 1; min-height: 220px; }
  .uk-console.is-collapsed { height: auto; }

  .uk-console-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 11px;
    background: #0d152a;
    border-bottom: 1px solid rgba(148, 175, 235, 0.14);
    font-family: var(--mono);
    font-size: 10.5px;
  }
  .uk-console.is-collapsed .uk-console-head {
    border-bottom: none;
  }
  .uk-console-toggle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: none;
    background: transparent;
    color: #cbd5e1;
    font-family: var(--mono);
    font-size: 10.5px;
    cursor: pointer;
    min-width: 0;
    flex: 1;
    text-align: left;
  }
  .uk-console-cmd {
    color: #93c5fd;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-console-meta {
    color: #6ee7b7;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .uk-console-expand-btn {
    padding: 2px 7px;
    border-radius: 4px;
    border: 1px solid rgba(148, 175, 235, 0.25) !important;
    background: rgba(255, 255, 255, 0.05) !important;
    color: #cbd5e1 !important;
  }
  .uk-console-expand-btn:hover {
    border-color: rgba(147, 197, 253, 0.55) !important;
    color: #ffffff !important;
  }
  .uk-console-tools {
    display: inline-flex;
    gap: 8px;
  }
  .uk-console-tools button {
    border: none;
    background: transparent;
    color: #94a3b8;
    font-family: var(--mono);
    font-size: 10.5px;
    cursor: pointer;
  }
  .uk-console-tools button:hover { color: #ffffff; }

  .uk-term {
    flex: 1;
    margin: 0;
    padding: 8px 11px;
    overflow-y: auto;
    font-family: var(--mono);
    font-size: 11px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
    color: #dbe7ff;
  }
  .uk-cmd-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 9px;
    border-top: 1px solid rgba(148, 175, 235, 0.14);
    background: #0a1022;
  }
  .uk-prompt {
    font-family: var(--mono);
    font-size: 11.5px;
    color: #34d399;
    font-weight: 700;
  }
  .uk-cmd-row input {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    color: #f8fafc;
    font-family: var(--mono);
    font-size: 11.5px;
    outline: none;
  }
  .uk-cmd-row button {
    padding: 4px 9px;
    border-radius: 4px;
    border: 1px solid rgba(96, 165, 250, 0.4);
    background: rgba(96, 165, 250, 0.15);
    color: #93c5fd;
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .uk-cmd-row button:disabled { opacity: 0.45; cursor: default; }

  @media (max-width: 640px) {
    .uk-dock-compose,
    .uk-dock-min,
    .uk-dock-unlock {
      right: 12px;
      left: 12px;
      width: auto;
    }
    .uk-calc-grid { grid-template-columns: 1fr; }
  }
</style>
