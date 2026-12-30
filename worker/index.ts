// The site's Worker. Static pages are served before this code runs; the Worker
// handles the daily rebuild cron, the app's feedback and its replies under /api/feedback
// (worker/feedback.ts), the Android
// waitlist at /api/waitlist (worker/waitlist.ts), and
// Edge SSR + 24h caching for /listening book preview links (worker/listening.ts).
// DEPLOY_HOOK and the GITHUB_APP_* keys are Worker secrets, never part of the build.

import { handleDownloads, type DownloadsEnv } from './downloads';
import { handleFeedback, type FeedbackEnv } from './feedback';
import { handleListening, type ListeningEnv } from './listening';
import { handleWaitlist, type WaitlistEnv } from './waitlist';
import type { FeedbackGate } from './gate';

export { FeedbackGate } from './gate';

interface Env extends Omit<FeedbackEnv, 'FEEDBACK_GATE'>, Omit<DownloadsEnv, 'FEEDBACK_GATE'>, WaitlistEnv, ListeningEnv {
  DEPLOY_HOOK?: string;
  FEEDBACK_GATE?: { getByName(name: string): Pick<FeedbackGate, 'file' | 'check' | 'writeBack' | 'getDownloads'> };
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/feedback' || pathname.startsWith('/api/feedback/')) {
      return handleFeedback(request, env);
    }
    if (pathname === '/api/waitlist') {
      return handleWaitlist(request, env);
    }
    if (pathname === '/api/downloads') {
      return handleDownloads(request, env, ctx);
    }
    if (pathname === '/listening' || pathname === '/listening/') {
      return handleListening(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env) {
    // Refresh the globally persisted download count before kicking off the daily static rebuild.
    try {
      await env.FEEDBACK_GATE?.getByName('global').getDownloads(true);
    } catch {
      // Keep daily rebuild working even if GitHub is transiently unreachable.
    }
    if (!env.DEPLOY_HOOK) return;
    const res = await fetch(env.DEPLOY_HOOK, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
  },
};
