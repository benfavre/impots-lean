/**
 * Post-Quantum Hybrid Encrypted Fiscal Profile Vault (impots-pq-v1)
 *
 * Cryptographic primitives (100% client-side, audited @noble + native WebCrypto):
 *  - Key Encapsulation : ML-KEM-1024 (NIST FIPS 203, Category 5 / 256-bit PQ)
 *                        + X25519 classical ECDH hybrid combiner via HKDF-SHA-512
 *  - Integrity / Auth  : ML-DSA-87 (NIST FIPS 204, Category 5) detached PQ signature
 *  - Data Encryption   : AES-256-GCM (WebCrypto) with 96-bit CSPRNG IV + bound AAD
 *  - Key Wrapping (KEK): WebAuthn FIDO2 Security Key PRF extension (when supported)
 *                        mixed with optional passphrase via memory-hard Scrypt
 *                        (N=32768, r=8, p=1) + HKDF-SHA-512
 *  - Persistence       : Encrypted-only IndexedDB & portable .impots-pq.json export
 */

import { ml_kem1024 } from '@noble/post-quantum/ml-kem.js';
import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { scrypt } from '@noble/hashes/scrypt.js';
import type { FiscalProfile2026 } from './profileStore';

export const VAULT_VERSION = 'impots-pq-v1' as const;
export const CIPHER_SUITE = 'ML-KEM-1024 + X25519 + HKDF-SHA-512 + AES-256-GCM + ML-DSA-87' as const;

export type UnlockMode = 'webauthn-prf' | 'webauthn-passphrase' | 'passphrase-only';
export type AuthenticatorKind = 'passkey' | 'security-key';

export interface WebAuthnKeyMeta {
  credentialIdB64: string;
  prfSaltB64: string;
  rpId: string;
  keyLabel: string;
  authenticatorKind: AuthenticatorKind;
  prfSupported: boolean;
  createdAt: string;
}

export interface PasskeyCapabilities {
  webauthn: boolean;
  platformPasskey: boolean;
  conditionalMediation: boolean;
}

export interface PQVaultRecord {
  version: typeof VAULT_VERSION;
  cipherSuite: typeof CIPHER_SUITE;
  unlockMode: UnlockMode;
  kdf: {
    alg: 'scrypt';
    N: number;
    r: number;
    p: number;
    saltB64: string;
  };
  webauthn?: WebAuthnKeyMeta;
  publicKeys: {
    mlKem1024PkB64: string;
    x25519PkB64: string;
    mlDsa87PkB64: string;
    fingerprintHex: string;
  };
  wrappedPrivateKeys: {
    ivB64: string;
    ciphertextB64: string;
  };
  payload: {
    mlKem1024CtB64: string;
    ephemeralX25519PkB64: string;
    ivB64: string;
    ciphertextB64: string;
  };
  signature: {
    alg: 'ML-DSA-87';
    sigB64: string;
  };
  updatedAt: string;
}

export interface UnlockedKeyBundle {
  mlKemSk: Uint8Array;
  mlKemPk: Uint8Array;
  x25519Sk: Uint8Array;
  x25519Pk: Uint8Array;
  mlDsaSk: Uint8Array;
  mlDsaPk: Uint8Array;
  fingerprintHex: string;
  kek: Uint8Array;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function fromB64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export function randomBytes(len: number): Uint8Array {
  const out = new Uint8Array(len);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export function zeroize(buf: Uint8Array | null | undefined): void {
  if (buf) buf.fill(0);
}

export function zeroizeKeyBundle(bundle: UnlockedKeyBundle | null): void {
  if (!bundle) return;
  zeroize(bundle.mlKemSk);
  zeroize(bundle.x25519Sk);
  zeroize(bundle.mlDsaSk);
  zeroize(bundle.kek);
}

function asArrayBuffer(u8: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}

async function aesGcmEncrypt(keyBytes: Uint8Array, plaintext: Uint8Array, aad: Uint8Array): Promise<{ iv: Uint8Array; ciphertext: Uint8Array }> {
  const iv = randomBytes(12);
  const key = await globalThis.crypto.subtle.importKey('raw', asArrayBuffer(keyBytes), { name: 'AES-GCM' }, false, ['encrypt']);
  const ct = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: asArrayBuffer(iv), additionalData: asArrayBuffer(aad) },
    key,
    asArrayBuffer(plaintext),
  );
  return { iv, ciphertext: new Uint8Array(ct) };
}

async function aesGcmDecrypt(keyBytes: Uint8Array, iv: Uint8Array, ciphertext: Uint8Array, aad: Uint8Array): Promise<Uint8Array> {
  const key = await globalThis.crypto.subtle.importKey('raw', asArrayBuffer(keyBytes), { name: 'AES-GCM' }, false, ['decrypt']);
  const pt = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: asArrayBuffer(iv), additionalData: asArrayBuffer(aad) },
    key,
    asArrayBuffer(ciphertext),
  );
  return new Uint8Array(pt);
}

/**
 * Derive a 32-byte KEK from hardware WebAuthn PRF secret and/or user passphrase
 * using memory-hard Scrypt + HKDF-SHA-512.
 */
export function deriveKek(
  opts: { prfSecret?: Uint8Array; passphrase?: string },
  salt: Uint8Array,
  N = 32768,
  r = 8,
  p = 1,
): Uint8Array {
  const parts: Uint8Array[] = [];
  if (opts.prfSecret && opts.prfSecret.length > 0) {
    parts.push(enc.encode('webauthn-prf:'), opts.prfSecret);
  }
  if (opts.passphrase && opts.passphrase.length > 0) {
    parts.push(enc.encode('passphrase:'), enc.encode(opts.passphrase.normalize('NFKC')));
  }
  if (parts.length === 0) {
    throw new Error('Either a Security Key PRF secret or a passphrase is required.');
  }
  const ikm = concatBytes(...parts);
  const stretched = scrypt(ikm, salt, { N, r, p, dkLen: 32 });
  const kek = hkdf(sha512, stretched, salt, enc.encode('impots.dev/pq-vault/v1/kek'), 32);
  zeroize(ikm);
  zeroize(stretched);
  return kek;
}

/**
 * Hybrid Post-Quantum Key Combiner (ML-KEM-1024 + X25519 -> HKDF-SHA-512 -> 32-byte AES-256 DEK).
 * Binds both shared secrets AND both ciphertexts/ephemeral public keys into the KDF transcript.
 */
function combineHybridDek(
  mlKemShared: Uint8Array,
  x25519Shared: Uint8Array,
  mlKemCt: Uint8Array,
  ephemeralX25519Pk: Uint8Array,
  recipientX25519Pk: Uint8Array,
): Uint8Array {
  const ikm = concatBytes(mlKemShared, x25519Shared);
  const salt = sha512(concatBytes(mlKemCt, ephemeralX25519Pk, recipientX25519Pk));
  const dek = hkdf(sha512, ikm, salt, enc.encode('impots.dev/pq-vault/v1/hybrid-dek'), 32);
  zeroize(ikm);
  return dek;
}

function computeSignatureTranscript(
  fingerprintHex: string,
  updatedAt: string,
  mlKemCt: Uint8Array,
  ephemeralX25519Pk: Uint8Array,
  iv: Uint8Array,
  ciphertext: Uint8Array,
): Uint8Array {
  return sha512(
    concatBytes(
      enc.encode(`${VAULT_VERSION}|${CIPHER_SUITE}|${fingerprintHex}|${updatedAt}|`),
      mlKemCt,
      ephemeralX25519Pk,
      iv,
      ciphertext,
    ),
  );
}

function computeFingerprint(mlKemPk: Uint8Array, x25519Pk: Uint8Array, mlDsaPk: Uint8Array): string {
  const digest = sha256(concatBytes(mlKemPk, x25519Pk, mlDsaPk));
  return toHex(digest.subarray(0, 16));
}

/**
 * Create a brand-new Post-Quantum Hybrid Vault & encrypt the initial fiscal profile.
 */
export async function createPQVault(
  profile: FiscalProfile2026,
  auth: {
    unlockMode: UnlockMode;
    prfSecret?: Uint8Array;
    passphrase?: string;
    webauthn?: WebAuthnKeyMeta;
    scryptN?: number;
  },
): Promise<{ vault: PQVaultRecord; keys: UnlockedKeyBundle }> {
  const kdfN = auth.scryptN ?? 32768;
  const kdfSalt = randomBytes(32);
  const kek = deriveKek({ prfSecret: auth.prfSecret, passphrase: auth.passphrase }, kdfSalt, kdfN, 8, 1);

  // 1. Generate NIST Level-5 Post-Quantum & Classical Hybrid keypairs
  const kemKp = ml_kem1024.keygen();
  const xSk = x25519.utils.randomSecretKey();
  const xPk = x25519.getPublicKey(xSk);
  const dsaKp = ml_dsa87.keygen();
  const fingerprintHex = computeFingerprint(kemKp.publicKey, xPk, dsaKp.publicKey);

  // 2. Wrap private key bundle under KEK with AES-256-GCM + AAD
  const privateBundleJson = JSON.stringify({
    mlKemSk: toB64(kemKp.secretKey),
    x25519Sk: toB64(xSk),
    mlDsaSk: toB64(dsaKp.secretKey),
  });
  const wrapAad = enc.encode(`${VAULT_VERSION}|wrap|${fingerprintHex}|${auth.unlockMode}`);
  const wrapped = await aesGcmEncrypt(kek, enc.encode(privateBundleJson), wrapAad);

  const keys: UnlockedKeyBundle = {
    mlKemSk: kemKp.secretKey,
    mlKemPk: kemKp.publicKey,
    x25519Sk: xSk,
    x25519Pk: xPk,
    mlDsaSk: dsaKp.secretKey,
    mlDsaPk: dsaKp.publicKey,
    fingerprintHex,
    kek,
  };

  // 3. Encrypt profile payload via ML-KEM-1024 + X25519 hybrid encapsulation & sign with ML-DSA-87
  const updatedAt = new Date().toISOString();
  const { payload, signature } = await sealPayload(profile, keys, updatedAt);

  const vault: PQVaultRecord = {
    version: VAULT_VERSION,
    cipherSuite: CIPHER_SUITE,
    unlockMode: auth.unlockMode,
    kdf: { alg: 'scrypt', N: kdfN, r: 8, p: 1, saltB64: toB64(kdfSalt) },
    webauthn: auth.webauthn,
    publicKeys: {
      mlKem1024PkB64: toB64(kemKp.publicKey),
      x25519PkB64: toB64(xPk),
      mlDsa87PkB64: toB64(dsaKp.publicKey),
      fingerprintHex,
    },
    wrappedPrivateKeys: {
      ivB64: toB64(wrapped.iv),
      ciphertextB64: toB64(wrapped.ciphertext),
    },
    payload,
    signature,
    updatedAt,
  };

  return { vault, keys };
}

async function sealPayload(
  profile: FiscalProfile2026,
  keys: UnlockedKeyBundle,
  updatedAt: string,
): Promise<{ payload: PQVaultRecord['payload']; signature: PQVaultRecord['signature'] }> {
  // Fresh ML-KEM-1024 encapsulation
  const { cipherText: mlKemCt, sharedSecret: mlKemSs } = ml_kem1024.encapsulate(keys.mlKemPk);
  // Fresh ephemeral X25519 ECDH
  const ephSk = x25519.utils.randomSecretKey();
  const ephPk = x25519.getPublicKey(ephSk);
  const xSs = x25519.getSharedSecret(ephSk, keys.x25519Pk);
  zeroize(ephSk);

  const dek = combineHybridDek(mlKemSs, xSs, mlKemCt, ephPk, keys.x25519Pk);
  zeroize(mlKemSs);
  zeroize(xSs);

  const payloadAad = enc.encode(`${VAULT_VERSION}|payload|${keys.fingerprintHex}|${updatedAt}`);
  const profileBytes = enc.encode(JSON.stringify({ ...profile, updatedAt }));
  const { iv, ciphertext } = await aesGcmEncrypt(dek, profileBytes, payloadAad);
  zeroize(dek);

  const transcript = computeSignatureTranscript(keys.fingerprintHex, updatedAt, mlKemCt, ephPk, iv, ciphertext);
  const sig = ml_dsa87.sign(transcript, keys.mlDsaSk);

  return {
    payload: {
      mlKem1024CtB64: toB64(mlKemCt),
      ephemeralX25519PkB64: toB64(ephPk),
      ivB64: toB64(iv),
      ciphertextB64: toB64(ciphertext),
    },
    signature: {
      alg: 'ML-DSA-87',
      sigB64: toB64(sig),
    },
  };
}

/**
 * Re-encrypt updated profile with fresh ML-KEM-1024 + X25519 encapsulation & ML-DSA-87 signature.
 */
export async function updatePQVaultPayload(
  existingVault: PQVaultRecord,
  profile: FiscalProfile2026,
  keys: UnlockedKeyBundle,
): Promise<PQVaultRecord> {
  const updatedAt = new Date().toISOString();
  const { payload, signature } = await sealPayload(profile, keys, updatedAt);
  return {
    ...existingVault,
    payload,
    signature,
    updatedAt,
  };
}

/**
 * Verify ML-DSA-87 post-quantum signature on a vault (public-key only, zero secrets needed!).
 */
export function verifyPQVaultSignature(vault: PQVaultRecord): { valid: boolean; fingerprintMatches: boolean } {
  const mlKemPk = fromB64(vault.publicKeys.mlKem1024PkB64);
  const xPk = fromB64(vault.publicKeys.x25519PkB64);
  const dsaPk = fromB64(vault.publicKeys.mlDsa87PkB64);
  const expectedFp = computeFingerprint(mlKemPk, xPk, dsaPk);
  const fingerprintMatches = expectedFp === vault.publicKeys.fingerprintHex;

  const mlKemCt = fromB64(vault.payload.mlKem1024CtB64);
  const ephPk = fromB64(vault.payload.ephemeralX25519PkB64);
  const iv = fromB64(vault.payload.ivB64);
  const ct = fromB64(vault.payload.ciphertextB64);
  const sig = fromB64(vault.signature.sigB64);

  const transcript = computeSignatureTranscript(vault.publicKeys.fingerprintHex, vault.updatedAt, mlKemCt, ephPk, iv, ct);
  const valid = fingerprintMatches && ml_dsa87.verify(sig, transcript, dsaPk);
  return { valid, fingerprintMatches };
}

/**
 * Unlock a Post-Quantum Vault:
 *  1. Verify ML-DSA-87 signature BEFORE touching decryption
 *  2. Derive KEK from Security Key PRF secret and/or passphrase
 *  3. Unwrap ML-KEM-1024 + X25519 + ML-DSA-87 private keys
 *  4. Decapsulate ML-KEM-1024 + X25519 hybrid DEK and decrypt AES-256-GCM profile
 */
export async function unlockPQVault(
  vault: PQVaultRecord,
  auth: { prfSecret?: Uint8Array; passphrase?: string },
): Promise<{ profile: FiscalProfile2026; keys: UnlockedKeyBundle }> {
  if (vault.version !== VAULT_VERSION) {
    throw new Error(`Unsupported vault version: ${vault.version}`);
  }
  const sigCheck = verifyPQVaultSignature(vault);
  if (!sigCheck.valid) {
    throw new Error('Post-Quantum ML-DSA-87 signature verification failed (vault tampered or corrupted).');
  }

  const kdfSalt = fromB64(vault.kdf.saltB64);
  const kek = deriveKek(auth, kdfSalt, vault.kdf.N, vault.kdf.r, vault.kdf.p);

  let privateJsonBytes: Uint8Array;
  try {
    const wrapAad = enc.encode(`${VAULT_VERSION}|wrap|${vault.publicKeys.fingerprintHex}|${vault.unlockMode}`);
    privateJsonBytes = await aesGcmDecrypt(
      kek,
      fromB64(vault.wrappedPrivateKeys.ivB64),
      fromB64(vault.wrappedPrivateKeys.ciphertextB64),
      wrapAad,
    );
  } catch {
    zeroize(kek);
    throw new Error('Decryption failed: invalid Security Key or passphrase.');
  }

  const parsedSk = JSON.parse(dec.decode(privateJsonBytes)) as {
    mlKemSk: string;
    x25519Sk: string;
    mlDsaSk: string;
  };
  zeroize(privateJsonBytes);

  const mlKemSk = fromB64(parsedSk.mlKemSk);
  const x25519Sk = fromB64(parsedSk.x25519Sk);
  const mlDsaSk = fromB64(parsedSk.mlDsaSk);
  const mlKemPk = fromB64(vault.publicKeys.mlKem1024PkB64);
  const x25519Pk = fromB64(vault.publicKeys.x25519PkB64);
  const mlDsaPk = fromB64(vault.publicKeys.mlDsa87PkB64);

  const mlKemCt = fromB64(vault.payload.mlKem1024CtB64);
  const ephPk = fromB64(vault.payload.ephemeralX25519PkB64);
  const mlKemSs = ml_kem1024.decapsulate(mlKemCt, mlKemSk);
  const xSs = x25519.getSharedSecret(x25519Sk, ephPk);
  const dek = combineHybridDek(mlKemSs, xSs, mlKemCt, ephPk, x25519Pk);
  zeroize(mlKemSs);
  zeroize(xSs);

  const payloadAad = enc.encode(`${VAULT_VERSION}|payload|${vault.publicKeys.fingerprintHex}|${vault.updatedAt}`);
  const ptBytes = await aesGcmDecrypt(dek, fromB64(vault.payload.ivB64), fromB64(vault.payload.ciphertextB64), payloadAad);
  zeroize(dek);

  const profile = JSON.parse(dec.decode(ptBytes)) as FiscalProfile2026;
  zeroize(ptBytes);

  return {
    profile,
    keys: {
      mlKemSk,
      mlKemPk,
      x25519Sk,
      x25519Pk,
      mlDsaSk,
      mlDsaPk,
      fingerprintHex: vault.publicKeys.fingerprintHex,
      kek,
    },
  };
}

// ============================================================================
// WebAuthn FIDO2 Hardware Security Key + PRF Extension Helpers
// ============================================================================

export function isWebAuthnAvailable(): boolean {
  return typeof window !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.credentials && typeof PublicKeyCredential !== 'undefined';
}

export async function detectPasskeySupport(): Promise<PasskeyCapabilities> {
  const webauthn = isWebAuthnAvailable();
  if (!webauthn) {
    return { webauthn: false, platformPasskey: false, conditionalMediation: false };
  }
  let platformPasskey = false;
  let conditionalMediation = false;
  try {
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      platformPasskey = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {}
  try {
    const pkc = PublicKeyCredential as unknown as { isConditionalMediationAvailable?: () => Promise<boolean> };
    if (typeof pkc.isConditionalMediationAvailable === 'function') {
      conditionalMediation = await pkc.isConditionalMediationAvailable();
    }
  } catch {}
  return { webauthn, platformPasskey, conditionalMediation };
}

/**
 * Enroll either a Browser Passkey (discoverable resident key via Touch ID, Windows Hello,
 * iCloud Keychain, Google Password Manager, 1Password, Bitwarden, etc.)
 * OR an external Hardware Security Key (USB / NFC FIDO2: YubiKey, Titan, SoloKey, Nitrokey).
 */
export async function enrollSecurityKey(
  keyLabel: string,
  kind: AuthenticatorKind = 'passkey',
): Promise<{ meta: WebAuthnKeyMeta; prfSecret?: Uint8Array }> {
  if (!isWebAuthnAvailable()) {
    throw new Error('WebAuthn / Passkeys are not available in this browser or context (requires HTTPS or localhost).');
  }
  const rpId = window.location.hostname;
  const challenge = randomBytes(32);
  const userId = randomBytes(16);
  const prfSalt = randomBytes(32);

  const buildOptions = (residentKey: ResidentKeyRequirement): CredentialCreationOptions => ({
    publicKey: {
      rp: { name: 'impots.dev — Post-Quantum Fiscal Vault', id: rpId },
      user: {
        id: asArrayBuffer(userId),
        name: keyLabel || (kind === 'passkey' ? 'impots.dev Passkey' : 'impots.dev Security Key'),
        displayName: keyLabel || (kind === 'passkey' ? 'impots.dev Passkey' : 'impots.dev Security Key'),
      },
      challenge: asArrayBuffer(challenge),
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },   // ES256
        { type: 'public-key', alg: -257 }, // RS256
        { type: 'public-key', alg: -8 },   // EdDSA
      ],
      authenticatorSelection: {
        ...(kind === 'security-key' ? { authenticatorAttachment: 'cross-platform' as const } : {}),
        residentKey,
        requireResidentKey: residentKey === 'required',
        userVerification: 'required',
      },
      timeout: 90000,
      attestation: 'none',
      extensions: {
        prf: { eval: { first: asArrayBuffer(prfSalt) } },
      } as AuthenticationExtensionsClientInputs,
    },
  });

  let cred: PublicKeyCredential | null = null;
  try {
    // Request a genuine discoverable Passkey first (residentKey: 'required')
    cred = (await navigator.credentials.create(
      buildOptions(kind === 'passkey' ? 'required' : 'preferred'),
    )) as PublicKeyCredential | null;
  } catch (err: any) {
    // Graceful fallback if an older authenticator rejects residentKey:'required'
    if (kind === 'passkey' && err?.name !== 'NotAllowedError') {
      cred = (await navigator.credentials.create(buildOptions('preferred'))) as PublicKeyCredential | null;
    } else {
      throw err;
    }
  }
  if (!cred) throw new Error('Passkey / Security key enrollment was cancelled.');

  const credId = new Uint8Array(cred.rawId);
  const extOut = (cred.getClientExtensionResults?.() ?? {}) as {
    prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
  };

  let prfSecret: Uint8Array | undefined;
  let prfSupported = Boolean(extOut.prf?.enabled);

  if (extOut.prf?.results?.first) {
    prfSecret = new Uint8Array(extOut.prf.results.first);
    prfSupported = true;
  } else if (prfSupported) {
    // Many browser passkey providers (Chrome/Safari/iCloud/1Password) signal prf.enabled=true
    // on create() and evaluate the PRF output on the first get() assertion.
    const authRes = await authenticateSecurityKey(toB64(credId), toB64(prfSalt));
    if (authRes.prfSecret) {
      prfSecret = authRes.prfSecret;
      prfSupported = true;
    }
  }

  return {
    meta: {
      credentialIdB64: toB64(credId),
      prfSaltB64: toB64(prfSalt),
      rpId,
      keyLabel: keyLabel || (kind === 'passkey' ? 'Browser Passkey' : 'FIDO2 Security Key'),
      authenticatorKind: kind,
      prfSupported: Boolean(prfSecret),
      createdAt: new Date().toISOString(),
    },
    prfSecret,
  };
}

export async function authenticateSecurityKey(
  credentialIdB64: string,
  prfSaltB64: string,
  discoverable = false,
): Promise<{ verified: boolean; prfSecret?: Uint8Array }> {
  if (!isWebAuthnAvailable()) {
    throw new Error('WebAuthn / Passkeys are not available in this browser.');
  }
  const challenge = randomBytes(32);
  const credId = credentialIdB64 ? fromB64(credentialIdB64) : null;
  const prfSalt = fromB64(prfSaltB64);

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: asArrayBuffer(challenge),
      rpId: window.location.hostname,
      ...(!discoverable && credId ? { allowCredentials: [{ type: 'public-key', id: asArrayBuffer(credId) }] } : {}),
      userVerification: 'required',
      timeout: 90000,
      extensions: {
        prf: { eval: { first: asArrayBuffer(prfSalt) } },
      } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;

  if (!assertion) throw new Error('Passkey / Security key authentication was cancelled.');

  const extOut = (assertion.getClientExtensionResults?.() ?? {}) as {
    prf?: { results?: { first?: ArrayBuffer } };
  };
  const first = extOut.prf?.results?.first;
  return {
    verified: true,
    prfSecret: first ? new Uint8Array(first) : undefined,
  };
}

// ============================================================================
// Encrypted-Only Local IndexedDB Persistence
// ============================================================================

const IDB_NAME = 'impots-dev-pq-vault';
const IDB_STORE = 'vaults';
const IDB_KEY = 'primary';

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVaultToIDB(vault: PQVaultRecord): Promise<void> {
  const db = await openVaultDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(vault, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadVaultFromIDB(): Promise<PQVaultRecord | null> {
  const db = await openVaultDB();
  try {
    return await new Promise<PQVaultRecord | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as PQVaultRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteVaultFromIDB(): Promise<void> {
  const db = await openVaultDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
