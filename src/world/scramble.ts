import * as THREE from 'three'
import { SEG, smooth } from './direct'

// A quick cartoon dust-up over the prop change. Scrubbing controls its
// size, while the curls keep chasing each other if the scroll slows down.
export function scramble(parent: THREE.Group) {
  const cloud = new THREE.Group()
  parent.add(cloud)
  const pose = new THREE.Object3D()
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 n;
      void main() {
        n = normalMatrix * mat3(instanceMatrix) * normal;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      void main() {
        vec3 face = normalize(n);
        float shade = dot(face, vec3(-.36, .81, .46));
        vec3 ink = vec3(.022, .025, .04);
        vec3 paper = mix(vec3(.29,.34,.43), vec3(.97,.88,.71), smoothstep(-.15,-.1,shade));
        paper += .32 * smoothstep(.83,.86,shade);
        gl_FragColor = vec4(mix(ink, paper, smoothstep(.21,.26,face.z)), 1.);
      }`,
  }), 28)
  const star = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .4 : 1
    const a = i * Math.PI / 5
    if (!i) star.moveTo(1, 0)
    else star.lineTo(r * Math.cos(a), r * Math.sin(a))
  }
  const sparks = new THREE.InstancedMesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#ffb536' }), 8)
  const streaks = new THREE.InstancedMesh(new THREE.RingGeometry(.98, 1, 36, 1, 0, 1.8), new THREE.MeshBasicMaterial({ color: '#fff3ce' }), 6)
  cloud.add(puffs, sparks, streaks)
  for (const mesh of [puffs, sparks, streaks]) mesh.frustumCulled = false
  const stamp = (mesh: THREE.InstancedMesh, i: number) => {
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
  }
  return (v: number, time: number, camera: THREE.Camera) => {
    const d = v - SEG.peak[0]
    const size = smooth(-.25, -.04, d) * (1 - smooth(.06, .3, d))
    cloud.visible = size > .001
    if (!cloud.visible) return
    const spin = 13 * d + 2.8 * time
    cloud.quaternion.copy(camera.quaternion)
    cloud.position.set(.08, .74 + .055 * Math.sin(6 * spin), .1)
    cloud.scale.set(size, size * (.75 + .065 * Math.cos(5 * spin)), size)
    pose.rotation.z = 0
    for (let i = 0; i < puffs.count; i++) {
      const a = i * 2.4 + (i % 2 ? spin : -spin)
      const r = i < 14 ? .83 : .46
      pose.position.set(r * Math.cos(a), r * Math.sin(a), i < 14 ? .18 : .49)
      pose.scale.setScalar(.45 + .105 * Math.sin(5 * spin + i))
      stamp(puffs, i)
    }
    for (let i = 0; i < sparks.count; i++) {
      const a = i * .7854 + .52 * spin
      const burst = .5 + .5 * Math.sin(4 * spin + i)
      const r = 1.09 + .38 * burst
      pose.position.set(r * Math.cos(a), r * Math.sin(a), .61)
      pose.rotation.z = spin * 3 + i
      pose.scale.setScalar(.067 + .123 * burst)
      stamp(sparks, i)
    }
    for (let i = 0; i < streaks.count; i++) {
      pose.position.set(0, 0, .87)
      pose.rotation.z = (i % 2 ? 3 : -2) * spin + i * 2.4
      pose.scale.setScalar(.83 + i * .104)
      stamp(streaks, i)
    }
    for (const mesh of [puffs, sparks, streaks]) mesh.instanceMatrix.needsUpdate = true
  }
}
