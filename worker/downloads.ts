/// <reference path="./cloudflare.d.ts" />
// Public cached download count endpoint at GET /api/downloads.
//
// Two-tier global cache:
// 1. Cloudflare Edge Cache (`caches.default`) absorbs all traffic per PoP for 1 hour.
// 2. Durable Object SQLite storage (`FeedbackGate.getDownloads`) persists the last verified
//    count globally across all users and refreshes from GitHub at most once every 6 hours
//    (and during the daily rebuild cron), never dropping the count if GitHub rate-limits.

import type { FeedbackGate } from './gate';

const EDGE_TTL_SECONDS = 3600;
const CACHE_KEY = 'https://unabridged.hari.works/__cache/api/downloads/v1';

export interface DownloadsEnv {
  FEEDBACK_GATE?: { getByName(name: string): Pick<FeedbackGate, 'getDownloads'> };
}

export async function handleDownloads(
  request: Request,
  env: DownloadsEnv,
  ctx: ExecutionContext,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const cache = (caches as unknown as CacheStorage).default;
  const cacheRequest = new Request(CACHE_KEY);
  const hit = await cache.match(cacheRequest);
  if (hit) return hit;

  const stats = await env.FEEDBACK_GATE?.getByName('global').getDownloads(false);
  if (!stats) {
    return new Response(JSON.stringify({ error: 'unavailable' }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  const response = new Response(JSON.stringify(stats), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${EDGE_TTL_SECONDS}, s-maxage=${EDGE_TTL_SECONDS}`,
    },
  });
  ctx.waitUntil(cache.put(cacheRequest, response.clone()));
  return response;
}
