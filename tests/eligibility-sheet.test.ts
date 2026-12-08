/**
 * ELIG13 (EL-17): the eligibility as one sheet. The engine's `questions(input)` is still the one map; the sheet
 * (site/src/eligibility/Sheet.tsx) only places what it asks. So, for the default case, the extreme case and half-filled
 * ones: every question the engine asks has exactly one box, in a section; every figure of an income says a month or a
 * year; and an edit to a list (an income or an applicant removed) leaves no question without its box.
 *
 * The cases are fictional: R1 is Rahul's two-applicant case of tests/eligibility.test.ts; the four applicants with six
 * incomes each are docs/rows/elig13/case-four-applicants.json (EL-18: "use this case as the extreme walk").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eligibility, questions, type EligInput, type Question } from '../engine/eligibility';
import { D, applicantsOf, key } from '../site/src/eligibility/ask';
import { leftIn, placed, secId, sections } from '../site/src/eligibility/Sheet';

const TODAY = '2026-10-02';
const R1: EligInput = {
  loan: 'home', purpose: 'ready', today: TODAY, joint: true,
  applicants: [
    { dob: '1976-10-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } },
    { dob: '1966-10-01', incomes: [{ kind: 'profession', verifiable: true, continuous: true, amount: 900000, depreciation: 0, hasPrior: false }], itr: { tax: 0 } },
  ],
  anyRunning: false, letting: false, asset: { value: 50000000, marginPct: 20 }, ratePct: 8.5, wanted: 20000000,
} as EligInput;

/** The four-applicant case as the sheet keeps it: the prototype's name of a source is `source`; a rent has its maintenance. */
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

/** What the engine asks and where the sheet draws it. */
function drawn(I: EligInput) {
  const steps = questions(I), secs = sections(steps, applicantsOf(I));
  const asked = steps.flatMap((s) => s.questions).filter((q) => q.id !== 'streams');
  const boxes = secs.flatMap((s) => { const p = placed(s, I); return [...p.before.filter((q) => q.id !== 'streams'), ...p.rows.flatMap((r) => r.qs), ...p.after]; });
  return { steps, secs, asked, boxes };
}
const sorted = (qs: Question[]) => qs.map(key).sort();

function holds(I: EligInput) {
  const { steps, secs, asked, boxes } = drawn(I);
  // One box a question: none lost, none drawn twice, each key its own.
  expect(sorted(boxes)).toEqual(sorted(asked));
  expect(new Set(boxes.map(key)).size).toBe(boxes.length);
  // Every step sits in one section, in the engine's order; a section's id is its link's.
  expect(secs.flatMap((s) => s.steps)).toEqual(steps);
  expect(new Set(secs.map((s) => s.id)).size).toBe(secs.length);
  for (const s of secs) for (const st of s.steps) expect(secId(st)).toBe(s.id);
  // What is left to fill is what the engine has not been told, section by section.
  expect(secs.reduce((n, s) => n + leftIn(s), 0)).toBe(steps.flatMap((s) => s.questions).filter((q) => !q.answered && !q.optional).length);
  // A month or a year, said: every figure on an income's row carries its period (EL-17).
  for (const s of secs) for (const r of placed(s, I).rows) for (const q of r.qs) {
    const d = D(q, structuredClone(I), TODAY);
    if (d.type === 'money') expect(d.per, `${key(q)} of a ${r.l.kind}`).toMatch(/^a (month|year)$/);
  }
  // Every income picked has its row, whether or not the engine asks anything of it yet.
  for (const s of secs) {
    const p = placed(s, I);
    if (p.listed) expect(p.rows.length).toBe((I.applicants[s.steps[0].who! - 1]?.incomes ?? []).filter((l) => !['addback', 'future', 'lease'].includes(l.kind)).length);
  }
}

describe('the eligibility sheet places every question the engine asks', () => {
  it('nothing typed: the loan alone', () => {
    const I = { applicants: [{ incomes: [] }], today: TODAY } as unknown as EligInput;
    holds(I);
    expect(drawn(I).boxes.map((q) => q.id)).toEqual(['loan']);
  });

  it('case R1, the default path: one box a question, and the answer it had on the cards', () => {
    holds(R1);
    expect(drawn(R1).secs.map((s) => s.id)).toEqual(['sec-loan', 'sec-applicant1', 'sec-applicant2', 'sec-running', 'sec-home', 'sec-ways']);
    expect(leftIn({ steps: questions(R1) })).toBe(0);
    // 1,40,52,000: worked by hand in tests/eligibility.test.ts (case R1) and by the twin.
    const e = eligibility(R1);
    expect(e.ways[e.main!]!.largest).toBe(14052000);
  });

  it('the extreme: four applicants, six incomes each', () => {
    const I = four();
    holds(I);
    const { secs, boxes } = drawn(I);
    expect(secs.filter((s) => s.id.startsWith('sec-applicant')).length).toBe(4);
    expect(secs.flatMap((s) => placed(s, I).rows).length).toBe(24);
    expect(boxes.length).toBeGreaterThan(120);
    expect(leftIn({ steps: questions(I) })).toBe(0);
  });

  it('half-filled: the sheet holds at every step of filling the extreme case', () => {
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
    expect(leftIn({ steps: questions(bare) })).toBeGreaterThan(20);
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
    expect(leftIn({ steps: questions(added) })).toBeGreaterThan(0);
  });

  it('the pension loan asks no list of incomes: its pension is a plain box', () => {
    const I = { loan: 'pension', today: TODAY, applicants: [{ dob: '1964-10-01', incomes: [] }] } as unknown as EligInput;
    holds(I);
    const { secs, boxes } = drawn(I);
    expect(secs.every((s) => !placed(s, I).listed)).toBe(true);
    expect(boxes.some((q) => q.id === 'pension')).toBe(true);
  });
});
