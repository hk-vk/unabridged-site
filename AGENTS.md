# Unabridged site

Landing page for Unabridged (the app lives in ../better-audible, repo hk-vk/unabridged). Astro 7 + Tailwind 4 + React islands,
modelled on BadgeBar's site (../Menubar-notifs/apps/web).

- Changelog: /changelog is built from CHANGELOG.md here, a copy of the app's. The app's release workflow (job `site` in ../better-audible/.github/workflows/release.yml) commits a fresh copy after each release, using the SITE_DEPLOY_KEY deploy key. Every push to main is built and deployed by Cloudflare Workers Builds (trigger "Deploy main"), so no one has to run `npm run deploy` for it.
- Dev: `npm run dev` · Build: `npm run build` (output in dist/) · Deploy: `npm run deploy` (Cloudflare Workers static assets, wrangler.jsonc, custom domain unabridged.hari.works). `cf deploy` tries to add the Astro Cloudflare adapter and `cf pages deploy` is unsupported, so this uses wrangler.
- The page is black and white. Only the code-drawn app (src/components/app/*) uses the app's colours, from the app's
  docs/design-spec.md: Ember accent, cover-derived player fields, Allo / Literata / Geist Pixel.
- No videos or screenshots: every visual is the app drawn in code from the current views in
  ../better-audible/crates/app/src/views (player.rs, mini_player.rs, browse.rs), sitting on the launch video's wallpapers.
- Keep the page short: hero, one row of three features, one line of facts. Copy is short and plain.
- Fonts, icons and covers in public/ are copied from ../better-audible/assets.
- `npx astro add` currently fails on a too-new @types/react peer; install packages with explicit versions instead.
- Link preview: src/pages/og.astro is a hidden 1200x630 page. With `npm run dev` running, `npm run og` captures it to public/og.png with headless Chrome.
