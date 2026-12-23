// Where the worlds behind the gate are shown: one picture, then one last step that gives each its look. ink 0: light and speed; ink 1: a printed manga page.
import { inner } from '../game/pace.js'
import { flatten } from '../game/smooth.js'
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

export const NOISE = /* glsl */ `
  float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.0) * 0.28 + noise(p * 4.1 + 3.0) * 0.17; }`

/** What a scene looks like on the way out: each world owns one and draw() reads it. */
export const createLook = more => ({ ink: 0, blur: 0, shift: 0, white: 0, lines: 0, flash: 0, light: 1, plain: 0, near: 1, bloom: 0, clear: new THREE.Color(0, 0, 0), ...more })
/** The glass of an opening: shows the next world, drawn from the same eye, exactly as it will look once we are through. fragment: GLSL that may change `vec3 c` or discard. */
export const glass = (stage, { uniforms = {}, head = '', fragment = '', ...more } = {}) => new THREE.ShaderMaterial({
  uniforms: { uWin: stage.u.uWin, uRes: stage.u.uRes, ...uniforms }, side: THREE.DoubleSide, blending: THREE.NoBlending,
  vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D uWin; uniform vec2 uRes; varying vec2 vUv; varying vec3 vAt; ${head}
    void main() { vec3 c = texture2D(uWin, gl_FragCoord.xy / uRes).rgb; float open = 1.0; ${fragment} gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0 + open); }`, ...more,
})

/** Colours of the scene come in as light. In a manga scene the alpha says what is printed in colour (1) and what is ink (0). Alpha 2 is glass: the finished picture of the next world. */
const FX = ['ink', 'blur', 'shift', 'white', 'lines', 'flash', 'light', 'plain', 'near']
export function createStage(renderer) {
  const size = new THREE.Vector2()
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) })
  const flat = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })   // its smoothed copy, for the glow: see smooth.js
  const beyond = new THREE.WebGLRenderTarget(1, 1)   // the next world, finished
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.6, 0.8)
  Object.assign(bloom.blendMaterial, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })   // alpha has its own meaning here
  const u = {
    uColor: { value: target.texture }, uDepth: { value: target.depthTexture }, uRes: { value: size }, uDot: { value: 5 }, uTime: { value: 0 },
    uInk: { value: 0 }, uBlur: { value: 0 }, uShift: { value: 0 }, uWhite: { value: 0 }, uLines: { value: 0 }, uFlash: { value: 0 }, uWin: { value: beyond.texture }, uLight: { value: 1 }, uPlain: { value: 0 }, uNear: { value: 1 },
  }
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uColor, uWin; uniform highp sampler2D uDepth; uniform vec2 uRes;
      uniform float uDot, uTime, uInk, uBlur, uShift, uWhite, uLines, uFlash, uLight, uPlain, uNear;   // uNear: how much nearer than 0.1 the lens begins
      varying vec2 vUv;
      ${NOISE}
      float dots(vec2 at, float size, float fill) { vec2 c = fract(at / size) - 0.5; return smoothstep(-0.09, 0.09, length(c) - sqrt(max(fill, 0.0)) * 0.62); }
      vec3 film(vec3 c) { return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        vec2 mid = vUv - 0.5, px = 1.0 / uRes;
        float wide = uRes.x / uRes.y, r = length(mid * vec2(wide, 1.0)), way = atan(mid.y, mid.x * wide);
        vec4 c = texture2D(uColor, vUv); float pane = clamp(c.a - 1.0, 0.0, 1.0); c.a = min(c.a, 1.0);
        if (uBlur > 0.001) {
          float start = hash(vec3(vUv * uRes, uTime));
          vec3 sum = vec3(0.0);
          for (int i = 0; i < 9; i++) { float k = 1.0 - uBlur * smoothstep(0.05, 0.6, r) * (float(i) + start) / 9.0; sum += texture2D(uColor, 0.5 + mid * k).rgb; }
          c.rgb = sum / 9.0;
        }
        if (uShift > 0.0) { vec2 d = mid * r * uShift; c.r = mix(c.r, texture2D(uColor, vUv + d).r, 0.8); c.b = mix(c.b, texture2D(uColor, vUv - d).b, 0.8); }
        vec3 lit = pow(mix(film(max(c.rgb, 0.0) * uLight), clamp(c.rgb, 0.0, 1.0), uPlain), vec3(1.0 / 2.2));
        if (uInk > 0.0) {
          // tone: white paper, dots, lines, black
          float tone = c.r;
          vec2 turned = mat2(0.7071, -0.7071, 0.7071, 0.7071) * vUv * uRes;
          float ink = 1.0;
          if (tone < 0.9) ink = dots(turned, uDot, clamp((0.9 - tone) * 0.95, 0.0, 0.62));
          if (tone < 0.42) ink *= smoothstep(0.25, 0.4, abs(fract(turned.x / (uDot * 1.15)) - 0.5) + 0.25 - (0.42 - tone) * 0.4);
          ink *= smoothstep(0.1, 0.17, tone);
          vec3 page = mix(vec3(0.045, 0.045, 0.06), vec3(0.985, 0.98, 0.965), ink);
          vec3 color = mix(page, c.rgb, c.a);
          // lines: depth is flat on every flat face, so any bend in it is an edge
          float d = texture2D(uDepth, vUv).r, edge = 0.0, w = uDot * 0.24;
          for (int i = 0; i < 4; i++) {
            float a = float(i) * 0.7854; vec2 o = vec2(cos(a), sin(a)) * w * px;
            edge = max(edge, abs(texture2D(uDepth, vUv + o).r + texture2D(uDepth, vUv - o).r - 2.0 * d));
          }
          float near = 1.0 - d;
          edge = smoothstep(0.012, 0.03, edge / (near + 2e-5)) * smoothstep(0.0009, 0.004, near * uNear);
          color = mix(color, vec3(0.03, 0.03, 0.045), edge);
          // lines of speed, from the rim inwards
          float ray = noise(vec3(way * 38.0, floor(uTime * 14.0) * 3.7, 1.0)), from = mix(1.2, 0.34, uLines) + ray * 0.35;
          color = mix(color, vec3(0.03, 0.03, 0.045), smoothstep(from, from + 0.25, r) * step(0.56, ray) * smoothstep(0.0, 0.1, uLines));
          lit = mix(lit, color, uInk);
        }
        lit = mix(lit, texture2D(uWin, vUv).rgb, pane);
        if (uFlash > 0.0) { float hit = noise(vec3(way * 22.0, 4.0, floor(uTime * 24.0))) ; lit = mix(lit, vec3(1.0) - vec3(dot(lit, vec3(0.33))), step(0.5, uFlash)); lit = mix(lit, vec3(step(0.5, uFlash)), smoothstep(0.16, 0.5, r) * step(0.55, hit)); }
        lit = mix(lit, vec3(1.0), uWhite);
        gl_FragColor = vec4(lit, 1.0);
      }`,
  }))
  const was = new THREE.Color()
  return {
    u, bloom, renderer,
    /** The last step has a long shader: the card builds it before anybody waits for it. Once for the screen, once for a picture. */
    async prepare() { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quad.material), c = new THREE.Camera(); const a = renderer.compileAsync(m, c); renderer.setRenderTarget(beyond); const b = renderer.compileAsync(m, c); renderer.setRenderTarget(null); await Promise.all([a, b]); m.geometry.dispose(); this.touch(beyond); this.touch(null) },
    /** Draws the last step without a trace. The screen is never cleared here: the picture that is on it would flash black. */
    touch(to) { quad.material.colorWrite = renderer.autoClear = false; renderer.setRenderTarget(to); quad.render(renderer); renderer.setRenderTarget(null); quad.material.colorWrite = renderer.autoClear = true },
    /** Gets a scene ready while another one is shown. */
    async ready(scene, camera) { renderer.setRenderTarget(target); const done = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await done },
    /** Compiling is half of it: the card builds the rest, and takes the pictures, when a thing is first drawn. So all of a scene is drawn once where nobody sees it, a few things a frame. */
    async warm(scene, camera, pause, few = 5) {
      await this.ready(scene, camera)
      const all = [], WARM = 1 << 30; scene.traverse(o => { if (o.material) all.push(o) })
      const casts = all.filter(o => o.castShadow).map(o => [o, o.material])
      if (casts.length) {   // what throws a shadow is drawn with a second shader: three builds it only then, and waits for it
        const { fog } = scene, side = [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide]
        scene.fog = null; for (const [o, m] of casts) o.material = new THREE.MeshDepthMaterial({ side: side[m.side], map: m.map ?? null })
        const done = this.ready(scene, camera)
        scene.fog = fog
        for (const [o, m] of casts) o.material = m
        await done
      }
      const shot = (things, lit) => {
        const was = [], mask = camera.layers.mask
        scene.traverseVisible(o => { o.userData.seen = true })
        scene.traverse(o => {
          was.push([o, o.visible, o.layers.mask, o.frustumCulled]); o.frustumCulled = false
          if (o.isLight) { o.visible = lit || !!o.userData.seen; o.layers.mask |= WARM } else { o.visible = o.material !== null; o.layers.mask = things.has(o) ? WARM : 0 }   // no material yet: a name that nobody has come near
          delete o.userData.seen
        })
        camera.layers.mask = WARM; renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); camera.layers.mask = mask
        for (const [o, seen, layers, culled] of was) { o.visible = seen; o.layers.mask = layers; o.frustumCulled = culled }
      }
      const whole = new Set(all)
      while (all.length) { await pause(); shot(new Set(all.splice(0, few)), true) }
      for (let i = 0; i < 2; i++) { await pause(); shot(whole, false) }   // shadows are built for the lights of the picture before
    },
    beyond,
    /** Draws a scene with its look: on the screen, or behind the glass of the scene that is drawn next. */
    draw(scene, camera, time, look, behind) {
      renderer.getDrawingBufferSize(size).multiplyScalar(inner.by).floor()
      if (target.width !== size.x || target.height !== size.y) { target.setSize(size.x, size.y); flat.setSize(size.x, size.y); beyond.setSize(size.x, size.y); bloom.setSize(size.x, size.y); u.uDot.value = Math.max(4, size.y / 190) }
      u.uTime.value = time % 100
      for (const k of FX) u[`u${k[0].toUpperCase()}${k.slice(1)}`].value = look[k]
      bloom.strength = look.bloom; bloom.radius = 0.55; bloom.threshold = 1.5
      renderer.getClearColor(was)
      const alpha = renderer.getClearAlpha()
      renderer.setClearColor(look.clear, look.ink ? 0 : 1)
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setClearColor(was, alpha)
      u.uColor.value = target.texture
      if (bloom.strength > 0) { flatten(renderer, target.texture, flat); bloom.render(renderer, null, flat, 0, false); u.uColor.value = flat.texture }
      const win = u.uWin.value
      if (behind) u.uWin.value = null   // a picture cannot be read while it is painted
      renderer.setRenderTarget(behind ? beyond : null)
      quad.render(renderer)
      u.uWin.value = win
      renderer.setRenderTarget(null)
    },
    dispose() { beyond.dispose(); flat.dispose(); target.dispose(); target.depthTexture.dispose(); bloom.dispose(); quad.material.dispose(); quad.dispose() },
  }
}
/** Goes toward a value, the same at any frame rate. */
export const ease = (a, b, speed, dt) => a + (b - a) * (1 - Math.exp(-speed * dt))
export const smooth = (x, a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** Takes over from a camera that was somewhere else: starts at its place and speed, and is all our own after `long` seconds. */
export function createCarry() {
  const dp = new THREE.Vector3(), dv = new THREE.Vector3(), dq = new THREE.Quaternion(), own = new THREE.Vector3(), was = new THREE.Vector3(), none = new THREE.Quaternion(), q = new THREE.Quaternion()
  let t = 0, long = 0, df = 0, n = 0
  return {
    /** from: { position, quaternion, fov }, v: its speed; camera: ours, already placed. */
    take(from, v, camera, seconds) { t = 0; n = 0; long = seconds; dp.copy(from.position).sub(camera.position); dv.copy(v); dq.copy(from.quaternion).multiply(q.copy(camera.quaternion).invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); df = from.fov - camera.fov },
    apply(camera, dt) {
      if (t >= long) return
      own.copy(camera.position)
      if (n === 1 && dt > 0) dv.sub(was.sub(own).multiplyScalar(-1 / dt)).clampLength(0, 60)
      was.copy(own); if (n++) t += dt
      const k = 1 - smooth(t, 0, long), run = (1 - Math.exp(-3 * t)) / 3
      camera.position.addScaledVector(dp, k); if (n > 1) camera.position.addScaledVector(dv, run * k)
      camera.quaternion.premultiply(q.copy(none).slerp(dq, k)); camera.fov += df * k
    },
  }
}
/** The step from one side of an opening to the other. Each side: { at, way: where one goes, up }. */
export function through(a, b, k = 1) {   // k: how much larger the other world is
  const base = ({ at, way, up }) => { const z = way.clone().negate().normalize(), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(at) }
  const from = base(a).invert(), q = new THREE.Quaternion().setFromRotationMatrix(base(b).multiply(from)), m = base(b).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(from), back = m.clone().invert(), bq = q.clone().invert()
  return { m, q, back, bq,
    pose(from, to) { to.position.copy(from.position).applyMatrix4(m); to.quaternion.copy(from.quaternion).premultiply(q); to.fov = from.fov; return to },
    home(from, to) { to.position.copy(from.position).applyMatrix4(back); to.quaternion.copy(from.quaternion).premultiply(bq); to.fov = from.fov; return to } }
}
