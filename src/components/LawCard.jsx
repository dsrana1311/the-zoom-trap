/* ==========================================================================
   The law so far — the lesson's takeaway, always on screen.
   One equation line pinned in the guide. It starts as a question mark and
   upgrades the moment each piece is EARNED, in the learner's own pigments:

     0  ?                                nothing known yet
     1  zoom (struck out)                zoom is not detail
     2  θ_min = ?                        the floor is an angle
     3  θ_min ≈ ? / opening              the opening shrinks it
     4  θ_min ≈ ? × color / opening      the wave stretches it
     5  θ_min ≈ ? × λ / D                symbols earned; the ? is the hunt
     6  θ_min ≈ (their slope) × λ / D    measured
     7  … · Rayleigh criterion           named

   Words become symbols exactly when the lab does — the naming moment,
   made visible. No stage ever writes more than the learner has earned.
   ========================================================================== */

const Frac = ({ top, bottom }) => (
  <span className="law-frac">
    <span>{top}</span>
    <span className="law-frac-bar" />
    <span>{bottom}</span>
  </span>
)

/* The equation for a given stage — shared by the pinned card and the
   fly-to-card ghost that carries each newly earned piece up from the
   workbench to the topbar (so the upgrade is SEEN leaving the action). */
export function LawEq({ stage, slope }) {
  const m = slope && slope > 0.5 && slope < 2 ? slope.toFixed(2) : null

  if (stage === 0) return <span className="law-unknown">?</span>
  if (stage === 1) {
    return <><span className="law-struck">zoom</span><span className="law-note">≠ detail</span></>
  }
  if (stage === 2) {
    return <><span className="q-theta">θ<sub>min</sub></span><span className="law-op">=</span><span className="law-unknown">?</span></>
  }
  if (stage === 3) {
    return <>
      <span className="q-theta">θ<sub>min</sub></span><span className="law-op">≈</span>
      <Frac top={<span className="law-unknown">?</span>} bottom={<span className="q-aperture">opening</span>} />
    </>
  }
  if (stage === 4) {
    return <>
      <span className="q-theta">θ<sub>min</sub></span><span className="law-op">≈</span>
      <span className="law-unknown">?</span><span className="law-op">×</span>
      <Frac top={<span className="q-lambda">color</span>} bottom={<span className="q-aperture">opening</span>} />
    </>
  }
  return <>
    <span className="q-theta">θ<sub>min</sub></span><span className="law-op">≈</span>
    {stage === 5
      ? <span className="law-unknown law-hunt">?</span>
      : <span className="law-const">{m || '1.22'}</span>}
    <span className="law-op">×</span>
    <Frac top={<span className="q-lambda">λ</span>} bottom={<span className="q-aperture">D</span>} />
  </>
}

export default function LawCard({ stage, slope }) {
  const label = [
    'a law is hiding here',
    'not zoom',
    'the floor is an angle',
    'the opening fights it',
    'the wave feeds it',
    'one number left to catch',
    'measured, by you',
    'the Rayleigh criterion',
  ][stage]

  return (
    <div
      className={`lawcard ${stage === 7 ? 'law-named' : ''}`}
      role="status"
      aria-label={`The law so far: ${label}`}
    >
      <span className="lawcard-eyebrow">the law so far</span>
      {/* key re-mounts the line so each upgrade announces itself */}
      <span className="lawcard-eq numeric" key={stage}><LawEq stage={stage} slope={slope} /></span>
      <span className="lawcard-label" key={`l${stage}`}>{label}</span>
    </div>
  )
}
