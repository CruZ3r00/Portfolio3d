import { useEffect, useRef } from 'react'
import { createMini, hex } from './mini'
import { NOISE, SIM } from './shaders'

/**
 * The preloader from the topographic background package: the same contour lines as the backdrop light up
 * from the centre outwards as the page loads, with a lime wave front, and the pointer leaves the liquid
 * iridescent wake. On exit the lines drop to the backdrop's tone and the layer fades into the 3D world.
 * Progress is time (at least 2.6 s, as in the original) capped until the world has rendered its first frame.
 */
const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTrail;
uniform float uTime;
uniform float uAspect;
uniform float uProgress;
uniform vec3 uBg;
uniform vec3 uLine;
uniform vec3 uAccent;
${NOISE}
float field(vec2 p) {
  float t = uTime * 0.035;
  return snoise(p * 0.9 + vec2(t, -t * 0.6)) * 0.6 + snoise(p * 2.1 - vec2(t * 0.8, t)) * 0.25;
}
vec2 contour(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * 2.2;
  float f = field(p) * 9.0;
  float d = abs(fract(f) - 0.5) * 2.0;
  float fw = fwidth(f) * 2.0;
  float l = smoothstep(1.0 - fw * 1.8, 1.0 - fw * 0.4, d);
  float accent = step(5.5, mod(floor(f), 6.0));
  return vec2(l, accent);
}
void main() {
  vec4 tr = texture2D(uTrail, vUv);
  vec2 disp = tr.rg * 0.075;
  float energy = clamp(tr.b, 0.0, 1.0);
  vec2 cg = contour(vUv - disp * 1.35);
  vec2 cr = cg;
  vec2 cb = cg;
  if (dot(disp, disp) > 1e-7) {
    cr = contour(vUv - disp * 1.0);
    cb = contour(vUv - disp * 1.7);
  }
  // radius revealed by the progress, with a lime wave front
  float r = length((vUv - 0.5) * vec2(uAspect, 1.0));
  float R = uProgress * (0.5 * length(vec2(uAspect, 1.0)) + 0.2);
  float inside = 1.0 - smoothstep(R - 0.14, R, r);
  float front = exp(-pow((r - R) / 0.045, 2.0)) * (1.0 - smoothstep(0.9, 1.0, uProgress));
  vec3 lineCol = mix(uLine, uAccent, cg.y * 0.45);
  vec3 col = uBg;
  col += (lineCol - uBg) * vec3(cr.x, cg.x, cb.x) * inside;
  col += uAccent * cg.x * front;
  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (length(disp) * 9.0 + uTime * 0.15 + vec3(0.0, 0.33, 0.67)));
  col += iri * energy * 0.16;
  gl_FragColor = vec4(col, 1.0);
}
`

const LOAD_MS = 2600
const EXIT_MS = 800
const MAX_MS = 15000 // shortcut: if the world never reports ready (no WebGL), give up waiting after this
const LINE_LOADER = 0x4a / 255
const LINE_HERO = 0x34 / 255
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) // ~ power2.inOut

export default function Loader({ ready, onDone }: { ready: { current: boolean }; onDone: () => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const pct = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const host = wrap.current
    if (!host) return
    const mini = createMini(host)
    if (!mini) {
      onDone()
      return
    }
    const dpr = Math.min(window.devicePixelRatio, 1.5)
    let rtA = mini.target(4, 4)
    let rtB = mini.target(4, 4)
    const sim = mini.program(SIM)
    const view = mini.program(FRAG)
    view.use()
    view.set('uBg', hex('#151515'))
    view.set('uAccent', hex('#c8f03c'))
    let aspect = 1

    const size = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      mini.resize(w, h, dpr)
      aspect = w / Math.max(h, 1)
      rtA?.resize(Math.ceil(w / 4), Math.ceil(h / 4))
      rtB?.resize(Math.ceil(w / 4), Math.ceil(h / 4))
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(host)

    const mouse = [-1, -1]
    const last = [-1, -1]
    let moved = 0
    const onMove = (e: PointerEvent) => {
      mouse[0] = e.clientX / window.innerWidth
      mouse[1] = 1 - e.clientY / window.innerHeight
      moved = 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const start = performance.now()
    let exitAt = 0
    let raf = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const t = now - start
      const progress = Math.min(t / LOAD_MS, ready.current || t > MAX_MS ? 1 : 0.92)
      if (!exitAt && progress >= 1) exitAt = now
      const e = exitAt ? ease(Math.min(1, (now - exitAt) / EXIT_MS)) : 0
      host.style.opacity = String(1 - e)
      if (pct.current) {
        pct.current.textContent = `${Math.round(progress * 100)}%`
        pct.current.style.opacity = exitAt ? '0' : '1'
      }
      if (e >= 1) {
        cancelAnimationFrame(raf)
        onDone()
        return
      }
      if (rtA && rtB) {
        sim.use()
        sim.texture('uPrev', rtA.tex, 0)
        sim.set('uMouse', mouse)
        sim.set('uVel', last[0] < 0 ? [0, 0] : [mouse[0] - last[0], mouse[1] - last[1]])
        sim.set('uAspect', aspect)
        sim.set('uRadius', 0.1)
        sim.set('uActive', moved)
        mini.draw(rtB)
        ;[rtA, rtB] = [rtB, rtA]
      }
      last[0] = mouse[0]
      last[1] = mouse[1]
      moved = 0
      const line = LINE_LOADER + (LINE_HERO - LINE_LOADER) * e
      view.use()
      if (rtA) view.texture('uTrail', rtA.tex, 0)
      view.set('uTime', t / 1000)
      view.set('uAspect', aspect)
      view.set('uProgress', progress)
      view.set('uLine', [line, line, line])
      mini.draw(null)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      ro.disconnect()
      mini.dispose()
    }
  }, [ready, onDone])

  return (
    <div className="loader" aria-hidden="true">
      <div ref={wrap} className="loader__stage" />
      <p ref={pct} className="loader__pct">0%</p>
    </div>
  )
}
