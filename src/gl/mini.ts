/**
 * WebGL2 minimale per gli shader a schermo intero (sfondo dell'hero e preloader). Prima usavano three.js:
 * 500 KB di libreria da scaricare ed eseguire all'avvio per disegnare un quadrato. Gli shader sono gli stessi,
 * scritti in GLSL ES 1.0 come per three: qui un prefisso li porta in GLSL ES 3.0 (come fa three su WebGL2).
 */

const VERT = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const FRAG_PREFIX = `#version 300 es
#define varying in
#define texture2D texture
out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
`

export type Uniform = number | number[]

export type Program = {
  use: () => void
  set: (name: string, value: Uniform) => void
  texture: (name: string, tex: WebGLTexture, unit: number) => void
}

export type Target = {
  fb: WebGLFramebuffer
  tex: WebGLTexture
  w: number
  h: number
  resize: (w: number, h: number) => void
  dispose: () => void
}

export type Mini = {
  gl: WebGL2RenderingContext
  canvas: HTMLCanvasElement
  /** false se la GPU non sa disegnare su texture half float (la scia del mouse va disattivata) */
  floatTargets: boolean
  program: (frag: string) => Program
  target: (w: number, h: number) => Target | null
  /** disegna il quadrato a schermo intero su `target` (null = canvas) */
  draw: (target: Target | null) => void
  resize: (cssW: number, cssH: number, dpr: number) => void
  dispose: () => void
}

export function createMini(host: HTMLElement): Mini | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'default',
  })
  if (!gl) return null
  host.appendChild(canvas)

  const floatTargets = !!(
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  )

  // un triangolo che copre lo schermo (più leggero di due triangoli)
  const vao = gl.createVertexArray()
  const buf = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const shaders: WebGLShader[] = []
  const programs: WebGLProgram[] = []
  const targets: Target[] = []

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    shaders.push(s)
    return s
  }

  const program = (frag: string): Program => {
    const p = gl.createProgram()!
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FRAG_PREFIX + frag))
    gl.bindAttribLocation(p, 0, 'position')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p))
    programs.push(p)
    const loc = new Map<string, WebGLUniformLocation | null>()
    const at = (n: string) => {
      if (!loc.has(n)) loc.set(n, gl.getUniformLocation(p, n))
      return loc.get(n)!
    }
    return {
      use: () => gl.useProgram(p),
      set: (name, v) => {
        const l = at(name)
        if (typeof v === 'number') gl.uniform1f(l, v)
        else if (v.length === 2) gl.uniform2f(l, v[0], v[1])
        else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2])
        else gl.uniform4f(l, v[0], v[1], v[2], v[3])
      },
      texture: (name, tex, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.uniform1i(at(name), unit)
      },
    }
  }

  // render target half float con filtro lineare (come i WebGLRenderTarget HalfFloat di three)
  const target = (w: number, h: number): Target | null => {
    if (!floatTargets) return null
    const tex = gl.createTexture()!
    const fb = gl.createFramebuffer()!
    const t: Target = {
      fb,
      tex,
      w: 0,
      h: 0,
      resize: (nw, nh) => {
        nw = Math.max(1, nw)
        nh = Math.max(1, nh)
        if (nw === t.w && nh === t.h) return
        t.w = nw
        t.h = nh
        gl.bindTexture(gl.TEXTURE_2D, tex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, nw, nh, 0, gl.RGBA, gl.HALF_FLOAT, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      },
      dispose: () => {
        gl.deleteTexture(tex)
        gl.deleteFramebuffer(fb)
      },
    }
    t.resize(w, h)
    targets.push(t)
    return t
  }

  const draw = (t: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null)
    gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height)
    gl.bindVertexArray(vao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const resize = (cssW: number, cssH: number, dpr: number) => {
    const w = Math.max(1, Math.round(cssW * dpr))
    const h = Math.max(1, Math.round(cssH * dpr))
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
  }

  const dispose = () => {
    targets.forEach((t) => t.dispose())
    programs.forEach((p) => gl.deleteProgram(p))
    shaders.forEach((s) => gl.deleteShader(s))
    gl.deleteBuffer(buf)
    gl.deleteVertexArray(vao)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    canvas.remove()
  }

  return { gl, canvas, floatTargets, program, target, draw, resize, dispose }
}

/** Colore esadecimale in sRGB grezzo (0..1): gli shader scrivono direttamente su schermo. */
export const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
