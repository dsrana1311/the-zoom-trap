/* Direct-manipulation verification: where verify-e2e.mjs drives the hidden
   range inputs, this drives the HANDS — real pointer drags on the engraved
   plate (objective ring, filter disc), the sky-strip stars, the eyepiece,
   and a readout chip. Each control's hidden input t (0–1000) is read back
   to prove the gesture moved the physics.
   Run with the preview server up:  node scripts/verify-drag.mjs */
import { chromium } from 'playwright-core'

const URL = process.env.APP_URL || 'http://localhost:4173/'

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 940 } })
await page.emulateMedia({ reducedMotion: 'reduce' })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))

const t = async (name) =>
  Number(await page.getByRole('slider', { name }).inputValue())

const setSlider = async (name, v) => {
  await page.getByRole('slider', { name }).evaluate((el, val) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(el, val)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }, String(v))
}

/* walk through the stepper's door once it is lit */
async function goNext() {
  await page.waitForFunction(() => !document.querySelector('.btn-next')?.disabled, null, { timeout: 6000 })
  await page.locator('.btn-next').click()
  await page.waitForTimeout(350)
}

/* real pointer drag: down inside the element, glide, release */
async function drag(locator, dx, dy, fx = 0.5, fy = 0.5) {
  const box = await locator.boundingBox()
  const x0 = box.x + box.width * fx
  const y0 = box.y + box.height * fy
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  await page.mouse.move(x0 + dx, y0 + dy, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(120)
}

/* drag on the sky-strip stars using absolute offsets from its center */
async function dragStars(fromDx, toDx) {
  const box = await page.locator('.sky-stars').boundingBox()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.mouse.move(cx + fromDx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + toDx, cy, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(120)
}

const expect = (name, before, after, dir) => {
  const ok = dir > 0 ? after > before + 5 : after < before - 5
  if (!ok) throw new Error(`${name}: t ${before} → ${after}, expected to ${dir > 0 ? 'increase' : 'decrease'}`)
  console.log(`   ${name}: t ${before} → ${after} ✓`)
}

console.log('1. reach the stars')
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await goNext()                 // intro → trap
await setSlider('zoom', 1000)  // spring the trap (the moon zoom is a real slider)
await page.waitForTimeout(400)
await goNext()                 // trap → atom
await goNext()                 // atom → opening (re-aims at two stars)
await page.waitForTimeout(2000) // aperture unlock delay

console.log('2. drag the objective ring upward — D must widen')
const objective = page.locator('.plate-hit.hit-y').first()
await objective.waitFor({ timeout: 5000 })
const d0 = await t(/opening/)
await drag(objective, 0, -80)
expect('objective drag (D)', d0, await t(/opening/), +1)
await goNext()                 // opening → angle (θ controls live here)

console.log('3. grab a star — θ must follow the hand')
await page.getByRole('slider', { name: /angle apart/ }).waitFor({ timeout: 5000 })
const s0 = await t(/angle apart/)
await dragStars(38, 10) // pull the pair nearly together → merged again
expect('star drag inward (θ)', s0, await t(/angle apart/), -1)
const s1 = await t(/angle apart/)
await dragStars(10, 45) // pull them wide → split again
expect('star drag outward (θ)', s1, await t(/angle apart/), +1)

console.log('4. drag inside the eyepiece — same θ, different surface')
const eyepiece = page.locator('.eyepiece-drag.is-live')
const e0 = await t(/angle apart/)
await drag(eyepiece, -60, 0, 0.68, 0.5) // grab right of center, push left → closer
expect('eyepiece drag (θ)', e0, await t(/angle apart/), -1)

console.log('5. drag the edge meter — the needle is a playhead, and it plays')
const meter = page.locator('.edgemeter-live')
await meter.waitFor({ timeout: 4000 })
await drag(meter, 30, 0, 0.85, 0.5)   // park near the right end → θ high
const n0 = await t(/angle apart/)
await drag(meter, -320, 0, 0.85, 0.5) // sweep the needle to the left end
expect('meter needle drag (θ)', n0, await t(/angle apart/), -1)

console.log('6. scrub the opening chip')
const chip = page.locator('.scrubchip', { hasText: 'opening' })
const c0 = await t(/opening/)
await drag(chip, 60, 0)
expect('chip scrub (D)', c0, await t(/opening/), +1)

console.log('7. earn λ, then slide the filter disc along the spectrum')
await goNext()                 // angle → puzzle (merge+split above opened the door)
await goNext()                 // puzzle → color (hands over the λ dial)
await page.getByRole('slider', { name: /color of light/ }).waitFor({ timeout: 5000 })
const filter = page.locator('.plate-hit.hit-x').first() // lambda renders before zoom
const l0 = await t(/color of light/)
await drag(filter, 80, 0)
expect('filter drag (λ)', l0, await t(/color of light/), +1)

if (errors.length) {
  console.log('\nCONSOLE ERRORS:')
  errors.forEach((e) => console.log('  ' + e))
  process.exit(1)
}
console.log('\nDRAG PASS — every grabbable surface moves its quantity, zero console errors')
await browser.close()
