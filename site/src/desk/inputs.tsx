/** What every tool's boxes share on the desk: an amount said short, a month read as it is typed, and the plain-words hints a
 * reader can turn off. Built on the site's own readers (engine/util.ts, engine/parse.ts), so one amount or month reads the
 * same in a box, on the notepad and on the phone's bar. */
import { parseMonth } from '../../../engine/parse';
import { inr, lakhCrore } from '../../../engine/util';
import { misread } from '../words';
import { monthShort, monthText } from '../worked/schedule';

/** An amount in words' room: ₹50.59 lakh, ₹1.58 crore; whole rupees under a lakh. */
export const inLakhs = (n: number) => lakhCrore(n, { about: false });
/** The same for a phone's bar: ₹24.1 L, ₹1.25 Cr. */
export const brief = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)} L` : `₹${inr(n)}`);
export const monthsText = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** A month typed as 03-2027, 3/2027, 2027-03 or Mar 2027: what it was read as, whole and short; undefined when it is no month. */
export function monthRead(text: string): { ym: string; long: string; short: string } | undefined {
  const ym = parseMonth(text);
  return ym ? { ym, long: monthText(ym), short: monthShort(ym) } : undefined;
}
/** The line under a month's box: the month as read, or how to type it; nothing while the box is empty. */
export const monthSaid = (text: string | undefined, what: string, example?: string) =>
  (text?.trim() ? monthRead(text)?.long ?? misread.month(what, example) : undefined);

/** Whether the hints show: always in the Simple way, on a tick in the Professional. */
export const hintsOn = (pro: boolean, asked?: boolean) => !pro || !!asked;
export function HintsTick({ id, on, set }: { id: string; on: boolean; set: (on: boolean) => void }) {
  return <label class="mt-3 inline-flex min-h-6 cursor-pointer items-center gap-2 text-sm text-ink-muted"><input id={id} type="checkbox" class="size-4 accent-ink" checked={on}
    onChange={(e) => set((e.currentTarget as HTMLInputElement).checked)} />Show explanations</label>;
}
