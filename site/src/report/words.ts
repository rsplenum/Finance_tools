/**
 * The report's words (REP2, D-AI-01, D-AI-02), apart from the page: the user's own inputs as words for the AI (never a
 * figure of the project), its answer checked (engine/narrative.ts), what the document still needs, and the words as
 * sections of the document once the borrower ticks them as true. Pure, no DOM.
 */
import { NOTES, SECTIONS, blanksOf, checkDraft, type NarrativeInput, type NoteId } from '../../../engine/narrative';
import { BORROWERS } from '../../../engine/tax';
import { PMEGP, PMFME } from '../../../engine/report';
import { otherName, otherText } from './offers';
import { printable } from '../doc/face';
import { idIn, withoutId, withoutIds } from '../ids';
import { GOING_RATE } from '../../../engine/loan-share';
import { AREA_CHOICES, CATEGORY_CHOICES, HEADS, factsOf, guaranteeOf, type ReportState, type ReportWords } from './model';

export const NO_NOTES = Object.fromEntries(NOTES.map((n) => [n.id, ''])) as Record<NoteId, string>;
export const wordsOf = (s: ReportState): ReportWords => s.words ?? { notes: NO_NOTES };

/** What the AI is given: the business as the user typed it, and the report's choices in words. */
export function narrativeOf(s: ReportState): NarrativeInput {
  const label = <T,>(c: { value: T; label: string }[], v?: T) => c.find((o) => o.value === v)?.label ?? '';
  const scheme = s.scheme === 'pmegp'
    ? [PMEGP.label, s.category && `${label(CATEGORY_CHOICES, s.category).split(':')[0].toLowerCase()} category`, s.area && `in ${s.area === 'rural' ? 'a rural area' : 'an urban area'}`].filter(Boolean).join(', ')
    : s.scheme === 'pmfme' ? [PMFME.label, s.district?.trim() && `${s.district.trim()} district${s.state ? ` in ${s.state}` : ''}`, s.odopProduct?.trim() && `its ODOP product ${s.odopProduct.trim()}`].filter(Boolean).join(', ')
    : s.scheme === 'mudra' ? 'Mudra, the Pradhan Mantri Mudra Yojana' : otherName(s) ?? '';
  const g = guaranteeOf(s);
  const finance = [
    'The promoters’ own money',
    ...(s.scheme === 'pmegp' ? ['PMEGP’s margin money, a subsidy held against the loan'] : (s.subsidy.trim() || otherText(s)) ? ['A capital subsidy'] : []),
    ...(s.unsecured.trim() ? ['Unsecured loans'] : []),
    `A term loan from a bank${g ? `, guaranteed under ${g.toUpperCase()}` : ''}`,
  ];
  // No ID number ever leaves the device for the AI (D-BIZ-39 point 7): taken out of every text sent.
  return withoutIds({
    name: s.doc.name.trim(), activity: factsOf(s).activity.trim(), address: s.doc.address.trim(),
    constitution: BORROWERS.find((b) => b.id === s.borrower)?.label ?? '', scheme,
    stage: s.salesBy === 'expansion' ? 'expansion' : 'new',
    products: s.salesBy !== 'typed' ? s.products.map((p) => p.name.trim()).filter(Boolean) : [],
    covers: HEADS.filter((h) => s.cost[h.id].trim() && !/^[0.,\s]*$/.test(s.cost[h.id])).map((h) => h.label),
    finance,
    notes: wordsOf(s).notes,
  });
}

/** The AI's answer, checked against what was sent: the new words, not yet ticked. */
export function drafted(w: ReportWords, answer: unknown, sent: NarrativeInput): ReportWords {
  const { draft, dropped, fromAnswers } = checkDraft(answer, sent);
  return { notes: w.notes, draft, ai: true, dropped, fromAnswers, confirmed: false };
}

const written = (w?: ReportWords) => SECTIONS.some((x) => w?.draft?.[x.id].trim());
/** The blanks still open in the words, all sections together (WORDS1): the tick waits until there are none. */
export const openBlanks = (w?: ReportWords): number => SECTIONS.reduce((n, x) => n + blanksOf(w?.draft?.[x.id] ?? '').length, 0);
/** Ticked, and no blank left open since: only then do the words count. */
export const wordsTrue = (w?: ReportWords): boolean => !!w?.confirmed && openBlanks(w) === 0;

/** What the document still needs from the words: its blanks filled, the tick, then English letters. None without words. */
export function wordsNeeds(w?: ReportWords): string[] {
  if (!written(w)) return [];
  const open = openBlanks(w);
  if (open) return [`The report’s words: fill in ${open === 1 ? 'the blank' : `the ${open} blanks`} in [brackets], then tick that they are true`];
  if (!w?.confirmed) return ['The report’s words: read them, then tick that they are true'];
  if (SECTIONS.some((x) => idIn(w.draft?.[x.id] ?? ''))) return ['The report’s words, without the ID number'];
  return SECTIONS.every((x) => printable(w.draft?.[x.id] ?? '')) ? [] : ['The report’s words, in English letters'];
}

/** The words as sections of the document, each with its heading; only once ticked with no blank open, a section left empty left out. */
export function wordsSections(w?: ReportWords): [string, string][] {
  if (!w || !wordsTrue(w) || !written(w)) return [];
  return SECTIONS.flatMap((x): [string, string][] => {
    // An ID number typed into the words never prints (D-BIZ-39 point 7): the paper lists it as still needed, and prints the rest.
    const t = withoutId(w.draft?.[x.id].trim() ?? '');
    return t ? [[x.label, t]] : [];
  });
}

// The page's own words, in one place, ready for a second language (WORDS1, D-UX-344). Sentences built around a figure
// stay with the model that builds them.
export const W = {
  kind: 'A report for a new term loan',
  title: 'Project report',
  // The verdict's question, above its word in the DSCR's headline type (UX-19.4).
  asked: 'Viability',
  lead: 'The report a lender asks for with a new term loan. Keep your costs and expected sales at hand.',
  cost: 'Leave a head blank if it does not apply. The working-capital margin is added automatically.',
  promoters: 'The balance is the promoters’ contribution.',
  // FLOW1: PMEGP's own condition (engine/data/report.json): only new units can apply.
  noPmegp: 'PMEGP finances new units only, so it is not available for an expansion.',
  pmegpSetAside: 'PMEGP finances new units only: it is removed for an expansion, and the report continues with no scheme. Choosing a new unit again restores it.',
  holiday: 'The moratorium runs until then, unless you type another.',
  holidayTill: 'The loan’s moratorium runs until then.',
  holidayOpen: 'Until the sales start month, once entered; or type the months.',
  noConcession: 'None ticked: the full fee applies.',
  // PR-09, PR-10: the suggested rate and the loan's usual share of the cost.
  goingRate: `RBI’s repo rate, ${GOING_RATE.repoPct.toFixed(2)}%, plus ${GOING_RATE.spreadPoints.toFixed(2)} points, the average that banks added to it on new MSME loans. Type the rate your bank quotes.`,
  bankMargin: 'The share of the cost your bank wants from you, if it has told you.',
  // PR-06: working capital on the cost step.
  wcMargin: 'The money held in stock and in what buyers owe you. Your margin for it is part of the cost; the bank lends the rest as a cash credit limit beside the term loan.',
  wcWhole: 'The money held in stock and in what buyers owe you. The scheme’s loan covers it with the assets, so all of it is part of the cost.',
  ownOver: 'The bank loans, subsidy and unsecured loans add up to more than the cost of project so far. Add the rest of the cost, or ask for a smaller loan.',
  salesByWhy: (grow: boolean) => (grow ? 'Existing sales beside the new line, as the report is for an expansion.' : 'Usual for a new unit: each product, its monthly quantity and its price.'),
  heads: 'Where heads are entered, the total is the sum of the heads.',
  pending: 'Answer this to finish the report.',
  // The Check step (CHECK1): one flow, each thing said once. The answer, why, the ways that make it work in one list
  // under one button's words, then the fine-tuning.
  toWork: 'See the ways to make it work',
  work: 'Make it work',
  workLead: 'Each way below meets every benchmark on its own. Pick one: it changes your answers, and you can undo it.',
  workLeadCash: 'Each way below keeps the cash from running out. Pick one: it changes your answers, and you can undo it.',
  workLeadBoth: 'Each way below meets every benchmark and keeps the cash from running out, on its own. Pick one: it changes your answers, and you can undo it.',
  workWait: 'Finding the options…',
  workNone: 'No option works for these figures.',
  keep: 'Keep the loan applied for',
  less: 'Or change the loan', lessOnly: 'Change the loan',
  repay: 'Change the repayment method',
  use: 'Use this',
  mix: 'A mix of smaller changes',
  mixAsk: 'Show mixes of smaller changes',
  mixLead: 'Several small changes together, where one large change is too much.',
  // PR-22: a first year that loses money before the loan is mended first; a first step covers it and leaves the rest named.
  yearFirst: 'Changes to the first full year',
  yearLead: 'Each way below ends the loss and meets every benchmark. Pick one: it changes your answers, and you can undo it.',
  firstStep: 'A first step',
  firstStepLead: 'This change covers the first year’s EMIs. The benchmarks still not met are listed below it.',
  oneAlone: 'Or one change alone', plans: 'Plans that pass every check',
  mixOnly: 'No single change makes it work. These mixes do: each passes every check.',
  fixWait: 'Calculating…',
  fixNone: 'No plan works for these figures.',
  fixNearest: 'The nearest',
  fixNearestLead: 'No plan within the limits passes every check. The nearest still leaves these short; each button goes to the figure to change.',
  met: 'What it meets',
  cash: 'Not enough cash in hand',
  years: 'Year by year, against',
  tune: 'Fine-tune',
  ways: 'Repayment methods',
  room: 'Sensitivity analysis',
  // The download when a benchmark misses or cash runs out: said plainly, the way to mend it first (D-DOC-03: not blocked).
  gate: 'Make the project viable first to preview and download the report.',
  /** The gate while changes that pass are being previewed. */
  gateTry: 'Use these changes to preview and download the report.',
  docAs: 'Or download it as it stands',
  adjust: 'Try your own changes',
  bars: 'Each ratio in its worst year. The line is the benchmark, the level lenders commonly look for.',
  sliders: 'Each slider moves one figure, from your figures as they stand. The score stays in view as you move them; nothing changes until you use it.',
  most: 'Without it, the sliders have no upper limit.',
};

/** Each ratio in two or three words, for the score under the sliders: one copy, in the shared words (REV43e). */
export { RATIO_SHORT as SHORT, RATIO_SHORT as PLAIN } from '../board-model';

/**
 * The worked example as the page names it (EXAMPLE1): Meera Foods, the case in `example.ts`. Under each figure it fills,
 * where that figure comes from in the borrower's papers and how to type it, by the field's id.
 */
export const EXAMPLE = {
  name: 'Meera Foods',
  line: 'Meera Foods, a snack maker in Nashik borrowing ₹18 lakh',
  hints: {
    'fld-rep-name': 'From the Udyam registration or the partnership deed, in English letters.',
    'fld-rep-activity': 'What it makes or sells, as the Udyam registration puts it.',
    'fld-rep-address': 'Where the unit runs: from the rent agreement or the property documents.',
    'fld-borrower': 'From the partnership deed: a partnership or an LLP is a firm.',
    'fld-cost-building': 'The contractor’s quotation for the shed and civil work: type 6 L.',
    'fld-cost-machinery': 'The suppliers’ quotations for the machines, with freight and fitting, added up: type 20 L.',
    'fld-tl-amount': 'The cost of project less the promoters’ contribution, as in the bank’s offer: 18 L.',
    'fld-tl-rate': 'The rate the bank has quoted, or the one you expect: type 10 for 10%.',
    'fld-tenure': 'The total tenure the bank has quoted or you expect, moratorium included.',
    'fld-security': 'From the bank’s offer: here nothing beyond the project’s own assets.',
    'fld-wcBy': 'Calculated for you from the days of stock, debtors and creditors.',
    'fld-product-0-name': 'Each thing the business will sell, as its bills will name it.',
    'fld-product-0-unit': 'How it is billed: by the kg here.',
    'fld-product-0-units': 'A month’s output at full capacity, from the machine’s capacity in its quotation: 3,000 kg.',
    'fld-product-0-price': 'The price to the trade before GST, from buyers’ quotes or the price list: 220 a kg.',
    'fld-product-1-name': 'A second product: tap Add another product or service.',
    'fld-product-1-unit': 'How it is billed: by the kg here.',
    'fld-product-1-units': 'A month’s output at full capacity: 2,000 kg.',
    'fld-product-1-price': 'The price to the trade before GST: 220 a kg.',
    'fld-sellFrom': 'The month of the first bill, a few months after the machines are in.',
    'fld-variablePct': 'Raw material, packing and power as a share of sales, from the suppliers’ rates: type 68.',
    'fld-fixedMonth': 'Salaries, rent and the other costs that come every month whatever is sold: 1 L.',
  } as Record<string, string>,
};
