import { localePath, type Locale } from '../i18n/translations';
import { DETAILED_COUNTRIES, type WorldCountry } from './worldCompare';

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SLUG_OVERRIDES_FR: Record<string, string> = {
  USA: 'etats-unis',
  GBR: 'royaume-uni',
  ARE: 'emirats-arabes-unis',
  KOR: 'coree-du-sud',
  NZL: 'nouvelle-zelande',
  ZAF: 'afrique-du-sud',
  SAU: 'arabie-saoudite',
  NLD: 'pays-bas',
  MKD: 'macedoine-du-nord',
  VNM: 'viet-nam',
  HKG: 'hong-kong',
  CZE: 'tchequie',
};

const SLUG_OVERRIDES_EN: Record<string, string> = {
  USA: 'united-states',
  GBR: 'united-kingdom',
  ARE: 'united-arab-emirates',
  KOR: 'south-korea',
  NZL: 'new-zealand',
  ZAF: 'south-africa',
  SAU: 'saudi-arabia',
  NLD: 'netherlands',
  MKD: 'north-macedonia',
  VNM: 'vietnam',
  HKG: 'hong-kong',
  CZE: 'czechia',
  RUS: 'russia',
  TUR: 'turkey',
  SVK: 'slovakia',
  EGY: 'egypt',
  IRN: 'iran',
};

export function countrySlug(c: WorldCountry, lang: Locale = 'fr'): string {
  if (lang === 'fr') {
    return SLUG_OVERRIDES_FR[c.iso3] ?? slugify(c.nameFr || c.nameEn);
  }
  return SLUG_OVERRIDES_EN[c.iso3] ?? slugify(c.nameEn);
}

export function countryPagePath(c: WorldCountry, lang: Locale = 'fr'): string {
  return localePath(lang, `/monde/${countrySlug(c, lang)}`);
}

export function getAllCountryPaths(lang: Locale): { slug: string; country: WorldCountry }[] {
  return DETAILED_COUNTRIES.map((country) => ({
    slug: countrySlug(country, lang),
    country,
  }));
}
