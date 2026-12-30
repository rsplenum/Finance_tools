/**
 * The six chapters of the loan eligibility's issued paper (ELIG-PAPER6, Rahul's brief of 30-12-2026), in the order a bank
 * appraises a case: the applicant and the case, the eligible loan proved on paper, the repayment options, the stresses, the
 * repayment schedule, the documents to submit. Each chapter is a function given the facts; every figure is the engine's
 * (`engine/elig-paper.ts`, `engine/elig-officer.ts`), none worked out here (rule 12). The words are an issued paper's
 * (Voice 2); each sentence with figures stands finished in the copy deck.
 */
import { dmy } from '../dates';
import type { Block, Cell, Row } from '../doc/doc';
import { rs } from '../../../engine/util';
import { eligDocuments } from '../../../engine/elig-documents';
import { loanName } from '../../../engine/loan-name';
import type { EligRead } from '../../../engine/elig-officer';
import { bandOf, eligClosures, type EligClosures, type EligMethod, type EligProof, type EligStress, type EligStresses, type PaperClosure } from '../../../engine/elig-paper';
import type { Schedule } from '../../../engine/schedule';
import { assetCost, buysOn, FUTURE_RENT, fyLabel, keepBy, loanRule, PROFIT, questions, TAKE_HOME, type EligInput, type Eligibility, type Question, type Step, type WayId } from '../../../engine/eligibility';
import { D, shown } from './ask';
import { CHARGES, GAP, OWN, SPARE, amount, emiName, fundedBy, mostWord, priceName, rateOf, ratioName, share, limitsChart, loanWord, twoLoans } from './glance';
import { andList, WAY_NAME, booksYear, horizonWhy, lineWhy, loanFacts, loanName as loanKind, pct, span, whose } from './words';

export const money = (n: number): Cell => ({ text: rs(n), figure: { value: n, kind: 'amount', decimals: 0 } });
const text = (t: string, small?: true): Block => ({ kind: 'text', text: t, ...(small ? { small } : {}) }), heading = (t: string): Block => ({ kind: 'heading', text: t });
const words = (...c: string[]): Cell[] => c.map((t) => ({ text: t }));
const low = (t: string) => t.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());

/** An applicant as the paper calls them: the first the applicant, each other a co-applicant. */
export const partyOf = (who: number, many: number) => (who <= 1 ? 'Applicant' : many > 2 ? `Co-applicant ${who - 1}` : 'Co-applicant');
/** "applicants 1, 2 and 3" as the paper names them: the applicant and co-applicants 1 and 2. */
export const partiesIn = (t: string, many: number) => t.replace(/\bapplicants? (\d(?:(?:, | and )\d)*)(’s)?/g, (_, list: string, own = '') => {
  const all = list.split(/, | and /).map(Number), co = all.filter((k) => k > 1), ns = co.map((k) => `${k - 1}`);
  const others = !co.length ? '' : many <= 2 ? 'co-applicant' : `co-applicant${co.length > 1 ? 's' : ''} ${co.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0]}`;
  return `${[all.includes(1) ? 'the applicant' : '', others && (all.includes(1) || many > 2 ? others : `the ${others}`)].filter(Boolean).join(' and ')}${own}`;
});
/** A numbered party takes no article: "co-applicant 1’s salary", beside "the applicant’s salary". */
const the = (who: number, many: number) => { const t = partyOf(who, many).toLowerCase(); return /\d$/.test(t) ? t : `the ${t}`; };
/** An income's name and, when given, where it comes from (EL-19, ELIG15): the sheet's "Source", never read by the maths. */
export const sourced = (i: EligInput, l: Eligibility['lines'][number]) => { const s = l.line !== undefined ? i.applicants[l.who - 1]?.incomes[l.line]?.source?.trim() : undefined, label = l.kind === 'addback' ? 'Interest on existing loans, added back' : PROFIT.kinds.includes(l.kind) ? `${l.label} (net profit before tax)` : l.label; return s ? `${label}: ${s}` : label; };

// ---- 1. Applicant & Case Particulars ----

/** An answer in the applicant's words, as an issued paper states it (Voice 2); a stream's ticks change no count (ELIG23), so the note on them is left out. */
const STATED: [RegExp, string][] = [[/^Just me$/, 'The applicant alone'], [/^(Two|Three|Four) of us$/, '$1 applicants jointly'], [/^You$/, 'Applicant'], [/ · \d+ not counted$/, ''], [/^Loan in mind$/, 'Loan sought'], [/^Renting it out$/, 'Proposed letting'],
  [/^Down payment$/, 'Margin'], [/^My own needs$/, 'Personal needs of the applicant'], [/\ba plot you own$/, 'a plot owned'], [/\byour home$/, 'the home'], [/^Running loans$/, 'Existing loans'], [/^EMIs paid now$/, 'Existing EMIs (monthly)'], [/^All of it$/, 'In full'], [/^We own the home we live in$/, 'Owned and occupied by the applicant'], [/^We own one, but live elsewhere$/, 'Owned, not occupied by the applicant'], [/^We own none$/, 'None owned']];
export const stated = (s: string) => STATED.reduce((t, [re, to]) => t.replace(re, to), s);
export interface Answer { step: Step['id']; who?: number; id: Question['id']; loan?: number; label: string; value: string }
/** Every question answered, in the order asked, each once with its answer as shown. */
export function answers(i: EligInput, today: string): Answer[] {
  const look = structuredClone(i);
  return questions(i).flatMap((st) => st.questions.filter((q) => q.answered).map((q): Answer => {
    const d = D(q, look, today), said = shown(d, d.get());
    // A figure for a named year ("…, FY 2025-26") is that year's: "per year" said again on each would be noise (REP1).
    return { step: st.id, ...(q.who ? { who: q.who } : {}), id: q.id, ...(q.loan !== undefined ? { loan: q.loan } : {}), label: q.id === 'own' ? OWN : stated(d.short), value: stated(/\bFY \d{4}-\d{2}$/.test(d.short) ? said.replace(/ (?:a|per) (?:year|month)$/, '') : said) };
  })).filter((a) => a.value);
}

const ABOUT = new Set<Question['id']>(['name', 'does', 'dob', 'retireAge', 'exitAge', 'streams']);
/** What the income table and the loans' table state already. */
const TABLED = new Set<Question['id']>(['gross', 'amount', 'profit', 'streams']);
const SECTION: Partial<Record<Step['id'], string>> = { loan: 'Loan and purpose', purpose: 'Loan and purpose', who: 'Loan and purpose', lease: 'Lease', price: 'Purchase', letting: 'Property', property: 'Property', newLoan: 'Terms of the proposed loan', ways: 'Repayment terms stated' };

function applicantRows(i: EligInput, e: Eligibility, all: Answer[]): Row[] {
  const say = (who: number, id: Question['id']) => all.find((a) => a.who === who && a.id === id)?.value;
  const row = (label: string, of: (k: number) => string | undefined): Row[] => { const c = i.applicants.map((_, k) => of(k)); return c.some(Boolean) ? [{ cells: words(label, ...c.map((x) => x || 'Not furnished')) }] : []; };
  return [
    ...row('Name', (k) => i.applicants[k].name?.trim()),
    ...row('Occupation', (k) => i.applicants[k].does?.trim()),
    ...(i.applicants.some((a) => a.age !== undefined) ? row('Age', (k) => (i.applicants[k].age !== undefined ? `${i.applicants[k].age} years` : i.applicants[k].dob ? `Born on ${dmy(i.applicants[k].dob!)}` : undefined)) : row('Date of birth', (k) => (i.applicants[k].dob ? dmy(i.applicants[k].dob!) : undefined))),
    ...row('Retirement age', (k) => (i.applicants[k].retireAge !== undefined ? `${i.applicants[k].retireAge} years` : say(k + 1, 'retireAge'))),
    ...row('Income counted up to', (k) => { const l = e.lines.filter((x) => x.who === k + 1 && x.counted > 0 && x.exitAge !== undefined), a = [...new Set(l.map((x) => x.exitAge!))].sort((x, y) => x - y); return a.length > 1 ? `Age ${a.map((x) => `${x} (${[...new Set(l.filter((y) => y.exitAge === x).map((y) => low(y.label)))].join(', ')})`).join('; ')}` : a.length ? `Age ${a[0]}` : undefined; }),
  ];
}

/** Whose income is counted the longest: the retirement that ends the repayment, named where more than one person applies. */
const lastOut = (e: Eligibility, many: number) => `${the(e.lines.filter((l) => l.counted > 0 && l.to !== undefined).sort((a, b) => b.to! - a.to!)[0]?.who ?? 1, many)}’s`;
/** Why the loan runs as long as it does, in months and years. */
export const horizonLine = (e: Eligibility, kind: string, many = 1) => (e.horizon ? `${span(e.horizon.months)}, limited by ${horizonWhy(e, kind).replace(/^(?:salary|the income) is counted only up to (retirement at )?age (\d+)$/, (_, r, age) => (r ? `${many > 1 ? `${lastOut(e, many)} ` : ''}retirement at age ${age}` : `the age up to which income is counted, ${age}`)).replace(/^the lease ends then$/, 'the end of the lease')}` : '');

/** The incomes counted up to the month this many instalments end in, and no further. */
const endingAt = (e: Eligibility, n: number) => e.lines.filter((l) => l.counted > 0 && l.to === n + e.hold && l.exitAge !== undefined);
/** The period the loan is repaid over: the whole period available, or the shorter one that supports the largest loan. */
export function adoptedLine(i: EligInput, e: Eligibility): string {
  const w = e.main ? e.ways[e.main] : undefined, many = i.applicants.length, all = horizonLine(e, loanKind(i.loan), many), hold = e.hold ? `, including a moratorium of ${span(e.hold)}` : '';
  if (!w || w.id !== 'emi' || w.instalments >= e.horizon!.months - e.hold) return all.replace(/, limited/, `${hold}, limited`);
  const late = endingAt(e, w.instalments);
  return `${span(w.instalments + e.hold)}${hold}${late.length ? `, up to ${many > 1 ? `${the(late[0].who, many)}’s ` : ''}age ${late[0].exitAge}` : ''}; the longest available is ${span(e.horizon!.months)}`;
}

/** An income as the borrower gave it, by the month or by the year. */
function typed(i: EligInput, l: Eligibility['lines'][number]): [Cell, Cell] {
  const t = l.line !== undefined ? i.applicants[l.who - 1]?.incomes[l.line] : undefined, [n, per] = t?.per && t.amount !== undefined ? [t.amount, t.per] as const : [l.amount, l.period] as const;
  return [money(n), { text: per === 'year' ? 'Year' : 'Month' }];
}
const MONTHS = / (?:Months \d+ to \d+(?:, to age \d+)?|From month \d+, after possession)\.$/;
/** Why an income counts for this much, and for which months. One counted as stated needs no rule beside it. */
function basisOf(i: EligInput, l: Eligibility['lines'][number]): string {
  const why = lineWhy(l, booksYear(i));
  if (l.kind === 'addback' && l.counted > 0) return `Charged in the accounts; added back, as the EMIs are deducted in full.${MONTHS.exec(why)?.[0] ?? ''}`;
  if (l.kind === 'lease' && l.counted > 0) return `Lease rent less the municipal taxes.${MONTHS.exec(why)?.[0] ?? / Months \d+ to \d+\.$/.exec(why)?.[0] ?? ''}`;
  const s = l.simple, months = MONTHS.exec(why)?.[0] ?? '';
  if (l.counted > 0 && s && (s.tax > 0 || s.depreciation || s.deductions || s.pct !== undefined)) {
    const less = [s.tax > 0 ? 'income tax' : '', s.deductions ? 'other deductions' : ''].filter(Boolean).join(' and '), n = s.figures.length;
    const fy = booksYear(i), of = s.depreciation ? `${n > 1 ? `Average profit of ${n} years` : fy ? `Profit of FY ${fyLabel(fy)}` : 'Profit'} plus depreciation` : n > 1 ? `Average of ${n} years` : 'Amount stated';
    // In the order it is worked: the average, the tax off it, then the share of what is left.
    return s.pct === undefined ? `${of}${less ? `, less ${less}` : ''}.${months}` : less ? `${of}, less ${less}; ${pct(s.pct)} of the balance is counted.${months}` : `${pct(s.pct)} of the ${n > 1 ? `average of ${n} years` : 'amount stated'} is counted.${months}`;
  }
  const n = s?.figures.length ?? 1, fy = booksYear(i);
  if (l.counted > 0 && n > 1 && Math.round(l.counted) === Math.round(s!.year / 12)) return `Average of ${n} years${fy ? ` to FY ${fyLabel(fy)}` : ''}, counted in full.${months}`;
  if (l.counted <= 0 || Math.round(l.counted) !== Math.round(l.monthly)) return why;
  return `Counted in full.${MONTHS.exec(why)?.[0] ?? ''}`;
}
/** What the borrower vouches for (ELIG23): once for all where every income is vouched for alike. */
const declared = (v: string[]) => `${andList([...(v.includes('continuous') ? ['continuous'] : []), ...(v.includes('verifiable') ? ['supported by documents'] : [])])}`;
function vouchLines(i: EligInput, e: Eligibility, many: number): Block[] {
  const of = e.lines.filter((l) => l.vouched?.length), same = of.length > 1 && of.length === e.lines.length && new Set(of.map((l) => l.vouched!.join())).size === 1;
  if (same) return [text(`The applicant${many > 1 ? 's declare' : ' declares'} each income above to be ${declared(of[0].vouched!)}.`, true)];
  return of.map((l) => { const t = sourced(i, l), who = the(l.who, many); return text(`${many > 1 ? `${who.replace(/^./, (c) => c.toUpperCase())}’s ${low(t)}` : t} is declared as ${declared(l.vouched!)}.`, true); });
}

export function particulars(i: EligInput, e: Eligibility, today: string): Block[] {
  const all = answers(i, today), many = i.applicants.length, who = applicantRows(i, e, all), tabled = !!i.loans?.length;
  const about: Row[] = [], groups = [...new Set(Object.values(SECTION))];
  for (const g of groups) {
    const rows = all.filter((a) => a.who === undefined && a.loan === undefined && SECTION[a.step] === g).map((a): Row => ({ cells: words(a.label, a.value) }));
    if (g === 'Terms of the proposed loan' && e.horizon) rows.push({ cells: words('Repayment period', adoptedLine(i, e)) });
    if (rows.length) about.push({ kind: 'head', cells: words(g) }, ...rows);
  }
  const extra = i.applicants.flatMap((_, k): Row[] => { const rows = all.filter((a) => a.who === k + 1 && !(tabled && a.loan !== undefined) && !ABOUT.has(a.id) && !TABLED.has(a.id) && a.id !== 'emis' && !(a.id === 'plInterest' && e.lines.some((l) => l.kind === 'addback'))).map((a): Row => ({ cells: words(a.label, a.value) })); return rows.length ? [...(many > 1 ? [{ kind: 'head' as const, cells: words(partyOf(k + 1, many)) }] : []), ...rows] : []; });
  const rest = all.filter((a) => a.step === 'running' && a.id !== 'plInterest' && a.loan === undefined && !(tabled && a.id === 'emis'));
  return [
    ...(who.length ? [heading(many > 1 ? 'Applicants' : 'Applicant'), { kind: 'table' as const, table: { columns: [{ label: 'Particulars' }, ...i.applicants.map((_, k) => ({ label: many > 1 ? partyOf(k + 1, many) : 'As stated' }))], rows: who } }] : []),
    heading(e.cap ? 'Loan, property and margin' : 'Loan'),
    { kind: 'table', table: { columns: [{ label: 'Particulars', wrap: 30 }, { label: 'As stated', wrap: 40 }], rows: about } },
    heading('Income stated and counted'),
    { kind: 'table', table: { stack: true, columns: [...(many > 1 ? [{ label: 'Applicant', wrap: 12 }] : []), { label: 'Source of income', wrap: 14 }, { label: 'Amount stated' }, { label: 'Period' }, { label: 'Monthly' }, { label: 'Counted (monthly)' }, { label: 'Basis', wrap: 38 }],
      rows: e.lines.map((l) => ({ cells: [...(many > 1 ? words(partyOf(l.who, many)) : []), { text: sourced(i, l) }, ...typed(i, l), money(l.monthly), money(l.counted), { text: basisOf(i, l) }] })) } },
    // ELIG23 point 4: a tick only adds this line; an income counts the same without it.
    ...vouchLines(i, e, many),
    ...(extra.length ? [heading('Accounts and income-tax figures stated'), { kind: 'table' as const, table: { columns: [{ label: 'Particulars', wrap: 40 }, { label: 'As stated' }], rows: extra } }] : []),
    ...loansTable(i, e, all),
    ...(rest.length ? [heading('Existing loans'), { kind: 'table' as const, table: { columns: [{ label: 'Particulars' }, { label: 'As stated' }], rows: rest.map((a) => ({ cells: words(many > 1 && a.who ? `${partyOf(a.who, many)}: ${low(a.label)}` : a.label, a.value) })) } }] : []),
  ];
}

/** Every existing loan by its name: its EMI, its end, what is outstanding, and what the computation does with it. */
function loansTable(i: EligInput, e: Eligibility, all: Answer[]): Block[] {
  if (!i.loans?.length) return [];
  const own = new Set<Question['id']>(['loanEmi', 'loanEnds', 'loanBalance', 'loanType']);
  const rows = i.loans.map((l, k): Row => {
    const say = (id: Question['id']) => all.find((a) => a.loan === k && a.id === id)?.value, v = e.loans?.find((x) => x.k === k);
    const more = loanFacts({ ...i, loans: i.loans!.map((x) => ({ ...x, emi: 0 })) }, k, (id) => (own.has(id) ? undefined : say(id)), false, true);
    const status = v?.soon ? 'EMI not deducted: 12 or fewer instalments remain' : v?.closed ? 'To be closed before sanction: EMI not deducted' : v?.monthsLeft === 0 ? 'Repaid: EMI not deducted' : 'Continues: EMI deducted';
    return { cells: [{ text: loanName(i.loans, k) }, l.emi === undefined ? { text: 'Not furnished' } : amount(l.emi), { text: say('loanEnds') ?? 'Not furnished' }, l.balance === undefined ? { text: 'Not furnished' } : amount(l.balance), { text: `${status}${more ? `. ${more.replace(/^[a-z]/, (c) => c.toUpperCase())}` : ''}` }] };
  });
  // What no loan states is no column: "Not furnished" on every row says nothing.
  const keep = [true, true, i.loans.some((_, k) => all.some((a) => a.loan === k && a.id === 'loanEnds')), i.loans.some((l) => l.balance !== undefined), true], only = <T>(xs: T[]) => xs.filter((_, k) => keep[k]);
  return [heading('Existing loans'), { kind: 'table', table: { unit: 'Amount in rupees', columns: only([{ label: 'Loan' }, { label: 'EMI (monthly)' }, { label: 'Last EMI' }, { label: 'Balance outstanding' }, { label: 'Treatment', wrap: 34 }]), rows: rows.map((r) => ({ cells: only(r.cells) })) } }];
}

// ---- 2. Loan Eligibility & Calculation Proof ----

const stepName = (i: EligInput, id: 'income' | 'property' | 'needed') => (id === 'income' ? `Loan supported by ${i.loan === 'lrd' ? 'the net rent' : i.loan === 'pension' ? 'the pension' : 'income'}` : id === 'property' ? 'Loan supported by property' : 'Loan needed for the purchase');

/** What repays the part of the loan one EMI does not: the later months' surplus, and the lump sum where the way has one. */
const RESTS: Partial<Record<WayId, string>> = { retire: 'the retirement benefits and the EMI from the pension', balloon: 'the balloon payment', bullet: 'the lump sum at the end' };
/** Which of the limits decides the loan, and why, each limit with its amount. */
export function bindsLine(i: EligInput, r: EligRead, p: EligProof): string {
  const of = (id: EligProof['binds']) => p.steps.find((s) => s.id === id)?.amount, income = of('income')!, property = of('property'), needed = of('needed'), src = i.loan === 'lrd' ? 'net rent' : i.loan === 'pension' ? 'pension' : 'income';
  if (p.binds === 'needed') return `The purchase needs a loan of ${rs(needed!)} after the borrower’s contribution of ${rs(p.needed!.own)}. The ${property === undefined ? src : `${src} and the property`} support${property === undefined ? 's' : ''} ${rs(r.eligible)}, so the amount needed decides the maximum eligible loan for this purchase.${r.asked && i.wanted !== undefined && i.wanted > needed! ? ` The loan sought, ${rs(i.wanted)}, is more than the purchase needs.` : ''}`;
  if (p.binds === 'property') return `The value of the property decides the maximum eligible loan. The ${src} supports ${rs(income)}, but the property permits only ${rs(property!)}.`;
  // One surplus repays the whole loan only where one EMI does; in tiers each stretch of months repays its part.
  const why = `The ${src} decides the maximum eligible loan: ${!p.more ? `the surplus of ${rs(p.surplus)} per month repays` : RESTS[p.way] ? `the surplus, with ${RESTS[p.way]}, repays` : `with ${low(WAY_NAME[p.way])}, the monthly surplus over ${span(r.instalments)} repays`} ${rs(income)}`;
  return property === undefined ? `${why}.` : property > income ? `${why}, against ${rs(property)} permitted on the property.` : `${why}, the same as the property permits.`;
}

/** The calculation written down line by line, each step ending on its result, the last on the lowest of them. */
export function proofBlocks(i: EligInput, e: Eligibility, p: EligProof): Block[] {
  const many = i.applicants.length, rent = i.loan === 'lrd', f = ratioName(i), c = p.cap, n = p.needed, row = (label: string, basis: string, a: number, kind?: 'total'): Row => ({ ...(kind ? { kind } : {}), cells: [{ text: label }, { text: basis }, amount(a)] }), head = (t: string): Row => ({ kind: 'head', cells: words(t) });
  const steps = p.steps.length > 1, num: Record<string, number> = { income: 3, property: 4, needed: c ? 5 : 4 }, listed = p.steps.map((s) => num[s.id]);
  const late = p.from > 1 ? `, from month ${p.from}` : '';
  const rows: Row[] = [
    head(`Step 1: Monthly ${rent ? 'net rent' : 'income'} counted${late}`),
    ...p.incomes.map((l, k) => row(`${k ? 'Add: ' : ''}${(many > 1 ? `${partyOf(l.who, many)}: ${low(sourced(i, l.line))}` : sourced(i, l.line)).replace(/, added back$/, '').replace(/ \(net profit before tax\)/, '')}`, countedBy(i, l.line), l.amount)),
    row(`Total monthly ${rent ? 'net rent' : 'income'} counted`, '', p.income, 'total'),
    head('Step 2: Surplus available for the new EMI'),
    row(`Maximum EMIs permitted (${f} ${share(p.foirPct)})`, `${rs(p.income)} − ${rs(p.keep)} ${rent ? `(${share(100 - p.foirPct)} retained)` : 'for living expenses'}`, p.most),
    ...p.loans.map((l) => row(`Less: ${l.name}`, 'Existing EMI', l.amount)),
    row('Surplus available for the new EMI', '', p.surplus, 'total'),
    head(`Step 3: ${stepName(i, 'income')}`),
    ...(p.more && p.one !== undefined ? [row('Loan repaid by a standard EMI', `${rs(p.surplus)} per month, ${span(p.instalments)}, ${rateOf(p.ratePct)} p.a.`, p.one), row(`Add: Loan repaid by ${RESTS[p.way] ?? 'the remaining surplus'}`, RESTS[p.way] ? '' : WAY_NAME[p.way], p.more)] : [row(`Loan repaid by the surplus`, `${rs(p.surplus)} per month, ${span(p.instalments)}, ${rateOf(p.ratePct)} p.a.`, p.byIncome)]),
    row(stepName(i, 'income'), '', p.byIncome, 'total'),
    ...(c ? [head('Step 4: Loan supported by property'),
      row(`At the margin of ${pct(c.marginPct)}`, `${pct(100 - c.marginPct)} of ${rs(c.cost)}${c.charges ? ', charges included' : ''}`, c.byMargin),
      ...(c.rbi ? [row('At RBI’s loan-to-value ceiling', p.capped ? `${pct(c.rbi.pct)}, up to the most its band permits` : `${pct(c.rbi.pct)} of ${rs(c.cost)}${bandWords(c.rbi.amount, c.rbi.pct)}`, c.rbi.amount)] : []),
      row(`Loan supported by property${c.rbi ? ' (lowest of the above)' : ''}`, '', c.amount, 'total')] : []),
    ...(n && p.steps.some((s) => s.id === 'needed') ? [head(`Step ${num.needed}: Loan needed for the purchase`), row(priceName(i), 'As stated', n.price), ...(n.charges ? [row(`Add: ${CHARGES}`, 'As stated', n.charges)] : []), row(`Less: ${OWN}`, 'As stated', n.own), row('Loan needed for the purchase', n.loan !== n.net ? 'Rounded up to the next thousand' : '', n.loan, 'total')] : []),
    ...(steps ? [head(`Maximum eligible loan = lowest of Steps ${listed.slice(0, -1).join(', ')} and ${listed.at(-1)}`),
      ...p.steps.map((s) => row(`Step ${num[s.id]}: ${low(stepName(i, s.id))}`, s.id === p.binds ? 'Decides the loan' : '', s.amount)), row(`Maximum eligible loan${p.binds === 'needed' ? ' for this purchase' : ''} (lowest of the above)`, '', p.loan, 'total')] : [row('Maximum eligible loan = Step 3', '', p.loan, 'total')]),
  ];
  // The step the case cannot hold yet is named, with what it waits for.
  const unasked = !n && buysOn(i) && assetCost(i) !== undefined && i.own === undefined ? [text('The borrower’s contribution is not stated, so the loan needed for the purchase (cost less contribution) is not included in the steps above.', true)] : [];
  return [heading('Step-by-step eligibility proof'),
    { kind: 'table', table: { sum: true, unit: 'Amount in rupees', columns: [{ label: 'Particulars', wrap: 48 }, { label: 'Basis', wrap: 46 }, { label: 'Amount' }], rows } },
    ...unasked, ...keepLine(i, p), ...taxLine(p),
    ...(p.perLakh && p.one !== undefined ? [text(`EMI on a loan of ₹1,00,000 at ${rateOf(p.ratePct)} p.a. over ${span(p.instalments)} = ₹${p.perLakh.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}. Loan repaid by ${rs(p.surplus)} per month = ${rs(p.surplus)} ÷ ₹${p.perLakh.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 6 })} × ₹1,00,000 = ${rs(p.exact!)}, rounded down to ${rs(p.one)}.`, true)] : []),
    ...(e.horizon && (e.horizon.sets !== 'loan' || (!p.more && p.instalments < e.horizon.months - e.hold)) ? [text(periodLine(i, e, p), true)] : []),
  ];
}
/** RBI's band the loan falls in, named beside its share. */
const bandWords = (loan: number, share: number) => { const b = bandOf(loan); return b.pct !== share ? '' : b.over ? `, for a loan above ${rs(b.over)}${b.upTo !== undefined ? ` and up to ${rs(b.upTo)}` : ''}` : `, for a loan up to ${rs(b.upTo!)}`; };
/** Why the FOIR is what it is: the rule on living expenses it follows from. */
export function keepLine(i: EligInput, p: EligProof): Block[] {
  const by = keepBy(i, p.income), rule = `Living expenses are retained at ${pct(TAKE_HOME.pct)} of an income up to ${rs(TAKE_HOME.upToYear)} per year, and at ${rs(TAKE_HOME.aboveMonth)} per month on a higher income.`;
  return by === 'pct' || by === 'most' ? [text(`${rule} On an income of ${rs(p.income)} per month, the maximum ${ratioName(i)} is therefore ${share(p.foirPct)}.`, true)] : [];
}
/** How one return's tax is divided, said only where more than one income bears it. */
export function taxLine(p: EligProof): Block[] {
  const taxed = p.incomes.filter((l) => (l.line.simple?.tax ?? 0) > 0), shared = taxed.some((l) => taxed.some((x) => x !== l && x.who === l.who)), mean = taxed.some((l) => l.line.simple!.figures.length > 1), held = taxed.some((l) => l.line.simple!.heldTax);
  return shared ? [text(`The income tax of a year is divided over that year’s incomes in proportion to their amounts.${held ? ' The income tax of the earlier year is not stated, so that year’s bonus bears tax at the rate of the latest year.' : mean ? ' An income averaged over more than one year bears the average of its yearly shares.' : ''}`, true)] : [];
}
/** The incomes that stop with a month, each named by whose it is: "the applicant’s salary and bonus stop then". */
const stopping = (ls: Eligibility['lines'], many: number) => { const own = [...new Set(ls.map((l) => l.who))].map((w) => `${the(w, many)}’s ${andList([...new Set(ls.filter((l) => l.who === w).map((l) => low(l.label)))])}`); return own.length ? `${andList(own)} ${ls.length > 1 ? 'stop' : 'stops'} then` : ''; };
/** The months the loan is worked over: the whole period available, or the part of it that supports the largest loan. */
export function periodLine(i: EligInput, e: Eligibility, p: EligProof): string {
  const all = e.horizon!.months - e.hold, hold = e.hold ? ` It includes a moratorium of ${span(e.hold)}, so the EMIs are payable from month ${e.hold + 1} to month ${p.instalments + e.hold}.` : '', late = endingAt(e, p.instalments);
  if (p.more || p.instalments >= all) return `Repayment period: ${horizonLine(e, loanKind(i.loan), i.applicants.length)}.${hold}`;
  return `Repayment period: ${span(p.instalments + e.hold)}${late.length ? `, up to ${the(late[0].who, i.applicants.length)}’s age of ${late[0].exitAge}` : ''}.${hold} A longer period, up to ${span(all + e.hold)}, supports a smaller loan, as ${stopping(late, i.applicants.length) || 'less income is counted in the later months'}.`;
}
/** An income's own sum, from the figures given to the amount a month that is counted: written out, never the rule alone. */
export function countedBy(i: EligInput, l: EligProof['incomes'][number]['line']): string {
  const s = l.simple, less = (n: number, what: string) => (Math.round(n) > 0 ? ` − ${rs(Math.round(n))} ${what}` : '');
  if (l.kind === 'lease' && i.lease?.rent !== undefined && i.lease.taxes) return `${rs(i.lease.rent)} − (${rs(i.lease.taxes)} municipal taxes ÷ 12)`;
  if (s) {
    const n = s.figures.length, base = n > 1 ? `${rs(Math.round(s.gross - (s.depreciation ?? 0)))} (average of ${n} years)` : rs(s.figures[0]);
    const parts = `${base}${s.depreciation ? ` + ${rs(Math.round(s.depreciation))} depreciation` : ''}${less(s.tax, 'income tax')}${less(s.deductions ?? 0, 'other deductions')}`;
    if (/[−+]/.test(parts) || s.pct !== undefined) return `${/[−+]/.test(parts) ? `(${parts})` : parts}${s.pct !== undefined ? ` × ${pct(s.pct)}` : ''} ÷ 12`;
    return `${base} ÷ 12`;
  }
  if (l.kind === 'future') return l.period === 'value' ? `${pct(FUTURE_RENT.countedPct)} × (${pct(FUTURE_RENT.yieldPct)} per year of ${rs(l.amount)} ÷ 12)` : `${pct(FUTURE_RENT.countedPct)} of ${rs(l.amount)}${l.period === 'year' ? ' ÷ 12' : ''}`;
  const pay = l.salary;
  if (pay?.net !== undefined) { const plus = (n: number | undefined, what: string) => (n ? ` + ${rs(Math.round(n))} ${what}` : ''), sum = `${rs(Math.round(pay.gross))}${plus(pay.variable, 'variable pay')}${plus(pay.bonus, 'bonus (monthly part)')}${less(pay.deductions ?? 0, `deductions${pay.tax === undefined ? ', income tax included' : ''}`)}`; return pay.tax ? `${sum} − (${rs(Math.round(pay.tax))} income tax ÷ 12)` : sum; }
  if (Math.round(l.counted) === Math.round(l.monthly)) return l.period === 'year' ? `${rs(l.amount)} ÷ 12` : 'As stated';
  return l.why.split(/[;.](?:\s|$)/)[0];
}
/** The steps drawn on one scale: the lowest decides the loan. The bars are the steps' own results. */
export const wallsChart = (i: EligInput, r: EligRead, p: EligProof): Block[] => (p.steps.length < 2 ? [] : limitsChart('Loan supported at each step', 'decides the loan', p.steps.map((s) => ({ label: stepName(i, s.id).replace(/^Loan (?:supported|needed) /, '').replace(/^(?:by|for) (?:the )?/, '').replace(/^./, (c) => c.toUpperCase()), amount: s.amount, ...(s.id === p.binds ? { tight: true as const } : {}) })), r));

/** The headline: the loan, its EMI, the tenure and the rate; two loans side by side where the loan read is not the largest. */
export function headline(i: EligInput, e: Eligibility, r: EligRead): Block[] {
  const two = twoLoans(i, e, r, true);
  return two.length ? two : [{ kind: 'figures', items: [{ label: 'Maximum eligible loan', value: rs(r.eligible) }, { label: emiName(r), value: rs(r.emi) }, { label: 'Tenure', value: span(r.months), ...(e.hold ? { note: `including a moratorium of ${span(e.hold)}` } : {}) }, { label: 'Interest rate', value: `${rateOf(r.ratePct)} p.a.` }] }];
}

/** The surplus month by month, only where it changes within the loan. */
export function surplusBlocks(i: EligInput, e: Eligibility, months: number): Block[] {
  const many = i.applicants.length, runs = e.stretches.filter((x) => x.to > e.hold && x.from <= months), owes = runs.some((x) => x.running > 0);
  if (runs.length < 2) return [];
  return [heading('Surplus available for the EMI, month-wise'), { kind: 'table', table: { unit: 'Amount in rupees',
    columns: [{ label: 'Months' }, { label: 'Income counted' }, { label: 'Retained' }, ...(owes ? [{ label: 'Existing EMIs' }] : []), { label: 'Surplus' }, ...(many > 1 ? [{ label: 'Income of', wrap: 24 }] : [])],
    rows: runs.map((x) => ({ cells: [{ text: `${Math.max(x.from, e.hold + 1)} to ${Math.min(x.to, months)}` }, amount(x.income), amount(x.keep), ...(owes ? [amount(x.running)] : []), amount(x.room), ...(many > 1 ? [{ text: parties(x.who, many) }] : [])] })) } }];
}
const parties = (who: number[], many: number) => { const n = who.map((w, k) => (k ? low(partyOf(w, many)) : partyOf(w, many))); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] ?? whose([], many); };

/** The cost and what meets it, each side to its total, the two totals the same figure. */
export function fundingBlocks(i: EligInput, r: EligRead, e: Eligibility): Block[] {
  const f = r.funding, shut = (e.loans ?? []).filter((l) => l.closed && (i.loans?.[l.k]?.balance ?? 0) > 0);
  if (!f) return [];
  const row = (t: string, n: number): Row => ({ cells: [{ text: t }, money(n)] });
  return [
    { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Amount' }], rows: [
      { kind: 'head', cells: [{ text: 'Cost' }] }, row(priceName(i), f.price), ...(f.charges ? [row(CHARGES, f.charges)] : []), { ...row('Total cost to be financed', f.cost), kind: 'total' },
      { kind: 'head', cells: [{ text: 'Means of finance' }] }, row(fundedBy(r, f), f.loan), row(OWN, f.own), ...(f.spare > 0 ? [row(`Less: ${low(SPARE)}`, f.spare)] : []), ...(f.gap > 0 ? [row(GAP, f.gap)] : []),
      { ...row('Total means of finance', f.cost), kind: 'total' },
    ] } },
    ...(f.charges === undefined ? [text(`${CHARGES} are not stated and are not included in the cost.`)] : []),
    ...(f.gap > 0 ? [text(`${f.own > 0 ? `The loan of ${rs(f.loan)} and the borrower’s contribution of ${rs(f.own)} together` : `No contribution by the borrower is stated, and the loan of ${rs(f.loan)}`} ${f.own > 0 ? 'fall' : 'falls'} short of the total cost of ${rs(f.cost)}. The borrower is to arrange a further ${rs(f.gap)}.`)] : []),
    ...(shut.length ? [text(`Outside this cost, the closure of ${andList(shut.map((l) => loanName(i.loans, l.k)))} before sanction requires the borrower to repay the outstanding ${andList(shut.map((l) => rs(i.loans![l.k].balance!)))}${shut.length > 1 ? ' respectively' : ''}.`)] : []),
  ];
}

// ---- 3. Repayment Options ----

const METHOD: Partial<Record<EligMethod['id'], string>> = { emi: 'Standard EMI', ends: 'Step-up EMI as existing loans end' };
export const methodName = (id: EligMethod['id']) => METHOD[id] ?? WAY_NAME[id];

/** The first payment against the final one under a method, why they differ, and what it does to the interest. */
export function methodLine(m: EligMethod, loan: number, hold: number, surplus?: number, one = m.months): string {
  const first = m.schedule.rows.find((x) => x.k === hold + 1)!, last = m.schedule.rows[m.schedule.rows.length - 1], at = `month ${first.k}`;
  const saved = Math.abs(m.saved) < 1 ? '' : ` Total interest is ${rs(m.interest)}, ${rs(Math.abs(m.saved))} ${m.saved > 0 ? 'less' : 'more'} than on a standard EMI${one === m.months ? '' : ` over ${span(one)}`} for the same loan.`;
  const beyond = m.fits || surplus === undefined ? '' : m.first > surplus ? ` The first instalment of ${rs(m.first)} exceeds the surplus of ${rs(surplus)} per month, so this method does not support a loan of ${rs(loan)}.` : ` An instalment in a later month exceeds the surplus of that month, so this method does not support a loan of ${rs(loan)}.`;
  // At no interest every instalment is principal alone.
  if (m.interest === 0) return `${methodName(m.id)}: ${m.first === m.last || m.id === 'emi' ? `the borrower pays ${rs(m.first)} every month${hold ? ` from ${at}` : ''}` : `the instalment is ${rs(m.first)} in ${at} and ${rs(m.last)} in the final month`}. The loan carries no interest, so each instalment repays principal only.${beyond}`;
  if (m.id === 'emi') return `Standard EMI: the borrower pays ${rs(m.first)} every month${hold ? ` from ${at}` : ''}${m.chosen || !beyond ? '' : ` for ${span(m.months)}`}. In ${at}, ${rs(first.interest)} of it is interest and ${rs(first.principal)} is principal. In the final month the interest is ${rs(last.interest)}, as the loan is nearly repaid.${beyond}`;
  if (m.id === 'principal') return `Equal principal: the borrower repays the same principal of ${rs(first.principal)} every month${hold ? ` from ${at}` : ''}, with interest on the balance. The instalment therefore reduces from ${rs(m.first)} in ${at} to ${rs(m.last)} in the final month.${saved}${beyond}`;
  return `${methodName(m.id)}: the instalment is ${rs(m.first)} in ${at} and ${rs(m.last)} in the final month.${saved}${beyond}`;
}

export function methodBlocks(ms: EligMethod[], loan: number, hold: number, surplus?: number, picked?: string): Block[] {
  if (!ms.length) return [];
  return [
    text(`Each method below repays a loan of ${rs(loan)}${ms.every((m) => m.months === ms[0].months) ? ` over ${span(ms[0].months)}` : ''}.${picked ? ` The option selected by the borrower is ${low(picked)}, computed further below for the loan sought. The assessment is on the ${low(methodName(ms.find((m) => m.chosen)!.id))}.` : ''}`),
    { kind: 'table', table: { unit: 'Amount in rupees', columns: [{ label: 'Repayment method' }, { label: hold ? `Month ${hold + 1}` : 'Month 1' }, { label: 'Final month' }, { label: 'Months' }, { label: 'Total interest' }, ...(ms.length > 1 ? [{ label: 'Interest saved' }] : []), { label: 'Within surplus' }],
      rows: ms.map((m) => ({ cells: [{ text: `${methodName(m.id)}${m.chosen ? (picked ? ' (assessed)' : ' (selected)') : ''}` }, amount(m.first), amount(m.last), { text: String(m.months), figure: { value: m.months, kind: 'count' as const, decimals: 0 } }, amount(m.interest), ...(ms.length > 1 ? [m.id === 'emi' ? { text: 'Nil' } : amount(m.saved)] : []), { text: m.fits ? 'Yes' : 'No' }] })) } },
    ...ms.map((m) => text(methodLine(m, loan, hold, surplus, ms.find((x) => x.id === 'emi')?.months))),
  ];
}

// ---- 4. Sensitivity & Stress Analysis ----

/** What standing at the ceiling means, said before the table (the brief's own sentence). */
export function fullLine(s: EligStresses, loan?: EligInput['loan']): string {
  const at = s.rows[0], value = s.rows.find((x) => x.id === 'value' && x.cut > 0);
  if (s.full === 'foir') return `At maximum eligibility, FOIR is at its ceiling of ${share(at.norm)}. Any rise in the interest rate or fall in ${loan === 'lrd' ? 'the rent' : 'income'} reduces the eligible loan, as shown below.${value ? ` A fall of ${value.by}% in the value of the property reduces it as well.` : ''}`;
  if (s.full === 'ltv') return 'At maximum eligibility, the loan is at the ceiling permitted on the property. Any fall in the value of the property reduces the eligible loan, as shown below.';
  return '';
}
const scenario = (s: EligStress) => (s.id === 'base' ? `Present terms, ${rateOf(s.ratePct)}` : s.id === 'rate' ? `Rate +${s.by}%, to ${rateOf(s.ratePct)}` : s.id === 'income' ? `Income −${s.by}%` : `Value −${s.by}%`);

/** How long the present EMI takes to repay the loan at each raised rate. */
export function heldLine(i: EligInput, r: EligRead): string {
  const up = r.stress.filter((s) => s.points), most = i.loan && loanRule(i.loan).maxYears, held = `With the EMI held at ${rs(r.emi)}, `;
  if (r.stepped || !up.length) return '';
  const past = (s: (typeof up)[number]) => (s.pastAge ? (i.loan === 'lrd' ? 'the end of the lease' : 'the age limit') : most && s.months! > most * 12 ? `the longest tenure of ${most} years` : '');
  const paid = up.filter((s) => s.months !== undefined), never = up.filter((s) => s.months === undefined), over = paid.map(past), both = paid.length > 1 && !!over[0] && over.every((x) => x === over[0]);
  if (!paid.length) return `${held}the loan cannot be repaid at ${never.map((s) => rateOf(s.ratePct)).join(' or ')}, as the EMI does not cover the interest.`;
  const hold = r.months > r.instalments ? ', including the moratorium,' : '';
  return `${held}repayment${hold} takes ${paid.map((s, k) => `${span(s.months!)} at ${rateOf(s.ratePct)}${over[k] && !both ? `, beyond ${over[k]}` : ''}`).join(' and ')}${both ? `, ${paid.length === 2 ? 'both' : 'all'} beyond ${over[0]}` : ''}.${never.length ? ` At ${never.map((s) => rateOf(s.ratePct)).join(' or ')} the EMI does not cover the interest.` : ''}`;
}

export function stressBlocks(i: EligInput, s: EligStresses, at: EligRead): Block[] {
  const ltv = s.rows.some((x) => x.ltv !== undefined), f = ratioName(i), line = fullLine(s, i.loan).replace(/\bFOIR\b/, f), held = heldLine(i, at), ratio = (n: number): Cell => ({ text: share(n), ...(Number.isFinite(n) ? { figure: { value: n, kind: 'ratio' as const, decimals: 1 } } : {}) });
  const kinds = [['rate', 'Rise in the interest rate'], ['income', i.loan === 'lrd' ? 'Fall in the rent' : 'Fall in income'], ['value', 'Fall in the value of the property']] as const;
  const sought = !!at.asked && s.loan === at.loan && s.loan !== at.eligible;
  const row = (x: EligStress): Row => ({ cells: [{ text: i.loan === 'lrd' ? scenario(x).replace(/^Income/, 'Rent') : scenario(x) }, amount(x.emi), ratio(x.foir), ratio(x.norm), ...(ltv ? [x.ltv === undefined ? { text: '' } : ratio(x.ltv)] : []), amount(x.eligible), { text: x.id === 'base' ? '' : x.cut > 0 ? `${sought ? 'Loan sought reduced' : 'Reduced'} by ${rs(x.cut)}` : sought ? 'Loan sought still eligible' : 'No reduction' }] });
  return [
    text(`The EMI${ltv ? `, ${f} and LTV` : ` and ${f}`} are shown on ${s.loan === at.eligible ? 'the maximum eligible loan of' : at.asked && s.loan === at.loan ? 'the loan sought of' : 'a loan of'} ${rs(s.loan)}, repayable over ${span(at.months)}${at.months > at.instalments ? `, including a moratorium of ${span(at.months - at.instalments)}` : ''}. The eligible loan is computed afresh for each scenario.`),
    ...(line ? [text(line)] : []),
    { kind: 'table', table: { stack: true, unit: 'Amount in rupees', columns: [{ label: 'Scenario' }, { label: at.stepped ? 'First EMI' : 'EMI (monthly)' }, { label: f }, { label: f.length > 6 ? 'Norm' : `${f} norm` }, ...(ltv ? [{ label: 'LTV' }] : []), { label: 'Eligible loan' }, { label: 'Effect on the loan', wrap: 24 }],
      rows: [row(s.rows[0]), ...kinds.flatMap(([id, t]): Row[] => { const x = s.rows.filter((y) => y.id === id); return x.length ? [{ kind: 'head', cells: words(t) }, ...x.map(row)] : []; })] } },
    ...(held ? [text(held)] : []),
  ];
}

/** What closing every existing loan does, said with its amounts. `shut`: loans the assessment already takes as closed. */
export function closureLine(i: EligInput, r: EligRead, c: EligClosures, shut: string[] = []): string {
  const a = c.all, one = c.rows.length === 1, them = one ? loanName(i.loans, c.rows[0].k) : shut.length ? 'the continuing loans' : 'all existing loans', top = c.needed !== undefined && c.needed <= r.eligible;
  if (!a) return '';
  const already = shut.length ? ` ${andList(shut)} ${shut.length > 1 ? 'are' : 'is'} already taken as closed before sanction and ${shut.length > 1 ? 'are' : 'is'} not included.` : '';
  if (a.unlocks <= 0) return `Closure of ${them} does not increase the maximum eligible loan of ${rs(c.from)}${top ? ', as the purchase needs no larger loan' : a.property ? ', as the value of the property sets the limit' : ''}.${already}`;
  const why = a.needs ? ', the loan needed for the purchase' : a.property ? ', where the value of the property sets the limit' : '';
  const by = c.alone.map((k) => loanName(i.loans, k)), alone = by.length === 1 ? ` Closure of ${by[0]} alone gives the same increase.` : by.length ? ` Closure of any one of ${by.slice(0, -1).join(', ')} or ${by[by.length - 1]} gives the same increase.`.replace(/any one of (?=[^,]* or )/, by.length === 2 ? 'either ' : 'any one of ') : '';
  const net = a.net === undefined || !a.balance ? '' : a.net >= 0 ? ` The outstanding balance to be repaid is ${rs(a.balance)}, which is ${a.net < 1 ? 'equal to' : `${rs(a.net)} less than`} the increase.` : ` The outstanding balance to be repaid is ${rs(a.balance)}, which is ${rs(-a.net)} more than the increase.`;
  const sought = r.asked && i.wanted !== undefined && c.from < i.wanted && a.eligible >= i.wanted ? ` The loan sought of ${rs(i.wanted)} is then within the maximum eligible loan.` : '';
  return `Closure of ${them} before sanction increases the maximum eligible loan by ${rs(a.unlocks)}, from ${rs(c.from)} to ${rs(a.eligible)}${why}.${sought}${net}${alone}${already}`;
}
/** Each existing loan closed before the sanction: its EMI, what closing takes, the loan then eligible, and the gain net of the balance. */
export function closureBlocks(i: EligInput, e: Eligibility, r: EligRead): Block[] {
  if (!r.closures.length) return [];
  const c = eligClosures(i, r), shut = (e.loans ?? []).filter((l) => l.closed).map((l) => loanName(i.loans, l.k)), paid = c.rows.some((x) => x.balance !== undefined), blank = { text: 'Not furnished' };
  const cells = (name: string, x: PaperClosure): Cell[] => [{ text: name }, amount(x.emi), ...(paid ? [x.balance === undefined ? blank : amount(x.balance)] : []), amount(x.eligible), amount(x.unlocks), ...(paid ? [x.net === undefined ? blank : amount(x.net)] : [])];
  const missing = c.rows.filter((x) => x.balance === undefined).map((x) => loanName(i.loans, x.k));
  return [
    heading(paid ? 'Closure of existing loans: cost and benefit' : 'Closure of existing loans'),
    text(closureLine(i, r, c, shut)),
    { kind: 'table', table: { unit: 'Amount in rupees', columns: [{ label: 'Loan closed' }, { label: 'EMI (monthly)' }, ...(paid ? [{ label: 'Balance repaid' }] : []), { label: 'Eligible loan then' }, { label: 'Increase' }, ...(paid ? [{ label: 'Increase less balance' }] : [])], rows: [
      ...c.rows.map((x) => ({ cells: cells(loanName(i.loans, x.k), x) })),
      ...(c.all && c.rows.length > 1 ? [{ kind: 'total' as const, cells: cells(shut.length ? 'All continuing loans' : 'All existing loans', c.all) }] : []),
    ] } },
    ...(missing.length ? [text(`The balance outstanding on ${missing.length === c.rows.length ? (missing.length > 1 ? 'these loans' : 'this loan') : andList(missing)} is not furnished, so ${missing.length === c.rows.length ? 'the increase is not compared with the balance' : `the increase is compared with the balance for ${andList(c.rows.filter((x) => x.balance !== undefined).map((x) => loanName(i.loans, x.k)))} only`}.`, true)] : []),
  ];
}

// ---- 5. Loan Repayment Schedule ----

export function scheduleBlocks(s: Schedule, loan: number, hold: number, ratePct: number, way: EligMethod['id']): Block[] {
  const first = s.rows.find((x) => x.k === hold + 1)!, last = s.rows[s.rows.length - 1], opening = (k: number) => (k ? s.years[k - 1].closing : loan);
  const month = (t: string, x: Schedule['rows'][number]): Row => ({ cells: [{ text: t }, amount(x.opening), amount(x.paid), amount(x.principal), amount(x.interest), amount(x.closing)] });
  const cols = (l: string, paid: string) => [{ label: l }, { label: 'Opening balance' }, { label: paid }, { label: 'Principal repaid' }, { label: 'Interest paid' }, { label: 'Closing balance' }];
  return [
    text(`Loan of ${rs(loan)} at ${rateOf(ratePct)} p.a., repayable ${way === 'emi' ? 'by standard EMI' : way === 'principal' ? 'in equal instalments of principal' : `in varying instalments (${low(methodName(way))})`} over ${span(last.k)}${hold ? `, including a moratorium of ${span(hold)}` : ''}.`),
    { kind: 'table', table: { unit: 'Amount in rupees', columns: cols('Month', 'Instalment'), rows: [month(`Month ${first.k}`, first), month(`Final month (${last.k})`, last)] } },
    heading('Year-wise repayment schedule'),
    { kind: 'table', table: { unit: 'Amount in rupees', columns: cols('Year', hold ? 'Total payments' : 'Total EMIs'), rows: [
      ...s.years.map((y, k): Row => ({ cells: [{ text: y.year }, amount(opening(k)), amount(y.paid), amount(y.principal), amount(y.interest), amount(y.closing)] })),
      { kind: 'total', cells: [{ text: 'Total' }, { text: '' }, amount(s.paid), amount(s.paid - s.interest), amount(s.interest), { text: '' }] },
    ] } },
  ];
}
/** Every month of the loan, for the Excel copy alone. */
export const monthly = (s: Schedule): Block => ({ kind: 'table', table: { unit: 'Amount in rupees', columns: [{ label: 'Month' }, { label: 'Year' }, { label: 'Opening balance' }, { label: 'Instalment' }, { label: 'Principal repaid' }, { label: 'Interest paid' }, { label: 'Closing balance' }],
  rows: s.rows.map((x) => ({ cells: [{ text: String(x.k), figure: { value: x.k, kind: 'count' as const, decimals: 0 } }, { text: x.year }, amount(x.opening), amount(x.paid), amount(x.principal), amount(x.interest), amount(x.closing)] })) } });

// ---- 6. Documents to Submit for Loan Appraisal ----

/** The last chapter: the documents each fact of the case calls for, then the signature. */
export function papersBlocks(i: EligInput, e: Eligibility, name: string): Block[] {
  const many = i.applicants.length > 1;
  return [
    { kind: 'table', table: { groups: true, columns: [{ label: 'Document', wrap: 44 }, { label: 'Purpose', wrap: 36 }],
      rows: eligDocuments(i, e).groups.flatMap((g): Row[] => [{ kind: 'head', cells: [{ text: g.id === 'identity' && !i.own ? 'Identity' : g.title }] }, ...g.rows.map((r) => ({ cells: [{ text: r.what }, { text: r.why }] }))]) } },
    { kind: 'signature', lines: [`The particulars above are furnished by the ${many ? 'applicants' : 'applicant'}; the computation is based on them.`, `For ${name || (many ? 'the applicants' : 'the applicant')}`, '', many ? 'Signature of each applicant' : 'Signature', 'Date:', 'Place:'] },
  ];
}
