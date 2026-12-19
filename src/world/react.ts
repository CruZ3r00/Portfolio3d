import * as THREE from 'three'
import { clamp01, smooth } from './direct.ts'

// What answers a click. Every prop only counts its clicks, and the scene draws the rest from here.
export type Item = {
  proxy: THREE.Mesh
  count: number
  turns: number // the count again, catching up without a jump
  age: number // seconds since the last click
  click?: () => void
}
const LONG = 99

export function createItems() {
  const items: Item[] = []
  return {
    items,
    /** Call before the scene moves the parent: the box is measured along the world's axes. */
    add(object: THREE.Object3D, click?: () => void): Item {
      object.updateWorldMatrix(true, true)
      // the pointer looks for a box instead of every triangle
      const box = new THREE.Box3().setFromObject(object)
      const proxy = new THREE.Mesh(new THREE.BoxGeometry(...box.getSize(new THREE.Vector3())), new THREE.MeshBasicMaterial({ visible: false }))
      box.getCenter(proxy.position)
      object.attach(proxy)
      const item: Item = { proxy, count: 0, turns: 0, age: LONG, click }
      proxy.userData.item = item
      items.push(item)
      return item
    },
    /** still: reduced motion, straight to the result. */
    update(dt: number, still: boolean) {
      for (const item of items) {
        item.age = still ? LONG : Math.min(LONG, item.age + dt)
        item.turns = still ? item.count : THREE.MathUtils.damp(item.turns, item.count, 1.8, dt)
      }
    },
  }
}

/** A knock that dies out. */
export const shake = (age: number, hertz: number, decay: number) => Math.exp(-decay * age) * Math.sin(2 * Math.PI * hertz * age)
export const hop = (age: number, length = .34) => {
  const u = clamp01(age / length)
  return 4 * u * (1 - u)
}

/** How far along a line the pointer's ray passes closest to it. */
export function along({ origin, direction }: THREE.Ray, point: THREE.Vector3, axis: THREE.Vector3) {
  const b = axis.dot(direction)
  const ahead = direction.dot(point) - direction.dot(origin)
  return (b * ahead - axis.dot(point) + axis.dot(origin)) / (1 - b * b)
}

/** Back to the path after letting go: leaves with the speed of the hand, lands with none. */
export function drift(from: THREE.Vector3, speed: THREE.Vector3, seconds: number, length: number, out: THREE.Vector3) {
  const t = clamp01(seconds / length)
  return out.copy(from).multiplyScalar((1 + 2 * t) * (1 - t) ** 2).addScaledVector(speed, length * t * (1 - t) ** 2)
}

// The chair rolls away from the desk, and he walks it back with his heels. Everything
// follows from the distance left, so a planted foot never slides.
export const REACH = .85
const PACE = .56 // one step of each foot
/** 1 in the middle of each pull, 0 while the other foot reaches out. */
export const effortAt = (back: number) => .5 + .5 * Math.cos(4 * Math.PI * back / PACE)
export function rollHome(back: number, dt: number) {
  return Math.max(0, back - dt * Math.min(.16 + .62 * effortAt(back), .03 + 5 * back))
}
export function paddleAt(back: number, left: boolean) {
  const q = (back / PACE + (left ? .25 : .75)) % 1
  if (q <= .5) return { forward: PACE * (q - .25), lift: 0 }
  const u = 2 * q - 1
  return { forward: PACE * (.25 - .5 * smooth(0, 1, u)), lift: Math.sin(Math.PI * u) }
}
