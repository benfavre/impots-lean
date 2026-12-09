<script lang="ts">
  import { fmtEur, localePath, type Locale } from '../i18n/translations';
  import { calcSalaireBrutNet2026, type SitIR } from '../lib/tax2026';
  import { getUnlockedProfile, updateSessionProfile } from '../lib/profileStore';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let grossMonthly = $state<number>(3600);
  let isCadre = $state<boolean>(true);
  let effectif50 = $state<boolean>(true);
  let sit = $state<SitIR>('celib');
  let rawPaste = $state<string>('');
  let pasteNotice = $state<string>('');
  let syncNotice = $state<string>('');

  const PASS_MO = 4005; // 48,060 € / 12 (2026 PASS)

  let res = $derived.by(() => {
    const grossAnnual = Math.max(0, Math.round(grossMonthly * 12));
    const exact = calcSalaireBrutNet2026(grossAnnual, isCadre, effectif50, sit);

    // Line-by-line monthly payslip decomposition (2026 statutory rates)
    const t1 = Math.min(grossMonthly, PASS_MO);
    const t2 = Math.max(0, grossMonthly - PASS_MO);
    const assietteCsg = grossMonthly * 0.9825;

    const vieillessePlaf = Math.round(t1 * 0.069);
    const vieillesseDeplaf = Math.round(grossMonthly * 0.004);
    const agircArrco = Math.round(t1 * 0.0401 + t2 * 0.0972); // T1 3.15%+0.86% CEG, T2 8.64%+1.08%
    const apecPrevoyance = isCadre ? Math.round(grossMonthly * 0.015) : 0;
    const csgDed = Math.round(assietteCsg * 0.068);
    const csgCrdsNonDed = Math.round(assietteCsg * 0.029);

    const empSsMo = Math.round(exact.chargesSalEuros / 12);
    const erSsMo = Math.round(exact.chargesPatNetEuros / 12);
    const rgduMo = Math.round(exact.rgduReductionEuros / 12);
    const netAvantIrMo = Math.round(exact.netAvantIREuros / 12);
    const netImposableMo = netAvantIrMo + csgCrdsNonDed;
    const pasMo = Math.round(exact.irEuros / 12);
    const netAPayerMo = Math.round(exact.netMensuelApresIR);
    const superbrutMo = Math.round(exact.superbrutEuros / 12);
    const pasRatePct = netImposableMo > 0 ? (pasMo / netImposableMo) * 100 : 0;

    return {
      grossAnnual,
      exact,
      vieillessePlaf,
      vieillesseDeplaf,
      agircArrco,
      apecPrevoyance,
      csgDed,
      csgCrdsNonDed,
      empSsMo,
      erSsMo,
      rgduMo,
      netAvantIrMo,
      netImposableMo,
      pasMo,
      netAPayerMo,
      superbrutMo,
      pasRatePct,
    };
  });

  function parsePayslipText() {
    const txt = rawPaste.replace(/\u00a0|\u202f/g, ' ');
    const brutMatch = txt.match(/(?:salaire\s+brut|total\s+brut|brut\s+mensuel)[^0-9]{0,25}([0-9][0-9\s]{1,7}(?:[.,][0-9]{2})?)/i);
    if (brutMatch) {
      const val = parseFloat(brutMatch[1].replace(/\s+/g, '').replace(',', '.'));
      if (!Number.isNaN(val) && val >= 500 && val <= 100000) {
        grossMonthly = Math.round(val);
        pasteNotice = L(
          `✓ Salaire brut détecté localement : ${fmtEur(grossMonthly, lang, 0)}/mois (0 octet envoyé)`,
          `✓ Gross salary parsed locally: ${fmtEur(grossMonthly, lang, 0)}/mo (0 bytes sent)`,
          `✓ Bruttogehalt lokal erkannt: ${fmtEur(grossMonthly, lang, 0)}/M.`,
          `✓ Salario bruto detectado localmente: ${fmtEur(grossMonthly, lang, 0)}/m`,
        );
        return;
      }
    }
    pasteNotice = L(
      'Astuce : copiez une ligne contenant « Salaire brut 3 600,00 » ou ajustez directement le curseur ci-dessous.',
      'Tip: paste text containing "Salaire brut 3 600,00" or adjust the slider directly below.',
      'Tipp: Fügen Sie Text mit „Salaire brut 3 600,00“ ein oder nutzen Sie den Regler.',
      'Consejo: pega una línea con «Salaire brut 3 600,00» o usa el deslizador.',
    );
  }

  function pushToProfile() {
    const p = getUnlockedProfile();
    if (p) {
      updateSessionProfile({
        ...p,
        salaireBrutAnnuel: res.grossAnnual,
        estCadre: isCadre,
        effectif50Plus: effectif50,
        sitIR: sit,
      });
      syncNotice = L(
        '✓ Profil PQ mis à jour en RAM !',
        '✓ PQ Profile updated in RAM!',
        '✓ PQ-Profil im RAM aktualisiert!',
        '✓ ¡Perfil PQ actualizado en RAM!',
      );
      setTimeout(() => (syncNotice = ''), 3200);
    } else {
      window.location.href = localePath(lang, '/cockpit');
    }
  }
</script>

<div class="px-wrap">
  <!-- Input Controls + Zero-Server Local Text Parser -->
  <section class="px-panel">
    <div class="px-top-grid">
      <label class="px-field">
        <span>{L('Salaire brut mensuel', 'Monthly Gross Salary', 'Monatsbrutto', 'Salario bruto mensual')}: <strong>{fmtEur(grossMonthly, lang, 0)}</strong> ({fmtEur(res.grossAnnual, lang, 0)}/{L('an', 'yr', 'J.', 'año')})</span>
        <div class="px-range">
          <input type="range" min="1823" max="15000" step="50" bind:value={grossMonthly} />
          <input type="number" min="1000" max="50000" step="50" bind:value={grossMonthly} aria-label="Monthly gross salary EUR" />
        </div>
        <div class="px-presets">
          {#each [1823, 2850, 3600, 5000, 8333] as m}
            <button type="button" class="pill {grossMonthly === m ? 'active' : ''}" onclick={() => (grossMonthly = m)}>
              {m === 1823 ? 'SMIC (1 823 €)' : `${m} €/m`}
            </button>
          {/each}
        </div>
      </label>

      <div class="px-options">
        <div class="px-pills">
          <button type="button" class="pill {isCadre ? 'active' : ''}" onclick={() => (isCadre = true)}>
            {L('Statut Cadre', 'Executive (Cadre)', 'Führungskraft (Cadre)', 'Directivo (Cadre)')}
          </button>
          <button type="button" class="pill {!isCadre ? 'active' : ''}" onclick={() => (isCadre = false)}>
            {L('Non-Cadre', 'Non-Cadre', 'Nicht-Cadre', 'No-Cadre')}
          </button>
          <button type="button" class="pill {effectif50 ? 'active' : ''}" onclick={() => (effectif50 = !effectif50)}>
            {effectif50 ? L('Entreprise ≥ 50 sal.', 'Firm ≥ 50 staff', 'Firma ≥ 50 MA', 'Empresa ≥ 50 emp.') : L('PME < 50 sal.', 'SME < 50 staff', 'KMU < 50 MA', 'PYME < 50 emp.')}
          </button>
        </div>

        <label class="px-sit">
          <span>{L('Foyer (taux PAS)', 'Household (PAS rate)', 'Haushalt (PAS-Satz)', 'Hogar (tipo PAS)')}</span>
          <select bind:value={sit}>
            <option value="celib">{L('Célibataire (1 part)', 'Single (1 share)', 'Alleinstehend (1 Teil)', 'Soltero (1 parte)')}</option>
            <option value="couple">{L('Couple marié / pacsé (2 parts)', 'Couple (2 shares)', 'Paar (2 Teile)', 'Pareja (2 partes)')}</option>
            <option value="couple2">{L('Couple + 2 enfants (3 parts)', 'Couple + 2 kids (3 shares)', 'Paar + 2 Kinder (3 Teile)', 'Pareja + 2 hijos (3 partes)')}</option>
          </select>
        </label>
      </div>
    </div>

    <details class="px-paste">
      <summary>{L('Coller du texte de votre bulletin PDF (analyse 100 % locale en RAM)', 'Paste text from your PDF payslip (100% local RAM parsing)', 'Text aus PDF-Gehaltsabrechnung einfügen (100 % lokal)', 'Pegar texto de tu nómina PDF (100 % local en RAM)')}</summary>
      <div class="px-paste-body">
        <textarea rows="2" bind:value={rawPaste} placeholder="Ex: Salaire brut : 3 850,00 € · Net imposable : 3 092,40 €"></textarea>
        <div class="px-paste-actions">
          <button type="button" class="btn btn-ghost" onclick={parsePayslipText}>
            {L('Extraire localement', 'Parse locally', 'Lokal auslesen', 'Extraer localmente')}
          </button>
          {#if pasteNotice}<span class="px-notice">{pasteNotice}</span>{/if}
        </div>
      </div>
    </details>
  </section>

  <!-- Visual Annotated French Bulletin de Paie -->
  <section class="px-panel">
    <div class="px-slip-head">
      <div>
        <span class="px-badge-blue">BULLETIN DE PAIE 2026 · CSS L241-13 + CGI Art. 197</span>
        <h2>{L('Radiographie ligne par ligne de votre fiche de paie', 'Line-by-Line French Payslip X-Ray', 'Zeile-für-Zeile-Analyse Ihrer Gehaltsabrechnung', 'Radiografía línea por línea de tu nómina francesa')}</h2>
      </div>
      <div class="px-slip-actions">
        <button type="button" class="btn btn-primary" onclick={pushToProfile}>
          {syncNotice || L('Importer dans Mon Cockpit 2026 →', 'Send to My 2026 Cockpit →', 'In mein Cockpit übernehmen →', 'Enviar a Mi Cockpit 2026 →')}
        </button>
      </div>
    </div>

    <div class="px-kpis">
      <div class="px-kpi">
        <span>1. {L('Coût Employeur (Superbrut)', 'Total Employer Cost', 'Arbeitgeberkosten', 'Coste Empleador')}</span>
        <strong>{fmtEur(res.superbrutMo, lang, 0)}/m</strong>
        <em>{L('Cotis. pat.', 'Er. SS')} {fmtEur(res.erSsMo, lang, 0)}{res.rgduMo > 0 ? ` (−${fmtEur(res.rgduMo, lang, 0)} RGDU)` : ''}</em>
      </div>
      <div class="px-kpi">
        <span>2. {L('Salaire Brut Mensuel', 'Monthly Gross Salary', 'Monatsbrutto', 'Salario Bruto')}</span>
        <strong>{fmtEur(grossMonthly, lang, 0)}/m</strong>
        <em>{L('Charges sal.', 'Emp. SS')} −{fmtEur(res.empSsMo, lang, 0)}/m</em>
      </div>
      <div class="px-kpi">
        <span>3. {L('Net Imposable (DGFiP)', 'Taxable Net (DGFiP)', 'Steuerpflichtiges Netto', 'Neto Imponible')}</span>
        <strong style="color:var(--blue);">{fmtEur(res.netImposableMo, lang, 0)}/m</strong>
        <em>PAS ({res.pasRatePct.toFixed(1)}&#8239;%) : −{fmtEur(res.pasMo, lang, 0)}/m</em>
      </div>
      <div class="px-kpi is-green">
        <span>4. {L('Net à payer en banque', 'Take-Home Paid to Bank', 'Auszahlung aufs Konto', 'Neto a cobrar en banco')}</span>
        <strong class="is-good">{fmtEur(res.netAPayerMo, lang, 0)}/m</strong>
        <em>{((res.netAPayerMo / Math.max(1, res.superbrutMo)) * 100).toFixed(1)}&#8239;% {L('du superbrut', 'of employer cost', 'der AG-Kosten', 'del coste total')}</em>
      </div>
    </div>

    <div class="table-wrap" style="margin-top:14px;">
      <table>
        <thead>
          <tr>
            <th>{L('Ligne du bulletin de paie', 'Payslip Line Item', 'Posten', 'Concepto de nómina')}</th>
            <th class="num">{L('Montant / mois', 'Amount / mo', 'Betrag / M.', 'Importe / mes')}</th>
            <th>{L('Explication fiscale & sociale 2026', '2026 Tax & Social Explanation', 'Erläuterung 2026', 'Explicación fiscal 2026')}</th>
          </tr>
        </thead>
        <tbody>
          <tr class="is-bold-row">
            <td><strong>{L('Salaire Brut Mensuel', 'Gross Monthly Salary', 'Bruttogehalt', 'Salario Bruto Mensual')}</strong></td>
            <td class="num"><strong>{fmtEur(grossMonthly, lang, 0)}</strong></td>
            <td>{L('Base contractuelle avant cotisations salariales et patronales.', 'Contractual base before employee & employer contributions.', 'Vertragliches Brutto vor Sozialabgaben.', 'Base contractual antes de cotizaciones.')}</td>
          </tr>
          <tr>
            <td>{L('Retraite Sécurité sociale (plafonnée 6,90 % + déplaf. 0,40 %)', 'State Pension SS (6.90% capped + 0.40% uncapped)', 'Gesetzliche Rente (6,90 % + 0,40 %)', 'Pensión Seguridad Social (6,90 % + 0,40 %)')}</td>
            <td class="num is-alert">−{fmtEur(res.vieillessePlaf + res.vieillesseDeplaf, lang, 0)}</td>
            <td>{L('Valide vos trimestres CNAV (plafond PASS 2026 = 4 005 €/mois).', 'Builds CNAV pension quarters (2026 PASS cap €4,005/mo).', 'Erwirbt CNAV-Rentenquartale (PASS 4.005 €/M.).', 'Cotiza trimestres CNAV (tope PASS 4.005 €/m).')}</td>
          </tr>
          <tr>
            <td>{L('Retraite complémentaire Agirc-Arrco (T1/T2)', 'Agirc-Arrco Complementary Pension (T1/T2)', 'Zusatzrente Agirc-Arrco', 'Pensión complementaria Agirc-Arrco')}</td>
            <td class="num is-alert">−{fmtEur(res.agircArrco, lang, 0)}</td>
            <td>{L('Génère des points retraite (T1 ≤ 4 005 €, T2 au-delà).', 'Accrues Agirc-Arrco pension points.', 'Erzeugt Agirc-Arrco-Rentenpunkte.', 'Genera puntos de pensión complementaria.')}</td>
          </tr>
          <tr>
            <td>{L('CSG déductible (6,80 % sur 98,25 % du brut)', 'Deductible CSG (6.80% on 98.25% gross)', 'Abzugsfähige CSG (6,80 %)', 'CSG deducible (6,80 %)')}</td>
            <td class="num is-alert">−{fmtEur(res.csgDed, lang, 0)}</td>
            <td>{L('Déduite du revenu imposable (ne paie pas d’IR).', 'Deducted before income tax (exempt from IR).', 'Vom steuerpflichtigen Einkommen abgezogen.', 'Deducida de la base del IR.')}</td>
          </tr>
          <tr class="is-highlight-row">
            <td><strong>{L('CSG / CRDS NON déductible (2,90 %)', 'NON-Deductible CSG / CRDS (2.90%)', 'NICHT abzugsfähige CSG/CRDS (2,90 %)', 'CSG / CRDS NO deducible (2,90 %)')}</strong></td>
            <td class="num is-alert"><strong>−{fmtEur(res.csgCrdsNonDed, lang, 0)}</strong></td>
            <td>
              {L(
                'Prélevée sur votre salaire MAIS réintégrée dans votre Net Imposable : c’est pourquoi votre Net Imposable est toujours supérieur à votre Net avant impôt !',
                'Deducted from your paycheck BUT added back to taxable income — that is why Net Imposable is always higher than Net Before Tax!',
                'Vom Gehalt abgezogen, aber im steuerpflichtigen Netto enthalten!',
                'Se descuenta de tu nómina pero se suma al Neto Imponible (pagas IR sobre ella).',
              )}
            </td>
          </tr>
          <tr class="is-bold-row">
            <td><strong>{L('Net à payer avant impôt (≈ Montant Net Social)', 'Net Before Income Tax', 'Netto vor Einkommensteuer', 'Neto antes de IR')}</strong></td>
            <td class="num"><strong>{fmtEur(res.netAvantIrMo, lang, 0)}</strong></td>
            <td>{L('Sert de référence (Montant Net Social) pour la Prime d’activité et le RSA.', 'Reference figure (Montant Net Social) for CAF benefits.', 'Referenzwert für CAF-Leistungen.', 'Referencia para ayudas CAF.')}</td>
          </tr>
          <tr>
            <td>{L('Prélèvement à la source (PAS — IR 2026)', 'Income Tax Withholding (PAS — 2026 IR)', 'Quellensteuer (PAS — ESt 2026)', 'Retención en origen (PAS — IR 2026)')}</td>
            <td class="num is-alert">−{fmtEur(res.pasMo, lang, 0)}</td>
            <td>{L(`Taux estimé ${res.pasRatePct.toFixed(1)} % sur Net Imposable (${fmtEur(res.netImposableMo, lang, 0)}/m), noyau Lean 4 CGI 197.`, `Estimated ${res.pasRatePct.toFixed(1)}% rate on Taxable Net (${fmtEur(res.netImposableMo, lang, 0)}/mo), Lean 4 verified.`, `Geschätzter Satz ${res.pasRatePct.toFixed(1)} % auf steuerpflichtiges Netto.`, `Tipo estimado ${res.pasRatePct.toFixed(1)} % sobre neto imponible.`)}</td>
          </tr>
          <tr class="is-final-row">
            <td><strong>{L('NET À PAYER EN BANQUE', 'FINAL NET PAID TO BANK', 'NETTO-AUSZAHLUNG', 'NETO A COBRAR EN BANCO')}</strong></td>
            <td class="num is-good"><strong>{fmtEur(res.netAPayerMo, lang, 0)}/m</strong></td>
            <td><strong>{fmtEur(Math.round(res.exact.netApresIREuros), lang, 0)}/{L('an net', 'yr net', 'Jahr netto', 'año neto')}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</div>

<style>
  .px-wrap { display: flex; flex-direction: column; gap: 18px; }
  .px-panel {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .px-top-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  @media (max-width: 820px) { .px-top-grid { grid-template-columns: 1fr; } }

  .px-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.84rem; color: var(--text-soft); }
  .px-field strong { color: var(--blue); font-family: var(--mono); }
  .px-range { display: flex; align-items: center; gap: 8px; }
  .px-range input[type='range'] { flex: 1; accent-color: var(--blue); }
  .px-range input[type='number'] {
    width: 100px;
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-weight: 600;
  }
  .px-presets,
  .px-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }

  .px-options { display: flex; flex-direction: column; gap: 10px; }
  .px-sit { display: flex; flex-direction: column; gap: 5px; font-size: 0.8rem; color: var(--text-soft); }
  .px-sit select {
    padding: 7px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-size: 0.84rem;
  }

  .px-paste { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 0.82rem; }
  .px-paste summary { cursor: pointer; font-weight: 600; color: var(--blue); }
  .px-paste-body { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
  .px-paste textarea {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text);
    font-family: var(--mono);
    font-size: 0.78rem;
  }
  .px-paste-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .px-notice { font-family: var(--mono); font-size: 0.76rem; color: var(--green); font-weight: 600; }

  .px-slip-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
  }
  .px-badge-blue {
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
  .px-slip-head h2 { margin: 0; font-size: 1.22rem; }

  .px-kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
    gap: 10px;
  }
  .px-kpi {
    padding: 13px 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }
  .px-kpi.is-green { border-color: rgba(15, 107, 75, 0.35); background: rgba(15, 107, 75, 0.04); }
  .px-kpi span { display: block; font-size: 0.73rem; color: var(--muted); margin-bottom: 4px; }
  .px-kpi strong { display: block; font-family: var(--serif); font-size: 1.4rem; color: var(--text); }
  .px-kpi em { display: block; font-style: normal; font-size: 0.72rem; color: var(--text-soft); margin-top: 4px; }

  tr.is-bold-row { background: var(--surface-2); }
  tr.is-highlight-row { background: rgba(201, 25, 30, 0.04); }
  tr.is-final-row { background: rgba(15, 107, 75, 0.08); }
  .is-good { color: var(--green) !important; }
  .is-alert { color: var(--red) !important; }
</style>
