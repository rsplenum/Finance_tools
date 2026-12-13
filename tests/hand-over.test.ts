/** A draft one tool hands another opens there (FLOW3): the projections' CMA, with who runs it set, fits the CMA's blank. */
import { beforeEach, describe, expect, it } from 'vitest';
import { keepDraft, keptDraft } from '../site/src/fields';
import { emptyState as cmaBlank } from '../site/src/cma/model';
import { cmaFrom, exampleState, preview } from '../site/src/projections/model';

beforeEach(() => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  Object.assign(globalThis, { localStorage: store, sessionStorage: { ...store, getItem: () => null } });
});

describe('the projections hand the CMA its draft', () => {
  it('keeps the books and who runs it when an optional field is set', () => {
    const s = exampleState(2026);
    const c = cmaFrom(s, preview(s).p);
    expect(c.taxBy).toBeTruthy();
    keepDraft('cma', c, cmaBlank(0));
    const got = keptDraft('cma', cmaBlank(0));
    expect(got?.taxBy).toBe(c.taxBy);
    expect(got?.figures).toEqual(JSON.parse(JSON.stringify(c.figures)));
  });
});
