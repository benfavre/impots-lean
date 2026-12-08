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
      bootBtn: 'Démarrer Linux 7.x (unkernel.dev · Wasm)',
      booting: 'Démarrage du noyau Linux 7.x…',
      stopBtn: 'Arrêter la VM',
      clearBtn: 'Effacer',
      fallbackBtn: 'Mode CLI direct (sans Wasm)',
      cmdPlaceholder: 'Tapez une commande Linux (ex: uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Exécuter',
      statusIdle: 'Prêt — noyau non chargé (13 Mo Wasm, 0 serveur)',
      statusRunning: 'Linux 7.x actif dans le navigateur (air-gapped)',
      statusFallback: 'Mode CLI JS local actif',
      capCoi: 'Cross-Origin Isolated',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Coffre Post-Quantique',
      pqLocked: 'Verrouillé (ouvrir /profile/)',
      pqUnlocked: 'Monté en RAM → /impots/profile.json',
      pqAbsent: 'Aucun coffre local',
      presetsLbl: 'Scripts d’audit :',
      jspiHint: 'WebAssembly JSPI requis pour le noyau Linux 7.x complet (Chrome/Edge 137+, Firefox 153+, Safari 27+). Le mode CLI direct fonctionne sur tous les navigateurs.',
      poweredBy: 'Propulsé par unkernel.dev (noyau Linux 7.x en WebAssembly · exécution 100 % locale sans réseau)',
      profileLink: 'Gérer mon profil Post-Quantique →',
    },
    en: {
      bootBtn: 'Boot Linux 7.x (unkernel.dev · Wasm)',
      booting: 'Booting Linux 7.x kernel…',
      stopBtn: 'Halt VM',
      clearBtn: 'Clear',
      fallbackBtn: 'Direct CLI mode (no Wasm)',
      cmdPlaceholder: 'Type a Linux command (e.g. uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Run',
      statusIdle: 'Idle — kernel not loaded yet (13 MB Wasm, zero server)',
      statusRunning: 'Linux 7.x live in browser (air-gapped, no network)',
      statusFallback: 'Local JS CLI mode active',
      capCoi: 'Cross-Origin Isolated',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Post-Quantum Vault',
      pqLocked: 'Locked (unlock on /profile/)',
      pqUnlocked: 'Mounted in RAM → /impots/profile.json',
      pqAbsent: 'No local vault yet',
      presetsLbl: 'Audit scripts:',
      jspiHint: 'WebAssembly JSPI is required for the full Linux 7.x Wasm kernel (Chrome/Edge 137+, Firefox 153+, Safari 27+). Direct CLI mode works in every browser.',
      poweredBy: 'Powered by unkernel.dev (real Linux 7.x kernel in WebAssembly · 100% air-gapped local execution)',
      profileLink: 'Manage Post-Quantum Profile →',
    },
    de: {
      bootBtn: 'Linux 7.x starten (unkernel.dev · Wasm)',
      booting: 'Linux 7.x Kernel startet…',
      stopBtn: 'VM anhalten',
      clearBtn: 'Leeren',
      fallbackBtn: 'Direkter CLI-Modus',
      cmdPlaceholder: 'Linux-Befehl eingeben (z. B. uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Ausführen',
      statusIdle: 'Bereit — Kernel noch nicht geladen (13 MB Wasm)',
      statusRunning: 'Linux 7.x aktiv im Browser (air-gapped)',
      statusFallback: 'Lokaler JS-CLI-Modus aktiv',
      capCoi: 'Cross-Origin Isolated',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Post-Quanten-Tresor',
      pqLocked: 'Gesperrt (/profile/)',
      pqUnlocked: 'Im RAM gemountet → /impots/profile.json',
      pqAbsent: 'Kein lokaler Tresor',
      presetsLbl: 'Audit-Skripte:',
      jspiHint: 'WebAssembly JSPI erforderlich für Linux 7.x in Wasm (Chrome/Edge 137+, Firefox 153+, Safari 27+). Direkter CLI-Modus funktioniert überall.',
      poweredBy: 'Betrieben mit unkernel.dev (echter Linux-7.x-Kernel in WebAssembly · 100 % lokal)',
      profileLink: 'Post-Quanten-Profil verwalten →',
    },
    es: {
      bootBtn: 'Iniciar Linux 7.x (unkernel.dev · Wasm)',
      booting: 'Iniciando núcleo Linux 7.x…',
      stopBtn: 'Detener VM',
      clearBtn: 'Limpiar',
      fallbackBtn: 'Modo CLI directo',
      cmdPlaceholder: 'Escribe un comando Linux (ej: uname -a, ls /impots, impots-calc salaire 65629)…',
      runBtn: 'Ejecutar',
      statusIdle: 'Listo — núcleo sin cargar (13 MB Wasm, 0 servidor)',
      statusRunning: 'Linux 7.x activo en el navegador (air-gapped)',
      statusFallback: 'Modo CLI JS local activo',
      capCoi: 'Cross-Origin Isolated',
      capSab: 'SharedArrayBuffer',
      capJspi: 'WebAssembly JSPI',
      capPq: 'Bóveda Post-Cuántica',
      pqLocked: 'Bloqueada (abrir /profile/)',
      pqUnlocked: 'Montada en RAM → /impots/profile.json',
      pqAbsent: 'Sin bóveda local',
      presetsLbl: 'Scripts de auditoría:',
      jspiHint: 'WebAssembly JSPI es necesario para el núcleo Linux 7.x en Wasm (Chrome/Edge 137+, Firefox 153+, Safari 27+). El modo CLI directo funciona en cualquier navegador.',
      poweredBy: 'Impulsado por unkernel.dev (núcleo Linux 7.x real en WebAssembly · 100 % local)',
      profileLink: 'Gestionar perfil Post-Cuántico →',
    },
  };
  let t = $derived(copy[lang]);

  let hasCoi = $state(false);
  let hasSab = $state(false);
  let hasJspi = $state(false);
  let vmState = $state<'idle' | 'booting' | 'running' | 'fallback' | 'error'>('idle');
  let bootPhase = $state('');
  let bootMs = $state<number | null>(null);
  let errorMsg = $state('');
  let cmdInput = $state('');
  let runningCmd = $state(false);
  let terminalLines = $state<string[]>([
    '# impots.dev × unkernel.dev — Real Linux 7.x Kernel in WebAssembly (air-gapped)',
    '# Click "Boot Linux 7.x" to launch a zero-network Linux sandbox with /impots/ mounted via 9p.',
    '# Built-in guest commands: impots-calc | impots-audit | impots-pq | busybox (grep, awk, sha256sum)',
  ]);
  let cmdHistory = $state<string[]>([]);
  let histIdx = $state(-1);

  let vault = $state<PQVaultRecord | null>(null);
  let unlockedProfile = $state<FiscalProfile2026 | null>(null);

  let vmRef: any = null;
  let memFsRef: any = null;
  let termBoxEl = $state<HTMLPreElement | null>(null);
  let unsubProfile: (() => void) | null = null;

  const presets = [
    { label: 'uname -a && ls -la /impots', cmd: 'uname -a && ls -la /impots /impots/lean' },
    { label: 'Falaise RGDU 3×SMIC (+1 313 €)', cmd: 'impots-calc salaire 65628 && impots-calc salaire 65629' },
    { label: 'CDHR 101,1 % (310 k€)', cmd: 'impots-calc cdhr 310000' },
    { label: 'Théorèmes Lean 4 (/impots/lean)', cmd: 'grep -h "^theorem " /impots/lean/*.lean' },
    { label: 'Radar 2027-01-01', cmd: 'impots-audit sunset' },
    { label: 'Vérifier Coffre PQ (ML-DSA-87)', cmd: 'impots-pq verify' },
    { label: 'Calculer mon Profil PQ', cmd: 'impots-calc profile' },
  ];

  function stripAnsi(s: string): string {
    return s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
  }

  function appendLog(text: string) {
    const clean = stripAnsi(text);
    const lines = clean.split('\n');
    terminalLines = [...terminalLines.slice(-400), ...lines];
    setTimeout(() => {
      if (termBoxEl) termBoxEl.scrollTop = termBoxEl.scrollHeight;
    }, 10);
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

      mem.writeFile('/README.txt', [
        'impots.dev × unkernel.dev — Verifiable Air-Gapped Linux 7.x Fiscal Sandbox',
        `Lean ${ov.lean_version} · ${ov.lean_proofs_total} theorems · 0 sorry · ${ov.tax_domains} domains`,
        '',
        'Commands on PATH (/run/kw/bin):',
        '  impots-calc <domain> [args...]   (salaire, ir, cdhr, niches, ifi, dmto, pfu, is, cfe, per, bspce, malus, ts, profile)',
        '  impots-audit [summary|defects|sunset|css]',
        '  impots-pq [status|verify]',
        '',
      ].join('\n'));
      mem.writeFile('/overview.json', JSON.stringify(ov, null, 2) + '\n');

      // Fetch key Lean 4 proof sources from same-origin /lean/ and mount inside Linux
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

      bootPhase = 'compiling & booting Linux 7.x Wasm…';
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
      appendLog('[hint] Switching to Direct JS CLI mode still lets you run impots-calc, impots-audit, and impots-pq.');
    }
  }

  function startFallbackCli() {
    vmState = 'fallback';
    errorMsg = '';
    appendLog('\n[cli-fallback] Direct JS CLI active (no Wasm required). Try: impots-calc salaire 65629');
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

    // Direct CLI fallback (works even before booting Wasm or without JSPI)
    const parts = cmd.split('&&').map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      const tokens = part.split(/\s+/);
      const bin = tokens[0];
      const args = tokens.slice(1);
      if (bin === 'impots-calc') appendLog(runImpotsCalc(args, hostState).trimEnd());
      else if (bin === 'impots-audit') appendLog(runImpotsAudit(args).trimEnd());
      else if (bin === 'impots-pq') appendLog(runImpotsPq(args, hostState).trimEnd());
      else if (bin === 'clear') terminalLines = [];
      else appendLog(`Command '${bin}' requires the Linux 7.x Wasm kernel — click "${t.bootBtn}" above (or run impots-calc / impots-audit / impots-pq).`);
    }
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(cmdInput);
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
  <!-- Capability & Security Telemetry Strip -->
  <div class="unk-cap-grid">
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capCoi}</span>
      <span class="unk-cap-val {hasCoi ? 'is-good' : 'is-warn'}">{hasCoi ? 'COOP + COEP ✓' : 'HTTP/Off'}</span>
    </div>
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capSab}</span>
      <span class="unk-cap-val {hasSab ? 'is-good' : 'is-warn'}">{hasSab ? 'Available ✓' : 'Unavailable'}</span>
    </div>
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capJspi}</span>
      <span class="unk-cap-val {hasJspi ? 'is-good' : 'is-warn'}">{hasJspi ? 'Suspending ✓' : 'Fallback CLI'}</span>
    </div>
    <div class="unk-cap">
      <span class="unk-cap-lbl">{t.capPq}</span>
      <span class="unk-cap-val {unlockedProfile ? 'is-good' : ''}">
        {unlockedProfile ? t.pqUnlocked : vault ? t.pqLocked : t.pqAbsent}
      </span>
    </div>
  </div>

  <!-- Control Toolbar -->
  <div class="unk-toolbar">
    <div class="unk-toolbar-left">
      {#if vmState === 'idle' || vmState === 'error' || vmState === 'fallback'}
        <button type="button" class="btn btn-primary" onclick={bootUnkernel} disabled={!hasJspi && false}>
          {t.bootBtn}
        </button>
        {#if vmState !== 'fallback'}
          <button type="button" class="btn btn-ghost" onclick={startFallbackCli}>
            {t.fallbackBtn}
          </button>
        {/if}
      {:else if vmState === 'booting'}
        <button type="button" class="btn btn-primary" disabled>{t.booting} ({bootPhase})</button>
      {:else}
        <button type="button" class="btn btn-ghost" onclick={stopVm}>{t.stopBtn}</button>
      {/if}
      <button type="button" class="btn btn-ghost" onclick={() => (terminalLines = [])}>{t.clearBtn}</button>
    </div>
    <div class="unk-toolbar-right">
      <span class="status-inline {vmState === 'running' ? 'tone-green' : vmState === 'error' ? 'tone-red' : ''}">
        <span class="status-dot {vmState === 'running' ? 'dot-green' : vmState === 'error' ? 'dot-red' : 'dot-blue'}" aria-hidden="true"></span>
        {#if vmState === 'running'}
          {t.statusRunning}{bootMs !== null ? ` · ${bootMs} ms` : ''}
        {:else if vmState === 'fallback'}
          {t.statusFallback}
        {:else}
          {t.statusIdle}
        {/if}
      </span>
    </div>
  </div>

  {#if !hasJspi}
    <p class="notice-banner" style="margin:12px 0;">{t.jspiHint}</p>
  {/if}

  <!-- Preset Audit Scripts -->
  <div class="sim-presets" style="margin:12px 0;">
    <span class="sim-presets-lbl">{t.presetsLbl}</span>
    {#each presets as p}
      <button
        type="button"
        class="pill"
        onclick={async () => {
          if (vmState === 'idle') {
            if (hasJspi) await bootUnkernel();
            else startFallbackCli();
          }
          await executeCommand(p.cmd);
        }}
      >
        {p.label}
      </button>
    {/each}
  </div>

  <!-- Interactive Terminal -->
  <div class="proof-terminal">
    <div class="term-bar">
      <span class="term-dots" aria-hidden="true">
        <span style="background:#ef4444"></span>
        <span style="background:#f59e0b"></span>
        <span style="background:#10b981"></span>
      </span>
      <span>root@impots-unkernel · Linux 7.x Wasm (9p:/impots · no-net)</span>
      <a href="https://unkernel.dev/" target="_blank" rel="noopener noreferrer" style="color:#93c5fd; font-size:11px;">unkernel.dev ↗</a>
    </div>
    <pre class="unk-term-out" bind:this={termBoxEl}>{terminalLines.join('\n')}</pre>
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
      <button type="button" class="copy-btn" onclick={() => executeCommand(cmdInput)} disabled={runningCmd}>
        {runningCmd ? '…' : t.runBtn}
      </button>
    </div>
  </div>

  <div class="unk-foot-meta">
    <span class="muted">{t.poweredBy}</span>
    <a href={localePath(lang, '/profile')} class="section-link">{t.profileLink}</a>
  </div>
</section>

<style>
  .unk-shell { margin-top: 18px; }
  .unk-cap-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    margin-bottom: 18px;
  }
  .unk-cap {
    padding: 12px 14px;
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .unk-cap:last-child { border-right: none; }
  .unk-cap-lbl {
    font-size: var(--text-2xs);
    font-family: var(--mono);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .unk-cap-val {
    font-size: var(--text-xs);
    font-family: var(--mono);
    font-weight: 600;
    color: var(--ink);
  }
  .unk-cap-val.is-good { color: var(--green); }
  .unk-cap-val.is-warn { color: var(--amber); }

  .unk-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .unk-toolbar-left {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .unk-term-out {
    margin: 0;
    border: none;
    border-radius: 0;
    background: #0b1120;
    color: #e2e8f0;
    font-family: var(--mono);
    font-size: 12.5px;
    line-height: 1.55;
    padding: 16px 18px;
    min-height: 320px;
    max-height: 460px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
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
  .unk-foot-meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
    font-size: var(--text-xs);
  }
</style>
