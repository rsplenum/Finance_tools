# The report library

Generated from `engine/data/report/` by `npm run rules-doc`; edit the data file, not this page.

The project report's form, the trades' cases of things going worse, and every piece of its wording: 85 pieces in 6 files. `engine/report-compose.ts` fills each `{slot}` from the engine's figures or the borrower's own facts, `[x?a|b]` picks a or b by the condition x (`!x` for its opposite), and a part with variants prints its first true one. A fact that is missing drops the sentence that needs it and is listed. The specimen for three fictional businesses is at /project-report/specimen/.

## The form

The standard project report: its chapters in story order, and when each part applies. Dated 22-11-2026. The report's form, not a rate: nothing here is a figure. Each part's words are in engine/data/report/library/. Source: SPEC4 (docs/design-reference/report-specimen-4, docs/REPORT-REVIEW.md §11, D-DOC-29), on SPEC3 (§10, D-DOC-28). Rahul read both specimens; this file writes down their order and their rules.

### Chapters

| No. | Chapter | Only when |
|---|---|---|
| 1 | Promoters and management | always |
| 2 | The project and its rationale | always |
| 3 | Market and pricing | always |
| 4 | Operations | `operations` |
| 5 | Implementation schedule | always |
| 6 | Cost of project and means of finance | always |
| 7 | Sales and profit | always |
| 8 | Repayment capacity | always |
| 9 | [better?Sensitivity analysis, better and worse cases\|Sensitivity analysis] | always |
| 10 | Risks and mitigants | always |
| 11 | Key assumptions | always |
| 12 | Documents to submit with this application | always |
| 13 | Pending approvals and declaration | always |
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
| `ch.repay.ratios` | always | A term loan: every ratio a lender checks, year by year, each with a line on what it means, against the usual level where lenders set one (RATIOS). |
| `ch.monthly` | always | The Professional report (levels.json): the first year from the first sale, month by month, each month's cash against what falls due, worked twice (engine/report-month.ts) and withheld with its reason when the two ways differ. |
| `ch.timeline.milestones` | `level.professional` | The Professional report: the dates that matter, from the loan's first draw to its last instalment, each from the engine's schedule. |
| `ch.cost.facilities` | `level.professional` | The Professional report: each loan and limit, with its amount, rate and how it is repaid. |
| `ch.cases` | always | A term loan: the cases from the trade's rule file, each worked again in full. |
| `ch.risks` | always | Every report: each risk with what it hits, an early sign and a response (who acts and the case that tests it stay in the data). |
| `ch.assume` | always | Every report: each assumption with its value and its evidence, in words. |
| `ch.docs` | always | Every report: the documents this borrower submits, by constitution, cost, security, stage and scheme, each with the item of the report it supports. |
| `ch.close` | always | Every report. |
| `annex.a` | always | Every report: the full statements, less those a chapter already gives. |
| `annex.a.ratios` | always | Every report with a balance sheet: each key ratio worked as a sum, every line copied from the statements. |
| `annex.b` | `machines` | A unit with machines. |
| `pack` | `pack` | The trade's own words from its pack (engine/data/report/trades/): the trade, how such units usually run, how buyers buy and pay, the documents it needs and the risks it usually watches; general to the trade, said so on the page (LIB2). |

### What a lender asks, and where the report answers

| Question | Chapters |
|---|---|
| The project | 2 |
| Management | 1 |
| Market | 3 |
| Capacity and sales | 4, 7 |
| Basis of the sales plan | 3, 11 |
| Cost of project and means of finance | 6 |
| Cash for repayment | 8 |
| Risks | 9, 10 |
| Items to verify | 11, 12, 13 |

Words kept off the clean copy (the compiler's own terms): `\b(exhibits?\|pencil\|the register\|rule thirteen\|trade pack\|LIB\d\|provenance\|evidence class\|tightest\|slots?\|the engine\|piece\|architect)\b`.

## Cases of things going worse

### A unit that makes goods: its stress cases

Dated 22-11-2026, assumed. Assumed: sizes chosen for this kind of business, to be set from a dated source. The report says so beside them (Chapter 11). Source: SPEC4's snacks case (docs/design-reference/report-specimen-4/cases.cjs). The sizes are not yet from a dated source.

| Case | What changes | In the report's words |
|---|---|---|
| Base case | nothing: the plan |  |
| Favourable case | sales +10%; materials -2 points of sales | sales higher by {volume} and material cost lower by {variable} of sales |
| Adverse case | sales -10%; materials +2 points of sales | sales lower by {volume} and material cost higher by {variable} of sales |
| Severe case | sales -20%; materials +4 points of sales; sales start 3 months late | sales lower by {volume}, material cost higher by {variable} of sales, and commencement of sales delayed by {late} |

### A unit that does a service: its stress cases

Dated 22-11-2026, assumed. Assumed: sizes chosen for this kind of business, to be set from a dated source. The report says so beside them (Chapter 11). Source: SPEC4's laundry case (docs/design-reference/report-specimen-4/cases.cjs). The sizes are not yet from a dated source.

| Case | What changes | In the report's words |
|---|---|---|
| Base case | nothing: the plan |  |
| Favourable case | sales +10%; materials -2 points of sales | revenue higher by {volume} and operating costs lower by {variable} of sales |
| Adverse case | sales -10%; materials +2 points of sales | revenue lower by {volume} and operating costs higher by {variable} of sales |
| Severe case | sales -20%; sales start 3 months late; rate +1 points | revenue lower by {volume}, interest rates higher by {rate}, and commencement of operations delayed by {late} |

## The trade packs

How units of each kind usually work, printed in Chapters 2, 3, 4 and 10 as general to the trade, never as the borrower's fact. Drafted at build time and fixed by hand (D-DOC-25); no figure in their words.

### Corrugated boxes and cartons

`corrugated-boxes.json`, makes goods, dated 26-11-2026, review by 26-11-2027, drafted. Drafted at build time (D-DOC-25) from how such units usually run, read and fixed by hand; the rules each document rests on are named in `sources`. General to the trade, never this borrower's fact: the report says so beside each.

| Part | Words |
|---|---|
| `trade` | when `expansion`: A box plant that adds machines usually does so because its buyers want more sizes, more layers or printing it cannot yet give. The buyers are already known; what the new line has to prove is that it can deliver on time at the new volume.<br>else: Corrugated boxes carry almost everything that is sold packed: food, medicines, electrical goods, parts. Every factory that ships goods needs boxes cut to its own sizes, often at short notice, so a plant close to its buyers wins on delivery and on boxes made to order. |
| `usual` | In this trade, the single facer, the machine that makes the fluted sheet, usually sets the day’s output. Kraft paper is most of the cost and its price moves with waste paper and pulp, so the margin is made or lost in buying paper well and in how quickly a rise is passed on to buyers. |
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
| `usual` | In this trade, stitching usually sets the day’s output, and output rises over the first months as the tailors learn each style. After fabric, the tailors’ wages are the cost that matters most, and the work is seasonal: orders rise before the festivals and the school term. |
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
| `usual` | In this trade, units usually run as many roasting batches as the roaster allows, so the roaster sets the day’s output; packing and cleaning keep pace with it. The cost of the grain moves with each crop, and buyers expect a steady price, so the margin is made or lost at the market yard. |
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

#### `fact.promoter` version 3

Rule `ch.people`.

| Part | Words |
|---|---|
| `role` | Role |
| `past` | Experience |
| `brings` | Contribution |

#### `promoters.share` version 3

Rule `ch.people`.

| Part | Words |
|---|---|
| `text` | [one?The proprietor contributes\|The partners together contribute] {promoter}, {promoter.pct} of the cost of project. A term loan is sought for the balance (Chapter 6). |
| `web` | The proprietor’s contribution is {promoter}, {promoter.pct} of the cost of project. A term loan is sought for the balance (Chapter 6). |

#### `table.enterprise` version 3

Rule `ch.people`.

| Part | Words |
|---|---|
| `title` | Particulars of the enterprise |

#### `fact.privacy` version 3

Rule `ch.people`.

| Part | Words |
|---|---|
| `text` | Registration numbers, PAN and GSTIN appear on the enclosed documents and are not reproduced in this report. |

#### `what.products` version 2

Rule `ch.what`.

| Part | Words |
|---|---|
| `text` | {name} proposes to [do?offer\|make and sell] {offer}: {products}. |

#### `pack.trade` version 2

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `head` | Line of activity |
| `text` | {pack.trade} |

#### `why.this` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Choice of project |
| `text` | {why.this} |

#### `why.here` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Choice of location |
| `text` | {why.here} |

#### `why.now` version 2

Rule `ch.why`.

| Part | Words |
|---|---|
| `head` | Timing |
| `text` | {why.now} |

#### `lede.buyers` version 3

Rule `ch.buyers`.

| Part | Words |
|---|---|
| `text` | when `sellers`: Buyers identified, the firmness of each commitment, and the proposed price against prevailing market prices.<br>else: Buyers identified and the firmness of each commitment. |

#### `picture.buyers-by-firmness` version 2

Rule `ch.buyers`.

| Part | Words |
|---|---|
| `title` | when `written`: {written.lead} given a written commitment; the others are prospective buyers<br>else: Buyers identified |
| `note` | As stated by [one?{who}\|the partners], as at {date}. Written orders and letters of intent are available for verification; sample trials and enquiries carry no commitment. |
| `head.firm` | Commitment |
| `head.who` | Buyer |
| `head.said` | Particulars |
| `head.date` | Dated |
| `order` | Written order |
| `order.what` | Dated order with quantity |
| `letter` | Letter of intent |
| `letter.what` | Signed; quantity not binding |
| `trial` | Sample trial |
| `trial.what` | [do?Service\|Product] sampled; no commitment |
| `enquiry` | Enquiry |
| `enquiry.what` | Enquiry received; no commitment |
| `none` | None as yet |
| `firmer` | Firmer |
| `looser` | Less firm |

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

#### `picture.price-ladder` version 2

Rule `ch.prices`.

| Part | Words |
|---|---|
| `title` | Proposed price against prevailing market prices |
| `note` | Price bands as per [one?{who}’s\|the partners’] survey of existing suppliers to these buyers. |
| `head.who` | Existing supplier |
| `head.band` | Price |
| `head.note` | Remarks |
| `ours` | Proposed price: {product} |
| `ours.price` | {price} per {one} |

#### `market.reading` version 2

Rule `ch.prices`.

| Part | Words |
|---|---|
| `text` | {market} |

#### `market.limit` version 4

Rule `ch.prices`.

| Part | Words |
|---|---|
| `text` | when `buyers`: Market size and growth are not estimated. The sales projections rest on the buyers listed above.<br>else: Market size and growth are not estimated. |

#### `lede.unit` version 3

Rule `ch.unit`.

| Part | Words |
|---|---|
| `text` | {unit.parts}. |
| `bare` | Installed capacity and projected utilisation. |
| `process` | process flow |
| `capacity` | installed capacity |
| `ops` | operating particulars |
| `site` | location |
| `inputs` | inputs |
| `people` | manpower |

#### `picture.process` version 2

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | when `slowestSaid`: Process flow in {steps.n} steps; {slowest} is the slowest step<br>else: Process flow |
| `note` | when `slowestSaid`: {slowest.why}. [one?The proprietor has\|The partners have] confirmed that the unit will operate on this basis.<br>else: [one?The proprietor has\|The partners have] confirmed that the unit will operate on this basis. |
| `head.step` | Step |
| `head.what` | Operation |
| `slow` | Slowest step: determines daily output |

#### `table.capacity` version 3

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | Installed capacity and utilisation |
| `head.what` | [do?Service\|Product] |
| `head.month` | Installed capacity a month |
| `note` | when `years3` and `full2`: Capacity utilisation is projected at {use.1} in the first year and {use.3} from the second year (Chapter 7).<br>when `years3`: Capacity utilisation is projected at {use.1} in the first year and {use.3} from the third year (Chapter 7).<br>else: Capacity utilisation is projected at {use.1} in the first year (Chapter 7). |

#### `table.operating` version 3

Rule `ch.unit`.

| Part | Words |
|---|---|
| `title` | Operating particulars |

#### `pack.usual` version 2

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `text` | {pack.usual} |

#### `table.trade-papers` version 2

Rule `pack`; only when `pack`.

| Part | Words |
|---|---|
| `title` | Statutory registrations and licences |
| `note` | Registrations and licences usually required for this line of activity under the rules cited; State and municipal requirements are to be confirmed with the offices concerned. |
| `head.what` | Document |
| `head.why` | Purpose |

#### `table.site` version 3

Rule `ch.site`.

| Part | Words |
|---|---|
| `title` | Location and site |

#### `table.inputs-people` version 3

Rule `ch.inputs`.

| Part | Words |
|---|---|
| `inputs` | Inputs and suppliers |
| `people` | Manpower |

### The report's words: the risks, the assumptions, the close and Annex B (Chapters 10, 11 and 13)

`close.json`, dated 22-11-2026. Words only. Changed from SPEC4 where its words claimed what the facts do not hold: the interest rate is the owners' own figure, not the lender's; the variable costs are the owners' estimate, with nothing said of how it was made. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 334–369 and 422–424), as Rahul read it (docs/REPORT-REVIEW.md §11). The assumptions' reasons come from engine/data/report.json, each as the site states it.

#### `lede.risks` version 2

Rule `ch.risks`.

| Part | Words |
|---|---|
| `text` | Principal risks, with the early indicator and the mitigant of each. |

#### `table.risks` version 4

Rule `ch.risks`.

| Part | Words |
|---|---|
| `head.risk` | Risk and item affected |
| `head.sign` | Early indicator |
| `head.do` | Mitigant |
| `hits` | Affects: |

#### `pack.risks` version 2

Rule `pack`; only when `pack` and `packRisks`.

| Part | Words |
|---|---|
| `title` | Other risks common to this line of activity |
| `sign` | Early indicator: |

#### `lede.assume` version 4

Rule `ch.assume`.

| Part | Words |
|---|---|
| `text` | The projections rest on the assumptions below, each with its value and its basis: a document or an estimate by [one?the proprietor\|the partners]. |

#### `table.assumptions` version 8

Rule `ch.assume`.

| Part | Words |
|---|---|
| `head.what` | Assumption |
| `head.value` | Value |
| `head.backs` | Basis |
| `start` | Commencement of sales |
| `start.backs` | [one?The proprietor’s\|The partners’] plan[has.timeline? (Chapter 5)\|][payFromSale?; the first instalment falls due in the same month\|] |
| `capacity` | Installed capacity |
| `capacity.value` | {units} {many} a month, {product} |
| `capacity.value.same` | {units} {many} a month |
| `capacity.backs` | when `quote.machinery`: The line as quoted, as per the {quote.machinery}<br>else: [one?The proprietor’s\|The partners’] estimate |
| `use` | Capacity utilisation |
| `use.in` | in |
| `use.from` | from |
| `use.backs` | when `assumed.utilisation`: Assumed<br>else: [one?The proprietor’s\|The partners’] plan |
| `prices` | Selling prices |
| `prices.value` | {price} per {one}, {product} |
| `prices.value.same` | {price} per {one} |
| `prices.backs` | [one?The proprietor’s\|The partners’] price[sellers?, set against prevailing market prices (Chapter 3)\|]; [pricesFlat?held constant throughout\|escalated by {price.growth} a year] |
| `sales` | Annual sales at commencement |
| `sales.value` | {sales.full}, with annual growth of {sales.growth} |
| `sales.backs` | [one?The proprietor’s\|The partners’] estimate |
| `variable` | Variable costs (materials and others) |
| `variable.value` | {var} of sales |
| `variable.backs` | [one?The proprietor’s\|The partners’] estimate; quotations awaited |
| `staff` | People employed |
| `staff.value` | {staff} |
| `staff.backs` | [one?The proprietor’s\|The partners’] estimate |
| `fixed` | Annual fixed costs at commencement |
| `fixed.value` | [fixedByYear?{fixed}, then as estimated for each year\|{fixed}, escalated by {fixed.growth} a year] |
| `fixed.backs` | when `assumed.simpleFixedGrowth`: [one?The proprietor’s\|The partners’] estimate: salaries, rent, fixed power charges and maintenance. The escalation is assumed<br>else: [one?The proprietor’s\|The partners’] estimate: salaries, rent, fixed power charges and maintenance |
| `days` | Holding periods: stock, receivables and creditors |
| `days.value` | Stock {days.stock}, receivables {days.debtors}, creditors {days.creditors} |
| `days.backs` | when `assumed.days`: Assumed<br>else: [one?The proprietor’s\|The partners’] estimate |
| `rate` | Interest rate |
| `rate.value` | {rate} a year |
| `rate.backs` | [one?The proprietor’s\|The partners’] estimate |
| `assets` | Fixed assets |
| `assets.each` | {asset.label} {asset.amount} |
| `assets.backs` | when `quotes`: As per the {quote.building} and the {quote.machinery}<br>when `quote.machinery`: Machinery as per the {quote.machinery}; building on [one?the proprietor’s\|the partners’] estimate<br>when `quote.building`: Building as per the {quote.building}; machinery on [one?the proprietor’s\|the partners’] estimate<br>else: [one?The proprietor’s\|The partners’] estimate |
| `cases` | Changes assumed in the cases of Chapter 9 |
| `cases.value` | {case.label}: {case.says} |
| `cases.backs` | Assumed for this line of activity |

#### `close` version 7

Rule `ch.close`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable` and `partLow`: [one?The proprietor seeks\|The partners seek] [wc?a term loan of {asked} and a working-capital limit of {wc}\|a term loan of {asked}] for a project costing {cost}.[netted? {scheme.name} meets {subsidy} of the loan as its capital subsidy.\|] On the stated assumptions, the DSCR is above the benchmark in every full year of sales[has.cases?; Chapter 9 sets out the margin remaining in the adverse cases\|].<br>when `reading.comfortable`: [one?The proprietor seeks\|The partners seek] [wc?a term loan of {asked} and a working-capital limit of {wc}\|a term loan of {asked}] for a project costing {cost}.[netted? {scheme.name} meets {subsidy} of the loan as its capital subsidy.\|] On the stated assumptions, the DSCR is above the benchmark in every year[has.cases?; Chapter 9 sets out the margin remaining in the adverse cases\|].<br>when `reading.tight` and `partLow`: [one?The proprietor seeks\|The partners seek] [wc?a term loan of {asked} and a working-capital limit of {wc}\|a term loan of {asked}] for a project costing {cost}.[netted? {scheme.name} meets {subsidy} of the loan as its capital subsidy.\|] On the stated assumptions, debt service is covered in every full year of sales, with the minimum DSCR in {dscr.low.fy}[has.cases?; Chapter 9 sets out the funds [one?{who}\|the partners] would bring in under the adverse cases\|].<br>when `reading.tight`: [one?The proprietor seeks\|The partners seek] [wc?a term loan of {asked} and a working-capital limit of {wc}\|a term loan of {asked}] for a project costing {cost}.[netted? {scheme.name} meets {subsidy} of the loan as its capital subsidy.\|] On the stated assumptions, debt service is covered in every year, with the minimum DSCR in {dscr.low.fy}[has.cases?; Chapter 9 sets out the funds [one?{who}\|the partners] would bring in under the adverse cases\|].<br>else: [one?The proprietor seeks\|The partners seek] a term loan of {asked} for a project costing {cost}.[netted? {scheme.name} meets {subsidy} of the loan as its capital subsidy.\|] On the stated assumptions, cash available for debt service falls short of debt service in [yearsShort?{dscr.short.n}\|{dscr.low.fy}]. The report sets out the shortfall[yearsShort? of each such year]. |

#### `table.open` version 3

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Pending items |
| `head.what` | Pending item |
| `head.who` | Responsibility |
| `head.by` | Target date |

#### `table.papers` version 3

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Documents enclosed |
| `head.what` | Document |
| `head.date` | Dated |

#### `is-and-is-not` version 3

Rule `ch.close`.

| Part | Words |
|---|---|
| `is.title` | Basis of preparation |
| `is` | This project report is [one?the proprietor’s\|the partners’], prepared using Arthaganit. Every figure is computed from the particulars furnished by [one?{who}\|the partners]; the narrative is [one?{who}’s\|the partners’], or selected for and confirmed by them. |

#### `declaration` version 3

Rule `ch.close`.

| Part | Words |
|---|---|
| `title` | Declaration |
| `text` | [one?The proprietor declares\|The partners declare] that the facts in this report are true to the best of [one?the proprietor’s\|their] knowledge, that the documents enclosed are true copies, and that the lender will be informed of any change before sanction. |
| `place` | Place and date |

#### `table.machines` version 3

Rule `annex.b`.

| Part | Words |
|---|---|
| `head.what` | Machine |
| `head.does` | Function |
| `head.priced` | Basis of cost |

#### `photos` version 3

Rule `annex.b`.

| Part | Words |
|---|---|
| `title` | Photographs |
| `none` | To be furnished by the borrower |

### The report's words: the cover and the summary

`cover-summary.json`, dated 22-11-2026. The words of the report's first two pages. A phrase is a string, or variants whose first true one is printed; [x?a|b] picks by a condition; {slot} is filled by report-compose.ts. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 426–490), as Rahul read it (docs/REPORT-REVIEW.md §11). Words only: every figure fills a slot from the engine, every borrower's word a slot from their facts.

#### `words` version 2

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
| `years.many` | {count} years |
| `and` | and |

Data: `{"count":["none","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"]}`

#### `cover` version 5

Rule `cover`.

| Part | Words |
|---|---|
| `request.label` | Proposal |
| `request` | [wc?A term loan of {asked} and a working-capital limit of {wc}, for a project costing {cost}\|A term loan of {asked}, for a project costing {cost}][netted?; capital subsidy under {scheme.name}, {subsidy}\|] |
| `who.label` | [one?Proprietor\|Partners] |
| `date.label` | Date |
| `report.label` | Report |
| `report` | No. {report.no}, version {report.v} |
| `specimen` | Specimen |
| `foot` | Prepared by [one?the proprietor\|the partners]. |

#### `contents` version 3

Rule `cover`.

| Part | Words |
|---|---|
| `title` | Contents |
| `summary` | Summary |
| `annex` | Annex |

#### `summary.request` version 4

Rule `summary`.

| Part | Words |
|---|---|
| `kick` | Summary |
| `title` | {oneLine}, at {address} |
| `text` | {name} seeks [wc?a term loan of {asked} and a working-capital limit of {wc}\|a term loan of {asked}] for a project costing {cost}. [one?{promoter.name}, the proprietor, contributes\|The partners contribute] {promoter}, {promoter.pct} of the cost of project. [netted?The loan is the amount applied for. The capital subsidy of {subsidy} under {scheme.name} is held against it, so interest and instalments run on {loan}. \|][subsidised?[otherScheme?A capital subsidy of {subsidy} under {scheme.name} meets part of the cost.\|A capital subsidy of {subsidy} meets part of the cost.] \|]Sales commence in {start}. |

#### `summary.size` version 4

Rule `summary`.

| Part | Words |
|---|---|
| `title` | First-year operating results |
| `note` | Each cost is deducted from the year’s sales in turn; the balance is the profit retained. Figures in ₹ lakh. |
| `head.what` | In {fy.1} |
| `head.amount` | ₹ lakh |
| `sales` | Sales |
| `variable` | Materials and other variable costs |
| `fixed` | Fixed costs |
| `depreciation` | Depreciation |
| `preliminary` | Preliminary expenses written off |
| `tlInterest` | Interest on term loan |
| `wcInterest` | Interest on working capital |
| `guaranteeFee` | Guarantee fee |
| `tax` | Tax |
| `end` | when `profit1`: Profit after tax, retained<br>else: Loss after tax, borne by [one?the proprietor\|the partners] |

Data: `{"peels":["variable","fixed","depreciation","preliminary","tlInterest","wcInterest","guaranteeFee","tax"]}`

#### `summary.money` version 5

Rule `summary`.

| Part | Words |
|---|---|
| `head.what` | Particulars |
| `head.amount` | ₹ lakh |
| `cost` | Cost of project |
| `loan` | Term loan sought |
| `subsidy` | Capital subsidy under {scheme.name}, part of the term loan sought |
| `promoter` | [one?Promoter’s contribution\|Promoters’ contribution] |
| `wc` | Working-capital limit sought |

#### `summary.repay` version 5

Rule `summary`.

| Part | Words |
|---|---|
| `kick` | Repayment capacity |
| `low` | Minimum DSCR, {dscr.low.fy} |
| `avg` | Average DSCR |
| `part` | Average DSCR without {dscr.part.fy}, the last part year |
| `head.what` | Debt service coverage |
| `head.is` | Times |
| `head.usual` | Benchmark |
| `note` | Dashed lines: the benchmarks. |

#### `summary.favour` version 4

Rule `summary.favour`.

| Part | Words |
|---|---|
| `title` | In its favour |
| `low` | when `lowAbove` and `partLow`: From the first full year of sales, the DSCR is at least {dscr.low} in every year, against a benchmark of {level.low}.<br>when `lowAbove`: The DSCR is at least {dscr.low} in every year, against a benchmark of {level.low}. |
| `severe` | when `severeSafe`: In the severe case, the year-end cash balance remains positive in every year. |
| `written` | when `written`: {written.lead} given a written order or letter of intent: {written.names}. |
| `trade` | [one?The proprietor has\|The partners have] experience in the line of activity: {past}. |
| `bep` | when `bepFalls`: Break-even falls from {bep.1} of sales in the first year to {bep.3} in the third year. |
| `quotes` | when `quotes`: The building and the machinery are costed on dated quotations. |

Data: `{"see":{"low":"repay","severe":"cases","written":"buyers","trade":"people","bep":"sales","quotes":"cost"},"most":5}`

#### `summary.watch` version 3

Rule `summary.watch`.

| Part | Words |
|---|---|
| `title` | To watch |
| `low` | when `!lowAbove`: In {dscr.low.fy} the DSCR is {dscr.low}, below the benchmark of {level.low}. |
| `bep` | when `bepOver`: First-year sales are below break-even, which requires {bep.1} of them; the loss is to be borne by [one?{who}\|the partners]. |
| `down` | when `downShort`: In the adverse case, cash falls short by {down.short} in {down.short.first}. {respond.down}. |
| `severe` | when `severeShort`: In the severe case, cash falls short by {severe.short} in {severe.short.first}. {respond.severe}.<br>else: In the severe case, the minimum DSCR falls to {severe.low} in {severe.low.fy}. |
| `written` | The first year requires sales at {use.1} of capacity; {written.few} given a written commitment. |
| `risk` | {risk.1}. |

Data: `{"see":{"low":"repay","bep":"sales","down":"cases","severe":"cases","written":"buyers","risk":"risks"},"most":5}`

#### `summary.todo` version 3

Rule `summary.todo`.

| Part | Words |
|---|---|
| `title` | Pending items |

Data: `{"see":"close"}`

### The report's words: the documents to submit with the application (Chapter 12)

`documents.json`, dated 25-12-2026. Read 25-12-2026. The years, months and paragraphs are each row's own `n`. The encumbrance certificate's 13 years is Rahul's figure and usual practice: no published checklist read gives a number of years, so it stays unverified. Source: Rahul's list of 25-12-2026 (review of the 37 points, PR-32), each row checked against the source it names in `sources`. A row whose source is a scheme or an RBI direction is a rule; a row whose source is a bank's published checklist is usual practice, and the lender may ask for more or for less.

#### `lede.docs` version 1

Rule `ch.docs`.

| Part | Words |
|---|---|
| `text` | Documents required in support of this application. |

#### `table.docs` version 1

Rule `ch.docs`.

| Part | Words |
|---|---|
| `head.what` | Document |
| `head.why` | Purpose |

#### `docs.kyc` version 1

Rule `ch.docs`.

| Part | Words |
|---|---|
| `title` | Constitution, KYC and registration |
| `proprietor.what` | PAN of the proprietor, with Aadhaar or another officially valid document |
| `proprietor.why` | Identity and address: RBI KYC Directions, {year}, para {para} |
| `trade.what` | Shop and Establishment licence, income-tax return or utility bill in the name of the business |
| `trade.why` | Proof of business besides Udyam registration: RBI KYC Directions, {year}, para {para} |
| `deed.what` | Partnership deed and registration certificate of the firm |
| `deed.why` | Constitution of the firm: RBI KYC Directions, {year}, para {para} |
| `llp.what` | LLP agreement and certificate of incorporation |
| `llp.why` | Constitution of the limited liability partnership |
| `firmPan.what` | PAN of the [llp?LLP\|firm] |
| `firmPan.why` | Tax identity: RBI KYC Directions, {year}, para {para} |
| `partners.what` | PAN and Aadhaar of the partners, authorised signatories and beneficial owners |
| `partners.why` | Identity and address: RBI KYC Directions, {year}, para {para} |
| `partnerList.what` | List of partners with their profit shares, and proof of the registered office |
| `partnerList.why` | Partners and address: RBI KYC Directions, {year}, para {para} |
| `incorporation.what` | Certificate of incorporation, Memorandum and Articles of Association |
| `incorporation.why` | Constitution of the company: RBI KYC Directions, {year}, para {para} |
| `companyPan.what` | PAN of the company |
| `companyPan.why` | Tax identity: RBI KYC Directions, {year}, para {para} |
| `board.what` | Board resolution for the borrowing and the authorised signatories |
| `board.why` | Authority to borrow: RBI KYC Directions, {year}, para {para} |
| `directors.what` | PAN and Aadhaar of the directors, authorised signatories and beneficial owners |
| `directors.why` | Identity and address: RBI KYC Directions, {year}, para {para} |
| `shares.what` | List of directors and shareholding pattern, and proof of the registered office |
| `shares.why` | Management and ownership: RBI KYC Directions, {year}, para {para} |
| `udyam.what` | Udyam Registration Certificate |
| `udyam.why` | [cgtmse?MSME status, and the registration number CGTMSE cover needs\|MSME status of the enterprise] |
| `gst.what` | GST registration certificate, where registered |
| `gst.why` | Tax registration and place of business |

Data: `{"rows":[{"id":"proprietor","when":["one"],"n":{"year":"2025","para":"23"},"source":"rbi"},{"id":"trade","when":["one"],"n":{"year":"2025","para":"31"},"source":"rbi"},{"id":"deed","when":["!one","!company","!llp"],"n":{"year":"2025","para":"34"},"source":"rbi"},{"id":"llp","when":["!one","llp"],"source":"bankB"},{"id":"firmPan","when":["!one","!company"],"n":{"year":"2025","para":"34"},"source":"rbi"},{"id":"partners","when":["!one","!company"],"n":{"year":"2025","para":"34"},"source":"rbi"},{"id":"partnerList","when":["!one","!company"],"n":{"year":"2025","para":"34"},"source":"rbi"},{"id":"incorporation","when":["company"],"n":{"year":"2025","para":"33"},"source":"rbi"},{"id":"companyPan","when":["company"],"n":{"year":"2025","para":"33"},"source":"rbi"},{"id":"board","when":["company"],"n":{"year":"2025","para":"33"},"source":"rbi"},{"id":"directors","when":["company"],"n":{"year":"2025","para":"33"},"source":"rbi"},{"id":"shares","when":["company"],"n":{"year":"2025","para":"33"},"source":"rbi"},{"id":"udyam","source":"cgtmse"},{"id":"gst","source":"bankB"}]}`

#### `docs.cost` version 1

Rule `ch.docs`.

| Part | Words |
|---|---|
| `title` | Cost of project, contribution and premises |
| `land.what` | Agreement to sell or sale deed of the land |
| `land.why` | Land: {amount} in the cost of project |
| `building.what` | Civil estimate by a chartered engineer, and building plan sanctioned by the local authority |
| `building.why` | Building: {amount} in the cost of project |
| `plant.what` | Supplier quotations or proforma invoices for plant and machinery[quoted?, as listed in Chapter 6\|] |
| `plant.why` | Plant and machinery: {amount} in the cost of project |
| `fittings.what` | Quotations for furniture and other assets |
| `fittings.why` | Furniture and other assets: {amount} in the cost of project |
| `promoter.what` | Bank statement, deposit receipt or certificate from a chartered accountant for the promoter’s contribution |
| `promoter.why` | Promoter’s contribution: {amount} in the means of finance |
| `unsecured.what` | Confirmation letter from each lender of the unsecured loans |
| `unsecured.why` | Unsecured loans: {amount} in the means of finance |
| `rent.what` | Rent or lease deed of the business premises |
| `rent.why` | [rentSaid?Rent of {amount} a year in the projected expenses\|Right to occupy the business premises] |
| `own.what` | Ownership deed and latest property-tax receipt of the business premises |
| `own.why` | Right to occupy the business premises |
| `premises.what` | Rent or lease deed, or ownership deed, of the business premises |
| `premises.why` | Right to occupy the business premises |

Data: `{"rows":[{"id":"land","when":["land"],"amount":["land"],"source":"bankB"},{"id":"building","when":["building"],"amount":["building"],"source":"bankC"},{"id":"plant","when":["plant"],"amount":["machinery"],"source":"bankC"},{"id":"fittings","when":["fittings"],"amount":["furniture","otherAssets"],"source":"bankC"},{"id":"promoter","amount":["promoter"],"source":"bankA"},{"id":"unsecured","when":["unsecured"],"amount":["unsecured"],"source":"rahul"},{"id":"rent","when":["rented"],"amount":["rent"],"source":"bankA"},{"id":"own","when":["owned"],"source":"bankA"},{"id":"premises","when":["!rented","!owned"],"source":"bankA"}]}`

#### `docs.security` version 3

Rule `ch.docs`.

| Part | Words |
|---|---|
| `title` | Security and net worth |
| `title-deeds.what` | Title deed of the property with the chain of earlier deeds, and the latest property-tax receipt |
| `title-deeds.why` | [valued?Property offered as security: market value {amount}\|Property offered as security] |
| `encumbrance.what` | Encumbrance certificate of the property for the last {years} years (or as required by the lender) |
| `encumbrance.why` | Absence of earlier charges on the property |
| `valuation.what` | Valuation report by a valuer on the lender’s panel |
| `valuation.why` | Market value and security cover |
| `deposit.what` | Fixed deposit receipt, with the depositor’s consent to a lien |
| `deposit.why` | Lien in favour of the lender[depositValued?, value {amount}\|] |
| `insurance.what` | Life insurance policy, its latest premium receipt and the insurer’s surrender value certificate |
| `insurance.why` | Assignment in favour of the lender[insuranceValued?, surrender value {amount}\|] |
| `savings.what` | National Savings Certificates or Kisan Vikas Patra, with the pledge form |
| `savings.why` | Pledge in favour of the lender[savingsValued?, value {amount}\|] |
| `goldBond.what` | Holding certificate or demat statement of the Sovereign Gold Bonds |
| `goldBond.why` | Pledge in favour of the lender[goldBondValued?, value {amount}\|] |
| `guarantor.what` | Identity and address proof, income-tax returns, and statement of assets and liabilities of the third-party guarantor |
| `guarantor.why` | The guarantor’s net worth |
| `cgtmse.what` | Consent of the borrower to CGTMSE cover and its annual guarantee fee |
| `cgtmse.why` | [property?Guarantee cover for the portion of the loan not secured by the property\|Guarantee cover in place of collateral and third-party guarantee] |
| `worth.what` | Statement of assets and liabilities of [one?the proprietor\|[company?the directors\|the partners]] and guarantors |
| `worth.why` | Net worth of the [one?promoter\|promoters] |

Data: `{"rows":[{"id":"title-deeds","when":["property"],"amount":["collateral"],"source":"bankA"},{"id":"encumbrance","when":["property"],"n":{"years":"13"},"source":"rahul"},{"id":"valuation","when":["property"],"source":"bankC"},{"id":"deposit","when":["deposit"],"amount":["deposit"],"source":"rahul"},{"id":"insurance","when":["insurance"],"amount":["insurance"],"source":"rahul"},{"id":"savings","when":["savings"],"amount":["savings"],"source":"rahul"},{"id":"goldBond","when":["goldBond"],"amount":["goldBond"],"source":"rahul"},{"id":"guarantor","when":["guarantor"],"source":"rahul"},{"id":"cgtmse","when":["cgtmse"],"source":"cgtmse"},{"id":"worth","source":"bankA"}]}`

#### `docs.record` version 1

Rule `ch.docs`.

| Part | Words |
|---|---|
| `title` | Financial record |
| `accounts.what` | Financial statements and income-tax returns of the business for the last {years} years |
| `accounts.why` | Past performance of the existing business |
| `statements.what` | Statements of all bank accounts of the business for the last {months} months |
| `statements.why` | Turnover and conduct of the accounts |
| `returns.what` | GST returns for the last {months} months, where registered |
| `returns.why` | Turnover as reported for tax |
| `loans.what` | Sanction letters and account statements of the existing loans |
| `loans.why` | Existing loans included in the debt service |
| `itr.what` | Income-tax returns of [one?the proprietor\|[company?the directors\|the partners]] for the last {years} years, where filed |
| `itr.why` | Income of the [one?promoter\|promoters]; the business is new and has no past accounts |
| `bank.what` | Bank statements of [one?the proprietor\|[company?the directors\|the partners]] for the last {months} months |
| `bank.why` | Source of the promoter’s contribution |
| `either.what` | Financial statements, income-tax returns for the last {years} years and bank statements for the last {months} months |
| `either.why` | Record of the business, or of the [one?promoter\|promoters] where it is new |

Data: `{"rows":[{"id":"accounts","when":["existing"],"n":{"years":"3"},"source":"bankA"},{"id":"statements","when":["existing"],"n":{"months":"12"},"source":"bankB"},{"id":"returns","when":["existing"],"n":{"months":"12"},"source":"bankB"},{"id":"itr","when":["fresh"],"n":{"years":"3"},"source":"bankA"},{"id":"bank","when":["fresh"],"n":{"months":"12"},"source":"bankA"},{"id":"either","when":["!existing","!fresh"],"n":{"years":"3","months":"12"},"source":"bankB"},{"id":"loans","when":["running"],"source":"bankB"}]}`

#### `docs.scheme` version 2

Rule `ch.docs`.

| Part | Words |
|---|---|
| `title` | Government scheme: [otherScheme?{scheme.name}\|[pmegp?PMEGP\|[pmfme?PMFME\|Mudra]]] |
| `pmegp.what` | PMEGP application on the KVIC portal, with its Application ID |
| `pmegp.why` | Margin money of {amount}: PMEGP guidelines, para {para} |
| `special.what` | Caste certificate or special category certificate |
| `special.why` | Special category rates: PMEGP guidelines, para {para} |
| `rural.what` | Rural area certificate |
| `rural.why` | Rural rate of margin money: PMEGP guidelines, para {para} |
| `classEight.what` | Class VIII pass certificate |
| `classEight.why` | Project cost above {limit}: PMEGP guidelines |
| `edp.what` | EDP training certificate |
| `edp.why` | Required before disbursement: PMEGP guidelines, para {para} |
| `pmfme.what` | PMFME application on the scheme’s portal, with its reference number |
| `pmfme.why` | Capital subsidy of {amount} |
| `fssai.what` | FSSAI registration or licence |
| `fssai.why` | Food safety compliance of the processing unit |
| `tarun.what` | Closure letter of the earlier Tarun loan |
| `tarun.why` | Tarun Plus is available only on repayment of an earlier Tarun loan |
| `mudra.what` | Mudra loan application, on JanSamarth or at the branch |
| `mudra.why` | Collateral-free loan under CGFMU guarantee |
| `other.what` | {paper} |
| `other.why` | [subsidised?Capital subsidy of {amount}\|Eligibility under the scheme] |

Data: `{"rows":[{"id":"pmegp","when":["pmegp"],"amount":["subsidy"],"n":{"para":"11.8"},"source":"pmegp"},{"id":"special","when":["pmegp","special"],"n":{"para":"11.6"},"source":"pmegp"},{"id":"rural","when":["pmegp","rural"],"n":{"para":"11.6"},"source":"pmegp"},{"id":"classEight","when":["classEight"],"source":"pmegp"},{"id":"edp","when":["edp"],"n":{"para":"11.14"},"source":"pmegp"},{"id":"pmfme","when":["pmfme"],"amount":["subsidy"],"source":"pmfme"},{"id":"fssai","when":["pmfme"],"source":"pmfme"},{"id":"mudra","when":["mudra"],"source":"mudra"},{"id":"tarun","when":["mudra","tarunRepaid"],"source":"mudra"},{"id":"other","when":["otherScheme"],"amount":["subsidy"],"source":"other"}]}`

### The report's words: the money (Chapters 5 to 9 and Annex A)

`money.json`, dated 22-11-2026. Words only. A finding prints only when its condition holds on the engine's figures; none true, the plain title. Source: SPEC4 (docs/design-reference/report-specimen-4/build.cjs, lines 291–332 and 371–421), as Rahul read it (docs/REPORT-REVIEW.md §11). Every figure fills a slot from the engine.

#### `picture.timeline` version 2

Rule `ch.timeline`; only when `beforeSales`.

| Part | Words |
|---|---|
| `title` | {mor} months from first disbursement to commencement of sales |
| `note` | The loan dates follow from the repayment terms; the intermediate steps are as planned by [one?{who}\|the partners]. |
| `head.when` | Timing |
| `head.what` | Milestone |
| `drawn` | First disbursement of term loan |
| `sale` | [payFromSale?Commencement of sales; repayment begins\|Commencement of sales] |

#### `timeline.reading` version 4

Rule `ch.timeline`.

| Part | Words |
|---|---|
| `text` | when `expansion` and `beforeSales` and `idcLump`: During this period the new line generates no revenue while the existing business continues. Interest during construction, {idc}, accrues until the end of the moratorium, is paid then in one sum, and is included in the cost of project.<br>when `expansion` and `beforeSales` and `idcAdded`: During this period the new line generates no revenue while the existing business continues. Interest during construction, {idc}, is capitalised to the loan and included in the cost of project.<br>when `expansion` and `beforeSales`: During this period the new line generates no revenue while the existing business continues. Interest during construction, {idc}, is paid from the earnings of the existing business and included in the cost of project.<br>when `beforeSales` and `idcLump`: During this period the unit generates no revenue. Interest during construction, {idc}, accrues until the end of the moratorium, is paid then in one sum, and is included in the cost of project.<br>when `beforeSales` and `idcAdded`: During this period the unit generates no revenue. Interest during construction, {idc}, is capitalised to the loan and included in the cost of project.<br>when `beforeSales`: During this period the unit generates no revenue. Interest during construction, {idc}, is paid by [one?{who}\|the partners] and included in the cost of project.<br>else: Sales commence in {start}, the month of first disbursement; there is no pre-operative period. |

#### `picture.money-in-out` version 5

Rule `ch.cost`.

| Part | Words |
|---|---|
| `title` | [one?Promoter’s\|Promoters’] contribution of {promoter.pct} of the cost of project; term loan sought for the balance |
| `uses` | Cost of project |
| `funds` | Means of finance |
| `head.amount` | ₹ lakh |
| `head.backs` | Basis |
| `building` | when `quote.building`: As per the {quote.building}<br>else: [one?The proprietor’s\|The partners’] estimate |
| `machinery` | when `quote.machinery`: As per the {quote.machinery}<br>when `quotedShort`: Supplier quotations, listed below; the balance is [one?the proprietor’s\|the partners’] estimate<br>when `quoted`: Supplier quotations, listed below<br>else: [one?The proprietor’s\|The partners’] estimate |
| `idc` | when `idcLump`: Up to commencement of sales; accrued and paid in one sum at the end of the moratorium<br>when `idcAdded`: Up to commencement of sales; capitalised to the term loan<br>when `expansion`: Up to commencement of sales of the new line; paid from the earnings of the existing business<br>else: Up to commencement of sales; paid by [one?{who}\|the partners] |
| `margin` | [one?Proprietor’s\|Promoters’] margin on stock and receivables |
| `wc` | First full year’s stock and receivables less creditors, the whole requirement |
| `wcLoan` | Working-capital loan (cash credit) |
| `wcLoan.note` | Revolving facility, renewed annually |
| `promoter` | [one?Promoter’s contribution\|Promoters’ contribution] |
| `promoter.note` | {promoter.pct} of the cost of project |
| `loan` | when `pmegp`: Term loan sought, less the capital subsidy<br>when `pmfme`: Term loan sought, less the capital subsidy<br>else: Term loan sought |
| `loanIdc` | when `idcLump`: Interest during construction, accrued on the term loan<br>else: Interest during construction, capitalised to the term loan |
| `loan.note` | Repayable in {n} [monthly?monthly\|quarterly] instalments |
| `earnings` | Internal accruals of the existing business |
| `earnings.note` | Interest during construction, met from the existing business |
| `subsidy` | Capital subsidy |
| `unsecured` | Unsecured loans |
| `own` | [one?The proprietor’s\|The partners’] estimate |
| `worked` | As computed |
| `total` | Cost of project and means of finance |

#### `cost.loan` version 4

Rule `ch.cost`.

| Part | Words |
|---|---|
| `text` | The term loan of {asked} carries interest at {rate} a year.[netted? The capital subsidy of {subsidy} is set off against it, and interest and instalments run on the other {loan}.\|] It is repayable in {n} [monthly?monthly\|quarterly] instalments from {first}, the first being {instalment}. |

#### `cost.wc` version 6

Rule `ch.cost`; only when `wc`.

| Part | Words |
|---|---|
| `text` | when `composite`: The composite loan includes a working-capital limit of {wc}, assessed on the holding periods in Chapter 11. The whole working-capital requirement forms part of the cost of project. The total credit exposure, term loan and working-capital limit together, is {exposure}.<br>when `wcTyped`: A working-capital limit of {wc} is sought in addition, as stated by the borrower. Assessed on the holding periods in Chapter 11, at the lower of {wcShare} of the working-capital requirement and the turnover method, the limit works out to {wcWorked}. The total credit exposure, term loan and working-capital limit together, is {exposure}.<br>else: A working-capital limit of {wc} is sought in addition, assessed on the holding periods in Chapter 11. The total credit exposure, term loan and working-capital limit together, is {exposure}. |

#### `table.quotes` version 1

Rule `ch.cost`; only when `quoted`.

| Part | Words |
|---|---|
| `title` | Quotations for machinery and equipment |
| `head.item` | Machine or equipment |
| `head.vendor` | Supplier |
| `head.ref` | Quotation |
| `head.qty` | Quantity |
| `head.amount` | ₹ lakh |
| `total` | Total as quoted |

#### `table.releases` version 1

Rule `ch.cost`; only when `staged`.

| Part | Words |
|---|---|
| `title` | Disbursement of the term loan |
| `head.month` | Month |
| `head.stage` | Milestone |
| `head.amount` | ₹ lakh |
| `first` | First disbursement |
| `total` | Term loan |

#### `table.security` version 1

Rule `ch.cost`.

| Part | Words |
|---|---|
| `title` | Security for the loans |
| `head.what` | Asset |
| `head.how` | Nature of charge |
| `head.amount` | ₹ lakh |
| `primary` | Primary security, the assets the loan finances |
| `beside` | Collateral security and guarantees |
| `land` | Land |
| `building` | Building and civil works |
| `machinery` | Plant and machinery |
| `vehicles` | Commercial vehicles |
| `fittings` | Furniture and other assets |
| `stocks` | Stock and book debts, for the working-capital limit |
| `property` | Immovable property, at market value |
| `deposit` | Fixed deposit |
| `insurance` | Life insurance policy, at surrender value |
| `savings` | National Savings Certificates or Kisan Vikas Patra |
| `goldBond` | Sovereign Gold Bonds |
| `guarantor` | Third-party guarantor |
| `mortgage` | Mortgage |
| `hypothecation` | Hypothecation |
| `lien` | Lien |
| `assignment` | Assignment |
| `pledge` | Pledge |
| `guarantee` | Personal guarantee |
| `cover` | Guarantee cover |

#### `lede.sales` version 2

Rule `ch.sales`.

| Part | Words |
|---|---|
| `text` | Projected sales, costs and profit, year-wise, with the break-even level of sales. |

#### `table.sales-profit` version 4

Rule `ch.sales`.

| Part | Words |
|---|---|
| `title` | when `profit1` and `patGrows` and `useRises`: Net profit from the first year, {fy.1}, rising with capacity utilisation<br>when `profit1`: Net profit from the first year, {fy.1}<br>when `profit2`: Net loss in the first year, {fy.1}; net profit from the second year<br>else: Sales and profit, year-wise |
| `note` | [pricesFlat?Selling prices are held constant throughout\|Selling prices are escalated by {price.growth} a year]; [fixedByYear?fixed costs are as estimated for each year\|fixed costs are escalated by {fixed.growth} a year]. |
| `head` | ₹ lakh, unless stated |
| `use` | Capacity utilisation |
| `head.sold` | Quantity sold |
| `head.price` | Selling price |
| `head.sales` | Sales by product |
| `sold` | {name} ({many}) |
| `price` | {name} (₹ per {one}) |
| `product.sales` | {name} |
| `sales` | Sales |
| `variable` | Variable costs (materials and others) |
| `fixed` | Fixed costs (salaries, rent, maintenance) |
| `pbdit` | Earnings before interest, depreciation and tax |
| `tlInterest` | Interest on term loan |
| `tlInterestNew` | Interest on proposed term loan |
| `tlInterestRunning` | Interest on existing term loans |
| `wcInterest` | Interest on working-capital limit |
| `guaranteeFee` | Guarantee fee |
| `depreciation` | Depreciation |
| `preliminary` | Preliminary expenses written off |
| `pbt` | Profit before tax |
| `tax` | Tax |
| `pat` | Profit after tax |

#### `picture.sales-breakeven` version 2

Rule `ch.sales`.

| Part | Words |
|---|---|
| `title` | when `bepClearLater`: Sales below break-even in the first year and above it from the second year<br>when `bepAllClear` and `bepFallsEach`: Sales above break-even in every year, with a widening margin<br>when `bepAllClear`: Sales above break-even in every year<br>else: Sales against break-even, year-wise |
| `note` | Sales of each year against break-even sales, and break-even as a percentage of that year’s sales. |
| `head` | ₹ lakh, unless stated |
| `sales` | Sales |
| `bepSales` | Break-even sales |
| `bepPct` | Break-even, share of sales |

#### `worth.reading` version 3

Rule `ch.sales`; only when `irr`.

| Part | Words |
|---|---|
| `text` | Over the loan period the project IRR is {irr.project} a year, against a cost of borrowing of {rate}. The computation is at A.7. |

#### `lede.repay` version 2

Rule `ch.repay`.

| Part | Words |
|---|---|
| `text` | Lenders generally look for a DSCR of at least {level.low} in each year and an average of at least {level.avg} over the loan period. |

#### `picture.cover-by-year` version 6

Rule `ch.repay`.

| Part | Words |
|---|---|
| `title` | when `reading.comfortable` and `partLow`: DSCR above the benchmark in every full year of sales<br>when `reading.comfortable`: DSCR above the benchmark in every year<br>when `reading.tight` and `partLow`: Debt service is covered in every full year of sales; minimum DSCR in {dscr.low.fy}<br>when `reading.tight`: Debt service is covered in every year; minimum DSCR in {dscr.low.fy}<br>when `yearsShort`: Cash available for debt service falls short of debt service in {dscr.short.n}<br>else: Cash available for debt service falls short of debt service in {dscr.low.fy} |
| `note` | DSCR in times: each year against the single-year benchmark of {level.low}, and the average over the loan period against the benchmark of {level.avg}. At {just}, cash available for debt service equals debt service. |
| `head` | Times |
| `dscr` | DSCR |
| `over` | Average |
| `part` | Average without {dscr.part.fy}, the last part year |

#### `reading.dscr` version 7

Rule `ch.repay`.

| Part | Words |
|---|---|
| `text` | when `reading.comfortable` and `partLow`: {dscr.first.fy} has {first.months} of sales; its DSCR of {dscr.first} is shown but not tested against the benchmarks, which apply from the first full year of sales. From then on the DSCR is at least {dscr.low} in every year, against a benchmark of {level.low}. The average DSCR over the loan period, {dscr.first.fy} included, is {dscr.avg}, against a benchmark of {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the average DSCR is {dscr.avg.part}.]<br>when `reading.tight` and `partLow`: {dscr.first.fy} has {first.months} of sales; its DSCR of {dscr.first} is shown but not tested against the benchmarks, which apply from the first full year of sales. From then on debt service is covered in every year; the minimum DSCR is {dscr.low} in {dscr.low.fy}, [lowAbove?above\|below] the single-year benchmark of {level.low}. The average DSCR over the loan period, {dscr.first.fy} included, is {dscr.avg}, against a benchmark of {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the average DSCR is {dscr.avg.part}.]<br>when `reading.comfortable`: The DSCR is at least {dscr.low} in every year, against a benchmark of {level.low}. The average DSCR over the loan period is {dscr.avg}, against a benchmark of {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, in which a full year’s cash is set against only the instalments falling due in it, the average DSCR is {dscr.avg.part}.]<br>when `reading.tight` and `lowFirst`: Debt service is covered in every year. The minimum DSCR is {dscr.low} in {dscr.low.fy}, the first year, [lowAbove?above\|below] the single-year benchmark of {level.low}. The average DSCR over the loan period is {dscr.avg}, against a benchmark of {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the average DSCR is {dscr.avg.part}.][has.cases? Chapter 9 sets out the effect of a weaker first year.\|]<br>when `reading.tight`: Debt service is covered in every year. The minimum DSCR is {dscr.low} in {dscr.low.fy}, [lowAbove?above\|below] the single-year benchmark of {level.low}. The average DSCR over the loan period is {dscr.avg}, against a benchmark of {level.avg}.[avgPart? Without {dscr.part.fy}, the last part year, the average DSCR is {dscr.avg.part}.]<br>when `yearsShort`: Cash available for debt service falls short of debt service in {dscr.short.n}. The DSCR of {dscr.low.fy} is {dscr.low}. The shortfall is to be met by [one?the proprietor\|the partners], or the loan amount or repayment period revised before the application is made.<br>else: In {dscr.low.fy} cash available for debt service falls short of debt service: the DSCR is {dscr.low}. The shortfall is to be met by [one?the proprietor\|the partners], or the loan amount or repayment period revised before the application is made. |

#### `table.cash-for-loan` version 3

Rule `ch.repay`.

| Part | Words |
|---|---|
| `title` | Debt service coverage summary |
| `note` | DSCR = cash available for debt service ÷ debt service, year-wise. |
| `head` | ₹ lakh |
| `pat` | Profit after tax |
| `depreciation` | Add: depreciation |
| `preliminary` | Add: preliminary expenses written off |
| `tlInterest` | Add: interest on term loan |
| `tlInterestNew` | Add: interest on proposed term loan |
| `tlInterestRunning` | Add: interest on existing term loans |
| `other` | Add: other adjustments |
| `available` | Cash available for debt service |
| `interest` | Interest on term loan |
| `principal` | Principal instalments |
| `principalNew` | Principal, proposed term loan |
| `principalRunning` | Principal, existing term loans |
| `service` | Debt service |

#### `table.ratios` version 2

Rule `ch.repay.ratios`.

| Part | Words |
|---|---|
| `title` | Selected projected financial ratios |
| `note` | Each ratio is computed from the statements in Annex A. Under its name: its trend and, where lenders set a benchmark for a new loan, that benchmark; a year short of it is marked ↓ (↑ where the benchmark is a maximum), and the benchmark is met only where every year meets it. For the other ratios the trend is from the first full year to the last. |
| `head.what` | Ratio |
| `least` | benchmark ≥ |
| `most` | benchmark ≤ |
| `sep` | ,  |
| `below` | ↓ |
| `above` | ↑ |
| `none` | – |

#### `lede.cases` version 3

Rule `ch.cases`.

| Part | Words |
|---|---|
| `text` | Each of the {cases.n} cases is recomputed in full: the change assumed, its effect on the DSCR and on cash, and the response proposed by [one?{who}\|the partners]. |

#### `picture.three-cases` version 3

Rule `ch.cases`.

| Part | Words |
|---|---|
| `title` | when `severeSafe`: Debt service is covered in every year in all {cases.n} cases<br>when `downSafe`: Debt service is covered in every year in the adverse case, but not in the severe case<br>else: DSCR in each case, year-wise |
| `note` | when `lateCases`: DSCR in times, year-wise, in each case. A delayed start moves the last instalments into a further year.<br>else: DSCR in times, year-wise, in each case. |
| `head` | Times |

#### `table.cases` version 5

Rule `ch.cases`.

| Part | Words |
|---|---|
| `head.case` | Case and change assumed |
| `head.low` | Lowest year’s DSCR |
| `head.avg` | DSCR over the loan |
| `head.cash` | Cash at the lowest year end |
| `head.do` | Response proposed by [one?{who}\|the partners] |
| `base.why` | As projected |
| `base.do` | No change |
| `short` | deficit, first in |
| `without` | {avg} without {fy} |
| `note` | Cash in ₹ lakh. Each case changes only what it names; tax, working capital and cash follow from it. The size of each change is assumed for this line of activity (Chapter 11). |

#### `lede.annexA` version 2

Rule `annex.a`.

| Part | Words |
|---|---|
| `text` | The projected statements in full, in rupees, year-wise. Sales by product are in Chapter 7. |

#### `statement.pl-bs` version 4

Rule `annex.a`.

| Part | Words |
|---|---|
| `pl` | Projected statement of profit and loss |
| `bs` | Projected balance sheet, at each year end |
| `pl.note` | when `closesPart`: The term loan closes in {loan.closes}, part-way through {dscr.part.fy}; operations run all {last.months} months of that year. |

Data: `{"pl":"A.1","bs":"A.2"}`

#### `statement.cf-dscr` version 3

Rule `annex.a`.

| Part | Words |
|---|---|
| `cf` | Projected cash flow statement |
| `dscr` | Debt service coverage computation |

Data: `{"cf":"A.3","dscr":"A.4"}`

#### `statement.ratios-worked` version 7

Rule `annex.a.ratios`.

| Part | Words |
|---|---|
| `title` | Computation of each ratio |
| `lede` | Each ratio is computed from the projected statements, in rupees. A total may differ from the sum of its lines by a rupee on account of rounding. |
| `divided` | ÷ |
| `usual.least` | Benchmark for a new loan: minimum |
| `usual.most` | Benchmark for a new loan: maximum |
| `from` | Lines from |
| `not` | Not counted |
| `bs` | the balance sheet, A.2 |
| `pl` | profit and loss, A.1 |
| `a4` | A.4, computation of numerator and denominator |
| `plbs` | profit and loss, A.1, and the balance sheet, A.2 |
| `currentRatio` | Current ratio |
| `currentRatio.what` | Current assets ÷ current liabilities. |
| `currentRatio.top` | Current assets |
| `currentRatio.bottom` | Current liabilities |
| `debtEquity` | Debt-equity |
| `debtEquity.top` | Long-term debt |
| `debtEquity.bottom` | Tangible net worth |
| `debtEquity.what` | Long-term debt ÷ tangible net worth (net worth less intangible assets). |
| `tolTnw` | TOL/TNW |
| `tolTnw.bottom` | Tangible net worth |
| `tolTnw.what` | Total outside liabilities ÷ tangible net worth (net worth less intangible assets). |
| `tolTnw.top` | Total outside liabilities |
| `interestCover` | Interest cover |
| `interestCover.what` | Profit before interest and tax ÷ interest of the year. |
| `interestCover.top` | Profit before interest and tax |
| `interestCover.bottom` | Total interest |
| `netMarginPct` | Net profit margin |
| `netMarginPct.what` | Profit after tax as a percentage of sales. |
| `facr` | Net fixed assets ÷ term loan |
| `facr.what` | Net fixed assets ÷ term loan outstanding. |
| `facr.none` | Loan repaid |
| `grossMarginPct` | Gross margin |
| `grossMarginPct.what` | Sales less variable costs, as a percentage of sales. |
| `grossMarginPct.top` | Sales less variable costs |
| `ebitdaMarginPct` | Operating margin (EBITDA) |
| `ebitdaMarginPct.what` | Profit before interest, depreciation and tax, as a percentage of sales. |
| `roce` | Return on capital employed (ROCE) |
| `roce.what` | Profit before interest and tax as a percentage of capital employed. |
| `roce.top` | Profit before interest and tax |
| `roce.bottom` | Capital employed |
| `roe` | Return on equity (ROE) |
| `roe.what` | Profit after tax as a percentage of net worth. |
| `assetTurnover` | Asset turnover |
| `assetTurnover.what` | Annual sales ÷ total assets. |
| `pbdit` | Profit before interest, depreciation and tax |
| `fixed` | Fixed costs |
| `assets` | Total assets |
| `dscr` | Debt service coverage (DSCR) |
| `dscr.what` | Cash available for debt service ÷ debt service. |
| `stock` | Stock |
| `debtors` | Debtors |
| `cash` | Cash and bank |
| `wcLoan` | Working-capital limit |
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

#### `statement.wc-worth-repay` version 4

Rule `annex.a`.

| Part | Words |
|---|---|
| `wc` | Working-capital assessment |
| `worth` | Project return (IRR and NPV) |
| `schedule` | Term loan repayment schedule |
| `fy` | Year |
| `interest` | Interest |
| `principal` | Principal |
| `closing` | Closing balance |
| `worth.what` | Cash outflow and inflow |
| `worth.annual` | Annual net cash inflows (cash available less working-capital margin addition) |
| `worth.amount` | ₹ |
| `worth.irr` | Project IRR, a year |

Data: `{"wc":"A.6","worth":"A.7","schedule":"A.8"}`

### The report's words: what the Professional report adds (the first year month by month, the dates that matter, each loan and limit)

`professional.json`, dated 28-11-2026. Words only. A part prints only at the Professional level (engine/data/report/rules/levels.json). Source: TIERS (docs/rows/TIERS.md): Rahul, 27-11-2026, “we do need templates for project reports, from basic to polished to sophisticated, whatever, to advanced”. The months are engine/report-month.ts's, worked twice. Every figure fills a slot from the engine.

#### `lede.monthly` version 2

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | Chapter 8 is by full years. This chapter sets out the first year month-wise from the commencement of sales in {start}: whether the cash of each month meets the debt service falling due in it and, where it does not, the cash to be held to bridge it. Sales and costs of the year are spread evenly over the months of sales; interest and instalments of each loan fall in the months of its schedule. Figures are before tax, which is paid annually. |

#### `picture.months-cover` version 3

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `title` | when `monthsShort`: Cash available for debt service falls short in {months.short.n}<br>else: Cash available covers debt service in every month |
| `note` | ₹ lakh. Cash available: profit before interest, depreciation and tax, less interest on the working-capital limit[guarantee? and the guarantee fee\|]. Debt service: interest and instalment of each term loan in the month. |
| `head` | ₹ lakh |
| `cash` | Cash available |
| `due` | Debt service |

#### `table.months` version 2

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `title` | Monthly statement |
| `note` | ₹ lakh. Costs: materials and other variable costs, and fixed costs. Interest and fees: on the working-capital limit[guarantee?, the guarantee\|] and each term loan. Surplus: the balance of the month after debt service; cumulative from the commencement of sales. |
| `head.month` | Month |
| `head.sales` | Sales |
| `head.costs` | Costs |
| `head.pbdit` | PBDIT |
| `head.finance` | Interest and fees |
| `head.repaid` | Principal repaid |
| `head.left` | Surplus |
| `head.total` | Cumulative surplus |
| `year` | Year |

#### `reading.monthly` version 2

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | when `monthsTotalShort`: The cumulative surplus after debt service is lowest in {months.low.month}, at {months.low}. As it is negative, [one?{who} is\|the partners are] to hold that amount in cash, or draw it from the limit, by then.<br>when `monthsShort`: In {months.short.n} the cash of the month falls short of debt service ({months.short}), and the surplus of earlier months covers it: the cumulative surplus is never negative.<br>when `monthsEven`: Cash available covers debt service in every month, and the surplus after debt service is the same each month, {months.least}.<br>else: Cash available covers debt service in every month; the lowest monthly surplus after debt service is {months.least}, in {months.least.month}. |

#### `withheld.monthly` version 2

Rule `ch.monthly`.

| Part | Words |
|---|---|
| `text` | The monthly statement is not printed: {months.why} |

#### `table.milestones` version 2

Rule `ch.timeline.milestones`.

| Part | Words |
|---|---|
| `title` | Key milestones |
| `head.when` | Timing |
| `head.what` | Milestone |
| `drawn` | First disbursement of term loan |
| `start` | Commencement of sales |
| `first` | First instalment |
| `full` | Planned full utilisation, {use.full} |
| `last` | Term loan repaid in full |
| `running` | Existing term loan repaid in full |

#### `table.facilities` version 5

Rule `ch.cost.facilities`.

| Part | Words |
|---|---|
| `title` | Proposed credit facilities |
| `head.what` | Facility |
| `head.amount` | ₹ lakh |
| `head.rate` | Rate p.a. |
| `head.how` | Repayment |
| `loan` | Proposed term loan |
| `loan.how` | {n} [monthly?monthly\|quarterly] instalments from {first}[holiday?, after a moratorium of {mor}\|] |
| `subsidy` | Of which, capital subsidy set off against the loan |
| `wc` | Working-capital limit |
| `wc.how` | Drawn as required; renewed annually |
| `exposure` | Total credit exposure |
| `interest` | when `carriedLump`: Interest accrued during the moratorium, payable in one sum at its end<br>when `carriedLater`: Interest during the moratorium, capitalised to the term loan<br>else: Interest during construction, capitalised to the term loan |
| `peak` | when `carriedLump`: Peak exposure (including accrued interest)<br>when `carriedLater`: Peak exposure (including capitalised interest)<br>else: Peak exposure (including capitalised IDC) |
| `running` | Existing term loan |
| `running.how` | On its existing terms, until {running.end} |
| `guarantee` | Guarantee cover on the loans ({guarantee.label}) |
| `guarantee.how` | Annual fee on the amount guaranteed, a finance cost |
