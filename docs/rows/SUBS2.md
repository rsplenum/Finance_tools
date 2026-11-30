# SUBS2: clients, typed once

The row: SUBS2 in `docs/rows/SUBS1.md` (the plan, with CASE1 folded in). L, Extra. Built 30-11-2026 by the SUBS2 lane (Orchestrator 16). Decision: D-UX-400. The trap it met: GOTCHAS, "A part every tool imports carries every tool's code".

## The contract (brief-first)

- **Who:** a CA, a DSA or a consultant with many borrowers, on a desktop at the office and a phone at the client's.
- **Inputs:** on the client's card only: its name, who runs it, what it does, where it works; its books come from the CMA's audited columns (or the projections' two years), kept back with one tap. No new question on any tool's default path (rule 17): a client is a pick, not a question.
- **Outputs:** `/clients/`: a list, a card a client with its books drawn year by year, and a link to each tool that opens it filled.

## What is built

- **Your clients** (`/clients/`, `site/src/clients/Book.tsx`): add, change, remove (with Undo), find above ten clients; the worked example's client (fictional case K, "Kiran Steel Furniture") in one tap; the empty page shows that client's card as a preview of what a card holds. At 1440 px the list and the card sit side by side; at 390 px the card opens over the list, with "All clients" back (the browser's Back works too).
- **The card**: who runs it, its trade, its place; its books as bars a year (sales, and profit or loss before tax, worked by the engine from the books' lines: `bookBars` in `engine/client.ts`); "Open it in" the DSCR, the project report, the CMA, the projections and the eligibility, each saying what it brings over.
- **Every tool for a client** (`site/src/clients/ForClient.tsx`): a quiet "For a client" beside the tool's other ways in, or a link from the card (`/<tool>/?for=<id>`), fills the tool through its own map (`site/src/clients/map-<tool>.ts`), loaded only then. A band says "For: <name>" and what came over, with Undo and Change; on the CMA and the projections, "Keep these books in the card" when the tool holds books the card does not. A reload keeps the band and never fills again over what was typed since. With no network, a map that cannot load says so under the link or the band and changes nothing.
- **What a client lays over a tool** (after the orchestrator's review): in the DSCR, once the client brings books, every line of every year is the client's, blank where its books cannot give one (the principal repaid always, the profit and tax when a head is missing), never the case's own from another year, and so is the base year. In the CMA and the projections, the client's heads go over a column one by one: a head it lacks keeps what was typed. The band and the card say what is left to type in the DSCR ("Left to type for 2025-26: the term-loan principal repaid", and the profit with the head it lacks), and in the eligibility why a loss brings nothing (`site/src/clients/told.ts`, loaded with the band).
- **The workspace store** (`site/src/clients/store.ts`): IndexedDB, records shaped for a sync (id, kind, client, updated, version, body). Where the browser keeps nothing, the clients live in memory for the visit and the page says so.
- **Privacy**: the privacy page says the clients stay on the device and nothing of a client is sent to us; `tests/privacy.test.ts` holds it to the code. No PAN, GSTIN or other ID number in any box (`ID_NUMBER` in `site/src/report/read.ts`).

## Figures

None moved. New figures only, each worked twice in the tests: case K's profit before tax, 28 L (2023-24), 35 L (2024-25) and 40.5 L (2025-26) (`tests/client.test.ts`, by hand from the lines); a loss year, 393 − 439.5 = −46.5 L (`tests/clients-map.test.ts`); a loss of −67 L and a crore case of 11,50,04,500 to the rupee, each also summed in whole paise (`byPaise`).

## Left (for SUBS3 and after)

- **The DSCR's kept answers onto `useKept`** (TWINS rank 14): not folded; the DSCR keeps its own `worked/kept.ts`. The client band works over it unchanged.
- **A client's answers a tool**: each tool still keeps one set of answers per device; a second client's pick starts that tool from blank (with Undo). Projects under a client are SUBS3.
- **Books back from the DSCR**: the DSCR's year lines are not kept back into the card (only the CMA's and the projections').
- **A hint under each filled box** ("from the card"), as the worked example's grey line: the band says what came over instead.
- **Weight**: each tool's page carries the band and the store, about 6 to 9 KB gzip more (the DSCR 198 to 204, the report 303 to 311, the CMA 157 to 165, the projections 163 to 172, the eligibility 91 to 97).
- **Sync to an account**: SUBS7.

## For Rahul

Answered, 30-11-2026 (D-UX-402): the name stays ("1. Yes it is fine"); a partner's or a director's own income comes over too ("2. Yes take it over to eligibility tool as well"), built as SUBS2b.

- The worked example's client is named "Kiran Steel Furniture", made up for fictional case K; change the name if you would like another.
- The loan eligibility takes a client only when a proprietor runs it: a firm's or a company's profit is not a person's income. Say if a partner's or a director's own income should come over too (SUBS4 or later).

## Notes

- `git reset --hard origin/main` was refused by the session's permission check; the branch was made with `git checkout -B subs2-clients origin/main` instead.
