import { clamp01, toT, fromT, startScrub } from '../lib/scrub'

const STEPS = 1000

/* A pigmented readout that IS the control: slide it sideways to change the
   value. Two visible cues say "drag me" without a word of copy: a chevron
   grip on the left, and a thin value track along the bottom that fills as
   the value moves. The visually-hidden native range input (same 0–1000
   track the old sliders used) carries keyboard arrows and the accessible
   name, so Tab + arrows and screen readers keep working without custom
   ARIA. */
export default function ScrubChip({
  label, ariaLabel, value, min, max, onChange,
  log = false, color = '--action', format = (v) => v,
  sub = null, pulse = false, demo = false, coach = false, spanPx = 200,
}) {
  const t = clamp01(toT(value, min, max, log))
  return (
    <span
      className={`scrubchip ${pulse ? 'pulse-once' : ''} ${pulse || demo ? 'chip-demo' : ''} ${coach ? 'chip-coach' : ''}`}
      style={{ '--ctl-color': `var(${color})`, '--t': `${(t * 100).toFixed(1)}%` }}
      onPointerDown={(e) => {
        if (e.target.tagName === 'INPUT') return
        startScrub(e, { value, min, max, log, onChange, spanPx })
      }}
    >
      <svg className="scrub-grip" viewBox="0 0 14 10" aria-hidden="true">
        <path d="M4.5 1.5 L1.5 5 L4.5 8.5 M9.5 1.5 L12.5 5 L9.5 8.5"
          fill="none" stroke="currentColor" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="scrubchip-label">{label}</span>
      <span className="scrubchip-value numeric">{format(value)}</span>
      {sub && <span className="scrubchip-sub">{sub}</span>}
      <input
        type="range"
        className="scrub-input"
        min={0}
        max={STEPS}
        value={Math.round(t * STEPS)}
        aria-label={ariaLabel || label}
        onChange={(e) => onChange(fromT(Number(e.target.value) / STEPS, min, max, log))}
      />
    </span>
  )
}
