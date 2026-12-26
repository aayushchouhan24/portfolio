// Through the gate with frames of any length, from both sides: we look on in the direction in which we went.
import assert from 'node:assert/strict'
import * as THREE from 'three'
globalThis.localStorage ??= { getItem: () => null, setItem() {} }
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} })
const { createGate } = await import('../src/game/gate.js'), { PORTAL } = await import('../src/world/spot.js'), { ID } = await import('../src/world/land.js')

const renderer = { getDrawingBufferSize: v => v.set(1, 1) }, plane = PORTAL.z + 0.5
let walks = 0, turned = 0, missed = 0
for (const side of [1, -1]) for (const dt of [0.016, 0.05, 0.1, 0.2]) for (let k = 0; k < 10; k++) {
  const eye = new THREE.Vector3(PORTAL.x + PORTAL.w / 2, PORTAL.y + PORTAL.h / 2, plane + side * (4 + k * 0.1)), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), side > 0 ? 0 : Math.PI)
  let seen = null
  const player = { eye, turn, lens: 70, head: eye, away: null, third: false, pace: 0, chase: null, game: {} }, journey = { peek() {}, beyond: null }
  const gate = createGate({ world: { uniforms: { uShow: { value: 1 } }, lone: [], group: new THREE.Group(), get: () => ID.portalx }, player, fetch: async () => journey, renew() {}, say() {}, go(j, from) { seen = from.quaternion.clone(); player.away = j } })
  await gate.made()
  for (let i = 0; i < 2000 && !seen; i++) { gate.update(dt, renderer); eye.z -= side * 5.6 * dt }
  walks++; if (!seen) missed++
  else if (new THREE.Vector3(0, 0, -1).applyQuaternion(seen).z > -0.99) turned++
}
console.log(`gate ${walks} walks, ${turned} turned round, ${missed} not taken in`)
assert.equal(turned + missed, 0)
process.exit(0)
