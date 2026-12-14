/**
 * The account on Your clients (SUBS7): one line saying where the clients are kept, and one sheet for the rest. Signed out,
 * the line says "on this device only" and offers to keep them on every device; the sheet draws what an account does
 * (devices in step, the workspace sealed on each) and says, item by item, what is kept and why (DPDP Rules 2025, rule 3),
 * then makes the account with a passkey, signs in with one, or with the recovery code. Signed in, the line says how far
 * it is in step, and the sheet shows the space used, the devices (each can be signed out), a passkey to add here, every
 * record in one zip, signing out here, and deleting the account. Open only where accounts are (engine/data/accounts.json).
 * ACCT2: each passkey with Remove (never the last); removing one, signing another device out and deleting the account ask
 * a fresh touch first (`Confirm`); a workspace last tied to another account asks before it is mixed (`Mix`).
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { accountsOpen } from '../../../engine/account';
import { quietBackend, type RecordKind } from '../clients/store';
import { download } from '../download';
import { BUTTON, FILLED, HINT, INPUT, LABEL, LINK, LINK_BUTTON } from '../fields';
import { Sheet } from '../worked/Sheet';
import { Stopped, addPasskey, deleteAccount, makeAccount, noteExport, recover, removePasskey, shown, signIn, signOut, type Deps, type Fresh, type MeShown } from './account';
import { AccountError, post } from './api';
import { workspaceZip } from './export';
import { meStore, type Me } from './local';
import { makePasskey, passkeysHere, usePasskey } from './passkey';
import { syncState, wake, type SyncState } from './run';
import { readRecoveryCode } from './seal';
import { buyPlan, forgetPlan, notePlan, type PlanHeld, type PlanUses } from './plan';
import { gateOn, loadCheckout } from '../pay';
import { PLAN_IDS, planPriceOf, priceLine, type PlanId } from '../../../engine/price';

const KINDS: RecordKind[] = ['client', 'project', 'paper', 'firm', 'file'];
type Mixing = NonNullable<Deps['mix']>;
const deps = async (mix?: Mixing): Promise<Deps> => ({ post, me: await meStore(), make: makePasskey, use: usePasskey, records: await quietBackend(), mix });
const timeOf = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
const dayOf = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const mb = (b: number) => (b < 50_000 ? 'Under 0.1 MB' : `${(b / 1e6).toFixed(b < 10e6 ? 1 : 0)} MB`);
/** What went wrong, in the person's words: a passkey refused or put away, the network, or the server's own word. */
function said(e: unknown): string {
  if (e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return 'The passkey was not used. Try again when you are ready.';
  if (e instanceof DOMException && e.name === 'InvalidStateError') return 'This device already has a passkey for this account.';
  if (e instanceof AccountError) {
    if (e.status === 0) return 'Not reached: check the connection and try again.';
    if (e.status === 401) return /code/.test(e.message) ? 'That code does not open this account. Check each group of five.' : 'That did not sign in. Try again, or use your recovery code.';
    if (e.status === 413) return 'Your account is full.';
    if (e.status === 429) return /^too many/.test(e.message) ? 'Too many tries at once. Wait a minute and try again.' : e.message;
    if (e.status === 403 && /confirm/.test(e.message)) return 'Confirm with your passkey or your recovery code first.';
    if (e.status === 409 && /last passkey/.test(e.message)) return 'Your last passkey stays: add another first.';
    if (e.status === 503) return /^[A-Z]/.test(e.message) ? e.message : 'Accounts are not set up here yet.';
  }
  return e instanceof Error && e.message ? e.message : 'That did not work. Try again.';
}

type Mixed = Awaited<ReturnType<Mixing>>;
type Stage = { at: 'start' } | { at: 'code'; code: string; unlocks: boolean } | { at: 'needs'; open: (code: string) => Promise<void>; leave?: () => Promise<void> } | { at: 'in' }
  | { at: 'mix'; clients: number; answer: (a: Mixed) => void };

/** The line under Your clients, and the sheet it opens. Nothing where accounts are not open yet. */
export function AccountStrip() {
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me | null>();
  const [sync, setSync] = useState<SyncState>(syncState());
  const [sheet, setSheet] = useState<Stage>();
  useEffect(() => {
    if (!accountsOpen(location.hostname)) return;
    setOpen(true);
    let live = true;
    const read = async () => { const m = await (await meStore()).read(); if (live) setMe(m ?? null); return m; };
    const told = (e: Event) => { setSync((e as CustomEvent<SyncState>).detail); void read(); };
    addEventListener('account:sync', told);
    void read().then((m) => { if (m) wake(); });
    return () => { live = false; removeEventListener('account:sync', told); };
  }, []);
  if (!open || me === undefined) return <p class={HINT}>Kept in this browser on this device only; nothing is sent to us.</p>;
  const signedIn = !!me;
  const left = [...(sync.round?.large ?? []), ...(sync.round?.full ?? [])].length, held = sync.round?.held.length ?? 0;
  const line = !signedIn ? 'On this device only, in this browser.'
    : sync.state === 'syncing' ? 'Keeping in step…'
      : sync.state === 'offline' ? 'Offline: kept here, and sent once back online.'
        : sync.state === 'error' ? 'Not in step just now: kept here, tried again soon.'
          : `On all your devices, sealed${sync.at ? ` · in step at ${timeOf(sync.at)}` : ''}.`;
  return <div data-testid="account" class="mt-3 flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2">
    <p data-testid="account-line" role="status" class="flex min-w-0 items-center gap-2 text-sm text-ink-muted">
      <Mark on={signedIn} />{line}</p>
    <button type="button" data-testid="account-open" class={signedIn ? LINK_BUTTON : BUTTON} onClick={() => setSheet(signedIn ? { at: 'in' } : { at: 'start' })}>
      {signedIn ? 'Your account' : 'Keep them on all your devices'}</button>
    {signedIn && left > 0 && <p data-testid="account-left" class="w-full rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">
      {sync.round?.full.length ? 'Your account is full: what you add now stays on this device only, until you make room.'
        : `${left === 1 ? 'One document is' : `${left} documents are`} too large to send: ${left === 1 ? 'it stays' : 'they stay'} on this device; ${left === 1 ? 'its answers travel' : 'their answers travel'}, so another device makes the document again.`}</p>}
    {signedIn && held > 0 && <p data-testid='account-held' class="w-full rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">
      {sync.round?.paused ? 'Accounts are paused: your work is safe on this device, and goes up once they are back.'
        : 'Our storage is full just now: what you add stays on this device, and goes up once there is room.'}</p>}
    {sheet && <AccountSheet stage={sheet} go={setSheet} me={me} sync={sync} close={() => { setSheet(undefined); void (async () => setMe((await (await meStore()).read()) ?? null))(); }} />}
  </div>;
}

/** A small mark: a lock on a cloud when in step, a lone device when not. */
function Mark({ on }: { on: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" class={`size-5 shrink-0 ${on ? 'text-accent' : 'text-ink-muted'}`} fill="none" stroke="currentColor" stroke-width="1.5">
    {on ? <><path d="M5.5 15.5h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6-1A4 4 0 0 0 5.5 15.5Z" /><rect x="8" y="10" width="4" height="3.4" rx=".6" /><path d="M8.8 10V9a1.2 1.2 0 0 1 2.4 0v1" /></>
      : <><rect x="6" y="2.5" width="8" height="15" rx="1.6" /><path d="M9 15h2" /></>}
  </svg>;
}

/** Two devices of one person, the workspace sealed between them: what an account does, at a glance. */
function InStep() {
  return <svg data-testid="account-picture" viewBox="0 0 320 120" role="img" aria-label="Your phone and your laptop hold the same clients; between them they travel sealed, so only your devices can read them."
    class="block h-auto w-full max-w-md text-ink" fill="none" stroke="currentColor" stroke-width="1.6">
    <rect x="22" y="22" width="44" height="78" rx="7" class="fill-surface" />
    <path d="M38 92h12" />
    {[34, 46, 58].map((y) => <rect key={y} x="30" y={y} width="28" height="7" rx="2" class="fill-ink/10" stroke="none" />)}
    <rect x="214" y="26" width="84" height="56" rx="5" class="fill-surface" />
    <path d="M200 90h112l-6 8H206Z" class="fill-surface" />
    {[36, 48, 60].map((y) => <rect key={y} x="224" y={y} width="64" height="7" rx="2" class="fill-ink/10" stroke="none" />)}
    <path d="M78 52c40-26 82-26 124 0M202 70c-42 26-84 26-124 0" stroke-dasharray="4 5" class="text-ink-muted" />
    <path d="M196 47l7 5-8 3M84 75l-7-5 8-3" class="text-ink-muted" />
    <g class="text-accent">
      <rect x="126" y="50" width="28" height="22" rx="4" class="fill-canvas" />
      <path d="M132 50v-6a8 8 0 0 1 16 0v6" />
      <circle cx="140" cy="60" r="2.4" fill="currentColor" stroke="none" /><path d="M140 62v4" />
    </g>
  </svg>;
}

function AccountSheet({ stage, go, me, sync, close }: { stage: Stage; go: (s: Stage) => void; me: Me | null; sync: SyncState; close: () => void }) {
  const [busy, setBusy] = useState<string>();
  const [err, setErr] = useState<string>();
  // A refusal shows where the eye is: on a phone the sheet's end is below the button just tapped (ACCT2b walk), with room
  // under it, as it sat on the sheet's rounded edge (ACCT2c walk).
  const refusal = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (err) refusal.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [err]);
  const run = (what: string, f: () => Promise<void>) => async () => {
    setBusy(what); setErr(undefined);
    try { await f(); } catch (e) { if (!(e instanceof Stopped)) setErr(said(e)); } finally { setBusy(undefined); }
  };
  const title = stage.at === 'code' ? 'Your recovery code' : stage.at === 'needs' ? 'One more step on this device' : stage.at === 'in' ? 'Your account'
    : stage.at === 'mix' ? 'Clients from another account' : 'Your clients on all your devices';
  // Closing leaves nothing half done: the code shown is kept, a sign-in left without its code is signed out, a question unanswered stops.
  const shut = stage.at === 'code' ? () => { wake(); close(); } : stage.at === 'needs' ? () => { void stage.leave?.(); close(); }
    : stage.at === 'mix' ? () => { stage.answer('stop'); close(); } : close;
  return <Sheet title={title} testid="account-sheet" onClose={shut}>
    {stage.at === 'start' && <SignedOut busy={busy} run={run} go={go} close={close} />}
    {stage.at === 'code' && <Code code={stage.code} unlocks={stage.unlocks} done={() => { wake(); close(); }} />}
    {stage.at === 'needs' && <NeedsCode busy={busy} run={run} open={stage.open} close={close} />}
    {stage.at === 'mix' && <Mix clients={stage.clients} answer={stage.answer} />}
    {stage.at === 'in' && me && <SignedIn me={me} sync={sync} busy={busy} run={run} close={close} />}
    {err && <p ref={refusal} role="alert" data-testid="account-error" class="mt-4 scroll-mb-8 text-sm text-bad">{err}</p>}
  </Sheet>;
}

type Run = (what: string, f: () => Promise<void>) => () => Promise<void>;

function SignedOut({ busy, run, go, close }: { busy?: string; run: Run; go: (s: Stage) => void; close: () => void }) {
  const [code, setCode] = useState<string>();
  const here = passkeysHere(), typed = code === undefined ? undefined : readRecoveryCode(code);
  // Asked only where this browser's workspace was last another account's: the sheet asks, and the act waits for the answer.
  const mix: Mixing = (clients) => new Promise((answer) => go({ at: 'mix', clients, answer: (a) => { answer(a); go({ at: 'start' }); } }));
  const changed = () => dispatchEvent(new Event('workspace:changed'));
  const make = run('make', async () => { const r = await makeAccount(await deps(mix)); changed(); go({ at: 'code', code: r.code, unlocks: r.unlocks }); });
  const enter = run('in', async () => { const r = await signIn(await deps(mix)); if (r.needsCode) go({ at: 'needs', open: r.needsCode, leave: r.leave }); else { changed(); wake(); close(); } });
  const byCode = run('code', async () => { await recover(await deps(mix), code ?? ''); changed(); wake(); close(); });
  const kept: [string, string][] = [
    ['Sealed on your device before it leaves', 'Your clients, their projects and documents, and your firm’s look. We hold them, but cannot read them: the key stays on your devices.'],
    ['Kept to sign you in', 'Your passkey’s public key, and each device’s kind (“Safari on Mac”) with when it was last used.'],
    ['Never asked', 'Your email, your name or your phone.'],
    ['Why', 'Only to keep your clients in step across your devices.'],
    ['Delete it any time', 'Everything we hold goes at once, and the sealed backups within 30 days; each device keeps its own copy.'],
  ];
  return <div class="grid gap-5">
    <InStep />
    <p class="text-ink text-pretty">Make an account and your clients, projects and documents stay in step on your phone, your laptop and any device you sign in on.</p>
    <dl data-testid="account-notice" class="grid gap-3 border-y border-line py-4 text-sm">
      {kept.map(([k, v]) => <div key={k}><dt class="font-medium text-ink">{k}</dt><dd class="text-ink-muted text-pretty">{v}</dd></div>)}
      <div><a href="/privacy/#accounts" class="font-medium text-link underline underline-offset-4">How accounts work, in full</a></div>
    </dl>
    {here ? <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="button" data-testid="account-make" class={FILLED} disabled={!!busy} onClick={make}>{busy === 'make' ? 'Making your account…' : 'Make an account with a passkey'}</button>
      <button type="button" data-testid="account-signin" class={BUTTON} disabled={!!busy} onClick={enter}>{busy === 'in' ? 'Signing in…' : 'Sign in'}</button>
    </div> : <p data-testid="account-no-passkeys" class="text-sm text-ink">This browser has no passkeys. Make your account in another browser, then sign in here with your recovery code.</p>}
    <p class={HINT}>A passkey is your phone’s or computer’s own lock: your face, finger or screen PIN. No password to remember.</p>
    {code === undefined ? <button type="button" data-testid="account-lost" class={`${LINK_BUTTON} justify-start`} onClick={() => setCode('')}>Lost your passkey? Use your recovery code</button>
      : <div class="grid gap-2">
        <label for="account-code" class={LABEL}>Your recovery code</label>
        <input id="account-code" data-testid="account-code" class={`${INPUT} border-line font-mono uppercase tracking-wider`} autocomplete="off" autocapitalize="characters" spellcheck={false}
          placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" value={code} onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)} />
        <p class={HINT}>{code && !typed ? 'Twenty-five letters and digits, in five groups of five.' : 'As you saved it when you made the account.'}</p>
        <div><button type="button" data-testid="account-code-go" class={FILLED} disabled={!typed || !!busy} onClick={byCode}>{busy === 'code' ? 'Opening…' : 'Sign in with the code'}</button></div>
      </div>}
  </div>;
}

function Code({ code, unlocks, done }: { code: string; unlocks: boolean; done: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(code); setCopied(true); } catch { setCopied(false); } };
  const save = () => download(new TextEncoder().encode(`Your Arthaganit recovery code\n\n${code}\n\nIf you lose every passkey, this code alone signs you in and opens your clients.\nKeep it where you keep important documents. Anyone who has it can open your clients.\n`), 'Arthaganit recovery code.txt', 'text/plain');
  return <div class="grid gap-4">
    <p class="text-ink text-pretty">Your account is made. Keep this code: if you lose every passkey, it alone opens your clients. We never see it, so we cannot send it again.</p>
    <p data-testid="account-recovery" class="rounded-card border border-line bg-surface px-4 py-4 text-center font-mono text-lg font-semibold tracking-wider text-ink [overflow-wrap:anywhere] sm:text-xl">{code}</p>
    {!unlocks && <p data-testid="account-no-prf" class="rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">This passkey signs you in, but cannot open your clients on another device. There you will type this code once.</p>}
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="button" data-testid="account-copy" class={BUTTON} onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      <button type="button" data-testid="account-save" class={BUTTON} onClick={save}>Save as a file</button>
      <button type="button" data-testid="account-kept" class={FILLED} onClick={done}>I’ve kept it</button>
    </div>
  </div>;
}

function NeedsCode({ busy, run, open, close }: { busy?: string; run: Run; open: (code: string) => Promise<void>; close: () => void }) {
  const [code, setCode] = useState('');
  const typed = readRecoveryCode(code);
  const go = run('open', async () => { await open(code); dispatchEvent(new Event('workspace:changed')); wake(); close(); });
  return <div class="grid gap-3">
    <p class="text-ink text-pretty">Your passkey signed you in, but this browser cannot open your clients with it. Type your recovery code once; this device remembers it after.</p>
    <label for="account-needs" class={LABEL}>Your recovery code</label>
    <input id="account-needs" data-testid="account-needs" class={`${INPUT} border-line font-mono uppercase tracking-wider`} autocomplete="off" autocapitalize="characters" spellcheck={false}
      placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" value={code} onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)} />
    <div><button type="button" data-testid="account-needs-go" class={FILLED} disabled={!typed || !!busy} onClick={go}>{busy === 'open' ? 'Opening…' : 'Open your clients'}</button></div>
  </div>;
}

/** This browser's workspace was last another account's: its clients go into this one only on the person's word. */
function Mix({ clients, answer }: { clients: number; answer: (a: Mixed) => void }) {
  const [saved, setSaved] = useState(false);
  const zip = async () => {
    const b = await quietBackend(), rs = (await Promise.all(KINDS.map((k) => b.all(k)))).flat(), d = new Date();
    download(workspaceZip(rs, d), `Arthaganit workspace ${d.toISOString().slice(0, 10)}.zip`, 'application/zip');
    setSaved(true);
  };
  const what = clients === 1 ? 'one client' : clients ? `${clients} clients` : 'work';
  return <div data-testid="account-mix" class="grid gap-4">
    <p class="text-ink text-pretty">This browser holds {what} from another account. Are they yours, for this account too?</p>
    <div class="grid gap-3">
      <button type="button" data-testid="account-mix-add" class={BUTTON} onClick={() => answer('add')}>Yes, add them to this account</button>
      <button type="button" data-testid="account-mix-apart" class={FILLED} onClick={() => answer('apart')}>No, keep them apart</button>
    </div>
    <p class={HINT}>Keep them apart on a shared computer: they leave this browser, and stay in the account they came from. Not sure it kept them all? <button type="button" data-testid="account-mix-zip" class={LINK} onClick={zip}>{saved ? 'Saved a copy' : 'Save a copy first'}</button></p>
    <div><button type="button" data-testid="account-mix-stop" class={LINK_BUTTON} onClick={() => answer('stop')}>Not now</button></div>
  </div>;
}

/** A fresh touch before an act a borrowed device must not do: a passkey of this account, or the recovery code. */
function Confirm({ what, passkeys, busy, act, cancel }: { what: string; passkeys: string[]; busy?: string; act: (f: Fresh) => () => Promise<void>; cancel: () => void }) {
  const [code, setCode] = useState<string>();
  const typed = code === undefined ? undefined : readRecoveryCode(code), here = passkeysHere();
  return <div data-testid="account-confirm" class="mt-3 grid gap-3 rounded-card border border-line px-3 py-3">
    <p class="text-sm text-ink text-pretty">First, show it is you: {what}.</p>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      {here && <button type="button" data-testid="account-confirm-passkey" class={FILLED} disabled={!!busy} onClick={act({ passkeys })}>{busy ? 'Checking…' : 'Use your passkey'}</button>}
      {code === undefined && <button type="button" data-testid="account-confirm-code" class={LINK_BUTTON} onClick={() => setCode('')}>{here ? 'Use your recovery code instead' : 'Use your recovery code'}</button>}
      <button type="button" data-testid="account-confirm-no" class={LINK_BUTTON} onClick={cancel}>Cancel</button>
    </div>
    {code !== undefined && <div class="grid gap-2">
      <label for="account-confirm-input" class={LABEL}>Your recovery code</label>
      <input id="account-confirm-input" data-testid="account-confirm-input" class={`${INPUT} border-line font-mono uppercase tracking-wider`} autocomplete="off" autocapitalize="characters" spellcheck={false}
        placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" value={code} onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)} />
      <div><button type="button" data-testid="account-confirm-code-go" class={FILLED} disabled={!typed || !!busy} onClick={act({ code: code ?? '' })}>Confirm</button></div>
    </div>}
  </div>;
}

type Pending = { key: string; what: string; act: (f: Fresh) => Promise<void> };

function SignedIn({ me, sync, busy, run, close }: { me: Me; sync: SyncState; busy?: string; run: Run; close: () => void }) {
  const [info, setInfo] = useState<MeShown>();
  const [sure, setSure] = useState(false);
  const [added, setAdded] = useState<boolean>();
  const [ask, setAsk] = useState<Pending>();
  const ids = (info?.passkeys ?? []).map((k) => k.id);
  const confirm = (key: string) => ask?.key === key && <Confirm what={ask.what} passkeys={ids} busy={busy} cancel={() => setAsk(undefined)}
    act={(f) => run(key, async () => { await ask.act(f); setAsk(undefined); })} />;
  const load = async () => { const i = await shown(await deps()); setInfo(i); if (i.plan !== undefined) notePlan(me.account, i.plan); };
  useEffect(() => { void load().catch(() => undefined); }, [sync.at]);
  const bytes = info?.bytes ?? me.bytes ?? 0, cap = info?.cap ?? me.cap ?? 0, share = cap ? Math.min(1, bytes / cap) : 0;
  const everything = run('zip', async () => {
    const b = await quietBackend(), rs = (await Promise.all(KINDS.map((k) => b.all(k)))).flat(), d = new Date();
    download(workspaceZip(rs, d), `Arthaganit workspace ${d.toISOString().slice(0, 10)}.zip`, 'application/zip');
    void noteExport(await deps());
  });
  return <div class="grid gap-6">
    {info && <PlanPart held={info.plan ?? undefined} uses={info.uses} busy={busy} run={run} reload={load} />}
    <section aria-labelledby="account-space-h">
      <h3 id="account-space-h" class="font-medium text-ink">Space used</h3>
      <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10" role="img" aria-label={cap ? `${mb(bytes)} of ${mb(cap)} used` : 'Not known yet'}>
        <div class={`h-full rounded-full ${share > 0.9 ? 'bg-bad' : 'bg-accent'}`} style={{ width: `${Math.max(share * 100, bytes ? 1.5 : 0)}%` }} /></div>
      <p data-testid="account-space" class={HINT}>{cap ? `${mb(bytes)} of ${mb(cap)} used, all sealed.` : 'Shown after the first time in step.'}</p>
      <p class={HINT}>{sync.at ? `In step at ${timeOf(sync.at)}.` : ''} <button type="button" data-testid="account-sync" class={LINK_BUTTON} onClick={() => wake()}>Keep in step now</button></p>
    </section>
    <section aria-labelledby="account-devices-h">
      <h3 id="account-devices-h" class="font-medium text-ink">Signed in on</h3>
      <ul data-testid="account-devices" class="mt-2 divide-y divide-line border-y border-line">
        {(info?.devices ?? []).map((d) => <li key={d.id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
          <span class="min-w-0"><span class="text-ink">{d.label}</span> <span class="text-sm text-ink-muted">{d.me ? '· this device' : `· last used ${dayOf(d.seen)}`}</span></span>
          {!d.me && <button type="button" data-testid="account-device-out" class={LINK_BUTTON} disabled={!!busy} onClick={() => setAsk({ key: `out-${d.id}`, what: `to sign out ${d.label}`, act: async (f) => { await signOut(await deps(), d.id, f); await load(); } })}>
            Sign out<span class="sr-only"> {d.label}</span></button>}
          {!d.me && <div class="w-full">{confirm(`out-${d.id}`)}</div>}
        </li>)}
        {!info && <li class="py-2 text-sm text-ink-muted">Reading…</li>}
      </ul>
      <p class={HINT}>Lost a device? Sign it out here: it keeps what it held, but takes nothing new.</p>
    </section>
    <section aria-labelledby="account-keys-h">
      <h3 id="account-keys-h" class="font-medium text-ink">{info ? (info.passkeys.length === 1 ? 'One passkey' : `${info.passkeys.length} passkeys`) : 'Passkeys'}</h3>
      <ul data-testid="account-passkeys" class="mt-2 divide-y divide-line border-y border-line">
        {(info?.passkeys ?? []).map((k) => <li key={k.id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2">
          <span class="min-w-0"><span class="text-ink">{k.label}</span> <span class="text-sm text-ink-muted">{k.here ? '· signed in this device' : `· added ${dayOf(k.created)}`}</span></span>
          {ids.length > 1 && <button type="button" data-testid="account-passkey-remove" class={LINK_BUTTON} disabled={!!busy}
            onClick={() => setAsk({ key: `pk-${k.id}`, what: `to remove the passkey on ${k.label}; every device it signed in is signed out`,
              act: async (f) => { const r = await removePasskey(await deps(), k.id, f); if (r.here) { forgetPlan(); close(); } else await load(); } })}>
            Remove<span class="sr-only"> the passkey on {k.label}</span></button>}
          <div class="w-full">{confirm(`pk-${k.id}`)}</div>
        </li>)}
      </ul>
      <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {passkeysHere() && <button type="button" data-testid="account-add-passkey" class={BUTTON} disabled={!!busy}
          onClick={run('passkey', async () => {
            // A device signed in a while ago shows it is you first (ACCT2b); one just signed in is not asked again.
            try { setAdded((await addPasskey(await deps())).unlocks); await load(); } catch (e) {
              if (!(e instanceof AccountError && e.status === 403 && /confirm/.test(e.message))) throw e;
              setAsk({ key: 'add', what: 'to add a passkey on this device', act: async (f) => { setAdded((await addPasskey(await deps(), f)).unlocks); await load(); } });
            }
          })}>{busy === 'passkey' ? 'Adding…' : 'Add a passkey on this device'}</button>}
      </div>
      {confirm('add')}
      {added !== undefined && <p role="status" class={HINT}>{added ? 'Added: it signs you in and opens your clients.' : 'Added: it signs you in; on a new device, the recovery code opens your clients once.'}</p>}
      <p class={HINT}>Add one on each device you use, so a lost phone never locks you out. Lost one? Remove it: the devices it signed in are signed out.</p>
    </section>
    <section aria-labelledby="account-copy-h">
      <h3 id="account-copy-h" class="font-medium text-ink">A copy of everything</h3>
      <div class="mt-2"><button type="button" data-testid="account-everything" class={BUTTON} disabled={!!busy} onClick={everything}>Download everything</button></div>
      <p class={HINT}>One zip: a folder a client, each project with its versions and its latest PDF. Yours, not sealed.</p>
    </section>
    <section aria-labelledby="account-end-h" class="border-t border-line pt-4">
      <h3 id="account-end-h" class="sr-only">Sign out or delete</h3>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="button" data-testid="account-signout" class={BUTTON} disabled={!!busy} onClick={run('out', async () => { await signOut(await deps()); forgetPlan(); close(); })}>Sign out of this device</button>
        {!sure && <button type="button" data-testid="account-delete" class={`${LINK_BUTTON} text-bad`} onClick={() => setSure(true)}>Delete the account</button>}
      </div>
      <p class={HINT}>Signing out keeps your clients on this device.</p>
      {sure && <div data-testid="account-delete-sure" class="mt-3 rounded-card border border-bad/40 px-3 py-3">
        <p class="text-sm text-ink text-pretty">Delete everything we hold, at once? Each device keeps its own copy, but stops keeping in step. This cannot be undone.</p>
        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" data-testid="account-delete-go" class="inline-flex min-h-11 items-center justify-center rounded-full bg-bad px-5 text-sm font-medium text-canvas hover:bg-bad/85" disabled={!!busy}
            onClick={() => setAsk({ key: 'delete', what: 'to delete the account for good', act: async (f) => { await deleteAccount(await deps(), f); forgetPlan(); close(); } })}>{busy === 'delete' ? 'Deleting…' : 'Delete for good'}</button>
          <button type="button" data-testid="account-delete-no" class={LINK_BUTTON} onClick={() => { setSure(false); setAsk(undefined); }}>Keep it</button>
        </div>
        {confirm('delete')}
      </div>}
    </section>
  </div>;
}

/** D-BIZ-39: Renew shows in a plan's last 30 days. */
const RENEW = 30 * 86_400_000;
/**
 * SUBS8: the plan, first in the sheet. Held: until when, what it opens, and the month's counts in one line each, a bar
 * only for the AI reads, which are capped (SUBS1); Renew in its last 30 days. None: the two plans with their prices, to
 * buy while payments are on (`?pay=on` on a preview, or live).
 */
function PlanPart({ held, uses, busy, run, reload }: { held?: PlanHeld; uses?: PlanUses; busy?: string; run: Run; reload: () => Promise<void> }) {
  const [bought, setBought] = useState<string>();
  const can = gateOn(), now = Date.now();
  const buy = (id: PlanId) => run(`plan-${id}`, async () => { if (await buyPlan(id, loadCheckout)) { setBought(planPriceOf(id)?.what); await reload(); } });
  const reads = held && uses ? Math.min(uses.read, held.reads) : 0, share = held ? reads / held.reads : 0;
  const renew = held && planPriceOf(held.plan);
  return <section aria-labelledby="account-plan-h" data-testid="account-plan">
    <h3 id="account-plan-h" class="font-medium text-ink">{held ? `Your ${held.what} plan` : 'A plan for the year'}</h3>
    {held ? <>
      <p data-testid="account-plan-until" class="mt-1 text-sm text-ink">Until {dayOf(held.until)}: every document's PDF, Excel, Word and Print on the devices signed in here, without “Made with Arthaganit”, and no adverts.</p>
      {uses && <>
        <p data-testid="account-plan-reads" class="mt-3 text-sm text-ink">AI reads: {reads} of {held.reads} this month{held.people > 1 ? `, shared by ${held.people} people` : ''}</p>
        <div class="mt-1 h-2.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
          <div class={`h-full rounded-full ${share >= 1 ? 'bg-bad' : 'bg-accent'}`} style={{ width: `${Math.max(share * 100, reads ? 1.5 : 0)}%` }} /></div>
        <p data-testid="account-plan-papers" class={HINT}>Documents this month: {uses.paper}. AI reads start again on the 1st.</p>
      </>}
      {can && renew && held.until - now < RENEW && <div class="mt-3"><button type="button" data-testid="account-plan-renew" class={BUTTON} disabled={!!busy} onClick={buy(renew.plan)}>
        {busy === `plan-${renew.plan}` ? 'Opening the payment…' : `Renew for a year, ${priceLine(renew)}`}</button></div>}
    </> : <>
      <ul data-testid="account-plans" class="mt-2 divide-y divide-line border-y border-line">
        {PLAN_IDS.map((id) => { const p = planPriceOf(id); return p && <li key={id} class="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
          <span class="min-w-0"><span class="text-ink">{p.what}</span> <span class="text-sm text-ink-muted">· {p.for} · {priceLine(p)} a year</span></span>
          {can && <button type="button" data-testid={`account-plan-buy-${id}`} class={LINK_BUTTON} disabled={!!busy} onClick={buy(id)}>
            {busy === `plan-${id}` ? 'Opening…' : <>Buy<span class="sr-only"> {p.what}</span></>}</button>}
        </li>; })}
      </ul>
      <p class={HINT}>Every document's final copy without a payment each, {planPriceOf(PLAN_IDS[0])?.reads} AI reads a month for each person, no “Made with Arthaganit” and no adverts. Paid once a year; nothing renews by itself. {can ? '' : <a class={LINK} href="/pricing/">See the prices</a>}</p>
    </>}
    {bought && <p role="status" class={HINT}>Paid: your {bought} plan is on. Razorpay emails you the receipt.</p>}
  </section>;
}
