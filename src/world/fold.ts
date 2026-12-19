import * as THREE from 'three'
import { printSheet } from './print'
import type { Fold } from './paper'

// The back is printed separately. Its registration dot is on the other
// side after the flip, and its dial continues into the full-screen portal.
const fragmentShader = /* glsl */ `
  uniform sampler2D face;
  uniform vec3 paper;
  uniform float aspect, fade;
  uniform vec3 rim[6];
  varying vec3 sheet;
  // A soft shadow under the returned edge. The gap between the two
  // layers controls the width of the penumbra as the corner lifts away.
  float shadow() {
    float shade = 0.;
    for (int i = 0; i < 5; i++) {
      vec3 a = rim[i], b = rim[i + 1];
      vec2 edge = b.xy - a.xy;
      float t = clamp(dot(sheet.xy - a.xy, edge) / max(.00001, dot(edge, edge)), 0., 1.);
      vec3 delta = mix(a, b, t) - sheet;
      float spread = .017 + max(0., delta.z) * .19;
      float distance = length(delta.xy + vec2(-.024, -.036) * delta.z);
      shade = max(shade, (1. - smoothstep(0., spread, distance)) * smoothstep(.04, .20, delta.z));
    }
    return shade;
  }
  varying vec2 st;
  varying vec3 n;
  float line(float d, float halfWidth) {
    float aa = max(fwidth(d) * .55, .0002);
    return 1. - smoothstep(halfWidth - aa, halfWidth + aa, abs(d));
  }
  float imprint(vec2 p) {
    float r = length(p);
    float scale = min(aspect, .78);
    float theta = atan(p.y, p.x);
    float ticks = line(sin(60. * theta) * r / 60., .00065);
    float ring = line(r - .362 * scale, .0011) + line(r - .466 * scale, .00065);
    float ink = .28 * ring + .49 * ticks * line(r - .40 * scale, .014 * scale);
    ink += .62 * line(r - .437 * scale, .002) * smoothstep(.44, .46, abs(sin(theta)));
    // A small down arrow and the corner dot give the reverse a clear top.
    vec2 a = p / scale;
    float stem = max(abs(a.x), abs(a.y - .013) - .098);
    float head = max(abs(a.y + .098 - abs(a.x)) * .707, (abs(a.x) + a.y - .095) * .707);
    ink += .84 * line(max(0., min(stem, head)), .009);
    ink += .87 * (1. - smoothstep(.005, .007, length(p - vec2(.45375, aspect * .5 - .049))));
    return min(1., ink);
  }
  void main() {
    vec2 p = (st - .5) * vec2(1., aspect);
    vec2 q = abs(p) - vec2(.5, .5 * aspect) + .029;
    float edge = length(max(q, vec2(0.))) + min(max(q.x, q.y), 0.) - .029;
    float coverage = 1. - smoothstep(-fwidth(edge), .0, edge);
    if (coverage <= .0) discard;

    vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec3 colour = gl_FrontFacing ? texture2D(face, st).rgb :
      mix(paper, vec3(.08,.095,.025), imprint(p) * fade);
    // Raking light reveals the moving crease without tinting the print.
    float slope = 1. - max(0., N.z);
    float light = 1. - .41 * slope + dot(N.xy, vec2(-.18, .16));
    float glint = pow(max(0., dot(N, normalize(vec3(-.57, .33, .85)))), 24.);
    if (gl_FrontFacing) light *= 1. - .32 * shadow();
    colour = colour * light + .085 * glint + .18 * line(edge, .0011);
    gl_FragColor = vec4(colour, coverage);
  }
`

// A single double-sided mesh, rendered to the existing WebGL canvas after
// tone mapping. Preserve the DOM print's sRGB values and clear only depth.
export function createFold() {
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, .1, 10)
  camera.position.z = 5
  const geometry = new THREE.PlaneGeometry(1, 1, 56, 32)
  const { position, uv } = geometry.attributes
  if (position instanceof THREE.BufferAttribute) position.setUsage(THREE.DynamicDrawUsage)
  const uniforms = {
    face: { value: null as THREE.CanvasTexture | null },
    paper: { value: new THREE.Color() },
    rim: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
    aspect: { value: 1 }, fade: { value: 1 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms, fragmentShader, side: THREE.DoubleSide, transparent: true,
    vertexShader: `
      varying vec2 st;
      varying vec3 n;
      varying vec3 sheet;
      void main() {
        sheet = position;
        st = uv;
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let previous: Fold | undefined
  let viewport = 0

  function draw(gl: THREE.WebGLRenderer, fold: Fold, width: number, height: number) {
    if (fold !== previous || viewport !== width || camera.bottom !== -height) {
      const { face, surface, x, y, angle, aspect, progress } = fold
      if (previous?.face !== face || viewport !== width || camera.bottom !== -height) {
        uniforms.face.value?.dispose()
        uniforms.face.value = new THREE.CanvasTexture(printSheet(face, aspect))
        uniforms.paper.value.setStyle(getComputedStyle(face).getPropertyValue('--accent').trim()).convertLinearToSRGB()
        viewport = camera.right = width
        camera.bottom = -height
      }
      uniforms.aspect.value = aspect
      uniforms.fade.value = 1 - THREE.MathUtils.smoothstep(progress, .74, .94)
      for (let i = 0; i < uv.count; i++) {
        const p = surface.point(uv.getX(i), 1 - uv.getY(i))
        position.setXYZ(i, p.x, -p.y, p.z)
      }
      // Trace the upper edge towards the grip, then down the free side.
      uniforms.rim.value.forEach((v, i) => {
        const p = i < 2 ? surface.point(.5 + .25 * i, 0) : surface.point(1, (i - 2) / 3)
        v.set(p.x, -p.y, p.z)
      })
      position.needsUpdate = true
      geometry.computeVertexNormals()
      mesh.position.set(x, -y, 0)
      mesh.rotation.z = -angle
      mesh.scale.setScalar(fold.width)
      // Use the same scale along all three axes for the normals.
      camera.position.z = fold.width * 2
      camera.far = fold.width * 4
      camera.updateProjectionMatrix()
      previous = fold
    }
    const clear = gl.autoClear
    gl.autoClear = false
    try {
      gl.clearDepth()
      gl.render(scene, camera)
    } finally {
      gl.autoClear = clear
    }
  }
  function dispose() {
    geometry.dispose()
    uniforms.face.value?.dispose()
    material.dispose()
  }
  return { draw, dispose, prepare: (gl: THREE.WebGLRenderer) => gl.compileAsync(scene, camera) }
}
