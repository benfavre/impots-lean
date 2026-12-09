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
  import { computeFranceBenchmarks2026 } from '../lib/franceBenchmarks2026';
  import { parseShareFragment, decryptShareFragment, type SharedDossierPayload } from '../lib/encryptedShare';
  import type { SocialCardSpec } from '../lib/socialCard';
  import ShareCardModal from './ShareCardModal.svelte';
  import DockResultCard, { type RichCalcKind, type RichCalcRun } from './DockResultCard.svelte';
  import ov from '../data/overview.json';

  interface Props {
    lang?: Locale;
    standalone?: boolean;
  }
  let { lang = 'fr', standalone = false }: Props = $props();

  const copy = {
    fr: {
      title: 'unkernel.dev · Profil PQ',
      tabProfile: 'Mon Profil',
      tabCalc: 'Bilan 2026',
      tabMachine: 'Machine',
      editShort: 'Modifier',
      backToOverview: 'Voir le bilan',
      detailedTitle: 'Simulateurs détaillés',
      potentialLabel: 'potentiels',
      missionsLabel: 'missions',
      guestLabel: 'Mode démo · RAM',
      lockedLabel: 'Coffre verrouillé',
      vaultLabel: 'Coffre PQ ✓',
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
      subTabs: ['Famille', 'Revenus', 'Biens', 'Épargne', 'Pro'],
      kpiNet: 'Net / mois',
      kpiIr: 'IR estimé',
      kpiSuper: 'Superbrut',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Déverrouiller votre coffre PQ',
      unlockDesc: 'Accédez à votre profil chiffré et à la machine unkernel.dev directement depuis cette page.',
      unlockPasskey: 'Déverrouiller avec Passkey / FIDO2',
      unlockPass: 'Déverrouiller le coffre',
      passPlaceholder: 'Phrase secrète du coffre…',
      fullProfile: 'Ouvrir /profile/ →',
      openCockpit: 'Page dédiée /cockpit ↗',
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
      tabProfile: 'My Profile',
      tabCalc: '2026 Overview',
      tabMachine: 'Machine',
      editShort: 'Edit',
      backToOverview: 'Overview',
      detailedTitle: 'Detailed simulators',
      potentialLabel: 'potential',
      missionsLabel: 'missions',
      guestLabel: 'Demo · RAM',
      lockedLabel: 'Vault locked',
      vaultLabel: 'PQ Vault ✓',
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
      subTabs: ['Family', 'Income', 'Assets', 'Savings', 'Business'],
      kpiNet: 'Net / mo',
      kpiIr: 'Est. IR',
      kpiSuper: 'Employer cost',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Unlock your PQ Vault',
      unlockDesc: 'Access your encrypted fiscal profile and live unkernel.dev machine right from this page.',
      unlockPasskey: 'Unlock with Passkey / FIDO2',
      unlockPass: 'Unlock Vault',
      passPlaceholder: 'Vault passphrase…',
      fullProfile: 'Open /profile/ →',
      openCockpit: 'Full page /cockpit ↗',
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
      tabProfile: 'Mein Profil',
      tabCalc: 'Bilanz 2026',
      tabMachine: 'Maschine',
      editShort: 'Bearbeiten',
      backToOverview: 'Bilanz',
      detailedTitle: 'Detail-Simulatoren',
      potentialLabel: 'Potenzial',
      missionsLabel: 'Missionen',
      guestLabel: 'Demo · RAM',
      lockedLabel: 'Tresor gesperrt',
      vaultLabel: 'PQ-Tresor ✓',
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
      subTabs: ['Familie', 'Einkommen', 'Immobilien', 'Sparen', 'Firma'],
      kpiNet: 'Netto / Mon.',
      kpiIr: 'IR 2026',
      kpiSuper: 'AG-Kosten',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'PQ-Tresor entsperren',
      unlockDesc: 'Entsperren Sie Ihr Profil und die unkernel.dev-Maschine direkt auf dieser Seite.',
      unlockPasskey: 'Mit Passkey / FIDO2 entsperren',
      unlockPass: 'Tresor entsperren',
      passPlaceholder: 'Passphrase…',
      fullProfile: '/profile/ öffnen →',
      openCockpit: 'Vollseite /cockpit ↗',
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
      tabProfile: 'Mi Perfil',
      tabCalc: 'Balance 2026',
      tabMachine: 'Máquina',
      editShort: 'Editar',
      backToOverview: 'Balance',
      detailedTitle: 'Simuladores detallados',
      potentialLabel: 'potenciales',
      missionsLabel: 'misiones',
      guestLabel: 'Demo · RAM',
      lockedLabel: 'Bóveda bloqueada',
      vaultLabel: 'Bóveda PQ ✓',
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
      subTabs: ['Familia', 'Ingresos', 'Bienes', 'Ahorro', 'Empresa'],
      kpiNet: 'Neto / mes',
      kpiIr: 'IR 2026',
      kpiSuper: 'Coste emp.',
      kpiIfi: 'IFI 2026',
      unlockTitle: 'Desbloquear bóveda PQ',
      unlockDesc: 'Abre tu perfil cifrado y la máquina unkernel.dev directamente desde esta página.',
      unlockPasskey: 'Desbloquear con Passkey / FIDO2',
      unlockPass: 'Desbloquear bóveda',
      passPlaceholder: 'Frase secreta…',
      fullProfile: 'Abrir /profile/ →',
      openCockpit: 'Página completa /cockpit ↗',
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

  let sitLabel = $derived.by(() => {
    const map: Record<string, Record<string, string>> = {
      fr: { celibataire: 'Célibataire', marie: 'Marié(e)', pacse: 'Pacsé(e)', concubinage: 'Concubinage', divorce: 'Divorcé(e)', veuf: 'Veuf/Veuve' },
      en: { celibataire: 'Single', marie: 'Married', pacse: 'PACS', concubinage: 'Partnered', divorce: 'Divorced', veuf: 'Widowed' },
      de: { celibataire: 'Ledig', marie: 'Verheiratet', pacse: 'PACS', concubinage: 'Lebensgem.', divorce: 'Geschieden', veuf: 'Verwitwet' },
      es: { celibataire: 'Soltero/a', marie: 'Casado/a', pacse: 'PACS', concubinage: 'Pareja', divorce: 'Divorciado/a', veuf: 'Viudo/a' },
    };
    return (map[lang] ?? map.fr)[draft?.situationFamiliale || 'celibataire'] || 'Célibataire';
  });

  let primaryCards = $derived.by(() => {
    const isEn = lang === 'en';
    const isDe = lang === 'de';
    const isEs = lang === 'es';
    const L = (fr: string, en: string, de: string, es: string) => (isEn ? en : isDe ? de : isEs ? es : fr);
    const netMo = synth ? `${fmtEur(synth.sal.netMensuelApresIR, lang, 0)}/m` : '—';
    const aidesCount = aidesSummary?.aides.filter((a) => a.status === 'eligible').length ?? 0;
    const aidesEur = aidesSummary?.totalAnnualEligibleEuros ?? 0;
    const optEur = optSummary?.totalCombinedSavings ?? 0;
    const optCount = optSummary?.suggestions.length ?? 0;
    const succTax = estate?.droitsSuccessionTotal ?? 0;
    return [
      {
        key: 'profile',
        title: L('Synthèse', 'Overview', 'Überblick', 'Resumen'),
        val: netMo,
        sub: L('Net après IR & charges', 'Net after IR & payroll', 'Netto nach IR', 'Neto tras IR'),
        tone: 'base' as const,
      },
      {
        key: 'aides',
        title: L('Aides 2026', '2026 Aides', 'Förderung', 'Ayudas 2026'),
        val: aidesEur > 0 ? `+${fmtEur(aidesEur, lang, 0)}` : `${aidesCount} ${L('éligibles', 'eligible', 'aktiv', 'activas')}`,
        sub: `${aidesCount} ${L('aides CAF · DGFiP · ANAH', 'aides CAF · DGFiP', 'Leistungen aktiv', 'ayudas detectadas')}`,
        tone: aidesEur > 0 ? ('good' as const) : ('base' as const),
      },
      {
        key: 'optimize',
        title: L('Optimiser', 'Optimize', 'Optimieren', 'Optimizar'),
        val: optEur > 0 ? `+${fmtEur(optEur, lang, 0)}` : '0\u202f€',
        sub: `${optCount} ${L('leviers IR, PER & AV', 'IR, PER & estate levers', 'Steuerhebel', 'palancas fiscales')}`,
        tone: optEur > 0 ? ('good' as const) : ('base' as const),
      },
      {
        key: 'succession',
        title: L('Succession', 'Estate Tax', 'Erbschaft', 'Sucesiones'),
        val: fmtEur(succTax, lang, 0),
        sub: estate?.conjointExonere
          ? L('Conjoint exonéré 0 €', 'Spouse exempt €0', 'Partner 0 € frei', 'Cónyuge exento')
          : L('Droits & gain Art. 669', 'Tax & Art. 669 gain', 'Steuer & Art. 669', 'Cuota y Art. 669'),
        tone: succTax > 0 ? ('alert' as const) : ('good' as const),
      },
    ];
  });

  let detailTiles = $derived.by(() => {
    const isEn = lang === 'en';
    const isDe = lang === 'de';
    const isEs = lang === 'es';
    const L = (fr: string, en: string, de: string, es: string) => (isEn ? en : isDe ? de : isEs ? es : fr);
    return [
      {
        key: 'salaire',
        title: L('Salaire & RGDU', 'Salary & RGDU', 'Gehalt & RGDU', 'Salario y RGDU'),
        val: synth ? `${fmtEur(synth.sal.netMensuelApresIR, lang, 0)}/m` : '—',
        ref: 'CSS L241-13',
        tone: synth?.sal.above3Smic ? ('alert' as const) : ('base' as const),
      },
      {
        key: 'ir',
        title: L('IR 2026', 'Income Tax', 'Einkommenst.', 'IRPF 2026'),
        val: synth ? fmtEur(synth.irApresNiches, lang, 0) : '—',
        ref: 'CGI Art. 197',
        tone: 'base' as const,
      },
      {
        key: 'niches',
        title: L('Niches fiscales', 'Tax Credits', 'Abzüge (10k)', 'Deducciones'),
        val: synth ? (synth.niches.totalRetenuEuros > 0 ? `−${fmtEur(synth.niches.totalRetenuEuros, lang, 0)}` : '0\u202f€') : '—',
        ref: 'CGI 200-0 A',
        tone: (synth?.niches.totalRetenuEuros ?? 0) > 0 ? ('good' as const) : ('base' as const),
      },
      {
        key: 'pfu',
        title: L('PFU vs Barème', 'PFU vs Scale', 'PFU vs Tarif', 'PFU vs Escala'),
        val: synth ? (draft.dividendesBruts > 0 ? (synth.pfu.winnerIsBar ? L('Barème', 'Scale', 'Tarif', 'Escala') : 'PFU 31,4 %') : '0\u202f€ div.') : '—',
        ref: 'CGI 200 A',
        tone: 'base' as const,
      },
      {
        key: 'per',
        title: L('Plafond PER', 'PER 2026 Cap', 'PER-Limit', 'Tope PER'),
        val: synth ? (synth.per.economieEntree > 0 ? `−${fmtEur(synth.per.economieEntree, lang, 0)}` : fmtEur(synth.per.plafondTotal, lang, 0)) : '—',
        ref: 'CGI 163 quat.',
        tone: (synth?.per.economieEntree ?? 0) > 0 ? ('good' as const) : ('base' as const),
      },
      {
        key: 'ifi',
        title: L('IFI 2026', 'Wealth Tax IFI', 'IFI 2026', 'IFI 2026'),
        val: synth ? ((estate?.ifiEstime ?? synth.ifi.ifiEuros) > 0 ? fmtEur(estate?.ifiEstime ?? synth.ifi.ifiEuros, lang, 0) : L('0 € (exo.)', '€0 (exempt)', '0 € (frei)', '0 € (exento)')) : '—',
        ref: 'CGI Art. 964',
        tone: (estate?.ifiEstime ?? synth?.ifi.ifiEuros ?? 0) > 0 ? ('alert' as const) : ('good' as const),
      },
    ];
  });

  let benchmarks = $derived.by(() => {
    const netMoBeforeIr = synth ? synth.sal.netAvantIREuros / 12 : draft.salaireBrutAnnuel * 0.77 / 12;
    const effIrPct = synth && synth.sal.netAvantIREuros > 0
      ? (synth.irApresNiches / synth.sal.netAvantIREuros) * 100
      : 0;
    const netWealthTotal = estate ? Math.max(0, estate.patrimoineNetTotal) : 0;
    return computeFranceBenchmarks2026({
      netMonthlyBeforeIr: netMoBeforeIr,
      effectiveIrPct: effIrPct,
      netWealthTotal,
    });
  });

  // Social Share Modal & Zero-Server Encrypted Link State
  let shareModalOpen = $state(false);
  let shareModalInitialTab = $state<'card' | 'encrypted'>('card');

  let incomingSharePassRaw = $state<string | null>(null);
  let incomingSharePass = $state('');
  let incomingShareErr = $state('');
  let incomingShareBusy = $state(false);
  let sharedBanner = $state<{
    note?: string;
    createdAt: string;
    includeWealth: boolean;
    previousDraft: FiscalProfile2026;
  } | null>(null);

  let cockpitCardSpec = $derived.by((): SocialCardSpec => {
    const isEn = lang === 'en';
    const netMo = synth ? `${fmtEur(synth.sal.netMensuelApresIR, lang, 0)}/m` : '—';
    const coinFiscal = synth && synth.sal.superbrutEuros > 0
      ? `${(((synth.sal.superbrutEuros - synth.sal.netApresIREuros) / synth.sal.superbrutEuros) * 100).toFixed(1)}\u202f%`
      : '—';
    const optTotal = totalEurosUnlocked;
    const irVal = synth ? fmtEur(synth.irApresNiches, lang, 0) : '—';
    return {
      kicker: isEn ? '2026 FRENCH TAX ASSESSMENT · LEAN 4' : 'BILAN FISCAL 2026 · VÉRIFIÉ LEAN 4',
      title: isEn ? 'My 2026 French Tax & Benefits Summary' : 'Mon bilan fiscal, aides & salaire net 2026',
      subtitle: isEn
        ? `${benchmarks.salaryNetMonthly.labelEn} · Computed 100% locally in browser`
        : `${benchmarks.salaryNetMonthly.labelFr} · Calculé 100 % localement sans serveur`,
      metrics: [
        { label: isEn ? 'Net take-home / month' : 'Net en poche / mois', value: netMo, tone: 'good' },
        { label: isEn ? 'Income tax (IR 2026)' : 'Impôt sur le revenu 2026', value: irVal, tone: 'default' },
        { label: isEn ? 'Total tax wedge' : 'Coin socio-fiscal total', value: coinFiscal, tone: 'blue' },
        {
          label: isEn ? 'Aides & tax savings spotted' : 'Aides & économies détectées',
          value: optTotal > 0 ? `+${fmtEur(optTotal, lang, 0)}` : '0\u202f€',
          tone: optTotal > 0 ? 'good' : 'default',
        },
      ],
      highlightBar: {
        label: isEn ? 'France net salary position (INSEE EQTP)' : 'Positionnement salaire net France (INSEE EQTP)',
        pct: benchmarks.salaryNetMonthly.percentile,
        rightLabel: isEn ? benchmarks.salaryNetMonthly.labelEn : benchmarks.salaryNetMonthly.labelFr,
      },
      footerLeft: isEn ? 'Free · No account · 0 bytes uploaded' : 'Gratuit · Sans compte · 0 donnée envoyée',
      footerRight: 'impots.dev/cockpit',
    };
  });

  let cockpitAnonCardSpec = $derived.by((): SocialCardSpec => {
    const isEn = lang === 'en';
    const coinFiscal = synth && synth.sal.superbrutEuros > 0
      ? `${(((synth.sal.superbrutEuros - synth.sal.netApresIREuros) / synth.sal.superbrutEuros) * 100).toFixed(1)}\u202f%`
      : '—';
    const effIr = synth && synth.sal.netAvantIREuros > 0
      ? `${((synth.irApresNiches / synth.sal.netAvantIREuros) * 100).toFixed(1)}\u202f%`
      : '0,0\u202f%';
    const aidesCount = aidesSummary?.aides.filter((a) => a.status === 'eligible').length ?? 0;
    const leversCount = optSummary?.suggestions.length ?? 0;
    return {
      kicker: isEn ? 'ANONYMIZED 2026 TAX SNAPSHOT (%)' : 'BILAN FISCAL 2026 ANONYMISÉ (%)',
      title: isEn ? 'Where I stand on 2026 French taxes' : 'Mon profil fiscal 2026 en pourcentages',
      subtitle: isEn
        ? 'Amounts hidden · Official 2026 tax tables & INSEE / DGFiP benchmarks'
        : 'Montants masqués · Barèmes officiels 2026 & repères INSEE / DGFiP',
      metrics: [
        { label: isEn ? 'Total tax wedge' : 'Coin socio-fiscal', value: coinFiscal, tone: 'blue' },
        { label: isEn ? 'Effective IR rate' : 'Taux effectif d’IR', value: effIr, tone: 'default' },
        { label: isEn ? 'Salary decile (INSEE)' : 'Décile salaire (INSEE)', value: `Top ${benchmarks.salaryNetMonthly.topPct}\u202f%`, tone: 'good' },
        {
          label: isEn ? 'Aides & levers detected' : 'Aides & pistes détectées',
          value: `${aidesCount + leversCount}`,
          tone: 'good',
        },
      ],
      highlightBar: {
        label: isEn ? 'France net salary position (INSEE EQTP)' : 'Positionnement salaire net France (INSEE EQTP)',
        pct: benchmarks.salaryNetMonthly.percentile,
        rightLabel: isEn ? benchmarks.salaryNetMonthly.labelEn : benchmarks.salaryNetMonthly.labelFr,
      },
      footerLeft: isEn ? 'Amounts masked · 100% client-side' : 'Montants masqués · 100 % local',
      footerRight: 'impots.dev/cockpit',
    };
  });

  function openShareModal(tab: 'card' | 'encrypted' = 'card') {
    shareModalInitialTab = tab;
    shareModalOpen = true;
  }

  function applyDecryptedShare(payload: SharedDossierPayload) {
    const prev = normalizeProfile(JSON.parse(JSON.stringify(draft)));
    sharedBanner = {
      note: payload.note,
      createdAt: payload.createdAt,
      includeWealth: payload.includeWealth,
      previousDraft: prev,
    };
    draft = normalizeProfile(payload.profile);
    syncDerivedProfileTotals(draft);
    activeTab = 'calc';
    runProfileAction('profile');
    if (!standalone && dockMode === 'minimized') setMode('sidepanel');
  }

  async function inspectHashForShare() {
    if (typeof window === 'undefined') return;
    const parsed = parseShareFragment(window.location.hash);
    if (!parsed) return;
    if (parsed.mode === 'passphrase') {
      incomingSharePassRaw = parsed.raw;
      incomingShareErr = '';
      if (!standalone && dockMode === 'minimized') setMode('sidepanel');
      return;
    }
    try {
      const payload = await decryptShareFragment(parsed.raw);
      applyDecryptedShare(payload);
    } catch {
      incomingShareErr = lang === 'en' ? 'Invalid or corrupted encrypted link.' : 'Lien chiffré invalide ou tronqué.';
    }
  }

  async function unlockIncomingShare() {
    if (!incomingSharePassRaw || incomingShareBusy) return;
    incomingShareBusy = true;
    incomingShareErr = '';
    try {
      const payload = await decryptShareFragment(incomingSharePassRaw, incomingSharePass);
      incomingSharePassRaw = null;
      incomingSharePass = '';
      applyDecryptedShare(payload);
    } catch {
      incomingShareErr = lang === 'en' ? 'Wrong code — decryption failed.' : 'Code incorrect — échec du déchiffrement AES-256-GCM.';
    } finally {
      incomingShareBusy = false;
    }
  }

  function adoptSharedDossier() {
    if (!sharedBanner) return;
    sharedBanner = null;
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#share=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    onDraftEdited('profile');
  }

  function dismissSharedDossier() {
    if (sharedBanner) {
      draft = sharedBanner.previousDraft;
      syncDerivedProfileTotals(draft);
      sharedBanner = null;
      runProfileAction('profile');
    }
    incomingSharePassRaw = null;
    incomingSharePass = '';
    incomingShareErr = '';
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#share=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  let topInsight = $derived.by(() => {
    const isEn = lang === 'en';
    if (estate?.concubinageRisque60) {
      return {
        tone: 'alert' as const,
        tag: isEn ? 'Priority alert' : 'Alerte prioritaire',
        text: isEn
          ? 'Unmarried partners face 60% inheritance tax — PACS + will drops it to 0%.'
          : 'Union libre : 60 % de droits entre partenaires — PACS + testament ramène à 0 %.',
        actionKey: 'succession',
        cta: isEn ? 'Inspect →' : 'Voir le calcul →',
      };
    }
    if (synth?.sal.above3Smic && draft.salaireBrutAnnuel <= 72000) {
      return {
        tone: 'alert' as const,
        tag: 'CSS L241-13',
        text: isEn
          ? 'Just above the 3×SMIC RGDU employer cliff (+€1,313 sudden jump).'
          : 'Juste au-dessus de la falaise RGDU 3×SMIC (+1 313 € de saut employeur).',
        actionKey: 'salaire',
        cta: isEn ? 'Inspect cliff →' : 'Voir la falaise →',
      };
    }
    const best = optSummary?.suggestions[0];
    if (best && best.estimatedSavingsEuros > 0) {
      return {
        tone: 'blue' as const,
        tag: isEn ? 'Top lever' : 'Levier n°1',
        text: `${best.title} (−${fmtEur(best.estimatedSavingsEuros, lang, 0)})`,
        actionKey: 'optimize',
        cta: isEn ? 'Open levers →' : 'Voir les leviers →',
      };
    }
    return null;
  });

  let profileByteSize = $derived.by(() => {
    try {
      return new TextEncoder().encode(JSON.stringify(draft)).length;
    } catch {
      return 0;
    }
  });

  let logsCopied = $state(false);
  function copyMachineLogs() {
    try {
      navigator.clipboard?.writeText(logs.join('\n'));
      logsCopied = true;
      setTimeout(() => { logsCopied = false; }, 1800);
    } catch {}
  }

  let machineRecipes = $derived.by(() => {
    const isEn = lang === 'en';
    return [
      { title: isEn ? 'Inspect RAM profile' : 'Inspecter le profil RAM', cmd: 'cat /impots/profile.json', tag: 'cat' },
      { title: isEn ? 'Verify ML-DSA-87 seal' : 'Vérifier signature PQ', cmd: 'impots-pq verify', tag: 'verify' },
      { title: isEn ? 'Full 2026 CLI synthesis' : 'Synthèse complète CLI', cmd: 'impots-calc profile', tag: 'profile' },
      { title: isEn ? 'Kernel & 9p mount' : 'Système & montage 9p', cmd: 'uname -a && ls -la /impots', tag: 'uname' },
      { title: isEn ? '2027 sunset cliffs audit' : 'Audit falaises 2027', cmd: 'impots-audit sunset', tag: 'sunset' },
      { title: isEn ? 'Tax optimization report' : 'Audit optimisation IR', cmd: 'impots-calc optimize', tag: 'optimize' },
    ];
  });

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
    if (standalone) {
      document.documentElement.classList.remove('has-unkernel-sidepanel', 'has-unkernel-fullscreen');
      return;
    }
    const isSide = dockMode === 'sidepanel';
    const isFull = dockMode === 'fullscreen';
    document.documentElement.classList.toggle('has-unkernel-sidepanel', isSide);
    document.documentElement.classList.toggle('has-unkernel-fullscreen', isFull);
    document.documentElement.style.setProperty('--dock-panel-w', `${panelWidth}px`);
  }

  $effect(() => {
    // Keep body push-left layout synchronized with dockMode, panelWidth & session state
    void standalone;
    void session;
    void dockMode;
    void panelWidth;
    syncLayoutClass();
  });

  function setMode(next: DockMode) {
    if (standalone) return;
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

  function syncSitIRFromFamily() {
    if (!draft) return;
    const isCouple = draft.situationFamiliale === 'marie' || draft.situationFamiliale === 'pacse';
    const kids = Math.max(0, Math.round(draft.nbEnfantsCharge || 0));
    if (isCouple) {
      draft.sitIR = kids >= 3 ? 'couple3' : kids === 2 ? 'couple2' : kids === 1 ? 'couple1' : 'couple';
    } else {
      draft.sitIR = kids >= 1 ? 'isole1' : 'celib';
    }
  }

  function partsFromSitIR(s: SitIR): string {
    const map: Record<SitIR, string> = {
      celib: '1 part',
      celib1: '1,5 part',
      isole1: '2 parts',
      couple: '2 parts',
      couple1: '2,5 parts',
      couple2: '3 parts',
      couple3: '4 parts',
    };
    return map[s] || '1 part';
  }

  function stepDraftField(
    field: 'ageTitulaire' | 'nbEnfantsCharge' | 'nbEnfantsTotal' | 'nbPetitsEnfants',
    delta: number,
    min: number,
    max: number,
    cmd: string,
  ) {
    if (!draft) return;
    const next = Math.max(min, Math.min(max, Math.round((draft[field] || 0) + delta)));
    draft[field] = next;
    if (field === 'nbEnfantsCharge') {
      if (draft.nbEnfantsTotal < next) draft.nbEnfantsTotal = next;
      syncSitIRFromFamily();
    }
    onDraftEdited(cmd);
  }

  function setFamilyStatus(val: FiscalProfile2026['situationFamiliale']) {
    if (!draft) return;
    draft.situationFamiliale = val;
    syncSitIRFromFamily();
    onDraftEdited('succession');
  }

  function applyProfilePreset(kind: 'jeune' | 'famille' | 'patrimoine' | 'dirigeant') {
    if (!draft) return;
    const base = createDefaultProfile();
    if (kind === 'jeune') {
      Object.assign(draft, base, {
        label: 'Jeune actif · Locataire',
        situationFamiliale: 'celibataire',
        sitIR: 'celib',
        ageTitulaire: 28,
        nbEnfantsCharge: 0,
        nbEnfantsTotal: 0,
        nbPetitsEnfants: 0,
        salaireBrutAnnuel: 36000,
        estCadre: true,
        tmiEstime: 11,
        dividendesBruts: 0,
        perVersement: 0,
        depensesEmploiDomicile: 0,
        donColuche: 100,
        biens: [],
        assurances: [
          { id: 'liv-1', label: 'Livret A / LEP', type: 'livrets', primesVersees: 14000, valeurActuelle: 14500, nbBeneficiaires: 1 },
          { id: 'pea-1', label: 'PEA ETF Monde', type: 'pea', primesVersees: 8000, valeurActuelle: 9500, nbBeneficiaires: 1 },
        ],
      });
    } else if (kind === 'famille') {
      Object.assign(draft, base, {
        label: 'Famille · 2 enfants',
        situationFamiliale: 'marie',
        regimeMatrimonial: 'communauteReduite',
        sitIR: 'couple2',
        ageTitulaire: 39,
        nbEnfantsCharge: 2,
        nbEnfantsTotal: 2,
        nbEnfantsMoins6Ans: 1,
        nbPetitsEnfants: 0,
        salaireBrutAnnuel: 74000,
        estCadre: true,
        tmiEstime: 30,
        dividendesBruts: 0,
        perVersement: 2400,
        depensesEmploiDomicile: 3200,
        depensesGardeEnfant: 2800,
        donColuche: 250,
        biens: [
          { id: 'rp-1', label: 'Résidence principale', category: 'rp', valeurVenale: 380000, creditRestant: 195000, isRP: true },
        ],
        assurances: [
          { id: 'av-1', label: 'Assurance-Vie fonds € / UC', type: 'avAvant70', primesVersees: 30000, valeurActuelle: 35000, nbBeneficiaires: 2 },
          { id: 'liv-2', label: 'Livrets A & LDDS', type: 'livrets', primesVersees: 24000, valeurActuelle: 24800, nbBeneficiaires: 2 },
        ],
      });
    } else if (kind === 'patrimoine') {
      Object.assign(draft, base, {
        label: 'Patrimoine & Transmission',
        situationFamiliale: 'marie',
        regimeMatrimonial: 'separationBiens',
        sitIR: 'couple2',
        ageTitulaire: 54,
        nbEnfantsCharge: 1,
        nbEnfantsTotal: 2,
        nbPetitsEnfants: 2,
        salaireBrutAnnuel: 118000,
        estCadre: true,
        tmiEstime: 41,
        dividendesBruts: 18000,
        perVersement: 6000,
        depensesEmploiDomicile: 4500,
        donColuche: 500,
        biens: [
          { id: 'rp-2', label: 'Résidence principale', category: 'rp', valeurVenale: 720000, creditRestant: 90000, isRP: true },
          { id: 'loc-2', label: 'Appartement locatif', category: 'locatif', valeurVenale: 310000, creditRestant: 65000, isRP: false },
        ],
        assurances: [
          { id: 'av-2', label: 'Assurance-Vie (< 70 ans)', type: 'avAvant70', primesVersees: 140000, valeurActuelle: 185000, nbBeneficiaires: 2 },
          { id: 'pea-2', label: 'PEA Actions', type: 'pea', primesVersees: 75000, valeurActuelle: 108000, nbBeneficiaires: 2 },
        ],
      });
    } else {
      Object.assign(draft, base, {
        label: 'Dirigeant SASU',
        situationFamiliale: 'pacse',
        regimeMatrimonial: 'separationBiens',
        sitIR: 'couple1',
        ageTitulaire: 41,
        nbEnfantsCharge: 1,
        nbEnfantsTotal: 1,
        nbPetitsEnfants: 0,
        salaireBrutAnnuel: 64000,
        estCadre: true,
        tmiEstime: 30,
        dividendesBruts: 45000,
        perVersement: 5000,
        dirigeantBudget: 130000,
        entrepriseCA: 240000,
        entrepriseBeneficeIS: 95000,
        biens: [
          { id: 'rp-3', label: 'Résidence principale', category: 'rp', valeurVenale: 520000, creditRestant: 240000, isRP: true },
        ],
        assurances: [
          { id: 'av-3', label: 'Assurance-Vie', type: 'avAvant70', primesVersees: 55000, valeurActuelle: 66000, nbBeneficiaires: 1 },
          { id: 'cto-3', label: 'Compte-Titres / Trésorerie', type: 'cto', primesVersees: 40000, valeurActuelle: 48000, nbBeneficiaires: 1 },
        ],
      });
    }
    onDraftEdited('profile');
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
      const isDesktop = window.innerWidth >= 980;
      if (savedMode === 'minimized' || savedMode === 'compose' || savedMode === 'sidepanel' || savedMode === 'fullscreen') {
        dockMode = !isDesktop && savedMode === 'sidepanel' ? 'minimized' : savedMode;
      } else {
        dockMode = isDesktop ? 'sidepanel' : 'minimized';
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
    window.addEventListener('hashchange', inspectHashForShare);
    inspectHashForShare();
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
      window.removeEventListener('hashchange', inspectHashForShare);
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
{:else if !standalone && dockMode === 'minimized'}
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
        <button type="button" class="uk-icon-btn uk-desktop-only" onclick={() => setMode('sidepanel')} title={t.sideTitle} aria-label={t.sideTitle}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
        </button>
        {#if session || lockedVault}
          <button type="button" class="uk-icon-btn is-danger" onclick={handleLock} title={t.lockTitle} aria-label={t.lockTitle}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </button>
        {/if}
      </div>
    </div>
  {:else}
    <!-- Gmail-compose floating window OR full-height right sidepanel OR fullscreen/standalone 2-column cockpit -->
    <aside
      class="uk-dock {standalone ? 'uk-dock-standalone' : dockMode === 'fullscreen' ? 'uk-dock-full' : dockMode === 'sidepanel' ? 'uk-dock-side' : 'uk-dock-compose'}"
      style={!standalone && dockMode === 'sidepanel' ? `width:${panelWidth}px;` : undefined}
      role="region"
      aria-label={t.title}
    >
      {#if !standalone && dockMode === 'sidepanel'}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="uk-resize-handle" onmousedown={startResize} title="Resize sidepanel"></div>
      {/if}

      <!-- Clean, Uncrowded Window Chrome (with impots.dev brand in fullscreen mode!) -->
      <div class="uk-head {standalone ? 'is-standalone' : ''}">
        <div class="uk-head-left">
          {#if !standalone && dockMode === 'fullscreen'}
            <a href={localePath(lang, '/')} class="uk-head-brand" title="impots.dev">
              <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path d="M 60 29.4 Q 61.5 32 60 34.6 L 48.25 54.95 Q 46.75 57.55 43.75 57.55 L 20.25 57.55 Q 17.25 57.55 15.75 54.95 L 4 34.6 Q 2.5 32 4 29.4 L 15.75 9.05 Q 17.25 6.45 20.25 6.45 L 43.75 6.45 Q 46.75 6.45 48.25 9.05 Z" fill="#000091" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
                <polygon points="12.44,46 18.84,46 29.4,22 23,22" fill="#3b82f6"/>
                <polygon points="22.64,46 29.04,46 41.36,18 34.96,18" fill="#ffffff"/>
                <polygon points="34.6,42 41,42 51.56,18 45.16,18" fill="#e1000f"/>
              </svg>
              <span>impots<b>.dev</b></span>
            </a>
            <span class="uk-head-sep" aria-hidden="true"></span>
          {/if}
          <span class="uk-led {vmState === 'wasm' ? 'is-wasm' : runningCmd ? 'is-busy' : 'is-cli'}" aria-hidden="true"></span>
          <div class="uk-head-titles">
            <span class="uk-head-name">{draft.label || t.title}</span>
            <span class="uk-head-sub">
              {session ? t.vaultLabel : lockedVault ? t.lockedLabel : t.guestLabel}
              {#if vmState === 'wasm'} · Linux 7.x{/if}
            </span>
          </div>
        </div>
        <div class="uk-win-actions">
          {#if !standalone && dockMode === 'fullscreen'}
            <a href={localePath(lang, '/cockpit')} class="uk-pill-btn uk-pill-link" title={t.openCockpit}>
              /cockpit ↗
            </a>
          {/if}
          <button type="button" class="uk-pill-btn" onclick={() => openShareModal('card')} title={lang === 'en' ? 'Share PNG card or encrypted link' : 'Partager carte PNG ou lien chiffré'}>
            {lang === 'en' ? 'Share' : lang === 'de' ? 'Teilen' : lang === 'es' ? 'Compartir' : 'Partager'}
          </button>
          <button type="button" class="uk-pill-btn" onclick={handleDownloadPdf} title={t.pdfTitle} aria-label={t.pdfTitle}>
            {t.pdfBtn}
          </button>
          <button type="button" class="uk-icon-btn" onclick={handlePrintDossier} title={t.printTitle} aria-label={t.printTitle}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          </button>
          {#if !standalone}
            <span class="uk-head-sep" aria-hidden="true"></span>
            <button type="button" class="uk-icon-btn" onclick={() => setMode('minimized')} title={t.minTitle} aria-label={t.minTitle}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
            <button
              type="button"
              class="uk-icon-btn uk-desktop-only {dockMode === 'sidepanel' ? 'is-active' : ''}"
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
          {/if}
          {#if session || lockedVault}
            <button type="button" class="uk-icon-btn is-danger" onclick={handleLock} title={t.lockTitle} aria-label={t.lockTitle}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </button>
          {/if}
        </div>
      </div>

      <!-- Clean Segmented Workspace Tabs -->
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
            {#if vmState === 'wasm'}<span class="uk-wasm-dot" aria-hidden="true"></span>{/if}
          </button>
        </div>
        <button
          type="button"
          class="uk-quick-edit-btn"
          onclick={() => { activeTab = activeTab === 'profile' ? 'calc' : 'profile'; }}
        >
          {activeTab === 'profile' ? `← ${t.backToOverview}` : `${t.editShort} ✎`}
        </button>
      </div>

      <!-- Incoming Passphrase-Protected Encrypted Share Prompt -->
      {#if incomingSharePassRaw}
        <div class="uk-share-banner is-locked" role="region">
          <div class="uk-sb-copy">
            <strong>{lang === 'en' ? 'Encrypted dossier received (AES-256-GCM)' : 'Dossier partagé chiffré reçu (AES-256-GCM)'}</strong>
            <span>{lang === 'en' ? 'Enter the secret code shared by the sender to decrypt locally:' : 'Saisissez le code secret transmis par l’expéditeur pour déchiffrer localement :'}</span>
          </div>
          <div class="uk-sb-form">
            <input
              type="password"
              bind:value={incomingSharePass}
              placeholder={lang === 'en' ? 'Secret code…' : 'Code secret…'}
              onkeydown={(e) => { if (e.key === 'Enter') unlockIncomingShare(); }}
            />
            <button type="button" class="uk-sb-btn is-primary" onclick={unlockIncomingShare} disabled={incomingShareBusy}>
              {incomingShareBusy ? '…' : lang === 'en' ? 'Decrypt' : 'Déchiffrer'}
            </button>
            <button type="button" class="uk-sb-btn" onclick={dismissSharedDossier}>✕</button>
          </div>
          {#if incomingShareErr}<span class="uk-sb-err">{incomingShareErr}</span>{/if}
        </div>
      {:else if sharedBanner}
        <div class="uk-share-banner" role="status">
          <div class="uk-sb-copy">
            <strong>{lang === 'en' ? 'Shared dossier (read-only preview · decrypted locally)' : 'Dossier partagé chiffré (aperçu · déchiffré en local)'}</strong>
            <span>
              {sharedBanner.note ? `« ${sharedBanner.note} » · ` : ''}{sharedBanner.includeWealth ? (lang === 'en' ? 'With wealth' : 'Avec patrimoine') : (lang === 'en' ? 'Income only' : 'Revenus seuls')}
            </span>
          </div>
          <div class="uk-sb-actions">
            <button type="button" class="uk-sb-btn is-primary" onclick={adoptSharedDossier}>
              {lang === 'en' ? 'Import into my profile' : 'Importer dans mon profil'}
            </button>
            <button type="button" class="uk-sb-btn" onclick={dismissSharedDossier}>
              {lang === 'en' ? 'Exit preview' : 'Quitter l’aperçu'}
            </button>
          </div>
        </div>
      {/if}

      <!-- Profile Situation Summary + Interactive Mastery & Savings Strip -->
      <div class="uk-gamify">
        <div class="uk-context-line">
          <span class="uk-context-facts">
            <strong>{fmtEur(draft.salaireBrutAnnuel, lang, 0)}</strong> brut · {sitLabel}
            {#if draft.biens.length > 0} · {draft.biens.length} {draft.biens.length > 1 ? 'biens' : 'bien'}{/if}
          </span>
          <button
            type="button"
            class="uk-euros-chip"
            onclick={() => { activeTab = 'calc'; runProfileAction('optimize'); }}
            title="Voir le détail des économies et aides détectées"
          >
            +{fmtEur(totalEurosUnlocked, lang, 0)} {t.potentialLabel} →
          </button>
        </div>

        <div class="uk-gamify-row">
          <button type="button" class="uk-rank-btn" onclick={() => { missionsOpen = !missionsOpen; }} aria-expanded={missionsOpen}>
            <span class="uk-rank-pill">Niv.{masteryRank.lvl} · {masteryRank.name}</span>
            <span class="uk-xp-num">{totalXp}/100 XP</span>
            <span class="uk-mission-cnt">{completedMissions.length}/{missionDefs.length} {t.missionsLabel} {missionsOpen ? '▴' : '▾'}</span>
          </button>
          <div class="uk-xp-track" role="progressbar" aria-valuenow={totalXp} aria-valuemin={0} aria-valuemax={100}>
            <div class="uk-xp-fill" style={`width:${Math.max(6, totalXp)}%;`}></div>
          </div>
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

      <!-- Main Workspace Shell (1-col vertical in compose/sidepanel; 2-col split in fullscreen or standalone /cockpit) -->
      <div class="uk-shell {standalone || dockMode === 'fullscreen' ? 'is-split' : ''}">
      <div class="uk-body {activeTab === 'machine' && !standalone && dockMode !== 'fullscreen' ? 'is-machine-full' : ''}">
        {#if activeTab === 'calc'}
          <!-- Tier 1: 4 Live KPI Switcher Cards -->
          <div class="uk-hero-grid">
            {#each primaryCards as card}
              <button
                type="button"
                class="uk-hero-card {activeResult?.kind === card.key ? 'is-selected' : ''}"
                onclick={() => runProfileAction(card.key)}
                disabled={runningCmd}
              >
                <div class="uk-hero-top">
                  <span class="uk-hero-title">{card.title}</span>
                  <span class="uk-hero-dot" aria-hidden="true"></span>
                </div>
                <strong class="uk-hero-val {card.tone === 'good' ? 'is-good' : card.tone === 'alert' ? 'is-alert' : ''}">{card.val}</strong>
                <span class="uk-hero-sub">{card.sub}</span>
              </button>
            {/each}
          </div>

          <!-- Priority Insight Callout -->
          {#if topInsight}
            <button
              type="button"
              class="bl-insight {topInsight.tone === 'alert' ? 'is-alert' : ''}"
              onclick={() => runProfileAction(topInsight.actionKey)}
            >
              <div class="bl-insight-copy">
                <span class="bl-insight-tag">{topInsight.tag}</span>
                <span class="bl-insight-text">{topInsight.text}</span>
              </div>
              <span class="bl-insight-cta">{topInsight.cta}</span>
            </button>
          {/if}

          <!-- Tier 2: Active Result Card IMMEDIATELY visible right below KPI cards (in non-fullscreen/non-standalone) -->
          {#if !standalone && dockMode !== 'fullscreen' && activeResult}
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

          <!-- Tier 3: Live 6-Module Detailed Simulator Grid -->
          <div class="uk-detail-section">
            <div class="bl-detail-head">
              <span class="uk-detail-label">{t.detailedTitle}</span>
              <span class="bl-detail-note">6 modules Lean 4</span>
            </div>
            <div class="bl-detail-grid">
              {#each detailTiles as tile}
                <button
                  type="button"
                  class="bl-detail-tile {activeResult?.kind === tile.key ? 'is-selected' : ''}"
                  onclick={() => runProfileAction(tile.key)}
                  disabled={runningCmd}
                >
                  <div class="bl-tile-top">
                    <span class="bl-tile-title">{tile.title}</span>
                    <span class="bl-tile-ref">{tile.ref}</span>
                  </div>
                  <strong class="bl-tile-val {tile.tone === 'good' ? 'is-good' : tile.tone === 'alert' ? 'is-alert' : ''}">{tile.val}</strong>
                </button>
              {/each}
            </div>
          </div>

          <!-- Anonymous Official France Benchmarks (INSEE / DGFiP — 100% Local) -->
          <div class="bl-bench-card">
            <div class="bl-bench-head">
              <div>
                <span class="bl-bench-title">{lang === 'en' ? 'Where you stand in France (INSEE / DGFiP)' : 'Où vous situez-vous en France (INSEE / DGFiP)'}</span>
                <span class="bl-bench-sub">{lang === 'en' ? '100% local comparison · 0 data sent' : 'Comparaison 100 % locale · 0 donnée envoyée'}</span>
              </div>
              <button type="button" class="bl-bench-share" onclick={() => openShareModal('card')}>
                {lang === 'en' ? 'Share card →' : 'Partager ma carte →'}
              </button>
            </div>

            <div class="bl-bench-rows">
              <div class="bl-bench-row">
                <div class="bl-bench-row-top">
                  <span>{lang === 'en' ? 'Net monthly salary' : 'Salaire net mensuel'}</span>
                  <strong>{lang === 'en' ? benchmarks.salaryNetMonthly.labelEn : benchmarks.salaryNetMonthly.labelFr}</strong>
                </div>
                <div class="bl-bench-track">
                  <div class="bl-bench-fill" style={`width:${benchmarks.salaryNetMonthly.percentile}%;`}></div>
                  <span class="bl-bench-med" style="left:50%;" title="Médiane France (~2 240 €/m)"></span>
                </div>
              </div>

              <div class="bl-bench-row">
                <div class="bl-bench-row-top">
                  <span>{lang === 'en' ? 'Effective income tax (IR)' : 'Taux effectif d’impôt (IR)'}</span>
                  <strong>{lang === 'en' ? benchmarks.effectiveIrRate.labelEn : benchmarks.effectiveIrRate.labelFr}</strong>
                </div>
                <div class="bl-bench-track">
                  <div class="bl-bench-fill is-ir" style={`width:${benchmarks.effectiveIrRate.percentile}%;`}></div>
                </div>
              </div>

              {#if benchmarks.netWealth}
                <div class="bl-bench-row">
                  <div class="bl-bench-row-top">
                    <span>{lang === 'en' ? 'Household net wealth' : 'Patrimoine net du foyer'}</span>
                    <strong>{lang === 'en' ? benchmarks.netWealth.labelEn : benchmarks.netWealth.labelFr}</strong>
                  </div>
                  <div class="bl-bench-track">
                    <div class="bl-bench-fill is-wealth" style={`width:${benchmarks.netWealth.percentile}%;`}></div>
                    <span class="bl-bench-med" style="left:50%;" title="Médiane France (~132 000 €)"></span>
                  </div>
                </div>
              {/if}
            </div>

            <div class="bl-bench-foot">{lang === 'en' ? benchmarks.sourceEn : benchmarks.sourceFr}</div>
          </div>

          <!-- Quick Dossier & Navigation Strip -->
          <div class="bl-actions-bar">
            <button type="button" class="bl-act-btn is-accent" onclick={() => openShareModal('card')}>
              {lang === 'en' ? 'PNG Card & Share' : 'Carte PNG & Partager'}
            </button>
            <button type="button" class="bl-act-btn" onclick={() => openShareModal('encrypted')}>
              {lang === 'en' ? 'Encrypted link' : 'Lien chiffré'}
            </button>
            <button type="button" class="bl-act-btn" onclick={handleDownloadPdf}>PDF A4</button>
            <button type="button" class="bl-act-btn" onclick={handlePrintDossier}>Imprimer</button>
            {#if session || lockedVault}
              <button type="button" class="bl-act-btn" onclick={exportEncryptedVault}>{t.exportBtn}</button>
            {/if}
            {#if !standalone}
              <a href={localePath(lang, '/cockpit')} class="bl-act-btn">{t.openCockpit}</a>
            {:else}
              <a href={localePath(lang, '/profile')} class="bl-act-btn">{session ? t.fullProfile : 'Sceller Coffre PQ →'}</a>
            {/if}
          </div>

          {#if standalone || dockMode === 'fullscreen'}
            <figure class="uk-editorial-vignette" aria-hidden="true">
              <img src="/art/plate-cockpit.webp" alt="" width="840" height="627" loading="lazy" decoding="async" />
              <figcaption>
                {lang === 'en'
                  ? 'Exact Lean 4 arithmetic · 0 bytes sent to any server'
                  : lang === 'de'
                    ? 'Exakte Lean-4-Arithmetik · 0 Bytes an Server'
                    : lang === 'es'
                      ? 'Aritmética exacta Lean 4 · 0 bytes al servidor'
                      : 'Arithmétique entière Lean 4 · 0 octet serveur'}
              </figcaption>
            </figure>
          {/if}
        {:else if activeTab === 'profile'}
          <!-- Quick-Start Presets Strip -->
          <div class="pf-presets">
            <span class="pf-presets-lbl">Profil type :</span>
            <button type="button" class="pf-preset-chip" onclick={() => applyProfilePreset('jeune')}>Jeune actif</button>
            <button type="button" class="pf-preset-chip" onclick={() => applyProfilePreset('famille')}>Famille</button>
            <button type="button" class="pf-preset-chip" onclick={() => applyProfilePreset('patrimoine')}>Patrimoine</button>
            <button type="button" class="pf-preset-chip" onclick={() => applyProfilePreset('dirigeant')}>Dirigeant</button>
          </div>

          <!-- Ordered Section Tabs with Live Item Counters -->
          <div class="uk-subtabs" role="tablist">
            {#each t.subTabs as lbl, i}
              {@const count = i === 2 ? draft.biens.length : i === 3 ? draft.assurances.length : null}
              <button type="button" role="tab" aria-selected={profileSubTab === i} class="uk-subtab {profileSubTab === i ? 'is-active' : ''}" onclick={() => { profileSubTab = i; }}>
                <span class="uk-subtab-num">{i + 1}.</span>
                <span>{lbl}</span>
                {#if count !== null}<span class="uk-subtab-cnt">{count}</span>{/if}
              </button>
            {/each}
          </div>

          <div class="uk-form-grid">
            {#if profileSubTab === 0}
              <!-- 1. Famille, Situation & Héritiers -->
              <div class="pf-section-intro uk-span-2">
                <strong>Situation familiale &amp; quotient</strong>
                <span class="pf-parts-badge">{partsFromSitIR(draft.sitIR)} IR</span>
              </div>

              <div class="uk-field uk-span-2">
                <span>Situation familiale</span>
                <div class="pf-seg pf-seg-3">
                  {#each [
                    ['celibataire', 'Célibataire'],
                    ['marie', 'Marié(e)'],
                    ['pacse', 'Pacsé(e)'],
                    ['concubinage', 'Concubinage'],
                    ['divorce', 'Divorcé(e)'],
                    ['veuf', 'Veuf / Veuve'],
                  ] as [val, lbl]}
                    <button
                      type="button"
                      class="pf-seg-btn {draft.situationFamiliale === val ? 'is-active' : ''}"
                      onclick={() => setFamilyStatus(val as FiscalProfile2026['situationFamiliale'])}
                    >
                      {lbl}
                    </button>
                  {/each}
                </div>
                {#if draft.situationFamiliale === 'concubinage'}
                  <span class="pf-hint is-alert">Attention : sans mariage ni PACS, les droits de succession entre partenaires sont de 60 %.</span>
                {/if}
              </div>

              {#if draft.situationFamiliale === 'marie' || draft.situationFamiliale === 'pacse'}
                <div class="uk-field uk-span-2">
                  <span>Régime matrimonial / convention</span>
                  <div class="pf-seg pf-seg-2">
                    {#each [
                      ['communauteReduite', 'Communauté réduite'],
                      ['separationBiens', 'Séparation de biens'],
                      ['communauteUniverselle', 'Communauté univ.'],
                      ['participationAcquets', 'Participation acquêts'],
                    ] as [val, lbl]}
                      <button
                        type="button"
                        class="pf-seg-btn {draft.regimeMatrimonial === val ? 'is-active' : ''}"
                        onclick={() => { draft.regimeMatrimonial = val as FiscalProfile2026['regimeMatrimonial']; onDraftEdited('succession'); }}
                      >
                        {lbl}
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}

              <div class="uk-field">
                <span>Votre âge <small>(Art. 669)</small></span>
                <div class="pf-stepper">
                  <button type="button" onclick={() => stepDraftField('ageTitulaire', -1, 18, 100, 'succession')} aria-label="Diminuer âge">−</button>
                  <input type="number" min="18" max="100" bind:value={draft.ageTitulaire} oninput={() => onDraftEdited('succession')} />
                  <span class="pf-step-unit">ans</span>
                  <button type="button" onclick={() => stepDraftField('ageTitulaire', 1, 18, 100, 'succession')} aria-label="Augmenter âge">+</button>
                </div>
              </div>

              <div class="uk-field">
                <span>Enfants à charge <small>(IR &amp; CAF)</small></span>
                <div class="pf-stepper">
                  <button type="button" onclick={() => stepDraftField('nbEnfantsCharge', -1, 0, 10, 'ir')} aria-label="Retirer enfant">−</button>
                  <input type="number" min="0" max="10" bind:value={draft.nbEnfantsCharge} oninput={() => { syncSitIRFromFamily(); onDraftEdited('ir'); }} />
                  <button type="button" onclick={() => stepDraftField('nbEnfantsCharge', 1, 0, 10, 'ir')} aria-label="Ajouter enfant">+</button>
                </div>
              </div>

              <div class="uk-field">
                <span>Total enfants héritiers</span>
                <div class="pf-stepper">
                  <button type="button" onclick={() => stepDraftField('nbEnfantsTotal', -1, 0, 12, 'succession')} aria-label="Retirer héritier">−</button>
                  <input type="number" min="0" max="12" bind:value={draft.nbEnfantsTotal} oninput={() => onDraftEdited('succession')} />
                  <button type="button" onclick={() => stepDraftField('nbEnfantsTotal', 1, 0, 12, 'succession')} aria-label="Ajouter héritier">+</button>
                </div>
              </div>

              <div class="uk-field">
                <span>Petits-enfants <small>(Art. 790 B)</small></span>
                <div class="pf-stepper">
                  <button type="button" onclick={() => stepDraftField('nbPetitsEnfants', -1, 0, 20, 'optimize')} aria-label="Retirer petit-enfant">−</button>
                  <input type="number" min="0" max="20" bind:value={draft.nbPetitsEnfants} oninput={() => onDraftEdited('optimize')} />
                  <button type="button" onclick={() => stepDraftField('nbPetitsEnfants', 1, 0, 20, 'optimize')} aria-label="Ajouter petit-enfant">+</button>
                </div>
              </div>

              <div class="uk-field uk-span-2">
                <span>Bénéficiaire principal succession</span>
                <div class="pf-seg pf-seg-2">
                  {#each [
                    ['ligneDirecte', 'Enfants (abatt. 100 k€)'],
                    ['conjoint', 'Conjoint / Partenaire'],
                    ['frereSoeur', 'Frère / Sœur (35–45 %)'],
                    ['nonParent', 'Tiers / Autre (60 %)'],
                  ] as [val, lbl]}
                    <button
                      type="button"
                      class="pf-seg-btn {draft.lienHeritiers === val ? 'is-active' : ''}"
                      onclick={() => { draft.lienHeritiers = val as FiscalProfile2026['lienHeritiers']; onDraftEdited('succession'); }}
                    >
                      {lbl}
                    </button>
                  {/each}
                </div>
              </div>

              <label class="uk-field">
                <span>Donations &lt;15 ans / héritier</span>
                <div class="pf-money">
                  <input type="number" min="0" step="5000" bind:value={draft.donationAnterieure15Ans} oninput={() => onDraftEdited('succession')} />
                  <span class="pf-unit">€</span>
                </div>
              </label>

              <label class="uk-field">
                <span>Nom de ce profil</span>
                <input type="text" bind:value={draft.label} oninput={() => onDraftEdited('profile')} placeholder="Mon profil fiscal 2026" />
              </label>

            {:else if profileSubTab === 1}
              <!-- 2. Revenus, PER, Crédits & Statut -->
              <div class="pf-section-intro uk-span-2">
                <strong>Salaire, capitaux &amp; déductions</strong>
                {#if synth}
                  <span class="pf-parts-badge">{fmtEur(synth.sal.netMensuelApresIR, lang, 0)} net/m</span>
                {/if}
              </div>

              <div class="uk-field uk-span-2">
                <div class="pf-field-top">
                  <span>Salaire brut annuel</span>
                  <span class="pf-live-sub">≈ {fmtEur(Math.round((draft.salaireBrutAnnuel || 0) / 12), lang, 0)} brut/mois</span>
                </div>
                <div class="pf-money">
                  <input type="number" min="0" step="500" bind:value={draft.salaireBrutAnnuel} oninput={() => onDraftEdited('salaire')} />
                  <span class="pf-unit">€/an</span>
                </div>
                <input
                  type="range"
                  class="pf-range"
                  min="0"
                  max="200000"
                  step="1000"
                  bind:value={draft.salaireBrutAnnuel}
                  oninput={() => onDraftEdited('salaire')}
                />
                <div class="pf-quick-vals">
                  {#each [30000, 45000, 65000, 90000, 140000] as amt}
                    <button
                      type="button"
                      class="pf-qval {draft.salaireBrutAnnuel === amt ? 'is-active' : ''}"
                      onclick={() => { draft.salaireBrutAnnuel = amt; onDraftEdited('salaire'); }}
                    >
                      {amt / 1000} k€
                    </button>
                  {/each}
                </div>
              </div>

              <div class="uk-field uk-span-2">
                <span>Tranche marginale d’imposition (TMI)</span>
                <div class="pf-seg pf-seg-5">
                  {#each [0, 11, 30, 41, 45] as rate}
                    <button
                      type="button"
                      class="pf-seg-btn {draft.tmiEstime === rate ? 'is-active' : ''}"
                      onclick={() => { draft.tmiEstime = rate; onDraftEdited('optimize'); }}
                    >
                      {rate} %
                    </button>
                  {/each}
                </div>
              </div>

              <label class="uk-field">
                <span>Dividendes bruts</span>
                <div class="pf-money">
                  <input type="number" min="0" step="500" bind:value={draft.dividendesBruts} oninput={() => onDraftEdited('pfu')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>

              <label class="uk-field">
                <span>Versement PER 2026</span>
                <div class="pf-money">
                  <input type="number" min="0" step="500" bind:value={draft.perVersement} oninput={() => onDraftEdited('per')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>

              <label class="uk-field">
                <span>Emploi à domicile <small>(50 %)</small></span>
                <div class="pf-money">
                  <input type="number" min="0" step="250" bind:value={draft.depensesEmploiDomicile} oninput={() => onDraftEdited('niches')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>

              <label class="uk-field">
                <span>Dons Coluche <small>(75 %)</small></span>
                <div class="pf-money">
                  <input type="number" min="0" step="50" bind:value={draft.donColuche} oninput={() => onDraftEdited('niches')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>

              <div class="uk-field uk-span-2">
                <span>Zone fiscale</span>
                <div class="pf-seg pf-seg-3">
                  {#each [['metro', 'Métropole'], ['dom30', 'DOM −30 %'], ['dom40', 'Guyane/May. −40 %']] as [val, lbl]}
                    <button
                      type="button"
                      class="pf-seg-btn {draft.domIR === val ? 'is-active' : ''}"
                      onclick={() => { draft.domIR = val as DomIR; onDraftEdited('ir'); }}
                    >
                      {lbl}
                    </button>
                  {/each}
                </div>
              </div>

              <div class="pf-switches uk-span-2">
                <label class="pf-switch">
                  <input type="checkbox" bind:checked={draft.estCadre} onchange={() => onDraftEdited('salaire')} />
                  <span class="pf-switch-track" aria-hidden="true"></span>
                  <span>Statut Cadre</span>
                </label>
                <label class="pf-switch">
                  <input type="checkbox" bind:checked={draft.effectif50Plus} onchange={() => onDraftEdited('salaire')} />
                  <span class="pf-switch-track" aria-hidden="true"></span>
                  <span>Entreprise ≥ 50 sal.</span>
                </label>
                <label class="pf-switch">
                  <input type="checkbox" bind:checked={draft.fraisPro10} onchange={() => onDraftEdited('ir')} />
                  <span class="pf-switch-track" aria-hidden="true"></span>
                  <span>Frais pro 10 %</span>
                </label>
              </div>

            {:else if profileSubTab === 2}
              <!-- 3. Biens immobiliers & actifs (itemized cards with live net equity) -->
              <div class="uk-list-head uk-span-2">
                <span>
                  Net immo : <strong>{fmtEur(estate?.immoNet ?? 0, lang, 0)}</strong> · IFI : <strong>{fmtEur(estate?.assietteIFI ?? 0, lang, 0)}</strong>
                </span>
                <button type="button" class="uk-add-btn" onclick={addBien}>+ Ajouter un bien</button>
              </div>
              <div class="uk-item-list uk-span-2">
                {#if draft.biens.length === 0}
                  <div class="pf-empty-box">
                    <span>Aucun bien immobilier enregistré (locataire ou non propriétaire).</span>
                    <button type="button" class="uk-add-btn" onclick={addBien}>+ Ajouter une résidence ou un bien</button>
                  </div>
                {:else}
                  {#each draft.biens as bien (bien.id)}
                    {@const netVal = Math.max(0, (bien.valeurVenale || 0) - (bien.creditRestant || 0))}
                    <div class="uk-item-row">
                      <div class="uk-item-top">
                        <input type="text" class="uk-item-name" bind:value={bien.label} oninput={() => onDraftEdited('succession')} placeholder="Nom du bien" />
                        <span class="pf-net-pill">Net {fmtEur(netVal, lang, 0)}</span>
                        <button type="button" class="uk-del-btn" onclick={() => removeBien(bien.id)} aria-label="Supprimer">✕</button>
                      </div>
                      <div class="pf-asset-cat-row">
                        <select
                          bind:value={bien.category}
                          onchange={() => { bien.isRP = bien.category === 'rp'; onDraftEdited('succession'); }}
                        >
                          <option value="rp">Résidence principale (abattement −30 % IFI)</option>
                          <option value="locatif">Investissement locatif</option>
                          <option value="secondaire">Résidence secondaire</option>
                          <option value="scpi">SCPI / Pierre-papier</option>
                          <option value="entreprise">Parts d’entreprise</option>
                          <option value="autre">Autre actif</option>
                        </select>
                      </div>
                      <div class="uk-item-nums">
                        <label>
                          <span>Valeur vénale</span>
                          <div class="pf-money">
                            <input type="number" min="0" step="10000" bind:value={bien.valeurVenale} oninput={() => onDraftEdited('succession')} />
                            <span class="pf-unit">€</span>
                          </div>
                        </label>
                        <label>
                          <span>Crédit restant</span>
                          <div class="pf-money">
                            <input type="number" min="0" step="5000" bind:value={bien.creditRestant} oninput={() => onDraftEdited('succession')} />
                            <span class="pf-unit">€</span>
                          </div>
                        </label>
                      </div>
                    </div>
                  {/each}
                {/if}
              </div>

            {:else if profileSubTab === 3}
              <!-- 4. Assurances-Vie & Épargne Financière -->
              <div class="uk-list-head uk-span-2">
                <span>
                  Assurance-Vie : <strong>{fmtEur(estate?.avTotale ?? 0, lang, 0)}</strong> · Épargne : <strong>{fmtEur(estate?.epargneTotaleHorsAV ?? 0, lang, 0)}</strong>
                </span>
                <button type="button" class="uk-add-btn" onclick={addAssurance}>+ Ajouter un contrat</button>
              </div>
              <div class="uk-item-list uk-span-2">
                {#if draft.assurances.length === 0}
                  <div class="pf-empty-box">
                    <span>Aucun contrat d’assurance-vie, PEA ou livret enregistré.</span>
                    <button type="button" class="uk-add-btn" onclick={addAssurance}>+ Ajouter un contrat</button>
                  </div>
                {:else}
                  {#each draft.assurances as contr (contr.id)}
                    {@const pv = Math.round((contr.valeurActuelle || 0) - (contr.primesVersees || 0))}
                    <div class="uk-item-row">
                      <div class="uk-item-top">
                        <input type="text" class="uk-item-name" bind:value={contr.label} oninput={() => onDraftEdited('succession')} placeholder="Nom du contrat" />
                        <span class="pf-net-pill">{pv >= 0 ? `+${fmtEur(pv, lang, 0)}` : fmtEur(pv, lang, 0)} PV</span>
                        <button type="button" class="uk-del-btn" onclick={() => removeAssurance(contr.id)} aria-label="Supprimer">✕</button>
                      </div>
                      <div class="pf-asset-cat-row">
                        <select bind:value={contr.type} onchange={() => onDraftEdited('succession')}>
                          <option value="avAvant70">Assurance-Vie avant 70 ans (Art. 990 I · 152,5 k€)</option>
                          <option value="avApres70">Assurance-Vie après 70 ans (Art. 757 B)</option>
                          <option value="livrets">Livret A / LDDS / LEP (exonéré)</option>
                          <option value="pea">PEA (0 % IR après 5 ans)</option>
                          <option value="cto">Compte-Titres Ordinaire (CTO)</option>
                          <option value="per">PER (épargne retraite)</option>
                        </select>
                      </div>
                      <div class="uk-item-nums uk-item-nums-3">
                        <label>
                          <span>Primes versées</span>
                          <div class="pf-money">
                            <input type="number" min="0" step="2000" bind:value={contr.primesVersees} oninput={() => onDraftEdited('succession')} />
                            <span class="pf-unit">€</span>
                          </div>
                        </label>
                        <label>
                          <span>Valeur actuelle</span>
                          <div class="pf-money">
                            <input type="number" min="0" step="2000" bind:value={contr.valeurActuelle} oninput={() => onDraftEdited('succession')} />
                            <span class="pf-unit">€</span>
                          </div>
                        </label>
                        <label>
                          <span>Bénéf.</span>
                          <div class="pf-stepper pf-stepper-sm">
                            <button type="button" onclick={() => { contr.nbBeneficiaires = Math.max(1, (contr.nbBeneficiaires || 1) - 1); onDraftEdited('succession'); }} aria-label="Moins">−</button>
                            <input type="number" min="1" max="10" bind:value={contr.nbBeneficiaires} oninput={() => onDraftEdited('succession')} />
                            <button type="button" onclick={() => { contr.nbBeneficiaires = Math.min(10, (contr.nbBeneficiaires || 1) + 1); onDraftEdited('succession'); }} aria-label="Plus">+</button>
                          </div>
                        </label>
                      </div>
                    </div>
                  {/each}
                {/if}
              </div>

            {:else}
              <!-- 5. Pro / Société (SASU / EURL / IS / CFE) -->
              <div class="pf-section-intro uk-span-2">
                <strong>Société, dirigeant &amp; notes privées</strong>
                <span class="pf-parts-badge">SASU / EURL / IS</span>
              </div>
              <label class="uk-field">
                <span>Budget dirigeant</span>
                <div class="pf-money">
                  <input type="number" min="0" step="5000" bind:value={draft.dirigeantBudget} oninput={() => onDraftEdited('profile')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>
              <label class="uk-field">
                <span>Chiffre d’affaires</span>
                <div class="pf-money">
                  <input type="number" min="0" step="5000" bind:value={draft.entrepriseCA} oninput={() => onDraftEdited('profile')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>
              <label class="uk-field">
                <span>Bénéfice imposable IS</span>
                <div class="pf-money">
                  <input type="number" min="0" step="2500" bind:value={draft.entrepriseBeneficeIS} oninput={() => onDraftEdited('profile')} />
                  <span class="pf-unit">€/an</span>
                </div>
              </label>
              <label class="uk-field">
                <span>Taux communal CFE</span>
                <div class="pf-money">
                  <input type="number" min="0" step="0.5" bind:value={draft.cfeTauxCommunal} oninput={() => onDraftEdited('profile')} />
                  <span class="pf-unit">%</span>
                </div>
              </label>
              <label class="uk-field uk-span-2">
                <span>Notes privées <small>(chiffrées AES-256-GCM)</small></span>
                <textarea rows="2" bind:value={draft.notes} oninput={() => onDraftEdited('profile')} placeholder="Objectifs patrimoniaux, dates de versement, références…"></textarea>
              </label>
            {/if}

            <!-- Guided Step Navigation -->
            <div class="pf-step-nav uk-span-2">
              {#if profileSubTab > 0}
                <button type="button" class="pf-step-link" onclick={() => { profileSubTab -= 1; }}>← {t.subTabs[profileSubTab - 1]}</button>
              {:else}
                <span></span>
              {/if}
              {#if profileSubTab < t.subTabs.length - 1}
                <button type="button" class="pf-step-link is-next" onclick={() => { profileSubTab += 1; }}>Suivant : {t.subTabs[profileSubTab + 1]} →</button>
              {:else}
                <button type="button" class="pf-step-link is-next" onclick={() => { activeTab = 'calc'; runProfileAction('optimize'); }}>Voir mon bilan &amp; économies →</button>
              {/if}
            </div>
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
          {#if standalone || dockMode === 'fullscreen'}
            <figure class="uk-editorial-vignette uk-editorial-wide" aria-hidden="true">
              <img src="/art/plate-wealth-flow.webp" alt="" width="1260" height="535" loading="lazy" decoding="async" />
              <figcaption>
                {lang === 'en'
                  ? 'Real Estate · Life Insurance & Savings · Tax & Inheritance Optimization'
                  : lang === 'de'
                    ? 'Immobilien · Lebensversicherung & Sparen · Steuer- & Erbschaftsoptimierung'
                    : lang === 'es'
                      ? 'Inmuebles · Seguro de Vida y Ahorro · Optimización Fiscal y Sucesiones'
                      : 'Immobilier · Assurances-Vie & Épargne · Optimisation & Transmission'}
              </figcaption>
            </figure>
          {/if}
        {:else}
          <!-- Machine tab: Authoritative Air-Gapped Linux 7.x & Telemetry Panel -->
          <div class="mc-card">
            <div class="mc-head">
              <div>
                <strong class="mc-title">Noyau unkernel.dev (Linux 7.x)</strong>
                <span class="mc-sub">
                  {vmState === 'wasm'
                    ? `VM WebAssembly active (${bootMs ?? 0} ms) · 0 réseau`
                    : vmState === 'booting'
                      ? (bootPhase || t.booting)
                      : 'Moteur CLI déterministe local (prêt au boot Linux 7.x)'}
                </span>
              </div>
              {#if vmState === 'wasm'}
                <button type="button" class="uk-btn-ghost is-wasm-live" onclick={haltWasmKernel}>● {t.haltWasm}</button>
              {:else}
                <button type="button" class="uk-btn-primary" onclick={bootWasmKernel} disabled={vmState === 'booting'}>
                  {vmState === 'booting' ? t.booting : `▶ ${t.bootWasm}`}
                </button>
              {/if}
            </div>

            <div class="mc-telemetry">
              <div class="mc-stat">
                <span class="mc-stat-k">Isolation COOP/COEP</span>
                <strong class="mc-stat-v {hasCoi ? 'is-good' : ''}">{hasCoi ? 'Air-gap actif' : 'Standard'}</strong>
              </div>
              <div class="mc-stat">
                <span class="mc-stat-k">Runtime Wasm</span>
                <strong class="mc-stat-v">{vmState === 'wasm' ? 'Linux 7.x' : hasJspi ? 'JSPI prêt' : 'CLI natif'}</strong>
              </div>
              <div class="mc-stat">
                <span class="mc-stat-k">Montage 9p RAM</span>
                <strong class="mc-stat-v">{profileByteSize} octets</strong>
              </div>
            </div>

            <div class="mc-toggle-row">
              <label class="pf-switch">
                <input type="checkbox" bind:checked={autoRun} />
                <span class="pf-switch-track" aria-hidden="true"></span>
                <span>Recalcul automatique lors des modifications</span>
              </label>
              <a href={localePath(lang, '/sandbox')} class="mc-link">Sandbox complète →</a>
            </div>
          </div>

          <div class="mc-recipes-section">
            <div class="bl-detail-head">
              <span class="uk-detail-label">Commandes vérifiables (1 clic)</span>
              <span class="bl-detail-note">/impots/profile.json</span>
            </div>
            <div class="mc-recipes-grid">
              {#each machineRecipes as rec}
                <button type="button" class="mc-recipe-btn" onclick={() => executeCommand(rec.cmd, rec.tag)} disabled={runningCmd}>
                  <strong>{rec.title}</strong>
                  <code>$ {rec.cmd}</code>
                </button>
              {/each}
            </div>
          </div>
        {/if}

        {#if !standalone && dockMode !== 'fullscreen' && activeResult && activeTab === 'profile'}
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

      <!-- Right / Bottom Machine Stage (in fullscreen or standalone /cockpit: Result Card + Live Console side-by-side with controls!) -->
      <div class="uk-stage-col {activeTab === 'machine' ? 'is-full' : ''}">
        {#if (standalone || dockMode === 'fullscreen') && activeResult && activeTab !== 'machine'}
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
              <button type="button" onclick={copyMachineLogs}>{logsCopied ? 'Copié ✓' : 'Copier'}</button>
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

<ShareCardModal
  open={shareModalOpen}
  {lang}
  cardSpec={cockpitCardSpec}
  anonymizedCardSpec={cockpitAnonCardSpec}
  shareUrl={`https://impots.dev${localePath(lang, '/cockpit')}`}
  shareText={lang === 'en'
    ? `I checked my 2026 French taxes, net pay & claimable benefits locally on impots.dev (${benchmarks.salaryNetMonthly.labelEn})`
    : `J’ai calculé mon bilan fiscal, salaire net et aides 2026 en local sur impots.dev (${benchmarks.salaryNetMonthly.labelFr})`}
  filename="impots-dev-bilan-2026.png"
  profile={draft}
  initialTab={shareModalInitialTab}
  onClose={() => { shareModalOpen = false; }}
/>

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

  /* Minimized bar — matches impots.dev paper-white editorial branding + clean top tricolor rule */
  .uk-dock-min {
    bottom: 0;
    right: 20px;
    width: min(350px, calc(100vw - 24px));
    height: 46px;
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    background: var(--surface);
    color: var(--text);
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 3px 8px 0 13px;
    box-shadow: 0 8px 26px -10px rgba(15, 23, 42, 0.22);
  }
  .uk-dock-min::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, #002395 0%, #002395 33.33%, #ffffff 33.33%, #ffffff 66.66%, #ed2939 66.66%, #ed2939 100%);
    pointer-events: none;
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
    font-family: var(--serif);
  }
  .uk-min-title {
    font-size: 0.9rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-min-pill {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.06);
    border: 1px solid rgba(0, 0, 145, 0.2);
    padding: 2px 7px;
    border-radius: 4px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  :global([data-theme="dark"]) .uk-min-pill {
    background: rgba(96, 165, 250, 0.14);
    border-color: rgba(96, 165, 250, 0.3);
  }

  /* Gmail-compose floating window */
  .uk-dock-compose {
    bottom: 0;
    right: 20px;
    width: min(520px, calc(100vw - 24px));
    height: min(600px, calc(100vh - 80px));
    border-bottom: none;
    border-radius: 8px 8px 0 0;
  }

  /* Full-height Right Sidepanel — flat Swiss-French editorial hairline */
  .uk-dock-side {
    top: 0;
    right: 0;
    bottom: 0;
    max-width: 100vw;
    border-top: none;
    border-right: none;
    border-bottom: none;
    border-left: 1px solid var(--border);
    border-radius: 0;
    box-shadow: none;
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
  /* Dedicated Full-Page Standalone Cockpit (/cockpit) mounted under the branded site header */
  .uk-dock-standalone {
    position: relative;
    z-index: 1;
    width: 100%;
    height: calc(100vh - 61px);
    min-height: 620px;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  :global([data-theme="dark"]) .uk-dock-standalone {
    box-shadow: none;
  }
  .uk-head-brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text);
    font-family: var(--sans);
    font-size: 0.98rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    text-decoration: none;
    flex-shrink: 0;
  }
  .uk-head-brand:hover { text-decoration: none; opacity: 0.9; }
  .uk-head-brand b {
    font-family: var(--mono);
    color: var(--blue);
  }
  .uk-pill-link {
    display: inline-flex;
    align-items: center;
    text-decoration: none;
  }
  .uk-pill-link:hover { text-decoration: none; }
  .uk-head.is-standalone {
    border-top: none;
    padding: 10px 18px;
  }
  .uk-dock-standalone .uk-tabs-bar {
    padding: 0 18px;
  }
  .uk-dock-standalone .uk-gamify {
    padding: 10px 18px;
  }
  .uk-editorial-vignette {
    margin: auto 0 0;
    padding: 14px 10px 4px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    pointer-events: none;
    user-select: none;
  }
  .uk-editorial-vignette img {
    display: block;
    width: 100%;
    max-width: 245px;
    height: auto;
    mix-blend-mode: multiply;
    opacity: 0.88;
  }
  .uk-editorial-vignette.uk-editorial-wide img {
    max-width: 420px;
  }
  :global([data-theme="dark"]) .uk-editorial-vignette img {
    filter: invert(1) hue-rotate(180deg) brightness(0.96);
    mix-blend-mode: screen;
    opacity: 0.65;
  }
  .uk-editorial-vignette figcaption {
    font-family: var(--serif);
    font-style: italic;
    font-size: 0.78rem;
    color: var(--muted);
    text-align: center;
  }
  @media (max-width: 920px) {
    .uk-dock-standalone {
      height: auto;
      min-height: calc(100vh - 61px);
      overflow: visible;
    }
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

  /* Editorial paper-white header matching impots.dev (clean 4px tricolor top rule via ::before) */
  .uk-head {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 12px 10px 14px;
    background: var(--surface);
    color: var(--text);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .uk-head:not(.is-standalone)::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: linear-gradient(90deg, #002395 0%, #002395 33.33%, #ffffff 33.33%, #ffffff 66.66%, #ed2939 66.66%, #ed2939 100%);
    pointer-events: none;
  }
  .uk-head-left {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    flex: 1;
  }
  .uk-head-titles {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .uk-head-name {
    font-family: var(--serif);
    font-size: 1.02rem;
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 1.2;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-head-sub {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .uk-head-sep {
    width: 1px;
    height: 16px;
    background: var(--border);
    margin: 0 2px;
  }

  .uk-led {
    width: 7px;
    height: 7px;
    border-radius: 99px;
    flex-shrink: 0;
  }
  .uk-led.is-wasm { background: var(--green); }
  .uk-led.is-cli { background: var(--blue); }
  .uk-led.is-busy { background: var(--amber); animation: ukPulse 0.9s infinite; }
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
    height: 28px;
    padding: 0 9px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .uk-pill-btn:hover { background: var(--surface-2); border-color: var(--border-hi); color: var(--blue); }
  .uk-icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-soft);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
  }
  .uk-icon-btn:hover { background: var(--surface-2); border-color: var(--border); color: var(--text); }
  .uk-icon-btn.is-active { background: rgba(0, 0, 145, 0.07); color: var(--blue); border-color: rgba(0, 0, 145, 0.22); }
  :global([data-theme="dark"]) .uk-icon-btn.is-active { background: rgba(96, 165, 250, 0.16); color: var(--blue); border-color: rgba(96, 165, 250, 0.3); }
  .uk-icon-btn.is-danger:hover { background: rgba(201, 25, 30, 0.08); color: var(--red); border-color: rgba(201, 25, 30, 0.25); }

  /* Tabs bar */
  .uk-tabs-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
  }
  .uk-tabs {
    display: inline-flex;
    gap: 4px;
  }
  .uk-tab {
    position: relative;
    padding: 10px 10px;
    border: none;
    background: transparent;
    color: var(--muted);
    font-family: var(--sans);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: color 0.14s ease;
  }
  .uk-tab:hover { color: var(--text); }
  .uk-tab.is-active { color: var(--blue); }
  .uk-tab.is-active::after {
    content: '';
    position: absolute;
    left: 4px;
    right: 4px;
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
  .uk-wasm-dot {
    width: 6px;
    height: 6px;
    border-radius: 99px;
    background: var(--green);
  }
  .uk-quick-edit-btn {
    padding: 4px 10px;
    border-radius: 5px;
    border: 1px solid rgba(0, 0, 145, 0.24);
    background: rgba(0, 0, 145, 0.05);
    color: var(--blue);
    font-family: var(--sans);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.14s ease, border-color 0.14s ease;
  }
  .uk-quick-edit-btn:hover {
    background: var(--blue-deep);
    border-color: var(--blue-deep);
    color: #ffffff;
  }
  :global([data-theme="dark"]) .uk-quick-edit-btn {
    border-color: rgba(96, 165, 250, 0.35);
    background: rgba(96, 165, 250, 0.12);
    color: #93c5fd;
  }
  :global([data-theme="dark"]) .uk-quick-edit-btn:hover {
    background: var(--blue);
    border-color: var(--blue);
    color: #060913;
  }

  /* Profile Context + Gamified Mastery Strip */
  .uk-gamify {
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex-shrink: 0;
  }
  .uk-context-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .uk-context-facts {
    font-size: 0.78rem;
    color: var(--text-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .uk-context-facts strong {
    color: var(--text);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .uk-gamify-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .uk-rank-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 3px 8px 3px 4px;
    border-radius: 5px;
    cursor: pointer;
    font-family: var(--sans);
    min-width: 0;
    flex-shrink: 0;
    transition: border-color 0.14s ease;
  }
  .uk-rank-btn:hover { border-color: var(--blue); }
  .uk-rank-pill {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(0, 0, 145, 0.08);
    color: var(--blue);
    white-space: nowrap;
  }
  :global([data-theme="dark"]) .uk-rank-pill {
    background: rgba(96, 165, 250, 0.16);
  }
  .uk-xp-num {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
  }
  .uk-mission-cnt {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--text-soft);
    white-space: nowrap;
  }
  .uk-euros-chip {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.05);
    border: 1px solid rgba(0, 0, 145, 0.22);
    padding: 3px 8px;
    border-radius: 5px;
    white-space: nowrap;
    flex-shrink: 0;
    cursor: pointer;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .uk-euros-chip:hover {
    background: var(--blue-deep);
    border-color: var(--blue-deep);
    color: #ffffff;
  }
  :global([data-theme="dark"]) .uk-euros-chip {
    background: rgba(96, 165, 250, 0.12);
    border-color: rgba(96, 165, 250, 0.3);
  }
  :global([data-theme="dark"]) .uk-euros-chip:hover {
    background: var(--blue);
    border-color: var(--blue);
    color: #060913;
  }
  .uk-xp-track {
    flex: 1;
    height: 4px;
    border-radius: 99px;
    background: var(--border);
    overflow: hidden;
    min-width: 48px;
  }
  .uk-xp-fill {
    height: 100%;
    border-radius: 99px;
    background: var(--blue);
    transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .uk-xp-toast {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--border);
    border-left: 2.5px solid var(--blue);
    border-radius: 4px;
    padding: 5px 9px;
  }
  .uk-missions-box {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    padding-top: 4px;
  }
  .uk-mission-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    cursor: pointer;
    text-align: left;
    font-family: var(--sans);
    font-size: 11px;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .uk-mission-item:hover { border-color: var(--blue); }
  .uk-mission-item.is-done {
    border-color: rgba(5, 150, 105, 0.35);
    background: rgba(5, 150, 105, 0.07);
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
    font-size: 10px;
    font-weight: 600;
    color: var(--blue);
    flex-shrink: 0;
  }
  .uk-mission-item.is-done .uk-mission-xp { color: var(--green); }

  /* Main scrollable workspace — pure editorial canvas */
  .uk-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 14px;
    background: var(--bg);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .uk-body.is-machine-full {
    flex: 0 0 auto;
    padding: 12px 14px;
    gap: 9px;
    border-bottom: 1px solid var(--border);
  }

  /* Tier 1: 4 Live KPI Switcher Cards — flat architectural hairlines */
  .uk-hero-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .uk-hero-card {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 11px 12px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    font-family: var(--sans);
    min-width: 0;
    container-type: inline-size;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .uk-hero-card:hover {
    border-color: var(--border-hi);
    background: var(--surface-2);
  }
  .uk-hero-card.is-selected {
    border-color: var(--blue);
    border-top: 2.5px solid var(--blue);
    box-shadow: none;
    background: var(--surface-2);
  }
  .uk-hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .uk-hero-title {
    font-size: 0.76rem;
    font-weight: 700;
    color: var(--text-soft);
    line-height: 1.2;
  }
  .uk-hero-card.is-selected .uk-hero-title {
    color: var(--blue);
  }
  .uk-hero-dot {
    width: 6px;
    height: 6px;
    border-radius: 99px;
    background: transparent;
    flex-shrink: 0;
  }
  .uk-hero-card.is-selected .uk-hero-dot {
    background: var(--blue);
  }
  .uk-hero-val {
    font-family: var(--sans);
    font-size: clamp(1rem, 11cqi, 1.24rem);
    font-weight: 750;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.025em;
    line-height: 1.15;
    color: var(--text);
    white-space: nowrap;
  }
  .uk-hero-val.is-good { color: var(--green); }
  .uk-hero-val.is-alert { color: var(--red); }
  .uk-hero-sub {
    font-size: 11px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .uk-result-stage {
    flex-shrink: 0;
  }

  /* Priority Insight Callout inside Bilan 2026 */
  .bl-insight {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    padding: 9px 12px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    border-left: 3px solid var(--blue);
    background: var(--surface-2);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    font-family: var(--sans);
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .bl-insight:hover {
    border-color: var(--blue);
    background: var(--surface);
  }
  .bl-insight.is-alert {
    border-left-color: var(--red);
  }
  .bl-insight-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .bl-insight-tag {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--blue);
  }
  .bl-insight.is-alert .bl-insight-tag {
    color: var(--red);
  }
  .bl-insight-text {
    font-size: 0.8rem;
    font-weight: 600;
    line-height: 1.32;
    color: var(--text);
  }
  .bl-insight-cta {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    color: var(--blue);
    white-space: nowrap;
    flex-shrink: 0;
  }

  /* Tier 3: Live 6-Module Detailed Simulator Grid */
  .uk-detail-section {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding-top: 2px;
  }
  .bl-detail-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .uk-detail-label {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
  }
  .bl-detail-note {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--muted);
  }
  .bl-detail-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }
  .bl-detail-tile {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 9px 10px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    font-family: var(--sans);
    min-width: 0;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .bl-detail-tile:hover {
    border-color: var(--border-hi);
    background: var(--surface-2);
  }
  .bl-detail-tile.is-selected {
    border-color: var(--blue);
    border-left: 2.5px solid var(--blue);
    background: var(--surface-2);
  }
  .bl-tile-top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }
  .bl-tile-title {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--text-soft);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bl-detail-tile.is-selected .bl-tile-title { color: var(--blue); font-weight: 700; }
  .bl-tile-ref {
    font-family: var(--mono);
    font-size: 9.5px;
    color: var(--muted);
    white-space: nowrap;
    flex-shrink: 0;
  }
  .bl-tile-val {
    font-family: var(--sans);
    font-size: 0.92rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    color: var(--text);
    white-space: nowrap;
  }
  .bl-tile-val.is-good { color: var(--green); }
  .bl-tile-val.is-alert { color: var(--red); }

  /* Quick Dossier & Navigation Action Strip */
  .bl-actions-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .bl-act-btn {
    padding: 6px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .bl-act-btn:hover {
    border-color: var(--blue);
    color: var(--blue);
    text-decoration: none;
  }
  .bl-act-btn.is-accent {
    margin-left: auto;
    border-color: rgba(0, 0, 145, 0.26);
    background: rgba(0, 0, 145, 0.05);
    color: var(--blue);
  }
  .bl-act-btn.is-accent:hover {
    background: var(--blue-deep);
    border-color: var(--blue-deep);
    color: #ffffff;
  }
  :global([data-theme="dark"]) .bl-act-btn.is-accent {
    border-color: rgba(96, 165, 250, 0.34);
    background: rgba(96, 165, 250, 0.12);
  }
  :global([data-theme="dark"]) .bl-act-btn.is-accent:hover {
    background: var(--blue);
    color: #060913;
  }

  /* Quick-Start Profile Presets Strip */
  .pf-presets {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px;
  }
  .pf-presets-lbl {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    color: var(--muted);
    margin-right: 2px;
  }
  .pf-preset-chip {
    padding: 3px 9px;
    border-radius: 99px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .pf-preset-chip:hover {
    border-color: var(--blue);
    color: var(--blue);
    background: rgba(0, 0, 145, 0.04);
  }

  /* Profile Sub-tabs & Tactile Editorial Form */
  .uk-subtabs {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .uk-subtab {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-soft);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease;
  }
  .uk-subtab:hover { border-color: var(--blue); color: var(--text); }
  .uk-subtab-num {
    font-family: var(--mono);
    font-size: 10.5px;
    opacity: 0.7;
  }
  .uk-subtab-cnt {
    font-family: var(--mono);
    font-size: 10px;
    font-weight: 700;
    padding: 0 5px;
    border-radius: 99px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-soft);
  }
  .uk-subtab.is-active {
    background: var(--blue-deep);
    border-color: var(--blue-deep);
    color: #ffffff;
  }
  .uk-subtab.is-active .uk-subtab-cnt {
    background: rgba(255, 255, 255, 0.2);
    border-color: transparent;
    color: #ffffff;
  }
  :global([data-theme="dark"]) .uk-subtab.is-active {
    background: var(--blue);
    border-color: var(--blue);
    color: #060913;
  }
  :global([data-theme="dark"]) .uk-subtab.is-active .uk-subtab-cnt {
    background: rgba(6, 9, 19, 0.2);
    color: #060913;
  }

  .uk-form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 11px 10px;
    padding: 14px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .uk-span-2 { grid-column: span 2; }

  .pf-section-intro {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border);
  }
  .pf-section-intro strong {
    font-family: var(--serif);
    font-size: 0.96rem;
    font-weight: 600;
    color: var(--text);
  }
  .pf-parts-badge {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba(0, 0, 145, 0.06);
    border: 1px solid rgba(0, 0, 145, 0.2);
    color: var(--blue);
    white-space: nowrap;
  }
  :global([data-theme="dark"]) .pf-parts-badge {
    background: rgba(96, 165, 250, 0.14);
    border-color: rgba(96, 165, 250, 0.3);
  }

  .uk-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }
  .uk-field > span,
  .pf-field-top > span:first-child {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--text-soft);
  }
  .uk-field > span small {
    font-weight: 500;
    color: var(--muted);
    font-size: 10.5px;
  }
  .pf-field-top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .pf-live-sub {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--blue);
    font-weight: 600;
  }
  .uk-field > input,
  .uk-field > textarea {
    width: 100%;
    padding: 8px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-family: var(--sans);
    font-size: 0.85rem;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .uk-field > input:focus,
  .uk-field > textarea:focus {
    outline: none;
    border-color: var(--blue);
    background: var(--surface);
  }

  /* Segmented Button Selectors */
  .pf-seg {
    display: grid;
    gap: 4px;
    padding: 3px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .pf-seg-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pf-seg-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .pf-seg-5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .pf-seg-btn {
    padding: 6px 6px;
    border-radius: 4px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    line-height: 1.25;
    transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
  }
  .pf-seg-btn:hover { color: var(--text); background: var(--surface); }
  .pf-seg-btn.is-active {
    background: var(--surface);
    color: var(--blue);
    border-color: rgba(0, 0, 145, 0.28);
    font-weight: 700;
  }
  :global([data-theme="dark"]) .pf-seg-btn.is-active {
    border-color: rgba(96, 165, 250, 0.4);
  }
  .pf-hint {
    font-size: 11px;
    line-height: 1.38;
    color: var(--muted);
  }
  .pf-hint.is-alert {
    color: var(--red);
    font-weight: 600;
  }

  /* Tactile Stepper (- / val / +) */
  .pf-stepper {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface-2);
    overflow: hidden;
    height: 36px;
  }
  .pf-stepper:focus-within {
    border-color: var(--blue);
    background: var(--surface);
  }
  .pf-stepper button {
    width: 34px;
    height: 100%;
    border: none;
    background: transparent;
    color: var(--text);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .pf-stepper button:hover {
    background: rgba(0, 0, 145, 0.08);
    color: var(--blue);
  }
  .pf-stepper input {
    flex: 1;
    min-width: 0;
    width: 100%;
    border: none !important;
    background: transparent !important;
    text-align: center;
    font-family: var(--mono);
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--text);
    padding: 0 2px !important;
    appearance: textfield;
    -moz-appearance: textfield;
  }
  .pf-stepper input::-webkit-outer-spin-button,
  .pf-stepper input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .pf-stepper input:focus { outline: none; }
  .pf-step-unit {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--muted);
    padding-right: 4px;
  }
  .pf-stepper-sm { height: 34px; }
  .pf-stepper-sm button { width: 26px; font-size: 13px; }

  /* Unit-Adorned Currency Input */
  .pf-money {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface-2);
    padding-right: 9px;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .pf-money:focus-within {
    border-color: var(--blue);
    background: var(--surface);
  }
  .pf-money input {
    flex: 1;
    min-width: 0;
    width: 100%;
    border: none !important;
    background: transparent !important;
    padding: 7px 6px 7px 9px !important;
    font-family: var(--mono);
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  .pf-money input:focus { outline: none; }
  .pf-unit {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--muted);
    flex-shrink: 0;
    user-select: none;
  }

  /* Range Slider & Quick Salary Chips */
  .pf-range {
    width: 100%;
    margin: 4px 0 2px;
    accent-color: var(--blue);
    cursor: pointer;
    height: 5px;
  }
  .pf-quick-vals {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .pf-qval {
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.12s ease, color 0.12s ease;
  }
  .pf-qval:hover,
  .pf-qval.is-active {
    border-color: var(--blue);
    color: var(--blue);
    background: rgba(0, 0, 145, 0.05);
  }

  /* Sliding Toggle Switches */
  .pf-switches {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    padding: 6px 2px 2px;
  }
  .pf-switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-soft);
    user-select: none;
  }
  .pf-switch input {
    position: absolute;
    opacity: 0;
    width: 0;
    height: 0;
  }
  .pf-switch-track {
    position: relative;
    width: 32px;
    height: 18px;
    border-radius: 99px;
    background: var(--border-hi);
    transition: background 0.16s ease;
    flex-shrink: 0;
  }
  .pf-switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 99px;
    background: #ffffff;
    transition: transform 0.16s ease;
  }
  .pf-switch input:checked + .pf-switch-track {
    background: var(--blue);
  }
  .pf-switch input:checked + .pf-switch-track::after {
    transform: translateX(14px);
  }
  .pf-switch input:focus-visible + .pf-switch-track {
    outline: 2px solid var(--blue);
    outline-offset: 2px;
  }

  .uk-btn-ghost.is-wasm-live {
    border-color: rgba(15, 107, 75, 0.45);
    color: var(--green);
  }

  /* Itemized Biens & Assurances-Vie / Épargne Cards */
  .uk-list-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11.5px;
    color: var(--text-soft);
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .uk-list-head strong {
    font-family: var(--mono);
    color: var(--text);
  }
  .uk-add-btn {
    padding: 5px 10px;
    border-radius: 5px;
    border: 1px solid var(--blue);
    background: rgba(0, 0, 145, 0.05);
    color: var(--blue);
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }
  .uk-add-btn:hover { background: var(--blue-deep); color: #ffffff; }
  .uk-item-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .pf-empty-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 18px 14px;
    border: 1px dashed var(--border-hi);
    border-radius: 6px;
    background: var(--surface-2);
    text-align: center;
    font-size: 12px;
    color: var(--text-soft);
  }
  .uk-item-row {
    padding: 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .uk-item-top {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .uk-item-name {
    flex: 1;
    min-width: 0;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 12.5px;
    font-weight: 600;
  }
  .pf-net-pill {
    font-family: var(--mono);
    font-size: 10.5px;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.06);
    border: 1px solid rgba(0, 0, 145, 0.18);
    padding: 3px 7px;
    border-radius: 4px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .pf-asset-cat-row select {
    width: 100%;
    padding: 6px 8px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 12px;
  }
  .uk-del-btn {
    width: 26px;
    height: 26px;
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
    gap: 7px;
  }
  .uk-item-nums.uk-item-nums-3 {
    grid-template-columns: 1fr 1fr 94px;
  }
  .uk-item-nums label {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .uk-item-nums label > span {
    font-size: 10.5px;
    font-weight: 600;
    color: var(--text-soft);
  }
  .uk-item-nums .pf-money {
    background: var(--surface);
  }
  .pf-step-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    margin-top: 2px;
  }
  .pf-step-link {
    border: none;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    padding: 4px 2px;
  }
  .pf-step-link:hover { color: var(--blue); }
  .pf-step-link.is-next { color: var(--blue); font-weight: 700; }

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

  /* Machine tab — Air-Gapped Linux 7.x Telemetry & Command Recipes */
  .mc-card {
    padding: 13px 14px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .mc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .mc-head > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .mc-title {
    font-family: var(--serif);
    font-size: 0.98rem;
    font-weight: 600;
    color: var(--text);
    line-height: 1.25;
  }
  .mc-sub {
    font-size: 11.5px;
    color: var(--text-soft);
  }
  .mc-telemetry {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    padding: 9px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .mc-stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .mc-stat-k {
    font-family: var(--mono);
    font-size: 9.5px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mc-stat-v {
    font-family: var(--mono);
    font-size: 11.5px;
    font-weight: 700;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mc-stat-v.is-good { color: var(--green); }
  .mc-toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .mc-link {
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    color: var(--blue);
  }
  .mc-recipes-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mc-recipes-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }
  .mc-recipe-btn {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 9px 10px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    text-align: left;
    cursor: pointer;
    min-width: 0;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .mc-recipe-btn:hover {
    border-color: var(--blue);
    background: var(--surface-2);
  }
  .mc-recipe-btn strong {
    font-family: var(--sans);
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text);
  }
  .mc-recipe-btn code {
    font-family: var(--mono);
    font-size: 10.5px;
    color: var(--blue);
    background: transparent;
    border: none;
    padding: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  @media (max-width: 520px) {
    .mc-telemetry { grid-template-columns: 1fr; }
    .mc-recipes-grid { grid-template-columns: 1fr; }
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

  @media (max-width: 979px) {
    .uk-desktop-only { display: none; }
  }
  @media (max-width: 720px) {
    .uk-dock-min {
      left: 10px;
      right: 10px;
      bottom: max(10px, env(safe-area-inset-bottom));
      width: auto;
      height: 48px;
      border-radius: 8px;
      border: 1px solid var(--border);
      box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.25);
      padding: 3px 10px 0 14px;
    }
    .uk-dock-compose {
      top: 52px;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      max-width: 100vw;
      height: auto;
      border-radius: 14px 14px 0 0;
      border-left: none;
      border-right: none;
    }
    .uk-dock-unlock {
      left: 10px;
      right: 10px;
      bottom: max(10px, env(safe-area-inset-bottom));
      width: auto;
      border-radius: 12px;
    }
    .uk-dock-standalone {
      height: auto;
      min-height: calc(100vh - 56px);
      overflow-x: clip;
    }
    .uk-head {
      padding: 9px 10px 9px 12px;
      gap: 6px;
    }
    .uk-head.is-standalone {
      padding: 9px 12px;
    }
    .uk-tabs-bar {
      padding: 0 10px;
      gap: 6px;
    }
    .uk-tab {
      padding: 10px 7px;
      font-size: 0.78rem;
    }
    .uk-quick-edit-btn {
      padding: 5px 8px;
      font-size: 0.73rem;
    }
    .uk-gamify {
      padding: 9px 12px;
      gap: 7px;
    }
    .uk-context-line {
      flex-wrap: wrap;
      gap: 6px;
    }
    .uk-context-facts {
      font-size: 0.76rem;
    }
    .uk-euros-chip {
      font-size: 10.5px;
      padding: 3px 7px;
    }
    .uk-gamify-row {
      flex-wrap: wrap;
      gap: 6px 8px;
    }
    .uk-missions-box {
      grid-template-columns: 1fr;
    }
    .uk-body {
      padding: 10px 12px;
      gap: 10px;
    }
    .uk-hero-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px;
    }
    .uk-hero-card {
      padding: 9px 10px;
    }
    .uk-hero-sub {
      font-size: 10.5px;
    }
    .uk-result-stage.is-fullscreen {
      padding: 12px;
    }
    .uk-form-grid {
      grid-template-columns: 1fr;
      gap: 10px;
      padding: 10px;
    }
    .uk-span-2 {
      grid-column: span 1;
    }
    .uk-field input,
    .uk-field textarea,
    .uk-item-name,
    .pf-asset-cat-row select,
    .uk-item-nums input {
      font-size: 16px;
      min-height: 40px;
    }
    .pf-seg-3 {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .pf-seg-btn {
      padding: 8px 6px;
      font-size: 12px;
    }
    .pf-stepper {
      height: 42px;
    }
    .uk-item-nums.uk-item-nums-3 {
      grid-template-columns: 1fr 1fr;
    }
    .uk-item-nums.uk-item-nums-3 label:last-child {
      grid-column: 1 / -1;
    }
    .uk-item-top {
      flex-wrap: wrap;
    }
    .uk-save-bar {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }
    .uk-save-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .uk-save-actions .uk-btn-primary,
    .uk-save-actions .uk-btn-ghost {
      justify-content: center;
      min-height: 42px;
    }
  }
  /* Shared Encrypted Dossier Banner */
  .uk-share-banner {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: rgba(0, 0, 145, 0.05);
  }
  .uk-share-banner.is-locked {
    background: rgba(15, 107, 75, 0.06);
  }
  .uk-sb-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .uk-sb-copy strong {
    font-size: 0.8rem;
    color: var(--blue);
  }
  .uk-sb-copy span {
    font-size: 0.74rem;
    color: var(--text-soft);
  }
  .uk-sb-form,
  .uk-sb-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  .uk-sb-form input {
    flex: 1 1 160px;
    min-height: 32px;
    padding: 4px 8px;
    font-size: 0.8rem;
  }
  .uk-sb-btn {
    padding: 5px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }
  .uk-sb-btn.is-primary {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }
  .uk-sb-err {
    font-size: 0.74rem;
    color: var(--red);
    font-weight: 600;
  }

  /* INSEE / DGFiP Anonymous Benchmark Card */
  .bl-bench-card {
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    padding: 12px 13px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bl-bench-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  .bl-bench-title {
    display: block;
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--text);
    line-height: 1.3;
  }
  .bl-bench-sub {
    display: block;
    font-size: 0.71rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .bl-bench-share {
    padding: 4px 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--blue);
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .bl-bench-share:hover {
    border-color: var(--blue);
    background: var(--surface);
  }
  .bl-bench-rows {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .bl-bench-row {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .bl-bench-row-top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 0.75rem;
  }
  .bl-bench-row-top span {
    color: var(--text-soft);
  }
  .bl-bench-row-top strong {
    font-family: var(--mono);
    font-size: 0.72rem;
    color: var(--text);
    text-align: right;
  }
  .bl-bench-track {
    position: relative;
    height: 7px;
    border-radius: 99px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .bl-bench-fill {
    height: 100%;
    border-radius: 99px;
    background: var(--blue);
    transition: width 0.25s ease;
  }
  .bl-bench-fill.is-ir {
    background: #475569;
  }
  .bl-bench-fill.is-wealth {
    background: var(--green);
  }
  .bl-bench-med {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 2px;
    background: rgba(15, 23, 42, 0.45);
  }
  .bl-bench-foot {
    font-family: var(--mono);
    font-size: 0.66rem;
    color: var(--muted);
    line-height: 1.4;
  }

  @media (max-width: 340px) {
    .uk-hero-grid { grid-template-columns: 1fr; }
  }
</style>
