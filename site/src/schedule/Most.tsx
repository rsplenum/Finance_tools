/**
 * The largest loan the cash repays (UX-124), drawn: what decides it, the ways of paying side by side, what each source
 * supports, and the changes that raise it, each put into the boxes by one tap. The figures are most.ts's.
 */
import type { Plan } from '../../../engine/schedule';
import { inr } from '../../../engine/util';
import { LINK_BUTTON } from '../fields';
import type { Facts } from './model';
import { takeMove, type MostSaid } from './most';

type Set = (g: (x: Facts) => Facts) => void;
interface On { said: MostSaid; f: Facts; plan: Plan; put: Set }
const H3 = 'mt-10 text-lg font-semibold text-ink';

export const MostWhy = ({ said }: { said: MostSaid }) => <p data-testid="most-why" class="mt-3 max-w-prose text-base text-ink text-pretty">{said.why}</p>;

const Line = ({ part, whole, on }: { part: number; whole: number; on: boolean }) => <span aria-hidden="true" class="mt-2 block h-2 w-full overflow-hidden rounded-full bg-ink/6">
  <span class={`block h-full rounded-full ${on ? 'bg-marigold' : 'bg-ink/45'}`} style={{ width: `${whole > 0 ? Math.max(part > 0 ? 1 : 0, (part / whole) * 100) : 0}%` }} /></span>;

/** The ways of paying the same cash, each with its largest loan: one tap shows that way's schedule. */
export function MostRanks({ said, put }: { said: MostSaid; put: Set }) {
  const top = Math.max(...said.ranks.map((r) => r.amount));
  if (said.ranks.length < 2) return null;
  return <fieldset data-testid="most-ranks" class="mt-10 min-w-0"><legend class="text-lg font-semibold text-ink">The maximum loan, by how you repay</legend>
    <p class="mt-1 max-w-prose text-sm text-ink-muted text-pretty">The same cash repays a different loan under each method. Choose one to see its schedule.</p>
    <div class="mt-3 grid max-w-[36rem] gap-2">{said.ranks.map((r) => <label key={r.take} class={`block cursor-pointer rounded-card border bg-field px-4 py-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus ${r.take === said.take ? 'border-ink' : 'border-line hover:border-ink'}`}>
      <input type="radio" name="most-take" value={r.take} checked={r.take === said.take} onChange={() => put((x) => ({ ...x, take: r.take }))} class="sr-only" />
      <span class="flex flex-wrap items-baseline justify-between gap-x-4"><span class="text-ink">{r.label}</span><span class="num font-semibold text-ink">₹{inr(r.amount)}</span></span>
      <Line part={r.amount} whole={top} on={r.take === said.take} />
      {r.take !== said.take && <span class="mt-2 block text-sm text-ink-muted text-pretty">{r.why}</span>}</label>)}</div>
  </fieldset>;
}

/** What each source supports: the loan it would repay by itself, at this rate. */
function Sources({ said }: { said: MostSaid }) {
  if (said.sources.length < 2) return null;
  const top = Math.max(...said.sources.map((x) => x.worth));
  return <section data-testid="most-sources"><h3 class={H3}>What each source of cash supports</h3>
    <p class="mt-1 max-w-prose text-sm text-ink-muted text-pretty">This is the loan each source can repay, with interest. The same cash supports a smaller loan when it starts later, because interest is charged until then.</p>
    <ul class="mt-3 grid max-w-[36rem] gap-4">{said.sources.map((x, i) => <li key={i}>
      <p class="flex flex-wrap items-baseline justify-between gap-x-4 text-ink"><span>{x.label}</span><span class="num font-semibold">₹{inr(x.worth)}</span></p>
      <p class="text-sm text-ink-muted">{x.what}</p><Line part={x.worth} whole={top} on={false} /></li>)}</ul>
    {said.apart && <p class="mt-4 max-w-prose text-base text-ink text-pretty">{said.apart}</p>}
  </section>;
}

function Moves({ said, f, plan, put, head }: On & { head: string }) {
  if (!said.moves.length) return null;
  return <section data-testid="most-moves"><h3 class={H3}>{head}</h3>
    <ul class="mt-3 grid max-w-[44rem] gap-4">{said.moves.map((m) => <li key={m.move.id} class="grid justify-items-start gap-1">
      <button type="button" data-testid={`most-move-${m.move.id}`} class={`${LINK_BUTTON} text-left`} onClick={() => put(() => takeMove(f, plan, m.move))}>{m.text}</button>
      <span class="text-sm text-ink-muted text-pretty">{m.does}</span></li>)}</ul></section>;
}

export function MostRest(x: On) {
  return <div data-testid="most-rest">
    <Sources said={x.said} />
    <Moves {...x} head="How to get a larger loan" />
    <p class="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1"><button type="button" data-testid="most-keep" class={LINK_BUTTON} onClick={() => x.put((f) => ({ ...f, amount: inr(x.said.amount), take: x.said.take, find: '' }))}>Use ₹{inr(x.said.amount)} as the loan amount</button>
      <span class="basis-full text-sm text-ink-muted text-pretty sm:basis-0 sm:grow">You can then enter a smaller loan, or decide how much principal to pay.</span></p>
  </div>;
}

/** No loan at all: why, and what makes one possible. Never a bare nil. */
export function MostNone(x: On) {
  return <div data-testid="most-none" data-stop class="mt-4"><p class="max-w-prose border-l-2 border-warn pl-3 text-base text-ink text-pretty">{x.said.why}</p>
    <Moves {...x} head="Any one of these makes a loan possible" /></div>;
}
