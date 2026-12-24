/**
 * No disclaimers on the tools or their papers (Rahul, 10-12-2026, ledger UX-42.4, D-UX-439): "What do you always feel the
 * need to insert this is assumed, it is not CA report, not valuation etc. who asked you to do it? … You are going to
 * destroy any credibility we may have." A paper a CA orders must never say it is not a CA's. The site's own pages (about,
 * terms, privacy) say what the site is; the tools and every paper they make say nothing of the kind. Only Rahul adds one.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { papers } from './papers';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? (p === join('site', 'src', 'pages') ? [] : walk(p)) : /\.(ts|tsx|json)$/.test(n) ? [p] : [];
});
const FILES = [...walk('site/src'), ...walk('engine')];

/** Words that tell the reader not to trust the paper they hold. */
const BANNED = [
  /not a CA['’]?s?\b/i, /gives no opinion/i, /What (it|this report) is not/i, /not checked independently/i,
  /An estimate, not an offer/i, /not a valuation/i, /lender['’]s own schedule/i, /may round it up/i,
  /Prices change: check with a seller/i, /never decide the verdict/i,
];

/** A data file's own record of where a value came from and how sure it is (CLAUDE.md 13), never printed as a disclaimer. */
const RECORD = /^\s*"(status|source|note)":/;

describe('no disclaimer on a tool or a paper', () => {
  it('no source file of the tools or the engine carries a banned disclaimer', () => {
    const hits = FILES.flatMap((f) => readFileSync(f, 'utf8').split('\n')
      .map((line, i) => ({ line, at: `${f}:${i + 1}` }))
      .filter(({ line }) => !/^\s*(\/\/|\*|\/\*)/.test(line) && !RECORD.test(line) && BANNED.some((b) => b.test(line)))
      .map(({ at, line }) => `${at}  ${line.trim().slice(0, 120)}`));
    expect(hits).toEqual([]);
  });
});

/** The built papers, read as a lender reads them (COPY3, audit detector item 5): no field exemption, since the schedule and
 *  the report printed `status` and `source` notes that the file scan passed. */
describe('no disclaimer or internal note on a built paper', () => {
  const INTERNAL = [/\bClaude\b/, /\bRahul\b/, /\bRow [A-Z]/, /unverified/i, /\bD-[A-Z]+-\d+/];
  it('every paper the tools make reads clean', () => {
    const hits = papers().flatMap(([name, doc]) => docText(doc).split('\n')
      .filter((line) => [...BANNED, ...INTERNAL].some((b) => b.test(line)))
      .map((line) => `${name}: ${line.slice(0, 120)}`));
    expect(hits).toEqual([]);
  });
});

/**
 * No reassurance either (Rahul, 23-12-2026, D-UX-455): a paper that says its figures were "worked out twice", printed
 * "only when both agree" or shown "with no pass or fail" defends itself to a credit officer who never asked. The six
 * short papers print none; the project report is converted in its own row (Epic 1, Batch 2) and joins then.
 */
describe('no reassurance on an issued paper', () => {
  const REASSURANCE = [/worked out twice/i, /only when both agree/i, /no pass or fail/i, /\bMade with Arthaganit\b/i];
  /** Not yet in the issued voice: named here until Batch 2 converts it, never exempted by a field. */
  const PENDING = /^(?:sample report|report )/;
  const short = papers().filter(([name]) => !PENDING.test(name));
  it('reads the six short papers and their cases', () => {
    expect(short.length).toBeGreaterThanOrEqual(38);
    for (const kind of ['dscr ', 'projections ', 'estimate ', 'sample cma', 'sample eligibility', 'sample schedule', 'sample dscr', 'sample estimate'])
      expect(short.some(([name]) => name.startsWith(kind)), kind).toBe(true);
  });
  it('no short paper prints a reassurance, in its body or its footer', () => {
    const hits = short.flatMap(([name, doc]) => [...docText(doc).split('\n'), doc.footer ?? '']
      .filter((line) => REASSURANCE.some((b) => b.test(line)))
      .map((line) => `${name}: ${line.slice(0, 120)}`));
    expect(hits).toEqual([]);
  });
  it('the rule finds each phrase, and passes the footer a paper now carries', () => {
    for (const s of ['Made with Arthaganit on 14-12-2026 from the figures entered; every figure worked out twice.', 'A figure prints only when both agree.', 'It is shown as a figure, with no pass or fail.'])
      expect(REASSURANCE.some((b) => b.test(s)), s).toBe(true);
    expect(REASSURANCE.some((b) => b.test('Prepared using Arthaganit · 14-12-2026'))).toBe(false);
  });
});
