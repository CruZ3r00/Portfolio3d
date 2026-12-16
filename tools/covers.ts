// Models used only to render the archive covers, kept out of the film bundle.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { plinth } from '../src/world/stations'
import { amber, brass, group, ice, ink, lamp, mint, Model, paint, panel, porcelain, slate, steel } from '../src/world/model'
import type { V3 } from '../src/world/direct'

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
  lamp(mast, '#ff6644', 0.067, [0, 2.68, 0])
  dish.rotation.set(-0.4, 0.17, 0)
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
  const faces = [0, 1, 2, 3].map(cardFace)
  let index = 0
  for (const side of [-1, 1]) {
    const joint: V3 = [side * 0.56, 2.05, -0.15]
    table.bar(steel, apex, joint, 0.013)
    table.oval(brass, [0.07, 0.07, 0.07], joint)
    for (const dir of [-1, 1]) {
      const x = side * 0.56 + dir * 0.28
      const end: V3 = [x, 1.78, 0.04]
      table.bar(steel, joint, end, 0.013)
      const card = group(base, x, 1.43, 0.08)
      panel(card, faces[index++], 0.46, 0.72, [0, 0, 0.014])
      const stock = new Model()
      stock.box('#e6c691', [0.45, 0.71, 0.025], [0, 0, 0], 0.012)
      stock.box('#59383a', [0.4, 0.65, 0.012], [0, 0, -0.018], 0.006)
      for (let j = 0; j < 3; j++) {
        const w = 0.244 - j * 0.061
        stock.box(j % 2 ? ink : brass, [w, w, 0.002], [0, 0, -0.025 - j * 0.002], 0, [0, 0, Math.PI / 4])
      }
      stock.finish(card)
      card.rotation.set(-0.12, -0.3*x, -0.16*x)
    }
  }
  table.finish(base)
  lamp(base, mint, 0.093, apex)
}

function restaurant(base: THREE.Group) {
  const m = new Model()
  const table = group(base)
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

  cover.position.set(-0.16, 1.49, -0.19)
  cover.rotation.z = -0.34
  steam.forEach((wisp, i) => wisp.position.set((i - 1) * 0.08, 1.02, 0.03))
}

function logistics(base: THREE.Group) {
  const m = new Model()
  const boxes = group(base)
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
  lamp(boxes, ice, 0.018, [-0.177, 1.14, 0.226])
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
  ticket.rotation.x = 0.26
}

function dental(base: THREE.Group) {
  const shape = new THREE.Shape()
  shape.moveTo(0, .56)
  shape.bezierCurveTo(-.8, .91, -.52, .03, -.42, -.14)
  shape.bezierCurveTo(-.37, -.68, -.15, -.88, -.12, -.46)
  shape.bezierCurveTo(-.08, -.04, .08, -.04, .12, -.46)
  shape.bezierCurveTo(.15, -.88, .37, -.68, .42, -.14)
  shape.bezierCurveTo(.52, .03, .8, .91, 0, .56)
  const tooth = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: .18, bevelSegments: 10, bevelSize: .065, bevelThickness: .14 }),
    new THREE.MeshStandardMaterial({ color: '#fcfdff', roughness: .27 }))
  tooth.position.set(-.04, 1, .2)
  tooth.rotation.set(-.22, -.2, -.22)
  base.add(tooth)
  const m = new Model()
  m.box('#4182bc', [1.32, 1.48, .15], [.2, 1.01, -.4], .065)
  m.box(porcelain, [1.21, 1.04, .08], [.2, .86, -.33], .038)
  for (let i = 0; i < 4; i++) {
    m.ring(steel, .12, .029, [i * .28 - .22, 1.74, -.4], [0, Math.PI/2, 0])
    for (let j = 0; j < 3; j++) m.box(j === 1 && i === 3 ? mint : '#b0cbe0', [.21, .22, .04], [i * .28 - .22, .57 + .29 * j, -.28])
  }
  m.finish(base)
}

// Render once offline. Alpha lets the CSS artwork and the image share a palette.
export async function renderCovers() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(760, 760)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const key = new THREE.DirectionalLight('#fff4e0', 2.45)
  key.position.set(3, 5, 5)
  const rim = new THREE.DirectionalLight('#a9cfff', 3)
  rim.position.set(-4, 3, -3)
  scene.add(key, rim, new THREE.HemisphereLight('#f0f9ff', '#797083', 1.25))
  const pad = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/props/controller.glb')
  const images: Record<string, string> = {}
  function shoot(id: string, model: THREE.Group, size: number, y: number, yaw: number, tilt: number) {
    const s = size / 2
    const cam = new THREE.OrthographicCamera(-s, s, s, -s, .1, 50)
    cam.position.set(0, y + tilt, 6)
    cam.lookAt(0, y, 0)
    model.rotation.y = yaw
    scene.add(model)
    renderer.render(scene, cam)
    images[id] = renderer.domElement.toDataURL('image/webp', .94).split(',')[1]
    scene.remove(model)
  }
  const projects = [
    ['comfortables', restaurant, 2.7, 1.06, -.46, 2.6],
    ['logistics', logistics, 2.68, 1.12, -.34, 1.8],
    ['dental', dental, 2.7, 1.07, -.46, 1.88],
  ] as const
  for (const [id, make, size, y, yaw, tilt] of projects) {
    const root = new THREE.Group()
    const base = plinth(root, id === 'dental' ? ice : mint)
    make(base)
    if (id === 'logistics') {
      base.children[0].position.x = .27
      const extra = base.children[0].clone()
      extra.position.set(-.46, 0, -.18)
      extra.scale.setScalar(.68)
      extra.rotation.y = .3
      base.add(extra)
    }
    shoot(id, root, size, y, yaw, tilt)
  }
  const cards = new THREE.Group()
  university(cards)
  shoot('trionfo', cards, 3.33, 1.24, -.25, 2.3)
  const tower = new THREE.Group()
  relay(tower)
  shoot('diploma', tower, 3.5, 1.32, -.18, 1.65)
  const games = new THREE.Group()
  plinth(games, ice)
  games.add(pad.scene)
  pad.scene.position.y = 1.32
  pad.scene.rotation.set(1.05, -.13, .22)
  pad.scene.scale.setScalar(11)
  shoot('games', games, 2.71, 1.1, -.4, 1.97)
  renderer.dispose()
  return images
}
