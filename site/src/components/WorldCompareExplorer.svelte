<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, fmtNum, localePath, type Locale } from '../i18n/translations';
  import { getGuestDraft, getUnlockedProfile } from '../lib/profileStore';
  import {
    ALL_WORLD_COUNTRIES,
    COUNTRY_BY_ISO3,
    DETAILED_COUNTRIES,
    WORLD_BENCHMARKS_META,
    computeWorldIncomeRank,
    countryFlag,
    getCountryName,
    simulateCountrySalary,
    type WorldCountry,
  } from '../lib/worldCompare';
  import type { SocialCardSpec } from '../lib/socialCard';
  import ShareCardModal from './ShareCardModal.svelte';
  import WorldTaxGlobe from './WorldTaxGlobe.svelte';
  import ExpatriationSimulator from './ExpatriationSimulator.svelte';
  import { countryPagePath } from '../lib/countrySlugs';
  import worldLeanProofs from '../data/world_lean_proofs.json';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  let activeTab = $state<'compare' | 'expat' | 'world' | 'rankings' | 'proofs'>('compare');
  let embedCopied = $state(false);
  const embedSnippet = `<iframe src="https://impots.dev/embed/monde/" width="100%" height="580" frameborder="0" loading="lazy" title="Globe fiscal 3D — impots.dev"></iframe>`;

  async function copyEmbedCode() {
    try {
      await navigator.clipboard.writeText(embedSnippet);
      embedCopied = true;
      setTimeout(() => { embedCopied = false; }, 2200);
    } catch {}
  }
  let proofScope = $state<'all' | 'eu27' | 'world'>('all');
  let proofQuery = $state('');

  const LEAN_BY_ISO3: Record<string, (typeof worldLeanProofs.countries)[number]> = Object.fromEntries(
    worldLeanProofs.countries.map((c) => [c.iso3, c]),
  );
  let grossEur = $state(60000);
  let selectedIso3 = $state<string[]>(['FRA', 'DEU', 'CHE', 'ESP', 'USA']);
  let addCountryIso = $state('GBR');
  let tableScope = $state<'all' | 'eu27' | 'nonEu' | 'world'>('all');
  let tableSort = $state<'net' | 'ppp' | 'wedge' | 'vat' | 'cit' | 'med'>('net');

  // Tab 2 (211 countries) state
  let worldRegion = $state<'ALL' | 'EU27' | 'OECD' | 'ECS' | 'NAC_LCN' | 'EAS_SAS' | 'MEA_SSF'>('ALL');
  let worldQuery = $state('');
  let worldSort = $state<'gdpPpp' | 'gdpNom' | 'tax' | 'gini' | 'top10' | 'lifeExp' | 'pop'>('gdpPpp');
  let worldSortAsc = $state(false);
  let inspectedIso3 = $state<string>('CHE');
  let worldLimit = $state(60);

  let shareOpen = $state(false);

  const isEn = $derived(lang === 'en');
  const isDe = $derived(lang === 'de');
  const isEs = $derived(lang === 'es');
  const L = (fr: string, en: string, de?: string, es?: string) =>
    isEn ? en : isDe ? (de ?? en) : isEs ? (es ?? en) : fr;

  onMount(() => {
    const p = getUnlockedProfile() ?? getGuestDraft();
    if (p && p.salaireBrutAnnuel > 0) {
      grossEur = Math.round(p.salaireBrutAnnuel);
    }
    if (typeof window !== 'undefined' && window.location.hash === '#proofs') {
      activeTab = 'proofs';
    }
  });

  let filteredProofCountries = $derived.by(() => {
    const q = proofQuery.trim().toLowerCase();
    return worldLeanProofs.countries.filter((c) => {
      if (proofScope === 'eu27' && !c.eu27) return false;
      if (proofScope === 'world' && c.eu27) return false;
      if (q) {
        const meta = COUNTRY_BY_ISO3[c.iso3];
        const hay = `${c.iso3} ${c.leanDef} ${c.statutorySource} ${meta?.nameFr ?? ''} ${meta?.nameEn ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  // Tab 1 computations
  let fraSim = $derived(simulateCountrySalary(COUNTRY_BY_ISO3.FRA, grossEur));

  let selectedSims = $derived(
    selectedIso3
      .map((code) => COUNTRY_BY_ISO3[code])
      .filter((c): c is WorldCountry => Boolean(c && c.tax))
      .map((c) => simulateCountrySalary(c, grossEur)),
  );

  let allDetailedSims = $derived.by(() => {
    const list = DETAILED_COUNTRIES.filter((c) => {
      if (tableScope === 'eu27') return c.eu27;
      if (tableScope === 'nonEu') return !c.eu27 && c.region === 'ECS';
      if (tableScope === 'world') return c.region !== 'ECS';
      return true;
    }).map((c) => simulateCountrySalary(c, grossEur));

    list.sort((a, b) => {
      if (tableSort === 'net') return b.netMonthlyEur - a.netMonthlyEur;
      if (tableSort === 'ppp') return b.netMonthlyPppFrEur - a.netMonthlyPppFrEur;
      if (tableSort === 'wedge') return a.taxWedgePct - b.taxWedgePct;
      if (tableSort === 'vat') return (a.country.tax?.vat ?? 99) - (b.country.tax?.vat ?? 99);
      if (tableSort === 'cit') return (a.country.tax?.cit ?? 99) - (b.country.tax?.cit ?? 99);
      return (b.country.tax?.medNetMo ?? 0) - (a.country.tax?.medNetMo ?? 0);
    });
    return list;
  });

  let worldRank = $derived(computeWorldIncomeRank(fraSim.netAnnualEur));

  // Tab 2 computations (all 211 countries)
  let filteredWorld = $derived.by(() => {
    const q = worldQuery.trim().toLowerCase();
    const list = ALL_WORLD_COUNTRIES.filter((c) => {
      if (worldRegion === 'EU27' && !c.eu27) return false;
      if (worldRegion === 'OECD' && !c.oecd) return false;
      if (worldRegion === 'ECS' && c.region !== 'ECS') return false;
      if (worldRegion === 'NAC_LCN' && c.region !== 'NAC' && c.region !== 'LCN') return false;
      if (worldRegion === 'EAS_SAS' && c.region !== 'EAS' && c.region !== 'SAS') return false;
      if (worldRegion === 'MEA_SSF' && c.region !== 'MEA' && c.region !== 'SSF') return false;
      if (q) {
        const hay = `${c.iso3} ${c.iso2} ${c.nameEn} ${c.nameFr} ${getCountryName(c, lang)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getVal = (c: WorldCountry): number => {
      if (worldSort === 'gdpPpp') return c.gdpPpp ?? -1;
      if (worldSort === 'gdpNom') return c.gdpNom ?? -1;
      if (worldSort === 'tax') return c.tax?.totalTaxGdp ?? c.wbTaxGdp ?? -1;
      if (worldSort === 'gini') return c.gini ?? (worldSortAsc ? 999 : -1);
      if (worldSort === 'top10') return c.top10 ?? -1;
      if (worldSort === 'lifeExp') return c.lifeExp ?? -1;
      return c.pop ?? 0;
    };

    list.sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av === -1 && bv === -1) return 0;
      if (av === -1) return 1;
      if (bv === -1) return -1;
      return worldSortAsc ? av - bv : bv - av;
    });
    return list;
  });

  let inspectedCountry = $derived(COUNTRY_BY_ISO3[inspectedIso3] ?? COUNTRY_BY_ISO3.CHE);
  let franceCountry = $derived(COUNTRY_BY_ISO3.FRA);

  // Tab 3 leaderboards
  let topWedge = $derived([...DETAILED_COUNTRIES].sort((a, b) => (b.tax?.taxWedge ?? 0) - (a.tax?.taxWedge ?? 0)).slice(0, 8));
  let lowWedge = $derived([...DETAILED_COUNTRIES].sort((a, b) => (a.tax?.taxWedge ?? 99) - (b.tax?.taxWedge ?? 99)).slice(0, 8));
  let topMedianEu = $derived([...DETAILED_COUNTRIES].filter((c) => c.region === 'ECS').sort((a, b) => (b.tax?.medNetMo ?? 0) - (a.tax?.medNetMo ?? 0)).slice(0, 10));
  let lowGiniWorld = $derived(ALL_WORLD_COUNTRIES.filter((c) => c.gini && c.pop > 1_000_000).sort((a, b) => (a.gini ?? 99) - (b.gini ?? 99)).slice(0, 8));
  let highGiniWorld = $derived(ALL_WORLD_COUNTRIES.filter((c) => c.gini && c.pop > 1_000_000).sort((a, b) => (b.gini ?? 0) - (a.gini ?? 0)).slice(0, 8));

  function toggleCountry(iso3: string) {
    if (selectedIso3.includes(iso3)) {
      if (selectedIso3.length > 2) selectedIso3 = selectedIso3.filter((c) => c !== iso3);
    } else if (selectedIso3.length < 5) {
      selectedIso3 = [...selectedIso3, iso3];
    } else {
      selectedIso3 = [...selectedIso3.slice(0, 4), iso3];
    }
  }

  function addSelectedCountry() {
    if (addCountryIso && !selectedIso3.includes(addCountryIso)) {
      toggleCountry(addCountryIso);
    }
  }

  function setWorldSortCol(col: typeof worldSort) {
    if (worldSort === col) worldSortAsc = !worldSortAsc;
    else {
      worldSort = col;
      worldSortAsc = col === 'gini';
    }
  }

  function fmtPop(n: number): string {
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} Md`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M`;
    if (n >= 1_000) return `${Math.round(n / 1_000)} k`;
    return String(n);
  }

  let shareCardSpec = $derived.by((): SocialCardSpec => {
    const top4 = selectedSims.slice(0, 4);
    return {
      kicker: L(`COMPARAISON INTERNATIONALE · ${fmtEur(grossEur, lang, 0)} BRUT`, `INTERNATIONAL COMPARISON · ${fmtEur(grossEur, lang, 0)} GROSS`),
      title: top4.map((s) => `${getCountryName(s.country, lang)}`).join(' vs '),
      subtitle: L(
        `Net mensuel estimé (après IR & cotisations) pour ${fmtEur(grossEur, lang, 0)} brut/an · ${worldRank.labelFr}`,
        `Estimated monthly net take-home for ${fmtEur(grossEur, lang, 0)} gross/yr · ${worldRank.labelEn}`,
      ),
      metrics: top4.map((s) => ({
        label: `${getCountryName(s.country, lang)} (${s.taxWedgePct.toFixed(0)} % coin)`,
        value: `${fmtEur(s.netMonthlyEur, lang, 0)}/m`,
        tone: s.country.iso3 === 'FRA' ? 'blue' : s.netMonthlyEur >= fraSim.netMonthlyEur ? 'good' : 'default',
      })),
      footerLeft: L('Données Banque Mondiale (211 pays) & OCDE Taxing Wages', 'World Bank (211 countries) & OECD Taxing Wages'),
      footerRight: 'impots.dev/monde',
    };
  });
</script>

<section class="wd-shell">
  <!-- Interactive 3D Tax & Inequality Globe (HistoGlobe 2024 borders) -->
  <WorldTaxGlobe
    {lang}
    {grossEur}
    {selectedIso3}
    onToggleCompare={(iso) => toggleCountry(iso)}
    onOpenProofs={() => { activeTab = 'proofs'; }}
  />

  <!-- Top Workspace Tabs -->
  <div class="wd-tabs-row">
    <div class="wd-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={activeTab === 'compare'} class="wd-tab {activeTab === 'compare' ? 'is-active' : ''}" onclick={() => (activeTab = 'compare')}>
        {L(`Salaire & Impôts (${DETAILED_COUNTRIES.length} pays)`, `Salary & Taxes (${DETAILED_COUNTRIES.length} countries)`)}
      </button>
      <button type="button" role="tab" aria-selected={activeTab === 'expat'} class="wd-tab {activeTab === 'expat' ? 'is-active' : ''}" onclick={() => (activeTab = 'expat')}>
        {L('Expatriation & Frontalier', 'Expatriation & Commuter')}
      </button>
      <button type="button" role="tab" aria-selected={activeTab === 'world'} class="wd-tab {activeTab === 'world' ? 'is-active' : ''}" onclick={() => (activeTab = 'world')}>
        {L(`Tous les pays (${WORLD_BENCHMARKS_META.totalCountries})`, `All Countries (${WORLD_BENCHMARKS_META.totalCountries})`)}
      </button>
      <button type="button" role="tab" aria-selected={activeTab === 'rankings'} class="wd-tab {activeTab === 'rankings' ? 'is-active' : ''}" onclick={() => (activeTab = 'rankings')}>
        {L('Classements UE & Monde', 'EU & World Rankings')}
      </button>
      <button type="button" role="tab" aria-selected={activeTab === 'proofs'} class="wd-tab {activeTab === 'proofs' ? 'is-active' : ''}" onclick={() => (activeTab = 'proofs')}>
        {L(`Preuves Lean 4 (${worldLeanProofs.countryCount})`, `Lean 4 Proofs (${worldLeanProofs.countryCount})`)}
      </button>
    </div>
    <button type="button" class="btn btn-primary wd-share-btn" onclick={() => { shareOpen = true; }}>
      {L('Partager en PNG', 'Share PNG')}
    </button>
  </div>

  <!-- Global Humanity Position Strip -->
  <div class="wd-global-strip">
    <div class="wd-global-copy">
      <span class="wd-global-badge">{isEn ? worldRank.labelEn : worldRank.labelFr}</span>
      <span>
        {L(
          `Avec ${fmtEur(fraSim.netAnnualEur, lang, 0)} net/an (base France pour ${fmtEur(grossEur, lang, 0)} brut), vous gagnez ×${worldRank.ratioToWorldMedian} le revenu médian mondial (~${fmtEur(worldRank.worldMedianAnnualEur, lang, 0)}/an PPA).`,
          `At ${fmtEur(fraSim.netAnnualEur, lang, 0)} net/yr (France baseline for ${fmtEur(grossEur, lang, 0)} gross), you earn ×${worldRank.ratioToWorldMedian} the global median income (~${fmtEur(worldRank.worldMedianAnnualEur, lang, 0)}/yr PPP).`,
        )}
      </span>
    </div>
    <a href={localePath(lang, '/reperes')} class="wd-global-link">
      {L('Déciles France D1–P99 →', 'France D1–P99 deciles →')}
    </a>
  </div>

  {#if activeTab === 'compare'}
    <!-- TAB 1: 47-COUNTRY SALARY & TAX COMPARATOR -->
    <div class="wd-panel">
      <div class="wd-controls">
        <div class="wd-salary-box">
          <label class="wd-lbl" for="wd-gross">
            <span>{L('Salaire brut annuel à comparer (€)', 'Annual gross salary to compare (€)')}</span>
            <strong>{fmtEur(grossEur, lang, 0)}</strong>
          </label>
          <div class="wd-slider-row">
            <input id="wd-gross" type="range" min="20000" max="250000" step="2000" bind:value={grossEur} />
            <input type="number" min="10000" max="1000000" step="1000" bind:value={grossEur} aria-label="Salaire brut" />
          </div>
          <div class="wd-quick-amts">
            {#each [35000, 60000, 100000, 180000] as amt}
              <button type="button" class="pill {grossEur === amt ? 'active' : ''}" onclick={() => (grossEur = amt)}>
                {fmtNum(amt / 1000, lang)}k €
              </button>
            {/each}
          </div>
        </div>

        <div class="wd-packs-box">
          <span class="wd-lbl">{L('Groupes rapides (2 à 5 pays) :', 'Quick comparison packs (2–5 countries):')}</span>
          <div class="wd-packs">
            <button type="button" class="pill" onclick={() => (selectedIso3 = ['FRA', 'DEU', 'CHE', 'ESP', 'BEL'])}>{L('Voisins (FR·DE·CH·ES·BE)', 'Neighbors (FR·DE·CH·ES·BE)')}</button>
            <button type="button" class="pill" onclick={() => (selectedIso3 = ['FRA', 'GBR', 'USA', 'SGP', 'HKG'])}>{L('Hubs mondiaux (FR·UK·US·SG·HK)', 'Global hubs (FR·UK·US·SG·HK)')}</button>
            <button type="button" class="pill" onclick={() => (selectedIso3 = ['FRA', 'CHE', 'MCO', 'AND', 'ARE'])}>{L('Basse fiscalité (FR·CH·MC·AD·AE)', 'Low tax hubs (FR·CH·MC·AD·AE)')}</button>
            <button type="button" class="pill" onclick={() => (selectedIso3 = ['FRA', 'DNK', 'SWE', 'NOR', 'NLD'])}>{L('Nord Europe (FR·DK·SE·NO·NL)', 'Nordics (FR·DK·SE·NO·NL)')}</button>
            <button type="button" class="pill" onclick={() => (selectedIso3 = ['FRA', 'ESP', 'ITA', 'PRT', 'LUX'])}>{L('Sud & Lux (FR·ES·IT·PT·LU)', 'South & Lux (FR·ES·IT·PT·LU)')}</button>
          </div>
          <div class="wd-add-row">
            <select bind:value={addCountryIso} aria-label={L('Ajouter un pays', 'Add country')}>
              {#each DETAILED_COUNTRIES as c}
                <option value={c.iso3}>{countryFlag(c.iso2)} {getCountryName(c, lang)}</option>
              {/each}
            </select>
            <button type="button" class="btn btn-ghost wd-add-btn" onclick={addSelectedCountry}>
              {L('+ Comparer', '+ Compare')}
            </button>
          </div>
        </div>
      </div>

      <!-- Head-to-Head Comparison Cards -->
      <div class="wd-cards-grid">
        {#each selectedSims as sim}
          {@const diffNet = sim.netMonthlyEur - fraSim.netMonthlyEur}
          {@const sb = Math.max(1, sim.superbrutEur)}
          {@const pctNet = Math.round((sim.netAnnualEur / sb) * 100)}
          {@const pctPit = Math.round((sim.pitEur / sb) * 100)}
          {@const pctEmp = Math.round((sim.empSsEur / sb) * 100)}
          {@const pctEr = Math.max(0, 100 - pctNet - pctPit - pctEmp)}
          <article class="wd-c-card {sim.country.iso3 === 'FRA' ? 'is-fra' : ''}">
            <div class="wd-c-head">
              <div class="wd-c-name">
                <span class="wd-flag" aria-hidden="true">{countryFlag(sim.country.iso2)}</span>
                <div>
                  <a href={countryPagePath(sim.country, lang)} class="wd-card-title-link">
                    <strong>{getCountryName(sim.country, lang)}</strong>
                  </a>
                  <span class="wd-c-subline">
                    {sim.country.eu27 ? L('UE-27', 'EU-27') : sim.country.oecd ? L('OCDE', 'OECD') : L('Monde', 'World')}
                    {#if LEAN_BY_ISO3[sim.country.iso3]}
                      · <a
                        href={LEAN_BY_ISO3[sim.country.iso3].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="wd-lean-pill"
                        title={LEAN_BY_ISO3[sim.country.iso3].statutorySource}
                      >Lean 4 ✓</a>
                    {/if}
                  </span>
                </div>
              </div>
              {#if selectedIso3.length > 2}
                <button type="button" class="wd-c-rm" onclick={() => toggleCountry(sim.country.iso3)} title={L('Retirer', 'Remove')}>✕</button>
              {/if}
            </div>

            <div class="wd-c-main-kpi">
              <div>
                <strong class="wd-c-net">{fmtEur(sim.netMonthlyEur, lang, 0)}<span>/m</span></strong>
                <span class="wd-c-lbl">{L('Net en poche après IR', 'Net take-home / mo')}</span>
              </div>
              {#if sim.country.iso3 !== 'FRA'}
                <span class="wd-c-delta {diffNet >= 0 ? 'is-good' : 'is-alert'}">
                  {diffNet >= 0 ? '+' : '−'}{fmtEur(Math.abs(diffNet), lang, 0)} vs FR
                </span>
              {:else}
                <span class="wd-c-delta is-ref">{L('Référence Lean 4', 'Lean 4 baseline')}</span>
              {/if}
            </div>

            <div class="wd-c-ppp">
              <span>{L('Pouvoir d’achat (PPA FR)', 'Purchasing power (FR PPP)')}</span>
              <strong>
                {fmtEur(sim.netMonthlyPppFrEur, lang, 0)}/m
                <em>({sim.costOfLivingVsFrPct === 0 ? L('base FR', 'FR base') : `${sim.costOfLivingVsFrPct > 0 ? '+' : ''}${sim.costOfLivingVsFrPct}\u202f% ${L('prix', 'prices')}`})</em>
              </strong>
            </div>

            <!-- Superbrut stacked bar -->
            <div class="wd-stack">
              <div class="wd-stack-bar">
                <span style={`width:${pctNet}%; background:var(--blue);`} title="Net"></span>
                <span style={`width:${pctPit}%; background:var(--red);`} title="IR"></span>
                <span style={`width:${pctEmp}%; background:#475569;`} title="Cotis. sal."></span>
                <span style={`width:${pctEr}%; background:#94a3b8;`} title="Cotis. pat."></span>
              </div>
              <div class="wd-stack-meta">
                <span>{L('Superbrut', 'Employer cost')}: <strong>{fmtEur(sim.superbrutEur, lang, 0)}</strong></span>
                <span>{L('Coin fiscal', 'Tax wedge')}: <strong>{sim.taxWedgePct.toFixed(1)}&#8239;%</strong></span>
              </div>
            </div>

            <div class="wd-c-specs">
              <span>{L('TVA', 'VAT')} <strong>{sim.country.tax?.vat}&#8239;%</strong></span>
              <span>{L('IS', 'CIT')} <strong>{sim.country.tax?.cit}&#8239;%</strong></span>
              <span>{L('PV', 'CGT')} <strong>{sim.country.tax?.cgt}&#8239;%</strong></span>
              <span>{L('Méd.', 'Med.')} <strong>{fmtEur(sim.country.tax?.medNetMo ?? 0, lang, 0)}</strong></span>
            </div>

            <p class="wd-c-note">{isEn ? sim.country.tax?.noteEn : sim.country.tax?.noteFr}</p>
          </article>
        {/each}
      </div>

      <!-- Full 47-Country Sortable Table -->
      <div class="wd-subhead">
        <h3>{L(`Comparaison complète sur ${allDetailedSims.length} économies (${fmtEur(grossEur, lang, 0)} brut/an)`, `Full ${allDetailedSims.length}-economy table (${fmtEur(grossEur, lang, 0)} gross/yr)`)}</h3>
        <div class="wd-scope-bar">
          <div class="wd-scope-pills">
            <button type="button" class="pill {tableScope === 'all' ? 'active' : ''}" onclick={() => (tableScope = 'all')}>{L(`Tous (${DETAILED_COUNTRIES.length})`, `All (${DETAILED_COUNTRIES.length})`)}</button>
            <button type="button" class="pill {tableScope === 'eu27' ? 'active' : ''}" onclick={() => (tableScope = 'eu27')}>{L('UE-27 (27)', 'EU-27 (27)')}</button>
            <button type="button" class="pill {tableScope === 'nonEu' ? 'active' : ''}" onclick={() => (tableScope = 'nonEu')}>{L('Europe hors UE', 'Non-EU Europe')}</button>
            <button type="button" class="pill {tableScope === 'world' ? 'active' : ''}" onclick={() => (tableScope = 'world')}>{L('Monde (hors Europe)', 'Rest of World')}</button>
          </div>
          <label class="wd-sort-lbl">
            <span>{L('Trier par :', 'Sort:')}</span>
            <select bind:value={tableSort}>
              <option value="net">{L('Net mensuel (€)', 'Monthly net (€)')}</option>
              <option value="ppp">{L('Pouvoir d’achat PPA', 'Purchasing power (PPP)')}</option>
              <option value="wedge">{L('Coin fiscal (du plus bas)', 'Tax wedge (lowest)')}</option>
              <option value="vat">{L('TVA (la plus basse)', 'VAT (lowest)')}</option>
              <option value="cit">{L('Impôt sociétés IS', 'Corporate tax (CIT)')}</option>
              <option value="med">{L('Salaire médian local', 'Local median wage')}</option>
            </select>
          </label>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Pays', 'Country')}</th>
              <th class="num">{L('Net / mois', 'Net / mo')}</th>
              <th class="num">{L('Équiv. PPA FR', 'FR PPP eq.')}</th>
              <th class="num">{L('Coin fiscal', 'Tax wedge')}</th>
              <th class="num">{L('TVA', 'VAT')}</th>
              <th class="num">{L('IS', 'CIT')}</th>
              <th class="num">{L('Salaire médian', 'Local median')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each allDetailedSims as s}
              {@const picked = selectedIso3.includes(s.country.iso3)}
              <tr class={s.country.iso3 === 'FRA' ? 'is-hi-row' : ''}>
                <td>
                  <a href={countryPagePath(s.country, lang)} class="wd-tbl-link">
                    <strong>{countryFlag(s.country.iso2)} {getCountryName(s.country, lang)}</strong>
                  </a>
                  {#if s.country.eu27}<span class="wd-mini-tag">{L('UE', 'EU')}</span>{/if}
                </td>
                <td class="num"><strong>{fmtEur(s.netMonthlyEur, lang, 0)}</strong></td>
                <td class="num" style="color:var(--blue); font-weight:600;">{fmtEur(s.netMonthlyPppFrEur, lang, 0)}</td>
                <td class="num">{s.taxWedgePct.toFixed(1)} %</td>
                <td class="num">{s.country.tax?.vat} %</td>
                <td class="num">{s.country.tax?.cit} %</td>
                <td class="num">{fmtEur(s.country.tax?.medNetMo ?? 0, lang, 0)}</td>
                <td class="num">
                  <button type="button" class="wd-row-btn {picked ? 'is-picked' : ''}" onclick={() => toggleCountry(s.country.iso3)}>
                    {picked ? '✓' : '+'}
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

  {:else if activeTab === 'expat'}
    <!-- TAB 2: EXPATRIATION, CAPITAL, WEALTH & FRONTALIER SIMULATOR -->
    <ExpatriationSimulator {lang} />

  {:else if activeTab === 'world'}
    <!-- TAB 2: ALL 211 WORLD COUNTRIES (LIVE WORLD BANK OPEN DATA) -->
    <div class="wd-panel">
      <!-- Head-to-head Inspector vs France -->
      {#if inspectedCountry && franceCountry}
        <div class="wd-inspect-box">
          <div class="wd-inspect-head">
            <strong>
              {countryFlag(franceCountry.iso2)} {getCountryName(franceCountry, lang)}
              <span class="muted">vs</span>
              {countryFlag(inspectedCountry.iso2)} {getCountryName(inspectedCountry, lang)}
            </strong>
            <span class="wd-inspect-src">World Bank API · {WORLD_BENCHMARKS_META.fetchedAt}</span>
          </div>
          <div class="wd-inspect-grid">
            <div class="wd-in-cell">
              <span>{L('PIB / habitant (PPA $)', 'GDP / capita (PPP $)')}</span>
              <strong>
                {inspectedCountry.gdpPpp ? `$${fmtNum(inspectedCountry.gdpPpp, lang)}` : '—'}
                <em>vs France ${fmtNum(franceCountry.gdpPpp ?? 0, lang)}</em>
              </strong>
            </div>
            <div class="wd-in-cell">
              <span>{L('Inégalités (Indice Gini)', 'Inequality (Gini index)')}</span>
              <strong>
                {inspectedCountry.gini ? `${inspectedCountry.gini}` : '—'}
                <em>vs France {franceCountry.gini ?? '31.5'}</em>
              </strong>
            </div>
            <div class="wd-in-cell">
              <span>{L('Part des 10 % les plus riches', 'Top 10% income share')}</span>
              <strong>
                {inspectedCountry.top10 ? `${inspectedCountry.top10} %` : '—'}
                <em>vs France {franceCountry.top10 ?? '25.5'} %</em>
              </strong>
            </div>
            <div class="wd-in-cell">
              <span>{L('Espérance de vie', 'Life expectancy')}</span>
              <strong>
                {inspectedCountry.lifeExp ? `${inspectedCountry.lifeExp} ans` : '—'}
                <em>vs France {franceCountry.lifeExp ?? '83.0'} ans</em>
              </strong>
            </div>
          </div>
        </div>
      {/if}

      <div class="wd-world-filters">
        <div class="wd-scope-pills">
          <button type="button" class="pill {worldRegion === 'ALL' ? 'active' : ''}" onclick={() => { worldRegion = 'ALL'; worldLimit = 60; }}>{L(`Monde (${WORLD_BENCHMARKS_META.totalCountries})`, `All World (${WORLD_BENCHMARKS_META.totalCountries})`)}</button>
          <button type="button" class="pill {worldRegion === 'EU27' ? 'active' : ''}" onclick={() => { worldRegion = 'EU27'; worldLimit = 60; }}>UE-27 (27)</button>
          <button type="button" class="pill {worldRegion === 'OECD' ? 'active' : ''}" onclick={() => { worldRegion = 'OECD'; worldLimit = 60; }}>OCDE (38)</button>
          <button type="button" class="pill {worldRegion === 'ECS' ? 'active' : ''}" onclick={() => { worldRegion = 'ECS'; worldLimit = 60; }}>{L('Europe & Asie centr.', 'Europe & C. Asia')}</button>
          <button type="button" class="pill {worldRegion === 'NAC_LCN' ? 'active' : ''}" onclick={() => { worldRegion = 'NAC_LCN'; worldLimit = 60; }}>{L('Amériques', 'Americas')}</button>
          <button type="button" class="pill {worldRegion === 'EAS_SAS' ? 'active' : ''}" onclick={() => { worldRegion = 'EAS_SAS'; worldLimit = 60; }}>{L('Asie-Pacifique', 'Asia-Pacific')}</button>
          <button type="button" class="pill {worldRegion === 'MEA_SSF' ? 'active' : ''}" onclick={() => { worldRegion = 'MEA_SSF'; worldLimit = 60; }}>{L('Afrique & Moyen-Orient', 'Africa & MENA')}</button>
        </div>
        <input
          type="search"
          class="wd-search"
          bind:value={worldQuery}
          placeholder={L('Rechercher parmi 211 pays (Japon, Brésil, Maroc, Suisse, Canada…)', 'Search 211 countries (Japan, Brazil, Morocco, Switzerland, Canada…)')}
        />
      </div>

      <p class="wd-count-note">
        {L(`Affichage de ${Math.min(worldLimit, filteredWorld.length)} sur ${filteredWorld.length} pays · Cliquez une ligne pour la comparer à la France.`, `Showing ${Math.min(worldLimit, filteredWorld.length)} of ${filteredWorld.length} countries · Click any row to compare with France.`)}
      </p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Pays', 'Country')}</th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('gdpPpp')}>{L('PIB/hab PPA ($)', 'GDP/cap PPP')} {worldSort === 'gdpPpp' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('tax')}>{L('Impôts (% PIB)', 'Tax (% GDP)')} {worldSort === 'tax' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('gini')}>{L('Gini', 'Gini')} {worldSort === 'gini' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('top10')}>{L('Part Top 10 %', 'Top 10%')} {worldSort === 'top10' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('lifeExp')}>{L('Esp. vie', 'Life exp.')} {worldSort === 'lifeExp' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
              <th class="num"><button type="button" class="wd-th-btn" onclick={() => setWorldSortCol('pop')}>{L('Population', 'Pop.')} {worldSort === 'pop' ? (worldSortAsc ? '▴' : '▾') : ''}</button></th>
            </tr>
          </thead>
          <tbody>
            {#each filteredWorld.slice(0, worldLimit) as c}
              {@const taxVal = c.tax?.totalTaxGdp ?? c.wbTaxGdp}
              <tr
                class="wd-click-row {c.iso3 === inspectedIso3 ? 'is-hi-row' : ''}"
                onclick={() => { inspectedIso3 = c.iso3; }}
              >
                <td>
                  <strong>{countryFlag(c.iso2)} {getCountryName(c, lang)}</strong>
                  {#if c.eu27}<span class="wd-mini-tag">UE</span>{/if}
                </td>
                <td class="num"><strong>{c.gdpPpp ? `$${fmtNum(c.gdpPpp, lang)}` : '—'}</strong></td>
                <td class="num">{taxVal !== undefined ? `${taxVal.toFixed(1)} %` : '—'}</td>
                <td class="num">{c.gini !== undefined ? c.gini.toFixed(1) : '—'}</td>
                <td class="num">{c.top10 !== undefined ? `${c.top10.toFixed(1)} %` : '—'}</td>
                <td class="num">{c.lifeExp !== undefined ? `${c.lifeExp.toFixed(1)}` : '—'}</td>
                <td class="num muted">{fmtPop(c.pop)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if filteredWorld.length > worldLimit}
        <div class="wd-more-wrap">
          <button type="button" class="btn btn-ghost" onclick={() => { worldLimit = filteredWorld.length; }}>
            {L(`Afficher tous les ${filteredWorld.length} pays`, `Show all ${filteredWorld.length} countries`)}
          </button>
        </div>
      {/if}
    </div>

  {:else if activeTab === 'rankings'}
    <!-- TAB 3: LEADERBOARDS & EXTREMES -->
    <div class="wd-rank-grid">
      <section class="wd-rank-card">
        <h3>{L('Salaires nets médians les plus élevés en Europe', 'Highest median monthly net wages in Europe')}</h3>
        <div class="wd-rank-list">
          {#each topMedianEu as c}
            <div class="wd-rank-row {c.iso3 === 'FRA' ? 'is-fra' : ''}">
              <span class="wd-rk-name">{countryFlag(c.iso2)} {getCountryName(c, lang)}</span>
              <div class="wd-rk-track"><div class="wd-rk-fill" style={`width:${Math.round(((c.tax?.medNetMo ?? 0) / 5700) * 100)}%;`}></div></div>
              <strong>{fmtEur(c.tax?.medNetMo ?? 0, lang, 0)}/m</strong>
            </div>
          {/each}
        </div>
      </section>

      <section class="wd-rank-card">
        <h3>{L('Coin fiscal OCDE le plus élevé (travail)', 'Highest OECD labor tax wedge')}</h3>
        <div class="wd-rank-list">
          {#each topWedge as c}
            <div class="wd-rank-row {c.iso3 === 'FRA' ? 'is-fra' : ''}">
              <span class="wd-rk-name">{countryFlag(c.iso2)} {getCountryName(c, lang)}</span>
              <div class="wd-rk-track"><div class="wd-rk-fill is-red" style={`width:${Math.round(((c.tax?.taxWedge ?? 0) / 56) * 100)}%;`}></div></div>
              <strong>{c.tax?.taxWedge.toFixed(1)} %</strong>
            </div>
          {/each}
        </div>
      </section>

      <section class="wd-rank-card">
        <h3>{L(`Pays les moins taxés sur le travail (${DETAILED_COUNTRIES.length} économies)`, `Lowest labor tax wedge (${DETAILED_COUNTRIES.length} economies)`)}</h3>
        <div class="wd-rank-list">
          {#each lowWedge as c}
            <div class="wd-rank-row">
              <span class="wd-rk-name">{countryFlag(c.iso2)} {getCountryName(c, lang)}</span>
              <div class="wd-rk-track"><div class="wd-rk-fill is-green" style={`width:${Math.max(4, Math.round(((c.tax?.taxWedge ?? 0) / 56) * 100))}%;`}></div></div>
              <strong>{c.tax?.taxWedge.toFixed(1)} %</strong>
            </div>
          {/each}
        </div>
      </section>

      <section class="wd-rank-card">
        <h3>{L('Pays les plus égalitaires vs inégalitaires (Gini · > 1 M hab.)', 'Most equal vs most unequal (Gini · >1M pop.)')}</h3>
        <div class="wd-gini-split">
          <div>
            <span class="wd-gini-lbl">{L('Gini le plus faible (plus égalitaire)', 'Lowest Gini (most equal)')}</span>
            {#each lowGiniWorld.slice(0, 5) as c}
              <div class="wd-gini-row">
                <span>{countryFlag(c.iso2)} {getCountryName(c, lang)}</span>
                <strong style="color:var(--green);">{c.gini?.toFixed(1)}</strong>
              </div>
            {/each}
          </div>
          <div>
            <span class="wd-gini-lbl">{L('Gini le plus élevé (plus inégalitaire)', 'Highest Gini (most unequal)')}</span>
            {#each highGiniWorld.slice(0, 5) as c}
              <div class="wd-gini-row">
                <span>{countryFlag(c.iso2)} {getCountryName(c, lang)}</span>
                <strong style="color:var(--red);">{c.gini?.toFixed(1)}</strong>
              </div>
            {/each}
          </div>
        </div>
      </section>
    </div>

  {:else}
    <!-- TAB 4: LEAN 4 FORMAL PROOFS (47 COUNTRIES · 53 THEOREMS · 0 SORRY) -->
    <div class="wd-panel" id="proofs">
      <div class="wd-proof-banner">
        <div>
          <div class="wd-proof-status">
            <span class="wd-proof-ok">✓ 0 sorry</span>
            <span class="wd-proof-meta">{worldLeanProofs.leanToolchain} · {worldLeanProofs.theoremCount} {L('théorèmes vérifiés', 'verified theorems')} · {worldLeanProofs.countryCount} {L('pays', 'countries')}</span>
          </div>
          <div class="wd-cov-badges">
            <span>27/27 {L('UE-27', 'EU-27')}</span>
            <span>38/38 {L('OCDE', 'OECD')}</span>
            <span>19/19 G20</span>
            <span>6/6 {L('CCG', 'GCC')}</span>
          </div>
          <h3>{L('Vérification formelle Lean 4 des barèmes européens et mondiaux', 'Lean 4 Formal Verification of European & World Tax Schedules')}</h3>
          <p class="wd-proof-lead">
            {L(
              `Chaque modèle fiscal des ${worldLeanProofs.countryCount} économies comparées (les 27 États membres de l’UE + ${worldLeanProofs.countryCount - 27} grandes économies mondiales) est compilé et prouvé sans aucun axiome ni sorry par le noyau Lean 4 en arithmétique entière exacte (points de base, 0 flottant).`,
              `Every one of the ${worldLeanProofs.countryCount} modeled economies (all 27 EU Member States + ${worldLeanProofs.countryCount - 27} major global economies) is compiled and verified with zero sorrys in the Lean 4 kernel using exact integer basis-point arithmetic.`,
            )}
          </p>
        </div>
        <a href={worldLeanProofs.repoBaseUrl} target="_blank" rel="noopener noreferrer" class="btn btn-ghost wd-proof-gh">
          {L('Inspecter lean/ImpotsLean/World ↗', 'Browse lean/ImpotsLean/World ↗')}
        </a>
      </div>

      <!-- Universal Master Invariants -->
      <div class="wd-univ-grid">
        {#each worldLeanProofs.universalTheorems as ut}
          <a href={ut.url} target="_blank" rel="noopener noreferrer" class="wd-univ-card">
            <span class="wd-univ-check" aria-hidden="true">✓</span>
            <div>
              <strong>{isEn ? ut.labelEn : ut.labelFr}</strong>
              <code>{ut.name}</code>
            </div>
          </a>
        {/each}
      </div>

      <!-- Featured Formally Verified International Traps & Laws -->
      <div class="wd-subhead">
        <h3>{L('Anomalies, falaises et lois internationales prouvées par Lean 4', 'Formally Proven International Tax Traps & Statutory Theorems')}</h3>
      </div>
      <div class="wd-traps-grid">
        {#each worldLeanProofs.featuredTraps as trap}
          <article class="wd-trap-card">
            <div class="wd-trap-head">
              <span class="wd-trap-badge">{trap.iso2 === 'EU' ? '🇪🇺' : countryFlag(trap.iso2)} {isEn ? trap.badgeEn : trap.badgeFr}</span>
              <a href={trap.lawUrl} target="_blank" rel="noopener noreferrer" class="wd-trap-law">{trap.law} ↗</a>
            </div>
            <h4>{isEn ? trap.titleEn : trap.titleFr}</h4>
            <p>{isEn ? trap.descEn : trap.descFr}</p>
            <a href={trap.url} target="_blank" rel="noopener noreferrer" class="wd-trap-link">
              <code>theorem {trap.theorem}</code>
              <span>↗</span>
            </a>
          </article>
        {/each}
      </div>

      <!-- Full 47-Country Verified Registry -->
      <div class="wd-subhead">
        <h3>{L(`Registre des ${worldLeanProofs.countryCount} modèles prouvés en Lean 4`, `Registry of All ${worldLeanProofs.countryCount} Lean 4 Verified Countries`)}</h3>
        <div class="wd-scope-bar">
          <div class="wd-scope-pills">
            <button type="button" class="pill {proofScope === 'all' ? 'active' : ''}" onclick={() => (proofScope = 'all')}>{L(`Tous (${worldLeanProofs.countryCount})`, `All (${worldLeanProofs.countryCount})`)}</button>
            <button type="button" class="pill {proofScope === 'eu27' ? 'active' : ''}" onclick={() => (proofScope = 'eu27')}>{L('UE-27 (27)', 'EU-27 (27)')}</button>
            <button type="button" class="pill {proofScope === 'world' ? 'active' : ''}" onclick={() => (proofScope = 'world')}>{L(`Hors UE & Monde (${worldLeanProofs.countryCount - 27})`, `Non-EU & World (${worldLeanProofs.countryCount - 27})`)}</button>
          </div>
          <input
            type="search"
            class="wd-search"
            bind:value={proofQuery}
            placeholder={L('Filtrer pays ou loi (ex: EStG, IRC, Suisse)…', 'Filter country or statute (e.g. EStG, IRC)…')}
            aria-label={L('Filtrer les preuves', 'Filter proofs')}
          />
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Pays', 'Country')}</th>
              <th>{L('Texte légal formalisé', 'Formalized Statutory Law')}</th>
              <th>{L('Propriétés prouvées (∀)', 'Kernel-Proven Properties (∀)')}</th>
              <th class="num">{L('Code Lean 4', 'Lean 4 Source')}</th>
            </tr>
          </thead>
          <tbody>
            {#each filteredProofCountries as pc}
              {@const meta = COUNTRY_BY_ISO3[pc.iso3]}
              <tr class={pc.iso3 === 'FRA' ? 'is-hi-row' : ''}>
                <td>
                  <strong>{meta ? `${countryFlag(meta.iso2)} ${getCountryName(meta, lang)}` : pc.iso3}</strong>
                  {#if pc.eu27}<span class="wd-mini-tag">{L('UE', 'EU')}</span>{/if}
                </td>
                <td class="wd-law-cell">
                  <div>{pc.statutorySource}</div>
                  <a href={pc.officialUrl} target="_blank" rel="noopener noreferrer" class="wd-off-link">
                    {pc.officialLabel} ↗
                  </a>
                </td>
                <td>
                  <div class="wd-prop-tags">
                    <span class="wd-ptag">{L('Bien formé', 'Well-formed')}</span>
                    <span class="wd-ptag">{L('Monotone ∀', 'Monotone ∀')}</span>
                    <span class="wd-ptag">{L('Marg. ≤ max', 'Marg. ≤ max')}</span>
                    {#if pc.hasSsCap}
                      <span class="wd-ptag is-cap">{L(`Plafond SS ${fmtEur(pc.ssCapEur, lang, 0)}`, `SS cap ${fmtEur(pc.ssCapEur, lang, 0)}`)}</span>
                    {/if}
                    {#if pc.eu27}
                      <span class="wd-ptag is-eu">{L('TVA ≥ 15 % UE', 'EU VAT ≥ 15%')}</span>
                    {/if}
                  </div>
                </td>
                <td class="num">
                  <a href={pc.url} target="_blank" rel="noopener noreferrer" class="wd-src-link">
                    {pc.file}:{pc.line} ↗
                  </a>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- Institutional & Legal Primary Sources -->
      <div class="wd-subhead">
        <h3>{L('Sources primaires internationales & API Open Data', 'Primary Institutional Sources & Open-Data API')}</h3>
      </div>
      <div class="wd-src-grid">
        {#each worldLeanProofs.institutionalSources as src}
          <a href={src.url} target="_blank" rel="noopener noreferrer" class="wd-src-card">
            <strong>{src.name} ↗</strong>
            <span>{isEn ? src.scopeEn : src.scopeFr}</span>
          </a>
        {/each}
      </div>

      <!-- Public Open-Data API & Embeddable Widget Bar -->
      <div class="wd-api-bar">
        <div class="wd-api-links">
          <strong>{L('API Open Data (JSON · CORS *) :', 'Open-Data API (JSON · CORS *):')}</strong>
          <a href="/api/world-summary.json" target="_blank" rel="noopener noreferrer">/api/world-summary.json</a>
          <a href="/api/lean-proofs.json" target="_blank" rel="noopener noreferrer">/api/lean-proofs.json</a>
          <a href="/api/france-2026.json" target="_blank" rel="noopener noreferrer">/api/france-2026.json</a>
        </div>
        <div class="wd-api-embed">
          <a href="/embed/monde/" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" style="font-size:0.75rem; padding:5px 10px;">
            {L('Aperçu Widget Embed ↗', 'Preview Embed Widget ↗')}
          </a>
          <button type="button" class="btn btn-primary" style="font-size:0.75rem; padding:5px 10px;" onclick={copyEmbedCode}>
            {embedCopied ? L('✓ Code <iframe> copié !', '✓ <iframe> copied!') : L('Copier l’iframe Globe 3D', 'Copy 3D Globe <iframe>')}
          </button>
        </div>
      </div>
    </div>
  {/if}

  <p class="wd-disclaimer">
    {L(
      `Sources : ${WORLD_BENCHMARKS_META.sources.taxModels} · ${WORLD_BENCHMARKS_META.sources.worldBank} (extraction ${WORLD_BENCHMARKS_META.fetchedAt}). Les simulations internationales (hors France qui utilise notre noyau Lean 4 exact) sont des modèles barémiques célibataire indicatifs pour comparer les ordres de grandeur fiscaux et de pouvoir d’achat.`,
      `Sources: ${WORLD_BENCHMARKS_META.sources.taxModels} · World Bank Open Data API (${WORLD_BENCHMARKS_META.fetchedAt}). Non-France salary estimates use simplified single-earner statutory models for directional cross-country tax and PPP comparisons.`,
    )}
  </p>
</section>

<ShareCardModal
  open={shareOpen}
  {lang}
  cardSpec={shareCardSpec}
  shareUrl={`https://impots.dev${localePath(lang, '/monde')}`}
  shareText={`${shareCardSpec.title} (${fmtEur(grossEur, lang, 0)} brut) — comparateur fiscal Europe & Monde (211 pays) sur impots.dev`}
  filename="impots-dev-comparateur-monde-2026.png"
  onClose={() => { shareOpen = false; }}
/>

<style>
  .wd-shell {
    display: flex;
    flex-direction: column;
    gap: 18px;
    margin-top: 20px;
    container-type: inline-size;
  }
  .wd-tabs-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .wd-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .wd-tab {
    padding: 8px 14px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
  }
  .wd-tab.is-active {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }
  .wd-share-btn {
    padding: 8px 14px;
    font-size: 0.82rem;
  }

  .wd-global-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    padding: 11px 14px;
    border: 1px solid var(--border);
    border-left: 3px solid var(--blue);
    border-radius: var(--radius);
    background: var(--surface);
    font-size: 0.82rem;
    color: var(--text-soft);
  }
  .wd-global-copy {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .wd-global-badge {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.07);
    border: 1px solid rgba(0, 0, 145, 0.2);
    padding: 2px 8px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .wd-global-link {
    font-weight: 700;
    color: var(--blue);
    white-space: nowrap;
  }

  .wd-panel {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .wd-controls {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 18px 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border);
  }
  @container (max-width: 780px) {
    .wd-controls { grid-template-columns: 1fr; }
  }
  .wd-salary-box,
  .wd-packs-box {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  .wd-lbl {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-soft);
  }
  .wd-lbl strong {
    font-family: var(--mono);
    color: var(--blue);
  }
  .wd-slider-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .wd-slider-row input[type="range"] { flex: 1; accent-color: var(--blue); }
  .wd-slider-row input[type="number"] { width: 120px; flex: 0 0 120px; font-family: var(--mono); }
  .wd-quick-amts,
  .wd-packs,
  .wd-scope-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .wd-add-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 2px;
  }
  .wd-add-row select {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 36px;
    font-size: 0.84rem;
  }
  .wd-add-btn {
    padding: 6px 12px;
    min-height: 36px;
    font-size: 0.8rem;
    white-space: nowrap;
  }

  /* Head-to-Head Cards */
  .wd-cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 12px;
  }
  .wd-c-card {
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    padding: 13px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .wd-c-card.is-fra {
    border-color: var(--blue);
    background: rgba(0, 0, 145, 0.025);
  }
  .wd-c-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
  }
  .wd-c-name {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .wd-flag { font-size: 1.35rem; line-height: 1; }
  .wd-c-name strong {
    display: block;
    font-size: 0.94rem;
    color: var(--text);
    line-height: 1.2;
  }
  .wd-c-name span {
    font-family: var(--mono);
    font-size: 0.68rem;
    color: var(--muted);
  }
  .wd-c-rm {
    border: none;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    font-size: 12px;
    padding: 2px 4px;
  }
  .wd-c-rm:hover { color: var(--red); }

  .wd-c-main-kpi {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 8px;
  }
  .wd-c-net {
    display: block;
    font-family: var(--serif);
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text);
    line-height: 1.1;
  }
  .wd-c-net span { font-size: 0.85rem; color: var(--muted); font-weight: 400; }
  .wd-c-lbl { font-size: 0.72rem; color: var(--text-soft); }
  .wd-c-delta {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .wd-c-delta.is-good { color: var(--green); background: rgba(15, 107, 75, 0.1); }
  .wd-c-delta.is-alert { color: var(--red); background: rgba(201, 25, 30, 0.08); }
  .wd-c-delta.is-ref { color: var(--blue); background: rgba(0, 0, 145, 0.08); }

  .wd-c-ppp {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 5px;
    background: var(--surface);
    border: 1px solid var(--border);
    font-size: 0.74rem;
  }
  .wd-c-ppp span { color: var(--muted); }
  .wd-c-ppp strong { font-family: var(--mono); color: var(--text); }
  .wd-c-ppp em { font-style: normal; color: var(--muted); font-weight: 400; font-size: 0.68rem; }

  .wd-stack { display: flex; flex-direction: column; gap: 5px; }
  .wd-stack-bar {
    display: flex;
    height: 7px;
    border-radius: 99px;
    overflow: hidden;
    background: var(--surface-2);
  }
  .wd-stack-meta {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 8px;
    font-size: 0.71rem;
    color: var(--text-soft);
    font-family: var(--mono);
  }
  .wd-stack-meta strong { white-space: nowrap; }
  .wd-c-specs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    font-family: var(--mono);
    font-size: 0.7rem;
    color: var(--muted);
  }
  .wd-c-specs strong { color: var(--text); }
  .wd-c-note {
    margin: 0;
    font-size: 0.74rem;
    line-height: 1.4;
    color: var(--text-soft);
  }

  .wd-subhead {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }
  .wd-subhead h3 { margin: 0; font-size: 1.04rem; }
  .wd-scope-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .wd-sort-lbl {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--muted);
  }
  .wd-sort-lbl select { min-height: 34px; font-size: 0.8rem; }
  .wd-mini-tag {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 5px;
    border-radius: 3px;
    background: rgba(0, 0, 145, 0.08);
    color: var(--blue);
    font-family: var(--mono);
    font-size: 0.65rem;
    font-weight: 700;
  }
  .wd-row-btn {
    width: 26px;
    height: 26px;
    border-radius: 4px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-weight: 700;
    cursor: pointer;
  }
  .wd-row-btn.is-picked {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }

  /* Tab 2: 211 Countries */
  .wd-inspect-box {
    border: 1px solid rgba(0, 0, 145, 0.25);
    border-radius: 8px;
    background: rgba(0, 0, 145, 0.03);
    padding: 13px 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .wd-inspect-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .wd-inspect-head strong { font-size: 0.98rem; }
  .wd-inspect-src { font-family: var(--mono); font-size: 0.7rem; color: var(--muted); }
  .wd-inspect-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  @container (max-width: 720px) {
    .wd-inspect-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .wd-in-cell {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 9px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
  }
  .wd-in-cell span { font-size: 0.72rem; color: var(--muted); }
  .wd-in-cell strong { font-family: var(--mono); font-size: 0.92rem; color: var(--text); }
  .wd-in-cell em { display: block; font-style: normal; font-size: 0.7rem; color: var(--blue); font-weight: 500; }

  .wd-world-filters {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .wd-search {
    max-width: 460px;
    width: 100%;
    min-height: 38px;
  }
  .wd-count-note {
    margin: 0;
    font-size: 0.78rem;
    color: var(--muted);
  }
  .wd-th-btn {
    background: transparent;
    border: none;
    padding: 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
    font-weight: 700;
  }
  .wd-th-btn:hover { color: var(--blue); }
  .wd-click-row { cursor: pointer; }
  .wd-click-row:hover { background: var(--surface-2); }
  .wd-more-wrap { display: flex; justify-content: center; }

  /* Tab 3: Rankings */
  .wd-rank-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  @container (max-width: 780px) {
    .wd-rank-grid { grid-template-columns: 1fr; }
  }
  .wd-rank-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .wd-rank-card h3 { margin: 0; font-size: 1rem; }
  .wd-rank-list { display: flex; flex-direction: column; gap: 7px; }
  .wd-rank-row {
    display: grid;
    grid-template-columns: 140px minmax(0, 1fr) 74px;
    align-items: center;
    gap: 10px;
    font-size: 0.8rem;
  }
  .wd-rank-row.is-fra { font-weight: 700; color: var(--blue); }
  .wd-rk-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .wd-rk-track {
    height: 7px;
    border-radius: 99px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    overflow: hidden;
  }
  .wd-rk-fill { height: 100%; border-radius: 99px; background: var(--blue); }
  .wd-rk-fill.is-red { background: var(--red); }
  .wd-rk-fill.is-green { background: var(--green); }
  .wd-rank-row strong { font-family: var(--mono); text-align: right; font-size: 0.78rem; }

  .wd-gini-split {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  @media (max-width: 520px) {
    .wd-gini-split { grid-template-columns: 1fr; }
  }
  .wd-gini-lbl {
    display: block;
    font-family: var(--mono);
    font-size: 0.7rem;
    color: var(--muted);
    margin-bottom: 6px;
  }
  .wd-gini-row {
    display: flex;
    justify-content: space-between;
    padding: 5px 0;
    border-bottom: 1px solid var(--border);
    font-size: 0.8rem;
  }
  .wd-disclaimer {
    margin: 0;
    font-size: 0.76rem;
    line-height: 1.5;
    color: var(--muted);
  }

  /* Lean 4 Proofs Tab & Badges */
  .wd-c-subline { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .wd-lean-pill {
    font-family: var(--mono);
    font-size: 0.66rem;
    font-weight: 700;
    color: var(--green);
    text-decoration: none;
    padding: 0 4px;
    border-radius: 3px;
    background: rgba(15, 107, 75, 0.09);
  }
  .wd-lean-pill:hover { background: rgba(15, 107, 75, 0.18); text-decoration: none; }

  .wd-proof-banner {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 14px;
    padding: 16px 18px;
    border: 1px solid rgba(15, 107, 75, 0.25);
    border-radius: 8px;
    background: rgba(15, 107, 75, 0.04);
  }
  .wd-proof-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .wd-proof-ok {
    font-family: var(--mono);
    font-size: 0.74rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 99px;
    background: var(--green);
    color: #fff;
  }
  .wd-proof-meta {
    font-family: var(--mono);
    font-size: 0.74rem;
    color: var(--text-soft);
  }
  .wd-proof-banner h3 { margin: 0 0 6px; font-size: 1.05rem; }
  .wd-proof-lead { margin: 0; max-width: 68ch; font-size: 0.84rem; color: var(--text-soft); line-height: 1.5; }
  .wd-proof-gh { white-space: nowrap; font-size: 0.8rem; }

  .wd-univ-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 10px;
  }
  .wd-univ-card {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 11px 12px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
    text-decoration: none;
    color: var(--text);
    transition: border-color 0.12s ease;
  }
  .wd-univ-card:hover { border-color: var(--blue); text-decoration: none; }
  .wd-univ-check {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.11);
  }
  .wd-univ-card strong { display: block; font-size: 0.8rem; line-height: 1.35; margin-bottom: 4px; }
  .wd-univ-card code { font-family: var(--mono); font-size: 0.69rem; color: var(--blue); word-break: break-all; }

  .wd-traps-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 12px;
  }
  .wd-trap-card {
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    padding: 14px 15px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .wd-trap-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
  }
  .wd-trap-badge {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    background: rgba(0, 0, 145, 0.08);
    color: var(--blue);
  }
  .wd-trap-law {
    font-family: var(--mono);
    font-size: 0.68rem;
    color: var(--muted);
    text-decoration: none;
  }
  .wd-trap-law:hover { color: var(--blue); text-decoration: underline; }
  .wd-cov-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 8px;
  }
  .wd-cov-badges span {
    font-family: var(--mono);
    font-size: 0.69rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
    background: var(--bg);
    border: 1px solid rgba(15, 107, 75, 0.28);
    color: var(--green);
  }
  .wd-off-link {
    display: inline-block;
    margin-top: 2px;
    font-family: var(--mono);
    font-size: 0.68rem;
    color: var(--blue);
    text-decoration: none;
  }
  .wd-off-link:hover { text-decoration: underline; }
  .wd-src-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 10px;
  }
  .wd-src-card {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 11px 13px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
    text-decoration: none;
    color: var(--text);
  }
  .wd-src-card:hover { border-color: var(--blue); text-decoration: none; }
  .wd-src-card strong { font-size: 0.82rem; color: var(--blue); }
  .wd-src-card span { font-size: 0.75rem; color: var(--text-soft); line-height: 1.4; }
  .wd-card-title-link, .wd-tbl-link { color: inherit; text-decoration: none; }
  .wd-card-title-link:hover, .wd-tbl-link:hover { color: var(--blue); text-decoration: underline; }
  .wd-api-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--bg);
  }
  .wd-api-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 0.76rem;
  }
  .wd-api-links a {
    font-family: var(--mono);
    font-size: 0.72rem;
    padding: 2px 7px;
    border-radius: 4px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--blue);
    text-decoration: none;
  }
  .wd-api-links a:hover { border-color: var(--blue); }
  .wd-api-embed { display: flex; flex-wrap: wrap; gap: 6px; }
  .wd-trap-card h4 { margin: 0; font-size: 0.92rem; line-height: 1.32; color: var(--text); }
  .wd-trap-card p { margin: 0; font-size: 0.81rem; line-height: 1.48; color: var(--text-soft); flex: 1; }
  .wd-trap-link {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 9px;
    border-radius: 5px;
    background: var(--surface);
    border: 1px solid var(--border);
    text-decoration: none;
    font-family: var(--mono);
    font-size: 0.71rem;
    color: var(--blue);
  }
  .wd-trap-link:hover { border-color: var(--blue); text-decoration: none; }
  .wd-trap-link code { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .wd-law-cell { font-size: 0.79rem; color: var(--text-soft); max-width: 300px; }
  .wd-prop-tags { display: flex; flex-wrap: wrap; gap: 4px; }
  .wd-ptag {
    font-family: var(--mono);
    font-size: 0.66rem;
    padding: 1px 6px;
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--text-soft);
    white-space: nowrap;
  }
  .wd-ptag.is-cap { background: rgba(0, 0, 145, 0.08); color: var(--blue); }
  .wd-ptag.is-eu { background: rgba(15, 107, 75, 0.1); color: var(--green); }
  .wd-src-link {
    font-family: var(--mono);
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--blue);
    white-space: nowrap;
    text-decoration: none;
  }
  .wd-src-link:hover { text-decoration: underline; }
  @media (max-width: 640px) {
    .wd-panel { padding: 14px; }
    .wd-rank-row { grid-template-columns: 112px minmax(0, 1fr) 64px; gap: 6px; }
  }
</style>
