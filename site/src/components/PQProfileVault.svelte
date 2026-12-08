<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fmtEur, type Locale } from '../i18n/translations';
  import { simPagePath } from '../i18n/simSlugs';
  import {
    calcIR2026,
    calcSalaireBrutNet2026,
    calcNichesFiscales2026,
    calcIFI2026,
    calcPFU2026,
    calcPER2026,
    calcCDHRPurePFU,
  } from '../lib/tax2026';
  import {
    createDefaultProfile,
    setUnlockedProfile,
    type FiscalProfile2026,
  } from '../lib/profileStore';
  import {
    createPQVault,
    unlockPQVault,
    updatePQVaultPayload,
    verifyPQVaultSignature,
    enrollSecurityKey,
    authenticateSecurityKey,
    isWebAuthnAvailable,
    saveVaultToIDB,
    loadVaultFromIDB,
    deleteVaultFromIDB,
    zeroize,
    zeroizeKeyBundle,
    CIPHER_SUITE,
    type PQVaultRecord,
    type UnlockedKeyBundle,
  } from '../lib/pqVault';
  import UnkernelWorkspace from './UnkernelWorkspace.svelte';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const copy = {
    fr: {
      secTitle: 'Créer votre coffre fiscal Post-Quantique',
      secLead: 'Vos données ne quittent jamais votre navigateur. Elles sont chiffrées localement par ML-KEM-1024 (NIST FIPS 203) + X25519 + AES-256-GCM, signées par ML-DSA-87 (FIPS 204) et liées à votre clé de sécurité FIDO2.',
      keyLabel: 'Nom de votre clé de sécurité',
      preferUsb: 'Exiger une clé matérielle USB / NFC (YubiKey, Titan, SoloKey)',
      passOpt: 'Phrase secrète additionnelle (recommandée en défense en profondeur, obligatoire sans PRF)',
      passOnly: 'Phrase secrète forte (min. 10 caractères)',
      btnCreateKey: 'Enrôler ma clé de sécurité & créer le coffre PQ',
      btnCreatePass: 'Créer avec phrase secrète uniquement (ML-KEM-1024)',
      btnImport: 'Importer un fichier .impots-pq.json',
      lockedTitle: 'Coffre fiscal Post-Quantique verrouillé',
      btnUnlockKey: 'Déverrouiller avec ma clé de sécurité',
      btnUnlockPass: 'Déverrouiller le coffre',
      btnExport: 'Exporter .impots-pq.json',
      btnDelete: 'Supprimer le coffre local',
      btnSave: 'Chiffrer & ré-encapsuler (ML-KEM-1024)',
      savedOk: 'Chiffré & signé ML-DSA-87 ✓',
      btnLock: 'Verrouiller & effacer la RAM',
      btnUnkernel: 'Ouvrir dans unkernel.dev (Linux 7.x RAM-only)',
      btnHideUnkernel: 'Masquer la console unkernel.dev',
      sigValid: 'Signature ML-DSA-87 valide ✓',
      sigInvalid: 'Signature ML-DSA-87 invalide !',
      fpLbl: 'Empreinte PQ (SHA-256)',
      modeLbl: 'Mode de déverrouillage',
      synthTitle: 'Synthèse fiscale 2026 calculée localement (noyau Lean 4)',
      tabs: ['Foyer & Salaire', 'Capitaux, PER & Crypto', 'Niches & Dons', 'Patrimoine & Immo', 'Entreprise & Notes'],
      simJump: 'Ouvrir le simulateur détaillé →',
      confirmDel: 'Supprimer définitivement le coffre chiffré local de ce navigateur ?',
    },
    en: {
      secTitle: 'Create your Post-Quantum Fiscal Vault',
      secLead: 'Your financial data never leaves your browser. It is encrypted locally with ML-KEM-1024 (NIST FIPS 203) + X25519 + AES-256-GCM, signed with ML-DSA-87 (FIPS 204), and bound to your FIDO2 Security Key.',
      keyLabel: 'Security key label',
      preferUsb: 'Require external USB / NFC security key (YubiKey, Titan, SoloKey)',
      passOpt: 'Additional passphrase (recommended defense-in-depth; required if key lacks PRF)',
      passOnly: 'Strong passphrase (min. 10 characters)',
      btnCreateKey: 'Enroll Security Key & Create PQ Vault',
      btnCreatePass: 'Create with Passphrase Only (ML-KEM-1024)',
      btnImport: 'Import .impots-pq.json Backup',
      lockedTitle: 'Post-Quantum Fiscal Vault Locked',
      btnUnlockKey: 'Unlock with Security Key',
      btnUnlockPass: 'Unlock Vault',
      btnExport: 'Export .impots-pq.json',
      btnDelete: 'Delete Local Vault',
      btnSave: 'Encrypt & Re-Encapsulate (ML-KEM-1024)',
      savedOk: 'Encrypted & ML-DSA-87 Signed ✓',
      btnLock: 'Lock & Zeroize RAM',
      btnUnkernel: 'Open in unkernel.dev (Linux 7.x RAM-only)',
      btnHideUnkernel: 'Hide unkernel.dev Console',
      sigValid: 'ML-DSA-87 Signature Valid ✓',
      sigInvalid: 'ML-DSA-87 Signature Invalid!',
      fpLbl: 'PQ Fingerprint (SHA-256)',
      modeLbl: 'Unlock Mode',
      synthTitle: 'Personalized 2026 Tax Synthesis (computed locally, Lean 4 parity)',
      tabs: ['Household & Salary', 'Capital, PER & Crypto', 'Tax Credits & Gifts', 'Wealth & Property', 'Business & Notes'],
      simJump: 'Open detailed simulator →',
      confirmDel: 'Permanently delete the encrypted local vault from this browser?',
    },
    de: {
      secTitle: 'Post-Quanten-Steuertresor erstellen',
      secLead: 'Ihre Daten verlassen niemals Ihren Browser. Lokale Verschlüsselung mit ML-KEM-1024 (FIPS 203) + X25519 + AES-256-GCM, Signatur ML-DSA-87 (FIPS 204) und FIDO2-Sicherheitsschlüssel.',
      keyLabel: 'Bezeichnung Sicherheitsschlüssel',
      preferUsb: 'Externen USB-/NFC-Sicherheitsschlüssel erzwingen (YubiKey, Nitrokey)',
      passOpt: 'Zusätzliche Passphrase (empfohlen; Pflicht ohne WebAuthn PRF)',
      passOnly: 'Starke Passphrase (min. 10 Zeichen)',
      btnCreateKey: 'Sicherheitsschlüssel koppeln & Tresor erstellen',
      btnCreatePass: 'Nur mit Passphrase erstellen (ML-KEM-1024)',
      btnImport: 'Backup .impots-pq.json importieren',
      lockedTitle: 'Post-Quanten-Tresor gesperrt',
      btnUnlockKey: 'Mit Sicherheitsschlüssel entsperren',
      btnUnlockPass: 'Tresor entsperren',
      btnExport: 'Export .impots-pq.json',
      btnDelete: 'Lokalen Tresor löschen',
      btnSave: 'Verschlüsseln & neu kapseln (ML-KEM-1024)',
      savedOk: 'Verschlüsselt & ML-DSA-87 signiert ✓',
      btnLock: 'Sperren & RAM löschen',
      btnUnkernel: 'In unkernel.dev öffnen (Linux 7.x RAM-only)',
      btnHideUnkernel: 'unkernel.dev-Konsole ausblenden',
      sigValid: 'ML-DSA-87-Signatur gültig ✓',
      sigInvalid: 'ML-DSA-87-Signatur ungültig!',
      fpLbl: 'PQ-Fingerabdruck (SHA-256)',
      modeLbl: 'Entsperrmodus',
      synthTitle: 'Persönliche Steuersynthese 2026 (lokal berechnet)',
      tabs: ['Haushalt & Gehalt', 'Kapital, PER & Krypto', 'Steuergutschriften', 'Vermögen & Immo', 'Firma & Notizen'],
      simJump: 'Simulator öffnen →',
      confirmDel: 'Verschlüsselten lokalen Tresor dauerhaft aus diesem Browser löschen?',
    },
    es: {
      secTitle: 'Crear bóveda fiscal Post-Cuántica',
      secLead: 'Tus datos nunca salen del navegador. Cifrado local con ML-KEM-1024 (FIPS 203) + X25519 + AES-256-GCM, firma ML-DSA-87 (FIPS 204) y llave de seguridad FIDO2.',
      keyLabel: 'Nombre de la llave de seguridad',
      preferUsb: 'Exigir llave física USB / NFC (YubiKey, Titan, SoloKey)',
      passOpt: 'Frase secreta adicional (recomendada; obligatoria sin PRF)',
      passOnly: 'Frase secreta fuerte (mín. 10 caracteres)',
      btnCreateKey: 'Registrar llave de seguridad y crear bóveda PQ',
      btnCreatePass: 'Crear solo con frase secreta (ML-KEM-1024)',
      btnImport: 'Importar copia .impots-pq.json',
      lockedTitle: 'Bóveda fiscal Post-Cuántica bloqueada',
      btnUnlockKey: 'Desbloquear con llave de seguridad',
      btnUnlockPass: 'Desbloquear bóveda',
      btnExport: 'Exportar .impots-pq.json',
      btnDelete: 'Eliminar bóveda local',
      btnSave: 'Cifrar y re-encapsular (ML-KEM-1024)',
      savedOk: 'Cifrado y firmado ML-DSA-87 ✓',
      btnLock: 'Bloquear y borrar RAM',
      btnUnkernel: 'Abrir en unkernel.dev (Linux 7.x solo RAM)',
      btnHideUnkernel: 'Ocultar consola unkernel.dev',
      sigValid: 'Firma ML-DSA-87 válida ✓',
      sigInvalid: '¡Firma ML-DSA-87 inválida!',
      fpLbl: 'Huella PQ (SHA-256)',
      modeLbl: 'Modo de desbloqueo',
      synthTitle: 'Síntesis fiscal 2026 calculada localmente (Lean 4)',
      tabs: ['Hogar y Salario', 'Capital, PER y Cripto', 'Deducciones y Dons', 'Patrimonio e Inmo', 'Empresa y Notas'],
      simJump: 'Abrir simulador detallado →',
      confirmDel: '¿Eliminar permanentemente la bóveda cifrada local de este navegador?',
    },
  };
  let t = $derived(copy[lang]);

  let loading = $state(false);
  let busy = $state(false);
  let statusMsg = $state('');
  let errorMsg = $state('');
  let webauthnOk = $state(false);

  let vault = $state<PQVaultRecord | null>(null);
  let sigValid = $state(false);
  let unlockedKeys = $state<UnlockedKeyBundle | null>(null);
  let profile = $state<FiscalProfile2026 | null>(null);

  let keyLabel = $state('YubiKey / Passkey impots.dev');
  let preferUsb = $state(false);
  let passphrase = $state('');
  let activeTab = $state(0);
  let savedFlash = $state(false);
  let showUnkernel = $state(false);

  // Reactive 2026 fiscal synthesis when profile is unlocked
  let synth = $derived.by(() => {
    if (!profile) return null;
    const sal = calcSalaireBrutNet2026(profile.salaireBrutAnnuel, profile.estCadre, profile.effectif50Plus, profile.sitIR);
    const ir = calcIR2026(Math.round(sal.netAvantIREuros), profile.sitIR, profile.domIR, profile.fraisPro10);
    const niches = calcNichesFiscales2026(
      profile.depensesEmploiDomicile,
      profile.nbEnfantsCharge,
      profile.depensesGardeEnfant,
      profile.nbEnfantsMoins6Ans,
      profile.autresNichesPlafonnees,
      profile.donColuche,
      profile.donInteretGeneral,
      ir.rni,
      profile.plafondOutreMerSofica,
    );
    const ifi = calcIFI2026(profile.patrimoineImmoNetIFI);
    const pfu = calcPFU2026(profile.dividendesBruts, profile.tmiEstime);
    const per = calcPER2026(profile.perRevenuProN1, profile.perVersement, profile.perReport3Ans, profile.tmiEstime, Math.max(0, profile.tmiEstime - 11));
    const cdhr = calcCDHRPurePFU(profile.dividendesBruts, profile.sitIR.startsWith('couple'), profile.nbEnfantsCharge);
    const irApresNiches = Math.max(0, ir.totalCents / 100 - niches.totalRetenuEuros);
    return { sal, ir, niches, ifi, pfu, per, cdhr, irApresNiches };
  });

  onMount(async () => {
    webauthnOk = isWebAuthnAvailable();
    try {
      const existing = await Promise.race([
        loadVaultFromIDB(),
        new Promise<null>((res) => setTimeout(() => res(null), 1500)),
      ]);
      if (existing) {
        vault = existing;
        sigValid = verifyPQVaultSignature(existing).valid;
      }
    } catch {
      // Private browsing / restricted IDB — keep create/import UI ready
    }
  });

  onDestroy(() => {
    lockVault();
  });

  function lockVault() {
    zeroizeKeyBundle(unlockedKeys);
    unlockedKeys = null;
    profile = null;
    passphrase = '';
    showUnkernel = false;
    setUnlockedProfile(null);
  }

  async function handleCreateWithSecurityKey() {
    errorMsg = '';
    statusMsg = '';
    busy = true;
    try {
      const enrolled = await enrollSecurityKey(keyLabel.trim() || 'FIDO2 Security Key', preferUsb);
      const hasPrf = Boolean(enrolled.prfSecret);
      if (!hasPrf && passphrase.trim().length < 10) {
        throw new Error(
          lang === 'fr'
            ? 'Votre clé / navigateur ne renvoie pas WebAuthn PRF : saisissez aussi une phrase secrète (min. 10 caractères) pour dériver la clé ML-KEM-1024.'
            : 'This authenticator/browser did not return a WebAuthn PRF secret: please also enter a passphrase (min. 10 chars) to derive the ML-KEM-1024 KEK.',
        );
      }
      const initial = createDefaultProfile();
      const res = await createPQVault(initial, {
        unlockMode: hasPrf ? 'webauthn-prf' : 'webauthn-passphrase',
        prfSecret: enrolled.prfSecret,
        passphrase: passphrase.trim() || undefined,
        webauthn: enrolled.meta,
      });
      zeroize(enrolled.prfSecret);
      await saveVaultToIDB(res.vault);
      vault = res.vault;
      sigValid = true;
      unlockedKeys = res.keys;
      profile = initial;
      passphrase = '';
      setUnlockedProfile(initial);
      statusMsg = hasPrf
        ? 'WebAuthn FIDO2 PRF + ML-KEM-1024 + X25519 + ML-DSA-87 ✓'
        : 'WebAuthn FIDO2 + Scrypt + ML-KEM-1024 + X25519 + ML-DSA-87 ✓';
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  async function handleCreatePassphraseOnly() {
    errorMsg = '';
    statusMsg = '';
    if (passphrase.trim().length < 10) {
      errorMsg = lang === 'fr' ? 'Utilisez au moins 10 caractères pour la phrase secrète.' : 'Please use at least 10 characters for your passphrase.';
      return;
    }
    busy = true;
    try {
      const initial = createDefaultProfile();
      const res = await createPQVault(initial, {
        unlockMode: 'passphrase-only',
        passphrase: passphrase.trim(),
      });
      await saveVaultToIDB(res.vault);
      vault = res.vault;
      sigValid = true;
      unlockedKeys = res.keys;
      profile = initial;
      passphrase = '';
      setUnlockedProfile(initial);
      statusMsg = 'Scrypt + ML-KEM-1024 + X25519 + ML-DSA-87 ✓';
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  async function handleUnlock() {
    if (!vault) return;
    errorMsg = '';
    statusMsg = '';
    busy = true;
    try {
      let prfSecret: Uint8Array | undefined;
      if (vault.webauthn) {
        const auth = await authenticateSecurityKey(vault.webauthn.credentialIdB64, vault.webauthn.prfSaltB64);
        if (!auth.verified) throw new Error('Security Key verification failed.');
        prfSecret = auth.prfSecret;
        if (vault.unlockMode === 'webauthn-prf' && !prfSecret) {
          throw new Error('Security key did not return WebAuthn PRF output.');
        }
      }
      const res = await unlockPQVault(vault, {
        prfSecret,
        passphrase: passphrase.trim() || undefined,
      });
      zeroize(prfSecret);
      unlockedKeys = res.keys;
      profile = res.profile;
      passphrase = '';
      setUnlockedProfile(res.profile);
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  async function handleSave() {
    if (!vault || !profile || !unlockedKeys) return;
    errorMsg = '';
    busy = true;
    try {
      const updated = await updatePQVaultPayload(vault, profile, unlockedKeys);
      await saveVaultToIDB(updated);
      vault = updated;
      sigValid = true;
      setUnlockedProfile({ ...profile });
      savedFlash = true;
      setTimeout(() => { savedFlash = false; }, 2400);
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  function handleExport() {
    if (!vault) return;
    const blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `impots-profile-${vault.publicKeys.fingerprintHex.slice(0, 8)}.impots-pq.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFile(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    errorMsg = '';
    try {
      const parsed = JSON.parse(await file.text()) as PQVaultRecord;
      const check = verifyPQVaultSignature(parsed);
      if (!check.valid) throw new Error('Invalid ML-DSA-87 post-quantum signature on imported vault.');
      await saveVaultToIDB(parsed);
      lockVault();
      vault = parsed;
      sigValid = true;
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      input.value = '';
    }
  }

  async function handleDelete() {
    if (typeof window !== 'undefined' && !window.confirm(t.confirmDel)) return;
    lockVault();
    await deleteVaultFromIDB();
    vault = null;
    sigValid = false;
  }
</script>

{#if loading}
  <p class="muted">Chargement du coffre IndexedDB…</p>
{:else if !vault}
  <!-- STATE 1: Create new Post-Quantum Vault -->
  <section class="editorial-panel">
    <span class="eyebrow">{CIPHER_SUITE}</span>
    <h2 style="margin-top:6px;">{t.secTitle}</h2>
    <p class="muted" style="max-width:74ch; margin-bottom:20px;">{t.secLead}</p>

    {#if errorMsg}
      <p class="notice-banner" style="border-color:var(--red); color:var(--red);">{errorMsg}</p>
    {/if}

    <div class="editorial-split-2">
      <div class="editorial-col">
        <span class="eyebrow" style="color:var(--green);">Option 1 · WebAuthn FIDO2 + ML-KEM-1024</span>
        <div class="sim-form-grid" style="grid-template-columns:1fr; margin-top:12px;">
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-key-lbl">{t.keyLabel}</label>
            <input id="pq-key-lbl" type="text" bind:value={keyLabel} />
          </div>
          <div class="sim-field">
            <label class="sim-check">
              <input type="checkbox" bind:checked={preferUsb} />
              {t.preferUsb}
            </label>
          </div>
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-pass-opt">{t.passOpt}</label>
            <input id="pq-pass-opt" type="password" bind:value={passphrase} autocomplete="new-password" />
          </div>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          style="margin-top:14px;"
          disabled={busy || !webauthnOk}
          onclick={handleCreateWithSecurityKey}
        >
          {busy ? '…' : t.btnCreateKey}
        </button>
      </div>

      <div class="editorial-col">
        <span class="eyebrow">Option 2 · Scrypt + ML-KEM-1024 / Import</span>
        <div class="sim-form-grid" style="grid-template-columns:1fr; margin-top:12px;">
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-pass-only">{t.passOnly}</label>
            <input id="pq-pass-only" type="password" bind:value={passphrase} autocomplete="new-password" />
          </div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:14px;">
          <button type="button" class="btn btn-ghost" disabled={busy} onclick={handleCreatePassphraseOnly}>
            {busy ? '…' : t.btnCreatePass}
          </button>
          <label class="btn btn-ghost" style="cursor:pointer;">
            {t.btnImport}
            <input type="file" accept=".json,.impots-pq.json" onchange={handleImportFile} hidden />
          </label>
        </div>
      </div>
    </div>
  </section>

{:else if !profile}
  <!-- STATE 2: Locked Local Vault -->
  <section class="editorial-panel">
    <div class="editorial-panel-head">
      <div>
        <span class="eyebrow">{vault.cipherSuite}</span>
        <h2 style="margin-top:4px;">{t.lockedTitle}</h2>
      </div>
      <span class="proof-ok" style="color:{sigValid ? 'var(--green)' : 'var(--red)'};">
        {sigValid ? t.sigValid : t.sigInvalid}
      </span>
    </div>

    <div class="sim-metrics" style="margin-top:12px;">
      <div class="sim-metric">
        <div class="sim-metric-val" style="font-size:var(--text-sm);">{vault.publicKeys.fingerprintHex}</div>
        <div class="sim-metric-lbl">{t.fpLbl}</div>
      </div>
      <div class="sim-metric">
        <div class="sim-metric-val" style="font-size:var(--text-sm);">{vault.unlockMode}</div>
        <div class="sim-metric-lbl">{t.modeLbl}</div>
      </div>
      <div class="sim-metric">
        <div class="sim-metric-val" style="font-size:var(--text-sm);">{vault.webauthn ? vault.webauthn.keyLabel : 'Passphrase'}</div>
        <div class="sim-metric-lbl">FIDO2 / Auth</div>
      </div>
      <div class="sim-metric">
        <div class="sim-metric-val" style="font-size:var(--text-sm);">{vault.updatedAt.slice(0, 10)}</div>
        <div class="sim-metric-lbl">ML-KEM-1024 Capsule</div>
      </div>
    </div>

    {#if errorMsg}
      <p class="notice-banner" style="border-color:var(--red); color:var(--red);">{errorMsg}</p>
    {/if}

    <div style="max-width:440px; margin-top:16px;">
      {#if vault.unlockMode !== 'webauthn-prf'}
        <div class="sim-field" style="margin-bottom:12px;">
          <label class="sim-field-lbl" for="pq-unlock-pass">{t.passOnly}</label>
          <input id="pq-unlock-pass" type="password" bind:value={passphrase} autocomplete="current-password" onkeydown={(e) => e.key === 'Enter' && handleUnlock()} />
        </div>
      {:else}
        <div class="sim-field" style="margin-bottom:12px;">
          <label class="sim-field-lbl" for="pq-unlock-opt">{t.passOpt}</label>
          <input id="pq-unlock-opt" type="password" bind:value={passphrase} autocomplete="current-password" onkeydown={(e) => e.key === 'Enter' && handleUnlock()} />
        </div>
      {/if}
      <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
        <button type="button" class="btn btn-primary" disabled={busy} onclick={handleUnlock}>
          {busy ? '…' : vault.webauthn ? t.btnUnlockKey : t.btnUnlockPass}
        </button>
        <button type="button" class="btn btn-ghost" onclick={handleExport}>{t.btnExport}</button>
        <label class="btn btn-ghost" style="cursor:pointer;">
          {t.btnImport}
          <input type="file" accept=".json,.impots-pq.json" onchange={handleImportFile} hidden />
        </label>
        <button type="button" class="sim-reset-btn" style="color:var(--red);" onclick={handleDelete}>{t.btnDelete}</button>
      </div>
    </div>
  </section>

{:else}
  <!-- STATE 3: Unlocked Post-Quantum Profile Workbench -->
  <section class="editorial-panel">
    <div class="editorial-panel-head" style="flex-wrap:wrap; gap:12px;">
      <div>
        <span class="eyebrow" style="color:var(--green);">
          {statusMsg || `${vault.unlockMode} · ${t.sigValid}`} · FP {vault.publicKeys.fingerprintHex.slice(0, 12)}
        </span>
        <h2 style="margin-top:4px;">{profile.label}</h2>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
        <button type="button" class="btn btn-primary" disabled={busy} onclick={handleSave}>
          {savedFlash ? t.savedOk : busy ? '…' : t.btnSave}
        </button>
        <button type="button" class="btn btn-ghost" onclick={handleExport}>{t.btnExport}</button>
        <button type="button" class="btn btn-ghost" onclick={() => (showUnkernel = !showUnkernel)}>
          {showUnkernel ? t.btnHideUnkernel : t.btnUnkernel}
        </button>
        <button type="button" class="sim-reset-btn" style="color:var(--red);" onclick={lockVault}>{t.btnLock}</button>
      </div>
    </div>

    {#if errorMsg}
      <p class="notice-banner" style="border-color:var(--red); color:var(--red);">{errorMsg}</p>
    {/if}

    <!-- Live Personalized 2026 Tax Synthesis -->
    {#if synth}
      <div style="margin-top:14px;">
        <span class="eyebrow">{t.synthTitle}</span>
        <div class="sim-metrics" style="margin-top:8px;">
          <div class="sim-metric">
            <div class="sim-metric-val is-good">{fmtEur(synth.sal.netMensuelApresIR, lang, 0)}</div>
            <div class="sim-metric-lbl">Net mensuel après IR · <a href={simPagePath('SALAIRE', lang)}>RGDU</a></div>
          </div>
          <div class="sim-metric">
            <div class="sim-metric-val">{fmtEur(synth.irApresNiches, lang, 0)}</div>
            <div class="sim-metric-lbl">IR net après niches ({fmtEur(synth.niches.totalRetenuEuros, lang, 0)})</div>
          </div>
          <div class="sim-metric">
            <div class="sim-metric-val {synth.sal.above3Smic ? 'is-alert' : ''}">{fmtEur(synth.sal.superbrutEuros, lang, 0)}</div>
            <div class="sim-metric-lbl">Superbrut employeur (RGDU −{fmtEur(synth.sal.rgduReductionEuros, lang, 0)})</div>
          </div>
          <div class="sim-metric">
            <div class="sim-metric-val {synth.ifi.ifiEuros > 0 ? 'is-alert' : 'is-good'}">{fmtEur(synth.ifi.ifiEuros, lang, 0)}</div>
            <div class="sim-metric-lbl">IFI 2026 · PER cap {fmtEur(synth.per.plafondAnnuel, lang, 0)}</div>
          </div>
        </div>
      </div>
    {/if}

    <!-- 5-Section Profile Form -->
    <div class="controls pill-rail" role="tablist" style="margin-top:20px;">
      {#each t.tabs as tabLbl, idx}
        <button type="button" role="tab" aria-selected={activeTab === idx} class="pill" class:active={activeTab === idx} onclick={() => (activeTab = idx)}>
          {tabLbl}
        </button>
      {/each}
    </div>

    {#if activeTab === 0}
      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-lbl">Nom du profil</label>
          <input id="pf-lbl" type="text" bind:value={profile.label} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-sit">Situation familiale (CGI 194)</label>
          <select id="pf-sit" bind:value={profile.sitIR}>
            <option value="celib">Célibataire (1 part)</option>
            <option value="celib1">Célibataire + 1 enfant (1,5 part)</option>
            <option value="couple">Marié / PACS (2 parts)</option>
            <option value="couple1">Couple + 1 enfant (2,5 parts)</option>
            <option value="couple2">Couple + 2 enfants (3 parts)</option>
            <option value="couple3">Couple + 3 enfants (4 parts)</option>
            <option value="parentIsole1">Parent isolé (2 parts)</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-dom">Zone fiscale</label>
          <select id="pf-dom" bind:value={profile.domIR}>
            <option value="metro">Métropole</option>
            <option value="dom30">DOM -30 % (Guadeloupe/Martinique/Réunion)</option>
            <option value="dom40">Guyane / Mayotte -40 %</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-sal">Salaire brut annuel (€)</label>
          <input id="pf-sal" type="number" step="500" bind:value={profile.salaireBrutAnnuel} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-enf">Enfants à charge</label>
          <input id="pf-enf" type="number" min="0" max="10" bind:value={profile.nbEnfantsCharge} />
        </div>
        <div class="sim-field">
          <label class="sim-check"><input type="checkbox" bind:checked={profile.estCadre} /> Statut Cadre (~25 %)</label>
          <label class="sim-check"><input type="checkbox" bind:checked={profile.effectif50Plus} /> Entreprise ≥ 50 salariés</label>
          <label class="sim-check"><input type="checkbox" bind:checked={profile.fraisPro10} /> Abattement 10 % frais pro</label>
        </div>
      </div>
    {:else if activeTab === 1}
      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-div">Dividendes / capitaux bruts (€)</label>
          <input id="pf-div" type="number" step="500" bind:value={profile.dividendesBruts} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-tmi">TMI estimée (%)</label>
          <select id="pf-tmi" bind:value={profile.tmiEstime}>
            <option value={0}>0 %</option>
            <option value={11}>11 %</option>
            <option value={30}>30 %</option>
            <option value={41}>41 %</option>
            <option value={45}>45 %</option>
          </select>
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-perr">Revenu pro N-1 PER (€)</label>
          <input id="pf-perr" type="number" step="1000" bind:value={profile.perRevenuProN1} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-perv">Versement PER 2026 (€)</label>
          <input id="pf-perv" type="number" step="500" bind:value={profile.perVersement} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-cr">Cessions crypto annuelles (€)</label>
          <input id="pf-cr" type="number" step="100" bind:value={profile.cryptoCession} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-bsp">Gain BSPCE / AGA (€)</label>
          <input id="pf-bsp" type="number" step="1000" bind:value={profile.bspceGain} />
        </div>
      </div>
    {:else if activeTab === 2}
      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-domd">Emploi à domicile (Art. 199 sexdecies, €)</label>
          <input id="pf-domd" type="number" step="250" bind:value={profile.depensesEmploiDomicile} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-gar">Garde enfant &lt; 6 ans (€)</label>
          <input id="pf-gar" type="number" step="250" bind:value={profile.depensesGardeEnfant} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-ng">Nombre d’enfants &lt; 6 ans</label>
          <input id="pf-ng" type="number" min="0" max="6" bind:value={profile.nbEnfantsMoins6Ans} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-au">Autres niches plafonnées (€)</label>
          <input id="pf-au" type="number" step="250" bind:value={profile.autresNichesPlafonnees} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-col">Don Coluche 75 % (hors plafond 10 k€, €)</label>
          <input id="pf-col" type="number" step="100" bind:value={profile.donColuche} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-gen">Don intérêt général 66 % (€)</label>
          <input id="pf-gen" type="number" step="100" bind:value={profile.donInteretGeneral} />
        </div>
        <div class="sim-field is-wide">
          <label class="sim-check"><input type="checkbox" bind:checked={profile.plafondOutreMerSofica} /> Plafond majoré 18 000 € (Outre-mer / SOFICA)</label>
        </div>
      </div>
    {:else if activeTab === 3}
      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-ifi">Patrimoine immobilier net taxable IFI (€)</label>
          <input id="pf-ifi" type="number" step="10000" bind:value={profile.patrimoineImmoNetIFI} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-dmto">Projet d’achat immobilier (€)</label>
          <input id="pf-dmto" type="number" step="5000" bind:value={profile.dmtoPrixProjet} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-loy">Loyers bruts annuels (€)</label>
          <input id="pf-loy" type="number" step="500" bind:value={profile.lmnpLoyers} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-avp">Assurance-vie : primes versées (€)</label>
          <input id="pf-avp" type="number" step="5000" bind:value={profile.avPrimes} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-avg">Assurance-vie : plus-values (€)</label>
          <input id="pf-avg" type="number" step="5000" bind:value={profile.avGains} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-don">Donation / démembrement prévu (€)</label>
          <input id="pf-don" type="number" step="10000" bind:value={profile.donationValeur} />
        </div>
      </div>
    {:else}
      <div class="sim-form-grid">
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-bud">Budget rémunération dirigeant SASU/EURL (€)</label>
          <input id="pf-bud" type="number" step="5000" bind:value={profile.dirigeantBudget} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-cap">Capital social EURL (€)</label>
          <input id="pf-cap" type="number" step="500" bind:value={profile.eurlCapitalSocial} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-ca">Chiffre d’affaires entreprise (€)</label>
          <input id="pf-ca" type="number" step="2000" bind:value={profile.entrepriseCA} />
        </div>
        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-ben">Bénéfice imposable IS (€)</label>
          <input id="pf-ben" type="number" step="2000" bind:value={profile.entrepriseBeneficeIS} />
        </div>
        <div class="sim-field is-wide">
          <label class="sim-field-lbl" for="pf-notes">Notes fiscales privées (chiffrées ML-KEM-1024 + AES-256-GCM)</label>
          <textarea id="pf-notes" bind:value={profile.notes} rows="3"></textarea>
        </div>
      </div>
    {/if}

    <div style="display:flex; flex-wrap:wrap; gap:14px; margin-top:20px; padding-top:14px; border-top:1px solid var(--border); font-size:var(--text-xs); font-family:var(--mono);">
      <span class="muted">{t.simJump}</span>
      <a href={simPagePath('SALAIRE', lang)}>Salaire & RGDU</a>
      <a href={simPagePath('IR', lang)}>IR 2026</a>
      <a href={simPagePath('NICHES', lang)}>Niches 10k/18k €</a>
      <a href={simPagePath('PFU', lang)}>PFU 31,4 %</a>
      <a href={simPagePath('IFI', lang)}>IFI</a>
      <a href={simPagePath('PER', lang)}>PER</a>
      <a href={simPagePath('DIR', lang)}>SASU/EURL</a>
    </div>
  </section>

  {#if showUnkernel}
    <section class="editorial-panel" style="margin-top:24px;">
      <span class="eyebrow">unkernel.dev · Montage 9p RAM-only : /impots/profile.json</span>
      <h2 style="margin-top:4px;">Console Linux 7.x liée à votre profil déchiffré</h2>
      <UnkernelWorkspace lang={lang} />
    </section>
  {/if}
{/if}
