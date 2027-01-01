/** Form fields shared by the tool pages. A field keeps what is being typed to itself and hands it on only when it is left. */
import { beyond, isFault, misread, plain, SHARED } from './words';
import { sameValue } from './amount';
import { ID_SAID, idIn, withoutIds } from './ids';
import { senseAt, type SenseAt } from './sense';
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { overdueNote, todayIso } from '../../engine/review';
import { parseAmount, parseMonth } from '../../engine/parse';
import { shortRs } from '../../engine/util';
import { inAppBrowser, intentUrl } from './in-app';
import { Headline, WordTick, head, rest } from './worked/answer/Headline';
import { card, type TileId } from './tool-cards';
import { rateWords } from './rates';

// The shared parts' classes, in the tokens of docs/DESIGN.md. A field is 44 px tall and its edge 3:1 (WCAG 1.4.11); the
// focus ring comes from global.css.
export const INPUT = 'block min-h-11 w-full rounded-control border bg-field px-3 py-2 text-base text-ink placeholder:text-ink-muted focus:border-focus';
const BORDER = 'border-edge', BAD = 'border-bad';
const CHANGED = 'border-focus ring-2 ring-focus/40';
export const LABEL = 'block font-medium text-ink';
export const HINT = 'mt-1 text-sm text-ink-muted';
// In the new look (UX3) both are 44 px pills (F4): the main action in ink, the rest soft; never the accent's fill (F5).
export const BUTTON = 'inline-flex items-center justify-center text-center rounded-control border border-accent bg-field px-3 py-1.5 text-sm font-medium text-(--color-link) hover:bg-surface new:min-h-11 new:rounded-full new:border-0 new:bg-ink/6 new:px-4 new:text-ink new:hover:bg-ink/12';
/** The main action: the one accent fill on a screen, 44 px tall on a phone. */
export const FILLED = 'inline-flex items-center justify-center text-center min-h-11 rounded-control border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover sm:min-h-0 new:rounded-full new:border-0 new:bg-ink new:px-5 new:text-canvas new:hover:bg-ink/85 new:sm:min-h-11';

/**
 * Text kept in a local draft while typing (a re-render from another field must not wipe it, lessons §4) and handed on
 * when the field is left or Enter is pressed. `tidy` rewrites it then, like 70 L → 70,00,000.
 */
export function useDraft(value: string, onCommit: (text: string) => void, tidy?: (text: string) => string, mask?: (now: string, was: string) => string) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  // Before the browser paints, so a value set from outside (a Use button) never shows the old text, even for a frame.
  useLayoutEffect(() => { if (document.activeElement !== ref.current) setDraft(value); }, [value]);
  const commit = () => {
    // Read the field itself: a change event can arrive before the draft has been re-rendered.
    const typed = ref.current?.value ?? draft, t = tidy ? tidy(typed) : typed;
    setDraft(t);
    if (t !== value) onCommit(t);
  };
  return {
    ref, value: draft,
    onInput: (e: Event) => { const el = e.currentTarget as HTMLInputElement, t = mask ? mask(el.value, draft) : el.value; if (t !== el.value) el.value = t; setDraft(t); },
    onBlur: commit,
    // A month picker may hand over its value without the field being left.
    onChange: commit,
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter') commit(); },
  };
}

/** Whether the text has stood still: at once when it is set from outside or kept, when the box is left or Enter is pressed (so
 * Continue, tapped straight after typing, still finds a wrong figure), and a moment after the last key while it is typed. */
const REST_MS = 1100;
export function useRested(text: string, ref: { current: HTMLInputElement | null }): boolean {
  const [still, setStill] = useState(text);
  useLayoutEffect(() => {
    if (document.activeElement !== ref.current) { setStill(text); return; }
    const el = ref.current, now = () => setStill(text), enter = (e: KeyboardEvent) => { if (e.key === 'Enter') now(); };
    const t = setTimeout(now, REST_MS);
    el?.addEventListener('blur', now); el?.addEventListener('keydown', enter);
    return () => { clearTimeout(t); el?.removeEventListener('blur', now); el?.removeEventListener('keydown', enter); };
  }, [text]);
  return still === text;
}

/** What the browser may fill in the details a paper carries (WCAG 1.3.5, RC1): the borrower's or owner's name, who
 * prepared it (the user's own name, UX-32 B4), the business's name and the addresses; the lender is left to type. Every
 * tool's details read it. */
const AUTOFILL: Record<string, string> = { borrower: 'name', owner: 'name', preparedBy: 'name', name: 'organization', address: 'street-address', property: 'street-address' };
export const autofill = (fact: string) => AUTOFILL[fact];

export interface TextProps {
  id: string;
  label: ComponentChildren;
  value: string;
  onCommit: (text: string) => void;
  tidy?: (text: string) => string;
  hint?: ComponentChildren;
  /** Shown under the field in the hint's slot: a read-back or what is wrong. */
  said?: string;
  invalid?: boolean;
  /** RANGE1: a figure past a usual band, asked to be confirmed under the read-back; never marks the box wrong nor blocks. */
  ask?: ComponentChildren;
  type?: 'text' | 'month';
  inputMode?: 'decimal' | 'numeric' | 'text';
  /** The browser's fill for the user's own details (WCAG 1.3.5, RC1): `autofill(fact)`; off unless given. */
  autoComplete?: string;
  /** Inside the box (UX9, review finding 6): "₹" before the figure; any other, like "%" or "days", after it. */
  unit?: string;
  /** The estimate's own; the tools' boxes take none, since an example in the box looks typed (review finding 6). */
  placeholder?: string;
  /** PR-09: `byDefault` is a suggestion the borrower is meant to type over: tagged "Suggested · editable", never tinted. */
  suggested?: boolean;
  /** PR-10: what a figure means, drawn under its box; it never marks the box wrong. */
  below?: ComponentChildren;
  /** The value the page assumes (OR4, O10): the box tagged "assumed" while it holds it, tinted and tagged "changed" once it
   * does not, with the default and a reset under it. */
  byDefault?: string;
  /** The state keeps a blank for the default: the box shows the default while blank, and the default typed back is a blank. */
  keepBlank?: boolean;
  /** A Professional box (MODE3, ledger UX-24.4): filled with what is assumed and tagged "Assumed" in the marigold accent
   * until the reader types over it; then "Yours", with "Put it back". With no `byDefault` the assumption has no one figure
   * to show (the scheme's rate, the months to the first sales not yet known): the hint says it, and any text is the reader's. */
  pro?: boolean;
  /** Edited in place (KIT2, the one inline edit): Enter or Esc ends the edit; Esc keeps what was typed too. */
  onDone?: () => void;
  /** The first box of an edit opened in place takes focus, through `focusBox` so its help shows first. */
  first?: boolean;
  /** The label read to a screen reader only, where the line the box opens under already says it. */
  labelHidden?: boolean;
  /** EDGE2 (UX-49.2): what the box says of a figure as it is typed. By default its kind's check from its id (`site/src/sense.ts`);
   * a function for a box whose check needs more (the estimate's area with its floors); false for none. */
  sense?: SenseAt | false;
  class?: string;
}
/** The words of a Professional box, one set for every tool. */
export const SUGGESTED = { tag: 'Suggested · editable', ours: 'Suggested', back: 'Use suggested' };
export const PRO_TAG = { assumed: 'Assumed', mine: 'Yours', back: 'Use default', ours: 'Ours' };


/** PR-03: the box Enter could not leave, as it must be filled first. The form that reads Enter names it; its box says so. */
export const RequiredBox = createContext<string | undefined>(undefined);
export const REQUIRED = 'Input required.';
/** PR-07: a rupee figure in lakh or crore under its box, quiet and in tabular figures, as it is typed; none under ₹10,000. */
export const Short = ({ id, text }: { id: string; text: string }) => { const n = text.trim() ? parseAmount(text) : undefined, t = n === undefined ? undefined : shortRs(n);
  return t ? <p id={`${id}-short`} data-testid={`${id}-short`} class="mt-1 text-sm tabular-nums text-ink-muted">{t}</p> : null; };
/** PR-17: a month as it is typed on Indian papers, 11-2028; any way it can be read ("Nov 2028", 2028-11) becomes that. */
export const monthTyped = (t: string) => { const m = parseMonth(t); return m ? `${m.slice(5)}-${m.slice(0, 4)}` : t; };
/** A blank box that counts as nil says so in the box (PR-04). */
const NIL_TAG = '₹0 · Assumed';

/**
 * A box with its label above and one slot below (UX9, review finding 6): what was read or what is wrong, or else the
 * hint, so boxes side by side line up. In a grid of fields it takes three of the grid's rows (a subgrid), so the boxes
 * share a line however their labels wrap.
 */
export function TextField(p: TextProps) {
  const month = p.type === 'month', nil = !!p.pro && p.unit === '₹' && p.byDefault === '0' && !!p.keepBlank;
  const fixed = month && p.byDefault ? monthTyped(p.byDefault) : p.byDefault, given = month ? monthTyped(p.value) : p.value;
  const shown = fixed !== undefined && p.keepBlank && !given.trim() ? (nil ? '' : fixed) : given;
  const keep = (t: string) => p.onCommit(month ? parseMonth(t) ?? t : t);
  const commit = (t: string) => keep(fixed !== undefined && (sameValue(t, fixed) || (p.keepBlank && !t.trim())) ? (p.keepBlank ? '' : fixed) : t);
  const d = useDraft(shown, commit, month ? monthTyped : p.tidy, month ? (now, was) => dateMask(now, was, 'month') : undefined);
  const needed = useContext(RequiredBox) === p.id && !d.value.trim();
  useLayoutEffect(() => { if (p.first) focusBox(d.ref.current); }, []);
  const keys = (e: KeyboardEvent) => { d.onKeyDown(e); if (p.onDone && (e.key === 'Enter' || e.key === 'Escape')) { if (e.key === 'Escape') d.onBlur(); p.onDone(); } };
  const changed = fixed !== undefined && !(nil && !shown) && !sameValue(shown, fixed);
  const mine = !!p.pro && (fixed !== undefined ? changed : !!p.value.trim());
  // A box of words refuses an ID number (IDS1, D-BIZ-39 point 7): said under it, marked wrong, and no paper prints it.
  // A box for a figure or a month is left alone: a text that is only a number is an amount.
  const words = !p.unit && p.type !== 'month' && p.inputMode !== 'decimal' && p.inputMode !== 'numeric';
  // EDGE2: a figure that cannot be is said in red as it is typed; one far from any likely case is asked to be checked,
  // with the likely slip, and never blocks. Neither changes the figure (rule 14).
  // Said once the typing rests, never on the way to the figure: "7" and "770" are steps to 7.7 crore (UX-124).
  const rest = useRested(d.value, d.ref), live = rest ? senseAt(p.id, d.value, p.sense, p.unit) : undefined, liveWrong = live?.level === 'wrong' ? live.text : undefined;
  const id = words && idIn(p.value) ? ID_SAID : undefined, said = needed ? REQUIRED : id ?? liveWrong ?? p.said;
  // A line flagged as a fault (a misread text, COPY4) marks the field wrong too, for screen readers and the error count (UD1).
  const bad = needed || p.invalid || !!id || !!liveWrong || isFault(said);
  const check = live?.level === 'check' && !bad ? live.text : undefined, ask = p.ask || check;
  const tag = p.suggested ? (changed ? '' : SUGGESTED.tag) : p.pro ? (mine ? PRO_TAG.mine : nil ? NIL_TAG : PRO_TAG.assumed) : changed ? 'changed' : fixed !== undefined ? 'assumed' : '';
  const pre = p.unit === '₹', after = [pre ? '' : p.unit, tag].filter(Boolean).join(' · ');
  const pad = `${pre ? 'pl-11' : 'pl-3'} ${!after ? 'pr-3' : after.length < 4 ? 'pr-10' : after.length < 10 ? 'pr-24' : after.length < 20 ? 'pr-36' : 'pr-48'}`;
  const slot = said ? 'said' : changed || mine ? 'default' : p.hint ? 'hint' : '', UNIT = 'pointer-events-none absolute inset-y-0 flex items-center text-ink-muted';
  // Put it back: the reader's own figure gives way to what is assumed again.
  const putBack = <button type="button" data-testid={`${p.id}-reset`} class={`${LINK_BUTTON} mt-1`} onClick={() => p.onCommit(p.keepBlank || fixed === undefined ? '' : fixed)}>{PRO_TAG.back}<span class="sr-only">: {typeof p.label === 'string' ? p.label : ''}</span></button>;
  return <div data-pro={p.pro ? (mine ? 'mine' : 'assumed') : undefined} class={`grid grid-rows-subgrid row-span-3 content-start gap-0 ${p.pro ? 'pro-slot' : ''} ${p.class ?? ''}`}>
    <label for={p.id} class={p.labelHidden ? 'sr-only' : `${LABEL} self-end`}>{p.label}</label>
    <div class={p.labelHidden ? 'relative' : 'relative mt-1'}>
      {pre && <span id={`${p.id}-pre`} class={`${UNIT} left-3`}>₹</span>}
      {after && <span id={`${p.id}-unit`} class={`${UNIT} right-3 text-sm`}>{after}</span>}
      <input id={p.id} type="text" inputMode={keypad(p.unit, p.inputMode)} autocomplete={p.autoComplete ?? 'off'} spellcheck={false} enterkeyhint="done"
        placeholder={p.placeholder} aria-invalid={bad || undefined} aria-describedby={[pre && `${p.id}-pre`, after && `${p.id}-unit`, slot && `${p.id}-${slot}`, pre && `${p.id}-short`, ask && `${p.id}-ask`].filter(Boolean).join(' ') || undefined}
        data-changed={changed && !p.suggested ? 'own' : undefined} {...d} onKeyDown={keys} class={`${INPUT.replace('px-3', pad)} ${bad ? BAD : BORDER} ${p.pro ? (mine ? '' : 'pro-assumed') : changed && !p.suggested ? 'bg-warn-tint' : ''}`} />
    </div>
    {/* The read-back, or the error beside its field in the error colour (GOV.UK Error message), tied to the field for a screen reader. */}
    <div>
    {pre && <Short id={p.id} text={d.value} />}
    {said ? <p id={`${p.id}-said`} data-testid={`${p.id}-said`} data-sense={liveWrong && said === liveWrong ? 'wrong' : undefined} data-fault={isFault(said) || undefined} aria-live="polite" class={`mt-1 text-sm break-words ${bad ? 'text-bad' : 'text-ink-muted'}`}>{yearsIn(said)}{mine && !bad && <>{' '}{putBack}</>}</p>
      : mine ? <p id={`${p.id}-default`} data-testid={`${p.id}-default`} class={HINT}>{fixed !== undefined && <>{PRO_TAG.ours}: {fixed}{p.unit && p.unit !== '₹' ? ` ${p.unit}` : ''}.{' '}</>}
        {putBack}</p>
      : changed && p.suggested ? <p id={`${p.id}-default`} data-testid={`${p.id}-default`} class={HINT}>{SUGGESTED.ours}: {fixed}{p.unit && p.unit !== '₹' ? ` ${p.unit}` : ''}.{' '}
        <button type="button" data-testid={`${p.id}-reset`} class={LINK_BUTTON} onClick={() => p.onCommit('')}>{SUGGESTED.back}<span class="sr-only">: {typeof p.label === 'string' ? p.label : ''}</span></button></p>
      : changed ? <p id={`${p.id}-default`} data-testid={`${p.id}-default`} class={HINT}>Default {fixed}{p.unit && p.unit !== '₹' ? ` ${p.unit}` : ''}.{' '}
        <button type="button" data-testid={`${p.id}-reset`} class="text-link underline underline-offset-4" onClick={() => commit(fixed!)}>Reset<span class="sr-only"> {typeof p.label === 'string' ? p.label : ''} to the default</span></button></p>
      : p.hint && <p id={`${p.id}-hint`} class={HINT}>{yearsIn(p.hint)}</p>}
    {ask && <div id={`${p.id}-ask`} data-testid={`${p.id}-ask`} aria-live="polite" class="mt-1 text-sm text-warn">{check && <p data-sense="check" class="text-pretty">{check}</p>}{p.ask}</div>}
    {p.below}
    </div>
  </div>;
}

/** A text with each financial year kept whole (RC-4): "2027-28" never breaks at its hyphen, at any width. */
export const keepYears = (t: string) => { const xs = t.split(/(\d{4}-\d{2}\b)/); return xs.length < 2 ? t : xs.map((x, i) => (i % 2 ? <span class="whitespace-nowrap">{x}</span> : x)); };
/** keepYears for a part handed text or nodes: a string through it, anything else as it is. */
export const yearsIn = (t: ComponentChildren): ComponentChildren => (typeof t === 'string' ? keepYears(t) : Array.isArray(t) ? t.map(yearsIn) : t);
/** The keypad a box opens (RC-1): an amount reads "25 L" and "1.2 Cr", which the decimal pad cannot type, so a ₹ box opens
 * the full keyboard; any other figure opens the pad it is given. A figure that may be negative passes 'text', since the pad has no minus. */
export const keypad = (unit: string | undefined, mode?: 'decimal' | 'numeric' | 'text') => (unit === '₹' ? 'text' : mode);

/**
 * A rupee figure typed in full on the number pad, its commas put in the Indian way as the digits come (EL-10, Rahul
 * 01-12-2026: "Basically all income types as they require number input"): 2500000 reads 25,00,000. Anything but digits
 * and commas (a minus, a decimal point, "25 L" from a computer's keyboard) is left as typed: the parser reads it.
 */
export function amountMask(now: string): string {
  if (!/^[\d,]*$/.test(now)) return now;
  const d = now.replace(/,/g, '').replace(/^0+(?=\d)/, '');
  if (d.length <= 3) return d;
  return `${d.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${d.slice(-3)}`;
}

/**
 * A typed date or month on the number pad, its dashes put in as the digits come (EL-10, Rahul 01-12-2026: "The - should
 * appear automatically as the user types numbers"): dd-mm-yyyy for a date, mm-yyyy for a month. `was` is the text before
 * this keystroke: when it is longer the user is deleting, and the text is left as they made it, a key at a time. A single digit followed by a dash or slash is padded (`1/` → `01-`). Letters (`Apr 2029`) and a date
 * starting with its year (`1985-08-15`) are left as typed: the parser reads both.
 */
export function dateMask(now: string, was: string, form: 'date' | 'month'): string {
  if (/[a-z]/i.test(now) || /^\s*\d{4}\D/.test(now)) return now;
  if (now.length < was.length) return now;
  // No month is past 12: "20" starts a year typed first, as 2028-11.
  if (form === 'month' && Number(now.slice(0, 2)) > 12) return now;
  const sizes = form === 'date' ? [2, 2, 4] : [2, 4];
  const parts: string[] = [];
  let cur = '';
  for (const ch of now) {
    if (parts.length === sizes.length) break;
    if (/\d/.test(ch)) {
      cur += ch;
      if (cur.length === sizes[parts.length]) { parts.push(cur); cur = ''; }
    } else if (cur && parts.length < sizes.length - 1) { parts.push(cur.padStart(sizes[parts.length], '0')); cur = ''; }
  }
  const done = parts.length;
  let out = [...parts, ...(cur ? [cur] : [])].join('-');
  // A finished day or month takes its dash at once.
  if (!cur && done > 0 && done < sizes.length) out += '-';
  return out;
}

/** A figure in the yearly table: labelled by its year, named for screen readers by its row and year. `month`: a month, like 2028-03. */
/** A cell of a grid; `changed`, what the cell was before a plan wrote it, marks it until undone or kept. `decimal`: a rate or a
 * count, on the decimal pad; an amount cell takes none, since "1.5 L" needs the full keyboard (keypad, RC-1). `wrong`: why
 * an invalid cell is refused when it was understood (below nil), in place of the misread line. */
export function CellInput(p: { id: string; name: string; value: string; onCommit: (t: string) => void; tidy?: (t: string) => string; invalid?: boolean; wrong?: string; decimal?: boolean; month?: boolean; changed?: string; pencil?: boolean;
  /** The amount read back in lakh or crore, quietly under the cell. */
  said?: (t: string) => string }) {
  const d = useDraft(p.value, p.onCommit, p.tidy);
  // EDGE2: the cell's kind says an impossible or absurd figure as it is typed (`site/src/sense.ts`), as a box does.
  const live = p.month ? undefined : senseAt(p.id, d.value), liveWrong = live?.level === 'wrong' ? live.text : undefined;
  const invalid = p.invalid || !!liveWrong;
  const wrong = liveWrong ?? p.wrong ?? misread.cell(p.name, p.month);
  const check = !invalid && live?.level === 'check' ? live.text : undefined;
  // The error shows under the cell and is tied to it, not left in a tooltip (WCAG 3.3.1; docs/DESIGN.md, Field; UX1).
  return <>
    <input id={p.id} type={p.month ? 'month' : 'text'} inputMode={p.decimal ? 'decimal' : undefined} autocomplete="off" spellcheck={false} enterkeyhint="next"
      aria-label={p.name} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${p.id}-error` : check ? `${p.id}-sense` : undefined} placeholder={p.month ? 'like 2028-03' : undefined}
      title={invalid ? wrong : p.changed ?? (p.pencil ? 'Estimated from the trend in your books: type to change it.' : undefined)}
      data-changed={p.changed === undefined ? undefined : 'plan'} data-pencil={p.pencil || undefined}
      {...d} class={`${INPUT.replace('px-3', 'px-2')} ${invalid ? BAD : p.changed !== undefined ? CHANGED : BORDER} ${p.month ? '' : 'text-right num'} ${p.pencil ? 'italic text-ink-muted' : ''} min-w-28`} />
    {invalid && <p id={`${p.id}-error`} data-sense={liveWrong ? 'wrong' : undefined} data-fault={isFault(wrong) || undefined} aria-live="polite" class="mt-1 text-sm text-bad">{wrong}</p>}
    {!invalid && p.said?.(d.value) && <p data-said={p.id} class="num mt-1 pr-2 text-right text-xs text-ink-muted">{p.said(d.value)}</p>}
    {check && <p id={`${p.id}-sense`} data-sense="check" aria-live="polite" class="mt-1 max-w-56 text-sm text-warn text-pretty">{check}</p>}
  </>;
}

/** A choice from a list, as a select; `placeholder` is the empty first option. */
export function SelectField(p: { id: string; label: ComponentChildren; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string; class?: string; invalid?: boolean }) {
  // On the text boxes' three rows, so a list beside a box shares its label's line and its top edge (PR-16).
  return <div class={`grid grid-rows-subgrid row-span-3 content-start gap-0 ${p.class ?? ''}`}>
    <label for={p.id} class={`${LABEL} self-end`}>{p.label}</label>
    <select id={p.id} value={p.value} aria-invalid={p.invalid || undefined} onChange={(e) => p.onChange((e.currentTarget as HTMLSelectElement).value)}
      class={`mt-1 ${INPUT} ${p.invalid ? BAD : BORDER}`}>
      {p.placeholder !== undefined && <option value="">{p.placeholder}</option>}
      {p.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>;
}

export interface Option<T extends string> { value: T; label: string; hint?: ComponentChildren;
  /** A small picture on the label's line, at its right (the schedule's ways to repay: SCHED3), so the card stays short. */
  aside?: ComponentChildren }

/** A step's question, as its heading: one size on every tool (UXR1 D19: the eligibility's was the page title's). */
export const STEP_HEAD = 'text-lg font-semibold text-ink outline-none text-balance new:text-title new:font-medium';

/** One answer of a choice, as a card with its radio mark (UXR1 D19): the one pattern every tool asks a choice with, the
 * picked card ringed, never inverted. A tap on the picked card of a choice that may be left blank clears it (`onClear`). */
/** A choice's card, for one of several (a radio) or any of several (a tick). */
export const PICK_CARD = 'flex cursor-pointer items-start gap-3 rounded-card border border-edge bg-field p-3 has-checked:border-accent has-checked:bg-accent/10 new:border-line new:bg-field new:px-4 new:py-3 new:has-checked:border-ink new:has-checked:bg-field new:has-checked:ring-1 new:has-checked:ring-ink';
/** One of several that may all be true, as the same card with a tick. */
export function CheckCard(p: { id: string; checked: boolean; onChange: (on: boolean) => void; label: ComponentChildren; hint?: ComponentChildren }) {
  return <label for={p.id} class={PICK_CARD}>
    <input type="checkbox" id={p.id} checked={p.checked} onChange={(e) => p.onChange((e.currentTarget as HTMLInputElement).checked)} class="mt-1 size-4 shrink-0 accent-ink" />
    <span class="min-w-0 flex-1"><span class="block text-ink">{p.label}</span>{p.hint && <span class="mt-0.5 block text-sm text-ink-muted text-pretty">{p.hint}</span>}</span>
  </label>;
}
export function RadioCard(p: { id: string; name: string; v: string; checked: boolean; onPick: () => void; onClear?: () => void;
  label: ComponentChildren; hint?: ComponentChildren; aside?: ComponentChildren }) {
  return <label for={p.id} data-v={p.v}
    class={PICK_CARD}>
    <input type="radio" id={p.id} name={p.name} value={p.v} checked={p.checked}
      onChange={p.onPick} onClick={p.onClear && p.checked ? p.onClear : undefined} class="mt-1 size-4 shrink-0 accent-ink" />
    <span class="min-w-0 flex-1">
      {p.aside ? <span class="flex items-center justify-between gap-3"><span class="text-ink">{typeof p.label === 'string' ? keepYears(p.label) : p.label}</span>{p.aside}</span>
        : <span class="block text-ink">{typeof p.label === 'string' ? keepYears(p.label) : p.label}</span>}
      {p.hint && <span class="mt-0.5 block text-sm text-ink-muted text-pretty">{p.hint}</span>}
    </span>
  </label>;
}

/** One choice from a few, as cards; `name` is the field id, each card fld-<name>-<value>. */
/** Two across from 28rem of its own box, and an odd last card the width of both, never one alone beside a hole (BAL1). */
export const ONE_LEFT_SPANS = '@md:grid-cols-2 @md:[&>:last-child:nth-child(odd)]:col-span-2';

export function Choice<T extends string>(p: { name: string; legend: string; options: Option<T>[]; value?: T; onChange: (v: T) => void; columns?: boolean;
  /** The legend said to a screen reader only, where the step's heading already asks the question (FLOW3). */
  quiet?: boolean }) {
  return <fieldset id={p.name} class={p.quiet ? 'mt-4 min-w-0' : 'mt-6 min-w-0'}>
    <legend class={p.quiet ? 'sr-only' : LABEL}>{p.legend}</legend>
    {/* Two columns by its own width, not the window's, so it stacks in a narrow rail (UXR5). */}
    <div class="mt-2 @container"><div class={`grid gap-2 ${p.columns ? ONE_LEFT_SPANS : ''}`}>
      {p.options.map((o) => <RadioCard key={o.value} id={`${p.name}-${o.value}`} name={p.name} v={o.value} checked={p.value === o.value}
        onPick={() => p.onChange(o.value)} label={o.label} hint={o.hint} aside={o.aside} />)}
    </div></div>
  </fieldset>;
}

/** The answer's rule (UX7, D-UX-104): ink, solid once the result is final, dashed while it is provisional, so its outline
 * tells the state before its words do; the colour never does (docs/archive/DESIGN-MATHS.md §2). */
export const answerRule = (final: boolean) => `border-l-4 border-ink pl-3 ${final ? '' : 'border-dashed'}`;

/** The auditor's tick (UX7, D-UX-104): a drawn tick in ink, set before the pencil note that says a result is final. Only
 * a final result takes it; a provisional one says what it waits for instead. */
export const Tick = () => <svg aria-hidden="true" viewBox="0 0 20 16" class="mt-0.5 h-4 w-5 shrink-0 text-ink" fill="none" stroke="currentColor"
  stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.6c1.5.9 2.9 2.3 4.1 3.9C8.8 8.7 12.9 4.1 18.4 1.6" /></svg>;

/** A verdict as a flat claim (UX7, after The Whole Truth's headings): the words before its first colon large, the facts
 * after it in body size under them; the text reads the same, colon and all, to a screen reader and a test. */
export function Claim({ text }: { text: string }) {
  const at = text.indexOf(': ');
  if (at < 0) return <>{text}</>;
  return <><span>{text.slice(0, at)}</span><span class="sr-only">:</span> <span class="mt-1 block font-display text-base font-normal first-letter:uppercase">{text.slice(at + 2)}</span></>;
}

/** The verdict as the paper's heading (OR3, the owner's O8 and O15): its plain head, "Works" or "Does not work yet: 1 ratio
 * short", and under it the detail in the model's words, which keeps the tool's own test id. A tick only beside "Works". */
export function Verdict(p: { id: string; work: string; text: string; rule: string; q: string;
  /** The answer's figure stands elsewhere on the card (the limit, the reading above): the word drops to the section size (POL2). */
  second?: boolean }) {
  const ok = p.work === 'Works', bad = p.work.startsWith('Does not');
  // In the DSCR's headline type (UX-19.4): the question muted, the verdict the large word, the detail the sentence.
  return <div class={p.rule}><Headline q={p.q} level={3} testid={`${p.id}-work`} state={bad ? 'short' : 'carries'} answered second={p.second} attrs={{ 'data-answer': true }}>
    <b class={bad ? 'text-bad' : undefined}>{ok && <WordTick />}{head(p.work)}</b>{rest(p.work) && <span class="ans-rest"><span class="sr-only">:</span>{rest(p.work)}</span>}<span class="sr-only">. </span>
    <span data-testid={p.id} class="inline-block first-letter:uppercase">{p.text}</span></Headline></div>;
}

// While a tool's answers are folded away (OR9, UXR5), the one way to open them, so a link to an answer lands on it.
let opener: (() => void) | undefined;
/** Lets a link to an answer open the folded answers first; the returned function takes the way back. */
export const opensAnswers = (open: () => void) => { opener = open; return () => { if (opener === open) opener = undefined; }; };

/** Runs `then` on the element once it is in the page, opening a tool's folded answers first when it is among them. */
export function reach(id: string, then: (el: HTMLElement) => void): boolean {
  const now = document.getElementById(id);
  if (now) { then(now); return true; }
  if (!opener) return false;
  opener();
  let n = 0;
  const look = () => { const el = document.getElementById(id); if (el) then(el); else if (++n < 30) requestAnimationFrame(look); };
  requestAnimationFrame(look);
  return true;
}

/** A mouse or a pen: a box may take the focus by itself. On a touch screen the keyboard opens only on a tap into a box,
 * never as a panel, sheet or question appears (Rahul's sixth review, 22-11-2026, point 3; D-UX-383). */
export const fine = () => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
const TYPED = 'textarea, input:not([type=radio], [type=checkbox], [type=button], [type=submit], [type=reset], [type=range], [type=color], [type=file], [type=hidden])';
/** Gives an element the focus, but never raises a phone's keyboard by itself: on a touch screen a box that takes typing is
 * brought into view and its label takes the focus instead (a screen reader still lands on it), and the box waits for a
 * tap. Every self-focus on a box goes through here. */
export function focusBox(el: Element | null | undefined, opt: FocusOptions = {}) {
  if (!(el instanceof HTMLElement)) return;
  if (fine() || !el.matches(TYPED)) { el.focus(opt); return; }
  if (!opt.preventScroll) el.scrollIntoView({ block: 'center' });
  const label = (el as HTMLInputElement).labels?.[0];
  if (label) { if (!label.hasAttribute('tabindex')) label.setAttribute('tabindex', '-1'); label.focus({ preventScroll: true }); }
  else if (document.activeElement instanceof HTMLElement && document.activeElement.matches(TYPED)) document.activeElement.blur();
}

/**
 * A focus move made once the page has drawn what an act changed, `frames` frames on: a step's heading, the next chapter,
 * the plans. It gives way when the focus has meanwhile left where the act was (`from`) for anything but the page itself:
 * taken from a box being typed into, the box is left half-typed and commits what it holds. A quick hand can do it, and the
 * site check on a slow runner did (27-11-2026: the larger plant's cost typed on the project report lost its box to the
 * report's heading a frame after "Use", and the box closed under it).
 */
export function afterDraw(move: () => void, frames = 1, from: Element | null = document.activeElement) {
  requestAnimationFrame(() => {
    if (frames > 1) { afterDraw(move, frames - 1, from); return; }
    const now = document.activeElement;
    if (!now || now === from || now === document.body) move();
  });
}

/** Takes the focus to a box, so a link to a missing figure lands where it is typed: a field itself, or in a group of
 * them (a fieldset, a form's grid) the first one still empty. */
export const goTo = (id: string) => (e: Event) => {
  if (reach(id, (el) => {
    const boxes = el.matches('input, select, textarea') ? [] : [...el.querySelectorAll('input, select, textarea')] as HTMLInputElement[];
    const box = boxes.length ? boxes.find((b) => b.type !== 'radio' && !b.value) ?? boxes[0] : el;
    // A box behind a closed disclosure (the DSCR statement's address, purpose and GSTIN, UXR7) opens it first.
    for (let d = box.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
    // A box hidden with its year (the CMA on a phone, UXR6) asks its page to show it, then takes the focus once drawn.
    if (box.getClientRects().length) focusBox(box);
    else { box.dispatchEvent(new Event('reveal', { bubbles: true })); afterDraw(() => focusBox(box), 2); }
  })) e.preventDefault();
};

/** A fact a document still needs, a link to its box (D-UX-216, D-UX-273; UXR7 on the DSCR and both estimates): `boxes`
 * pairs a need's first words with its box's id; a need with no box stays plain words. */
export const docLink = (boxes: [string, string][]) => (n: string) => {
  const to = boxes.find(([w]) => n.startsWith(w))?.[1];
  return <li key={n}>{to ? <a href={`#${to}`} onClick={goTo(to)} class="inline-flex min-h-6 items-center text-link">{rateWords(n)}</a> : rateWords(n)}</li>;
};

/** A figure not yet known (UX8, D-UX-106): "—", never 0, a link to the box that fills it when there is one. */
export function Dash({ to, what, go }: { to?: string; what: string; /** The tool's own way to the box, when a head or a mode opens first. */ go?: (e: Event) => void }) {
  if (!to) return <span aria-label={`${what}: not answered yet`} class="text-ink-muted">—</span>;
  return <a href={`#${to}`} onClick={go ?? goTo(to)} aria-label={`${what}: not answered yet, go to its box`}
    class="inline-flex min-h-6 min-w-6 items-center text-link underline-offset-4 hover:underline">—</a>;
}

/** Whether the last key was Tab (and no pointer since): only then does a lost focus come back to the counter. */
let tabbing = false;
if (typeof window !== 'undefined') {
  addEventListener('keydown', (e) => { tabbing = e.key === 'Tab'; }, true);
  addEventListener('pointerdown', () => { tabbing = false; }, true);
}

/**
 * The one count of what is still needed (UX8, review finding 2 and its tradeoff 5): the state as the summary, opening to
 * the list of links to each missing box; final or blocked, the state alone. `id` names the state for the tests and UD1;
 * `answer` marks it as the page's answer (the load measure's one) where no verdict stands above it.
 */
export function Counter(p: { id: string; result: 'blocked' | 'provisional' | 'ready'; text: string; rule?: boolean; answer?: boolean; class?: string; children?: ComponentChildren;
  /** The verdict stands apart (OR3, the owner's O8): the status then carries no tick, so none stands beside a miss. */
  plain?: boolean;
  /** The first box still to answer (OR3, the owner's O7): "1 question left: answer it", the link to it. */
  go?: { to: string; what?: string; onClick?: (e: Event) => void;
    /** Its words when the box it lands on is not a question (the report's check, OR8): "answer it" by default. Such a
     * step stands after a dot, not a colon (OR11's O1): "All questions answered · check your figures before the download". */
    label?: string } }) {
  const tone = p.result === 'blocked' ? 'text-bad' : p.result === 'provisional' ? 'text-warn' : 'text-ink';
  const state = <span data-testid={p.id} data-answer={p.answer || undefined} data-result={p.result} class={`${STATE} ${tone}`}>{p.result === 'ready' && !p.plain && <Tick />}{p.text}</span>;
  const box = `${p.class ?? ''} ${p.rule ? answerRule(p.result === 'ready') : ''}`;
  const go = p.go && <a data-testid={`${p.id}-go`} href={`#${p.go.to}`} onClick={p.go.onClick} aria-label={p.go.what ? `Answer it: ${p.go.what}` : undefined}
    class="inline-flex min-h-11 items-center text-link underline underline-offset-4">{p.go.label ?? 'answer it'}</a>;
  const sep = <span aria-hidden="true" class={`${p.go?.label ? 'px-0.5' : '-ml-1'} text-sm font-medium ${tone}`}>{p.go?.label ? '·' : ':'}</span>;
  // The last answer, committed as Tab leaves its box, turns the list into the state alone and takes the summary away just
  // as Tab moves to it: the state takes the focus, so Tab goes on from there, not from the top (WCAG 2.4.3; UX8's critic).
  const summary = useRef<HTMLElement>(null), line = useRef<HTMLParagraphElement>(null), had = useRef(false);
  if (typeof document !== 'undefined') had.current = summary.current?.isConnected ?? false;
  useLayoutEffect(() => { if (had.current && !p.children && tabbing && document.activeElement === document.body) line.current?.focus(); });
  const which = <span class="text-sm text-link"><span class="group-open:hidden">Show which</span><span class="hidden group-open:inline">Hide</span></span>;
  if (!p.children) return <p ref={line} tabIndex={-1} class={`${box} ${go ? 'flex flex-wrap items-center gap-x-1' : ''}`}>{state}{go && <>{sep}{go}</>}</p>;
  // With a link the state and "answer it" share a line above the list's own toggle: a link inside a summary would nest
  // one control in another.
  if (go) return <div class={box}><p class="flex flex-wrap items-center gap-x-1">{state}{sep}{go}</p>
    <details class="group"><summary ref={summary} class="flex min-h-11 cursor-pointer items-center [&::-webkit-details-marker]:hidden">{which}</summary>
      <div class="pb-1">{p.children}</div></details></div>;
  return <details class={`group ${box}`}>
    <summary ref={summary} class="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 [&::-webkit-details-marker]:hidden">{state}{which}</summary>
    <div class="pb-1">{p.children}</div>
  </details>;
}

/** A section with nothing in it yet folds to one line (UX8, review finding 9): its heading in body size and what it waits for. */
export function Folded(p: { id: string; title: string; children: ComponentChildren; class?: string }) {
  return <section id={p.id} data-folded aria-labelledby={`${p.id}-h`} class={`mt-10 flex flex-wrap items-baseline gap-x-2 border-t border-line pt-3 text-sm ${p.class ?? ''}`}>
    <h2 id={`${p.id}-h`} class="font-medium text-ink">{p.title}</h2><p class="text-ink-muted">{p.children}</p>
  </section>;
}

/**
 * One thing a page assumes until changed (NEW4, Rahul 27-11-2026: "What we assumed" read as a wall of text, the estimate's
 * rooms alone ten lines on a phone): what, its value in a few words, the reason in one short sentence, and the source on tap.
 */
export interface AssumedRow {
  id: string; what: string;
  /** The value in a few words. */
  value: string;
  /** Why, in one short sentence. */
  reason: string;
  /** The whole value, when `value` shortens it: shown on tap. */
  full?: string;
  /** The whole reason, as its data file gives it: shown on tap. */
  why?: string;
  /** Where it is from, each with its page if it has one; none, and it is our own assumption. */
  sources?: { what: string; url?: string }[];
  /** Said on tap in place of sources, as "Our own assumption…" or the data file's date. */
  own?: string;
  to?: string; go?: (e: Event) => void;
}

function AssumedItem({ r, testid, tapValue, extra, act, ownSaid }: { r: AssumedRow; testid: string; tapValue?: boolean; extra?: ComponentChildren; act?: ComponentChildren; ownSaid?: boolean }) {
  const [open, setOpen] = useState(false);
  const n = r.sources?.length ?? 0, panel = `${testid}-source`;
  const change = r.to ? (e: Event) => (r.go ?? goTo(r.to as string))(e) : undefined;
  // One cue a list, never a Change on every row (EL-7 point 2, FLOW2's Your case): the value is the link to its box.
  const value = r.to
    ? <a href={`#${r.to}`} onClick={change} aria-label={`${r.value}: ${r.what}. Change it`} data-testid={tapValue ? undefined : `${testid}-change`} class="text-right font-medium text-ink underline decoration-dotted underline-offset-4 hover:text-ink">{r.value}</a>
    : <span class="text-right text-ink">{r.value}</span>;
  return <li data-testid={testid} class="assumed-row break-inside-avoid border-b border-line py-2.5 text-sm">
    {/* The two sides share the line, each wrapping in its own column, so a long name never leaves its value alone below. */}
    <p class="flex items-baseline justify-between gap-x-3">
      <span class="min-w-0 text-balance font-medium text-ink">{r.what}<span class="sr-only">: </span></span>
      <span class="flex min-w-0 max-w-[60%] flex-wrap items-baseline justify-end gap-x-3 text-balance text-right">{value}
        {act}
      </span>
    </p>
    <p data-testid={`${testid}-reason`} class="mt-0.5 text-ink-muted">{r.reason}{' '}
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)} data-testid={`${testid}-tap`}
        class="inline-flex min-h-6 items-center text-link underline underline-offset-4">{open ? SHARED.hideSource : SHARED.source(n)}<span class="sr-only">: {r.what}</span></button>
    </p>
    {extra}
    <div id={panel} data-testid={panel} hidden={!open} class="mt-1.5 space-y-1 border-l-2 border-line pl-3 text-ink-muted"><SourceOf r={r} ownSaid={ownSaid} /></div>
  </li>;
}

/** What a row says on tap: its whole value where the row shortens it, what the whole why adds to its reason, and its
 * sources, or that it is our own assumption. The list's rows and the estimate's drawings (Drawn.tsx) alike. */
export function SourceOf({ r, ownSaid }: { r: AssumedRow; /** The list says once, above it, that its rows are our own. */ ownSaid?: boolean }) {
  const n = r.sources?.length ?? 0;
  return <>
    {r.full && r.full !== r.value && <p><span class="text-ink">{SHARED.inFull}</span> {r.full}</p>}
    {/* A sentence a paragraph (SLOP2, UX-50.11): a long why never stands as one wall. */}
    {r.why && plain(r.why).split(/(?<=[.;:]) (?=[A-Z])/).map((t, i) => <p key={i}>{t}</p>)}
    {n > 0
      ? <p>{SHARED.from(n)} {r.sources!.map((x, i) => <span key={i}>{i > 0 && '; '}{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer" class="text-link underline underline-offset-4">{x.what}</a> : x.what}</span>)}.</p>
      : (r.own || !ownSaid) && <p>{r.own ?? SHARED.ownRule}</p>}
  </>;
}

/**
 * What is assumed, as a list read at a glance (NEW4; the project report's fix of 15-11-2026 was the start): a row each, the
 * what and its value on one line, the reason in one short sentence under it, the source and the whole of it on tap. Two
 * columns where the page is wide (`cols`). `tapValue`: the value is the link that changes it, as on the report's summary;
 * else a "Change" beside it. `act` puts a row's own button beside its value, and `extra` its own box under it (the
 * estimate's height, plot and sewer).
 */
export function AssumedList(p: { rows: AssumedRow[]; row: string; cols?: boolean; tapValue?: boolean; extra?: (r: AssumedRow) => ComponentChildren; act?: (r: AssumedRow) => ComponentChildren; class?: string; /** Said once above, by the caller: every row is our own assumption. */ ownSaid?: boolean }) {
  if (!p.rows.length) return null;
  return <ul data-assumed class={`${p.cols ? 'lg:columns-2 lg:gap-x-10' : ''} ${p.class ?? ''}`}>
    {p.rows.map((r) => <AssumedItem key={r.id} r={r} testid={`${p.row}${r.id}`} tapValue={p.tapValue} extra={p.extra?.(r)} act={p.act?.(r)} ownSaid={p.ownSaid} />)}
  </ul>;
}

/** One thing the page assumes until changed: what, the value as assumed, why, and the box that changes it if there is one. */
export interface LedgerRow { id: string; what: string; shown: string; why: string; to?: string; go?: (e: Event) => void; brief?: string; reason?: string; sources?: AssumedRow['sources']; own?: string }

/** A ledger row as an assumed row: its value in brief, its reason in one sentence (the data file's `reason`, else the
 * why's first sentence), and the whole of both on tap. */
export const assumedOf = (r: LedgerRow): AssumedRow => {
  const why = plain(r.why), first = why.match(/^.*?[.;:](?=\s|$)/)?.[0] ?? why;
  const reason = r.reason ?? first.replace(/[;:]$/, '.'), more = beyond(why, reason);
  // On tap, only what the whole why says beyond the reason above it.
  return { id: r.id, what: r.what, value: r.brief ?? r.shown, full: r.shown, reason, why: more || undefined, sources: r.sources, own: r.own, to: r.to, go: r.go };
};

/**
 * What is assumed, behind one line with the count (UX9, D-UX-32), opening to the list read at a glance (NEW4): the rows a
 * box changes first, the rest after under their own line, so a row without Change does not read as one missing it (UX9b).
 */
export function Ledger(p: { id: string; testid: string; title?: string; rows: LedgerRow[]; row?: string; class?: string; /** Inside "How this is worked out": no rule of its own. */ inside?: boolean }) {
  if (!p.rows.length) return null;
  // Where no row has a source, "our own, until you change it" is said once above the rows, never on each (SLOP2, UX-50.4).
  const own = p.rows.length > 1 && p.rows.every((r) => !r.sources?.length && !r.own);
  const row = p.row ?? `${p.testid}-`, list = (rows: LedgerRow[]) => <AssumedList rows={rows.map(assumedOf)} row={row} ownSaid={own} />;
  return <section id={p.id} data-folded aria-labelledby={`${p.id}-h`} class={`${p.inside ? 'mt-2' : 'mt-10 border-t border-line pt-3'} ${p.class ?? ''}`}>
    <details data-testid={p.testid} class="group">
      <summary class="flex min-h-11 cursor-pointer flex-wrap items-baseline gap-x-2 text-sm [&::-webkit-details-marker]:hidden">
        <h2 id={`${p.id}-h`} class="font-medium text-ink">{p.title ?? SHARED.assumed}: {p.rows.length}</h2>
        <span class="text-link"><span class="group-open:hidden">{SHARED.show}</span><span class="hidden group-open:inline">{SHARED.hide}</span></span>
      </summary>
      {own && <p data-testid={`${p.testid}-own`} class="text-sm text-ink-muted">{SHARED.ownAll}</p>}
      {list(p.rows.filter((r) => r.to))}
      {p.rows.some((r) => !r.to) && <><h3 class="mt-4 text-sm font-medium text-ink-muted">{SHARED.fixed}</h3>{list(p.rows.filter((r) => !r.to))}</>}
    </details>
  </section>;
}

/**
 * The one place a page keeps its sources, dates and reasons (WORDS1, docs/PLAN.md row 3): closed, under the answer, so
 * the questions and the result read in short lines. A link to something inside opens it (`openHow`).
 */
export function How(p: { children: ComponentChildren; class?: string }) {
  return <details id="how" data-testid="how" class={`mt-10 border-t border-line pt-1 ${p.class ?? ''}`}>
    <summary class="flex min-h-11 cursor-pointer items-center font-medium text-link">{SHARED.how}</summary>
    <div class="space-y-2 pb-2 text-sm text-ink-muted">{p.children}</div>
  </details>;
}
/** Opens "How this is worked out", for a link to a line inside it. */
export const openHow = () => { const d = document.getElementById('how'); if (d instanceof HTMLDetailsElement) d.open = true; };

/** The answer bar (D-UX-84) under 1024 px, from load on every tool (UX8, review finding 13); from 1024 px the answer panel
 * stands beside the questions, so the bar keeps only its words for a screen reader, and its arrow goes. */
export const BAR = 'sticky bottom-0 z-10 -mx-4 mt-10 flex items-center gap-2 border-t border-line bg-canvas px-4 sm:-mx-8 sm:px-8 lg:sr-only';
/** The bar from 1024 px while the answer is out of view: fixed to the window's foot, so it never changes the page's height. */
export const BAR_OUT = 'lg:fixed lg:inset-x-0 lg:bottom-0 lg:z-30 lg:mx-0 lg:mt-0 lg:px-14';
export const BAR_ARROW ='inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-surface lg:hidden';

/** Where the answer is from what is in view (UX9, UX8's critic): the bar's arrow points to it, and from 1024 px the bar
 * shows while the answer panel is out of view (the forms and the CMA's full-width years under it), its words alone while
 * it is in view. A pinned panel counts as above once it starts to slide up with the end of the questions, so the bar's
 * words come back as it goes, not after it has gone under the header (UX9b, the UX9 critic). */
export function useAnswerPlace(id: string) {
  const [place, setPlace] = useState<'in' | 'above' | 'below'>('in');
  useEffect(() => {
    // On scroll, not an IntersectionObserver: a jump past the answer (a link, Tab) crosses no threshold, so it fires none.
    let frame = 0;
    const look = () => { frame = 0; const r = document.getElementById(id)?.getBoundingClientRect();
      if (!r) return;
      const css = getComputedStyle(document.getElementById(id) as HTMLElement), pin = css.position === 'sticky' ? parseFloat(css.top) : NaN;
      setPlace(r.bottom <= 0 || r.top < pin - 1 ? 'above' : r.top >= innerHeight ? 'below' : 'in'); };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    return () => { removeEventListener('scroll', soon); removeEventListener('resize', soon); cancelAnimationFrame(frame); };
  }, [id]);
  return place;
}

/**
 * A panel pinned beside the questions holds at most one screen (UX-32 B1, lesson 5): it pins (`lg:sticky`) only while
 * its whole height fits under the top bar; taller, it flows with the page, so nothing in it waits behind a scroll of its
 * own that nothing announces. The answer bar carries the answer's line once it scrolls away. Measured live, since an
 * answer grows as the questions are answered; the measure is the content's own height, the same pinned or not, so it
 * never flips back and forth. `shown`: whether the panel is drawn now, measured afresh each time it is; `given`, the
 * panel's own ref where it has one. Pinned, the panel carries `data-pinned`, for a panel pinned in CSS.
 */
export function useFitsScreen<T extends HTMLElement>(shown = true, given?: { current: T | null }) {
  const own = useRef<T>(null), ref = given ?? own;
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const look = () => { frame = 0;
      // The top bar's height in px, set by look.ts; 68 px until it is measured.
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 68;
      setFits(el.scrollHeight <= innerHeight - top - 32); };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    const watch = new ResizeObserver(soon);
    watch.observe(el);
    addEventListener('resize', soon);
    return () => { watch.disconnect(); removeEventListener('resize', soon); cancelAnimationFrame(frame); };
  }, [shown]);
  return [ref, fits] as const;
}

/** The answer bar of DSCR, the CMA and the report: the answer as text, read out as it changes, and the one 44 px arrow
 * to it, shown while it is out of view (UX9b: an arrow to what is on screen leads nowhere) and on focus, so a Tab walk
 * still meets it, pointing up once it is above (D-UX-84, UX3: only the arrow is a target, so a field under the bar can be tapped).
 * From 1024 px the words come back while the panel is out of view, without the arrow: a control there and gone by
 * the scroll is one a Tab walk misses (UX9). On a phone the arrow is "See the answer" (OR11's O2): once the answer is
 * ready (`onSee`) it folds the questions too, the one way to the answer from anywhere in them. */
/** `desk`: from 1024 px the data review beside the questions says the answer (REVIEW3), so the bar never floats there. */
export function AnswerBar(p: { to: string; testid: string; text: string; onSee?: () => void; desk?: boolean }) {
  const place = useAnswerPlace(p.to), out = place !== 'in';
  // From 1024 px the bar shows over the window's foot, out of the page's flow (UX-20.14): in the flow, showing it made the
  // questions taller, which pinned the answer again, which hid it, every scroll event at the page's end: the page flickered.
  // While the answer is in view the bar goes quiet on a phone too (UX-32 §4, POL4: it said the card under it again): its
  // words fade and its rule goes, its height kept so nothing under it moves (UX-20.14's loop); a screen reader still hears it.
  return <div data-quiet={out ? undefined : ''} class={`${out ? (p.desk ? BAR : `${BAR.replace(' lg:sr-only', '')} ${BAR_OUT}`) : `${BAR} max-lg:border-transparent`} lg:col-span-2 transition-colors motion-reduce:transition-none`}>
    <p data-testid={p.testid} data-answer-echo aria-live="polite" class={`flex-1 py-2 text-sm font-medium text-ink transition-opacity duration-200 motion-reduce:transition-none ${out ? '' : 'max-lg:opacity-0'}`}>{p.text}</p>
    <a href={`#${p.to}`} data-testid={`${p.testid}-see`} aria-label={SEE} onClick={seeOr(p.onSee)} class={`${BAR_ARROW} ${out ? '' : 'pointer-events-none opacity-0 focus-visible:opacity-100'}`}><span aria-hidden="true">{place === 'above' ? '↑' : '↓'}</span></a>
  </div>;
}

/** The name of the bars' arrow on every tool (OR11's O2), as the button it stands for from 1024 px. */
export const SEE = 'See the answer';
/** The arrow's tap: fold and land once the answer is ready, else the plain way to it. */
export const seeOr = (see?: () => void) => (see ? (e: MouseEvent) => { e.preventDefault(); see(); } : toAnswer);

/** The line under an answer that says its state: the tick and "All questions answered" in ink, or what is still needed in the warning's
 * words, or why there is none in the bad's; one colour a meaning, on text only. */
export const STATE = 'flex items-start gap-1.5 text-sm font-medium';

/** A source and date, behind an icon (lessons §1: no citations in the running text). */
export function SourceNote(p: { what: string; children: ComponentChildren; /** The data file's review-by date: once passed, said beside the summary (Q2, D-DATA-19). */ reviewBy?: string }) {
  const due = p.reviewBy ? overdueNote(p.reviewBy, todayIso()) : '';
  return <details class="mt-1 text-sm text-ink-muted">
    <summary class="inline-flex min-h-6 cursor-pointer items-center gap-1 text-link underline-offset-4 hover:underline">
      <span aria-hidden="true">ⓘ</span> {p.what}
    </summary>
    {due && <span data-testid="review-due" class="ml-2 text-warn">{due}</span>}
    <p class="mt-1">{yearsIn(p.children)}</p>
  </details>;
}

/** A hint's rule behind "Why" (UX9b, the UX9 critic): the hint stays one line, as its neighbours' do, so boxes side by side
 * line up; a button, not a disclosure, since it sits inside the hint's paragraph. */
export function Why({ id, children }: { id: string; children: ComponentChildren }) {
  const [open, setOpen] = useState(false);
  return <>{' '}<button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
    class="inline-flex min-h-6 cursor-pointer items-center text-link underline underline-offset-4">Why</button>
    <span id={id} hidden={!open} class="mt-1 block">{children}</span></>;
}

/** The answer bar's arrow: it takes the focus to the results as well as the eye, so Tab goes on from there (UX5c). */
export function toAnswer(e: MouseEvent) {
  const t = document.getElementById((e.currentTarget as HTMLAnchorElement).hash.slice(1));
  if (!t) return;
  e.preventDefault();
  if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
  t.focus();
}

export function Section(p: { id: string; title: string; children: ComponentChildren;
  /** A part under a head of the page (the CMA's forms under its books and sales, MODE4c): a sub-heading below the head's size, no ledger rule. */
  sub?: boolean }) {
  if (p.sub) return <section id={p.id} aria-labelledby={`${p.id}-h`} class="mt-10">
    <h3 id={`${p.id}-h`} class="text-lg font-semibold text-ink new:text-sub new:font-medium">{p.title}</h3>
    {p.children}
  </section>;
  // In the new look a section parts on the ledger rule; its heading takes the sub size, under the answer and the page title (F2, POL2).
  return <section id={p.id} aria-labelledby={`${p.id}-h`} class="mt-10 border-t border-line pt-6 new:mt-16 new:border-0 new:pt-0">
    <div data-ledger aria-hidden="true" class="hidden new:block new:mb-8" />
    <h2 id={`${p.id}-h`} class="text-lg font-semibold text-ink new:text-sub new:font-medium">{p.title}</h2>
    {p.children}
  </section>;
}

/** Q1: under the download buttons, only in an app's own browser, which may not save files: the way out to the phone's. */
export function InAppNote({ id }: { id: string }) {
  const [where, setWhere] = useState<'android' | 'ios'>();
  useEffect(() => setWhere(inAppBrowser(navigator.userAgent)), []);
  if (!where) return null;
  return <p data-testid={id} class={HINT}>
    This app’s own browser may not save files.{' '}
    {where === 'android'
      ? <a class="font-medium text-link underline" href={intentUrl(new URL(location.href))}>Open this page in your browser</a>
      : <>Tap ⋯ or the share icon, then Open in Safari.</>}
  </p>;
}

/** The line on what is kept (D-UX-163, one sentence: D-UX-172): under each tool's lead; on the estimate, with its questions (D-UX-169). */
export const KEPT_LINE = 'Your answers are saved on this device, in this browser only, until you clear them.';
/** The project report's line (BUILD1, D-UX-341): a report takes more than one sitting, so its answers stay on the device until cleared. */
export const KeptLine = () => <p data-testid="kept-line" class="mt-2 max-w-prose text-sm text-ink-muted">{KEPT_LINE}</p>;

/** The draft's version (D-UX-159): raise it when a tool's inputs change meaning, so an old draft is dropped. */
const DRAFT_VERSION = 1;
/** The keys of a blank state, nested, as one line: a draft made for other fields is dropped, never half-filled. */
const shapeOf = (x: unknown): string => Array.isArray(x) ? '[]'
  : x && typeof x === 'object' ? `{${Object.keys(x).sort().map((k) => `${k}:${shapeOf((x as Record<string, unknown>)[k])}`).join(',')}}` : '';
/**
 * A tool's answers kept on the device (every tool since MODE1, ledger UX-20.4b; first the project report, D-UX-341): what
 * was typed comes back after a reload, Back, a closed tab or another day, until Reset. The state holds inputs only, never results or documents
 * (D-UX-158, D-UX-160); a blank state, as after Reset, empties the draft. Put back after the page wakes, so the page served stays the blank one.
 */
/** The key a tool's answers are kept under on the device: the page's first script reads it too (PayBack.astro). */
export const draftKey = (tool: string) => `draft:${tool}:v${DRAFT_VERSION}`;
export function useKept<T>(tool: string, s: T, set: (s: T) => void, blank: T, bring: (s: T) => T = (x) => x, held?: Held, off = false) {
  const key = draftKey(tool), shape = shapeOf(blank), empty = JSON.stringify(blank);
  const ready = useRef(false);
  // One store, on the device; a draft a tab held before MODE1 moves over once.
  const store = () => localStorage;
  useEffect(() => {
    // A worked example (POL7) is never read from nor written to the device: `ready` stays false.
    if (off) return;
    {
      try {
        const old = !localStorage.getItem(key) ? sessionStorage.getItem(key) : null;
        if (old) { localStorage.setItem(key, old); sessionStorage.removeItem(key); }
        const d = JSON.parse(store().getItem(key) ?? 'null') as { shape: string; s: T } | null;
        // An ID number an older page kept is gone as the draft is read (IDS1): never shown, kept or printed again.
        if (d && d.shape === shape) {
          const got = bring(withoutIds(d.s));
          // Held (MODE2, smooth-flow 1): the kept answers wait on the Carry on card; nothing fills itself on opening.
          if (held && JSON.stringify(got) !== empty) held.add(key, got, () => set(got), () => { try { store().removeItem(key); } catch { /* as below */ } });
          else set(got);
        } else if (d) store().removeItem(key);
      } catch { /* no storage or a broken draft: the blank page */ }
    }
    ready.current = true;
  }, []);
  // Written as soon as the change is drawn, so a reload straight after the last field still finds it. While a draft waits
  // on its card, the blank page writes nothing; a first answer typed instead starts fresh, and the card goes.
  useLayoutEffect(() => {
    if (!ready.current) return;
    const blankNow = JSON.stringify(s) === empty;
    if (held?.has(key)) { if (blankNow) return; held.release(key); }
    try {
      if (blankNow) store().removeItem(key);
      else store().setItem(key, JSON.stringify({ shape, s: withoutIds(s) }));
    } catch { /* storage full or blocked: the answers stay for this view only */ }
  }, [s]);
}
/** The marks a check leaves ("Changed at the check", MEND1d): kept on the device beside the tool's draft, under their own key
 * so the draft's shape stays as it was (an older draft is never dropped for them), held on the same Carry on card and
 * gone with the draft when the reader starts fresh. Kept whole as one string, so any marks fit the one shape. */
export function useKeptMarks<T>(tool: string, blank: T, held?: Held, off = false): [T, (f: T | ((m: T) => T)) => void] {
  const [m, setM] = useState<T>(blank), none = JSON.stringify(blank), text = JSON.stringify(m);
  const kept = useMemo(() => ({ m: text === none ? '' : text }), [text]);
  useKept(`${tool}-marks`, kept, (d) => setM(d.m ? JSON.parse(d.m) as T : blank), { m: '' }, undefined, held, off);
  return [m, setM];
}
/** One tool's kept drafts waiting on its Carry on card (MODE2, ledger UX-20.4b): a tool may keep more than one (the CMA's three). */
interface Waiting { v: unknown; go: () => void; drop: () => void }
export interface Held {
  /** Kept answers wait to be picked up. */
  on: boolean;
  /** A waiting draft, by its key, for the card's line. */
  value: <T>(tool: string) => T | undefined;
  add: (key: string, v: unknown, go: () => void, drop: () => void) => void;
  has: (key: string) => boolean;
  /** A first answer typed is starting fresh: its own draft is written over, the others removed, and the card goes. */
  release: (key: string) => void;
  /** Carry on: every waiting draft into the page; none waiting, nothing. */
  go: () => void;
  /** How many times Carry on brought answers back: a client's project takes the carried answers as opened, not as a change. */
  went: number;
  /** Start fresh: every waiting draft removed from the device. */
  fresh: () => void;
}
export function useHeld(): Held {
  const [w, setW] = useState<Record<string, Waiting>>({});
  const [went, setWent] = useState(0);
  const ref = useRef(w); ref.current = w;
  const put = (x: Record<string, Waiting>) => { ref.current = x; setW(x); };
  return {
    on: Object.keys(w).length > 0,
    value: <T,>(tool: string) => w[`draft:${tool}:v${DRAFT_VERSION}`]?.v as T | undefined,
    add: (key, v, go, drop) => put({ ...ref.current, [key]: { v, go, drop } }),
    has: (key) => key in ref.current,
    release: (key) => { const { [key]: _, ...rest } = ref.current; put({}); Object.values(rest).forEach((x) => x.drop()); },
    go: () => { const all = Object.values(ref.current); if (!all.length) return; put({}); setWent((n) => n + 1); all.forEach((x) => x.go()); },
    went,
    fresh: () => { const all = Object.values(ref.current); put({}); all.forEach((x) => x.drop()); },
  };
}
/** Another tool's kept answers, read once and only when they fit its blank (PROJ1: the projections bring the CMA's books on a tap). */
export function keptDraft<T>(tool: string, blank: T): T | undefined {
  try {
    const key = `draft:${tool}:v${DRAFT_VERSION}`;
    const d = JSON.parse(localStorage.getItem(key) ?? sessionStorage.getItem(key) ?? 'null') as { shape: string; s: T } | null;
    return d && d.shape === shapeOf(blank) ? withoutIds(d.s) : undefined;
  } catch { return undefined; }
}
/**
 * Answers handed to another tool as its kept draft, in the shape useKept checks, so that tool opens with them. The shape is
 * the blank's, as useKept writes it: answers with an optional field set (the CMA's taxBy, partners) would otherwise fail the
 * check and the other tool would throw them away (FLOW3).
 */
export function keepDraft<T>(tool: string, s: T, blank: T = s) {
  try { localStorage.setItem(`draft:${tool}:v${DRAFT_VERSION}`, JSON.stringify({ shape: shapeOf(blank), s: withoutIds(s) })); } catch { /* no storage: the other tool opens blank */ }
}
/**
 * Reset, the same on every tool (UX-60, Rahul 15-12-2026: "No start over and no undo. Only example and reset … The person
 * presses the reset button and the form resets to empty and then reset button becomes Undo then if a person presses undo the
 * last reset is undone"). One tap empties the screen: the reader's own answers and, if one is on, the sample. The button
 * then reads Undo, which puts back exactly what that Reset took, the sample included, until the next change to the form.
 * Every tool opens empty, never with an example (EMPTY1). `also` runs on Reset, for what the tool keeps beside its answers
 * (a plan's marks, a check, the step). `ex` is the tool's `useExample`, called before this hook; `typed` overrides the
 * blank test where a tool knows better (the DSCR's own facts).
 */
export interface StartEx { on: boolean; peek: () => unknown; back: (p: never) => void; clear: (o?: { home?: boolean; quiet?: boolean }) => void }
export function useStart<T>(pre: string, s: T, set: (s: T) => void, blank: () => T, also?: () => void, opt: { ex?: StartEx; typed?: boolean; undone?: () => void } = {}) {
  const [cleared, setCleared] = useState<{ s: T; ex?: unknown }>();
  const typed = opt.typed ?? JSON.stringify(s) !== JSON.stringify(blank());
  const empty = !typed && !opt.ex?.on;
  // The next change after a Reset drops its Undo, decided as the page draws, never in an effect (S16).
  const wasEmpty = useRef(empty);
  if (wasEmpty.current !== empty) { wasEmpty.current = empty; if (!empty && cleared) setCleared(undefined); }
  const focus = (id: string) => afterDraw(() => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)?.focus());
  return {
    pre, typed, empty, undoable: !!cleared && empty,
    clear: () => {
      const x = opt.ex;
      setCleared({ s, ex: x?.on ? x.peek() : undefined });
      if (x?.on) x.clear({ home: true, quiet: true });
      set(blank()); also?.(); focus(`${pre}-clear-undo`);
    },
    undo: () => {
      const c = cleared;
      setCleared(undefined);
      if (!c) return;
      set(c.s);
      if (c.ex) opt.ex?.back(c.ex as never);
      opt.undone?.();
      focus(c.ex ? 'example-active' : `${pre}-clear`);
    },
  };
}
export type Start = ReturnType<typeof useStart>;
/** A second action (Back, Undo, Remove, Cancel): a soft pill 44 px tall, never an underlined link (Rahul, EL-28 point 8; UX-20.8). One filled button a screen stays. */
/** The tool's title, shown above the Simple and Expert switch on every tool (UXR1 D17): where you are, in a line,
 * smaller than the step's question under it. */
export const TOOL_TITLE = 'mb-3 font-heading text-2xl font-semibold leading-tight text-ink outline-none lg:text-[1.75rem]';
/**
 * A tool's h1 (SEO7): the tool in the words people search for ("DSCR calculator"), a small line, over the
 * tool's own heading, a name, never a question (D-UX-445; the card's line where a tool has none of its own). One heading, so a search engine and a screen reader read both, in that order.
 */
export function ToolTitle({ tool, title = card(tool).q, id, focus }: { tool: TileId; title?: string; id?: string; focus?: boolean }) {
  return (
    <h1 id={id} tabIndex={focus ? -1 : undefined} class={TOOL_TITLE}>
      <span data-testid="tool-search" class="mb-1 block text-sm font-medium leading-snug text-ink-muted lg:text-base">{card(tool).search}</span>{' '}
      <span class="block">{title}</span>
    </h1>
  );
}
export const LINK_BUTTON = 'inline-flex min-h-11 items-center justify-center rounded-full bg-ink/6 px-4 text-sm font-medium text-ink hover:bg-ink/12 disabled:opacity-50';
/** Only a link that goes to another page, or a button inside a sentence, is underlined (F8). */
export const LINK = 'inline-flex min-h-11 items-center font-medium text-link underline underline-offset-4';

/**
 * The one closed "More options", under the last question of the default path on every tool (UXR5b; UXR1's S19, D-UX-12):
 * what it holds in a few words beside the name. `open` and `onToggle` for a tool that opens it from a link.
 */
export function MoreOptions(p: { what: string; open?: boolean; onToggle?: (open: boolean) => void; children: ComponentChildren; class?: string; /** A More options inside the page's own (the CMA's grid, NEW3). */ id?: string }) {
  return <details id={p.id ?? 'more-options'} open={p.open} onToggle={p.onToggle && ((e) => p.onToggle?.((e.currentTarget as HTMLDetailsElement).open))} class={p.class ?? 'mt-10'}>
    <summary class={MORE}><MoreName what={p.what} /></summary>
    <div class="pt-2 pb-6">{p.children}</div>
  </details>;
}
/** The summary's look: a row between two hairlines, so it sits one frame deep inside a panel too (Craft, CRAFT2); shared with the estimate's page, whose More options is its own island (pages/estimate.astro). */
export const MORE = 'more-row flex min-h-11 cursor-pointer items-center border-y border-line py-3 font-medium text-ink hover:border-ink/40';
/** The summary's words as one run of text, so the name stays on one line and its colon beside it on a phone (OR11). */
export const MoreName = ({ what }: { what: string }) =>
  <span><span class="whitespace-nowrap">More options</span><span class="font-normal text-ink-muted">: {what}</span></span>;
