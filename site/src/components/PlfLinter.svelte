<script lang="ts">
  import { onMount } from 'svelte';
  import livePlf from '../data/live_plf.json';
  import { TRANSLATIONS, type Locale } from '../i18n/translations';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();
  let t = $derived(TRANSLATIONS[lang].plf);

  interface LinterIndex {
    articles: Record<string, [string, string]>;
    callers: Record<string, string[]>;
  }
  interface Finding {
    severity: 'ERROR' | 'WARNING';
    category: string;
    message: string;
  }

  let index = $state<LinterIndex | null>(null);
  let loading = $state(true);
  let loadFailed = $state(false);

  let repealsInput = $state('CGI:197, CGI:200, CGI:199 quater F');
  let draftText = $state(
    "Les contribuables soumis aux taxes prévues à l'article 1609 İ et aux acomptes de l'article 1664 bénéficient des dispositions de l'article 39 du présent code."
  );

  type SortFilter = 'ALL' | 'Adopté' | 'Rejeté' | 'Retiré' | 'Tombé' | 'Irrecevable LOLF';
  type SevFilter = 'ALL' | 'ERROR' | 'WARNING';
  let sortFilter = $state<SortFilter>('ALL');
  let sevFilter = $state<SevFilter>('ALL');
  let plfQuery = $state('');
  let visibleCount = $state(80);

  const localizedPresets: Record<Locale, { label: string; repeals: string; text: string }[]> = {
    fr: [
      { label: 'Sénat Adopté I-5 (199 quater F)', repeals: 'CGI:199 quater F', text: "L'article 199 quater F du code général des impôts est abrogé." },
      { label: 'Abroger CGI:39 (104 appelants)', repeals: 'CGI:39', text: '' },
      { label: 'Unicode İ + 1664 abrogé', repeals: '', text: "Les taxes prévues à l'article 1609 İ et à l'article 1664 s'appliquent avec l'article 39." },
      { label: 'Amendement propre (0 erreur)', repeals: '', text: "Les dispositions de l'article 4 B et de l'article 197 du présent code sont applicables." },
    ],
    en: [
      { label: 'Adopted Senate I-5 (199 quater F)', repeals: 'CGI:199 quater F', text: "L'article 199 quater F du code général des impôts est abrogé." },
      { label: 'Repeal CGI:39 (104 callers)', repeals: 'CGI:39', text: '' },
      { label: 'Unicode İ + Repealed 1664', repeals: '', text: "Les taxes prévues à l'article 1609 İ et à l'article 1664 s'appliquent avec l'article 39." },
      { label: 'Clean Amendment (0 errors)', repeals: '', text: "Les dispositions de l'article 4 B et de l'article 197 du présent code sont applicables." },
    ],
    de: [
      { label: 'Senat angenommen I-5 (199 quater F)', repeals: 'CGI:199 quater F', text: "L'article 199 quater F du code général des impôts est abrogé." },
      { label: 'CGI:39 streichen (104 Verweise)', repeals: 'CGI:39', text: '' },
      { label: 'Unicode İ + aufgehobener 1664', repeals: '', text: "Les taxes prévues à l'article 1609 İ et à l'article 1664 s'appliquent avec l'article 39." },
      { label: 'Sauberer Antrag (0 Fehler)', repeals: '', text: "Les dispositions de l'article 4 B et de l'article 197 du présent code sont applicables." },
    ],
    es: [
      { label: 'Senado Aprobada I-5 (199 quater F)', repeals: 'CGI:199 quater F', text: "L'article 199 quater F du code général des impôts est abrogé." },
      { label: 'Derogar CGI:39 (104 citas)', repeals: 'CGI:39', text: '' },
      { label: 'Unicode İ + 1664 derogado', repeals: '', text: "Les taxes prévues à l'article 1609 İ et à l'article 1664 s'appliquent avec l'article 39." },
      { label: 'Enmienda limpia (0 errores)', repeals: '', text: "Les dispositions de l'article 4 B et de l'article 197 du présent code sont applicables." },
    ],
  };

  const diagMsg: Record<Locale, {
    nonExistent: (k: string) => string;
    cascading: (k: string, n: number, ex: string) => string;
    unicode: (k: string) => string;
    unresolved: (k: string) => string;
    abroge: (k: string, d: string) => string;
    cliff: (k: string, d: string) => string;
  }> = {
    fr: {
      nonExistent: (k) => `${k} n’existe pas dans le corpus en vigueur (déc. 2026).`,
      cascading: (k, n, ex) => `Abroger ${k} casse ${n} renvoi(s) actif(s), ex. ${ex}.`,
      unicode: (k) => `« ${k} » contient un caractère homoglyphe non-ASCII (ex. İ turc U+0130 ou tiret U+2013).`,
      unresolved: (k) => `« ${k} » n’existe pas dans le corpus fiscal français 2026.`,
      abroge: (k, d) => `« ${k} » est déjà marqué ABROGE (date_fin=${d}).`,
      cliff: (k, d) => `« ${k} » expire de façon planifiée le ${d}.`,
    },
    en: {
      nonExistent: (k) => `${k} does not exist in the active Dec 2026 corpus.`,
      cascading: (k, n, ex) => `Repealing ${k} breaks ${n} active cross-reference(s), e.g. ${ex}.`,
      unicode: (k) => `'${k}' contains a non-ASCII homoglyph character (e.g. Turkish İ U+0130 or EN DASH U+2013).`,
      unresolved: (k) => `'${k}' does not exist in the active 2026 French tax corpus.`,
      abroge: (k, d) => `'${k}' is already marked ABROGE (date_fin=${d}).`,
      cliff: (k, d) => `'${k}' is scheduled for repeal on ${d}.`,
    },
    de: {
      nonExistent: (k) => `${k} existiert nicht im aktuellen Korpus (Dez. 2026).`,
      cascading: (k, n, ex) => `Die Streichung von ${k} bricht ${n} aktive Querverweise, z. B. ${ex}.`,
      unicode: (k) => `„${k}“ enthält ein Nicht-ASCII-Homoglyph (z. B. türkisches İ U+0130 oder Halbgeviertstrich U+2013).`,
      unresolved: (k) => `„${k}“ existiert nicht im geltenden französischen Steuerkorpus 2026.`,
      abroge: (k, d) => `„${k}“ ist bereits als ABROGE markiert (date_fin=${d}).`,
      cliff: (k, d) => `„${k}“ läuft planmäßig am ${d} ab.`,
    },
    es: {
      nonExistent: (k) => `${k} no existe en el corpus vigente (dic. 2026).`,
      cascading: (k, n, ex) => `Derogar ${k} rompe ${n} referencia(s) activa(s), p. ej. ${ex}.`,
      unicode: (k) => `«${k}» contiene un carácter homóglifo no ASCII (p. ej. İ turca U+0130 o guion U+2013).`,
      unresolved: (k) => `«${k}» no existe en el corpus fiscal francés 2026.`,
      abroge: (k, d) => `«${k}» ya figura como ABROGE (date_fin=${d}).`,
      cliff: (k, d) => `«${k}» tiene derogación programada para el ${d}.`,
    },
  };

  let presets = $derived(localizedPresets[lang]);

  async function loadIndex() {
    loading = true;
    loadFailed = false;
    try {
      const resp = await fetch('/data/linter_index.json');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (!data?.articles || !data?.callers) throw new Error('Invalid index payload');
      index = data;
    } catch {
      index = null;
      loadFailed = true;
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    loadIndex();
  });

  function runClientLint(idx: LinterIndex | null, repealsStr: string, text: string, loc: Locale): Finding[] {
    if (!idx) return [];
    const dm = diagMsg[loc];
    const findings: Finding[] = [];
    const repealList = repealsStr.split(',').map((s) => s.trim()).filter(Boolean);
    const repealSet = new Set(repealList);

    for (const tgt of repealList) {
      if (!(tgt in idx.articles)) {
        findings.push({
          severity: 'WARNING',
          category: 'REPEAL_NONEXISTENT',
          message: dm.nonExistent(tgt),
        });
        continue;
      }
      const callers = (idx.callers[tgt] || []).filter((c) => !repealSet.has(c));
      if (callers.length > 0) {
        findings.push({
          severity: 'ERROR',
          category: 'CASCADING_DANGLING_REF',
          message: dm.cascading(tgt, callers.length, callers.slice(0, 8).join(', ')),
        });
      }
    }

    const artRe = /\b(?:articles?|art\.)\s+((?:[LRDA]\.?\s*\*?\s*)?\d+(?:er)?(?:-\d+)*(?:\s+(?:bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies|undecies|duodecies|terdecies))?(?:\s+[A-Zİ]{1,3})?)/gi;
    let m: RegExpExecArray | null;
    const seen = new Set<string>();
    while ((m = artRe.exec(text)) !== null) {
      const raw = m[1].trim().replace(/\s+/g, ' ');
      const isPref = /^[LRDA]\.?\s*\*?\s*\d/.test(raw);
      const norm = isPref ? raw.replace(/^([LRDA])\.?\s*(\*?)\s*/, '$1$2') : raw;
      const key = isPref
        ? `LPF:${norm}` in idx.articles ? `LPF:${norm}` : `CIBS:${norm}`
        : `CGI:${norm}`;
      if (seen.has(key)) continue;
      seen.add(key);

      if ([...norm].some((ch) => ch.charCodeAt(0) > 127)) {
        findings.push({
          severity: 'ERROR',
          category: 'UNICODE_HOMOGLYPH_TYPO',
          message: dm.unicode(key),
        });
      } else if (!(key in idx.articles)) {
        findings.push({
          severity: 'ERROR',
          category: 'UNRESOLVED_REF',
          message: dm.unresolved(key),
        });
      } else {
        const [etat, dateFin] = idx.articles[key];
        if (etat === 'ABROGE') {
          findings.push({
            severity: 'ERROR',
            category: 'REF_TO_ABROGE',
            message: dm.abroge(key, dateFin),
          });
        } else if (etat === 'ABROGE_DIFF' && dateFin < '2200-01-01') {
          findings.push({
            severity: 'WARNING',
            category: 'TEMPORAL_CLIFF',
            message: dm.cliff(key, dateFin),
          });
        }
      }
    }
    return findings;
  }

  let lintFindings = $derived(runClientLint(index, repealsInput, draftText, lang));

  const topFindings = livePlf.top_findings as any[];
  const sortOptions: { id: SortFilter; count: number }[] = [
    { id: 'ALL', count: topFindings.length },
    ...(['Adopté', 'Rejeté', 'Retiré', 'Tombé', 'Irrecevable LOLF'] as const)
      .map((id) => ({ id, count: topFindings.filter((f) => f.sort === id).length }))
      .filter((x) => x.count > 0),
  ];

  let filteredPlf = $derived.by(() => {
    const q = plfQuery.trim().toLowerCase();
    return topFindings.filter((f) => {
      if (sortFilter !== 'ALL' && f.sort !== sortFilter) return false;
      if (sevFilter !== 'ALL' && f.severity !== sevFilter) return false;
      if (!q) return true;
      return `${f.amendment_num} ${f.sort} ${f.category} ${f.target || ''} ${f.message}`.toLowerCase().includes(q);
    });
  });

  let visiblePlf = $derived(filteredPlf.slice(0, visibleCount));
  const errCount = topFindings.filter((f) => f.severity === 'ERROR').length;
  const warnCount = topFindings.filter((f) => f.severity === 'WARNING').length;
  const pageLabels = {
    fr: { loadMore: 'Afficher +100', showAll: 'Tout afficher', allSev: 'Tous', showing: 'affichés sur' },
    en: { loadMore: 'Load +100', showAll: 'Show all', allSev: 'All', showing: 'shown of' },
    de: { loadMore: '+100 laden', showAll: 'Alle anzeigen', allSev: 'Alle', showing: 'angezeigt von' },
    es: { loadMore: 'Cargar +100', showAll: 'Mostrar todo', allSev: 'Todos', showing: 'mostrados de' },
  };
  let pl = $derived(pageLabels[lang]);
</script>

<section class="editorial-panel">
  <div class="editorial-panel-head">
    <h2>{t.linterTitle}</h2>
    <span class="status-inline {loading ? 'tone-amber' : loadFailed ? 'tone-red' : 'tone-green'}">
      <span class="status-dot {loading ? 'dot-amber' : loadFailed ? 'dot-red' : 'dot-green'}" aria-hidden="true"></span>
      {loading ? t.loadingGraph : loadFailed ? 'ERROR' : t.readyGraph}
    </span>
  </div>
  <p class="muted" style="margin-top:0;">{t.linterSub}</p>

  <div class="controls pill-rail">
    <span class="muted" style="font-weight:600; flex-shrink:0; font-size:var(--text-sm);">{t.presetsLabel}</span>
    {#each presets as p}
      <button
        type="button"
        class="pill"
        onclick={() => {
          repealsInput = p.repeals;
          draftText = p.text;
        }}
      >
        {p.label}
      </button>
    {/each}
  </div>

  <div style="margin-bottom:12px;">
    <label for="plf-repeals" class="muted" style="display:block; margin-bottom:5px; font-weight:600; font-size:var(--text-sm);">{t.repealsLabel}</label>
    <input id="plf-repeals" type="text" bind:value={repealsInput} style="width:100%;" />
  </div>

  <div style="margin-bottom:16px;">
    <label for="plf-draft" class="muted" style="display:block; margin-bottom:5px; font-weight:600; font-size:var(--text-sm);">{t.draftLabel}</label>
    <textarea id="plf-draft" bind:value={draftText}></textarea>
  </div>

  <div aria-live="polite" class="lint-list">
    {#if loadFailed}
      <div class="lint-item is-error" style="justify-content:space-between;">
        <div>
          <span class="status-inline tone-red" style="margin-right:10px;"><span class="status-dot dot-red" aria-hidden="true"></span>ERROR</span>
          <strong>{t.loadError}</strong>
        </div>
        <button type="button" class="btn btn-ghost" onclick={loadIndex}>{t.retry}</button>
      </div>
    {:else if !loading && index && lintFindings.length === 0}
      <div class="lint-item is-ok">
        <span class="status-inline tone-green"><span class="status-dot dot-green" aria-hidden="true"></span>OK</span>
        <strong>{t.noErrors}</strong>
      </div>
    {:else if index}
      {#each lintFindings as f}
        <div class="lint-item {f.severity === 'ERROR' ? 'is-error' : 'is-warn'}">
          <span class="status-inline {f.severity === 'ERROR' ? 'tone-red' : 'tone-amber'}">
            <span class="status-dot {f.severity === 'ERROR' ? 'dot-red' : 'dot-amber'}" aria-hidden="true"></span>
            {f.severity}
          </span>
          <span class="lint-cat">{f.category}</span>
          <span>{f.message}</span>
        </div>
      {/each}
    {/if}
  </div>
</section>

<section class="editorial-panel">
  <div class="editorial-panel-head">
    <h2>{t.senatTitle}</h2>
    <span class="count-meta">{livePlf.source.last_modified}</span>
  </div>
  <p class="muted" style="margin:0 0 6px;">
    <a href={livePlf.source.dossier_url} target="_blank" rel="noopener noreferrer">{livePlf.source.dossier}</a>
  </p>
  <p class="muted" style="margin-bottom:14px; font-size:var(--text-sm);">
    {t.senatSampleNote.replace('{shown}', String(topFindings.length))}
  </p>

  <div class="controls pill-rail" role="tablist" aria-label={t.colOutcome}>
    {#each sortOptions as s}
      <button
        type="button"
        role="tab"
        aria-selected={sortFilter === s.id}
        class="pill"
        class:active={sortFilter === s.id}
        onclick={() => { sortFilter = s.id; visibleCount = 80; }}
      >
        {s.id} ({s.count})
      </button>
    {/each}
    <span aria-hidden="true" style="color:var(--border-2); padding:0 4px;">|</span>
    <button type="button" class="pill" class:active={sevFilter === 'ALL'} onclick={() => { sevFilter = 'ALL'; visibleCount = 80; }}>{pl.allSev} ({topFindings.length})</button>
    <button type="button" class="pill" class:active={sevFilter === 'ERROR'} onclick={() => { sevFilter = 'ERROR'; visibleCount = 80; }}>ERROR ({errCount})</button>
    <button type="button" class="pill" class:active={sevFilter === 'WARNING'} onclick={() => { sevFilter = 'WARNING'; visibleCount = 80; }}>WARNING ({warnCount})</button>
  </div>
  <div class="controls">
    <input
      type="text"
      bind:value={plfQuery}
      placeholder={t.searchPlaceholder}
      aria-label={t.searchPlaceholder}
      style="flex:1 1 200px; min-width:0; width:100%;"
    />
    <span class="count-meta" aria-live="polite">{visiblePlf.length} {pl.showing} {filteredPlf.length} / {topFindings.length}</span>
  </div>

  <div class="table-wrap" style="max-height:560px; overflow-y:auto;">
    <table>
      <thead><tr><th>{t.colAmend}</th><th>{t.colOutcome}</th><th>{t.colCat}</th><th>{t.colDiag}</th></tr></thead>
      <tbody>
        {#each visiblePlf as f}
          <tr>
            <td>
              {#if f.amendment_url}
                <a href={f.amendment_url} target="_blank" rel="noopener noreferrer"><span class="art-ref">{f.amendment_num}</span></a>
              {:else}
                <span class="art-ref">{f.amendment_num}</span>
              {/if}
            </td>
            <td>
              <span class="status-inline {f.sort === 'Adopté' ? 'tone-red' : ''}">
                <span class="status-dot {f.sort === 'Adopté' ? 'dot-red' : 'dot-blue'}" aria-hidden="true"></span>
                {f.sort || '—'}
              </span>
            </td>
            <td><span class="lint-cat" style="color:{f.severity === 'ERROR' ? 'var(--red)' : 'var(--amber)'}">{f.category}</span></td>
            <td style="font-size:var(--text-sm);">{f.message}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if visiblePlf.length < filteredPlf.length}
    <div style="display:flex; gap:10px; align-items:center; justify-content:center; margin-top:14px;">
      <button type="button" class="btn btn-ghost" onclick={() => (visibleCount += 100)}>{pl.loadMore}</button>
      <button type="button" class="btn btn-ghost" onclick={() => (visibleCount = filteredPlf.length)}>{pl.showAll} ({filteredPlf.length})</button>
    </div>
  {/if}
</section>
