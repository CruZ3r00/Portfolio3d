import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { V3 } from './direct'

export const ink = '#151c28'
export const slate = '#354155'
export const steel = '#8fa1b4'
export const porcelain = '#e9e7dc'
export const brass = '#da9350'
export const mint = '#c8f03c'
export const ice = '#72d6ff'
export const amber = '#ffae4d'

export function group(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const part = new THREE.Group()
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

export function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function panel(parent: THREE.Object3D, map: THREE.Texture, w: number, h: number, p: V3) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true }))
  face.position.set(...p)
  parent.add(face)
  return face
}

export function lamp(parent: THREE.Object3D, color: string, radius: number, p: V3) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), new THREE.MeshBasicMaterial({ color }))
  bulb.position.set(...p)
  parent.add(bulb)
  return bulb
}

// Combine the rigid pieces of each moving part. Vertex colours preserve the
// small inlays and hardware without a separate material/draw for each screw.
export class Model {
  private parts: THREE.BufferGeometry[] = []
  private emit: THREE.BufferGeometry[] = []
  private add(geo: THREE.BufferGeometry, color: string, p: V3, rotation?: V3, emission = 0) {
    // Solid vertex colours need no UVs, and unlit inlays need no normals.
    geo.deleteAttribute('uv')
    if (emission) geo.deleteAttribute('normal')
    if (rotation) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)))
    geo.translate(...p)
    const rgb = new THREE.Color(color).multiplyScalar(emission || 1)
    const buffer = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let i = 0; i < buffer.count; i++) buffer.setXYZ(i, rgb.r, rgb.g, rgb.b)
    geo.setAttribute('color', buffer)
    const parts = emission ? this.emit : this.parts
    parts.push(geo.index ? geo.toNonIndexed() : geo)
  }
  box(color: string, size: V3, p: V3, radius = 0, rotation?: V3, emission = 0) {
    const geo = radius ? new RoundedBoxGeometry(...size, 1, radius) : new THREE.BoxGeometry(...size)
    this.add(geo, color, p, rotation, emission)
  }
  cylinder(color: string, radius: number, h: number, p: V3, top = radius, rotation?: V3, emission = 0) {
    this.add(new THREE.CylinderGeometry(top, radius, h, radius > 0.1 ? 36 : 14), color, p, rotation, emission)
  }
  ring(color: string, radius: number, tube: number, p: V3, rotation: V3 = [Math.PI / 2, 0, 0], emission = 0) {
    this.add(new THREE.TorusGeometry(radius, tube, 6, 40), color, p, rotation, emission)
  }
  oval(color: string, radii: V3, p: V3, rotation?: V3) {
    this.add(new THREE.SphereGeometry(1, 16, 10).scale(...radii), color, p, rotation)
  }
  dome(color: string, radii: V3, p: V3) {
    this.add(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(...radii), color, p)
  }
  bar(color: string, a: V3, b: V3, radius: number, emission = 0) {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
    const geo = new THREE.CylinderGeometry(radius, radius, d.length(), 8)
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    this.add(geo, color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], undefined, emission)
  }
  cord(color: string, path: V3[], radius: number, emission = 0) {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)))
    this.add(new THREE.TubeGeometry(curve, path.length * 5, radius, 6), color, [0, 0, 0], undefined, emission)
  }
  finish(parent: THREE.Object3D) {
    for (const parts of [this.parts, this.emit]) {
      if (!parts.length) continue
      const lit = parts === this.emit
      const material = lit ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.51, metalness: 0.19 })
      const mesh = new THREE.Mesh(mergeGeometries(parts), material)
      mesh.castShadow = mesh.receiveShadow = !lit
      parent.add(mesh)
      parts.length = 0
    }
  }
}
