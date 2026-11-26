/** The site check's saved drafts (tests/fixtures/drafts.json) are the worked cases, each stored with its tool's blank shape, as the page stores a draft (EMPTY1). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { draftSeeds } from './draft-seeds';

const file = JSON.parse(readFileSync('tests/fixtures/drafts.json', 'utf8'));

describe('the site check\'s drafts', () => {
  it('are the cases as built (rebuild: node with jiti on tests/draft-seeds.ts)', () => expect(file).toEqual(draftSeeds()));
});
