/* ==========================================================================
   The bridge from the Moon to the stars: a word off the plaque, drawn the
   only way a detector can draw anything — as points of light. Two
   neighbouring dots are pulled out and put under the angle θ that the rest
   of the lesson will hunt. If those two can't be told apart, no letter
   survives; the whole Moon problem collapses to this pair.
   ========================================================================== */

const GLYPHS = {
  P: ['1110', '1001', '1110', '1000', '1000'],
  E: ['1111', '1000', '1110', '1000', '1111'],
  A: ['0110', '1001', '1111', '1001', '1001'],
  C: ['0111', '1000', '1000', '1000', '0111'],
}

const SP = 9      // dot pitch
const X0 = 14, Y0 = 24

export default function LetterToDots() {
  const dots = []
  'PEACE'.split('').forEach((ch, li) => {
    GLYPHS[ch].forEach((row, y) => {
      row.split('').forEach((bit, x) => {
        if (bit === '1') {
          dots.push({
            cx: X0 + li * 5 * SP + x * SP,
            cy: Y0 + y * SP,
            hot: li === 2 && y === 0 && (x === 1 || x === 2), // two dots in the A
          })
        }
      })
    })
  })
  const hot = dots.filter((d) => d.hot)
  const hx = (hot[0].cx + hot[1].cx) / 2
  const hy = hot[0].cy
  // the pair, magnified — and the angle it subtends at the eye
  const p1 = [398, 46], p2 = [446, 46], eye = [422, 116]

  return (
    <figure className="letterdots">
      <svg viewBox="0 0 520 132" role="img"
        aria-label="A word from the plaque drawn as dots of light; two neighbouring dots are magnified to show the tiny angle between them">
        {dots.map((d, i) => (
          <circle key={i} cx={d.cx} cy={d.cy} r={d.hot ? 3.6 : 3}
            className={d.hot ? 'ld-dot ld-dot-hot' : 'ld-dot'} />
        ))}
        <text x={X0 + 108} y={Y0 + 62} className="ld-note" textAnchor="middle">
          a letter is only dots of light
        </text>

        {/* the lens ring around the pair, and its cone of magnification */}
        <circle cx={hx} cy={hy} r={13} className="ld-ring" />
        <line x1={hx + 9} y1={hy - 9} x2={p1[0] - 10} y2={p1[1] - 12} className="ld-cone" />
        <line x1={hx + 9} y1={hy + 9} x2={p1[0] - 10} y2={p1[1] + 24} className="ld-cone" />

        {/* the atom of detail: two points, one tiny angle */}
        <text x={eye[0]} y={16} className="ld-note" textAnchor="middle">
          the atom of detail
        </text>
        <circle cx={p1[0]} cy={p1[1]} r={7} className="ld-big" />
        <circle cx={p2[0]} cy={p2[1]} r={7} className="ld-big" />
        <line x1={eye[0]} y1={eye[1]} x2={p1[0] + 2} y2={p1[1] + 7} className="ld-angle" />
        <line x1={eye[0]} y1={eye[1]} x2={p2[0] - 2} y2={p2[1] + 7} className="ld-angle" />
        <path d={`M ${eye[0] - 7} ${eye[1] - 16} Q ${eye[0]} ${eye[1] - 22} ${eye[0] + 7} ${eye[1] - 16}`}
          className="ld-arc" />
        <text x={eye[0]} y={eye[1] - 28} className="ld-theta" textAnchor="middle">θ</text>
        <text x={eye[0]} y={eye[1] + 12} className="ld-note" textAnchor="middle">your telescope</text>
      </svg>
      <figcaption className="caption">
        If two neighbouring dots can’t be shown as two, no zoom will draw the letter.
        The whole Moon shrinks to one question: <em>when do two lights melt into one?</em>
      </figcaption>
    </figure>
  )
}
