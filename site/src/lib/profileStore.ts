import type { SitIR, DomIR, TypeLoc, RegimeDMTO } from './tax2026';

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
 * Strictly in-memory decrypted profile session (never persisted to localStorage or cookies).
 * Zeroed immediately when the user locks their Post-Quantum Vault.
 */
let activeProfileRam: FiscalProfile2026 | null = null;
const listeners = new Set<(p: FiscalProfile2026 | null) => void>();

export function getUnlockedProfile(): FiscalProfile2026 | null {
  return activeProfileRam;
}

export function setUnlockedProfile(profile: FiscalProfile2026 | null): void {
  activeProfileRam = profile;
  for (const fn of listeners) fn(activeProfileRam);
}

export function subscribeUnlockedProfile(fn: (p: FiscalProfile2026 | null) => void): () => void {
  listeners.add(fn);
  fn(activeProfileRam);
  return () => listeners.delete(fn);
}
