import * as THREE from 'three'
import { padModel } from './avatar'
import { toggleLamp } from '../track'
import { hop, shake, type createItems } from './react'
import { computer, taskLamp } from './room'
import { smooth } from './direct'
import { brass, group, ice, ink, mint, Model, paint, panel, porcelain, slate, steel } from './model'

const LONG = 99

// A code pane and its live preview, painted at monitor resolution.
const lines = [
  'const path = new Curve(points)', 'const game = new World()', '', 'function update(dt) {',
  '  player.move(dt)', '  const p = path.at(player.x)', '  camera.follow(p)', '  scene.light(p)',
  '  game.render()', '}', '', 'game.start(update)',
]
/** run: seconds since the program was started */
export function code(g: CanvasRenderingContext2D, t: number, run = LONG) {
  g.fillStyle = '#091525'
  g.fillRect(0, 0, 480, 270)
  g.fillStyle = '#1f3249'
  g.fillRect(0, 0, 480, 26)
  g.fillRect(0, 26, 38, 244)
  for (const [i, c] of ['#ff8368', '#ffc45c', '#8edda6'].entries()) {
    g.fillStyle = c
    g.beginPath()
    g.arc(16 + i * 16, 13, 4, 0, Math.PI * 2)
    g.fill()
  }
  g.font = 'bold 15px monospace'
  g.fillStyle = '#bdcddb'
  g.fillText('world.ts', 94, 18)
  g.fillStyle = mint
  g.fillRect(85, 23, 94, 2)
  const line = (t * 1.6) % lines.length
  g.fillRect(189, 24, 246 * line / lines.length, 2)
  g.fillStyle = '#55d7aa'
  g.fillText('▶', 450, 18)
  const at = Math.floor(t * 1.6) % lines.length
  for (const [i, line] of lines.entries()) {
    const y = 44 + i * 19
    if (i === at) {
      g.fillStyle = '#243e57'
      g.fillRect(38, y - 15, 442, 19)
    }
    g.fillStyle = '#637991'
    g.fillText(String(i + 1).padStart(2), 9, y)
    const color = [mint, '#81ceff', '#df93ff', '#ffbf6a'][i % 4]
    g.fillStyle = color
    const chars = i === at ? Math.ceil(line.length * ((t * 1.6) % 1)) : line.length
    g.fillText(line.slice(0, chars), 50, y)
    if (i === at && (t * 3) % 1 < 0.76) g.fillRect(51 + chars * 9, y - 13, 3, 16)
    if (chars) g.fillRect(403, 38 + i * 5, 2 * chars, 3)
  }
  g.fillStyle = '#70bdff3d'
  g.fillRect(397, 33 + 5 * at, 76, 19)
  if (run > LONG - 1) return
  // The terminal slides up, builds, and gets out of the way.
  const y = 270 - 92 * smooth(0, .18, run) * (1 - smooth(3, 3.25, run))
  g.fillStyle = '#03070d'
  g.fillRect(0, y, 480, 92)
  g.fillStyle = mint
  g.fillRect(0, y, 480, 2)
  g.fillText('$ npm run world'.slice(0, Math.ceil(run * 60)), 14, y + 25)
  g.fillStyle = '#28425c'
  g.fillRect(14, y + 40, 452, 8)
  g.fillStyle = run < 1.5 ? '#ffbf6a' : '#55d7aa'
  g.fillRect(14, y + 40, 452 * smooth(.35, 1.5, run), 8)
  if (run > 1.5) g.fillText('✓ build ok   0 errors   60 fps', 14, y + 74)
}

// Dusk, night and dawn: sky, sun or moon, hills and their outlines.
const SKIES = [
  ['#112032', '#425371', '#ffb154', '#0b1626', ice, mint],
  ['#04060e', '#1d2650', '#eef0e6', '#070a18', '#7f8cff', '#c79bff'],
  ['#402044', '#e98a63', '#fff0b8', '#2a1428', '#ffb27d', '#ff7f9f'],
]
/** count: how many times the sun has set; age: seconds since the last sunset began */
function terrain(g: CanvasRenderingContext2D, t: number, age = LONG, count = 0) {
  const turn = Math.max(0, age < .45 ? count - 1 : count) % SKIES.length
  const [high, low, disc, hills, line, accent] = SKIES[turn]
  const y = 93 + 210 * (age < .45 ? smooth(0, .45, age) : 1 - smooth(.45, 1.2, age))
  const bg = g.createLinearGradient(0, 0, 0, 270)
  bg.addColorStop(0, high)
  bg.addColorStop(1, low)
  g.fillStyle = bg
  g.fillRect(0, 0, 480, 270)
  g.fillStyle = disc
  g.beginPath()
  g.arc(318, y, 53, 0, Math.PI * 2)
  g.fill()
  if (turn === 1) {
    g.fillStyle = bg
    g.beginPath()
    g.arc(296, y - 12, 46, 0, Math.PI * 2)
    g.fill()
  }
  for (let i = 0; i < 18; i++) {
    g.beginPath()
    g.moveTo(0, 270)
    for (let x = 0; x <= 480; x += 12) {
      const h = Math.sin(x * .021 + i * .25 + t * .5) * 29 + Math.cos(x * .033 + t * .6) * 19
      g.lineTo(x, 124 + i * 9 + h)
    }
    g.lineTo(480, 270)
    g.fillStyle = hills
    g.fill()
    g.lineWidth = 1.6
    g.strokeStyle = i % 4 ? line : accent
    g.stroke()
  }
}

function swivel(parent: THREE.Group) {
  const base = group(parent, 0.86, 0, 0.674)
  const m = new Model()
  for (let i = 0; i < 5; i++) {
    const a = 2 * Math.PI * i / 5
    const x = 0.315 * Math.sin(a), z = 0.315 * Math.cos(a)
    m.bar(slate, [0, 0.13, 0], [x, 0.084, z], 0.033)
    m.cylinder(ink, 0.043, 0.058, [x, 0.047, z], 0.043, [0, 0, Math.PI / 2])
  }
  m.cylinder(steel, 0.043, 0.33, [0, 0.27, 0])
  m.cylinder(ink, 0.068, 0.19, [0, 0.19, 0])
  m.finish(base)
  const seat = group(base, 0, 0.46)
  m.box(ink, [0.55, 0.128, 0.53], [0, 0, 0], 0.06)
  m.box(slate, [0.504, 0.086, 0.486], [0, 0.039, 0], 0.04)
  m.box(ink, [0.494, 0.62, 0.104], [0, 0.38, 0.205], 0.052, [0.11, 0, 0])
  m.box(slate, [0.399, 0.475, 0.09], [0, 0.41, 0.226], 0.042, [0.11, 0, 0])
  m.box(ink, [0.35, 0.16, 0.108], [0, 0.77, 0.25], 0.05, [0.09, 0, 0])
  for (const side of [-1, 1]) {
    const x = side * 0.252
    m.cord(steel, [[x, -0.01, 0.05], [x * 1.18, 0.04, 0.04], [x * 1.18, 0.221, 0]], 0.018)
    m.box(ink, [0.077, 0.05, 0.278], [x * 1.18, 0.235, 0], 0.024)
    m.bar(steel, [x * 0.38, 0.66, 0.241], [x * 0.38, 0.75, 0.25], 0.011)
    m.cord(ink, [[x * 0.76, 0, 0.25], [x * 0.92, 0.12, 0.283], [x * 0.33, 0.4, 0.303], [x * 0.44, 0.62, 0.3]], 0.025)
    m.bar(brass, [x * 0.87, 0.315, 0.272], [x * 0.87, 0.62, 0.303], 0.005)
  }
  for (let i = 0; i < 12; i++) m.box(ink, [0.343, 0.005, 0.008], [0, 0.228 + i * 0.033, 0.254 + i * 0.00365])
  m.finish(seat)
  return { base, seat }
}

export function studio(parent: THREE.Group, padSrc: THREE.Object3D, pcSrc: THREE.Object3D, items: ReturnType<typeof createItems>) {
  const m = new Model()
  const chair = swivel(parent)
  const seat = items.add(chair.base)
  const { pc, update: updatePc } = computer(parent, pcSrc)
  const tower = items.add(pc)
  m.box('#9b5938', [2.38, 0.072, 0.9], [0, 0.735, 0], 0.021)
  m.box('#cc8f59', [2.36, 0.018, 0.88], [0, 0.773, 0], 0.009)
  m.box(ink, [2.32, 0.04, 0.81], [0, 0.68, 0], 0.01)
  m.box(ice, [2.16, 0.012, 0.015], [0, 0.69, 0.408], 0, undefined, 0.52)
  m.box('#253342', [1.42, 0.009, 0.49], [-0.06, 0.787, 0.156], 0.004)
  for (const s of [-1, 1]) {
    const x = s * 1.05
    m.box(slate, [0.104, 0.684, 0.14], [x, 0.342, 0], 0.017)
    m.box(ink, [0.13, 0.052, 0.77], [x, 0.028, 0], 0.022)
    m.box(steel, [0.111, 0.022, 0.15], [x, 0.38, 0], 0.006)
    m.box(ink, [0.11, 0.04, 0.594], [x, 0.65, 0], 0.008)
    m.cord(ink, [[0.42 * s, 1.21, -0.31], [0.44 * s, 0.98, -0.42], [0.42 * s, 0.71, -0.47], [0.11 * s, 0.61, -0.38]], 0.008)
  }
  m.box(ink, [1.78, 0.096, 0.24], [0, 0.62, -0.29], 0.03)
  const displays = [code, terrain].map((draw, i) => {
    const x = i ? 0.417 : -0.417
    const monitor = group(parent, x, 1.188, -0.214)
    monitor.rotation.y = -0.56 * x
    const frame = new Model()
    frame.box('#161e29', [0.813, 0.488, 0.061], [0, 0, 0], 0.023)
    frame.box(slate, [0.566, 0.21, 0.05], [0, 0, -0.042], 0.021)
    frame.box(steel, [0.067, 0.375, 0.044], [0, -0.2, -0.064], 0.012)
    frame.box(ink, [0.337, 0.028, 0.189], [0, -0.391, -0.038], 0.011)
    frame.box(mint, [0.022, 0.005, 0.003], [0.35, -0.232, 0.031], 0, undefined, 1.3)
    frame.finish(monitor)
    const texture = paint(480, 270, g => draw(g, 0))
    const ctx = texture.image.getContext('2d')!
    panel(monitor, texture, 0.777, 0.437, [0, 0.005, 0.032])
    const item = items.add(monitor)
    let shown = ''
    return (t: number) => {
      const { age, count } = item
      const next = count + (age < 3.5 ? '+' + Math.floor(age * 30) : ':' + Math.floor(t * 12))
      if (next === shown) return
      shown = next
      draw(ctx, t, age, count)
      texture.needsUpdate = true
    }
  })
  // Mechanical keyboard with separate caps, mouse, cable and desk accessories.
  m.box('#121725', [0.528, 0.024, 0.171], [-0.23, 0.804, 0.19], 0.009)
  for (let row = 0; row < 5; row++) for (let col = 0; col < 16; col++) {
    if (row === 4 && col > 3 && col < 10) continue
    const space = row === 4 && col === 3
    m.box(!row && !col ? brass : col % 5 ? steel : slate, [space ? 0.217 : 0.026, 0.013, 0.024],
      [-0.46 + col * 0.031 + (space ? 0.094 : 0), 0.822, 0.124 + row * 0.032], 0.003)
  }
  m.cord(ink, [[0.23, 0.809, 0.17], [0.205, 0.8, 0.05], [0.079, 0.788, 0], [0.048, 0.79, -0.29]], 0.004)
  m.finish(parent)
  // The backlight only shows through the gaps between the caps.
  const rainbow = paint(64, 1, g => {
    for (let i = 0; i < 64; i++) {
      g.fillStyle = `hsl(${i * 360 / 64} 100% 55%)`
      g.fillRect(i, 0, 1, 1)
    }
  })
  rainbow.wrapS = THREE.RepeatWrapping
  const backlight = new THREE.Mesh(new THREE.PlaneGeometry(.506, .156).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rainbow }))
  const board = group(parent, -0.23, 0.817, 0.188)
  board.add(backlight)
  const keys = items.add(board)
  const mouse = group(parent, 0.23, 0, 0.23)
  m.oval(ink, [0.049, 0.032, 0.079], [0, 0.807, 0])
  m.box(mint, [0.01, 0.009, 0.03], [0, 0.838, -0.02])
  m.finish(mouse)
  const click = items.add(mouse)
  // The origin is under the mug, so it can rock on its base.
  const mug = group(parent, -0.94, 0.787, -0.035)
  m.cylinder(porcelain, 0.061, 0.133, [0, 0.067, 0], 0.071)
  m.cylinder('#512617', 0.063, 0.003, [0, 0.134, 0])
  m.ring(porcelain, 0.043, 0.012, [-0.071, 0.068, 0], [0, 0, 0])
  m.finish(mug)
  const cup = items.add(mug)
  const lamp = taskLamp(parent, [1.024, 0.782, -0.07])
  const light = items.add(lamp.root, toggleLamp)
  const { object, led } = padModel(padSrc)
  object.position.set(-0.88, 0.805, 0.307)
  object.rotation.y = 0.34
  parent.add(object)
  const pad = items.add(object)
  return { lamp, seat, update(t: number, seated = false, push = 0) {
    updatePc(t, tower)
    displays.forEach(draw => draw(t))
    // every other click switches the keys off again
    backlight.material.color.setScalar(1.8 * Math.sin(Math.PI / 2 * keys.turns) ** 2)
    rainbow.offset.x = -.35 * t
    mouse.position.x = .23 + .016 * shake(click.age, 5, 7)
    mouse.position.y = .012 * hop(click.age, .2)
    // It rocks around its rim and settles.
    const tilt = .2 * Math.exp(-2.6 * cup.age)
    mug.rotation.set(tilt * Math.cos(19 * cup.age), 0, tilt * Math.sin(19 * cup.age))
    mug.position.y = .787 + .061 * Math.sin(tilt)
    // The pad rumbles twice, as in a game.
    const rumble = Math.max(smooth(0, .03, pad.age) * (1 - smooth(.2, .26, pad.age)), smooth(.34, .37, pad.age) * (1 - smooth(.5, .62, pad.age)))
    object.position.set(-.88 + .005 * rumble * Math.sin(190 * pad.age), .805 + .004 * rumble, .307)
    object.rotation.y = .34 + .05 * rumble * Math.sin(140 * pad.age)
    led.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.8 + 7 * rumble
    // Leave room for the hood when he leans back to check the second screen.
    chair.base.position.set(seated ? -.23 : .86, 0, seated ? .77 + push : .674)
    // Put the forward caster between his shoes, keeping the seat square.
    chair.base.rotation.y = seated ? Math.PI / 5 : 0
    chair.seat.rotation.y = seated ? .027 * Math.sin(1.7 * t) - chair.base.rotation.y : .52 + .095 * Math.sin(t * .66) + 2 * Math.PI * seat.turns
    lamp.update(t, light.age)
  } }
}
