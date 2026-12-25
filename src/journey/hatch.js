// The purple gate: a whirl in the air. One throws us out into the white world, see white.js; another draws us in when we go home, and in its middle one sees the island.
import * as THREE from 'three'
import { NOISE, glass } from './stage.js'

/** GLSL: the whirl at p, its rim at 1. open: how far it is; t: seconds. Colour as light, and how much of it is there. */
export const SWIRL = `${NOISE} vec4 swirl(vec2 p, float open, float t) {
  float r = length(p) / max(open, 0.001), a = atan(p.y, p.x), n = noise(vec3(cos(a) * 3.0, sin(a) * 3.0, t * 1.6)), rim = 1.0 + (n - 0.5) * 0.12; if (r > rim + 0.22) return vec4(0.0);
  float w = a * 3.0 + 5.0 / (r + 0.16) - t * 4.0, s = pow(0.5 + 0.5 * sin(w), 1.6), k = fbm(vec3(cos(a + 1.6 / (r + 0.2)) * 2.0, sin(a + 1.6 / (r + 0.2)) * 2.0, 1.8 / (r + 0.12) + t * 2.0));
  vec3 c = mix(vec3(0.05, 0.0, 0.16), vec3(0.42, 0.1, 0.85), s * 0.7 + k * 0.4) + vec3(0.9, 0.6, 1.0) * pow(k, 5.0) * 2.0; c = mix(c, vec3(0.9, 0.8, 1.0), smoothstep(0.35, 0.0, r));
  float edge = smoothstep(0.16, 0.0, abs(r - rim)); return vec4(mix(c, vec3(0.78, 0.36, 1.0), edge), r < rim ? 1.0 : edge * edge); }`

const R = 3
export function createHatch(stage) {
  const u = { uOpen: { value: 0 }, uSee: { value: 0 }, uT: { value: 0 } }, group = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.6, R * 2.6), glass(stage, { uniforms: u, head: `uniform float uOpen, uSee, uT; ${SWIRL}`, fragment: `
    vec2 p = (vUv - 0.5) * 2.6; vec4 s = swirl(p, uOpen, uT); if (s.a < 0.5) discard;
    float seen = smoothstep(0.0, 0.3, uSee * 1.6 - length(p) - 0.25 * noise(vec3(p * 4.0, uT * 2.0))); c = mix(pow(s.rgb, vec3(0.4545)), c, seen); open = seen;` }))
  group.visible = false
  return { group, R, /** open: how far it is, see: how much of what lies behind it one sees. */ set(open, see, time) { group.visible = open > 0; u.uOpen.value = open; u.uSee.value = see; u.uT.value = time % 1000 } }
}
