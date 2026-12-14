# The report library

Generated from `engine/data/report/` by `npm run rules-doc`; edit the data file, not this page.

The project report's form, the trades' cases of things going worse, and every piece of its wording: 75 pieces in 5 files. `engine/report-compose.ts` fills each `{slot}` from the engine's figures or the borrower's own facts, `[x?a|b]` picks a or b by the condition x (`!x` for its opposite), and a part with variants prints its first true one. A fact that is missing drops the sentence that needs it and is listed. The specimen for three fictional businesses is at /project-report/specimen/.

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
| 9 | If things go [better?better or worse\|worse] | always |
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
| `summary.todo` | always | Documents still to come and items still open. |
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
| `ch.repay.ratios` | always | A term loan: every ratio a lender reads, year by year, each with a line on what it means, against the usual level where lenders set one (RATIOS). |
| `ch.monthly` | always | The Professional report (levels.json): the first year from the first sale, month by month, each month's cash against what falls due, worked twice (engine/report-month.ts) and withheld with its reason when the two ways differ. |
| `ch.timeline.milestones` | `level.professional` | The Professional report: the dates that matter, from the loan's first draw to its last instalment, each from the engine's schedule. |
| `ch.cost.facilities` | `level.professional` | The Professional report: each loan and limit, with its amount, rate and how it is repaid. |
| `ch.cases` | always | A term loan: the cases from the trade's rule file, each worked again in full. |
| `ch.risks` | always | Every report: each risk with what it hits, an early sign and a response (who acts and the case that tests it stay in the data). |
| `ch.assume` | always | Every report: each assumption with its value and what backs it, in words. |
| `ch.close` | always | Every report. |
| `annex.a` | always | Every report: the full statements, less those a chapter already gives. |
| `annex.a.ratios` | always | Every report with a balance sheet: each key ratio worked as a sum, every line copied from the statements. |
| `annex.b` | `machines` | A unit with machines. |
| `pack` | `pack` | The trade's own words from its pack (engine/data/report/trades/): the trade, how such units usually run, how buyers buy and pay, the documents it needs and the risks it usually watches; general to the trade, said so on the page (LIB2). |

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
| Better | sales +10%; materials -2 points of sales | sales {volume} above the plan, and materials {variable} less of sales |
| Worse | sales -10%; materials +2 points of sales | sales {volume} lower and materials {variable} more of sales |
| Much worse | sales -20%; materials +4 points of sales; sales start 3 months late | sales {volume} lower, materials {variable} more of sales, sales starting {late} late |

### A unit that does a service: its cases of things going worse

Dated 22-11-2026, assumed. Assumed: sizes chosen for this kind of business, to be set from a dated source. The report says so beside them (Chapter 11). Source: SPEC4's laundry case (docs/design-reference/report-specimen-4/cases.cjs). The sizes are not yet from a dated source.

| Case | What changes | In the report's words |
|---|---|---|
| As planned | nothing: the plan |  |
| Better | sales +10%; materials -2 points of sales | work {volume} above the plan, and running costs {variable} less of sales |
| Worse | sales -10%; materials +2 points of sales | work {volume} lower and running costs {variable} more of sales |
| Much worse | sales -20%; sales start 3 months late; rate +1 points | work {volume} lower, the rates {rate} higher, the first work {late} late |

## The trade packs

How units of each kind usually work, printed in Chapters 2, 3, 4 and 10 as general to the trade, never as the borrower's fact. Drafted at build time and fixed by hand (D-DOC-25); no figure in their words.

### Corrugated boxes and cartons

`corrugated-boxes.json`, makes goods, dated 26-11-2026, review by 26-11-2027, drafted. Drafted at build time (D-DOC-25) from how such units usually run, read and fixed by hand; the rules each document rests on are named in `sources`. General to the trade, never this borrower's fact: the report says so beside each.

| Part | Words |
|---|---|
| `trade` | when `expansion`: A box plant that adds machines usually does so because its buyers want more sizes, more layers or printing it cannot yet give. The buyers are already known; what the new line has to prove is that it can deliver on time at the new volume.<br>else: Corrugated boxes carry almost everything that is sold packed: food, medicines, electrical goods, parts. Every factory that ships goods needs boxes cut to its own sizes, often at short notice, so a plant close to its buyers wins on delivery and on boxes made to order. |
| `usual` | Units of this kind usually find that the single facer, the machine that makes the fluted sheet, sets the day’s output. Kraft paper is most of the cost and its price moves with waste paper and pulp, so the margin is made or lost in buying paper well and in how quickly a rise is passed on to buyers. |
| `buyers` | when `expansion`: A plant that already sells usually fills new capacity first from its own buyers’ other sizes, then from the next factories in the same industrial area.<br>else: Box plants usually sell to factories nearby, each ordering its own sizes; a new plant starts with a few buyers it knows and grows by the next factory in the same industrial area. A few buyers often take most of the sales, so losing one shows at once. |
| `terms` | Factories usually buy boxes on a month’s credit or more; paper mills and dealers usually give less, so the unit pays for its kraft paper before it is paid for its boxes, and the working capital carries the gap. |
| `process` | Paper reels in: Kraft paper stored dry, by strength<br>Corrugation: The single facer makes the fluted sheet<br>Pasting: Sheets pasted into board of as many layers as the box needs<br>Cutting and creasing: Board cut to size and creased to the box’s design<br>Printing: The buyer’s name and marks, when asked<br>Slotting and stitching: Flaps slotted; the box stitched or glued<br>Bundling: Counted, bundled and loaded by order |

| Paper | Why | Source |
|---|---|---|
| Udyam registration | The unit’s identity as a small enterprise, for lenders and government schemes; online and free. | Udyam registration: online, free, on self-declaration (https://udyamregistration.gov.in/), checked |
| The Indian Standard for corrugated boxes | Not needed to sell, but many factories buy boxes tested to it: the strength of the board, its layers and how much load it carries. | IS 2771 (Part 1), Corrugated fibreboard boxes: Specification (Bureau of Indian Standards); title and status not yet found on bis.gov.in (https://www.bis.gov.in/), to check |
| Factory, pollution and fire permissions | Set by the state, by the number of workers and the power used; to be confirmed with the state’s offices for this unit. | State rules for factories, pollution consent and fire safety: they differ by state and by the unit's size; confirm with the state's offices for this unit, to check |

| Usual risk | First sign | Not shown when the borrower's risks name |
|---|---|---|
| Kraft paper costs more | Mills raising paper prices month after month | paper, kraft |
| A large buyer moves to another plant | That buyer’s orders falling, or new sizes going elsewhere | buyer moves, large buyer, cuts its orders, one buyer |
| Buyers stretch their credit | Payments coming later than the days agreed | pay later, paying after, credit |
| Damp weakens stock and boxes in the rains | Boxes returned as soft or crushed | damp, rain, monsoon |

### Ready-made garments

`garments.json`, makes goods, dated 26-11-2026, review by 26-11-2027, drafted. Drafted at build time (D-DOC-25) from how such units usually run, read and fixed by hand; the rules each document rests on are named in `sources`. General to the trade, never this borrower's fact: the report says so beside each.

| Part | Words |
|---|---|
| `trade` | when `expansion`: A garment unit that adds machines usually does so because its buyers have more work than its line can stitch. The buyers are known; what the new line has to prove is the same quality and the same delivery dates at the larger size.<br>else: Ready-made garments are made by many small units, most working to orders from a brand, an exporter or a wholesaler. A unit wins and keeps work by delivering on the day promised, to the size chart, with few pieces sent back. |
| `usual` | Units of this kind usually find that stitching sets the day’s output, and that the line grows faster over its first months as the tailors learn each style. After fabric, the tailors’ wages are the cost that matters most, and the work is seasonal: orders rise before the festivals and the school term. |
| `buyers` | when `expansion`: A unit that already sells usually fills new machines first with more work from its own buyers, then with a second exporter or wholesaler.<br>else: A new garment unit usually starts with job work or orders from a few wholesalers or exporters, and adds its own label only once the line runs steadily. |
| `terms` | Wholesalers and exporters usually pay after delivery, often a month or more later; fabric dealers give some credit to buyers they know, so the working capital carries fabric, the line and the buyers’ credit. |
| `process` | Fabric in: Checked for flaws and shade, stored by lot<br>Cutting: Laid in layers and cut to the pattern<br>Stitching: On single-needle and overlock machines, in a line<br>Checking: Each piece checked; faults sent back to the line<br>Finishing: Threads trimmed, pieces pressed<br>Packing: Tagged, folded and packed by size |

| Paper | Why | Source |
|---|---|---|
| Udyam registration | The unit’s identity as a small enterprise, for lenders and government schemes; online and free. | Udyam registration: online, free, on self-declaration (https://udyamregistration.gov.in/), checked |
| Factory or shop registration, and labour registrations | Set by the state and by the number of workers; to be confirmed with the state’s offices for this unit. | State rules for factories, shops and labour registrations: they differ by state and by the number of workers; confirm with the state's offices for this unit, to check |

| Usual risk | First sign | Not shown when the borrower's risks name |
|---|---|---|
| Orders thin out between seasons | No new order booked a month before the season | season, festival |
| Trained tailors leave | More than one tailor gone in a month | tailor, worker, labour |
| A buyer rejects a lot | Pieces sent back above the usual share | reject, quality, sent back |
| Buyers stretch their credit | Payments coming later than the days agreed | pay later, paying after, credit |

### Commercial laundry

`laundry.json`, a service, dated 26-11-2026, review by 26-11-2027, drafted. Drafted at build time (D-DOC-25) from how such units usually run, read and fixed by hand; the rules each document rests on are named in `sources`. General to the trade, never this borrower's fact: the report says so beside each.

| Part | Words |
|---|---|
| `trade` | Hotels and hospitals wash linen every day, and fewer of them now keep a laundry of their own: the machines, the space and the staff cost more than sending it out. A laundry that picks up and returns on time, keeps each buyer’s linen apart and loses little wins the buyer for years. |
| `usual` | Laundries of this kind usually find that pressing, not washing, sets the day’s output; water, power and fuel together are the costs that move. Work comes daily and must go back on time, so pickups and the van’s round matter as much as the machines. |
| `buyers` | A new commercial laundry usually starts with a few buyers who know the promoter, and grows by the second and third hotel or hospital on the same round. |
| `terms` | Hotels and hospitals usually pay a monthly bill, a month or more after the work; water, power and fuel are paid as used, so the working capital carries a month of costs. |
| `process` | Pickup: Weighed and tagged at the buyer’s door<br>Sorting: By buyer, fabric and soiling; hospital linen kept apart<br>Washing: In washer-extractors, by programme<br>Drying: Tumble-dried, towels and covers<br>Pressing: Sheets through the flatwork ironer<br>Return: Folded, counted and delivered |

| Paper | Why | Source |
|---|---|---|
| Udyam registration | The unit’s identity as a small enterprise, for lenders and government schemes; online and free. | Udyam registration: online, free, on self-declaration (https://udyamregistration.gov.in/), checked |
| Trade licence and consent for waste water | From the city and the state pollution board; they differ by place, to be confirmed for this unit. | Local body trade licence, and the state pollution board's consent for waste water: they differ by state and city; confirm with the offices for this unit, to check |

| Usual risk | First sign | Not shown when the borrower's risks name |
|---|---|---|
| Water, power or fuel cost more | The cost per kilogram washed rising month after month | water, power, fuel |
| A large hotel or hospital takes its linen elsewhere | That buyer’s weight falling, or complaints of lost pieces | hotel, hospital, buyer |
| Linen is lost or damaged | Claims from a buyer for missing or torn pieces | lost, damage, torn |

### Roasted snacks and small food processing

`roasted-snacks.json`, makes goods, dated 26-11-2026, review by 26-11-2027, drafted. Drafted at build time (D-DOC-25) from how such units usually run, read and fixed by hand; the rules each document rests on are named in `sources`. General to the trade, never this borrower's fact: the report says so beside each.

| Part | Words |
|---|---|
| `trade` | when `expansion`: Roasted and fried snacks are a line a food unit can add to what it already sells: the same shops, the same delivery round, one more product on their shelf. Shops reorder them every week, so a line that keeps its taste and its price keeps its place.<br>else: Roasted and fried snacks are among the commonest first food units: the machines are few and simple, the grain is bought in the open market, and shops reorder every week. What sets one unit apart is a steady taste, a clean pack and a price that holds between the loose product and the brands. |
| `usual` | Units of this kind usually run as many roasting batches as the roaster allows, so the roaster sets the day’s output; packing and cleaning keep pace with it. The cost of the grain moves with each crop, and buyers expect a steady price, so the margin is made or lost at the market yard. |
| `buyers` | when `expansion`: A unit that already sells usually puts a new snack line through the buyers it has, then widens the round as shops ask for it.<br>else: Small packed-snack units usually sell first through one wholesaler or distributor, then direct to shops along a delivery route as the name becomes known. |
| `terms` | Wholesalers and distributors usually buy on a few weeks’ credit; small shops on a delivery route usually pay in cash or at the next visit. Grain at the market yard is usually paid for on the day, so the unit pays for its grain before it is paid for its snacks. |
| `process` | Raw grain in: Weighed and stored dry, away from damp<br>Cleaning and grading: Stones, dust and broken grain taken out<br>Roasting: Batch by batch, by heat and time<br>Seasoning: Salt and spice in a drum while warm<br>Cooling: Spread out so packs do not sweat<br>Packing: Weighed, sealed and coded by batch |

| Paper | Why | Source |
|---|---|---|
| Food safety registration or licence (FSSAI) | No food business may make or sell without one; a small unit registers, a larger one takes a licence. | Food Safety and Standards Act, 2006, section 31: no food business without a licence; small operators register (https://www.fssai.gov.in/docs/food-law/act-2006/Food_Safety_and_Standards_Act_2006.pdf), checked |
| Labels as the food labelling rules ask | Each pack carries the FSSAI logo and licence number, the batch, the date of making or packing and the date to use it by. | Food Safety and Standards (Labelling and Display) Regulations, 2020, regulation 5(7), 5(9), 5(10) (https://www.fssai.gov.in/docs/food-law/regulations/5fd87c6a0f6adGazette_Notification_Labelling_Display_14_12_2020.pdf), checked |
| Hygiene and making practice | Clean premises and safe water, with daily records of what is made, bought and sold; the food safety officer may inspect. | Food Safety and Standards (Licensing and Registration of Food Businesses) Regulations, 2011, Schedule 4 (https://www.fssai.gov.in/docs/food-law/regulations/Licensing_Regulations.pdf), checked |
| Udyam registration | The unit’s identity as a small enterprise, for lenders and government schemes; online and free. | Udyam registration: online, free, on self-declaration (https://udyamregistration.gov.in/), checked |

| Usual risk | First sign | Not shown when the borrower's risks name |
|---|---|---|
| Grain costs more after a poor crop | Prices at the market yard above the usual buying range for a month | crop, grain, groundnut, chana |
| Packs go stale or damp on the shelf | Returns or complaints of taste from shops | batch, moisture, food-safety, food safety, stale |
| Most sales go through one wholesaler | That buyer’s order falling month after month | wholesaler, take up, one buyer |
| Buyers stretch their credit | Payments coming later than the days agreed | pay later, paying after, credit |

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
| `text` | Registration numbers, PAN and GSTIN are on the documents themselves and are not printed in this report. |

#### `what.products` version 1

Rule `ch.what`.

| Part | Words |
|---|---|
| `text` | {name} will [do?offer\|make and sell] {offer}: {products}, priced by the {unit}. |

#### `pack.trade` version 1

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `head` | The trade |
| `text` | {pack.trade} |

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

#### `pack.terms` version 1

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `text` | {pack.terms} |

#### `picture.price-ladder` version 1

Rule `ch.prices`.

| Part | Words |
|---|---|
| `title` | Where the price sits against what buyers pay today |
| `note` | Price bands from [one?{who}’s\|the partners’] own survey of who sells to these buyers today. |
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

#### `table.trade-papers` version 1

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `title` | What a [do?service\|unit] of this kind needs before it [do?opens\|sells] |
| `note` | The usual documents for this trade, from the rules that set them; where a state or city sets its own, the offices for this [do?service\|unit] confirm it. |
| `head.what` | Document |
| `head.why` | Why it is needed |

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

#### `pack.risks` version 1

Rule `pack`; only when `pack` and `packRisks`.

| Part | Words |
|---|---|
| `title` | [do?Services\|Units] of this kind also usually watch for |
| `sign` | the first sign is |

#### `lede.assume` version 2

Rule `ch.assume`.

| Part | Words |
|---|---|
| `text` | Every figure in this report follows from these. Each says its value and what backs it: a document or [one?the proprietor’s\|the partners’] own estimate. What the report assumes until [one?the proprietor changes\|the partners change] it is listed in one place, in full and each with its reason: Annex A, continued. |

#### `table.assumptions` version 4

Rule `ch.assume`.

| Part | Words |
|---|---|
| `head.what` | What |
| `head.value` | Value |
| `head.backs` | What backs it |
| `start` | When sales start |
| `start.backs` | [one?The proprietor’s\|The partners’] plan[has.timeline? (Chapter 5)\|][payFromSale?; the first instalment falls in the same month\|] |
| `capacity` | How much the unit can do at full running |
| `capacity.value` | {units} {unit} a month of {product} |
| `capacity.backs` | when `quote.machinery`: The line as quoted, on the {quote.machinery}<br>else: [one?The proprietor’s\|The partners’] own figure |
| `use` | Share of the capacity used |
| `use.in` | in |
| `use.from` | from |
| `use.backs` | when `assumed.utilisation`: Assumed: see Annex A, continued<br>else: [one?The proprietor’s\|The partners’] own plan |
| `prices` | Prices |
| `prices.value` | {price} a {unit}, {product} |
| `prices.backs` | [one?The proprietor’s\|The partners’] price[sellers?, set against what buyers pay today (Chapter 3)\|]; [pricesFlat?held flat in every year\|rising by {price.growth} a year] |
| `variable` | Materials and other costs that move with sales |
| `variable.value` | {var} of sales |
| `variable.backs` | [one?The proprietor’s\|The partners’] own estimate; not yet on quotations |
| `fixed` | Fixed costs in a full first year |
| `fixed.value` | {fixed}, growing {fixed.growth} a year |
| `fixed.backs` | when `assumed.simpleFixedGrowth`: [one?The proprietor’s\|The partners’] own estimate: staff, rent, the fixed part of power, upkeep. The growth is assumed: see Annex A, continued<br>else: [one?The proprietor’s\|The partners’] own estimate: staff, rent, the fixed part of power, upkeep |
| `days` | Days of stock, of credit to buyers, of credit from suppliers |
| `days.value` | {days.stock} of stock, {days.debtors} to buyers, {days.creditors} from suppliers |
| `days.backs` | when `assumed.days`: Assumed: see Annex A, continued<br>else: [one?The proprietor’s\|The partners’] own figures |
| `rate` | Interest rate |
| `rate.value` | {rate} a year |
| `rate.backs` | [one?The proprietor’s\|The partners’] own figure |
| `assets` | Building and machines |
| `assets.value` | {building} and {machinery} |
| `assets.backs` | when `quotes`: On the {quote.building}; and on the {quote.machinery}<br>when `quote.machinery`: The machines on the {quote.machinery}; the building [one?the proprietor’s\|the partners’] own figure<br>when `quote.building`: The building on the {quote.building}; the machines [one?the proprietor’s\|the partners’] own figure<br>else: [one?The proprietor’s\|The partners’] own figures |
| `cases` | How far the cases in Chapter 9 move from the plan |
| `cases.value` | {case.label}: {case.says} |
| `cases.backs` | Assumed: sizes chosen for this kind of business |

#### `close` version 4

Rule `ch.close`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable` and `partLow`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the business pays the bank with room in every full year of sales[has.cases?, and Chapter 9 shows how much room is left if things go worse\|].<br>when `reading.comfortable`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the business pays the bank with room in every year[has.cases?, and Chapter 9 shows how much room is left if things go worse\|].<br>when `reading.tight` and `partLow`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the loan is paid in every full year of sales, with the least room in {dscr.low.fy}[has.cases?; Chapter 9 shows the money [one?{who}\|the partners] would need to find if things go worse\|].<br>when `reading.tight`: [one?The proprietor asks\|The partners ask] [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. On what the figures assume, the loan is paid in every year, with the least room in {dscr.low.fy}[has.cases?; Chapter 9 shows the money [one?{who}\|the partners] would need to find if things go worse\|].<br>else: [one?The proprietor asks\|The partners ask] a term loan of {loan} for a project costing {cost}. On what the figures assume, the cash falls short of what is owed in {dscr.low.fy}; the report shows where, and by how much. |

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
| `title` | Documents with this report |
| `head.what` | Document |
| `head.date` | Dated |

#### `is-and-is-not` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `is.title` | What this report is |
| `is` | [one?The proprietor’s\|The partners’] own project report, made using Arthaganit. Arthaganit works out every figure from the facts [one?{who}\|the partners] gave; the words are [one?{who}’s\|the partners’] own or chosen for them, and confirmed by them. |

#### `declaration` version 2

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Declaration |
| `text` | [one?I declare\|We declare] that the facts in this report are true to the best of [one?my\|our] knowledge, that the documents with it are true copies, and that [one?I\|we] will tell the lender of any change before sanction. |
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
| `specimen` | Specimen · a sample business |
| `foot` | Prepared by [one?the proprietor\|the partners]. Made using Arthaganit. |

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
| `text` | {name} seeks [wc?a term loan of {loan} and a working-capital limit of {wc}\|a term loan of {loan}] for a project costing {cost}. [one?{promoter.name}, the proprietor, brings\|The partners bring] {promoter}, {promoter.pct} of the cost. Sales start in {start}. |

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

#### `summary.money` version 3

Rule `summary`.

| Part | Words |
|---|---|
| `head.what` | The money |
| `head.amount` | ₹ lakh |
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
| `head.usual` | Benchmark |
| `note` | Dashes in the drawing: the benchmarks. |

#### `summary.favour` version 3

Rule `summary.favour`.

| Part | Words |
|---|---|
| `title` | In its favour |
| `low` | when `lowAbove` and `partLow`: From the first full year of sales, in every year the cash available covers what is due to the bank at least {dscr.low} times, above the usual {level.low}.<br>when `lowAbove`: In every year the cash available covers what is due to the bank at least {dscr.low} times, above the usual {level.low}. |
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
| `low` | when `!lowAbove`: In {dscr.low.fy} the cash available covers what is due to the bank {dscr.low} times, below the usual {level.low}. |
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

#### `timeline.reading` version 3

Rule `ch.timeline`.

| Part | Words |
|---|---|
| `text` | when `expansion` and `beforeSales` and `idcLump`: In these months the new line earns nothing, while the business runs on. The interest due on the loan meanwhile, {idc}, is owed on the loan until the holiday ends, paid then in one sum, and counted in the cost of the project.<br>when `expansion` and `beforeSales` and `idcAdded`: In these months the new line earns nothing, while the business runs on. The interest due on the loan meanwhile, {idc}, is added to the loan and counted in the cost of the project.<br>when `expansion` and `beforeSales`: In these months the new line earns nothing, while the business runs on. The interest due on the loan meanwhile, {idc}, is paid from the business’s own earnings and counted in the cost of the project.<br>when `beforeSales` and `idcLump`: In these months the unit earns nothing. The interest due on the loan meanwhile, {idc}, is owed on the loan until the holiday ends, paid then in one sum, and counted in the cost of the project.<br>when `beforeSales` and `idcAdded`: In these months the unit earns nothing. The interest due on the loan meanwhile, {idc}, is added to the loan and counted in the cost of the project.<br>when `beforeSales`: In these months the unit earns nothing. The interest due on the loan meanwhile, {idc}, is paid by [one?{who}\|the partners] and counted in the cost of the project.<br>else: Sales start in {start}, the month the loan is first drawn: there are no months without earnings. |

#### `picture.money-in-out` version 2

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
| `idc` | when `idcLump`: Before the first sale; owed on the loan, paid in one sum when the holiday ends<br>when `idcAdded`: Before the first sale; added to the loan<br>when `expansion`: Before the new line’s first sale; paid from the business’s own earnings<br>else: Before the first sale; paid by [one?{who}\|the partners] |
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

#### `cost.wc` version 3

Rule `ch.cost`; only when `wc`.

| Part | Words |
|---|---|
| `text` | when `wcTyped`: Alongside, the bank is asked for a working-capital limit of {wc}: money the unit draws as it needs, to carry stock and to wait for buyers to pay. Its size is the borrower’s own. Worked out from the days of stock and credit in Chapter 11, the lower of the second method and the turnover method, it would be {wcWorked}.<br>else: Alongside, the bank is asked for a working-capital limit of {wc}: money the unit draws as it needs, to carry stock and to wait for buyers to pay. Its size follows from the days of stock and credit in Chapter 11. |

#### `lede.sales` version 1

Rule `ch.sales`.

| Part | Words |
|---|---|
| `text` | What the unit sells each year, what that costs, and what is left. Break-even is the level of sales at which the business makes neither a profit nor a loss. |

#### `table.sales-profit` version 2

Rule `ch.sales`.

| Part | Words |
|---|---|
| `title` | when `profit1` and `patGrows`: A profit from the first year, {fy.1}, growing as the unit fills<br>when `profit1`: A profit from the first year, {fy.1}<br>when `profit2`: A loss in the first year, {fy.1}; a profit from the second<br>else: Sales and profit, year by year |
| `note` | [pricesFlat?Prices are held where they are in every year\|Prices rise by {price.growth} a year]; fixed costs grow by {fixed.growth} a year. |
| `head` | ₹ lakh, unless stated |
| `use` | Share of capacity used |
| `head.sold` | Sold |
| `head.price` | Price |
| `head.sales` | Sales by product |
| `sold` | {name}, {unit} |
| `price` | {name}, ₹ a {unit} |
| `product.sales` | {name} |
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
| `text` | Lenders measure this with the debt service coverage ratio, the DSCR: the cash a year’s business leaves to pay the loan, divided by what the bank is owed that year in interest and instalments. At one the cash just covers what is due; lenders usually look for at least {level.low} in any one year and {level.avg} over the whole loan. |

#### `picture.cover-by-year` version 4

Rule `ch.repay`.

| Part | Words |
|---|---|
| `title` | when `reading.comfortable` and `partLow`: The business covers what it owes the bank with room in every full year of sales<br>when `reading.comfortable`: The business covers what it owes the bank with room in every year<br>when `reading.tight` and `partLow`: Enough to pay in every full year of sales; the room is thin in {dscr.low.fy}<br>when `reading.tight`: Enough to pay in every year; the room is thin in {dscr.low.fy}<br>else: In {dscr.low.fy} the business cannot pay from its own cash |
| `note` | DSCR, times: each year against what lenders usually look for in any one year ({level.low}), and over the whole loan against the usual {level.avg}. At {just} the cash just covers what is due. |
| `head` | Times |
| `dscr` | DSCR |
| `over` | Over the loan |
| `part` | Over the loan without {dscr.part.fy}, the last part year |

#### `reading.dscr` version 5

Rule `ch.repay`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable` and `partLow`: {dscr.first.fy} has {first.months} of sales, so its {dscr.first} times what is due is shown, not judged: lenders read the years from the first full year of sales. From then on, in every year the cash available covers what is due to the bank at least {dscr.low} times, above the {level.low} lenders usually look for. Over the whole loan, {dscr.first.fy} included, the cash covers what is due {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the cover is {dscr.avg.part} times; lenders read both.]<br>when `reading.tight` and `partLow`: {dscr.first.fy} has {first.months} of sales, so its {dscr.first} times what is due is shown, not judged: lenders read the years from the first full year of sales. From then on the business can pay in every year, with the least room in {dscr.low.fy}: {dscr.low} times what is due, [lowAbove?above\|below] the {level.low} lenders usually look for in any one year. Over the whole loan, {dscr.first.fy} included, the cash covers what is due {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the cover is {dscr.avg.part} times; lenders read both.]<br>when `reading.comfortable`: In every year the cash available covers what is due to the bank at least {dscr.low} times, above the {level.low} lenders usually look for. Over the whole loan the cash covers what is due {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, which counts a whole year’s cash against only the instalments that fall in it, the cover is {dscr.avg.part} times; lenders read both.]<br>when `reading.tight` and `lowFirst`: The business can pay in every year, but the first year is thin: in {dscr.low.fy} the cash covers what is due {dscr.low} times, [lowAbove?above\|below] the {level.low} lenders usually look for in any one year. Over the whole loan the cash covers what is due {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the cover is {dscr.avg.part} times; lenders read both.][has.cases? Chapter 9 shows what happens if the first year goes worse.\|]<br>when `reading.tight`: The business can pay in every year, with the least room in {dscr.low.fy}: {dscr.low} times what is due, [lowAbove?above\|below] the {level.low} lenders usually look for in any one year. Over the whole loan the cash covers what is due {dscr.avg} times, against the usual {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the cover is {dscr.avg.part} times; lenders read both.]<br>else: In {dscr.low.fy} the business does not leave enough cash to pay the bank: it covers what is due only {dscr.low} times. The gap must come from the owners, or the loan’s size or term must change before it is asked for. |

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

#### `table.ratios` version 1

Rule `ch.repay.ratios`.

| Part | Words |
|---|---|
| `title` | The ratios a lender reads, year by year |
| `note` | Each ratio is worked from the statements in Annex A. Under its name: how it reads and, where lenders set a benchmark for a new loan, that benchmark; a year that misses it is marked ↓ (↑ where the level is a most), and the ratio meets it only when every year does. The rest read how the ratio moves from the first full year to the last. |
| `head.what` | Ratio |
| `least` | benchmark at least |
| `most` | benchmark at most |
| `sep` | ,  |
| `below` | ↓ |
| `above` | ↑ |
| `none` | – |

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

#### `statement.ratios-worked` version 6

Rule `annex.a.ratios`.

| Part | Words |
|---|---|
| `title` | Key ratios, worked out |
| `lede` | Each ratio is set out as a sum. The lines above the ÷ are added; the lines below it are added; the top is divided by the bottom. Every line is copied from the statements, in rupees, so it can be found there. Rupees are rounded, so a total can differ by a rupee from its lines added. |
| `divided` | ÷ |
| `usual.least` | Usual for a new loan: at least |
| `usual.most` | Usual for a new loan: at most |
| `from` | Lines from |
| `not` | Not counted |
| `bs` | the balance sheet, A.2 |
| `pl` | profit and loss, A.1 |
| `a4` | A.4, where each side is built up |
| `plbs` | profit and loss, A.1, and the balance sheet, A.2 |
| `currentRatio` | Current ratio |
| `currentRatio.what` | What the business owns that turns to cash within a year, against what it owes within a year. |
| `currentRatio.top` | Owns, turning to cash within a year |
| `currentRatio.bottom` | Owes within a year |
| `debtEquity` | Term debt ÷ tangible net worth |
| `debtEquity.top` | Owed for longer than a year |
| `debtEquity.bottom` | Tangible net worth |
| `debtEquity.what` | What the business owes for longer than a year, for every rupee the owners have in it, leaving out what no buyer would pay for. |
| `tolTnw` | Total outside liabilities ÷ tangible net worth |
| `tolTnw.bottom` | Tangible net worth |
| `tolTnw.what` | All the business owes to others, for every rupee the owners have in it, leaving out what no buyer would pay for. |
| `tolTnw.top` | Owed to others |
| `interestCover` | Interest cover |
| `interestCover.what` | How many times the profit before interest and tax, after depreciation, pays the year’s interest. |
| `interestCover.top` | Profit before interest and tax |
| `interestCover.bottom` | All interest |
| `netMarginPct` | Net profit margin |
| `netMarginPct.what` | What is left as profit after tax from each rupee of sales, as a per cent: the top divided by the bottom. |
| `facr` | Net fixed assets ÷ term loan |
| `facr.what` | The building and machines, after wear, against the term loan still owed. |
| `facr.none` | Loan repaid |
| `grossMarginPct` | Gross margin |
| `grossMarginPct.what` | What is left of each rupee of sales once the materials and other costs that move with sales are paid, as a per cent. |
| `grossMarginPct.top` | Sales less the costs that move with sales |
| `ebitdaMarginPct` | Operating margin (EBITDA) |
| `ebitdaMarginPct.what` | What the business earns from running it, before interest, wear and tax, on each rupee of sales, as a per cent. |
| `roce` | Return on capital employed (ROCE) |
| `roce.what` | What the business earns before interest and tax on all the long-term money in it, the owners’ and the lenders’, as a per cent. |
| `roce.top` | Profit before interest and tax |
| `roce.bottom` | Capital employed |
| `roe` | Return on equity (ROE) |
| `roe.what` | What the owners earn after tax on the money they have in the business, as a per cent. |
| `assetTurnover` | Asset turnover |
| `assetTurnover.what` | The sales each rupee of assets brings in a year. |
| `pbdit` | Profit before interest, depreciation and tax |
| `fixed` | Fixed costs |
| `assets` | Total assets |
| `dscr` | Debt service coverage (DSCR) |
| `dscr.what` | The cash the year leaves to pay the loan, against what the bank is owed that year. |
| `stock` | Stock |
| `debtors` | Debtors |
| `cash` | Cash and bank |
| `wcLoan` | Working-capital loan |
| `creditors` | Creditors |
| `termLoan` | Term loan |
| `due12` | Term loan due within a year (the next year’s principal on the repayment schedule) |
| `-due12` | Less the term loan due within a year (the next year’s principal on the repayment schedule) |
| `netWorth` | Net worth |
| `-preliminaryLeft` | Less preliminary expenses not yet written off |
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

Data: `{"no":"A.5","work":[{"id":"currentRatio","from":"bs","level":"currentRatio","top":["stock","debtors","cash"],"bottom":["wcLoan","creditors","due12"]},{"id":"debtEquity","from":"bs","level":"debtEquity","top":["termLoan","-due12","unsecured"],"bottom":["netWorth","-preliminaryLeft"]},{"id":"tolTnw","from":"bs","level":"tolTnw","top":["unsecured","termLoan","wcLoan","creditors"],"bottom":["netWorth","-preliminaryLeft"]},{"id":"interestCover","from":"pl","level":"interestCover","top":["pbt","tlInterest","wcInterest","guaranteeFee"],"bottom":["tlInterest","wcInterest","guaranteeFee"]},{"id":"netMarginPct","from":"pl","pct":true,"top":["pat"],"bottom":["sales"]},{"id":"facr","from":"bs","level":"facr","top":["netBlock"],"bottom":["termLoan"]},{"id":"dscr","from":"a4","level":"dscrLowest","top":["available"],"bottom":["service"]},{"id":"grossMarginPct","from":"pl","pct":true,"top":["pbdit","fixed"],"bottom":["sales"]},{"id":"ebitdaMarginPct","from":"pl","pct":true,"top":["pbdit"],"bottom":["sales"]},{"id":"roce","from":"plbs","pct":true,"top":["pbt","tlInterest","wcInterest","guaranteeFee"],"bottom":["netWorth","unsecured","termLoan","-due12"]},{"id":"roe","from":"plbs","pct":true,"top":["pat"],"bottom":["netWorth"]},{"id":"assetTurnover","from":"plbs","top":["sales"],"bottom":["assets"]}]}`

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

### The report's words: what the Professional report adds (the first year month by month, the dates that matter, each loan and limit)

`professional.json`, dated 28-11-2026. Words only. A part prints only at the Professional level (engine/data/report/rules/levels.json). Source: TIERS (docs/rows/TIERS.md): Rahul, 27-11-2026, “we do need templates for project reports, from basic to polished to sophisticated, whatever, to advanced”. The months are engine/report-month.ts's, worked twice. Every figure fills a slot from the engine.

#### `lede.monthly` version 1

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | Chapter 8 reads whole years. A lender also asks how the first year goes, month by month, from the first sale in {start}: whether each month’s own cash meets what falls due to the bank, and if not, how much must be in hand to carry it. Each month’s sales and costs are its year’s spread evenly over the months it sells; each loan’s interest and instalments fall in the months its schedule says. Before tax, which is paid by the year. |

#### `picture.months-cover` version 1

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `title` | when `monthsShort`: Some months’ cash falls short of what is due<br>else: Each month’s cash meets what falls due |
| `note` | ₹ lakh. Cash for the loans: profit before interest, depreciation and tax, less the interest on the working-capital limit[guarantee? and the guarantee fee\|]. Due: each term loan’s interest and instalment in the month. |
| `head` | ₹ lakh |
| `cash` | Cash for the loans |
| `due` | Due to the bank |

#### `table.months` version 1

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `title` | The first year, month by month |
| `note` | ₹ lakh. Costs: materials and the like, and the fixed costs. Interest and fees: the working-capital limit’s[guarantee?, the guarantee’s\|] and each term loan’s. Left: what the month leaves after the loans; since the first sale, the months added up. |
| `head.month` | Month |
| `head.sales` | Sales |
| `head.costs` | Costs |
| `head.pbdit` | Before interest |
| `head.finance` | Interest and fees |
| `head.repaid` | Loan repaid |
| `head.left` | Left |
| `head.total` | Since the first sale |
| `year` | The year |

#### `reading.monthly` version 1

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | when `monthsTotalShort`: Since the first sale, what is left after the loans is lowest in {months.low.month}, at {months.low}: below nothing, so [one?{who}\|the partners] must have that much in hand, or draw it from the limit, by then.<br>when `monthsShort`: In {months.short.n} the month’s own cash falls short of what is due ({months.short}), but what the months before left carries it: since the first sale, what is left never falls below nothing.<br>when `monthsEven`: Every month’s cash meets what falls due, and each month leaves the same after the loans, {months.least}.<br>else: Every month’s cash meets what falls due; the least any month leaves after the loans is {months.least}, in {months.least.month}. |

#### `withheld.monthly` version 1

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | The months are not printed: {months.why} |

#### `table.milestones` version 1

Rule `ch.timeline.milestones`.

| Part | Words |
|---|---|
| `title` | The dates that matter |
| `head.when` | When |
| `head.what` | What happens |
| `drawn` | The loan is first drawn |
| `start` | The first sale |
| `first` | The first instalment |
| `full` | The unit at its planned full use, {use.full} |
| `last` | The term loan repaid in full |
| `running` | A loan already running repaid in full |

#### `table.facilities` version 1

Rule `ch.cost.facilities`.

| Part | Words |
|---|---|
| `title` | Each loan and limit |
| `head.what` | Loan or limit |
| `head.amount` | ₹ lakh |
| `head.rate` | Rate a year |
| `head.how` | How it is repaid |
| `loan` | The new term loan |
| `loan.how` | {n} [monthly?monthly\|quarterly] instalments from {first}[holiday?, after a holiday of {mor}\|] |
| `added` | Of which, interest added to it in the holiday |
| `wc` | The working-capital limit |
| `wc.how` | Drawn as the unit needs it; renewed each year |
| `running` | A loan already running |
| `running.how` | As it runs today, until {running.end} |
| `guarantee` | The guarantee on the loans ({guarantee.label}) |
| `guarantee.how` | A fee each year on what it guarantees, a finance cost |
