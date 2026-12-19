import { ALBUM, CHANGE, PORTAL, STAND_UP, STOP_AT, TOTAL, advance, clamp01, lerp, smooth } from './direct.ts'

export type Hold = { a: number; b: number; pace: number }
export const MAX_STRIDES = 2.45 // walk cycles per second
export const MAX_SPEED = 1.5 // viewport heights per second
const BUFFER = 0.75 // seconds of wheel input at the local speed limit

const stop = (k: keyof typeof STOP_AT) => [STOP_AT[k][0] - 0.12, STOP_AT[k][1] + 0.14] as const
export const W = {
  hero: [0, 0.85],
  oggi: [0.62, 1.5],
  gioco: [2.95, 4.05],
  codice: [4.38, 5.4],
  onnipotente: [5.55, STAND_UP + .3],
  atm: stop('atm'),
  invision: stop('invision'),
  finale: [TOTAL - 0.85, TOTAL],
} as const

// Only bridge gaps between legible frames. Leave room to scroll freely
// within each title and to operate the carousel while it is suspended.
const readings = [
  [0, W.hero[1] - .3],
  [W.oggi[0] + .3, PORTAL.fill[0]],
  [PORTAL.fill[1] + .14, PORTAL.open[0] - .14],
  [W.gioco[0] + .4, W.gioco[1] - .3],
  [W.codice[0] + .4, W.codice[1] - .3],
  [W.onnipotente[0] + .45, W.onnipotente[1] - .3],
  STOP_AT.atm, STOP_AT.invision,
  [ALBUM.catch, ALBUM.release],
  [W.finale[0] + .44, TOTAL],
] as const

export function readingTarget(v: number, direction: number) {
  if (!direction) return
  for (let i = 1; i < readings.length; i++) {
    if (v <= readings[i - 1][1]) return
    if (v >= readings[i][0]) continue
    const [a, b] = readings[direction > 0 ? i : i - 1]
    return a === 0 ? 0 : (a + b) / 2
  }
}

// Commit to a direction at the threshold. Only elapsed time advances
// the change, including while a finger rests on the screen.
export function roomPassage() {
  const [start, end] = CHANGE
  let direction = 0
  return (prev: number, next: number, dt: number, skip: boolean) => {
    if (skip) {
      direction = 0
      return
    }
    if (!direction) {
      if (prev <= start && next > start) direction = 1
      else if (prev >= end && next < end) direction = -1
      else if (prev > start && prev < end) {
        // A restored scroll position or an interrupted map trip.
        direction = Math.sign(next - prev) || (prev < (start + end) / 2 ? -1 : 1)
      } else return
    }
    const from = Math.max(start, Math.min(end, prev))
    const v = Math.max(start, Math.min(end, from + direction * dt * (end - start) / 1.04))
    const done = direction > 0 ? v === end : v === start
    const landing = done ? readingTarget(v, direction) : undefined
    if (done) direction = 0
    return { v, landing }
  }
}

// Feather the speed limits on the way into and out of each reading window.
export function pacing(v: number, holds: Hold[], direction = 0) {
  let pace = MAX_SPEED
  let lead = 0.44
  for (const { a, b, pace: limit } of holds) {
    if (b <= a) continue
    const reading = Math.max(0.18, limit)
    // A flick just before a slow passage should not queue the entire passage.
    const gap = direction * (direction > 0 ? a - v : b - v)
    if (gap > 0) lead = Math.min(lead, gap + reading * BUFFER)
    if (v <= a - 0.09 || v >= b + 0.09) continue
    const weight = smooth(a - 0.09, a, v) * (1 - smooth(b, b + 0.09, v))
    pace = Math.min(pace, lerp(MAX_SPEED, reading, weight))
  }
  return { pace, lead: Math.min(lead, pace * BUFFER) }
}

// Bound Lenis' target by the distance the avatar can cover, including on stairs.
export function wheelDelta(v: number, target: number, delta: number, holds: Hold[]) {
  const dir = Math.sign(delta)
  const { lead } = pacing(v, holds, dir)
  const edge = advance(v, dir * lead, BUFFER, MAX_STRIDES)
  const queued = (target - v) * dir
  // On reversal cancel the old target before applying the new notch.
  const room = (edge - v) * dir - Math.max(0, queued)
  return dir * (Math.max(0, Math.min(Math.abs(delta), room)) - Math.min(0, queued))
}

// A fifth-degree camera move starts and ends with zero speed and acceleration.
export function glide(p: number) {
  const x = clamp01(p)
  return x * x * x * (10 + x * (6 * x - 15))
}

export const tripDuration = (from: number, to: number) =>
  0.68 + 1.28 * Math.sqrt(clamp01(Math.abs(to - from) / TOTAL))

// Velocity in viewport heights per second is filtered separately from position.
// This way lighting and camera inertia can coast without moving the text or the feet.
export function flowAt(speed: number, delta: number, dt: number) {
  const target = Math.tanh(2.4 * delta / Math.max(dt, 0.001))
  const rate = Math.abs(target) > Math.abs(speed) ? 11 : 6
  const flow = lerp(speed, target, 1 - Math.exp(-rate * dt))
  return Math.abs(flow) < 0.0001 ? 0 : flow
}
