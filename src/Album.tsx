import { useLayoutEffect, useRef, useState } from 'react'
import { Arrow } from './Navigation'
import { PATHS, type Lang } from './i18n'
import { track } from './track'
import type { portfolio } from './work'
import { albumClock, albumFrame, sheetSize } from './world/album'
import { ALBUM, smooth } from './world/direct'

const copy = {
  it: { title: 'Altri progetti', next: 'Successivo', prev: 'Precedente', stop: 'Pausa', play: 'Riprendi', all: 'Tutti i lavori', end: 'Si atterra!' },
  en: { title: 'More projects', next: 'Next', prev: 'Previous', stop: 'Pause', play: 'Resume', all: 'All work', end: 'Touchdown!' },
}
const number = (i: number) => String(i).padStart(2, '0')
type Props = { lang: Lang; cards: ReturnType<typeof portfolio>['archive']; load: boolean }

export default function Album({ lang, cards, load }: Props) {
  const t = copy[lang]
  const root = useRef<HTMLElement>(null)
  const paper = useRef<(HTMLElement | null)[]>([])
  const curtain = useRef<HTMLDivElement>(null)
  const spark = useRef<SVGSVGElement>(null)
  const size = useRef<ReturnType<typeof sheetSize>>(null)
  const meter = useRef<HTMLSpanElement>(null)
  const [clock] = useState(() => albumClock(cards.length))
  const [paused, setPaused] = useState(false)
  const [active, setActive] = useState(0)
  const [reading, setReading] = useState(false)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const last = useRef('')
  const move = (step: number) => clock.move(step, track.reduced)

  // Don't force a layout read between GSAP writes and the Three.js draw.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      size.current = sheetSize(contentRect.width, contentRect.height)
      if (track.reduced) {
        track.album?.(track.lv, 0)
        track.redraw?.()
      }
    })
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    track.album = (v, dt) => {
      const el = root.current!
      if (v <= ALBUM.enter - .08 || v >= ALBUM.end) {
        if (last.current) {
          el.removeAttribute('data-on')
          document.documentElement.removeAttribute('data-landing')
          document.documentElement.removeAttribute('data-landing-map')
          setReading(false)
          clock.tick(v, 0, false)
          track.fold = undefined
          track.hand = undefined
          last.current = ''
        }
        return
      }
      const auto = !paused && !track.reduced && Math.abs(track.flow) < .04
      const state = clock.tick(v, track.reduced ? 0 : dt, auto)
      meter.current!.style.transform = 'scaleX(' + state.progress + ')'
      const box = size.current ??= sheetSize(el.clientWidth, el.clientHeight)
      const key = [v.toFixed(5), state.index, state.turn, box.width, box.height].join('/')
      const still = key === last.current
      if (still && (track.reduced || v < ALBUM.catch - .06 || v > ALBUM.release + .29)) return
      last.current = key
      const frame = albumFrame(box, v, state.index, cards.length, state.turn, state.direction, state.hanging)
      const { hand, surface, active, detach, sheets } = frame
      track.hand = hand
      const mesh = surface && track.redraw && detach < 1
      const center = sheets[active]
      track.fold = mesh ? {
        face: paper.current[active]!, surface, x: center.x, y: center.y, angle: center.angle,
        width: box.w * center.scale, aspect: box.h / box.w, progress: detach,
      } : undefined
      // In the reading pose only the suspended sheet moves with his weight.
      const place = (i: number) => {
        const { x, y, angle, scale } = sheets[i]
        const flip = !mesh && surface && i === active ? ' rotateY(' + surface.yaw + 'rad)' : ''
        paper.current[i]!.style.transform = 'translate3d(' + (x - box.w / 2) + 'px,' + (y - box.h / 2)
          + 'px,0) rotate(' + angle + 'rad) scale(' + scale + ')' + flip
      }
      if (still) {
        if (!mesh) place(active)
        return
      }
      const contact = Math.max(0, hand.jolt)
      spark.current!.style.opacity = String(contact)
      spark.current!.style.transform = `translate(${hand.x * box.width}px, ${hand.y * box.height}px) scale(${.75 + .35 * contact})`
      el.setAttribute('data-on', '')
      el.style.setProperty('--sheet-w', box.w + 'px')
      el.style.setProperty('--sheet-h', box.h + 'px')
      el.style.setProperty('--shadow', String(1 - smooth(.28, .9, frame.load)))
      el.style.setProperty('--controls', String(smooth(.6, 1, frame.arrive) * (1 - frame.load)))
      setActive(frame.active)
      setReading(state.reading)
      sheets.forEach(({ d, opacity }, i) => {
        const card = paper.current[i]!
        place(i)
        card.style.opacity = String(surface && i === active && (mesh || detach === 1) ? 0 : opacity)
        card.style.zIndex = String(Math.round(100 - d * 20))
        card.style.setProperty('--dim', String(.56 * smooth(0, 1.5, d)))
      })
      // Only reveal the landing dial once the reverse fills the viewport.
      const panel = curtain.current!
      panel.style.opacity = String(smooth(.89, 1, frame.zoom))
      panel.style.setProperty('--open', String(frame.open))
      panel.style.setProperty('--sweep', String((frame.detach + frame.open) / 2))
      panel.style.setProperty('--portal-t', String(frame.detach + frame.open))
      el.style.clipPath = frame.open ? `inset(0 0 ${100 * frame.open}% 0)` : 'none'
      document.documentElement.toggleAttribute('data-landing-map', frame.zoom > .93 && frame.open < .08)
      document.documentElement.toggleAttribute('data-landing', frame.zoom > .93 && frame.open < .9)
    }
    return () => { track.album = undefined; track.hand = undefined; track.fold = undefined; last.current = '' }
  }, [cards.length, clock, paused])

  return (
    <section className="album" ref={root} aria-label={t.title} inert={!reading}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          move(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
      onTouchStart={e => {
        const touch = e.touches[0]
        swipe.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchEnd={e => {
        const touch = e.changedTouches[0]
        if (!swipe.current) return
        const dx = touch.clientX - swipe.current.x
        const dy = touch.clientY - swipe.current.y
        if (Math.abs(dx) > Math.max(32, Math.abs(dy) * 1.4)) move(dx < 0 ? 1 : -1)
        swipe.current = null
      }}>
      <div className="album__controls">
        <h2>{t.title}</h2>
        <div className="album__buttons">
          <button type="button" aria-label={t.prev} onClick={() => move(-1)}>
            <svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
          </button>
          <button type="button" aria-label={paused ? t.play : t.stop} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 24 24">{paused ? <path d="M7 4L19 12 7 20Z" /> : <path d="M8 5V19M16 5V19" />}</svg>
          </button>
          <button type="button" aria-label={t.next} onClick={() => move(1)}>
            <svg viewBox="0 0 24 24"><path d="M4 12H20m-7-7 7 7-7 7" /></svg>
          </button>
        </div>
        <div className="album__count">
          {number(active + 1)}<i><span ref={meter} /></i>{number(cards.length)}
        </div>
        <a href={PATHS[lang].lavori}>{t.all}<Arrow /></a>
      </div>
      <div className="album__fan" aria-live={paused || track.reduced ? 'polite' : 'off'}>
        {cards.map(({ id, title, text, category, date, url }, i) => (
          <article key={id} ref={node => { paper.current[i] = node }}
            className="sheet" data-project={id} inert={i !== active}>
            <div className="sheet__print">
              <header><span>{'FM / ' + number(i + 1)}</span><span>{category}</span><span>{date}</span></header>
              <h3>{url ? <a href={url} target="_blank" rel="noreferrer" onFocus={() => setPaused(true)}>{title}<Arrow /></a> : title}</h3>
              <div className="sheet__art">
                <img src={load ? `/covers/${id}.webp` : undefined} width="760" height="760" alt="" fetchPriority="low" draggable="false" />
              </div>
              <p>{text}</p>
            </div>
          </article>
        ))}
      </div>
      <svg className="album__spark" ref={spark} aria-hidden="true" viewBox="0 0 96 96">
        <path d="M37 24l-7-13M53 22l3-17M70 31l13-10" />
      </svg>
      <div className="portal album__curtain" ref={curtain} aria-hidden="true">
        <div className="portal__dial"><i /><i /><i /></div>
        <p className="portal__title">{t.end}</p>
      </div>
    </section>
  )
}
