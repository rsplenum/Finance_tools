# Rahul's own words

Read this before building anything Rahul will look at. These are Rahul's corrections and directions, quoted, each with the id to grep in `docs/DECISIONS.md` for the full story. They are the best guide to what "better" means here. They guide; they are not a checklist to pass.

## The lens

- "We are creators, not imitators … It is so simple to be difficult but so difficult to be simple." Simple to use, not simple to build: the hard work is ours, never the user's. Take what exists and make it our own, or reimagine it. (D-TECH-75)
- "we need to make it our own not a replica". Take principles from a reference, never its look. (D-UX-68, D-UX-357)

## Ambition

- "I ask you to make things better and you come up with a minor iterative attempt with a list of tradeoffs like what we have is so sacred". Build the bold version for real; what exists is a draft. (D-UX-307)
- "Lessons learned supposed to make you better, they have become your chains". "Stop asking Claude to improve what it has built. Ask it to build what you originally wanted, even if that means throwing away what it has built". (D-UX-309)
- "the rules are a floor, not the film". (D-UX-325)
- "update the gate rules so they enable rather than add friction". (D-TECH-109)
- "be audacious and intuitive". The question behind Make it work: what makes this project unviable, and which levers can be pulled. (D-UX-50)
- "err on the side of creativity". (D-DATA-12)
- "you just spruced up the Hollywood hacker". Asked for a new thing, Rahul got the old one polished. Start from the reference's visual language, not today's frame with effects added. (D-UX-122)
- "We created them for thinking innovative design and they produced a home page design full of redundancies and visual noise. Need to review their worth and work". Said of the design agents: a team that works from rules makes noise. (D-UX-116)

## Quality is never traded away

- "Never trade completeness or accuracy for speed: the edge is all three together". (D-UX-110)
- "I want no compromises in calculations". (D-DOC-07)
- "the presentation needs working not curtailing the calculation". When a paper is too long, fix how it is shown; keep the working. (D-DOC-04)
- "why are we compromising quality? How large is the size 160kb with 5g". Quality is not cut to fit a cap we set ourselves. (D-UX-122)
- "Don't compromise on quality and creativity and aesthetics while trimming". (D-UX-73)
- "no compromise on the look and feel of the site. The limits can be reasonably adapted". (D-UX-68)
- "Avoid the avoidable. No compromise on quality". (D-TECH-36)
- Correctness first: a question the report needs goes behind a stated assumption; it is never dropped. (D-UX-225)

## What a page should do

- "Our goal is to enable the user to gather what they need quickly", "not that we spoon feed them each figure one by one". (D-UX-71)
- "beauty should be married with function". Beauty has a use of its own. (D-UX-71)
- Sophistication is earned, not dressed up: a calm order of information, small words that say what follows, complexity opened a step at a time, visuals that read as proof, and a page that never makes the user feel stupid or rushed. Never darker gradients, elaborate motion or finance theatre. (D-UX-167)
- "the less we ask a user how to fix it, the better". Give whole options that work; the user picks. (D-UX-251)
- "The 'make it work' doesn't work on project report". The engine solves and offers whole plans that pass; the borrower picks, never combines. (D-UX-346)
- "a long long vertical scroll and so jam packed", "a mind bender". One job a screen; say it once; every red line has a button. (D-UX-347)
- The borrower's real question is how much the business can carry. Answer that first. (D-UX-353)
- "Our engine can only calculate. It cannot analyze. It cannot appraise … It does not know what story it is writing." Analyses that each run alone leave the page to write the story, and such a page says the verdict five times and offers fixes that cannot work. The engine walks an order of questions (does it earn, enough, does cash keep up, can it carry the loan), stops at the first that fails and decides what is shown; for a business that does not earn, that comes before how much it can carry. Then, on the appraiser offered as the whole answer: "I asked for the world and you gave me a fist full of dust, gold dust." Asked "how far can you imagine", the first buildable step was named as the whole; the step and the horizon are two answers, and both are owed. (PR-6, D-POL-43, `docs/rows/SIM.md`, 02-12-2026)
- "Avoid avoidable repetition: it clutters". What one place shows, another in view beside it does not repeat. (D-UX-237)
- "Every initial choice the user makes should dictate what down the line choices he should be served with." An early choice rules out every later question, check, assumption, hint and paper line that cannot apply: one choice map per tool, read by all of them (FLOW1, 28-11-2026: "we will become a laughing stock").
- "Balance, repaid, interest in every line … simply bad UI, UX judgment." A word every row repeats is said once, in a header the rows line up under, on the page and the papers (FLOW1).
- "Why so many change buttons … This should not have happened." A button or a link on every row is the same class as a word on every row: one edit cue a list (the value itself is the tap target, `report/CheckPage.tsx`; or one "Change an answer", `Fold.tsx` AnswersRail), and a strip of ticks never repeats the rows under it (EL-7 point 2, 28-11-2026).
- "How is repetition an intuitive form of communication … you keep repeating one word like 25 times on a page." Said eight times (EL-7, FLOW1, UX-34): the lines above were written and still broken by each new list. So it binds in `docs/DESIGN.md` ("Say it once") and a check counts it (REP1). Mark the exception, never the rule. (08-12-2026)
- "I don't want replication on homepage". (D-UX-114)
- Every element says something, or goes. (D-UX-98)
- "hiding it behind tabs defeats the whole purpose". (D-UX-78)
- "Major design overreach spotted". A showcase is "a glimpse of what is our offering like a trailer not a saga". "Don't be verbose in the glimpse". (D-UX-76)
- "I don't even notice any improvements in design". A design change is one Rahul sees at a glance: show it beside what it replaces. (UX2b, 13-10-2026)
- "the UI/UX is as much the product as the reports". (D-BIZ-27)
- "You have created a mess … It is like no thought has gone into it at all, you have just thrown it all together and let the user make sense of it. I can do better than this in an excel file … start acting like a senior UI/UX designer not a fresher" (08-12-2026, EL-23, the eligibility's incomes on a phone). ELIG13 poured the engine's questions into a two-column grid in the engine's order and walked the phone with salaries and rents only; a business with earlier years was never opened at 390 px. A page is drawn first as what a person fills (here: incomes down, years across, tax once at the foot) and then tied to the engine; and every kind of row is walked on a phone before Rahul sees it.
- "Always use frontend-design:frontend-design skill while designing UI/UX" (08-12-2026, after the eligibility's answer read as a "barrage of text"). Loaded with show-dont-tell and smooth-flow for any look, layout or flow; the hooks name it. (D-TECH-139)

## The papers

- "extremely professional and polished, no childish or unnecessary items". (D-UX-333, D-DOC-17)
- "where the related word or info not displayed what is the need for disclaimer". A notice shows only where the thing it is about shows. (D-BIZ-05)

## Films (the studio's, kept here because they hold for a page too)

- "Don't kill the cool stuff, it adds a coolness factor." "the whole point of video is coolness". "this video lacks emotions". A tradeoff between plain and cool goes to cool. A rule that every element must have a purpose, taken too far, stripped the life out, and Rahul put it back the same day. (D-UX-261)
- "Do it tastefully and in a subtle way that lands". (D-UX-330)
- Too fast to follow is a fault: give reading time. A scene fits one phone screen. (D-UX-255, D-UX-259)
- A film builds a mental model, shows a chosen few things and leaves the viewer curious; never simplistic. (D-TECH-106)

## The business, and working with Rahul

- "we have a prototype, not the final product". The UI and UX come first; every timeline is off. (D-BIZ-24)
- "So domain, legal, terms are on me. Rest is on you". Ask Rahul only what is truly theirs. (D-BIZ-25)
- "ultimately it's our custom engineering and features that is going to increase our throughput and acquire customers". (D-BIZ-17)
- "you try to access them and you fail every time and you waste my tokens". Name blocked hosts before the work. (D-TECH-35)
- "the cost is killing me". Tokens go to building and to checking that it works. (D-UX-349)
- "show time stamps in Indian standard time" (29-11-2026). Every time told to Rahul, in chat, a row file, a PR or a report, is IST, written "13:24 IST"; a tool's UTC is converted first (UTC + 5:30).
- The two links Rahul sent with the deep dive showed the depth of research to match; they were read as design references. Say what you take each link for, and cover all of what a deep dive names. (D-UX-357, 11-11-2026)
- "Most findings are just what I have been asking of claude for all this while." A deep dive that hands Rahul's own asks back as findings has found nothing. The measure Rahul has named all along: "reduce cognitive load", ask "the most high value inputs", ask less and do more ourselves; "the UI/UX is as much the product as the report". (D-UX-358, 12-11-2026)

## The standing review (22-11-2026)

Rahul's fourth long review of the DSCR module (`docs/rows/PAPER1d.md`) repeated, in new places, what the first three had asked: "I am effectively repeating the same things again and again … you are not reusing my preferences in similar situations … one step forward and two steps back." Why it happened:

- **Each note was fixed where it was pointed at, not as a class.** Change in place reached Simple mode, not Professional's "What we filled in". The "still needed" sentence became chips in one block but still ran on the Check step. Bars were fixed for one case, not for a DSCR from 1.47 to 23.
- **The checks passed and that was taken as done.** The site check guards money and access, never taste; the screenshots looked at the spots changed, not at the module as a borrower meets it.
- **Only the median case was tried.** Case A's DSCRs sit between 1.2 and 1.7. A 15-year loan with a 36-month holiday, two loans already running and a DSCR of 23 broke the bars, the sentence and the squares.
- **The work was at the scale of the diff; Rahul's is the product and the credit desk.** Which FY the "latest" figures are, and how a lender sizes a home loan to a company, are an accountant's and a credit officer's first questions. They were not asked.

So, for any page, flow or paper Rahul will see, before handing it over:

1. **Turn each note into a rule and find every place it applies:** both modes, every step, every state (empty, partial, complete, wrong), the page and the PDF, Word and Excel. Fix them all in the same round.
2. **Walk the whole module at 390 px, both modes, three cases:** a typical one, an extreme one (wild DSCRs, a long holiday, several loans, a loss year, crores and thousands) and a half-filled one. Read every screen against the list below.
3. **Ask the domain's first questions:** what an accountant, a credit officer and a borrower would ask of each figure (which year, which method, what the lender will do with it). A fact the maths needs is asked, never assumed.

The list, Rahul's asks across the rounds:

- A picture and a few words, never a paragraph. A sentence of facts or years is a sign to draw instead (a count, chips, tiles, a column, a wheel).
- Every figure the user gave can be changed where it is shown, in place, in both modes; no jump to another screen.
- Nothing shows before it is true: the year by year and the verdict wait for every fact.
- Charts read at the extremes: a scale where 1.47 against 1.25 is visibly above the line and 23 still fits; motion only when the chart is in view.
- No dead space and no odd gaps; space is used for something that helps.
- Words of the user's world: "benchmark", not "target"; no "tightest"; no word that asks the reader to decode it.
- The papers carry the same ideas as the page, with the benchmarks tested and the answer on page 1, as a picture.
- The maths is complete for every case, extremes included, and every fact it needs is asked.

## Why the same points come back (08-12-2026, EL-28)

- **What happened.** Rahul's fifteen points on the eligibility. Five were points he had already made (the date's dashes, underlined actions, repetition, proportion, symmetry). He asked: *"we are not learning from mistakes, worse we are making the same mistakes again and again. why ?"*
- **What we learned.** Each fix lived in one component (the date mask in `worked/Ask.tsx`). The walk was then rebuilt three times on new boxes that never took it. The lessons were written down, but nothing walked them before handover: no session typed a wrong unit, left a box blank or opened the answer with no running loan.
- **When it applies.** Every fix Rahul asks for: make it in the shared part. Where a machine can tell right from wrong, add a check (`tests/rahul-repeats.test.ts`). Before handover, walk his repeats (`walk-and-space`, "Rahul's repeats"; `npm run rahul-walk`).

## A guided walk, and space by design (08-12-2026, UX-35)

Rahul, for every module: "break the experience into a conversational, multi-step wizard with progressive disclosure and a persistent summary rail … users … lose trust if they cannot track their progress or verify their entries or go back and make changes in data entered, add new data or delete entered data". And: "full screen width horizontal bars convey that this is not organic it's is a patch work and it is not designed for this screen size instead it is retrofitted … Pay special attention to symmetry and proportionality … Keep UI/UX looking organic not forced."

- Trust in a money tool comes from seeing your own answers: where you are, what you typed, and a way to change, add or delete any of it, on every step. A form that hides its answers once typed loses the borrower even when its maths is right.
- A wide screen is room to frame the content, not to stretch it. A block pulled to the window's width says the page was made for another screen. Ask of each screen: drawn for this width, or stretched to fill it?
- He is the reviewer of this by eye; a check came when he asked (UX-35.3, then UX-36.2: "add the checks"). The how: skill `walk-and-space`.
- **"Every module" means every module in this row** (UX-36, 09-12-2026). UX-35 said "apply it to every UI/UX design on this website on every module"; the walk reached one tool and the rest were folded into a later row at a merge, so Rahul had to ask again. When he says every, either build it on each tool now or show him the plan per tool (a demo) the same day; never fold per-tool rows into one later row without his word.
- **A file Rahul uploads goes into the repo in the same session** (UX-36.1). The four design systems he sent on 07-12 and 08-12 lived only in the upload folder, and a later session could not find them. Save it under `docs/` first, say where, then use it.

## One site, both screens (23-11-2026)

Rahul's eighth review (D-8): "Working on mobile view doesn't mean I will ask for a separate desktop view effort or review, it's the same … the changes made on mobile view are not reflecting when the website is opened on desktop. This is outrageous." Every walk had been at 390 px. The year card replaced the year table on phones only (`max-sm:` / `lg:hidden`), so the desktop kept the table Rahul had already rejected, and "the lively page" reached one first screen. Why: a breakpoint class hides a screen from the person checking at 390 px.

- Walk every change at 390 px **and** at 1440 px, light and dark. A `sm:`/`lg:`/`max-sm:` class that shows one thing on one screen and another on the other is a question: is the desktop's version the newer idea, adapted to its room, or an older one left behind?
- The desktop's room is for the same idea larger (the year card with its chart beside the words), not for a different, older one.
- "Every page" means every page: a look or motion Rahul asks for goes in the shared layer (`look.ts`), never in one page's code.

## "Adopt one" names what to learn from, not what to replace (08-12-2026, EL-29)

Rahul sent four design systems and wrote "choose one that works best for us … if we can't get it right then we would have to adopt one". The first pass swapped our fonts and colours for Vercel's. Rahul: "i am not asking for replacement of font necessarity, i like our fonts but i dont like our craftmenship … don't misread it, dont misinterpret it, ask followup questions before assuming anything or reading anything between the lines."

- When Rahul points at a reference, ask in one question which parts to take (sizes, space, panels, type, colour) before building; build only those.
- His complaint was craft: proportion, spacing, panels, edges. Fonts and colours are the brand and stay unless he names them.
- A comparison he asks for (Vercel's colours) is a mockup beside the page, never the page.

## A reference read for its reasons (23-11-2026)

Rahul, after the study of antigravity.google: "so that we don't make the mistake of wearing like head jewellery on hand, so that we know what effect is meant for what purpose by them. We will not be bounded by that instead we will review their choices and create something of our own." And: "Don't take anything at face value, we have to adapt everything to our peculiar use cases. Context is everything." Their film work: "We were stuck there. We can learn."

- Before taking an effect, say what it means and where they wear it; then where it goes on us, and why our context differs (`docs/design-reference/antigravity.md`, the jewellery map).
- The glow had been under the example card only, and Rahul read its absence on a working step as a fault: an effect must carry one meaning everywhere, so a reader can tell where it should be.

## A film is the product moving, close enough to read on a phone (23-11-2026)

Rahul on FILM1's contact sheet (15 stills of small pages on a dark 16:9 stage), with a screen recording of antigravity.google's SDK film on a phone: "I didn't ask for a slideshow. This looks like a slide show. Showing screenshot in the video with so much empty space and that video will also be shown on phone and the viewer won't be able to make out anything." Theirs: a near-square card, the product cropped to one part that fills it, opening so close that one line of code is huge (the cursor typing `import`, the suggestions popping), then pulling back to the whole editor with the glow round it, moving the whole time. Why we missed: we kept "the real product small" from the study and dropped what makes it work on a phone, the crop; and we judged frames as stills, so the plan was a slideshow before a frame was taken.

- A film's plan is shown as motion (a rough clip), never as a sheet of stills.
- Plan it at phone size first: at 360 px wide, the smallest words that matter must read. Crop to the one part that acts, and let it fill the frame; empty stage is wasted.
- Then, on the first motion cut (nine question screens in five seconds): "too fast … from one screen to another it is too fast to make any sense at all." A screen on film is held until it can be read (about 3 s for a figure); show the few screens that carry the story and let the rest happen off film, joined by a soft fade.
- Then, on the second motion cut: "crops the frame and cuts important context … without narration, the user will be left guessing … A silent movie has to be more communicative about the context. Much more." Close is not cropped: film the page at phone width, whole across, and pull back for where-am-I before coming in. A silent film narrates in words on screen, one plain line a beat, held to be read. Transitions carry the eye (a slide, a pull-back), never a dissolve that resets it.
- Same class as VID3c and VID6 ("the film that looked like slides"): a third time, so before any film work, read this.

## Do what Rahul expects, not only what Rahul says (26-11-2026)

FILM1e (26-11-2026) took F-2's review as leave to build a new rig and a new look, and Rahul called all six demos "a big big downgrade" from FILM1c (D-UX-394). Bold work starts from what Rahul approved and must beat it side by side, frame for frame, before Rahul sees it; a new look shown in its place is a regression, however well it measures.

The home film, the same lesson from the other side (01-01-2027, UX-126). Rahul called version 7 "monotonous and lazy in visual design"; two sessions answered with a new world each (a red ball in built rooms, a paper puppet), and Rahul then asked for version 7 back: "I thought It had lot of promise let's not throw it away, let's use more complex and elaborate drawings". **A verdict on how well a thing was drawn is not a verdict on its language.** Before starting a new look, ask whether the old one was ever drawn in full; say which of the two Rahul is judging, and try the fuller drawing first.

On FILM1d's demos, after an outside review named motion mechanics the demos lacked (a floating card, depth, rack focus, a tactile tap, a cold open): "You should experiment with the videos, you have such vast knowledge, you know my requirements or you will only do what I can tell not what I expect." The demos met every named point and still looked simple. Before showing a film, ask what a top motion designer would add, try several variants, and show the boldest; the notes are a floor. Also, a check that runs only at rest misses what moves (F-2 point 6), and a focus ring can look like a choice (point 5).

## A loop that plays by itself is a film, and is made as one (27-11-2026)

HERO2 built Rahul's Apple-inspired fan (each sample paper in front, its own pages fanned behind in the glow colours) as a page part in Astro and CSS. Rahul took our loop and Apple's to an outside reviewer ("More polished and sophisticated than that") and sent back its answer; Rahul's own instinct, in its words: the fan "borrows Apple's shape without borrowing its logic". Measured on our capture: 57% of the loop is still (6.8 of 11.8 s), each change is a see-through fade with the last paper's name showing through, the A4 page at 286 px is grey lines no one can read, and the tints are flat colour at part opacity. Three of the four causes we had met on 23-11 (the slideshow, the page too small to read, an effect taken for its shape). They came back because HERO2 was treated as a page part: the film lessons and the studio's film skills (motion-craft, open-and-close, bold-variants) were not in the room, and every check it passed (weight, frame times, walks, a motion review) was engineering, none beside the reference. The review read for us: `docs/rows/HERO2.md`.

- **The medium by the job.** Motion that answers the user (the glow while the engine works, a chart drawing) is page code. Motion that plays by itself (a hero loop, a film) is a film: made in the studio and rendered frame by frame, where motion blur, blending and exact timing cost the viewer nothing, then shipped as a light silent video with a poster, with real links and a Pause beside it. A new 3D rig is not the fix (D-UX-394).
- **The meaning first, then the shape.** Apple's fan says "one generation after another" because they sell upgrades; ours said only "this paper has more pages". Our meaning is already written: scattered figures in, one bank-ready answer out (HERO1). Ask what a move says about our product before borrowing it.
- **One focal thing, read at a glance.** A whole page shrunk is noise the eye tries to read and fails. Show the paper's two or three strongest parts (the verdict, the year bars) at a size that reads at 360 px, taken from the real paper with the engine's figures (rule 12); never an invented card or number.
- **Continuous, overlapping motion.** Nothing starts or stops on the same frame; the next begins before the last settles; a swap happens at the peak of a move, hidden by it. Never hold-then-change, never two papers see-through at once. A hold is for the payoff, and something still moves in it. Measure a loop's still share before anyone sees it.
- **Light, not flat opacity.** Colour as soft gradients of several stops; where layers overlap they deepen (multiply on light, screen on dark) instead of washing to chalky pastel; fast edges carry a little motion blur, as a camera's would; a paper sits on a soft contact shadow.
- **Judged beside the reference, frame by frame, before Rahul sees it**, with the reason each of its effects works. A motion review given no reference checks only the craft we already have.

## A complaint about how an effect is done is not a wish to lose it (02-12-2026)

UX-6.4: "The icon animations appear by spreading the text on each side as one scrolls down. Can we do better icon and better animations." We read "spreading" as the fault and held the line still; Rahul: "I meant I wanted it this way but done better", with a video of reboot.studio. When Rahul names an effect and asks for it better, keep the effect and raise its craft; if the words read both ways, show both in one line before building.

## Asked twice for "better", the kind of thing is wrong, not its finish (04-12-2026)

UX-6.4, UX-8.1, then UX-10 with reboot.studio recorded whole: "what refinement can you do". Twice we polished the icon tile (a spring, a bolder mark, a glint) and kept it a square with a glyph. The reference's small things are each the thing its sentence names, doing what it says. When the same ask comes back, set ours beside the reference frame by frame and ask what kind of thing each part is before touching its finish.

## A person mixing small moves beat the engine's one big move (03-12-2026)

On the Moradabad case Rahul moved four sliders a little each (sales, price, fixed costs, the loan) and met every benchmark but one; the engine's own suggestion, one lever at a time, wanted the price up by about half. *"It behoves us to think that the engine could not figure it out, turns out those sliders were a real value add."* A tool that lets the owner try is worth as much as one that answers; and a suggestion should search moves together, not one at a time (SIM1a, SIM4, SIM5).

## A proposal Rahul approved is built as it is, and set beside itself before he sees it (05-12-2026)

Rahul called the proposal "Across the desk" better (UX-13). ANSWER2a then took its four questions and set them in the site's older look, with the older blocks left under them. Rahul, on the preview: *"What am I looking at? Across the desk? Or something new you have created... I want it done the same way as in the screenshots or the artifact you gave. The fonts and colors and shadows, everything as in the artifact."* (UX-14). What he approves is the thing he saw, its look included, not its ideas in ours. The second pass photographed the site and the proposal at the same widths, light and dark, and worked until they matched; that pairing is what the first pass lacked. Where a line that does not bend stops a part of the proposal (typing on a row would have put five fields on the report), keep the look, hold the line and tell him in one line: found here only at the site check, and better listed before building. Applies whenever a proposal, a mock-up or an artifact Rahul has seen becomes a page.

## Reference material is kept whole (10-12-2026)

- "It's okay to name a real lender, it's not an illegal word is it? Don't keep skipping my reference material just because it names a real lender." A sample report was left out of review 11 for a lender's name. What Rahul attaches is kept as given in `docs/design-reference/`; the no-bank rule (O12) is for what we make. (D-BIZ-51)

## The one lesson under all of these

Ten times every check passed and Rahul rejected the result (the home page's look, the trailers, the Hollywood hacker, the film that looked like slides, the mind bender, FILM1's slideshow, HERO2's fan). Passing checks is not the result. The result is what Rahul, and then a real borrower, sees and can do.

## Say which version this is, in Rahul's count, and what he can see of it (05-12-2026)

After four rounds on the answer page Rahul wrote: *"We have lost the plot. Or I am confused... I couldn't find any difference between your third and your fourth version at all... What was the output of that first principles approach?"* (UX-15). The rounds had been named by row ids (ANSWER1, ANSWER2, ANSWER2a), and the fourth changed what is under the page while the page kept the older look, so there was nothing to see and nothing said about that. When a design goes round more than once: open each handover with one line in his own count ("this is your third version, now on the real page"), and say plainly when a round changed nothing he can see, with what it did produce. Applies to any work shown a second time.

## Measure a reference for size before its parts (05-12-2026)

On the home's finish Rahul gave two desktop recordings, ours and the reference. Review 6 fixed seven parts and missed that the whole page was twice the reference's size: *"like you are sitting in the front row seat of a theatre and the screen looks giant"* (UX-17). Put both at one width and read the type's size in px and the column's share of the screen first; then the parts.

## Two ways to fill a tool are one form seen two ways (07-12-2026)

MODE1 joined Simple and Professional by adding a panel of notes to the question walk and leaving the old form behind a link; Rahul saw two flows still (UX-23), then said it whole: *"one mode the professional mode with all the fields ... we ask user only those when the user toggles to simple mode ... I don't want to revisit it again and again. This is already the second time"* (UX-24). MODE3 deleted the walk and the door and kept one form, one set of answers holding only what was typed, the pill choosing only which boxes show. What we took: asked to make two ways one, build the fuller one as the base and make the other a view of it; a bridge between two flows reads as two flows. It applies to every tool with the pill (MODE4, MODE4b, MODE4c, MODE2).
- "All I have ever asked you to do is: break the experience into a conversational, multi-step wizard with progressive disclosure and a persistent summary rail … And it is exactly what you have never delivered. Why is that ?" (08-12-2026, EL-24). The eligibility went from one fact a card with no case in view (the old walk) to every box on one page (ELIG13), each time fixing the review in hand and never the middle he describes. When Rahul says what the experience is, write his sentence as the page's contract in its row and decision before building, and judge every later change against it: no wall of inputs, progress always said, every entry read back and changed. "Consider" in a review (EL-17 point 6) is an idea to weigh with the rest of what he has asked (UX-31.3, FLOW2), never leave to throw the rest away.
- "Save this UI you have built and don't discard it … we will take a call on it later" (08-12-2026, EL-25). A rebuild never throws away what Rahul has seen: the old way stays behind a way in (here the eligibility's Professional) until he decides. And his sentence on the wizard is now a test for all UI/UX with him as the reviewer (`docs/DESIGN.md`, D-UX-429): when he says "no checks now", write none; the row for them waits (WIZ1).
- "Not do stretching UI elements just to fill the screen … not designed for this screen size instead it is retrofitted" (08-12-2026, EL-26; said before as UX-31). A desktop is designed, never the phone's column with a panel pinned to the far edge: one measure for the page and its top bar, each part as wide as what it holds, no bar across, one chosen gutter (`docs/DESIGN.md`, "Room on purpose"). Look at 1440 and 1920 px before showing him, and ask of every wide thing: what is it as wide as?
- "The lynchpin is the cash available in that month because that's the most you can take" (01-01-2027, UX-128, D-POL-101). The schedule page asked for a method first (eleven names), and Rahul’s own question, what loan does my cash support, had no door. A borrower knows their cash, when one source stops and the next starts, and not the name of a schedule. When a tool opens on our list of methods, ask what the person already knows and open on that; the method is ours to work out, and its name comes with the answer.
