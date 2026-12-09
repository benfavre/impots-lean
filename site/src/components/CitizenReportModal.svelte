<script lang="ts">
  import { untrack } from 'svelte';
  import type { Locale } from '../i18n/translations';

  interface Props {
    lang?: Locale;
    defaultKind?: 'bug' | 'simulator' | 'aide';
    contextRef?: string;
    buttonLabel?: string;
    buttonClass?: string;
  }

  let {
    lang = 'fr',
    defaultKind = 'bug',
    contextRef = '',
    buttonLabel = '',
    buttonClass = 'btn btn-ghost',
  }: Props = $props();

  let open = $state(false);
  let kind = $state<'bug' | 'simulator' | 'aide'>(untrack(() => defaultKind));
  let title = $state('');
  let articleRef = $state(untrack(() => contextRef));
  let details = $state('');
  let copiedMd = $state(false);

  const copy = {
    fr: {
      trigger: 'Signaler un bug ou proposer un simulateur',
      heading: 'Contribution citoyenne (Open Source · 0 compte requis)',
      intro: 'Aidez à améliorer impots.dev : signalez une erreur de calcul, un bug dans la loi ou proposez un nouveau simulateur / une aide 2026.',
      kinds: {
        bug: 'Bug fiscal / calcul',
        simulator: 'Nouveau simulateur',
        aide: 'Aide 2026 manquante',
      },
      refLbl: 'Article CGI / Simulateur concerné (optionnel)',
      refPh: 'Ex : CGI Art. 197, LMNP, MaPrimeRénov’…',
      titleLbl: 'Résumé en une phrase',
      titlePh: 'Ex : Ajouter le simulateur Pinel / Denormandie ou corriger un seuil',
      descLbl: 'Détails (valeurs testées, résultat attendu, texte officiel)',
      descPh: 'Décrivez le cas ou le texte officiel sans inclure de données personnelles…',
      openGithub: 'Ouvrir sur GitHub (pré-rempli) ↗',
      copyMd: 'Copier en Markdown',
      copied: 'Rapport copié ✓',
      privacyNote: 'Aucun serveur intermédiaire : le formulaire génère uniquement un lien GitHub pré-rempli ou du texte Markdown local.',
      close: 'Fermer',
    },
    en: {
      trigger: 'Report a tax bug or suggest a simulator',
      heading: 'Citizen Contribution (Open Source · No Account Needed)',
      intro: 'Help improve impots.dev: report a calculation edge case, statutory bug, or suggest a new 2026 simulator or benefit.',
      kinds: {
        bug: 'Tax / calculation bug',
        simulator: 'New simulator',
        aide: 'Missing 2026 benefit',
      },
      refLbl: 'CGI Article / Simulator (optional)',
      refPh: 'e.g. CGI Art. 197, LMNP, MaPrimeRénov’…',
      titleLbl: 'One-line summary',
      titlePh: 'e.g. Add Denormandie simulator or fix threshold',
      descLbl: 'Details (inputs tested, expected figure, official statute)',
      descPh: 'Describe the scenario or legal reference without personal data…',
      openGithub: 'Open pre-filled GitHub Issue ↗',
      copyMd: 'Copy Markdown',
      copied: 'Copied ✓',
      privacyNote: 'Zero backend: this form only builds a pre-filled GitHub Issue URL or local Markdown text.',
      close: 'Close',
    },
    de: {
      trigger: 'Fehler melden oder Simulator vorschlagen',
      heading: 'Bürgerbeitrag (Open Source · Ohne Konto)',
      intro: 'Helfen Sie mit, impots.dev zu verbessern: melden Sie einen Berechnungs- oder Gesetzesfehler oder schlagen Sie einen neuen Simulator vor.',
      kinds: {
        bug: 'Steuer- / Rechenfehler',
        simulator: 'Neuer Simulator',
        aide: 'Fehlende Hilfe 2026',
      },
      refLbl: 'CGI-Artikel / Simulator (optional)',
      refPh: 'z. B. CGI Art. 197, LMNP…',
      titleLbl: 'Kurze Zusammenfassung',
      titlePh: 'z. B. Neuen Simulator vorschlagen',
      descLbl: 'Details (getestete Werte, erwartetes Ergebnis)',
      descPh: 'Beschreiben Sie den Fall ohne persönliche Daten…',
      openGithub: 'Auf GitHub öffnen ↗',
      copyMd: 'Als Markdown kopieren',
      copied: 'Kopiert ✓',
      privacyNote: 'Kein Backend: erzeugt nur einen vorausgefüllten GitHub-Link oder lokalen Markdown-Text.',
      close: 'Schließen',
    },
    es: {
      trigger: 'Reportar un error o proponer un simulador',
      heading: 'Contribución ciudadana (Open Source · Sin cuenta)',
      intro: 'Ayuda a mejorar impots.dev: reporta un error de cálculo o legal, o sugiere un nuevo simulador o ayuda 2026.',
      kinds: {
        bug: 'Error fiscal / cálculo',
        simulator: 'Nuevo simulador',
        aide: 'Ayuda 2026 faltante',
      },
      refLbl: 'Artículo CGI / Simulador (opcional)',
      refPh: 'Ej: CGI Art. 197, LMNP…',
      titleLbl: 'Resumen en una línea',
      titlePh: 'Ej: Añadir simulador o corregir umbral',
      descLbl: 'Detalles (valores probados, resultado esperado, fuente oficial)',
      descPh: 'Describe el caso sin incluir datos personales…',
      openGithub: 'Abrir Issue en GitHub ↗',
      copyMd: 'Copiar Markdown',
      copied: 'Copiado ✓',
      privacyNote: 'Cero servidor: este formulario solo genera un enlace prellenado a GitHub o texto Markdown local.',
      close: 'Cerrar',
    },
  };
  let t = $derived(copy[lang]);

  let markdownBody = $derived.by(() => {
    const tag = kind === 'bug' ? 'Bug fiscal / calcul' : kind === 'simulator' ? 'Proposition de simulateur' : 'Aide publique 2026';
    const pageUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : 'https://impots.dev/';
    return [
      `### Type`,
      tag,
      articleRef.trim() ? `\n### Référence / Article\n${articleRef.trim()}` : '',
      `\n### Détails`,
      details.trim() || '(À préciser)',
      `\n---\n*Signalé depuis ${pageUrl} (impots.dev · 100 % client-side)*`,
    ].filter(Boolean).join('\n');
  });

  let githubUrl = $derived.by(() => {
    const prefix = kind === 'bug' ? '[Bug]' : kind === 'simulator' ? '[Simulateur]' : '[Aide 2026]';
    const fullTitle = `${prefix} ${title.trim() || articleRef.trim() || 'Signalement citoyen'}`;
    const label = kind === 'bug' ? 'bug' : 'enhancement';
    return `https://github.com/benfavre/impots-lean/issues/new?title=${encodeURIComponent(fullTitle)}&body=${encodeURIComponent(markdownBody)}&labels=${encodeURIComponent(label)}`;
  });

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(`# ${title.trim() || 'Signalement impots.dev'}\n\n${markdownBody}`);
      copiedMd = true;
      setTimeout(() => (copiedMd = false), 2000);
    } catch {}
  }
</script>

<button type="button" class={buttonClass} onclick={() => { open = true; }}>
  {buttonLabel || t.trigger}
</button>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="cr-backdrop" onclick={(e) => { if (e.target === e.currentTarget) open = false; }}>
    <div class="cr-modal" role="dialog" aria-modal="true" aria-label={t.heading}>
      <div class="cr-head">
        <strong>{t.heading}</strong>
        <button type="button" class="cr-close" onclick={() => { open = false; }} aria-label={t.close}>✕</button>
      </div>

      <div class="cr-body">
        <p class="cr-intro">{t.intro}</p>

        <div class="cr-kinds" role="group">
          {#each (['bug', 'simulator', 'aide'] as const) as k}
            <button type="button" class="cr-kind {kind === k ? 'is-active' : ''}" onclick={() => (kind = k)}>
              {t.kinds[k]}
            </button>
          {/each}
        </div>

        <label class="cr-field">
          <span>{t.refLbl}</span>
          <input type="text" bind:value={articleRef} placeholder={t.refPh} />
        </label>

        <label class="cr-field">
          <span>{t.titleLbl}</span>
          <input type="text" bind:value={title} placeholder={t.titlePh} />
        </label>

        <label class="cr-field">
          <span>{t.descLbl}</span>
          <textarea rows="4" bind:value={details} placeholder={t.descPh}></textarea>
        </label>

        <div class="cr-actions">
          <a href={githubUrl} target="_blank" rel="noopener noreferrer" class="btn btn-primary">
            {t.openGithub}
          </a>
          <button type="button" class="btn btn-ghost" onclick={copyMarkdown}>
            {copiedMd ? t.copied : t.copyMd}
          </button>
        </div>

        <p class="cr-note">{t.privacyNote}</p>
      </div>
    </div>
  </div>
{/if}

<style>
  .cr-backdrop {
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
  .cr-modal {
    width: min(560px, 100%);
    max-height: 92vh;
    overflow-y: auto;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 24px 64px -16px rgba(15, 23, 42, 0.45);
  }
  .cr-modal::before {
    content: '';
    display: block;
    height: 3px;
    background: linear-gradient(90deg, #000091 0 33.33%, #ffffff 33.33% 66.66%, #c9191e 66.66% 100%);
  }
  .cr-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
  }
  .cr-head strong {
    font-family: var(--serif);
    font-size: 1.04rem;
  }
  .cr-close {
    width: 32px;
    height: 32px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    cursor: pointer;
  }
  .cr-body {
    padding: 16px 18px 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .cr-intro {
    margin: 0;
    font-size: 0.86rem;
    color: var(--text-soft);
    line-height: 1.5;
  }
  .cr-kinds {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  @media (max-width: 520px) {
    .cr-kinds { grid-template-columns: 1fr; }
  }
  .cr-kind {
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
  }
  .cr-kind.is-active {
    border-color: var(--blue);
    background: var(--blue);
    color: #ffffff;
  }
  .cr-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .cr-field span {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--text-soft);
  }
  .cr-field input,
  .cr-field textarea {
    width: 100%;
    font-size: 0.86rem;
  }
  .cr-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 2px;
  }
  .cr-note {
    margin: 0;
    font-family: var(--mono);
    font-size: 0.72rem;
    color: var(--muted);
  }
  @media (max-width: 640px) {
    .cr-actions .btn {
      width: 100%;
      justify-content: center;
      min-height: 42px;
    }
  }
</style>
