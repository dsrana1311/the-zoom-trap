const STEPS = 1000

/* A pigmented control dial. The color IS the meaning: gold = angle,
   coral = wavelength, blue = aperture. `log` gives a logarithmic track.
   `demo` (implied by `pulse`) plays a ghost thumb sliding back and forth
   on mount — "this slides" shown, not told — without touching the value. */
export default function Slider({
  label, value, min, max, onChange,
  log = false, color = '--action', format = (v) => v,
  sublabel = null, disabled = false, dotId = null, pulse = false, demo = false,
}) {
  const toT = (v) =>
    log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)
  const fromT = (t) =>
    log ? min * Math.exp(t * Math.log(max / min)) : min + t * (max - min)

  const t = Math.max(0, Math.min(1, toT(value)))
  const pct = (t * 100).toFixed(1)

  return (
    <div
      className={`ctl ${disabled ? 'is-disabled' : ''} ${pulse ? 'pulse-once' : ''}`}
      style={{ '--ctl-color': `var(${color})` }}
    >
      <div className="ctl-head">
        <span className="ctl-label">
          {dotId && <span className="part-dot" aria-hidden="true" />}
          {label}
        </span>
        <span className="ctl-value readout">{format(value)}</span>
      </div>
      <span className="ctl-track">
        <input
          type="range"
          min={0}
          max={STEPS}
          value={Math.round(t * STEPS)}
          disabled={disabled}
          aria-label={label}
          onChange={(e) => onChange(fromT(Number(e.target.value) / STEPS))}
          style={{
            background: `linear-gradient(to right, var(--ctl-color) ${pct}%, var(--line) ${pct}%)`,
          }}
        />
        {(demo || pulse) && !disabled && (
          <span
            className="ctl-demo-thumb"
            style={{ left: `${pct}%`, '--demo-from': `${pct}%` }}
            aria-hidden="true"
          />
        )}
      </span>
      {sublabel && <div className="ctl-sub caption">{sublabel}</div>}
    </div>
  )
}
