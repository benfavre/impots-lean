<script lang="ts">
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { countryFlag } from '../lib/worldCompare';
  import {
    CORPORATE_HUBS,
    calcCorporateExtraction,
    calcFranceHoldingReinvestment,
    type CorporateHub,
  } from '../lib/founderEngine';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  function hubName(h: CorporateHub): string {
    if (lang === 'en') return h.nameEn;
    if (lang === 'de') return h.nameDe;
    if (lang === 'es') return h.nameEs;
    return h.nameFr;
  }

  let profitEur = $state<number>(200000);
  let goalMode = $state<'distribute' | 'reinvest'>('distribute');

  let rows = $derived.by(() => {
    const all = CORPORATE_HUBS.map((h) => calcCorporateExtraction(h, profitEur));
    return all.sort((a, b) =>
      goalMode === 'distribute'
        ? b.founderNetEur - a.founderNetEur
        : b.retainedCapitalEur - a.retainedCapitalEur,
    );
  });

  let franceSasu = $derived(calcCorporateExtraction(CORPORATE_HUBS[0], profitEur));
  let franceHolding = $derived(calcFranceHoldingReinvestment(profitEur));
  let estoniaRes = $derived(calcCorporateExtraction(CORPORATE_HUBS[1], profitEur));
  let singaporeRes = $derived(calcCorporateExtraction(CORPORATE_HUBS[3], profitEur));

  const LEAN_BASE =
    'https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean/World/CorporateExtraction.lean';
</script>

<div class="fe-wrap">
  <!-- Controls & Strategy Mode -->
  <section class="fe-panel">
    <div class="fe-head">
      <div>
        <span class="fe-badge-green">Lean 4 ✓ · CorporateExtraction.lean · 8 théorèmes · 0 sorry</span>
        <h2>
          {L(
            'Combien reste-t-il en poche ou à réinvestir sur votre bénéfice société ?',
            'How Much Company Profit Reaches Your Pocket or Reinvestment Treasury?',
            'Wie viel Unternehmensgewinn bleibt netto oder im Unternehmen?',
            '¿Cuánto beneficio societario queda neto o disponible para reinvertir?',
          )}
        </h2>
      </div>
      <div class="fe-mode-tabs">
        <button
          type="button"
          class="pill {goalMode === 'distribute' ? 'active' : ''}"
          onclick={() => (goalMode = 'distribute')}
        >
          {L('100 % distribué (dividendes personnels)', '100% Distributed (Personal Dividends)', '100 % Ausschüttung', '100 % distribuido (dividendos)')}
        </button>
        <button
          type="button"
          class="pill {goalMode === 'reinvest' ? 'active' : ''}"
          onclick={() => (goalMode = 'reinvest')}
        >
          {L('100 % réinvesti (trésorerie / holding)', '100% Reinvested (Retained / Holding)', '100 % Thesaurierung / Holding', '100 % reinvertido (holding)')}
        </button>
      </div>
    </div>

    <div class="fe-slider-row">
      <label for="fe-profit">
        <span>{L('Bénéfice avant IS (résultat brut société)', 'Pre-Tax Corporate Profit', 'Gewinn vor Steuern', 'Beneficio antes de IS')}:</span>
        <strong>{fmtEur(profitEur, lang, 0)}</strong>
      </label>
      <div class="fe-input-pair">
        <input id="fe-profit" type="range" min="50000" max="1500000" step="10000" bind:value={profitEur} />
        <input type="number" min="10000" max="10000000" step="10000" bind:value={profitEur} aria-label="Pre-tax profit EUR" />
      </div>
      <div class="fe-presets">
        {#each [100000, 200000, 500000, 1000000] as amt}
          <button type="button" class="pill {profitEur === amt ? 'active' : ''}" onclick={() => (profitEur = amt)}>
            {amt >= 1000000 ? `${amt / 1000000} M€` : `${amt / 1000}k €`}
          </button>
        {/each}
      </div>
    </div>

    <!-- 4 Key Strategic Callout Cards -->
    <div class="fe-kpis">
      <div class="fe-kpi">
        <span>🇫🇷 {L('France SASU (direct PFU 31,4 %)', 'France SASU (Direct 31.4% PFU)', 'Frankreich SASU (PFU 31,4 %)', 'Francia SASU (PFU 31,4 %)')}</span>
        <strong>{fmtEur(franceSasu.founderNetEur, lang, 0)}</strong>
        <em>{L('Pression globale', 'Combined tax', 'Gesamtsteuer', 'Presión total')}: {franceSasu.combinedTaxPct.toFixed(1)}&#8239;% (IS {fmtEur(franceSasu.citEur, lang, 0)})</em>
      </div>

      <div class="fe-kpi is-highlight">
        <span>🇫🇷 {L('Holding France Mère-Fille (CGI 145)', 'France Holding Parent-Sub (CGI 145)', 'Frankreich Holding (1,25 % Upstream)', 'Holding Francia Matriz-Filial (CGI 145)')}</span>
        <strong class="is-good">{fmtEur(franceHolding.holdingCashEur, lang, 0)}</strong>
        <em>
          +{fmtEur(franceHolding.savedVsDirectPfuEur, lang, 0)} {L('préservés vs PFU direct (quote-part 1,25 %)', 'preserved vs direct PFU (1.25% tax)', 'gespart ggü. PFU (1,25 %)', 'ahorrados vs PFU (1,25 %)')}
        </em>
      </div>

      <div class="fe-kpi">
        <span>🇪🇪 {L('Estonie OÜ (réinvesti)', 'Estonia OÜ (Retained)', 'Estland OÜ (thesauriert)', 'Estonia OÜ (reinvertido)')}</span>
        <strong class="is-good">{fmtEur(estoniaRes.retainedCapitalEur, lang, 0)}</strong>
        <em>{L('0 % IS tant que réinvesti · 22 % si distribué', '0% CIT while retained · 22% when distributed', '0 % KSt thesauriert · 22 % ausgeschüttet', '0 % IS reinvertido · 22 % al distribuir')}</em>
      </div>

      <div class="fe-kpi">
        <span>🇸🇬 {L('Singapour Pte Ltd (One-Tier)', 'Singapore Pte Ltd (One-Tier)', 'Singapur Pte Ltd (One-Tier)', 'Singapur Pte Ltd (One-Tier)')}</span>
        <strong>{fmtEur(singaporeRes.founderNetEur, lang, 0)}</strong>
        <em>
          +{fmtEur(singaporeRes.founderNetEur - franceSasu.founderNetEur, lang, 0)} vs France SASU (0&#8239;% {L('dividende pers.', 'personal div.', 'pers. Div.', 'div. pers.')})
        </em>
      </div>
    </div>
  </section>

  <!-- Full 12-Hub Comparison Table -->
  <section class="fe-panel">
    <div class="fe-table-head">
      <h3>
        {goalMode === 'distribute'
          ? L('Classement des 12 hubs fondateurs : 100 % distribué en dividendes', '12 Global Founder Hubs Ranked: 100% Personal Dividend Distribution', '12 Gründer-Hubs: 100 % persönliche Ausschüttung', '12 Hubs Globales: 100 % distribución en dividendos')
          : L('Classement des 12 hubs fondateurs : 100 % réinvesti en société', '12 Global Founder Hubs Ranked: 100% Retained Earnings', '12 Gründer-Hubs: 100 % Thesaurierung', '12 Hubs Globales: 100 % reinversión societaria')}
      </h3>
      <a href={`${LEAN_BASE}#L115`} target="_blank" rel="noopener noreferrer" class="fe-lean-link">
        {L('Inspecter les 8 preuves Lean 4 ↗', 'Inspect all 8 Lean 4 proofs ↗', 'Alle 8 Lean-4-Beweise prüfen ↗', 'Inspeccionar 8 pruebas Lean 4 ↗')}
      </a>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{L('Hub & Structure', 'Hub & Entity', 'Standort & Rechtsform', 'Hub y Sociedad')}</th>
            <th class="num">{L('IS société', 'Corporate Tax', 'Körperschaftst.', 'Impuesto Soc.')}</th>
            <th class="num">{L('Impôt dividendes', 'Personal Div. Tax', 'Dividendenst.', 'Imp. dividendos')}</th>
            <th class="num">
              {goalMode === 'distribute'
                ? L('Net dirigeant', 'Founder Net', 'Gründer-Netto', 'Neto fundador')
                : L('Cash réinvesti', 'Retained Cash', 'Thesauriert', 'Caja reinvertida')}
            </th>
            <th class="num">{L('Taux combiné', 'Combined Rate', 'Gesamtsatz', 'Tipo combinado')}</th>
            <th class="num">{L('Écart vs FR SASU', 'Delta vs FR SASU', 'Delta vs. FR SASU', 'Dif. vs FR SASU')}</th>
            <th>{L('Pilier 2 OCDE (>750 M€)', 'OECD Pillar Two', 'OECD Pillar 2', 'Pilar 2 OCDE')}</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r}
            {@const metric = goalMode === 'distribute' ? r.founderNetEur : r.retainedCapitalEur}
            {@const frMetric = goalMode === 'distribute' ? franceSasu.founderNetEur : franceSasu.retainedCapitalEur}
            {@const delta = metric - frMetric}
            {@const effPct = profitEur > 0 ? ((profitEur - metric) / profitEur) * 100 : 0}
            <tr class={r.hub.id === 'fr-sasu' ? 'is-fr' : ''}>
              <td>
                <div class="fe-hub-cell">
                  <span class="fe-flag">{countryFlag(r.hub.iso2)}</span>
                  <div>
                    <strong>{hubName(r.hub)}</strong>
                    <span class="fe-struct">{r.hub.structureName}</span>
                  </div>
                </div>
              </td>
              <td class="num">{fmtEur(goalMode === 'distribute' ? r.citEur : r.retainedCitEur, lang, 0)}</td>
              <td class="num">{goalMode === 'distribute' ? fmtEur(r.personalDivTaxEur, lang, 0) : '0 €'}</td>
              <td class="num"><strong>{fmtEur(metric, lang, 0)}</strong></td>
              <td class="num">{effPct.toFixed(1)}&#8239;%</td>
              <td class="num {delta > 0 ? 'is-good' : delta < 0 ? 'is-alert' : ''}">
                {#if r.hub.id === 'fr-sasu'}
                  <span class="muted">{L('Référence', 'Baseline', 'Basis', 'Referencia')}</span>
                {:else}
                  <strong>{delta >= 0 ? '+' : '−'}{fmtEur(Math.abs(delta), lang, 0)}</strong>
                {/if}
              </td>
              <td>
                {#if r.pillarTwoTopUpBps > 0}
                  <span class="fe-p2-warn">+{(r.pillarTwoTopUpBps / 100).toFixed(1)}% QDMTT</span>
                {:else}
                  <span class="fe-p2-ok">≥ 15 % ✓</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <p class="fe-caveat">
      {L(
        'Avertissement substance fiscale (CGI Art. 209 B & résidence effective) : créer une société à l’étranger tout en dirigeant l’activité depuis la France déclenche la requalification en établissement stable français et l’imposition en France. Utilisez le simulateur d’expatriation pour modéliser un transfert réel de résidence.',
        'Substance warning (CFC / effective management rules): incorporating abroad while managing the business from France triggers permanent establishment recharacterization and full French taxation. Use the Expatriation Simulator for genuine residency relocation.',
        'Hinweis zur Substanz (Hinzurechnungsbesteuerung / Ort der Geschäftsleitung): Eine Auslandsgesellschaft mit Geschäftsleitung in Frankreich wird in Frankreich voll besteuert.',
        'Aviso de sustancia fiscal (dirección efectiva): constituir una sociedad en el extranjero dirigiéndola desde Francia conlleva tributación íntegra en Francia.',
      )}
    </p>

    <div class="fe-foot-actions">
      <a href={localePath(lang, '/simulateur/dirigeant-sasu-eurl')} class="btn btn-primary">
        {L('Simulateur détaillé Dirigeant SASU vs EURL (France) →', 'Detailed France SASU vs EURL Simulator →', 'Detailrechner SASU vs. EURL →', 'Simulador SASU vs EURL Francia →')}
      </a>
      <a href={localePath(lang, '/traites')} class="btn btn-ghost">
        {L('15 Conventions bilatérales (Mère-Fille 0 % UE) →', '15 Bilateral Treaties (0% EU Parent-Sub) →', '15 DBA-Abkommen →', '15 Convenios Bilaterales →')}
      </a>
    </div>
  </section>
</div>

<style>
  .fe-wrap { display: flex; flex-direction: column; gap: 18px; }
  .fe-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .fe-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .fe-badge-green {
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
  .fe-head h2 { margin: 0; font-size: 1.24rem; }
  .fe-mode-tabs { display: flex; flex-wrap: wrap; gap: 6px; }

  .fe-slider-row { margin-bottom: 16px; }
  .fe-slider-row label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 0.84rem;
    color: var(--text-soft);
    margin-bottom: 6px;
  }
  .fe-slider-row label strong { font-family: var(--mono); color: var(--blue); font-size: 1rem; }
  .fe-input-pair { display: flex; align-items: center; gap: 10px; }
  .fe-input-pair input[type='range'] { flex: 1; accent-color: var(--blue); }
  .fe-input-pair input[type='number'] {
    width: 118px;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-weight: 600;
  }
  .fe-presets { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }

  .fe-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 10px;
  }
  .fe-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .fe-kpi.is-highlight {
    border-color: rgba(15, 107, 75, 0.35);
    background: rgba(15, 107, 75, 0.04);
  }
  .fe-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .fe-kpi strong { display: block; font-family: var(--serif); font-size: 1.4rem; color: var(--text); }
  .fe-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  .fe-table-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }
  .fe-table-head h3 { margin: 0; font-size: 1.06rem; }
  .fe-lean-link { font-family: var(--mono); font-size: 0.76rem; color: var(--blue); text-decoration: none; font-weight: 600; }
  .fe-lean-link:hover { text-decoration: underline; }

  .fe-hub-cell { display: flex; align-items: center; gap: 9px; }
  .fe-flag { font-size: 1.35rem; line-height: 1; }
  .fe-struct { display: block; font-size: 0.72rem; color: var(--muted); }
  tr.is-fr { background: rgba(0, 0, 145, 0.04); }
  .fe-p2-ok { font-family: var(--mono); font-size: 0.72rem; color: var(--green); font-weight: 700; }
  .fe-p2-warn { font-family: var(--mono); font-size: 0.72rem; color: var(--blue); background: rgba(0, 0, 145, 0.08); padding: 2px 6px; border-radius: 4px; font-weight: 700; }

  .fe-caveat {
    margin: 14px 0 0;
    padding: 11px 13px;
    border-left: 3px solid var(--blue);
    background: var(--bg);
    font-size: 0.78rem;
    color: var(--text-soft);
    line-height: 1.5;
  }
  .fe-foot-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
  .muted { color: var(--muted); font-size: 0.76rem; }
</style>
