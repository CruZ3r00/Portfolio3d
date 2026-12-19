import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { lerp, smooth } from './direct'

type Gesture = { edge?: number; squeeze?: number; grip?: number; trigger?: number; call?: number; offer?: number; point?: number; typing?: number; key?: number }

export const HAND_URL = '/avatar/hand.glb'

// The avatar and the WillItBlender rig both use +Y along the fingers,
// +Z on the back of the hand. Mirror the whole rig, including its bind pose.
function attachHand(source: THREE.Group, wrist: THREE.Object3D, mirror: boolean) {
  const model = clone(source)
  const bone = (name: string) => model.getObjectByName('mixamorigRightHand' + name)!
  const palm = bone('')
  const skin = new THREE.Color('#ebd4c3')
  const materials = new Set<THREE.Material>()
  const skeletons = new Set<THREE.Skeleton>()
  model.traverse(o => {
    if (o instanceof THREE.SkinnedMesh) {
      if (o.material.name === 'Skin') {
        o.material = o.material.clone()
        o.material.color.multiply(skin)
        materials.add(o.material)
      }
      skeletons.add(o.skeleton)
      o.frustumCulled = false
      o.raycast = () => {}
    }
  })
  // The downloaded model extends 35 mm into the forearm. Shorten only
  // that segment so the skin stays inside the sleeve as the wrist turns.
  const fore = palm.parent!
  fore.scale.y = .34
  palm.scale.y = 1 / fore.scale.y
  model.position.y = -palm.position.y * fore.scale.y
  model.scale.x = mirror ? -1 : 1
  wrist.add(model)

  // Each hinge has a secondary volume bone sharing some of the skin
  // weights. Rotate it halfway to preserve the knuckle at maximum flexion.
  function digit(name: string) {
    const thumb = name === 'Thumb'
    const chain = [1, 2, 3].map(i => {
      const joint = bone(name + i)
      const rest = joint.quaternion.clone()
      const hinge = thumb ? (i === 2 ? 'MCP' : 'IP') : (i === 2 ? 'PIP' : 'DIP')
      const helper = i === 1 ? null : model.getObjectByName('DEF_' + name + '_' + hinge + '_volume')
      return { joint, rest, helper }
    })
    return (base: number, middle: number, end: number, spread: number) => {
      for (let i = 0; i < 3; i++) {
        const { joint, rest, helper } = chain[i]
        joint.quaternion.copy(rest)
        if (!i) joint.rotateZ(spread)
        joint.rotateX(-(i === 0 ? base : i === 1 ? middle : end))
        helper?.quaternion.copy(rest).slerp(joint.quaternion, .5)
      }
    }
  }
  const fingers = ['Index', 'Middle', 'Ring', 'Pinky'].map(digit)
  const thumb = digit('Thumb')
  const base = bone('Thumb1')
  const tip = bone('ThumbTip')
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  const correction = new THREE.Quaternion()
  const identity = new THREE.Quaternion()

  return {
    pose(t: number, curl: number, spread: number, { edge = 0, squeeze = 0, grip = 0, trigger = 0, call = 0, offer = 0, point = 0, typing = 0, key = 0 }: Gesture = {}) {
      model.visible = wrist.scale.x > .001
      if (!model.visible) return
      const sign = smooth(.23, .95, call)
      for (let i = 0; i < 4; i++) {
        const lag = i * .42
        const flex = curl * (1 + .065 * i) + .032 * Math.sin(t * 2.2 - lag)
        const close = lerp(flex, i ? .68 + .033 * i : -.04 + .058 * trigger, grip)
        const fold = smooth(.08, .73, call + i * .026)
        const foldIn = smooth(.05 + i * .1, .68 + i * .1, edge)
        const baseBend = lerp(lerp(close, i ? .69 : .54, offer), i === 3 ? -.15 : 1.042, fold)
        // Re-seat the outer fingers while the index and thumb stay hooked.
        const tighten = .12 * squeeze - (i > 1 ? .29 : .04) * Math.sin(squeeze * Math.PI)
        const closed = lerp(lerp(baseBend, .84 + i * .038 + tighten, foldIn), i ? 1.16 : .02, point)
        const strike = key * (.5 + .5 * Math.cos(7.7 * t - i * 1.86)) ** 2
        const bend = lerp(closed, (i ? .24 + .018 * i : .305) + .21 * strike, typing)
        const fan = lerp((1.45 - i) * .092 * spread, i === 3 ? -.245 : (i - 1) * .088, sign)
        const reach = i === 0 ? grip : 0
        const wrap = Math.max(0, i - 1) * .156 * grip
        fingers[i](1.15 * bend, 1.31 * bend + .45 * reach, .82 * bend + .28 * reach, fan - .094 * reach + wrap)
      }
      // Pointing folds the thumb over the closed fingers.
      thumb(lerp(lerp(.19 + .15 * (grip + offer) + (.32 + .09 * squeeze) * edge, .30, sign), .62, point),
        lerp(lerp(.19, -.04, sign), .55, point),
        lerp(lerp(.12 + .22 * trigger, -.12 + .035 * Math.sin(t * 2.4), sign), .5, point),
        lerp(lerp(-.18 + .12 * spread, .46, sign), -.3, point))
    },
    // The target comes from a button on the moving pad. Solve in the
    // unmirrored palm frame so both hands can use the same local rotations.
    touch(target: THREE.Vector3, weight: number) {
      palm.worldToLocal(tip.getWorldPosition(from)).sub(base.position).normalize()
      palm.worldToLocal(to.copy(target)).sub(base.position).normalize()
      correction.setFromUnitVectors(from, to).slerp(identity, 1 - weight)
      base.quaternion.premultiply(correction)
    },
    thumbOffset(out: THREE.Vector3) {
      return wrist.worldToLocal(tip.getWorldPosition(out))
    },
    dispose() {
      materials.forEach(m => m.dispose())
      skeletons.forEach(s => s.dispose())
    },
  }
}

export function fitHands(body: THREE.SkinnedMesh, source: THREE.Group, right: THREE.Object3D, left: THREE.Object3D) {
  // Remove the old fingers from this instance only. Keep the sleeve and
  // the wrist bones, which still carry the walk clip and the two arm solvers.
  const geometry = body.geometry.clone()
  const { skinIndex } = geometry.attributes
  const indices = geometry.index!
  const a = body.skeleton.bones.indexOf(right as THREE.Bone)
  const b = body.skeleton.bones.indexOf(left as THREE.Bone)
  const old = (i: number) => {
    const joint = skinIndex.getX(indices.getX(i))
    return joint === a || joint === b
  }
  const keep = []
  for (let i = 0; i < indices.count; i += 3) {
    if (!old(i) && !old(i + 1) && !old(i + 2)) keep.push(indices.getX(i), indices.getX(i + 1), indices.getX(i + 2))
  }
  geometry.setIndex(keep)
  body.geometry = geometry
  const r = attachHand(source, right, false)
  const l = attachHand(source, left, true)
  return {
    right: r, left: l,
    dispose() {
      r.dispose()
      l.dispose()
      geometry.dispose()
    },
  }
}

export type Hands = ReturnType<typeof fitHands>
