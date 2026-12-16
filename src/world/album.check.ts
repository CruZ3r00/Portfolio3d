// Run with node src/world/album.check.ts
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { portfolio, work } from '../work.ts'
import { paperSurface } from './paper.ts'
import { ALBUM, restV } from './direct.ts'
import { albumClock, albumFrame, READ_SECONDS, sheetSize, TURN_SECONDS } from './album.ts'

const v = (ALBUM.catch + ALBUM.release) / 2
const n = portfolio('it').archive.length
for (const lang of ['it', 'en'] as const) {
  const { main, archive } = portfolio(lang)
  assert.deepEqual(main.map(job => job.id), ['atm', 'invision'])
  const ids = [...main, ...archive].map(item => item.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const job of work(lang)) assert.ok(ids.includes(job.id))
  for (const card of archive) {
    assert.ok(card.title && card.text && card.category && card.date)
    assert.ok(existsSync(new URL('../../public/covers/' + card.id + '.webp', import.meta.url)))
  }
}
assert.equal(restV(v), v)
const clock = albumClock(n)
assert.equal(clock.tick(v, 20, false).progress, 0)
clock.tick(v, READ_SECONDS, true)
assert.equal(clock.tick(v, TURN_SECONDS / 2, true).turn, .5)
assert.equal(clock.tick(v, TURN_SECONDS / 2, true).index, 1)
clock.move(1, false)
clock.tick(v, .2, true)
const interrupted = clock.tick(ALBUM.release + .15, .01, false)
assert.equal(interrupted.index, 2)
assert.equal(interrupted.turn, 0, 'finish a change before zooming')
clock.move(-1, true)
assert.equal(clock.tick(v, 0, false).index, 1, 'reduced motion changes instantly')

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900], [2560, 1080]]) {
  const box = sheetSize(width, height)
  // Signed projected area identifies the two visible faces. During the
  // curl they coexist, then only x is reversed: top stays at the top.
  const aspect = box.h / box.w
  const curl = paperSurface(.34, aspect)
  function facing(u: number) {
    const a = curl.point(u, .15), b = curl.point(u + .01, .15), c = curl.point(u, .16)
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  }
  assert.ok(facing(.08) > 0 && facing(.88) < 0)
  const front = paperSurface(0, aspect), back = paperSurface(1, aspect)
  for (const u of [0, .35, 1]) for (const v of [0, .66, 1]) {
    const a = front.point(u, v), b = back.point(u, v)
    assert.ok(Math.abs(a.x + b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6 && Math.abs(b.z) < 1e-6)
  }
  let y = 0
  for (let i = 0; i <= 60; i++) {
    const at = ALBUM.release + .14 + (ALBUM.cover - ALBUM.release - .14) * i / 100
    const { hand, sheets } = albumFrame(box, at, 3, n, 0, 0, 2.45)
    if (hand.grip === 1) {
      assert.ok(Math.abs(hand.x * width - sheets[3].cornerX) < 1e-6)
      assert.ok(Math.abs(hand.y * height - sheets[3].cornerY) < 1e-6)
    }
    assert.ok(hand.y >= y, 'fall continues down after release')
    y = hand.y
  }
  assert.ok(y > 1, 'avatar leaves the frame before the zoom')
  const frame = (turn: number, dir: number) => albumFrame(box, v, dir > 0 ? n - 1 : 0, n, turn, dir)
  for (const dir of [-1, 1]) {
    const start = frame(0, dir)
    const free = frame(.5, dir)
    assert.equal(start.hand.grip, 1)
    assert.equal(free.hand.grip, 0)
    if (dir === 1) assert.ok(free.hand.y > start.hand.y + .1, 'visible drop')
    for (let i = 65; i <= 100; i++) {
      const { hand, sheets, active } = frame(i / 100, dir)
      assert.equal(active, dir > 0 ? 0 : n - 1)
      assert.equal(hand.grip, 1)
      assert.ok(Math.abs(hand.x * width - sheets[active].cornerX) < 1e-6)
      assert.ok(Math.abs(hand.y * height - sheets[active].cornerY) < 1e-6)
    }
  }
  for (const at of [ALBUM.cover, ALBUM.open]) {
    const { sheets, open } = albumFrame(box, at, 0, n, 0, 0)
    const center = sheets[0]
    assert.equal(open, 0)
    assert.equal(center.opacity, 1)
    assert.ok(Math.abs(center.angle) < 1e-6)
    assert.ok(center.scale * box.w >= width && center.scale * box.h >= height)
    assert.ok(sheets.slice(1).every(s => s.opacity === 0))
  }
}
console.log('Archive, timed release, grip, paper fold and wipe: ok')
