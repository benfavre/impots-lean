<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { calcIR2026, calcNichesFiscales2026, calcPFU2026, type SitIR } from '../lib/tax2026';
  import { subscribeUnlockedProfile } from '../lib/profileStore';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let sit = $state<SitIR>('celib');
  let salaryNetImposable = $state<number>(42000);
  let dividends = $state<number>(4000);
  let perDeposit = $state<number>(3000);
  let homeHelp = $state<number>(2400);
  let childcare = $state<number>(0);
  let donColuche = $state<number>(500);
  let donGeneral = $state<number>(300);
  let cryptoGain = $state<number>(0);
  let lmnpRent = $state<number>(0);
  let usingProfile = $state<boolean>(false);

  onMount(() => {
    const unsub = subscribeUnlockedProfile((p) => {
      if (p) {
        usingProfile = true;
        sit = p.sitIR;
        if (p.salaireBrutAnnuel > 0) salaryNetImposable = Math.round(p.salaireBrutAnnuel * 0.78);
        dividends = Math.round(p.dividendesBruts || 0);
        perDeposit = Math.round(p.perVersement || 0);
        homeHelp = Math.round(p.depensesEmploiDomicile || 0);
        childcare = Math.round(p.depensesGardeEnfant || 0);
        donColuche = Math.round(p.donColuche || 0);
        donGeneral = Math.round(p.donInteretGeneral || 0);
        cryptoGain = Math.max(0, Math.round((p.cryptoCession || 0) - (p.cryptoPrixAcq || 0)));
        lmnpRent = Math.round(p.lmnpLoyers || 0);
      } else {
        usingProfile = false;
      }
    });
    return unsub;
  });

  let calc = $derived.by(() => {
    const irBase = calcIR2026(salaryNetImposable, sit, 'metro', true);
    const rniPerPart = Math.floor(irBase.rni / irBase.parts);
    const tmi =
      rniPerPart > 181917 ? 45 : rniPerPart > 84577 ? 41 : rniPerPart > 29579 ? 30 : rniPerPart > 11600 ? 11 : 0;

    const pfu = calcPFU2026(dividends, tmi);
    const shouldCheck2OP = dividends > 0 && pfu.winnerIsBar;
    const perSaving = Math.round((perDeposit * tmi) / 100);
    const niches = calcNichesFiscales2026(homeHelp, 0, childcare, childcare > 0 ? 1 : 0, 0, donColuche, donGeneral, irBase.rni, false);

    const boxes: {
      code: string;
      form: string;
      title: string;
      value: string;
      impact: string;
      status: 'fill' | 'check' | 'skip';
    }[] = [
      {
        code: '1AJ',
        form: '2042',
        title: L('Traitements et salaires nets imposables', 'Taxable Employment Salary', 'Steuerpflichtiges Gehalt', 'Salario neto imponible'),
        value: fmtEur(salaryNetImposable, lang, 0),
        impact: L(`Abattement 10 % auto (−${fmtEur(irBase.fraisProDeduction, lang, 0)}) · TMI ${tmi} %`, `Auto 10% deduction (−${fmtEur(irBase.fraisProDeduction, lang, 0)}) · ${tmi}% bracket`, `Auto 10 % Abzug · TMI ${tmi} %`, `Deducción 10 % auto · TMI ${tmi} %`),
        status: 'fill',
      },
      {
        code: '2DC',
        form: '2042',
        title: L('Revenus des actions et parts (dividendes)', 'Equity Dividends Received', 'Aktiendividenden', 'Dividendos de acciones'),
        value: fmtEur(dividends, lang, 0),
        impact: dividends > 0
          ? L(`PFU 31,4 % : ${fmtEur(pfu.pfuTotal, lang, 0)} vs Barème : ${fmtEur(pfu.baremeTotal, lang, 0)}`, `31.4% PFU: ${fmtEur(pfu.pfuTotal, lang, 0)} vs Scale: ${fmtEur(pfu.baremeTotal, lang, 0)}`, `PFU 31,4 % vs. Tarif`, `PFU 31,4 % vs Escala`)
          : L('Aucun dividende déclaré', 'No dividends declared', 'Keine Dividenden', 'Sin dividendos'),
        status: dividends > 0 ? 'fill' : 'skip',
      },
      {
        code: '2OP',
        form: '2042',
        title: L('Option globale pour le barème progressif', 'Elect Progressive Scale Instead of PFU', 'Option für progressiven Tarif', 'Opción escala progresiva'),
        value: shouldCheck2OP
          ? L('☑ COCHER 2OP', '☑ CHECK 2OP', '☑ 2OP ANKREUZEN', '☑ MARCAR 2OP')
          : L('☐ NE PAS COCHER', '☐ LEAVE UNCHECKED', '☐ NICHT ANKREUZEN', '☐ NO MARCAR'),
        impact: dividends > 0
          ? shouldCheck2OP
            ? L(`Économie de ${fmtEur(pfu.savings, lang, 0)} grâce à votre TMI ${tmi} % !`, `Saves ${fmtEur(pfu.savings, lang, 0)} at your ${tmi}% bracket!`, `Spart ${fmtEur(pfu.savings, lang, 0)} bei TMI ${tmi} %!`, `Ahorra ${fmtEur(pfu.savings, lang, 0)} con TMI ${tmi} %`)
            : L(`PFU 31,4 % économise ${fmtEur(pfu.savings, lang, 0)} face au barème (TMI ${tmi} %).`, `31.4% PFU saves ${fmtEur(pfu.savings, lang, 0)} vs progressive scale.`, `PFU 31,4 % spart ${fmtEur(pfu.savings, lang, 0)}.`, `PFU 31,4 % ahorra ${fmtEur(pfu.savings, lang, 0)}.`)
          : L('Sans objet sans revenus de capitaux', 'N/A without investment income', 'Nicht relevant', 'Sin ingresos de capital'),
        status: shouldCheck2OP ? 'check' : 'skip',
      },
      {
        code: '6NS',
        form: '2042',
        title: L('Cotisations Plan d’Épargne Retraite (PER)', 'PER Retirement Contributions', 'PER-Altersvorsorgebeiträge', 'Aportaciones PER jubilación'),
        value: fmtEur(perDeposit, lang, 0),
        impact: perDeposit > 0
          ? L(`Économie directe d’IR : −${fmtEur(perSaving, lang, 0)} (à TMI ${tmi} %)`, `Direct IR savings: −${fmtEur(perSaving, lang, 0)} (at ${tmi}% TMI)`, `Direkte Steuerersparnis: −${fmtEur(perSaving, lang, 0)}`, `Ahorro directo IR: −${fmtEur(perSaving, lang, 0)}`)
          : L('Pensez au plafond 2026 (min 4 806 €)', '2026 floor €4,806 deductible', 'Freibetrag ab 4.806 €', 'Mínimo deducible 4.806 €'),
        status: perDeposit > 0 ? 'fill' : 'skip',
      },
      {
        code: '7DB',
        form: '2042 RICI',
        title: L('Emploi d’un salarié à domicile (crédit 50 %)', 'Domestic Help / Services (50% Credit)', 'Haushaltshilfe (50 % Gutschrift)', 'Empleo doméstico (50 % crédito)'),
        value: fmtEur(homeHelp, lang, 0),
        impact: homeHelp > 0
          ? L(`Crédit d’impôt remboursable : −${fmtEur(niches.creditDomEuros, lang, 0)}`, `Refundable tax credit: −${fmtEur(niches.creditDomEuros, lang, 0)}`, `Steuergutschrift: −${fmtEur(niches.creditDomEuros, lang, 0)}`, `Crédito reembolsable: −${fmtEur(niches.creditDomEuros, lang, 0)}`)
          : L('Ménage, soutien scolaire, jardinage : 50 % remboursés', 'Cleaning, tutoring, gardening: 50% back', '50 % erstattungsfähig', '50 % reembolsable'),
        status: homeHelp > 0 ? 'fill' : 'skip',
      },
      {
        code: '7GA',
        form: '2042 RICI',
        title: L('Frais de garde d’enfant < 6 ans (50 % ≤ 3 500 €)', 'Childcare Under Age 6 (50% up to €3,500)', 'Kinderbetreuung < 6 J. (50 %)', 'Guardería < 6 años (50 %)'),
        value: fmtEur(childcare, lang, 0),
        impact: childcare > 0
          ? L(`Crédit d’impôt : −${fmtEur(niches.creditGardeEuros, lang, 0)}`, `Tax credit: −${fmtEur(niches.creditGardeEuros, lang, 0)}`, `Gutschrift: −${fmtEur(niches.creditGardeEuros, lang, 0)}`, `Crédito: −${fmtEur(niches.creditGardeEuros, lang, 0)}`)
          : L('Crèche, assistante maternelle : jusqu’à 1 750 €/enfant', 'Up to €1,750 credit per child', 'Bis zu 1.750 €/Kind', 'Hasta 1.750 €/hijo'),
        status: childcare > 0 ? 'fill' : 'skip',
      },
      {
        code: '7UD / 7UF',
        form: '2042 RICI',
        title: L('Dons Coluche (75 % → 7UD) & Intérêt général (66 % → 7UF)', 'Charity Donations (75% → 7UD · 66% → 7UF)', 'Spenden (75 % 7UD · 66 % 7UF)', 'Donaciones (75 % 7UD · 66 % 7UF)'),
        value: `${fmtEur(donColuche, lang, 0)} / ${fmtEur(donGeneral, lang, 0)}`,
        impact: donColuche + donGeneral > 0
          ? L(`Réduction hors plafond 10 000 € : −${fmtEur(niches.reductionDonsEuros, lang, 0)}`, `Tax reduction (exempt from €10k cap): −${fmtEur(niches.reductionDonsEuros, lang, 0)}`, `Steuerermäßigung: −${fmtEur(niches.reductionDonsEuros, lang, 0)}`, `Reducción fiscal: −${fmtEur(niches.reductionDonsEuros, lang, 0)}`)
          : L('Hors plafonnement global des niches fiscales', 'Exempt from €10,000 niches cap', 'Außerhalb 10k-€-Grenze', 'Fuera del límite de 10.000 €'),
        status: donColuche + donGeneral > 0 ? 'fill' : 'skip',
      },
      {
        code: '3AN',
        form: '2042 C',
        title: L('Plus-value nette cessions d’actifs numériques (Crypto)', 'Net Crypto-Asset Capital Gains (Form 2086)', 'Krypto-Gewinne (Formular 2086)', 'Plusvalía neta criptoactivos'),
        value: fmtEur(cryptoGain, lang, 0),
        impact: cryptoGain > 0
          ? L(`PFU 31,4 % (LFSS 2026) : ${fmtEur(Math.round(cryptoGain * 0.314), lang, 0)} · + Annexe 2086 & 3916-bis`, `31.4% PFU: ${fmtEur(Math.round(cryptoGain * 0.314), lang, 0)} · File 2086 + 3916-bis`, `31,4 % PFU + 2086/3916-bis`, `31,4 % PFU + 2086/3916-bis`)
          : L('Exonéré si total des cessions ≤ 305 €/an', 'Exempt if total annual sales ≤ €305', 'Steuerfrei bis 305 € Verkauf', 'Exento si ventas ≤ 305 €'),
        status: cryptoGain > 0 ? 'fill' : 'skip',
      },
      {
        code: '5ND',
        form: '2042 C PRO',
        title: L('Recettes location meublée LMNP (Micro-BIC)', 'Furnished Rental Gross Receipts (LMNP)', 'Möblierte Vermietung LMNP', 'Ingresos alquiler amueblado LMNP'),
        value: fmtEur(lmnpRent, lang, 0),
        impact: lmnpRent > 0
          ? L('Abattement 50 % longue durée (18,6 % PS LFSS 2026)', '50% long-term abatement (18.6% LFSS 2026 PS)', '50 % Pauschale (18,6 % PS)', 'Reducción 50 % (18,6 % PS)')
          : L('Déclarer les loyers bruts charges comprises', 'Declare gross rent incl. charges', 'Bruttomiete angeben', 'Declarar alquiler bruto'),
        status: lmnpRent > 0 ? 'fill' : 'skip',
      },
    ];

    const totalTaxReductions = Math.round(perSaving + niches.totalRetenuEuros);
    const estIrBeforeCredits = Math.round(irBase.totalCents / 100);
    const estIrNet = Math.max(0, estIrBeforeCredits - totalTaxReductions);

    return { tmi, pfu, shouldCheck2OP, niches, boxes, perSaving, totalTaxReductions, estIrNet };
  });
</script>

<div class="f2-wrap">
  <section class="f2-panel">
    <div class="f2-head">
      <div>
        <span class="f2-badge-blue">DGFiP · FORMULAIRE 2042 / 2042 RICI / 2042 C · 100 % LOCAL</span>
        <h2>{L('Vos montants 2026 → vos cases exactes impots.gouv.fr', 'Your 2026 Figures → Exact Official DGFiP 2042 Box Codes', 'Ihre Werte 2026 → Exakte DGFiP-2042-Felder', 'Tus datos 2026 → Casillas exactas del Formulario 2042')}</h2>
      </div>
      <div class="f2-head-actions">
        {#if usingProfile}
          <span class="f2-sync">✓ {L('Synchronisé avec votre coffre PQ', 'Synced with PQ Vault', 'Mit PQ-Tresor verbunden', 'Sincronizado con PQ')}</span>
        {/if}
        <button type="button" class="btn btn-primary" onclick={() => window.print()}>
          {L('Imprimer ma fiche 2042 🖨', 'Print 2042 Checklist 🖨', '2042-Checkliste drucken 🖨', 'Imprimir guía 2042 🖨')}
        </button>
      </div>
    </div>

    <div class="f2-sit-row">
      <button type="button" class="pill {sit === 'celib' ? 'active' : ''}" onclick={() => (sit = 'celib')}>{L('Célibataire (1 part)', 'Single (1)', 'Single (1)', 'Soltero (1)')}</button>
      <button type="button" class="pill {sit === 'couple' ? 'active' : ''}" onclick={() => (sit = 'couple')}>{L('Couple (2 parts)', 'Couple (2)', 'Paar (2)', 'Pareja (2)')}</button>
      <button type="button" class="pill {sit === 'couple2' ? 'active' : ''}" onclick={() => (sit = 'couple2')}>{L('Couple + 2 enfants (3 parts)', 'Couple + 2 kids (3)', 'Paar + 2 Kinder (3)', 'Pareja + 2 hijos (3)')}</button>
    </div>

    <div class="f2-inputs">
      <label class="f2-field">
        <span>1AJ · {L('Salaire net imposable', 'Taxable Salary', 'Steuerpfl. Gehalt', 'Salario imponible')}: <strong>{fmtEur(salaryNetImposable, lang, 0)}</strong></span>
        <input type="range" min="0" max="220000" step="1000" bind:value={salaryNetImposable} />
      </label>
      <label class="f2-field">
        <span>2DC · {L('Dividendes bruts', 'Gross Dividends', 'Dividenden', 'Dividendos')}: <strong>{fmtEur(dividends, lang, 0)}</strong></span>
        <input type="range" min="0" max="80000" step="500" bind:value={dividends} />
      </label>
      <label class="f2-field">
        <span>6NS · {L('Versement PER', 'PER Contribution', 'PER-Einzahlung', 'Aporte PER')}: <strong>{fmtEur(perDeposit, lang, 0)}</strong></span>
        <input type="range" min="0" max="38448" step="500" bind:value={perDeposit} />
      </label>
      <label class="f2-field">
        <span>7DB · {L('Emploi à domicile', 'Home Help', 'Haushaltshilfe', 'Empleo hogar')}: <strong>{fmtEur(homeHelp, lang, 0)}</strong></span>
        <input type="range" min="0" max="15000" step="200" bind:value={homeHelp} />
      </label>
      <label class="f2-field">
        <span>7UD · {L('Dons Coluche (75 %)', 'Coluche Charity (75%)', 'Spenden 75 %', 'Donaciones 75 %')}: <strong>{fmtEur(donColuche, lang, 0)}</strong></span>
        <input type="range" min="0" max="2000" step="50" bind:value={donColuche} />
      </label>
      <label class="f2-field">
        <span>3AN · {L('Plus-value Crypto', 'Crypto Gain', 'Krypto-Gewinn', 'Plusvalía Cripto')}: <strong>{fmtEur(cryptoGain, lang, 0)}</strong></span>
        <input type="range" min="0" max="100000" step="500" bind:value={cryptoGain} />
      </label>
    </div>

    <div class="f2-kpis">
      <div class="f2-kpi">
        <span>{L('Votre TMI estimée (CGI 197)', 'Your Estimated Marginal Bracket', 'Ihr Grenzsteuersatz', 'Tu tramo marginal')}</span>
        <strong style="color:var(--blue);">{calc.tmi}&#8239;%</strong>
        <em>{calc.shouldCheck2OP ? L('Case 2OP recommandée !', 'Check box 2OP!') : L('PFU 31,4 % optimal', '31.4% PFU optimal')}</em>
      </div>
      <div class="f2-kpi is-green">
        <span>{L('Économies cases 6NS + 7DB + 7UD/7UF', 'Total Savings (PER + Credits + Gifts)', 'Steuerersparnis gesamt', 'Ahorro total deducciones')}</span>
        <strong class="is-good">−{fmtEur(calc.totalTaxReductions, lang, 0)}</strong>
        <em>PER −{fmtEur(calc.perSaving, lang, 0)} · Niches/Dons −{fmtEur(calc.niches.totalRetenuEuros, lang, 0)}</em>
      </div>
      <div class="f2-kpi">
        <span>{L('IR net estimé après réductions', 'Estimated Net Income Tax', 'Geschätzte ESt netto', 'IR neto estimado')}</span>
        <strong>{fmtEur(calc.estIrNet, lang, 0)}/{L('an', 'yr', 'J.', 'año')}</strong>
        <em>{L('Hors prélèvement PFU / crypto', 'Excl. flat-tax capital levies', 'Ohne Kapitalsteuer', 'Sin impuestos de capital')}</em>
      </div>
    </div>
  </section>

  <!-- Official Box-by-Box 2042 Cheat Sheet -->
  <section class="f2-panel">
    <h3>{L('Feuille de route case par case — Déclaration 2042', 'Box-by-Box 2042 Filing Cheat Sheet', 'Feld-für-Feld-Anleitung — Formular 2042', 'Guía casilla por casilla — Formulario 2042')}</h3>
    <div class="f2-boxes">
      {#each calc.boxes as b}
        <div class="f2-box-row is-{b.status}">
          <div class="f2-code-col">
            <span class="f2-code">{b.code}</span>
            <span class="f2-form">{b.form}</span>
          </div>
          <div class="f2-info-col">
            <strong>{b.title}</strong>
            <span>{b.impact}</span>
          </div>
          <div class="f2-val-col">
            <strong>{b.value}</strong>
          </div>
        </div>
      {/each}
    </div>

    <div class="f2-foot">
      <a href={localePath(lang, '/cockpit')} class="btn btn-primary">{L('Ouvrir mon bilan complet (/cockpit) →', 'Open Full 2026 Cockpit →', 'Mein Cockpit 2026 →', 'Abrir Mi Cockpit 2026 →')}</a>
      <a href={localePath(lang, '/simulateur/niches-fiscales')} class="btn btn-ghost">{L('Plafonnement 10 000 € (CGI 200-0 A) →', '€10,000 Tax-Credit Cap →', '10.000-€-Grenze →', 'Tope 10.000 € →')}</a>
    </div>
  </section>
</div>

<style>
  .f2-wrap { display: flex; flex-direction: column; gap: 18px; }
  .f2-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .f2-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .f2-badge-blue {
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
  .f2-head h2 { margin: 0; font-size: 1.22rem; }
  .f2-head-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .f2-sync {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--green);
    background: rgba(15, 107, 75, 0.1);
    padding: 4px 8px;
    border-radius: 4px;
  }
  .f2-sit-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .f2-inputs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
    margin-bottom: 16px;
  }
  .f2-field { display: flex; flex-direction: column; gap: 5px; font-size: 0.8rem; color: var(--text-soft); }
  .f2-field strong { color: var(--blue); font-family: var(--mono); }

  .f2-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
  .f2-kpi { padding: 13px 14px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); }
  .f2-kpi.is-green { border-color: rgba(15, 107, 75, 0.35); background: rgba(15, 107, 75, 0.04); }
  .f2-kpi span { display: block; font-size: 0.73rem; color: var(--muted); margin-bottom: 4px; }
  .f2-kpi strong { display: block; font-family: var(--serif); font-size: 1.4rem; color: var(--text); }
  .f2-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  .f2-panel h3 { margin: 0 0 12px; font-size: 1.08rem; }
  .f2-boxes { display: flex; flex-direction: column; gap: 8px; }
  .f2-box-row {
    display: grid;
    grid-template-columns: 92px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 11px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .f2-box-row.is-check { border-color: rgba(15, 107, 75, 0.45); background: rgba(15, 107, 75, 0.06); }
  .f2-box-row.is-skip { opacity: 0.72; }
  .f2-code-col { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
  .f2-code {
    font-family: var(--mono);
    font-size: 0.86rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 5px;
    background: var(--blue);
    color: #fff;
  }
  .f2-form { font-family: var(--mono); font-size: 0.66rem; color: var(--muted); }
  .f2-info-col strong { display: block; font-size: 0.86rem; color: var(--text); }
  .f2-info-col span { display: block; font-size: 0.76rem; color: var(--text-soft); margin-top: 2px; }
  .f2-val-col strong { font-family: var(--mono); font-size: 0.9rem; color: var(--text); white-space: nowrap; }
  @media (max-width: 640px) {
    .f2-box-row { grid-template-columns: 1fr; gap: 6px; }
  }
  .f2-foot { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .is-good { color: var(--green) !important; }
</style>
