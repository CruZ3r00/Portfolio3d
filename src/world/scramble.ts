import * as THREE from 'three'
import { smooth } from './direct'

// Puffs emerge from the pad, chair and CRT in sequence, then spiral
// around the seated figure before scattering past the new monitors.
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
  }), 36)
  const star = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .4 : 1
    const a = i * Math.PI / 5
    if (!i) star.moveTo(1, 0)
    else star.lineTo(r * Math.cos(a), r * Math.sin(a))
  }
  const sparks = new THREE.InstancedMesh(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ color: '#ffb536' }), 8)
  const streaks = new THREE.InstancedMesh(new THREE.RingGeometry(.98, 1, 36, 1, 0, 1.8), new THREE.MeshBasicMaterial({ color: '#fff3ce' }), 6)
  cloud.add(puffs)
  for (const mesh of [puffs, sparks, streaks]) mesh.frustumCulled = false
  const stamp = (mesh: THREE.InstancedMesh, i: number) => {
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
  }
  const floor = new THREE.Vector3(-.44, .12, 0)
  const glass = new THREE.Vector3(.69, .48, -.21)
  const orbit = new THREE.Vector3()
  const accents = new THREE.Group()
  accents.add(sparks, streaks)
  cloud.add(accents)
  return (phase: number, camera: THREE.Camera, source: THREE.Vector3) => {
    cloud.visible = phase > .13 && phase < 1
    if (!cloud.visible) return
    const spin = 9.5 * smooth(.12, .98, phase)
    const swell = smooth(.24, .49, phase) * (1 - smooth(.51, .84, phase))
    const scatter = smooth(.5, 1, phase)
    pose.rotation.z = 0
    for (let i = 0; i < puffs.count; i++) {
      const band = i % 3
      const start = .13 + .052 * band + .1 * i / puffs.count
      const emerge = smooth(start, start + .16, phase)
      const fade = 1 - smooth(.52 + .08 * band, .76 + .24 * i / puffs.count, phase)
      const a = i * 2.4 + spin * (1 + .13 * band)
      const r = .5 + .21 * Math.cos(i * 5) + scatter * (.9 + .32 * Math.sin(i))
      const height = .29 + .39 * band + .14 * Math.sin(a * 2) + .37 * scatter
      orbit.set(-.13 + r * Math.cos(a), height, -r * Math.sin(a))
      pose.position.copy(band === 0 ? source : band === 1 ? floor : glass).lerp(orbit, emerge)
      pose.scale.setScalar(.001 + emerge * fade * (.09 + .24 * swell) * (1 + .31 * Math.sin(i * 7 + spin)))
      stamp(puffs, i)
    }
    accents.position.set(-.1, .77, 0)
    accents.quaternion.copy(camera.quaternion)
    const flash = smooth(.19, .45, phase) * (1 - smooth(.58, .92, phase))
    accents.visible = flash > .001
    accents.scale.set(.5 + .48 * flash + scatter, .32 + .44 * flash + scatter, 1)
    for (let i = 0; i < sparks.count; i++) {
      const a = i * .7854 + .65 * spin
      const burst = .5 + .5 * Math.sin(2 * spin + i)
      const r = .92 + .28 * burst
      pose.position.set(r * Math.cos(a), r * Math.sin(a), .32)
      pose.rotation.z = spin * 3 + i
      pose.scale.setScalar(flash * (.055 + .08 * burst))
      stamp(sparks, i)
    }
    for (let i = 0; i < streaks.count; i++) {
      pose.position.set(0, 0, .45)
      pose.rotation.z = spin * (1 + .14 * i) + i * 2.4
      pose.scale.setScalar(flash * (.63 + i * .11))
      stamp(streaks, i)
    }
    for (const mesh of [puffs, sparks, streaks]) mesh.instanceMatrix.needsUpdate = true
  }
}
