import { describe, expect, test } from 'bun:test';
import { createDefaultProfile } from './profileStore';
import {
  createEncryptedShareFragment,
  decryptShareFragment,
  parseShareFragment,
} from './encryptedShare';

describe('Zero-Server AES-256-GCM Encrypted Share Links', () => {
  test('Round-trips a full profile snapshot with embedded URL-fragment key', async () => {
    const profile = createDefaultProfile();
    profile.label = 'Famille Martin';
    profile.salaireBrutAnnuel = 72000;

    const { fragment, mode } = await createEncryptedShareFragment({
      profile,
      includeWealth: true,
      note: 'Pour rendez-vous comptable',
    });

    expect(mode).toBe('key');
    expect(fragment.startsWith('#share=v1.')).toBe(true);

    const parsed = parseShareFragment(fragment);
    expect(parsed?.mode).toBe('key');

    const decoded = await decryptShareFragment(parsed!.raw);
    expect(decoded.profile.label).toBe('Famille Martin');
    expect(decoded.profile.salaireBrutAnnuel).toBe(72000);
    expect(decoded.note).toBe('Pour rendez-vous comptable');
    expect(decoded.includeWealth).toBe(true);
    expect(decoded.profile.biens.length).toBeGreaterThan(0);
  });

  test('Strips biens & assurances cleanly when includeWealth is false', async () => {
    const profile = createDefaultProfile();
    const { fragment } = await createEncryptedShareFragment({
      profile,
      includeWealth: false,
    });
    const parsed = parseShareFragment(fragment)!;
    const decoded = await decryptShareFragment(parsed.raw);
    expect(decoded.includeWealth).toBe(false);
    expect(decoded.profile.biens.length).toBe(0);
    expect(decoded.profile.assurances.length).toBe(0);
    expect(decoded.profile.patrimoineImmoNetIFI).toBe(0);
  });

  test('Passphrase-protected link requires exact code and rejects wrong passphrase', async () => {
    const profile = createDefaultProfile();
    profile.salaireBrutAnnuel = 95000;

    const { fragment, mode } = await createEncryptedShareFragment({
      profile,
      includeWealth: true,
      passphrase: 'code-comptable-2026',
    });

    expect(mode).toBe('passphrase');
    expect(fragment.startsWith('#share=v1p.')).toBe(true);

    const parsed = parseShareFragment(fragment)!;
    expect(parsed.mode).toBe('passphrase');

    await expect(decryptShareFragment(parsed.raw)).rejects.toThrow('PASSPHRASE_REQUIRED');
    await expect(decryptShareFragment(parsed.raw, 'mauvais-code')).rejects.toThrow();

    const ok = await decryptShareFragment(parsed.raw, 'code-comptable-2026');
    expect(ok.profile.salaireBrutAnnuel).toBe(95000);
  });
});
