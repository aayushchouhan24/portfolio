// The others who travel: where they are in the world we are in, as the server tells it ten times a second. In between they glide.
import * as THREE from 'three'
import { label } from '../game/crowd.js'
import { lookOf } from '../world/looks.js'
import { ease } from './stage.js'

const GLIDE = 0.14
export function createMates() {
  const all = new Map(), was = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3(), back = new THREE.Matrix4()
  const drop = id => { const m = all.get(id); if (!m) return; all.delete(id); m.scarf?.mesh.removeFromParent(); m.scarf?.dispose(); m.sign.removeFromParent(); m.sign.material.map.dispose(); m.sign.material.dispose() }
  let place = 0
  const self = {
    /** Who stands before us within reach. way: where we look. */
    before(pos, way, reach) { let best = null, far = reach; for (const m of all.values()) { const x = m.pos.x - pos.x, z = m.pos.z - pos.z, d = Math.hypot(x, z); if (d < far && Math.abs(m.pos.y - pos.y) < 1.8 && (d < 0.7 || (-Math.sin(way) * x - Math.cos(way) * z) / d > 0.2)) { best = m; far = d } } return best },
    me: null, way: 0,   // where we are ourselves, and where our camera looks
    get list() { return [...all.values()] },
    /** Where we are now, as a number. What the server still tells about another place does not count. */
    get place() { return place }, set place(p) { if (p !== place) { place = p; self.clear() } },
    /** rows: [[id, name, x, y, z, turn, what they do], ...], gone: ids. */
    take(where, rows, gone) {
      if (where !== place) return
      gone.forEach(drop)
      for (const [id, name, x, y, z, turn, act] of rows) {
        let m = all.get(id)
        if (m && m.name !== name) { drop(id); m = null }
        if (!m) { const pos = new THREE.Vector3(x, y, z); all.set(id, m = { id, name, pos, from: pos.clone(), to: pos.clone(), t: 1, turn, turned: turn, act, fast: 0, phase: 0, age: 0, sore: 0, look: lookOf(name), tone: 0.03 + id % 4 * 0.09, thick: 1, sign: label(name, '#fff', '#0b0b0f') }) }
        m.from.copy(m.pos); m.to.set(x, y, z); m.t = 0; m.turned = turn; m.act = act   // 9: they fly from station to station, see ACTS in manga.js
        if (m.from.distanceTo(m.to) > (act === 9 ? 24 : 6)) m.pos.copy(m.from.copy(m.to))
      }
    },
    /** parent: what their names hang in. tall: how high above their feet. */
    update(dt, parent, camera, tall) {
      camera.getWorldPosition(eye); parent.updateWorldMatrix(true, false)
      camera.getWorldDirection(look).transformDirection(back.copy(parent.matrixWorld).invert()); self.way = Math.atan2(-look.x, -look.z)
      for (const m of all.values()) {
        was.copy(m.pos); m.age += dt; m.sore -= dt; m.t = Math.min(1, m.t + dt / GLIDE); m.pos.lerpVectors(m.from, m.to, m.t)
        if (dt > 0) m.fast = ease(m.fast, Math.min(14, Math.hypot(m.pos.x - was.x, m.pos.z - was.z) / dt), 9, dt)
        m.turn += Math.atan2(Math.sin(m.turned - m.turn), Math.cos(m.turned - m.turn)) * (1 - Math.exp(-12 * dt))
        if (m.sign.parent !== parent) parent.add(m.sign)
        m.sign.position.copy(m.pos).y += tall; m.sign.material.fog = false; m.sign.visible = was.copy(m.sign.position).applyMatrix4(parent.matrixWorld).distanceTo(eye) < 40
      }
    },
    clear() { for (const id of [...all.keys()]) drop(id) },
  }
  return self
}
