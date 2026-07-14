import { useEffect, useMemo, useState } from 'react'
import { crossSection, ARCSEC_TO_RAD } from '../physics/optics'

/* Small seeded PRNG so the noise is reproducible within a tick. */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const N = 160
const NOISE_SIGMA = 0.035 // calibration: dips shallower than ~3σ vanish into flicker

/* The measuring instrument: brightness along the line joining the two
   stars, computed from the SAME Airy model as the image. Detector noise
   re-samples a few times a second — a valley is "real" when it survives
   the flicker. That perceptual threshold is what calibrates the learner's
   "just barely resolved" to land near θ ≈ 1.22 λ/D. */
export default function CrossSectionChart({
  D, lambdaM, sepArcsec, fovArcsec,
  width = 360, height = 92, noisy = true, label = 'BRIGHTNESS ACROSS THE PAIR',
  hint = null,
}) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!noisy) return
    const id = setInterval(() => setTick((t) => (t + 1) % 1e9), 150)
    return () => clearInterval(id)
  }, [noisy])

  const path = useMemo(() => {
    const halfWidth = (fovArcsec / 2) * ARCSEC_TO_RAD
    const curve = crossSection(lambdaM, D, sepArcsec * ARCSEC_TO_RAD, halfWidth, N)
    const rand = mulberry32(tick * 7919 + 17)
    const pad = 6
    const innerH = height - pad * 2
    let d = ''
    for (let i = 0; i < N; i++) {
      let v = curve[i]
      if (noisy) {
        // Box–Muller gaussian
        const u1 = Math.max(rand(), 1e-9)
        const u2 = rand()
        v += NOISE_SIGMA * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
      }
      v = Math.max(0, Math.min(1.08, v))
      const x = (i / (N - 1)) * width
      const y = height - pad - v * innerH
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1)
    }
    return d
  }, [D, lambdaM, sepArcsec, fovArcsec, tick, noisy, width, height])

  return (
    <div className="xsection">
      <div className="xsection-label caption">{label}</div>
      {hint && <div className="xsection-hint caption">{hint}</div>}
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
        aria-label="Intensity cross-section through the star pair">
        <line x1="0" y1={height - 6} x2={width} y2={height - 6} className="xsection-floor" />
        <path d={`${path} L ${width} ${height - 6} L 0 ${height - 6} Z`} className="xsection-fill" />
        <path d={path} className="xsection-line" />
      </svg>
    </div>
  )
}
