// How a body moves on wings: it leans the way it turns, folds its wings in a dive, beats them in a climb, and stands again after landing.
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { beatOf, flight, righting, soaring, tipsOf, tumble } from '../src/game/flight.js'

const go = (secs, v, turn = 0, pitch = 0, f = flight(), on = true, dt = 1 / 60) => { let yaw = f.yaw ?? 0; for (let t = 0; t < secs; t += dt) { yaw += turn * dt; soaring(f, dt, on, v, yaw, pitch); for (const k in f) assert(Number.isFinite(f[k]) || k === 'yaw' || k === 'roll', k) } return f }
const level = { x: 0, y: -1, z: -16 }
assert(go(2, level, 1.5).bank > 0.3 && go(2, level, -1.5).bank < -0.3, 'into the turn')
assert(Math.abs(go(4, level).bank) < 0.15, 'and level again')
const dive = go(3, { x: 0, y: -24, z: -20 }, 0, -0.9), climb = go(3, { x: 0, y: 8, z: -10 }, 0, 0.6); assert(dive.sweep > climb.sweep + 0.4 && climb.beat > dive.beat + 0.3)
const [l, r] = tipsOf(go(2, level, 1.5), { x: 0, y: 0, z: 0 }, 0); assert(l[0] < 0 && r[0] > 0 && r[1] > l[1], 'in a left turn the right wing is the upper one')
assert(go(1, level, 0, 0, go(1, level), false).in < 0.01, 'on the ground he stands')
for (const dt of [1 / 240, 1 / 20, 0.1]) assert(Math.abs(go(5, level, 3, 0, flight(), true, dt).bank) <= 1.25, `steady at ${dt}`)
{   // free flight: all the way round and back to where one began, over the top without a leap, and a lean turns
  const q = new Quaternion(), nose = new Vector3(), last = new Quaternion(); let most = 0, under = false
  for (let i = 0; i < 100; i++) { last.copy(q); const [, , roll] = tumble(q, 1e-9, Math.PI / 50, 0, 0); most = Math.max(most, last.angleTo(q)); under ||= Math.abs(roll) > 3 } assert(under && most < 0.07 && q.angleTo(new Quaternion()) < 1e-6 || q.angleTo(new Quaternion()) > 6.28, 'a loop')
  const p = new Quaternion(); let a; for (let i = 0; i < 100; i++) a = tumble(p, 1e-9, 0, Math.PI / 50, 0); assert(nose.set(0, 0, -1).applyQuaternion(p).z < -0.999 && Math.abs(a[2]) < 0.01, 'a barrel roll goes straight on')
  const t = new Quaternion(); tumble(t, 0.01, 0, 0.8, 0); for (let i = 0; i < 60; i++) a = tumble(t, 1 / 60, 0, 0, 0); assert(a[0] > 0.7 && a[2] > 0.5, 'leaning left goes left'); const e = new Quaternion(); tumble(e, 0.01, 0, 0.3, 0); for (let i = 0; i < 240; i++) a = tumble(e, 1 / 60, 0, 0, 0); assert(Math.abs(a[2]) < 0.02, 'near level it levels out')
}
{ for (const lean of [0.9, 2.8, -2.8]) { const q = new Quaternion(); let a = tumble(q, 1e-9, 0, lean, 0); for (let i = 0; i < 300; i++) a = tumble(q, 1 / 60, 0, righting(a[2], a[1], 1 / 60), 0); assert(Math.abs(a[2]) < 0.05 && Math.abs(a[1]) < 0.4, `a thumb lets go at ${lean}: level again, not ${a}`) } }
assert(Math.abs(beatOf(climb)) <= 1); console.log('flight ok')
