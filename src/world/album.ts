import { paperSurface } from './paper.ts'
import { ALBUM, clamp01, lerp, smooth } from './direct.ts'

// The CSS cards and the 3D palm use the same transformed corner, in CSS pixels.
// The hand stays attached through the settling bounce and the first tilt.
export type Catch = {
  x: number
  y: number
  height: number
  weight: number
  grip: number
  slip: number
  jolt: number
  strain: number
  drop: number
  idle: ReturnType<typeof hangingMotion>
}

export const READ_SECONDS = 5
export const TURN_SECONDS = 1.24
const mod = (x: number, n: number) => ((x % n) + n) % n
const pulse = (x: number, a: number, b: number, c: number) => smooth(a, b, x) * (1 - smooth(b, c, x))

// A catch sets off a damped pendulum. Between catches he checks the drop,
// attempts a small pull-up, then settles and adjusts his grip. Keep playing
// the idle when automatic page changes have been paused.
function hangingMotion(t: number, grip: number) {
  const phase = t % 6.9
  const rest = grip * smooth(.06, .48, t)
  const breath = Math.sin(t * 3.2 + .3 * Math.sin(t * 1.6))
  const pull = rest * (pulse(phase, 1.92, 2.45, 3.32) + .46 * pulse(phase, 5, 5.34, 6.03))
  const look = rest * (pulse(phase, .42, 1.23, 2.11) + .75 * pulse(phase, 3.42, 4.12, 4.92))
  const squeeze = rest * (pulse(phase, 1.76, 2, 2.4) + pulse(phase, 4.63, 4.86, 5.18))
  const shake = (.012 + .027 * pull) * Math.sin(t * 32) * (.66 + .34 * Math.cos(t * 12))
  const swing = grip * (.16 * Math.exp(-1.3 * t) * Math.sin(5.15 * t)
    + .087 * Math.sin(2.42 * t) + .025 * Math.sin(3.88 * t))
  return { breath, pull, look, squeeze, shake, swing, t }
}

export function sheetSize(width: number, height: number) {
  const narrow = width / height <= 1.13
  const w = narrow ? Math.min(width * .69, height * .5) : Math.min(width * .435, height * .71, 730)
  const h = w * (narrow ? 1.02 : .64)
  return { width, height, w, h, cx: width * (narrow ? .395 : .522), cy: height * (narrow ? .416 : .49) }
}

export function albumFrame(box: ReturnType<typeof sheetSize>, v: number, index: number, count: number, turn: number, direction: number, seconds = 0) {
  const { width, height, w, h, cx, cy } = box
  const arrive = smooth(ALBUM.enter, ALBUM.catch - .08, v)
  const rise = height * (1 - arrive) * .78
  const load = smooth(ALBUM.release, ALBUM.release + .17, v)
  const start = ALBUM.release + .14
  const detach = clamp01((v - start) / (ALBUM.cover - start))
  const surface = detach > 0 ? paperSurface(detach, h / w) : undefined
  const zoom = smooth(.61, 1, detach)
  const open = smooth(ALBUM.open, ALBUM.end, v)
  const slip = pulse(turn, .055, .31, .62)
  const caught = pulse(turn, .6, .7, .85) - .36 * pulse(turn, .8, .88, 1)
  const jolt = caught + pulse(v, ALBUM.catch - .08, ALBUM.catch - .045, ALBUM.catch)
  const grab = smooth(ALBUM.catch - .105, ALBUM.catch - .06, v)
  const openFingers = smooth(.01, .11, turn) - smooth(.53, .645, turn)
  const drop = smooth(.14, .255, detach)
  const grip = grab * (1 - openFingers) * (1 - drop)
  const idle = hangingMotion(seconds, grip)
  const pivot = smooth(.08, .93, turn)
  const active = mod(index + (pivot >= .5 ? direction : 0), count)

  // A fan of overlapping sheets, tangent to the central one. The distant
  // sheets fade before wrapping so the loop works in both directions.
  function sheet(slot: number) {
    const d = Math.abs(slot)
    const center = 1 - smooth(0, .85, d)
    const fall = pulse(detach, 0, .54, 1)
    const scale = 1 - .125 * Math.min(d, 2.5) + center * zoom * (Math.max(width / w, height / h) * 1.03 - 1)
    const angle = slot * .249 + center * ((.077 * load + .025 * jolt + .037 * idle.swing + .008 * idle.pull)
      * (1 - detach) + .128 * pulse(detach, 0, .25, .6) - .16 * pulse(detach, .4, .675, .94))
    const x = lerp(cx - .113 * w * d ** 1.52 - .045 * w * center * fall, width / 2, center * zoom)
    const y = lerp(cy + .765 * h * slot + rise
      + h * center * ((.044 * load + .025 * jolt + .007 * idle.pull) * (1 - detach) + .27 * fall), height / 2, center * zoom)
    const opacity = arrive * (1 - smooth(1.7, Math.min(2.94, count / 2), d)) * (1 - (1 - center) * smooth(0, .48, load))
    const cos = Math.cos(angle) * scale
    const sin = Math.sin(angle) * scale
    // A small radius on the paper means contact is just inside the square corner.
    const inset = Math.min(4, w * .006)
    const corner = center && surface ? surface.point(1 - inset / w, inset / h) : null
    const px = corner ? corner.x * w : w / 2 - inset
    const py = corner ? corner.y * w : inset - h / 2
    return {
      x, y, angle, scale, d, opacity,
      cornerX: x + cos * px - sin * py,
      cornerY: y + sin * px + cos * py,
    }
  }
  const sheets = Array.from({ length: count }, (_, i) =>
    sheet(mod(i - index - pivot * direction + count / 2, count) - count / 2))

  // Let go first, fall clear of the old edge, reach for the incoming one.
  // From contact on, the wrist travels with that sheet, including overshoot.
  const next = sheets[mod(index + direction, count)]
  const old = sheets[index]
  const middle = sheet(0)
  const follow = smooth(.04, .26, turn)
  const reach = smooth(.36, .62, turn)
  const extent = Math.min(height * .49, width * .48)
  const hand: Catch = {
    x: lerp(lerp(old.cornerX, middle.cornerX + extent * .075, follow), next.cornerX, reach) / width,
    y: (lerp(lerp(old.cornerY, middle.cornerY, follow), next.cornerY, reach)
      + extent * (.205 * pulse(turn, .1, .51, .62) - .26 * (1 - arrive)) - rise) / height,
    height: extent / height,
    weight: smooth(ALBUM.enter - .08, ALBUM.catch - .17, v) * (1 - smooth(ALBUM.cover, ALBUM.open, v)),
    grip, slip, jolt, strain: load * (1 - drop), drop, idle,
  }
  // The wrist leaves on the corner's tangent. Once airborne, keep a little
  // sideways momentum and accelerate downwards independently of the paper.
  if (detach > .14) {
    const dt = Math.min(.51, detach - .14)
    const freeX = cx + w * (.443 - .108 * h / w - .21 * dt)
    const freeY = cy - .24 * h + .55 * w * dt + (height - cy + .24 * h) * (dt / .415) ** 2
    hand.x = lerp(hand.x, freeX / width, smooth(0, .072, dt))
    hand.y = lerp(hand.y, freeY / height, smooth(0, .15, dt))
  }
  return { sheets, active, hand, arrive, load, detach, zoom, open, surface }
}

export function albumClock(count: number) {
  let index = 0
  let elapsed = 0
  let direction = 0
  let turn = 0
  let hanging = 0
  return {
    move(step: number, reduced: boolean) {
      if (direction) return
      elapsed = 0
      if (reduced) index = mod(index + step, count)
      else direction = step
    },
    tick(v: number, dt: number, auto: boolean) {
      const reading = v >= ALBUM.catch - .06 && v <= ALBUM.release
      const before = turn
      if (v >= ALBUM.catch - .06 && v < ALBUM.end) hanging += Math.min(dt, .12)
      else hanging = 0
      if (direction) {
        // If the visitor scrolls during a turn, settle before detachment.
        const leave = Math.max(smooth(ALBUM.release, ALBUM.release + .14, v), 1 - smooth(ALBUM.enter, ALBUM.catch - .06, v))
        turn = clamp01(Math.max(leave, turn + dt / TURN_SECONDS))
        if (before < .62 && turn >= .62) hanging = (turn - .62) * TURN_SECONDS
        if (turn === 1) {
          index = mod(index + direction, count)
          turn = direction = 0
        }
      } else if (auto && reading) {
        elapsed += dt
        if (elapsed >= READ_SECONDS) this.move(1, false)
      } else if (!reading) elapsed = 0
      return { index, turn, direction, hanging, progress: elapsed / READ_SECONDS, reading }
    },
  }
}
