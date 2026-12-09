<script lang="ts">
  import type { Locale } from '../i18n/translations';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  const ENDPOINTS = [
    { path: '/api/france-2026.json', descFr: 'Paramètres fiscaux France 2026 (LF + LFSS 2026)', descEn: '2026 French statutory tax parameters (LF + LFSS 2026)' },
    { path: '/api/treaties.json', descFr: '15 conventions fiscales bilatérales prouvées en Lean 4', descEn: '15 flagship French bilateral tax treaties (Lean 4)' },
    { path: '/api/lean-proofs.json', descFr: 'Registre des 100 pays prouvés + URLs lois officielles', descEn: '100-country Lean 4 registry + official statutory URLs' },
    { path: '/api/world-summary.json', descFr: '211 pays (Banque Mondiale) + 100 modèles fiscaux détaillés', descEn: '211 World Bank countries + 100 detailed tax models' },
    { path: '/api/all-proofs.json', descFr: 'Catalogue complet des 455 théorèmes Lean 4 (0 sorry)', descEn: 'Complete catalog of all 455 Lean 4 theorems (0 sorry)' },
    { path: '/api/citation-graph.json', descFr: 'Graphe des 13 050 renvois des 7 codes fiscaux', descEn: '13,050-edge 7-code French tax citation graph' },
    { path: '/api/openapi.json', descFr: 'Spécification OpenAPI 3.1.0', descEn: 'OpenAPI 3.1.0 specification' },
  ];

  const WIDGETS = [
    { path: '/embed/monde/', labelFr: 'Globe fiscal 3D (211 pays)', labelEn: '3D World Tax Globe (211 countries)' },
    { path: '/embed/reforme/', labelFr: 'Bac à sable Réforme Fiscale', labelEn: 'Tax Reform Sandbox' },
    { path: '/embed/traites/', labelFr: '15 Conventions Bilatérales', labelEn: '15 Bilateral Tax Treaties' },
    { path: '/embed/entreprises/', labelFr: '12 Hubs Sociétés & Holdings', labelEn: '12 Founder & Holding Hubs' },
  ];

  let selectedApi = $state<string>('/api/treaties.json');
  let liveJson = $state<string>('');
  let loading = $state<boolean>(false);
  let selectedWidget = $state<string>('/embed/monde/');
  let widgetHeight = $state<number>(660);
  let copiedKey = $state<string>('');

  let embedSnippet = $derived(
    `<iframe src="https://impots.dev${selectedWidget}" width="100%" height="${widgetHeight}" style="border:1px solid #e2e5ec;border-radius:10px;" loading="lazy" title="impots.dev"></iframe>`,
  );

  let curlSnippet = $derived(`curl -s https://impots.dev${selectedApi} | jq .`);
  let jsSnippet = $derived(
    `const res = await fetch('https://impots.dev${selectedApi}');\nconst data = await res.json();\nconsole.log(data);`,
  );

  async function testEndpoint(path: string) {
    selectedApi = path;
    loading = true;
    try {
      const r = await fetch(path);
      const data = await r.json();
      const pretty = JSON.stringify(data, null, 2);
      liveJson = pretty.length > 2600 ? pretty.slice(0, 2600) + '\n  // … (truncated preview)' : pretty;
    } catch {
      liveJson = '// Preview unavailable in offline mode';
    } finally {
      loading = false;
    }
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copiedKey = key;
      setTimeout(() => (copiedKey = ''), 2200);
    } catch {}
  }
</script>

<div class="dv-wrap">
  <!-- Open-Data CORS JSON API Playground -->
  <section class="dv-panel">
    <div class="dv-head">
      <div>
        <span class="dv-badge-green">CORS * · OpenAPI 3.1 · MIT · 0 API Key · /llms.txt</span>
        <h2>{L('API Open-Data JSON (accès direct sans clé)', 'Public CORS JSON APIs (Zero Auth, Zero Rate Limit)', 'Offene CORS-JSON-APIs (ohne API-Key)', 'APIs JSON Open-Data (CORS *, sin clave)')}</h2>
      </div>
      <div class="dv-head-links">
        <a href="/api/openapi.json" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">OpenAPI 3.1 ↗</a>
        <a href="/llms.txt" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">/llms.txt ↗</a>
      </div>
    </div>

    <div class="dv-api-grid">
      {#each ENDPOINTS as ep}
        <button
          type="button"
          class="dv-api-card {selectedApi === ep.path ? 'is-active' : ''}"
          onclick={() => testEndpoint(ep.path)}
        >
          <code>GET {ep.path}</code>
          <span>{lang === 'en' ? ep.descEn : ep.descFr}</span>
        </button>
      {/each}
    </div>

    <div class="dv-snippets">
      <div class="dv-snip-box">
        <div class="dv-snip-top">
          <strong>cURL</strong>
          <button type="button" class="pill" onclick={() => copyText('curl', curlSnippet)}>
            {copiedKey === 'curl' ? '✓' : L('Copier', 'Copy', 'Kopieren', 'Copiar')}
          </button>
        </div>
        <pre><code>{curlSnippet}</code></pre>
      </div>

      <div class="dv-snip-box">
        <div class="dv-snip-top">
          <strong>JavaScript / TypeScript</strong>
          <button type="button" class="pill" onclick={() => copyText('js', jsSnippet)}>
            {copiedKey === 'js' ? '✓' : L('Copier', 'Copy', 'Kopieren', 'Copiar')}
          </button>
        </div>
        <pre><code>{jsSnippet}</code></pre>
      </div>
    </div>

    {#if loading || liveJson}
      <div class="dv-preview">
        <div class="dv-snip-top">
          <strong>{L('Réponse en direct', 'Live JSON Response', 'Live-Antwort', 'Respuesta JSON en vivo')}: <code>{selectedApi}</code></strong>
          <a href={selectedApi} target="_blank" rel="noopener noreferrer">{L('Ouvrir JSON brut ↗', 'Open raw JSON ↗', 'Roh-JSON öffnen ↗', 'Abrir JSON ↗')}</a>
        </div>
        <pre><code>{loading ? 'Loading…' : liveJson}</code></pre>
      </div>
    {/if}
  </section>

  <!-- Interactive Chromeless Iframe Widget Builder -->
  <section class="dv-panel">
    <h2>{L('Constructeur de widgets intégrables (iframe — médias, blogs, Substack)', 'Chromeless Embed Widget Builder (Media, Blogs & Research)', 'Einbettbare Widgets (iframe-Konfigurator)', 'Constructor de widgets incrustables (iframe)')}</h2>
    <p class="dv-sub">
      {L(
        'Tous les widgets sous /embed/* exposent l’en-tête CSP frame-ancestors * sans cookie ni traceur.',
        'All /embed/* routes serve frame-ancestors * CSP headers with zero cookies and zero third-party trackers.',
        'Alle /embed/*-Routen erlauben Einbettung via frame-ancestors * ohne Cookies oder Tracker.',
        'Todas las rutas /embed/* admiten iframe con frame-ancestors *, sin cookies ni rastreadores.',
      )}
    </p>

    <div class="dv-widget-controls">
      <div class="dv-pills">
        {#each WIDGETS as w}
          <button type="button" class="pill {selectedWidget === w.path ? 'active' : ''}" onclick={() => (selectedWidget = w.path)}>
            {lang === 'en' ? w.labelEn : w.labelFr}
          </button>
        {/each}
      </div>

      <label class="dv-height">
        <span>{L('Hauteur', 'Height', 'Höhe', 'Altura')}: <strong>{widgetHeight}px</strong></span>
        <input type="range" min="480" max="960" step="20" bind:value={widgetHeight} />
      </label>
    </div>

    <div class="dv-snip-box">
      <div class="dv-snip-top">
        <strong>HTML <code>&lt;iframe&gt;</code></strong>
        <button type="button" class="btn btn-primary" onclick={() => copyText('embed', embedSnippet)}>
          {copiedKey === 'embed' ? L('✓ Code copié !', '✓ Code copied!', '✓ Kopiert!', '✓ ¡Copiado!') : L('Copier le code HTML', 'Copy HTML Snippet', 'HTML kopieren', 'Copiar HTML')}
        </button>
      </div>
      <pre><code>{embedSnippet}</code></pre>
    </div>
  </section>
</div>

<style>
  .dv-wrap { display: flex; flex-direction: column; gap: 18px; }
  .dv-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .dv-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .dv-badge-green {
    display: inline-block;
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 3px 8px;
    border-radius: 4px;
    margin-bottom: 6px;
  }
  .dv-panel h2 { margin: 0 0 6px; font-size: 1.22rem; }
  .dv-sub { margin: 0 0 14px; font-size: 0.84rem; color: var(--text-soft); }
  .dv-head-links { display: flex; flex-wrap: wrap; gap: 8px; }

  .dv-api-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 9px;
    margin-bottom: 14px;
  }
  .dv-api-card {
    text-align: left;
    padding: 11px 13px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
    color: var(--text);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .dv-api-card.is-active { border-color: var(--blue); background: rgba(0, 0, 145, 0.05); }
  .dv-api-card code { font-family: var(--mono); font-size: 0.76rem; color: var(--blue); font-weight: 700; }
  .dv-api-card span { font-size: 0.74rem; color: var(--text-soft); }

  .dv-snippets {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
    gap: 10px;
    margin-bottom: 12px;
  }
  .dv-snip-box,
  .dv-preview {
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .dv-snip-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
    font-size: 0.8rem;
  }
  .dv-snip-top a { font-family: var(--mono); font-size: 0.74rem; color: var(--blue); font-weight: 600; text-decoration: none; }
  .dv-snip-box pre,
  .dv-preview pre {
    margin: 0;
    padding: 10px 12px;
    border-radius: 6px;
    background: var(--surface);
    border: 1px solid var(--border);
    overflow-x: auto;
    font-family: var(--mono);
    font-size: 0.76rem;
    color: var(--text);
    line-height: 1.5;
  }
  .dv-snip-box pre code,
  .dv-preview pre code {
    background: transparent !important;
    color: inherit !important;
    padding: 0 !important;
    border: none !important;
  }
  .dv-preview pre { max-height: 300px; overflow-y: auto; }

  .dv-widget-controls {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
  }
  .dv-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .dv-height { display: inline-flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--text-soft); }
  .dv-height input { accent-color: var(--blue); }
</style>
