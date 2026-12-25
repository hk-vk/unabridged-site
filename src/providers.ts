/**
 * Shared book provider constants & optional affiliate config for `/listening`.
 *
 * On Cloudflare Workers (`worker/listening.ts`), affiliate IDs are read from
 * Worker environment variables (`LIBROFM_AFFILIATE_ID`, `APPLE_PARTNER_TOKEN`,
 * `BOOKSHOP_AFFILIATE_ID` — set them in the Cloudflare dashboard; `keep_vars`
 * preserves them across deploys).
 */
export interface AffiliateConfig {
  /** Libro.fm affiliate ID (DRM-free audiobooks, global USD, 10–30% commission). */
  libroFmId: string;
  /** Apple Performance Partners (Partnerize) `at=` token for Apple Books audiobooks. */
  applePartnerToken: string;
  /** Bookshop.org affiliate shop ID (US/UK, 10% commission, links by ISBN-13). */
  bookshopId: string;
}

export const AUDIBLE_DOMAINS: Record<string, string> = {
  us: 'com',
  com: 'com',
  uk: 'co.uk',
  in: 'in',
  ca: 'ca',
  au: 'com.au',
  de: 'de',
  fr: 'fr',
  it: 'it',
  es: 'es',
  jp: 'co.jp',
  br: 'com.br',
};
