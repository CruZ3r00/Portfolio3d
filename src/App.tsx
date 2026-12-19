import { lazy, useCallback, useEffect, useMemo, useRef, useState, type FocusEvent } from 'react'
import { preload } from 'react-dom'
import { AVATAR_URL, PAD_URL, PC_URL } from './world/assets'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { ALBUM, PORTAL, SEG, STAND_UP, STATIONS, STOP_AT, TOTAL, TOUCHDOWN, captionAt, laneAt, walkX, chase, clamp01, lerp, restV, smooth } from './world/direct'
import { touchMotion } from './touch'
import { toggleLamp, track } from './track'
import { MAX_STRIDES, W, flowAt, glide, pacing, readingTarget, roomPassage, tripDuration, wheelDelta, type Hold } from './world/motion'
import { fitBox } from './fit'
import Album from './Album'
import FilmLoader from './FilmLoader'
import { portfolio } from './work'
import Scene from './gl/Scene'
import { paused } from './gl/activity'
import Navigation, { Arrow, EMAIL } from './Navigation'
import { PATHS, type Lang } from './i18n'

// three.js is most of the bundle: the copy and the poster paint first
const World = lazy(() => {
  // Start the three model downloads in parallel with the renderer.
  for (const url of [AVATAR_URL, PAD_URL, PC_URL]) preload(url, { as: 'fetch', crossOrigin: 'anonymous' })
  return import('./world/World')
})

gsap.registerPlugin(ScrollTrigger, useGSAP)

// an entrance follows the scroll, and once its block is up it also finishes on its own within this time
const REVEAL = 1.2 // s
// title wiped in under a lime bar, the rest printed by a scan line (see the entrances in index.css)
const WIPE = ':is(.display, .heading, .kicker):not(.display--xl, .heading--quiet)'
const SCAN = ':scope > :is(.heading--quiet, .lede, p:not([class]), .ledger)'

// he stands at each station for a while: the map lands mid-stop, the copy shows for the whole stop
const at = (k: keyof typeof STOP_AT) => +((STOP_AT[k][0] + STOP_AT[k][1]) / 2).toFixed(2)

// The map: every stop is a place on the road you can jump to.
const STOPS = [
  { v: 0, it: ['Oggi', '2026'], en: ['Today', '2026'] },
  { v: 3.3, it: ['Il primo gioco', 'da bambino'], en: ['The first game', 'as a kid'] },
  { v: 4.7, it: ['Il codice', 'la scoperta'], en: ['Code', 'the discovery'] },
  { v: at('atm'), it: ['ATM', 'Tecneva'], en: ['ATM', 'Tecneva'] },
  { v: at('invision'), it: ['InvisionTech', '2026'], en: ['InvisionTech', '2026'] },
  { v: (ALBUM.catch + ALBUM.release) / 2, start: ALBUM.catch - .14, it: ['Altri progetti', 'Archivio'], en: ['More projects', 'Archive'] },
  { v: TOTAL - 0.3, it: ['Player 2', 'tocca a te'], en: ['Player 2', 'your turn'] },
]

const it = {
  poster: 'L’avatar 3D di Filippo Manzini davanti alla sua postazione di sviluppo',
  road: 'La strada',
  lede: 'Sviluppatore full-stack e Technical Project Lead a Milano. Lavoro sui sistemi di trasporto e sulle infrastrutture delle città.',
  services: 'Scopri i servizi',
  work: 'I miei lavori',
  lamp: 'Accendi o spegni la lampada',
  today: 'Oggi',
  portal: ['Ma dove è', 'iniziato', 'tutto?'],
  gift: 'Tutto è iniziato con un regalo',
  minecraft: 'Da bambino ho ricevuto il mio primo videogioco: Minecraft. Da quel giorno non mi sono più staccato dal computer.',
  code: 'Poi ho scoperto che con un paio di righe di codice potevo far fare al computer qualsiasi cosa',
  peak: ['Mi', 'sono', 'sentito', 'onnipotente'],
  finale: 'Per me è ancora un gioco',
  next: 'Il prossimo livello lo giochiamo in due? Raccontami il tuo progetto: un sito portfolio, un sito vetrina o un e-commerce.',
  write: 'Scrivimi',
  or: 'oppure',
}

const en: typeof it = {
  poster: 'Filippo Manzini’s 3D avatar at his development desk',
  road: 'The road',
  lede: 'Full-stack developer and Technical Project Lead in Milan. I work on public transport systems and urban infrastructure.',
  services: 'See my services',
  work: 'My work',
  lamp: 'Turn the lamp on or off',
  today: 'Today',
  portal: ['So where', 'did it all', 'begin?'],
  gift: 'It all started with a gift',
  minecraft: 'As a kid I got my first video game: Minecraft. From that day on I never left the computer.',
  code: 'Then I found out that a few lines of code could make the computer do anything',
  peak: ['I', 'felt', 'all-powerful'],
  finale: 'To me it’s still a game',
  next: 'Shall we play the next level together? Tell me about your project: a portfolio, a business website or an online store.',
  write: 'Write to me',
  or: 'or',
}

const win = (k: keyof typeof W) => ({ 'data-from': W[k][0], 'data-to': W[k][1] })

const memory = (key: keyof typeof STATIONS) => ({
  ...win(key), 'data-stop': STATIONS[key], 'data-side': laneAt(STATIONS[key]) > 0 ? 'right' : 'left',
})

export default function App({ lang }: { lang: Lang }) {
  const { main, archive } = useMemo(() => portfolio(lang), [lang])
  const t = lang === 'en' ? en : it
  const root = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)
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

  // Give the prerendered loader a frame, then prepare the first shot
  // without waiting for a mouse movement or a touch.
  useEffect(() => {
    let started = false
    const advance = () => {
      if (window.scrollY <= 0) return
      if (window.scrollY >= PORTAL.cut * innerHeight) {
        setStage('journey')
        window.removeEventListener('scroll', advance)
      } else if (!started) {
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
    let settlingDirection = 0
    let lastTarget = NaN
    let direction = 0
    let idle = 0
    const passage = roomPassage()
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
          if (track.held) {
            cancelTouch()
            return false
          }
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
              if (settlingDirection || gsap.ticker.time < freeUntil.current) {
                l.scrollTo(t.start + track.lv * (t.end - t.start) / TOTAL, { immediate: true })
              }
              // A tap can pause the descent, but lifting without dragging
              // should still finish it. A new drag replaces the direction.
              direction = settlingDirection || direction
              settlingDirection = 0
              lastTarget = l.targetScroll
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
          if (settlingDirection || gsap.ticker.time < freeUntil.current) {
            settlingDirection = 0
            freeUntil.current = 0
            l.reset()
            l.scrollTo(t.start + track.lv * unit, { immediate: true })
            lastTarget = l.targetScroll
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
      // Keep Lenis, the playhead and the map trip on one clock across GPU stalls.
      gsap.ticker.lagSmoothing(100, 50)
    }

    // One eased playhead for the world and the portal panel, so the cut always happens behind the panel.
    let first = true
    let shown = NaN
    const follow = (time: number, deltaMs: number) => {
      if (paused()) return
      const mapJump = time < freeUntil.current
      const dt = Math.min(deltaMs / 1000, .1)
      if (first) {
        track.lv = track.v
        first = false
      }
      const prev = track.lv
      const { pace } = pacing(prev, holds.current)
      const t = st.current
      const touchV = gesture.step(prev, dt, MAX_STRIDES, pace)
      const l = lenis.current
      if (l && t && t.end > t.start) {
        const unit = (t.end - t.start) / TOTAL
        // Lenis' target stops moving as soon as the wheel stops, even
        // while the camera is catching up. Do not wait for both easings.
        const delta = touchV === undefined ? l.targetScroll - lastTarget : (touchV - prev) * unit
        if (mapJump || l.isStopped) {
          direction = 0
          settlingDirection = 0
        } else if (delta) {
          direction = Math.sign(delta)
          idle = 0
        } else idle += dt
        const destination = (l.targetScroll - t.start) / unit
        if (settlingDirection && Math.abs(prev - destination) < .003) settlingDirection = 0
        if (direction && !gesture.dragging && (touchV !== undefined || idle >= .15)) {
          const target = readingTarget(touchV ?? destination, direction)
          if (target !== undefined) {
            gesture.cancel()
            settlingDirection = direction
            l.scrollTo(t.start + target * unit, { programmatic: false, lerp: .1 })
          }
          direction = 0
        }
        lastTarget = l.targetScroll
      }
      // While the visitor holds him, the film waits.
      const requested = track.held ? prev : touchV ?? (reduced ? restV(track.v) : chase(prev, track.v, dt, mapJump ? Infinity : MAX_STRIDES, mapJump ? Infinity : pace))
      const change = passage(prev, requested, dt, reduced || mapJump)
      if (change && t && l) {
        track.lv = change.v
        direction = settlingDirection = 0
        if (change.landing !== undefined && t.end > t.start) {
          // A stationary finger can leave native scroll at the entrance.
          // Resume at the next caption unless the user went farther.
          const unit = (t.end - t.start) / TOTAL
          const target = (l.targetScroll - t.start) / unit
          if (target > W.gioco[0] && target < W.codice[1] && (target - change.landing) * (change.v - prev) < 0) {
            l.reset()
            l.scrollTo(t.start + change.landing * unit, { immediate: true })
            lastTarget = l.targetScroll
          }
        }
      } else if (touchV !== undefined && t) {
        track.lv = touchV
        // The finger already supplies easing. Keep the native position in sync
        // with the capped frame so a new touch can stop it without any backlog.
        window.scrollTo({ top: t.start + track.lv * (t.end - t.start) / TOTAL, behavior: 'instant' })
      } else {
        track.lv = requested
      }
      if (reduced && track.lv !== prev) track.redraw?.()
      const flow = reduced ? 0 : flowAt(track.flow, track.lv - prev, dt)
      if (track.flow !== flow) {
        track.flow = flow
        progress.current?.style.setProperty('--speed', Math.abs(flow).toFixed(3))
      }
      const head = reduced ? track.v : track.lv
      drawPortal(head)
      // In the live film the Director draws the album in the avatar's frame.
      // Keep the controls available for stills and the non-WebGL fallback.
      if (reduced || !track.redraw) track.album?.(track.lv, dt)

      // The copy stays close to the camera even when a large wheel gesture is queued.
      const ahead = mapJump ? 0.12 : Math.min(0.12, pace * 0.26)
      const text = reduced ? track.v : change?.v ?? touchV ?? (track.lv + Math.max(-ahead, Math.min(ahead, track.v - track.lv)) * 0.54)
      if (text !== shown || prev !== track.lv) paint.current?.((shown = text))
      reveal.current?.(text, dt)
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
        STOPS.forEach((s, k) => scene >= (s.start ?? s.v - 0.35) && (i = k))
        setStop(i)
        progress.current?.style.setProperty('--p', String(v / TOTAL))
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
      holds.current = [
        { a: STAND_UP, b: SEG.walk[0], pace: .48 },
        { a: ALBUM.catch - 0.14, b: ALBUM.release, pace: 0.45 },
        { a: ALBUM.release, b: ALBUM.cover, pace: 0.41 },
        { a: ALBUM.cover, b: ALBUM.end, pace: 0.8 },
        { a: TOUCHDOWN[0], b: TOUCHDOWN[1], pace: 0.26 },
      ]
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
          const rows = all('.ledger li')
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
    // A map tap can beat ScrollTrigger's debounced refresh after rotation.
    const height = spacer.current?.offsetHeight
    if (height && Math.abs(height - document.documentElement.clientHeight - (t.end - t.start)) > 1) {
      lenis.current?.resize()
      t.refresh()
    }
    const y = t.start + (v / TOTAL) * (t.end - t.start)
    const duration = tripDuration(track.lv, v)
    freeUntil.current = gsap.ticker.time + duration + .85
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
          <source media="(orientation: portrait)" srcSet="/poster-mobile.webp" type="image/webp" width="780" height="1688" />
          <source media="(orientation: portrait)" srcSet="/poster-mobile.jpg" width="780" height="1688" />
          <source srcSet="/poster.webp" type="image/webp" />
          <img src="/poster.jpg" width="1280" height="800" fetchPriority="high" alt={t.poster} />
        </picture>
        {stage !== 'poster' && <Scene onError={() => { setReady(false); setFailed(true) }}>
          <World stage={stage} onPlayer2={() => (location.href = PATHS[lang].contatti)} onReady={onReady} fallback={null} />
        </Scene>}
      </div>

      <Navigation lang={lang} page="" lenis={lenis} onOpen={gesture.cancel} />

      <nav className="map" aria-label={t.road}>
        <div className="map__road" ref={progress} aria-hidden="true">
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
          {/* the lamp on the desk, for the keyboard */}
          <button type="button" className="lamp-switch" onClick={toggleLamp}>{t.lamp}</button>
        </section>

        <section className="copy copy--lead" {...win('oggi')} aria-labelledby="h-oggi">
          <div className="scrim" />
          <h2 id="h-oggi" className="kicker">{t.today}</h2>
          <ul className="ledger">
            {main.map(job => <li key={job.id}><strong>{job.role}</strong>{job.name}</li>)}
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

        {main.map(job => (
          <section key={job.id} className="copy copy--trail" {...memory(job.id)}>
            <div className="scrim" />
            <p className="meta">{job.date} · {job.role}</p>
            <h2 className="heading">
              {job.url ? <a href={job.url} target="_blank" rel="noreferrer">{job.name}<Arrow /></a> : job.name}
            </h2>
            <p>{job.text}</p>
          </section>
        ))}

        {/* the covers wait for the first scroll: the album is far into the film */}
        <Album lang={lang} cards={archive} load={stage === 'film' || stage === 'journey'} />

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
