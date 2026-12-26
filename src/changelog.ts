import { readFile } from 'node:fs/promises';
import { marked } from 'marked';
import { repo } from './site';

// The changelog lives in the app repo. The site reads it from GitHub when it
// builds, so /changelog is plain HTML that search engines can read. After each
// release, the app's release workflow calls a Cloudflare Workers Builds deploy
// hook, which rebuilds the site. Release dates come from GitHub releases.

export type Release = { version: string; date?: Date; html: string };

const slug = repo.replace('https://github.com/', '');

async function source(): Promise<string> {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${slug}/main/CHANGELOG.md`);
    if (res.ok) return await res.text();
  } catch {}
  // Offline: the app checked out next to this site. Relative to the repo root,
  // where the build runs (import.meta.url points into the bundled output).
  return readFile('../better-audible/CHANGELOG.md', 'utf8');
}

async function dates(): Promise<Map<string, Date>> {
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
    if (!res.ok) return new Map();
    const list = (await res.json()) as { tag_name: string; published_at: string | null }[];
    return new Map(list.filter((r) => r.published_at).map((r) => [r.tag_name.replace(/^v/, ''), new Date(r.published_at!)]));
  } catch {
    return new Map();
  }
}

// Released versions only, newest first; "Unreleased" stays off the site.
export async function releases(): Promise<Release[]> {
  const [md, when] = await Promise.all([source(), dates()]);
  return md
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const [heading, ...rest] = section.split('\n');
      const version = heading.trim();
      return { version, date: when.get(version), html: marked.parse(rest.join('\n'), { async: false }) };
    })
    .filter((r) => /^\d+\.\d+/.test(r.version));
}
