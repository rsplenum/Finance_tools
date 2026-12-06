/**
 * A faint, figure-free sketch of the answer a tool draws, in the answer's place beside the questions while nothing is
 * worked out (BAL1, UX-19.8): on a desktop the half beside the questions says what will come there, never empty, and
 * never with a figure (EMPTY1: no example on a first screen). The words under it say what each shape will hold.
 */
export function Outline({ shape, says }: { shape: 'years' | 'limit'; says: string }) {
  return <figure data-testid="answer-outline" class="mt-6">
    {shape === 'years' ? <Years /> : <Limit />}
    <figcaption class="mt-3 text-sm text-ink-muted text-pretty">{says}</figcaption>
  </figure>;
}

/** A bar a year, the balance falling to nothing: what is left low and faint, what is repaid and the interest above it. */
function Years() {
  const left = [100, 86, 72, 58, 44, 30, 16];
  return <div aria-hidden="true" class="flex h-44 items-end gap-[3%] border-b border-line">
    {left.map((h, k) => <span key={k} class="flex flex-1 flex-col justify-end" style={{ height: `${Math.min(100, h + 14)}%` }}>
      <span class="h-[8%] min-h-1 rounded-t-sm bg-ink/10" />
      <span class="h-[10%] min-h-1 bg-ink/15" />
      <span class="flex-1 bg-ink/6" />
    </span>)}
  </div>;
}

/** The largest loan as one large figure's place, and the bars of what holds it: the income, the property, what is wanted. */
function Limit() {
  return <div aria-hidden="true">
    <span class="block h-9 w-2/5 rounded-md bg-ink/8" />
    <div class="mt-6 grid gap-4">
      {[92, 70, 54].map((w, k) => <div key={k}>
        <span class="block h-2.5 w-1/3 rounded-full bg-ink/6" />
        <span class="mt-2 block h-3 rounded-full bg-ink/10" style={{ width: `${w}%` }} />
      </div>)}
    </div>
  </div>;
}
