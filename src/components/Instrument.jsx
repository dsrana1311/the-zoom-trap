import SkyView from './SkyView'
import MoonView from './MoonView'
import CrossSectionChart from './CrossSectionChart'
import Telescope from './Telescope'
import Slider from './Slider'
import ScrubChip from './ScrubChip'
import EdgeMeter from './EdgeMeter'
import { clamp01, toT, fromT, startScrub, trackPointer } from '../lib/scrub'
import {
  isVisible, formatAngleArcsec, formatWavelength,
  formatAperture, bandName, thetaMinRad, thetaMinArcsec,
} from '../physics/optics'

const MOON_DIST_M = 3.844e8

const fmtZoom = (m) =>
  m >= 1e6 ? `${(m / 1e6).toFixed(1)} million`
  : m >= 1000 ? `${Math.round(m / 1000)},000`
  : `${Math.round(m)}`

const fmtMeters = (v) =>
  v >= 1000 ? `${(v / 1000).toPrecision(3)} km`
  : v >= 1 ? `${Math.round(v)} m`
  : v >= 0.01 ? `${(v * 100).toFixed(0)} cm`
  : `${(v * 1000).toFixed(0)} mm`

export const MOON_FULL_FOV = 2400   // arcsec — the whole Moon with sky around it
export const MOON_PLAQUE_FOV = 0.00025 // arcsec — the plaque fills the eyepiece
export const MOON_MAX_MAG = MOON_FULL_FOV / MOON_PLAQUE_FOV

/* The persistent instrument. One telescope for the whole lesson: it fails
   at the Moon, splits the stars, runs the lab, and finally explains itself.
   Everything is sized so the eyepiece and the dials share one screen. */
export default function Instrument({ mode = 'stars', tel, onChange, fovArcsec, ui, onRecord }) {
  const { D, lambdaM, zoom, exposure, sepArcsec, moonFov } = tel
  const visible = isVisible(lambdaM)
  const moon = mode === 'moon'

  const sepRange = ui.sepRange || [0.15, 4]
  const gap = 16 + 96 * clamp01(toT(sepArcsec, sepRange[0], sepRange[1], true))
  const starsLive = ui.sepCtl
  const setSep = (v) => onChange({ sepArcsec: v })

  /* one config for every θ control surface: stars, eyepiece, readout, chip */
  const sepCfg = { value: sepArcsec, min: sepRange[0], max: sepRange[1], log: true, onChange: setSep }

  return (
    <div className="panel instrument">
      {/* ---- what the telescope is pointed at ---- */}
      {!ui.labMode && (
        moon ? (
          <div className="sky-strip sky-strip-moon">
            <span className="chip chip-target">Apollo 11 · Mare Tranquillitatis</span>
          </div>
        ) : (
          /* the TRUE separation lives on the sky — grab a star and move it;
             the glyph sticks to the pointer, the eyepiece answers. The WHOLE
             strip is the handle (the drag hint must never sit on dead ground) */
          <div
            className={`sky-strip ${starsLive ? 'sky-strip-live' : ''}`}
            aria-label="The sky: a pair of stars"
            onPointerDown={starsLive ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const cx = rect.left + rect.width / 2
              trackPointer(e, (x) => {
                const g = Math.max(16, Math.min(112, 2 * Math.abs(x - cx)))
                onChange({ sepArcsec: fromT((g - 16) / 96, sepRange[0], sepRange[1], true) })
              })
            } : undefined}
          >
            <div
              className={`sky-stars ${starsLive ? 'sky-stars-live' : ''} ${ui.sepPulse ? 'stars-pulse' : ''}`}
              aria-hidden="true"
            >
              <span className="star-glyph" style={{ transform: `translateX(${-gap / 2}px)` }} />
              <span className="star-glyph" style={{ transform: `translateX(${gap / 2}px)` }} />
              {ui.thetaReadout && <span className="sky-angle" style={{ width: gap - 8 }} />}
              {/* first-encounter cue: these stars drag */}
              {ui.sepPulse && (
                <svg className="sky-hint" viewBox="0 0 40 10" aria-hidden="true">
                  <path d="M4 5 H36 M4 5 l5 -3.5 M4 5 l5 3.5 M36 5 l-5 -3.5 M36 5 l-5 3.5" />
                </svg>
              )}
            </div>
          </div>
        )
      )}

      {/* ---- eyepiece ---- */}
      <div className="eyepiece-wrap">
        {moon ? (
          <MoonView
            D={D} lambdaM={lambdaM} fovArcsec={moonFov} exposure={exposure}
            size={224} internal={256}
          />
        ) : (
          /* grab a star blob and pull: drag away from center widens the pair */
          <div
            className={`eyepiece-drag ${ui.sepCtl ? 'is-live' : ''}`}
            onPointerDown={ui.sepCtl ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              const sign = e.clientX >= rect.left + rect.width / 2 ? 1 : -1
              startScrub(e, { ...sepCfg, axis: 'x', sign, spanPx: 260 })
            } : undefined}
          >
            <SkyView
              D={D} lambdaM={lambdaM} sepArcsec={sepArcsec} fovArcsec={fovArcsec}
              exposure={exposure} size={ui.labMode ? 192 : 208} internal={216}
              fieldStars={!ui.labMode}
              showScaleBar={true}
            />
          </div>
        )}
        {!moon && !visible && (
          <span className="chip chip-falsecolor eyepiece-chip">false color</span>
        )}
      </div>

      {/* ---- the trap, in numbers: zoom spins, real detail never moves ---- */}
      {moon && (
        <div
          className="moon-facts"
          role="status"
          aria-label="Zoom keeps rising, but the smallest real detail this opening can show never changes"
        >
          <span className="chip fact-zoom">
            zoom <b className="numeric">× {fmtZoom(MOON_FULL_FOV / moonFov)}</b>
          </span>
          <span className="chip fact-frozen">
            smallest detail <b className="numeric">
              ≈ {fmtMeters(thetaMinRad(lambdaM, D) * MOON_DIST_M)}</b>, at any zoom
          </span>
          <span className="chip chip-theta fact-target">
            the letters <b className="numeric">16 mm</b>
          </span>
        </div>
      )}

      {/* ---- the edge meter: merged | edge | two — aim the needle.
           Once θ is in the learner's hands the needle is a true playhead:
           dragging it moves the pair (same dial, one more honest surface) ---- */}
      {!moon && ui.edgeMeter && (
        <EdgeMeter
          ratio={ui.edgeMeter.ratio}
          target={ui.edgeMeter.target}
          hold={ui.edgeMeter.hold}
          onScrub={ui.sepCtl ? (r) => {
            const v = r * thetaMinArcsec(lambdaM, D)
            setSep(Math.min(sepRange[1], Math.max(sepRange[0], v)))
          } : null}
        />
      )}

      {!moon && ui.thetaReadout && !ui.labMode && (
        <div
          className={`theta-readout ${ui.sepCtl ? 'theta-scrub' : ''} ${ui.sepPulse ? 'pulse-once chip-demo' : ''}`}
          style={{ '--t': `${(clamp01(toT(sepArcsec, sepRange[0], sepRange[1], true)) * 100).toFixed(1)}%` }}
          onPointerDown={ui.sepCtl ? (e) => {
            if (e.target.tagName === 'INPUT') return
            startScrub(e, { ...sepCfg, spanPx: 240 })
          } : undefined}
        >
          <span className="theta-readout-label">
            {ui.sepCtl && (
              <svg className="scrub-grip" viewBox="0 0 14 10" aria-hidden="true">
                <path d="M4.5 1.5 L1.5 5 L4.5 8.5 M9.5 1.5 L12.5 5 L9.5 8.5"
                  fill="none" stroke="currentColor" strokeWidth="1.5"
                  strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            angle apart{ui.useSymbols ? <> · <span className="theta-symbol">θ</span></> : ''}
          </span>
          <span className="theta-readout-value numeric">{formatAngleArcsec(sepArcsec, 2)}</span>
          {ui.sepCtl && (
            <input
              type="range" className="scrub-input" min={0} max={1000}
              value={Math.round(clamp01(toT(sepArcsec, sepRange[0], sepRange[1], true)) * 1000)}
              aria-label={ui.useSymbols ? 'angle apart · θ' : 'angle apart'}
              onChange={(e) => setSep(fromT(Number(e.target.value) / 1000, sepRange[0], sepRange[1], true))}
            />
          )}
        </div>
      )}

      {!moon && ui.xsection && (
        <CrossSectionChart D={D} lambdaM={lambdaM} sepArcsec={sepArcsec} fovArcsec={fovArcsec} />
      )}

      {/* the record button arms when the needle sits in the gold zone —
           but never twice at the same machine setting: after each catch it
           demands the dial the recipe asks for, killing the same-point loop */}
      {ui.recordCtl && (
        <button
          className={`btn btn-record ${ui.edge?.ok && !ui.edge?.needDial ? 'btn-armed' : 'btn-record-wait'} ${ui.coach === 'record' ? 'btn-coach' : ''}`}
          disabled={!ui.edge?.ok || ui.edge?.needDial}
          onClick={onRecord}
        >
          {ui.edge?.needDial
            ? <>✓ plotted, now change{' '}
                <b className={ui.edge.dial === 'lambda' ? 'q-lambda' : 'q-aperture'}>
                  {ui.edge.dial === 'lambda' ? 'λ' : 'D'}
                </b></>
            : ui.edge?.ok ? '● record this edge' : 'park the needle in gold ↑'}
        </button>
      )}

      {/* ---- the machine: its moving parts are the controls.
           In the lab the plate retires — the chips carry every dial, and
           the vertical budget belongs to the plot. ---- */}
      {!ui.labMode && (
        <Telescope
          D={D} lambdaM={lambdaM} zoom={moon ? 1 + 7 * (Math.log(MOON_FULL_FOV / moonFov) / Math.log(MOON_MAX_MAG)) : zoom}
          exposure={exposure}
          showFilter={ui.lambdaCtl}
          showZoom={ui.zoomCtl || moon} showExposure={moon}
          aimedAtMoon={moon}
          drag={moon ? {} : {
            aperture: ui.apertureCtl ? {
              value: D, min: 0.05, max: ui.apertureMax || 0.5, log: true,
              onChange: (v) => onChange({ D: v }), pulse: ui.apPulse,
            } : null,
            lambda: ui.lambdaCtl ? {
              value: lambdaM, min: 400e-9, max: ui.lambdaExtended ? 0.21 : 700e-9, log: true,
              onChange: (v) => onChange({ lambdaM: v }), pulse: ui.lambdaPulse,
            } : null,
            zoom: ui.zoomCtl ? { value: zoom, min: 1, max: 8, onChange: (v) => onChange({ zoom: v }) } : null,
          }}
        />
      )}

      {/* ---- controls ----
           Moon: real sliders — the cold open must be zero-friction.
           Stars: the plate's parts are the controls; these chips are the
           readouts, and each chip scrubs too (and carries keyboard access). */}
      {moon ? (
        <div className="ctl-grid">
          <div className="ctl-row-full">
            <Slider
              label="zoom" value={MOON_FULL_FOV / moonFov} min={1} max={MOON_MAX_MAG} log
              onChange={(m) => onChange({ moonFov: MOON_FULL_FOV / m })}
              color="--merged"
              format={(m) => `× ${m >= 1e6 ? `${(m / 1e6).toFixed(1)} million` : m >= 1000 ? `${Math.round(m / 1000)},000` : Math.round(m)}`}
              pulse={ui.moonZoomPulse}
            />
          </div>
          <div className="ctl-row-full">
            <Slider
              label="exposure" value={exposure} min={0.3} max={5} log
              onChange={(v) => onChange({ exposure: v })}
              color="--merged" format={(v) => `× ${v.toFixed(1)}`}
            />
          </div>
        </div>
      ) : (
        <div className="ctl-chips">
          {ui.apertureCtl && (
            <ScrubChip
              label={ui.useSymbols ? 'D' : 'opening'}
              ariaLabel={ui.useSymbols ? 'opening · D' : 'opening'}
              value={D} min={0.05} max={ui.apertureMax || 0.5} log
              onChange={(v) => onChange({ D: v })}
              color="--aperture" format={formatAperture}
              pulse={ui.apPulse} coach={ui.coach === 'aperture'} spanPx={150}
            />
          )}
          {ui.lambdaCtl && (
            <ScrubChip
              label={ui.useSymbols ? 'λ' : 'color'}
              ariaLabel={ui.useSymbols ? 'wavelength · λ' : 'color of light'}
              value={lambdaM} min={400e-9} max={ui.lambdaExtended ? 0.21 : 700e-9} log
              onChange={(v) => onChange({ lambdaM: v })}
              color="--lambda" format={formatWavelength}
              sub={ui.lambdaExtended ? bandName(lambdaM) : null}
              pulse={ui.lambdaPulse} coach={ui.coach === 'lambda'} spanPx={ui.lambdaExtended ? 220 : 160}
            />
          )}
          {ui.labMode && ui.sepCtl && (
            <ScrubChip
              label="θ" ariaLabel="angle apart · θ"
              value={sepArcsec} min={sepRange[0]} max={sepRange[1]} log
              onChange={setSep}
              color="--theta" format={(v) => formatAngleArcsec(v)}
              demo={ui.sepDemo} coach={ui.coach === 'theta'} spanPx={260}
            />
          )}
          {ui.zoomCtl && (
            <ScrubChip
              label="zoom" value={zoom} min={1} max={8}
              onChange={(v) => onChange({ zoom: v })}
              color="--merged" format={(v) => `× ${v.toFixed(1)}`} spanPx={140}
            />
          )}
        </div>
      )}
    </div>
  )
}
