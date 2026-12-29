// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// The deploy workflow passes in the site's URL and path; locally it serves from the root.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://unabridged.cc',
  base: process.env.SITE_BASE ?? '/',
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes('/og') && !page.includes('/listening') }),
  ],
  // Commands in the guides are plain text in the page's own black and white.
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
