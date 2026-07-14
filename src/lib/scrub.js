/* ==========================================================================
   Scrubbing — grab a thing, not a slider.
   Pointer-capture drag where the drag DISTANCE maps to the value, so a
   30 px part on the engraved plate can span a 200× log range with usable
   precision (the After-Effects number-scrub pattern). The same t ∈ [0,1]
   track backs the hidden native range inputs that carry keyboard and
   screen-reader access.
   ========================================================================== */

export const clamp01 = (t) => Math.max(0, Math.min(1, t))

export const toT = (v, min, max, log = false) =>
  log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)

export const fromT = (t, min, max, log = false) => {
  const c = clamp01(t)
  return log ? min * Math.exp(c * Math.log(max / min)) : min + c * (max - min)
}

/* Capture the pointer on the grabbed element and stream absolute positions
   until release. Used directly when the control follows the finger
   (dragging a star), and by startScrub for delta-based scrubbing. */
export function trackPointer(e, onMove) {
  const el = e.currentTarget
  e.preventDefault()
  el.setPointerCapture?.(e.pointerId)
  onMove(e.clientX, e.clientY)
  const move = (ev) => { if (ev.pointerId === e.pointerId) onMove(ev.clientX, ev.clientY) }
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', end)
    el.removeEventListener('pointercancel', end)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', end)
  el.addEventListener('pointercancel', end)
}

/* Begin a scrub on pointerdown: drag along `axis` ('x' right / 'y' up =
   increase, flipped by sign) moves the value across its full range over
   spanPx pixels. */
export function startScrub(e, {
  value, min, max, log = false, onChange,
  axis = 'x', sign = 1, spanPx = 180,
}) {
  const t0 = clamp01(toT(value, min, max, log))
  const x0 = e.clientX
  const y0 = e.clientY
  trackPointer(e, (x, y) => {
    const d = axis === 'x' ? x - x0 : y0 - y
    onChange(fromT(t0 + (sign * d) / spanPx, min, max, log))
  })
}
