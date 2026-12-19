import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { paused, onActivity } from '../gl/activity'
import { pointer } from '../track'
import { portraitRig, type Pose } from './portraitRig'
import { HAND_URL } from './hands'
import { AVATAR_URL } from './avatar'
import { smooth } from './direct'

type Props = { pose: Pose; still: boolean; visible: boolean }

function PortraitScene({ pose, still, visible }: Props) {
  const call = pose === 'call'
  const [avatarModel, hand] = useGLTF([AVATAR_URL, HAND_URL])
  const avatar = useMemo(() => portraitRig(avatarModel.scene, hand.scene, pose), [avatarModel, hand, pose])
  const look = useRef(new THREE.Vector2())
  const prop = useRef<THREE.Group>(null!)
  const light = useRef<THREE.PointLight>(null!)
  const size = useThree(s => s.size)
  const time = useRef(0)
  const invalidate = useThree(s => s.invalidate)
  useEffect(() => {
    if (!visible) return
    const redraw = () => { if (!paused()) invalidate() }
    redraw()
    return onActivity(redraw)
  }, [invalidate, visible])
  useEffect(() => () => avatar.dispose(), [avatar])
  useFrame(({ camera }, dt) => {
    if (!still && visible && !paused()) invalidate()
    dt = Math.min(dt, .12)
    time.current += dt
    const t = still ? 2 : time.current
    const follow = !still && pointer.active
    const gaze = look.current
    gaze.x = THREE.MathUtils.damp(gaze.x, follow ? pointer.x : 0, 5, dt)
    gaze.y = THREE.MathUtils.damp(gaze.y, follow ? pointer.y : 0, 5, dt)
    avatar.update(t, gaze.x, gaze.y)
    const aspect = size.width / size.height
    const d = Math.max(call ? 1.64 : 1.78, (call ? 1.48 : 1.83) / aspect)
    camera.position.set(.085 * gaze.x, 1.43 + .045 * gaze.y, d)
    camera.lookAt(0, 1.324, 0)
    if (pose === 'no') return
    const object = prop.current
    if (call) {
      object.position.copy(avatar.prop)
      object.position.x -= .036
      object.position.z += .055
      object.rotation.z = -.18 + Math.sin(t * 2) * .05
      object.scale.setScalar(smooth(1.02, 1.55, t))
      object.children.forEach((arc, i) => {
        const wave = .5 + .5 * Math.cos(3.2 * t - i * .75)
        arc.scale.setScalar(1 + .055 * wave)
        const material = (arc as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material
        material.opacity = .35 + .65 * wave
      })
    } else {
      object.position.copy(avatar.prop)
      object.rotation.set(.3 + .08 * gaze.y, t * .48 + .3 * gaze.x, 0)
      object.scale.setScalar(smooth(.05, .86, t))
      object.children.forEach((chip, i) => {
        chip.position.y = (i - 1) * (.065 + .015 * Math.sin(t * 2.4)) + .014 * Math.sin(2.4 * t + .5 * i)
      })
    }
    light.current.position.copy(object.position)
    light.current.intensity = (call ? .016 : .084) * object.scale.x * (1 + .2 * Math.sin(3.2 * t))
  })

  return (
    <>
      <hemisphereLight args={['#dbe8ff', '#8e7163', 1.2]} />
      <directionalLight color="#fff4e6" intensity={2.2} position={[-3, 5, 5]} />
      <directionalLight color="#a3c5ff" intensity={3.5} position={[3, 3, -3]} />
      <directionalLight color={pose === 'no' ? '#ff3526' : '#daff7e'} intensity={pose === 'no' ? 5 : 2.2} position={[-3, 2, -2]} />
      <primitive object={avatar.root} />
      {pose !== 'no' && <pointLight ref={light} color="#c8f03c" distance={.65} />}
      {pose !== 'no' && <group ref={prop}>
        {call ? [0, 1, 2].map(i => (
          <mesh key={i} rotation-z={2.24}>
            <torusGeometry args={[.092 + i * .043, .0052, 10, 54, 1.26]} />
            <meshBasicMaterial transparent color="#c8f03c" toneMapped={false} />
          </mesh>
        )) : [0, 1, 2].map(i => (
          <group key={i}>
            <mesh>
              <boxGeometry args={[.2, .024, .2]} />
              <meshStandardMaterial color={i === 1 ? '#c8f03c' : '#303741'} metalness={.5} roughness={.26} />
            </mesh>
            {[-1, 1].map(side => (
              <mesh key={side} position-y={side * .011}>
                <boxGeometry args={[.201, .002, .201]} />
                <meshBasicMaterial color="#c8f03c" toneMapped={false} />
              </mesh>
            ))}
            <mesh position-y={.014}>
              <boxGeometry args={[.185, .005, .185]} />
              <meshStandardMaterial color="#151719" metalness={.32} />
            </mesh>
            {i === 2 && <mesh position-y={.023}>
              <octahedronGeometry args={[.057]} />
              <meshBasicMaterial color="#d5ff3e" wireframe toneMapped={false} />
            </mesh>}
          </group>
        ))}
      </group>}
    </>
  )
}

export default function Portrait({ pose, still, visible }: Props) {
  return (
    <Canvas
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 34, position: [0, 1.43, 1.75] }}
      dpr={[1, 2.5]}
      frameloop="demand"
    >
      <PortraitScene pose={pose} still={still} visible={visible} />
    </Canvas>
  )
}
