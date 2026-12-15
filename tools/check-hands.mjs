// Exercise the actual GLBs in Node. Only texture decoding is stubbed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { runnerImport } from 'vite'
import { playAt, ROUND } from '../src/world/play.ts'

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
  age: 8.5, sit: 1, hold: 1, distance: 0, presenting: 0, discovery: 0, walkPhase: 0, walkAmt: 0,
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
film.update({ ...pose, age: 24, sit: 0, hold: 0, offer: 1, time: 2, play: playAt(0) })
const offered = pads.find(p => p.visible)
assert.ok(offered.worldToLocal(thumbs[0].getWorldPosition(v)).y < -.015, 'thumb should support the back of the pad')
film.dispose()

const portrait = portraitRig(person.scene, hand.scene, true)
const head = portrait.root.getObjectByName('Head')
const ear = head.worldToLocal(new Vector3(-.103, 1.534, -.033))
for (let t = 1.5; t < 8; t += 1 / 30) {
  portrait.update(t, Math.sin(t * 3), Math.cos(t * 2))
  assert.ok(head.localToWorld(v.copy(ear)).distanceTo(portrait.prop) < .017, 'thumb lost ear contact')
}
portrait.dispose()
console.log('Controller grips, button press and phone gesture: ok')
