import * as THREE from 'three'
import { smooth, type V3 } from './direct'
import type { Play } from './play'

// Original miniature voxel valley for the CRT. The repeat is four spans of
// the bridge, so the view loops without a cut or a backwards camera move.
export function valley() {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#6ad3ff')
  scene.fog = new THREE.Fog('#b1ebfa', 10, 29)
  const camera = new THREE.PerspectiveCamera(61, 1.25, 0.03, 34)
  const target = new THREE.WebGLRenderTarget(320, 256)
  const cubes: { pos: V3; size: V3; color: string }[] = []
  function block(color: string, pos: V3, size: V3) {
    cubes.push({ pos, size, color })
  }
  block('#2088bc', [0, -0.75, -14], [40, 0.4, 50])
  for (let k = -1; k < 3; k++) {
    const z = -16 * k
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const d = 3.8 + Math.sin(i * 1.57 + s)
        const y = 0.2 + ((i + (s + 1)) % 3) * 0.43
        const a = z - 2 * i
        block('#994e37', [s * (d + 3), y - 1.6, a], [6, 2.7, 2])
        block(i % 2 ? '#94c73c' : '#82bf35', [s * (d + 3), y - 0.18, a], [6, 0.42, 2])
        block('#72dbe1', [s * 2.15, -0.543, a + 0.38 * s], [1.33, 0.02, 0.18])
        const peak = 4 + Math.cos(i * 2.41 + s) * 2.1
        block('#416588', [s * 12, peak * 0.5, a], [5, peak, 2])
        block('#f1fff8', [s * 12, peak, a], [5, 0.53, 2])
        for (let j = 0; j < 3; j++) {
          block(j === 1 ? '#ffcb36' : '#438c41', [s * (d + 0.42 + j * 0.25), y + 0.13, a + j * 0.28], [0.2, 0.25 + j * 0.06, 0.21])
        }
        if (i % 3 === 0) {
          const pink = (s === 1) === (i === 3)
          const x = s * (d + 1.6)
          block('#753634', [x, y + 1.24, a], [0.58, 2.58, 0.62])
          block(pink ? '#dc5880' : '#197557', [x, y + 2.35, a], [3.3, 1.3, 2.9])
          block(pink ? '#ff8b9b' : '#44ac58', [x - 0.18, y + 3.3, a], [2.5, 1.08, 2.4])
          block(pink ? '#ffb4a1' : '#77c64a', [x - 0.27, y + 4.02, a], [1.45, 0.46, 1.54])
        }
      }
      block('#fcffff', [s * 5.7, 6.6, z - 8], [5.3, 0.51, 1.65])
      block('#fcffff', [s * 4.9, 7.11, z - 8], [2.06, 0.69, 1.36])
    }
    for (let i = 0; i < 4; i++) {
      const a = z - 4 * i
      // Stone foundations with copper braces around the water line.
      block('#485276', [0, -0.55, a], [1.64, 1.24, 2.2])
      block('#b4703a', [0, 0.047, a], [1.76, 0.085, 2.31])
      for (const s of [-1, 1]) block('#ffbe50', [s * 0.91, 0.03, a], [0.18, 0.21, 2.32])
    }
  }
  const geo = new THREE.BoxGeometry()
  const mat = new THREE.MeshLambertMaterial()
  const land = new THREE.InstancedMesh(geo, mat, cubes.length)
  const matrix = new THREE.Matrix4()
  const tint = new THREE.Color()
  cubes.forEach(({ pos, size, color }, i) => {
    land.setMatrixAt(i, matrix.makeScale(...size).setPosition(...pos))
    land.setColorAt(i, tint.set(color))
  })
  const sun = new THREE.DirectionalLight('#fff7dc', 2.45)
  sun.position.set(-5, 9, 3)
  scene.add(land, camera, sun, new THREE.HemisphereLight('#fff9ec', '#c0d0ff', 1.85))
  const timber = new THREE.MeshLambertMaterial({ color: '#e99b46' })
  const pale = new THREE.MeshLambertMaterial({ color: '#ffe498' })
  const pieces = Array.from({ length: 10 }, (_, i) => {
    const bridge = new THREE.Group()
    bridge.position.z = 4 - i * 4
    for (let j = -1; j <= 1; j++) {
      const board = new THREE.Mesh(geo, j === 0 ? pale : timber)
      board.scale.set(1.95, 0.23, 0.71)
      board.position.set(0, 0, j * 0.77)
      bridge.add(board)
    }
    scene.add(bridge)
    return bridge
  })
  const hand = new THREE.Mesh(geo, timber)
  hand.scale.setScalar(0.235)
  hand.rotation.set(0.28, -0.56, 0)
  camera.add(hand)
  let frame = -1
  return {
    texture: target.texture,
    render(gl: THREE.WebGLRenderer, p: Play) {
      const n = Math.floor(p.t * 24)
      if (frame === n) return
      frame = n
      const { step, u, phase } = p
      const distance = 4 * (step + smooth(0, 1, u))
      const z = 4 - distance
      const y = 2.06 + 4 * u * (1 - u) * 1.12 + p.cheer * 0.43 - p.gather * 0.14 - p.impact * 0.17
      camera.position.set(0.23 * Math.sin(phase * 2), y, z)
      camera.lookAt(0.86 * p.steer, 0.84 + p.glint * 0.59 - p.gather * 1.1, z - 6.1)
      hand.position.set(0.403 - 0.13 * p.press, -0.315 + 0.15 * p.press + 0.022 * Math.cos(phase * 8), -0.71)
      pieces.forEach((bridge, i) => {
        const lift = i <= step ? 1 : i === step + 1 ? smooth(-0.1, 0.15, p.sincePress) : 0
        bridge.position.y = -0.22 + 0.425 * lift
      })
      const before = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(before)
    },
    dispose() {
      land.dispose()
      for (const resource of [geo, mat, timber, pale, target]) resource.dispose()
    },
  }
}
