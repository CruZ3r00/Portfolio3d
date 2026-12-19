// The backdrop, ported from the topographic background package (sfondo-topografico): contour lines of
// simplex noise drifting slowly, one line in six in the accent colour, and a liquid pointer wake simulated
// in a ping-pong texture at a quarter of the resolution that bends the lines, splits them into three
// channels and tints them iridescent. Here it is a postprocessing effect, so far geometry also dissolves
// into it (this replaces fog), and the floor carries the same lines in world space.
import * as THREE from 'three'
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { NOISE, SIM } from '../gl/shaders'

/** A hex colour as raw sRGB components (0..1): the field is computed in sRGB like the original, then linearised. */
export const srgb = (h: string) => {
  const n = parseInt(h.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

const BLACK = new THREE.DataTexture(new Uint8Array(4), 1, 1)
BLACK.needsUpdate = true

export const field = {
  uniforms: {
    uTrail: new THREE.Uniform<THREE.Texture>(BLACK),
    uTime: new THREE.Uniform(0),
    uFloorFade: new THREE.Uniform(0),
    uNight: new THREE.Uniform(0),
    uFlight: new THREE.Uniform(new THREE.Vector2()),
    uFlow: new THREE.Uniform(0),
    uAspect: new THREE.Uniform(1),
    uRes: new THREE.Uniform(new THREE.Vector2(1, 1)),
    uBg: new THREE.Uniform(srgb('#151515')),
    uLine: new THREE.Uniform(srgb('#343434')),
    uAccent: new THREE.Uniform(srgb('#C8F03C')),
    uShift: new THREE.Uniform(new THREE.Vector2()),
    uTwirl: new THREE.Uniform(new THREE.Vector4()),
    uDensity: new THREE.Uniform(0.04),
  },
}

/**
 * The pointer wake: two half-float targets at a quarter of the canvas size, swapped every frame.
 * rg is velocity, b is energy. Without float render targets there is no wake (the field still draws).
 */
export function createTrail(gl: THREE.WebGLRenderer) {
  const ok = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }
  let a = new THREE.WebGLRenderTarget(4, 4, opts)
  let b = new THREE.WebGLRenderTarget(4, 4, opts)
  const mat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: SIM,
    uniforms: {
      uPrev: { value: a.texture },
      uMouse: { value: new THREE.Vector2(-1, -1) },
      uVel: { value: new THREE.Vector2() },
      uAspect: { value: 1 },
      uRadius: { value: 0.09 },
      uActive: { value: 0 },
    },
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  })
  // one triangle that covers the screen
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const quad = new THREE.Mesh(tri, mat)
  quad.frustumCulled = false
  const cam = new THREE.OrthographicCamera()
  const last = new THREE.Vector2(-1, -1)
  let decay = 0

  return {
    /** Advance one frame. x, y: pointer in uv (0..1, y up); w, h: canvas size in CSS pixels. */
    step(x: number, y: number, active: boolean, w: number, h: number) {
      if (!ok) return
      // At .955 decay per step the wake has vanished after 210 frames.
      // No offscreen draws at all on touch-only devices.
      if (active && (x !== last.x || y !== last.y)) decay = 210
      if (decay === 0) {
        field.uniforms.uTrail.value = BLACK
        if (!active) last.set(-1, -1)
        return
      }
      decay--
      a.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      b.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
      const u = mat.uniforms
      const moving = active && last.x >= 0
      u.uPrev.value = a.texture
      u.uMouse.value.set(x, y)
      u.uVel.value.set(moving ? x - last.x : 0, moving ? y - last.y : 0)
      u.uAspect.value = w / Math.max(h, 1)
      u.uActive.value = active ? 1 : 0
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(b)
      gl.render(quad, cam)
      gl.setRenderTarget(prev)
      ;[a, b] = [b, a]
      field.uniforms.uTrail.value = a.texture
      if (active) last.set(x, y)
      else last.set(-1, -1)
    },
    dispose() {
      field.uniforms.uTrail.value = BLACK
      a.dispose()
      b.dispose()
      mat.dispose()
      tri.dispose()
    },
  }
}

export const FIELD_GLSL = /* glsl */ `
uniform sampler2D uTrail;
uniform float uTime;
uniform float uFlow;
uniform float uAspect;
uniform vec2 uRes;
uniform vec3 uBg;
uniform vec3 uLine;
uniform vec3 uAccent;
uniform vec2 uShift;
uniform float uDensity;
uniform vec2 uFlight;
uniform float uFloorFade;

float horizon(float dist) { return smoothstep(17., 21., dist); }

${NOISE}
float topoField(vec2 p) {
  float t = uTime * 0.035;
  return snoise(p * 0.9 + vec2(t, -t * 0.6)) * 0.6 + snoise(p * 2.1 - vec2(t * 0.8, t)) * 0.25;
}

// x: 1 on a contour line, 0 between lines; y: 1 on the accent line (one in six); z: line width in field units
vec3 topoContour(vec2 p) {
  float f = topoField(p) * 9.0;
  float d = abs(fract(f) - 0.5) * 2.0;
  float fw = fwidth(f) * 2.0;
  float l = smoothstep(1.0 - fw * 1.8, 1.0 - fw * 0.4, d);
  float accent = step(5.5, mod(floor(f), 6.0));
  return vec3(l, accent, fw);
}

// screen uv to field coordinates (the shift drifts the map as the camera travels)
vec2 topoP(vec2 uv) {
  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
  return p * (2.2 + 0.12 * uFlow * dot(p,p)) + uShift;
}

vec3 topoIri(vec2 disp) { return 0.5 + 0.5 * cos(6.2831 * (length(disp) * 9.0 + uTime * 0.15 + vec3(0.0, 0.33, 0.67))); }

vec3 topoLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
`

/** Screen-space backdrop and depth fog. Pixels the scene left empty get the map plus whatever was drawn there. */
export class FieldEffect extends Effect {
  constructor() {
    super(
      'FieldEffect',
      FIELD_GLSL +
        /* glsl */ `
uniform vec4 uTwirl;
uniform float uNight;
// Pull the outlines of the room and the contours underneath it into
// the same spiral. The radius is measured in projected scene units.
void mainUv(inout vec2 uv) {
  if (uTwirl.z <= 0.) return;
  vec2 aspectScale = vec2(uAspect, 1.);
  vec2 p = (uv - uTwirl.xy) * aspectScale;
  float falloff = 1. - smoothstep(.02, uTwirl.w, length(p));
  float angle = uTwirl.z * falloff * falloff;
  float c = cos(angle), s = sin(angle);
  vec2 twisted = uTwirl.xy + mat2(c, -s, s, c) * p / aspectScale;
  vec2 edge = min(uv, 1. - uv);
  uv = mix(uv, twisted, smoothstep(0., .14, min(edge.x, edge.y)));
}
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec4 tr = texture2D(uTrail, uv);
  vec2 disp = tr.rg * 0.075;
  float energy = clamp(tr.b, 0.0, 1.0);
  // aberration: the three channels read the field displaced by different amounts, only where the wake is alive
  vec3 cg = topoContour(topoP(uv - disp * 1.35));
  vec3 cr = cg;
  vec3 cb = cg;
  if (dot(disp, disp) > 1e-7) {
    cr = topoContour(topoP(uv - disp * 1.0));
    cb = topoContour(topoP(uv - disp * 1.7));
  }
  float current = pow(.5+.5*cos((uv.x + uv.y*.34 - uShift.x*2.7)*7.0), 6.);
  vec3 lineCol = mix(uLine, uAccent, cg.y * (0.35 + abs(uFlow)*.42*current));
  vec3 col = uBg + (lineCol - uBg) * vec3(cr.x, cg.x, cb.x) * 0.9;
  col += topoIri(disp) * energy * 0.13;
  // vignette: the edges go back to the plain background
  vec2 q = uv - 0.5;
  col = mix(uBg, col, 1. - smoothstep(0.2, 0.75, length(q * vec2(1.0, 1.25))));
  // Backlit clouds drift more slowly than the route. Keep the contours
  // faintly visible as the light goes from blue to sunset to night.
  if (uFlight.x > 0.) {
    float h = uFlight.y;
    float sunset = smoothstep(.22,.6,h);
    float night = max(smoothstep(.56,.91,h), uNight);
    vec3 zenith = mix(vec3(.045,.126,.25),vec3(.18,.085,.275),sunset);
    vec3 haze = mix(vec3(.25,.60,.77),vec3(.98,.44,.215),sunset);
    zenith = mix(zenith,vec3(.035,.044,.12),night);
    haze = mix(haze,vec3(.16,.29,.45),night);
    vec2 p = vec2(q.x*uAspect,q.y);
    vec2 drift = p * vec2(2.1,3.8) + vec2(.015*uTime, -6.4*h);
    float fringe = snoise(drift) + .43*snoise(drift*2.35) + .16*snoise(drift*5.4);
    float cloud = smoothstep(.27,1.08,fringe+.28*abs(p.x));
    float glow = exp(-2.8*length(p-vec2(-.26,-.22)));
    float light = .12+.65*pow(1.-uv.y,1.65)+.36*glow;
    vec3 sky = mix(zenith,haze,light);
    sky += (haze+.24)*(.12*cloud+.22*glow) * (1.-.33*night);
    sky += .32*(col-uBg);
    col = mix(col,sky,uFlight.x);
  }
  vec3 map = topoLinear(col);
  if (depth >= 0.99999) {
    outputColor = vec4(map + inputColor.rgb, 1.0);
    return;
  }
  float dist = -getViewZ(depth);
  float f = 1.0 - exp(-pow(uDensity * dist, 2.0));
  // The lens backs away on tall phones. Leave the avatar and dioramas clear.
  float farFloor = horizon(dist);
  f = max(f, farFloor * uFloorFade);
  // The additive wake doesn't write depth. Beyond the horizon the floor
  // has already faded to black, so preserve the glow just as over empty sky.
  // During touchdown the lit floor comes back. Adding its colour a
  // second time would draw a hard line across the sky at the far clip.
  vec3 sky = map + inputColor.rgb * (farFloor * smoothstep(.95, 1., uFlight.x));
  outputColor = vec4(mix(inputColor.rgb, sky, f), 1.0);
}`,
      {
        attributes: EffectAttribute.DEPTH,
        blendFunction: BlendFunction.SET,
        uniforms: new Map<string, THREE.Uniform>(Object.entries(field.uniforms)),
      },
    )
  }
}

/** Dust anchored to the room, with a periodic volume along the road.
 * Cap both size and brightness so near particles cannot flood the bloom pass. */
export function createDust() {
  const count = 112
  const geo = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  let seed = 1347
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    positions.set([rand() * 16, 0.28 + rand() * 4.65, -5.8 + rand() * 8.3], i * 3)
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const state = new THREE.Vector4()
  const material = new THREE.ShaderMaterial({
    uniforms: { uState: { value: state }, uTime: field.uniforms.uTime, uFlow: field.uniforms.uFlow },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec4 uState;
      uniform float uTime, uFlow;
      varying vec3 vTint;
      varying float vIntensity;
      void main() {
        vec3 p = position;
        float phase = p.z * 12.35 + p.x * 2.88;
        float t = uTime * (.32 + .09*sin(phase)) + phase;
        float dx = mod(p.x - uState.x + 8., 16.) - 8.;
        p.x = dx + uState.x + sin(t)*.12 - uFlow*.28;
        p.y += .14*cos(t*1.3) + .36*uState.y;
        p.z += .11*sin(1.1*t);
        vec4 eye = modelViewMatrix * vec4(p,1.);
        float dist = max(.25,-eye.z);
        float fade = (1.-smoothstep(6.6,8.,abs(dx)))*smoothstep(.42,1.7,dist);
        gl_PointSize = clamp((26.+10.*cos(phase))*uState.w/dist, 2., 12.*uState.w);
        gl_Position = projectionMatrix * eye;
        vIntensity = fade * (.34+.2*sin(t*2.7)+.16*abs(uFlow)) * (1.-.84*uState.z);
        vTint = mix(vec3(1.,.55,.18), vec3(.6,.9,1.), .5+.5*sin(phase));
      }`,
    fragmentShader: `
      varying vec3 vTint;
      varying float vIntensity;
      void main(){
        vec2 p = gl_PointCoord-.5;
        float r2 = dot(p,p);
        float glow = (.75*exp(-155.*r2)+.25*exp(-19.*r2))*(1.-smoothstep(.14,.25,r2));
        gl_FragColor = vec4(vTint, glow*vIntensity);
      }`,
  })
  const points = new THREE.Points(geo, material)
  points.frustumCulled = false
  return {
    points,
    update(x: number, y: number, dark: number, dpr: number) {
      state.set(x, y, dark, dpr)
    },
    dispose() {
      material.dispose()
      geo.dispose()
    },
  }
}

/** The floor: the same lines laid out on the ground in world space, bent by the wake read in screen space. */
export function fieldFloorMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#0E0E0E', roughness: 1 })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, field.uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFieldPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFieldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFieldPos;\n' + FIELD_GLSL)
      // Fade the distant floor before transparent lights are added to it.
      .replace('#include <opaque_fragment>', `
        outgoingLight *= 1. - horizon(vViewPosition.z) * uFlight.x;
        #include <opaque_fragment>`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
  {
    vec4 tr = texture2D(uTrail, gl_FragCoord.xy / uRes);
    vec2 disp = tr.rg * 0.075 * 4.0;
    vec3 c = topoContour(vFieldPos.xz * 0.3 - disp);
    // At grazing angles even adjacent pixels can sample unrelated contours.
    float fade = (1.0 - smoothstep(0.35, 0.9, c.z)) * (1.0 - smoothstep(6.0, 17.0, distance(cameraPosition, vFieldPos)));
    vec3 lineCol = mix(uLine, uAccent, c.y * 0.35);
    vec3 col = (lineCol - uBg) * c.x * 0.9 * fade + topoIri(disp) * clamp(tr.b, 0.0, 1.0) * 0.13;
    totalEmissiveRadiance += topoLinear(max(col, 0.0)) * 1.6;
  }`,
      )
  }
  return m
}
