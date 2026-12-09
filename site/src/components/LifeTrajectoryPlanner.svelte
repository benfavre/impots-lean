<script lang="ts">
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { COUNTRY_BY_ISO3, countryFlag, getCountryName, simulateCountrySalary } from '../lib/worldCompare';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let activeTab = $state<'wrappers' | 'buyrent' | 'expat'>('wrappers');

  // --- TAB 1: PEA vs CTO vs AV vs PER (5–25 yrs) ---
  let initialCapital = $state<number>(25000);
  let monthlyDeposit = $state<number>(600);
  let horizonYears = $state<number>(15);
  let annualReturnPct = $state<number>(7.0);
  let entryTmiPct = $state<number>(41);
  let exitTmiPct = $state<number>(30);

  let wrapperResults = $derived.by(() => {
    const r = annualReturnPct / 100;
    const months = horizonYears * 12;
    const rm = Math.pow(1 + r, 1 / 12) - 1;
    const totalInvested = initialCapital + monthlyDeposit * months;

    const fv = (init: number, mo: number, yrs: number) => {
      const m = yrs * 12;
      let bal = init;
      for (let i = 0; i < m; i++) {
        bal = bal * (1 + rm) + mo;
      }
      return bal;
    };

    const grossFv = fv(initialCapital, monthlyDeposit, horizonYears);
    const grossGain = Math.max(0, grossFv - totalInvested);

    // 1. PEA (> 5 yrs: 18.6% LFSS 2026 PS only on gains; < 5 yrs: 31.4% PFU)
    const peaRate = horizonYears >= 5 ? 0.186 : 0.314;
    const peaTax = Math.round(grossGain * peaRate);
    const peaNet = Math.round(grossFv - peaTax);

    // 2. CTO (31.4% LFSS 2026 PFU on gains)
    const ctoTax = Math.round(grossGain * 0.314);
    const ctoNet = Math.round(grossFv - ctoTax);

    // 3. Assurance-Vie (0.6% annual management fee drag; > 8 yrs: €4,600 allowance + 7.5% IR + 18.6% PS = 26.1%)
    const avNetReturn = Math.max(0.005, r - 0.006);
    const rmAv = Math.pow(1 + avNetReturn, 1 / 12) - 1;
    let avBal = initialCapital;
    for (let i = 0; i < months; i++) avBal = avBal * (1 + rmAv) + monthlyDeposit;
    const avGain = Math.max(0, avBal - totalInvested);
    const avIrBase = horizonYears >= 8 ? Math.max(0, avGain - 4600) : avGain;
    const avIrRate = horizonYears >= 8 ? 0.075 : 0.128;
    const avTax = Math.round(avIrBase * avIrRate + avGain * 0.186);
    const avNet = Math.round(avBal - avTax);

    // 4. PER (same out-of-pocket effort: upfront TMI deduction re-invested so gross invested = totalInvested / (1 - entryTmi))
    const perMultiplier = 1 / (1 - entryTmiPct / 100);
    const perGrossPrincipal = totalInvested * perMultiplier;
    const perGrossFv = fv(initialCapital * perMultiplier, monthlyDeposit * perMultiplier, horizonYears);
    const perGrossGain = Math.max(0, perGrossFv - perGrossPrincipal);
    // Exit: principal taxed at exitTmiPct, gains taxed at 31.4% PFU
    const perTax = Math.round(perGrossPrincipal * (exitTmiPct / 100) + perGrossGain * 0.314);
    const perNet = Math.round(perGrossFv - perTax);

    const list = [
      {
        id: 'pea',
        name: 'PEA (LFSS 2026)',
        rateLabel: horizonYears >= 5 ? '18,6 % PS (0 % IR)' : '31,4 % PFU (< 5 ans)',
        gross: Math.round(grossFv),
        tax: peaTax,
        net: peaNet,
        color: '#0f6b4b',
      },
      {
        id: 'per',
        name: `PER (${entryTmiPct}% → ${exitTmiPct}%)`,
        rateLabel: L(`Déduction ${entryTmiPct}% · Sortie ${exitTmiPct}%`, `${entryTmiPct}% deduct · ${exitTmiPct}% exit`, `${entryTmiPct}% Abzug · ${exitTmiPct}% Ausz.`, `Deducción ${entryTmiPct}% · Salida ${exitTmiPct}%`),
        gross: Math.round(perGrossFv),
        tax: perTax,
        net: perNet,
        color: '#000091',
      },
      {
        id: 'av',
        name: L('Assurance-Vie (> 8 ans)', 'Assurance-Vie (> 8 yrs)', 'Assurance-Vie (> 8 J.)', 'Assurance-Vie (> 8 años)'),
        rateLabel: horizonYears >= 8 ? '26,1 % (−4 600 € abatt., −0,6%/an frais)' : '31,4 % (−0,6%/an frais)',
        gross: Math.round(avBal),
        tax: avTax,
        net: avNet,
        color: '#4c46b6',
      },
      {
        id: 'cto',
        name: 'Compte-Titres (CTO)',
        rateLabel: '31,4 % PFU (LFSS 2026)',
        gross: Math.round(grossFv),
        tax: ctoTax,
        net: ctoNet,
        color: '#c9191e',
      },
    ].sort((a, b) => b.net - a.net);

    const maxNet = Math.max(...list.map((x) => x.net), 1);
    return {
      totalInvested: Math.round(totalInvested),
      list,
      maxNet,
      peaVsCtoSaving: peaNet - ctoNet,
    };
  });

  // --- TAB 2: BUY vs RENT (with 2026 DMTO & Opportunity Cost) ---
  let propertyPrice = $state<number>(380000);
  let monthlyRent = $state<number>(1350);
  let downPayment = $state<number>(75000);
  let mortgageRatePct = $state<number>(3.4);
  let stayYears = $state<number>(10);
  let propertyGrowthPct = $state<number>(2.0);
  let marketReturnPct = $state<number>(6.0);

  let buyRent = $derived.by(() => {
    const dmtoNotary = Math.round(propertyPrice * 0.08); // 2026 DMTO 5.0% + emoluments ~8%
    const loan = Math.max(0, propertyPrice + dmtoNotary - downPayment);
    const rMo = mortgageRatePct / 100 / 12;
    const nLoan = 20 * 12;
    const monthlyMortgage =
      loan > 0 && rMo > 0
        ? (loan * (rMo * Math.pow(1 + rMo, nLoan))) / (Math.pow(1 + rMo, nLoan) - 1)
        : loan / nLoan;

    const annualOwnerFixed = propertyPrice * 0.012; // taxe foncière + travaux ~1.2%/yr
    const rmInv = Math.pow(1 + marketReturnPct / 100, 1 / 12) - 1;

    let breakEvenYear: number | null = null;
    const curve: { year: number; buyNet: number; rentNet: number }[] = [];

    let remLoan = loan;
    let rentPortfolio = downPayment;
    let currentRent = monthlyRent;

    for (let y = 1; y <= 20; y++) {
      for (let m = 0; m < 12; m++) {
        const interest = remLoan * rMo;
        const principal = Math.min(remLoan, monthlyMortgage - interest);
        remLoan = Math.max(0, remLoan - principal);

        const ownerMonthlyOutflow = monthlyMortgage + annualOwnerFixed / 12;
        const monthlyDiff = ownerMonthlyOutflow - currentRent;
        rentPortfolio = rentPortfolio * (1 + rmInv) + monthlyDiff;
      }
      currentRent *= 1.02; // 2% IRL rent indexing
      const propVal = propertyPrice * Math.pow(1 + propertyGrowthPct / 100, y);
      const buyNet = Math.round(propVal - remLoan); // RP exempt from capital gains tax (CGI 150 U II-1°)
      const rentGain = Math.max(0, rentPortfolio - downPayment);
      const rentNet = Math.round(rentPortfolio - rentGain * 0.186); // invested in PEA

      curve.push({ year: y, buyNet, rentNet });
      if (breakEvenYear === null && buyNet >= rentNet) breakEvenYear = y;
    }

    const atHorizon = curve[Math.min(19, Math.max(0, stayYears - 1))];
    return {
      dmtoNotary,
      monthlyMortgage: Math.round(monthlyMortgage),
      breakEvenYear,
      buyNetAtHorizon: atHorizon.buyNet,
      rentNetAtHorizon: atHorizon.rentNet,
      delta: atHorizon.buyNet - atHorizon.rentNet,
      milestones: [3, 5, 10, 15, 20].map((yr) => curve[yr - 1]),
    };
  });

  // --- TAB 3: 5-YEAR ABROAD STINT vs STAYING IN FRANCE ---
  let expatIso3 = $state<string>('CHE');
  let expatGross = $state<number>(85000);
  let expatYears = $state<number>(5);
  let livingExpenseFrMo = $state<number>(2200);

  const EXPAT_HUBS = ['CHE', 'ARE', 'SGP', 'LUX', 'GBR', 'USA', 'DEU', 'ESP'];

  let expatPlan = $derived.by(() => {
    const fra = COUNTRY_BY_ISO3.FRA;
    const dest = COUNTRY_BY_ISO3[expatIso3] ?? COUNTRY_BY_ISO3.CHE;
    const frSim = simulateCountrySalary(fra, expatGross);
    const destSim = simulateCountrySalary(dest, expatGross);

    const destLivingMo = Math.round(livingExpenseFrMo * (1 + destSim.costOfLivingVsFrPct / 100));
    const frSaveMo = Math.max(0, frSim.netMonthlyEur - livingExpenseFrMo);
    const destSaveMo = Math.max(0, destSim.netMonthlyEur - destLivingMo);

    const rm = Math.pow(1.06, 1 / 12) - 1;
    let frWealth = 0;
    let destWealth = 0;
    for (let i = 0; i < expatYears * 12; i++) {
      frWealth = frWealth * (1 + rm) + frSaveMo;
      destWealth = destWealth * (1 + rm) + destSaveMo;
    }
    return {
      dest,
      frSim,
      destSim,
      destLivingMo,
      frSaveMo,
      destSaveMo,
      frWealth: Math.round(frWealth),
      destWealth: Math.round(destWealth),
      deltaWealth: Math.round(destWealth - frWealth),
    };
  });
</script>

<div class="lt-wrap">
  <div class="lt-tabs" role="tablist">
    <button type="button" role="tab" aria-selected={activeTab === 'wrappers'} class="lt-tab {activeTab === 'wrappers' ? 'is-active' : ''}" onclick={() => (activeTab = 'wrappers')}>
      1. {L('PEA vs CTO vs PER vs Assurance-Vie', 'PEA vs CTO vs PER vs Assurance-Vie', 'PEA vs. CTO vs. PER vs. AV', 'PEA vs CTO vs PER vs Seguro Vida')}
    </button>
    <button type="button" role="tab" aria-selected={activeTab === 'buyrent'} class="lt-tab {activeTab === 'buyrent' ? 'is-active' : ''}" onclick={() => (activeTab = 'buyrent')}>
      2. {L('Acheter vs Louer (DMTO 2026)', 'Buy vs Rent (2026 Notary Fees)', 'Kaufen vs. Mieten (DMTO 2026)', 'Comprar vs Alquilar (DMTO 2026)')}
    </button>
    <button type="button" role="tab" aria-selected={activeTab === 'expat'} class="lt-tab {activeTab === 'expat' ? 'is-active' : ''}" onclick={() => (activeTab = 'expat')}>
      3. {L('5 ans à l’étranger vs France', '5 Years Abroad vs Staying in France', '5 Jahre Ausland vs. Frankreich', '5 años en el extranjero vs Francia')}
    </button>
  </div>

  {#if activeTab === 'wrappers'}
    <section class="lt-panel">
      <div class="lt-head">
        <div>
          <span class="lt-badge-green">Lean 4 ✓ · pea_le_cto_universal & per_arbitrage_41_to_30_exact</span>
          <h2>{L('Comparateur d’enveloppes fiscales sur 5 à 25 ans (LFSS 2026)', 'Multi-Year French Tax-Wrapper Compounding (LFSS 2026)', 'Mehrjähriger Steuerhüllen-Vergleich (LFSS 2026)', 'Comparativa de vehículos de inversión (5–25 años)')}</h2>
        </div>
      </div>

      <div class="lt-grid">
        <label class="lt-field">
          <span>{L('Capital initial', 'Initial Capital', 'Startkapital', 'Capital inicial')}: <strong>{fmtEur(initialCapital, lang, 0)}</strong></span>
          <input type="range" min="0" max="150000" step="5000" bind:value={initialCapital} />
        </label>
        <label class="lt-field">
          <span>{L('Épargne mensuelle', 'Monthly Deposit', 'Monatliche Sparrate', 'Aporte mensual')}: <strong>{fmtEur(monthlyDeposit, lang, 0)}/m</strong></span>
          <input type="range" min="100" max="4000" step="100" bind:value={monthlyDeposit} />
        </label>
        <label class="lt-field">
          <span>{L('Horizon', 'Horizon', 'Horizont', 'Horizonte')}: <strong>{horizonYears} {L('ans', 'yrs', 'Jahre', 'años')}</strong></span>
          <input type="range" min="5" max="25" step="1" bind:value={horizonYears} />
        </label>
        <label class="lt-field">
          <span>{L('Rendement brut / an', 'Gross Return / yr', 'Bruttorendite / J.', 'Rentabilidad bruta')}: <strong>{annualReturnPct.toFixed(1)}&#8239;%</strong></span>
          <input type="range" min="2" max="11" step="0.5" bind:value={annualReturnPct} />
        </label>
        <label class="lt-field">
          <span>{L('TMI à l’entrée (PER)', 'Entry TMI (PER)', 'Eintritt-TMI (PER)', 'TMI entrada (PER)')}: <strong>{entryTmiPct}&#8239;%</strong></span>
          <div class="lt-pills">
            {#each [11, 30, 41, 45] as t}
              <button type="button" class="pill {entryTmiPct === t ? 'active' : ''}" onclick={() => (entryTmiPct = t)}>{t}%</button>
            {/each}
          </div>
        </label>
        <label class="lt-field">
          <span>{L('TMI à la retraite (PER)', 'Retirement TMI (PER)', 'Renten-TMI (PER)', 'TMI jubilación (PER)')}: <strong>{exitTmiPct}&#8239;%</strong></span>
          <div class="lt-pills">
            {#each [11, 30, 41] as t}
              <button type="button" class="pill {exitTmiPct === t ? 'active' : ''}" onclick={() => (exitTmiPct = t)}>{t}%</button>
            {/each}
          </div>
        </label>
      </div>

      <div class="lt-bars">
        {#each wrapperResults.list as w}
          <div class="lt-bar-item">
            <div class="lt-bar-top">
              <div>
                <strong>{w.name}</strong>
                <span>{w.rateLabel} · {L('Impôt final', 'Exit tax', 'Endsteuer', 'Impuesto final')}: {fmtEur(w.tax, lang, 0)}</span>
              </div>
              <strong class="lt-val">{fmtEur(w.net, lang, 0)}</strong>
            </div>
            <div class="lt-track">
              <div class="lt-fill" style={`width:${(w.net / wrapperResults.maxNet) * 100}%; background:${w.color};`}></div>
            </div>
          </div>
        {/each}
      </div>

      <p class="lt-insight">
        {L(
          `Effort d’épargne total : ${fmtEur(wrapperResults.totalInvested, lang, 0)}. Sur ${horizonYears} ans, le PEA économise exactement ${fmtEur(wrapperResults.peaVsCtoSaving, lang, 0)} d’impôts face au CTO (18,6 % PS vs 31,4 % PFU LFSS 2026).`,
          `Total out-of-pocket invested: ${fmtEur(wrapperResults.totalInvested, lang, 0)}. Over ${horizonYears} years, PEA saves exactly ${fmtEur(wrapperResults.peaVsCtoSaving, lang, 0)} vs CTO (18.6% PS vs 31.4% PFU).`,
          `Gesamteinzahlung: ${fmtEur(wrapperResults.totalInvested, lang, 0)}. Über ${horizonYears} Jahre spart der PEA ${fmtEur(wrapperResults.peaVsCtoSaving, lang, 0)} Steuern gegenüber dem CTO.`,
          `Inversión total: ${fmtEur(wrapperResults.totalInvested, lang, 0)}. En ${horizonYears} años, el PEA ahorra ${fmtEur(wrapperResults.peaVsCtoSaving, lang, 0)} frente al CTO.`,
        )}
      </p>
    </section>
  {:else if activeTab === 'buyrent'}
    <section class="lt-panel">
      <div class="lt-head">
        <div>
          <span class="lt-badge-green">DMTO 2026 (5,0 %) + CGI 150 U II-1° (RP exonérée PV)</span>
          <h2>{L('Acheter ou Louer sa résidence principale : à partir de quelle année acheter gagne ?', 'Buy vs Rent Your Primary Home: Exact Break-Even Year', 'Kaufen vs. Mieten: Ab welchem Jahr lohnt sich der Kauf?', 'Comprar vs Alquilar vivienda habitual: año de equilibrio')}</h2>
        </div>
      </div>

      <div class="lt-grid">
        <label class="lt-field">
          <span>{L('Prix du bien', 'Property Price', 'Kaufpreis', 'Precio inmueble')}: <strong>{fmtEur(propertyPrice, lang, 0)}</strong></span>
          <input type="range" min="150000" max="1000000" step="10000" bind:value={propertyPrice} />
        </label>
        <label class="lt-field">
          <span>{L('Loyer mensuel équivalent', 'Equivalent Monthly Rent', 'Vergleichsmiete / M.', 'Alquiler mensual')}: <strong>{fmtEur(monthlyRent, lang, 0)}/m</strong></span>
          <input type="range" min="600" max="4000" step="50" bind:value={monthlyRent} />
        </label>
        <label class="lt-field">
          <span>{L('Apport personnel', 'Down Payment', 'Eigenkapital', 'Entrada inicial')}: <strong>{fmtEur(downPayment, lang, 0)}</strong></span>
          <input type="range" min="20000" max="250000" step="5000" bind:value={downPayment} />
        </label>
        <label class="lt-field">
          <span>{L('Taux crédit 20 ans', '20-Yr Mortgage Rate', 'Kreditzins (20 J.)', 'Tipo hipoteca (20 a.)')}: <strong>{mortgageRatePct.toFixed(1)}&#8239;%</strong></span>
          <input type="range" min="1.5" max="6.0" step="0.1" bind:value={mortgageRatePct} />
        </label>
        <label class="lt-field">
          <span>{L('Durée de détention', 'Holding Horizon', 'Haltedauer', 'Horizonte')}: <strong>{stayYears} {L('ans', 'yrs', 'Jahre', 'años')}</strong></span>
          <input type="range" min="3" max="20" step="1" bind:value={stayYears} />
        </label>
        <label class="lt-field">
          <span>{L('Rendement bourse (si locataire)', 'Market Return (Renter)', 'Börsenrendite (Mieter)', 'Rentabilidad bolsa')}: <strong>{marketReturnPct.toFixed(1)}&#8239;%</strong></span>
          <input type="range" min="3" max="9" step="0.5" bind:value={marketReturnPct} />
        </label>
      </div>

      <div class="lt-kpis">
        <div class="lt-kpi">
          <span>{L('Frais de notaire / DMTO 2026 (~8 %)', '2026 Notary & DMTO Friction (~8%)', 'Notarkosten / DMTO 2026', 'Notaría y DMTO 2026')}</span>
          <strong class="is-alert">−{fmtEur(buyRent.dmtoNotary, lang, 0)}</strong>
          <em>{L('Mensualité crédit', 'Mortgage', 'Rate', 'Cuota')}: {fmtEur(buyRent.monthlyMortgage, lang, 0)}/m</em>
        </div>
        <div class="lt-kpi">
          <span>{L('Point mort (Acheter > Louer)', 'Break-Even Horizon', 'Break-Even-Jahr', 'Año de equilibrio')}</span>
          <strong style="color:var(--blue);">
            {buyRent.breakEvenYear ? `${buyRent.breakEvenYear} ${L('ans', 'yrs', 'Jahre', 'años')}` : '> 20 ans'}
          </strong>
          <em>{L('Pour absorber DMTO + coût d’opportunité', 'To amortize notary fees + opportunity cost', 'Zur Amortisation der Kaufnebenkosten', 'Para amortizar gastos de compra')}</em>
        </div>
        <div class="lt-kpi">
          <span>{L(`Patrimoine net à ${stayYears} ans (Achat vs Location)`, `Net Worth at Year ${stayYears} (Buy vs Rent)`, `Nettovermögen nach ${stayYears} J.`, `Patrimonio en ${stayYears} años`)}</span>
          <strong class={buyRent.delta >= 0 ? 'is-good' : 'is-alert'}>
            {buyRent.delta >= 0 ? '+' : '−'}{fmtEur(Math.abs(buyRent.delta), lang, 0)}
          </strong>
          <em>{L('Achat', 'Buy')}: {fmtEur(buyRent.buyNetAtHorizon, lang, 0)} vs {L('Location', 'Rent')}: {fmtEur(buyRent.rentNetAtHorizon, lang, 0)}</em>
        </div>
      </div>

      <div class="table-wrap" style="margin-top:12px;">
        <table>
          <thead>
            <tr>
              <th>{L('Horizon', 'Horizon', 'Horizont', 'Horizonte')}</th>
              <th class="num">{L('Patrimoine net Achat (RP)', 'Net Worth — Buying', 'Nettovermögen Kauf', 'Patrimonio Compra')}</th>
              <th class="num">{L('Patrimoine net Location + PEA', 'Net Worth — Rent + PEA', 'Nettovermögen Miete + PEA', 'Patrimonio Alquiler + PEA')}</th>
              <th class="num">{L('Avantage Achat', 'Buy Advantage', 'Kauf-Vorteil', 'Ventaja Compra')}</th>
            </tr>
          </thead>
          <tbody>
            {#each buyRent.milestones as m}
              {@const d = m.buyNet - m.rentNet}
              <tr>
                <td><strong>{m.year} {L('ans', 'yrs', 'Jahre', 'años')}</strong></td>
                <td class="num">{fmtEur(m.buyNet, lang, 0)}</td>
                <td class="num">{fmtEur(m.rentNet, lang, 0)}</td>
                <td class="num {d >= 0 ? 'is-good' : 'is-alert'}"><strong>{d >= 0 ? '+' : '−'}{fmtEur(Math.abs(d), lang, 0)}</strong></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {:else}
    <section class="lt-panel">
      <div class="lt-head">
        <div>
          <span class="lt-badge-green">{L('Trajectoire internationale · PPA & épargne capitalisée à 6 %/an', 'Cross-Border Wealth Trajectory · PPP & 6%/yr Compounding', 'Internationale Vermögenskurve · KKP & 6 %/J.', 'Trayectoria internacional · PPA y 6 %/año')}</span>
          <h2>{L(`Impact patrimonial de ${expatYears} ans à l’étranger vs France`, `Net Worth Impact of ${expatYears} Years Abroad vs Staying in France`, `Vermögenseffekt von ${expatYears} Jahren im Ausland vs. Frankreich`, `Impacto patrimonial de ${expatYears} años en el extranjero vs Francia`)}</h2>
        </div>
      </div>

      <div class="lt-pills" style="margin-bottom:14px;">
        {#each EXPAT_HUBS as iso}
          {@const c = COUNTRY_BY_ISO3[iso]}
          {#if c}
            <button type="button" class="pill {expatIso3 === iso ? 'active' : ''}" onclick={() => (expatIso3 = iso)}>
              {countryFlag(c.iso2)} {getCountryName(c, lang)}
            </button>
          {/if}
        {/each}
      </div>

      <div class="lt-grid">
        <label class="lt-field">
          <span>{L('Salaire brut annuel', 'Annual Gross Salary', 'Jahresbrutto', 'Salario bruto')}: <strong>{fmtEur(expatGross, lang, 0)}</strong></span>
          <input type="range" min="40000" max="250000" step="5000" bind:value={expatGross} />
        </label>
        <label class="lt-field">
          <span>{L('Dépenses de vie mensuelles base France', 'Baseline Monthly Living Cost (FR)', 'Lebenshaltungskosten Basis FR', 'Gasto mensual base Francia')}: <strong>{fmtEur(livingExpenseFrMo, lang, 0)}/m</strong></span>
          <input type="range" min="1200" max="5000" step="100" bind:value={livingExpenseFrMo} />
        </label>
        <label class="lt-field">
          <span>{L('Durée du séjour', 'Duration Abroad', 'Auslandsdauer', 'Duración')}: <strong>{expatYears} {L('ans', 'yrs', 'Jahre', 'años')}</strong></span>
          <input type="range" min="2" max="15" step="1" bind:value={expatYears} />
        </label>
      </div>

      <div class="lt-kpis">
        <div class="lt-kpi">
          <span>🇫🇷 {L(`Épargne accumulée en France (${expatYears} ans)`, `Accumulated in France (${expatYears} yrs)`, `Ersparnis Frankreich (${expatYears} J.)`, `Ahorro acumulado Francia (${expatYears} a.)`)}</span>
          <strong>{fmtEur(expatPlan.frWealth, lang, 0)}</strong>
          <em>{L('Capacité d’épargne', 'Monthly savings', 'Monatliche Sparrate', 'Ahorro mensual')}: {fmtEur(expatPlan.frSaveMo, lang, 0)}/m</em>
        </div>
        <div class="lt-kpi">
          <span>{countryFlag(expatPlan.dest.iso2)} {getCountryName(expatPlan.dest, lang)} ({expatYears} {L('ans', 'yrs', 'J.', 'a.')})</span>
          <strong>{fmtEur(expatPlan.destWealth, lang, 0)}</strong>
          <em>{L('Épargne', 'Savings')}: {fmtEur(expatPlan.destSaveMo, lang, 0)}/m · {L('Coût de vie ajusté', 'Adj. living cost')}: {fmtEur(expatPlan.destLivingMo, lang, 0)}/m</em>
        </div>
        <div class="lt-kpi">
          <span>{L('Écart de capital net à l’issue du séjour', 'Net Capital Delta at End of Stint', 'Kapitaldifferenz am Ende', 'Diferencia de capital final')}</span>
          <strong class={expatPlan.deltaWealth >= 0 ? 'is-good' : 'is-alert'}>
            {expatPlan.deltaWealth >= 0 ? '+' : '−'}{fmtEur(Math.abs(expatPlan.deltaWealth), lang, 0)}
          </strong>
          <em>{L('Après ajustement coût de la vie PPA Banque Mondiale', 'Adjusted for World Bank PPP living cost', 'Nach Weltbank-KKP-Lebenshaltungskosten', 'Ajustado por coste de vida PPA')}</em>
        </div>
      </div>

      <div class="lt-foot">
        <a href={`${localePath(lang, '/expatriation')}?to=${expatIso3}`} class="btn btn-primary">
          {L('Ouvrir le simulateur complet Expatriation (Crypto, Exit Tax, Succession) →', 'Open Full Expatriation Simulator (Crypto, Exit Tax, Estate) →', 'Kompletter Auswanderungsrechner →', 'Abrir simulador completo Expatriación →')}
        </a>
      </div>
    </section>
  {/if}
</div>

<style>
  .lt-wrap { display: flex; flex-direction: column; gap: 16px; }
  .lt-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
  .lt-tab {
    padding: 9px 14px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface);
    color: var(--text-soft);
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .lt-tab.is-active { background: var(--blue); border-color: var(--blue); color: #fff; }

  .lt-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .lt-head { margin-bottom: 14px; }
  .lt-badge-green {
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
  .lt-head h2 { margin: 0; font-size: 1.22rem; }

  .lt-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
    margin-bottom: 16px;
  }
  .lt-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; color: var(--text-soft); }
  .lt-field strong { color: var(--blue); font-family: var(--mono); }
  .lt-field input[type='range'] { accent-color: var(--blue); }
  .lt-pills { display: flex; flex-wrap: wrap; gap: 6px; }

  .lt-bars { display: flex; flex-direction: column; gap: 12px; margin-bottom: 14px; }
  .lt-bar-item { display: flex; flex-direction: column; gap: 5px; }
  .lt-bar-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .lt-bar-top strong { font-size: 0.9rem; color: var(--text); }
  .lt-bar-top span { display: block; font-size: 0.74rem; color: var(--muted); }
  .lt-val { font-family: var(--serif); font-size: 1.25rem !important; color: var(--text); white-space: nowrap; }
  .lt-track { width: 100%; height: 10px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
  .lt-fill { height: 100%; border-radius: 99px; }

  .lt-insight {
    margin: 0;
    padding: 11px 14px;
    border-left: 3px solid var(--green);
    background: var(--bg);
    font-size: 0.82rem;
    color: var(--text-soft);
    line-height: 1.5;
  }

  .lt-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 10px;
  }
  .lt-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .lt-kpi span { display: block; font-size: 0.74rem; color: var(--muted); margin-bottom: 4px; }
  .lt-kpi strong { display: block; font-family: var(--serif); font-size: 1.4rem; color: var(--text); }
  .lt-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  .lt-foot { margin-top: 14px; }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
</style>
