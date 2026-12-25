// The gate of the island, as it opens in the white world: its frame of dark blocks grows out of the floor, and the island is behind it.
import * as THREE from 'three'
import { PLASMA } from '../game/plasma.js'
import { PORTAL } from '../world/spot.js'
import { glass, smooth } from './stage.js'

const WIDE = PORTAL.w - 2, HIGH = PORTAL.h - 2
export function createHatch(stage) {
  const group = new THREE.Group(), u = { uOpen: { value: 0 }, uT: { value: 0 } }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH), glass(stage, { uniforms: u, head: `uniform float uOpen, uT; ${PLASMA}`, fragment: `
    vec2 p = (vUv - 0.5) * vec2(${WIDE}.0, ${HIGH}.0); float edge = min(${WIDE / 2}.0 - abs(p.x), ${(HIGH / 2).toFixed(1)} - abs(p.y)), wild = pnoise(vec3(p * 1.7, uT * 0.9)) * 0.6 + pnoise(vec3(p * 5.0, uT * 1.6)) * 0.4;
    float seen = uOpen * 1.5 - length(p) / 3.2 - wild * 0.3, fire = smoothstep(0.8, 0.0, edge + (wild - 0.5) * 1.2), hot = smoothstep(0.3, 0.0, edge + (wild - 0.5) * 0.5);
    vec3 far = pow(plasma(vec3(p * 0.5, uT * 0.3), 1.0) * 1.7, vec3(0.4545));
    c = mix(far, c, smoothstep(0.0, 0.18, seen)) + vec3(0.4, 0.12, 0.9) * fire * fire * 0.8 + vec3(0.9, 0.5, 0.9) * hot * hot * (0.4 + wild);` }))
  pane.position.y = HIGH / 2; group.add(pane)
  const spots = []; for (let y = 0; y < HIGH; y++) for (const x of [-1, 1]) spots.push([x * (WIDE + 1) / 2, y + 0.5]); for (let x = 0; x < WIDE + 2; x++) spots.push([x - (WIDE + 1) / 2, HIGH + 0.5])
  const frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#1b1428', roughness: 0.5 }), spots.length), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion()
  frame.castShadow = true; frame.frustumCulled = false; group.add(frame); group.visible = false
  return {
    group, WIDE, HIGH,
    /** k: 0 shut, 1 open. */
    set(k, time) {
      group.visible = k > 0; u.uT.value = time % 1000; u.uOpen.value = smooth(k, 0.45, 1); pane.visible = k > 0.35
      spots.forEach(([x, y], i) => { const s = Math.max(1e-3, smooth(k, y / HIGH * 0.3, y / HIGH * 0.3 + 0.2)); frame.setMatrixAt(i, M.compose(P.set(x, y, 0), Q, S.setScalar(s))) }); frame.instanceMatrix.needsUpdate = true
    },
  }
}
