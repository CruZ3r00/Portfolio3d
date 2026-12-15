import { TOTAL, clamp01, lerp, smooth } from './direct.ts'

export type Hold = { a: number; b: number; pace: number }
export const LEAD = 0.12

// Feather the speed limits on the way into and out of each reading window.
// The wheel's buffer shrinks with the pace so a last notch cannot queue seconds of motion.
export function pacing(v: number, holds: Hold[]) {
  let pace = Infinity
  for (const { a, b, pace: limit } of holds) {
    if (b <= a || v <= a - 0.09 || v >= b + 0.09) continue
    const weight = smooth(a - 0.09, a, v) * (1 - smooth(b, b + 0.09, v))
    pace = Math.min(pace, lerp(1, Math.max(0.038, limit), weight))
  }
  return { pace, lead: Math.min(LEAD, pace * 0.41) }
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
