import { localePath, type Locale } from '../i18n/translations';
import { COUNTRY_BY_ISO3, type WorldCountry } from './worldCompare';
import { countrySlug } from './countrySlugs';

/**
 * Top 24 high-intent cross-border comparison corridors (France vs <Peer>).
 * Generated statically across all 4 locales (FR/EN/DE/ES) = 96 SEO landing pages.
 */
export const CORRIDOR_PEER_ISO3: readonly string[] = [
  'CHE', // Switzerland
  'DEU', // Germany
  'GBR', // United Kingdom
  'USA', // United States
  'ESP', // Spain
  'ITA', // Italy
  'BEL', // Belgium
  'LUX', // Luxembourg
  'NLD', // Netherlands
  'PRT', // Portugal
  'CAN', // Canada
  'ARE', // United Arab Emirates
  'SGP', // Singapore
  'HKG', // Hong Kong
  'MCO', // Monaco
  'AND', // Andorra
  'MAR', // Morocco
  'JPN', // Japan
  'AUS', // Australia
  'SWE', // Sweden
  'DNK', // Denmark
  'NOR', // Norway
  'IRL', // Ireland
  'POL', // Poland
] as const;

export const CORRIDOR_PEER_SET = new Set<string>(CORRIDOR_PEER_ISO3);

export function isCorridorPeer(iso3: string): boolean {
  return CORRIDOR_PEER_SET.has(iso3);
}

export function corridorPeerSlug(country: WorldCountry, lang: Locale = 'fr'): string {
  return countrySlug(country, lang);
}

export function corridorPagePath(iso3OrCountry: string | WorldCountry, lang: Locale = 'fr'): string | null {
  const c = typeof iso3OrCountry === 'string' ? COUNTRY_BY_ISO3[iso3OrCountry] : iso3OrCountry;
  if (!c || !CORRIDOR_PEER_SET.has(c.iso3)) return null;
  return localePath(lang, `/monde/france-vs-${corridorPeerSlug(c, lang)}`);
}

export function getAllCorridorPaths(lang: Locale): { peerSlug: string; country: WorldCountry }[] {
  const out: { peerSlug: string; country: WorldCountry }[] = [];
  for (const iso3 of CORRIDOR_PEER_ISO3) {
    const country = COUNTRY_BY_ISO3[iso3];
    if (country && country.tax) {
      out.push({ peerSlug: corridorPeerSlug(country, lang), country });
    }
  }
  return out;
}
