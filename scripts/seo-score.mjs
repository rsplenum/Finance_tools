// SEO0, buyer-intent model (19-12-2026): every candidate page scored from the numbers, written as docs/seo/score-<date>.md.
//
// Score = Band x BuyerIntent x Winnability x Fit (x 1.25 when the term's top-of-page high bid is ₹80 or more).
// It replaces Band x Fit x (1 - Competition / 200), which docked a term for the advertisers bidding on it, so a page
// that sells a paper scored below a student's textbook term ("break even point" above "cma report format in excel").
//
// Band: the Keyword Planner band of the term (50, 500, 5,000, 50,000). Bands are never added: close variants share one
//   figure, so a page takes its single best term (docs/SEO-PLAN.md "How to read the counts").
// BuyerIntent, by the term's words (INTENT below, first match wins):
//   3.0  a paid document or professional search: project report, CMA, DSCR (its Excel or statement), PMEGP, Mudra,
//        CGTMSE, MSME DPR, a construction BOQ or estimate for a loan, working capital MPBF or limit;
//   1.0  a supporting loan tool that fits our buyer: prepayment, moratorium, LAP, FOIR, term or business loan EMI;
//   0.2  a textbook, student or consumer search: break-even theory, car, gold, personal or education loan, salary, tax.
// Winnability, by the term's words (WIN below):
//   2.0  MSME and bank-document ground with no organic giant: DSCR, CMA, project reports, schemes, industry DPRs,
//        a bank's construction estimate;
//   1.0  moderate: business loan EMI, LAP, construction cost;
//   0.3  a retail head term held by banks and aggregators, or a textbook head held by the same giants.
// BidBonus: 1.25 when the term's "Top of page bid (high range)" is ₹80 or more: advertisers paying that much signal a buyer.
//   A high competition index is never a penalty.
// Fit: 1 when a built tool answers the search on the page with the page's own case, 0.5 when it answers part.
// A term that names a bank ("a bank" after redaction) never counts: no per-bank page is built.
// A page with no term in the export has no score: it shows only Google's live suggestions and waits for a fresh export.
// A term in more than one export takes the last file's figure: give the exports oldest first.
// Built: read from site/dist/sitemap.xml when a build is there ("yes" when the page's path is live).
// Run: node scripts/seo-score.mjs <date> [export.csv ...] [--suggest autocomplete.txt ...]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const date = args.shift();
const split = args.indexOf('--suggest');
const exportsGiven = split < 0 ? args : args.slice(0, split);
const suggestGiven = split < 0 ? [] : args.slice(split + 1);
const exportFiles = exportsGiven.length ? exportsGiven : ['docs/seo/keyword-planner-stats-2026-10-20a.csv', 'docs/seo/keyword-planner-stats-2026-10-20b.csv', 'docs/seo/keyword-planner-stats-2026-12-16b.csv'];
const suggestFiles = suggestGiven.length ? suggestGiven : ['docs/seo/autocomplete-2026-10-20.txt', 'docs/seo/autocomplete-2026-12-14.txt', 'docs/seo/autocomplete-2026-12-16.txt'];
if (!date) throw new Error('give the date: node scripts/seo-score.mjs 2026-12-19');

// The term's classes. Order matters: a student marker beats a document word ("pmegp project report for students").
const STUDENT = /\bclass \d|students?\b|\bmba\b|\bbba\b|\bbcom\b|\bppt\b|\bignou\b|\bpdf for (class|students)/;
const DOCUMENT = /project report|\bdpr\b|\bcma\b|credit monitoring|\bdscr\b|debt service|debt coverage|\biscr\b|interest service coverage|pmegp|kvic|mudra|cgtmse|pmfme|\bodop\b|one district one product|stand.?up india|msme loan|(construction|building|house) (estimate|boq)|bill of quantit|\bboq\b|estimate for (home|bank|housing) loan|\bmpbf\b|working capital (limit|assessment|loan|calculation)|cash credit|drawing power|project(ed|ion)s? (balance sheet|profit|p ?& ?l|cash flow|statement)|provisional balance sheet|financial projections?|tol.?tnw|\bcc limit\b|(repayment|amortization|amortisation) schedule.*excel/;
const RETAIL = /\b(home|housing|personal|car|gold|education|two.?wheeler|bike|vehicle|consumer) loan\b|salary|in.?hand|\bctc\b|\blpa\b|income tax|^emi calculator|^loan calculator/;
const TEXTBOOK = /break.?even|working capital|meaning in hindi|kya (hai|hota)/; // a document word or a tool word, checked first, takes a term out of here
const SUPPORTING = /prepay|part.?payment|foreclos|moratorium|loan against property|\blap\b|\bfoir\b|term loan|business loan|co.?applicant|joint home loan|equal principal|flat (rate|interest)|reducing balance|repayment schedule|amortization|amortisation|construction loan|renovation loan|improvement loan|pension|retire|break.?even calculator/;

/** BuyerIntent of a search term, with the class it fell in. */
function intentOf(term) {
  if (STUDENT.test(term)) return [0.2, 'student'];
  if (DOCUMENT.test(term)) return [3, 'document'];
  if (SUPPORTING.test(term) && !RETAIL.test(term)) return [1, 'supporting'];
  if (RETAIL.test(term) || TEXTBOOK.test(term)) return [0.2, 'consumer or textbook'];
  return [1, 'supporting'];
}
/** Winnability of a search term: 2 on our document ground, 0.3 on a head held by banks, aggregators or textbooks. */
function winOf(term) {
  if (DOCUMENT.test(term) && !STUDENT.test(term)) return 2;
  if (RETAIL.test(term) || (TEXTBOOK.test(term) && !SUPPORTING.test(term))) return 0.3;
  return 1;
}
const bidBonus = (bid) => (bid !== null && bid >= 80 ? 1.25 : 1);
const termScore = (t, term) => t.band * intentOf(term)[0] * winOf(term) * bidBonus(t.bid);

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
  const [k, v, c, b] = ['Keyword', 'Avg. monthly searches', 'Competition (indexed value)', 'Top of page bid (high range)'].map(col);
  for (const l of lines.slice(at + 1)) {
    const p = l.split('\t');
    const term = p[k]?.trim().toLowerCase();
    if (!term) continue;
    if (p[v] === undefined || p[v].trim() === '') continue; // a blank is not measured, never under 10
    const bid = b < 0 || !p[b]?.trim() ? null : Number(p[b]);
    terms.set(term, { band: Number(p[v]) || 0, comp: p[c] === '' ? null : Number(p[c]), bid: Number.isFinite(bid) ? bid : null });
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

// The pages built so far, from the last build's sitemap.xml, if there is one.
const mapFile = 'site/dist/sitemap.xml';
const live = existsSync(mapFile) ? new Set([...readFileSync(mapFile, 'utf8').matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1])) : null;

// Every candidate page. row: its batch in the Q4 shortlist, read from the page register the build keeps
// (site/.catalog-built.json, from site/src/seo/catalog.ts): "Batch 1" to "Batch 3", "built" for a live page, and
// "off the shortlist" for a page the register does not plan (D-BIZ-81 parks them to after 31-03-2027). Every shortlist
// page must be here: the run stops on one that is not.
const CORE = ['poultry farm (layer and broiler)', 'dairy farm', 'restaurant', 'kirana shop', 'flour mill (atta chakki)', 'medical store', 'readymade garments', 'bakery', 'small hotel', 'cloud kitchen'];
const T3 = [
  ['dairy farm', /dairy/], ['poultry farm (layer and broiler)', /poultry|layer farm|broiler/], ['goat farming', /goat/],
  ['flour mill (atta chakki)', /flour mill|atta chakki/], ['oil mill', /oil mill/], ['rice dal mill', /dal mill|rice mill/], ['cattle feed masala', /masala|spices? (making|manufactur)|cattle feed/],
  ['bakery', /bakery/], ['restaurant', /restaurant/], ['cafe', /(?<!cyber )\bcafe\b/], ['small hotel', /\bhotel\b/], ['kirana shop', /kirana|grocery|general store/],
  ['medical store', /medical (store|shop)/], ['readymade garments', /garment/], ['boutique', /boutique/], ['beauty parlour', /beauty parlou?r|salon/], ['gym', /\bgym\b/],
  ['fly ash bricks', /fly ash/], ['cement bricks', /cement brick/], ['mineral water plant', /mineral water|water plant|bottling/], ['mushroom farming', /mushroom/],
  ['fabrication workshop', /fabrication/], ['furniture making', /furniture/], ['photo studio', /photo studio|photography/], ['cyber cafe', /cyber cafe/],
  ['xerox and printing', /xerox|flex printing|printing press/], ['tent house', /tent house/], ['e-rickshaw', /rickshaw/], ['cloud kitchen', /cloud kitchen/],
].map(([name, match]) => ({ page: `/project-report/${name.replace(/ \(.*\)/, '').replace(/^(small|readymade) /, '').replace(/ (shop|making|farming|workshop|plant)$/, '').replace(/ and printing$/, '').replace(/ /g, '-')}/`, what: `Project report: ${name}`, type: 'T3', row: name === 'dairy farm' ? 'built (DAIRY2)' : CORE.includes(name) ? 'SEO3-Core' : 'SEO4 (parked)', fit: 1, match, also: /project|report|\bdpr\b|business plan|mudra|pmegp|loan for|bank loan|subsidy/, not: /calculator|\bcost\b|template|management|\bppt\b|class \d|students?\b/ }));

const PAGES = [
  { page: '/project-report/specimen/', what: 'Project report format for a bank loan: the specimen, titled for the search', type: 'T1', row: 'built, SEO9 sample page', fit: 1, match: /^(sample )?project report format for bank loan$|project report for loan sample|bank loan project report (pdf|sample)|business project report format for bank loan/ },
  { page: '/project-report/pmegp/', what: 'PMEGP project report', type: 'T4', row: 'built', fit: 1, match: /pmegp.*(project|report|\bdpr\b)|(project|report).*pmegp/, not: /list/ },
  { page: '/project-report/pmegp/list/', what: 'PMEGP project list', type: 'T4', row: 'built', fit: 0.5, match: /(pmegp|kvic).*(list|ideas)/ },
  { page: '/repayment-schedule/term-loan-emi/', what: 'Term loan EMI', type: 'T8', row: 'built', fit: 1, match: /term loan emi/ },
  { page: '/project-report/mudra/', what: 'Mudra loan project report, its four tiers', type: 'T4', row: 'built', fit: 1, match: /mudra.*(project|report)|(project|report).*mudra/ },
  { page: '/project-report/msme-loan/', what: 'Project report for an MSME loan', type: 'T4', row: 'built', fit: 1, match: /msme.*(project|report)|(project|report).*msme/ },
  { page: '/project-report/excel/', what: 'Project report in Excel for a bank loan (the report\'s own Excel copy)', type: 'T4', row: 'SEO2d-Excel', fit: 1, match: /project report.*excel|excel.*project report/, not: /cma/ },
  { page: '/cma/excel/', what: 'CMA data format in Excel (the CMA\'s own Excel copy)', type: 'T5', row: 'SEO2d-Excel', fit: 1, match: /cma.*(excel|xls)|credit monitoring.*excel/, not: /term loan|cc limit|working capital|trading|manufactur/ },
  { page: '/cma/what-it-holds/', what: 'What CMA data holds (its full form and six forms)', type: 'T5', row: 'built', fit: 0.5, match: /cma.*(full form|means|meaning|with example)|credit monitoring arrangement (data|report|format)/ },
  { page: '/cma/cc-limit/', what: 'CMA data for a cash credit limit', type: 'T5', row: 'SEO2d-Excel', fit: 1, match: /cma.*(cc limit|working capital|cash credit)/ },
  { page: '/cma/term-loan/', what: 'CMA data for a term loan', type: 'T5', row: 'SEO2d-Excel', fit: 1, match: /cma.*term loan/ },
  { page: '/cma/trading-or-manufacturing/', what: 'CMA data, trading or manufacturing', type: 'T5', row: 'SEO2d-Excel', fit: 1, match: /cma.*(trading|manufactur)/ },
  { page: '/dscr/excel/', what: 'DSCR in Excel: the case\'s own workbook on the built page', type: 'T2', row: 'built, SEO2d-Excel workbook', fit: 1, match: /(dscr|debt service).*(excel|worksheet|xls)/ },
  { page: '/estimate/for-bank-loan/', what: 'Construction estimate (BOQ) for a home or building loan', type: 'T6', row: 'SEO9, hub upgrade', fit: 1, match: /(construction|building|house) (estimate|boq)|bill of quantit|\bboq\b|estimate for (home|bank|housing) loan/ },
  { page: '/emi/house-construction/', what: 'House construction loan EMI', type: 'T7', row: 'parked', fit: 1, match: /(construction|building|build|renovation|improvement) loan (emi |repayment )?calculator|emi calculator for house building/ },
  { page: '/break-even/', what: 'Break-even calculator', type: 'T7', row: 'built', fit: 1, match: /break.?even/ },
  { page: '/estimate/bengaluru/', what: 'House construction cost in Bengaluru', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*(bangalore|bengaluru)/ },
  { page: '/estimate/chennai/', what: 'House construction cost in Chennai', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*chennai/ },
  { page: '/estimate/hyderabad/', what: 'House construction cost in Hyderabad', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*hyderabad/ },
  { page: '/estimate/delhi-ncr/', what: 'House construction cost in Delhi NCR', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*(delhi|noida|gurgaon|gurugram|ghaziabad|faridabad)/ },
  { page: '/estimate/mumbai/', what: 'House construction cost in Mumbai', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*(mumbai|thane)/ },
  { page: '/estimate/pune/', what: 'House construction cost in Pune', type: 'T6', row: 'hub table', fit: 1, match: /(construction|building) cost.*pune/ },
  { page: '/eligibility/by-salary/', what: 'Home loan eligibility by salary', type: 'T8', row: 'built', fit: 1, match: /eligib.*(salary|income)|(salary|income).*(eligib|home loan)/ },
  { page: '/eligibility/foir/', what: 'FOIR', type: 'T8', row: 'hub table', fit: 1, match: /\bfoir\b/ },
  { page: '/eligibility/co-applicant/', what: 'Home loan eligibility with a co-applicant', type: 'T8', row: 'parked', fit: 1, match: /co.?applicant|joint home loan/ },
  { page: '/eligibility/after-retirement/', what: 'Home loan eligibility near retirement', type: 'T8', row: 'parked', fit: 1, match: /(loan|eligib).*(retire|pension)|(retire|pension).*(loan|eligib)/ },
  { page: '/eligibility/loan-against-property/', what: 'Loan against property eligibility', type: 'T8', row: 'built', fit: 1, match: /loan against property/ },
  { page: '/repayment-schedule/emi-or-equal-principal/', what: 'EMI or equal principal', type: 'T8', row: 'built', fit: 1, match: /equal principal|reducing balance|flat (rate|interest)/ },
  { page: '/repayment-schedule/moratorium/', what: 'EMI with a moratorium', type: 'T8', row: 'hub table', fit: 1, match: /moratorium/ },
  { page: '/repayment-schedule/prepayment/', what: 'Prepaying a loan', type: 'T8', row: 'built', fit: 1, match: /prepay|part.?payment|foreclos/ },
  { page: '/repayment-schedule/excel/', what: 'Loan repayment schedule in Excel (the schedule\'s own Excel copy)', type: 'T8', row: 'SEO2d-Excel', fit: 1, match: /(repayment|amortization|amortisation) schedule.*excel/ },
  { page: '/project-report/odop/', what: 'ODOP (one district one product) project report', type: 'T4', row: 'built', fit: 1, match: /\bodop\b|one district one product/ },
  { page: '/project-report/pmfme/', what: 'PMFME scheme, its subsidy and project report', type: 'T4', row: 'built', fit: 1, match: /pmfme/ },
  { page: '/project-report/cgtmse/', what: 'CGTMSE: a loan without collateral', type: 'T4', row: 'built', fit: 0.5, match: /cgtmse/ },
  { page: '/project-report/stand-up-india/', what: 'Stand-Up India project report', type: 'T4', row: 'parked', fit: 1, match: /stand.?up india/ },
  { page: '/cma/working-capital/', what: 'Working capital: what a bank lends against stock and debtors (MPBF)', type: 'T5', row: 'built, hub upgrade', fit: 0.5, match: /\bworking capital\b|\bmpbf\b/, not: /\bcma\b|credit monitoring/ },
  { page: '/estimate/cost-per-sq-ft/', what: 'House construction cost per sq ft, the cities in a table', type: 'T6', row: 'built, hub upgrade', fit: 1, match: /(construction|building) cost per (sq|square)|sq\.? ?f(ee)?t (house |home )?construction cost|^construction cost$/ },
  { page: '/repayment-schedule/business-loan-emi/', what: 'Business loan EMI', type: 'T8', row: 'built', fit: 1, match: /business loan emi/ },
  ...T3,
  { page: '/cma/proprietorship-and-service/', what: 'CMA data for a proprietorship or a service firm', type: 'T5', fit: 1, match: /cma.*(proprietor|service)/ },
  { page: '/cma/drawing-power-and-mpbf/', what: 'Drawing power and MPBF for a cash credit', type: 'T5', fit: 1, match: /drawing power|\bmpbf\b/ },
  { page: '/project-report/cm-yuva/', what: 'CM Yuva project report', type: 'T4', fit: 1, match: /cm yuva|yuva udyami/ },
  ...[
    ['cold-storage', 'cold storage', /cold storage/], ['hospital-clinic', 'clinic or nursing home', /clinic|nursing home|hospital/],
    ['automobile-workshop', 'automobile workshop', /automobile|service station|(car|bike|two.?wheeler) (service|repair|workshop)/],
    ['cbg-biomass-pellets', 'CBG plant or biomass pellets', /\bcbg\b|biogas|biomass|pellet/], ['solar-rooftop-ev-charging', 'rooftop solar or EV charging', /solar|ev charging|charging station/],
    ['paper-plate-packaging', 'paper plates or corrugated boxes', /paper plate|corrugated|carton|packaging/],
  ].map(([slug, name, match]) => ({ page: `/project-report/${slug}/`, what: `Project report: ${name}`, type: 'T3', fit: 1, match, also: T3[0].also, not: T3[0].not })),
  { page: '/samples/project-report/', what: 'Sample project report for a bank loan (PDF specimen)', type: 'T1', fit: 1, match: /sample project report|project report (sample|pdf|example)/ },
  { page: '/samples/cma-data/', what: 'Sample CMA data for a bank loan', type: 'T5', fit: 1, match: /(sample|example).*cma|cma.*(sample|example)/ },
  { page: '/dscr/how-to-improve-low-dscr/', what: 'How to improve a low DSCR', type: 'T2', fit: 1, match: /(improve|increase).*dscr|\blow dscr/ },
  { page: '/dscr/moratorium-and-part-year/', what: 'DSCR in a moratorium or a part year', type: 'T2', fit: 1, match: /dscr.*moratorium/ },
  { page: '/dscr/proprietorship-and-partnership/', what: 'DSCR for a proprietorship or partnership', type: 'T2', fit: 1, match: /dscr.*(partnership|proprietor)/ },
  { page: '/dscr/vs-foir/', what: 'DSCR or FOIR', type: 'T2', fit: 1, match: /dscr.*foir|foir.*dscr/ },
  { page: '/projections/balance-sheet-for-bank-loan/', what: 'Projected balance sheet for a bank loan', type: 'T5', fit: 1, match: /projected balance sheet|balance sheet (format )?for (a )?(bank )?loan/ },
  { page: '/projections/provisional-vs-projected/', what: 'Provisional or projected balance sheet', type: 'T5', fit: 1, match: /provisional (balance sheet|financial)/ },
  { page: '/projections/cc-renewal/', what: 'Projections for a cash credit renewal', type: 'T5', fit: 1, match: /(cc|cash credit) renewal|projections?.*cash credit/ },
  { page: '/projections/profit-and-loss-and-cash-flow/', what: 'Projected profit and loss and cash flow', type: 'T5', fit: 1, match: /projected (profit|p ?& ?l|p and l|cash flow)/ },
  { page: '/projections/working-capital-cycle/', what: 'Working capital cycle in days', type: 'T5', fit: 1, match: /working capital (cycle|days)|operating cycle/ },
  { page: '/projections/bank-ratios-benchmark/', what: 'The ratios a bank reads (TOL/TNW and the rest)', type: 'T5', fit: 1, match: /tol.?tnw|(current|debt equity) ratio.*bank|bank.*ratios?/ },
  { page: '/for-cas/', what: 'For chartered accountants: project reports and CMA', type: 'T1', fit: 1, match: /\b(project report|cma)\b.*software/ },
  { page: '/methodology/', what: 'How the figures are worked', type: 'T1', fit: 1, match: /(?!)/ },
];

// The batch of each page, from the page register; a shortlist page with no row here stops the run.
const registerFile = 'site/.catalog-built.json';
const register = existsSync(registerFile) ? JSON.parse(readFileSync(registerFile, 'utf8')) : null;
if (register) {
  const byPath = new Map(register.map((e) => [e.path, e]));
  for (const p of PAGES) {
    const e = byPath.get(p.page);
    p.row = e?.batch ? `Batch ${e.batch}${e.status === 'live' ? ', built' : ''}` : e?.status === 'live' ? 'built' : 'off the shortlist';
  }
  const missing = register.filter((e) => e.batch && !PAGES.some((p) => p.page === e.path)).map((e) => e.path);
  if (missing.length) { console.error(`seo-score: shortlist pages with no row: ${missing.join(', ')}`); process.exit(1); }
} else {
  for (const p of PAGES) p.row ??= '?';
  console.warn(`seo-score: no ${registerFile} (run npm run build), so no batches`);
}

const fmt = (n) => n.toLocaleString('en-IN');
const scored = PAGES.map((p) => {
  const fits = (k) => p.match.test(k) && !(p.not && p.not.test(k)) && !(p.also && !p.also.test(k)) && !/\ba bank\b/.test(k);
  const hits = [...terms.entries()].filter(([k]) => fits(k));
  const measured = hits.filter(([, t]) => t.band > 0);
  // The page's one term: the best by its own score; ties go to the bigger band, then the lower competition.
  const top = measured.sort((a, b) => termScore(b[1], b[0]) - termScore(a[1], a[0]) || b[1].band - a[1].band || (a[1].comp ?? 100) - (b[1].comp ?? 100))[0] ?? hits[0];
  const liveS = [...suggestions].filter((s) => fits(s));
  const band = top ? top[1].band : null;
  const [intent, cls] = top ? intentOf(top[0]) : [null, null];
  const win = top ? winOf(top[0]) : null;
  const bid = top ? top[1].bid : null;
  const score = top ? Math.round(band * intent * win * bidBonus(bid) * p.fit) : null;
  const built = live ? (live.has(p.page) ? 'yes' : 'no') : '?';
  return { ...p, top: top?.[0], band, intent, cls, win, bid, terms: measured.length, live: liveS.length, liveEg: liveS.slice(0, 3), score, built };
});
// On a tie the buyer wins: the higher intent first, then the more live suggestions.
scored.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || (b.intent ?? 0) - (a.intent ?? 0) || b.live - a.live);

const out = [];
out.push(`# Candidate pages scored by buyer intent, ${date} (SEO0, \`node scripts/seo-score.mjs\`)`);
out.push('');
out.push(`Demand from Keyword Planner (${exportFiles.map((f) => `\`${f.replace('docs/seo/', '')}\``).join(', ')}; India, ${ranges.join('; ')}; bands: 50 is 10 to 100 a month, 500 is 100 to 1,000, 5,000 is 1,000 to 10,000, 50,000 is 10,000 to 100,000). Live suggestions from Google's autocomplete for India (${suggestFiles.map((f) => `\`${f.replace('docs/seo/', '')}\``).join(', ')}). Built: ${live ? `read from \`${mapFile}\`` : 'no build found, so unknown'}.`);
out.push('');
out.push('**Score** = Band × BuyerIntent × Winnability × Fit, × 1.25 when the term\'s top-of-page high bid is ₹80 or more. **BuyerIntent**: 3 for a paid document or professional search (project report, CMA, DSCR, PMEGP, Mudra, CGTMSE, MSME DPR, a construction estimate for a loan, working capital limit), 1 for a supporting loan tool (prepayment, moratorium, LAP, FOIR, term or business loan EMI), 0.2 for a textbook, student or consumer search. **Winnability**: 2 on MSME and bank-document ground with no organic giant, 1 moderate, 0.3 for a retail or textbook head held by banks, aggregators and encyclopaedias. Advertisers\' competition is never a penalty. Each page takes its one best term: bands are never added, as close variants share one figure. **Fit** is 1 when a built tool answers the search on the page with its own case, 0.5 when it answers part. **Terms** counts the export\'s terms of 10 or more searches a month that the page answers; **Live** the distinct Google suggestions it answers. A page with no term in the export has no score yet: "not in the export" is not "no searches".');
out.push('');
out.push('| # | Page | Row | Built | Strongest term | Band | Intent | Win | Bid ₹ | Fit | Terms | Live | Score |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
scored.forEach((p, i) => {
  out.push(`| ${i + 1} | ${p.what} (\`${p.page}\`) | ${p.row} | ${p.built} | ${p.top ? `"${p.top}"` : 'not in the export'} | ${p.band === null ? '-' : p.band === 0 ? 'under 10' : fmt(p.band)} | ${p.intent ?? '-'} | ${p.win ?? '-'} | ${p.bid ?? '-'} | ${p.fit} | ${p.terms} | ${p.live} | ${p.score === null ? '-' : fmt(p.score)} |`);
});
out.push('');
out.push('Unscored pages, with Google\'s live suggestions as the only evidence (the first three each):');
for (const p of scored.filter((q) => q.score === null)) out.push(`- ${p.what}: ${p.live} suggestion${p.live === 1 ? '' : 's'}${p.liveEg.length ? `, e.g. "${p.liveEg.join('", "')}"` : ''}`);
writeFileSync(`docs/seo/score-${date}.md`, out.join('\n') + '\n');
console.log(scored.map((p, i) => `${i + 1} ${p.page} [${p.row}] "${p.top ?? '-'}" ${p.band ?? '-'} I${p.intent ?? '-'} W${p.win ?? '-'} bid${p.bid ?? '-'} f${p.fit} = ${p.score ?? '-'}`).join('\n'));
