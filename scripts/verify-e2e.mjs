/* End-to-end verification: walks the stepper exactly as a learner would —
   one screen at a time, doing each screen's ONE move, watching the
   continue door light up, and watching the topbar law card upgrade from
   "not zoom" to the named Rayleigh criterion. Fails to read the plaque at
   ×10⁷ zoom, splits the stars with aperture, earns angle and wavelength,
   runs the FREE lab (choosing apertures and colors, recording thresholds,
   earning the 1/D and λ/D axes, retaking a point), reads the measured
   constant, then pays the debt at the plaque. Every screen is asserted to
   fit its viewport with zero scroll (set VIEWPORT=1366x768 for the
   short-laptop tier).
   Run with the preview server up:  node scripts/verify-e2e.mjs */
import { chromium } from 'playwright-core'
import { mkdirSync } from 'fs'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const SHOT_DIR = process.env.SHOT_DIR || 'shots'
mkdirSync(SHOT_DIR, { recursive: true })

const errors = []
let shotN = 0
const shot = async (page, name) =>
  page.screenshot({ path: `${SHOT_DIR}/${String(++shotN).padStart(2, '0')}-${name}.png`, fullPage: false })

async function setSlider(scope, name, value01k) {
  const slider = scope.getByRole('slider', { name })
  await slider.evaluate((el, v) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, String(value01k))
}

/* slider t (0..1000) for a log track */
const logT = (v, min, max) => Math.round((Math.log(v / min) / Math.log(max / min)) * 1000)

const [VW, VH] = (process.env.VIEWPORT || '1440x940').split('x').map(Number)
console.log(`viewport ${VW}×${VH}`)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: VW, height: VH } })
await page.emulateMedia({ reducedMotion: 'reduce' })
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))

const bench = page.locator('.workbench')
const law = page.locator('.lawcard')
const next = page.locator('.btn-next')

/* the promise: NOTHING on any screen ever needs a scrollbar */
async function assertNoScroll() {
  const over = await page.evaluate(() => {
    const doc = document.documentElement
    const step = document.querySelector('.step')
    return {
      page: doc.scrollHeight - doc.clientHeight,
      step: step ? step.scrollHeight - step.clientHeight : 0,
      x: doc.scrollWidth - doc.clientWidth,
    }
  })
  if (over.page > 1 || over.step > 1 || over.x > 1) {
    throw new Error(`screen overflows: page ${over.page}px, step ${over.step}px, x ${over.x}px`)
  }
}

/* walk through the door — it must be lit first, and the screen must fit */
async function goNext(label) {
  await page.waitForFunction(() => !document.querySelector('.btn-next')?.disabled, null, { timeout: 6000 })
  if (label && !(await next.textContent()).includes(label)) {
    throw new Error(`next button should read "${label}", got "${await next.textContent()}"`)
  }
  await assertNoScroll()
  await next.click()
  await page.waitForTimeout(350)
}

console.log('1. intro — one door, one promise')
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
if (!(await page.getByText('The Zoom Trap').first().isVisible())) throw new Error('title missing')
await shot(page, 'intro')
await goNext('begin at the eyepiece')

console.log('2. the trap — ten million × zoom at the plaque')
await page.locator('.move-line', { hasText: 'crank the zoom' }).waitFor({ timeout: 5000 })
if ((await page.locator('.guide-step-dot').count()) !== 4) throw new Error('topbar should show 4 act dots')
if (await next.isEnabled()) throw new Error('the door must be shut until the trap is felt')
console.log('   move line + shut door: the learner always knows the one move')
await page.locator('.fact-frozen', { hasText: 'at any zoom' }).waitFor({ timeout: 5000 })
const frozen0 = await page.locator('.fact-frozen').textContent()
await shot(page, 'trap-start')
await setSlider(bench, 'zoom', 1000)
await setSlider(bench, 'exposure', 700)
await page.getByText('not made of zoom').waitFor({ timeout: 5000 })
if ((await page.locator('.fact-frozen').textContent()) !== frozen0) {
  throw new Error('the smallest-detail chip must NOT move with zoom')
}
await law.getByText('not zoom').waitFor({ timeout: 5000 })
console.log('   trap felt; detail chip frozen while zoom spun; law card: zoom ≠ detail')
await page.waitForTimeout(600)
await shot(page, 'trap-mush')
await goNext('continue')

console.log('3. the atom of detail')
await page.locator('.letterdots svg').waitFor({ timeout: 5000 })
await shot(page, 'atom')
await goNext('reduce it to two stars')

console.log('4. the opening — the first real lever')
await bench.getByRole('slider', { name: /opening/ }).waitFor({ timeout: 6000 })
await page.locator('.plate-handle').first().waitFor({ timeout: 5000 })
console.log('   objective ring shows its drag handle')
await setSlider(bench, /opening/, 900) // ~0.4 m
await page.getByText('Wider opening, sharper stars').waitFor({ timeout: 5000 })
await law.getByText('the opening fights it').waitFor({ timeout: 5000 })
console.log('   law card: θ_min ≈ ? / opening')
await shot(page, 'opening')
await goNext('continue')

console.log('5. the angle — merge and split')
await setSlider(bench, /angle apart/, 30)   // tiny angle → merged
await page.getByText('Somewhere in between sits an edge').waitFor({ timeout: 5000 })
await setSlider(bench, /angle apart/, 700)  // wide → split again
await shot(page, 'angle')
await goNext('continue')

console.log('6. the puzzle — two real telescopes')
await page.locator('.compare-card').first().waitFor({ timeout: 5000 })
await shot(page, 'puzzle')
await goNext('hand me that dial')

console.log('7. the color — sweep past the visible')
await bench.getByRole('slider', { name: /color of light/ }).waitFor({ timeout: 5000 })
await setSlider(bench, /color of light/, 1000) // out to 21 cm — pair drowns
await page.getByText('Longer waves smear more').waitFor({ timeout: 5000 })
await law.getByText('the wave feeds it').waitFor({ timeout: 5000 })
console.log('   law card: θ_min ≈ ? × color / opening')
await shot(page, 'color')
await goNext('continue')

console.log('8. the wave tank — the mechanism, live')
await page.locator('.wavetank canvas').waitFor({ timeout: 5000 })
await page.waitForTimeout(1000) // let the crests march
await setSlider(page.locator('.wavetank'), 'wavelength', 850)
await page.getByText('the fan opens either way').waitFor({ timeout: 5000 })
await setSlider(page.locator('.wavetank'), 'opening', 80) // squeeze the door
await page.waitForTimeout(1200)
await shot(page, 'wave-tank')
await goNext('continue')

console.log('9. the judgment — practice the threshold')
// entering staged D=0.5, λ=550, sep=0.62 (ratio 2.24); range [0.15,4]: ratio 1.0 → t≈187
await setSlider(bench, /angle apart/, 187)
await page.getByText('whole experiment').waitFor({ timeout: 7000 })
await shot(page, 'judgment')
await goNext('open the lab')

console.log('10. the FREE lab: choose, hunt, record')
// the lab briefs once before its first point: the why + the loop in pictures
await page.locator('.overlay-card').waitFor({ timeout: 5000 })
await page.locator('.overlay-card').getByText('law, or luck').waitFor({ timeout: 3000 })
console.log('   lab briefing opened: the why, the loop, the one move')
await page.getByRole('button', { name: /got it/ }).click()
await page.waitForTimeout(300)
await page.locator('.btn-record').waitFor({ timeout: 5000 })
if (await page.locator('.btn-record').isEnabled()) {
  throw new Error('record button should be disarmed away from the edge')
}
console.log('   record button present and correctly disarmed off-edge')
await law.getByText('one number left to catch').waitFor({ timeout: 5000 })
console.log('   law card: θ_min ≈ ? × λ / D — the ? is the hunt')
await page.locator('.plot-ghost').waitFor({ timeout: 4000 })
console.log('   ghost point is live on the empty plot')
await shot(page, 'lab-open')

const tD = (D) => logT(D, 0.05, 10)
const tL = (nm) => logT(nm, 400, 700)
const tSep = (ratio) => logT(ratio, 0.35, 3.6)
const runs = [
  { D: 0.5, nm: 550, r: 0.97 }, { D: 1, nm: 550, r: 1.02 }, { D: 2, nm: 550, r: 0.93 },
  { D: 4, nm: 550, r: 1.0 }, { D: 8, nm: 550, r: 0.96 },
  { D: 0.5, nm: 420, r: 1.04 }, { D: 2, nm: 420, r: 0.95 }, { D: 8, nm: 420, r: 0.99 },
  { D: 0.5, nm: 680, r: 0.92 }, { D: 2, nm: 680, r: 1.01 }, { D: 8, nm: 680, r: 0.98 },
]
let clickedInvD = false
for (let i = 0; i < runs.length; i++) {
  const { D, nm, r } = runs[i]
  await setSlider(bench, /opening/, tD(D))
  await setSlider(bench, /wavelength/, tL(nm))
  await page.waitForTimeout(150)
  await setSlider(bench, /angle apart/, tSep(r))
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: /record this edge/ }).click()
  console.log(`   recorded (D=${D} m, λ=${nm} nm) — point ${i + 1}/${runs.length}`)
  if (!clickedInvD && i >= 4) {
    // the earned axis must have appeared by now (5 points, 5 apertures);
    // the mission line shows in BOTH the move line and the plot foot
    await page.getByText('press the new 1/D axis').first().waitFor({ timeout: 4000 })
    await shot(page, 'lab-earned-axis')
    await page.getByRole('button', { name: '1 / D' }).click()
    console.log('   earned + used the 1/D axis')
    await page.waitForTimeout(1200)
    clickedInvD = true
  }
}

console.log('11. retake a point (honest re-measure)')
const before = await page.locator('.plot-point').count()
await page.locator('.plot-point').first().click()
if ((await page.locator('.plot-point').count()) !== before - 1) throw new Error('retake did not remove the point')
await page.waitForTimeout(300)
await setSlider(bench, /angle apart/, tSep(1.0))
await page.getByRole('button', { name: /record this edge/ }).click()
console.log('   point retaken')

console.log('12. the earned collapse')
await page.getByRole('button', { name: 'λ / D' }).waitFor({ timeout: 4000 })
await page.getByRole('button', { name: 'λ / D' }).click()
await page.waitForTimeout(1400)
await law.getByText('measured, by you').waitFor({ timeout: 5000 })
console.log('   law card: θ_min ≈ (their constant) × λ / D')
await assertNoScroll() // the fullest screen of the lesson still fits
await shot(page, 'lab-collapse')
await goNext('continue')

console.log('13. your number')
const slopeText = await page.locator('.slope-value').textContent()
const slope = parseFloat(slopeText)
console.log(`   MEASURED CONSTANT: ${slope}`)
if (!(slope > 1.05 && slope < 1.35)) throw new Error(`slope ${slope} outside honest range`)
await shot(page, 'number')
await goNext('continue')

console.log('14. the naming')
await page.getByText('Rayleigh criterion').first().waitFor({ timeout: 5000 })
await law.getByText('the Rayleigh criterion').waitFor({ timeout: 5000 })
console.log('   law card: named')
await shot(page, 'naming')
await goNext('pay the debt')

console.log('15. the debt — read the plaque')
const capstone = page.locator('.capstone')
// the formula-run-backwards line stands in the story column
await page.locator('.eht-calc').getByText(/km/).first().waitFor({ timeout: 5000 })
await capstone.waitFor({ timeout: 5000 })
await shot(page, 'debt-blur')
await setSlider(capstone, /opening/, 1000) // 300 km — letters must be legible
await capstone.getByText('legible').waitFor({ timeout: 5000 })
await page.getByText('to read one plaque').waitFor({ timeout: 5000 })
await page.locator('.stepbar-end.is-paid').waitFor({ timeout: 5000 })
await page.getByText('one honest').waitFor({ timeout: 5000 })
console.log('   plaque read; stepbar shows the debt paid; closing note visible')
await page.waitForTimeout(900)
await assertNoScroll() // the payoff text joins the screen without breaking it
await shot(page, 'debt-read')

if (errors.length) {
  console.log('\nCONSOLE ERRORS:')
  errors.forEach((e) => console.log('  ' + e))
  process.exit(1)
}
console.log('\nE2E PASS — full path walked door by door, zero console errors, measured constant ' + slope)
await browser.close()
