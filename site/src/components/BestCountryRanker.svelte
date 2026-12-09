<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { getGuestDraft, getUnlockedProfile } from '../lib/profileStore';
  import {
    COUNTRY_BY_ISO3,
    DETAILED_COUNTRIES,
    countryFlag,
    getCountryName,
    simulateCountrySalary,
    type WorldCountry,
  } from '../lib/worldCompare';
  import { countryPagePath } from '../lib/countrySlugs';
  import { calcCountryCapitalCryptoTax, calcCountryWealthTax } from '../lib/expatriationEngine';
  import treatiesData from '../data/bilateral_treaties.json';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  const TREATY_ISO3 = new Set(treatiesData.treaties.map((t) => t.partnerIso3));

  let grossSalaryEur = $state<number>(85000);
  let equityGainEur = $state<number>(20000);
  let cryptoGainEur = $state<number>(10000);
  let realEstateNetEur = $state<number>(300000);
  let financialPortfolioEur = $state<number>(250000);
  let metric = $state<'nominal' | 'ppp'>('ppp');
  let filterEuOnly = $state<boolean>(false);
  let filterLife80 = $state<boolean>(false);
  let filterZeroCgt = $state<boolean>(false);
  let filterFrTreaty = $state<boolean>(false);
  let showAll = $state<boolean>(false);

  onMount(() => {
    const p = getUnlockedProfile() ?? getGuestDraft();
    if (p) {
      if (p.salaireBrutAnnuel > 0) grossSalaryEur = Math.min(300000, Math.round(p.salaireBrutAnnuel));
      if (p.patrimoineImmobilierNet > 0) realEstateNetEur = Math.min(5000000, Math.round(p.patrimoineImmobilierNet));
      if (p.epargneFinanciere > 0) financialPortfolioEur = Math.min(5000000, Math.round(p.epargneFinanciere));
    }
  });

  const profilePresets = [
    {
      label: L('Salarié Tech 90 k€ + 15 k€ actions', 'Tech Employee €90k + €15k equity', 'Tech-Angestellter 90 k€ + 15 k€ Aktien', 'Tech 90 k€ + 15 k€ acciones'),
      sal: 90000,
      eq: 15000,
      cr: 5000,
      re: 250000,
      fin: 180000,
    },
    {
      label: L('Investisseur Crypto / Actions (200 k€ PV)', 'Crypto / Equity Investor (€200k gains)', 'Krypto- / Aktieninvestor (200 k€)', 'Inversor Cripto / Bolsa (200 k€)'),
      sal: 30000,
      eq: 120000,
      cr: 80000,
      re: 200000,
      fin: 900000,
    },
    {
      label: L('Patrimoine élevé (2,2 M€ immo + 1,5 M€ fin.)', 'HNW (€2.2M RE + €1.5M fin.)', 'Vermögend (2,2 M€ Immo + 1,5 M€ Fin.)', 'Alto patrimonio (2,2 M€ + 1,5 M€)'),
      sal: 120000,
      eq: 50000,
      cr: 0,
      re: 2200000,
      fin: 1500000,
    },
    {
      label: L('Freelance / Remote 65 k€', 'Remote / Freelance €65k', 'Remote / Freelancer 65 k€', 'Remoto / Freelance 65 k€'),
      sal: 65000,
      eq: 5000,
      cr: 2000,
      re: 0,
      fin: 80000,
    },
  ];

  interface RankedRow {
    country: WorldCountry;
    name: string;
    flag: string;
    laborNet: number;
    capTax: number;
    wealthTax: number;
    nominalNetKept: number;
    pppNetKept: number;
    scoreValue: number;
    deltaVsFr: number;
    effectiveTaxRatePct: number;
    hasTreaty: boolean;
    lifeExp: number | null;
    cgtPct: number;
  }

  let ranking = $derived.by(() => {
    const totalGrossInflow = grossSalaryEur + equityGainEur + cryptoGainEur;

    const evalCountry = (c: WorldCountry): Omit<RankedRow, 'deltaVsFr'> => {
      const labor = simulateCountrySalary(c, grossSalaryEur);
      const capTax = calcCountryCapitalCryptoTax(c, equityGainEur, cryptoGainEur, 18);
      const wealthTax = calcCountryWealthTax(c.iso3, realEstateNetEur, financialPortfolioEur);
      const nominalNetKept = Math.round(labor.netAnnualEur + equityGainEur + cryptoGainEur - capTax - wealthTax);

      // PPP scaling factor from labor simulation (France-equivalent purchasing power)
      const pppFactor = labor.netAnnualEur > 0 ? (labor.netMonthlyPppFrEur * 12) / labor.netAnnualEur : 1;
      const pppNetKept = Math.round(nominalNetKept * Math.max(0.45, Math.min(2.8, pppFactor)));

      const totalTaxes = Math.max(0, totalGrossInflow - nominalNetKept);
      const effectiveTaxRatePct = totalGrossInflow > 0 ? Math.round((totalTaxes / totalGrossInflow) * 1000) / 10 : 0;

      return {
        country: c,
        name: getCountryName(c, lang),
        flag: countryFlag(c.iso2),
        laborNet: Math.round(labor.netAnnualEur),
        capTax,
        wealthTax,
        nominalNetKept,
        pppNetKept,
        scoreValue: metric === 'ppp' ? pppNetKept : nominalNetKept,
        effectiveTaxRatePct,
        hasTreaty: TREATY_ISO3.has(c.iso3),
        lifeExp: typeof c.lifeExp === 'number' ? Math.round(c.lifeExp * 10) / 10 : null,
        cgtPct: c.tax?.cgt ?? 0,
      };
    };

    const fraEval = evalCountry(COUNTRY_BY_ISO3.FRA);
    const fraBaseline = fraEval.scoreValue;

    const allRows: RankedRow[] = DETAILED_COUNTRIES.map((c) => {
      const r = evalCountry(c);
      return { ...r, deltaVsFr: r.scoreValue - fraBaseline };
    }).filter((r) => {
      if (filterEuOnly && !r.country.eu27) return false;
      if (filterLife80 && (r.lifeExp === null || r.lifeExp < 80)) return false;
      if (filterZeroCgt && r.cgtPct > 0) return false;
      if (filterFrTreaty && !r.hasTreaty && r.country.iso3 !== 'FRA') return false;
      return true;
    });

    allRows.sort((a, b) => b.scoreValue - a.scoreValue);
    const fraRank = allRows.findIndex((r) => r.country.iso3 === 'FRA') + 1;
    return { rows: allRows, fraBaseline, fraRank, fraEval };
  });

  let visibleRows = $derived(showAll ? ranking.rows : ranking.rows.slice(0, 20));
</script>

<section id="ranker" class="rk-shell" aria-label={L('Classement 100 pays selon votre profil', '100-Country Personal Profile Ranker', '100-Länder-Ranking nach Ihrem Profil', 'Ranking de 100 países según tu perfil')}>
  <header class="rk-head">
    <div>
      <h2>{L('Quel est le meilleur pays pour VOTRE profil exact ? (100 pays)', 'Best Country for YOUR Exact Profile (100 Countries)', 'Bestes Land für IHR genaues Profil (100 Länder)', '¿Cuál es el mejor país para TU perfil exacto? (100 países)')}</h2>
      <p class="rk-sub">
        {L(
          'Classement temps réel des 100 systèmes fiscaux vérifiés en Lean 4 en combinant votre salaire, vos plus-values actions/crypto et votre patrimoine (IFI/fortune), en nominal ou à pouvoir d’achat équivalent France (PPA).',
          'Real-time ranking of all 100 Lean-4-verified tax systems combining your exact salary, equity & crypto gains, and net wealth — in nominal euros or France-equivalent PPP purchasing power.',
          'Echtzeit-Ranking aller 100 Lean-4-Steuersysteme nach Gehalt, Kapital-/Kryptogewinnen und Vermögen — nominal oder kaufkraftbereinigt (KKP).',
          'Clasificación en tiempo real de los 100 sistemas verificados en Lean 4 combinando tu salario, plusvalías de acciones/cripto y patrimonio, en euros nominales o PPA.',
        )}
      </p>
    </div>
    <div class="rk-mode-toggle" role="group" aria-label={L('Base de classement', 'Ranking basis', 'Ranking-Basis', 'Base de ranking')}>
      <button type="button" class:active={metric === 'ppp'} onclick={() => (metric = 'ppp')}>
        {L('Pouvoir d’achat (PPA)', 'Purchasing Power (PPP)', 'Kaufkraft (KKP)', 'Poder adquisitivo (PPA)')}
      </button>
      <button type="button" class:active={metric === 'nominal'} onclick={() => (metric = 'nominal')}>
        {L('Euros nominaux (€)', 'Nominal Euros (€)', 'Nominal (€)', 'Euros nominales (€)')}
      </button>
    </div>
  </header>

  <div class="rk-presets">
    {#each profilePresets as pr}
      <button
        type="button"
        class="rk-preset"
        onclick={() => {
          grossSalaryEur = pr.sal;
          equityGainEur = pr.eq;
          cryptoGainEur = pr.cr;
          realEstateNetEur = pr.re;
          financialPortfolioEur = pr.fin;
        }}
      >
        {pr.label}
      </button>
    {/each}
  </div>

  <!-- Compact 5-slider bar -->
  <div class="rk-inputs">
    <label class="rk-field">
      <div class="rk-field-top">
        <span>{L('Salaire brut / an', 'Gross Salary / yr', 'Bruttogehalt / J.', 'Salario bruto / año')}</span>
        <strong>{fmtEur(grossSalaryEur, lang, 0)}</strong>
      </div>
      <input type="range" min="0" max="300000" step="5000" bind:value={grossSalaryEur} />
    </label>
    <label class="rk-field">
      <div class="rk-field-top">
        <span>{L('Plus-values actions / an', 'Equity Gains / yr', 'Aktiengewinne / J.', 'Plusvalías bolsa / año')}</span>
        <strong>{fmtEur(equityGainEur, lang, 0)}</strong>
      </div>
      <input type="range" min="0" max="250000" step="5000" bind:value={equityGainEur} />
    </label>
    <label class="rk-field">
      <div class="rk-field-top">
        <span>{L('Plus-values crypto / an', 'Crypto Gains / yr', 'Kryptogewinne / J.', 'Plusvalías cripto / año')}</span>
        <strong>{fmtEur(cryptoGainEur, lang, 0)}</strong>
      </div>
      <input type="range" min="0" max="250000" step="5000" bind:value={cryptoGainEur} />
    </label>
    <label class="rk-field">
      <div class="rk-field-top">
        <span>{L('Immobilier net', 'Net Real Estate', 'Immobilien netto', 'Inmobiliario neto')}</span>
        <strong>{fmtEur(realEstateNetEur, lang, 0)}</strong>
      </div>
      <input type="range" min="0" max="4000000" step="50000" bind:value={realEstateNetEur} />
    </label>
    <label class="rk-field">
      <div class="rk-field-top">
        <span>{L('Patrimoine financier', 'Financial Assets', 'Finanzvermögen', 'Patrimonio financiero')}</span>
        <strong>{fmtEur(financialPortfolioEur, lang, 0)}</strong>
      </div>
      <input type="range" min="0" max="4000000" step="50000" bind:value={financialPortfolioEur} />
    </label>
  </div>

  <!-- Filters + France Rank Pill -->
  <div class="rk-toolbar">
    <div class="rk-filters">
      <label class="rk-chip"><input type="checkbox" bind:checked={filterEuOnly} /> <span>{L('UE-27 uniquement', 'EU-27 Only', 'Nur EU-27', 'Solo UE-27')}</span></label>
      <label class="rk-chip"><input type="checkbox" bind:checked={filterLife80} /> <span>{L('Espérance de vie ≥ 80 ans', 'Life Exp. ≥ 80 yrs', 'Lebenserwartung ≥ 80 J.', 'Esperanza vida ≥ 80 años')}</span></label>
      <label class="rk-chip"><input type="checkbox" bind:checked={filterZeroCgt} /> <span>{L('0 % impôt plus-values', '0% Capital Gains Tax', '0 % Kapitalertragsteuer', '0 % impuestos plusvalías')}</span></label>
      <label class="rk-chip"><input type="checkbox" bind:checked={filterFrTreaty} /> <span>{L('Convention bilatérale FR (15)', 'FR Bilateral Treaty (15)', 'FR-Doppelbesteuerungsabk.', 'Convenio bilateral FR')}</span></label>
    </div>

    <div class="rk-fra-pill">
      <span>🇫🇷 France :</span>
      <strong>
        {#if ranking.fraRank > 0}
          #{ranking.fraRank} / {ranking.rows.length}
        {:else}
          {L('hors filtre', 'filtered out', 'gefiltert', 'fuera de filtro')}
        {/if}
      </strong>
      <span>({fmtEur(ranking.fraBaseline, lang, 0)}/an)</span>
    </div>
  </div>

  <!-- Ranked Table -->
  <div class="rk-table-wrap">
    <table class="rk-table">
      <thead>
        <tr>
          <th>#</th>
          <th>{L('Pays', 'Country', 'Land', 'País')}</th>
          <th class="num">{metric === 'ppp' ? L('Net conservé (PPA)', 'Net Kept (PPP)', 'Netto (KKP)', 'Neto (PPA)') : L('Net conservé (€)', 'Net Kept (€)', 'Netto (€)', 'Neto (€)')}</th>
          <th class="num">{L('Écart vs France', 'Delta vs France', 'Diff. zu FR', 'Dif. vs Francia')}</th>
          <th class="num">{L('Pression globale', 'Effective Rate', 'Effektivsatz', 'Tipo efectivo')}</th>
          <th class="num">{L('Impôt PV / Fortune', 'CGT + Wealth Tax', 'KapESt + VermSt', 'Plusv. + Patrim.')}</th>
          <th class="num">{L('Esp. vie', 'Life Exp.', 'Lebenserw.', 'Esp. vida')}</th>
          <th>{L('Fiche', 'Profile', 'Details', 'Ficha')}</th>
        </tr>
      </thead>
      <tbody>
        {#each visibleRows as row, idx}
          <tr class:is-fra={row.country.iso3 === 'FRA'}>
            <td class="rank-cell">{idx + 1}</td>
            <td class="country-cell">
              <span class="flag">{row.flag}</span>
              <span class="cname">{row.name}</span>
              {#if row.country.eu27}<span class="tag tag-eu">EU</span>{/if}
              {#if row.hasTreaty}<span class="tag tag-tr">{L('Traité FR', 'FR Treaty', 'FR-DBA', 'Tratado FR')}</span>{/if}
            </td>
            <td class="num strong-cell">{fmtEur(row.scoreValue, lang, 0)}</td>
            <td class="num" class:delta-pos={row.deltaVsFr > 0} class:delta-neg={row.deltaVsFr < 0}>
              {row.deltaVsFr > 0 ? '+' : ''}{fmtEur(row.deltaVsFr, lang, 0)}
            </td>
            <td class="num">{row.effectiveTaxRatePct.toFixed(1)} %</td>
            <td class="num">{fmtEur(row.capTax + row.wealthTax, lang, 0)}</td>
            <td class="num">{row.lifeExp !== null ? `${row.lifeExp} ${L('a', 'y', 'J', 'a')}` : '—'}</td>
            <td>
              <a class="rk-link" href={countryPagePath(row.country, lang)}>{L('Voir →', 'Open →', 'Öffnen →', 'Ver →')}</a>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if ranking.rows.length > 20}
    <div class="rk-more-row">
      <button type="button" class="btn btn-ghost" onclick={() => (showAll = !showAll)}>
        {showAll
          ? L('Réduire au Top 20', 'Collapse to Top 20', 'Auf Top 20 kürzen', 'Reducir al Top 20')
          : L(`Afficher tous les ${ranking.rows.length} pays classés`, `Show all ${ranking.rows.length} ranked countries`, `Alle ${ranking.rows.length} Länder anzeigen`, `Mostrar los ${ranking.rows.length} países`)}
      </button>
      <a href={localePath(lang, '/traites')} class="btn btn-ghost">
        {L('Voir la matrice des 15 conventions bilatérales →', 'View 15 Bilateral Tax Treaties →', '15 DBA-Matrix →', 'Ver 15 convenios bilaterales →')}
      </a>
    </div>
  {/if}
</section>

<style>
  .rk-shell {
    margin-top: 28px; padding: 24px; border: 1px solid var(--border);
    border-radius: var(--radius); background: var(--surface);
    display: flex; flex-direction: column; gap: 16px;
  }
  .rk-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px; }
  .rk-head h2 { margin: 0 0 6px; font-size: 1.32rem; }
  .rk-sub { margin: 0; max-width: 68ch; font-size: 0.88rem; color: var(--text-soft); line-height: 1.5; }

  .rk-mode-toggle { display: inline-flex; border: 1px solid var(--border); border-radius: var(--radius-sm); overflow: hidden; }
  .rk-mode-toggle button {
    padding: 8px 13px; border: 0; background: var(--surface-2); color: var(--text-soft);
    font-size: 0.82rem; font-weight: 600; cursor: pointer;
  }
  .rk-mode-toggle button.active { background: var(--blue-deep); color: #fff; }

  .rk-presets { display: flex; flex-wrap: wrap; gap: 8px; }
  .rk-preset {
    padding: 6px 12px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--surface-2); color: var(--text-soft); font-size: 0.79rem; font-weight: 600; cursor: pointer;
  }
  .rk-preset:hover { border-color: var(--blue); color: var(--blue); background: var(--glow-blue); }

  .rk-inputs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 1020px) { .rk-inputs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 540px) { .rk-inputs { grid-template-columns: 1fr; } }
  .rk-field { display: flex; flex-direction: column; gap: 6px; padding: 10px 12px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface-2); }
  .rk-field-top { display: flex; justify-content: space-between; gap: 6px; font-size: 0.78rem; color: var(--text-soft); }
  .rk-field-top strong { font-family: var(--mono); color: var(--text); font-size: 0.84rem; }

  .rk-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
  .rk-filters { display: flex; flex-wrap: wrap; gap: 8px; }
  .rk-chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px;
    border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2);
    font-size: 0.8rem; font-weight: 600; color: var(--text); cursor: pointer; user-select: none;
  }
  .rk-chip input { accent-color: var(--blue-deep); }

  .rk-fra-pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
    border-radius: 999px; background: var(--glow-blue); border: 1px solid rgba(0, 0, 145, 0.22);
    font-size: 0.82rem; color: var(--text);
  }
  .rk-fra-pill strong { color: var(--blue); font-family: var(--mono); }

  .rk-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); }
  .rk-table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
  .rk-table th {
    text-align: left; padding: 10px 12px; background: var(--surface-2);
    border-bottom: 1px solid var(--border); font-size: 0.76rem; font-weight: 700; color: var(--text-soft); white-space: nowrap;
  }
  .rk-table td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  .rk-table tr:last-child td { border-bottom: 0; }
  .rk-table tr.is-fra { background: var(--glow-blue); font-weight: 600; }
  .rk-table th.num, .rk-table td.num { text-align: right; font-family: var(--mono); white-space: nowrap; }
  .rank-cell { font-family: var(--mono); color: var(--muted); font-weight: 700; width: 38px; }
  .country-cell { display: flex; align-items: center; gap: 7px; white-space: nowrap; }
  .cname { font-weight: 600; color: var(--text); }
  .strong-cell { font-weight: 700; color: var(--text); }
  .delta-pos { color: var(--green); font-weight: 600; }
  .delta-neg { color: var(--red); font-weight: 600; }

  .tag {
    font-size: 0.66rem; font-weight: 700; padding: 2px 6px; border-radius: 4px;
    letter-spacing: 0.02em;
  }
  .tag-eu { background: rgba(0, 0, 145, 0.1); color: var(--blue); }
  .tag-tr { background: rgba(15, 107, 75, 0.12); color: var(--green); }

  .rk-link { color: var(--blue); font-weight: 600; text-decoration: none; white-space: nowrap; }
  .rk-link:hover { text-decoration: underline; }
  .rk-more-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; }
</style>
