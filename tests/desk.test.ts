/**
 * The credit officer's desk (site/src/desk), read through its own interface by a tool that is not the project report: a
 * schedule with no benchmark, no cover and no page of assumptions, as docs/DESK-ROLLOUT.md has the last port. What the
 * project report draws with it is in report-wave4.test.ts and scripts/report-walk.mjs.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { h, type VNode } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import { brief, DeskFoot, hintsOn, inLakhs, monthRead, monthSaid, monthsText, officerSays, padTabs, tabAt, useDesk, viability, type DeskConfig, type OfficerAdapter, type OfficerAsked } from '../site/src/desk';
import { Notepad } from '../site/src/desk/Notepad';
import { CockpitDesk, keepsOn, openSaid, type CockpitAdapter } from '../site/src/desk/Cockpit';

const LITE: DeskConfig<'loan' | 'terms' | 'answer'> = { pre: 'lite', steps: ['loan', 'terms', 'answer'], answer: 'answer', pages: ['notes', 'glance'] };
const ask: OfficerAsked = { id: 'hold', step: 'terms', box: 'fld-hold', tone: 'ask', brief: 'Moratorium past the tenure', eq: 'Moratorium 24 months > tenure 12 months', says: 'No instalment falls in it.', question: 'Which of the two is right?' };
const officer = (o: Partial<OfficerAdapter> = {}): OfficerAdapter => ({
  queries: [], left: 1, figures: false, toNext: () => {}, known: { kpis: [] },
  parts: [{ id: 'loan', name: 'The loan', steps: ['loan'], left: 1, added: [], loose: [], blanks: [{ key: 'rate', label: 'Interest rate', wanted: true, go: () => {} }],
    lines: [{ key: 'amount', label: 'Loan amount', value: '₹25,00,000', go: () => {}, asks: [] } as unknown as OfficerAdapter['parts'][number]['lines'][number]] }], ...o });
const drawn = (o?: Partial<OfficerAdapter>, config: DeskConfig<'loan' | 'terms' | 'answer'> = LITE) => {
  const Tool = () => { const desk = useDesk(config, { next: () => 'terms', empty: () => [] }), pane = desk.pane(officer(o));
    return h('div', { ref: desk.root }, pane.rail, pane.phoneBar, h(DeskFoot as (p: object) => VNode, { pre: config.pre, desk, next: 'terms' })); };
  return renderToString(h(Tool, {})); };

describe('the notepad turns to the page the reader needs', () => {
  const at = { pages: LITE.pages, atAnswer: false, figures: true, gated: false };
  it('case notes on the way, At a glance at the answer, and the reader’s own pick over both', () => {
    expect(tabAt(at)).toBe('notes');
    expect(tabAt({ ...at, atAnswer: true })).toBe('glance');
    expect(tabAt({ ...at, atAnswer: true, figures: false })).toBe('notes');
    expect(tabAt({ ...at, atAnswer: true, picked: 'notes' })).toBe('notes');
  });
  it('never to a page the tool leaves out, nor to the report while the case does not stand', () => {
    expect(tabAt({ ...at, picked: 'assumed' })).toBe('notes');
    expect(tabAt({ ...at, atAnswer: true, picked: 'report', pages: ['notes', 'glance', 'report'], gated: true })).toBe('glance');
    expect(tabAt({ ...at, atAnswer: true, pages: ['notes'] })).toBe('notes');
  });
  it('keeps the four pages in their order whatever order a tool names them in', () => {
    expect(padTabs(['report', 'notes', 'glance', 'assumed']).map((t) => t.id)).toEqual(['notes', 'glance', 'assumed', 'report']);
    expect(padTabs(LITE.pages).map((t) => t.id)).toEqual(['notes', 'glance']);
  });
});

describe('the officer’s bar on a phone', () => {
  it('says how far the notes have come, then the gravest question, then the answer', () => {
    expect(officerSays(officer(), false)).toMatchObject({ answered: 1, of: 2, status: 'Officer\'s notes · 1/2 answered · Consistent' });
    expect(officerSays(officer(), false).alert).toBeUndefined();
    expect(officerSays(officer({ queries: [ask] }), false)).toMatchObject({ alert: 'Moratorium past the tenure', tone: 'ask' });
    // A case the engine gives no figure for is never called consistent.
    expect(officerSays(officer({ stuck: 'No surplus is left.' }), false).status).toBe('Officer\'s notes · 1/2 answered · No figure yet');
    expect(drawn({ stuck: 'No surplus is left.' })).not.toContain('Consistent');
    expect(officerSays(officer({ verdict: 'EMI ₹53,118' }), true).status).toBe('EMI ₹53,118');
    expect(officerSays(officer({ verdict: 'EMI ₹53,118' }), false).status).toContain('answered');
  });
});

describe('a tool whose picture stands before its answer (DESK-EST)', () => {
  const live = () => h('p', { 'data-testid': 'lite-live' }, 'The home, drawn');
  it('leads with At a glance on the steps it names, once there are figures, and never over the reader’s own pick', () => {
    const at = { pages: LITE.pages, atAnswer: false, figures: true, gated: false, lead: true };
    expect([tabAt(at), tabAt({ ...at, figures: false }), tabAt({ ...at, picked: 'notes' })]).toEqual(['glance', 'notes', 'notes']);
    expect(drawn({ figures: true, live, lead: true })).toContain('data-testid="lite-live"');
    expect(drawn({ figures: true, live })).not.toContain('data-testid="lite-live"');
  });
  it('says the figure on the phone’s bar from the first step that has one', () => {
    expect(officerSays(officer({ live, verdict: 'About ₹13.07 lakh' }), false).status).toBe('About ₹13.07 lakh');
    expect(officerSays(officer({ live }), false).status).toContain('1/2 answered');
  });
  it('counts answers alone: not what is worked out from them, nor a figure it cannot read', () => {
    const [p] = officer().parts, told = { ...p.lines[0], key: 'rooms', told: true };
    expect(officerSays(officer({ parts: [{ ...p, lines: [...p.lines, told] }] }), false)).toMatchObject({ answered: 1, of: 2 });
  });
  it('opens an assumption’s whole reason and source on a tap, and says so once', () => {
    const row = (id: string, more?: string) => ({ id, what: 'Ceiling height', value: '10 ft', reason: 'Most homes are built to it.', ...(more ? { more } : {}) });
    const page = (rows: object[]) => renderToString(h(Notepad as (p: object) => VNode, { tab: 'assumed', onTab: () => {}, page: '', onPage: () => {}, open: true, onClose: () => {}, head: null, tabs: padTabs(['notes', 'assumed']), step: 'loan', answered: 1, of: 2, onLit: () => {},
      officer: officer({ assumed: { lines: [], rows: rows as never, editLine: () => undefined, editRow: () => undefined } }) }));
    const html = page([row('a', 'NBC 2016'), row('b', 'IS 456')]);
    expect(html.match(/class="pad-cue"/g)).toHaveLength(1); expect(html).not.toContain('NBC 2016');
    expect(page([row('a')])).not.toContain('pad-cue');
  });
});

describe('a tool that leaves parts out', () => {
  const html = drawn();
  it('draws the pages it keeps and no other', () => {
    for (const t of ['notes', 'glance']) expect(html).toContain(`data-testid="pad-tab-${t}"`);
    for (const t of ['assumed', 'report']) expect(html).not.toContain(`data-testid="pad-tab-${t}"`);
    expect(html).toContain('₹25,00,000'); expect(html).toContain('data-testid="pad-empty"'); expect(html).not.toMatch(/undefined|NaN/);
  });
  it('has the officer’s bar and Continue under its own name', () => { expect(html).toContain('data-testid="officer-bar"'); expect(html).toContain('data-testid="lite-next"'); expect(html).not.toContain('rep-next'); });
  it('keeps the report’s page and says why it is shut while the case does not stand', () => {
    const shut = drawn({ gate: 'Fix the tenure first' }, { ...LITE, pages: ['notes', 'glance', 'report'] });
    expect(shut).toContain('data-testid="pad-gate"'); expect(shut).toContain('Fix the tenure first'); expect(shut).toMatch(/pad-tab-report"[^>]*aria-disabled="true"|aria-disabled="true"[^>]*pad-tab-report"/);
  });
});

describe('a query open on the case (UX-97.1)', () => {
  const q: OfficerAsked = { ...ask, glance: 'Moratorium is 12 months above the 12-month tenure' };
  it('has a card of its own for Review to land on, and its line on At a glance too', () => {
    const parts = officer().parts.map((p) => ({ ...p, loose: [q] })), sides = { leftTitle: 'Cost', leftRows: [], leftTotal: { label: 'Total', amount: '₹30,00,000' }, rightTitle: 'Means', rightRows: [{ key: 'loan', label: 'Loan', amount: '₹30,00,000' }], rightTotal: { label: 'Total', amount: '₹30,00,000' } } as never;
    expect(drawn({ queries: [q], parts })).toMatch(/data-ask="hold"/);
    const first = { ...LITE, steps: ['answer', 'loan', 'terms'] as ('loan' | 'terms' | 'answer')[] };
    expect(drawn({ queries: [q], figures: true, known: { kpis: [], sides } }, first)).toContain(q.glance);
    expect(drawn({ queries: [ask], figures: true, known: { kpis: [], sides } }, first)).not.toContain('data-testid="pad-under"');
  });
});

describe('the viability gate', () => {
  it('holds the page to what mends it once there are figures that do not stand', () => {
    expect(viability({ stands: true, figures: true, bought: false })).toEqual({ viable: true, gated: false });
    expect(viability({ stands: false, figures: true, bought: false })).toEqual({ viable: false, gated: true });
    expect(viability({ stands: false, figures: false, bought: false })).toEqual({ viable: false, gated: false });
    expect(viability({ stands: false, figures: false, deficit: true, bought: false })).toEqual({ viable: false, gated: true });
  });
  it('leaves a paid document with its buyer', () => { expect(viability({ stands: false, figures: true, bought: true }).gated).toBe(false); });
});

describe('the cockpit without its extras', () => {
  const bare: CockpitAdapter = { pre: 'lite', id: 'answer', title: 'Make it work', paper: 'schedule', mend: true, gated: false, ok: true, count: 'The loan is repaid in full', moved: false,
    onBack: () => {}, onUse: () => {}, changes: [], checks: [], benchmarks: { onSet: () => {} },
    levers: [{ id: 'own', name: 'Yours to change', levers: [{ id: 'amount', head: 'Loan amount', short: 'Loan', value: 5, set: () => {}, m: { min: 0, max: 10, move: '₹5 lakh', fig: { n: '₹5.0', unit: 'lakh' } } as never }] }] };
  it('draws the sliders alone, with no stance, version or cushion', () => {
    const html = renderToString(h(CockpitDesk, bare));
    expect(html).toContain('data-testid="lite-lever-amount"'); expect(html).toContain('Your schedule stays as it is until you use a change.');
    for (const t of ['versions', 'stance', 'cushion']) expect(html).not.toMatch(new RegExp(`data-testid="lite-${t}("|-(?!says))`));
  });
  it('offers no button until something is tried, and says the changes are used (UX-100)', () => {
    const with_ = (o: Partial<CockpitAdapter>) => renderToString(h(CockpitDesk, { ...bare, ...o })), changes = [{ key: 'tenure', label: 'Tenure', was: '60 months', now: '84 months' }];
    for (const html of [with_({}), with_({ changes })]) expect(html).not.toMatch(/lite-plan-(use|back)|Use these changes<|>Reset</);
    expect(with_({ changes }).replace(/<[^>]+>/g, '')).toContain('✓ Changes used in your schedule.');
    expect(with_({ moved: true })).toMatch(/lite-plan-use[\s\S]*lite-plan-back/);
  });
  it('has no shortfall by year and no list of its sliders’ limits, on any tool (UX-100)', () => {
    for (const f of ['desk', 'dscr', 'cma', 'report', 'eligibility'].map((d) => readFileSync(`site/src/${d}/Cockpit.tsx`, 'utf8'))) expect(f).not.toMatch(/Shortfall, year by year|Limits on the sliders|cock-why|-limits"/);
  });
  it('shuts the cushion while gated, and opens it once the sliders mend the case', () => {
    const with_ = (o: Partial<CockpitAdapter>) => renderToString(h(CockpitDesk, { ...bare, cushion: { waiting: true }, ...o }));
    expect(with_({ gated: true, ok: false })).not.toContain('lite-cushion');
    expect(with_({ gated: true, ok: true, moved: true })).toContain('lite-cushion');
    expect(with_({ gated: true, ok: true, moved: true })).toContain('Use these changes to open the schedule.');
  });
  it('says the checks still open under a full pass, and nothing when none is or a ratio misses (UX-97.1c)', () => {
    const row = (id: string, verdict: 'meets' | 'misses') => ({ id, label: id, level: '1.25 or more', worst: '1.50', verdict, bar: undefined, at: '' }) as never;
    const with_ = (o: Partial<CockpitAdapter>) => renderToString(h(CockpitDesk, { ...bare, checks: [row('a', 'meets'), row('b', 'meets')], asks: { n: 1, onReview: () => {} }, ...o }));
    expect(with_({}).replace(/<[^>]+>/g, '')).toContain('Both ratios pass · 1 officer check open above');
    expect(with_({ asks: { n: 0, onReview: () => {} } })).not.toContain('lite-plan-asks');
    expect(with_({ ok: false, checks: [row('a', 'meets'), row('b', 'misses')] })).not.toContain('lite-plan-asks');
    expect([openSaid(8, 1), openSaid(8, 2), openSaid(1, 1)]).toEqual(['All 8 ratios pass · 1 officer check open', 'All 8 ratios pass · 2 officer checks open', 'The ratio passes · 1 officer check open']);
  });
  it('never shows a Keep as entered lock with none of its sliders on the desk (UX-97.3)', () => {
    const keep = (id: string, levers: string[]) => ({ id, name: id, levers, on: false, toggle: () => {} }), keeps = [keep('money', ['own', 'amount']), keep('sales', ['sales']), keep('terms', [])];
    expect(keepsOn(keeps, bare.levers).map((k) => k.id)).toEqual(['money']);
    expect(keepsOn(keeps, [])).toEqual([]);
    const html = renderToString(h(CockpitDesk, { ...bare, stances: { found: {}, done: true, moved: false, onPick: () => {}, keeps } as never }));
    expect(html).toContain('money'); expect(html).not.toContain('Keep as entered: sales'); expect(html).not.toMatch(/>sales</);
  });
  it('keeps a held slider on the desk at its figure, and it does not move', () => {
    const held = { ...bare.levers[0], levers: [{ ...bare.levers[0].levers[0], held: true }] }, html = renderToString(h(CockpitDesk, { ...bare, levers: [held] }));
    expect(html).toContain('data-testid="lite-lever-amount"'); expect(html).toContain('aria-disabled="true"'); expect(html).toContain('Kept as entered');
  });
});

describe('what every box shares', () => {
  it('says an amount short, and whole on the phone’s bar', () => {
    expect(inLakhs(5059000)).toBe('₹50.59 lakh'); expect(inLakhs(15800000)).toBe('₹1.58 crore');
    expect(brief(2410000)).toBe('₹24.1 L'); expect(brief(12500000)).toBe('₹1.25 Cr'); expect(brief(99999)).toBe('₹99,999');
  });
  it('reads a month as MM-YYYY or Mon YYYY, and says how to type one it cannot', () => {
    for (const t of ['03-2027', '3/2027', '2027-03', 'Mar 2027']) expect(monthRead(t), t).toEqual({ ym: '2027-03', long: 'March 2027', short: 'Mar 2027' });
    for (const t of ['13-2027', 'soon', '']) expect(monthRead(t), t).toBeUndefined();
    expect(monthSaid('03-2027', 'First sales')).toBe('March 2027'); expect(monthSaid('', 'First sales')).toBeUndefined(); expect(monthSaid('13-2027', 'First sales')).toBeTruthy();
  });
  it('shows the hints always in the Simple way, on a tick in the other', () => { expect([hintsOn(false), hintsOn(true), hintsOn(true, true)]).toEqual([true, false, true]); expect(monthsText(1)).toBe('1 month'); });
});

describe('every tool on the desk keeps to it (DESK-ELIG)', () => {
  const TOOLS = { dscr: 'dscr', cma: 'cma', report: 'report', eligibility: 'eligibility' };
  /** A cost or a plan has no ratio to hold to, so these two take the desk without a cockpit (docs/DESK-ROLLOUT.md). */
  const PLAIN = ['schedule', 'estimate'];
  const of = (dir: string) => readdirSync(`site/src/${dir}`).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(`site/src/${dir}/${f}`, 'utf8')] as const);
  it.each(Object.keys(TOOLS))('%s mounts the shared desk and its cockpit', (dir) => {
    const all = of(dir).map(([, t]) => t).join('\n');
    expect(all).toMatch(/useDesk[<(]/); expect(all).toContain('<CockpitDesk'); expect(all).toContain('<DeskFoot');
  });
  it.each(PLAIN)('%s mounts the shared desk, with no cockpit', (dir) => {
    const all = of(dir).map(([, t]) => t).join('\n');
    expect(all).toMatch(/useDesk[<(]/); expect(all).toContain('<DeskFoot'); expect(all).not.toContain('<CockpitDesk');
  });
  it.each(['eligibility', ...PLAIN])('%s has no rail, sheet, bar, notepad or board of its own', (dir) => {
    for (const [f, t] of of(dir)) expect(t, f).not.toMatch(/StepBar|usePull|LedgerPile|GlancePage|CoverPick|<PaperPages|canvas\.css|class="(officer-bar|cock-card|cock-lever|pad-tab)/);
  });
});
