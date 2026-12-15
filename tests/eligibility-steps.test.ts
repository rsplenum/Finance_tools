/**
 * ELIG13 to ELIG20 (EL-17, D-UX-435, D-UX-440): the eligibility as steps, the same in both ways. The engine's
 * `questions(input)` is still the one map; the steps (`stopsOf`, site/src/eligibility/Wizard.tsx) only place what it asks.
 * So, for the default case, the extreme case and half-filled ones: every question the engine asks has exactly one box, in
 * one step; every figure of an income says a month or a year; an edit to a list (an income or an applicant removed) leaves
 * no question without its box; and every assumption, the two ways' one difference, is optional and says its rule.
 *
 * The cases are fictional: R1 is Rahul's two-applicant case of tests/eligibility.test.ts; the four applicants with six
 * incomes each are docs/rows/elig13/case-four-applicants.json (EL-18: "use this case as the extreme walk").
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eligibility, questions, type EligInput, type Question } from '../engine/eligibility';
import { D, applicantsOf, key } from '../site/src/eligibility/ask';
import { assumes, leftIn, placed, ruleOf } from '../site/src/eligibility/boxes';
import { leftAt, stopsOf } from '../site/src/eligibility/Wizard';

const TODAY = '2026-10-02';
const R1: EligInput = {
  loan: 'home', purpose: 'ready', today: TODAY, joint: true,
  applicants: [
    { dob: '1976-10-01', incomes: [{ kind: 'business', verifiable: true, continuous: true, amount: 1200000, depreciation: 0 }], itr: { tax: 0 } },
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

/** What the engine asks and the step that draws it. */
function drawn(I: EligInput) {
  const steps = questions(I), stops = stopsOf(steps, I, applicantsOf(I));
  const asked = steps.flatMap((s) => s.questions);
  const boxes = stops.flatMap((s) => [...s.qs, ...(s.also ?? [])]);
  const secs = steps.filter((st) => st.id === 'applicant').map((st) => ({ id: `a${st.who}`, title: '', steps: [st] }));
  return { steps, stops, asked, boxes, secs };
}
const sorted = (qs: Question[]) => qs.map(key).sort();

function holds(I: EligInput) {
  const { steps, stops, asked, boxes, secs } = drawn(I);
  // One box a question: none lost, none drawn twice, each key its own.
  expect(sorted(boxes)).toEqual(sorted(asked));
  expect(new Set(boxes.map(key)).size).toBe(boxes.length);
  // Each step its own id; the answer last.
  expect(new Set(stops.map((s) => s.id)).size).toBe(stops.length);
  expect(stops[stops.length - 1].kind).toBe('answer');
  // What is left to fill is what the engine has not been told, step by step, and the same counted whole.
  const left = asked.filter((q) => !q.answered && !q.optional).length;
  expect(stops.reduce((n, s) => n + leftAt(s), 0)).toBe(left);
  expect(leftIn({ steps })).toBe(left);
  for (const q of asked.filter(assumes)) expect(q.optional).toBe(true);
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

/** An assumption (D-UX-435) says the rule its blank takes, under the box and in Simple's line. */
function rules(I: EligInput) {
  const qs = questions(I).flatMap((s) => s.questions).filter(assumes);
  for (const q of qs) expect(ruleOf(D(q, structuredClone(I), TODAY)), key(q)).not.toBe('');
  return qs.length;
}

describe('the eligibility steps place every question the engine asks', () => {
  it('nothing typed: the loan alone', () => {
    const I = { applicants: [{ incomes: [] }], today: TODAY } as unknown as EligInput;
    holds(I);
    expect(drawn(I).boxes.map((q) => q.id)).toEqual(['loan']);
  });

  it('case R1, the default path: one box a question, and the answer it had on the cards', () => {
    holds(R1);
    expect(drawn(R1).stops.map((s) => s.id)).toEqual(['loan', 'purpose', 'who', 'a1', 'a1-i0-business', 'a1-tax', 'a2', 'a2-i0-profession', 'a2-tax', 'running', 'property', 'newLoan', 'ways', 'answer']);
    // The two ways differ in these alone: the tenure and the take-home are rules Simple says in a line, Professional shows as boxes.
    expect(drawn(R1).asked.filter(assumes).map((q) => q.id)).toEqual(expect.arrayContaining(['years', 'takeHome']));
    expect(leftIn({ steps: questions(R1) })).toBe(0);
    expect(rules(R1)).toBeGreaterThan(1);
    // 1,40,52,000: worked by hand in tests/eligibility.test.ts (case R1) and by the twin.
    const e = eligibility(R1);
    expect(e.ways[e.main!]!.largest).toBe(14052000);
  });

  it('the extreme: four applicants, six incomes each', () => {
    const I = four();
    holds(I);
    const { stops, secs, boxes } = drawn(I);
    expect(stops.filter((s) => /^a\d$/.test(s.id)).length).toBe(4);
    expect(stops.filter((s) => /^a\d-i\d+-/.test(s.id)).length).toBe(24);
    expect(secs.flatMap((s) => placed(s, I).rows).length).toBe(24);
    expect(boxes.length).toBeGreaterThan(120);
    expect(rules(I)).toBeGreaterThan(4);
    expect(leftIn({ steps: questions(I) })).toBe(0);
  });

  it('half-filled: the steps hold at every step of filling the extreme case', () => {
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
    rules(I);
  });
});
