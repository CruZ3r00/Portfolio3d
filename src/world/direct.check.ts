// Self-check for the director. Run: node src/world/direct.check.ts
import assert from 'node:assert/strict'
import { footAt } from './stride.ts'
import { MAX_SPEED, MAX_STRIDES, flowAt, glide, pacing, readingTarget, roomPassage, tripDuration, wheelDelta } from './motion.ts'
import { CHANGE, TREAD, TOUCHDOWN, compressionAt, landingPhase, walkWeight, walkPhaseAt, captionAt, laneAt } from './direct.ts'
import { TOTAL, X_NOW, SEG, PORTAL, ALBUM, STATIONS, STOP_AT, ageAt, chase, cruise, direct, walkV, walkX, airAt, depthAt, bendAt, rollAt, landingX, EDGE, LAND, frameFor, restV, strideAt } from './direct.ts'

assert.equal(cruise(0), 0)
assert.ok(Math.abs(cruise(1) - 1) < 1e-9)
for (let u = 0; u < 1; u += 0.001) assert.ok(cruise(u + 0.001) >= cruise(u), 'cruise is monotonic')

assert.ok(Math.abs(walkV(X_NOW) - SEG.walk[1]) < 1e-3)
const { atm, invision } = STATIONS
assert.ok(walkV(atm) < walkV(invision) && walkV(invision) < walkV(ALBUM.x) && walkV(ALBUM.x) < walkV(X_NOW))
assert.equal(walkX(ALBUM.release), ALBUM.x)
assert.equal(walkX(ALBUM.open), ALBUM.x)
assert.equal(captionAt(walkX(ALBUM.enter - .08), invision), 0, 'last caption clears before the reach')
for (let x = 0; x <= X_NOW; x += .007) {
  assert.ok(Math.abs(walkX(walkV(x)) - x) < 1e-8, 'inverse drift at ' + x)
}

// Keep the airborne crossings short without speeding up the walk or
// cutting into the pauses for reading.
for (const [a, b] of [[SEG.walk[0], STOP_AT.atm[0]], [STOP_AT.atm[1], STOP_AT.invision[0]], [STOP_AT.invision[1], ALBUM.catch]]) {
  for (const fps of [30, 60, 120]) {
    let v = a
    for (let frame = 0; frame < 2.6 * fps && v < b; frame++) v = chase(v, b + .31, 1 / fps, MAX_STRIDES, MAX_SPEED)
    assert.ok(v >= b, 'crossing takes too long at ' + a)
  }
}

// Each gap has a single readable destination in either direction. The
// reverse of the card is part of the fall, never a reading stop.
for (const v of [.7, 1.6, 2.7, 4.2, 5.5, 7, 8.25, ALBUM.enter, ALBUM.cover, ALBUM.end, TOUCHDOWN[0], SEG.close[0] + .2]) {
  const forward = readingTarget(v, 1)!
  const backward = readingTarget(v, -1)!
  assert.ok(backward < v && forward > v)
  assert.equal(readingTarget(forward, 1), undefined)
  assert.equal(readingTarget(backward, -1), undefined)
  if (v > ALBUM.release) {
    assert.ok(forward > SEG.close[0] + .6)
    assert.equal(backward, (ALBUM.catch + ALBUM.release) / 2)
  }
}
for (const v of [0, 1, PORTAL.cut, 3.5, 4.9, 6.3, 7.67, 8.87, ALBUM.catch, ALBUM.release, TOTAL]) {
  for (const dir of [-1, 1]) assert.equal(readingTarget(v, dir), undefined)
}
assert.equal(readingTarget(8.5, 0), undefined)

// A single nudge commits the whole change, even if the scroll then
// stops or jitters backwards. The next nudge can replay it in reverse.
for (const fps of [12, 30, 60, 120]) {
  const step = roomPassage()
  for (const dir of [1, -1]) {
    let v = CHANGE[dir > 0 ? 0 : 1] as number
    assert.equal(step(v, v, 1 / fps, false), undefined)
    for (let i = 0; i < fps * 2; i++) {
      const request = v + dir * (i === 0 ? .01 : i % 2 ? 0 : -.01)
      const next = step(v, request, 1 / fps, false)!
      assert.ok(dir * (next.v - v) > 0)
      v = next.v
      if (next.landing !== undefined) {
        assert.ok(Math.abs((i + 1) / fps - 1.04) <= 1 / fps + 1e-8)
        assert.ok(dir * (next.landing - v) > 0)
        assert.equal(step(v, next.landing, 1 / fps, false), undefined)
        break
      }
    }
    assert.equal(v, CHANGE[dir > 0 ? 1 : 0])
  }
  assert.equal(step(3.4, 4.6, 1 / fps, true), undefined)
  assert.ok(step(4.2, 4.2, 1 / fps, false)!.v > 4.2)
}
assert.equal(walkX(TOUCHDOWN[0]), LAND)
assert.equal(walkX(TOUCHDOWN[1]), LAND)
assert.equal(compressionAt(.28), 1)
for (let v = ALBUM.open; v < SEG.close[0]; v += .001) {
  const x = walkX(v)
  if (v <= TOUCHDOWN[1]) assert.equal(walkWeight(x), 0)
  if (compressionAt(landingPhase(v)) > 0) assert.equal(x, LAND)
  if (v > TOUCHDOWN[1]) assert.ok(walkWeight(x) > 0)
}

// The playhead chases the scroll but never walks him faster than the cap, both ways, and still gets there.
for (const [from, to] of [[SEG.peak[0], SEG.close[1]], [SEG.close[1], SEG.peak[0]]]) {
  let lv = from
  let frames = 0
  for (; Math.abs(lv - to) > 1e-3 && frames < 60 * 60; frames++) {
    const next = chase(lv, to, 1 / 60, MAX_STRIDES, MAX_SPEED)
    assert.ok(Math.abs(walkX(next) - walkX(lv)) <= (MAX_STRIDES * strideAt(walkX(lv))) / 60 + 1e-6, `too fast at ${lv}`)
    lv = next
  }
  assert.ok(frames < 60 * 60, `the playhead reaches ${to}`)
}
assert.equal(chase(7, 10, 1 / 60, Infinity), 7 + 3 * (1 - Math.exp(-5 / 60)), 'map jumps are not capped')
// Where the text is up the playhead crawls at the reading pace, even where he stands still (no strides to cap).
const [arrive] = STOP_AT.atm
assert.ok(Math.abs(chase(arrive + 0.05, TOTAL, 1 / 60, 1.7, 0.2) - (arrive + 0.05 + 0.2 / 60)) < 1e-9, 'the pace caps a stop')
assert.ok(chase(3, 2, 1 / 60, 1.7, 0.2) < 3, 'the pace caps backwards too')

// Map trips ease both ways. A held passage must never accumulate more
// than a fraction of a second of input, even on the longest text.
assert.equal(glide(0), 0)
assert.equal(glide(1), 1)
assert.ok(tripDuration(0, 12) > tripDuration(2, 3))
assert.equal(tripDuration(2, 5), tripDuration(5, 2))
const holds = [{ a: 4.2, b: 4.5, pace: 0.012 }]
for (let i = 0; i <= 100; i++) {
  const p = i / 100
  assert.ok(Math.abs(glide(p) + glide(1 - p) - 1) < 1e-10)
  const { lead, pace } = pacing(3.9 + p, holds)
  assert.ok(lead <= 0.44 && lead / pace <= 0.751)
}
assert.ok(Math.abs(pacing(4.3, holds).pace - 0.18) < 1e-9, 'long text never locks scrolling')
for (const dir of [-1, 1]) {
  const delta = wheelDelta(2, 2, dir * 10, holds)
  assert.ok(delta * dir > 0.4 && delta * dir <= 0.44)
  assert.ok(Math.abs(wheelDelta(2, 2 + delta, dir * 10, holds)) < 1e-8, 'no input backlog')
  assert.ok((delta + wheelDelta(2, 2 + delta, -dir * 0.1, holds)) * dir < 0, 'reverse immediately')
  const at = dir > 0 ? 4.1 : 4.6
  assert.ok(wheelDelta(at, at, dir, holds) * dir < 0.24, 'slow down before the text')
  const x = walkX(7)
  assert.ok(Math.abs(walkX(7 + wheelDelta(7, 7, dir, holds)) - x) <= MAX_STRIDES * strideAt(x) * 0.75 + 1e-8)
}
for (const fps of [15, 30, 60, 120]) {
  let speed = 0
  for (let frame = 0; frame < fps; frame++) speed = flowAt(speed, 1 / fps, 1 / fps)
  assert.ok(speed > 0.97 && speed < 1)
  for (let frame = 0; frame < fps; frame++) speed = flowAt(speed, -1 / fps, 1 / fps)
  assert.ok(speed < -0.97 && speed > -1)
  for (let frame = 0; frame < fps; frame++) speed = flowAt(speed, 0, 1 / fps)
  assert.ok(Math.abs(speed) < 0.003)
}

for (let x = 0; x < X_NOW; x += 0.5) assert.ok(ageAt(x + 0.5) >= ageAt(x), 'age only grows along the road')

// The avatar pauses in flight at each story beat.
for (const [k, [a, l]] of Object.entries(STOP_AT)) {
  for (let v = a; v <= l; v += 0.01) assert.equal(walkX(v), STATIONS[k as keyof typeof STATIONS], `still at ${k}`)
}
assert.equal(depthAt(EDGE), 0)
assert.equal(depthAt(X_NOW), LAND - EDGE)
assert.equal(rollAt(EDGE), 0)
assert.ok(Math.abs(rollAt(LAND) - 2 * Math.PI) < 1e-8)
assert.equal(airAt(0), 0)
assert.equal(airAt(LAND), 0)
assert.equal(landingX(LAND), landingX(X_NOW))
assert.ok(Math.cos(rollAt(STATIONS.invision)) < -0.6)
// Keep the avatar and the text on opposite sides in both orientations.
// Project its pivot onto the camera's right axis, in fractions of a viewport.
for (const [i, x] of Object.values(STATIONS).entries()) {
  assert.equal(airAt(x), 1)
  const side = i % 2 ? -1 : 1
  assert.equal(laneAt(x), side)
  assert.equal(captionAt(x, x), 1)
  for (const aspect of [0.46, 1, 1.3, 1.8, 2.4]) {
    const { cam, target, fov } = frameFor(direct(walkV(x)), aspect, 1.76)
    const dx = cam[0] - target[0]
    const dz = cam[2] - target[2]
    const dist = Math.hypot(dx, cam[1] - target[1], dz)
    const offset = (target[0] - x) * dz / Math.hypot(dx, dz)
    const fraction = side * offset / (2 * dist * aspect * Math.tan(fov * Math.PI / 360))
    assert.ok(fraction > (aspect <= 1 ? 0.14 : 0.22) && fraction < 0.32)
  }
}
for (let x = 0; x < X_NOW; x += 0.01) {
  const captions = Object.values(STATIONS).filter(stop => captionAt(x, stop) > 0)
  assert.ok(captions.length <= 1, 'no overlapping captions')
  if (captions.length) assert.ok(laneAt(x) * laneAt(captions[0]) > 0, 'caption leaves before the crossing')
  assert.ok(depthAt(x + 0.01) >= depthAt(x))
  assert.ok(Math.abs(bendAt(x + 0.01) - bendAt(x)) < 0.03)
  assert.ok(Math.abs(rollAt(x + 0.01) - rollAt(x)) < 0.01)
}

// The front of the supporting shoe stays on its tread, through toe-off and
// the phase wrap. The same poses play in reverse when scrolling back.
for (let i = 13; i < 60; i++) {
  const start = i * TREAD
  const centre = start + TREAD / 2
  const left = i % 2 === 0
  const phase = walkPhaseAt(start)
  assert.ok(Math.abs(walkPhaseAt(start + TREAD) - phase - Math.PI) < 1e-8)
  for (let k = 0; k <= 50; k++) {
    const x = start + TREAD * k / 50
    const { forward, height, roll } = footAt(x, left, 1)
    const toe = x + forward + 0.045 - 0.148 * Math.sin(roll) + 0.16 * Math.cos(roll)
    const sole = height - 0.16 * Math.sin(roll) + 0.148 * (1 - Math.cos(roll))
    assert.ok(Math.abs(toe - centre - 0.16) < 1e-6, `sliding at ${x}`)
    assert.ok(Math.abs(sole) < 1e-6, `floating at ${x}`)
    for (const side of [true, false]) {
      for (const speed of [0, 0.5, 1]) {
        const pose = footAt(x, side, speed)
        const dy = Math.sin(pose.roll)
        const dz = Math.cos(pose.roll)
        for (const tip of [-0.08, 0.16]) {
          const y = pose.height - tip * dy + 0.148 * (1 - dz)
          assert.ok(y >= -1e-6, `shoe intersects deck at ${x}`)
        }
      }
      const before = footAt(x - 1e-5, side, 1)
      const after = footAt(x + 1e-5, side, 1)
      assert.ok(Math.abs(before.roll - after.roll) + Math.abs(before.height - after.height) + Math.abs(before.forward - after.forward) < 0.001)
    }
  }
}

// The film has one authored cut, hidden behind the portal panel: everywhere else small scroll steps only move things a little.
const STEP = 0.002
let prev = direct(0)
for (let v = STEP; v <= TOTAL; v += STEP) {
  const s = direct(v)
  for (const k of ['ax', 'yaw', 'sit', 'pockets', 'offer', 'look', 'fov', 'dark'] as const) {
    assert.ok(Number.isFinite(s[k]), `${k} finite at ${v}`)
  }
  if (v - STEP < PORTAL.cut && v >= PORTAL.cut) {
    assert.ok(prev.ax === X_NOW && s.ax === 0, 'the cut goes from today to the childhood room')
    prev = s
    continue
  }
  const camJump = Math.hypot(s.cam[0] - prev.cam[0], s.cam[1] - prev.cam[1], s.cam[2] - prev.cam[2])
  const tgtJump = Math.hypot(s.target[0] - prev.target[0], s.target[1] - prev.target[1], s.target[2] - prev.target[2])
  assert.ok(camJump < 0.08, `camera jumps ${camJump.toFixed(3)} at v=${v.toFixed(3)}`)
  assert.ok(tgtJump < 0.12, `target jumps ${tgtJump.toFixed(3)} at v=${v.toFixed(3)}`)
  assert.ok(Math.abs(s.ax - prev.ax) < 0.05, `avatar jumps at v=${v.toFixed(3)}`)
  for (const k of ['yaw', 'sit', 'offer', 'pockets', 'dark'] as const) {
    assert.ok(Math.abs(s[k] - prev[k]) < 0.05, `${k} jumps at v=${v.toFixed(3)}`)
  }
  prev = s
}

const portrait = frameFor(direct(0), 0.46, 1.7)
assert.ok(Number.isFinite(portrait.cam[0]) && portrait.fov > direct(0).fov)
for (const aspect of [0.46, 0.56, 0.75, 1, 1.3, 1.6]) {
  let prev = frameFor(direct(5), aspect, 1.25)
  for (let v = 5.002; v <= TOTAL; v += STEP) {
    const next = frameFor(direct(v), aspect, 1.25)
    assert.ok(Math.hypot(...next.cam.map((n, i) => n - prev.cam[i])) < 0.13, `camera jump at ${v}`)
    assert.ok(Math.hypot(...next.target.map((n, i) => n - prev.target[i])) < 0.18, `target jump at ${v}`)
    prev = next
  }
}

// The panel covers the screen across the cut, and reduced motion never rests inside the portal.
assert.ok(PORTAL.fill[1] < PORTAL.cut && PORTAL.cut < PORTAL.open[0])
assert.ok(restV(1.9) !== restV(2.1) && restV(1.9) < PORTAL.fill[0] && restV(2.1) > PORTAL.open[1])

console.log('direct.check: ok')
