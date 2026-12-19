import assert from 'node:assert/strict'
import { filmRatio, frameBudget } from './resolution.ts'

for (const [w, h, budget] of [[390, 844, 1_300_000], [1440, 900, 2_500_000], [3840, 2160, 2_500_000]]) {
  assert.ok(filmRatio(w, h, 3) ** 2 * w * h <= budget + 1)
}
const adjust = frameBudget()
let dpr = 2
const run = (fps: number, seconds: number) => {
  for (let i = 0; i < fps * seconds; i++) dpr = adjust(1 / fps, dpr, 2)
}
run(60, 1)
dpr = adjust(.18, dpr, 2)
run(60, 1)
assert.equal(dpr, 2, 'one slow upload does not resize the canvas')
run(30, 5)
assert.equal(dpr, 1, 'sustained slow frames lower the resolution')
run(60, 3)
assert.equal(dpr, 1, 'wait for stable playback')
run(60, 40)
assert.equal(dpr, 2, 'restore full resolution')
console.log('resolution.check: ok')
