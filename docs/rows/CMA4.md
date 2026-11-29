# CMA4

The row: `docs/HANDOFF.md`. Written 27-11-2026 by the RATIOS session, from the orchestrator's brief.

**The CMA, deeper**: Excel import of audited statements; Tandon II and I beside the turnover method; a completeness meter on Forms I to VI; drawing power with the stock and debtor statement; bank-specific formats; finding where a balance sheet's gap most likely is, never plugging it (D-UX-46)

Start from brief-first: Rahul's inputs and outputs in his words, one recommendation, the bold version built for real.

## From LAW1b (29-11-2026)
Rahul answered C1: "show both". The CMA shows the turnover method and the Tandon second method side by side, says which is higher, and marks it illustrative, on the page and on the PDF, Word and Excel copies. This PR's `tandonOf` (`engine/cma.ts`) and "The limit, three ways" already meet it, so LAW1b moved nothing and built no second copy. Two things are left for this lane. First, check that the engine says which method is higher, and by how much, as its own figure. Second, `cma.json` `tandon`'s share is a twin of `report.json` `workingCapital.mpbfSharePct` and of the report's second method (`engine/report.ts` `workedLimit`): one shared part should serve both.
