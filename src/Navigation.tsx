import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import type Lenis from 'lenis'
import { setMenuOpen } from './gl/activity'
import { pointer } from './track'
import { PATHS, other, remember, type Lang, type Page } from './i18n'

const copy = {
  it: {
    pages: { '': 'Il film', servizi: 'Servizi', lavori: 'Lavori', contatti: 'Contatti' },
    open: 'Apri menu', close: 'Chiudi menu', nav: 'Navigazione principale',
    write: 'Scrivimi', email: 'Scrivimi un’email', switch: 'Italiano',
  },
  en: {
    pages: { '': 'The film', servizi: 'Services', lavori: 'Work', contatti: 'Contact' },
    open: 'Open menu', close: 'Close menu', nav: 'Main navigation',
    write: 'Write to me', email: 'Email me', switch: 'English',
  },
} satisfies Record<Lang, unknown>

export const EMAIL = 'filippomanzini02@outlook.com'
export const LINKEDIN = 'https://www.linkedin.com/in/filippo-manzini-b45519331/'
export const GITHUB = 'https://github.com/CruZ3r00'

export function Arrow({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d="M4 20 20 4M5 4h15v15" />
  </svg>
}

function Message() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5h16v11H9l-5 4z" />
  </svg>
}

export function Cursor() {
  const cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
    const html = document.documentElement
    const dot = cursor.current!
    const qx = gsap.quickTo(dot, 'x', { duration: 0.16, ease: 'power3' })
    const qy = gsap.quickTo(dot, 'y', { duration: 0.16, ease: 'power3' })
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer.active = true
      pointer.x = (e.clientX / innerWidth) * 2 - 1
      pointer.y = -((e.clientY / innerHeight) * 2 - 1)
      qx(e.clientX)
      qy(e.clientY)
      html.removeAttribute('data-away')
    }
    const onOver = (e: PointerEvent) => html.toggleAttribute('data-hot', !!(e.target as Element).closest?.('a, button, summary'))
    const onLeave = (e: PointerEvent) => {
      if (e.relatedTarget) return
      pointer.active = false
      html.setAttribute('data-away', '')
    }
    // any mouse bends the backdrop, even where the media queries say coarse (remote desktops, touch laptops)
    addEventListener('pointermove', onMove)
    if (fine) {
      html.setAttribute('data-away', '')
      html.classList.add('has-cursor')
      addEventListener('pointerover', onOver)
      document.addEventListener('pointerout', onLeave)
    }

    return () => {
      qx.tween.kill()
      qy.tween.kill()
      html.classList.remove('has-cursor')
      removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerout', onLeave)
      removeEventListener('pointermove', onMove)
    }
  }, [])
  return <div className="cursor" ref={cursor} aria-hidden="true" />
}

type Props = {
  lang: Lang
  page: Page
  lenis: RefObject<Lenis | null>
  onOpen?: () => void
}

export default function Navigation({ lang, page, lenis, onOpen }: Props) {
  const [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const t = copy[lang]
  const to = other(lang)
  const contact = page === 'contatti'
  useLayoutEffect(() => {
    if (!open) return
    const engine = lenis.current
    setMenuOpen(true)
    engine?.stop()
    const behind = Array.from(host.current!.parentElement!.children)
      .filter((n): n is HTMLElement => n instanceof HTMLElement && n !== host.current && !n.inert)
    behind.forEach(n => n.inert = true)
    const close = () => setOpen(false)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close()
        button.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', escape)
    window.addEventListener('pagehide', close)
    return () => {
      window.removeEventListener('keydown', escape)
      window.removeEventListener('pagehide', close)
      behind.forEach(n => n.inert = false)
      engine?.start()
      setMenuOpen(false)
    }
  }, [open, lenis])
  return (
    <div ref={host}>
      <header className="bar">
        <button ref={button} className="mark" type="button" aria-expanded={open} aria-controls="menu"
          aria-label={open ? t.close : t.open} onClick={() => {
            if (!open) onOpen?.()
            setOpen(!open)
          }}>
          <span>FM</span><i /><i />
        </button>
        <div className="bar__end">
          <a className="btn btn--ghost lang" href={PATHS[to][page]} hrefLang={to} lang={to} aria-label={copy[to].switch}
            onClick={() => remember(to)}>
            <span data-on={lang === 'it' || undefined}>IT</span><span data-on={lang === 'en' || undefined}>EN</span>
          </a>
          {/* on the contact page itself the same button opens the email */}
          <a className="btn btn--ghost btn--icon" href={contact ? 'mailto:' + EMAIL : PATHS[lang].contatti}
            aria-label={contact ? t.email : t.write} title={contact ? t.email : t.write}>
            <Message />
          </a>
        </div>
      </header>
      <nav id="menu" className="menu" aria-label={t.nav} data-open={open || undefined}>
        <div className="menu__links">
          {(Object.keys(t.pages) as Page[]).map(key => (
            <a key={key} href={PATHS[lang][key]} aria-current={key === page ? 'page' : undefined}>
              {t.pages[key]} <Arrow />
            </a>
          ))}
        </div>
      </nav>
      <Cursor />
    </div>
  )
}
