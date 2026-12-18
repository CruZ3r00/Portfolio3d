// Run after npm run build. Read the actual server response files without executing the app.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = file => readFileSync(join(process.argv[2] ?? 'dist', file), 'utf8')
const sitemap = read('sitemap.xml')
const titles = new Set()
for (const path of ['', 'servizi/', 'lavori/', 'contatti/']) {
  const url = 'https://filippo-manzini.comfortables.eu/' + path
  const html = read(path + 'index.html')
  const body = html.split('<body')[1]
  assert.equal(body.match(/<h1\b/g)?.length, 1, url)
  assert.ok(body.includes('<main') && body.includes('href="/contatti/"'), url)
  assert.ok(sitemap.includes(`<loc>${url}</loc>`), url)
  assert.ok(html.includes(`rel="canonical" href="${url}"`), url)
  const title = html.match(/<title>(.+?)<\/title>/)[1]
  assert.ok(!titles.has(title), title)
  titles.add(title)
  const description = html.match(/name="description" content="([^"]+)"/)[1]
  assert.ok(html.includes(`property="og:description" content="${description}"`), url)
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph']
  const person = graph.find(item => item['@type'] === 'Person')
  const page = graph.find(item => item.url === url && item['@id'].endsWith('#page'))
  assert.equal(page.author['@id'], person['@id'])
  if (!path) {
    assert.equal(page['@type'], 'ProfilePage')
    assert.ok(body.includes('mailto:' + person.email) && body.includes('Magistrale in Informatica in corso'))
  }
  if (path === 'servizi/') {
    assert.equal(page.mainEntity.length, 3)
    for (const service of page.mainEntity) assert.ok(body.includes(`<h2>${service.name}</h2>`))
  }
  if (path === 'contatti/') {
    for (const profile of person.sameAs) assert.ok(body.includes(`href="${profile}"`))
  }
}
const missing = read('404.html')
assert.ok(missing.includes('name="robots" content="noindex"') && !missing.includes('rel="canonical"'), '404 must stay out of search')
assert.ok(missing.includes('href="/contatti/"') && missing.includes('href="/en/contact/"'), '404 links')
// it answers at any depth, so a relative address would break
assert.ok(!/(?:src|href)="(?!\/|https:)/.test(missing), '404 has a relative address')
console.log('SEO HTML, sitemap and JSON-LD: ok')
