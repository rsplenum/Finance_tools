# PAPER1: what the previews still lack against the live tools (24-12-2026)

Rahul, 24-12-2026: "use the claude design done html as a template and try to implement all our features in to that
design. dont use the cream brownish background. simplify and modernize the UI/UX without deleting or diluting any feature."

Read by two readers, file by file; nothing was run. Paths are under `site/src/`. Line numbers are of 24-12-2026.
The template: `docs/design-reference/tool-ui/` (two Claude Design files; their light theme is the cream one, their dark is navy).

Done so far: the shell's light colours are the site's cool indigo family on a white paper (`ui/paper-shell/shell.css`).

## State, 24-12-2026 (second session)

Done, in the template’s design, light on white and cool grey:

- **Eligibility** (commit 9dc86f72): merged with the live tool as it stands today (words, clients, the search line over the title), the whole answer under one fold, the cover picker also when the loan misses; the sliders’ sums are in `engine/tune-elig.ts` with ten hand-worked tests.
- **Report** (commit 5fb4988b, `preview/report/live.tsx`): beside each step, what each choice means, the no-PMEGP note, PMEGP’s rules line and review notice, PMFME’s notice, Mudra’s levels, level line and apply link, the loan-period strip with the lender’s limits and each misfit, the hybrid security line, the working-capital bars, the line beside a typed limit and the above-gap flag. Under the verdict: the scheme’s figures and notes, loss, cash short, interest before sales, the add-interest offer, the collateral note and the flags (the “Fix first” item). Above Make it work: the count and the cause on the DSCR chart (`MendHead`). Saved clients (`useClientFor`, button and band). The Tarun question only when `tarunAsked`.
- Seven sentences the reader marked are rewritten on the live tools and the previews alike; three are in `IDIOM` with a test.

Left, in this order:

1. Report: the real pages (`Stack`, `Paper`, `Peek`) in place of the statements drawn by the preview, and Rahul’s call on showing every statement free (below, “Fix first”).
2. Report: live `Work` whole (the locks, `FixIt`, the least a way needs), `Tune`’s benchmarks table, sync of kept answers across devices; the “partly” rows of the table below not named above.
3. Report: the figures the preview still makes itself (the list below) to the engine, as the eligibility’s were.
4. Both: the hard-coded colours (`shell.css:212,214`, `eligibility.css:62,78`, `view.tsx:73,86`, `Walk.tsx` dim, `cover.ts:11`: the first cover design is still brown, a cover and not a background); the eligibility’s start row on a phone (three pills stacked beside the title).
5. The clients band and button were typechecked and mounted but not seen signed in: no account in this container.

## State, 24-12-2026 (third session, Rahul’s UX-85 and UX-86)

- **Report preview rebuilt to UX-85**: the answer sheet at the right while asking, the live tool’s real pages only at the report stage, one row of chapter chips with Download under it, the "Your Report" screen kept (Cover, Words, Report type).
- **No figure of the preview’s own**: `preview/report/paper.ts` makes the paper from the live model; `tests/preview-parity.test.ts` holds preview and live equal for the nine examples. Items 1 to 3 of the list above are done.
- **The seven rewordings are reverted**; live files change by two pure exports and by UX-86 (one printer for a DSCR, D-POL-85), which Rahul asked for.
- **Left**: the eligibility preview is not rebuilt to UX-85 (it opens, unchanged); items 4 and 5 above; "Make the report anyway" on a failing case waits for Rahul’s word.

## State, 25-12-2026 (fourth session, Rahul’s UX-87: the fusion)

- **The centre is the live tool’s own instruments** in four tabs, mounted by `preview/report/instruments.tsx`: Fine-tune (the mixer board, the promoters’ maximum, the eight benchmarks, the repayment cards), Sensitivity (the three stress sliders, the eight benchmarks, one change at a time), Scenarios (the live builder and its cards), Benchmarks (the live table and its pickers). The demo’s widgets are deleted.
- **The right pane**: the inline-editable sheet while asking; at the report one page in view, never a stack. Cover, Contents, Your details and At a glance open; the rest lock until the download.
- **One Download**, under the chips, opens one drawer: report type, then the four formats.
- **Motion**: a 200 ms fade and nothing else. The grain flight, the pile and the pull-down strip are gone from this preview.
- **Phone**: bookmark row, status bar with `View sheet` / `View report`, tabs, a `Back` and `Your report` footer; the sheet or report opens as a full screen with Close.
- **A case that misses** shows its fixes and no main button; "Make the report with these figures" is a quiet button under the panels.
- **Live files**: four more pure exports in `report/Report.tsx` (`verdictOf`, `Ways`, `DOCK_NAME`, the lever names). Nothing a live visitor sees changes.
- **Left**: the eligibility preview’s pull-down strip on a phone (its cover no longer flies); the live tool’s `freeParts`, fixed since (UX-90).

## State, 25-12-2026 (fifth session, Rahul’s UX-88: five fixes on top of 85e2a3bb)

These set aside the three lines above on Download, Motion and Phone.

- **Your details**: flat, every part open, each value edited where it stands.
- **Phone**: a strip stays at the top (72 px of the sheet, 88 px of the report) and opens to the full screen by a tap or a pull. The page is held in place under it (`lift`, `glide`, `opened` in `ReportPreview.tsx`).
- **Covers**: drawn again whenever a canvas is new or changes width (`sig`, `beat`); picking one flies its grains (`flyCover` in `ui/paper-shell/cover.ts`), and the overlay is emptied on landing.
- **Download**: one button (`preview/report/one.tsx`), no pop-up. Report type and Format are inline on "Your report". An example is always free, so `Pay and download` shows only on a visitor’s own case while payment is on.
- **Left**: the eligibility preview, not rebuilt; the live tool’s `freeParts`, fixed since (UX-90).

## State, 25-12-2026 (sixth session, Rahul’s UX-89: a craft pass from a 390 px video)

- **CSS order**: the shell’s sheet loads after `report.css`, so equal rules there lose. Every rule that must win starts `.ps.ps-b`.
- **Pages**: one at a time, no fade out; one frame (`.mf-real`) for every length; a magnifier doubles the width.
- **Your details**: `Block.blank` hides an empty row until "Show empty fields" (`blanks`); on the desktop the sheet scrolls inside the window.
- **Examples**: read whole (`gate`); Meera’s two missing answers come from `EXAMPLE_FACTS` in `adapter.ts`.
- **Locked chapter**: `insideOf` in `paper.ts` names the tables it holds, never a figure; `tests/preview-parity.test.ts`.
- **Not tested**: an iPhone itself. Chromium at 360, 390 and 1440 px, and WebKitGTK at 360 and 390 px, were.

## Loan eligibility

The live tool (`eligibility/Walk.tsx` with `eligibility/canvas.css`) already draws this canvas. The preview
(`preview/eligibility/`) is a fork of it with older words, plus the tuning sliders. So the shortest way to "every feature"
is to bring the preview's new parts to the live walk's code, never to keep two forks.

Missing or partly there in the preview:

| Feature | Live | Preview | What is missing |
|---|---|---|---|
| Saved clients: button, band, map-in, keep, `?client=&who=` | `eligibility/Eligibility.tsx:189-191,575,584`; `clients/ForClient.tsx:97,285,296` | no | all of it (`useClientFor`, `ClientBand`, `ClientButton`, `client={cf}` on `StartRow`) |
| The answer (verdict, limit bars, plans, monthly walk and FOIR, ways to repay, rate slider, assumptions) | `Eligibility.tsx:369-505` | drawn, but closed under the tuning as "The answer in full" (`preview/eligibility/Tune.tsx:62-68`) | in view without a tap |
| The report when the loan misses | `Walk.tsx:511` | only "Make it fit"; answer and cover picker withheld (`preview/eligibility/Walk.tsx:627-630`) | the answer and the cover stay |
| The check's words by loan | `Eligibility.tsx:403-410` | `EligCheck` without `loan` (`EligibilityPreview.tsx:386`), so a mortgage says "Down payment" | pass `loan={input.loan}` |
| What is missing, by loan | `eligibility/words.ts:18` `missingShown` | `missingWord` (`EligibilityPreview.tsx:279`) | use `missingShown` |
| The rail | bending `StepBar` (`worked/StepBar.tsx:19`) | a plain list | `StepBar` |
| The title with its search line | `ToolTitle` (`fields.tsx:851`) | a bare h1 | `ToolTitle` |
| Kept answers | live keys | its own `preview:` keys; the live draft is not read | by design while it is a preview |
| Embedded answer-page mode (`given`) | `Eligibility.tsx:153-157,238-265,583` | no | port, or leave to the live page |
| Home-loan link, guide links, app JSON-LD | `pages/eligibility.astro:10-20` | no | page chrome; comes when the preview replaces the page |
| Words | newer | older ("largest", "EMI room", "Interest in all") | take the live walk's |

Only in the preview (keep): the ready ways "Make it fit" and "Fine tuning"; sliders for loan, tenure, rate, affordable EMI
and EMIs paid; the tuning's Undo and Done; "Add applicant" and "Borrow the most"; "Example over the limit"; yearly income
editable on the sheet; cover thumbnails that fly to the page; the phone's "Make it fit" and "Choose a cover".

Figures the preview makes itself (CLAUDE.md 12; each to move to the engine or go):
`EligibilityPreview.tsx:497` (the cover's loan line), `:563-564` (months floored to years), `:565-566` and `:577,584`
(EMIs summed; the slider's top at 1.2 times), `:581` (rate rounded), `:582` (the affordable-EMI slider's top),
**`:585-586` (a new EMI total split across the running loans pro rata and written into the case: the one that matters)**.

## Project report

The live tool's state is `ReportState` (`report/model.ts:63`), turned into the engine's input and results by pure
functions there (`canon`, `inputOf`, `preview`, `assumptionsOf`, `workView`, `solvedOf`, `mendOf`, `carryView`,
`repaymentView`, `viableOf`, `planOf`, `boardOf`, `stressOf`, `apply*`). The preview's `adapter.ts` already drives them
through a lens of flat strings (`adapter.ts:57-107`). The live questions are inline JSX in `report/Report.tsx:675-911`
and cannot be mounted as they are.

Fix first:
- `adapter.ts:189` builds the notes (cash shortfall, a loss, before sales start, collateral, flags); the screen never draws them.
- `ReportPreview.tsx:357-375` shows every statement free; the live tool shows three sample pages before payment
  (`Report.tsx:496`, `report/Companion.tsx:20`). **Rahul's call: pricing.**

| Feature | Live | Preview | What is missing |
|---|---|---|---|
| Purpose, kind of business | `Report.tsx:675-678` | partly | each option's hint |
| Partners, tax regime, dues | `:684-688` | partly | the hints; the dues "paid" check |
| Losses carried in | `:741` | partly | tied to purpose, live ties it to the sales basis |
| Scheme: none, PMEGP, PMFME with ODOP, Mudra and Tarun, CGTMSE | `:690-728,417,782` | partly | the no-PMEGP note; PMEGP's rules and overdue notice; PMFME's notice; Mudra's levels, level line and apply link; Tarun asked only when it applies; the hybrid guarantee's working |
| Moratorium, holiday interest, first draw, method, staged draws | `:748-771` | yes | each assumption's reason and "reset to assumed" |
| The loan-period strip, the lender's limits | `:757,1365` | no | both |
| A misfit's fix on the loan step | `:758` | at the end only | on the step |
| Running loans | `:739`, `report/Running.tsx:12` | partly | each loan's holiday interest and method |
| Working-capital bars, the above-gap flag | `:794-820` | no | both |
| Sales basis | `:823` | partly | "expansion" cannot be chosen; no product sales for a growing business |
| Products | `:835-864` | partly | a row's unit cannot be changed; Product or Service wording |
| Running costs by head | `:869-893` | partly | needs one of each; switching back loses typed heads; hints and sums |
| Benchmarks | `report/CheckPage.tsx:66` | partly | the looser-than-usual warning, "Near", causes with rupees short, the ISCR sentence, the part-year note, reset all |
| Simple and Professional | `:301,538,669` | partly | what Professional adds; a walk of its own |
| Steps and counts | `:498,920` | partly | empty boxes named before a step is left |
| Case summary, change in place | `:642`, `report/Review.tsx:64` | partly | print of the sheet; changing an assumption; "changed" marks |
| The report's real pages | `:908,928` | no (a redrawn glance) | the paper's own pages |
| Examples | `:50`, `report/examples.ts:30-228` | partly | groups, lines, a hint on each field |
| `?example=` from the guides and industries | `:310`, `report/carry.ts:93-104` | partly | a guide's case takes the first example's scope |
| Verdict, largest loan, what stops it | `:632` | partly | the largest loan as a figure; the causes |
| Scheme figures and notes | `:963,1005` | no | all |
| Flags, cash short, before sales, the add-interest offer | `:1079-1084` | no | all |
| Comparing repayment methods | `:1242` | partly | badges, a line a ratio, notes; a stepped method is drawn as a straight line (`ReportPreview.tsx:438`) |
| What we assumed | `:508` | partly | a way to change each |
| Make it work | `:1096` | partly | the DSCR cause chart, locks, the nearest card, the least alternative |
| Fine-tune sliders | `:1143` | partly | plan steps, limits, Mudra-short, the promoters line |
| A fix used | `:1052-1064` | partly | "Used: was … now …", keep |
| The write-up | `report/Read.tsx:123` | partly | the why-not check |
| Facts the document still needs | `:1330-1332` | no | the list, its links, the ready tick |
| Saved clients and sync | `:323,670` | no | all |
| A wrong figure's words | `:101,146`, `report/limits.ts` | partly | the misread examples, the engine's named needs |
| Counts | `events.ts:68-105` | weak | ids and `data-result`, so field, tap and result counts work |

Yes already: borrower and drawings, cost heads, the loan's amounts, security, the working-capital limit, sales start,
the usual-band confirm, undo and reset, carry on, DSCR by year, statements and ratios and IRR, sensitivity, own
scenarios, the three levels with prices and the pay gate, PDF, Excel, Word and print, cover fields, the phone.

Mount as they are (inside `.tw`): `Read`, `Ratios`, `FixIt`, `MendHead`, `Locks`, `MisfitNote`, `RunningLoans`,
`PartnersBoxes`, `DuesBoxes`, `CompanyRegime`, `LoanDraws`, `LossesBoxes`, `ClientBand` with `useClientFor`, `Stack`,
`Paper`, `Peek`. Export from `Report.tsx` first: `Answer:1038`, `Work:1096`, `Tune:1143`, `Ways:1242`, `Facts:1281`,
`PeriodStrip:1365`, `verdictOf:174`.

Only in the preview (keep): four cover designs with a trade picker; versions A to D, named and compared; the list of
moved figures with "Put back"; sixty steps of undo; sliders that re-run the engine; whole statements on screen; stress
cases that open a table; a contents page and a chapter viewer.

Figures the preview makes itself (each to move to the engine or the live helpers): `adapter.ts:171,176-177,185,190,205,
323,338,339`; `shape.ts:133-135` (its own lakh format; under 500 shows a dash); `ReportPreview.tsx:361,366,423-427,438,
442,445,493,510,511`.

## Order of work

1. Eligibility: put the tuning and the ready ways into the live walk's code, the answer in view, clients, `loan` on the check; drop the fork.
2. Report: draw the notes; mount the live parts listed; export and mount `Answer`, `Work`, `Tune`, `Ways`, `Facts`, `PeriodStrip`; the scheme notes; clients; the real pages.
3. Move every figure listed above to the engine.
4. The walk at 390 and 1440 px, light and dark, empty, half-filled, whole and extreme; then `npm run ship`.

## State, 25-12-2026 (UX-90, one fix to the live tool)

- An example’s At a glance is open in the live report’s free preview, as a borrower’s own is. `freeOf` in `preview/report/paper.ts` and the `toc` line in `ReportPreview.tsx` were ways round the same fault and are gone; both pages read `fenced` and `chaptersOf`.
- Before and after: `live-example-390.png`, `live-example-1440.png`.
