// The worked examples' layouts kept ahead (site/src/estimate/example-plans.ts) are the engine's own, today.
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ESTIMATE_EXAMPLES } from '../site/src/estimate/examples';
import { planPreview } from '../site/src/estimate/plan-model';
import { homeHash, knownLayout } from '../site/src/estimate/example-plans';
import { layoutOf } from '../engine/layout';
import KEPT from '../site/src/estimate/example-plans.json';

test('each example with a plan has its layout kept, and it is the engine\'s', { timeout: 120_000 }, () => {
  const now: Record<string, unknown> = {};
  for (const e of ESTIMATE_EXAMPLES) {
    const home = planPreview(e.make()).view?.drawn?.plan.home;
    if (home) now[homeHash(JSON.stringify(home))] = layoutOf(home);
  }
  if (process.env.EXAMPLE_PLANS_TAKE) writeFileSync(new URL('../site/src/estimate/example-plans.json', import.meta.url), `${JSON.stringify(now)}\n`);
  else expect(KEPT, 'an example or the layout rules changed: run EXAMPLE_PLANS_TAKE=1 npx vitest run tests/example-plans.test.ts').toEqual(now);
  expect(Object.keys(now).length).toBeGreaterThan(0);
  for (const e of ESTIMATE_EXAMPLES) {
    const home = planPreview(e.make()).view?.drawn?.plan.home;
    if (home) expect(knownLayout(JSON.stringify(home))).toBeDefined();
  }
});
