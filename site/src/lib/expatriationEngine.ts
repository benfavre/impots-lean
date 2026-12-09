import { calcIFI2026 } from './tax2026';
import { COUNTRY_BY_ISO3, simulateCountrySalary, type WorldCountry } from './worldCompare';

export interface ExpatScenarioInput {
  mode: 'relocate' | 'frontalier';
  targetIso3: string;
  isFrenchNational: boolean;
  grossSalaryEur: number;
  equityGainEur: number;
  cryptoGainEur: number;
  cryptoHoldMonths: number;
  realEstateNetEur: number;
  financialPortfolioEur: number;
  latentGainEur: number;
  estateForChildrenEur: number;
}

export interface ExpatSideBreakdown {
  iso3: string;
  laborNetAnnualEur: number;
  laborNetPppFrEur: number;
  capitalAndCryptoTaxEur: number;
  annualWealthTaxEur: number;
  totalAnnualNetKeptEur: number;
  estateTaxOneChildEur: number;
}

export interface ExpatComparisonResult {
  france: ExpatSideBreakdown;
  target: ExpatSideBreakdown;
  targetCountry: WorldCountry;
  annualNetDeltaEur: number;
  annualPppDeltaEur: number;
  estateTaxDeltaEur: number;
  exitTaxTriggered: boolean;
  exitTaxAmountEur: number;
  treatySummaryFr: string;
  treatySummaryEn: string;
  alertsFr: string[];
  alertsEn: string[];
}

export const FRONTALIER_COUNTRIES = ['CHE', 'LUX', 'BEL', 'DEU', 'MCO'] as const;

const ZERO_ESTATE_ISO3 = new Set([
  'SWE', 'AUT', 'PRT', 'NOR', 'EST', 'AUS', 'CAN', 'SGP', 'HKG', 'ARE',
  'QAT', 'SAU', 'KWT', 'OMN', 'BHR', 'MCO', 'AND', 'NZL', 'MYS', 'ISR', 'MEX', 'IND', 'CHN',
]);

/** Direct-line inheritance tax for 1 child matching Lean 4 `EstateAndWealth.lean`. */
export function calcCountryEstateTaxOneChild(iso3: string, estateEur: number): number {
  const e = Math.max(0, estateEur);
  if (ZERO_ESTATE_ISO3.has(iso3)) return 0;

  if (iso3 === 'FRA') {
    const t = Math.max(0, e - 100000);
    return Math.round(
      Math.min(t, 8072) * 0.05 +
      Math.max(0, Math.min(t, 12109) - 8072) * 0.10 +
      Math.max(0, Math.min(t, 15932) - 12109) * 0.15 +
      Math.max(0, Math.min(t, 552324) - 15932) * 0.20 +
      Math.max(0, Math.min(t, 902838) - 552324) * 0.30 +
      Math.max(0, Math.min(t, 1805677) - 902838) * 0.40 +
      Math.max(0, t - 1805677) * 0.45,
    );
  }
  if (iso3 === 'DEU') {
    const t = Math.max(0, e - 400000);
    if (t === 0) return 0;
    if (t <= 75000) return Math.round(t * 0.07);
    if (t <= 300000) return Math.round(t * 0.11);
    if (t <= 600000) return Math.round(t * 0.15);
    if (t <= 6000000) return Math.round(t * 0.19);
    return Math.round(t * 0.23);
  }
  if (iso3 === 'GBR') {
    // £325k NRB (~€380k) + 40%
    return Math.round(Math.max(0, e - 380000) * 0.40);
  }
  if (iso3 === 'USA') {
    // $13.99M federal exemption (~€12.9M)
    return Math.round(Math.max(0, e - 12900000) * 0.40);
  }
  if (iso3 === 'ITA') {
    // €1,000,000 child allowance + 4% flat
    return Math.round(Math.max(0, e - 1000000) * 0.04);
  }
  if (iso3 === 'CHE' || iso3 === 'LUX') {
    // Direct line children exempt in almost all cantons / Luxembourg
    return 0;
  }
  if (iso3 === 'BEL') {
    const t = Math.max(0, e - 50000);
    return Math.round(Math.min(t, 200000) * 0.09 + Math.max(0, t - 200000) * 0.27);
  }
  if (iso3 === 'ESP') {
    // Regional Bonificación averages ~75–99% (Madrid/Andalucía) -> indicative ~3% effective above €100k
    return Math.round(Math.max(0, e - 100000) * 0.03);
  }
  if (iso3 === 'NLD') {
    const t = Math.max(0, e - 25187);
    return Math.round(Math.min(t, 152368) * 0.10 + Math.max(0, t - 152368) * 0.20);
  }
  // Indicative direct-line average for other countries
  return Math.round(Math.max(0, e - 250000) * 0.10);
}

/** Annual net wealth tax matching Lean 4 `EstateAndWealth.lean` & `CapitalAndCrypto.lean`. */
export function calcCountryWealthTax(
  iso3: string,
  realEstateNetEur: number,
  financialPortfolioEur: number,
): number {
  const re = Math.max(0, realEstateNetEur);
  const fin = Math.max(0, financialPortfolioEur);
  const total = re + fin;

  if (iso3 === 'FRA') {
    // IFI applies strictly to net real estate > €1.3M (financial portfolio exempt!)
    return Math.round(calcIFI2026(re).ifiEuros);
  }
  if (iso3 === 'NOR') {
    // Formuesskatt: 1.0% €150k–€1.7M, 1.1% > €1.7M on ALL net wealth
    return Math.round(
      Math.max(0, Math.min(total, 1700000) - 150000) * 0.01 +
      Math.max(0, total - 1700000) * 0.011,
    );
  }
  if (iso3 === 'NLD') {
    // Box 3 deemed-return wealth yield tax (~2.17% on financial assets > €57,684)
    return Math.round(Math.max(0, fin - 57684) * 0.0217);
  }
  if (iso3 === 'CHE') {
    // Cantonal average wealth tax (~0.35% above €150k net wealth)
    return Math.round(Math.max(0, total - 150000) * 0.0035);
  }
  if (iso3 === 'ESP') {
    // Patrimonio / Solidaridad Grandes Fortunas (~0.5% above €1M regional avg)
    return Math.round(Math.max(0, total - 1000000) * 0.005);
  }
  return 0;
}

/** Annual equity & crypto capital gains tax matching Lean 4 `CapitalAndCrypto.lean`. */
export function calcCountryCapitalCryptoTax(
  country: WorldCountry,
  equityGainEur: number,
  cryptoGainEur: number,
  cryptoHoldMonths: number,
): number {
  const eq = Math.max(0, equityGainEur);
  const cr = Math.max(0, cryptoGainEur);
  const iso = country.iso3;

  if (iso === 'FRA') {
    return Math.round((eq + cr) * 0.314);
  }
  if (iso === 'DEU') {
    const eqTax = eq * 0.26375;
    const crTax = cryptoHoldMonths > 12 || cr < 1000 ? 0 : cr * 0.42;
    return Math.round(eqTax + crTax);
  }
  if (iso === 'LUX') {
    const eqTax = cryptoHoldMonths > 6 ? 0 : eq * 0.42;
    const crTax = cryptoHoldMonths > 6 ? 0 : cr * 0.42;
    return Math.round(eqTax + crTax);
  }
  if (iso === 'NLD') {
    // Covered under Box 3 notional wealth tax (no separate realization CGT on private portfolio)
    return 0;
  }
  const cgtRate = (country.tax?.cgt ?? 20) / 100;
  return Math.round((eq + cr) * cgtRate);
}

export function runExpatriationComparison(input: ExpatScenarioInput): ExpatComparisonResult {
  const fraCountry = COUNTRY_BY_ISO3.FRA;
  const targetCountry = COUNTRY_BY_ISO3[input.targetIso3] ?? COUNTRY_BY_ISO3.CHE;
  const iso = targetCountry.iso3;

  // 1. Stay in France baseline
  const fraLabor = simulateCountrySalary(fraCountry, input.grossSalaryEur);
  const fraCapTax = calcCountryCapitalCryptoTax(
    fraCountry,
    input.equityGainEur,
    input.cryptoGainEur,
    input.cryptoHoldMonths,
  );
  const fraWealthTax = calcCountryWealthTax('FRA', input.realEstateNetEur, input.financialPortfolioEur);
  const fraEstateTax = calcCountryEstateTaxOneChild('FRA', input.estateForChildrenEur);
  const fraTotalNetKept =
    fraLabor.netAnnualEur +
    input.equityGainEur +
    input.cryptoGainEur -
    fraCapTax -
    fraWealthTax;

  const france: ExpatSideBreakdown = {
    iso3: 'FRA',
    laborNetAnnualEur: fraLabor.netAnnualEur,
    laborNetPppFrEur: fraLabor.netAnnualEur,
    capitalAndCryptoTaxEur: fraCapTax,
    annualWealthTaxEur: fraWealthTax,
    totalAnnualNetKeptEur: Math.round(fraTotalNetKept),
    estateTaxOneChildEur: fraEstateTax,
  };

  // 2. Target scenario (full relocation vs French resident Frontalier)
  const rawTargetLabor = simulateCountrySalary(targetCountry, input.grossSalaryEur);
  const alertsFr: string[] = [];
  const alertsEn: string[] = [];

  let targetLaborNet = rawTargetLabor.netAnnualEur;
  let targetLaborPpp = rawTargetLabor.netMonthlyPppFrEur * 12;
  let targetCapTax: number;
  let targetWealthTax: number;
  let targetEstateTax: number;
  let exitTaxTriggered = false;
  let exitTaxAmountEur = 0;
  let treatySummaryFr = '';
  let treatySummaryEn = '';

  if (input.mode === 'frontalier') {
    // Living in France, working across the border:
    // Capital, wealth (IFI), and inheritance stay under French residence law, while labor
    // benefits from foreign social charges / cross-border treaty rules!
    targetCapTax = fraCapTax;
    targetWealthTax = fraWealthTax;
    targetEstateTax = fraEstateTax;
    // Living in France -> purchasing power is French cost of living (1:1 nominal EUR)
    targetLaborPpp = targetLaborNet;

    if (iso === 'CHE') {
      treatySummaryFr =
        'Statut frontalier France–Suisse : cotisations sociales suisses (~11,5 % plafonnées) + impôt à la source à Genève (ou IR en France dans les 8 cantons de l’accord de 1983 : Vaud, Bâle, Neuchâtel…). Vous vivez aux prix français.';
      treatySummaryEn =
        'France–Switzerland commuter: Swiss social security (~11.5% capped) + Geneva withholding tax (or French IR under the 1983 8-canton accord). Living costs remain at French levels.';
      alertsFr.push('Assurance maladie obligatoire (CMU frontaliers 8 % du RFR ou LAMal suisse ~300–450 CHF/m) à déduire selon votre option.');
      alertsEn.push('Mandatory cross-border health insurance (French CMU 8% of RFR or Swiss LAMal ~300–450 CHF/mo) applies.');
    } else if (iso === 'LUX') {
      treatySummaryFr =
        'Convention France–Luxembourg (Art. 23B crédit d’impôt) : salaire imposé au Luxembourg (barème LIR + cotisations ~12,45 %) et exonéré d’IR supplémentaire en France dans la limite de 34 jours de télétravail/an.';
      treatySummaryEn =
        'France–Luxembourg treaty (OECD Art. 23B credit): salary taxed in Luxembourg (~12.45% SS) with no French top-up up to 34 remote-work days/year.';
      alertsFr.push('Plafond de 34 jours de télétravail depuis la France : au-delà, la quote-part télétravaillée redevient imposable en France.');
      alertsEn.push('34-day remote-work cap from France: days above 34 become taxable in France.');
    } else if (iso === 'MCO') {
      treatySummaryFr =
        'Frontalier France–Monaco : cotisations sociales monégasques (CSM ~13,5 %), mais imposition à l’IR en France (CGI Art. 197) comme résident fiscal français.';
      treatySummaryEn =
        'France–Monaco commuter: Monaco social security (~13.5%), with personal income tax paid in France as a French tax resident.';
      targetLaborNet = Math.max(0, input.grossSalaryEur - Math.round(input.grossSalaryEur * 0.135) - fraLabor.pitEur);
      targetLaborPpp = targetLaborNet;
    } else {
      treatySummaryFr = `Travailleur frontalier France–${targetCountry.nameFr} : cotisations du pays d’emploi et élimination de la double imposition selon la convention bilatérale (Modèle OCDE Art. 23A/23B).`;
      treatySummaryEn = `France–${targetCountry.nameEn} commuter: employment-state social security with double taxation eliminated under OECD Art. 23A/23B.`;
    }
  } else {
    // Full expatriation (tax residence moved out of France)
    if (iso === 'MCO' && input.isFrenchNational) {
      // Lean 4 verified: 1963 Franco-Monegasque Convention Art. 7!
      const mcoSs = Math.round(input.grossSalaryEur * 0.135);
      targetLaborNet = Math.max(0, input.grossSalaryEur - mcoSs - fraLabor.pitEur);
      targetLaborPpp = Math.round(targetLaborNet / 1.35);
      alertsFr.push(
        'Convention fiscale franco-monégasque de 1963 (Art. 7) : en tant que ressortissant français, vous restez redevable de l’IR français à Monaco (prouvé en Lean 4 : monaco_1963_french_national_asymmetry_at_100k).',
      );
      alertsEn.push(
        '1963 Franco-Monegasque Convention (Art. 7): French nationals living in Monaco remain subject to French CGI Art. 197 income tax (proven in Lean 4).',
      );
    }

    targetCapTax = calcCountryCapitalCryptoTax(
      targetCountry,
      input.equityGainEur,
      input.cryptoGainEur,
      input.cryptoHoldMonths,
    );
    targetWealthTax = calcCountryWealthTax(iso, input.realEstateNetEur, input.financialPortfolioEur);
    targetEstateTax = calcCountryEstateTaxOneChild(iso, input.estateForChildrenEur);

    // France Exit Tax check (CGI Art. 167 bis — proven in EstateAndWealth.lean!)
    if (iso !== 'FRA' && input.financialPortfolioEur >= 800000 && input.latentGainEur > 0) {
      exitTaxTriggered = true;
      exitTaxAmountEur = Math.round(input.latentGainEur * 0.314);
      alertsFr.push(
        `Exit Tax française déclenchée (CGI Art. 167 bis) : portefeuille ≥ 800 000 € → ${exitTaxAmountEur.toLocaleString('fr-FR')} € d’impôt latent (sursis automatique en UE/EEE/Suisse, dégrèvement après 2 ans ou 5 ans si > 2,57 M€).`,
      );
      alertsEn.push(
        `French Exit Tax triggered (CGI Art. 167 bis): portfolio ≥ €800,000 → €${exitTaxAmountEur.toLocaleString('en-US')} latent tax (automatic deferral in EU/EEA/Switzerland; waived after 2–5 yrs holding).`,
      );
    }

    treatySummaryFr = `Expatriation fiscale complète vers ${targetCountry.nameFr} : imposition intégrale selon la loi locale (IR, plus-values, patrimoine et successions). Sous réserve de transfert effectif du foyer fiscal (CGI Art. 4 B).`;
    treatySummaryEn = `Full tax relocation to ${targetCountry.nameEn}: labor, capital gains, wealth, and estate taxed locally, subject to effective tax-residency transfer (CGI Art. 4 B).`;

    if (iso === 'GBR' && input.grossSalaryEur >= 115000 && input.grossSalaryEur <= 150000) {
      alertsFr.push('Zone piège UK £100k–£125 140 : taux marginal effectif de 60 % prouvé en Lean 4 (retrait de la Personal Allowance).');
      alertsEn.push('UK £100k–£125,140 trap zone: 60% effective marginal tax rate proven in Lean 4.');
    }
    if (iso === 'NLD' && input.financialPortfolioEur > 100000) {
      alertsFr.push('Pays-Bas Box 3 : imposition annuelle sur rendement fictif (~2,17 %) même sans vente de titres (prouvé en Lean 4).');
      alertsEn.push('Netherlands Box 3: annual notional-yield tax (~2.17%) applies even with €0 realized gain (proven in Lean 4).');
    }
    if (iso === 'DEU' && input.cryptoGainEur > 0 && input.cryptoHoldMonths <= 12) {
      alertsFr.push('Allemagne EStG §23 : attendez > 12 mois (366 jours) de détention crypto pour passer de ~42 % à 0 % d’impôt (prouvé en Lean 4) !');
      alertsEn.push('Germany EStG §23: holding crypto > 12 months (366 days) drops tax from ~42% strictly to 0% (proven in Lean 4)!');
    }
    if (iso === 'ARE' || iso === 'QAT' || iso === 'SAU' || iso === 'USA') {
      alertsFr.push('Hors prélèvements obligatoires : prévoyez le coût privé de l’assurance santé, de la retraite par capitalisation et de la scolarité internationale.');
      alertsEn.push('Outside statutory payroll taxes: budget separately for private healthcare, funded retirement savings, and international schooling.');
    }
  }

  const targetTotalNetKept =
    targetLaborNet +
    input.equityGainEur +
    input.cryptoGainEur -
    targetCapTax -
    targetWealthTax;

  const target: ExpatSideBreakdown = {
    iso3: iso,
    laborNetAnnualEur: Math.round(targetLaborNet),
    laborNetPppFrEur: Math.round(targetLaborPpp),
    capitalAndCryptoTaxEur: targetCapTax,
    annualWealthTaxEur: targetWealthTax,
    totalAnnualNetKeptEur: Math.round(targetTotalNetKept),
    estateTaxOneChildEur: targetEstateTax,
  };

  return {
    france,
    target,
    targetCountry,
    annualNetDeltaEur: target.totalAnnualNetKeptEur - france.totalAnnualNetKeptEur,
    annualPppDeltaEur:
      (target.laborNetPppFrEur + input.equityGainEur + input.cryptoGainEur - targetCapTax - targetWealthTax) -
      france.totalAnnualNetKeptEur,
    estateTaxDeltaEur: france.estateTaxOneChildEur - target.estateTaxOneChildEur,
    exitTaxTriggered,
    exitTaxAmountEur,
    treatySummaryFr,
    treatySummaryEn,
    alertsFr,
    alertsEn,
  };
}
