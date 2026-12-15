// Filippo: the rigged model built by tools/avatar/build_avatar.py (all-black hoodie).
// Age is a continuous parameter: the code scales the bones (smaller, bigger head, shorter legs)
// and swaps in the original green hoodie for the child.
// Poses are layered on the bind pose: the walk clip (scrubbed by the road, not by time), higher
// steps on the stairs, then standing idle, hands in the pocket, sitting, a jump, offering the
// controller and looking around.
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { clamp01, lerp, smooth, STATIONS } from './direct'
import { footAt, legSolver } from './stride'
import { createGameGrip } from './grip'
import { selectionAt, serviceAt, tramAt, type Play } from './play'

export const AVATAR_URL = '/avatar/filippo.glb'
const KID_MAP_URL = '/avatar/hoodie-kid.webp'
export const PAD_URL = '/props/controller.glb'
export const TV_URL = '/props/tv.glb'
export const CHAIR_URL = '/props/chair.glb'

export type Pose = {
  distance: number
  presenting: number
  discovery: number
  age: number
  walkPhase: number
  walkAmt: number
  sit: number
  hold: number
  play: Play
  pockets: number
  offer: number
  headYaw: number
  headPitch: number
  time: number
  climb: number // 0..1 on a flight of stairs
  jump: number // 0 = none, then 0..1 through the jump
}

const SEAT = 0.505 // top of the chair's cushion
/** Sitting down, the hips go this far back (m) from where he stood, so the chair can stand behind him. */
export const SIT_BACK = 0.38

export function createAvatar(gltf: { scene: THREE.Group; animations: THREE.AnimationClip[] }, padSrc: THREE.Object3D) {
  const root = new THREE.Group()
  const model = cloneSkinned(gltf.scene) // the loader's copy is cached and shared: never re-parent or mutate it
  root.add(model)
  model.updateMatrixWorld(true)

  const bone = (name: string) => {
    const b = model.getObjectByName(name)
    if (!b) throw new Error(`avatar: missing bone ${name}`)
    return b
  }
  const B = {
    hips: bone('Hips'), spine: bone('Spine02'), chest: bone('Spine01'), neck: bone('neck'), head: bone('Head'),
    armL: bone('LeftArm'), foreL: bone('LeftForeArm'), handL: bone('LeftHand'),
    armR: bone('RightArm'), foreR: bone('RightForeArm'), handR: bone('RightHand'),
    legL: bone('LeftUpLeg'), kneeL: bone('LeftLeg'), footL: bone('LeftFoot'),
    legR: bone('RightUpLeg'), kneeR: bone('RightLeg'), footR: bone('RightFoot'),
  }
  const HIP = B.legL.getWorldPosition(new THREE.Vector3()).y // hip joints above the floor, bind pose

  // Bind pose of every bone, and its parent's orientation in model space (to turn bones about model axes)
  const bones: THREE.Object3D[] = []
  model.traverse((o) => (o as THREE.Bone).isBone && bones.push(o))
  const rest = new Map(bones.map((b) => {
    const P = b.parent!.getWorldQuaternion(new THREE.Quaternion())
    return [b, { q: b.quaternion.clone(), P, Pinv: P.clone().invert() }]
  }))
  const tq = new THREE.Quaternion()
  const te = new THREE.Euler()
  /** rotate a bone about the model's axes (x right, y up, z forward), on top of what it already has */
  const turn = (b: THREE.Object3D, x: number, y: number, z = 0) => {
    const r = rest.get(b)!
    tq.setFromEuler(te.set(x, y, z, 'YXZ'))
    b.quaternion.premultiply(tq.premultiply(r.Pinv).multiply(r.P))
  }

  const pa = new THREE.Vector3()
  const pb = new THREE.Vector3()
  const aq = new THREE.Quaternion()
  const pq = new THREE.Quaternion()
  const rq = new THREE.Quaternion()
  const ID = new THREE.Quaternion()
  /** swing a bone (by weight w) so that it points from its joint to `end` along (x, y, z) in model axes */
  const aim = (b: THREE.Object3D, end: THREE.Object3D, x: number, y: number, z: number, w: number) => {
    if (w < 0.001) return
    b.getWorldPosition(pa)
    end.getWorldPosition(pb)
    root.getWorldQuaternion(rq)
    aq.setFromUnitVectors(pb.sub(pa).normalize(), pa.set(x, y, z).normalize().applyQuaternion(rq))
    aq.slerp(ID, 1 - w)
    b.parent!.getWorldQuaternion(pq)
    b.quaternion.premultiply(aq.multiply(pq).premultiply(pq.invert())) // the world swing, in the parent's frame
  }

  // Walk: only rotations (the clip's scale tracks would undo the age scaling)
  const src = gltf.animations.find((a) => a.name === 'walk') ?? gltf.animations[0]
  const clip = new THREE.AnimationClip(src.name, src.duration, src.tracks.filter((t) => t.name.endsWith('.quaternion')))
  const mixer = new THREE.AnimationMixer(model)
  const walk = mixer.clipAction(clip)
  walk.play()
  const placeLeft = legSolver(root, B.legL, B.kneeL, B.footL, 1)
  const placeRight = legSolver(root, B.legR, B.kneeR, B.footR, -1)

  // Materials: the child wears the base's original green hoodie, blended in the shader
  const kid = { value: 1 }
  let body!: THREE.SkinnedMesh
  model.traverse((o) => {
    const m = o as THREE.SkinnedMesh
    if (!m.isMesh) return
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false // the bounds are the bind pose's
    m.raycast = () => {} // clicks land on a proxy instead of 50k skinned triangles
    body = m
  })
  const cloth = (body.material as THREE.MeshStandardMaterial).clone()
  body.material = cloth
  cloth.metalness = 0
  const kidMap = { value: cloth.map }
  function loadHoodie() {
    const texture = new THREE.TextureLoader().load(KID_MAP_URL, () => { kidMap.value = texture })
    texture.flipY = false
    texture.colorSpace = THREE.SRGBColorSpace
    return () => texture.dispose()
  }
  cloth.onBeforeCompile = (sh) => {
    sh.uniforms.uKidMap = kidMap
    sh.uniforms.uKid = kid
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform sampler2D uKidMap;\nuniform float uKid;\nvoid main() {')
      .replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(uKidMap, vMapUv).rgb, uKid);')
  }

  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.75, 0.5), new THREE.MeshBasicMaterial({ visible: false }))
  proxy.position.y = 0.875
  root.add(proxy)

  // Controller for the close: a child of the right hand, so it follows every turn of the wrist
  const { object: pad, led: padLed } = padModel(padSrc)
  const handle = new THREE.Vector3(-0.06, 0, 0.027)
  const padK = 1 / B.handR.getWorldScale(new THREE.Vector3()).x // the bones may carry the export's unit scale
  B.handR.add(pad)

  const gamePad = padModel(padSrc)
  const grip = createGameGrip(root, body, [
    { arm: B.armL, fore: B.foreL, hand: B.handL, side: 1 },
    { arm: B.armR, fore: B.foreR, hand: B.handR, side: -1 },
  ], gamePad.object, gamePad.led)

  function update(p: Pose) {
    for (const [b, r] of rest) {
      b.quaternion.copy(r.q)
      b.scale.setScalar(1)
    }
    const g = smooth(8, 18, p.age) // growth
    const S = lerp(0.74, 1, g)
    root.scale.setScalar(S)
    const A = p.walkAmt * (1 - p.hold)
    if (A > 0.001) {
      walk.time = ((((p.walkPhase / (Math.PI * 2)) % 1) + 1) % 1) * clip.duration
      walk.setEffectiveWeight(A)
      mixer.update(0)
    }

    const idle = 1 - A
    const pk = p.pockets * idle
    const sit = p.sit
    const offer = p.offer
    const t = p.time
    // standing: a slow breath, the weight shifting from foot to foot, a glance around
    const still = idle * (1 - p.hold)
    turn(B.chest, Math.sin(t * 1.7) * 0.012 * idle, 0)
    turn(B.hips, 0, 0, Math.sin(t * 0.8) * 0.025 * still)
    turn(B.spine, 0, 0, -Math.sin(t * 0.8) * 0.02 * still)

    // Load the legs, scoot back onto the high cushion, then let the feet
    // swing free. A short bend of the knees anticipates the push-off.
    const dip = smooth(0, 0.08, sit) * (1 - smooth(0.08, 0.25, sit))
    const rise = 4 * sit * (1 - sit)
    const { steer, swing, gather, spring, press, impact, cheer, kick, phase, reading } = p.play
    const lean = 0.19 * sit + 0.24 * rise + 0.1 * dip + sit * (
      0.12 * gather - 0.07 * spring + 0.095 * impact - 0.21 * cheer + 0.034 * Math.sin(phase * 2) + 0.095 * reading
    )
    turn(B.spine, lean * 0.66, 0.055 * steer * sit, -0.10 * steer * sit)
    turn(B.chest, lean * 0.34, sit * (0.07 * steer - 0.045 * press), sit * (0.026 * impact - 0.056 * steer))
    for (const [leg, knee, foot, side] of [[B.legL, B.kneeL, B.footL, 1], [B.legR, B.kneeR, B.footR, -1]] as const) {
      const bounce = 0.15 * spring - 0.07 * impact + (side < 0 ? 0.55 : 0.36) * kick
      const dangle = 0.17 * swing * side + 0.044 * Math.sin(phase * 5 + side)
      turn(leg, -(1.5 + 0.075 * kick) * sit - 0.09 * rise - 0.22 * dip, side * 0.055 * sit)
      turn(knee, (1.29 - dangle - bounce) * sit + 0.23 * rise + 0.44 * dip, 0)
      turn(foot, (0.34 + 0.6 * dangle + 0.35 * bounce) * sit - 0.22 * dip + 0.21 * rise, side * 0.08 * sit)
    }

    // The upper body follows the support side. At a stop, turn to the
    // miniature and lead the presentation with the eyes, then the open hand.
    const show = p.presenting
    const diploma = p.distance === STATIONS.diploma
    const cards = p.distance === STATIONS.uni
    const milan = p.distance === STATIONS.milano
    const selection = cards ? selectionAt(t) : null
    const flick = selection ? Math.sin(Math.PI * selection.deal) : 0
    const serve = p.distance === STATIONS.lavoro ? serviceAt(t).serve : 0
    const tram = milan ? tramAt(t).position : 0
    const beat = selection ? 2 * selection.score - 1
      : milan ? Math.sin(t * 1.6) : diploma ? Math.cos(t * Math.PI) : 2 * serve - 1
    const present = show * (0.78 + 0.19 * beat)
    const greet = pk * (0.5 + 0.5 * Math.sin(t * 1.26)) ** 6
    const sway = Math.sin(p.walkPhase) * A
    const downhill = smooth(19, 20, p.distance) * p.climb
    const brace = A * p.climb * (0.55 + 0.45 * Math.cos(2 * p.walkPhase))
    turn(B.spine, A * (0.1 * p.climb - 0.145 * downhill) - 0.09 * p.discovery + 0.067 * offer, show * 0.28 + 0.05 * sway, -0.046 * sway)
    turn(B.chest, 0.035 * beat * show, -0.17 * offer - 0.08 * pk * Math.sin(t * 0.78), -0.035 * present)
    turn(B.chest, 0.03 * brace, 0, 0.017 * sway)

    // the jump: crouch, take off with the arms up, land and soak it up
    const j = p.jump
    const crouch = smooth(0, 0.18, j) * (1 - smooth(0.24, 0.32, j)) + smooth(0.72, 0.8, j) * (1 - smooth(0.86, 1, j))
    const air = clamp01((j - 0.3) / 0.44)
    const lift = 4 * air * (1 - air)
    const tuck = Math.sin(Math.PI * air)
    turn(B.spine, 0.25 * crouch - 0.08 * tuck, -0.12 * tuck, 0.06 * tuck)
    turn(B.legL, -0.6 * crouch - 0.76 * tuck, 0)
    turn(B.legR, -0.6 * crouch - 0.35 * tuck, 0)
    turn(B.kneeL, 1.2 * crouch + 1.14 * tuck, 0)
    turn(B.kneeR, 1.2 * crouch + 0.93 * tuck, 0)
    turn(B.footL, 0.18 * tuck, 0)
    turn(B.footR, 0.3 * tuck, 0)

    // Arms, as directions (x is his left): down from the bind A-pose, into the hoodie pocket,
    // then the right one held out to the visitor. The two-handed grip is solved last.
    for (const [arm, fore, hand, s] of [[B.armL, B.foreL, B.handL, 1], [B.armR, B.foreR, B.handR, -1]] as const) {
      const out = s === -1 ? offer * (1 - 0.75 * tuck) : 0
      aim(arm, fore, s * 0.13, -1, 0, idle)
      aim(fore, hand, s * 0.05, -1, 0.12, idle)
      turn(arm, 0, 0, s * (0.13 * A * downhill + 0.045 * brace))
      turn(fore, -0.1 * brace, 0, 0)
      aim(arm, fore, s * 0.23, -0.95, -0.22, pk * (1 - out))
      aim(fore, hand, s * -0.2, -0.45, 0.87, pk * (1 - out))
      hand.scale.setScalar(Math.max(0.001, 1 - smooth(0.6, 0.95, pk * (1 - out)))) // inside the pocket
      if (s === 1 && show > 0) {
        const height = diploma ? 0.94 : milan ? 0.56 + 0.32 * tram : cards ? 0.47 - 1.2 * flick : 0.1 + 0.36 * serve
        aim(arm, fore, 0.69 + 0.25 * serve, -0.76, 0.24 + 0.23 * flick, present)
        aim(fore, hand, 0.87, height + 0.22 * beat, 0.25 + 0.38 * tram, present)
        turn(hand, (0.16 + 0.7 * flick) * present, (-0.3 - 0.44 * serve) * present, 0.24 * beat * present)
      } else if (s === -1 && milan && show > 0) {
        aim(arm, fore, -0.32, -0.86, 0.25, show)
        aim(fore, hand, 0.53, 0.3 + 0.11 * tram, 0.82, 0.86 * show)
      }
      const reach = p.discovery * (s === 1 ? 1 : smooth(0.08, 0.92, p.discovery))
      aim(arm, fore, s * 0.71, -0.43 + 0.17 * s, 0.44, reach)
      aim(fore, hand, s * 0.43, 0.36 + 0.18 * s, 0.77, reach)
      turn(hand, -0.14 * reach, 0.31 * s * reach, -0.11 * reach)
      aim(arm, fore, s * 0.21, -0.37 + Math.sin(t * 1.6) * 0.041, 0.92, out)
      aim(fore, hand, -0.035, 0.06 + 0.056 * Math.sin(t * 1.6 + 0.8), 1, out)
      aim(arm, fore, s * 0.15, -0.8, -0.55, crouch * (1 - air))
      aim(arm, fore, s * 0.45, s > 0 ? 0.88 : 0.64, 0.15, tuck)
      aim(fore, hand, s * 0.3, 0.95, 0.1, tuck)
    }

    // Compensate for the lean so his eyes stay on the glass. He follows the
    // height of the jump and glances down at the pad between rounds.
    const glance = smooth(8.65, 8.98, p.play.t) * (1 - smooth(9.03, 9.5, p.play.t)) * (1 - reading)
    const yaw = p.headYaw + Math.sin(t * 0.45) * 0.1 * still + p.hold * 0.13
      + sit * (-0.075 * steer - 0.15 * glance + 0.055 * reading * Math.sin(t * 2.4))
    const pitch = p.headPitch + p.hold * 0.72 - lean * 0.83
      + sit * (-0.12 + p.play.gaze + 0.18 * glance - 0.18 * cheer + 0.055 * impact)
    const followCard = selection ? (selection.pick - 1.5) * 0.1 * selection.score : 0
    const focus = yaw + show * (0.19 + 0.34 * beat + followCard + 0.13 * tram) + 0.13 * offer
    const nod = pitch + 0.08 * greet - 0.24 * p.discovery - 0.16 * lift + 0.19 * downhill * A + 0.12 * flick * show
      + show * ((diploma ? -0.19 : milan ? -0.13 : 0.04) + 0.055 * beat)
    turn(B.neck, nod * 0.4, focus * 0.4)
    turn(B.head, nod * 0.6, focus * 0.6, (0.095 * steer - 0.06 * cheer) * sit + 0.07 * greet - 0.047 * offer)

    // Age: smaller, bigger head, shorter legs; the green hoodie
    const legK = lerp(0.9, 1, g)
    B.head.scale.setScalar(lerp(1.22, 1, g))
    B.legL.scale.setScalar(legK)
    B.legR.scale.setScalar(legK)
    B.armL.scale.setScalar(lerp(0.93, 1, g))
    B.armR.scale.setScalar(lerp(0.93, 1, g))
    model.position.y = lerp(-HIP * (1 - legK), SEAT / S + 0.075 - HIP, sit) + 0.4 * lift - 0.11 * crouch
      + rise * (0.14 * sit - 0.02) - 0.027 * dip + 0.013 * sit * kick
    model.position.z = (-SIT_BACK / S) * sit
    kid.value = 1 - smooth(12.5, 14.5, p.age)

    const contact = smooth(5.8, 7, p.distance) * Math.max(p.climb, A) * (1 - smooth(33.7, 34.5, p.distance))
    if (contact > 0.001) {
      const left = footAt(p.distance, true, A)
      const right = footAt(p.distance, false, A)
      // Lower the pelvis only as much as the farther ankle requires.
      const reach = (z: number) => Math.sqrt(Math.max(0, 0.692 ** 2 - (z + 0.045) ** 2))
      const limit = Math.min(left.height + reach(left.forward), right.height + reach(right.forward))
      model.position.y += contact * Math.min(-0.015, limit - 0.7)
      placeLeft(left, contact)
      placeRight(right, contact)
    }

    pad.visible = offer > 0.02
    pad.scale.setScalar(padK * Math.max(0.001, smooth(0, 0.5, offer)))
    if (pad.visible) {
      // Pivot at the handle inside the palm so the pad turns face out.
      B.foreR.getWorldQuaternion(pq)
      tq.setFromEuler(te.set(Math.PI / 2, 0.11, -1.87, 'YZX')).premultiply(root.getWorldQuaternion(rq))
      B.handR.quaternion.slerp(tq.premultiply(pq.invert()), offer)
      pad.quaternion.setFromEuler(te.set(1.46, -0.09, -0.22 + 0.044 * Math.sin(t * 1.6), 'YXZ'))
        .premultiply(rq).premultiply(B.handR.getWorldQuaternion(pq).invert())
      pad.position.set(0, 0.11, -0.047).sub(pa.copy(handle).multiplyScalar(pad.scale.x).applyQuaternion(pad.quaternion))
    }
    padLed.emissiveIntensity = 1 + offer * (1.5 + Math.sin(t * 3))
    grip(p.play, sit, p.hold, offer)
  }

  function dispose() {
    body.geometry.dispose()
    cloth.dispose()
    proxy.geometry.dispose()
    proxy.material.dispose()
    padLed.dispose()
    gamePad.led.dispose()
  }
  return { root, update, loadHoodie, dispose }
}

/** A copy of the controller model (top +y, grips towards +z), with its own LED material so each copy can pulse. */
export function padModel(src: THREE.Object3D) {
  const object = src.clone(true)
  let led!: THREE.MeshStandardMaterial
  object.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = true
    if (m.name.includes('led')) m.material = led = (m.material as THREE.MeshStandardMaterial).clone()
  })
  return { object, led }
}
