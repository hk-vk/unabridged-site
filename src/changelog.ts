import { readFile } from 'node:fs/promises';
import { marked } from 'marked';
import { repo } from './site';

// Changelogs and release metadata live in the app repo and GitHub Releases.
// Desktop (v* tags, CHANGELOG.md) and Android (android-v* tags, whats_new.md)
// stay completely independent so releasing one never affects the other.

export type Release = { version: string; date?: Date; html: string };

export type AndroidRelease = {
  version: string;
  tag: string;
  arm64Url: string;
  armv7Url?: string;
  releaseUrl: string;
};

type GhRelease = {
  tag_name: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at: string | null;
  html_url?: string;
  assets?: { name: string; browser_download_url: string }[];
};

const slug = repo.replace('https://github.com/', '');
let ghReleasesPromise: Promise<GhRelease[]> | null = null;

function fetchGithubReleases(): Promise<GhRelease[]> {
  if (ghReleasesPromise) return ghReleasesPromise;
  ghReleasesPromise = (async () => {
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
      if (!res.ok) return [];
      return (await res.json()) as GhRelease[];
    } catch {
      return [];
    }
  })();
  return ghReleasesPromise;
}

async function fetchMarkdown(remotePath: string, localFallback: string): Promise<string | null> {
  try {
    const res = await fetch(`https://raw.githubusercontent.com/${slug}/main/${remotePath}`);
    if (res.ok) return await res.text();
  } catch {}
  try {
    return await readFile(localFallback, 'utf8');
  } catch {
    return null;
  }
}

function parseChangelog(md: string, dates: Map<string, Date>): Release[] {
  return md
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const [heading, ...rest] = section.split('\n');
      const version = heading.trim();
      return {
        version,
        date: dates.get(version),
        html: marked.parse(rest.join('\n'), { async: false }),
      };
    })
    .filter((r) => /^\d+\.\d+/.test(r.version));
}

/** Desktop releases (CHANGELOG.md + GitHub v* tags). */
export async function desktopReleases(): Promise<Release[]> {
  const [md, list] = await Promise.all([
    fetchMarkdown('CHANGELOG.md', '../better-audible/CHANGELOG.md'),
    fetchGithubReleases(),
  ]);
  if (!md) return [];
  const dates = new Map(
    list
      .filter((r) => !r.draft && /^v\d/.test(r.tag_name) && r.published_at)
      .map((r) => [r.tag_name.replace(/^v/, ''), new Date(r.published_at!)]),
  );
  return parseChangelog(md, dates);
}

/** Android releases (android/app/src/main/assets/whats_new.md + GitHub android-v* tags). */
export async function androidReleases(): Promise<Release[]> {
  const [md, list] = await Promise.all([
    fetchMarkdown(
      'android/app/src/main/assets/whats_new.md',
      '../better-audible/android/app/src/main/assets/whats_new.md',
    ),
    fetchGithubReleases(),
  ]);
  if (!md) return [];
  const dates = new Map(
    list
      .filter((r) => !r.draft && /^android-v\d/.test(r.tag_name) && r.published_at)
      .map((r) => [r.tag_name.replace(/^android-v/, ''), new Date(r.published_at!)]),
  );
  return parseChangelog(md, dates);
}

/** Latest published Android release APK URLs (null until android-v0.1.0 is published). */
export async function latestAndroidRelease(): Promise<AndroidRelease | null> {
  const list = await fetchGithubReleases();
  for (const r of list) {
    if (r.draft || r.prerelease || !/^android-v\d/.test(r.tag_name)) continue;
    const assets = r.assets ?? [];
    const arm64 = assets.find((a) => /-android-arm64\.apk$/i.test(a.name));
    if (!arm64) continue;
    const armv7 = assets.find((a) => /-android-armv7\.apk$/i.test(a.name));
    return {
      version: r.tag_name.replace(/^android-v/, ''),
      tag: r.tag_name,
      arm64Url: arm64.browser_download_url,
      armv7Url: armv7?.browser_download_url,
      releaseUrl: r.html_url || `${repo}/releases/tag/${r.tag_name}`,
    };
  }
  return null;
}

export const releases = desktopReleases;
