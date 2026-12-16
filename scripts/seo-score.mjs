// SEO0: every planned guide page scored from the numbers, written as docs/seo/score-<date>.md.
// Demand: the highest Keyword Planner band among the export's terms the page answers (bands are
// never added: close variants share one figure, docs/SEO-PLAN.md "How to read the counts").
// Competition: Keyword Planner's indexed value (0 to 100) of that term, the advertisers' competition.
// A term that names a bank ("a bank" after redaction) never counts: no per-bank page is built.
// Fit: 1 when a built tool answers the search on the page with the page's own case, 0.5 when it answers part.
// Score = band x fit x (1 - competition / 200). A page with no term in the export has no score: it shows
// only Google's live suggestions and waits for a fresh export.
// A term in more than one export takes the last file's figure: give the exports oldest first.
// Run: node scripts/seo-score.mjs <date> [export.csv ...] [--suggest autocomplete.txt ...]
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const date = args.shift();
const split = args.indexOf('--suggest');
const exportsGiven = split < 0 ? args : args.slice(0, split);
const suggestGiven = split < 0 ? [] : args.slice(split + 1);
const exportFiles = exportsGiven.length ? exportsGiven : ['docs/seo/keyword-planner-stats-2026-10-20a.csv', 'docs/seo/keyword-planner-stats-2026-10-20b.csv'];
const suggestFiles = suggestGiven.length ? suggestGiven : ['docs/seo/autocomplete-2026-10-20.txt', 'docs/seo/autocomplete-2026-12-14.txt'];
if (!date) throw new Error('give the date: node scripts/seo-score.mjs 2026-12-14');

// The export: a header line starting "Keyword", then one term a line, tab separated.
const terms = new Map();
const ranges = [];
for (const f of exportFiles) {
  const raw = readFileSync(f);
  const text = raw[0] === 0xff ? raw.toString('utf16le') : raw.toString('utf8');
  const lines = text.split(/\r?\n/);
  const range = lines.find((l) => /\d{4} - \d/.test(l))?.trim();
  if (range && !ranges.includes(range)) ranges.push(range);
  const at = lines.findIndex((l) => l.replace(/^﻿/, '').startsWith('Keyword\t'));
  const head = lines[at].split('\t');
  const col = (name) => head.indexOf(name);
  const [k, v, c, y, t] = ['Keyword', 'Avg. monthly searches', 'Competition (indexed value)', 'YoY change', 'Three month change'].map(col);
  for (const l of lines.slice(at + 1)) {
    const p = l.split('\t');
    const term = p[k]?.trim().toLowerCase();
    if (!term) continue;
    if (p[v] === undefined || p[v].trim() === '') continue; // a blank is not measured, never under 10
    terms.set(term, { band: Number(p[v]) || 0, comp: p[c] === '' ? null : Number(p[c]), yoy: p[y], three: p[t] });
  }
}

// Google's suggestions, rebuilt as whole phrases.
const suggestions = new Set();
for (const f of suggestFiles) {
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^## (.*?) \(\d+\): (.*)$/);
    if (!m) continue;
    const seed = m[1].trim();
    for (const part of m[2].split(' | ').filter((x) => x.trim())) suggestions.add(part.startsWith('~') ? part.slice(1).trim() : `${seed} ${part}`.trim());
  }
}

// Every page planned in SEO2b, SEO2b+, SEO3 and SEO4, and the new ones the export points to.
// row: the row it was in before SEO0. ready: now | waits ODOP1 | waits for the model PDFs.
const T3 = [
  ['dairy farm', /dairy/], ['poultry farm (layer and broiler)', /poultry|layer farm|broiler/], ['goat farming', /goat/],
  ['flour mill (atta chakki)', /flour mill|atta chakki/], ['oil mill', /oil mill/], ['dal mill', /dal mill/], ['masala making', /masala|spices? (making|manufactur)/],
  ['bakery', /bakery/], ['restaurant', /restaurant/], ['cafe', /(?<!cyber )\bcafe\b/], ['small hotel', /\bhotel\b/], ['kirana shop', /kirana|grocery|general store/],
  ['medical store', /medical (store|shop)/], ['readymade garments', /garment/], ['boutique', /boutique/], ['beauty parlour', /beauty parlou?r|salon/], ['gym', /\bgym\b/],
  ['fly ash bricks', /fly ash/], ['cement bricks', /cement brick/], ['mineral water plant', /mineral water|water plant|bottling/], ['mushroom farming', /mushroom/],
  ['fabrication workshop', /fabrication/], ['furniture making', /furniture/], ['photo studio', /photo studio|photography/], ['cyber cafe', /cyber cafe/],
  ['xerox and printing', /xerox|flex printing|printing press/], ['tent house', /tent house/], ['e-rickshaw', /rickshaw/], ['cloud kitchen', /cloud kitchen/],
].map(([name, match]) => ({ page: `/project-report/${name.replace(/ \(.*\)/, '').replace(/^(small|readymade) /, '').replace(/ (shop|making|farming|workshop|plant)$/, '').replace(/ and printing$/, '').replace(/ /g, '-')}/`, what: `Project report: ${name}`, type: 'T3', row: 'SEO3', fit: 1, ready: 'waits for the model PDFs', match, also: /project|report|\bdpr\b|business plan|mudra|pmegp|loan for|bank loan|subsidy/, not: /calculator|\bcost\b|template|management|\bppt\b|class \d|students?\b/ }));

const PAGES = [
  { page: '/project-report/specimen/ (retuned)', what: 'Project report format for a bank loan: the specimen, titled for the search', type: 'T1', row: 'new', fit: 1, ready: 'now', match: /^(sample )?project report format for bank loan$|project report for loan sample|bank loan project report (pdf|sample)|business project report format for bank loan/ },
  { page: '/project-report/pmegp/', what: 'PMEGP project report', type: 'T4', row: 'SEO2b, SEO2b+', fit: 1, ready: 'now', match: /pmegp.*(project|report|\bdpr\b)|(project|report).*pmegp/, not: /list/ },
  { page: '/project-report/pmegp/list/', what: 'PMEGP project list', type: 'T4', row: 'SEO2b, SEO2b+', fit: 0.5, ready: 'now', match: /(pmegp|kvic).*(list|ideas)/ },
  { page: '/repayment-schedule/term-loan-emi/', what: 'Term loan EMI', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /term loan emi/ },
  { page: '/project-report/mudra/', what: 'Mudra loan project report, its four tiers', type: 'T4', row: 'SEO2b, SEO2b+', fit: 1, ready: 'now', match: /mudra.*(project|report)|(project|report).*mudra/ },
  { page: '/project-report/msme-loan/', what: 'Project report for an MSME loan', type: 'T4', row: 'SEO2b', fit: 1, ready: 'now', match: /msme.*(project|report)|(project|report).*msme/ },
  { page: '/project-report/excel/', what: 'Project report in Excel for a bank loan (the report\'s own Excel copy)', type: 'T4', row: 'new', fit: 1, ready: 'now', match: /project report.*excel|excel.*project report/, not: /cma/ },
  { page: '/cma/excel/', what: 'CMA data format in Excel (the CMA\'s own Excel copy)', type: 'T5', row: 'SEO2b, SEO2b+', fit: 1, ready: 'now', match: /cma.*(excel|xls)|credit monitoring.*excel/, not: /term loan|cc limit|working capital|trading|manufactur/ },
  { page: '/cma/what-it-holds/', what: 'What CMA data holds (its full form and six forms)', type: 'T5', row: 'SEO2b', fit: 0.5, ready: 'now', match: /cma.*(full form|means|meaning|with example)|credit monitoring arrangement (data|report|format)/ },
  { page: '/cma/cc-limit/', what: 'CMA data for a cash credit limit', type: 'T5', row: 'SEO2b', fit: 1, ready: 'now', match: /cma.*(cc limit|working capital|cash credit)/ },
  { page: '/cma/term-loan/', what: 'CMA data for a term loan', type: 'T5', row: 'SEO2b', fit: 1, ready: 'now', match: /cma.*term loan/ },
  { page: '/cma/trading-or-manufacturing/', what: 'CMA data, trading or manufacturing', type: 'T5', row: 'SEO2b', fit: 1, ready: 'now', match: /cma.*(trading|manufactur)/ },
  { page: '/dscr/excel/ (adds the Excel copy)', what: 'DSCR in Excel: the case\'s own Excel copy on the built page', type: 'T2', row: 'SEO2b+', fit: 1, ready: 'now', match: /(dscr|debt service).*excel/ },
  { page: '/emi/house-construction/', what: 'House construction loan EMI', type: 'T7', row: 'SEO4', fit: 1, ready: 'now', match: /(construction|building|build|renovation|improvement) loan (emi |repayment )?calculator|emi calculator for house building/ },
  { page: '/break-even/', what: 'Break-even calculator', type: 'T7', row: 'SEO4', fit: 1, ready: 'now', match: /break.?even/ },
  { page: '/estimate/bengaluru/', what: 'House construction cost in Bengaluru', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*(bangalore|bengaluru)/ },
  { page: '/estimate/chennai/', what: 'House construction cost in Chennai', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*chennai/ },
  { page: '/estimate/hyderabad/', what: 'House construction cost in Hyderabad', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*hyderabad/ },
  { page: '/estimate/delhi-ncr/', what: 'House construction cost in Delhi NCR', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*(delhi|noida|gurgaon|gurugram|ghaziabad|faridabad)/ },
  { page: '/estimate/mumbai/', what: 'House construction cost in Mumbai', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*(mumbai|thane)/ },
  { page: '/estimate/pune/', what: 'House construction cost in Pune', type: 'T6', row: 'SEO2b', fit: 1, ready: 'now', match: /(construction|building) cost.*pune/ },
  { page: '/eligibility/by-salary/', what: 'Home loan eligibility by salary', type: 'T8', row: 'SEO2b, SEO2b+', fit: 1, ready: 'now', match: /eligib.*(salary|income)|(salary|income).*(eligib|home loan)/ },
  { page: '/eligibility/foir/', what: 'FOIR', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /\bfoir\b/ },
  { page: '/eligibility/co-applicant/', what: 'Home loan eligibility with a co-applicant', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /co.?applicant|joint home loan/ },
  { page: '/eligibility/after-retirement/', what: 'Home loan eligibility near retirement', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /(loan|eligib).*(retire|pension)|(retire|pension).*(loan|eligib)/ },
  { page: '/eligibility/loan-against-property/', what: 'Loan against property eligibility', type: 'T8', row: 'new', fit: 1, ready: 'now', match: /loan against property/ },
  { page: '/repayment-schedule/emi-or-equal-principal/', what: 'EMI or equal principal', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /equal principal|reducing balance|flat (rate|interest)/ },
  { page: '/repayment-schedule/moratorium/', what: 'EMI with a moratorium', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /moratorium/ },
  { page: '/repayment-schedule/prepayment/', what: 'Prepaying a loan', type: 'T8', row: 'SEO2b', fit: 1, ready: 'now', match: /prepay|part.?payment|foreclos/ },
  { page: '/repayment-schedule/excel/', what: 'Loan repayment schedule in Excel (the schedule\'s own Excel copy)', type: 'T8', row: 'new', fit: 1, ready: 'now', match: /(repayment|amortization|amortisation) schedule.*excel/ },
  { page: '/project-report/odop/', what: 'ODOP (one district one product) project report', type: 'T4', row: 'SEO2b+', fit: 1, ready: 'waits ODOP1', match: /\bodop\b|one district one product/ },
  { page: '/project-report/pmfme/', what: 'PMFME scheme, its subsidy and project report', type: 'T4', row: 'SEO2b+', fit: 1, ready: 'waits ODOP1', match: /pmfme/ },
  { page: '/project-report/cgtmse/', what: 'CGTMSE: a loan without collateral', type: 'T4', row: 'new', fit: 0.5, ready: 'now', match: /cgtmse/ },
  { page: '/project-report/stand-up-india/', what: 'Stand-Up India project report', type: 'T4', row: 'new', fit: 1, ready: 'now', match: /stand.?up india/ },
  { page: '/cma/working-capital/', what: 'Working capital: what a bank lends against stock and debtors', type: 'T5', row: 'new (16-12-2026)', fit: 0.5, ready: 'now', match: /\bworking capital\b/, not: /\bcma\b|credit monitoring/ },
  { page: '/estimate/cost-per-sq-ft/', what: 'House construction cost per sq ft, the cities in a table', type: 'T6', row: 'SEO12', fit: 1, ready: 'now', match: /(construction|building) cost per (sq|square)|sq\.? ?f(ee)?t (house |home )?construction cost|^construction cost$/ },
  { page: '/repayment-schedule/business-loan-emi/', what: 'Business loan EMI', type: 'T8', row: 'new (16-12-2026)', fit: 1, ready: 'now', match: /business loan emi/ },
  ...T3,
];

const fmt = (n) => n.toLocaleString('en-IN');
const scored = PAGES.map((p) => {
  const fits = (k) => p.match.test(k) && !(p.not && p.not.test(k)) && !(p.also && !p.also.test(k)) && !/\ba bank\b/.test(k);
  const hits = [...terms.entries()].filter(([k]) => fits(k));
  const measured = hits.filter(([, t]) => t.band > 0);
  const top = measured.sort((a, b) => b[1].band - a[1].band || (a[1].comp ?? 100) - (b[1].comp ?? 100))[0] ?? hits[0];
  const live = [...suggestions].filter((s) => fits(s));
  const band = top ? top[1].band : null;
  const comp = top ? top[1].comp ?? 0 : null;
  const score = top ? Math.round(band * p.fit * (1 - comp / 200)) : null;
  return { ...p, top: top?.[0], band, comp, terms: measured.length, live: live.length, liveEg: live.slice(0, 3), score };
});
scored.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.live - a.live);

const out = [];
out.push(`# Guide pages scored, ${date} (SEO0, \`node scripts/seo-score.mjs\`)`);
out.push('');
out.push(`Demand from Keyword Planner (${exportFiles.map((f) => `\`${f.replace('docs/seo/', '')}\``).join(', ')}; India, ${ranges.join("; ")}; bands: 50 is 10 to 100 a month, 500 is 100 to 1,000, 5,000 is 1,000 to 10,000, 50,000 is 10,000 to 100,000). Live suggestions from Google's autocomplete for India (${suggestFiles.map((f) => `\`${f.replace('docs/seo/', '')}\``).join(', ')}).`);
out.push('');
out.push('**Score** = the band of the page\'s strongest term × fit × (1 - competition / 200). Bands are never added: close variants share one figure. **Competition** is Keyword Planner\'s indexed value (0 to 100) for that term, which measures advertisers, not the pages already ranking. **Fit** is 1 when a built tool answers the search on the page with its own case, 0.5 when it answers part. **Terms** counts the export\'s terms of 10 or more searches a month that the page answers. **Live** counts the distinct suggestions Google makes that the page answers. A term the export shows at 0 had under 10 searches a month. A page with no term in the export has no score yet: "not in the export" is not "no searches", and a fresh export settles it.');
out.push('');
out.push('| # | Page | Type | Was in | Ready | Strongest term | Band | Comp. | Fit | Terms | Live | Score |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
scored.forEach((p, i) => {
  out.push(`| ${i + 1} | ${p.what} (\`${p.page}\`) | ${p.type} | ${p.row} | ${p.ready} | ${p.top ? `"${p.top}"` : 'not in the export'} | ${p.band === null ? '-' : p.band === 0 ? 'under 10' : fmt(p.band)} | ${p.comp ?? '-'} | ${p.fit} | ${p.terms} | ${p.live} | ${p.score === null ? '-' : fmt(p.score)} |`);
});
out.push('');
out.push('Unscored pages, with Google\'s live suggestions as the only evidence (the first three each):');
for (const p of scored.filter((q) => q.score === null)) out.push(`- ${p.what}: ${p.live} suggestion${p.live === 1 ? "" : "s"}${p.liveEg.length ? `, e.g. "${p.liveEg.join('", "')}"` : ''}`);
writeFileSync(`docs/seo/score-${date}.md`, out.join('\n') + '\n');
console.log(scored.map((p, i) => `${i + 1} ${p.page} ${p.top ?? '-'} ${p.band ?? '-'} c${p.comp ?? '-'} t${p.terms} live${p.live} = ${p.score ?? '-'}`).join('\n'));
