// The new estimate page's words (NEW4, docs/WORKED-PAGE.md §4), in one place. Never "architect" on a screen (rule 21).
export const E = {
  title: 'What will the work cost?',
  // The reading's question, above it in the DSCR's headline type (UX-19.4).
  asked: 'What will it cost?',
  lead: 'A new house, a renovation or interiors: every room, item and rate worked out, at the level you choose.',
  simple: 'Simple',
  modes: 'How to see it',
  simpleLine: (n: number) => `${n} questions, one at a time, then the cost.`,
  pro: 'Professional',
  proLine: 'Every room, item and rate on one page, each yours to change.',
  kept: 'Your answers are saved on this device, in this browser only, until you clear them.',
  /** Professional on a question, before the six answers are in (MODE1): the estimate assumes nothing it cannot yet work out. */
  proLater: 'What the estimate assumes shows here once the six questions are answered.',
  ask: {
    next: 'Next', done: 'Done', last: 'See the cost', back: 'Back', none: 'None',
    step: (i: number, n: number) => `${i} of ${n}`, reads: (t: string) => `Reads as ${t}`,
  },
  q: {
    work: ['What is the work?', 'Or just one part of a renovation: the kitchen, the bathrooms or the painting.'],
    floors: ['How many floors?', 'All the floors, the ground floor included.'],
    added: ['How many floors are you adding?', 'On top of the house as it stands.'],
    home: ['Flat or house?', 'A house’s rooms are worked out as a flat’s.'],
    city: ['Which city?', 'Rates differ by city. Elsewhere, the six cities’ average.'],
    area: ['How big?', ''],
    bhk: ['How many bedrooms?', 'The rooms, their sizes, doors and windows follow from it.'],
    level: ['Which level?', 'From sound and simple to bespoke. You can switch later and see each.'],
  },
  areaBad: 'Type the area as a number, like 850.',
  /** The reading: the cost, then the level and the home in words. */
  reading: (what: string, total: string) => <const>[`${what}: about `, total],
  perSqft: (rate: string, per: string) => `₹${rate} a sq ft of ${per}.`,
  picture: 'Where the money goes',
  pictureUnit: '₹ lakh',
  /** Under "Where the money goes": the five small columns beside each part. */
  pictureSub: 'Beside each part, its five levels from Basic to Bespoke; yours in ink.',
  /** Under the five level totals, which switch the level in place. */
  levels: 'The whole at each level. Tap one to switch; Undo takes it back.',
  /** The first screen's list of parts, each in its craft. */
  crafts: 'Every part of the work, priced room by room',
  downloadTitle: 'Your estimate as PDF, Excel or Word',
  table: 'Every figure at every level, as a table',
  download: 'Download the estimate',
  budget: 'Fit my budget',
  every: 'Every room, item and rate',
  compare: 'Compare the five levels, section by section',
  compareSub: 'Where a higher level costs more, and where it does not',
  assumed: 'What we assumed',
  assumedSub: 'Drawn to scale from the figures it prices: the rooms, the height and the rest',
  undo: 'Undo', over: 'Start over', overDone: 'Started over.',
  /** The still screen (UX1b): each question by a short name, and the answer panel beside the questions on a desktop. */
  named: { work: 'The work', floors: 'Floors', home: 'Flat or house', city: 'City', area: 'Area', bhk: 'Rooms', level: 'Level' } as Record<string, string>,
  taking: 'The cost', takingWaits: 'It shows once these are given.',
  facts: 'Your answers. Tap one to change it.',
  budgetSheet: 'Fit my budget',
  budgetAsk: 'Your budget for the work',
  budgetHint: 'In rupees, like 12 lakh or 12,00,000.',
  budgetBad: 'Type an amount, like 12 lakh.',
  budgetSee: 'See the ways',
  fits: (left: string) => `Within your budget, with ${left} to spare.`,
  overBy: (by: string) => `Over your budget by ${by}. Pick one way:`,
  none: 'No level or choice reaches this budget for this home. A smaller area, or one part of the work at a time, may.',
  /** One part of a renovation on its own speaks of that part, never of the whole home (FLOW1). */
  partNone: {
    kitchen: 'No level or choice reaches this budget for the kitchen. A smaller kitchen may.',
    bathrooms: 'No level or choice reaches this budget for the bathrooms. Fewer or smaller bathrooms may.',
    paint: 'No level or choice reaches this budget for the painting. A smaller area may.',
  },
  take: 'Take this', taken: 'Taken. Undo',
  way: {
    level: (level: string) => `Everything at ${level}`,
    levelWhy: 'One package, a level lower. Your own item choices are set aside.',
    finishes: (level: string) => `Finishes at ${level}`,
    finishesWhy: 'What is built in stays at your level; floors, walls, fittings and lights one level or more lower.',
    later: (names: string) => `Leave ${names} for later`,
    laterWhy: 'Bought once the work is done, and they move with you.',
    up: (level: string) => `${level} also fits`,
    upWhy: 'The whole home one level higher, within your budget.',
    partUpWhy: { kitchen: 'The kitchen one level higher, within your budget.', bathrooms: 'The bathrooms one level higher, within your budget.', paint: 'The painting one level higher, within your budget.' },
  },
  wait: 'Working it out',
  needs: (list: string[]) => `Still needed: ${list.join('; ')}.`,
  answerNext: 'Answer it',
};

/**
 * The worked example as the page names it (EXAMPLE1): the case under the link and, under each answer it fills, where the
 * answer comes from in the owner's papers and how to give it. Keyed by the question's id. Never "architect" (rule 21).
 */
export const EXAMPLE = {
  name: 'the Pune flat',
  line: 'A fictional 2 BHK flat of 1,000 sq ft in Pune, renovated at Standard',
  hints: {
    work: 'A renovation: the flat stands, and its rooms are redone. Only one part (the kitchen, say)? Pick that instead.',
    home: 'A flat: the rooms come from the flat’s plan in the sale agreement.',
    city: 'Pune: where the flat is, from its address. The rates are that city’s.',
    area: 'The carpet area in the sale agreement, in sq ft: typed as 1,000. Only sq m given? Switch the unit.',
    bhk: '2 BHK: the bedrooms in the sale agreement. The rooms, doors and windows follow from it.',
    level: 'Standard: the fittings and finishes wanted. Each level is priced, so switch and compare.',
  } as Record<string, string>,
};
