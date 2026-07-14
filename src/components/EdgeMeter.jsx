/* ==========================================================================
   The edge meter — the lesson's main visual guide.
   A needle shows where the pair sits relative to the resolution edge:
   merged (one blob) · the edge (just barely two) · resolved (two, clean).
   Pass `target` and that zone pulses: "get the needle here" with no words.
   Pass `onScrub` and the needle is a real playhead: it sticks to the
   pointer (the meter looks draggable, so it must BE draggable).
   ========================================================================== */
import { trackPointer } from '../lib/scrub'

const LO = 0.3, HI = 4 // ratio = sep / θ_min, log-mapped across the track

const pos = (r) => {
  const t = Math.log(Math.max(r, 1e-6) / LO) / Math.log(HI / LO)
  return Math.max(0.02, Math.min(0.98, t))
}

const GLYPHS = {
  merged: (
    <svg viewBox="0 0 24 12" aria-hidden="true">
      <circle cx="12" cy="6" r="4.6" fill="currentColor" />
    </svg>
  ),
  edge: (
    <svg viewBox="0 0 24 12" aria-hidden="true">
      <circle cx="8.5" cy="6" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="15.5" cy="6" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  resolved: (
    <svg viewBox="0 0 24 12" aria-hidden="true">
      <circle cx="6" cy="6" r="3.6" fill="currentColor" />
      <circle cx="18" cy="6" r="3.6" fill="currentColor" />
    </svg>
  ),
}

/* geometric center of each zone, as a ratio — where the arrow points */
const CENTER = { merged: 0.5, edge: 1.07, resolved: 2.32 }

export default function EdgeMeter({ ratio, target = null, hold = false, onScrub = null }) {
  const b1 = pos(0.85) * 100
  const b2 = pos(1.35) * 100
  const zones = [
    { key: 'merged', w: b1 },
    { key: 'edge', w: b2 - b1 },
    { key: 'resolved', w: 100 - b2 },
  ]
  const here = ratio < 0.85 ? 'merged' : ratio <= 1.35 ? 'edge' : 'resolved'
  /* off-target: chevrons ride the needle, pointing the way home */
  const dir = target && here !== target ? (CENTER[target] > ratio ? 1 : -1) : 0

  return (
    <div
      className={`edgemeter ${onScrub ? 'edgemeter-live' : ''}`}
      role="img"
      aria-label={`The pair looks ${here === 'merged' ? 'like one blob' : here === 'edge' ? 'just barely like two' : 'clearly like two'}${target ? `; aim for the ${target} zone` : ''}${onScrub ? '; drag the needle to move the pair' : ''}`}
      onPointerDown={onScrub ? (e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        trackPointer(e, (x) => {
          const t = Math.max(0.02, Math.min(0.98, (x - rect.left) / rect.width))
          onScrub(LO * Math.pow(HI / LO, t))
        })
      } : undefined}
    >
      <div className="edgemeter-track">
        {zones.map((z) => (
          <div
            key={z.key}
            className={`edgemeter-zone zone-${z.key} ${target === z.key ? 'is-target' : ''} ${here === z.key ? 'is-here' : ''} ${hold && target === z.key && here === z.key ? 'is-holding' : ''}`}
            style={{ width: `${z.w}%` }}
          >
            {GLYPHS[z.key]}
          </div>
        ))}
      </div>
      <div className="edgemeter-needle" style={{ left: `${pos(ratio) * 100}%` }} />
      {dir !== 0 && (
        <div
          className={`edgemeter-dir ${dir > 0 ? 'dir-right' : 'dir-left'}`}
          style={{ left: `${pos(ratio) * 100}%` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 16 10">
            <path d="M2 1.5 L6.5 5 L2 8.5 M9 1.5 L13.5 5 L9 8.5"
              fill="none" stroke="currentColor" strokeWidth="1.6"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
  )
}
