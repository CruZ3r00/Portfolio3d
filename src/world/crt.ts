import * as THREE from 'three'
import { smooth } from './direct'
import type { Play } from './play'
import { paint } from './model'
import { code } from './studio'
import { valley } from './valley'

// Optional owner-supplied footage. With no file in the project there is
// no video request, decoder or extra render pass.
const clips = import.meta.glob<string>('./minecraft.{mp4,webm}', { eager: true, import: 'default', query: '?url' })

function recording() {
  const video = document.createElement('video')
  const path = Object.keys(clips).find(name => video.canPlayType(name.endsWith('mp4') ? 'video/mp4' : 'video/webm'))
  if (!path) return
  video.muted = video.loop = video.playsInline = true
  const texture = new THREE.VideoTexture(video)
  let playing = false
  return {
    texture,
    video,
    update(active: boolean) {
      if (!video.src) video.src = clips[path]
      if (active && !playing) {
        playing = true
        void video.play().catch(() => { /* Keep the procedural scene if playback is blocked. */ })
      } else if (!active && playing) {
        playing = false
        video.pause()
      }
      return !video.error && video.readyState >= 2 && (!active || !video.paused)
    },
    pause() {
      if (playing) video.pause()
      playing = false
    },
    dispose() {
      video.pause()
      video.removeAttribute('src')
      video.load()
      texture.dispose()
    },
  }
}

export function createScreen(tv: THREE.Object3D) {
  const game = valley()
  const clip = Object.keys(clips).length ? recording() : undefined
  const editor = paint(480, 270, g => code(g, 0))
  const ctx = editor.image.getContext('2d')!
  const screen = new THREE.ShaderMaterial({
    uniforms: {
      world: { value: game.texture as THREE.Texture }, editor: { value: editor },
      videoScale: { value: new THREE.Vector2(1, 1) }, recorded: { value: false },
      reveal: { value: 0 }, gain: { value: 1 },
      shock: { value: 0 }, power: { value: 1 }, clock: { value: 0 },
    },
    vertexShader: `
      varying vec2 vGlass;
      void main(){
        vGlass=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vGlass;
      uniform sampler2D world, editor;
      uniform vec2 videoScale;
      uniform bool recorded;
      uniform float reveal, gain, shock, power, clock;
      float noise(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + clock) * 43758.5453); }
      void main(){
        vec2 at = vGlass;
        if (shock > .01) {
          // a knock on the cabinet: the picture rolls and tears
          at.y = fract(at.y + 1.6*shock*shock);
          at.x = clamp(at.x + .2*shock*(noise(vec2(floor(vGlass.y*36.))) - .5), 0., 1.);
        }
        vec2 p = at - 0.5;
        float vignette = 1. - .82 * dot(p,p);
        float scan = .95 + .05*cos(vGlass.y * 402.);
        vec3 col = texture2D(world, p * videoScale + 0.5).rgb;
        if (recorded) col = pow(col, vec3(2.2));
        float wipe = smoothstep(.0,.08,reveal*1.08+vGlass.y-1.);
        col = mix(col, texture2D(editor,at).rgb*1.8+vec3(.008,.028,.052),wipe);
        col += vec3(.38,.85,.66)*4.*wipe*(1.-wipe);
        p = vGlass - 0.5;
        col = mix(col, vec3(noise(floor(vGlass*vec2(150.,112.)))), .8*shock);
        // switched off and on again: the beam collapses into a line
        col *= step(abs(p.y), .5*power);
        col += vec3(1.4,1.7,2.)*(1.-power)*smoothstep(.014,.002,abs(p.y))*smoothstep(.5,.2,abs(p.x));
        col += .066*smoothstep(.35,.8,p.y-p.x);
        gl_FragColor=vec4(col*vignette*scan*gain,1.);
      }`,
  })
  // The GLB splits the curved screen into three interleaved noise meshes.
  // Project them in one shared coordinate system, leaving the cached UVs intact.
  const bounds = new THREE.Box3()
  const glass: THREE.Mesh[] = []
  tv.traverse((child) => {
    const m = child as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
    if (!m.isMesh || !m.material.name.includes('static')) return
    glass.push(m)
    bounds.expandByObject(m)
  })
  for (const m of glass) {
    m.geometry = m.geometry.clone()
    const { position } = m.geometry.attributes
    const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2)
    m.geometry.setAttribute('uv', uv)
    const v = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
      bounds.getParameter(m.localToWorld(v.fromBufferAttribute(position, i)), v)
      uv.setXY(i, v.x, v.y)
    }
    m.material = screen
    m.castShadow = m.receiveShadow = false
  }

  let lastFrame = -1
  return {
    prepare: game.prepare,
    pause() {
      clip?.pause()
    },
    /** knock, reset: seconds since the TV and the console were clicked. */
    update(p: Play, sit: number, mix: number, time: number, gl: THREE.WebGLRenderer, knock: number, reset: number) {
      screen.uniforms.clock.value = Math.floor(time * 24) % 97
      screen.uniforms.shock.value = 1 - smooth(.1, .75, knock)
      screen.uniforms.power.value = 1 - smooth(0, .13, reset) * (1 - smooth(.5, .8, reset))
      screen.uniforms.gain.value = 0.62 + 0.55 * smooth(0, 1, sit) + 0.24 * p.glint
      screen.uniforms.reveal.value = mix
      if (mix >= 1) {
        clip?.pause()
      } else if (clip?.update(sit > 0.7 && time > 0)) {
        const ratio = clip.video.videoWidth / clip.video.videoHeight / 1.25
        screen.uniforms.videoScale.value.set(Math.min(1, 1 / ratio), Math.min(1, ratio))
        screen.uniforms.world.value = clip.texture
        screen.uniforms.recorded.value = true
      } else {
        game.render(gl, p)
        screen.uniforms.videoScale.value.set(1, 1)
        screen.uniforms.world.value = game.texture
        screen.uniforms.recorded.value = false
      }
      const frame = Math.floor(time * 12)
      if (mix > 0 && frame !== lastFrame) {
        lastFrame = frame
        code(ctx, time)
        editor.needsUpdate = true
      }
    },
    dispose() {
      // The room owns the glass geometry and material.
      editor.dispose()
      clip?.dispose()
      game.dispose()
    },
  }
}
