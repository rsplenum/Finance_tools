/**
 * The Desk preview of the project report (`/_preview/project-report/`, row PAPER1) makes the same paper as the live
 * tool (`/project-report/`), for every example either page can load (Rahul, 24-12-2026: "the parity test proving
 * preview and live produce the exact same paper for each example").
 *
 * Two routes to one paper. The live route is written out here as `site/src/report/Report.tsx` has it: the example's
 * state in the page's canonical way, its preview, `paperDoc`, the Draft mark while the case is not whole, the example
 * stamp, and the file's name. The preview's route is the code the preview itself runs: the example read into the
 * desk's flat answers (`AG.example`), written back to a state (`AG.st`, `caseOf`), and `paperOf`. The preview holds no
 * figure of its own, so the two states, the two on-screen papers, their pages and the two downloads must be equal, not
 * close.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canon, preview } from '../site/src/report/model';
import { fileName, paperDoc, reportDoc } from '../site/src/report/document';
import { REPORT_EXAMPLES } from '../site/src/report/examples';
import { markExample } from '../site/src/LoadExample';
import { sectionPages } from '../site/src/doc/layout';
import { AG, EXAMPLE_FACTS } from '../site/src/preview/report/adapter';
import { caseOf, dressOf, insideOf, paperOf } from '../site/src/preview/report/paper';

const TODAY = '2026-10-15';

describe('the preview and the live project report make one paper', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${TODAY}T12:00:00`)); vi.stubGlobal('location', { search: '' }); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('has every example the live page offers', () => {
    expect(REPORT_EXAMPLES.length).toBeGreaterThanOrEqual(5);
    for (const e of REPORT_EXAMPLES) expect([e.case.id, !!AG.example(e.case.id ?? '')]).toEqual([e.case.id, true]);
  });

  for (const e of REPORT_EXAMPLES) {
    it(`${e.case.id}: the same state, on-screen paper, pages, file name and download`, () => {
      // Live, as Report.tsx builds it, with the two answers the live example leaves out where it does (UX-89.3).
      const s = canon({ ...e.make(new Date()), ...EXAMPLE_FACTS[e.case.id ?? ''] }), p = preview(s), ok = !!p.view && !p.blocked;
      const d = paperDoc(s, p, TODAY), m = ok || d.mark ? d : { ...d, mark: 'Draft' }, live = markExample(m);

      // The preview, by its own code.
      const a = AG.example(e.case.id ?? '')!, ps = caseOf(AG.st(a), dressOf(a.st), () => AG.tradeGuess(a)), pp = AG.previewOf(ps);
      const made = paperOf(ps, pp, AG.today(), true);

      expect(AG.today()).toBe(TODAY);
      expect(ps).toEqual(s);
      expect(made.doc).toEqual(live);
      expect(made.pages).toEqual(sectionPages(live));
      expect(made.file).toBe(fileName(s, p, 'pdf'));
      expect(made.doc.parts.length).toBeGreaterThan(3);
      // The file the Download button makes, at the level the case asks for.
      expect(reportDoc(ps, pp, TODAY, false)).toEqual(reportDoc(s, p, TODAY, false));
    });
  }

  // Rahul, 25-12-2026 (UX-89.3): Meera Foods showed a dash for its purpose and its type of business.
  for (const e of REPORT_EXAMPLES) it(`${e.case.id}: says its purpose and its type of business`, () => {
    const st = AG.st(AG.example(e.case.id ?? '')!);
    expect(st.purpose).toBeTruthy();
    expect(st.kind).toBeTruthy();
  });

  it('fills in only what a live example leaves out, never over an answer it gives', () => {
    for (const [id, facts] of Object.entries(EXAMPLE_FACTS)) {
      const live = canon(REPORT_EXAMPLES.find((e) => e.case.id === id)!.make(new Date()));
      for (const k of Object.keys(facts) as (keyof typeof facts)[]) expect([id, k, live[k] || undefined]).toEqual([id, k, undefined]);
    }
  });

  // UX-89.6: a locked chapter lists what it holds, so no chapter's card can stand empty.
  it('names what every chapter holds, at most five lines, in no figures', () => {
    for (const e of REPORT_EXAMPLES) {
      const a = AG.example(e.case.id ?? '')!, ps = caseOf(AG.st(a), dressOf(a.st), () => AG.tradeGuess(a));
      for (const part of paperOf(ps, AG.previewOf(ps), AG.today(), true).doc.parts) {
        const inside = insideOf(part);
        expect([part.name, inside.length > 0 && inside.length <= 5]).toEqual([part.name, true]);
        expect(inside.filter((x) => x.includes('₹'))).toEqual([]);
      }
    }
  });

  it('reads the live page as it builds its paper today', () => {
    // If this line moves in Report.tsx, `paperOf` (site/src/preview/report/paper.ts) and the live route above move with it.
    const src = readFileSync('site/src/report/Report.tsx', 'utf8');
    expect(src).toContain("const d = paperDoc(s, p, today), m = ok || d.mark ? d : { ...d, mark: 'Draft' }; return ex.on ? markExample(m) : m;");
    expect(src).toContain('const ok = !!p.view && !p.blocked;');
    expect(src).toContain("const file = fileName(s, p, 'pdf');");
  });
});
