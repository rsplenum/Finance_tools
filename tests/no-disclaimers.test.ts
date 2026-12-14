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
