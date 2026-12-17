/**
 * The guides' calculators' shared parts (SEO2b+, SEO2c): a box, a choice, the answer's figures and the card that holds
 * them, marked `data-calc` and opened on the page's own case. Light on purpose: no engine here, so each island loads only
 * the engine it prints from.
 */
import type { ComponentChildren } from 'preact';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import { keypad } from '../fields';

export const rs = (n: number) => `₹${inr(n)}`;
export const read = (t: string) => (t.trim() === '' ? undefined : parseAmount(t) ?? (Number(t) === 0 ? 0 : undefined));
export const num = (t: string) => { const n = Number(t.replace(/[%\s]/g, '')); return t.trim() !== '' && Number.isFinite(n) ? n : undefined; };

export function Box({ id, label, value, set, bad, unit = '₹' }: { id: string; label: string; value: string; set: (v: string) => void; bad: boolean; unit?: string }) {
  return (
    <label class="block">
      <span class="text-sm text-ink-muted">{label}</span>
      <span class="mt-1 flex items-center rounded-control border border-line bg-canvas focus-within:border-ink">
        {unit === '₹' && <span class="pl-3 text-ink-muted" aria-hidden="true">₹</span>}
        <input data-calc-in={id} inputMode={keypad(unit, 'decimal')} class="w-full bg-transparent px-2 py-2.5 text-ink tabular-nums outline-none" value={value}
          aria-invalid={bad || undefined} onInput={(e) => set((e.target as HTMLInputElement).value)} />
        {unit !== '₹' && <span class="whitespace-nowrap pr-3 text-ink-muted" aria-hidden="true">{unit}</span>}
      </span>
    </label>
  );
}
export function Pick<T extends string>({ id, label, value, set, options }: { id: string; label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <label class="block">
      <span class="text-sm text-ink-muted">{label}</span>
      <select data-calc-in={id} class="mt-1 block w-full rounded-control border border-line bg-canvas px-3 py-2.5 text-ink" value={value}
        onChange={(e) => set((e.target as HTMLSelectElement).value as T)}>
        {options.map(([v, l]) => <option value={v} key={v}>{l}</option>)}
      </select>
    </label>
  );
}
export function Out({ items }: { items: [string, string, boolean?][] }) {
  return (
    <dl class="grid gap-4 sm:grid-cols-3">
      {items.map(([l, v, big]) => (
        <div key={l}><dt class="text-sm text-ink-muted">{l}</dt><dd class={`mt-1 tabular-nums text-ink ${big ? 'text-2xl font-semibold' : 'text-lg'}`}>{v}</dd></div>
      ))}
    </dl>
  );
}
export const HELP = 'Type an amount: 12 L, 1.2 Cr or 12,00,000.';

export function Shell({ head, who, changed, children }: { head: string; who: string; changed: boolean; children: ComponentChildren }) {
  return (
    <div class="rounded-card border border-line p-5 sm:p-6" data-calc>
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="try" class="text-title font-semibold text-ink">{head}</h2>
        <p class="text-sm text-ink-muted">{changed ? 'Your figures' : `The example: ${who}. Change any figure.`}</p>
      </div>
      {children}
    </div>
  );
}

