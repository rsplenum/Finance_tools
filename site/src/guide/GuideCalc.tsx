/**
 * The guide page's calculator (SEO2a, the plan's test 2: a working tool, not a funnel): one year of the page's own case,
 * filled in and marked as the example, every figure open to change. Each ratio is the engine's (`yearCover`, engine/guide.ts);
 * this island only reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { yearCover, type YearIn } from '../../../engine/guide';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';

type Key = keyof YearIn;
type Show = 'dscr' | 'net' | 'iscr';
const LABEL: Record<Key, string> = {
  pat: 'Profit after tax', depreciation: 'Depreciation', interest: 'Interest on term loans', principal: 'Principal repaid on term loans',
  other: 'Interest on the cash credit',
};
const NAME: Record<Show, string> = { dscr: 'DSCR', net: 'Net DSCR', iscr: 'ISCR' };
const WORDS: Record<Show, string> = {
  dscr: '(profit after tax + depreciation + interest) ÷ (interest + principal)',
  net: '(profit after tax + depreciation) ÷ principal',
  iscr: '(profit after tax + depreciation + all interest) ÷ all interest',
};

export default function GuideCalc({ fy, start, show, who }: { fy: string; start: YearIn; show: Show[]; who: string }) {
  const keys = (Object.keys(LABEL) as Key[]).filter((k) => k !== 'other' || show.includes('iscr'));
  const first = Object.fromEntries(keys.map((k) => [k, inr(start[k] ?? 0)])) as Record<Key, string>;
  const [text, setText] = useState(first);
  const read = Object.fromEntries(keys.map((k) => [k, text[k].trim() === '' ? undefined : parseAmount(text[k]) ?? (Number(text[k]) === 0 ? 0 : undefined)])) as Record<Key, number | undefined>;
  const wrong = keys.filter((k) => read[k] === undefined);
  const c = wrong.length ? undefined : yearCover({ pat: read.pat!, depreciation: read.depreciation!, interest: read.interest!, principal: read.principal!, other: read.other });
  const changed = keys.some((k) => text[k] !== first[k]);
  return (
    <div class="rounded-card border border-line p-5 sm:p-6" data-calc>
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="try" class="text-title font-semibold text-ink">Calculate one year</h2>
        <p class="text-sm text-ink-muted">{changed ? 'Your figures' : `The example: ${who}, ${fy}. Change any figure.`}</p>
      </div>
      <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {keys.map((k) => (
          <label class="block" key={k}>
            <span class="text-sm text-ink-muted">{LABEL[k]}</span>
            <span class="mt-1 flex items-center rounded-control border border-line bg-canvas focus-within:border-ink">
              <span class="pl-3 text-ink-muted" aria-hidden="true">₹</span>
              <input data-calc-in={k} class="w-full bg-transparent px-2 py-2.5 text-ink tabular-nums outline-none" value={text[k]}
                aria-invalid={read[k] === undefined || undefined} onInput={(e) => setText({ ...text, [k]: (e.target as HTMLInputElement).value })} />
            </span>
          </label>
        ))}
      </div>
      <div aria-live="polite" class="mt-6 border-t border-line pt-5">
        {wrong.length ? <p class="text-ink">Type an amount for {wrong.map((k) => LABEL[k].toLowerCase()).join(', ')}: 12 L, 1.2 Cr or 12,00,000.</p> : (
          <dl class="grid gap-4 sm:grid-cols-3">
            <div><dt class="text-sm text-ink-muted">Cash available (A)</dt><dd class="mt-1 text-lg text-ink tabular-nums">₹{inr(c!.available)}</dd></div>
            <div><dt class="text-sm text-ink-muted">Debt service (B)</dt><dd class="mt-1 text-lg text-ink tabular-nums">₹{inr(c!.service)}</dd></div>
            {show.map((s) => (
              <div key={s}>
                <dt class="text-sm text-ink-muted">{NAME[s]}</dt>
                <dd class="mt-1 text-2xl font-semibold text-ink tabular-nums">{c![s] === undefined ? 'Not counted' : c![s]!.toFixed(2)}</dd>
                <dd class="text-xs text-ink-muted">{WORDS[s]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
