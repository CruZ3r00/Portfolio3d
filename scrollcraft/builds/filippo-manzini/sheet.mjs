// node sheet.mjs <profile> <cols> <thumbWidth>: lab/<profile>/*.jpg -> lab/<profile>-sheet.jpg
import { chromium } from 'playwright-core'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url))
const [name, cols = '5', w = '360'] = process.argv.slice(2)
const dir = process.env.SHEET_DIR ?? join(here, 'lab', name)
const files = readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort((a, b) => parseFloat(a) - parseFloat(b))
const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:4px;font:12px monospace;color:#fff">${files
  .map((f) => `<figure style="margin:0"><img src="data:image/jpeg;base64,${readFileSync(join(dir, f)).toString('base64')}" style="width:${w}px;display:block"><figcaption>v ${f.replace('.jpg', '')}</figcaption></figure>`)
  .join('')}</body>`
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: +cols * (+w + 4), height: 400 } })
await p.setContent(html)
await p.waitForLoadState('load')
await p.screenshot({ path: process.env.SHEET_OUT ?? join(here, 'lab', `${name}-sheet.jpg`), fullPage: true, type: 'jpeg', quality: 75 })
await b.close()
