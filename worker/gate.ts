/// <reference path="./cloudflare.d.ts" />
// The feedback gate: one Durable Object that every message passes through, so the limits
// are exact and shared by every Cloudflare location (the per-minute rate limits in
// wrangler.jsonc are only approximate, and counted per location).
//
// - Daily caps: DAILY_ALL messages in total and DAILY_PER_SENDER from one sender. A sender
//   is kept only as a hash salted with that day's random salt; the next day the salt and
//   every count are deleted, so a hash can't be traced back to an address afterwards.
// - Back-off: when GitHub answers 403 or 429, nothing more goes to GitHub until it says so,
//   since GitHub may ban an integration that keeps going while limited.
// - Filing: as the "Unabridged Feedback" GitHub App, never a personal account. Its
//   installation token is asked for with only Issues: write on FEEDBACK_REPO, kept in memory
//   only, and dropped when GitHub rejects it.
// - Conversations: each filed message gets a random code, sent back to the app that sent it.
//   Only the code's hash is kept, beside its issue number, for as long as the issue may be
//   answered. Whoever holds the code can read the issue's status and answers and write back.
// - Download count: reads the app's public releases with the same token.
//
// Secrets: GITHUB_APP_ID, GITHUB_APP_INSTALLATION_ID and GITHUB_APP_KEY (the App's private
// key, PEM: PKCS#8, or the PKCS#1 file GitHub downloads).

import { DurableObject } from 'cloudflare:workers';
import { conversation, wroteBack, type Comment, type Conversation } from './conversation';
import { issue, type Feedback, type Refusal } from './feedback';

// Far above what a small app's listeners send (a few a week), low enough that a flood is
// at most this many issues a day.
const DAILY_ALL = 200;
const DAILY_PER_SENDER = 20;
const GITHUB_TIMEOUT_MS = 10_000;
/**
 * How long a conversation is remembered before GitHub is asked again. Even a full day's flood
 * of conversations, all checked nonstop, then stays within GitHub's 5,000 requests an hour.
 */
const CONVERSATION_TTL_MS = 5 * 60_000;
/** The shortest and longest GitHub back-off, in milliseconds. */
const BACK_OFF = { min: 60_000, max: 24 * 60 * 60_000 };

const APP_REPO = 'hk-vk/unabridged';
const DOWNLOADS_TTL_MS = 6 * 60 * 60 * 1000;
const DOWNLOADS_RETRY_BACKOFF_MS = 30 * 60 * 1000;
const isAppAsset = (name: string) => !/(\.sig|\.xml|\.sh|\.ps1)$/.test(name);

export interface DownloadStats {
  total: number;
  milestone?: string;
  updatedAt: string;
}

interface StoredDownloads {
  total: number;
  milestone?: string;
  fetchedAt: number;
}

function formatMilestone(n: number): string | undefined {
  if (n < 100) return undefined;
  if (n < 1000) return `${Math.floor(n / 100) * 100}+`;
  if (n < 10000) return `${(Math.floor(n / 500) * 500).toLocaleString('en-US')}+`;
  return `${Math.floor(n / 1000)}k+`;
}

/** A conversation as a check reports it. */
export type Thread = { code: string } & (
  | Conversation
  | { status: 'unknown' | 'unavailable'; answers: [] }
);

export interface GateEnv {
  FEEDBACK_REPO?: string;
  GITHUB_APP_ID?: string;
  GITHUB_APP_INSTALLATION_ID?: string;
  GITHUB_APP_KEY?: string;
}

export class FeedbackGate extends DurableObject<GateEnv> {
  /** The installation token, in memory only. */
  private token: { value: string; expires: number } | null = null;
  /** Conversations read lately, by issue number, in memory only. */
  private recent = new Map<number, { conversation: Conversation; at: number }>();

  /** Files `feedback` as a new issue. The code is the sender's way back to it. */
  async file(feedback: Feedback, sender: string): Promise<{ code: string } | Refusal> {
    const refused = await this.takePlace(sender);
    if (refused) return refused;
    const response = await this.ask('POST', '/issues', issue(feedback));
    // Not found here means the repo, not a conversation.
    if (typeof response === 'string') return response === 'unknown' ? 'failed' : response;
    const { number } = (await response.json()) as { number: number };
    const code = hex(crypto.getRandomValues(new Uint8Array(32)));
    await this.ctx.storage.put(await threadKey(code), number);
    return { code };
  }

  /** Adds `message` to the conversation `code` opens, and reopens its issue. */
  async writeBack(
    code: string,
    message: string,
    sender: string,
  ): Promise<{ at: string } | Refusal> {
    const number = await this.ctx.storage.get<number>(await threadKey(code));
    if (!number) return 'unknown';
    const refused = await this.takePlace(sender);
    if (refused) return refused;
    // Reopened first: if the comment then fails, trying again doesn't file it twice.
    const reopened = await this.ask('PATCH', `/issues/${number}`, { state: 'open' });
    if (typeof reopened === 'string') return reopened;
    const response = await this.ask('POST', `/issues/${number}/comments`, {
      body: wroteBack(message),
    });
    this.recent.delete(number);
    if (typeof response === 'string') return response;
    const { created_at } = (await response.json()) as { created_at: string };
    return { at: created_at };
  }

  /** Where each conversation stands. One that can't be read doesn't hold up the others. */
  async check(codes: string[]): Promise<Thread[]> {
    // Asked for once up front, so the reads below share it.
    if (codes.length > 0) await this.installationToken();
    return Promise.all(
      codes.map(async (code): Promise<Thread> => {
        const number = await this.ctx.storage.get<number>(await threadKey(code));
        const found = number ? await this.read(number) : 'unknown';
        return typeof found === 'string' ? { code, status: found, answers: [] } : { code, ...found };
      }),
    );
  }

  private async read(number: number): Promise<Conversation | 'unknown' | 'unavailable'> {
    const known = this.recent.get(number);
    if (known && Date.now() - known.at < CONVERSATION_TTL_MS) return known.conversation;
    // While GitHub can't be asked, what was read last still stands.
    const fallback = known?.conversation ?? 'unavailable';

    const found = await this.ask('GET', `/issues/${number}`);
    if (found === 'unknown') return 'unknown';
    if (typeof found === 'string') return fallback;
    const { state, comments: count } = (await found.json()) as { state: string; comments: number };
    const comments: Comment[] = [];
    for (let page = 1; page <= Math.ceil(count / 100); page++) {
      const response = await this.ask(
        'GET',
        `/issues/${number}/comments?per_page=100&page=${page}`,
      );
      if (typeof response === 'string') return fallback;
      comments.push(...((await response.json()) as Comment[]));
    }
    const read = conversation(state === 'closed', comments);
    this.recent.set(number, { conversation: read, at: Date.now() });
    return read;
  }

  /** Counts a message against today's caps, or says why it can't be sent. */
  private async takePlace(sender: string): Promise<Refusal | null> {
    const now = Date.now();
    if (await this.blocked()) return 'busy';

    const day = new Date(now).toISOString().slice(0, 10);
    const allKey = `day:${day}:all`;
    const senderKey = `day:${day}:sender:${await this.senderId(day, sender)}`;
    // Storage calls hold other messages back until they finish, so counting and taking a
    // place are one step. A place is taken before filing, and kept even if filing fails.
    const all = (await this.ctx.storage.get<number>(allKey)) ?? 0;
    const mine = (await this.ctx.storage.get<number>(senderKey)) ?? 0;
    if (all >= DAILY_ALL || mine >= DAILY_PER_SENDER) return 'full';
    await this.ctx.storage.put({ [allKey]: all + 1, [senderKey]: mine + 1 });
    return null;
  }

  private async blocked(): Promise<boolean> {
    return Date.now() < ((await this.ctx.storage.get<number>('blocked-until')) ?? 0);
  }

  /** Asks GitHub about FEEDBACK_REPO as the App: its answer when it's a success, or why not. */
  private async ask(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    body?: object,
  ): Promise<Response | Refusal> {
    if (await this.blocked()) return 'busy';
    const token = await this.installationToken();
    if (token === 'unconfigured' || token === 'failed') return token;
    const repo = this.env.FEEDBACK_REPO;
    let response: Response;
    try {
      response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
        method,
        // Never follow a redirect: it would carry the token somewhere else.
        redirect: 'manual',
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
        headers: github(token),
        body: body && JSON.stringify(body),
      });
    } catch {
      console.error('Could not reach GitHub about feedback');
      return 'failed';
    }
    if (response.ok) return response;
    // The status only: the answer could quote the feedback back.
    console.error(`GitHub answered ${response.status} to a feedback ${method}`);
    if (response.status === 404 || response.status === 410) return 'unknown';
    if (response.status === 401) this.token = null;
    if (response.status === 403 || response.status === 429) {
      await this.backOff(response);
      return 'busy';
    }
    return 'failed';
  }

  /**
   * Returns total app release downloads, persisted globally in Durable Object storage and
   * refreshed from GitHub at most once every 6 hours (or when `forceRefresh` is set by cron).
   * If GitHub rate-limits or fails, keeps returning the last persisted value instead of dropping it.
   */
  async getDownloads(forceRefresh = false): Promise<DownloadStats | null> {
    const now = Date.now();
    const cached = await this.ctx.storage.get<StoredDownloads>('downloads:stats');
    const retryAfter = (await this.ctx.storage.get<number>('downloads:retry-after')) ?? 0;

    const fresh = cached && now - cached.fetchedAt < DOWNLOADS_TTL_MS;
    if (!forceRefresh && (fresh || (cached && now < retryAfter))) {
      return {
        total: cached.total,
        milestone: cached.milestone,
        updatedAt: new Date(cached.fetchedAt).toISOString(),
      };
    }

    try {
      const res = await this.releases();
      if (res.ok) {
        const list = (await res.json()) as {
          assets?: { name: string; download_count: number }[];
        }[];
        const total = list
          .flatMap((r) => r.assets ?? [])
          .filter((a) => isAppAsset(a.name))
          .reduce((sum, a) => sum + (a.download_count || 0), 0);
        // Never overwrite a valid saved count with 0 due to an unexpected empty payload.
        if (total > 0 || !cached) {
          const next: StoredDownloads = {
            total,
            milestone: formatMilestone(total),
            fetchedAt: now,
          };
          await this.ctx.storage.put('downloads:stats', next);
          await this.ctx.storage.delete(['downloads:retry-after']);
          return {
            total: next.total,
            milestone: next.milestone,
            updatedAt: new Date(next.fetchedAt).toISOString(),
          };
        }
      } else {
        const left = res.headers.get('x-ratelimit-remaining') ?? 'unknown';
        console.error(
          `GitHub answered ${res.status} when refreshing download count (requests left: ${left})`,
        );
        await this.ctx.storage.put('downloads:retry-after', now + DOWNLOADS_RETRY_BACKOFF_MS);
      }
    } catch {
      console.error('Could not reach GitHub when refreshing download count');
      await this.ctx.storage.put('downloads:retry-after', now + DOWNLOADS_RETRY_BACKOFF_MS);
    }

    if (cached) {
      return {
        total: cached.total,
        milestone: cached.milestone,
        updatedAt: new Date(cached.fetchedAt).toISOString(),
      };
    }
    return null;
  }

  /**
   * The app's releases, asked for as the GitHub App. Without a token GitHub counts requests by
   * address, and Cloudflare's shared ones are nearly always over the limit. The releases are
   * public, so when the token can't be had or is refused, this asks without one.
   */
  private async releases(): Promise<Response> {
    const ask = (headers: Record<string, string>) =>
      fetch(`https://api.github.com/repos/${APP_REPO}/releases?per_page=100`, {
        // Never follow a redirect: it would carry the token somewhere else.
        redirect: 'manual',
        signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
        headers,
      });
    const token = (await this.blocked()) ? 'failed' : await this.installationToken();
    if (token !== 'unconfigured' && token !== 'failed') {
      const res = await ask(github(token));
      if (res.ok) return res;
      console.error(`GitHub answered ${res.status} when asked for releases with a token`);
      if (res.status === 401) this.token = null;
    }
    return ask({
      Accept: 'application/vnd.github+json',
      'User-Agent': 'unabridged-site',
      'X-GitHub-Api-Version': '2022-11-28',
    });
  }

  /**
   * The sender as a hash salted with `day`'s salt. The first message of a day makes the
   * salt and deletes every earlier day's salt and counts, and nothing else.
   */
  private async senderId(day: string, sender: string): Promise<string> {
    let salt = await this.ctx.storage.get<string>(`salt:${day}`);
    if (!salt) {
      const daily = await Promise.all(
        ['day:', 'salt:'].map((prefix) => this.ctx.storage.list({ prefix })),
      );
      const stale = daily
        .flatMap((entries) => [...entries.keys()])
        .filter((key) => !key.startsWith(`day:${day}:`));
      // delete() takes up to 128 keys at a time.
      for (let at = 0; at < stale.length; at += 128) {
        await this.ctx.storage.delete(stale.slice(at, at + 128));
      }
      salt = hex(crypto.getRandomValues(new Uint8Array(32)));
      await this.ctx.storage.put(`salt:${day}`, salt);
    }
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + sender));
    return hex(new Uint8Array(digest)).slice(0, 32);
  }

  /** Waits as long as GitHub asks before filing again. */
  private async backOff(response: Response): Promise<void> {
    const retryAfter = Number(response.headers.get('retry-after'));
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    let wait = BACK_OFF.min;
    if (retryAfter > 0) wait = retryAfter * 1000;
    else if (response.headers.get('x-ratelimit-remaining') === '0' && reset > 0) {
      wait = reset * 1000 - Date.now();
    }
    wait = Math.min(Math.max(wait, BACK_OFF.min), BACK_OFF.max);
    await this.ctx.storage.put('blocked-until', Date.now() + wait);
  }

  /** A token for the App's installation, asked for with Issues: write on the repo only. */
  private async installationToken(): Promise<string | 'unconfigured' | 'failed'> {
    if (this.token && this.token.expires - Date.now() > 5 * 60_000) return this.token.value;
    const {
      GITHUB_APP_ID: app,
      GITHUB_APP_INSTALLATION_ID: installation,
      GITHUB_APP_KEY: key,
      FEEDBACK_REPO: repo,
    } = this.env;
    if (
      !/^\d+$/.test(app ?? '') ||
      !/^\d+$/.test(installation ?? '') ||
      !key ||
      !/^[\w.-]+\/[\w.-]+$/.test(repo ?? '')
    ) {
      return 'unconfigured';
    }
    let response: Response;
    try {
      response = await fetch(
        `https://api.github.com/app/installations/${installation}/access_tokens`,
        {
          method: 'POST',
          redirect: 'manual',
          signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
          headers: github(await appJwt(app!, key)),
          body: JSON.stringify({
            repositories: [repo!.split('/')[1]],
            permissions: { issues: 'write' },
          }),
        },
      );
    } catch {
      console.error('Could not reach GitHub for a feedback token');
      return 'failed';
    }
    if (response.status !== 201) {
      console.error(`GitHub answered ${response.status} when asked for a feedback token`);
      return 'failed';
    }
    const { token, expires_at } = (await response.json()) as { token: string; expires_at: string };
    this.token = { value: token, expires: Date.parse(expires_at) };
    return token;
  }
}

/** Where a conversation's issue number is kept: under its code's hash, never the code. */
async function threadKey(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return `thread:${hex(new Uint8Array(digest))}`;
}

function github(bearer: string): Record<string, string> {
  return {
    Authorization: `Bearer ${bearer}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'unabridged-site-feedback',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

/** The App's JSON Web Token: RS256, valid for nine minutes from a minute ago. */
export async function appJwt(app: string, pem: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pkcs8(pem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => base64url(new TextEncoder().encode(JSON.stringify(value)));
  const signed = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat: now - 60, exp: now + 540, iss: app })}`;
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signed),
  );
  return `${signed}.${base64url(new Uint8Array(signature))}`;
}

/**
 * The key in `pem` as PKCS#8 DER. GitHub downloads App keys as PKCS#1 ("BEGIN RSA PRIVATE
 * KEY"), which Web Crypto can't import, so that is wrapped in PKCS#8's envelope.
 */
export function pkcs8(pem: string): Uint8Array<ArrayBuffer> {
  const der = Uint8Array.from(
    atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')),
    (c) => c.charCodeAt(0),
  );
  if (!pem.includes('BEGIN RSA PRIVATE KEY')) return der;
  const rsaEncryption = [
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ];
  const body = [0x02, 0x01, 0x00, ...rsaEncryption, 0x04, ...derLength(der.length), ...der];
  return Uint8Array.from([0x30, ...derLength(body.length), ...body]);
}

function derLength(length: number): number[] {
  if (length < 0x80) return [length];
  const bytes: number[] = [];
  for (let rest = length; rest > 0; rest >>= 8) bytes.unshift(rest & 0xff);
  return [0x80 | bytes.length, ...bytes];
}

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function hex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
