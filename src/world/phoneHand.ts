import * as THREE from 'three'
import { smooth } from './direct'

// The GLB ends at the wrist. Fit an articulated hand under the end of the sleeve.
// Local X runs from wrist to fingertips, Y from little finger to thumb.
export function phoneHand() {
  const root = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: '#dca67e', roughness: .8 })
  const nail = new THREE.MeshStandardMaterial({ color: '#efc2a1', roughness: .51 })
  const cuff = new THREE.MeshStandardMaterial({ color: '#171920', roughness: .96 })
  const sphere = new THREE.SphereGeometry(1, 20, 15)
  const oval = (parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, material = skin) => {
    const m = new THREE.Mesh(sphere, material)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  // Wrist, heel of the palm, metacarpals and the ball of the thumb.
  oval(root, -.012, 0, -.003, .03, .043, .038, cuff)
  oval(root, .014, 0, 0, .04, .033, .022)
  oval(root, .056, 0, 0, .054, .047, .026)
  oval(root, .08, .002, .002, .029, .044, .021)
  oval(root, .044, .029, -.008, .035, .023, .021).rotation.z = .45

  // Overlapping tapered segments rotate at their actual knuckles. The nails
  // follow the distal joints as the three middle fingers close into the palm.
  function finger(x: number, y: number, z: number, lengths: number[], radius: number) {
    let parent = root
    return lengths.map((length, i) => {
      const joint = new THREE.Group()
      joint.position.set(i ? lengths[i - 1] : x, i ? 0 : y, i ? 0 : z)
      parent.add(joint)
      parent = joint
      const r = radius * (1 - i * .07)
      oval(joint, 0, 0, 0, r, r, r)
      oval(joint, length / 2, 0, 0, length / 2 + r * .76, r, r)
      if (i === lengths.length - 1) oval(joint, length * .73, 0, r * .82, .008, r * .65, .0024, nail)
      return joint
    })
  }
  const thumb = finger(.044, .032, -.003, [.039, .033, .025], .016)
  const index = finger(.092, .031, 0, [.04, .025, .019], .013)
  const middle = finger(.096, .01, 0, [.043, .028, .02], .0127)
  const ring = finger(.09, -.0115, 0, [.039, .025, .019], .012)
  const pinky = finger(.081, -.032, -.003, [.033, .022, .018], .0107)

  return {
    root,
    update(t: number) {
      const extend = smooth(.18, .86, t)
      thumb[0].rotation.set(0, .09, .25 + extend * .81)
      thumb[1].rotation.z = -.16
      thumb[2].rotation.z = -.12 + .037 * Math.sin(t * 3)
      pinky[0].rotation.z = -.14 - .78 * extend
      pinky[1].rotation.z = .17
      pinky[2].rotation.z = .095 + .055 * Math.sin(t * 3.2)
      for (const [i, chain] of [index, middle, ring].entries()) {
        const curl = smooth(.01, .62, t + i * .04)
        chain[0].rotation.y = .32 + .95 * curl
        chain[1].rotation.y = .36 + 1.24 * curl
        chain[2].rotation.y = .22 + 1.08 * curl
      }
    },
    dispose() {
      sphere.dispose()
      skin.dispose()
      nail.dispose()
      cuff.dispose()
    },
  }
}
