/**
 * The scheme pages' workbench (WB2; /project-report/pmegp/, mudra/, pmfme/, odop/, msme-loan/, RuleWorkbench.astro): the
 * page's own worked case run live through the project report's engine, with three to five of the report's own answers on
 * the left and the scheme's answer on the right (the margin money, the Mudra level, the grant, the lowest DSCR), one bar
 * of the rule and the way into the report. The answers are the report's (site/src/report/carry.ts), so the button opens
 * the report on this very case with these very figures, and the two agree. Every figure is the engine's, cast as the
 * guide's page casts it; the rates come from engine/data/report.json through the engine alone.
 */
import { useMemo, useState } from 'preact/hooks';
import { projectReport, type Report } from '../../../engine/report';
import { castReport, castWithTotal } from '../../../engine/cast';
import { MUDRA_LEVELS } from '../../../engine/guide-schemes';
import { inr, lakhCrore } from '../../../engine/util';
import { parseAmount } from '../../../engine/parse';
import { inputOf, tarunAsked, tenureLine } from '../report/model';
import { CASES } from './report-cases';
import { overOf, withOver, queryOf, readOver, reportHref, sameAnswer, type BenchId, type FieldKey, type Over } from '../report/carry';
import { MoreOptions } from '../fields';
import { rs } from './calc-parts';
import { marginSum } from './Eq';
import { Bench, Controls, Slider, Typed, Choice, Headline, Figures, Sum, SlabBar, MeetBar, CapBar, Go, useSnap, useQuery } from './workbench';

type Snap = { key: string; set: Record<string, number | string> };
/** Each page's answers: the ones asked by default, the ones under More options, and the machinery slider's range. */
const PAGE: Record<BenchId, { ask: FieldKey[]; more: FieldKey[]; low: number; top: number }> = {
  pmegp: { ask: ['machinery', 'building', 'loan', 'category', 'area'], more: ['activity', 'rate', 'tenure'], low: 100000, top: 5000000 },
  mudra: { ask: ['machinery', 'loan', 'limit'], more: ['tarun', 'rate', 'tenure'], low: 25000, top: 2000000 },
  pmfme: { ask: ['machinery', 'building', 'loan'], more: ['rate', 'tenure'], low: 100000, top: 6000000 },
  odop: { ask: ['machinery', 'building', 'loan'], more: ['rate', 'tenure'], low: 100000, top: 6000000 },
  msme: { ask: ['machinery', 'building', 'loan'], more: ['rate', 'tenure'], low: 500000, top: 50000000 },
};
const LABEL: Partial<Record<FieldKey, string>> = { machinery: 'Plant and machinery', building: 'Building', rate: 'Interest rate', tenure: 'Total loan tenure (including moratorium)' };
const ratio = (n?: number) => (n === undefined ? 'Not counted' : n.toFixed(2));
const pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const amountOf = (v: string | undefined) => { const n = parseAmount(v ?? ''); return n !== undefined && n >= 0 ? n : undefined; };
/** The engine's first need, as a sentence. */
const said = (n: string) => `${n.replace(/^Mudra: /, '').replace(/^The term loan: /, 'The loan: ')}.`.replace(/\.\.$/, '.');

/** The report on these answers: the engine's own, exact for the ratios and cast as the page prints it for the rupees. */
function work(id: BenchId, o: Over): { exact: Report; printed: Report } | { need: string } {
  const r = projectReport(inputOf(withOver(CASES[id], o)));
  if ('needs' in r) return { need: said(r.needs[0]) };
  if ('blocked' in r) return { need: r.blocked };
  return { exact: r, printed: castReport(r) };
}

export default function SchemeBench({ id, who, rows, go, open }: { /** Figures to open on in place of the page’s own (the copy deck). */ open?: Over; id: BenchId; who: string; rows: Snap[]; go: { cta: string } }) {
  const p = PAGE[id], keys = [...p.ask, ...p.more];
  const start = useMemo(() => overOf(CASES[id], keys), [id]);
  const [o, setO] = useState<Over>({ ...start, ...open });
  const put = (k: FieldKey) => (v: string) => setO((x) => ({ ...x, [k]: v }));
  const query = queryOf(start, o), changed = query !== '';
  const r = useMemo(() => work(id, o), [id, query]);
  const base = useMemo(() => work(id, start), [id]);
  const row = rows.find((w) => Object.entries(w.set).every(([k, v]) => sameAnswer(k as FieldKey, String(v), o[k as FieldKey])));
  useSnap(row?.key, (set) => setO((x) => ({ ...x, ...Object.fromEntries(Object.entries(set).map(([k, v]) => [k, String(v)])) })));
  useQuery(query, (q) => setO((x) => ({ ...x, ...readOver(`?${q.toString()}`, keys) })));

  const m = amountOf(o.machinery);
  const amount = (k: FieldKey, label: string, hint?: string) => <Typed id={`sb-${k}`} label={label} value={o[k] ?? ''} set={put(k)} bad={amountOf(o[k]) === undefined && !(k === 'limit' && !o[k]?.trim())} hint={hint} blank={k === 'limit'} />;
  const limitHint = 'Leave it blank and the report calculates the limit from the sales.';
  const machinery = (
    <>
      <Slider id="sb-m" label={LABEL.machinery!} shown={m === undefined ? 'Not set' : rs(m)} spoken={m === undefined ? 'not set' : lakhCrore(m)} value={m ?? p.low} min={p.low} max={p.top} log
        set={(n) => put('machinery')(inr(Math.round(n / 10000) * 10000))} />
      <Typed id="sb-m-typed" label="Or type the amount" value={o.machinery ?? ''} set={put('machinery')} bad={m === undefined} />
    </>
  );
  const control = (k: FieldKey) => {
    switch (k) {
      case 'machinery': return machinery;
      case 'building': return amount('building', LABEL.building!);
      case 'loan': return amount('loan', id === 'pmegp' ? 'Loan sanctioned' : 'Term loan', id === 'pmegp' ? 'Before the margin money is set off.' : undefined);
      case 'limit': return amount('limit', 'Working-capital limit', limitHint);
      case 'rate': return <Typed id="sb-rate" label={LABEL.rate!} value={o.rate ?? ''} set={put('rate')} unit="% p.a." />;
      case 'tenure': return <Typed id="sb-tenure" label={LABEL.tenure!} value={o.tenure ?? ''} set={put('tenure')} unit="months" hint={tenureLine(withOver(CASES[id], o))} />;
      case 'category': return <Choice id="sb-cat" label="Applicant category" value={o.category ?? 'general'} set={put('category')} items={[['special', 'Special category'], ['general', 'General']]} hint="Special category: women, SC, ST, OBC, minorities, ex-servicemen, people with disability, and the North-East, hill and border areas." />;
      case 'area': return <Choice id="sb-area" label="Location of the unit" value={o.area ?? 'urban'} set={put('area')} items={[['rural', 'Rural area'], ['urban', 'Urban area']]} />;
      case 'activity': return <Choice id="sb-act" label="Activity" value={o.activity ?? 'manufacturing'} set={put('activity')} items={[['manufacturing', 'Manufacturing'], ['service', 'Service']]} />;
      case 'tarun': return tarunAsked(withOver(CASES[id], o)) ? <Choice id="sb-tarun" label="Has repaid a Tarun loan before" value={o.tarun ?? 'no'} set={put('tarun')} items={[['no', 'No'], ['yes', 'Yes']]} hint="Needed for Tarun Plus, above ₹10 lakh." /> : null;
      default: return null;
    }
  };

  return (
    <Bench>
      <Controls who={who} changed={changed} reset={() => setO(start)}>
        {p.ask.map((k) => <div key={k}>{control(k)}</div>)}
        <MoreOptions what={id === 'pmegp' ? 'the activity, the rate and the tenure' : 'the rate and the tenure'} class="mt-2">
          {p.more.map((k) => <div key={k}>{control(k)}</div>)}
        </MoreOptions>
      </Controls>

      <div aria-live="polite" class="min-w-0 lg:sticky lg:top-6">
        {'need' in r ? <p class="text-ink">{r.need}</p> : <>
          <Answer id={id} r={r} base={'need' in base ? undefined : base.exact} />
          <Go href={reportHref(id, query)} cta={go.cta} />
        </>}
      </div>
    </Bench>
  );
}

/** The engine's note, which the report prints with a sign, in words for the page. */
const inWords = (f: string) => f.replace(/ < ([\d.]+)%, the least the scheme asks\.$/, ', below the $1% the scheme asks for.');
/** What the scheme's rule did to this case, from the engine's notes that the reader's figures brought in. */
function Notes({ r, base }: { r: Report; base?: Report }) {
  const was = new Set(base?.scheme?.flags ?? []);
  const fresh = (r.scheme?.flags ?? []).filter((f) => !was.has(f) && !/is more than PMFME's most|more than the civil work/.test(f));
  return fresh.length ? <ul class="mt-4 space-y-1.5 text-sm text-ink">{fresh.map((f) => <li key={f}>{inWords(f)}</li>)}</ul> : null;
}

function Answer({ id, r: { exact, printed }, base }: { id: BenchId; r: { exact: Report; printed: Report }; base?: Report }) {
  const f = printed.finance, sc = exact.scheme, low = exact.lowest;
  const lowest: [string, string] = ['Lowest DSCR', low ? `${ratio(low.dscr)} in ${low.fy}` : 'Not counted'];
  const meet = (grant: string, own = 'Own contribution') => (
    <MeetBar label={`Means of finance for the ${rs(printed.projectCost)} project cost`} parts={[
      { name: own, value: f.promoter, shown: rs(f.promoter), tone: 'own' },
      ...(f.subsidy ? [{ name: grant, value: f.subsidy, shown: rs(f.subsidy), tone: 'gift' as const }] : []),
      ...(f.unsecured ? [{ name: 'Unsecured loans', value: f.unsecured, shown: rs(f.unsecured), tone: 'own' as const }] : []),
      { name: f.subsidy ? 'Loan after subsidy' : 'Term loan', value: f.termLoan, shown: rs(f.termLoan), tone: 'loan' },
      ...(f.wcLoan ? [{ name: 'Working-capital loan', value: f.wcLoan, shown: rs(f.wcLoan), tone: 'loan' as const }] : []),
    ]} />
  );

  if (id === 'pmegp' && sc) return <>
    <Headline label="PMEGP margin money" value={rs(f.subsidy)} tone="plain" badge={sc.cost > sc.ceiling ? `${pct(sc.ratePct)} of ${rs(sc.ceiling)}, PMEGP’s maximum` : `${pct(sc.ratePct)} of the ${rs(Math.round(sc.base))} eligible project cost`} />
    {meet('Margin money')}
    <Figures items={[['Loan after subsidy', rs(f.termLoan)], ['Own contribution', `${pct(f.promoterPct)} (at least ${pct(sc.ownMinPct)})`], lowest]} />
    <Notes r={exact} base={base} />
    <Sum {...marginSum(sc)} />
  </>;

  if (id === 'mudra' && exact.mudra) {
    const mu = exact.mudra, levels = [{ upTo: 0 }, ...MUDRA_LEVELS], k = MUDRA_LEVELS.findIndex((v) => v.id === mu.level.id);
    const lo = levels[k].upTo, within = (mu.total - lo) / (MUDRA_LEVELS[k].upTo - lo);
    return <>
      <Headline label="Mudra level" value={mu.level.label} tone="plain" badge={`${rs(mu.total)}, up to ${lakhCrore(mu.level.upTo, { about: false })}`} />
      <SlabBar label="Mudra’s levels, by the term loan and the limit together" slabs={MUDRA_LEVELS.map((v) => ({ top: short(v.upTo), rate: v.label }))} at={{ slab: k, within }} />
      <Figures items={[['Working-capital limit', rs(printed.wcLimit)], ['Margin money', `${rs(f.promoter)} (${pct(f.promoterPct)})`], lowest]} />
      <Sum name="Mudra loan" op="+" terms={[`term loan ${rs(exact.loanTerms.amount as number)}`, `limit ${rs(printed.wcLimit)}`]} result={rs(mu.total)} />
    </>;
  }

  if ((id === 'pmfme' || id === 'odop') && sc?.civil) {
    // Whole rupees throughout, as the page's summary prints them: the two parts are cast to the rupee so the sum adds up as printed.
    const c = sc.civil, over = c.building > c.allowed + 0.005, cost = castWithTotal([c.machinery, c.allowed]), before = rs(Math.round(sc.worked ?? 0));
    return <>
      <Headline label="PMFME grant" value={rs(f.subsidy)} tone="plain" badge={sc.capped ? `At the ${rs(sc.ceiling)} cap` : `${pct(sc.ratePct)} of the ${rs(cost.total)} eligible project cost`} />
      {id === 'pmfme'
        ? <CapBar label={`${pct(sc.ratePct)} of the eligible project cost, against the cap`} worked={sc.worked ?? f.subsidy} cap={sc.ceiling} capText={`Cap ${rs(sc.ceiling)}`}
            paidText={`Paid ${rs(f.subsidy)}`} cutText={`${before} before the cap`} />
        : <CapBar label='The building against the maximum PMFME allows' worked={c.building} cap={c.most} capText={`Maximum ${rs(Math.round(c.most))}`}
            paidText={`Eligible building cost ${rs(cost.parts[1])}`} cutText={`${rs(c.building)} entered`} />}
      <Figures items={[['Eligible project cost', rs(cost.total)], ['Loan after subsidy', rs(f.termLoan)], lowest]} />
      <Notes r={exact} base={base} />
      <Sum name="Eligible project cost" op="+" terms={[`machinery ${rs(cost.parts[0])}`, `${over ? 'eligible building cost' : 'building'} ${rs(cost.parts[1])}`]} result={rs(cost.total)} />
      <Sum name="Grant" op="×" terms={[pct(sc.ratePct), rs(cost.total)]} result={sc.capped ? `${before}, capped at ${rs(sc.ceiling)}` : rs(Math.round(sc.subsidy))} />
    </>;
  }

  return <>
    <Headline label="Lowest DSCR" value={ratio(low?.dscr)} tone={exact.cashShort ? 'bad' : 'plain'} badge={exact.cashShort ? `Cash runs short in ${exact.cashShort.first}` : low ? `In ${low.fy}, the lowest year` : 'No year counted'} />
    {meet('', 'Partners')}
    <Figures items={[['Project cost', rs(printed.projectCost)], ['Monthly instalment', rs(printed.firstInstalment)], ['Average DSCR', ratio(exact.average)]]} />
    <Sum name="Partners’ share" op="÷" terms={[rs(f.promoter), rs(f.total)]} result={pct(f.promoterPct)} />
  </>;
}

const short = (n: number) => lakhCrore(n, { about: false }).replace('₹', '').replace(' lakh', ' L').replace(' crore', ' Cr');
