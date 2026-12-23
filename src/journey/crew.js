// What there is to do in the white world: the crew on wanted posters and in panels of a manga, loose on the air like all the pages there, letters to knock over, a ball of paper with a goal, and what is hidden.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ease, smooth } from './stage.js'

const { sin, cos, PI, min, max, exp, hypot, atan2, abs, random } = Math, CDN = 'https://ik.imagekit.io/technoaayush/portfolio/world/'
const NAMES = ['Aayush', 'Mom', 'Papa', 'Nandini Didi', 'Muskan Didi', 'Harsh Bhiya', 'Harsh Patel Bhiya', 'Adarsh Bhiya', 'Akarsh Bhiya', 'Dhanesh Bhiya', 'Harshit Bhiya', 'Ankur', 'Sarthack Bhiya'], WORD = 'AAYUSH', SECRETS = 5
const SHEETS = 18, WIDE = 0.8, HIGH = 1.112, GOAL = { x: -13.5, z: 2.5, w: 3.4, h: 2.1 }, HAT = new THREE.Vector3(3, 0, -31), REACH = 2.9
const turnTo = (a, b) => atan2(sin(b - a), cos(b - a))

/** hero: who we are; tell(text): a line on the screen; sound(name): see tones.js. */
export function createCrew({ scene, mat, keep, few, hero, tell, sound }) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), A = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), none = new THREE.Vector3(0, 0, 0)
  const loader = new THREE.ImageLoader(); loader.setCrossOrigin('anonymous')
  // ---- the crew: the first are one person each, in the order of NAMES, the others show several
  const map = keep(new THREE.Texture()); Object.assign(map, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
  loader.load(`${CDN}sheets.webp?tr=${few ? 'w-1200,q-70' : 'orig-true'}`, image => { map.image = image; map.needsUpdate = true; mesh.visible = true }, undefined, () => {})   // no picture, no pages
  const g = keep(new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(WIDE, HIGH, 5, 7))), bend = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS), 1), m = mat({ map, side: THREE.DoubleSide, roughness: 0.85 }), mesh = keep(new THREE.InstancedMesh(g, m, SHEETS))
  g.setAttribute('aPage', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHEETS }, (_, i) => i), 1)); g.setAttribute('aBend', bend)
  m.onBeforeCompile = s => {
    s.vertexShader = `attribute float aPage, aBend; varying float vMid;\n${s.vertexShader}`.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMid = (mod(aPage, 6.0) + 0.5) / 6.0; vMapUv = vec2(mod(aPage, 6.0) + 0.004 + uv.x * 0.992, 2.0 - floor(aPage / 6.0) + 0.003 + uv.y * 0.994) / vec2(6.0, 3.0);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += (1.0 - uv.y) * (1.0 - uv.y) * aBend + (uv.x - 0.5) * (uv.x - 0.5) * 0.2;')
    s.fragmentShader = `varying float vMid;\n${s.fragmentShader}`.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, gl_FrontFacing ? vMapUv : vec2(2.0 * vMid - vMapUv.x, vMapUv.y));')   // one reads it from both sides
  }
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh)
  const posters = Array.from({ length: SHEETS }, (_, i) => { const r = k => (sin((i + 1) * k) * 43758.5 % 1 + 1) % 1; return { name: NAMES[i], a: i * 2.4 + r(3.1), far: 5 + (i * 7 % SHEETS) / SHEETS * 9.5, high: 1.9 + r(12.9) * 3.4, pace: (0.03 + r(78.2) * 0.04) * (i % 2 ? 1 : -1), x: 0, y: 3, z: 0, age: r(37.7) * 60, spin: 0, turn: 0, bend: 0, k: 0, found: false } })

  // ---- letters and a ball. A thing has a middle, a speed and a turn of its own
  const cube = keep(new RoundedBoxGeometry(0.84, 0.84, 0.84, 3, 0.06)), things = [], faces = {}
  const face = c => faces[c] ??= (() => { const e = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = e.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#111118'; g.font = '900 96px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 64, 70); g.lineWidth = 7; g.strokeRect(9, 9, 110, 110); const t = keep(new THREE.CanvasTexture(e)); t.colorSpace = THREE.SRGBColorSpace; return mat({ map: t, roughness: 0.6 }) })()
  const thing = (mesh, r, home, more) => { mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); const o = { mesh, r, home, p: home.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), q: mesh.quaternion, still: true, ...more }; things.push(o); return o }
  const letters = [...WORD].map((c, i) => thing(new THREE.Mesh(cube, face(c)), 0.42, new THREE.Vector3(4.1 + i * 0.93, 0.42, 5.6 - i * 0.18), { box: true, hit: false }))
  const lump = new THREE.IcosahedronGeometry(0.36, 3); { const p = lump.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + 0.09 * sin(V.x * 23 + V.y * 9) * cos(V.z * 21 - V.y * 14); p.setXYZ(i, V.x * k, V.y * k, V.z * k) } lump.computeVertexNormals() }
  const ball = thing(new THREE.Mesh(keep(lump), mat({ color: '#fffaf0', roughness: 1, flatShading: true })), 0.36, new THREE.Vector3(-4.6, 0.36, 6.4), {})
  const post = mat({ color: '#c8102e', roughness: 0.5 }), rod = (long, x, y, z, turn) => { const o = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.06, 0.06, long, 12)), post); o.position.set(x, y, z); if (turn) o.rotation.x = PI / 2; o.castShadow = true; scene.add(o) }
  rod(GOAL.h, GOAL.x, GOAL.h / 2, GOAL.z - GOAL.w / 2); rod(GOAL.h, GOAL.x, GOAL.h / 2, GOAL.z + GOAL.w / 2); rod(GOAL.w + 0.12, GOAL.x, GOAL.h, GOAL.z, true)

  // ---- a straw hat, a long way out
  const straw = mat({ color: '#e2bd62', roughness: 0.95 }), hat = new THREE.Group(), round = (r, R, h, y, m) => { const o = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, R, h, 24)), m); o.position.y = y; o.castShadow = true; hat.add(o) }
  round(8.6, 8.9, 0.7, 0, straw); round(4.3, 5.5, 4, 2.2, straw); round(5.35, 5.65, 1.3, 1, post)
  const lay = () => { scene.add(hat); hat.position.copy(HAT).y = 0.05; hat.rotation.set(0.12, 0.6, 0); hat.scale.setScalar(0.06) }

  // ---- ink on the floor
  const INKS = few ? 24 : 60, blot = (() => { const e = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = e.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.fill(); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 24 + (i * 37 % 34); g.beginPath(); g.arc(64 + cos(a) * r, 64 + sin(a) * r, 2 + (i * 13 % 9) * (1 - r / 80), 0, 7); g.fill() } return keep(new THREE.CanvasTexture(e)) })()
  const inks = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2)), keep(new THREE.MeshBasicMaterial({ color: '#15151d', alphaMap: blot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), INKS)), ink = Array.from({ length: INKS }, () => ({ x: 0, z: 0, s: 0, a: 0, t: 1, long: 1 })); inks.frustumCulled = false; scene.add(inks)
  let next = 0, lastFoot = 0
  const spill = (x, z, s, long = 9) => Object.assign(ink[next++ % INKS], { x, z, s, a: random() * 6.283, t: 0, long })

  const secrets = new Set(); let time = 0, tall = 0, idle = 0, party = 0, worn = false, near = null
  try { for (const s of JSON.parse(localStorage.white || '[]')) secrets.add(s) } catch {}   // no storage, or not ours
  function secret(name, text) {
    const first = !secrets.has(name); secrets.add(name)
    try { localStorage.white = JSON.stringify([...secrets]) } catch {}
    sound('page'); tell(first ? `${text} Secret ${secrets.size} of ${SECRETS}` : text)
  }
  const cheer = (x, z) => { for (let i = 0; i < 9; i++) spill(x + (random() - 0.5) * 5, z + (random() - 0.5) * 5, 0.4 + random() * 1.3) }

  const self = {
    /** 0 to 1: how much the one who reads looks up at us. */
    greet: 0,
    get near() { return near?.name },
    reset() {
      posters.forEach(p => { p.spin = p.turn = p.bend = p.k = 0; p.found = false }); ink.forEach(i => { i.t = i.long })
      things.forEach(o => { o.p.copy(o.home); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.q.identity(); o.still = true; o.hit = false }); idle = party = self.greet = 0; worn = false; near = null; lay()
    },
    /** Our blow. way: where we look. Returns whether it met something. */
    hit(pos, way) {
      const fx = -sin(way), fz = -cos(way), before = (x, z, far) => { const dx = x - pos.x, dz = z - pos.z, d = hypot(dx, dz); return d < far && (d < 0.8 || (dx * fx + dz * fz) / d > 0.35) }
      let met = false
      for (const o of things) if (before(o.p.x, o.p.z, 2.3) && abs(o.p.y - pos.y - 0.6) < 1.8) { met = true; o.still = false; o.v.set(fx * 11 + (random() - 0.5) * 2, 5 + random() * 2, fz * 11 + (random() - 0.5) * 2); o.w.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(18) }
      const p = posters.filter(p => before(p.x, p.z, REACH) && abs(p.y - tall - 1.3) < 1.7).sort((a, b) => hypot(a.x - pos.x, a.z - pos.z) - hypot(b.x - pos.x, b.z - pos.z))[0]
      if (p) {
        met = true; p.spin = 19; p.bend = 0.6; spill(p.x, p.z, 1.6); spill(p.x + fx * 1.2, p.z + fz * 1.2, 0.8)
        const fresh = !p.found; if (p.name) p.found = true; const n = posters.filter(p => p.found).length
        if (fresh && p.name && n === NAMES.length) { party = 1e-3; cheer(pos.x, pos.z); secret('crew', 'The whole crew is here!') } else if (fresh && p.name) tell(`${p.name} joins the crew. ${n} of ${NAMES.length}`)
      }
      if (met) sound('kapow')
      return met
    },
    /** me: see white.js. here: we walk about. */
    update(dt, me, here) {
      time += dt; tall = me.y; const { pos } = me, speed = here ? hypot(me.vx, me.vz) : 0
      near = null; let best = REACH
      posters.forEach((p, i) => {
        // each on a way of its own round the one who reads, turning over as paper does. One we come near waits for us, comes down and shows its face
        p.age += dt * (1 - p.k); const a = p.a + p.age * p.pace, X = cos(a) * p.far, Z = sin(a) * p.far, d = hypot(pos.x - X, pos.z - Z), want = here ? 1 - smooth(d, 2.6, 5.2) : 0
        p.k = ease(p.k, want, 2.6, dt); p.x = X; p.z = Z; p.y = p.high + sin(p.age * 0.5 + i) * 0.7; p.y += (1.6 + min(me.y, 1.2) - p.y) * p.k
        if (here && p.name && d < best) { best = d; near = p }
        if (here && d < 1.4 && speed > 1) p.bend = ease(p.bend, 0.45, 9, dt)
        p.turn += p.spin * dt; p.spin *= exp(-1.6 * dt); if (abs(p.spin) < 2.2) { p.spin = 0; p.turn += turnTo(p.turn, 0) * (1 - exp(-4 * dt)) }   // comes to rest with its face to us
        p.bend = ease(p.bend, sin(time * 1.3 + i) * 0.08, 2.6, dt); bend.array[i] = p.bend
        A.set(p.x, p.y, p.z); Q.setFromEuler(E.set(0.55 * sin(p.age * 0.7 + i), p.age * (0.35 + 0.2 * (i % 3)) * (i % 2 ? 1 : -1), 0.45 * sin(p.age * 0.5 + i * 2)))
        Q.slerp(Q2.setFromEuler(E.set(0, atan2(pos.x + sin(me.yaw) * 3 - X, pos.z + cos(me.yaw) * 3 - Z), sin(time + i) * 0.04)), p.k)
        if (party > 0) { const k = min(1, party / 1.6) * min(1, max(0, 11 - party) / 1.6), s = k * k * (3 - 2 * k), b = i / SHEETS * 6.283 + time * 0.7; A.lerp(V.set(pos.x + sin(b) * 3.6, 2.3 + sin(b * 3 + time) * 0.4, pos.z + cos(b) * 3.6), s); Q.slerp(Q2.setFromEuler(E.set(0, b + PI, 0)), s) }
        mesh.setMatrixAt(i, M.compose(A, Q.multiply(Q2.setFromAxisAngle(UP, p.turn)), S.setScalar(1)))
      })
      if (party > 0 && (party += dt) > 11) party = 0
      mesh.instanceMatrix.needsUpdate = bend.needsUpdate = true

      for (const o of things) {
        if (here) { const dx = o.p.x - pos.x, dz = o.p.z - pos.z, d = hypot(dx, dz), reach = o.r + 0.38; if (d < reach && me.y < o.p.y + o.r) { const k = max(1.5, speed * 1.15) / max(d, 0.05); if (o.still || o.v.x * dx + o.v.z * dz < speed * d) { o.v.x = dx * k; o.v.z = dz * k; o.v.y = max(o.v.y, speed * 0.32); if (o.box) o.w.set(dz * k * 1.4, random() * 3, -dx * k * 1.4); if (o.still && speed > 1) sound('hit'); o.still = false } o.p.x = pos.x + dx / max(d, 0.05) * reach; o.p.z = pos.z + dz / max(d, 0.05) * reach } }
        if (o.still) { o.mesh.position.copy(o.p); continue }
        o.v.y -= 19 * dt; o.p.addScaledVector(o.v, dt)
        for (const q of things) if (q !== o) { V.copy(o.p).sub(q.p); const d = V.length(), r = (o.r + q.r) * 1.06; if (d < r && d > 1e-3) { V.divideScalar(d); o.p.addScaledVector(V, (r - d) * 0.5); q.p.addScaledVector(V, (d - r) * 0.5); const k = o.v.dot(V) - q.v.dot(V); if (k < 0) { o.v.addScaledVector(V, -k * 0.8); q.v.addScaledVector(V, k * 0.8); if (q.still && k < -0.5) q.w.set(-V.z, 0, V.x).multiplyScalar(-k * 2); q.still = false } } }
        const low = o.p.y <= o.r
        if (low) { o.p.y = o.r; if (o.v.y < -2.5) sound('soft'); o.v.y = o.v.y < -1.2 ? -o.v.y * (o.box ? 0.32 : 0.62) : 0; const k = exp(-(o.box ? 3.4 : 0.75) * dt); o.v.x *= k; o.v.z *= k }
        const far = hypot(o.p.x, o.p.z); if (far < 1.7) { o.p.x *= 1.7 / max(far, 0.1); o.p.z *= 1.7 / max(far, 0.1); o.v.x *= -0.6; o.v.z *= -0.6 }
        if (!o.box && low) o.w.set(o.v.z / o.r, 0, -o.v.x / o.r)
        const w = o.w.length(); if (w > 1e-3) o.q.premultiply(Q.setFromAxisAngle(V.copy(o.w).divideScalar(w), w * dt)).normalize()
        if (o.box) {
          if (low) { o.w.multiplyScalar(exp(-5 * dt)); if (w < 5) { let top = 0, side = UP; for (let i = 0; i < 3; i++) { V.setComponent((i + 1) % 3, 0).setComponent((i + 2) % 3, 0).setComponent(i, 1).applyQuaternion(o.q); if (abs(V.y) > abs(top)) { top = V.y; side = A.copy(V).multiplyScalar(Math.sign(V.y) || 1) } } o.q.premultiply(Q.identity().slerp(Q2.setFromUnitVectors(side, UP), 1 - exp(-12 * dt))).normalize() } }   // onto the nearest of its sides
          if (o.p.distanceTo(o.home) > 1) o.hit = true
        }
        if (low && o.v.lengthSq() < 0.004 && w < 0.05) { o.still = true; o.v.set(0, 0, 0) }
        if (o === ball) { if (o.p.x < GOAL.x && o.p.x > GOAL.x - 2 && abs(o.p.z - GOAL.z) < GOAL.w / 2 && o.p.y < GOAL.h && o.v.x < 0 && o.p.x - o.v.x * dt >= GOAL.x) { cheer(GOAL.x, GOAL.z); secret('goal', 'GOAL!'); self.back = 1.6 } if (far > 45) self.back = 0.01 }
        o.mesh.position.copy(o.p)
      }
      if (self.back > 0 && (self.back -= dt) <= 0) { ball.p.copy(ball.home).y = 3; ball.v.set(0, 0, 0); ball.still = false }
      // all letters lie about: they jump back into the word
      if (letters.every(o => o.hit && o.still)) { secret('word', 'You cannot break a name.'); letters.forEach((o, i) => { o.hit = false; o.wait = 0.5 + i * 0.14; o.from = o.p.clone(); o.at = 0; o.turn = o.q.clone() }) }
      for (const o of letters) if (o.from) { o.still = true; if ((o.wait -= dt) > 0) continue; o.at = min(1, o.at + dt * 1.5); const k = o.at * o.at * (3 - 2 * o.at); o.p.lerpVectors(o.from, o.home, k).y += sin(k * PI) * 2.6; o.q.copy(o.turn).slerp(Q.identity(), k); o.mesh.position.copy(o.p); if (o.at === 1) { o.from = null; sound('soft') } }

      if (!worn && here && hypot(pos.x - HAT.x, pos.z - HAT.z) < 1.3) { worn = true; hero.joints.head.add(hat); hat.position.set(0, 8.6, 0); hat.rotation.set(-0.08, 0, 0.05); hat.scale.setScalar(1); secret('hat', 'The hat is yours. Take care of it.') }
      // whoever stands still long enough is noticed
      idle = here && speed < 0.2 && !me.air && hypot(pos.x, pos.z) < 13 ? idle + dt : 0
      if (idle > 7 && idle - dt <= 7) secret('look', 'Aayush looks up: “Hey. You found time to stand still.”')
      self.greet = ease(self.greet, idle > 7 && idle < 13 ? 1 : 0, 3, dt)
      if (here && speed > 6 && !me.air && abs(me.phase - lastFoot) > 0.5) { lastFoot = me.phase; spill(pos.x + (random() - 0.5) * 0.3, pos.z + (random() - 0.5) * 0.3, 0.2 + random() * 0.2, 4) }
      ink.forEach((o, i) => { o.t = min(o.long, o.t + dt); const s = o.s * min(1, o.t * 9) * (1 - max(0, o.t / o.long - 0.6) / 0.4); inks.setMatrixAt(i, s > 1e-3 ? M.compose(V.set(o.x, 0.012 + i * 1e-4, o.z), Q.setFromAxisAngle(UP, o.a), S.setScalar(s)) : M.makeScale(0, 0, 0)) }); inks.instanceMatrix.needsUpdate = true
    },
  }
  self.reset(); self.update(0, { pos: none, vx: 0, vz: 0, y: 0, air: 0, phase: 0 }, false)
  return self
}
