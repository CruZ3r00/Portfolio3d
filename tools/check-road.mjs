// Check attachment in 3D, independent of screen size and camera perspective.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { runnerImport } from 'vite'
import { EDGE, LAND, airAt } from '../src/world/direct.ts'

const { module: { createRoad } } = await runnerImport('./src/world/road.ts')
const road = createRoad()
const cursor = road.mesh.getObjectByName('paper-plane')
const wake = road.mesh.getObjectByName('wake')
const vertices = wake.geometry.attributes.position
const left = new Vector3()
const right = new Vector3()
for (const direction of [1, -1]) {
  for (let i = 0; i <= 500; i++) {
    const x = EDGE - .32 + (LAND - EDGE + .32) * (direction > 0 ? i : 500 - i) / 500
    road.update(x, i / 60, direction, 0)
    assert.equal(wake.parent.visible, airAt(x) > 0)
    if (!wake.parent.visible) continue
    left.fromBufferAttribute(vertices, 0)
    right.fromBufferAttribute(vertices, 1)
    const centre = left.clone().lerp(right, .5)
    assert.ok(centre.distanceTo(cursor.position) < 2e-6, 'detached wake at ' + x)
    const forward = new Vector3(0, -1, 0).applyQuaternion(cursor.quaternion)
    assert.ok(Math.abs(forward.dot(right.sub(left))) < 4e-6, 'misaligned wake at ' + x)
  }
}
// Dragged off the route the plane goes after him, the ribbon stays tied to it, then both come back.
const x = (EDGE + LAND) / 2
const pull = new Vector3(2, 1.5, -.2)
let time = 100
road.update(x, time, 0, 0)
const home = cursor.position.clone()
const fly = () => {
  for (let i = 0; i < 240; i++) {
    road.update(x, time += 1 / 60, 0, 0, 0, pull)
    left.fromBufferAttribute(vertices, 0)
    right.fromBufferAttribute(vertices, 1)
    assert.ok(left.clone().lerp(right, .5).distanceTo(cursor.position) < 2e-6, 'detached wake off the route')
    const forward = new Vector3(0, -1, 0).applyQuaternion(cursor.quaternion)
    assert.ok(Math.abs(forward.dot(right.clone().sub(left))) < 4e-6, 'misaligned wake off the route')
  }
}
fly()
assert.ok(cursor.position.distanceTo(home.clone().add(pull)) < 1e-3, 'the plane did not follow him')
pull.setScalar(0)
fly()
assert.ok(cursor.position.distanceTo(home) < 1e-3, 'the plane did not come back')
road.dispose()
console.log('Flight and wake alignment in both directions: ok')
