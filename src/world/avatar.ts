// Filippo: the rigged model built by tools/avatar/build_avatar.py (all-black hoodie).
// Age is a continuous parameter: the code scales the bones (smaller, bigger head, shorter legs)
// and swaps in the original green hoodie for the child.
// Poses are layered on the bind pose: the walk clip (scrubbed by the road, not by time), higher
// steps on the stairs, then standing idle, hands in the pocket, sitting, a jump, offering the
// controller and looking around.
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { EDGE, LAND, clamp01, compressionAt, lerp, smooth, STATIONS } from './direct'
import { footAt, legSolver } from './stride'
import { fitHands, type Hands } from './hands'
import { armSolver, createGameGrip } from './grip'
import type { Catch } from './album'
import { tramAt, typingAt, type Play } from './play'
import { effortAt, paddleAt } from './react'

export { AVATAR_URL, PAD_URL, PC_URL } from './assets'
const KID_MAP_URL = '/avatar/hoodie-kid.webp'
export const TV_URL = '/props/tv.glb'
export const CHAIR_URL = '/props/chair.glb'

export type Pose = {
  catch?: Catch
  distance: number
  presenting: number
  typing: number
  age: number
  walkPhase: number
  walkAmt: number
  landing: number
  sit: number
  hold: number
  play: Play
  pockets: number
  offer: number
  headYaw: number
  headPitch: number
  time: number
  air: number
  wind: number
  drift: number
  facing: number
  jump: number // 0 = none, then 0..1 through the jump
  hello?: number // waving, right hand up
  waving?: number // seconds since the hand started
  aside?: number // looking away from what he is doing, radians to his left
  back?: number // m between him and the desk he codes at
  step?: number // walking the chair back with his heels
  tug?: number // someone is pulling the chair
}

const SEAT = 0.505 // top of the chair's cushion
const WAVE = 11.5 // rad/s
/** Sitting down, the hips go this far back (m) from where he stood, so the chair can stand behind him. */
export const SIT_BACK = 0.38

// The pack and straps are part of the same closed surface as the hoodie.
// Shape the back in bind space so skinning and shadows follow the seated pose.
function deskHoodie(body: THREE.SkinnedMesh) {
  const geometry = body.geometry
  const { position, normal } = geometry.attributes
  const offsets = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3)
  const normals = offsets.clone()
  const fabric = new THREE.BufferAttribute(new Float32Array(position.count), 1)
  const point = new THREE.Vector3()
  const direction = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    const { x, y, z } = point.fromBufferAttribute(position, i)
    if (y < .87 || y > 1.4 || Math.abs(x) > .21) continue
    const torso = smooth(.87, .94, y) * (1 - smooth(1.31, 1.4, y)) * (1 - smooth(.18, .21, Math.abs(x)))
    fabric.setX(i, torso)
    const back = torso * (1 - smooth(-.17, -.11, z))
    if (!back) continue
    // Taper the side pockets into the ribs, keeping the hood and hem.
    const side = x * (1 - .24 * smooth(-.15, -.28, z))
    const depth = -.146 + 2.2 * side * side
    offsets.setXYZ(i, (side - x) * back, 0, Math.max(0, depth - z) * back)
    direction.set(4.4 * side, 0, -1).normalize().sub(point.fromBufferAttribute(normal, i))
    normals.setXYZ(i, direction.x * back, direction.y * back, direction.z * back)
  }
  geometry.setAttribute('fabric', fabric)
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [offsets]
  geometry.morphAttributes.normal = [normals]
  body.updateMorphTargets()
}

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
  function loadHoodie(redraw: () => void) {
    const texture = new THREE.TextureLoader().load(KID_MAP_URL, () => { kidMap.value = texture; redraw() })
    texture.flipY = false
    texture.colorSpace = THREE.SRGBColorSpace
    return () => texture.dispose()
  }
  cloth.onBeforeCompile = (sh) => {
    sh.uniforms.uKidMap = kidMap
    sh.uniforms.uKid = kid
    sh.vertexShader = `attribute float fabric;
      varying float vFabric;
      ` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFabric = 0.0;
        #ifdef USE_MORPHTARGETS
          vFabric = fabric * morphTargetInfluences[0];
        #endif`)
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform sampler2D uKidMap;\nuniform float uKid;\nvarying float vFabric;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * texture2D(uKidMap, vMapUv).rgb, uKid);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.005, .005, .006), vFabric);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, vFabric));`)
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
  let hands: Hands | undefined
  function mountHands(source: THREE.Group) {
    if (hands) return
    hands = fitHands(body, source, B.handR, B.handL)
    deskHoodie(body) // fitHands has made the geometry private to this avatar
  }
  const arms = [
    { arm: B.armL, fore: B.foreL, hand: B.handL, side: 1 },
    { arm: B.armR, fore: B.foreR, hand: B.handR, side: -1 },
  ]
  const grip = createGameGrip(root, arms, gamePad.object, gamePad.led)
  const placeArm = armSolver(root)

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
    const still = idle * (1 - p.hold) * (1 - sit)
    const stand = still * (1 - p.air) * (1 - p.jump) * Math.max(pk, offer)
    const shift = Math.sin(.89 * t + .45 * Math.sin(1.34 * t))
    const inhale = Math.sin(t * 1.7 + .28 * Math.sin(t * .71))
    const { typing, hello = 0, waving = 0, aside = 0, back = 0 } = p
    if (body.morphTargetInfluences) body.morphTargetInfluences[0] = typing
    // Out of reach of the keys he stops typing, and holds on to the armrests.
    const away = smooth(.03, .16, back)
    const busy = typing * (1 - away)
    const tug = (p.tug ?? 0) * smooth(0, .2, back)
    const step = (p.step ?? 0) * smooth(0, .12, back)
    const haul = step * effortAt(back)
    const keys = typingAt(t)
    turn(B.chest, inhale * .024 * idle, .045 * shift * stand)
    turn(B.hips, 0, 0, shift * .025 * still)
    turn(B.spine, .025 * inhale * stand, 0, -shift * (.02 * still + .045 * stand))

    // Load the legs, scoot back onto the high cushion, then let the feet
    // swing free. A short bend of the knees anticipates the push-off.
    const dip = smooth(0, 0.08, sit) * (1 - smooth(0.08, 0.25, sit))
    const rise = 4 * sit * (1 - sit)
    const { steer, swing, gather, spring, press, impact, cheer, kick, phase, reading } = p.play
    const lean = 0.19 * sit + 0.24 * rise + 0.1 * dip + .08 * tug + step * .05 + .15 * haul + busy * (.064 - .17 * keys.check + .065 * keys.glance + .028 * inhale) + sit * (
      0.12 * gather - 0.07 * spring + 0.095 * impact - 0.21 * cheer + 0.034 * Math.sin(phase * 2) + 0.095 * reading
    )
    // Follow the turn with his shoulders a little after he steers the pad.
    const bank = sit * p.hold * Math.sin(phase * 2 - .85) * (1 - reading)
    turn(B.spine, lean * .66, .055 * steer * sit, -.10 * steer * sit - .078 * bank)
    turn(B.chest, lean * .34, sit * (.07 * steer - .045 * press) + .052 * bank, sit * (.026 * impact - .056 * steer))
    for (const [leg, knee, foot, side] of [[B.legL, B.kneeL, B.footL, 1], [B.legR, B.kneeR, B.footR, -1]] as const) {
      const bounce = 0.15 * spring - 0.07 * impact + (side < 0 ? 0.55 : 0.36) * kick
      const dangle = (0.17 * swing * side + 0.044 * Math.sin(phase * 5 + side)) * p.hold
      turn(leg, -(1.5 + 0.075 * kick) * sit - 0.09 * rise - 0.22 * dip, side * 0.055 * sit)
      turn(knee, (1.29 - dangle - bounce) * sit + 0.23 * rise + 0.44 * dip, 0)
      turn(foot, (0.34 + 0.6 * dangle + 0.35 * bounce) * sit - 0.22 * dip + 0.21 * rise, side * 0.08 * sit)
    }

    // The upper body follows the support side. At a stop, turn to the
    // miniature and lead the presentation with the eyes, then the open hand.
    const show = p.presenting
    const milan = p.distance === STATIONS.atm
    const tram = milan ? tramAt(t).position : 0
    const beat = milan ? Math.sin(t * 1.6) : Math.cos(t * Math.PI)
    const hang = p.catch?.weight ?? 0
    const slip = p.catch?.slip ?? 0
    const jolt = p.catch?.jolt ?? 0
    const strain = p.catch?.strain ?? 0
    const clutch = p.catch?.grip ?? 0
    const drop = p.catch?.drop ?? 0
    const suspended = p.catch?.idle
    const heave = suspended?.pull ?? 0
    const check = suspended?.look ?? 0
    const swingBack = suspended?.swing ?? 0
    const breath = suspended?.breath ?? 0
    const shake = suspended?.shake ?? 0
    const squeeze = suspended?.squeeze ?? 0
    const explain = smooth(.08, .93, Math.sin(1.31 * t + .4 * beat))
    const present = show * (.72 + .13 * beat + .15 * explain)
    const greet = pk * (0.5 + 0.5 * Math.sin(t * 1.26)) ** 6
    const sway = Math.sin(p.walkPhase) * A
    const { air: fall, wind, drift, facing } = p
    const brace = smooth(LAND - 3.4, LAND - 1, p.distance) * fall
    const balance = p.distance > LAND ? 0 : smooth(LAND - 2.65, LAND - .55, p.distance) * (1 - smooth(0, .45, p.landing))
    const absorb = compressionAt(p.landing)
    const push = smooth(0.22, 0.58, p.distance) * (1 - smooth(0.58, EDGE - 0.03, p.distance))
    const bend = absorb + 0.38 * push
    const free = (fall - brace) * (1 - hang)
    const twist = free * (0.18 * drift + 0.09 * Math.sin(p.distance * 1.27)) + wind * 0.075 * Math.sin(t * 2.17)
    turn(B.hips, 0, -0.55 * twist, 0.08 * free * drift)
    turn(B.spine, .067 * offer + .35 * bend - .12 * fall + .12 * balance,
      show * (.23 + .11 * explain) * facing + twist + .05 * sway + busy * (.17 - .38 * keys.check),
      -.046 * sway + busy * (.026 * shift + .022 * (keys.right - keys.left)))
    for (const [leg, knee, foot, side] of [[B.legL, B.kneeL, B.footL, 1], [B.legR, B.kneeR, B.footR, -1]] as const) {
      // Legs scissor as the body turns. The shin lags the thigh and the
      // foot follows last, then both legs extend to absorb the landing.
      const cycle = p.distance * 0.96 + side * 1.57 + 0.32 * Math.sin(t * 1.84)
      const flutter = t * (2.94 + side * 0.27) + 1.5 * side
      const thigh = free * (0.52 + 0.32 * Math.sin(cycle) + side * 0.13 * drift + 0.15 * wind * Math.sin(flutter))
      const shin = free * (0.91 + 0.51 * Math.sin(cycle - 0.53) + 0.24 * wind * Math.sin(flutter - 0.57))
      const ankle = free * (0.34 + 0.19 * Math.sin(cycle - 0.98) + 0.11 * wind * Math.sin(flutter - 1.13))
      turn(leg, -thigh - bend * 0.69 - 0.23 * brace, side * 0.14 * fall, side * free * (0.29 + 0.11 * Math.cos(cycle)))
      // The heavy thigh follows the hips. Let shin and ankle trail in
      // sequence instead of cycling both legs as though he were walking.
      if (hang) {
        const right = side < 0
        const reach = right ? .49 * slip + .32 * heave : .37 * jolt + .22 * check
        const pendulum = 2.43 * t + side * 1.23 + .28 * Math.sin(t * 1.71)
        const scissor = .15 * Math.sin(pendulum) + .47 * side * swingBack
        turn(leg, -hang * ((right ? .78 : .29) + reach + scissor + .26 * drop),
          side * hang * (.065 + .12 * heave), side * hang * (.18 + .19 * slip + .13 * drop + .55 * scissor))
        turn(knee, hang * ((right ? 1.21 : .54) + .18 * Math.sin(pendulum - .77) + .82 * reach
          + (right ? .21 : -.12) * drop + .12 * jolt), 0)
        turn(foot, hang * (.24 + .13 * Math.sin(pendulum - 1.37) - .16 * reach),
          side * hang * .08, hang * .09 * Math.cos(pendulum - 1.7))
      }
      turn(knee, shin + bend * 1.38 + 0.34 * brace, 0)
      turn(foot, ankle + 0.06 * brace, side * 0.11 * free, side * 0.09 * free * Math.cos(cycle - 1.2))
    }
    turn(B.chest, 0.035 * beat * show, -0.17 * offer - 0.08 * pk * Math.sin(t * 0.78), -0.035 * present)
    turn(B.chest, 0.03 * brace, 0.55 * twist, 0.017 * sway - 0.12 * free * drift)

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

    if (hang) {
      // Wind up the pelvis in opposition to the loaded shoulder. Compress
      // the ribs on the effort and extend again as his fingers peel away.
      turn(B.hips, hang * (.06 * check - .11 * heave), hang * (.14 * heave - .7 * swingBack), -.42 * swingBack)
      turn(B.spine, hang * (.13 + .15 * slip + .13 * check + .17 * heave),
        hang * (-.1 + .5 * swingBack - .14 * drop), hang * (.11 + .045 * breath + .09 * heave))
      turn(B.chest, hang * (-.13 - .046 * breath - .11 * drop + .065 * jolt),
        hang * (-.15 - .23 * heave + .12 * check), hang * (.08 + .08 * strain - .12 * heave + shake))

    }

    // Arms, as directions (x is his left): down from the bind A-pose, into the hoodie pocket,
    // then the right one held out to the visitor. The two-handed grip is solved last.
    for (const [arm, fore, hand, s] of [[B.armL, B.foreL, B.handL, 1], [B.armR, B.foreR, B.handR, -1]] as const) {
      const out = s === -1 ? offer * (1 - 0.75 * tuck) : 0
      const tucked = pk * (1 - out) * (s < 0 ? 1 - hello : 1)
      aim(arm, fore, s * (.13 + .039 * inhale * stand), -1, .07 * shift * stand, idle)
      aim(fore, hand, s * .05, -1, .12 + .085 * inhale * stand, idle)
      const sweep = p.distance * 0.84 + s * 1.57
      const wave = t * (2.57 + s * 0.29) + 1.8 * s
      const shoulder = 0.36 + 0.46 * Math.sin(sweep) + 0.32 * s * drift + 0.24 * wind * Math.sin(wave)
      const elbow = 0.42 + 0.19 * Math.cos(sweep - 0.54) + 0.12 * wind * Math.sin(wave - 0.67)
      const wrist = 0.22 * Math.sin(sweep - 1.05) + 0.18 * wind * Math.sin(wave - 1.23)
      const angle = lerp(shoulder, -0.58, brace)
      aim(arm, fore, s * Math.cos(angle), Math.sin(angle), 0.09 + 0.19 * Math.cos(sweep), fall)
      aim(fore, hand, s * Math.cos(angle + elbow), Math.sin(angle + elbow), 0.46 + 0.18 * Math.sin(sweep - 0.54), fall)
      // Spread the arms for balance, then swing them forward over the knees.
      aim(arm, fore, s * .85, -.64 + .14 * s, -.52, balance)
      aim(fore, hand, s * .61, -.8, -.1, balance)
      aim(arm, fore, s * 0.8, -0.72, absorb ? .47 : -.65, bend)
      aim(fore, hand, s * .38, -.46, .92, absorb)
      turn(hand, wrist * free, s * (0.24 - wrist) * free, s * wrist * free)
      aim(arm, fore, s * 0.23, -0.95, -0.22, tucked)
      aim(fore, hand, s * -0.2, -0.45, 0.87, tucked)
      hand.scale.setScalar(Math.max(0.001, 1 - smooth(0.6, 0.95, tucked))) // inside the pocket
      if (s === facing && show > 0) {
        const height = milan ? 0.56 + 0.32 * tram : 0.92
        aim(arm, fore, s * 0.69, -0.76, 0.24, present)
        aim(fore, hand, s * 0.87, height + 0.22 * beat, 0.25 + 0.38 * tram, present)
        turn(hand, 0.16 * present, -s * 0.3 * present, s * 0.24 * beat * present)
      } else if (milan && show > 0) {
        aim(arm, fore, s * 0.32, -0.86, 0.25, show)
        aim(fore, hand, -s * 0.53, 0.3 + 0.11 * tram, 0.82, 0.86 * show)
      }
      aim(arm, fore, s * 0.21, -0.37 + Math.sin(t * 1.6) * 0.041, 0.92, out)
      aim(fore, hand, -0.035, 0.06 + 0.056 * Math.sin(t * 1.6 + 0.8), 1, out)
      if (s < 0) {
        // The wave: the elbow stays out beside him and the forearm swings over it, the hand a little late.
        aim(arm, fore, s * .8, -.5 + .05 * Math.sin(WAVE * waving), .36, hello)
        aim(fore, hand, s * (.3 + .42 * Math.sin(WAVE * waving)), 1, .3, hello)
      }
      aim(arm, fore, s * 0.15, -0.8, -0.55, crouch * (1 - air))
      aim(arm, fore, s * 0.45, s > 0 ? 0.88 : 0.64, 0.15, tuck)
      aim(fore, hand, s * 0.3, 0.95, 0.1, tuck)
      if (hang && s < 0) {
        // Extend above the head. Bend the elbow under tension, straighten
        // on the catch, then close the fingertips over the edge in sequence.
        const flex = .075 + .064 * breath + .54 * heave + .14 * strain - .17 * jolt + shake
        aim(arm, fore, -.19 + flex - .59 * slip - .42 * drop, 1 - .83 * slip - .48 * heave,
          .045 - .23 * heave, hang)
        aim(fore, hand, -.4 - flex + .57 * slip + .19 * drop, 1 - .49 * heave, .38 + .17 * heave, hang)
        hand.scale.setScalar(1 + .14 * hang)
        fore.getWorldQuaternion(pq)
        tq.setFromEuler(te.set(.19 - .18 * strain + .075 * squeeze + shake,
          -.19 + .18 * heave + .32 * drop, .74 + .12 * slip + .14 * strain - .3 * drop, 'YXZ'))
          .premultiply(root.getWorldQuaternion(rq))
        hand.quaternion.slerp(tq.premultiply(pq.invert()), hang)
      } else if (hang) {
        // The free hand searches for another hold and falls away late.
        const trail = Math.sin(t * 2.42 - .83)
        aim(arm, fore, .61 + .16 * trail - .39 * heave + .22 * drop,
          -.8 + 1.37 * slip + .31 * jolt + 1.17 * heave + 1.21 * drop, .17 + .53 * heave, hang)
        aim(fore, hand, .18 + .32 * trail - .42 * slip - .82 * heave + .24 * drop,
          -.65 + 1.55 * slip + 1.55 * heave + 1.45 * drop, .6 - .32 * heave, hang)
        turn(hand, hang * (-.14 - .19 * heave + .08 * breath), hang * (.26 + .26 * heave),
          hang * (.22 * trail - .28 * slip))
      }
    }

    // Compensate for the lean so his eyes stay on the glass. He follows the
    // height of the jump and glances down at the pad between rounds.
    const glance = smooth(8.65, 8.98, p.play.t) * (1 - smooth(9.03, 9.5, p.play.t)) * (1 - reading)
    const yaw = p.headYaw + Math.sin(t * 0.45) * 0.1 * still + p.hold * 0.13
      + busy * (.21 - .52 * keys.check - .16 * keys.glance + .06 * Math.sin(3.1 * t))
      + sit * (-0.075 * steer - 0.15 * glance + 0.055 * reading * Math.sin(t * 2.4))
    const pitch = p.headPitch + p.hold * 0.72 - lean * 0.83 + .18 * balance
      + sit * (-0.12 + p.play.gaze + 0.18 * glance - 0.18 * cheer + 0.055 * impact)
    const focus = lerp(yaw + 0.2 * free * drift + facing * show * (0.19 + 0.34 * beat + 0.13 * tram) + 0.13 * offer,
      -.38 + .22 * slip + .43 * check + .13 * heave + .095 * breath - .16 * strain, hang)
    const nod = lerp(pitch + .13 * greet + .046 * inhale * stand - .16 * lift + .22 * bend + .075 * wind * Math.sin(3 * t)
      + busy * (.38 + .4 * keys.glance - .085 * keys.check + .04 * Math.sin(t * 3.9))
      + show * ((milan ? -0.13 : -0.19) + 0.055 * beat), -.54 + .47 * slip + .2 * jolt + .88 * check - .21 * heave + .065 * breath - .17 * drop, hang)
    // Looking away takes the shoulders along and lifts the eyes off the screen. A wave tips the
    // head towards the hand, with a short nod as it goes up.
    const turned = smooth(0, .6, Math.abs(aside))
    const up = lerp(nod, -.08, turned) - .13 * hello * Math.exp(-2.2 * waving)
    turn(B.chest, -.03 * hello, .28 * aside + .06 * hello, -.05 * hello)
    turn(B.neck, up * 0.4, focus * 0.4 * (1 - turned) + .28 * aside, .04 * hello)
    turn(B.head, up * 0.6, focus * 0.6 * (1 - turned) + .44 * aside, hello * (.09 + .03 * Math.sin(WAVE * waving)) + (0.095 * steer - 0.06 * cheer) * sit + .045 * bank + 0.07 * greet - 0.047 * offer
      + hang * (.11 * check - .08 * strain - .55 * swingBack) + .065 * shift * stand + busy * (.09 * keys.check + .035 * shift))

    // Age: smaller, bigger head, shorter legs; the green hoodie
    const legK = lerp(0.9, 1, g)
    B.head.scale.setScalar(lerp(1.22, 1, g))
    B.legL.scale.setScalar(legK)
    B.legR.scale.setScalar(legK)
    B.armL.scale.setScalar(lerp(0.93, 1, g))
    B.armR.scale.setScalar(lerp(0.93, 1, g))
    model.position.y = lerp(-HIP * (1 - legK), SEAT / S + 0.075 - HIP, sit) + 0.4 * lift - 0.11 * crouch - 0.18 * bend
      + rise * (0.14 * sit - 0.02) - 0.027 * dip + 0.013 * sit * kick
    model.position.x = .035 * shift * stand
    model.position.z = (-SIT_BACK / S) * sit - .08 * absorb - .024 * balance
    proxy.position.z = (-SIT_BACK / S) * sit
    proxy.scale.x = lerp(.72, 1, p.air)
    kid.value = 1 - smooth(12.5, 14.5, p.age)

    // Both feet reach a flat, staggered stance before impact. Keep the
    // ankle targets fixed as the hips sink back and the knees fold.
    const planted = smooth(LAND - .48, LAND, p.distance) * (1 - smooth(LAND + .2, LAND + .45, p.distance))
    // The office chair is low enough to plant both feet. Push against
    // the same two spots on the floor all the way through standing up.
    const desk = (1 - p.hold) * (1 - smooth(0, .28, p.distance))
    const contact = Math.max(planted, stand, desk, A * (1 - fall) * (1 - bend))
    if (contact > 0.001) {
      const left = footAt(p.distance, true, A)
      const right = footAt(p.distance, false, A)
      if (back) for (const foot of [left, right]) {
        // Pulled away, both heels drag along in front of him. Then each foot reaches out, plants and pulls.
        const { forward, lift } = paddleAt(back, foot === left)
        foot.forward = lerp(foot.forward, forward - .045, step) + .07 * tug
        foot.roll = -.24 * tug - .3 * step * lift
        foot.height = .08 * Math.sin(-foot.roll) + .04 * step * lift
      }
      // Lower the pelvis only as much as the farther ankle requires.
      const reach = (z: number) => Math.sqrt(Math.max(0, 0.692 ** 2 - (z + 0.045) ** 2))
      const limit = Math.min(left.height + reach(left.forward), right.height + reach(right.forward))
      model.position.y += contact * (1 - sit) * Math.min(-0.015, limit - 0.7)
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
      pad.position.set(0.004, 0.082, -0.045).sub(pa.copy(handle).multiplyScalar(pad.scale.x).applyQuaternion(pad.quaternion))
    }
    padLed.emissiveIntensity = 1 + offer * (1.5 + Math.sin(t * 3))
    // Open the leading hand into the turn, then close each finger around
    // the controller. The index leads the press, the thumb follows the pad.
    const curl = .19 * (1 - fall) + .08 * wind * Math.cos(t * 2.3)
    const fan = .62 * fall + .46 * explain * show
    const tap = sit * (press + .31 * gather + .19 * impact)
    hands?.right.pose(t, curl * (1 - .7 * hello), fan * (1 - clutch) + .8 * hello, { edge: clutch, squeeze: squeeze + .65 * strain, grip: p.hold, trigger: tap + .79 * offer, offer, typing, key: keys.right })
    hands?.left.pose(t + .35, curl + .21 * clutch + .15 * check - .23 * heave, fan * (1 - .46 * clutch + .58 * heave), { grip: p.hold, trigger: sit * (.44 * spring + .24 * steer), typing, key: keys.left })
    grip(p.play, sit, p.hold, hands)
    // Keep the wrists over the keyboard as the shoulders turn to the preview.
    if (typing) for (const chain of arms) {
      const { side, hand, fore } = chain
      const press = (side > 0 ? keys.left : keys.right) * (1 - away)
      const slide = .026 * Math.sin(4.3 * t + side) + .013 * Math.sin(7 * t)
      pa.set(side * .128 + slide, .901 - .008 * press + .013 * keys.check, .008 + .022 * Math.sin(5.2 * t + side))
        .lerp(pb.set(side * .295, .75, -.4), away) // or on the armrests
      placeArm(chain, root.localToWorld(pa), typing, lerp(.33, .9, away), -.58)
      tq.setFromEuler(te.set(-Math.PI / 2 + .07 * press, Math.PI - .24 * side, .08 * side, 'YXZ'))
        .premultiply(root.getWorldQuaternion(rq)).premultiply(fore.getWorldQuaternion(pq).invert())
      hand.quaternion.slerp(tq, typing)
    }
    if (hello) {
      // The palm faces whoever he greets.
      tq.setFromEuler(te.set(-.1, Math.PI + .2, -.18 - .5 * Math.sin(WAVE * waving - .7), 'YXZ'))
        .premultiply(root.getWorldQuaternion(rq)).premultiply(B.foreR.getWorldQuaternion(pq).invert())
      B.handR.quaternion.slerp(tq, hello)
    }
    if (pad.visible) hands?.right.touch(pad.localToWorld(pa.set(-.033, -.035, -.023)), offer)
  }

  function dispose() {
    hands?.dispose()
    cloth.dispose()
    proxy.geometry.dispose()
    proxy.material.dispose()
    padLed.dispose()
    gamePad.led.dispose()
  }
  // Inside the curled knuckles, measured in the rig's wrist coordinates.
  const palm = (out: THREE.Vector3) => B.handR.localToWorld(out.set(0, .084, -.021))

  // Pin the posed palm, not the avatar origin. Unproject at its own depth
  // so orbit, pointer parallax and changes in FOV can't break the contact.
  function pinPalm(camera: THREE.Camera, hand: Catch, x: number, pivot: number) {
    camera.updateMatrixWorld()
    const depth = camera.position.distanceTo(pa.set(x, pivot, 0))
    const scale = hand.height * depth * 2 / (camera.projectionMatrix.elements[5] * 2.04)
    root.scale.setScalar(lerp(1, scale, hand.weight))
    const z = palm(pa).project(camera).z
    pb.set(2 * hand.x - 1, 1 - 2 * hand.y, z).unproject(camera)
    root.position.addScaledVector(pb.sub(palm(pa)), hand.weight)
  }
  return { root, proxy, controller: gamePad.object, pinPalm, mountHands, update, loadHoodie, dispose }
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
