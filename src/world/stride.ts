import * as THREE from 'three'
import { clamp01, floorAt, lerp, smooth, stepY, TREAD } from './direct.ts'

const stride = 2 * TREAD
export type Step = { forward: number; height: number; roll: number }

// Start clearing the riser just before the shoe reaches it. Checking both
// ends keeps the sole out of the steps when pausing between two treads.
function clearance(x: number, margin: number) {
  const y = floorAt(x)
  const lo = floorAt(x - margin)
  const hi = floorAt(x + margin)
  if (lo === hi) return y
  const start = Math.floor((x - margin) / TREAD + 1) * TREAD
  return Math.max(y, lerp(lo, hi, smooth(start - (lo < hi ? margin : 0), start + (lo > hi ? margin : 0), x)))
}

/** Ankle targets in metres, relative to the moving root. Each foot stays
 * planted on a specific tread until its partner can take the weight. */
export function footAt(x: number, left: boolean, motion: number): Step {
  const offset = left ? 0.25 : -0.25
  const phase = x / stride + offset + 0.25
  const cycle = Math.floor(phase)
  const q = phase - cycle
  const u = clamp01(q * 2)
  const a = (cycle - 0.5 - offset) * stride
  const b = a + stride
  const from = floorAt(a)
  const to = floorAt(b)
  const up = to > from
  const swing = Math.sin(Math.PI * u)
  // Roll off the ball of the foot before lifting the leg, especially uphill.
  // Both sides of the phase wrap pivot around the same point on the tread.
  const support = q >= 0.5 ? b : a
  const push = q >= 0.5 ? q - 1 : q
  const uphill = floorAt(support + TREAD) > floorAt(support)
  const heel = smooth(-0.17, 0, push) * (1 - smooth(0.015, 0.16, push)) * (uphill ? 0.62 : 0.28)
  const sin = Math.sin(heel)
  const arc = 1 - Math.cos(heel)
  const forward = lerp(a, b, smooth(0, 1, u)) - x + 0.148 * sin + 0.16 * arc
  const y = lerp(from, to, up ? smooth(0, 0.77, u) : smooth(0.23, 1, u)) + 0.16 * sin - 0.148 * arc
  const rest = left ? 0.095 : -0.095
  const z = lerp(rest, forward, motion) - 0.045
  const roll = motion * (heel + swing * (0.19 + 0.34 * Math.cos(u * Math.PI)))
  const dz = Math.cos(roll)
  const dy = Math.sin(roll)
  const ankle = x + z - 0.148 * dy
  const margin = 0.055 + 0.087 * motion
  const surface = Math.max(
    clearance(ankle + 0.16 * dz, margin) + 0.16 * dy,
    clearance(ankle - 0.08 * dz, margin) - 0.08 * dy,
  ) - 0.148 * (1 - dz)
  const lifted = y + swing * (0.117 + Math.abs(to - from) * 0.17)
  return {
    forward: z,
    height: lerp(surface, Math.max(lifted, surface), motion) - stepY(x),
    roll,
  }
}

type Joint = THREE.Object3D

// The walk clip drives the upper body. Keep the sole flat during stance
// and solve knee flexion from the actual hip-to-ankle distance.
export function legSolver(root: Joint, thigh: Joint, shin: Joint, foot: Joint, side: number) {
  const up = new THREE.Vector3()
  const across = new THREE.Vector3()
  const direction = new THREE.Vector3()
  const delta = new THREE.Vector3()
  const parent = new THREE.Quaternion()
  const rotation = new THREE.Quaternion()
  const world = new THREE.Quaternion()
  const bind = foot.getWorldQuaternion(new THREE.Quaternion())
  const a = shin.position.length()
  const b = foot.position.length()
  const xAxis = new THREE.Vector3(1, 0, 0)

  function aim(bone: Joint, end: Joint, target: THREE.Vector3, blend: number) {
    bone.getWorldPosition(up)
    end.getWorldPosition(across)
    rotation.setFromUnitVectors(across.sub(up).normalize(), target.normalize())
    bone.parent!.getWorldQuaternion(parent)
    bone.quaternion.slerp(rotation.multiply(bone.getWorldQuaternion(world)).premultiply(parent.invert()), blend)
  }

  return (pose: Step, blend: number) => {
    thigh.getWorldPosition(up)
    root.localToWorld(direction.set(side * 0.095, 0.15 + pose.height, pose.forward))
    direction.sub(up)
    const length = Math.min(a + b - 0.0001, direction.length())
    direction.normalize()
    const along = (a * a - b * b + length * length) / (2 * length)
    delta.set(0.075 * side, 0, 1).applyQuaternion(root.getWorldQuaternion(world))
    delta.addScaledVector(direction, -delta.dot(direction)).normalize()
    delta.multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(direction, along)
    aim(thigh, shin, delta, blend)
    shin.getWorldPosition(up)
    root.localToWorld(delta.set(side * 0.095, 0.15 + pose.height, pose.forward))
    aim(shin, foot, delta.sub(up), blend)
    rotation.setFromAxisAngle(xAxis, pose.roll).multiply(bind).premultiply(root.getWorldQuaternion(world))
    foot.quaternion.slerp(rotation.premultiply(shin.getWorldQuaternion(parent).invert()), blend)
  }
}
