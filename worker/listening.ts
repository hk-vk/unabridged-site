// Edge SSR + 24h Cloudflare Cache for `/listening`:
// Resolves Open Library ISBN, Apple Books audiobook catalog, and (for Audible ASINs)
// Audible's public catalog once on the edge, injecting the rendered book section and
// Open Graph tags directly into the Astro-built `/listening/` HTML shell.

import { AUDIBLE_DOMAINS } from '../src/providers';

export interface ListeningEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  LIBROFM_AFFILIATE_ID?: string;
  APPLE_PARTNER_TOKEN?: string;
  BOOKSHOP_AFFILIATE_ID?: string;
}

interface OpenLibDoc {
  first_publish_year?: number;
  isbn?: string[];
  cover_i?: number;
  key?: string;
  number_of_pages_median?: number;
}

interface ItunesResult {
  cover: string | null;
  url: string | null;
  genre: string | null;
  year: string | null;
  description: string | null;
}

interface AudibleCatalogResult {
  cover: string | null;
  year: string | null;
  runtimeMin: number | null;
  narrator: string | null;
  description: string | null;
}

interface ResolvedBook {
  title: string;
  author: string;
  asin: string | null;
  market: string;
  coverUrl: string | null;
  isSquareCover: boolean;
  metaItems: string[];
  summary: string;
  primaryCta: { href: string; label: string } | null;
  secondaryLinks: Array<{ href: string; label: string }>;
  hasAffiliateLink: boolean;
}

const CACHE_VERSION = 'v3';

const DEFAULT_SUMMARY =
  'Shared from a listening session in Unabridged. Listen to your Audible library or DRM-free audiobooks offline on Mac, Windows and Linux.';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

function trimSummary(text: string): string {
  const cleaned = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= 260) return cleaned;
  const cut = cleaned.slice(0, 255);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 180 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\s]+$/, '')}…`;
}

function formatRuntime(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
  if (hrs > 0) return `${hrs} hr`;
  return `${mins} min`;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 3500,
  headers?: Record<string, string>,
): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchOpenLibrary(title: string, author: string): Promise<{
  doc: OpenLibDoc | null;
  description: string | null;
}> {
  const qs = new URLSearchParams({
    title,
    limit: '3',
    fields: 'title,author_name,first_publish_year,isbn,cover_i,key,number_of_pages_median',
  });
  if (author) qs.set('author', author);
  const data = await fetchJsonWithTimeout<{ docs?: OpenLibDoc[] }>(
    `https://openlibrary.org/search.json?${qs.toString()}`,
    3500,
    { 'User-Agent': 'UnabridgedSite/1.0 (+https://unabridged.hari.works)' },
  );
  const doc = data?.docs?.[0] ?? null;
  if (!doc?.key) return { doc, description: null };

  const work = await fetchJsonWithTimeout<{ description?: string | { value?: string } }>(
    `https://openlibrary.org${doc.key}.json`,
    2500,
    { 'User-Agent': 'UnabridgedSite/1.0 (+https://unabridged.hari.works)' },
  );
  const raw = typeof work?.description === 'string' ? work.description : work?.description?.value;
  return { doc, description: raw && raw.trim().length > 40 ? trimSummary(raw) : null };
}

async function fetchItunesAudiobook(title: string, author: string): Promise<ItunesResult | null> {
  const query = async (term: string) => {
    const url = `https://itunes.apple.com/search?media=audiobook&limit=3&term=${encodeURIComponent(term)}`;
    const data = await fetchJsonWithTimeout<{
      results?: Array<{
        collectionName?: string;
        artworkUrl100?: string;
        artworkUrl60?: string;
        collectionViewUrl?: string;
        primaryGenreName?: string;
        releaseDate?: string;
        description?: string;
      }>;
    }>(url, 4000);
    return data?.results ?? [];
  };

  let results = await query(`${title} ${author}`.trim());
  if (!results.length && author) {
    results = await query(title);
  }
  if (!results.length) return null;

  const words = title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  const match =
    results.find((r) => {
      const name = (r.collectionName || '').toLowerCase();
      return !words.length || words.some((w) => name.includes(w));
    }) || results[0];

  const rawArt = match.artworkUrl100 || match.artworkUrl60 || '';
  const cover = rawArt
    ? safeHttpsUrl(rawArt.replace('100x100bb', '600x600bb').replace('60x60bb', '600x600bb'))
    : null;

  return {
    cover,
    url: safeHttpsUrl(match.collectionViewUrl),
    genre: match.primaryGenreName || null,
    year: match.releaseDate ? match.releaseDate.slice(0, 4) : null,
    description:
      match.description && match.description.trim().length > 40
        ? trimSummary(match.description)
        : null,
  };
}

async function fetchAudibleCatalog(
  asin: string | null,
  domain: string,
): Promise<AudibleCatalogResult | null> {
  if (!asin) return null;
  const url = `https://api.audible.${domain}/1.0/catalog/products/${encodeURIComponent(asin)}?response_groups=media,product_desc,contributors,product_attrs&image_sizes=500`;
  const data = await fetchJsonWithTimeout<{
    product?: {
      product_images?: Record<string, string>;
      release_date?: string;
      runtime_length_min?: number;
      narrators?: Array<{ name?: string }>;
      merchandising_summary?: string;
      publisher_summary?: string;
    };
  }>(url, 3500);

  const p = data?.product;
  if (!p) return null;
  const imgs = p.product_images || {};
  const cover = safeHttpsUrl(imgs['500'] || Object.values(imgs)[0]);
  const narrator = p.narrators?.map((n) => n.name).filter(Boolean).join(', ') || null;
  const rawSummary = p.merchandising_summary || p.publisher_summary || '';
  return {
    cover,
    year: p.release_date ? p.release_date.slice(0, 4) : null,
    runtimeMin: typeof p.runtime_length_min === 'number' && p.runtime_length_min > 0 ? p.runtime_length_min : null,
    narrator,
    description: rawSummary.trim().length > 40 ? trimSummary(rawSummary) : null,
  };
}

async function resolveBook(
  title: string,
  author: string,
  asin: string | null,
  market: string,
  env: ListeningEnv,
): Promise<ResolvedBook> {
  const domain = AUDIBLE_DOMAINS[market] || 'com';

  const [ol, itunes, audible] = await Promise.all([
    fetchOpenLibrary(title, author),
    fetchItunesAudiobook(title, author),
    fetchAudibleCatalog(asin, domain),
  ]);

  const doc = ol.doc;
  const isbn = doc?.isbn?.find((x) => x.length === 13) || doc?.isbn?.[0] || null;

  // Priority:
  // 1. Open Library `cover_i` (guaranteed to exist when present, zero slow HEAD check)
  // 2. Apple Books audiobook art (square 600x600)
  // 3. Audible public catalog art (square 500x500 — covers Audible Originals & regional titles)
  let coverUrl: string | null = null;
  let isSquareCover = false;

  if (doc?.cover_i) {
    coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`;
  } else if (itunes?.cover) {
    coverUrl = itunes.cover;
    isSquareCover = true;
  } else if (audible?.cover) {
    coverUrl = audible.cover;
    isSquareCover = true;
  }

  const metaItems: string[] = [];
  if (audible?.narrator) metaItems.push(`Narrated by ${audible.narrator}`);
  if (audible?.runtimeMin) metaItems.push(formatRuntime(audible.runtimeMin));
  if (doc?.first_publish_year) metaItems.push(`First published ${doc.first_publish_year}`);
  else if (itunes?.year) metaItems.push(`Released ${itunes.year}`);
  else if (audible?.year) metaItems.push(`Released ${audible.year}`);
  if (isbn) metaItems.push(`ISBN ${isbn}`);
  else if (asin) metaItems.push(`ASIN ${asin}`);
  if (!audible?.runtimeMin && doc?.number_of_pages_median) {
    metaItems.push(`${doc.number_of_pages_median} pages`);
  } else if (!audible?.narrator && itunes?.genre) {
    metaItems.push(itunes.genre);
  }
  if (!metaItems.length) metaItems.push('Shared from Unabridged');

  const directAudible = asin
    ? {
        href: `https://www.audible.${domain}/pd/${encodeURIComponent(asin)}`,
        label: domain === 'com' ? 'View on Audible' : `View on Audible (${domain})`,
      }
    : null;
  const olHref = doc?.key ? safeHttpsUrl(`https://openlibrary.org${doc.key}`) : null;

  let primaryCta: { href: string; label: string } | null = directAudible;
  const secondaryLinks: Array<{ href: string; label: string }> = [];
  let hasAffiliateLink = false;

  if (!primaryCta && olHref) {
    primaryCta = { href: olHref, label: 'View on Open Library' };
  } else if (primaryCta && olHref) {
    secondaryLinks.push({ href: olHref, label: 'View on Open Library' });
  }

  const libroId = (env.LIBROFM_AFFILIATE_ID || '').trim();
  if (libroId) {
    const q = encodeURIComponent(isbn || `${title} ${author}`.trim());
    const dest = `https://libro.fm/search?utf8=%E2%9C%93&q=${q}`;
    // Numeric IDs are Awin Publisher IDs (Libro.fm US merchant 25361); otherwise direct Libro.fm `a_aid`.
    const libroUrl = /^\d+$/.test(libroId)
      ? `https://www.awin1.com/cread.php?awinmid=25361&awinaffid=${encodeURIComponent(libroId)}&ued=${encodeURIComponent(dest)}`
      : `${dest}&a_aid=${encodeURIComponent(libroId)}`;
    secondaryLinks.push({
      href: libroUrl,
      label: 'DRM-free on Libro.fm',
    });
    hasAffiliateLink = true;
  }

  const appleToken = (env.APPLE_PARTNER_TOKEN || '').trim();
  if (appleToken && itunes?.url) {
    const sep = itunes.url.includes('?') ? '&' : '?';
    secondaryLinks.push({
      href: `${itunes.url}${sep}at=${encodeURIComponent(appleToken)}`,
      label: 'Apple Books',
    });
    hasAffiliateLink = true;
  }

  const bookshopId = (env.BOOKSHOP_AFFILIATE_ID || '').trim();
  if (bookshopId && isbn) {
    secondaryLinks.push({
      href: `https://bookshop.org/a/${encodeURIComponent(bookshopId)}/${encodeURIComponent(isbn)}`,
      label: 'Bookshop.org',
    });
    hasAffiliateLink = true;
  }

  return {
    title,
    author: author || 'Audiobook',
    asin,
    market,
    coverUrl,
    isSquareCover,
    metaItems,
    summary: ol.description || audible?.description || itunes?.description || DEFAULT_SUMMARY,
    primaryCta,
    secondaryLinks,
    hasAffiliateLink,
  };
}

function renderBookStageHtml(book: ResolvedBook): string {
  const titleEsc = escapeHtml(book.title);
  const authorEsc = escapeHtml(book.author);
  const coverClasses = [
    'book-cover',
    book.coverUrl ? 'has-cover' : '',
    book.isSquareCover ? 'is-square' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const coverContent = book.coverUrl
    ? `<img id="cover-img" class="loaded" src="${escapeHtml(book.coverUrl)}" alt="${titleEsc} cover" referrerpolicy="no-referrer" />`
    : `<div class="cover-fallback">
        <div>
          <div class="cover-fallback-title">${titleEsc}</div>
          <div class="cover-fallback-rule"></div>
          <div class="cover-fallback-author">${authorEsc}</div>
        </div>
        <img src="/icon-dark.png" alt="" width="20" height="20" class="size-5 opacity-45 dark:hidden" />
        <img src="/icon-light.png" alt="" width="20" height="20" class="hidden size-5 opacity-45 dark:block" />
      </div>`;

  const metaHtml = book.metaItems.map((item) => `<span>${escapeHtml(item)}</span>`).join('');

  const primaryHtml = book.primaryCta
    ? `<a class="btn btn-primary" href="${escapeHtml(book.primaryCta.href)}" target="_blank" rel="noopener noreferrer">
        <span>${escapeHtml(book.primaryCta.label)}</span>
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" />
        </svg>
      </a>`
    : '';

  const secondaryHtml = book.secondaryLinks.length
    ? `<div class="secondary-links">${book.secondaryLinks
        .map(
          (l) =>
            `<a class="link text-[14px] text-muted transition-colors hover:text-ink" href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}</a>`,
        )
        .join('')}</div>`
    : '';

  const actionsHtml =
    primaryHtml || secondaryHtml
      ? `<div class="book-actions">${primaryHtml}${secondaryHtml}</div>`
      : '';

  const sourceNote = book.hasAffiliateLink
    ? 'Book details resolved from public catalogs. Partner links help fund Unabridged at no extra cost to you.'
    : 'Book details resolved from public catalogs. Unabridged does not sell or host audiobooks.';

  return `<section class="book-stage" id="book-stage">
        <div class="cover-col">
          <div class="${coverClasses}">
            ${coverContent}
          </div>
        </div>

        <div class="book-info">
          <h1 class="book-title">${titleEsc}</h1>
          <p class="book-byline">${authorEsc}</p>
          <div class="book-meta">${metaHtml}</div>
          <p class="book-summary">${escapeHtml(book.summary)}</p>
          ${actionsHtml}
          <p class="source-note">${sourceNote}</p>
        </div>
      </section>`;
}

function replaceMetaContent(html: string, attr: string, name: string, value: string): string {
  const escaped = escapeHtml(value);
  const re = new RegExp(`(<meta\\s+${attr}="${name}"\\s+content=")[^"]*("\\s*/?>)`, 'i');
  return html.replace(re, `$1${escaped}$2`);
}

export async function handleListening(
  request: Request,
  env: ListeningEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405 });
  }

  const url = new URL(request.url);
  const title = (url.searchParams.get('t') || '').trim().slice(0, 180);
  const author = (url.searchParams.get('a') || '').trim().slice(0, 120);
  const rawAsin = (url.searchParams.get('asin') || '').trim();
  const asin = /^[A-Z0-9]{10}$/i.test(rawAsin) ? rawAsin.toUpperCase() : null;
  const market = (url.searchParams.get('m') || 'com').trim().toLowerCase().slice(0, 8);

  if (!title) {
    return env.ASSETS.fetch(new Request(new URL('/listening/', url.origin), request));
  }

  const cacheParams = new URLSearchParams();
  cacheParams.set('v', CACHE_VERSION);
  cacheParams.set('t', title.toLowerCase());
  if (author) cacheParams.set('a', author.toLowerCase());
  if (asin) cacheParams.set('asin', asin);
  if (market !== 'com') cacheParams.set('m', market);
  const cacheKey = new Request(`${url.origin}/listening/?${cacheParams.toString()}`, {
    method: 'GET',
  });

  const edgeCache = caches.default;
  const cached = await edgeCache.match(cacheKey);
  if (cached) {
    const hit = new Response(request.method === 'HEAD' ? null : cached.body, cached);
    hit.headers.set('X-Unabridged-Cache', 'HIT');
    return hit;
  }

  const [shellRes, book] = await Promise.all([
    env.ASSETS.fetch(new Request(new URL('/listening/', url.origin), { method: 'GET' })),
    resolveBook(title, author, asin, market, env),
  ]);

  if (!shellRes.ok) {
    return shellRes;
  }

  let html = await shellRes.text();
  const startMarker = '<!--BOOK_STAGE_START-->';
  const endMarker = '<!--BOOK_STAGE_END-->';
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    html =
      html.slice(0, startIdx) +
      renderBookStageHtml(book) +
      html.slice(endIdx + endMarker.length);
  }

  const pageTitle = `${book.title} · Unabridged`;
  const ogDesc = `${book.author} — ${book.summary}`;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
  html = replaceMetaContent(html, 'name', 'description', ogDesc);
  html = replaceMetaContent(html, 'property', 'og:title', pageTitle);
  html = replaceMetaContent(html, 'property', 'og:description', ogDesc);
  html = replaceMetaContent(html, 'name', 'twitter:title', pageTitle);
  html = replaceMetaContent(html, 'name', 'twitter:description', ogDesc);
  if (book.coverUrl) {
    html = replaceMetaContent(html, 'property', 'og:image', book.coverUrl);
    html = replaceMetaContent(html, 'name', 'twitter:image', book.coverUrl);
  }

  // Cache full hits for 24h; cache coverless misses for only 5 min so transient API hiccups self-heal.
  const ttl = book.coverUrl ? 86400 : 300;
  const headers = new Headers(shellRes.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', `public, max-age=${Math.min(3600, ttl)}, s-maxage=${ttl}`);
  headers.set('X-Unabridged-Cache', 'MISS');
  headers.delete('Content-Length');

  const response = new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers,
  });

  if (request.method === 'GET') {
    ctx.waitUntil(edgeCache.put(cacheKey, response.clone()));
  }

  return response;
}
