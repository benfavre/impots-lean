<script lang="ts">
  import type { Locale } from '../i18n/translations';

  export type PresetKind = 'jeune' | 'famille' | 'patrimoine' | 'dirigeant';

  interface Props {
    lang?: Locale;
    onFinish: (opts?: { preset?: PresetKind; openProfile?: boolean }) => void;
  }

  let { lang = 'fr', onFinish }: Props = $props();
  let step = $state(0);

  const copy = {
    fr: {
      skip: 'Passer',
      back: '← Retour',
      next: 'Suivant →',
      stepOf: (i: number) => `Étape ${i + 1} sur 3`,
      steps: [
        {
          art: '/art/plate-cockpit.webp',
          artAlt: 'Illustration balance fiscale et compas',
          title: 'Votre bilan fiscal 2026, au centime près',
          body: 'Ce panneau calcule en direct votre salaire net, votre impôt sur le revenu, vos 12 aides publiques, vos optimisations légales et vos droits de succession.',
          points: [
            { title: 'Salaire net & impôt 2026', desc: 'Formules officielles vérifiées mathématiquement sur la loi.' },
            { title: '12 aides & économies détectées', desc: 'CAF, crédits d’impôt, PER, dons et assurance-vie.' },
            { title: 'Export PDF A4 & partage', desc: 'Téléchargez votre dossier ou partagez-le en 1 clic.' },
          ],
        },
        {
          art: '/art/plate-profile-flow.webp',
          artAlt: 'Schéma du chiffrement local sans serveur',
          title: '100 % privé : rien ne quitte votre appareil',
          body: 'Aucun compte à créer, aucun serveur distant et zéro traceur. Chaque calcul s’exécute directement dans votre navigateur.',
          points: [
            { title: 'Calculs 100 % locaux', desc: 'Vos revenus et votre patrimoine ne sont jamais envoyés en ligne.' },
            { title: 'Coffre chiffré optionnel', desc: 'Sauvegardez localement avec votre Passkey (Touch ID / Windows Hello).' },
            { title: 'Effaçable à tout moment', desc: 'Testez librement : verrouillez ou réinitialisez en 1 clic.' },
          ],
        },
        {
          art: '/art/plate-wealth-flow.webp',
          artAlt: 'Illustration patrimoine et transmission',
          title: 'Choisissez comment démarrer',
          body: 'Cliquez sur un profil proche de votre situation pour explorer un bilan complet, ou saisissez directement vos chiffres.',
          points: [],
        },
      ],
      presets: [
        { id: 'jeune' as PresetKind, title: 'Jeune actif', sub: '36 k€ brut · Locataire' },
        { id: 'famille' as PresetKind, title: 'Famille (2 enf.)', sub: '74 k€ · Propriétaire' },
        { id: 'patrimoine' as PresetKind, title: 'Patrimoine', sub: '118 k€ · Immo & AV' },
        { id: 'dirigeant' as PresetKind, title: 'Dirigeant SASU', sub: '95 k€ · Salaire / Div.' },
      ],
      ctaCustom: 'Saisir mes propres chiffres →',
      ctaDemo: 'Voir le bilan démo',
    },
    en: {
      skip: 'Skip',
      back: '← Back',
      next: 'Next →',
      stepOf: (i: number) => `Step ${i + 1} of 3`,
      steps: [
        {
          art: '/art/plate-cockpit.webp',
          artAlt: 'Illustration of fiscal balance scale and compass',
          title: 'Your 2026 French tax summary, to the cent',
          body: 'This panel computes your take-home pay, income tax, 12 claimable benefits, legal tax optimizations, and estate tax live as you browse.',
          points: [
            { title: 'Net salary & 2026 IR', desc: 'Official statutory formulas formally verified in Lean 4.' },
            { title: '12 benefits & tax levers', desc: 'CAF, tax credits, PER retirement, charity, and life insurance.' },
            { title: 'A4 PDF dossier & sharing', desc: 'Download a printable report or encrypted link in 1 click.' },
          ],
        },
        {
          art: '/art/plate-profile-flow.webp',
          artAlt: 'Diagram of local zero-server encryption flow',
          title: '100% private: nothing leaves your device',
          body: 'No account to create, no remote database, and zero trackers. Every calculation runs strictly inside your browser.',
          points: [
            { title: 'Zero server uploads', desc: 'Your salary and assets never travel over the network.' },
            { title: 'Optional local encrypted vault', desc: 'Save locally with your browser Passkey (Touch ID / Windows Hello).' },
            { title: 'Erase anytime', desc: 'Try freely and lock or wipe your session in 1 click.' },
          ],
        },
        {
          art: '/art/plate-wealth-flow.webp',
          artAlt: 'Illustration of property and wealth planning',
          title: 'Choose how to get started',
          body: 'Pick a realistic starting profile to explore your 2026 summary right away, or enter your own numbers directly.',
          points: [],
        },
      ],
      presets: [
        { id: 'jeune' as PresetKind, title: 'Young professional', sub: '€36k gross · Tenant' },
        { id: 'famille' as PresetKind, title: 'Family (2 kids)', sub: '€74k · Homeowner' },
        { id: 'patrimoine' as PresetKind, title: 'Wealth & Estate', sub: '€118k · Property & AV' },
        { id: 'dirigeant' as PresetKind, title: 'SASU Founder', sub: '€95k · Pay / Dividends' },
      ],
      ctaCustom: 'Enter my own numbers →',
      ctaDemo: 'Open demo overview',
    },
    de: {
      skip: 'Überspringen',
      back: '← Zurück',
      next: 'Weiter →',
      stepOf: (i: number) => `Schritt ${i + 1} von 3`,
      steps: [
        {
          art: '/art/plate-cockpit.webp',
          artAlt: 'Illustration Steuerwaage und Zirkel',
          title: 'Ihre französische Steuerbilanz 2026, centgenau',
          body: 'Dieses Panel berechnet live Ihr Nettogehalt, Ihre Einkommensteuer, 12 staatliche Hilfen, Steueroptimierungen und Erbschaftsteuer.',
          points: [
            { title: 'Nettogehalt & ESt 2026', desc: 'Offizielle Formeln, formal verifiziert in Lean 4.' },
            { title: '12 Hilfen & Einsparungen', desc: 'CAF, Steuergutschriften, PER, Spenden und Lebensversicherung.' },
            { title: 'PDF-Export & Teilen', desc: 'Druckfertiges A4-Dossier oder verschlüsselter Link.' },
          ],
        },
        {
          art: '/art/plate-profile-flow.webp',
          artAlt: 'Diagramm lokaler Verschlüsselung ohne Server',
          title: '100 % privat: nichts verlässt Ihr Gerät',
          body: 'Kein Konto, kein Server und null Tracker. Alle Berechnungen laufen ausschließlich lokal in Ihrem Browser.',
          points: [
            { title: '0 Bytes an Server', desc: 'Ihre Zahlen werden niemals ins Internet übertragen.' },
            { title: 'Lokaler Tresor (optional)', desc: 'Lokal geschützt per Passkey (Touch ID / Windows Hello).' },
            { title: 'Jederzeit löschbar', desc: 'Frei testen und mit 1 Klick sperren oder zurücksetzen.' },
          ],
        },
        {
          art: '/art/plate-wealth-flow.webp',
          artAlt: 'Illustration Vermögen und Nachfolge',
          title: 'Wie möchten Sie starten?',
          body: 'Wählen Sie ein Beispielprofil für einen sofortigen Überblick oder geben Sie direkt Ihre eigenen Zahlen ein.',
          points: [],
        },
      ],
      presets: [
        { id: 'jeune' as PresetKind, title: 'Berufseinsteiger', sub: '36k € · Mieter' },
        { id: 'famille' as PresetKind, title: 'Familie (2 Kinder)', sub: '74k € · Eigentümer' },
        { id: 'patrimoine' as PresetKind, title: 'Vermögen', sub: '118k € · Immo & AV' },
        { id: 'dirigeant' as PresetKind, title: 'Gründer SASU', sub: '95k € · Gehalt / Div.' },
      ],
      ctaCustom: 'Eigene Zahlen eingeben →',
      ctaDemo: 'Demo-Bilanz öffnen',
    },
    es: {
      skip: 'Omitir',
      back: '← Atrás',
      next: 'Siguiente →',
      stepOf: (i: number) => `Paso ${i + 1} de 3`,
      steps: [
        {
          art: '/art/plate-cockpit.webp',
          artAlt: 'Ilustración de balanza fiscal y compás',
          title: 'Tu balance fiscal 2026 en Francia, al céntimo',
          body: 'Este panel calcula al instante tu salario neto, IRPF, 12 ayudas públicas, optimizaciones legales y derechos de sucesión.',
          points: [
            { title: 'Salario neto e IRPF 2026', desc: 'Fórmulas oficiales verificadas matemáticamente en Lean 4.' },
            { title: '12 ayudas y ahorros', desc: 'CAF, créditos fiscales, PER, donaciones y seguro de vida.' },
            { title: 'Exportar PDF A4 y compartir', desc: 'Dossier imprimible o enlace cifrado en 1 clic.' },
          ],
        },
        {
          art: '/art/plate-profile-flow.webp',
          artAlt: 'Esquema de cifrado local sin servidor',
          title: '100 % privado: nada sale de tu dispositivo',
          body: 'Sin cuenta, sin servidor remoto y cero rastreadores. Todos los cálculos se ejecutan en tu navegador.',
          points: [
            { title: '0 bytes al servidor', desc: 'Tus ingresos y bienes nunca viajan por la red.' },
            { title: 'Bóveda cifrada opcional', desc: 'Guarda localmente con tu Passkey (Touch ID / Windows Hello).' },
            { title: 'Borrable en 1 clic', desc: 'Prueba libremente y limpia o bloquea cuando quieras.' },
          ],
        },
        {
          art: '/art/plate-wealth-flow.webp',
          artAlt: 'Ilustración de patrimonio y sucesión',
          title: 'Elige cómo empezar',
          body: 'Selecciona un perfil cercano a tu situación para ver un balance completo al instante, o introduce tus propios datos.',
          points: [],
        },
      ],
      presets: [
        { id: 'jeune' as PresetKind, title: 'Joven activo', sub: '36k € · Inquilino' },
        { id: 'famille' as PresetKind, title: 'Familia (2 hijos)', sub: '74k € · Propietario' },
        { id: 'patrimoine' as PresetKind, title: 'Patrimonio', sub: '118k € · Inmo y AV' },
        { id: 'dirigeant' as PresetKind, title: 'Fundador SASU', sub: '95k € · Salario / Div.' },
      ],
      ctaCustom: 'Introducir mis datos →',
      ctaDemo: 'Ver balance demo',
    },
  };

  let t = $derived(copy[lang]);
  let current = $derived(t.steps[step]);
</script>

<div class="ob-wrap">
  <div class="ob-top">
    <div class="ob-progress">
      <span class="ob-step-lbl">{t.stepOf(step)}</span>
      <div class="ob-dots" role="tablist" aria-label="Étapes du guide">
        {#each [0, 1, 2] as idx}
          <button
            type="button"
            role="tab"
            class="ob-dot {step === idx ? 'is-active' : step > idx ? 'is-done' : ''}"
            onclick={() => { step = idx; }}
            aria-label={t.stepOf(idx)}
            aria-selected={step === idx}
          ></button>
        {/each}
      </div>
    </div>
    <button type="button" class="ob-skip" onclick={() => onFinish()}>
      {t.skip}
    </button>
  </div>

  <div class="ob-body">
    <figure class="ob-art {step === 1 ? 'is-wide' : ''}">
      <img src={current.art} alt={current.artAlt} decoding="async" />
    </figure>

    <h3 class="ob-title">{current.title}</h3>
    <p class="ob-desc">{current.body}</p>

    {#if current.points.length > 0}
      <ul class="ob-points">
        {#each current.points as pt, i}
          <li>
            <span class="ob-pt-num">0{i + 1}</span>
            <div class="ob-pt-copy">
              <strong>{pt.title}</strong>
              <span>{pt.desc}</span>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="ob-presets">
        {#each t.presets as p}
          <button
            type="button"
            class="ob-preset-card"
            onclick={() => onFinish({ preset: p.id })}
          >
            <strong>{p.title}</strong>
            <span>{p.sub}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="ob-foot">
    {#if step > 0}
      <button type="button" class="ob-btn-ghost" onclick={() => { step -= 1; }}>
        {t.back}
      </button>
    {:else}
      <span></span>
    {/if}

    {#if step < 2}
      <button type="button" class="ob-btn-primary" onclick={() => { step += 1; }}>
        {t.next}
      </button>
    {:else}
      <div class="ob-final-actions">
        <button type="button" class="ob-btn-ghost" onclick={() => onFinish()}>
          {t.ctaDemo}
        </button>
        <button type="button" class="ob-btn-primary" onclick={() => onFinish({ openProfile: true })}>
          {t.ctaCustom}
        </button>
      </div>
    {/if}
  </div>
</div>

<style>
  .ob-wrap {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--bg);
  }
  .ob-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
    flex-shrink: 0;
  }
  .ob-progress {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ob-step-lbl {
    font-family: var(--mono);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--blue);
  }
  .ob-dots {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .ob-dot {
    width: 18px;
    height: 5px;
    border-radius: 99px;
    border: none;
    background: var(--border);
    cursor: pointer;
    padding: 0;
    transition: background 0.16s ease, width 0.16s ease;
  }
  .ob-dot.is-done {
    background: rgba(0, 0, 145, 0.35);
  }
  .ob-dot.is-active {
    width: 28px;
    background: var(--blue);
  }
  .ob-skip {
    background: transparent;
    border: none;
    padding: 4px 6px;
    font-family: var(--sans);
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--muted);
    cursor: pointer;
  }
  .ob-skip:hover {
    color: var(--text);
  }

  .ob-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 16px 16px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ob-art {
    margin: 0;
    padding: 14px 16px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ob-art img {
    display: block;
    max-height: 150px;
    width: auto;
    max-width: 100%;
    object-fit: contain;
  }
  .ob-art.is-wide img {
    max-height: 112px;
    width: 100%;
  }

  .ob-title {
    margin: 2px 0 0;
    font-family: var(--serif);
    font-size: 1.2rem;
    font-weight: 600;
    line-height: 1.24;
    color: var(--text);
  }
  .ob-desc {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.54;
    color: var(--text-soft);
  }

  .ob-points {
    list-style: none;
    margin: 2px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ob-points li {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 11px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface);
  }
  .ob-pt-num {
    font-family: var(--mono);
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--blue);
    line-height: 1.35;
    flex-shrink: 0;
  }
  .ob-pt-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .ob-pt-copy strong {
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--text);
    line-height: 1.28;
  }
  .ob-pt-copy span {
    font-size: 0.76rem;
    color: var(--text-soft);
    line-height: 1.4;
  }

  .ob-presets {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-top: 2px;
  }
  .ob-preset-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    padding: 11px 12px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface);
    text-align: left;
    cursor: pointer;
    transition: border-color 0.14s ease, transform 0.14s ease, background 0.14s ease;
  }
  .ob-preset-card:hover {
    border-color: var(--blue);
    background: var(--surface-2);
    transform: translateY(-1px);
  }
  .ob-preset-card strong {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--text);
  }
  .ob-preset-card span {
    font-family: var(--mono);
    font-size: 0.71rem;
    color: var(--blue);
  }

  .ob-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 11px 14px;
    border-top: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
  }
  .ob-final-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }
  .ob-btn-primary {
    padding: 8px 14px;
    border-radius: 6px;
    border: 1px solid var(--blue);
    background: var(--blue);
    color: #ffffff;
    font-family: var(--sans);
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
  }
  .ob-btn-primary:hover {
    opacity: 0.92;
  }
  .ob-btn-ghost {
    padding: 8px 11px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .ob-btn-ghost:hover {
    border-color: var(--blue);
    color: var(--text);
  }
</style>
