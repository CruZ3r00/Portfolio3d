// The director: scroll position along the track (in viewport-heights) -> what the world shows.
// Pure functions only, so the whole film can be checked without a browser (see direct.check.ts).

export type V3 = [number, number, number]

export type Shot = {
  ax: number // avatar position on the road
  yaw: number // avatar facing, 0 = towards the camera side (+z), PI/2 = down the road (+x)
  sit: number
  pockets: number
  offer: number
  look: number // how much the head follows the pointer
  cam: V3
  target: V3
  fov: number
  wave: number // illuminated length of the road
  dark: number // 0 = lit world, 1 = only the childhood screen
}

export const TOTAL = 12 // scroll track in viewport-heights; the page adds one more to land on
export const X_NOW = 34.5 // where "today" stands on the road
export const WAVE_MAX = 140
export const MONITOR_X = 0.8

export const SEG = {
  hero: [0, 1.2],
  portal: [1.2, 2.8],
  kid: [2.8, 4.1],
  peak: [4.1, 6.7],
  walk: [6.7, 10.9],
  close: [10.9, 12],
} as const satisfies Record<string, readonly [number, number]>

// a station every screen or so: the walk between two of them is a short transition, not a trip
export const STATIONS = { diploma: 7, uni: 13, milano: 19, lavoro: 25 } as const

// The flashback is a teleport, not a journey: a panel rises and fills the screen, the world cuts
// from today to the childhood room behind it, then a hole opens in the panel onto the kid.
export const PORTAL = { fill: [1.2, 1.72], cut: 2.0, open: [2.28, 2.8] } as const

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const local = (v: number, [a, b]: readonly [number, number]) => clamp01((v - a) / (b - a))

// Each stretch of the walk: accelerate, cruise, settle (trapezoid velocity profile).
const ACC = 0.25
const DEC = 0.25
export function cruise(u: number) {
  const vmax = 1 / (1 - (ACC + DEC) / 2)
  u = clamp01(u)
  if (u < ACC) return (vmax * u * u) / (2 * ACC)
  if (u < 1 - DEC) return vmax * (ACC / 2 + u - ACC)
  return 1 - (vmax * (1 - u) ** 2) / (2 * DEC)
}

// He stops at every station while its text is up, then walks on to today.
const DWELL = 0.38
const WALK: [number, number][] = [[SEG.walk[0], 0]] // (track v, road x) keys
{
  const stops = Object.values(STATIONS)
  const speed = X_NOW / (SEG.walk[1] - SEG.walk[0] - DWELL * stops.length)
  for (const x of [...stops, X_NOW]) {
    const [v, x0] = WALK[WALK.length - 1]
    WALK.push([v + (x - x0) / speed, x])
    if (x !== X_NOW) WALK.push([v + (x - x0) / speed + DWELL, x])
  }
}
export function walkX(v: number) {
  for (let i = 1; i < WALK.length; i++) {
    const [v1, x1] = WALK[i]
    if (v > v1) continue
    const [v0, x0] = WALK[i - 1]
    return x0 === x1 ? x0 : lerp(x0, x1, cruise((v - v0) / (v1 - v0)))
  }
  return X_NOW
}
/** [arrive, leave] at each station, in track vh */
export const STOP_AT = Object.fromEntries(
  Object.entries(STATIONS).map(([k, x]) => [k, WALK.filter((w) => w[1] === x).map((w) => w[0]) as [number, number]]),
) as Record<keyof typeof STATIONS, [number, number]>
/** 0..1 while he stands at a station */
const restAt = (v: number) => Math.max(...Object.values(STOP_AT).map(([a, l]) => smooth(a, a + 0.1, v) * (1 - smooth(l - 0.1, l, v))))

/** Track position (vh) at which the walking avatar reaches road position x. */
export function walkV(x: number) {
  let lo: number = SEG.walk[0]
  let hi: number = SEG.walk[1]
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (walkX(mid) < x) lo = mid
    else hi = mid
  }
  return lo
}

/** One frame of the eased playhead from lv towards v: never faster than pace (vh a second), never walking him faster than maxStrides cycles a second. */
export function chase(lv: number, v: number, dt: number, maxStrides: number, pace = Infinity) {
  return advance(lv, (v - lv) * (1 - Math.exp(-5 * dt)), dt, maxStrides, pace)
}

// Dragging and coasting have their own velocity, but share the same reading and walking limits.
export function advance(lv: number, delta: number, dt: number, maxStrides: number, pace = Infinity) {
  if (dt <= 0) return lv
  const next = lv + Math.sign(delta) * Math.min(Math.abs(delta), pace * dt)
  const ax = walkX(lv)
  const max = maxStrides * strideAt(ax) * dt
  const step = walkX(next) - ax
  return Math.abs(step) > max ? walkV(ax + Math.sign(step) * max) : next
}

// Uniform treads make each staircase walkable. Leave flat landings at the stops.
export const TREAD = 0.56
export const TILES: number[] = []
for (let i = -13; i <= 224; i++) TILES.push(i * TREAD)
const tileAt = (x: number) => {
  let lo = 0
  let hi = TILES.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (TILES[mid] <= x) lo = mid
    else hi = mid - 1
  }
  return lo
}
// The studies are a climb: a flight after the diploma, one after the degree, then down to work.
const FLIGHTS = ([[STATIONS.diploma + 2, 4, 0.2], [STATIONS.uni + 2, 4, 0.2], [STATIONS.milano + 1.25, 8, -0.2]] as const).map(([x, steps, rise]) => {
  const i = tileAt(x)
  return { i, steps, rise, from: TILES[i], to: TILES[i + steps] }
})
/** top of the road under x */
export const floorAt = (x: number) => {
  const i = tileAt(x)
  return FLIGHTS.reduce((h, f) => h + f.rise * Math.min(f.steps, Math.max(0, i - f.i + 1)), 0)
}
/** his feet: up (or down) each step as he crosses its edge */
export function stepY(x: number) {
  const i = tileAt(x)
  const [a, b] = [TILES[i], TILES[i + 1]]
  const d = (b - a) * 0.49
  if (x - a < b - x) return lerp(floorAt(a - 1e-6), floorAt(a), smooth(a - d, a + d, x))
  return lerp(floorAt(x), floorAt(b), smooth(b - d, b + d, x))
}
/** the floor smoothed over each flight, for the camera */
const rampAt = (x: number) => FLIGHTS.reduce((h, f) => h + f.rise * f.steps * smooth(f.from - 1, f.to + 1, x), 0)
/** 0..1 on a flight of stairs */
export const climbAt = (x: number) => Math.max(...FLIGHTS.map((f) => smooth(f.from - 1.1, f.from - 0.4, x) * (1 - smooth(f.to - 0.16, f.to + 0.6, x))))

/** The jump of joy before the close: played once, in time, when the scroll crosses this. */
export const JUMP_V = SEG.close[0] + 0.06

// Age along the road. Only drives the look of the avatar, never shown as a number.
const AGES: [number, number][] = [
  [0, 8.5],
  [2, 9],
  [STATIONS.diploma, 18.6],
  [STATIONS.uni, 22.6],
  [STATIONS.milano, 23.1],
  [STATIONS.lavoro, 23.8],
  [X_NOW, 24.2],
]
export function ageAt(x: number) {
  if (x <= AGES[0][0]) return AGES[0][1]
  for (let i = 1; i < AGES.length; i++) {
    const [x1, a1] = AGES[i]
    const [x0, a0] = AGES[i - 1]
    if (x <= x1) return lerp(a0, a1, (x - x0) / (x1 - x0))
  }
  return AGES[AGES.length - 1][1]
}
/** Road length of one full walk cycle (two steps) at x: short legs in childhood. */
export const strideAt = (x: number) => lerp(0.9, 2 * TREAD, smooth(8, 18, ageAt(x)))
// Accumulate phase rather than dividing total distance by a changing stride.
const cycles = [0]
for (let i = 1; i <= 700; i++) cycles.push(cycles[i - 1] + 0.01 / strideAt((i - 0.5) / 100))
export function walkPhaseAt(x: number) {
  const i = Math.floor(Math.max(0, x) * 100)
  const turns = i >= 700 ? cycles[700] + (x - 7) / (2 * TREAD) : lerp(cycles[i], cycles[i + 1], x * 100 - i)
  // Place the left foot at mid-stance on the centre of its tread.
  return (turns + 7 / (2 * TREAD) + 0.25 - cycles[700]) * Math.PI * 2
}

// Camera marks (desktop framing; portrait is reframed in frameFor).
export const HERO_CAM: V3 = [X_NOW - 1.45, 1.5, 4.2]
const HERO_TGT: V3 = [X_NOW - 0.7, 1.18, 0]
const HERO_PUSH = 0.4
// the childhood room: he stands at x 0 and sits back onto the chair behind him, facing the TV
const KID_CAM: V3 = [-0.88, 1.27, 2.65]
const KID_TGT: V3 = [-0.45, 0.65, -0.06]
const KID_IN: V3 = [-0.7, 1.06, 2.35]
const KID_END: V3 = [-1.7, 1.54, 2.04]
const PEAK_CAM: V3 = [-1.38, 1.36, 1.96]
const PEAK_TGT: V3 = [-0.36, 0.73, -0.06]
const CRANE_CAM: V3 = [-2.4, 1.55, 0.05]
const CRANE_TGT: V3 = [12, 0.45, -0.1]
const CLOSE_CAM: V3 = [X_NOW - 1.2, 1.28, 3.48]
const CLOSE_TGT: V3 = [X_NOW - 0.6, 1.04, 0]
const walkCam = (x: number): V3 => [x - 0.68, 2.25 + rampAt(x), 6.38]
const walkTgt = (x: number): V3 => [x + 1.93, 1.01 + rampAt(x), 0]

const FOV = 36
const HALF_PI = Math.PI / 2

// Interpolate the viewing direction separately from the focal distance.
// Pulling a target from the CRT to the horizon directly causes a whip at the
// near end, when a few centimetres cover most of the camera's field of view.
function arc(from: V3, aim: V3, to: V3, end: V3, t: number, rise: number, orbit = false) {
  const cam = lerp3(from, to, t)
  if (orbit) {
    const r = lerp(Math.hypot(from[0], from[2]), Math.hypot(to[0], to[2]), t)
    const angle = lerp(Math.atan2(-from[0], from[2]), Math.atan2(-to[0], to[2]), t)
    cam[0] = -r * Math.sin(angle)
    cam[2] = r * Math.cos(angle)
  }
  cam[1] += 4 * t * (1 - t) * rise
  const a = Math.hypot(aim[0] - from[0], aim[2] - from[2])
  const b = Math.hypot(end[0] - to[0], end[2] - to[2])
  const yaw = lerp(Math.atan2(aim[0] - from[0], from[2] - aim[2]), Math.atan2(end[0] - to[0], to[2] - end[2]), t)
  const dist = lerp(a, b, t)
  const pitch = lerp((aim[1] - from[1]) / a, (end[1] - to[1]) / b, t)
  const target: V3 = [cam[0] + Math.sin(yaw) * dist, cam[1] + pitch * dist - rise * 3 * t * (1 - t), cam[2] - Math.cos(yaw) * dist]
  return { cam, target }
}

export function direct(v: number): Shot {
  const base: Shot = {
    ax: X_NOW, yaw: -0.18, sit: 0, pockets: 0, offer: 0, look: 0,
    cam: HERO_CAM, target: HERO_TGT, fov: FOV, wave: WAVE_MAX, dark: 0,
  }

  if (v < SEG.portal[0]) {
    const p = smooth(0, 1, local(v, SEG.hero))
    return {
      ...base, pockets: 1, look: 1, wave: X_NOW + 1.5,
      cam: [HERO_CAM[0] - 0.21 * Math.sin(p * Math.PI), HERO_CAM[1] + 0.11 * Math.sin(p * Math.PI), HERO_CAM[2] - HERO_PUSH * p],
    }
  }

  if (v < PORTAL.cut) {
    // today, still: the camera keeps leaning in on him while the panel rises over the scene
    const k = smooth(SEG.portal[0], PORTAL.cut, v)
    return {
      ...base, pockets: 1, look: 1 - k, wave: X_NOW + 1.5,
      cam: [HERO_CAM[0] + 0.25 * k, HERO_CAM[1] - 0.1 * k, HERO_CAM[2] - HERO_PUSH - 0.9 * k],
    }
  }

  if (v < SEG.kid[0]) {
    // the past, already waiting behind the panel: the camera settles back as the hole opens
    const k = smooth(PORTAL.cut, SEG.kid[0], v)
    return { ...base, ax: 0, yaw: HALF_PI, cam: lerp3(KID_IN, KID_CAM, k), target: KID_TGT, wave: 1.5 }
  }

  if (v < SEG.peak[0]) {
    const p = smooth(0, 1, local(v, SEG.kid))
    return {
      ...base, ax: 0, yaw: HALF_PI, sit: smooth(0.02, 0.24, p),
      ...arc(KID_CAM, KID_TGT, KID_END, KID_TGT, p, 0.075), wave: 1.5,
    }
  }

  if (v < SEG.walk[0]) {
    const p = local(v, SEG.peak)
    const c1 = lerp3(KID_END, PEAK_CAM, smooth(0, 0.35, p))
    const t1 = lerp3(KID_TGT, PEAK_TGT, smooth(0, 0.35, p))
    const crane = smooth(0.39, 0.79, p)
    const toWalk = smooth(0.81, 1, p)
    const first = arc(c1, t1, CRANE_CAM, CRANE_TGT, crane, 0.42)
    const waveT = clamp01((p - 0.54) / 0.4)
    return {
      ...base, ax: 0, yaw: HALF_PI,
      sit: 1 - smooth(0.38, 0.52, p),
      ...arc(first.cam, first.target, walkCam(0), walkTgt(0), toWalk, 0.22, true),
      fov: FOV + 8 * crane * (1 - toWalk),
      wave: 1.5 + (WAVE_MAX - 1.5) * Math.pow(waveT, 2.45),
      // the world is lit again before the room (and its screen, the only light) sinks away: never a black frame
      dark: smooth(0, 0.15, p) * (1 - smooth(0.5, 0.72, p)),
    }
  }

  if (v < SEG.close[0]) {
    const ax = walkX(v)
    const stand = restAt(v) // at a station he turns to the visitor and follows the pointer
    const cam = walkCam(ax)
    const target = walkTgt(ax)
    const climb = Math.max(...FLIGHTS.map(f =>
      smooth(f.from - 1.53, f.from, ax) * (1 - smooth(f.to - 0.42, f.to + 1.03, ax))))
    const down = smooth(18, 19.5, ax)
    cam[0] -= climb * lerp(0.58, 0.25, down)
    cam[1] += climb * lerp(-0.25, 0.44, down)
    cam[2] -= 0.34 * climb
    // Alternate the angle and elevation at each stop. Ease in well ahead
    // of the turn, so the lens settles as the character opens his hand.
    for (const [stop, offset, height, push] of [
      [STATIONS.diploma, -0.21, -0.21, 0.12], [STATIONS.uni, 0.54, 0.43, 0.28],
      [STATIONS.milano, -0.28, 0.26, 0.32], [STATIONS.lavoro, 0.39, 0.29, 0.21],
    ]) {
      const k = 1 - smooth(0, 2.45, Math.abs(stop - ax))
      cam[0] += k * offset
      cam[1] += k * height
      cam[2] -= k * push
      target[1] += k * (stop === STATIONS.diploma ? 0.08 : 0.035)
    }
    return { ...base, ax, yaw: lerp(HALF_PI, 0.46, stand), look: stand, cam, target }
  }

  const p = local(v, SEG.close)
  const t = smooth(0, 0.6, p)
  return {
    ...base, ax: X_NOW,
    yaw: lerp(HALF_PI, -0.14, smooth(0, 0.35, p)),
    offer: smooth(0.25, 0.55, p),
    look: smooth(0.4, 0.7, p),
    ...arc(walkCam(X_NOW), walkTgt(X_NOW), CLOSE_CAM, CLOSE_TGT, t, 0.18),
  }
}

/** Portrait screens: centre the subject, lift it above the copy band, step the camera back from it.
 *  Shots that look far down the road (the crane) keep their aim and only step back a little. */
export function frameFor(shot: Shot, aspect: number, subjectH: number): { cam: V3; target: V3; fov: number } {
  // Keep the entire chair and CRT above the text band on narrow screens.
  // Ease back into the regular framing as the camera cranes down the road.
  const normal = standardFrame(shot, aspect, subjectH)
  const room = shot.ax === 0 ? (1 - smooth(-0.28, 4.7, shot.target[0])) * (1 - smooth(2.8, 5.2, shot.cam[2])) : 0
  if (!room) return normal
  if (aspect > 1.28) {
    // At 4:3 the copy is still beside him. Allow space for the far side
    // of the TV even with the pointer at the edge of the viewport.
    return { ...normal, fov: normal.fov + 29 * Math.max(0, 1.63 - aspect) * room }
  }
  const dx = shot.cam[0] - shot.target[0]
  const dz = shot.cam[2] - shot.target[2]
  const distance = Math.max(3.2, 2.24 / aspect)
  const scale = distance / Math.hypot(dx, dz)
  const center = lerp(0.17, 0.06, smooth(0.12, 0.48, -dx / dz))
  const target: V3 = [center, lerp(-0.04, 0.11, smooth(0.45, 0.78, aspect)), -0.06]
  const cam: V3 = [target[0] + dx * scale, shot.cam[1] + (distance - 3.2) * 0.25, target[2] + dz * scale]
  return { cam: lerp3(normal.cam, cam, room), target: lerp3(normal.target, target, room), fov: lerp(normal.fov, 48, room) }
}

function standardFrame(shot: Shot, aspect: number, subjectH: number) {
  if (aspect >= 1.18) return shot
  const k = smooth(1.18, 0.55, aspect) // 0 in landscape, 1 at tall phone
  const near = clamp01(1 - Math.abs(shot.target[0] - shot.ax) / 4)
  const travel = smooth(0, 3, shot.ax) * (1 - smooth(X_NOW - 2, X_NOW, shot.ax))
  const work = smooth(23, 25, shot.ax) * (1 - smooth(28, 32, shot.ax))
  const target: V3 = [
    lerp(shot.target[0], shot.ax, 0.88 * k * near),
    shot.target[1] - k * (0.42 * subjectH * near + 0.51 * travel + 0.65 * work + 0.21 * shot.offer),
    shot.target[2],
  ]
  const sub: V3 = [shot.ax, rampAt(shot.ax) + subjectH * 0.5, 0]
  const s = 1 + (0.3 + 0.08 * shot.offer + 0.07 * work) * k
  const cam: V3 = [sub[0] + (shot.cam[0] - sub[0]) * s, sub[1] + (shot.cam[1] - sub[1]) * s + 0.1 * k, sub[2] + (shot.cam[2] - sub[2]) * s]
  return { cam, target, fov: shot.fov + 12 * k }
}

// Reduced motion: no travel. Each part of the track shows its nearest still frame.
const REST = [0.5, 3.4, 4.6, 6.3, ...Object.values(STOP_AT).map(([a, l]) => (a + l) / 2), TOTAL - 0.1]
export const restV = (v: number) => REST.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))
