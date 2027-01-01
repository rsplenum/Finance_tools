/**
 * The DSCR film's figures (src/dscr-case.json), every one from the site's own engine: the tool's printing-press sample as it
 * is typed (a loan that falls short), the plan the tool finds for it, every month of tenure between the two, the three ways to
 * repay, the two tests and the question the tool raises. `npm test` works the main ones a second time by hand.
 *   node scripts/dscr-case.mjs
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { engine } from './engine.mjs';

const e = await engine(), [ex, model, officer, plan, dscr] = await Promise.all(['site/src/dscr/examples.ts', 'site/src/dscr/model.ts', 'engine/dscr-officer.ts', 'engine/dscr-plan.ts', 'engine/dscr.ts'].map(e.load));
const c = model.dscrCaseOf(ex.running(ex.PRESS, '2026-12').s), was = officer.seatRead(c), stance = officer.dscrMakeItWork(c).find((s) => s.id === 'balanced'), seat = stance.seat;
if (stance.moves.length !== 1 || stance.moves[0].id !== 'tenure' || !stance.works) throw new Error('the plan moves more than the tenure: the film\'s story no longer fits');
const read = (r) => ({ rows: r.statement.rows.map((y) => [Math.round(y.available), Math.round(y.service)]), low: r.statement.minimum.dscr, year: r.statement.minimum.fy, average: dscr.testedAverage(r.statement) });
const run = (s, press) => read(officer.runSeat(c, s, press)), end = officer.runSeat(c, seat), span = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const all = {
  typed: { profit: Number(ex.PRESS.books.pbt.replace(/,/g, '')), growth: was.growth, loan: was.amount, rate: was.ratePct, tenure: was.tenure },
  target: c.target, years: end.statement.rows.map((y) => y.fy), short: Math.round(plan.cashShort(officer.runSeat(c).statement, c.target, c.def).lowest.amount), plan: { name: stance.label, tenure: seat.tenure },
  tenures: span(seat.tenure - was.tenure + 1, (i) => ({ months: was.tenure + i, ...run({ tenure: was.tenure + i }) })),
  rates: span(9, (i) => ({ by: i / 4, ...run(seat, { ratePoints: i / 4 }) })), profits: span(11, (i) => ({ by: i, ...run(seat, { profitPct: i }) })),
  methods: officer.dscrMethods(c, seat).map((m) => ({ style: m.style, first: Math.round(m.first), interest: Math.round(m.interest), low: m.minimum.dscr, meets: m.meets, rows: run({ ...seat, style: m.style }).rows })),
  room: { profit: Math.min(stance.room.profit.room, stance.room.profit.sooner?.room ?? Infinity), rate: Math.min(stance.room.rate.room, stance.room.rate.sooner?.room ?? Infinity) },
  asks: officer.dscrOfficerQueries(end.c, { statement: end.statement, years: end.plan.years, profit: end.plan.profit }).map((q) => ({ eq: q.eq, question: q.question })),
};
writeFileSync(fileURLToPath(new URL('../src/dscr-case.json', import.meta.url)), JSON.stringify(all, null, 1).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2]') + '\n'); await e.close();
