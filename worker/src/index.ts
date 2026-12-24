/**
 * API Worker (D-TECH-01). A health route, and POST /read (U1, D-UX-48), which sends an audited statement's text lines
 * to an AI that only points to where each figure is printed; the figures are still worked in the browser by the engine,
 * and the lines are never logged or stored. POST /draft (REP2, D-AI-02) drafts the project report's words from the
 * user's own inputs, checked on the page before they count. POST /e (UD1, D-TECH-37) stores which steps a visit used, never what was
 * typed, with a nightly cron deleting rows past 400 days. POST /account/* (SUBS7, worker/src/account.ts): passkey sign-in and the sealed workspace kept in step, shut on the live site until Rahul says. POST /pay/order, /pay/done and /pay/status (PAY1, P1d) open a Razorpay order for a paid paper, hand back its pass, and find a payment again after a reload. GET /stats
 * (ANALYTICS1, stats.ts) hands Rahul's private page the counts as totals, behind the STATS_KEY secret. Every path
 * also answers under /api, so the site can call it at its own /api/* (docs/OWNER.md).
 */
import { events, prune } from './events';
import { draft } from './draft';
import { providerOf } from './ai';
import { read, type ReadEnv } from './read';
import { pay, modeOf, keysReady, PAY_PATHS, type PayEnv } from './pay';
import { account, pruneAccounts, ACCOUNT_PATHS, type AccountEnv } from './account';
import { stats, type StatsEnv } from './stats';
import { ordersReady } from './orders';

const BINDINGS = ['DB', 'KV', 'EVENTS_LIMIT', 'ACCOUNTS', 'ACCOUNT_LIMIT', 'ACCOUNT_GUESS'] as const;

export default {
  async fetch(req, env: ReadEnv): Promise<Response> {
    const pathname = new URL(req.url).pathname.replace(/^\/api(?=\/)/, '');
    const cors = corsOf(req, env);
    const ai = pathname === '/read' ? read : pathname === '/draft' ? draft : undefined;
    if (ai) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' } });
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, { allow: 'POST', ...cors });
      return ai(req, env, (body, status, headers = {}) => json(body, status, { ...cors, ...headers }));
    }
    if ((PAY_PATHS as readonly string[]).includes(pathname)) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, { allow: 'POST', ...cors });
      return pay(req, env as PayEnv, (body, status, headers = {}) => json(body, status, { ...cors, ...headers }), pathname as (typeof PAY_PATHS)[number]);
    }
    if ((ACCOUNT_PATHS as readonly string[]).includes(pathname)) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' } });
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, { allow: 'POST', ...cors });
      return account(req, env as AccountEnv, (body, status, headers = {}) => json(body, status, { ...cors, ...headers }), pathname, 'access-control-allow-origin' in cors);
    }
    if (pathname === '/stats') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET', 'access-control-allow-headers': 'authorization', 'access-control-max-age': '86400' } });
      if (req.method !== 'GET') return json({ error: 'method not allowed' }, 405, { allow: 'GET', ...cors });
      return stats(req, env as StatsEnv, (body, status, headers = {}) => json(body, status, { ...cors, ...headers }));
    }
    if (pathname === '/e') {
      if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, { allow: 'POST' });
      const r = await events(req, env, 'access-control-allow-origin' in cors);
      for (const [k, v] of Object.entries(cors)) r.headers.set(k, v);
      return r;
    }
    if (pathname !== '/health') return json({ error: 'not found' }, 404);
    if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'method not allowed' }, 405, { allow: 'GET, HEAD' });
    // A missing binding is reported by name, never assumed present; `ai` names whose AI reads and drafts (READ1), or null
    // when no key is set, so a key saved on the wrong project shows here. Never the key itself.
    // `pay`: which Razorpay mode the keys are for (P1d), "test" or "live" by the key id's prefix, null with none;
    // `payReady`: whether they may take a payment as price.json stands (only a live pair once the site is live).
    const missing = BINDINGS.filter((b) => !env[b]), rz = env as PayEnv;
    // `orders`: whether the table the Worker counts orders and payments in is there (ORDERS1, migration 0002).
    return json({ ok: missing.length === 0, missing, orders: await ordersReady(env), pay: rz.RAZORPAY_KEY_SECRET ? modeOf(rz.RAZORPAY_KEY_ID) ?? null : null, payReady: keysReady(rz.RAZORPAY_KEY_ID, rz.RAZORPAY_KEY_SECRET), ai: providerOf(env) ?? null, capKey: !!(env as { CAP_SECRET?: string }).CAP_SECRET, statsKey: !!(env as StatsEnv).STATS_KEY, logSeal: !!(env as { LOG_SEAL?: string }).LOG_SEAL }, missing.length ? 503 : 200);
  },
  async scheduled(_event, env) {
    await prune(env);
    await pruneAccounts(env as AccountEnv);
  },
} satisfies ExportedHandler<ReadEnv>;

/** The site's own origins may call from another host (a preview, the Worker's own address); the list is READ_ORIGINS. */
function corsOf(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('origin');
  const allowed = String(env.READ_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const host = (() => { try { return new URL(origin ?? '').hostname; } catch { return ''; } })();
  const ok = origin && allowed.some((a) => (a.startsWith('.') ? host.endsWith(a) : a === origin));
  return ok ? { 'access-control-allow-origin': origin, vary: 'origin' } : {};
}

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}
