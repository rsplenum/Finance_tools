/**
 * The day every test runs on. The report and the schedule count a loan from this month, and the tests quote those figures
 * in rupees: fifteen files went red on 01-01-2027 with no line changed, on main too. So the clock starts at 10:00 UTC on
 * 31-12-2026 and runs on from there. A test that needs its own day still sets it (`vi.setSystemTime`); `npm run cases` keeps today's, which its sheets print.
 */
const Real = Date, back = Real.parse('2026-12-31T10:00:00Z') - Real.now();

if (!process.env.CASES_OUT) globalThis.Date = class extends Real {
  constructor(...a: unknown[]) { super(...((a.length ? a : [Real.now() + back]) as [number])); }

  static now() { return Real.now() + back; }
} as DateConstructor;
