// The people behind the gate: block bodies with one skin over real joints, so that elbows, knees and backs bend. They can be pulled long and burn away.
import * as THREE from 'three'
import { AAYUSH, apart } from '../world/looks.js'
import { NOISE, ease, smooth } from './stage.js'
import { buildSuit } from './suit.js'

const PX = 1 / 16, D = 2   // D: painted dots in a sixteenth of a block
// joint: parent, where it turns (sixteenths, facing +z, left is +x)
const BONES = { hips: [null, 0, 12, 0], spine: ['hips', 0, 13, 0], head: ['spine', 0, 24, 0], armL: ['spine', 5.6, 22.6, 0], foreL: ['armL', 5.9, 17, 0], armR: ['spine', -5.6, 22.6, 0], foreR: ['armR', -5.9, 17, 0], legL: ['hips', 2.1, 12, 0], shinL: ['legL', 2.1, 6.4, 0], footL: ['shinL', 2.1, 1.6, -0.4], legR: ['hips', -2.1, 12, 0], shinR: ['legR', -2.1, 6.4, 0], footR: ['shinR', -2.1, 1.6, -0.4] }
const NAMES = Object.keys(BONES), SOLES = [['footL', -1.8], ['footL', 4.6], ['footR', -1.8], ['footR', 4.6], ['shinL', 0], ['shinR', 0], ['legL', 0], ['legR', 0]]
const REST = { hips: [0, 0, 0], turn: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], armL: [0, 0.07, 0, 0.12], armR: [0, 0.07, 0, 0.12], legL: [0, 0.02, 0, 0, 0], legR: [0, 0.02, 0, 0, 0] }
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})` }

const made = new Map()   // look: { geometry, map, used }. Everybody who looks the same shares one
/** Boxes and paint of a look. */
function build(look) {
  if (made.has(look.key)) return made.get(look.key)
  const { jacket, own, skin: SKIN, hair: HAIR, top: HOOD, pants: PANTS, shoe: SHOE } = look, COAT = '#2b2422', FUR = '#6f5238'
  const sheet = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = sheet.getContext('2d'), r = dice(jacket ? 91 : 17), known = new Map()
  let ax = 0, ay = 0, row = 0
  /** Paints a patch once and says where it is. draw(dot, w, h): dot(x, y, colour, w, h) */
  const patch = (key, w, h, draw) => {
    if (known.has(key)) return known.get(key)
    if (ax + w > 256) { ax = 0; ay += row + 1; row = 0 }
    const x0 = ax, y0 = ay; ax += w + 1; row = Math.max(row, h)
    draw((x, y, c, dw = 1, dh = 1) => { g.fillStyle = c; g.fillRect(x0 + x, y0 + y, dw, dh) }, w, h)
    const at = [x0, y0, w, h]; known.set(key, at); return at
  }
  const cloth = (c, k = 0.09, folds = 0) => (dot, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dot(x, y, shade(c, 1.04 - 0.14 * y / h + (r() - 0.5) * 2 * k + folds * Math.sin(x * 1.3 + y * 0.7) * 0.05)) }
  const strands = (dot, w, h) => { for (let x = 0; x < w; x++) { let k = 0.7 + r() * 0.9; for (let y = 0; y < h; y++) { if (r() < 0.2) k = 0.7 + r() * 0.9; dot(x, y, shade(HAIR, k)) } } }
  const face = (dot, w, h) => {
    cloth(SKIN, 0.03)(dot, w, h)
    if (look.face) { for (const [x, y, a, b, c] of look.face) dot(x, y, c, a, b); return }
    const beard = (x, y, dw, dh) => { if (!look.beard) return; for (let i = 0; i < dw; i++) for (let j = 0; j < dh; j++) dot(x + i, y + j, shade(own ? '#33241d' : HAIR, 0.85 + r() * 0.5)) }
    beard(0, 9, 1, 7); beard(15, 9, 1, 7); beard(1, 11, 1, 5); beard(14, 11, 1, 5); beard(2, 13, 12, 3); beard(4, 10, 8, 1); beard(4, 11, 1, 2); beard(11, 11, 1, 2)   // sideburns, chin, moustache
    dot(5, 11, '#a5604f', 6, 1); dot(6, 12, shade(SKIN, 0.85), 4, 1); if (look.beard) dot(7, 13, shade(own ? '#33241d' : HAIR, 0.9), 2, 1)
    dot(7, 7, shade(SKIN, 1.08), 2, 2); dot(6, 9, shade(SKIN, 0.84), 4, 1)   // nose
    for (const [x, iris] of [[2, 4], [10, 11]]) { dot(x, 4, '#241a17', 4, 1); dot(x, 6, '#f6f2ee', 4, 2); dot(iris, 6, look.eye, 1, 2); dot(iris + (x < 8 ? -1 : 1), 6, '#1a100c', 1, 2); dot(x, 5, shade(SKIN, 0.78), 4, 1) }
  }
  const temple = front => (dot, w, h) => { cloth(SKIN, 0.03)(dot, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = front ? w - 1 - x : x; if (y < 9 - f * 0.15 || f < 4 && y >= 8 || f < 9 && y > 12) dot(x, y, shade(HAIR, y > 6 && f > 6 ? 1.9 + r() * 0.5 : 0.9 + r() * 0.6)) } }
  const nape = (dot, w, h) => { strands(dot, w, h); for (let y = 10; y < h; y++) for (let x = 0; x < w; x++) dot(x, y, r() < (13 - y) / 4 ? shade(HAIR, 1.8) : shade(SKIN, 0.92 + r() * 0.08)) }

  // ---- the boxes of the body
  const pos = [], nor = [], uvs = [], bones = [], weights = [], ix = [], E = new THREE.Euler(), M = new THREE.Matrix4(), V = new THREE.Vector3(), T = new THREE.Vector3(), bi = n => NAMES.indexOf(n)
  /** One box: size, middle, the joint that carries it, paint (a colour or six painters), more: { seg, bend: [joint above, joint below, y, soft], rot } */
  const box = ([w, h, d], [x, y, z], bone, paint, { seg = 1, bend, rot } = {}) => {
    const b = new THREE.BoxGeometry(w, h, d, w > 2.5 ? 4 : 1, Math.max(seg, h > 2.5 ? 4 : 1), d > 2.5 ? 4 : 1), p = b.attributes.position, n = b.attributes.normal, t = b.attributes.uv, first = pos.length / 3
    M.makeRotationFromEuler(E.set(...(rot || [0, 0, 0])))
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), side = nx > 0.5 ? 'left' : nx < -0.5 ? 'right' : ny > 0.5 ? 'top' : ny < -0.5 ? 'under' : nz > 0.5 ? 'front' : 'back'
      const fw = Math.max(1, Math.round((Math.abs(nx) > 0.5 ? d : w) * D)), fh = Math.max(1, Math.round((Math.abs(ny) > 0.5 ? d : h) * D)), art = typeof paint === 'string' ? paint : paint[side] || paint.all
      const [ux, uy, uw, uh] = typeof art === 'string' ? patch(`${art}${Math.min(fw, 24)}x${Math.min(fh, 24)}`, Math.min(fw, 24), Math.min(fh, 24), cloth(art)) : patch(art.key ? `${art.key}${fw}x${fh}` : `${bone}${side}${x}`, fw, fh, art)
      uvs.push((ux + 0.02 + t.getX(i) * (uw - 0.04)) / 256, 1 - (uy + 0.02 + (1 - t.getY(i)) * (uh - 0.04)) / 256)
      V.fromBufferAttribute(p, i).applyMatrix4(M); T.fromBufferAttribute(n, i).applyMatrix4(M)
      const Y = V.y + y; pos.push(V.x + x, Y, V.z + z); nor.push(T.x, T.y, T.z)
      if (bend) { const k = smooth(Y, bend[2] + bend[3], bend[2] - bend[3]); bones.push(bi(bend[0]), bi(bend[1]), 0, 0); weights.push(1 - k, k, 0, 0) } else { bones.push(bi(bone), 0, 0, 0); weights.push(1, 0, 0, 0) }
    }
    for (const i of b.index.array) ix.push(first + i)
    b.dispose()
  }
  strands.key = 'hair'
  const HAIRY = { all: strands }, waist = { seg: 10, bend: ['spine', 'hips', 14, 2.6] }
  // head
  box([8, 8, 8], [0, 28, 0], 'head', { front: face, left: temple(false), right: temple(true), back: nape, top: strands, under: SKIN })
  for (const s of [-1, 1]) box([0.7, 2, 1.4], [s * 4.3, 27.6, -0.3], 'head', shade3(SKIN))
  if (own) {
  box([8.7, 1.5, 8.7], [0, 32.3, -0.1], 'head', HAIRY); box([7.4, 1.2, 7.4], [0, 33.4, -0.3], 'head', HAIRY)
  box([8.8, 3.4, 5.2], [0, 30.8, -1.7], 'head', HAIRY); box([8.4, 3, 1], [0, 28.2, -4.2], 'head', HAIRY)
  for (let i = 0; i < 9; i++) { const x = -4 + i, l = 2.2 + r() * 1.7 + (i > 2 && i < 6 ? 0.3 : 0); box([1.25, l, 1.1], [x, 32.4 - l / 2, 4.25 + r() * 0.35], 'head', HAIRY, { rot: [-0.12 - r() * 0.12, 0, (r() - 0.5) * 0.5 + x * 0.03] }) }   // the fringe
  for (let i = 0; i < 26; i++) { const a = i * 2.4, k = 1.2 + r() * 2.9, x = Math.sin(a) * k, z = Math.cos(a) * k - 0.3; box([1.7, 1.5 + r(), 2.3], [x, 33.8 - k * 0.12 + r() * 0.35, z], 'head', HAIRY, { rot: [z * 0.13, a, -x * 0.13] }) }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const l = 2.6 + r() * 1.4; box([0.9, l, 1.5], [s * (4.3 + r() * 0.3), 32 - l / 2, 3 - i * 1.5], 'head', HAIRY, { rot: [0, 0, s * (0.08 + r() * 0.1)] }) }
  // silver glasses
  const SILVER = '#dfe5ee'
  for (const s of [-1, 1]) { for (const y of [-1.35, 1.35]) box([2.7, 0.2, 0.2], [s * 2, 28.5 + y, 4.75], 'head', SILVER); for (const x of [-1.45, 1.45]) box([0.2, 2.3, 0.2], [s * 2 + x, 28.5, 4.75], 'head', SILVER); box([0.18, 0.18, 5.2], [s * 4.35, 28.9, 2.2], 'head', SILVER); box([1, 0.18, 0.2], [s * 3.9, 28.9, 4.75], 'head', SILVER) }
  box([1.1, 0.2, 0.2], [0, 28.8, 4.75], 'head', SILVER)
  }
  box([3.6, 1.6, 3.6], [0, 24, 0], 'spine', SKIN)
  // body
  const LOW = { front: Object.assign((dot, w, h) => { cloth(HOOD, 0.045, 1)(dot, w, h); if (h > 14) { dot(3, h - 11, shade(HOOD, 0.78), w - 6, 1); for (let i = 0; i < 6; i++) { dot(3 + (i >> 1), h - 10 + i, shade(HOOD, 0.8)); dot(w - 4 - (i >> 1), h - 10 + i, shade(HOOD, 0.8)) } } }, { key: 'belly' }), all: HOOD }
  box([8.4, 12, 4.4], [0, 18, 0], 'spine', own ? LOW : HOOD, waist); box([8.8, 1.3, 4.8], [0, 12.4, 0], 'hips', look.hem || shade3(HOOD, 0.86))
  if (own) {
  box([7.4, 2.6, 2.6], [0, 22.9, -3], 'spine', HOOD, { rot: [0.25, 0, 0] }); box([5.4, 1.8, 1.8], [0, 21.4, -3], 'spine', shade3(HOOD, 0.9))   // the hood on the back
  for (const s of [-1, 1]) { box([1.5, 1.5, 5.2], [s * 2.9, 23.9, -0.2], 'spine', HOOD, { rot: [0, s * 0.12, s * -0.2] }); box([0.35, 3.4, 0.3], [s * 1.2, 21.4, 2.4], 'spine', '#f4f2ff') }
  }
  if (jacket) {
    box([9.6, 13.4, 1.1], [0, 17.2, -2.5], 'spine', COAT, { seg: 10, bend: ['spine', 'hips', 14, 2.6] })
    for (const s of [-1, 1]) { box([1, 13.4, 5.6], [s * 4.5, 17.2, 0.1], 'spine', COAT, waist); box([2.4, 13.4, 0.9], [s * 3.7, 17.2, 2.7], 'spine', COAT, waist); box([0.9, 9, 1.2], [s * 2.5, 19.3, 2.9], 'spine', FUR, waist); box([2, 2.2, 5.4], [s * 3.6, 23.8, -0.3], 'spine', FUR, { rot: [0, 0, s * -0.3] }) }
    box([7.4, 2.4, 1.8], [0, 24, -2.9], 'spine', FUR)
  }
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const arm = { seg: 14, bend: [`arm${S}`, `fore${S}`, 17, 2.1] }, leg = { seg: 14, bend: [`leg${S}`, `shin${S}`, 6.4, 2], }, c = jacket ? COAT : look.sleeve, L = look.bare ? SKIN : PANTS
    box([3.9, 9.6, 4.2], [s * 6, 18.7, 0], '', { all: Object.assign(cloth(c, 0.05, 1), { key: `sleeve${c}` }) }, arm); if (c !== SKIN) box([4.3, 1.4, 4.6], [s * 6, 14, 0], `fore${S}`, shade3(c, 0.84))
    box([3.3, 2.4, 3.3], [s * 6, 12.3, 0], `fore${S}`, SKIN); box([1.1, 1.7, 1.2], [s * 4.5, 12.7, 1], `fore${S}`, shade3(SKIN, 0.94))
    box([4.1, 11, 4.3], [s * 2.1, 7, 0], '', { all: Object.assign(cloth(L, 0.12, 1), { key: 'pants' }) }, leg); if (!look.bare) box([4.4, 1, 4.6], [s * 2.1, 2.1, 0], `shin${S}`, shade3(PANTS, 0.8))
    box([4.1, 1.7, 6.2], [s * 2.1, 1.35, 0.9], `foot${S}`, SHOE); box([3.2, 1, 3], [s * 2.1, 2.3, 0.3], `foot${S}`, shade3(SHOE, 0.9)); box([4.4, 0.6, 6.7], [s * 2.1, 0.3, 0.95], `foot${S}`, '#f7f7f4'); box([1.8, 0.4, 2], [s * 2.1, 2.6, 2.2], `foot${S}`, '#f7f7f4', { rot: [0.35, 0, 0] })
  }
  for (const [size, at, bone, c] of apart(look.parts)) box(size, at, at[1] < 17 ? bone.replace('arm', 'fore') : bone, c === HAIR ? HAIRY : c)
  function shade3(c, k = 0.92) { const n = parseInt(c.slice(1), 16), f = v => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0'); return `#${f(n >> 16)}${f(n >> 8 & 255)}${f(n & 255)}` }

  const geometry = new THREE.BufferGeometry()
  for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['skinWeight', weights, 4]]) geometry.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4)); geometry.setIndex(ix)
  const map = new THREE.CanvasTexture(sheet)
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter, generateMipmaps: false })
  const it = { geometry, map, used: 0 }
  made.set(look.key, it)
  if (made.size > 24) for (const [k, o] of made) if (!o.used && o !== it) { made.delete(k); o.geometry.dispose(); o.map.dispose(); break }
  return it
}

/** A person with the look of looks.js. Faces -z, stands on its group's origin, two units tall. */
export function createHero(look = AAYUSH) {
  const { geometry, map } = build(look)
  const M = new THREE.Matrix4()

  // ---- the joints
  const joints = {}, list = NAMES.map(n => { const [up, x, y, z] = BONES[n], b = joints[n] = new THREE.Bone(), p = up ? BONES[up] : [0, 0, 0, 0]; b.position.set(x - p[1], y - p[2], z - p[3]); if (up) joints[up].add(b); return b })
  const u = { uPull: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(0, 0, 1) }, uThin: { value: 0 }, uRim: { value: new THREE.Color(0, 0, 0) }, uT: { value: 0 }, uReal: { value: 1 }, uFlat: { value: new THREE.Color(1, 1, 1) }, uPlain: { value: 0 }, uSuit: { value: 0 }, uEyes: { value: 0 } }   // uThin: black goo covers us and tightens round our bones; uReal 0: a plain block figure lit by uFlat; the change runs up from the feet; uEyes 1: we look out of this head, so it is not drawn, but our arms are; uSuit 1: above it we are the body of the island, see suit.js; uPlain 1: below it too we are lit by uFlat, where there are no lamps
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0 }), cloth = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide })
  cloth.defines.SUIT = 1
  material.onBeforeCompile = cloth.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = `uniform float uPull, uT, uReal, uThin; uniform vec3 uFrom, uWay; attribute float aMine; varying vec3 vOwn, vSlick; varying float vThin, vLate, vMine; ${NOISE}\n${s.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vOwn = position; vMine = aMine; vThin = vLate = 0.0; vSlick = vec3(0.0);
        if (uThin > 0.0) {   // like Venom: it climbs from hands and feet over all of us, smooth and wet, and then tightens round the bones
          float x = position.x, y = position.y; int who = int(skinIndex.x + 0.5);
          vec3 mid = vec3(0.0, y, 0.0); float thick = 0.85, fat = 3.3, wait = 0.62;
          if (who == 2) { mid = vec3(0.0, 28.0, 0.0); thick = 3.0; fat = 4.9; wait = 0.7 + 0.2 * smoothstep(24.0, 33.0, y); }
          else if (who >= 3 && who <= 6) { mid = vec3(sign(x) * 5.8, clamp(y, 12.0, 22.6), 0.0); fat = 2.2; wait = 0.6 * smoothstep(11.0, 23.0, y); }
          else if (who >= 7) { mid = vec3(sign(x) * 2.1, clamp(y, 1.6, 12.0), 0.0); fat = 2.3; wait = 0.55 * smoothstep(0.0, 13.0, y); }
          else mid.y = clamp(y, 13.0, 22.5);
          vec3 out_ = normalize(position - mid + 1e-4); vLate = wait; float wave = noise(position * 0.3 + vec3(0.0, uT * 2.4, uT)) - 0.4, over = smoothstep(wait, wait + 0.22, uThin * 1.9);
          vThin = smoothstep(0.0, 1.0, (uThin - 0.5 - wait * 0.18) / 0.34);
          transformed = mix(position, mid + out_ * (fat + wave * 1.5), over * 0.9);
          transformed = mix(transformed, mid + out_ * (thick + 1.4 * max(0.0, wave) * (1.0 - vThin)), vThin);
          vSlick = normalMatrix * (skinMatrix * vec4(out_, 0.0)).xyz;
        }` + '\n if (uReal > 0.0 && uReal < 1.0) { float band = smoothstep(5.0, 0.0, abs(position.y - (uReal * 46.0 - 6.0))); transformed += objectNormal * band * (0.5 + 2.6 * hash(floor(position * 0.8))); }')
      .replace('#include <project_vertex>', /* glsl */ `
        vec4 placed = modelMatrix * vec4(transformed, 1.0);
        if (uPull > 0.001) {
          float far = max(0.0, dot(placed.xyz - uFrom, uWay)), k = far * uPull;
          vec3 line = uFrom + uWay * dot(placed.xyz - uFrom, uWay);
          placed.xyz = mix(placed.xyz, line, clamp(k * 0.09, 0.0, 0.8)) + uWay * k * (1.0 + 0.35 * far * uPull);
          placed.xyz += vec3(sin(k * 0.5 - uT * 7.0), cos(k * 0.42 - uT * 6.0), 0.0) * min(k, 6.0) * 0.05;
        }
        vec4 mvPosition = viewMatrix * placed;
        gl_Position = projectionMatrix * mvPosition;`)
    s.fragmentShader = `uniform float uReal, uT, uThin, uPlain, uSuit, uEyes; uniform vec3 uRim, uFlat; varying vec3 vOwn, vSlick; varying float vThin, vLate, vMine; ${NOISE}\n${s.fragmentShader}`
      .replace('#include <opaque_fragment>', /* glsl */ `
        outgoingLight += uRim * pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
        float front = uReal * 46.0 - 6.0 + (noise(vOwn * 0.7) - 0.5) * 5.0;
        if (uEyes > 0.5 && (uSuit > 0.5 ? vMine < 0.5 : abs(vOwn.x) < 4.2 || vOwn.y > 23.9)) discard;   // looking out of this head: only the arms and what they hold
        #ifdef SUIT
          if (vOwn.y <= front) discard;
        #else
          if (uSuit > 0.5 && vOwn.y > front) discard;
        #endif
        if (vOwn.y > front || uPlain > 0.5) { vec3 up = (vec4(normalize(normal), 0.0) * viewMatrix).xyz, plain = diffuseColor.rgb;
          #ifndef SUIT
            plain = floor(sqrt(plain) * 14.0 + 0.5) / 14.0; plain *= plain;
          #endif
          outgoingLight = plain * uFlat * (0.72 + 0.28 * up.y + 0.1 * abs(up.x)); }
        if (uReal > 0.0 && uReal < 1.0) outgoingLight += vec3(1.9, 0.7, 3.0) * smoothstep(4.0, 0.0, abs(vOwn.y - front)) * (0.4 + step(0.5, hash(floor(vOwn * 1.2) + floor(uT * 12.0))));
        if (uThin > 0.0) {   // the edge runs ahead in fingers; it shines
          float run = uThin * 1.9 - vLate - 0.34 * (noise(vec3(vOwn.x * 1.1, vOwn.y * 0.22 - uT * 0.5, vOwn.z * 1.1)) - 0.25);
          if (run > 0.0) {
            vec3 n = normalize(normalize(vSlick) + 0.55 * (vec3(noise(vOwn * 0.45 + uT * 0.9), noise(vOwn * 0.45 + 9.0 - uT * 0.7), noise(vOwn * 0.45 + 21.0)) - 0.5)), v = normalize(vViewPosition), h = reflect(-v, n);
            float shine = smoothstep(0.8, 0.86, dot(h, normalize(vec3(-0.45, 0.8, 0.5)))) + 0.55 * smoothstep(0.9, 0.94, dot(h, normalize(vec3(0.85, 0.2, 0.35)))), edge = smoothstep(0.6, 0.7, 1.0 - max(0.0, dot(normalize(vSlick), v)));   // a white rim, or it is lost before the black pages
            outgoingLight = mix(vec3(0.03, 0.03, 0.045), vec3(0.93, 0.95, 1.0), min(1.0, shine + edge) * (1.0 - smoothstep(0.3, 0.9, vThin)));
          }
        }
        #include <opaque_fragment>`)
  }
  const mesh = new THREE.SkinnedMesh(geometry, material), group = new THREE.Group(), body = new THREE.Group()
  mesh.add(joints.hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list))
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true
  mesh.scale.setScalar(PX); mesh.rotation.y = Math.PI
  body.position.y = 0.9; mesh.position.y = -0.9   // it turns round its middle
  body.add(mesh); group.add(body)
  let suit = null, worn = ''

  const now = structuredClone(REST), P = new THREE.Vector3(), HAND = { L: new THREE.Vector3(6, 12, 1), R: new THREE.Vector3(-6, 12, 1) }
  build(look).used++
  return {
    group, body, joints, u, now, material,
    /** Puts on another look. */
    wear(to) { if (to === look) return; build(look).used--; look = to; const it = build(to); it.used++; mesh.geometry = it.geometry; material.map = it.map },
    /** The body we came with, over the same joints: { key, boxes }. Seen where the change (uReal) has not been yet. */
    suit(to) {
      if (to.key === worn) return
      worn = to.key; const { geometry, map } = buildSuit(to.boxes, NAMES); cloth.map?.dispose(); cloth.map = map; cloth.needsUpdate = true; u.uSuit.value = 1
      if (suit) { suit.geometry.dispose(); suit.geometry = geometry; return }
      suit = new THREE.SkinnedMesh(geometry, cloth); suit.position.copy(mesh.position); suit.rotation.copy(mesh.rotation); suit.scale.copy(mesh.scale); suit.frustumCulled = false; suit.bind(mesh.skeleton, mesh.bindMatrix); body.add(suit)
    },
    /** Moves toward a pose. Angles: arms and legs [forward, outward, twist, bent elbow or knee, toes up], spine and head [forward, left, sideways], hips: moved (sixteenths), turn: the whole body. What it does not name goes back to rest. */
    pose(to, speed, dt) {
      if (suit) suit.visible = u.uReal.value < 1
      for (const j in REST) { const a = now[j], b = to[j] || REST[j]; for (let i = 0; i < a.length; i++) a[i] = speed === Infinity ? b[i] ?? 0 : ease(a[i], b[i] ?? REST[j][i], speed, dt) }
      joints.hips.position.set(now.hips[0], 12 + now.hips[1], now.hips[2]); joints.hips.rotation.set(...now.turn)
      joints.spine.rotation.set(...now.spine); joints.head.rotation.set(...now.head)
      for (const [S, s] of [['L', 1], ['R', -1]]) {
        const a = now[`arm${S}`], l = now[`leg${S}`]
        joints[`arm${S}`].rotation.set(-a[0], a[2] * s, a[1] * s); joints[`fore${S}`].rotation.set(-a[3], 0, 0)
        joints[`leg${S}`].rotation.set(-l[0], l[2] * s, l[1] * s); joints[`shin${S}`].rotation.set(l[3], 0, 0); joints[`foot${S}`].rotation.set(-l[4], 0, 0)
      }
    },
    /** Sets the lowest foot or knee on the floor of the group; k: how firmly. */
    ground(k = 1) {
      joints.hips.updateMatrix(); let low = 99
      joints.hips.updateWorldMatrix(true, true); const inv = M.copy(mesh.matrixWorld).invert()
      for (const [n, z] of SOLES) { P.set(0, /foot/.test(n) ? -1.6 : /shin/.test(n) ? -4 : -7.4, z).applyMatrix4(joints[n].matrixWorld).applyMatrix4(inv); low = Math.min(low, P.y) }
      joints.hips.position.y -= low * k
    },
    /** Looks just like another one of us, moved by a step through an opening. */
    copy(o, step, back) { group.position.copy(o.group.position).applyMatrix4(back ? step.back : step.m); group.quaternion.copy(back ? step.bq : step.q).multiply(o.group.quaternion); body.rotation.copy(o.body.rotation); for (const n of NAMES) { joints[n].position.copy(o.joints[n].position); joints[n].quaternion.copy(o.joints[n].quaternion) } for (const j in REST) o.now[j].forEach((v, i) => { now[j][i] = v }); group.visible = true },
    /** Where the bones are, for the one we turn into: base, neck, head, then shoulder, elbow, hand, hip, knee, foot, left before right. */
    points(out) {
      mesh.updateWorldMatrix(true, true); const at = (i, n, x = 0, y = 0, z = 0) => out[i].set(x, y, z).applyMatrix4(joints[n].matrixWorld)
      at(0, 'hips'); at(1, 'head'); at(2, 'head', 0, 4)
      ;['L', 'R'].forEach((S, i) => { const s = i ? -1 : 1; at(3 + i * 3, `arm${S}`, s * 0.2); at(4 + i * 3, `fore${S}`); at(5 + i * 3, `fore${S}`, 0, -5); at(9 + i * 3, `leg${S}`); at(10 + i * 3, `shin${S}`); at(11 + i * 3, `foot${S}`) })
      return out
    },
    hand(S, out) { mesh.updateWorldMatrix(true, true); return out.copy(HAND[S]).sub(P.set(...BONES[`fore${S}`].slice(1))).applyMatrix4(joints[`fore${S}`].matrixWorld) },
    dispose() { build(look).used--; material.dispose(); cloth.map?.dispose(); cloth.dispose(); suit?.geometry.dispose(); mesh.skeleton.dispose() },
  }
}

// ---- how one goes: angles of a leg over one stride, from the heel's touch (0) round to the next
const WALK = { hip: [0.6, 0.5, 0.3, 0.06, -0.2, -0.42, -0.26, 0.2, 0.56, 0.66], knee: [0.08, 0.32, 0.26, 0.14, 0.1, 0.26, 0.8, 1.12, 0.74, 0.18], foot: [0.24, 0, 0, 0.06, 0.12, -0.12, -0.5, -0.2, 0.06, 0.22], long: 1.5 }
const RUN = { hip: [0.72, 0.48, 0.08, -0.34, -0.66, -0.52, 0.1, 0.72, 1.06, 0.98], knee: [0.4, 0.72, 0.6, 0.38, 0.5, 1.25, 1.95, 1.8, 1.2, 0.54], foot: [0.1, 0.1, 0.12, 0, -0.5, -0.55, -0.25, 0, 0.1, 0.14], long: 3.1 }
const round = (a, x) => { const n = a.length, f = ((x % 1) + 1) % 1 * n, i = Math.floor(f), k = f - i, p = a[(i + n - 1) % n], q = a[i], r = a[(i + 1) % n], s = a[(i + 2) % n]; return q + 0.5 * k * (r - p + k * (2 * p - 5 * q + 4 * r - s + k * (3 * (q - r) + s - p))) }
/** One moment of walking (run 0) or running (run 1). phase counts strides; amount: 0 standing .. 1. */
export function stride(phase, amount, run) {
  const at = (what, x) => (round(WALK[what], x) * (1 - run) + round(RUN[what], x) * run) * amount, s = Math.sin(phase * Math.PI * 2), c = Math.cos(phase * Math.PI * 2), hl = at('hip', phase), hr = at('hip', phase + 0.5), bend = (0.35 + 1.15 * run) * amount + 0.12
  return {
    legL: [hl, 0.02, 0, at('knee', phase), at('foot', phase)], legR: [hr, 0.02, 0, at('knee', phase + 0.5), at('foot', phase + 0.5)],
    armL: [hr * (0.75 + 0.25 * run) - 0.1 * run, 0.1, 0, bend + Math.max(0, hr) * 0.5], armR: [hl * (0.75 + 0.25 * run) - 0.1 * run, 0.1, 0, bend + Math.max(0, hl) * 0.5],
    turn: [0, c * -0.12 * amount, s * 0.05 * amount], spine: [(0.05 + 0.24 * run) * amount, c * 0.26 * amount, -s * 0.05 * amount], head: [-0.16 * run * amount, -c * 0.13 * amount, 0],
  }
}
/** How far one stride of it takes us. */
export const strideOf = run => WALK.long * (1 - run) + RUN.long * run
