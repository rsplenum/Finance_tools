/**
 * Archetype 1, the industry page (D-BIZ-80, 20-12-2026): the contract every `/project-report/<industry>/` page of the
 * shortlist fills, after the dairy farm (site/src/pages/project-report/dairy-farm.astro, the master template). The page is
 * laid out by site/src/guide/IndustryWorkbench.astro: the case at the top on 3 to 5 sliders of the sector's own drivers
 * (the loan's margin, rate and years are the same on every page and sit beside them), a picture of how the business makes
 * its money, a table of 5 sizes whose rows set the case, the schemes that lend to it, and one button into the project report
 * opened on the reader's figures. engine/industries.ts checks an instance against this contract and against the dated
 * rules (pmegp-list.json, report.json), so a page cannot claim a scheme the rules do not give it.
 *
 * Numbers stay in dated data files (CLAUDE.md 13): an instance names its figures by key in its business's JSON under
 * engine/data/businesses/, whose `start` block is the ONE editable 2026 illustrative baseline, labelled for the reader to
 * replace with local quotes (D-DATA-34). Statutory rules (PMEGP, Mudra, CGTMSE, PMFME, RBI) come only from their own files.
 *
 * What every page inherits, from Rahul's poultry review (ledger UX-69, 21-12-2026); a new page uses the shared parts, never a copy:
 * - The loan's sliders are `LOAN_SLIDERS` (site/src/report/industry-view.ts): the margin reads "Margin on funded items", and
 *   under it `caseView(...).own` says the whole own money and its share of the project cost beside the loan, because the
 *   interest before the first sale and the working capital are the owner's alone. No column or line says "(85%)" or any
 *   share of the loan that the project cost beside it contradicts.
 * - The table's scheme column comes from `schemeFit` (engine/businesses.ts) over the fixed capital (`fixedCapitalOf`) and the
 *   model's full-time `jobs`: PMEGP is named only where para 9's ₹3 lakh a worker holds, else it says the jobs it would need.
 * - Labour is paid pro rata (`labourOf`, `labourOfHerd`): a helper for the share of a month a small unit needs, so no size
 *   runs on unpaid work and no larger size reads worse than a smaller one for a step in wages. Shared costs that every unit
 *   has (a store, a generator) are their own lines, so a small unit carries them and a large one spreads them.
 * - The tenure, the price and the yield each kind starts on are the sector's usual ones (the layer's 7 years, ₹5.50 an egg,
 *   85% laying), each with its reason in the business's `why`; a page states what a small fall in its price does.
 * - Charts in the workbench pass `still` to `YearChart`, so their bars stand on first paint in a sticky or captured view;
 *   every colour a chart draws has its legend entry; the phone's pill docks at the top of the sliders, under the header.
 * - The 5-row table sits in IndustryWorkbench.astro's scroller, with its swipe cue and edge shade on a phone.
 *
 * And from Rahul's phone walk of the dairy and poultry (ledger UX-71, 21-12-2026):
 * - Every slider is the shared one (`Slider` in site/src/guide/workbench.tsx, or global.css's coarse-pointer rule for a
 *   range input): on a touch screen only its thumb takes a drag, so a scroll over it never moves a figure.
 * - A tap on a row of the size table sets the whole case to that row's figures (the page's `start` at that size), so the
 *   case matches the row's cost, loan and DSCR; it never keeps a slider the reader moved.
 * - While a check misses, `CaseVerdict` (site/src/report/CaseVerdict.tsx) shows under the verdict why (`caseView(...).why`)
 *   and what fixes it (`fixesOf`, over the loan's margin and years and the drivers marked `fix`), and the phone's pill
 *   scrolls to it. Hidden when every check is met.
 * - Net worth below nil reads "Negative net worth" on TOL/TNW and debt-equity, current assets below nil "Cash deficit",
 *   each falling short; never "None" or a negative ratio.
 *
 * And site-wide, from Rahul on the iPhone (21-12-2026), every table on the site: a unit is said once, in its column's header,
 * never in every row: "Flock size (birds)" over 1,000 / 2,000 / 5,000, "Herd size (buffaloes)" over 2 / 5 / 10, "Seats"
 * over 20 / 40 / 60; the same for years, sq ft, days and "a month". The pinned first column stays narrow on a phone. A size
 * preset's `label` is the bare figure and `IndustryPage.sizeHead` its header; `industryProblems` refuses a label with a word.
 */

/** A slider of the sector's own economics: the milk price, the room rate, the bricks a shift. Its start is the baseline's. */
export interface SectorDriver {
  /** The key of the figure in the business's `start` block and in the page's inputs. */
  key: string;
  /** Where its starting figure sits in the `start` block, as a dotted path, when not under `key` ("feedDay.lactation"). */
  from?: string;
  /** In plain words, as the reader says it ("Price of milk"). */
  label: string;
  min: number;
  max: number;
  step: number;
  /** How a value reads: rupees (a price or a cost), rupees `per` something, or a count of `unit`. */
  unit: { kind: 'rupees'; per?: string } | { kind: 'count'; unit: string };
  /** A slider the "what fixes it" box may move (UX-71.3): the way that helps (1 up, -1 down), and for the sale price the
   * words a sentence names it by ("egg price"). Mark the sale price and the main cost; leave yields and losses unmarked. */
  fix?: { dir: 1 | -1; noun?: string };
}

/** One row of the table by size (a herd, a room count, a plant's tonnes a day): tapping it sets the case to `set`. */
export interface ScalePreset {
  key: string;
  /** The bare figure ("5,000"): its unit is in the column's header, `IndustryPage.sizeHead`, never in each row. */
  label: string;
  set: Record<string, number>;
}

/** What PMEGP's O.M. of 07-12-2023 says of the activity, in pmegp-list.json's words: allowed, allowed on a condition, ask the agency, or not allowed. */
export type PmegpVerdict = 'allowed' | 'conditional' | 'ask' | 'not allowed';

export interface SchemeFit {
  /** The activity's row in pmegp-list.json (`activities[].id`), the verdict it gives and its paragraph, both checked against the file. */
  pmegp: { activity: string; verdict: PmegpVerdict; para: string } | { activity: null; why: string };
  /** Schemes in report.json (`schemes`) the page names as lending to it (Mudra, PMFME): each must be in the file. */
  schemes: ('mudra' | 'pmfme' | 'pmegp')[];
  /** CGTMSE's cover for a collateral-free loan: its slabs are in engine/data, the page names it or not. */
  cgtmse: boolean;
  /** Other schemes named in words only, each with the dated source its page cites (AIF, GOBARdhan, PM-KUSUM). */
  others?: { name: string; source: string }[];
}

export interface IndustryPage {
  /** The page's address under the project report: `/project-report/<slug>/`. */
  slug: string;
  /** The business's JSON under engine/data/businesses/ (its `id`), holding the dated baseline and the cost structure. */
  business: string;
  /** The search the page answers (docs/SEO-TODO.md, site/src/seo/catalog.ts PLAN). */
  keyword: string;
  /** 3 to 5 sliders of the sector's own drivers; the loan's three (margin, rate, years) are not counted here. */
  sectorDrivers: SectorDriver[];
  /** A business of two kinds on one page (a poultry farm's broilers or layers): each kind's own 3 to 5 sliders, the first
   * kind's the same as `sectorDrivers`; a toggle above the sliders picks the kind, and the report button carries `kind`. */
  kinds?: { key: string; label: string; sectorDrivers: SectorDriver[] }[];
  /** The picture of how the business makes its money (the herd's year, the room nights, the crushing season): its heading and its island. */
  mechanismVisual: { head: string; component: string };
  /** Exactly 5 sizes, smallest first, one of them the case the page opens on (`opensOn`). */
  scalePresets: ScalePreset[];
  /** The size column's header with its unit, said once ("Flock size (birds)", "Seats"). */
  sizeHead: string;
  opensOn: string;
  schemeFit: SchemeFit;
  /** The project report opened on the reader's figures: `/project-report/?example=<example>&<the drivers in the address>`. */
  reportPrefill: { example: string; carries: string[] };
}
