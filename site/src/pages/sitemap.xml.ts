import type { APIRoute } from 'astro';
import ov from '../data/overview.json';
import { LOCALES, localePath } from '../i18n/translations';
import { SIM_CATALOG } from '../i18n/simSlugs';
import { DETAILED_COUNTRIES } from '../lib/worldCompare';
import { countrySlug } from '../lib/countrySlugs';

const BASE_ROUTES = [
  '/',
  '/bugs',
  '/simulateurs',
  '/reperes',
  '/monde',
  '/expatriation',
  '/bofip',
  '/plf',
  '/cockpit',
  '/profile',
  '/sandbox',
  '/methodology',
  ...SIM_CATALOG.map((m) => `/simulateur/${m.slug}`),
];

export const GET: APIRoute = () => {
  const lastmod = ov.snapshot_date || '2026-12-09';
  const urls: string[] = [];

  for (const route of BASE_ROUTES) {
    const alternates = LOCALES.map(
      (loc) =>
        `    <xhtml:link rel="alternate" hreflang="${loc}" href="https://impots.dev${localePath(loc, route)}" />`,
    ).join('\n');
    const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="https://impots.dev${localePath('fr', route)}" />`;

    for (const loc of LOCALES) {
      const href = `https://impots.dev${localePath(loc, route)}`;
      urls.push(
        `  <url>\n    <loc>${href}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates}\n${xDefault}\n  </url>`,
      );
    }
  }

  // Dedicated SEO pages for all 80 Lean-4-verified countries across all 4 locales (320 URLs)
  for (const c of DETAILED_COUNTRIES) {
    const alternates = LOCALES.map(
      (loc) =>
        `    <xhtml:link rel="alternate" hreflang="${loc}" href="https://impots.dev${localePath(loc, `/monde/${countrySlug(c, loc)}`)}" />`,
    ).join('\n');
    const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="https://impots.dev${localePath('fr', `/monde/${countrySlug(c, 'fr')}`)}" />`;

    for (const loc of LOCALES) {
      const href = `https://impots.dev${localePath(loc, `/monde/${countrySlug(c, loc)}`)}`;
      urls.push(
        `  <url>\n    <loc>${href}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates}\n${xDefault}\n  </url>`,
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
