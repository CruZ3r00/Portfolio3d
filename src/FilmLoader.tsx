import { useEffect, useState } from 'react'
import type { Lang } from './i18n'

const key = 'fm-film-seen'

// Runs before first paint. If the JS entry itself fails, release the
// prerendered page independently of React. No script means no overlay.
export const introScript = `(function(){
  try { if (sessionStorage.getItem('${key}')) return } catch {}
  const html = document.documentElement;
  html.setAttribute('data-loading', '');
  setTimeout(() => html.removeAttribute('data-loading'), 15000);
})()`

export default function FilmLoader({ lang, done }: { lang: Lang; done: boolean }) {
  const [dismissed, setDismissed] = useState(false)
  const [removed, setRemoved] = useState(false)
  const leaving = done || dismissed

  useEffect(() => {
    const html = document.documentElement
    if (!html.hasAttribute('data-loading')) {
      const frame = requestAnimationFrame(() => setRemoved(true))
      return () => cancelAnimationFrame(frame)
    }
    if (leaving) {
      try { sessionStorage.setItem(key, '1') } catch { /* private browsing */ }
      const timer = setTimeout(() => {
        html.removeAttribute('data-loading')
        setRemoved(true)
      }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320)
      return () => clearTimeout(timer)
    }
    const skip = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') setDismissed(true)
    }
    const timeout = setTimeout(() => setDismissed(true), 12000)
    window.addEventListener('keydown', skip)
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('keydown', skip)
    }
  }, [leaving])

  if (removed) return null
  return (
    <div className="loader" data-exit={leaving || undefined}>
      <svg viewBox="-500 -350 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <path id="contour" vectorEffect="non-scaling-stroke"
            d="M-91 14C-107-28-76-42-49-43S3-76 39-66S101-36 90-7S55 19 52 41S6 75-24 60S-80 54-91 14Z" />
        </defs>
        {Array.from({ length: 28 }, (_, i) => <use key={i} href="#contour"
          transform={`rotate(${i * 3}) scale(${1 + i * .29})`} />)}
        <use className="loader__wave" href="#contour" />
      </svg>
      <span aria-hidden="true">FM<i>.</i></span>
      <p role="status">{lang === 'it' ? 'Caricamento' : 'Loading'}</p>
      <button type="button" onClick={() => setDismissed(true)}>{lang === 'it' ? 'Salta' : 'Skip'}</button>
    </div>
  )
}
