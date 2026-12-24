/**
 * Rahul's private counts (ANALYTICS1, SEO11; D-TECH-37): page views a day with the share from a search, the pages a
 * search lands on, and each paid document's steps (free preview, checkout started, paid, downloaded), read from the Worker's
 * GET /stats with the key Rahul set as its STATS_KEY secret. The key is asked once and kept in this browser only, until
 * "Remove the saved key". Nothing is fetched before a key is given, and nothing here is about a single visitor: the Worker
 * hands back totals alone (worker/src/stats.ts).
 */
import { useEffect, useState } from 'preact/hooks';
import { BUTTON, FILLED, INPUT, LINK_BUTTON } from '../fields';
import { PAPER_TOOLS } from '../../../worker/src/event-shape';
import { PERIODS, dayWords, filledDays, funnelRows, funnelTop, num, share, type Stats } from './view';

const API = (import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const KEY = 'counts:key';
const TOOL_WORDS: Record<(typeof PAPER_TOOLS)[number], string> = { dscr: 'DSCR statement', report: 'Project report', cma: 'CMA data' };
const H2 = 'text-sub text-ink text-balance';
const PART = 'mt-12 border-t border-line pt-8';

const stored = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
const keep = (k: string) => { try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY); } catch { /* kept for this visit only */ } };

type Got = { ok: true; stats: Stats } | { ok: false; why: string; badKey?: boolean };
async function fetchStats(key: string, days: number): Promise<Got> {
  let r: Response;
  try { r = await fetch(`${API}/api/stats?days=${days}`, { headers: { authorization: `Bearer ${key}` } }); }
  catch { return { ok: false, why: 'You seem to be offline. Check the connection and try again.' }; }
  if (r.ok) return { ok: true, stats: await r.json() as Stats };
  if (r.status === 401) return { ok: false, why: 'That key is not right. Type the one saved as STATS_KEY on the server.', badKey: true };
  if (r.status === 429) return { ok: false, why: 'Too many tries. Wait a minute and try again.' };
  if (r.status === 503) return { ok: false, why: 'The server has no key yet. Save one as STATS_KEY first (docs/OWNER.md).' };
  return { ok: false, why: 'The counts could not be read. Try again in a minute.' };
}

export function Counts({ names, live }: { names: Record<string, string>; live: boolean }) {
  const [key, setKey] = useState(''), [typed, setTyped] = useState(''), [days, setDays] = useState<number>(30);
  const [got, setGot] = useState<Got | undefined>(), [busy, setBusy] = useState(false), [tries, setTries] = useState(0);
  useEffect(() => setKey(stored()), []);
  useEffect(() => {
    if (!key || !API) return;
    let gone = false;
    setBusy(true);
    fetchStats(key, days).then((g) => {
      if (gone) return;
      setGot(g); setBusy(false);
      if (!g.ok && g.badKey) { keep(''); setKey(''); }
    });
    return () => { gone = true; };
  }, [key, days, tries]);

  if (!API) return <p class="mt-6 max-w-prose text-ink-muted">This copy of the site is not linked to the counting server. Open this page on arthaganit.com.</p>;

  if (!key) return <form class="mt-8 max-w-sm" onSubmit={(e) => { e.preventDefault(); const k = typed.trim(); if (k) { keep(k); setKey(k); setTyped(''); } }}>
    <label for="counts-key" class="block font-medium text-ink">Your key</label>
    <p id="counts-key-hint" class="mt-1 text-sm text-ink-muted">The one saved as STATS_KEY on the server. It stays in this browser.</p>
    <input id="counts-key" type="password" autocomplete="off" spellcheck={false} class={`${INPUT} mt-2`} aria-describedby={got && !got.ok ? 'counts-key-hint counts-err' : 'counts-key-hint'}
      aria-invalid={got && !got.ok && got.badKey ? 'true' : undefined} value={typed} onInput={(e) => setTyped((e.target as HTMLInputElement).value)} />
    {got && !got.ok && <p id="counts-err" role="alert" class="mt-2 text-sm text-bad">{got.why}</p>}
    <button type="submit" data-testid="counts-open" class={`${FILLED} mt-4`}>Show the counts</button>
  </form>;

  const s = got?.ok ? got.stats : undefined;
  return <div aria-busy={busy}>
    <div class="mt-6 flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Period" class="inline-flex gap-1 rounded-full bg-ink/6 p-1">
        {PERIODS.map((d) => <button key={d} type="button" data-testid={`counts-days-${d}`} aria-pressed={days === d} onClick={() => setDays(d)}
          class={`min-h-11 rounded-full px-4 text-sm font-medium ${days === d ? 'bg-ink text-canvas' : 'text-ink hover:bg-ink/12'}`}>{d} days</button>)}
      </div>
      <button type="button" data-testid="counts-forget" class={LINK_BUTTON} onClick={() => { keep(''); setKey(''); setGot(undefined); }}>Remove the saved key</button>
    </div>
    {got && !got.ok && <p role="alert" class="mt-6 text-bad">{got.why} <button type="button" class={BUTTON} onClick={() => setTries((n) => n + 1)}>Try again</button></p>}
    {!s && busy && <p class="mt-8 text-ink-muted">Reading the counts…</p>}
    {s && <Board s={s} names={names} live={live} />}
  </div>;
}

function Board({ s, names, live }: { s: Stats; names: Record<string, string>; live: boolean }) {
  const pct = share(s.search, s.visits);
  return <>
    <section aria-labelledby="counts-views-h" class="mt-10">
      <h2 id="counts-views-h" class="sr-only">Page views</h2>
      <p class="flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <span><span class="text-section tabular-nums text-ink">{num(s.visits)}</span> <span class="text-ink-muted">page views</span></span>
        <span><span class="text-section tabular-nums text-accent">{num(s.search)}</span> <span class="text-ink-muted">came from a search{pct !== undefined ? `, ${pct}%` : ''}</span></span>
      </p>
      <Days s={s} />
    </section>

    <section aria-labelledby="counts-land-h" class={PART}>
      <h2 id="counts-land-h" class={H2}>Where searches land</h2>
      {s.landings.some((l) => l.search) ? <Landings s={s} names={names} />
        : <p class="mt-2 text-ink-muted">No visit came from a search in these {s.days} days.</p>}
    </section>

    <section aria-labelledby="counts-paper-h" class={PART}>
      <h2 id="counts-paper-h" class={H2}>Paid documents</h2>
      <p class="mt-2 max-w-prose text-sm text-ink-muted">Previews and downloads are counted only in browsers that allow it, like page views. Checkouts and payments are orders, counted on the server once each, whatever the browser allows.{live ? '' : ' Payments are not live yet, so downloads are free and checkout stays at zero.'} Downloads also count those opened under a Pro or Enterprise plan, which skip checkout.</p>
      {!s.orders && <p class="mt-2 max-w-prose text-sm text-bad" data-testid="counts-no-orders">The server has no orders table yet, so checkouts and payments show zero. Apply migration 0002_orders.sql to the finance-tools database.</p>}
      <div class="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
        {PAPER_TOOLS.map((t) => <Funnel key={t} tool={t} s={s} />)}
      </div>
    </section>
  </>;
}

/** Page views a day, the part from a search set in the accent at the foot of each column; every day of the period shown. */
function Days({ s }: { s: Stats }) {
  const days = filledDays(s), top = Math.max(1, ...days.map((d) => d.visits));
  return <figure class="mt-6 max-w-3xl">
    <div class="flex items-stretch gap-2">
      <div class="flex w-8 shrink-0 flex-col justify-between text-right text-xs tabular-nums text-ink-muted" aria-hidden="true"><span>{num(top)}</span><span>0</span></div>
      <div class="flex h-40 flex-1 items-end gap-px border-b border-line" aria-hidden="true">
        {days.map((d) => <div key={d.day} class="group relative flex h-full flex-1 flex-col justify-end" title={`${dayWords(d.day)}: ${num(d.visits)} views, ${num(d.search)} from a search`}>
          <div class="rounded-t-sm bg-ink/25 group-hover:bg-ink/40" style={{ height: `${(100 * (d.visits - d.search)) / top}%` }} />
          {d.search > 0 && <div class="bg-accent" style={{ height: `${(100 * d.search) / top}%`, marginTop: d.visits > d.search ? '2px' : 0 }} />}
        </div>)}
      </div>
    </div>
    <div class="ml-10 mt-1 flex justify-between text-xs text-ink-muted" aria-hidden="true"><span>{dayWords(days[0].day)}</span><span>{dayWords(days[days.length - 1].day)}</span></div>
    <figcaption class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
      <span class="inline-flex items-center gap-2"><span class="size-3 rounded-sm bg-accent" aria-hidden="true" />From a search</span>
      <span class="inline-flex items-center gap-2"><span class="size-3 rounded-sm bg-ink/25" aria-hidden="true" />From our pages, other sites or typed in</span>
    </figcaption>
    <details class="mt-3">
      <summary class="min-h-11 cursor-pointer py-2 text-sm font-medium text-link">Each day as a table</summary>
      <div class="max-h-80 max-w-md overflow-y-auto">
        <table class="w-full text-sm">
          <thead><tr class="text-left text-ink-muted"><th scope="col" class="py-1 font-medium">Day</th><th scope="col" class="py-1 text-right font-medium">Views</th><th scope="col" class="py-1 text-right font-medium">From a search</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.day} class="border-t border-line"><th scope="row" class="py-1 text-left font-normal">{dayWords(d.day)}</th><td class="py-1 text-right tabular-nums">{num(d.visits)}</td><td class="py-1 text-right tabular-nums">{num(d.search)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </figure>;
}

/** Each page a search landed on, the most first: its search landings as a bar on one scale, then all its views and the phones' share. */
function Landings({ s, names }: { s: Stats; names: Record<string, string> }) {
  const rows = s.landings.filter((l) => l.search > 0), top = Math.max(1, ...rows.map((l) => l.search));
  return <ol class="mt-6 grid max-w-3xl gap-5">
    {rows.map((l) => {
      const phones = share(l.phone, l.search);
      return <li key={l.page}>
        <div class="flex flex-wrap items-baseline justify-between gap-x-4">
          <a href={l.page} class="min-w-0 font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{names[l.page] ?? l.page}</a>
          <span class="text-sm tabular-nums text-ink-muted">{num(l.visits)} views in all{phones !== undefined ? `, ${phones}% of searches on phones` : ''}</span>
        </div>
        <div class="mt-1 flex items-center gap-2">
          <span class="h-2 rounded-full bg-accent" style={{ width: `${Math.max(2, (100 * l.search) / top) * 0.85}%` }} aria-hidden="true" />
          <span class="text-sm tabular-nums text-ink">{num(l.search)}<span class="sr-only"> from a search</span></span>
        </div>
      </li>;
    })}
  </ol>;
}

/** One paper's four steps as bars on the scale shared by all three papers, each step's share of the one it follows beside it. */
function Funnel({ tool, s }: { tool: (typeof PAPER_TOOLS)[number]; s: Stats }) {
  const top = funnelTop(s);
  return <div>
    <h3 class="font-medium text-ink">{TOOL_WORDS[tool]}</h3>
    <ol class="mt-3 grid gap-3">
      {funnelRows(s.paper[tool]).map((r) => <li key={r.step}>
        <div class="flex items-baseline justify-between gap-3 text-sm"><span class="text-ink">{r.words}</span><span class="tabular-nums text-ink-muted">{r.rate ?? ''}</span></div>
        <div class="mt-1 flex items-center gap-2">
          <span class={`h-3 rounded-sm ${r.step === 'paid' ? 'bg-good' : 'bg-ink/70'}`} style={{ width: r.n ? `${Math.max(2, (100 * r.n) / top) * 0.8}%` : '0' }} aria-hidden="true" />
          <span class="text-sm font-medium tabular-nums text-ink">{num(r.n)}</span>
        </div>
      </li>)}
    </ol>
  </div>;
}
