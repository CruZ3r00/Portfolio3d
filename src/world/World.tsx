import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { onActivity, paused } from '../gl/activity'
import { filmRatio, frameBudget } from '../gl/resolution'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { ALBUM, HERO_CAM, JUMP_V, MONITOR_X, PORTAL, SEG, STATIONS, STATION_RADIUS, X_NOW, EDGE, LAND, ageAt, airAt, bendAt, changeAt, clamp01, compressionAt, depthAt, direct, frameFor, landingPhase, laneAt, launchAt, lerp, rollAt, smooth, walkPhaseAt, walkWeight } from './direct'
import { playAt, readingAt, seatPhase, stillAt, tramAt } from './play'
import { AVATAR_URL, CHAIR_URL, PAD_URL, PC_URL, SIT_BACK, TV_URL, createAvatar } from './avatar'
import { createChildhood, createStations } from './props'
import { HAND_URL } from './hands'
import { createRoad } from './road'
import { FieldEffect, createDust, createTrail, field, fieldFloorMaterial, srgb } from './field'
import { createFold } from './fold'
import { pointer, track } from '../track'

const ready = playAt(0)
const still = playAt(1.18)
const live = { v: 0, time: 0, shot: direct(0), age: ageAt(X_NOW), play: ready, hold: 0, jump: 0, landing: 0, gaze: new THREE.Vector2() }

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
const source = new THREE.Vector3()

function Director() {
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const trail = useMemo(() => createTrail(gl), [gl])
  const game = useRef({ seconds: 0, seat: 0, jumpAt: -9 })
  useEffect(() => () => trail.dispose(), [trail])

  useFrame(({ camera }, dt) => {
    // The GSAP and R3F callbacks can run in either order. Commit the CSS
    // transform here so the palm sees the same corner on this very frame.
    if (dt > .1) dt = .05
    if (!track.reduced && !paused() && track.redraw) track.album?.(track.lv, dt)
    if (!track.reduced && !paused()) live.time += dt
    const prev = live.v
    live.v = track.lv
    live.landing = landingPhase(live.v)
    if (prev < JUMP_V && live.v >= JUMP_V && !track.reduced) game.current.jumpAt = live.time
    if (live.v < JUMP_V - 0.06) game.current.jumpAt = -9
    const jump = clamp01((live.time - game.current.jumpAt) / 1.1)
    live.jump = jump < 1 ? Math.max(0.001, jump) : 0
    const follow = pointer.active && !track.reduced
    live.gaze.x = THREE.MathUtils.damp(live.gaze.x, follow ? pointer.x : 0, 7, dt)
    live.gaze.y = THREE.MathUtils.damp(live.gaze.y, follow ? pointer.y : 0, 7, dt)
    const shot = direct(live.v)
    live.shot = shot
    const phase = changeAt(live.v)
    live.age = shot.ax === 0 ? lerp(8.5, ageAt(0), smooth(.35, .76, phase)) : ageAt(shot.ax)
    // He arrives carrying the pad behind the portal. The run starts as
    // he settles into the seat, then pauses when he gets up again.
    live.hold = live.v >= PORTAL.cut && live.v < SEG.peak[0] ? 1 : 0
    if (live.hold && !track.reduced) {
      game.current.seat = seatPhase(game.current.seat, shot.sit, dt)
      shot.sit = smooth(0, 1, game.current.seat)
      game.current.seconds += dt * smooth(0.7, 1, shot.sit) * (1 + 8 * smooth(3.79, 4.09, live.v))
      live.play = playAt(game.current.seconds, readingAt(live.v))
      // Pull the pad in, then punch the jump button and kick off the spin.
      if (phase > 0) {
        live.play.gather += smooth(0, .13, phase) * (1 - smooth(.13, .23, phase))
        live.play.press += smooth(.12, .19, phase) * (1 - smooth(.19, .26, phase))
        live.play.cheer += smooth(.16, .29, phase) * (1 - smooth(.29, .46, phase))
      }
    } else {
      game.current.seat = live.v >= SEG.peak[0] ? 1 : 0
      game.current.seconds = 0
      live.play = track.reduced && live.hold ? still : ready
    }

    const era = smooth(8, 24, live.age)
    const u = field.uniforms
    u.uBg.value.copy(BG_KID).lerp(BG_NOW, era).lerp(BG_DARK, shot.dark * 0.85)
    u.uLine.value.copy(LINE_KID).lerp(LINE_NOW, era).lerp(LINE_DARK, shot.dark * 0.9)
    u.uAccent.value.copy(ACCENT_KID).lerp(ACCENT_NOW, era).lerp(LINE_DARK, shot.dark * 0.9)
    u.uDensity.value = lerp(0.05, 0.032, era)
    u.uRes.value.copy(gl.getDrawingBufferSize(buffer))
    u.uAspect.value = size.width / size.height
    u.uFlow.value = track.flow
    if (!track.reduced) {
      u.uTime.value = live.time
      trail.step(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5, pointer.active, size.width, size.height)
    }

    const height = lerp(1.25, 1.76, smooth(8, 18, live.age))
    const f = frameFor(shot, size.width / size.height, height)
    const flow = track.flow
    const travel = smooth(6.6, 6.96, live.v) * (1 - smooth(SEG.close[0] - .17, SEG.close[0] + .16, live.v))
    const orbit = track.reduced ? 0 : Math.sin(live.time * 0.42) * (0.036 + 0.115 * shot.look * travel)
    const recoil = Math.sin(Math.PI * smooth(0.7, 0.99, live.jump))
    const impact = compressionAt(live.landing)
    const lift = Math.sin(Math.PI * smooth(0.26, 0.8, live.jump))
    const x = f.cam[0] + live.gaze.x * 0.11 + orbit - 0.19 * travel * flow
    const y = f.cam[1] + live.gaze.y * 0.046 + 0.08 * lift - 0.045 * recoil - .065 * impact
    const z = f.cam[2] + 0.16 * travel * Math.abs(flow) + 0.18 * lift
    camera.position.set(x, y, z)
    u.uShift.value.set(x * 0.035, live.v * 0.045 - depthAt(shot.ax) * 0.104)
    u.uFlight.value.set(airAt(shot.ax), shot.ax / X_NOW)
    camera.lookAt(f.target[0] + 0.08 * travel * flow, f.target[1] + 0.11 * lift - .04 * impact, f.target[2])
    camera.rotateZ(-0.011 * travel * flow + 0.048 * airAt(shot.ax) * Math.sin(shot.ax * 0.59))
    const fov = f.fov + Math.abs(flow) * (0.65 + 1.35 * travel) + 1.4 * lift
    if (DEBUG_CAM) {
      // dev only: ?cam=face, ?cam=hand or ?cam=body,  plus ?side=1 for a profile view
      const head = height - 0.24
      const d = DEBUG_CAM === 'face' ? 0.75 : DEBUG_CAM === 'hand' ? 1.5 : 3
      const side = new URLSearchParams(location.search).get('side') ? 1 : 0
      const ty = DEBUG_CAM === 'face' ? head : DEBUG_CAM === 'hand' ? height * 0.6 : height / 2
      camera.position.set(shot.ax + d * side, ty, d * (1 - side))
      camera.lookAt(shot.ax, ty, 0)
    }
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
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
    const pulse = Math.abs(track.flow)
    key.current.intensity = 2.3 * lerp(0.05, 1, lit)
    key.current.color.copy(warm).lerp(cool, era)
    key.current.position.set(shot.ax + 2.5, 5.5, 5.5)
    key.current.target.position.set(shot.ax, 0.8, 0)
    key.current.target.updateMatrixWorld()
    rim.current.intensity = (2.2 + 0.84 * pulse) * lerp(0.15, 1, lit)
    rim.current.position.set(shot.ax - 4, 3.2, -5)
    rim.current.target.position.set(shot.ax, 1, 0)
    rim.current.target.updateMatrixWorld()
    hemi.current.intensity = 0.7 * lerp(0.04, 1, lit)
    const flash = live.play.glint * shot.sit
    const room = live.v < SEG.peak[0] ? 1 : shot.sit
    screen.current.position.set(lerp(shot.ax + 1.15 * laneAt(shot.ax), MONITOR_X - 0.5, room), lerp(1.42, 0.75, room), lerp(-1.04, 0.05, room))
    const city = shot.ax > (STATIONS.atm + STATIONS.invision) / 2 && shot.ax < ALBUM.x
    screen.current.color.copy(sky).lerp(gold, lerp(city ? 0.05 : 0.87, flash * 0.78, room))
    screen.current.intensity = room * (0.48 + 0.7 * shot.dark + 0.45 * flash + 0.1 * live.play.spring * shot.sit)
      + shot.look * smooth(4, 6, shot.ax) * (1 - smooth(STATIONS.invision, ALBUM.x, shot.ax)) * 0.74
    if (room && !live.hold && shot.ax === 0) {
      screen.current.position.set(.23, 1.26, .12)
      screen.current.intensity = room * (.45 + .07 * Math.sin(live.time * 4))
    }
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

// Match the composer's linear render target when compiling off-screen.
// Compiling against the canvas would create a different sRGB program.
function usePrepare() {
  const get = useThree(s => s.get)
  return useMemo(() => (object: THREE.Object3D) => {
    const { gl, camera, scene } = get()
    const before = gl.getRenderTarget()
    const target = new THREE.WebGLRenderTarget(1, 1)
    try {
      gl.setRenderTarget(target)
      return gl.compileAsync(object, camera, scene)
    } finally {
      gl.setRenderTarget(before)
      target.dispose()
    }
  }, [get])
}

function Childhood() {
  const [tv, chair] = useGLTF([TV_URL, CHAIR_URL])
  const room = useMemo(() => createChildhood(tv.scene, chair.scene), [tv, chair])
  const gl = useThree((s) => s.gl)
  const prepare = usePrepare()
  useLayoutEffect(() => {
    room.prepare(gl)
    prepare(room.root)
  }, [room, gl, prepare])
  useEffect(() => () => room.dispose(), [room])
  useFrame(() => {
    const t = track.reduced ? stillAt(live.shot.ax) : live.time
    room.update(t, live.play, live.shot.sit, live.v, gl)
  })
  return <primitive object={room.root} />
}

// The city models load independently of the avatar and the studio.
function CityModels({ stations }: { stations: ReturnType<typeof createStations> }) {
  const prepare = usePrepare()
  const [tram, pole] = useGLTF(['/props/vintage-tram.glb', '/props/smartpole-15.glb'])
  const models = useMemo(() => {
    const car = tram.scene.clone()
    car.rotation.y = -Math.PI / 2
    car.scale.setScalar(0.17)
    const wheels = [1, 2].map(n => car.getObjectByName('Wheelset_' + n)!)
    const front = car.getObjectByName('Door_FL1')!
    const back = car.getObjectByName('Door_RL1')!
    const smart = pole.scene.clone()
    const lamps: THREE.MeshStandardMaterial[] = []
    smart.traverse(o => {
      if (o instanceof THREE.Mesh && o.material.name.startsWith('rgb_')) {
        const mat = o.material.clone()
        mat.emissive.copy(mat.color)
        o.material = mat
        lamps.push(mat)
      }
    })
    return { car, smart, front, back, wheels, lamps }
  }, [tram, pole])
  useLayoutEffect(() => {
    stations.tram.add(models.car)
    stations.pole.add(models.smart)
    prepare(models.car)
    prepare(models.smart)
    return () => {
      models.car.removeFromParent()
      models.smart.removeFromParent()
      models.lamps.forEach(m => m.dispose())
    }
  }, [models, stations, prepare])
  useFrame(() => {
    if (Math.abs(live.shot.ax - STATIONS.atm) >= STATION_RADIUS) return
    const t = track.reduced ? stillAt(live.shot.ax) : live.time
    const { door } = tramAt(t)
    const slide = 0.72 * smooth(0.18, 1, door)
    const out = 0.11 * smooth(0, 0.2, door)
    models.front.position.set(out, 0, -slide)
    models.back.position.set(-out, 0, slide)
    for (const wheel of models.wheels) wheel.rotation.set(-stations.tram.position.x / (0.428 * 0.17), 0, 0)
    models.lamps.forEach((m, i) => { m.emissiveIntensity = 2.5 + 2.1 * Math.sin(t * 3.2 - i) })
  })
  return null
}

function WorldProps({ playing }: { playing: boolean }) {
  // One URL per call: a list is cached under its own key, apart from the preloads, and would load twice.
  const pad = useGLTF(PAD_URL)
  const pc = useGLTF(PC_URL)
  const road = useMemo(() => createRoad(), [])
  useEffect(() => () => road.dispose(), [road])
  const stations = useMemo(() => createStations(pad.scene, pc.scene), [pad, pc])
  useEffect(() => () => stations.dispose(), [stations])
  const compile = usePrepare()
  // Spread the two miniatures over idle frames after the first scroll.
  useEffect(() => {
    if (!playing) return
    let id: number
    const idle = typeof requestIdleCallback === 'function'
    const cancel = () => idle ? cancelIdleCallback(id) : clearTimeout(id)
    const prepare = () => {
      if (paused()) return
      const stage = stations.prepareNext()
      if (stage) {
        compile(stage)
        schedule()
      }
    }
    const schedule = () => {
      cancel()
      if (!paused()) id = idle ? requestIdleCallback(prepare, { timeout: 500 }) : window.setTimeout(prepare, 120)
    }
    schedule()
    const off = onActivity(schedule)
    return () => { off(); cancel() }
  }, [playing, stations, compile])
  const ground = useRef<THREE.Mesh>(null!)
  const floor = useMemo(() => fieldFloorMaterial(), [])
  const dust = useMemo(() => createDust(), [])
  useEffect(() => () => {
    dust.dispose()
    floor.dispose()
  }, [dust, floor])
  useFrame(({ gl, camera }) => {
    const wave = live.shot.wave
    const t = track.reduced ? stillAt(live.shot.ax) : live.time
    road.update(live.shot.ax, t, track.flow, live.jump, live.landing)
    const x = live.shot.ax
    const down = smooth(5.85, 6.65, live.v) * Math.min(20, LAND - EDGE - depthAt(x))
    ground.current.position.y = -0.18 - down
    field.uniforms.uFloorFade.value = smooth(2, 9, down)
    ground.current.visible = down < 19
    dust.update(x, 0, live.shot.dark, gl.getPixelRatio())
    stations.update(wave, t, live.shot.ax, live.v, camera, source)
  })
  return (
    <>
      <mesh ref={ground} rotation-x={-Math.PI / 2} position={[40, -0.18, 0]} receiveShadow>
        <planeGeometry args={[400, 160]} />
        <primitive object={floor} attach="material" />
      </mesh>
      <primitive object={road.mesh} />
      <primitive object={dust.points} />
      <primitive object={stations.root} />
      {playing && <Suspense fallback={null}><CityModels stations={stations} /></Suspense>}
    </>
  )
}

// The first shot keeps both hands in the pockets. Load the articulated
// rig alongside the childhood scene, without remounting the avatar.
function Hands({ avatar }: { avatar: ReturnType<typeof createAvatar> }) {
  const hand = useGLTF(HAND_URL)
  const prepare = usePrepare()
  const invalidate = useThree(s => s.invalidate)
  useLayoutEffect(() => {
    avatar.mountHands(hand.scene)
    void prepare(avatar.root)
    if (!paused()) invalidate()
  }, [avatar, hand, invalidate, prepare])
  return null
}

function Avatar({ playing, onPlayer2 }: { playing: boolean; onPlayer2: () => void }) {
  const gltf = useGLTF(AVATAR_URL)
  const pad = useGLTF(PAD_URL)
  const av = useMemo(() => createAvatar(gltf, pad.scene), [gltf, pad])
  useEffect(() => {
    if (playing) return av.loadHoodie(() => track.redraw?.())
  }, [av, playing])
  useEffect(() => () => av.dispose(), [av])
  const st = useRef({ lastAx: X_NOW, amt: 0, drift: 0 })
  const hanging = useMemo(() => new THREE.Quaternion(), [])
  const center = useMemo(() => new THREE.Vector3(), [])
  const tilt = useMemo(() => new THREE.Euler(), [])
  useFrame(({ camera }, dt) => {
    dt = dt > .1 ? .05 : Math.max(dt, 1e-3)
    const s = live.shot
    const speed = Math.abs(s.ax - st.current.lastAx) / dt
    st.current.lastAx = s.ax
    st.current.amt = THREE.MathUtils.damp(st.current.amt, clamp01(speed / 0.8), 9, dt)
    const presenting = s.ax > 0 && s.ax < X_NOW ? s.look : 0
    const look = s.look * (1 - 0.64 * presenting)
    const jump = live.jump
    const air = airAt(s.ax)
    const time = track.reduced ? stillAt(s.ax) : live.time
    // A little inertia in the torso, even as the camera eases to a hold.
    const lane = laneAt(s.ax)
    const lateral = (laneAt(s.ax - 0.35) - laneAt(s.ax + 0.35)) / 0.36
    const drift = track.reduced ? 0 : THREE.MathUtils.damp(st.current.drift, lateral * st.current.amt, 5, dt)
    st.current.drift = drift
    const wind = track.reduced ? 0 : air * (0.36 + 0.61 * st.current.amt)
    const roll = track.reduced ? 0 : rollAt(s.ax) + wind * (0.087 * Math.sin(time * 1.7) - 0.2 * drift)
    const pitch = wind * (0.12 * Math.sin(1.63 * s.ax + time * 0.93) - 0.16 * drift)
    const pivot = lerp(0.61, 0.88, smooth(8, 18, live.age))
    // Rotate around the centre of mass, never around a shoe.
    av.root.rotation.set(pitch, s.yaw + 0.18 * drift, roll, 'ZXY')
    const hand = track.hand
    if (hand) {
      // The torso swings under a fixed hand, with extra momentum at each catch.
      const { swing, pull, look, breath } = hand.idle
      const roll = .064 + swing + .128 * hand.jolt + .085 * hand.strain
        - .115 * hand.slip - .075 * pull + .19 * hand.drop
      hanging.setFromEuler(tilt.set(.04 + .067 * look - .09 * pull - .12 * hand.drop,
        -.32 + .44 * swing - .18 * pull + .25 * hand.drop + .026 * breath, roll, 'ZXY'))
      av.root.quaternion.slerp(hanging.premultiply(camera.quaternion), hand.weight)
    }
    const pos = av.root.position.set(0, -pivot, 0).applyQuaternion(av.root.quaternion)
    pos.set(pos.x + s.ax + wind * 0.055 * Math.cos(time * 1.3),
      pos.y + pivot + launchAt(s.ax) + wind * 0.092 * Math.sin(time * 1.88),
      pos.z + 0.19 * bendAt(s.ax))
    av.update({
      catch: hand,
      distance: s.ax,
      presenting,
      typing: live.hold ? 0 : smooth(.42, .97, s.sit),
      age: live.age,
      walkPhase: walkPhaseAt(s.ax),
      walkAmt: track.reduced ? 0 : st.current.amt * walkWeight(s.ax),
      landing: live.landing,
      air, wind, drift, facing: lane * Math.cos(roll) < 0 ? -1 : 1,
      sit: s.sit,
      pockets: s.pockets,
      offer: s.offer * (jump ? smooth(0.72, 1, jump) : 1),
      headYaw: look * live.gaze.x * 0.55,
      headPitch: -look * live.gaze.y * 0.22 + 0.18 * air,
      hold: live.hold,
      play: live.play,
      time,
      jump,
    })
    if (hand?.weight) av.pinPalm(camera, hand, s.ax, pivot)
    const phase = changeAt(live.v)
    const twist = field.uniforms.uTwirl.value
    twist.z = 0
    if (phase > 0 && phase < 1) {
      // Spin around the cushion after solving the grip so the pad
      // travels with the hands even during the squash.
      const windup = smooth(.02, .16, phase) * (1 - smooth(.16, .32, phase))
      const turn = smooth(.16, .84, phase)
      const spin = Math.PI * 2 * turn - .34 * windup
      const lift = Math.sin(Math.PI * turn)
      const scale = 1 - .09 * windup + .12 * lift
      av.root.rotateY(spin)
      av.root.scale.multiplyScalar(scale)
      pos.x += SIT_BACK * (scale * Math.cos(spin) - 1)
      pos.z -= SIT_BACK * scale * Math.sin(spin)
      pos.y += .21 * lift
      if (live.hold) av.controller.getWorldPosition(source)
      else source.set(.13, .83, 0)
      camera.updateMatrixWorld()
      center.set(-.1, .77, 0)
      const radius = 1.85 * camera.projectionMatrix.elements[5] / (2 * camera.position.distanceTo(center))
      center.project(camera)
      twist.set(.5 + .5 * center.x, .5 + .5 * center.y, 2.45 * lift * lift, radius)
    }
  }, -1)
  const onPad = (e: ThreeEvent<MouseEvent>) => {
    if (live.shot.offer < 0.5 || (live.jump && live.jump < 0.86)) return
    e.stopPropagation()
    onPlayer2()
  }
  const hover = (on: boolean) => () => {
      document.documentElement.toggleAttribute('data-hot3d', on && live.shot.offer > 0.5 && (!live.jump || live.jump >= 0.86))
  }
  return <>
    <primitive object={av.root} onClick={onPad} onPointerOver={hover(true)} onPointerOut={hover(false)} />
    {playing && <Suspense fallback={null}><Hands avatar={av} /></Suspense>}
  </>
}

function Paper({ playing }: { playing: boolean }) {
  const gl = useThree(s => s.gl)
  const fold = useMemo(() => createFold(), [])
  useEffect(() => { if (playing) void fold.prepare(gl) }, [playing, fold, gl])
  useEffect(() => () => fold.dispose(), [fold])
  useFrame(({ gl, size }) => {
    if (track.fold) fold.draw(gl, track.fold, size.width, size.height)
  }, 2)
  return null
}

function Effects({ lite, enabled }: { lite: boolean; enabled: boolean }) {
  const offset = useMemo(() => new THREE.Vector2(), [])
  const backdrop = useMemo(() => new FieldEffect(), [])
  useFrame(() => {
    offset.set(0.00072 * track.flow, 0.00032 * track.flow)
  })
  return (
    <EffectComposer enabled={enabled} multisampling={lite && devicePixelRatio >= 1.5 ? 0 : 2}>
      <Bloom mipmapBlur levels={lite ? 5 : 7} luminanceThreshold={0.9} luminanceSmoothing={0.25} intensity={0.45} radius={0.6} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      {/* after tone mapping, so the backdrop lands on screen with the package's exact colours */}
      <primitive object={backdrop} />
      <Vignette offset={0.3} darkness={0.5} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={lite ? 0.12 : 0.35} />
    </EffectComposer>
  )
}

// Let the driver link the programs in parallel while the poster is
// visible. A draw before linking completes would block the scroll thread.
function Warmup({ done }: { done: (ready: boolean) => void }) {
  const scene = useThree(s => s.scene)
  const prepare = usePrepare()
  useEffect(() => {
    let active = true
    void prepare(scene).then(() => { if (active) done(true) })
    return () => { active = false }
  }, [scene, prepare, done])
  return null
}

// Demand rendering lets the GPU sleep under the menu and between
// reduced-motion stills. The next RAF runs after the first composite.
function Ready({ onReady }: { onReady: () => void }) {
  const invalidate = useThree(s => s.invalidate)
  const budget = useMemo(() => frameBudget(), [])
  const firstFrame = useRef(0)
  useLayoutEffect(() => {
    const redraw = () => { if (!paused()) invalidate() }
    track.redraw = redraw
    const off = onActivity(redraw)
    redraw()
    return () => {
      off()
      track.redraw = undefined
      cancelAnimationFrame(firstFrame.current)
      firstFrame.current = 0
    }
  }, [invalidate])
  useFrame(({ size, viewport, setDpr }, dt) => {
    if (!firstFrame.current) firstFrame.current = requestAnimationFrame(onReady)
    if (track.reduced || paused()) return
    const ratio = budget(dt, viewport.dpr, filmRatio(size.width, size.height))
    if (ratio !== viewport.dpr) setDpr(ratio)
    invalidate()
  })
  return null
}

export default function World({ stage, onPlayer2, onReady, fallback }: { stage: 'intro' | 'film' | 'journey'; onPlayer2: () => void; onReady: () => void; fallback: ReactNode }) {
  const playing = stage !== 'intro'
  const [warm, setWarm] = useState(false)
  const lite = useMemo(() => matchMedia('(pointer: coarse)').matches || innerWidth < 700, [])
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={filmRatio(innerWidth, innerHeight)}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 36, near: 0.05, far: 160, position: HERO_CAM }}
      fallback={fallback}
    >
      <Director />
      <Lights />
      <Effects lite={lite} enabled={warm} />
      <Paper playing={stage === 'journey'} />
      <Suspense fallback={null}>
        <WorldProps playing={playing} />
        <Avatar playing={playing || warm} onPlayer2={onPlayer2} />
        {(playing || warm) && <Suspense fallback={null}><Childhood /></Suspense>}
        {warm ? <Ready onReady={onReady} /> : <Warmup done={setWarm} />}
      </Suspense>
    </Canvas>
  )
}

useGLTF.preload(AVATAR_URL)
useGLTF.preload(PAD_URL)
useGLTF.preload(PC_URL)
