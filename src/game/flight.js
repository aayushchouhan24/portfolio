// How somebody on wings moves in the air: the wings beat, sweep back and let the air through, the body leans into a turn and swings after it.
import { Euler, Quaternion, Vector3 } from 'three'

const { PI, abs, asin, atan2, cos, exp, max, min, sin } = Math
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), Q = new Quaternion(), E = new Euler(0, 0, 0, 'YXZ'), wrap = a => atan2(sin(a), cos(a))
/** Free flight, with loops and rolls: how one lies in the air is one turn in space, q, and there is no up. nose: up, roll: to the left, side: to the left, all in radians and seen from the body. A lean pulls into the curve by itself, and near level the air holds one level. Returns [yaw, pitch, roll]. */
export function tumble(q, dt, nose, roll, side) {
  q.multiply(Q.setFromAxisAngle(Z, roll)).multiply(Q.setFromAxisAngle(X, nose)).multiply(Q.setFromAxisAngle(Y, side))
  let [, pitch, lean] = angles(q)
  q.premultiply(Q.setFromAxisAngle(Y, sin(lean) * cos(pitch) * 1.35 * dt))
  if (abs(lean) < 0.4 && !roll) q.multiply(Q.setFromAxisAngle(Z, -lean * (1 - exp(-1.6 * dt))))
  q.normalize(); return angles(q)
}
/** For thumbs: how far one rolls back in dt seconds to lie level again when the stick is let go, wherever the nose does not point straight up or down. */
export const righting = (lean, pitch, dt) => -wrap(lean) * cos(pitch) ** 2 * (1 - exp(-2.2 * dt))
export const angles = q => { E.setFromQuaternion(q, 'YXZ'); return [E.y, E.x, E.z] }

/** in: how far one lies on the air, 0 standing; bank: the lean into a turn, left above 0; dive: where the head points; sweep: the wings back along the body; beat: how strongly they beat, phase: where in the beat; rush: how fast it feels; late: the legs, which follow a turn after the rest. */
export const flight = () => ({ in: 0, bank: 0, tips: 0, dive: 0, sweep: 0.1, beat: 0.4, phase: 0, rush: 0, late: 0, lean: 0, twist: 0, burst: 0, calm: 0, yaw: null })
/** For whoever has no such state of his own: he hovers with an even beat. */
export const hover = age => ({ in: 1, bank: 0, dive: null, sweep: 0.05, beat: 0.75, phase: age * 9, rush: 0.2, late: 0, lean: 0, twist: 0 })

/** Goes on by dt seconds. on: in the air; v: where to, in blocks a second; push: a rocket burns; roll: in free flight, how far one is rolled. */
export function soaring(f, dt, on, v, yaw, pitch, push, roll) {
  if (!(dt > 0)) return f
  if (!on && f.in < 0.01) { f.in = 0; f.yaw = null; return f }
  if (on && f.yaw === null) { Object.assign(f, flight(), { yaw, dive: 0.5, burst: 1 }) }   // off the ground with two strong beats
  const soft = (k, to, rate) => { f[k] += (to - f[k]) * (1 - exp(-rate * dt)) }, fast = Math.hypot(v.x, v.y, v.z), rise = fast > 2 ? asin(clamp(v.y / fast, -1, 1)) : 0
  const turn = on ? clamp(atan2(sin(yaw - f.yaw), cos(yaw - f.yaw)) / dt, -5, 5) : 0; f.yaw = yaw
  soft('in', on ? 1 : 0, on ? 8 : 13)
  // the lean is a spring: it goes a little too far and swings back, and slow air still rocks it
  const step = min(dt, 0.05), rock = sin((f.calm += dt) * 1.7) * 0.05 + sin(f.calm * 0.73 + 1) * 0.04
  if (roll !== undefined) { f.twist += (clamp(wrap(roll - (f.roll ?? roll)) / dt * 0.12, -1, 1) - f.twist) * (1 - exp(-9 * dt)); f.roll = roll; f.bank = roll; f.tips = 0; f.dive = pitch } else {
  f.roll = undefined; f.twist = 0; f.bank = wrap(f.bank)
  f.tips += ((clamp(turn * 0.42, -1.05, 1.05) + rock - f.bank) * 46 - f.tips * 8.5) * step; f.bank = clamp(f.bank + f.tips * step, -1.25, 1.25)
  soft('dive', pitch * 0.55 + rise * 0.45, 7)
  }
  f.lean = sin(f.bank); soft('late', f.lean - f.twist, 4.5)
  soft('rush', clamp((fast - 11) / 26), 3)
  soft('sweep', clamp(0.08 + clamp((-v.y - 5) / 22) * 0.75 + f.rush * 0.35 - clamp(v.y / 8) * 0.3), 5)
  f.burst = max(push ? 0.9 : 0, f.burst - dt * 0.8)
  const now_ = f.calm % 4.2 < 1.3 ? 0.42 : 0.1   // a few easy beats, then it glides again
  soft('beat', clamp(max(f.burst, clamp(v.y / 7) * 0.8, clamp((10 - fast) / 7) * 0.6, now_) * (1 - f.sweep * 0.75), 0.05), 6)
  f.phase += dt * (4.5 + f.beat * 8.5)
  return f
}
/** How far a wing is up at t of its length, 0 at the back to 1 at the tip: the tip follows the shoulder. Above 0: raised. */
export const beatOf = (f, t = 0) => sin(f.phase - t * 1.5) * f.beat
/** The tips of both wings, for the trails they draw: [[x, y, z], [x, y, z]] around the middle of the body. */
export const tipsOf = (f, pos, yaw) => [-1, 1].map(s => { const w = 1.15 - f.sweep * 0.55, side = w * cos(f.bank), up = s * w * sin(f.bank) + beatOf(f, 1) * 0.5, behind = 0.15 + f.sweep * 0.7; return [pos.x + cos(yaw) * s * side + sin(yaw) * behind, pos.y + 0.45 + up - sin(f.dive) * behind, pos.z - sin(yaw) * s * side + cos(yaw) * behind] })
export const harder = f => abs(f.lean) > 0.45 || abs(f.twist) > 0.3 || f.rush > 0.35
