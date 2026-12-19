import { STATIONS, clamp01, smooth } from './direct.ts'

// Freeze the tram with its doors open for the reduced motion still.
export function stillAt(x: number) {
  return x === STATIONS.atm ? 2.2 : 0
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

export const readingAt = (v: number) => smooth(3.91, 4.1, v)

// Someone called him: he stops, looks over one shoulder, then the other, and goes back to the game.
export const PEEK = 3.6
export function peekAt(age: number) {
  return {
    weight: smooth(0, .3, age) * (1 - smooth(2.95, PEEK, age)),
    yaw: .72 * smooth(.12, .62, age) - 2.35 * smooth(1.2, 1.95, age) + .16 * smooth(2.2, 2.45, age) + 1.47 * smooth(2.85, PEEK, age),
  }
}

// The editor advances 12 lines in 7.5 seconds. Check the preview on
// the blank lines, then lean back in and resume typing.
export function typingAt(t: number) {
  const beat = t % 7.5
  const check = pulse(beat, 1.08, 1.56, 2.1) + pulse(beat, 5.98, 6.58, 7.19)
  const glance = pulse(beat, 3.44, 3.83, 4.26)
  const key = (side: number) => (1 - check) * (.5 + .5 * Math.sin(24 * t + side * 1.42 + 1.2 * Math.sin(5 * t))) ** 2
  return { check, glance, left: key(1), right: key(-1) }
}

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
