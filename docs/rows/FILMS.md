# The films: one for each module, then Arthametic’s

Rahul, 01-01-2027 (D-UX-469, ledger UX-135): "make a film for each module from the template. But every film should be unique and be more elaborate in depiction of our products features and provess and the intuitiveness of the process. Make the film as [great] as required so that we can fit in everything at a pace users or viewers can understand."

One film a session, each on its own branch. The rows and their order are in `docs/TODO.md`.

## How a film is made

1. **A free first draft.** The maker reads this page and nothing else of ours about films: no film skill, no lesson, no earlier film’s notes. They use the tool themselves as someone who has never seen it, on a phone and on a desktop, and make the film they would be proud of. Any medium, any length, any look. The kit in `video/` (`TEMPLATE.md`, “Start a film”) is there to use, and may be left alone.
   What they bring is the whole story moving, rough, in both shapes, with the words it will say. A stand-in voice and stand-in music are fine and are called that. A plan, a storyboard or three paragraphs is not a draft.
   Only these hold, because they are law, money and privacy: every figure is the engine’s, for an invented case; no bank, no employer, no real person or business; nothing and nobody is called an architect. And no place from the list below.
2. **Rahul looks.** If they don’t like it, the next draft is a new idea, not a repair.
3. **The good, the bad and the ugly.** Once they like one, someone who did not make it goes through it four moments a second with `docs/lessons/films.md` and skill `film-craft` open, and writes three lists. *Good*: what must not be touched. *Bad*: what does not land, and why. *Ugly*: what would embarrass us, such as a figure that disagrees with its neighbour, a word cut off, a thing drawn twice. Then the bad and the ugly are fixed, and the good is checked again at the end.
4. **The sound.** Rahul gets the script and the voice card, and records it. We make the music. The pictures are then timed to the recording.
5. **Handover.** A film in 16:9 and in 9:16, a cover picture for each, and the title and the few lines that go with each post (skill `plain-finance-copy`). The film goes on its tool’s page, the tall copy for phones and the wide one for every wider screen; Rahul posts the rest. “One thread” shows how: `docs/rows/film-report/POSTS.md`.

## The places already taken

A new film uses none of these, and does not borrow their order of scenes either.

| Film | Its place |
|---|---|
| Home, version 9, “The works” | One building cut open, a room for each service, the street outside |
| The project report, “One thread” | A tailor’s cutting table: pieces of cloth, one red thread, and a seam the bank pulls |
| Home, versions 5 to 8 and the one never filmed | The product’s cards on paper; a day at an observatory, with shadows on a wall; one dot that becomes everything; a blank sheet in a paper-and-clay world; a ball running through built rooms |
| DSCR, “The bridge” | A loan as a bridge, a pier for each year’s cash, a truck driven over it, a bank at the gate |
| The older clips (`site/public/film/`: DSCR, estimate, report, schedule) | The tool’s own pages on a phone |

Add each new film’s place here when it is approved.

## What each module’s film has to show

Facts to start from, never an idea for the film. The maker finds the rest by using the tool.

| Film | Page | What the tool does |
|---|---|---|
| FILM-REPORT | `/project-report/` | The report a bank asks for before a term loan: project cost, means of finance and repayment capacity, with projected profit and loss, balance sheet and cash flow, every figure worked out twice, as PDF, Excel or Word |
| FILM-EST | `/estimate/` | What a building, renovation or interior job should cost before quotes come in: room by room at five quality levels, a check of each quote, and a bill of quantities |
| FILM-CMA | `/cma/` | The forms a bank uses to set a working-capital limit, I to VI, from five years of audited and planned figures |
| FILM-ELIG | `/eligibility/` | The maximum loan an income supports: every kind of income, up to four applicants, the loan four ways, with tiers as each applicant retires |
| FILM-PROJ | `/projections/` | Three years ahead from last year’s books and one growth rate, with the ratios against their benchmarks, for a cash-credit renewal |
| FILM-SCHED | `/repayment-schedule/` | Every instalment, its interest and principal, for any repayment method, with a moratorium, prepayments and rate changes; or a schedule made from the cash of each month |
| FILM-HOMELOAN | `/home-loan/` | The home loan a salary allows, its EMI, the down payment and the total interest |

## The shapes

Every film is made twice from the same story: 16:9 for YouTube and our pages, and 9:16 for YouTube Shorts, Instagram Reels and Facebook. The tall one is composed for a phone held upright, never the wide one cropped. The kit draws only 1600 × 900 today (`W` and `H` in `video/src/dots/kit.ts`), so the first film to use it teaches it the tall frame, 1080 × 1920.

What YouTube says (support.google.com/youtube, answers 15424877 and 10059070, read 01-01-2027):

- A square or tall video of up to three minutes counts as a Short. A longer film stays a 16:9 video, and its tall cut is a shorter telling of the same story.
- "Any Short that is over one minute in duration with an active copyright claim of any type … will be blocked globally on YouTube." So a tall film over a minute needs music that nobody else can claim, which is one more reason for our own. Upload it as unlisted first and read YouTube’s own copyright check before it goes public.

Instagram’s and Facebook’s help pages did not open to us, so their longest length is not known here. Check it in the app before the first post. YouTube’s two pages give no figure for the part of the frame its buttons cover: keep the words away from the bottom and the right edge, and look at it on a phone.

## The sound

### The voice card

Rahul makes the voice in Sarvam’s Bulbul. Each film’s script comes with this card filled in. Ranges from docs.sarvam.ai, read 01-01-2027; no voice has been heard by us, so a card names two to try and Rahul’s ear decides.

| Setting | Range, and where to start |
|---|---|
| Model | `bulbul:v4-flash`, with voices made for a use (`name_language_style`). `bulbul:v3` has 37 plain voices. A voice works in its own model only |
| Voice | By the film’s character. A calm account: `girish_en_documentary`, `sarang_en_narration`. A story: `aditi_en_stories`, `chandrika_en_stories`. Quick and bright: `nachiket_en_ads`, `ritu_en_reels`. Teaching: `payal_en_edtech`, `kalpit_en_edtech`. Talk between people: `roopa_en_conversational`, `dev_en_conversational`. Hindi and English mixed: `shubh_enhi_banking` |
| Language | `en-IN`; `hi-IN` for a Hindi film |
| Pace | 0.5 to 2, normal 1. The DSCR film used 0.9. Slower for figures, quicker for a light film |
| Temperature | 0.01 to 1, normal 0.6. Lower is steadier, for figures; higher is livelier, and can add faults in the sound |
| Pitch, loudness | −0.5 to 0.5, normal 0; 0.1 to 2.5, normal 1. Leave both alone: loudness is set in our mix |
| File | WAV, 48,000 Hz |

The script itself: at most 2,500 characters a request; a blank line between thoughts; figures written as they are said (“forty lakh rupees”). Sarvam asks for Indian words in their own script, so the name is written अर्थगणित, and the address “अर्थगणित dot com”. Ask for two takes at two temperatures. The take Rahul chooses is used as spoken.

### The music

We make it with Google’s Lyria, which answers on the connected account (tried 01-01-2027, about $0.10 a track):

```
cd video && node scripts/music.mjs scripts/music-<film>.txt public/audio/<film>-music.wav --takes 2
```

The brief gives the length, the beats a minute, the instruments and the second where each part turns; `scripts/music-trial.txt` is one that worked. Each film gets its own music, never another film’s. Write the brief from the film’s finished timing, play Rahul the takes, cut the silence off the start, then `scripts/mix.mjs`. Sound files stay out of git. Lyria marks every track inaudibly as made by AI (SynthID).

## Arthametic

Rahul: "The arthametic films have to be different in visual language from arthaganit, so we need to develop a new one based on the arthametic visual language." One film for each of its four ways in, or for a calculator that is ours alone: buying or borrowing; salary and income tax; investing and retirement; running a business.

**ART-LOOK makes the language and the first film together**, since a language nobody has used in a film is only a mood board. It takes nothing from `video/src/dots/`: no red dot, no flat full-colour grounds, no cutaway buildings.

What arthametic.com looks like (seen 01-01-2027 at 1440 and 390 px), as a place to start and not a limit:

- A cool, near-white page with a faint wash from lilac to mint; large, tight Inter, near-black over grey: “The answer first. / Then the working.”
- White rounded cards stacked like sheets at a slight tilt, with soft shadows. Black pill buttons. Emerald is the one accent.
- The working set out as a sum, one line under another, with ×, − and = at the left. One bar split in two: the loan in black, its interest in green.
- Small, glossy, dark icons like those of a phone’s apps (a signpost, a house, a briefcase, the sun). Deep gradient cards in green, black and violet.
- The mark: an A with two green crossbars.

Its code is not in this repository. The film needs only the live site; putting it on Arthametic’s own pages needs its repository, which Rahul names then.
