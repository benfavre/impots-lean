<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { subscribeUnlockedProfile } from '../lib/profileStore';
  import {
    CSG_RETRAITE_TIERS_2026,
    PASS_2026_EUR,
    simulateRetirement2026,
  } from '../lib/retirementEngine';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let samEur = $state<number>(48060);
  let lastSalaryGrossEur = $state<number>(58000);
  let validatedQuarters = $state<number>(172);
  let retirementAge = $state<number>(64);
  let household = $state<'single' | 'couple'>('single');
  let rfrEur = $state<number>(25500);
  let yearsToRetirement = $state<number>(18);
  let targetReplacementPct = $state<number>(75);
  let usingProfile = $state<boolean>(false);

  onMount(() => {
    const unsub = subscribeUnlockedProfile((p) => {
      if (p) {
        usingProfile = true;
        if (p.salaireBrutAnnuel > 0) {
          lastSalaryGrossEur = Math.min(180000, Math.max(18000, Math.round(p.salaireBrutAnnuel)));
          samEur = Math.min(140000, Math.max(15000, Math.round(p.salaireBrutAnnuel * 0.85)));
        }
        household = p.sitIR.startsWith('couple') ? 'couple' : 'single';
      } else {
        usingProfile = false;
      }
    });
    return unsub;
  });

  const presets = [
    {
      id: 'smic',
      label: L('SMIC / Carrière complète', 'Minimum Wage · Full Career', 'Mindestlohn · Vollzeit', 'SMI · Carrera completa'),
      sam: 22000,
      last: 23500,
      q: 172,
      age: 64,
      rfr: 12700,
      hh: 'single' as const,
    },
    {
      id: 'pass',
      label: L('Cadre au PASS (48 060 €)', 'PASS Ceiling (€48,060)', 'PASS-Deckel (48.060 €)', 'Techo PASS (48.060 €)'),
      sam: PASS_2026_EUR,
      last: 58000,
      q: 172,
      age: 64,
      rfr: 25600,
      hh: 'single' as const,
    },
    {
      id: 'cadre_sup',
      label: L('Cadre supérieur (95 k€)', 'Senior Executive (€95k)', 'Führungskraft (95 k€)', 'Ejecutivo senior (95 k€)'),
      sam: 88000,
      last: 95000,
      q: 164,
      age: 64,
      rfr: 42000,
      hh: 'single' as const,
    },
    {
      id: 'surcote',
      label: L('Surcote +2 ans (66 ans)', '+2 yr Surcote (Age 66)', '+2 J. Zuschlag (66 J.)', 'Recargo +2 años (66)'),
      sam: PASS_2026_EUR,
      last: 60000,
      q: 180,
      age: 66,
      rfr: 36000,
      hh: 'couple' as const,
    },
  ];

  function applyPreset(p: (typeof presets)[number]) {
    samEur = p.sam;
    lastSalaryGrossEur = p.last;
    validatedQuarters = p.q;
    retirementAge = p.age;
    rfrEur = p.rfr;
    household = p.hh;
  }

  let res = $derived.by(() =>
    simulateRetirement2026({
      samEur,
      lastSalaryGrossEur,
      validatedQuarters,
      retirementAge,
      household,
      rfrEur,
      yearsToRetirement,
      targetReplacementPct,
    }),
  );

  // Compute exact max RFR displayed on the 4-tier visual bar
  let maxBarRfr = $derived(household === 'couple' ? 48000 : 32000);
  let rfrMarkerPct = $derived(Math.min(98, Math.max(2, (rfrEur / maxBarRfr) * 100)));

  const tierLabel = (id: 'exempt' | 'reduced' | 'medium' | 'normal') => {
    if (id === 'exempt') return L('Exonéré (0 %)', 'Exempt (0%)', 'Befreit (0 %)', 'Exento (0 %)');
    if (id === 'reduced') return L('Réduit (4,3 %)', 'Reduced (4.3%)', 'Ermäßigt (4,3 %)', 'Reducido (4,3 %)');
    if (id === 'medium') return L('Médian (7,4 %)', 'Medium (7.4%)', 'Mittel (7,4 %)', 'Medio (7,4 %)');
    return L('Normal (9,1 %)', 'Normal (9.1%)', 'Normal (9,1 %)', 'Normal (9,1 %)');
  };
</script>

<div class="ret-shell">
  {#if usingProfile}
    <div class="ret-sync-banner">
      <span class="status-dot dot-green" aria-hidden="true"></span>
      <span>
        {L(
          'Pré-rempli localement depuis votre profil chiffré (salaire & situation familiale).',
          'Pre-filled locally from your encrypted profile (salary & household status).',
          'Lokal aus Ihrem verschlüsselten Profil vorausgefüllt.',
          'Pre-rellenado localmente desde tu perfil cifrado.',
        )}
      </span>
    </div>
  {/if}

  <div class="ret-presets" role="group" aria-label={L('Profils types', 'Preset profiles', 'Vorlagen', 'Perfiles tipo')}>
    {#each presets as p}
      <button type="button" class="ret-preset-btn" onclick={() => applyPreset(p)}>
        {p.label}
      </button>
    {/each}
  </div>

  <div class="ret-grid">
    <!-- Controls -->
    <section class="ret-controls" aria-label={L('Paramètres carrière & RFR', 'Career & RFR inputs', 'Karriere- & RFR-Daten', 'Parámetros carrera y RFR')}>
      <h2 class="ret-sec-title">
        {L('1. Carrière & liquidation', '1. Career & Retirement Age', '1. Karriere & Rentenalter', '1. Carrera y jubilación')}
      </h2>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Salaire Annuel Moyen (25 meilleures années)', '25-Year Best Average Salary (SAM)', 'Durchschnittsgehalt (25 beste Jahre)', 'Salario medio (25 mejores años)')}</span>
          <strong>{fmtEur(samEur, lang, 0)}</strong>
        </div>
        <input type="range" min="15000" max="140000" step="500" bind:value={samEur} />
        <div class="ret-field-hint">
          {L(`Plafond CNAV 2026 (PASS) : ${fmtEur(PASS_2026_EUR, lang, 0)} — au-delà, seul Agirc-Arrco cotise.`, `2026 CNAV ceiling (PASS): ${fmtEur(PASS_2026_EUR, lang, 0)} — above PASS, Agirc-Arrco takes over.`, `CNAV-Deckel 2026 (PASS): ${fmtEur(PASS_2026_EUR, lang, 0)}.`, `Techo CNAV 2026 (PASS): ${fmtEur(PASS_2026_EUR, lang, 0)}.`)}
        </div>
      </label>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Dernier salaire brut annuel', 'Final Gross Annual Salary', 'Letztes Jahresbruttogehalt', 'Último salario bruto anual')}</span>
          <strong>{fmtEur(lastSalaryGrossEur, lang, 0)}</strong>
        </div>
        <input type="range" min="18000" max="180000" step="1000" bind:value={lastSalaryGrossEur} />
      </label>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Trimestres validés', 'Validated Quarters', 'Validierte Quartale', 'Trimestres cotizados')}</span>
          <strong>{validatedQuarters} / 172</strong>
        </div>
        <input type="range" min="80" max="188" step="1" bind:value={validatedQuarters} />
        <div class="ret-field-hint">
          {#if res.missingQuartersForRate > 0}
            <span class="hint-warn">
              {L(
                `Décote : −${res.missingQuartersForRate} trim. → taux CNAV ${res.cnavRatePct.toFixed(2)} % (plancher 37,5 %).`,
                `Penalty (décote): −${res.missingQuartersForRate} qtrs → CNAV rate ${res.cnavRatePct.toFixed(2)}% (37.5% floor).`,
                `Abschlag: −${res.missingQuartersForRate} Q. → CNAV-Satz ${res.cnavRatePct.toFixed(2)} %.`,
                `Penalización: −${res.missingQuartersForRate} trim. → tasa CNAV ${res.cnavRatePct.toFixed(2)} %.`,
              )}
            </span>
          {:else if res.surcoteQuarters > 0}
            <span class="hint-ok">
              {L(
                `Taux plein 50 % + surcote +${(res.surcoteQuarters * 1.25).toFixed(2)} % (${res.surcoteQuarters} trim. après 64 ans).`,
                `Full 50% rate + ${(res.surcoteQuarters * 1.25).toFixed(2)}% surcote bonus (${res.surcoteQuarters} qtrs past 64).`,
                `Voller Satz 50 % + ${(res.surcoteQuarters * 1.25).toFixed(2)} % Zuschlag.`,
                `Tasa plena 50 % + ${(res.surcoteQuarters * 1.25).toFixed(2)} % bonificación.`,
              )}
            </span>
          {:else}
            <span class="hint-ok">
              {L('Taux plein CNAV 50,00 % atteint (172 trimestres ou 67 ans).', 'Full 50.00% CNAV rate reached (172 quarters or age 67).', 'Voller CNAV-Satz 50,00 % erreicht.', 'Tasa plena CNAV 50,00 % alcanzada.')}
            </span>
          {/if}
        </div>
      </label>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Âge de départ', 'Retirement Age', 'Renteneintrittsalter', 'Edad de jubilación')}</span>
          <strong>{retirementAge} {L('ans', 'yrs', 'J.', 'años')}</strong>
        </div>
        <input type="range" min="62" max="67" step="1" bind:value={retirementAge} />
      </label>

      <hr class="ret-sep" />

      <h2 class="ret-sec-title">
        {L('2. Falaise CSG Retraités (RFR N−2)', '2. CSG Pensioner Cliff (RFR N−2)', '2. CSG-Rentner-Klippe (RFR N−2)', '2. Acantilado CSG Jubilados (RFR N−2)')}
      </h2>

      <div class="ret-seg">
        <button type="button" class:active={household === 'single'} onclick={() => (household = 'single')}>
          {L('Personne seule (1 part)', 'Single (1 part)', 'Alleinstehend (1 Teil)', 'Soltero (1 parte)')}
        </button>
        <button type="button" class:active={household === 'couple'} onclick={() => (household = 'couple')}>
          {L('Couple (2 parts)', 'Couple (2 parts)', 'Paar (2 Teile)', 'Pareja (2 partes)')}
        </button>
      </div>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Revenu Fiscal de Référence (RFR)', 'Reference Tax Income (RFR)', 'Referenzeinkommen (RFR)', 'Renta Fiscal de Referencia (RFR)')}</span>
          <strong>{fmtEur(rfrEur, lang, 0)}</strong>
        </div>
        <input type="range" min="8000" max={household === 'couple' ? 60000 : 45000} step="100" bind:value={rfrEur} />
      </label>

      <hr class="ret-sep" />

      <h2 class="ret-sec-title">
        {L('3. Objectif d’épargne PER / PEA', '3. PER / PEA Savings Gap Plan', '3. PER / PEA Sparplan-Ziel', '3. Plan de ahorro PER / PEA')}
      </h2>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Années avant la retraite', 'Years Until Retirement', 'Jahre bis zur Rente', 'Años hasta jubilación')}</span>
          <strong>{yearsToRetirement} {L('ans', 'yrs', 'J.', 'años')}</strong>
        </div>
        <input type="range" min="1" max="40" step="1" bind:value={yearsToRetirement} />
      </label>

      <label class="ret-field">
        <div class="ret-field-head">
          <span>{L('Taux de remplacement visé', 'Target Replacement Rate', 'Ziel-Ersatzquote', 'Tasa de reemplazo objetivo')}</span>
          <strong>{targetReplacementPct} %</strong>
        </div>
        <input type="range" min="55" max="100" step="5" bind:value={targetReplacementPct} />
      </label>
    </section>

    <!-- Results Dashboard -->
    <section class="ret-results" aria-label={L('Résultats pension & CSG', 'Pension & CSG results', 'Renten- & CSG-Ergebnisse', 'Resultados pensión y CSG')}>
      <!-- Top KPIs -->
      <div class="ret-kpi-row">
        <div class="ret-kpi ret-kpi-primary">
          <div class="ret-kpi-label">{L('Pension nette mensuelle (avant IR)', 'Monthly Net Pension (Pre-IR)', 'Monatsrente netto (vor ESt)', 'Pensión neta mensual (antes IR)')}</div>
          <div class="ret-kpi-val">{fmtEur(res.totalMonthlyNetBeforeIr, lang, 0)}<span>/mois</span></div>
          <div class="ret-kpi-sub">
            {L(`Brut : ${fmtEur(res.totalMonthlyGross, lang, 0)}/mois · CSG/CRDS/CASA ${res.csgRatePct.toFixed(1)} %`, `Gross: ${fmtEur(res.totalMonthlyGross, lang, 0)}/mo · Social levies ${res.csgRatePct.toFixed(1)}%`, `Brutto: ${fmtEur(res.totalMonthlyGross, lang, 0)}/M · Abgaben ${res.csgRatePct.toFixed(1)} %`, `Bruto: ${fmtEur(res.totalMonthlyGross, lang, 0)}/mes · Cargas ${res.csgRatePct.toFixed(1)} %`)}
          </div>
        </div>

        <div class="ret-kpi">
          <div class="ret-kpi-label">{L('Taux de remplacement net', 'Net Replacement Rate', 'Netto-Ersatzquote', 'Tasa de reemplazo neta')}</div>
          <div class="ret-kpi-val" class:val-warn={res.replacementRatePct < 60} class:val-ok={res.replacementRatePct >= 70}>
            {res.replacementRatePct.toFixed(1)} %
          </div>
          <div class="ret-kpi-sub">
            {L(`Salaire actif net est. : ${fmtEur(res.activeMonthlyNetEst, lang, 0)}/mois`, `Est. active net salary: ${fmtEur(res.activeMonthlyNetEst, lang, 0)}/mo`, `Gesch. Aktiv-Netto: ${fmtEur(res.activeMonthlyNetEst, lang, 0)}/M`, `Salario neto est.: ${fmtEur(res.activeMonthlyNetEst, lang, 0)}/mes`)}
          </div>
        </div>

        <div class="ret-kpi">
          <div class="ret-kpi-label">{L('Base CNAV + Agirc-Arrco', 'CNAV Base + Agirc-Arrco', 'CNAV-Basis + Agirc-Arrco', 'Base CNAV + Agirc-Arrco')}</div>
          <div class="ret-kpi-val">{fmtEur(res.totalAnnualGross, lang, 0)}<span>/an</span></div>
          <div class="ret-kpi-sub">
            CNAV {fmtEur(res.cnavAnnualGross, lang, 0)} + AA {fmtEur(res.agircArrcoAnnualGross, lang, 0)}
          </div>
        </div>
      </div>

      <!-- 4-Tier CSG Retraités Cliff Visual -->
      <div class="ret-card">
        <div class="ret-card-head">
          <h3>{L('Les 4 paliers CSG Retraités 2026 (CSS Art. L136-8 III)', '2026 4-Tier Pensioner CSG Cliff (CSS Art. L136-8 III)', 'Die 4 CSG-Rentnerstufen 2026 (CSS Art. L136-8 III)', 'Los 4 tramos CSG Jubilados 2026 (CSS Art. L136-8 III)')}</h3>
          <span class="ret-badge">{tierLabel(res.csgTier.id)}</span>
        </div>

        <p class="ret-card-desc">
          {L(
            'Contrairement au barème de l’impôt sur le revenu, la CSG sur les retraites est un impôt à effet de seuil brutal : dépasser le plafond de RFR d’un seul euro fait basculer 100 % de la pension au taux supérieur.',
            'Unlike progressive income tax brackets, French pension CSG is a pure cliff tax: exceeding the RFR threshold by €1 applies the higher rate retroactively to 100% of your entire pension.',
            'Im Gegensatz zum progressiven Einkommensteuertarif wirkt die Renten-CSG als harte Klippe: 1 € über der Grenze erhöht den Satz für 100 % der gesamten Rente.',
            'A diferencia del IRPF progresivo, la CSG sobre pensiones actúa como un salto brusco: superar el umbral en 1 € eleva el tipo sobre el 100 % de la pensión.',
          )}
        </p>

        <div class="csg-bar-wrap">
          <div class="csg-tiers-bar">
            {#each CSG_RETRAITE_TIERS_2026 as t}
              <div
                class="csg-tier-seg"
                class:is-active={t.id === res.csgTier.id}
                data-tier={t.id}
              >
                <strong>{(t.rateBps / 100).toFixed(1)} %</strong>
                <span>
                  {#if Number.isFinite(household === 'couple' ? t.maxRfrCouple : t.maxRfrSingle)}
                    ≤ {fmtEur(household === 'couple' ? t.maxRfrCouple : t.maxRfrSingle, lang, 0)}
                  {:else}
                    &gt; {fmtEur(household === 'couple' ? 39885 : 26002, lang, 0)}
                  {/if}
                </span>
              </div>
            {/each}
          </div>
          <div class="csg-marker-track">
            <div class="csg-marker" style={`left: ${rfrMarkerPct}%;`}>
              <span class="csg-marker-dot"></span>
              <span class="csg-marker-label">RFR {fmtEur(rfrEur, lang, 0)}</span>
            </div>
          </div>
        </div>

        {#if res.distanceToNextCliffEur !== null && res.nextCliffThresholdEur !== null}
          <div class="ret-cliff-alert" class:is-danger={res.distanceToNextCliffEur <= 1500}>
            <strong>
              {res.distanceToNextCliffEur <= 1500
                ? L('Zone de danger CSG immédiate :', 'Immediate CSG Cliff Zone:', 'Akute CSG-Klippenzone:', 'Zona de peligro CSG:')
                : L('Distance à la prochaine falaise CSG :', 'Distance to Next CSG Cliff:', 'Abstand zur nächsten CSG-Klippe:', 'Distancia al próximo salto CSG:')}
            </strong>
            {L(
              `Il vous reste ${fmtEur(res.distanceToNextCliffEur, lang, 0)} de marge de RFR avant le seuil de ${fmtEur(res.nextCliffThresholdEur, lang, 0)}. Franchir ce seuil de +1 € déclenche une hausse immédiate de +${fmtEur(res.nextCliffJumpEur, lang, 0)}/an de prélèvements sociaux (soit un taux marginal instantané de ${(res.nextCliffJumpEur * 100).toLocaleString('fr-FR')} %).`,
              `You have ${fmtEur(res.distanceToNextCliffEur, lang, 0)} of RFR headroom before ${fmtEur(res.nextCliffThresholdEur, lang, 0)}. Crossing it by +€1 triggers an instant +${fmtEur(res.nextCliffJumpEur, lang, 0)}/yr social levy jump (${(res.nextCliffJumpEur * 100).toLocaleString('en-US')}% marginal rate on that single euro).`,
              `Sie haben ${fmtEur(res.distanceToNextCliffEur, lang, 0)} RFR-Puffer bis ${fmtEur(res.nextCliffThresholdEur, lang, 0)}. +1 € darüber löst sofort +${fmtEur(res.nextCliffJumpEur, lang, 0)}/Jahr aus.`,
              `Te quedan ${fmtEur(res.distanceToNextCliffEur, lang, 0)} de margen RFR antes de ${fmtEur(res.nextCliffThresholdEur, lang, 0)}. Superarlo por +1 € dispara +${fmtEur(res.nextCliffJumpEur, lang, 0)}/año.`,
            )}
          </div>
        {:else}
          <div class="ret-cliff-alert">
            <strong>{L('Tranche maximale (9,1 %) :', 'Top Tier (9.1%):', 'Höchststufe (9,1 %):', 'Tramo máximo (9,1 %):')}</strong>
            {L(
              `Vous subissez déjà le taux plein (8,3 % CSG + 0,5 % CRDS + 0,3 % CASA = ${fmtEur(res.annualSocialLevy, lang, 0)}/an). Une partie de la CSG (5,9 pts) reste déductible du revenu imposable N+1.`,
              `You are already in the maximum tier (8.3% CSG + 0.5% CRDS + 0.3% CASA = ${fmtEur(res.annualSocialLevy, lang, 0)}/yr). Note that 5.9 pts of CSG remain deductible from next year's taxable income.`,
              `Sie zahlen bereits den Höchstsatz (${fmtEur(res.annualSocialLevy, lang, 0)}/Jahr). 5,9 Punkte CSG sind im Folgejahr abzugsfähig.`,
              `Ya aplicas el tipo máximo (${fmtEur(res.annualSocialLevy, lang, 0)}/año). 5,9 puntos de CSG siguen siendo deducibles.`,
            )}
          </div>
        {/if}

        <div class="ret-proof-foot">
          <span>
            {L(
              'Preuves formelles vérifiées par noyau Lean 4 : csg_retraite_cliff_1_exact_774 (+774 €), cliff_2 (+620 €), cliff_3 (+510 €), cnav_max_basic_pension_2026_exact (24 030 €).',
              'Formally verified in Lean 4 kernel: csg_retraite_cliff_1_exact_774 (+€774), cliff_2 (+€620), cliff_3 (+€510), cnav_max_basic_pension_2026_exact (€24,030).',
              'Im Lean-4-Kernel formal bewiesen: +774 €, +620 €, +510 €, CNAV-Deckel 24.030 €.',
              'Verificado formalmente en Lean 4: +774 €, +620 €, +510 €, techo CNAV 24.030 €.',
            )}
          </span>
          <a href={localePath(lang, '/preuves')}>{L('Inspecter les preuves →', 'Inspect Lean proofs →', 'Beweise prüfen →', 'Ver pruebas →')}</a>
        </div>
      </div>

      <!-- PER / PEA Savings Gap Plan -->
      <div class="ret-card">
        <div class="ret-card-head">
          <h3>{L(`Plan PER / PEA pour atteindre ${targetReplacementPct} % de remplacement`, `PER / PEA Plan to Reach ${targetReplacementPct}% Replacement`, `PER / PEA Plan für ${targetReplacementPct} % Ersatzquote`, `Plan PER / PEA para alcanzar ${targetReplacementPct} % de reemplazo`)}</h3>
        </div>
        {#if res.monthlyGapEur > 0}
          <div class="ret-gap-grid">
            <div class="ret-gap-box">
              <span>{L('Manque à gagner mensuel', 'Monthly Income Gap', 'Monatliche Lücke', 'Brecha mensual')}</span>
              <strong>{fmtEur(res.monthlyGapEur, lang, 0)}/mois</strong>
            </div>
            <div class="ret-gap-box">
              <span>{L('Capital cible à la retraite (règle 4 %)', 'Target Capital at Retirement (4% rule)', 'Zielkapital (4-%-Regel)', 'Capital objetivo (regla 4 %)')}</span>
              <strong>{fmtEur(res.capitalNeededEur, lang, 0)}</strong>
            </div>
            <div class="ret-gap-box is-accent">
              <span>{L(`Effort d’épargne sur ${yearsToRetirement} ans (5 % réel)`, `Monthly Savings over ${yearsToRetirement} yrs (5% real)`, `Monatliche Sparrate (${yearsToRetirement} J., 5 %)`, `Ahorro mensual en ${yearsToRetirement} años (5 %)`)}</span>
              <strong>{fmtEur(res.monthlySavingsNeededEur, lang, 0)}/mois</strong>
            </div>
          </div>
          <p class="ret-card-desc" style="margin-top:12px;">
            {L(
              'Stratégie optimale : privilégiez le PEA (18,6 % prélèvements sociaux seuls après 5 ans, 0 % IR) si votre TMI est ≤ 11 %, et combinez PER (case 6NS, économie immédiate à 30 %–45 %) + PEA si votre TMI est ≥ 30 %.',
              'Optimal split: prioritize PEA (0% income tax after 5 years, 18.6% social levies only) if your marginal bracket is ≤ 11%, and combine PER (box 6NS, instant 30%–45% deduction) + PEA if your bracket is ≥ 30%.',
              'Optimal: PEA bei TMI ≤ 11 %, Kombination aus PER (Feld 6NS) + PEA ab TMI 30 %.',
              'Estrategia óptima: prioriza PEA si tu TMI ≤ 11 % y combina PER (casilla 6NS) + PEA a partir de TMI 30 %.',
            )}
          </p>
        {:else}
          <p class="ret-ok-msg">
            {L(
              `Votre pension nette estimée (${res.replacementRatePct.toFixed(1)} %) atteint ou dépasse déjà votre objectif de ${targetReplacementPct} %.`,
              `Your estimated net pension (${res.replacementRatePct.toFixed(1)}%) already meets or exceeds your ${targetReplacementPct}% target.`,
              `Ihre geschätzte Nettorente (${res.replacementRatePct.toFixed(1)} %) erreicht bereits Ihr Ziel von ${targetReplacementPct} %.`,
              `Tu pensión neta estimada (${res.replacementRatePct.toFixed(1)} %) ya alcanza tu objetivo del ${targetReplacementPct} %.`,
            )}
          </p>
        {/if}

        <div class="ret-links-row">
          <a href={localePath(lang, '/parcours')} class="btn btn-primary">
            {L('Comparer PEA vs PER vs Assurance-Vie sur 20 ans →', 'Compare PEA vs PER vs Life Insurance (20 yrs) →', 'PEA vs. PER vs. Lebensversicherung →', 'Comparar PEA vs PER vs Seguro de Vida →')}
          </a>
          <a href={localePath(lang, '/declaration-2042')} class="btn btn-ghost">
            {L('Optimiser ma case 6NS (PER) →', 'Optimize Box 6NS (PER) →', 'Feld 6NS (PER) optimieren →', 'Optimizar casilla 6NS (PER) →')}
          </a>
        </div>
      </div>
    </section>
  </div>
</div>

<style>
  .ret-shell { display: flex; flex-direction: column; gap: 16px; }
  .ret-sync-banner {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 14px; border-radius: var(--radius-sm);
    background: var(--glow-blue); border: 1px solid rgba(0, 0, 145, 0.18);
    font-size: 0.84rem; color: var(--text);
  }
  .ret-presets { display: flex; flex-wrap: wrap; gap: 8px; }
  .ret-preset-btn {
    padding: 7px 13px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--surface); color: var(--text-soft); font-size: 0.82rem; font-weight: 600;
    cursor: pointer; transition: all 0.14s ease;
  }
  .ret-preset-btn:hover { border-color: var(--blue); color: var(--blue); background: var(--glow-blue); }

  .ret-grid { display: grid; grid-template-columns: minmax(290px, 370px) minmax(0, 1fr); gap: 18px; align-items: start; }
  @media (max-width: 960px) { .ret-grid { grid-template-columns: 1fr; } }

  .ret-controls {
    padding: 20px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--surface); display: flex; flex-direction: column; gap: 14px;
  }
  .ret-sec-title { margin: 0; font-size: 0.96rem; font-weight: 700; color: var(--text); }
  .ret-sep { border: 0; border-top: 1px solid var(--border); margin: 4px 0; }
  .ret-field { display: flex; flex-direction: column; gap: 6px; }
  .ret-field-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 0.85rem; color: var(--text-soft); }
  .ret-field-head strong { font-family: var(--mono); font-size: 0.92rem; color: var(--text); }
  .ret-field-hint { font-size: 0.76rem; color: var(--muted); line-height: 1.45; }
  .hint-warn { color: var(--red); font-weight: 600; }
  .hint-ok { color: var(--green); font-weight: 600; }

  .ret-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .ret-seg button {
    padding: 8px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface-2); color: var(--text-soft); font-size: 0.82rem; font-weight: 600; cursor: pointer;
  }
  .ret-seg button.active { background: var(--blue-deep); border-color: var(--blue-deep); color: #fff; }

  .ret-results { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .ret-kpi-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 720px) { .ret-kpi-row { grid-template-columns: 1fr; } }
  .ret-kpi {
    padding: 16px 18px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--surface);
  }
  .ret-kpi-primary { border-color: rgba(0, 0, 145, 0.28); background: linear-gradient(180deg, var(--surface) 0%, var(--glow-blue) 100%); }
  .ret-kpi-label { font-size: 0.78rem; font-weight: 600; color: var(--text-soft); margin-bottom: 6px; }
  .ret-kpi-val { font-family: var(--serif); font-size: 1.75rem; font-weight: 700; color: var(--text); line-height: 1.1; }
  .ret-kpi-val span { font-size: 0.9rem; font-weight: 500; color: var(--muted); margin-left: 3px; }
  .ret-kpi-val.val-warn { color: var(--red); }
  .ret-kpi-val.val-ok { color: var(--green); }
  .ret-kpi-sub { font-size: 0.76rem; color: var(--muted); margin-top: 6px; line-height: 1.4; }

  .ret-card {
    padding: 20px; border: 1px solid var(--border); border-radius: var(--radius);
    background: var(--surface);
  }
  .ret-card-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .ret-card-head h3 { margin: 0; font-size: 1.04rem; }
  .ret-badge {
    padding: 4px 10px; border-radius: 999px; font-size: 0.76rem; font-weight: 700;
    background: var(--glow-blue); color: var(--blue); border: 1px solid rgba(0, 0, 145, 0.22);
  }
  .ret-card-desc { margin: 0 0 14px; font-size: 0.87rem; color: var(--text-soft); line-height: 1.55; }

  .csg-bar-wrap { margin: 14px 0 16px; }
  .csg-tiers-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  @media (max-width: 560px) { .csg-tiers-bar { grid-template-columns: repeat(2, 1fr); } }
  .csg-tier-seg {
    padding: 10px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface-2); display: flex; flex-direction: column; gap: 2px;
    transition: all 0.15s ease;
  }
  .csg-tier-seg strong { font-family: var(--mono); font-size: 0.95rem; color: var(--text); }
  .csg-tier-seg span { font-size: 0.74rem; color: var(--muted); }
  .csg-tier-seg.is-active { border-width: 2px; border-color: var(--blue); background: var(--glow-blue); }
  .csg-tier-seg.is-active[data-tier='exempt'] { border-color: var(--green); }
  .csg-tier-seg.is-active[data-tier='normal'] { border-color: var(--red); }

  .csg-marker-track { position: relative; height: 26px; margin-top: 8px; border-top: 2px dashed var(--border-hi); }
  .csg-marker { position: absolute; top: -6px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; }
  .csg-marker-dot { width: 10px; height: 10px; border-radius: 999px; background: var(--blue); border: 2px solid var(--surface); box-shadow: 0 0 0 2px var(--blue); }
  .csg-marker-label { font-family: var(--mono); font-size: 0.72rem; font-weight: 700; color: var(--blue); white-space: nowrap; margin-top: 2px; }

  .ret-cliff-alert {
    padding: 12px 14px; border-radius: var(--radius-sm);
    background: var(--surface-2); border-left: 3px solid var(--blue);
    font-size: 0.85rem; line-height: 1.5; color: var(--text);
  }
  .ret-cliff-alert.is-danger { border-left-color: var(--red); background: rgba(201, 25, 30, 0.06); }
  .ret-proof-foot {
    margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border);
    display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
    font-size: 0.76rem; color: var(--muted);
  }
  .ret-proof-foot a { font-weight: 600; color: var(--blue); text-decoration: none; }
  .ret-proof-foot a:hover { text-decoration: underline; }

  .ret-gap-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  @media (max-width: 680px) { .ret-gap-grid { grid-template-columns: 1fr; } }
  .ret-gap-box {
    padding: 12px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border);
    background: var(--surface-2); display: flex; flex-direction: column; gap: 4px;
  }
  .ret-gap-box span { font-size: 0.76rem; color: var(--text-soft); }
  .ret-gap-box strong { font-family: var(--mono); font-size: 1.15rem; color: var(--text); }
  .ret-gap-box.is-accent { border-color: var(--blue); background: var(--glow-blue); }
  .ret-gap-box.is-accent strong { color: var(--blue); }
  .ret-ok-msg { margin: 0 0 12px; color: var(--green); font-weight: 600; font-size: 0.9rem; }
  .ret-links-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
</style>
