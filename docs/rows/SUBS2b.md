# SUBS2b: a partner's or a director's own income, from the client card to the loan eligibility

The row: SUBS2b in `docs/rows/SUBS1.md` and `docs/rows/SUBS2.md`. M, Extra (money). Built 30-11-2026 by the SUBS2b lane (Orchestrator 16). Decisions: D-UX-402 (Rahul's word), D-UX-403 (how it counts).

Rahul, 30-11-2026: "Yes take it over to eligibility tool as well"; 28-11-2026: "so that we don't redo the same work just at some other part again".

## The contract (brief-first)

- **Who:** a CA, a DSA or a consultant who keeps a firm or a company as a client and works out a loan for one of its partners or directors.
- **Inputs:** on the client's card, under who runs it, for a firm or a company only: each partner's or director's name, and their own income from it in the last year ended: a partner's share of profit, remuneration and interest on capital; a director's salary and commission (or a share of profit). All optional. No PAN, date of birth or other ID: the name box refuses one.
- **Outputs:** the card draws each person's income on one scale with its parts, and opens the loan eligibility for each of them, filled with their own income; the band says what came over, from which year and what stayed behind. The firm's or the company's profit never comes over.

## What is built

- **The card's form** (`PeopleForm` in `site/src/clients/Book.tsx`): one block a person, a name and a box for each kind with its read-back in lakh and crore ("₹24 lakh a year", "A loss of ₹1.2 lakh a year"), Add and Remove. A share of a loss may be typed with a minus; remuneration, interest on capital, salary and commission cannot be below nil (`clientProblems`, `site/src/clients/client.ts`). Empty rows are dropped on keep (`keptPeople`).
- **The card** (`People` in `Book.tsx`): each person's total a year (the engine's `personIncomeOf`, `engine/client.ts`) as a bar on one scale for them all, the figure beside it, each part below, a share of a loss in the warning colour; then "Loan eligibility for <name>", with "carries on <project>" once one is kept for them. The "Open it in" tile for the eligibility says to open it from a name above. A proprietor's card is as before.
- **The map** (`toPerson` in `site/src/clients/map-eligibility.ts`): applicant 1 becomes a business person with the person's own lines (only those above nil, from the latest year with figures). Each kind the card holds, brought or left behind (a loss, nil), replaces the same kind typed before, so a share typed by hand never counts beside the card's share of a loss; a year that brings nothing still clears those kinds and leaves the applicant otherwise as typed. Once a business person's income comes over, a line a business person cannot hold (a salary, a profession's income) gives way, as when Business is picked by hand; the same now holds for a proprietor's business income. Anything else typed before stays. `gaveWay` names what was cleared, for the band.
- **The band** (`told.ts`, `books.ts`): "Remuneration and interest on capital for 2025-26, Kabir Sethi's own; not the share of profit, a loss." Or "Nothing yet: …" when no one is picked or nothing is typed. Right after a fill, what it cleared: "The salary and the share of profit typed before are cleared." (Undo puts them back). `For: <client> · <person>`.
- **Projects** (`ForClient.tsx`, `store.ts`): `?who=<person id>` beside `?for=`; a project keeps `who`, is named "Eligibility 1 for Asha Mehta", and the card's link carries on that person's latest project only.
- **The eligibility engine** (`engine/eligibility.ts`, `eligibility.json` `profiles[business].standIn`): an applicant earning from business whose only business income so far is a partner's or a director's own is asked "A business of your own as well? Its net profit before tax", optional, with "Skip: None of my own"; its depreciation, tax and year before are not asked unless a profit is typed.

## Figures

None moved. New, each worked a second time by hand in `tests/clients-people.test.ts` (a year added, then divided by 12; a partner's or director's income counts whole, `counted.verifiablePct` 100):

| Case | A year | Counted a month |
|---|---|---|
| Asha, a partner: 9,00,000 + 6,00,000 + 1,80,000 | 16,80,000 | 1,40,000 |
| Ravi, a partner: 4,50,000 + 3,60,000 + 90,000 | 9,00,000 | 75,000 |
| Meera, a partner: 2,40,000 + 2,40,000 | 4,80,000 | 40,000 |
| Kabir, a partner in a loss: 1,80,000 + 30,000 (share of loss 1,20,000 left behind) | 2,10,000 | 17,500 |
| Zoya, a partner, nothing typed | nothing comes over | — |
| Dev, a director: 24,00,000 + 6,00,000 (also through the whole `eligibility()`) | 30,00,000 | 2,50,000 |
| A director at 1,00,000 crore | 10^12 | 83,33,33,33,333.33 |
| A share of a loss and nil remuneration | nothing comes over | — |
| A share of 6,00,000 typed by hand, then the card: share a loss of 1,20,000, remuneration 1,80,000 (review of #338) | 1,80,000 | 15,000 (65,000 before the fix: 7,80,000 / 12) |
| A share of 6,00,000 typed by hand, then a card that brings nothing | nothing comes over, the hand share cleared | — (50,000 before the fix) |

## Walked

At 390 and 1440 px, light and dark, against the built site: a firm with five partners (a long name, a loss, one with nothing typed), its card, Kabir's eligibility with the band; a company with a director at ₹1,00,000 crore and ₹6 lakh commission; a director's eligibility through the loan, who repays and the date of birth to the optional own-business question (₹2,00,000 and ₹50,000 counted a month). No page errors.

## Left

- **Co-applicants**: one person is applicant 1; a second partner as a co-applicant is typed by hand.
- **The hand route**: on the eligibility without a client, a partner picks Business, then is asked a profit first (it can be skipped now only once a share or a salary is typed under other income). A "Partner" or "Director" choice of how one earns would ask it straight: an ELIG row if Rahul wants it.
- **Dividends** are not among a director's kinds; typed by hand under other income where a lender counts them.
- **A twin, possibly**: `engine/tax.ts` `Partners` (a firm's partners' pay and interest at the firm's level, for the firm's tax) and these people are the same people seen from the firm. Not joined: the tax tools ask a total, these ask each person.
- **The example client** has no partners: it is a proprietor's (Kiran Steel Furniture, D-UX-402).
- **Years before**: the form types the last year ended only; the map reads the latest year with figures, so an older year typed by an earlier card still counts until a newer one is typed.

## For Rahul

- **A share of a loss is not set off against remuneration** (D-UX-403): the remuneration and interest on capital count whole, the loss is shown and left behind, as a partner's own return would show them. Say if your lenders net them.
- **A director's share of profit counts as commission**: the same line, counted whole each year.

## Notes

- Review of #338 (Orchestrator 16, 30-11-2026): the card's kinds left behind now clear the same kinds typed before (the significant one); an own business typed as nil or a loss answers the optional question without asking its depreciation and tax; `standIn` carries its source and date; a salary typed before is cleared and said, never dropped silently, and the proprietor's map does the same (it kept a salary unseen under Business before).

- Traps met: GOTCHAS, "The band lowers a sentence's first letter" and "A radio in the client sheet will not take Playwright's check at 390 px".
