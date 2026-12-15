// Run with node src/touch.check.ts
import assert from 'node:assert/strict'
import { touchMotion } from './touch.ts'
import { TOTAL, chase, strideAt, walkX } from './world/direct.ts'
import { LEAD } from './world/motion.ts'

const gestures = touchMotion()
const step = (v: number, dt = 1 / 60, pace = Infinity) => gestures.step(v, dt, 1.7, pace) ?? v
assert.equal(chase(1, 2, 0, Infinity), 1)

// Each fling travels about the same distance at different refresh rates.
for (const fps of [15, 30, 60, 120]) {
  const dt = 1 / fps
  for (const dir of [-1, 1]) {
    for (const [start, pace] of [[2, Infinity], [4, 0.045], [7, Infinity]]) {
      gestures.start(0)
      gestures.move(dir * 0.3, 60)
      gestures.end(70)
      let v = start
      for (let i = 0; i < fps * 4; i++) {
        const next = step(v, dt, pace)
        const distance = (next - v) * dir
        assert.ok(distance >= 0 && distance <= Math.min(5 * LEAD, pace) * dt + 1e-9)
        assert.ok(Math.abs(walkX(next) - walkX(v)) <= 1.7 * strideAt(walkX(v)) * dt + 1e-8)
        if (i === fps) assert.ok(distance > 0, 'a flick continues after release')
        v = next
      }
      if (start === 2) assert.ok(Math.abs(v - start) > 1 && Math.abs(v - start) < 1.1)
      assert.equal(step(v, dt), v, 'inertia comes to rest')
    }
  }
}

gestures.start(0)
gestures.move(0.25, 50)
gestures.end(60)
assert.ok(step(1) > 1)
gestures.start(100)
assert.equal(step(1), 1, 'touching again brakes immediately')
gestures.move(-0.2, 135)
assert.ok(step(1) < 1)
gestures.cancel()
assert.equal(step(1), 1, 'cancel clears buffered motion')

gestures.start(0)
gestures.move(0.15, 30)
assert.equal(step(TOTAL), TOTAL)
gestures.move(-0.2, 60)
assert.ok(step(TOTAL) < TOTAL, 'reverse at the edge without lifting')
for (let i = 0; i < 10; i++) step(1)
gestures.end(300)
assert.equal(step(1), 1, 'holding still before lifting prevents a fling')

console.log('touch.check: ok')
