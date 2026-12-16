import { smooth } from './direct.ts'

// Coordinates are in sheet widths, +y down and +z towards the viewer.
// Integrate the tangent of an arc instead of scaling a plane through zero.
// Its axis runs diagonally from the loaded corner and straightens as the
// sheet springs open. The same surface is sampled by the mesh and the palm.
export function paperSurface(t: number, aspect: number) {
  const flex = smooth(0, .34, t) * (1 - smooth(.46, .74, t))
  const rebound = smooth(.58, .76, t) * (1 - smooth(.76, .94, t))
  const pull = smooth(0, .17, t) * (1 - smooth(.17, .45, t))
  const curvature = 3.32 * flex - .86 * rebound
  const axis = -.36 + .57 * smooth(.18, .64, t)
  const ax = Math.cos(axis), ay = Math.sin(axis)
  const yaw = Math.PI * smooth(.14, .735, t) + .088 * rebound
  const tip = .19 * pull - .21 * flex + .09 * rebound
  const cp = Math.cos(tip), sp = Math.sin(tip)

  function point(u: number, v: number) {
    const x = u - .5, y = (v - .5) * aspect
    const s = x * ax + y * ay
    const arc = s * curvature
    const shift = Math.abs(curvature) > .0001 ? Math.sin(arc) / curvature - s : 0
    const corner = u ** 4 * (1 - v) ** 3 * pull
    const bx = x + ax * shift - .034 * corner
    const by = y + ay * shift + .105 * corner + .038 * pull * (1 - 4 * x * x)
    const bz = (Math.abs(curvature) > .0001 ? (1 - Math.cos(arc)) / curvature : 0)
      + .105 * corner + .043 * (flex + rebound) * Math.sin(5.5 * y - 10 * t + 3 * x)
    // The top edge leads. The free bottom corner twists and catches up.
    const a = yaw - (.82 * flex - .32 * rebound) * y
    const cos = Math.cos(a), sin = Math.sin(a)
    const z = bx * sin + bz * cos
    const depth = z * cp + by * sp
    const perspective = 1 / (1 - depth / 2.85)
    return {
      x: (bx * cos - bz * sin) * perspective,
      y: (by * cp - z * sp) * perspective,
      z: depth * perspective,
    }
  }
  return { point, yaw }
}

export type Fold = {
  face: HTMLElement
  surface: ReturnType<typeof paperSurface>
  x: number
  y: number
  angle: number
  width: number
  aspect: number
  progress: number
}
