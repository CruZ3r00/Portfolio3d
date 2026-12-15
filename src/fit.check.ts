// node --experimental-strip-types src/fit.check.ts
import assert from 'node:assert/strict'
import { fitBox } from './fit.ts'
import { pixelRatio } from './gl/resolution.ts'

const dpr = pixelRatio(390, 844, 3)
assert.ok(dpr > 2 && 390 * 844 * dpr ** 2 <= 2_000_001)
assert.equal(pixelRatio(844, 390, 3), dpr, 'same resolution in landscape')
assert.equal(pixelRatio(390, 844, 1), 1)

// where the block lands once scaled about its origin
const land = (top: number, h: number, min: number, max: number) => {
  const { s, originY } = fitBox(top, h, min, max)
  const o = top + originY
  return { s, top: o + s * (top - o), bottom: o + s * (top + h - o) }
}
const near = (a: number, b: number) => Math.abs(a - b) < 0.01

assert.deepEqual(fitBox(100, 200, 72, 600), { s: 1, originY: 0 }, 'a block with room is left alone')

let r = land(40, 400, 72, 440) // anchored on the map line, too tall: shrinks upwards from its bottom
assert.ok(near(r.top, 72) && near(r.bottom, 440), 'bottom-anchored block fits under the bar')

r = land(-10, 420, 72, 300) // centred, taller than the room both ways
assert.ok(near(r.top, 72) && near(r.bottom, 300) && r.s < 1, 'centred block fills the room')

r = land(60, 100, 72, 600) // fits, but starts under the bar
assert.ok(r.top >= 72 - 0.01 && r.bottom <= 600 && r.s > 0.99, 'a misplaced block is moved, not shrunk')

r = land(0, 2000, 72, 300) // no room at all: never below half size
assert.equal(r.s, 0.5)

console.log('fit.check: ok')
