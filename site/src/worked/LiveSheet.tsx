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
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { PRO_TAG, useFitsScreen, yearsIn } from '../fields';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { CHANGED } from './Rail';
import { Sheet } from './Sheet';
import type { ReviewChapter } from './Review';
import './workspace.css';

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
  value: string;
  alert?: boolean;
  inline?: (done: () => void) => ComponentChildren;
}

export interface SheetSection extends ReviewChapter {
  pairWithNext?: boolean;
  stopId?: string;
}

export interface SheetFindings {
  verdict?: { ok: boolean; warn?: boolean; headline: string; summary?: string };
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
  label: string;
  tid: (id: string) => string;
  left: number;
  leftTid: string;
  sheet: string;
  endWord: string;
  all?: boolean;
  counted?: boolean;
  kpis?: SheetKpi[];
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
    if (!active || !text || matchMedia('(prefers-reduced-motion: reduce)').matches) {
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

function FinRowCell({
  row,
  isEditing,
  onToggle,
}: {
  row?: SheetFinRow;
  isEditing: boolean;
  onToggle: () => void;
}) {
  if (!row) return <><td /><td class="amt num" /></>;
  return (
    <>
      <td>
        {row.inline ? (
          <button
            type="button"
            data-case-entry=""
            data-k={row.key}
            class={`ls-fin-edit-btn ${isEditing ? 'is-editing' : ''}`}
            aria-expanded={isEditing}
            onClick={onToggle}
          >
            {row.label}{row.sup && <sup>{row.sup}</sup>}
          </button>
        ) : (
          <span>{row.label}{row.sup && <sup>{row.sup}</sup>}</span>
        )}
      </td>
      <td class="amt num">
        {row.inline ? (
          <button
            type="button"
            class={`ls-fin-edit-btn is-amt ${isEditing ? 'is-editing' : ''}`}
            aria-expanded={isEditing}
            onClick={onToggle}
          >
            {row.amount}
          </button>
        ) : row.amount}
      </td>
    </>
  );
}

function SideTables({
  pair,
  editing,
  setEditing,
}: {
  pair: SheetFinPair;
  editing: string | null;
  setEditing: (k: string | null) => void;
}) {
  const rowCount = Math.max(pair.leftRows.length, pair.rightRows.length);
  const pairs = Array.from({ length: rowCount }, (_, i) => ({
    left: pair.leftRows[i],
    right: pair.rightRows[i],
  }));

  const activeSideRow =
    pair.leftRows.find((r) => `fin:${r.key}` === editing) ??
    pair.rightRows.find((r) => `fin:${r.key}` === editing);

  return (
    <section class="ls-sec-block" aria-label={`${pair.leftTitle} and ${pair.rightTitle}`}>
      {/* Desktop unified 4-col table */}
      <table class="ls-fin-desktop">
        <thead>
          <tr>
            <th class="col-label">{pair.leftTitle}</th>
            <th class="col-amt amt">{pair.leftUnit ?? 'Amount (₹)'}</th>
            <th class="col-gutter" aria-hidden="true" />
            <th class="col-label">{pair.rightTitle}</th>
            <th class="col-amt amt">{pair.rightUnit ?? 'Amount (₹)'}</th>
          </tr>
          <tr class="rule-row">
            <td colSpan={2}><div class="ls-rule-mid" /></td>
            <td class="col-gutter" />
            <td colSpan={2}><div class="ls-rule-mid" /></td>
          </tr>
        </thead>
        <tbody>
          {pairs.map(({ left, right }, idx) => (
            <tr key={left?.key ?? right?.key ?? idx}>
              <FinRowCell
                row={left}
                isEditing={!!left && editing === `fin:${left.key}`}
                onToggle={() => left && setEditing(editing === `fin:${left.key}` ? null : `fin:${left.key}`)}
              />
              <td class="col-gutter" aria-hidden="true" />
              <FinRowCell
                row={right}
                isEditing={!!right && editing === `fin:${right.key}`}
                onToggle={() => right && setEditing(editing === `fin:${right.key}` ? null : `fin:${right.key}`)}
              />
            </tr>
          ))}
          <tr class="rule-row above-total">
            <td colSpan={2}><div class="ls-rule-mid" /></td>
            <td class="col-gutter" />
            <td colSpan={2}><div class="ls-rule-mid" /></td>
          </tr>
          <tr class="ls-fin-total">
            <td>{pair.leftTotal.label}</td>
            <td class="amt num">{pair.leftTotal.amount}</td>
            <td class="col-gutter" aria-hidden="true" />
            <td>{pair.rightTotal.label}</td>
            <td class="amt num">{pair.rightTotal.amount}</td>
          </tr>
        </tbody>
      </table>

      {/* Mobile stacked tables */}
      <div class="ls-fin-mobile">
        {[
          { title: pair.leftTitle, unit: pair.leftUnit ?? 'Amount (₹)', rows: pair.leftRows, total: pair.leftTotal },
          { title: pair.rightTitle, unit: pair.rightUnit ?? 'Amount (₹)', rows: pair.rightRows, total: pair.rightTotal },
        ].map((tbl) => (
          <table key={tbl.title} class="ls-fin-subtable">
            <thead>
              <tr>
                <th>{tbl.title}</th>
                <th class="amt">{tbl.unit}</th>
              </tr>
              <tr class="rule-row"><td colSpan={2}><div class="ls-rule-mid" /></td></tr>
            </thead>
            <tbody>
              {tbl.rows.map((r) => (
                <tr key={r.key}>
                  <FinRowCell
                    row={r}
                    isEditing={editing === `fin:${r.key}`}
                    onToggle={() => setEditing(editing === `fin:${r.key}` ? null : `fin:${r.key}`)}
                  />
                </tr>
              ))}
              <tr class="rule-row above-total"><td colSpan={2}><div class="ls-rule-mid" /></td></tr>
              <tr class="ls-fin-total">
                <td>{tbl.total.label}</td>
                <td class="amt num">{tbl.total.amount}</td>
              </tr>
            </tbody>
          </table>
        ))}
      </div>

      {activeSideRow?.inline && (
        <div class="ls-inline-edit" data-testid={`inline-${activeSideRow.key}`} onClick={(e) => e.stopPropagation()}>
          {activeSideRow.inline(() => setEditing(null))}
        </div>
      )}
    </section>
  );
}

function SheetRows({
  ch,
  fresh,
  onCloseThen,
  editing,
  setEditing,
}: {
  ch: SheetSection;
  fresh: Set<string>;
  onCloseThen: (fn: () => void) => void;
  editing: string | null;
  setEditing: (key: string | null) => void;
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
                    </span>
                    <span class={`ls-ops-item-val ${isFresh ? 'ls-fresh' : ''}`}>
                      <WordWrite text={valText || '—'} active={isFresh} />
                    </span>
                  </span>
                  {l.sub && <span class="ls-ops-item-sub">{l.sub}</span>}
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
}: {
  chapters: SheetSection[];
  at: number;
  left: number;
  leftTid: string;
  endWord: string;
  onOpen: () => void;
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
        <span class="min-w-0 leading-snug">
          {/* UX-44.2: one count in the bar, the sheet's questions left; the step goes by its name. */}
          <span class="sr-only">{SAY.of(at + 1, n)}: </span>
          <span class="font-semibold text-ink">{stepName}</span>
          {activeKey && <span class="text-ink-muted"> · {activeKey}</span>}
        </span>
        <span data-case-left={!left ? undefined : ''} class="shrink-0 font-medium text-link">
          {left ? `${count} · View sheet` : endWord === stepName ? 'At a glance' : `${endWord} · At a glance`}
        </span>
      </button>
    </div>
  );
}

export function LiveSheet(p: LiveSheetProps) {
  const [open, setOpen] = useState(false);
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
  const activeChapters = atEnd
    ? p.chapters.filter((ch) => !ch.stop && (ch.lines.length > 0 || Boolean(ch.sums)))
    : p.chapters;

  const visibleKpis = activeKpis.filter((k) => {
    const val = k.value?.trim();
    return Boolean(val) && val !== '—' && val !== '₹—';
  });
  const title = p.title?.trim();
  const activeKpiInline = visibleKpis.find((k) => editing === `kpi:${k.id}`)?.inline;
  const ratioList = p.findings?.ratios ?? [];
  const hasVerdict = atEnd && !!p.findings?.verdict;
  const hasRightOpsCol = ratioList.length > 0 || hasVerdict || (p.findings?.takeaways?.length ?? 0) > 0;
  const hasOpsBlock = activeChapters.length > 0 || hasRightOpsCol;
  const hasAnyContent = Boolean(title) || visibleKpis.length > 0 || Boolean(p.sideTables) || hasOpsBlock;
  const showAssumptions = (atEnd || (totalLeft === 0 && hasAnyContent)) && allAssumptions.length > 0;

  const renderOpsChapters = (inSheet = false) => (
    <nav aria-label={p.label} data-steps>
      {/* Each head says its own count ("3 left"): kept as Antigravity drew it (Rahul, 12-12-2026); the "say it once" check lets it be. */}
      <ol class="ls-chapters-clean" data-repeat-ok>
        {activeChapters.map((ch) => {
          const i = p.chapters.indexOf(ch);
          const isHere = i === p.at;
          const chLeft = leftOf(ch);
          const showKey = ch.key && !ch.lines.some((l) => (l.value ?? l.text) === ch.key);
          return (
            <li
              key={ch.id}
              data-sec={ch.id}
              data-stop={ch.stopId ?? ch.id}
              data-here={isHere ? 'true' : undefined}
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
                  {chLeft > 0 ? `${chLeft} left` : showKey ? ch.key : ''}
                </span>
              </button>
              {ch.lines.length === 0 && !ch.sums ? (
                <span class="review-ruled" aria-hidden="true"><span /><span /></span>
              ) : <SheetRows
                ch={ch}
                fresh={fresh}
                onCloseThen={closeThen}
                editing={editing}
                setEditing={setEditing}
              />}
            </li>
          );
        })}
      </ol>
    </nav>
  );

  const renderDocument = (inSheet: boolean) => {
    const hasFindings = atEnd && !!p.findings;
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
                <button type="button" class="ls-print-btn" onClick={() => window.print()}>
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

        {/* Stage 2: Borderless Key Figures Strip */}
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

        {/* Stage 3: Side-by-Side Cost of Project & Means of Finance */}
        {p.sideTables && (
          <SideTables pair={p.sideTables} editing={editing} setEditing={setEditing} />
        )}

        {/* Stage 4: Operations, Facility & Viability (2-Col Borderless) */}
        {hasOpsBlock ? (
          <section
            class="ls-sec-block"
            data-testid={hasFindings ? `${p.leftTid}-findings` : undefined}
            aria-label={p.section ?? p.label}
          >
            {p.section && <div class="ls-section-head-wrap">
              <h3 class="ls-section-title">{p.section}</h3>
              <div class="ls-rule-mid" />
            </div>}

            {hasRightOpsCol ? (
              <div class="ls-ops-grid">
                <div class="ls-ops-col">
                  {activeChapters.length > 0 && renderOpsChapters(inSheet)}
                </div>
                <div class="ls-ops-col">
                  <div class="ls-ops-subhead">{p.findings?.ratiosTitle ?? 'Key ratios & returns'}</div>
                  {hasVerdict && p.findings?.verdict && (
                    <div class="ls-verdict-row">
                      <span class="ls-verdict-badge" data-ok={p.findings.verdict.ok ? 'true' : 'false'}>
                        {p.findings.verdict.ok ? '✓' : '✕'} {yearsIn(p.findings.verdict.headline)}
                      </span>
                      {p.findings.verdict.summary && p.findings.verdict.summary.replace(/\.$/, "") !== p.findings.verdict.headline.replace(/\.$/, "") && (
                        <p class="ls-verdict-summary">{yearsIn(p.findings.verdict.summary)}</p>
                      )}
                    </div>
                  )}
                  {ratioList.length > 0 && (
                    <div class="ls-ratio-list">
                      {ratioList.map((r) => {
                        const rId = `ratio:${r.id}`;
                        const isEditing = editing === rId;
                        return (
                          <div key={r.id} class="ls-ratio-item-wrap">
                            {r.inline ? (
                              <button
                                type="button"
                                class={`ls-ratio-row ls-ratio-btn ${isEditing ? 'is-editing' : ''}`}
                                aria-expanded={isEditing}
                                onClick={() => setEditing(isEditing ? null : rId)}
                              >
                                <span class="ls-ratio-key">{r.label}</span>
                                <span class={`ls-ratio-val num ${r.alert ? 'alert' : ''}`}>{yearsIn(r.value)}</span>
                              </button>
                            ) : (
                              <div class="ls-ratio-row">
                                <span class="ls-ratio-key">{r.label}</span>
                                <span class={`ls-ratio-val num ${r.alert ? 'alert' : ''}`}>{yearsIn(r.value)}</span>
                              </div>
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
                </div>
              </div>
            ) : (
              renderOpsChapters(inSheet)
            )}

            {hasFindings && p.findings?.glance && (
              <div class="ls-glance-embed">{p.findings.glance}</div>
            )}
          </section>
        ) : null}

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
      </div>
    );
  };

  if (p.inSheet) {
    return <div class="ls-in-sheet">{renderDocument(true)}</div>;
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
          onOpen={() => setOpen(true)}
        />
      )}

      {open && (
        <Sheet title={p.sheet} testid={`${p.leftTid}-sheet`} onClose={() => setOpen(false)}>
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
    </>
  );
}
