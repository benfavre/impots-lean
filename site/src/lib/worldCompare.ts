/**
 * 100% client-side European & World Tax, Salary, Inequality & Purchasing Power Engine.
 * Combines 211 World Bank countries with 47 detailed EU-27 + OECD + major world tax models.
 */

import worldData from '../data/world_benchmarks.json';
import { calcSalaireBrutNet2026 } from './tax2026';
import type { Locale } from '../i18n/translations';

export interface DetailedTaxModel {
  totalTaxGdp: number;
  taxWedge: number;
  topPit: number;
  vat: number;
  cit: number;
  cgt: number;
  medNetMo: number;
  empSs: number;
  erSs: number;
  ssCap: number;
  pit: [number | null, number][];
  noteFr: string;
  noteEn: string;
}

export interface WorldCountry {
  iso3: string;
  iso2: string;
  nameEn: string;
  nameFr: string;
  region: string;
  income: string;
  eu27: boolean;
  oecd: boolean;
  pop: number;
  gdpPpp?: number;
  gdpNom?: number;
  gini?: number;
  top10?: number;
  bot20?: number;
  lifeExp?: number;
  pppRatio?: number;
  wbTaxGdp?: number;
  tax?: DetailedTaxModel;
}

export interface CountrySalarySimulation {
  country: WorldCountry;
  grossAnnualEur: number;
  empSsEur: number;
  pitEur: number;
  erSsEur: number;
  netAnnualEur: number;
  netMonthlyEur: number;
  superbrutEur: number;
  effectiveDedPct: number;     // (PIT + Emp SS) / Gross
  taxWedgePct: number;         // (PIT + Emp SS + Er SS) / Superbrut
  netMonthlyPppFrEur: number;  // Purchasing power expressed in France-equivalent €
  costOfLivingVsFrPct: number; // e.g. +58% for Switzerland, -22% for Spain
}

export const WORLD_BENCHMARKS_META = {
  fetchedAt: worldData.fetchedAt,
  totalCountries: worldData.totalCountries,
  detailedCount: worldData.detailedCount,
  eu27Count: worldData.eu27Count,
  sources: worldData.sources,
};

export const ALL_WORLD_COUNTRIES: WorldCountry[] = worldData.countries as unknown as WorldCountry[];

export const DETAILED_COUNTRIES: WorldCountry[] = ALL_WORLD_COUNTRIES.filter((c) => Boolean(c.tax));

export const COUNTRY_BY_ISO3: Record<string, WorldCountry> = Object.fromEntries(
  ALL_WORLD_COUNTRIES.map((c) => [c.iso3, c]),
);

function getPriceLevelRatio(c: WorldCountry | undefined): number {
  if (!c) return 0.76;
  if (c.pppRatio && c.pppRatio > 0.15) return c.pppRatio;
  if (c.gdpNom && c.gdpPpp && c.gdpPpp > 0) {
    return Math.max(0.2, Math.min(2.2, c.gdpNom / c.gdpPpp));
  }
  return 0.76;
}

const FRANCE_PPP = getPriceLevelRatio(COUNTRY_BY_ISO3.FRA);

export function countryFlag(iso2: string): string {
  if (!iso2 || iso2.length !== 2) return '';
  const code = iso2.toUpperCase();
  return String.fromCodePoint(
    0x1f1e6 + code.charCodeAt(0) - 65,
    0x1f1e6 + code.charCodeAt(1) - 65,
  );
}

const displayNamesCache: Partial<Record<Locale, Intl.DisplayNames | null>> = {};

export function getCountryName(c: WorldCountry, lang: Locale): string {
  if (lang === 'en') return c.nameEn;
  if (lang === 'fr' && c.nameFr !== c.nameEn) return c.nameFr;
  try {
    if (!(lang in displayNamesCache)) {
      displayNamesCache[lang] = typeof Intl !== 'undefined' && 'DisplayNames' in Intl
        ? new Intl.DisplayNames([lang], { type: 'region' })
        : null;
    }
    const dn = displayNamesCache[lang];
    if (dn && c.iso2 && c.iso2.length === 2) {
      const resolved = dn.of(c.iso2.toUpperCase());
      if (resolved && resolved !== c.iso2.toUpperCase()) return resolved;
    }
  } catch {}
  return lang === 'fr' ? c.nameFr : c.nameEn;
}

function calcProgressivePit(taxableIncome: number, brackets: [number | null, number][]): number {
  let prev = 0;
  let tax = 0;
  const inc = Math.max(0, taxableIncome);
  for (const [upper, ratePct] of brackets) {
    if (inc <= prev) break;
    const slice = upper === null ? inc - prev : Math.min(inc, upper) - prev;
    if (slice > 0) tax += slice * (ratePct / 100);
    if (upper === null) break;
    prev = upper;
  }
  return tax;
}

export function simulateCountrySalary(country: WorldCountry, grossAnnualEur: number): CountrySalarySimulation {
  const gross = Math.max(0, grossAnnualEur);
  const priceRatio = getPriceLevelRatio(country);
  const relativeCol = priceRatio / FRANCE_PPP;
  const costOfLivingVsFrPct = Math.round((relativeCol - 1) * 100);

  // Use exact Lean-4-verified French 2026 calculation for France
  if (country.iso3 === 'FRA') {
    const fr = calcSalaireBrutNet2026(gross, true, false, 'celib');
    const netAnnual = fr.netApresIREuros;
    const netMo = fr.netMensuelApresIR;
    const superbrut = fr.superbrutEuros;
    return {
      country,
      grossAnnualEur: gross,
      empSsEur: Math.round(fr.chargesSalEuros),
      pitEur: Math.round(fr.irEuros),
      erSsEur: Math.round(fr.chargesPatNetEuros),
      netAnnualEur: Math.round(netAnnual),
      netMonthlyEur: Math.round(netMo),
      superbrutEur: Math.round(superbrut),
      effectiveDedPct: gross > 0 ? Number((((gross - netAnnual) / gross) * 100).toFixed(1)) : 0,
      taxWedgePct: superbrut > 0 ? Number((((superbrut - netAnnual) / superbrut) * 100).toFixed(1)) : 0,
      netMonthlyPppFrEur: Math.round(netMo),
      costOfLivingVsFrPct: 0,
    };
  }

  const m = country.tax;
  if (!m) {
    throw new Error(`No detailed tax model for ${country.iso3}`);
  }

  const ssBase = m.ssCap > 0 ? Math.min(gross, m.ssCap) : gross;
  const empSsEur = ssBase * (m.empSs / 100);
  const erSsEur = ssBase * (m.erSs / 100);
  const taxable = Math.max(0, gross - empSsEur);
  const pitEur = calcProgressivePit(taxable, m.pit);
  const netAnnualEur = Math.max(0, gross - empSsEur - pitEur);
  const netMonthlyEur = netAnnualEur / 12;
  const superbrutEur = gross + erSsEur;

  return {
    country,
    grossAnnualEur: gross,
    empSsEur: Math.round(empSsEur),
    pitEur: Math.round(pitEur),
    erSsEur: Math.round(erSsEur),
    netAnnualEur: Math.round(netAnnualEur),
    netMonthlyEur: Math.round(netMonthlyEur),
    superbrutEur: Math.round(superbrutEur),
    effectiveDedPct: gross > 0 ? Number((((gross - netAnnualEur) / gross) * 100).toFixed(1)) : 0,
    taxWedgePct: superbrutEur > 0 ? Number((((superbrutEur - netAnnualEur) / superbrutEur) * 100).toFixed(1)) : 0,
    netMonthlyPppFrEur: Math.round(netMonthlyEur / relativeCol),
    costOfLivingVsFrPct,
  };
}

// World disposable income distribution (World Bank PIP / Our World in Data, EUR PPP equiv./yr)
const WORLD_INCOME_ANCHORS: { p: number; eurYear: number }[] = [
  { p: 10, eurYear: 720 },
  { p: 25, eurYear: 1350 },
  { p: 50, eurYear: 3150 },  // World median ~€262/mo PPP
  { p: 70, eurYear: 6800 },
  { p: 80, eurYear: 11200 }, // Top 20% humanity
  { p: 90, eurYear: 21500 }, // Top 10% humanity
  { p: 95, eurYear: 33500 }, // Top 5% humanity
  { p: 98, eurYear: 48000 }, // Top 2% humanity
  { p: 99, eurYear: 62000 }, // Top 1% humanity
  { p: 99.9, eurYear: 185000 },
];

export interface WorldIncomeRank {
  topPct: number;          // e.g. 4.2 means Top 4.2% of world population
  ratioToWorldMedian: number;
  worldMedianAnnualEur: number;
  labelFr: string;
  labelEn: string;
}

export function computeWorldIncomeRank(netAnnualEur: number): WorldIncomeRank {
  const v = Math.max(0, netAnnualEur);
  const med = 3150;
  let pct = 5;
  if (v <= WORLD_INCOME_ANCHORS[0].eurYear) {
    pct = 10 * (v / WORLD_INCOME_ANCHORS[0].eurYear);
  } else if (v >= WORLD_INCOME_ANCHORS[WORLD_INCOME_ANCHORS.length - 1].eurYear) {
    pct = 99.9;
  } else {
    for (let i = 1; i < WORLD_INCOME_ANCHORS.length; i++) {
      const a = WORLD_INCOME_ANCHORS[i - 1];
      const b = WORLD_INCOME_ANCHORS[i];
      if (v <= b.eurYear) {
        const r = (v - a.eurYear) / (b.eurYear - a.eurYear);
        pct = a.p + r * (b.p - a.p);
        break;
      }
    }
  }
  const topPct = Number(Math.max(0.1, 100 - pct).toFixed(pct >= 98 ? 1 : 0));
  const ratio = Number((v / med).toFixed(1));
  return {
    topPct,
    ratioToWorldMedian: ratio,
    worldMedianAnnualEur: med,
    labelFr: `Top ${String(topPct).replace('.', ',')}\u202f% mondial`,
    labelEn: `Global Top ${topPct}%`,
  };
}
