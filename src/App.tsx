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
import FilmLoader from './FilmLoader'
import Scene from './gl/Scene'
import { paused } from './gl/activity'
import Navigation, { Arrow, EMAIL } from './Navigation'
import { PATHS, type Lang } from './i18n'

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
  { v: 0, it: ['Oggi', '2026'], en: ['Today', '2026'] },
  { v: 3.3, it: ['Il primo gioco', 'da bambino'], en: ['The first game', 'as a kid'] },
  { v: 4.7, it: ['Il codice', 'la scoperta'], en: ['Code', 'the discovery'] },
  { v: at('diploma'), it: ['Diploma', '2021'], en: ['Diploma', '2021'] },
  { v: at('uni'), it: ['Università', '2021–2025'], en: ['University', '2021–2025'] },
  { v: at('milano'), it: ['Milano', '2025'], en: ['Milan', '2025'] },
  { v: at('lavoro'), it: ['Lavoro', '2026'], en: ['Work', '2026'] },
  { v: TOTAL - 0.3, it: ['Player 2', 'tocca a te'], en: ['Player 2', 'your turn'] },
]

const it = {
  poster: 'L’avatar 3D di Filippo Manzini davanti alla sua postazione di sviluppo',
  road: 'La strada',
  lede: 'Sviluppatore full-stack e Technical Project Lead a Milano. Realizzo siti vetrina, portfolio ed e-commerce.',
  services: 'Scopri i servizi',
  work: 'I miei lavori',
  today: 'Oggi',
  tecneva: 'Tecneva, per ATM',
  and: 'Comfortables e ComfortLogistics',
  master: 'Magistrale in Informatica in corso',
  milanUni: 'Università Statale di Milano',
  portal: ['Ma dove è', 'iniziato', 'tutto?'],
  gift: 'Tutto è iniziato con un regalo',
  minecraft: 'Da bambino ho ricevuto il mio primo videogioco: Minecraft. Da quel giorno non mi sono più staccato dal computer.',
  code: 'Poi ho scoperto che con un paio di righe di codice potevo far fare al computer qualsiasi cosa',
  peak: ['Mi', 'sono', 'sentito', 'onnipotente'],
  diplomaTitle: 'Dal gioco alla tecnica',
  diploma: 'Diploma tecnico in Informatica e telecomunicazioni: reti, sistemi e programmazione.',
  uniTitle: 'Ho insegnato a una macchina a giocare',
  uni: 'Laurea in Informatica all’Università di Ferrara. Nel tirocinio con il CNR ISOF e nella tesi ho costruito un’IA per Trionfo e Tressette: una rete neurale addestrata con una variante di Monte Carlo Tree Search, con API e un’interfaccia web per sfidarla.',
  milan: 'Milano',
  milanTitle: 'Il gioco si fa serio',
  milanText: 'Frequento la magistrale in Informatica alla Statale, indirizzo videogiochi. Ho iniziato a lavorare come analista sviluppatore in Tecneva, in consulenza per ATM, tra SQL Server, Oracle, SSIS e .NET.',
  realTitle: 'Prodotti veri, dall’idea al server',
  comfortables: 'SaaS multi-tenant per ristoranti: tavoli, comande e cucina in tempo reale. Vue 3, Strapi, Supabase, Stripe.',
  logistics: 'Magazzino e scorte per l’Ho.Re.Ca., con un login OIDC condiviso con Comfortables. Node.js e Fastify.',
  dental: 'Gestionale per studi dentistici: agenda, cartelle cliniche, preventivi. React, Kotlin, Keycloak, OpenBao.',
  invision: 'Technical Project Lead per EGIS Net, EGIS Web e VisionEcosystem: sviluppo, sicurezza e infrastruttura.',
  finale: 'Per me è ancora un gioco',
  next: 'Il prossimo livello lo giochiamo in due? Raccontami il tuo progetto: un sito portfolio, un sito vetrina o un e-commerce.',
  write: 'Scrivimi',
  or: 'oppure',
}

const en: typeof it = {
  poster: 'Filippo Manzini’s 3D avatar at his development desk',
  road: 'The road',
  lede: 'Full-stack developer and Technical Project Lead in Milan. I build business websites, portfolios and online stores.',
  services: 'See my services',
  work: 'My work',
  today: 'Today',
  tecneva: 'Tecneva, for ATM',
  and: 'Comfortables and ComfortLogistics',
  master: 'MSc in Computer Science, in progress',
  milanUni: 'University of Milan',
  portal: ['So where', 'did it all', 'begin?'],
  gift: 'It all started with a gift',
  minecraft: 'As a kid I got my first video game: Minecraft. From that day on I never left the computer.',
  code: 'Then I found out that a few lines of code could make the computer do anything',
  peak: ['I', 'felt', 'all-powerful'],
  diplomaTitle: 'From playing to engineering',
  diploma: 'Technical diploma in computer science and telecommunications: networks, systems and programming.',
  uniTitle: 'I taught a machine to play',
  uni: 'BSc in Computer Science at the University of Ferrara. In my internship with CNR ISOF and in my thesis I built an AI for Trionfo and Tressette, two Italian card games: a neural network trained with a variant of Monte Carlo Tree Search, with an API and a web interface to challenge it.',
  milan: 'Milan',
  milanTitle: 'The game gets serious',
  milanText: 'I am studying for my master’s in Computer Science at the University of Milan, in the video games track. I started working as an analyst developer at Tecneva, consulting for ATM, Milan’s public transport company, with SQL Server, Oracle, SSIS and .NET.',
  realTitle: 'Real products, from idea to server',
  comfortables: 'Multi-tenant SaaS for restaurants: tables, orders and kitchen in real time. Vue 3, Strapi, Supabase, Stripe.',
  logistics: 'Warehouse and stock for hospitality, with an OIDC login shared with Comfortables. Node.js and Fastify.',
  dental: 'Management software for dental practices: calendar, patient records, quotes. React, Kotlin, Keycloak, OpenBao.',
  invision: 'Technical Project Lead for EGIS Net, EGIS Web and VisionEcosystem: development, security and infrastructure.',
  finale: 'To me it’s still a game',
  next: 'Shall we play the next level together? Tell me about your project: a portfolio, a business website or an online store.',
  write: 'Write to me',
  or: 'or',
}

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

export default function App({ lang }: { lang: Lang }) {
  const t = lang === 'en' ? en : it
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
  const [stage, setStage] = useState<'poster' | 'intro' | 'film' | 'journey'>('poster')
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const onReady = useCallback(() => setReady(true), [])

  // Load each set once. Give the room and hands priority over the two
  // city models, even when the visitor starts scrolling immediately.
  useEffect(() => {
    let started = false
    const advance = () => {
      if (window.scrollY >= PORTAL.cut * innerHeight) {
        setStage('journey')
        window.removeEventListener('scroll', advance)
      } else if (!started && window.scrollY > 0) {
        started = true
        setStage('film')
      }
    }
    const frame = requestAnimationFrame(() => {
      setStage('intro')
      window.addEventListener('scroll', advance, { passive: true })
      advance()
    })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', advance)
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
          if (l.isStopped || document.documentElement.hasAttribute('data-loading')) return false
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
      tick = (t) => { if (!paused()) l.raf(t * 1000) }
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
    }

    // One eased playhead for the world and the portal panel, so the cut always happens behind the panel.
    let first = true
    let shown = NaN
    const follow = (_t: number, deltaMs: number) => {
      if (paused()) return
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
      if (reduced && track.lv !== prev) track.redraw?.()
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
        const layout = blocks.map(b => {
          const { offsetTop: top, offsetHeight: h, offsetLeft: left, offsetWidth: w } = b
          const { s, originY } = fitBox(top, h, bar, left < m.right && left + w > m.left ? fade : innerHeight - 8)
          return { scale: s, transformOrigin: `${left + w / 2 > innerWidth / 2 + 1 ? 100 : 0}% ${originY}px` }
        })
        blocks.forEach((b, i) => gsap.set(b, layout[i]))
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
    if (!on && !el.hasAttribute('data-on')) return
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
      <FilmLoader lang={lang} done={ready || failed} />
      <div className="stage">
        <picture className="stage__poster">
          <source media="(orientation: portrait)" srcSet="/poster-mobile.jpg" width="780" height="1688" />
          <img src="/poster.jpg" width="1280" height="800" fetchPriority="high" alt={t.poster} />
        </picture>
        {stage !== 'poster' && <Scene onError={() => { setReady(false); setFailed(true) }}>
          <World stage={stage} onPlayer2={() => (location.href = PATHS[lang].contatti)} onReady={onReady} fallback={null} />
        </Scene>}
      </div>

      <Navigation lang={lang} page="" lenis={lenis} onOpen={gesture.cancel} />

      <nav className="map" aria-label={t.road}>
        <div className="map__road" aria-hidden="true">
          <span className="map__head" />
        </div>
        <ol>
          {STOPS.map((s, i) => (
            <li key={s.v}>
              <button
                type="button"
                className="map__stop"
                style={{ left: `${(s.v / TOTAL) * 100}%` }}
                aria-current={i === stop ? 'step' : undefined}
                onClick={() => go(s.v)}
              >
                <span className="map__label">
                  {s[lang][0]} <span className="map__meta">{s[lang][1]}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="map__now" aria-live="polite">
          <span className="map__meta">{STOPS[stop][lang][1]}</span> {STOPS[stop][lang][0]}
        </p>
      </nav>

      <main className="copy-layer" onFocus={onFocus}>
        <section className="copy copy--lead" {...win('hero')}>
          <div className="scrim" />
          <h1 className="display">Filippo Manzini</h1>
          <p className="lede">{t.lede}</p>
          <p className="hero-links"><a href={PATHS[lang].servizi}>{t.services}<Arrow /></a><a href={PATHS[lang].lavori}>{t.work}<Arrow /></a></p>
        </section>

        <section className="copy copy--lead" {...win('oggi')} aria-labelledby="h-oggi">
          <div className="scrim" />
          <h2 id="h-oggi" className="kicker">{t.today}</h2>
          <ul className="ledger">
            <li><strong>Technical Project Lead</strong> InvisionTech Group</li>
            <li><strong>Full-stack developer</strong> Dental Comfortables</li>
            <li><strong>Full-stack developer</strong> {t.and}</li>
            <li><strong>Software analyst developer</strong> {t.tecneva}</li>
            <li><strong>{t.master}</strong> {t.milanUni}</li>
          </ul>
        </section>

        <section className="portal" ref={portal}>
          <div className="portal__dial" aria-hidden="true">
            <i /><i /><i />
          </div>
          <h2 className="portal__title" ref={portalTitle}>
            <span>{t.portal[0]}</span> <span>{t.portal[1]}</span> <span>{t.portal[2]}</span>
          </h2>
        </section>

        <section className="copy copy--top" {...win('gioco')}>
          <div className="scrim" />
          <h2 className="heading">{t.gift}</h2>
          <p>{t.minecraft}</p>
        </section>

        <section className="copy copy--top" {...win('codice')}>
          <div className="scrim" />
          <p className="heading heading--quiet">{t.code}</p>
        </section>

        <section className="copy copy--center copy--peak" {...win('onnipotente')}>
          <div className="scrim scrim--wide" />
          <p className="display display--xl">
            {t.peak.flatMap((w, i) => [i ? ' ' : null, <span key={i} className="word">{w}</span>])}
          </p>
        </section>

        <section className="copy copy--trail" {...memory('diploma')}>
          <div className="scrim" />
          <p className="meta">2021</p>
          <h2 className="heading">{t.diplomaTitle}</h2>
          <p>{t.diploma}</p>
        </section>

        <section className="copy copy--trail" {...memory('uni')}>
          <div className="scrim" />
          <p className="meta">2021–2025 · Ferrara</p>
          <h2 className="heading">{t.uniTitle}</h2>
          <p>{t.uni}</p>
        </section>

        <section className="copy copy--trail" {...memory('milano')}>
          <div className="scrim" />
          <p className="meta">2025 · {t.milan}</p>
          <h2 className="heading">{t.milanTitle}</h2>
          <p>{t.milanText}</p>
        </section>

        <section className="copy copy--trail copy--wide" {...memory('lavoro')}>
          <div className="scrim" />
          <p className="meta">2026</p>
          <h2 className="heading">{t.realTitle}</h2>
          <ul className="projects">
            <li>
              <h3><a href="https://comfortables.eu" target="_blank" rel="noreferrer">Comfortables</a></h3>
              <p>{t.comfortables}</p>
            </li>
            <li>
              <h3>ComfortLogistics</h3>
              <p>{t.logistics}</p>
            </li>
            <li>
              <h3>Dental Comfortables</h3>
              <p>{t.dental}</p>
            </li>
            <li>
              <h3><a href="https://visionecosystem.eu" target="_blank" rel="noreferrer">InvisionTech Group</a></h3>
              <p>{t.invision}</p>
            </li>
          </ul>
        </section>

        <section className="copy copy--lead copy--finale" {...win('finale')}>
          <div className="scrim" />
          <h2 className="display">{t.finale}</h2>
          <p className="lede">{t.next}</p>
          <a className="btn btn--primary" href={PATHS[lang].contatti}>
            {t.write}
          </a>
          <p className="fine">
            {t.or} <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
        </section>
      </main>

      <div ref={spacer} className="track" style={{ height: `${(TOTAL + 1) * 100}svh` }} aria-hidden="true" />
    </div>
  )
}
