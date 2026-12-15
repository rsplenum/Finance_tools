/**
 * The account on Your clients (SUBS7): one line saying where the clients are kept, and one sheet for the rest. Signed out,
 * the line says "on this device only" and offers to keep them on every device; the sheet draws what an account does
 * (devices in step, the workspace sealed on each) and says, item by item, what is kept and why (DPDP Rules 2025, rule 3),
 * then makes the account with a passkey, signs in with one, or with the recovery code. Signed in, the line says how far
 * it is in step, and the sheet shows the space used, the devices (each can be signed out), a passkey to add here, every
 * record in one zip, signing out here, and deleting the account. Open only where accounts are (engine/data/accounts.json).
 * ACCT2: each passkey with Remove (never the last); removing one, signing another device out and deleting the account ask
 * a fresh touch first (`Confirm`); a workspace last tied to another account asks before it is mixed (`Mix`).
 * ACCT3: signed in, "Your account" leads to the dashboard at /account/ (Dashboard.tsx), which holds what the sheet held;
 * the parts a signed-out device needs (what is kept, the doors in, the recovery code) are shared with that page from here.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { LOG_DAYS, accountsOpen } from '../../../engine/account';
import { quietBackend, type RecordKind } from '../clients/store';
import { download } from '../download';
import { BUTTON, FILLED, HINT, INPUT, LABEL, LINK, LINK_BUTTON } from '../fields';
import { Sheet } from '../worked/Sheet';
import { Stopped, makeAccount, recover, signIn, type Deps, type Fresh } from './account';
import { AccountError, post } from './api';
import { workspaceZip } from './export';
import { meStore, type Me } from './local';
import { makePasskey, passkeysHere, usePasskey } from './passkey';
import { syncState, wake, type SyncState } from './run';
import { readRecoveryCode } from './seal';

export const KINDS: RecordKind[] = ['client', 'project', 'paper', 'firm', 'file'];
type Mixing = NonNullable<Deps['mix']>;
export const deps = async (mix?: Mixing): Promise<Deps> => ({ post, me: await meStore(), make: makePasskey, use: usePasskey, records: await quietBackend(), mix });
export const timeOf = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
export const dayOf = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const mb = (b: number) => (b < 50_000 ? 'Under 0.1 MB' : `${(b / 1e6).toFixed(b < 10e6 ? 1 : 0)} MB`);
/** What went wrong, in the person's words: a passkey refused or put away, the network, or the server's own word. */
export function said(e: unknown): string {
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
  // Our own sentences start with a capital; the server's bare codes ("refused (400)") never show (COPY6).
  return e instanceof Error && /^[A-Z]/.test(e.message) ? e.message : 'That did not work. Try again.';
}

type Mixed = Awaited<ReturnType<Mixing>>;
export type Stage = { at: 'start' } | { at: 'code'; code: string; unlocks: boolean } | { at: 'needs'; open: (code: string) => Promise<void>; leave?: () => Promise<void> }
  | { at: 'mix'; clients: number; answer: (a: Mixed) => void };

/** How far a signed-in device is in step, in one line: on Your clients and on the account page. */
export const stepLine = (sync: SyncState) => sync.state === 'syncing' ? 'Syncing…'
  : sync.state === 'offline' ? 'Offline: kept here, and sent once back online.'
    : sync.state === 'error' ? 'Not synced just now: kept on this device, tried again soon.'
      : `On all your devices, encrypted${sync.at ? ` · last synced at ${timeOf(sync.at)}` : ''}.`;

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
  const line = !signedIn ? 'On this device only, in this browser.' : stepLine(sync);
  return <div data-testid="account" class="mt-3 flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2">
    <p data-testid="account-line" role="status" class="flex min-w-0 items-center gap-2 text-sm text-ink-muted">
      <Mark on={signedIn} />{line}</p>
    {signedIn ? <a href="/account/" data-testid="account-open" class={LINK_BUTTON}>Your account</a>
      : <button type="button" data-testid="account-open" class={BUTTON} onClick={() => setSheet({ at: 'start' })}>Keep them on all your devices</button>}
    {signedIn && <StepWarnings sync={sync} />}
    {sheet && <AccountSheet stage={sheet} go={setSheet} close={() => { setSheet(undefined); void (async () => setMe((await (await meStore()).read()) ?? null))(); }} />}
  </div>;
}

/** What a round in step left behind: documents too large to send, a full account, or our storage paused or full. */
export function StepWarnings({ sync }: { sync: SyncState }) {
  const left = [...(sync.round?.large ?? []), ...(sync.round?.full ?? [])].length, held = sync.round?.held.length ?? 0;
  return <>
    {left > 0 && <p data-testid="account-left" class="w-full rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">
      {sync.round?.full.length ? 'Your account is full: what you add now stays on this device only, until you make room.'
        : `${left === 1 ? 'One document is' : `${left} documents are`} too large to send: ${left === 1 ? 'it stays' : 'they stay'} on this device; ${left === 1 ? 'its answers travel' : 'their answers travel'}, so another device makes the document again.`}</p>}
    {held > 0 && <p data-testid='account-held' class="w-full rounded-card border border-warn/40 bg-warn-tint px-3 py-2 text-sm text-ink">
      {sync.round?.paused ? 'Accounts are paused: your work is safe on this device, and is synced once they are back.'
        : 'Our storage is full just now: what you add stays on this device, and is synced once there is space.'}</p>}
  </>;
}

/** A small mark: a lock on a cloud when in step, a lone device when not. */
export function Mark({ on }: { on: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" class={`size-5 shrink-0 ${on ? 'text-accent' : 'text-ink-muted'}`} fill="none" stroke="currentColor" stroke-width="1.5">
    {on ? <><path d="M5.5 15.5h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6-1A4 4 0 0 0 5.5 15.5Z" /><rect x="8" y="10" width="4" height="3.4" rx=".6" /><path d="M8.8 10V9a1.2 1.2 0 0 1 2.4 0v1" /></>
      : <><rect x="6" y="2.5" width="8" height="15" rx="1.6" /><path d="M9 15h2" /></>}
  </svg>;
}

/** Two devices of one person, the workspace sealed between them: what an account does, at a glance. */
export function InStep() {
  return <svg data-testid="account-picture" viewBox="0 0 320 120" role="img" aria-label="Your phone and your laptop hold the same clients; between them they travel encrypted, so only your devices can read them."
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

/** A refusal, said where the eye is, and the act that may give it: busy while it runs, its error in the person's words. */
export function useActs() {
  const [busy, setBusy] = useState<string>();
  const [err, setErr] = useState<string>();
  // A refusal shows where the eye is: on a phone the sheet's end is below the button just tapped (ACCT2b walk), with room
  // under it, as it sat on the sheet's rounded edge (ACCT2c walk).
  const refusal = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (err) refusal.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [err]);
  const run: Run = (what, f) => async () => {
    setBusy(what); setErr(undefined);
    try { await f(); } catch (e) { if (!(e instanceof Stopped)) setErr(said(e)); } finally { setBusy(undefined); }
  };
  const error = err && <p ref={refusal} role="alert" data-testid="account-error" class="mt-4 scroll-mb-8 text-sm text-bad">{err}</p>;
  return { busy, run, error, clear: () => setErr(undefined) };
}

/** Each stage's title, in the sheet and on the account page. */
export const stageTitle = (s: Stage) => s.at === 'code' ? 'Your recovery code' : s.at === 'needs' ? 'One more step on this device'
  : s.at === 'mix' ? 'Clients from another account' : 'Your clients on all your devices';

function AccountSheet({ stage, go, close }: { stage: Stage; go: (s: Stage) => void; close: () => void }) {
  const { busy, run, error } = useActs();
  const title = stageTitle(stage);
  // Closing leaves nothing half done: the code shown is kept, a sign-in left without its code is signed out, a question unanswered stops.
  const shut = leaving(stage, close);
  return <Sheet title={title} testid="account-sheet" onClose={shut}>
    {stage.at === 'start' && <SignedOut busy={busy} run={run} go={go} close={close} />}
    {stage.at !== 'start' && <Staged stage={stage} busy={busy} run={run} close={close} />}
    {error}
  </Sheet>;
}

/** Closing or leaving a stage leaves nothing half done: the code shown is kept, a sign-in left without its code is signed out, a question unanswered stops. */
export const leaving = (stage: Stage, close: () => void) => stage.at === 'code' ? () => { wake(); close(); } : stage.at === 'needs' ? () => { void stage.leave?.(); close(); }
  : stage.at === 'mix' ? () => { stage.answer('stop'); close(); } : close;

/** A stage after the doors: the recovery code just made, the code a passkey without PRF needs, or the question of mixing. */
export function Staged({ stage, busy, run, close }: { stage: Exclude<Stage, { at: 'start' }>; busy?: string; run: Run; close: () => void }) {
  return stage.at === 'code' ? <Code code={stage.code} unlocks={stage.unlocks} done={() => { wake(); close(); }} />
    : stage.at === 'needs' ? <NeedsCode busy={busy} run={run} open={stage.open} close={close} />
      : <Mix clients={stage.clients} answer={stage.answer} />;
}

export type Run = (what: string, f: () => Promise<void>) => () => Promise<void>;

/**
 * The three ways in for a signed-out device, each from the person's tap: make an account, sign in with a passkey, or
 * with the recovery code. `done` runs once signed in; a stage between (the code, the question of mixing) goes to `go`.
 */
export function useDoors(run: Run, go: (s: Stage) => void, done: () => void) {
  // Asked only where this browser's workspace was last another account's: the stage asks, and the act waits for the answer.
  const mix: Mixing = (clients) => new Promise((answer) => go({ at: 'mix', clients, answer: (a) => { answer(a); go({ at: 'start' }); } }));
  const changed = () => dispatchEvent(new Event('workspace:changed'));
  return {
    make: run('make', async () => { const r = await makeAccount(await deps(mix)); changed(); go({ at: 'code', code: r.code, unlocks: r.unlocks }); }),
    enter: run('in', async () => { const r = await signIn(await deps(mix)); if (r.needsCode) go({ at: 'needs', open: r.needsCode, leave: r.leave }); else { changed(); wake(); done(); } }),
    byCode: (code: string) => run('code', async () => { await recover(await deps(mix), code); changed(); wake(); done(); }),
  };
}

/** What an account keeps and why, item by item (DPDP Rules 2025, rule 3): shown before an account is made. */
const KEPT: [string, string][] = [
    ['Encrypted on your device before it leaves', 'Your clients, their projects and documents, and your firm’s branding. We hold them, but cannot read them: the key stays on your devices.'],
    ['Kept to sign you in', 'Your passkey’s public key, and each device’s kind (“Safari on Mac”) with when it was last used.'],
    ['Never asked', 'Your email, your name or your phone.'],
    ['Why', 'Only to sync your clients across your devices.'],
    ['Delete it any time', `Everything we hold goes at once, except a short log line for each thing done, kept ${LOG_DAYS} days from its own event; the encrypted backups lapse within 30 days. Each device keeps its own copy.`],
];
export function Kept({ class: cls = '' }: { class?: string }) {
  // The link sits after the list: a <dl> holds only its terms and their lines (axe, definition-list).
  return <div data-testid="account-notice" class={`grid gap-3 text-sm ${cls}`}>
    <dl class="grid gap-3">
      {KEPT.map(([k, v]) => <div key={k}><dt class="font-medium text-ink">{k}</dt><dd class="text-ink-muted text-pretty">{v}</dd></div>)}
    </dl>
    <p><a href="/privacy/#accounts" class="font-medium text-link underline underline-offset-4">How accounts work, in full</a></p>
  </div>;
}
export const PASSKEY_SAID = 'A passkey is your phone’s or computer’s own lock: your face, finger or screen PIN. No password to remember.';
export const NO_PASSKEYS = 'This browser has no passkeys. Make your account in another browser, then sign in here with your recovery code.';

function SignedOut({ busy, run, go, close }: { busy?: string; run: Run; go: (s: Stage) => void; close: () => void }) {
  const here = passkeysHere(), { make, enter, byCode } = useDoors(run, go, close);
  return <div class="grid gap-5">
    <InStep />
    <p class="text-ink text-pretty">With an account, your clients, projects and documents stay synced on your phone, your laptop and any device you sign in on.</p>
    <Kept class="border-y border-line py-4" />
    {here ? <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="button" data-testid="account-make" class={FILLED} disabled={!!busy} onClick={make}>{busy === 'make' ? 'Creating your account…' : 'Create an account with a passkey'}</button>
      <button type="button" data-testid="account-signin" class={BUTTON} disabled={!!busy} onClick={enter}>{busy === 'in' ? 'Signing in…' : 'Sign in'}</button>
    </div> : <p data-testid="account-no-passkeys" class="text-sm text-ink">{NO_PASSKEYS}</p>}
    <p class={HINT}>{PASSKEY_SAID}</p>
    <ByCode busy={busy} go={byCode} />
  </div>;
}

/** Lost the passkey: the recovery code, typed, signs in and opens the clients. Closed until asked. */
export function ByCode({ busy, go }: { busy?: string; go: (code: string) => () => Promise<void> }) {
  const [code, setCode] = useState<string>();
  const typed = code === undefined ? undefined : readRecoveryCode(code);
  return code === undefined ? <button type="button" data-testid="account-lost" class={`${LINK_BUTTON} justify-self-start`} onClick={() => setCode('')}>Lost your passkey? Use your recovery code</button>
      : <div class="grid gap-2">
        <label for="account-code" class={LABEL}>Your recovery code</label>
        <input id="account-code" data-testid="account-code" class={`${INPUT} border-line font-mono uppercase tracking-wider`} autocomplete="off" autocapitalize="characters" spellcheck={false}
          placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" value={code} onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)} />
        <p class={HINT}>{code && !typed ? 'Twenty-five letters and digits, in five groups of five.' : 'As you saved it when you made the account.'}</p>
        <div><button type="button" data-testid="account-code-go" class={FILLED} disabled={!typed || !!busy} onClick={go(code)}>{busy === 'code' ? 'Opening…' : 'Sign in with the code'}</button></div>
      </div>;
}

export function Code({ code, unlocks, done }: { code: string; unlocks: boolean; done: () => void }) {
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

export function NeedsCode({ busy, run, open, close }: { busy?: string; run: Run; open: (code: string) => Promise<void>; close: () => void }) {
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
export function Mix({ clients, answer }: { clients: number; answer: (a: Mixed) => void }) {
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
export function Confirm({ what, passkeys, busy, act, cancel }: { what: string; passkeys: string[]; busy?: string; act: (f: Fresh) => () => Promise<void>; cancel: () => void }) {
  const [code, setCode] = useState<string>();
  const typed = code === undefined ? undefined : readRecoveryCode(code), here = passkeysHere();
  return <div data-testid="account-confirm" class="mt-3 grid gap-3 rounded-card border border-line px-3 py-3">
    <p class="text-sm text-ink text-pretty">First, confirm it is you: {what}.</p>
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
