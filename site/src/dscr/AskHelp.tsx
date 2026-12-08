/**
 * The room under each question put to work (Rahul, 21-11-2026: "the whole page is empty, it can be used to explain or
 * help the user in entering the correct data"). Each question shows where its answer is found: a small copy of the paper
 * the borrower already has (the profit and loss account, the bank's letter, a loan's statement), the line to read marked
 * with the highlighter, and one sentence. Grey bars stand for amounts: the pictures carry no figures (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { BORROWER_CHOICES } from './model';
import type { FactId } from './worked';
import { N } from './words';

const H = N.help;

/** A line of a paper: its words, a grey bar for its amount, marked when it holds the answer; `sign` in the margin. */
function Line({ label, mark, sign, w = 3.5, n = 0, rule }: { label: string; mark?: boolean; sign?: string; w?: number; n?: number; rule?: boolean }) {
  return <div class={`flex items-center gap-2 py-1 ${rule ? 'border-t border-current/20 font-semibold' : ''}`}>
    <span class="w-3 shrink-0 text-center font-semibold">{sign}</span>
    <span class={`flex flex-1 items-center justify-between gap-3 rounded-[0.2em] px-1 ${mark ? 'ask-mark' : ''}`} style={mark ? { '--n': n } : undefined}>
      <span>{label}</span><span class="h-1.5 rounded-full bg-current opacity-30" style={{ width: `${w}rem` }} />
    </span>
  </div>;
}

/** A small copy of a paper the borrower holds, a little askew, as if laid on the desk. */
function Paper({ title, children, tilt = -1 }: { title: string; children: ComponentChildren; tilt?: number }) {
  return <div aria-hidden="true" class="paper shadow-paper mx-auto w-full max-w-[20rem] rounded-[3px] px-4 pt-3 pb-4 text-sm" style={{ rotate: `${tilt}deg` }}>
    <p class="mb-1.5 border-b border-current/20 pb-1.5 text-xs font-semibold tracking-wide uppercase opacity-70">{title}</p>
    {children}
  </div>;
}

/** A card's title only when it says more than the switch or fold that opened it ("Where to find it" is said there once). */
function Card({ title, children, say }: { title?: string; children: ComponentChildren; say: ComponentChildren }) {
  return <figure class="grid gap-4">
    {title && <p class="text-sm font-semibold tracking-wide text-ink-muted uppercase">{title}</p>}
    {children}
    <figcaption class="text-base text-ink-muted text-pretty">{say}</figcaption>
  </figure>;
}

/** Profit and loss, with the lines a question reads marked: added up, or (`copy`) each copied as it stands. */
const Accounts = ({ marks, copy }: { marks: string[]; copy?: boolean }) => {
  const m = (k: string) => marks.indexOf(k), plus = marks.length > 1 && !copy ? '+' : '';
  return <Paper title={H.pl.title}>
    <Line label={H.pl.sales} w={5} />
    <Line label={H.pl.costs} w={4.25} />
    <Line label={H.pl.interest} mark={m('interest') >= 0} n={m('interest')} sign={plus} w={1.75} />
    <Line label={H.pl.depreciation} mark={m('depreciation') >= 0} n={m('depreciation')} sign={plus} w={1.5} />
    <Line label={H.pl.pbt} mark={m('pbt') >= 0} n={m('pbt')} w={2.5} rule />
    <Line label={H.pl.tax} mark={m('tax') >= 0} n={m('tax')} sign={plus} w={1.25} />
    <Line label={H.pl.pat} mark={m('pat') >= 0} n={m('pat')} w={2} rule />
  </Paper>;
};

/** The bank's letter or quote, with one line marked. */
const Letter = ({ mark }: { mark: 'amount' | 'rate' | 'years' }) => <Paper title={H.letter.title} tilt={1}>
  <Line label={H.letter.amount} mark={mark === 'amount'} w={3.5} />
  <Line label={H.letter.rate} mark={mark === 'rate'} w={1.5} />
  <Line label={H.letter.years} mark={mark === 'years'} w={2} />
  <Line label={H.letter.fee} w={1.75} />
</Paper>;

/** Who borrows decides two things: the tax on the profit, and which EMIs count. The engine's own words for each. */
function Borrowers() {
  return <Card title={H.borrower.title} say={H.borrower.say}>
    <dl class="grid gap-px overflow-hidden rounded-card border border-line bg-line text-sm">
      {BORROWER_CHOICES.map((b) => <div key={b.id} class="grid gap-1 bg-surface px-4 py-3">
        <dt class="text-base font-semibold text-ink">{b.label}</dt>
        <dd class="text-ink-muted"><span class="font-medium text-ink">{H.borrower.tax}</span> {b.tax}</dd>
        <dd class="text-ink-muted"><span class="font-medium text-ink">{H.borrower.emis}</span> {H.borrower.counts[b.id as keyof typeof H.borrower.counts] ?? b.emis}</dd>
      </div>)}
    </dl>
  </Card>;
}

/** Sales over the years, each a step up: the step is what is asked. No figures, only the shape. */
function Growth() {
  const bars = [52, 64, 78];
  return <Card title={H.growth.title} say={H.growth.say}>
    <div aria-hidden="true" class="mx-auto flex h-28 w-full max-w-[20rem] items-end gap-4 border-b border-line px-4">
      {bars.map((h, i) => <div key={i} class="flex flex-1 flex-col items-center justify-end" style={{ height: `${h}%` }}>
        {i > 0 && <span class="ask-mark mb-0 w-full rounded-t-[3px]" style={{ height: `${((h - bars[i - 1]) / h) * 100}%`, '--n': i - 1 }} />}
        <span class="w-full flex-1 rounded-t-[3px] bg-ink/25" style={i > 0 ? { borderTopLeftRadius: 0, borderTopRightRadius: 0 } : undefined} />
      </div>)}
    </div>
    <div aria-hidden="true" class="mx-auto -mt-2 flex w-full max-w-[20rem] gap-4 px-4 text-center text-sm text-ink-muted">
      {H.growth.years.map((y) => <span key={y} class="flex-1">{y}</span>)}
    </div>
  </Card>;
}

/** The cost, the share the borrower puts in, and the loan: only the loan is asked. */
function Share() {
  return <Card title={H.amount.title} say={H.amount.say}>
    <div aria-hidden="true" class="mx-auto grid w-full max-w-[20rem] gap-1.5 text-sm">
      <div class="flex h-10 overflow-hidden rounded-control">
        <span class="flex w-1/4 items-center justify-center bg-ink/15 text-ink">{H.amount.yours}</span>
        <span class="ask-mark flex flex-1 items-center justify-center font-semibold text-ink">{H.amount.loan}</span>
      </div>
      <div class="flex items-center gap-2 text-ink-muted"><span class="h-px flex-1 bg-line" />{H.amount.cost}<span class="h-px flex-1 bg-line" /></div>
    </div>
  </Card>;
}

/** The loan's life: paid out, then an EMI each month from the first to the last; the span is what is asked. */
function Span() {
  return <>
    <div aria-hidden="true" class="mx-auto grid w-full max-w-[20rem] gap-1 text-sm text-ink-muted">
      <div class="flex items-center gap-1">
        <span class="size-2.5 shrink-0 rounded-full border-2 border-ink/50" />
        <span class="ask-mark flex h-6 flex-1 items-center justify-between rounded-[3px] px-1">
          {Array.from({ length: 12 }, (_, i) => <span key={i} class="h-3 w-0.5 rounded-full bg-ink/60" />)}
        </span>
      </div>
      <div class="flex justify-between pl-3.5"><span>{H.years.first}</span><span>{H.years.last}</span></div>
    </div>
  </>;
}

/** The interest in the accounts, split in two: the working capital's share is what is asked; the term loans' comes from their cards. */
function Interest() {
  return <Card title={H.interest.title} say={H.interest.say}>
    <Paper title={H.pl.title}>
      <Line label={H.pl.sales} w={5} />
      <Line label={H.pl.costs} w={4.25} />
      <Line label={H.interest.fin} w={2.5} rule />
      <div class="pl-5">
        <Line label={H.interest.wc} mark w={1.5} />
        <Line label={H.interest.tl} w={1.5} />
      </div>
    </Paper>
  </Card>;
}

/** A loan account statement, the five lines a card asks marked in turn; who borrows says which loans count. */
function LoanStatement({ borrower }: { borrower?: string }) {
  const L = H.loans, say = H.emis.say[borrower as keyof typeof H.emis.say] ?? H.emis.say.any;
  return <Card title={L.title} say={say}>
    <Paper title={L.paper} tilt={-0.8}>
      {([[L.amount, 3], [L.rate, 1.5], [L.taken, 2.25], [L.tenure, 1.5], [L.holiday, 1.5]] as const).map(([t, w], i) =>
        <Line key={t} label={t} mark n={i} w={w} />)}
    </Paper>
  </Card>;
}

/** The new loan's months: drawn, the holiday hatched (no principal), then the instalments to the last; under it, what
 * becomes of the holiday's interest (point 12: asked with the years, explained in the space below). */
function Holiday() {
  const R = H.holiday;
  return <Card title={R.title} say={<>{R.say}<span class="mt-2 block">{R.paid}</span><span class="mt-2 block">{R.added}</span></>}>
    <div aria-hidden="true" class="mx-auto grid w-full max-w-[20rem] gap-1 text-sm text-ink-muted">
      <div class="flex items-center gap-1 text-ink">
        <span class="size-2.5 shrink-0 rounded-full border-2 border-ink/50" />
        <span class="h-6 w-1/4 rounded-l-[3px] opacity-45" style={{ backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)' }} />
        <span class="ask-mark flex h-6 flex-1 items-center justify-between rounded-r-[3px] px-1">
          {Array.from({ length: 9 }, (_, i) => <span key={i} class="h-3 w-0.5 rounded-full bg-ink/60" />)}
        </span>
      </div>
      <div class="grid grid-cols-[auto_1fr_auto_1fr_auto] gap-1">
        <span>{R.drawn}</span><span class="text-center">{R.holiday}</span><span>{R.first}</span><span /><span>{R.last}</span>
      </div>
    </div>
  </Card>;
}

/** The years counted from the latest audited one: those audited, then the ones ahead (point 7). */
function Years() {
  const F = H.fy;
  return <Card title={F.title} say={F.say}>
    <div aria-hidden="true" class="mx-auto grid w-full max-w-[20rem] grid-cols-4 gap-1 text-center text-xs text-ink-muted">
      {[F.closed, F.closed, F.open, F.ahead].map((t, i) => <div key={i} class="grid gap-1">
        <span class={`h-8 rounded-[3px] ${i < 2 ? 'ask-mark' : i === 2 ? 'border-2 border-dashed border-ink/40' : 'bg-ink/10'}`} />
        <span>{t}</span>
      </div>)}
    </div>
  </Card>;
}

/** Three amounts side by side, the lowest marked: what sizing on the audited years gives (point 8). */
function Lowest() {
  const Z = H.sizing;
  return <Card title={Z.title} say={Z.say}>
    <div aria-hidden="true" class="mx-auto flex h-28 w-full max-w-[16rem] items-end justify-around gap-3 text-xs text-ink-muted">
      {([[Z.books, 55, true], [Z.security, 80, false], [Z.asked, 70, false]] as const).map(([t, h, low]) => <div key={t} class="grid flex-1 justify-items-center gap-1">
        <span class={`w-full rounded-t-[3px] ${low ? 'ask-mark' : 'bg-ink/15'}`} style={{ height: `${h}px` }} />
        <span class={low ? 'font-semibold text-ink' : ''}>{t}</span>
      </div>)}
    </div>
  </Card>;
}

export function AskHelp({ id, borrower }: { id: FactId; borrower?: string }) {
  switch (id) {
    case 'borrower': return <Borrowers />;
    case 'profit': return <Card say={H.profit}><Accounts marks={['pat', 'tax', 'depreciation', 'interest']} /></Card>;
    case 'books': return <Card say={H.books}><Accounts marks={['pbt', 'tax', 'depreciation', 'interest']} copy /></Card>;
    case 'growth': case 'ahead': return <Growth />;
    case 'amount': return <Share />;
    case 'rate': return <Card say={H.rate}><Letter mark="rate" /></Card>;
    case 'fy': return <Years />;
    case 'years': return <Holiday />;
    case 'sizing': return <Lowest />;
    case 'interest': return <Interest />;
    case 'emis': return <LoanStatement borrower={borrower} />;
    case 'repayment': return <Card title={H.repay.title} say={H.repay.say}><Span /></Card>;
    case 'depreciation': return <Card say={H.depreciation}><Accounts marks={['depreciation']} /></Card>;
  }
}
