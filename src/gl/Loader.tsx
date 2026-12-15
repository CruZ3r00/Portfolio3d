import { useEffect, useRef } from 'react'
import { createMini, hex } from './mini'
import { NOISE, SIM } from './shaders'
import { pixelRatio } from './resolution'

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTrail;
uniform float uTime;
uniform float uAspect;
uniform float uScroll;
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
  p.y -= uScroll * .13;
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
  vec3 lineCol = mix(uLine, uAccent, cg.y * 0.45);
  vec3 col = uBg;
  col += (lineCol - uBg) * vec3(cr.x, cg.x, cb.x);
  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (length(disp) * 9.0 + uTime * 0.15 + vec3(0.0, 0.33, 0.67)));
  col += iri * energy * 0.16;
  gl_FragColor = vec4(col, 1.0);
}
`

export default function Topography() {
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = wrap.current
    if (!host) return
    const mini = createMini(host)
    if (!mini) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let rtA = mini.target(4, 4)
    let rtB = mini.target(4, 4)
    const sim = mini.program(SIM)
    const view = mini.program(FRAG)
    view.use()
    view.set('uLine', hex('#343434'))
    view.set('uBg', hex('#151515'))
    view.set('uAccent', hex('#c8f03c'))
    let aspect = 1

    const size = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      mini.resize(w, h, pixelRatio(w, h))
      aspect = w / Math.max(h, 1)
      rtA?.resize(Math.ceil(w / 4), Math.ceil(h / 4))
      rtB?.resize(Math.ceil(w / 4), Math.ceil(h / 4))
    }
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
    let raf = 0
    const loop = (now: number) => {
      if (!still) raf = requestAnimationFrame(loop)
      const t = still ? 0 : now - start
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
      view.use()
      if (rtA) view.texture('uTrail', rtA.tex, 0)
      view.set('uTime', t / 1000)
      view.set('uAspect', aspect)
      view.set('uScroll', still ? 0 : scrollY / innerHeight)
      mini.draw(null)
    }
    size()
    const ro = new ResizeObserver(() => {
      size()
      if (still) loop(performance.now())
    })
    ro.observe(host)
    if (!still) raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      ro.disconnect()
      mini.dispose()
    }
  }, [])

  return <div ref={wrap} className="stage topography" aria-hidden="true" />
}
