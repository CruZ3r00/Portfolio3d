import * as THREE from 'three'
import { smooth } from './direct'

// The GLB ends at the wrist. Fit an articulated hand under the end of the sleeve.
// Local X runs from wrist to fingertips, Y from little finger to thumb.
export function phoneHand() {
  const root = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: '#cf9878', roughness: .8 })
  const nail = new THREE.MeshStandardMaterial({ color: '#e8b99a', roughness: .51 })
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
  oval(root, -.012, 0, -.003, .03, .04, .035, cuff)
  oval(root, .014, 0, 0, .04, .033, .022)
  oval(root, .055, 0, 0, .051, .044, .024)
  oval(root, .077, .003, .001, .026, .042, .019)
  oval(root, .042, .024, -.009, .034, .021, .02).rotation.z = .58

  // One continuous tapered skin per finger. Blend the rings either side of
  // each hinge so that even a closed fist has no gaps between the phalanges.
  const digits: THREE.SkinnedMesh[] = []
  function finger(x: number, y: number, z: number, [a, b, c]: number[], radius: number) {
    const bones = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()]
    bones[1].position.x = a
    bones[2].position.x = b
    bones[0].add(bones[1])
    bones[1].add(bones[2])
    const tip = a + b + c
    const profile = [
      [-radius, 0], [-radius * .65, .87], [0, 1.08], [a * .48, .98],
      [a * .8, .94], [a, 1], [a + b * .25, .92], [a + b * .7, .85],
      [a + b, .89], [tip - .67 * c, .81], [tip - .38 * c, .8],
      [tip - .16 * c, .67], [tip - .04 * c, .39], [tip, 0],
    ].map(([h, r]) => new THREE.Vector2(radius * r, h))
    const geo = new THREE.LatheGeometry(profile, 16).rotateZ(-Math.PI / 2)
    const indices = [], weights = []
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const d = pos.getX(i)
      const u = smooth(a - radius, a + radius, d)
      const v = smooth(a + b - radius, a + b + radius, d)
      indices.push(0, 1, 2, 0)
      weights.push(1 - u, u - v, v, 0)
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4))
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4))
    const digit = new THREE.SkinnedMesh(geo, skin)
    digit.add(bones[0])
    digit.updateMatrixWorld(true)
    digit.bind(new THREE.Skeleton(bones))
    digit.position.set(x, y, z)
    digit.frustumCulled = false
    root.add(digit)
    digits.push(digit)
    oval(bones[2], c * .58, 0, radius * .715, c * .31, radius * .58, .0018, nail)
    return bones
  }
  const thumb = finger(.033, .026, -.008, [.037, .032, .025], .015)
  const index = finger(.092, .031, 0, [.04, .025, .019], .013)
  const middle = finger(.096, .01, 0, [.043, .028, .02], .0127)
  const ring = finger(.09, -.0115, 0, [.039, .025, .019], .012)
  const pinky = finger(.081, -.032, -.003, [.033, .022, .018], .0107)

  const curled = [index, middle, ring]
  const tip = new THREE.Vector3()
  return {
    root,
    update(t: number) {
      const spread = smooth(.27, 1.04, t)
      thumb[0].rotation.set(.06, .17 + .41 * spread, .41 + spread * .72)
      thumb[1].rotation.z = -.22
      thumb[2].rotation.z = -.23 + .035 * Math.sin(t * 2.8)
      pinky[0].rotation.set(0, .32 - .41 * spread, -.13 - .46 * spread)
      pinky[1].rotation.set(0, .38 - .32 * spread, .23)
      pinky[2].rotation.set(0, .24 - .18 * spread, .16 + .045 * Math.sin(t * 2.8 - .65))
      for (const [i, chain] of curled.entries()) {
        const curl = smooth(.16, .84, t + i * .06)
        chain[0].rotation.set(0, .32 + (.82 + .075 * i) * curl, (i - 1) * .075)
        chain[1].rotation.y = .36 + 1.26 * curl
        chain[2].rotation.y = .22 + (.92 + .045 * i) * curl
      }
      // Return the thumb pad in wrist space for the ear contact constraint.
      return root.worldToLocal(thumb[2].localToWorld(tip.set(.022, 0, -.003)))
    },
    dispose() {
      for (const digit of digits) {
        digit.skeleton.dispose()
        digit.geometry.dispose()
      }
      sphere.dispose()
      skin.dispose()
      nail.dispose()
      cuff.dispose()
    },
  }
}
