import { useEffect, useState } from 'react'
import type { Lang } from './i18n'

// Each document starts its own intro before paint. Release the static
// page even if the React entry fails to download.
export const introScript = `document.documentElement.setAttribute('data-loading','');
setTimeout(()=>document.documentElement.removeAttribute('data-loading'),15000)`

const contour = 'M-91 14C-107-28-76-42-49-43S3-76 39-66S101-36 90-7S55 19 52 41S6 75-24 60S-80 54-91 14Z'

export default function FilmLoader({ lang, done = true }: { lang: Lang; done?: boolean }) {
  const [minimum, setMinimum] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [removed, setRemoved] = useState(false)
  const leaving = dismissed || (minimum && done)

  useEffect(() => {
    if (removed) return
    const html = document.documentElement
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (leaving || !html.hasAttribute('data-loading')) {
      const timer = setTimeout(() => {
        html.removeAttribute('data-loading')
        setRemoved(true)
      }, reduced ? 0 : 320)
      return () => clearTimeout(timer)
    }

    // Keep the intro visible even on a fully cached language switch.
    const show = setTimeout(() => setMinimum(true), reduced ? 350 : 850)
    const timeout = setTimeout(() => setDismissed(true), 12000)
    const skip = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Tab') setDismissed(true)
    }
    window.addEventListener('keydown', skip)
    return () => {
      clearTimeout(show)
      clearTimeout(timeout)
      window.removeEventListener('keydown', skip)
    }
  }, [leaving, removed])

  if (removed) return null
  return (
    <div className="loader" data-exit={leaving || undefined} data-lenis-prevent="">
      <svg viewBox="-500 -350 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 28 }, (_, i) => <path key={i} d={contour}
          transform={`rotate(${i * 3}) scale(${1 + i * .29})`} />)}
        <path className="loader__wave" d={contour} />
      </svg>
      <span aria-hidden="true">FM<i>.</i></span>
      <p role="status">{lang === 'it' ? 'Caricamento' : 'Loading'}</p>
      <button type="button" onClick={() => setDismissed(true)}>{lang === 'it' ? 'Salta' : 'Skip'}</button>
    </div>
  )
}
