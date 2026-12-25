// What the manga world is drawn with: ink that stage.js turns into dots and lines (alpha 0), and pictures that may come out in colour (alpha 1).
import * as THREE from 'three'
import { AAYUSH } from '../world/looks.js'
import { play, whole } from '../game/motion.js'

const VERTEX = more => /* glsl */ `
  varying vec2 vUv; varying vec3 vN, vAt; varying float vTone; ${more.head || ''}
  #ifdef TONES
    attribute float aTone;
  #endif
  void main() {
    vUv = uv; vTone = 1.0; vec4 p = vec4(position, 1.0); vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * (n / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));
    #endif
    #ifdef TONES
      vTone = aTone;
    #endif
    vN = normalize(mat3(modelMatrix) * n); p = modelMatrix * p; vAt = p.xyz;
    gl_Position = projectionMatrix * viewMatrix * p;
  }`
/** What lies behind an opening we look out of is not drawn: a plane, in the world. */
export const CLIP = { value: new THREE.Vector4(0, 0, 0, 1) }
const FOG = 'uniform vec4 uClip; float haze(vec3 at) { if (dot(vec4(at, 1.0), uClip) < 0.0) discard; return smoothstep(38.0, 105.0, distance(at, cameraPosition)); }'
/** tone: 1 paper .. 0 black. body: GLSL that may change `float t`. */
export const inked = ({ tone = 1, body = '', uniforms = {}, tones, shade = 0.42, ...more } = {}) => new THREE.ShaderMaterial({
  uniforms: { uClip: CLIP, uTone: { value: tone }, ...uniforms }, defines: tones ? { TONES: 1 } : {}, vertexShader: VERTEX({}),
  fragmentShader: `uniform float uTone; varying vec2 vUv; varying vec3 vN, vAt; varying float vTone; ${Object.entries(uniforms).map(([k, { value: v }]) => `uniform ${v?.isTexture || v === null ? 'sampler2D' : v?.isVector2 ? 'vec2' : 'float'} ${k};`).join(' ')} ${FOG}
    void main() { float t = uTone * vTone; float l = dot(normalize(vN), normalize(vec3(0.45, 0.8, 0.35))); t *= 1.0 - ${shade.toFixed(2)} * smoothstep(0.25, -0.55, l); ${body} gl_FragColor = vec4(vec3(mix(t, 1.0, haze(vAt))), 0.0); }`, ...more,
})
/** A picture that fills its frame. uColor 0: printed in ink, 1: in colour. wide: the shape of the frame. */
export const pictured = (wide, color = 0) => new THREE.ShaderMaterial({
  uniforms: { uClip: CLIP, uMap: { value: null }, uHas: { value: 0 }, uColor: { value: color }, uFit: { value: new THREE.Vector2(1, 1) }, uGrain: { value: null }, uStir: { value: 0 }, uGlass: { value: 0 }, uWide: { value: wide } }, userData: { wide }, vertexShader: VERTEX({}),
  fragmentShader: `uniform sampler2D uMap; uniform float uHas, uColor, uWide; uniform vec2 uFit; uniform sampler2D uGrain; uniform float uStir, uGlass; varying vec2 vUv; varying vec3 vN, vAt; varying float vTone; ${FOG}
    void main() {
      if (uGlass > 0.0) discard;   // the glass shows it, and what is behind
      if (uStir > 0.0) { vec3 off = texelFetch(uGrain, ivec2(vUv * vec2(textureSize(uGrain, 0))), 0).xyz; if (dot(off, off) > 4e-6) discard; }   // this grain is away, see grains.js
      vec2 look = vUv; if (!gl_FrontFacing) look.x = 1.0 - look.x;   // from the room one reads it the right way round too
      vec3 c = mix(vec3(0.8), pow(texture2D(uMap, (look - 0.5) * uFit + 0.5).rgb, vec3(1.0 / 2.2)), uHas); float t = dot(c, vec3(0.3, 0.59, 0.11)); t = clamp((t - 0.5) * 1.15 + 0.56, 0.0, 1.0); float mist = haze(vAt); gl_FragColor = vec4(mix(vec3(mix(t, 1.0, mist)), mix(c, vec3(0.985), mist), uColor), uColor * uHas); }`,
})
/** Hangs a file in a frame made by pictured(). Returns what takes it down. */
export function hang(material, file) {
  const u = material.uniforms
  let gone = false, off = () => {}
  const put = (t, w, h) => { if (gone) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const k = w / h / material.userData.wide; u.uFit.value.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k); u.uMap.value = t; u.uHas.value = 1 }
  if (/\.mp4/.test(file)) {
    const v = Object.assign(document.createElement('video'), { crossOrigin: 'anonymous', muted: true, loop: true, playsInline: true, src: file })
    v.onloadeddata = () => { put(new THREE.VideoTexture(v), v.videoWidth, v.videoHeight); v.play().catch(() => {}) }
    off = () => { v.onloadeddata = null; v.pause(); v.removeAttribute('src'); v.load() }
  } else fetch(whole(file)).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })).then(b => { const t = new THREE.Texture(b); t.flipY = false; t.needsUpdate = true; t.onUpdate = () => { b.close(); t.onUpdate = null }; put(t, b.width, b.height) }).catch(() => {})   // read off the main thread: a large photo would cost us a frame
  return () => { gone = true; off(); u.uHas.value = 0; u.uMap.value?.dispose(); u.uMap.value = null }
}
/** Lets a moving picture run in a frame that already hangs. Returns what stops it and brings the still one back. */
export function run(material, file) {
  const u = material.uniforms, c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c), was = [u.uMap.value, u.uFit.value.clone(), u.uHas.value]
  t.colorSpace = THREE.SRGBColorSpace
  const stop = play(file, (image, w, h, first) => {
    if (first) { c.width = Math.min(960, w); c.height = Math.round(c.width * h / w); const k = w / h / material.userData.wide; u.uFit.value.set(k > 1 ? 1 / k : 1, k > 1 ? 1 : k); u.uMap.value = t; u.uHas.value = 1 }
    g.drawImage(image, 0, 0, c.width, c.height); t.needsUpdate = true
  })
  return () => { stop(); if (u.uMap.value === t) { u.uMap.value = was[0]; u.uFit.value.copy(was[1]); u.uHas.value = was[2] } t.dispose() }
}
/** Lettering or a print in full colour. */
export const printed = (map, more = {}) => new THREE.ShaderMaterial({ uniforms: { uClip: CLIP, uMap: { value: map } }, vertexShader: VERTEX({}), fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vN, vAt; varying float vTone; ${FOG} void main() { vec4 c = texture2D(uMap, vUv); if (c.a < 0.5) discard; gl_FragColor = vec4(mix(c.rgb, vec3(1.0), haze(vAt)), 1.0); }`, ...more })
export const HEAVY = 'Impact, "Arial Narrow Bold", "Roboto Condensed", "Arial Black", sans-serif'
/** A sheet with lettering, as a texture of tones. draw(g, w, h) */
export function sheet(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 8
  return t
}
/** Sets text as large as it fits on one line. */
export function fit(g, text, x, y, wide, size, font = HEAVY, style = 'italic 900') { do g.font = `${style} ${size}px ${font}`; while (g.measureText(text).width > wide && (size -= 2) > 8); g.fillText(text, x, y); return size }
/** Breaks text into lines. */
export function wrap(g, text, wide) { const out = ['']; for (const w of text.split(' ')) { const l = out.at(-1), next = l ? `${l} ${w}` : w; if (g.measureText(next).width > wide && l) out.push(w); else out[out.length - 1] = next } return out }

// ---- stick fighters: joints first, then a limb between each two
const REST = { hips: [0, 0], lean: 0.06, twist: 0, roll: 0, flip: 0, armL: [0.15, -0.16, 0.3], armR: [0.1, 0.16, 0.3], legL: [0.05, -0.09, 0.08], legR: [-0.05, 0.09, 0.08], nod: 0 }
export const POSES = {
  guard: { hips: [0, -0.09], lean: 0.18, twist: 0.35, armL: [1.0, -0.2, 1.7], armR: [0.75, 0.15, 2.1], legL: [0.55, -0.1, 0.7], legR: [-0.35, 0.12, 0.5] },
  up: { hips: [0, 0], lean: 0.1, armL: [-0.6, -0.5, 0.5], armR: [2.7, 0.2, 0.2], legL: [1.1, -0.05, 1.7], legR: [-0.25, 0.05, 0.4] },
  down: { hips: [0, 0], lean: 0.2, armL: [0.4, -1.5, 0.4], armR: [0.4, 1.5, 0.4], legL: [0.5, -0.12, 0.9], legR: [-0.1, 0.12, 0.7] },
  dash: { hips: [0, -0.2], lean: 1.05, armL: [-1.3, -0.25, 0.1], armR: [-1.5, 0.25, 0.1], legL: [1.2, 0, 1.3], legR: [-1.0, 0, 0.2], nod: -0.7 },
  jab: { hips: [0, -0.12], lean: 0.3, twist: 0.95, armL: [0.6, -0.2, 2.2], armR: [1.62, -0.05, 0], legL: [0.8, -0.1, 0.8], legR: [-0.75, 0.1, 0.1] },
  cross: { hips: [0, -0.12], lean: 0.32, twist: -0.95, armL: [1.62, 0.05, 0], armR: [0.6, 0.2, 2.2], legL: [-0.7, -0.1, 0.1], legR: [0.85, 0.1, 0.8] },
  kick: { hips: [0, 0.03], lean: -0.55, twist: 0.5, armL: [-0.4, -0.9, 0.7], armR: [0.2, 0.9, 1.2], legL: [-0.1, -0.05, 0.15], legR: [1.85, 0.1, 0.02], nod: 0.5 },
  float: { hips: [0, 0.02], lean: -0.35, armL: [-0.35, -0.75, 0.35], armR: [-0.25, 0.8, 0.3], legL: [0.35, -0.12, 0.7], legR: [0.05, 0.12, 0.45], nod: -0.5 },
  soar: { hips: [0, 0], lean: 0.05, armL: [2.95, -0.06, 0.05], armR: [0.1, 0.2, 0.15], legL: [0.02, -0.05, 0.05], legR: [-0.12, 0.05, 0.35], nod: -0.5 },
  // in a fight of two, see duel.js. How deep the hips are follows from the legs, below
  stance: { lean: 0.2, twist: 0.4, armL: [1.05, -0.15, 1.6], armR: [0.7, 0.12, 2.1], legL: [0.6, -0.1, 0.75], legR: [-0.4, 0.12, 0.45] },
  wall: { lean: 0.02, twist: 0.2, armL: [1.35, 0.12, 2.2], armR: [1.35, -0.12, 2.2], legL: [0.45, -0.1, 0.6], legR: [-0.5, 0.12, 0.45], nod: -0.25 },
  duck: { lean: 0.5, twist: 0.3, armL: [1.0, -0.12, 1.8], armR: [0.7, 0.12, 2.1], legL: [1.75, -0.18, 2.3], legR: [0.7, 0.2, 2.1], nod: -0.4 },
  shell: { lean: 0.6, twist: 0.1, armL: [1.5, 0.1, 2.1], armR: [1.5, -0.1, 2.1], legL: [1.75, -0.18, 2.3], legR: [0.7, 0.2, 2.1], nod: -0.2 },
  hop: { hips: [0, 0], lean: 0.35, armL: [0.6, -0.6, 1.2], armR: [0.6, 0.6, 1.2], legL: [1.5, -0.1, 2], legR: [1.1, 0.1, 2.1] },
  knee: { lean: -0.1, twist: 0.3, armL: [0.9, -0.3, 1.5], armR: [0.3, 0.5, 1.3], legL: [-0.02, -0.06, 0.15], legR: [1.6, 0.05, 2.1] },
  sweep: { lean: 0.35, twist: 0.5, armL: [0.3, -0.7, 0.7], armR: [-0.6, 0.6, 0.4], legL: [1.75, -0.2, 2.4], legR: [1.36, 0.05, 0.03], nod: -0.3 },
  dip: { lean: 0.6, twist: 0.6, armL: [1.0, -0.12, 1.8], armR: [-0.6, 0.15, 1.2], legL: [1.6, -0.18, 2.1], legR: [0.7, 0.2, 2.0] },
  upper: { lean: -0.22, twist: 0.8, armL: [0.2, -0.3, 1.4], armR: [2.95, -0.05, 0.2], legL: [0.35, -0.08, 0.2], legR: [-0.3, 0.1, 0.1], nod: 0.3 },
  fly: { hips: [0, 0], lean: -0.3, twist: 0.4, armL: [0.7, -0.6, 1.2], armR: [-0.5, 0.7, 0.6], legL: [1.0, -0.1, 2.2], legR: [1.35, 0.05, 0.02], nod: 0.3 },
  cock: { lean: 0.15, twist: -0.6, armL: [1.2, -0.1, 1.5], armR: [-0.5, 0.35, 2.2], legL: [0.45, -0.1, 0.7], legR: [-0.4, 0.12, 0.5] },
  elbow: { lean: 0.42, twist: 1.05, armL: [0.3, -0.5, 1.7], armR: [1.55, -0.25, 2.55], legL: [1.0, -0.1, 0.95], legR: [-0.8, 0.1, 0.1], nod: 0.1 },
  chamber: { lean: -0.2, twist: 1.0, armL: [0.9, -0.4, 1.6], armR: [0.2, 0.5, 1.5], legL: [-0.02, -0.06, 0.2], legR: [1.9, 0.1, 2.4], nod: 0.1 },
  boot: { lean: -0.85, twist: 1.2, armL: [0.6, -0.7, 0.9], armR: [-0.5, 0.7, 0.5], legL: [-0.2, -0.05, 0.2], legR: [1.62, 0.12, 0], nod: 0.7 },
  coil: { lean: 0.25, twist: -1.3, armL: [1.0, -0.2, 1.9], armR: [0.5, 0.5, 1.4], legL: [0.4, -0.1, 0.6], legR: [-0.7, 0.2, 0.9] },
  round: { lean: -0.6, twist: 1.5, armL: [-0.3, -0.9, 0.6], armR: [-0.7, 0.9, 0.4], legL: [-0.1, -0.05, 0.12], legR: [2.15, 0.35, 0.05], nod: 0.5 },
  grab: { lean: 0.4, twist: 0, armL: [1.55, -0.1, 0.25], armR: [1.5, 0.1, 0.35], legL: [0.8, -0.1, 0.8], legR: [-0.55, 0.12, 0.2] },
  hurl: { lean: 0.85, twist: -1.1, armL: [1.0, -0.1, 0.3], armR: [2.1, 0.1, 0.3], legL: [0.9, -0.15, 1.0], legR: [-0.5, 0.15, 0.3], nod: -0.2 },
  held: { lean: -0.12, twist: 0.1, armL: [1.3, -0.8, 1.6], armR: [1.1, 0.9, 1.7], legL: [0.35, -0.15, 0.5], legR: [-0.15, 0.2, 0.4], nod: 0.35 },
  rise: { lean: -0.95, twist: 0.3, armL: [-0.7, -0.5, 0.2], armR: [-0.7, 0.5, 0.2], legL: [0.6, -0.1, 1.6], legR: [2.0, 0.05, 0.02], nod: 0.8 },
  aside: { lean: 0.28, twist: 0.9, roll: 0.3, armL: [0.9, -0.3, 1.8], armR: [0.8, 0.3, 2.0], legL: [0.75, -0.25, 1.1], legR: [0.1, 0.35, 0.9] },
  reel: { lean: -0.55, twist: -0.2, armL: [0.8, -0.8, 0.4], armR: [0.4, 0.95, 0.5], legL: [0.6, -0.1, 0.7], legR: [-0.2, 0.12, 0.5], nod: 0.5 },
  flung: { hips: [0, 0], lean: -0.4, armL: [2.2, -0.7, 0.3], armR: [2, 0.8, 0.4], legL: [0.8, -0.15, 0.6], legR: [0.45, 0.2, 0.8], nod: 0.4 },
  won: { lean: -0.1, armL: [0.1, -0.55, 1.6], armR: [2.95, 0.12, 0.3], legL: [0.12, -0.16, 0.05], legR: [-0.1, 0.16, 0.05], nod: 0.2 },
  lp: { lean: 0.28, twist: -0.8, armL: [1.62, 0.05, 0], armR: [0.6, 0.2, 2.2], legL: [0.85, -0.1, 0.8], legR: [-0.7, 0.1, 0.1] },
  rp: { lean: 0.32, twist: 0.95, armL: [0.6, -0.2, 2.2], armR: [1.62, -0.05, 0], legL: [0.8, -0.1, 0.8], legR: [-0.75, 0.1, 0.1] },
  kneeL: { lean: -0.1, twist: -0.3, armL: [0.3, -0.5, 1.3], armR: [0.9, 0.3, 1.5], legL: [1.6, -0.05, 2.1], legR: [-0.02, 0.06, 0.15] },
  side: { lean: -0.5, twist: -1.1, armL: [0.2, -0.9, 0.9], armR: [0.7, 0.5, 1.4], legL: [1.6, -0.1, 0.02], legR: [-0.1, 0.05, 0.15], nod: 0.45 },
  high: { lean: -0.45, twist: 0.9, armL: [0.4, -0.7, 1.3], armR: [-0.4, 0.8, 0.7], legL: [-0.08, -0.05, 0.1], legR: [2.2, 0.08, 0.02], nod: 0.45 },
  dipL: { lean: 0.5, twist: 0.5, armL: [-0.4, -0.2, 1.4], armR: [1.0, 0.12, 1.8], legL: [1.2, -0.15, 1.6], legR: [0.2, 0.2, 1.3] },
  body: { lean: 0.42, twist: -0.9, armL: [1.2, 0.02, 0.05], armR: [0.7, 0.15, 2.1], legL: [1.1, -0.1, 1.2], legR: [-0.6, 0.1, 0.3] },
  front: { lean: -0.3, twist: 0.4, armL: [0.8, -0.4, 1.4], armR: [0.1, 0.6, 1.1], legL: [-0.08, -0.05, 0.12], legR: [1.4, 0.05, 0.02], nod: 0.25 },
  ducked: { lean: 0.6, twist: -0.6, armL: [1.7, 0, 0.05], armR: [0.7, 0.12, 2.1], legL: [1.75, -0.18, 2.3], legR: [0.7, 0.2, 2.1], nod: -0.4 },
  shin: { lean: 0.1, twist: 0.9, armL: [0.8, -0.4, 1.5], armR: [-0.3, 0.6, 0.8], legL: [0.25, -0.08, 0.45], legR: [0.85, 0.12, 0.02] },
  hopkick: { hips: [0, 0], lean: -0.7, twist: 0.3, armL: [-0.5, -0.8, 0.5], armR: [-0.6, 0.8, 0.5], legL: [-0.2, -0.08, 0.9], legR: [2.5, 0.03, 0.04], nod: 0.5 },
  lunge: { lean: 0.65, twist: 1.0, armL: [-0.3, -0.3, 1.6], armR: [1.75, -0.05, 0], legL: [1.35, -0.1, 1.3], legR: [-0.95, 0.1, 0.05], nod: -0.2 },
  spear: { hips: [0, 0], lean: -1.0, twist: 1.2, armL: [0.6, -0.7, 0.9], armR: [-0.5, 0.7, 0.5], legL: [1.3, -0.15, 2.3], legR: [1.6, 0.05, 0], nod: 0.7 },
  palms: { lean: 0.5, twist: 0, armL: [1.7, 0.05, 0.02], armR: [1.7, -0.05, 0.02], legL: [1.05, -0.1, 1.0], legR: [-0.8, 0.1, 0.1] },
  backfist: { lean: 0.12, twist: 0.6, armL: [1.55, -0.6, 0.05], armR: [0.5, 0.3, 1.9], legL: [0.7, -0.12, 0.6], legR: [-0.6, 0.12, 0.2] },
  over: { lean: 1.25, twist: 0.3, armL: [2.4, -0.1, 0.3], armR: [2.5, 0.1, 0.3], legL: [0.9, -0.2, 1.2], legR: [0.2, 0.2, 0.9], nod: -0.3 },
  blaze: { lean: 0.75, twist: 1.35, armL: [-0.6, -0.9, 0.4], armR: [1.8, -0.15, 0], legL: [1.5, -0.12, 1.4], legR: [-1.05, 0.12, 0.02], nod: -0.3 },
  hurt: { hips: [0, -0.1], lean: -0.5, armL: [0.9, -0.7, 0.2], armR: [0.9, 0.7, 0.2], legL: [0.5, -0.1, 0.5], legR: [0.3, 0.1, 0.7], nod: 0.4 },
}
for (const p of Object.values(POSES)) p.hips ??= [0, Math.max(...[p.legL, p.legR].map(([swing, , bend]) => 0.46 * Math.cos(swing) + 0.5 * Math.cos(swing - bend))) - 0.95]
export function createFighters(most) {
  const rod = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), inked({ tones: true, shade: 0 }), most * 9), ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), rod.material, most * 11)
  const tones = [most * 9, most * 11].map((n, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); (i ? ball : rod).geometry.setAttribute('aTone', a); return a })
  rod.frustumCulled = ball.frustumCulled = false
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), D = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), E = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), yaw = new THREE.Quaternion()
  let r = 0, b = 0
  const dot = (p, size, tone) => { tones[1].setX(b, tone); ball.setMatrixAt(b++, M.compose(p, Q.identity(), S.setScalar(size))) }
  const bar = (a, c, w, tone) => { D.copy(c).sub(a); const l = D.length() || 1e-3; tones[0].setX(r, tone); rod.setMatrixAt(r++, M.compose(C.copy(a).add(c).multiplyScalar(0.5), Q.setFromUnitVectors(UP, D.divideScalar(l)), S.set(w, l, w))) }
  return {
    meshes: [rod, ball],
    begin() { r = b = 0 },
    end() { rod.count = r; ball.count = b; for (const o of [rod, ball]) o.instanceMatrix.needsUpdate = true; tones.forEach(t => { t.needsUpdate = true }) },
    /** f: { pos, turn, now: the pose, tone, thick, from: other places for the joints, own: how much they are our own }. Returns where the neck is. */
    draw(f) {
      const p = f.now, t = f.tone, w = 0.052 * (f.thick || 1), at = (x, y, z) => new THREE.Vector3(x, y, z)
      yaw.setFromAxisAngle(UP, f.turn)
      const mid = at(0, 0.95 + p.hips[1], 0), spin = new THREE.Quaternion().setFromAxisAngle(X, -p.flip), place = v => v.sub(mid).applyQuaternion(spin).add(mid).applyQuaternion(yaw).add(f.pos)
      q1.setFromEuler(E.set(-p.lean, p.twist, p.roll, 'XYZ'))
      const pelvis = mid.clone(), neck = at(0, 0.56, 0).applyQuaternion(q1).add(pelvis), head = at(0, 0.24, 0).applyQuaternion(q2.setFromEuler(E.set(-p.lean * 0.6 - p.nod, p.twist * 0.4, p.roll))).add(neck)
      const limb = (from, [swing, out, bend], l1, l2, base, sign) => {
        const q = q2.copy(base).multiply(Q.setFromEuler(E.set(swing, 0, out, 'XYZ'))), knee = at(0, -l1, 0).applyQuaternion(q).add(from), foot = at(0, -l2, 0).applyQuaternion(q.multiply(Q.setFromAxisAngle(X, bend * sign))).add(knee)
        return [from, knee, foot]
      }
      const side = q => (x, y) => at(x, y, 0).applyQuaternion(q), sh = side(q1), hip = new THREE.Quaternion().setFromAxisAngle(UP, p.twist * 0.3)
      const limbs = [limb(sh(-0.13, 0.5).add(pelvis), p.armL, 0.3, 0.32, q1.clone(), 1), limb(sh(0.13, 0.5).add(pelvis), p.armR, 0.3, 0.32, q1.clone(), 1), limb(at(-0.07, 0, 0).add(pelvis), p.legL, 0.46, 0.5, hip, -1), limb(at(0.07, 0, 0).add(pelvis), p.legR, 0.46, 0.5, hip, -1)]
      place(neck); place(head); const base = place(pelvis.clone()); limbs.forEach(l => { l[0] = l[0].clone(); l.forEach(place) })
      f.skull ??= new THREE.Quaternion(); f.skull.setFromEuler(E.set(-p.lean * 0.6 - p.nod, p.twist * 0.4, p.roll)).premultiply(spin).premultiply(yaw)
      if (f.from && f.own < 1) [base, neck, head, ...limbs.flat()].forEach((v, i) => v.lerp(f.from[i], 1 - f.own))
      f.crown = head; bar(base, neck, w * 1.15, t); dot(base, w * 1.15, t); dot(neck, w * 1.15, t); dot(head, 0.19, t)
      f.rods = [[base, neck, w * 1.2], [head, head, 0.19], ...limbs.flatMap(([a, k, e], i) => [[a, k, w], [k, e, i < 2 ? w * 1.4 : w * 1.2]])]   // for what he touches
      limbs.forEach((l, i) => { const [a, k, e] = l; bar(a, k, w, t); bar(k, e, w * 0.92, t); dot(k, w, t); dot(e, i < 2 ? w * 1.7 : w * 1.35, t) })
      f.fist = limbs[p.twist > 0 ? 1 : 0][2].clone()
      return neck
    },
    /** Moves f.now toward a pose. */
    pose(f, name, speed, dt) {
      const to = typeof name === 'string' ? POSES[name] : name, k = 1 - Math.exp(-speed * dt)
      f.now ??= structuredClone(REST)
      for (const j in REST) { const b = to?.[j] ?? REST[j]; if (Array.isArray(b)) b.forEach((v, i) => { f.now[j][i] += (v - f.now[j][i]) * k }); else if (j !== 'flip') f.now[j] += (b - f.now[j]) * k }
    },
    /** One moment of a run; ninja: bent far forward, the arms trail behind. */
    run(phase, k, ninja = 0) {
      const own = this.jog(phase, k); if (!ninja) return own
      const s = Math.sin(phase), j = Math.sin(phase * 2) * 0.05, to = { hips: [0, -0.13 + Math.abs(Math.cos(phase)) * 0.05], lean: 0.98, twist: s * 0.08, armL: [-1.02 + j, -0.2, 0.06], armR: [-1.02 - j, 0.2, 0.06], legL: [own.legL[0] * 1.15 + 0.25, -0.04, own.legL[2]], legR: [own.legR[0] * 1.15 + 0.25, 0.04, own.legR[2]], nod: -0.62 }
      for (const n in to) own[n] = Array.isArray(to[n]) ? own[n].map((v, i) => v + (to[n][i] - v) * ninja) : own[n] + (to[n] - own[n]) * ninja
      return own
    },
    jog(phase, k) { const s = Math.sin(phase), c = Math.cos(phase); return { hips: [0, Math.abs(c) * 0.09 * k - 0.05 * k], lean: 0.12 + 0.36 * k, twist: s * 0.3 * k, armL: [-s * 1.15 * k, -0.12, 0.4 + 1.2 * k], armR: [s * 1.15 * k, 0.12, 0.4 + 1.2 * k], legL: [s * 1.05 * k + 0.2 * k, -0.05, 0.15 + Math.max(0, -c) * 1.9 * k], legR: [-s * 1.05 * k + 0.2 * k, 0.05, 0.15 + Math.max(0, c) * 1.9 * k], nod: -0.2 * k } },
    dispose() { rod.geometry.dispose(); ball.geometry.dispose(); rod.material.dispose(); rod.dispose(); ball.dispose() },
  }
}
/** Hair, hats and glasses of the looks, on stick fighters. */
export function createGear(most) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ uniforms: { uClip: CLIP }, vertexShader: `varying vec3 vN, vAt, vC; void main() { vC = instanceColor; vN = mat3(instanceMatrix) * (normal / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz))); vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 vN, vAt, vC; ${FOG} void main() { gl_FragColor = vec4(mix(vC * (0.84 + 0.16 * normalize(vN).y), vec3(1.0), haze(vAt)), 1.0); }` }), most * 26)
  mesh.setColorAt(0, new THREE.Color()); mesh.frustumCulled = false; mesh.count = 0
  const K = 0.36 / 8, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), HALF = new THREE.Quaternion(0, 1, 0, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color()   // the ball is as wide as the head of a block person is
  let n = 0
  return {
    mesh, begin() { n = 0 }, end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true },
    /** f: as drawn by the fighters just now. */
    draw(f, look) {
      Q.copy(f.skull).multiply(HALF)
      for (const [size, at, bone, c] of look.parts) if (bone === 'head' && n < most * 26) { mesh.setMatrixAt(n, M.compose(P.set(at[0], at[1] - 28, at[2]).multiplyScalar(K).applyQuaternion(Q).add(f.crown), Q, S.set(...size).multiplyScalar(K))); mesh.setColorAt(n++, C.set(c).convertLinearToSRGB()) }
    },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose() },
  }
}
/** The scarf: a rope of points that follows the neck. Red for the one who made this, everybody else has their own colour. */
export function createScarf(color = AAYUSH.mark) {
  const N = 12, pts = Array.from({ length: N }, () => new THREE.Vector3()), old = pts.map(p => p.clone()), g = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), ix = [], a = new THREE.Vector3(), b = new THREE.Vector3()
  for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix)
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(color).convertLinearToSRGB() } }, vertexShader: 'varying float vI; void main() { vI = float(gl_VertexID / 2); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; varying float vI; void main() { gl_FragColor = vec4(uC * mix(1.0, 0.75, step(0.5, fract(vI * 0.5))), 1.0); }' }))
  mesh.frustumCulled = false
  let first = true
  return { mesh, dye(c) { mesh.material.uniforms.uC.value.set(c).convertLinearToSRGB() }, step(m) { for (const l of [pts, old]) l.forEach(p => p.applyMatrix4(m)) }, update(neck, dt, time) {
    if (first || pts[0].distanceTo(neck) > 6) { pts.forEach((p, i) => { p.copy(neck); p.z += i * 0.12; old[i].copy(p) }); first = false }
    const k = Math.min(2, dt / 0.016)
    for (let i = 1; i < N; i++) { a.copy(pts[i]).sub(old[i]).multiplyScalar(0.93); old[i].copy(pts[i]); pts[i].add(a); pts[i].y -= 0.0021 * k; pts[i].x += (0.0024 + Math.sin(time * 5 + i * 0.7) * 0.0026) * k; pts[i].z += Math.cos(time * 4.3 + i * 0.8) * 0.0022 * k }
    for (let n = 0; n < 5; n++) { pts[0].copy(neck); for (let i = 1; i < N; i++) { a.copy(pts[i]).sub(pts[i - 1]); const l = a.length() || 1e-4; a.multiplyScalar((l - 0.155) / l); pts[i].addScaledVector(a, i === 1 ? -1 : -0.5); if (i > 1) pts[i - 1].addScaledVector(a, 0.5) } }
    for (let i = 0; i < N; i++) { b.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); a.set(-b.z * 0.3, 1, b.x * 0.3).normalize().multiplyScalar(0.085 + i * 0.007); if (pts[i].y < 0.05) pts[i].y = 0.05; pos.set([pts[i].x + a.x, pts[i].y + a.y, pts[i].z + a.z, pts[i].x - a.x, pts[i].y - a.y, pts[i].z - a.z], i * 6) }
    g.attributes.position.needsUpdate = true
  }, dispose() { g.dispose(); mesh.material.dispose() } }
}
