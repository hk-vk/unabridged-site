// Feedback from the app, at POST /api/feedback:
//
//   { "message": string, "email"?: string, "details"?: { version, os, arch, speed, source } }
//
// filed by the "Unabridged Feedback" GitHub App as an issue in the private FEEDBACK_REPO, so
// nothing a listener sends is made public. Filing, the daily caps and the GitHub back-off
// live in one Durable Object (worker/gate.ts).
//
// The app is open source, so it can't hold a secret: anyone can call this route, and
// everything here assumes they might. It answers only JSON with the app's own header (a
// browser page elsewhere can't send that without a preflight this route never grants),
// caps sizes, limits each sender and everyone per minute (here) and per day (the gate), and
// fails closed when any of that is missing. The worst a caller can do is file a few dozen
// junk issues a day in a private repo.
//
// Privacy: the sender's address is used only as a limit key: its /64 for IPv6, and in the
// gate a salted hash that is thrown away with its day. Per-request logs are off
// (wrangler.jsonc), so Workers Logs keep only the GitHub status lines logged here.

import type { FeedbackGate } from './gate';

interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface FeedbackEnv {
  FEEDBACK_ENABLED?: string;
  FEEDBACK_REPO?: string;
  GITHUB_APP_KEY?: string;
  FEEDBACK_PER_SENDER?: RateLimit;
  FEEDBACK_ALL?: RateLimit;
  FEEDBACK_GATE?: { getByName(name: string): Pick<FeedbackGate, 'file'> };
}

// 5,000 characters of emoji or CJK is up to 20 KB of UTF-8, so the body cap leaves room.
const MAX_BODY = 32 * 1024;
/** In characters (code points), as the app counts them. */
const MAX_MESSAGE = 5000;
const MAX_EMAIL = 254;
const MAX_DETAIL = 80;
const MAX_TITLE = 72;
/** The details the app may attach, in the order they're filed. */
const DETAILS = ['version', 'os', 'arch', 'speed', 'source'] as const;

export interface Feedback {
  message: string;
  email: string | null;
  details: [string, string][];
}

export async function handleFeedback(request: Request, env: FeedbackEnv): Promise<Response> {
  try {
    return await feedbackRoute(request, env);
  } catch {
    // Never Cloudflare's HTML error page, and nothing about what went wrong.
    console.error('Feedback route failed');
    return reply(500, 'Your feedback couldn’t be sent just now. Please try again later.');
  }
}

async function feedbackRoute(request: Request, env: FeedbackEnv): Promise<Response> {
  if (request.method !== 'POST') return reply(405, 'Send feedback with POST.', { Allow: 'POST' });
  // Fails closed: switched off in the dashboard, or anything it relies on missing.
  if (
    env.FEEDBACK_ENABLED === 'off' ||
    !env.GITHUB_APP_KEY ||
    !env.FEEDBACK_GATE ||
    !env.FEEDBACK_PER_SENDER ||
    !env.FEEDBACK_ALL
  ) {
    return reply(503, 'Feedback is turned off right now. Please try again later.');
  }
  if (request.headers.get('X-Unabridged-Client') !== 'app') {
    return reply(403, 'Send feedback from the Unabridged app.');
  }
  if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) {
    return reply(415, 'Feedback must be JSON.');
  }
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return tooLarge();

  const sender = senderKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  const [mine, all] = await Promise.all([
    env.FEEDBACK_PER_SENDER.limit({ key: sender }),
    env.FEEDBACK_ALL.limit({ key: 'all' }),
  ]);
  if (!mine.success || !all.success) {
    return reply(429, 'That’s a lot of feedback at once. Please try again in a minute.', {
      'Retry-After': '60',
    });
  }

  // Read at most MAX_BODY bytes, whatever Content-Length claimed (or if it was left out).
  const bytes = await readCapped(request, MAX_BODY);
  if (!bytes) return tooLarge();
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return reply(400, 'Feedback must be JSON.');
  }
  const feedback = parseFeedback(json);
  if (typeof feedback === 'string') return reply(400, feedback);

  switch (await env.FEEDBACK_GATE.getByName('feedback').file(feedback, sender)) {
    case 'filed':
      return reply(201, 'Thanks! Your feedback was sent.');
    case 'full':
      return reply(429, 'A lot of feedback has come in today. Please try again tomorrow.');
    case 'busy':
      return reply(503, 'Feedback is busy right now. Please try again in a little while.');
    case 'unconfigured':
      return reply(503, 'Feedback is turned off right now. Please try again later.');
    default:
      return reply(502, 'Your feedback couldn’t be filed just now. Please try again later.');
  }
}

/**
 * Who is sending, for the limits: an IPv4 address, or an IPv6 address's /64, which one
 * connection usually has all of (limiting single IPv6 addresses would limit nothing).
 */
export function senderKey(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.toLowerCase().split('::');
  const front = head ? head.split(':') : [];
  const back = tail ? tail.split(':') : [];
  const groups = [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back];
  return `${groups
    .slice(0, 4)
    .map((group) => group.padStart(4, '0'))
    .join(':')}::/64`;
}

/** The body, or null once it passes `limit` bytes; stops reading there. */
export async function readCapped(request: Request, limit: number): Promise<Uint8Array | null> {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return bytes;
}

/** The feedback in `json`, or what's wrong with it. */
export function parseFeedback(json: unknown): Feedback | string {
  if (typeof json !== 'object' || json === null) return 'Feedback must be a JSON object.';
  const body = json as Record<string, unknown>;

  if (typeof body.message !== 'string') return 'Write a message.';
  const message = clean(body.message).trim();
  if (message.length === 0) return 'Write a message.';
  if ([...message].length > MAX_MESSAGE) {
    return `Keep the message under ${MAX_MESSAGE.toLocaleString('en-US')} characters.`;
  }

  let email: string | null = null;
  if (body.email !== undefined && body.email !== null && body.email !== '') {
    if (typeof body.email !== 'string') return 'That email doesn’t look right.';
    const candidate = body.email.trim();
    if (candidate.length > MAX_EMAIL || !looksLikeEmail(candidate)) {
      return 'That email doesn’t look right.';
    }
    email = candidate;
  }

  const details: [string, string][] = [];
  if (typeof body.details === 'object' && body.details !== null) {
    const given = body.details as Record<string, unknown>;
    for (const key of DETAILS) {
      const value = Object.hasOwn(given, key) ? given[key] : undefined;
      if (typeof value === 'string' && value.trim()) {
        // Plain words only: nothing that could format, link or mention.
        details.push([key, value.replace(/[^\w .,:()/+×-]/g, '').trim().slice(0, MAX_DETAIL)]);
      }
    }
  }
  return { message, email, details };
}

/**
 * Printable ASCII only (so nothing invisible or look-alike), one `@`, a dot after it, and
 * nothing that could format or link.
 */
export function looksLikeEmail(text: string): boolean {
  return (
    /^[\x21-\x7e]+$/.test(text) &&
    /^[^@<>()[\]`*_~|\\]+@[^@<>()[\]`*_~|\\]+\.[^@<>()[\]`*_~|\\]+$/.test(text)
  );
}

/** The issue for `feedback`: a plain title and the message as unformatted text. */
export function issue(feedback: Feedback): { title: string; body: string } {
  // Counted in characters, so an emoji is never cut in half. Mentions, issue references and
  // code marks become their full-width look-alikes: a title is never a link or a ping.
  const firstLine = [
    ...feedback.message
      .split('\n')[0]
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/@/g, '＠')
      .replace(/#/g, '＃')
      .replace(/`/g, '｀'),
  ];
  const title =
    firstLine.length > MAX_TITLE
      ? `${firstLine
          .slice(0, MAX_TITLE - 1)
          .join('')
          .trimEnd()}…`
      : firstLine.join('');
  // A fence longer than any run of tildes in the message, so nothing in it can close the
  // block: links, images and @mentions inside show as plain text.
  const longest = Math.max(0, ...(feedback.message.match(/~+/g) ?? []).map((run) => run.length));
  const fence = '~'.repeat(Math.max(3, longest + 1));
  const lines = [`**Reply to:** ${feedback.email ? `\`${feedback.email}\`` : 'no email given'}`];
  if (feedback.details.length > 0) {
    lines.push(
      `**App:** ${feedback.details.map(([key, value]) => `${key} \`${value}\``).join(' · ')}`,
    );
  }
  lines.push('', `${fence}text`, feedback.message, fence);
  return { title: `Feedback: ${title}`, body: lines.join('\n') };
}

/**
 * `text` without control characters, keeping line breaks and tabs. Also drops the invisible
 * direction and zero-width marks, which could make a title read differently from what it says.
 */
function clean(text: string): string {
  return (
    text
      .replace(/\r\n?/g, '\n')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '')
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
  );
}

function tooLarge(): Response {
  return reply(413, `Keep the message under ${MAX_MESSAGE.toLocaleString('en-US')} characters.`);
}

function reply(status: number, message: string, headers: Record<string, string> = {}): Response {
  return Response.json(
    { ok: status < 300, message },
    { status, headers: { 'Cache-Control': 'no-store', ...headers } },
  );
}
