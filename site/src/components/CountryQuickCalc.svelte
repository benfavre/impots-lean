<script lang="ts">
  import { fmtEur, type Locale } from '../i18n/translations';
  import { COUNTRY_BY_ISO3, countryFlag, getCountryName, simulateCountrySalary } from '../lib/worldCompare';

  interface Props {
    iso3: string;
    lang?: Locale;
  }
  let { iso3, lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let grossEur = $state(60000);

  let country = $derived(COUNTRY_BY_ISO3[iso3] ?? COUNTRY_BY_ISO3.FRA);
  let sim = $derived(simulateCountrySalary(country, grossEur));
  let fraSim = $derived(simulateCountrySalary(COUNTRY_BY_ISO3.FRA, grossEur));
  let deltaMo = $derived(sim.netMonthlyEur - fraSim.netMonthlyEur);
</script>

<div class="cqc-box">
  <div class="cqc-top">
    <label for="cqc-slider">
      <span>{L(
        `Simuler votre salaire brut annuel (${getCountryName(country, lang)}) :`,
        `Simulate your annual gross salary (${getCountryName(country, lang)}):`,
        `Jahresbrutto simulieren (${getCountryName(country, lang)}):`,
        `Simula tu salario bruto anual (${getCountryName(country, lang)}):`,
      )}</span>
      <strong>{fmtEur(grossEur, lang, 0)}</strong>
    </label>
    <div class="cqc-row">
      <input id="cqc-slider" type="range" min="20000" max="300000" step="2000" bind:value={grossEur} />
      <input type="number" min="10000" max="1500000" step="1000" bind:value={grossEur} aria-label="Gross salary EUR" />
    </div>
    <div class="cqc-presets">
      {#each [35000, 60000, 100000, 180000] as amt}
        <button type="button" class="pill {grossEur === amt ? 'active' : ''}" onclick={() => (grossEur = amt)}>
          {amt / 1000}k €
        </button>
      {/each}
    </div>
  </div>

  <div class="cqc-kpis">
    <div class="cqc-kpi">
      <span>{countryFlag(country.iso2)} {L('Net en poche / mois', 'Net take-home / mo', 'Netto / Monat', 'Neto en mano / mes')}</span>
      <strong>{fmtEur(sim.netMonthlyEur, lang, 0)}</strong>
      {#if country.iso3 !== 'FRA'}
        <em class={deltaMo >= 0 ? 'is-good' : 'is-alert'}>
          {deltaMo >= 0 ? '+' : '−'}{fmtEur(Math.abs(deltaMo), lang, 0)}/m vs France
        </em>
      {:else}
        <em>{L('Noyau exact Lean 4 2026', 'Exact Lean 4 2026 kernel', 'Exakter Lean-4-Kern 2026', 'Núcleo exacto Lean 4 2026')}</em>
      {/if}
    </div>
    <div class="cqc-kpi">
      <span>{L('Pouvoir d’achat (PPA FR)', 'Purchasing power (FR PPP)', 'Kaufkraft (KKP FR)', 'Poder adquisitivo (PPA FR)')}</span>
      <strong style="color:var(--blue);">{fmtEur(sim.netMonthlyPppFrEur, lang, 0)}/m</strong>
      <em>{sim.costOfLivingVsFrPct === 0 ? L('Base France', 'France baseline', 'Basis Frankreich', 'Base Francia') : `${sim.costOfLivingVsFrPct > 0 ? '+' : ''}${sim.costOfLivingVsFrPct}\u202f% ${L('coût de la vie', 'living cost', 'Lebenskosten', 'coste de vida')}`}</em>
    </div>
    <div class="cqc-kpi">
      <span>{L('Coin fiscal (sal. + pat.)', 'Total tax wedge', 'Steuerkeil gesamt', 'Cuña fiscal total')}</span>
      <strong>{sim.taxWedgePct.toFixed(1)}&#8239;%</strong>
      <em>{L('IR', 'PIT', 'ESt', 'IR')}: {fmtEur(sim.pitEur, lang, 0)} · {L('Cotis. sal.', 'Emp SS', 'AN-SV', 'Cotiz.')}: {fmtEur(sim.empSsEur, lang, 0)}</em>
    </div>
    <div class="cqc-kpi">
      <span>{L('Coût employeur (Superbrut)', 'Employer total cost', 'Arbeitgeberkosten', 'Coste empleador')}</span>
      <strong>{fmtEur(sim.superbrutEur, lang, 0)}/{L('an', 'yr', 'J.', 'año')}</strong>
      <em>{L('Cotis. pat.', 'Employer SS', 'AG-SV', 'Cotiz. emp.')}: {fmtEur(sim.erSsEur, lang, 0)}</em>
    </div>
  </div>
</div>

<style>
  .cqc-box {
    padding: 15px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 14px;
  }
  .cqc-top label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 0.82rem;
    color: var(--text-soft);
    margin-bottom: 6px;
  }
  .cqc-top label strong { font-family: var(--mono); color: var(--blue); font-size: 0.94rem; }
  .cqc-row { display: flex; align-items: center; gap: 10px; }
  .cqc-row input[type='range'] { flex: 1; accent-color: var(--blue); }
  .cqc-row input[type='number'] {
    width: 104px;
    padding: 5px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.84rem;
    font-weight: 600;
  }
  .cqc-presets { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }

  .cqc-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    gap: 10px;
  }
  .cqc-kpi {
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
  }
  .cqc-kpi span { display: block; font-size: 0.72rem; color: var(--muted); margin-bottom: 3px; }
  .cqc-kpi strong { display: block; font-family: var(--serif); font-size: 1.3rem; color: var(--text); }
  .cqc-kpi em { display: block; font-style: normal; font-family: var(--mono); font-size: 0.69rem; color: var(--text-soft); margin-top: 3px; }
  .is-good { color: var(--green) !important; font-weight: 700; }
  .is-alert { color: var(--red) !important; font-weight: 700; }
</style>
