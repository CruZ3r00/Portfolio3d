import * as THREE from 'three'
import { smooth } from './direct'
import type { Play } from './play'

type Joint = THREE.Object3D
type Arm = { arm: Joint; fore: Joint; hand: Joint; side: number }

// The rig ends at the wrists. Sculpt the grip once in the bind pose, with
// independent thumb movements. Only the local copy of the skin gets these keys.
function makeGripShapes(body: THREE.SkinnedMesh, arms: Arm[]) {
  const geo = body.geometry.clone()
  const { position, skinIndex } = geo.attributes
  const shapes = Array.from({ length: 4 }, () => new THREE.BufferAttribute(new Float32Array(position.count * 3), 3))
  const point = new THREE.Vector3()
  const delta = new THREE.Vector3()
  for (const { hand, side } of arms) {
    const id = body.skeleton.bones.indexOf(hand as THREE.Bone)
    const local = new THREE.Matrix4().multiplyMatrices(body.skeleton.boneInverses[id], body.bindMatrix)
    const toMesh = new THREE.Matrix3().setFromMatrix4(local).invert()
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== id) continue
      const { x, y } = point.fromBufferAttribute(position, i).applyMatrix4(local)
      // +Y runs down the fingers, +Z is the back of the hand.
      const thumb = smooth(0.018, 0.037, side * x) * smooth(0.064, 0.144, y) * (1 - smooth(0.153, 0.178, y))
      const curl = smooth(0.105, 0.205, y) * (1 - thumb)
      delta.set(side * 0.009 * thumb, -0.035 * curl, -0.046 * thumb - 0.041 * curl).applyMatrix3(toMesh)
      shapes[side > 0 ? 0 : 3].setXYZ(i, delta.x, delta.y, delta.z)
      delta.set(-side * thumb * 0.013, thumb * 0.006, -thumb * 0.004).applyMatrix3(toMesh)
      shapes[side > 0 ? 1 : 2].setXYZ(i, delta.x, delta.y, delta.z)
    }
  }
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = shapes
  body.geometry = geo
  body.updateMorphTargets()
  return body.morphTargetInfluences!
}

// Common two-bone IK for the gamepad and the portraits. All targets are in world space.
export function armSolver(root: Joint) {
  const shoulder = new THREE.Vector3()
  const elbow = new THREE.Vector3()
  const wrist = new THREE.Vector3()
  const reach = new THREE.Vector3()
  const pole = new THREE.Vector3()
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const axes = new THREE.Quaternion()

  function pointAt(joint: Joint, end: Joint, target: THREE.Vector3, weight: number) {
    joint.getWorldPosition(from)
    end.getWorldPosition(to)
    q.setFromUnitVectors(to.sub(from).normalize(), target.sub(from).normalize())
    joint.getWorldQuaternion(axes)
    joint.parent!.getWorldQuaternion(parent)
    joint.quaternion.slerp(q.multiply(axes).premultiply(parent.invert()), weight)
  }

  return ({ arm, fore, hand, side }: Arm, target: THREE.Vector3, weight: number, outward = 0.48, forward = -0.35) => {
    arm.getWorldPosition(shoulder)
    fore.getWorldPosition(elbow)
    hand.getWorldPosition(wrist)
    const a = shoulder.distanceTo(elbow)
    const b = elbow.distanceTo(wrist)
    wrist.copy(target)
    reach.subVectors(wrist, shoulder)
    const d = THREE.MathUtils.clamp(reach.length(), Math.abs(a - b) + 0.001, a + b - 0.001)
    reach.normalize()
    const along = (a * a + d * d - b * b) / (2 * d)
    pole.set(outward * side, -1, forward).applyQuaternion(root.getWorldQuaternion(axes))
    pole.addScaledVector(reach, -pole.dot(reach)).normalize()
    elbow.copy(shoulder).addScaledVector(reach, along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
    pointAt(arm, fore, elbow, weight)
    pointAt(fore, hand, wrist, weight)
  }
}

export function createGameGrip(root: Joint, body: THREE.SkinnedMesh, arms: Arm[], pad: Joint, led: THREE.MeshStandardMaterial) {
  const shapes = makeGripShapes(body, arms)
  // The cradle is in physical metres, independent of the child's age scale.
  const cradle = new THREE.Group()
  root.add(cradle)
  cradle.add(pad)
  pad.rotation.y = Math.PI
  const placeArm = armSolver(root)
  const shoulder = new THREE.Vector3()
  const elbow = new THREE.Vector3()
  const wrist = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const axes = new THREE.Quaternion()
  const euler = new THREE.Euler()

  // Two-bone IK. The pole keeps the elbows down and slightly out. Both
  // targets move with the pad, even on the wind-up and the victory lift.
  function solve(chain: Arm, weight: number) {
    const { fore, hand, side } = chain
    cradle.localToWorld(wrist.set(side * 0.096, -0.009, -0.078))
    placeArm(chain, wrist, weight)
    // Orient the palms around the grips without inheriting the elbow twist.
    q.setFromEuler(euler.set(Math.PI / 2, -0.19 * side, side * (Math.PI / 2 + 0.32), 'YZX'))
    q.premultiply(cradle.getWorldQuaternion(axes)).premultiply(fore.getWorldQuaternion(parent).invert())
    hand.quaternion.slerp(q, weight)
  }

  return (p: Play, sit: number, hold: number, offer: number) => {
    cradle.visible = hold > 0.001
    shapes[0] = hold
    shapes[3] = Math.max(hold, offer)
    shapes[1] = hold * sit * (0.5 + 0.5 * p.steer)
    shapes[2] = hold * sit * p.press
    if (!cradle.visible) return
    const { steer, gather, press, spring, cheer, impact } = p
    const k = 1 / root.scale.x
    const lift = 0.054 * spring + 0.108 * cheer - 0.019 * gather - 0.021 * impact - 0.047 * p.reading
    const drift = Math.sin(p.phase * 4) * 0.006
    // Anchor the pad to the midpoint of the moving shoulders, not the seat.
    arms[0].arm.getWorldPosition(shoulder)
    arms[1].arm.getWorldPosition(elbow)
    root.worldToLocal(cradle.position.lerpVectors(shoulder, elbow, 0.5))
    cradle.position.x += k * sit * (0.041 * steer + 0.009 * press)
    cradle.position.y += k * (-0.188 + sit * (0.066 + lift + drift) - (1 - hold) * 0.06)
    cradle.position.z += k * (0.25 + sit * (0.042 + 0.016 * gather - 0.036 * cheer) - (1 - hold) * 0.1)
    cradle.rotation.set(
      -0.24 + sit * (-0.14 - 0.14 * spring + 0.08 * press - 0.21 * cheer + 0.09 * impact),
      sit * (0.18 * steer - 0.05 * press),
      sit * (-0.24 * steer + 0.08 * press + 0.1 * cheer),
      'YXZ',
    )
    cradle.scale.setScalar(k)
    pad.scale.setScalar(smooth(0.1, 0.95, hold))
    led.emissiveIntensity = 1.6 + sit * (press * 3 + p.glint * 2)
    for (const arm of arms) solve(arm, hold)
  }
}
