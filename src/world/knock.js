// Who is struck flies back. The world decides it and the page of whoever was struck does it; everybody else sees it before the news of it has gone round.
import * as THREE from 'three'
import { move } from './body.js'

export const SPARE = 0.5   // seconds after a blow in which no other one counts
const STEP = 1 / 60, LOST = 0.9   // LOST: seconds after which we no longer believe that it happened
const r2 = v => Math.round(v * 100) / 100

/** The throw of a blow from one place to another: [x, y, z], blocks a second. hard: out of a run, it carries farther. */
export function knock(from, to, hard) {
  const x = to.x - from.x, z = to.z - from.z, l = Math.hypot(x, z) || 1, far = hard ? 10.5 : 7.5
  return [r2(x / l * far), hard ? 6 : 5.5, r2(z / l * far)]
}
/** Takes the throw: most of their own way is gone, so that who storms in is thrown back as well. */
export function thrown(v, [x, y, z]) { v.x = v.x * 0.4 + x; v.z = v.z * 0.4 + z; v.y = Math.max(v.y, y) }

/** The flight of somebody else, from the blow on, while the news of it is still on its way. pos: where we see them, own: the way they were going. The path runs ahead; as soon as the news shows the same path it is led over to it, without a jump. */
export function flight(world, { pos, half, tall }, own, push) {
  const start = pos.clone(), g = { pos: pos.clone(), v: own.clone().setY(0), half, tall, ground: false }, path = [start], hard = Math.hypot(push[0], push[2]) || 1
  const along = p => ((p.x - start.x) * push[0] + (p.z - start.z) * push[2]) / hard, drift = Math.max(0, (own.x * push[0] + own.z * push[2]) / hard), off = new THREE.Vector3(), here = new THREE.Vector3()
  let t = 0, low = 0, late = null, down = Infinity, w = 1, no = false
  thrown(g.v, push)
  const at = s => { const i = Math.max(0, s / STEP), n = Math.min(path.length - 1, Math.floor(i)); return here.lerpVectors(path[n], path[Math.min(path.length - 1, n + 1)], Math.min(1, i - n)) }
  return {
    get age() { return t },
    get late() { return late },   // seconds the news took
    miss() { no = true },
    /** real: where the news has them. Puts into `to` where they are shown. Returns false once both are the same. */
    update(dt, real, to) {
      t += dt
      while (path.length * STEP <= t + STEP) {
        const k = 1 - Math.exp(-(g.ground ? 14 : 3.5) * STEP), go = g.ground ? 0 : 1
        g.v.x += (own.x * go - g.v.x) * k; g.v.z += (own.z * go - g.v.z) * k; g.v.y = Math.max(-50, g.v.y - 29 * STEP)
        g.ground = false; move(world, g, STEP, 0)
        if (g.ground && down === Infinity) down = path.length * STEP
        path.push(g.pos.clone())
      }
      const far = along(real)
      low = Math.min(low, far)
      if (late === null && far - low - drift * t > 0.2) { let s = 0; while (s < t && along(at(s)) < far - low) s += STEP; late = t - s }
      if (late !== null) off.lerp(to.copy(real).sub(at(t - late)), 1 - Math.exp(-7 * dt))
      if (no || (late === null ? t > LOST : t - late > down + 0.08)) w *= Math.exp(-11 * dt)
      to.copy(real).lerp(at(t).add(off), w)
      return w > 0.01
    },
  }
}
