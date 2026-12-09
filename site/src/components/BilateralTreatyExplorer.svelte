<script lang="ts">
  import treatiesData from '../data/bilateral_treaties.json';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { countryFlag } from '../lib/worldCompare';
  import { corridorPagePath } from '../lib/corridorSlugs';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  type Treaty = (typeof treatiesData.treaties)[number];

  function partnerName(t: Treaty): string {
    if (lang === 'en') return t.partnerNameEn;
    if (lang === 'de') return t.partnerNameDe;
    if (lang === 'es') return t.partnerNameEs;
    return t.partnerNameFr;
  }

  let filterMode = $state<'all' | 'eu' | 'telework' | 'zero'>('all');
  let search = $state('');
  let selectedIso3 = $state<string>('USA');
  let dividendEur = $state<number>(10000);
  let frenchPfuMode = $state<'pfu' | 'bareme30' | 'bareme41'>('pfu');

  let filteredTreaties = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return treatiesData.treaties.filter((t) => {
      if (filterMode === 'eu' && !t.euMember) return false;
      if (filterMode === 'telework' && t.teleworkCapDays <= 0) return false;
      if (filterMode === 'zero' && !(t.divPortfolioPct === 0 || t.interestPct === 0 && t.royaltyPct === 0)) return false;
      if (q) {
        const hay = `${t.partnerNameFr} ${t.partnerNameEn} ${t.partnerNameDe} ${t.partnerNameEs} ${t.partnerIso3} ${t.treatyYear}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  let activeTreaty = $derived(
    treatiesData.treaties.find((t) => t.partnerIso3 === selectedIso3) ?? treatiesData.treaties[0],
  );

  // OECD Art. 23B Exact Tax Credit calculation matching oecd_dividend_wht_credit_exact_neutrality
  let calc = $derived.by(() => {
    const gross = Math.max(0, Math.round(dividendEur));
    const whtPct = activeTreaty.divPortfolioPct;
    const foreignWht = Math.round((gross * whtPct) / 100);

    // French domestic IR portion + 18.6% LFSS 2026 PS
    const frPs = Math.round(gross * 0.186);
    const frIrBeforeCredit =
      frenchPfuMode === 'pfu'
        ? Math.round(gross * 0.128) // 12.8% IR PFU (31.4% total with 18.6% PS)
        : frenchPfuMode === 'bareme30'
          ? Math.round(gross * 0.532 * 0.30) // 40% abatement + 6.8% CSG deductible at 30% TMI
          : Math.round(gross * 0.532 * 0.41); // at 41% TMI

    // In France, treaty credit applies up to French IR (12.8% under PFU -> up to 15% capped at domestic IR if PFU, or full 15% when domestic IR >= foreign WHT)
    const maxCreditAllowed = Math.min(foreignWht, frIrBeforeCredit);
    const uncreditedLeakage = Math.max(0, foreignWht - maxCreditAllowed);
    const frIrNet = Math.max(0, frIrBeforeCredit - maxCreditAllowed);
    const totalTax = foreignWht + frIrNet + frPs;
    const netReceived = gross - totalTax;
    const effectiveRate = gross > 0 ? (totalTax / gross) * 100 : 0;

    return {
      gross,
      whtPct,
      foreignWht,
      frIrBeforeCredit,
      frPs,
      maxCreditAllowed,
      uncreditedLeakage,
      frIrNet,
      totalTax,
      netReceived,
      effectiveRate,
    };
  });
</script>

<div class="bt-wrap">
  <!-- Interactive OECD Art. 23B Dividend WHT Credit Calculator -->
  <section class="bt-calc-card" aria-labelledby="bt-calc-title">
    <div class="bt-calc-head">
      <div>
        <span class="bt-badge-green">Lean 4 ✓ · oecd_dividend_wht_credit_exact_neutrality</span>
        <h2 id="bt-calc-title">
          {L(
            'Calculateur de retenue à la source & crédit d’impôt (OCDE Art. 23B)',
            'Dividend Withholding & OECD Art. 23B Credit Calculator',
            'Quellensteuer- & Anrechnungsrechner (OECD Art. 23B)',
            'Calculadora de retención en origen y crédito fiscal (OCDE Art. 23B)',
          )}
        </h2>
        <p>
          {L(
            'Simulez un dividende étranger perçu par un résident fiscal français (PFU 31,4 % LFSS 2026 ou barème) : vérifiez la retenue conventionnelle et le crédit d’impôt imputable.',
            'Simulate a foreign dividend received by a French tax resident (2026 31.4% PFU or progressive scale): see treaty WHT, French tax credit, and any uncredited excess.',
            'Simulieren Sie eine ausländische Dividende für Steuerinländer in Frankreich (PFU 31,4 % oder Tarif) inkl. DBA-Anrechnung.',
            'Simula un dividendo extranjero percibido por un residente fiscal francés (PFU 31,4 % o escala) y comprueba la deducción por doble imposición.',
          )}
        </p>
      </div>
      <a
        href="https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean/World/BilateralTreaties.lean#L149"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-ghost"
      >
        Lean 4 ↗
      </a>
    </div>

    <div class="bt-controls">
      <label class="bt-field">
        <span>{L('Pays source du dividende', 'Dividend Source Country', 'Quellenstaat der Dividende', 'País de origen del dividendo')}</span>
        <select bind:value={selectedIso3}>
          {#each treatiesData.treaties as t}
            <option value={t.partnerIso3}>
              {countryFlag(t.partnerIso2)} {partnerName(t)} ({t.treatyYear}) — {L('RAS', 'WHT', 'QSt', 'Ret.')} {t.divPortfolioPct}%
            </option>
          {/each}
        </select>
      </label>

      <label class="bt-field">
        <span>
          {L('Dividende brut annuel', 'Annual Gross Dividend', 'Bruttodividende / Jahr', 'Dividendo bruto anual')}:
          <strong>{fmtEur(dividendEur, lang, 0)}</strong>
        </span>
        <div class="bt-range-row">
          <input type="range" min="1000" max="100000" step="1000" bind:value={dividendEur} />
          <input type="number" min="100" max="5000000" step="500" bind:value={dividendEur} aria-label="Gross dividend EUR" />
        </div>
      </label>

      <div class="bt-field">
        <span>{L('Option fiscale en France', 'French Tax Election', 'Französische Steueroption', 'Opción fiscal en Francia')}</span>
        <div class="bt-pills">
          <button type="button" class="pill {frenchPfuMode === 'pfu' ? 'active' : ''}" onclick={() => (frenchPfuMode = 'pfu')}>
            PFU 31,4&#8239;% (12,8&#8239;% IR)
          </button>
          <button type="button" class="pill {frenchPfuMode === 'bareme30' ? 'active' : ''}" onclick={() => (frenchPfuMode = 'bareme30')}>
            {L('Barème TMI 30 %', 'Scale 30% TMI', 'Tarif 30 %', 'Escala 30 %')}
          </button>
          <button type="button" class="pill {frenchPfuMode === 'bareme41' ? 'active' : ''}" onclick={() => (frenchPfuMode = 'bareme41')}>
            {L('Barème TMI 41 %', 'Scale 41% TMI', 'Tarif 41 %', 'Escala 41 %')}
          </button>
        </div>
      </div>
    </div>

    <div class="bt-flow-grid">
      <div class="bt-flow-box">
        <span>1. {L(`Retenue ${partnerName(activeTreaty)}`, `${partnerName(activeTreaty)} WHT`, `Quellensteuer ${partnerName(activeTreaty)}`, `Retención ${partnerName(activeTreaty)}`)} ({calc.whtPct}&#8239;%)</span>
        <strong>−{fmtEur(calc.foreignWht, lang, 0)}</strong>
        <em>{L(`Plafond convention ${activeTreaty.treatyYear}`, `${activeTreaty.treatyYear} treaty cap`, `DBA ${activeTreaty.treatyYear} Limit`, `Límite convenio ${activeTreaty.treatyYear}`)}</em>
      </div>

      <div class="bt-flow-box">
        <span>2. {L('Crédit d’impôt Art. 23B', 'Art. 23B Tax Credit', 'Steueranrechnung Art. 23B', 'Crédito fiscal Art. 23B')}</span>
        <strong class="is-good">+{fmtEur(calc.maxCreditAllowed, lang, 0)}</strong>
        <em>
          {#if calc.uncreditedLeakage > 0}
            <span class="is-alert">
              {L(
                `Frottement non imputable : ${fmtEur(calc.uncreditedLeakage, lang, 0)} (15 % > 12,8 % PFU)`,
                `Uncredited excess: ${fmtEur(calc.uncreditedLeakage, lang, 0)} (15% > 12.8% PFU)`,
                `Nicht anrechenbar: ${fmtEur(calc.uncreditedLeakage, lang, 0)} (15 % > 12,8 % PFU)`,
                `Exceso no acreditable: ${fmtEur(calc.uncreditedLeakage, lang, 0)} (15 % > 12,8 % PFU)`,
              )}
            </span>
          {:else}
            {L('0 € de double imposition (neutralité exacte)', '€0 double taxation (exact neutrality)', '0 € Doppelbesteuerung (volle Anrechnung)', '0 € de doble imposición (neutralidad exacta)')}
          {/if}
        </em>
      </div>

      <div class="bt-flow-box">
        <span>3. {L('Solde dû en France (IR + 18,6 % PS)', 'Net Due in France (IR + 18.6% PS)', 'Reststeuer Frankreich (ESt + 18,6 %)', 'Saldo en Francia (IR + 18,6 % PS)')}</span>
        <strong>−{fmtEur(calc.frIrNet + calc.frPs, lang, 0)}</strong>
        <em>IR : {fmtEur(calc.frIrNet, lang, 0)} · PS 18,6&#8239;% : {fmtEur(calc.frPs, lang, 0)}</em>
      </div>

      <div class="bt-flow-box is-highlight">
        <span>4. {L('Net final en poche', 'Final Net Take-Home', 'Endgültiges Netto', 'Neto final en mano')}</span>
        <strong>{fmtEur(calc.netReceived, lang, 0)}</strong>
        <em>
          {L('Taux effectif global', 'Combined effective rate', 'Effektive Gesamtsteuer', 'Tipo efectivo total')}:
          {calc.effectiveRate.toFixed(2)}&#8239;%
        </em>
      </div>
    </div>
  </section>

  <!-- Filter Bar & 15-Treaty Matrix -->
  <section class="bt-matrix-card">
    <div class="bt-toolbar">
      <div class="bt-pills">
        <button type="button" class="pill {filterMode === 'all' ? 'active' : ''}" onclick={() => (filterMode = 'all')}>
          {L('Toutes (15)', 'All (15)', 'Alle (15)', 'Todos (15)')}
        </button>
        <button type="button" class="pill {filterMode === 'eu' ? 'active' : ''}" onclick={() => (filterMode = 'eu')}>
          {L('UE Mère-Fille 0 % (7)', 'EU Parent-Sub 0% (7)', 'EU Mutter-Tochter 0 % (7)', 'UE Matriz-Filial 0 % (7)')}
        </button>
        <button type="button" class="pill {filterMode === 'telework' ? 'active' : ''}" onclick={() => (filterMode = 'telework')}>
          {L('Accords frontaliers / télétravail', 'Commuter / telework caps', 'Grenzgänger / Homeoffice', 'Acuerdos transfronterizos')}
        </button>
        <button type="button" class="pill {filterMode === 'zero' ? 'active' : ''}" onclick={() => (filterMode = 'zero')}>
          {L('0 % Intérêts & Redevances', '0% Interest & Royalties', '0 % Zinsen & Lizenzen', '0 % Intereses y Cánones')}
        </button>
      </div>
      <input
        type="search"
        class="bt-search"
        bind:value={search}
        placeholder={L('Filtrer un pays (Suisse, USA, Japon…)', 'Filter partner (Switzerland, US…)', 'Partner filtern (Schweiz, USA…)', 'Filtrar país (Suiza, EE. UU.…)')}
      />
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{L('Convention France ↔', 'Treaty France ↔', 'DBA Frankreich ↔', 'Convenio Francia ↔')}</th>
            <th class="num">{L('Année', 'Year', 'Jahr', 'Año')}</th>
            <th class="num">{L('Div. portefeuille', 'Portfolio Div.', 'Streubesitz-Div.', 'Div. cartera')}</th>
            <th class="num">{L('Div. mère-fille', 'Qualifying Div.', 'Schachtel-Div.', 'Div. matriz')}</th>
            <th class="num">{L('Intérêts', 'Interest', 'Zinsen', 'Intereses')}</th>
            <th class="num">{L('Redevances', 'Royalties', 'Lizenzen', 'Cánones')}</th>
            <th class="num">{L('Télétravail', 'Telework', 'Homeoffice', 'Teletrabajo')}</th>
            <th>{L('Preuves & Fiche', 'Proofs & Dossier', 'Beweise & Profil', 'Pruebas y Ficha')}</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredTreaties as t}
            {@const corr = corridorPagePath(t.partnerIso3, lang)}
            <tr class={selectedIso3 === t.partnerIso3 ? 'is-selected' : ''} onclick={() => (selectedIso3 = t.partnerIso3)}>
              <td>
                <div class="bt-country-cell">
                  <span class="bt-flag">{countryFlag(t.partnerIso2)}</span>
                  <div>
                    <strong>{partnerName(t)}</strong>
                    {#if t.euMember}
                      <span class="bt-mini-tag">UE</span>
                    {/if}
                  </div>
                </div>
              </td>
              <td class="num">{t.treatyYear}</td>
              <td class="num">
                <strong class={t.divPortfolioPct === 0 ? 'is-good' : ''}>{t.divPortfolioPct}&#8239;%</strong>
              </td>
              <td class="num">
                <strong class={t.divQualifyingPct === 0 ? 'is-good' : ''}>{t.divQualifyingPct}&#8239;%</strong>
              </td>
              <td class="num">{t.interestPct}&#8239;%</td>
              <td class="num">{t.royaltyPct}&#8239;%</td>
              <td class="num">
                {#if t.teleworkCapDays > 0}
                  <span class="bt-tele-pill">{t.teleworkCapDays}&#8239;{L('j/an', 'd/yr', 'T/J', 'd/año')}</span>
                {:else}
                  <span class="muted">183&#8239;j</span>
                {/if}
              </td>
              <td>
                <div class="bt-row-links">
                  <a href={t.leanUrl} target="_blank" rel="noopener noreferrer" onclick={(e) => e.stopPropagation()}>Lean 4 ↗</a>
                  <a href={t.officialUrl} target="_blank" rel="noopener noreferrer" onclick={(e) => e.stopPropagation()}>{L('Texte', 'Text', 'Text', 'Texto')} ↗</a>
                  {#if corr}
                    <a href={corr} onclick={(e) => e.stopPropagation()}>FR vs {t.partnerIso2} →</a>
                  {/if}
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- Detailed Rule Cards (Pensions + Telework + Expatriation CTA) -->
  <section class="bt-cards-section">
    <h2>
      {L(
        'Pensions de retraite, règles frontalières & clauses clés (15 conventions)',
        'Pensions, Cross-Border Commuter Rules & Key Treaty Clauses',
        'Renten, Grenzgängerregeln & zentrale DBA-Klauseln (15 Abkommen)',
        'Pensiones, reglas transfronterizas y cláusulas clave (15 convenios)',
      )}
    </h2>
    <div class="bt-cards-grid">
      {#each filteredTreaties as t}
        {@const corr = corridorPagePath(t.partnerIso3, lang)}
        <article class="bt-card {selectedIso3 === t.partnerIso3 ? 'is-active' : ''}">
          <div class="bt-card-head">
            <div class="bt-country-cell">
              <span class="bt-flag">{countryFlag(t.partnerIso2)}</span>
              <div>
                <h3>France ↔ {partnerName(t)}</h3>
                <span class="bt-sub">
                  {L(`Convention ${t.treatyYear}`, `${t.treatyYear} Treaty`, `DBA ${t.treatyYear}`, `Convenio ${t.treatyYear}`)}
                  · {t.euMember ? L('Directive UE Mère-Fille', 'EU Parent-Subsidiary', 'EU-Mutter-Tochter', 'Directiva UE Matriz-Filial') : L('Modèle OCDE', 'OECD Model', 'OECD-Muster', 'Modelo OCDE')}
                </span>
              </div>
            </div>
            <a href={t.leanUrl} target="_blank" rel="noopener noreferrer" class="bt-lean-pill">
              {t.leanDef} ↗
            </a>
          </div>

          <div class="bt-rates-strip">
            <span>{L('Div.', 'Div.')} <strong>{t.divPortfolioPct}%</strong> / <strong>{t.divQualifyingPct}%</strong></span>
            <span>{L('Int.', 'Int.')} <strong>{t.interestPct}%</strong></span>
            <span>{L('Red.', 'Roy.')} <strong>{t.royaltyPct}%</strong></span>
          </div>

          <p class="bt-rule">
            <strong>{L('Pensions :', 'Pensions:', 'Renten:', 'Pensiones:')}</strong>
            {lang === 'en' ? t.pensionEn : t.pensionFr}
          </p>
          <p class="bt-rule">
            <strong>{L('Télétravail / Frontaliers :', 'Telework / Commuters:', 'Homeoffice / Grenzgänger:', 'Teletrabajo / Fronterizos:')}</strong>
            {lang === 'en' ? t.teleworkEn : t.teleworkFr}
          </p>

          <div class="bt-card-foot">
            {#if corr}
              <a href={corr} class="bt-link-primary">
                {L(`Comparer France vs ${partnerName(t)} →`, `Compare France vs ${partnerName(t)} →`, `Frankreich vs. ${partnerName(t)} →`, `Comparar Francia vs ${partnerName(t)} →`)}
              </a>
            {/if}
            <a href={`${localePath(lang, '/expatriation')}?to=${t.partnerIso3}`}>
              {L('Simuler expatriation →', 'Simulate expatriation →', 'Auswanderung simulieren →', 'Simular expatriación →')}
            </a>
          </div>
        </article>
      {/each}
    </div>
  </section>
</div>

<style>
  .bt-wrap { display: flex; flex-direction: column; gap: 22px; }

  .bt-calc-card,
  .bt-matrix-card {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .bt-calc-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 16px;
  }
  .bt-badge-green {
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
  .bt-calc-head h2 { margin: 0 0 6px; font-size: 1.25rem; }
  .bt-calc-head p { margin: 0; color: var(--text-soft); font-size: 0.86rem; max-width: 68ch; line-height: 1.5; }

  .bt-controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 14px;
    margin-bottom: 16px;
  }
  .bt-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--text-soft); }
  .bt-field strong { color: var(--blue); font-family: var(--mono); }
  .bt-field select,
  .bt-search {
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.86rem;
  }
  .bt-range-row { display: flex; align-items: center; gap: 8px; }
  .bt-range-row input[type='range'] { flex: 1; accent-color: var(--blue); }
  .bt-range-row input[type='number'] {
    width: 100px;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.84rem;
    font-weight: 600;
  }
  .bt-pills { display: flex; flex-wrap: wrap; gap: 6px; }

  .bt-flow-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .bt-flow-box {
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .bt-flow-box.is-highlight {
    border-color: rgba(0, 0, 145, 0.35);
    background: rgba(0, 0, 145, 0.04);
  }
  .bt-flow-box span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .bt-flow-box strong { display: block; font-family: var(--serif); font-size: 1.42rem; color: var(--text); }
  .bt-flow-box em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; line-height: 1.35; }

  .bt-toolbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
  }
  .bt-search { min-width: 240px; }

  .bt-country-cell { display: flex; align-items: center; gap: 9px; }
  .bt-flag { font-size: 1.35rem; line-height: 1; }
  .bt-mini-tag {
    display: inline-block;
    margin-left: 5px;
    padding: 1px 5px;
    font-family: var(--mono);
    font-size: 0.65rem;
    font-weight: 700;
    border-radius: 3px;
    background: rgba(0, 0, 145, 0.09);
    color: var(--blue);
  }
  .bt-tele-pill {
    font-family: var(--mono);
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--blue);
    background: rgba(0, 0, 145, 0.08);
    padding: 2px 6px;
    border-radius: 4px;
  }
  .bt-row-links { display: flex; flex-wrap: wrap; gap: 8px; font-size: 0.76rem; font-family: var(--mono); }
  .bt-row-links a { color: var(--blue); text-decoration: none; font-weight: 600; }
  .bt-row-links a:hover { text-decoration: underline; }
  tr.is-selected { background: rgba(0, 0, 145, 0.05); }
  tbody tr { cursor: pointer; }

  .bt-cards-section h2 { margin: 0 0 12px; font-size: 1.25rem; }
  .bt-cards-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
    gap: 12px;
  }
  .bt-card {
    padding: 15px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .bt-card.is-active { border-color: var(--blue); }
  .bt-card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .bt-card-head h3 { margin: 0; font-size: 0.98rem; }
  .bt-sub { font-size: 0.72rem; color: var(--muted); }
  .bt-lean-pill {
    font-family: var(--mono);
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 2px 7px;
    border-radius: 4px;
    text-decoration: none;
    white-space: nowrap;
  }
  .bt-rates-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 6px;
    background: var(--bg);
    font-size: 0.76rem;
    font-family: var(--mono);
    color: var(--text-soft);
  }
  .bt-rates-strip strong { color: var(--text); }
  .bt-rule { margin: 0; font-size: 0.8rem; color: var(--text-soft); line-height: 1.45; }
  .bt-rule strong { color: var(--text); }
  .bt-card-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    margin-top: auto;
    padding-top: 8px;
    border-top: 1px solid var(--border);
    font-size: 0.78rem;
  }
  .bt-card-foot a { color: var(--blue); text-decoration: none; font-weight: 600; }
  .bt-card-foot a:hover { text-decoration: underline; }

  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; font-weight: 600; }
  .muted { color: var(--muted); font-family: var(--mono); font-size: 0.74rem; }
</style>
