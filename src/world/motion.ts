import { TOTAL, advance, clamp01, lerp, smooth } from './direct.ts'

export type Hold = { a: number; b: number; pace: number }
export const MAX_STRIDES = 2.45 // walk cycles per second
export const MAX_SPEED = 1.5 // viewport heights per second
const BUFFER = 0.75 // seconds of wheel input at the local speed limit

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
