import { readFile } from 'node:fs/promises';
import { marked } from 'marked';
import { repo } from './site';

// The changelog lives in the app repo. The site reads it when it builds, so
// /changelog is plain HTML that search engines can read, and a redeploy after
// each release brings it up to date. Release dates come from GitHub releases.

export type Release = { version: string; date?: Date; html: string };

const slug = repo.replace('https://github.com/', '');

async function source(): Promise<string> {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${slug}/main/CHANGELOG.md`);
    if (res.ok) return await res.text();
  } catch {}
  // Offline: the app checked out next to this site.
  return readFile(new URL('../../better-audible/CHANGELOG.md', import.meta.url), 'utf8');
}

async function dates(): Promise<Map<string, Date>> {
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/releases?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json' },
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
