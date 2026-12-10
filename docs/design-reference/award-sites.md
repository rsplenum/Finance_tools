# Award galleries, studied for arthaganit (AWARD1, 10-12-2026)

Rahul, 10-12-2026: "Access these websites and study designs to implement in our design and UI/UX of arthaganit": awwwards.com/websites, cssdesignawards.com, godly.website, siteinspire.com, hoverstat.es.

Taken as principles, never copies (brief-first, D-UX-357; DESIGN.md F16: no other site's words, images, code, font or logo). Other sites' screenshots stay out of the repo; the links below are where to look. The demo built on them is `award-sites/index.html`, with today's eligibility beside it (`award-sites/before/`).

## What could be read

| Gallery | Read? | Sites studied from it |
|---|---|---|
| godly.website (now recent.design) | Yes | Vitra Office Chair Finder (findmy.vitra.com), Family, Amie, Mixpanel, Interfere, Superpower, Lövi, AuthKit, Apple MacBook Air, Shopify Editions, Endel, Topology |
| cssdesignawards.com | Yes | Autopilot (launch.joinautopilot.com), Brain Canada's Buy a Neuron |
| hoverstat.es | Yes | Soft Labor (softlabor.biz) |
| awwwards.com | No: the connection was reset from this session | — |
| siteinspire.com | No: it shows a bot check; not bypassed | — |

## The principles, and where each goes on arthaganit

1. **The answer is the stage; the question is a small card** (Vitra's chair finder: every chair on screen from the start, one small question card at the foot with back and next, and each reply grows the best matches and shrinks the rest). For us: the eligibility, DSCR, report and estimate show their answer large from the first fact (D-UX-358 already allows it, marked with what it leaves out), and the question shrinks to a card under it. Today the answer comes at the end and the rail is empty until then.
2. **Each answer visibly moves the answer** (Vitra; Autopilot's live figure in its hero). For us: the room for an EMI, then the loan, grow or shrink as each reply lands; "Still needs" chips shrink with them. Motion moves only engine figures (F9, show-dont-tell 3).
3. **A reason on demand, one line** (Vitra's "Why is this important?"). For us: "Why we ask" under each question, closed.
4. **One thing on the first screen** (Endel, Vitra's welcome). For us: a tool opens on its first question and the empty answer it will fill, nothing else.
5. **The product itself is the hero** (Interfere, Amie, Mixpanel show their real screens, not illustrations). For us: the home shows each tool's real answer from its fictional case; this matches `Example` (ANIM1).
6. **Type as the voice** (Soft Labor, Amie's short phrases). For us: Anek figures large, few words around them. Already ours (FUSION).
7. **Calm surfaces, one accent** (Family, Amie, Interfere). Already ours.
8. **Results as a short ranked choice** (Vitra's top three, with tabs for the rest). For us: the ways to repay as bars on one scale, the engine's pick in the accent, the loan wanted as a red outline when it does not fit.

## Refused, and why

Cinematic dark loaders (Autopilot's counter to 100%), hijacked scroll, WebGL scenes, custom cursors, noise and mesh gradients, illustration swarms (Family), text lit word by word on scroll (Lövi): each breaks F9 or F16, costs cheap phones, or slows a borrower who came for a figure.

## The demo

`award-sites/index.html` replays the eligibility for the fictional case R1 (`site/src/home/samples.ts`) one answer at a time. Every figure in it was produced by `checkedEligibility` fed the answers in order (today 10-12-2026), and copied in as data: room ₹60,000 then ₹1,25,000 a month; the largest loan ₹1,40,52,000 in tiers (₹1,25,000 for 180 months, then ₹59,809 for 120); one EMI ₹1,26,93,000; equal principal ₹1,04,49,000; step-up ₹1,69,21,000; ₹2,00,00,000 wanted does not fit, EMI ₹1,96,948. Second computation (rule 15), by hand: ₹1,25,000 a month for 180 months at 8.5% has an annuity factor of about 101.55, so about ₹1,26,94,000 against the engine's ₹1,26,93,000 (rounded down).

It is a look to judge, not the tool: the answers are fixed, and Back, the rail and "Why we ask" work. Building it into the live tools is AWARD2 in `docs/TODO.md`, on Rahul's word.
