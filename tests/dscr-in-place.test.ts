/**
 * DSCR7, point 2 (Rahul, 25-11-2026): "Change" on a line of "We filled in the rest" changes it right there, never in
 * another screen. Held as a class: every assumption the page can list, from engine/data/defaults.json, is changed in
 * place, so a new assumption without its own control fails here before it reaches a page.
 */
import { describe, expect, it } from 'vitest';
import DEFAULTS from '../engine/data/defaults.json';
import { IN_PLACE } from '../site/src/dscr/Calculator';

describe('every assumption is changed where it is listed', () => {
  // An assumption another page lists (`page`) is held to that page's own control, not the DSCR's.
  for (const a of (DEFAULTS as { assumptions: { id: string; page?: string }[] }).assumptions.filter((x) => !x.page))
    it(a.id, () => expect(IN_PLACE.has(a.id)).toBe(true));
});
