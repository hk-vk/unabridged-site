# Unabridged site

Landing page for Unabridged (the app lives in ../better-audible, repo hk-vk/unabridged). Astro 7 + Tailwind 4 + React islands,
modelled on BadgeBar's site (../Menubar-notifs/apps/web).

- Changelog: /changelog is built from the app's CHANGELOG.md on GitHub (main), falling back to ../better-audible/CHANGELOG.md offline. Every push to main here is built and deployed by Cloudflare Workers Builds (trigger "Deploy main"). After each release, the app's release workflow (job `site`) calls the Workers Builds deploy hook "Unabridged release" (secret SITE_DEPLOY_HOOK in hk-vk/unabridged), which rebuilds the site.
- Dev: `npm run dev` · Build: `npm run build` (output in dist/) · Deploy: `npm run deploy` (Cloudflare Workers static assets, wrangler.jsonc, custom domain unabridged.hari.works). `cf deploy` tries to add the Astro Cloudflare adapter and `cf pages deploy` is unsupported, so this uses wrangler.
- The page is black and white. Only the code-drawn app (src/components/app/*) uses the app's colours, from the app's
  docs/design-spec.md: Ember accent, cover-derived player fields, Allo / Literata / Geist Pixel.
- No videos or screenshots: every visual is the app drawn in code from the current views in
  ../better-audible/crates/app/src/views (player.rs, mini_player.rs, browse.rs), sitting on the launch video's wallpapers.
- Keep the page short: hero, one row of three features, one line of facts. Copy is short and plain.
- Fonts, icons and covers in public/ are copied from ../better-audible/assets.
- `npx astro add` currently fails on a too-new @types/react peer; install packages with explicit versions instead.
- Feedback: the app posts to `/api/feedback` (worker/feedback.ts). The FeedbackGate Durable Object (worker/gate.ts) files it as an issue in the private repo hk-vk/unabridged-feedback as the "Unabridged Feedback" GitHub App (Issues: write, installed on that repo only; secrets GITHUB_APP_ID, GITHUB_APP_INSTALLATION_ID, GITHUB_APP_KEY), never with a personal token. The app is open source and holds no secret, so the route treats every caller as untrusted and fails closed: app header, JSON only, a 32 KB body cap, per-minute rate limits (wrangler.jsonc `ratelimits`), exact daily caps and a GitHub back-off in the gate, the message filed inside a code fence. Senders are limit keys only (IPv6 by /64, a day-salted hash in the gate) and per-request logs are off. Off switch: set FEEDBACK_ENABLED to `off` in the dashboard (`keep_vars` keeps it across deploys) or delete GITHUB_APP_KEY. Test locally with `npx wrangler dev --port 8799` and the app's ignored test `sends_to_the_site`; keep test secrets in `.dev.vars` (gitignored), never on the command line, where other processes can read them.
- Link preview: src/pages/og.astro is a hidden 1200x630 page. With `npm run dev -- --port 4391` running, `npm run og` captures it to public/link-preview.jpg with headless Chrome. Apps cache previews by address, so give the file a new name when the design changes. public/og.png is the first design, kept for links already shared.
