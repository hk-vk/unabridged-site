// The site's Worker. Static pages are served before this code runs; the Worker
// handles the daily rebuild cron, POST /api/feedback (worker/feedback.ts), and
// Edge SSR + 24h caching for /listening book preview links (worker/listening.ts).
// DEPLOY_HOOK and the GITHUB_APP_* keys are Worker secrets, never part of the build.

import { handleFeedback, type FeedbackEnv } from './feedback';
import { handleListening, type ListeningEnv } from './listening';

export { FeedbackGate } from './gate';

interface Env extends FeedbackEnv, ListeningEnv {
  DEPLOY_HOOK?: string;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/feedback') {
      return handleFeedback(request, env);
    }
    if (pathname === '/listening' || pathname === '/listening/') {
      return handleListening(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env) {
    if (!env.DEPLOY_HOOK) return;
    const res = await fetch(env.DEPLOY_HOOK, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
  },
};
