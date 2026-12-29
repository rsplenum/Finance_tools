/**
 * ELIG13 (EL-17), on the desk since DESK-ELIG. The engine's `questions(input)` is still the one map; the steps
 * (site/src/eligibility/steps.ts) only place what it asks. So, for the default case, the extreme case and half-filled
 * ones: every question the engine asks has exactly one box, on one step; every figure of an income says a month or a
 * year; and an edit to a list (an income or an applicant removed) leaves no question without its box.
 *
 * The cases are fictional: R1 is Rahul's two-applicant case of tests/eligibility.test.ts; the four applicants with six
 * incomes each are docs/rows/elig13/case-four-applicants.json (EL-18: "use this case as the extreme walk").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eligibility, questions, type EligInput, type Question } from '../engine/eligibility';
import { D, applicantsOf, key } from '../site/src/eligibility/ask';
import { LAST, canvasStops, leftAt, rowsOf, type Stop } from '../site/src/eligibility/steps';

const TODAY = '2026-10-02';
const R1: EligInput = {
  loan: 'home', purpose: 'ready', today: TODAY, joint: true,
  applicants: [
    { dob: '1976-10-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } },
    { dob: '1966-10-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } },
  ],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000,
} as EligInput;

/** The four-applicant case as the page keeps it: the prototype's name of a source is `source`; a rent has its maintenance. */
function four(): EligInput {
  const I = JSON.parse(readFileSync('docs/rows/elig13/case-four-applicants.json', 'utf8')).input;
  I.today = TODAY;
  for (const a of I.applicants) for (const l of a.incomes) {
    if (l.name) l.source = l.name;
    delete l.name; delete l.since; delete l.own;
    if (l.kind === 'rent' && l.upkeep === undefined) l.upkeep = 24000;
  }
  return I as EligInput;
}

/** The walk's own boxes, beyond the engine's: the retirement age and the loan in mind. Each writes where the engine reads it, and none is owed. */
const EXTRA = new Set(['retireAge', 'wanted', 'years', 'afford']);
/** What the engine asks and where the walk draws it. */
function drawn(I: EligInput) {
  const steps = questions(I), stops = canvasStops(steps, I, applicantsOf(I));
  const asked = steps.flatMap((s) => s.questions).filter((q) => q.id !== 'streams');
  return { steps, stops, asked, boxes: stops.flatMap((s) => s.qs).filter((q) => q.id !== 'streams') };
}
const sorted = (qs: Question[]) => qs.map(key).sort();
const owed = (qs: Question[]) => qs.filter((q) => !q.answered && !q.optional).length;
const rows = (s: Stop, I: EligInput) => (s.kind === 'grid' ? rowsOf(I.applicants[s.who! - 1]?.incomes ?? []) : []);

function holds(I: EligInput) {
  const { steps, stops, asked, boxes } = drawn(I), theirs = new Set(asked.map(key));
  // One box a question: none lost, none drawn twice, each key its own; anything more is one of the walk's own boxes, free to stay blank.
  const own = boxes.filter((q) => !theirs.has(key(q)));
  expect(sorted(boxes.filter((q) => theirs.has(key(q))))).toEqual(sorted(asked));
  expect(new Set(boxes.map(key)).size).toBe(boxes.length);
  for (const q of own) { expect(EXTRA.has(q.id), key(q)).toBe(true); expect(q.optional, key(q)).toBe(true); }
  // Every step of the engine's stands on a screen; a screen's id is its own, and the answer comes last.
  for (const st of steps) if (st.questions.length && st.id !== 'newLoan') expect(stops.some((s) => s.steps.includes(st.id)), st.id).toBe(true);
  expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length);
  expect(stops[stops.length - 1].id).toBe(LAST);
  // An applicant's questions stand on that applicant's screens.
  for (const s of stops) if (s.who) for (const q of s.qs) expect(q.who ?? s.who, key(q)).toBe(s.who);
  // What is left to fill is what the engine has not been told, step by step.
  expect(stops.reduce((n, s) => n + leftAt(s), 0)).toBe(owed(steps.flatMap((s) => s.questions)));
  // A month or a year, said: every figure on an income's row carries its period (EL-17).
  for (const s of stops) if (s.kind === 'grid') for (const q of s.qs) if (q.line !== undefined) {
    const d = D(q, structuredClone(I), TODAY);
    if (d.type === 'money') expect(d.per, key(q)).toMatch(/^per (month|year)$/);
  }
  // Every figure asked of an income has that income's row to stand in, whether or not the engine asks anything of the others yet.
  for (const s of stops) if (s.kind === 'grid') for (const q of s.qs) if (q.line !== undefined && !['addback', 'future', 'lease'].includes(I.applicants[s.who! - 1]?.incomes[q.line]?.kind ?? '')) expect(rows(s, I).some((x) => x.k === q.line), key(q)).toBe(true);
}

describe('the walk places every question the engine asks', () => {
  it('nothing typed: the loan alone', () => {
    const I = { applicants: [{ incomes: [] }], today: TODAY } as unknown as EligInput;
    holds(I);
    expect(drawn(I).boxes.map((q) => q.id)).toEqual(['loan']);
  });

  it('case R1, the default path: one box a question, and the answer it had on the cards', () => {
    holds(R1);
    expect(drawn(R1).stops.map((s) => s.id)).toEqual(['loan', 'purpose', 'mind', 'who', 'p1', 'g1', 'p2', 'g2', 'property', 'newLoan', 'ways', LAST]);
    expect(drawn(R1).stops.reduce((n, s) => n + leftAt(s), 0)).toBe(0);
    // 1,40,52,000: worked by hand in tests/eligibility.test.ts (case R1) and by the twin.
    const e = eligibility(R1);
    expect(e.ways[e.main!]!.largest).toBe(14052000);
  });

  it('the extreme: four applicants, six incomes each', () => {
    const I = four();
    holds(I);
    const { stops, boxes } = drawn(I);
    expect(stops.filter((s) => s.kind === 'person').length).toBe(4);
    expect(stops.flatMap((s) => rows(s, I)).length).toBe(24);
    expect(boxes.length).toBeGreaterThan(120);
    expect(stops.reduce((n, s) => n + leftAt(s), 0)).toBe(0);
  });

  it('half-filled: the walk holds at every step of filling the extreme case', () => {
    const full = four();
    // Applicants one at a time, then each applicant's incomes one at a time, their ticks and figures as they come.
    for (let n = 1; n <= full.applicants.length; n++) {
      for (let k = 0; k <= full.applicants[n - 1].incomes.length; k++) {
        const I = structuredClone(full);
        I.applicants = I.applicants.slice(0, n);
        I.applicants[n - 1].incomes = I.applicants[n - 1].incomes.slice(0, k);
        holds(I);
      }
    }
    // Ticks not given yet; a retiring income with no retirement age; figures wiped.
    const noTicks = structuredClone(full); for (const l of noTicks.applicants[0].incomes) { delete l.verifiable; delete l.continuous; }
    holds(noTicks);
    const noAge = structuredClone(full); for (const a of noAge.applicants) delete a.retireAge;
    holds(noAge);
    const bare = structuredClone(full); for (const a of bare.applicants) a.incomes = a.incomes.map((l) => ({ kind: l.kind, verifiable: true, continuous: true }));
    holds(bare);
    expect(drawn(bare).stops.reduce((n, s) => n + leftAt(s), 0)).toBeGreaterThan(20);
    // Early answers taken away: what they opened goes with them.
    for (const drop of ['purpose', 'joint', 'anyRunning', 'letting', 'asset', 'ratePct'] as const) { const I = structuredClone(full); delete I[drop]; holds(I); }
  });

  it('an edit to a list leaves no question without its box', () => {
    const full = four();
    for (let w = 0; w < full.applicants.length; w++) {
      const gone = structuredClone(full); gone.applicants.splice(w, 1); holds(gone);
      for (let k = 0; k < full.applicants[w].incomes.length; k++) { const I = structuredClone(full); I.applicants[w].incomes.splice(k, 1); holds(I); }
    }
    const alone = structuredClone(full); alone.applicants = alone.applicants.slice(0, 1); alone.joint = false; holds(alone);
    const added = structuredClone(full); added.applicants[0].incomes.push({ kind: 'rent', verifiable: true, continuous: true }); holds(added);
    expect(drawn(added).stops.reduce((n, s) => n + leftAt(s), 0)).toBeGreaterThan(0);
  });

  it('the pension loan asks no list of incomes: its pension is a plain box', () => {
    const I = { loan: 'pension', today: TODAY, applicants: [{ dob: '1964-10-01', incomes: [] }] } as unknown as EligInput;
    holds(I);
    const { stops, boxes } = drawn(I);
    expect(stops.every((s) => s.kind !== 'grid')).toBe(true);
    expect(boxes.some((q) => q.id === 'pension')).toBe(true);
  });
});
