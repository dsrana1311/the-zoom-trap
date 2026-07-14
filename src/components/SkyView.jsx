import { useEffect, useRef } from 'react'
import {
  buildRadialLUT, sampleLUT, wavelengthToRGB, FALSE_COLOR,
  ARCSEC_TO_RAD, formatAngleArcsec,
} from '../physics/optics'

/* Faint companions in the field, fixed on the sky (arcsec offsets from
   center, relative brightness). They blur with the same PSF as the pair —
   one model, everything honest. */
const FIELD_STARS = [
  [3.9, -2.6, 0.10],
  [-4.8, 2.1, 0.065],
  [2.3, 4.4, 0.05],
  [-2.8, -4.3, 0.038],
]

/* Pick a round scale-bar length ≤ fov/3 (1–2–5 ladder, in arcsec). */
function niceAngle(maxArcsec) {
  const exp = Math.floor(Math.log10(maxArcsec))
  for (const m of [5, 2, 1]) {
    const v = m * Math.pow(10, exp)
    if (v <= maxArcsec) return v
  }
  return Math.pow(10, exp - 1) * 5
}

/* The eyepiece/detector view. Renders the incoherent sum of two Airy
   patterns (plus faint field stars) computed from the shared optics model.
   Continuous rAF loop: gentle scintillation + eased field-of-view. */
export default function SkyView({
  D, lambdaM, sepArcsec, fovArcsec,
  exposure = 1, size = 280, internal = 220,
  starColors = null, fieldStars = true, showScaleBar = true,
  className = '',
}) {
  const canvasRef = useRef(null)
  const barRef = useRef(null)
  const barLabelRef = useRef(null)
  const propsRef = useRef(null)
  propsRef.current = { D, lambdaM, sepArcsec, fovArcsec, exposure, starColors, fieldStars, showScaleBar }

  useEffect(() => {
    const cv = canvasRef.current
    const ctx = cv.getContext('2d', { willReadFrequently: false })
    const n = cv.width
    const img = ctx.createImageData(n, n)
    const data = img.data
    let field = new Float32Array(n * n)      // combined intensity
    let wfield = null                        // star-1 weight (two-color mode)
    let grain = new Float32Array(n * n)
    for (let i = 0; i < grain.length; i++) grain[i] = Math.random()
    let lut = null
    let fieldKey = ''
    let fovCur = null
    let raf = 0

    function rebuild(fovRad) {
      const p = propsRef.current
      const maxTheta = fovRad * 0.78
      const pxPerRad = n / fovRad
      // Display floor: when the scope over-resolves the view so hard that a
      // star's whole diffraction core is smaller than a screen pixel, widen
      // the drawn PSF to ~1.6 px so the star stays visible. Only active when
      // sep ≫ θ_min (never in the lab), so merge/split behavior is untouched.
      const firstZeroPx = ((1.22 * p.lambdaM) / p.D) * pxPerRad
      const Deff = firstZeroPx < 2.4 ? p.D * (firstZeroPx / 2.4) : p.D
      lut = buildRadialLUT(p.lambdaM, Deff, maxTheta, 2048)
      const half = n / 2
      const sepRad = p.sepArcsec * ARCSEC_TO_RAD
      const sx = (sepRad / 2) * pxPerRad
      const twoColor = !!p.starColors
      if (twoColor && !wfield) wfield = new Float32Array(n * n)
      const stars = p.fieldStars
        ? FIELD_STARS.map(([ax, ay, b]) => [ax * ARCSEC_TO_RAD * pxPerRad, ay * ARCSEC_TO_RAD * pxPerRad, b])
        : []
      let i = 0
      for (let y = 0; y < n; y++) {
        const dy = y - half
        for (let x = 0; x < n; x++, i++) {
          const dx = x - half
          const r1 = Math.hypot(dx - sx, dy) / pxPerRad
          const r2 = Math.hypot(dx + sx, dy) / pxPerRad
          const f1 = sampleLUT(lut, r1, maxTheta)
          const f2 = sampleLUT(lut, r2, maxTheta)
          let v = f1 + f2
          for (const [fx, fy, b] of stars) {
            v += b * sampleLUT(lut, Math.hypot(dx - fx, dy - fy) / pxPerRad, maxTheta)
          }
          field[i] = v
          if (twoColor) wfield[i] = v > 0 ? f1 / (f1 + f2 + 1e-12) : 0.5
        }
      }
    }

    function frame(t) {
      const p = propsRef.current
      const fovTarget = p.fovArcsec * ARCSEC_TO_RAD
      if (fovCur === null) fovCur = fovTarget
      fovCur += (fovTarget - fovCur) * 0.16
      if (Math.abs(fovTarget - fovCur) < fovTarget * 0.002) fovCur = fovTarget

      const key = [p.D, p.lambdaM, p.sepArcsec, fovCur.toExponential(4), p.fieldStars, !!p.starColors].join('|')
      if (key !== fieldKey) { rebuild(fovCur); fieldKey = key }

      // gentle scintillation — the sky is alive, the physics is steady
      const s = t / 1000
      const flick = 1 + 0.028 * Math.sin(s * 6.7) * Math.sin(s * 2.9 + 1.3) + 0.012 * Math.sin(s * 11.1)
      const exp = p.exposure * flick

      const base = p.starColors ? null : (wavelengthToRGB(p.lambdaM) || FALSE_COLOR)
      const [c1, c2] = p.starColors || [null, null]
      const N = n * n
      for (let i = 0, j = 0; i < N; i++, j += 4) {
        let v = field[i] * exp
        const g = grain[i] * 2.0
        let r, gg, b
        if (base) { r = base[0]; gg = base[1]; b = base[2] }
        else {
          const w = wfield ? wfield[i] : 0.5
          r = c1[0] * w + c2[0] * (1 - w)
          gg = c1[1] * w + c2[1] * (1 - w)
          b = c1[2] * w + c2[2] * (1 - w)
        }
        let pr, pg, pb
        if (v >= 1) {
          const w = Math.min(1, (v - 1) * 0.75)
          pr = r * (1 - w) + 255 * w
          pg = gg * (1 - w) + 255 * w
          pb = b * (1 - w) + 255 * w
        } else {
          pr = r * v; pg = gg * v; pb = b * v
        }
        // night floor — deep navy, never pure black
        data[j] = pr + 7 + g
        data[j + 1] = pg + 11 + g
        data[j + 2] = pb + 20 + g
        data[j + 3] = 255
      }
      ctx.putImageData(img, 0, 0)

      // scale bar (DOM refs — no React churn at 60fps)
      if (barRef.current) {
        if (p.showScaleBar) {
          const fovAs = fovCur / ARCSEC_TO_RAD
          const nice = niceAngle(fovAs / 3)
          const w = (nice / fovAs) * 100
          barRef.current.style.width = `${w}%`
          barRef.current.style.opacity = 1
          if (barLabelRef.current) barLabelRef.current.textContent = formatAngleArcsec(nice)
        } else {
          barRef.current.style.opacity = 0
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [internal])

  return (
    <div className={`skyview ${className}`} style={{ width: size, height: size }}>
      <canvas ref={canvasRef} width={internal} height={internal} />
      <div className="skyview-vignette" aria-hidden="true" />
      <div className="skyview-bar" aria-hidden="true">
        <span className="skyview-bar-line" ref={barRef} />
        <span className="skyview-bar-label" ref={barLabelRef} />
      </div>
    </div>
  )
}
