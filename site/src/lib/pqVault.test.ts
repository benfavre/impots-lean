import { describe, expect, test } from 'bun:test';
import {
  createPQVault,
  unlockPQVault,
  updatePQVaultPayload,
  verifyPQVaultSignature,
  randomBytes,
  zeroizeKeyBundle,
  VAULT_VERSION,
  CIPHER_SUITE,
} from './pqVault';
import { createDefaultProfile } from './profileStore';

describe('Post-Quantum Hybrid Vault (ML-KEM-1024 + X25519 + AES-256-GCM + ML-DSA-87)', () => {
  test('Full round-trip encryption, ML-DSA-87 verification & unlock with simulated WebAuthn PRF secret', async () => {
    const profile = createDefaultProfile();
    profile.salaireBrutAnnuel = 65629;
    profile.donColuche = 1000;
    profile.notes = 'Confidential 2026 tax note — zero plaintext on disk';

    const prfSecret = randomBytes(32);
    const { vault, keys } = await createPQVault(profile, {
      unlockMode: 'webauthn-prf',
      prfSecret,
      scryptN: 4096, // fast N for unit test speed; production defaults to 32768
    });

    expect(vault.version).toBe(VAULT_VERSION);
    expect(vault.cipherSuite).toBe(CIPHER_SUITE);
    // Ciphertext must not contain plaintext fields
    const serialized = JSON.stringify(vault);
    expect(serialized).not.toContain('Confidential 2026 tax note');
    expect(serialized).not.toContain('65629');

    // Public-key ML-DSA-87 verification passes
    expect(verifyPQVaultSignature(vault)).toEqual({ valid: true, fingerprintMatches: true });

    // Unlocking with the exact PRF secret restores the full profile
    const unlocked = await unlockPQVault(vault, { prfSecret });
    expect(unlocked.profile.salaireBrutAnnuel).toBe(65629);
    expect(unlocked.profile.donColuche).toBe(1000);
    expect(unlocked.profile.notes).toBe('Confidential 2026 tax note — zero plaintext on disk');

    // Re-encrypting updates ciphertext with fresh ML-KEM-1024 encapsulation (forward secrecy)
    unlocked.profile.salaireBrutAnnuel = 72000;
    const updated = await updatePQVaultPayload(vault, unlocked.profile, unlocked.keys);
    expect(updated.payload.mlKem1024CtB64).not.toBe(vault.payload.mlKem1024CtB64);
    expect(updated.payload.ephemeralX25519PkB64).not.toBe(vault.payload.ephemeralX25519PkB64);
    expect(verifyPQVaultSignature(updated).valid).toBe(true);

    const unlocked2 = await unlockPQVault(updated, { prfSecret });
    expect(unlocked2.profile.salaireBrutAnnuel).toBe(72000);

    zeroizeKeyBundle(keys);
    zeroizeKeyBundle(unlocked.keys);
    zeroizeKeyBundle(unlocked2.keys);
    expect(keys.mlKemSk.every((b) => b === 0)).toBe(true);
    expect(keys.kek.every((b) => b === 0)).toBe(true);
  });

  test('Rejects wrong Security Key PRF / wrong passphrase and rejects tampered ciphertext or metadata', async () => {
    const profile = createDefaultProfile();
    const { vault, keys } = await createPQVault(profile, {
      unlockMode: 'passphrase-only',
      passphrase: 'correct-horse-quantum-battery-staple',
      scryptN: 4096,
    });

    // Wrong passphrase fails AES-GCM KEK unwrap
    await expect(unlockPQVault(vault, { passphrase: 'wrong-passphrase' })).rejects.toThrow(/Decryption failed/);

    // Tampered timestamp (bound in ML-DSA-87 transcript + AAD) rejected before decryption
    const tamperedMeta = { ...vault, updatedAt: '2099-01-01T00:00:00.000Z' };
    expect(verifyPQVaultSignature(tamperedMeta).valid).toBe(false);
    await expect(unlockPQVault(tamperedMeta, { passphrase: 'correct-horse-quantum-battery-staple' })).rejects.toThrow(
      /ML-DSA-87 signature verification failed/,
    );

    // Tampered ciphertext rejected by ML-DSA-87
    const tamperedCt = {
      ...vault,
      payload: {
        ...vault.payload,
        ciphertextB64: 'A' + vault.payload.ciphertextB64.slice(1),
      },
    };
    expect(verifyPQVaultSignature(tamperedCt).valid).toBe(false);
    zeroizeKeyBundle(keys);
  });
});
