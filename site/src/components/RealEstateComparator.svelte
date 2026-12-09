<script lang="ts">
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { compareRealEstateRegimes, privateResaleTax } from '../lib/realEstateEngine';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let rentAnnual = $state<number>(14000);
  let chargesAnnual = $state<number>(5000);
  let amortAnnual = $state<number>(6500);
  let yearsHeld = $state<number>(12);
  let rawGainAtResale = $state<number>(60000);
  let tmiPct = $state<number>(30);

  let rows = $derived(
    compareRealEstateRegimes({
      rentAnnualEur: rentAnnual,
      chargesAnnualEur: chargesAnnual,
      amortAnnualEur: amortAnnual,
      yearsHeld,
      rawGainAtResaleEur: rawGainAtResale,
      tmiPct,
    }),
  );

  let winner = $derived(rows[0]);
  let lmnpReintegrationExtra = $derived(
    privateResaleTax(rawGainAtResale, amortAnnual * yearsHeld, yearsHeld) -
      privateResaleTax(rawGainAtResale, 0, yearsHeld),
  );
</script>

<div class="re-wrap">
  <section class="re-panel">
    <div class="re-head">
      <div>
        <span class="re-badge-green">Lean 4 ✓ · RealEstateRegimes.lean · 7 théorèmes · 0 sorry</span>
        <h2>
          {L(
            'Nu vs LMNP Réel (CGI 150 VB III) vs SCI à l’IS : quel régime gagne vraiment ?',
            'Unfurnished vs LMNP (CGI 150 VB III) vs SCI Corporate Tax: Full Lifecycle Winner',
            'Unmöbliert vs. LMNP vs. SCI-IS: Welches Regime gewinnt langfristig?',
            'Alquiler libre vs LMNP vs SCI IS: ¿qué régimen gana a largo plazo?',
          )}
        </h2>
      </div>
      <a
        href="https://github.com/benfavre/impots-lean/blob/main/lean/ImpotsLean/World/RealEstateRegimes.lean"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-ghost"
      >
        Lean 4 ↗
      </a>
    </div>

    <div class="re-grid">
      <label class="re-field">
        <span>{L('Loyers bruts annuels', 'Annual Gross Rent', 'Jahresbruttomiete', 'Alquiler bruto anual')}: <strong>{fmtEur(rentAnnual, lang, 0)}</strong></span>
        <input type="range" min="6000" max="60000" step="1000" bind:value={rentAnnual} />
      </label>
      <label class="re-field">
        <span>{L('Charges + intérêts / an', 'Charges + Interest / yr', 'Kosten + Zinsen / J.', 'Gastos + intereses / año')}: <strong>{fmtEur(chargesAnnual, lang, 0)}</strong></span>
        <input type="range" min="1000" max="30000" step="500" bind:value={chargesAnnual} />
      </label>
      <label class="re-field">
        <span>{L('Amortissement comptable / an', 'Annual Depreciation', 'Abschreibung / Jahr', 'Amortización anual')}: <strong>{fmtEur(amortAnnual, lang, 0)}</strong></span>
        <input type="range" min="2000" max="20000" step="500" bind:value={amortAnnual} />
      </label>
      <label class="re-field">
        <span>{L('Durée de détention', 'Holding Period', 'Haltedauer', 'Años de tenencia')}: <strong>{yearsHeld} {L('ans', 'yrs', 'Jahre', 'años')}</strong></span>
        <input type="range" min="3" max="30" step="1" bind:value={yearsHeld} />
      </label>
      <label class="re-field">
        <span>{L('Plus-value brute à la revente', 'Raw Resale Gain', 'Bruttogewinn Verkauf', 'Plusvalía bruta venta')}: <strong>{fmtEur(rawGainAtResale, lang, 0)}</strong></span>
        <input type="range" min="0" max="300000" step="10000" bind:value={rawGainAtResale} />
      </label>
      <label class="re-field">
        <span>{L('Votre TMI (IR)', 'Your Marginal IR Bracket', 'Ihr Grenzsteuersatz', 'Tu tramo marginal IR')}: <strong>{tmiPct}&#8239;%</strong></span>
        <div class="re-pills">
          {#each [11, 30, 41, 45] as t}
            <button type="button" class="pill {tmiPct === t ? 'active' : ''}" onclick={() => (tmiPct = t)}>{t}%</button>
          {/each}
        </div>
      </label>
    </div>

    <!-- Key Verdict Cards -->
    <div class="re-kpis">
      <div class="re-kpi is-green">
        <span>{L(`Régime gagnant sur ${yearsHeld} ans`, `Best Regime Over ${yearsHeld} Years`, `Bestes Regime (${yearsHeld} J.)`, `Mejor régimen (${yearsHeld} años)`)}</span>
        <strong class="is-good">{lang === 'en' ? winner.nameEn : winner.nameFr}</strong>
        <em>{L('Gain net total après tous impôts', 'Net profit after all taxes')}: {fmtEur(winner.netTotalProfitEur, lang, 0)}</em>
      </div>

      <div class="re-kpi">
        <span>{L('Surcoût réintégration LMNP (CGI 150 VB III)', 'LMNP Resale Recapture Cost (CGI 150 VB III)', 'LMNP-Wiederhinzurechnung (CGI 150 VB III)', 'Coste reintegración LMNP (CGI 150 VB III)')}</span>
        <strong class={lmnpReintegrationExtra > 0 ? 'is-alert' : 'is-good'}>
          +{fmtEur(lmnpReintegrationExtra, lang, 0)}
        </strong>
        <em>
          {yearsHeld >= 30
            ? L('0 € après 30 ans (exonération totale IR + PS !)', '€0 after 30 years (full IR + PS exemption!)', '0 € nach 30 Jahren!', '0 € tras 30 años')
            : L(`Sur ${fmtEur(amortAnnual * yearsHeld, lang, 0)} d’amortissements cumulés`, `On ${fmtEur(amortAnnual * yearsHeld, lang, 0)} cumulative depreciation`, `Auf ${fmtEur(amortAnnual * yearsHeld, lang, 0)} kum. Abschreibung`, `Sobre ${fmtEur(amortAnnual * yearsHeld, lang, 0)} acumulados`)}
        </em>
      </div>

      <div class="re-kpi">
        <span>{L('Écart PS LFSS 2026 (Nu vs LMNP)', 'LFSS 2026 Social Levy Gap', 'LFSS 2026 Sozialabgaben-Differenz', 'Brecha PS LFSS 2026')}</span>
        <strong>17,2&#8239;% vs 18,6&#8239;%</strong>
        <em>{L('La location nue conserve 17,2 % (+1,4 pt sur LMNP)', 'Unfurnished keeps 17.2% (+1.4 pts on LMNP)', 'Unmöbliert bleibt bei 17,2 %', 'Sin amueblar mantiene 17,2 %')}</em>
      </div>
    </div>
  </section>

  <!-- Full 5-Regime Comparison Table -->
  <section class="re-panel">
    <h3>{L(`Comparatif complet sur ${yearsHeld} ans (loyers + revente)`, `Full ${yearsHeld}-Year Lifecycle Comparison (Rental + Resale)`, `Gesamtvergleich über ${yearsHeld} Jahre`, `Comparativa completa a ${yearsHeld} años`)}</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{L('Régime fiscal 2026', '2026 Tax Regime', 'Steuerregime 2026', 'Régimen fiscal 2026')}</th>
            <th class="num">{L('Impôt / an', 'Tax / yr', 'Steuer / J.', 'Imp. / año')}</th>
            <th class="num">{L(`Impôts loyers (${yearsHeld} a.)`, `Rental Tax (${yearsHeld}y)`, `Mietsteuer (${yearsHeld} J.)`, `Imp. alquiler (${yearsHeld} a.)`)}</th>
            <th class="num">{L('Impôt revente (PV)', 'Resale PV Tax', 'Verkaufssteuer', 'Imp. venta (PV)')}</th>
            <th class="num">{L('Total impôts', 'Total Tax', 'Gesamtsteuer', 'Total impuestos')}</th>
            <th class="num">{L('Profit net total', 'Net Total Profit', 'Nettogewinn', 'Beneficio neto')}</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as r, idx}
            <tr class={idx === 0 ? 'is-winner' : ''}>
              <td>
                <strong>{lang === 'en' ? r.nameEn : r.nameFr}</strong>
                <span class="re-note">{lang === 'en' ? r.noteEn : r.noteFr}</span>
              </td>
              <td class="num">{fmtEur(r.annualTaxEur, lang, 0)}</td>
              <td class="num">{fmtEur(r.cumulativeRentalTaxEur, lang, 0)}</td>
              <td class="num">{fmtEur(r.resaleTaxEur, lang, 0)}</td>
              <td class="num is-alert"><strong>{fmtEur(r.totalTaxEur, lang, 0)}</strong></td>
              <td class="num is-good"><strong>{fmtEur(r.netTotalProfitEur, lang, 0)}</strong></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="re-foot">
      <a href={localePath(lang, '/simulateur/lmnp-foncier')} class="btn btn-primary">{L('Simulateur détaillé LMNP & Foncier →', 'Detailed LMNP Simulator →', 'LMNP Detailrechner →', 'Simulador LMNP →')}</a>
      <a href={localePath(lang, '/simulateur/plus-value-immobiliere')} class="btn btn-ghost">{L('Plus-value immobilière & surtaxe →', 'Real-Estate Capital Gains →', 'Immobilien-Kapitalgewinn →', 'Plusvalía inmobiliaria →')}</a>
      <a href={localePath(lang, '/parcours')} class="btn btn-ghost">{L('Acheter vs Louer sa RP →', 'Buy vs Rent Home →', 'Kaufen vs. Mieten →', 'Comprar vs Alquilar →')}</a>
    </div>
  </section>
</div>

<style>
  .re-wrap { display: flex; flex-direction: column; gap: 18px; }
  .re-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .re-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .re-badge-green {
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
  .re-head h2 { margin: 0; font-size: 1.22rem; }
  .re-panel h3 { margin: 0 0 12px; font-size: 1.08rem; }

  .re-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
    margin-bottom: 16px;
  }
  .re-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--text-soft); }
  .re-field strong { color: var(--blue); font-family: var(--mono); }
  .re-field input[type='range'] { accent-color: var(--blue); }
  .re-pills { display: flex; flex-wrap: wrap; gap: 6px; }

  .re-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 10px;
  }
  .re-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .re-kpi.is-green { border-color: rgba(15, 107, 75, 0.35); background: rgba(15, 107, 75, 0.04); }
  .re-kpi span { display: block; font-size: 0.73rem; color: var(--muted); margin-bottom: 4px; }
  .re-kpi strong { display: block; font-family: var(--serif); font-size: 1.32rem; color: var(--text); }
  .re-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  .re-note { display: block; font-size: 0.72rem; color: var(--muted); margin-top: 2px; max-width: 44ch; line-height: 1.35; }
  tr.is-winner { background: rgba(15, 107, 75, 0.06); }
  .re-foot { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
</style>
