import * as THREE from 'three'
import { EDGE, LAND, STATIONS, X_NOW, airAt, bendAt, depthAt, laneAt, landingX, smooth } from './direct'
import { Model, amber, group, ink, mint, slate, steel } from './model'

// Only the two ends are solid. The light strips become a dotted flight path.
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
  const pts = Array.from({ length: 166 }, (_, i) => {
    const x = EDGE + (LAND - EDGE) * i / 165
    return new THREE.Vector3(route(x), height(x), -0.48)
  })
  const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 430, 0.016, 7, false)
  const progress = { value: 0 }
  const fade = { value: 0 }
  const line = new THREE.ShaderMaterial({
    uniforms: { progress, fade }, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 route;
      void main() {
        route = vec2(position.y, uv.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float progress, fade;
      varying vec2 route;
      void main() {
        float lead = route.x - progress;
        if (lead < 0. && fract(route.y * 245.) > .4) discard;
        vec3 tint = mix(vec3(1.,.37,.04),vec3(.62,1.,.04),route.y);
        vec3 c = lead < 0. ? vec3(.38,.57,.72) : tint * (1.1 + 1.6*exp(-abs(lead)*3.));
        gl_FragColor = vec4(c,fade);
      }`,
  })
  flight.add(new THREE.Mesh(tube, line))
  const markers = Object.values(STATIONS).map(x => {
    const mark = group(flight, route(x), height(x), -0.48)
    const m = new Model()
    m.oval(ink, [0.126, 0.126, 0.055], [0, 0, 0])
    m.ring(mint, 0.115, 0.012, [0, 0, 0.048], [0, 0, 0], 1.52)
    m.ring(steel, 0.18, 0.004, [0, 0, 0], [0, 0, 0], 0.7)
    m.finish(mark)
    return { x, mark }
  })
  // Folded, two-tone cursor, its nose aligned to the tangent of the route.
  const cursor = group(flight)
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
    update(x: number, time: number, flow: number, jump: number) {
      const depth = depthAt(x)
      const air = airAt(x)
      const bend = bendAt(x)
      start.visible = x < EDGE + 3.8
      start.position.set(-2.7 * smooth(EDGE - 0.18, EDGE + 1.12, x), depth, 0)
      end.visible = x > LAND - 6
      end.position.set(landingX(x), depth - depthAt(LAND), 0)
      const hit = smooth(LAND, X_NOW, x)
      const pulse = jump ? smooth(0.7, 1, jump) : hit
      echo.position.set(x - end.position.x, 0.014, 0)
      echo.scale.setScalar(0.1 + 1.18 * pulse)
      echo.material.opacity = Math.sin(Math.PI * pulse)
      flight.visible = air > 0
      if (!flight.visible) return
      flight.position.set(x - bend, depth, 0)
      // Let the cursor lead the feet through the centre of each crossing.
      const lead = 0.43 + 0.86 * (1 - laneAt(x) ** 2)
      const tip = Math.min(LAND, x + lead * air)
      progress.value = height(tip)
      fade.value = air
      cursor.position.set(route(tip), height(tip), -0.31)
      cursor.rotation.z = Math.atan2(route(tip + 0.02) - route(tip - 0.02), 0.04)
      cursor.scale.setScalar(air)
      for (const { x: stop, mark } of markers) {
        mark.scale.setScalar(0.5 + 0.58 * (1 - smooth(0, 1.6, Math.abs(stop - x))))
        mark.visible = Math.abs(stop - x) < 7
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
