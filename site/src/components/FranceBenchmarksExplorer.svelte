<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { getGuestDraft, getUnlockedProfile } from '../lib/profileStore';
  import { calcSalaireBrutNet2026 } from '../lib/tax2026';
  import { computeEstateAndSuccession } from '../lib/wealthOptimizer';
  import {
    computeFranceBenchmarks2026,
    FRANCE_HOUSEHOLD_THRESHOLDS,
    FRANCE_IFI_THRESHOLD,
    FRANCE_IR_CONCENTRATION,
    FRANCE_LIVING_STANDARD_DECILES,
    FRANCE_LIVING_STANDARD_TIERS,
    FRANCE_SALARY_DECILES,
    FRANCE_SALARY_MEAN,
    FRANCE_SALARY_MEDIAN,
    FRANCE_UC_MEAN,
    FRANCE_UC_MEDIAN,
    FRANCE_UC_POVERTY_60,
    FRANCE_UC_RICH_2X,
    FRANCE_WEALTH_DECILES,
    FRANCE_WEALTH_MEAN,
    FRANCE_WEALTH_MEDIAN,
    type DecilePoint,
  } from '../lib/franceBenchmarks2026';
  import type { SocialCardSpec } from '../lib/socialCard';
  import ShareCardModal from './ShareCardModal.svelte';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  let netMonthlyHousehold = $state(2650);
  let adults = $state(1);
  let children = $state(0);
  let netWealth = $state(145000);
  let chartMode = $state<'uc' | 'salary' | 'wealth'>('uc');
  let shareOpen = $state(false);
  let syncedFromProfile = $state(false);

  onMount(() => {
    const p = getUnlockedProfile() ?? getGuestDraft();
    if (p) {
      const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
      const est = computeEstateAndSuccession(p);
      netMonthlyHousehold = Math.max(0, Math.round(sal.netMensuelApresIR));
      adults = p.situationFamiliale === 'marie' || p.situationFamiliale === 'pacse' || p.situationFamiliale === 'concubinage' ? 2 : 1;
      children = Math.max(0, p.nbEnfantsCharge || 0);
      netWealth = Math.max(0, Math.round(est.patrimoineNetTotal));
      syncedFromProfile = true;
    }
  });

  let bench = $derived(
    computeFranceBenchmarks2026({
      netMonthlyBeforeIr: netMonthlyHousehold,
      netMonthlyAfterIr: netMonthlyHousehold,
      effectiveIrPct: 0,
      netWealthTotal: netWealth,
      adults,
      children,
    }),
  );

  const isEn = $derived(lang === 'en');
  const isDe = $derived(lang === 'de');
  const isEs = $derived(lang === 'es');
  const L = (fr: string, en: string, de?: string, es?: string) =>
    isEn ? en : isDe ? (de ?? en) : isEs ? (es ?? en) : fr;

  function fmtSignedPct(v: number): string {
    if (v === 0) return '0\u202f%';
    return `${v > 0 ? '+' : '−'}${Math.abs(v)}\u202f%`;
  }

  let activeChartData = $derived.by(() => {
    if (chartMode === 'salary') {
      return {
        points: FRANCE_SALARY_DECILES,
        userVal: netMonthlyHousehold,
        userDecile: bench.salaryNetMonthly.decile,
        median: FRANCE_SALARY_MEDIAN,
        mean: FRANCE_SALARY_MEAN,
        maxVal: 11000,
        unit: '€/m',
        title: L('Salaires nets mensuels (EQTP, secteur privé)', 'Monthly net salaries (private sector EQTP)'),
      };
    }
    if (chartMode === 'wealth') {
      return {
        points: FRANCE_WEALTH_DECILES,
        userVal: netWealth,
        userDecile: bench.netWealth?.decile ?? 1,
        median: FRANCE_WEALTH_MEDIAN,
        mean: FRANCE_WEALTH_MEAN,
        maxVal: 2400000,
        unit: '€',
        title: L('Patrimoine net total des ménages (immobilier + financier − dettes)', 'Household net wealth (property + financial − debt)'),
      };
    }
    return {
      points: FRANCE_LIVING_STANDARD_DECILES,
      userVal: bench.livingStandard.monthlyPerUc,
      userDecile: bench.livingStandard.decile,
      median: FRANCE_UC_MEDIAN,
      mean: FRANCE_UC_MEAN,
      maxVal: 9200,
      unit: '€/m/UC',
      title: L('Niveau de vie mensuel disponible par unité de consommation (UC)', 'Monthly disposable living standard per consumption unit (OECD UC)'),
    };
  });

  function barHeightPct(val: number, maxVal: number): number {
    return Math.max(4, Math.min(100, Math.round((val / maxVal) * 100)));
  }

  function isUserBucket(pt: DecilePoint, idx: number, points: DecilePoint[], userVal: number): boolean {
    const prev = idx === 0 ? 0 : points[idx - 1].value;
    if (idx === points.length - 1) return userVal >= prev;
    return userVal >= prev && userVal < pt.value;
  }

  let cardSpec = $derived.by((): SocialCardSpec => ({
    kicker: L('REPÈRES FRANCE 2026 · INSEE / DGFIP', 'FRANCE 2026 BENCHMARKS · INSEE / DGFIP'),
    title: isEn ? bench.livingStandard.tier.labelEn : bench.livingStandard.tier.labelFr,
    subtitle: L(
      `Niveau de vie : ${fmtEur(bench.livingStandard.monthlyPerUc, lang, 0)}/m/UC (${bench.livingStandard.uc} UC) · ${bench.livingStandard.labelFr}`,
      `Living standard: ${fmtEur(bench.livingStandard.monthlyPerUc, lang, 0)}/mo/UC (${bench.livingStandard.uc} UC) · ${bench.livingStandard.labelEn}`,
    ),
    metrics: [
      { label: L('Décile niveau de vie', 'Living standard decile'), value: `Top ${bench.livingStandard.topPct}\u202f% (D${bench.livingStandard.decile})`, tone: 'blue' },
      { label: L('Écart vs Médiane (2 147 €)', 'vs Median (€2,147)'), value: fmtSignedPct(bench.livingStandard.vsMedianPct), tone: bench.livingStandard.vsMedianPct >= 0 ? 'good' : 'alert' },
      { label: L('Écart vs Moyenne (2 465 €)', 'vs Mean (€2,465)'), value: fmtSignedPct(bench.livingStandard.vsMeanPct), tone: bench.livingStandard.vsMeanPct >= 0 ? 'good' : 'default' },
      { label: L('Ratio seuil pauvreté', 'vs Poverty line'), value: `×${bench.livingStandard.povertyRatio.toFixed(2)}`, tone: bench.livingStandard.povertyRatio >= 1 ? 'good' : 'alert' },
    ],
    highlightBar: {
      label: L('Positionnement niveau de vie France (INSEE ERFS)', 'France living standard position (INSEE ERFS)'),
      pct: bench.livingStandard.percentile,
      rightLabel: isEn ? bench.livingStandard.labelEn : bench.livingStandard.labelFr,
    },
    footerLeft: L('Repères INSEE · Observatoire des inégalités · 100 % local', 'INSEE · Observatoire des inégalités · 100% local'),
    footerRight: 'impots.dev/reperes',
  }));

  let anonCardSpec = $derived.by((): SocialCardSpec => ({
    ...cardSpec,
    kicker: L('POSITIONNEMENT FRANCE 2026 ANONYMISÉ (%)', 'ANONYMIZED FRANCE 2026 POSITION (%)'),
    subtitle: L(
      `Montants masqués · ${bench.livingStandard.labelFr} · Foyer ${bench.livingStandard.uc} UC`,
      `Amounts hidden · ${bench.livingStandard.labelEn} · Household ${bench.livingStandard.uc} UC`,
    ),
  }));
</script>

<section class="rp-shell">
  <!-- 1. Interactive "Où suis-je ?" Card -->
  <div class="rp-card">
    <div class="rp-card-head">
      <div>
        <h2>{L('Situez votre situation en France', 'See where you stand in France')}</h2>
        <p class="rp-sub">
          {syncedFromProfile
            ? L('Pré-rempli automatiquement depuis votre profil local (0 donnée envoyée). Ajustez librement :', 'Pre-filled from your local profile (zero data uploaded). Adjust freely:')
            : L('Saisissez votre revenu net mensuel du foyer et votre patrimoine net pour comparer instantanément à la médiane, à la moyenne et aux déciles D1–D9.', 'Enter your household monthly net income and net wealth to compare instantly against France’s median, mean, and D1–D9 deciles.')}
        </p>
      </div>
      <button type="button" class="btn btn-primary rp-share-btn" onclick={() => { shareOpen = true; }}>
        {L('Partager ma carte PNG', 'Share PNG card')}
      </button>
    </div>

    <!-- Quick Presets -->
    <div class="rp-presets">
      <span class="rp-presets-lbl">{L('Exemples :', 'Presets:')}</span>
      <button type="button" class="pill" onclick={() => { netMonthlyHousehold = 1288; adults = 1; children = 0; netWealth = 4500; }}>{L('Seuil pauvreté (1 288 €)', 'Poverty line (€1,288)')}</button>
      <button type="button" class="pill" onclick={() => { netMonthlyHousehold = 2240; adults = 1; children = 0; netWealth = 132000; }}>{L('Médiane solo (2 240 €)', 'Solo median (€2,240)')}</button>
      <button type="button" class="pill" onclick={() => { netMonthlyHousehold = 4800; adults = 2; children = 2; netWealth = 280000; }}>{L('Couple 2 enf. (4 800 €)', 'Family of 4 (€4,800)')}</button>
      <button type="button" class="pill" onclick={() => { netMonthlyHousehold = 4300; adults = 1; children = 0; netWealth = 630000; }}>{L('Seuil richesse solo (4 300 €)', 'Wealthy solo (€4,300)')}</button>
      <button type="button" class="pill" onclick={() => { netMonthlyHousehold = 10400; adults = 1; children = 0; netWealth = 1500000; }}>{L('Top 1 % + IFI', 'Top 1% + IFI')}</button>
    </div>

    <!-- Controls -->
    <div class="rp-inputs">
      <label class="rp-field is-wide">
        <span class="rp-lbl">
          <span>{L('Revenu net mensuel du foyer (après impôt)', 'Monthly household net income (after tax)')}</span>
          <strong>{fmtEur(netMonthlyHousehold, lang, 0)} / m</strong>
        </span>
        <div class="rp-slider-row">
          <input type="range" min="800" max="15000" step="50" bind:value={netMonthlyHousehold} />
          <input type="number" min="0" max="200000" step="100" bind:value={netMonthlyHousehold} />
        </div>
      </label>

      <label class="rp-field">
        <span class="rp-lbl"><span>{L('Adultes dans le foyer', 'Adults in household')}</span></span>
        <select bind:value={adults}>
          <option value={1}>{L('1 adulte (solo / parent isolé)', '1 adult (single)')}</option>
          <option value={2}>{L('2 adultes (couple)', '2 adults (couple)')}</option>
        </select>
      </label>

      <label class="rp-field">
        <span class="rp-lbl"><span>{L('Enfants à charge', 'Dependent children')}</span></span>
        <select bind:value={children}>
          <option value={0}>0</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
          <option value={4}>4+</option>
        </select>
      </label>

      <label class="rp-field">
        <span class="rp-lbl">
          <span>{L('Patrimoine net (biens + épargne − crédits)', 'Household net wealth (assets − debt)')}</span>
        </span>
        <input type="number" min="0" max="50000000" step="10000" bind:value={netWealth} />
      </label>
    </div>

    <!-- 4 Live Verdict KPIs -->
    <div class="rp-verdict-grid">
      <div class="rp-kpi is-accent">
        <span class="rp-kpi-tag">{L('Catégorie INSEE / Obs. inégalités', 'INSEE / Inequality tier')}</span>
        <strong class="rp-kpi-val is-{bench.livingStandard.tier.tone}">
          {isEn ? bench.livingStandard.tier.labelEn : bench.livingStandard.tier.labelFr}
        </strong>
        <span class="rp-kpi-sub">
          {fmtEur(bench.livingStandard.monthlyPerUc, lang, 0)}/m/UC ({bench.livingStandard.uc} UC) · {isEn ? bench.livingStandard.labelEn : bench.livingStandard.labelFr}
        </span>
      </div>

      <div class="rp-kpi">
        <span class="rp-kpi-tag">{L('Écart vs Médiane France', 'vs France Median')}</span>
        <strong class="rp-kpi-val {bench.livingStandard.vsMedianPct >= 0 ? 'is-good' : 'is-alert'}">
          {fmtSignedPct(bench.livingStandard.vsMedianPct)}
        </strong>
        <span class="rp-kpi-sub">{L(`Médiane : ${fmtEur(FRANCE_UC_MEDIAN, lang, 0)}/m/UC`, `Median: ${fmtEur(FRANCE_UC_MEDIAN, lang, 0)}/mo/UC`)}</span>
      </div>

      <div class="rp-kpi">
        <span class="rp-kpi-tag">{L('Écart vs Moyenne France', 'vs France Mean')}</span>
        <strong class="rp-kpi-val {bench.livingStandard.vsMeanPct >= 0 ? 'is-good' : ''}">
          {fmtSignedPct(bench.livingStandard.vsMeanPct)}
        </strong>
        <span class="rp-kpi-sub">{L(`Moyenne : ${fmtEur(FRANCE_UC_MEAN, lang, 0)}/m/UC`, `Mean: ${fmtEur(FRANCE_UC_MEAN, lang, 0)}/mo/UC`)}</span>
      </div>

      <div class="rp-kpi">
        <span class="rp-kpi-tag">{L('Pauvreté ↔ Richesse', 'Poverty ↔ Wealthy')}</span>
        <strong class="rp-kpi-val {bench.livingStandard.richGapMonthlyUc <= 0 ? 'is-good' : bench.livingStandard.povertyRatio < 1 ? 'is-alert' : 'is-blue'}">
          ×{bench.livingStandard.povertyRatio.toFixed(2)} {L('seuil pauvreté', 'poverty line')}
        </strong>
        <span class="rp-kpi-sub">
          {#if bench.livingStandard.richGapMonthlyUc <= 0}
            {L(`Au-dessus du seuil de richesse (${fmtEur(FRANCE_UC_RICH_2X, lang, 0)} €) ✓`, `Above wealthy threshold (${fmtEur(FRANCE_UC_RICH_2X, lang, 0)}) ✓`)}
          {:else}
            {L(`−${fmtEur(bench.livingStandard.richGapMonthlyUc, lang, 0)}/m/UC du seuil richesse`, `${fmtEur(bench.livingStandard.richGapMonthlyUc, lang, 0)}/mo/UC below wealthy line`)}
          {/if}
        </span>
      </div>
    </div>

    <!-- Visual Decile Bar Distribution -->
    <div class="rp-chart-box">
      <div class="rp-chart-head">
        <div class="rp-chart-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={chartMode === 'uc'} class="rp-ctab {chartMode === 'uc' ? 'is-active' : ''}" onclick={() => (chartMode = 'uc')}>
            {L('Niveau de vie (UC)', 'Living standard (UC)')}
          </button>
          <button type="button" role="tab" aria-selected={chartMode === 'salary'} class="rp-ctab {chartMode === 'salary' ? 'is-active' : ''}" onclick={() => (chartMode = 'salary')}>
            {L('Salaires nets (EQTP)', 'Net salaries (EQTP)')}
          </button>
          <button type="button" role="tab" aria-selected={chartMode === 'wealth'} class="rp-ctab {chartMode === 'wealth' ? 'is-active' : ''}" onclick={() => (chartMode = 'wealth')}>
            {L('Patrimoine net', 'Net wealth')}
          </button>
        </div>
        <span class="rp-chart-ref">
          {L('Médiane', 'Median')}: <strong>{fmtEur(activeChartData.median, lang, 0)}</strong> · {L('Moyenne', 'Mean')}: <strong>{fmtEur(activeChartData.mean, lang, 0)}</strong>
        </span>
      </div>

      <p class="rp-chart-caption">{activeChartData.title}</p>

      <div class="rp-bars" role="img" aria-label={activeChartData.title}>
        {#each activeChartData.points as pt, idx}
          {@const activeBar = isUserBucket(pt, idx, activeChartData.points, activeChartData.userVal)}
          {@const isMed = pt.code === 'D5'}
          <div class="rp-bar-col {activeBar ? 'is-user' : ''} {isMed ? 'is-median' : ''}">
            <span class="rp-bar-top">{activeBar ? L('VOUS', 'YOU') : pt.value >= 1000000 ? `${(pt.value / 1000000).toFixed(1)}M` : pt.value >= 10000 ? `${Math.round(pt.value / 1000)}k` : fmtEur(pt.value, lang, 0).replace('\u202f€', '')}</span>
            <div class="rp-bar-track">
              <div class="rp-bar-fill" style={`height:${barHeightPct(pt.value, activeChartData.maxVal)}%;`}></div>
            </div>
            <span class="rp-bar-code">{pt.code}</span>
          </div>
        {/each}
      </div>

      <!-- Poverty → Middle → Rich Spectrum Legend (UC mode) -->
      {#if chartMode === 'uc'}
        <div class="rp-tiers-strip">
          {#each FRANCE_LIVING_STANDARD_TIERS as tier}
            <div class="rp-tier-chip {bench.livingStandard.tier.id === tier.id ? 'is-current' : ''}">
              <strong>{isEn ? tier.labelEn : tier.labelFr}</strong>
              <span>
                {tier.maxUcMonth === null
                  ? `> ${fmtEur(tier.minUcMonth, lang, 0)}`
                  : `${fmtEur(tier.minUcMonth, lang, 0)} – ${fmtEur(tier.maxUcMonth, lang, 0)}`}
                · {tier.sharePopPct}
              </span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <!-- 2. Household Size Thresholds Table (Poverty / Median / Mean / Rich) -->
  <section class="rp-section">
    <div class="rp-sec-head">
      <h2>{L('Seuils de pauvreté, médiane et richesse selon votre foyer (2026)', 'Poverty, median & wealthy thresholds by household size (2026)')}</h2>
      <p>
        {L(
          'L’INSEE compare les foyers via l’échelle OCDE (1 UC pour le 1er adulte, +0,5 par autre adulte, +0,3 par enfant < 14 ans). Le seuil de pauvreté correspond à 60 % de la médiane (1 288 €/UC) et le seuil de richesse à 2 × la médiane (4 294 €/UC, Observatoire des inégalités).',
          'INSEE compares households using OECD equivalence units (1.0 first adult, +0.5 second adult, +0.3 child < 14). Poverty line = 60% of median (€1,288/UC); wealthy threshold = 2× median (€4,294/UC).',
        )}
      </p>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{L('Composition du foyer', 'Household type')}</th>
            <th class="num">UC</th>
            <th class="num" style="color:var(--red);">{L('Seuil de pauvreté (60 %)', 'Poverty line (60%)')}</th>
            <th class="num">{L('Revenu médian (D5)', 'Median income (D5)')}</th>
            <th class="num">{L('Revenu moyen', 'Mean income')}</th>
            <th class="num" style="color:var(--blue);">{L('Seuil de richesse (2× méd.)', 'Wealthy line (2× med.)')}</th>
          </tr>
        </thead>
        <tbody>
          {#each FRANCE_HOUSEHOLD_THRESHOLDS as row}
            <tr class={Math.abs(row.uc - bench.livingStandard.uc) < 0.05 ? 'is-hi-row' : ''}>
              <td><strong>{isEn ? row.labelEn : row.labelFr}</strong></td>
              <td class="num">{row.uc.toFixed(1)}</td>
              <td class="num" style="color:var(--red); font-weight:600;">{fmtEur(Math.round(FRANCE_UC_POVERTY_60 * row.uc), lang, 0)}/m</td>
              <td class="num"><strong>{fmtEur(Math.round(FRANCE_UC_MEDIAN * row.uc), lang, 0)}/m</strong></td>
              <td class="num">{fmtEur(Math.round(FRANCE_UC_MEAN * row.uc), lang, 0)}/m</td>
              <td class="num" style="color:var(--blue); font-weight:700;">{fmtEur(Math.round(FRANCE_UC_RICH_2X * row.uc), lang, 0)}/m</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- 3. Side-by-Side Decile Tables: Salaries & Net Wealth -->
  <div class="rp-split-2">
    <section class="rp-section">
      <div class="rp-sec-head">
        <h2>{L('Déciles de salaires nets mensuels (D1–P99)', 'Monthly net salary deciles (D1–P99)')}</h2>
        <p>{L(`Salaires temps plein secteur privé (EQTP). Médiane : ${fmtEur(FRANCE_SALARY_MEDIAN, lang, 0)}/m · Moyenne : ${fmtEur(FRANCE_SALARY_MEAN, lang, 0)}/m (+22 % au-dessus de la médiane).`, `Full-time private sector net wages. Median: ${fmtEur(FRANCE_SALARY_MEDIAN, lang, 0)}/mo · Mean: ${fmtEur(FRANCE_SALARY_MEAN, lang, 0)}/mo.`)}</p>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Seuil', 'Decile')}</th>
              <th class="num">{L('Net mensuel', 'Monthly net')}</th>
              <th class="num">{L('Top %', 'Top %')}</th>
              <th>{L('Repère', 'Context')}</th>
            </tr>
          </thead>
          <tbody>
            {#each FRANCE_SALARY_DECILES as d, i}
              {@const hit = isUserBucket(d, i, FRANCE_SALARY_DECILES, netMonthlyHousehold)}
              <tr class={hit ? 'is-hi-row' : ''}>
                <td><strong>{d.code}</strong></td>
                <td class="num"><strong>{fmtEur(d.value, lang, 0)}</strong></td>
                <td class="num">Top {100 - d.percentile}&#8239;%</td>
                <td class="muted" style="font-size:var(--text-xs);">{(isEn ? d.noteEn : d.noteFr) || '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <section class="rp-section">
      <div class="rp-sec-head">
        <h2>{L('Déciles de patrimoine net des ménages (D1–P99)', 'Household net wealth deciles (D1–P99)')}</h2>
        <p>{L(`Patrimoine net (immobilier + épargne − crédits). Médiane : ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Moyenne : ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)} · Seuil IFI : ${fmtEur(FRANCE_IFI_THRESHOLD, lang, 0)}.`, `Net wealth (real estate + financial − debt). Median: ${fmtEur(FRANCE_WEALTH_MEDIAN, lang, 0)} · Mean: ${fmtEur(FRANCE_WEALTH_MEAN, lang, 0)} · IFI: ${fmtEur(FRANCE_IFI_THRESHOLD, lang, 0)}.`)}</p>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Seuil', 'Decile')}</th>
              <th class="num">{L('Patrimoine net', 'Net wealth')}</th>
              <th class="num">{L('Top %', 'Top %')}</th>
              <th>{L('Repère', 'Context')}</th>
            </tr>
          </thead>
          <tbody>
            {#each FRANCE_WEALTH_DECILES as d, i}
              {@const hit = netWealth > 0 && isUserBucket(d, i, FRANCE_WEALTH_DECILES, netWealth)}
              <tr class={hit ? 'is-hi-row' : ''}>
                <td><strong>{d.code}</strong></td>
                <td class="num"><strong>{fmtEur(d.value, lang, 0)}</strong></td>
                <td class="num">Top {100 - d.percentile}&#8239;%</td>
                <td class="muted" style="font-size:var(--text-xs);">{(isEn ? d.noteEn : d.noteFr) || '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  </div>

  <!-- 4. Income Tax Concentration (DGFiP) + Next Step CTAs -->
  <section class="rp-section">
    <div class="rp-sec-head">
      <h2>{L('Qui paie l’impôt sur le revenu en France ? (DGFiP)', 'Who pays French income tax? (DGFiP)')}</h2>
      <p>{L('Plus de la moitié des foyers fiscaux ne paient pas d’IR (tranche 0 % + décote), tandis que la progressivité du barème concentre l’essentiel des recettes sur les deux derniers déciles.', 'Over half of French households pay €0 income tax, while progressive brackets concentrate most revenue in the top deciles.')}</p>
    </div>
    <div class="rp-ir-grid">
      {#each FRANCE_IR_CONCENTRATION as row}
        <div class="rp-ir-card">
          <strong class="rp-ir-pct">{row.shareTaxPct}</strong>
          <span class="rp-ir-grp">{isEn ? row.groupEn : row.groupFr}</span>
          <span class="rp-ir-note">{isEn ? row.noteEn : row.noteFr}</span>
        </div>
      {/each}
    </div>
    <div class="rp-foot-bar">
      <span class="rp-source">{isEn ? bench.sourceEn : bench.sourceFr}</span>
      <div class="rp-foot-links">
        <a href={localePath(lang, '/cockpit')} class="btn btn-primary">{L('Calculer mon bilan complet 2026 →', 'Run my full 2026 assessment →')}</a>
        <a href={localePath(lang, '/simulateurs')} class="btn btn-ghost">{L('Voir les 23 simulateurs →', 'Open 23 simulators →')}</a>
      </div>
    </div>
  </section>
</section>

<ShareCardModal
  open={shareOpen}
  {lang}
  cardSpec={cardSpec}
  anonymizedCardSpec={anonCardSpec}
  shareUrl={`https://impots.dev${localePath(lang, '/reperes')}`}
  shareText={L(
    `Repères France 2026 (INSEE / DGFiP) : ${bench.livingStandard.tier.labelFr} (${bench.livingStandard.labelFr}) — comparez votre situation en 100 % local sur impots.dev`,
    `France 2026 benchmarks (INSEE / DGFiP): ${bench.livingStandard.tier.labelEn} (${bench.livingStandard.labelEn}) — compare privately on impots.dev`,
  )}
  filename="impots-dev-reperes-france-2026.png"
  onClose={() => { shareOpen = false; }}
/>

<style>
  .rp-shell {
    display: flex;
    flex-direction: column;
    gap: 28px;
    margin-top: 20px;
    container-type: inline-size;
  }
  .rp-card {
    border: 1px solid var(--border);
    border-top: 3px solid var(--blue);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 20px 22px 22px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .rp-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px 20px;
  }
  .rp-card-head h2 {
    margin: 0 0 4px;
    font-size: 1.28rem;
  }
  .rp-sub {
    margin: 0;
    max-width: 66ch;
    font-size: 0.88rem;
    color: var(--text-soft);
    line-height: 1.5;
  }
  .rp-share-btn {
    flex-shrink: 0;
  }
  .rp-presets {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .rp-presets-lbl {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--muted);
    text-transform: uppercase;
    margin-right: 4px;
  }

  .rp-inputs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px 16px;
    padding: 14px 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  @container (max-width: 680px) {
    .rp-inputs { grid-template-columns: 1fr; }
  }
  .rp-field {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }
  .rp-field.is-wide {
    grid-column: 1 / -1;
  }
  .rp-lbl {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-soft);
  }
  .rp-lbl strong {
    font-family: var(--mono);
    color: var(--blue);
  }
  .rp-slider-row {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .rp-slider-row input[type="range"] {
    flex: 1 1 auto;
    accent-color: var(--blue);
  }
  .rp-slider-row input[type="number"] {
    width: 126px;
    flex: 0 0 126px;
    font-family: var(--mono);
  }
  .rp-field input[type="number"],
  .rp-field select {
    width: 100%;
    min-height: 38px;
  }

  .rp-verdict-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  @container (max-width: 780px) {
    .rp-verdict-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 520px) {
    .rp-verdict-grid { grid-template-columns: 1fr; }
  }
  .rp-kpi {
    padding: 12px 13px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .rp-kpi.is-accent {
    border-color: rgba(0, 0, 145, 0.25);
    background: rgba(0, 0, 145, 0.04);
  }
  .rp-kpi-tag {
    font-family: var(--mono);
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .rp-kpi-val {
    font-size: 1.08rem;
    font-weight: 700;
    line-height: 1.22;
    color: var(--text);
  }
  .rp-kpi-val.is-good { color: var(--green); }
  .rp-kpi-val.is-alert { color: var(--red); }
  .rp-kpi-val.is-warn { color: var(--amber); }
  .rp-kpi-val.is-blue { color: var(--blue); }
  .rp-kpi-sub {
    font-size: 0.74rem;
    color: var(--text-soft);
    line-height: 1.35;
  }

  /* Bar Chart */
  .rp-chart-box {
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 14px 16px;
    background: var(--bg);
  }
  .rp-chart-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .rp-chart-tabs {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .rp-ctab {
    padding: 6px 10px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
  }
  .rp-ctab.is-active {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }
  .rp-chart-ref {
    font-family: var(--mono);
    font-size: 0.74rem;
    color: var(--text-soft);
  }
  .rp-chart-caption {
    margin: 0 0 12px;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .rp-bars {
    display: grid;
    grid-template-columns: repeat(11, minmax(0, 1fr));
    gap: 6px;
    align-items: end;
    height: 175px;
    padding-top: 8px;
  }
  .rp-bar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    height: 100%;
    min-width: 0;
  }
  .rp-bar-top {
    font-family: var(--mono);
    font-size: 0.65rem;
    color: var(--muted);
    white-space: nowrap;
  }
  .rp-bar-col.is-user .rp-bar-top {
    color: var(--red);
    font-weight: 800;
  }
  .rp-bar-track {
    flex: 1;
    width: 100%;
    max-width: 34px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 4px 4px 0 0;
    display: flex;
    align-items: flex-end;
    overflow: hidden;
  }
  .rp-bar-fill {
    width: 100%;
    background: rgba(0, 0, 145, 0.32);
    transition: height 0.25s ease;
  }
  .rp-bar-col.is-median .rp-bar-fill {
    background: rgba(0, 0, 145, 0.6);
  }
  .rp-bar-col.is-user .rp-bar-fill {
    background: var(--red);
  }
  .rp-bar-code {
    font-family: var(--mono);
    font-size: 0.68rem;
    font-weight: 600;
    color: var(--text-soft);
  }
  .rp-bar-col.is-user .rp-bar-code {
    color: var(--red);
    font-weight: 800;
  }

  .rp-tiers-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 6px;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .rp-tier-chip {
    padding: 7px 9px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .rp-tier-chip.is-current {
    border-color: var(--blue);
    background: rgba(0, 0, 145, 0.06);
  }
  .rp-tier-chip strong {
    font-size: 0.74rem;
    color: var(--text);
  }
  .rp-tier-chip span {
    font-family: var(--mono);
    font-size: 0.67rem;
    color: var(--muted);
  }

  /* Sections & Tables */
  .rp-section {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 18px 20px;
  }
  .rp-sec-head h2 {
    margin: 0 0 6px;
    font-size: 1.18rem;
  }
  .rp-sec-head p {
    margin: 0 0 14px;
    font-size: 0.86rem;
    color: var(--text-soft);
    line-height: 1.52;
    max-width: 74ch;
  }
  .rp-split-2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }
  @container (max-width: 860px) {
    .rp-split-2 { grid-template-columns: 1fr; }
  }
  :global(.is-hi-row) {
    background: rgba(0, 0, 145, 0.06);
  }

  .rp-ir-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  @container (max-width: 780px) {
    .rp-ir-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 520px) {
    .rp-ir-grid { grid-template-columns: 1fr; }
  }
  .rp-ir-card {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .rp-ir-pct {
    font-family: var(--serif);
    font-size: 1.5rem;
    color: var(--blue);
    line-height: 1.1;
  }
  .rp-ir-grp {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--text);
  }
  .rp-ir-note {
    font-size: 0.74rem;
    color: var(--text-soft);
    line-height: 1.4;
  }

  .rp-foot-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--border);
  }
  .rp-source {
    font-family: var(--mono);
    font-size: 0.7rem;
    color: var(--muted);
    max-width: 58ch;
  }
  .rp-foot-links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  @media (max-width: 640px) {
    .rp-card,
    .rp-section { padding: 14px; }
    .rp-bars { gap: 3px; height: 150px; }
    .rp-bar-top { font-size: 0.56rem; }
  }
</style>
