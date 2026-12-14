/** Shader condivisi da sfondo dell'hero e preloader (GLSL ES 1.0; vedi mini.ts per il prefisso WebGL2). */

// Simulazione della scia: avvezione con la propria velocità, decadimento, nuova "goccia" dal mouse.
export const SIM = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uMouse;      // 0..1
uniform vec2 uVel;        // velocità del mouse in uv/frame
uniform float uAspect;
uniform float uRadius;
uniform float uActive;
void main() {
  vec4 prev = texture2D(uPrev, vUv - texture2D(uPrev, vUv).rg * 0.012);
  vec4 s = prev * vec4(0.955, 0.955, 0.94, 1.0);
  vec2 d = (vUv - uMouse) * vec2(uAspect, 1.0);
  float g = exp(-dot(d, d) / (uRadius * uRadius)) * uActive;
  s.rg += uVel * g * 28.0;
  s.b = min(1.0, s.b + g * clamp(length(uVel) * 40.0, 0.0, 1.0));
  gl_FragColor = s;
}
`

export const NOISE = /* glsl */ `
// simplex noise 2D (Ashima Arts / Ian McEwan, MIT)
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`
