import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

const coiHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  site: 'https://impots.dev',
  output: 'static',
  integrations: [svelte()],
  vite: {
    optimizeDeps: {
      exclude: ['unkernel'],
    },
    server: {
      headers: coiHeaders,
    },
    preview: {
      headers: coiHeaders,
    },
  },
  i18n: {
    defaultLocale: 'fr',
    locales: ['fr', 'en', 'de', 'es'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
