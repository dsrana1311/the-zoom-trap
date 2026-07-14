import SkyView from './SkyView'

/* Beat 5's puzzle: two real instruments, the same star pair, the same
   1.0″ separation — and the 50× bigger dish sees worse. */
export default function CompareCards() {
  return (
    <div className="compare">
      <div className="panel compare-card">
        <h3 className="compare-title">Optical telescope</h3>
        <div className="compare-specs">
          <span className="chip chip-aperture">opening 2 m</span>
          <span className="chip chip-lambda">visible light · 550 nm</span>
        </div>
        <SkyView
          D={2} lambdaM={550e-9} sepArcsec={1.0} fovArcsec={3.4}
          size={200} internal={200} fieldStars={false}
        />
      </div>
      <div className="panel compare-card">
        <h3 className="compare-title">Giant radio dish</h3>
        <div className="compare-specs">
          <span className="chip chip-aperture">opening 100 m</span>
          <span className="chip chip-lambda">radio · 21 cm</span>
        </div>
        <SkyView
          D={100} lambdaM={0.21} sepArcsec={1.0} fovArcsec={2300}
          size={200} internal={200} fieldStars={false}
        />
      </div>
      <p className="caption compare-note">
        same pair of stars, 1.0″ apart, mind the scale bars
      </p>
    </div>
  )
}
