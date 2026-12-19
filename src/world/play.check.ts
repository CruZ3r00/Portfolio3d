// Run with node src/world/play.check.ts
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { direct, frameFor, MONITOR_X, SEG, STAND_UP, STATIONS, restV } from './direct.ts'
import { ROUND, jumps, playAt, seatPhase, readingAt, tramAt, stillAt, typingAt, peekAt } from './play.ts'

// A paused scroll at either side of the cue must leave him seated or
// standing. Reversing the scroll during the hop reverses it from that pose.
for (const fps of [12, 30, 60, 120]) {
  let seat = 0
  for (let i = 0; i < fps; i++) seat = seatPhase(seat, 0.4, 1 / fps)
  assert.equal(seat, 1)
  for (let i = 0; i < fps; i++) seat = seatPhase(seat, 0.1, 1 / fps)
  assert.equal(seat, 0)
  let halfway = 0
  for (let i = 0; i < Math.round(0.36 * fps); i++) halfway = seatPhase(halfway, 1, 1 / fps)
  assert.ok(halfway > 0 && halfway < 1)
  assert.ok(seatPhase(halfway, 0, 1 / fps) < halfway)
}

// Keep the outer corners of the chair and CRT in frame through the
// push-in, including the horizontal parallax from the pointer.
const tvCorner = new Vector3(0.275, 0.65, 0.317).applyAxisAngle(new Vector3(0, 1, 0), -0.9273)
tvCorner.add(new Vector3(MONITOR_X, 0, -0.3))
const chairCorner = new Vector3(-0.72, 0.91, -0.23)
const consoleCorner = new Vector3(0.183, 0.02, 0.13).applyAxisAngle(new Vector3(0, 1, 0), -0.46)
consoleCorner.add(new Vector3(0.53, 0, 0.325))
for (const aspect of [390 / 844, 360 / 640, 3 / 4, 1, 1.29, 4 / 3, 16 / 10, 16 / 9]) {
  for (let v = 2.8; v < SEG.peak[0]; v += 0.05) {
    const f = frameFor(direct(v), aspect, 1.25)
    const camera = new PerspectiveCamera(f.fov, aspect, 0.05, 160)
    for (const move of [-0.12, 0.12]) {
      camera.position.set(...f.cam)
      camera.position.x += move
      camera.lookAt(...f.target)
      camera.updateMatrixWorld()
      for (const point of [tvCorner, chairCorner, consoleCorner]) {
        const { x, y } = point.clone().project(camera)
        assert.ok(Math.max(Math.abs(x), Math.abs(y)) < 1, `outside frame at ${v}, aspect ${aspect}`)
      }
    }
  }
}

// Both captions, including their reduced-motion frames, keep him at
// the same keyboard. Only stand once the last words start fading.
for (const v of [4.38, 4.7, 5.55, 6.21, STAND_UP, restV(4.7), restV(6.21)]) {
  assert.equal(direct(v).sit, 1)
  assert.equal(direct(v).studio, 1)
}
assert.equal(direct(SEG.walk[0]).sit, 0)
assert.equal(direct(SEG.walk[0]).studio, 0)
assert.equal(typingAt(1.56).check, 1)
assert.equal(typingAt(6.58).check, 1)
assert.ok(typingAt(0).left > .9 && typingAt(0).right < .1)
assert.ok(typingAt(.11).right > .9 && typingAt(.11).left < .1)

for (const [i, jump] of jumps.entries()) {
  const { start, duration } = jump
  assert.equal(playAt(start).u, 0)
  assert.ok(playAt(start - 0.02).press > 0.95)
  const top = playAt(start + duration / 2)
  assert.ok(Math.abs(top.u - 0.5) < 1e-8 && top.step === i)
  assert.ok(playAt(start + duration / 2 + 0.08).glint > 0.99)
  const landed = playAt(start + duration + 0.09)
  assert.equal(landed.u, 1)
  assert.ok(landed.impact > 0.99)
  assert.equal(playAt(start + duration + 0.55).cheer > 0.99, i === jumps.length - 1)
}

// The boy lowers the controller while reading code, even mid-jump.
for (let t = 0; t < ROUND; t += 0.01) {
  const quiet = playAt(t, readingAt(4.7))
  for (const key of ['gaze', 'steer', 'swing', 'gather', 'press', 'spring', 'impact', 'glint', 'cheer', 'kick'] as const) {
    assert.ok(quiet[key] === 0)
  }
  const { position, door } = tramAt(t)
  if (door > 0) assert.ok(Math.abs(position) === 1, 'tram stopped before doors open')
  assert.ok(Math.abs(tramAt(t + 0.001).position - position) < 0.002, 'tram is continuous at the terminus')
}
assert.equal(readingAt(3.3), 0)
assert.equal(tramAt(stillAt(STATIONS.atm)).door, 1)

// Neither the hero nor the boy should pop as the camera moves on to
// another island or wraps back to the start.
for (const edge of [...jumps.slice(1).map(j => j.start - 0.55), ROUND]) {
  const before = playAt(edge - 1e-6)
  const after = playAt(edge + 1e-6)
  for (const key of ['gaze', 'steer', 'swing', 'gather', 'press', 'spring', 'impact', 'glint', 'cheer', 'kick'] as const) {
    assert.ok(Math.abs(before[key] - after[key]) < 0.001, `${key} jumps at ${edge} s`)
  }
  assert.equal((before.step+before.u) % jumps.length, after.step+after.u)
}
// He looks to both sides, and the head comes back without a jump.
const looks = Array.from({ length: 361 }, (_, i) => peekAt(i / 100).yaw)
assert.ok(Math.max(...looks) > .6 && Math.min(...looks) < -1.1)
assert.ok(looks.every((yaw, i) => !i || Math.abs(yaw - looks[i - 1]) < .05))
assert.ok(Math.abs(looks[0]) < 1e-9 && Math.abs(looks.at(-1)!) < 1e-9 && peekAt(99).weight === 0)
console.log('play.check: ok')
