/**
 * The cost-a-sq-ft guide's calculator (SEO2c): the page's own house filled in, every figure open to change. Each figure is
 * the construction estimate's (engine/architect.ts, worked twice there, through engine/guide-more.ts); this island reads
 * the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { sqftCost, SQFT_CITIES, LEVEL_NAMES } from '../../../engine/guide-more';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Pick, Out, Shell, rs, num } from './calc-parts';

type Level = 1 | 2 | 3 | 4 | 5;
const FLOORS: [string, string][] = [['1', 'Ground only'], ['2', 'Ground and 1'], ['3', 'Ground and 2'], ['4', 'Ground and 3'], ['5', 'Ground and 4']];

export default function SqftCalc({ calc: c, who }: { calc: Extract<Calc, { kind: 'sqft' }>; who: string }) {
  const [city, setCity] = useState(c.city), [area, setArea] = useState(inr(c.area)), [floors, setFloors] = useState(String(c.floors)), [lvl, setLvl] = useState(String(c.level));
  const changed = city !== c.city || area !== inr(c.area) || floors !== String(c.floors) || lvl !== String(c.level);
  const an = num(area.replace(/,/g, '')), e = an === undefined ? undefined : sqftCost(city, an, Number(floors), Number(lvl) as Level);
  return (<Shell head="Calculate the cost per sq ft" who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Pick id="city" label="City" value={city} set={setCity} options={SQFT_CITIES.map((x) => [x.id, x.name] as [string, string])} />
      <Box id="area" label="Built-up area, all floors" value={area} set={setArea} bad={an === undefined} unit="sq ft" />
      <Pick id="floors" label="Floors" value={floors} set={setFloors} options={FLOORS} />
      <Pick id="level" label="Finish" value={lvl} set={setLvl} options={LEVEL_NAMES.map((n, i) => [String(i + 1), n] as [string, string])} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!e ? <p class="text-ink">Type the built-up area of all floors in sq ft, such as 1,200.</p> : (
        <Out items={[['Cost per sq ft', rs(e.perSqft), true], ['Total cost', rs(e.total)], [`Prevailing in ${e.cityName}`, e.reported ? `₹${inr(e.reported[0])}–${inr(e.reported[1])} per sq ft` : '']]} />
      )}
    </div>
  </Shell>);
}
