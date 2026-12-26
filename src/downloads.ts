import { repo } from './site';

// Downloads of the app itself, read when the site builds.
// Prefers our globally persisted Worker endpoint (/api/downloads, backed by Durable Object
// storage + 1h Cloudflare Edge Cache, refreshed from GitHub at most once every 6 hours) so
// Cloudflare's shared build IPs never drop the count due to GitHub's 60 req/hr unauth limit.

const slug = repo.replace('https://github.com/', '');
const CACHED_STATS_URL = 'https://unabridged.hari.works/api/downloads';

// The update feed, signatures and install scripts are not the app.
const isApp = (name: string) => !/(\.sig|\.xml|\.sh|\.ps1)$/.test(name);

async function fromCachedEndpoint(): Promise<number | undefined> {
  try {
    const res = await fetch(CACHED_STATS_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'unabridged-site-build' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as { total?: number };
    return typeof data.total === 'number' && data.total > 0 ? data.total : undefined;
  } catch {
    return undefined;
  }
}

async function fromGitHub(): Promise<number | undefined> {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'unabridged-site',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`https://api.github.com/repos/${slug}/releases?per_page=100`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return undefined;
    const list = (await res.json()) as { assets: { name: string; download_count: number }[] }[];
    return list
      .flatMap((r) => r.assets)
      .filter((a) => isApp(a.name))
      .reduce((n, a) => n + a.download_count, 0);
  } catch {
    return undefined;
  }
}

async function total(): Promise<number | undefined> {
  return (await fromCachedEndpoint()) ?? (await fromGitHub());
}

// Rounded down to a milestone: 213 is "200+", 1,740 is "1,500+", 12,400 is "12k+".
export function milestone(n: number): string | undefined {
  if (n < 100) return undefined;
  if (n < 1000) return `${Math.floor(n / 100) * 100}+`;
  if (n < 10000) return `${(Math.floor(n / 500) * 500).toLocaleString('en-US')}+`;
  return `${Math.floor(n / 1000)}k+`;
}

export async function downloads(): Promise<string | undefined> {
  const n = await total();
  return n === undefined ? undefined : milestone(n);
}
