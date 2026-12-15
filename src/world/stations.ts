import * as THREE from 'three'
import { padModel } from './avatar'
import { smooth, type V3 } from './direct'
import { selectionAt, serviceAt, tramAt } from './play'
import { amber, brass, group, ice, ink, lamp, mint, Model, paint, panel, porcelain, slate, steel } from './model'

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

export function relay(parent: THREE.Group) {
  const base = plinth(parent, amber)
  const mast = group(base, -0.12, 0, -0.05)
  mast.rotation.y = -0.28
  const m = new Model()
  const width = (n: number) => 0.43 - 0.058 * n
  for (let i = 0; i < 6; i++) {
    const a = width(i)
    const b = width(i + 1)
    const y = 0.37 * i
    const metal = i === 4 || i === 1 ? '#c35635' : '#c3cdd5'
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const start: V3 = [x * a, y, z * a]
      m.bar(metal, start, [x * b, y + 0.37, z * b], 0.026)
      m.bar(steel, start, [x * b, y + 0.37, -z * b], 0.012)
      m.bar(steel, start, [-x * b, y + 0.37, z * b], 0.012)
      m.cylinder(slate, 0.038, 0.04, start)
      if (!i) m.box(steel, [0.18, 0.1, 0.18], start, 0.022)
    }
    m.box(metal, [a * 2 + 0.07, 0.035, a * 2 + 0.07], [0, y, 0], 0.009)
  }
  m.cylinder(slate, 0.18, 0.08, [0, 2.24, 0])
  m.cylinder(porcelain, 0.025, 0.42, [0, 2.46, 0])
  for (const side of [-1, 1]) {
    m.bar(steel, [0, 1.92, 0], [side * 0.37, 1.92, 0], 0.023)
    m.box(porcelain, [0.13, 0.58, 0.1], [side * 0.37, 1.99, 0], 0.033, [0, side * 0.35, 0])
    m.cord(ink, [[side * 0.37, 1.71, 0], [side * 0.31, 1.6, 0], [0, 1.68, 0]], 0.014)
    m.bar(steel, [side * 0.078, 0, 0.48], [side * 0.078, 1.56, 0.244], 0.011)
  }
  for (let i = 0; i <= 15; i++) m.bar(steel, [-0.078, i * 0.1, 0.48 - i * 0.015], [0.078, i * 0.1, 0.48 - i * 0.015], 0.008)
  m.box(slate, [0.45, 0.57, 0.46], [0.64, 0.285, 0.21], 0.025)
  m.box('#84929a', [0.385, 0.51, 0.02], [0.64, 0.285, 0.45], 0.01)
  for (let i = 0; i < 7; i++) m.box(ink, [0.22, 0.013, 0.014], [0.64, 0.12 + i * 0.033, 0.463])
  m.cord(brass, [[0.66, 0.46, 0.22], [0.64, 0.78, 0.23], [0.39, 0.98, 0.18], [0.35, 1.2, 0.12]], 0.017)
  m.bar(slate, [0, 1.23, 0], [0.51, 1.23, 0.26], 0.058)
  m.finish(mast)
  // Concave reflector with feed horn, struts and a tracking azimuth joint.
  const dish = group(mast, 0.52, 1.24, 0.28)
  const profile = Array.from({ length: 14 }, (_, i) => new THREE.Vector2(i * 0.03, i * i * 0.00094))
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), new THREE.MeshStandardMaterial({ color: '#e4e6d9', side: THREE.DoubleSide }))
  bowl.rotation.x = Math.PI / 2
  dish.add(bowl)
  m.ring(steel, 0.39, 0.016, [0, 0, 0.16], [0, 0, 0])
  for (let i = 0; i < 3; i++) {
    const a = 2 * Math.PI * i / 3
    m.bar(slate, [0.36 * Math.cos(a), 0.36 * Math.sin(a), 0.14], [0, 0, 0.43], 0.01)
  }
  m.cylinder(brass, 0.055, 0.12, [0, 0, 0.42], 0.043, [Math.PI / 2, 0, 0])
  m.finish(dish)
  const beacon = lamp(mast, '#ff6644', 0.067, [0, 2.68, 0])
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.69, 0.54, 0.3), new THREE.Vector3(0.52, 0.84, 0.22),
    new THREE.Vector3(0.29, 1.04, 0.19), new THREE.Vector3(0.14, 1.55, 0.14),
    new THREE.Vector3(0.058, 2.17, 0.058), new THREE.Vector3(0, 2.68, 0),
  ])
  mast.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 28, 0.012, 6), new THREE.MeshStandardMaterial({ color: ink })))
  const packets = [0, 1, 2].map(() => lamp(mast, amber, 0.03, [0, 0, 0]))
  const horn = lamp(dish, ice, 0.032, [0, 0, 0.485])
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    m.oval(slate, [0.013, 0.013, 0.013], [0.389 * Math.cos(a), 0.389 * Math.sin(a), 0.17])
  }
  m.finish(dish)
  const link = lamp(mast, amber, 0.028, [0.74, 0.45, 0.472])
  const waves = [0, 1, 2].map(() => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 6, 64),
      new THREE.MeshBasicMaterial({ color: amber, transparent: true, depthWrite: false }))
    ring.rotation.x = Math.PI / 2
    ring.position.y = 2.68
    mast.add(ring)
    return ring
  })
  return (t: number) => {
    dish.rotation.set(-0.33 + 0.1 * Math.sin(t * 0.8), 0.35 + Math.sin(t * 0.65) * 0.62, 0, 'YXZ')
    const signal = Math.max(0, Math.cos(t * Math.PI)) ** 6
    packets.forEach((packet, i) => {
      const k = (t / 2 + 0.1 - i * 0.05) % 1
      cable.getPointAt(smooth(0.26, 1, k), packet.position)
      packet.scale.setScalar((1.1 - 0.21 * i) * smooth(0.22, 0.28, k))
      packet.material.color.set(amber).multiplyScalar(2.4 - i * 0.6)
    })
    horn.material.color.set(ice).multiplyScalar(0.75 + 2.3 * signal)
    beacon.material.color.set('#ff6644').multiplyScalar(0.65 + 3 * signal)
    link.material.color.set(amber).multiplyScalar(1 + 2 * signal)
    waves.forEach((ring, i) => {
      const k = (t / 2 + i / 3) % 1
      ring.scale.setScalar(0.07 + 0.87 * k)
      ring.material.opacity = (1 - k) * 0.82
    })
  }
}

// Original double-ended Italian suits, printed on rounded ivory stock.
function cardFace(suit: number) {
  return paint(192, 304, g => {
    const color = ['#b1731a', '#b53831', '#344584', '#17705a'][suit]
    g.beginPath()
    g.roundRect(1, 1, 190, 302, 15)
    g.fillStyle = '#fff5d8'
    g.fill()
    g.strokeStyle = '#c99f59'
    g.lineWidth = 3
    g.stroke()
    g.strokeRect(12, 12, 168, 280)
    g.strokeRect(17, 17, 158, 270)
    g.translate(96, 152)
    for (let i = 0; i < 2; i++) {
      g.rotate(Math.PI)
      g.fillStyle = color
      g.font = 'bold 38px Georgia'
      g.fillText('A', -69, -92)
      g.fillRect(-28, -105, 76, 3)
      g.fillRect(-28, -99, 48, 2)
    }
    g.strokeStyle = color
    g.lineWidth = 8
    if (suit === 0) {
      for (const r of [51, 35, 15]) {
        g.beginPath()
        g.arc(0, 0, r, 0, Math.PI * 2)
        g.stroke()
      }
    } else if (suit === 1) {
      g.beginPath()
      g.moveTo(-50, -54)
      g.lineTo(50, -54)
      g.bezierCurveTo(47, 42, -47, 42, -50, -54)
      g.fill()
      g.fillRect(-7, 7, 14, 53)
      g.fillRect(-39, 55, 78, 12)
      g.fillStyle = '#e6b24e'
      g.fillRect(-43, -37, 86, 8)
    } else {
      g.rotate(suit === 2 ? 0.42 : -0.42)
      g.fillRect(-11, -80, 22, 160)
      g.fillRect(-43, 26, 86, 11)
      g.fillStyle = '#e3b258'
      g.fillRect(-4, -78, 8, 102)
      g.fillRect(-16, 68, 32, 12)
    }
  })
}

export function university(parent: THREE.Group) {
  const base = plinth(parent, mint)
  const table = new Model()
  table.cylinder(slate, 0.42, 0.12, [0, 0.06, 0], 0.28)
  table.cylinder(brass, 0.13, 0.45, [0, 0.3, 0])
  table.cylinder('#693f33', 0.91, 0.14, [0, 0.56, 0], 0.96)
  table.cylinder('#136353', 0.905, 0.024, [0, 0.638, 0])
  table.ring(brass, 0.935, 0.02, [0, 0.626, 0])
  table.ring('#c69e68', 0.76, 0.007, [0, 0.654, 0])
  for (let i = 0; i < 8; i++) table.box(i % 2 ? porcelain : '#a05839', [0.28, 0.014, 0.41], [0.48, 0.66 + 0.014 * i, 0.27], 0.006, [0, 0.3, 0])
  // Inlaid scoring pegs around the felt, leaving the middle free to deal.
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI / 14
    table.cylinder(i % 7 ? brass : porcelain, 0.017, 0.006, [0.835 * Math.sin(a), 0.655, 0.835 * Math.cos(a)])
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j <= i + 1; j++) {
      const point: V3 = [-0.59 + i * 0.154, 0.665 + j * 0.024, 0.22 - 0.115 * i]
      table.cylinder(['#a83932', '#388596', brass][i], 0.073, 0.022, point)
      table.cylinder(porcelain, 0.058, 0.004, [point[0], point[1] + 0.012, point[2]])
    }
  }
  const apex: V3 = [0, 2.49, -0.16]
  const paths: THREE.CatmullRomCurve3[] = []
  const faces = [0, 1, 2, 3].map(cardFace)
  const cards: { card: THREE.Group; x: number; print: ReturnType<typeof panel> }[] = []
  for (const side of [-1, 1]) {
    const joint: V3 = [side * 0.56, 2.05, -0.15]
    table.bar(steel, apex, joint, 0.013)
    table.oval(brass, [0.07, 0.07, 0.07], joint)
    for (const dir of [-1, 1]) {
      const x = side * 0.56 + dir * 0.28
      const end: V3 = [x, 1.78, 0.04]
      table.bar(steel, joint, end, 0.013)
      paths.push(new THREE.CatmullRomCurve3([apex, joint, end].map(v => new THREE.Vector3(...v))))
      const card = group(base, x, 1.43, 0.08)
      const print = panel(card, faces[cards.length], 0.46, 0.72, [0, 0, 0.014])
      const stock = new Model()
      stock.box('#e6c691', [0.45, 0.71, 0.025], [0, 0, 0], 0.012)
      stock.box('#59383a', [0.4, 0.65, 0.012], [0, 0, -0.018], 0.006)
      for (let j = 0; j < 3; j++) {
        const w = 0.244 - j * 0.061
        stock.box(j % 2 ? ink : brass, [w, w, 0.002], [0, 0, -0.025 - j * 0.002], 0, [0, 0, Math.PI / 4])
      }
      stock.finish(card)
      cards.push({ card, x, print })
    }
  }
  table.finish(base)
  lamp(base, mint, 0.093, apex)
  const packet = lamp(base, mint, 0.052, apex)
  packet.material.color.multiplyScalar(2.4)
  const played = group(base)
  const winning = panel(played, faces[1], 0.29, 0.46, [0, 0, 0])
  return (t: number) => {
    const { phase, pick, score, deal } = selectionAt(t)
    packet.position.copy(paths[pick].getPointAt(smooth(0, 0.39, phase)))
    packet.scale.setScalar(1 - score)
    for (const [i, { card, x, print }] of cards.entries()) {
      const k = i === pick ? score : 0
      card.position.set(x, 1.42 + Math.sin(i + t * 1.45) * 0.03 + k * 0.06, 0.08 + k * 0.33)
      const turn = i === pick ? smooth(0.22, 0.57, phase) : 0
      card.rotation.set(-0.08 - k * 0.08, -x * 0.33 + turn * 2 * Math.PI, -x * 0.18 + 0.09 * k)
      print.material.color.setScalar(0.77 + k * 0.56)
    }
    winning.material.map = faces[pick]
    played.position.set(0.48 - 0.67 * deal, 0.8 - 0.14 * deal + Math.sin(deal * Math.PI) * 0.22, 0.27 + deal * 0.15)
    played.rotation.set(-Math.PI / 2 + Math.sin(deal * Math.PI) * 0.44, 0, 0.6 - deal * 0.9)
    played.scale.setScalar(smooth(0.3, 0.5, phase) * (1 - smooth(0.9, 1, phase)))
  }
}

export function milan(parent: THREE.Group, padSrc: THREE.Object3D) {
  const base = plinth(parent, ice)
  const m = new Model()
  // A glazed stack of data drums and a magnetic cradle for the physical pad.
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
  for (const z of [0.555, 0.73]) m.bar(steel, [-0.91, 0.035, z], [0.91, 0.035, z], 0.017)
  for (let i = -6; i <= 6; i++) m.box(slate, [0.055, 0.038, 0.34], [i * 0.14, 0.016, 0.644])
  m.finish(base)
  const { object, led } = padModel(padSrc)
  object.scale.setScalar(10.3)
  base.add(object)

  const tram = group(base, 0, 0, 0.64)
  const doors: THREE.Group[] = []
  m.box(ink, [1.32, 0.095, 0.35], [0, 0.157, 0], 0.025)
  m.box('#efa432', [1.4, 0.36, 0.38], [0, 0.36, 0], 0.035)
  m.box('#ffe2a5', [1.402, 0.223, 0.382], [0, 0.437, 0], 0.027)
  m.box('#4e5e62', [1.438, 0.065, 0.406], [0, 0.581, 0], 0.03)
  for (const s of [-1, 1]) {
    m.box('#16354c', [0.018, 0.163, 0.3], [0.703 * s, 0.438, 0], 0.007)
    m.box(brass, [0.02, 0.166, 0.012], [s * 0.707, 0.438, 0])
    m.box(ink, [0.065, 0.045, 0.35], [s * 0.702, 0.176, 0], 0.012)
    m.box(ink, [0.146, 0.326, 0.018], [s * 0.568, 0.362, 0.206])
    for (const half of [-1, 1]) {
      const door = group(tram, s * 0.568, 0.36, 0.224)
      const panel = new Model()
      panel.box('#ba5426', [0.07, 0.316, 0.015], [0, 0, 0], 0.006)
      panel.box('#244055', [0.047, 0.142, 0.009], [0, 0.064, 0.009])
      panel.box(brass, [0.009, 0.146, 0.009], [-half * 0.025, -0.076, 0.014])
      panel.finish(door)
      doors.push(door)
    }
    m.box(steel, [0.185, 0.022, 0.065], [s * 0.568, 0.191, 0.215])
    for (let j = 0; j < 5; j++) {
      m.box(slate, [0.015, 0.017, 0.245], [s * (0.25 + 0.05 * j), 0.623, 0])
    }
    for (let i = -4; i <= 4; i++) {
      m.box('#143651', [0.116, 0.162, 0.017], [i * 0.144, 0.438, 0.194 * s], 0.008)
      m.box('#33526a', [0.026, 0.118, 0.004], [i * 0.144, 0.429, 0.204 * s], 0, [0, 0, -0.37])
      m.box('#ffe5a0', [0.101, 0.019, 0.01], [i * 0.144, 0.497, 0.204 * s], 0, undefined, 1)
    }
    m.box('#833d24', [1.37, 0.028, 0.01], [0, 0.29, 0.192 * s])
    for (const x of [-0.5, -0.36, 0.36, 0.5]) m.cylinder(ink, 0.068, 0.05, [x, 0.114, s * 0.1], 0.068, [Math.PI / 2, 0, 0])
    for (const z of [-0.11, 0.11]) m.cylinder('#ffe597', 0.036, 0.025, [s * 0.7, 0.26, z], 0.036, [0, 0, Math.PI / 2], 1.6)
    m.bar(slate, [0, 0.62, 0], [s * 0.13, 0.72, 0], 0.012)
    m.bar(slate, [s * 0.13, 0.72, 0], [0, 0.82, 0], 0.012)
  }
  m.bar(ink, [-0.1, 0.82, 0], [0.1, 0.82, 0], 0.013)
  m.box(ink, [0.505, 0.096, 0.036], [0, 0.57, 0.194], 0.012)
  const destination = paint(256, 46, g => {
    g.fillStyle = '#ffdb8a'
    g.font = 'bold 36px monospace'
    g.textAlign = 'center'
    g.fillText('1  MILANO', 128, 35)
  })
  panel(tram, destination, 0.479, 0.086, [0, 0.57, 0.214])
  const wheels = [-0.5, -0.36, 0.36, 0.5].map(x => {
    const axle = group(tram, x, 0.114, 0.15)
    const rim = new Model()
    rim.ring(steel, 0.046, 0.007, [0, 0, 0], [0, 0, 0])
    rim.box(slate, [0.089, 0.014, 0.008], [0, 0, 0])
    rim.oval(brass, [0.015, 0.015, 0.01], [0, 0, 0.008])
    rim.finish(axle)
    return axle
  })
  m.finish(tram)
  return (t: number) => {
    const { position, door, pitch } = tramAt(t)
    tram.position.x = position * 0.227
    doors.forEach((leaf, i) => {
      leaf.position.x = (i < 2 ? -0.568 : 0.568) + (i % 2 ? 1 : -1) * (0.035 + 0.046 * door)
    })
    for (const axle of wheels) axle.rotation.z = -tram.position.x / 0.068
    tram.rotation.z = pitch * 0.012
    object.position.set(0, 1.88 + 0.105 * Math.sin(t * 1.6), -0.23)
    object.rotation.set(1.11 + 0.18 * Math.cos(t * 1.1), -0.14 + 0.52 * Math.sin(t * 0.8), 0.13 * Math.cos(t * 1.6), 'YXZ')
    led.emissiveIntensity = 2.8 + 1.4 * Math.sin(t * 2.7)
    signals.forEach((s, i) => s.scale.setScalar(0.65 + 0.55 * Math.cos(i * 0.8 - t * 5)))
  }
}

export function work(parent: THREE.Group) {
  const base = plinth(parent, mint)
  const m = new Model()
  // Smart pole with camera gimbal, access hatch and a cantilevered light.
  const pole = group(base, -0.68, 0, -0.33)
  m.cylinder(slate, 0.19, 0.19, [0, 0.095, 0], 0.147)
  m.cylinder(steel, 0.101, 2.14, [0, 1.18, 0], 0.071)
  for (const y of [0.21, 0.85, 1.48, 2.11]) m.cylinder(ink, 0.113, 0.064, [0, y, 0])
  m.box(ink, [0.106, 0.4, 0.048], [0, 0.55, 0.089], 0.018)
  m.box(slate, [0.7, 0.106, 0.18], [0.236, 2.24, 0], 0.044)
  m.box('#ffdc96', [0.38, 0.036, 0.126], [0.33, 2.182, 0], 0.012, undefined, 1.6)
  m.box(porcelain, [0.32, 0.19, 0.33], [0, 1.75, 0.11], 0.05)
  m.ring(mint, 0.119, 0.013, [0, 1.49, 0], undefined, 1.3)
  m.finish(pole)
  const sensor = group(pole, 0, 1.66, 0.139)
  m.oval(ink, [0.137, 0.139, 0.137], [0, 0, 0])
  m.ring(ice, 0.057, 0.01, [0, 0, 0.13], [0, 0, 0], 1.1)
  m.finish(sensor)

  const table = group(base, -0.16, 0, 0.29)
  m.cylinder(slate, 0.32, 0.07, [0, 0.035, 0], 0.27)
  m.cylinder(brass, 0.079, 0.675, [0, 0.4, 0], 0.065)
  m.cylinder('#78462f', 0.575, 0.105, [0, 0.78, 0])
  m.cylinder('#bd8458', 0.57, 0.016, [0, 0.838, 0])
  m.ring(brass, 0.575, 0.012, [0, 0.796, 0])
  m.cylinder(porcelain, 0.27, 0.038, [0, 0.872, 0], 0.346)
  m.ring(brass, 0.32, 0.007, [0, 0.893, 0])
  // Coil individual strands around the centre of the dish under the sauce.
  m.oval('#efb04d', [0.216, 0.067, 0.207], [0, 0.902, 0])
  for (let j = 0; j < 6; j++) {
    const strand: V3[] = []
    for (let i = 0; i <= 12; i++) {
      const a = i * 0.6 + j * 2.4
      const r = 0.214 - j * 0.01 + 0.009 * Math.sin(a * 3 + j)
      strand.push([r * Math.cos(a), 0.904 + 0.012 * j + 0.009 * Math.cos(2 * a + j), r * Math.sin(a)])
    }
    m.cord(j % 2 ? '#f5cb79' : '#f1a738', strand, 0.008)
  }
  m.oval('#db4932', [0.17, 0.037, 0.16], [0, 0.959, 0])
  for (let i = 0; i < 5; i++) {
    const a = 2 * Math.PI * i / 5
    m.oval('#6ea343', [0.07, 0.02, 0.033], [0.1 * Math.cos(a), 0.991, 0.1 * Math.sin(a)], [0, -a, 0])
  }
  for (const x of [-0.414, 0.414]) {
    m.bar(steel, [x, 0.855, -0.16], [x, 0.855, 0.21], 0.012)
    m.box(steel, [0.032, 0.012, 0.16], [x, 0.858, 0.158], 0.006)
  }
  m.oval(steel, [0.045, 0.012, 0.074], [0.414, 0.86, -0.153])
  for (const x of [-0.024, 0, 0.024]) m.bar(steel, [-0.414 + x, 0.858, -0.218], [-0.414 + x, 0.858, -0.127], 0.006)
  m.finish(table)
  const steam = Array.from({ length: 3 }, (_, i) => {
    const path = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, j) =>
      new THREE.Vector3(Math.sin(j * 0.9 + i) * 0.019, j * 0.019, 0)))
    const wisp = new THREE.Mesh(new THREE.TubeGeometry(path, 16, 0.006, 5),
      new THREE.MeshBasicMaterial({ color: '#fff2db', transparent: true, depthWrite: false }))
    table.add(wisp)
    return wisp
  })
  const cover = group(table)
  m.dome(steel, [0.306, 0.249, 0.306], [0, 0, 0])
  m.ring(porcelain, 0.31, 0.016, [0, 0, 0])
  m.cylinder(brass, 0.041, 0.063, [0, 0.268, 0], 0.051)
  m.finish(cover)

  const boxes = group(base, 0.62, 0, -0.21)
  boxes.rotation.y = -0.34
  for (const y of [0.235, 0.71]) {
    m.box('#ba7c47', [0.6, 0.46, 0.63], [0, y, 0], 0.017)
    m.box('#e1b978', [0.105, 0.468, 0.638], [-0.12, y, 0])
    m.box(porcelain, [0.216, 0.14, 0.008], [0.113, y, 0.32])
    for (let i = 0; i < 11; i++) m.box(ink, [i % 3 ? 0.007 : 0.014, 0.077, 0.004], [0.034 + i * 0.016, y, 0.326])
  }
  m.box(ink, [0.55, 0.3, 0.45], [0, 1.094, 0], 0.04)
  m.box(slate, [0.49, 0.04, 0.324], [0, 1.25, 0], 0.012)
  m.box(ink, [0.355, 0.023, 0.066], [0, 1.272, 0.068], 0.01)
  m.box(mint, [0.119, 0.023, 0.012], [0.094, 1.14, 0.225], 0, undefined, 1.2)
  m.finish(boxes)
  const scan = group(boxes, 0.114, 0.71, 0.337)
  m.box(mint, [0.006, 0.104, 0.004], [0, 0, 0], 0, undefined, 2)
  m.finish(scan)
  const status = lamp(boxes, ice, 0.018, [-0.177, 1.14, 0.226])
  const ticket = group(boxes, 0, 1.275, 0.069)
  m.box('#fff2d6', [0.313, 0.522, 0.006], [0, 0.26, 0])
  const print = paint(256, 64, g => {
    g.fillStyle = '#162030'
    g.fillRect(0, 0, 256, 64)
    g.font = 'bold 41px monospace'
    g.fillStyle = '#fff2d6'
    g.fillText('TAV. 04', 33, 47)
  })
  panel(ticket, print, 0.27, 0.067, [0, 0.454, 0.006])
  for (let i = 0; i < 7; i++) m.box(slate, [i % 3 ? 0.196 : 0.123, 0.013, 0.004], [-0.023, 0.071 + i * 0.047, 0.006])
  m.finish(ticket)
  return (t: number) => {
    const { order, serve } = serviceAt(t)
    sensor.rotation.y = 0.36 + Math.sin(t * 1.2) * 0.84
    scan.position.x = 0.114 + 0.085 * Math.sin(t * 5)
    scan.position.y = 0.235 + order * 0.475
    scan.visible = order < 0.08 || order > 0.92
    status.material.color.set(order > 0.95 ? mint : amber).multiplyScalar(1.6 + Math.sin(t * 6))
    const feed = order * 14
    ticket.scale.y = 0.08 + 0.92 * (Math.floor(feed) + smooth(0, 0.7, feed % 1)) / 14
    ticket.rotation.x = 0.16 + 0.065 * Math.sin(t * 5) + 0.12 * serve
    cover.position.set(-0.077 * serve, 0.906 + 0.43 * serve, -0.064 * serve)
    cover.rotation.z = -0.29 * serve - 0.07 * Math.sin(serve * Math.PI)
    steam.forEach((wisp, i) => {
      const u = (t * 0.83 + i / 3) % 1
      wisp.position.set((i - 1) * 0.075 + Math.sin(u * 4) * 0.022, 1.01 + u * 0.17, 0.03)
      wisp.material.opacity = 0.54 * Math.sin(u * Math.PI) * smooth(0.6, 1, serve)
    })
  }
}
