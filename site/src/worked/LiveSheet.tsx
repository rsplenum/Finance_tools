/**
 * Self-writing A4 Business Information Sheet (desktop right panel & mobile drawer).
 *
 * Follows exact A4 typographic discipline: borderless KPI strip, unified 4-column Cost & Means of
 * Finance side-by-side table (stacking cleanly on mobile), borderless 2-column Operations & Ratios
 * grid, and 2-column numbered Assumptions footer — with inline in-situ editing on every field, KPI,
 * ratio benchmark, and assumption, and progressive disclosure (no pre-drawn empty boxes/space).
 *
 * All figures come strictly from the caller's deterministic `engine/` via props (CLAUDE.md rule 12).
 */
import type { ComponentChildren } from 'preact';
import { fractionOf } from '../doc/doc';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PRO_TAG, useFitsScreen, yearsIn } from '../fields';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { CHANGED } from './Rail';
import { Sheet } from './Sheet';
import { still } from '../still';
import type { ReviewChapter } from './Review';
import { PaperPages, usePaperPeek, type SheetPaper } from './PaperPages';

export interface SheetKpi {
  id: string;
  label: string;
  value?: string;
  sub?: string;
  tone?: 'good' | 'bad' | 'warn';
  inline?: (done: () => void) => ComponentChildren;
}

export interface SheetFinRow {
  key: string;
  label: string;
  sup?: string;
  amount: string;
  /** A line beside the sum, not in it (under the means of finance: what the promoters' contribution holds): set muted. */
  memo?: boolean;
  inline?: (done: () => void) => ComponentChildren;
}

export interface SheetFinPair {
  leftTitle: string;
  leftUnit?: string;
  leftRows: SheetFinRow[];
  leftTotal: { label: string; amount: string };
  rightTitle: string;
  rightUnit?: string;
  rightRows: SheetFinRow[];
  rightTotal: { label: string; amount: string };
}

export interface SheetRatioRow {
  id: string;
  label: string;
  /** The whole reading in one string, for a tool that gives no parts. */
  value: string;
  /** REV47: the figure alone ("1.65"), then its year or span ("in 2027-28") and its benchmark ("(1.10+)"), set apart. */
  figure?: string;
  meta?: string;
  bench?: string;
  alert?: boolean;
  inline?: (done: () => void) => ComponentChildren;
}

export interface SheetSection extends ReviewChapter {
  pairWithNext?: boolean;
  stopId?: string;
}

/** GLANCE2 (ledger UX-61.2): the verdict, written under the line in At a glance once the case is complete; the centre then
 *  holds only the ways to change it. Every figure is the engine's, worded by the tool. */
export interface SheetVerdict {
  /** What is judged, said small over the verdict ("Repayment capacity"). */
  ask: string;
  /** The verdict in a few words ("Does not work yet", "Works"). */
  word: string;
  /** Left out where nothing is judged pass or fail (the estimate's cost): the word stands in ink, with no mark. */
  tone?: 'good' | 'warn' | 'bad';
  /** The answer's figure: the most it can borrow, or the tool's own answer. */
  most?: { label: string; value: string };
  /** What was asked, under the figure ("You asked ₹20 lakh"). */
  asked?: string;
  /** What to keep ready, said once under the figure ("Keep ₹73,333 ready for interest before your first sale"). */
  note?: string;
  /** What stops it, each in a few words: the levels it misses. */
  stops?: string[];
  testid?: string;
}

export interface SheetFindings {
  verdict?: SheetVerdict;
  kpis?: SheetKpi[];
  /** Optional engine visual part (kept compact for non-table tools). */
  glance?: ComponentChildren;
  takeaways?: string[];
  ratios?: SheetRatioRow[];
  ratiosTitle?: string;
}

export interface LiveSheetProps {
  chapters: SheetSection[];
  at: number;
  onGo: (i: number) => void;
  title?: string;
  untitled: string;
  titleInline?: (done: () => void) => ComponentChildren;
  subtitle?: string;
  subtitleInline?: (done: () => void) => ComponentChildren;
  /** The tool's own head over its steps and findings (the report's "Operations, facility and viability"); none when its steps are the heads (REV46). */
  section?: string;
  preparedText?: string;
  /** PR-22: one plain warning under the title while the case is still being asked (the costs exceed the sales); once the
   * verdict is written it says the whole of it, far down the sheet, so only `alertBrief` stays here. `alertBad` in red, else amber. */
  alert?: string; alertBad?: boolean; alertBrief?: string;
  label: string;
  tid: (id: string) => string;
  left: number;
  leftTid: string;
  sheet: string;
  endWord: string;
  all?: boolean;
  counted?: boolean;
  kpis?: SheetKpi[];
  /** WS1, WS2: the paper itself, its chapters and pages shown last once the answer is in, with a way to open it. */
  paper?: SheetPaper & { head: string };
  /** REV47: the returns and worth under the five figures (project and promoters' IRR, NPV). */
  returns?: { id: string; label: string; value: string; sub?: string }[];
  sideTables?: SheetFinPair;
  findings?: SheetFindings;
  phoneBarSlot?: (bar: ComponentChildren) => ComponentChildren;
  hidePhoneBar?: boolean;
  inSheet?: boolean;
}

const SAY = {
  of: (i: number, n: number) => `Step ${i} of ${n}`,
  assumed: PRO_TAG.assumed,
  yours: PRO_TAG.mine,
};

/** Marks values that changed on this render so the sheet writes smoothly (never on first paint). */
function useFreshMap(signatureMap: Map<string, string>) {
  const prev = useRef<Map<string, string>>();
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());

  const keyString = [...signatureMap.entries()].map(([k, v]) => `${k}=${v}`).join('|');
  useEffect(() => {
    const next = new Map(signatureMap);
    if (!prev.current) {
      prev.current = next;
      return;
    }
    const changed = new Set<string>();
    for (const [k, v] of next) {
      if (prev.current.get(k) !== v) changed.add(k);
    }
    prev.current = next;
    setFresh(changed);
    if (!changed.size) return;
    const t = setTimeout(() => setFresh(new Set()), 650);
    return () => clearTimeout(t);
  }, [keyString]);

  return fresh;
}

/** Progressive word-by-word self-writing text reveal when `active` flips on (never under reduced motion). */
function WordWrite({ text, active }: { text: string; active: boolean }) {
  const [shown, setShown] = useState(text);
  const timer = useRef<number>();
  useEffect(() => {
    window.clearInterval(timer.current);
    if (!active || !text || still()) {
      setShown(text);
      return;
    }
    const tokens = text.split(/(\s+)/);
    if (tokens.length <= 1 && text.length <= 10) {
      setShown(text);
      return;
    }
    let idx = 1;
    setShown(tokens[0] ?? '');
    const stepMs = Math.max(24, Math.min(55, Math.floor(420 / Math.max(1, tokens.length))));
    timer.current = window.setInterval(() => {
      idx += 2;
      if (idx >= tokens.length) {
        setShown(text);
        window.clearInterval(timer.current);
      } else {
        setShown(tokens.slice(0, idx).join(''));
      }
    }, stepMs);
    return () => window.clearInterval(timer.current);
  }, [text, active]);
  const writing = active && shown.length < text.length;
  return (
    <>
      <span>{shown}</span>
      {writing && <span class="ls-word-caret" aria-hidden="true" />}
    </>
  );
}

function FinRow({ row, isEditing, onToggle }: { row: SheetFinRow; isEditing: boolean; onToggle: () => void }) {
  const label = <>{row.label}{row.sup && <sup>{row.sup}</sup>}</>;
  return (
    <div role="listitem" class={`ls-row ${row.memo ? 'is-memo' : ''}`}>
      {row.inline ? (
        <button type="button" data-case-entry="" data-k={row.key} class={`ls-row-btn ${isEditing ? 'is-editing' : ''}`} aria-expanded={isEditing} onClick={onToggle}>
          <span class="ls-row-label">{label}</span>
          <span class="ls-row-val num">{row.amount}</span>
        </button>
      ) : (
        <>
          <span class="ls-row-label">{label}</span>
          <span class="ls-row-val num">{row.amount}</span>
        </>
      )}
    </div>
  );
}

/** REV47: the cost of the project and the means of finance side by side, each its own column of rows, their totals on one
 *  line at the foot; one column under the other on a narrow sheet. One markup at every width. */
function SideTables({
  pair,
  editing,
  setEditing,
}: {
  pair: SheetFinPair;
  editing: string | null;
  setEditing: (k: string | null) => void;
}) {
  const activeSideRow =
    pair.leftRows.find((r) => `fin:${r.key}` === editing) ??
    pair.rightRows.find((r) => `fin:${r.key}` === editing);
  const cols = [
    { title: pair.leftTitle, unit: pair.leftUnit ?? 'Amount (₹)', rows: pair.leftRows, total: pair.leftTotal },
    { title: pair.rightTitle, unit: pair.rightUnit ?? 'Amount (₹)', rows: pair.rightRows, total: pair.rightTotal },
  ];
  return (
    <section class="ls-sec-block" aria-label={`${pair.leftTitle} and ${pair.rightTitle}`}>
      <div class="ls-fin-grid">
        {cols.map((c) => {
          const row = (r: SheetFinRow) => (
            <FinRow key={r.key} row={r} isEditing={editing === `fin:${r.key}`}
              onToggle={() => setEditing(editing === `fin:${r.key}` ? null : `fin:${r.key}`)} />
          );
          const memo = c.rows.filter((r) => r.memo);
          return (
            <div key={c.title} class="ls-fin-col">
              <h3 class="ls-col-head"><span>{c.title}</span><span class="ls-col-unit">{c.unit}</span></h3>
              <div role="list" class="ls-fin-rows ls-guides">{c.rows.filter((r) => !r.memo).map(row)}</div>
              <div class="ls-fin-total"><span>{c.total.label}</span><span class="num">{c.total.amount}</span></div>
              <div role="list" class="ls-fin-memo">{memo.map(row)}</div>
            </div>
          );
        })}
      </div>
      {activeSideRow?.inline && (
        <div class="ls-inline-edit" data-testid={`inline-${activeSideRow.key}`} onClick={(e) => e.stopPropagation()}>
          {activeSideRow.inline(() => setEditing(null))}
        </div>
      )}
    </section>
  );
}

/** REV47: "Print A4" prints the sheet alone, whatever the page around it shows at the paper's width; the mark comes off after. */
function printGlance() {
  const root = document.documentElement;
  root.dataset.printGlance = '';
  const holds: HTMLElement[] = [];
  for (const sheet of document.querySelectorAll('aside.ls-shell[data-glance]')) for (let el = sheet.parentElement; el && el !== root; el = el.parentElement) { el.dataset.holdsGlance = ''; holds.push(el); }
  const done = () => { delete root.dataset.printGlance; for (const el of holds) delete el.dataset.holdsGlance; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

/** REV47: a ratio written with "÷" set as a stacked fraction, its qualifier beside it; read aloud as "divided by". */
export function RatioLabel({ label }: { label: string }) {
  const f = fractionOf(label);
  if (!f) return <>{label}</>;
  const { top, den: under, note } = f;
  const den = under.charAt(0).toUpperCase() + under.slice(1);
  return (
    <span class="ls-frac-wrap">
      <span class="sr-only">{`${top} divided by ${under}${note ? ` ${note}` : ''}`}</span>
      <span class="ls-frac" aria-hidden="true">
        <span class="ls-frac-num">{top}</span>
        <span class="ls-frac-den">{den}</span>
      </span>
      {note && <span class="ls-frac-note" aria-hidden="true">{note}</span>}
    </span>
  );
}

function SheetRows({
  ch,
  fresh,
  onCloseThen,
  editing,
  setEditing,
  atEnd = false,
}: {
  ch: SheetSection;
  fresh: Set<string>;
  onCloseThen: (fn: () => void) => void;
  editing: string | null;
  setEditing: (key: string | null) => void;
  atEnd?: boolean;
}) {
  const hasLines = ch.lines.length > 0;
  if (!hasLines && !ch.sums) return null;
  return (
    <div key="rows" class="ls-ops-list">
      {hasLines && (
        <div role="list" class="ls-lines">
          {ch.lines.map((l) => {
            const valText = l.value ?? l.text;
            const isFresh = fresh.has(`line:${l.key}`);
            const rowId = `line:${ch.id}:${l.key}`;
            const isEditing = editing === rowId;
            return (
              <div key={l.key} role="listitem" class="ls-ops-item-wrap" data-editing={isEditing ? 'true' : undefined}>
                <button
                  type="button"
                  data-case-entry=""
                  data-k={l.key}
                  data-fresh={isFresh ? '' : undefined}
                  aria-expanded={l.inline ? isEditing : undefined}
                  onClick={() => {
                    if (l.inline) setEditing(isEditing ? null : rowId);
                    else onCloseThen(l.go);
                  }}
                  class={`ls-ops-item ${l.limit ? 'is-off' : ''} ${isEditing ? 'is-editing' : ''}`}
                >
                  <span class="ls-ops-item-row">
                    <span class="ls-ops-item-label">
                      {l.label}
                      {l.yours && <span class="ls-yours-badge"> · {SAY.yours}</span>}
                      {/* REV47: at the end the line's detail rides beside its label ("3,000 a month at ₹220"). */}
                      {atEnd && l.sub && <span class="ls-ops-item-sub">{l.sub}</span>}
                    </span>
                    <span class={`ls-ops-item-val ${isFresh ? 'ls-fresh' : ''}`}>
                      <WordWrite text={valText || '—'} active={isFresh} />
                    </span>
                  </span>
                  {!atEnd && l.sub && <span class="ls-ops-item-sub">{l.sub}</span>}
                  {l.limit && <span class="ls-row-warn">{l.limit}</span>}
                  {l.note && !l.limit && (
                    <span class={`ls-row-warn ${l.note.quiet ? 'is-note' : ''}`} data-testid={l.note.testid}>
                      {l.note.text}
                    </span>
                  )}
                  {l.was !== undefined && (
                    <span data-testid="case-changed" class="ls-row-changed" title={CHANGED.was(l.was)}>
                      {CHANGED.mark}<span class="sr-only">. {CHANGED.was(l.was)}</span>
                    </span>
                  )}
                </button>
                {isEditing && l.inline && (
                  <div class="ls-inline-edit" data-testid={`inline-${l.key}`} onClick={(e) => e.stopPropagation()}>
                    {l.inline(() => setEditing(null))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {ch.sums && <div key="sums" class="ls-sums">{ch.sums}</div>}
    </div>
  );
}

export function PhoneCaseBar({
  chapters,
  at,
  left,
  leftTid,
  endWord,
  onOpen,
  verdict,
}: {
  chapters: SheetSection[];
  at: number;
  left: number;
  leftTid: string;
  endWord: string;
  onOpen: () => void;
  /** GLANCE2: at the end the bar carries the verdict; the sheet it opens says why. */
  verdict?: SheetVerdict;
}) {
  const n = chapters.length;
  const cur = chapters[at] ?? chapters[0];
  const stepName = cur?.name ?? '';
  const count = left ? questionsLeft(left) : ALL_ANSWERED;
  const activeKey = cur?.key;

  return (
    <div class="ls-phone-bar lg:hidden">
      <button
        type="button"
        data-case-bar
        data-testid={`${leftTid}-bar`}
        onClick={onOpen}
        class="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm"
      >
        {verdict && !left ? (
          <span class="min-w-0 leading-snug">
            <span class="ls-bar-verdict font-semibold" data-tone={verdict.tone} data-verdict-head="">{verdict.word}</span>
            {verdict.most && <span class="text-ink-muted num"> · {verdict.most.value}</span>}
          </span>
        ) : <span class="min-w-0 leading-snug">
          {/* UX-44.2: one count in the bar, the sheet's questions left; the step goes by its name. */}
          <span class="sr-only">{SAY.of(at + 1, n)}: </span>
          <span class="font-semibold text-ink">{stepName}</span>
          {activeKey && <span class="text-ink-muted"> · {activeKey}</span>}
        </span>}
        <span data-case-left={!left ? undefined : ''} class="shrink-0 rounded-full bg-ink/6 px-3 py-1.5 font-medium text-ink">
          {left ? `${count} · View sheet` : verdict || endWord === stepName ? 'At a glance' : `${endWord} · At a glance`}
        </span>
      </button>
    </div>
  );
}

/** The sheet's title once the findings are in: the case, no longer "so far" (walk-and-space, Rahul's repeat 7). */
export const CASE_DONE = 'Your case';

export function LiveSheet(p: LiveSheetProps) {
  const [open, setOpen] = useState(false);
  const peek = usePaperPeek(p.paper);
  const [editing, setEditing] = useState<string | null>(null);
  const [ref, fits] = useFitsScreen<HTMLElement>();

  useEffect(() => {
    const m = matchMedia('(min-width: 64rem)');
    const shut = () => { if (m.matches) setOpen(false); };
    m.addEventListener('change', shut);
    return () => m.removeEventListener('change', shut);
  }, []);

  const extra = (ch: SheetSection) => ch.lines.filter((l) => l.limit && !(p.counted || l.counted)).length;
  const leftOf = (ch: SheetSection) => (ch.done ? 0 : ch.left) + extra(ch);
  const totalLeft = p.left + p.chapters.reduce((k, ch) => k + extra(ch), 0);
  const countText = totalLeft ? questionsLeft(totalLeft) : ALL_ANSWERED;
  const atEnd = !!p.all;

  const sigMap = new Map<string, string>();
  // A tool puts its ₹ or % before a figure the reader may have typed with one: on every tool's sheet each mark is said once
  // ("₹₹10 lakh", PR #505).
  const once = (v?: string) => v?.replace(/₹(\s*₹)+/g, '₹').replace(/%(\s*%)+/g, '%');
  const activeKpis = ((atEnd && p.findings?.kpis?.length ? p.findings.kpis : p.kpis) ?? []).map((k) => ({ ...k, value: once(k.value) }));
  for (const k of activeKpis) if (k.value) sigMap.set(`kpi:${k.id}`, k.value);
  for (const ch of p.chapters) {
    for (const l of ch.lines) {
      const val = l.value ?? l.text;
      if (val) sigMap.set(`line:${l.key}`, val);
    }
  }
  const fresh = useFreshMap(sigMap);

  const closeThen = (fn: () => void) => {
    if (!open) { fn(); return; }
    setOpen(false);
    requestAnimationFrame(() => fn());
  };

  const allAssumptions: Array<{
    id: string;
    what: string;
    shown: string;
    go?: (e: Event) => void;
    inline?: (done: () => void) => ComponentChildren;
  }> = [];
  p.chapters.forEach((ch) => {
    for (const a of ch.assumed ?? []) {
      allAssumptions.push({ id: `${ch.id}:${a.id}`, what: a.what, shown: a.shown, go: a.go, inline: a.inline });
    }
  });

  // UX-44.1: before the end the sheet is its own outline, every head from the first paint with empty lines under the
  // heads not yet answered, filling in as the walk goes; at the end only the heads that hold something stay.
  // UX-59.1 (say it once, UX-46): the sheet's title names the case, so no figure or line says it again under it; a head
  // whose only line repeats it is not drawn once answered (the steps above still lead back to it).
  const norm = (v?: string) => (v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  const said = norm(p.title);
  const sansTitle = (ch: SheetSection): SheetSection => (said && ch.lines.some((l) => norm(l.value ?? l.text) === said)
    ? { ...ch, lines: ch.lines.filter((l) => norm(l.value ?? l.text) !== said) } : ch);
  const told = (ch: SheetSection) => said !== '' && ch.lines.length > 0 && !ch.sums && ch.lines.every((l) => norm(l.value ?? l.text) === said) && leftOf(ch) === 0;
  const activeChapters = (atEnd
    ? p.chapters.filter((ch) => !ch.stop && (ch.lines.length > 0 || Boolean(ch.sums)))
    : p.chapters).filter((ch) => !told(ch)).map(sansTitle);

  const visibleKpis = activeKpis.filter((k) => {
    const val = k.value?.trim();
    return Boolean(val) && val !== '—' && val !== '₹—' && norm(val) !== said;
  });
  const title = p.title?.trim();
  const activeKpiInline = visibleKpis.find((k) => editing === `kpi:${k.id}`)?.inline;
  const ratioList = p.findings?.ratios ?? [];
  const hasRightOpsCol = ratioList.length > 0 || (p.findings?.takeaways?.length ?? 0) > 0;
  const hasOpsBlock = activeChapters.length > 0 || hasRightOpsCol;
  const hasAnyContent = Boolean(title) || visibleKpis.length > 0 || Boolean(p.sideTables) || hasOpsBlock;
  const showAssumptions = (atEnd || (totalLeft === 0 && hasAnyContent)) && allAssumptions.length > 0;

  const renderOpsChapters = (inSheet = false) => (
    <nav aria-label={p.label} data-steps>
      {/* Each head says its own count ("3 left"): kept as Antigravity drew it (Rahul, 12-12-2026); the "say it once" check lets it be. */}
      {/* REV47: at the end the heads step back (each line still opens its step); before it they are the outline. */}
      {/* UXR1 B7: where the step list stands on the left (from 1200 px), the rail holds only what was answered, growing with
          each answer; an empty head is not drawn twice. Narrower, the rail is the step list, so every head stays. */}
      {!inSheet && !atEnd && activeChapters.every((ch) => ch.lines.length === 0 && !ch.sums) && (
        <p class="ls-empty-note" data-testid={`${p.leftTid}-empty`}>Your answers will show here.</p>
      )}
      <ol class="ls-chapters-clean ls-guides" data-repeat-ok data-final={atEnd ? 'true' : undefined}>
        {activeChapters.map((ch) => {
          const i = p.chapters.findIndex((c) => c.id === ch.id);
          // UX-59.1: a head whose one line is named as the head ("Who repays", "Who repays") says its answer on the head.
          const sole = ch.lines.length === 1 && !ch.sums && norm(ch.lines[0].label) === norm(ch.name) ? (ch.lines[0].value ?? ch.lines[0].text) : undefined;
          const isHere = i === p.at;
          const chLeft = leftOf(ch);
          const showKey = ch.key && (sole !== undefined || !ch.lines.some((l) => (l.value ?? l.text) === ch.key));
          return (
            <li
              key={ch.id}
              data-sec={ch.id}
              data-stop={ch.stopId ?? ch.id}
              data-here={isHere ? 'true' : undefined}
              data-empty={!inSheet && ch.lines.length === 0 && !ch.sums ? 'true' : undefined}
              class="ls-ch-clean"
            >
              <button
                type="button"
                data-testid={inSheet ? 'case-list-head' : p.tid(ch.id)}
                aria-current={isHere ? 'step' : undefined}
                onClick={() => closeThen(() => p.onGo(i))}
                class="ls-ch-head"
              >
                <span class="ls-ops-subhead">{ch.name}</span>
                <span data-testid={`${p.tid(ch.id)}-left`} class="ls-ch-state">
                  {chLeft > 0 ? `${chLeft} left` : sole ?? (showKey ? ch.key : '')}
                </span>
              </button>
              {sole !== undefined ? null : ch.lines.length === 0 && !ch.sums ? (
                <span class="review-ruled" aria-hidden="true"><span /><span /></span>
              ) : <SheetRows
                ch={ch}
                fresh={fresh}
                onCloseThen={closeThen}
                editing={editing}
                setEditing={setEditing}
                atEnd={atEnd}
              />}
            </li>
          );
        })}
      </ol>
    </nav>
  );

  const renderDocument = (inSheet: boolean) => {
    const hasFindings = atEnd && !!p.findings;
    // WS1 (UX-53.4): the key figures and the returns, one block; on top while the case is asked, after the collected
    // sections once the answer is in (the spec: what was collected, then At a glance, then the pages).
    const keyFigures = (
      <>
        {visibleKpis.length > 0 && (
          <section class="ls-sec-block" aria-label="Key figures">
            <dl class="ls-kpi-band" data-count={Math.min(5, visibleKpis.length)}>
              {visibleKpis.map((k) => {
                const kFresh = fresh.has(`kpi:${k.id}`);
                const isEditing = editing === `kpi:${k.id}`;
                return (
                  <div key={k.id} class="ls-kpi-item">
                    <dt class="ls-kpi-label">{k.label}</dt>
                    <dd data-tone={k.tone} class={`ls-kpi-val num ${kFresh ? 'ls-fresh' : ''}`}>
                      {k.inline ? (
                        <button
                          type="button"
                          class={`ls-inline-trigger ${isEditing ? 'is-editing' : ''}`}
                          aria-expanded={isEditing}
                          onClick={() => setEditing(isEditing ? null : `kpi:${k.id}`)}
                        >
                          <WordWrite text={k.value ?? ''} active={kFresh} />
                        </button>
                      ) : (
                        <WordWrite text={k.value ?? ''} active={kFresh} />
                      )}
                    </dd>
                    {k.sub && <dd class="ls-kpi-sub num">{k.sub}</dd>}
                  </div>
                );
              })}
            </dl>
            {activeKpiInline && (
              <div class="ls-inline-edit" data-testid="inline-kpi" onClick={(e) => e.stopPropagation()}>
                {activeKpiInline(() => setEditing(null))}
              </div>
            )}
          </section>
        )}

        {/* REV47: the returns and worth, right under the five figures, never down among the ratios. */}
        {p.returns && p.returns.length > 0 && (
          <section class="ls-sec-block ls-returns" aria-label="Returns and worth">
            <dl class="ls-returns-band">
              {p.returns.map((r) => (
                <div key={r.id} class="ls-ret-item" data-id={r.id}>
                  <dt class="ls-ret-label">{r.label}</dt>
                  <dd class="ls-ret-val num">{once(r.value)}</dd>
                  {r.sub && <dd class="ls-ret-sub">{r.sub}</dd>}
                </div>
              ))}
            </dl>
          </section>
        )}
      </>
    );
    // GLANCE2 (ledger UX-61.2, again UX-46.1, UX-53.4): once the case is complete a line is drawn under what was collected
    // and our findings are written below it: the verdict, the most it can borrow, what stops it, then the figures and the
    // ratios against their levels. The centre then holds only the ways to change it.
    const v = hasFindings ? p.findings?.verdict : undefined;
    const verdictBlock = v && (
      <section class="ls-verdict" data-tone={v.tone} aria-label={v.ask} data-testid={v.testid ?? `${p.leftTid}-verdict`}>
        <p class="ls-verdict-ask">{v.ask}</p>
        <p class="ls-verdict-word" data-verdict-head="">
          {v.tone && <span class="ls-verdict-mark" aria-hidden="true">{v.tone === 'good' ? '✓' : v.tone === 'bad' ? '×' : '•'}</span>}
          {v.word}
        </p>
        {v.most && (
          <p class="ls-verdict-most">
            <span class="ls-verdict-label">{v.most.label}</span>
            <span class="ls-verdict-fig num">{once(v.most.value)}</span>
            {v.asked && <span class="ls-verdict-asked num">{once(v.asked)}</span>}
          </p>
        )}
        {!v.most && v.asked && <p class="ls-verdict-asked num">{once(v.asked)}</p>}
        {v.note && <p class="ls-verdict-note">{yearsIn(v.note)}</p>}
        {v.stops && v.stops.length > 0 && (
          <div class="ls-verdict-stops">
            <h4 class="ls-verdict-stops-head">What stops it</h4>
            <ul>{v.stops.map((t, i) => <li key={i}>{yearsIn(t)}</li>)}</ul>
          </div>
        )}
      </section>
    );
    const findingsLine = hasFindings && (
      <div class="ls-findings-line" data-testid={`${p.leftTid}-line`}>
        <h3 class="ls-findings-head">Our findings</h3>
      </div>
    );
    return (
      <div class="ls-doc">
        {/* Stage 1: Header */}
        <header class="ls-header">
          <div class="ls-kicker-row">
            <span class="ls-kicker">
              <span class="ls-kicker-dot" aria-hidden="true" />
              {/* REV46: one name on every tool, the desk's panel, the phone's drop-down and the paper's first pages alike. */}
              At a glance
            </span>
            <div class="ls-meta-actions">
              {!inSheet && (
                <>
                  <span class="sr-only"> {SAY.of(p.at + 1, p.chapters.length)}. </span>
                  <span id={p.leftTid} data-testid={p.leftTid} data-case-left class="ls-kicker-right num">
                    {p.preparedText ? `${p.preparedText} · ${countText}` : countText}
                  </span>
                </>
              )}
              {hasFindings && !inSheet && (
                <button type="button" class="ls-print-btn" onClick={printGlance}>
                  Print A4
                </button>
              )}
            </div>
          </div>

          <h2 class={`ls-title ${title ? '' : 'is-untitled'}`}>
            {p.titleInline ? (
              <button
                type="button"
                class="ls-inline-trigger"
                aria-expanded={editing === 'header:title'}
                onClick={() => setEditing(editing === 'header:title' ? null : 'header:title')}
              >
                {title || p.untitled}
              </button>
            ) : (
              <span>{title || p.untitled}</span>
            )}
          </h2>
          {editing === 'header:title' && p.titleInline && (
            <div class="ls-inline-edit" data-testid="inline-title" onClick={(e) => e.stopPropagation()}>
              {p.titleInline(() => setEditing(null))}
            </div>
          )}

          {p.subtitle && (
            <p class="ls-subtitle">
              {p.subtitleInline ? (
                <button
                  type="button"
                  class="ls-inline-trigger"
                  aria-expanded={editing === 'header:sub'}
                  onClick={() => setEditing(editing === 'header:sub' ? null : 'header:sub')}
                >
                  {p.subtitle}
                </button>
              ) : p.subtitle}
            </p>
          )}
          {editing === 'header:sub' && p.subtitleInline && (
            <div class="ls-inline-edit" data-testid="inline-subtitle" onClick={(e) => e.stopPropagation()}>
              {p.subtitleInline(() => setEditing(null))}
            </div>
          )}

          <div class="ls-rule-strong" aria-hidden="true" />
        </header>
        {(hasFindings ? p.alertBrief : p.alert) && <p class="ls-alert" data-bad={p.alertBad ? '' : undefined} data-testid={`${p.leftTid}-alert${inSheet ? '-sheet' : ''}`}>{yearsIn((hasFindings ? p.alertBrief : p.alert) as string)}</p>}

        {/* Stage 2: the key figures while the questions are asked; at the end they follow what was collected (WS1). */}
        {!hasFindings && keyFigures}

        {/* Stage 3: Side-by-Side Cost of Project & Means of Finance */}
        {p.sideTables && (
          <SideTables pair={p.sideTables} editing={editing} setEditing={setEditing} />
        )}

        {/* Stage 4: Operations, Facility & Viability (2-Col Borderless) */}
        {hasOpsBlock ? (
          <>
          <section
            class="ls-sec-block"
            data-testid={hasFindings ? `${p.leftTid}-findings` : undefined}
            aria-label={p.section ?? p.label}
          >
            {p.section && <div class="ls-section-head-wrap">
              <h3 class="ls-section-title">{p.section}</h3>
              <div class="ls-rule-mid" />
            </div>}

            {activeChapters.length > 0 && renderOpsChapters(inSheet)}
          </section>

          {findingsLine}
          {verdictBlock}
          {hasFindings && p.findings?.glance && (
            <div class="ls-glance-embed">{p.findings.glance}</div>
          )}
          {hasFindings && keyFigures}

          {/* REV47: the key ratios, a section of their own across the sheet: each one line, its figure, then its year and benchmark. */}
          {hasRightOpsCol && (
            <section class="ls-sec-block" aria-label={p.findings?.ratiosTitle ?? 'Key ratios'}>
              <div class="ls-section-head-wrap">
                <h3 class="ls-section-title">{p.findings?.ratiosTitle ?? 'Key ratios'}</h3>
                <div class="ls-rule-mid" />
              </div>
              {ratioList.length > 0 && (
                <div class="ls-ratio-list ls-guides" role="list">
                  {ratioList.map((r) => {
                    const rId = `ratio:${r.id}`;
                    const isEditing = editing === rId;
                    const cells = (
                      <>
                        <span class="ls-ratio-key"><RatioLabel label={r.label} /></span>
                        <span class={`ls-ratio-fig num ${r.alert ? 'alert' : ''}`}>{yearsIn(r.figure ?? r.value)}</span>
                        {r.figure !== undefined && (r.meta || r.bench) && (
                          <span class="ls-ratio-meta">
                            {r.meta && yearsIn(r.meta)}{r.meta && r.bench ? ' ' : ''}
                            {r.bench && <span class="ls-ratio-bench">{r.bench}</span>}
                          </span>
                        )}
                      </>
                    );
                    return (
                      <div key={r.id} role="listitem" class="ls-ratio-item-wrap">
                        {r.inline ? (
                          <button
                            type="button"
                            class={`ls-ratio-row ls-ratio-btn ${isEditing ? 'is-editing' : ''}`}
                            aria-expanded={isEditing}
                            onClick={() => setEditing(isEditing ? null : rId)}
                          >{cells}</button>
                        ) : (
                          <div class="ls-ratio-row">{cells}</div>
                        )}
                        {isEditing && r.inline && (
                          <div class="ls-inline-edit" data-testid={`inline-ratio-${r.id}`} onClick={(e) => e.stopPropagation()}>
                            {r.inline(() => setEditing(null))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {p.findings?.takeaways && p.findings.takeaways.length > 0 && (
                <ul class="ls-takeaways">
                  {p.findings.takeaways.map((t, idx) => <li key={idx}>{yearsIn(t)}</li>)}
                </ul>
              )}
            </section>
          )}
          </>
        ) : hasFindings ? <>{findingsLine}{verdictBlock}{keyFigures}</> : null}

        {/* Stage 5: Assumptions (Numbered Notes at Foot, appear once questions are complete) */}
        {showAssumptions && (
          <footer class="ls-notes" aria-label="Assumptions">
            <div class="ls-section-head-wrap">
              <h3 class="ls-section-title">Assumptions</h3>
              <div class="ls-rule-mid" />
            </div>
            <ol class="ls-notes-grid">
              {allAssumptions.map((a, idx) => {
                const aid = `assumed:${a.id}`;
                const isEditing = editing === aid;
                return (
                  <li key={a.id} class="ls-note-item">
                    <span class="ls-note-num num">{idx + 1}.</span>
                    <div class="ls-note-body">
                      {a.inline ? (
                        <button
                          type="button"
                          class={`ls-note-btn ${isEditing ? 'is-editing' : ''}`}
                          aria-expanded={isEditing}
                          onClick={() => setEditing(isEditing ? null : aid)}
                        >
                          <span class="ls-note-what">{a.what}:</span> {yearsIn(a.shown)}
                        </button>
                      ) : a.go ? (
                        <button
                          type="button"
                          class="ls-note-btn"
                          onClick={(e) => closeThen(() => a.go?.(e))}
                        >
                          <span class="ls-note-what">{a.what}:</span> {yearsIn(a.shown)}
                        </button>
                      ) : (
                        <span><span class="ls-note-what">{a.what}:</span> {yearsIn(a.shown)}</span>
                      )}
                      {isEditing && a.inline && (
                        <div class="ls-inline-edit" data-testid={`inline-assumed-${a.id}`} onClick={(e) => e.stopPropagation()}>
                          {a.inline(() => setEditing(null))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </footer>
        )}

        {/* WS1 (UX-53.4), WS2: last, the paper's pages, so the sheet ends where the paper begins. */}
        {hasFindings && p.paper && (
          <section class="ls-sec-block ls-pages" aria-label={p.paper.head} data-testid={`${p.leftTid}-pages`}>
            <div class="ls-section-head-wrap">
              <h3 class="ls-section-title">{p.paper.head}</h3>
              <div class="ls-rule-mid" />
            </div>
            <PaperPages paper={p.paper} onOpen={peek.open} />
          </section>
        )}
      </div>
    );
  };

  if (p.inSheet) {
    return <div class="ls-in-sheet">{renderDocument(true)}{peek.dialog}</div>;
  }

  return (
    <>
      {!p.hidePhoneBar && (
        <PhoneCaseBar
          chapters={p.chapters}
          at={p.at}
          left={totalLeft}
          leftTid={p.leftTid}
          endWord={p.endWord}
          verdict={atEnd ? p.findings?.verdict : undefined}
          onOpen={() => setOpen(true)}
        />
      )}

      {open && (
        <Sheet title={atEnd && p.findings?.verdict ? CASE_DONE : p.sheet} testid={`${p.leftTid}-sheet`} onClose={() => setOpen(false)}>
          <p class="mb-3 text-sm text-ink-muted">{countText}</p>
          {renderDocument(true)}
        </Sheet>
      )}

      <aside
        ref={ref}
        data-case-rail
        data-under-bar
        data-pinned={fits && !atEnd ? '' : undefined}
        data-glance={atEnd ? 'true' : undefined}
        aria-label={p.sheet}
        class="ls-shell"
      >
        {renderDocument(false)}
      </aside>
      {peek.dialog}
    </>
  );
}
