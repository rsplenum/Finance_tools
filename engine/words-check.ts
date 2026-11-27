/**
 * A number said in words (WRITE1, docs/WORKED-PAGE.md §7): "twenty per cent", "one lakh", "double". Words that are not
 * a slot never carry one, as they never carry a digit: a figure is the engine's, always a slot (rule 12). The library's
 * words are checked when the report is put together (engine/report-compose.ts) and an AI draft's sentences when they are
 * read (engine/narrative.ts). Not a number here: an ordinal ("the first year"), "one" as a word ("one of the buyers",
 * a variant chosen by its figure's count) and a unit alone ("₹ lakh", "per cent"). Pure, no DOM.
 */
const CARDINAL = 'two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety';
const NUMBER_WORDS = new RegExp(
  `\\b(?:(?:${CARDINAL})(?:[- ](?:one|${CARDINAL}))?|(?:one|a|an) (?:lakh|lac|crore|thousand|hundred|million|billion)s?|hundreds|thousands|dozens?|double[sd]?|doubling|twice|treble[sd]?|triple[sd]?|thrice|quadruple[sd]?|half|halve[sd]?|halving)\\b`,
  'gi',
);

/** Every number in words in a text, as written. */
export const numberWordsIn = (text: string): string[] => [...text.matchAll(NUMBER_WORDS)].map(([m]) => m);
/** The first number in words in a text, or undefined. */
export const numberWordIn = (text: string): string | undefined => numberWordsIn(text)[0];

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A count as it reads in a sentence: in words to ten, in digits above (the slot's figure, never a word in the text). */
export const countWords = (n: number) => SMALL[n] ?? String(n);
