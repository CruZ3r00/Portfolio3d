import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import type Lenis from 'lenis'
import { pointer } from './track'

const pages = [
  { href: '/', label: 'Il film' },
  { href: '/servizi/', label: 'Servizi' },
  { href: '/lavori/', label: 'Lavori' },
  { href: '/contatti/', label: 'Contatti' },
] as const

export const CONTACTS = '/contatti/'
export const EMAIL = 'filippomanzini02@outlook.com'
export const LINKEDIN = 'https://www.linkedin.com/in/filippo-manzini-b45519331/'
export const GITHUB = 'https://github.com/CruZ3r00'

export function Arrow({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
    <path d="M4 20 20 4M5 4h15v15" />
  </svg>
}

function Cursor() {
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
  current: (typeof pages)[number]['href']
  lenis: RefObject<Lenis | null>
  onOpen?: () => void
}

export default function Navigation({ current, lenis, onOpen }: Props) {
  const [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const contact = current === CONTACTS
  useLayoutEffect(() => {
    if (!open) return
    const engine = lenis.current
    engine?.stop()
    const html = document.documentElement
    html.setAttribute('data-menu', '')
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
      html.removeAttribute('data-menu')
      engine?.start()
    }
  }, [open, lenis])
  return (
    <div ref={host}>
      <header className="bar">
        <button ref={button} className="mark" type="button" aria-expanded={open} aria-controls="menu"
          aria-label={open ? 'Chiudi menu' : 'Apri menu'} onClick={() => {
            if (!open) onOpen?.()
            setOpen(!open)
          }}>
          <span>FM</span><i /><i />
        </button>
        <a className="btn btn--ghost" href={contact ? '/lavori/' : CONTACTS}>
          {contact ? 'Lavori' : 'Scrivimi'} <Arrow />
        </a>
      </header>
      <nav id="menu" className="menu" aria-label="Navigazione principale" data-open={open || undefined}>
        <div className="menu__links">
          {pages.map(({href, label}, i) => (
            <a key={href} href={href} aria-current={current === href ? 'page' : undefined}>
              <span aria-hidden="true">0{i + 1}</span> {label} <Arrow />
            </a>
          ))}
        </div>
      </nav>
      <Cursor />
    </div>
  )
}
