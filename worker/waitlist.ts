// The Android waitlist, at POST /api/waitlist:
//
//   { "email": string }
//
// from the form in src/components/Install.astro, kept in the D1 database unabridged-waitlist
// (migrations/). Addresses are never logged, and no route reads them back: see AGENTS.md for
// how to list them. Joining twice gets the same answer as joining once, so the form can't be
// used to find out who is on the list.

import { readCapped, senderKey, type FeedbackEnv } from './feedback';

/** The part of a D1 database this uses. */
interface Database {
  prepare(query: string): Statement;
}
interface Statement {
  bind(...values: string[]): Statement;
  first<T>(column: string): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface WaitlistEnv {
  WAITLIST?: Database;
  FEEDBACK_PER_SENDER?: FeedbackEnv['FEEDBACK_PER_SENDER'];
}

/** Most people who can join in a day, so a flood can't fill the database. */
const DAILY = 2000;
const MAX_BODY = 2 * 1024;
const MAX_EMAIL = 254;
// Only characters real addresses use, starting with a letter, digit or underscore, so an
// address never opens as a formula when the list is exported to a spreadsheet.
const EMAIL = /^[a-z0-9_][a-z0-9._%+'-]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/;

export async function handleWaitlist(request: Request, env: WaitlistEnv): Promise<Response> {
  try {
    if (request.method !== 'POST') return reply(405, 'Join with POST.', { Allow: 'POST' });
    return await join(request, env);
  } catch {
    console.error('Waitlist route failed');
    return reply(500, 'That didn’t go through. Please try again later.');
  }
}

async function join(request: Request, env: WaitlistEnv): Promise<Response> {
  if (!env.WAITLIST || !env.FEEDBACK_PER_SENDER) {
    return reply(503, 'The waitlist is closed right now. Please try again later.');
  }
  // JSON only: another site's page can't send that without a preflight this route never grants.
  if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) {
    return reply(415, 'Send the email as JSON.');
  }
  const sender = senderKey(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  const { success } = await env.FEEDBACK_PER_SENDER.limit({ key: `waitlist:${sender}` });
  if (!success) {
    return reply(429, 'Too many tries. Please wait a minute.', { 'Retry-After': '60' });
  }

  const bytes = await readCapped(request, MAX_BODY);
  const email = bytes && parseEmail(new TextDecoder().decode(bytes));
  if (!email) return reply(400, 'That email doesn’t look right.');

  const now = new Date().toISOString();
  const today = await env.WAITLIST.prepare('SELECT count(*) AS today FROM waitlist WHERE joined >= ?')
    .bind(now.slice(0, 10))
    .first<number>('today');
  if ((today ?? 0) >= DAILY) {
    return reply(429, 'A lot of people joined today. Please try again tomorrow.');
  }
  await env.WAITLIST.prepare('INSERT OR IGNORE INTO waitlist (email, joined) VALUES (?, ?)')
    .bind(email, now)
    .run();
  return reply(200, 'You’re on the list. You’ll get one email when it’s ready.');
}

/** The address in `body`, in lower case, or null when there isn't a usable one. */
function parseEmail(body: string): string | null {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return null;
  }
  const given = (json as { email?: unknown } | null)?.email;
  if (typeof given !== 'string') return null;
  const email = given.trim().toLowerCase();
  return email.length <= MAX_EMAIL && EMAIL.test(email) ? email : null;
}

function reply(status: number, message: string, headers: Record<string, string> = {}): Response {
  return Response.json(
    { ok: status < 300, message },
    { status, headers: { 'Cache-Control': 'no-store', ...headers } },
  );
}
