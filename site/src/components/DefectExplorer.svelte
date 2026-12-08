<script lang="ts">
  import { onMount } from 'svelte';
  import defectsData from '../data/defects.json';
  import { TRANSLATIONS, legiUrl, type Locale } from '../i18n/translations';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();
  let tb = $derived(TRANSLATIONS[lang].bugs);

  type Cat = 'ALL' | 'UNICODE' | 'SUBDIV' | 'DANGLING' | 'PREFIX' | 'TYPO' | 'ABROGE' | 'CLIFF' | 'CYCLES';
  const VALID_CATS: Cat[] = ['ALL', 'UNICODE', 'SUBDIV', 'DANGLING', 'PREFIX', 'TYPO', 'ABROGE', 'CLIFF', 'CYCLES'];
  let cyclesLabel = $derived({ fr: 'Boucles A↔B', en: 'Cycles A↔B', de: 'Zyklen A↔B', es: 'Ciclos A↔B' }[lang]);

  interface Row {
    cat: Exclude<Cat, 'ALL'>;
    badge: string;
    label: string;
    source: string;
    sourceLegi?: string | null;
    sourceEtat?: string;
    isFootnote?: boolean;
    target: string;
    targetLegi?: string | null;
    fix?: string;
    ctx: string;
    introDate?: string;
    introLaw?: string;
    repealDate?: string;
    repealLaw?: string;
  }

  const allRows: Row[] = [
    ...defectsData.unicode_typos.map((u: any): Row => ({
      cat: 'UNICODE',
      badge: 'b-red',
      label: 'UNICODE İ',
      source: u.source_id,
      sourceLegi: u.source_legi_id,
      sourceEtat: u.source_etat,
      target: u.target_id,
      fix: u.suggested_fix,
      ctx: u.context || '',
      introDate: u.introduced_by?.date,
      introLaw: u.introduced_by?.law,
    })),
    ...defectsData.dead_subdivisions.map((s: any): Row => ({
      cat: 'SUBDIV',
      badge: 'b-amber',
      label: 'ABROGÉ §',
      source: s.source_id,
      sourceLegi: s.source_legi_id,
      sourceEtat: 'VIGUEUR',
      target: `${s.target_id} [${s.target_subdiv} = ABROGÉ]`,
      targetLegi: s.target_legi_id,
      ctx: s.context || '',
      introDate: s.introduced_by?.date,
      introLaw: s.introduced_by?.law,
    })),
    ...defectsData.missing_hyphens.map((m: any): Row => ({
      cat: 'TYPO',
      badge: 'b-purple',
      label: 'HYPHEN',
      source: m.source_id,
      sourceLegi: m.source_legi_id,
      sourceEtat: 'VIGUEUR',
      target: m.target_id,
      fix: m.suggested_fix,
      ctx: m.context || '',
      introDate: m.introduced_by?.date,
      introLaw: m.introduced_by?.law,
    })),
    ...defectsData.wrong_prefixes.map((p: any): Row => ({
      cat: 'PREFIX',
      badge: 'b-blue',
      label: 'L./R* PREFIX',
      source: p.source_id,
      sourceLegi: p.source_legi_id,
      sourceEtat: p.source_etat,
      target: p.target_id,
      fix: p.suggested_fix,
      ctx: p.context || '',
      introDate: p.introduced_by?.date,
      introLaw: p.introduced_by?.law,
      repealDate: p.repealed_by?.date,
      repealLaw: p.repealed_by?.law,
    })),
    ...defectsData.target_abroge.map((a: any): Row => ({
      cat: 'ABROGE',
      badge: 'b-red',
      label: 'ABROGE',
      source: a.source_id,
      sourceLegi: a.source_legi_id,
      sourceEtat: a.source_etat,
      target: `${a.target_id} (fin ${a.target_date_fin})`,
      targetLegi: a.target_legi_id,
      ctx: a.context || '',
      introDate: a.introduced_by?.date,
      introLaw: a.introduced_by?.law,
    })),
    ...defectsData.dangling_repealed.map((d: any): Row => ({
      cat: 'DANGLING',
      badge: d.is_editorial_footnote ? 'b-purple' : 'b-red',
      label: d.is_editorial_footnote ? 'NOTE (1)' : 'ABROGÉ',
      source: d.source_id,
      sourceLegi: d.source_legi_id,
      sourceEtat: d.source_etat,
      isFootnote: d.is_editorial_footnote,
      target: d.target_id,
      ctx: d.context || '',
      introDate: d.introduced_by?.date,
      introLaw: d.introduced_by?.law,
      repealDate: d.repealed_by?.date,
      repealLaw: d.repealed_by?.law,
    })),
    ...defectsData.top_cliffs.map((c: any): Row => ({
      cat: 'CLIFF',
      badge: 'b-amber',
      label: c.target_date_fin,
      source: `${c.referencing_vigueur_count} VIGUEUR`,
      sourceEtat: 'VIGUEUR',
      target: `${c.target_id} (→ ${c.target_date_fin})`,
      targetLegi: c.target_legi_id,
      ctx: `${(c.sample_sources || []).join(', ')}`,
    })),
    ...(((defectsData as any).two_cycles || []) as any[]).map((cy: any): Row => ({
      cat: 'CYCLES',
      badge: 'b-blue',
      label: 'A ↔ B',
      source: cy.a,
      sourceLegi: cy.a_legi_id,
      sourceEtat: 'VIGUEUR',
      target: cy.b,
      targetLegi: cy.b_legi_id,
      ctx: 'Mutual 2-cycle cross-reference (A cites B and B cites A)',
    })),
  ];

  let activeCat = $state<Cat>('ALL');
  let query = $state('');
  let vigueurOnly = $state(false);
  let hideFootnotes = $state(false);
  let visibleLimit = $state(100);
  let mounted = $state(false);

  const counts = {
    ALL: allRows.length,
    UNICODE: defectsData.unicode_typos.length,
    SUBDIV: defectsData.dead_subdivisions.length,
    DANGLING: defectsData.dangling_repealed.length,
    PREFIX: defectsData.wrong_prefixes.length,
    TYPO: defectsData.missing_hyphens.length,
    ABROGE: defectsData.target_abroge.length,
    CLIFF: defectsData.top_cliffs.length,
    CYCLES: ((defectsData as any).two_cycles || []).length,
  };

  let pills = $derived<{ id: Cat; label: string }[]>([
    { id: 'ALL', label: `${tb.pills.ALL} (${counts.ALL})` },
    { id: 'UNICODE', label: `${tb.pills.UNICODE} (${counts.UNICODE})` },
    { id: 'SUBDIV', label: `${tb.pills.SUBDIV} (${counts.SUBDIV})` },
    { id: 'DANGLING', label: `${tb.pills.DANGLING} (${counts.DANGLING})` },
    { id: 'PREFIX', label: `${tb.pills.PREFIX} (${counts.PREFIX})` },
    { id: 'TYPO', label: `${tb.pills.TYPO} (${counts.TYPO})` },
    { id: 'ABROGE', label: `${tb.pills.ABROGE} (${counts.ABROGE})` },
    { id: 'CLIFF', label: `${tb.pills.CLIFF} (${counts.CLIFF})` },
    { id: 'CYCLES', label: `${cyclesLabel} (${counts.CYCLES})` },
  ]);

  let filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return allRows.filter((r) => {
      if (activeCat !== 'ALL' && r.cat !== activeCat) return false;
      if (vigueurOnly && r.sourceEtat && r.sourceEtat !== 'VIGUEUR') return false;
      if (hideFootnotes && r.isFootnote) return false;
      if (!q) return true;
      return `${r.label} ${r.source} ${r.target} ${r.fix || ''} ${r.ctx} ${r.introLaw || ''} ${r.repealLaw || ''}`
        .toLowerCase()
        .includes(q);
    });
  });

  let visibleRows = $derived(filtered.slice(0, visibleLimit));

  function syncUrl() {
    if (!mounted || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (activeCat === 'ALL') url.searchParams.delete('cat');
    else url.searchParams.set('cat', activeCat);
    if (query.trim()) url.searchParams.set('q', query.trim());
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  function setCat(cat: Cat) {
    activeCat = cat;
    visibleLimit = 100;
    syncUrl();
  }

  onMount(() => {
    const sp = new URLSearchParams(window.location.search);
    const c = sp.get('cat')?.toUpperCase() as Cat | undefined;
    if (c && VALID_CATS.includes(c)) activeCat = c;
    const q = sp.get('q');
    if (q) query = q;
    mounted = true;
  });
  const dotClass: Record<string, string> = {
    'b-red': 'dot-red',
    'b-amber': 'dot-amber',
    'b-purple': 'dot-purple',
    'b-blue': 'dot-blue',
  };
</script>

<section class="editorial-panel">
  <div class="controls pill-rail" role="tablist" aria-label={tb.colCategory}>
    {#each pills as p}
      <button
        type="button"
        role="tab"
        aria-selected={activeCat === p.id}
        class="pill"
        class:active={activeCat === p.id}
        onclick={() => setCat(p.id)}
      >
        {p.label}
      </button>
    {/each}
  </div>

  {#if activeCat === 'CLIFF'}
    <p class="muted" style="margin:0 0 12px; font-size:var(--text-sm);">{tb.cliffSampleNote}</p>
  {/if}

  <div class="controls">
    <input
      type="text"
      bind:value={query}
      oninput={() => { visibleLimit = 100; syncUrl(); }}
      placeholder={tb.searchPlaceholder}
      aria-label={tb.searchPlaceholder}
      style="flex: 1 1 200px; min-width: 0; width: 100%;"
    />
    <label class="muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:var(--text-sm);">
      <input type="checkbox" bind:checked={vigueurOnly} onchange={() => (visibleLimit = 100)} />
      {tb.vigueurOnly}
    </label>
    <label class="muted" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-size:var(--text-sm);">
      <input type="checkbox" bind:checked={hideFootnotes} onchange={() => (visibleLimit = 100)} />
      {tb.hideFootnotes}
    </label>
    <span class="count-meta" aria-live="polite">
      {tb.showingRange.replace('{shown}', String(visibleRows.length)).replace('{total}', String(filtered.length))}
    </span>
  </div>

  <div class="table-wrap" style="max-height: 640px; overflow-y: auto;">
    <table>
      <thead>
        <tr>
          <th>{tb.colCategory}</th>
          <th>{tb.colSource}</th>
          <th>{tb.colTarget}</th>
          <th>{tb.colProvenance}</th>
        </tr>
      </thead>
      <tbody>
        {#each visibleRows as r}
          {@const srcUrl = legiUrl(r.sourceLegi)}
          {@const tgtUrl = legiUrl(r.targetLegi)}
          <tr>
            <td>
              <span class="status-inline {r.badge === 'b-red' ? 'tone-red' : ''}">
                <span class="status-dot {dotClass[r.badge] || ''}" aria-hidden="true"></span>
                {r.label}
              </span>
            </td>
            <td>
              {#if srcUrl}
                <a href={srcUrl} target="_blank" rel="noopener noreferrer"><span class="art-ref">{r.source}</span></a>
              {:else}
                <span class="art-ref">{r.source}</span>
              {/if}
              {#if r.sourceEtat}
                <div class="muted" style="font-size:var(--text-2xs); margin-top:2px;">{r.sourceEtat}</div>
              {/if}
            </td>
            <td>
              {#if tgtUrl}
                <a href={tgtUrl} target="_blank" rel="noopener noreferrer"><span class="art-ref-bad">{r.target}</span></a>
              {:else}
                <span class="art-ref-bad">{r.target}</span>
              {/if}
              {#if r.fix}
                <span class="muted" style="margin:0 5px;">→</span><span class="art-ref-good">{r.fix}</span>
              {/if}
              {#if r.ctx}
                <div class="muted" style="font-size:var(--text-xs); margin-top:4px; line-height:1.5;">{r.ctx}</div>
              {/if}
            </td>
            <td style="font-size:var(--text-xs); min-width:240px;">
              {#if r.introLaw}
                <div>
                  <span style="color:var(--blue); font-family:var(--mono); font-size:var(--text-2xs);">{r.introDate || ''}</span>
                  <strong> {tb.sourceLabel}</strong> {r.introLaw.slice(0, 95)}
                </div>
              {/if}
              {#if r.repealLaw}
                <div style="margin-top:4px; color:var(--red);">
                  <span style="font-family:var(--mono); font-size:var(--text-2xs);">{r.repealDate || ''}</span>
                  <strong> {tb.repealedLabel}</strong> {r.repealLaw.slice(0, 95)}
                </div>
              {/if}
              {#if !r.introLaw && !r.repealLaw}
                <span class="muted">{r.cat === 'CYCLES' ? 'VIGUEUR ↔ VIGUEUR' : tb.scheduledExp}</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if visibleRows.length < filtered.length}
    <div class="controls" style="margin-top:16px; margin-bottom:0; justify-content:center;">
      <button type="button" class="btn btn-ghost" onclick={() => (visibleLimit += 100)}>
        {tb.loadMore}
      </button>
      <button type="button" class="btn btn-ghost" onclick={() => (visibleLimit = filtered.length)}>
        {tb.showAll.replace('{total}', String(filtered.length))}
      </button>
    </div>
  {/if}
</section>
