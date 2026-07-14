import { Fragment, useMemo } from 'react'
import { RAD_TO_ARCSEC, wavelengthToRGB } from '../physics/optics'

function niceTicks(max, count = 4) {
  const raw = max / count
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => max / s <= count + 0.5) || mag * 10
  const ticks = []
  for (let v = 0; v <= max * 1.0001; v += step) ticks.push(Number(v.toFixed(10)))
  return ticks
}

const W = 460, H = 330
const M = { l: 56, r: 16, t: 18, b: 46 }
const IW = W - M.l - M.r
const IH = H - M.t - M.b

export function pointColor(lambdaM) {
  const rgb = wavelengthToRGB(lambdaM) || [255, 179, 102]
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`
}

/* ---- the recipe: one measurement as three pictures, not a paragraph ----
   1 change ONE dial (a lock sits on the one to hold still)
   2 hunt the edge (two blobs to "just barely two")
   3 record (the dot lands on the plot)
   The current step glows; the counters under step 1 show what the law
   still needs. */

const Lock = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M2 3.2 v-0.8 a2.6 2.6 0 0 1 5.2 0 v0.8" fill="none"
      stroke="var(--ink-soft)" strokeWidth="1.4" />
    <rect x="0.4" y="3.2" width="8.4" height="6.2" rx="1.5" fill="var(--ink-soft)" />
  </g>
)

const Dial = ({ cx, color, label, varying, held }) => (
  <g opacity={held ? 0.4 : 1}>
    {varying && (
      <circle cx={cx} cy="17" r="13" fill="none" stroke={`var(${color})`}
        strokeDasharray="3 3" opacity="0.8" className="recipe-vary-ring" />
    )}
    <circle cx={cx} cy="17" r="9" fill="none" stroke={`var(${color})`} strokeWidth="1.6" />
    <text x={cx} y="21" textAnchor="middle" className="recipe-glyph-text"
      fill={`var(${color})`}>{label}</text>
    {held && <Lock x={cx + 5} y={0} />}
  </g>
)

/* the destination tile: why the loop repeats — dots landing on one line */
const GoalGlyph = () => (
  <>
    <path d="M10 28 L54 7" fill="none" stroke="var(--theta)"
      strokeWidth="1.6" strokeDasharray="4 3" />
    <circle cx="16" cy="25" r="3" fill="var(--paper)" />
    <circle cx="27" cy="20" r="3" fill="var(--paper)" />
    <circle cx="38" cy="14.5" r="3" fill="var(--paper)" />
    <circle cx="49" cy="9.5" r="3" fill="var(--paper)" />
  </>
)

export function Recipe({ vary, step, counts }) {
  const steps = [
    {
      label: vary === 'any' ? 'change any dial' : 'change one dial',
      sub: `D ${Math.min(counts.D, 3)}/3 · λ ${Math.min(counts.L, 2)}/2`,
      glyph: (
        <>
          <Dial cx={18} color="--aperture" label="D"
            varying={vary === 'D' || vary === 'any'} held={vary === 'lambda'} />
          <Dial cx={46} color="--lambda" label="λ"
            varying={vary === 'lambda' || vary === 'any'} held={vary === 'D'} />
        </>
      ),
    },
    {
      label: 'hunt the edge',
      glyph: (
        <>
          <circle cx="25" cy="12" r="7.5" fill="none" stroke="var(--paper)" strokeWidth="1.4" />
          <circle cx="38" cy="12" r="7.5" fill="none" stroke="var(--paper)" strokeWidth="1.4" />
          <path d="M8 30 C14 18, 20 17, 27 22 C30 24, 34 24, 37 22 C44 17, 50 18, 56 30"
            fill="none" stroke="var(--theta)" strokeWidth="1.6" />
        </>
      ),
    },
    {
      label: 'record',
      glyph: (
        <>
          <path d="M14 5 v22 h38" fill="none" stroke="var(--line-strong)" strokeWidth="1.4" />
          <circle cx="35" cy="15" r="4.5" fill="var(--theta)" />
          <circle cx="35" cy="15" r="8.5" fill="none" stroke="var(--theta)"
            strokeDasharray="2 3" opacity="0.6" />
        </>
      ),
    },
  ]
  return (
    <div className="recipe" role="list" aria-label="How to take one measurement, and what it builds toward">
      {steps.map((s, i) => (
        <Fragment key={s.label}>
          {i > 0 && <span className="recipe-arrow" aria-hidden="true">→</span>}
          <div role="listitem"
            className={`recipe-step ${step === i + 1 ? 'is-active' : ''}`}
            aria-current={step === i + 1 ? 'step' : undefined}>
            <svg className="recipe-glyph" viewBox="0 0 64 34" aria-hidden="true">{s.glyph}</svg>
            <span className="recipe-label">{s.label}</span>
            {s.sub && <span className="recipe-counts numeric">{s.sub}</span>}
          </div>
        </Fragment>
      ))}
      {/* the loop's payoff: repeat until the dots confess a line */}
      <span className="recipe-arrow recipe-arrow-repeat" aria-hidden="true">⋯</span>
      <div role="listitem" className="recipe-goal">
        <svg className="recipe-glyph" viewBox="0 0 64 34" aria-hidden="true"><GoalGlyph /></svg>
        <span className="recipe-label">the law</span>
        <span className="recipe-counts numeric">edges {Math.min(counts.n, 6)}/6</span>
      </div>
    </div>
  )
}

/* The learner's scatter plot. No protocol drives it: the axis buttons are
   TOOLS, and they exist only once the learner's own data has earned them.
   Re-plots animate the same dots flying to new positions — the drama is
   that it was the same data all along.

   `current` is the instrument's live state, drawn as a hollow ghost dot
   with droplines: turn any dial and watch yourself move through the plot
   BEFORE recording anything. It is the learner's own setting — never data. */
/* which control the coach is pointing at, as a plain-language "where" so
   the banner text can end in an arrow toward the halo on the instrument */
const COACH_WHERE = {
  theta: { label: 'θ dial', arrow: '←' },
  aperture: { label: 'D dial', arrow: '←' },
  lambda: { label: 'λ dial', arrow: '←' },
  record: { label: 'record', arrow: '←' },
}

export default function LabPlot({
  points, mode, onMode, unlocked, fitSlope = null, onRetake, nudge = null,
  recipe = null, coach = null, question = null, current = null,
}) {
  const xOf = (p) =>
    mode === 'D' ? p.D
    : mode === 'invD' ? 1 / p.D
    : (p.lambdaM / p.D) * RAD_TO_ARCSEC

  const xMax = useMemo(() => {
    const m = Math.max(0.001, ...points.map(xOf), current ? xOf(current) : 0)
    return m * 1.15
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, mode, current])
  const yMax = useMemo(
    () => Math.max(0.12, ...points.map((p) => p.thetaArcsec), current ? current.thetaArcsec : 0) * 1.15,
    [points, current],
  )

  const px = (x) => M.l + (Math.min(x, xMax) / xMax) * IW
  const py = (y) => M.t + IH - (Math.min(y, yMax) / yMax) * IH

  const xLabel =
    mode === 'D' ? 'opening D (m)'
    : mode === 'invD' ? '1 / D (per metre)'
    : 'λ / D, as an angle (″)'

  const axes = [
    { key: 'D', label: 'D', on: true },
    { key: 'invD', label: '1 / D', on: unlocked.invD },
    { key: 'collapse', label: 'λ / D', on: unlocked.collapse },
  ]

  const clipLine = (slope) => {
    let x1 = xMax, y1 = slope * xMax
    if (y1 > yMax) { y1 = yMax; x1 = yMax / slope }
    return { x1, y1 }
  }
  // fitSlope is in radians per (λ/D in radians) = dimensionless; the collapse
  // x-axis is λ/D already converted to arcsec, so the line is y = slope · x.
  const showFit = fitSlope !== null && mode === 'collapse' && points.length >= 2

  return (
    <div className="labplot panel-inset">
      {/* the WHY: the one doubt this data is settling right now */}
      {question && (
        <div className={`quest ${question.done ? 'quest-done' : ''}`} key={question.text}>
          <span className="quest-badge" aria-hidden="true">{question.done ? '✓' : '?'}</span>
          <span className="quest-text">{question.text}</span>
        </div>
      )}

      {recipe && <Recipe vary={recipe.vary} step={recipe.step} counts={recipe.counts} />}

      {/* the coach: the explicit "do THIS now", pointing at the halo'd
         control on the instrument. It leads the first points by the hand
         and retires once the plot's own tools take over. */}
      {coach && (
        <div className={`coach coach-${coach.focus}`} role="status" key={coach.text}>
          <span className="coach-badge">{coach.step}</span>
          <span className="coach-text">{coach.text}</span>
          {COACH_WHERE[coach.focus] && (
            <span className="coach-point" aria-hidden="true">
              {COACH_WHERE[coach.focus].arrow} {COACH_WHERE[coach.focus].label}
            </span>
          )}
        </div>
      )}

      <div className="axis-picker">
        <span className="caption axis-picker-label">x-axis</span>
        {axes.filter((a) => a.on).map((a) => (
          <button
            key={a.key}
            className={`axis-btn numeric ${mode === a.key ? 'is-active' : ''} ${a.key !== 'D' ? 'axis-earned' : ''}`}
            onClick={() => onMode(a.key)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter plot of your threshold measurements">
        {niceTicks(yMax).map((t) => (
          <g key={`y${t}`}>
            <line x1={M.l} y1={py(t)} x2={W - M.r} y2={py(t)} className="plot-grid" />
            <text x={M.l - 8} y={py(t) + 4} className="plot-tick" textAnchor="end">{t}</text>
          </g>
        ))}
        {niceTicks(xMax).map((t) => (
          <text key={`x${t}`} x={px(t)} y={H - M.b + 18} className="plot-tick" textAnchor="middle">{t}</text>
        ))}
        <line x1={M.l} y1={M.t} x2={M.l} y2={H - M.b} className="plot-axis" />
        <line x1={M.l} y1={H - M.b} x2={W - M.r} y2={H - M.b} className="plot-axis" />
        <text key={`xl-${mode}`} x={M.l + IW / 2} y={H - 8} className="plot-label fade-in" textAnchor="middle">
          {xLabel}
        </text>
        <text transform={`translate(14 ${M.t + IH / 2}) rotate(-90)`}
          className="plot-label plot-label-theta" textAnchor="middle">
          threshold angle θ (″)
        </text>

        {showFit && (() => {
          const { x1, y1 } = clipLine(fitSlope)
          return (
            <line className="fade-in" x1={px(0)} y1={py(0)} x2={px(x1)} y2={py(y1)}
              stroke="var(--theta)" strokeWidth="2" opacity="0.9" />
          )
        })()}

        {current && (() => {
          const gx = px(xOf(current))
          const gy = py(current.thetaArcsec)
          const c = pointColor(current.lambdaM)
          return (
            <g className="plot-ghost" aria-hidden="true">
              <line x1={gx} y1={gy} x2={gx} y2={H - M.b} stroke={c} className="plot-ghost-drop" />
              <line x1={M.l} y1={gy} x2={gx} y2={gy} stroke={c} className="plot-ghost-drop" />
              <circle cx={gx} cy={gy} r="5.5" stroke={c} className="plot-ghost-dot" />
            </g>
          )
        })()}

        {points.map((p) => (
          <g
            key={p.id}
            className="plot-point"
            style={{ transform: `translate(${px(xOf(p))}px, ${py(p.thetaArcsec)}px)` }}
            onClick={() => onRetake && onRetake(p)}
          >
            <g className="plot-point-drop">
              <circle r="10" className="plot-point-halo" />
              <circle r="5" fill={pointColor(p.lambdaM)} stroke="var(--night-inset)" strokeWidth="1.5" />
            </g>
          </g>
        ))}

        {points.length === 0 && (
          <text x={M.l + IW / 2} y={current ? M.t + 18 : M.t + IH / 2} className="plot-empty" textAnchor="middle">
            {current
              ? 'the hollow dot is your telescope, live'
              : 'your edges land here'}
          </text>
        )}
      </svg>

      <div className="labplot-foot">
        {nudge
          ? <span className="caption plot-nudge fade-in" key={nudge}>{nudge}</span>
          : <span />}
        {points.length > 0 && onRetake && (
          <span className="caption labplot-hint">tap a dot to retake</span>
        )}
      </div>
    </div>
  )
}
