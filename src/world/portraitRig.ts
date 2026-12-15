import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { armSolver } from './grip'
import { smooth } from './direct'
import { fitHands } from './hands'

// A lightweight bust: the same skinned asset as the film, without loading
// the controller, childhood textures, walk cycle mixer or street props.
export function portraitRig(source: THREE.Group, handSrc: THREE.Group, call: boolean) {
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
  const hands = fitHands(body, handSrc, right.hand, left.hand)
  const solve = armSolver(root)
  const target = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const parent = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const prop = new THREE.Vector3()

  // Bind-space landmark on Filippo's head. Animate the wrist relative to
  // the ear so breathing, gaze and head tilt cannot break the contact.
  const ear = head.worldToLocal(new THREE.Vector3(-.103, 1.534, -.033))
  const bindHead = head.getWorldQuaternion(new THREE.Quaternion()).invert()
  const wrist = new THREE.Vector3()
  const handRotation = new THREE.Quaternion()
  const across = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2)
  const thumb = new THREE.Vector3()
  const start = new THREE.Quaternion().setFromEuler(euler.set(-.31, -.72, -.83, 'YXZ'))

  function update(t: number, gazeX: number, gazeY: number) {
    joints.forEach((j, i) => j.quaternion.copy(rest[i]))
    const lift = smooth(.13, 1.44, t)
    const breath = Math.sin(t * 1.65)
    const pulse = Math.sin(3.2 * t)
    const tilt = call ? .093 * smooth(.77, 1.63, t) + .015 * pulse : 0
    root.rotation.y = (call ? .095 : -.28) + .038 * Math.sin(t * .74)
    root.position.x = call ? .04 : .145
    chest.rotateX(.013 * breath)
    chest.rotateZ(.015 * Math.sin(.85 * t))
    const yaw = call ? .16 * lift + gazeX * .16 : gazeX * .24 - .14 + Math.cos(t * 1.12) * .19
    const pitch = -.15 * gazeY + (call ? .04 * pulse : .095 + .085 * Math.sin(t * 1.12))
    neck.rotateY(yaw * .4)
    head.rotateY(yaw * .6)
    head.rotateX(pitch)
    head.rotateZ(tilt)
    solve(left, root.localToWorld(target.set(.19, .934, .095)), 1, .6, -.25)
    hands.left.pose(t, .21, .03)
    hands.right.pose(t, .12 + .065 * breath, .4 + .15 * pulse, { call: call ? lift : 0 })
    if (call) {
      const sweep = Math.sin(Math.PI * lift)
      const rock = .5 - .5 * Math.cos(3.2 * (t - 1.44))
      const ring = rock * rock * smooth(1.44, 2, t)
      hands.right.thumbOffset(thumb)
      head.getWorldQuaternion(q).multiply(bindHead)
      q.premultiply(root.getWorldQuaternion(parent).invert())
      handRotation.setFromEuler(euler.set(-.49 + .045 * ring, -.92 + .084 * ring, .68 - .068 * ring, 'YXZ')).premultiply(q)
      handRotation.slerp(start, 1 - smooth(.18, 1.32, t)).multiply(across)
      root.worldToLocal(head.localToWorld(target.copy(ear)))
      target.sub(wrist.copy(thumb).applyQuaternion(handRotation))
      wrist.set(-.206, .99, .082).lerp(target, lift)
      wrist.x -= .087 * sweep + .012 * ring
      wrist.z += .14 * sweep + .01 * ring
      solve(right, root.localToWorld(wrist), 1, .66 - .29 * lift, .31)
      handRotation.premultiply(root.getWorldQuaternion(parent))
      right.hand.quaternion.copy(handRotation.premultiply(right.fore.getWorldQuaternion(parent).invert()))
      right.hand.localToWorld(prop.copy(thumb))
      return
    }
    target.set(-.316 + .014 * pulse, 1.112 + .014 * breath, .177)
    solve(right, root.localToWorld(target), 1, .73, -.4)
    euler.set(1.43 + .045 * breath, -.2 + .08 * gazeX, .4 + .045 * Math.sin(t * 1.18), 'YXZ')
    prop.set(0, .115, -.18)
    q.setFromEuler(euler).premultiply(root.getWorldQuaternion(parent))
    right.hand.quaternion.copy(q.premultiply(right.fore.getWorldQuaternion(parent).invert()))
    right.hand.localToWorld(prop)
  }
  return {
    root, update, prop,
    dispose() {
      hands.dispose()
      cloth.dispose()
    },
  }
}
