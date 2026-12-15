/** A block laid out at [top, top + h] that must sit inside [min, max]: the scale and the y of its
 *  transform origin (px from its top) that keep it as near to its place as the room allows. */
export function fitBox(top: number, h: number, min: number, max: number) {
  let s = Math.max(0.5, Math.min(1, (max - min) / h))
  const place = () => Math.min(Math.max(top, min), max - s * h)
  let at = place()
  // a block that fits but sits out of the room is moved by a scale a hair under 1 about a far origin
  if (s === 1 && Math.abs(at - top) > 0.5) {
    s = 0.995
    at = place()
  }
  return { s, originY: s < 1 ? (at - top) / (1 - s) : 0 }
}
