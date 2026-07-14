# The Zoom Trap

An interactive, screen-by-screen lesson on the **Rayleigh criterion** — why a
telescope's sharpness is set by its aperture and the wavelength of light, not
by zoom or brightness. Thirteen screens, one idea and one interaction each;
the "continue" door only lights up once the screen's discovery has been made.
Every screen fits one viewport whole — story on the left, instrument on the
right, nothing to scroll, ever.

It opens with a dare: *Apollo 11 left a steel plaque on the Moon — four lines
of writing. Read them.* The learner gets a ten-million-× zoom and full
exposure control, and the words never come. From that honest failure the
lesson distills the problem to two points of light, hands over the levers one
discovery at a time (opening, angle, wavelength), then opens a **free lab**
where the learner chooses every configuration, records their own resolution
thresholds, and earns the analysis axes (1/D, then λ/D) with their own data —
measuring the constant ≈ 1.2 themselves. Only then is θ_min ≈ 1.22 λ/D
written down, term by term, in colors they have been handling all along.
The finale runs their own formula backwards: a mirror ~47 km wide to read the
plaque from Earth — and the honest renderer proves it, letter by letter.

**Why it exists:** portfolio piece for a Brilliant.org application — a
companion to an earlier interactive lesson on Bayesian medical testing, built
in the same "By Hand" design language (Space Grotesk + Manrope, pigment-coded
quantities), here in a night-observatory theme. See
[LEARNING_DESIGN.md](./LEARNING_DESIGN.md) for the full pedagogical rationale.

**The guidance layer** (so nobody leaves without the law, and nobody goes
blank on "what now?"): fixed places for everything — the topbar holds
progress and a **law card** ("the law so far") that upgrades the moment each
piece is earned: `zoom ≠ detail` → `θ_min = ?` → `θ_min ≈ ?/opening` →
`θ_min ≈ ?×color/opening` → `θ_min ≈ ?×λ/D` → the learner's own constant →
*Rayleigh criterion*. The screen's ONE move sits directly on the instrument
and flips to a green ✓ the moment the discovery lands; the continue button
stays dim until then. Every draggable surface wears a visible handle
(chevrons on the objective ring and filter disc, grips and value tracks on
the readout chips), and the cold open confronts the zoom with numbers: the
zoom chip spins into the millions while the *smallest detail ≈ 430 m — at
any zoom* chip never moves.

## Run it

```bash
npm install
npm run dev             # local dev server
npm run build           # static build in dist/ (GitHub Pages ready, base './')
npm run check:physics   # numerical verification of the optics model
```

No backend, no storage — fully static.

## How the physics is computed (and what's approximated)

- Star images are the incoherent sum of two **true Airy patterns**
  `I(θ) = (2·J1(u)/u)², u = πDθ/λ` (Bessel J1 via the Abramowitz & Stegun
  polynomial approximation, |err| < 1.3×10⁻⁸). No Gaussian stand-ins.
- The Moon/plaque scenes are extended images, so they are blurred in Fourier
  space with the **analytic OTF of a diffraction-limited circular aperture**,
  `MTF(f) = (2/π)(acos ρ − ρ√(1−ρ²))`, `ρ = fλ/D` — mathematically identical
  to convolution with the same Airy PSF. `check-physics.mjs` verifies the two
  routes agree to < 5×10⁻⁴ and that the FFT route puts the first dark ring
  exactly at the Rayleigh radius.
- The intensity cross-section is a 1-D cut through the same model — not a
  separate curve — so the learner's "valley just visible" judgment corresponds
  to real dip depths (26.5% at exactly θ = 1.22 λ/D).
- **Calibration of "just barely resolved":** the cross-section displays
  honest detector noise (σ ≈ 3.5% of peak, re-sampled ~7×/s). Dips shallower
  than ~3σ genuinely disappear into the flicker, so learners' recorded
  thresholds land at ≈ (0.90–1.05) × the Rayleigh separation — i.e. measured
  constants of ≈ 1.10–1.28. Points are plotted exactly as recorded; the fitted
  slope is a plain least-squares line through the origin. Nothing is snapped
  or fudged.
- **The plaque numbers:** at 384,400 km, 1 m subtends 0.537 mas; the plaque
  (22.9 cm) subtends ~123 µas and its lettering ~5 µas. Reading is taken as
  ~3 resolution elements per ~16 mm letter → θ_needed ≈ 2.95 µas → D ≈ 47 km
  at 550 nm. The capstone's D slider renders this honestly: the text becomes
  legible in the eyepiece just where the learner's formula says it must.
- One display-only concession: when a star's whole diffraction core is smaller
  than a screen pixel (a pair viewed at very wide field), the drawn core is
  floored at ~1.6 px so the star remains visible.
  This can never activate near a resolution threshold, so it cannot affect
  any measurement or merge/split behavior. The Moon scene itself is stylized
  (procedural maria/craters), but its *blurring* is exact physics — and the
  cold-open telescope is assumed optically perfect with no atmosphere, which
  only makes the trap harder to escape.
- All quoted real numbers (100 m dish at 21 cm ⇒ ≈ 528″; EHT-class aperture
  1.22 × 1.3 mm / 40 µas ≈ 8,200 km; plaque geometry above) are verified in
  `scripts/check-physics.mjs`.

## Verification

- `npm run check:physics` — Bessel/Airy fundamentals, MTF↔Airy consistency,
  every real-world figure, the valley-depth calibration, and a simulated
  free-roaming learner whose fit must land near 1.22.
- `node scripts/verify-e2e.mjs` (with `vite preview` up) — walks the stepper
  door by door in headless Edge: falls into the trap at ×10⁷ zoom, splits the
  pair, earns angle and wavelength, runs the free lab (11 self-chosen
  thresholds), earns and uses both axes, retakes a point, reads the measured
  constant (asserted ∈ 1.05–1.35), names the law, and reads the plaque at
  300 km — with zero console errors. Also asserts the continue door stays
  shut until each screen's work is done, the smallest-detail chip never moves
  with zoom, the live ghost point rides the plot, the law card upgrades
  stage by stage to the named Rayleigh criterion, and **no screen ever
  overflows its viewport** (run with `VIEWPORT=1366x768` to check the
  short-laptop tier as well).
- `node scripts/verify-drag.mjs` (with `vite preview` up) — real pointer
  drags on every direct-manipulation surface: the objective ring (D), the
  sky-strip stars and the eyepiece (θ), a readout chip, and the filter
  disc (λ), each verified to move its quantity.

## Stack

Vite + React, plain CSS custom properties (no Tailwind), Canvas for the
diffraction rendering (plus a hand-rolled 2-D FFT for the extended-scene
blur), hand-rolled SVG for the engraved telescope plate and the lab plots.
Lab data lives in component state only.
