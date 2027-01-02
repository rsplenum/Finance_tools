# What our films have taught us

Open this when a draft exists and Rahul likes it, never before (D-UX-469). Rahul, 01-01-2027: "save the lessons but stay free and unshackled, the first draft of every film has to be from … [one] that knows no rules, once we have something we like we critically analyse it for the good bad and ugly and fix them."

Everything here comes from two films: the home film (versions 5 to 9) and the DSCR calculator’s (“The bridge”). Each lesson says what happened, then what we took from it. A lesson that stands in the way of a better film is set aside, in one line. The whole story of each is in `docs/REVIEW-LEDGER.md` under its number.

## The idea

- **Try an idea in pictures that move before building it whole.** Three home films were built to the end before anyone saw whether the idea held; Rahul: "You are weak on narrative and weak on visual art" (UX-125). The cost of being wrong is a rough cut, not a film.
- **Someone in the film wants something.** The same review: the hero had nothing to want, so nothing was at stake. In the DSCR film the truck wants to cross and a year is too low for it, and that held through six reviews.
- **A verdict on the drawing is not a verdict on the language.** Version 7 was "monotonous and lazy in visual design" (UX-124). We left its language and spent two sessions on new worlds, a ball run and a paper puppet; Rahul then asked for version 7 back, drawn in full (UX-126). Ask which of the two a review means before starting again.
- **Each film has its own place, and no place is used twice** (UX-129). The places taken are listed in `docs/rows/FILMS.md`.
- **The order is the viewer’s, not the tool’s.** The bank stood after the bridge and made no sense there; moved before it, as the gate that decides, the same drawing worked (UX-132).
- **The end shows what the user takes away.** The film closes on the real statement, not on the metaphor (UX-130).

## What the eye follows

- **One direction of travel, one unbroken move.** A hard cut threw the truck to the far side and the story broke; the last cut moves left to right from the first second to the last (UX-132, UX-133).
- **A change that matters is seen from close by, and counted.** A pier that rose a little "goes unnoticed" (UX-131).
- **No dead air.** Rahul caught 2.5 seconds in which nothing was said and nothing happened (UX-133). A pause is for a figure worth reading, and something still moves in it.
- **Time to read.** A badge with three words on it needs 2 full seconds (UX-134).
- **One picture at a time.** Two full scenes seen through each other turned to mud; the handover through the red dot was clean (UX-134).
- **Nothing left over.** A cursor’s dot in the water, a factory drawn twice, a ring that cut a plate, a ball that passed over a figure (UX-133, UX-134). Each is small; together they are what "not polished" means. They show only in motion, on sheets of four moments a second.
- **Colours keep their meaning.** “Not given” in the colour of a warning read as a fault; in quiet grey, as “Optional”, it read as what it was (UX-134). Strong colour otherwise: "I don’t like the washed out colors" (UX-125).

## The words and the figures

- **The words on screen are the words being spoken**, at that moment (UX-132). Two different sentences at once, and the viewer loses both.
- **No subtitles, and no button on the picture** (UX-129). For “One thread” Rahul kept the captions and asked that they never cover the cloth (UX-136), so there the camera frames only the clear area above a dark strip (12% of the height in 16:9, 14% in 9:16).
- **Let the film read its own words.** Stills by eye passed a heading cut in half and a caption across a figure (UX-136). `thread-film.mjs --audit` reads every written line 8 times a second and names one under the captions, one cut by the edge, two on top of each other and one with a prop lying over it. Give the next film the same. A prop that lies on rippling cloth must ride the same wave, or the cloth rises through it (the tape measure had a hole).
- **A figure must agree with what stands beside it.** The average said 1.69 and the rows shown made 1.78 (UX-133). A viewer with a calculator finds it, so the film’s figures are added up as they are shown, not only read from the engine.
- **A missing fact is never shown as ₹0**, even when a review asks for it (UX-130).
- **Not touching is not enough; ask for a gap.** Five figures over five bars passed the overlap check and still read as one (UX-137). The audit now asks for 4 px between them and to the seam.
- **A landing that overshoots goes through the table.** The PDF’s pages dipped under it for some frames and looked smudged. Ease to the surface, never past it.

## The voice and the music

- **Count the words before calling a voice slow.** “One thread” felt slow at 2:39; its new voice runs at 211 words a minute, the two approved films at 151 and 157. The silence and the stand-in were slow, not the voice (UX-136).
- **The voice Rahul records is used as spoken.** We once laid a second recording over the name; that is never done (UX-121).
- **Pictures follow the finished sound, never the plan for it.** Every line in the DSCR film lay about 0.4 seconds earlier than its sheet said, so words came late. Measure the file the film carries (UX-134; `docs/GOTCHAS.md`, `sound.mjs`).
- **Music is chosen by ear, and heard.** The first track was chosen from its description and mixed so low that the film felt silent: "The music is very boring" (UX-132). Make two or three, let Rahul choose, and let the music up where nobody speaks.
- **Lyria leaves silence at both ends.** The trial of 01-01-2027 began with 2.5 silent seconds, though its brief asked for the first beat at once. It kept the length, the turn in the middle and the return where they were asked for. `music.mjs` prints the first sound; cut to it.
- **A mix needs its own rise and fall.** Draft 2’s music went through one-pass `loudnorm`, which presses every second to one loudness; Rahul heard it as "flat uniform rhythm" (UX-137). Give the music a fixed gain and draw its loudness by hand from the story: thin under the pull, silence at the tear, warm at the answer. Uneven rests do as much: the longest go after the line that hurts and the line that heals.
- **A heavy sound goes after the word, never on it.** The first heavier tear covered "Twelve fall due." Let Whisper read the finished mix, not only the voice.
- **Listen to where each cut ends.** A voice take can hold a stray half-syllable after a word ("ten EMIs-it"); a scan of each piece’s last 200 ms finds it.

## Working with a review

- **Keep what was liked, by name.** Rahul’s later reviews list what must not move (the voice, the track, two figures). Write that list down first and check it last.
- **An outside review is judged point by point.** Of one, the real statement at the end was taken; the ₹0, a level road, captions and a cut to 68 seconds were refused, each with its reason. Rahul had asked for exactly that: "implement only what you agree with" (UX-130).
- **Every version is kept and numbered** (UX-122; `video/VERSIONS.md`). Version 7 came back because it was still there.

## Where the rest is

How each film is made, the sound’s settings and the shapes: `docs/rows/FILMS.md`. The craft of a frame and a move: skill `film-craft`. Our drawings and the rig: `video/TEMPLATE.md`. Rahul on films before these two: `rahul.md`, its film sections.
