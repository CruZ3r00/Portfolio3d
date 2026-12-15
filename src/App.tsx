import { lazy, useCallback, useEffect, useRef, useState, type FocusEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { PORTAL, SEG, STATIONS, STOP_AT, TOTAL, captionAt, laneAt, walkX, chase, clamp01, lerp, restV, smooth } from './world/direct'
import { touchMotion } from './touch'
import { track } from './track'
import { MAX_STRIDES, flowAt, glide, pacing, tripDuration, wheelDelta, type Hold } from './world/motion'
import { fitBox } from './fit'
import Scene from './gl/Scene'
import Navigation, { Arrow, CONTACTS, EMAIL } from './Navigation'

// three.js is most of the bundle: the copy and the poster paint first
const World = lazy(() => import('./world/World'))

gsap.registerPlugin(ScrollTrigger, useGSAP)

// an entrance follows the scroll, and once its block is up it also finishes on its own within this time
const REVEAL = 1.2 // s
// title wiped in under a lime bar, the rest printed by a scan line (see the entrances in index.css)
const WIPE = ':is(.display, .heading, .kicker):not(.display--xl, .heading--quiet)'
const SCAN = ':scope > :is(.heading--quiet, .lede, p:not([class]), .ledger, .projects)'

// he stands at each station for a while: the map lands mid-stop, the copy shows for the whole stop
const at = (k: keyof typeof STOP_AT) => +((STOP_AT[k][0] + STOP_AT[k][1]) / 2).toFixed(2)
const stop = (k: keyof typeof STOP_AT) => [STOP_AT[k][0] - 0.12, STOP_AT[k][1] + 0.14] as const

// The map: every stop is a place on the road you can jump to.
const STOPS = [
  { label: 'Oggi', meta: '2026', v: 0 },
  { label: 'Il primo gioco', meta: 'da bambino', v: 3.3 },
  { label: 'Il codice', meta: 'la scoperta', v: 4.7 },
  { label: 'Diploma', meta: '2021', v: at('diploma') },
  { label: 'Università', meta: '2021–2025', v: at('uni') },
  { label: 'Milano', meta: '2025', v: at('milano') },
  { label: 'Lavoro', meta: '2026', v: at('lavoro') },
  { label: 'Player 2', meta: 'tocca a te', v: TOTAL - 0.3 },
]

// Copy windows, in viewport-heights along the track.
const W = {
  hero: [0, 0.85],
  oggi: [0.62, 1.5],
  gioco: [2.95, 4.05],
  codice: [4.38, 5.4],
  onnipotente: [5.55, 6.95],
  diploma: stop('diploma'),
  uni: stop('uni'),
  milano: stop('milano'),
  lavoro: stop('lavoro'),
  finale: [TOTAL - 0.85, TOTAL],
} as const

const win = (k: keyof typeof W) => ({ 'data-from': W[k][0], 'data-to': W[k][1] })

const memory = (key: keyof typeof STATIONS) => ({
  ...win(key), 'data-stop': STATIONS[key], 'data-side': laneAt(STATIONS[key]) > 0 ? 'right' : 'left',
})

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const spacer = useRef<HTMLDivElement>(null)
  const lenis = useRef<Lenis | null>(null)
  const st = useRef<ScrollTrigger | null>(null)
  const paint = useRef<((v: number) => void) | null>(null)
  const reveal = useRef<((v: number, dt: number) => void) | null>(null)
  const freeUntil = useRef(0) // map jumps skip the speed limit
  const [gesture] = useState(touchMotion)
  const holds = useRef<Hold[]>([])
  const portal = useRef<HTMLElement>(null)
  const portalTitle = useRef<HTMLHeadingElement>(null)
  const [stop, setStop] = useState(0)
  const [stage, setStage] = useState<'poster' | 'intro' | 'film'>('poster')
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])

  // Give the poster and copy the first paint. Scrolling starts the scene immediately.
  useEffect(() => {
    const intro = () => setStage('intro')
    const begin = () => {
      window.removeEventListener('load', intro)
      setStage('film')
    }
    if (window.scrollY > 0) return begin()
    if (document.readyState === 'complete') intro()
    else window.addEventListener('load', intro, { once: true })
    window.addEventListener('scroll', begin, { once: true, passive: true })
    return () => {
      window.removeEventListener('load', intro)
      window.removeEventListener('scroll', begin)
    }
  }, [])

  // Smooth scroll (off under reduced motion).
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    track.reduced = reduced
    let vertical: boolean | undefined
    const cancelTouch = () => {
      vertical = false
      gesture.cancel()
    }

    // Lenis ticks first, so the playhead below reads this frame's scroll.
    let tick: ((t: number) => void) | null = null
    if (!reduced) {
      addEventListener('touchcancel', cancelTouch)
      addEventListener('keydown', cancelTouch)
      addEventListener('blur', cancelTouch)
      const l = new Lenis({
        lerp: 0.136,
        wheelMultiplier: 2.1,
        virtualScroll: (e) => {
          if (l.isStopped) return false
          const t = st.current
          const event = e.event
          if ('touches' in event) {
            // Lenis supplies the raw deltas. Only take over a single vertical
            // swipe, leaving taps, horizontal gestures and pinch zoom native.
            if (!t || t.end <= t.start || event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1) {
              cancelTouch()
            } else if (event.type === 'touchstart') {
              vertical = undefined
              gesture.start(event.timeStamp)
              l.reset()
              if (performance.now() <= freeUntil.current) {
                l.scrollTo(t.start + track.lv * (t.end - t.start) / TOTAL, { immediate: true })
              }
              freeUntil.current = 0
            } else if (event.type === 'touchmove') {
              if (!e.deltaX && !e.deltaY) return false
              vertical ??= Math.abs(e.deltaY) > Math.abs(e.deltaX)
              if (!vertical || !event.cancelable) cancelTouch()
              else {
                event.preventDefault()
                gesture.move(e.deltaY * TOTAL / (t.end - t.start), event.timeStamp)
              }
            } else if (event.type === 'touchend') {
              // Lenis repeats the last delta here. Only release the stored velocity.
              gesture.end(event.timeStamp)
            }
            return false
          }
          cancelTouch()
          if (!t || t.end <= t.start || event.ctrlKey || !e.deltaY) return true
          const unit = (t.end - t.start) / TOTAL
          if (performance.now() <= freeUntil.current) {
            freeUntil.current = 0
            l.reset()
            l.scrollTo(t.start + track.lv * unit, { immediate: true })
          }
          e.deltaY = wheelDelta(track.lv, (l.targetScroll - t.start) / unit, e.deltaY / unit, holds.current) * unit
          if (e.deltaY) return true
          if (e.event.cancelable) e.event.preventDefault() // dropped, and not handed to the native scroll either
          return false
        },
      })
      lenis.current = l
      l.on('scroll', ScrollTrigger.update)
      tick = (t) => l.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    // One eased playhead for the world and the portal panel, so the cut always happens behind the panel.
    let first = true
    let shown = NaN
    const follow = (_t: number, deltaMs: number) => {
      if (lenis.current?.isStopped) return
      const mapJump = performance.now() <= freeUntil.current
      // Map transitions use elapsed time even on slower GPUs. Manual
      // scrolling keeps a tighter step limit for the walking animation.
      const elapsed = Math.min(deltaMs / 1000, 0.35)
      const dt = mapJump ? elapsed : Math.min(elapsed, 0.12)
      if (first) {
        track.lv = track.v
        first = false
      }
      const prev = track.lv
      const { pace } = pacing(prev, holds.current)
      const t = st.current
      const touchV = gesture.step(prev, dt, MAX_STRIDES, pace)
      if (touchV !== undefined && t) {
        track.lv = touchV
        // The finger already supplies easing. Keep the native position in sync
        // with the capped frame so a new touch can stop it without any backlog.
        window.scrollTo({ top: t.start + track.lv * (t.end - t.start) / TOTAL, behavior: 'instant' })
      } else {
        track.lv = reduced ? restV(track.v) : chase(prev, track.v, dt, mapJump ? Infinity : MAX_STRIDES, mapJump ? Infinity : pace)
      }
      const flow = reduced ? 0 : flowAt(track.flow, track.lv - prev, elapsed)
      if (track.flow !== flow) {
        track.flow = flow
        root.current?.style.setProperty('--speed', Math.abs(flow).toFixed(3))
      }
      const head = reduced ? track.v : track.lv
      drawPortal(head)
      // The copy stays close to the camera even when a large wheel gesture is queued.
      const ahead = mapJump ? 0.12 : Math.min(0.12, pace * 0.26)
      const text = reduced ? track.v : touchV ?? (track.lv + Math.max(-ahead, Math.min(ahead, track.v - track.lv)) * 0.54)
      if (text !== shown || prev !== track.lv) paint.current?.((shown = text))
      reveal.current?.(text, deltaMs / 1000)
    }
    gsap.ticker.add(follow)
    // The track is sized from the viewport; measure again once fonts and layout settle.
    const relayout = () => ScrollTrigger.refresh()
    addEventListener('load', relayout)
    document.fonts?.ready.then(relayout)
    return () => {
      gsap.ticker.remove(follow)
      cancelTouch()
      removeEventListener('touchcancel', cancelTouch)
      removeEventListener('keydown', cancelTouch)
      removeEventListener('blur', cancelTouch)
      removeEventListener('load', relayout)
      if (tick) gsap.ticker.remove(tick)
      lenis.current?.destroy()
      lenis.current = null
    }
  }, [gesture])

  // The scroll sets the raw playhead; the copy windows are one timeline played from the eased one (see follow).
  useGSAP(
    () => {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches // runs before the effect that sets track.reduced
      const blocks = gsap.utils.toArray<HTMLElement>('[data-from]')
      st.current = ScrollTrigger.create({
        trigger: spacer.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => (track.v = self.progress * TOTAL),
      })
      // Each block shows (--show) and leaves (--stay, scrubbed) on the Lenis scroll (see follow). Its entrance follows
      // the scroll too, and also plays on in time once the block is up, so a title never rests under its lime bar.
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } }).set({}, {}, TOTAL)
      const entrances: { from: number; enter: number; tl: gsap.core.Timeline; t: number; p: number }[] = []
      const memories = blocks.filter(b => b.dataset.stop).map(b => ({ b, stop: Number(b.dataset.stop) }))
      const markLive = () => {
        for (const b of blocks) {
          const visible = Number(b.style.getPropertyValue('--show')) * Number(b.style.getPropertyValue('--stay')) > 0.5
          b.toggleAttribute('data-live', visible)
        }
      }
      paint.current = (v) => {
        const scene = reduced && v >= SEG.walk[0] ? track.lv : v
        tl.time(scene)
        // Move each caption with its model, including backwards and during map jumps.
        const x = walkX(track.lv)
        for (const { b, stop } of memories) {
          const progress = captionAt(x, stop)
          b.style.setProperty('--show', String(progress))
          b.style.setProperty('--rise', String(Math.sign(stop - x) * (1 - progress)))
        }
        let i = 0
        STOPS.forEach((s, k) => scene >= s.v - 0.35 && (i = k))
        setStop(i)
        root.current?.style.setProperty('--p', String(v / TOTAL))
        markLive()
      }
      reveal.current = (v, dt) => {
        let moved = false
        for (const e of entrances) {
          e.t = v >= e.from ? Math.min(1, e.t + dt / REVEAL) : 0
          const p = Math.max(e.t, clamp01((v - e.from) / e.enter))
          if (p === e.p) continue
          e.tl.progress((e.p = p))
          moved = true
        }
        if (moved) markLive()
      }
      const y = reduced ? 0 : 2
      const css = getComputedStyle(document.documentElement)
      const [lime, ink] = ['--accent', '--ink'].map((k) => css.getPropertyValue(k).trim())
      holds.current = []
      for (const b of blocks) {
        const from = Number(b.dataset.from)
        const to = Number(b.dataset.to)
        const ramp = Math.min(b.classList.contains('copy--trail') ? 0.15 : 0.3, (to - from) * 0.3)
        const enter = Math.min(0.45, (to - from) * 0.4)
        gsap.set(b, { '--stay': 1 })
        if (!reduced && from > 0) {
          // A short slowdown for each title, with a little more time for longer copy.
          const count = b.textContent!.trim().split(/\s+/).length
          holds.current.push({ a: from + enter, b: to - ramp, pace: (to - ramp - from - enter) / (0.6 + count * 0.015) })
        }
        if (b.dataset.stop) continue
        if (from <= 0) gsap.set(b, { '--show': 1 })
        else if (reduced) tl.fromTo(b, { '--show': 0 }, { '--show': 1, duration: ramp }, from)
        else {
          const all = (s: string) => b.querySelectorAll(s)
          // the title is wiped in under a lime bar, the peak lands word by word, a scan line prints the rest
          const e = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
            .fromTo(b, { '--show': 0 }, { '--show': 1, duration: 0.16 }, 0)
          const title = all(WIPE)
          const words = all('.word')
          const content = all(SCAN)
          const rows = all('.ledger li, .projects li')
          const buttons = all('.btn, .fine')
          const meta = all('.meta')
          if (meta.length) e.fromTo(meta, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.23 }, 0)
          if (title.length) e
            .fromTo(title, { '--in': 0, y: 8 }, { '--in': 1, y: 0, duration: 0.32, ease: 'power2.out' }, 0.04)
            .fromTo(title, { '--out': 0 }, { '--out': 1, duration: 0.38, ease: 'power3.out' }, 0.24)
          if (words.length) e.fromTo(words,
            { opacity: 0, yPercent: 24, scale: 1.2, rotationX: -36, color: lime, transformPerspective: 650 },
            { opacity: 1, yPercent: 0, scale: 1, rotationX: 0, color: ink, duration: 0.47, stagger: 0.13, ease: 'power3.out' }, 0.04)
          if (content.length) e.fromTo(content, { '--scan': 0 }, { '--scan': 1, duration: 0.55, stagger: 0.035, ease: 'power1.inOut' }, title.length ? 0.32 : 0.06)
          if (rows.length) e.fromTo(rows, { x: 16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.38, stagger: 0.078, ease: 'power2.out' }, 0.39)
          if (buttons.length) e.fromTo(buttons, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.06, ease: 'power2.out' }, 0.68)
          entrances.push({ from, enter, tl: e, t: 0, p: 0 })
        }
        // Restore --stay when scrubbing backwards past the exit.
        if (to < TOTAL) tl.to(b, { '--stay': 0, y: `${-y}vh`, duration: ramp }, to - ramp)
      }
      markLive()

      // A block taller than the room between the bar and the map shrinks to fit it (short phones, landscape, small windows).
      const map = document.querySelector<HTMLElement>('.map')!
      const fit = () => {
        const bar = Math.max(...gsap.utils.toArray<HTMLElement>('.bar > *').map((e) => e.getBoundingClientRect().bottom)) + 8
        const m = map.getBoundingClientRect()
        const fade = m.top + parseFloat(getComputedStyle(map, '::before').top) - 4
        for (const b of blocks) {
          const { offsetTop: top, offsetHeight: h, offsetLeft: left, offsetWidth: w } = b
          const { s, originY } = fitBox(top, h, bar, left < m.right && left + w > m.left ? fade : innerHeight - 8)
          gsap.set(b, { scale: s, transformOrigin: `${left + w / 2 > innerWidth / 2 + 1 ? 100 : 0}% ${originY}px` })
        }
      }
      fit()
      ScrollTrigger.addEventListener('refresh', fit)
      return () => ScrollTrigger.removeEventListener('refresh', fit)
    },
    { scope: root },
  )

  // The flashback panel, drawn from the eased playhead (see PORTAL in the director).
  function drawPortal(v: number) {
    const el = portal.current
    const title = portalTitle.current
    if (!el || !title) return
    const fill = smooth(PORTAL.fill[0], PORTAL.fill[1], v)
    const open = smooth(PORTAL.open[0], PORTAL.open[1], v)
    const on = fill > 0 && open < 1
    const W = innerWidth
    const H = innerHeight
    const hole = Math.pow(open, 1.35) * Math.hypot(W, H) * 0.56
    el.toggleAttribute('data-on', on)
    // the bar and the map sit near the edges: they stay on lime until the hole reaches them
    document.documentElement.toggleAttribute('data-lime', fill > 0.85 && (track.reduced ? open < 0.5 : hole < H * 0.5 - 70))
    if (!on) return
    if (track.reduced) {
      el.style.clipPath = 'none'
      el.style.opacity = String(fill * (1 - open))
      return
    }
    // a card rises from below, then grows to the full screen
    const rise = smooth(0, 0.5, fill)
    const grow = smooth(0.42, 1, fill)
    const w = lerp(W * 0.62, W, grow)
    const h = lerp(H * 0.62, H, grow)
    const cy = lerp(H + h * 0.5, H * 0.5, rise)
    const r = lerp(28, 0, grow)
    const x = (W - w) / 2
    el.style.clipPath = `inset(${cy - h / 2}px ${x}px ${H - cy - h / 2}px ${x}px round ${r}px)`
    title.style.transform = `translateY(${cy - H / 2}px) scale(${lerp(0.56, 1, grow) + 0.24 * open})`
    const progress = clamp01((v - PORTAL.fill[0]) / (PORTAL.open[1] - PORTAL.fill[0]))
    el.style.setProperty('--sweep', String(progress))
    for (let i = 0; i < title.children.length; i++) {
      const line = title.children[i] as HTMLElement
      const arrive = glide((progress - 0.08 - i * 0.048) / 0.23)
      const leave = glide((progress - 0.56 - i * 0.038) / 0.21)
      line.style.transform = `translate3d(${(i % 2 ? -1 : 1) * (1 - arrive + leave) * 0.64}em,${(1 - arrive) * 0.32}em,0)`
      line.style.opacity = String(arrive * (1 - leave))
    }
    // then a hole opens in the middle and widens past the corners
    el.style.setProperty('--hole', `${hole - 2}px`)
    el.style.setProperty('--portal-t', String(fill + open))
    title.style.opacity = String(1 - smooth(0, 0.45, open))
  }

  const go = (v: number) => {
    const t = st.current
    if (!t) return
    gesture.cancel()
    const y = t.start + (v / TOTAL) * (t.end - t.start)
    const duration = tripDuration(track.lv, v)
    freeUntil.current = performance.now() + duration * 1000 + 850
    if (lenis.current) lenis.current.scrollTo(y, { duration, easing: glide })
    else scrollTo({ top: y })
  }

  // Keyboard users land on a link inside a hidden window: bring its window on screen.
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-from]')
    if (!b || b.hasAttribute('data-live')) return
    go((Number(b.dataset.from) + Number(b.dataset.to)) / 2)
  }

  return (
    <div ref={root} className="page" data-ready={ready || undefined}>
      <div className="stage">
        <picture className="stage__poster">
          <source media="(orientation: portrait)" srcSet="/poster-mobile.jpg" width="780" height="1688" />
          <img src="/poster.jpg" width="1280" height="800" fetchPriority="high" alt="L’avatar 3D di Filippo Manzini davanti alla sua postazione di sviluppo" />
        </picture>
        {stage !== 'poster' && <Scene onError={() => setReady(false)}>
          <World playing={stage === 'film'} onPlayer2={() => (location.href = CONTACTS)} onReady={onReady} fallback={null} />
        </Scene>}
      </div>

      <Navigation current="/" lenis={lenis} onOpen={gesture.cancel} />

      <nav className="map" aria-label="La strada">
        <div className="map__road" aria-hidden="true">
          <span className="map__head" />
        </div>
        <ol>
          {STOPS.map((s, i) => (
            <li key={s.label}>
              <button
                type="button"
                className="map__stop"
                style={{ left: `${(s.v / TOTAL) * 100}%` }}
                aria-current={i === stop ? 'step' : undefined}
                onClick={() => go(s.v)}
              >
                <span className="map__label">
                  {s.label} <span className="map__meta">{s.meta}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="map__now" aria-live="polite">
          <span className="map__meta">{STOPS[stop].meta}</span> {STOPS[stop].label}
        </p>
      </nav>

      <main className="copy-layer" onFocus={onFocus}>
        <section className="copy copy--lead" {...win('hero')}>
          <div className="scrim" />
          <h1 className="display">Filippo Manzini</h1>
          <p className="lede">Sviluppatore full-stack e Technical Project Lead a Milano. Realizzo siti vetrina, portfolio ed e-commerce.</p>
          <p className="hero-links"><a href="/servizi/">Scopri i servizi<Arrow /></a><a href="/lavori/">I miei lavori<Arrow /></a></p>
        </section>

        <section className="copy copy--lead" {...win('oggi')} aria-labelledby="h-oggi">
          <div className="scrim" />
          <h2 id="h-oggi" className="kicker">Oggi</h2>
          <ul className="ledger">
            <li><strong>Technical Project Lead</strong> InvisionTech Group</li>
            <li><strong>Full-stack developer</strong> Dental Comfortables</li>
            <li><strong>Full-stack developer</strong> Comfortables e ComfortLogistics</li>
            <li><strong>Software analyst developer</strong> Tecneva, per ATM</li>
            <li><strong>Magistrale in Informatica in corso</strong> Università Statale di Milano</li>
          </ul>
        </section>

        <section className="portal" ref={portal}>
          <div className="portal__dial" aria-hidden="true">
            <i /><i /><i />
          </div>
          <h2 className="portal__title" ref={portalTitle}>
            <span>Ma dove è</span> <span>iniziato</span> <span>tutto?</span>
          </h2>
        </section>

        <section className="copy copy--top" {...win('gioco')}>
          <div className="scrim" />
          <h2 className="heading">Tutto è iniziato con un regalo</h2>
          <p>Da bambino ho ricevuto il mio primo videogioco: Minecraft. Da quel giorno non mi sono più staccato dal computer.</p>
        </section>

        <section className="copy copy--top" {...win('codice')}>
          <div className="scrim" />
          <p className="heading heading--quiet">Poi ho scoperto che con un paio di righe di codice potevo far fare al computer qualsiasi cosa</p>
        </section>

        <section className="copy copy--center copy--peak" {...win('onnipotente')}>
          <div className="scrim scrim--wide" />
          <p className="display display--xl">
            <span className="word">Mi</span> <span className="word">sono</span> <span className="word">sentito</span> <span className="word">onnipotente</span>
          </p>
        </section>

        <section className="copy copy--trail" {...memory('diploma')}>
          <div className="scrim" />
          <p className="meta">2021</p>
          <h2 className="heading">Dal gioco alla tecnica</h2>
          <p>Diploma tecnico in Informatica e telecomunicazioni: reti, sistemi e programmazione.</p>
        </section>

        <section className="copy copy--trail" {...memory('uni')}>
          <div className="scrim" />
          <p className="meta">2021–2025 · Ferrara</p>
          <h2 className="heading">Ho insegnato a una macchina a giocare</h2>
          <p>
            Laurea in Informatica all'Università di Ferrara. Nel tirocinio con il CNR ISOF e nella tesi ho costruito un'IA per Trionfo e
            Tressette: una rete neurale addestrata con una variante di Monte Carlo Tree Search, con API e un'interfaccia web per sfidarla.
          </p>
        </section>

        <section className="copy copy--trail" {...memory('milano')}>
          <div className="scrim" />
          <p className="meta">2025 · Milano</p>
          <h2 className="heading">Il gioco si fa serio</h2>
          <p>
            Frequento la magistrale in Informatica alla Statale, indirizzo videogiochi. Ho iniziato a lavorare come analista sviluppatore in
            Tecneva, in consulenza per ATM, tra SQL Server, Oracle, SSIS e .NET.
          </p>
        </section>

        <section className="copy copy--trail copy--wide" {...memory('lavoro')}>
          <div className="scrim" />
          <p className="meta">2026</p>
          <h2 className="heading">Prodotti veri, dall'idea al server</h2>
          <ul className="projects">
            <li>
              <h3><a href="https://comfortables.eu" target="_blank" rel="noreferrer">Comfortables</a></h3>
              <p>SaaS multi-tenant per ristoranti: tavoli, comande e cucina in tempo reale. Vue 3, Strapi, Supabase, Stripe.</p>
            </li>
            <li>
              <h3>ComfortLogistics</h3>
              <p>Magazzino e scorte per l'Ho.Re.Ca., con un login OIDC condiviso con Comfortables. Node.js e Fastify.</p>
            </li>
            <li>
              <h3>Dental Comfortables</h3>
              <p>Gestionale per studi dentistici: agenda, cartelle cliniche, preventivi. React, Kotlin, Keycloak, OpenBao.</p>
            </li>
            <li>
              <h3><a href="https://visionecosystem.eu" target="_blank" rel="noreferrer">InvisionTech Group</a></h3>
              <p>Technical Project Lead per EGIS Net, EGIS Web e VisionEcosystem: sviluppo, sicurezza e infrastruttura.</p>
            </li>
          </ul>
        </section>

        <section className="copy copy--lead copy--finale" {...win('finale')}>
          <div className="scrim" />
          <h2 className="display">Per me è ancora un gioco</h2>
          <p className="lede">Il prossimo livello lo giochiamo in due? Raccontami il tuo progetto: un sito portfolio, un sito vetrina o un e-commerce.</p>
          <a className="btn btn--primary" href={CONTACTS}>
            Scrivimi
          </a>
          <p className="fine">
            oppure <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
        </section>
      </main>

      <div ref={spacer} className="track" style={{ height: `${(TOTAL + 1) * 100}svh` }} aria-hidden="true" />
    </div>
  )
}
