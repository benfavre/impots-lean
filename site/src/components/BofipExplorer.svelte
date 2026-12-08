<script lang="ts">
  import { onMount } from 'svelte';
  import bofipData from '../data/bofip.json';
  import { TRANSLATIONS, legiUrl, type Locale } from '../i18n/translations';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();
  let t = $derived(TRANSLATIONS[lang].bofip);

  type Tab = 'CGI' | 'OTHER' | 'TYPOS' | 'SYNC' | 'STALE';
  const VALID_TABS: Tab[] = ['CGI', 'OTHER', 'TYPOS', 'SYNC', 'STALE'];

  let staleLabels = $derived({
    fr: { tab: 'Ancienneté & Codes (2012–2026)', b1: 'Jamais mis à jour depuis 2012', b2: 'Âgés de 10+ ans (2012–2015)', b3: 'Mis à jour en 2026', byYear: 'Publications BOI actives par année de dernière mise à jour', byCode: 'Articles abrogés cités par code fiscal' },
    en: { tab: 'Staleness & Codes (2012–2026)', b1: 'Untouched since 2012 launch', b2: '10+ years old (2012–2015)', b3: 'Updated in 2026', byYear: 'Active BOI doctrine pages by last update year', byCode: 'Repealed articles cited by tax code' },
    de: { tab: 'Alter & Gesetzbücher (2012–2026)', b1: 'Unverändert seit 2012', b2: 'Über 10 Jahre alt (2012–2015)', b3: 'Aktualisiert 2026', byYear: 'Aktive BOI-Dokumente nach letztem Update-Jahr', byCode: 'Aufgehobene Artikel pro Steuergesetzbuch' },
    es: { tab: 'Antigüedad y Códigos (2012–2026)', b1: 'Sin actualizar desde 2012', b2: 'Más de 10 años (2012–2015)', b3: 'Actualizados en 2026', byYear: 'Publicaciones BOI activas por año de actualización', byCode: 'Artículos derogados citados por código fiscal' },
  }[lang]);
  const staleYears = (bofipData as any).staleness_by_year || [];
  const staleMaxYear = Math.max(...staleYears.map((y: any) => y.active || 0), 1);
  const staleBuckets = (bofipData as any).staleness_buckets || {};
  const repealedByCode = Object.entries((bofipData as any).repealed_by_code || {}).sort((a: any, b: any) => b[1].unqualified_active_boi_doc_citations - a[1].unqualified_active_boi_doc_citations);

  let tab = $state<Tab>('CGI');
  let q = $state('');
  let mounted = $state(false);

  let filteredCgi = $derived.by(() => {
    const s = q.trim().toLowerCase();
    return (bofipData.top_50_repealed_cgi as any[]).filter((x) =>
      !s || `${x.target_id} ${x.repealed_by} ${x.repealed_date}`.toLowerCase().includes(s)
    );
  });

  let filteredOther = $derived.by(() => {
    const s = q.trim().toLowerCase();
    return (bofipData.top_20_repealed_other as any[]).filter((x) =>
      !s || `${x.target_id} ${x.repealed_by} ${x.repealed_date}`.toLowerCase().includes(s)
    );
  });

  function syncUrl() {
    if (!mounted || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (tab === 'CGI') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);
    if (q.trim()) url.searchParams.set('q', q.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function setTab(next: Tab) {
    tab = next;
    syncUrl();
  }

  onMount(() => {
    const sp = new URLSearchParams(window.location.search);
    const tb = sp.get('tab')?.toUpperCase() as Tab | undefined;
    if (tb && VALID_TABS.includes(tb)) tab = tb;
    const qq = sp.get('q');
    if (qq) q = qq;
    mounted = true;
  });
</script>

<section class="editorial-panel">
  <div class="controls pill-rail" role="tablist" aria-label="BOFiP views">
    <button type="button" role="tab" aria-selected={tab === 'CGI'} class="pill" class:active={tab === 'CGI'} onclick={() => setTab('CGI')}>
      {t.tabCgi} ({bofipData.top_50_repealed_cgi.length})
    </button>
    <button type="button" role="tab" aria-selected={tab === 'OTHER'} class="pill" class:active={tab === 'OTHER'} onclick={() => setTab('OTHER')}>
      {t.tabOther} ({bofipData.top_20_repealed_other.length})
    </button>
    <button type="button" role="tab" aria-selected={tab === 'TYPOS'} class="pill" class:active={tab === 'TYPOS'} onclick={() => setTab('TYPOS')}>
      {t.tabTypos} ({bofipData.turkish_dotted_i_typos.length})
    </button>
    <button type="button" role="tab" aria-selected={tab === 'SYNC'} class="pill" class:active={tab === 'SYNC'} onclick={() => setTab('SYNC')}>
      {t.tabSync} ({bofipData.threshold_divergences.length})
    </button>
    <button type="button" role="tab" aria-selected={tab === 'STALE'} class="pill" class:active={tab === 'STALE'} onclick={() => setTab('STALE')}>
      {staleLabels.tab}
    </button>
  </div>

  {#if tab === 'CGI' || tab === 'OTHER'}
    <div class="controls">
      <input
        type="text"
        bind:value={q}
        oninput={syncUrl}
        placeholder={t.searchPlaceholder}
        aria-label={t.searchPlaceholder}
        style="flex:1 1 200px; min-width:0; width:100%;"
      />
      <span class="count-meta" aria-live="polite">{tab === 'CGI' ? filteredCgi.length : filteredOther.length} / {tab === 'CGI' ? bofipData.top_50_repealed_cgi.length : bofipData.top_20_repealed_other.length}</span>
    </div>
    <div class="table-wrap" style="max-height:560px; overflow-y:auto;">
      <table>
        <thead>
          <tr>
            <th>{t.colRepealed}</th>
            <th>{t.colRepealedBy}</th>
            <th class="num">{t.colUnqualBoi}</th>
            <th class="num">{t.colTotalBofip}</th>
            <th>{t.colExample}</th>
          </tr>
        </thead>
        <tbody>
          {#each (tab === 'CGI' ? filteredCgi : filteredOther) as x}
            <tr>
              <td><span class="art-ref-bad">{x.target_id}</span></td>
              <td style="font-size:var(--text-xs);">
                <span style="color:var(--blue); font-family:var(--mono);">{x.repealed_date}</span> — {(x.repealed_by || '').slice(0, 88)}
              </td>
              <td class="num"><strong>{x.unqualified_active_boi_docs || 0}</strong></td>
              <td class="num muted">{x.total_docs || 0}</td>
              <td style="font-size:var(--text-xs); white-space:nowrap;">
                {#if x.sample?.permalien}
                  <a href={x.sample.permalien} target="_blank" rel="noopener noreferrer">{x.sample.bofip_id}</a>
                                {:else}
                  <span class="muted">—</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if tab === 'TYPOS'}
    <div class="table-wrap">
      <table>
        <thead><tr><th>{t.colDoc}</th><th>{t.colValidSince}</th><th>{t.colChar}</th><th>{t.colSnippet}</th></tr></thead>
        <tbody>
          {#each bofipData.turkish_dotted_i_typos as item}
            <tr>
              <td><a href={item.permalien} target="_blank" rel="noopener noreferrer"><span class="art-ref">{item.bofip_id}</span></a></td>
              <td style="font-family:var(--mono); font-size:var(--text-xs);">{item.debut_de_validite}</td>
              <td><span class="art-ref-bad">{item.char}</span></td>
              <td class="muted">{item.snippet}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if tab === 'STALE'}
    <div class="sim-metrics" style="margin-top:8px;">
      <div class="sim-metric">
        <div class="sim-metric-val is-alert">{staleBuckets.untouched_since_2012_launch?.pct_of_active_boi_docs ?? 23.66}%</div>
        <div class="sim-metric-lbl">{staleLabels.b1} ({staleBuckets.untouched_since_2012_launch?.active_boi_doctrine_docs ?? 1410})</div>
      </div>
      <div class="sim-metric">
        <div class="sim-metric-val">{staleBuckets.decade_old_2012_2015?.pct_of_active_boi_docs ?? 41.19}%</div>
        <div class="sim-metric-lbl">{staleLabels.b2} ({staleBuckets.decade_old_2012_2015?.active_boi_doctrine_docs ?? 2455})</div>
      </div>
      <div class="sim-metric">
        <div class="sim-metric-val is-good">{staleBuckets.updated_in_2026?.pct_of_active_boi_docs ?? 7.62}%</div>
        <div class="sim-metric-lbl">{staleLabels.b3} ({staleBuckets.updated_in_2026?.active_boi_doctrine_docs ?? 454})</div>
      </div>
    </div>

    <div class="editorial-split-2" style="margin-top:16px;">
      <div>
        <div class="sim-chart-title" style="margin-bottom:10px;">{staleLabels.byYear}</div>
        <div class="sim-bars" style="border:none; padding:0; margin:0; gap:7px;">
          {#each staleYears as y}
            <div class="sim-bar-row" style="grid-template-columns: 48px minmax(0,1fr) 56px;">
              <div class="sim-bar-lbl" style="font-family:var(--mono);">{y.year}</div>
              <div class="sim-bar-track">
                <div class="sim-bar-fill {y.year === '2012' ? 'is-alert' : y.year === '2026' ? 'is-good' : 'is-blue'}" style={`width:${(y.active / staleMaxYear) * 100}%`}></div>
              </div>
              <div class="sim-bar-num">{y.active}</div>
            </div>
          {/each}
        </div>
      </div>
      <div>
        <div class="sim-chart-title" style="margin-bottom:10px;">{staleLabels.byCode}</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Code</th><th class="num">Articles</th><th class="num">BOI actifs</th><th class="num">Total</th></tr></thead>
            <tbody>
              {#each repealedByCode as [code, stats]}
                <tr>
                  <td><strong>{code}</strong></td>
                  <td class="num">{(stats as any).unique_repealed_articles}</td>
                  <td class="num"><strong>{(stats as any).unqualified_active_boi_doc_citations}</strong></td>
                  <td class="num muted">{(stats as any).total_all_doc_citations}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  {:else}
    <div class="table-wrap">
      <table>
        <thead><tr><th>{t.colDomain}</th><th>{t.colCgi2026}</th><th>{t.colSyncStatus}</th><th>{t.colExample}</th></tr></thead>
        <tbody>
          {#each bofipData.threshold_divergences as item}
            {@const cgiHref = legiUrl((item as any).cgi_legi_id)}
            <tr>
              <td>
                <strong>{item.domain}</strong>
                {#if cgiHref && (item as any).cgi_article}
                  <div style="margin-top:2px;"><a href={cgiHref} target="_blank" rel="noopener noreferrer"><span class="art-ref">{(item as any).cgi_article}</span></a></div>
                {/if}
              </td>
              <td style="font-family:var(--mono); font-size:var(--text-xs); font-weight:600;">{item.cgi_2026_value}</td>
              <td>
                <span class="status-inline {item.status === 'SYNCED' ? 'tone-green' : 'tone-amber'}">
                  <span class="status-dot {item.status === 'SYNCED' ? 'dot-green' : 'dot-amber'}" aria-hidden="true"></span>
                  {item.status === 'SYNCED' ? t.statusSynced : t.statusNotFound}
                </span>
              </td>
              <td style="font-size:var(--text-xs); white-space:nowrap;">
                {#if (item as any).sample?.permalien}
                  <a href={(item as any).sample.permalien} target="_blank" rel="noopener noreferrer">{(item as any).sample.bofip_id}</a>
                                {:else}
                  <span class="muted">—</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>
