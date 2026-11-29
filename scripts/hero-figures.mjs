// HERO3: hands the studio's hero loop (rsplenum/video-studio, videos/hero-loop) every figure it shows, worked out by the
// engine for the home's fictional DSCR sample (site/src/home/samples.ts, SAMPLE_DSCR_CASE: the case home's tests hold by
// hand, tests/home-samples.test.ts). The film's render reads this file and stops if a figure on screen is not here
// (CLAUDE.md 12, 15). `node scripts/hero-figures.mjs <out.json>`
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const [out] = process.argv.slice(2);
if (!out) throw new Error('Usage: node scripts/hero-figures.mjs <out.json>');
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
try {
  const s = await vite.ssrLoadModule('/site/src/home/samples.ts');
  const m = await vite.ssrLoadModule('/site/src/dscr/model.ts');
  const story = await vite.ssrLoadModule('/site/src/home/story.ts');
  const c = s.SAMPLE_DSCR_CASE, p = m.preview(c);
  // The answers as home words them (story.ts) for the home's case, which the sample repays over its own term.
  const term = `${c.loan.instalments} instalments`;
  const inputs = story.SCENES.dscr.inputs.map((x) => (x.k === 'Term' ? { k: x.k, v: term } : { k: x.k, v: x.v }));
  const others = Object.fromEntries(['report', 'estimate', 'cma'].map((t) => [t, { inputs: story.SCENES[t].inputs, level: story.SCENES[t].level }]));
  if (!p.statement || !p.verdict) throw new Error(`The DSCR sample is not complete: ${p.needs.join('; ')}`);
  const level = p.statement.lines.find((l) => /dscr/i.test(l.label ?? '') || l.key === 'dscr');
  const facts = {
    from: 'Finance_tools site/src/home/samples.ts SAMPLE_DSCR_CASE, worked by site/src/dscr/model.ts preview()',
    borrower: c.doc.borrower, lender: c.doc.lender,
    years: p.statement.years, counted: p.statement.counted,
    levels: level?.values ?? level?.cells ?? null, levelLabel: level?.label ?? null,
    average: p.average, lowest: p.lowest, lowestYear: p.lowestYear,
    verdict: { meets: p.verdict.meets, text: p.verdict.text, head: p.verdict.head ?? null,
      rows: (p.verdict.rows ?? []).map((r) => ({ id: r.id, fy: r.fy ?? null, value: r.value, text: r.text, target: r.target, targetText: r.targetText })) },
    largest: p.largest?.text ?? null, loanLine: p.loanLine ?? null,
    loan: { amount: c.loan.amount, ratePct: c.loan.ratePct, instalments: c.loan.instalments },
    inputs, others,
    sample: '/samples/dscr-statement.pdf',
  };
  const strings = [];
  const walk = (v) => (typeof v === 'string' ? strings.push(v) : typeof v === 'number' ? strings.push(String(v)) : v && typeof v === 'object' && Object.values(v).forEach(walk));
  walk(facts);
  facts.figures = [...new Set(strings.filter((x) => /\d/.test(x) && !x.startsWith('/')))];
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(facts, null, 1) + '\n');
  console.log(`${facts.borrower}: ${facts.years.length} years, verdict "${facts.verdict.head ?? facts.verdict.text}" -> ${out}`);
} finally {
  await vite.close();
}
