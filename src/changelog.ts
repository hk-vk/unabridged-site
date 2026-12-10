import { readFile } from 'node:fs/promises';
import { marked } from 'marked';
import { repo } from './site';

// CHANGELOG.md at the root of this repo is a copy of the app's. The app's
// release workflow commits a fresh copy after each release, and that push
// makes Cloudflare (Workers Builds) rebuild and deploy the site. The page is
// plain HTML that search engines can read. Release dates come from GitHub
// releases.

export type Release = { version: string; date?: Date; html: string };

const slug = repo.replace('https://github.com/', '');

function source(): Promise<string> {
  // Relative to the repo root, where the build runs (import.meta.url points
  // into the bundled output).
  return readFile('CHANGELOG.md', 'utf8');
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
