// Loose things: items on the ground, experience, arrows in the air.
import * as THREE from 'three'
import { BLOCKS, ID } from './land.js'
import { ITEMS } from './items.js'
import { SHOTS, mightOf } from './lords.js'
import { burns, cellOf, move, rayBox, stream, wet } from './body.js'

export const FALL = 14   // how fast an arrow sinks
const MOST = 140, LIFE = 300   // things at once, and the seconds until they are gone
const lookAt = (world, p) => world.light(Math.floor(p.x), Math.floor(p.y + 0.3), Math.floor(p.z))

/** game: { world, sfx, mobs, players }. A player: { me, life, awake, take(stack) -> left over, struck, sfx }. A page that only draws needs update() for nothing. */
export function createDrops(game) {
  const { world, bodies = world.bodies, uid = () => 0 } = game, items = [], orbs = [], arrows = [], M = new THREE.Matrix4(), root = new THREE.Matrix4(), to = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion()
  const body = (pos, half, v) => ({ uid: uid(), pos: pos.clone(), v, half, tall: half * 2, ground: false, age: 0, dead: false })
  const float = (b, dt) => {
    const water = wet(world, b.pos, 0.1)
    b.v.y = water ? Math.min(1, b.v.y + 9 * dt) : b.v.y - 24 * dt
    const k = Math.exp(-(b.ground ? 9 : water ? 4 : 0.6) * dt)
    b.v.x *= k; b.v.z *= k
    if (water) { const s = stream(world, b.pos); b.v.x += s.x * 5.6 * dt; b.v.z += s.z * 5.6 * dt }
    move(world, b, dt, 0)
  }
  const sweep = list => { for (let i = list.length; i--;) if (list[i].dead) list.splice(i, 1) }
  const drops = {
    items, orbs, arrows,
    /** Lets a stack fall. v: a push, or a small hop. wait: seconds before we can pick it up. from: the key of who threw it down on purpose. */
    item(stack, pos, v, wait = 0.5, from = null) {
      for (const o of items) if (!o.dead && o.from === from && o.stack.id === stack.id && !o.stack.wear && !stack.wear && o.pos.distanceTo(pos) < 1 && o.stack.n + stack.n <= ITEMS[stack.id].max) { o.stack.n += stack.n; o.wait = Math.max(o.wait, wait); return }
      if (items.length >= MOST) { const old = items.findIndex(o => o.stack.id !== 'map'); items.splice(old, 1) }
      items.push({ ...body(pos, 0.125, v || new THREE.Vector3((Math.random() - 0.5) * 2, 3, (Math.random() - 0.5) * 2)), stack: { ...stack }, from, wait, turn: Math.random() * 6 })
    },
    xp(points, pos) {
      while (points > 0 && orbs.length < 60) { const n = points > 12 ? Math.ceil(points / 4) : Math.min(points, 3); points -= n; orbs.push({ ...body(pos, 0.1, new THREE.Vector3((Math.random() - 0.5) * 3, 4, (Math.random() - 0.5) * 3)), n }) }
    },
    /** from: the player or the mob that shot it. pearl: it takes the player along to where it lands. fire: which of SHOTS it is, if it is no arrow. */
    arrow(pos, v, hit, from, pearl = false, fire = 0) {   // v is copied: who shoots may go on using theirs
      if (arrows.length > 60) arrows.shift()
      const a = { uid: uid(), pos: pos.clone(), v: v.clone(), hit, from, pearl, fire, age: 0, stuck: false, dead: false, flame: false, punch: 0, free: false }   // free: nobody picks it up
      arrows.push(a)
      return a
    },
    clear() { items.length = orbs.length = arrows.length = 0 },
    update(dt) {
      const live = game.players.filter(p => p.awake && !p.life.dead), chest = p => to.set(p.me.pos.x, p.me.pos.y + 0.6, p.me.pos.z)
      const nearest = pos => live.reduce((best, p) => { const far = pos.distanceTo(chest(p)); return far < best[1] ? [p, far] : best }, [null, Infinity])
      for (const o of items) {
        o.age += dt; o.wait -= dt
        const lit = cellOf(world, o.pos, 0.1) === ID.fire; if (lit) o.hot = (o.hot || 0) + dt   // a fire takes a moment, lava none
        if ((burns(world, o.pos, 0.1) || o.hot > 0.5) && o.stack.id !== 'map') { if (lit) world.burst(o.pos.x - 0.5, o.pos.y - 0.3, o.pos.z - 0.5, 0, 10, () => Math.random() < 0.6 ? [1, 0.6, 0.15] : [0.35, 0.35, 0.35]); o.dead = true; game.sfx('fizz', 0.6, o.pos, game.eye); continue }
        if (o.age > LIFE && o.stack.id !== 'map') { o.dead = true; continue }   // the map is the portfolio: it never rots
        const [p, far] = o.wait < 0 ? nearest(o.pos) : [null, 9]
        if (far < 1.5) {
          const left = p.take(o.stack)
          if (left < o.stack.n) { p.sfx('pickup', 0.8); if (o.from) game.gifts?.found(o.from, p, { ...o.stack, n: o.stack.n - left }) }
          if (!left) { o.dead = true; continue }
          o.stack.n = left
        }
        float(o, dt)
      }
      for (const o of orbs) {
        o.age += dt
        const [p, far] = nearest(o.pos)
        if (far < 0.7) { p.life.gain(o.n); p.sfx('xp'); o.dead = true; continue }
        if (o.age > 120) o.dead = true
        if (far < 6) o.v.addScaledVector(chest(p).sub(o.pos).normalize(), (7 - far) * 9 * dt)
        float(o, dt)
      }
      for (const a of arrows) {
        a.age += dt
        if (a.stuck) { if (a.age > 12 || BLOCKS[world.get(...a.stuck)].soft) a.dead = true; if (a.from?.life && !a.free) { const [p, far] = nearest(a.pos); if (far < 1.4 && !p.take({ id: 'arrow', n: 1 })) { a.dead = true; p.sfx('pickup', 0.8) } } continue }
        if (a.age > 8) { a.dead = true; continue }
        a.v.y -= FALL * dt
        const far = a.v.length() * dt
        dir.copy(a.v).normalize()
        const hit = live.find(p => p !== a.from && rayBox(a.pos, dir, p.me.pos, p.me.half, p.me.tall) <= far)
        if (hit && a.pearl) { a.dead = true; a.from.warp(a.pos); continue }
        if (hit) { a.dead = true; if (a.fire) game.fx?.('burst', a.pos.x, a.pos.y, a.pos.z, a.fire, 0.9); const by = a.from?.life && a.from; const it = a.from?.kind; if (hit.struck(a.hit * mightOf(a.from), by ? by.name : it?.called || (a.from?.name ? `a ${a.from.name}` : 'a skeleton'), a.pos.clone().sub(a.v), 1 + a.punch, null, by, SHOTS[a.fire]?.word || 'shot') && (!by || a.flame)) { if (a.fire === 1 || a.flame) hit.life.fire = Math.max(hit.life.fire, 5); for (const curse of [it?.curse, SHOTS[a.fire]?.curse]) if (curse) hit.life.effect(...curse) } continue }
        const mob = a.age > 0.05 && game.mobs.along(a.pos, dir, far, a.from)
        if (mob && a.pearl) { a.dead = true; a.from.warp(a.pos); continue }
        if (mob && !game.mobs.dodge(mob.mob)) { a.dead = true; const by = a.from?.life ? a.from : null; if (a.flame) game.mobs.ignite(mob.mob, 5, by); if (by || !mob.mob.kind.lord) game.mobs.hurt(mob.mob, a.hit, dir, 0.5 + 0.35 * a.punch, by); continue }
        for (let n = Math.ceil(far / 0.25), i = 0; i < n; i++) {
          to.copy(a.pos); a.pos.addScaledVector(a.v, dt / n)
          const c = [Math.floor(a.pos.x), Math.floor(a.pos.y), Math.floor(a.pos.z)]
          if (!BLOCKS[world.get(...c)].soft) { if (a.pearl) { a.dead = true; a.from.warp(to); break } if (a.fire) { a.dead = true; game.fx?.('burst', to.x, to.y, to.z, a.fire, 0.9); break } a.stuck = c; a.age = 0; game.sfx('stuck', 0.7, a.pos, game.eye); break }
        }
      }
      sweep(items); sweep(orbs); sweep(arrows)
    },
    draw(time) {
      for (const o of items) {
        const look = lookAt(world, o.pos), flat = ITEMS[o.stack.id].art || !ITEMS[o.stack.id].block, size = flat ? 0.4 : 0.25, bob = 0.1 + Math.sin(time * 2.4 + o.turn) * 0.05 + size / 2
        for (let i = 0, n = o.stack.n > 32 ? 3 : o.stack.n > 1 ? 2 : 1; i < n; i++) {
          root.makeTranslation(o.pos.x, o.pos.y + bob, o.pos.z)
          bodies.thing(bodies.place(M, root, i * 0.07, i * 0.05, i * 0.07, 0, time + o.turn, 0, size), o.stack.id, look, null, o.stack.up)
        }
      }
      for (const o of orbs) {
        root.compose(o.pos, game.turn, to.setScalar(0.16 + 0.03 * Math.min(4, o.n) + 0.03 * Math.sin(time * 8 + o.age * 3))).setPosition(o.pos.x, o.pos.y + 0.15, o.pos.z)
        bodies.sheet(root, 'orb', [1.2, 1.2, 1.2])
      }
      for (const a of arrows) {
        if (a.over) continue
        if (a.pearl) { bodies.sheet(root.compose(a.pos, game.turn, to.setScalar(0.3)), 'enderpearl', lookAt(world, a.pos)); continue }
        if (a.fire) { if (a.fire === 2 || a.fire === 3 || a.fire === 5) for (const [k, turn] of [[0.3, 0], [0.22, 0.8]]) bodies.cube(bodies.place(M, root.compose(a.pos, q.setFromUnitVectors(up, dir.copy(a.v).normalize()), to.setScalar(1)), 0, 0, 0, time * 5 + turn, turn, time * 7, k * 0.8, k * 0.8, k * (a.fire === 2 ? 3 : 1.2)), SHOTS[a.fire].tile, SHOTS[a.fire].look); continue }   // the others are nothing but light, see vfx.js
        root.compose(a.pos, q.setFromUnitVectors(up, dir.copy(a.v).normalize()), to.setScalar(1))
        const look = lookAt(world, a.pos).map(v => Math.max(v, 0.45))   // never lost in the night: one has to see it come
        bodies.cube(bodies.place(M, root, 0, 0, -0.42, 0, 0, 0, 0.06, 0.06, 0.84), 'beak', look); bodies.cube(bodies.place(M, root, 0, 0, 0.02, 0, 0, 0, 0.13, 0.13, 0.14), 'boneSkin', look)
        for (const [w, h] of [[0.24, 0.03], [0.03, 0.24]]) bodies.cube(bodies.place(M, root, 0, 0, -0.76, 0, 0, 0, w, h, 0.2), 'hen', look)
      }
    },
  }
  return drops
}
