import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ACCOUNTS from '../engine/data/accounts.json';
import { clientLines, madeThisMonth } from '../site/src/account/dashboard';
import { ACCOUNT_BOOT, FLAG } from '../site/src/account/flag';
import type { ClientRecord, PaperRecord } from '../site/src/clients/store';

// ACCT3: the account page (/account/) and the header's way to it on every page.
const read = (p: string) => readFileSync(p, 'utf8');

const client = (id: string, name: string, updated: string, example = false): ClientRecord => ({
  id, kind: 'client', client: id, updated, version: 1,
  body: { name, borrower: 'business', trade: 'Bakery', place: 'Pune', books: [], ...(example ? { example: true } : {}) },
} as unknown as ClientRecord);
const paper = (id: string, of: string, tool: string, updated: string): PaperRecord => ({
  id, kind: 'paper', client: of, updated, version: 1, body: { project: 'p', tool, no: '1', v: 1, date: updated.slice(0, 10), state: 'final' },
} as unknown as PaperRecord);

describe('the clients on the account page', () => {
  it('puts the most recently busy first, each with its newest document', () => {
    const cs = [client('a', 'Asha Bakers', '2026-12-01T10:00:00Z'), client('b', 'Bharat Tiles', '2026-12-10T10:00:00Z'), client('c', 'Chetan Mills', '2026-11-01T10:00:00Z', true)];
    const ps = [paper('p1', 'a', 'dscr', '2026-12-05T10:00:00Z'), paper('p2', 'a', 'report', '2026-12-12T09:00:00Z'), paper('p3', 'c', 'cma', '2026-11-02T10:00:00Z')];
    const lines = clientLines(cs, ps);
    expect(lines.map((l) => l.name)).toEqual(['Asha Bakers', 'Bharat Tiles', 'Chetan Mills']);
    expect(lines[0].latest).toEqual({ tool: 'report', at: '2026-12-12T09:00:00Z' });
    expect(lines[1].latest).toBeUndefined();
    expect(lines[2]).toMatchObject({ sample: true, latest: { tool: 'cma' } });
  });
  it('breaks a tie by name, and holds a client with no document', () => {
    const t = '2026-12-01T10:00:00Z';
    expect(clientLines([client('z', 'Zeta', t), client('y', 'Alpha', t)], []).map((l) => l.name)).toEqual(['Alpha', 'Zeta']);
    expect(clientLines([], [])).toEqual([]);
  });
  it('counts the documents made in this month only', () => {
    const now = new Date(2026, 11, 14, 12);
    const ps = [paper('1', 'a', 'dscr', new Date(2026, 11, 1, 0, 5).toISOString()), paper('2', 'a', 'dscr', new Date(2026, 11, 14, 11).toISOString()),
      paper('3', 'a', 'dscr', new Date(2026, 10, 30, 23, 55).toISOString()), paper('4', 'a', 'dscr', new Date(2025, 11, 10).toISOString())];
    expect(madeThisMonth(ps, now)).toBe(2);
    expect(madeThisMonth([], now)).toBe(0);
  });
});

describe('Sign in and Sign up on every page', () => {
  const base = read('site/src/Base.astro'), links = read('site/src/AccountLinks.astro'), css = read('site/src/global.css');
  it('sit in the header of every page, while accounts are open', () => {
    expect(ACCOUNTS.live).toBe(true);
    expect(base).toMatch(/<ToolsMenu part="button" \/>\s*<AccountLinks here=\{here\} \/>/);
    expect(links).toMatch(/href="\/account\/#in"[^>]*data-account-out/);
    expect(links).toMatch(/href="\/account\/#new"[^>]*data-account-out/);
    expect(links).toMatch(/href="\/account\/"[^>]*data-account-in/);
    expect(links).toContain('ACCOUNTS.live');
  });
  it('on a phone, sit in the Tools sheet, so the bar keeps the logo clear', () => {
    // Review of 14-12-2026: a person icon in the phone bar ran over the logo beside "Project report" at 360 px.
    const menu = read('site/src/ToolsMenu.astro');
    expect(links).toMatch(/data-account-links/);
    expect(links).toMatch(/max-sm:hidden" data-account-links/);
    expect(menu).toMatch(/ACCOUNTS\.live && <div class="[^"]*sm:hidden"/);
    expect(menu).toMatch(/href="\/account\/#in" data-account-out data-testid="menu-signin"/);
    expect(menu).toMatch(/href="\/account\/" data-account-in data-testid="menu-account"/);
  });
  it('show the right ones before the page paints, from one flag on the device', () => {
    expect(base).toContain('<script is:inline set:html={ACCOUNT_BOOT}></script>');
    expect(ACCOUNT_BOOT).toContain(JSON.stringify(FLAG));
    expect(css).toMatch(/html:not\(\[data-account='in'\]\) \[data-account-in\],\s*html\[data-account='in'\] \[data-account-out\] \{ display: none !important; \}/);
    // The boot runs where storage is refused, and sets the mark only for a device signed in.
    const root = { dataset: {} as Record<string, string> };
    const run = (stored: string | null, throws = false) => {
      root.dataset = {};
      new Function('localStorage', 'document', ACCOUNT_BOOT)({ getItem: () => { if (throws) throw new Error('no'); return stored; } }, { documentElement: root });
      return root.dataset.account;
    };
    expect(run('1')).toBe('in');
    expect(run(null)).toBeUndefined();
    expect(run('1', true)).toBeUndefined();
  });
  it('lead to the account page, which shows what is kept before an account is made', () => {
    expect(read('site/src/pages/account.astro')).toContain('<AccountPage client:load />');
    const page = read('site/src/account/Dashboard.tsx');
    expect(page.indexOf('<Kept')).toBeGreaterThan(-1);
    expect(page.indexOf('<Kept')).toBeLessThan(page.indexOf('data-testid="account-make"'));
    expect(read('site/src/seo/catalog.ts')).toContain("path: '/account/'");
    expect(read('site/src/pages/site-map.astro')).toContain('siteMapGroups()');
  });
});
