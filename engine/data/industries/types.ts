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
}

/** One row of the table by size (a herd, a room count, a plant's tonnes a day): tapping it sets the case to `set`. */
export interface ScalePreset {
  key: string;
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
  opensOn: string;
  schemeFit: SchemeFit;
  /** The project report opened on the reader's figures: `/project-report/?example=<example>&<the drivers in the address>`. */
  reportPrefill: { example: string; carries: string[] };
}
