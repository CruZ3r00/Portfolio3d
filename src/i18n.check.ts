// node --experimental-strip-types src/i18n.check.ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PATHS, pickScript, wanted } from './i18n.ts'

assert.equal(wanted(null, ['it-IT', 'en-US']), 'it')
assert.equal(wanted(null, ['it']), 'it')
assert.equal(wanted(null, ['en-GB', 'it-IT']), 'en', 'the first language decides')
assert.equal(wanted(null, ['de-DE']), 'en', 'any other language gets English')
assert.equal(wanted(null, []), 'en')
assert.equal(wanted('it', ['en-US']), 'it', 'a saved choice wins')
assert.equal(wanted('xx', ['it-IT']), 'it', 'a broken saved value is ignored')
assert.equal(wanted(null, ['iti']), 'en', 'only the it language tag counts')

// the same pages in both languages, all of them in the sitemap
assert.deepEqual(Object.keys(PATHS.it), Object.keys(PATHS.en))
const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
for (const path of [...Object.values(PATHS.it), ...Object.values(PATHS.en)])
  assert.ok(sitemap.includes(`<loc>https://filippo-manzini.comfortables.eu${path}</loc>`), 'sitemap misses ' + path)

// run the inline script as a browser would, against a fake page
const run = (opts: { lang: string[]; saved?: string; referrer?: string; ua?: string; webdriver?: boolean; here?: 'it' | 'en' }) => {
  let went: string | null = null
  const g = globalThis as Record<string, unknown>
  const saved = { document: g.document, location: g.location, navigator: g.navigator, localStorage: g.localStorage }
  Object.assign(g, {
    document: { referrer: opts.referrer ?? '' },
    location: { origin: 'https://site.test', search: '?a=1', hash: '#x', replace: (u: string) => (went = u) },
    localStorage: { getItem: () => opts.saved ?? null },
  })
  Object.defineProperty(g, 'navigator', { configurable: true, value: { languages: opts.lang, language: opts.lang[0], userAgent: opts.ua ?? 'Mozilla/5.0 Chrome/140', webdriver: opts.webdriver ?? false } })
  try {
    new Function(pickScript(opts.here ?? 'it', '/en/'))()
  } finally {
    Object.defineProperty(g, 'navigator', { configurable: true, value: saved.navigator })
    Object.assign(g, { document: saved.document, location: saved.location, localStorage: saved.localStorage })
  }
  return went
}

assert.equal(run({ lang: ['en-US'] }), '/en/?a=1#x', 'an English device moves to English, keeping query and hash')
assert.equal(run({ lang: ['it-IT'] }), null, 'an Italian device stays')
assert.equal(run({ lang: ['en-US'], saved: 'it' }), null, 'the saved choice keeps Italian')
assert.equal(run({ lang: ['en-US'], referrer: 'https://site.test/servizi/' }), null, 'never after a click inside the site')
assert.equal(run({ lang: ['en-US'], referrer: 'https://www.google.com/' }), '/en/?a=1#x', 'arriving from a search result')
assert.equal(run({ lang: ['en-US'], ua: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }), null, 'crawlers stay')
assert.equal(run({ lang: ['en-US'], webdriver: true }), null, 'automation stays')

console.log('i18n.check: ok')
