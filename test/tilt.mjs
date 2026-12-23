// node test/tilt.mjs: turning the phone turns the look the same way, however it is held.
import assert from 'node:assert/strict'
globalThis.innerWidth = 900; globalThis.innerHeight = 400
const { held, turned } = await import('../src/tilt.js'), D = Math.PI / 180, near = (a, b, what) => assert(Math.abs(a - b) < 2e-3, `${what}: ${a} is not ${b}`)
const go = (a, b, angle = 0, side = false) => turned(held(...a), held(...b), angle, side)
// upright before us (beta 90): alpha grows to the left, beta grows as the top comes towards us, which looks up
let d = go([10, 90, 0], [12, 90, 0]); near(d.yaw, 2 * D, 'left'); near(d.pitch, 0, 'left')
d = go([10, 80, 0], [10, 82, 0]); near(d.pitch, 2 * D, 'up'); near(d.yaw, 0, 'up')
d = go([359, 90, 0], [1, 90, 0]); near(d.yaw, 2 * D, 'over north')
// wide, turned to the left (angle 90): the lens looks level where gamma is -90
d = go([10, 0, -88], [12, 0, -88], 90); near(d.yaw, 2 * D, 'wide left'); near(d.pitch, 0.07 * D, 'wide left')
d = go([10, 0, -80], [10, 0, -78], 90); near(d.pitch, -2 * D, 'wide: the upper edge falls back, so we look down'); near(d.yaw, 0, 'wide down')
// wide, turned to the right (angle 270): the same turn of the phone is the other way for us
near(go([10, 0, 80], [10, 0, 78], 270).pitch, -2 * D, 'the other way up')
// our own picture on its side, its top to the right of an upright phone: like a page the browser turned by 90
const p = [30, 5, 70], q = [31, 6, 72], a = go(p, q, 90), b = go(p, q, 0, true); near(a.yaw, b.yaw, 'on its side'); near(a.pitch, b.pitch, 'on its side')
console.log('tilt ok')
