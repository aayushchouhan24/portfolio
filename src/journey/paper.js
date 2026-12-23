// Inside the book: a white tunnel of paper that fills with pages. Its ink climbs over us like a living thing, tightens, and what is left is a stick fighter. At its end hangs the manga world.
import * as THREE from 'three'
import { AAYUSH } from '../world/looks.js'
import { createHero } from './hero.js'
import { createFighters, createGear, createScarf, inked } from './ink.js'
import { SHEET } from './pages.js'
import { createCarry, createLook, ease, glass, smooth } from './stage.js'

const LONG = 50, R = 4.4, TURN = [11, 29]   // TURN: where the ink takes us
const { sin, cos, max, min, PI } = Math
export function createPaper(stage, few, map) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, 0.05, 420), look = createLook({ ink: 1, clear: new THREE.Color(1, 1, 1) }), trash = [], keep = o => (trash.push(o), o)
  const u = { uMap: { value: map }, uT: { value: 0 } }, fade = { value: 0 }
  const tube = new THREE.Mesh(keep(new THREE.CylinderGeometry(R, R, LONG + 1, 96, 1, true).rotateX(PI / 2).translate(0, 0, -LONG / 2)), keep(inked({ side: THREE.DoubleSide, shade: 0, uniforms: u, body: `
    float z = -vAt.z, ang = atan(vAt.y, vAt.x) / 6.28318, turn = ang + z * 0.0045; vec2 g = vec2(turn * 8.0, z / 4.9), id = vec2(mod(floor(g.x), 8.0), floor(g.y)), f = fract(g), gx = vec2(dFdx(z), dFdy(z)) / 4.9;
    float h = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5), k = floor(fract(h * 57.3) * ${SHEET.across * SHEET.down}.0), on = step(h, smoothstep(3.0, 15.0, z) * 0.85), rim = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    vec2 at = (vec2(mod(k, ${SHEET.across}.0), ${SHEET.down - 1}.0 - floor(k / ${SHEET.across}.0)) + 0.02 + f * 0.96) / vec2(${SHEET.across}.0, ${SHEET.down}.0);
    float pic = textureLod(uMap, at, clamp(log2(max(length(gx) * 480.0, 1.0)), 0.0, 5.0)).r;
    if (on > 0.5) t = rim < 0.035 ? 1.0 : rim < 0.052 ? 0.04 : mix(1.0, pic, 0.92);
    float lane = floor(turn * 210.0), ray = fract(sin(lane * 91.7) * 4375.5); if (ray > 0.8) t = min(t, mix(1.0, 0.05, step(0.62, fract(z * 0.022 + ray * 9.0 + uT * 1.3))));` })))
  const pane = new THREE.Mesh(keep(new THREE.CircleGeometry(R + 0.1, 64)), keep(glass(stage, { uniforms: { uFade: fade }, head: 'uniform float uFade;', fragment: 'c = mix(vec3(0.985, 0.98, 0.965), c, uFade);' })))
  pane.position.z = -LONG
  const hero = createHero(), fighters = keep(createFighters(1)), scarf = keep(createScarf()), gear = keep(createGear(1)), stick = { pos: new THREE.Vector3(), turn: 0, tone: 0.03, thick: 1, from: Array.from({ length: 15 }, () => new THREE.Vector3()), own: 0 }
  scene.add(tube, pane, hero.group, ...fighters.meshes, scarf.mesh, gear.mesh, new THREE.HemisphereLight('#ffffff', '#c9cbe0', 3))
  // strands of the ink: the first come off the pages and take hold of us, the others whip out of us and back in
  const THREADS = 40, SEG = 22, ta = [], ti = [], tu = { uT: u.uT, uOn: { value: 0 }, uGrab: { value: 0 }, uP: { value: stick.from } }
  for (let i = 0; i < THREADS; i++) for (let j = 0; j <= SEG; j++) for (const side of [-1, 1]) { ta.push(j / SEG, side, i); if (j < SEG && side < 0) { const a = (i * (SEG + 1) + j) * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  const threads = new THREE.Mesh(keep(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(ta, 3)).setIndex(ti)), keep(new THREE.ShaderMaterial({ uniforms: tu, side: THREE.DoubleSide,
    vertexShader: `uniform float uT, uOn, uGrab; uniform vec3 uP[15]; varying float vSide; float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
      vec3 at(float k, float i) {
        float r = h(i + 1.0), a = r * 6.28318 + uT * (0.7 + r); vec3 to = uP[int(mod(i * 7.0 + 5.0, 15.0))], from = uP[int(mod(i * 4.0 + 2.0, 15.0))], out_ = vec3(cos(a), sin(a), 0.7 * sin(a * 1.7 + i));
        if (i < 12.0) { float b = i * 0.5236 + r; from = vec3(cos(b) * ${(R - 0.05).toFixed(2)}, sin(b) * ${(R - 0.05).toFixed(2)}, uP[0].z - 1.0 - 3.5 * r); out_ = vec3(-sin(b), cos(b), -0.6); }
        return mix(from, to, k) + out_ * sin(k * 3.1416) * (i < 12.0 ? 0.5 : 0.22 + 0.5 * h(i + 4.0)) + vec3(sin(k * 9.0 + uT * 7.0 + i), cos(k * 8.0 - uT * 6.0 + i), 0.0) * 0.05 * sin(k * 3.1416); }
      void main() { vSide = position.y; float i = position.z, k = position.x, beat = fract(uT * (0.8 + 0.5 * h(i + 3.0)) + h(i)), grown = i < 12.0 ? uGrab * 1.3 - 0.3 * h(i + 6.0) : uOn * sin(beat * 3.1416) * 1.25;
        float w = step(k, grown) * (i < 12.0 ? (0.06 + 0.06 * abs(k - 0.5)) * (0.5 + h(i + 8.0)) * smoothstep(0.0, 0.2, uGrab) * uOn : 0.075 * (0.4 + h(i + 8.0)) * (1.0 - 0.75 * k / max(grown, 0.05)) * uOn);
        vec4 p = modelViewMatrix * vec4(at(k, i), 1.0), q = modelViewMatrix * vec4(at(k + 0.01, i), 1.0); p.xyz += normalize(cross(q.xyz - p.xyz, p.xyz)) * position.y * max(0.0, w); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'varying float vSide; void main() { gl_FragColor = vec4(vec3(abs(vSide) > 0.62 ? 0.95 : 0.03), 0.0); }' })))
  threads.frustumCulled = false; scene.add(threads)
  const carry = createCarry(), V = new THREE.Vector3(), old = new THREE.Vector3(), vel = new THREE.Vector3(), off = { x: 0, y: 0, vx: 0, vy: 0 }
  let s = 0, t = 0, fast = 0, going = false, dress = AAYUSH
  const self = {
    scene, camera, look, vel, LONG, sound: () => {},
    MOUTH: { at: new THREE.Vector3(), way: new THREE.Vector3(0, 0, -1), up: new THREE.Vector3(0, 1, 0) }, END: { at: new THREE.Vector3(0, 0, -LONG), way: new THREE.Vector3(0, 0, -1), up: new THREE.Vector3(0, 1, 0) },
    reset() { going = false; s = fast = 0; off.x = off.y = off.vx = off.vy = 0; hero.u.uThin.value = 0; stick.own = 0 },
    wear(l) { dress = l; hero.wear(l); scarf.dye(l.mark) },
    get s() { return s }, get out() { return s >= LONG },
    /** was: who went in; the pose goes on. */
    start(was) { for (const j in hero.now) was.now[j].forEach((v, i) => { hero.now[j][i] = v }); going = true; s = 0; fast = 13 },
    take(pose, v) { carry.take(pose, v, camera, 1.1) },
    update(dt, input) {
      t += dt; u.uT.value = t
      fast = ease(fast, s < TURN[0] - 3 ? 15 : s < TURN[1] ? 7.2 : s < LONG - 12 ? 18 : 10, s < TURN[1] ? 5 : 3, dt); if (going) { if (s < TURN[0] - 2.5 && s + fast * dt >= TURN[0] - 2.5) self.sound(); s += fast * dt }
      const free = smooth(s, 3, 9) * (1 - smooth(s, LONG - 14, LONG - 3)); off.vx = ease(off.vx, (input?.x || 0) * 6 * free, 6, dt); off.vy = ease(off.vy, -(input?.y || 0) * 6 * free, 6, dt)
      off.x = max(-2.3, min(2.3, off.x + (off.vx + (input?.dx || 0) * 9 * free) * dt)) * Math.exp(-dt * 5 * smooth(s, LONG - 14, LONG)); off.y = max(-2, min(2, off.y + off.vy * dt)) * Math.exp(-dt * 5 * smooth(s, LONG - 14, LONG))
      const thin = max(0, min(1, (s - TURN[0]) / (TURN[1] - TURN[0]))), up = smooth(s, LONG - 13, LONG - 3), wonder = smooth(s, TURN[0] - 4, TURN[0] + 3) * (1 - smooth(s, TURN[1] - 3, TURN[1] + 5)), mid = V.set(off.x, off.y + sin(t * 2.3) * 0.12, -s), f = sin(t * 6) * 0.08, shown = going && s < LONG + 1
      // the one we were
      hero.group.visible = shown && thin < 1; hero.group.position.copy(mid).setY(mid.y - 0.9); hero.body.rotation.set(-1.42 + 0.9 * wonder + off.vy * 0.05, wonder * 0.5 * sin((s - TURN[0]) * 0.16), -off.vx * 0.09 - (1 - smooth(s, 0, 9)) * 5, 'ZXY')
      hero.pose({ armL: [2.5 - f - wonder * 1.35, 0.32 + wonder * 0.75, 0, 0.25 + wonder * 0.5], armR: [2.6 + f - wonder * 1.2, 0.34 + wonder * 0.75, 0, 0.25 + wonder * 0.6], spine: [-0.1 - wonder * 0.2, 0, 0], legL: [-0.12 + f * 1.6 + wonder * 0.35, 0.08 + wonder * 0.12, 0, 0.2 + wonder * 0.5, -0.9], legR: [0.08 - f * 1.6 - wonder * 0.2, 0.1 + wonder * 0.12, 0, 0.45 + wonder * 0.4, -0.9], head: [-0.75 + wonder * 0.4, 0, 0] }, s < 9 ? 5 : 9, dt); hero.u.uT.value = t; hero.u.uThin.value = thin
      // the one we become: the same bones in the same pose, first inside the body, then with a will of its own
      fighters.begin(); gear.begin(); scarf.mesh.visible = false
      if (shown) hero.points(stick.from)
      if (shown && thin > 0.5) {
        stick.own = smooth(s, TURN[1], TURN[1] + 9)
        fighters.pose(stick, up > 0.5 ? 'up' : 'dash', 8, dt); stick.now.flip = 0.45 * (1 - up); stick.now.roll = -off.vx * 0.06; stick.pos.copy(mid).setY(mid.y - 0.95)
        const neck = fighters.draw(stick); if (thin > 0.85) { scarf.mesh.visible = true; scarf.update(neck, dt, t); gear.draw(stick, dress) }
      }
      fighters.end(); gear.end()
      // the camera hangs behind us all the way, and nothing else changes: only we do
      camera.position.set(off.x * 0.8, off.y * 0.8 + 0.95, -s + 4.4); camera.up.set(0, 1, 0); camera.lookAt(off.x * 0.9, off.y * 0.9 + 0.1, -s - 7); camera.rotateZ(-off.vx * 0.015 + sin(t * 0.9) * 0.03); camera.fov = 66 + 10 * smooth(fast, 14, 21)
      carry.apply(camera, dt); if (dt > 0) vel.copy(camera.position).sub(old).divideScalar(dt); old.copy(camera.position)
      look.lines = 0.6 * smooth(fast, 15, 19); tu.uGrab.value = smooth(s, TURN[0] - 3.5, TURN[0] + 1.5); tu.uOn.value = smooth(s, TURN[0] - 4, TURN[0] - 1) * (1 - smooth(s, TURN[1] - 6, TURN[1] - 1)); threads.visible = shown && tu.uOn.value > 0; fade.value = smooth(s, LONG - 28, LONG - 14)
    },
    dispose() { trash.forEach(o => o.dispose()); hero.dispose() },
  }
  return self
}
