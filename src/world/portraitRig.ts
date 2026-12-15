import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { armSolver } from './grip'
import { lerp, smooth } from './direct'
import { phoneHand } from './phoneHand'

// A lightweight bust: the same skinned asset as the film, without loading
// the controller, childhood textures, walk cycle mixer or street props.
export function portraitRig(source: THREE.Group, call: boolean) {
  const root = clone(source)
  root.updateMatrixWorld(true)
  const bone = (name: string) => root.getObjectByName(name)!
  const arm = (side: number, prefix: string) => ({
    side, arm: bone(prefix + 'Arm'), fore: bone(prefix + 'ForeArm'), hand: bone(prefix + 'Hand'),
  })
  const right = arm(-1, 'Right')
  const left = arm(1, 'Left')
  const head = bone('Head')
  const neck = bone('neck')
  const chest = bone('Spine01')
  const joints = [head, neck, chest, right.arm, right.fore, right.hand, left.arm, left.fore, left.hand]
  const rest = joints.map(j => j.quaternion.clone())
  let body!: THREE.SkinnedMesh
  root.traverse(o => {
    if (o instanceof THREE.SkinnedMesh) body = o
  })
  body.frustumCulled = false
  const cloth = (body.material as THREE.MeshStandardMaterial).clone()
  cloth.metalness = 0
  cloth.roughness = .8
  if (cloth.map) cloth.map.anisotropy = 4
  body.material = cloth
  const phone = call ? phoneHand() : null
  if (phone) {
    root.add(phone.root)
    right.hand.scale.setScalar(.001)
  }
  const solve = armSolver(root)
  const target = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const prop = new THREE.Vector3()

  function update(t: number, gazeX: number, gazeY: number) {
    joints.forEach((j, i) => j.quaternion.copy(rest[i]))
    const lift = smooth(.1, 1.18, t)
    const breath = Math.sin(t * 1.65)
    const pulse = Math.sin(3.2 * t)
    const tilt = call ? .095 * lift + .022 * pulse : 0
    root.rotation.y = (call ? -.1 : -.28) + .038 * Math.sin(t * .74)
    root.position.x = call ? .04 : .145
    chest.rotateX(.013 * breath)
    chest.rotateZ(.015 * Math.sin(.85 * t))
    const yaw = gazeX * .24 + (call ? .035 : -.14 + Math.cos(t * 1.12) * .19)
    const pitch = -.15 * gazeY + (call ? .04 * pulse : .095 + .085 * Math.sin(t * 1.12))
    neck.rotateY(yaw * .4)
    head.rotateY(yaw * .6)
    head.rotateX(pitch)
    head.rotateZ(tilt)
    solve(left, root.localToWorld(target.set(.19, .934, .095)), 1, .6, -.25)
    if (phone) {
      // The wrist starts low and swings out in front of the chest before
      // settling next to the cheek. The fingers open just before the lift.
      const sweep = Math.sin(Math.PI * lift)
      const ring = Math.sin(t * 2.55) * .014
      target.set(-.206 - .085 * sweep + ring, lerp(.99, 1.458, lift) + .01 * pulse, .082 + .135 * sweep)
      phone.root.position.copy(target)
      solve(right, root.localToWorld(target), 1, .82, .18)
      phone.root.rotation.set(.04, -.4 + ring * 3, -.065 + .055 * pulse - .82 * (1 - lift), 'YXZ')
      phone.update(t)
      return
    }
    target.set(-.316 + .014 * pulse, 1.112 + .014 * breath, .177)
    solve(right, root.localToWorld(target), 1, .73, -.4)
    euler.set(1.43, -.2, .4, 'YXZ')
    prop.set(0, .115, -.18)
    q.setFromEuler(euler).premultiply(root.getWorldQuaternion(parent))
    right.hand.quaternion.copy(q.premultiply(right.fore.getWorldQuaternion(parent).invert()))
    right.hand.localToWorld(prop)
  }
  return {
    root, update, prop,
    dispose() {
      phone?.dispose()
      cloth.dispose()
    },
  }
}
