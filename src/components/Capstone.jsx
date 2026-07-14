import { useEffect, useState } from 'react'
import MoonView from './MoonView'
import Slider from './Slider'
import { MOON_PLAQUE_FOV } from './Instrument'
import { formatAngleArcsec, ARCSEC_TO_RAD } from '../physics/optics'

export const LETTER_AS = (0.0165 / 3) * (206264.80624709636 / 3.844e8) // ≈ 2.95 µas, in arcsec

function landmark(D) {
  if (D <= 11) return 'Keck, the largest single mirrors on Earth'
  if (D <= 45) return 'the Extremely Large Telescope, still under construction'
  if (D <= 400) return 'no optical telescope this size exists'
  if (D <= 4000) return 'a mirror the size of an airport'
  if (D <= 25000) return 'a mirror the size of a town'
  return 'a mirror the size of a city'
}

export default function Capstone({ slope, onRead }) {
  const m = slope && slope > 0.5 && slope < 2 ? slope : 1.22
  const [D, setD] = useState(10)
  const thetaMinAs = ((m * 550e-9) / D) / ARCSEC_TO_RAD
  const readable = thetaMinAs <= LETTER_AS

  useEffect(() => { if (readable && onRead) onRead() }, [readable, onRead])

  return (
    <div className="capstone capstone-scope panel">
      <div className="eyepiece-wrap">
        <MoonView D={D} fovArcsec={MOON_PLAQUE_FOV} size={252} internal={256} />
      </div>
      <Slider
        label="opening · D" value={D} min={10} max={300000} log
        onChange={setD} color="--aperture"
        sublabel={landmark(D)} demo
        format={(v) => (v < 1000 ? `${v.toPrecision(3)} m` : `${(v / 1000).toPrecision(3)} km`)}
      />
      <div className="thetamin-row">
        <span className="chip chip-thetamin">
          θ<sub>min</sub>&nbsp;=&nbsp;<span className="numeric">{formatAngleArcsec(thetaMinAs)}</span>
        </span>
        <span className="chip chip-theta">letters need ≈ {formatAngleArcsec(LETTER_AS)}</span>
        <span className={`chip verdict ${readable ? 'verdict-resolved' : 'verdict-merged'}`}>
          {readable ? 'legible' : 'not yet'}
        </span>
      </div>
    </div>
  )
}
