import { Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Sparkles, useGLTF, useTexture } from '@react-three/drei'
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { HERO_CAM, JUMP_V, MONITOR_X, PORTAL, X_NOW, ageAt, clamp01, climbAt, direct, frameFor, lerp, smooth, stepY, walkPhaseAt } from './direct'
import { playAt, readingAt, seatPhase } from './play'
import { AVATAR_URL, CHAIR_URL, KID_MAP_URL, PAD_URL, TV_URL, createAvatar } from './avatar'
import { createStations } from './props'
import { createRoad } from './road'
import { FieldEffect, createTrail, field, fieldFloorMaterial, srgb } from './field'
import { pointer, track } from '../track'

const ready = playAt(0)
const still = playAt(1.18)
const reading = playAt(1.18, 1)
const live = { v: 0, vel: 0, shot: direct(0), age: ageAt(X_NOW), play: ready, hold: 0 }

const DEBUG_CAM = import.meta.env.DEV ? new URLSearchParams(location.search).get('cam') : null

// backdrop palette (sRGB): today is the package's #151515 / #343434 / lime; childhood is a warm version of it
const BG_KID = srgb('#17120E')
const BG_NOW = srgb('#151515')
const BG_DARK = srgb('#050505')
const LINE_KID = srgb('#3A3027')
const LINE_NOW = srgb('#343434')
const LINE_DARK = srgb('#0C0C0C')
const ACCENT_KID = srgb('#FFB040')
const ACCENT_NOW = srgb('#C8F03C')
const buffer = new THREE.Vector2()

function Director() {
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const trail = useMemo(() => createTrail(gl), [gl])
  const game = useRef({ seconds: 0, seat: 0 })
  useEffect(() => () => trail.dispose(), [trail])

  useFrame(({ clock, camera }, dt) => {
    dt = Math.min(dt, 0.12)
    const prev = live.v
    live.v = track.lv
    live.vel = (live.v - prev) / Math.max(dt, 1e-3)
    const shot = direct(live.v)
    live.shot = shot
    live.age = ageAt(shot.ax)
    // He arrives carrying the pad behind the portal. The run starts as
    // he settles into the seat, then pauses when he gets up again.
    live.hold = live.v < PORTAL.cut ? 0 : 1 - smooth(5.43, 5.8, live.v)
    if (live.hold && !track.reduced) {
      game.current.seat = seatPhase(game.current.seat, shot.sit, dt)
      shot.sit = smooth(0, 1, game.current.seat) * live.hold
      game.current.seconds += dt * smooth(0.7, 1, shot.sit)
      live.play = playAt(game.current.seconds, readingAt(live.v))
    } else {
      game.current.seat = game.current.seconds = 0
      live.play = track.reduced && live.hold ? (shot.dark ? reading : still) : ready
    }

    const era = smooth(8, 24, live.age)
    const u = field.uniforms
    u.uBg.value.copy(BG_KID).lerp(BG_NOW, era).lerp(BG_DARK, shot.dark * 0.85)
    u.uLine.value.copy(LINE_KID).lerp(LINE_NOW, era).lerp(LINE_DARK, shot.dark * 0.9)
    u.uAccent.value.copy(ACCENT_KID).lerp(ACCENT_NOW, era).lerp(LINE_DARK, shot.dark * 0.9)
    u.uDensity.value = lerp(0.05, 0.032, era)
    u.uRes.value.copy(gl.getDrawingBufferSize(buffer))
    u.uAspect.value = size.width / size.height
    if (!track.reduced) {
      u.uTime.value = clock.elapsedTime
      trail.step(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5, pointer.active, size.width, size.height)
    }

    const height = lerp(1.25, 1.76, smooth(8, 18, live.age))
    const f = frameFor(shot, size.width / size.height, height)
    let [x, y] = f.cam
    if (pointer.active && !track.reduced) {
      x += pointer.x * 0.12
      y += pointer.y * 0.05
    }
    camera.position.set(x, y, f.cam[2])
    u.uShift.value.set(x * 0.035, 0)
    camera.lookAt(f.target[0], f.target[1], f.target[2])
    if (DEBUG_CAM) {
      // dev only: ?cam=face, ?cam=hand or ?cam=body,  plus ?side=1 for a profile view
      const head = height - 0.24
      const d = DEBUG_CAM === 'face' ? 0.75 : DEBUG_CAM === 'hand' ? 1.5 : 3
      const side = new URLSearchParams(location.search).get('side') ? 1 : 0
      const ty = DEBUG_CAM === 'face' ? head : DEBUG_CAM === 'hand' ? height * 0.6 : height / 2
      camera.position.set(shot.ax + d * side, ty, d * (1 - side))
      camera.lookAt(shot.ax, ty, 0)
    }
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - f.fov) > 0.01) {
      camera.fov = f.fov
      camera.updateProjectionMatrix()
    }
  }, -2)
  return null
}

function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!)
  const rim = useRef<THREE.DirectionalLight>(null!)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const screen = useRef<THREE.PointLight>(null!)
  const warm = useMemo(() => new THREE.Color('#FFD7B0'), [])
  const cool = useMemo(() => new THREE.Color('#EEF2FF'), [])
  const sky = useMemo(() => new THREE.Color('#86CAFF'), [])
  const gold = useMemo(() => new THREE.Color('#FFCE72'), [])
  useFrame(() => {
    const { shot } = live
    const era = smooth(8, 24, live.age)
    const lit = 1 - shot.dark
    key.current.intensity = 2.3 * lerp(0.05, 1, lit)
    key.current.color.copy(warm).lerp(cool, era)
    key.current.position.set(shot.ax + 2.5, 5.5, 5.5)
    key.current.target.position.set(shot.ax, 0.8, 0)
    key.current.target.updateMatrixWorld()
    rim.current.intensity = 2.2 * lerp(0.15, 1, lit)
    rim.current.position.set(shot.ax - 4, 3.2, -5)
    rim.current.target.position.set(shot.ax, 1, 0)
    rim.current.target.updateMatrixWorld()
    hemi.current.intensity = 0.7 * lerp(0.04, 1, lit)
    const flash = live.play.glint * shot.sit
    screen.current.color.copy(sky).lerp(gold, flash * 0.78)
    screen.current.intensity = shot.ax < 6 ? 0.48 + 0.7 * shot.dark + 0.45 * flash + 0.1 * live.play.spring * shot.sit : 0
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#A9BBD0', '#1B1510', 0.7]} />
      <directionalLight
        ref={key}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
      />
      <directionalLight ref={rim} color="#8FC2FF" />
      <pointLight ref={screen} color="#9AD6FF" position={[MONITOR_X - 0.5, 0.75, 0.05]} distance={4} decay={1.6} />
      <pointLight color="#CFE6FF" position={[X_NOW + 0.25, 1.25, -1.1]} intensity={1.6} distance={4} decay={1.6} />
      <pointLight color="#FFC27A" position={[X_NOW + 1.22, 1.24, -1.05]} intensity={0.57} distance={2.1} decay={1.8} />
    </>
  )
}

function WorldProps() {
  const [pad, tv, chair] = useGLTF([PAD_URL, TV_URL, CHAIR_URL])
  const road = useMemo(() => createRoad(), [])
  useEffect(() => () => road.dispose(), [road])
  const stations = useMemo(() => createStations(pad.scene, tv.scene, chair.scene), [pad, tv, chair])
  useEffect(() => () => stations.dispose(), [stations])
  const floor = useMemo(() => fieldFloorMaterial(), [])
  useFrame(({ clock, gl }) => {
    const wave = live.shot.wave
    const t = track.reduced ? 0 : clock.elapsedTime
    road.update(wave, live.shot.ax, t)
    stations.update(wave, t, live.play, live.shot.sit, live.shot.ax, live.v, gl)
  })
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[40, -0.18, 0]} receiveShadow>
        <planeGeometry args={[400, 160]} />
        <primitive object={floor} attach="material" />
      </mesh>
      <primitive object={road.mesh} />
      <primitive object={stations.root} />
    </>
  )
}

function Avatar({ onPlayer2 }: { onPlayer2: () => void }) {
  const gltf = useGLTF(AVATAR_URL)
  const kidMap = useTexture(KID_MAP_URL)
  const pad = useGLTF(PAD_URL)
  const av = useMemo(() => createAvatar(gltf, kidMap, pad.scene), [gltf, kidMap, pad])
  useEffect(() => () => av.dispose(), [av])
  const st = useRef({ lastAx: X_NOW, amt: 0, lastV: 0, jumpAt: -9 })
  const dust = useRef<THREE.Group>(null!)
  useFrame(({ clock }, dt) => {
    dt = Math.min(Math.max(dt, 1e-3), 0.05)
    const s = live.shot
    const speed = Math.abs(s.ax - st.current.lastAx) / dt
    st.current.lastAx = s.ax
    st.current.amt = THREE.MathUtils.damp(st.current.amt, clamp01(speed / 0.8), 9, dt)
    const presenting = s.ax > 0 && s.ax < X_NOW ? s.look : 0
    const look = pointer.active && !track.reduced ? s.look*(1-0.64*presenting) : 0
    // the jump plays once, in time, each time the scroll crosses into the close going forward
    const t = clock.elapsedTime
    if (st.current.lastV < JUMP_V && live.v >= JUMP_V && !track.reduced) st.current.jumpAt = t
    st.current.lastV = live.v
    const jump = clamp01((t - st.current.jumpAt) / 1.1)
    av.root.position.set(s.ax, stepY(s.ax), 0)
    av.root.rotation.set(0, s.yaw, 0)
    av.update({
      distance: s.ax,
      presenting,
      discovery: smooth(5.65,5.98,live.v) * (1-smooth(6.34,6.69,live.v)),
      age: live.age,
      walkPhase: walkPhaseAt(s.ax),
      walkAmt: track.reduced ? 0 : st.current.amt,
      sit: s.sit,
      pockets: s.pockets,
      offer: s.offer,
      headYaw: look * pointer.x * 0.55,
      headPitch: -look * pointer.y * 0.22,
      hold: live.hold,
      play: live.play,
      time: track.reduced ? 0 : clock.elapsedTime,
      climb: climbAt(s.ax),
      jump: jump < 1 ? jump : 0,
    })
    dust.current.position.set(s.ax, stepY(s.ax), 0)
  })
  const onPad = (e: ThreeEvent<MouseEvent>) => {
    if (live.shot.offer < 0.5) return
    e.stopPropagation()
    onPlayer2()
  }
  const hover = (on: boolean) => () => {
    document.documentElement.toggleAttribute('data-hot3d', on && live.shot.offer > 0.5)
  }
  return (
    <>
      <primitive object={av.root} onClick={onPad} onPointerOver={hover(true)} onPointerOut={hover(false)} />
      <group ref={dust}>
        <Sparkles count={70} scale={[14, 5, 9]} position={[0, 2.2, -1]} size={2.2} speed={0.25} opacity={0.5} color="#E9E6DF" />
      </group>
    </>
  )
}

function Effects({ lite }: { lite: boolean }) {
  const offset = useMemo(() => new THREE.Vector2(), [])
  const backdrop = useMemo(() => new FieldEffect(), [])
  useFrame(() => {
    const k = Math.min(1, Math.abs(live.vel) / 4) * 0.5
    offset.set(0.0022 * k, 0.0011 * k)
  })
  return (
    <EffectComposer multisampling={lite ? 0 : 4}>
      <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={0.45} radius={0.6} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {/* after tone mapping, so the backdrop lands on screen with the package's exact colours */}
      <primitive object={backdrop} />
      <Vignette offset={0.3} darkness={0.5} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.35} />
    </EffectComposer>
  )
}

/** Reports the first frame drawn with everything loaded (it sits after the avatar inside the same Suspense). */
function Ready({ onReady }: { onReady: () => void }) {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    onReady()
  })
  return null
}

export default function World({ onPlayer2, onReady, fallback }: { onPlayer2: () => void; onReady: () => void; fallback: ReactNode }) {
  const lite = useMemo(() => matchMedia('(pointer: coarse)').matches || innerWidth < 700, [])
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, lite ? 1.5 : 1.75]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 36, near: 0.05, far: 160, position: HERO_CAM }}
      fallback={fallback}
    >
      <Director />
      <Lights />
      <Effects lite={lite} />
      <Suspense fallback={null}>
        <WorldProps />
        <Avatar onPlayer2={onPlayer2} />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}

useGLTF.preload(AVATAR_URL)
useGLTF.preload([PAD_URL, TV_URL, CHAIR_URL])
