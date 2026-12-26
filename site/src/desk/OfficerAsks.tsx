import type { OfficerNote } from './contract';

/** What a credit officer would ask of this step's figures, quiet under the questions. */
export function OfficerAsks({ pre, list }: { pre: string; list?: OfficerNote[] }) {
  if (!list?.length) return null;
  return <aside aria-labelledby={`officer-${list[0].id}`} data-testid={`${pre}-officer`} class="mt-8 max-w-[40rem] border-l-2 border-line pl-4">
    <h3 id={`officer-${list[0].id}`} class="text-sm font-medium text-ink-muted">A credit officer may ask</h3>
    <ul class="mt-1 space-y-2">{list.map((n) => <li key={n.id} data-query={n.id}>
      <p class="text-ink text-pretty">{n.question}</p>
      {n.says && <p class="text-sm text-ink-muted text-pretty">{n.says}</p>}
    </li>)}</ul>
  </aside>;
}
