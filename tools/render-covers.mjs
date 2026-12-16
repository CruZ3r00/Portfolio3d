// Run from the project root with Chromium installed via Playwright.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'robots.txt')
  const images = await page.evaluate(async () => (await import('/tools/covers.ts')).renderCovers())
  await mkdir('public/covers', { recursive: true })
  for (const [name, data] of Object.entries(images))
    await writeFile('public/covers/' + name + '.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
  await server.close()
}
