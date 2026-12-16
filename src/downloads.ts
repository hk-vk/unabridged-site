import { repo } from './site';

// Downloads of the app itself, read from GitHub releases when the site builds.
// The site rebuilds after each release, so the page never asks GitHub itself.

const slug = repo.replace('https://github.com/', '');

// The update feed, signatures and install scripts are not the app.
const isApp = (name: string) => !/(\.sig|\.xml|\.sh|\.ps1)$/.test(name);

async function total(): Promise<number | undefined> {
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/releases?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return undefined;
    const list = (await res.json()) as { assets: { name: string; download_count: number }[] }[];
    return list.flatMap((r) => r.assets).filter((a) => isApp(a.name)).reduce((n, a) => n + a.download_count, 0);
  } catch {
    return undefined;
  }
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
