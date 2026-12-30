// The great moments of a story, filmed: who is looked at, from where, for how long. What is seen in them comes from shows.js, vfx.js and magic.js at the word of world/finale.js; both keep the same clock, which starts with the first word that is spoken.
import * as THREE from 'three'
import { along, flees, slither } from './shows.js'

const { sin, cos, min, max, hypot } = Math, { on, soft } = along, V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** who(name): somebody of that name near by, as they are drawn just now. Each scene: { long, shots: [[until, (t, k) => ({ eye, at, lens, roll })]], storm(t): how dark the sky is, shake(t), flash(t): how white all is }. k: how far this shot has gone, 0 to 1. */
const SCENES = who => {
  /** A close look at somebody: far before them, side to their left, high over their feet (1 is the top of the head); down: how much lower we look than at the eyes. */
  const face = (name, far, side, high, lens, { down = 0, roll = 0 } = {}) => { const m = who(name); if (!m) return null; const f = [-sin(m.yaw), -cos(m.yaw)], tall = m.tall, at_ = s => V(m.pos.x + f[0] * far - f[1] * s, m.pos.y + tall * high, m.pos.z + f[1] * far + f[0] * s); return { eye: at_(side), other: at_(-side), at: V(m.pos.x, m.pos.y + tall * (0.86 - down), m.pos.z), lens, roll } }
  const from = (x, y, z, X, Y, Z, lens, roll = 0) => ({ eye: V(x, y, z), at: V(X, Y, Z), lens, roll })
  return {
    /** He has been waiting for us; two who once were friends see each other again. */
    meet: () => ({ long: 11.6, shake: () => 0.1, shots: [
      [4.1, (t, k) => face('orochimaru', mix(7.5, 2.5, soft(k)), mix(2.6, 0.7, soft(k)), mix(0.3, 0.8, soft(k)), mix(52, 38, k), { roll: mix(0.07, 0, k) })],
      [8.9, (t, k) => face('naruto', mix(3.4, 1.9, soft(k)), mix(-1.5, -0.5, k), mix(0.55, 0.82, k), mix(46, 37, k), { down: mix(0.12, 0, k) })],
      [11.6, (t, k) => face('sasuke', mix(2.3, 1.9, k), mix(1.9, 1.1, k), 0.84, mix(38, 34, k))]] }),
    /** Our clones around one foe: no film, only a better place to see it from. way: where we stand, seen from it. */
    barrage: (x, y, z, way, half, tall) => { const r = 5.6 + half * 2, h = min(tall, 5); return { action: true, long: 2.35, shake: t => 0.12 + 0.3 * on(t, 0.4, 1) + 1.1 * on(t, 1.28, 1.32) * (1 - on(t, 1.35, 2.1)), shots: [
      [1.22, (t, k) => { const a = way + 1.2 - t * 0.75, q = mix(r + 1.4, r, soft(k)); return from(x + cos(a) * q, y + mix(3.2, 2.1, k), z + sin(a) * q, x, y + h * 0.5, z, 58, -0.06) }],
      [2.35, (t, k) => { const a = way - 0.55 + k * 0.12, q = mix(r - 1, r + 2.6, 1 - (1 - k) ** 3); return from(x + cos(a) * q, y + mix(0.7, 1.5, k), z + sin(a) * q, x, y + h * 0.5, z, mix(66, 58, k), 0.07) }]] } },
    /** x, y, z: the middle of the hall. X, Y, Z: where he stands afterwards. */
    roof: (x, y, z, X, Y, Z) => { const him = () => who('orochimaru')?.pos || V(X, Y, Z); return { long: 10, shake: t => t < 2.4 ? 0.1 + 0.5 * on(t, 0.6, 2.4) ** 2 : 1.6 * (1 - on(t, 2.4, 5)), flash: t => t > 2.36 && t < 2.8 ? 0.9 * (1 - on(t, 2.42, 2.8)) : 0, shots: [
      [2.4, (t, k) => face('orochimaru', mix(3.6, 3, k), mix(1.8, -0.5, soft(k)), 0.16, mix(62, 52, k), { roll: mix(-0.09, 0.02, k), down: 0.1 })],
      [3.5, (t, k) => { const up = mix(y + 1.2, Y + 4, k * k * (2 - k)); return from(x + sin(t * 1.3) * 1.4, up, z + cos(t * 1.3) * 1.4, x, up + 10, z, mix(74, 62, k), k * 0.5) }],   // up through the hole with all that flies
      [5.4, (t, k) => { const m = him(), a = Math.atan2(m.z - z, m.x - x); return from(x - cos(a) * 1.7, m.y + mix(0.5, 1.6, k), z - sin(a) * 1.7, m.x, m.y + 1.1, m.z, 64, 0.08) }],   // from the middle of the winding stair, as he runs around us
      [7.2, (t, k) => { const m = him(); return from(x + 0.6, Y + mix(7, 5.5, k), z + 0.4, mix(x, m.x, 0.55), m.y, mix(z, m.z, 0.55), 58, mix(-0.1, 0.05, k)) }],   // and from above: the whole way up, and he comes towards us
      [10, (t, k) => { const m = him(); return from(mix(X - 1, X - 4.4, soft(k)), Y + mix(0.6, 1.1, k), mix(z + 6.5, z + 2.6, soft(k)), m.x, m.y + mix(1.3, 1.45, k), m.z, mix(68, 46, soft(k)), mix(-0.09, 0, k)) }]] } },
    /** x, y, z: he. a and b: where the two coffins come up. */
    calls: (x, y, z, ax, ay, az, bx, by, bz) => { const m = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], d = hypot(m[0] - x, m[2] - z) || 1, f = [(m[0] - x) / d, (m[2] - z) / d]; return { long: 12, shake: t => 0.1 + 0.7 * on(t, 1.4, 1.7) * (1 - on(t, 2.6, 3.2)), shots: [
      [1.5, (t, k) => face('orochimaru', mix(3.2, 2.3, soft(k)), mix(-1.1, -0.4, k), mix(0.45, 0.8, k), mix(48, 40, k))],
      [3.6, (t, k) => from(m[0] + f[0] * mix(8.5, 6.5, soft(k)) - f[1] * mix(2.6, 0.6, k), m[1] + mix(0.5, 1.3, k), m[2] + f[1] * mix(8.5, 6.5, soft(k)) + f[0] * mix(2.6, 0.6, k), m[0], m[1] + mix(0.9, 1.6, k), m[2], mix(58, 50, k), mix(0.05, 0, k))],
      [7.7, (t, k) => face('hashirama', mix(3.3, 2, soft(k)), mix(-1.3, -0.5, k), mix(0.5, 0.86, soft(k)), mix(46, 36, k))],
      [10.6, (t, k) => face('tobirama', mix(3, 1.9, soft(k)), mix(1.4, 0.5, k), mix(0.6, 0.84, soft(k)), mix(44, 36, k))],
      [12, (t, k) => from(m[0] + f[0] * mix(5, 8.5, soft(k)), m[1] + mix(0.5, 1, k), m[2] + f[1] * mix(5, 8.5, soft(k)), x, y + 1.5, z, mix(60, 54, k))]] } },
    /** Out of his mouth at a, into another at b. */
    takes: (ax, ay, az, bx, by, bz) => { const way = slither([ax, ay, az], [bx, by, bz], 1.5), d = hypot(bx - ax, bz - az) || 1, s = [(bz - az) / d, -(bx - ax) / d]; return { long: 9.6, storm: t => 0.55 * on(t, 1, 5), shake: t => 0.12 + 1.1 * on(t, 4.6, 4.8) * (1 - on(t, 5, 6.4)), flash: t => t > 4.98 && t < 5.3 ? 0.35 * (1 - on(t, 5, 5.3)) : 0, shots: [
      [2.4, (t, k) => face('orochimaru', mix(2.9, 2, soft(k)), mix(0.9, 1.3, k), mix(0.6, 0.78, k), mix(46, 40, k), { roll: mix(0, 0.12, k) })],
      [4.7, t => { const h = min(1, (t - 1.8) / 2.9 * (1 + 6.9 / d)), p = way(max(0, min(0.86, h - 0.14))), q = way(max(0.08, h)); return from(p[0] + s[0] * 2.9, p[1] + 0.7, p[2] + s[1] * 2.9, q[0], q[1], q[2], 56, -0.08) }],
      [9.6, (t, k) => face(who('sasukecursed') ? 'sasukecursed' : 'sasuke', mix(3.4, 2.05, soft(k)), mix(-1, 0.3, k), mix(0.4, 0.86, soft(k)), mix(52, 38, k), { roll: mix(-0.12, 0.03, soft(k)) })]] } },
    /** s: she who wants to help, b: he who is no longer himself, n: he who has seen enough. */
    rage: (sx, sy, sz, bx, by, bz, nx, ny, nz) => { const d = hypot(bx - sx, bz - sz) || 1, c = [(bz - sz) / d, -(bx - sx) / d], e = hypot(bx - nx, bz - nz) || 1, w = [(bx - nx) / e, (bz - nz) / e], m = [(sx + bx) / 2, (sy + by) / 2, (sz + bz) / 2]; return { long: 14, shake: t => t < 4.2 ? 0.08 : t < 4.7 ? 0.8 * (1 - on(t, 4.2, 4.7)) + 0.08 : t < 8.3 ? 0.06 : t < 12 ? 0.1 + 0.55 * on(t, 8.6, 11.8) : 1.8 * (1 - on(t, 12, 13.8)), flash: t => t > 11.98 && t < 12.5 ? 0.85 * (1 - on(t, 12.05, 12.5)) : 0, shots: [
      [4.2, (t, k) => from(m[0] + c[0] * mix(4.2, 2.9, soft(k)), m[1] + mix(1.1, 1.5, k), m[2] + c[1] * mix(4.2, 2.9, soft(k)), m[0], m[1] + 1.35, m[2], mix(48, 40, k))],
      [8.3, (t, k) => from(sx - (bx - sx) / d * 2.2 + c[0] * mix(1.5, 0.9, k), sy + 0.35, sz - (bz - sz) / d * 2.2 + c[1] * mix(1.5, 0.9, k), bx, by + mix(0.9, 1.35, soft(k)), bz, mix(50, 44, k), mix(0.1, 0.05, k))],   // from where she lies: he stands over her
      [11.65, (t, k) => face('naruto', mix(3.2, 1.6, soft(k)), mix(-0.8, 0.2, k), mix(0.25, 0.7, soft(k)), mix(56, 36, k), { roll: mix(0.08, -0.04, k) })],
      [12, (t, k) => from(nx + w[0] * e * k * 0.8 + w[1] * 3, ny + 1, nz + w[1] * e * k * 0.8 - w[0] * 3, nx + w[0] * e * min(1, k + 0.25), ny + 1.2, nz + w[1] * e * min(1, k + 0.25), 70, 0.1)],
      [14, (t, k) => from(bx - w[0] * 3 + w[1] * mix(7.5, 9.5, k), by + mix(1.4, 3.6, soft(k)), bz - w[1] * 3 - w[0] * mix(7.5, 9.5, k), bx, by + 1.2, bz, mix(62, 54, k), mix(-0.07, 0, k))]] } },
    /** a: he is free, and it leaves him. b: where it is when the sky comes down. */
    kirin: (ax, ay, az, bx, by, bz) => { const way = slither([ax, ay, az], [bx, by, bz], 0), d = hypot(bx - ax, bz - az) || 1, w = [(bx - ax) / d, (bz - az) / d], s = [w[1], -w[0]]; return { long: 16.6, storm: t => on(t, 3.6, 7) * (1 - 0.45 * on(t, 10.1, 11.2)) * (1 - on(t, 12.4, 13.6)), shake: t => t < 3.3 ? 0.15 + 0.55 * on(t, 0.5, 3.2) : t < 7.2 ? 0.12 : t < 10.1 ? 0.15 + 0.5 * on(t, 8.4, 10.1) : 2.6 * (1 - on(t, 10.1, 12.8)), flash: t => t > 3.28 && t < 3.6 ? 0.5 * (1 - on(t, 3.3, 3.6)) : t > 10.08 && t < 11.1 ? 1 - on(t, 10.25, 11.1) : 0, shots: [
      [3.3, (t, k) => face('sasukecursed', mix(2.9, 2, soft(k)), mix(0.7, -0.3, k), mix(0.95, 0.84, k), mix(46, 38, k), { roll: 0.09 * sin(t * 2.1) })],
      [4.6, (t, k) => from(ax + s[0] * mix(4.4, 5.4, k) + w[0] * 2, ay + 1.2, az + s[1] * mix(4.4, 5.4, k) + w[1] * 2, ax + w[0] * mix(0.4, 2.4, k), ay + mix(1.3, 0.8, k), az + w[1] * mix(0.4, 2.4, k), 54, 0.06)],
      [7.2, t => { const h = flees(on(t, 3.3, 10)), p = way(h + 3.6 / d), q = way(h); return from(p[0] + s[0] * 1.5, p[1] + 0.75, p[2] + s[1] * 1.5, q[0], q[1] + 0.75, q[2], 56, -0.07) }],   // before its face, and he far behind it
      [8.75, (t, k) => face('sasuke', mix(2.8, 2.1, soft(k)), mix(-1.2, -0.7, k), mix(0.2, 0.3, k), mix(56, 48, k), { down: -0.18, roll: mix(0.04, -0.05, k) })],
      [10.1, (t, k) => from(bx + s[0] * 9 - w[0] * 7, by + 1, bz + s[1] * 9 - w[1] * 7, bx + 2 * (1 - k), by + mix(25, 5, k * k), bz, mix(80, 72, k), 0.05)],
      [13.4, (t, k) => from(bx + s[0] * mix(15, 21, soft(k)) - w[0] * 4, by + mix(4, 8.5, soft(k)), bz + s[1] * mix(15, 21, soft(k)) - w[1] * 4, bx, by + mix(5, 2.6, k), bz, mix(66, 56, k), mix(0.05, 0, k))],
      [16.6, (t, k) => { const n = who('naruto'), u = who('sasuke'); if (!n || !u) return face('sasuke', 3, 1, 0.8, 44); const f = [-sin(u.yaw), -cos(u.yaw)], x = mix(n.pos.x, u.pos.x, mix(0.35, 0.6, k)), y = (n.pos.y + u.pos.y) / 2 + 1.35, z = mix(n.pos.z, u.pos.z, mix(0.35, 0.6, k)), e = hypot(u.pos.x - n.pos.x, u.pos.z - n.pos.z) || 1, o = [(u.pos.z - n.pos.z) / e, -(u.pos.x - n.pos.x) / e], far = mix(3.6, 3, soft(k)); return from(x + o[0] * far, y + 0.15, z + o[1] * far, x, y, z, 44) }]] } },
  }
}

/** One of them begins. room(from, way, far): how far one can go that way before a wall. Returns null for a name nobody knows. */
export function createScene(name, a, { who, room }) {
  const made = SCENES(who)[name]?.(...a); if (!made) return null
  let shown = -1, turned = false
  const free = (eye, at) => { const d = V().copy(eye).sub(at), l = d.length() || 1; return room(at, d.divideScalar(l), l) / l }
  const { long, shots } = made, q = new THREE.Quaternion(), m = new THREE.Matrix4(), e = new THREE.Euler(), up = V(0, 1, 0), way = V(), scene = {
    t: 0, long, action: !!made.action, eye: V(), at: V(), turn: q, lens: 50, over: false,
    skip() { if (scene.t > 0.6) scene.t = max(scene.t, long - 0.25) },
    /** How black it is between the world and the film, how white, how dark the sky. */
    get dark() { return made.action ? 0 : max(1 - on(scene.t, 0.02, 0.3), on(scene.t, long - 0.25, long - 0.03)) }, get flash() { return still ? 0 : made.flash?.(scene.t) || 0 }, get storm() { return made.storm?.(scene.t) || 0 },
    /** Every frame. Returns false when it is over. */
    run(dt) {
      if ((scene.t += dt) >= long) { scene.over = true; return false }
      const { t } = scene, i = max(0, shots.findIndex(s => t < s[0])), start = i ? shots[i - 1][0] : 0, got = shots[i][1](t, on(t, start, shots[i][0])); if (!got) return true   // whom it shows is not here: we stay where we are
      if (i !== shown) { shown = i; turned = !!got.other && free(got.eye, got.at) < 0.8 && free(got.other, got.at) > free(got.eye, got.at) }   // a wall on this side: from the other one, and so for the whole shot
      if (turned && got.other) got.eye = got.other
      scene.at.copy(got.at); way.copy(got.eye).sub(got.at); const far = way.length() || 1; way.divideScalar(far); scene.eye.copy(got.at).addScaledVector(way, max(0.9, room(got.at, way, far))); scene.lens = got.lens
      q.setFromRotationMatrix(m.lookAt(scene.eye, got.at, up)); const n = still ? 0 : made.shake?.(t) || 0
      scene.eye.x += sin(t * 0.9) * 0.02; scene.eye.y += sin(t * 1.3 + 1) * 0.015   // held in a hand
      q.multiply(new THREE.Quaternion().setFromEuler(e.set(n * 0.014 * sin(t * 47), n * 0.014 * sin(t * 39 + 2), (still ? 0 : got.roll || 0) + n * 0.01 * sin(t * 53 + 4)))); return true
    },
  }
  return scene
}
