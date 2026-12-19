// node src/world/react.check.ts
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, Ray, Vector3 } from 'three'
import { REACH, along, createItems, drift, paddleAt, rollHome, shake } from './react.ts'

// A click restarts the clock, and the count catches up without a jump.
const set = createItems()
const mug = new Mesh(new BoxGeometry(.1, .2, .1))
mug.position.set(1, 2, 3)
new Group().add(mug)
const item = set.add(mug)
assert.ok(item.proxy.getWorldPosition(new Vector3()).distanceTo(mug.position) < 1e-6)
assert.ok(Math.abs(shake(item.age, 3, 4)) < 1e-9, 'it must start at rest')
item.count++
item.age = 0
let before = 0
for (let i = 0; i < 300; i++) {
  set.update(1 / 60, false)
  assert.ok(item.turns >= before && item.turns - before < .04)
  before = item.turns
}
assert.ok(Math.abs(item.turns - 1) < .001 && Math.abs(item.age - 5) < 1e-6)
item.count++
set.update(1 / 60, true)
assert.ok(item.turns === 2 && Math.abs(shake(item.age, 3, 4)) < 1e-9, 'reduced motion goes straight to the result')

// The chair follows the pointer along its own line, from any viewpoint.
const axis = new Vector3(-1, 0, 0)
const grip = new Vector3(-.4, .8, .1)
for (const eye of [new Vector3(-2.6, 2.4, 2.8), new Vector3(.5, 1, 4)]) for (const s of [-.3, 0, .7]) {
  const to = grip.clone().addScaledVector(axis, s)
  assert.ok(Math.abs(along(new Ray(eye, to.sub(eye).normalize()), grip, axis) - s) < 1e-9)
}

// He walks it home in a few seconds. A foot on the floor stays where it is.
for (const fps of [30, 120]) {
  let back = REACH
  let seconds = 0
  const steps = [0, 0]
  while (back > .002) {
    const next = rollHome(back, 1 / fps)
    assert.ok(next < back && back - next < 1 / fps, 'it only rolls forwards')
    for (const [i, left] of [true, false].entries()) {
      const a = paddleAt(back, left)
      const b = paddleAt(next, left)
      if (!a.lift && !b.lift) assert.ok(Math.abs(a.forward - back - (b.forward - next)) < 1e-9, 'the planted foot slid')
      if (a.lift && !b.lift) steps[i]++
      assert.ok(Math.abs(a.forward - b.forward) < .11, 'a foot jumped')
    }
    assert.ok(!paddleAt(back, true).lift || !paddleAt(back, false).lift, 'both feet in the air')
    back = next
    seconds += 1 / fps
  }
  assert.ok(seconds > 2 && seconds < 4.5, seconds + ' s')
  assert.ok(steps[0] && steps[1], 'both legs work')
}
assert.ok(Math.abs(paddleAt(0, true).forward) < 1e-9 && Math.abs(paddleAt(0, false).forward) < 1e-9)

// The way back to the path starts from his speed, never turns around and stops on it.
const out = new Vector3()
const from = new Vector3(3, 1, 0)
const still = new Vector3()
let last = from.length()
for (let t = 0; t <= 2; t += 1 / 60) {
  const d = drift(from, still, t, 2, out).length()
  assert.ok(d <= last + 1e-9, 'it must only get closer')
  last = d
}
assert.ok(drift(from, still, 2, 2, out).length() < 1e-9, 'on the path')
const speed = new Vector3(0, 2, 0)
assert.ok(drift(from, speed, 1e-4, 2, out).sub(from).divideScalar(1e-4).distanceTo(speed) < .01, 'no jerk on release')

console.log('react.check: ok')
