import { useEffect, useRef } from 'react'
import { diffractionBlur } from '../physics/diffraction'
import { ARCSEC_TO_RAD, formatAngleArcsec } from '../physics/optics'

/* ==========================================================================
   The Moon, from full disk down to the Apollo 11 plaque — one continuous
   scene spanning seven orders of magnitude, always centered on the plaque.

   The scene is painted sharp at the current framing, then blurred through
   physics/diffraction.js — the exact OTF of a circular aperture, i.e. the
   same optics as the star renderer. When the letters won't come, it is
   because the wave physics says they can't.

   Geometry: 1 m at the Moon's distance (384,400 km) subtends 0.5366 mas.
   The plaque (22.9 × 19.4 cm) subtends ~123 µas; its lettering ~5 µas.
   ========================================================================== */

const AS_PER_M = 206264.80624709636 / 3.844e8 // arcsec subtended by 1 m at the Moon
const MOON_R = 932                            // angular radius of the Moon, arcsec
const MOON_CX = -370, MOON_CY = -10           // disk center rel. to the plaque (Apollo 11
                                              // sits east of center in Mare Tranquillitatis)

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ---- static feature lists (positions in arcsec relative to the plaque) --- */

// Maria, hand-placed to read as the familiar face (north up, east right).
const MARIA = [
  { x: -0.33, y: 0.42, rx: 0.30, ry: 0.26, g: 0.41 },  // Imbrium
  { x: 0.10, y: 0.40, rx: 0.17, ry: 0.16, g: 0.42 },   // Serenitatis
  { x: 0.36, y: 0.10, rx: 0.22, ry: 0.19, g: 0.42 },   // Tranquillitatis (home)
  { x: 0.70, y: 0.24, rx: 0.11, ry: 0.09, g: 0.41 },   // Crisium
  { x: 0.52, y: -0.14, rx: 0.12, ry: 0.16, g: 0.43 },  // Fecunditatis
  { x: 0.36, y: -0.24, rx: 0.09, ry: 0.08, g: 0.42 },  // Nectaris
  { x: -0.55, y: 0.08, rx: 0.26, ry: 0.42, g: 0.42 },  // Oceanus Procellarum
  { x: -0.20, y: -0.28, rx: 0.13, ry: 0.11, g: 0.43 }, // Nubium
  { x: -0.42, y: -0.28, rx: 0.08, ry: 0.07, g: 0.41 }, // Humorum
].map((m) => ({
  x: MOON_CX + m.x * MOON_R, y: MOON_CY - m.y * MOON_R,
  rx: m.rx * MOON_R, ry: m.ry * MOON_R, g: m.g,
}))

// Craters: nine size octaves from ~200″ (Copernicus class) down to ~2 cm
// pebble pits at the landing site. Smaller octaves cluster near the plaque
// so there is always structure at the current scale — until diffraction
// takes it away.
const CRATERS = (() => {
  const rand = mulberry32(19690720) // landing day
  const out = []
  const octaves = [200, 60, 18, 5.5, 1.7, 0.5, 0.15, 0.045, 0.013, 0.004, 0.0012, 0.00035, 0.0001]
  for (const s of octaves) {
    const spread = Math.min(MOON_R * 0.95, s * 30)
    // constant areal density for the small octaves (~4 in any frame that
    // frames them), so the zoom never runs out of honest detail — until
    // diffraction takes it
    const count = s > 100 ? 4 : s > 30 ? 9 : 177
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * spread
      const x = (s > 10 ? MOON_CX : 0) + Math.cos(a) * r
      const y = (s > 10 ? MOON_CY : 0) + Math.sin(a) * r
      // keep it on the disk, and keep the landing zone itself clear of
      // mid-sized craters so the lander never sits inside one
      if (Math.hypot(x - MOON_CX, y - MOON_CY) > MOON_R * 0.94) continue
      if (s > 0.002 && s < 12 && Math.hypot(x, y) < s * 1.6) continue
      out.push({ x, y, d: s * (0.55 + rand() * 0.9), tone: rand() })
    }
  }
  return out.sort((a, b) => b.d - a.d)
})()

const PLAQUE_LINES = [
  'HERE MEN FROM THE PLANET EARTH',
  'FIRST SET FOOT UPON THE MOON',
  'JULY 1969, A.D.',
  'WE CAME IN PEACE FOR ALL MANKIND',
]

/* Fill an ellipse, or the whole frame if it swamps it (canvas coordinates
   explode past ~1e8 px, and a crater floor 10× the frame IS the frame). */
function blob(ctx, n, cx, cy, rx, ry, fill) {
  if (rx > 12 * n) {
    if ((cx - 0) ** 2 / (rx * rx) + (cy - 0) ** 2 / (ry * ry) < 0.8) {
      ctx.fillStyle = fill
      ctx.fillRect(-n / 2, -n / 2, n, n)
    }
    return
  }
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
}

const g2s = (g) => `rgb(${Math.round(g * 255)},${Math.round(g * 255)},${Math.round(g * 255)})`

/* Paint the sharp scene for a given field of view (arcsec). Grayscale;
   origin at frame center = the plaque. */
function paintScene(ctx, n, fovAs) {
  const s = n / fovAs // px per arcsec
  ctx.setTransform(1, 0, 0, 1, n / 2, n / 2)
  ctx.fillStyle = '#000'
  ctx.fillRect(-n / 2, -n / 2, n, n)

  // the disk, with gentle limb darkening
  blob(ctx, n, MOON_CX * s, MOON_CY * s, MOON_R * s, MOON_R * s, g2s(0.52))
  if (MOON_R * s < 6 * n) {
    const g = ctx.createRadialGradient(MOON_CX * s, MOON_CY * s, MOON_R * s * 0.55, MOON_CX * s, MOON_CY * s, MOON_R * s)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.30)')
    blob(ctx, n, MOON_CX * s, MOON_CY * s, MOON_R * s, MOON_R * s, g)
  }
  // maria
  for (const m of MARIA) {
    if (m.rx * s < 0.4) continue
    blob(ctx, n, m.x * s, m.y * s, m.rx * s, m.ry * s, g2s(m.g))
  }
  // craters — floor plus a sun-side rim; big ones fade into the disk,
  // small ones keep their bite (relief flattens at full phase)
  for (const c of CRATERS) {
    const r = (c.d / 2) * s
    if (r < 0.35) continue
    const cx = c.x * s, cy = c.y * s
    if (Math.hypot(cx, cy) > n * 0.75 + r) continue
    if (c.d > 100) {
      // the giants read as bright ray craters at full phase (Tycho class)
      blob(ctx, n, cx, cy, r, r, g2s(0.58))
      blob(ctx, n, cx, cy, r * 0.3, r * 0.3, g2s(0.68))
      continue
    }
    const base = 0.46 + c.tone * 0.10
    const bite = c.d > 30 ? 0.06 : c.d > 2 ? 0.09 : 0.13
    blob(ctx, n, cx, cy, r, r * 0.94, g2s(base - bite)) // shadowed floor
    if (r < 12 * n) {
      ctx.strokeStyle = g2s(base + (c.d > 30 ? 0.12 : 0.22))
      ctx.lineWidth = Math.max(0.6, r * 0.13)
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.92, Math.PI * 0.6, Math.PI * 1.45) // lit rim, sun low in the west
      ctx.stroke()
    }
  }

  // ---- the descent stage (sizes in meters) ----
  const m2px = AS_PER_M * s
  if (4.2 * m2px > 0.5) {
    ctx.save()
    ctx.translate(0, 0)
    const bw = 4.2 * m2px, bh = 3.1 * m2px
    // shadow thrown east
    blob(ctx, n, bw * 0.9, bh * 0.55, bw * 0.95, bh * 0.4, g2s(0.16))
    // gold foil body, octagon-ish
    ctx.fillStyle = g2s(0.88)
    ctx.beginPath()
    ctx.moveTo(-bw / 2, -bh * 0.1)
    ctx.lineTo(-bw * 0.3, -bh * 0.55)
    ctx.lineTo(bw * 0.3, -bh * 0.55)
    ctx.lineTo(bw / 2, -bh * 0.1)
    ctx.lineTo(bw * 0.34, bh * 0.3)
    ctx.lineTo(-bw * 0.34, bh * 0.3)
    ctx.closePath()
    ctx.fill()
    // legs
    ctx.strokeStyle = g2s(0.8)
    ctx.lineWidth = Math.max(0.5, 0.25 * m2px)
    for (const [lx, ly] of [[-4.4, 1.9], [4.4, 1.9], [-2.6, 2.2], [2.6, 2.2]]) {
      ctx.beginPath()
      ctx.moveTo(lx * 0.4 * m2px, 0)
      ctx.lineTo(lx * m2px, ly * m2px)
      ctx.stroke()
      blob(ctx, n, lx * m2px, ly * m2px, 0.48 * m2px, 0.2 * m2px, g2s(0.82))
    }
    // the ladder leg carrying the plaque, dead center
    ctx.strokeStyle = g2s(0.86)
    ctx.lineWidth = Math.max(0.5, 0.18 * m2px)
    ctx.beginPath(); ctx.moveTo(0, -bh * 0.1); ctx.lineTo(0, 1.9 * m2px); ctx.stroke()
    ctx.restore()
  }

  // ---- the plaque (22.9 × 19.4 cm), centered on the origin ----
  const pw = 0.229 * m2px, ph = 0.194 * m2px
  if (pw > 1.2) {
    ctx.fillStyle = g2s(0.93) // brushed steel
    const rr = Math.min(pw * 0.08, 6)
    ctx.beginPath()
    ctx.roundRect(-pw / 2, -ph / 2, pw, ph, rr)
    ctx.fill()
    // two hemispheres of Earth
    const hr = ph * 0.17
    blob(ctx, n, -pw * 0.18, -ph * 0.26, hr, hr, g2s(0.55))
    blob(ctx, n, pw * 0.18, -ph * 0.26, hr, hr, g2s(0.55))
    // four engraved lines
    const fs = ph * 0.085 // letter height ≈ 1.6 cm of plate
    if (fs > 2.2) {
      ctx.fillStyle = g2s(0.12)
      ctx.textAlign = 'center'
      ctx.font = `600 ${fs}px 'Space Grotesk', sans-serif`
      PLAQUE_LINES.forEach((line, i) => {
        ctx.fillText(line, 0, -ph * 0.02 + i * fs * 1.5)
      })
    } else if (fs > 0.5) {
      // below legible paint size, lines render as faint bars (still honest:
      // the *optics* is what erases them long before this)
      ctx.fillStyle = g2s(0.55)
      PLAQUE_LINES.forEach((_, i) => {
        ctx.fillRect(-pw * 0.38, -ph * 0.02 + i * fs * 1.5 - fs / 2, pw * 0.76, fs * 0.7)
      })
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}

/* Pick a round scale-bar length ≤ max (1–2–5 ladder, arcsec). */
function niceAngle(maxArcsec) {
  const exp = Math.floor(Math.log10(maxArcsec))
  for (const m of [5, 2, 1]) {
    const v = m * Math.pow(10, exp)
    if (v <= maxArcsec) return v
  }
  return Math.pow(10, exp - 1) * 5
}

export default function MoonView({
  D, fovArcsec, exposure = 1, lambdaM = 550e-9,
  size = 280, internal = 256, showScaleBar = true, className = '',
}) {
  const canvasRef = useRef(null)
  const barRef = useRef(null)
  const barLabelRef = useRef(null)
  const propsRef = useRef(null)
  propsRef.current = { D, fovArcsec, exposure, lambdaM, showScaleBar }

  useEffect(() => {
    const cv = canvasRef.current
    const ctx = cv.getContext('2d')
    const n = cv.width
    const scene = document.createElement('canvas')
    scene.width = scene.height = n
    const sctx = scene.getContext('2d', { willReadFrequently: true })
    const img = ctx.createImageData(n, n)
    const data = img.data
    const grain = new Float32Array(n * n)
    for (let i = 0; i < grain.length; i++) grain[i] = Math.random()
    let blurred = null
    let key = ''
    let logFovCur = null
    let raf = 0

    function rebuild(fovAs) {
      const p = propsRef.current
      paintScene(sctx, n, fovAs)
      const px = sctx.getImageData(0, 0, n, n).data
      const field = new Float64Array(n * n)
      for (let i = 0, j = 0; i < field.length; i++, j += 4) field[i] = px[j] / 255
      blurred = diffractionBlur(field, n, (fovAs / n) * ARCSEC_TO_RAD, p.lambdaM, p.D)
    }

    function frame(t) {
      const p = propsRef.current
      const logTarget = Math.log(p.fovArcsec)
      if (logFovCur === null) logFovCur = logTarget
      logFovCur += (logTarget - logFovCur) * 0.14
      if (Math.abs(logTarget - logFovCur) < 0.002) logFovCur = logTarget
      const fovAs = Math.exp(logFovCur)

      const k = `${p.D}|${p.lambdaM}|${fovAs.toExponential(3)}`
      if (k !== key) { rebuild(fovAs); key = k }

      const s = t / 1000
      const flick = 1 + 0.02 * Math.sin(s * 5.9) * Math.sin(s * 2.3 + 0.7)
      const exp = p.exposure * flick
      // moonlight: warm paper-white; soft ceiling so mush never blows to
      // a featureless white disc
      for (let i = 0, j = 0; i < blurred.length; i++, j += 4) {
        const v = Math.min(1.02, blurred[i] * exp)
        const g = grain[i] * 2.0
        data[j] = Math.min(255, v * 249 + 6 + g)
        data[j + 1] = Math.min(255, v * 244 + 9 + g)
        data[j + 2] = Math.min(255, v * 232 + 16 + g)
        data[j + 3] = 255
      }
      ctx.putImageData(img, 0, 0)

      if (barRef.current) {
        if (p.showScaleBar) {
          const nice = niceAngle(fovAs / 3)
          barRef.current.style.width = `${(nice / fovAs) * 100}%`
          barRef.current.style.opacity = 1
          if (barLabelRef.current) barLabelRef.current.textContent = formatAngleArcsec(nice)
        } else barRef.current.style.opacity = 0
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
