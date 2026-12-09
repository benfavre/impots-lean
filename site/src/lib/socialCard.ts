/**
 * 100% client-side high-DPI (1200x630) editorial PNG card generator & social intent helpers.
 * Styled in impots.dev's Swiss-French Republic palette (#ffffff, #000091, #c9191e, #0f6b4b).
 * Zero server uploads — Canvas rendering happens completely locally in the user's browser.
 */

export interface SocialCardMetric {
  label: string;
  value: string;
  tone?: 'default' | 'good' | 'alert' | 'blue';
}

export interface SocialCardSpec {
  kicker: string;
  title: string;
  subtitle: string;
  metrics: SocialCardMetric[];
  highlightBar?: {
    label: string;
    pct: number; // 0..100
    rightLabel: string;
  };
  footerLeft: string;
  footerRight?: string;
}

const W = 1200;
const H = 630;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      linesDrawn++;
      if (linesDrawn >= maxLines) {
        let trimmed = line;
        while (ctx.measureText(`${trimmed}…`).width > maxWidth && trimmed.length > 4) {
          trimmed = trimmed.slice(0, -1);
        }
        ctx.fillText(`${trimmed}…`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function drawBrandMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Rounded hexagon mark
  ctx.beginPath();
  ctx.moveTo(60, 29.4);
  ctx.quadraticCurveTo(61.5, 32, 60, 34.6);
  ctx.lineTo(48.25, 54.95);
  ctx.quadraticCurveTo(46.75, 57.55, 43.75, 57.55);
  ctx.lineTo(20.25, 57.55);
  ctx.quadraticCurveTo(17.25, 57.55, 15.75, 54.95);
  ctx.lineTo(4, 34.6);
  ctx.quadraticCurveTo(2.5, 32, 4, 29.4);
  ctx.lineTo(15.75, 9.05);
  ctx.quadraticCurveTo(17.25, 6.45, 20.25, 6.45);
  ctx.lineTo(43.75, 6.45);
  ctx.quadraticCurveTo(46.75, 6.45, 48.25, 9.05);
  ctx.closePath();
  ctx.fillStyle = '#000091';
  ctx.fill();

  const drawPoly = (pts: [number, number][], fill: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  drawPoly([[12.44, 46], [18.84, 46], [29.4, 22], [23, 22]], '#3b82f6');
  drawPoly([[22.64, 46], [29.04, 46], [41.36, 18], [34.96, 18]], '#ffffff');
  drawPoly([[34.6, 42], [41, 42], [51.56, 18], [45.16, 18]], '#e1000f');
  ctx.restore();
}

export function renderSocialCardCanvas(canvas: HTMLCanvasElement, spec: SocialCardSpec): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Clean white architectural paper background + subtle blueprint grid
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.035)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 48; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Outer hairline frame
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  // 2. French Republic Tricolor Top Accent Bar (8px)
  ctx.fillStyle = '#000091';
  ctx.fillRect(0, 0, W / 3, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(W / 3, 0, W / 3, 8);
  ctx.fillStyle = '#c9191e';
  ctx.fillRect((W / 3) * 2, 0, W / 3, 8);

  // 3. Brand Header Row
  const padX = 64;
  drawBrandMark(ctx, padX, 44, 44);
  ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('impots', padX + 58, 76);
  const wImpots = ctx.measureText('impots').width;
  ctx.fillStyle = '#000091';
  ctx.fillText('.dev', padX + 58 + wImpots, 76);

  // Kicker pill on top-right
  ctx.font = '600 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  const kText = spec.kicker.slice(0, 56);
  const kw = ctx.measureText(kText).width + 28;
  roundRect(ctx, W - padX - kw, 48, kw, 36, 6);
  ctx.fillStyle = '#f1f5f9';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.fillText(kText, W - padX - kw + 14, 71);

  // 4. Headline & Subtitle
  ctx.font = '700 44px Georgia, "Source Serif 4", serif';
  ctx.fillStyle = '#0f172a';
  const afterTitleY = drawWrappedText(ctx, spec.title, padX, 152, W - padX * 2, 54, 2);

  ctx.font = '400 22px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#475569';
  const afterSubY = drawWrappedText(ctx, spec.subtitle, padX, afterTitleY + 4, W - padX * 2, 31, 2);

  // 5. KPI Grid (2..4 symmetric cards)
  const metrics = spec.metrics.slice(0, 4);
  const cols = Math.max(1, metrics.length);
  const gap = 18;
  const gridY = Math.max(afterSubY + 24, 290);
  const cardW = (W - padX * 2 - gap * (cols - 1)) / cols;
  const cardH = 148;

  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i];
    const cx = padX + i * (cardW + gap);
    roundRect(ctx, cx, gridY, cardW, cardH, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent top stroke per tone
    const accent =
      m.tone === 'good'
        ? '#0f6b4b'
        : m.tone === 'alert'
          ? '#c9191e'
          : m.tone === 'blue'
            ? '#000091'
            : '#334155';
    ctx.fillStyle = accent;
    ctx.fillRect(cx + 16, gridY + 18, 36, 4);

    // Value (auto-shrink slightly for longer strings)
    const fontSize = m.value.length > 13 ? 28 : m.value.length > 10 ? 33 : 38;
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.fillStyle = m.tone === 'default' ? '#0f172a' : accent;
    ctx.fillText(m.value, cx + 18, gridY + 78, cardW - 36);

    ctx.font = '600 17px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#475569';
    drawWrappedText(ctx, m.label, cx + 18, gridY + 112, cardW - 36, 22, 2);
  }

  // 6. Optional Benchmark / Highlight Bar
  if (spec.highlightBar) {
    const barY = gridY + cardH + 26;
    const barW = W - padX * 2;
    ctx.font = '600 17px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(spec.highlightBar.label, padX, barY);

    ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#000091';
    const rw = ctx.measureText(spec.highlightBar.rightLabel).width;
    ctx.fillText(spec.highlightBar.rightLabel, W - padX - rw, barY);

    const trackY = barY + 12;
    roundRect(ctx, padX, trackY, barW, 12, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();

    const fillW = Math.max(12, Math.min(barW, (barW * Math.max(0, Math.min(100, spec.highlightBar.pct))) / 100));
    roundRect(ctx, padX, trackY, fillW, 12, 6);
    ctx.fillStyle = '#000091';
    ctx.fill();
  }

  // 7. Footer Rule & Verification Credit
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, H - 64);
  ctx.lineTo(W - padX, H - 64);
  ctx.stroke();

  ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText(spec.footerLeft, padX, H - 28);

  const fRight = spec.footerRight || 'impots.dev · 100 % local · Barèmes 2026 vérifiés Lean 4';
  const frw = ctx.measureText(fRight).width;
  ctx.fillStyle = '#000091';
  ctx.fillText(fRight, W - padX - frw, H - 28);
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  a.click();
}

export async function copyCanvasPng(canvas: HTMLCanvasElement): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
    return false;
  }
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) return resolve(false);
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        resolve(true);
      } catch {
        resolve(false);
      }
    }, 'image/png');
  });
}

export function buildSocialIntents(opts: { text: string; url: string }) {
  const encText = encodeURIComponent(opts.text);
  const encUrl = encodeURIComponent(opts.url);
  const encCombo = encodeURIComponent(`${opts.text}\n${opts.url}`);
  return {
    x: `https://x.com/intent/tweet?text=${encText}&url=${encUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`,
    bluesky: `https://bsky.app/intent/compose?text=${encCombo}`,
    whatsapp: `https://wa.me/?text=${encCombo}`,
    reddit: `https://www.reddit.com/submit?url=${encUrl}&title=${encText}`,
  };
}
