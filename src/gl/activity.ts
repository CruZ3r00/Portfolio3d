// The menu covers both the film and the standalone WebGL canvases.
// Keep their last frame, and wake them without recreating their contexts.
export const paused = () => document.hidden || document.documentElement.hasAttribute('data-menu')

export function setMenuOpen(open: boolean) {
  document.documentElement.toggleAttribute('data-menu', open)
  document.dispatchEvent(new Event('fm:menu'))
}

export function onActivity(change: () => void) {
  document.addEventListener('fm:menu', change)
  document.addEventListener('visibilitychange', change)
  return () => {
    document.removeEventListener('fm:menu', change)
    document.removeEventListener('visibilitychange', change)
  }
}
