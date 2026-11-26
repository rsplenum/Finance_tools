# FILM1d's demos: the outside review Rahul passed on (26-11-2026)

Rahul had someone review FILM1d's three demos (video-studio PR #19) and sent two PDFs of their notes with his own words; the ledger's F-2 (`docs/REVIEW-LEDGER.md`, "Films") takes each point. Rahul: "I don't agree with shortening the duration though other points appear valid." The notes are kept word for word below, as a record; the figures in them are the reviewer's reading of the film, so every figure on film still comes from the map.

## 1. "The pace, the transitions, blur, focus etc."

When you try to describe slick product-video motion to Claude, vague words like "make it
smoother" or "better transitions" usually just make it slow down a generic scroll or zoom. What
you're actually noticing in flagship demos (like Antigravity) are specific motion-design
mechanics with exact technical names.

1. Three Card Transitions to Replace the Vertical Strip
Scroll
Instead of scrolling down a long webpage in your "Ways that work" video (where Repay over
longer, Bring your own money, and Some of both get sliced at the top and bottom edges), tell
Claude to detach those three cards from the page flow and animate them as standalone
floating cards using one of these three named patterns:
1. Depth Carousel ("Cover-Flow" with Rack Focus) — Best for portrait mobile
○ Keep the hero ₹9.11 lakh page softly blurred and dimmed in the background
(blur(6px), opacity: 0.35).
○ Slide the three option cards horizontally across the center: the active card sits at
scale(1.0), sharp, with a soft elevation shadow; the previous and next cards peek in
from the left/right edges at scale(0.88), opacity: 0.45, blur(2px).
○ Why it works: The viewer immediately sees "there are multiple options to swipe
through" without losing context or clipping text.
2. Z-Depth Stacked Deck ("Wallet Fan") — Best for punchy rhythm
○ Card 1 (Repay over longer) springs up from the bottom into center stage.
○ When Card 2 (Bring your own money) enters, Card 1 doesn't vanish—it recedes
behind it (translateY(-24px), scale(0.93), opacity: 0.55, blur(1.5px)). Card 3 (Some
of both) stacks on top the same way.
○ When you pick Repay over longer, that card snaps back to the front while the other
two fan away (opacity: 0, scale(0.9)).
3. Rack-Focus Spotlight (Macro -> Micro) — Best for comparing numbers side-by-side
○ Zoom out onto a clean canvas showing all 3 option cards stacked compactly at
once (zero scrolling).
○ Highlight one card at a time by lifting it (scale(1.05), crisp shadow) while dimming
and blurring the other two (opacity: 0.3, blur(3px)).

2. The Vocabulary Cheat Sheet: What You Feel vs.
What to Tell Claude
Claude knows CSS, GSAP, Framer Motion, and Remotion physics deeply—you just need the
exact keywords that trigger good defaults instead of robotic linear motion:
What you feel is missing
The exact term to tell Claude Concrete parameters Claude
understands
Snappy, weighted pace (not Expo-out / Spring easing +
Transition in 350–500ms using
sluggish drift)
Fast move, calm hold
cubic-bezier(0.16, 1, 0.3, 1) or
spring (stiffness: 180, damping:
24); hold still 1.8–2.5s so eyes
can read
Focus without zooming
Rack focus (Depth of Field) + Keep the camera still; dim

What you feel is missing

The exact term to tell Claude

Concrete parameters Claude
understands
everywhere
Row spotlight
inactive rows to opacity: 0.3
and highlight the active row (5
years -> 8 years, ₹6,72,327)
with a soft pill background
Alive during long holds (fixing Staggered row reveal or
Cascade rows in with 60ms
the 12s freeze on Card 1)
Sequential focus pull
stagger, or shift a subtle
highlight band down line-by-line
synced to each caption
Slick speed during fast
Subtle blur-through / Motion Brief blur(4px) peaking at the
transitions
blur
midpoint of a 300ms card swap,
snapping back to blur(0px) on
settle (never leave blur on
readable text)
Satisfying "answer changed" Number ticker / Odometer roll Animate ₹9.11 lakh -> ₹12.26
payoff
+ Progress bar spring
lakh and 1.00 -> 1.36 over
600ms while the bar morphs
from red to navy/gold and an
outer pastel glow pulses
behind the card
Real tap feel (not teleporting Tactile press
Cursor/tap ripple lands on Use
clicks)
micro-interaction
this -> button presses down
(scale(0.96) for 120ms) ->
springs back -> triggers
transition

3. Copy-Paste Prompt You Can Give Claude Right Now
Paste this directly into Claude (adjust the chosen pattern in step 2 if you prefer the Stacked
Deck or Spotlight over the Carousel):
Upgrade the motion choreography, pacing, and transitions of the "Ways
that work" walkthrough video. Do NOT do a flat vertical scroll down a
long strip or generic linear zooms. Follow these exact animation
rules:

1. STAGE & LIGHTING
- Float the mobile UI inside a rounded card (border-radius: 20px,
subtle elevation shadow) centered on a soft #F8F9FA canvas with ~8%
outer margin.
- Put the rainbow gradient glow strictly BEHIND the floating card
(z-index behind, blur 40px). Keep it off (opacity 0) during normal
viewing; only bloom it for 1.5s when "Use this" triggers the
recalculation.

2. CARD TRANSITIONS FOR "WAYS THAT WORK" (Replace vertical scrolling)
- Instead of scrolling down a vertical strip, detach the 3 option
cards ("Repay over longer", "Bring your own money", "Some of both")

into a Horizontal Depth Carousel (Cover-Flow) floating over a dimmed,
blurred background (backdrop blur 6px, opacity 0.35).
- Active center card: scale(1), opacity(1), blur(0), sharp shadow.
- Adjacent peeking cards on left/right: scale(0.88), opacity(0.45),
blur(2px).
- Transition between cards in 450ms using a snappy spring / expo-out
curve: cubic-bezier(0.16, 1, 0.3, 1). Add a brief 3px directional blur
only at the midpoint of the slide, snapping razor-sharp on landing.

3. FOCUS & MICRO-ANIMATIONS (Fix static holds)
- Never leave a dense card frozen for more than 2.5 seconds.
- On the "Repay over longer" card, use a sequential row spotlight
synced to the beats: gently dim non-active rows (opacity 0.35) while
highlighting the active line ("5 years -> 8 years", then "₹6,72,327",
then "7 years 10 months") with a subtle tint pill.

4. TACTILE CLICK & PAYOFF MORPH
- Pause 300ms on the "Use this" button, show a circular tap ripple +
button press (scale 0.96 for 120ms, spring back to 1.0).
- Dismiss the carousel cards (scale 0.92, opacity 0, 300ms), clear the
background blur, and smoothly reveal the hero summary card while the
outer rainbow glow pulses behind the frame.
- Animate the payoff numbers smoothly over 600ms (₹9.11 lakh -> ₹12.26
lakh, DSCR 1.24 -> 1.60, Lowest year 1.00 -> 1.36) while the progress
bar transitions from red to navy/gold.
- Fade the outer glow off and hold completely still for 3 seconds on
the final passing state.

5. PACING RULE
- Fast, decisive transitions (300–500ms, expo-out easing, zero linear
drift) followed by clean, readable holds (1.8–3.0s). Cut total runtime
to ~18–22 seconds.
What stack is Claude using to build and render these videos (e.g., Remotion, Playwright
recording an HTML/CSS page, or Framer Motion)? Knowing that lets us tailor the exact code
hooks—like Remotion's spring() config or Playwright's CSS keyframes—so Claude nails it on
the first render.

## 2. "Similarly for opening and closing"

TL;DR: Great openings and closings are not "intro animations" or "outro slides"—they are
attention handoffs. A strong opening puts the viewer inside the problem on frame 1 (using a
Cold Open Zoom-Out, Card Landing, or Masked Text Unmask in under 0.6 seconds), while a
strong closing locks the final proof into memory and chooses one of two exits depending on
where the video lives: a Calm Settle + Invisible Loop for silent website embeds, or a Frosted
Proof Lockup for standalone social videos.

First-Principles Mechanics: What Openings and
Closings Actually Do
It is easy to make an opening fancy (flying logos, glowing particles, 3-second fade-ins) and hard
to make it simple. From first principles, every opening and closing only has to solve two small
problems of human perception:
1. The Opening is an Orientation Handshake (0.0s – 1.0s). On frame 1, the viewer's eye
asks two instant questions: "Where do I look?" and "Why should I care?" Any blank
screen, fade-from-black, or logo animation forces the brain to wait with zero reward. Think
of how a great film cold-opens straight inside a tense moment instead of showing a
PowerPoint title slide—or how Stripe and Antigravity open already inside the working
interface, tightly cropped on a single line so your eye has only one place to land.
2. The Closing is a Memory Anchor (Final 2.5s – 4.0s). Motion grabs attention, but
stillness creates memory. If a video cuts away or loops half a second after the final
number changes, the brain never finishes registering the payoff. Think of the difference
between a store display case (which resets quietly so the next passerby sees the same
clean starting state) and a print ad (which ends on one unmistakable brand mark right
next to the proof).
Those two real-world jobs split your closing strategy cleanly in half: website autoplay loops
should feel invisible when they restart, while standalone videos (YouTube Shorts, LinkedIn,
WhatsApp) need a crisp brand stamp before they stop.

4 Opening Effects (With Exact Motion Names for
Claude)
Instead of fading in from white or spinning a logo, tell Claude to use one of these four concrete
openings:
● 1. Macro-to-Context Pullback ("Cold Open Zoom-Out") — Closest to Antigravity
○ How it looks: Frame 1 starts already sharp and tightly zoomed (scale(1.32)) onto
the single hook—for example, the red ₹9.11 lakh deficit bar. Hold still for 400ms so
the number lands, then smoothly pull back to scale(1.0) over 550ms
(cubic-bezier(0.16, 1, 0.3, 1)) to reveal the full floating card on the #F8F9FA canvas.
○ Why it works: Zero wasted frames, immediate curiosity ("why is it red?"), and
natural cause-to-context camera grammar.
● 2. Elevation Rise + Focus Snap ("Card Landing") — Cleanest for UI walkthroughs
○ How it looks: Start on the calm #F8F9FA background. The floating rounded UI
card rises just 24px upward (translateY(24px) -> 0, scale(0.97) -> 1.0, opacity: 0 ->
1, blur(4px) -> 0) over 450ms while its soft drop shadow blooms underneath it.
○ Why it works: It mimics placing a crisp document cleanly onto a desk—weighted

and physical, never floaty or cartoonish.
● 3. Masked Baseline Reveal ("Editorial Unmask") — Best if you open with a 1-line hook
○ How it looks: Put a short headline (4–6 words max, e.g., "Loan rejected on
DSCR?") inside an invisible clipping box (overflow: hidden) and slide it straight up
out of the baseline (translateY(110%) -> 0) over 380ms with expo-out easing. Hold
900ms, then slide it upward out of frame as the floating UI card rises into its place.
○ Why it works: Sliding out of an invisible floor looks like editorial typography (Apple
/ Linear) rather than a generic slide-deck fade.
● 4. In-Media-Res Trigger ("Already Moving") — Best for ruthless 12–15s retention
○ How it looks: No entrance animation at all. Frame 1 opens with the UI already
settled on stage and the very first micro-action happening within 200ms—like the
last digit finishing a calculation or a tap ripple landing immediately on Simple or
Repay over longer.
○ Why it works: Eliminates "intro drag" completely; viewers feel pulled into an active
session.

4 Closing Effects (Matched to Where the Video Plays)
Choose based on whether the video is looping on a webpage or stopping on a feed:
● 1. Calm Settle + Halo Decay — Essential before ANY closing
○ How it looks: Right after the final metric settles (₹12.26 lakh, 1.36 / 1.60), let the
outer rainbow glow behind the card gently decay from opacity: 0.45 -> 0 over
700ms, leaving the crisp card resting over a plain neutral shadow in complete
stillness for 2.5–3.0s.
○ Why it works: The fading glow signals "computation complete," and the stillness
gives the viewer time to actually read the winning numbers.
● 2. Match-Cut Loop Reset ("Seamless Loop") — For website autoplay embeds
○ How it looks: After the 2.5s calm hold on the final passing state, gently zoom/pan
back to the exact starting framing of Frame 1 (350ms expo-in-out) while
cross-dissolving the UI state back to the initial ₹9.11 lakh red bar—or swipe the
finished card cleanly out left as Frame 1 glides in from the right.
○ Why it works: No jarring jump-cut when the <video loop> restarts; the card feels
like a living widget rather than a repeating clip.
● 3. Document Lift ("Artifact Payoff") — Tailor-made for lender-ready outputs
○ How it looks: From the passing dashboard, recede the app card slightly back
(scale(0.93), opacity: 0.5, blur(3px)) while the crisp generated PDF report sheet
springs smoothly up over center stage (translateY(32px) -> 0, 450ms). Hold 2.0s on
the clean sheet with a quiet brand URL tucked neatly underneath the paper edge.
○ Why it works: Ends on the tangible thing a borrower or banker actually walks away
with—a real document, not just a dashboard number.
● 4. Frosted Proof Lockup ("Glass End-Slate") — For YouTube Shorts / LinkedIn /
WhatsApp
○ How it looks: Do not cut to a solid black or solid navy screen. Keep the final
passing UI card visible underneath, softly frost it (blur(8px), opacity: 0.28,
scale(0.96) over 400ms), and unmask your wordmark + 1 short line + URL in the
center (translateY(16px) -> 0, 350ms). Hold 2.0s.
○ Why it works: Keeping the winning UI faintly visible behind frosted glass ties your

brand name directly to the proof on screen.

Common AI-Video Traps vs. Clean Defaults
When Claude writes animation code without guardrails, it often falls back to dated defaults. Here
is what to ban and what to ask for instead:
Default Claude often generates Why it feels amateur
Exact rule to give Claude
instead
Fade in from black / white (0 -> First frame thumbnail looks
Frame 1 must be 100%
1s)
blank/dead
readable (zero blank frames)
Elastic / bouncy easing
Feels toy-like for financial tools Critically damped spring or
(bounce, high overshoot)
cubic-bezier(0.16, 1, 0.3, 1)
(zero wobble)
Full-screen black outro with
Feels like a separate ad glued Frosted Proof Lockup over
centered logo
onto the end
the final UI, or Calm Settle loop
Cutting away 0.5s after the final Viewer can't read the final
Mandatory 2.5–3.0s dead-still
animation
numbers
hold on the final state

Copy-Paste Prompt Snippet for Claude (Opening &
Closing Block)
You can append this directly to the transition prompt from earlier—just keep either Option A or
Option B under CLOSING:
OPENING & CLOSING CHOREOGRAPHY:

OPENING (0.0s – 1.0s) — Cold Open Zoom-Out (No Logo Intro, No Blank
Frames):
- Frame 1 must open immediately sharp and readable on the hook state
(e.g., red ₹9.11 lakh hero card), pre-zoomed to scale(1.30) centered
on the key metric. Zero fade-from-black, zero logo splash.
- Hold still for 400ms so the eye locks onto the problem, then
smoothly pull back to scale(1.0) over 550ms using cubic-bezier(0.16,
1, 0.3, 1) to reveal the full floating rounded card on the #F8F9FA
canvas.

CLOSING — Choose ONE mode below:

[MODE A: FOR SILENT WEBSITE AUTOPLAY EMBED]
- After the final passing numbers finish rolling, fade the outer
rainbow glow behind the card from opacity 0.45 to 0 over 700ms so the
card settles onto a calm neutral shadow.
- Hold completely still for 2.8 seconds so the viewer can read the
passing verdict effortlessly.
- Seamless Loop Reset (final 450ms): smoothly zoom back into Frame 1's
exact scale(1.30) crop while cross-fading the card state back to the
initial problem state over the last 300ms so the video loops invisibly
with no hard cut.

[MODE B: FOR STANDALONE SOCIAL / SHORTS VIDEO]
- After the final passing numbers finish rolling, fade the outer
rainbow glow to 0 over 600ms and hold completely still for 2.2
seconds.
- Frosted Proof Lockup (400ms): keep the passing UI visible
underneath, gently recede and frost it (scale 0.96, opacity 0.28, blur
8px), and reveal the brand wordmark + 1-line tagline + URL using a
masked baseline unmask (translateY 100% -> 0% inside overflow:hidden,
350ms, expo-out). Do NOT cut to a blank black/navy screen.
- Hold the end lockup still for 2.0 seconds before ending.
If you want to keep both versions (a 15-second silent loop for your homepage cards and a
slightly longer version with the frosted brand lockup for sharing), would you like a matching
timing blueprint that lets Claude export both cuts cleanly from the same scene file?
