// Spend the extra pixels on small, dense displays. Bound the total number of
// pixels in each render target on larger phones and tablets.
export function pixelRatio(w: number, h: number, dpr = devicePixelRatio) {
  const compact = Math.min(w, h) <= 740
  const limit = compact ? Math.min(2.5, Math.sqrt(2_000_000 / Math.max(w * h, 1))) : 1.75
  return Math.max(1, Math.min(dpr, limit))
}

// Keep text at native resolution. Only the film's render targets adapt.
export function filmRatio(w: number, h: number, dpr = devicePixelRatio) {
  const budget = Math.min(w, h) <= 740 ? 1_300_000 : 2_500_000
  return Math.min(dpr, 2, Math.sqrt(budget / Math.max(1, w * h)))
}

export function frameBudget() {
  let elapsed = 0
  let frames = 0
  let late = 0
  let stable = 0
  return (dt: number, ratio: number, maximum: number) => {
    // Ignore pauses, and don't resize the buffers for a single slow upload.
    if (dt <= 0 || dt > .5) return ratio
    elapsed += dt
    frames++
    if (dt > .023) late++
    if (elapsed < .75 || frames < 5) return ratio
    const slow = late > frames * .25
    stable = late < frames * .03 ? stable + elapsed : 0
    elapsed = frames = late = 0
    if (slow) return Math.min(maximum, Math.max(Math.min(1, maximum * .7), ratio * .78))
    if (stable < 4) return ratio
    stable = 0
    return Math.min(maximum, ratio * 1.1)
  }
}
