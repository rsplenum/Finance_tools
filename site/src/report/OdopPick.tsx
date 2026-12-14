/**
 * The district and its One District One Product, picked from the ministry's list (ODOP1b): start from any of three,
 * the state (then only its districts), the district, or part of a product ("honey", every district that has it). The
 * product then shows with the list it came from and its date. A district newer than the list is typed, with its product.
 */
import { useMemo, useState } from 'preact/hooks';
import { ODOP_DISTRICTS, ODOP_LIST, ODOP_STATES, districtsOf, findOdop, odopOf, type OdopDistrict } from '../../../engine/odop';
import { HINT, INPUT, LABEL, LINK_BUTTON, SelectField, TextField } from '../fields';
import { dmy } from '../dates';

export interface OdopPicked { state?: string; district?: string; odopProduct?: string }

const SHOWN = 12;

export function OdopPick(p: OdopPicked & { onPick: (v: OdopPicked) => void }) {
  const listed = odopOf(p.state, p.district);
  // Typed: a district kept without a state (ODOP1's saved answers) or one the borrower says is not on the list.
  const [typed, setTyped] = useState(!p.state && !!p.district?.trim());
  const [find, setFind] = useState('');
  const found = useMemo(() => find.trim().length >= 2 ? findOdop(find) : [], [find]);
  const pick = (d: OdopDistrict) => { p.onPick({ state: d.state, district: d.district, odopProduct: d.product }); setFind(''); };

  if (typed) return <div data-testid="rep-odop-typed">
    <div class="mt-4 grid gap-4 @md:grid-cols-2">
      <TextField id="fld-district" label="Your district" value={p.district ?? ''} onCommit={(t) => p.onPick({ state: undefined, district: t, odopProduct: p.odopProduct })} />
      <TextField id="fld-odop-product" label="Its ODOP product" value={p.odopProduct ?? ''} onCommit={(t) => p.onPick({ state: undefined, district: p.district, odopProduct: t })} />
    </div>
    <button type="button" data-testid="rep-odop-to-list" class={`mt-3 ${LINK_BUTTON}`} onClick={() => { setTyped(false); p.onPick({}); }}>Pick from the list instead</button>
  </div>;

  const districts = p.state ? districtsOf(p.state) : [];
  return <div data-testid="rep-odop-pick">
    <div class="mt-4 grid gap-4 @md:grid-cols-2">
      <SelectField id="fld-odop-state" label="State or UT" value={p.state ?? ''} placeholder="Choose"
        options={ODOP_STATES.map((s) => ({ value: s, label: s }))} onChange={(state) => p.onPick({ state: state || undefined })} />
      <SelectField id="fld-district" label="District" value={listed?.district ?? ''} placeholder={p.state ? `Choose, ${districts.length} in all` : 'Choose the state first'}
        options={districts.map((d) => ({ value: d.district, label: d.district }))} onChange={(district) => {
          const d = odopOf(p.state, district); p.onPick(d ? { state: d.state, district: d.district, odopProduct: d.product } : { state: p.state });
        }} />
    </div>

    {listed && <p data-testid="rep-odop-product" class="mt-4 text-ink" aria-live="polite">
          {listed.district}’s ODOP product: <strong class="font-semibold">{listed.product}</strong>
          <span class={`block ${HINT}`}>From the ministry’s {ODOP_LIST.title}, read <span class="whitespace-nowrap">{dmy(ODOP_LIST.read)}</span>.</span>
        </p>}
    <div class="mt-4 max-w-md">
          <label for="fld-odop-find" class={LABEL}>{listed ? 'Or find another by a product or a district' : 'Or find it by a product or a district'}</label>
          <input id="fld-odop-find" type="search" value={find} placeholder="Honey, mango, Nashik…" autocomplete="off" spellcheck={false}
            aria-describedby="fld-odop-find-said" onInput={(e) => setFind((e.currentTarget as HTMLInputElement).value)}
            class={`mt-1 ${INPUT} border-edge`} />
          <p id="fld-odop-find-said" class={HINT} aria-live="polite">{find.trim().length < 2 ? `The list has ${ODOP_DISTRICTS.length} districts in ${ODOP_STATES.length} states and UTs.`
            : found.length ? `${found.length} ${found.length === 1 ? 'district' : 'districts'}${found.length > SHOWN ? `, the first ${SHOWN} shown: type more to narrow` : ''}.` : 'None on the list. Try a shorter word, or type your district below.'}</p>
          {found.length > 0 && <ul data-testid="rep-odop-found" class="mt-2 divide-y divide-line rounded-card border border-line bg-surface">
            {found.slice(0, SHOWN).map((d) => <li key={`${d.state}|${d.district}`}>
              <button type="button" class="flex min-h-11 w-full flex-wrap items-baseline justify-between gap-x-3 px-4 py-2 text-left hover:bg-ink/6" onClick={() => pick(d)}>
                <span><span class="font-medium text-ink">{d.district}</span><span class="text-ink-muted">, {d.state}</span></span>
                <span class="text-sm text-ink">{d.product}</span>
              </button>
            </li>)}
          </ul>}
        </div>

    <button type="button" data-testid="rep-odop-not-listed" class={`mt-4 ${LINK_BUTTON}`} onClick={() => { setTyped(true); p.onPick({ state: undefined, district: listed ? '' : p.district, odopProduct: listed ? '' : p.odopProduct }); }}>My district is not on the list</button>
  </div>;
}
