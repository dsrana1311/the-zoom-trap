/* The naming. The formula is assembled from colors the learner has been
   handling all night. Each term is a receipt, not a reveal. */
export default function FormulaReveal({ slope }) {
  const m = slope && slope > 0.5 && slope < 2 ? slope : null
  const mShown = m ? m.toFixed(2) : '1.22'

  return (
    <div className="formula-reveal">
      <div className="formula" role="img"
        aria-label={`theta min approximately ${mShown} times lambda over D`}>
        <span className="f-term f-theta">θ<sub>min</sub></span>
        <span className="f-term f-approx">≈</span>
        <span className="f-term f-const">1.22</span>
        <span className="f-term f-times">×</span>
        <span className="f-term f-frac">
          <span className="f-lambda">λ</span>
          <span className="f-bar" />
          <span className="f-D">D</span>
        </span>
      </div>

      <div className="formula-receipts">
        <div className="receipt receipt-theta">
          <span className="receipt-term">θ<sub>min</sub></span>
          <p>the minimum angle</p>
        </div>
        <div className="receipt receipt-lambda">
          <span className="receipt-term">λ</span>
          <p>the wavelength of light</p>
        </div>
        <div className="receipt receipt-aperture">
          <span className="receipt-term">D</span>
          <p>the aperture size</p>
        </div>
        <div className="receipt receipt-const">
          <span className="receipt-term">1.22</span>
          <p>The actual constant
          </p>
        </div>
      </div>

      <details className="formula-details">
        <summary>where does the 1.22 come from?</summary>
        <p>
          You already watched the mechanism in the wave tank: waves squeezing
          through an opening fan out by about λ/opening. A <em>circular</em>{' '}
          opening does the same in two dimensions, spreading light into the
          ringed pattern you've been looking at all night, and that pattern
          first touches zero at 1.22 λ/D. The number is the circle's own
          signature.
        </p>
      </details>

      <p className="caption naming-line">
        Your edge-judgment has a name too: the <strong>Rayleigh criterion</strong>.
      </p>
    </div>
  )
}
