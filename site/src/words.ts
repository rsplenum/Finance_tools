/**
 * Words every tool page shares (WORDS1, docs/PLAN.md row 3). Each page keeps its own in `site/src/<tool>/words.ts`: one
 * short line a question, and the sources, dates and reasons in one closed part, "How this is worked out". A second
 * language is these files' work. Figures, and the sentences the model builds around them, are never written here.
 */
export const SHARED = {
  how: 'How this is worked out',
  assumed: 'What we assumed',
  fixed: 'These stay as they are for now',
  whyThese: 'Why these',
  show: 'Show',
  hide: 'Hide',
  change: 'Change',
  /** An assumption's source, on tap (NEW4): "Source", or "Sources" for more than one; closed again with "Hide". */
  source: (n: number) => (n > 1 ? 'Sources' : 'Source'),
  hideSource: 'Hide',
  inFull: 'In full:',
  from: (n: number) => (n > 1 ? 'From these sources:' : 'From:'),
  ownRule: 'Our own assumption, until you change it.',
  /** Above a list whose rows are all our own (SLOP2): said once, never on each row. */
  ownAll: 'Each is our own assumption, until you change it.',
  /** Where a tool's assumptions are its own, set on the date its data file gives. */
  ownSet: (date: string) => `Our own assumption, not from a published source; set ${date}.`,
  twice: 'Every figure is worked out twice in your browser and shown only when both agree.',
  rounded: 'Tables are in whole rupees, each total the sum of the lines printed; ratios use the exact figures.',
  files: 'PDF, Excel and Word, made in your browser.',
  wait: 'PDF, Excel and Word, once the figures are in.',
  /** The desk's side (POL5, worked/Desk.tsx): over the chips of what the answer still needs, and its label. */
  waitsOn: 'It waits on',
  shaping: 'Your answer so far',
  provisional: 'Provisional',
  lender: 'The bank and the branch, if known.',
  preparedBy: 'If not the borrower.',
  /** Who runs the business, which sets the tax (LAW1: one question, one set of words, in every tool that asks it). */
  borrower: 'Who runs the business?',
  borrowerHint: 'We need this to work out the tax on each year’s profit.',
  /** A firm’s partners’ pay and interest (LAW1b, T13; Rahul, 29-11-2026: "ask them"), the same three boxes in every tool. */
  partners: 'A firm’s partners, each year',
  partnersHint: (pct: number) => `The tax allows partners’ interest up to ${pct}% a year and their pay within a limit on the profit; the rest is taxed. Left blank, both are taken as within the limits.`,
  partnersPay: 'Pay to working partners',
  partnersInterest: 'Interest on partners’ capital',
  partnersRate: 'At a rate of',
  partnersRateHint: (pct: number) => `As the deed sets it. Blank: within ${pct}%.`,
  partnersLine: 'Partners’ pay and interest above the limits',
  /** Dues unpaid at the return’s date (LAW1c, T6): the same three answers in every tool. */
  dues: 'Dues unpaid when the return is filed',
  duesHint: 'GST, PF, a bonus or a bank’s interest still unpaid when the return is filed are deducted only in the year they are paid. Left blank, none.',
  duesAmount: 'Unpaid',
  duesOwed: 'For the year',
  duesPaid: 'Paid in',
  duesLater: 'After these years',
  duesLine: 'Dues unpaid when the return is filed, less those paid',
};

/** The record's own codes ("(D-UX-47)", "(E2, D-DATA-09)") and its file names ("(docs/DSCR-RESEARCH.md)", "(benchmarks in
 * dscr.json)") never reach the screen (WORDS1, NEW4): a reason from a data file passes through this. */
export const plain = (t: string) => t
  .replace(/\s*\((?:[A-Z]\d+, )?D-[A-Z]+-\d+(?:, D-[A-Z]+-\d+)*\)/g, '')
  .replace(/\s*\([^()]*\b[\w/-]+\.(?:md|json|ts)\)/g, '')
  .replace(/\s*\([A-Z]+\d+, \d\d-\d\d-\d{4}\)/g, '');
/** What the whole why says beyond its one-sentence reason shown above it (NEW4): empty when it says nothing more, its
 * opening left off when that is the reason again. */
export const beyond = (why: string, reason?: string) => {
  const bare = (t: string) => t.replace(/[\s.;:]+$/, ''), r = reason ? bare(reason) : '', w = bare(why);
  if (!r || !w) return why;
  if (w === r) return '';
  if (w.startsWith(r)) return why.slice(r.length).replace(/^[\s.;:,]+/, '');
  // Its first sentence is the reason's opening: the rest is new.
  const [lead, ...rest] = why.split(/(?<=\.)\s+/);
  if (rest.length && r.startsWith(bare(lead))) return rest.join(' ');
  // Hardly longer than the reason, it is the reason in other words: said once is enough.
  return w.length <= r.length + 30 ? '' : why;
};

/**
 * A box that could not read what was typed (COPY4, audit P1-01): which figure, its unit and an example, said beside the
 * box, one form on every tool. Every such line, and any other line that says a box is wrong (`fault`), is flagged here, so
 * a box marks itself wrong from the flag (`isFault`), never from how its words begin.
 */
const FAULTS = new Set<string>();
export const fault = (line: string) => (FAULTS.add(line), line);
export const isFault = (line?: string) => !!line && FAULTS.has(line);
export const misread = {
  amount: (what: string, example = '6 L, 1.2 Cr or 6,00,000') => fault(`Type ${what} in rupees, for example ${example}.`),
  percent: (what: string, example: string) => fault(`Type ${what} as a percentage, for example ${example}.`),
  number: (what: string, example: string) => fault(`Type ${what} as a number, for example ${example}.`),
  /** A number in a unit the box shows: months, metres, kg a square foot. */
  in: (what: string, unit: string, example: string) => fault(`Type ${what} in ${unit}, for example ${example}.`),
  month: (what: string, example = '2026-04 or Apr 2026') => fault(`Type ${what} as a month, for example ${example}.`),
  /** A cell of a grid, named by its row and year: the name first, as the cell has no label above it. */
  cell: (name: string, month?: boolean) => fault(`${name.replace(/, in rupees$/, '')}: type ${month ? 'a month, for example 2028-03 or Mar 2028' : 'a figure in rupees, for example 1,50,000 or 1.5 L'}.`),
};
/** A box's label as the figure it names in a sentence ("Sales this year" reads "sales this year"; "GST" stays). */
export const figureOf = (label: string) => (/^[A-Z][A-Z]/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1));

/** Under a figure withheld because its two computations disagree (COPY4, audit P1-02): the one way to tell us. */
export const TELL_US = { before: 'Write to us from the ', link: 'Contact page', after: ' and we will look into it.', href: '/contact/' };
