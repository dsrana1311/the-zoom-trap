import { useEffect } from 'react'
import { Recipe } from './LabPlot'

/* ==========================================================================
   The help sheet — one tap from "lost" back to "here is the one move".
   Opened by the ? button in the topbar on any screen, and opened once
   automatically when the lab begins (the WHY of the experiment must land
   before the first point is plotted). Never more than: why, the loop in
   pictures, and the exact move to make right now.
   ========================================================================== */

/* per-screen "how", one short line each — shown only inside the help sheet */
const HOW = {
  intro: 'press begin, the lesson opens one screen at a time.',
  trap: 'drag the zoom slider all the way right, and watch the “smallest detail” chip.',
  atom: 'nothing to operate here, when the idea lands, continue.',
  opening: 'drag anything glowing blue, the telescope’s front ring, or the D chip.',
  angle: 'drag a star sideways (sky strip or eyepiece) and watch the gold meter.',
  puzzle: 'compare the two telescopes, then continue.',
  color: 'drag the coral color dial to the right, past red, watch the pair.',
  wave: 'move either slider and watch the fan of waves open and close.',
  judgment: 'every glowing dial moves the needle, park it in the gold zone and hold.',
  number: 'read your number, then continue.',
  naming: 'read the receipts, then continue.',
  debt: 'drag the opening slider until the verdict chip says “legible”.',
}

export default function HelpOverlay({
  stepId, move, stepDone, nextLabel, recipe, question, onClose,
}) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const lab = stepId === 'lab'

  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true"
      aria-label="Help, what to do now">
      <div className="overlay-card" onClick={(e) => e.stopPropagation()}>
        <div className="eyebrow">{lab ? 'the lab, your experiment' : 'what to do here'}</div>

        {lab ? (
          <>
            <p className="prompt">
              {recipe && !question?.done
                ? 'is the edge a law, or luck?'
                : 'your data has spoken.'}
            </p>
            {recipe && (
              <>
                <p className="caption overlay-why">
                  One caught edge could be luck. Catch <b>six</b>, three
                  openings, two colors, and the dots either scatter, or line
                  up and betray the law.
                </p>
                <Recipe vary={recipe.vary} step={recipe.step} counts={recipe.counts} />
              </>
            )}
            <div className="help-now">
              <span className="help-now-label">right now</span>
              <span className="help-now-move">
                {stepDone && nextLabel ? `press “${nextLabel}”` : move}
              </span>
            </div>
          </>
        ) : (
          <>
            <p className="prompt">
              {stepDone
                ? nextLabel
                  ? <>done here, press <b>“{nextLabel}”</b></>
                  : '✦ the debt is paid, the lesson is complete.'
                : move || HOW[stepId]}
            </p>
            {!stepDone && move && HOW[stepId] && (
              <p className="caption overlay-why">{HOW[stepId]}</p>
            )}
          </>
        )}

        <button className="btn overlay-close" onClick={onClose} autoFocus>
          got it →
        </button>
      </div>
    </div>
  )
}
