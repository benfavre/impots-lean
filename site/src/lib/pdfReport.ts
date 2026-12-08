/**
 * 100% Client-Side PDF 1.4 Generator & A4 Print Dossier Builder (zero server, zero dependencies).
 * Produces:
 *  1. Direct downloadable binary .pdf (`generateFiscalReportPdfBytes` / `downloadFiscalDossierPdf`)
 *  2. Crisp A4 `@media print` HTML + inline vector SVG dossier (`printFiscalDossier`)
 */

import { calcIR2026, calcSalaireBrutNet2026, calcNichesFiscales2026, calcPFU2026, calcPER2026 } from './tax2026';
import { computeEstateAndSuccession, computeTaxOptimizations } from './wealthOptimizer';
import { computeClaimableAides2026 } from './aides2026';
import type { FiscalProfile2026 } from './profileStore';
import type { PQVaultRecord } from './pqVault';
import { fmtEur, type Locale } from '../i18n/translations';

export interface DossierOptions {
  profile: FiscalProfile2026;
  vault: PQVaultRecord | null;
  lang: Locale;
  /** Optional raw unkernel.dev machine log excerpt to include in printed report */
  machineLog?: string;
}

/**
 * Encodes UTF-8 French/European text into PDF WinAnsi (CP1252) octal-escaped literal string.
 * Handles €, é, è, ê, à, ç, ô, û, î, œ, —, ·, etc. cleanly in standard Helvetica PDF fonts.
 */
function pdfEscapeWinAnsi(input: string): string {
  const cp1252Special: Record<number, number> = {
    0x20ac: 0x80, // €
    0x2018: 0x91, // ‘
    0x2019: 0x92, // ’
    0x201c: 0x93, // “
    0x201d: 0x94, // ”
    0x2022: 0x95, // •
    0x2013: 0x96, // –
    0x2014: 0x97, // —
    0x0153: 0x9c, // œ
    0x0152: 0x8c, // Œ
    0x202f: 0x20, // narrow NBSP -> space
    0x00a0: 0x20, // NBSP -> space
    0x2212: 0x2d, // minus sign -> hyphen
    0x2192: 0x3e, // → -> >
    0x00d7: 0xd7, // ×
  };
  let out = '';
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 32;
    if (code === 0x28 || code === 0x29 || code === 0x5c) {
      out += '\\' + ch;
    } else if (code >= 32 && code <= 126) {
      out += ch;
    } else if (cp1252Special[code] !== undefined) {
      const b = cp1252Special[code];
      out += b >= 32 && b <= 126 ? String.fromCharCode(b) : '\\' + b.toString(8).padStart(3, '0');
    } else if (code >= 0xa1 && code <= 0xff) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += ' ';
    }
  }
  return out;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fmtPlainEur(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ')} €`;
}

/**
 * Generates a valid multi-page binary PDF 1.4 (`Uint8Array`) entirely client-side with A4 geometry,
 * tricolor header, vector KPI boxes, horizontal vector breakdown bars, and full tables.
 */
export function generateFiscalReportPdfBytes(opts: DossierOptions): Uint8Array {
  const { profile: p, vault } = opts;
  const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
  const ir = calcIR2026(Math.round(sal.netAvantIREuros), p.sitIR, p.domIR, p.fraisPro10);
  const niches = calcNichesFiscales2026(
    p.depensesEmploiDomicile, p.nbEnfantsCharge, p.depensesGardeEnfant,
    p.nbEnfantsMoins6Ans, p.autresNichesPlafonnees, p.donColuche, p.donInteretGeneral,
    ir.rni, p.plafondOutreMerSofica,
  );
  const pfu = calcPFU2026(p.dividendesBruts, p.tmiEstime);
  const per = calcPER2026(p.perRevenuProN1 || p.salaireBrutAnnuel, p.perVersement, p.perReport3Ans, p.tmiEstime, Math.max(0, p.tmiEstime - 11));
  const estate = computeEstateAndSuccession(p);
  const opt = computeTaxOptimizations(p);
  const aides = computeClaimableAides2026(p);
  const irNet = Math.max(0, ir.totalCents / 100 - niches.totalRetenuEuros);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fp = vault?.publicKeys.fingerprintHex.slice(0, 16) || 'session-locale';

  // A4: 595 x 842 pt
  const W = 595;
  const H = 842;
  const M = 42;
  const contentW = W - M * 2;
  const pages: string[][] = [];
  let cmds: string[] = [];
  let y = H - 42;

  function newPage(isFirst = false) {
    if (cmds.length) pages.push(cmds);
    cmds = [];
    // Tricolor top bar
    const third = W / 3;
    cmds.push(`0 0 0.57 rg 0 ${H - 4} ${third.toFixed(1)} 4 re f`);
    cmds.push(`0.95 0.96 0.98 rg ${third.toFixed(1)} ${H - 4} ${third.toFixed(1)} 4 re f`);
    cmds.push(`0.88 0 0.06 rg ${(third * 2).toFixed(1)} ${H - 4} ${third.toFixed(1)} 4 re f`);
    y = H - 38;
    if (isFirst) {
      drawText('impots.dev', M, y, 11, 'F2', '0 0 0.57');
      drawText(`DOSSIER FISCAL, PATRIMONIAL & AIDES 2026  |  ${dateStr}`, W - M, y, 8.5, 'F1', '0.4 0.45 0.52', 'right');
      y -= 24;
      drawText(p.label || 'Mon profil fiscal 2026', M, y, 18, 'F2', '0.06 0.09 0.16');
      y -= 15;
      drawText(`Calcul 100 % local (noyau Lean 4.33.1 · 0 octet serveur) · Empreinte PQ : ${fp}`, M, y, 8.5, 'F1', '0.42 0.47 0.55');
      y -= 10;
      cmds.push(`0.85 0.88 0.92 RG 0.8 w ${M} ${y} m ${W - M} ${y} l S`);
      y -= 18;
    } else {
      drawText(`impots.dev  ·  ${p.label || 'Profil 2026'}  (suite)`, M, y, 8.5, 'F1', '0.45 0.5 0.58');
      y -= 10;
      cmds.push(`0.88 0.90 0.94 RG 0.5 w ${M} ${y} m ${W - M} ${y} l S`);
      y -= 18;
    }
  }

  function ensureSpace(need: number) {
    if (y - need < 54) newPage(false);
  }

  function drawText(
    txt: string,
    x: number,
    yy: number,
    size: number,
    font: 'F1' | 'F2' | 'F3' = 'F1',
    rgb = '0.08 0.11 0.18',
    align: 'left' | 'right' = 'left',
  ) {
    const escaped = pdfEscapeWinAnsi(txt);
    let drawX = x;
    if (align === 'right') {
      const approxW = txt.length * size * 0.5;
      drawX = Math.max(M, x - approxW);
    }
    cmds.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${drawX.toFixed(1)} ${yy.toFixed(1)} Tm (${escaped}) Tj ET`);
  }

  function drawSectionTitle(title: string) {
    ensureSpace(34);
    y -= 6;
    cmds.push(`0 0 0.57 rg ${M} ${y - 2} 3 13 re f`);
    drawText(title, M + 9, y, 11.5, 'F2', '0.06 0.09 0.16');
    y -= 16;
  }

  function drawKpiRow(items: { lbl: string; val: string; rgb?: string }[]) {
    ensureSpace(50);
    const gap = 8;
    const boxW = (contentW - gap * (items.length - 1)) / items.length;
    const boxH = 42;
    items.forEach((it, idx) => {
      const x = M + idx * (boxW + gap);
      cmds.push(`0.97 0.98 0.99 rg 0.86 0.89 0.93 RG 0.6 w ${x.toFixed(1)} ${(y - boxH).toFixed(1)} ${boxW.toFixed(1)} ${boxH} re B`);
      drawText(it.val, x + 8, y - 18, 12, 'F2', it.rgb || '0.06 0.09 0.16');
      drawText(it.lbl, x + 8, y - 32, 7.5, 'F1', '0.42 0.47 0.55');
    });
    y -= boxH + 14;
  }

  function drawBarRow(label: string, valText: string, pct: number, rgb: string) {
    ensureSpace(24);
    drawText(label, M, y, 8.5, 'F1', '0.18 0.22 0.30');
    drawText(valText, W - M, y, 8.5, 'F2', '0.08 0.11 0.18', 'right');
    y -= 8;
    const clamped = Math.max(2, Math.min(100, pct));
    cmds.push(`0.93 0.95 0.97 rg ${M} ${y} ${contentW.toFixed(1)} 5 re f`);
    cmds.push(`${rgb} rg ${M} ${y} ${((contentW * clamped) / 100).toFixed(1)} 5 re f`);
    y -= 12;
  }

  function drawKeyValueRow(left: string, right: string) {
    ensureSpace(15);
    drawText(left, M + 4, y, 8.5, 'F1', '0.22 0.27 0.35');
    drawText(right, W - M - 4, y, 8.5, 'F2', '0.08 0.11 0.18', 'right');
    y -= 13;
  }

  // ---- PAGE 1 ----
  newPage(true);

  drawSectionTitle('1. Synthèse Revenus, Impôt sur le Revenu & Cotisations 2026');
  drawKpiRow([
    { lbl: 'Net mensuel après IR', val: fmtPlainEur(sal.netMensuelApresIR), rgb: '0.02 0.59 0.41' },
    { lbl: 'IR net après niches', val: fmtPlainEur(irNet) },
    { lbl: 'Superbrut employeur', val: fmtPlainEur(sal.superbrutEuros), rgb: sal.above3Smic ? '0.88 0 0.06' : undefined },
    { lbl: 'Coin fiscal total', val: `${sal.coinFiscalPct.toFixed(1)} %` },
  ]);

  drawKeyValueRow(`Salaire brut annuel (${p.estCadre ? 'Cadre' : 'Non-cadre'})`, fmtPlainEur(p.salaireBrutAnnuel));
  drawKeyValueRow(`Réduction employeur RGDU 2026 (CSS L241-13)`, sal.above3Smic ? '0 € (seuil 3xSMIC franchi)' : fmtPlainEur(sal.rgduReductionEuros));
  drawKeyValueRow(`RNI imposable (${ir.parts} part${ir.parts > 1 ? 's' : ''})  ·  Niches retenues`, `${fmtPlainEur(ir.rni)}  /  -${fmtPlainEur(niches.totalRetenuEuros)}`);
  drawKeyValueRow(`Dividendes (${fmtPlainEur(p.dividendesBruts)})  ·  Option optimale`, `${pfu.winnerIsBar ? 'Barème' : 'PFU 31,4 %'} (${fmtPlainEur(Math.min(pfu.pfuTotal, pfu.baremeTotal))})`);
  drawKeyValueRow(`Plafond PER 2026 (PASS 48 060 €)  ·  Économie IR`, `${fmtPlainEur(per.plafondTotal)}  /  -${fmtPlainEur(per.economieEntree)}`);
  y -= 6;

  drawSectionTitle('2. Patrimoine, Biens, Assurances-Vie & Droits de Succession 2026');
  drawKpiRow([
    { lbl: 'Patrimoine net total', val: fmtPlainEur(estate.patrimoineNetTotal) },
    { lbl: 'Assiette IFI (RP -30 %)', val: fmtPlainEur(estate.assietteIFI) },
    { lbl: 'Droits de succession', val: fmtPlainEur(estate.droitsSuccessionTotal), rgb: estate.droitsSuccessionTotal > 0 ? '0.88 0 0.06' : '0.02 0.59 0.41' },
    { lbl: `Gain Art. 669 (NP ${estate.demembrementNpPct}%)`, val: `-${fmtPlainEur(estate.economieDemembrement)}`, rgb: '0.02 0.59 0.41' },
  ]);

  const maxEstTax = Math.max(1, estate.droitsSuccessionTotal, estate.droitsAvecDemembrement);
  drawBarRow('Succession sans préparation (CGI Art. 777/779 + AV 990 I)', fmtPlainEur(estate.droitsSuccessionTotal), (estate.droitsSuccessionTotal / maxEstTax) * 100, estate.droitsSuccessionTotal > 0 ? '0.88 0 0.06' : '0.02 0.59 0.41');
  drawBarRow(`Avec donation nue-propriété Art. 669 (${estate.demembrementNpPct} % à ${p.ageTitulaire} ans)`, fmtPlainEur(estate.droitsAvecDemembrement), (estate.droitsAvecDemembrement / maxEstTax) * 100, '0.02 0.59 0.41');

  for (const b of p.biens || []) {
    const net = Math.max(0, b.valeurVenale - b.creditRestant);
    drawKeyValueRow(`Bien : ${b.label}${b.isRP ? ' (RP -30 % IFI)' : ''}`, `${fmtPlainEur(b.valeurVenale)} (net ${fmtPlainEur(net)})`);
  }
  for (const a of p.assurances || []) {
    drawKeyValueRow(`Contrat : ${a.label} [${a.type}]`, `${fmtPlainEur(a.valeurActuelle)} (versé ${fmtPlainEur(a.primesVersees)})`);
  }
  y -= 6;

  drawSectionTitle(`3. Aides & Droits 2026 réclamables (${aides.eligibleCount} éligibles · ${fmtPlainEur(aides.totalAnnualEligibleEuros)}/an)`);
  drawKeyValueRow(`RFR estimé / UC (${aides.uc} UC)  ·  Profil MaPrimeRénov'`, `${fmtPlainEur(aides.rfrParUc)} / UC  ·  ${aides.maPrimeRenovProfil}`);
  for (const a of aides.aides.slice(0, 8)) {
    const badge = a.status === 'eligible' && a.annualEstimateEuros > 0 ? `+${fmtPlainEur(a.annualEstimateEuros)}/an` : a.status === 'possible' ? 'À vérifier' : 'Hors seuil';
    drawKeyValueRow(`[${a.agency}] ${a.name}`, badge);
  }
  y -= 6;

  drawSectionTitle(`4. Optimisations fiscales & patrimoniales (${opt.suggestions.length} leviers · -${fmtPlainEur(opt.totalCombinedSavings)})`);
  const maxOpt = Math.max(1, ...opt.suggestions.map((s) => s.estimatedSavingsEuros));
  for (const s of opt.suggestions.slice(0, 7)) {
    ensureSpace(34);
    drawBarRow(`${s.title} (${s.article})`, `-${fmtPlainEur(s.estimatedSavingsEuros)}`, (s.estimatedSavingsEuros / maxOpt) * 100, s.priority === 'high' ? '0.02 0.59 0.41' : '0 0 0.57');
    for (const line of wrapText(s.summary, 98).slice(0, 2)) {
      ensureSpace(11);
      drawText(line, M + 4, y + 3, 7.5, 'F1', '0.42 0.47 0.55');
      y -= 10;
    }
    y -= 2;
  }

  // Final page footer
  if (cmds.length) pages.push(cmds);
  pages.forEach((pg, i) => {
    const footerY = 26;
    pg.push(`0.88 0.90 0.94 RG 0.5 w ${M} ${footerY + 12} m ${W - M} ${footerY + 12} l S`);
    const note = pdfEscapeWinAnsi(`impots.dev  ·  Document généré 100 % localement (ML-KEM-1024 / ML-DSA-87 · 0 octet serveur)  ·  Page ${i + 1}/${pages.length}`);
    pg.push(`BT /F1 7.5 Tf 0.45 0.50 0.58 rg 1 0 0 1 ${M} ${footerY} Tm (${note}) Tj ET`);
  });

  // Assemble PDF 1.4 objects
  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold, 5: Courier, then pairs (Page, Content)
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  const firstPageObj = 6;
  for (let i = 0; i < pages.length; i++) {
    pageObjNums.push(firstPageObj + i * 2);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);
  objects.push(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n`);

  pages.forEach((pg, i) => {
    const pObj = firstPageObj + i * 2;
    const cObj = pObj + 1;
    const stream = pg.join('\n') + '\n';
    objects.push(
      `${pObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${cObj} 0 R >>\nendobj\n`,
    );
    objects.push(`${cObj} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`);
  });

  const enc = new TextEncoder();
  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const parts: Uint8Array[] = [enc.encode(header)];
  const offsets: number[] = [0];
  let bytePos = parts[0].length;

  for (const objStr of objects) {
    offsets.push(bytePos);
    const bytes = enc.encode(objStr);
    parts.push(bytes);
    bytePos += bytes.length;
  }

  const xrefPos = bytePos;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  parts.push(enc.encode(xref + trailer));

  const totalLen = parts.reduce((acc, pBytes) => acc + pBytes.length, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const chunk of parts) {
    out.set(chunk, off);
    off += chunk.length;
  }
  return out;
}

/** Triggers a direct 1-click browser download of the client-generated binary .pdf dossier. */
export function downloadFiscalDossierPdf(opts: DossierOptions): void {
  const bytes = generateFiscalReportPdfBytes(opts);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const fp = opts.vault?.publicKeys.fingerprintHex.slice(0, 8) || 'local';
  a.href = url;
  a.download = `impots-dev-dossier-2026-${fp}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
}

/**
 * Injects a crisp A4 editorial HTML + inline vector SVG dossier into `#impots-print-root`
 * and invokes native `window.print()` (100% CSP/COEP compliant — no popups, no iframes).
 */
export function printFiscalDossier(opts: DossierOptions): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const { profile: p, vault, lang, machineLog } = opts;
  const sal = calcSalaireBrutNet2026(p.salaireBrutAnnuel, p.estCadre, p.effectif50Plus, p.sitIR);
  const ir = calcIR2026(Math.round(sal.netAvantIREuros), p.sitIR, p.domIR, p.fraisPro10);
  const niches = calcNichesFiscales2026(
    p.depensesEmploiDomicile, p.nbEnfantsCharge, p.depensesGardeEnfant,
    p.nbEnfantsMoins6Ans, p.autresNichesPlafonnees, p.donColuche, p.donInteretGeneral,
    ir.rni, p.plafondOutreMerSofica,
  );
  const estate = computeEstateAndSuccession(p);
  const opt = computeTaxOptimizations(p);
  const aides = computeClaimableAides2026(p);
  const irNet = Math.max(0, ir.totalCents / 100 - niches.totalRetenuEuros);
  const netAnnuel = Math.max(0, sal.netAvantIREuros - irNet);
  const totSuper = Math.max(1, sal.superbrutEuros);
  const fp = vault?.publicKeys.fingerprintHex.slice(0, 20) || 'session-RAM';

  let root = document.getElementById('impots-print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'impots-print-root';
    document.body.appendChild(root);
  }

  const pNetPct = (netAnnuel / totSuper) * 100;
  const pIrPct = (irNet / totSuper) * 100;
  const pSalPct = (Math.max(0, sal.brutEuros - sal.netAvantIREuros) / totSuper) * 100;
  const pPatPct = Math.max(0, 100 - pNetPct - pIrPct - pSalPct);

  root.innerHTML = `
    <div class="pr-doc">
      <div class="pr-tri"><i></i><i></i><i></i></div>
      <header class="pr-head">
        <div>
          <div class="pr-eyebrow">IMPOTS.DEV · NOYAU LEAN 4.33.1 · 100 % LOCAL (0 OCTET SERVEUR)</div>
          <h1>${escHtml(p.label || 'Dossier Fiscal & Patrimonial 2026')}</h1>
          <div class="pr-sub">Généré le ${new Date().toISOString().slice(0, 10)} · Empreinte PQ ML-KEM-1024 / ML-DSA-87 : <code>${escHtml(fp)}</code></div>
        </div>
      </header>

      <section class="pr-sec">
        <h2>1. Synthèse Revenus, IR 2026 &amp; Cotisations</h2>
        <div class="pr-kpis">
          <div class="pr-kpi"><strong class="good">${escHtml(fmtEur(sal.netMensuelApresIR, lang, 0))}</strong><span>Net mensuel après IR</span></div>
          <div class="pr-kpi"><strong>${escHtml(fmtEur(irNet, lang, 0))}</strong><span>IR net après niches (${escHtml(fmtEur(niches.totalRetenuEuros, lang, 0))})</span></div>
          <div class="pr-kpi"><strong>${escHtml(fmtEur(sal.superbrutEuros, lang, 0))}</strong><span>Superbrut employeur (RGDU −${escHtml(fmtEur(sal.rgduReductionEuros, lang, 0))})</span></div>
          <div class="pr-kpi"><strong>${sal.coinFiscalPct.toFixed(1)} %</strong><span>Coin fiscal global</span></div>
        </div>
        <svg viewBox="0 0 600 18" class="pr-bar" preserveAspectRatio="none">
          <rect x="0" y="0" width="${(pNetPct * 6).toFixed(1)}" height="18" fill="#059669"/>
          <rect x="${(pNetPct * 6).toFixed(1)}" y="0" width="${(pIrPct * 6).toFixed(1)}" height="18" fill="#000091"/>
          <rect x="${((pNetPct + pIrPct) * 6).toFixed(1)}" y="0" width="${(pSalPct * 6).toFixed(1)}" height="18" fill="#64748b"/>
          <rect x="${((pNetPct + pIrPct + pSalPct) * 6).toFixed(1)}" y="0" width="${(pPatPct * 6).toFixed(1)}" height="18" fill="#d97706"/>
        </svg>
        <div class="pr-leg">
          <span>Net en poche ${pNetPct.toFixed(0)} %</span>
          <span>IR ${pIrPct.toFixed(0)} %</span>
          <span>Cotis. sal. ${pSalPct.toFixed(0)} %</span>
          <span>Cotis. pat. ${pPatPct.toFixed(0)} %</span>
        </div>
      </section>

      <section class="pr-sec">
        <h2>2. Patrimoine, Biens, Assurances-Vie &amp; Droits de Succession 2026</h2>
        <div class="pr-kpis">
          <div class="pr-kpi"><strong>${escHtml(fmtEur(estate.patrimoineNetTotal, lang, 0))}</strong><span>Patrimoine net total</span></div>
          <div class="pr-kpi"><strong>${escHtml(fmtEur(estate.assietteIFI, lang, 0))}</strong><span>Assiette IFI (RP −30 %)</span></div>
          <div class="pr-kpi"><strong class="${estate.droitsSuccessionTotal > 0 ? 'alert' : 'good'}">${escHtml(fmtEur(estate.droitsSuccessionTotal, lang, 0))}</strong><span>Droits de succession (${estate.nbHeritiers} hér.)</span></div>
          <div class="pr-kpi"><strong class="good">−${escHtml(fmtEur(estate.economieDemembrement, lang, 0))}</strong><span>Économie nue-propriété Art. 669 (${estate.demembrementNpPct} %)</span></div>
        </div>
        <table class="pr-tbl">
          <thead><tr><th>Actif / Contrat</th><th>Catégorie</th><th class="r">Valeur</th><th class="r">Dette / Versé</th></tr></thead>
          <tbody>
            ${(p.biens || []).map((b) => `<tr><td>${escHtml(b.label)}</td><td>${escHtml(b.category)}${b.isRP ? ' (−30 % IFI)' : ''}</td><td class="r">${escHtml(fmtEur(b.valeurVenale, lang, 0))}</td><td class="r">−${escHtml(fmtEur(b.creditRestant, lang, 0))}</td></tr>`).join('')}
            ${(p.assurances || []).map((a) => `<tr><td>${escHtml(a.label)}</td><td>${escHtml(a.type)} (${a.nbBeneficiaires} bén.)</td><td class="r">${escHtml(fmtEur(a.valeurActuelle, lang, 0))}</td><td class="r">${escHtml(fmtEur(a.primesVersees, lang, 0))}</td></tr>`).join('')}
          </tbody>
        </table>
      </section>

      <section class="pr-sec">
        <h2>3. Aides &amp; Droits 2026 réclamables (${aides.eligibleCount} éligibles · +${escHtml(fmtEur(aides.totalAnnualEligibleEuros, lang, 0))}/an)</h2>
        <table class="pr-tbl">
          <thead><tr><th>Aide / Droit</th><th>Organisme &amp; Article</th><th>Statut</th><th class="r">Estimation / an</th></tr></thead>
          <tbody>
            ${aides.aides.map((a) => `<tr><td><strong>${escHtml(a.name)}</strong><div class="pr-small">${escHtml(a.reason)}</div></td><td>${escHtml(a.agency)}<div class="pr-small">${escHtml(a.article)}</div></td><td>${a.status === 'eligible' ? 'Éligible' : a.status === 'possible' ? 'À vérifier' : 'Hors seuil'}</td><td class="r"><strong>${a.annualEstimateEuros > 0 ? '+' + escHtml(fmtEur(a.annualEstimateEuros, lang, 0)) : '—'}</strong></td></tr>`).join('')}
          </tbody>
        </table>
      </section>

      <section class="pr-sec">
        <h2>4. Optimisations fiscales &amp; patrimoniales (−${escHtml(fmtEur(opt.totalCombinedSavings, lang, 0))} potentiel)</h2>
        <table class="pr-tbl">
          <thead><tr><th>Levier d’optimisation</th><th>Référence</th><th>Horizon</th><th class="r">Économie estimée</th></tr></thead>
          <tbody>
            ${opt.suggestions.map((s) => `<tr><td><strong>${escHtml(s.title)}</strong><div class="pr-small">${escHtml(s.summary)}</div></td><td>${escHtml(s.article)}</td><td>${escHtml(s.horizon)}</td><td class="r"><strong class="good">−${escHtml(fmtEur(s.estimatedSavingsEuros, lang, 0))}</strong></td></tr>`).join('')}
          </tbody>
        </table>
      </section>

      ${machineLog ? `<section class="pr-sec"><h2>5. Trace machine unkernel.dev</h2><pre class="pr-pre">${escHtml(machineLog.slice(-1800))}</pre></section>` : ''}

      <footer class="pr-foot">
        impots.dev · Calculs vérifiés Lean 4.33.1 · Chiffrement local ML-KEM-1024 + ML-DSA-87 · Document indicatif à des fins d’analyse personnelle.
      </footer>
    </div>
  `;

  window.print();
}
