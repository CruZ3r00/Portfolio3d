// Contact sheet of the scroll film: node scrollcraft/builds/filippo-manzini/shoot.mjs [url]
// Writes lab/<profile>/<v>.jpg and prints console errors. Also refreshes public/poster.jpg.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const url = process.argv[2] ?? 'http://localhost:5173/'
const TOTAL = 12
const VS = [0.3, 1.0, 1.75, 2.4, 3.5, 4.8, 5.2, 5.6, 6.0, 6.4, 7.43, 7.86, 8.28, 9.13, 9.55, 9.97, 11.95]
const PROFILES = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'small', viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true },
  { name: 'reduced', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
]

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let failed = 0
for (const p of PROFILES) {
  const ctx = await browser.newContext({ ...p, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForSelector('.loader', { state: 'detached', timeout: 30000 }) // the preloader (skipped when reduced)
  await page.waitForTimeout(1000)
  if (p.name === 'desktop') {
    // poster = the opening frame without copy, on a fresh load so the avatar is at rest
    const hide = await page.addStyleTag({ content: '.copy-layer,.map,.bar{display:none!important}' })
    await page.screenshot({ path: join(here, '..', '..', '..', 'public', 'poster.jpg'), quality: 72, type: 'jpeg' })
    await hide.evaluate((el) => el.remove())
  }
  const dir = join(here, 'lab', p.name)
  mkdirSync(dir, { recursive: true })
  for (const v of VS) {
    await page.evaluate((y) => window.scrollTo(0, y * (document.documentElement.scrollHeight - innerHeight)), v / TOTAL)
    await page.waitForTimeout(v > 6.6 && v < 11 ? 12000 : 2600) // on the road the playhead walks at most at a brisk pace
    await page.screenshot({ path: join(dir, `${v.toFixed(2)}.jpg`), quality: 70, type: 'jpeg' })
  }
  console.log(`${p.name}: ${errors.length ? errors.join('\n  ') : 'no console errors'}`)
  failed += errors.length
  await ctx.close()
}
await browser.close()
process.exit(failed ? 1 : 0)
