import type { Fold } from './world/paper'
import type { Catch } from './world/album'

// Shared between the page (GSAP writes) and the 3D world (reads every frame).
// v is the raw scroll playhead; lv is the eased one that the world and the portal panel both follow.
export const track = {
  v: 0, lv: 0, flow: 0, reduced: false,
  redraw: undefined as (() => void) | undefined,
  album: undefined as ((v: number, dt: number) => void) | undefined,
  fold: undefined as Fold | undefined,
  hand: undefined as Catch | undefined,
}

// Normalised pointer, -1..1, only tracked on fine pointers.
export const pointer = { x: 0, y: 0, active: false }
