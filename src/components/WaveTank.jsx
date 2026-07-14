import { useEffect, useRef, useState } from 'react'
import Slider from './Slider'

/* ==========================================================================
   FIG. 2 — THE WAVE TANK

   A drawn illustration, not a simulation. It renders the textbook picture
   of single-slit diffraction directly from the law itself:

     · left of the barrier: plane crests, sin(k·x − ωt) — what a distant
       star's light looks like when it arrives
     · past the opening: a cylindrical wave spreading from the slit,
       shaped by the slit's angular envelope
           E(θ) = sinc(π·a·sinθ / λ),   first zero at sinθ = λ / a
     · the detector wall shows E², the smear a "star" makes

   Same physics the lab measures (one geometric factor short of 1.22), but
   analytic — so it is perfectly clean: no reflections, no start-up
   ripples, no noise, and the dials answer instantly.
   ========================================================================== */

const GW = 240, GH = 150, SCALE = 3
const WALL_X = 70, WALL_W = 4
const CY = GH / 2
const XS = WALL_X + WALL_W       // the slit mouth
const DET_X = GW - 7             // detector strip: DET_X .. DET_X+4
const WAVE_SPEED = 30            // px/s — one medium, one speed, every λ

/* Tank calibration — displayed like a ripple tank, in centimetres. */
const gapPx = (cm) => cm * 2.2   // opening 2–20 cm → 4.4–44 px
const lamPx = (cm) => cm * 4.4   // wavelength 1–6 cm → 4.4–26.4 px

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export default function WaveTank({ onPlay }) {
  const [gapCm, setGapCm] = useState(8)
  const [lamCm, setLamCm] = useState(2)
  const canvasRef = useRef(null)
  const playedRef = useRef(false)
  const propsRef = useRef(null)
  propsRef.current = { gapCm, lamCm }

  const touch = (set) => (v) => {
    if (!playedRef.current) { playedRef.current = true; onPlay?.() }
    set(v)
  }

  useEffect(() => {
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const off = document.createElement('canvas')
    off.width = GW
    off.height = GH
    const octx = off.getContext('2d')
    const img = octx.createImageData(GW, GH)
    const px = img.data

    /* caches, rebuilt only when a dial moves */
    const A = new Float32Array(GW * GH)  // signed amplitude: envelope × falloff
    const R = new Float32Array(GW * GH)  // phase distance from the slit mouth
    const I = new Float32Array(GH)       // detector intensity, E²
    let key = ''
    let raf = 0
    let visible = true

    function rebuild() {
      const p = propsRef.current
      const a = gapPx(p.gapCm)
      const lam = lamPx(p.lamCm)
      /* a slit much smaller than the wave passes very little through —
         shown as overall dimming, the "spills everywhere" case */
      const T = Math.min(1, a / (1.6 * lam))
      for (let y = 0; y < GH; y++) {
        const dy = y - CY
        for (let x = XS; x < GW; x++) {
          const dx = x - XS + 1
          const r = Math.hypot(dx, dy)
          const u = (Math.PI * a * (dy / r)) / lam
          const E = u === 0 ? 1 : Math.sin(u) / u
          const fall = Math.min(1, Math.sqrt(14 / r))
          const i = y * GW + x
          A[i] = T * E * fall
          R[i] = r + XS - 1 // phase-continuous with the plane wave at the slit
        }
        const rw = Math.hypot(DET_X - XS, dy)
        const uw = (Math.PI * a * (dy / rw)) / lam
        const Ew = uw === 0 ? 1 : Math.sin(uw) / uw
        I[y] = clamp(T * Ew * (T * Ew), 0, 1)
      }
    }

    function draw(t) {
      const p = propsRef.current
      const k2 = `${p.gapCm}|${p.lamCm}`
      if (k2 !== key) { rebuild(); key = k2 }

      const lam = lamPx(p.lamCm)
      const halfGap = gapPx(p.gapCm) / 2
      const k = (2 * Math.PI) / lam
      const shift = (WAVE_SPEED * t) / 1000

      for (let y = 0; y < GH; y++) {
        const dy = y - CY
        const inGap = Math.abs(dy) < halfGap
        for (let x = 0; x < GW; x++) {
          const i = y * GW + x
          const j = i * 4
          if (x >= WALL_X && x < XS && !inGap) { // the barrier — D's blue
            px[j] = 91; px[j + 1] = 142; px[j + 2] = 240; px[j + 3] = 255
            continue
          }
          const v = x < XS
            ? Math.sin(k * (x - shift))          // incident plane wave
            : A[i] * Math.sin(k * (R[i] - shift)) // diffracted, enveloped
          // crests glow toward paper; troughs sink into deep blue
          const a = clamp(v * 1.5, -1, 1)
          let r = 10, g = 16, b = 30 // tank water at rest
          if (a > 0) { r += a * 235; g += a * 226; b += a * 205 }
          else { r -= a * 14; g -= a * 30; b -= a * 62 }
          px[j] = r; px[j + 1] = g; px[j + 2] = b; px[j + 3] = 255
        }
      }
      // the detector wall: the smear, in θ's gold — analytic, steady
      for (let y = 0; y < GH; y++) {
        for (let x = DET_X; x < DET_X + 5; x++) {
          const j = (y * GW + x) * 4
          px[j] = 10 + I[y] * 235
          px[j + 1] = 16 + I[y] * 190
          px[j + 2] = 30 + I[y] * 48
        }
      }
      octx.putImageData(img, 0, 0)

      ctx.imageSmoothingEnabled = true
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.drawImage(off, 0, 0, cv.width, cv.height)

      // predicted fan: first-zero rays at sinθ = λ/opening (none if λ ≥ opening)
      const sinT = lam / (halfGap * 2)
      if (sinT < 1) {
        const ang = Math.asin(sinT)
        const sx = XS * SCALE
        const sy = CY * SCALE
        const len = (GW - WALL_X) * SCALE
        ctx.save()
        ctx.strokeStyle = 'rgba(245, 206, 78, 0.55)'
        ctx.setLineDash([5, 7])
        ctx.lineWidth = 1.2
        for (const s of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(sx + Math.cos(ang) * len, sy + s * Math.sin(ang) * len)
          ctx.stroke()
        }
        ctx.restore()
      }
    }

    function frame(t) {
      if (visible) draw(t)
      raf = requestAnimationFrame(frame)
    }
    draw(0) // never blank, even before the observer fires
    raf = requestAnimationFrame(frame)

    // animate only while on screen
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(cv)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])

  const spill = lamPx(lamCm) >= gapPx(gapCm)
  const fanDeg = Math.round(
    (Math.asin(Math.min(1, lamPx(lamCm) / gapPx(gapCm))) * 180) / Math.PI,
  )

  return (
    <div className="wavetank panel-inset">
      <div className="wavetank-canvas-wrap">
        <canvas ref={canvasRef} width={GW * SCALE} height={GH * SCALE} aria-label="Illustration of flat wave crests passing through an opening in a barrier and fanning out" />
        <span className="wavetank-tag wavetank-tag-left caption">flat crests, from a distant star</span>
        <span className="wavetank-tag wavetank-tag-right caption">detector</span>
      </div>
      <div className="wavetank-ctls">
        <Slider
          label="opening" value={gapCm} min={2} max={20}
          onChange={touch(setGapCm)} color="--aperture"
          format={(v) => `${v.toFixed(1)} cm`} demo
        />
        <Slider
          label="wavelength" value={lamCm} min={1} max={6}
          onChange={touch(setLamCm)} color="--lambda"
          format={(v) => `${v.toFixed(1)} cm`} demo
        />
      </div>
      <p className="caption wavetank-readout numeric" key={spill ? 'spill' : 'fan'}>
        {spill
          ? 'the wave barely fits, it spills everywhere'
          : <>dashed fan ≈ <span className="q-lambda">λ</span> ÷ <span className="q-aperture">opening</span> ≈ {fanDeg}°</>}
      </p>
    </div>
  )
}
