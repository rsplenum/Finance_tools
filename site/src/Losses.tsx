/**
 * TAX1 (D-POL-28): losses carried in from earlier years, the same boxes in the DSCR's More options (and its two
 * assumptions' in-place changes) and in the project report's Professional fields for an expansion. A business loss is
 * typed a line a year (TAX1b): each year's lasts its own eight years, so the oldest lapses first. The first line keeps its
 * ids (`${pre}fld-losses-business`, `${pre}fld-losses-fy`, `${pre}fld-losses-depreciation`), so each tool's needs reach them.
 * Read into the engine by one parser (`lossesOfText`, site/src/losses-in.ts). Left blank, the stated assumption
 * `lossesBefore` stands (engine/data/defaults.json), so the default path's count never moves (rule 17).
 */
import { Fragment } from 'preact';
import { parseAmount } from '../../engine/parse';
import { inr } from '../../engine/util';
import { BUTTON, CellInput, Choice, HINT, SelectField, yearsIn } from './fields';
import { lossRowsOf, lossYearsBefore, type LossesText, type LossYearText } from './losses-in';
import { W } from './dscr/words';

const tidy = (t: string) => { const n = parseAmount(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };

function Amount({ id, label, value, onCommit }: { id: string; label: string; value: string; onCommit: (t: string) => void }) {
  return <div>
    <label for={id} class="block text-xs text-ink-muted">{label}</label>
    <CellInput id={id} name={label} value={value} onCommit={onCommit} tidy={tidy} invalid={!!value.trim() && parseAmount(value) === undefined} />
  </div>;
}

/** The boxes. `count`: also ask whether a loss is set off at all (the DSCR's `losses` assumption, changed in place);
 * `rows` false hides the amounts (the user ruled losses carried in out). */
export function LossesBoxes({ value, onChange, first, pre = '', count = true, rows: showRows = true, other = true }: {
  value?: LossesText; onChange: (set: (t: LossesText) => LossesText) => void; first: string; pre?: string; count?: boolean; rows?: boolean;
  /** TAX1c: ask the rent or interest inside the profit once a business loss is typed (the CMA has its own other income). */
  other?: boolean;
}) {
  const t = value ?? {}, L = W.losses, set = (k: keyof LossesText) => (v: string) => onChange((x) => ({ ...x, [k]: v || undefined }));
  const years = lossYearsBefore(first), rows = lossRowsOf(t), more = t.more ?? [];
  const setRow = (i: number, k: keyof LossYearText) => (v: string) => i === 0 ? set(k)(v)
    : onChange((x) => ({ ...x, more: (x.more ?? []).map((r, j) => (j === i - 1 ? { ...r, [k]: v || undefined } : r)) }));
  const tail = (i: number) => (i ? `-${i + 1}` : '');
  return <>
    {count && <Choice name={`${pre}fld-losses-count`} legend={L.count} value={t.count === 'no' ? 'no' : 'yes'} columns onChange={(v) => set('count')(v === 'no' ? 'no' : '')}
      options={[{ value: 'yes', label: L.yes, hint: L.yesHint }, { value: 'no', label: L.no, hint: L.noHint }]} />}
    {t.count !== 'no' && showRows && <>
      <p class={`${count ? 'mt-4' : 'mt-1'} ${HINT}`}>{yearsIn(L.why(first))}</p>
      <div class="mt-3 grid items-end gap-3 sm:grid-cols-2" data-testid={`${pre}losses-years`}>
        {rows.map((r, i) => <Fragment key={i}>
          <Amount id={`${pre}fld-losses-business${tail(i)}`} label={i ? L.businessMore : L.business} value={r.business ?? ''} onCommit={setRow(i, 'business')} />
          <SelectField id={`${pre}fld-losses-fy${tail(i)}`} label={<span class="text-xs font-normal text-ink-muted">{i ? L.fyMore : L.fy}</span>} value={r.fy ?? ''} placeholder={L.pick}
            options={years.map((fy) => ({ value: fy, label: fy }))} onChange={setRow(i, 'fy')} invalid={!!r.business?.trim() && !years.includes(r.fy ?? '')} />
        </Fragment>)}
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        {rows.length < years.length && <button type="button" data-testid={`${pre}add-loss-year`} class={BUTTON}
          onClick={() => onChange((x) => ({ ...x, more: [...(x.more ?? []), {}] }))}>{L.add}</button>}
        {more.length > 0 && <button type="button" data-testid={`${pre}remove-loss-year`} class={BUTTON}
          onClick={() => onChange((x) => ({ ...x, more: more.slice(0, -1).length ? more.slice(0, -1) : undefined }))}>{L.remove(rows.length)}</button>}
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <Amount id={`${pre}fld-losses-depreciation`} label={L.depreciation} value={t.depreciation ?? ''} onCommit={set('depreciation')} />
        {other && rows.some((r) => !!r.business?.trim()) && <div>
          <Amount id={`${pre}fld-losses-other`} label={L.other} value={t.other ?? ''} onCommit={set('other')} />
          <p class={`mt-1 ${HINT}`}>{L.otherHint}</p>
        </div>}
      </div>
    </>}
  </>;
}
