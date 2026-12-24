/**
 * `npm run usage` (UD1, D-TECH-37): each page's funnel from the interaction data in the Worker's D1, in a few lines.
 * Visits (page views), then the share that changed a field, saw a ready result (and the median time to it), opened More
 * options, tapped Make it viable, used its plan and downloaded; the downloads by format; the fields most often shown
 * wrong; and the last step before leaving; then the pages a search lands on and each paid paper's steps (ANALYTICS1). Flags: `--days 30` (default), `--local` (the `wrangler dev` database).
 * The database holds steps only, never what was typed (worker/migrations/0001_events.sql). Then the accounts, a line a
 * day from their bare log, and what they hold against the ceiling (ACCT2).
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const days = Number(arg('--days', '30'));
if (!(days > 0 && days <= 400)) { console.error('--days: 1 to 400'); process.exit(2); }
const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 16);
const where = `at >= '${since}'`;

const SQL = [
  `WITH v AS (SELECT page, visit, MAX(width = 'phone') phone, MAX(kind = 'field') typed,
     MIN(CASE WHEN kind = 'result' AND name LIKE '%-ready' THEN ms END) ready, MAX(kind = 'more' AND name = 'more-options') more,
     MAX(kind = 'tap' AND name LIKE '%viable') viable, MAX(kind = 'tap' AND name LIKE '%plan-use') used, MAX(kind = 'download') dl
     FROM events WHERE ${where} GROUP BY page, visit)
   SELECT page, COUNT(*) visits, SUM(phone) phone, SUM(typed) typed, SUM(ready IS NOT NULL) ready, SUM(more) more,
     SUM(viable) viable, SUM(used) used, SUM(dl) dl, GROUP_CONCAT(ready) times FROM v GROUP BY page ORDER BY visits DESC`,
  `SELECT page, name, COUNT(*) n FROM events WHERE ${where} AND kind = 'download' GROUP BY page, name ORDER BY n DESC`,
  `SELECT page, name, COUNT(DISTINCT visit) n FROM events WHERE ${where} AND kind = 'error' GROUP BY page, name ORDER BY n DESC`,
  `SELECT page, name, COUNT(*) n FROM (SELECT page, visit, name, MAX(ms) FROM events WHERE ${where} AND kind = 'leave' GROUP BY page, visit)
   GROUP BY page, name ORDER BY n DESC`,
  // ANALYTICS1: the pages a search lands on, and each paid paper's steps by page views (the same counts as /counts/).
  `SELECT page, COUNT(*) n FROM events WHERE ${where} AND kind = 'open' AND came = 'search' GROUP BY page ORDER BY n DESC LIMIT 10`,
  `SELECT name, COUNT(DISTINCT visit) n FROM events WHERE ${where} AND kind = 'paper' GROUP BY name`,
].map((q) => q.replace(/\s+/g, ' ')).join('; ');
// ORDERS1: checkouts and payments are the Worker's own orders (worker/src/orders.ts), one row an order, read apart so
// that a database without the table (migration 0002 not yet applied) still gives the rest.
const ORDERS = `SELECT tool, COUNT(*) checkout, COUNT(paid) paid FROM orders WHERE started >= '${since}' GROUP BY tool`;

// --local reads the `wrangler dev` database through wrangler; the live one goes straight to the D1 API, so a session
// whose token is a Network secret (the proxy adds the Bearer header, D-TECH-49) needs no wrangler login. Elsewhere
// CLOUDFLARE_API_TOKEN, if set, is sent through curl's stdin, never on its command line.
const local = process.argv.includes('--local');
/** The result sets of these statements on the named database, or a stop with the reason. */
function query(name, sql, count, need = true) {
  let sets, why;
  if (local) {
    const r = spawnSync('npx', ['wrangler', 'd1', 'execute', name, '--local', '--json', '-c', 'worker/wrangler.jsonc', '--command', sql], { encoding: 'utf8' });
    try { sets = JSON.parse(r.stdout.slice(r.stdout.indexOf('['))).map((x) => x.results); } catch { why = `${r.stdout}${r.stderr}`; }
  } else {
    const account = process.env.CLOUDFLARE_ACCOUNT_ID;
    const db = readFileSync('worker/wrangler.jsonc', 'utf8').match(new RegExp(`"database_name":\\s*"${name}",\\s*"database_id":\\s*"([0-9a-f-]{36})"`))?.[1];
    if (!account || !db) { console.error(account ? `No database_id for ${name} in worker/wrangler.jsonc.` : 'CLOUDFLARE_ACCOUNT_ID is not set: add it to the environment, or run `CLOUDFLARE_ACCOUNT_ID=<id> npm run usage` (docs/CLOUDFLARE.md §2 step 6).'); process.exit(2); }
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const r = spawnSync('curl', ['-sS', '-X', 'POST', '-H', 'Content-Type: application/json', ...(token ? ['-H', '@-'] : []),
      '--data-binary', JSON.stringify({ sql }), `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${db}/query`],
    { encoding: 'utf8', input: token ? `Authorization: Bearer ${token}\n` : '' });
    try {
      const j = JSON.parse(r.stdout);
      if (j.success && j.result?.length === count) sets = j.result.map((x) => x.results);
      else why = (j.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ');
    } catch { why = `${r.stdout}${r.stderr}`; }
  }
  if (!sets && !need) return undefined;
  if (!sets) {
    console.error(`Could not read the database ${name} (${local ? 'local' : 'live'}). Is the Worker live with its D1, and the token allowed (docs/CLOUDFLARE.md §2)?`);
    console.error(String(why).trim().split('\n').filter((l) => !/WARNING|proxy/i.test(l)).slice(-5).join('\n'));
    process.exit(1);
  }
  return sets;
}
const sets = query('finance-tools', SQL, 6);
const [funnel, downloads, errors, leaving, landings, paper] = sets;
const pct = (n, of) => `${Math.round((100 * n) / of)}%`;
const median = (list) => { const s = list.sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : undefined; };
const top = (rows, page, k = 3) => rows.filter((x) => x.page === page).slice(0, k).map((x) => `${x.name} ${x.n}`).join(', ') || 'none';

console.log(`Usage, the last ${days} days (from ${since} UTC):`);
if (!funnel.length) console.log('  no visits recorded');
for (const p of funnel) {
  const secs = median(String(p.times ?? '').split(',').filter(Boolean).map(Number));
  console.log(`${p.page}: ${p.visits} visits (${pct(p.phone, p.visits)} phones); changed a field ${pct(p.typed, p.visits)}; result ready ${pct(p.ready, p.visits)}`
    + `${secs === undefined ? '' : ` in ${Math.round(secs / 1000)} s (median)`}; More options ${pct(p.more, p.visits)}; Make it viable ${pct(p.viable, p.visits)}`
    + `, plan used ${pct(p.used, p.visits)}; downloaded ${pct(p.dl, p.visits)}`);
  console.log(`  downloads: ${top(downloads, p.page, 4)}. Shown wrong: ${top(errors, p.page)}. Last step: ${top(leaving, p.page)}.`);
}

console.log(`Search landings: ${landings.map((x) => `${x.page} ${x.n}`).join(', ') || 'none'}.`);
const step = (n) => paper.find((x) => x.name === n)?.n ?? 0;
const orders = query('finance-tools', ORDERS, 1, false)?.[0];
if (!orders) console.log('No orders table in this database yet (apply worker/migrations/0002_orders.sql): checkouts and payments show 0.');
const order = (t) => orders?.find((x) => x.tool === t) ?? { checkout: 0, paid: 0 };
for (const t of ['dscr', 'report', 'cma'])
  console.log(`Paper ${t}: preview ${step(`preview-${t}`)}, downloaded ${step(`download-${t}`)} (page views); checkout ${order(t).checkout}, paid ${order(t).paid} (orders, counted on the server).`);

// Accounts (ACCT2): each day's count from the bare log (made, signed in, recovered, refused, deleted), then what is held
// against the ceiling. The log holds kinds and minutes only (worker/migrations-accounts/0002_safety.sql).
const ms = Date.now() - days * 86_400_000;
const [daily, held] = query('arthaganit-accounts', [
  `SELECT date(at / 1000, 'unixepoch') day, SUM(kind = 'made') made, SUM(kind = 'in') signin, SUM(kind = 'recovered') recovered,
     SUM(kind = 'refused') refused, SUM(kind = 'deleted') deleted FROM account_log WHERE at >= ${ms} GROUP BY day ORDER BY day`,
  'SELECT (SELECT COUNT(*) FROM accounts) accounts, (SELECT bytes FROM totals WHERE one = 1) bytes',
].map((q) => q.replace(/\s+/g, ' ')).join('; '), 2);
const h = held[0] ?? {};
console.log(`Accounts: ${h.accounts ?? 0} held, ${((h.bytes ?? 0) / 1e6).toFixed(1)} MB of ${JSON.parse(readFileSync('engine/data/accounts.json', 'utf8')).storeMB} MB.`);
if (!daily.length) console.log('  no account events recorded');
for (const d of daily) console.log(`  ${d.day}: made ${d.made}, signed in ${d.signin}, recovered ${d.recovered}, refused ${d.refused}, deleted ${d.deleted}`);

// ACCT2b: whether a cap on new accounts was met in the two days KV keeps its counters: the day's ceiling in all, and how
// many addresses (only as keyed fingerprints, worker/src/caps.ts) reached theirs. Live only: KV's own API, same token.
if (!local) {
  const kvId = readFileSync('worker/wrangler.jsonc', 'utf8').match(/"binding":\s*"KV",\s*"id":\s*"([0-9a-f]{32})"/)?.[1];
  const api = (path) => {
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const r = spawnSync('curl', ['-sS', ...(token ? ['-H', '@-'] : []), `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/storage/kv/namespaces/${kvId}/${path}`],
      { encoding: 'utf8', input: token ? `Authorization: Bearer ${token}\n` : '' });
    return r.stdout;
  };
  const caps = JSON.parse(readFileSync('engine/data/accounts.json', 'utf8'));
  let keys = [];
  try { keys = JSON.parse(api('keys?prefix=acct-new%3A&limit=1000')).result?.map((k) => k.name) ?? []; } catch { keys = undefined; }
  if (!keys) console.log('  the caps on new accounts could not be read (KV)');
  else {
    const met = [];
    for (const k of keys) {
      const n = Number(api(`values/${encodeURIComponent(k)}`)), day = k.slice(-10);
      if (k.includes(':all:') && n >= caps.newPerDay) met.push(`${day}: the day's ${caps.newPerDay} new accounts were all made; more were refused`);
      if (k.includes(':ip:') && n >= caps.newPerAddress) met.push(`${day}: an address reached its ${caps.newPerAddress} new accounts`);
    }
    console.log(met.length ? met.map((m) => `  Cap met, ${m}`).join('\n') : '  No cap on new accounts was met in the last two days.');
  }
}
