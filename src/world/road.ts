import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TILES, TREAD, X_NOW, floorAt, smooth, type V3 } from './direct'

type Part = { size: V3; center: V3; color: string; power: number; angle?: number }

// One draw per geometry, including the recessed hardware. Positions are
// shared with the foot solver and the light sweeps along the actual surface.
export function createRoad() {
  const mesh = new THREE.Group()
  const slabs: Part[] = []
  const trim: Part[] = []
  const bolts: Part[] = []
  const lights: Part[] = []
  const add = (batch: Part[], size: V3, center: V3, color: string, power = 0) =>
    batch.push({ size, center, color, power })

  for (const [i, start] of TILES.entries()) {
    const x = start + TREAD / 2
    const y = floorAt(x)
    const stair = floorAt(x - TREAD) !== y || floorAt(x + TREAD) !== y
    const h = y + 0.18
    // A continuous dark spine under the floating, chamfered walking surface.
    add(trim, [TREAD, h - 0.058, 2.48], [x, h / 2 - 0.209, 0], '#18212b')
    add(slabs, [TREAD - 0.008, 0.074, 2.15], [x, y - 0.037, 0], i % 3 ? '#424855' : '#3c434e')
    if (x > 42) {
      for (const s of [-1, 1]) add(lights, [TREAD, 0.018, 0.046], [x, -0.003, s * 1.17], '#ffffff', 1)
      continue
    }
    for (const s of [-1, 1]) {
      add(slabs, [TREAD - 0.007, 0.115, 0.255], [x, y - 0.051, s * 1.202], '#29313e')
      add(trim, [TREAD - 0.012, 0.013, 0.105], [x, y + 0.003, s * 1.19], '#0d141b')
      add(lights, [TREAD - 0.028, 0.009, 0.042], [x, y + 0.011, s * 1.19], '#ffffff', 0.94)
      add(trim, [TREAD - 0.016, 0.04, 0.032], [x, y - 0.049, s * 1.325], '#111923')
      add(lights, [TREAD - 0.036, 0.013, 0.01], [x, y - 0.047, s * 1.342], '#ffffff', 0.65)
      add(trim, [TREAD - 0.012, 0.018, 0.025], [x, y - 0.104, s * 1.31], '#778598')
      add(trim, [TREAD - 0.014, 0.002, 0.009], [x, y + 0.001, s * 0.917], '#92a0a9')
      for (const end of [-1, 1]) {
        add(bolts, [0.019, 0.004, 0.019], [x + end * 0.214, y + 0.002, s * 0.986], '#121721')
        add(bolts, [0.011, 0.004, 0.011], [x + end * 0.214, y + 0.004, s * 0.986], '#83909b')
      }
      if (i % 3 === 0 || stair) {
        for (let d = -1; d <= 1; d++) {
          add(lights, [0.025, 0.003, 0.08], [x + d * 0.055, y + 0.002, s * 0.828], '#ffffff', 0.25)
        }
      }
      if (y > 0) {
        // A truss follows the height of each riser. Split the taller bays
        // into floors to keep the diagonals at a useful angle.
        const bays = Math.ceil(y / 0.8)
        const pitch = (y - 0.035) / bays
        add(trim, [0.041, y, 0.074], [start + 0.021, y / 2 - 0.112, s * 1.25], '#455162')
        add(trim, [TREAD, 0.05, 0.085], [x, -0.126, s * 1.25], '#354555')
        for (let j = 0; j < bays; j++) {
          const top = y - 0.134 - j * pitch
          add(trim, [TREAD - 0.05, 0.038, 0.063], [x + 0.021, top, s * 1.25], '#576577')
          trim.push({
            size: [Math.hypot(TREAD - 0.064, pitch), 0.039, 0.045],
            center: [x + 0.02, top - pitch / 2, s * 1.254],
            angle: ((i + j) % 2 ? 1 : -1) * Math.atan2(pitch, TREAD - 0.064),
            color: '#394858', power: 0,
          })
          add(trim, [0.086, 0.077, 0.02], [start + 0.021, top - 0.015, s * 1.296], '#293344')
          add(trim, [0.022, 0.022, 0.015], [start + 0.021, top - 0.015, s * 1.312], '#95a1a8')
        }
      }
      if (floorAt(x + s * TREAD) < y) {
        add(trim, [0.024, 0.023, 2.15], [x + s * 0.273, y - 0.063, 0], '#83909b')
        add(lights, [0.012, 0.014, 2.1], [x + s * 0.28, y - 0.043, 0], '#ffffff', 0.47)
        for (let j = 0; j < 3; j++) add(trim, [0.008, 0.003, 1.77], [x + s * (0.18 + j * 0.026), y + 0.001, 0], '#232934')
      }
    }
  }

  const wave = { value: 0 }
  const time = { value: 0 }
  const walker = { value: 0 }
  const motion = { value: new THREE.Vector3() }
  const uniforms = { uWave: wave, uTime: time, uWalker: walker, uMotion: motion }
  // Every fitting on a tread uses the same hinge. Keep its near edge
  // down until the light reaches it, then settle the plate into its seat.
  const hinge = `
    uniform float uWave;
    uniform vec3 uMotion;
    vec3 foldDeck(vec3 p) {
      float x = (floor(instanceMatrix[3].x / ${TREAD}) + .5) * ${TREAD};
      float k = smoothstep(-1.6,.6,uWave-x);
      float drop = uMotion.y * smoothstep(1.7,3.8,x) * (1.-k);
      p.y -= drop * (2.1 + (p.x-x)*.86 + .07*abs(p.z));
      p.y += .035*uMotion.y*sin(k*3.14159)*smoothstep(1.7,3.8,x);
      return p;
    }
  `
  const material = new THREE.MeshStandardMaterial({ roughness: 0.58, metalness: 0.32 })
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = hinge + 'varying vec3 vDeck;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
        vec3 raw = (instanceMatrix * vec4(position,1.)).xyz;
        vDeck = foldDeck(raw);
        vec3 colX = instanceMatrix[0].xyz, colY = instanceMatrix[1].xyz;
        transformed.xy += (vDeck.y - raw.y) * vec2(colX.y/dot(colX,colX), colY.y/dot(colY,colY));`)
    sh.fragmentShader = 'varying vec3 vDeck; uniform vec3 uMotion; uniform float uWave, uWalker, uTime;\n' + sh.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float x = vDeck.x;
      float z = abs(vDeck.z);
      float grain = fract(52.982 * fract(dot(floor(vDeck.xz*450.),vec2(.06711,.00584))));
      diffuseColor.rgb *= .92 + grain * .16;
      float tread = fract(x/${TREAD});
      float top = smoothstep(.5,.95,normal.y);
      float slots = step(.885,tread) * step(.78,z) * step(z,.9);
      float rivet = length(fract(vec2(tread*22., vDeck.z*38.))-.5);
      diffuseColor.rgb *= 1. - .48 * slots * (1.-smoothstep(.15,.43,rivet)) * top;
      float seam = min(tread,1.-tread);
      diffuseColor.rgb *= 1. - .29 * exp(-seam*38.) * top;
      vec3 tint = mix(vec3(1.,.43,.09),vec3(.62,.95,.08),smoothstep(2.,${X_NOW.toFixed(1)},x));
      float lit = smoothstep(0.,1.4,uWave-x) * smoothstep(1.5,4.,uWave);
      float pool = exp(-2.2*abs(x-uWalker));
      float edge = exp(-7.*abs(z-1.19)) * smoothstep(.5,.95,normal.y);
      float dx = x-uWalker;
      float pulse = exp(-abs(dx)*1.6) * abs(uMotion.x);
      float pad = sin(3.14159*tread);
      float stripes = smoothstep(.58,.61,z)*(1.-smoothstep(.64,.66,z));
      float runner = pow(.5+.5*cos((dx-abs(z)*.42)*9.), 5.);
      float ring = length(vec2(dx,z));
      float land = smoothstep(.71,.99,uMotion.z);
      float ripple = exp(-abs(ring - land*1.72)*31.)*sin(3.14159*land);
      totalEmissiveRadiance += tint * lit * top * (.16 * pad * pulse + .73 * stripes * runner * pulse + ripple * .84);
      totalEmissiveRadiance += tint * lit * (edge * .095 + pool * .03);
      totalEmissiveRadiance += tint * exp(-4.*abs(x-uWave)) * smoothstep(1.5,4.,uWave) * .32;`)
  }
  const light = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: hinge + `
      attribute float power;
      varying vec2 vData;
      void main() {
        vec4 p = vec4(foldDeck((instanceMatrix * vec4(position,1.)).xyz),1.);
        vData = vec2(p.x,power);
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      uniform float uWave, uTime, uWalker;
      uniform vec3 uMotion;
      varying vec2 vData;
      void main(){
        float x=vData.x;
        vec3 tint=mix(vec3(1.,.4,.045),vec3(.62,1.,.05),smoothstep(2.,${X_NOW.toFixed(1)},x));
        float runner=pow(.5+.5*cos(x*.99-uTime*2.7),15.);
        float level=smoothstep(-.2,.4,uWave-x)*smoothstep(1.5,4.,uWave);
        float flare=exp(-2.*abs(x-uWave)) * smoothstep(1.5,4.,uWave);
        float glow = level*(.84+runner*1.1+exp(-abs(x-uWalker))*.68)+flare*2.1;
        glow += level * abs(uMotion.x) * exp(-abs(x-uWalker)*.88) * (1.+cos(9.*(x-uWalker)));
        gl_FragColor=vec4(tint*(glow*vData.y+.025),1.);
      }`,
  })
  const matrix = new THREE.Matrix4()
  const scale = new THREE.Vector3()
  const color = new THREE.Color()
  function batch(parts: Part[], geometry: THREE.BufferGeometry, mat: THREE.Material) {
    const group = new THREE.InstancedMesh(geometry, mat, parts.length)
    if (mat === light) geometry.setAttribute('power', new THREE.InstancedBufferAttribute(Float32Array.from(parts, p => p.power), 1))
    parts.forEach((part, i) => {
      matrix.makeRotationZ(part.angle ?? 0).scale(scale.set(...part.size)).setPosition(...part.center)
      group.setMatrixAt(i, matrix)
      if (mat !== light) group.setColorAt(i, color.set(part.color))
    })
    group.receiveShadow = mat !== light
    mesh.add(group)
    return group
  }
  const groups = [
    batch(slabs, new RoundedBoxGeometry(1, 1, 1, 1, 0.04), material),
    batch(trim, new THREE.BoxGeometry(), material),
    batch(bolts, new THREE.CylinderGeometry(1, 1, 1, 6), material),
    batch(lights, new THREE.BoxGeometry(), light),
  ]
  return {
    mesh,
    update(w: number, x: number, t: number, flow: number, v: number, jump: number) {
      motion.value.set(flow, smooth(4.5, 5.35, v) * (1 - smooth(6.26, 6.69, v)), jump)
      wave.value = w
      walker.value = x
      time.value = t
    },
    dispose() {
      for (const group of groups) {
        group.geometry.dispose()
        group.dispose()
      }
      material.dispose()
      light.dispose()
    },
  }
}
