// The ships that bring the others home: where their page has them, ten times a second. In between they glide.
import * as THREE from 'three'
import { createBlockShip } from '../journey/ship.js'

export function createShips(world) {
  const all = new Map(), GLIDE = 0.13
  function drop(id) { const s = all.get(id); if (!s) return; all.delete(id); world.group.remove(s.ship.group); s.ship.dispose() }
  return {
    /** row: [x, y, z, and how it is turned: x, y, z, w], or nothing when it is gone. */
    now(id, row) {
      if (!row) return drop(id)
      let s = all.get(id); const at = new THREE.Vector3().fromArray(row), turn = new THREE.Quaternion().fromArray(row, 3).normalize()
      if (!s) { const ship = createBlockShip(); ship.group.visible = true; ship.group.position.copy(at); ship.group.quaternion.copy(turn); world.group.add(ship.group); all.set(id, s = { ship, from: new THREE.Vector3(), q: new THREE.Quaternion() }) }
      s.from.copy(s.ship.group.position); s.q.copy(s.ship.group.quaternion); Object.assign(s, { at, turn, t: 0 })
    },
    clear() { for (const id of [...all.keys()]) drop(id) },
    update(dt, clock) {
      for (const s of all.values()) {
        const { group, lit } = s.ship; s.t = Math.min(1, s.t + dt / GLIDE)
        group.position.lerpVectors(s.from, s.at, s.t); group.quaternion.slerpQuaternions(s.q, s.turn, s.t)
        lit.value.setRGB(...world.light(...group.position.toArray().map(Math.floor))); s.ship.tick(clock)
      }
    },
    get list() { return [...all.values()].map(s => s.ship.group) },
  }
}
