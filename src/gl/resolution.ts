// Spend the extra pixels on small, dense displays. Bound the total number of
// pixels in each render target on larger phones and tablets.
export function pixelRatio(w: number, h: number, dpr = devicePixelRatio) {
  const compact = Math.min(w, h) <= 740
  const limit = compact ? Math.min(2.5, Math.sqrt(2_000_000 / Math.max(w * h, 1))) : 1.75
  return Math.max(1, Math.min(dpr, limit))
}
