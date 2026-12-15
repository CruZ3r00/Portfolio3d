import { TOTAL, advance } from './world/direct.ts'
import { LEAD } from './world/motion.ts'

// Distances in viewport heights. At full wheel lead, chase closes the gap at 5 * LEAD per second.
const MAX_SPEED = 5 * LEAD
const DECAY = 0.62 // seconds

export function touchMotion() {
  let down = false
  let last = 0
  let pending = 0
  let velocity = 0

  function cancel() {
    down = false
    pending = velocity = 0
  }

  return {
    cancel,
    start(time: number) {
      cancel()
      down = true
      last = time
    },
    move(distance: number, time: number) {
      if (!down) return
      const dt = Math.max(8, time - last)
      last = time
      if (distance * pending < 0) pending = 0
      pending += distance
      // Measure the finger before applying the speed limit. A fast swipe still
      // has momentum when released over a slow passage or on the stairs.
      const speed = distance * 1000 / dt
      const weight = velocity * speed <= 0 ? 1 : 1 - Math.exp(-dt / 42)
      velocity += (speed - velocity) * weight
    },
    end(time: number) {
      if (!down) return
      down = false
      if (time - last > 100 || Math.abs(velocity) < 0.24) velocity = 0
      velocity = Math.max(-4, Math.min(4, velocity))
    },
    step(v: number, dt: number, maxStrides: number, pace: number) {
      if (dt <= 0 || (!pending && (down || !velocity))) return
      // Bridge gaps between touch events on high refresh rate screens. Discard
      // excess input beyond this short buffer, including at the slower stops.
      const drag = Math.sign(pending) * Math.min(Math.abs(pending), MAX_SPEED * dt)
      pending = Math.sign(pending) * Math.min(Math.abs(pending - drag), MAX_SPEED * 0.06)
      let distance = drag
      if (!down && velocity) {
        const decay = Math.exp(-dt / DECAY)
        distance += velocity * DECAY * (1 - decay)
        velocity *= decay
        if (Math.abs(velocity) < 0.04) velocity = 0
      }
      if (!distance) return
      const next = advance(v, distance, dt, maxStrides, Math.min(MAX_SPEED, pace))
      // A finger can reverse at either edge without lifting.
      if (next <= 0 || next >= TOTAL) pending = velocity = 0
      return Math.max(0, Math.min(TOTAL, next))
    },
  }
}
