/**
 * Dynamic outbound book provider links for `/listening`.
 *
 * Out of the box, links are completely clean (no tracking or affiliate tags):
 * - Audible direct product page when the shared book includes an ASIN
 * - Open Library when matched by ISBN / title
 *
 * When you join an audiobook/book partner program, set the matching env var
 * (or fill in the constant below) and redeploy. Affiliate links and disclosure
 * only appear for providers with an active partner ID.
 */
export interface AffiliateConfig {
  /** Libro.fm affiliate ID (DRM-free audiobooks, global USD, 10–30% commission). */
  libroFmId: string;
  /** Apple Performance Partners (Partnerize) `at=` token for Apple Books audiobooks. */
  applePartnerToken: string;
  /** Bookshop.org affiliate shop ID (US/UK, 10% commission, links by ISBN-13). */
  bookshopId: string;
}

export const affiliates: AffiliateConfig = {
  libroFmId: import.meta.env.PUBLIC_LIBROFM_AFFILIATE_ID || '',
  applePartnerToken: import.meta.env.PUBLIC_APPLE_PARTNER_TOKEN || '',
  bookshopId: import.meta.env.PUBLIC_BOOKSHOP_AFFILIATE_ID || '',
};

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
