# The report library

Generated from `engine/data/report/` by `npm run rules-doc`; edit the data file, not this page.

The project report's form, the trades' cases of things going worse, and every piece of its wording: 63 pieces in 4 files. `engine/report-compose.ts` fills each `{slot}` from the engine's figures or the borrower's own facts, `[x?a|b]` picks a or b by the condition x (`!x` for its opposite), and a part with variants prints its first true one. A fact that is missing drops the sentence that needs it and is listed. The specimen for two fictional businesses is at /project-report/specimen/.

## The form

The standard project report: its chapters in story order, and when each part applies. Dated 22-11-2026. The report's form, not a rate: nothing here is a figure. Each part's words are in engine/data/report/library/. Source: SPEC4 (docs/design-reference/report-specimen-4, docs/REPORT-REVIEW.md §11, D-DOC-29), on SPEC3 (§10, D-DOC-28). Rahul read both specimens; this file writes down their order and their rules.

### Chapters

| No. | Chapter | Only when |
|---|---|---|
| 1 | Who will run the business | always |
| 2 | [do?What it will do, and why here and now\|What it will make, and why here and now] | always |
| 3 | Who will buy, and at what price | always |
| 4 | How the unit will work | always |
| 5 | From the loan to the first sale | always |
| 6 | What it costs and how it is paid for | always |
| 7 | Sales and profit | always |
| 8 | Can the business repay the loan? | always |
| 9 | If things go worse | always |
| 10 | What could go wrong, and what is done about it | always |
| 11 | What the figures assume | always |
| 12 | What is still to be done, and the declaration | always |
| A | Financial statements | always |
| B | Machines and photographs | `machines` |

### Rules

| Rule | Only when | What it says |
|---|---|---|
| `cover` | always | Every report: the request and the contents on the first page, no chart. |
| `summary` | always | Every report: one page, no verdict on the loan (D-DOC-03). |
| `summary.favour` | always | Findings that hold on the figures, or confirmed facts; three to five, never padded. |
| `summary.watch` | always | Findings that miss a usual level or fall short in a case, then the first risk; three to five. |
| `summary.todo` | always | Papers still to come and items still open. |
| `ch.people` | always | Every report. |
| `ch.what` | always | Every report; “make” for goods, “do” for a service. |
| `ch.why` | always | A new unit or an expansion: why this, why here, why now, in the borrower's words. |
| `ch.buyers` | always | Buyers as the borrower names them, by how firm they are. |
| `ch.prices` | always | Competitors' price bands as the borrower lists them; no market figure of ours (rule 13). |
| `ch.unit` | always | A unit with a capacity, making goods or doing a service. |
| `ch.site` | always | A unit with premises. |
| `ch.inputs` | always | Every report. |
| `ch.timeline` | always | Every report: the months from the loan's first draw to the first sale, when there are any. |
| `ch.cost` | always | Every report. |
| `ch.sales` | always | Every report; products when sales are by product. |
| `ch.repay` | always | A term loan: the cover by year against the usual levels, and the reading (comfortable, tight or short). |
| `ch.cases` | always | A term loan: the cases from the trade's rule file, each worked again in full. |
| `ch.risks` | always | Every report: each risk with what it hits, an early sign and a response (who acts and the case that tests it stay in the data). |
| `ch.assume` | always | Every report: each assumption with its value and what backs it, in words. |
| `ch.close` | always | Every report. |
| `annex.a` | always | Every report: the full statements, less those a chapter already gives. |
| `annex.a.ratios` | always | Every report with a balance sheet: each key ratio worked as a sum, every line copied from the statements. |
| `annex.b` | `machines` | A unit with machines. |
| `pack` | `pack` | The trade's own words (the process, what is usual, how buyers buy); still to be sourced (LIB2). |

### What a lender asks, and where the report answers

| Question | Chapters |
|---|---|
| What is being set up? | 2 |
| Who will run it? | 1 |
| Who will buy? | 3 |
| How much can be made and sold? | 4, 7 |
| What backs the sales plan? | 3, 11 |
| How much money, and where does it go? | 6 |
| What cash pays the instalments? | 8 |
| What can go wrong? | 9, 10 |
| What is still unverified? | 11, 12 |

Words kept off the clean copy (the compiler's own terms): `\b(exhibits?\|pencil\|the register\|rule thirteen\|trade pack\|LIB\d\|provenance\|evidence class\|tightest\|slots?\|the engine\|piece\|architect)\b`.

## Cases of things going worse

### A unit that makes goods: its cases of things going worse

Dated 22-11-2026, assumed. Assumed: sizes chosen for this kind of business, to be set from a dated source. The report says so beside them (Chapter 11). Source: SPEC4's snacks case (docs/design-reference/report-specimen-4/cases.cjs). The sizes are not yet from a dated source.

| Case | What changes | In the report's words |
|---|---|---|
| As planned | nothing: the plan |  |
| Worse | sales -10%; materials +2 points of sales | sales {volume} lower and materials {variable} more of sales |
| Much worse | sales -20%; materials +4 points of sales; sales start 3 months late | sales {volume} lower, materials {variable} more of sales, sales starting {late} late |

### A unit that does a service: its cases of things going worse

Dated 22-11-2026, assumed. Assumed: sizes chosen for this kind of business, to be set from a dated source. The report says so beside them (Chapter 11). Source: SPEC4's laundry case (docs/design-reference/report-specimen-4/cases.cjs). The sizes are not yet from a dated source.

| Case | What changes | In the report's words |
|---|---|---|
| As planned | nothing: the plan |  |
| Worse | sales -10%; materials +2 points of sales | work {volume} lower and running costs {variable} more of sales |
| Much worse | sales -20%; sales start 3 months late; rate +1 points | work {volume} lower, the rates {rate} higher, the first work {late} late |

## The words

### The report's words: who runs it, what it does, who buys and how the unit works (Chapters 1 to 4)

`borrower.json`, dated 22-11-2026. Words only. A typed fact that is missing prints nothing and is listed among the report's needs. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 262–289), as Rahul read it (docs/REPORT-REVIEW.md §11). The borrower's own words print as typed, through slots.

#### `fact.promoter` version 2

Rule `ch.people`.

| Part | Words |
|---|---|
| `role` | Role |
| `past` | In the trade |
| `brings` | Brings |

#### `promoters.share` version 2

Rule `ch.people`.

| Part | Words |
|---|---|
| `text` | [one?The proprietor brings\|Together the partners bring] {promoter}, {promoter.pct} of what the project costs. The bank is asked for the rest as a term loan (Chapter 6). |

#### `table.enterprise` version 2

Rule `ch.people`.

| Part | Words |
|---|---|
| `title` | The business |

#### `fact.privacy` version 2

Rule `ch.people`.

| Part | Words |
|---|---|
| `text` | Registration numbers, PAN and GSTIN are on the papers themselves and are not printed in this report. |

#### `what.products` version 1

Rule `ch.what`.

| Part | Words |
|---|---|
| `text` | {name} will [do?offer\|make and sell] {offer}: {products}, priced by the {unit}. |

#### `why.this` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Why this? |
| `text` | {why.this} |

#### `why.here` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Why here? |
| `text` | {why.here} |

#### `why.now` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Why now? |
| `text` | {why.now} |

#### `lede.buyers` version 2

Rule `ch.buyers`.

| Part | Words |
|---|---|
| `text` | when `sellers`: Who has said they will buy, how firmly, and how the price compares with what buyers pay today.<br>else: Who has said they will buy, and how firmly. |

#### `picture.buyers-by-firmness` version 1

Rule `ch.buyers`.

| Part | Words |
|---|---|
| `title` | when `written`: {written.lead} put [do?their work\|an order or intent] in writing; the rest are leads<br>else: Who has said they will buy |
| `note` | As [one?{who} names\|the partners name] them, at {date}. A written order or a letter can be shown to the lender; samples and enquiries are leads, not sales. |
| `head.firm` | How firm |
| `head.who` | Buyer |
| `head.said` | What they said |
| `head.date` | Dated |
| `order` | Written order |
| `order.what` | A dated order, with a quantity |
| `letter` | Letter of intent |
| `letter.what` | Signed, but no quantity is binding |
| `trial` | Tried samples |
| `trial.what` | Has tried the [do?service\|product]; no promise yet |
| `enquiry` | Enquiry only |
| `enquiry.what` | Has asked; nothing more |
| `none` | None yet |
| `firmer` | Firmer |
| `looser` | Looser |

Data: `{"firmness":["order","letter","trial","enquiry"],"written":["order","letter"]}`

#### `pack.buyers` version 2

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `text` | {pack.buyers} |

#### `picture.price-ladder` version 1

Rule `ch.prices`.

| Part | Words |
|---|---|
| `title` | Where the price sits against what buyers pay today |
| `note` | Price bands from [one?{who}’s\|the partners’] own survey of who sells to these buyers today; not checked independently. |
| `head.who` | Who sells to these buyers |
| `head.band` | Price |
| `head.note` | How it sells |
| `ours` | Our price: {product} |
| `ours.price` | {price} a {unit} |

#### `market.reading` version 2

Rule `ch.prices`.

| Part | Words |
|---|---|
| `text` | {market} |

#### `market.limit` version 3

Rule `ch.prices`.

| Part | Words |
|---|---|
| `text` | when `buyers`: The report gives no figure for the size of the market or its growth: none could be backed by a source. What backs the sales is the buyers above.<br>else: The report gives no figure for the size of the market or its growth: none could be backed by a source. |

#### `lede.unit` version 1

Rule `ch.unit`.

| Part | Words |
|---|---|
| `text` | The steps the work goes through, how much the unit can do, the site, what it buys and who does the work. |

#### `picture.process` version 1

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | when `slowestSaid`: The [do?work\|product] goes through {steps.n} steps; {slowest} is the slowest<br>else: The steps the [do?work\|product] goes through |
| `note` | when `slowestSaid`: {slowest.why}. [one?The proprietor has\|The partners have] confirmed the unit will run this way.<br>else: [one?The proprietor has\|The partners have] confirmed the unit will run this way. |
| `head.step` | Step |
| `head.what` | What happens |
| `slow` | Slowest step: sets the day’s output |

#### `table.capacity` version 2

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | How much it can do |
| `head.what` | [do?Service\|Product] |
| `head.month` | At full running, a month |
| `note` | when `years3`: A new unit rarely runs full at once: the plan uses {use.1} of this in the first year and {use.3} from the third (Chapter 7).<br>else: A new unit rarely runs full at once: the plan uses {use.1} of this in the first year (Chapter 7). |

#### `table.operating` version 2

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | How it runs |

#### `pack.usual` version 2

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `text` | {pack.usual} |

#### `table.site` version 2

Rule `ch.site`.

| Part | Words |
|---|---|
| `title` | The site |

#### `table.inputs-people` version 2

Rule `ch.inputs`.

| Part | Words |
|---|---|
| `inputs` | What it buys, and from whom |
| `people` | Who does the work |

### The report's words: the risks, the assumptions, the close and Annex B (Chapters 10 to 12)

`close.json`, dated 22-11-2026. Words only. Changed from SPEC4 where its words claimed what the facts do not hold: the interest rate is the owners' own figure, not the lender's; the costs that move with sales are the owners' estimate, with nothing said of how it was made. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 334–369 and 422–424), as Rahul read it (docs/REPORT-REVIEW.md §11). The assumptions' reasons come from engine/data/report.json, each as the site states it.

#### `lede.risks` version 1

Rule `ch.risks`.

| Part | Words |
|---|---|
| `text` | Each risk, what it would hit, the first sign that it is happening, and what is done about it. |

#### `table.risks` version 3

Rule `ch.risks`.

| Part | Words |
|---|---|
| `head.risk` | Risk, and what it would hit |
| `head.sign` | First sign |
| `head.do` | What is done |
| `hits` | Hits: |

#### `lede.assume` version 1

Rule `ch.assume`.

| Part | Words |
|---|---|
| `text` | Every figure in this report follows from these. Each says its value and what backs it: a paper, the owners’ own estimate, or an assumption with its reason. |

#### `table.assumptions` version 2

Rule `ch.assume`.

| Part | Words |
|---|---|
| `head.what` | What |
| `head.value` | Value |
| `head.backs` | What backs it |
| `start` | When sales start |
| `start.backs` | [one?The proprietor’s\|The partners’] plan (Chapter 5)[payFromSale?; the first instalment falls in the same month\|] |
| `capacity` | How much the unit can do at full running |
| `capacity.value` | {units} {unit} a month of {product} |
| `capacity.backs` | when `quote.machinery`: The line as quoted, on the {quote.machinery}<br>else: [one?The proprietor’s\|The partners’] own figure |
| `use` | Share of the capacity used |
| `use.in` | in |
| `use.from` | from |
| `use.backs` | when `assumed.utilisation`: Assumed ({why.utilisation})<br>else: [one?The proprietor’s\|The partners’] own plan |
| `prices` | Prices |
| `prices.value` | {price} a {unit}, {product} |
| `prices.backs` | [one?The proprietor’s\|The partners’] price, set against what buyers pay today (Chapter 3); [pricesFlat?held flat in every year\|rising by {price.growth} a year] |
| `variable` | Materials and other costs that move with sales |
| `variable.value` | {var} of sales |
| `variable.backs` | [one?The proprietor’s\|The partners’] own estimate; not yet on quotations |
| `fixed` | Fixed costs in a full first year |
| `fixed.value` | {fixed}, growing {fixed.growth} a year |
| `fixed.backs` | when `assumed.simpleFixedGrowth`: [one?The proprietor’s\|The partners’] own estimate: staff, rent, the fixed part of power, upkeep. The growth is assumed ({why.simpleFixedGrowth})<br>else: [one?The proprietor’s\|The partners’] own estimate: staff, rent, the fixed part of power, upkeep |
| `days` | Days of stock, of credit to buyers, of credit from suppliers |
| `days.value` | {days.stock} of stock, {days.debtors} to buyers, {days.creditors} from suppliers |
| `days.backs` | when `assumed.days`: Assumed ({why.days})<br>else: [one?The proprietor’s\|The partners’] own figures |
| `wcUsed` | The working-capital limit |
| `wcUsed.value` | {shown.wcUsed} |
| `wcUsed.backs` | Assumed ({why.wcUsed}) |
| `rate` | Interest rate |
| `rate.value` | {rate} a year |
| `rate.backs` | [one?The proprietor’s\|The partners’] own figure; the sanction letter decides |
| `drawings` | Money [one?the proprietor takes\|the partners take] out |
| `drawings.value` | {shown.drawings} |
| `drawings.backs` | Assumed: none given. Money taken out would lower the cash for the loan |
| `tax` | Tax |
| `tax.value` | {shown.tax} |
| `tax.backs` | At the rates for a {taxBy} |
| `assets` | Building and machines |
| `assets.value` | {building} and {machinery} |
| `assets.backs` | when `quotes`: On the {quote.building}; and on the {quote.machinery}<br>when `quote.machinery`: The machines on the {quote.machinery}; the building [one?the proprietor’s\|the partners’] own figure<br>when `quote.building`: The building on the {quote.building}; the machines [one?the proprietor’s\|the partners’] own figure<br>else: [one?The proprietor’s\|The partners’] own figures |
| `cases` | How much worse the cases in Chapter 9 go |
| `cases.value` | {case.label}: {case.says} |
| `cases.backs` | Assumed: sizes chosen for this kind of business, to be set from a dated source |

#### `close` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the business pays the bank with room in every year, and Chapter 9 shows how much room is left if things go worse.<br>when `reading.tight`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the loan is paid in every year, with the least room in {dscr.low.fy}; Chapter 9 shows the money [one?{who}\|the partners] would need to find if things go worse.<br>else: [one?The proprietor asks\|The partners ask] a term loan of {loan} for a project costing {cost}. On what the figures assume, the cash falls short of what is owed in {dscr.low.fy}; the report shows where, and by how much. |

#### `table.open` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Still to be done |
| `head.what` | What |
| `head.who` | Who |
| `head.by` | By when |

#### `table.papers` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Papers with this report |
| `head.what` | Paper |
| `head.date` | Dated |

#### `is-and-is-not` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `is.title` | What this report is |
| `is` | [one?The proprietor’s\|The partners’] own project report, made using Arthaganit. Arthaganit works out every figure from the facts [one?{who}\|the partners] gave; the words are [one?{who}’s\|the partners’] own or chosen for them, and confirmed by them. |
| `not.title` | What it is not |
| `not` | Not an opinion on the loan, a valuation, an audit or an independent study. Facts given as [one?{who}’s\|the partners’] own estimate are not checked by Arthaganit. The lender decides. |

#### `declaration` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Declaration |
| `text` | [one?I declare\|We declare] that the facts in this report are true to the best of [one?my\|our] knowledge, that the papers with it are true copies, and that [one?I\|we] will tell the lender of any change before sanction. |
| `place` | Place and date |

#### `table.machines` version 2

Rule `annex.b`.

| Part | Words |
|---|---|
| `head.what` | Machine |
| `head.does` | What it does |
| `head.priced` | Priced on |

#### `photos` version 2

Rule `annex.b`.

| Part | Words |
|---|---|
| `title` | Photographs |
| `none` | To be added by the borrower |

### The report's words: the cover and the summary

`cover-summary.json`, dated 22-11-2026. The words of the report's first two pages. A phrase is a string, or variants whose first true one is printed; [x?a|b] picks by a condition; {slot} is filled by report-compose.ts. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 426–490), as Rahul read it (docs/REPORT-REVIEW.md §11). Words only: every figure fills a slot from the engine, every borrower's word a slot from their facts.

#### `words` version 1

Rule `summary`.

| Part | Words |
|---|---|
| `written.lead.one` | One buyer has |
| `written.lead.many` | {count} buyers have |
| `written.few.none` | none of the buyers has |
| `written.few.one` | one of the buyers has |
| `written.few.many` | {count} of the buyers have |
| `offer.make.one` | one product |
| `offer.make.many` | {count} products |
| `offer.do.one` | one service |
| `offer.do.many` | {count} services |
| `points.one` | {count} point |
| `points.many` | {count} points |
| `months.one` | {count} month |
| `months.many` | {count} months |
| `and` | and |

Data: `{"count":["none","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"]}`

#### `cover` version 3

Rule `cover`.

| Part | Words |
|---|---|
| `request.label` | The request |
| `request` | [wc?A term loan of {loan} and a working-capital limit of {wc}, for a project costing {cost}\|A term loan of {loan}, for a project costing {cost}] |
| `who.label` | [one?Proprietor\|Partners] |
| `date.label` | Date |
| `report.label` | Report |
| `report` | No. {report.no}, version {report.v} |
| `specimen` | Specimen · a fictional business |
| `foot` | Prepared by [one?the proprietor\|the partners]. Made using Arthaganit |

#### `contents` version 3

Rule `cover`.

| Part | Words |
|---|---|
| `title` | Contents |
| `summary` | Summary |
| `annex` | Annex |

#### `summary.request` version 2

Rule `summary`.

| Part | Words |
|---|---|
| `kick` | Summary |
| `title` | {oneLine}, at {address} |
| `text` | {name} asks [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. [one?{promoter.name}, the proprietor, brings\|The partners bring] {promoter}, {promoter.pct} of the cost. Sales start in {start}. |

#### `summary.size` version 3

Rule `summary`.

| Part | Words |
|---|---|
| `title` | How big the business is in its first year |
| `note` | Each cost peels off the year’s sales in turn; what is left is the profit kept. Figures in ₹ lakh. |
| `head.what` | In {fy.1} |
| `head.amount` | ₹ lakh |
| `sales` | Sales |
| `variable` | Materials and other costs |
| `fixed` | Fixed costs |
| `depreciation` | Depreciation |
| `preliminary` | Preliminary write-off |
| `tlInterest` | Term-loan interest |
| `wcInterest` | Working-capital interest |
| `guaranteeFee` | Guarantee fee |
| `tax` | Tax |
| `end` | when `profit1`: Profit after tax, kept<br>else: Loss after tax: the costs use up all the sales; [one?the proprietor carries\|the partners carry] it |

Data: `{"peels":["variable","fixed","depreciation","preliminary","tlInterest","wcInterest","guaranteeFee","tax"]}`

#### `summary.money` version 2

Rule `summary`.

| Part | Words |
|---|---|
| `cost` | What the project costs |
| `loan` | Term loan asked |
| `promoter` | [one?The proprietor brings\|The partners bring] |
| `wc` | Working-capital limit asked |

#### `summary.repay` version 3

Rule `summary`.

| Part | Words |
|---|---|
| `kick` | Can it repay? |
| `low` | Lowest year, {dscr.low.fy} |
| `avg` | Over the loan |
| `part` | Over the loan without {dscr.part.fy}, the last part year |
| `head.what` | Debt service cover |
| `head.is` | Times |
| `head.usual` | Lenders usually look for |
| `note` | Dashes in the drawing: what lenders usually look for. |

#### `summary.favour` version 2

Rule `summary.favour`.

| Part | Words |
|---|---|
| `title` | In its favour |
| `low` | when `lowAbove`: In every year the business earns at least {dscr.low} times what it owes the bank, above the usual {level.low}. |
| `severe` | when `severeSafe`: Even if things go much worse, the business does not run out of cash in any year. |
| `written` | when `written`: {written.lead} put it in writing: {written.names}. |
| `trade` | [one?The proprietor knows\|The partners know] the trade: {past}. |
| `bep` | when `bepFalls`: Break-even falls from {bep.1} of sales in the first year to {bep.3} by the third. |
| `quotes` | when `quotes`: The building and the machines are priced on dated quotations. |

Data: `{"see":{"low":"repay","severe":"cases","written":"buyers","trade":"people","bep":"sales","quotes":"cost"},"most":5}`

#### `summary.watch` version 2

Rule `summary.watch`.

| Part | Words |
|---|---|
| `title` | To watch |
| `low` | when `!lowAbove`: In {dscr.low.fy} the business earns {dscr.low} times what it owes the bank, below the usual {level.low}. |
| `bep` | when `bepOver`: The first year’s sales stop short of break-even, which needs {bep.1} of them: a loss [one?{who}\|the partners] must carry. |
| `down` | when `downShort`: If things go worse, cash runs short by {down.short} in {down.short.first}. {respond.down}. |
| `severe` | when `severeShort`: If things go much worse, cash runs short by {severe.short} in {severe.short.first}. {respond.severe}.<br>else: If things go much worse, the cover falls to {severe.low} in {severe.low.fy}. |
| `written` | The first year needs {use.1} of capacity sold; {written.few} put it in writing. |
| `risk` | {risk.1}. |

Data: `{"see":{"low":"repay","bep":"sales","down":"cases","severe":"cases","written":"buyers","risk":"risks"},"most":5}`

#### `summary.todo` version 2

Rule `summary.todo`.

| Part | Words |
|---|---|
| `title` | Still to be done |
| `close` | This summary states what the report finds. It gives no opinion on the loan: the lender decides. |

Data: `{"see":"close"}`

### The report's words: the money (Chapters 5 to 9 and Annex A)

`money.json`, dated 22-11-2026. Words only. A finding prints only when its condition holds on the engine's figures; none true, the plain title. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 291–332 and 371–421), as Rahul read it (docs/REPORT-REVIEW.md §11). Every figure fills a slot from the engine.

#### `picture.timeline` version 1

Rule `ch.timeline`; only when `beforeSales`.

| Part | Words |
|---|---|
| `title` | {mor} months from the first draw of the loan to the first sale |
| `note` | The loan’s dates are worked out by Arthaganit; the steps between are [one?{who}’s\|the partners’] plan. |
| `head.when` | When |
| `head.what` | What happens |
| `drawn` | Loan first drawn |
| `sale` | [payFromSale?First sales; instalments begin\|First sales] |

#### `timeline.reading` version 2

Rule `ch.timeline`.

| Part | Words |
|---|---|
| `text` | when `beforeSales` and `idcAdded`: In these months the unit earns nothing. The interest due on the loan meanwhile, {idc}, is added to the loan and counted in the cost of the project.<br>when `beforeSales`: In these months the unit earns nothing. The interest due on the loan meanwhile, {idc}, is paid by [one?{who}\|the partners] and counted in the cost of the project.<br>else: Sales start in {start}, the month the loan is first drawn: there are no months without earnings. |

#### `picture.money-in-out` version 1

Rule `ch.cost`.

| Part | Words |
|---|---|
| `title` | [one?The proprietor pays\|The partners pay] {promoter.pct} of the cost; the bank is asked for the rest |
| `uses` | What the money buys |
| `funds` | Who pays |
| `head.amount` | ₹ lakh |
| `head.backs` | What backs it |
| `building` | when `quote.building`: On the {quote.building}<br>else: [one?The proprietor’s\|The partners’] own figure |
| `machinery` | when `quote.machinery`: On the {quote.machinery}<br>else: [one?The proprietor’s\|The partners’] own figure |
| `idc` | when `idcAdded`: Before the first sale; added to the loan<br>else: Before the first sale; paid by [one?{who}\|the partners] |
| `margin` | [one?The proprietor’s\|The owners’] share of the money held in stock and owed by buyers |
| `promoter` | [one?The proprietor\|The partners] |
| `promoter.note` | {promoter.pct} of the cost |
| `loan` | Term loan from the bank |
| `loan.note` | Repaid in {n} [monthly?monthly\|quarterly] instalments |
| `earnings` | The business’s own earnings |
| `earnings.note` | The interest before the first sale, paid from today’s business |
| `subsidy` | Capital subsidy |
| `unsecured` | Unsecured loans |
| `own` | [one?The proprietor’s\|The partners’] own figure |
| `worked` | Worked out by Arthaganit |
| `total` | Cost of the project, and the money that meets it |

#### `cost.loan` version 2

Rule `ch.cost`.

| Part | Words |
|---|---|
| `text` | The term loan of {loan} is repaid in {n} [monthly?monthly\|quarterly] instalments from {first}, the first of {instalment}, at {rate} a year. |

#### `cost.wc` version 2

Rule `ch.cost`; only when `wc`.

| Part | Words |
|---|---|
| `text` | Alongside, the bank is asked for a working-capital limit of {wc}: money the unit draws as it needs, to carry stock and to wait for buyers to pay. Its size follows from the days of stock and credit in Chapter 11. |

#### `lede.sales` version 1

Rule `ch.sales`.

| Part | Words |
|---|---|
| `text` | What the unit sells each year, what that costs, and what is left. Break-even is the level of sales at which the business makes neither a profit nor a loss. |

#### `table.sales-profit` version 1

Rule `ch.sales`.

| Part | Words |
|---|---|
| `title` | when `profit1` and `patGrows`: A profit from the first year, {fy.1}, growing as the unit fills<br>when `profit1`: A profit from the first year, {fy.1}<br>when `profit2`: A loss in the first year, {fy.1}; a profit from the second<br>else: Sales and profit, year by year |
| `note` | [pricesFlat?Prices are held where they are in every year\|Prices rise by {price.growth} a year]; fixed costs grow by {fixed.growth} a year. |
| `head` | ₹ lakh, unless stated |
| `use` | Share of capacity used |
| `sold` | Sold, {unit} |
| `price` | Price, ₹ a {unit} |
| `product.sales` | Sales |
| `sales` | Sales |
| `variable` | Materials and other costs that move with sales |
| `fixed` | Fixed costs: staff, rent, upkeep |
| `pbdit` | Earnings before interest, depreciation and tax |
| `tlInterest` | Interest on the term loan |
| `tlInterestNew` | Interest on the new term loan |
| `tlInterestRunning` | Interest on loans already running |
| `wcInterest` | Interest on the working-capital limit |
| `guaranteeFee` | Guarantee fee |
| `depreciation` | Depreciation |
| `preliminary` | Preliminary expenses written off |
| `pbt` | Profit before tax |
| `tax` | Tax |
| `pat` | Profit after tax |

#### `picture.sales-breakeven` version 1

Rule `ch.sales`.

| Part | Words |
|---|---|
| `title` | when `bepClearLater`: The first year’s sales stop short of break-even; from the second year they clear it<br>when `bepAllClear` and `bepFallsEach`: Sales clear break-even in every year, by more each year<br>when `bepAllClear`: Sales clear break-even in every year<br>else: Sales against break-even, year by year |
| `note` | Each year’s sales against the sales it needs to break even, and break-even as a share of that year’s sales. |
| `head` | ₹ lakh, unless stated |
| `sales` | Sales |
| `bepSales` | Sales needed to break even |
| `bepPct` | Break-even, share of sales |

#### `worth.reading` version 2

Rule `ch.sales`; only when `irr`.

| Part | Words |
|---|---|
| `text` | Taken over the years of the loan, the project earns back its cost with a return of {irr.project} a year (its internal rate of return); the loan costs {rate}. A.7 gives the working. |

#### `lede.repay` version 1

Rule `ch.repay`.

| Part | Words |
|---|---|
| `text` | Lenders measure this with the debt service coverage ratio, the DSCR: the cash a year’s business leaves to pay the loan, divided by what the bank is owed that year in interest and instalments. At one the business earns just enough; lenders usually look for at least {level.low} in any one year and {level.avg} over the whole loan. |

#### `picture.cover-by-year` version 3

Rule `ch.repay`.

| Part | Words |
|---|---|
| `title` | when `reading.comfortable`: The business covers what it owes the bank with room in every year<br>when `reading.tight`: Enough to pay in every year; the room is thin in {dscr.low.fy}<br>else: In {dscr.low.fy} the business cannot pay from its own cash |
| `note` | DSCR, times: each year against what lenders usually look for in any one year ({level.low}), and over the whole loan against the usual {level.avg}. At {just} the business earns just enough. |
| `head` | Times |
| `dscr` | DSCR |
| `over` | Over the loan |
| `part` | Over the loan without {dscr.part.fy}, the last part year |

#### `reading.dscr` version 3

Rule `ch.repay`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable`: In every year the business earns at least {dscr.low} times what it must pay the bank, above the {level.low} lenders usually look for. Over the whole loan it earns {dscr.avg} times what is due, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, which counts a whole year’s cash against only the instalments that fall in it, it earns {dscr.avg.part} times; lenders read both.]<br>when `reading.tight` and `lowFirst`: The business can pay in every year, but the first year is thin: in {dscr.low.fy} it earns {dscr.low} times what it must pay, [lowAbove?above\|below] the {level.low} lenders usually look for in any one year. Over the whole loan it earns {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, it earns {dscr.avg.part} times; lenders read both.] Chapter 9 shows what happens if the first year goes worse.<br>when `reading.tight`: The business can pay in every year, with the least room in {dscr.low.fy}: {dscr.low} times what it must pay, [lowAbove?above\|below] the {level.low} lenders usually look for in any one year. Over the whole loan it earns {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, it earns {dscr.avg.part} times; lenders read both.]<br>else: In {dscr.low.fy} the business does not earn enough to pay the bank: it earns {dscr.low} times what is due. The gap must come from the owners, or the loan’s size or term must change before it is asked for. |

#### `table.cash-for-loan` version 2

Rule `ch.repay`.

| Part | Words |
|---|---|
| `title` | Where the cash for the loan comes from, and what is owed |
| `note` | The cover each year is the first total divided by the second. |
| `head` | ₹ lakh |
| `pat` | Profit after tax |
| `depreciation` | add back depreciation, which is not paid out |
| `preliminary` | add back preliminary expenses written off, which are not paid out |
| `tlInterest` | add back interest on the term loan |
| `tlInterestNew` | add back interest on the new term loan |
| `tlInterestRunning` | add back interest on loans already running |
| `other` | add back the rest, as the lender counts it |
| `available` | Cash left to pay the loan |
| `interest` | Interest on the term loan |
| `principal` | Instalments of the loan |
| `principalNew` | Instalments of the new loan |
| `principalRunning` | Instalments of loans already running |
| `service` | Owed to the bank in the year |

#### `lede.cases` version 2

Rule `ch.cases`.

| Part | Words |
|---|---|
| `text` | Each of the {cases.n} cases is worked again in full: what changes, what happens to the cover and the cash, and what [one?{who}\|the partners] would do. |

#### `picture.three-cases` version 2

Rule `ch.cases`.

| Part | Words |
|---|---|
| `title` | when `severeSafe`: The loan is paid in every year in all {cases.n} cases<br>when `downSafe`: Paid in every year if things go worse; not if they go much worse<br>else: The cover in each case, year by year |
| `note` | when `lateCases`: DSCR, times, by year, in each case. A late start moves the last instalments into one more year.<br>else: DSCR, times, by year, in each case. |
| `head` | Times |

#### `table.cases` version 3

Rule `ch.cases`.

| Part | Words |
|---|---|
| `head.case` | Case, and what changes |
| `head.low` | Lowest year’s DSCR |
| `head.avg` | DSCR over the loan |
| `head.cash` | Cash at the lowest year end |
| `head.do` | What [one?{who}\|the partners] would do |
| `base.why` | [one?As the proprietor plans it\|As the partners plan it] |
| `base.do` | As planned |
| `short` | short, first in |
| `without` | {avg} without {fy} |
| `note` | Cash in ₹ lakh. Each case moves only what it names; the tax, the working capital and the cash all follow from it. How big each case is, is assumed for this kind of business (Chapter 11). |

#### `lede.annexA` version 1

Rule `annex.a`.

| Part | Words |
|---|---|
| `text` | The full statements, in rupees, year by year. Sales by product are in Chapter 7. |

#### `statement.pl-bs` version 2

Rule `annex.a`.

| Part | Words |
|---|---|
| `pl` | Profit and loss |
| `bs` | Balance sheet, at each year end |

Data: `{"pl":"A.1","bs":"A.2"}`

#### `statement.cf-dscr` version 2

Rule `annex.a`.

| Part | Words |
|---|---|
| `cf` | Cash flow |
| `dscr` | Debt service coverage, as the lender works it |

Data: `{"cf":"A.3","dscr":"A.4"}`

#### `statement.ratios-worked` version 2

Rule `annex.a.ratios`.

| Part | Words |
|---|---|
| `title` | Key ratios, worked out |
| `lede` | Each ratio is set out as a sum on paper. The lines above the rule are added; the lines below it are added; the top is divided by the bottom. Every line is copied from the statements, in rupees, so it can be found there. Rupees are rounded, so a total can differ by a rupee from its lines added. |
| `divided` | divided by |
| `usual.least` | Usual for a new loan: at least |
| `usual.most` | Usual for a new loan: at most |
| `from` | Lines from |
| `not` | Not counted |
| `bs` | the balance sheet, A.2 |
| `pl` | profit and loss, A.1 |
| `a4` | A.4, where each side is built up |
| `currentRatio` | Current ratio |
| `currentRatio.what` | What the business owns that turns to cash within a year, against what it owes within a year. |
| `currentRatio.top` | Owns, turning to cash within a year |
| `currentRatio.bottom` | Owes within a year |
| `debtEquity` | Term loan ÷ net worth |
| `debtEquity.what` | What the bank has lent for every rupee the owners have in the business. |
| `tolTnw` | Total outside liabilities ÷ net worth |
| `tolTnw.what` | All the business owes to others, for every rupee the owners have in it. |
| `tolTnw.top` | Owed to others |
| `interestCover` | Interest cover |
| `interestCover.what` | How many times the profit before interest and tax pays the year’s interest. |
| `interestCover.top` | Profit before interest and tax |
| `interestCover.bottom` | All interest |
| `netMarginPct` | Net profit margin |
| `netMarginPct.what` | What is left as profit after tax from each rupee of sales, as a per cent: the top divided by the bottom. |
| `facr` | Net fixed assets ÷ term loan |
| `facr.what` | The building and machines, after wear, against the term loan still owed. |
| `facr.none` | Loan repaid |
| `dscr` | Debt service coverage (DSCR) |
| `dscr.what` | The cash the year leaves to pay the loan, against what the bank is owed that year. |
| `stock` | Stock |
| `debtors` | Debtors |
| `cash` | Cash and bank |
| `wcLoan` | Working-capital loan |
| `creditors` | Creditors |
| `termLoan` | Term loan |
| `netWorth` | Net worth |
| `unsecured` | Unsecured loans |
| `pbt` | Profit before tax |
| `tlInterest` | Interest on the term loan |
| `wcInterest` | Interest on working capital |
| `guaranteeFee` | Guarantee fee |
| `pat` | Profit after tax |
| `sales` | Sales |
| `netBlock` | Net fixed assets |
| `available` | Cash available (A) |
| `service` | Debt service (B) |

Data: `{"no":"A.5","work":[{"id":"currentRatio","from":"bs","level":"currentRatio","top":["stock","debtors","cash"],"bottom":["wcLoan","creditors"]},{"id":"debtEquity","from":"bs","level":"debtEquity","top":["termLoan"],"bottom":["netWorth"]},{"id":"tolTnw","from":"bs","level":"tolTnw","top":["unsecured","termLoan","wcLoan","creditors"],"bottom":["netWorth"]},{"id":"interestCover","from":"pl","level":"interestCover","top":["pbt","tlInterest","wcInterest","guaranteeFee"],"bottom":["tlInterest","wcInterest","guaranteeFee"]},{"id":"netMarginPct","from":"pl","pct":true,"top":["pat"],"bottom":["sales"]},{"id":"facr","from":"bs","level":"facr","top":["netBlock"],"bottom":["termLoan"]},{"id":"dscr","from":"a4","level":"dscrLowest","top":["available"],"bottom":["service"]}]}`

#### `statement.wc-worth-repay` version 2

Rule `annex.a`.

| Part | Words |
|---|---|
| `wc` | Working capital |
| `worth` | The project’s return, discounted |
| `schedule` | Repayment of the term loan |
| `fy` | Year |
| `interest` | Interest |
| `principal` | Principal |
| `closing` | Owed at the year end |
| `worth.what` | Cash out and in |
| `worth.amount` | ₹ |
| `worth.irr` | Return a year on the project (internal rate of return) |

Data: `{"wc":"A.6","worth":"A.7","schedule":"A.8"}`
