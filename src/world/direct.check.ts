// Self-check for the director. Run: node src/world/direct.check.ts
import assert from 'node:assert/strict'
import { footAt } from './stride.ts'
import { TREAD, walkPhaseAt } from './direct.ts'
import { TOTAL, X_NOW, SEG, PORTAL, STATIONS, STOP_AT, ageAt, chase, cruise, direct, walkV, walkX, floorAt, stepY, frameFor, restV, strideAt } from './direct.ts'

assert.equal(cruise(0), 0)
assert.ok(Math.abs(cruise(1) - 1) < 1e-9)
for (let u = 0; u < 1; u += 0.001) assert.ok(cruise(u + 0.001) >= cruise(u), 'cruise is monotonic')

assert.ok(Math.abs(walkV(X_NOW) - SEG.walk[1]) < 1e-3)
const { diploma, uni, milano, lavoro } = STATIONS
assert.ok(walkV(diploma) < walkV(uni) && walkV(uni) < walkV(milano) && walkV(milano) < walkV(lavoro) && walkV(lavoro) < walkV(X_NOW))

// The playhead chases the scroll but never walks him faster than the cap, both ways, and still gets there.
for (const [from, to] of [[SEG.peak[0], SEG.close[1]], [SEG.close[1], SEG.peak[0]]]) {
  let lv = from
  let frames = 0
  for (; Math.abs(lv - to) > 1e-3 && frames < 60 * 60; frames++) {
    const next = chase(lv, to, 1 / 60, 1.7)
    assert.ok(Math.abs(walkX(next) - walkX(lv)) <= (1.7 * strideAt(walkX(lv))) / 60 + 1e-6, `too fast at ${lv}`)
    lv = next
  }
  assert.ok(frames < 60 * 60, `the playhead reaches ${to}`)
}
assert.equal(chase(7, 10, 1 / 60, Infinity), 7 + 3 * (1 - Math.exp(-5 / 60)), 'map jumps are not capped')
// Where the text is up the playhead crawls at the reading pace, even where he stands still (no strides to cap).
const [arrive] = STOP_AT.uni
assert.ok(Math.abs(chase(arrive + 0.05, TOTAL, 1 / 60, 1.7, 0.2) - (arrive + 0.05 + 0.2 / 60)) < 1e-9, 'the pace caps a stop')
assert.ok(chase(3, 2, 1 / 60, 1.7, 0.2) < 3, 'the pace caps backwards too')

for (let x = 0; x < X_NOW; x += 0.5) assert.ok(ageAt(x + 0.5) >= ageAt(x), 'age only grows along the road')

// He stands still at every station, and the stairs start and end on the ground.
for (const [k, [a, l]] of Object.entries(STOP_AT)) {
  for (let v = a; v <= l; v += 0.01) assert.equal(walkX(v), STATIONS[k as keyof typeof STATIONS], `still at ${k}`)
}
assert.ok(floorAt(STATIONS.diploma) === 0 && floorAt(STATIONS.lavoro) === 0 && floorAt(X_NOW) === 0 && floorAt(-5) === 0)
assert.ok(floorAt(STATIONS.milano) > floorAt(STATIONS.uni) && floorAt(STATIONS.uni) > 0, 'the studies climb')
for (let x = -7; x < X_NOW + 2; x += 0.01) {
  assert.ok(floorAt(x) >= 0, `floor at ${x}`)
  assert.ok(Math.abs(stepY(x + 0.01) - stepY(x)) < 0.02, `his feet do not jump a step at ${x}`)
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
    const sole = stepY(x) + height - 0.16 * Math.sin(roll) + 0.148 * (1 - Math.cos(roll))
    assert.ok(Math.abs(toe - centre - 0.16) < 1e-6, `sliding at ${x}`)
    assert.ok(Math.abs(sole - floorAt(centre)) < 1e-6, `floating at ${x}`)
    for (const side of [true, false]) {
      for (const speed of [0, 0.5, 1]) {
        const pose = footAt(x, side, speed)
        const dy = Math.sin(pose.roll)
        const dz = Math.cos(pose.roll)
        for (const tip of [-0.08, 0.16]) {
          const point = x + pose.forward - 0.148 * dy + tip * dz
          const y = stepY(x) + pose.height - tip * dy + 0.148 * (1 - dz)
          assert.ok(y >= floorAt(point) - 1e-6, `shoe intersects step at ${x}`)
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
  // the crane hands a far target (x 12) back to the walk, the fastest aim change on the page
  assert.ok(tgtJump < 0.12, `target jumps ${tgtJump.toFixed(3)} at v=${v.toFixed(3)}`)
  assert.ok(Math.abs(s.ax - prev.ax) < 0.05, `avatar jumps at v=${v.toFixed(3)}`)
  for (const k of ['yaw', 'sit', 'offer', 'pockets', 'dark'] as const) {
    assert.ok(Math.abs(s[k] - prev[k]) < 0.05, `${k} jumps at v=${v.toFixed(3)}`)
  }
  prev = s
}

const portrait = frameFor(direct(0), 0.46, 1.7)
assert.ok(Number.isFinite(portrait.cam[0]) && portrait.fov > direct(0).fov)

// The panel covers the screen across the cut, and reduced motion never rests inside the portal.
assert.ok(PORTAL.fill[1] < PORTAL.cut && PORTAL.cut < PORTAL.open[0])
assert.ok(restV(1.9) !== restV(2.1) && restV(1.9) < PORTAL.fill[0] && restV(2.1) > PORTAL.open[1])

console.log('direct.check: ok')
