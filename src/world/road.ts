import * as THREE from 'three'
import { ALBUM, EDGE, LAND, airAt, bendAt, depthAt, laneAt, landingX, smooth } from './direct'
import { Model, amber, group, ink, mint, slate, steel } from './model'

// Only the two ends are solid. The cursor leaves a short luminous wake between them.
function deck(parent: THREE.Group, from: number, to: number, color: string) {
  const part = group(parent)
  const m = new Model()
  const width = to - from
  const centre = (from + to) / 2
  m.box(ink, [width, 0.13, 2.56], [centre, -0.105, 0], 0.036)
  const count = Math.round(width / 0.56)
  const pitch = width / count
  for (let i = 0; i < count; i++) {
    const x = from + (i + 0.5) * pitch
    m.box(i % 3 ? '#424855' : '#3c434e', [pitch - 0.007, 0.072, 2.14], [x, -0.036, 0], 0.008)
    for (const side of [-1, 1]) {
      m.box(slate, [pitch - 0.006, 0.091, 0.253], [x, -0.047, side * 1.204], 0.01)
      m.box(ink, [pitch - 0.01, 0.008, 0.104], [x, 0, side * 1.19])
      m.box(color, [pitch - 0.03, 0.009, 0.039], [x, 0.006, side * 1.19], 0, undefined, 1.24)
      m.box(color, [pitch - 0.04, 0.014, 0.01], [x, -0.058, side * 1.334], 0, undefined, 0.83)
      m.box(steel, [pitch - 0.05, 0.003, 0.008], [x, 0, side * 0.91])
      for (const end of [-1, 1]) {
        m.cylinder(ink, 0.021, 0.005, [x + end * 0.21, 0.001, side * 0.98])
        m.cylinder(steel, 0.01, 0.006, [x + end * 0.21, 0.002, side * 0.98])
      }
      if (!(i % 3)) for (let n = -1; n <= 1; n++) m.box(color, [0.018, 0.003, 0.074], [x + n * 0.055, 0, side * 0.83])
    }
  }
  for (const edge of [from, to]) {
    m.box(slate, [0.058, 0.17, 2.58], [edge, -0.086, 0], 0.015)
    m.box(color, [0.026, 0.004, 2.39], [edge, 0, 0], 0, undefined, 1.32)
  }
  m.finish(part)
  return part
}

const route = (x: number) => bendAt(x) - 1.16 * laneAt(x) + 0.12 * Math.sin(x * 1.48)
const height = (x: number) => 0.86 - depthAt(x)

export function createRoad() {
  const mesh = new THREE.Group()
  const start = deck(mesh, -3.2, 1.66, amber)
  const end = deck(mesh, -3.92, 4.48, mint)
  const flight = group(mesh)
  // A single ribbon behind the paper plane. Its first row and the wing
  // share an origin and depth. There is no geometry ahead of the nose.
  const segments = 48
  const ribbon = new THREE.PlaneGeometry(1, 1, 1, segments)
  const vertices = ribbon.attributes.position as THREE.BufferAttribute
  vertices.setUsage(THREE.DynamicDrawUsage)
  const fade = { value: 0 }
  const wake = new THREE.Mesh(ribbon, new THREE.ShaderMaterial({
    uniforms: { fade }, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 trail;
      void main() {
        trail = vec2(uv.x * 2. - 1., uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float fade;
      varying vec2 trail;
      void main() {
        float age = 1. - trail.y;
        float d = trail.x * trail.x;
        float core = exp(-d * 125.) * (1. - smoothstep(.0, .56, age));
        float haze = exp(-d * 5.) * (1. - smoothstep(.0, 1., age));
        vec3 glow = vec3(1., .74, .19) * (.44 * haze + 1.4 * core);
        gl_FragColor = vec4(glow, fade);
      }`,
  }))
  wake.name = 'wake'
  wake.frustumCulled = false
  flight.add(wake)
  let lastTip = -1
  // Dragged away from the route, he takes the plane along: each row of the ribbon trails the one before.
  const stray = Array.from({ length: segments + 1 }, () => new THREE.Vector3())
  const nowhere = new THREE.Vector3()
  let clock = 0

  // Folded, two-tone cursor, its nose aligned to the tangent of the route.
  const cursor = group(flight)
  cursor.name = 'paper-plane'
  const wing = new THREE.BufferGeometry()
  wing.setAttribute('position', new THREE.Float32BufferAttribute([
    0,-.196,0, -.142,.14,0, 0,.064,.08,
    0,-.196,0, 0,.064,.08, .142,.14,0,
    0,-.196,0, 0,.064,.08, .018,.175,-.06,
  ], 3))
  wing.setAttribute('color', new THREE.Float32BufferAttribute([
    1,1,1, 1,1,1, .77,1,.92, 1,1,1, .16,.48,.75, .51,.84,1, .5,1,0, .8,1,.2, .15,.43,0,
  ], 3))
  cursor.add(new THREE.Mesh(wing, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })))

  // Two depths of passing motes. Stretch only along the current draft.
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 136)
  const pose = new THREE.Object3D()
  const color = new THREE.Color()
  sparks.frustumCulled = false
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  for (let i = 0; i < sparks.count; i++) sparks.setColorAt(i, color.set([mint, '#a3d8ff', amber, '#ffffff'][i % 4]).multiplyScalar(0.35 + (i % 7) * 0.18))
  flight.add(sparks)
  const echo = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72),
    new THREE.MeshBasicMaterial({ color: mint, transparent: true, depthWrite: false }))
  echo.rotation.x = -Math.PI / 2
  end.add(echo)
  return {
    mesh,
    update(x: number, time: number, flow: number, jump: number, landing = 0, pull = nowhere) {
      const dt = Math.min(.1, Math.max(0, time - clock))
      clock = time
      const depth = depthAt(x)
      const air = airAt(x)
      const bend = bendAt(x)
      start.visible = x < EDGE + 3.8
      start.position.set(-2.7 * smooth(EDGE - 0.18, EDGE + 1.12, x), depth, 0)
      end.visible = x > LAND - 6
      end.position.set(landingX(x), depth - depthAt(LAND), 0)
      const pulse = jump ? smooth(0.7, 1, jump) : landing
      echo.position.set(x - end.position.x, 0.014, 0)
      echo.scale.setScalar(0.1 + 1.18 * pulse)
      echo.material.opacity = jump ? Math.sin(Math.PI * pulse) : smooth(0, .13, pulse) * (1 - smooth(.13, 1, pulse))
      flight.visible = air > 0
      if (!flight.visible) return
      flight.position.set(x - bend, depth, 0)
      // Let the cursor lead the feet through the centre of each crossing.
      const lead = 0.43 + 0.86 * (1 - laneAt(x) ** 2)
      const tip = Math.min(LAND, x + lead * air)
      // Fold the paper plane away as the avatar reaches for the real paper.
      const leadIn = air * (1 - smooth(ALBUM.x - 6, ALBUM.x - 1, x))
      const astray = pull.lengthSq() + stray[segments].lengthSq() > 1e-8
      if (astray) stray.forEach((p, i) => p.lerp(i ? stray[i - 1] : pull, 1 - Math.exp(-dt * (i ? 110 : 7))))
      else stray.forEach(p => p.setScalar(0))
      if (tip !== lastTip || fade.value !== leadIn || astray) {
        lastTip = astray ? -1 : tip
        fade.value = leadIn
        cursor.position.set(route(tip), height(tip), -0.31).add(stray[0])
        cursor.scale.setScalar(leadIn)
        // The same tangent turns the nose and the ribbon's cross-section.
        for (let i = 0; i <= segments; i++) {
          const u = i / segments
          const at = tip - 1.82 * u
          // towards the tail, along the route and then along the detour
          const [a, b] = [stray[Math.max(0, i - 1)], stray[Math.min(segments, i + 1)]]
          const span = 1.82 * (i && i < segments ? 2 : 1) / segments
          const tx = (b.x - a.x) / span - (route(at + .01) - route(at - .01)) / .02
          const ty = (b.y - a.y) / span + 1
          if (!i) cursor.rotation.z = Math.atan2(-tx, ty)
          const half = (.109 + .072 * u) / Math.max(1e-6, Math.hypot(tx, ty))
          const cx = route(at) + stray[i].x
          const cy = height(tip) + 1.82 * u + stray[i].y
          const z = stray[i].z - .31
          vertices.setXYZ(i * 2, cx - ty * half, cy + tx * half, z)
          vertices.setXYZ(i * 2 + 1, cx + ty * half, cy - tx * half, z)
        }
        vertices.needsUpdate = true
      }
      for (let i = 0; i < sparks.count; i++) {
        const layer = (i % 11) / 11
        const u = (i * 0.618034) % 1
        const y = ((i * 2.77 + depth * (0.25 + 0.92 * layer) + time * 0.14) % 10) - 4
        pose.position.set(bend * 0.46 + (u - 0.5) * 14, y - depth, -6.8 + layer * 8.6)
        const r = (0.005 + i % 5 * 0.003) * air
        pose.scale.set(r, r + air * Math.abs(flow) * layer * 0.42, r)
        pose.rotation.z = 0.13 * flow * Math.cos(x * 0.5)
        pose.updateMatrix()
        sparks.setMatrixAt(i, pose.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    },
    dispose() {
      mesh.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
          if (o instanceof THREE.InstancedMesh) o.dispose()
        }
      })
    },
  }
}
