import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://impots.dev',
  output: 'static',
  integrations: [svelte()],
  i18n: {
    defaultLocale: 'fr',
    locales: ['fr', 'en', 'de', 'es'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
