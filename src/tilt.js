// How a phone is turned in the hands: the film leans with it, and in the game we look around with it.
import { lying } from './game/lying.js'

const { sin, cos, hypot, exp, PI } = Math, heard = new Set()
/** The way a phone is held, as a quaternion, from the three angles the browser tells (degrees). */
export function held(alpha, beta, gamma) {
  const [x, y, z] = [beta, alpha, -gamma].map(a => a * PI / 360), a = cos(x), b = cos(y), c = cos(z), d = sin(x), e = sin(y), f = sin(z)
  return [d * b * c + a * e * f, a * e * c - d * b * f, a * b * f - d * e * c, a * b * c + d * e * f]
}
/** How far it turned between two such, as the one who looks at it sees it: { yaw: to the left, pitch: up }, in radians. angle: how the browser has turned the page, side: our picture lies on its side. */
export function turned([ax, ay, az, aw], [bx, by, bz, bw], angle, side) {
  let x = aw * bx - ax * bw - ay * bz + az * by, y = aw * by - ay * bw - az * bx + ax * bz, z = aw * bz - az * bw - ax * by + ay * bx
  const k = aw * bw + ax * bx + ay * by + az * bz < 0 ? -2 : 2, a = angle * PI / 180, u = x * k, v = -z * k   // now about the right and the upper edge of the phone
  x = u * cos(a) - v * sin(a); y = u * sin(a) + v * cos(a)
  return side ? { yaw: x, pitch: -y } : { yaw: y, pitch: x }
}

let on = false, last = null
/** Starts to listen. Call it in a tap: iPhones ask the person first. */
export async function feel() {
  if (on || !matchMedia('(pointer: coarse)').matches || !globalThis.DeviceOrientationEvent) return
  on = true
  if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return
  addEventListener('deviceorientation', e => {
    if (e.alpha === null || e.beta === null || e.gamma === null) return
    const now = held(e.alpha, e.beta, e.gamma), by = last && turned(last, now, screen.orientation?.angle ?? 0, lying()), far = by && hypot(by.yaw, by.pitch)
    if (by && far < 0.0012) return   // the hand trembles; slow turns add up until they count
    last = now
    if (by && far < 0.5) for (const f of heard) f(by.yaw, by.pitch)   // more at once is no turn: the page was away, or it was turned over
  })
}
/** Calls f(yaw, pitch) with every turn. Returns what ends it. */
export const tilts = f => { heard.add(f); return () => heard.delete(f) }

let x = 0, y = 0
tilts((yaw, pitch) => { x += yaw; y += pitch })
const soft = v => 0.24 * Math.tanh(v / 0.24)
/** How far the film leans now. It comes back by itself, so that every way to hold the phone is straight. */
export function lean(dt) { const k = exp(-dt * 0.9); x *= k; y *= k; return [soft(x), soft(y)] }
