# Learning design — The Zoom Trap

This document is the design rationale, not dev notes. The build decisions all
serve one contract:

> **The learner must earn every symbol in θ_min ≈ 1.22 λ/D before the formula
> is ever written down.**

By the time the equation appears, it should read as a *label for a machine the
learner has already built and calibrated* — not as new information. The same
principle drove the companion piece on Bayesian testing (guess → build → sort →
divide → break → name → transfer); this lesson is that pedagogy pointed at
optics, with a telescope in place of a population of dots.

A second contract was added in the July 2026 redesign, after playtesting the
first version:

> **The learner must never feel they are executing someone else's experiment.**
> Every value in the lab is chosen by them; every analysis tool is *earned by
> their own data* before it appears.

## Why the lesson opens on the plaque, not on stars

The first version opened on an abstract star pair ("one star or two?"). It was
correct and it was cold: the learner was asked to care about a physicist's
distillation before feeling the problem it distills. The redesign opens with a
concrete, itchy failure: *there are four lines of writing on the Moon — read
them.* The learner gets a real zoom dial spanning seven orders of magnitude
and full exposure control, aimed dead at the Apollo 11 site, and the words
never come. Craters keep resolving on the way down until — at a definite,
physical floor — all new detail dissolves. Ten million × zoom, and mush.

The blur is not staged: the Moon scene is rendered sharp and then passed
through the exact optical transfer function of the telescope's circular
aperture (the Fourier twin of the Airy pattern — see README), so the floor the
learner hits is the actual diffraction limit of a 0.6 m telescope. The plaque
subtends ~123 µas; the cold-open scope's blur is ~1,900× wider. The trap is
real.

Only after the failure is felt does the lesson distill: *every detail that
drowned — crater, lander, letter — is points of light packed close.* Two
stars are then introduced as the **simplest possible fine print**, not as an
arbitrary starting object. Re-aiming the telescope is an explicit act (a
button, not an ambush) so the instrument never changes what it is pointed at
without the learner's hand on it.

## Why the angle gets its own beat

"Bigger opening = sharper" is where most explanations stop, and it leaves the
learner with a property of *telescopes*. Beat 4 breaks that: the same aperture
that just resolved the pair fails when the stars drift closer. Resolution is
re-experienced as a **threshold angle** — a property of the *situation*. The
arcsecond readout is introduced here as an instrument overlay, in the θ gold
that will follow the quantity to the end of the piece. Wavelength is
deliberately absent from this beat; one idea per realization.

## Why λ arrives as a contradiction

After Act I, "bigger is better" is the learner's proudest belief. Beat 5
weaponizes it: a 100 m radio dish — fifty times wider than a 2 m optical
scope — shows *one blob* where the small scope shows two stars. The learner
sits with the contradiction before being handed the missing dial. Sweeping
wavelength then resolves it kinesthetically: the pair drowns as λ grows into
the radio, at honest spectral colors inside 400–700 nm and a labeled
false-color treatment beyond.

## Why the lab is free — and why the tools are earned

The first version ran the lab as a protocol: it set every aperture and
wavelength, told the learner when to flip the axis, and offered a single
collapse button. Learners could smell the scripting — an experiment with the
answer designed in. The redesign inverts control:

- **The learner chooses everything.** Opening, color, and angle are all live.
  The only instruction is a question: *what sets the threshold?* "Record this
  threshold" captures whatever configuration they judged to be at the edge.
- **The plot teaches before the first point.** The instrument's current
  setting rides on the plot as a hollow, dashed **ghost dot** with droplines
  to both axes. Widen the opening and watch yourself slide along D; pull the
  stars together and watch yourself sink toward the threshold. The mapping
  from dials to graph is visible *before* any data exists, instead of being
  reverse-engineered from six points. This costs nothing in honesty: the
  ghost is the learner's own live setting — never data, never a prediction —
  and recording simply pins it.
- **Analysis tools are earned, not given.** The plot starts with one axis, D.
  When the learner's own data has three points across three distinct
  apertures, a **1/D** axis appears (with a one-time shimmer — a tool being
  forged). When they have visited 1/D and recorded at two or more colors, the
  **λ/D** axis appears. The nudges are one-line, ambient, and never
  imperative: "your points curve — a new axis just appeared on the plot."
- **The data is never touched.** Points land exactly where recorded; the fit
  is a plain least-squares through the origin; a sloppy lab yields a sloppy
  line. Any point can be tapped to *retake* it — the point comes off the
  board and the instrument returns to exactly that configuration. If the fit
  is loose, the only guidance is: "scatter is honest science — retake any
  point you doubt."

The collapse is still the emotional peak — every opening, every color, one
straight line — but now the learner pressed the button because *their own
curve demanded it*, and the slope of that line (typically 1.1–1.3, depending
on how they judged "barely") is genuinely their measurement of 1.22.

## Why the ending answers the beginning

Beat 9 assembles the formula from the three pigments the learner has been
gripping all night — each term a one-line receipt for the experiment that
earned it, the constant captioned with *their* number. The Rayleigh criterion
is named in a single closing line: they have been applying it all along.

Then the debt from the opening is paid. The plaque returns in the eyepiece,
and the opening slider now runs from 10 m to 300 km. The learner's own
formula, run backwards (D ≈ their-constant × 550 nm ÷ 3 µas ≈ ~46 km), says
where the letters must appear — and the honest renderer delivers them there.
Keck gives fog; the ELT gives fog; somewhere past the width of a city, HERE
MEN FROM THE PLANET EARTH swims out of the blur. The lesson's opening question
("read them") is answered with the learner's own physics, and the Event
Horizon Telescope gets exactly one line, riding on that result.

The three predict-then-check challenges of the first version were cut. The
capstone *is* the transfer test, and the information load at the end — which
playtesting flagged as the piece's biggest failure — needed the room.

## Why the copy went silent

The first version averaged ~3 sentences per beat plus captions and panels.
The redesign holds a hard budget: **one line on screen per beat** — the
question until it is answered, then the realization, never both. Instruction
moved into the instrument itself (the "just barely resolved" rule is a caption
on the measuring strip; the new handle announces itself with a pulse, not a
paragraph). Roughly 70% of the text was deleted. The interaction was always
supposed to carry the teaching; now nothing competes with it.

## One screen at a time

The final structural pass. The two-column layout (sticky instrument beside a
scrolling story) taught well in theory and split attention in practice:
watchers' eyes commuted between the instruction (top-left), the machine
(left), and the payoff line (somewhere in the right column), and progress
lived in an invisible place — you scrolled to discover whether anything new
had unlocked. Learners reported going blank on "what now?"

The lesson is now a **single path of thirteen screens**. Each screen holds
exactly one idea, one interactive thing, and one door out:

- **Fixed places for everything.** Topbar: where you are (four act dots) and
  what you know (the law card). Middle: the one line of story and the one
  machine. Bottom: the way through — back, count, continue. Nothing ever
  appears anywhere else, so the eyes stop hunting.
- **The move is glued to the machine.** The one imperative ("crank the zoom
  to ten million") sits directly on top of the instrument it refers to, and
  turns into the green ✓ of the discovery the moment it lands.
- **The door is the gate.** "Continue" stays dim until the screen's work is
  done, then lights up and pulses. The learner always knows both what to do
  and when they have done it. Doors that re-aim the telescope say so in
  their label ("reduce it to two stars →", "hand me that dial →", "open the
  lab →") — walking through is the act.
- **Scroll no longer carries meaning — or exists.** Every unlock that used
  to hide below the fold is now the next screen, and every screen fits one
  viewport whole: the story stands on the left, the machine on the right,
  and short displays trade ornament (a smaller eyepiece, a smaller plate)
  for room instead of asking for a scrollbar. The e2e suite asserts zero
  overflow on every screen at both 1440×940 and 1366×768; on unusual
  aspect ratios the step scrolls gracefully from the top rather than
  clipping anything out of reach. Back is always available; nothing
  resets.

The story survives intact — same beats, same lines, same acts — but the
pacing is explicit instead of inferred. Spoon-feeding the *navigation* is
what frees the learner to spend their thinking on the *physics*.

## The visibility pass

A third pass, after watching first-time visitors: the interactions taught
well, but only for learners who finished — and only readers discovered the
interactions. Four changes, all visual, none adding a paragraph:

- **The law card.** The lesson's takeaway used to exist only at the end;
  leave early and you left with nothing. Now the guide pins "the law so far"
  — one equation line that upgrades the instant each piece is earned:
  `zoom ≠ detail` → `θ_min = ?` → `θ_min ≈ ? / opening` →
  `θ_min ≈ ? × color / opening` → `θ_min ≈ ? × λ / D` → the learner's own
  measured constant → *Rayleigh criterion*. Words become symbols exactly when
  the lab does, so nothing is ever written that hasn't been earned — but at
  any moment, whatever HAS been earned is on screen. Whoever closes the tab
  mid-lesson still walks away with the law as far as they took it.
- **Wins land where the hands are.** Realizations turn in the story column,
  which is often out of view while the learner is gripping a dial. Now the
  guide — always beside the instrument — flashes a green ✓ line for ~2.5 s
  the moment a discovery lands ("wider opening — the blob split"), then
  returns to the next move.
- **The trap in numbers.** At ×10⁷ the eyepiece shows honest mush, but mush
  can read as "broken". Three chips under the Moon now stage the
  confrontation: **zoom ×9.6 million** (spinning), **smallest detail ≈ 430 m
  — at any zoom** (frozen; it is θ_min at the Moon's distance), **the
  letters: 16 mm**. The learner watches one number soar while the number
  that matters never moves.
- **Every control shows its handle.** The direct-manipulation surfaces were
  discoverable only through the guide's words. Now the objective ring and
  filter disc wear pulsing chevrons pointing along their drag axis, the
  readout chips carry a chevron grip and a thin value track along their
  foot (a dial's anatomy, at chip scale), the θ readout does the same, and
  the star pair gets a stretching double-arrow on first encounter. On small
  screens the sky strip is no longer hidden — it is the θ control — and the
  guide's imperatives name the pigment ("drag anything glowing blue"), which
  is true on every surface, plate or chip.

## The never-stuck pass

A fourth pass, after watching a learner stall: every idea taught, but at
three moments the lesson trusted the learner to already know what it had
never shown — where the door is, how a dial moves, and when tinkering is
*enough*. Six changes, aimed at the drop-out points:

- **The door calls.** Each screen's continue button already lights when the
  work is done; now, after that screen's reading-beat (3 s on the intro,
  longer where there is more to read), it blinks until pressed. Nobody
  finishes a screen and then sits in front of an unlit exit.
- **New dials demo themselves.** The first time any slider or scrub chip
  appears, it plays a short pantomime — a ghost thumb sliding back and
  forth, or the chip itself wiggling sideways — without changing its value.
  The gesture is shown, never the effect: discovering what the dial *does*
  stays the learner's job.
- **A goal gauge rides the move line.** "Till when do I tinker?" is now
  answered by a small bar filling toward the threshold (the trap's crank,
  the opening's widening) or one dot per sub-move (merge · split; past-red ·
  melt). The lab already had its counters; now every tinkering screen shows
  its own finish line.
- **The law flies to its card.** The topbar law card upgraded out of sight —
  top-right, far from the hands. Now each earned piece spawns as a glowing
  copy at the move line and flies up into the card, which only then pops to
  its new stage. The eye is towed along the path from action to takeaway.
- **The judgment screen can rescue itself.** The meter grew direction
  chevrons that ride the needle and point toward the target zone, and the
  gold zone fills like a progress bar during the 1.3 s hold. If the learner
  thrashes for 12 s without touching gold, every grabbable dial glints again
  and the move line switches to the recovery line ("every glowing dial moves
  the needle"). The move line also narrates the whole arc: it names both
  ways to move the pair while approaching ("drag the needle or a star"),
  flips to "in the gold — hold it steady…" with a gold hold-bar the instant
  the needle lands in the zone, and — once held — settles into a persistent
  door-pointing line ("you found the edge — now press 'open the lab →'").
  The realization turns far-left in the story column and the door lights
  far-right; this line is the bridge between them, glued to the hands, so
  the "you did it → go here" is never lost. (The door on this screen also
  starts calling almost at once — a 1.4 s reading-beat, not the usual 4 s —
  since the success needs no re-reading.)
- **The lab briefs, helps, and refuses duplicates.** Entering the lab now
  opens a one-time briefing — the why ("is the edge a law — or luck?"), the
  loop in pictures, and the exact first move — reopenable any time from a
  `?` button in the topbar, which on every other screen shows that screen's
  one move. And the record button refuses a second point at an untouched
  machine setting ("✓ plotted — now change D"), which makes the
  same-point-forever loop structurally impossible.
- **Nothing looks draggable unless it is.** Watching a learner tug at the
  edge meter's needle — it reads as a playhead — settled the rule: honor the
  felt affordance or remove it. So the needle now truly scrubs θ once the
  angle is in the learner's hands; the whole sky strip (not just the 30 px
  star row) is the star-drag handle, so the stretch hint never sits on dead
  ground; and the topbar's current-act dot holds a steady halo instead of
  blinking, because it is a marker, not a button.
- **The lab coach leads the first points by the hand.** The recipe strip
  and the free question tell the learner *what* the loop is; the coach tells
  them *which control to touch right now*. It is a single always-on banner
  above the plot with a numbered badge, a plain instruction, and an arrow
  pointing at a matching breathing halo on the one control it names — and it
  walks the exact protocol a learner otherwise reverse-engineers by trial:
  nudge **θ** into the gold zone → **record** → change **D** for a new
  opening → θ → record (three openings) → change **λ** once → θ → record
  (three colors). Each state is derived, not scripted (`atEdge`,
  `machineMoved`, `vary`, `distinctD/L`), so it survives any order the
  learner improvises, and it retires the moment the plot's own axis tools
  (1/D, λ/D) take over at collapse. The banner and its halo share the
  control's pigment (θ gold, D blue, λ coral), so "read this → touch that"
  is one glance.

## The pigment grammar

Load-bearing, fixed for the whole piece, inherited from the "By Hand" system:

| Quantity | Hue | Why |
|---|---|---|
| θ — angle | gold `#F5CE4E` | the measured number; gold already means "your number" in the companion piece |
| λ — wavelength | coral `#EE6C4D` | the villain hue — long wavelength is what blurs the giant dish |
| D — aperture | blue `#2F6BE4` | the action color — the one lever that actually works |

Every appearance of a quantity — its control, its readout, its plot axis, its
letter in the final formula — wears its pigment. In the free lab, recorded
points wear the *true spectral color* of the wavelength they were measured at.

## The instrument

The telescope is drawn as an engraved instrument plate (FIG. 1) — a long
refractor on an equatorial mount in hairline strokes and hatching — and its
parts are the physics: the objective widens with D, the receiver disc takes
the color of λ, the collar slides with zoom, the detector glows with exposure.

Since the July 2026 controls revision, the moving parts **are the controls**.
There is no slider stack; the learner grabs the thing itself:

- drag the blue objective ring taller and the opening widens;
- slide the receiver disc along the spectrum to change λ;
- grab a star — on the sky strip it sticks to the pointer; inside the
  eyepiece, pulling apart or pushing together changes the true angle;
- pull the knurled collar to zoom, the detector for exposure.

Scrubbing uses pointer capture with distance→value gearing, so a 30 px part
spans a 200× log range with usable precision. A row of pigmented **readout
chips** under the plate shows every live value; each chip scrubs too, and
carries a hidden native range input so keyboard arrows and screen readers
drive the same physics (on small screens, where the plate is hidden, the
chips are the controls). The interaction is the lesson's grammar made
physical: "I widened the *opening*," never "I moved slider 2." The one
exception is deliberate — the Moon cold open keeps a plain zoom slider,
because the first interaction of the piece must be impossible to miss.

## Honesty constraints

The learner's measurements are only meaningful if the simulation can't lie:

- one optics model feeds everything: the stars are summed Airy patterns; the
  Moon and plaque are sharp scenes multiplied by the *analytic circular-
  aperture OTF* in Fourier space — mathematically the same convolution, and
  `scripts/check-physics.mjs` verifies the two routes agree to < 5×10⁻⁴;
- recorded points are plotted exactly as recorded; the fit is a plain
  least-squares through the origin;
- the "noise floor" that defines *barely* is real rendered noise, not a
  hidden snap-to-1.22 (see README for the calibration numbers);
- every real-world figure quoted is checked numerically in
  `scripts/check-physics.mjs`, and the full learner arc — trap, discoveries,
  free lab, earned axes, retake, collapse, capstone — is driven end-to-end in
  a real browser by `scripts/verify-e2e.mjs`; the direct-manipulation
  surfaces (objective ring, stars, eyepiece, filter disc, chips) are
  exercised with real pointer drags by `scripts/verify-drag.mjs`.
