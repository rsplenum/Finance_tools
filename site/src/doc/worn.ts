/**
 * A paper in the cover picked for it (UX-118.2). The paper is made and laid out once, in its typeset cover; a drawn cover is
 * put on that same paper, so picking one never makes the paper again. `next`: the contents take the page after the drawing
 * (the project report, PR-31); `none`: the drawing takes the cover's place and nothing else moves (a short paper).
 */
import type { Block, Cover, Doc } from './doc';

export type Art = NonNullable<Cover['art']>;
export type ContentsAt = 'next' | 'none';
type CoverBlock = Extract<Block, { kind: 'cover' }>;

/** The first part's blocks under a drawn cover. */
export function underArt(blocks: Block[], art: Art, at: ContentsAt): Block[] {
  const cover = blocks[0] as CoverBlock;
  if (at === 'none') return [{ ...cover, art }, ...blocks.slice(1)];
  const { notes = [], contents: title = 'Contents', ...own } = cover;
  return [{ ...own, art }, ...blocks.slice(1).filter((b) => b.kind !== 'contents'), { kind: 'contents', title }, ...notes.map((text): Block => ({ kind: 'text', text, small: true, paper: true }))];
}

/** Every dress of one paper, its typeset one first; found from any of them. */
const dresses = new WeakMap<Doc, Map<string, Doc>>();
export const kinOf = (d: Doc): Doc[] => [...(dresses.get(d)?.values() ?? [])];

/** The paper with this cover on it, made once for each; with none, the paper itself. */
export function wearing(paper: Doc, art: Art | undefined, at: ContentsAt): Doc {
  if (!art || paper.parts[0]?.blocks[0]?.kind !== 'cover') return paper;
  const kin = dresses.get(paper) ?? new Map([['', paper]]), key = `${art.trade}:${art.style}`, have = kin.get(key);
  if (have) return have;
  // The blocks under the drawing are the same for every drawing, so their pages are laid out once (sheets.ts).
  const like = [...kin.values()].find((d) => d !== paper), [first, ...rest] = paper.parts, blocks = underArt(first.blocks, art, at);
  const worn: Doc = { ...paper, parts: [{ ...first, blocks: like ? [blocks[0], ...like.parts[0].blocks.slice(1)] : blocks }, ...rest] };
  kin.set(key, worn); dresses.set(paper, kin); dresses.set(worn, kin);
  return worn;
}
