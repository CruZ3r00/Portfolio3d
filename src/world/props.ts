import * as THREE from 'three'
import { MONITOR_X, PORTAL, STATIONS, X_NOW, floorAt, smooth } from './direct'
import { SIT_BACK } from './avatar'
import { createScreen } from './crt'
import { Model, brass, group, ink, slate } from './model'
import { milan, relay, university, work } from './stations'
import { studio } from './studio'
import type { Play } from './play'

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
  const owned = new Set<THREE.Material | THREE.BufferGeometry | THREE.Texture>()
  root.traverse(o => {
    const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
    if (!mesh.isMesh || borrowed.has(mesh.material)) return
    if (!borrowed.has(mesh.geometry)) owned.add(mesh.geometry)
    owned.add(mesh.material)
    if (mesh.material.map) owned.add(mesh.material.map)
  })
  return () => owned.forEach(resource => resource.dispose())
}

export function createStations(padSrc: THREE.Object3D, tvSrc: THREE.Object3D, chairSrc: THREE.Object3D) {
  const root = new THREE.Group()
  const kid = group(root)
  const mat = new Model()
  mat.box('#593c31', [2.4, 0.02, 1.8], [0.4, 0.005, -0.15], 0.009)
  for (const s of [-1, 1]) {
    for (const d of [0.025, 0.05, 0.102]) {
      mat.box(d === 0.05 ? brass : '#94633e', [2.4 - 2 * d, 0.001, 0.009], [0.4, 0.0154, -0.15 + s * (0.9 - d)])
      mat.box(d === 0.05 ? brass : '#94633e', [0.009, 0.001, 1.8 - 2 * d], [0.4 + s * (1.2 - d), 0.0154, -0.15])
    }
  }
  mat.finish(kid)
  const seat = model(chairSrc)
  seat.position.x = -SIT_BACK - 0.1
  seat.rotation.y = Math.PI / 2
  const tv = model(tvSrc)
  const screen = createScreen(tv)
  tv.position.set(MONITOR_X, 0, -0.3)
  tv.rotation.y = -0.9273
  kid.add(seat, tv)

  const builders = [relay, university, milan, work]
  const stops = Object.values(STATIONS).map((x, i) => {
    const stage = group(root, x + 1.61, 0, -2.16)
    const height = floorAt(x)
    const support = new Model()
    support.cylinder(ink, 0.97, height + 0.18, [0, -(height + 0.18) / 2, 0], 1.09)
    support.ring(slate, 1.025, 0.027, [0, -0.075, 0])
    support.finish(stage)
    const miniature = group(stage)
    const animate = builders[i](miniature, padSrc)
    return { stage, miniature, height, x, animate }
  })
  const desk = group(root, X_NOW + 0.42, 0, -1.25)
  mat.box(ink, [2.62, 0.18, 0.69], [0, -0.09, -0.38], 0.033)
  mat.finish(desk)
  const updateStudio = studio(desk, padSrc)
  const release = disposal(root, [padSrc, tvSrc, chairSrc])
  return {
    root,
    dispose() {
      screen.dispose()
      release()
    },
    update(wave: number, time: number, play: Play, sit: number, x: number, v: number, gl: THREE.WebGLRenderer) {
      // Clear the walking lane before the first step, also when scrubbing backwards.
      const leave = smooth(5.6, 6.21, v)
      kid.visible = v >= PORTAL.cut && leave < 1
      if (kid.visible) {
        kid.position.set(0, -1.28 * leave, -0.62 * leave)
        screen.update(play, sit, play.reading, time, gl)
      } else screen.pause()
      for (const stop of stops) {
        const rise = smooth(stop.x - 3, stop.x + 0.7, wave)
        const focus = 1 - smooth(1.35, 4.4, Math.abs(x - stop.x))
        const reveal = rise * focus
        stop.stage.visible = reveal > 0.001
        if (!stop.stage.visible) continue
        stop.stage.position.y = stop.height - (1 - smooth(0, 0.6, reveal)) * (0.18 + stop.height)
        stop.miniature.scale.setScalar(reveal)
        stop.miniature.rotation.y = -0.45 * (1 - focus)
        stop.animate(time)
      }
      const up = smooth(X_NOW - 5, X_NOW - 1, x)
      desk.visible = up > 0.001
      if (desk.visible) {
        desk.position.y = (up - 1) * 2.12
        updateStudio(time)
      }
    },
  }
}
