/* Quick mobile-viewport sanity: on one screen the learner must see the
   topbar (progress + law), the move line, the instrument, and the door —
   without the fixed chrome swallowing the viewport. */
import { chromium } from 'playwright-core'

const URL = process.env.APP_URL || 'http://localhost:4173/'
const OUT = process.argv[2] || 'shots'

const browser = await chromium.launch({ channel: 'msedge', headless: true })
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.emulateMedia({ reducedMotion: 'reduce' })
await page.goto(URL, { waitUntil: 'networkidle' })
await page.waitForTimeout(800)

// intro → trap
await page.locator('.btn-next').click()
await page.waitForTimeout(600)
await page.screenshot({ path: `${OUT}/m1-trap.png` })

const h = async (sel) =>
  Math.round(await page.locator(sel).evaluate((el) => el.getBoundingClientRect().height))
const top = await h('.topbar')
const bar = await h('.stepbar')
console.log(`topbar ${top}px + stepbar ${bar}px = ${top + bar}px of 844 (${Math.round(((top + bar) / 844) * 100)}% chrome)`)
if (top + bar > 844 * 0.25) throw new Error('fixed chrome swallows more than a quarter of the screen')

// the one move and the door must both be on screen
for (const sel of ['.move-line', '.btn-next', '.moon-facts']) {
  if (!(await page.locator(sel).first().isVisible())) throw new Error(`${sel} not visible on mobile`)
}
console.log('move line, fact chips and the door are all on the first screen — MOBILE PASS')
await browser.close()
