import * as THREE from 'three'
import { MONITOR_X, PORTAL, SEG, STAND_UP, STATIONS, STATION_RADIUS, X_NOW, LAND, changeAt, laneAt, depthAt, landingX, smooth } from './direct'
import { SIT_BACK } from './avatar'
import { createScreen } from './crt'
import { createItems, shake } from './react'
import { Model, brass, group, ice, ink, mint, slate } from './model'
import { buildTrail, consoleBox, taskLamp } from './room'
import { milan, smartCity } from './stations'
import { studio } from './studio'
import { scramble } from './scramble'
import type { Play } from './play'
import { toggleLamp } from '../track'

function model(src: THREE.Object3D) {
  const copy = src.clone(true)
  copy.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true
  })
  return copy
}

// Destroy only the generated geometry/materials. GLTFLoader owns the source models.
function disposal(root: THREE.Group, sources: THREE.Object3D[]) {
  const borrowed = new Set<THREE.Material | THREE.BufferGeometry>()
  for (const src of sources) src.traverse(o => {
    const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
    if (mesh.isMesh) {
      borrowed.add(mesh.geometry)
      borrowed.add(mesh.material)
    }
  })
  const owned = new Set<THREE.Material | THREE.BufferGeometry | THREE.Texture | THREE.InstancedMesh>()
  root.traverse(o => {
    const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
    if (!mesh.isMesh || borrowed.has(mesh.material)) return
    if (mesh instanceof THREE.InstancedMesh) owned.add(mesh)
    if (!borrowed.has(mesh.geometry)) owned.add(mesh.geometry)
    owned.add(mesh.material)
    if (mesh.material.map) owned.add(mesh.material.map)
  })
  return () => owned.forEach(resource => resource.dispose())
}

const NIGHTSTAND = { x: 0.66, z: -0.86, w: 0.2, d: 0.17, y: 0.44 }

export function createChildhood(tvSrc: THREE.Object3D, chairSrc: THREE.Object3D) {
  const kid = new THREE.Group()
  const items = createItems()
  const { box, update: updateConsole } = consoleBox(kid)
  const mat = new Model()
  mat.box('#593c31', [2.4, 0.02, 1.8], [0.4, 0.005, -0.15], 0.009)
  for (const s of [-1, 1]) {
    for (const d of [0.025, 0.05, 0.102]) {
      mat.box(d === 0.05 ? brass : '#94633e', [2.4 - 2 * d, 0.001, 0.009], [0.4, 0.0154, -0.15 + s * (0.9 - d)])
      mat.box(d === 0.05 ? brass : '#94633e', [0.009, 0.001, 1.8 - 2 * d], [0.4 + s * (1.2 - d), 0.0154, -0.15])
    }
  }
  // A nightstand behind the TV, for the same lamp he still has on his desk.
  const { x, z, w, d, y } = NIGHTSTAND
  mat.box('#a9714a', [2 * w, 0.03, 2 * d], [x, y - 0.015, z], 0.01)
  mat.box('#7f9d84', [2 * w - 0.05, 0.11, 2 * d - 0.04], [x, y - 0.085, z], 0.008)
  mat.box(brass, [0.07, 0.014, 0.02], [x, y - 0.085, z + d - 0.014], 0.004)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    mat.bar('#a9714a', [x + sx * (w - 0.04), y - 0.13, z + sz * (d - 0.04)], [x + sx * (w - 0.01), 0.016, z + sz * (d - 0.01)], 0.014)
  }
  mat.finish(kid)
  const lamp = taskLamp(kid, [x, y, z])
  const switchItem = items.add(lamp.root, toggleLamp)
  const seat = model(chairSrc)
  seat.position.x = -SIT_BACK - 0.1
  seat.rotation.y = Math.PI / 2
  const tv = model(tvSrc)
  const screen = createScreen(tv)
  tv.position.set(MONITOR_X, 0, -0.3)
  tv.rotation.y = -0.9273
  kid.add(seat, tv)
  const [chair, set, deck] = [seat, tv, box].map(o => items.add(o))

  const release = disposal(kid, [tvSrc, chairSrc])
  return {
    root: kid, items, lamp, seat: chair,
    prepare: screen.prepare,
    dispose() {
      screen.dispose()
      release()
    },
    update(time: number, play: Play, sit: number, v: number, gl: THREE.WebGLRenderer) {
      kid.visible = v >= PORTAL.cut && v < SEG.peak[0]
      if (kid.visible) {
        const phase = changeAt(v)
        const pull = smooth(.22, .5, phase)
        // The CRT tips first. The chair, rug and console follow it into
        // the turn, collapsing into the point where the desk will open.
        tv.rotation.z = .56 * smooth(.15, .41, phase) + .035 * shake(set.age, 3.4, 5)
        tv.position.y = .34 * smooth(.17, .45, phase)
        seat.rotation.y = Math.PI / 2 + 1.65 * smooth(.16, .45, phase)
        kid.rotation.y = 1.84 * pull
        kid.position.set(-.1 * pull, .77 * pull, 0)
        kid.scale.set(1 - pull, 1 - pull * pull, 1 - pull)
        updateConsole(play, deck.age)
        lamp.update(time, switchItem.age)
        screen.update(play, sit, play.reading, time, gl, set.age, deck.age)
      } else screen.pause()
    },
  }
}

export function createStations(padSrc: THREE.Object3D, pcSrc: THREE.Object3D) {
  const root = new THREE.Group()
  const trail = buildTrail(root)
  const change = scramble(root)
  const mat = new Model()
  const tram = new THREE.Group()
  const pole = new THREE.Group()
  const builders = {
    atm: { accent: ice, build: (p: THREE.Group) => milan(p, tram) },
    invision: { accent: mint, build: (p: THREE.Group) => smartCity(p, pole) },
  }
  function buildStop(key: keyof typeof STATIONS) {
    const { accent, build } = builders[key]
    const stage = group(root)
    stage.visible = false
    const support = new Model()
    support.cylinder(ink, 0.67, 0.23, [0, -0.164, 0], 1.08)
    support.ring(slate, 1.054, 0.028, [0, -0.062, 0])
    support.ring(accent, 0.72, 0.013, [0, -0.25, 0], undefined, 1.6)
    for (let j = 0; j < 20; j++) {
      const a = j * Math.PI / 10
      support.box(slate, [0.087, 0.36, 0.036], [0.89 * Math.sin(a), -0.17, 0.89 * Math.cos(a)], 0, [1.01, a, 0])
    }
    support.finish(stage)
    const dial = group(stage, 0, -0.038)
    for (let j = 0; j < 48; j++) {
      const a = j * Math.PI / 24
      const lit = j % 16 < 5
      support.box(lit ? accent : slate, [0.103, 0.036, 0.02], [1.096 * Math.sin(a), 0, 1.096 * Math.cos(a)], 0, [0, a, 0], lit ? 1.08 : 0)
    }
    support.finish(dial)
    const miniature = group(stage)
    const animate = build(miniature)
    return { stage, dial, miniature, animate, dispose: disposal(stage, [padSrc, tram, pole]) }
  }
  const stops = Object.entries(STATIONS).map(([key, x]) => {
    let model: ReturnType<typeof buildStop> | undefined
    return { x, get model() { return model }, prepare: () => model ??= buildStop(key as keyof typeof STATIONS) }
  })
  const platform = group(root, X_NOW + 0.42, 0, -1.25)
  const desk = group(platform)
  mat.box(ink, [2.62, 0.18, 0.69], [0, -0.09, -0.38], 0.033)
  mat.finish(desk)
  const items = createItems()
  const set = studio(desk, padSrc, pcSrc, items)
  // Keep the light count constant when the computer disappears. Otherwise
  // Three has to compile new shaders for every lit surface during the cut.
  const spill = desk.getObjectByProperty('isPointLight', true) as THREE.PointLight
  platform.attach(spill)
  const intensity = spill.intensity
  const release = disposal(root, [padSrc, pcSrc])
  return {
    root, tram, pole, items, lamp: set.lamp, seat: set.seat,
    prepareNext() {
      const next = stops.find(stop => !stop.model)
      return next?.prepare().stage
    },
    dispose() {
      release()
      for (const stop of stops) stop.model?.dispose()
    },
    /** back: how far he has rolled away from the desk, m */
    update(wave: number, time: number, x: number, v: number, camera: THREE.Camera, source: THREE.Vector3, back: number) {
      const phase = changeAt(v)
      change(phase, camera, source)
      trail(v, time)
      for (const station of stops) {
        const rise = smooth(station.x - 3, station.x + 0.7, wave)
        const focus = 1 - smooth(.85, STATION_RADIUS, Math.abs(x - station.x))
        const reveal = rise * focus
        if (reveal <= 0.001) {
          if (station.model) station.model.stage.visible = false
          continue
        }
        // A map jump can arrive before the idle callback.
        const stop = station.prepare()
        stop.stage.visible = true
        stop.stage.position.set(x + laneAt(station.x) * (1.8 + 0.46 * (1 - reveal)), depthAt(x) - depthAt(station.x), -1.02)
        stop.stage.scale.setScalar(0.82 * smooth(0, 0.68, reveal))
        stop.dial.rotation.y = 1.8 * (1 - reveal) + time * 0.27
        const emerge = smooth(0.06, 0.91, reveal)
        stop.miniature.scale.setScalar(0.001 + 0.999 * emerge)
        stop.miniature.position.y = 0.08 * Math.sin(emerge * Math.PI)
        stop.miniature.rotation.y = -0.9 * laneAt(station.x) * (1 - emerge) + Math.sin(time * 0.48) * 0.044
        stop.animate(time)
      }
      // Reuse the opening set, including its animated displays and spill.
      // Slide the chair back as he stands and clear the path ahead.
      const coding = v >= SEG.peak[0] && v < SEG.walk[0]
      const up = coding ? 1 - smooth(6.51, SEG.walk[0], v) : smooth(LAND - 6, LAND - 3.2, x)
      desk.visible = up > 0.001
      spill.intensity = intensity * up
      if (desk.visible) {
        const push = smooth(STAND_UP, SEG.walk[0], v)
        if (coding) {
          const open = smooth(.5, .82, phase)
          const bounce = .075 * smooth(.69, .82, phase) * (1 - smooth(.82, .98, phase))
          const size = Math.max(.001, open + bounce)
          platform.rotation.y = -Math.PI / 2 - 1.84 * (1 - open)
          platform.scale.set(size, size * (.64 + .36 * open), size)
          platform.position.set(-.1 + .43 * open + .6 * push, .77 * (1 - open) + (up - 1) * 2.12, .23 * open)
        } else {
          platform.rotation.y = 0
          platform.scale.setScalar(1)
          platform.position.set(landingX(x) + .42, depthAt(x) - depthAt(LAND) + (up - 1) * 2.12, -1.25)
        }
        set.update(time, coding, push + back)
      }
    },
  }
}
