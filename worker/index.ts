// The site's Worker. Pages are static files served before this code runs; the
// Worker adds a daily rebuild, so the download count under the headline stays
// current, and /api/feedback, where the app sends feedback (worker/feedback.ts).
// DEPLOY_HOOK and the GITHUB_APP_* keys are Worker secrets, never part of the build.

import { handleFeedback, type FeedbackEnv } from './feedback';

export { FeedbackGate } from './gate';

interface Env extends FeedbackEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DEPLOY_HOOK?: string;
}

export default {
  fetch(request: Request, env: Env) {
    if (new URL(request.url).pathname === '/api/feedback') {
      return handleFeedback(request, env);
    }
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env) {
    if (!env.DEPLOY_HOOK) return;
    const res = await fetch(env.DEPLOY_HOOK, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
  },
};
