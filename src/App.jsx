import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Instrument, { MOON_FULL_FOV } from './components/Instrument'
import LawCard, { LawEq } from './components/LawCard'
import CompareCards from './components/CompareCards'
import LetterToDots from './components/LetterToDots'
import WaveTank from './components/WaveTank'
import LabPlot from './components/LabPlot'
import FormulaReveal from './components/FormulaReveal'
import HelpOverlay from './components/HelpOverlay'
import Capstone, { LETTER_AS } from './components/Capstone'
import { clamp01 } from './lib/scrub'
import {
  thetaMinArcsec, fitSlopeThroughOrigin, ARCSEC_TO_RAD, formatAngleArcsec,
} from './physics/optics'

const MAX_POINTS = 24

/* how long a lit door waits before it starts calling (ms) — sized to the
   reading on that screen. Interactive screens count from the moment the
   work is done (the realization line deserves its beat first). */
const NUDGE_MS = {
  intro: 3000, trap: 4500, atom: 7000, opening: 4500, angle: 4000,
  puzzle: 8000, color: 4500, wave: 5000, judgment: 1400, lab: 5000,
  number: 7000, naming: 12000,
}

/* once a screen's work is done, a line that stays glued to the instrument
   and points at the now-lit door — the win flash is brief, this does not
   fade, so the "you did it → go here" is never lost between the far-left
   realization and the far-right door. */
const DONE_HINT = {
  judgment: 'you found the edge, now press “open the lab →” to catch it in numbers',
}

/* One line on screen per step: the question until it's answered, then the
   realization. Never both. */
function Line({ turned = false, q, r, className = '' }) {
  const text = turned && r ? r : q
  return (
    <p key={turned && r ? 'r' : 'q'}
      className={`prompt ${turned && r ? 'fade-in beat-realization' : ''} ${className}`}>
      {text}
    </p>
  )
}

/* ==========================================================================
   The lesson as a single path. One screen at a time; each screen holds
   exactly one idea, one interactive thing, and one door out. Nothing is
   discovered by scrolling: the move is written at the instrument, and the
   "continue" button lights up the moment the move is done. Fixed places
   for everything — progress and the law on top, the action in the middle,
   the door at the bottom — so the eyes never have to hunt.
   ========================================================================== */
const STEP_IDS = [
  'intro', 'trap', 'atom', 'opening', 'angle', 'puzzle',
  'color', 'wave', 'judgment', 'lab', 'number', 'naming', 'debt',
]

export default function App() {
  /* ---- the one telescope ---- */
  const [mode, setMode] = useState('moon') // where it's pointed
  const [tel, setTel] = useState({
    D: 0.6, lambdaM: 550e-9, zoom: 1, exposure: 1,
    sepArcsec: 1.2, moonFov: MOON_FULL_FOV,
  })
  const patch = useCallback((p) => setTel((t) => ({ ...t, ...p })), [])

  /* ---- where the learner stands on the path ---- */
  const [step, setStep] = useState(0)
  const stepId = STEP_IDS[step]

  /* ---- pedagogical state ---- */
  const [fl, setFl] = useState({
    moonZoomed: false,     // pushed past the detail floor in the cold open
    starsSeen: false,
    apertureUnlocked: false,
    resolvedOnce: false,
    mergedAgain: false,
    splitAgain: false,
    lambdaUnlocked: false,
    wentBeyond: false,
    mergedByLambda: false,
    waveSeen: false,
    wavePlayed: false,
    act3Seen: false,
    practiced: false,
    labReady: false,
    labBriefed: false,
    namedSeen: false,
    plaqueRead: false,
  })
  /* no-op guard: setting a flag that is already set must not re-render
     (effects that fire on every render would otherwise loop) */
  const up = useCallback((p) => setFl((f) => {
    for (const k in p) if (f[k] !== p[k]) return { ...f, ...p }
    return f
  }), [])
  const flRef = useRef(fl)
  flRef.current = fl

  /* ---- the learner's lab: their points, their tools ---- */
  const [lab, setLab] = useState({ points: [], mode: 'D', visitedInvD: false, collapsed: false })

  /* ---- derived physics ---- */
  const thetaMin = thetaMinArcsec(tel.lambdaM, tel.D)
  const ratio = tel.sepArcsec / thetaMin
  const beat4Done = fl.mergedAgain && fl.splitAgain
  const beat5Done = fl.wentBeyond && fl.mergedByLambda
  const inLab = fl.labReady && stepId === 'lab'

  const slope = useMemo(() => {
    if (lab.points.length < 2) return null
    return fitSlopeThroughOrigin(
      lab.points.map((p) => ({ x: p.lambdaM / p.D, y: p.thetaArcsec * ARCSEC_TO_RAD })),
    )
  }, [lab.points])

  /* ---- what the data has earned ---- */
  const { distinctD, distinctL } = useMemo(() => ({
    distinctD: new Set(lab.points.map((p) => p.D.toPrecision(3))).size,
    distinctL: new Set(lab.points.map((p) => Math.round(p.lambdaM * 1e9 / 20))).size,
  }), [lab.points])
  const invDUnlocked = lab.points.length >= 3 && distinctD >= 3
  const collapseUnlocked = lab.visitedInvD && distinctL >= 2 && lab.points.length >= 6
  const namingUnlocked = lab.collapsed && lab.points.length >= 6

  /* fit looseness — rms relative residual against their own line */
  const fitLoose = useMemo(() => {
    if (!slope || lab.points.length < 4) return false
    let s = 0
    for (const p of lab.points) {
      const pred = slope * (p.lambdaM / p.D)
      s += ((p.thetaArcsec * ARCSEC_TO_RAD - pred) / pred) ** 2
    }
    return Math.sqrt(s / lab.points.length) > 0.14
  }, [slope, lab.points])

  /* ---- where is the pair, relative to the edge? ---- */
  const atEdge = ratio >= 0.85 && ratio <= 1.35

  /* ---- the law so far: one line in the topbar that upgrades as each
     piece is earned. The lesson's takeaway, always on screen. ---- */
  const lawStage =
    !fl.moonZoomed ? 0
    : !fl.starsSeen ? 1
    : !fl.resolvedOnce ? 2
    : !beat5Done ? 3
    : !fl.labReady ? 4
    : !namingUnlocked ? 5
    : !fl.namedSeen ? 6
    : 7

  /* ---- instant feedback: when a discovery lands, flash it at the point
     of action (the move line), before the next move takes over ---- */
  const [win, setWin] = useState(null)
  const winsRef = useRef(null)
  useEffect(() => {
    const cur = {
      moonZoomed: 'ten million ×, zero new detail',
      resolvedOnce: 'wider opening, the blob split',
      mergedAgain: 'same stars, the angle did that',
      splitAgain: 'the edge is an angle',
      mergedByLambda: 'longer waves, fatter blur',
      practiced: 'that judgment is the experiment',
      plaqueRead: 'the plaque, read, with your law',
    }
    const state = {
      moonZoomed: fl.moonZoomed, resolvedOnce: fl.resolvedOnce,
      mergedAgain: fl.mergedAgain, splitAgain: fl.splitAgain,
      mergedByLambda: fl.mergedByLambda, practiced: fl.practiced,
      plaqueRead: fl.plaqueRead,
    }
    const prev = winsRef.current
    if (prev) {
      for (const k in state) {
        if (state[k] && !prev[k] && cur[k]) { setWin(cur[k]); break }
      }
    }
    winsRef.current = state
  }, [fl])
  useEffect(() => {
    if (!win) return
    const t = setTimeout(() => setWin(null), 2600)
    return () => clearTimeout(t)
  }, [win])

  /* ---- the door calls: once a screen's work is done and its reading-beat
     has passed, the continue button blinks until it is pressed ---- */
  const [nudgeNext, setNudgeNext] = useState(false)
  useEffect(() => { setNudgeNext(false) }, [step])

  /* ---- screen-9 rescue: flailing at dials without finding gold ---- */
  const [stuck, setStuck] = useState(false)
  /* the hold: while the needle sits in gold on the judgment screen, a bar
     fills over ~1.3 s so "hold it" reads as a countdown, not a mystery ---- */
  const [holdT, setHoldT] = useState(0)

  /* ---- the help sheet: the ? button, and the lab's one-time briefing ---- */
  const [helpOpen, setHelpOpen] = useState(false)

  /* ---- the law card lags one flight behind the physics: each upgrade is
     carried from the point of action up to the topbar by a flying copy,
     so the far-away card is never upgraded out of sight ---- */
  const [lawShown, setLawShown] = useState(0)
  const [lawFlight, setLawFlight] = useState(null)
  const lawAnchorRef = useRef(null)
  const prevLawRef = useRef(0)
  useEffect(() => {
    const prev = prevLawRef.current
    if (lawStage === prev) return
    prevLawRef.current = lawStage
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const toEl = lawAnchorRef.current
    const fromEl = document.querySelector('.move-line')
      || document.querySelector('.workbench')
      || document.querySelector('.step-inner')
    if (lawStage < prev || reduce || !toEl || !fromEl) {
      setLawFlight(null)
      setLawShown(lawStage)
      return
    }
    const a = fromEl.getBoundingClientRect()
    const b = toEl.getBoundingClientRect()
    const x = a.left + a.width / 2
    const y = a.top + a.height / 2
    setLawFlight({
      stage: lawStage, x, y,
      dx: b.left + b.width / 2 - x,
      dy: b.top + b.height / 2 - y,
    })
    const t = setTimeout(() => {
      setLawShown(lawStage)
      setLawFlight(null)
    }, 950)
    return () => clearTimeout(t)
  }, [lawStage])

  const onPlaqueRead = useCallback(() => up({ plaqueRead: true }), [up])

  /* ---- the lab's standing order: always exactly one next move ---- */
  const mission = !fl.labReady ? null
    : lab.points.length >= MAX_POINTS ? 'plot full, tap a dot to retake it'
    : lab.points.length === 0 ? 'find the edge, then press record'
    : distinctD < 3 ? 'new opening, same hunt'
    : !lab.visitedInvD ? 'press the new 1/D axis, watch your dots fly'
    : distinctL < 2 ? 'now hunt in a new color'
    : !lab.collapsed && collapseUnlocked ? 'press λ/D, every color should agree'
    : !lab.collapsed ? 'keep hunting edges in this color'
    : lab.points.length < 6 ? 'six edges make a law'
    : fitLoose ? 'doubt a dot? tap it to retake'
    : 'your data has spoken, continue'

  /* ---- the lab recipe: which dial to move, which step you're on ---- */
  const lastPt = lab.points[lab.points.length - 1]
  const machineMoved = !lastPt
    || Math.abs(Math.log(tel.D / lastPt.D)) > 0.02
    || Math.abs(Math.log(tel.lambdaM / lastPt.lambdaM)) > 0.02
  const vary = !fl.labReady || lab.points.length === 0 ? null
    : distinctD < 3 ? 'D'
    : distinctL < 2 ? 'lambda'
    : 'any'
  const recipe = fl.labReady && !namingUnlocked ? {
    vary,
    step: vary && vary !== 'any' && !machineMoved ? 1 : atEdge ? 3 : 2,
    counts: { D: distinctD, L: distinctL, n: lab.points.length },
  } : null

  /* the same-point trap: recording twice without touching a dial adds
     nothing — the record button itself refuses, and names the dial */
  const needDial = inLab && !machineMoved && lab.points.length > 0
    && !namingUnlocked && (vary === 'D' || vary === 'lambda')

  /* ---- the lab coach: an explicit, always-on "do THIS now" for the first
     handful of points, with a halo on the exact control to touch. It
     spells out the loop the user must otherwise reverse-engineer:
       θ into gold → record · change D → θ into gold → record (×3) ·
       change λ → θ into gold → record (×3).
     Once the axes are earned the plot's own tools take over, so the coach
     retires at collapse. `focus` is the control the halo rides. ---- */
  const coach = (() => {
    if (!inLab || namingUnlocked || lab.collapsed) return null
    const n = lab.points.length
    // waiting to change the required dial before the next catch
    if (needDial) {
      return vary === 'lambda'
        ? { focus: 'lambda', step: 'change λ',
            text: 'one color is done, now slide λ to a new color, then hunt again' }
        : { focus: 'aperture', step: 'change D',
            text: 'point plotted, now widen or shrink D for a different angle.' }
    }
    // not in the gold zone yet: nudge θ
    if (!atEdge) {
      return { focus: 'theta', step: 'θ into gold',
        text: n === 0
          ? 'nudge θ until the two stars sit in the gold zone, “just barely two”'
          : 'nudge θ until the pair is back in the gold zone' }
    }
    // in gold, dial has been moved as required: record
    return { focus: 'record', step: 'record',
      text: distinctL < 2 && distinctD >= 3
        ? 'in the gold, record this color’s edge'
        : 'in the gold, press record to plot this edge' }
  })()

  /* ---- the question the data is answering right now — the lab's WHY ---- */
  const question = !fl.labReady ? null
    : lab.points.length === 0 ? { text: 'is the edge a law, or luck?', done: false }
    : distinctD < 3 ? { text: 'what does the opening do to the edge?', done: false }
    : !lab.visitedInvD ? { text: 'your dots bend, along what curve?', done: false }
    : distinctL < 2 ? { text: 'does the rule survive a change of color?', done: false }
    : !lab.collapsed ? { text: 'can one axis make every color agree?', done: false }
    : lab.points.length < 6 || fitLoose ? { text: 'is it truly one straight line?', done: false }
    : { text: 'yes, one number rules every telescope', done: true }

  /* ---- act progress (the four dots in the topbar) ---- */
  const actsBase = [
    { label: 'the trap', done: fl.starsSeen },
    { label: 'the edge', done: beat5Done },
    { label: 'the law', done: namingUnlocked },
    { label: 'the plaque', done: fl.plaqueRead },
  ]
  const curAct = actsBase.findIndex((a) => !a.done)
  const acts = actsBase.map((a, i) => ({ ...a, current: i === curAct }))

  /* ---- the ONE move for this screen, written at the instrument ---- */
  let move = null
  let meterTarget = null
  if (stepId === 'trap' && !fl.moonZoomed) {
    move = 'crank the zoom to ten million, read the plaque'
  } else if (stepId === 'opening') {
    if (!fl.apertureUnlocked) move = 'the front of the telescope is waking up…'
    else if (!fl.resolvedOnce) {
      move = 'widen the opening, drag anything glowing blue'
      meterTarget = 'resolved'
    }
  } else if (stepId === 'angle') {
    if (!fl.mergedAgain) {
      move = 'drag a star, melt the pair back into one'
      meterTarget = 'merged'
    } else if (!fl.splitAgain) {
      move = 'now pull them apart until they just split'
      meterTarget = 'resolved'
    }
  } else if (stepId === 'color' && !beat5Done) {
    move = 'slide the color past red until the pair melts'
    meterTarget = 'merged'
  } else if (stepId === 'wave' && !fl.wavePlayed) {
    move = 'squeeze the tank’s opening · stretch its wave'
  } else if (stepId === 'judgment' && !fl.practiced) {
    move = stuck
      ? 'lost? every glowing dial moves the needle, get it to gold'
      : atEdge
        ? 'in the gold, hold it steady…'
        : 'park the needle in the gold zone, drag the needle or a star'
    meterTarget = 'edge'
  } else if (stepId === 'lab' && !namingUnlocked) {
    move = mission
    meterTarget = 'edge'
  } else if (stepId === 'debt' && !fl.plaqueRead) {
    move = 'stretch the opening until the letters come'
  }

  /* ---- "till when do I tinker?" — a goal gauge riding the move line:
     a bar filling toward the threshold, or one dot per sub-move ---- */
  let moveProgress = null
  if (stepId === 'trap' && !fl.moonZoomed) {
    moveProgress = { t: clamp01(Math.log(MOON_FULL_FOV / tel.moonFov) / Math.log(MOON_FULL_FOV / 0.02)) }
  } else if (stepId === 'opening' && fl.apertureUnlocked && !fl.resolvedOnce) {
    moveProgress = { t: clamp01(ratio / 1.1) }
  } else if (stepId === 'angle' && !beat4Done) {
    moveProgress = { done: (fl.mergedAgain ? 1 : 0) + (fl.splitAgain ? 1 : 0), total: 2 }
  } else if (stepId === 'color' && !beat5Done) {
    moveProgress = { done: (fl.wentBeyond ? 1 : 0) + (fl.mergedByLambda ? 1 : 0), total: 2 }
  } else if (stepId === 'judgment' && !fl.practiced && atEdge) {
    /* the hold, as a filling bar — the "hold it" now visibly counts down */
    moveProgress = { t: holdT, gold: true }
  }

  /* ---- is this screen's work done? (the door lights up) ---- */
  const doneMap = {
    intro: true,
    trap: fl.moonZoomed,
    atom: true,
    opening: fl.resolvedOnce,
    angle: beat4Done,
    puzzle: true,
    color: beat5Done,
    wave: fl.wavePlayed,
    judgment: fl.practiced,
    lab: namingUnlocked,
    number: true,
    naming: true,
    debt: fl.plaqueRead,
  }
  const stepDone = doneMap[stepId]

  const nextLabels = {
    intro: 'begin at the eyepiece →',
    trap: 'continue →',
    atom: 'reduce it to two stars →',
    opening: 'continue →',
    angle: 'continue →',
    puzzle: 'hand me that dial →',
    color: 'continue →',
    wave: 'continue →',
    judgment: 'open the lab →',
    lab: 'continue →',
    number: 'continue →',
    naming: 'pay the debt →',
    debt: null, // the last door is the plaque itself
  }

  /* ---- the lit door starts calling after this screen's reading-beat ---- */
  useEffect(() => {
    if (!stepDone || !nextLabels[stepId]) return
    const t = setTimeout(() => setNudgeNext(true), NUDGE_MS[stepId] ?? 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepDone, stepId])

  /* ---- walking through a door sometimes re-aims the telescope ---- */
  const goNext = () => {
    if (stepId === 'atom' && !fl.starsSeen) {
      setMode('stars')
      patch({ D: 0.06, lambdaM: 550e-9, sepArcsec: 1.2, zoom: 1, exposure: 1 })
      up({ starsSeen: true })
    } else if (stepId === 'puzzle' && !fl.lambdaUnlocked) {
      up({ lambdaUnlocked: true })
      patch({ D: 2, lambdaM: 550e-9, sepArcsec: 1.0, zoom: 1, exposure: 1 })
    } else if (stepId === 'judgment' && !fl.labReady) {
      up({ labReady: true })
      patch({ D: 1, lambdaM: 550e-9, sepArcsec: thetaMinArcsec(550e-9, 1) * 2.6, zoom: 1, exposure: 1 })
    }
    setStep((s) => Math.min(s + 1, STEP_IDS.length - 1))
  }
  const goBack = () => setStep((s) => Math.max(0, s - 1))

  /* ---- arriving on a screen stages it (once) ---- */
  const mainRef = useRef(null)
  useEffect(() => {
    const id = STEP_IDS[step]
    if (id === 'wave') up({ waveSeen: true })
    else if (id === 'judgment') {
      if (!flRef.current.act3Seen) {
        up({ act3Seen: true })
        patch({ D: 0.5, lambdaM: 550e-9, sepArcsec: 0.62, zoom: 1, exposure: 1 })
      }
    } else if (id === 'naming') up({ namedSeen: true })
    mainRef.current?.scrollTo?.(0, 0) // small screens scroll inside the step
  }, [step, up, patch])

  /* ---- the lab's WHY must land before its first point: brief once ---- */
  useEffect(() => {
    if (stepId === 'lab' && !flRef.current.labBriefed) {
      up({ labBriefed: true })
      setHelpOpen(true)
    }
  }, [stepId, up])

  /* ---- beat 1: the trap — zoom past the floor ---- */
  useEffect(() => {
    if (mode === 'moon' && !fl.moonZoomed && tel.moonFov < 0.02) up({ moonZoomed: true })
  }, [tel.moonFov, mode, fl.moonZoomed, up])

  /* ---- beat 2 → 3: hand over the real lever ---- */
  useEffect(() => {
    if (fl.starsSeen && !fl.apertureUnlocked) {
      const t = setTimeout(() => up({ apertureUnlocked: true }), 1400)
      return () => clearTimeout(t)
    }
  }, [fl.starsSeen, fl.apertureUnlocked, up])
  useEffect(() => {
    if (fl.apertureUnlocked && !fl.resolvedOnce && ratio >= 1.1) up({ resolvedOnce: true })
  }, [ratio, fl.apertureUnlocked, fl.resolvedOnce, up])

  /* ---- beat 4: merge again, split again — it's the angle ---- */
  useEffect(() => {
    if (!fl.resolvedOnce || fl.lambdaUnlocked) return
    if (!fl.mergedAgain && ratio <= 0.8) up({ mergedAgain: true })
    else if (fl.mergedAgain && !fl.splitAgain && ratio >= 1.25) up({ splitAgain: true })
  }, [ratio, fl.resolvedOnce, fl.lambdaUnlocked, fl.mergedAgain, fl.splitAgain, up])

  /* ---- beat 5: sweep beyond the visible ---- */
  useEffect(() => {
    if (!fl.lambdaUnlocked || beat5Done) return
    if (tel.lambdaM > 750e-9) {
      up({ wentBeyond: true, ...(ratio <= 0.8 ? { mergedByLambda: true } : null) })
    }
  }, [tel.lambdaM, ratio, fl.lambdaUnlocked, beat5Done, up])

  /* ---- beat 6: practice the threshold judgment — stay in the gold zone
     one steady beat. A 100 ms ticker fills the hold bar so the wait is
     legible; slip out of gold and it resets to zero. ---- */
  useEffect(() => {
    if (!fl.act3Seen || fl.practiced) return
    if (!atEdge) { setHoldT(0); return }
    const start = Date.now()
    const HOLD = 1300
    const iv = setInterval(() => {
      const done = Date.now() - start
      setHoldT(Math.min(1, done / HOLD))
      if (done >= HOLD) up({ practiced: true })
    }, 100)
    return () => clearInterval(iv)
  }, [atEdge, fl.act3Seen, fl.practiced, up])

  /* ---- the rescue: 12 s off-gold on the judgment screen and every
     grabbable dial glints again, the move line saying the quiet part ---- */
  useEffect(() => {
    if (stepId !== 'judgment' || fl.practiced || atEdge) { setStuck(false); return }
    const t = setTimeout(() => setStuck(true), 12000)
    return () => clearTimeout(t)
  }, [stepId, fl.practiced, atEdge])

  /* ---- the free lab: keep the hunt reachable as D and λ move ---- */
  useEffect(() => {
    if (!fl.labReady) return
    const lo = 0.35 * thetaMin, hi = 3.6 * thetaMin
    if (tel.sepArcsec < lo) patch({ sepArcsec: lo })
    else if (tel.sepArcsec > hi) patch({ sepArcsec: hi })
  }, [fl.labReady, thetaMin, tel.sepArcsec, patch])

  const record = () => {
    if (lab.points.length >= MAX_POINTS || !atEdge || needDial) return
    setLab((l) => ({
      ...l,
      points: [...l.points, {
        id: `${Date.now()}-${l.points.length}`,
        D: tel.D, lambdaM: tel.lambdaM, thetaArcsec: tel.sepArcsec,
      }],
    }))
  }
  /* retake: the point comes off the board and the instrument returns to
     exactly that configuration — measure it again, your call */
  const retake = (p) => {
    setLab((l) => ({ ...l, points: l.points.filter((q) => q.id !== p.id) }))
    patch({ D: p.D, lambdaM: p.lambdaM, sepArcsec: p.thetaArcsec })
  }
  const setPlotMode = (m) => {
    setLab((l) => ({
      ...l, mode: m,
      visitedInvD: l.visitedInvD || m === 'invD',
      collapsed: l.collapsed || m === 'collapse',
    }))
  }

  /* ---- field of view ---- */
  let fov
  if (inLab) fov = Math.max(4.5 * thetaMin, 2.6 * tel.sepArcsec)
  else if (fl.lambdaUnlocked) fov = Math.max(14, 3.2 * thetaMin) / tel.zoom
  else fov = 14 / tel.zoom

  /* stuck on the judgment screen? every grabbable dial glints again */
  const rescuePulse = stepId === 'judgment' && stuck && !fl.practiced

  const ui = {
    zoomCtl: !inLab && fl.starsSeen,
    apertureCtl: fl.apertureUnlocked,
    apertureMax: inLab ? 10 : fl.lambdaUnlocked ? 2.5 : 0.5,
    sepCtl: fl.resolvedOnce,
    sepRange: inLab ? [0.35 * thetaMin, 3.6 * thetaMin] : [0.15, 4],
    lambdaCtl: fl.lambdaUnlocked,
    lambdaExtended: !inLab,
    thetaReadout: fl.resolvedOnce,
    xsection: fl.act3Seen && (stepId === 'judgment' || stepId === 'lab'),
    labMode: inLab,
    recordCtl: inLab,
    edge: inLab ? { ok: atEdge, needDial, dial: vary } : null,
    edgeMeter: mode === 'stars' && fl.apertureUnlocked
      ? { ratio, target: meterTarget, hold: stepId === 'judgment' && !fl.practiced }
      : null,
    sepDemo: inLab && lab.points.length === 0,
    /* the coach's halo rides exactly one control at a time */
    coach: coach?.focus || null,
    useSymbols: fl.labReady,
    moonZoomPulse: mode === 'moon' && !fl.moonZoomed,
    apPulse: (fl.apertureUnlocked && !fl.resolvedOnce) || rescuePulse,
    sepPulse: (fl.resolvedOnce && !beat4Done) || rescuePulse,
    lambdaPulse: (fl.lambdaUnlocked && !beat5Done) || rescuePulse,
  }

  /* ---- the move line: instruction and feedback, glued to the action ---- */
  const goalEl = moveProgress ? (
    moveProgress.total ? (
      <span className="move-goal" aria-hidden="true">
        {Array.from({ length: moveProgress.total }, (_, i) => (
          <span key={i} className={`goal-dot ${i < moveProgress.done ? 'is-done' : ''}`} />
        ))}
      </span>
    ) : (
      <span className={`move-goal move-goal-bar ${moveProgress.gold ? 'move-goal-gold' : ''}`} aria-hidden="true">
        <span className="goal-fill" style={{ width: `${Math.round(moveProgress.t * 100)}%` }} />
      </span>
    )
  ) : null
  /* once done, keep a door-pointing hint at the instrument (win flash fades;
     this does not) so the eye is never stranded far from the lit door */
  const doneHint = stepDone && !move && !win ? DONE_HINT[stepId] : null
  const moveLine = (win || move || stepDone) ? (
    <div
      className={`move-line ${win || (stepDone && !move) ? 'move-win' : ''}`}
      key={win || move || 'done'}
      role="status"
    >
      {win ? <>✓ {win}</>
        : move ? <><span className="move-arrow" aria-hidden="true">→</span> {move}{goalEl}</>
        : doneHint ? <>✓ {doneHint}</>
        : <>✓ done, press continue</>}
    </div>
  ) : null

  const workbench = (
    <section className="workbench">
      {moveLine}
      <Instrument
        mode={mode}
        tel={tel}
        onChange={patch}
        fovArcsec={fov}
        ui={ui}
        onRecord={record}
      />
    </section>
  )

  /* ================= the screens ================= */
  /* Every screen is a fixed viewport: the story stands on the left, the
     machine on the right, and nothing ever needs a scrollbar. Text-only
     screens sit alone in the middle. */
  let kicker = null
  let text = null      // the story column
  let stageEl = null   // the interactive column
  let centered = false

  if (stepId === 'intro') {
    centered = true
    text = (
      <div className="intro">
        <div className="eyebrow">an interactive lesson</div>
        <h1 className="hero-title">The Zoom Trap</h1>
        <p className="prompt hero-sub">
          In 1969, Apollo 11 left four lines of steel writing on the Moon.
          No telescope on Earth can read them.
        </p>
      </div>
    )
  } else if (stepId === 'trap') {
    kicker = 'I · the trap'
    text = (
      <Line
        turned={fl.moonZoomed}
        q="The telescope is yours. The zoom is bottomless. Read the plaque."
        r="Ten million times closer, and the words never came."
      />
    )
    stageEl = workbench
  } else if (stepId === 'atom') {
    kicker = 'I · the trap'
    text = <Line q="What beat you? A letter is only dots of light." />
    stageEl = <LetterToDots />
  } else if (stepId === 'opening') {
    kicker = 'I · the trap'
    text = (
      <Line
        turned={fl.resolvedOnce}
        q="Two stars, one tiny angle, and a new handle on the plate. Not zoom: the opening, where light first enters."
        r="Wider opening, sharper stars. Zoom stretches the blur; the opening shrinks it."
      />
    )
    stageEl = workbench
  } else if (stepId === 'angle') {
    kicker = 'II · the hunt for the edge'
    text = (
      <Line
        turned={fl.mergedAgain}
        q="What did the opening buy? The pair is yours, drag a star, watch the gold number."
        r="Somewhere in between sits an edge: the smallest angle this opening can split."
      />
    )
    stageEl = workbench
  } else if (stepId === 'puzzle') {
    kicker = 'II · the hunt for the edge'
    text = (
      <>
        <Line q="The other suspect: light itself comes in sizes. Two real telescopes, one pair of stars," />
        <Line className="prompt-second" q="The dish is fifty times wider, and worse. Coincidence?" />
      </>
    )
    stageEl = <CompareCards />
  } else if (stepId === 'color') {
    kicker = 'II · the hunt for the edge'
    text = (
      <Line
        turned={beat5Done}
        q="The dish's dial is in your hand now. Push the color past what eyes can see."
        r="Longer waves smear more. That is the dish's curse, caught red-handed."
      />
    )
    stageEl = workbench
  } else if (stepId === 'wave') {
    kicker = 'interlude · why the wave cares'
    text = (
      <Line
        turned={fl.wavePlayed}
        q="Blame needs a mechanism. Watch light do the only thing a wave can at a doorway:"
        r="Narrow the door, or stretch the wave, the fan opens either way. The blur walks in with the light."
      />
    )
    stageEl = (
      <>
        {moveLine}
        <WaveTank onPlay={() => up({ wavePlayed: true })} />
      </>
    )
  } else if (stepId === 'judgment') {
    kicker = 'III · the law'
    text = (
      <Line
        turned={fl.practiced}
        q="The tank says roughly λ / D. A law needs a measurement: hold the pair where the valley in the brightness strip only just survives."
        r="“Just barely two”, that judgment is the whole experiment."
      />
    )
    stageEl = workbench
  } else if (stepId === 'lab') {
    kicker = 'III · the law'
    text = <Line q="Catch the edge in numbers, enough caught edges betray the rule that moves them." />
    stageEl = (
      <div className="lab-grid">
        {workbench}
        <LabPlot
          points={lab.points}
          mode={lab.mode}
          onMode={setPlotMode}
          unlocked={{ invD: invDUnlocked, collapse: collapseUnlocked }}
          fitSlope={lab.collapsed ? slope : null}
          onRetake={retake}
          nudge={mission}
          recipe={recipe}
          coach={coach}
          question={question}
          current={inLab ? { D: tel.D, lambdaM: tel.lambdaM, thetaArcsec: tel.sepArcsec } : null}
        />
      </div>
    )
  } else if (stepId === 'number') {
    centered = true
    text = (
      <div className="collapse-hero fade-in">
        <div className="eyebrow">your data says</div>
        <div className="slope-hero numeric">
          <span className="q-theta">θ<sub>min</sub></span>
          <span className="slope-approx"> ≈ </span>
          <span className="slope-value">{slope ? slope.toFixed(2) : '—'}</span>
          <span className="slope-approx"> × </span>
          <span className="q-lambda">λ</span>
          <span className="slope-approx"> / </span>
          <span className="q-aperture">D</span>
        </div>
        <Line q="Every opening, every color, one straight line. You measured a constant of nature." />
      </div>
    )
  } else if (stepId === 'naming') {
    kicker = 'the naming'
    text = <Line q="Physics has a name for what you built." />
    stageEl = <FormulaReveal slope={slope} />
  } else if (stepId === 'debt') {
    kicker = 'the debt'
    const m = slope && slope > 0.5 && slope < 2 ? slope : 1.22
    const dNeeded = (m * 550e-9) / (LETTER_AS * ARCSEC_TO_RAD)
    text = (
      <>
        <Line q="The plaque is still unread. Run your law backwards: how wide must the opening be?" />
        <div className="eht-calc numeric capstone-calc">
          your formula, run backwards:&nbsp;
          <span className="q-aperture">D</span> ≈ {m.toFixed(2)} ×{' '}
          <span className="q-lambda">550 nm</span> ÷{' '}
          <span className="q-theta">{formatAngleArcsec(LETTER_AS)}</span> ≈{' '}
          <strong className="q-aperture">{Math.round(dNeeded / 1000)} km</strong>
        </div>
        {fl.plaqueRead && (
          <div className="fade-in debt-payoff">
            <p className="prompt beat-realization">
              A mirror the size of a city, to read one plaque. That is what
              "can't" meant, all along.
            </p>
            <p className="caption capstone-eht">
              You never out-zoomed the blur, you out-opened it. Astronomers
              needed even more, so they linked dishes into an Earth-sized
              telescope, and photographed a black hole.
            </p>
            <p className="caption colophon-inline">
              Moon, stars and your measurements are computed from one honest
              wave-optics model; the wave tank draws that same law's textbook picture.
            </p>
          </div>
        )}
      </>
    )
    stageEl = (
      <>
        {moveLine}
        <Capstone slope={slope} onRead={onPlaqueRead} />
      </>
    )
  }

  return (
    <div className={`stage ${stepId === 'intro' ? 'stage-intro' : ''}`}>
      {/* ================= fixed on top: where you are + what you know ================= */}
      <header className="topbar">
        <div className="topbar-acts">
          <span className="guide-journey" role="list" aria-label="Lesson progress">
            {acts.map((a) => (
              <span
                key={a.label}
                role="listitem"
                title={a.label}
                aria-current={a.current ? 'step' : undefined}
                className={`guide-step-dot ${a.done ? 'is-done' : ''} ${a.current ? 'is-current' : ''}`}
              >
                {a.done ? '✓' : ''}
              </span>
            ))}
          </span>
          <span className="guide-act">
            {fl.plaqueRead ? '✦ debt paid' : acts.find((a) => a.current)?.label}
          </span>
        </div>
        <div className="topbar-right">
          <span className="law-anchor" ref={lawAnchorRef}>
            <LawCard stage={lawShown} slope={slope} />
          </span>
          {step > 0 && (
            <button
              className="btn-help"
              onClick={() => setHelpOpen(true)}
              aria-label="Help, what do I do now?"
              title="what do I do now?"
            >
              ?
            </button>
          )}
        </div>
      </header>

      {/* ================= the one screen — no scroll, ever ================= */}
      <main
        ref={mainRef}
        className={`step step-${stepId} ${centered ? 'step-centered' : ''}`}
        key={stepId}
      >
        <div className="step-inner">
          <div className="step-text">
            {kicker && <div className="eyebrow step-kicker">{kicker}</div>}
            {text}
          </div>
          {stageEl && <div className="step-stage">{stageEl}</div>}
        </div>
      </main>

      {/* ================= fixed on the bottom: the way through ================= */}
      <footer className="stepbar">
        <button
          className="btn btn-ghost btn-back"
          onClick={goBack}
          disabled={step === 0}
          aria-label="Back one screen"
        >
          ← back
        </button>
        <span className="stepbar-count numeric caption">{step + 1} / {STEP_IDS.length}</span>
        {nextLabels[stepId] ? (
          <button
            className={`btn btn-next ${stepDone ? 'btn-next-ready' : ''} ${stepDone && nudgeNext ? 'btn-next-nudge' : ''}`}
            onClick={goNext}
            disabled={!stepDone}
          >
            {nextLabels[stepId]}
          </button>
        ) : (
          <span className={`stepbar-end caption ${fl.plaqueRead ? 'is-paid' : ''}`}>
            {fl.plaqueRead ? '✦ debt paid' : 'the last door is the plaque itself'}
          </span>
        )}
      </footer>

      {/* ================= the help sheet: why + the loop + the one move ================= */}
      {helpOpen && (
        <HelpOverlay
          stepId={stepId}
          move={move}
          stepDone={stepDone}
          nextLabel={nextLabels[stepId]}
          recipe={recipe}
          question={question}
          onClose={() => setHelpOpen(false)}
        />
      )}

      {/* ================= a law piece in flight: workbench → topbar ================= */}
      {lawFlight && (
        <div
          className="law-flight"
          style={{
            left: lawFlight.x, top: lawFlight.y,
            '--dx': `${lawFlight.dx}px`, '--dy': `${lawFlight.dy}px`,
          }}
          aria-hidden="true"
        >
          <span className="lawcard-eq numeric">
            <LawEq stage={lawFlight.stage} slope={slope} />
          </span>
        </div>
      )}
    </div>
  )
}
