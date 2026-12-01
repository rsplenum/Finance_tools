/**
 * The client book (SUBS2, `/clients/`): each client typed once, kept on this device (`store.ts`), and opened in any tool
 * already filled with its name, who runs it, its trade and place and its books (`map.ts`, `ForClient.tsx`). A phone shows
 * the list, then one client; a desktop shows the list beside the open client. The card draws the books as the engine reads
 * them (sales and profit before tax a year, `barsOf`); nothing is worked out here (CLAUDE.md 12). No PAN, GSTIN, Udyam or
 * Aadhaar number is kept: a box holding one is refused (CLAUDE.md 19). Under the books, the client's work (SUBS3, `Work.tsx`):
 * what each tool kept for it, with a version for each paper downloaded. A firm's partners and a company's directors
 * (SUBS2b): each by name with their own income from it, drawn on the card, and the loan eligibility opened for each. Above
 * them, the firm's look on every paper; under a client's work, its papers in one zip (SUBS6, `Firm.tsx`).
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { parseAmount } from '../../../engine/parse';
import { fyOf } from '../../../engine/loan';
import { lakhCrore } from '../../../engine/util';
import { BUTTON, Choice, FILLED, HINT, INPUT, LINK_BUTTON, TextField, keepYears } from '../fields';
import { READY } from '../site';
import { Sheet } from '../worked/Sheet';
import { ROLE, type ToolId } from './books';
import { BORROWER_CHOICES, EXAMPLE_CLIENT, PERSON_LABELS, barsOf, blankClient, borrowerName, clientProblems, keptPeople, kindsOf, newPersonId, peopleOf, personIncome, personYear, type Client, type Person } from './client';
import { told } from './told';
import { Gone, backend, copyProject, listClients, listProjects, removeClient, removeProject, restoreRecords, saveClient, saveProject, type ClientRecord, type ProjectRecord, type WorkRecord } from './store';
import { Work, type WorkActs } from './Work';
import { Papers, YourFirm } from './Firm';
import { AccountStrip } from '../account/Account';

/** The tools a client opens in, in the order a case goes to a lender. */
const TOOLS: { id: ToolId; href: string }[] = [
  { id: 'dscr', href: '/dscr/' }, { id: 'report', href: '/project-report/' }, { id: 'cma', href: '/cma/' },
  { id: 'projections', href: '/projections/' }, { id: 'eligibility', href: '/eligibility/' },
];
const nameOf = (href: string) => READY.find((t) => t.href === href)?.name ?? href;
const forClient = (href: string, id: string, who?: string) => `${href}?for=${encodeURIComponent(id)}${who ? `&who=${encodeURIComponent(who)}` : ''}`;
const hrefOf = (tool: ToolId) => TOOLS.find((t) => t.id === tool)?.href ?? '/';
const newest = (a: WorkRecord, b: WorkRecord) => b.updated.localeCompare(a.updated);
const changedOn = (iso: string) => { const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
const fictional = (c: Client) => (c.example ? ' (fictional)' : '');

export function ClientBook() {
  const [all, setAll] = useState<ClientRecord[]>();
  const [kept, setKept] = useState(true);
  const [open, setOpen] = useState<string>();
  const [form, setForm] = useState<{ id?: string; c: Client; tried: boolean }>();
  const [work, setWork] = useState<ProjectRecord[]>([]);
  /** What was removed last (a client and its work, or one project), for Undo. */
  const [gone, setGone] = useState<{ name: string; rs: WorkRecord[] }>();
  const [q, setQ] = useState('');
  // Read again whenever the page comes back (Back from a tool, another tab), so the card never acts on work since changed.
  useEffect(() => {
    let live = true;
    const hash = () => setOpen(decodeURIComponent(location.hash.slice(1)) || undefined);
    const load = async (first: boolean) => {
      const b = await backend(), [list, ps] = await Promise.all([listClients().catch(() => [] as ClientRecord[]), listProjects().catch(() => [] as ProjectRecord[])]);
      if (!live) return;
      setKept(b.kept); setAll(list); setWork(ps); if (first) hash();
    };
    const back = (e: PageTransitionEvent) => { if (e.persisted) void load(false); };
    const seen = () => { if (document.visibilityState === 'visible') void load(false); };
    void load(true);
    // Taken from another device (SUBS7): read the list again.
    const synced = () => void load(false);
    addEventListener('popstate', hash); addEventListener('pageshow', back); document.addEventListener('visibilitychange', seen); addEventListener('workspace:changed', synced);
    return () => { live = false; removeEventListener('popstate', hash); removeEventListener('pageshow', back); document.removeEventListener('visibilitychange', seen); removeEventListener('workspace:changed', synced); };
  }, []);
  const show = (id?: string) => {
    if (id === open) return;
    history.pushState(history.state, '', id ? `#${encodeURIComponent(id)}` : location.pathname + location.search);
    setOpen(id);
  };
  const keep = async () => {
    if (!form) return;
    if (Object.keys(clientProblems(form.c)).length) { setForm({ ...form, tried: true }); return; }
    const { people: _, ...rest } = form.c, people = keptPeople(form.c);
    const c: Client = { ...rest, name: form.c.name.trim(), trade: form.c.trade.trim(), place: form.c.place.trim(), ...(people ? { people } : {}) };
    const r = await saveClient(c, form.id);
    setAll((xs) => [r, ...(xs ?? []).filter((x) => x.id !== r.id)]);
    setForm(undefined); setGone(undefined); show(r.id);
  };
  const tryExample = async () => {
    const r = await saveClient(EXAMPLE_CLIENT);
    setAll((xs) => [r, ...(xs ?? [])]); show(r.id);
  };
  const remove = async (r: ClientRecord) => {
    const rs = await removeClient(r.id);
    setAll((xs) => (xs ?? []).filter((x) => x.id !== r.id)); setWork((ps) => ps.filter((p) => p.client !== r.id));
    setGone({ name: r.body.name, rs });
    history.replaceState(history.state, '', location.pathname + location.search); setOpen(undefined);
  };
  const undo = async () => {
    if (!gone) return;
    await restoreRecords(gone.rs);
    const cs = gone.rs.filter((x) => x.kind === 'client') as ClientRecord[], ps = gone.rs.filter((x) => x.kind === 'project') as ProjectRecord[];
    if (cs.length) setAll((xs) => [...(xs ?? []), ...cs].sort(newest));
    setWork((xs) => [...xs, ...ps].sort(newest)); setGone(undefined);
  };
  const acts: WorkActs = {
    href: hrefOf,
    // Only the name: the answers and the versions stay as kept, whatever this page last read.
    rename: async (p, name) => {
      const r = await saveProject({ name }, p.client, p.id).catch((e: unknown) => { if (e instanceof Gone) return undefined; throw e; });
      setWork((xs) => (r ? xs.map((x) => (x.id === r.id ? r : x)) : xs.filter((x) => x.id !== p.id)));
    },
    copy: async (p) => { const r = await copyProject(p, `${p.body.name}, a copy`); setWork((xs) => [r, ...xs]); },
    remove: async (p) => { const rs = await removeProject(p.id); setWork((xs) => xs.filter((x) => x.id !== p.id)); setGone({ name: p.body.name, rs }); },
  };
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return !all ? [] : t ? all.filter((r) => `${r.body.name} ${r.body.trade} ${r.body.place}`.toLowerCase().includes(t)) : all;
  }, [all, q]);
  const picked = all?.find((r) => r.id === open), card = picked ?? all?.[0];

  return <div>
    <header class={picked ? 'hidden lg:block' : ''}>
      <h1 class="text-title text-ink text-balance">Your clients</h1>
      <p class="mt-2 max-w-prose text-lg text-ink-muted text-pretty">Type a client once: its name, who runs it, its trade and its books. Every tool then opens already filled with them.</p>
      <AccountStrip />
      <YourFirm />
      {!kept && <p role="status" data-testid="clients-not-kept" class="mt-3 max-w-prose rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">This browser keeps nothing for this site, so these clients last only while this page is open.</p>}
    </header>
    {gone && <p role="status" data-testid="clients-removed" class="mt-4 flex flex-wrap items-center gap-x-3 text-sm text-ink">
      <span class="[overflow-wrap:anywhere]">Removed {gone.name}.</span>
      <button type="button" data-testid="clients-undo" class={LINK_BUTTON} onClick={undo}>Undo</button></p>}
    {all && !all.length && <Empty add={() => setForm({ c: blankClient(), tried: false })} example={tryExample} />}
    {all && all.length > 0 && <div class="mt-6 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-x-12">
      <section aria-labelledby="clients-list-h" class={picked ? 'hidden lg:block' : ''}>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 id="clients-list-h" class="font-heading text-xl font-semibold text-ink">{all.length === 1 ? 'One client' : `${all.length} clients`}</h2>
          <button type="button" data-testid="clients-add" class={FILLED} onClick={() => setForm({ c: blankClient(), tried: false })}>Add a client</button>
        </div>
        {all.length > 10 && <label class="mt-4 block"><span class="sr-only">Find a client</span>
          <input type="search" data-testid="clients-find" class={INPUT} placeholder="Find a client" value={q} onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)} /></label>}
        <ul data-testid="clients-list" class="mt-4 divide-y divide-line border-y border-line lg:max-h-[70vh] lg:overflow-y-auto">
          {shown.map((r) => <li key={r.id}>
            <a href={`#${encodeURIComponent(r.id)}`} aria-current={card?.id === r.id ? 'true' : undefined}
              onClick={(e) => { e.preventDefault(); show(r.id); }}
              class="flex min-h-11 flex-col py-3 pr-2 text-left hover:bg-ink/6 aria-[current]:lg:bg-ink/6 lg:pl-3">
              <span class="font-medium text-ink [overflow-wrap:anywhere]">{r.body.name}{fictional(r.body)}</span>
              <span class="text-sm text-ink-muted [overflow-wrap:anywhere]">{[r.body.trade, r.body.place].filter(Boolean).join(' · ') || 'No trade or place yet'}</span>
              <span class="text-sm text-ink-muted">Changed {changedOn(r.updated)}</span>
            </a>
          </li>)}
          {!shown.length && <li class="py-3 text-ink-muted">No client by that name.</li>}
        </ul>
      </section>
      {card && <section aria-label={card.body.name} class={`min-w-0 ${picked ? '' : 'hidden lg:block'}`}>
        {picked && <button type="button" data-testid="clients-back" class={`${LINK_BUTTON} lg:hidden`} onClick={() => history.back()}>All clients</button>}
        <Card r={card} work={work.filter((p) => p.client === card.id)} acts={acts} edit={() => setForm({ id: card.id, c: { ...card.body }, tried: false })} remove={() => remove(card)} />
      </section>}
    </div>}
    {form && <ClientForm f={form} set={(c) => setForm({ ...form, c })} keep={keep} close={() => setForm(undefined)} />}
  </div>;
}

/** No client yet: the one thing to do, and the worked example's client drawn as its card would be. */
function Empty({ add, example }: { add: () => void; example: () => void }) {
  return <div data-testid="clients-empty" class="mt-8 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-x-12">
    <div>
      <p class="text-lg text-ink">No clients yet.</p>
      <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" data-testid="clients-add" class={FILLED} onClick={add}>Add a client</button>
        <button type="button" data-testid="clients-example" class={LINK_BUTTON} onClick={example}>Try the worked example’s client</button>
      </div>
    </div>
    <figure class="mt-8 lg:mt-0" aria-label="The worked example’s client, as its card shows">
      <div class="rounded-card bg-surface p-4 sm:p-6" inert>
        <Card r={{ id: 'example', kind: 'client', client: 'example', updated: '', version: 0, body: EXAMPLE_CLIENT }} preview />
      </div>
      <figcaption class={HINT}>The worked example’s client, fictional: what a client’s card holds.</figcaption>
    </figure>
  </div>;
}

/** One client: its facts, its books drawn, and the tools it opens in. */
function Card({ r, work = [], acts, edit, remove, preview }: { r: ClientRecord; work?: ProjectRecord[]; acts?: WorkActs; edit?: () => void; remove?: () => void; preview?: boolean }) {
  const c = r.body, bars = barsOf(c);
  const [sure, setSure] = useState(false);
  useEffect(() => setSure(false), [r.id]);
  // The eligibility works a person's income: a proprietor's own, or a partner's or a director's, opened from their row (SUBS2b).
  const role = ROLE[c.borrower], people = peopleOf(c).length > 0;
  const said = (t: ToolId) => (t === 'eligibility' && role && people ? `For one ${role.one} at a time: open it from their name above.` : keepYears(told(c, t)));
  const facts: [string, string | undefined][] = [['Who runs it', borrowerName(c.borrower)], ['What it does', c.trade], ['Where', c.place]];
  return <article data-testid={preview ? 'clients-preview' : 'client-card'}>
    <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <h2 class="min-w-0 font-heading text-2xl font-semibold text-ink [overflow-wrap:anywhere]">{c.name}{fictional(c)}</h2>
      {edit && <button type="button" data-testid="client-edit" class={BUTTON} onClick={edit}>Change<span class="sr-only"> {c.name}</span></button>}
    </div>
    <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-3">
      {facts.map(([k, v]) => <div key={k} class="min-w-0">
        <dt class="text-sm text-ink-muted">{k}</dt>
        <dd class={`[overflow-wrap:anywhere] ${v ? 'text-ink' : 'text-ink-muted'}`}>{v || 'Not given yet'}</dd>
      </div>)}
    </dl>
    <section class="mt-8" aria-labelledby={`books-${r.id}`}>
      <h3 id={`books-${r.id}`} class="font-medium text-ink">Its books</h3>
      {bars.length ? <BookChart bars={bars} /> : <p class={HINT}>No books yet. Read them once from the CA’s PDF or an Excel file, or type them, in the CMA data; then keep them in this card from there.</p>}
      {!preview && <p class="mt-2 text-sm"><a class={LINK_BUTTON} data-testid="client-books-cma" href={forClient('/cma/', r.id)}>{bars.length ? 'Add or change its books in the CMA data' : 'Read or type its books in the CMA data'}</a></p>}
    </section>
    {role && <People c={c} id={r.id} work={work} preview={preview} />}
    <section class="mt-8" aria-labelledby={`open-${r.id}`}>
      <h3 id={`open-${r.id}`} class="font-medium text-ink">Open it in</h3>
      <ul class="mt-3 grid gap-3 sm:grid-cols-2">
        {TOOLS.map((t) => { const go = latest(work, t.id); return <li key={t.id}>
          <a data-testid={`client-open-${t.id}`} href={preview ? undefined : forClient(t.href, r.id)} tabIndex={preview ? -1 : undefined}
            class="flex h-full min-h-11 flex-col rounded-card border border-line bg-canvas px-4 py-3 hover:border-ink">
            <span class="font-medium text-link underline underline-offset-4">{nameOf(t.href)}</span>
            <span class="mt-1 text-sm text-ink-muted">{said(t.id)}</span>
            {go && <span data-testid={`client-carries-${t.id}`} class="mt-1 text-sm text-ink [overflow-wrap:anywhere]">Carries on {go.body.name}</span>}
          </a>
        </li>; })}
      </ul>
    </section>
    {!preview && acts && <section class="mt-8" aria-labelledby={`work-${r.id}`}>
      <h3 id={`work-${r.id}`} class="font-medium text-ink">{work.length > 1 ? `Its work: ${work.length} kept` : 'Its work'}</h3>
      <Work client={r.id} projects={work} acts={acts} />
      <Papers client={r.id} name={c.name} work={work} />
    </section>}
    {remove && <div class="mt-8 border-t border-line pt-4 text-sm">
      {!sure ? <button type="button" data-testid="client-remove" class={LINK_BUTTON} onClick={() => setSure(true)}>Remove this client</button>
        : <p class="flex flex-wrap items-center gap-x-4 gap-y-2 text-ink">
          <span class="[overflow-wrap:anywhere]">Remove {c.name}, its books{work.length ? ' and the work kept for it' : ''} from this device?</span>
          <button type="button" data-testid="client-remove-yes" class={BUTTON} onClick={remove}>Remove</button>
          <button type="button" class={LINK_BUTTON} onClick={() => setSure(false)}>Keep it</button></p>}
    </div>}
  </article>;
}

/** The client's latest project in a tool (on the eligibility, for one person), the one the tool carries on. */
const latest = (work: ProjectRecord[], tool: ToolId, who?: string) => work.filter((p) => p.body.tool === tool && p.body.who === who).sort(newest)[0];

/**
 * A firm's partners or a company's directors, each with what comes over to the eligibility from their latest year in the
 * card: a bar on one scale for them all, read by the engine (`personIncomeOf`), and each figure beside it; a share of a
 * loss runs in the warning colour and stays behind. Nothing is added up here (CLAUDE.md 12). Each opens the loan eligibility
 * for them, where it is used: the figures it brings sit right above the link.
 */
function People({ c, id, work, preview }: { c: Client; id: string; work: ProjectRecord[]; preview?: boolean }) {
  const role = ROLE[c.borrower]!, ps = peopleOf(c).map((p) => ({ p, got: personIncome(c, p) }));
  const top = Math.max(1, ...ps.map((x) => x.got?.total ?? 0));
  return <section class="mt-8" aria-labelledby={`people-${id}`}>
    <h3 id={`people-${id}`} class="font-medium text-ink">{role.one === 'partner' ? 'Its partners' : 'Its directors'}</h3>
    {!ps.length ? <p class={HINT}>None yet. Add each {role.one} and their own income from the {role.of} with Change: the loan eligibility counts it for them, never the {role.of}’s profit.</p>
      : <ul data-testid="client-people" class="mt-3 space-y-4">
        {ps.map(({ p, got }) => <li key={p.id} class="min-w-0">
          <p class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
            <span class="font-medium text-ink [overflow-wrap:anywhere]">{p.name.trim()}{got && <span class="font-normal text-ink-muted">, {fyOf(got.year, 4)}</span>}</span>
            {got && got.total > 0 && <span class="figure whitespace-nowrap text-ink">{lakhCrore(got.total)} a year</span>}</p>
          {!got ? <p class="mt-1 text-sm text-ink-muted">No income typed yet.</p> : <>
            {got.total > 0 && <span aria-hidden="true" class="mt-1 block h-2.5 rounded-full bg-ink" style={{ width: `${Math.max(2, (got.total / top) * 70).toFixed(1)}%` }} />}
            <p class="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {[...got.brings, ...got.left].map((x) => <span key={x.kind} class="whitespace-nowrap">
                <span class="text-ink-muted">{x.amount < 0 && x.kind === 'share' ? 'Share of loss' : PERSON_LABELS[x.kind]} </span>
                <span class={`figure ${x.amount < 0 ? 'text-bad' : 'text-ink'}`}>{lakhCrore(Math.abs(x.amount))}</span></span>)}
            </p>
          </>}
          {(() => { const go = latest(work, 'eligibility', p.id); return <p class="mt-1 flex flex-wrap items-baseline gap-x-3 text-sm">
            <a data-testid="client-open-person" href={preview ? undefined : forClient('/eligibility/', id, p.id)} tabIndex={preview ? -1 : undefined}
              class="inline-flex min-h-11 items-center text-link underline underline-offset-4 [overflow-wrap:anywhere]">Loan eligibility for {p.name.trim()}</a>
            {go && <span data-testid="client-carries-eligibility" class="text-ink-muted [overflow-wrap:anywhere]">carries on {go.body.name}</span>}</p>; })()}
        </li>)}
      </ul>}
  </section>;
}

/** Sales and profit before tax a year, on one scale: a loss runs in the warning colour; a figure the books cannot give says so. */
function BookChart({ bars }: { bars: ReturnType<typeof barsOf> }) {
  const top = Math.max(1, ...bars.flatMap((b) => [b.sales ?? 0, Math.abs(b.pbt ?? 0)]));
  const row = (label: string, n: number | undefined, main: boolean, missing: string) => <div class="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
    <span class="text-sm text-ink-muted">{label}</span>
    {n === undefined ? <span class="text-sm text-ink-muted">{missing}</span>
      : <span class="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" class={`h-2.5 shrink rounded-full ${n < 0 ? 'bg-bad/70' : main ? 'bg-ink' : 'bg-ink/25'}`} style={{ width: `${Math.max(2, (Math.abs(n) / top) * 70).toFixed(1)}%` }} />
        <span class={`figure whitespace-nowrap text-sm ${n < 0 ? 'text-bad' : 'text-ink'}`}>{lakhCrore(n)}</span>
      </span>}
  </div>;
  return <ul data-testid="client-books" class="mt-3 space-y-4">
    {bars.map((b) => <li key={b.year}>
      <p class="text-sm font-medium text-ink whitespace-nowrap">{fyOf(b.year, 4)}</p>
      <div class="mt-1 space-y-1">
        {row('Sales', b.sales, false, 'Not typed')}
        {row(b.pbt !== undefined && b.pbt < 0 ? 'Loss before tax' : 'Profit before tax', b.pbt, true, 'Needs more of its books')}
      </div>
    </li>)}
  </ul>;
}

/** Add or change a client: four boxes, the name needed, in one sheet. */
function ClientForm({ f, set, keep, close }: { f: { id?: string; c: Client; tried: boolean }; set: (c: Client) => void; keep: () => void; close: () => void }) {
  const bad = f.tried ? clientProblems(f.c) : {};
  return <Sheet title={f.id ? 'Change the client' : 'Add a client'} testid="client-form" onClose={close}>
    <form noValidate onSubmit={(e) => { e.preventDefault(); keep(); }} class="grid gap-y-4">
      <TextField id="cl-name" label="Business’s name" value={f.c.name} onCommit={(name) => set({ ...f.c, name })} autoComplete="organization"
        said={bad.name} invalid={!!bad.name} hint="As on its papers." />
      <Choice name="cl-borrower" legend="Who runs it" options={BORROWER_CHOICES} value={f.c.borrower || undefined} columns onChange={(borrower) => set({ ...f.c, borrower })} />
      {ROLE[f.c.borrower] && <PeopleForm c={f.c} set={set} bad={bad} />}
      <TextField id="cl-trade" label="What it does" value={f.c.trade} onCommit={(trade) => set({ ...f.c, trade })} said={bad.trade} invalid={!!bad.trade} hint="In a few words: makes steel furniture." />
      <TextField id="cl-place" label="Where it works" value={f.c.place} onCommit={(place) => set({ ...f.c, place })} said={bad.place} invalid={!!bad.place} hint="A town, or the address on its papers." />
      <div class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" data-testid="client-keep" class={FILLED}>{f.id ? 'Keep the change' : 'Keep this client'}</button>
        <button type="button" class={LINK_BUTTON} onClick={close}>Cancel</button>
      </div>
    </form>
  </Sheet>;
}

/**
 * A firm's partners or a company's directors, each optional: a name and their own income from the business in the last
 * year ended, the kinds the eligibility counts for them. No PAN, date of birth or other ID: the name box refuses one.
 */
function PeopleForm({ c, set, bad }: { c: Client; set: (c: Client) => void; bad: ReturnType<typeof clientProblems> }) {
  const role = ROLE[c.borrower]!, kinds = kindsOf(c.borrower), y = String(personYear());
  // One blank row to start, kept once something is typed in it.
  const [spare] = useState(newPersonId);
  const rows: Person[] = c.people?.length ? c.people : [{ id: spare, name: '', income: {} }];
  const put = (p: Person) => set({ ...c, people: rows.some((x) => x.id === p.id) ? rows.map((x) => (x.id === p.id ? p : x)) : [...rows, p] });
  const Role = role.one.charAt(0).toUpperCase() + role.one.slice(1);
  return <fieldset class="grid gap-y-3" data-testid="client-people-form">
    <legend class="font-medium text-ink">{role.one === 'partner' ? 'Its partners' : 'Its directors'}, and each one’s own income in {fyOf(Number(y), 4)}</legend>
    <p class={HINT}>Optional. What the {role.of} pays each {role.one} comes over to the loan eligibility for them; the {role.of}’s own profit never does.</p>
    {rows.map((p, k) => <div key={p.id} class="grid gap-y-3 border-l-2 border-line pl-3 sm:grid-cols-2 sm:gap-x-4">
      <TextField id={`cl-p${k}-name`} class="sm:col-span-2" label={`${Role}’s name`} value={p.name} onCommit={(name) => put({ ...p, name })} autoComplete="off"
        said={bad[`p:${p.id}:name`]} invalid={!!bad[`p:${p.id}:name`]} />
      {kinds.map((kd) => { const t = p.income[y]?.[kd] ?? '', n = parseAmount(t), e = bad[`p:${p.id}:${kd}`];
        return <TextField key={kd} id={`cl-p${k}-${kd}`} label={kd === 'commission' ? 'Commission or share of profit' : PERSON_LABELS[kd]} unit="₹" value={t} invalid={!!e}
          said={e ?? (n !== undefined && t.trim() ? `${n < 0 ? 'A loss of ' : ''}${lakhCrore(Math.abs(n))} a year` : undefined)}
          hint={kd === 'share' ? 'A year; a share of a loss with a minus' : 'A year'}
          onCommit={(v) => put({ ...p, income: { ...p.income, [y]: { ...p.income[y], [kd]: v } } })} />; })}
      {(c.people?.length ?? 0) > 0 && <button type="button" class={`${LINK_BUTTON} justify-self-start sm:col-span-2`} data-testid="client-person-remove"
        onClick={() => set({ ...c, people: rows.filter((x) => x.id !== p.id) })}>Remove {p.name.trim() || `this ${role.one}`}</button>}
    </div>)}
    <button type="button" data-testid="client-person-add" class={`${BUTTON} justify-self-start`} onClick={() => set({ ...c, people: [...rows, { id: newPersonId(), name: '', income: {} }] })}>Add a {role.one}</button>
  </fieldset>;
}
