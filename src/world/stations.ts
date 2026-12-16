import * as THREE from 'three'
import { tramAt } from './play'
import { brass, group, ice, ink, lamp, mint, Model, paint, panel, slate, steel } from './model'

// Local +Z points towards the audience. All devices share a low, machined base.
export function plinth(parent: THREE.Group, accent: string) {
  const m = new Model()
  m.cylinder(ink, 1.13, 0.13, [0, 0.065, 0], 1.16)
  m.cylinder(slate, 1.16, 0.072, [0, 0.153, 0], 1.1)
  m.ring(accent, 1.146, 0.012, [0, 0.135, 0], undefined, 1.3)
  m.cylinder(ink, 1.08, 0.012, [0, 0.19, 0])
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18
    m.box(i % 3 ? steel : accent, [0.012, 0.006, i % 3 ? 0.04 : 0.08],
      [Math.sin(a), 0.199, Math.cos(a)], 0, [0, a, 0])
  }
  m.finish(parent)
  return group(parent, 0, 0.2)
}

export function milan(parent: THREE.Group, tram: THREE.Group) {
  const base = plinth(parent, ice)
  const m = new Model()
  // A glazed stack of data drums.
  const signals: ReturnType<typeof lamp>[] = []
  for (let i = 0; i < 3; i++) {
    const y = 0.3 + i * 0.31
    m.cylinder(steel, 0.61, 0.28, [0, y, -0.21])
    m.cylinder(slate, 0.622, 0.21, [0, y, -0.21])
    m.ring(ice, 0.613, 0.014, [0, y + 0.128, -0.21], undefined, 1.15)
    for (let j = 0; j < 5; j++) {
      const a = 0.11 * j - 0.63
      signals.push(lamp(base, j === 0 ? mint : ice, 0.019, [0.627 * Math.sin(a), y + 0.025, -0.21 + 0.627 * Math.cos(a)]))
    }
    for (let j = 0; j < 9; j++) {
      const a = 0.085 * j + 0.07
      m.box(ink, [0.022, 0.125, 0.025], [0.62 * Math.sin(a), y, -0.21 + 0.62 * Math.cos(a)], 0, [0, a, 0])
    }
  }
  m.cylinder(ink, 0.65, 0.16, [0, 0.08, -0.21])
  m.cylinder(ink, 0.54, 0.035, [0, 1.075, -0.21])
  for (const r of [0.31, 0.43]) m.ring(ice, r, 0.01, [0, 1.098, -0.21], undefined, 1.6)
  // Narrow-gauge rails across the front of the plinth.
  for (const z of [0.505, 0.775]) m.bar(steel, [-0.91, 0.035, z], [0.91, 0.035, z], 0.017)
  for (let i = -6; i <= 6; i++) m.box(slate, [0.055, 0.038, 0.34], [i * 0.14, 0.016, 0.644])
  m.finish(base)
  base.add(tram)
  // Varnished panelling below the window line, cast-iron sills and a
  // rollsign. The opening at the left stays clear of the sliding door.
  for (let i = 0; i < 17; i++) {
    m.box(i % 3 ? '#965029' : '#804023', [0.043, 0.126, 0.009], [-0.419 + i * 0.048, 0.178, 0.19])
  }
  for (const y of [0.107, 0.248, 0.484]) m.box('#30343b', [1.136, 0.022, 0.016], [0, y, 0.194])
  m.box(brass, [1.13, 0.007, 0.019], [0, 0.263, 0.194])
  m.box(ink, [0.62, 0.126, 0.052], [0, 0.554, 0.144], 0.013)
  m.finish(tram)
  const destination = paint(512, 96, g => {
    g.fillStyle = '#171a19'
    g.fillRect(0, 0, 512, 96)
    g.font = 'bold 82px monospace'
    g.textAlign = 'center'
    g.fillStyle = '#ffe5ae'
    g.fillText('1  MILANO', 256, 78)
  })
  panel(tram, destination, 0.594, 0.108, [0, 0.554, 0.173])
  return (t: number) => {
    const { position, pitch } = tramAt(t)
    tram.position.set(position * 0.194, 0.052, 0.64)
    tram.rotation.z = pitch * 0.012
    signals.forEach((s, i) => s.scale.setScalar(0.65 + 0.55 * Math.cos(i * 0.8 - t * 5)))
  }
}

// Connected street lighting, with a pulse travelling from hub to buildings.
export function smartCity(parent: THREE.Group, pole: THREE.Group) {
  const base = plinth(parent, mint)
  base.add(pole)
  pole.position.set(-0.3, 0, 0.16)
  pole.scale.set(0.7, 0.51, 0.7)
  const m = new Model()
  const nodes = [[0.35, -0.66, 1.17], [0.7, -0.15, 0.74], [0.47, 0.41, 0.42], [-0.62, -0.51, 0.57]]
  const lights = nodes.map(([x, z, h]) => {
    m.box(slate, [0.35, h, 0.34], [x, h / 2, z], 0.025)
    m.box(steel, [0.31, 0.026, 0.3], [x, h, z])
    for (let j = 0; j < h - 0.1; j += 0.135) {
      m.box(ink, [0.36, 0.072, 0.35], [x, j + 0.08, z])
      for (let i = 0; i < 3; i++)
        m.box(ice, [0.048, 0.037, 0.012], [x + 0.095 * (i - 1), j + 0.08, z + 0.176], 0, undefined, 0.8)
    }
    m.bar(mint, [-0.3, 0.018, 0.16], [x, 0.018, z], 0.012, 1.2)
    return lamp(base, mint, 0.034, [x, h + 0.045, z])
  })
  m.finish(base)
  const rings = [0, 1, 2].map(() => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 48),
      new THREE.MeshBasicMaterial({ color: mint, transparent: true, depthWrite: false }))
    ring.rotation.x = Math.PI / 2
    ring.position.set(-0.3, 1.87, 0.16)
    base.add(ring)
    return ring
  })
  return (t: number) => {
    pole.rotation.y = 1.04 + Math.sin(t * 0.83) * 0.38
    lights.forEach((light, i) => light.scale.setScalar(1 + 0.5 * Math.sin(t * 4 - i)))
    rings.forEach((ring, i) => {
      const k = (t / 2 + i / 3) % 1
      ring.scale.setScalar(0.09 + 0.86 * k)
      ring.material.opacity = (1 - k) * 0.82
    })
  }
}
