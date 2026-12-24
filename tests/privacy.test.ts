import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KINDS, SENT_STEPS, WIDTHS } from '../worker/src/event-shape';
import { ANSWER_DAYS, CAP_DAYS, DRAFT_SENDS, KEEP_DAYS, privacySections } from '../site/src/privacy';
import { LOG_DAYS } from '../engine/account';

// Each fact the privacy page states, held against the code that makes it true (PRIV1, D-BIZ-07).
const read = (p: string) => readFileSync(p, 'utf8');
const filesOf = (dir: string): string[] => readdirSync(dir).flatMap((f: string): string[] => {
  const p = `${dir}/${f}`;
  return statSync(p).isDirectory() ? filesOf(p) : /\.(ts|tsx|astro|mjs)$/.test(f) ? [p] : [];
});
const site = filesOf('site/src'), worker = filesOf('worker/src');
const text = privacySections(true).flatMap((s) => s.p.flat()).join(' ');

describe('the privacy page against the code', () => {
  it('ties every section to files that exist', () => {
    for (const s of privacySections(false)) {
      expect(s.src.length, s.h).toBeGreaterThan(0);
      for (const f of s.src) expect(existsSync(f), `${s.h}: ${f}`).toBe(true);
    }
  });
  it('reads an Excel or CSV statement on the device alone, with no AI (SUBS5)', () => {
    expect(text).toContain('A statement read from an Excel or CSV file is read in your browser alone, with no AI: nothing of it leaves your device.');
    for (const f of ['site/src/doc/xlsx-read.ts', 'site/src/doc/unzip.ts', 'engine/read-sheet.ts', 'engine/read.ts']) expect(read(f), f).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|\/api\/|\btrack\(/);
    // The screen sends to the reader only in the PDF's branch, after the workbook's has returned.
    const screen = read('site/src/cma/Read.tsx'), sheet = screen.indexOf('if (isSheet(file))'), pdf = screen.indexOf('await ask(lines)');
    expect(sheet).toBeGreaterThan(0);
    expect(screen.slice(sheet, screen.indexOf('linesOfFile(file)'))).not.toMatch(/\bask\(|fetch\(/);
    expect(pdf).toBeGreaterThan(sheet);
  });
  it('names each company whose AI the Worker can call, and Google only on its paid terms (READ1)', () => {
    const ai = read('worker/src/ai.ts');
    expect(ai).toContain('generativelanguage.googleapis.com');
    expect(ai).toContain("from '@anthropic-ai/sdk'");
    expect(text).toMatch(/Google \(Gemini\) or Anthropic \(Claude\)/);
    expect(text).toMatch(/Google only on its paid terms/);
    expect(read('site/src/report/Words.tsx')).toMatch(/Google’s or Anthropic’s/);
  });
  it('states the Worker’s own keeping times', () => {
    // The Worker's modules need its own types, so their numbers are read from the source.
    expect(read('worker/src/events.ts')).toContain(`export const KEEP_DAYS = ${KEEP_DAYS};`);
    expect(read('worker/src/caps.ts')).toContain(`export const CAP_DAYS = ${CAP_DAYS};`);
    expect(read('worker/src/caps.ts')).toMatch(/expirationTtl: CAP_DAYS \* 86400/);
    const limit = read('worker/wrangler.jsonc').match(/"EVENTS_LIMIT".*"period": (\d+)/)?.[1];
    expect(limit).toBe('60');
    expect(text).toMatch(/counted for one minute/);
  });
  it('lists what a count holds, and no more', () => {
    const cols = read('worker/src/events.ts').match(/INSERT INTO events \(([^)]+)\)/)?.[1].split(', ');
    expect(cols).toEqual(['at', 'visit', 'page', 'came', 'width', 'kind', 'name', 'ms']);
    expect([...WIDTHS]).toEqual(['phone', 'tablet', 'desktop']);
    expect([...KINDS]).toEqual(['open', 'field', 'more', 'tap', 'result', 'download', 'error', 'leave', 'paper']);
    // ANALYTICS1: a paid paper's steps go by the tool's name alone; the page lists them.
    expect(text).toMatch(/for a paid document, whether its free preview was opened and its files downloaded, noting only which tool it was/);
    // ORDERS1 (UX-84.1): checkout and paid are never a page's to send, and the page says who is left out.
    expect([...SENT_STEPS]).toEqual(['preview', 'download']);
    expect(read('site/src/events.ts')).toMatch(/globalPrivacyControl \|\| navigator\.doNotTrack === '1'/);
    expect(text).toMatch(/A browser that sends Do Not Track or Global Privacy Control is left out of these counts\./);
    expect(read('worker/src/events.ts')).not.toMatch(/user-agent/i);
  });
  it('lists what the server keeps of an order, and no more (ORDERS1)', () => {
    // First-party order accounting on a payment the buyer began: the tool, the level, the sum and two times, by Razorpay's order number.
    const cols = [...read('worker/migrations/0002_orders.sql').matchAll(/^\s+(\w+)\s+(?:TEXT|INTEGER)/gm)].map((m) => m[1]);
    expect(cols).toEqual(['order_id', 'tool', 'level', 'amount', 'started', 'paid']);
    const src = read('worker/src/orders.ts');
    for (const m of src.matchAll(/INSERT INTO orders \(([^)]+)\)/g)) expect(m[1].split(', ').every((c) => cols.includes(c)), m[1]).toBe(true);
    expect(src).not.toMatch(/user-agent|cf-connecting-ip|headers|console\./i);
    expect(read('worker/src/events.ts')).toMatch(/await pruneOrders\(env, KEEP_DAYS\)/);
    expect(text).toMatch(/Our own server keeps one line for each order: Razorpay’s order number, the tool \(and the project report’s level\), the amount, the minute the order was opened and the minute it was paid\./);
    expect(text).toMatch(/we keep it for every order, including orders from a browser that sends Do Not Track or Global Privacy Control/);
    expect(text).toContain(`It is deleted after ${KEEP_DAYS} days.`);
    expect(text).not.toMatch(/our own server keeps nothing of it/);
  });
  it('sets no cookie and keeps in the browser only the three choices and the answers it names', () => {
    for (const f of [...site, ...worker]) expect(read(f), f).not.toMatch(/document\.cookie|set-cookie/i);
    const stores = site.filter((f) => /localStorage\.setItem|sessionStorage|indexedDB/.test(read(f)));
    expect(stores.sort()).toEqual(['site/src/account/flag.ts', 'site/src/account/local.ts', 'site/src/account/plan.ts', 'site/src/clients/ForClient.tsx', 'site/src/clients/store.ts', 'site/src/counts/Counts.tsx', 'site/src/eligibility/Report.tsx', 'site/src/estimate/Drawn.tsx', 'site/src/fields.tsx', 'site/src/pay.ts', 'site/src/record.ts', 'site/src/report/Report.tsx', 'site/src/theme.ts', 'site/src/ui/paper-shell/keep.ts', 'site/src/worked/ProFields.tsx', 'site/src/worked/Stack.tsx', 'site/src/worked/kept.ts']);
    // STACK1: the report's pages gather once a device; the page says so.
    expect(text).toMatch(/seen the project report’s pages gather into a pile, so they do not do it again/);
    // SUBS2: the clients stay on the device (IndexedDB), and which one a tool is for, for the tab; the page says so.
    expect(text).toMatch(/The clients you keep under Your clients stay on your device too.*Nothing of a client is sent to us\./);
    // REC1, every tool's document since SUBS3: the record keeps its number and each version's fingerprint, never the answers; the page says so.
    expect(text).toMatch(/For each document you download, from any tool, it also keeps the document’s number and, for each version, its date and a short fingerprint of the answers/);
    // SUBS3: a client's work keeps its answers and each version's answers and document in short, on the device; the page says so.
    expect(text).toMatch(/for each document you download for it, a version: the answers it was made from and what the document said.*Nothing of a client is sent to us\./);
    // SUBS6: each project's latest PDF and the firm's look stay on the device too; the page says so.
    expect(text).toMatch(/the latest clean PDF of each of its projects, so all its documents go out in one zip\. Your firm’s branding, its name, address line, colour and logo, is kept on your device too/);
    // ELIG23: the eligibility report's cover and what is typed on it stay on the device; the page says so.
    expect(text).toMatch(/So is the cover you choose for a loan eligibility report, with the name, address, bank and preparer typed on it\./);
    // The record outlives Reset, so it holds the business's name only as a fingerprint (REC1 review); the page says both.
    expect(text).toMatch(/the business’s name only as a fingerprint\. .*These stay after Reset/);
    // Answers stay on the device: first the project report (D-UX-341) and the DSCR made new (NEW1,
    // docs/WORKED-PAGE.md §4, under `worked:dscr`): the pages and the privacy page say so.
    // MODE1 (ledger UX-20.4b): every tool's answers stay on the device, in one store; a tool's way, Simple or
    // Professional, beside them (`way:<tool>`; the report's older `report-mode` is read once and removed, MODE3). The pages and the privacy page say so.
    expect(read('site/src/fields.tsx')).toMatch(/const store = \(\) => localStorage;/);
    expect(read('site/src/fields.tsx')).toMatch(/export const KEPT_LINE = 'Your answers are saved on this device, in this browser only, until you clear them\.';/);
    expect(text).toMatch(/Every tool saves them in your browser, so you can come back to them, until you press Reset\./);
    expect(text).toMatch(/a tool’s Simple or Expert view/);
    expect(read('site/src/worked/ProFields.tsx')).toMatch(/key = `way:\$\{tool\}`/);
    expect(read('site/src/worked/kept.ts')).toMatch(/const key = `worked:\$\{spec\.tool\}`/);
    expect(read('site/src/dscr/Worked.tsx')).toMatch(/tool: 'dscr'/);
    expect(text).toMatch(/until you press Reset/);
  });
  it('sends to our server only the counts, a statement’s lines and the draft’s inputs', () => {
    const calls = site.filter((f) => /\bfetch\)?\(|sendBeacon/.test(read(f)));
    expect(calls.sort()).toEqual(['site/src/account/api.ts', 'site/src/cma/Read.tsx', 'site/src/counts/Counts.tsx', 'site/src/events.ts', 'site/src/pay.ts', 'site/src/report/Words.tsx']);
    // ANALYTICS1: Rahul's private counts page sends only its key and the period, and keeps only the key (a visitor never meets it).
    expect(read('site/src/counts/Counts.tsx').match(/fetch\([^;]+;/g)).toEqual(['fetch(`${API}/api/stats?days=${days}`, { headers: { authorization: `Bearer ${key}` } });']);
    // PAY1: a payment sends the tool's name, the report's level (PRICE2) and Razorpay's own numbers, never an answer.
    expect(read('site/src/pay.ts').match(/post<[^>]+>\('[^']+', \{[^}]*\}[^)]*\)/g)?.map((c) => c.replace(/^.*?', /, ''))).toEqual(['{ tool, level: o.level, order: o.order, payment: o.payment, signature: o.signature, ...(o.from ? { from: o.from } : {})', '{ tool, level: o.level, order: o.order, ...(o.from ? { from: o.from } : {})', '{ tool, level, ...(from ? { from } : {})']);
    // P1d: asking about an order again after a reload sends the same kind of thing, less the payment's numbers: still no answer, no name.
    // D-BIZ-45: moving a report up a level sends the lower level's pass too; the page says so.
    expect(text).toMatch(/To move a project report up a level, your browser sends the pass for the level paid too/);
    // SUBS8: a plan sends Razorpay the plan, its price and the account's random number; its own calls send the plan and Razorpay's numbers.
    const plan = read('site/src/account/plan.ts');
    expect(plan.match(/post<[^>]+>\('plan-[a-z]+', \{[^}]*\}/g)).toEqual(["post<{ plan?: PlanHeld | null }>('plan-done', { plan: o.plan, order: o.order, payment: o.payment, signature: o.signature }", "post<{ order: string; amount: number; currency: string; key: string }>('plan-order', { plan }"]);
    expect(read('worker/src/plan.ts')).toMatch(/notes: \{ plan: price\.plan, account \}/);
    expect(text).toMatch(/our server tells Razorpay only which plan it is, its price and the account’s random number, never a name/);
    expect(text).toMatch(/two counts, never what they were\. All of it goes when you delete the account/);
    expect(text).toMatch(/our server tells Razorpay only which tool’s document it is \(for the project report, its level\) and its price/);
    expect(read('site/src/cma/Read.tsx')).toMatch(/JSON\.stringify\(\{ lines \}\)/);
    const keys = read('engine/narrative.ts').match(/export interface NarrativeInput \{([^}]+)\}/)?.[1].match(/\w+(?=:)/g);
    expect(keys).toEqual(['name', 'activity', 'address', 'constitution', 'scheme', 'stage', 'products', 'covers', 'finance', 'notes']);
  });
  it('says what an AI draft sends once a page offers it, and not before (COPY6, audit P1-18)', () => {
    // The draft (report/Words.tsx) sends the business's name, address and notes; no page imports it today, so the page
    // says only the AI read. The day a page imports it, the page must name what it sends.
    const offered = site.some((f) => /['"][./]*report\/Words(\.tsx)?['"]/.test(read(f)) || (f.startsWith('site/src/report/') && /['"]\.\/Words(\.tsx)?['"]/.test(read(f))));
    if (offered) expect(text).toContain(DRAFT_SENDS);
    else expect(text).not.toMatch(/\bdraft/i);
    // Every page that can read a statement by AI is named: the CMA and the projections.
    const readers = site.filter((f) => /<ReadStatement\b/.test(read(f))).sort();
    expect(readers).toEqual(['site/src/cma/Front.tsx', 'site/src/projections/Projections.tsx']);
    expect(text).toMatch(/On the CMA and projections pages you may choose to have an AI find the figures/);
  });
  it('logs only the kind of an AI failure, and no request', () => {
    // Every AI call goes through ai.ts (READ1): the route's name, the provider, and a status or an error's kind.
    expect(read('worker/src/ai.ts').match(/console\.\w+\([^\n]*/g)).toEqual([
      "console.error(`${job.name} failed`, 'anthropic', e instanceof Anthropic.APIError ? e.status : (e as Error)?.name);",
      "console.error(`${job.name} failed`, 'gemini', r.status);",
      "console.error(`${job.name} failed`, 'gemini', (e as Error)?.name);",
    ]);
    expect(worker.filter((f) => /console\./.test(read(f))).sort()).toEqual(['worker/src/ai.ts']);
    expect(read('worker/wrangler.jsonc')).toMatch(/"invocation_logs": false/);
  });
});

describe('the privacy page on accounts (SUBS7, D-BIZ-39)', () => {
  const words = (on: boolean) => privacySections(true, false, on).flatMap((s) => s.p.flat()).join(' ');
  const sql = read('worker/migrations-accounts/0001_accounts.sql'), sync = read('site/src/account/sync.ts'), acts = read('site/src/account/account.ts');
  it('says it is not open yet while the switch is off, and gives the section its anchor', () => {
    expect(words(false)).toMatch(/Accounts are being tried and are not open on this site yet/);
    expect(words(true)).not.toMatch(/not open on this site yet/);
    expect(privacySections(true).find((s) => s.id === 'accounts')?.h).toBe('Accounts');
    expect(read('site/src/account/Account.tsx')).toContain('href="/privacy/#accounts"');
  });
  it('asks no email, name, phone or password, and the tables have no place for one', () => {
    expect(words(true)).toMatch(/We ask no email, name, phone or password\./);
    const cols = [...sql.matchAll(/^\s+(\w+) (?:TEXT|INTEGER)/gm)].map((m) => m[1]);
    expect(cols.sort()).toEqual(['account', 'account', 'account', 'alg', 'blob', 'bytes', 'created', 'created', 'created', 'expires', 'hash', 'id', 'id', 'id', 'id', 'id', 'label', 'label', 'public_key', 'recovery_auth', 'recovery_key', 'seen', 'seq', 'seq', 'sign_count', 'size', 'used', 'wrapped']);
  });
  it('sends a record only sealed, under its sealed name, and keeps the session and the code as fingerprints', () => {
    expect(words(true)).toMatch(/encrypted in your browser before they leave it, with a key made on your device\. We keep them encrypted and cannot read them; we cannot even tell one from another by its name/);
    expect(sync).toMatch(/const \{ blob \} = await sealRecord\(k, local\);/);
    expect(sync.match(/push\.push\(\{[^}]*\}\)/g)).toEqual(['push.push({ id: sid, blob: null, base: s!.seq })', 'push.push({ id: sid, blob, base: s?.seq ?? 0 })']);
    // What making an account sends: its random id, the passkey, the key sealed by the passkey and by the code, the device's kind, the words' version.
    expect(acts).toMatch(/d\.post<[^>]+>\('new', \{\s*account, passkey, wrapped: prf \? await wrapByPasskey\(key, prf\) : null,\s*recovery: \{ auth: rec\.auth, key: await wrapByCode\(key, code\) \}, device: deviceOf\(d\), notice: NOTICE,\s*\}\)/);
    const worker = read('worker/src/account.ts');
    expect(worker).toMatch(/sha256Hex\(|hashOf\(|await hash\(/);
    expect(words(true)).toMatch(/only a fingerprint that cannot be turned back into either/);
  });
  it('states the ceilings and the days from the data file', () => {
    expect(words(true)).toMatch(/up to 50 MB, and a document up to 1\.4 MB/);
    expect(words(true)).toMatch(/a device unused for 365 days is signed out by itself/);
    expect(read('worker/src/account.ts')).toMatch(/DELETE FROM sessions WHERE seen < \?'\)\.bind\(now - SESSION_DAYS \* DAY\)/);
  });
  it('says what the bare log keeps and for how long, and the table has no place for more (ACCT2)', () => {
    const safety = read('worker/migrations-accounts/0002_safety.sql');
    const log = safety.match(/CREATE TABLE IF NOT EXISTS account_log \(([\s\S]*?)\n\);/)![1];
    expect([...log.matchAll(/^\s+(\w+) (?:TEXT|INTEGER)/gm)].map((m) => m[1])).toEqual(['at', 'account', 'kind', 'device', 'notice']);
    expect([...safety.matchAll(/ADD COLUMN (\w+)/g)].map((m) => m[1])).toEqual(['passkey']);
    // LOGS1 (D-BIZ-44): one more column, the address, and only sealed (worker/src/log-seal.ts).
    expect([...read('worker/migrations-accounts/0003_logs.sql').matchAll(/ADD COLUMN (\w+)/g)].map((m) => m[1])).toEqual(['address']);
    expect(read('worker/src/account.ts')).toMatch(/const addr = await sealAddress\(env\.LOG_SEAL, ip\);/);
    expect(words(true)).toContain('and the internet address it came from, encrypted with a key kept apart from the database, so the database alone never shows it. We open an address only to look into misuse of an account or when the law requires it.');
    expect(words(true)).toContain(`Each line, its address with it, is kept ${LOG_DAYS} days from its own event, then removed`);
    expect(LOG_DAYS).toBe(366);
    expect(words(true)).toMatch(/Never your browser’s full name or anything you typed\./);
    expect(words(true)).toMatch(/except those short log lines, which are deleted at the end of their retention period/);
    expect(read('worker/src/account.ts')).toMatch(/DELETE FROM account_log WHERE at < \?'\)\.bind\(now - LOG_DAYS \* DAY\)/);
    // Each kind the page names is one the worker logs, and no other.
    const kinds = read('worker/src/account.ts').match(/LOG_KINDS = \[([^\]]+)\]/)![1].match(/'([\w-]+)'/g)!.map((k) => k.slice(1, -1));
    expect(kinds.sort()).toEqual(['deleted', 'export', 'in', 'made', 'out', 'passkey-added', 'passkey-removed', 'recovered', 'refused']);
  });
});

describe('the privacy page on ads and answers (ADS1, D-BIZ-35)', () => {
  const words = (ads: boolean) => privacySections(true, ads).flatMap((s) => s.p.flat()).join(' ');
  it('names Google, third-party vendors, their advertising cookies, both opt-outs and consent in Europe (AdSense 1348695)', () => {
    for (const ads of [false, true]) {
      const t = words(ads);
      expect(t).toMatch(/Third-party vendors, Google among them, use cookies to show ads based on your earlier visits to this site or to other sites/);
      expect(t).toMatch(/Google’s advertising cookies let it and its partners show you ads based on your visits here and elsewhere/);
      expect(t).toContain('[Ads Settings](https://adssettings.google.com/)');
      expect(t).toContain('[aboutads.info](https://www.aboutads.info/choices/)');
      expect(t).toMatch(/European Economic Area, the United Kingdom or Switzerland, Google’s own consent message/);
      expect(t).toMatch(/We set no cookies of our own/);
    }
    expect(words(false)).toMatch(/^.*No page carries ads yet/);
    expect(words(true)).not.toMatch(/No page carries ads yet/);
    expect(read('site/src/pages/privacy.astro')).toMatch(/privacySections\(COUNTING, ADS_ON\)/);
  });
  it('narrows the footer’s promise to the tools', () => {
    expect(read('site/src/Base.astro')).toMatch(/to make the tools better\. The tools set no cookies\.'/);
  });
  it('says the officer answers within 30 days, and leaves no blank', () => {
    expect(ANSWER_DAYS).toBe(30);
    expect(words(true)).toMatch(/They will answer within 30 days\./);
    expect(words(true)).not.toMatch(/\{gap:/);
  });
});
