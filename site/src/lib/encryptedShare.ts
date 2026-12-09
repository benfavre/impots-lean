/**
 * Zero-server End-to-End Encrypted Share Links (AES-256-GCM via Web Crypto).
 *
 * Payloads are encrypted locally in the browser and placed strictly inside the URL
 * `#fragment` (`#share=...`), which browsers NEVER transmit in HTTP requests (RFC 3986).
 *
 * Two modes:
 *  - Mode 1 (`v1`): random 256-bit AES key embedded in the URL fragment (1-click open for spouse/accountant).
 *  - Mode 2 (`v1p`): key derived via PBKDF2-SHA256 (200,000 iterations) from a short verbal passphrase/PIN
 *    shared separately (even holding the URL alone cannot decrypt the profile).
 */

import { normalizeProfile, type FiscalProfile2026 } from './profileStore';

export interface SharedDossierPayload {
  v: 1;
  createdAt: string;
  note?: string;
  includeWealth: boolean;
  profile: FiscalProfile2026;
}

export interface ParsedShareFragment {
  mode: 'key' | 'passphrase';
  raw: string;
}

const SHARE_PREFIX = 'share=';
const PBKDF2_ITERS = 200_000;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function compressBytes(raw: Uint8Array): Promise<{ compressed: boolean; data: Uint8Array }> {
  if (typeof CompressionStream === 'undefined') {
    return { compressed: false, data: raw };
  }
  try {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(raw as BufferSource);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    const out = new Uint8Array(buf);
    if (out.length < raw.length) return { compressed: true, data: out };
    return { compressed: false, data: raw };
  } catch {
    return { compressed: false, data: raw };
  }
}

async function decompressBytes(data: Uint8Array, compressed: boolean): Promise<Uint8Array> {
  if (!compressed) return data;
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser lacks DecompressionStream support');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(data as BufferSource);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function derivePassphraseKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export function sanitizeProfileForShare(profile: FiscalProfile2026, includeWealth: boolean): FiscalProfile2026 {
  const clone = normalizeProfile(JSON.parse(JSON.stringify(profile)));
  if (!includeWealth) {
    clone.biens = [];
    clone.assurances = [];
    clone.patrimoineImmoNetIFI = 0;
    clone.avPrimes = 0;
    clone.avGains = 0;
    clone.donationValeur = 0;
  }
  return clone;
}

export async function createEncryptedShareFragment(opts: {
  profile: FiscalProfile2026;
  includeWealth: boolean;
  note?: string;
  passphrase?: string;
}): Promise<{ fragment: string; byteLength: number; mode: 'key' | 'passphrase' }> {
  const payload: SharedDossierPayload = {
    v: 1,
    createdAt: new Date().toISOString(),
    note: opts.note?.trim() ? opts.note.trim().slice(0, 180) : undefined,
    includeWealth: opts.includeWealth,
    profile: sanitizeProfileForShare(opts.profile, opts.includeWealth),
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const { compressed, data } = await compressBytes(jsonBytes);
  const flagged = new Uint8Array(1 + data.length);
  flagged[0] = compressed ? 1 : 0;
  flagged.set(data, 1);

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pass = opts.passphrase?.trim() ?? '';

  if (pass.length > 0) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await derivePassphraseKey(pass, salt);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, flagged as BufferSource));
    const fragment = `#${SHARE_PREFIX}v1p.${toBase64Url(salt)}.${toBase64Url(iv)}.${toBase64Url(ct)}`;
    return { fragment, byteLength: ct.length, mode: 'passphrase' };
  }

  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', rawKey as BufferSource, { name: 'AES-GCM' }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, flagged as BufferSource));
  const fragment = `#${SHARE_PREFIX}v1.${toBase64Url(iv)}.${toBase64Url(ct)}.${toBase64Url(rawKey)}`;
  return { fragment, byteLength: ct.length, mode: 'key' };
}

export function parseShareFragment(hash: string): ParsedShareFragment | null {
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!clean.startsWith(SHARE_PREFIX)) return null;
  const raw = clean.slice(SHARE_PREFIX.length).trim();
  if (raw.startsWith('v1p.')) return { mode: 'passphrase', raw };
  if (raw.startsWith('v1.')) return { mode: 'key', raw };
  return null;
}

export async function decryptShareFragment(raw: string, passphrase?: string): Promise<SharedDossierPayload> {
  const parts = raw.split('.');
  if (parts[0] === 'v1' && parts.length === 4) {
    const iv = fromBase64Url(parts[1]);
    const ct = fromBase64Url(parts[2]);
    const rawKey = fromBase64Url(parts[3]);
    const key = await crypto.subtle.importKey('raw', rawKey as BufferSource, { name: 'AES-GCM' }, false, ['decrypt']);
    const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, ct as BufferSource));
    const compressed = pt[0] === 1;
    const jsonBytes = await decompressBytes(pt.slice(1), compressed);
    const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as SharedDossierPayload;
    parsed.profile = normalizeProfile(parsed.profile);
    return parsed;
  }

  if (parts[0] === 'v1p' && parts.length === 4) {
    if (!passphrase || !passphrase.trim()) {
      throw new Error('PASSPHRASE_REQUIRED');
    }
    const salt = fromBase64Url(parts[1]);
    const iv = fromBase64Url(parts[2]);
    const ct = fromBase64Url(parts[3]);
    const key = await derivePassphraseKey(passphrase.trim(), salt);
    const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, ct as BufferSource));
    const compressed = pt[0] === 1;
    const jsonBytes = await decompressBytes(pt.slice(1), compressed);
    const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as SharedDossierPayload;
    parsed.profile = normalizeProfile(parsed.profile);
    return parsed;
  }

  throw new Error('INVALID_SHARE_LINK');
}
