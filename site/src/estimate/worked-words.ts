// The new estimate page's words (NEW4, docs/WORKED-PAGE.md §4), in one place. Never "architect" on a screen (rule 21).
export const E = {
  title: 'What will the work cost?',
  // The reading's question, above it in the DSCR's headline type (UX-19.4).
  asked: 'What will it cost?',
  lead: 'Six questions, then the cost, room by room.',
  simple: 'Simple',
  pro: 'Professional',
  modes: 'How to see it',
  kept: 'Your answers are saved on this device, in this browser only, until you clear them.',
  /** The form in heads (MODE4b), the DSCR's rail (MODE4). */
  heads: { work: 'The work', where: 'Where', home: 'The home', finish: 'The finish', rooms: 'The rooms', cost: 'Your estimate' } as Record<string, string>,
  short: { work: 'Work', where: 'Where', home: 'Home', finish: 'Finish', rooms: 'Rooms', cost: 'Estimate' } as Record<string, string>,
  /** Each step's question, its heading, and one line of why under it (FLOW3, the STEP1 demo). */
  asks: {
    work: { q: 'What work is it?', why: 'It decides what the next steps ask: floors for a new house, the floor and workers for a factory shed, and flat or house for the rest.' },
    where: { q: 'Where is the home?', why: 'Rates differ city to city.' },
    home: { q: 'What is the home like?', why: 'The rooms are laid out from its area and bedrooms.' },
    finish: { q: 'What level of finish?', why: 'Every level is priced; the estimate shows all five side by side.' },
    rooms: { q: 'Your rooms, as we have them.', why: 'Laid out from your bedrooms. Take out a room you do not have, or add one.' },
  } as Record<string, { q: string; why: string }>,
  /** A factory shed's own words for its steps (EST9). */
  shed: {
    heads: { home: 'The shed' } as Record<string, string>,
    short: { home: 'Shed' } as Record<string, string>,
    asks: {
      where: { q: 'Where is the shed?', why: 'Rates differ city to city.' },
      home: { q: 'How big is the shed?', why: 'Its floor sets the frame, the roof and the walls; its workers set the toilets, the office and the water.' },
    } as Record<string, { q: string; why: string }>,
  },
  /** A commercial building's own words for its steps (EST10). */
  block: {
    heads: { home: 'The building' } as Record<string, string>,
    short: { home: 'Building' } as Record<string, string>,
    asks: {
      where: { q: 'Where is the building?', why: 'Rates differ city to city.' },
      home: { q: 'How big is the building?', why: 'Its floors and area set the frame, the lifts and the stairs; what it holds sets the parking, the toilets and the water.' },
    } as Record<string, { q: string; why: string }>,
  },
  form: { rail: 'Steps of the estimate', step: (i: number) => `Step ${i}`, done: 'done', left: (n: number) => `${n} left`, back: 'Back', next: 'Next', see: 'See your estimate',
    untitled: 'Your home, not described yet', sheet: 'Your estimate so far', end: 'Your estimate', shares: 'Of the carpet area', total: 'Total' },
  /** The reading: the cost, then the level and the home in words. */
  reading: (what: string, total: string) => <const>[`${what}: about `, total],
  perSqft: (rate: string, per: string) => `₹${rate} a sq ft of ${per}.`,
  /** The two ways to change the cost, beside it: how much work, how good. */
  extent: 'How much work',
  levels: 'How good',
  extentAsk: 'How much work?',
  /** The parts of the work people ask for alone (UX-27), under the four tiers. */
  extentJust: 'Or a part alone',
  /** The reading's words when a part of the work alone is taken (UX-27): the part, then the level. */
  partAt: (part: string, level: string) => `${part} at ${level}`,
  extentWhy: 'The usual work for this kind; take less or more.',
  /** Before the six answers, under The rooms: what is assumed so far, and when the plan is drawn. */
  planLater: 'The plan is drawn to scale once the six questions are answered.',
  early: 'Assumed so far',
  /** Professional's rows on a step (UX-39.2): the assumptions it makes that have no box, marked once over the list. */
  alsoAssumed: 'Assumed here',
  download: 'Download the estimate',
  budget: 'Fit my budget',
  // MODE2b: the height and the plot drawn under The rooms are changed in their own boxes under The home, in Professional.
  changeIt: 'Change',
  downloadTitle: 'Your estimate as PDF, Excel or Word',
  undo: 'Undo', over: 'Start over', overDone: 'Started over.',
  /** Each question by a short name, for what is still needed. */
  named: { work: 'The work', floors: 'Floors', home: 'Flat or house', city: 'City', area: 'Area', bhk: 'Bedrooms', level: 'Level', rooms: 'Rooms', workers: 'Workers', holds: 'What it holds' } as Record<string, string>,
  wait: 'Working it out',
  still: 'Still to answer',
  typed: 'Have a contractor’s quotation?',
  budgetSheet: 'Fit my budget',
  budgetAsk: 'Your budget for the work',
  budgetHint: 'In rupees, like 12 lakh or 12,00,000.',
  budgetBad: 'Type an amount, like 12 lakh.',
  budgetSee: 'See the ways',
  fits: (left: string) => `Within your budget, with ${left} to spare.`,
  overBy: (by: string) => `Over your budget by ${by}. Pick one way:`,
  none: 'No level or choice reaches this budget for this home. A smaller area, or one part of the work at a time, may.',
  /** A shed or a building is never a home (EST9b). */
  kindNone: { factory: 'No level or choice reaches this budget for this shed. A smaller floor, or less of the work, may.', commercial: 'No level or choice reaches this budget for this building. A smaller area, or less of the work, may.' } as Record<string, string>,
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
    kindUpWhy: { factory: 'The whole shed one level higher, within your budget.', commercial: 'The whole building one level higher, within your budget.' } as Record<string, string>,
    partUpWhy: { kitchen: 'The kitchen one level higher, within your budget.', bathrooms: 'The bathrooms one level higher, within your budget.', paint: 'The painting one level higher, within your budget.' },
  },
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
