import * as THREE from 'three'
import { smooth } from './direct'
import { Model, amber, brass, group, ice, ink, lamp, mint, porcelain, slate, steel } from './model'
import type { Play } from './play'

// A cartridge console on the rug. Wire, ports and status lights face the
// viewer, with the lead looping back to the rear of the CRT.
export function consoleBox(parent: THREE.Group) {
  const box = group(parent, 0.53, 0.017, 0.325)
  box.rotation.y = -0.46
  const m = new Model()
  m.box(ink, [0.334, 0.04, 0.25], [0, 0.025, 0], 0.014)
  m.box('#d8cbb1', [0.366, 0.072, 0.26], [0, 0.064, 0], 0.016)
  m.box(slate, [0.195, 0.012, 0.06], [0, 0.099, -0.036], 0.005)
  m.box(ink, [0.171, 0.018, 0.033], [0, 0.103, -0.036], 0.006)
  m.box('#456574', [0.151, 0.122, 0.023], [0, 0.145, -0.036], 0.006)
  m.box('#15364c', [0.11, 0.076, 0.004], [0, 0.158, -0.023])
  for (let i = 0; i < 5; i++) {
    const h = [2, 4, 3, 5, 2][i] * 0.01
    m.box(i % 2 ? amber : mint, [0.014, h, 0.002], [0.018 * (i - 2), 0.126 + h / 2, -0.02])
  }
  for (const s of [-1, 1]) {
    m.box(ink, [0.084, 0.029, 0.012], [s * 0.057, 0.058, 0.129], 0.004)
    for (let j = 0; j < 5; j++) {
      m.box(brass, [0.005, 0.009, 0.004], [s * 0.057 + 0.012 * (j - 2), 0.058, 0.135])
    }
    for (let i = 0; i < 9; i++) m.box(slate, [0.036, 0.002, 0.004], [s * 0.136, 0.101, i * 0.012 - 0.09])
  }
  m.box('#d44f31', [0.059, 0.012, 0.038], [-0.109, 0.106, 0.064], 0.004)
  m.box(steel, [0.043, 0.014, 0.038], [-0.037, 0.107, 0.064], 0.004)
  m.finish(box)
  const diode = lamp(box, amber, 0.009, [0.135, 0.058, 0.13])
  m.cord(ink, [[0.66, 0.067, 0.33], [0.81, 0.026, 0.345], [0.95, 0.026, 0.23],
    [1.12, 0.026, 0.06], [1.14, 0.026, -0.12], [1, 0.27, -0.38]], 0.01)
  // Woven border and corner motifs.
  for (const x of [-0.62, 1.42]) for (const z of [-0.87, 0.57]) {
    m.box(brass, [0.086, 0.001, 0.086], [x, 0.016, z], 0, [0, Math.PI / 4, 0])
    m.box('#5a3b32', [0.052, 0.001, 0.052], [x, 0.017, z], 0, [0, Math.PI / 4, 0])
  }
  for (let i = 0; i < 41; i++) {
    m.box(i % 3 ? '#986546' : '#e3b478', [0.017, 0.002, 0.029], [-0.65 + i * 0.052, 0.016, 0.673])
  }
  m.finish(parent)
  return (play: Play) => diode.material.color.set(amber).multiplyScalar(1.25 + play.press * 4 + play.glint * 2)
}

// Release luminous voxels from the screen, split into the two rails and
// hand the light off to the deck. Each position is a function of scroll.
export function buildTrail(parent: THREE.Group) {
  const count = 124
  const pixels = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), count)
  const pose = new THREE.Object3D()
  const color = new THREE.Color()
  const curves = [-1, 1].map(side => new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.58, 0.42, -0.14), new THREE.Vector3(0.77, 1.16, side * 0.52),
    new THREE.Vector3(1.35, 1.38, side * 1.07), new THREE.Vector3(2.42, 0.55, side * 1.2),
    new THREE.Vector3(4.05, 0.04, side * 1.19), new THREE.Vector3(8.42, 0.03, side * 1.19),
  ]))
  pixels.frustumCulled = false
  pixels.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  for (let i = 0; i < count; i++) {
    pixels.setColorAt(i, color.set([amber, porcelain, ice, mint, brass][i % 5]).multiplyScalar(1.6))
  }
  parent.add(pixels)
  return (v: number, time: number) => {
    pixels.visible = v > 5.04 && v < 6.32
    if (!pixels.visible) return
    for (let i = 0; i < count; i++) {
      const t = smooth(5.04, 5.81, v - 0.51 * i / count)
      const k = Math.sin(t * Math.PI)
      const theta = time * 1.72 + i * 2.4
      const spread = k * (0.046 + 0.143 * (i % 7) / 7)
      curves[i % 2].getPoint(t, pose.position)
      pose.position.y += spread * Math.cos(theta) - 0.5 * (1 - t) * smooth(5.55, 6, v)
      pose.position.z += spread * Math.sin(theta)
      pose.rotation.set(theta, t * 5 + i, -theta * 0.5)
      pose.scale.setScalar(k * (0.019 + 0.033 * (i % 3) / 2))
      pose.updateMatrix()
      pixels.setMatrixAt(i, pose.matrix)
    }
    pixels.instanceMatrix.needsUpdate = true
  }
}

// A perforated tower with two independent multi-blade impellers.
// The desk computer, built by tools/pc/build_pc.py: glass side to the room, front to the chair.
// The fans have their own nodes, turned about glTF z (front, rear) and y (radiator).
export function computer(parent: THREE.Group, src: THREE.Object3D) {
  const pc = src.clone(true)
  pc.position.set(-0.75, 0, 0.03)
  pc.rotation.y = 1.05
  pc.scale.setScalar(1.1)
  // The RGB spill inside the case, the only light the board gets under the desk.
  const spill = new THREE.PointLight('#a9b8ff', 0.05, 0.75, 1)
  spill.position.set(-0.04, 0.33, 0)
  pc.add(spill)
  pc.traverse(o => {
    const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
    if (mesh.isMesh) {
      mesh.receiveShadow = true
      mesh.castShadow = !mesh.material.transparent
    }
  })
  const fans = ['Front_Fan_1', 'Front_Fan_2', 'Front_Fan_3', 'Rear_Fan', 'Rad_Fan_1', 'Rad_Fan_2'].map(name => pc.getObjectByName(name)!)
  for (const fan of fans) fan.traverse(o => { o.castShadow = false })
  parent.add(pc)
  return (time: number) => fans.forEach((fan, i) => { fan.rotation[i < 4 ? 'z' : 'y'] = time * (i < 4 ? -3.4 : 2.9) - i })
}
