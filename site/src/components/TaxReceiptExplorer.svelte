<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { calcSalaireBrutNet2026 } from '../lib/tax2026';
  import { subscribeUnlockedProfile } from '../lib/profileStore';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let grossEur = $state<number>(48000);
  let capitalGainsEur = $state<number>(3000);
  let includeEmployerSs = $state<boolean>(true);
  let includeVat = $state<boolean>(true);
  let usingProfile = $state<boolean>(false);

  onMount(() => {
    const unsub = subscribeUnlockedProfile((p) => {
      if (p) {
        usingProfile = true;
        if (p.salaireBrutAnnuel > 0) grossEur = Math.round(p.salaireBrutAnnuel);
        if (p.dividendesBruts > 0) capitalGainsEur = Math.round(p.dividendesBruts);
      } else {
        usingProfile = false;
      }
    });
    return unsub;
  });

  // Exact 1:1 match with franceBudget2026SharesBps in WealthCompounding.lean (sum = 10000 bps = 100.00%)
  const MISSIONS = [
    {
      bps: 2520,
      color: '#000091',
      fr: 'Retraites & vieillesse',
      en: 'Pensions & Old Age',
      de: 'Renten & Alterssicherung',
      es: 'Pensiones y Jubilación',
      detailFr: 'Pensions de base (CNAV), complémentaires (Agirc-Arrco) et fonction publique',
      detailEn: 'State pensions (CNAV), complementary schemes (Agirc-Arrco) & public pensions',
    },
    {
      bps: 1840,
      color: '#0f6b4b',
      fr: 'Santé & Assurance maladie',
      en: 'Healthcare & Hospitals',
      de: 'Gesundheit & Krankenhäuser',
      es: 'Sanidad y Hospitales',
      detailFr: 'Hôpital public, remboursements Sécurité sociale, soins de ville & médicaments',
      detailEn: 'Public hospitals, universal health insurance reimbursements & primary care',
    },
    {
      bps: 1180,
      color: '#2d5a9e',
      fr: 'Protection sociale, Famille & Chômage',
      en: 'Family, Unemployment & Social Safety Net',
      de: 'Familie, Arbeitslosigkeit & Soziales',
      es: 'Familia, Desempleo y Protección Social',
      detailFr: 'Allocations familiales (CAF), assurance chômage, RSA, AAH, APL',
      detailEn: 'Family benefits (CAF), unemployment insurance, disability & housing aid',
    },
    {
      bps: 1040,
      color: '#4c46b6',
      fr: 'Éducation & Enseignement supérieur',
      en: 'Education & Universities',
      de: 'Bildung & Hochschulen',
      es: 'Educación y Universidades',
      detailFr: 'Écoles, collèges, lycées, universités publiques & recherche (CNRS)',
      detailEn: 'Primary/secondary schools, public universities & national research',
    },
    {
      bps: 940,
      color: '#1b7a78',
      fr: 'Action économique, Transports & Logement',
      en: 'Transport, Economy & Housing',
      de: 'Verkehr, Wirtschaft & Wohnen',
      es: 'Transporte, Economía y Vivienda',
      detailFr: 'Rail (SNCF), routes, transports publics, soutien PME & logement social',
      detailEn: 'Rail & public transit, roads, SME support & social housing',
    },
    {
      bps: 880,
      color: '#6b7280',
      fr: 'Administration générale, Culture & Collectivités',
      en: 'Local Authorities, Culture & Administration',
      de: 'Verwaltung, Kultur & Kommunen',
      es: 'Administración, Cultura y Municipios',
      detailFr: 'Communes, départements, régions, culture, audiovisuel & services publics',
      detailEn: 'Municipalities, regional services, culture & civic administration',
    },
    {
      bps: 460,
      color: '#c9191e',
      fr: 'Charge de la dette publique',
      en: 'Public Debt Interest',
      de: 'Zinsdienst Staatsschulden',
      es: 'Intereses de la Deuda Pública',
      detailFr: 'Intérêts annuels versés sur la dette des administrations publiques (~60+ Md€/an)',
      detailEn: 'Annual interest payments on French sovereign debt (~€60B+/yr)',
    },
    {
      bps: 420,
      color: '#1f8a5b',
      fr: 'Transition écologique & Énergie',
      en: 'Climate, Ecology & Energy',
      de: 'Ökologischer Wandel & Energie',
      es: 'Transición Ecológica y Energía',
      detailFr: 'Rénovation énergétique (MaPrimeRénov’), eau, biodiversité & réseaux',
      detailEn: 'Energy renovation grants, water management & clean-grid infrastructure',
    },
    {
      bps: 380,
      color: '#3b4a6b',
      fr: 'Défense nationale',
      en: 'National Defense',
      de: 'Nationale Verteidigung',
      es: 'Defensa Nacional',
      detailFr: 'Armées, dissuasion, équipements LPM 2024–2030 & cybersécurité',
      detailEn: 'Armed forces, strategic deterrence & defense modernization',
    },
    {
      bps: 340,
      color: '#7a4b2a',
      fr: 'Sécurité, Justice & Police',
      en: 'Police, Justice & Security',
      de: 'Polizei, Justiz & Sicherheit',
      es: 'Seguridad, Justicia y Policía',
      detailFr: 'Police nationale, gendarmerie, tribunaux, administration pénitentiaire & pompiers',
      detailEn: 'Police, gendarmerie, courts, correctional services & civil protection',
    },
  ];

  const OECD_PEERS = [
    { flag: '🇫🇷', nameFr: 'France', nameEn: 'France', spendGdp: 57.1, pensionsGdp: 14.5, healthGdp: 9.0, eduGdp: 5.2, debtGdp: 2.3 },
    { flag: '🇸🇪', nameFr: 'Suède', nameEn: 'Sweden', spendGdp: 49.0, pensionsGdp: 10.6, healthGdp: 7.3, eduGdp: 6.7, debtGdp: 0.7 },
    { flag: '🇩🇪', nameFr: 'Allemagne', nameEn: 'Germany', spendGdp: 48.3, pensionsGdp: 10.4, healthGdp: 8.6, eduGdp: 4.5, debtGdp: 0.9 },
    { flag: '🇺🇸', nameFr: 'États-Unis', nameEn: 'United States', spendGdp: 36.2, pensionsGdp: 7.5, healthGdp: 9.2, eduGdp: 5.0, debtGdp: 3.1 },
    { flag: '🇨🇭', nameFr: 'Suisse', nameEn: 'Switzerland', spendGdp: 32.4, pensionsGdp: 6.9, healthGdp: 2.3, eduGdp: 5.5, debtGdp: 0.3 },
  ];

  let sal = $derived(calcSalaireBrutNet2026(grossEur, true, false, 'celib'));
  let empSs = $derived(Math.round(sal.chargesSalEuros));
  let erSs = $derived(Math.round(sal.chargesPatNetEuros));
  let ir = $derived(Math.round(sal.irEuros));
  let capTax = $derived(Math.round(capitalGainsEur * 0.314));
  // Estimated annual VAT assuming ~80% of net disposable income consumed at ~11.5% blended French VAT (5.5% food / 10% transit / 20% std)
  let estVat = $derived(Math.round(sal.netApresIREuros * 0.80 * 0.115));

  let totalContribution = $derived(
    ir + empSs + capTax + (includeEmployerSs ? erSs : 0) + (includeVat ? estVat : 0),
  );

  let receiptLines = $derived(
    MISSIONS.map((m) => ({
      ...m,
      label: L(m.fr, m.en, m.de, m.es),
      detail: lang === 'en' ? m.detailEn : m.detailFr,
      pct: m.bps / 100,
      eurosYear: Math.round((totalContribution * m.bps) / 10000),
      eurosMonth: Math.round((totalContribution * m.bps) / 120000),
    })),
  );
</script>

<div class="tr-wrap">
  <!-- Controls & Tax Total -->
  <section class="tr-panel">
    <div class="tr-head">
      <div>
        <span class="tr-badge-green">Lean 4 ✓ · france_budget_2026_exact_100_percent · LFI + PLFSS 2026</span>
        <h2>
          {L(
            'Votre reçu fiscal citoyen 2026 : chaque euro tracé par mission publique',
            'Your Personal 2026 French Tax Receipt: Every Euro Mapped by Mission',
            'Ihre persönliche Steuerquittung 2026 für Frankreich',
            'Tu recibo fiscal ciudadano 2026: cada euro por misión pública',
          )}
        </h2>
      </div>
      {#if usingProfile}
        <span class="tr-sync">✓ {L('Synchronisé avec votre coffre PQ', 'Synced with your PQ Vault', 'Mit PQ-Tresor synchronisiert', 'Sincronizado con tu bóveda PQ')}</span>
      {/if}
    </div>

    <div class="tr-inputs">
      <label class="tr-field">
        <span>{L('Salaire brut annuel', 'Annual Gross Salary', 'Jahresbrutto', 'Salario bruto anual')}: <strong>{fmtEur(grossEur, lang, 0)}</strong></span>
        <div class="tr-range">
          <input type="range" min="21000" max="250000" step="1000" bind:value={grossEur} />
          <input type="number" min="10000" max="1500000" step="1000" bind:value={grossEur} aria-label="Gross salary EUR" />
        </div>
      </label>

      <label class="tr-field">
        <span>{L('Dividendes / plus-values / an', 'Dividends / Capital Gains / yr', 'Kapitalerträge / Jahr', 'Dividendos / plusvalías / año')}: <strong>{fmtEur(capitalGainsEur, lang, 0)}</strong></span>
        <div class="tr-range">
          <input type="range" min="0" max="150000" step="1000" bind:value={capitalGainsEur} />
          <input type="number" min="0" max="5000000" step="1000" bind:value={capitalGainsEur} aria-label="Capital gains EUR" />
        </div>
      </label>
    </div>

    <div class="tr-toggles">
      <label><input type="checkbox" bind:checked={includeEmployerSs} /> {L('Inclure les cotisations patronales (superbrut)', 'Include employer social contributions', 'Arbeitgeberbeiträge einschließen', 'Incluir cotizaciones patronales')}</label>
      <label><input type="checkbox" bind:checked={includeVat} /> {L('Inclure la TVA estimée sur consommation (~11,5 %)', 'Include estimated consumption VAT (~11.5%)', 'Geschätzte MwSt. einschließen (~11,5 %)', 'Incluir IVA estimado en consumo (~11,5 %)')}</label>
    </div>

    <div class="tr-summary-grid">
      <div class="tr-kpi is-primary">
        <span>{L('Total de vos prélèvements 2026', 'Your Total 2026 Tax & Social Bill', 'Gesamtabgaben 2026', 'Total de tus aportes 2026')}</span>
        <strong>{fmtEur(totalContribution, lang, 0)}/{L('an', 'yr', 'J.', 'año')}</strong>
        <em>{fmtEur(Math.round(totalContribution / 12), lang, 0)}/{L('mois', 'mo', 'Monat', 'mes')} · {fmtEur(Math.round(totalContribution / 220), lang, 0)}/{L('jour ouvré', 'workday', 'Arbeitstag', 'día laboral')}</em>
      </div>
      <div class="tr-kpi">
        <span>{L('IR + PFU (État)', 'Income & Capital Tax', 'ESt + Kapitalsteuer', 'IR + PFU')}</span>
        <strong>{fmtEur(ir + capTax, lang, 0)}</strong>
        <em>IR {fmtEur(ir, lang, 0)} · PFU {fmtEur(capTax, lang, 0)}</em>
      </div>
      <div class="tr-kpi">
        <span>{L('Cotisations sociales (Sal. + Pat.)', 'Social Contributions', 'Sozialabgaben', 'Cotizaciones sociales')}</span>
        <strong>{fmtEur(empSs + (includeEmployerSs ? erSs : 0), lang, 0)}</strong>
        <em>{L('Sal.', 'Emp.')} {fmtEur(empSs, lang, 0)}{includeEmployerSs ? ` · ${L('Pat.', 'Er.')} ${fmtEur(erSs, lang, 0)}` : ''}</em>
      </div>
      <div class="tr-kpi">
        <span>{L('TVA estimée (consommation)', 'Estimated VAT', 'Geschätzte MwSt.', 'IVA estimado')}</span>
        <strong>{includeVat ? fmtEur(estVat, lang, 0) : '0 €'}</strong>
        <em>{L('Panier moyen pondéré ~11,5 %', 'Blended French basket ~11.5%', 'Gemischter Warenkorb ~11,5 %', 'Cesta media ponderada ~11,5 %')}</em>
      </div>
    </div>
  </section>

  <!-- 10-Mission Official Receipt Breakdown -->
  <section class="tr-panel">
    <div class="tr-sub-head">
      <h3>{L('Répartition consolidée de vos impôts (LFI 2026 + PLFSS 2026 — 100,0 %)', 'Consolidated Breakdown of Your Taxes (LFI 2026 + PLFSS 2026 — 100.0%)', 'Aufschlüsselung Ihrer Steuern nach Aufgabenbereich (100,0 %)', 'Desglose consolidado de tus impuestos (100,0 %)')}</h3>
      <a href="https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean/World/WealthCompounding.lean#L77" target="_blank" rel="noopener noreferrer">
        Lean 4 (100,00 %) ↗
      </a>
    </div>

    <div class="tr-bars">
      {#each receiptLines as line}
        <div class="tr-bar-row">
          <div class="tr-bar-top">
            <div>
              <strong>{line.label}</strong>
              <span class="tr-bar-detail">{line.detail}</span>
            </div>
            <div class="tr-bar-vals">
              <strong>{fmtEur(line.eurosYear, lang, 0)}/{L('an', 'yr', 'J.', 'año')}</strong>
              <em>{line.pct.toFixed(1)}&#8239;% · {fmtEur(line.eurosMonth, lang, 0)}/m</em>
            </div>
          </div>
          <div class="tr-track" aria-hidden="true">
            <div class="tr-fill" style={`width:${Math.min(100, line.pct * 3.6)}%; background:${line.color};`}></div>
          </div>
        </div>
      {/each}
    </div>
  </section>

  <!-- International OECD Public-Spending Comparison -->
  <section class="tr-panel">
    <h3>{L('Comment la France se compare-t-elle à ses voisins ? (% du PIB — OCDE)', 'How Does French Public Spending Compare? (% of GDP — OECD)', 'Internationaler Vergleich der Staatsausgaben (% BIP — OECD)', '¿Cómo se compara el gasto público francés? (% PIB — OCDE)')}</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{L('Pays', 'Country', 'Land', 'País')}</th>
            <th class="num">{L('Dépenses totales / PIB', 'Total Spending / GDP', 'Staatsquote / BIP', 'Gasto total / PIB')}</th>
            <th class="num">{L('Retraites / PIB', 'Pensions / GDP', 'Renten / BIP', 'Pensiones / PIB')}</th>
            <th class="num">{L('Santé / PIB', 'Health / GDP', 'Gesundheit / BIP', 'Sanidad / PIB')}</th>
            <th class="num">{L('Éducation / PIB', 'Education / GDP', 'Bildung / BIP', 'Educación / PIB')}</th>
            <th class="num">{L('Intérêts dette / PIB', 'Debt Interest / GDP', 'Zinsen / BIP', 'Intereses deuda / PIB')}</th>
          </tr>
        </thead>
        <tbody>
          {#each OECD_PEERS as p}
            <tr class={p.nameEn === 'France' ? 'is-fr' : ''}>
              <td><strong>{p.flag} {lang === 'en' ? p.nameEn : p.nameFr}</strong></td>
              <td class="num"><strong>{p.spendGdp.toFixed(1)}&#8239;%</strong></td>
              <td class="num">{p.pensionsGdp.toFixed(1)}&#8239;%</td>
              <td class="num">{p.healthGdp.toFixed(1)}&#8239;%</td>
              <td class="num">{p.eduGdp.toFixed(1)}&#8239;%</td>
              <td class="num">{p.debtGdp.toFixed(1)}&#8239;%</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="tr-foot">
      <a href={localePath(lang, '/reforme')} class="btn btn-primary">{L('Simuler une réforme fiscale →', 'Simulate a Tax Reform →', 'Steuerreform simulieren →', 'Simular reforma fiscal →')}</a>
      <a href={localePath(lang, '/cockpit')} class="btn btn-ghost">{L('Mon bilan & aides 2026 (/cockpit) →', 'My 2026 Cockpit & Benefits →', 'Mein Cockpit 2026 →', 'Mi balance 2026 (/cockpit) →')}</a>
    </div>
  </section>
</div>

<style>
  .tr-wrap { display: flex; flex-direction: column; gap: 18px; }
  .tr-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .tr-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 14px;
  }
  .tr-badge-green {
    display: inline-block;
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 3px 8px;
    border-radius: 4px;
    margin-bottom: 6px;
  }
  .tr-head h2 { margin: 0; font-size: 1.24rem; }
  .tr-sync {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 4px 8px;
    border-radius: 4px;
  }

  .tr-inputs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 14px;
    margin-bottom: 10px;
  }
  .tr-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; color: var(--text-soft); }
  .tr-field strong { color: var(--blue); font-family: var(--mono); }
  .tr-range { display: flex; align-items: center; gap: 8px; }
  .tr-range input[type='range'] { flex: 1; accent-color: var(--blue); }
  .tr-range input[type='number'] {
    width: 108px;
    padding: 5px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-weight: 600;
  }
  .tr-toggles { display: flex; flex-wrap: wrap; gap: 16px; font-size: 0.82rem; color: var(--text-soft); margin-bottom: 14px; }
  .tr-toggles label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }

  .tr-summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .tr-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .tr-kpi.is-primary { border-color: rgba(0, 0, 145, 0.35); background: rgba(0, 0, 145, 0.04); }
  .tr-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .tr-kpi strong { display: block; font-family: var(--serif); font-size: 1.42rem; color: var(--text); }
  .tr-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  .tr-sub-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
  }
  .tr-sub-head h3,
  .tr-panel h3 { margin: 0 0 12px; font-size: 1.08rem; }
  .tr-sub-head h3 { margin: 0; }
  .tr-sub-head a { font-family: var(--mono); font-size: 0.76rem; color: var(--blue); text-decoration: none; font-weight: 600; }

  .tr-bars { display: flex; flex-direction: column; gap: 12px; }
  .tr-bar-row { display: flex; flex-direction: column; gap: 5px; }
  .tr-bar-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .tr-bar-top strong { font-size: 0.88rem; color: var(--text); }
  .tr-bar-detail { display: block; font-size: 0.74rem; color: var(--muted); margin-top: 2px; }
  .tr-bar-vals { text-align: right; white-space: nowrap; }
  .tr-bar-vals strong { display: block; font-family: var(--mono); font-size: 0.9rem; color: var(--text); }
  .tr-bar-vals em { display: block; font-style: normal; font-family: var(--mono); font-size: 0.72rem; color: var(--text-soft); }
  .tr-track { width: 100%; height: 9px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
  .tr-fill { height: 100%; border-radius: 99px; }

  tr.is-fr { background: rgba(0, 0, 145, 0.04); }
  .tr-foot { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
</style>
