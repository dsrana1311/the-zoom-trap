import { isVisible, wavelengthToRGB, FALSE_COLOR } from '../physics/optics'
import { startScrub } from '../lib/scrub'

/* ==========================================================================
   FIG. 1 — THE INSTRUMENT
   A long refractor on an equatorial mount, drawn as an engraved plate:
   hairline strokes, hatched shading, brass accents. Not decoration — the
   moving parts ARE the physics:
     · the objective (front ellipse + light cone) widens with D
     · the receiver disc takes the color of λ
     · the knurled collar slides with zoom; the detector glows with exposure
   And the moving parts are the CONTROLS: pass a `drag` config and each part
   becomes grabbable — drag the objective taller to widen D, slide the
   filter along the spectrum, pull the collar to zoom. Keyboard and
   screen-reader access rides on the readout chips below the plate.
   ========================================================================== */

/* Aperture (m) → half-height of the objective, px. Log map, 50 mm → 10 px,
   10 m → 40 px. */
function apertureH(D) {
  const t = Math.log(D / 0.05) / Math.log(10 / 0.05)
  return 10 + 30 * Math.max(0, Math.min(1, t))
}

const T = { transition: 'all 500ms cubic-bezier(0.22,1,0.36,1)' }
const CY = 62 // optical axis

export default function Telescope({
  D, lambdaM, zoom, exposure,
  showFilter = false, showZoom = true, showExposure = true, aimedAtMoon = false,
  drag = {},
}) {
  const h = apertureH(D)
  const rgb = wavelengthToRGB(lambdaM) || FALSE_COLOR
  const filterColor = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`
  const collarX = 262 + ((zoom - 1) / 7) * 16
  const glow = Math.min(0.55, 0.08 + exposure * 0.09)

  /* invisible generous hit shape over a part; drag distance → value */
  const hit = (cfg, opts) => cfg && ({
    className: `plate-hit ${opts.axis === 'y' ? 'hit-y' : 'hit-x'}`,
    onPointerDown: (e) => startScrub(e, { ...cfg, ...opts }),
  })

  return (
    <svg className="schematic plate" viewBox="0 0 360 132" aria-label="Engraved side view of the telescope">
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <line x1="0" y1="0" x2="0" y2="5" className="hatch-line" />
        </pattern>
        <pattern id="knurl" width="2.6" height="8" patternUnits="userSpaceOnUse">
          <line x1="1.3" y1="0" x2="1.3" y2="8" className="knurl-line" />
        </pattern>
      </defs>

      {/* ---- engraved sky: a few pinpoint stars, or the Moon when aimed ---- */}
      <g className="plate-sky" aria-hidden="true">
        {aimedAtMoon
          ? <g>
              <circle cx="26" cy="22" r="9" className="plate-moon" />
              <circle cx="23" cy="20" r="2" className="plate-moon-crater" />
              <circle cx="29" cy="25" r="1.3" className="plate-moon-crater" />
            </g>
          : <g>
              <path d="M 26 16 l 1.4 4.6 4.6 1.4 -4.6 1.4 -1.4 4.6 -1.4 -4.6 -4.6 -1.4 4.6 -1.4 Z" className="plate-star" />
              <circle cx="52" cy="34" r="1" className="plate-star" />
              <circle cx="14" cy="42" r="0.8" className="plate-star" />
            </g>}
      </g>

      {/* ---- incoming light, gathered by the full width of the opening ---- */}
      <g style={T}>
        <line x1="4" y1={CY - h * 0.92} x2="38" y2={CY - h * 0.92} className="ray" style={T} />
        <line x1="4" y1={CY + h * 0.92} x2="38" y2={CY + h * 0.92} className="ray" style={T} />
        <line x1="38" y1={CY - h * 0.92} x2="252" y2={CY - 2} className="ray ray-inner" style={T} />
        <line x1="38" y1={CY + h * 0.92} x2="252" y2={CY + 2} className="ray ray-inner" style={T} />
      </g>

      {/* ---- dew shield + tube ---- */}
      <path d={`M 40 ${CY - h - 3} L 84 ${CY - h - 3} L 84 ${CY + h + 3} L 40 ${CY + h + 3}`}
        className="plate-line" fill="none" style={T} />
      <path d={`M 84 ${CY - h - 3} L 88 ${CY - h + 1} L 252 ${CY - 13} L 252 ${CY + 13} L 88 ${CY + h - 1} L 84 ${CY + h + 3} Z`}
        className="tube" style={T} />
      {/* hatched shading along the tube's underbelly */}
      <path d={`M 88 ${CY + h * 0.45} L 252 ${CY + 6} L 252 ${CY + 13} L 88 ${CY + h - 1} Z`}
        fill="url(#hatch)" style={T} />
      {/* engraved rings along the tube */}
      {[112, 148, 186, 222].map((x) => {
        const f = (x - 88) / (252 - 88)
        const hh = (h - 1) * (1 - f) + 13 * f
        return <line key={x} x1={x} y1={CY - hh} x2={x} y2={CY + hh} className="plate-ring" style={T} />
      })}

      {/* ---- the objective — THE opening; blue is D's pigment ---- */}
      {drag.aperture?.pulse && (
        <ellipse cx="40" cy={CY} rx="11" ry={h + 8} className="part-pulse" style={T} />
      )}
      <ellipse cx="40" cy={CY} rx="6.5" ry={h + 3} className="aperture-ring" style={T} />
      <ellipse cx="40" cy={CY} rx="3.4" ry={(h + 3) * 0.62} className="aperture-glass" style={T} />
      <text x="42" y="128" className="part-label" textAnchor="middle">objective</text>
      {/* visible handle: this part drags (up = wider) */}
      {drag.aperture && (
        <g className="plate-handle" style={T} transform={`translate(40 ${CY - h - 8})`}>
          <path d="M-4 0 L0 -4.5 L4 0" />
          <path d="M-4 -6 L0 -10.5 L4 -6" opacity="0.45" />
        </g>
      )}
      {!drag.aperture && <circle cx="40" cy={CY - h - 10} r="3" fill="var(--aperture)" style={T} />}

      {/* ---- finder scope ---- */}
      <g className="plate-line-g">
        <rect x="176" y={CY - 30} width="44" height="8" rx="2.5" className="finder" />
        <ellipse cx="176" cy={CY - 26} rx="2" ry="4.6" className="plate-line" fill="none" />
        <line x1="186" y1={CY - 22} x2="186" y2={CY - 15} className="plate-line" />
        <line x1="210" y1={CY - 22} x2="210" y2={CY - 16} className="plate-line" />
      </g>

      {/* ---- receiver / filter wheel — λ's pigment lives here ---- */}
      {showFilter && (
        <g>
          {drag.lambda?.pulse && (
            <circle cx="238" cy={CY - 22} r="17" className="part-pulse"
              style={{ '--pulse-color': 'var(--lambda)' }} />
          )}
          <circle cx="238" cy={CY - 22} r="12.5" className="filter-rim" />
          <circle cx="238" cy={CY - 22} r="9" fill={filterColor} className="filter-disc" />
          {!isVisible(lambdaM) && (
            <circle cx="238" cy={CY - 22} r="9" fill="none" className="filter-falsecolor" />
          )}
          <line x1="238" y1={CY - 9.5} x2="238" y2={CY - 4} className="plate-line" />
          <text x="266" y={CY - 34} className="part-label">receiver</text>
          {/* visible handle: the disc slides along the spectrum */}
          {drag.lambda && (
            <g className="plate-handle plate-handle-lambda"
              transform={`translate(238 ${CY - 38.5})`}>
              <path d="M-6 -3.5 L-10 0 L-6 3.5" />
              <path d="M6 -3.5 L10 0 L6 3.5" />
            </g>
          )}
        </g>
      )}

      {/* ---- focuser, drawtube, knurled zoom collar, eyepiece ---- */}
      <rect x="252" y={CY - 13} width="16" height="26" rx="2" className="housing" />
      <circle cx="260" cy={CY + 19} r="4.2" className="knob" />
      <circle cx="260" cy={CY + 19} r="1.2" className="knob-dot" />
      <rect x="268" y={CY - 8} width="34" height="16" rx="2" className="housing-light" />
      {showZoom && (
        <g style={T}>
          <rect x={collarX} y={CY - 11} width="11" height="22" rx="2.5" className="collar" style={T} />
          <rect x={collarX} y={CY - 11} width="11" height="22" rx="2.5" fill="url(#knurl)" style={T} />
          <text x="284" y={CY - 18} className="part-label" textAnchor="middle">zoom</text>
        </g>
      )}
      <rect x="302" y={CY - 6} width="8" height="12" rx="1.5" className="housing-light" />

      {/* ---- detector, glowing with exposure ---- */}
      <rect x="312" y={CY - 15} width="30" height="30" rx="5" className="housing" />
      <circle cx="327" cy={CY} r={5 + exposure * 1.5} fill="var(--paper)" opacity={glow} style={T} />
      <circle cx="327" cy={CY} r="3.4" fill="var(--paper)" opacity="0.85" />
      {showExposure && <text x="327" y="128" className="part-label" textAnchor="middle">detector</text>}

      {/* ---- plate caption ---- */}
      <text x="354" y="14" className="plate-caption" textAnchor="end">FIG. 1 · THE INSTRUMENT</text>

      {/* ---- grab handles: invisible, generous, last = on top ---- */}
      {drag.aperture && (
        <rect x="22" y="4" width="36" height="116"
          {...hit(drag.aperture, { axis: 'y', spanPx: 150 })} />
      )}
      {showFilter && drag.lambda && (
        <circle cx="238" cy={CY - 22} r="16"
          {...hit(drag.lambda, { axis: 'x', spanPx: 210 })} />
      )}
      {showZoom && drag.zoom && (
        <rect x="256" y={CY - 16} width="42" height="32"
          {...hit(drag.zoom, { axis: 'x', spanPx: 140 })} />
      )}
      {showExposure && drag.exposure && (
        <rect x="310" y={CY - 17} width="34" height="34"
          {...hit(drag.exposure, { axis: 'y', spanPx: 140 })} />
      )}
    </svg>
  )
}
