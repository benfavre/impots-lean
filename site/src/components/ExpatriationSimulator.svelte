<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, type Locale } from '../i18n/translations';
  import { getGuestDraft, getUnlockedProfile } from '../lib/profileStore';
  import { DETAILED_COUNTRIES, countryFlag, getCountryName } from '../lib/worldCompare';
  import { countryPagePath } from '../lib/countrySlugs';
  import {
    FRONTALIER_COUNTRIES,
    runExpatriationComparison,
    type ExpatScenarioInput,
  } from '../lib/expatriationEngine';

  interface Props {
    lang?: Locale;
    initialTargetIso3?: string;
  }
  let { lang = 'fr', initialTargetIso3 = 'CHE' }: Props = $props();

  const isEn = $derived(lang === 'en');
  const isDe = $derived(lang === 'de');
  const isEs = $derived(lang === 'es');
  const L = (fr: string, en: string, de?: string, es?: string) =>
    isEn ? en : isDe ? (de ?? en) : isEs ? (es ?? en) : fr;

  let mode = $state<'relocate' | 'frontalier'>('relocate');
  let targetIso3 = $state(initialTargetIso3);
  let isFrenchNational = $state(true);
  let grossSalaryEur = $state(90000);
  let equityGainEur = $state(15000);
  let cryptoGainEur = $state(10000);
  let cryptoHoldMonths = $state(18);
  let realEstateNetEur = $state(350000);
  let financialPortfolioEur = $state(250000);
  let latentGainEur = $state(80000);
  let estateForChildrenEur = $state(600000);

  onMount(() => {
    const p = getUnlockedProfile() ?? getGuestDraft();
    if (p) {
      if (p.salaireBrutAnnuel > 0) grossSalaryEur = Math.round(p.salaireBrutAnnuel);
      if (p.patrimoineImmobilierNet > 0) realEstateNetEur = Math.round(p.patrimoineImmobilierNet);
      if (p.epargneFinanciere > 0) financialPortfolioEur = Math.round(p.epargneFinanciere);
    }
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      const to = qs.get('to')?.toUpperCase();
      if (to && DETAILED_COUNTRIES.some((c) => c.iso3 === to)) targetIso3 = to;
      if (qs.get('mode') === 'frontalier') mode = 'frontalier';
    }
  });

  // When switching to frontalier mode, snap to a border country if current isn't one
  function setMode(next: 'relocate' | 'frontalier') {
    mode = next;
    if (next === 'frontalier' && !(FRONTALIER_COUNTRIES as readonly string[]).includes(targetIso3)) {
      targetIso3 = 'CHE';
    }
  }

  let availableCountries = $derived(
    mode === 'frontalier'
      ? DETAILED_COUNTRIES.filter((c) => (FRONTALIER_COUNTRIES as readonly string[]).includes(c.iso3))
      : DETAILED_COUNTRIES.filter((c) => c.iso3 !== 'FRA'),
  );

  let input = $derived<ExpatScenarioInput>({
    mode,
    targetIso3,
    isFrenchNational,
    grossSalaryEur,
    equityGainEur,
    cryptoGainEur,
    cryptoHoldMonths,
    realEstateNetEur,
    financialPortfolioEur,
    latentGainEur,
    estateForChildrenEur,
  });

  let res = $derived(runExpatriationComparison(input));
  let alerts = $derived(isEn ? res.alertsEn : res.alertsFr);
</script>

<section class="ex-shell">
  <!-- Mode & Destination Bar -->
  <div class="ex-top">
    <div class="ex-modes" role="tablist">
      <button type="button" role="tab" aria-selected={mode === 'relocate'} class="ex-mode-btn {mode === 'relocate' ? 'is-active' : ''}" onclick={() => setMode('relocate')}>
        {L(`Expatriation complète (${DETAILED_COUNTRIES.length - 1} pays)`, `Full Relocation (${DETAILED_COUNTRIES.length - 1} countries)`)}
      </button>
      <button type="button" role="tab" aria-selected={mode === 'frontalier'} class="ex-mode-btn {mode === 'frontalier' ? 'is-active' : ''}" onclick={() => setMode('frontalier')}>
        {L('Frontalier (résident FR → CH/LU/BE/DE/MC)', 'Cross-border Commuter (FR → CH/LU/BE/DE/MC)')}
      </button>
    </div>

    <div class="ex-dest">
      <label for="ex-country">{L('Pays cible :', 'Target country:')}</label>
      <select id="ex-country" bind:value={targetIso3}>
        {#each availableCountries as c}
          <option value={c.iso3}>{countryFlag(c.iso2)} {getCountryName(c, lang)}</option>
        {/each}
      </select>
      <label class="ex-chk">
        <input type="checkbox" bind:checked={isFrenchNational} />
        <span>{L('Nationalité française', 'French national')}</span>
      </label>
    </div>
  </div>

  <!-- Quick Scenario Presets -->
  <div class="ex-presets">
    <span>{L('Scénarios types :', 'Quick presets:')}</span>
    <button type="button" class="pill" onclick={() => { mode = 'frontalier'; targetIso3 = 'CHE'; grossSalaryEur = 110000; equityGainEur = 5000; cryptoGainEur = 0; }}>
      🇨🇭 {L('Frontalier Genève 110 k€', 'Geneva Commuter €110k')}
    </button>
    <button type="button" class="pill" onclick={() => { mode = 'frontalier'; targetIso3 = 'LUX'; grossSalaryEur = 85000; equityGainEur = 5000; cryptoGainEur = 0; }}>
      🇱🇺 {L('Frontalier Luxembourg 85 k€', 'Luxembourg Commuter €85k')}
    </button>
    <button type="button" class="pill" onclick={() => { mode = 'relocate'; targetIso3 = 'DEU'; grossSalaryEur = 120000; equityGainEur = 10000; cryptoGainEur = 50000; cryptoHoldMonths = 14; }}>
      🇩🇪 {L('Tech + Crypto > 1 an Allemagne', 'Tech + >1yr Crypto Germany')}
    </button>
    <button type="button" class="pill" onclick={() => { mode = 'relocate'; targetIso3 = 'SGP'; grossSalaryEur = 160000; equityGainEur = 40000; cryptoGainEur = 20000; financialPortfolioEur = 950000; latentGainEur = 250000; }}>
      🇸🇬 {L('Fondateur Singapour (Exit Tax)', 'Founder Singapore (Exit Tax)')}
    </button>
    <button type="button" class="pill" onclick={() => { mode = 'relocate'; targetIso3 = 'ARE'; grossSalaryEur = 150000; equityGainEur = 30000; cryptoGainEur = 25000; }}>
      🇦🇪 {L('Expat Dubaï 150 k€', 'Dubai Expat €150k')}
    </button>
  </div>

  <!-- Inputs Grid -->
  <div class="ex-inputs">
    <label class="ex-field">
      <span>{L('Salaire brut annuel (€)', 'Annual gross salary (€)')}</span>
      <input type="number" min="0" max="2000000" step="2000" bind:value={grossSalaryEur} />
    </label>
    <label class="ex-field">
      <span>{L('Plus-values actions / div. (€/an)', 'Equity gains / div. (€/yr)')}</span>
      <input type="number" min="0" max="5000000" step="1000" bind:value={equityGainEur} />
    </label>
    <label class="ex-field">
      <span>{L('Plus-values crypto (€/an)', 'Crypto gains (€/yr)')}</span>
      <input type="number" min="0" max="5000000" step="1000" bind:value={cryptoGainEur} />
    </label>
    <label class="ex-field">
      <span>{L('Durée détention crypto (mois)', 'Crypto holding (months)')}</span>
      <input type="number" min="1" max="120" step="1" bind:value={cryptoHoldMonths} />
    </label>
    <label class="ex-field">
      <span>{L('Immobilier net (€)', 'Net real estate (€)')}</span>
      <input type="number" min="0" max="20000000" step="25000" bind:value={realEstateNetEur} />
    </label>
    <label class="ex-field">
      <span>{L('Portefeuille financier (€)', 'Financial portfolio (€)')}</span>
      <input type="number" min="0" max="20000000" step="25000" bind:value={financialPortfolioEur} />
    </label>
    <label class="ex-field">
      <span>{L('PV latente au départ (€)', 'Unrealized gain at exit (€)')}</span>
      <input type="number" min="0" max="10000000" step="10000" bind:value={latentGainEur} />
    </label>
    <label class="ex-field">
      <span>{L('Patrimoine à transmettre (€)', 'Estate to 1 child (€)')}</span>
      <input type="number" min="0" max="20000000" step="50000" bind:value={estateForChildrenEur} />
    </label>
  </div>

  <!-- Headline Delta Strip -->
  <div class="ex-verdict">
    <div class="ex-v-kpi">
      <span>{L('Écart net annuel global (nominal)', 'Total annual net delta (nominal)')}</span>
      <strong class={res.annualNetDeltaEur >= 0 ? 'is-good' : 'is-alert'}>
        {res.annualNetDeltaEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(res.annualNetDeltaEur), lang, 0)}/an
      </strong>
    </div>
    <div class="ex-v-kpi">
      <span>{L('Écart corrigé du coût de la vie (PPA FR)', 'Cost-of-living adjusted (FR PPP)')}</span>
      <strong class={res.annualPppDeltaEur >= 0 ? 'is-good' : 'is-alert'}>
        {res.annualPppDeltaEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(res.annualPppDeltaEur), lang, 0)}/an
      </strong>
    </div>
    <div class="ex-v-kpi">
      <span>{L('Économie droits de succession (1 enfant)', 'Inheritance tax savings (1 child)')}</span>
      <strong class={res.estateTaxDeltaEur >= 0 ? 'is-good' : 'is-alert'}>
        {res.estateTaxDeltaEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(res.estateTaxDeltaEur), lang, 0)}
      </strong>
    </div>
    <div class="ex-v-kpi">
      <span>{L('Exit Tax France (CGI 167 bis)', 'France Exit Tax (CGI 167 bis)')}</span>
      <strong class={res.exitTaxTriggered ? 'is-alert' : 'is-good'}>
        {res.exitTaxTriggered ? fmtEur(res.exitTaxAmountEur, lang, 0) : L('0 € (hors seuil)', '€0 (exempt)')}
      </strong>
    </div>
  </div>

  <!-- Side-by-Side Comparison Table -->
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>{L('Poste fiscal & patrimonial', 'Tax & Wealth Item')}</th>
          <th class="num">🇫🇷 {L('Rester en France', 'Stay in France')}</th>
          <th class="num">{countryFlag(res.targetCountry.iso2)} {getCountryName(res.targetCountry, lang)} ({mode === 'frontalier' ? L('Frontalier', 'Commuter') : L('Résident', 'Resident')})</th>
          <th class="num">{L('Différence', 'Delta')}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>{L('Salaire net annuel après IR & cotisations', 'Annual net salary after PIT & SS')}</strong></td>
          <td class="num">{fmtEur(res.france.laborNetAnnualEur, lang, 0)}</td>
          <td class="num"><strong>{fmtEur(res.target.laborNetAnnualEur, lang, 0)}</strong></td>
          <td class="num {res.target.laborNetAnnualEur >= res.france.laborNetAnnualEur ? 'is-good' : 'is-alert'}">
            {res.target.laborNetAnnualEur >= res.france.laborNetAnnualEur ? '+' : '−'}{fmtEur(Math.abs(res.target.laborNetAnnualEur - res.france.laborNetAnnualEur), lang, 0)}
          </td>
        </tr>
        <tr>
          <td>{L('Salaire net en pouvoir d’achat équivalent France (PPA)', 'FR-PPP adjusted net salary')}</td>
          <td class="num">{fmtEur(res.france.laborNetPppFrEur, lang, 0)}</td>
          <td class="num">{fmtEur(res.target.laborNetPppFrEur, lang, 0)}</td>
          <td class="num {res.target.laborNetPppFrEur >= res.france.laborNetPppFrEur ? 'is-good' : 'is-alert'}">
            {res.target.laborNetPppFrEur >= res.france.laborNetPppFrEur ? '+' : '−'}{fmtEur(Math.abs(res.target.laborNetPppFrEur - res.france.laborNetPppFrEur), lang, 0)}
          </td>
        </tr>
        <tr>
          <td>{L('Impôt plus-values actions & crypto', 'Equity & crypto capital gains tax')}</td>
          <td class="num">−{fmtEur(res.france.capitalAndCryptoTaxEur, lang, 0)}</td>
          <td class="num">−{fmtEur(res.target.capitalAndCryptoTaxEur, lang, 0)}</td>
          <td class="num {res.france.capitalAndCryptoTaxEur >= res.target.capitalAndCryptoTaxEur ? 'is-good' : 'is-alert'}">
            {res.france.capitalAndCryptoTaxEur >= res.target.capitalAndCryptoTaxEur ? '+' : '−'}{fmtEur(Math.abs(res.france.capitalAndCryptoTaxEur - res.target.capitalAndCryptoTaxEur), lang, 0)}
          </td>
        </tr>
        <tr>
          <td>{L('Impôt annuel sur la fortune (IFI / Box 3 / Formuesskatt)', 'Annual net wealth tax (IFI / Box 3 / Wealth)')}</td>
          <td class="num">−{fmtEur(res.france.annualWealthTaxEur, lang, 0)}</td>
          <td class="num">−{fmtEur(res.target.annualWealthTaxEur, lang, 0)}</td>
          <td class="num {res.france.annualWealthTaxEur >= res.target.annualWealthTaxEur ? 'is-good' : 'is-alert'}">
            {res.france.annualWealthTaxEur >= res.target.annualWealthTaxEur ? '+' : '−'}{fmtEur(Math.abs(res.france.annualWealthTaxEur - res.target.annualWealthTaxEur), lang, 0)}
          </td>
        </tr>
        <tr class="is-hi-row">
          <td><strong>{L('TOTAL NET CONSERVÉ / AN (salaire + capital − impôts)', 'TOTAL ANNUAL NET KEPT (labor + capital − taxes)')}</strong></td>
          <td class="num"><strong>{fmtEur(res.france.totalAnnualNetKeptEur, lang, 0)}</strong></td>
          <td class="num"><strong>{fmtEur(res.target.totalAnnualNetKeptEur, lang, 0)}</strong></td>
          <td class="num {res.annualNetDeltaEur >= 0 ? 'is-good' : 'is-alert'}">
            <strong>{res.annualNetDeltaEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(res.annualNetDeltaEur), lang, 0)}</strong>
          </td>
        </tr>
        <tr>
          <td>{L('Droits de succession estimés (transmission à 1 enfant)', 'Projected inheritance tax (to 1 child)')}</td>
          <td class="num">−{fmtEur(res.france.estateTaxOneChildEur, lang, 0)}</td>
          <td class="num">−{fmtEur(res.target.estateTaxOneChildEur, lang, 0)}</td>
          <td class="num {res.estateTaxDeltaEur >= 0 ? 'is-good' : 'is-alert'}">
            {res.estateTaxDeltaEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(res.estateTaxDeltaEur), lang, 0)}
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Bilateral Treaty Note & Statutory Alerts -->
  <div class="ex-treaty">
    <div class="ex-treaty-head">
      <strong>{L('Règle conventionnelle (OCDE Art. 23A/23B) :', 'Bilateral Treaty Rule (OECD Art. 23A/23B):')}</strong>
      <a href={countryPagePath(res.targetCountry, lang)} class="ex-dossier-link">
        {L(`Voir la fiche complète ${getCountryName(res.targetCountry, lang)} →`, `Open full ${getCountryName(res.targetCountry, lang)} dossier →`)}
      </a>
    </div>
    <p>{isEn ? res.treatySummaryEn : res.treatySummaryFr}</p>
    {#if alerts.length > 0}
      <ul class="ex-alerts">
        {#each alerts as a}
          <li>{a}</li>
        {/each}
      </ul>
    {/if}
  </div>
</section>

<style>
  .ex-shell {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 18px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .ex-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .ex-modes { display: flex; flex-wrap: wrap; gap: 6px; }
  .ex-mode-btn {
    padding: 7px 12px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text-soft);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .ex-mode-btn.is-active { background: var(--blue); border-color: var(--blue); color: #fff; }
  .ex-dest { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 0.82rem; }
  .ex-dest select {
    padding: 6px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font-weight: 600;
  }
  .ex-chk { display: inline-flex; align-items: center; gap: 5px; font-size: 0.78rem; color: var(--text-soft); cursor: pointer; }
  .ex-presets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.76rem; color: var(--muted); }

  .ex-inputs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    gap: 10px;
  }
  .ex-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.74rem;
    color: var(--text-soft);
  }
  .ex-field input {
    padding: 7px 9px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.84rem;
    font-weight: 600;
  }

  .ex-verdict {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .ex-v-kpi {
    padding: 12px 13px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .ex-v-kpi span { display: block; font-size: 0.72rem; color: var(--muted); margin-bottom: 4px; }
  .ex-v-kpi strong { font-family: var(--serif); font-size: 1.32rem; font-weight: 700; }

  .is-good { color: var(--green); }
  .is-alert { color: var(--red); }

  .ex-treaty {
    padding: 13px 15px;
    border-radius: 8px;
    border: 1px solid rgba(0, 0, 145, 0.16);
    background: rgba(0, 0, 145, 0.03);
    font-size: 0.82rem;
    line-height: 1.5;
  }
  .ex-treaty-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 4px;
  }
  .ex-dossier-link { font-size: 0.78rem; font-weight: 600; color: var(--blue); text-decoration: none; }
  .ex-dossier-link:hover { text-decoration: underline; }
  .ex-treaty p { margin: 0; color: var(--text-soft); }
  .ex-alerts { margin: 8px 0 0; padding-left: 18px; color: var(--text); display: flex; flex-direction: column; gap: 4px; }
</style>
