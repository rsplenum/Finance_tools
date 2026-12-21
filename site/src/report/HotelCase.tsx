/**
 * The hotel's working case (SEO-TODO row 15): the building (owned or leased), the rooms (10 to 60) and seven sliders, and
 * beside them the DSCR, the years and every lender check, worked again by the project report's engine at each move
 * (hotel-page.ts). It opens on the starting figures, so the page reads whole without scripts; then it takes the figures in
 * the page's address, keeps the address matched to every move (the canonical stays the bare page), answers a tap on a row
 * of the table by rooms, and hands the hotel to the season chart (hotel-store.ts). Under the checks, what the building
 * changes in a lender's eyes: an owned one is mortgaged; a leased one leaves only the fit-out, so the fixed-asset cover is
 * read on that alone and the lender looks to collateral or a CGTMSE guarantee. The button at the page's foot opens the
 * report on the same figures.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { YearChart } from '../worked/YearChart';
import { HINT, LINK_BUTTON } from '../fields';
import { HOTEL_FACTS, HOTEL_SLIDERS, HOTEL_START, PREMISES, PREMISES_LABEL, ROOM_SIZES, changesOf, hotelChangeOf, hotelView, switchKind, type HotelView } from './hotel-page';
import { hotelCase, hotelStart, type HotelInputs } from '../../../engine/hotel';
import { showHotel } from './hotel-store';
import { rangeFill, useSnap } from '../guide/workbench';
import { CaseChecks, CasePill, CaseVerdict, useFixes } from './CaseVerdict';
import { fixesOf } from './industry-view';

const NAMES = { cash: 'Cash for the loan', due: 'Loan due', mark: (t: string) => `Cash needed for a DSCR of ${t}`, unit: 'Each year of the loan, in rupees' };
const SOURCE = 'Starting figures are illustrative 2026 ones. Change any figure to match the hotel’s own tariffs, building and quotations.';
const same = (a: HotelInputs, b: HotelInputs) => (Object.keys(a) as (keyof HotelInputs)[]).every((k) => a[k] === b[k]);
const roomsOf = (n: number) => `${n} rooms`;
const W = HOTEL_FACTS.why;

export default function HotelCase(p: { month: string }) {
  const [y, m] = p.month.split('-').map(Number);
  const today = useMemo(() => new Date(Date.UTC(y, m - 1, 1)), [p.month]);
  const [v, setV] = useState<HotelInputs>({ ...HOTEL_START });
  const read = useRef(false);
  const out = useMemo(() => hotelView(v, today), [v, today]);
  const changed = !same(v, HOTEL_START);
  const view = 'reason' in out ? undefined : (out as HotelView);
  // While a check misses: the smallest change of a slider that clears it (UX-71.3), the engine run again at each value.
  const fix = useFixes(JSON.stringify(v), !!view && !view.ok, () => fixesOf(v, (u) => hotelCase(u), HOTEL_SLIDERS, today, 'The hotel'));

  // Once, after the page is drawn: the figures a shared link carries, on its building's own starting figures.
  useEffect(() => {
    const c = hotelChangeOf(location.search);
    read.current = true;
    if (Object.keys(c).length) setV({ ...hotelStart(c.kind ?? HOTEL_START.kind), ...c });
  }, []);

  // Each move: the address, the report's button and the season chart.
  useEffect(() => {
    if (!view) return;
    if (read.current) history.replaceState(history.state, '', `${location.pathname}${view.query ? `?${view.query}` : ''}${location.hash}`);
    const a = document.querySelector<HTMLAnchorElement>('[data-report-button]');
    if (a) a.href = `/project-report/?example=small-hotel${view.query ? `&${view.query}` : ''}`;
    showHotel(v);
  }, [view?.query]);

  // A tap on a row of the table by rooms (IndustryWorkbench.astro) sets the case to that row at the starting figures of the
  // building in hand, so it matches the row's cost and DSCR for that building (UX-71.2: never a slider the reader moved).
  useSnap(same(v, { ...hotelStart(v.kind), rooms: v.rooms }) ? String(v.rooms) : undefined, (set) => {
    const rooms = Number(set.rooms);
    if (!ROOM_SIZES.includes(rooms)) return;
    setV((o) => ({ ...hotelStart(o.kind), rooms }));
    document.getElementById(`hotel-rooms-${rooms}`)?.focus({ preventScroll: true });
  }, 'calculator');

  const chip = (on: boolean) => `relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-medium tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${on ? 'border-ink bg-ink text-canvas' : 'border-edge bg-field text-ink hover:bg-ink/6'}`;

  return <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
    <div data-calc class="rounded-xl border border-line bg-surface px-5 pt-2 pb-4">
      {view && <CasePill size={`${roomsOf(v.rooms)}, ${v.kind}`} view={view} />}
      <p data-start-line class="pt-3 text-sm text-ink-muted">{SOURCE}</p>
      <fieldset class="border-b border-line py-3.5">
        <legend class="float-left w-full text-base font-medium text-ink">Premises</legend>
        <div class="clear-left flex flex-wrap gap-1.5 pt-2" role="radiogroup" aria-label="Premises">
          {PREMISES.map((k) => <label key={k} class={chip(v.kind === k)}>
            <input id={`hotel-kind-${k}`} type="radio" name="hotel-kind" value={k} checked={v.kind === k} class="sr-only" onChange={() => setV((o) => switchKind(o, k))} />
            {PREMISES_LABEL[k]}
          </label>)}
        </div>
        <p class={HINT}>{v.kind === 'owned' ? `Building on the owner’s land, about a year to build; repaid over ${hotelStart('owned').years} years` : `Rent ₹${HOTEL_FACTS.rentRoom.toLocaleString('en-IN')} a room a month; repaid over ${hotelStart('leased').years} years`}</p>
      </fieldset>
      <fieldset class="border-b border-line py-3.5">
        <legend class="float-left flex w-full items-baseline justify-between gap-3 text-base font-medium text-ink"><span>Rooms</span><span class="tabular-nums">{roomsOf(v.rooms)}</span></legend>
        <div class="clear-left flex flex-wrap gap-1.5 pt-2" role="radiogroup" aria-label="Rooms">
          {ROOM_SIZES.map((n) => <label key={n} class={chip(v.rooms === n)}>
            <input id={`hotel-rooms-${n}`} type="radio" name="hotel-rooms" value={n} checked={v.rooms === n} class="sr-only" onChange={() => setV((o) => ({ ...o, rooms: n }))} />
            {n}
          </label>)}
        </div>
        {view?.under.rooms && <p class={HINT}>{view.under.rooms}</p>}
      </fieldset>
      {HOTEL_SLIDERS.map((s) => {
        const id = `hotel-${s.key}`, under = view?.under[s.key];
        return <div key={s.key} class="border-b border-line py-3.5 last:border-b-0">
          <div class="flex items-baseline justify-between gap-3">
            <label for={id} class="text-base font-medium text-ink">{s.label}</label>
            <output for={id} class="shrink-0 font-semibold text-ink tabular-nums">{s.show(v[s.key])}</output>
          </div>
          {under && <p class={HINT}>{under}</p>}
          <input id={id} type="range" class="mt-2 h-11 w-full accent-marigold" min={s.min} max={s.max} step={s.step} value={v[s.key]} style={rangeFill(v[s.key], s.min, s.max)}
            aria-valuetext={s.spoken(v[s.key])} onInput={(e) => { const n = Number(e.currentTarget.value); setV((o) => ({ ...o, [s.key]: n })); }} />
        </div>;
      })}
      {changed && <button type="button" data-reset class={`${LINK_BUTTON} mt-3`} onClick={() => setV({ ...HOTEL_START })}>Reset to defaults</button>}
    </div>

    <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
      {!view ? <p class="text-ink">Not worked out: {(out as { reason: string }).reason}</p> : <>
        <div class="flex flex-wrap items-end gap-x-8 gap-y-3">
          {view.lowest && <div>
            <p class="text-sm text-ink-muted">Lowest DSCR, {view.lowest.fy}</p>
            <p data-fig class="text-[3.5rem] leading-none font-semibold tracking-tight text-ink tabular-nums">{view.lowest.dscr}</p>
          </div>}
          {view.average && <div>
            <p class="text-sm text-ink-muted">Average DSCR</p>
            <p data-fig class="text-3xl leading-none font-semibold text-ink tabular-nums">{view.average.dscr}</p>
          </div>}
          {/* UX-73.1: the project cost above the two parts that add to it. No cash credit: guests pay on checkout. */}
          <dl class="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-sm">
            <dt class="text-ink-muted">Cost of the project</dt><dd data-fig class="m-0 text-right font-medium text-ink tabular-nums">{view.cost}</dd>
            <dt class="pl-3 text-ink-muted">Term loan</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.loan}</dd>
            <dt class="pl-3 text-ink-muted">Own money</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.ownMoney}</dd>
            <dt class="text-ink-muted">Monthly EMI</dt><dd data-fig class="m-0 text-right text-ink tabular-nums">{view.emi}</dd>
          </dl>
        </div>
        <CaseVerdict view={view} fixes={fix.fixes} fresh={fix.fresh} apply={(key, n) => setV((o) => ({ ...o, [key]: n }))} />

        <div class="mt-6">
          <YearChart still rows={view.years} level={view.level} levelText={view.levelText} names={NAMES}
            belowLine={view.below ? `${view.below} ${view.below === 1 ? 'year falls' : 'years fall'} short of the benchmark` : undefined} testid="hotel-years" />
        </div>

        <CaseChecks view={view} />
        <div data-premises-note class="mt-3 max-w-xl rounded-xl border border-line px-4 py-3 text-sm">
          <h3 class="font-semibold text-ink">{v.kind === 'owned' ? 'Security in an owned building' : 'Security in a leased building'}</h3>
          {v.kind === 'owned'
            ? <p class="mt-1 text-ink-muted">{W.owned}</p>
            : <><p class="mt-1 text-ink-muted">{W.leased}</p><p class="mt-2 text-ink-muted">{W.leasedCover}</p></>}
        </div>
      </>}
    </div>
  </div>;
}
