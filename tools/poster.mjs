// Renders the hero poster, the still shown until the 3D scene is ready, in both orientations
// and as WebP plus a JPEG fallback. Run from the project root after changing the scene, with
// Chromium installed via Playwright (or CHROMIUM_PATH pointing to a Chrome).
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const shots = [
  { name: 'poster', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  { name: 'poster-mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] })
try {
  for (const { name, ...options } of shots) {
    const page = await browser.newPage({ ...options, locale: 'it-IT' })
    await page.goto(server.resolvedUrls.local[0])
    await page.mouse.move(options.viewport.width / 2, options.viewport.height / 2)
    await page.waitForSelector('.page[data-ready]', { timeout: 120_000 })
    await page.waitForTimeout(2000) // the old poster fades out
    // Only the WebGL layer: the copy and the menu are HTML over it, the scrollbar beside it.
    await page.addStyleTag({ content: 'html { scrollbar-width: none } body *:not(canvas):not(:has(canvas)) { visibility: hidden !important }' })
    await page.waitForTimeout(500) // the canvas takes the scrollbar's width back
    const png = await page.screenshot()
    const files = await page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))]))
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      canvas.getContext('2d').drawImage(bitmap, 0, 0)
      const encode = async (type, quality) => {
        const bytes = new Uint8Array(await (await canvas.convertToBlob({ type, quality })).arrayBuffer())
        let text = ''
        for (const byte of bytes) text += String.fromCharCode(byte)
        return btoa(text)
      }
      return { webp: await encode('image/webp', 0.8), jpg: await encode('image/jpeg', 0.82) }
    }, png.toString('base64'))
    for (const [type, data] of Object.entries(files)) await writeFile(`public/${name}.${type}`, Buffer.from(data, 'base64'))
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
