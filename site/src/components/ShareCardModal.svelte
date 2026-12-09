<script lang="ts">
  import { onMount } from 'svelte';
  import { localePath, type Locale } from '../i18n/translations';
  import type { FiscalProfile2026 } from '../lib/profileStore';
  import {
    buildSocialIntents,
    copyCanvasPng,
    downloadCanvasPng,
    renderSocialCardCanvas,
    type SocialCardSpec,
  } from '../lib/socialCard';
  import { createEncryptedShareFragment } from '../lib/encryptedShare';

  interface Props {
    open: boolean;
    lang?: Locale;
    cardSpec: SocialCardSpec;
    anonymizedCardSpec?: SocialCardSpec;
    shareUrl: string;
    shareText: string;
    filename?: string;
    profile?: FiscalProfile2026 | null;
    initialTab?: 'card' | 'encrypted';
    onClose: () => void;
  }

  let {
    open,
    lang = 'fr',
    cardSpec,
    anonymizedCardSpec,
    shareUrl,
    shareText,
    filename = 'impots-dev-2026.png',
    profile = null,
    initialTab = 'card',
    onClose,
  }: Props = $props();

  let activeTab = $state<'card' | 'encrypted'>('card');
  let hideEuros = $state(false);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let copiedImg = $state(false);
  let copiedUrl = $state(false);

  // Encrypted link state
  let includeWealth = $state(true);
  let shareNote = $state('');
  let sharePass = $state('');
  let generatingLink = $state(false);
  let encryptedUrl = $state('');
  let encryptedMeta = $state<{ bytes: number; mode: 'key' | 'passphrase' } | null>(null);
  let copiedEncrypted = $state(false);

  const copy = {
    fr: {
      modalTitle: 'Partager (100 % local · 0 serveur)',
      tabCard: 'Carte PNG & Réseaux',
      tabEncrypted: 'Lien chiffré (conjoint / comptable)',
      hideEurosLbl: 'Masquer mes montants (€) — partager uniquement les % et déciles',
      dlPng: 'Télécharger PNG (1200×630)',
      copyImg: 'Copier l’image',
      copiedImg: 'Image copiée ✓',
      copyLink: 'Copier le lien',
      copied: 'Copié ✓',
      shareOn: 'Partager en 1 clic :',
      encIntro: 'Chiffrez votre dossier 2026 en AES-256-GCM dans votre navigateur. La clé reste dans le fragment #share= de l’URL, jamais transmis au serveur.',
      encIncludeWealth: 'Inclure mes biens immobiliers, épargne & assurance-vie',
      encNoteLbl: 'Note optionnelle pour le destinataire',
      encNotePh: 'Ex : Simulation 2026 pour rendez-vous comptable / conjoint',
      encPassLbl: 'Code secret optionnel (partagé par oral ou SMS)',
      encPassPh: 'Laisser vide pour un lien ouvrable en 1 clic',
      encGenerate: 'Générer le lien chiffré →',
      encGenerating: 'Chiffrement AES-256-GCM…',
      encCopy: 'Copier le lien chiffré',
      encCopied: 'Lien chiffré copié ✓',
      encZeroServer: '0 octet envoyé au serveur · Déchiffré en lecture seule dans le navigateur du destinataire',
      close: 'Fermer',
    },
    en: {
      modalTitle: 'Share (100% Local · Zero Server)',
      tabCard: 'PNG Card & Social',
      tabEncrypted: 'Encrypted Link (Spouse / CPA)',
      hideEurosLbl: 'Hide € amounts — share percentages & percentiles only',
      dlPng: 'Download PNG (1200×630)',
      copyImg: 'Copy image',
      copiedImg: 'Image copied ✓',
      copyLink: 'Copy link',
      copied: 'Copied ✓',
      shareOn: '1-click share:',
      encIntro: 'Encrypt your 2026 dossier locally with AES-256-GCM. Everything lives inside the #share= URL fragment, which browsers never send to servers.',
      encIncludeWealth: 'Include real estate, savings & life insurance',
      encNoteLbl: 'Optional note for recipient',
      encNotePh: 'e.g. 2026 estimate for accountant / partner review',
      encPassLbl: 'Optional passphrase/PIN (share separately)',
      encPassPh: 'Leave empty for a 1-click decryptable link',
      encGenerate: 'Generate encrypted link →',
      encGenerating: 'Encrypting AES-256-GCM…',
      encCopy: 'Copy encrypted link',
      encCopied: 'Encrypted link copied ✓',
      encZeroServer: '0 bytes sent to servers · Opens read-only in recipient’s browser',
      close: 'Close',
    },
    de: {
      modalTitle: 'Teilen (100 % lokal · 0 Server)',
      tabCard: 'PNG-Karte & Social',
      tabEncrypted: 'Verschlüsselter Link (Partner / Steuerberater)',
      hideEurosLbl: '€-Beträge ausblenden — nur % & Perzentile teilen',
      dlPng: 'PNG laden (1200×630)',
      copyImg: 'Bild kopieren',
      copiedImg: 'Bild kopiert ✓',
      copyLink: 'Link kopieren',
      copied: 'Kopiert ✓',
      shareOn: '1-Klick-Teilen:',
      encIntro: 'Verschlüsseln Sie Ihr Dossier lokal per AES-256-GCM. Der Schlüssel bleibt im #share=-URL-Fragment und erreicht niemals einen Server.',
      encIncludeWealth: 'Immobilien, Ersparnisse & Lebensversicherung einschließen',
      encNoteLbl: 'Optionale Notiz',
      encNotePh: 'z. B. Steuerbilanz 2026 für Steuerberater',
      encPassLbl: 'Optionales Passwort (separat mitteilen)',
      encPassPh: 'Leer lassen für 1-Klick-Link',
      encGenerate: 'Verschlüsselten Link erzeugen →',
      encGenerating: 'AES-256-GCM verschlüsselt…',
      encCopy: 'Link kopieren',
      encCopied: 'Link kopiert ✓',
      encZeroServer: '0 Bytes an Server · Nur-Lese-Vorschau im Browser des Empfängers',
      close: 'Schließen',
    },
    es: {
      modalTitle: 'Compartir (100 % local · 0 servidor)',
      tabCard: 'Tarjeta PNG y Redes',
      tabEncrypted: 'Enlace cifrado (pareja / asesor)',
      hideEurosLbl: 'Ocultar importes (€) — compartir solo % y percentiles',
      dlPng: 'Descargar PNG (1200×630)',
      copyImg: 'Copiar imagen',
      copiedImg: 'Imagen copiada ✓',
      copyLink: 'Copiar enlace',
      copied: 'Copiado ✓',
      shareOn: 'Compartir en 1 clic:',
      encIntro: 'Cifra tu dossier 2026 en AES-256-GCM en tu navegador. La clave queda en el fragmento #share= de la URL y nunca llega al servidor.',
      encIncludeWealth: 'Incluir inmuebles, ahorros y seguro de vida',
      encNoteLbl: 'Nota opcional para el destinatario',
      encNotePh: 'Ej: Simulación 2026 para asesoría / pareja',
      encPassLbl: 'Código secreto opcional (compartir aparte)',
      encPassPh: 'Dejar vacío para abrir en 1 clic',
      encGenerate: 'Generar enlace cifrado →',
      encGenerating: 'Cifrando AES-256-GCM…',
      encCopy: 'Copiar enlace cifrado',
      encCopied: 'Enlace cifrado copiado ✓',
      encZeroServer: '0 bytes al servidor · Se abre en modo lectura en el navegador',
      close: 'Cerrar',
    },
  };
  let t = $derived(copy[lang]);

  let currentSpec = $derived(hideEuros && anonymizedCardSpec ? anonymizedCardSpec : cardSpec);
  let intents = $derived(buildSocialIntents({ text: shareText, url: shareUrl }));

  $effect(() => {
    if (open) {
      activeTab = profile ? initialTab : 'card';
      encryptedUrl = '';
      encryptedMeta = null;
    }
  });

  $effect(() => {
    if (open && activeTab === 'card' && canvasEl) {
      renderSocialCardCanvas(canvasEl, currentSpec);
    }
  });

  async function handleCopyImg() {
    if (!canvasEl) return;
    const ok = await copyCanvasPng(canvasEl);
    if (ok) {
      copiedImg = true;
      setTimeout(() => (copiedImg = false), 2000);
    } else {
      downloadCanvasPng(canvasEl, filename);
    }
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copiedUrl = true;
      setTimeout(() => (copiedUrl = false), 2000);
    } catch {}
  }

  async function handleGenerateEncrypted() {
    if (!profile || generatingLink) return;
    generatingLink = true;
    try {
      const res = await createEncryptedShareFragment({
        profile,
        includeWealth,
        note: shareNote,
        passphrase: sharePass,
      });
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://impots.dev';
      encryptedUrl = `${origin}${localePath(lang, '/cockpit')}${res.fragment}`;
      encryptedMeta = { bytes: res.byteLength, mode: res.mode };
    } finally {
      generatingLink = false;
    }
  }

  async function handleCopyEncrypted() {
    if (!encryptedUrl) return;
    try {
      await navigator.clipboard.writeText(encryptedUrl);
      copiedEncrypted = true;
      setTimeout(() => (copiedEncrypted = false), 2200);
    } catch {}
  }

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open && e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="sh-backdrop" onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div class="sh-modal" role="dialog" aria-modal="true" aria-label={t.modalTitle}>
      <div class="sh-head">
        <strong>{t.modalTitle}</strong>
        <button type="button" class="sh-close" onclick={onClose} aria-label={t.close}>✕</button>
      </div>

      {#if profile}
        <div class="sh-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={activeTab === 'card'} class="sh-tab {activeTab === 'card' ? 'is-active' : ''}" onclick={() => (activeTab = 'card')}>
            {t.tabCard}
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'encrypted'} class="sh-tab {activeTab === 'encrypted' ? 'is-active' : ''}" onclick={() => (activeTab = 'encrypted')}>
            {t.tabEncrypted}
          </button>
        </div>
      {/if}

      <div class="sh-body">
        {#if activeTab === 'card'}
          {#if anonymizedCardSpec}
            <label class="sh-toggle">
              <input type="checkbox" bind:checked={hideEuros} />
              <span>{t.hideEurosLbl}</span>
            </label>
          {/if}

          <div class="sh-canvas-wrap">
            <canvas bind:this={canvasEl} class="sh-canvas"></canvas>
          </div>

          <div class="sh-primary-actions">
            <button type="button" class="btn btn-primary" onclick={() => canvasEl && downloadCanvasPng(canvasEl, filename)}>
              {t.dlPng}
            </button>
            <button type="button" class="btn btn-ghost" onclick={handleCopyImg}>
              {copiedImg ? t.copiedImg : t.copyImg}
            </button>
            <button type="button" class="btn btn-ghost" onclick={handleCopyUrl}>
              {copiedUrl ? t.copied : t.copyLink}
            </button>
          </div>

          <div class="sh-social-row">
            <span class="sh-social-lbl">{t.shareOn}</span>
            <div class="sh-social-links">
              <a href={intents.x} target="_blank" rel="noopener noreferrer" class="sh-net-btn">X / Twitter</a>
              <a href={intents.linkedin} target="_blank" rel="noopener noreferrer" class="sh-net-btn">LinkedIn</a>
              <a href={intents.bluesky} target="_blank" rel="noopener noreferrer" class="sh-net-btn">Bluesky</a>
              <a href={intents.whatsapp} target="_blank" rel="noopener noreferrer" class="sh-net-btn">WhatsApp</a>
              <a href={intents.reddit} target="_blank" rel="noopener noreferrer" class="sh-net-btn">Reddit</a>
            </div>
          </div>
        {:else}
          <p class="sh-enc-intro">{t.encIntro}</p>

          <label class="sh-toggle">
            <input type="checkbox" bind:checked={includeWealth} onchange={() => { encryptedUrl = ''; }} />
            <span>{t.encIncludeWealth}</span>
          </label>

          <div class="sh-field-grid">
            <label class="sh-field">
              <span>{t.encNoteLbl}</span>
              <input type="text" bind:value={shareNote} placeholder={t.encNotePh} maxlength="180" oninput={() => { encryptedUrl = ''; }} />
            </label>
            <label class="sh-field">
              <span>{t.encPassLbl}</span>
              <input type="text" bind:value={sharePass} placeholder={t.encPassPh} maxlength="64" oninput={() => { encryptedUrl = ''; }} />
            </label>
          </div>

          <div class="sh-enc-actions">
            <button type="button" class="btn btn-primary" onclick={handleGenerateEncrypted} disabled={generatingLink}>
              {generatingLink ? t.encGenerating : t.encGenerate}
            </button>
          </div>

          {#if encryptedUrl}
            <div class="sh-enc-out">
              <div class="sh-enc-meta">
                <span class="sh-enc-badge">AES-256-GCM · {encryptedMeta?.mode === 'passphrase' ? 'PBKDF2 200k' : '256-bit key'} · {encryptedMeta?.bytes} B</span>
              </div>
              <textarea readonly rows="3" class="sh-enc-url">{encryptedUrl}</textarea>
              <div class="sh-primary-actions">
                <button type="button" class="btn btn-primary" onclick={handleCopyEncrypted}>
                  {copiedEncrypted ? t.encCopied : t.encCopy}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareNote || 'Dossier fiscal 2026 chiffré (impots.dev)'}\n${encryptedUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-ghost"
                >
                  WhatsApp ↗
                </a>
              </div>
            </div>
          {/if}

          <p class="sh-enc-foot">{t.encZeroServer}</p>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .sh-backdrop {
    position: fixed;
    inset: 0;
    z-index: 220;
    background: rgba(15, 23, 42, 0.56);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .sh-modal {
    width: min(680px, 100%);
    max-height: 92vh;
    overflow-y: auto;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 24px 64px -16px rgba(15, 23, 42, 0.45);
    position: relative;
  }
  .sh-modal::before {
    content: '';
    display: block;
    height: 3px;
    background: linear-gradient(90deg, #000091 0 33.33%, #ffffff 33.33% 66.66%, #c9191e 66.66% 100%);
  }
  .sh-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
  }
  .sh-head strong {
    font-family: var(--serif);
    font-size: 1.08rem;
  }
  .sh-close {
    width: 32px;
    height: 32px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    cursor: pointer;
    font-size: 14px;
  }
  .sh-close:hover { color: var(--text); border-color: var(--blue); }

  .sh-tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
  }
  .sh-tab {
    padding: 10px 12px;
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
  }
  .sh-tab.is-active {
    background: var(--surface);
    color: var(--blue);
    border-bottom-color: var(--blue);
  }

  .sh-body {
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .sh-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
  }
  .sh-toggle input { accent-color: var(--blue); width: 16px; height: 16px; }

  .sh-canvas-wrap {
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow: hidden;
    background: #ffffff;
  }
  .sh-canvas {
    display: block;
    width: 100%;
    height: auto;
  }
  .sh-primary-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .sh-social-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .sh-social-lbl {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--muted);
  }
  .sh-social-links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .sh-net-btn {
    padding: 6px 11px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text);
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
  }
  .sh-net-btn:hover {
    border-color: var(--blue);
    color: var(--blue);
    text-decoration: none;
  }

  .sh-enc-intro {
    margin: 0;
    font-size: 0.86rem;
    line-height: 1.52;
    color: var(--text-soft);
  }
  .sh-field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 10px;
  }
  .sh-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sh-field span {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--text-soft);
  }
  .sh-field input {
    width: 100%;
    min-height: 38px;
    font-size: 0.86rem;
  }
  .sh-enc-out {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface-2);
  }
  .sh-enc-badge {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--green);
  }
  .sh-enc-url {
    width: 100%;
    font-family: var(--mono);
    font-size: 0.74rem;
    padding: 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    resize: none;
  }
  .sh-enc-foot {
    margin: 0;
    font-family: var(--mono);
    font-size: 0.72rem;
    color: var(--muted);
  }
  @media (max-width: 640px) {
    .sh-primary-actions .btn {
      width: 100%;
      justify-content: center;
      min-height: 42px;
    }
  }
</style>
