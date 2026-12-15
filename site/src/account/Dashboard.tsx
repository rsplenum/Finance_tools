/**
 * ACCT3: the account page, /account/, reached from Sign in, Sign up and Account in every page's header. Signed out: the
 * two doors, sign in and make an account, with what is kept and why shown before one is made (DPDP Rules 2025, rule 3);
 * the parts are the sheet's on Your clients (Account.tsx). Signed in: what the account holds, on one page: the plan and
 * when it ends, the documents made this month, the clients with their latest documents, the devices and passkeys, the
 * payments, a copy of everything, signing out and deleting the account. No sum is worked out here: prices are
 * engine/price.ts's, and a sum paid is the Worker's record of what Razorpay took.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { LOG_DAYS, accountsOpen } from '../../../engine/account';
import { PLAN_IDS, periodOf, planPriceOf, priceLine, rupeesOf, type PlanId } from '../../../engine/price';
import type { ToolId } from '../clients/books';
import { toolName } from '../clients/ForClient';
import { quietBackend, type ClientRecord, type PaperRecord } from '../clients/store';
import { download } from '../download';
import { BUTTON, FILLED, HINT, LINK, LINK_BUTTON } from '../fields';
import { gateOn, loadCheckout, paidPapers } from '../pay';
import { ADS_ON } from '../ads';
import { LIVE, READS_SAID } from '../prices';
import { addPasskey, deleteAccount, noteExport, removePasskey, shown, signOut, type Fresh, type MeShown } from './account';
import {
  ByCode, Confirm, InStep, KINDS, Kept, Mark, NO_PASSKEYS, PASSKEY_SAID, Staged, StepWarnings, dayOf, deps, leaving, mb, stageTitle, stepLine,
  useActs, useDoors, type Run, type Stage,
} from './Account';
import { AccountError } from './api';
import { clientLines, madeThisMonth } from './dashboard';
import { workspaceZip } from './export';
import { meStore, type Me } from './local';
import { passkeysHere } from './passkey';
import { buyPlan, forgetPlan, notePlan, type PlanHeld, type PlanUses } from './plan';
import { syncState, wake, type SyncState } from './run';

/** One frame deep: a panel white with a hairline, its blocks parted by a hairline and 32 px (docs/DESIGN.md, "Craft"). */
const PANEL = 'rounded-card border border-line bg-canvas px-4 py-6 sm:px-6';
const H2 = 'text-sub text-ink text-balance';
const H3 = 'font-medium text-ink';
const PART = 'mt-8 border-t border-line pt-8';
const LEAD = 'mt-2 max-w-prose text-lg text-ink-muted text-pretty';
/** The tools whose documents are paid one by one (pay.ts). */
const PAPER_TOOLS: ToolId[] = ['dscr', 'report', 'cma'];
/** The clients shown here; the rest are a tap away on Your clients. */
const CLIENTS_SHOWN = 6;

export function AccountPage() {
  const [open, setOpen] = useState<boolean>();
  const [me, setMe] = useState<Me | null>();
  const [sync, setSync] = useState<SyncState>(syncState());
  const read = async () => { const m = await (await meStore()).read(); setMe(m ?? null); return m; };
  // While the doors hold a stage (the recovery code shown once, a question asked), a sync elsewhere never swaps them for
  // the dashboard: the code would be gone for good. The stage's own end reads the account.
  const held = useRef(false);
  useEffect(() => {
    const here = accountsOpen(location.hostname);
    setOpen(here);
    if (!here) return;
    const told = (e: Event) => { setSync((e as CustomEvent<SyncState>).detail); if (!held.current) void read(); };
    addEventListener('account:sync', told);
    void read().then((m) => { if (m) wake(); });
    return () => removeEventListener('account:sync', told);
  }, []);
  return <div data-testid="account-page">
    <h1 class="text-title text-ink text-balance">Your account</h1>
    {open === false ? <p class={LEAD}>Accounts are not open here yet: your clients stay on this device.</p>
      : open === undefined || me === undefined ? <p class={LEAD} aria-busy="true">Reading…</p>
        : me ? <Dashboard me={me} sync={sync} gone={() => { forgetPlan(); void read(); }} />
          : <Doors done={() => void read()} hold={(on) => { held.current = on; }} />}
  </div>;
}

/** Signed out: the two doors, side by side with what an account does; the header's Sign in and Sign up land on each. */
function Doors({ done, hold }: { done: () => void; hold: (on: boolean) => void }) {
  const { busy, run, error } = useActs();
  const [stage, setStage] = useState<Stage>({ at: 'start' });
  useEffect(() => { hold(stage.at !== 'start'); return () => hold(false); }, [stage.at]);
  const { make, enter, byCode } = useDoors(run, setStage, done);
  const here = passkeysHere();
  useEffect(() => {
    // The header's links say which door (#in, #new): shown where the eye is, once drawn, and again on a tap while here.
    const go = () => {
      const el = /^#(in|new)$/.test(location.hash) ? document.getElementById(location.hash.slice(1)) : null, r = el?.getBoundingClientRect();
      if (el && r && (r.top < 0 || r.top > innerHeight * 0.6)) el.scrollIntoView({ block: 'start' });
    };
    go();
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  const back = stage.at === 'needs' ? leaving(stage, () => { setStage({ at: 'start' }); done(); }) : undefined;
  return <>
    <p class={LEAD}>Your clients, their projects and documents, on every device you use, encrypted on each one. No password and no email: your phone’s or computer’s own lock signs you in.</p>
    <div class="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-x-12">
      <div data-testid="account-doors" class={`${PANEL} lg:col-span-5 lg:col-start-8 lg:row-start-1`}>
        {stage.at === 'start' ? <>
          <section id="in" aria-labelledby="account-in-h" class="scroll-mt-24">
            <h2 id="account-in-h" class={H2}>Sign in</h2>
            <p class="mt-1 text-sm text-ink-muted text-pretty">With the passkey you made your account with, on this device or on your phone.</p>
            <div class="mt-4 grid gap-3">
              {here && <div><button type="button" data-testid="account-signin" class={FILLED} disabled={!!busy} onClick={enter}>{busy === 'in' ? 'Signing in…' : 'Sign in with your passkey'}</button></div>}
              <ByCode busy={busy} go={byCode} />
            </div>
          </section>
          <section id="new" aria-labelledby="account-new-h" class={`${PART} scroll-mt-24`}>
            <h2 id="account-new-h" class={H2}>New here? Create an account</h2>
            <p class="mt-1 text-sm text-ink-muted text-pretty">One touch of your passkey, then a recovery code to keep, in case every passkey is lost.</p>
            <Kept class="mt-4" />
            {here ? <div class="mt-6"><button type="button" data-testid="account-make" class={FILLED} disabled={!!busy} onClick={make}>{busy === 'make' ? 'Creating your account…' : 'Create an account with a passkey'}</button></div>
              : <p data-testid="account-no-passkeys" class="mt-6 text-sm text-ink text-pretty">{NO_PASSKEYS}</p>}
            <p class={HINT}>{PASSKEY_SAID}</p>
          </section>
        </> : <section aria-labelledby="account-stage-h">
          <h2 id="account-stage-h" class={H2}>{stageTitle(stage)}</h2>
          <div class="mt-4"><Staged stage={stage} busy={busy} run={run} close={() => { setStage({ at: 'start' }); done(); }} /></div>
          {back && <div class="mt-3"><button type="button" data-testid="account-needs-later" class={LINK_BUTTON} onClick={back}>Not now: sign out</button></div>}
        </section>}
        {error}
      </div>
      <div class="lg:col-span-7 lg:col-start-1 lg:row-start-1">
        <InStep />
        <h2 class={`${H2} mt-8`}>Once you are in, this page holds</h2>
        <ul data-testid="account-holds" class="mt-4 grid max-w-prose gap-3 text-ink sm:grid-cols-2 sm:gap-x-8">
          {['Your plan, and when it ends', 'The documents made this month', 'Your clients, each with its latest document', 'The devices signed in, and their passkeys',
            'Your payments', 'A copy of everything, or the account deleted'].map((t) => <li key={t} class="flex items-start gap-3">
            <svg aria-hidden="true" viewBox="0 0 20 20" class="mt-0.5 size-5 shrink-0 text-accent" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 10.5 3.2 3L15 7" /></svg>
            <span class="text-pretty">{t}</span></li>)}
        </ul>
      </div>
    </div>
  </>;
}

type Pending = { key: string; what: string; act: (f: Fresh) => Promise<void> };

/** Signed in: what the account holds, the work first (plan, clients), then the account's own keeping (devices, payments, data). */
function Dashboard({ me, sync, gone }: { me: Me; sync: SyncState; gone: () => void }) {
  const { busy, run, error } = useActs();
  const [info, setInfo] = useState<MeShown>();
  const [failed, setFailed] = useState(false);
  const [work, setWork] = useState<{ clients: ClientRecord[]; papers: PaperRecord[] }>();
  const load = async () => { const i = await shown(await deps()); setInfo(i); setFailed(false); if (i.plan !== undefined) notePlan(me.account, i.plan); };
  useEffect(() => { void load().catch(() => setFailed(true)); }, [sync.at]);
  useEffect(() => {
    let live = true;
    const read = async () => {
      const b = await quietBackend(), [clients, papers] = await Promise.all([b.all('client'), b.all('paper')]);
      if (live) setWork({ clients: clients as ClientRecord[], papers: papers as PaperRecord[] });
    };
    void read();
    addEventListener('workspace:changed', read);
    return () => { live = false; removeEventListener('workspace:changed', read); };
  }, [sync.at]);
  return <>
    <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
      <p data-testid="account-line" role="status" class="flex min-w-0 items-center gap-2 text-lg text-ink-muted text-pretty"><Mark on />{stepLine(sync)}</p>
      <button type="button" data-testid="account-sync" class={LINK_BUTTON} onClick={() => wake()}>Sync now</button>
    </div>
    <div class="mt-3 grid max-w-2xl gap-2"><StepWarnings sync={sync} /></div>
    {failed && !info && <p role="status" class="mt-3 text-sm text-ink-muted">Not reached just now: what this device holds is below, the rest once back online.</p>}
    <div class="mt-8 grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
      <div class="grid gap-6 lg:col-span-7">
        <PlanPanel held={info?.plan ?? undefined} uses={info?.uses} read={!!info} made={work ? madeThisMonth(work.papers) : undefined} busy={busy} run={run} reload={load} />
        <ClientsPanel work={work} />
        <Payments info={info} />
      </div>
      <div class="grid gap-6 lg:col-span-5">
        <Devices info={info} busy={busy} run={run} reload={load} gone={gone} />
        <YourData me={me} info={info} busy={busy} run={run} gone={gone} />
      </div>
    </div>
    {error}
  </>;
}

/** D-BIZ-39: Renew shows in a plan's last days, the file's `remind` (30 for a yearly plan, 7 for Monthly, SUBS11). */
const DAY = 86_400_000;

/**
 * SUBS8, moved here from the sheet: the plan. Held: until when, the month's documents and AI reads (a bar only for the
 * reads, which are capped, SUBS1), what it opens, and Renew in its last 30 days. None: the documents kept this month, and
 * the two plans with their prices, to buy while payments are on (`?pay=on` on a preview, or live).
 */
function PlanPanel({ held, uses, read, made, busy, run, reload }: { held?: PlanHeld; uses?: PlanUses; read: boolean; made?: number; busy?: string; run: Run; reload: () => Promise<void> }) {
  const [bought, setBought] = useState<string>();
  const can = gateOn(), now = Date.now();
  const buy = (id: PlanId) => run(`plan-${id}`, async () => { if (await buyPlan(id, loadCheckout)) { setBought(planPriceOf(id)?.what); await reload(); } });
  const reads = held && uses ? Math.min(uses.read, held.reads) : 0, share = held ? reads / held.reads : 0;
  const renew = held && planPriceOf(held.plan), byPass = renew && renew.readsBy === 'pass';
  const papers = held ? uses?.paper : made;
  return <section aria-labelledby="account-plan-h" data-testid="account-plan" class={PANEL}>
    <h2 id="account-plan-h" class={H2}>{held ? `Your ${held.what} plan` : read ? 'No plan yet' : 'Your plan'}</h2>
    {held ? <p data-testid="account-plan-until" class="mt-1 text-ink">Until {dayOf(held.until)}</p>
      : read && <p class="mt-1 text-ink-muted text-pretty">{LIVE ? 'Each document’s final copy is paid on its own; a plan opens them all for 30 days or a year.' : 'Every download is free today. Once paid downloads start, a plan opens every document for 30 days or a year.'}</p>}
    <dl class={`mt-6 grid gap-x-8 gap-y-4 ${held && uses ? 'grid-cols-2' : ''}`}>
      <div>
        <dt class="text-sm text-ink-muted">{held ? `Documents made ${byPass ? 'in these 30 days' : 'this month'}` : 'Documents kept for your clients this month'}</dt>
        <dd data-testid="account-plan-papers" class="mt-1 text-title font-semibold tabular-nums text-ink">{papers ?? '…'}</dd>
      </div>
      {held && uses && <div>
        <dt class="text-sm text-ink-muted">AI reads {byPass ? 'in these 30 days' : 'this month'}{held.people > 1 ? ', shared by the one account' : ''}</dt>
        <dd data-testid="account-plan-reads" class="mt-1 text-title font-semibold tabular-nums text-ink">{reads} <span class="text-base font-normal text-ink-muted">of {held.reads}</span></dd>
        <dd class="mt-2 h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
          <div class={`h-full rounded-full ${share >= 1 ? 'bg-bad' : 'bg-accent'}`} style={{ width: `${Math.max(share * 100, reads ? 1.5 : 0)}%` }} /></dd>
      </div>}
    </dl>
    {held ? <>
      <p class={`${HINT} mt-4 text-pretty`}>Every document’s PDF, Excel, Word and Print on the devices signed in here, without “Made with Arthaganit”{ADS_ON ? ', and no adverts' : ''}.{uses ? (byPass ? ' AI reads start again with the next 30 days paid for.' : ' AI reads start again on the 1st.') : ''}</p>
      {can && renew && held.until - now < renew.remind * DAY && <div class="mt-4"><button type="button" data-testid="account-plan-renew" class={FILLED} disabled={!!busy} onClick={buy(renew.plan)}>
        {busy === `plan-${renew.plan}` ? 'Opening the payment…' : `Renew, ${priceLine(renew)} ${periodOf(renew)}`}</button></div>}
    </> : read && <div class={PART}>
      <h3 class={H3}>A plan for 30 days or a year</h3>
      <ul data-testid="account-plans" class="mt-2 divide-y divide-line border-y border-line">
        {PLAN_IDS.map((id) => { const p = planPriceOf(id); return p && <li key={id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
          <span class="min-w-0"><span class="text-ink">{p.what}</span> <span class="text-sm text-ink-muted">· {p.for} · {priceLine(p)} {periodOf(p)}</span></span>
          {can && <button type="button" data-testid={`account-plan-buy-${id}`} class={LINK_BUTTON} disabled={!!busy} onClick={buy(id)}>
            {busy === `plan-${id}` ? 'Opening…' : <>Buy<span class="sr-only"> {p.what}</span></>}</button>}
        </li>; })}
      </ul>
      <p class={`${HINT} text-pretty`}>Every document’s final copy without a payment each, and no “Made with Arthaganit”{ADS_ON ? ' and no adverts' : ''}. AI reads: {READS_SAID}. Paid once for its days; nothing renews by itself.</p>
      {!can && <a class={LINK} href="/pricing/">See the prices</a>}
    </div>}
    {bought && <p role="status" class={HINT}>Paid: your {bought} plan is on. Razorpay emails you the receipt.</p>}
  </section>;
}

/** The clients, the most recently busy first, each with its latest document; all of them on Your clients. */
function ClientsPanel({ work }: { work?: { clients: ClientRecord[]; papers: PaperRecord[] } }) {
  const lines = work && clientLines(work.clients, work.papers);
  return <section aria-labelledby="account-clients-h" data-testid="account-clients" class={PANEL}>
    <div class="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 id="account-clients-h" class={H2}>Your clients</h2>
      {!!lines?.length && <a data-testid="account-clients-all" href="/clients/" class={LINK}>{lines.length > CLIENTS_SHOWN ? `All ${lines.length} clients` : 'Open Your clients'}</a>}
    </div>
    {!lines ? <p class={HINT}>Reading…</p>
      : !lines.length ? <>
        <p class="mt-1 text-ink-muted text-pretty">None yet. A client keeps its books and every document made for it, synced on all your devices.</p>
        <div class="mt-4"><a href="/clients/" class={`${FILLED} no-underline`}>Add your first client</a></div>
      </> : <ul data-testid="account-client-list" class="mt-4 divide-y divide-line border-y border-line">
        {lines.slice(0, CLIENTS_SHOWN).map((c) => <li key={c.id} class="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
          <div class="min-w-0">
            <a href={`/clients/#${c.id}`} class="font-medium text-link underline underline-offset-4 [overflow-wrap:anywhere]">{c.name}</a>
            {c.sample && <span class="text-sm text-ink-muted"> · sample</span>}
            {(c.trade || c.place) && <p class="text-sm text-ink-muted [overflow-wrap:anywhere]">{[c.trade, c.place].filter(Boolean).join(' · ')}</p>}
          </div>
          {c.latest && <p data-testid="account-client-latest" class="text-sm text-ink-muted sm:text-right"><span class="text-ink">{toolName(c.latest.tool)}</span>, {dayOf(Date.parse(c.latest.at))}</p>}
        </li>)}
      </ul>}
  </section>;
}

/** The devices signed in and the passkeys (ACCT2): each device can be signed out, each passkey removed but the last. */
function Devices({ info, busy, run, reload, gone }: { info?: MeShown; busy?: string; run: Run; reload: () => Promise<void>; gone: () => void }) {
  const [added, setAdded] = useState<boolean>();
  const [ask, setAsk] = useState<Pending>();
  const ids = (info?.passkeys ?? []).map((k) => k.id);
  const confirm = (key: string) => ask?.key === key && <Confirm what={ask.what} passkeys={ids} busy={busy} cancel={() => setAsk(undefined)}
    act={(f) => run(key, async () => { await ask.act(f); setAsk(undefined); })} />;
  return <section aria-labelledby="account-devices-h" class={PANEL}>
    <h2 id="account-devices-h" class={H2}>Devices and passkeys</h2>
    {info && <p class="mt-1 text-sm text-ink-muted">Account made {dayOf(info.created)}.</p>}
    <h3 class={`${H3} mt-6`}>Signed in on</h3>
    <ul data-testid="account-devices" class="mt-2 divide-y divide-line border-y border-line">
      {(info?.devices ?? []).map((d) => <li key={d.id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
        <span class="min-w-0"><span class="text-ink">{d.label}</span> <span class="text-sm text-ink-muted">{d.me ? '· this device' : `· last used ${dayOf(d.seen)}`}</span></span>
        {!d.me && <button type="button" data-testid="account-device-out" class={LINK_BUTTON} disabled={!!busy} onClick={() => setAsk({ key: `out-${d.id}`, what: `to sign out ${d.label}`, act: async (f) => { await signOut(await deps(), d.id, f); await reload(); } })}>
          Sign out<span class="sr-only"> {d.label}</span></button>}
        {!d.me && <div class="w-full">{confirm(`out-${d.id}`)}</div>}
      </li>)}
      {!info && <li class="py-2 text-sm text-ink-muted">Reading…</li>}
    </ul>
    <p class={`${HINT} text-pretty`}>Lost a device? Sign it out here: it keeps what it held, but takes nothing new.</p>
    <div class={PART}>
      <h3 class={H3}>{info ? (info.passkeys.length === 1 ? 'One passkey' : `${info.passkeys.length} passkeys`) : 'Passkeys'}</h3>
      <ul data-testid="account-passkeys" class="mt-2 divide-y divide-line border-y border-line">
        {(info?.passkeys ?? []).map((k) => <li key={k.id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
          <span class="min-w-0"><span class="text-ink">{k.label}</span> <span class="text-sm text-ink-muted">{k.here ? '· signed in this device' : `· added ${dayOf(k.created)}`}</span></span>
          {ids.length > 1 && <button type="button" data-testid="account-passkey-remove" class={LINK_BUTTON} disabled={!!busy}
            onClick={() => setAsk({ key: `pk-${k.id}`, what: `to remove the passkey on ${k.label}; every device it signed in is signed out`,
              act: async (f) => { const r = await removePasskey(await deps(), k.id, f); if (r.here) gone(); else await reload(); } })}>
            Remove<span class="sr-only"> the passkey on {k.label}</span></button>}
          <div class="w-full">{confirm(`pk-${k.id}`)}</div>
        </li>)}
      </ul>
      {passkeysHere() && <div class="mt-4"><button type="button" data-testid="account-add-passkey" class={BUTTON} disabled={!!busy}
        onClick={run('passkey', async () => {
          // A device signed in a while ago shows it is you first (ACCT2b); one just signed in is not asked again.
          try { setAdded((await addPasskey(await deps())).unlocks); await reload(); } catch (e) {
            if (!(e instanceof AccountError && e.status === 403 && /confirm/.test(e.message))) throw e;
            setAsk({ key: 'add', what: 'to add a passkey on this device', act: async (f) => { setAdded((await addPasskey(await deps(), f)).unlocks); await reload(); } });
          }
        })}>{busy === 'passkey' ? 'Adding…' : 'Add a passkey on this device'}</button></div>}
      {confirm('add')}
      {added !== undefined && <p role="status" class={HINT}>{added ? 'Added: it signs you in and opens your clients.' : 'Added: it signs you in; on a new device, the recovery code opens your clients once.'}</p>}
      <p class={`${HINT} text-pretty`}>Add one on each device you use, so a lost phone never locks you out. Lost one? Remove it: the devices it signed in are signed out.</p>
    </div>
  </section>;
}

/** What was paid: each plan with the sum Razorpay took and the day; the year's end is the plan's, said once above it. A
 * renewal bought early starts when the last year ends, so its first day shows only where it differs from the day paid. */
function Payments({ info }: { info?: MeShown }) {
  const passes = PAPER_TOOLS.flatMap((tool) => paidPapers(tool).map((p) => ({ ...p, tool })));
  // Before the Worker lists payments, the plan held still shows, without its sum.
  const plans = info?.payments ?? (info?.plan ? [{ payment: 'held', what: info.plan.what, plan: info.plan.plan } as const] : []);
  return <section aria-labelledby="account-pay-h" data-testid="account-payments" class={PANEL}>
    <h2 id="account-pay-h" class={H2}>Payments</h2>
    {!info ? <p class={HINT}>Reading…</p> : !plans.length && !passes.length ? <p class="mt-1 text-ink-muted">None yet.</p> : <>
      {plans.length > 0 && <ul data-testid="account-payment-list" class="mt-4 divide-y divide-line border-y border-line">
        {plans.map((p) => <li key={p.payment} class="py-3">
          <p class="flex flex-wrap items-baseline justify-between gap-x-3"><span class="text-ink">{p.what} plan{((x) => (x ? `, ${periodOf(x)}` : ''))(planPriceOf(p.plan))}</span>
            {'paise' in p && <span class="font-medium tabular-nums text-ink">₹{rupeesOf(p.paise)}</span>}</p>
          {'paid' in p && <p class="text-sm text-ink-muted">Paid {dayOf(p.paid)}{dayOf(p.start) !== dayOf(p.paid) && `, from ${dayOf(p.start)}`}</p>}
        </li>)}
      </ul>}
      {passes.length > 0 && <div class={plans.length ? 'mt-6' : 'mt-4'}>
        <h3 class={H3}>Paid one by one, on this device</h3>
        <p class="text-sm text-ink-muted">Each open until the date beside it.</p>
        <ul data-testid="account-passes" class="mt-2 divide-y divide-line border-y border-line">
          {passes.map((p) => <li key={`${p.tool}-${p.paper}-${p.level ?? ''}`} class="flex flex-wrap items-baseline justify-between gap-x-3 py-3">
            <span class="min-w-0 text-ink [overflow-wrap:anywhere]">{toolName(p.tool)} for {p.name}</span>
            <span class="text-sm tabular-nums text-ink-muted">{dayOf(p.until)}</span>
          </li>)}
        </ul>
      </div>}
    </>}
    <p class={`${HINT} mt-4 text-pretty`}>Razorpay emails the receipt as you pay.</p>
  </section>;
}

/** The space used, a copy of everything, signing out here, and deleting the account (after a fresh touch, ACCT2). */
function YourData({ me, info, busy, run, gone }: { me: Me; info?: MeShown; busy?: string; run: Run; gone: () => void }) {
  const [sure, setSure] = useState(false);
  const [ask, setAsk] = useState<Pending>();
  const bytes = info?.bytes ?? me.bytes ?? 0, cap = info?.cap ?? me.cap ?? 0, share = cap ? Math.min(1, bytes / cap) : 0;
  const everything = run('zip', async () => {
    const b = await quietBackend(), rs = (await Promise.all(KINDS.map((k) => b.all(k)))).flat(), d = new Date();
    download(workspaceZip(rs, d), `Arthaganit workspace ${d.toISOString().slice(0, 10)}.zip`, 'application/zip');
    void noteExport(await deps());
  });
  return <section aria-labelledby="account-data-h" class={PANEL}>
    <h2 id="account-data-h" class={H2}>Your data</h2>
    <h3 class={`${H3} mt-6`}>Space used</h3>
    <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10" role="img" aria-label={cap ? `${mb(bytes)} of ${mb(cap)} used` : 'Not known yet'}>
      <div class={`h-full rounded-full ${share > 0.9 ? 'bg-bad' : 'bg-accent'}`} style={{ width: `${Math.max(share * 100, bytes ? 1.5 : 0)}%` }} /></div>
    <p data-testid="account-space" class={HINT}>{cap ? `${mb(bytes)} of ${mb(cap)} used, all encrypted.` : 'Shown after the first sync.'}</p>
    <div class={PART}>
      <h3 class={H3}>A copy of everything</h3>
      <div class="mt-2"><button type="button" data-testid="account-everything" class={BUTTON} disabled={!!busy} onClick={everything}>Download everything</button></div>
      <p class={`${HINT} text-pretty`}>One zip: a folder for each client, each project with its versions and its latest PDF. Not encrypted: this copy is yours.</p>
    </div>
    <div class={PART}>
      <h3 class="sr-only">Sign out or delete</h3>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="button" data-testid="account-signout" class={BUTTON} disabled={!!busy} onClick={run('out', async () => { await signOut(await deps()); gone(); })}>Sign out of this device</button>
        {!sure && <button type="button" data-testid="account-delete" class={`${LINK_BUTTON} text-bad`} onClick={() => setSure(true)}>Delete my account</button>}
      </div>
      <p class={HINT}>Signing out keeps your clients on this device.</p>
      {sure && <div data-testid="account-delete-sure" class="mt-4 rounded-card border border-bad/40 px-4 py-3">
        <p class="text-sm text-ink text-pretty">Delete everything we hold, at once? A plan ends with the account and is not refunded. We keep only the bare log lines, each for {LOG_DAYS} days from its own event, and Cloudflare’s encrypted backups lapse within 30 days. Each device keeps its own copy, but stops syncing. This cannot be undone.</p>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" data-testid="account-delete-go" class="inline-flex min-h-11 items-center justify-center rounded-full bg-bad px-5 text-sm font-medium text-canvas hover:bg-bad/85" disabled={!!busy}
            onClick={() => setAsk({ key: 'delete', what: 'to delete the account for good', act: async (f) => { await deleteAccount(await deps(), f); gone(); } })}>{busy === 'delete' ? 'Deleting…' : 'Delete for good'}</button>
          <button type="button" data-testid="account-delete-no" class={LINK_BUTTON} onClick={() => { setSure(false); setAsk(undefined); }}>Keep it</button>
        </div>
        {ask?.key === 'delete' && <Confirm what={ask.what} passkeys={(info?.passkeys ?? []).map((k) => k.id)} busy={busy} cancel={() => setAsk(undefined)}
          act={(f) => run('delete', async () => { await ask.act(f); setAsk(undefined); })} />}
      </div>}
    </div>
  </section>;
}
