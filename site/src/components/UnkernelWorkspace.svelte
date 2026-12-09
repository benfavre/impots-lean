<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { localePath, type Locale } from '../i18n/translations';
  import { loadVaultFromIDB, type PQVaultRecord } from '../lib/pqVault';
  import { getUnlockedProfile, subscribeUnlockedProfile, type FiscalProfile2026 } from '../lib/profileStore';
  import { runImpotsAudit, runImpotsCalc, runImpotsPq } from '../lib/unkernelCommands';
  import ov from '../data/overview.json';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const copy = {
    fr: {
      bootBtn: 'Démarrer Linux 7.x',
      booting: 'Démarrage…',
      stopBtn: 'Arrêter la VM',
      clearBtn: 'Effacer',
      copyBtn: 'Copier',
      copiedBtn: 'Copié ✓',
      downloadBtn: 'Export .txt',
      fallbackBtn: 'Mode CLI instantané',
      cmdPlaceholder: 'Commande Linux (ex: uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Exécuter',
      statusIdle: 'En veille · 13 Mo Wasm, 0 serveur',
      statusRunning: 'Linux 7.x actif (air-gapped)',
      statusFallback: 'CLI locale active (sans Wasm)',
      statusError: 'Erreur noyau (CLI locale dispo)',
      capCoi: 'Isolation COOP/COEP',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Coffre RAM (/impots/)',
      pqLocked: 'Verrouillé — ouvrir /profile/',
      pqUnlocked: 'Monté en RAM (/profile.json)',
      pqAbsent: 'Aucun coffre local',
      jspiHint: 'WebAssembly JSPI est requis pour le noyau Linux 7.x complet (Chrome/Edge 137+, Firefox 153+, Safari 27+). Le mode CLI instantané fonctionne sur tous les navigateurs.',
      builderTitle: 'Constructeur rapide impots-calc',
      builderDomain: 'Impôt',
      builderAmount: 'Montant (€)',
      builderRun: 'Calculer →',
      fsTitle: 'Disque monté /impots/ (9p RAM)',
      fsHint: 'Cliquez un fichier pour l’afficher dans le terminal',
      recipesTitle: 'Recettes d’audit en 1 clic',
      poweredBy: 'Propulsé par unkernel.dev — noyau Linux 7.x en WebAssembly (net: off)',
      profileLink: 'Gérer mon coffre local →',
      recipes: [
        { title: 'Infos noyau & disque /impots', desc: 'Affiche la version Linux et les fichiers montés', cmd: 'uname -a && ls -la /impots /impots/lean' },
        { title: 'Falaise RGDU 3×SMIC (+1 313 €)', desc: 'Compare 65 628 € vs 65 629 € brut annuel', cmd: 'impots-calc salaire 65628 && impots-calc salaire 65629' },
        { title: 'Plateau CDHR 101,1 % (310 k€)', desc: 'Vérifie le taux marginal combiné CGI Art. 224', cmd: 'impots-calc cdhr 310000' },
        { title: 'Théorèmes Lean 4 montés', desc: 'Liste les preuves formelles dans /impots/lean/', cmd: 'grep -h "^theorem " /impots/lean/*.lean' },
        { title: 'Radar d’expirations 2027', desc: 'Articles fiscaux arrivant à échéance au 01/01/2027', cmd: 'impots-audit sunset' },
        { title: 'Vérifier coffre & bilan profil', desc: 'Contrôle ML-DSA-87 et calcule votre situation', cmd: 'impots-pq verify && impots-calc profile' },
      ],
    },
    en: {
      bootBtn: 'Boot Linux 7.x',
      booting: 'Booting…',
      stopBtn: 'Halt VM',
      clearBtn: 'Clear',
      copyBtn: 'Copy',
      copiedBtn: 'Copied ✓',
      downloadBtn: 'Export .txt',
      fallbackBtn: 'Instant CLI mode',
      cmdPlaceholder: 'Linux command (e.g. uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Run',
      statusIdle: 'Idle · 13 MB Wasm, zero server',
      statusRunning: 'Linux 7.x live (air-gapped)',
      statusFallback: 'Instant local CLI active',
      statusError: 'Kernel error (local CLI ready)',
      capCoi: 'COOP/COEP Isolation',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'RAM Vault (/impots/)',
      pqLocked: 'Locked — open /profile/',
      pqUnlocked: 'Mounted in RAM (/profile.json)',
      pqAbsent: 'No local vault yet',
      jspiHint: 'WebAssembly JSPI is required for the full Linux 7.x Wasm kernel (Chrome/Edge 137+, Firefox 153+, Safari 27+). Instant CLI mode works in every browser.',
      builderTitle: 'Quick impots-calc runner',
      builderDomain: 'Tax domain',
      builderAmount: 'Amount (€)',
      builderRun: 'Run →',
      fsTitle: 'Mounted /impots/ (9p RAM)',
      fsHint: 'Click any file to inspect it in the terminal',
      recipesTitle: '1-click audit recipes',
      poweredBy: 'Powered by unkernel.dev — real Linux 7.x kernel in WebAssembly (net: off)',
      profileLink: 'Manage local vault →',
      recipes: [
        { title: 'Kernel & /impots/ disk info', desc: 'Show Linux version and mounted files', cmd: 'uname -a && ls -la /impots /impots/lean' },
        { title: 'RGDU 3×SMIC Cliff (+€1,313)', desc: 'Compare €65,628 vs €65,629 gross salary', cmd: 'impots-calc salaire 65628 && impots-calc salaire 65629' },
        { title: 'CDHR 101.1% Plateau (€310k)', desc: 'Verify CGI Art. 224 combined marginal rate', cmd: 'impots-calc cdhr 310000' },
        { title: 'List mounted Lean 4 theorems', desc: 'Scan formal proofs inside /impots/lean/', cmd: 'grep -h "^theorem " /impots/lean/*.lean' },
        { title: '2027 Sunset Radar', desc: 'Tax articles expiring on 2027-01-01', cmd: 'impots-audit sunset' },
        { title: 'Verify PQ vault & run profile', desc: 'Check ML-DSA-87 seal and compute profile', cmd: 'impots-pq verify && impots-calc profile' },
      ],
    },
    de: {
      bootBtn: 'Linux 7.x starten',
      booting: 'Startet…',
      stopBtn: 'VM stoppen',
      clearBtn: 'Leeren',
      copyBtn: 'Kopieren',
      copiedBtn: 'Kopiert ✓',
      downloadBtn: 'Export .txt',
      fallbackBtn: 'Sofort-CLI',
      cmdPlaceholder: 'Linux-Befehl (z. B. uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Ausführen',
      statusIdle: 'Bereit · 13 MB Wasm, 0 Server',
      statusRunning: 'Linux 7.x aktiv (air-gapped)',
      statusFallback: 'Lokaler CLI-Modus aktiv',
      statusError: 'Kernel-Fehler (CLI verfügbar)',
      capCoi: 'COOP/COEP-Isolation',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'RAM-Tresor (/impots/)',
      pqLocked: 'Gesperrt — /profile/ öffnen',
      pqUnlocked: 'Im RAM (/profile.json)',
      pqAbsent: 'Kein lokaler Tresor',
      jspiHint: 'WebAssembly JSPI erforderlich für Linux 7.x in Wasm (Chrome/Edge 137+, Firefox 153+, Safari 27+). Der Sofort-CLI-Modus läuft überall.',
      builderTitle: 'Schnellstarter impots-calc',
      builderDomain: 'Steuerart',
      builderAmount: 'Betrag (€)',
      builderRun: 'Starten →',
      fsTitle: 'Gemountetes /impots/ (9p RAM)',
      fsHint: 'Datei anklicken zum Anzeigen im Terminal',
      recipesTitle: '1-Klick-Audit-Rezepte',
      poweredBy: 'Betrieben mit unkernel.dev — echter Linux-7.x-Kernel in WebAssembly (net: off)',
      profileLink: 'Lokalen Tresor verwalten →',
      recipes: [
        { title: 'Kernel & /impots/-Dateien', desc: 'Linux-Version und gemountete Dateien anzeigen', cmd: 'uname -a && ls -la /impots /impots/lean' },
        { title: 'RGDU-Klippe 3×SMIC (+1.313 €)', desc: '65.628 € vs. 65.629 € Bruttogehalt vergleichen', cmd: 'impots-calc salaire 65628 && impots-calc salaire 65629' },
        { title: 'CDHR 101,1 %-Plateau (310k €)', desc: 'CGI Art. 224 Grenzsteuersatz prüfen', cmd: 'impots-calc cdhr 310000' },
        { title: 'Lean-4-Theoreme auflisten', desc: 'Formale Beweise in /impots/lean/ durchsuchen', cmd: 'grep -h "^theorem " /impots/lean/*.lean' },
        { title: 'Ablauf-Radar 2027', desc: 'Steuerartikel mit Ablaufdatum 01.01.2027', cmd: 'impots-audit sunset' },
        { title: 'Tresor & Profil prüfen', desc: 'ML-DSA-87 prüfen und Profil berechnen', cmd: 'impots-pq verify && impots-calc profile' },
      ],
    },
    es: {
      bootBtn: 'Iniciar Linux 7.x',
      booting: 'Iniciando…',
      stopBtn: 'Detener VM',
      clearBtn: 'Limpiar',
      copyBtn: 'Copiar',
      copiedBtn: 'Copiado ✓',
      downloadBtn: 'Export .txt',
      fallbackBtn: 'Modo CLI instantáneo',
      cmdPlaceholder: 'Comando Linux (ej: uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Ejecutar',
      statusIdle: 'En espera · 13 MB Wasm, 0 servidor',
      statusRunning: 'Linux 7.x activo (air-gapped)',
      statusFallback: 'CLI local activa (sin Wasm)',
      statusError: 'Error del núcleo (CLI lista)',
      capCoi: 'Aislamiento COOP/COEP',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Bóveda RAM (/impots/)',
      pqLocked: 'Bloqueada — abrir /profile/',
      pqUnlocked: 'En RAM (/profile.json)',
      pqAbsent: 'Sin bóveda local',
      jspiHint: 'WebAssembly JSPI es necesario para el núcleo Linux 7.x en Wasm (Chrome/Edge 137+, Firefox 153+, Safari 27+). El modo CLI instantáneo funciona en todos los navegadores.',
      builderTitle: 'Lanzador rápido impots-calc',
      builderDomain: 'Impuesto',
      builderAmount: 'Importe (€)',
      builderRun: 'Calcular →',
      fsTitle: 'Disco montado /impots/ (9p RAM)',
      fsHint: 'Haz clic en un archivo para verlo en la terminal',
      recipesTitle: 'Recetas de auditoría en 1 clic',
      poweredBy: 'Impulsado por unkernel.dev — núcleo Linux 7.x real en WebAssembly (net: off)',
      profileLink: 'Gestionar bóveda local →',
      recipes: [
        { title: 'Núcleo y disco /impots/', desc: 'Versión Linux y archivos montados', cmd: 'uname -a && ls -la /impots /impots/lean' },
        { title: 'Salto RGDU 3×SMIC (+1 313 €)', desc: 'Compara 65 628 € frente a 65 629 € brutos', cmd: 'impots-calc salaire 65628 && impots-calc salaire 65629' },
        { title: 'Meseta CDHR 101,1 % (310k €)', desc: 'Verifica el tipo marginal CGI Art. 224', cmd: 'impots-calc cdhr 310000' },
        { title: 'Teoremas Lean 4 montados', desc: 'Lista las pruebas formales en /impots/lean/', cmd: 'grep -h "^theorem " /impots/lean/*.lean' },
        { title: 'Radar de expiraciones 2027', desc: 'Artículos fiscales que vencen el 01/01/2027', cmd: 'impots-audit sunset' },
        { title: 'Verificar bóveda y perfil', desc: 'Comprueba ML-DSA-87 y calcula tu perfil', cmd: 'impots-pq verify && impots-calc profile' },
      ],
    },
  };
  let t = $derived(copy[lang]);

  const CALC_DOMAINS = [
    { id: 'salaire', label: 'Salaire brut → net', defaultAmt: 65629 },
    { id: 'ir', label: 'Impôt sur le revenu (IR)', defaultAmt: 42000 },
    { id: 'cdhr', label: 'CDHR 20 % (Hauts revenus)', defaultAmt: 310000 },
    { id: 'dmto', label: 'Frais de notaire (DMTO)', defaultAmt: 300000 },
    { id: 'ifi', label: 'IFI (Patrimoine immo)', defaultAmt: 1450000 },
    { id: 'pfu', label: 'PFU 31,4 % vs Barème', defaultAmt: 25000 },
    { id: 'is', label: 'Impôt sur les sociétés (IS)', defaultAmt: 65000 },
    { id: 'per', label: 'Plafond PER 2026', defaultAmt: 85000 },
    { id: 'cfe', label: 'CFE (Cotisation foncière)', defaultAmt: 45000 },
    { id: 'malus', label: 'Malus CO₂ (g/km)', defaultAmt: 155 },
  ];

  const MOUNTED_FILES = [
    { path: '/impots/README.txt', kind: 'doc', size: '0.4 KB' },
    { path: '/impots/overview.json', kind: 'json', size: '4.1 KB' },
    { path: '/impots/profile.json', kind: 'vault', size: 'RAM' },
    { path: '/impots/lean/SalaireBrutNet.lean', kind: 'lean', leanName: 'SalaireBrutNet.lean', size: 'Lean 4' },
    { path: '/impots/lean/ImpotSurLeRevenu.lean', kind: 'lean', leanName: 'ImpotSurLeRevenu.lean', size: 'Lean 4' },
    { path: '/impots/lean/CDHR.lean', kind: 'lean', leanName: 'CDHR.lean', size: 'Lean 4' },
    { path: '/impots/lean/NichesFiscales.lean', kind: 'lean', leanName: 'NichesFiscales.lean', size: 'Lean 4' },
    { path: '/impots/lean/TaxeSalaires.lean', kind: 'lean', leanName: 'TaxeSalaires.lean', size: 'Lean 4' },
  ];

  let hasCoi = $state(false);
  let hasSab = $state(false);
  let hasJspi = $state(false);
  let vmState = $state<'idle' | 'booting' | 'running' | 'fallback' | 'error'>('idle');
  let bootPhase = $state('');
  let bootMs = $state<number | null>(null);
  let errorMsg = $state('');
  let cmdInput = $state('');
  let runningCmd = $state(false);
  let copiedLog = $state(false);

  let builderDomain = $state('salaire');
  let builderAmount = $state(65629);

  let terminalLines = $state<string[]>([
    '# impots.dev × unkernel.dev — Real Linux 7.x Kernel in WebAssembly (air-gapped)',
    '# Click "Boot Linux 7.x" or pick any 1-click recipe on the right to start immediately.',
    '# Built-in guest commands: impots-calc | impots-audit | impots-pq | cat /impots/...',
  ]);
  let cmdHistory = $state<string[]>([]);
  let histIdx = $state(-1);

  let vault = $state<PQVaultRecord | null>(null);
  let unlockedProfile = $state<FiscalProfile2026 | null>(null);

  let vmRef: any = null;
  let memFsRef: any = null;
  let termBoxEl = $state<HTMLPreElement | null>(null);
  let unsubProfile: (() => void) | null = null;

  function buildReadmeText(): string {
    return [
      'impots.dev × unkernel.dev — Verifiable Air-Gapped Linux 7.x Fiscal Sandbox',
      `Lean ${ov.lean_version} · ${ov.lean_proofs_total} theorems · 0 sorry · ${ov.tax_domains} domains`,
      '',
      'Commands on PATH (/run/kw/bin):',
      '  impots-calc <domain> [args...]   (salaire, ir, cdhr, niches, ifi, dmto, pfu, is, cfe, per, bspce, malus, ts, profile)',
      '  impots-audit [summary|defects|sunset|css]',
      '  impots-pq [status|verify]',
      '',
    ].join('\n');
  }

  function stripAnsi(s: string): string {
    return s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
  }

  function appendLog(text: string) {
    const clean = stripAnsi(text);
    const lines = clean.split('\n');
    terminalLines = [...terminalLines.slice(-450), ...lines];
    setTimeout(() => {
      if (termBoxEl) termBoxEl.scrollTop = termBoxEl.scrollHeight;
    }, 10);
  }

  function classifyLine(line: string): string {
    if (line.startsWith('root@impots') || line.startsWith('$ ')) return 'ln-cmd';
    if (line.startsWith('#')) return 'ln-comment';
    if (line.startsWith('[error]') || line.startsWith('[stderr]') || line.startsWith('[exit')) return 'ln-err';
    if (line.includes('✓') || line.startsWith('[unkernel.dev] booted')) return 'ln-ok';
    return '';
  }

  function syncProfileMount(profile: FiscalProfile2026 | null) {
    if (!memFsRef) return;
    try {
      if (profile) {
        memFsRef.writeFile('/profile.json', JSON.stringify(profile, null, 2) + '\n');
      } else {
        try { memFsRef.unlink('/profile.json'); } catch {}
      }
    } catch {}
  }

  async function refreshVaultStatus() {
    try {
      vault = await loadVaultFromIDB();
    } catch {
      vault = null;
    }
  }

  onMount(() => {
    hasCoi = Boolean(typeof window !== 'undefined' && window.crossOriginIsolated);
    hasSab = typeof SharedArrayBuffer !== 'undefined';
    hasJspi = typeof WebAssembly !== 'undefined' && typeof (WebAssembly as any).Suspending === 'function';
    refreshVaultStatus();
    unsubProfile = subscribeUnlockedProfile((p) => {
      unlockedProfile = p;
      syncProfileMount(p);
    });
  });

  onDestroy(() => {
    unsubProfile?.();
    if (vmRef) {
      try { vmRef.stop?.(); } catch {}
      vmRef = null;
    }
  });

  const hostState = {
    getProfile: () => getUnlockedProfile(),
    getVault: () => vault,
  };

  async function bootUnkernel() {
    if (vmState === 'booting' || vmState === 'running') return;
    errorMsg = '';
    vmState = 'booting';
    bootPhase = 'loading unkernel SDK…';
    const t0 = performance.now();
    appendLog('\n$ boot unkernel.dev --kernel=/unkernel/unkernel.wasm --mem=128M --no-net --mount=9p:/impots');

    try {
      const mod: any = await import('unkernel/web');
      const { createKernel, MemoryFs } = mod;
      const mem = new MemoryFs();
      memFsRef = mem;

      mem.writeFile('/README.txt', buildReadmeText());
      mem.writeFile('/overview.json', JSON.stringify(ov, null, 2) + '\n');

      mem.mkdir('/lean');
      const leanFiles = ['SalaireBrutNet.lean', 'NichesFiscales.lean', 'CDHR.lean', 'ImpotSurLeRevenu.lean', 'TaxeSalaires.lean'];
      await Promise.all(
        leanFiles.map(async (fn) => {
          try {
            const resp = await fetch(`/lean/Rules/${fn}`);
            if (resp.ok) mem.writeFile(`/lean/${fn}`, await resp.text());
          } catch {}
        }),
      );
      if (unlockedProfile) {
        mem.writeFile('/profile.json', JSON.stringify(unlockedProfile, null, 2) + '\n');
      }

      bootPhase = 'compiling Linux 7.x Wasm…';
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
          if (p?.stage) bootPhase = `${p.stage}${p.loaded && p.total ? ` (${Math.round((p.loaded / p.total) * 100)}%)` : ''}`;
        },
      });

      vmRef = vm;
      const probe = await vm.exec('uname', ['-srm']);
      bootMs = Math.round(performance.now() - t0);
      vmState = 'running';
      bootPhase = '';
      appendLog(`[unkernel.dev] booted in ${bootMs} ms — ${probe.stdout.trim()}`);
      appendLog('[unkernel.dev] mounted /impots (9p) & /run/kw/bin/{impots-calc,impots-audit,impots-pq}');
    } catch (err: any) {
      vmState = 'error';
      errorMsg = err?.message || String(err);
      appendLog(`[error] ${errorMsg}`);
      appendLog('[hint] Instant local CLI mode still lets you run impots-calc, impots-audit, impots-pq, and inspect /impots/.');
    }
  }

  function startFallbackCli() {
    vmState = 'fallback';
    errorMsg = '';
    appendLog('\n[cli-local] Instant local CLI active (zero Wasm boot needed). Try: impots-calc salaire 65629');
  }

  async function stopVm() {
    if (vmRef) {
      try { await vmRef.stop?.(); } catch {}
      vmRef = null;
    }
    memFsRef = null;
    vmState = 'idle';
    bootMs = null;
    appendLog('[unkernel.dev] VM halted & guest RAM released.');
  }

  async function inspectVirtualFile(file: (typeof MOUNTED_FILES)[number]) {
    if (vmState === 'running' && vmRef) {
      await executeCommand(`head -n 45 ${file.path}`);
      return;
    }
    if (vmState === 'idle') startFallbackCli();
    appendLog(`\nroot@impots-local:~# head -n 45 ${file.path}`);
    if (file.path === '/impots/README.txt') {
      appendLog(buildReadmeText().trimEnd());
    } else if (file.path === '/impots/overview.json') {
      const preview = JSON.stringify(
        {
          snapshot_date: ov.snapshot_date,
          lean_version: ov.lean_version,
          total_articles: ov.total_articles,
          lean_proofs_total: ov.lean_proofs_total,
          tax_domains: ov.tax_domains,
          fuzz_total_cases: ov.fuzz_total_cases,
        },
        null,
        2,
      );
      appendLog(preview);
    } else if (file.path === '/impots/profile.json') {
      const p = getUnlockedProfile();
      if (p) appendLog(JSON.stringify(p, null, 2));
      else appendLog('# /impots/profile.json is not mounted yet — unlock your vault on /profile/ (RAM-only).');
    } else if (file.leanName) {
      try {
        const resp = await fetch(`/lean/Rules/${file.leanName}`);
        if (resp.ok) {
          const text = await resp.text();
          const head = text.split('\n').slice(0, 42).join('\n');
          appendLog(head + (text.split('\n').length > 42 ? '\n# … (truncated at 42 lines; boot Linux 7.x for full grep/cat)' : ''));
        } else {
          appendLog(`[error] HTTP ${resp.status} while reading /lean/Rules/${file.leanName}`);
        }
      } catch (e: any) {
        appendLog(`[error] ${e?.message || e}`);
      }
    }
  }

  async function executeCommand(raw: string) {
    const cmd = raw.trim();
    if (!cmd || runningCmd) return;
    cmdHistory = [cmd, ...cmdHistory.filter((x) => x !== cmd)].slice(0, 40);
    histIdx = -1;
    cmdInput = '';
    appendLog(`\nroot@impots-unkernel:~# ${cmd}`);

    if (vmState === 'running' && vmRef) {
      runningCmd = true;
      try {
        const res = await vmRef.exec('sh', ['-c', cmd]);
        if (res.stdout) appendLog(res.stdout.trimEnd());
        if (res.stderr) appendLog(`[stderr] ${res.stderr.trimEnd()}`);
        if (res.exitCode !== 0) appendLog(`[exit ${res.exitCode}]`);
      } catch (err: any) {
        appendLog(`[exec error] ${err?.message || String(err)}`);
      } finally {
        runningCmd = false;
      }
      return;
    }

    const parts = cmd.split('&&').map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      const tokens = part.split(/\s+/);
      const bin = tokens[0];
      const args = tokens.slice(1);
      if (bin === 'impots-calc') appendLog(runImpotsCalc(args, hostState).trimEnd());
      else if (bin === 'impots-audit') appendLog(runImpotsAudit(args).trimEnd());
      else if (bin === 'impots-pq') appendLog(runImpotsPq(args, hostState).trimEnd());
      else if (bin === 'clear') terminalLines = [];
      else if (bin === 'ls') {
        appendLog(MOUNTED_FILES.map((f) => f.path).join('\n'));
      } else {
        appendLog(`Command '${bin}' requires the full Linux 7.x Wasm kernel — click "${t.bootBtn}" above (or use impots-calc / impots-audit / impots-pq).`);
      }
    }
  }

  async function runQuickBuilder() {
    const cmd = `impots-calc ${builderDomain} ${Math.max(0, Math.round(builderAmount || 0))}`;
    if (vmState === 'idle') startFallbackCli();
    await executeCommand(cmd);
  }

  async function copyTranscript() {
    try {
      await navigator.clipboard.writeText(terminalLines.join('\n'));
      copiedLog = true;
      setTimeout(() => (copiedLog = false), 1800);
    } catch {}
  }

  function downloadTranscript() {
    const blob = new Blob([terminalLines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `impots-sandbox-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(cmdInput);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const completions = ['impots-calc ', 'impots-audit ', 'impots-pq ', 'uname -a', 'ls -la /impots', '/impots/lean/'];
      const match = completions.find((c) => c.startsWith(cmdInput.trim()) && c !== cmdInput);
      if (match) cmdInput = match;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (histIdx + 1 < cmdHistory.length) {
        histIdx++;
        cmdInput = cmdHistory[histIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) {
        histIdx--;
        cmdInput = cmdHistory[histIdx];
      } else {
        histIdx = -1;
        cmdInput = '';
      }
    }
  }
</script>

<section class="unk-shell">
  <!-- 1. Capability & Vault Telemetry Strip -->
  <div class="unk-cap-grid">
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capCoi}</span>
      <span class="unk-cap-val {hasCoi ? 'is-good' : 'is-warn'}">{hasCoi ? 'COOP + COEP ✓' : 'HTTP/Off'}</span>
    </div>
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capSab}</span>
      <span class="unk-cap-val {hasSab ? 'is-good' : 'is-warn'}">{hasSab ? 'Actif ✓' : 'Indisponible'}</span>
    </div>
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capJspi}</span>
      <span class="unk-cap-val {hasJspi ? 'is-good' : 'is-warn'}">{hasJspi ? 'Suspending ✓' : 'Mode CLI'}</span>
    </div>
    <a href={localePath(lang, '/profile')} class="unk-cap unk-cap-link">
      <span class="unk-cap-lbl">{t.capPq}</span>
      <span class="unk-cap-val {unlockedProfile ? 'is-good' : ''}">
        {unlockedProfile ? t.pqUnlocked : vault ? t.pqLocked : t.pqAbsent}
      </span>
    </a>
  </div>

  {#if !hasJspi}
    <p class="notice-banner" style="margin:0 0 14px;">{t.jspiHint}</p>
  {/if}

  <!-- 2. Main 2-Column Workbench (Terminal + Quick Builder | /impots/ Inspector + Guided Recipes) -->
  <div class="unk-bench">
    <div class="unk-main">
      <!-- Brand-aligned Terminal Shell -->
      <div class="unk-console-card">
        <div class="unk-console-head">
          <div class="unk-console-status">
            <span class="status-dot {vmState === 'running' ? 'dot-green' : vmState === 'fallback' ? 'dot-blue' : vmState === 'error' ? 'dot-red' : 'dot-blue'}" aria-hidden="true"></span>
            <div class="unk-console-title">
              <strong>root@impots-unkernel</strong>
              <span>
                {#if vmState === 'running'}
                  {t.statusRunning}{bootMs !== null ? ` · ${bootMs} ms` : ''}
                {:else if vmState === 'fallback'}
                  {t.statusFallback}
                {:else if vmState === 'error'}
                  {t.statusError}
                {:else}
                  {t.statusIdle}
                {/if}
              </span>
            </div>
          </div>

          <div class="unk-console-actions">
            {#if vmState === 'idle' || vmState === 'error' || vmState === 'fallback'}
              <button type="button" class="btn btn-primary unk-btn-sm" onclick={bootUnkernel}>
                {t.bootBtn}
              </button>
              {#if vmState !== 'fallback'}
                <button type="button" class="btn btn-ghost unk-btn-sm" onclick={startFallbackCli}>
                  {t.fallbackBtn}
                </button>
              {/if}
            {:else if vmState === 'booting'}
              <button type="button" class="btn btn-primary unk-btn-sm" disabled>{t.booting} {bootPhase}</button>
            {:else}
              <button type="button" class="btn btn-ghost unk-btn-sm" onclick={stopVm}>{t.stopBtn}</button>
            {/if}
            <button type="button" class="unk-mini-btn" onclick={copyTranscript}>{copiedLog ? t.copiedBtn : t.copyBtn}</button>
            <button type="button" class="unk-mini-btn" onclick={downloadTranscript}>{t.downloadBtn}</button>
            <button type="button" class="unk-mini-btn" onclick={() => (terminalLines = [])}>{t.clearBtn}</button>
          </div>
        </div>

        <pre class="unk-term-out" bind:this={termBoxEl}>{#each terminalLines as line}<span class={`unk-ln ${classifyLine(line)}`}>{line}{'\n'}</span>{/each}</pre>

        <div class="unk-term-input-row">
          <span class="unk-prompt">root@impots:~#</span>
          <input
            type="text"
            class="unk-prompt-input"
            bind:value={cmdInput}
            onkeydown={onKeydown}
            placeholder={t.cmdPlaceholder}
            aria-label={t.cmdPlaceholder}
            disabled={runningCmd}
          />
          <button type="button" class="unk-run-btn" onclick={() => executeCommand(cmdInput)} disabled={runningCmd}>
            {runningCmd ? '…' : t.runBtn}
          </button>
        </div>
      </div>

      <!-- Quick impots-calc Command Builder -->
      <div class="unk-builder">
        <div class="unk-builder-head">
          <strong>{t.builderTitle}</strong>
          <code>impots-calc {builderDomain} {Math.max(0, Math.round(builderAmount || 0))}</code>
        </div>
        <div class="unk-builder-row">
          <label class="unk-b-field">
            <span>{t.builderDomain}</span>
            <select
              value={builderDomain}
              onchange={(e) => {
                const v = (e.currentTarget as HTMLSelectElement).value;
                builderDomain = v;
                const found = CALC_DOMAINS.find((d) => d.id === v);
                if (found) builderAmount = found.defaultAmt;
              }}
            >
              {#each CALC_DOMAINS as d}
                <option value={d.id}>{d.label}</option>
              {/each}
            </select>
          </label>
          <label class="unk-b-field unk-b-amt">
            <span>{t.builderAmount}</span>
            <input type="number" bind:value={builderAmount} step="500" min="0" />
          </label>
          <button type="button" class="btn btn-primary unk-b-go" onclick={runQuickBuilder}>
            {t.builderRun}
          </button>
        </div>
      </div>

      <div class="unk-foot-meta">
        <span class="muted">
          {t.poweredBy} · <a href="https://unkernel.dev/" target="_blank" rel="noopener noreferrer">unkernel.dev ↗</a>
        </span>
        <a href={localePath(lang, '/profile')} class="section-link">{t.profileLink}</a>
      </div>
    </div>

    <!-- Side Inspector: Guided Recipes + /impots/ Filesystem -->
    <aside class="unk-side">
      <div class="unk-side-card">
        <div class="unk-side-head">
          <h3>{t.recipesTitle}</h3>
        </div>
        <div class="unk-recipe-list">
          {#each t.recipes as r}
            <button
              type="button"
              class="unk-recipe-btn"
              onclick={async () => {
                if (vmState === 'idle') {
                  if (hasJspi && (r.cmd.startsWith('uname') || r.cmd.startsWith('grep'))) await bootUnkernel();
                  else startFallbackCli();
                }
                await executeCommand(r.cmd);
              }}
            >
              <span class="unk-recipe-title">{r.title}</span>
              <span class="unk-recipe-desc">{r.desc}</span>
              <code class="unk-recipe-cmd">$ {r.cmd}</code>
            </button>
          {/each}
        </div>
      </div>

      <div class="unk-side-card">
        <div class="unk-side-head">
          <h3>{t.fsTitle}</h3>
          <span class="unk-side-sub">{t.fsHint}</span>
        </div>
        <div class="unk-fs-list">
          {#each MOUNTED_FILES as f}
            <button type="button" class="unk-fs-item" onclick={() => inspectVirtualFile(f)}>
              <span class="unk-fs-path">{f.path}</span>
              <span class="unk-fs-tag {f.kind === 'vault' ? (unlockedProfile ? 'is-live' : 'is-locked') : ''}">
                {f.kind === 'vault' ? (unlockedProfile ? 'RAM ✓' : 'Verrouillé') : f.size}
              </span>
            </button>
          {/each}
        </div>
      </div>
    </aside>
  </div>
</section>

<style>
  .unk-shell {
    margin-top: 20px;
    container-type: inline-size;
  }

  /* Capability strip */
  .unk-cap-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    overflow: hidden;
    margin-bottom: 16px;
  }
  @container (max-width: 700px) {
    .unk-cap-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .unk-cap {
    padding: 11px 14px;
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 3px;
    text-decoration: none;
    min-width: 0;
  }
  .unk-cap:last-child { border-right: none; }
  @container (max-width: 700px) {
    .unk-cap { border-bottom: 1px solid var(--border); }
    .unk-cap:nth-child(2n) { border-right: none; }
    .unk-cap:nth-last-child(-n+2) { border-bottom: none; }
  }
  .unk-cap-link:hover { background: var(--surface-2); }
  .unk-cap-lbl {
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--muted);
    letter-spacing: 0.02em;
  }
  .unk-cap-val {
    font-size: 0.8rem;
    font-family: var(--mono);
    font-weight: 600;
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .unk-cap-val.is-good { color: var(--green); }
  .unk-cap-val.is-warn { color: var(--amber); }

  /* 2-Column Workbench */
  .unk-bench {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(270px, 0.9fr);
    gap: 18px;
    align-items: start;
  }
  @container (max-width: 880px) {
    .unk-bench { grid-template-columns: 1fr; }
  }
  .unk-main {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  /* Brand-aligned Console Card */
  .unk-console-card {
    position: relative;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    overflow: hidden;
  }
  .unk-console-card::before {
    content: '';
    display: block;
    height: 3px;
    background: linear-gradient(90deg, #000091 0 33.33%, #ffffff 33.33% 66.66%, #c9191e 66.66% 100%);
  }
  .unk-console-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }
  .unk-console-status {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .unk-console-title {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .unk-console-title strong {
    font-family: var(--mono);
    font-size: 0.82rem;
    color: var(--text);
  }
  .unk-console-title span {
    font-size: 0.74rem;
    color: var(--muted);
  }
  .unk-console-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .unk-btn-sm {
    padding: 6px 11px;
    font-size: 0.78rem;
    min-height: 32px;
  }
  .unk-mini-btn {
    padding: 5px 9px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease;
  }
  .unk-mini-btn:hover {
    border-color: var(--blue);
    color: var(--blue);
  }

  .unk-term-out {
    margin: 0;
    border: none;
    border-radius: 0;
    background: #0c1220;
    color: #e2e8f0;
    font-family: var(--mono);
    font-size: 12.5px;
    line-height: 1.56;
    padding: 16px 18px;
    min-height: 340px;
    max-height: 460px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .unk-ln.ln-cmd { color: #93c5fd; font-weight: 600; }
  .unk-ln.ln-comment { color: #94a3b8; }
  .unk-ln.ln-ok { color: #34d399; }
  .unk-ln.ln-err { color: #fca5a5; }

  .unk-term-input-row {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #111827;
    border-top: 1px solid #1f2937;
    padding: 10px 14px;
  }
  .unk-prompt {
    font-family: var(--mono);
    font-size: 12.5px;
    color: #34d399;
    white-space: nowrap;
  }
  .unk-prompt-input {
    flex: 1 1 auto;
    min-width: 0;
    background: transparent !important;
    border: none !important;
    color: #f8fafc !important;
    font-family: var(--mono) !important;
    font-size: 13px !important;
    padding: 4px 2px !important;
    box-shadow: none !important;
  }
  .unk-prompt-input:focus { outline: none; }
  .unk-run-btn {
    padding: 6px 12px;
    border-radius: 5px;
    border: 1px solid #334155;
    background: #1e293b;
    color: #f8fafc;
    font-family: var(--sans);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }
  .unk-run-btn:hover { border-color: #60a5fa; color: #ffffff; }

  /* Quick impots-calc Builder */
  .unk-builder {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 14px 16px;
  }
  .unk-builder-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 10px;
  }
  .unk-builder-head strong {
    font-size: 0.88rem;
    color: var(--text);
  }
  .unk-builder-head code {
    font-family: var(--mono);
    font-size: 0.75rem;
    color: var(--blue);
    background: var(--surface-2);
    padding: 2px 7px;
    border-radius: 4px;
  }
  .unk-builder-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 10px;
  }
  .unk-b-field {
    flex: 1 1 180px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .unk-b-amt {
    flex: 0 1 140px;
  }
  .unk-b-field span {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--muted);
  }
  .unk-b-field select,
  .unk-b-field input {
    min-height: 38px;
    font-size: 0.86rem;
    width: 100%;
  }
  .unk-b-go {
    min-height: 38px;
    padding: 8px 16px;
    flex-shrink: 0;
  }

  .unk-foot-meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: var(--text-xs);
  }

  /* Side Inspector Cards */
  .unk-side {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
  .unk-side-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 14px 14px 12px;
  }
  .unk-side-head {
    margin-bottom: 10px;
  }
  .unk-side-head h3 {
    margin: 0;
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--text);
  }
  .unk-side-sub {
    display: block;
    font-size: 0.74rem;
    color: var(--muted);
    margin-top: 2px;
  }

  .unk-recipe-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .unk-recipe-btn {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    text-align: left;
    padding: 9px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface-2);
    cursor: pointer;
    transition: border-color 0.14s ease, background 0.14s ease;
  }
  .unk-recipe-btn:hover {
    border-color: var(--blue);
    background: var(--surface);
  }
  .unk-recipe-title {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--text);
    line-height: 1.3;
  }
  .unk-recipe-desc {
    font-size: 0.74rem;
    color: var(--text-soft);
    line-height: 1.35;
  }
  .unk-recipe-cmd {
    font-family: var(--mono);
    font-size: 0.69rem;
    color: var(--blue);
    margin-top: 2px;
    overflow-wrap: break-word;
    word-break: normal;
    max-width: 100%;
  }

  .unk-fs-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .unk-fs-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 7px 9px;
    border: 1px solid transparent;
    border-radius: 5px;
    background: transparent;
    text-align: left;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease;
  }
  .unk-fs-item:hover {
    background: var(--surface-2);
    border-color: var(--border);
  }
  .unk-fs-path {
    font-family: var(--mono);
    font-size: 0.74rem;
    color: var(--text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .unk-fs-tag {
    font-family: var(--mono);
    font-size: 0.68rem;
    color: var(--muted);
    flex-shrink: 0;
  }
  .unk-fs-tag.is-live { color: var(--green); font-weight: 700; }
  .unk-fs-tag.is-locked { color: var(--amber); }

  @media (max-width: 640px) {
    .unk-prompt { display: none; }
    .unk-term-out { min-height: 260px; font-size: 12px; padding: 12px; }
    .unk-b-amt { flex: 1 1 120px; }
    .unk-b-go { width: 100%; justify-content: center; }
  }
</style>
