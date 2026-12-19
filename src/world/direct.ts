// The director: scroll position along the track (in viewport-heights) -> what the world shows.
// Pure functions only, so the whole film can be checked without a browser (see direct.check.ts).

export type V3 = [number, number, number]

export type Shot = {
  ax: number // distance along the journey, including the two short walks on the decks
  yaw: number // avatar facing, 0 = towards the camera side (+z), PI/2 = down the road (+x)
  sit: number
  studio: number
  peak: number
  pockets: number
  offer: number
  look: number // how much the head follows the pointer
  cam: V3
  target: V3
  fov: number
  wave: number // illuminated length of the road
  dark: number // 0 = lit world, 1 = only the childhood screen
}

export const TOTAL = 13.6 // scroll track in viewport-heights; the page adds one more to land on
export const X_NOW = 26.66 // where "today" stands on the road
export const WAVE_MAX = 140
export const MONITOR_X = 0.8

export const SEG = {
  hero: [0, 1.2],
  portal: [1.2, 2.8],
  kid: [2.8, 4.1],
  peak: [4.1, 6.7],
  walk: [6.7, 12.5],
  close: [12.5, TOTAL],
} as const satisfies Record<string, readonly [number, number]>

export const STAND_UP = 6.43
export const CHANGE = [3.78, 4.42] as const

// Positions along the fall. The album stays in place through the second wipe.
export const STATIONS = { atm: 6.1, invision: 11.7 } as const
export const STATION_RADIUS = (STATIONS.invision - STATIONS.atm) / 2
export const STOP_AT = { atm: [7.36, 7.98], invision: [8.56, 9.18] } as const
export const ALBUM = {
  x: 17.66, enter: 9.55, catch: 9.9, release: 10.66, cover: 11.3, open: 11.5, end: 12.08,
} as const
export const TOUCHDOWN = [12.24, 12.37] as const
export const TREAD = 0.56
export const EDGE = 2 * TREAD
export const LAND = X_NOW - EDGE

// The flashback uses a hidden cut: a panel rises and fills the screen, the world cuts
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
export const changeAt = (v: number) => local(v, CHANGE)
/** The props answer a click from the opening to the desk, except behind the panel and during the spin. */
export const handsOn = (v: number) => v < PORTAL.fill[0] + .1 || (v > PORTAL.open[1] - .15 && v < CHANGE[0]) || (v > CHANGE[1] && v < STAND_UP)

// Hold both soles on the deck. The knees take the load quickly and
// straighten more slowly, before the root travels another centimetre.
export const landingPhase = (v: number) => local(v, TOUCHDOWN)
export const compressionAt = (phase: number) => smooth(0, .28, phase) * (1 - smooth(.28, 1, phase))

// Each stretch of the walk: accelerate, cruise, settle (trapezoid velocity profile).
const ACC = 0.25
const DEC = 0.25
export function cruise(u: number, dec = DEC) {
  const vmax = 1 / (1 - (ACC + dec) / 2)
  u = clamp01(u)
  if (u < ACC) return (vmax * u * u) / (2 * ACC)
  if (u <= 1 - dec) return vmax * (u - ACC / 2)
  return 1 - (vmax * (1 - u) ** 2) / (2 * dec)
}

// Flat intervals keep the models, captions and the hand at the same depth.
const WALK: [number, number][] = [
  [SEG.walk[0], 0],
  ...Object.entries(STATIONS).flatMap(([key, x]) =>
    STOP_AT[key as keyof typeof STATIONS].map((v): [number, number] => [v, x])),
  [ALBUM.catch, ALBUM.x], [ALBUM.open, ALBUM.x],
  [TOUCHDOWN[0], LAND], [TOUCHDOWN[1], LAND],
  [SEG.walk[1], X_NOW],
]
export function walkX(v: number) {
  for (let i = 1; i < WALK.length; i++) {
    const [v1, x1] = WALK[i]
    if (v > v1) continue
    const [v0, x0] = WALK[i - 1]
    // Keep falling at speed all the way to contact.
    return x0 === x1 ? x0 : lerp(x0, x1, cruise((v - v0) / (v1 - v0), x1 === LAND ? 0 : DEC))
  }
  return X_NOW
}
/** 0..1 while he stands at a station */
const restAt = (v: number) => Math.max(...Object.values(STOP_AT).map(([a, l]) => smooth(a, a + 0.1, v) * (1 - smooth(l - 0.1, l, v))))

/** Track position (vh) at which the walking avatar reaches road position x. */
export function walkV(x: number) {
  // Invert the three parts of cruise directly. This runs on every
  // speed-limited frame and every wheel event during the fall.
  for (let i = 1; i < WALK.length; i++) {
    const [v1, x1] = WALK[i]
    if (x > x1) continue
    const [v0, x0] = WALK[i - 1]
    if (x <= x0) return v0
    const dec = x1 === LAND ? 0 : DEC
    const length = 1 - (ACC + dec) / 2
    const d = (x - x0) / (x1 - x0) * length
    const u = d < ACC / 2 ? Math.sqrt(2 * ACC * d)
      : d > length - dec / 2 ? 1 - Math.sqrt(2 * dec * (length - d))
      : d + ACC / 2
    return lerp(v0, v1, u)
  }
  return SEG.walk[1]
}

/** One frame of the eased playhead from lv towards v: never faster than pace (vh a second), never walking him faster than maxStrides cycles a second. */
export function chase(lv: number, v: number, dt: number, maxStrides: number, pace = Infinity) {
  return advance(lv, (v - lv) * (1 - Math.exp(-5 * dt)), dt, maxStrides, pace)
}

// Dragging and coasting have their own velocity, but share the same reading and walking limits.
export function advance(lv: number, delta: number, dt: number, maxStrides: number, pace = Infinity) {
  if (dt <= 0) return lv
  let next = lv + Math.sign(delta) * Math.min(Math.abs(delta), pace * dt)
  // Even a long frame must show the contact pose before the compression.
  if (Number.isFinite(maxStrides)) {
    if (lv < TOUCHDOWN[0]) next = Math.min(next, TOUCHDOWN[0])
    if (lv > TOUCHDOWN[1]) next = Math.max(next, TOUCHDOWN[1])
  }
  const ax = walkX(lv)
  const max = maxStrides * strideAt(ax) * dt
  const step = walkX(next) - ax
  return Math.abs(step) > max ? walkV(ax + Math.sign(step) * max) : next
}

export const depthAt = (x: number) => Math.max(0, Math.min(LAND, x) - EDGE)
// Keep the desk fixed as the avatar takes its last step onto the platform.
export const landingX = (x: number) => X_NOW + Math.min(0, x - LAND) - bendAt(x)
export const airAt = (x: number) => smooth(EDGE - 0.32, EDGE + 1.13, x) * (1 - smooth(LAND - 1.52, LAND, x))
// The arms and legs can prepare for contact while the feet are still in
// the air. Only the two decks can drive the walk cycle.
export const walkWeight = (x: number) => x < ALBUM.x ? 1 - airAt(x) : smooth(LAND, LAND + .2, x)
// Signed distance across the frame. The tangent vanishes on each hold,
// so a scroll reversal retraces the very same arc without a camera snap.
export function laneAt(x: number) {
  return 1 - 2 * smooth(STATIONS.atm, STATIONS.invision, x) + smooth(ALBUM.x, LAND, x)
}
export const captionAt = (x: number, stop: number) => 1 - smooth(0.42, 2.12, Math.abs(x - stop))
export const bendAt = (x: number) => airAt(x) * (-1.02 * laneAt(x) + 0.21 * Math.sin(x * 1.12))
export const launchAt = (x: number) => 0.32 * Math.sin(Math.PI * smooth(EDGE - 0.44, EDGE + 0.89, x))

// A slow roll, with a different silhouette as each memory comes into view.
export function rollAt(x: number) {
  return -0.78 * smooth(EDGE, 3.9, x) + 1.2 * smooth(3.9, 7, x)
    + 2.45 * smooth(7, 10.8, x) + 1.1 * smooth(10.8, 13.9, x)
    + (2 * Math.PI - 3.97) * smooth(13.9, ALBUM.x, x)
}

/** The jump of joy before the close: played once, in time, when the scroll crosses this. */
export const JUMP_V = SEG.close[0] + 0.06

// Age along the road. Only drives the look of the avatar, never shown as a number.
const AGES: [number, number][] = [
  [0, 18],
  [STATIONS.atm, 23.1],
  [STATIONS.invision, 23.8],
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
/** Road length of one full walk cycle (two steps). */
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
const CRANE_CAM: V3 = [-1.52, 4.12, 2.38]
const CRANE_TGT: V3 = [0.09, 0.49, 0]
const CLOSE_CAM: V3 = [X_NOW - 1.2, 1.28, 3.48]
const CLOSE_TGT: V3 = [X_NOW - 0.6, 1.04, 0]
const walkCam = (x: number): V3 => [x - 0.66 - bendAt(x) * 0.68, 1.98 + 0.35 * Math.cos(x * 0.56), 5.42 + 0.94 * airAt(x)]
const walkTgt = (x: number): V3 => [x + 0.26 - bendAt(x) * 0.78, 0.9 + 0.16 * Math.sin(x), 0]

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
    ax: X_NOW, yaw: -0.18, sit: 0, studio: 0, peak: 0, pockets: 0, offer: 0, look: 0,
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
      studio: smooth(3.91, 4.32, v),
      ...arc(KID_CAM, KID_TGT, KID_END, KID_TGT, p, 0.075), wave: 1.5,
    }
  }

  if (v < SEG.walk[0]) {
    const p = local(v, SEG.peak)
    const c1 = lerp3(KID_END, PEAK_CAM, smooth(0, 0.35, p))
    const t1 = lerp3(KID_TGT, PEAK_TGT, smooth(0, 0.35, p))
    const crane = smooth(0.39, 0.72, p)
    const toWalk = smooth(0.72, 1, p)
    const first = arc(c1, t1, CRANE_CAM, CRANE_TGT, crane, 0.42)
    const waveT = clamp01((p - 0.54) / 0.4)
    return {
      ...base, ax: 0, yaw: HALF_PI,
      sit: 1 - smooth(STAND_UP, SEG.walk[0], v),
      studio: smooth(3.91, 4.32, v) * (1 - smooth(STAND_UP, SEG.walk[0], v)),
      peak: smooth(5.14, 5.84, v),
      ...arc(first.cam, first.target, walkCam(0), walkTgt(0), toWalk, 0.22, true),
      fov: FOV + 8 * crane * (1 - toWalk),
      wave: 1.5 + (WAVE_MAX - 1.5) * Math.pow(waveT, 2.45),
      dark: .54 * smooth(0, 0.15, p) * (1 - smooth(0.5, 0.72, p)),
    }
  }

  if (v < SEG.close[0]) {
    const ax = walkX(v)
    const stand = restAt(v) // at a station he turns to the visitor and follows the pointer
    const cam = walkCam(ax)
    const target = walkTgt(ax)
    return { ...base, ax, yaw: lerp(HALF_PI, 0.32 * laneAt(ax) + 0.23 * Math.sin(ax * 0.91), smooth(EDGE - 0.32, EDGE + 1.33, ax) * (1 - smooth(LAND - 2.45, LAND, ax))), look: stand, cam, target }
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

/** Place the subject above the copy band in portrait. */
export function frameFor(shot: Shot, aspect: number, subjectH: number): { cam: V3; target: V3; fov: number } {
  const frame = journeyFrame(shot, aspect, subjectH)
  if (!shot.studio) return frame
  // Look over his shoulder. Move the desk under the big title as it comes in.
  const narrow = aspect <= 1.28
  const k = shot.peak
  const distance = narrow ? Math.max(3.8, 2.86 / aspect) : Math.max(3.65, 5.9 / aspect)
  const yaw = .78 - .24 * k
  const aim: V3 = [narrow ? .25 : lerp(-.78, .09, k), narrow ? lerp(.12, .91, k) : lerp(.83, 1.16, k), narrow ? .29 : .19]
  const eye: V3 = [aim[0] - distance * Math.sin(yaw), 2.36 + .22 * (distance - 3.8) - .29 * k, aim[2] + distance * Math.cos(yaw)]
  return {
    cam: lerp3(frame.cam, eye, shot.studio), target: lerp3(frame.target, aim, shot.studio),
    fov: lerp(frame.fov, narrow ? 48 : 36, shot.studio),
  }
}

function journeyFrame(shot: Shot, aspect: number, subjectH: number) {
  // Keep the entire chair and CRT above the text band on narrow screens.
  // Ease back into the regular framing as the camera cranes down the road.
  const normal = standardFrame(shot, aspect, subjectH)
  const room = shot.ax === 0 ? (1 - smooth(-0.28, 4.7, shot.target[0])) * (1 - smooth(2.8, 5.2, shot.cam[2])) : 0
  const air = smooth(0, 4.5, shot.ax) * (1 - smooth(X_NOW - 4.5, X_NOW, shot.ax))
  if (air) {
    // Frame the avatar and floating models together, with the copy beside
    // them on desktop and below them on a phone.
    const x = shot.ax
    const lane = laneAt(x)
    const crossing = 1 - lane * lane
    const narrow = aspect <= 1
    const span = narrow ? Math.max(4.65, 6.4 * aspect) : Math.max(9.15, 5.2 * aspect)
    const fov = narrow ? 44 : 36
    const distance = (1 + 0.055 * crossing) * span / (2 * aspect * Math.tan(fov * Math.PI / 360))
    const pan = lane * (narrow ? span * 0.168 : Math.min(span * 0.265, 4.1))
    const aim = 0.9 - (narrow ? 0.145 * span / aspect : 0.03)
    const target: V3 = [x + pan, aim, 0]
    const cam: V3 = [x + pan - 0.58 * lane + 0.34 * Math.sin(x * 0.58), aim + distance * (0.19 + 0.06 * Math.sin(x * 0.62)), distance]
    return { cam: lerp3(normal.cam, cam, air), target: lerp3(normal.target, target, air), fov: lerp(normal.fov, fov, air) }
  }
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
  const target: V3 = [
    lerp(shot.target[0], shot.ax + 0.55 * airAt(shot.ax) * shot.look, 0.9 * k * near),
    shot.target[1] - k * (0.42 * subjectH * near + 0.59 * travel + 0.21 * shot.offer),
    shot.target[2],
  ]
  const sub: V3 = [shot.ax, subjectH * 0.5, 0]
  const s = 1 + (0.3 + 0.08 * shot.offer + 0.13 * airAt(shot.ax)) * k
  const cam: V3 = [sub[0] + (shot.cam[0] - sub[0]) * s, sub[1] + (shot.cam[1] - sub[1]) * s + 0.1 * k, sub[2] + (shot.cam[2] - sub[2]) * s]
  return { cam, target, fov: shot.fov + 12 * k }
}

// Reduced motion: no travel. Each part of the track shows its nearest still frame.
const REST = [0.5, 3.4, 4.6, 6.3, ...Object.values(STOP_AT).map(([a, l]) => (a + l) / 2), (ALBUM.catch + ALBUM.release) / 2, TOTAL - 0.1]
export const restV = (v: number) => REST.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))
