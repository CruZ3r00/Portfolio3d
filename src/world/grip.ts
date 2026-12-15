import * as THREE from 'three'
import { smooth } from './direct'
import type { Hands } from './hands'
import type { Play } from './play'

type Joint = THREE.Object3D
type Arm = { arm: Joint; fore: Joint; hand: Joint; side: number }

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

export function createGameGrip(root: Joint, arms: Arm[], pad: Joint, led: THREE.MeshStandardMaterial) {
  // The cradle is in physical metres, independent of the child's age scale.
  const cradle = new THREE.Group()
  root.add(cradle)
  cradle.add(pad)
  pad.rotation.y = Math.PI
  const placeArm = armSolver(root)
  const shoulder = new THREE.Vector3()
  const elbow = new THREE.Vector3()
  const wrist = new THREE.Vector3()
  const delta = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const axes = new THREE.Quaternion()
  const euler = new THREE.Euler()

  // Two-bone IK. The pole keeps the elbows down and slightly out. Both
  // targets move with the pad, even on the wind-up and the victory lift.
  const socket = (side: number) => cradle.localToWorld(wrist.set(side * .094, -.021, -.046))

  // A hard turn can take one handle just out of reach of a child's arm.
  // Bring the whole pad back before solving either arm, preserving the grip.
  function keepInReach({ arm, fore, hand, side }: Arm) {
    arm.getWorldPosition(shoulder)
    fore.getWorldPosition(elbow)
    const length = shoulder.distanceTo(elbow) + elbow.distanceTo(hand.getWorldPosition(wrist))
    delta.subVectors(socket(side), shoulder)
    const stretch = delta.length() - length
    if (stretch < -.018) return
    const correction = stretch >= 0 ? stretch + .009 : (stretch + .018) ** 2 / .036
    cradle.getWorldPosition(wrist).addScaledVector(delta.normalize(), -correction)
    cradle.position.copy(root.worldToLocal(wrist))
  }

  function solve(chain: Arm, weight: number, p: Play, sit: number, hands?: Hands) {
    const { fore, hand, side } = chain
    placeArm(chain, socket(side), weight)
    // Orient the palms around the grips without inheriting the elbow twist.
    q.setFromEuler(euler.set(Math.PI / 2, -0.11 * side, side * (Math.PI / 2 + 0.34), 'YZX'))
    q.premultiply(cradle.getWorldQuaternion(axes)).premultiply(fore.getWorldQuaternion(parent).invert())
    hand.quaternion.slerp(q, weight)
    if (!hands) return
    if (side < 0) {
      // Action buttons: hover, depress just before the jump, then release.
      cradle.localToWorld(wrist.set(-.05, .029 - .011 * sit * p.press, .017 + .003 * p.gather))
      hands.right.touch(wrist, weight)
    } else {
      cradle.localToWorld(wrist.set(.049 + .008 * sit * p.steer, .021, .016 + .005 * sit * p.swing))
      hands.left.touch(wrist, weight)
    }
  }

  return (p: Play, sit: number, hold: number, hands?: Hands) => {
    cradle.visible = hold > 0.001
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
    for (const arm of arms) keepInReach(arm)
    for (const arm of arms) solve(arm, hold, p, sit, hands)
  }
}
