/**
 * The Source section's standing sentences (Rahul, 28-12-2026, UX-101): what a reader is told of how a page's figures are
 * worked and of a norm no rule fixes. How sure a value is, and when it was noted, stays with the value in engine/data/
 * (`status`, `source`, `date`); no page prints it. `leaksIn` in scripts/seo-guard.mjs reads every built page for the rest.
 */
/** Under a case worked into yearly statements. */
export const WORKED = 'Every figure is worked by Arthaganit’s calculation engine and reconciled across statements.';
/** Under a loan worked month by month, with no statement to reconcile to. */
export const WORKED_EMI = 'Every figure is worked by Arthaganit’s calculation engine, month by month, and reconciled with the EMI formula.';
/** Under a borrower's eligibility, one month's income against its limits. */
export const WORKED_ONCE = 'Every figure is worked by Arthaganit’s calculation engine and checked by a second calculation.';
/** Under a ratio or a limit each lender sets. */
export const NORMS_VARY = 'Lender norms for ISCR, DSCR, LTV, and tenure vary by bank, borrower profile, and sector; no single RBI rule fixes them.';
