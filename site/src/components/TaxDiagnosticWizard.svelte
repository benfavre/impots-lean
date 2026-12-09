<script lang="ts">
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { calcIR2026, calcPFU2026, calcSalaireBrutNet2026, type SitIR } from '../lib/tax2026';
  import { computeClaimableAides2026 } from '../lib/aides2026';
  import { createDefaultProfile, setGuestDraft } from '../lib/profileStore';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let step = $state<number>(1);
  let savedToDraft = $state<boolean>(false);

  // Step 1: Household & Status
  let sit = $state<SitIR>('celib');
  let status = $state<'salarie' | 'cadre' | 'dirigeant' | 'retraite'>('cadre');
  let nbChildren = $state<number>(0);

  // Step 2: Income & Savings
  let grossAnnual = $state<number>(48000);
  let dividendsOrCapGains = $state<number>(4000);
  let perContribution = $state<number>(0);

  // Step 3: Housing & Real Estate
  let housing = $state<'locataire' | 'proprietaire' | 'bailleur'>('locataire');
  let realEstateNetEur = $state<number>(0);
  let rentalGrossEur = $state<number>(0);

  // Step 4: Investments & Wealth
  let financialSavingsEur = $state<number>(35000);
  let hasCrypto = $state<boolean>(false);

  // Step 5: 2026 Goals
  let goalReduceIr = $state<boolean>(true);
  let goalPrepareRetire = $state<boolean>(true);
  let goalCompareAbroad = $state<boolean>(false);
  let goalBuyOrInvest = $state<boolean>(false);

  const TOTAL_STEPS = 5;

  function effectiveSit(): SitIR {
    const isCouple = sit.startsWith('couple');
    if (nbChildren >= 3) return isCouple ? 'couple3' : 'isole1';
    if (nbChildren === 2) return isCouple ? 'couple2' : 'isole1';
    if (nbChildren === 1) return isCouple ? 'couple1' : 'celib1';
    return isCouple ? 'couple' : 'celib';
  }

  let report = $derived.by(() => {
    const effSit = effectiveSit();
    const sal = calcSalaireBrutNet2026(grossAnnual, status === 'cadre', true, effSit);
    const netBeforeIr = status === 'retraite' ? Math.round(grossAnnual * 0.91) : Math.round(sal.netAvantIREuros);
    const ir = calcIR2026(netBeforeIr, effSit, 'metro', true);
    const irNet = Math.round(ir.totalCents / 100);
    const tauxMoyenPct = netBeforeIr > 0 ? Math.round((irNet / netBeforeIr) * 1000) / 10 : 0;
    const rniPerPart = Math.floor(ir.rni / ir.parts);
    const tmi =
      rniPerPart > 181917 ? 45 : rniPerPart > 84577 ? 41 : rniPerPart > 29579 ? 30 : rniPerPart > 11600 ? 11 : 0;

    const pfu = calcPFU2026(dividendsOrCapGains, tmi);

    // Build profile for 2026 Aides computation
    const prof = createDefaultProfile();
    prof.sitIR = effSit;
    prof.estCadre = status === 'cadre';
    prof.nbEnfantsCharge = nbChildren;
    prof.salaireBrutAnnuel = grossAnnual;
    prof.dividendesBruts = dividendsOrCapGains;
    prof.perVersement = perContribution;
    prof.patrimoineImmobilierNet = realEstateNetEur;
    prof.epargneFinanciere = financialSavingsEur;
    prof.lmnpLoyers = rentalGrossEur;
    if (housing !== 'locataire') {
      prof.biens = [
        {
          id: 'diag-rp',
          label: 'Résidence principale',
          category: 'rp',
          valeurVenale: Math.max(200000, realEstateNetEur),
          creditRestant: 0,
          isRP: true,
        },
      ];
    }
    const aidesReport = computeClaimableAides2026(prof);
    const eligibleAides = aidesReport.aides.filter((a) => a.status === 'eligible');

    // Compute Top 3 Applicable Tax Cliffs & Traps
    const cliffs: { severity: 'high' | 'med' | 'info'; title: string; detail: string; href: string; cta: string }[] = [];

    if (irNet > 0 && irNet <= 2000) {
      cliffs.push({
        severity: 'high',
        title: L('Zone Décote IR 2026 (taux marginal réel 15,98 %)', '2026 IR Décote Zone (15.98% real marginal rate)', 'Décote-Zone 2026 (15,98 % Grenzsteuersatz)', 'Zona Décote 2026 (tipo marginal real 15,98 %)'),
        detail: L(
          `Votre impôt net (${fmtEur(irNet, lang, 0)}) est dans la zone d’extinction de la décote (CGI art. 197 I-4). Chaque euro supplémentaire dans cette zone subit 1,4525× le taux facial.`,
          `Your net income tax (${fmtEur(irNet, lang, 0)}) sits inside the décote phase-out band (CGI Art. 197 I-4), multiplying the statutory 11% rate by 1.4525×.`,
          `Ihre Einkommensteuer (${fmtEur(irNet, lang, 0)}) liegt in der Décote-Auslaufzone.`,
          `Tu IRPF neto (${fmtEur(irNet, lang, 0)}) está en la banda de extinción de la décote.`,
        ),
        href: localePath(lang, '/pieges-fiscaux'),
        cta: L('Voir les pièges fiscaux →', 'Inspect Tax Cliffs →', 'Steuerklippen →', 'Ver trampas fiscales →'),
      });
    }

    if (dividendsOrCapGains > 0 && pfu.winnerIsBar) {
      cliffs.push({
        severity: 'high',
        title: L(`Case 2OP à cocher : économisez ${fmtEur(pfu.pfuTotal - pfu.baremeTotal, lang, 0)}/an`, `Check Box 2OP: Save ${fmtEur(pfu.pfuTotal - pfu.baremeTotal, lang, 0)}/yr`, `Feld 2OP ankreuzen: ${fmtEur(pfu.pfuTotal - pfu.baremeTotal, lang, 0)} sparen`, `Marca casilla 2OP: ahorra ${fmtEur(pfu.pfuTotal - pfu.baremeTotal, lang, 0)}/año`),
        detail: L(
          `Avec un TMI de ${tmi} %, le barème progressif (après abattement 40 %) bat nettement la flat tax PFU de 31,4 % sur vos ${fmtEur(dividendsOrCapGains, lang, 0)} de dividendes.`,
          `At your ${tmi}% bracket, electing progressive scale (Box 2OP, 40% dividend allowance) beats the 31.4% PFU flat tax on your ${fmtEur(dividendsOrCapGains, lang, 0)} dividends.`,
          `Bei TMI ${tmi} % schlägt der progressive Tarif die 31,4-%-PFU.`,
          `Con TMI ${tmi} %, la escala progresiva mejora la flat tax PFU del 31,4 %.`,
        ),
        href: localePath(lang, '/declaration-2042'),
        cta: L('Préparer ma Déclaration 2042 →', 'Open Form 2042 Assistant →', 'Formular 2042 öffnen →', 'Abrir Formulario 2042 →'),
      });
    }

    if (tmi >= 30 && perContribution < 3000) {
      const samplePer = 4000;
      const gain = Math.round((samplePer * tmi) / 100);
      cliffs.push({
        severity: 'med',
        title: L(`Levier PER (case 6NS) : −${fmtEur(gain, lang, 0)} d’IR dès 4 000 € versés`, `PER Tax Shield (Box 6NS): −${fmtEur(gain, lang, 0)} tax on €4,000`, `PER-Hebel (Feld 6NS): −${fmtEur(gain, lang, 0)} Steuer`, `Ahorro PER (casilla 6NS): −${fmtEur(gain, lang, 0)} de IR`),
        detail: L(
          `Votre TMI de ${tmi} % rend chaque versement PER déductible immédiatement rentable, tout en capitalisant pour votre retraite.`,
          `At a ${tmi}% marginal bracket, every deductible PER contribution delivers an immediate ${tmi}% tax refund while building retirement capital.`,
          `Bei ${tmi} % Grenzsteuersatz liefert jeder PER-Beitrag sofort ${tmi} % Steuerersparnis.`,
          `Con un TMI del ${tmi} %, cada aportación al PER genera un ahorro inmediato del ${tmi} %.`,
        ),
        href: localePath(lang, '/parcours'),
        cta: L('Simuler PER vs PEA sur 20 ans →', 'Simulate PER vs PEA (20 yrs) →', 'PER vs. PEA simulieren →', 'Simular PER vs PEA →'),
      });
    }

    if (realEstateNetEur >= 1100000) {
      cliffs.push({
        severity: 'high',
        title: L('Seuil IFI 1,3 M€ & abattement 30 % RP (CGI art. 973)', '€1.3M IFI Wealth Tax Cliff & 30% Primary Home Allowance', 'IFI-Schwelle 1,3 M€ (CGI Art. 973)', 'Umbral IFI 1,3 M€ (CGI Art. 973)'),
        detail: L(
          `Avec ${fmtEur(realEstateNetEur, lang, 0)} d’immobilier net, vous approchez ou franchissez le seuil IFI de 1,3 M€ (avec effet rétroactif dès 800 k€). Vérifiez l’abattement de 30 % sur votre résidence principale.`,
          `With ${fmtEur(realEstateNetEur, lang, 0)} net real estate, you are near or above the €1.3M IFI wealth tax cliff (which taxes back to €800k). Verify the 30% primary home deduction.`,
          `Mit ${fmtEur(realEstateNetEur, lang, 0)} Immobilienvermögen nähern Sie sich der 1,3-M€-IFI-Grenze.`,
          `Con ${fmtEur(realEstateNetEur, lang, 0)} en inmuebles, te acercas al umbral IFI de 1,3 M€.`,
        ),
        href: localePath(lang, '/simulateur/ifi'),
        cta: L('Simuler mon IFI 2026 →', 'Run IFI 2026 Calculator →', 'IFI 2026 berechnen →', 'Simular IFI 2026 →'),
      });
    }

    if (housing === 'bailleur' || rentalGrossEur > 0) {
      cliffs.push({
        severity: 'med',
        title: L('Réforme LMNP 2025/2026 (CGI 150 VB III) : réintégration des amortissements', '2025/2026 LMNP Depreciation Recapture Reform (CGI 150 VB III)', 'LMNP-Reform 2025/2026 (CGI 150 VB III)', 'Reforma LMNP 2025/2026 (CGI 150 VB III)'),
        detail: L(
          `Comparez Location Nue, LMNP Réel et SCI à l’IS sur 10–20 ans : depuis la LF 2025, les amortissements LMNP sont réintégrés à la revente.`,
          `Compare Unfurnished, LMNP Real, and SCI IS over 10–20 years: since LF 2025, deducted LMNP depreciation is recaptured on resale.`,
          `Vergleichen Sie Nu, LMNP Réel und SCI IS inklusive der neuen Abschreibungsrückrechnung.`,
          `Compara Alquiler Vacío, LMNP Real y SCI IS con la nueva reintegración de amortizaciones.`,
        ),
        href: localePath(lang, '/immobilier'),
        cta: L('Comparer Nu vs LMNP vs SCI IS →', 'Compare Real Estate Regimes →', 'Immobilien-Regime vergleichen →', 'Comparar regímenes →'),
      });
    }

    if (status === 'retraite' || goalPrepareRetire) {
      cliffs.push({
        severity: status === 'retraite' ? 'high' : 'info',
        title: L('Falaises CSG Retraités 2026 (+774 € pour +1 € de RFR)', '2026 CSG Pensioner Cliffs (+€774 for +€1 RFR)', 'CSG-Rentnerklippen 2026 (+774 € für +1 € RFR)', 'Acantilados CSG Jubilados 2026 (+774 € por +1 €)'),
        detail: L(
          `Estimez votre pension CNAV + Agirc-Arrco et vérifiez votre marge exacte avant les seuils RFR de 12 818 €, 16 756 € et 26 003 €.`,
          `Model your CNAV + Agirc-Arrco pension and check your exact euro distance to the €12,818, €16,756, and €26,003 CSG cliffs.`,
          `Prüfen Sie Ihre CNAV + Agirc-Arrco Rente und den Abstand zu den 4 CSG-Stufen.`,
          `Calcula tu pensión CNAV + Agirc-Arrco y tu distancia exacta a los 4 tramos CSG.`,
        ),
        href: localePath(lang, '/retraite'),
        cta: L('Simuler ma retraite & CSG →', 'Open Pension & CSG Simulator →', 'Rentenrechner öffnen →', 'Abrir simulador pensión →'),
      });
    }

    if (status === 'dirigeant') {
      cliffs.push({
        severity: 'high',
        title: L('Arbitrage SASU vs EURL & Holding CGI 145 (IS 15 % PME)', 'SASU vs EURL & Holding CGI 145 Optimization', 'SASU vs. EURL & Holding CGI 145', 'Optimización SASU vs EURL y Holding CGI 145'),
        detail: L(
          `Comparez votre taux d’extraction net entre salaire SASU, dividendes PFU 31,4 %, gérance EURL TNS et remontée mère-fille (quote-part 5 %).`,
          `Compare net cash extraction across SASU salary, 31.4% PFU dividends, EURL TNS, and French parent-subsidiary holding (5% add-back).`,
          `Vergleichen Sie Netto-Auszahlungen über SASU, EURL und Holding.`,
          `Compara tu extracción neta entre SASU, dividendos PFU 31,4 %, EURL y Holding.`,
        ),
        href: localePath(lang, '/entreprises'),
        cta: L('Comparateur Dirigeants & Holdings →', 'Founder & Holding Comparison →', 'Gründer- & Holding-Vergleich →', 'Comparador Empresas →'),
      });
    }

    if (goalCompareAbroad || hasCrypto) {
      cliffs.push({
        severity: 'info',
        title: L('Classement 100 pays (PPA, Crypto & Conventions FR)', '100-Country Personal Ranker (PPP, Crypto & Treaties)', '100-Länder-Ranking (KKP, Krypto & DBA)', 'Ranking 100 países (PPA, Cripto y Convenios)'),
        detail: L(
          `Découvrez où se situe la France parmi 100 pays prouvés en Lean 4 pour votre mix exact salaire + plus-values${hasCrypto ? ' + crypto' : ''}.`,
          `See exactly where France ranks across 100 Lean-4-verified countries for your personal salary + capital gains${hasCrypto ? ' + crypto' : ''} mix.`,
          `Sehen Sie, wo Frankreich im 100-Länder-Vergleich für Ihr Profil steht.`,
          `Descubre en qué puesto queda Francia entre 100 países verificados para tu perfil.`,
        ),
        href: `${localePath(lang, '/expatriation')}#ranker`,
        cta: L('Lancer le classement 100 pays →', 'Open 100-Country Ranker →', '100-Länder-Ranking öffnen →', 'Abrir ranking 100 países →'),
      });
    }

    return {
      ir,
      irNet,
      tauxMoyenPct,
      tmi,
      netBeforeIr,
      aidesReport,
      eligibleAides,
      topCliffs: cliffs.slice(0, 4),
      prof,
    };
  });

  function saveDraft() {
    setGuestDraft(report.prof);
    savedToDraft = true;
  }
</script>

<div class="dg-shell">
  <!-- Progress Bar -->
  <nav class="dg-progress" aria-label={L('Étapes du diagnostic', 'Diagnostic steps', 'Schritte', 'Pasos')}>
    {#each [1, 2, 3, 4, 5] as s}
      <button
        type="button"
        class="dg-step-pill"
        class:is-active={step === s}
        class:is-done={step > s}
        onclick={() => (step = s)}
      >
        <span class="dg-step-num">{s}</span>
        <span class="dg-step-lbl">
          {#if s === 1}{L('Foyer', 'Household', 'Haushalt', 'Hogar')}
          {:else if s === 2}{L('Revenus', 'Income', 'Einkommen', 'Ingresos')}
          {:else if s === 3}{L('Logement', 'Housing', 'Wohnen', 'Vivienda')}
          {:else if s === 4}{L('Épargne', 'Wealth', 'Vermögen', 'Ahorro')}
          {:else}{L('Bilan 2026', '2026 Plan', 'Plan 2026', 'Plan 2026')}{/if}
        </span>
      </button>
    {/each}
  </nav>

  {#if step < 5}
    <section class="dg-card">
      {#if step === 1}
        <h2>{L('1/5 · Votre foyer & statut professionnel', '1/5 · Your Household & Work Status', '1/5 · Haushalt & Status', '1/5 · Hogar y situación laboral')}</h2>
        <div class="dg-group">
          <span class="dg-label">{L('Situation fiscale', 'Tax Household', 'Steuerhaushalt', 'Situación fiscal')}</span>
          <div class="dg-btn-row">
            <button type="button" class:active={!sit.startsWith('couple')} onclick={() => (sit = 'celib')}>
              {L('Célibataire / Seul', 'Single', 'Alleinstehend', 'Soltero')}
            </button>
            <button type="button" class:active={sit.startsWith('couple')} onclick={() => (sit = 'couple')}>
              {L('Marié / Pacsé (imposition commune)', 'Married / Joint Filing', 'Verheiratet / Zusammenveranlagung', 'Casado / Declaración conjunta')}
            </button>
          </div>
        </div>

        <div class="dg-group">
          <span class="dg-label">{L('Statut principal', 'Primary Status', 'Hauptstatus', 'Situación principal')}</span>
          <div class="dg-btn-row">
            <button type="button" class:active={status === 'salarie'} onclick={() => (status = 'salarie')}>{L('Salarié non-cadre', 'Employee', 'Angestellter', 'Asalariado')}</button>
            <button type="button" class:active={status === 'cadre'} onclick={() => (status = 'cadre')}>{L('Salarié cadre', 'Executive / Cadre', 'Führungskraft', 'Directivo / Cadre')}</button>
            <button type="button" class:active={status === 'dirigeant'} onclick={() => (status = 'dirigeant')}>{L('Dirigeant / Indépendant', 'Founder / Freelance', 'Gründer / Selbständig', 'Autónomo / Socio')}</button>
            <button type="button" class:active={status === 'retraite'} onclick={() => (status = 'retraite')}>{L('Retraité', 'Retiree', 'Rentner', 'Jubilado')}</button>
          </div>
        </div>

        <label class="dg-slider-field">
          <div class="dg-slider-head">
            <span>{L('Enfants à charge', 'Dependent Children', 'Unterhaltsberechtigte Kinder', 'Hijos a cargo')}</span>
            <strong>{nbChildren}</strong>
          </div>
          <input type="range" min="0" max="4" step="1" bind:value={nbChildren} />
        </label>
      {:else if step === 2}
        <h2>{L('2/5 · Vos revenus & épargne fiscale 2026', '2/5 · Your 2026 Income & Tax-Deductible Savings', '2/5 · Einkommen & PER 2026', '2/5 · Ingresos y ahorro fiscal 2026')}</h2>
        <label class="dg-slider-field">
          <div class="dg-slider-head">
            <span>{status === 'retraite' ? L('Pensions brutes annuelles', 'Gross Annual Pensions', 'Bruttorente / Jahr', 'Pensión bruta anual') : L('Revenu annuel brut du foyer', 'Household Gross Annual Income', 'Jahresbruttoeinkommen', 'Ingresos brutos anuales')}</span>
            <strong>{fmtEur(grossAnnual, lang, 0)}</strong>
          </div>
          <input type="range" min="14000" max="250000" step="1000" bind:value={grossAnnual} />
        </label>

        <label class="dg-slider-field">
          <div class="dg-slider-head">
            <span>{L('Dividendes & revenus mobiliers / an (case 2DC)', 'Annual Dividends & Capital Income', 'Dividenden & Kapitalerträge / J.', 'Dividendos e ingresos de capital / año')}</span>
            <strong>{fmtEur(dividendsOrCapGains, lang, 0)}</strong>
          </div>
          <input type="range" min="0" max="100000" step="500" bind:value={dividendsOrCapGains} />
        </label>

        <label class="dg-slider-field">
          <div class="dg-slider-head">
            <span>{L('Versement PER prévu en 2026 (case 6NS)', 'Planned 2026 PER Contribution (Box 6NS)', 'Geplanter PER-Beitrag 2026', 'Aportación PER prevista 2026')}</span>
            <strong>{fmtEur(perContribution, lang, 0)}</strong>
          </div>
          <input type="range" min="0" max="30000" step="500" bind:value={perContribution} />
        </label>
      {:else if step === 3}
        <h2>{L('3/5 · Logement & patrimoine immobilier', '3/5 · Housing & Real Estate Assets', '3/5 · Wohnen & Immobilien', '3/5 · Vivienda y patrimonio inmobiliario')}</h2>
        <div class="dg-group">
          <span class="dg-label">{L('Situation immobilière', 'Housing Status', 'Wohnsituation', 'Situación de vivienda')}</span>
          <div class="dg-btn-row">
            <button type="button" class:active={housing === 'locataire'} onclick={() => (housing = 'locataire')}>{L('Locataire', 'Renter', 'Mieter', 'Inquilino')}</button>
            <button type="button" class:active={housing === 'proprietaire'} onclick={() => (housing = 'proprietaire')}>{L('Propriétaire RP', 'Homeowner', 'Eigentümer', 'Propietario')}</button>
            <button type="button" class:active={housing === 'bailleur'} onclick={() => (housing = 'bailleur')}>{L('Propriétaire + Locatif (Nu / LMNP)', 'Homeowner + Landlord', 'Vermieter', 'Propietario + Alquiler')}</button>
          </div>
        </div>

        {#if housing !== 'locataire'}
          <label class="dg-slider-field">
            <div class="dg-slider-head">
              <span>{L('Patrimoine immobilier net (après crédits)', 'Net Real Estate Value (after mortgages)', 'Netto-Immobilienvermögen', 'Patrimonio inmobiliario neto')}</span>
              <strong>{fmtEur(realEstateNetEur, lang, 0)}</strong>
            </div>
            <input type="range" min="0" max="3000000" step="25000" bind:value={realEstateNetEur} />
          </label>
        {/if}

        {#if housing === 'bailleur'}
          <label class="dg-slider-field">
            <div class="dg-slider-head">
              <span>{L('Loyers bruts annuels perçus', 'Annual Gross Rental Income', 'Bruttomieteinnahmen / Jahr', 'Alquileres brutos anuales')}</span>
              <strong>{fmtEur(rentalGrossEur, lang, 0)}</strong>
            </div>
            <input type="range" min="0" max="80000" step="1000" bind:value={rentalGrossEur} />
          </label>
        {/if}
      {:else if step === 4}
        <h2>{L('4/5 · Épargne financière & priorités 2026', '4/5 · Financial Savings & 2026 Priorities', '4/5 · Finanzvermögen & Ziele 2026', '4/5 · Ahorro financiero y prioridades 2026')}</h2>
        <label class="dg-slider-field">
          <div class="dg-slider-head">
            <span>{L('Épargne financière (Livrets, PEA, AV, CTO)', 'Financial Savings (PEA, Life Ins., Brokerage)', 'Finanzvermögen', 'Ahorro financiero')}</span>
            <strong>{fmtEur(financialSavingsEur, lang, 0)}</strong>
          </div>
          <input type="range" min="0" max="1500000" step="5000" bind:value={financialSavingsEur} />
        </label>

        <div class="dg-checks">
          <label class="dg-check"><input type="checkbox" bind:checked={hasCrypto} /> <span>{L('Je détiens ou cède des crypto-actifs (case 3AN)', 'I hold or trade crypto assets (Box 3AN)', 'Ich halte Krypto-Assets', 'Tengo criptoactivos (casilla 3AN)')}</span></label>
          <label class="dg-check"><input type="checkbox" bind:checked={goalReduceIr} /> <span>{L('Réduire mon impôt sur le revenu 2026', 'Reduce my 2026 income tax', 'Einkommensteuer 2026 senken', 'Reducir mi IRPF 2026')}</span></label>
          <label class="dg-check"><input type="checkbox" bind:checked={goalPrepareRetire} /> <span>{L('Anticiper ma retraite & la CSG retraités', 'Plan retirement & CSG pensioner cliffs', 'Rente & CSG planen', 'Planificar mi jubilación y CSG')}</span></label>
          <label class="dg-check"><input type="checkbox" bind:checked={goalCompareAbroad} /> <span>{L('Comparer la France à l’expatriation / frontalier', 'Compare France vs expatriation / commuter', 'Frankreich mit Ausland vergleichen', 'Comparar Francia con expatriación')}</span></label>
          <label class="dg-check"><input type="checkbox" bind:checked={goalBuyOrInvest} /> <span>{L('Arbitrer achat immobilier vs PEA / locatif', 'Compare buying home vs PEA / rental', 'Immobilienkauf vs. PEA vergleichen', 'Comparar compra vivienda vs PEA')}</span></label>
        </div>
      {/if}

      <div class="dg-nav-row">
        <button type="button" class="btn btn-ghost" disabled={step === 1} onclick={() => (step = Math.max(1, step - 1))}>
          ← {L('Précédent', 'Back', 'Zurück', 'Anterior')}
        </button>
        <button type="button" class="btn btn-primary" onclick={() => (step = Math.min(TOTAL_STEPS, step + 1))}>
          {step === 4
            ? L('Générer mon bilan 2026 →', 'Generate My 2026 Action Plan →', 'Meinen Plan 2026 erstellen →', 'Generar mi plan 2026 →')
            : L('Suivant →', 'Next →', 'Weiter →', 'Siguiente →')}
        </button>
      </div>
    </section>
  {:else}
    <!-- Step 5: Personalized 2026 Action Plan -->
    <section class="dg-report">
      <div class="dg-kpi-row">
        <div class="dg-kpi dg-kpi-accent">
          <span>{L('Impôt sur le revenu 2026 estimé', 'Estimated 2026 Income Tax', 'Geschätzte ESt 2026', 'IRPF 2026 estimado')}</span>
          <strong>{fmtEur(report.irNet, lang, 0)}<span>/an</span></strong>
          <small>{L(`TMI ${report.tmi} % · ${report.ir.parts} part(s) · Taux moy. ${report.tauxMoyenPct.toFixed(1)} %`, `${report.tmi}% bracket · ${report.ir.parts} part(s) · Avg ${report.tauxMoyenPct.toFixed(1)}%`, `TMI ${report.tmi} % · ${report.ir.parts} Teile`, `TMI ${report.tmi} % · ${report.ir.parts} partes`)}</small>
        </div>
        <div class="dg-kpi">
          <span>{L('Aides publiques 2026 détectées', '2026 Public Benefits Detected', 'Erkannte Förderungen 2026', 'Ayudas públicas 2026 detectadas')}</span>
          <strong class="val-ok">{fmtEur(report.aidesReport.totalAnnualEligibleEuros, lang, 0)}<span>/an</span></strong>
          <small>{L(`${report.eligibleAides.length} aide(s) éligible(s) · Profil MaPrimeRénov’ ${report.aidesReport.maPrimeRenovProfil}`, `${report.eligibleAides.length} eligible benefit(s) · MaPrimeRénov’ ${report.aidesReport.maPrimeRenovProfil}`, `${report.eligibleAides.length} berechtigte Förderung(en)`, `${report.eligibleAides.length} ayuda(s) elegible(s)`)}</small>
        </div>
        <div class="dg-kpi">
          <span>{L('Revenu Fiscal de Référence est.', 'Est. Reference Tax Income (RFR)', 'Geschätztes RFR', 'RFR estimado')}</span>
          <strong>{fmtEur(report.aidesReport.rfrEstime, lang, 0)}</strong>
          <small>{L('Sert aux seuils aides, LEP & CSG', 'Drives benefit, LEP & CSG thresholds', 'Basis für Förder- & CSG-Grenzen', 'Base para ayudas, LEP y CSG')}</small>
        </div>
      </div>

      <!-- Top Cliffs & Actionable Optimizations -->
      <div class="dg-card">
        <h3>{L('Vos priorités & pièges fiscaux 2026 détectés', 'Your Top 2026 Tax Cliffs & Optimization Moves', 'Ihre wichtigsten Steuerklippen & Hebel 2026', 'Tus principales trampas y mejoras fiscales 2026')}</h3>
        <div class="dg-actions-list">
          {#each report.topCliffs as item}
            <article class="dg-action-item" data-sev={item.severity}>
              <div>
                <h4>{item.title}</h4>
                <p>{item.detail}</p>
              </div>
              <a href={item.href} class="btn btn-ghost">{item.cta}</a>
            </article>
          {/each}
        </div>
      </div>

      <!-- Eligible Aides List -->
      {#if report.eligibleAides.length > 0}
        <div class="dg-card">
          <h3>{L('Aides & dispositifs 2026 auxquels votre profil est éligible', '2026 Benefits Your Profile Qualifies For', 'Förderungen 2026 für Ihr Profil', 'Ayudas 2026 para las que calificas')}</h3>
          <div class="dg-aides-grid">
            {#each report.eligibleAides.slice(0, 6) as aide}
              <div class="dg-aide-card">
                <div class="dg-aide-top">
                  <strong>{aide.name}</strong>
                  <span class="dg-aide-amt">{aide.annualEstimateEuros > 0 ? fmtEur(aide.annualEstimateEuros, lang, 0) + '/an' : L('Éligible', 'Eligible', 'Berechtigt', 'Elegible')}</span>
                </div>
                <p>{aide.reason}</p>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Save locally & jump into tools -->
      <div class="dg-card dg-cta-bar">
        <div>
          <h3>{L('Continuer avec vos chiffres pré-remplis (100 % local)', 'Continue With Your Numbers Pre-Filled (100% Local)', 'Mit Ihren Daten lokal fortfahren', 'Continuar con tus cifras pre-rellenadas (100 % local)')}</h3>
          <p class="dg-muted">
            {L(
              'Enregistrez ce brouillon dans votre navigateur (aucun serveur) pour pré-remplir instantanément le Cockpit, la Déclaration 2042 et le simulateur Retraite.',
              'Save this draft locally in your browser (zero server upload) to auto-populate the Cockpit, Form 2042 Assistant, and Pension Simulator.',
              'Speichern Sie diesen Entwurf lokal im Browser, um Cockpit, Formular 2042 und Rentenrechner vorauszufüllen.',
              'Guarda este borrador localmente en tu navegador para pre-rellenar el Cockpit, el Formulario 2042 y el simulador de Pensión.',
            )}
          </p>
        </div>
        <div class="dg-cta-btns">
          <button type="button" class="btn btn-primary" onclick={saveDraft}>
            {savedToDraft
              ? L('✓ Brouillon enregistré localement', '✓ Saved Locally to Browser', '✓ Lokal gespeichert', '✓ Guardado localmente')
              : L('Enregistrer mes chiffres localement', 'Save My Figures Locally', 'Lokal speichern', 'Guardar localmente')}
          </button>
          <a href={localePath(lang, '/cockpit')} class="btn btn-ghost">{L('Ouvrir le Cockpit 2026 →', 'Open 2026 Cockpit →', 'Cockpit 2026 →', 'Abrir Cockpit 2026 →')}</a>
          <a href={localePath(lang, '/declaration-2042')} class="btn btn-ghost">{L('Assistant 2042 →', 'Form 2042 →', 'Formular 2042 →', 'Formulario 2042 →')}</a>
          <button type="button" class="btn btn-ghost" onclick={() => (step = 1)}>{L('Modifier mes réponses', 'Edit Answers', 'Antworten ändern', 'Editar respuestas')}</button>
        </div>
      </div>
    </section>
  {/if}
</div>

<style>
  .dg-shell { display: flex; flex-direction: column; gap: 18px; }
  .dg-progress { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
  @media (max-width: 640px) { .dg-progress { grid-template-columns: repeat(5, 1fr); gap: 4px; } }
  .dg-step-pill {
    display: flex; align-items: center; justify-content: center; gap: 7px;
    padding: 10px 8px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface); color: var(--text-soft); font-size: 0.82rem; font-weight: 600; cursor: pointer;
  }
  .dg-step-pill.is-active { background: var(--blue-deep); border-color: var(--blue-deep); color: #fff; }
  .dg-step-pill.is-done { border-color: var(--green); color: var(--green); background: var(--surface); }
  .dg-step-num {
    width: 20px; height: 20px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center;
    font-family: var(--mono); font-size: 0.74rem; background: rgba(128, 128, 128, 0.14);
  }
  .dg-step-pill.is-active .dg-step-num { background: rgba(255, 255, 255, 0.22); }
  @media (max-width: 560px) { .dg-step-lbl { display: none; } }

  .dg-card {
    padding: 24px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--surface); display: flex; flex-direction: column; gap: 18px;
  }
  .dg-card h2 { margin: 0; font-size: 1.24rem; }
  .dg-card h3 { margin: 0; font-size: 1.08rem; }

  .dg-group { display: flex; flex-direction: column; gap: 8px; }
  .dg-label { font-size: 0.84rem; font-weight: 600; color: var(--text-soft); }
  .dg-btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .dg-btn-row button {
    padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface-2); color: var(--text); font-size: 0.86rem; font-weight: 600; cursor: pointer;
  }
  .dg-btn-row button.active { background: var(--blue-deep); border-color: var(--blue-deep); color: #fff; }

  .dg-slider-field { display: flex; flex-direction: column; gap: 8px; }
  .dg-slider-head { display: flex; justify-content: space-between; gap: 10px; font-size: 0.9rem; color: var(--text-soft); }
  .dg-slider-head strong { font-family: var(--mono); font-size: 1rem; color: var(--text); }

  .dg-checks { display: flex; flex-direction: column; gap: 10px; }
  .dg-check {
    display: flex; align-items: center; gap: 10px; padding: 10px 12px;
    border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-2);
    font-size: 0.88rem; cursor: pointer;
  }
  .dg-check input { accent-color: var(--blue-deep); width: 16px; height: 16px; }

  .dg-nav-row { display: flex; justify-content: space-between; gap: 10px; padding-top: 8px; border-top: 1px solid var(--border); }

  .dg-report { display: flex; flex-direction: column; gap: 16px; }
  .dg-kpi-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 760px) { .dg-kpi-row { grid-template-columns: 1fr; } }
  .dg-kpi {
    padding: 18px 20px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--surface); display: flex; flex-direction: column; gap: 5px;
  }
  .dg-kpi-accent { border-color: rgba(0, 0, 145, 0.28); background: linear-gradient(180deg, var(--surface) 0%, var(--glow-blue) 100%); }
  .dg-kpi span { font-size: 0.78rem; font-weight: 600; color: var(--text-soft); }
  .dg-kpi strong { font-family: var(--serif); font-size: 1.75rem; line-height: 1.1; color: var(--text); }
  .dg-kpi strong span { font-size: 0.9rem; font-weight: 500; color: var(--muted); margin-left: 2px; }
  .dg-kpi strong.val-ok { color: var(--green); }
  .dg-kpi small { font-size: 0.76rem; color: var(--muted); }

  .dg-actions-list { display: flex; flex-direction: column; gap: 10px; }
  .dg-action-item {
    display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap;
    padding: 14px 16px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    border-left: 4px solid var(--blue); background: var(--surface-2);
  }
  .dg-action-item[data-sev='high'] { border-left-color: var(--red); }
  .dg-action-item[data-sev='med'] { border-left-color: var(--green); }
  .dg-action-item h4 { margin: 0 0 4px; font-size: 0.95rem; }
  .dg-action-item p { margin: 0; font-size: 0.84rem; color: var(--text-soft); max-width: 62ch; line-height: 1.48; }

  .dg-aides-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  @media (max-width: 720px) { .dg-aides-grid { grid-template-columns: 1fr; } }
  .dg-aide-card { padding: 12px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-2); }
  .dg-aide-top { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 5px; font-size: 0.88rem; }
  .dg-aide-amt { font-family: var(--mono); font-weight: 700; color: var(--green); white-space: nowrap; }
  .dg-aide-card p { margin: 0; font-size: 0.8rem; color: var(--text-soft); line-height: 1.45; }

  .dg-muted { margin: 4px 0 0; font-size: 0.86rem; color: var(--text-soft); max-width: 68ch; }
  .dg-cta-btns { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
