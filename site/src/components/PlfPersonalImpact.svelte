<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { calcIR2026, calcCDHRPurePFU, calcSuccession2026 } from '../lib/tax2026';
  import { subscribeUnlockedProfile } from '../lib/profileStore';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let netImposable = $state<number>(52000);
  let capitalGains = $state<number>(12000);
  let pensionIncome = $state<number>(0);
  let estatePerChild = $state<number>(250000);
  let isCouple = $state<boolean>(false);
  let usingProfile = $state<boolean>(false);

  // 5 live parliamentary PLF 2027 proposals (toggleable)
  let propIndexIr = $state<boolean>(true);
  let propPfu33 = $state<boolean>(true);
  let propCdhr180 = $state<boolean>(false);
  let propPensionCap = $state<boolean>(false);
  let propEstate150k = $state<boolean>(true);

  onMount(() => {
    const unsub = subscribeUnlockedProfile((p) => {
      if (p) {
        usingProfile = true;
        if (p.salaireBrutAnnuel > 0) netImposable = Math.round(p.salaireBrutAnnuel * 0.78);
        if (p.dividendesBruts > 0) capitalGains = Math.round(p.dividendesBruts);
        isCouple = p.sitIR.startsWith('couple');
      } else {
        usingProfile = false;
      }
    });
    return unsub;
  });

  function baremeScaled(r: number, scale: number): number {
    const rr = Math.max(0, Math.floor(r));
    const b0 = Math.round(11600 * scale);
    const b1 = Math.round(29579 * scale);
    const b2 = Math.round(84577 * scale);
    const b3 = Math.round(181917 * scale);
    return (
      Math.max(0, Math.min(rr, b1) - b0) * 0.11 +
      Math.max(0, Math.min(rr, b2) - b1) * 0.30 +
      Math.max(0, Math.min(rr, b3) - b2) * 0.41 +
      Math.max(0, rr - b3) * 0.45
    );
  }

  let impact = $derived.by(() => {
    const sit = isCouple ? 'couple' : 'celib';
    const parts = isCouple ? 2 : 1;

    // 1. IR +2% inflation indexation
    const baseIr = calcIR2026(netImposable, sit, 'metro', true);
    const rniPerPart = baseIr.rni / parts;
    const irUnindexed = Math.round(baremeScaled(rniPerPart, 1.0) * parts);
    const irIndexed = Math.round(baremeScaled(rniPerPart, 1.02) * parts);
    const deltaIndexIr = propIndexIr ? irIndexed - irUnindexed : 0; // negative = savings

    // 2. PFU 31.4% -> 33.0% (+1.6 pts)
    const deltaPfu33 = propPfu33 ? Math.round(capitalGains * 0.016) : 0;

    // 3. CDHR threshold lowered 250k -> 180k (or 500k -> 360k couple)
    const rfr = netImposable + capitalGains + pensionIncome;
    const baseCdhr = calcCDHRPurePFU(capitalGains, isCouple, 0).cdhrEuros;
    const newThresh = isCouple ? 360000 : 180000;
    let extraCdhr = 0;
    if (propCdhr180 && rfr > newThresh && capitalGains > 0) {
      const target20 = Math.round(rfr * 0.20);
      const currentDirect = Math.round(baseIr.totalCents / 100 + capitalGains * 0.128 + baseCdhr);
      extraCdhr = Math.max(0, target20 - currentDirect);
    }

    // 4. 10% pension abatement replaced by €2,000 flat cap (instead of €4,399)
    let deltaPensionCap = 0;
    if (propPensionCap && pensionIncome > 20000) {
      const currentAb = Math.min(4399, Math.round(pensionIncome * 0.10));
      const newAb = Math.min(2000, pensionIncome);
      const extraTaxable = Math.max(0, currentAb - newAb);
      const marginalRate = rniPerPart > 84577 ? 0.41 : rniPerPart > 29579 ? 0.30 : rniPerPart > 11600 ? 0.11 : 0;
      deltaPensionCap = Math.round(extraTaxable * marginalRate);
    }

    // 5. Direct-line succession allowance 100k -> 150k (one-off inheritance impact)
    const baseEstate = calcSuccession2026(estatePerChild, 'ligneDirecte', 0).droitsEuros;
    const newEstate = calcSuccession2026(Math.max(0, estatePerChild - 50000), 'ligneDirecte', 0).droitsEuros;
    const deltaEstate = propEstate150k ? Math.round(newEstate - baseEstate) : 0;

    const totalAnnualTaxDelta = deltaIndexIr + deltaPfu33 + extraCdhr + deltaPensionCap;

    return {
      deltaIndexIr,
      deltaPfu33,
      extraCdhr,
      deltaPensionCap,
      deltaEstate,
      totalAnnualTaxDelta,
    };
  });
</script>

<section class="plf-pi-card" aria-labelledby="plf-pi-title">
  <div class="plf-pi-head">
    <div>
      <span class="plf-pi-badge">PLF 2027 · {L('Simulateur personnel en direct', 'Live Personal Impact Simulator', 'Persönlicher PLF-2027-Rechner', 'Simulador personal PLF 2027')}</span>
      <h2 id="plf-pi-title">
        {L(
          'Quel impact auront les amendements du PLF 2027 sur votre impôt ?',
          'How Would Key 2027 French Budget Amendments Hit Your Taxes?',
          'Wie wirken sich PLF-2027-Änderungen auf Ihre Steuern aus?',
          '¿Cómo impactarían las enmiendas del PLF 2027 en tus impuestos?',
        )}
      </h2>
      <p>
        {L(
          'Cochez les mesures fiscales en débat au Parlement (indexation IR, PFU 33 %, CDHR, retraites, succession) pour mesurer immédiatement l’écart exact en euros sur votre foyer.',
          'Toggle 5 real French parliamentary tax proposals (IR bracket indexing, 33% PFU, expanded CDHR, pension cap, €150k estate allowance) to compute the exact euro impact on your household.',
          'Aktivieren Sie 5 reale französische Haushaltsvorschläge (Tarifindexierung, 33 % PFU, CDHR, Rentenfreibetrag, Erbschaftssteuer), um die Euro-Wirkung zu sehen.',
          'Activa las 5 medidas parlamentarias en debate (indexación IR, PFU 33 %, CDHR, pensiones, sucesiones) para calcular al euro su impacto en tu hogar.',
        )}
      </p>
    </div>
    {#if usingProfile}
      <span class="plf-pi-sync">✓ {L('Coffre PQ connecté', 'PQ Vault synced', 'PQ-Tresor verbunden', 'Bóveda PQ conectada')}</span>
    {/if}
  </div>

  <!-- Quick Household Inputs -->
  <div class="plf-pi-inputs">
    <label class="plf-pi-field">
      <span>{L('Revenu net imposable / an', 'Annual Taxable Income', 'Steuerpflichtiges Einkommen', 'Base imponible anual')}: <strong>{fmtEur(netImposable, lang, 0)}</strong></span>
      <input type="range" min="15000" max="260000" step="2000" bind:value={netImposable} />
    </label>
    <label class="plf-pi-field">
      <span>{L('Dividendes / plus-values / an', 'Dividends / Capital Gains', 'Dividenden / Kapitalgewinne', 'Dividendos / plusvalías')}: <strong>{fmtEur(capitalGains, lang, 0)}</strong></span>
      <input type="range" min="0" max="200000" step="2000" bind:value={capitalGains} />
    </label>
    <label class="plf-pi-field">
      <span>{L('Pensions de retraite / an', 'Pension Income / yr', 'Renteneinkommen / J.', 'Pensiones / año')}: <strong>{fmtEur(pensionIncome, lang, 0)}</strong></span>
      <input type="range" min="0" max="80000" step="2000" bind:value={pensionIncome} />
    </label>
    <label class="plf-pi-field">
      <span>{L('Part succession / enfant', 'Estate Share / Child', 'Erbschaftsanteil / Kind', 'Herencia / hijo')}: <strong>{fmtEur(estatePerChild, lang, 0)}</strong></span>
      <input type="range" min="100000" max="800000" step="25000" bind:value={estatePerChild} />
    </label>
  </div>

  <div class="plf-pi-couple">
    <button type="button" class="pill {!isCouple ? 'active' : ''}" onclick={() => (isCouple = false)}>
      {L('Célibataire (1 part)', 'Single (1 share)', 'Alleinstehend (1 Teil)', 'Soltero (1 parte)')}
    </button>
    <button type="button" class="pill {isCouple ? 'active' : ''}" onclick={() => (isCouple = true)}>
      {L('Couple marié / pacsé (2 parts)', 'Married / PACS Couple (2 shares)', 'Verheiratet / PACS (2 Teile)', 'Pareja casada / PACS (2 partes)')}
    </button>
  </div>

  <!-- 5 Toggleable Parliamentary Proposals -->
  <div class="plf-pi-proposals">
    <label class="plf-prop {propIndexIr ? 'is-on' : ''}">
      <input type="checkbox" bind:checked={propIndexIr} />
      <div class="plf-prop-body">
        <strong>1. {L('Indexation du barème IR +2 % (inflation)', 'IR Bracket Inflation Indexing (+2%)', 'ESt-Tarifindexierung +2 %', 'Indexación de tramos IR +2 %')}</strong>
        <span>{L('Revalorisation des 5 tranches CGI Art. 197', 'Shifts all 5 CGI Art. 197 brackets upward by 2%', 'Anhebung aller 5 CGI Art. 197 Stufen um 2 %', 'Revalorización de los 5 tramos CGI Art. 197')}</span>
      </div>
      <em class={impact.deltaIndexIr <= 0 ? 'is-good' : 'is-alert'}>
        {impact.deltaIndexIr <= 0 ? '−' : '+'}{fmtEur(Math.abs(impact.deltaIndexIr), lang, 0)}/{L('an', 'yr', 'J.', 'año')}
      </em>
    </label>

    <label class="plf-prop {propPfu33 ? 'is-on' : ''}">
      <input type="checkbox" bind:checked={propPfu33} />
      <div class="plf-prop-body">
        <strong>2. {L('Hausse du PFU capital : 31,4 % → 33 %', 'Capital PFU Hike: 31.4% → 33%', 'Kapitalsteuer PFU: 31,4 % → 33 %', 'Subida PFU capital: 31,4 % → 33 %')}</strong>
        <span>{L('+1,6 pt sur dividendes, intérêts & plus-values', '+1.6 pts on dividends, interest & equity gains', '+1,6 Pkt. auf Dividenden & Kapitalgewinne', '+1,6 pts en dividendos y plusvalías')}</span>
      </div>
      <em class={impact.deltaPfu33 <= 0 ? 'is-good' : 'is-alert'}>
        +{fmtEur(impact.deltaPfu33, lang, 0)}/{L('an', 'yr', 'J.', 'año')}
      </em>
    </label>

    <label class="plf-prop {propCdhr180 ? 'is-on' : ''}">
      <input type="checkbox" bind:checked={propCdhr180} />
      <div class="plf-prop-body">
        <strong>3. {L('Extension CDHR 20 % (seuil 250k € → 180k €)', 'CDHR 20% Minimum Tax Expansion (€250k → €180k)', 'CDHR 20 % Mindeststeuer ab 180.000 €', 'Ampliación CDHR 20 % (umbral 250k € → 180k €)')}</strong>
        <span>{L('Plancher de 20 % d’impôt direct sur les hauts revenus', '20% minimum direct tax floor lowered to €180k/€360k', '20 % Mindeststeuer bereits ab 180k € / 360k €', 'Suelo del 20 % rebajado a 180k € / 360k €')}</span>
      </div>
      <em class={impact.extraCdhr <= 0 ? 'is-good' : 'is-alert'}>
        +{fmtEur(impact.extraCdhr, lang, 0)}/{L('an', 'yr', 'J.', 'año')}
      </em>
    </label>

    <label class="plf-prop {propPensionCap ? 'is-on' : ''}">
      <input type="checkbox" bind:checked={propPensionCap} />
      <div class="plf-prop-body">
        <strong>4. {L('Abattement retraites 10 % → forfait 2 000 €', '10% Pension Allowance → €2,000 Flat Cap', 'Rentenfreibetrag 10 % → 2.000 € Pauschale', 'Reducción pensiones 10 % → tope 2.000 €')}</strong>
        <span>{L('Plafond abaissé de 4 399 € à 2 000 € (pensions > 20k €)', 'Cap cut from €4,399 to €2,000 for pensions > €20k', 'Obergrenze von 4.399 € auf 2.000 € gesenkt', 'Tope reducido de 4.399 € a 2.000 €')}</span>
      </div>
      <em class={impact.deltaPensionCap <= 0 ? 'is-good' : 'is-alert'}>
        +{fmtEur(impact.deltaPensionCap, lang, 0)}/{L('an', 'yr', 'J.', 'año')}
      </em>
    </label>

    <label class="plf-prop {propEstate150k ? 'is-on' : ''}">
      <input type="checkbox" bind:checked={propEstate150k} />
      <div class="plf-prop-body">
        <strong>5. {L('Abattement succession enfant : 100k € → 150k €', 'Direct-Line Estate Allowance: €100k → €150k', 'Erbschaftsfreibetrag Kind: 100k € → 150k €', 'Exención sucesión hijo: 100k € → 150k €')}</strong>
        <span>{L('Impact ponctuel lors d’une transmission par parent', 'One-off transfer savings per parent per child (CGI 779)', 'Einmalige Ersparnis pro Elternteil & Kind', 'Ahorro puntual en transmisión por progenitor')}</span>
      </div>
      <em class={impact.deltaEstate <= 0 ? 'is-good' : 'is-alert'}>
        {impact.deltaEstate <= 0 ? '−' : '+'}{fmtEur(Math.abs(impact.deltaEstate), lang, 0)} ({L('ponctuel', 'one-off', 'einmalig', 'puntual')})
      </em>
    </label>
  </div>

  <!-- Live Verdict Strip -->
  <div class="plf-pi-verdict">
    <div class="plf-pi-vcell">
      <span>{L('Variation nette de votre impôt annuel (mesures 1–4)', 'Net Annual Tax Change (Measures 1–4)', 'Jährliche Steueränderung (1–4)', 'Variación anual de impuestos (1–4)')}</span>
      <strong class={impact.totalAnnualTaxDelta <= 0 ? 'is-good' : 'is-alert'}>
        {impact.totalAnnualTaxDelta <= 0 ? '−' : '+'}{fmtEur(Math.abs(impact.totalAnnualTaxDelta), lang, 0)} / {L('an', 'yr', 'Jahr', 'año')}
      </strong>
    </div>
    <div class="plf-pi-vcell">
      <span>{L('Économie droits de succession (mesure 5)', 'Inheritance Tax Impact (Measure 5)', 'Erbschaftsteuer-Effekt (5)', 'Impacto en sucesiones (5)')}</span>
      <strong class="is-good">
        {impact.deltaEstate <= 0 ? '−' : '+'}{fmtEur(Math.abs(impact.deltaEstate), lang, 0)}
      </strong>
    </div>
    <a href={localePath(lang, '/reforme')} class="btn btn-primary">
      {L('Tester un barème complet (/reforme) →', 'Test Full Tax Reform (/reforme) →', 'Komplette Reform testen (/reforme) →', 'Probar reforma completa (/reforme) →')}
    </a>
  </div>
</section>

<style>
  .plf-pi-card {
    margin: 18px 0 22px;
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .plf-pi-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 14px;
  }
  .plf-pi-badge {
    display: inline-block;
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.08);
    padding: 3px 8px;
    border-radius: 4px;
    margin-bottom: 6px;
  }
  .plf-pi-head h2 { margin: 0 0 6px; font-size: 1.24rem; }
  .plf-pi-head p { margin: 0; font-size: 0.85rem; color: var(--text-soft); max-width: 70ch; line-height: 1.5; }
  .plf-pi-sync {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 4px 8px;
    border-radius: 4px;
  }

  .plf-pi-inputs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 12px;
    margin-bottom: 10px;
  }
  .plf-pi-field { display: flex; flex-direction: column; gap: 5px; font-size: 0.78rem; color: var(--text-soft); }
  .plf-pi-field strong { color: var(--blue); font-family: var(--mono); }
  .plf-pi-field input[type='range'] { accent-color: var(--blue); }
  .plf-pi-couple { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }

  .plf-pi-proposals { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
  .plf-prop {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 11px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    cursor: pointer;
  }
  .plf-prop.is-on { border-color: rgba(0, 0, 145, 0.35); background: rgba(0, 0, 145, 0.03); }
  .plf-prop input { width: 16px; height: 16px; accent-color: var(--blue); }
  .plf-prop-body strong { display: block; font-size: 0.86rem; color: var(--text); }
  .plf-prop-body span { display: block; font-size: 0.76rem; color: var(--text-soft); margin-top: 2px; }
  .plf-prop em { font-style: normal; font-family: var(--mono); font-size: 0.84rem; font-weight: 700; white-space: nowrap; }

  .plf-pi-verdict {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 14px;
    padding: 14px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .plf-pi-vcell span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 3px; }
  .plf-pi-vcell strong { font-family: var(--serif); font-size: 1.4rem; }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
</style>
