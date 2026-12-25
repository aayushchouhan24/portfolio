// Who comes back to the site while they are in the white world or in the drawn one is flown to themselves, by the drone of the film: from high up, down over that world, and up behind the figure that stands where they left it.
import * as THREE from 'three'
import { fly, sample } from '../film/drone.js'
import { smooth } from './stage.js'

/** Seconds: from the lens of the film (ENTER) until we have the controls (LAND), as long as the way down to the island. SEEN: so much of it still happens in the tunnel. */
export const LONG = 6.5, SEEN = 1.25
const { sin, cos, atan2, hypot, PI, abs, max } = Math, SMALL = 0.055   // drone.js knows how a drone flies where a block is so big
const COURSES = Array.from({ length: 16 }, (_, i) => i * PI / 8)

/** hit(x, y, z): something is in the way there. to: { at: our feet, position, quaternion, fov }: the camera we end in, behind us; size: how far out it begins; mid: what it flies along on its way to us, the middle of a street. Returns s -> [x, y, z, way x, y, z, fov, roll]. */
export function createArrival(hit, to, size = 1, mid = to.at) {
  const { at } = to, C = to.position, back = atan2(C.x - at.x, C.z - at.z), near = max(1.5, hypot(C.x - at.x, C.z - at.z)), end = new THREE.Vector3(0, 0, -1).applyQuaternion(to.quaternion), final = end.toArray()
  const plan = (a, high, side, loose) => {
    const turn = atan2(sin(back - a), cos(back - a)), key = (t, far, y, off, fov, roll, on = 0) => {
      const b = a + turn * on, o = on ? at : mid, p = [o.x + sin(b) * far + cos(b) * off * side, y, o.z + cos(b) * far - sin(b) * off * side], d = [at.x - p[0], 1.3 - y, at.z - p[2]], l = hypot(...d)
      return [t, p, d.map(v => v / l), fov, roll]
    }
    return [
      key(0, 74 * size, 46 * size * high, 13, 76, 0.2), key(SEEN, 60 * size, 38 * size * high, 11, 78, 0.24), key(2.6, 40 * size, 24 * size * high, -7, 80, -0.2), key(3.8, 17 * size, 6.5 * size * high, 4, 76, 0.1),
      key(4.6, near * (1 + 0.9 * loose), 3.2, 0, 70, 0, 0.3), key(5.15, near * (1 + 0.4 * loose), 2.9, 0, 64, 0, 0.65), key(5.7, near * (1 + 0.15 * loose), C.y + 0.35, 0, to.fov + 3, 0, 0.92), [LONG, C.toArray(), final, to.fov, 0],
    ]
  }
  // the straightest way that is free, or else the one that touches least
  const ways = []; let best = null, least = Infinity
  for (const a of COURSES) for (const high of [1, 0.8, 0.6, 1.25, 1.5]) for (const side of [1, -1, 0]) for (const loose of [1, 0]) ways.push([abs(atan2(sin(back - a), cos(back - a))) * 1.5 + (side ? 0 : 0.4) + abs(high - 1) * 0.6 + (loose ? 0 : 0.3), a, high, side, loose])
  ways.sort((a, b) => a[0] - b[0])
  for (const [price, ...way] of ways) {
    if (price >= least) break
    const keys = plan(...way); let cost = price; for (let t = 0; t < LONG - 0.8 && cost < least; t += 0.1) { const [x, y, z] = sample(t, keys); if (hit(x, y, z) || hit(x, y - 1, z) || hit(x, y + 1, z)) cost += 1.5 }
    if (cost < least) { least = cost; best = keys }
  }
  const keys = best.map(([t, p, ...rest]) => [t, p.map(v => v * SMALL), ...rest]), drone = fly(t => sample(t, keys), LONG)
  return s => { const o = drone(s); o[0] /= SMALL; o[1] /= SMALL; o[2] /= SMALL; return o }
}

/** Into the white world we come back the way one comes there: the drone sees the purple gate throw us out, and swings in behind us while we land. at: where we are right now. THROWN: the second it does, SWING: when the drone lets go. */
export const THROWN = 3.1, SWING = 4.5
export function createThrow({ at: gate }, at) {
  const way = new THREE.CatmullRomCurve3([[-46, 30, -14], [-34, 20, 2], [-24, 11, 14], [-15, 6.5, 22], [-11, 4, 23], [-9, 3, 22]].map(p => new THREE.Vector3(...p))), p = new THREE.Vector3(), eye = new THREE.Vector3()
  return s => {
    way.getPoint(1 - (1 - Math.min(1, s / LONG)) ** 1.6, p); eye.set(0, 1.4, 4).lerp(gate, smooth(s, 0.5, 2.3)); if (s > THROWN) eye.lerp(at, smooth(s, THROWN, THROWN + 0.35)); eye.sub(p).normalize()
    return [...p.toArray(), ...eye.toArray(), 72 - 14 * smooth(s, 1, LONG), 0.16 * sin(s * 1.1) * (1 - smooth(s, 1.5, THROWN))]
  }
}

/** Puts the camera where the drone is after s seconds; at the end that is exactly where the camera was anyway. */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), D = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
export function follow(path, s, camera, from = LONG - 0.5) {
  const [x, y, z, dx, dy, dz, fov, roll] = path(s), k = 1 - smooth(s, from, LONG)
  Q.setFromRotationMatrix(M.lookAt(O, D.set(dx, dy, dz), UP)).multiply(new THREE.Quaternion().setFromAxisAngle(P.set(0, 0, 1), roll))
  camera.position.lerp(P.set(x, max(0.4, y), z), k); camera.quaternion.slerp(Q, k); camera.fov += (fov - camera.fov) * k
}
