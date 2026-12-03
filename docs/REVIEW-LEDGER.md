# Review ledger: Rahul's points, how each was answered, and the skill that carries it

Every point of every review, one line each, so none is lost and none need be said again (`take-a-review`). Write a review's points here before any work, newest review first; a point raised before is marked **again** with where. A point is done only when every place its class reaches is done: every tool, both modes, every step and state, the page and the papers (`docs/lessons/rahul.md`, "The standing review"). Full wording sits in the decisions named (`docs/DECISIONS.md`) and the rows (`docs/rows/`). Skills: **show** `show-dont-tell`, **flow** `smooth-flow`, **maths** `loan-cash-model` (its carry-across table holds what is open in each engine), **review** `take-a-review`.

## Open

| # | Point | Status | Reaches |
|---|---|---|---|
| O1 | "Ugly and boring and bland … antigravity.google looks alive, ours looks dead" (D-1, point 9) | **Done 22-11-2026 (PR #225, D-UX-385)**: every tool's first screen has a turning ring of dashes after antigravity.google (`halo` in `site/src/field.ts`); the DSCR's shows the example's years beside the words | Every tool's first screen, DSCR, project report, estimate, CMA; the figures still the engine's (show) |
| O2 | "Effective communication through a harmonious use of text and graphics", in D-1 to D-5 and all four PR reviews, each fixed only where pointed | **Swept 23-11-2026 (O2, O2b, O2c on this branch's PR and #227)**: every tool's first screen, the loan's life, the estimate's Compare and Stages, the CMA's limit, needs and funding, the report's who pays, loan period and limit, and their papers; the DSCR was already drawn. Done when Rahul says it is better | Every block on every page and paper (show, its sweep) |
| O3 | D-1 points 1 and 3, running loans by their terms with their interest added back, never carried to the project report | Open: `engine/report.ts` `existingEmis` is one flat yearly lump; planned in `docs/HANDOFF.md` | Every engine that sizes a loan (maths) |
| O4 | "Historical DSCR omits proposed loan servicing" (D-9, 25-11-2026, point 1): FY24 to FY26 leave out the new loan; a past-years-only look must work too | **Built 25-11-2026, DSCR7 (D-POL-23)**: each audited year actual and pro forma (the new loan's fullest twelve months added; cash as booked), in Simple's year by year and the working; past years read alone from the latest audited year. **Again**: D-POL-19 gave past years, not the new loan in them | Every engine that sizes a loan (maths) |
| O5 | "Existing loan repayment changes navigate elsewhere" (D-9, point 2), again after the report's "change in place" | **Built 25-11-2026, DSCR7**: the running loans' repayment, the year ahead's estimate and the finance-cost split now change in place; `tests/dscr-in-place.test.ts` fails any stated assumption that would leave the page. **Again**: D-2 point 6 and D-4 point 4, fixed for the fields named then, not the class | Every edit on all four tools (flow) |
| O6 | "Historical and projected DSCR separated" (D-9, point 3) | **Built 25-11-2026, DSCR7**: one year by year, past years first, each marked actual, pro forma or projected, in Simple's band and the working's one strip of cards. **Again**: D-POL-19 put the past years in their own table | Every year-by-year answer (show) |
| O7 | "Cards don't support horizontal swiping" (D-9, point 4): pills and cards in step | **Built 25-11-2026, DSCR7**: the cards swipe by finger, mouse drag and two-finger trackpad (`site/src/worked/swipe.ts`), the year pills following; the audited years' pills follow their deck. **Again**: the wheel of D-3 point 6 snapped but did not follow the cards | Every year strip on all four tools (flow) |
| O8 | "Loan disbursement year ignores historical selection" (D-9, point 5): defaults to FY26-27 | **Built 25-11-2026, DSCR7 (D-POL-23)**: a business with audited years is never asked the start year; the page names the years from the books, the year drawn and the year repayment starts after the holiday | Every inferred value (rule 14) |
| O9 | "Existing loan servicing potentially counted twice" (D-9, point 6): inside past statements and as entered | **Built 25-11-2026, DSCR7**: no double count found; the engine test holds it, and `reconcileRunning` sets the books' term-loan service beside the running loans entered, saying when the books show loans that none entered covers | Every engine that sizes a loan (maths) |
| O10 | "Simple mode suddenly opens professional mode" (D-9, point 7): scroll lost, "See the answer" lands oddly, no lasting step indicator | **Built 25-11-2026, DSCR7**: Simple stays Simple (a missing answer opens its question, not Professional); Back returns to the place left; the walk lands on the answer; Professional keeps "Step i of n" in its sticky bar. **Again**: D-4 point 12 and the report's change-in-place | Every move between steps and modes (flow) |
| O11 | "Each option user chooses and gives us information, should decide what is not applicable to the user now" (EL-2, eligibility, 28-11-2026): a class, every tool's questions | Open: ELIG2 builds it in the eligibility (`docs/rows/ELIG2.md`, the flow); the rule is `smooth-flow` item 5; the DSCR, project report, estimate and CMA not yet swept for questions their earlier answers rule out | Every tool's flow (flow) |
| O12 | "Don't use any bank name at all. Least of all [the lender typed on the Tripadi paper]." (29-11-2026) | **Done, PR nobank1**: every bank and lender name taken out of the repo (the CMA's methods cited to the Nayak and Tandon committees, set up by RBI); `tests/no-bank-name.test.ts` fails on any; the RBI, the regulator, is the one exception. DSCR8 Q7 settled | Every page, paper, film text, data source and note |
| O13 | "Hero1 close it" (29-11-2026) | **Done**: PR #266 closed, its branch kept; its HANDOFF row removed | HERO1 only |
| O14 | "I will look at law draft later but fix what is not modelled and fix what breaks" (29-11-2026) | **Planned, LAW1** (`docs/rows/LAW1.md`); T2, T3 done in #309; T4, P4, T16 in DSCR8c | Every tool that taxes or sizes a loan |
| O16 | "Keep yellow edge" (01-12-2026, on #349's screenshots of the sheet with and without it). **Again**: D-6 point 2 (D-UX-383) asked for it; O19's walk took it off (D-UX-405) | **Done, #349**: the marigold edge back on every sheet through the one rule in `global.css`; the site check fails a sheet without it (show) | Every sheet: the DSCR's, the report's, the CMA's, the estimate's, the eligibility's, Your clients', and the running summary's on a phone |
| O15 | "The fixes should be shared across all modules, we don't want to waste time fixing the same things again and again" (29-11-2026). **Again**: Rahul, 28-11-2026, ENGINE1 | **Rule of LAW1 and every row after**: one shared function, one cross-tool test (`tests/law-across.test.ts`) that fails when a fix lands in one tool only; the copies folded by ENGINE1 | `loan-cash-model` carry-across table |

## Every tool

**RC1 (29-11-2026), the release check's "Significant and polish": six critics over the 17 pages (`docs/rows/RC1.md`). Row RC2b (`docs/rows/RC2.md`), on Rahul's word for the lane. The DSCR's own point is DSCR8 8d's; its shared parts are fixed here.**

| # | Point | Answered | Skill |
|---|---|---|---|
| RC-1 | Keypads and hints: "25 L", "1.2 Cr", "6,00,000" asked of boxes that open the decimal pad | **Done, RC2b**: `keypad` in `fields.tsx` opens the full keyboard on every ₹ box (letters for L and Cr), the number pad kept for rates and counts; a test guards it | flow |
| RC-2 | A red line far from its way forward: the report's red result, the CMA's verdict and its failing plan's **Use this plan**, the eligibility short of the loan asked | **Done, RC2b**: the report's red bar leads to its plans from every step; the CMA's red verdict has **Make it viable** under it and a failing plan offers no **Use this plan**; the eligibility short of the loan lists what could carry it and the smaller loan that fits | flow |
| RC-3 | The report's headline and its plans: a lower loan that passes is not said; ₹5,92,834 beside ₹5,95,000 | **Done, RC2b**: `report/model.ts` says "At a loan of ₹…" when the lower loan is the one that passes, as **Borrow less** does | show |
| RC-4 | The CMA: the gap missing from the red verdict; "All questions answered" while the security cover waits; four words for one idea; years broken at the hyphen | **Done, RC2b**: the gap leads the red verdict; the status counts what still waits; **benchmark** the one word on every tool's pages and papers; `keepYears` keeps a year whole in every shared part that prints one (the check, What if, the plans, the reading, the ratio years), short years on a phone where seven columns leave no room | show |
| RC-5 | The estimate: dashes while provisional; **Change** and **Why?** on every line; the range drawn like a slider; "94 of 101 lines verified at their pages" | **Done, RC2b**: a line of what comes for each part while provisional; each line one button; the range a band with a tick; "94 of the 101 rates checked against their source". A figure from the first fact (D-UX-358) is still open | show |
| RC-6 | The eligibility: the first question below the screen at 360; the whole answer one live region; "tightest"; "Applicant 1Amounts a year" | **Done, RC2b**: a shorter lead and the other cases folded put the first question on the first screen at 360; one short spoken line; "the month with the least to spare"; the space fixed in `Fold.tsx`, shared | flow, show |
| RC-7 | The projections: "8 benchmarks" beside "All 7"; long lines | **Done, RC2b**: `worked/RatioYears.tsx` names the ratios that miss or says every one meets, no second total (shared with the report and the CMA); lines capped | show |
| RC-8 | The schedule's example: no answer bar at 360; the EMI not the hero | **Done, RC2b**: the EMI (or first instalment) is the hero with how long it runs; the shared `AnswerBar` under the questions on a phone | show |
| RC-9 | The specimen: reports one after another with no way back up, contents unlinked; lines of 99 to 109 characters; "a picture in the printed report" with none; "1Who will run the business" | **Done, RC2b**: each copy's chapters linked, a **Contents** link kept in the corner (an arrow on a phone); prose at 30em (about 70 characters); the picture note gone; the space after each chapter's number, in the reader too | show |
| RC-10 | Everywhere: notes at 14 px and line height 1.43, lines past 80 characters at 1280; headings that skip a level | **Done, RC2b**: `text-sm` at line height 1.5 site-wide; the inline question card an h2 when it sits under the title, the schedule's answer an h2; the site check now fails a broken year and a skipped heading on every page and step it walks | show |

**UX-1 (01-12-2026), Rahul in chat after the estimate review (E-3): "basically i saw three areas in every tool that needed a more thoughtful look". **Again**: O1 (the first screen), O2 (text and graphics), RC1; each was fixed block by block, never as one design from the first screen to the last. Row UX1 (`docs/rows/UX1.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-1.1 | "The first page of the module: it is somewhere in the middle, somewhere on the side" | Open, UX1 | show |
| UX-1.2 | "The journey: we did help in dscr module with explaining the user what goes at every step, we also did to some extent on the loan eligibility module" | Open, UX1 | flow |
| UX-1.3 | "The last page where it all comes together: its a mess on most modules, with so much to communicate, the visual hierarchy is not well figured out, some coherent thought should be developed and it should be applied consistently adapting to the needs and requirement of the module or section in question" | Open, UX1 | show |
| UX-1.4 | "There are pockets of great UI/UX but not from start to finish at every turn, no sir we are far from that." | Open, UX1: done only on Rahul's word, every tool walked first screen to paper | show, flow |

**UX-2 (02-12-2026), Rahul on #363's preview, a phone photo of the report's first step, dark. **Again**: UX-1.1 and UX-1.2 (UX1a found "the report has no first screen, it opens on the form").**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-2.1 | "The more options reveal simple and expert after the user has filled the form." | **Built, #363**: the report opens on the first screen the DSCR, estimate and CMA have (Simple or Professional, then the worked example); past it, the switch stands at the top of every step, one shared part (`worked/ModeSwitch.tsx`) in all four tools. More options no longer holds it | flow |
| UX-2.2 | "And it should be professional not expert" | **Built, #363**: "Professional" on every screen word and the privacy page; the saved value stays `expert` so kept drafts open as they were | show |
| UX-2.3 | "Consistency in workflow is still not acheived." | **Part, #363**: the same door and the same switch. **Open**: the report's Simple still asks a step's questions together, where the other three ask one a screen (`worked/Ask.tsx`); UX1c for the report (`docs/rows/UX1.md`) | flow |

**UX-3 (02-12-2026), Rahul in chat with "Merge" for #363, and a phone video of a home page made in Claude Design. **Again**: UX-2.3, UX-1.2.**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-3.1 | "I hope you have not made the same mistake on the start screen with the project report module that we have just fixed in every module in UX1 etc. sessions. The journey indicator" | **Found, yes** (walked on #363's preview at 390 and 1440): past Simple, the DSCR, estimate and CMA clear the page and put Back, "11 questions left" and Start over on the top line with the bar under it; the report keeps the site bar, its title, two lines of intro and privacy, the switch and the worked example above the step, so its "13 questions left" sits halfway down the screen, with no Back or Start over beside it, and a step asks two to six boxes together. **Open**: UX1c for the report, its Simple on `Ask` (`docs/rows/UX1.md`) | flow |
| UX-3.2 | "I am also planning a redesign of the homepage … I need your views on it first" (the Claude Design demo: one sentence naming the jobs, a grid of seven tool tiles each with its figure, a tile opening into the tool's question, its answer and its film, a dark closing band) | **Views given in chat; Rahul's word 02-12-2026** (trust line removed, headline rewritten, the modules to follow, old site at 2e27acf): `docs/rows/HOME1.md` | show, flow, film |

**UX-7 (02-12-2026), Rahul in chat with two phone shots of the live home, after #365 merged. "First a small task". **Again**: UX-6.3 (the gap) and UX-4.3 (the footer, redesigned then but not cut). Row HOME1, "Rahul's review 4" (`docs/rows/HOME1.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-7.1 | "Fix the gap on top, it should be reasonable if it is needed at all." | **Done.** The empty room between the headline and the first tile was the pinned headline's scroll run, 30% of the screen (253 px on a phone); now about an eighth (`home.css`), and the reading ends as the tiles meet the headline's foot, never later (`clock.ts`, its floor 160 to 80 px). Found too: the pinned headline's last underline peeked under the tiles at the hero's end; the stage holds 3 rem under it now. The gap under the top bar (UX-6.3) kept | show, film |
| UX-7.2 | "The understand your business, plan your finances, and prepare for funding. Either integrate it into the text in a meaningful way or remove it." | **Removed.** The closing sentence says the same three things in Rahul's own words ("Read your business's figures, know your loan, and have the papers ready"). The site check now fails the line if it comes back | show |
| UX-7.3 | "The bottom of the site is a mess, complete mess of repetitions, unnecessary things. Fix it." | **Done, every page** (`Base.astro`, one footer). Cut: the closing band's seven buttons (the tiles above and the Tools menu list them), the footer's second name and slogan ("Loan papers, ready for the lender"), "The tools / Seven… / All tools" (the top bar's menu), the page-wide name on home, the caps labels. Kept, in one strip: the privacy line, the name once with the year, the policies and the site map in one even grid. The closing sentence now reads to its last word by the page's end. | show |
| UX-7.4 | "The bottom has to be the same for every page so where does this different line on dscr page came from" | **Done.** It was not the footer: four tools (DSCR, project report, estimate, CMA) put their own "answers kept" line at the foot of their first screen, just above the footer. It now sits under the intro, where the other tools' shared head (`ToolHead.astro`) already put it; every page ends on the same footer | show |

**UX-6 (02-12-2026), Rahul in chat on PR #365, HOME1's preview. Row HOME1, "Rahul's review 3" (`docs/rows/HOME1.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-6.1 | "I accept your recommendations" (UX-5.4: reading light; marigold for one meaning; the name rests after about four turns) | **Done, all three.** Reading light: one reading head runs through the sentence with the scroll; a word not yet reached stands pale and comes to ink as the head reaches it, the hero's opening clause read on landing (`home.css`, `.hl .w`). Marigold: the report's tile left marigold (UX-6.5); marigold on home now marks only the line under a tool phrase and what opens a tool. The name: `logo.ts` rests on "Artha" after four turns, pointing still turns it | show, film |
| UX-6.2 | "Remove the navy blue background in light mode, make it all the same light color" | **Done.** The closing band takes the page's light ground in light mode (navy only in dark). **Also reached:** the DSCR's years band (`.band-desk`, `Worked.tsx`) the same way, and the band's buttons and focus ring now follow the light page. **Left:** the DSCR film's poster on home stays on its navy frame: it is the approved film (FILM1c) and changes with a new render | show |
| UX-6.3 | "Have some gap between top and from where text starts" | **Done.** The pinned headline stands a clear gap under the top bar (2.25 to 3 rem) and keeps it when the bar hides; the hero opens lower too | show |
| UX-6.4 | "The icon animations appear by spreading the text on each side as one scrolls down. Can we do better icon and better animations." **Reopened, 02-12-2026**: "I meant I wanted it this way but done better", with a video of reboot.studio, where glossy objects open room in the sentence as the reading reaches them | **Misread, then answered.** First we took "spreading" as the fault and held the line still, a small icon raised like a footnote mark. Now each tool phrase ends with an app-style tile in its tool's colour (`tool-cards.ts`, `tile`; pale looks deepened, two new tokens `--t-sky`, `--t-amber`): soft light from the top left, a bright edge, a coloured glow and a contact shadow, the tool's mark from `tile-icons.ts` in white. Room in the line opens with the reading head (`--h`, scrubbed with the scroll's catch-up, eased by a smoothstep), the tile springs in with a slight turn and a 9% overshoot (a damped spring, CSS `linear()`), its strokes draw after, and on the way back it drops away and the room closes. The comma or stop after a tile rides with it, so neither starts a line alone. Reduced motion and no script: open and still. Reading light, underline, light ground, top gap and green report kept. Walked at 390 and 1440 px, light and dark, at rest, mid-scroll and frame by frame through a spring. Site check (UX-6.4): tiles hold the icons, rooms shut at the top and on the way back, open, in and lit once read, open and still under reduced motion. Lesson in `docs/lessons/rahul.md` | show, film |
| UX-6.5 | "You can change the color of project report to a different color." | **Done.** The report's tile is a deep green with a mint figure, light and dark; the tools menu's chip follows from the same look (`tool-cards.ts`). The DSCR and eligibility tiles keep their marigold figures on ink: small, not a block | show |

**UX-5 (02-12-2026), Rahul in chat on PR #365, HOME1's preview. Row HOME1, "Rahul's review 2" (`docs/rows/HOME1.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-5.1 | "The animations and colors on the text should not be distracting instead they should reduce the cognitive load and attract focus" | **Done, #365**: walked mid-scroll at 390 and 1440 px: six mark kinds in one sentence (ruled paper, cover line, two marigold blocks, ruler, words changing colour) and every marked word doubled by red and marigold shadows while it draws. Now one mark for every tool phrase, an underline drawn under its words in reading order as the scroll goes; the words stay full ink; each tool's own picture is its pill. Colour means one thing: marigold marks "this opens a tool" | show, film |
| UX-5.2 | "The artha (hindi and english) should not move [with] scroll, it should move on it own mind." **Again**: UX-4.2 tied it to the scroll | **Done, #365**: `logo.ts` turns the word on a clock of its own, Artha held longer than अर्थ; pointing or focus holds it (WCAG 2.2.2's pause); it rests while the tab is hidden; under reduced motion it does not turn by itself | film |
| UX-5.3 | "Underlines, shadows and yellow highlights: are these focus inducing or distracting?" | **Answered in chat and built**: the shadows distract (they blur a word exactly as it is read: gone); the yellow blocks compete (two equal blocks pull the eye two ways: gone); the underline guides (it runs the way the eye reads and says "a link": kept, as the one mark). The pills' shadow, a soft lift, stays. Found too: the odometer pills rolled from "0.00×" and "₹0.00Cr", a figure no engine gave (rule 14): now each pill shows its true figure, arriving, never counting up | show |
| UX-5.4 | "What else can we do." | **Answered in chat**: the ideas not built, for Rahul's word, in `docs/rows/HOME1.md`, "Rahul's review 2" | show, film |

**UX-4 (02-12-2026), Rahul in chat on PR #365, HOME1's preview. Row HOME1, "Rahul's review 1" (`docs/rows/HOME1.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| UX-4.1 | "The text animation and the widgets placed between text, their animation reveal is linked to scroll down, it's syncopation with scroll. As of now, everything loads just on landing on the page." **Again**: HOME1's own spec, point 2 ("Scroll plays each phrase's mark and rewinds it") and 6 ("nothing moves unless the reader does"). Cause: `clock.ts` measures a headline already on the first screen as fully in view (`t` = 1), so its marks play out in 1.4 s on landing | **Done, #365**: the hero headline and its line stand pinned under the bar (`[data-stage]`) while the tiles rise over them as one sheet; `--p` follows the scroll itself, 0 at the top, whole as the tiles reach the headline's foot (a run of about 0.4 of the screen, measured), rewinding on the way back; the night band's the same way as it crosses the screen. Nothing plays on landing. Tile films: pointing plays one on a desktop, its place on the screen scrubs it on a phone. The site check fails a `--p` above 0 at scroll 0, a mark not whole by then, and one not rewound | film, show |
| UX-4.2 | "The arthaganit (ganit is different color) artha is in hindi, english." | **Done, #365**: one part, `Logo.astro`, in the top bar and the footer of every page: "Artha" turns to अर्थ and back each 160 px of scroll (480 turned only after the bar had hidden, so it was never seen) and on pointing; "ganit" stays English in `--logo-2`, the marks' red on paper (5.2:1) and marigold at night (10:1); the box takes each word's width, so अर्थ sits against "ganit". The site check wants "ganit" in its colour top and bottom | show |
| UX-4.3 | "The footer is not redesigned." 7a draws no footer; it is ours to design in 7a's cloth | **Done, #365**: on every page, in 7a's cloth: the name, the promise in Anek with its phrase underlined in marigold, caps labels, an ink "All tools →" pill (still the one link), the privacy line; home ends on the name the width of the page. The checks on the policies, the site map, the one "All tools" and the count still hold | show |
| UX-4.4 | "The tools menu is not redesigned." 7a's phone menu is a dark "Tools ▾" pill; the menu it opens and the desktop list on other pages kept their old look | **Done, #365**: one part, `ToolsMenu.astro`, from one list (`tool-cards.ts`, the tiles' own): each tool a chip in its tile's colour with its icon (`tile-icons.ts`), in the tiles' order. A phone and a tablet: the ink "Tools" pill opens a sheet, a row a tool with its question, the page it is on marked "You are here". From 1280 px a tool page lists the seven in the bar, chip and short name. The site check wants the seven in order, each with its chip | show, flow |
| UX-4.5 | "The bigger tile is project report and it is the first tile." Built: the DSCR first, the report second and two wide (7a's order) | **Done, #365**: report, DSCR, CMA, estimate, projections, eligibility, schedule (`tool-cards.ts`), the report first and two wide on every width; the night band's buttons and the menu read the same list. Test and site check updated | show |

## DSCR

**D-12 (28-11-2026), an outside forensic audit of the same Tripadi Enterprises paper, sent by Rahul (kept whole: `docs/reviews/2026-11-28-dscr-forensic.md`; the lender's name it carried, typed on the paper's page 1, is removed: no bank is named in this repo, Rahul, 29-11-2026). Row DSCR8 (`docs/rows/DSCR8.md`), which takes in TAX2.** "The loan amortisation mathematics is substantially correct, but the statement has material weaknesses in its accounting presentation, tax assumptions, cash-flow methodology and underlying financial projections … The ₹1,358 surplus is the most important number in this report." Rahul: "we need to make substantial changes." Each money point checked against the paper and the engine, every figure worked a second way from first principles (the scratch script of 28-11-2026; the figures are in DSCR8's tests). Verdict first: **right**, **partly** right or **wrong**, with why.

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "EMI … ₹6,25,566.79 … matches the statement"; principal after the holiday ₹4,61,91,465, interest in the EMI years ₹2,13,69,749, the yearly principal and interest "no material arithmetic error" (2.2 to 2.4) | **Right**: worked again, all to the rupee. Nothing to change | maths |
| 2 | "Monthly compounding … approximately 9.38% effective … Does [the lender] actually intend monthly compounding?" (2.1) | **Partly**: (1.0075)^12 − 1 = 9.381%, but adding each month's interest at its end is D-POL-13, Rahul's words and the common bank practice; the fault is that the paper never says so. **Again**: D-11 point 3. **Open, row DSCR8**: the paper says "interest added at each holiday month's end, 9.38% a year in effect" | show, maths |
| 3 | "Surplus over requirement ₹1,358 … the most important number … the margin is practically zero" (1, 3.4) | **Right**: 93,84,860 − 1.25 × 75,06,802 = 1,358; PBDIT of 2028-29 may fall only ₹1,814 (0.015%). **Open, DSCR8**: the answer prints the headroom of the lowest year in rupees and the fall each driver can take before 1.25 | show, maths |
| 4 | "A small change in … tax rate, EBITDA, depreciation, interest, working capital interest, additional expenses, actual loan disbursement date … commercially fragile" (3.4) | **Right**. **Open, DSCR8**: break points per driver on the page and paper (with point 3) | show, maths |
| 5 | "Do not present 1.87 without explaining the part-year effect": 1.74 without the last part year, 1.70 aligned to the 108 EMI months (3.3) | **Right**: 1.8744, 1.7405, 1.7012 worked again; without both part years 1.6685. The paper shows 1.74 only in the working (pages 3 and 4 give 1.87 alone). **Again**: D-POL-25 works the average without the last part year only; a first part year still counts. **Open, DSCR8**: 1.74 beside 1.87 wherever 1.87 shows; the first part year's question to Rahul (Q4) | show, maths |
| 6 | "Cash accrual is not necessarily actual free cash flow … inventory, receivables, payables, capex, maintenance, withdrawals … no working-capital movement schedule" (3.2 A) | **Partly**: the DSCR's cash accrual is the lender convention and leaves these out by design; `engine/lender.ts` `cashCheck` already sets working capital growth and capex against it, but only once sales are typed under More options, so this paper had none. **Open, DSCR8**: the paper says in one line what the DSCR leaves out and that the cash check covers it | show, maths |
| 7 | Added interest shown under "Other non-cash charges (amortisation, amounts written off)": ₹12,81,224 and ₹26,80,241, "These amounts are not amortisation" (3.2 B) | **Right**. **Again**: D-11 point 2. **Open, DSCR8**: its own line, "Interest added to the loan, not paid" **Engine done, b9f1e30**: its own line in cash available (`interestAdded`); the paper's words, DSCR8b. | show, maths |
| 8 | "Working capital interest is treated asymmetrically … a term-loan-only DSCR … the report should explicitly say so" (3.2 C) | **Partly**: deducting it from profit and leaving it out of the service is the term-loan method in `engine/data/dscr.json`, and the conservative one, as it says; the paper names the method but not what follows. **Open, DSCR8**: one line under the method | show |
| 9 | "A separate global debt-service calculation is required"; "Global DSCR: coverage after all debt obligations" (3.2 C, 7.3, 9) | **Partly**: the `all-borrowings` method exists in `dscr.json` but the paper shows one method; a cash credit has no fixed principal, so a global figure takes its interest only. **Open, DSCR8**: when working capital interest is typed, the all-borrowings DSCR beside the term-loan one | show, maths |
| 10 | "Tax rate 25.168% … the company must qualify for the concessional regime … not established" (4, 4.1) | **Right**: 22% × 1.10 × 1.04 = 25.168% is section 200 of the 2025 Act (115BAA), a choice the company makes, never asked. **Open, DSCR8**: the paper names the regime and its section; Q2 | show, maths |
| 11 | "The Income-tax Act, 2025 came into force on 1 April 2026 … identify the applicable tax-year provisions" (4.1) | **Right**: `engine/data/tax.json` already cites section 200 of the 2025 Act, but the paper prints neither. **Open, DSCR8**: the paper cites the 2025 Act's section, the 1961 one in brackets | show |
| 12 | "Tax = PBT × 25.168% … assumes book profit equals taxable profit": tax depreciation, disallowances, losses, MAT (4.2) | **Partly**: losses carried in are asked where the case can have them (TAX1); a company on section 200 pays no MAT (1961 s.115JB(5A)); tax depreciation on written-down value is not worked (**again**: LAWS-DRAFT T7, a stated assumption never printed). **Open, DSCR8**: the paper states "tax on book profit, the book depreciation typed, losses as asked" | show, maths |
| 13 | "The model deducts capitalised moratorium interest … obtains a tax benefit … cannot be accepted without further evidence" of the loan's purpose and the asset's first use (4.3) | **Right** (first marked Partly; Rahul, 29-11-2026: "it does mention it"): it names the deduction as wrong and "particularly important", on the purpose ground (LAWS-DRAFT T4: interest before first use goes to the asset's cost). A second ground stands beside it: added interest is not paid, so it is deducted only as the instalments repay it (**again**: D-11 point 1, LAWS-DRAFT T2, s.37(4) of the 2025 Act). Worked: total tax ₹3,28,31,477 whatever the release; 2027-28 3.47 becomes 3.31 (released earliest first), 3.21 (pro rata) or 3.20 (last); 2028-29 rises to 1.35, 1.26 or stays 1.25. **Open, DSCR8**: T2 and T3 in the engine; T4 when the purpose is asked (Q1, Q3) **Done (engine), b9f1e30**: added interest deducted as the instalments repay it, earliest first (D-POL-29), in the DSCR and the report; T4 (the purpose) stays open, A7. | maths |
| 14 | Tax sensitivity: 26% 1.2436, 27.82% 1.2291, 31.20% 1.2021 (4.4) | **Right**: all three worked again (the rates read as 25% × 1.04, 25% × 1.07 × 1.04 and 30% × 1.04). **Open, DSCR8**: a tax-rate line among the break points | maths |
| 15 | "Establish whether Tripadi Enterprises is actually a company … CIN, PAN, constitution, registered office" (5.1, 10.1, 12.1) | **Partly**: the page asks who pays the tax, which settles the rate; the constitution beyond that changes no figure. PAN and CIN are the borrower's to write, never ours to store (CLAUDE.md 19). **Open, DSCR8**: the paper names the constitution typed ("a company") and leaves the borrower's identifiers to them | show |
| 16 | "No accounting framework or accounting policies … Ind AS applicability … ₹250 crore and ₹500 crore" (5, 5.2, 8 page 5, 10.16) | **Partly**: the thresholds are right, but no DSCR figure turns on the framework except the borrowing cost (point 17). **Open, DSCR8**: one line: figures as typed, cash accrual by the lender convention, the framework that of the borrower's books | show |
| 17 | "Borrowing costs: Ind AS 23 / AS 16 … the most important accounting issue … the bank capitalising unpaid interest into the loan does not automatically mean … into a fixed asset"; the five-line reconciliation table (5.3) | **Partly**: right in law, but it is LAWS-DRAFT P4 and T4 (**again**), and it turns on a purpose the page never asks. **Open, DSCR8**: one reconciliation of the added interest (accrued, added to the loan, deducted for tax when repaid) on the paper; the asset's share when the purpose is asked (Q3) | show, maths |
| 18 | "Depreciation ₹10 lakh every year … unsupported … could materially overstate projected profit. It could also distort the tax calculation" (5.4, 6.4) | **Partly**: true of profit, but on the DSCR more depreciation raises the ratio through its tax shield: 2028-29 at ₹20 L 1.2837, at ₹40 L 1.3508; a flat ₹10 L errs low. **Open, DSCR8**: the paper says depreciation is the borrower's typed figure, held flat, the eighth optional field (CLAUDE.md 17) | show, maths |
| 19 | "Ind AS 12 / AS 22 … current tax, deferred tax asset, deferred tax liability" (5.5) | **Wrong** for a DSCR: deferred tax moves no cash, and the cash available deducts only the tax paid. Nothing to change | maths |
| 20 | "A DSCR statement should be supported by a cash-flow forecast … Ind AS 7 / AS 3" (5.6, 10.8) | **Partly**: a cash-flow forecast is the project report's and the CMA's; the DSCR paper is the cash-accrual convention. **Open, DSCR8**: the paper points to the cash check (point 6); the report and CMA keep theirs | show |
| 21 | "The statement also describes this as sales growth … sales growth is not EBITDA growth" (6.1) | **Right**: the engine grows the typed PBDIT by the rate, and `site/src/dscr/document.ts:290` and `site/src/dscr/words.ts:185` call it "sales growth". **Open, DSCR8**: "Growth in PBDIT a year" on the page and paper, every tool that grows a profit checked for the same label | show |
| 22 | "Prepare a revenue and operating-cost projection, with EBITDA emerging as the result"; "no detailed operating cost assumptions" (6.1, 8 pages 2 to 3, 11 first) | **Partly**: right for a full appraisal, and the project report builds profit so; the DSCR asks Rahul's seven inputs and no more (CLAUDE.md 17). **Open, DSCR8**: the paper says the PBDIT is the borrower's own figure and points to the project report | show |
| 23 | "Working capital interest grows 10% annually … no information about inventory … drawing power … peak working capital" (6.2) | **Partly**: the rate is the stated growth, the working-capital build is the CMA's. **Open, DSCR8**: the paper says the working-capital interest grows with the PBDIT rate, stated | show |
| 24 | "'Loans already running: None' … the same page provides for interest on other borrowings (working capital) of ₹10 lakh … A cash credit facility is also a borrowing" (6.3, 10.5) | **Right**: `words.ts:185` "Loans already running" means running term loans. **Open, DSCR8**: "Term loans already running: none" and the working capital named beside it, page and paper | show |
| 25 | "No maintenance capital expenditure … all depreciation … treated as available cash" (6.5) | **Partly**: the convention adds depreciation back; capex sits in `cashCheck` (point 6). **Open, DSCR8**: with point 6 | show, maths |
| 26 | "Is 1.25 the legally prescribed minimum? No … the report does not identify the relevant [lender] credit policy … should identify the source of these benchmarks" (7.1, 8 page 5, 10.17) | **Right**: `engine/data/dscr.json` says 1.25 is common in Indian lending, Rahul's choice, "not checked against a published source"; the paper prints none of it. **Open, DSCR8**: the paper prints the levels' source and "each lender sets its own" | show |
| 27 | "Weighted average … 1.874. The arithmetic average of the ten annual ratios is approximately 2.04 … disclosing both" (7.2) | **Partly**: both figures right (1.8744, 2.0366), but the mean of ratios is inflated by the two part years (3.47, 3.55), so beside 1.87 it would mislead. **Open, DSCR8**: the paper says the average is by totals, as `dscr.json` sets, and why; the mean of ratios only without the part years | show, maths |
| 28 | "There could also be other obligations: vehicle loans, equipment loans, unsecured loans, related-party borrowings, lease liabilities, guarantees … no debt confirmation" (7.3, 10.13) | **Partly**: the page asks running loans and leases; this case typed none, and the paper said "None" without saying what it covers. **Open, DSCR8**: with point 24, "none typed" naming what was asked | show |
| 29 | "The model assumes the entire ₹4.223 crore is drawn in December 2026. There is no drawdown schedule" (7.4) | **Right**: `engine/loan.ts` has one draw. **Open, DSCR8**: draws in stages under More options (Q5) | maths, flow |
| 30 | "9% for the entire 120-month period … A bank appraisal should include at least a rate sensitivity" (7.5, 10.11) | **Right**: the DSCR has no rate stress (`dscr.json` `lender.stress` moves price and costs only). Worked: +1% gives EMI ₹6,56,799 and 2028-29 1.2064; +2% ₹6,89,124 and 1.1651. **Again**: `loan-cash-model` rule 9 asks a rate stress; the project report has +1. **Open, DSCR8**: rate +1 and +2 on every paper, no input needed | show, maths |
| 31 | "Processing fees, documentation, legal and valuation, insurance, commitment charges" (7.6) | **Partly**: one-time costs, outside the DSCR convention, but cash in the first year. **Open, DSCR8**: the paper says fees are not in it; a fee line only in the project report's cost | show |
| 32 | "If Ind AS 109 applies … effective-interest-rate measurement" (7.6) | **Wrong** for a DSCR: the effective interest rate spreads fees in the books and moves no cash. Nothing to change | maths |
| 33 | "Status shown as Complete … misleading given missing supporting schedules" (8 page 1, and "should not be described as … complete lender-ready … merely because all the calculations have been generated") | **Partly**: "Complete" (`document.ts:488`) means every input was given, which it does not say. **Open, DSCR8**: "Every input given" in place of "Complete", with what the lender will still ask for | show |
| 34 | "No business activity or loan purpose: material omission" (8 page 1, 4.3, 12.2) | **Right**: never asked, and T4 turns on it. **Open, DSCR8**: the purpose under More options (Q3) | flow, maths |
| 35 | "Loan amount stated without explaining post-moratorium principal" (8 page 1) | **Right**. **Again**: D-11 point 3. **Open, DSCR8**: page 1 says "₹4,22,30,000 drawn; ₹4,61,91,465 to repay after ₹39,61,465 added in the holiday" | show |
| 36 | "No historical financial statements … forecast cannot be validated" (8 pages 2 to 3, 10.14) | **Partly**: audited years are taken and shown when typed (DSCR7, D-POL-23); this case typed none and the paper does not say so. **Open, DSCR8**: "no audited years typed" said once | show |
| 37 | "Authorised signatory section blank: incomplete execution" (8 page 4, 10.18) | **Partly**: it is left for the borrower to sign. **Open, DSCR8**: marked "for the borrower to sign" | show |
| 38 | "Loan schedule does not separately identify capitalised interest as a distinct component of debt" (8 pages 6 to 8) | **Right**. **Open, DSCR8**: the holiday's months show the interest added and the balance it builds, in the schedule | show |
| 39 | "The report does correctly state that it is not a CA's certificate. That disclaimer should remain" (8) | **Right**: kept | show |
| 40 | Five schedules: operating projections, statements, working capital and cash flow, debt schedules, DSCR (9) | **Partly**: the project report and the CMA hold the first four; the DSCR stays the short paper of seven inputs. **Open, DSCR8**: carried as table, nothing new built | maths |
| 41 | "Base case, downside case, severe downside"; "Stress-case DSCR" (9) | **Partly**: `lender.stress` (price −5%, costs +10%) needs sales; break points and the rate stress need none. **Open, DSCR8**: with points 4 and 30 | show, maths |
| 42 | "What is the actual moratorium arrangement? Capitalised … serviced monthly … quarterly … accrued but payable at the end … not yet sanctioned" (12.3) | **Partly**: `engine/loan.ts` has paid and added, both D-POL-13; quarterly service and a lump at the holiday's end are not there. **Open, DSCR8**: Q6 | maths, flow |
| 43 | "I would not recommend changing the financial assumptions merely to make the DSCR pass 1.25 … reducing the eligible loan amount or increasing the repayment period" (12) | **Right**: the page already offers the largest loan (₹4,22,36,827 worked again against the paper's ₹4,22,36,826, a rupee of rounding) and the shortest repayment. Nothing to change | maths |
| 44 | "Not yet suitable for unconditional reliance" (11) | **Partly**: a DSCR paper is the borrower's projection, as its "not a CA's certificate" says; what it can do is say what it rests on. **Open, DSCR8**: the stated assumptions printed whole (points 10 to 31) | show, review |

**D-11 (28-11-2026, 15:10 IST), the Tripadi Enterprises DSCR paper (model case: ₹4,22,30,000 at 9%, 12-month holiday with interest added to the loan, 108 EMIs).** "The interest on new term loan is deducted in FY 2026-27 and 2027-28, when interest is being capitalised … you only claim deduction that actually happened? That is common sense … checked twice means nothing now … how do we fix your issue of committing these oversights."

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Interest added to the loan in the holiday is deducted for tax in the year it is added (₹12,81,224 in 2026-27, ₹26,80,241 in 2027-28): tax low by ₹3,22,458 and ₹6,74,563, 2027-28's DSCR shown 3.47 for 3.20 | **Open, row DSCR8 (was TAX2)**: our own choice in IDC1 (D-POL-16, "profit and tax see it"), never tested against the law. Fix: tax deducts only interest paid; added interest is deducted as the instalments repay it, earliest first, stated on the paper. Reaches the DSCR (`engine/dscr.ts` `plan`) and the project report (`engine/report.ts`, D-POL-16) **Done, b9f1e30** (DSCR8a A1, D-POL-29): tax deducts added interest only as the instalments repay it, earliest first; 2027-28 3.3129, 2028-29 1.3451. | maths |
| 2 | The added interest is added back as "other non-cash charges (amortisation, amounts written off)" while the profit shows that line as 0 | **Open, DSCR8 (was TAX2)**: its own line, "Interest added to the loan, not paid", in profit and cash alike **Engine done, b9f1e30**: its own line, `interestAdded`; the paper's words, DSCR8b. | show, maths |
| 3 | Is interest added at month 12 and the EMI on the new principal? | Answered: added at each holiday month's end (D-POL-13, Rahul's words), EMI on ₹4,61,91,465. **Open, DSCR8 (was TAX2)**: the paper must say "added monthly" | show |
| 4 | "Checked twice means nothing now"; "if I have to tell you everything we will never complete this project" | **Open, AUDIT1**: the second computation checks arithmetic only, never a choice. A cold audit of every money line in every engine (did cash move this year; does the law allow it this year), by an agent shown the code and not our decisions; a book-versus-tax trap line added to `money-maths-checks` now | maths, review |

**D-10 (28-11-2026, 10:18 to 10:40 IST), on today's main, dark mode, 390 px; four phone screenshots kept by the orchestrator. Row FLOW1 (`docs/rows/FLOW1.md`).** "Every initial choice the user makes should dictate what down the line choices he should be served with. Initial choices should eliminate irrelevant choices for the selected scenario … This is a general issue. Generalize this issue, and we have to look at every module again."

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "I chose new business, no audited accounts yet … it asked me later what was my last audited year, sales, cost, other things. This will get noticed and we will become a laughing stock." The assumption "The first year counted … The business is running, so it has this year's figures" says the same to a new business (orchestrator's catch). **Again**: his standing rule that the first choices set the rest, and D-UX-384 (REV7), which split the new and the running business. Why it did not reach here: REV7 split only the walk of questions (`walkOf`); the bank's other checks, More options, the stated assumptions, the hints and the papers read the state on their own and never asked which walk it was | DSCR done: one choice map (`site/src/dscr/choices.ts`) read by the page, the model and the papers; a new business is offered no last audited year, no balance sheet in the cash check, no past years, no losses carried in, and its first-year assumption has its own reason (`defaults.json` `start.new`); `tests/flow-choices.test.ts` and the site check walk it. Other tools: `docs/rows/FLOW1.md` | flow |
| 2 | "There is no button to undo the if things go worse inputs. I entered sale. I didn't enter the other things. It showed me some horrific numbers. And now I didn't find any way to redo the if things go worse section." | DSCR done: "Change these checks" and "Clear them all" stay shown once anything is typed, each check has "Clear this check"; cleared, the lines wait for the sales again. Rahul's 1.65 to 0.04 worked a second way (`docs/rows/FLOW1.md`): right for a 9.3% margin; the page now says why in one line from the engine (`stressRoom`). The project report's What if takes no typed figure (its three cases come from `report.json`), so there is nothing to clear; the CMA's and the projections' benchmarks keep their Reset | flow, maths |
| 3 | "Repayment schedule … shows … the word balance in every line, the word repaid in every line, the word interest in every line. That is repetition that can be avoided. This is simply bad UI, UX judgment on your part." **Again** in kind: D-6 point 4 and D-8 point 3 drew the schedule, the words stayed on each row | Done in every tool: the DSCR's schedule under one header (Year, Repaid, Interest, Balance at end) at 390 and 1440 px; "pro forma" and "projected" once each above their years, page and paper; "DSCR" off each row of the Word and Excel chart; the year strip names each kind where its run starts; the repayment schedule's paper, the report's break-even chart and phone year table, the CMA's funding chart and the projections' checks each say their word once (table in `docs/rows/FLOW1.md`; `tests/flow-words.test.ts`, the site check's DSCR7 walk) | show |
| 4 | "Sure, with these type of blunders would have been made in other modules also … Why is the user served with irrelevant choices?" Every tool walked again: the DSCR, the project report, projections, the CMA, the estimate, and TAX1's loss questions | Done: a choice map per tool next to its model (`site/src/{dscr,report,estimate,cma,projections}/choices.ts`), read by the page, the model and the papers; each walked by a test with the ruled-out items typed first (`tests/flow-choices`, `flow-report`, `flow-estimate`, `flow-cma`). TAX1: losses carried in asked only where the case can have them; each loss assumption only where a year uses it; "No, tax each year on its own profit" said on the paper where a year makes a loss. The rule for every lane: `docs/rows/FLOW1.md`, `docs/lessons/rahul.md`, the smooth-flow skill. Left for later: the report's, the estimate's and the CMA's maps walked on the page by the site check | flow, review |

**D-8 (23-11-2026), on PR #226's preview, desktop and phone.** "Working on mobile view doesn't mean i will ask for a separate desktop view effort or review, its the same … the changes made on mobile view are not reflecting when the website is opened on desktop. this is outrageous."

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "How it adds up" differs on desktop and phone (again: D-6, 5, built for the phone only; the desktop kept the year table) | One sum on every screen: the year card, its chart beside the words on a desktop; the old table only under "Every figure as a table" | show |
| 2 | The lively page on every page, not only the DSCR's opening (again: O1, built for first screens only) | In the shared layer (`look.ts`), so every page: headings and their lines write themselves behind a three-colour caret (`write.ts`), a sky of tiny specks drifts behind and stirs at a pointer, finger or scroll and rests by 5 s (`sky.ts`), cards sit on a soft glow (`data-aura`). The dash ring of D-UX-385 is gone (Rahul: "it's not dash, it's very subtle") | show |
| 3 | The repayment schedule: "a new overhaul, an audacious and innovative way" (again: D-3, 5; D-5, 7; D-6, 4) | "The loan's life" (`dscr/Schedule.tsx`): one band a year, its height what is still owed, paid down month by month, the holiday and the end marked; a tap on a year reads its repaid, interest and balance. To carry to the project report and the papers (O2) | show |
| 4 | Test every change on desktop and phone, and adapt it to the desktop's room | CLAUDE.md rule 23, `lessons/rahul.md`, take-a-review, show-dont-tell, brief-first; the site check holds 1024 px expectations | review |
| 5 | Study antigravity.google's style, motion and how it brings in its products, and apply it | Studied from Rahul's three films: words that type themselves, a speck sky, a soft glow under pictures, a gradient caret, all subtle and quiet by 5 s; product introduced by showing it working (the DSCR's example card). The rest of the sweep is O2 | show |

**D-7 (22-11-2026), REV7, D-UX-384**

| # | Point | Answered | Skill |
|---|---|---|---|
| a | Audited years the base, the years ahead always asked; FY 2025-26 re-asked | Two walks; the base worked from the books; a typed figure opens the card it came from (`askedBy`) | flow, maths |
| b | The sheet jumps as the Android keyboard rises | One eased move on the keyboard inset (`worked/Sheet.tsx`). Rahul to judge on a phone | flow |

**D-6 (22-11-2026), REV6b, D-UX-383**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Newsreader thin; the font before, not squashed | Anek 500 for every figure | show |
| 2 | Pop-ups: marigold edge, iPhone shadow, dimmed page | Every sheet floats in, page dimmed | show |
| 3 | The keyboard opens by itself (again: D-3, 7) | Every self-focus through `focusBox` | flow |
| 4 | Grey "still owed" drowns repaid and interest | "Balance", quieter | show |
| 5 | "How it adds up": swipe, haptics, text and graphics | The bridge card a year (`YearCard`) | show |
| 6 | "If things go worse" takes me elsewhere | Opens in place; the site check fails a tap that moves the page | flow |

**D-5 (22-11-2026), REV5, D-UX-382**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Opening fills the form and jumps | Waits for "Carry on" or "Start fresh" | flow |
| 2 | "Can carry up to …" unclear, empty space (again) | `Answer`: a figure and a bar against the amount asked | show |
| 3 | Average and lowest-year font | Anek (after D-6) | show |
| 4 | The case sentence; edit boxes jump under the keyboard | Three cards; one sheet on the keyboard | flow |
| 5 | One year chart for cash, repayments and DSCR, papers too | `worked/YearChart.tsx`, the cover chart | show |
| 6 | Year card as text, graphics, motion; softer haptics | Bridge card | show |
| 7 | Repayment schedule a barrage (again: D-3, 5) | Bars a year, months on a tap | show |
| 8 | Bank's other checks orphaned | "If things go worse", after the years | flow |

**D-4 (22-11-2026, 14 points), `docs/rows/PAPER1d.md`, PAPER1d to PAPER1f**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Gap above the footer | Removed | show |
| 2 | Benchmarks tested on page 1, as a picture | Two tiles, page and papers (D-DOC-31) | show |
| 3 | No "tightest year" (again: PR-2) | Name a year only when it fails | show |
| 4 | Change in place in Professional too (again: D-2, 6) | Both modes | flow |
| 5 | "Benchmark", not "lender's target" | Everywhere | show |
| 6 | Verbose "still needed" (again: D-3, 2) | A count and chips | show |
| 7 | Ask the FY of the latest figures | Asked; rolls on after 31 March (D-POL-21) | maths |
| 8 | Size on three audited years with the new EMI | Asked third, as pictures | maths |
| 9 | Bars: motion only in view; 1.47 to 23 readable (again: D-2, 5) | `levelScale` | show |
| 10 | The answer sentence: every figure changes in place | Cards | flow |
| 11 | Shortest repayment: dense, two-way | One line you drag | show |
| 12 | Simple: ask the holiday and its interest (again: D-3, 11) | Asked | maths |
| 13 | Running loans at their minimum | The engine splits them (`engine/loan.ts`) | maths |
| 14 | The papers' overhaul | Page 1 redrawn, three files. Rahul to judge | show |

**D-3 (21-11-2026, 14 points), PAPER1c round 2, D-UX-377, D-UX-378.** "Top priority on correctness … asking for data, we cannot take any short cuts."

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Bars on every tab before they are true | Wait for every fact | flow |
| 2 | "Still needed …" verbosity | A count and chips | show |
| 3 | Past-year boxes, "the worst visual way" | A year at a time; one card (D-7) | show |
| 4 | "No income falls in 2026-27" | Start year as tiles | show |
| 5 | EMIs a barrage of numbers | Columns; later bars (D-5) | show |
| 6 | Year selector: swipe with haptics | A wheel that snaps | show |
| 7 | Keyboard before the help | `focusBox` (D-6) | flow |
| 8 | Parts lost when switching back (bug) | Parts kept | flow |
| 9 | One lump EMI for several loans | One card a loan | maths |
| 10 | Finance cost not split, WC and term | Asked in two parts | maths |
| 11 | Simple skips the holiday | Asked | maths |
| 12 | Simple and Professional the same | They differ in how they ask | flow |
| 13 | "Earns 9.39 Cr, pays 2.90 Cr in a month" | Shortest repayment a year; "earns" gone | maths |
| 14 | Every loan's start, end, type, holiday | Asked; the engine schedules | maths |

**D-2 (21-11-2026), PAPER1c round 1, D-UX-376**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Profit as one figure or its parts | Both; the engine sums | flow |
| 2 | "The whole page is empty": help enter the right figure | `AskHelp`, the borrower's own paper. DSCR only: O2 | show |
| 3 | Method choice verbose, effect unclear | Each method drawn, this case's DSCR under each | show |
| 4 | "Not checked", "read through summaries" | Removed (D-DATA-32) | show |
| 5 | 1.25 wrapped under each bar; space wasted | A ↓, then `levelScale` | show |
| 6 | "Change" flies elsewhere | Change in place; one sheet | flow |
| 7 | "How it adds up" repetitive | One sum read down | show |
| 8 | Bank's other checks after the end: empty boxes | Closed cards, "You can stop here" | flow |

**D-1 (18-11-2026, sent again 21-11-2026), rows A, B, C, DSCR-D.** "Why we missed point no 1, our engine would have understated the DSCR."

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Running loans' interest not added back | Every term loan's interest added back (D-POL-18). Project report: O3 | maths |
| 2 | New and running loans named apart; several new loans | Each loan its own line | maths |
| 3 | Running loan: start, rate, tenure, holiday, paid or added | Asked; the engine schedules it. Project report: O3 | maths |
| 4 | Three audited years with the new EMI | Past years from the books (D-POL-19) | maths |
| 5 | WC interest grows apart from sales | Grows with the profit (D-POL-20) | maths |
| 6 | Instalments from the whole tenure less the holiday | Tenure asked whole, holiday inside | maths |
| 7 | Owners' loans, empty boxes; WC % of sales conjured | From the balance sheet; each says why the bank asks | flow |
| 8 | The paper like the project report's | Chapters as credit questions (D-DOC-30). Rahul to judge | show |
| 9 | "Ugly, bland … antigravity.google looks alive, ours dead" | **Missed: O1** | show |

## Project report

**PR-6 (02-12-2026), Rahul's video of a failing project, then two messages: "Do we need to re-imagine the engine?"** A ₹2.70 Cr steel handicrafts unit in Moradabad (100 tonnes a month at ₹25,000 a tonne, 60% materials, ₹5 L a month fixed, ₹2 Cr term loan): the project's return −5.9% a year, worth ₹1,30,06,018 less than it costs, 7 of 8 benchmarks missed. Plan: `docs/rows/SIM.md`. Decisions: D-POL-43, D-POL-45, D-POL-46, D-TECH-132, D-UX-410.

| # | Point (Rahul's words) | Answered | Skill |
|---|---|---|---|
| 1 | "The project was not viable … then I was greeted with a barrage of text that was almost incomprehensible to a layperson." | Planned: SIM1, the verdict says the cause once; the ratios, what-if, scenarios, loan sliders and schedule close when the business does not earn | show, flow |
| 2 | "We should first work out the numbers of whether it is a viable project or not. If it's a viable project, then it could be benchmarked to the bank's indices … irrespective of the capital structure, it should be a viable project." | Decided D-POL-43; planned SIM1 (stages 1 and 2 before the benchmarks) | maths (new: appraise) |
| 3 | "Once the project is not viable, why are we presenting all these different options that are irrelevant to the user?" | Planned SIM1: the appraiser offers only the levers that can fix the cause it found; loan levers only at stage 4. **Again**: D-UX-346, D-UX-347 ("a mind bender") | flow |
| 4 | "When I use the fine tune it yourself sliders, the benchmarks used to appear at the bottom … now that benchmark palette is hidden behind another palette." | Done SIM0. The cause was not two bars (there is one): on Simple the bar mounts only after the one-question screens, and its height was read once on entering, so `--builder-bar-h` stayed unset and the score sat under the bar (390 px: score foot 844, bar top 747; after: 747 and 747). Now `barHeight`, a ref on the bar (`site/src/worked/barHeight.ts`); the site check reads the height after Simple's questions, and `npm run walk` fails when a pinned block is covered | flow, checks |
| 5 | "The check page of every module could become a serious mess. We have not tried extreme and edge cases … account for every permutation and combination … so that we may survive and not end up as a laughing stock." | The project report's done in SIM0 (`npm run walk`, `scripts/walk.mjs`: 12 cases, 390 and 1440 px, light and dark, each screen checked by machine; 0 findings after two mends: "has ₹-1,57,969 for the loan" now says it falls ₹1,57,969 short, and a 3,000-year loan, which broke the page, is asked again within 60% a year and 50 years, `beyondSchedule` in `engine/loan.ts`, the DSCR's too). The DSCR, estimate, CMA, projections and eligibility: SIM0b | checks |
| 6 | "The verdict page became a UI nightmare" (the video, top to bottom): the verdict said five times, the ratios three times, "can pay up to ₹-1,26,376", "Make it work" says capacity cannot fix it then offers "Use of the capacity", rate stresses and a schedule for a loan that cannot be taken | Planned SIM1 and SIM4; the walk in SIM0 checks each | show |
| 7 | "Tell him what would, in terms of numbers, make it viable. You should be able to sell this much. Your costs cannot be more than this. Your margin has to be this. You must collect your debt within this many days. You must get trade credit for this many days." | Planned: the business's lines (SIM1 for sales, price, margin, fixed costs, project cost; SIM3 for the days) | maths, show |
| 8 | "If your debtors go beyond this many days continuously for this many months, and you have drawn working capital from bank, the cost of interest … will eat into your profit." | Planned SIM3: what each day of stretch ties up and costs, and the day the limit runs out | maths |
| 9 | "If the 2.5 CR … is put into fixed deposit of a bank with no risk, what would that earn? What is inflation eroding … What would the business eat from a capital each year? How much would he have to write off each year?" | Planned SIM1: the money ladder picture (savings, deposit, government bond, the business), after inflation, with how fast each can be had back and at what cost (Rahul: "also explain liquidity criterion for each investment") | show, maths |
| 10 | "Can you design the engine which will teach a person how to understand his business? What are the thresholds that must never be breached?" | Planned: the appraiser's lines (stage 5), worked from this business's own figures | maths |
| 11 | "Most businesses are made to be successful or made to be burst through mismanagement of the cash conversion cycle, may be I am wrong." | Answered in chat: three ways a business dies (never earns; earns but runs out of cash; earns but owes too much), the order of the appraiser's stages | — |
| 12 | "Our engine can only calculate. It cannot analyze. It cannot appraise. It is not an algorithm. It does not have a flow chart. It does not know where it is going." | Agreed in part: the analyses exist (`ratios.ts`, `capacity.ts`, `viable.ts`, `what-if.ts`, `worth.ts`) but nothing orders them; the page (1,391 lines) composes the story. Planned SIM1: `engine/appraise.ts`, one walk of stages that returns the cause, the evidence, the lines, the allowed levers and what the page shows | maths (new: appraise) |
| 13 | "After paying for every cost including interest the business should generate inflation beating returns at least" | Decided D-POL-43 | maths |
| 14 | "Or we can ask the user how much returns he expects or how long before he recoups his money and we could give like this business would double your money in x years." | Planned SIM2: payback, doubling time, the user's own goal solved backwards; a control on the answer, not a new question (rule 17) | maths, flow |
| 15 | "A person will also withdraw for his personal expenses and reinvest rest in to the business." | Planned SIM2: drawings (not modelled in `engine/report.ts` today) | maths |
| 16 | "RBI published figures or assume 6% inflation. FD rates you can fetch from internet. Or govt bond rate will also do." | Decided D-POL-43; sources fetched in SIM1 by the `fetcher` (rule 8, 9), never Rahul's bank (rule 20) | data |
| 17 | "We present to the user that business is not viable but if they still want the report, they can have it. Here the engine should be able to take a call which controls or information to display." | Decided D-UX-410; planned SIM1 | flow |
| 18 | "Any project can be made viable right? … If you increase that number any project can become viable. We are not market analyst … We believe what the user enters. However if a user is interested in knowing how much he needs to sell and at what margin … that is valuable information." | Planned SIM1: the gap between what was typed and what is needed, and where his own facts rule a fix out (needs more than the plant makes) | maths, show |
| 19 | "How far can you think? How high can you imagine? … I want to create something that will genuinely help users, because I am looking to earn money." | The vision in `docs/rows/SIM.md`, "What it can become" | — |
| 20 | "Loan is a capital structure question and one extra cost, loan is also leverage so no bank in the world will give 100% project finance, promoter must have skin in the game." | Answers question 1: a 100% loan is never a case; below the lenders' least margin (a dated rule) the page says so. `docs/rows/SIM.md`, twin point 2 | maths |
| 21 | "The capital structure adds another expense but it also allows the businessman to scale up so now his return on equity increases manifold." | Planned in SIM1: the frontier of the owner's return against risk across the mix of own money and loan; leverage lifts the owner's return only while the business earns more than the loan costs | maths, show |
| 22 | "You have chosen the simple path … I asked for the world and you gave me a fist full of dust, gold dust. An appraiser. That's it? That's how far your imagination can reach?" | **Again**: brief-first's "the opposite failure" (03-11-2026, "like what we have is so sacred"). Answered with the twin of the business, eleven parts (`docs/rows/SIM.md`, "What it becomes"); lesson in `docs/lessons/rahul.md` | brief-first |
| 23 | "Tell that business that it is earning accounting profit not cash and the reason for it lies in his cash conversion cycle or asset and liability mismatch or whatever the reason, you are smartner than me." | Decided D-POL-44; planned SIM3: profit set against cash year by year, the largest drain named as the reason (the cash cycle, a loan repaid faster than the plant earns, long assets on short money, the slow start, drawings, tax and GST before the buyer pays, a limit too small), and the lines that close it | maths, show |
| 24 | "The moradabad case in invented." | Recorded D-BIZ-43: SIM1's test fixture, every figure worked twice (rule 15) | maths |
| 25 | "Business simulator." (the name) | Recorded D-BIZ-43; my pick for where it shows, in SIM1: the project report's tool is called "Business simulator", its paper still the project report | — |
| 26 | "A business simulator like a flight simulator, that is much more than an appraiser. Right?" | Yes: the appraiser is its instrument panel, the papers are what it prints. `docs/rows/SIM.md`, "What it is" | — |
| 27 | "Now make everything come together. Don't skip anything i have said. Make the plan and give me the handoff." | `docs/rows/SIM.md`: one plan, rows SIM0 to SIM13, and a table of every point 1 to 27 against its row; HANDOFF rows SIM0 and SIM1 | — |
| 28 | "I want to upgrade the engine from a calculator to a financial wizard with an algorithm that can analyse, appraise, simulate, model businesses and tell their business story to the owner … And a user interface to match the ambition." (the same day, after the first plan) | Planned: the plan rewritten (`docs/rows/SIM.md`, "What changed from the first plan"): a kernel that flies month by month on a ledger, the black box that explains a flight, one living picture. SIM1 is now SIM1a, SIM1b and SIM1c, so "SIM1" in the rows above reads as those three; D-POL-45 | maths, show |
| 29 | "Why do we limit ourself with browser simulations time, a user can wait for a few seconds to get an answer. What if there was no such limitations … I am asking you to aim for the moon." | Planned: three clocks and the night (`docs/rows/SIM.md`, section 9): SIM17, with SIM5, SIM6, SIM16 and SIM18 | — |
| 30 | "A business can be viable to run but it is also said that viable business is one which can return generate sufficient cash after paying all its expenses and interest is an expense. So if the scale … requires borrowed money then that comes at a cost and viability means all costs accounted for." | Decided D-POL-46: D-POL-43 stands, the owner's return after every cost decides; my proposal (the business's own return alone) withdrawn. Planned SIM1a: the verdict also names its cause, the trade or the borrowing | maths |
| 31 | "Debt is also leverage so how much leverage can a business take before it becomes unviable." | Planned SIM1a (the limit by return), SIM1c (by cash and the bank, and which sets it), SIM6 (by his odds); D-POL-46 | maths |
| 32 | "Also develop a second engine that creates all kinds of cases for the modules, from one end to the other end of the spectrum and studies how simulator engine deals with those cases, whether it breaks or handles it fine or do we need to add more featues that we didn't thought of beforehand." | Planned SIM21, the proving ground, built before the kernel (`docs/rows/SIM.md`, section 11); D-TECH-132 | maths |
| 33 | "Explain the opus plan has 13 steps and yours have 10." | Answered in chat: the first plan's 13 were rows to build; the 10 were parts of the engine's design, not steps; the plan now says so and its rows are a table in build order | — |
| 34 | "Moradabad case is a figment of my imagination and its attached" (four screens, 03-12-2026) | Recorded: the inputs as typed, in `docs/rows/SIM.md`, SIM1a, "The fixture"; the names on the screens left out; the two not on them in point 37 | maths |
| 35 | "The cash question, I didn't understand" (D-POL-45's one change) | Answered in chat in plain words with an example | maths |
| 37 | "Yes for cash. Moradabad case: loan drawn in dec 2026, sales start in 12 months" | Decided: D-POL-45's (2) stands. Recorded: the two inputs, in SIM1a's fixture | maths |
| 36 | "Also give me the model and effort to use for each row. Like opus or fable and effort high or extra" | Answered in chat; the rows table says it plainly: a Fable row runs at high, Extra is for Opus rows | — |
| 38 | An outside AI's reading of our note on the slider paper (03-12-2026): the fault is a part first year judged on mismatched costs; three standards (the sum, the finance, the decision) | Taken: a suggestion names what set it (SIM4, SIM1p); one calendar under every tool (the kernel). Leaving the part first year out of interest cover: first set aside as settled (D-UX-350), then taken on Rahul's word (point 40) | maths |
| 39 | "I think we need an agent engine to analyse the results of the main engine so as to identify faults like chatgpt did. So we could have three engines" | Decided: D-TECH-133. Planned: `docs/rows/SIM.md` section 12, row SIM22; the fault itself, row SIM1p | maths |
| 40 | "It's pre operating interest, I may be wrong for considering ICR with cash generation from business operations. Chatgpt has laid it out quite clearly, we need to do it correctly." | Decided: D-POL-47, changing D-UX-350's (2) and (3). Planned: row SIM1p, eight points, M, Extra, Opus | maths |
| 41 | "maybe the third engine is redundant" (with a paper's text to paste into ChatGPT) | Planned: the coded questions stay; the AI reading is by hand first, our own agent waits (SIM22, now M) | maths |
| 42 | "We are still building the simulator right? All these detours should not derail us, only modify the plan"; "we are discovering bugs not in code but in financial mathematics, accounting etc. … these are things claude should be able to help with" | Yes, the simulator. Planned: SIM23, the conventions read against their sources, before the kernel; every money row names its conventions first. Order: SIM1p, SIM23, SIM21, SIM22, SIM1a | maths |

**PR-5 (26-11-2026), Rahul's notebook, pages 2 to 5.** Taken on 26-11-2026; launch or after launch proposed to Rahul, not yet built. "Launch" means needed before launch; "after" means added after launch.

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "What is a project report" at the top | Proposed: launch | show |
| 2 | Steps: business, cost, loan, sales, check; ask, then keep showing what was collected | Steps exist (D-UX-340); the running record is point 11 | flow |
| 3 | All inputs collected, any mismatch pointed out where it is | Proposed: launch | flow |
| 4 | The user checks what was collected and confirms; then the engine's result shows | Proposed: launch | flow |
| 5 | Every benchmark met: the report summary, a sample, the download (paid) | Proposed: launch, free until PAY1 (D-BIZ-26) | flow |
| 6 | A benchmark missed: first why, in real words; then several ways to fix, each explained ("needs at least ₹4 cr of sales to carry the loan") | Proposed: launch; the sales a viable plan needs is new engine work | maths, show |
| 7 | The report holds sensitivity, SWOT, ROE, ROA, debt to equity, NPV, IRR, XIRR, the whole set of ratios | Proposed: launch ROE, ROA and SWOT; NPV, IRR, the stresses and debt to equity are built; XIRR after | maths |
| 8 | The repayment schedule only when the project is viable | Proposed: launch | flow |
| 9 | The largest loan is the one that meets every benchmark | Built: `engine/viable.ts` meets every level it can reach; to be checked against every ratio | maths |
| 10 | Figures checked fold away | Proposed: launch | flow |
| 11 | A simple mode rebuilt, with helpers: what was typed stays visible on the right as the user goes, beside the chapters being finished | Proposed: launch | flow, show |
| 12 | "More options" is redundant: it only holds Simple and Expert (**again**: PR-2, 8) | Proposed: launch | flow |
| 13 | Say the tenure includes the holiday (**again**: PR-1, 3; DSCR D-1, 6) | Proposed: launch | show |
| 14 | Sub-headings bigger | Proposed: launch | show |
| 15 | Motion more pleasing and playful | Proposed: launch | show |
| 16 | The "misses ratios" panel stands out too much: too much shadow and glow | Proposed: launch | show |
| 17 | "Get my report" and "View sample" hidden while a benchmark is missed (**again**: PR-1, 7) | Proposed: launch | flow |
| 18 | What-if means nothing while a benchmark is missed | Proposed: launch, shown only once every benchmark is met | flow |
| 19 | Chapters: market and business model, the making process, the capex breakdown, unit economics, monthly projections | Proposed: launch the first three in the borrower's own words (the AI draft after); capex is built; unit economics and monthly after | show, maths |

**PR-4, the printed report (16-11-2026), D-DOC-28**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Remove "where to find", "how to read", evidence tags | Out of the paper | show |
| 2 | "Made using FinSight" only | Footer changed | show |
| 3 | Plain words; substance, not length | Chapters as credit questions | show |
| 4 | No heading open to misreading | Headings read alone | show |
| 5 | Nothing hidden under layers | What a reader expects is on the page | flow |
| 6 | Graphics that ease, not decorate | Each picture answers one question | show |
| 7 | Zero to full knowledge, in order | Story order | show |

**PR-3, the check page (16-11-2026), D-UX-375**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | A three-page sample beside the downloads | Cover, contents, at a glance; files as cards | show |
| 2 | A link repeating "tap any benchmark" | Removed: each thing said once | show |
| 3 | What if and "how far" twice on one screen | One list, each case with its break point | flow |
| 4 | A child looking like a heading | Rows alike, one list | show |
| 5 | Odd vertical gaps | Spacing from the scale | show |
| 6 | "Carries the 18,00,000 asked"; a bland "works" | Plain phrase; the verdict drawn | show |
| 7 | IRR as a load of text | A picture with a line | show |
| 8 | "Ways to repay": which is used? | Drawn, the chosen one marked | show |

**PR-2, the revamped report (15-11-2026), D-UX-370, D-UX-372, D-UX-374**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Whole report free: copied, not paid | Page 1 only; the rest on download | flow |
| 2 | Largest loan 31.92 L above the 25 L asked, yet "earns too little" | Every reading from the same checks | maths |
| 3 | "Use this" went back, fixed nothing | A fix applies where tapped, its effect shown | flow |
| 4 | Sales fall folds out, never back; cost and rate missing | All three stresses, each folds | maths |
| 5 | "Lender level" | "Every ratio meets its benchmark" | show |
| 6 | "Tightest" when below benchmark | Name a year only when it fails | show |
| 7 | "Check the figures" a long list | The summary is the report, edited in place | show |
| 8 | More options after the report is ready | Order by the user's path; nothing after the end | flow |
| 9 | "These are right", "works", "see the report" scattered | One confirm at the end | flow |

**PR-1, the Check tab (14-11-2026), D-UX-368**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | A mess of text after the inputs | One flow: largest loan, verdict, causes, fixes | show |
| 2 | Two fixes, then five more | Every fix in one place, "Make it work" | flow |
| 3 | Holiday line not understood | Plain words, the holiday drawn | show |
| 4 | "Does not work yet", "All questions answered" in turn | One verdict, said once | flow |
| 5 | Sliders change ratios off screen | The result rides with the slider | flow |
| 6 | Many "Use this" buttons | One button kind, one place | flow |
| 7 | Downloadable though ratios are missed | The verdict before the download | flow |

## CMA

**C-1 (27-11-2026), the live CMA page (NEW3) at phone width: a screenshot and an 18 s video, frames in `docs/rows/cma2/`.** "Apply the effective communication skill on CMA module UI/UX." Row CMA2.

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "How does a user know sales without GST?": the first question's hint assumes the borrower can strip GST from what they expect to sell | CMA2: the box says where the figure lives (the profit and loss account), with last year's sales beside it and a picture of one invoice, sale and GST; "My figure includes GST" asks the figure and the rate, and the engine takes GST out (`engine/gst.ts`); several rates: the GSTR-3B's taxable value | show (words), rule 14 |
| 2 | "Why no simple and professional mode in CMA module." **Again**: D-UX-360's two ways in, built for the DSCR and the estimate (NEW4), never reached NEW3's page | CMA2: the opening offers Simple and Professional as on the DSCR and the estimate, with tabs, Undo and Start over after it | flow |
| 3 | "We ask for sales and that's it. Then we ask for read my audited statement and if the user doesn't have that we present more options": the path without an audited statement hides under More options; in the video "Or type the figures yourself" lands among the limit questions, with Clear all and "3 questions left" | CMA2: Simple's first question is where the figures are, three equal cards (read the statement, type last year's figures, no audited books yet); typing opens 25 boxes on their own screen, then the sales and the limit today; Start over sits in the bar | flow |
| 4 | "The UI/UX of other options" (the More options card) "and the alignment of text inside the Read a statement button is off": the label sits high and left in a pill taller than it | CMA2: `BUTTON` and `FILLED` (fields.tsx) centre their label, every pill on every tool; More options became Professional, a card with a picture of the five years and six forms | show |
| 5 | Effective communication, text and graphics together, on the whole CMA module. **Again**: O2 swept the CMA's limit, needs and funding, not its first screens, the statement step or More options | CMA2: the opening's picture of a CMA, the books with their totals and balance, the invoice picture, the reading as bars and one sentence of tappable facts | show |

## Estimate

**E-3 (01-12-2026), Rahul in chat with a desktop screenshot of the estimate (the Pune flat, Simple, the answer), a recording of reboot.studio and a recording of an estimate walk (Chennai, interiors, 4 BHK, Bespoke). Row EST3 (`docs/rows/EST3.md`).**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "The worked example bar moves with the scrolling and its just bad choice, it should stay someplace" | **Done, ELIG8** (part of the still screen): the band stays where it is at the top of the page, every tool, through the one `Band` in `LoadExample.tsx` | flow |
| 2 | "The grey bars on the estimate module … can we do something creative here, something new and not boring. Take inspiration from reboot.studio … how the words 'design engineering branding copywriting video 3D Interaction' … look alive … can we do that with 'kitchen, door and windows, etc.'" Taken as a principle: each word set in its own material's look as it comes into view (reboot sets each discipline in its own craft), the bar itself drawn from the engine's figure. Sets aside DESIGN.md principle 13's "never add an animation to a block to make it lively" for this block, on Rahul's word | **Done, EST3**: each part's word acts out its trade once in view and its bar is laid in its material, light and dark (`estimate/Craft.tsx`, `craft.css`); the same on the first screen and Professional's sections; none under reduced motion | show |
| 3 | "There are too many links to click to view things, why are so many layers" | **Done, EST3**: the taps counted before and after (`docs/rows/EST3.md`); the levels, the drawing and the download open; one "More", the table | flow |
| 4 | "The compare the five levels chart is not intuitive, it plots the extremes by the highest cost incurred but tries to show the relative cost of different items relative to each other but on a scale set by some other item cost, user is confused that i chose bespoke but the black dot is not on the maximum, is there some level above than bespoke." | **Done, EST3**: each part on its own scale, five small columns Basic to Bespoke, yours in ink, so a Bespoke pick is always the tallest; one total scale kept for the five level totals, which switch in place. Both modes (shared `CompareBody`) | show |
| 5 | "The estimate module starts with everything on one side of the page, it looks like not very well thought of" | **Done, EST3**: the first screen's right half holds the parts in their crafts; the answer's right column stays in view | show |
| 6 | "So many rough edges and UI/UX which are not thought of while designing them, how will they look on the canvas, looks like everything thrown in together without much thought of arranging and organising them in an intuitive manner" | **Done, EST3**: eight edges listed in `docs/rows/EST3.md`, seven fixed, one (Professional's Off rows) left noted | show |

**E-2 (27-11-2026): the plan on a four-floor house, on Rahul's phone and desktop** (NEW4 points 10 to 17; the full wording and answers in `docs/rows/NEW4-review.md`). Earlier estimate points (1 to 9) are in the same file.

| # | Point | Answered | Skill |
|---|---|---|---|
| 10 | "Where do you have balcony on ground floor?" | A sit-out at the front door on the ground floor, facing the road; balconies upstairs only | home-plan |
| 11 | "The first floor has a lot of empty space and so does the second and third floor" | Rooms sized floor by floor (D-UX-396); each floor is rooms, a passage or a marked open terrace | home-plan |
| 12 | "The entrance to the flat or house is not shown" | Main door with its swing on the road side; an "Entrance" arrow from the road or the lobby, every plan | home-plan, show |
| 13 | Room numbers jump across floors; "Bath" and "Bathroom" both | Numbered floor by floor, one name per kind | home-plan, show |
| 14 | "Remove the why and the sources link" | Gone from the drawings, both modes (sets aside point 3's tap) | show |
| 15 | "The dispersed islands of information with so much wasted space in between". **Again**: points 1 and 3 | One block: the plan on top, the rest in columns with hairlines | show |
| 16 | A swapped bedroom takes its own bathroom: "Yes" | They move as one block | flow, home-plan |
| 17 | A full-screen plan on a phone: "Yes" | "Full screen" on the plan; Escape returns | flow |

## Eligibility

**EL-15 (03-12-2026), Rahul in chat on this session's work (ELIG7 with his four asks of that day), quoting the answer to his case: "How you repay it Two tiers by exit age A lump sum of 40,00,000 in month 101, the EMI then 83,407; the EMI is then worked again on the balance. 2 tiers here: up to four, one where each applicant's income stops. What you pay a month The room your income leaves 1,12,600".**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Future rental also to be considered for the example case" | Done: his case with the home bought let out after possession (its market value ₹2,29,00,000; the rent counts only when the applicant lives in a home he owns, so that is taken and said): 60% of 4% a year, ₹45,800 a month from month 13. Interest paid till possession: one EMI ₹1,67,63,000, tiers ₹1,68,90,000 held by the interest till possession; interest added: one EMI ₹1,54,79,000, tiers ₹1,71,75,000 held by RBI's 75%. Engine, check and hand agree (`tests/eligibility-bullets.test.ts`) | maths |
| 2 | "Why are we telling the user "up to four". Does the user need to know? Use better language, that leaves no room for confusion." **Again** in kind: EL-7 point 4 ("Tier can be as many as 4") was the engine's cap, and we put it on the screen; the lump sum's line said the EMI twice | Done: "How you repay it" is now one plan, month by month, page and paper alike (`repayPlan` in `words.ts`): till possession, each stretch's EMI and the income that pays it, each lump sum in its month, the last EMI where it differs. "Up to four", the lump sum's sentence and "room" in the chart's key are gone ("Your EMI", "The most your income allows"); the site check fails "up to four", "tiers here" or "room your income leaves" anywhere on the page. The class: each way’s row says its lump sums the same way ("₹40,00,000 repaid in month 101, then ₹83,407 a month"), and the paper’s table, built from the same plan, no longer says each stretch’s length twice | show |

**EL-14 (01-12-2026), Rahul in chat with five videos of the eligibility: three on a desktop (Safari, light), two of one phone recording (dark, the preview). Concepts first, asked before any build.**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "We need a better more intuitive and effective communication through harmonious use text and graphics to present the different repayment options and their loan amount and cost benefit analysis." **Again**: O2 and EL-9, EL-13 drew each option as a bar of its loan, never its shape over time or what it costs against what it gives | Rahul picked (01-12-2026, 23:20): "A with B's cost line, and the still screen too and C, D as well". **Done, ELIG8** (`docs/rows/ELIG8.md`): every way a row with its EMI drawn over the years against the room (A), what it gives and costs against one EMI (B), the picked way drawn large with three differences (C), the map of loan against interest with its one line (D); the paper holds the same rows | show |
| 2 | "Clicking on the one emi panel doesn't switch to it it keeps showing tiered emi." Cause: two lists do one job. "One EMI or tiers" picks the answer; "Each way to repay" only redraws the room chart above it, off screen, and "the answer" stays on the tiers. **Again** in kind: smooth-flow 12 (two features doing one job) | **Done, ELIG8**: one list; a tap makes the way the answer, the headline, the picture and the paper, and the repay question reads it back | flow |
| 3 | "The user keeps adding the input and the right side panel, which is for the assistance of the user, is pushed out of the view." Cause: the answers block grows above the question, so the question walks down the page; the answer panel is not held in view | **Done, ELIG8**: the answer panel sticky on a desktop with its own scroll; the question card stays at the top of the flow, the answers below it, newest first | flow |
| 4 | "Every input the user makes, the whole screen wobbles, shakes, because things move up and down." Cause: each answer adds a row above the card, the steps-left chips reflow, the read-back under a box ("₹1 (Rupees One Only)", "25 Aug 1988") appears and pushes Next down, and the footer rides up under a short card. **Again** in kind: the sheet that jumped (D-4 b), the boxes that jumped (D-1 4) | **Done in the eligibility, ELIG8**: steps left one line with a bar, the answers under the card, the footer below the screen while asking, the read-back's one line reserved (two lines on a phone would push Next under the keyboard: kept at one). **Open, UX1**: the DSCR, report, estimate and CMA copies of the answers block; the class reaches every tool with `AnswersRail` or a copy (`docs/TWINS.md`, the answers block) | flow |

**EL-13 (01-12-2026), Rahul in chat after "Merge #357" (merged), opening with "Got it, my mistake on the EMI".**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "User should also be able to choose tiers like whether he wants two or three or four. Calculate and present options with loan amount in all three tiers and interest cost." **Again** in kind: EL-9 point 1 gave the most tiers and their cost against one EMI, never each count | Done (ELIG6e, D-POL-42): the engine works the best cut into exactly 2, 3 and 4 tiers (`counts`), each kept only when it carries more than the count before; the page shows one EMI and each count as a row to tap, its loan, a bar, what it adds and its interest; the paper a table of them; asked as "One EMI, or tiers?" (optional) at Ways to repay. Each count worked again by the twin over every cut, in exact fractions | maths, show, flow |
| 2 | "The tiers with running emi ending dates should go in to report if user chooses it in the options, so ask the user at appropriate step." Extends EL-9 point 2 | Done: the running loan’s tiers are one of the options, asked at Ways to repay and tapped on the answer; on the paper only when picked, then as the answer | flow, show |
| 3 | "For example if I want to add another applicant with 9 years tenure then the system should show me three." | Done: three salaries to 60, aged 35, 40 and 51: one EMI ₹75,30,000, two tiers ₹99,26,000, three ₹1,01,94,000, the first ending in month 108; engine and twin agree (tests/eligibility-twin.test.ts) | maths |
| 4 | "There is no way to add another applicant or another income of an applicant after having finished added all that I can edit it but can't add another … I want to add another applicant or another income of already added applicant. How do I do it." **Again** in kind: the running loans got "Add another running loan" (ELIG6c), the class (adding to any list after it is answered) not carried to applicants and incomes | Done: under the answers, "Add an applicant" (up to four) under Who repays, "Add another income for applicant N" under each applicant, "Add another running loan" under the running loans, each opening its first question in place; walked at 390 px from two applicants to three | flow |

**EL-12 (01-12-2026), Rahul in chat with the eligibility PDF (two applicants; Applicant 2 a business, profit FY 2025-26 ₹10,24,408 against FY 2024-25 ₹4,48,063).**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "The business income is not averaged over last two years even though it has increased. This was built-in already, how did this happen?" | The engine did average: the ₹63,623 counted a month is (₹10,50,200 + ₹4,76,760) ÷ 2 ÷ 12. The words never said so: the Why read only "counts in full … Tax: none", and "A month" showed the latest year's ₹85,367, so the paper read as the latest year alone. How it happened: EL-1 built the rule in the engine and checked its figure, but no check asked that the page and paper say which years count. **Done**: `profitWords` in `site/src/eligibility/words.ts` gives each year's profit, depreciation and tax by its FY, and says "the profit rose, so a lender takes the two years' average … the average ₹7,63,480 a year", or "the profit fell, so … the latest year alone"; the result's income bar says the same in a line (`profitNote`). Shared by the page's "How this is worked out" and the PDF (`lineWhy`). `tests/eligibility.test.ts` holds both, Rahul's figures worked twice | show-dont-tell |

**EL-11 (01-12-2026), Rahul in chat with a phone screenshot of Applicant 2's answers (a business; FY 2024-25's tax in the ITR asked, FY 2025-26's not yet).**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Tax in itr fy2025-26 not asked? In the current preview" | It was asked, but last, after "Any other income", since every income in that ITR shares the one tax; the year before asks its own inside its block, so the order read as a gap. **Done, ELIG6d**: `questions` in `engine/eligibility.ts` asks the last ITR's tax (and its gross total income when above nil) right after "In each of FY …" for a business or profession, the same order as the year before, and not again after the other incomes; a salaried applicant's still comes after the incomes it covers. `tests/eligibility.test.ts` holds the order | flow |

**EL-10 (01-12-2026), Rahul in chat with a phone screenshot of Applicant 1's date of birth card (dark, the box empty, the symbols keyboard up).** **Again** in kind: RC-1 set each box's keypad but left the typed dates on the full keyboard.

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "The - should appear automatically as the user types numbers" | Done, ELIG6d: `dateMask` in `site/src/fields.tsx` puts in the dash after the day and the month as the digits come (`15` → `15-`, `1508` → `15-08-`), pads a single digit followed by a dash or slash (`1/` → `01-`), steps back over a dash on delete, stops at 8 digits (6 for a month), and leaves letters (`Apr 2029`) and an ISO date as typed. Through the shared question card (`worked/Ask.tsx`, `mask`), so every typed date or month there: the eligibility's date of birth, the house's ready month, a running loan's last EMI and opening month. The DSCR, report and CMA months use the phone's own month picker, nothing typed | flow |
| 2 | "The keyboard numpad should open automatically when the user clicks to enter" | Done for dates, ELIG6d: a masked box opens the number pad (`inputMode="numeric"`), so a tap on the date box brings up digits only; the dashes come from the mask | flow |
| 3 | "The fix should also apply to salary input, it should also open the numpad. What happened, the map and twins should have told you"; then "Basically all income types as they require number input" | What happened: the map's `keypad` row did name the ₹ boxes, but said they open the full keyboard on purpose so "25 L" and "1.2 Cr" can be typed (RC-1, the release check, not Rahul's word); the session took that as settled and fixed dates only without saying so. **Done for the eligibility, ELIG6d**: every rupee question there (salary, profit, rent, pension, EMIs, the price, the loan in mind) is `figure` in `worked/Ask.tsx`: the number pad, Indian commas put in as typed (`amountMask` in `site/src/fields.tsx`, 2500000 → 25,00,000), the words under the box the check; none takes a minus. **Open**: the other tools' ₹ boxes (DSCR, project report, CMA, estimate, schedule, Your clients) still open the full keyboard; some take a loss with a minus, which the iPhone's pad lacks, and about 25 hints say "Type 6 L": a session of its own | flow |

**EL-9 (01-12-2026), Rahul in chat with the paper LE-2026-B24NE6 v2 (two applicants, two running loans ending Nov 2029 and Nov 2030).**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Engine is creating tiers not just with applicants different tenures and exit ages but also considering existing loan end date to create another tier from the ending month of existing running loans, this is not what was intended. However I think the default tiers should be based on exit ages of applicants (maximum 4 tiers for 4 applicants) that too give the comparison with single emi and what is the cost in interest and increase in loan amount" | Done, ELIG6d (D-POL-41): tiers by default start only where an applicant’s income stops (`exits` in `engine/eligibility.ts`), at most four; the page, paper and working show what they add over one EMI and the interest they cost. Worked three ways: the engine, `engine/eligibility-check.ts` (each tier after the first starts at an exit month), the twin in exact fractions. On the paper: one EMI ₹2,15,62,000, tiers by exit age ₹2,25,86,000 (4.75% more, ₹59,25,312 more interest), so the answer leads with one EMI | maths, show |
| 2 | "the tiers based on existing running loan emi end date should be optional and should only be recommended when a very large emi is closing and it will release a large amount tied into it" | Done, ELIG6d (D-POL-41): a new way, “Tiers at a running loan’s end” (`ends`), worked only when a running EMI ends inside the loan; shown beside the tiers with what it adds, its interest, which EMIs end and from when; recommended only when it adds 10% or more over the way it is weighed against (`tiers.endsFromPct`, ours, for Rahul to confirm); never the lead answer. The paper: ₹2,47,34,000, 9.5% over tiers by exit age, not recommended | maths, show |
| 3 | "Could you ask for income by FY in addition of this year and previous year, mention fy not just \"this year\"" | Done, ELIG6d: each income question names its FY from the profit year (a stated assumption, the last FY ended): “Net profit before tax, FY 2025-26”, “FY 2024-25: net profit”, “in each of FY 2023-24, 2024-25 and 2025-26”, the bonus “for FY 2025-26”. No question added | flow, show |

**EL-8 (01-12-2026), Rahul in chat, answering ELIG6b's three points and from using the preview (ELIG6c, D-POL-40).**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Keep 30%" (the rent's part of the income, for its share of the tax) | Kept: `rentTaxable`, its source marked his | maths |
| 2 | "Apart from salary income … All other income are taken from last filed ITR and tax is also taken from that … capital gain income is not considered so it's tax consideration will distort our calculation, any other income which is not continuous for last three years is also not considered … the tax deduction should be commensurate to the income we are considering" | ELIG6c: the last ITR's tax and its gross total income asked once an applicant; each income from the ITR bears the tax in proportion to its part of that total (`itrShare`), so capital gains and incomes left out take their tax with them; worked three ways | maths |
| 3 | "we need the customer to tick that the income is available for last three years or not … Rent income is an exception" | ELIG6c: every income from the ITR asks "In each of the last three years?"; No: shown, not counted, said why; rent let now, salary, the pension after retirement and future rent are not asked | maths, flow |
| 4 | "The annual bonus is also credited in account after tax deduction … don't deduct tax again, but it should be continuous for last three years" | Already so (the bonus counts ÷ 12 only when in all three years, never taxed again); the card now says "as credited, after its tax" | show |
| 5 | "there is no back button like I accidently added pension income as second income then I had no option to delete it" | ELIG6c: every card in the flow has Back to the answer before; an income added can be removed from its card, in the flow or opened from the answers. **Class**: the running loans had the same gap ("Remove this loan", done); the other tools' added items already have it (the DSCR's loans, the report's product lines, the estimate's items, a client's people) | flow |

**EL-7 (28-11-2026, 15:55 IST), Rahul on the demo "Eligibility, new flow", phone, dark; two screenshots (R1: the rate's card, the folded answers). His message was cut off mid-way; more may follow.**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Raising the rate of interest should lower the max elegible loan amount" | Engine done 28-11-2026: `atRate` solves the whole case again at the moved rate for the way shown, so the loan moves first; `checkAtRate` works it again and holds the direction. R1: tiers ₹1,40,52,000 at 8.5% → ₹1,32,75,000 at 9.30%; one EMI ₹1,26,93,000 → ₹1,21,10,000 (by hand ₹1,21,10,170). The rate's card on the page, naming the loan and not "one EMI of", comes with the new page | maths, show |
| 2 | "Why so many change buttons, we went through it in repayment schedule with the balance, repeat, interest repetitionn on every line. This should not have happened." **Again** in kind: D-10 point 3 (a word repeated on every line) | Planned, ELIG3: the answers in one block, each line its label and answer, the whole line tapped to change it (no "Change" word on each); the strip of ticked steps above it goes once all are answered (it says the same list twice); the answer bar no longer covers "That is everything". The sweep: every folded list in every tool. The lesson now names a button or link on every row as the same class (`docs/lessons/rahul.md`, show-dont-tell); the sweep found 20 more places across the tools (CheckStep's Change per group, the Ledger without `tapValue`, the estimate's lines, the CMA's year labels, and more), listed in `docs/rows/ELIG2.md` | flow, show |
| 3 | "Pension loan addition" | Planned: a ninth loan, its own levels in `engine/data/eligibility.json` once Rahul gives them (For Rahul, ELIG2) | maths |
| 4 | "Tier can be as many as 4" | Done 28-11-2026: the cap stays four (`tiers.most`), now with Rahul's words as its source in `engine/data/eligibility.json`; F5 (F4 with a running EMI that ends: five stretches of room) is held to four tiers, engine and twin alike. The tiers' card saying "up to four" comes with the new page | show |
| 5 | Read the ITR, the computation and the credit report (for running EMIs), fill the details, confirm each with the user, then the engine: "the user is saved from the trouble ... and can instantly get how much loan these income can carry and for how long", the computation giving the dates of birth and income kinds | Planned, its own row after ELIG3 (ELIG4): the CMA's reader (U1, D-UX-44, D-UX-48: `engine/read.ts`, `site/src/cma/Read.tsx`, `worker/src/read.ts`) taken to these three papers: the AI only points to page and line, the engine copies the digits and checks the sums, nothing counts until the user ticks it. The PAN and account numbers masked on the phone before any line leaves it (rule 19): For Rahul | maths, flow |

**EL-6 (28-11-2026), Rahul in chat:** "move the eligibility check from Python to TypeScript. Do this as part of the ELIG2 rework, since its saved cases have to be redone anyway"

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Rewrite the Python model as a TypeScript test under `tests/`, independent (his norms in `eligibility.json` and `defaults.json`, nothing from `engine/*.ts`), the same method, exact in whole paise | **Done**: `tests/eligibility-twin.ts`, BigInt paise and exact fractions; a test reads its source and fails on any engine import | maths |
| 2 | Cover every case the new design needs, with interest added back for a business person's running loans and enough income in every month (EL-1, point 14) | **Done**: 28 trial cases, every loan, profile and way, in `docs/rows/ELIG2.md`, each matching the engine to the paisa; two disagreements for Rahul there | maths |
| 3 | In CI with vitest on every push; no saved answers; delete the Python model and its fixture | **Done**: both deleted; the 120-case sweep made again call by call | maths |
| 4 | Update everything that names the Python check in the same commit | **Done**: `tests/eligibility.test.ts`, `scripts/site-check.mjs`, the row files, this ledger, the map; no skill named it | maths |
| 5 | One line in `docs/DECISIONS.md`, with the reason | **Done**: D-TECH-121 | maths |

**EL-5 (28-11-2026), Rahul in chat, on EL-3**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "I meant 4% not 3.5%" | **Done 28-11-2026 (D-POL-33)**: the future rent's yearly rate is back to 4% of the market value, 60% of it counted; the data, the engine's notes, the Python model (since replaced by the twin, EL-6), S1's figures and the plan changed together. S1 by hand and by the engine: ₹10,000 a month on a ₹50 lakh flat, one EMI ₹71,28,000, tiers ₹71,83,000, equal principal ₹55,10,000 | maths |

**EL-4 (28-11-2026), Rahul in chat, on EL-1 points 2 and 10**

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "We should ask for each applicant date of birth" | Planned: the date of birth in place of the age on each applicant's card; the engine works the age and the exit month from today's date | flow, maths |
| 2 | "If running emi interest to be added back, we nees to ask for loan amount, current balance, loan open date and end date and whether the entire emi is serviced by the applicant or there are joint applicants in the running loans" | Planned (D-POL-31): each running loan's EMI, end date and who pays it; for a business or professional applicant's loan whose interest is in the profit and loss, its amount, balance today and open date as well. Replaces EL-1 point 10's "ask last year's interest". **Again**: O3, running loans by their terms | maths, flow |
| 3 | "With that we can calculate last year interest that was subtracted to arrive at net prodit and we can add that back to income as we are deducitng emi any way" | Planned: the engine works the rate from the terms and last year's interest from the schedule, by two routes, and adds it back; the EMI comes off in full | maths |
| 4 | "If running loan emi is paid partly by applicant then we use part deduction only" | Planned: shared with someone outside this loan, only the applicant's part of the EMI comes off and the same part of its interest is added back; shared with another applicant here, counted once in full | maths |

**EL-3 (28-11-2026), Rahul in chat, on EL-1 point 9:** "Yes but after that"

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Then we ask about property market value and assume 3.5% annual rent before taxes and we take 60% of that as usable future rent income" | **Done 28-11-2026 (D-POL-33)**, the rate corrected by EL-5: `futureRent` 4% (ELIG1's, kept), the 60% unchanged, nothing more taken off; the engine, its check and the Python model read it (the twin since, EL-6); S1 worked by hand and by the engine alike (₹10,000 a month on a ₹50 lakh flat, one EMI ₹71,28,000). Planned: the market value asked after the letting question and the own-home question, in the flow's step 6 | maths, flow |

**EL-2 (28-11-2026), Rahul in chat:** "The eligibility module needs a serious and massive redesign of the workflow, each option user chooses and gives us information, should decide what is not applicable to the user now"

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | A serious and massive redesign of the workflow: each choice and each answer decides what no longer applies | **Again**: his brief of 27-11-2026 ("When user selects say home loan the options for personal and other loans should fold", "ask only relevant information") and EL-1 point 1, so a class, not a spot. Planned: the flow in ELIG2 (`docs/rows/ELIG2.md`, "The flow"): one step at a time, each answer ruling out what follows, the engine's list of the questions that apply the one source, a test walking every branch; the rule in `smooth-flow` item 5 for every tool (O11) | flow |

**EL-1 (28-11-2026), Rahul's handwritten notes on the live `/eligibility/` page, three pages** (taken into ELIG2, `docs/rows/ELIG2.md`; his notes of 27-11-2026 are the row's brief).

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | "Home loan chosen (But other options didn't fold)", "Is this advisable" | **Again**: his note of 27-11-2026 ("the options for personal and other loans should fold"); planned in ELIG2, not yet built, so the live page is still the old one. Choosing a loan folds the others to one line with "Change" | flow |
| 2 | "Applicant Age — Kind of income — exit age" | Read as the order on each applicant's card: the age, then the kind of income (salaried, business, professional), then the exit age that kind sets (the retirement age for a salary). Rahul to confirm the reading | flow |
| 3 | "Salary Gross, deductions, Net income", "Does it include taxes?" | Planned: the salary asked a month as gross and deductions (tax deducted, PF, professional tax), the engine works the net; the income counted is after tax, and the page says so. Today the engine takes the gross before tax and never takes the tax off: an engine change | maths, show |
| 4 | "Salary should be asked Monthly" | Planned: every part of a salary asked a month | flow |
| 5 | "Does Salary include variable monthly pay — If yes how much" | Planned: a yes or no under the salary; yes opens how much a month | flow, maths |
| 6 | "Does the applicant receive Annual Bonus [Is it continuously received over last 3 years]" | Planned: a yes or no; yes asks whether it came in each of the last three years and how much; counted only if it did | maths |
| 7 | "Business income — Net profit, depreciation, Taxes" | Planned: asked as three, a year (net profit before tax, depreciation, tax paid); counted: profit plus depreciation less tax. Professional income the same | maths |
| 8 | Display: "Is Net profit in continuous increasing trend; if yes then Bank will Average; you can enter the figures for last two years now or continue with one latest year figures"; "If net profit has declined in latest year then only latest year figures will be used" | Planned: said beside the profit; the year before is optional; the engine takes the two years' average when the profit rose and the latest year when it fell, which is the lower of the two | maths, show |
| 9 | "Future rent is not another income; we explicitly ask the user if they intend to rent out the proposed property; if they say yes we ask the existing home condition" | Planned: future rent leaves "Add an income" and becomes a yes or no on a home loan that buys or builds ("Will you let the home you are buying?"); yes asks whether an applicant owns the home they live in. The engine's rule stays: counted from possession, only then | flow |
| 10 | "Running EMIs → (especially proprietor) … we are deducting the interest twice, once before net profit & second after net profit"; "add back interest paid in last year to avoid double counting" | **Again**: O3 and D-9 point 6 for the DSCR (D-POL-18), now in the eligibility. Planned: a business or professional applicant with running loans is asked the interest they paid on them last year; the engine adds it back to the profit, and the running EMIs come off in full | maths |
| 11 | "We ask Running EMI a month — also ask when they end — right after we ask [Rate of Interest, Tenure]; user might be confused into thinking whether we are asking running EMI ROI & Tenure or proposed loan ROI & Tenure" | Planned: each running EMI with its months left on one line; the new loan's rate and tenure under their own heading, "The new loan", away from the running loans | flow, show |
| 12 | "Fix the formatting of the property under construction; ask for possession date of the property" | Planned: the possession date asked as a month and year, the engine works the months from today; the block's text faults in the row's list | flow, show |
| 13 | "The presentation of 'The largest home loan the income carries' needs to look more effective communication" | **Again**: O2. Planned: the largest loan large, drawn against the value less the margin and the loan wanted, the limit that binds named | show |
| 14 | The single EMI: "limited to the minimum tenure in which monthly income after taxes, existing EMI & take home pay is enough"; A (45, salaried, exit 60, 1,00,000) and B (45, business, exit 75, 50,000): "For EMI to run 30y — The EMI can't be more than 50000"; son 280 months, father 180: "if emi (single) can't be repaid by son alone then single emi can't be given" beyond 180 months; "in every month of tenure sufficient income should be available to service EMI" | Already the engine's rule: one EMI over a tenure is held to the least room in every month of it. Planned: drawn as the room month by month with the EMI's line across it, the month that binds marked; the room after tax (point 3) | maths, show |
| 15 | "Also show the Repayment schedule" | Planned: the schedule tool's view for the loan found | show |
| 16 | "Total interest charged over loan term" | Planned: beside the schedule, from the engine | show, maths |
| 17 | "How much interest cost will increase or decrease if Bank raises interest rates (Sensitivity Analysis)" | Planned: a rate to drag, the EMI, the total interest and its change live beside it, and whether the EMI still fits the room; every figure the engine's | show, maths |

## Home

**H-1 (26-11-2026): Rahul's sketch, notebook page 1, and two outside reviews he passed on** (an audit of the live home, and a plan to adapt antigravity.google with the films). Its launch points built in HOME2 (`docs/rows/HOME2.md`), 26-11-2026.

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Headline: "Loan documents lenders ask for, worked out in your browser", made into something different | Built in HOME2: "Know your loan before the bank does", still | show |
| 2 | The hero: a film of the tools | **Rahul, 26-11-2026: launch with a 30-second hero film of all the tools and a film for each tool** (D-UX-390); HERO1 | show |
| 3 | A row for each tool: Project Report, DSCR, Construction Estimate, CMA Data, Repayment Schedule, each with its film beside it | **Rahul, 26-11-2026: six tools at launch**, the four with a loan eligibility from income (every kind of income) and a repayment schedule of every kind (D-BIZ-32); rows ELIG1, REPAY1 | show |
| 4 | Sample reports | Built in HOME2: a sample PDF per working tool, made at build time, "Sample" on every page, its figures checked by hand (`tests/home-samples.test.ts`) | show |
| 5 | Footer: About, Products, Privacy, Terms; X, LinkedIn, YouTube | Built in HOME2: Products (the six), Privacy, Terms, Not advice, Contact; no About page yet; no social links, none exist (D-BIZ-33) | show |
| 6 | Outside: every main button goes to the DSCR | Built in HOME2: each tool its own button, the closing desk one for each that works | flow |
| 7 | Outside: "nothing is sent" while step counts are sent (`site/src/home/How.astro`) | Built in HOME2: the drawing gone; "the figures you type stay in your browser", the step counts named when on | privacy |
| 8 | Outside: a Refunds link with no price anywhere | Built in HOME2: "Free tools" in the hero; Refunds out of the footers while nothing has a price (`PAID`, PAY1) | show |
| 9 | Outside: the nav and the "how it works" drawing twice in the page | Checked: one copy for phones, one for desktops, each hidden on the other screen (`Base.astro`, `How.astro`), so people meet one; nothing to fix | none |
| 10 | Outside: no page indexed by Google | On purpose: `noindex` until the lawyer's word (LEGAL2); at launch take it off and submit the site map | none |
| 11 | Outside: a YouTube channel "Artha Ganit" (@ArthaGanit, active Aug to Nov 2026) | **Rahul, 26-11-2026: not his and no worry**; he opens his own channel, @arthaganit-com (D-BIZ-33) | law |
| 12 | Outside: the home case says "profit a year" for profit before interest, depreciation and tax, names no lender level, and offers "7 years 7 months" | Built in HOME2: the home no longer tells a case; its DSCR sample repays in 96 instalments (8 whole years), names the profit and tests each benchmark | show, maths |
| 13 | Outside: "Read the film's words", "four papers for the lender", "worked out" five times | Built in HOME2: none of these words on the home; the film's own end card keeps "worked out" until FILM1b | show |
| 14 | Outside: the home's estimate (families) beside the CMA (accountants) | Built in HOME2: for your business, for your home, and a third, for any loan, for the two coming | show |
| 15 | Outside: every card says "with this case" though only the DSCR's case is told | Built in HOME2: "Open the …", each page empty | flow |
| 16 | Outside: a quick row of tools above the hero film; tool films load on tap; each film's still tells its tool apart; no slow typed headline | Built in HOME2: the quick row above the stage, the DSCR film loads on tap under a strip naming its tool, the headline still | show, flow |
| 17 | Outside: save to a file and open it again | Proposed: after, CASE1 | flow |
| 18 | Outside: Excel with formulas; Word | Word built; Excel without formulas settled (D-DOC-21): reopen after launch if accountants ask | doc |
| 19 | Outside: accountants and DSAs: letterhead, many clients, a paid plan | Proposed: after, with PAY1 | none |
| 20 | Outside: import from Tally, GST, ITR or a pasted sheet | Proposed: after; the CMA already reads a CA's PDF | flow |
| 21 | Outside: guides and an email sign-up | Proposed: after (SEO3, SEO4); a sign-up needs the lawyer | none |

## Films

**F-1 (26-11-2026): an outside review of the DSCR's film (`film1-redo.mp4`, FILM1), frame by frame, that Rahul passed on.** Taken on 26-11-2026, launch or after proposed, each checked against the code; it praised the app over the home. Rahul's word of the same day: a film for each tool and a 30-second hero at launch (D-UX-390).

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | 0:36: clipped words on the page's summary card, "Sales grow" (its "th" lost) and "ALREAD" cut at the left | **Built 26-11-2026, FILM1b**: the label says "Sales growth" whole; capitals (an eyebrow) are never typed, so no half word shows (`site/src/write.ts`); on paper a long part-year note wraps under its year or widens its column, never under the bars (`site/src/doc/layout.ts`). **Built 26-11-2026, FILM1c**: the site check now looks for a word shown in part on every state of every tool, at 360, 390, 768, 1024, 1280 and 1440 px (`clipSweep`, `scripts/design-checks.mjs`; it first proves itself on five cut words and five meant to hide). It found three, fixed as a class: the year axis showed a slice of a long year label (`dscr/Schedule.tsx`: a label shows whole or not at all); the charts on a sheet kept the page's rem sizes and spilled (`Bars`, `Levels`, `.sheet figure` in `global.css`: they take the sheet's type); a thumbnail sliced its last line (its foot now fades). 276 looks, none cut | show |
| 2 | 0:50: the end has no Arthaganit and no arthaganit.com, so a film sent on WhatsApp leads nowhere (`site/src/home/film.json`) | **Built 26-11-2026, FILM1c**: the close says "Arthaganit. Loan papers, worked out.", the four tools ready and the two coming, and arthaganit.com, each read from `site/src/site.ts` and the site's address, so it moves with them (`tests/home-film.test.ts`). The kit carries it to every film: FILM2 | show |
| 3 | 0:44: "Get the report" shows, then the film moves on; the paper is never seen | **Built 26-11-2026, FILM1c**: the film names the paper (Asha Traders, Example Bank, Pune: made up), downloads the PDF the page makes and holds its first page on film; the run stops unless that page says the film's figures and the paper the largest loan (`pdftotext`). Each tool's film: FILM2 to FILM4 | show |
| 4 | 0:04 to 0:18: the page counts "1 of 11" while the home says "Seven answers" (`site/src/home/story.ts`) | **Built 26-11-2026, FILM1b**: eleven is Rahul's own raise for a new business (D-UX-384); the home's count now comes from the page's question list (`PLAN_WALK`, `site/src/home/story.ts`, tested). **Built 26-11-2026, FILM1c**: the film says "It answers eleven plain questions.", the count read off the page's first screen and held to `PLAN_WALK` by its test | show, flow |
| 5 | 0:12, 0:16: a caption says ₹12 lakh while the box still reads 120, and 12% while it reads 1 | **Built 26-11-2026, FILM1c**: a typed figure is a dashed blank in its line until the box holds the whole of it, then lands. The kit carries it to every film: FILM2 | none: a films skill may be due |
| 6 | 0:34: the fix offers 7 years 7 months, where banks write whole tenures | **Built 26-11-2026, FILM1b** (D-POL-24): "Use this" now applies the fewest whole years that work (8 years for the film's case), the true least beside it with its own button ("Shortest that works: 7 years 7 months at ₹20,145.98, ₹39,043 less interest"); the order set aside (whole years first): banks write whole years and the films show them (`fewestWhole`, `engine/dscr-linked.ts`, worked twice). The project report's fix and the CMA's months lever still move a month at a time: TWIN2 | loan-cash-model, flow |
| 7 | 0:46: the last part year (2034-35) shows a DSCR of 15.37 | **Built 26-11-2026, FILM1b**: every part year, first or last, says "part year, 1 of 12 instalments", its ratio muted on screen and paper, one line under the chart says why it runs high. The average is by totals, checked a second way: a part year lifts it a little, never as the mean would (7y7m: 1.63 by totals, 1.47 without its one-instalment last year, 3.09 as a mean). **For Rahul**: at 7 years 7 months the 1.50 average is met only through that last year; 8 whole years meets it either way (1.60, 1.53 without). **Rahul, 26-11-2026: "Do whatever is necessary but benchmark must be met." Built (D-POL-25)**: the average must meet the benchmark with and without a last part year, said beside it; the shortest is now 94 instalments, "Use this" still 8 years. The project report: POL25R | loan-cash-model |
| 8 | The film stands upright (about 4:5), the home's film boxes are wide (16:9) | Built in HOME2: it is the DSCR's own film, not the hero; on a desktop an upright film sits on a tinted stage in its card, on a phone it fills the width | show |
| 10 | Rahul, 26-11-2026: "The video skips steps 4 to 7 and goes from 3 to 8 straight." Growth, working-capital interest, depreciation and running loans are answered inside a cut (`scripts/film1-clip.mjs` beat 3), so the counter jumps | **Built 26-11-2026, FILM1c**: every question screen is on film; 4 to 7 pass as a quick flick, each with its answer pressed, under one line ("Sales stay flat. No other interest, no depreciation, no running loans."), and the run stops if the counter skips a step. The kit keeps the rule for every film: FILM2 | show, flow |
| 11 | Rahul, 26-11-2026, on FILM1c's retake: "The make it work section needs to be discussed more in the video and we should use video studio tool we made." "The video should not look like a slide show and use Video-Studio for generation." The retake still films the page with a line under it, and the fix is one press and one line | Proposed: FILM1d, a new film made through `rsplenum/video-studio` (its creative department: three concepts, a reviewer, the story, boards and an animatic for Rahul's word, then production), with making the loan work as its heart: why it misses, the ways that work and the price of each, which to pick and why, what the bank then sees. FILM2 to FILM4 the same way, not a kit in this repo. Meanwhile FILM1c goes live (Rahul, 26-11-2026: "Keep the new work and put it up on the site") | show |
| 12 | Rahul, 26-11-2026: "Show that we offer simple and professional mode also and how it caters to professionals also." FILM1c films Simple only | Proposed: FILM1d, both ways in, and Professional at work: every field in guided steps, the lender's four checks, what was assumed, the past audited years, the statement, the Excel and Word copies (`docs/rows/FILM1.md`, "FILM1d") | show |
| 13 | Rahul, 26-11-2026: "All the cool graphics we have used in the dscr module should be shown in the video." | Proposed: FILM1d, from the list of the DSCR's graphics in `docs/rows/FILM1.md` ("FILM1d"), a start and not the set | show |
| 14 | Rahul, 26-11-2026: "If a frame is shown, make sure there is nothing important that is cropped. As it looks bad when you see part of something." | Proposed: FILM1d, as a class for every film (FILM2 to FILM4 too): a figure, chart, card, sheet or word is whole in the frame or not in it, and the rig checks every frame as `clipSweep` checks a page | show |
| 15 | Rahul, 26-11-2026: "Don't worry about video length." "Focus on quality and sophistication." | Proposed: FILM1d: no cap on a tool's film (the 30-second hero stays HERO1's, D-UX-390); judged on quality against the yardstick | show |
| 9 | Praised: "Reads as ₹12 lakh" under each figure, Simple and Professional, "Ways that work" with the price of each fix, the year by year card with the bank's line | Kept; each holds in every tool, the two new ones too | show |

**F-2 (26-11-2026): FILM1d's three demos (video-studio PR #19), Rahul's notes and an outside review he passed on** (the review word for word: `docs/design-reviews/2026-11-26-film1d-demos-review.md`). Rahul: "I don't agree with shortening the duration though other points appear valid and you should have thought of some of these to make videos better." Built in FILM1e (video-studio PR #21, `docs/rows/FILM1.md`, "FILM1e").

| # | Point | Answered | Skill |
|---|---|---|---|
| 1 | Rahul: "You should experiment with the videos, you have such vast knowledge, you know my requirements or you will only do what I can tell not what I expect." | Done in FILM1e: three film skills in the studio (motion-craft, open-and-close, bold-variants), loaded before any film file is edited (its hook, and this repo's door to it); six demos side by side, one of them unasked (`payoff-proof`); lesson in `docs/lessons/rahul.md` | lessons |
| 2 | Rahul: "The pace has to be balanced otherwise it will look stuck or poor production. Can't be too fast otherwise viewers would not be able to follow, the pauses has to be well thought of." | Done in FILM1e: every camera move 500 ms or less on expo-out, a long one with a pull back mid-way; each pause held as long as its line takes to read once (15 characters a second, plus a second), with a slow push under it so no hold is frozen; measured in the film and its variants: holds 3.1 to 3.5 s on average, the longest 5.4 s (Antigravity's: 3.43 s, the longest 8.63 s) | – |
| 3 | Rahul: "The beginning and end has to be informative too." | Done in FILM1e: frame 1 is the miss lifted off the page, sharp, its line already there; the close is the passing answer, then the lockup (Arthaganit, the home's line, arthaganit.com) | – |
| 4 | Rahul: "The camera work looks very simple." The review: a floating card on a soft canvas, depth, rack focus, blur only in motion | Done in FILM1e: the card on a soft canvas, its shadow growing as it lifts; pieces lifted off the page into depth; "Ways that work" as a depth carousel (`film`) or a dealt deck (`choice-deck`); the page blurred behind a lifted piece; blur only mid-move; the glow only behind the card, only on the payoff | – |
| 5 | Rahul, on demo (b): in Simple, "proprietor is selected by the blue outline, but the video select the partners option again in the next slide": what looks chosen and what is chosen differ | Done in FILM1e: the rig fails a frame whose focus ring stands on an option that is not the answer | – |
| 6 | Rahul, on demo (b), 0 to 2 s: "a text typewriter effect towards the top of the frame … Half text is visible. Half is not visible." The point-14 check ran only at rest | Done in FILM1e: the check runs on every frame, moves included (mid-move the frame's edges fade and lifted pieces are checked whole); a panel's bare strip counts as cut, not only a word; a lifted piece is pictured with its words written | – |
| 7 | Rahul, on demo (b): "the professional mode is only shown for the first tab … The detailed questions to be ask. We should show a glimpse of those too." | Done in FILM1e (`modes`): each of Professional's five steps glimpsed from its top to its Next, then the answer, the year by year, "How it adds up" opened and the report's three copies | – |
| 8 | Rahul: "You have taken all the screenshots in videos from mobile view of the website which is good." | Kept: the phone view stays | – |
| 9 | Review: cut the runtime to about 18 to 22 s | **Set aside by Rahul**: "I don't agree with shortening the duration" (point 15 of F-1 stands) | – |
| 10 | Review: "Use this" as a tactile tap (a ripple, a press to 96%), the cards dismissed, the answer revealed, the glow pulsing behind | Done in FILM1e: the dot first, the button pressed to 96% with a ripple, the cards dismissed, the answer landing, the glow behind the card | – |
| 11 | Review: the payoff numbers roll over 600 ms (₹9.11 lakh to ₹12.26 lakh, 1.24 to 1.60, 1.00 to 1.36) | Done in FILM1e with that change: the old figure blurs out and the new one lands whole, never a roll (rule 12); Rahul can overrule | money-maths-checks |
| 12 | Review: two closes, A, a seamless loop for the silent autoplay on the site, and B, a frosted lockup with the wordmark, line and URL for sharing | Done in FILM1e: one render gives both, close A as its own file (`-loop.mp4`), close B at the film's end | – |

## What repeats

Eight DSCR points came back in a later review, and the project report's "tightest", change in place, the verbose list and the one verdict came back in the DSCR a week later: fixed where pointed, not across the tool or the other tools. The skills exist so the next tool starts with them.
