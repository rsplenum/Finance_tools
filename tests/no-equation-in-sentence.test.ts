/**
 * No equation in a sentence (row EQN1; Rahul, 10-12-2026, ledger UX-41 and UX-42.1, `docs/DESIGN.md` "No equations in a
 * sentence"): "If at all an equation is to be shown then don't write it in sentence form, write it in equation format.
 * That's it. I never asked you to write all the math formulas." A line of a tool or a paper that already sets two figures
 * against each other (a sum, a difference, the lower of two, a share, a before and an after) says it as an equation,
 * `Limit = lower of (Gap ₹3,77,556, Turnover method ₹15,84,000) = ₹3,77,556`, or as `was → becomes`; never in words
 * between the figures ("against", "more than", "less", "(now …)", "of the … asked"). Nothing is added: only the form of a
 * working already shown changes. Read from the source: every text the site, its papers and the engine write.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The proving ground (`engine/prove`, `engine/sim`) writes for the repo's own examiner, never for a borrower. */
const SKIP = [join('engine', 'prove'), join('engine', 'sim')];
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  if (SKIP.includes(p)) return [];
  return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n) ? [p] : [];
});
const FILES = [...walk(join('site', 'src')), ...walk('engine')];

/** A figure: an amount, a share or a ratio, as the site and the engine format one. */
const FIG = /^\s*(rs|inr|rupees|upRupees|money|tidyAmount|lakhCrore|lakh|pct|pctOf|pc|upPct|fig|ratio)\(|\.toFixed\(|toLocaleString\(/;
/** Words that weigh the figure before them against the one after. */
const CMP = /\b(against|than|above|below|short by|short of|lower of|higher of|lowest of|instead of|now|from|less|plus|minus|times|is|are|so|leaves?|leaving|backs?|beyond|exceeds?|of the|out of)\b/i;
/** An equation, an inequality or a change already in its own form: its operator stands between the figures. */
const FORM = /[=≠→<>≤≥+−×÷]/;

/** Each pair of figures side by side in one sentence of a template literal or of a JSX text, with what stands between. */
function pairs(src: string): { at: number; between: string; text: string }[] {
  const out: { at: number; between: string; text: string }[] = [];
  const blocks = [...src.matchAll(/`((?:[^`\\]|\\.)*)`/g)].map((m) => ({ text: m[1], at: m.index!, open: '${' }));
  for (const b of blocks) {
    const ints = [...b.text.matchAll(/\$\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g)];
    for (let k = 0; k + 1 < ints.length; k++) {
      const [a, c] = [ints[k], ints[k + 1]];
      if (!FIG.test(a[1]) || !FIG.test(c[1])) continue;
      const between = b.text.slice(a.index! + a[0].length, c.index!);
      out.push({ at: b.at, between, text: b.text });
    }
  }
  const jsx = /\{\s*((?:rs|inr|rupees|upRupees|money|pct|pctOf|lakhCrore)\([^{}]*\))\s*\}([^{}<>`]{1,80})\{\s*((?:rs|inr|rupees|upRupees|money|pct|pctOf|lakhCrore)\([^{}]*\))\s*\}/g;
  for (const m of src.matchAll(jsx)) out.push({ at: m.index!, between: m[2], text: m[0] });
  return out;
}

describe('no equation in a sentence', () => {
  it('no text of a tool, a paper or the engine weighs two figures in words', () => {
    const hits = FILES.flatMap((f) => {
      const src = readFileSync(f, 'utf8');
      return pairs(src)
        .filter(({ between }) => !/[.!?]\s/.test(between) && !FORM.test(between) && CMP.test(between))
        .map(({ at, between, text }) => `${f}:${src.slice(0, at).split('\n').length}  …${between.trim()}…  ${text.replace(/\s+/g, ' ').slice(0, 140)}`);
    });
    expect(hits).toEqual([]);
  });
});
