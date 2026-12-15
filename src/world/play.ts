import { STATIONS, clamp01, smooth } from './direct.ts'

// For reduced motion, choose readable poses rather than freezing a turn
// edge-on or hiding the plate under the lid.
export function stillAt(x: number) {
  if (x === STATIONS.uni) return 0.6
  if (x === STATIONS.lavoro) return 1.35
  return 0
}

// One clock for the child, the controller, the CRT and its spill light.
// The last, longest jump earns a little double kick before the next run.
export const ROUND = 9.6
export const jumps = [
  { start: 0.85, duration: 0.84 },
  { start: 2.62, duration: 0.78 },
  { start: 4.34, duration: 0.94 },
  { start: 6.26, duration: 1.12 },
]

// The scroll cues the hop onto the tall chair. Finish the movement in
// real time even when a wheel notch leaves the scroll midway through it.
export function seatPhase(previous: number, cue: number, dt: number) {
  return clamp01(previous + (cue >= 0.25 ? dt / 0.72 : -dt / 0.54))
}

function pulse(x: number, start: number, peak: number, end: number) {
  return smooth(start, peak, x) * (1 - smooth(peak, end, x))
}

export const readingAt = (v: number) => smooth(4.09, 4.52, v)

export function playAt(seconds: number, reading = 0) {
  const t = seconds % ROUND
  const phase = t / ROUND * Math.PI * 2
  let step = 0
  while (step < jumps.length - 1 && t >= jumps[step + 1].start - 0.55) step++
  const { start, duration } = jumps[step]
  const dt = t - start
  const u = clamp01(dt / duration)
  const land = dt - duration
  const arc = 4 * u * (1 - u)
  const bonus = step === jumps.length - 1
  const gather = pulse(dt, -0.5, -0.11, 0.14)
  const press = pulse(dt, -0.14, -0.025, 0.14)
  const spring = pulse(dt, -0.06, 0.18, duration * 0.9)
  const impact = pulse(land, -0.04, 0.09, 0.34)
  const collect = dt - duration * 0.5
  const glint = pulse(collect, 0, 0.08, 0.44)
  const cheer = bonus ? pulse(land, 0.18, 0.55, 1.55) : 0
  const kick = bonus ? pulse(land, 0.22, 0.52, 0.85) + 0.68 * pulse(land, 0.68, 0.9, 1.24) : 0

  const gaze = 0.07 * gather - 0.12 * arc + 0.025 * impact
  const steer = Math.sin(phase * 2 - 0.4) * 0.7 + Math.sin(phase * 3 + 0.7) * 0.3
  const swing = Math.sin(phase * 6 + 0.35 * Math.sin(phase * 2)) * (0.65 + 0.35 * Math.cos(phase))
  const active = 1 - reading
  return {
    t, phase, step, u, sincePress: dt, reading,
    gaze: gaze * active, glint: glint * active, gather: gather * active,
    press: press * active, spring: spring * active, impact: impact * active,
    cheer: cheer * active, kick: kick * active, steer: steer * active, swing: swing * active,
  }
}

export type Play = ReturnType<typeof playAt>

// Presentation cues shared by the miniature mechanisms and the avatar.
export function selectionAt(t: number) {
  const step = t * 0.48 + 0.34
  const phase = step % 1
  const pick = [1, 3, 0, 2][Math.floor(step) % 4]
  const score = smooth(0.32, 0.5, phase) * (1 - smooth(0.7, 0.94, phase))
  const deal = smooth(0.49, 0.82, phase)
  return { phase, pick, score, deal }
}

export function serviceAt(t: number) {
  const cycle = (t + 1.3) % 5.4
  const order = smooth(0, 1.34, cycle) * (1 - smooth(4.5, 5.25, cycle))
  const serve = smooth(1.15, 2.26, cycle) * (1 - smooth(3.6, 4.52, cycle))
  return { order, serve }
}

// Brake at each end of the little track. The doors only move after the
// wheels have come to rest, and close before the return journey.
export function tramAt(t: number) {
  const lap = (t + 0.96) / 4.2
  const phase = lap % 1
  const sign = Math.floor(lap) % 2 ? -1 : 1
  const run = smooth(0, 0.56, phase)
  const door = smooth(0.58, 0.68, phase) * (1 - smooth(0.84, 0.95, phase))
  const brake = pulse(phase, 0.4, 0.54, 0.64)
  return { position: sign * (2 * run - 1), door, pitch: sign * (pulse(phase, 0, 0.12, 0.28) - brake) }
}
