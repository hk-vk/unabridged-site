// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// The deploy workflow passes in the site's URL and path; locally it serves from the root.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://unabridged.hari.works',
  base: process.env.SITE_BASE ?? '/',
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes('/og') && !page.includes('/listening') }),
  ],
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
