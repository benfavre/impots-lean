import type { SitIR, DomIR, TypeLoc, RegimeDMTO } from './tax2026';
import {
  toB64,
  fromB64,
  zeroizeKeyBundle,
  type PQVaultRecord,
  type UnlockedKeyBundle,
} from './pqVault';

export interface FiscalProfile2026 {
  schemaVersion: 1;
  label: string;
  updatedAt: string;

  // 1. Foyer & Revenus du travail
  sitIR: SitIR;
  domIR: DomIR;
  fraisPro10: boolean;
  nbEnfantsCharge: number;
  salaireBrutAnnuel: number;
  estCadre: boolean;
  effectif50Plus: boolean;

  // 2. Capitaux, PER, Crypto & Actionnariat
  dividendesBruts: number;
  tmiEstime: number;
  perRevenuProN1: number;
  perVersement: number;
  perReport3Ans: number;
  cryptoCession: number;
  cryptoPrixAcq: number;
  cryptoValeurPortefeuille: number;
  bspceGain: number;
  bspceAnciennete: number;

  // 3. Niches Fiscales & Dons (CGI 200-0 A)
  depensesEmploiDomicile: number;
  depensesGardeEnfant: number;
  nbEnfantsMoins6Ans: number;
  autresNichesPlafonnees: number;
  donColuche: number;
  donInteretGeneral: number;
  plafondOutreMerSofica: boolean;

  // 4. Patrimoine & Immobilier
  patrimoineImmoNetIFI: number;
  dmtoPrixProjet: number;
  dmtoRegime: RegimeDMTO;
  lmnpType: TypeLoc;
  lmnpLoyers: number;
  lmnpCharges: number;
  lmnpAmort: number;
  avPrimes: number;
  avGains: number;
  donationValeur: number;
  ageDonateur: number;

  // 5. Dirigeant & Entreprise
  dirigeantBudget: number;
  eurlCapitalSocial: number;
  entrepriseCA: number;
  entrepriseBeneficeIS: number;
  cfeTauxCommunal: number;

  // Notes libres chiffrées
  notes: string;
}

export function createDefaultProfile(): FiscalProfile2026 {
  return {
    schemaVersion: 1,
    label: 'Mon profil fiscal 2026',
    updatedAt: new Date().toISOString(),

    sitIR: 'celib',
    domIR: 'metro',
    fraisPro10: true,
    nbEnfantsCharge: 0,
    salaireBrutAnnuel: 58000,
    estCadre: true,
    effectif50Plus: false,

    dividendesBruts: 12000,
    tmiEstime: 30,
    perRevenuProN1: 58000,
    perVersement: 4000,
    perReport3Ans: 0,
    cryptoCession: 0,
    cryptoPrixAcq: 0,
    cryptoValeurPortefeuille: 0,
    bspceGain: 0,
    bspceAnciennete: 3,

    depensesEmploiDomicile: 3000,
    depensesGardeEnfant: 0,
    nbEnfantsMoins6Ans: 0,
    autresNichesPlafonnees: 0,
    donColuche: 500,
    donInteretGeneral: 200,
    plafondOutreMerSofica: false,

    patrimoineImmoNetIFI: 450000,
    dmtoPrixProjet: 350000,
    dmtoRegime: 'ancienDept500',
    lmnpType: 'meubleLongueDuree',
    lmnpLoyers: 0,
    lmnpCharges: 0,
    lmnpAmort: 0,
    avPrimes: 50000,
    avGains: 15000,
    donationValeur: 200000,
    ageDonateur: 60,

    dirigeantBudget: 100000,
    eurlCapitalSocial: 5000,
    entrepriseCA: 85000,
    entrepriseBeneficeIS: 40000,
    cfeTauxCommunal: 26.5,

    notes: '',
  };
}

/**
 * Strictly in-memory + tab-scoped ephemeral session (never persisted to localStorage or cookies,
 * never transmitted to any server). Automatically purged when the browser tab closes or immediately
 * zeroed when the user clicks "Lock & Zeroize".
 */
export interface UnlockedSession {
  profile: FiscalProfile2026;
  keys: UnlockedKeyBundle;
  vault: PQVaultRecord;
}

const SESSION_KEY = 'impots-pq-tab-session-v1';

interface SerializedSession {
  profile: FiscalProfile2026;
  vault: PQVaultRecord;
  keys: {
    mlKemSk: string;
    mlKemPk: string;
    x25519Sk: string;
    x25519Pk: string;
    mlDsaSk: string;
    mlDsaPk: string;
    fingerprintHex: string;
    kek: string;
  };
}

let activeProfileRam: FiscalProfile2026 | null = null;
let activeSessionRam: UnlockedSession | null = null;
let hydratedFromTab = false;

const listeners = new Set<(p: FiscalProfile2026 | null) => void>();
const sessionListeners = new Set<(s: UnlockedSession | null) => void>();

function serializeSession(s: UnlockedSession): string {
  const payload: SerializedSession = {
    profile: s.profile,
    vault: s.vault,
    keys: {
      mlKemSk: toB64(s.keys.mlKemSk),
      mlKemPk: toB64(s.keys.mlKemPk),
      x25519Sk: toB64(s.keys.x25519Sk),
      x25519Pk: toB64(s.keys.x25519Pk),
      mlDsaSk: toB64(s.keys.mlDsaSk),
      mlDsaPk: toB64(s.keys.mlDsaPk),
      fingerprintHex: s.keys.fingerprintHex,
      kek: toB64(s.keys.kek),
    },
  };
  return JSON.stringify(payload);
}

function deserializeSession(raw: string): UnlockedSession | null {
  try {
    const parsed = JSON.parse(raw) as SerializedSession;
    if (!parsed?.profile || !parsed?.vault || !parsed?.keys?.mlKemSk) return null;
    return {
      profile: parsed.profile,
      vault: parsed.vault,
      keys: {
        mlKemSk: fromB64(parsed.keys.mlKemSk),
        mlKemPk: fromB64(parsed.keys.mlKemPk),
        x25519Sk: fromB64(parsed.keys.x25519Sk),
        x25519Pk: fromB64(parsed.keys.x25519Pk),
        mlDsaSk: fromB64(parsed.keys.mlDsaSk),
        mlDsaPk: fromB64(parsed.keys.mlDsaPk),
        fingerprintHex: parsed.keys.fingerprintHex,
        kek: fromB64(parsed.keys.kek),
      },
    };
  } catch {
    return null;
  }
}

function ensureHydrated(): void {
  if (hydratedFromTab || typeof window === 'undefined') return;
  hydratedFromTab = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const restored = deserializeSession(raw);
    if (restored) {
      activeSessionRam = restored;
      activeProfileRam = restored.profile;
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // sessionStorage unavailable (sandboxed iframe / strict privacy)
  }
}

function broadcastSession(): void {
  for (const fn of listeners) fn(activeProfileRam);
  for (const fn of sessionListeners) fn(activeSessionRam);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('impots:session-changed', {
        detail: {
          unlocked: Boolean(activeSessionRam),
          label: activeProfileRam?.label ?? null,
          fingerprintHex: activeSessionRam?.keys.fingerprintHex ?? null,
        },
      }),
    );
  }
}

export function getUnlockedSession(): UnlockedSession | null {
  ensureHydrated();
  return activeSessionRam;
}

export function setUnlockedSession(session: UnlockedSession | null): void {
  hydratedFromTab = true;
  activeSessionRam = session;
  activeProfileRam = session ? session.profile : null;
  if (typeof window !== 'undefined') {
    try {
      if (session) {
        window.sessionStorage.setItem(SESSION_KEY, serializeSession(session));
      } else {
        window.sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage quota / privacy mode failures
    }
  }
  broadcastSession();
}

export function updateSessionProfile(profile: FiscalProfile2026, updatedVault?: PQVaultRecord): void {
  ensureHydrated();
  if (activeSessionRam) {
    setUnlockedSession({
      profile: { ...profile },
      keys: activeSessionRam.keys,
      vault: updatedVault ?? activeSessionRam.vault,
    });
  } else {
    setUnlockedProfile({ ...profile });
  }
}

export function lockAndZeroizeSession(): void {
  if (activeSessionRam) {
    zeroizeKeyBundle(activeSessionRam.keys);
  }
  setUnlockedSession(null);
}

export function subscribeUnlockedSession(fn: (s: UnlockedSession | null) => void): () => void {
  ensureHydrated();
  sessionListeners.add(fn);
  fn(activeSessionRam);
  return () => sessionListeners.delete(fn);
}

export function getUnlockedProfile(): FiscalProfile2026 | null {
  ensureHydrated();
  return activeProfileRam;
}

export function setUnlockedProfile(profile: FiscalProfile2026 | null): void {
  hydratedFromTab = true;
  activeProfileRam = profile;
  if (!profile && activeSessionRam) {
    zeroizeKeyBundle(activeSessionRam.keys);
    activeSessionRam = null;
    if (typeof window !== 'undefined') {
      try { window.sessionStorage.removeItem(SESSION_KEY); } catch {}
    }
  }
  broadcastSession();
}

export function subscribeUnlockedProfile(fn: (p: FiscalProfile2026 | null) => void): () => void {
  ensureHydrated();
  listeners.add(fn);
  fn(activeProfileRam);
  return () => listeners.delete(fn);
}
