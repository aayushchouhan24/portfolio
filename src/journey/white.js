// The white world. We fall in through an opening in its sky, land, and walk to somebody on a white chair who reads. Then the book opens and is a door.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { READER } from '../world/looks.js'
import { createCrew } from './crew.js'
import { seen } from './duel.js'
import { SWIRL } from './hatch.js'
import { createHero, stride, strideOf } from './hero.js'
import { OPENS, SHEET, createPages } from './pages.js'
import { NOISE, createCarry, createLook, ease, glass, smooth } from './stage.js'

const DOOR = { at: new THREE.Vector3(0, 13.5, 38), way: new THREE.Vector3(0, -0.3, -1).normalize(), up: new THREE.Vector3(0, 1, 0) }, LANDS = new THREE.Vector3(0, 0, 13), AIR = 1.75, REACH = 1.9, PANEL = { x: 0.21, z: -0.005, w: 0.39, h: 0.217 }, BOOK = { h: 0.54 }, IN = 0.7, GONE = 2.45
const { sin, cos, PI, min, max, exp, hypot } = Math
const SIT = t => ({ legL: [1.52, 0.1, 0, 1.5, 0.05], legR: [1.6, 0.06, 0, 1.36 + sin(t * 1.3) * 0.03, 0.1], armL: [0.62 + sin(t * 0.9) * 0.012, -0.1, 0.28, 1.12], armR: [0.62 + sin(t * 0.9 + 1) * 0.012, -0.1, 0.28, 1.12], spine: [0.1 + sin(t * 1.1) * 0.012, 0, 0], head: [0.42 + sin(t * 0.5) * 0.03, sin(t * 0.37) * 0.1, 0] })
const IDLE = t => ({ hips: [0, -0.12 + sin(t * 1.7) * 0.07, 0], armL: [0.03 + sin(t * 1.7) * 0.03, 0.1, 0, 0.2], armR: [0.02 - sin(t * 1.7) * 0.02, 0.1, 0, 0.24], legL: [0.06, 0.07, 0, 0.1, 0.02], legR: [-0.05, 0.07, 0, 0.06, 0], spine: [0.03 + sin(t * 1.7) * 0.015, 0, 0], head: [0.02, sin(t * 0.45) * 0.16, 0] })
const LAND = { legR: [-0.32, 0.12, 0, 1.72, -0.5], legL: [1.5, 0.3, 0, 1.75, 0.16], spine: [0.78, 0.22, 0], head: [0.2, -0.1, 0], armR: [1.05, 0.12, 0, 0.12], armL: [-1.05, 0.62, 0, 0.25] }
const FALL = { legR: [0.7, 0.16, 0, 1.5, -0.4], legL: [0.95, 0.2, 0, 1.2, 0], spine: [0.2, 0, 0], head: [0.25, 0, 0], armR: [2.7, 0.3, 0, 0.5], armL: [-0.7, 1, 0, 0.3] }
export const BRACE = { legR: [-0.55, 0.12, 0, 0.35, 0.2], legL: [0.75, 0.12, 0, 0.5, -0.2], spine: [-0.18, 0.15, 0], head: [0.2, 0, 0], armR: [1.75, -0.25, 0.3, 1.55], armL: [-0.3, 0.75, 0, 0.5] }
const JUMP = { legL: [1.15, 0.05, 0, 1.5, -0.3], legR: [-0.15, 0.06, 0, 0.5, -0.6], armL: [-0.5, 0.5, 0, 0.5], armR: [2.3, 0.25, 0, 0.5], spine: [0.12, 0, 0], head: [-0.15, 0, 0] }, DROP = { legL: [0.6, 0.12, 0, 0.85, 0], legR: [-0.2, 0.14, 0, 0.7, -0.3], armL: [0.5, 1.25, 0, 0.35], armR: [0.5, 1.25, 0, 0.35], spine: [0.14, 0, 0], head: [0.15, 0, 0] }, TUCK = { legL: [1.9, 0.05, 0, 2.1, 0], legR: [1.9, 0.05, 0, 2.1, 0], armL: [1.2, 0.1, 0, 1.6], armR: [1.2, 0.1, 0, 1.6], spine: [0.6, 0, 0], head: [0.5, 0, 0] }
export const PULLED = t => ({ legR: [-0.35 + sin(t * 9) * 0.12, 0.2, 0, 0.8, -0.8], legL: [0.1 - sin(t * 8) * 0.15, 0.25, 0, 0.5, -0.8], spine: [-0.25, 0, 0], head: [-0.5, 0, 0], armR: [2.5 + sin(t * 10) * 0.15, 0.35, 0, 0.2], armL: [2.2 - sin(t * 9) * 0.15, 0.5, 0, 0.35] })

export async function createWhite(renderer, few, stage, projects, pause) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 260), trash = [], keep = o => (trash.push(o), o), look = createLook({ plain: 1, clear: new THREE.Color('#ffffff') })
  const mat = o => keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, ...o })), box = (w, h, d, m, x, y, z, up = scene, r = 0.02) => { const o = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, 3, min(r, w / 2.1, h / 2.1, d / 2.1))), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; up.add(o); return o }
  const white = mat({ color: '#f4f4f8' })
  scene.fog = new THREE.Fog('#ffffff', 26, 95)
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfd2e2', 2.1), sun = new THREE.DirectionalLight('#fffaf0', 2)
  sun.castShadow = true; sun.shadow.mapSize.setScalar(few ? 1024 : 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 })
  // a floor of light: it keeps a soft picture of who stands on it, and cracks where we land
  const fu = { uCrack: { value: 0 }, uHit: { value: LANDS.clone() }, uMe: { value: new THREE.Vector3() }, uT: { value: 0 } }, disc = keep(new THREE.CircleGeometry(170, 64).rotateX(-PI / 2))
  const ground = new THREE.Mesh(disc, keep(new THREE.ShaderMaterial({ uniforms: fu, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uCrack, uT; uniform vec3 uHit, uMe; ${NOISE}
      void main() {
        float far = smoothstep(18.0, 80.0, distance(vP, cameraPosition)); vec3 c = mix(vec3(0.905, 0.91, 0.94), vec3(1.0), far);
        c *= 1.0 - 0.05 * smoothstep(9.0, 1.0, length(vP.xz)) - 0.1 * exp(-dot(vP.xz - uMe.xz, vP.xz - uMe.xz) * 2.2) * exp(-uMe.y * 1.4);
        vec2 g = abs(fract(vP.xz / 3.0) - 0.5); float w = fwidth(vP.x) / 3.0 + fwidth(vP.z) / 3.0; c -= 0.05 * (1.0 - far) * smoothstep(0.5 - 0.004 - w, 0.5, max(g.x, g.y));
        if (uCrack > 0.0) {
          vec2 d = vP.xz - uHit.xz; float r = length(d);
          if (r < 7.0) {
            float a = atan(d.y, d.x), bend = (noise(vec3(d * 1.3, 1.0)) - 0.5) * 0.7 + (noise(vec3(d * 5.0, 4.0)) - 0.5) * 0.16, k = (a + bend / max(r, 0.4)) * 1.9, line = abs(fract(k) - 0.5) * r / 1.9, reach = 1.6 + 4.2 * hash(vec3(floor(k), 3.0, 9.0));
            float ring = abs(r - 1.15 - 0.35 * bend) + step(noise(vec3(a * 2.0, 3.0, 1.0)), 0.45), ring2 = abs(r - 2.3 - 0.6 * bend) + step(noise(vec3(a * 2.4, 8.0, 1.0)), 0.5);
            float open = max(smoothstep(0.05 * max(0.0, 1.0 - r / reach) + 0.012, 0.0, line) * step(r, reach * uCrack), max(smoothstep(0.035, 0.0, ring), smoothstep(0.025, 0.0, ring2)) * uCrack);
            c = mix(c, vec3(0.16, 0.13, 0.26), open * (1.0 - smoothstep(4.0, 7.0, r)) * 0.9); c *= 1.0 - 0.3 * uCrack * exp(-r * 1.7);
          }
        }
        gl_FragColor = vec4(c, 1.0);
      }` })))
  const floor = new THREE.Mesh(disc, keep(new THREE.ShadowMaterial({ color: '#34365c', opacity: 0.34 }))); floor.position.y = 0.006; floor.receiveShadow = true
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(200, 32, 16)), keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vD; void main() { float y = normalize(vD).y; gl_FragColor = vec4(mix(vec3(1.0), vec3(0.8, 0.83, 0.93), smoothstep(0.02, 0.85, y)), 1.0); }' })))
  sky.renderOrder = -1
  scene.add(hemi, sun, sun.target, sky, ground, floor)

  // the opening we come out of
  const gu = { uT: fu.uT, uOpen: { value: 0 } }, gate = new THREE.Mesh(keep(new THREE.PlaneGeometry(17, 17)), keep(new THREE.ShaderMaterial({ uniforms: gu, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main() { vP = position.xy / 6.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uOpen; ${SWIRL} void main() { if (!gl_FrontFacing) discard; gl_FragColor = swirl(vP, uOpen, uT); if (gl_FragColor.a == 0.0) discard; }` })))
  gate.position.copy(DOOR.at); gate.lookAt(DOOR.at.x + DOOR.way.x, DOOR.at.y + DOOR.way.y, DOOR.at.z + DOOR.way.z)
  scene.add(gate)

  // the chair
  const chair = new THREE.Group(); scene.add(chair)
  for (const x of [-0.44, 0.44]) { box(0.08, 0.6, 0.08, white, x, 0.3, 0.42, chair); box(0.08, 1.72, 0.08, white, x, 0.86, -0.46, chair).rotation.x = -0.06; box(0.09, 0.06, 0.86, white, x, 1.06, -0.03, chair); box(0.06, 0.44, 0.06, white, x, 0.84, 0.36, chair) }
  box(0.98, 0.1, 0.96, white, 0, 0.63, 0, chair, 0.045); box(0.86, 0.09, 0.84, mat({ color: '#ffffff', roughness: 0.9 }), 0, 0.71, 0.02, chair, 0.04)
  for (let i = 0; i < 5; i++) box(0.055, 0.86, 0.04, white, -0.3 + i * 0.15, 1.16, -0.48, chair).rotation.x = -0.06
  box(0.98, 0.16, 0.09, white, 0, 1.66, -0.51, chair, 0.04)
  await pause()
  const reader = createHero(READER)
  reader.group.rotation.y = PI; reader.group.position.set(0, 0.13, -0.14)
  scene.add(reader.group)

  await pause()
  // the book. Lying: pages up (+y), their top away from who reads (+z)
  const pages = keep(createPages(projects.filter(p => p.shot).slice(0, 26).map(p => p.shot))), book = new THREE.Group(), cover = mat({ color: '#c8102e', roughness: 0.42 }), paper = mat({ color: '#fffdf6', roughness: 0.9 }), leafMat = mat({ map: pages.map, side: THREE.DoubleSide, roughness: 0.85 })
  const face = (geometry, n) => { const uv = geometry.attributes.uv, own = geometry.userData.uv ??= uv.array.slice(); for (let i = 0; i < uv.count; i++) uv.setXY(i, (n % SHEET.across + 0.004 + own[i * 2] * 0.992) / SHEET.across, 1 - (Math.floor(n / SHEET.across) % SHEET.down + 0.004 + (1 - own[i * 2 + 1]) * 0.992) / SHEET.down); uv.needsUpdate = true; return geometry }
  const lay = (w, seg) => keep(new THREE.PlaneGeometry(w, BOOK.h, seg, 1).rotateX(-PI / 2).rotateY(PI)), HALFS = [-1, 1].map(side => {
    const g = new THREE.Group(); box(0.44, 0.022, 0.6, cover, side * 0.22, -0.03, 0, g, 0.008); box(0.42, 0.04, 0.55, paper, side * 0.21, 0, 0, g, 0.008)
    const p = new THREE.Mesh(lay(0.42, 1), leafMat); p.position.set(side * 0.21, 0.0225, 0); p.receiveShadow = true; g.add(p); book.add(g); return { g, p, side }
  })
  box(0.05, 0.03, 0.6, cover, 0, -0.035, 0, book, 0.008)
  const LEAVES = 5, leaves = Array.from({ length: LEAVES }, (_, i) => { const m = new THREE.Mesh(lay(0.42, 14).translate(-0.21, 0, 0), leafMat); m.userData = { flat: m.geometry.attributes.position.array.slice(), k: i / LEAVES, n: i * 3 + 2 }; m.castShadow = true; m.frustumCulled = false; book.add(m); face(m.geometry, m.userData.n); return m })
  face(HALFS[0].p.geometry, 0); face(HALFS[1].p.geometry, 1)
  const du = { uOpen: { value: 0 }, uT: fu.uT }, door = new THREE.Mesh(keep(new THREE.PlaneGeometry(PANEL.w, PANEL.h).rotateX(-PI / 2).rotateY(PI)), keep(glass(stage, { uniforms: du, head: `uniform float uOpen, uT; ${NOISE}`, fragment: `
      vec2 q = (vUv - 0.5) * vec2(1.8, 1.0), rim = (0.5 - abs(vUv - 0.5)) * vec2(${PANEL.w}, ${PANEL.h}); float edge = min(rim.x, rim.y); float n = fbm(vec3(q * 7.0, uT * 0.4)) * 0.5 + length(q) * 0.62, d = uOpen * 1.15 - n; if (d < 0.0) discard;
      c = mix(vec3(0.03, 0.03, 0.05), c, smoothstep(0.02, 0.05, d)); if (edge < 0.009) { c = vec3(edge < 0.004 ? 0.97 : 0.05); open = 0.0; }   // one panel of the page, in its frame
      ` })))
  door.position.set(PANEL.x, 0.036, PANEL.z); door.visible = false; book.add(door)
  const lamp = new THREE.PointLight('#fff3d8', 0, 7, 1.6); scene.add(lamp)   // not in the book: a light that comes and goes with it has every shader built anew
  const LAP = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0))
  scene.add(book)

  await pause()
  // loose pages on the air: every one another page
  const LOOSE = few ? 20 : 44, sheetG = keep(new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(0.46, 0.65, 4, 4))), loose = keep(new THREE.InstancedMesh(sheetG, mat({ map: pages.map, side: THREE.DoubleSide, roughness: 0.9 }), LOOSE)), dice = Array.from({ length: LOOSE }, () => Array.from({ length: 6 }, Math.random)), at = dice.map(() => new THREE.Vector3())
  sheetG.setAttribute('aPage', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LOOSE }, (_, i) => i % (SHEET.across * SHEET.down)), 1))
  loose.material.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: fu.uT }); s.vertexShader = `attribute float aPage; uniform float uT;\n${s.vertexShader}`.replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2(mod(aPage, ${SHEET.across}.0) + 0.01 + uv.x * 0.98, ${SHEET.down - 1}.0 - floor(aPage / ${SHEET.across}.0) + 0.01 + uv.y * 0.98) / vec2(${SHEET.across}.0, ${SHEET.down}.0);`).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += sin(uv.x * 3.0 + uv.y * 2.0 + uT * 3.0 + aPage) * 0.05;') }
  loose.castShadow = true; loose.frustumCulled = false
  const drift = (i, out) => { const [p, q, r, s, v] = dice[i], round = p * 6.283 + time * (0.05 + q * 0.07), far = 9 + r * 17; return out.set(cos(round) * far, 2.6 + ((s * 11 + time * (0.05 + v * 0.08)) % 11), sin(round) * far) }
  scene.add(loose)

  await pause()
  // what flies up where we land: pieces of the floor, and dust
  const BITS = few ? 40 : 90, bits = keep(new THREE.InstancedMesh(keep(new RoundedBoxGeometry(1, 1, 1, 1, 0.06)), mat({ color: '#e9eaf2' }), BITS)), DUST = few ? 40 : 90, dust = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; varying float vK; void main() { vUv = uv; vK = instanceMatrix[2][2]; vec4 p = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); p.xy += position.xy * instanceMatrix[0][0]; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vUv; varying float vK; void main() { float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.72, 0.73, 0.82), smoothstep(1.0, 0.0, r) * vK); }' })), DUST)), bit = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, r: Math.random() * 6 })), puff = Array.from({ length: DUST }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, long: 1, s: 1 }))
  bits.castShadow = bits.receiveShadow = true; bits.frustumCulled = dust.frustumCulled = false; dust.renderOrder = 3; scene.add(bits, dust)
  let nextPuff = 0
  const smoke = (x, z, n, force, size) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = puff[nextPuff++ % DUST]; d.p.set(x + cos(a) * 0.3, 0.15, z + sin(a) * 0.3); d.v.set(cos(a) * force * (0.5 + Math.random()), 0.3 + Math.random() * force * 0.16, sin(a) * force * (0.5 + Math.random())); d.t = 0; d.long = 0.7 + Math.random() * 1.1; d.s = size * (0.5 + Math.random()) } }

  await pause()
  const hero = createHero(); scene.add(hero.group); hero.group.visible = false
  const crew = createCrew({ scene, camera, mat, keep, few, hero, tell: text => self.tell(text), sound: name => self.sound(name) })
  const guests = []   // the others: so many can be seen at once
  for (let i = 0; i < (few ? 3 : 6); i++) { await pause(); const g = createHero(); g.group.visible = false; scene.add(g.group); guests.push(g) }
  const me = { pos: new THREE.Vector3(0, -50, 0), yaw: 0, pitch: -0.1, turn: 0, phase: 0, fast: 0, run: 0, lean: 0, vx: 0, vz: 0, y: 0, vy: 0, jumps: 0, air: 0, want: 0, flip: 0, bend: 0, blow: 0, side: 0, sore: 0 }, eye = new THREE.Vector3(), aim = new THREE.Vector3(0, 1.5, 0), carry = createCarry(), old = new THREE.Vector3(), vel = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), stand = new THREE.Quaternion(), q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), head = new THREE.Vector3(0, 1, 0)
  const p0 = DOOR.at, p1 = p0.clone().addScaledVector(DOOR.way, 14), p2 = LANDS.clone().add(V.set(0, 9.5, 2.6)), land = LANDS.clone(), from = new THREE.Vector3(), dir = new THREE.Vector3()
  const JABS = [{ armR: [1.62, -0.05, 0, 0.02], armL: [0.7, 0.15, 0, 2.1], spine: [0.16, 0.6, 0], legL: [0.5, 0.06, 0, 0.6, 0], legR: [-0.5, 0.08, 0, 0.2, -0.3] }, { armL: [1.62, -0.05, 0, 0.02], armR: [0.7, 0.15, 0, 2.1], spine: [0.16, -0.6, 0], legR: [0.5, 0.06, 0, 0.6, 0], legL: [-0.5, 0.08, 0, 0.2, -0.3] }], HURT = { spine: [-0.5, 0.15, 0], head: [-0.35, 0, 0], armL: [0.9, 0.75, 0, 0.4], armR: [0.7, 0.85, 0, 0.5], legL: [0.55, 0.08, 0, 0.6, 0], legR: [-0.1, 0.1, 0, 0.5, 0] }
  let burst = 0, part = 'empty', t = 0, time = 0, shake = 0, shown = 0, lastStep = 0, calm = 0
  const bezier = (k, a, b, c, d, out) => { const m = 1 - k; return out.set(0, 0, 0).addScaledVector(a, m * m * m).addScaledVector(b, 3 * m * m * k).addScaledVector(c, 3 * m * k * k).addScaledVector(d, k * k * k) }
  const shot = keep(new THREE.WebGLRenderTarget(768, 768, { samples: 4 })), still = new THREE.PerspectiveCamera(46, 1, 0.3, 260)
  const FRESH = structuredClone({ ...me, pos: null })
  const self = {
    scene, camera, look, me, hero, vel, DOOR, crew, tell() {}, leaving: false, out: null, duel: null,   // duel: see duel.js, set by the journey
    /** The camera is ours again. */
    loose() { shown = 0 },
    /** As if nobody had been here. */
    reset() { part = 'empty'; self.leaving = false; self.out = null; t = shake = shown = calm = 0; hero.group.visible = false; Object.assign(me, FRESH, { pos: me.pos.set(0, -50, 0), off: null }); land.copy(LANDS); self.dive = null; self.book.on = false; aim.set(0, 1.5, 0); fu.uCrack.value = du.uOpen.value = 0; door.visible = false; book.visible = true; hero.u.uPull.value = 0; hero.group.scale.setScalar(1); crew.reset() },
    /** One panel of the open book as an opening: where, which way one goes, and the step is big enough. */
    book: { at: new THREE.Vector3(), way: new THREE.Vector3(), up: new THREE.Vector3() }, pages: pages.map,
    get part() { return part }, get open() { return part === 'pull' ? du.uOpen.value : 0 }, get gone() { return part === 'pull' && t > GONE }, sound: () => {},
    /** For the others: where our feet are, which way we look, and 0 on the ground, 1 up, 2 falling, 3 landing, 4 on the way into the book. */
    get state() { const p = hero.group.position; return hero.group.visible && part !== 'read' ? [0, p.x, p.y, p.z, me.turn, part === 'air' ? 2 : part === 'land' && t < 1.05 ? 3 : part === 'pull' && t > IN ? 4 : self.duel?.on ? self.duel.does : me.sore > 0 ? 7 : me.blow > 0 ? 5 + me.side : me.air ? me.vy > 1 ? 1 : 2 : 0] : null },
    /** The others who are here. */
    company(dt, list) {
      if (list.length > guests.length) { list.sort((a, b) => a.pos.distanceTo(eye) - b.pos.distanceTo(eye)); list.length = guests.length }
      for (const g of guests) if (!list.includes(g.who)) g.who = null
      for (const m of list) if (!guests.some(g => g.who === m)) { const g = guests.find(g => !g.who); g.who = m; g.wear(m.look) }
      guests.forEach(g => {
        const m = g.who; g.group.visible = !!m; if (!m) return; if (self.duel?.foe === m.id) return self.duel.foes(m, g, dt); g.body.rotation.x = ease(g.body.rotation.x, m.act === 30 ? 1.5 : 0, 12, dt); const act = m.sore > 0 ? 7 : m.act
        const run = smooth(m.fast, 2.4, 7), amount = smooth(m.fast, 0.1, 1.9), still = IDLE(m.age); m.phase += m.fast * dt / strideOf(run)
        const going = stride(m.phase, amount, run); for (const j in going) going[j] = going[j].map((v, k) => v + (still[j]?.[k] ?? 0) * (1 - amount)); going.hips = [0, still.hips[1] * (1 - amount), 0]
        g.group.position.copy(m.pos); g.group.rotation.set(0, m.turn, 0); g.pose([going, JUMP, DROP, LAND, PULLED(m.age), ...JABS, HURT][act] ?? seen(act, m.age) ?? going, act > 4 ? 30 : act ? 13 : 20, dt); if (!act || act === 3 || act > 4 && m.pos.y < 0.1) g.ground(1)
        g.group.scale.setScalar(m.act === 4 ? max(0.02, smooth(m.pos.distanceTo(self.book.at), 0.05, 2.6)) : 1)
      })
    },
    /** Somebody hit us. from: where they stand; hard: off our feet. */
    struck(from, hard) {
      if (part !== 'walk') return
      V.copy(me.pos).sub(from).setY(0).normalize(); if (!V.lengthSq()) V.set(0, 0, 1)
      const k = hard ? 13 : 6; me.vx = V.x * k; me.vz = V.z * k; me.vy = hard ? 8.5 : 3.2; me.y = max(me.y, 0.01); me.jumps = 2; me.blow = 0; me.sore = hard ? 1 : 0.35; if (hard) me.flip = 1e-3
      shake = hard ? 0.9 : 0.5; self.sound('hurt'); smoke(me.pos.x, me.pos.z, hard ? 24 : 8, hard ? 4 : 2, 0.7)
    },
    /** Our blow has landed on somebody at pos. */
    landed(pos, hard) { self.sound('hit'); shake = hard ? 0.5 : 0.28; for (let i = 0; i < (hard ? 16 : 7); i++) smoke(pos.x, pos.z, 1, 3, 0.5) },
    punch() {}, aimed: () => null,   // set by the journey: a blow is on its way; whom we would hit
    /** We are through: from here on we fly in this world. */
    arrive() { if (part !== 'empty') return; part = 'air'; t = 0; burst = 1; hero.group.visible = true },
    /** The camera comes after us. */
    take(pose, v, long = 0.85) { carry.take(pose, v, camera, long) },
    lens: null,   // where the camera is, while it is not behind us
    /** Whether something stands there, for who flies through: the one who reads, on the chair. */
    solid: (x, y, z) => y < 3.6 && hypot(x, z) < 2.4,
    /** We are here already, and stand at x, z. */
    stand(x, z, turn) { const far = max(0.01, hypot(x, z)), k = max(1, 3.2 / far); part = 'walk'; t = 1; hero.group.visible = true; me.pos.set(x * k, 0, z * k); me.yaw = me.turn = turn; aim.set(me.pos.x, 1.6, me.pos.z); eye.copy(aim).add(V.set(sin(turn) * 4.4, 0.6, cos(turn) * 4.4)) },
    /** Who reads, as the open book sees them: we are in it. A small picture, only once we have left for good. */
    portrait(dt) {
      if (part !== 'read') { part = 'read'; hero.group.visible = false; me.pos.set(0, 0, 0); fu.uCrack.value = 0; sun.target.position.set(0, 0, 0); sun.position.set(-7, 14, 8); }
      self.rest(dt); reader.joints.head.getWorldPosition(V); V.y += 0.3; still.position.copy(book.position).sub(V).normalize().multiplyScalar(1.6).add(V); still.up.set(0, 1, 0); still.lookAt(V); still.rotateZ(0.1 * sin(time * 0.3)); book.visible = false; renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(shot); renderer.clear(); renderer.render(scene, still); renderer.setRenderTarget(null)
      return shot.texture
    },
    rest(dt) { time += dt; fu.uT.value = time; gu.uOpen.value = 1; self.dress(dt) },
    /** input: { x, y, run, dx, dy } */
    update(dt, input) {
      time += dt; t += dt; fu.uT.value = time; shake = max(0, shake - dt * 1.9)
      if (self.out) {   // on the way home: the journey moves us and the camera
        self.out(dt); eye.copy(camera.position); camera.near = 0.05; if (dt > 0) vel.copy(eye).sub(old).divideScalar(dt); old.copy(eye)
        fu.uMe.value.copy(hero.group.position); crew.update(dt, me, false); return self.dress(dt)
      }
      if (part === 'air') {
        // out of the sky: a roll round our own way, over, and down on one knee
        land.x = max(-5, min(5, land.x + input.x * 5 * dt))
        const k = min(1, t / AIR); bezier(k, p0, p1, p2, land, me.pos); bezier(min(1, k + 0.02), p0, p1, p2, land, V).sub(me.pos)
        const up = smooth(k, 0.52, 0.86), roll = smooth(k, 0, 0.62) * PI * 4
        me.turn = 0
        hero.group.position.copy(me.pos); hero.group.position.y -= 0.9 * (1 - k * k); hero.group.rotation.set(0, 0, 0)
        hero.body.rotation.set(-1.5 + 0.18 * sin(k * 3) + 1.5 * up, 0, -roll, 'ZXY')
        hero.pose(k > 0.6 ? FALL : { armL: [0.25, 0.08, 0, 0.5], armR: [0.25, 0.08, 0, 0.5], legL: [0, 0.03, 0, 0.12, -0.9], legR: [0.02, 0.03, 0, 0.1, -0.9], head: [-0.5, 0, 0] }, k > 0.6 ? 12 : 9, dt)
        if (k >= 1) { part = 'land'; t = 0; shake = 1; fu.uHit.value.copy(land); self.sound('land'); smoke(land.x, land.z, few ? 26 : 60, 6, 1.5); bit.forEach((b, i) => { const a = i * 2.4, r = 0.4 + Math.random() * 1.6; b.p.set(land.x + cos(a) * r, 0.05, land.z + sin(a) * r); b.v.set(cos(a) * (1 + Math.random() * 3.5), 3 + Math.random() * 6.5, sin(a) * (1 + Math.random() * 3.5)); b.s = 0.05 + Math.random() ** 2 * 0.26 }) }
      }
      if (part === 'land') {
        if (t > 1.05) { me.yaw -= input.dx; me.pitch = max(-1.15, min(0.6, me.pitch - input.dy)) }   // the camera comes down behind us first
        fu.uCrack.value = 1 - exp(-t * 16); hero.body.rotation.set(0, 0, 0)
        const rise = smooth(t, 1.05, 1.9)
        hero.pose(t < 1.05 ? { ...LAND, head: [t > 0.6 ? -0.5 : 0.25, -0.1, 0] } : IDLE(time), t < 1.05 ? 34 : 5.5, dt)
        hero.group.position.set(land.x, 0, land.z); hero.ground(1); me.pos.copy(hero.group.position); calm = rise
        if (t > 1.55 || t > 0.85 && (input.jump || hypot(input.x, input.y) > 0.3)) { part = 'walk'; t = 0; me.want = input.jump ? 0.15 : 0 }
      }
      if (part === 'walk' && self.duel?.on) { self.duel.update(dt, input); crew.update(dt, me, false) } else if (part === 'walk') {
        // free: we have weight and a swing of our own, on the ground and in the air
        me.yaw -= input.dx; me.pitch = max(-1.15, min(0.6, me.pitch - input.dy))
        const l = min(1, hypot(input.x, input.y)), way = Math.atan2(-input.x, -input.y) + me.yaw, most = l * (input.run ? 9.6 : 5.2), hold = me.air ? 2.6 : l > 0.05 ? 9 : 11
        me.vx = ease(me.vx, -sin(way) * most, hold, dt); me.vz = ease(me.vz, -cos(way) * most, hold, dt); me.fast = hypot(me.vx, me.vz); me.run = ease(me.run, smooth(me.fast, 2.4, 7), 9, dt)
        const turned = Math.atan2(sin(way - me.turn), cos(way - me.turn)), go = l > 0.05 ? turned * (1 - exp(-(me.air ? 6 : 13) * dt)) : 0
        me.turn += go; me.lean = ease(me.lean, max(-0.3, min(0.3, go / max(dt, 0.004) * 0.01 * me.fast)), 8, dt)
        me.want = input.jump ? 0.14 : me.want - dt; me.air = me.y > 0 || me.vy > 0 ? me.air + dt : 0
        if (me.want > 0 && (me.air < 0.1 && !me.jumps || me.jumps < 2)) { me.vy = me.jumps || me.air > 0.1 ? 8 : 8.6; if (me.jumps || me.air > 0.1) { me.jumps = 2; me.flip = 1e-3 } else me.jumps = 1; me.want = 0; me.air = max(me.air, 1e-3); self.sound('off'); smoke(me.pos.x, me.pos.z, me.y < 0.2 ? 8 : 0, 1.6, 0.5) }
        if (me.air) { me.vy -= (me.vy > 0 ? 20 : 27) * dt; me.y += me.vy * dt; if (me.y <= 0 && me.vy < 0) { me.bend = min(1, -me.vy / 11); if (me.vy < -5) { smoke(me.pos.x, me.pos.z, 14, 2.6, 0.6); self.sound('step') } me.y = me.vy = me.jumps = me.air = me.flip = 0 } }
        me.blow -= dt; me.sore -= dt
        if (input.hit && me.blow < 0.08 && me.sore <= 0) { me.blow = 0.32; me.side ^= 1; me.told = false; const o = self.aimed(me.pos, me.yaw); me.turn = o ? Math.atan2(me.pos.x - o.pos.x, me.pos.z - o.pos.z) : me.yaw; self.sound('swing') }
        if (me.blow > 0 && me.blow < 0.22 && !me.told) { me.told = true; if (crew.hit(me.pos, me.turn)) shake = max(shake, 0.35); self.punch() }
        me.pos.x += me.vx * dt; me.pos.z += me.vz * dt; me.bend = ease(me.bend, 0, 7, dt); if (me.flip && (me.flip += dt * 1.9) >= 1) me.flip = 0
        const far = hypot(me.pos.x, me.pos.z); if (far > 60) { me.pos.x *= 60 / far; me.pos.z *= 60 / far } if (far < 1.5) { me.pos.x *= 1.5 / far; me.pos.z *= 1.5 / far } crew.update(dt, me, !self.leaving)
        if (!me.air) me.phase += me.fast * dt / strideOf(me.run)
        const amount = smooth(me.fast, 0.1, 1.9), going = stride(me.phase, amount, me.run), still = IDLE(time), mixed = {}, b = me.bend
        for (const j in going) mixed[j] = going[j].map((v, i) => v + (still[j]?.[i] ?? 0) * (1 - amount))
        mixed.hips = [0, still.hips[1] * (1 - amount), 0]; mixed.turn = [going.turn[0], going.turn[1], going.turn[2] - me.lean]
        for (const S of ['legL', 'legR']) { mixed[S][0] += 0.75 * b; mixed[S][3] += 1.35 * b; mixed[S][4] += 0.6 * b } mixed.spine[0] += 0.35 * b
        hero.pose(me.sore > 0 && !me.flip ? HURT : me.blow > 0 ? JABS[me.side] : me.flip ? TUCK : me.air ? me.vy > 1 ? JUMP : DROP : mixed, me.blow > 0 || me.sore > 0 ? 32 : me.air ? 13 : t < 0.4 ? 8 : 24, dt)
        hero.group.position.set(me.pos.x, 0, me.pos.z); hero.group.rotation.set(0, me.turn, 0); hero.body.rotation.set(-smooth(me.flip, 0, 1) * PI * 2, 0, me.air ? -me.lean : 0)
        if (me.air) hero.group.position.y = me.y; else { hero.ground(1); hero.group.position.y = Math.abs(sin(me.phase * PI * 2)) * 0.08 * me.run * amount }
        const step = Math.floor(me.phase * 2); if (step !== lastStep && amount > 0.5 && !me.air) { lastStep = step; self.sound('step'); if (me.run > 0.5) smoke(me.pos.x, me.pos.z, 2, 0.7, 0.35) }
        if (t > 0.3 && far < REACH) { part = 'pull'; t = 0; dir.set(-me.pos.x, 0, -me.pos.z).normalize(); from.copy(me.pos).setY(me.y); me.flip = 0; self.sound('wind') }
      }
      if (part === 'pull') {
        // the book stays in the hands and lies open. It draws everything in: the pages, then us, long and thin and ever smaller
        const b = self.book, n = V.copy(b.way).negate(), g = min(1, max(0, t - IN) / (GONE - IN)), slide = smooth(t, 0.1, IN), lift = smooth(g, 0, 0.3)
        q0.copy(from).addScaledVector(dir, 0.55 * slide).setY(from.y * (1 - slide) + 0.9)
        if (t < IN) { hero.pose(BRACE, 9, dt); me.turn += Math.atan2(sin(Math.atan2(-dir.x, -dir.z) - me.turn), cos(Math.atan2(-dir.x, -dir.z) - me.turn)) * (1 - exp(-8 * dt)); hero.group.rotation.set(0, me.turn, 0); hero.body.rotation.set(0, 0, 0); hero.group.position.copy(q0).setY(q0.y - 0.9); hero.ground(1); me.pos.copy(q0); if (Math.random() < 0.4) smoke(q0.x, q0.z, 1, 0.8, 0.4) } else {
          if (!me.off) { me.off = q0.clone(); shake = 0.7; smoke(q0.x, q0.z, few ? 12 : 26, 3.5, 0.9); self.sound('off') }
          const w = g ** 1.55, way = (k, out) => { bezier(k, me.off, P.copy(me.off).addScaledVector(UP, 1.1), W.copy(b.at).addScaledVector(n, 1.5), b.at, out); const a = k * 6, r = 0.4 * sin(min(1, k * 1.05) * PI) * (1 - k * 0.6); return out.addScaledVector(P.set(cos(a), 0, sin(a)), r) }
          way(w, q1); way(min(1, w + 0.03), q2); if (g < 0.97) head.copy(q2).sub(q1).normalize()
          const size = 1 + (0.125 - 1) * smooth(g, 0.4, 0.98); Q.setFromAxisAngle(UP, me.turn).slerp(stand.setFromUnitVectors(UP, head), lift); hero.group.quaternion.copy(Q); hero.group.scale.setScalar(size); hero.group.position.copy(q1).sub(P.set(0, 0.9 * size, 0).applyQuaternion(Q)); me.pos.copy(q1)
          hero.body.rotation.set(0, g * g * 5, 0); hero.pose(PULLED(time), 8, dt)
          hero.u.uPull.value = 0.16 * smooth(g, 0.3, 0.8); hero.u.uWay.value.copy(head).negate(); hero.u.uFrom.value.copy(q1).addScaledVector(head, 0.95 * size); hero.u.uT.value = time
          hero.group.visible = g < 1
        }
      }
      fu.uMe.value.copy(hero.group.position); self.film(dt); self.dress(dt)
    },
    film(dt) {
      const c = cos(me.pitch)
      if (part === 'air') {
        // behind us all the way down, a little late, and above: we see where we will land
        const k = min(1, t / AIR), d = smooth(k, 0.3, 1), late = max(0, t - 0.2) / AIR; bezier(late + (k - late) * d, p0, p1, p2, land, eye); V.copy(DOOR.way).multiplyScalar(-4.4); eye.add(V.lerp(P.set(0.62, 3.3, 5.6), d))
        aim.copy(me.pos).addScaledVector(DOOR.way, 5 * (1 - d)); aim.x += 0.3 * d; aim.y += 0.2 + d * 0.7
        camera.fov = 72 - 14 * d
      } else if (part === 'pull') {
        // after us, up and over and down into the page: one move, level, no roll. The lens may come very near: the book is small
        const b = self.book, k = smooth(t, 0, 1), f = min(1.2, max(0, t - 0.45) / 2.65), w = f * f * (2.6 - 1.6 * f), late = smooth(t, 0.95, 2.3); camera.near = t > 1.2 ? 0.006 : 0.05
        self.dive ??= eye.clone(); P.copy(self.dive).addScaledVector(UP, 1.3).addScaledVector(dir, 0.8); W.copy(b.at).addScaledVector(b.way, -2.4); q2.copy(b.at).addScaledVector(b.way, 0.12)
        if (w < 1) bezier(w, self.dive, P, W, q2, eye); else eye.addScaledVector(b.way, dt * 1.5)
        P.copy(me.pos).setY(max(0.9, me.pos.y)).lerp(W.copy(b.at).addScaledVector(b.way, 1.2), late); aim.lerp(P, 1 - exp(-(5 + 60 * late) * dt))
        camera.fov = ease(camera.fov, 54 + 9 * k, 2.5, dt)
      } else if (part === 'walk' && self.duel?.on) { camera.near = 0.05; self.duel.film(eye, aim, camera, dt) }
      else {
        camera.near = 0.05; const high = part === 'land' ? 1 - smooth(t, 0.35, 1.7) : 0, near = smooth(hypot(me.pos.x, me.pos.z), 9, 4.5)
        aim.set(ease(aim.x, me.pos.x + cos(me.yaw) * 0.62, 7 + 7 * shown, dt), ease(aim.y, 1.62 - 0.5 * high + me.y * 0.75, me.air ? 9 : 5, dt), ease(aim.z, me.pos.z - sin(me.yaw) * 0.62, 14, dt))
        const far = (4.4 - 0.7 * near + 0.5 * me.run); P.set(aim.x + sin(me.yaw) * c * far, max(0.22, aim.y - sin(me.pitch) * far + 1.3 * high), aim.z + cos(me.yaw) * c * far)
        shown = part === 'land' ? 0 : ease(shown, 1, 3, dt); eye.lerp(P, 1 - exp(-(4.5 + 52 * shown) * dt))
        camera.fov = ease(camera.fov, 54 + 12 * me.run, 5, dt)
      }
      camera.position.copy(eye).add(P.set(sin(time * 61), sin(time * 73 + 1), sin(time * 57 + 2)).multiplyScalar(shake * shake * 0.16)); if (part === 'pull') camera.position.add(P.set(sin(time * 43), sin(time * 37 + 1), 0).multiplyScalar(0.02 * smooth(t, 0.2, 1) * (1 - smooth(t, 1.4, 2.2))))
      camera.up.set(0, 1, 0); if (part === 'pull') camera.up.lerp(self.book.up, smooth(t, 0.8, 2.6)).normalize(); camera.lookAt(aim)
      carry.apply(camera, dt)
      if (dt > 0) vel.copy(camera.position).sub(old).divideScalar(dt); old.copy(camera.position)
      look.blur = part === 'air' ? 0.07 * (1 - smooth(t, 0.9, AIR)) : part === 'pull' ? 0.05 * smooth(t, 1.1, 2) * (1 - smooth(t, 2.5, 3)) : 0; look.shift = 0; look.bloom = 0
      sun.target.position.set(me.pos.x * 0.7, 0, me.pos.y > -9 ? me.pos.z * 0.7 : 0); sun.position.copy(sun.target.position).add(P.set(-7, 14, 8))
    },
    /** What lives here by itself: who reads, the leaves, the pages on the air, dust. */
    dress(dt) {
      burst = ease(burst, 0, 2.6, dt); gu.uOpen.value = 1 + 0.45 * burst * cos((1 - burst) * 9)   // the way we came stays open; it swells and trembles when it throws us out
      const pull = part === 'pull' ? t : 0, b = self.book
      if (part !== 'walk') crew.update(dt, me, false)
      const sit = SIT(time), up = crew.greet; if (up > 0.01) sit.head = [sit.head[0] * (1 - up) - 0.12 * up, sit.head[1] * (1 - up) + up * max(-1, min(1, Math.atan2(me.pos.x, me.pos.z))), 0.08 * up * sin(time * 2.2)]
      reader.pose(sit, time < 0.1 ? Infinity : 5, dt)
      reader.hand('L', V); reader.hand('R', P); book.position.copy(V).add(P).multiplyScalar(0.5).add(W.set(0, 0.07, 0.1)); book.quaternion.copy(LAP)
      b.way.set(0, -1, 0).applyQuaternion(book.quaternion); b.at.set(PANEL.x, 0.037, PANEL.z).applyQuaternion(book.quaternion).add(book.position); b.up.set(0, 0, -1).addScaledVector(b.way, b.way.z).normalize(); du.uOpen.value = smooth(pull, 0.75, 1.6); door.visible = du.uOpen.value > 0
      if (pull && !b.on) { b.on = true; face(HALFS[1].p.geometry, OPENS) }
      // one leaf turns now and then, as one reads; once its ink runs, the page stays
      leaves.forEach((m, i) => {
        const o = m.userData; m.visible = !i && !(pull > 1.3); if (!m.visible) return
        if (!pull || o.k > 0.62) o.k += dt / 5; if (o.k > 1) { o.k -= 1; if (!pull) o.n = (o.n + 5) % 24; if (!pull) { face(m.geometry, o.n); face(HALFS[1].p.geometry, (o.n + 9) % 24) } }
        const a = PI * smooth(o.k, 0.62, 1), pos = m.geometry.attributes.position.array
        for (let j = 0; j < pos.length; j += 3) { const x = -o.flat[j], q = a - sin(a) * (x / 0.42) * 0.8; pos[j] = -cos(q) * x; pos[j + 1] = 0.03 + sin(q) * x }
        m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals()
      })
      lamp.intensity = 0.7; lamp.position.set(0, 0.4, 0).applyQuaternion(book.quaternion).add(book.position)
      for (let i = 0; i < LOOSE; i++) {   // pages on the air, far from us and from the lens
        const [p, q, r, s, v] = dice[i], o = drift(i, at[i])
        // the book draws them in too, the near ones first: a ring of them flies close round it, then one after the other they go into the page
        const e = pull ? min(1, max(0, pull - 0.1 - r * 0.7 - v * 0.2) / 1.55) : 0, ring = smooth(e, 0, 0.6), down = smooth(e, 0.55, 1)
        if (e) { const a = Math.atan2(o.z - b.at.z, o.x - b.at.x) + e * e * 7, far = (hypot(o.x - b.at.x, o.z - b.at.z) * (1 - ring) + (0.9 + s * 0.9) * ring) * (1 - down); o.set(b.at.x + cos(a) * far, b.at.y + ((o.y - b.at.y) * (1 - ring) + (0.5 + q * 1.3) * ring) * (1 - down), b.at.z + sin(a) * far) }
        E.set(time * (0.25 + q) * 0.6 + p * 9 + e * 7, time * (0.2 + s) * 0.6 + r * 9 + e * 9, time * 0.2 * v); const near = o.distanceTo(self.lens || eye); loose.setMatrixAt(i, M.compose(o, Q.setFromEuler(E), S.setScalar((1.72 - 1.1 * ring) * (1 - 0.92 * down) * (e >= 1 ? 0 : e ? smooth(near, 0.4, 1.3) : smooth(near, 2.5, 6)))))
      }
      loose.instanceMatrix.needsUpdate = true
      bit.forEach((b, i) => { if (b.s) { b.v.y -= 17 * dt; b.p.addScaledVector(b.v, dt); b.r += dt * 5; if (b.p.y < b.s * 0.5) { b.p.y = b.s * 0.5; b.v.multiplyScalar(0.3); b.v.y = Math.abs(b.v.y) > 0.6 ? Math.abs(b.v.y) : 0; b.r -= dt * 5 } } bits.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(E.set(b.r + i, b.r * 0.7 + i, 0)), S.setScalar(b.s || 0))) }); bits.instanceMatrix.needsUpdate = true
      puff.forEach((d, i) => { d.t += dt; const k = min(1, d.t / d.long); d.v.multiplyScalar(exp(-3.2 * dt)); d.p.addScaledVector(d.v, dt); M.makeScale(d.s * (0.6 + k * 1.6), 1, 0.42 * (1 - k) * smooth(k, 0, 0.08)).setPosition(d.p); dust.setMatrixAt(i, M) }); dust.instanceMatrix.needsUpdate = true
    },
    dispose() { trash.forEach(o => o.dispose()); hero.dispose(); guests.forEach(g => g.dispose()); reader.dispose(); sun.shadow.map?.dispose() },
  }
  return self
}
