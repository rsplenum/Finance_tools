/**
 * Canonical 3-column workspace layout shared across Project Report and its modules
 * (DSCR, Projections, Loan Eligibility, Repayment Schedule, plus CMA & Estimate):
 * - Left: Journey bookmarks (`StepBar` gliding blue track)
 * - Middle: One topic / question step at a time -> Final Check / Findings actions
 * - Right: Persistent self-writing A4 LiveSheet -> At a glance Findings page at end
 *
 * Maintaining this shared shell updates every module uniformly by default.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { ALL_ANSWERED, questionsLeft } from '../verdict';
import { StepBar, type BarStep } from './StepBar';
import { CASE_DONE, LiveSheet, PhoneCaseBar, type LiveSheetProps, type SheetSection } from './LiveSheet';
import { Sheet } from './Sheet';
import { KEPT_LINE } from '../fields';
import { landOpened } from './reveal';

export interface ModuleShellProps {
  /** Root attributes preserved for tool test harnesses (e.g. `data-builder` on Project Report). */
  rootProps?: Record<string, string | boolean | undefined | ((e: KeyboardEvent) => void)>;
  class?: string;
  /** Top of middle column: tool heading & compact utility bar (Simple | Pro, Load example, Clear). */
  head: ComponentChildren;
  /** Left column bookmarks & active step index. */
  steps: BarStep[];
  at: number;
  onGo: (i: number) => void;
  barLabel?: string;
  barTid: (id: string) => string;
  /** Expand middle column slightly on wide screens when on final answer/check step. */
  wide?: boolean;
  /** Right persistent self-writing display -> At a glance findings at end. */
  sheet: Omit<LiveSheetProps, 'at' | 'onGo' | 'hidePhoneBar'>;
  /** Middle column step panels & answer view. */
  children: ComponentChildren;
  /** Capture clicks for `#fld-...` cross-step anchor jumps & custom events (`onReveal`). */
  onClickCapture?: (e: MouseEvent) => void;
  onReveal?: (e: Event) => void;
  rootRef?: { current: HTMLDivElement | null };
  hidePhoneBar?: boolean;
  /** The line on what is kept (UXR2, privacy): shown once under the head on every tool; a tool may word it its own way. */
  kept?: ComponentChildren;
  /** A tool's own right pane in place of the live sheet (the project report's paged notepad, REPORT37-W4): one instance at every width, which a
   *  phone opens over the page from `phoneBar`, the tool's own bar in place of the shared one. */
  rail?: ComponentChildren;
  phoneBar?: ComponentChildren;
}

export function ModuleShell(p: ModuleShellProps) {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const sh = p.sheet;
  const atEnd = !!sh.all;
  const totalLeft = sh.left + sh.chapters.reduce((k, ch) => k + ch.lines.filter((l) => l.limit && !(sh.counted || l.counted)).length, 0);
  const countText = totalLeft ? questionsLeft(totalLeft) : ALL_ANSWERED;

  return (
    <div
      ref={p.rootRef}
      data-tool-desk
      data-module-shell
      data-railed="right"
      data-barred
      data-wide={p.wide ? '' : undefined}
      class={p.class}
      onClickCapture={p.onClickCapture}
      onClick={landOpened}
      {...(p.onReveal ? ({ onreveal: p.onReveal } as Record<string, unknown>) : {})}
      {...p.rootProps}
    >
      {/* Column 1 (Left, sticky on >= 1200 px): Journey bookmarks */}
      <div data-bar-col>
        <StepBar
          steps={p.steps}
          at={p.at}
          onGo={p.onGo}
          label={p.barLabel ?? 'Go to a step'}
          tid={p.barTid}
        />
      </div>

      {/* Column 2, Row 1: Tool header & controls */}
      <div data-desk-head class="min-w-0">
        {p.head}
        {/* Said while the reader is typing, never over the answer (Rahul, 27-12-2026, UX-99.5c). */}
        {!p.wide && <p data-tool-intro data-testid="kept-line" class="mt-1 max-w-prose text-sm text-ink-muted text-pretty">{p.kept ?? KEPT_LINE}</p>}
      </div>

      {/* Mobile sticky bar stays direct child of ModuleShell so it sticks across the entire form scroll height */}
      {p.phoneBar ?? (!p.hidePhoneBar && (
        <PhoneCaseBar
          chapters={sh.chapters as SheetSection[]}
          at={p.at}
          left={totalLeft}
          leftTid={sh.leftTid}
          endWord={sh.endWord}
          verdict={sh.all ? sh.findings?.verdict : undefined}
          onOpen={() => setPhoneOpen(true)}
        />
      ))}

      {/* Column 2, Row 2: Questions / Check */}
      <div data-desk-main class="min-w-0">
        {p.children}
      </div>

      {/* Column 3 (Right on desktop >= 1024px; on a phone the sheet opens from the bar, REV46) */}
      <div data-rail-col class="builder-rail min-w-0">
        {p.rail ?? <LiveSheet {...sh} at={p.at} onGo={p.onGo} hidePhoneBar />}
      </div>

      {/* Mobile sheet drawer triggered from PhoneCaseBar */}
      {phoneOpen && (
        <Sheet title={sh.all && sh.findings?.verdict ? CASE_DONE : sh.sheet} testid={`${sh.leftTid}-sheet`} onClose={() => setPhoneOpen(false)}>
          <p class="mb-3 text-sm text-ink-muted">{countText}</p>
          <LiveSheetSheetBody
            {...sh}
            at={p.at}
            onGo={(i) => {
              setPhoneOpen(false);
              requestAnimationFrame(() => p.onGo(i));
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

/** Light wrapper rendering interactive sheet body inside the mobile modal drawer. */
function LiveSheetSheetBody(p: Omit<LiveSheetProps, 'hidePhoneBar'>) {
  return <LiveSheet {...p} hidePhoneBar inSheet />;
}
