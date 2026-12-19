// Exercise the actual GLBs in Node. Only texture decoding is stubbed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { albumFrame, sheetSize } from '../src/world/album.ts'
import { ALBUM, LAND } from '../src/world/direct.ts'
import { PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { runnerImport } from 'vite'
import { playAt, ROUND } from '../src/world/play.ts'
import { REACH, paddleAt } from '../src/world/react.ts'

globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 })
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const load = path => loader.parseAsync(Uint8Array.from(readFileSync('public' + path)).buffer, '')
const { module: { AVATAR_URL, PAD_URL, createAvatar } } = await runnerImport('./src/world/avatar.ts')
const { module: { HAND_URL } } = await runnerImport('./src/world/hands.ts')
const { module: { portraitRig } } = await runnerImport('./src/world/portraitRig.ts')
const [person, controller, hand] = await Promise.all([AVATAR_URL, PAD_URL, HAND_URL].map(load))
const film = createAvatar(person, controller.scene)
const pose = {
  age: 8.5, sit: 1, hold: 1, distance: 0, presenting: 0, typing: 0, walkPhase: 0, walkAmt: 0, landing: 0,
  pockets: 0, offer: 0, headYaw: 0, headPitch: 0, air: 0, wind: 0, drift: 0, facing: 1, jump: 0,
}
film.update({ ...pose, age: 24, sit: 0, hold: 0, pockets: 1, time: 0, play: playAt(0) })
film.mountHands(hand.scene)
const wrists = ['RightHand', 'LeftHand'].map(name => film.root.getObjectByName(name))
const thumbs = wrists.map(w => w.getObjectByName('mixamorigRightHandThumbTip'))
const pads = []
film.root.traverse(m => { if (m.name === 'game-controller_body') pads.push(m.parent.parent) })
const v = new Vector3()
let lowest = Infinity
let highest = -Infinity
for (let frame = 0; frame < ROUND * 30; frame++) {
  const time = frame / 30
  const play = playAt(time)
  film.update({ ...pose, time, play })
  const pad = pads.find(p => p.visible)
  wrists.forEach((w, i) => {
    pad.worldToLocal(w.getWorldPosition(v))
    assert.ok(v.distanceTo(new Vector3(i ? -.094 : .094, -.021, .046)) < .001, 'wrist slipped at ' + time)
    pad.worldToLocal(thumbs[i].getWorldPosition(v))
    assert.ok(Math.abs(v.x) > .04 && Math.abs(v.x) < .06, 'thumb missed controls')
    if (!i && play.press > .9) lowest = Math.min(lowest, v.y)
    if (!i && play.press === 0) highest = Math.max(highest, v.y)
  })
}
assert.ok(highest - lowest > .006, 'jump button never pressed')
// Check the posed surface against the inclined backrest throughout the idle.
const body = film.root.getObjectByName('char1')
const vertices = body.geometry.attributes.position
const back = []
for (let i = 0; i < vertices.count; i++) {
  if (vertices.getZ(i) < -.1 && vertices.getY(i) > .85 && vertices.getY(i) < 1.45) back.push(i)
}
assert.ok(back.length > 0)
// Both hands should reach the keycaps, then lift away independently.
const contacts = [0, 0]
for (let frame = 0; frame < 225; frame++) {
  film.update({ ...pose, age: 18, hold: 0, typing: 1, time: frame / 30, play: playAt(0) })
  film.root.updateMatrixWorld(true)
  for (const i of back) {
    body.localToWorld(body.getVertexPosition(i, v))
    if (v.y < .55 || v.y > 1.15 || Math.abs(v.x) > .245) continue
    const backrest = -.44 - .153 - (v.y - .84) * Math.tan(.11)
    assert.ok(v.z > backrest, 'hoodie crossed the chair at frame ' + frame)
  }
  wrists.forEach((w, i) => {
    let low = 1
    for (const finger of ['Index', 'Middle', 'Ring', 'Pinky']) {
      w.getObjectByName('mixamorigRightHand' + finger + 'Tip').getWorldPosition(v)
      assert.ok(Math.abs(v.x) < .26 && v.z > .05 && v.z < .23 && v.y > .82, 'finger missed the keyboard')
      low = Math.min(low, v.y)
    }
    if (low < .832) contacts[i]++
  })
}
for (const count of contacts) assert.ok(count > 10 && count < 180, 'hand never lifted or never typed')
// Pulled away from the desk, he holds the armrests. On the way home the foot on the floor
// stays there while the chair rolls, and the other one clears it.
const feet = ['LeftFoot', 'RightFoot'].map(name => film.root.getObjectByName(name))
for (let last = [], back = REACH; back > .17; back -= .004) {
  film.update({ ...pose, age: 18, hold: 0, typing: 1, back, step: 1, time: 1, play: playAt(0) })
  wrists.forEach((w, i) => assert.ok(w.getWorldPosition(v).distanceTo(new Vector3(i ? .295 : -.295, .75, -.4)) < .01, 'hands off the armrests'))
  feet.forEach((foot, i) => {
    const { lift } = paddleAt(back, !i)
    const at = foot.getWorldPosition(new Vector3())
    at.z -= back
    if (!lift && last[i]) assert.ok(at.distanceTo(last[i]) < .001, 'the foot slid at ' + back)
    if (lift > .9) assert.ok(at.y > .17, 'the foot never left the floor')
    last[i] = lift ? undefined : at
  })
}
// The wave: open palm to the visitor beside the head, the other hand still in the pocket.
const face = film.root.getObjectByName('Head')
const sweep = []
for (let frame = 15; frame < 75; frame++) {
  film.update({ ...pose, age: 24, sit: 0, hold: 0, pockets: 1, hello: 1, waving: frame / 30, time: frame / 30, play: playAt(0) })
  const tip = wrists[0].getObjectByName('mixamorigRightHandMiddleTip').getWorldPosition(new Vector3())
  const wrist = wrists[0].getWorldPosition(new Vector3())
  face.getWorldPosition(v)
  assert.ok(wrist.x < v.x - .2 && Math.abs(wrist.y - v.y) < .2 && wrist.z > v.z, 'the hand is not beside the head')
  assert.ok(tip.y > wrist.y + .1, 'the fingers point up')
  assert.ok(v.set(0, 0, -1).transformDirection(wrists[0].matrixWorld).z > .8, 'the palm is turned away')
  assert.ok(wrists[1].scale.x < .01, 'the other hand left the pocket')
  sweep.push(tip.x)
}
assert.ok(Math.max(...sweep) - Math.min(...sweep) > .2, 'the hand barely moved')
for (let frame = 0; frame <= 30; frame++) {
  const sit = 1 - frame / 30
  film.update({ ...pose, age: 18, hold: 0, sit, typing: sit, time: frame / 30, play: playAt(0) })
  for (const side of [-1, 1]) {
    const foot = film.root.getObjectByName(side > 0 ? 'LeftFoot' : 'RightFoot')
    foot.getWorldPosition(v)
    assert.ok(v.distanceTo(new Vector3(side * .095, .15, side * .095 - .045)) < .001, 'foot slid under the desk')
  }
}
film.update({ ...pose, age: 24, sit: 0, hold: 0, offer: 1, time: 2, play: playAt(0) })
assert.equal(body.morphTargetInfluences[0], 0, 'backpack should return after leaving the desk')
const offered = pads.find(p => p.visible)
assert.ok(offered.worldToLocal(thumbs[0].getWorldPosition(v)).y < -.015, 'thumb should support the back of the pad')
// Project the real wrist during the catch, the entire hanging idle and the first fold.
for (const [w, h] of [[390, 844], [1366, 768]]) {
  const box = sheetSize(w, h)
  const camera = new PerspectiveCamera(38, w / h, .05, 160)
  for (let i = 0; i <= 350; i++) {
    const time = i / 30
    const at = i <= 310 ? ALBUM.catch : ALBUM.release + (i - 310) * .006
    const turn = i <= 100 ? i / 100 : 0
    const { hand, sheets, active } = albumFrame(box, at, 0, 6, turn, 1, time)
    if (hand.grip < 1) continue
    camera.position.set(ALBUM.x - 1 + Math.sin(time), 2, 8)
    camera.lookAt(ALBUM.x, 1, 0)
    film.root.position.set(ALBUM.x, 0, 0)
    film.root.rotation.set(0, -.33, .13 * Math.sin(time * 6))
    film.update({ ...pose, catch: hand, distance: ALBUM.x, air: 1, age: 24, sit: 0, hold: 0, time, play: playAt(0) })
    film.pinPalm(camera, hand, ALBUM.x, .88)
    wrists[0].localToWorld(v.set(0, .084, -.021)).project(camera)
    assert.ok(Math.abs((v.x + 1) * w / 2 - sheets[active].cornerX) < .01, 'palm slipped horizontally')
    assert.ok(Math.abs((1 - v.y) * h / 2 - sheets[active].cornerY) < .01, 'palm slipped vertically')
  }
}
// Check the actual rig, including breathing and hip sway, through touchdown.
film.root.position.set(LAND, 0, 0)
film.root.rotation.set(0, Math.PI / 2, 0)
const ankles = ['LeftFoot', 'RightFoot'].map(name => film.root.getObjectByName(name))
for (let frame = 0; frame <= 50; frame++) {
  film.update({ ...pose, age: 24, sit: 0, hold: 0, distance: LAND, time: 3 + frame / 100, play: playAt(0), landing: frame / 50 })
  for (const [i, ankle] of ankles.entries()) {
    const p = film.root.worldToLocal(ankle.getWorldPosition(v))
    const side = i ? -1 : 1
    assert.ok(p.distanceTo(new Vector3(side * .095, .15, side * .095 - .045)) < .001, ankle.name + ' slipped on landing')
  }
}
film.dispose()

const portrait = portraitRig(person.scene, hand.scene, 'call')
const head = portrait.root.getObjectByName('Head')
const ear = head.worldToLocal(new Vector3(-.103, 1.534, -.033))
for (let t = 1.5; t < 8; t += 1 / 30) {
  portrait.update(t, Math.sin(t * 3), Math.cos(t * 2))
  assert.ok(head.localToWorld(v.copy(ear)).distanceTo(portrait.prop) < .017, 'thumb lost ear contact')
}
portrait.dispose()

// The 404 page: one finger up above the closed ones, wagging to both sides.
const no = portraitRig(person.scene, hand.scene, 'no')
const palm = no.root.getObjectByName('LeftHand')
no.update(2, 0, 0)
const down = palm.getWorldPosition(v).y
no.update(4, 0, 0)
assert.ok(palm.getWorldPosition(v).y > down + .25, 'missing shrug')
const right = no.root.getObjectByName('RightHand')
const tipOf = name => right.getObjectByName('mixamorigRightHand' + name + 'Tip').getWorldPosition(new Vector3())
const lean = []
for (let t = 1.5; t < 10; t += 1 / 30) {
  no.update(t, 0, 0)
  const index = tipOf('Index')
  for (const name of ['Middle', 'Ring', 'Pinky', 'Thumb']) assert.ok(index.y - tipOf(name).y > .04, name + ' is up at ' + t)
  lean.push(index.x - right.getObjectByName('mixamorigRightHandIndex1').getWorldPosition(v).x)
}
assert.ok(Math.min(...lean) < -.025 && Math.max(...lean) > .025, 'the finger does not wag')
no.dispose()
console.log('Controller grips, button press, typing, card catches, landing, phone gesture, shrug and finger wag: ok')
