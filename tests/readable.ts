import { answerBlocks } from '../site/src/seo';
// @ts-expect-error a plain ES module with no types
import { ANSWER_PARA } from '../scripts/slop.mjs';

/**
 * What is hard to read in an answer on a phone: a paragraph or bullet over 75 words, or a list outside two to four lines. The
 * whole answer has no limit either way, so a step is never cut to pass and a finished answer never padded (Rahul, 29-12-2026, D-UX-466).
 */
export function readProblems(answer: string): string[] {
  const blocks = answerBlocks(answer), long = blocks.flat().map((p) => p.trim().split(/\s+/).length).filter((n) => n > (ANSWER_PARA as number));
  return [
    ...long.map((n) => `a paragraph of ${n} words`),
    ...blocks.flatMap((b) => (Array.isArray(b) && (b.length < 2 || b.length > 4) ? [`a list of ${b.length}`] : [])),
    ...(blocks.flat().some((p) => !p.trim()) ? ['an empty paragraph'] : []),
  ];
}
