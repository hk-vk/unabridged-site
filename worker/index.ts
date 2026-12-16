// The site's Worker. Pages are static files served before this code runs; the
// Worker only adds a daily rebuild, so the download count under the headline
// stays current. DEPLOY_HOOK is a Worker secret, never part of the build.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DEPLOY_HOOK?: string;
}

export default {
  fetch(request: Request, env: Env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env) {
    if (!env.DEPLOY_HOOK) return;
    const res = await fetch(env.DEPLOY_HOOK, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
  },
};
