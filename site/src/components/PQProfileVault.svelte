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
    getGuestDraft,
    clearGuestDraft,
    getUnlockedSession,
    setUnlockedSession,
    updateSessionProfile,
    lockAndZeroizeSession,
    subscribeUnlockedSession,
    normalizeProfile,
    type FiscalProfile2026,
  } from '../lib/profileStore';
  import { computeEstateAndSuccession, computeTaxOptimizations, syncDerivedProfileTotals } from '../lib/wealthOptimizer';
  import { computeClaimableAides2026 } from '../lib/aides2026';
  import { downloadFiscalDossierPdf, printFiscalDossier } from '../lib/pdfReport';
  import {
    createPQVault,
    unlockPQVault,
    updatePQVaultPayload,
    verifyPQVaultSignature,
    enrollSecurityKey,
    authenticateSecurityKey,
    detectPasskeySupport,
    saveVaultToIDB,
    loadVaultFromIDB,
    deleteVaultFromIDB,
    zeroize,
    CIPHER_SUITE,
    type AuthenticatorKind,
    type PasskeyCapabilities,
    type PQVaultRecord,
    type UnlockedKeyBundle,
    type WebAuthnKeyMeta,
  } from '../lib/pqVault';
  import UnkernelWorkspace from './UnkernelWorkspace.svelte';

  interface Props {
    lang?: Locale;
  }
  let { lang = 'fr' }: Props = $props();

  const copy = {
    fr: {
      secTitle: 'Créer votre coffre fiscal Post-Quantique',
      secLead: 'Vos données ne quittent jamais votre navigateur. Elles sont chiffrées localement par ML-KEM-1024 (NIST FIPS 203) + X25519 + AES-256-GCM, signées par ML-DSA-87 (FIPS 204) et liées à votre Passkey navigateur ou clé de sécurité FIDO2.',
      modePasskey: 'Passkey navigateur (Touch ID, Windows Hello, iCloud, Chrome, 1Password)',
      modeSecKey: 'Clé de sécurité matérielle USB / NFC (YubiKey, Titan, SoloKey)',
      passkeyDetected: 'Passkey navigateur détectée sur cet appareil ✓',
      passkeyFallbackNote: 'Votre Passkey a bien été enregistrée mais ce fournisseur ne renvoie pas encore WebAuthn PRF : saisissez une phrase secrète compagnon (min. 10 car.) pour finaliser sans re-scanner.',
      keyLabel: 'Nom de votre Passkey / clé',
      passOpt: 'Phrase secrète additionnelle (optionnelle si PRF supporté, défense en profondeur)',
      passOnly: 'Phrase secrète forte (min. 10 caractères)',
      btnCreatePasskey: 'Créer avec une Passkey navigateur (ML-KEM-1024)',
      btnCreateKey: 'Enrôler ma clé USB / NFC & créer le coffre PQ',
      btnFinalizePending: 'Finaliser le coffre avec ma Passkey + phrase secrète',
      btnCreatePass: 'Créer avec phrase secrète uniquement (ML-KEM-1024)',
      btnImport: 'Importer un fichier .impots-pq.json',
      lockedTitle: 'Coffre fiscal Post-Quantique verrouillé',
      btnUnlockPasskey: 'Déverrouiller avec ma Passkey',
      btnUnlockKey: 'Déverrouiller avec ma clé de sécurité',
      btnUnlockDiscover: 'Autre Passkey synchronisée',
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
      secLead: 'Your financial data never leaves your browser. It is encrypted locally with ML-KEM-1024 (NIST FIPS 203) + X25519 + AES-256-GCM, signed with ML-DSA-87 (FIPS 204), and bound to your Browser Passkey or FIDO2 Security Key.',
      modePasskey: 'Browser Passkey (Touch ID, Windows Hello, iCloud, Chrome, 1Password)',
      modeSecKey: 'Hardware Security Key USB / NFC (YubiKey, Titan, SoloKey)',
      passkeyDetected: 'Browser Passkey authenticator available on this device ✓',
      passkeyFallbackNote: 'Your Passkey is enrolled, but this provider did not return WebAuthn PRF: enter a companion passphrase (min. 10 chars) below to finish without re-scanning.',
      keyLabel: 'Passkey / Security key label',
      passOpt: 'Additional passphrase (optional when PRF is supported; defense-in-depth)',
      passOnly: 'Strong passphrase (min. 10 characters)',
      btnCreatePasskey: 'Create with Browser Passkey (ML-KEM-1024)',
      btnCreateKey: 'Enroll USB / NFC Security Key & Create Vault',
      btnFinalizePending: 'Finish Vault with Enrolled Passkey + Passphrase',
      btnCreatePass: 'Create with Passphrase Only (ML-KEM-1024)',
      btnImport: 'Import .impots-pq.json Backup',
      lockedTitle: 'Post-Quantum Fiscal Vault Locked',
      btnUnlockPasskey: 'Unlock with Passkey',
      btnUnlockKey: 'Unlock with Security Key',
      btnUnlockDiscover: 'Use Synced Passkey',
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
      secLead: 'Ihre Daten verlassen niemals Ihren Browser. Lokale Verschlüsselung mit ML-KEM-1024 (FIPS 203) + X25519 + AES-256-GCM, ML-DSA-87 (FIPS 204) und Browser-Passkey oder FIDO2-Sicherheitsschlüssel.',
      modePasskey: 'Browser-Passkey (Touch ID, Windows Hello, iCloud, Chrome, 1Password)',
      modeSecKey: 'Hardware-Sicherheitsschlüssel USB / NFC (YubiKey, Nitrokey)',
      passkeyDetected: 'Browser-Passkey auf diesem Gerät verfügbar ✓',
      passkeyFallbackNote: 'Passkey wurde registriert, liefert aber kein WebAuthn PRF: geben Sie eine Begleit-Passphrase (min. 10 Zeichen) ein.',
      keyLabel: 'Passkey- / Schlüsselname',
      passOpt: 'Zusätzliche Passphrase (optional bei PRF; Defense-in-Depth)',
      passOnly: 'Starke Passphrase (min. 10 Zeichen)',
      btnCreatePasskey: 'Mit Browser-Passkey erstellen (ML-KEM-1024)',
      btnCreateKey: 'USB-/NFC-Schlüssel koppeln & Tresor erstellen',
      btnFinalizePending: 'Tresor mit Passkey + Passphrase abschließen',
      btnCreatePass: 'Nur mit Passphrase erstellen (ML-KEM-1024)',
      btnImport: 'Backup .impots-pq.json importieren',
      lockedTitle: 'Post-Quanten-Tresor gesperrt',
      btnUnlockPasskey: 'Mit Passkey entsperren',
      btnUnlockKey: 'Mit Sicherheitsschlüssel entsperren',
      btnUnlockDiscover: 'Synchronisierte Passkey wählen',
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
      secLead: 'Tus datos nunca salen del navegador. Cifrado local con ML-KEM-1024 (FIPS 203) + X25519 + AES-256-GCM, firma ML-DSA-87 (FIPS 204) y Passkey del navegador o llave FIDO2.',
      modePasskey: 'Passkey del navegador (Touch ID, Windows Hello, iCloud, Chrome, 1Password)',
      modeSecKey: 'Llave de seguridad física USB / NFC (YubiKey, Titan, SoloKey)',
      passkeyDetected: 'Passkey del navegador disponible en este dispositivo ✓',
      passkeyFallbackNote: 'Tu Passkey se registró correctamente, pero este proveedor no devuelve WebAuthn PRF: introduce una frase secreta compañera (mín. 10 car.) para finalizar.',
      keyLabel: 'Nombre de la Passkey / llave',
      passOpt: 'Frase secreta adicional (opcional con PRF; defensa en profundidad)',
      passOnly: 'Frase secreta fuerte (mín. 10 caracteres)',
      btnCreatePasskey: 'Crear con Passkey del navegador (ML-KEM-1024)',
      btnCreateKey: 'Registrar llave USB / NFC y crear bóveda',
      btnFinalizePending: 'Finalizar bóveda con Passkey + frase secreta',
      btnCreatePass: 'Crear solo con frase secreta (ML-KEM-1024)',
      btnImport: 'Importar copia .impots-pq.json',
      lockedTitle: 'Bóveda fiscal Post-Cuántica bloqueada',
      btnUnlockPasskey: 'Desbloquear con Passkey',
      btnUnlockKey: 'Desbloquear con llave de seguridad',
      btnUnlockDiscover: 'Otra Passkey sincronizada',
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
  let passkeyCaps = $state<PasskeyCapabilities>({ webauthn: false, platformPasskey: false, conditionalMediation: false });

  let vault = $state<PQVaultRecord | null>(null);
  let sigValid = $state(false);
  let unlockedKeys = $state<UnlockedKeyBundle | null>(null);
  let profile = $state<FiscalProfile2026 | null>(null);

  let showPass = $state(false);
  let passStrength = $derived.by(() => {
    const n = passphrase.length;
    if (n === 0) return { pct: 0, label: '', tone: '' };
    if (n < 10) return { pct: Math.round((n / 10) * 45), label: `${n}/10 car. min.`, tone: 'alert' };
    if (n < 16) return { pct: 72, label: 'Solide (Scrypt + ML-KEM-1024)', tone: 'blue' };
    return { pct: 100, label: 'Très robuste (≥ 16 car.)', tone: 'good' };
  });

  function syncFullProfileSitIR() {
    if (!profile) return;
    const isCouple = profile.situationFamiliale === 'marie' || profile.situationFamiliale === 'pacse';
    const kids = Math.max(0, Math.round(profile.nbEnfantsCharge || 0));
    if (isCouple) {
      profile.sitIR = kids >= 3 ? 'couple3' : kids === 2 ? 'couple2' : kids === 1 ? 'couple1' : 'couple';
    } else {
      profile.sitIR = kids >= 1 ? 'isole1' : 'celib';
    }
  }

  let authKind = $state<AuthenticatorKind>('passkey');
  let keyLabel = $state('Passkey impots.dev');
  let pendingWebAuthnMeta = $state<WebAuthnKeyMeta | null>(null);
  let passphrase = $state('');
  let activeTab = $state(0);
  let savedFlash = $state(false);
  let showUnkernel = $state(false);
  let dragOver = $state(false);

  // Reactive 2026 fiscal, succession, aides & optimization synthesis when profile is unlocked
  let estate = $derived.by(() => (profile ? computeEstateAndSuccession(profile) : null));
  let optReport = $derived.by(() => (profile ? computeTaxOptimizations(profile) : null));
  let aidesReport = $derived.by(() => (profile ? computeClaimableAides2026(profile) : null));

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

  let unsubSession: (() => void) | null = null;

  onMount(async () => {
    passkeyCaps = await detectPasskeySupport();
    const active = getUnlockedSession();
    if (active) {
      vault = active.vault;
      sigValid = verifyPQVaultSignature(active.vault).valid;
      unlockedKeys = active.keys;
      profile = normalizeProfile(active.profile);
    } else {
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
    }

    unsubSession = subscribeUnlockedSession((s) => {
      if (s) {
        vault = s.vault;
        sigValid = true;
        unlockedKeys = s.keys;
        profile = normalizeProfile(s.profile);
      } else if (profile) {
        unlockedKeys = null;
        profile = null;
        showUnkernel = false;
      }
    });
  });

  onDestroy(() => {
    unsubSession?.();
  });

  function lockVault() {
    lockAndZeroizeSession();
    unlockedKeys = null;
    profile = null;
    passphrase = '';
    showUnkernel = false;
  }

  async function handleCreateWithSecurityKey() {
    errorMsg = '';
    statusMsg = '';
    busy = true;
    try {
      let meta = pendingWebAuthnMeta;
      let prfSecret: Uint8Array | undefined;
      if (!meta) {
        const enrolled = await enrollSecurityKey(
          keyLabel.trim() || (authKind === 'passkey' ? 'Browser Passkey' : 'FIDO2 Security Key'),
          authKind,
        );
        meta = enrolled.meta;
        prfSecret = enrolled.prfSecret;
      }
      const hasPrf = Boolean(prfSecret);
      if (!hasPrf && passphrase.trim().length < 10) {
        // Keep the enrolled Passkey/Key so the user does NOT have to re-scan!
        pendingWebAuthnMeta = meta;
        errorMsg = t.passkeyFallbackNote;
        return;
      }
      const initial = getGuestDraft() ?? createDefaultProfile();
      const res = await createPQVault(initial, {
        unlockMode: hasPrf ? 'webauthn-prf' : 'webauthn-passphrase',
        prfSecret,
        passphrase: passphrase.trim() || undefined,
        webauthn: meta,
      });
      zeroize(prfSecret);
      await saveVaultToIDB(res.vault);
      clearGuestDraft();
      vault = res.vault;
      sigValid = true;
      unlockedKeys = res.keys;
      profile = initial;
      pendingWebAuthnMeta = null;
      passphrase = '';
      setUnlockedSession({ profile: initial, keys: res.keys, vault: res.vault });
      statusMsg = hasPrf
        ? `${meta.authenticatorKind === 'passkey' ? 'Browser Passkey' : 'FIDO2 Key'} PRF + ML-KEM-1024 + X25519 + ML-DSA-87 ✓`
        : `${meta.authenticatorKind === 'passkey' ? 'Browser Passkey' : 'FIDO2 Key'} + Scrypt + ML-KEM-1024 + ML-DSA-87 ✓`;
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
      const initial = getGuestDraft() ?? createDefaultProfile();
      const res = await createPQVault(initial, {
        unlockMode: 'passphrase-only',
        passphrase: passphrase.trim(),
      });
      await saveVaultToIDB(res.vault);
      clearGuestDraft();
      vault = res.vault;
      sigValid = true;
      unlockedKeys = res.keys;
      profile = initial;
      passphrase = '';
      setUnlockedSession({ profile: initial, keys: res.keys, vault: res.vault });
      statusMsg = 'Scrypt + ML-KEM-1024 + X25519 + ML-DSA-87 ✓';
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  async function handleUnlock(discoverable = false) {
    if (!vault) return;
    errorMsg = '';
    statusMsg = '';
    busy = true;
    try {
      let prfSecret: Uint8Array | undefined;
      if (vault.webauthn) {
        const auth = await authenticateSecurityKey(
          vault.webauthn.credentialIdB64,
          vault.webauthn.prfSaltB64,
          discoverable,
        );
        if (!auth.verified) throw new Error('Passkey / Security Key verification failed.');
        prfSecret = auth.prfSecret;
        if (vault.unlockMode === 'webauthn-prf' && !prfSecret) {
          throw new Error('Authenticator did not return WebAuthn PRF output.');
        }
      }
      const res = await unlockPQVault(vault, {
        prfSecret,
        passphrase: passphrase.trim() || undefined,
      });
      zeroize(prfSecret);
      unlockedKeys = res.keys;
      profile = normalizeProfile(res.profile);
      passphrase = '';
      setUnlockedSession({ profile, keys: res.keys, vault });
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
      syncDerivedProfileTotals(profile);
      const updated = await updatePQVaultPayload(vault, profile, unlockedKeys);
      await saveVaultToIDB(updated);
      vault = updated;
      sigValid = true;
      updateSessionProfile({ ...profile }, updated);
      savedFlash = true;
      setTimeout(() => { savedFlash = false; }, 2400);
    } catch (e: any) {
      errorMsg = e?.message || String(e);
    } finally {
      busy = false;
    }
  }

  function addBienFull() {
    if (!profile) return;
    profile.biens = [
      ...(profile.biens || []),
      { id: `bien-${Date.now()}`, label: 'Nouveau bien', category: 'locatif', valeurVenale: 200000, creditRestant: 0, isRP: false },
    ];
    syncDerivedProfileTotals(profile);
    updateSessionProfile(profile);
  }

  function removeBienFull(id: string) {
    if (!profile) return;
    profile.biens = (profile.biens || []).filter((b) => b.id !== id);
    syncDerivedProfileTotals(profile);
    updateSessionProfile(profile);
  }

  function addAssuranceFull() {
    if (!profile) return;
    profile.assurances = [
      ...(profile.assurances || []),
      { id: `av-${Date.now()}`, label: 'Assurance-Vie / Épargne', type: 'avAvant70', primesVersees: 30000, valeurActuelle: 35000, nbBeneficiaires: Math.max(1, profile.nbEnfantsTotal || 1) },
    ];
    syncDerivedProfileTotals(profile);
    updateSessionProfile(profile);
  }

  function removeAssuranceFull(id: string) {
    if (!profile) return;
    profile.assurances = (profile.assurances || []).filter((a) => a.id !== id);
    syncDerivedProfileTotals(profile);
    updateSessionProfile(profile);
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

  async function importVaultFile(file: File | null | undefined) {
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
    }
  }

  async function handleImportFile(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    await importVaultFile(input.files?.[0]);
    input.value = '';
  }

  async function handleDrop(ev: DragEvent) {
    ev.preventDefault();
    dragOver = false;
    await importVaultFile(ev.dataTransfer?.files?.[0]);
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

    <div class="pq-setup-grid">
      <div class="pq-setup-primary">
        <span class="eyebrow" style="color:var(--green);">
          Option 1 · Browser Passkey / FIDO2 + ML-KEM-1024
        </span>
        {#if passkeyCaps.platformPasskey}
          <div style="font-family:var(--mono); font-size:var(--text-2xs); color:var(--green); margin-top:6px;">
            {t.passkeyDetected}
          </div>
        {/if}
        <div class="pq-mode-seg" role="tablist" style="margin-top:14px;">
          <button
            type="button"
            role="tab"
            aria-selected={authKind === 'passkey'}
            class="pq-mode-btn"
            class:active={authKind === 'passkey'}
            onclick={() => { authKind = 'passkey'; pendingWebAuthnMeta = null; keyLabel = 'Passkey impots.dev'; }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
              <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
              <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
              <path d="M2 12a10 10 0 0 1 18-6" />
              <path d="M2 16h.01" />
              <path d="M21.8 16c.2-2 .131-5.354 0-6" />
              <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
              <path d="M8.65 22c.21-.66.45-1.32.57-2" />
              <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
            </svg>
            <span>{lang === 'fr' ? 'Passkey navigateur' : lang === 'de' ? 'Browser-Passkey' : lang === 'es' ? 'Passkey navegador' : 'Browser Passkey'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authKind === 'security-key'}
            class="pq-mode-btn"
            class:active={authKind === 'security-key'}
            onclick={() => { authKind = 'security-key'; pendingWebAuthnMeta = null; keyLabel = 'YubiKey / FIDO2 impots.dev'; }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="7.5" cy="15.5" r="5.5" />
              <path d="m21 2-9.6 9.6" />
              <path d="m15.5 7.5 3 3L22 7l-3-3" />
            </svg>
            <span>{lang === 'fr' ? 'Clé USB / NFC' : lang === 'de' ? 'USB- / NFC-Schlüssel' : lang === 'es' ? 'Llave USB / NFC' : 'USB / NFC Key'}</span>
          </button>
        </div>
        <p class="muted" style="font-size:var(--text-xs); margin:8px 0 0; line-height:1.45;">
          {authKind === 'passkey' ? t.modePasskey : t.modeSecKey}
        </p>
        <div class="sim-form-grid" style="grid-template-columns:1fr; margin-top:14px;">
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-key-lbl">{t.keyLabel}</label>
            <input id="pq-key-lbl" type="text" bind:value={keyLabel} />
          </div>
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-pass-opt">{t.passOpt}</label>
            <div class="pq-pass-wrap">
              <input id="pq-pass-opt" type={showPass ? 'text' : 'password'} bind:value={passphrase} autocomplete="new-password" placeholder="Optionnel — ex: 3 mots secrets…" />
              <button type="button" class="pq-pass-eye" onclick={() => (showPass = !showPass)} aria-label="Afficher ou masquer">
                {showPass ? 'Masquer' : 'Afficher'}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          style="margin-top:16px; width:100%; justify-content:center;"
          disabled={busy || !passkeyCaps.webauthn}
          onclick={handleCreateWithSecurityKey}
        >
          {busy
            ? '…'
            : pendingWebAuthnMeta
              ? t.btnFinalizePending
              : authKind === 'passkey'
                ? t.btnCreatePasskey
                : t.btnCreateKey}
        </button>
      </div>

      <div class="pq-setup-secondary">
        <span class="eyebrow">Option 2 · Scrypt + ML-KEM-1024</span>
        <div class="sim-form-grid" style="grid-template-columns:1fr; margin-top:12px;">
          <div class="sim-field">
            <label class="sim-field-lbl" for="pq-pass-only">{t.passOnly}</label>
            <div class="pq-pass-wrap">
              <input id="pq-pass-only" type={showPass ? 'text' : 'password'} bind:value={passphrase} autocomplete="new-password" placeholder="Minimum 10 caractères…" />
              <button type="button" class="pq-pass-eye" onclick={() => (showPass = !showPass)} aria-label="Afficher ou masquer">
                {showPass ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            {#if passphrase.length > 0}
              <div class="pq-strength">
                <div class="pq-strength-track">
                  <div class="pq-strength-fill is-{passStrength.tone}" style={`width:${passStrength.pct}%;`}></div>
                </div>
                <span class="pq-strength-lbl is-{passStrength.tone}">{passStrength.label}</span>
              </div>
            {/if}
          </div>
        </div>
        <button type="button" class="btn btn-ghost" style="margin-top:14px; width:100%; justify-content:center;" disabled={busy} onclick={handleCreatePassphraseOnly}>
          {busy ? '…' : t.btnCreatePass}
        </button>

        <div class="pq-restore-divider">
          <span>{lang === 'fr' ? 'ou restaurer une sauvegarde chiffrée' : lang === 'de' ? 'oder verschlüsseltes Backup laden' : lang === 'es' ? 'o restaurar copia cifrada' : 'or restore an encrypted backup'}</span>
        </div>

        <label
          class="pq-dropzone"
          class:is-over={dragOver}
          ondragover={(e) => { e.preventDefault(); dragOver = true; }}
          ondragleave={() => (dragOver = false)}
          ondrop={handleDrop}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>{t.btnImport}</span>
          <span class="pq-drop-sub">.impots-pq.json · ML-DSA-87 vérifié</span>
          <input type="file" accept=".json,.impots-pq.json" onchange={handleImportFile} hidden />
        </label>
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
        <button type="button" class="btn btn-primary" disabled={busy} onclick={() => handleUnlock(false)}>
          {busy
            ? '…'
            : vault.webauthn
              ? vault.webauthn.authenticatorKind === 'security-key'
                ? t.btnUnlockKey
                : t.btnUnlockPasskey
              : t.btnUnlockPass}
        </button>
        {#if vault.webauthn}
          <button type="button" class="btn btn-ghost" disabled={busy} onclick={() => handleUnlock(true)}>
            {t.btnUnlockDiscover}
          </button>
        {/if}
        <button type="button" class="btn btn-ghost" onclick={handleExport}>{t.btnExport}</button>
        <label class="btn btn-ghost" style="cursor:pointer;">
          {t.btnImport}
          <input type="file" accept=".json,.impots-pq.json" onchange={handleImportFile} hidden />
        </label>
        <button type="button" class="pq-danger-btn" onclick={handleDelete}>{t.btnDelete}</button>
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
      <div class="pq-toolbar-actions">
        <button type="button" class="btn btn-primary" disabled={busy} onclick={handleSave}>
          {savedFlash ? t.savedOk : busy ? '…' : t.btnSave}
        </button>
        <button type="button" class="btn btn-ghost" onclick={() => profile && downloadFiscalDossierPdf({ profile, vault, lang })}>
          PDF
        </button>
        <button type="button" class="btn btn-ghost" onclick={() => profile && printFiscalDossier({ profile, vault, lang })}>
          Imprimer
        </button>
        <button type="button" class="btn btn-ghost" onclick={handleExport}>{t.btnExport}</button>
        <button type="button" class="btn btn-ghost" onclick={() => (showUnkernel = !showUnkernel)}>
          {showUnkernel ? t.btnHideUnkernel : t.btnUnkernel}
        </button>
        <button type="button" class="pq-danger-btn" onclick={lockVault}>{t.btnLock}</button>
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
            <div class="sim-metric-val {synth.ifi.ifiEuros > 0 ? 'is-alert' : 'is-good'}">{fmtEur(estate?.ifiEstime ?? synth.ifi.ifiEuros, lang, 0)}</div>
            <div class="sim-metric-lbl">IFI 2026 (assiette {fmtEur(estate?.assietteIFI ?? 0, lang, 0)})</div>
          </div>
          {#if estate}
            <div class="sim-metric">
              <div class="sim-metric-val">{fmtEur(estate.patrimoineNetTotal, lang, 0)}</div>
              <div class="sim-metric-lbl">Patrimoine net ({fmtEur(estate.immoNet, lang, 0)} immo · {fmtEur(estate.avTotale + estate.epargneTotaleHorsAV, lang, 0)} fin.)</div>
            </div>
            <div class="sim-metric">
              <div class="sim-metric-val {estate.droitsSuccessionTotal > 0 ? 'is-alert' : 'is-good'}">{fmtEur(estate.droitsSuccessionTotal, lang, 0)}</div>
              <div class="sim-metric-lbl">Droits de succession estimés (Art. 669 : −{fmtEur(estate.economieDemembrement, lang, 0)})</div>
            </div>
          {/if}
          {#if optReport}
            <div class="sim-metric">
              <div class="sim-metric-val is-good">−{fmtEur(optReport.totalCombinedSavings, lang, 0)}</div>
              <div class="sim-metric-lbl">{optReport.suggestions.length} leviers d’optimisation détectés</div>
            </div>
          {/if}
          {#if aidesReport}
            <div class="sim-metric">
              <div class="sim-metric-val is-good">+{fmtEur(aidesReport.totalAnnualEligibleEuros, lang, 0)}/an</div>
              <div class="sim-metric-lbl">{aidesReport.eligibleCount} aides réclamables · MaPrimeRénov’ {aidesReport.maPrimeRenovProfil}</div>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if aidesReport && aidesReport.aides.length > 0}
      <div class="pq-opt-box" style="border-left-color:var(--blue);">
        <span class="eyebrow" style="color:var(--blue);">Aides &amp; droits 2026 réclamables (CAF · DGFiP · ANAH · Énergie · LEP)</span>
        <div class="pq-opt-grid">
          {#each aidesReport.aides.slice(0, 6) as aide}
            <div class="pq-opt-card">
              <div class="pq-opt-head">
                <strong>{aide.name}</strong>
                <span class="pq-opt-save" style={aide.status === 'eligible' ? '' : 'color:var(--muted);'}>
                  {aide.status === 'eligible' && aide.annualEstimateEuros > 0 ? `+${fmtEur(aide.annualEstimateEuros, lang, 0)}/an` : aide.status === 'possible' ? 'À vérifier' : 'Hors seuil'}
                </span>
              </div>
              <p class="muted" style="margin:4px 0 6px; font-size:var(--text-xs);">{aide.reason}</p>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <span class="eyebrow">{aide.agency} · {aide.article}</span>
                <a href={aide.claimUrl} target="_blank" rel="noopener noreferrer" style="font-family:var(--mono); font-size:11px; font-weight:600;">{aide.claimLabel} ↗</a>
              </div>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    {#if optReport && optReport.suggestions.length > 0}
      <div class="pq-opt-box">
        <span class="eyebrow" style="color:var(--green);">Suggestions d’optimisation fiscale &amp; patrimoniale (noyau Lean 4)</span>
        <div class="pq-opt-grid">
          {#each optReport.suggestions.slice(0, 4) as sug}
            <div class="pq-opt-card">
              <div class="pq-opt-head">
                <strong>{sug.title}</strong>
                <span class="pq-opt-save">−{fmtEur(sug.estimatedSavingsEuros, lang, 0)}</span>
              </div>
              <p class="muted" style="margin:4px 0 6px; font-size:var(--text-xs);">{sug.summary}</p>
              <span class="eyebrow">{sug.article} · {sug.horizon}</span>
            </div>
          {/each}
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
        <div class="sim-field is-wide">
          <span class="sim-field-lbl">Situation familiale (synchronise automatiquement vos parts IR &amp; succession)</span>
          <div class="pq-seg pq-seg-6">
            {#each [
              ['celibataire', 'Célibataire'],
              ['marie', 'Marié(e)'],
              ['pacse', 'Pacsé(e)'],
              ['concubinage', 'Concubinage'],
              ['divorce', 'Divorcé(e)'],
              ['veuf', 'Veuf / Veuve'],
            ] as [val, lbl]}
              <button
                type="button"
                class="pq-seg-btn"
                class:active={profile.situationFamiliale === val}
                onclick={() => { profile!.situationFamiliale = val as FiscalProfile2026['situationFamiliale']; syncFullProfileSitIR(); }}
              >
                {lbl}
              </button>
            {/each}
          </div>
        </div>

        {#if profile.situationFamiliale === 'marie' || profile.situationFamiliale === 'pacse'}
          <div class="sim-field is-wide">
            <span class="sim-field-lbl">Régime matrimonial / convention</span>
            <div class="pq-seg pq-seg-4">
              {#each [
                ['communauteReduite', 'Communauté réduite'],
                ['separationBiens', 'Séparation de biens'],
                ['communauteUniverselle', 'Communauté universelle'],
                ['participationAcquets', 'Participation aux acquêts'],
              ] as [val, lbl]}
                <button
                  type="button"
                  class="pq-seg-btn"
                  class:active={profile.regimeMatrimonial === val}
                  onclick={() => { profile!.regimeMatrimonial = val as FiscalProfile2026['regimeMatrimonial']; }}
                >
                  {lbl}
                </button>
              {/each}
            </div>
          </div>
        {/if}

        <div class="sim-field is-wide">
          <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px;">
            <label class="sim-field-lbl" for="pf-sal">Salaire brut annuel</label>
            <span style="font-family:var(--mono); font-size:12px; color:var(--blue); font-weight:600;">≈ {fmtEur(Math.round((profile.salaireBrutAnnuel || 0) / 12), lang, 0)} brut/mois</span>
          </div>
          <div class="pq-money">
            <input id="pf-sal" type="number" step="500" bind:value={profile.salaireBrutAnnuel} />
            <span class="pq-unit">€/an</span>
          </div>
          <input type="range" min="0" max="200000" step="1000" bind:value={profile.salaireBrutAnnuel} style="width:100%; margin-top:4px;" />
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-age">Âge du titulaire (Art. 669 &amp; 990 I)</label>
          <div class="pq-stepper">
            <button type="button" onclick={() => { profile!.ageTitulaire = Math.max(18, (profile!.ageTitulaire || 42) - 1); }}>−</button>
            <input id="pf-age" type="number" min="18" max="100" bind:value={profile.ageTitulaire} />
            <button type="button" onclick={() => { profile!.ageTitulaire = Math.min(100, (profile!.ageTitulaire || 42) + 1); }}>+</button>
          </div>
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-enf">Enfants à charge (IR &amp; CAF)</label>
          <div class="pq-stepper">
            <button type="button" onclick={() => { profile!.nbEnfantsCharge = Math.max(0, (profile!.nbEnfantsCharge || 0) - 1); syncFullProfileSitIR(); }}>−</button>
            <input id="pf-enf" type="number" min="0" max="10" bind:value={profile.nbEnfantsCharge} oninput={syncFullProfileSitIR} />
            <button type="button" onclick={() => { profile!.nbEnfantsCharge = Math.min(10, (profile!.nbEnfantsCharge || 0) + 1); if (profile!.nbEnfantsTotal < profile!.nbEnfantsCharge) profile!.nbEnfantsTotal = profile!.nbEnfantsCharge; syncFullProfileSitIR(); }}>+</button>
          </div>
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-enftot">Enfants héritiers (total)</label>
          <div class="pq-stepper">
            <button type="button" onclick={() => { profile!.nbEnfantsTotal = Math.max(0, (profile!.nbEnfantsTotal || 0) - 1); }}>−</button>
            <input id="pf-enftot" type="number" min="0" max="12" bind:value={profile.nbEnfantsTotal} />
            <button type="button" onclick={() => { profile!.nbEnfantsTotal = Math.min(12, (profile!.nbEnfantsTotal || 0) + 1); }}>+</button>
          </div>
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-pe">Petits-enfants (Art. 790 B)</label>
          <div class="pq-stepper">
            <button type="button" onclick={() => { profile!.nbPetitsEnfants = Math.max(0, (profile!.nbPetitsEnfants || 0) - 1); }}>−</button>
            <input id="pf-pe" type="number" min="0" max="20" bind:value={profile.nbPetitsEnfants} />
            <button type="button" onclick={() => { profile!.nbPetitsEnfants = Math.min(20, (profile!.nbPetitsEnfants || 0) + 1); }}>+</button>
          </div>
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-lien">Bénéficiaire principal succession</label>
          <select id="pf-lien" bind:value={profile.lienHeritiers}>
            <option value="ligneDirecte">Enfants (ligne directe · abatt. 100 k€)</option>
            <option value="conjoint">Conjoint / Partenaire</option>
            <option value="frereSoeur">Frère / Sœur (35 % / 45 %)</option>
            <option value="nonParent">Tiers / Non-parent (60 %)</option>
          </select>
        </div>

        <div class="sim-field">
          <label class="sim-field-lbl" for="pf-lbl">Nom du profil</label>
          <input id="pf-lbl" type="text" bind:value={profile.label} />
        </div>

        <div class="sim-field is-wide">
          <span class="sim-field-lbl">Zone fiscale IR</span>
          <div class="pq-seg pq-seg-3">
            {#each [['metro', 'Métropole'], ['dom30', 'DOM −30 %'], ['dom40', 'Guyane / Mayotte −40 %']] as [val, lbl]}
              <button type="button" class="pq-seg-btn" class:active={profile.domIR === val} onclick={() => { profile!.domIR = val as any; }}>{lbl}</button>
            {/each}
          </div>
        </div>

        <div class="sim-field is-wide">
          <div class="pq-switches">
            <label class="pq-switch"><input type="checkbox" bind:checked={profile.estCadre} /><span class="pq-switch-track"></span><span>Statut Cadre (~25 %)</span></label>
            <label class="pq-switch"><input type="checkbox" bind:checked={profile.effectif50Plus} /><span class="pq-switch-track"></span><span>Entreprise ≥ 50 salariés</span></label>
            <label class="pq-switch"><input type="checkbox" bind:checked={profile.fraisPro10} /><span class="pq-switch-track"></span><span>Abattement 10 % frais pro</span></label>
          </div>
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

      <!-- Itemized Biens & Assurances-Vie / Épargne Manager -->
      <div class="pq-assets-split">
        <div class="pq-asset-col">
          <div class="pq-asset-head">
            <strong>Biens immobiliers &amp; actifs ({profile.biens.length})</strong>
            <button type="button" class="btn btn-ghost" style="padding:5px 10px; font-size:var(--text-xs);" onclick={addBienFull}>+ Ajouter un bien</button>
          </div>
          {#each profile.biens as b (b.id)}
            <div class="pq-asset-row">
              <input type="text" bind:value={b.label} oninput={() => syncDerivedProfileTotals(profile!)} />
              <select bind:value={b.category} onchange={() => { b.isRP = b.category === 'rp'; syncDerivedProfileTotals(profile!); }}>
                <option value="rp">Rés. Principale (-30 % IFI)</option>
                <option value="locatif">Locatif</option>
                <option value="secondaire">Secondaire</option>
                <option value="scpi">SCPI</option>
                <option value="entreprise">Entreprise</option>
                <option value="autre">Autre</option>
              </select>
              <input type="number" step="10000" bind:value={b.valeurVenale} oninput={() => syncDerivedProfileTotals(profile!)} title="Valeur vénale €" />
              <input type="number" step="5000" bind:value={b.creditRestant} oninput={() => syncDerivedProfileTotals(profile!)} title="Crédit restant €" />
              <button type="button" class="pq-danger-btn" style="padding:4px 8px;" onclick={() => removeBienFull(b.id)}>✕</button>
            </div>
          {/each}
        </div>

        <div class="pq-asset-col">
          <div class="pq-asset-head">
            <strong>Assurances-Vie &amp; Épargne ({profile.assurances.length})</strong>
            <button type="button" class="btn btn-ghost" style="padding:5px 10px; font-size:var(--text-xs);" onclick={addAssuranceFull}>+ Ajouter un contrat</button>
          </div>
          {#each profile.assurances as a (a.id)}
            <div class="pq-asset-row">
              <input type="text" bind:value={a.label} oninput={() => syncDerivedProfileTotals(profile!)} />
              <select bind:value={a.type} onchange={() => syncDerivedProfileTotals(profile!)}>
                <option value="avAvant70">AV &lt;70 ans (990 I)</option>
                <option value="avApres70">AV &gt;70 ans (757 B)</option>
                <option value="livrets">Livrets (A/LDDS)</option>
                <option value="pea">PEA</option>
                <option value="cto">CTO</option>
                <option value="per">PER</option>
              </select>
              <input type="number" step="2000" bind:value={a.primesVersees} oninput={() => syncDerivedProfileTotals(profile!)} title="Primes versées €" />
              <input type="number" step="2000" bind:value={a.valeurActuelle} oninput={() => syncDerivedProfileTotals(profile!)} title="Valeur actuelle €" />
              <button type="button" class="pq-danger-btn" style="padding:4px 8px;" onclick={() => removeAssuranceFull(a.id)}>✕</button>
            </div>
          {/each}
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

    <div class="pq-jump-strip">
      <span class="muted">{t.simJump}</span>
      <a class="pq-jump-link" href={simPagePath('SALAIRE', lang)}>Salaire & RGDU</a>
      <a class="pq-jump-link" href={simPagePath('IR', lang)}>IR 2026</a>
      <a class="pq-jump-link" href={simPagePath('NICHES', lang)}>Niches 10k/18k €</a>
      <a class="pq-jump-link" href={simPagePath('PFU', lang)}>PFU 31,4 %</a>
      <a class="pq-jump-link" href={simPagePath('IFI', lang)}>IFI</a>
      <a class="pq-jump-link" href={simPagePath('PER', lang)}>PER</a>
      <a class="pq-jump-link" href={simPagePath('DIR', lang)}>SASU/EURL</a>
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

<style>
  .pq-setup-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: 28px;
    align-items: start;
  }
  @media (max-width: 820px) {
    .pq-setup-grid { grid-template-columns: 1fr; }
  }
  .pq-setup-primary {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-left: 2.5px solid var(--blue);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .pq-setup-secondary {
    padding: 20px 22px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
  }
  .pq-opt-box {
    margin-top: 16px;
    padding: 14px 16px;
    border: 1px solid var(--border);
    border-left: 2.5px solid var(--green);
    border-radius: var(--radius);
    background: var(--surface-2);
  }
  .pq-opt-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 10px;
  }
  @media (max-width: 760px) {
    .pq-opt-grid { grid-template-columns: 1fr; }
  }
  .pq-opt-card {
    padding: 10px 12px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface);
  }
  .pq-opt-head {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: var(--text-sm);
  }
  .pq-opt-save {
    font-family: var(--mono);
    font-weight: 700;
    color: var(--green);
    white-space: nowrap;
  }
  .pq-assets-split {
    margin-top: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .pq-asset-col {
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pq-asset-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: var(--text-sm);
  }
  .pq-asset-row {
    display: grid;
    grid-template-columns: minmax(110px, 1.4fr) minmax(120px, 1.1fr) minmax(90px, 0.8fr) minmax(90px, 0.8fr) auto;
    gap: 6px;
    align-items: center;
  }
  .pq-asset-row input,
  .pq-asset-row select {
    width: 100%;
    padding: 6px 8px;
    border-radius: 5px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: var(--text-xs);
  }
  .pq-pass-wrap {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    overflow: hidden;
  }
  .pq-pass-wrap:focus-within { border-color: var(--blue); }
  .pq-pass-wrap input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    padding: 9px 10px !important;
  }
  .pq-pass-wrap input:focus { outline: none; }
  .pq-pass-eye {
    border: none;
    border-left: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    padding: 0 10px;
    align-self: stretch;
    cursor: pointer;
  }
  .pq-pass-eye:hover { color: var(--blue); }
  .pq-strength {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }
  .pq-strength-track {
    flex: 1;
    height: 4px;
    border-radius: 99px;
    background: var(--border);
    overflow: hidden;
  }
  .pq-strength-fill { height: 100%; border-radius: 99px; transition: width 0.2s ease; }
  .pq-strength-fill.is-alert { background: var(--red); }
  .pq-strength-fill.is-blue { background: var(--blue); }
  .pq-strength-fill.is-good { background: var(--green); }
  .pq-strength-lbl { font-family: var(--mono); font-size: 11px; font-weight: 600; white-space: nowrap; }
  .pq-strength-lbl.is-alert { color: var(--red); }
  .pq-strength-lbl.is-blue { color: var(--blue); }
  .pq-strength-lbl.is-good { color: var(--green); }

  .pq-seg {
    display: grid;
    gap: 5px;
    padding: 4px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .pq-seg-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .pq-seg-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .pq-seg-6 { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .pq-seg-btn {
    padding: 7px 8px;
    border-radius: 4px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: var(--text-xs);
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
  }
  .pq-seg-btn:hover { color: var(--text); background: var(--surface); }
  .pq-seg-btn.active {
    background: var(--surface);
    color: var(--blue);
    border-color: rgba(0, 0, 145, 0.28);
    font-weight: 700;
  }
  .pq-money {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-elev);
    padding-right: 10px;
  }
  .pq-money:focus-within { border-color: var(--blue); background: var(--surface); }
  .pq-money input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    font-family: var(--mono);
    font-weight: 600;
  }
  .pq-money input:focus { outline: none; }
  .pq-unit { font-family: var(--mono); font-size: 12px; color: var(--muted); font-weight: 600; }
  .pq-stepper {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-elev);
    height: 40px;
    overflow: hidden;
  }
  .pq-stepper:focus-within { border-color: var(--blue); background: var(--surface); }
  .pq-stepper button {
    width: 38px;
    height: 100%;
    border: none;
    background: transparent;
    color: var(--text);
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
  }
  .pq-stepper button:hover { background: rgba(0, 0, 145, 0.08); color: var(--blue); }
  .pq-stepper input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    text-align: center;
    font-family: var(--mono);
    font-weight: 700;
    padding: 0 !important;
  }
  .pq-switches {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    padding: 4px 0;
  }
  .pq-switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--text-soft);
    user-select: none;
  }
  .pq-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
  .pq-switch-track {
    position: relative;
    width: 34px;
    height: 19px;
    border-radius: 99px;
    background: var(--border-hi);
    transition: background 0.16s ease;
    flex-shrink: 0;
  }
  .pq-switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 15px;
    height: 15px;
    border-radius: 99px;
    background: #ffffff;
    transition: transform 0.16s ease;
  }
  .pq-switch input:checked + .pq-switch-track { background: var(--blue); }
  .pq-switch input:checked + .pq-switch-track::after { transform: translateX(15px); }
  @media (max-width: 720px) {
    .pq-seg-6, .pq-seg-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .pq-seg-3 { grid-template-columns: 1fr; }
    .pq-seg-btn { min-height: 40px; }
  }

  .pq-toolbar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  @media (max-width: 720px) {
    .pq-setup-primary,
    .pq-setup-secondary {
      padding: 16px 14px;
    }
    .pq-mode-seg {
      grid-template-columns: 1fr;
    }
    .pq-mode-btn {
      min-height: 44px;
      justify-content: flex-start;
      padding: 10px 12px;
    }
    .pq-pass-wrap {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    overflow: hidden;
  }
  .pq-pass-wrap:focus-within { border-color: var(--blue); }
  .pq-pass-wrap input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    padding: 9px 10px !important;
  }
  .pq-pass-wrap input:focus { outline: none; }
  .pq-pass-eye {
    border: none;
    border-left: 1px solid var(--border);
    background: var(--surface-2);
    color: var(--text-soft);
    font-family: var(--mono);
    font-size: 11px;
    font-weight: 600;
    padding: 0 10px;
    align-self: stretch;
    cursor: pointer;
  }
  .pq-pass-eye:hover { color: var(--blue); }
  .pq-strength {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }
  .pq-strength-track {
    flex: 1;
    height: 4px;
    border-radius: 99px;
    background: var(--border);
    overflow: hidden;
  }
  .pq-strength-fill { height: 100%; border-radius: 99px; transition: width 0.2s ease; }
  .pq-strength-fill.is-alert { background: var(--red); }
  .pq-strength-fill.is-blue { background: var(--blue); }
  .pq-strength-fill.is-good { background: var(--green); }
  .pq-strength-lbl { font-family: var(--mono); font-size: 11px; font-weight: 600; white-space: nowrap; }
  .pq-strength-lbl.is-alert { color: var(--red); }
  .pq-strength-lbl.is-blue { color: var(--blue); }
  .pq-strength-lbl.is-good { color: var(--green); }

  .pq-seg {
    display: grid;
    gap: 5px;
    padding: 4px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .pq-seg-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .pq-seg-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .pq-seg-6 { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .pq-seg-btn {
    padding: 7px 8px;
    border-radius: 4px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: var(--text-xs);
    font-weight: 600;
    cursor: pointer;
    text-align: center;
    transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
  }
  .pq-seg-btn:hover { color: var(--text); background: var(--surface); }
  .pq-seg-btn.active {
    background: var(--surface);
    color: var(--blue);
    border-color: rgba(0, 0, 145, 0.28);
    font-weight: 700;
  }
  .pq-money {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-elev);
    padding-right: 10px;
  }
  .pq-money:focus-within { border-color: var(--blue); background: var(--surface); }
  .pq-money input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    font-family: var(--mono);
    font-weight: 600;
  }
  .pq-money input:focus { outline: none; }
  .pq-unit { font-family: var(--mono); font-size: 12px; color: var(--muted); font-weight: 600; }
  .pq-stepper {
    display: flex;
    align-items: center;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg-elev);
    height: 40px;
    overflow: hidden;
  }
  .pq-stepper:focus-within { border-color: var(--blue); background: var(--surface); }
  .pq-stepper button {
    width: 38px;
    height: 100%;
    border: none;
    background: transparent;
    color: var(--text);
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
  }
  .pq-stepper button:hover { background: rgba(0, 0, 145, 0.08); color: var(--blue); }
  .pq-stepper input {
    flex: 1;
    min-width: 0;
    border: none !important;
    background: transparent !important;
    text-align: center;
    font-family: var(--mono);
    font-weight: 700;
    padding: 0 !important;
  }
  .pq-switches {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    padding: 4px 0;
  }
  .pq-switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--text-soft);
    user-select: none;
  }
  .pq-switch input { position: absolute; opacity: 0; width: 0; height: 0; }
  .pq-switch-track {
    position: relative;
    width: 34px;
    height: 19px;
    border-radius: 99px;
    background: var(--border-hi);
    transition: background 0.16s ease;
    flex-shrink: 0;
  }
  .pq-switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 15px;
    height: 15px;
    border-radius: 99px;
    background: #ffffff;
    transition: transform 0.16s ease;
  }
  .pq-switch input:checked + .pq-switch-track { background: var(--blue); }
  .pq-switch input:checked + .pq-switch-track::after { transform: translateX(15px); }
  @media (max-width: 720px) {
    .pq-seg-6, .pq-seg-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .pq-seg-3 { grid-template-columns: 1fr; }
    .pq-seg-btn { min-height: 40px; }
  }

  .pq-toolbar-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      width: 100%;
    }
    .pq-toolbar-actions .btn-primary {
      grid-column: 1 / -1;
      justify-content: center;
      min-height: 44px;
    }
    .pq-toolbar-actions .btn-ghost,
    .pq-toolbar-actions .pq-danger-btn {
      justify-content: center;
      min-height: 42px;
      width: 100%;
    }
    .pq-asset-head {
      flex-wrap: wrap;
      gap: 8px;
    }
    .pq-asset-row {
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface);
    }
    .pq-asset-row input[type="text"],
    .pq-asset-row select {
      grid-column: 1 / -1;
    }
    .pq-asset-row input,
    .pq-asset-row select {
      font-size: 16px;
      min-height: 40px;
    }
    .pq-asset-row .pq-danger-btn {
      grid-column: 1 / -1;
      border-color: rgba(201, 25, 31, 0.25);
      min-height: 36px;
    }
    .pq-opt-box {
      padding: 12px;
    }
    .pq-opt-head {
      flex-wrap: wrap;
    }
    .pq-jump-link {
      padding: 7px 10px;
      border-color: var(--border);
      background: var(--surface-2);
    }
  }
  .pq-mode-seg {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    padding: 4px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-2);
  }
  .pq-mode-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-soft);
    font-family: var(--sans);
    font-size: var(--text-xs);
    font-weight: 600;
    cursor: pointer;
    transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease, box-shadow 0.14s ease;
  }
  .pq-mode-btn:hover {
    color: var(--text);
    background: var(--surface);
  }
  .pq-mode-btn.active {
    background: var(--surface);
    color: var(--blue);
    border-color: var(--border);
    box-shadow: 0 2px 6px -2px rgba(15, 23, 42, 0.12);
  }
  .pq-restore-divider {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 18px 0 14px;
    color: var(--muted);
    font-size: var(--text-2xs);
    font-family: var(--mono);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .pq-restore-divider::before,
  .pq-restore-divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--border);
  }
  .pq-dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 18px 14px;
    border-radius: var(--radius);
    border: 1px dashed var(--border-hi);
    background: var(--surface);
    color: var(--text);
    font-size: var(--text-xs);
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .pq-dropzone:hover,
  .pq-dropzone.is-over {
    border-color: var(--blue);
    background: rgba(0, 0, 145, 0.04);
    color: var(--blue);
  }
  .pq-drop-sub {
    font-family: var(--mono);
    font-size: var(--text-2xs);
    font-weight: 400;
    color: var(--muted);
  }
  .pq-danger-btn {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--red);
    font-family: var(--sans);
    font-size: var(--text-xs);
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  }
  .pq-danger-btn:hover {
    background: rgba(201, 25, 31, 0.08);
    border-color: rgba(201, 25, 31, 0.35);
    color: var(--red);
  }
  .pq-danger-btn:focus-visible {
    outline: 2px solid var(--red);
    outline-offset: 2px;
  }
  .pq-jump-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 20px;
    padding-top: 14px;
    border-top: 1px solid var(--border);
    font-size: var(--text-xs);
    font-family: var(--mono);
  }
  .pq-jump-link {
    padding: 4px 9px;
    border-radius: 5px;
    border: 1px solid transparent;
    color: var(--ink-2);
    text-decoration: none;
    transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }
  .pq-jump-link:hover {
    background: rgba(0, 0, 145, 0.05);
    border-color: rgba(0, 0, 145, 0.25);
    color: var(--blue);
    text-decoration: none;
  }
</style>
