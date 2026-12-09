<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import {
    COUNTRY_BY_ISO3,
    DETAILED_COUNTRIES,
    countryFlag,
    getCountryName,
    simulateCountrySalary,
  } from '../lib/worldCompare';
  import { calcCountryWealthTax } from '../lib/expatriationEngine';
  import { calcIFI2026, calcSalaireBrutNet2026 } from '../lib/tax2026';
  import { subscribeUnlockedProfile } from '../lib/profileStore';
  import { corridorPagePath } from '../lib/corridorSlugs';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let activeMode = $state<'adopt' | 'custom'>('adopt');
  let grossEur = $state<number>(60000);
  let capitalGainsEur = $state<number>(15000);
  let netRealEstateEur = $state<number>(400000);
  let financialWealthEur = $state<number>(150000);
  let usingProfile = $state<boolean>(false);

  // Mode A: Adopt another Lean-4-verified country's tax model
  let adoptIso3 = $state<string>('CHE');
  const QUICK_PICKS = ['CHE', 'EST', 'DEU', 'SGP', 'USA', 'GBR', 'ESP', 'ARE', 'BEL', 'PRT'];

  // Mode B: Custom French 2026 Schedule builder
  let flatTaxMode = $state<boolean>(false);
  let flatRatePct = $state<number>(20);
  let zeroThresholdEur = $state<number>(11600);
  let bracket1Pct = $state<number>(11);
  let bracket2Pct = $state<number>(30);
  let bracket3Pct = $state<number>(41);
  let bracket4Pct = $state<number>(45);
  let pfuPct = $state<number>(31.4);

  onMount(() => {
    const unsub = subscribeUnlockedProfile((p) => {
      if (p) {
        usingProfile = true;
        if (p.salaireBrutAnnuel > 0) grossEur = Math.round(p.salaireBrutAnnuel);
        if (p.dividendesBruts > 0) capitalGainsEur = Math.round(p.dividendesBruts);
        if (p.patrimoineImmoNetIFI > 0) netRealEstateEur = Math.round(p.patrimoineImmoNetIFI);
      } else {
        usingProfile = false;
      }
    });
    return unsub;
  });

  const france = COUNTRY_BY_ISO3.FRA;
  const nonFranceCountries = DETAILED_COUNTRIES.filter((c) => c.iso3 !== 'FRA').sort((a, b) =>
    getCountryName(a, lang).localeCompare(getCountryName(b, lang)),
  );

  let targetCountry = $derived(COUNTRY_BY_ISO3[adoptIso3] ?? COUNTRY_BY_ISO3.CHE);

  // Mode A calculations
  let frSal = $derived(simulateCountrySalary(france, grossEur));
  let adoptSal = $derived(simulateCountrySalary(targetCountry, grossEur));

  let frCapitalTax = $derived(Math.round(capitalGainsEur * 0.314)); // LFSS 2026 PFU 31.4%
  let adoptCapitalTax = $derived(Math.round(capitalGainsEur * ((targetCountry.tax?.cgt ?? 20) / 100)));

  let frWealthTax = $derived(Math.round(calcIFI2026(netRealEstateEur).ifiEuros));
  let adoptWealthTax = $derived(
    Math.round(calcCountryWealthTax(targetCountry.iso3, netRealEstateEur, financialWealthEur)),
  );

  let totalFrAnnual = $derived(frSal.pitEur + frSal.empSsEur + frCapitalTax + frWealthTax);
  let totalAdoptAnnual = $derived(adoptSal.pitEur + adoptSal.empSsEur + adoptCapitalTax + adoptWealthTax);
  let annualHouseholdGain = $derived(totalFrAnnual - totalAdoptAnnual);
  let monthlyHouseholdGain = $derived(Math.round(annualHouseholdGain / 12));

  // Mode A across 5 archetypes (SMIC, D5 Median, D8 Cadre, D9, P99)
  const ARCHETYPES = [
    { key: 'smic', gross: 21876, fr: 'SMIC temps plein', en: 'Full-time SMIC', de: 'Mindestlohn SMIC', es: 'SMI Francia' },
    { key: 'd5', gross: 36000, fr: 'Médiane (D5)', en: 'Median (D5)', de: 'Median (D5)', es: 'Mediana (D5)' },
    { key: 'd8', gross: 60000, fr: 'Cadre (D8)', en: 'Manager (D8)', de: 'Führungskraft (D8)', es: 'Directivo (D8)' },
    { key: 'd9', gross: 100000, fr: 'Top 10 % (D9)', en: 'Top 10% (D9)', de: 'Top 10 % (D9)', es: 'Top 10 % (D9)' },
    { key: 'p99', gross: 250000, fr: 'Top 1 % (P99)', en: 'Top 1% (P99)', de: 'Top 1 % (P99)', es: 'Top 1 % (P99)' },
  ];

  let adoptArchetypeRows = $derived(
    ARCHETYPES.map((a) => {
      const f = simulateCountrySalary(france, a.gross);
      const t = simulateCountrySalary(targetCountry, a.gross);
      return {
        ...a,
        label: L(a.fr, a.en, a.de, a.es),
        frNetMo: f.netMonthlyEur,
        targetNetMo: t.netMonthlyEur,
        deltaMo: t.netMonthlyEur - f.netMonthlyEur,
        frWedge: f.taxWedgePct,
        targetWedge: t.taxWedgePct,
      };
    }),
  );

  // Mode B: Custom French 2026 schedule calculation
  function calcCustomFrenchSalary(gross: number) {
    const base = calcSalaireBrutNet2026(gross, true, false, 'celib');
    const netImposable = Math.max(0, Math.round(base.netImposableEuros));
    const fraisPro = Math.min(14426, Math.max(495, Math.floor(netImposable * 0.1)));
    const rni = Math.max(0, netImposable - fraisPro);

    let customIr = 0;
    if (flatTaxMode) {
      customIr = Math.round(Math.max(0, rni - zeroThresholdEur) * (flatRatePct / 100));
    } else {
      const t0 = Math.max(0, zeroThresholdEur);
      const t1 = Math.max(t0, 29579);
      const t2 = Math.max(t1, 84577);
      const t3 = Math.max(t2, 181917);
      customIr = Math.round(
        Math.max(0, Math.min(rni, t1) - t0) * (bracket1Pct / 100) +
          Math.max(0, Math.min(rni, t2) - t1) * (bracket2Pct / 100) +
          Math.max(0, Math.min(rni, t3) - t2) * (bracket3Pct / 100) +
          Math.max(0, rni - t3) * (bracket4Pct / 100),
      );
    }

    const baselineIr = Math.round(base.irEuros);
    const baselineNetMo = Math.round(base.netMensuelApresIR);
    const customNetMo = Math.round((base.netApresIREuros + baselineIr - customIr) / 12);

    return {
      baselineIr,
      customIr,
      deltaIrAnnual: customIr - baselineIr,
      baselineNetMo,
      customNetMo,
      deltaNetMo: customNetMo - baselineNetMo,
    };
  }

  let customSelf = $derived(calcCustomFrenchSalary(grossEur));
  let customPfuTax = $derived(Math.round(capitalGainsEur * (pfuPct / 100)));
  let customPfuDelta = $derived(customPfuTax - frCapitalTax);
  let customArchetypeRows = $derived(
    ARCHETYPES.map((a) => ({
      ...a,
      label: L(a.fr, a.en, a.de, a.es),
      ...calcCustomFrenchSalary(a.gross),
    })),
  );

  function resetCustomToLaw2026() {
    flatTaxMode = false;
    flatRatePct = 20;
    zeroThresholdEur = 11600;
    bracket1Pct = 11;
    bracket2Pct = 30;
    bracket3Pct = 41;
    bracket4Pct = 45;
    pfuPct = 31.4;
  }

  function applyPreset(preset: 'estonia22' | 'indexing5' | 'pfu33' | 'progressif') {
    if (preset === 'estonia22') {
      flatTaxMode = true;
      flatRatePct = 22;
      zeroThresholdEur = 8400;
      pfuPct = 22;
    } else if (preset === 'indexing5') {
      flatTaxMode = false;
      zeroThresholdEur = 14000;
      bracket1Pct = 10;
      bracket2Pct = 28;
      bracket3Pct = 40;
      bracket4Pct = 45;
      pfuPct = 30;
    } else if (preset === 'pfu33') {
      flatTaxMode = false;
      zeroThresholdEur = 11600;
      bracket1Pct = 11;
      bracket2Pct = 30;
      bracket3Pct = 41;
      bracket4Pct = 48;
      pfuPct = 33;
    } else {
      flatTaxMode = false;
      zeroThresholdEur = 15000;
      bracket1Pct = 8;
      bracket2Pct = 26;
      bracket3Pct = 43;
      bracket4Pct = 50;
      pfuPct = 35;
    }
  }
</script>

<div class="rf-wrap">
  <!-- Mode Switcher & Household Profile Inputs -->
  <section class="rf-panel">
    <div class="rf-top-bar">
      <div class="rf-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'adopt'}
          class="rf-tab {activeMode === 'adopt' ? 'is-active' : ''}"
          onclick={() => (activeMode = 'adopt')}
        >
          1. {L('Et si la France adoptait un autre pays ?', 'What if France adopted another country?', 'Was wäre, wenn Frankreich ein anderes System hätte?', '¿Y si Francia adoptara otro país?')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeMode === 'custom'}
          class="rf-tab {activeMode === 'custom' ? 'is-active' : ''}"
          onclick={() => (activeMode = 'custom')}
        >
          2. {L('Construire votre barème France 2026', 'Build Your Own 2026 French Schedule', 'Eigenen Frankreich-Tarif 2026 bauen', 'Diseñar tu propia escala Francia 2026')}
        </button>
      </div>
      {#if usingProfile}
        <span class="rf-profile-badge">✓ {L('Synchronisé avec votre coffre PQ', 'Synced with your PQ Vault', 'Mit Ihrem PQ-Tresor synchronisiert', 'Sincronizado con tu bóveda PQ')}</span>
      {/if}
    </div>

    <div class="rf-inputs-grid">
      <label class="rf-field">
        <span>
          {L('Salaire brut annuel', 'Annual Gross Salary', 'Jahresbrutto', 'Salario bruto anual')}:
          <strong>{fmtEur(grossEur, lang, 0)}</strong>
        </span>
        <div class="rf-range-row">
          <input type="range" min="20000" max="300000" step="2000" bind:value={grossEur} />
          <input type="number" min="10000" max="1500000" step="1000" bind:value={grossEur} aria-label="Gross salary EUR" />
        </div>
      </label>

      <label class="rf-field">
        <span>
          {L('Dividendes / plus-values / an', 'Dividends / Capital Gains / yr', 'Dividenden / Kapitalgewinne / J.', 'Dividendos / plusvalías / año')}:
          <strong>{fmtEur(capitalGainsEur, lang, 0)}</strong>
        </span>
        <div class="rf-range-row">
          <input type="range" min="0" max="200000" step="2500" bind:value={capitalGainsEur} />
          <input type="number" min="0" max="5000000" step="1000" bind:value={capitalGainsEur} aria-label="Capital gains EUR" />
        </div>
      </label>

      <label class="rf-field">
        <span>
          {L('Immobilier net (base IFI)', 'Net Real Estate (IFI base)', 'Netto-Immobilien (IFI)', 'Inmuebles netos (base IFI)')}:
          <strong>{fmtEur(netRealEstateEur, lang, 0)}</strong>
        </span>
        <div class="rf-range-row">
          <input type="range" min="0" max="3000000" step="50000" bind:value={netRealEstateEur} />
          <input type="number" min="0" max="20000000" step="25000" bind:value={netRealEstateEur} aria-label="Net real estate EUR" />
        </div>
      </label>
    </div>
  </section>

  {#if activeMode === 'adopt'}
    <!-- MODE A: ADOPT ONE OF 100 LEAN-4 COUNTRIES -->
    <section class="rf-panel">
      <div class="rf-adopt-head">
        <div>
          <h2>
            {L(
              `Scénario contrefactuel : la France applique le modèle ${countryFlag(targetCountry.iso2)} ${getCountryName(targetCountry, lang)}`,
              `Counterfactual: France adopts ${countryFlag(targetCountry.iso2)} ${getCountryName(targetCountry, lang)}’s tax model`,
              `Szenario: Frankreich übernimmt das Modell ${countryFlag(targetCountry.iso2)} ${getCountryName(targetCountry, lang)}`,
              `Contrafactual: Francia adopta el modelo de ${countryFlag(targetCountry.iso2)} ${getCountryName(targetCountry, lang)}`,
            )}
          </h2>
          <p class="rf-sub-note">
            {lang === 'en' ? targetCountry.tax?.noteEn : targetCountry.tax?.noteFr}
          </p>
        </div>
        <select class="rf-select" bind:value={adoptIso3} aria-label="Target country tax system">
          {#each nonFranceCountries as c}
            <option value={c.iso3}>
              {countryFlag(c.iso2)} {getCountryName(c, lang)} — {L('Coin fiscal', 'Wedge', 'Keil', 'Cuña')} {c.tax?.taxWedge}% · TVA {c.tax?.vat}%
            </option>
          {/each}
        </select>
      </div>

      <div class="rf-quick-picks">
        {#each QUICK_PICKS as iso}
          {@const c = COUNTRY_BY_ISO3[iso]}
          {#if c}
            <button type="button" class="pill {adoptIso3 === iso ? 'active' : ''}" onclick={() => (adoptIso3 = iso)}>
              {countryFlag(c.iso2)} {getCountryName(c, lang)}
            </button>
          {/if}
        {/each}
      </div>

      <!-- Household Verdict KPIs -->
      <div class="rf-kpi-grid">
        <div class="rf-kpi is-primary">
          <span>{L('Écart total sur votre foyer / an', 'Total Household Delta / yr', 'Gesamtdifferenz Haushalt / J.', 'Diferencia total hogar / año')}</span>
          <strong class={annualHouseholdGain >= 0 ? 'is-good' : 'is-alert'}>
            {annualHouseholdGain >= 0 ? '+' : '−'}{fmtEur(Math.abs(annualHouseholdGain), lang, 0)}
          </strong>
          <em>
            {monthlyHouseholdGain >= 0 ? '+' : '−'}{fmtEur(Math.abs(monthlyHouseholdGain), lang, 0)}/{L('mois', 'mo', 'Monat', 'mes')}
            ({L('salaire + capital + patrimoine', 'salary + capital + wealth', 'Gehalt + Kapital + Vermögen', 'salario + capital + patrimonio')})
          </em>
        </div>

        <div class="rf-kpi">
          <span>{L('Salaire net en poche / mois', 'Net Salary / mo', 'Nettogehalt / Monat', 'Salario neto / mes')}</span>
          <strong>{fmtEur(adoptSal.netMonthlyEur, lang, 0)}</strong>
          <em>
            {L('vs', 'vs', 'vs.', 'vs')} {fmtEur(frSal.netMonthlyEur, lang, 0)} {L('en France', 'in France', 'in Frankreich', 'en Francia')}
            ({adoptSal.netMonthlyEur - frSal.netMonthlyEur >= 0 ? '+' : '−'}{fmtEur(Math.abs(adoptSal.netMonthlyEur - frSal.netMonthlyEur), lang, 0)}/m)
          </em>
        </div>

        <div class="rf-kpi">
          <span>{L('Impôt sur capital & patrimoine', 'Capital & Wealth Tax', 'Kapital- & Vermögensteuer', 'Impuesto capital y patrimonio')}</span>
          <strong>{fmtEur(adoptCapitalTax + adoptWealthTax, lang, 0)}/an</strong>
          <em>
            {L('vs', 'vs', 'vs.', 'vs')} {fmtEur(frCapitalTax + frWealthTax, lang, 0)}/an (PFU 31,4&#8239;% + IFI)
          </em>
        </div>

        <div class="rf-kpi">
          <span>{L('Coût employeur (Superbrut)', 'Employer Cost', 'Arbeitgeberkosten', 'Coste laboral total')}</span>
          <strong>{fmtEur(adoptSal.superbrutEur, lang, 0)}/an</strong>
          <em>
            {L('vs', 'vs', 'vs.', 'vs')} {fmtEur(frSal.superbrutEur, lang, 0)}/an {L('en France', 'in France', 'in Frankreich', 'en Francia')}
          </em>
        </div>
      </div>

      <!-- Macro Public-Services & Fiscal Trade-off Strip -->
      <div class="rf-macro-strip">
        <div>
          <span>{L('Prélèvements / PIB', 'Tax / GDP', 'Steuerquote / BIP', 'Presión fiscal / PIB')}</span>
          <strong>{targetCountry.tax?.totalTaxGdp}&#8239;%</strong>
          <em>FR : {france.tax?.totalTaxGdp}&#8239;%</em>
        </div>
        <div>
          <span>{L('TVA standard', 'Standard VAT', 'Regel-MwSt.', 'IVA general')}</span>
          <strong>{targetCountry.tax?.vat}&#8239;%</strong>
          <em>FR : {france.tax?.vat}&#8239;%</em>
        </div>
        <div>
          <span>{L('IS (Sociétés)', 'Corporate Tax', 'Körperschaftsteuer', 'Sociedades (IS)')}</span>
          <strong>{targetCountry.tax?.cit}&#8239;%</strong>
          <em>FR : {france.tax?.cit}&#8239;%</em>
        </div>
        <div>
          <span>{L('Inégalités (Gini)', 'Inequality (Gini)', 'Ungleichheit (Gini)', 'Desigualdad (Gini)')}</span>
          <strong>{targetCountry.gini != null ? targetCountry.gini.toFixed(1) : '—'}</strong>
          <em>FR : {france.gini != null ? france.gini.toFixed(1) : '31.5'}</em>
        </div>
        <div>
          <span>{L('Espérance de vie', 'Life Expectancy', 'Lebenserwartung', 'Esperanza de vida')}</span>
          <strong>{targetCountry.lifeExp != null ? `${targetCountry.lifeExp.toFixed(1)} a` : '—'}</strong>
          <em>FR : {france.lifeExp != null ? `${france.lifeExp.toFixed(1)} a` : '83.0 a'}</em>
        </div>
      </div>

      <!-- 5-Archetype Distribution Table -->
      <h3 class="rf-subhead">
        {L(
          `Effet distributif du modèle ${getCountryName(targetCountry, lang)} sur 5 profils français (SMIC → Top 1 %)`,
          `Distributional impact of ${getCountryName(targetCountry, lang)} across 5 French income profiles (SMIC → Top 1%)`,
          `Verteilungswirkung (${getCountryName(targetCountry, lang)}) über 5 Einkommensprofile (SMIC → Top 1 %)`,
          `Efecto distributivo (${getCountryName(targetCountry, lang)}) en 5 perfiles franceses (SMI → Top 1 %)`,
        )}
      </h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Profil français', 'French Profile', 'Profil', 'Perfil francés')}</th>
              <th class="num">{L('Brut / an', 'Gross / yr', 'Brutto / J.', 'Bruto / año')}</th>
              <th class="num">🇫🇷 {L('Net / mois', 'Net / mo', 'Netto / M.', 'Neto / mes')}</th>
              <th class="num">{countryFlag(targetCountry.iso2)} {L('Net / mois', 'Net / mo', 'Netto / M.', 'Neto / mes')}</th>
              <th class="num">{L('Écart net / mois', 'Net Delta / mo', 'Differenz / M.', 'Diferencia / mes')}</th>
              <th class="num">{L('Coin fiscal', 'Tax Wedge', 'Steuerkeil', 'Cuña fiscal')}</th>
            </tr>
          </thead>
          <tbody>
            {#each adoptArchetypeRows as r}
              <tr>
                <td><strong>{r.label}</strong></td>
                <td class="num">{fmtEur(r.gross, lang, 0)}</td>
                <td class="num">{fmtEur(r.frNetMo, lang, 0)}</td>
                <td class="num"><strong>{fmtEur(r.targetNetMo, lang, 0)}</strong></td>
                <td class="num {r.deltaMo >= 0 ? 'is-good' : 'is-alert'}">
                  <strong>{r.deltaMo >= 0 ? '+' : '−'}{fmtEur(Math.abs(r.deltaMo), lang, 0)}/m</strong>
                </td>
                <td class="num">{r.targetWedge.toFixed(1)}&#8239;% <span class="muted">(FR {r.frWedge.toFixed(1)}%)</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <div class="rf-foot-links">
        {#if corridorPagePath(targetCountry, lang)}
          <a href={corridorPagePath(targetCountry, lang)} class="btn btn-primary">
            {L(`Dossier complet France vs ${getCountryName(targetCountry, lang)} →`, `Full France vs ${getCountryName(targetCountry, lang)} Dossier →`, `Vollvergleich Frankreich vs. ${getCountryName(targetCountry, lang)} →`, `Comparativa Francia vs ${getCountryName(targetCountry, lang)} →`)}
          </a>
        {/if}
        <a href={`${localePath(lang, '/expatriation')}?to=${targetCountry.iso3}`} class="btn btn-ghost">
          {L('Simuler expatriation réelle (avec PPA & Exit Tax) →', 'Simulate actual relocation (with PPP & Exit Tax) →', 'Echte Auswanderung simulieren (inkl. KKP) →', 'Simular expatriación real (con PPA y Exit Tax) →')}
        </a>
      </div>
    </section>
  {:else}
    <!-- MODE B: CUSTOM 2026 FRENCH SCHEDULE BUILDER -->
    <section class="rf-panel">
      <div class="rf-adopt-head">
        <div>
          <h2>
            {L(
              'Constructeur de réforme du barème français 2026',
              'Custom 2026 French Tax Schedule Builder',
              'Eigener Frankreich-Steuertarif 2026',
              'Constructor de reforma de la escala francesa 2026',
            )}
          </h2>
          <p class="rf-sub-note">
            {L(
              'Modifiez les tranches d’impôt sur le revenu, passez à une flat tax ou ajustez le PFU pour observer immédiatement qui gagne et qui paie davantage.',
              'Tune income tax brackets, toggle a flat tax, or adjust the capital PFU rate to see winners and losers across all French income deciles.',
              'Passen Sie ESt-Tarifstufen, Flat Tax oder Kapitalsteuer (PFU) an und sehen Sie sofort Gewinner und Verlierer.',
              'Ajusta los tramos del IR, activa un tipo único o cambia el PFU para ver quién gana y quién paga más.',
            )}
          </p>
        </div>
        <button type="button" class="btn btn-ghost" onclick={resetCustomToLaw2026}>
          {L('Réinitialiser Loi 2026', 'Reset to 2026 Law', 'Gesetz 2026 zurücksetzen', 'Restablecer Ley 2026')}
        </button>
      </div>

      <div class="rf-quick-picks">
        <button type="button" class="pill" onclick={() => applyPreset('estonia22')}>
          🇪🇪 {L('Flat tax 22 % (style Estonie)', '22% Flat Tax (Estonia style)', '22 % Flat Tax (Estland)', 'Tipo único 22 % (Estonia)')}
        </button>
        <button type="button" class="pill" onclick={() => applyPreset('indexing5')}>
          📉 {L('Allègement classes moyennes', 'Middle-class tax cut', 'Mittelstand-Entlastung', 'Alivio clase media')}
        </button>
        <button type="button" class="pill" onclick={() => applyPreset('pfu33')}>
          🏛️ {L('PFU 33 % + tranche 48 %', '33% PFU + 48% top bracket', '33 % PFU + 48 % Spitzensteuersatz', 'PFU 33 % + tramo 48 %')}
        </button>
        <button type="button" class="pill" onclick={() => applyPreset('progressif')}>
          ⚖️ {L('Hyper-progressif (0 % ≤ 15k / 50 %)', 'Hyper-progressive (0% ≤ 15k / 50%)', 'Stark progressiv (0 % ≤ 15k / 50 %)', 'Hiperprogresivo (0 % ≤ 15k / 50 %)')}
        </button>
      </div>

      <div class="rf-custom-controls">
        <label class="rf-toggle">
          <input type="checkbox" bind:checked={flatTaxMode} />
          <span>{L('Activer une Flat Tax IR (taux unique au-delà du seuil exonéré)', 'Enable Flat Income Tax (single rate above exempt allowance)', 'Flat Tax aktivieren (Einheitssatz über Grundfreibetrag)', 'Activar tipo único de IR (sobre mínimo exento)')}</span>
        </label>

        <div class="rf-sliders-grid">
          <label class="rf-field">
            <span>{L('Seuil exonéré (0 %)', '0% Exempt Allowance', 'Grundfreibetrag (0 %)', 'Mínimo exento (0 %)')}: <strong>{fmtEur(zeroThresholdEur, lang, 0)}</strong></span>
            <input type="range" min="0" max="25000" step="500" bind:value={zeroThresholdEur} />
          </label>

          {#if flatTaxMode}
            <label class="rf-field">
              <span>{L('Taux Flat Tax IR', 'Flat Income Tax Rate', 'Flat-Tax-Satz', 'Tipo único IR')}: <strong>{flatRatePct}&#8239;%</strong></span>
              <input type="range" min="5" max="40" step="1" bind:value={flatRatePct} />
            </label>
          {:else}
            <label class="rf-field">
              <span>{L('Tranche 1 (→ 29 579 €)', 'Bracket 1 (→ €29,579)', 'Stufe 1 (→ 29.579 €)', 'Tramo 1 (→ 29.579 €)')}: <strong>{bracket1Pct}&#8239;%</strong></span>
              <input type="range" min="0" max="25" step="1" bind:value={bracket1Pct} />
            </label>
            <label class="rf-field">
              <span>{L('Tranche 2 (→ 84 577 €)', 'Bracket 2 (→ €84,577)', 'Stufe 2 (→ 84.577 €)', 'Tramo 2 (→ 84.577 €)')}: <strong>{bracket2Pct}&#8239;%</strong></span>
              <input type="range" min="10" max="45" step="1" bind:value={bracket2Pct} />
            </label>
            <label class="rf-field">
              <span>{L('Tranche 3 (→ 181 917 €)', 'Bracket 3 (→ €181,917)', 'Stufe 3 (→ 181.917 €)', 'Tramo 3 (→ 181.917 €)')}: <strong>{bracket3Pct}&#8239;%</strong></span>
              <input type="range" min="20" max="55" step="1" bind:value={bracket3Pct} />
            </label>
            <label class="rf-field">
              <span>{L('Tranche 4 (> 181 917 €)', 'Top Bracket (> €181,917)', 'Spitzensatz (> 181.917 €)', 'Tramo 4 (> 181.917 €)')}: <strong>{bracket4Pct}&#8239;%</strong></span>
              <input type="range" min="25" max="65" step="1" bind:value={bracket4Pct} />
            </label>
          {/if}

          <label class="rf-field">
            <span>{L('PFU Capital (Loi 2026 = 31,4 %)', 'Capital PFU (2026 Law = 31.4%)', 'Kapitalsteuer PFU (2026 = 31,4 %)', 'PFU Capital (Ley 2026 = 31,4 %)')}: <strong>{pfuPct.toFixed(1)}&#8239;%</strong></span>
            <input type="range" min="15" max="45" step="0.5" bind:value={pfuPct} />
          </label>
        </div>
      </div>

      <div class="rf-kpi-grid">
        <div class="rf-kpi is-primary">
          <span>{L('Impact sur votre IR annuel', 'Impact on Your Annual Income Tax', 'Wirkung auf Ihre ESt / Jahr', 'Impacto en tu IR anual')}</span>
          <strong class={customSelf.deltaIrAnnual <= 0 ? 'is-good' : 'is-alert'}>
            {customSelf.deltaIrAnnual <= 0 ? '−' : '+'}{fmtEur(Math.abs(customSelf.deltaIrAnnual), lang, 0)}
          </strong>
          <em>{L('Votre net', 'Your net', 'Ihr Netto', 'Tu neto')}: {fmtEur(customSelf.customNetMo, lang, 0)}/m (vs {fmtEur(customSelf.baselineNetMo, lang, 0)}/m)</em>
        </div>
        <div class="rf-kpi">
          <span>{L('Impact sur votre capital (PFU)', 'Impact on Your Capital Tax', 'Wirkung auf Kapitalsteuer', 'Impacto en tu capital (PFU)')}</span>
          <strong class={customPfuDelta <= 0 ? 'is-good' : 'is-alert'}>
            {customPfuDelta <= 0 ? '−' : '+'}{fmtEur(Math.abs(customPfuDelta), lang, 0)}/an
          </strong>
          <em>{fmtEur(customPfuTax, lang, 0)} vs {fmtEur(frCapitalTax, lang, 0)} (31,4&#8239;%)</em>
        </div>
      </div>

      <h3 class="rf-subhead">
        {L('Impact de votre réforme sur les 5 archétypes français', 'Impact of Your Reform Across 5 French Income Archetypes', 'Wirkung Ihrer Reform auf 5 Einkommensprofile', 'Impacto de tu reforma en 5 perfiles franceses')}
      </h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{L('Profil', 'Profile', 'Profil', 'Perfil')}</th>
              <th class="num">{L('Brut / an', 'Gross / yr', 'Brutto / J.', 'Bruto / año')}</th>
              <th class="num">{L('IR Loi 2026', '2026 Law IR', 'ESt 2026', 'IR Ley 2026')}</th>
              <th class="num">{L('IR Réforme', 'Reform IR', 'ESt Reform', 'IR Reforma')}</th>
              <th class="num">{L('Gain / perte net / an', 'Net Gain / Loss / yr', 'Netto-Delta / J.', 'Ganancia / pérdida / año')}</th>
            </tr>
          </thead>
          <tbody>
            {#each customArchetypeRows as r}
              {@const netGain = -r.deltaIrAnnual}
              <tr>
                <td><strong>{r.label}</strong></td>
                <td class="num">{fmtEur(r.gross, lang, 0)}</td>
                <td class="num">{fmtEur(r.baselineIr, lang, 0)}</td>
                <td class="num"><strong>{fmtEur(r.customIr, lang, 0)}</strong></td>
                <td class="num {netGain >= 0 ? 'is-good' : 'is-alert'}">
                  <strong>{netGain >= 0 ? '+' : '−'}{fmtEur(Math.abs(netGain), lang, 0)}/an</strong>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/if}
</div>

<style>
  .rf-wrap { display: flex; flex-direction: column; gap: 18px; }
  .rf-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .rf-top-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }
  .rf-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
  .rf-tab {
    padding: 9px 14px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
    color: var(--text-soft);
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .rf-tab.is-active {
    background: var(--blue);
    border-color: var(--blue);
    color: #fff;
  }
  .rf-profile-badge {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 4px 8px;
    border-radius: 4px;
  }

  .rf-inputs-grid,
  .rf-sliders-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 14px;
  }
  .rf-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--text-soft); }
  .rf-field strong { color: var(--blue); font-family: var(--mono); }
  .rf-range-row { display: flex; align-items: center; gap: 8px; }
  .rf-range-row input[type='range'],
  .rf-field input[type='range'] { flex: 1; accent-color: var(--blue); }
  .rf-range-row input[type='number'] {
    width: 104px;
    padding: 5px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.82rem;
    font-weight: 600;
  }

  .rf-adopt-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 12px;
  }
  .rf-adopt-head h2 { margin: 0 0 5px; font-size: 1.22rem; }
  .rf-sub-note { margin: 0; font-size: 0.84rem; color: var(--text-soft); max-width: 68ch; line-height: 1.48; }
  .rf-select {
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.85rem;
    min-width: 260px;
  }
  .rf-quick-picks { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }

  .rf-kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 10px;
    margin-bottom: 14px;
  }
  .rf-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .rf-kpi.is-primary {
    border-color: rgba(0, 0, 145, 0.35);
    background: rgba(0, 0, 145, 0.04);
  }
  .rf-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .rf-kpi strong { display: block; font-family: var(--serif); font-size: 1.45rem; color: var(--text); }
  .rf-kpi em { display: block; font-style: normal; font-size: 0.73rem; color: var(--text-soft); margin-top: 4px; }

  .rf-macro-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    margin-bottom: 16px;
  }
  .rf-macro-strip span { display: block; font-size: 0.7rem; color: var(--muted); }
  .rf-macro-strip strong { display: block; font-family: var(--mono); font-size: 0.96rem; color: var(--text); margin: 2px 0; }
  .rf-macro-strip em { display: block; font-style: normal; font-family: var(--mono); font-size: 0.68rem; color: var(--text-soft); }

  .rf-subhead { margin: 14px 0 10px; font-size: 1.02rem; }
  .rf-custom-controls {
    padding: 14px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    margin-bottom: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .rf-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
  }
  .rf-foot-links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
  .muted { color: var(--muted); font-size: 0.75rem; }
</style>
