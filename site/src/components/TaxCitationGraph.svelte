<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtNum, localePath, type Locale } from '../i18n/translations';

  export interface GraphBrokenEdge {
    target: string;
    kind: string;
    fix?: string;
    law?: string;
  }

  export interface GraphNode {
    id: string;
    article: string;
    inCount: number;
    outCount: number;
    brokenCount: number;
    inSample: string[];
    outSample: string[];
    broken: GraphBrokenEdge[];
  }

  export interface GraphInitialSummary {
    totalNodesInCorpus: number;
    totalEdgesInCorpus: number;
    indexedNodes: number;
    totalBroken: number;
    initialNode: GraphNode;
  }

  interface Props {
    lang?: Locale;
    initialSummary: GraphInitialSummary;
  }
  let { lang = 'fr', initialSummary }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let nodes = $state<GraphNode[]>([initialSummary.initialNode]);
  let selectedId = $state<string>(initialSummary.initialNode.id);
  let search = $state<string>('');
  let onlyBroken = $state<boolean>(false);

  onMount(async () => {
    try {
      const res = await fetch('/api/citation-graph.json');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.nodes) && data.nodes.length > 0) {
          nodes = data.nodes;
        }
      }
    } catch {
      // Keep SSR initial node if offline
    }
  });

  let nodeMap = $derived(new Map<string, GraphNode>(nodes.map((n) => [n.id, n])));

  const QUICK_HUBS = [
    'CGI:197',
    'CGI:200-0 A',
    'CGI:224',
    'CGI:167 bis',
    'CGI:150 VC',
    'CGI:219',
    'CGI:964',
    'CGI:1727',
    'CGI:1640',
    'CGI:793',
  ];

  let activeNode = $derived(nodeMap.get(selectedId) ?? nodes[0]);

  let filteredNodes = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return nodes
      .filter((n) => {
        if (onlyBroken && n.brokenCount === 0) return false;
        if (q && !n.id.toLowerCase().includes(q) && !n.article.toLowerCase().includes(q)) return false;
        return true;
      })
      .slice(0, 48);
  });

  // Compute radial SVG coordinates for ego network around activeNode
  let svgGraph = $derived.by(() => {
    const cx = 420;
    const cy = 225;
    const inNodes = activeNode.inSample.slice(0, 10);
    const outNodes = activeNode.outSample.slice(0, 10);
    const brokenNodes = activeNode.broken.slice(0, 6);

    const placeArc = (items: string[], startDeg: number, endDeg: number, rX: number, rY: number) => {
      const count = items.length;
      return items.map((id, i) => {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const rad = ((startDeg + t * (endDeg - startDeg)) * Math.PI) / 180;
        return {
          id,
          x: Math.round(cx + Math.cos(rad) * rX),
          y: Math.round(cy + Math.sin(rad) * rY),
          clickable: nodeMap.has(id),
        };
      });
    };

    return {
      cx,
      cy,
      inbound: placeArc(inNodes, 128, 232, 295, 175),
      outbound: placeArc(outNodes, -52, 52, 295, 175),
      broken: placeArc(
        brokenNodes.map((b) => b.target),
        62,
        118,
        245,
        185,
      ),
    };
  });

  function selectArticle(id: string) {
    if (nodeMap.has(id)) selectedId = id;
  }

  function legifranceSearchUrl(id: string): string {
    const [code, art] = id.split(':');
    const q = encodeURIComponent(`${code.replace(/_/g, ' ')} article ${art || ''}`);
    return `https://www.legifrance.gouv.fr/search/code?tab_selection=code&searchField=ALL&query=${q}`;
  }
</script>

<div class="cg-wrap">
  <!-- KPI Strip -->
  <div class="cg-kpis">
    <div class="cg-kpi">
      <span>{L('Articles reliés dans le graphe', 'Connected Articles in Graph', 'Verknüpfte Artikel', 'Artículos conectados')}</span>
      <strong>{fmtNum(initialSummary.totalNodesInCorpus, lang)}</strong>
      <em>7 {L('codes fiscaux officiels', 'official French tax codes', 'Steuergesetzbücher', 'códigos fiscales')}</em>
    </div>
    <div class="cg-kpi">
      <span>{L('Renvois opératoires vérifiés (Lean 4)', 'Verified Operative Cross-Refs', 'Verifizierte Querverweise', 'Referencias verificadas')}</span>
      <strong>{fmtNum(initialSummary.totalEdgesInCorpus, lang)}</strong>
      <em>CrossRefs.lean · 100&#8239;% {L('compilé', 'compiled', 'kompiliert', 'compilado')}</em>
    </div>
    <div class="cg-kpi">
      <span>{L('Renvois cassés / abrogés tracés', 'Broken / Repealed Refs Traced', 'Defekte Verweise', 'Referencias rotas')}</span>
      <strong class="is-alert">{initialSummary.totalBroken}</strong>
      <em>{L('En rouge pointillé dans le graphe', 'Highlighted in dashed red', 'Rot gestrichelt markiert', 'En rojo punteado')}</em>
    </div>
    <div class="cg-kpi">
      <span>{L('Hubs majeurs explorables', 'Indexed Major Hubs', 'Indizierte Hubs', 'Nodos explorables')}</span>
      <strong>{initialSummary.indexedNodes}</strong>
      <em>{L('Cliquez un nœud pour pivoter', 'Click any node to pivot', 'Klicken zum Navigieren', 'Haz clic para navegar')}</em>
    </div>
  </div>

  <!-- Search & Flagship Article Picker -->
  <section class="cg-panel">
    <div class="cg-toolbar">
      <div class="cg-pills">
        {#each QUICK_HUBS as hub}
          <button
            type="button"
            class="pill {selectedId === hub ? 'active' : ''}"
            onclick={() => (selectedId = hub)}
          >
            {hub.replace(':', ' ')}
          </button>
        {/each}
      </div>

      <div class="cg-search-row">
        <input
          type="search"
          bind:value={search}
          placeholder={L('Rechercher un article (ex: CGI:197, 224, 1640, LPF…)', 'Search article (e.g. CGI:197, 224, 1640, LPF…)', 'Artikel suchen (z.B. CGI:197, 224…)', 'Buscar artículo (ej. CGI:197, 224…)')}
        />
        <label class="cg-chk">
          <input type="checkbox" bind:checked={onlyBroken} />
          <span>{L('Uniquement articles avec renvois cassés', 'Only articles with broken refs', 'Nur Artikel mit defekten Verweisen', 'Solo con referencias rotas')}</span>
        </label>
      </div>

      {#if search.trim() || onlyBroken}
        <div class="cg-results">
          {#each filteredNodes as n}
            <button
              type="button"
              class="cg-res-chip {selectedId === n.id ? 'is-active' : ''} {n.brokenCount > 0 ? 'has-broken' : ''}"
              onclick={() => (selectedId = n.id)}
            >
              {n.id.replace(':', ' ')}
              <em>{n.inCount}← · →{n.outCount}{n.brokenCount > 0 ? ` · ⚠${n.brokenCount}` : ''}</em>
            </button>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Interactive Radial SVG Citation Graph -->
    <div class="cg-stage">
      <div class="cg-stage-head">
        <div>
          <h2>{activeNode.id.replace(':', ' Art. ')}</h2>
          <span class="cg-meta">
            <span class="dot-in">●</span> {activeNode.inCount} {L('articles citent celui-ci', 'citing articles', 'zitierende Artikel', 'artículos lo citan')} ·
            <span class="dot-out">●</span> {activeNode.outCount} {L('renvois sortants', 'outbound citations', 'ausgehende Verweise', 'referencias salientes')}
            {#if activeNode.brokenCount > 0}
              · <span class="dot-err">●</span> <strong class="is-alert">{activeNode.brokenCount} {L('renvois cassés/abrogés', 'broken/repealed', 'defekt/aufgehoben', 'rotos/derogados')}</strong>
            {/if}
          </span>
        </div>
        <div class="cg-stage-links">
          <a href={legifranceSearchUrl(activeNode.id)} target="_blank" rel="noopener noreferrer" class="btn btn-ghost">Légifrance ↗</a>
          <a href={localePath(lang, '/bugs')} class="btn btn-ghost">{L('Catalogue des bugs →', 'Defect Catalog →', 'Fehlerkatalog →', 'Catálogo de errores →')}</a>
        </div>
      </div>

      <div class="cg-svg-box">
        <svg viewBox="0 0 840 450" role="img" aria-label={`Citation graph around ${activeNode.id}`}>
          <!-- Inbound edges (green) -->
          {#each svgGraph.inbound as n}
            <line x1={n.x} y1={n.y} x2={svgGraph.cx} y2={svgGraph.cy} stroke="#0f6b4b" stroke-opacity="0.38" stroke-width="1.5" />
          {/each}
          <!-- Outbound edges (blue) -->
          {#each svgGraph.outbound as n}
            <line x1={svgGraph.cx} y1={svgGraph.cy} x2={n.x} y2={n.y} stroke="#000091" stroke-opacity="0.38" stroke-width="1.5" />
          {/each}
          <!-- Broken edges (dashed red) -->
          {#each svgGraph.broken as n}
            <line x1={svgGraph.cx} y1={svgGraph.cy} x2={n.x} y2={n.y} stroke="#c9191e" stroke-dasharray="5 4" stroke-width="2" />
          {/each}

          <!-- Inbound nodes -->
          {#each svgGraph.inbound as n}
            <g class={n.clickable ? 'cg-node is-click' : 'cg-node'} onclick={() => selectArticle(n.id)}>
              <rect x={n.x - 56} y={n.y - 12} width="112" height="24" rx="5" fill="#ecfdf5" stroke="#0f6b4b" stroke-width="1.2" />
              <text x={n.x} y={n.y + 4} text-anchor="middle" font-size="10.5" font-weight="600" fill="#065f46">{n.id.replace(':', ' ')}</text>
            </g>
          {/each}

          <!-- Outbound nodes -->
          {#each svgGraph.outbound as n}
            <g class={n.clickable ? 'cg-node is-click' : 'cg-node'} onclick={() => selectArticle(n.id)}>
              <rect x={n.x - 56} y={n.y - 12} width="112" height="24" rx="5" fill="#eff6ff" stroke="#000091" stroke-width="1.2" />
              <text x={n.x} y={n.y + 4} text-anchor="middle" font-size="10.5" font-weight="600" fill="#000091">{n.id.replace(':', ' ')}</text>
            </g>
          {/each}

          <!-- Broken target nodes -->
          {#each svgGraph.broken as n}
            <g class="cg-node">
              <rect x={n.x - 60} y={n.y - 12} width="120" height="24" rx="5" fill="#fef2f2" stroke="#c9191e" stroke-width="1.4" />
              <text x={n.x} y={n.y + 4} text-anchor="middle" font-size="10.5" font-weight="700" fill="#991b1b">⚠ {n.id.replace(':', ' ')}</text>
            </g>
          {/each}

          <!-- Center hub node -->
          <g>
            <rect x={svgGraph.cx - 74} y={svgGraph.cy - 22} width="148" height="44" rx="8" fill="#000091" />
            <text x={svgGraph.cx} y={svgGraph.cy + 5} text-anchor="middle" font-size="13.5" font-weight="800" fill="#ffffff">{activeNode.id.replace(':', ' ')}</text>
          </g>
        </svg>
      </div>
    </div>

    <!-- Broken / Defective Citation Inspector -->
    {#if activeNode.broken.length > 0}
      <div class="cg-broken-box">
        <h3>⚠ {L(`Anomalies prouvées partant de ${activeNode.id.replace(':', ' ')}`, `Proven Defects Originating in ${activeNode.id.replace(':', ' ')}`, `Bewiesene Fehler in ${activeNode.id.replace(':', ' ')}`, `Anomalías probadas en ${activeNode.id.replace(':', ' ')}`)}</h3>
        <div class="cg-broken-list">
          {#each activeNode.broken as b}
            <div class="cg-broken-item">
              <div>
                <strong>{activeNode.id.replace(':', ' ')} → <code>{b.target}</code></strong>
                <span class="cg-bkind">{b.kind}</span>
                {#if b.fix}<span class="cg-bfix">{L('Correction', 'Fix')}: <code>{b.fix}</code></span>{/if}
              </div>
              {#if b.law}<p>{b.law}</p>{/if}
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </section>
</div>

<style>
  .cg-wrap { display: flex; flex-direction: column; gap: 18px; }
  .cg-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .cg-kpi {
    padding: 13px 15px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
  }
  .cg-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .cg-kpi strong { display: block; font-family: var(--serif); font-size: 1.48rem; color: var(--text); }
  .cg-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 3px; }

  .cg-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .cg-toolbar { display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px; }
  .cg-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .cg-search-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .cg-search-row input[type='search'] {
    flex: 1;
    min-width: 240px;
    padding: 8px 11px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.85rem;
  }
  .cg-chk { display: inline-flex; align-items: center; gap: 6px; font-size: 0.82rem; color: var(--text-soft); cursor: pointer; }

  .cg-results {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-height: 130px;
    overflow-y: auto;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
  }
  .cg-res-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface);
    color: var(--text);
    font-size: 0.76rem;
    cursor: pointer;
  }
  .cg-res-chip em { font-style: normal; font-family: var(--mono); font-size: 0.68rem; color: var(--muted); }
  .cg-res-chip.is-active { border-color: var(--blue); background: rgba(0, 0, 145, 0.08); }
  .cg-res-chip.has-broken { border-color: rgba(201, 25, 30, 0.4); }

  .cg-stage {
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .cg-stage-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 10px;
  }
  .cg-stage-head h2 { margin: 0 0 4px; font-size: 1.24rem; }
  .cg-meta { font-size: 0.8rem; color: var(--text-soft); }
  .dot-in { color: #0f6b4b; }
  .dot-out { color: #000091; }
  .dot-err { color: #c9191e; }
  .cg-stage-links { display: flex; flex-wrap: wrap; gap: 8px; }

  .cg-svg-box { width: 100%; overflow-x: auto; }
  .cg-svg-box svg { display: block; width: 100%; min-width: 640px; height: auto; }
  .cg-node.is-click { cursor: pointer; }
  .cg-node.is-click:hover rect { stroke-width: 2.2; }

  .cg-broken-box {
    margin-top: 14px;
    padding: 14px 16px;
    border: 1px solid rgba(201, 25, 30, 0.3);
    border-radius: 8px;
    background: rgba(201, 25, 30, 0.04);
  }
  .cg-broken-box h3 { margin: 0 0 10px; font-size: 0.98rem; color: var(--red); }
  .cg-broken-list { display: flex; flex-direction: column; gap: 8px; }
  .cg-broken-item { font-size: 0.8rem; color: var(--text-soft); }
  .cg-broken-item p { margin: 2px 0 0; font-size: 0.74rem; color: var(--muted); }
  .cg-bkind {
    margin-left: 8px;
    font-family: var(--mono);
    font-size: 0.68rem;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(201, 25, 30, 0.12);
    color: var(--red);
    font-weight: 700;
  }
  .cg-bfix { margin-left: 8px; font-family: var(--mono); font-size: 0.72rem; color: var(--green); font-weight: 600; }
  .is-alert { color: var(--red) !important; }
</style>
