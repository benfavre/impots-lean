<script lang="ts">
  import type { Locale } from '../i18n/translations';

  interface CardMetric {
    label: string;
    value: string;
    sub?: string;
    tone?: 'blue' | 'good' | 'alert' | 'base';
  }

  interface Props {
    lang?: Locale;
    badge?: string;
    headline: string;
    subtitle: string;
    metrics: CardMetric[];
    filename?: string;
    embedPath?: string;
  }

  let {
    lang = 'fr',
    badge = 'impots.dev · Lean 4 (0 sorry)',
    headline,
    subtitle,
    metrics,
    filename = 'impots-dev-card.png',
    embedPath = '',
  }: Props = $props();

  const L = (fr: string, en: string, de: string, es: string) =>
    lang === 'en' ? en : lang === 'de' ? de : lang === 'es' ? es : fr;

  let copiedEmbed = $state(false);
  let exportedPng = $state(false);

  function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function downloadPng() {
    const W = 1200;
    const H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W * 2;
    canvas.height = H * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(2, 2);

    // Background paper
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Subtle editorial grid
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // French Republic tricolor top bar
    ctx.fillStyle = '#000091';
    ctx.fillRect(0, 0, W / 3, 8);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(W / 3, 0, W / 3, 8);
    ctx.fillStyle = '#c9191e';
    ctx.fillRect((W * 2) / 3, 0, W / 3, 8);

    // Outer card frame
    ctx.strokeStyle = '#e2e5ec';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Badge pill
    ctx.fillStyle = 'rgba(15, 107, 75, 0.1)';
    ctx.fillRect(64, 62, Math.min(620, badge.length * 9.2 + 28), 30);
    ctx.fillStyle = '#0f6b4b';
    ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(badge, 78, 82);

    // Brand top-right
    ctx.fillStyle = '#000091';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('impots.dev', W - 64, 84);
    ctx.textAlign = 'left';

    // Headline
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 38px Georgia, "Times New Roman", serif';
    const hLines = wrapLines(ctx, headline, W - 128).slice(0, 2);
    let y = 148;
    for (const line of hLines) {
      ctx.fillText(line, 64, y);
      y += 48;
    }

    // Subtitle
    ctx.fillStyle = '#475569';
    ctx.font = '400 19px system-ui, -apple-system, sans-serif';
    const sLines = wrapLines(ctx, subtitle, W - 128).slice(0, 2);
    y += 6;
    for (const line of sLines) {
      ctx.fillText(line, 64, y);
      y += 28;
    }

    // Metrics cards (up to 4)
    const items = metrics.slice(0, 4);
    const gap = 18;
    const totalW = W - 128;
    const cardW = (totalW - gap * (items.length - 1)) / Math.max(1, items.length);
    const cardY = 326;
    const cardH = 190;

    items.forEach((m, idx) => {
      const cx = 64 + idx * (cardW + gap);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx, cardY, cardW, cardH);
      ctx.strokeStyle = '#dde2ec';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cx, cardY, cardW, cardH);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 14px system-ui, -apple-system, sans-serif';
      const lblLines = wrapLines(ctx, m.label, cardW - 28).slice(0, 2);
      lblLines.forEach((l, li) => ctx.fillText(l, cx + 16, cardY + 32 + li * 19));

      ctx.fillStyle =
        m.tone === 'good'
          ? '#0f6b4b'
          : m.tone === 'alert'
            ? '#c9191e'
            : m.tone === 'blue'
              ? '#000091'
              : '#0f172a';
      ctx.font = '700 34px Georgia, "Times New Roman", serif';
      ctx.fillText(m.value, cx + 16, cardY + 114);

      if (m.sub) {
        ctx.fillStyle = '#475569';
        ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
        const subLines = wrapLines(ctx, m.sub, cardW - 28).slice(0, 2);
        subLines.forEach((l, li) => ctx.fillText(l, cx + 16, cardY + 148 + li * 17));
      }
    });

    // Footer bar
    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('https://impots.dev · 100 % open-source · Lean 4.33.1 · 0 sorry · 0 serveur', 64, H - 56);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    exportedPng = true;
    setTimeout(() => (exportedPng = false), 2600);
  }

  async function copyEmbedCode() {
    if (!embedPath) return;
    const code = `<iframe src="https://impots.dev${embedPath}" width="100%" height="680" style="border:1px solid #e2e5ec;border-radius:10px;" loading="lazy" title="impots.dev"></iframe>`;
    try {
      await navigator.clipboard.writeText(code);
      copiedEmbed = true;
      setTimeout(() => (copiedEmbed = false), 2600);
    } catch {
      // Fallback prompt if clipboard unavailable
    }
  }
</script>

<div class="vce-bar">
  <button type="button" class="btn btn-ghost" onclick={downloadPng}>
    {exportedPng
      ? L('✓ Carte PNG téléchargée', '✓ PNG Card Downloaded', '✓ PNG gespeichert', '✓ Tarjeta PNG descargada')
      : L('Exporter carte PNG (1200×630) ↓', 'Export PNG Card (1200×630) ↓', 'PNG-Karte exportieren ↓', 'Exportar tarjeta PNG ↓')}
  </button>

  {#if embedPath}
    <button type="button" class="btn btn-ghost" onclick={copyEmbedCode}>
      {copiedEmbed
        ? L('✓ Code <iframe> copié', '✓ <iframe> Copied', '✓ <iframe> kopiert', '✓ Código <iframe> copiado')
        : L('Intégrer (iframe) </>', 'Embed Widget </>', 'Einbetten (iframe) </>', 'Incrustar (iframe) </>')}
    </button>
  {/if}
</div>

<style>
  .vce-bar {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
</style>
