// What a player may do with their hands. Runs where the world is decided: every wish that comes in is checked against what is really there.
import * as THREE from 'three'
import { BLOCKS, HEAT, ID, LEVEL, SIDES, inside, walk } from './land.js'
import { TREASURES } from './isles.js'
import { GAP, share, acts, BACK, ITEMS, POWER, breakTime, mighty, wear, carried } from './items.js'
import { SHELVES, charms, charmsOf, levelOf, offers } from './charms.js'
import { blocked, cellOf, rayBox, sees, wet } from './body.js'
import { irons } from './looks.js'
import { ninja } from './mobs.js'
import { boxesOf } from './lords.js'

const REACH = 5, ARM = 3.4, SECOND = 40, LATE = 1.3   // LATE: blocks allowed on top, for the way the news takes
const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), whole = Number.isInteger

/** game: { world, ground, mobs, drops, sky, players, quiet }. p: a player of realm.js. Every function returns whether something was done. */
export function createHands(game) {
  const { world, ground, mobs, drops } = game
  const spend = (p, i) => { if (!p.life.god && !--p.slots[i].n) p.slots[i] = null }
  const worn = (p, i, by) => { if (!p.life.god && wear(p.slots, i, by)) p.sfx('broke') }
  /** What we hold is used up and leaves something else in our hand. */
  function become(p, i, id) {
    if (p.life.god) return
    if (!--p.slots[i].n) p.slots[i] = { id, n: 1 }; else { const n = p.take({ id, n: 1 }); if (n) p.drop({ id, n }) }
  }
  const at = (x, y, z) => new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5)
  /** A block they say they look at: { x, y, z, id, face }, or null if it is not there, too far or behind something. */
  function target(p, t) {
    if (!Array.isArray(t) || t.length !== 4 || !t.every(whole) || !SIDES[t[3]]) return null
    const [x, y, z, side] = t, id = world.get(x, y, z), face = SIDES[side].n
    if (!id || LEVEL[id] >= 0 && !BLOCKS[id].wet || HEAT[id] >= 0 || !p.head) return null
    t1.set(x + 0.5 + face[0] * 0.48, y + 0.5 + face[1] * 0.48, z + 0.5 + face[2] * 0.48)
    if (Math.max(0, p.head.distanceTo(at(x, y, z)) - 0.87) > REACH + LATE) return null
    // some way to it has to be clear: past its middle or past the side they name
    const clear = to => { const d = t2.copy(to).sub(p.head), far = d.length(); return !walk(p.head.toArray(), d.divideScalar(far || 1).toArray(), far, (i, j, k) => (i !== x || j !== y || k !== z) && (b => !b.soft && !b.see && !b.boxes)(BLOCKS[world.get(i, j, k)])) }
    if (!clear(t1) && !clear(at(x, y, z)) && ![[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]].some(([a, b]) => clear(new THREE.Vector3(x + 0.5 + (face[0] ? face[0] * 0.48 : a), y + 0.5 + (face[1] ? face[1] * 0.48 : face[0] ? a : b), z + 0.5 + (face[2] ? face[2] * 0.48 : b))))) return null
    return { x, y, z, id, face }
  }
  const mobAt = (p, id) => { const m = mobs.list.find(m => m.uid === id); return m && !m.dying && m.pos.distanceTo(p.me.pos) < ARM + LATE + 1.5 + m.half ? m : null }
  /** The source of water or lava they look at, if nothing solid is before it. */
  function source(p) {
    let is = null
    walk(p.head.toArray(), p.aim.toArray(), REACH, (x, y, z) => { const id = world.get(x, y, z); if (!LEVEL[id] || !HEAT[id]) { is = [x, y, z, id]; return true } return !!id && !BLOCKS[id].soft })
    return is
  }
  /** Seconds a block takes them, as they stand now. */
  const needs = (p, id) => { const t = breakTime(id, p.slots[p.slot]); return p.life.god && t < Infinity ? 0 : t * (wet(world, p.head) ? 5 : 1) * (p.firm || wet(world, p.me.pos, 0.4) || BLOCKS[cellOf(world, p.me.pos, 0.2)].climb ? 1 : 5) }
  const nobody = p => (x, y, z) => !game.players.some(({ me: { pos, half, tall } }) => x + 1 > pos.x - half && x < pos.x + half && z + 1 > pos.z - half && z < pos.z + half && y + 1 > pos.y + 0.05 && y < pos.y + tall) && !mobs.list.some(m => x + 1 > m.pos.x - m.half && x < m.pos.x + m.half && z + 1 > m.pos.z - m.half && z < m.pos.z + m.half && y + 1 > m.pos.y && y < m.pos.y + m.tall)

  /** Throws the line out, or pulls it in with whatever is on it. */
  function fish(p, i) {
    if (p.line && mobs.list.includes(p.line)) {
      const { line } = p, r = Math.random() ** (1 / (1 + 0.5 * levelOf(p.slots[i], 'luckofthesea')))
      p.line = null; line.pos.y = -9; game.sfx('swing', 1, p.head)
      if (line.bite > 0) {
        const id = r < 0.5 ? 'cod' : r < 0.78 ? 'salmon' : r < 0.9 ? ['leather', 'bone', 'string', 'bowl', 'rottenflesh', 'waterbottle'][Math.floor(Math.random() * 6)] : ['emerald', 'lapis', 'goldnugget', 'enderpearl', 'bow', 'book'][Math.floor(Math.random() * 6)], n = p.take({ id, n: 1 })
        if (n) p.drop({ id, n })
        p.life.gain(1 + Math.floor(Math.random() * 6)); p.sfx('pickup'); p.tell('say', `You caught: ${ITEMS[id].name}`)
        worn(p, i, 1)
      }
      return true
    }
    let on = null
    walk(p.head.toArray(), p.aim.toArray(), 16, (x, y, z) => { const id = world.get(x, y, z); if (LEVEL[id] >= 0) { while (LEVEL[world.get(x, y + 1, z)] >= 0) y++; on = [x + 0.5, y + 0.8, z + 0.5]; return true } return !!id && !BLOCKS[id].soft })
    if (!on) { p.tell('say', 'Look at the water to fish'); return false }
    p.line = mobs.add('bobber', ...on, { by: p, wait: (4 + Math.random() * 12) / (1 + levelOf(p.slots[i], 'lure')), bite: 0 }); game.sfx('splash', 0.4, at(...on)); return true
  }
  const later = []   // blows that land when their picture does
  /** The powers of the great lords. Only monsters feel them. */
  function power(p, id, two = false) {
    if (two && id === 'grimoire') return leap(p)
    const small = id.startsWith('true') ? id.slice(4) : null; if (small && !two) return power(p, small)
    const from = p.head.clone(), aim = p.aim.clone(), foes = list => mobs.list.filter(m => m.kind.sees && !m.dying && !m.sleeps && !m.hid && list(m)), hurt = (m, n, hard = 0, way = -1, more = share(n)) => mobs.hurt(m, n + m.kind.hp * more / 100, t1.copy(from).sub(m.pos).setY(0).normalize().multiplyScalar(way), hard, p), { fx } = game
    const end = from.clone(), solid = () => !BLOCKS[world.get(Math.floor(end.x), Math.floor(end.y), Math.floor(end.z))].soft
    const mid = m => m.pos.clone().setY(m.pos.y + m.tall / 2), reach = far => { for (let n = 0; n < far * 2 && !solid(); n++) end.addScaledVector(aim, 0.5); return end.distanceTo(from) }
    /** Who stands within `wide` of the way we look. */
    const along = (far, wide) => foes(m => { const d = mid(m).sub(from), on = Math.max(0, Math.min(far, d.dot(aim))); return d.addScaledVector(aim, -on).length() < wide + m.half })
    /** Who stands around a place, by the nearest part of them. */
    const around = (at, r) => foes(m => boxesOf(m).some(b => Math.hypot(b.pos.x - at.x, Math.max(0, Math.abs(b.pos.y + b.tall / 2 - at.y) - b.tall / 2), b.pos.z - at.z) < r + b.half))
    const { pos } = p.me, x = -Math.sin(p.yaw), z = -Math.cos(p.yaw), numb = (m, s) => { if (!m.kind.lord) m.numb = s }, frozen = (m, s) => { numb(m, s); if (!m.kind.lord) for (let n = 1.2; n < s - 0.5; n += 1.2) soon(n, () => { if (alive(m)) fx('freeze', m.pos.x, m.pos.y - 0.1, m.pos.z, 0.9) }) }   // one sees that the ice still holds
    /** Who stands ahead of us on the ground, so far and so wide. */
    const ahead = (far, wide, more = 0, X = x, Z = z) => foes(m => { const i = m.pos.x - pos.x, k = m.pos.z - pos.z, on = i * X + k * Z; return on > -1 && on < far && Math.abs(m.pos.y - pos.y) < 5 && Math.abs(i * Z - k * X) < wide + on * more + m.half })
    const soon = (secs, what) => later.push({ at: game.time + secs, p, what }), alive = m => !m.dying && mobs.list.includes(m)
    /** The ground under a place, or null if there is none near. */
    const floorAt = (i, h, k) => { for (let y = Math.floor(h) + 2; y > h - 5 && y > 1; y--) if (!BLOCKS[world.get(Math.floor(i), y - 1, Math.floor(k))].soft && BLOCKS[world.get(Math.floor(i), y, Math.floor(k))].soft && BLOCKS[world.get(Math.floor(i), y + 1, Math.floor(k))].soft) return y; return null }
    if (id === 'partsakura') {
      if (two) { for (const o of game.players) if (o === p || p.group && o.group === p.group && o.awake && !o.life.dead && o.me.pos.distanceTo(pos) < 14) { o.life.hp = Math.min(20, o.life.hp + 8); const q = o.me.pos; fx('healing', q.x + 0.5, q.y, q.z + 0.5, q.x - 0.5, q.y, q.z - 0.5); if (o !== p) o.tell('say', `${p.name} heals you`) } game.sfx('level', 0.6, from); return true }
      const spot = pos.clone().set(pos.x + x * 2.4, pos.y, pos.z + z * 2.4); game.sfx('whoosh', 0.8, from); soon(0.3, () => { fx('slam', spot.x, spot.y, spot.z, 7, 9); fx('blast', spot.x, spot.y + 0.4, spot.z, 2.4, 9); game.sfx('boom', 1, spot); game.sfx('rock', 0.8, spot); for (const m of around(spot, 6)) hurt(m, 17, 1.2) }); return true
    }
    if (id === 'partsai') {
      if (two) { fx('inkbird', pos.x, pos.y, pos.z, x, z, 18); game.sfx('swing', 1, from); for (const m of ahead(18, 2.4)) soon(0.15 + m.pos.distanceTo(pos) / 28, () => { if (!alive(m)) return; hurt(m, 11, 0.1); numb(m, 6); fx('burst', m.pos.x, m.pos.y + 1, m.pos.z, 8, 1.4) }); return true }
      fx('inklions', pos.x, pos.y, pos.z, x, z, 15); game.sfx('dragon.roar', 0.5, from); for (const m of ahead(15, 2.8)) soon(0.12 + m.pos.distanceTo(pos) / 17, () => { if (alive(m)) { hurt(m, 13, 0.7); fx('burst', m.pos.x, m.pos.y + 1, m.pos.z, 8, 1); game.sfx('smack', 0.8, m.pos) } }); return true
    }
    if (id === 'clonescroll' || id === 'partnaruto') {   // two: they step out of the smoke; 'all': every one of them strikes with us, and they are gone
      if (two === true) { mobs.split(p, 4, 20); game.sfx('whoosh', 1, from); p.tell('clones', mobs.shadows(p).length, 20); return true }
      const drill = (m, n, big, way) => {   // it bores for a moment before it throws them
        const at = mid(m); if (m.tall > 3) at.y = Math.max(m.pos.y + 0.6, Math.min(at.y, pos.y + 1.4)); at.x -= way[0] * m.half; at.z -= way[1] * m.half; fx('rasenhit', at.x, at.y, at.z, ...way, big); game.sfx('smack', 0.9, at); if (!m.kind.lord) m.numb = Math.max(m.numb || 0, 0.4)
        soon(0.3, () => { game.sfx('boom', big > 1.3 ? 0.9 : 0.5, at); if (alive(m)) { m.sore = 0; hurt(m, n, 0.9) } if (big > 1) for (const o of around(at, 1.8)) if (o !== m) hurt(o, 15, 0.9) })
      }
      /** It grows in our own hand; then we shoot at them, and it is theirs as soon as we are there. find: whom. */
      const strike = (secs, big, n, find) => {
        p.spin(secs, big); game.sfx('charge', 0.8, from); soon(secs, () => {
          if (p.life.dead) return p.spin(0); const m = find(), far = m ? m.pos.distanceTo(pos) || 1 : 4; p.knock = Math.max(p.knock, 0.9); p.legs += far / 5; p.tell('lunge', m?.uid || 0, 0.26); game.sfx('whoosh', 1, pos); fx('rasenrush', pos.x, pos.y, pos.z, m ? (m.pos.x - pos.x) / far : -Math.sin(p.yaw), m ? (m.pos.z - pos.z) / far : -Math.cos(p.yaw), far, big)
          const seek = left => soon(0.05, () => { const i = m ? m.pos.x - pos.x : 0, k = m ? m.pos.z - pos.z : 0, d = Math.hypot(i, k) || 1; if (m && alive(m) && d < m.half + 2.1 && Math.abs(m.pos.y - pos.y) < m.tall + 2) { p.spin(0); drill(m, n, big, [i / d, k / d]) } else if (left) seek(left - 1); else { const X = -Math.sin(p.yaw), Z = -Math.cos(p.yaw); p.spin(0); fx('rasenhit', pos.x + X * 1.3, pos.y + 1.2, pos.z + Z * 1.3, X, Z, big) } }); seek(m ? 14 : 5)
        })
      }
      if (two === 'all') {   // they stand around whom we look at, one after the other drives his home, and the last and largest is ours
        const all = mobs.shadows(p), m = around(pos, 16).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0]; p.tell('clones', 0, 0)
        if (!m) { for (const c of all) mobs.vanish(c); p.tell('say', 'Nobody to strike'); return true }
        const way = Math.atan2(pos.z - m.pos.z, pos.x - m.pos.x); p.safe = Math.max(p.safe, game.time + 3)
        all.forEach((c, n) => {
          const a = way + 1 + (n + 0.5) / all.length * 4.28, r = m.half + 3.6, x = m.pos.x + Math.cos(a) * r, z = m.pos.z + Math.sin(a) * r, y = floorAt(x, m.pos.y + 1, z) ?? m.pos.y, late = 0.75 + n * 0.24; for (const [i, j, k] of [c.pos.toArray(), [x, y, z]]) fx('poof', i, j, k, 0.8); c.pos.set(x, y, z); c.high = y; c.numb = 5; c.yaw = Math.atan2(-(m.pos.x - x), -(m.pos.z - z)); game.spin(c, late, 0.85)
          for (const k of [0.3, 0.45, 1]) soon(late + k * 0.12, () => { c.pos.lerp(m.pos, Math.max(0, 1 - (m.half + 0.9) / c.pos.distanceTo(m.pos)) * k) }); soon(late + 0.14, () => { game.spin(c, 0); if (alive(m)) drill(m, 7, 0.85, [-Math.cos(a), -Math.sin(a)]) }); soon(late + 0.5, () => mobs.vanish(c))
        }); strike(0.8 + all.length * 0.24, 1.7, 24, () => alive(m) ? m : null); return true
      }
      strike(0.6, 1, 15, () => { const X = -Math.sin(p.yaw), Z = -Math.cos(p.yaw); return ahead(10, 1.2, 0.12, X, Z).filter(m => sees(world, p.head, mid(m))).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0] }); return true
    }
    const aimed = far => { const { mob } = mobs.along(from, aim, far, null) || {}; if (mob) end.copy(mid(mob)); else { reach(far); end.addScaledVector(aim, -0.4) } return end }
    /** The same, on the ground, and rather on a foe ahead than on the empty air beside it. */
    const landing = far => { const { mob } = mobs.along(from, aim, far, null) || {}, m = mob || ahead(far, 2.6).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0]; if (m) end.copy(mid(m)); else aimed(far); while (end.y > 1 && !solid()) end.y -= 0.5; end.y = Math.floor(end.y) + 1; return end }
    /** They are this beast now, for so many seconds. still: 1: it stands where it is, 2: it shoots ahead, as in play.js. */
    const turn = (what, secs, big = 0, still = 1) => { if (p.form?.what !== what || p.form.till < game.time) fx('change', pos.x, pos.y, pos.z, big); p.become(what, secs, still) }
    if (small) {   // what only the true fruits can do
      const beat = (secs, who, n, push, more) => soon(secs, () => { for (const m of who()) if (alive(m)) { hurt(m, n, push); more?.(m) } }), i = pos.x, j = pos.y, k = pos.z, spot = pos.clone(), all = list => () => list
      if (small === 'flamefruit') { landing(20); const to = end.clone(); fx('firetower', to.x, to.y, to.z); game.sfx('fire', 1, from); for (const [s, n] of [[0.35, 9], [1, 7]]) { soon(s, () => game.sfx('dragonfire', 0.9, to)); beat(s, () => around(to, 4), n, 0.3, m => mobs.ignite(m, 5, p)) } }
      else if (small === 'icefruit') { fx('icebird', i, j, k, x, z, 18); game.sfx('ice', 1, from); for (const m of ahead(18, 2.4)) beat(0.15 + m.pos.distanceTo(pos) / 28, all([m]), 11, 0.2, m => frozen(m, 7)) }
      else if (small === 'sparkfruit') { const near = around(pos, 15); for (let n = 0; n < 9; n++) soon(0.1 + n * 0.15, () => { const m = n % 3 < 2 && near.filter(alive)[n % (near.length || 1)], a = Math.random() * 6.283, l = 3 + Math.random() * 7, to = m ? m.pos.clone() : at(i + Math.cos(a) * l - 0.5, 0, k + Math.sin(a) * l - 0.5); if (!m) to.y = floorAt(to.x, j, to.z) ?? j; fx('strike', to.x, to.y, to.z, 4, 2); if (n % 2 === 0) game.sfx('thunder', 0.8, to); for (const o of around(to, 2)) hurt(o, 9, 0.2) }) }
      else if (small === 'smilefruit') { p.become('lion', 1.5, 1); fx('lionroar', i, j, k, x, z); soon(0.35, () => game.sfx('dragon.roar', 1, from)); beat(0.4, () => ahead(12, 2.6, 0.35), 12, 1.5, m => soon(0.5, () => { if (alive(m)) numb(m, 5) })) }
      else if (small === 'ancientfruit') { p.become('spino', 1.4, 1); fx('tailsweep', i, j, k, x, z); game.sfx('whoosh', 1, from); soon(0.42, () => game.sfx('slam', 0.8, spot)); beat(0.42, () => around(spot, 7), 14, 1.3) }
      else if (small === 'bladefruit') { fx('bladering', i, j, k); for (const s of [0.15, 0.8, 1.45, 2.1]) { soon(s, () => game.sfx('blade', 0.7, spot)); beat(s, () => around(spot, 4.8), 6, 0.3) } }
      else if (small === 'thornfruit') { fx('thornrow', i, j, k, x, z, 18); game.sfx('rock', 1, from); for (const m of ahead(18, 1.8)) beat(0.08 + m.pos.distanceTo(pos) / 34, all([m]), 14, 0.6) }
      else if (small === 'waxfruit') { fx('waxfist', i, j, k, x, z); game.sfx('spit', 1, from); soon(0.4, () => game.sfx('slam', 1, spot)); beat(0.4, () => ahead(9.5, 2), 15, 1.4) }
      else if (small === 'bombfruit') { let h = j; for (let n = 0; n < 5; n++) { const a = i + x * (3 + n * 3), b = k + z * (3 + n * 3), y = floorAt(a, h, b); if (y === null) { if (!n) { p.tell('say', 'Look where there is room'); return false } break } h = y; const to = new THREE.Vector3(a, y, b); soon(n * 0.17, () => { fx('blast', a, y + 0.6, b, 2.8, 1); game.sfx('boom', 0.8, to); for (const m of around(to, 3.2)) hurt(m, 12, 0.6) }) } }
      else if (small === 'kilofruit') { fx('feather', i, j, k); game.sfx('whoosh', 0.8, from); for (const [name, s] of [['slowfalling', 0], ['jumpboost', 3], ['speed', 1]]) p.life.effect(name, 12, s) }
      else if (small === 'molefruit') { turn('mole', 1.3); fx('moleclaws', i, j, k, x, z); game.sfx('rock', 1, from); soon(0.32, () => game.sfx('blade', 1, spot)); beat(0.34, () => ahead(7, 3), 15, 0.9) }
      else { fx('slap', i, j, k, x, z); game.sfx('cast', 1, from); soon(0.5, () => game.sfx('slam', 0.9, spot)); beat(0.5, () => ahead(9, 4), 13, 1.5) }
      return true
    }
    if (id === 'thunderfruit' && two) {
      const last = from.clone(); for (let n = 0; n < 60; n++) { end.addScaledVector(aim, 0.25); if (solid()) break; last.copy(end) }
      const far = last.distanceTo(from); if (far < 2) { p.tell('say', 'Too close: look further away'); return false }
      const hit = along(far, 1.4); if (!p.warp(last, 'thunder', ['bolt'])) { p.tell('say', 'No room to stand there'); return false }
      fx('boltstep', from.x, from.y - 0.6, from.z, last.x, last.y - 0.6, last.z); soon(0.34, () => { for (const m of hit) if (alive(m)) hurt(m, 11, 0.4, -1) })
    } else if (id === 'dragonfruit' && two) {
      turn('dragon', 2.2, 1); fx('dragonrise', pos.x, pos.y, pos.z, 8); game.sfx('dragonfire', 1, from); game.sfx('rock', 1, from); const spot = pos.clone()
      soon(0.85, () => game.sfx('dragon.roar', 1, spot)); soon(1, () => { game.sfx('boom', 0.8, spot); for (const m of around(spot, 8)) { hurt(m, 13, 0.9); mobs.ignite(m, 5, p) } })
    } else if (id === 'darkfruit' && two) {
      const far = reach(12); fx('seaquake', from.x + aim.x * 0.6, from.y - 0.3 + aim.y, from.z + aim.z * 0.6, end.x, end.y, end.z); game.sfx('boom', 0.9, from); game.sfx('rock', 1, from); for (const m of along(far, 3.2)) hurt(m, 13, 1.5)
    } else if (id === 'sandfruit' && two) {
      fx('spada', pos.x, pos.y, pos.z, x, z, 18); game.sfx('blade', 1, from); game.sfx('sandstorm', 0.7, from); for (const m of ahead(18, 1.4, 0.16)) hurt(m, 13, 0.6)
    } else if (id === 'pterafruit' && two) {
      turn('ptera', 1.6); fx('firewings', pos.x, pos.y, pos.z, x, z); game.sfx('dragonfire', 1, from); p.life.effect('resistance', 8, 1); const spot = pos.clone()
      soon(0.45, () => { game.sfx('boom', 0.9, spot); for (const m of around(spot, 8)) { hurt(m, 13, 1.2); mobs.ignite(m, 5, p) } })
    } else if (id === 'pterafruit') {
      turn('ptera', 1.35, 0, 2); p.knock = Math.max(p.knock, 1.2); fx('pteradive', pos.x, pos.y, pos.z, x, z); game.sfx('dragon.roar', 0.9, from); game.sfx('whoosh', 1, from); soon(0.5, () => game.sfx('dragonfire', 1, from))
      for (const m of ahead(15, 3)) soon(0.08 + m.pos.distanceTo(pos) / 13, () => { if (alive(m)) { hurt(m, 14, 0.7); mobs.ignite(m, 5, p) } })
    } else if (id === 'brachiofruit' && two) {
      const far = reach(24), hit = along(far, 1.8), to = end.clone(); turn('brachio', 1.65, 1); fx('dinobeam', pos.x, pos.y, pos.z, to.x, to.y, to.z); game.sfx('dragon.roar', 0.7, from)
      soon(0.42, () => game.sfx('beam', 1, from)); soon(0.7, () => { game.sfx('boom', 0.7, to); for (const m of hit) if (alive(m)) hurt(m, 14, 0.5) })
    } else if (id === 'brachiofruit') {
      turn('brachio', 1.6, 1); fx('neckslam', pos.x, pos.y, pos.z, x, z); game.sfx('dragon.roar', 1, from); const hit = ahead(11, 2.6), to = pos.clone(); to.x += x * 7; to.z += z * 7
      soon(0.62, () => { game.sfx('slam', 1, to); game.sfx('boom', 0.6, to); for (const m of hit) if (alive(m)) hurt(m, 17, 1.2) })
    } else if (id === 'soulfruit' && two) {
      const near = around(pos, 11).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos)); fx('souls', pos.x, pos.y, pos.z, ...near.slice(0, 8).flatMap(m => mid(m).toArray())); game.sfx('darkness', 0.8, from)
      soon(0.3, () => { game.sfx('cast', 1, from); for (const m of near) if (alive(m)) hurt(m, 13, 0.1) }); if (near.length) soon(1.1, () => { if (!p.life.dead) p.life.hp = Math.min(20, p.life.hp + Math.min(8, near.length * 2)); p.sfx('level') })
    } else if (id === 'soulfruit') {
      const to = landing(24).clone(); fx('homies', pos.x, pos.y, pos.z, to.x, to.y, to.z, x, z); game.sfx('fire', 1, from)
      soon(0.75, () => { game.sfx('boom', 1, to); for (const m of around(to, 4.2)) { hurt(m, 10, 0.5); mobs.ignite(m, 4, p) } }); soon(1.4, () => { game.sfx('thunder', 1, to); for (const m of around(to, 4.6)) hurt(m, 8, 0.3) })
    } else if (id === 'thunderfruit') {
      const { mob } = mobs.along(from, aim, 28, null) || {}; if (mob) end.copy(mob.pos); else reach(28)
      fx('thunder', end.x, end.y, end.z, from.x + aim.x, from.y - 0.3, from.z + aim.z); game.sfx('thunder', 1, end); for (const m of foes(m => m.pos.distanceTo(end) < 4 + m.half)) hurt(m, 14, 0.3)
    } else if (id === 'dragonfruit') {
      const far = reach(18); turn('dragon', 1.5, 1); fx('dragonfire', from.x + aim.x, from.y - 0.4 + aim.y, from.z + aim.z, end.x, end.y, end.z); game.sfx('dragonfire', 1, from)
      for (const m of along(far, 1.6)) { hurt(m, 12, 0.4); mobs.ignite(m, 4, p) }
    } else if (id === 'darkfruit') {
      fx('darkness', from.x, p.me.pos.y, from.z, 11); game.sfx('darkness', 1, from); for (const m of foes(m => m.pos.distanceTo(p.me.pos) < 11)) hurt(m, 12, 0.7, 1)
    } else if (id === 'sandfruit') {
      fx('sandstorm', pos.x, pos.y, pos.z, x, z, 15); game.sfx('sandstorm', 1, from)
      for (const m of ahead(15, 2.4, 0.12)) hurt(m, 11, 0.9)
    } else if (id === 'grimoire') {
      const near = foes(m => m.pos.distanceTo(p.me.pos) < 20 + m.half).sort((a, b) => a.pos.distanceTo(from) - b.pos.distanceTo(from)).slice(0, 5), c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = [from.x + c * 0.8 - s * 0.7, from.y - 0.5, from.z - s * 0.8 - c * 0.7]   // out of the open book
      game.sfx('swords', 1, from); reach(14)
      for (let n = 0; n < 5; n++) { const m = near[n % near.length], to = m ? mid(m) : end.clone().add(t1.set((n - 2) * c, Math.abs(n - 2) * 0.3, -(n - 2) * s)); fx('sword', ...at, to.x, to.y, to.z, n * 0.07, n - 2) }
      near.forEach((m, i) => { const k = Math.ceil((5 - i) / near.length); hurt(m, 5 * k, 0.3, -1, share(5) * k) })
    } else if (id === 'flamefruit') { aimed(24); fx('fireball', from.x + aim.x * 0.8, from.y - 0.3 + aim.y, from.z + aim.z * 0.8, end.x, end.y, end.z, 2.8); game.sfx('fire', 1, from); game.sfx('boom', 0.7, end); for (const m of around(end, 3.6)) { hurt(m, 12, 0.6); mobs.ignite(m, 5, p) }
    } else if (id === 'icefruit') { fx('icefield', pos.x, pos.y, pos.z, 8); game.sfx('ice', 1, from); for (const m of around(pos, 8)) { hurt(m, 12, 0.1); frozen(m, 8) }
    } else if (id === 'sparkfruit') {
      const left = around(pos, 18), at = from.clone().addScaledVector(aim, 0.8); at.y -= 0.3; game.sfx('zap', 1, from); if (!left.length) { reach(16); fx('chain', at.x, at.y, at.z, end.x, end.y, end.z, 0) }
      for (let n = 0; n < 6 && left.length; n++) { left.sort((a, b) => mid(a).distanceTo(at) - mid(b).distanceTo(at)); const m = left.shift(), to = mid(m); fx('chain', at.x, at.y, at.z, to.x, to.y, to.z, n * 0.09); at.copy(to); hurt(m, 10, 0.2) }
    } else if (id === 'smilefruit' || id === 'ancientfruit') {   // they are the animal now: it runs ahead and bites. Its strength stays with them for a while
      const big = id === 'ancientfruit', secs = big ? 15 : 20, met = new Set(), wide = big ? 3.4 : 2.6
      p.become(big ? 'spino' : 'lion', 1.6); fx('change', pos.x, pos.y, pos.z, big ? 1 : 0); game.sfx('dragon.roar', big ? 1 : 0.7, from)
      for (const [name, s] of big ? [['resistance', 1], ['strength', 1]] : [['speed', 1], ['strength', 1], ['jumpboost', 1]]) p.life.effect(name, secs, s)
      p.knock = Math.max(p.knock, 1.2); for (const s of [0.1, 0.35, 0.5, 0.65, 0.8]) soon(s, () => { for (const m of around(pos, wide)) if (!met.has(m)) { met.add(m); hurt(m, big ? 8 : 7, 0.6) } })
      soon(0.95, () => { const a = -Math.sin(p.yaw), b = -Math.cos(p.yaw), end = pos.clone(); end.x += a * 1.8; end.z += b * 1.8; fx('pounce', pos.x, pos.y, pos.z, a, b, big ? 1 : 0); game.sfx('slam', big ? 1 : 0.7, pos); for (const m of around(end, big ? 5.5 : 3.8)) hurt(m, big ? 10 : 8, 1) })
    } else if (id === 'bladefruit') { const far = reach(18); fx('blades', from.x, from.y - 0.4, from.z, aim.x, aim.y, aim.z, far); game.sfx('blade', 1, from); for (const m of along(far, 1.8)) hurt(m, 14, 0.4)
    } else if (id === 'thornfruit') { fx('thorns', pos.x, pos.y, pos.z, 6); game.sfx('rock', 1, from); for (const m of around(pos, 6)) hurt(m, 11, 0.6)
    } else if (id === 'waxfruit') {
      landing(14); const { y } = end; fx('waxpour', from.x + aim.x * 0.8, from.y - 0.4 + aim.y, from.z + aim.z * 0.8, end.x, y, end.z, 4); game.sfx('spit', 1, from)
      soon(0.38, () => { game.sfx('spit', 1, end); for (const m of around(end, 4.2).slice(0, 8)) { hurt(m, 8, 0); if (m.dying) continue; numb(m, 11); fx('waxed', m.pos.x, m.pos.y, m.pos.z, m.half, m.tall, m.kind.lord ? 1.2 : 10.4) } })
    } else if (id === 'bombfruit') { aimed(20); fx('blast', end.x, end.y, end.z, 4, 1); game.sfx('boom', 1, end); for (const m of around(end, 4.6)) hurt(m, 16, 1.1)
    } else if (id === 'kilofruit') {
      landing(16); let h = 0; const free = (i, y, k) => BLOCKS[world.get(Math.floor(i), Math.floor(y), Math.floor(k))].soft; while (h < 10 && free(end.x, end.y + h + 5, end.z) && free(pos.x, pos.y + h + 2, pos.z)) h++
      h = Math.max(3, h); game.sfx('whoosh', 1, from); p.warp(t2.copy(end).setY(end.y + 0.1).clone(), 'whoosh', ['kilo', h]); fx('kilo', end.x, end.y, end.z, h); soon(0.9, () => { game.sfx('slam', 1, end); game.sfx('boom', 0.6, end); for (const m of around(end, 5.5)) hurt(m, 17, 0.8) })
    } else if (id === 'molefruit') {   // under the ground as far as it goes, and up between them
      const near = ahead(12, 2.4).sort((a, b) => b.pos.distanceTo(pos) - a.pos.distanceTo(pos))[0], want = near ? Math.max(3, near.pos.distanceTo(pos)) : 11, way = [[pos.x, pos.y, pos.z]]; let y = pos.y
      for (let n = 1; n <= want; n++) { const i = pos.x + x * n, k = pos.z + z * n, h = floorAt(i, y, k); if (h === null || Math.abs(h - y) > 3) break; y = h; way.push([i, h, k]) }
      const a = pos.clone(), hit = ahead(way.length, 1.8); let to = null; while (way.length > 1 && !to) { const [i, h, k] = way.pop(); if (p.warp(new THREE.Vector3(i, h + 0.1, k), 'rock', ['mole'])) to = new THREE.Vector3(i, h, k) }
      to ||= a; p.become('mole', 2.05, 1); fx('burrow', a.x, a.y, a.z, to.x, to.y, to.z); game.sfx('rock', 1, a); soon(0.6, () => { for (const m of hit) if (alive(m)) hurt(m, 4, 0.2) }); soon(0.88, () => { game.sfx('slam', 0.8, to); for (const m of around(to, 4.6)) hurt(m, 13, 1) })
    } else if (id === 'handfruit') {
      const near = around(pos, 9).sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos)), i = near[0]?.pos.x ?? pos.x + x * 6, k = near[0]?.pos.z ?? pos.z + z * 6, y = near[0]?.pos.y ?? floorAt(i, pos.y, k) ?? pos.y, to = at(i - 0.5, y, k - 0.5).clone().setY(y)
      fx('arms', pos.x, pos.y, pos.z, 8, i, y, k); game.sfx('cast', 1, from); for (const m of near.slice(0, 6)) { numb(m, 7); fx('grip', m.pos.x, m.pos.y, m.pos.z, m.half, m.tall, m.kind.lord ? 4 : 7) } soon(0.98, () => { game.sfx('slam', 0.9, to); for (const m of near) if (alive(m)) hurt(m, m.pos.distanceTo(to) < 4.5 ? 13 : 7, 0) })
    } else {
      fx('sandburst', from.x, p.me.pos.y, from.z, 8, irons(p.name)); game.sfx('sand', 1, from); p.life.effect('resistance', 8, 1); for (const m of foes(m => m.pos.distanceTo(p.me.pos) < 8)) hurt(m, 10, 1.1)
    }
    return true
  }
  /** The second thing the book can do: one is where one looks, up to 24 blocks away. */
  function leap(p) {
    const at = p.head.clone(), last = at.clone()
    for (let n = 0; n < 96; n++) { at.addScaledVector(p.aim, 0.25); if (!BLOCKS[world.get(Math.floor(at.x), Math.floor(at.y), Math.floor(at.z))].soft) break; last.copy(at) }
    if (last.distanceTo(p.head) < 2) { p.tell('say', 'Too close: look further away'); return false }
    return p.warp(last, true, ['leaf']) || (p.tell('say', 'No room to stand there'), false)
  }
  /** Into the clone one looks at, or the nearest: we stand where it stood, and it where we did. */
  function trade(p, all) {
    const at = m => { const d = m.pos.clone().setY(m.pos.y + 1).sub(p.head), far = d.length() || 1; return d.dot(p.aim) / far - far / 60 }, to = all.sort((a, b) => at(b) - at(a))[0], was = p.me.pos.clone(), there = to.pos.clone()
    if (!p.warp(there, 'whoosh', ['leaf'])) return p.tell('say', 'No room to stand there'), false
    to.pos.copy(was); to.high = was.y; for (const q of [was, there]) game.fx('poof', q.x, q.y, q.z, 1); return true
  }
  /** How long the hands need for their signs, before anything happens. */
  const SIGNS = { cross: 0.5, seal: 0.45 }
  /** One attack after the other, whatever they come from. */
  const tooSoon = (p, o) => o.strikes && !p.life.god && game.time - (p.lastPower ?? -99) < GAP - 0.3
  function unleash(p, id, low = p.pose === 'sneak') {   // low: the second thing it can do
    const it = ITEMS[id]?.power; if (!it || p.life.dead) return false
    if (id === 'clonescroll' || id === 'partnaruto') { const all = mobs.shadows(p); if (all.length) { if (!p.once('shadow', 0.4)) return false; if (!low) { const did = power(p, id, 'all'); if (did) { p.pose_('palm'); p.lastPower = game.time } return did } p.pose_('cross'); return trade(p, all) } }
    const two = low && !!it.second, o = two ? it.second : it; if (tooSoon(p, o)) return false
    const did = p.once(two ? `${id}2` : id, p.life.god ? 0.25 : o.every - 0.3) && (SIGNS[o.pose] ? !!later.push({ at: game.time + SIGNS[o.pose], p, what: () => p.life.dead || power(p, id, two) }) : power(p, id, two)); if (did) { p.pose_(o.pose); if (o.strikes) p.lastPower = game.time } return did
  }
  const quiver = p => [SECOND, ...Array(36).keys()].find(n => p.slots[n]?.id === 'arrow')
  function item(p, i, first, target) {
    const { id } = p.slots[i], it = ITEMS[id]
    if (it.tool?.kind === 'hoe' && target && ground.till(target)) { worn(p, i, 1); return true }
    if (it.crop && target && ground.sow(it.crop, target)) { spend(p, i); return true }
    if (!first && !it.block) return false
    if (id === 'enderpearl') { if (!p.once('pearl', 1)) return false; drops.arrow(t1.copy(p.head).addScaledVector(p.aim, 0.3), p.aim.clone().multiplyScalar(24), 0, p, true); game.sfx('swing', 1, p.head); spend(p, i); return true }
    if (it.power?.eaten && ITEMS[p.slots[POWER]?.id]?.part) { p.tell('say', `Not while you are ${ITEMS[p.slots[POWER].id].name}`); return false }
    if (it.power?.eaten) { [p.slots[POWER], p.slots[i]] = [p.slots[i], p.slots[POWER]]; p.sfx('pickup'); p.tell('say', `${it.name} eaten. R: ${it.power.short}${it.power.second ? `, X: ${it.power.second.short}` : ''}`); return true }
    if (it.power) return unleash(p, id)
    if (it.once) { if (tooSoon(p, it.once) || !p.once('fruit', p.life.god ? 0.25 : 0.9)) return false; p.sfx('eat'); power(p, id); if (it.once.strikes) p.lastPower = game.time; p.pose_(it.once.pose); spend(p, i); return true }   // one bite, once
    if (id === 'rocket' || id === 'firework') { if (p.pose !== 'glide' || !p.once('rocket', 0.5)) return false; game.sfx('rocket', 1, p.head); world.burst(p.head.x - 0.5, p.head.y - 0.5, p.head.z - 0.5, 0, 16, () => [1, 0.75, 0.4], 1); if (id === 'firework') spend(p, i); return true }
    if (id === 'boat') {
      let on = null
      walk(p.head.toArray(), p.aim.toArray(), REACH, (x, y, z, face) => { const id = world.get(x, y, z); if (LEVEL[id] >= 0 && HEAT[id] < 0) { while (LEVEL[world.get(x, y + 1, z)] >= 0) y++; on = [x + 0.5, y + 0.75, z + 0.5]; return true } if (!id || BLOCKS[id].soft) return false; if (face?.[1] === 1) on = [x + 0.5, y + 1.01, z + 0.5]; return true })
      if (!on || blocked(world, { x: on[0], y: on[1], z: on[2] }, 0.62, 0.56)) return false
      const boats = mobs.list.filter(m => m.kind.boat), old = boats.length > 40 && boats.find(m => !m.rider && !game.players.some(o => o.me.pos.distanceTo(m.pos) < 48))
      if (old) old.pos.y = -9; else if (boats.length > 60) return false   // the oldest one that nobody is near makes room
      mobs.add('boat', ...on, { yaw: p.yaw }); game.sfx.block(ID.planks, 0.7, 'break', at(...on)); spend(p, i); return true
    }
    if (id === 'fishingrod') return fish(p, i)
    if (id === 'bottle') { const s = source(p); if (!s || HEAT[s[3]] >= 0) return false; become(p, i, 'waterbottle'); game.sfx('fill', 0.6, at(...s)); return true }
    if (id === 'bucket') { const s = source(p); if (!s) return false; ground.scoop(s[0], s[1], s[2], p.name); become(p, i, HEAT[s[3]] ? 'waterbucket' : 'lavabucket'); game.sfx('fill', 1, at(...s)); return true }
    if (it.pours) { if (!target || !ground.pour(it.pours, target, p.name)) return false; game.sfx(it.pours === ID.lava ? 'lava' : 'pour', 1, at(target.x, target.y, target.z)); become(p, i, it.back); return true }
    if (it.lighter) { if (!target || !ground.ignite(target, p.name)) return false; game.sfx('flint', 1, at(target.x, target.y, target.z)); worn(p, i, 1); return true }
    if (carried(id) && !p.slots[BACK]) { p.slots[BACK] = p.slots[i]; p.slots[i] = null; p.sfx('pickup'); return true }
    if (it.armor && !p.slots[36 + it.armor.slot]) { p.slots[36 + it.armor.slot] = p.slots[i]; p.slots[i] = null; p.sfx('pickup'); return true }
    if (id === 'bonemeal') { if (!target || !ground.nourish(target)) return false; spend(p, i); return true }
    if (id === 'map') { if (!target || !ground.hang(target)) return false; spend(p, i); return true }
    if (!it.block || !target) return false
    game.quiet = p   // their page has done it already
    const built = ground.build(id, target, p.aim, nobody(p), p, p.slots[i])
    game.quiet = null
    if (built) { p.stats.placed++; if (id === 'shellbox') p.slots[i] = null; else spend(p, i) }   // the box is gone from the hand in creative mode too: else all in it would be there twice
    return built
  }

  /** Bookshelves around a table, two steps away and with nothing in between. */
  function shelves([x, y, z]) {
    let n = 0
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (Math.max(Math.abs(i), Math.abs(k)) === 2) for (const j of [0, 1]) if (world.get(x + i, y + j, z + k) === ID.bookshelf && BLOCKS[world.get(x + Math.trunc(i / 2), y + j, z + Math.trunc(k / 2))].soft) n++
    return Math.min(SHELVES, n)
  }
  /** What the table in front of somebody offers for what lies on it. */
  const table = p => { const n = shelves(p.box.where); return { shelves: n, offers: offers(p.bag.box.slots[0], n, p.seed) } }

  return {
    table,
    /** The power in its own slot, let loose. */
    /** What was set off a moment ago lands. */
    update() { for (let i = later.length - 1; i >= 0; i--) if (game.time >= later[i].at) { const { p, what } = later.splice(i, 1)[0]; if (game.players.includes(p)) what() } },
    /** What is in the other hand: the book, the gourd, or a fruit. */
    other(p, two, main) { const s = p.slots[main ? p.slot : SECOND], it = ITEMS[s?.id]; if (main && s?.id === 'clonescroll') { p.tell('say', 'It works in the left hand only'); return false } return !!it && !!it.power && !it.power.eaten && unleash(p, s.id, two) },
    power: (p, two) => unleash(p, p.slots[POWER]?.id, two || p.pose === 'sneak' && two === undefined),
    /** Takes one of the three offers. */
    charm(p, i) {
      if (p.bag.kind !== 'enchant' || !p.box) return false
      const { slots } = p.bag.box, offer = table(p).offers[i], lapis = p.slots.slice(0, 36).reduce((n, s) => n + (s?.id === 'lapis' ? s.n : 0), 0)
      if (!offer || !p.life.god && (p.life.level < offer.asks || lapis < offer.pays)) return false
      if (!p.life.god) { p.life.level -= offer.pays; for (let i = 0, owed = offer.pays; i < 36 && owed; i++) if (p.slots[i]?.id === 'lapis') { const k = Math.min(owed, p.slots[i].n); owed -= k; if (!(p.slots[i].n -= k)) p.slots[i] = null } }
      slots[0] = { ...slots[0], up: charmsOf(slots[0].id, { ...slots[0].up, ...offer.gives }) }
      p.seed = Math.floor(Math.random() * 2 ** 31); p.stats.charmed++; p.sfx('level'); world.burst(p.head.x - 0.5, p.head.y - 0.6, p.head.z - 0.5, 0, 24, () => [0.7, 0.4, 1], 1.2)
      return true
    },
    /** The first blow on a block: from now on time counts. */
    begin(p, t) { const to = target(p, [...t, 0]) || target(p, [...t, 2]) || target(p, [...t, 4]); p.mine = to && { x: to.x, y: to.y, z: to.z, slot: p.slot, at: game.time, needs: needs(p, to.id) } },
    /** They say it is broken. */
    dig(p, [x, y, z]) {
      const m = p.mine, id = world.get(x, y, z), time = Math.min(needs(p, id), m?.needs ?? Infinity)
      p.mine = null
      if (!inside(x, y, z) || !p.head || at(x, y, z).distanceTo(p.head) > REACH + LATE + 0.87 || time === Infinity) return false
      if (time) {
        if (!m || m.x !== x || m.y !== y || m.z !== z || m.slot !== p.slot) return false
        const short = time - (game.time - m.at)   // the news comes unevenly: a little early is fine, always a little early is not
        if (short > 0.2 + time * 0.1 || p.early + short > 0.6) return false
        p.early = Math.max(0, p.early + short)
      } else if (!p.once('snap', 0.04)) return false
      if (game.mobs.finale?.firm(x, y, z)) { p.tell('say', 'This is the way up. It cannot be broken'); return false }
      game.quiet = p
      ground.dig([[x, y, z]], p.slots[p.slot], false, p)
      game.quiet = null
      p.stats.mined++
      p.life.tired += 0.005
      if (time) worn(p, p.slot, ITEMS[p.slots[p.slot]?.id]?.tool?.kind === 'sword' ? 2 : 1)
      return true
    },
    /** A blow. who: it goes to a player, not to a creature. */
    hit(p, id, who) {
      const o = who && game.players.find(o => o.id === id && o !== p && !o.gone && !o.life.dead), m = who ? o && { pos: o.me.pos, half: o.me.half, tall: o.me.tall } : mobAt(p, id), tool = ITEMS[p.slots[p.slot]?.id]?.tool, since = game.time - p.struckAt
      if (!m || since < 0.1 || p.life.dead) return false
      if (rayBox(p.head, t1.set(m.pos.x, Math.max(m.pos.y, Math.min(p.head.y, m.pos.y + m.tall)), m.pos.z).sub(p.head).normalize(), m.pos, m.half, m.tall) > ARM + LATE || !sees(world, p.head, t2.set(m.pos.x, m.pos.y + m.tall * 0.7, m.pos.z))) return false
      if (o ? o.life.numb : m.sore > 0) return false   // it cannot be hurt yet: that costs no swing, or who strikes fast would never strike hard
      p.struckAt = game.time
      const held = p.slots[p.slot], sharp = levelOf(held, 'sharpness'), back = levelOf(held, 'knockback'), burn = levelOf(held, 'fireaspect') * 4, f = Math.min(1, since * (tool?.pace || 4)), crit = !p.firm && p.falling && f > 0.9 && !p.run
      const hit = Math.max(0, (tool?.hit || 1) + 3 * p.life.has('strength') - 4 * p.life.has('weakness')) * (0.2 + 0.8 * f * f) * (crit ? 1.5 : 1) + (sharp && (sharp + 1) / 2 * f)
      if (o) p.safe = 0   // who strikes is no longer spared
      if (o && (o.menu === 2 || game.time < o.safe || o.life.god)) { if (p.once('spared', 2)) p.tell('say', o.life.god ? `${o.name} is in creative mode, nothing hurts them` : `${o.name} has just arrived. Wait a few seconds`); return false }
      if (m.kind && burn) mobs.ignite(m, burn, p)
      if (o ? !o.struck(hit, p.name, p.me.pos, back || p.run && f > 0.9 ? 1.5 : 1, null, p) : !mobs.hurt(m, hit, t1.set(p.aim.x, 0, p.aim.z).normalize().clone(), (p.run && f > 0.9 ? 0.85 : 0.4) + 0.4 * back, p)) return false
      if (o && burn) o.life.fire = Math.max(o.life.fire, burn)
      if (crit) { game.sfx('crit', 1, m.pos); world.burst(m.pos.x - 0.5, m.pos.y + m.tall * 0.6, m.pos.z - 0.5, 0, 9, () => [1, 0.95, 0.6]) }
      p.life.tired += 0.1
      if (tool) worn(p, p.slot, tool.kind === 'sword' ? 1 : 2)
      return true
    },
    /** Right click on a creature. */
    touch(p, id) {
      const m = mobAt(p, id), hand = p.slots[p.slot]
      if (!m) return false
      if (m.kind.boat) return p.board(m)
      if (hand && mobs.feed(m, hand.id)) { spend(p, p.slot); return true }
      if (hand?.id === 'shears' && mobs.shear(m)) { worn(p, p.slot, 1); return true }
      if (m.tale) { if (m.tale === 'leafhokage') p.tell('parts', game.parts?.(p) || null); p.tell('talk', m.tale); return true }
      if (m.job) { game.sfx(ninja(m) ? `v.${m.skin}.trade` : 'villager', 0.8, m.pos); p.open('trade', m); return true }
      if (m.name === 'mooshroom' && hand?.id === 'bowl') { become(p, p.slot, 'mushroomstew'); game.sfx('fill', 1, m.pos); return true }
      if (/^(cow|mooshroom)$/.test(m.name) && hand?.id === 'bucket') { become(p, p.slot, 'milk'); game.sfx('fill', 1, m.pos); return true }
      return false
    },
    /** Right click on a block, or with a thing. first: just pressed, sneak: with what we hold, whatever it is. */
    use(p, t, first, sneak) {
      const to = t && target(p, t)
      if (t && !to) return false
      if (first && to && !sneak) {
        const { x, y, z, id } = to, name = BLOCKS[id].name, what = /^Ender/.test(name) ? ['ender', p.ender] : ground.opens(to, p)
        if (what?.[0] === 'ender') p.stock()
        if (ground.swing(to)) return true
        if (/^Bed/.test(name)) { p.rest(to); return true }
        if (/^Sign/.test(name)) { p.tell('write', ground.key(x, y, z), ground.signs.get(ground.key(x, y, z)) || ''); p.signs = ground.key(x, y, z); return true }
        if (name === 'Enchanter') {
          p.open('enchant', { slots: [null] }, [x, y, z])
          if (charms(p.slots[p.slot])) { p.bag.box.slots[0] = p.slots[p.slot]; p.slots[p.slot] = null }   // what they hold lies on it already
          return true
        }
        if (name === 'Memory') { p.remember(x, y, z); return true }
        if (what?.[0] === 'chest' && TREASURES.some(t => t[0] === x && t[1] === y && t[2] === z)) p.stats.treasure++
        if (what) { if (what[0] !== 'table') game.sfx(what[0] === 'furnace' ? 'click' : 'chest', 1, at(x, y, z)); p.open(what[0], what[1], [x, y, z]); return true }
      }
      for (const i of acts(p.slots[p.slot]?.id) ? [p.slot] : [p.slot, SECOND]) if (p.slots[i] && item(p, i, first, to)) return true
      return false
    },
    /** Starts to eat, to draw the bow or to hold up the shield. */
    start(p, i) {
      const it = (i === p.slot || i === SECOND) && ITEMS[p.slots[i]?.id]
      if (it?.bow && !p.life.god && quiver(p) === undefined) return
      if (it && (it.eat || it.bow || it.shield)) p.busy = { i, id: p.slots[i].id, at: game.time, kind: it.eat ? 'eat' : it.bow ? 'bow' : 'shield' }
    },
    stop(p) {
      const b = p.busy, now = p.slots[b?.i]
      p.busy = null
      if (!b || now?.id !== b.id) return false
      const it = ITEMS[b.id], long = game.time - b.at
      if (b.kind === 'eat') {
        if (long < 1.3 || p.life.food >= 20 && !it.cures && !it.drink && !it.effects?.some(e => e[0] === 'regeneration')) return false
        p.life.eat(it); p.sfx('burp', 0.6)
        if (it.back) become(p, b.i, it.back); else spend(p, b.i)
        return true
      }
      if (b.kind !== 'bow' || long < 0.15) return false
      const n = quiver(p)
      if (n === undefined && !p.life.god) return false
      const f = Math.min(1, long), k = (f * f + 2 * f) / 3, power = levelOf(now, 'power'), endless = !!levelOf(now, 'infinity')
      const a = drops.arrow(t1.copy(p.head).addScaledVector(p.aim, 0.3), p.aim.clone().multiplyScalar(9 + 36 * k), Math.max(1, Math.round((2 + 7 * k) * (power ? 1.25 + 0.25 * power : 1))), p)
      Object.assign(a, { flame: !!levelOf(now, 'flame'), punch: levelOf(now, 'punch'), free: endless })
      if (n !== undefined && !endless) spend(p, n)
      game.sfx('bow', 1, p.head); worn(p, b.i, 1)
      return true
    },
    toss(p, whole) {
      const s = p.slots[p.slot]
      if (!s) return false
      const n = whole ? s.n : 1
      p.drop({ ...s, n })
      if (!(s.n -= n)) p.slots[p.slot] = null
      return true
    },
  }
}
