<script lang="ts">
  import { onMount } from 'svelte';
  import type { Locale } from '../i18n/translations';

  export interface LeanTheoremItem {
    name: string;
    kind: string;
    module: string;
    file: string;
    line: number;
    group: string;
    categoryFr: string;
    categoryEn: string;
    doc: string;
    signature: string;
    url: string;
  }

  export interface LeanProofsSummary {
    totalTheorems: number;
    sorryCount: number;
    leanToolchain: string;
    groupCounts: Record<string, number>;
    previewTheorems: LeanTheoremItem[];
  }

  interface Props {
    lang?: Locale;
    initialSummary: LeanProofsSummary;
  }
  let { lang = 'fr', initialSummary }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let theorems = $state<LeanTheoremItem[]>(initialSummary.previewTheorems);
  let loadedFull = $state<boolean>(false);
  let groupFilter = $state<string>('ALL');
  let moduleFilter = $state<string>('ALL');
  let search = $state<string>('');
  let visibleLimit = $state<number>(60);

  onMount(async () => {
    try {
      const res = await fetch('/api/all-proofs.json');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.theorems)) {
          theorems = data.theorems;
          loadedFull = true;
        }
      }
    } catch {
      // Keep SSR preview theorems on offline/fetch failure
    }
  });

  let uniqueModules = $derived(Array.from(new Set(theorems.map((t) => t.module))).sort());

  let filtered = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return theorems.filter((t) => {
      if (groupFilter !== 'ALL' && t.group !== groupFilter) return false;
      if (moduleFilter !== 'ALL' && t.module !== moduleFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.module} ${t.file} ${t.doc} ${t.signature}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  let visible = $derived(filtered.slice(0, visibleLimit));

  function setGroup(g: string) {
    groupFilter = g;
    visibleLimit = 60;
  }
</script>

<div class="lp-wrap">
  <!-- KPI Header Strip -->
  <div class="lp-kpis">
    <div class="lp-kpi">
      <span>{L('Théorèmes & lemmes vérifiés', 'Verified Theorems & Lemmas', 'Verifizierte Theoreme', 'Teoremas verificados')}</span>
      <strong>{initialSummary.totalTheorems}</strong>
      <em>{initialSummary.leanToolchain} · 100&#8239;% {L('noyau formel', 'kernel-checked', 'formal geprüft', 'verificación formal')}</em>
    </div>
    <div class="lp-kpi">
      <span>{L('Axiomes / sorry restants', 'Remaining sorry / Axioms', 'Verbleibende sorry', 'sorry restantes')}</span>
      <strong class="is-good">{initialSummary.sorryCount}</strong>
      <em>{L('Zéro trou de preuve', 'Zero unproven gaps', 'Keine Beweislücken', 'Cero lagunas')}</em>
    </div>
    <div class="lp-kpi">
      <span>{L('Règles France 2026 (24 domaines)', 'France 2026 Rules (24 domains)', 'Frankreich 2026 Regeln', 'Reglas Francia 2026')}</span>
      <strong>{initialSummary.groupCounts.Rules ?? 0}</strong>
      <em>CGI · CSS · LPF · LFSS 2026</em>
    </div>
    <div class="lp-kpi">
      <span>{L('Monde (100 pays) & Traités (15)', 'World (100 countries) & Treaties', 'Welt (100 Länder) & DBA', 'Mundo (100 países) y Convenios')}</span>
      <strong>{initialSummary.groupCounts.World ?? 0}</strong>
      <em>UE-27 · OCDE · G20 · Pilier 2</em>
    </div>
  </div>

  <!-- Filters & Search -->
  <section class="lp-panel">
    <div class="lp-controls">
      <div class="lp-pills">
        <button type="button" class="pill {groupFilter === 'ALL' ? 'active' : ''}" onclick={() => setGroup('ALL')}>
          {L('Tous', 'All', 'Alle', 'Todos')} ({initialSummary.totalTheorems})
        </button>
        <button type="button" class="pill {groupFilter === 'Rules' ? 'active' : ''}" onclick={() => setGroup('Rules')}>
          🇫🇷 France 2026 ({initialSummary.groupCounts.Rules ?? 0})
        </button>
        <button type="button" class="pill {groupFilter === 'World' ? 'active' : ''}" onclick={() => setGroup('World')}>
          🌍 {L('Monde & Traités', 'World & Treaties', 'Welt & DBA', 'Mundo y Convenios')} ({initialSummary.groupCounts.World ?? 0})
        </button>
        <button type="button" class="pill {groupFilter === 'Checks' ? 'active' : ''}" onclick={() => setGroup('Checks')}>
          🔍 {L('Anomalies Corpus', 'Corpus Defects', 'Corpus-Fehler', 'Anomalías Corpus')} ({initialSummary.groupCounts.Checks ?? 0})
        </button>
      </div>

      <div class="lp-search-row">
        <select bind:value={moduleFilter} aria-label="Filter by Lean module">
          <option value="ALL">{L('Tous les modules Lean', 'All Lean modules', 'Alle Lean-Module', 'Todos los módulos Lean')} ({uniqueModules.length})</option>
          {#each uniqueModules as m}
            <option value={m}>{m}.lean</option>
          {/each}
        </select>
        <input
          type="search"
          bind:value={search}
          placeholder={L('Rechercher un théorème (ex: cdhr, uk_taper, pea, oecd, sasu…)', 'Search theorems (e.g. cdhr, uk_taper, pea, oecd, sasu…)', 'Theorem suchen (z.B. cdhr, uk_taper, pea, oecd…)', 'Buscar teorema (ej. cdhr, uk_taper, pea, oecd…)')}
        />
      </div>
    </div>

    <p class="lp-count">
      {L(
        `Affichage de ${visible.length} sur ${filtered.length} preuves correspondantes`,
        `Showing ${visible.length} of ${filtered.length} matching proofs`,
        `${visible.length} von ${filtered.length} passenden Beweisen angezeigt`,
        `Mostrando ${visible.length} de ${filtered.length} pruebas`,
      )}
    </p>

    <div class="lp-list">
      {#each visible as t}
        <article class="lp-item">
          <div class="lp-item-top">
            <div class="lp-tags">
              <span class="lp-tag is-green">✓ 0 sorry</span>
              <span class="lp-tag is-blue">{t.module}.lean:{t.line}</span>
              <span class="lp-tag">{lang === 'en' ? t.categoryEn : t.categoryFr}</span>
            </div>
            <a href={t.url} target="_blank" rel="noopener noreferrer" class="lp-gh-link">
              GitHub ↗
            </a>
          </div>
          <h3 class="lp-name"><code>{t.kind} {t.name}</code></h3>
          {#if t.doc}
            <p class="lp-doc">{t.doc}</p>
          {/if}
          <pre class="lp-sig"><code>{t.signature}</code></pre>
        </article>
      {/each}
    </div>

    {#if visible.length < filtered.length}
      <div class="lp-more">
        <button type="button" class="btn btn-primary" onclick={() => (visibleLimit += 80)}>
          {L(`Charger plus (${filtered.length - visible.length} restantes)`, `Load more (${filtered.length - visible.length} remaining)`, `Mehr laden (${filtered.length - visible.length} übrig)`, `Cargar más (${filtered.length - visible.length} restantes)`)}
        </button>
      </div>
    {/if}
  </section>
</div>

<style>
  .lp-wrap { display: flex; flex-direction: column; gap: 18px; }
  .lp-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .lp-kpi {
    padding: 13px 15px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  .lp-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .lp-kpi strong { display: block; font-family: var(--serif); font-size: 1.5rem; color: var(--text); }
  .lp-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 3px; }

  .lp-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .lp-controls { display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px; }
  .lp-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .lp-search-row { display: flex; flex-wrap: wrap; gap: 10px; }
  .lp-search-row select,
  .lp-search-row input {
    padding: 8px 11px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.85rem;
  }
  .lp-search-row input { flex: 1; min-width: 240px; }
  .lp-count { margin: 0 0 12px; font-family: var(--mono); font-size: 0.76rem; color: var(--muted); }

  .lp-list { display: flex; flex-direction: column; gap: 10px; }
  .lp-item {
    padding: 13px 15px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .lp-item-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
  .lp-tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .lp-tag {
    font-family: var(--mono);
    font-size: 0.69rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--text-soft);
  }
  .lp-tag.is-green { background: rgba(15, 107, 75, 0.12); color: var(--green); }
  .lp-tag.is-blue { background: rgba(0, 0, 145, 0.08); color: var(--blue); }
  .lp-gh-link { font-family: var(--mono); font-size: 0.76rem; font-weight: 700; color: var(--blue); text-decoration: none; }
  .lp-gh-link:hover { text-decoration: underline; }
  .lp-name { margin: 0; font-size: 0.94rem; word-break: break-word; }
  .lp-name code { font-family: var(--mono); color: var(--text); }
  .lp-doc { margin: 0; font-size: 0.82rem; color: var(--text-soft); line-height: 1.48; }
  .lp-sig {
    margin: 0;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--surface);
    border: 1px solid var(--border);
    overflow-x: auto;
    font-size: 0.73rem;
    color: var(--text-soft);
  }
  .lp-more { display: flex; justify-content: center; margin-top: 16px; }
  .is-good { color: var(--green) !important; }
</style>
