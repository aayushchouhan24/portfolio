// Animals and monsters. Few at a time, and simple minds: one map of ways to us serves every hunter.
import * as THREE from 'three'
import { BLOCKS, H, HEAT, ID, W, at, LEVEL } from './land.js'
import { SEA, SPAWN } from './spot.js'
import { MAIN, island, isleOf } from './island.js'
import { HAMLETS, NESTS, THRONE } from './isles.js'
import { VILLAGE } from './places.js'
import { levelOf } from './charms.js'
import { RESTOCK, cry, hello } from './trade.js'
import { blocked, cellOf, move, rayBox, sees, stream, wet } from './body.js'

const some = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), rnd = (a, b) => a + Math.random() * (b - a)
const WINGS = [null, { id: 'elytra' }]   // what a copper golem wears that is after somebody
const HERD = 16, FISH = 9, NEAR = 18, FAR = 40, GONE = 64, VILLAGE_LOW = 24
// pace: blocks a second, sees: how far it notices us, hit: what a blow costs, food: what it follows and breeds on
export const KINDS = {
  zombie: { grabs: true, hp: 20, half: 0.3, tall: 1.9, pace: 2.7, sees: 24, hit: 3, xp: 5, sound: 'zombie', burns: true, loot: () => [['rottenflesh', some(0, 2)], ...(Math.random() < 0.06 ? [[['iron', 'carrot', 'potato'][some(0, 2)], 1]] : [])] },
  skeleton: { bow: true, hp: 20, half: 0.3, tall: 1.9, pace: 2.5, sees: 18, hit: 3, xp: 5, sound: 'skeleton', burns: true, shoots: true, loot: () => [['bone', some(0, 2)], ['arrow', some(0, 2)]] },
  creeper: { hp: 20, half: 0.3, tall: 1.6, pace: 2.6, sees: 18, xp: 5, sound: 'creeper', loot: () => [['gunpowder', some(0, 2)]] },
  spider: { hp: 16, half: 0.6, tall: 0.9, pace: 3.4, sees: 18, hit: 2, xp: 5, sound: 'spider', climbs: true, loot: () => [['string', some(0, 2)], ['spidereye', +(Math.random() < 0.33)]] },
  slime: { hp: 16, half: 0.5, tall: 1, pace: 3, sees: 18, hit: 3, xp: 3, sound: 'slime', hops: true, splits: 'slimelet', size: 2, loot: () => [] },
  slimelet: { hp: 4, half: 0.26, tall: 0.5, pace: 2.6, sees: 18, hit: 1, xp: 1, sound: 'slime', hops: true, called: 'a slime', size: 1, model: 'slime', loot: () => [['slimeball', some(0, 2)]] },
  enderman: { hp: 40, half: 0.3, tall: 2.9, pace: 4.6, sees: 40, stares: true, hit: 7, xp: 5, sound: 'enderman', called: 'an enderman', loot: () => [['enderpearl', some(0, 1) || +(Math.random() < 0.3)]] },   // stares: it minds us only when we look into its eyes
  // from the other islands. curse: what a blow leaves behind, fireproof: neither fire nor lava hurts it, hovers: it flies, bolts: it throws fire
  husk: { grabs: true, hp: 20, half: 0.3, tall: 1.9, pace: 2.8, sees: 24, hit: 3, xp: 5, sound: 'zombie', curse: ['weakness', 8], loot: () => [['rottenflesh', some(0, 2)], ['goldnugget', some(0, 3)]] },
  stray: { bow: true, hp: 20, half: 0.3, tall: 1.9, pace: 2.5, sees: 20, hit: 3, xp: 6, sound: 'skeleton', shoots: true, curse: ['slowness', 6, 1], loot: () => [['bone', some(0, 2)], ['arrow', some(0, 3)]] },
  blaze: { hp: 20, half: 0.32, tall: 1.8, pace: 2.4, sees: 26, hit: 5, xp: 10, sound: 'burn', shoots: true, bolts: true, hovers: true, fireproof: true, loot: () => [['blazerod', some(0, 2)], ['glowstonedust', some(0, 2)]] },
  magmacube: { hp: 16, half: 0.5, tall: 1, pace: 3.2, sees: 18, hit: 5, xp: 4, sound: 'slime', hops: true, splits: 'magmalet', size: 2, fireproof: true, called: 'a magma cube', model: 'magmacube', loot: () => [['magmacream', some(0, 1)]] },
  magmalet: { hp: 4, half: 0.26, tall: 0.5, pace: 2.8, sees: 18, hit: 2, xp: 1, sound: 'slime', hops: true, size: 1, fireproof: true, called: 'a magma cube', model: 'magmacube', loot: () => [['magmacream', +(Math.random() < 0.3)]] },
  witherskeleton: { hp: 20, half: 0.35, tall: 2.3, pace: 3.1, sees: 20, hit: 8, xp: 8, sound: 'skeleton', size: 1.2, holds: 'stone_sword', fireproof: true, curse: ['poison', 5], called: 'a wither skeleton', loot: () => [['bone', some(0, 2)], ['coal', some(0, 2)], ['scrap', +(Math.random() < 0.04)]] },
  emberlord: { hp: 220, half: 0.6, tall: 3.4, pace: 3, sees: 30, hit: 9, xp: 120, sound: 'golem', size: 1.8, holds: 'netherite_axe', fireproof: true, lord: true, curse: ['slowness', 3], called: 'the Ember Lord', loot: () => [['netherite', some(1, 2)], ['diamond', some(4, 8)], ['goldenapple', 2], ['blazerod', some(3, 6)]] },
  mooshroom: { hp: 10, half: 0.45, tall: 1.4, pace: 1.5, food: ['wheat'], sound: 'cow', xp: 2, tame: true, loot: () => [['beef', some(1, 3)], ['leather', some(0, 2)], ['redmushroom', some(0, 2)]] },
  // of the sea. walks: on land it goes on its feet, deep: it goes up and down after us, calm: it leaves us alone until we strike it
  drowned: { grabs: true, hp: 20, half: 0.3, tall: 1.9, pace: 2.4, sees: 20, hit: 3, xp: 6, sound: 'zombie', burns: true, swims: true, walks: true, called: 'a drowned', loot: () => [['rottenflesh', some(0, 2)], ['copper', +(Math.random() < 0.2)], ['goldnugget', some(0, 2)]] },
  guardian: { hp: 30, half: 0.45, tall: 0.9, pace: 3.2, sees: 16, hit: 6, xp: 10, swims: true, loot: () => [['prismarine', some(0, 3)], ['cod', some(0, 1)], ['sealantern', +(Math.random() < 0.3)]] },
  tropicalfish: { hp: 3, half: 0.2, tall: 0.35, pace: 1.7, swims: true, xp: 1, loot: () => [['cod', 1]] },
  squid: { hp: 10, half: 0.4, tall: 0.9, pace: 1.1, swims: true, xp: 2, loot: () => [['inksac', some(1, 3)]] },
  dolphin: { hp: 10, half: 0.45, tall: 0.6, pace: 3.4, swims: true, xp: 2, loot: () => [['cod', some(0, 1)]] },
  polarbear: { hp: 30, half: 0.6, tall: 1.4, pace: 2.9, sees: 20, calm: true, hit: 6, xp: 4, loot: () => [['cod', some(0, 2)], ['salmon', some(0, 2)]] },
  bobber: { hp: 1, half: 0.1, tall: 0.2, pace: 0, folk: true, safe: true, bob: true, loot: () => [] },   // the end of somebody's fishing line
  boat: { hp: 4, half: 0.62, tall: 0.56, pace: 0, boat: true, loot: () => [] },   // no animal, but it moves, is hit and is touched like one
  cow: { hp: 10, half: 0.45, tall: 1.4, pace: 1.5, food: ['wheat'], sound: 'cow', xp: 2, tame: true, loot: () => [['beef', some(1, 3)], ['leather', some(0, 2)]] },
  sheep: { hp: 8, half: 0.45, tall: 1.3, pace: 1.6, food: ['wheat'], sound: 'sheep', xp: 2, tame: true, loot: m => [['mutton', some(1, 2)], ['wool', m.bare > 0 ? 0 : 1]] },
  pig: { hp: 10, half: 0.45, tall: 0.9, pace: 1.7, food: ['carrot', 'potato'], sound: 'pig', xp: 2, tame: true, loot: () => [['porkchop', some(1, 3)]] },
  chicken: { hp: 4, half: 0.2, tall: 0.7, pace: 1.5, food: ['seeds'], sound: 'hen', xp: 2, tame: true, loot: () => [['chicken', 1], ['feather', some(0, 2)]] },
  villager: { hp: 20, half: 0.3, tall: 1.95, pace: 1.5, sound: 'villager', xp: 0, folk: true, loot: () => [] },
  golem: { hp: 100, half: 0.7, tall: 2.7, pace: 1.6, hit: 14, xp: 0, sound: 'golem', folk: true, guards: 14, called: 'an iron golem', loot: () => [['iron', some(3, 5)], ['poppy', some(0, 2)]] },   // guards: how far it sees a monster
  copper: { hp: 30, half: 0.4, tall: 1.4, pace: 2.6, xp: 0, folk: true, safe: true, works: true, hit: 7, chase: 5.2, called: 'a copper golem', loot: () => [] },   // it repairs the island: repair.js
  teller: { hp: 20, half: 0.3, tall: 1.95, pace: 1.2, xp: 0, folk: true, safe: true, loot: () => [] },   // they tell the story: tale.js
  cod: { hp: 3, half: 0.2, tall: 0.35, pace: 1.6, swims: true, xp: 1, loot: () => [['cod', 1]] },
  salmon: { hp: 3, half: 0.25, tall: 0.45, pace: 1.9, swims: true, xp: 1, loot: () => [['salmon', 1]] },
}
const UP = new THREE.Vector3(0, 1, 0)
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/** game: { world, sfx, sky, drops, players, near(pos) -> player, hard() -> 0..3, blast(cells) }. A player: { me, head, life, awake, hand(), struck, stats, trading() }. */
export function createMobs(game) {
  const { world } = game, list = [], bodies = world.bodies, to = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3()
  const tame = m => !!(m.kind.tame || m.kind.swims && !m.kind.sees || m.kind.calm || m.kind.folk || m.kind.boat)
  const add = (name, x, y, z, more) => {
    const kind = KINDS[name], m = { uid: game.uid?.() ?? 0, name, kind, pos: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), half: kind.half, tall: kind.tall, ground: false, hp: kind.hp, yaw: rnd(0, 6.3), walk: 0, stride: 0, think: rnd(0, 3), going: null, gap: rnd(2, 9), sore: 0, dying: 0, fire: 0, hot: 0, love: 0, rest: 0, baby: 0, wait: 0, swing: 0, fuse: 0, scared: 0, look: [0, 0], angry: false, high: y, squash: 1, ...more }
    list.push(m)
    return m
  }
  const free = (x, y, z) => BLOCKS[world.get(x, y, z)].soft && HEAT[world.get(x, y, z)] < 0 && world.get(x, y, z) !== ID.fire, floor = (x, y, z) => !BLOCKS[world.get(x, y - 1, z)].soft && !BLOCKS[world.get(x, y - 1, z)].high && world.get(x, y - 1, z) !== ID.cactus && world.get(x, y - 1, z) !== ID.campfire
  const stands = (x, y, z) => floor(x, y, z) && free(x, y, z) && free(x, y + 1, z) && LEVEL[world.get(x, y, z)] < 0
  const dark = (x, y, z) => { const c = at(x, y, z), { sky, lamp } = world.land; return Math.max(lamp[c], sky[c] - game.sky.dark) }

  // ---- the ways to a player: steps from every cell around, worked out twice a second while something hunts them
  const maps = new WeakMap(), key = (x, y, z) => x + z * W + y * W * W
  let now = 0
  const waysTo = p => { let w = maps.get(p); if (!w || now - w.at > 0.5) maps.set(p, w = { at: now, ways: findWays(p.me.pos) }); return w.ways }
  function findWays({ x, y, z }) {
    const ways = new Map()
    x = Math.floor(x); y = Math.floor(y + 0.1); z = Math.floor(z)
    for (let i = 0; i < 4 && !floor(x, y, z); i++) y--   // in the air: where we will land
    ways.set(key(x, y, z), 0)
    const queue = [[x, y, z, 0]]
    for (let n = 0; n < queue.length && n < 2200; n++) {
      const [i, j, k, steps] = queue[n]
      if (steps > 30) break
      for (const [dx, dz] of SIDES) for (let up = 3; up >= -1; up--) {   // from up to three above it drops down to here, from one below it jumps
        const c = [i + dx, j + up, k + dz], id = key(...c)
        if (ways.has(id) || !stands(...c)) continue
        if (up > 0 ? !free(i, j + up, k) || !free(i, j + up + 1, k) : up < 0 && !free(c[0], c[1] + 2, c[2])) continue
        ways.set(id, steps + 1); queue.push([...c, steps + 1])
      }
    }
    return ways
  }
  /** Points a hunter at its next step. */
  function toward(m, p) {
    const goal = p.me.pos, ways = waysTo(p), x = Math.floor(m.pos.x), y = Math.floor(m.pos.y + 0.1), z = Math.floor(m.pos.z), here = ways.get(key(x, y, z))
    to.copy(goal)
    if (here > 1) {
      let best = here
      for (const [dx, dz] of SIDES) for (let up = 1; up >= -3; up--) { const s = ways.get(key(x + dx, y + up, z + dz)); if (s < best) { best = s; to.set(x + dx + 0.5, 0, z + dz + 0.5) } }
    }
    return Math.atan2(-(to.x - m.pos.x), -(to.z - m.pos.z))
  }

  /** by: the player who did it, or null. */
  function die(m, by) {
    if (m.dying) return
    m.dying = 0.001
    if (by) by.stats.killed++
    m.v.multiplyScalar(0.3)
    if (m.kind.splits) m.splits = some(2, 3)
    if (m.kind.lord) game.players.forEach(p => p.tell('line', `The Ember Lord has fallen${by ? `. ${by.name} struck the last blow` : ''}`, 1))
    if (m.kind.sound) game.sfx(m.kind.sound, 1, m.pos, game.eye)
    if (m.baby > 0) return
    const more = m.kind.lord ? 0 : levelOf(by?.hand(), 'looting')
    for (const [id, n] of m.kind.loot(m)) if (n) game.drops.item({ id: m.fire > 0 && COOKED[id] || id, n: n + some(0, more) }, a.copy(m.pos).setY(m.pos.y + 0.4))
    if (by) game.drops.xp(m.kind.xp, a)
  }
  const COOKED = { beef: 'steak', porkchop: 'cookedporkchop', mutton: 'cookedmutton', chicken: 'cookedchicken' }

  function boom(m) { m.dying = 1; explode(a.copy(m.pos).setY(m.pos.y + 0.8).clone(), 3, 'a creeper', LEVEL[cellOf(world, m.pos, 0.3)] < 0) }
  /** at: the middle, R: how far the ground goes, dry: under water nothing breaks. A creeper hurts badly but kills nobody. */
  function explode(c, R, who, dry = true, by = who) {
    const cells = [], wide = R * 2
    game.sfx('boom', 1, c, game.eye)
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
      if (Math.hypot(x, y, z) > R - Math.random() * 0.9) continue
      cells.push([Math.floor(c.x) + x, Math.floor(c.y) + y, Math.floor(c.z) + z])
    }
    if (dry) game.blast(cells, by)
    for (let i = 0; i < 5; i++) world.burst(c.x + rnd(-1.5, 1.5) - 0.5, c.y + rnd(-1, 1), c.z + rnd(-1.5, 1.5) - 0.5, ID.stone, 14, () => { const g = rnd(0.5, 1); return [g, g, g] })
    for (const p of game.players) {
      const far = c.distanceTo(b.copy(p.me.pos).setY(p.me.pos.y + 0.9))
      const hit = Math.round((1 - far / wide) * 28 * (sees(world, c, b) ? 1 : 0.35))
      if (far < wide) p.struck(who === 'a creeper' ? Math.min(hit, Math.max(0, Math.ceil(p.life.hp) - 1)) : hit, who, c, 1.6, null, null, 'blown up')
    }
    for (const o of list) if (!o.dying && o.pos.distanceTo(c) < wide - 1) mobs.hurt(o, 14 * (1 - o.pos.distanceTo(c) / wide), b.copy(o.pos).sub(c).normalize(), 1.2)
  }

  // ---- who appears
  let clock = 0
  function appear() {
    const { road, pad } = island()   // only who runs the world needs it: working it out takes a while
    const p = game.players[some(0, game.players.length - 1)], me = p.me.pos, count = f => list.reduce((n, m) => n + (f(m) && m.pos.distanceTo(me) < GONE ? 1 : 0), 0), turn = rnd(0, 6.283), far = rnd(NEAR, FAR), x = Math.floor(me.x + Math.cos(turn) * far), z = Math.floor(me.z + Math.sin(turn) * far)
    if (x < 2 || z < 2 || x > W - 3 || z > W - 3) return
    const ys = []
    for (let y = 2; y < H - 2; y++) if (stands(x, y, z)) ys.push(y)
    if (game.players.some(o => o.me.pos.distanceTo(b.set(x, me.y, z)) < NEAR - 1)) return
    const isle = isleOf(x, z), { crowd } = game.rules, night = game.sky.day < 0.4 && Math.random() < 0.7, y = night ? ys.at(-1) : ys[some(0, ys.length - 1)], cave = roofed(x, y, z)   // who lurks in the caves is counted apart: else those nobody sees would leave the land above empty
    if (game.hard() && ys.length && p.awake && isle !== 'shroom' && count(m => !tame(m) && roofed(m.pos.x, m.pos.y, m.pos.z) === cave) < (cave ? crowd / 2 : crowd)) {
      if (dark(x, y, z) <= (isle === 'ember' ? 11 : 6) && !(isle === 'main' && y > SEA && Math.min(road[x + z * W], pad[x + z * W] + 6) < 14)) {   // the road and what stands by it are safe
        const r = Math.random(), usual = r < 0.34 ? 'zombie' : r < 0.55 ? 'skeleton' : r < 0.7 ? 'creeper' : r < 0.83 ? 'spider' : r < 0.94 ? 'enderman' : 'slime', wild = isle === 'ember' ? ['magmacube', 'blaze', 'witherskeleton', 'magmacube'][some(0, 3)] : { dunes: { zombie: 'husk', slime: 'husk' }, frost: { skeleton: 'stray', spider: 'stray' } }[isle]?.[usual], name = wild || usual; if (!blocked(world, { x: x + 0.5, y, z: z + 0.5 }, KINDS[name].half, KINDS[name].tall)) add(name, x + 0.5, y, z + 0.5) }
    }
    const top = ys.findLast(y => GRAZE[world.get(x, y - 1, z)] && dark(x, y, z) > 8), grazing = top ? count(m => m.kind.tame) : HERD   // also under trees
    if (grazing < HERD && Math.random() < (grazing < 6 ? 0.4 : 0.05)) herd(x, top, z, GRAZE[world.get(x, top - 1, z)][some(0, 3)])
    const wet = y => LEVEL[world.get(x, y, z)] >= 0
    if (!ys.includes(24) && wet(22) && wet(21)) {
      let bed = 21; while (bed > 1 && wet(bed - 1)) bed--
      const r = Math.random(), y = some(bed, 21), deep = bed < 17
      if (game.hard() && p.awake && isle !== 'main' && deep && r < 0.12) { if (count(m => m.name === 'drowned') < crowd / 2) add('drowned', x + 0.5, bed, z + 0.5) }
      else if (count(m => m.kind.swims && !m.kind.sees) < FISH) add(deep && r < 0.25 ? 'squid' : deep && r < 0.32 ? 'dolphin' : isle !== 'frost' && isle !== 'ember' && r < 0.62 ? 'tropicalfish' : r < 0.85 ? 'cod' : 'salmon', x + 0.5, y + 0.3, z + 0.5)
    }
  }
  const GRAZE = { [ID.grass]: ['cow', 'sheep', 'pig', 'chicken'], [ID.mycelium]: Array(4).fill('mooshroom'), [ID.snow]: ['sheep', 'polarbear', 'cow', 'polarbear'] }
  /** The rooms under the ground and the cages of fire: whoever comes near is not alone for long. And the lord of the fortress, who is back some time after he fell. */
  let lordAt = 0, townAt = 0
  const TOWN = ['farmer', 'smith', 'mason', 'fletcher', 'butcher', 'librarian', 'cleric']
  /** Somebody for the village on the first island. */
  function settler(job, i = 0) {
    for (let tries = 0; tries < 40; tries++) {
      const x = VILLAGE.x + some(-9, 9), z = VILLAGE.z + some(-6, 8), y = [...Array(16).keys()].map(n => VILLAGE_LOW + n).find(y => stands(x, y, z) && world.land.sky[at(x, y, z)] === 15)
      if (y) { add('villager', x + 0.5, y, z + 0.5, { job, gap: 3 + i * 4 }); return }
    }
  }
  function nests() {
    const by = (x, y, z, far) => game.players.some(p => p.awake && !p.life.dead && !p.life.god && Math.hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < far)
    if (game.hard()) for (const n of NESTS) {
      const [x, y, z, name] = n
      if (now < (n.next || 0) || !by(x, y, z, 14) || world.get(x, y, z) !== ID.spawner) continue
      n.next = now + rnd(9, 18)
      if (list.reduce((k, m) => k + (m.name === name && m.pos.distanceTo(a.set(x, y, z)) < 12), 0) > 3) continue
      for (let k = 0, put = 0; k < 14 && put < 2; k++) { const i = x + some(-3, 3), j = y + some(-1, 1), l = z + some(-3, 3); if ((KINDS[name].swims ? LEVEL[world.get(i, j, l)] >= 0 : stands(i, j, l)) && !blocked(world, { x: i + 0.5, y: j, z: l + 0.5 }, KINDS[name].half, KINDS[name].tall)) { add(name, i + 0.5, j, l + 0.5); put++; world.burst(i, j + 0.5, l, 0, 10, () => [1, 0.5, 0.2]) } }
    }
    if (now >= townAt) { townAt = now + 240; const job = now > 1 && TOWN.find(job => !list.some(m => m.job === job && !m.by)); if (job) settler(job) }   // who was killed is followed by somebody else
    for (const h of HAMLETS) {   // people of the hamlets: who is missing comes back while somebody is there
      if (now < (h.next || 0) || !game.players.some(p => Math.hypot(p.me.pos.x - h.x, p.me.pos.z - h.z) < 60)) continue
      h.next = now + 4
      const job = h.who.find(job => !list.some(m => m.job === job && m.by === h))
      if (!job) { h.next = now + 240; continue }
      for (let k = 0; k < 40; k++) { const i = h.x + some(-7, 7), l = h.z + some(-7, 7); if (stands(i, h.y + 1, l) && world.land.sky[at(i, h.y + 1, l)] === 15) { add('villager', i + 0.5, h.y + 1, l + 0.5, { job, by: h, gap: 5 }); break } }
    }
    if (game.hard() && now >= lordAt && by(...THRONE, 13) && !list.some(m => m.kind.lord)) {
      lordAt = now + 1200
      add('emberlord', THRONE[0] + 0.5, THRONE[1], THRONE[2] + 0.5, { angry: true }); game.sfx('golemhit', 1, a.set(...THRONE), game.eye)
      for (const p of game.players) if (p.me.pos.distanceTo(a.set(...THRONE)) < 40) p.tell('line', 'The Ember Lord wakes', 1)
    }
  }
  /** The end of a line in the water. */
  function bob(m, dt) {
    const p = m.by
    if (!p || p.line !== m || !game.players.includes(p) || p.gone || p.life.dead || p.hand()?.id !== 'fishingrod' || p.me.pos.distanceTo(m.pos) > 22) { m.pos.y = -9; if (p?.line === m) p.line = null; return }
    if (m.bite > 0) { if ((m.bite -= dt) <= 0) { m.wait = rnd(4, 14); m.pos.y += 0.3 } return }
    if ((m.wait -= dt * (game.sky.rain > 0.5 ? 1.4 : 1)) < 0) { m.bite = 1.4; m.pos.y -= 0.3; game.sfx('splash', 1, m.pos, game.eye); world.burst(m.pos.x - 0.5, m.pos.y, m.pos.z - 0.5, 0, 14, () => [0.6, 0.8, 1]) }
  }
  function herd(x, y, z, name) {
    for (let i = 0, n = some(2, 3); i < n; i++) { const p = { x: x + 0.5 + rnd(-2, 2), y: y + 1.1, z: z + 0.5 + rnd(-2, 2) }; if (!blocked(world, p, KINDS[name].half, KINDS[name].tall)) add(name, p.x, p.y, p.z) }
  }

  const roofed = (x, y, z) => world.land.sky[at(Math.floor(x), Math.floor(y), Math.floor(z))] < 15
  /** An enderman is somewhere else at once: near `to`, or anywhere around. Returns whether it found a place. */
  function blink(m, to = m.pos, wide = 14) {
    for (let n = 0; n < 24; n++) {
      const x = Math.floor(to.x + rnd(-wide, wide)), z = Math.floor(to.z + rnd(-wide, wide))
      if (x < 2 || z < 2 || x > W - 3 || z > W - 3) continue
      for (let y = Math.min(H - 4, Math.floor(to.y) + 7), low = Math.max(2, y - 14); y > low; y--) {
        if (!stands(x, y, z) || !free(x, y + 2, z) || game.sky.rain > 0.5 && !roofed(x, y + 2, z) && n < 16 || blocked(world, { x: x + 0.5, y, z: z + 0.5 }, m.half, m.tall)) continue
        for (const p of [m.pos.clone(), m.pos.set(x + 0.5, y, z + 0.5)]) { world.burst(p.x - 0.5, p.y + 1.2, p.z - 0.5, 0, 24, () => [0.75, 0.25, 1], 1.4); game.sfx('warp', 0.8, p, game.eye) }
        m.v.set(0, 0, 0); m.high = y
        return true
      }
    }
    return false
  }
  /** A boat nobody sits in: it floats, goes with the stream and comes to rest. */
  function drift(m, dt) {
    m.sore -= dt; m.hp = Math.min(m.kind.hp, m.hp + dt)
    if (m.rider) return
    let deep = 0
    while (deep < 1 && wet(world, m.pos, deep + 0.02)) deep += 0.04
    const s = deep ? stream(world, m.pos) : { x: 0, z: 0 }, k = 1 - Math.exp(-(deep ? 1.2 : 8) * dt)
    m.v.x += (s.x * 1.4 - m.v.x) * k; m.v.z += (s.z * 1.4 - m.v.z) * k
    m.v.y = deep ? m.v.y + (Math.min(2.5, (deep - 0.12) * 6) - m.v.y) * Math.min(1, 6 * dt) : m.v.y - 24 * dt
    move(world, m, dt, 0)
  }

  /** A ball of fire toward somebody. aside: how far past them, in radians. */
  function hurl(m, p, aside = 0) {
    const from = a.copy(m.pos).setY(m.pos.y + m.tall * 0.75).clone(), aim = b.copy(p.head).sub(from), t = aim.length() / 15
    aim.y += 7 * t * t
    game.drops.arrow(from, aim.normalize().multiplyScalar(15).applyAxisAngle(UP, aside), 5, m, false, true); game.sfx('flint', 1, m.pos, game.eye)
  }
  /** What a villager does besides walking about: runs from monsters, greets who comes by, gets well again, fetches more to sell. */
  function live2(m, dt, p, far) {
    m.hp = Math.min(m.kind.hp, m.hp + dt / 4)
    if (m.sold && (m.fetch = (m.fetch ?? RESTOCK) - dt) < 0) { m.fetch = RESTOCK; m.sold = {} }
    const say = text => { m.says = text; m.speech = 4 }
    if (m.says && (m.speech -= dt) < 0) m.says = ''
    m.quiet = (m.quiet || 0) - dt; m.fear = (m.fear || 0) - dt
    if (m.fear < 0) {
      m.fear = 0.4
      let foe = null, near = 9
      for (const o of list) if (o.kind.sees && !o.kind.calm && !o.dying) { const d = o.pos.distanceTo(m.pos); if (d < near) { near = d; foe = o } }
      if (foe && sees(world, a.copy(m.pos).setY(m.pos.y + 1.6), b.copy(foe.pos).setY(foe.pos.y + 1))) { m.scared = 1.5; m.think = 0.6; m.going = Math.atan2(foe.pos.x - m.pos.x, foe.pos.z - m.pos.z) + rnd(-0.4, 0.4); if (!m.says) say(cry()) }
    }
    if (m.quiet < 0 && !m.says && far < 5 && p.awake && !p.life.dead && m.scared < 0) { m.quiet = rnd(25, 50); say(hello(m.job, p.name, game.sky.day < 0.3)); game.sfx('villager', 0.6, m.pos, game.eye) }
  }
  // ---- what one does
  /** A copper golem after somebody who gets away from it: on wings, a little faster than they are, over whatever is in between. Returns whether it flies. */
  function soar(m, p, dt) {
    const { pos, v } = m, to = p.me.pos, off = Math.hypot(to.x - pos.x, to.z - pos.z), up = to.y - pos.y
    m.flees ??= 0; if (m.seen && dt > 0) m.flees = Math.min(50, m.flees + (Math.min(200, m.seen.distanceTo(to) / dt) - m.flees) * Math.min(1, dt * 4))
    m.seen = (m.seen || to.clone()).copy(to)
    if (!m.angry || p.life.dead) return m.glide = false
    const under = roofed(to.x, to.y + 1, to.z) && off < 9   // indoors it goes on foot
    if (!m.glide) { if (under || roofed(pos.x, pos.y + 1, pos.z) || off < 7 && up < 2.5) return false; m.glide = true; v.y = 9; game.sfx('swing', 1, pos, game.eye) }
    else if (under || m.ground && off < 2.5 && up < 1.6) return m.glide = false
    const clear = sees(world, a.copy(pos).setY(pos.y + 0.7), p.head), pace = m.flees + Math.max(4, Math.min(14, off * 2)), aim = b.copy(to).sub(pos)
    if (!clear || m.wall) aim.set(aim.x, Math.max(8, off), aim.z)   // something is in the way: over it
    v.lerp(aim.normalize().multiplyScalar(pace), Math.min(1, dt * 5))
    m.look[1] = Math.asin(Math.max(-1, Math.min(1, v.y / (v.length() || 1)))); m.high = pos.y
    return true
  }
  function live(m, dt, near) {
    if (m.kind.boat) return drift(m, dt)
    if (m.kind.bob) return bob(m, dt)
    if (m.kind.lord) { m.says = `Ember Lord ${Math.ceil(m.hp)} / ${m.kind.hp}`; if (m.angry && (m.throw = (m.throw ?? 4) - dt) < 0) { m.throw = rnd(3, 6); for (let i = -1; i <= 1; i++) hurl(m, game.near(m.pos), i * 0.16) } }
    const { kind, pos, v } = m, p = m.foe ?? near, me = p.me, far = pos.distanceTo(me.pos), water = wet(world, pos, 0.3), cell = cellOf(world, pos, 0.2)
    m.sore -= dt; m.swing = Math.max(0, m.swing - dt * 3); m.wait -= dt; m.rest -= dt; m.love -= dt; m.scared -= dt
    if (m.baby > 0) m.baby -= dt
    if (m.bare > 0) m.bare -= dt
    if (m.name === 'chicken' && !(m.baby > 0) && (m.lay = (m.lay ?? rnd(120, 360)) - dt) < 0) { m.lay = rnd(240, 480); game.drops.item({ id: 'egg', n: 1 }, a.copy(pos).setY(pos.y + 0.2).clone()); game.sfx('pickup', 0.4, pos, game.eye) }
    if ((m.gap -= dt) < 0) { m.gap = rnd(6, 18); if (kind.sound && kind.sound !== 'creeper' && !kind.guards) game.sfx(kind.sound, 0.7, pos, game.eye) }
    const lava = HEAT[cell] >= 0
    if (kind.fireproof) m.fire = 0; else if (lava) m.fire = 5; else if (cell === ID.campfire || cell === ID.fire) m.fire = Math.max(m.fire, 2); else if (water || game.sky.rain > 0.5) m.fire = 0
    if (kind.burns && game.sky.day > 0.75 && !water && !game.sky.raining && world.land.sky[at(Math.floor(pos.x), Math.floor(pos.y + 1), Math.floor(pos.z))] === 15) m.fire = Math.max(m.fire, 1.5)
    if (m.fire > 0) { m.fire -= dt; if ((m.hot -= dt) < 0) { m.hot = 1; game.sfx('burn', 0.6, pos, game.eye); mobs.hurt(m, lava ? 4 : 2, null, 0, lava ? null : m.lit) } } else m.lit = null
    if (m.dying) return

    if (m.job) live2(m, dt, p, far)

    // whom does it mind?
    let pace = 0, goal = null
    const prey = p.awake && !p.life.dead && !p.life.god && (kind.sees || kind.guards || m.foe && 100)
    if (kind.stares) {
      const open = game.sky.rain > 0.5 && !roofed(pos.x, pos.y + 2, pos.z)
      if ((water || open) && (m.damp = (m.damp || 0) - dt) < 0) { m.damp = 0.5; m.angry = false; mobs.hurt(m, 1); if (m.dying) return }
      const eyes = a.copy(pos).setY(pos.y + 2.65), d = p.head.distanceTo(eyes), met = prey && !m.angry && d < kind.sees && p.aim && b.copy(eyes).sub(p.head).divideScalar(d).dot(p.aim) > 1 - 0.03 / Math.max(1, d) && sees(world, eyes, p.head)
      m.met = met ? (m.met || 0) + dt : 0
      if (m.met > 0.25) { m.met = 0; m.angry = true; game.sfx('stare', 1, pos, game.eye) }
      if (m.angry && (m.jump = (m.jump ?? 3) - dt) < 0) { m.jump = rnd(2.5, 5); if (far > 7) blink(m, me.pos, 4) }
      if (!m.angry && game.sky.day > 0.75 && !roofed(pos.x, pos.y + 2, pos.z) && Math.random() < dt / 6) blink(m)
    } else if (kind.sees && !kind.calm && prey && !m.angry && far < kind.sees && (m.think -= dt) < 0) { m.think = 0.5; m.angry = (m.name !== 'spider' || dark(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z)) < 9) && sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.85), p.head) }
    if (m.angry && (!prey || far > prey * 1.6)) m.angry = false
    let foe = null
    if (kind.guards) for (const o of list) if (o.kind.sees && !o.dying && o.name !== 'creeper' && Math.abs(o.pos.y - pos.y) < 4 && o.pos.distanceTo(pos) < (foe ? foe.pos.distanceTo(pos) : kind.guards)) foe = o
    if (m.angry) {
      const flat = Math.hypot(me.pos.x - pos.x, me.pos.z - pos.z), level = Math.abs(me.pos.y - pos.y) < 1.6, clear = kind.shoots || m.name === 'creeper' ? sees(world, a.copy(pos).setY(pos.y + 1.6), p.head) : level
      goal = kind.swims && water ? Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)) : toward(m, p); pace = kind.chase || kind.pace
      const face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z))
      if (kind.shoots && clear) {
        if (flat < 5) { goal = face + Math.PI; pace *= 0.8 } else if (flat < 11) pace = 0
        m.face = face
        if (m.wait < 0 && flat < 16) {
          m.wait = rnd(1.8, 2.6)
          if (kind.bolts) hurl(m, p, rnd(-0.05, 0.05)); else {
          const from = a.copy(pos).setY(pos.y + 1.5).clone(), aim = b.copy(p.head).sub(from), t = aim.length() / 19
          aim.y += 7 * t * t
          game.drops.arrow(from, aim.normalize().multiplyScalar(19).add(new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 0.6), rnd(-1, 1))), kind.hit, m)
          game.sfx('bow', 0.8, pos, game.eye) }
        }
      } else m.face = null
      if (m.name === 'creeper') {
        if (flat < 3 && level && clear || m.fuse > 0 && flat < 5 && clear) { if (!m.fuse) game.sfx('fuse', 1, pos, game.eye); m.fuse += dt; pace = 0; if (m.fuse > 1.5) return boom(m) } else m.fuse = Math.max(0, m.fuse - dt)
      } else if (kind.hit && !kind.shoots && flat < m.half + (kind.lord ? 1.6 : 0.95) && level && m.wait < 0) { m.wait = 1; m.swing = 1; if (p.struck(kind.hit, kind.called || `a ${m.name}`, pos, kind.guards || kind.lord ? 2 : 1, m) && kind.curse) p.life.effect(...kind.curse); if (kind.guards) game.sfx('golemhit', 1, pos, game.eye) }
      if (m.name === 'spider' && flat > 2 && flat < 4.5 && m.ground && m.wait < -0.6) { m.wait = 0.2; v.set(-Math.sin(face) * 6, 6, -Math.cos(face) * 6) }
    } else if (foe) {   // it walks up to a monster and throws it into the air
      goal = m.face = Math.atan2(-(foe.pos.x - pos.x), -(foe.pos.z - pos.z)); pace = kind.pace * 1.6
      if (Math.hypot(foe.pos.x - pos.x, foe.pos.z - pos.z) < m.half + foe.half + 0.7) {
        pace = 0
        if (m.wait < 0 && Math.abs(foe.pos.y - pos.y) < 2) { m.wait = 1.2; m.swing = 1; game.sfx('golemhit', 1, pos, game.eye); if (mobs.hurt(foe, some(7, 21), b.copy(foe.pos).sub(pos).setY(0).normalize(), 0.5)) foe.v.y = 9 }
      }
    } else if (m.scared > 0) { pace = kind.pace * 1.9; if ((m.think -= dt) < 0) { m.think = rnd(0.5, 1.2); m.going = rnd(0, 6.283) } goal = m.going }
    else {
      const hand = kind.food && !p.life.dead && kind.food.includes(p.hand()?.id) && far < 9
      const mate = m.love > 0 && list.find(o => o !== m && o.name === m.name && o.love > 0 && o.pos.distanceTo(pos) < 9)
      if (mate) {
        goal = Math.atan2(-(mate.pos.x - pos.x), -(mate.pos.z - pos.z)); pace = kind.pace
        if (mate.pos.distanceTo(pos) < m.half * 2 + 0.5) { m.love = mate.love = 0; m.rest = mate.rest = 60; add(m.name, pos.x, pos.y + 0.05, pos.z, { baby: 120 }); game.drops.xp(some(1, 4), pos); game.sfx('love', 1, pos, game.eye) }
      } else if (hand) { goal = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)); pace = far > 2.2 ? kind.pace : 0; m.face = goal }
      else {
        if (!kind.food || !hand) m.face = null
        if ((m.think -= dt) < 0) { m.think = rnd(2, 7); m.going = Math.random() < 0.55 || kind.swims ? rnd(0, 6.283) : null; const here = m.job && m.by || VILLAGE; if (kind.folk && !m.made && Math.hypot(pos.x - here.x, pos.z - here.z) > 13) m.going = Math.atan2(-(here.x - pos.x), -(here.z - pos.z)) + rnd(-0.6, 0.6) }
        if (m.going !== null) { goal = m.going; pace = kind.pace * 0.7 }
        if (m.home) { pace = 0; goal = null; if (far < 16) goal = m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)); else if (Math.hypot(pos.x - m.home[0], pos.z - m.home[2]) > 1) { goal = Math.atan2(-(m.home[0] - pos.x), -(m.home[2] - pos.z)); pace = kind.pace } }   // who tells a story stays where people find them, and minds whoever is near
        if (kind.works) { goal = m.to ? Math.atan2(-(m.to[0] - pos.x), -(m.to[2] - pos.z)) : null; pace = m.to ? Math.min(kind.pace, 0.5 + 5 * Math.hypot(m.to[0] - pos.x, m.to[2] - pos.z)) : 0; if (!m.to && m.at != null) m.face = m.at; else if (!m.to && m.swing < 0.05 && far < 8) m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)) }
        if (p.trading() === m) { goal = m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)); pace = 0 }
      }
    }
    // no walking into water, off cliffs or into fire for fun
    if (goal !== null && pace && !kind.swims && !kind.works && !m.angry && m.ground) {
      const x = Math.floor(pos.x - Math.sin(goal) * (m.half + 0.7)), z = Math.floor(pos.z - Math.cos(goal) * (m.half + 0.7)), y = Math.floor(pos.y + 0.1)
      if (![1, 0, -1, -2].some(u => floor(x, y + u, z)) || LEVEL[world.get(x, y, z)] >= 0 || LEVEL[world.get(x, y - 1, z)] >= 0 || world.get(x, y, z) === ID.campfire || world.get(x, y, z) === ID.fire || HEAT[world.get(x, y - 1, z)] >= 0) { m.going = goal + Math.PI + rnd(-0.8, 0.8); pace = 0 }
    }

    // and its body
    const face = m.face ?? goal, flies = m.foe && soar(m, p, dt)
    if (face !== null) { let d = (face - m.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; m.yaw += d * Math.min(1, dt * 8) }
    const grip = 1 - Math.exp(-(m.ground || water ? 9 : 1.2) * dt)
    let px = goal === null ? 0 : -Math.sin(goal) * pace, pz = goal === null ? 0 : -Math.cos(goal) * pace
    if (water && !kind.swims) { px *= 0.6; pz *= 0.6 }
    if (water) { const s = stream(world, pos); px += s.x * 1.4; pz += s.z * 1.4 }
    if (flies) { /* its speed is set */ } else if (kind.swims && (water || !kind.walks)) {
      if (water) { v.x += (px - v.x) * grip; v.z += (pz - v.z) * grip; v.y += ((m.angry ? Math.max(-2.4, Math.min(2.4, (me.pos.y + 0.4 - pos.y) * 1.6)) : kind.walks ? -1.5 : wet(world, pos, 1.1) ? Math.sin(m.walk * 0.13) * 0.4 : -0.6) - v.y) * grip; if (kind.walks && m.wall && m.angry) v.y = 5; if (m.wall) m.think = 0 }
      else { v.y -= 24 * dt; if (m.ground) { v.set(rnd(-1.5, 1.5), 4, rnd(-1.5, 1.5)); if ((m.dry = (m.dry || 0) + 1) > 12) return die(m) } }
    } else {
      if (kind.hops) {
        m.squash += ((m.ground ? 1 : 1.18) - m.squash) * dt * 9
        if (m.ground) { v.x *= 0.7; v.z *= 0.7; if (goal !== null && (m.hop = (m.hop ?? rnd(0.3, 1.2)) - dt) < 0) { m.hop = m.angry ? rnd(0.3, 0.8) : rnd(0.8, 2.2); m.squash = 0.7; v.set(px, 7.6, pz); game.sfx('slime', 0.5, pos, game.eye) } }
      } else { v.x += (px - v.x) * grip; v.z += (pz - v.z) * grip }
      if (kind.hovers) { const up = m.angry ? Math.min(me.pos.y + 2.2 + Math.sin(now * 1.3 + m.uid) * 0.8, pos.y + 2) - pos.y : -1; v.y += (Math.max(-2, Math.min(2.5, up * 1.5)) - v.y) * Math.min(1, dt * 5); m.high = pos.y }
      else v.y = water ? v.y + ((wet(world, pos, m.tall * 0.6) ? 3 : 0) - v.y) * dt * 6 : Math.max(m.name === 'chicken' ? -2 : -50, v.y - 29 * dt)
      if (m.wall && pace) { if (kind.climbs) v.y = 3; else if (m.ground && !kind.hops) v.y = 8.6 }
    }
    if (m.ground || water) m.high = pos.y; else m.high = Math.max(m.high, pos.y)
    move(world, m, dt, 0.6)
    if (m.ground && m.high - pos.y > 3.5 && m.name !== 'chicken' && !kind.climbs && !kind.guards) { const fell = m.high - pos.y - 3; m.high = pos.y; mobs.hurt(m, fell) }
    const going = Math.hypot(v.x, v.z)
    m.walk += (kind.swims ? 9 : going * (m.tall < 1 ? 4.5 : 2.66)) * dt
    m.stride += ((m.ground ? Math.min(1, going / 4.4) : 0.1) - m.stride) * Math.min(1, dt * 10)
    if (flies) return
    // it looks at us when we are near
    if (kind.works && m.at != null && m.eyes) { m.look[0] += -m.look[0] * dt * 8; m.look[1] += (Math.max(-0.9, Math.min(0.9, -Math.atan2(m.eyes[1] - pos.y - 1, Math.hypot(m.eyes[0] - pos.x, m.eyes[2] - pos.z)))) - m.look[1]) * dt * 8; return }   // his eyes are on his work
    const seen = far < (m.home ? 16 : 8) && (m.angry || m.home || Math.sin(m.walk + m.yaw * 9) > -0.4), n = seen ? Math.atan2(-(p.head.x - pos.x), -(p.head.z - pos.z)) - m.yaw : 0, turn = Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(n), Math.cos(n))))
    m.look[0] += (turn - m.look[0]) * dt * 5; m.look[1] += ((seen ? -Math.atan2(p.head.y - pos.y - m.tall * 0.85, far) : 0) - m.look[1]) * dt * 5
  }

  const mobs = {
    list, add, explode,
    /** The first one a ray meets: { mob, far }, or null. */
    along(o, d, reach, not) {
      let best = null
      for (const m of list) { if (m === not || m.dying || m.kind.bob) continue; const far = rayBox(o, d, m.pos, m.half + 0.1, m.tall); if (far <= reach && (!best || far < best.far)) best = { mob: m, far } }
      return best
    },
    /** No arrow hits an enderman. */
    dodge: m => !!m.kind.stares && blink(m),
    /** push: the way it is knocked, and how hard. Returns whether it felt it. */
    hurt(m, amount, push, hard = 0.4, by = null) {
      if (m.kind.safe || m.dying || m.sore > 0 && push) return false
      if (m.kind.boat) {
        m.hp -= Math.max(1, amount); m.sore = 0.4
        game.sfx.block(ID.planks, 0.8, m.hp > 0 ? 'dig' : 'break', m.pos)
        if (m.hp <= 0) { m.rider?.alight(); world.burst(m.pos.x - 0.5, m.pos.y + 0.2, m.pos.z - 0.5, ID.planks, 20); if (!by?.life.god) game.drops.item({ id: 'boat', n: 1 }, a.copy(m.pos).setY(m.pos.y + 0.4)); m.pos.y = -9 }
        return true
      }
      m.hp -= amount
      m.sore = 0.4
      if (push && !m.kind.guards && !m.kind.lord) { m.v.x += push.x * hard * 13; m.v.z += push.z * hard * 13; if (!m.kind.swims) m.v.y = Math.max(m.v.y, 5) }
      game.sfx('hit', 0.7, m.pos, game.eye)
      if (m.kind.sound) game.sfx(m.kind.sound, 0.8, m.pos, game.eye)
      if (by && m.job) for (const g of list) if (g.kind.guards && !g.made && g.pos.distanceTo(m.pos) < 20) g.angry = true   // the village has a guard
      if (m.kind.guards) { if (by && !m.made) m.angry = true } else if (tame(m) && !m.kind.calm) { m.scared = 5; m.think = 0; m.love = 0 } else if (by) m.angry = true
      if (m.hp <= 0) die(m, by); else if (m.kind.stares && Math.random() < 0.4) blink(m)
      return true
    },
    /** Sets it on fire. by: whose work it is if it burns to death. */
    ignite(m, seconds, by) { if (m.kind.fireproof || m.kind.safe || m.kind.boat) return; m.fire = Math.max(m.fire, seconds); m.lit = by },
    /** Gives it food. Returns whether it took it. */
    feed(m, id) {
      if (m.kind.guards && id === 'iron' && m.hp < 100 && !m.dying) { m.hp = Math.min(100, m.hp + 25); game.sfx.block(ID.ironblock, 0.8, 'break', m.pos); return true }   // an ingot mends it
      if (!m.kind.food?.includes(id)) return false
      if (m.baby > 0) { m.baby *= 0.9; return true }
      if (m.rest > 0 || m.love > 0) return false
      m.love = 30
      game.sfx('love', 1, m.pos, game.eye)
      world.burst(m.pos.x - 0.5, m.pos.y + m.tall, m.pos.z - 0.5, 0, 8, () => [1, 0.25, 0.35])
      return true
    },
    /** Shears on a sheep: its wool, which grows again. */
    shear(m) {
      if (m.name !== 'sheep' || m.baby > 0 || m.bare > 0) return false
      m.bare = 150
      game.drops.item({ id: 'wool', n: some(1, 3) }, a.copy(m.pos).setY(m.pos.y + 0.8).clone())
      game.sfx.block(ID.wool, 0.8, 'break', m.pos)
      return true
    },
    calm() { for (const m of list) m.angry = false },
    /** The first herds, and the village. */
    settle() {
      for (const name of ['cow', 'sheep', 'pig', 'chicken', 'cow']) for (let tries = 0; tries < 60; tries++) {   // on the other islands they appear when somebody comes
        const x = some(20, MAIN - 20), z = some(20, MAIN - 20), y = [...Array(H - 4).keys()].reverse().find(y => y > 2 && stands(x, y, z))
        if (y && y < 44 && world.get(x, y - 1, z) === ID.grass && Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > VILLAGE.r && Math.hypot(x - SPAWN[0], z - SPAWN[2]) > 9) { herd(x, y, z, name); break }
      }
      for (let tries = 0; tries < 200; tries++) {   // the guard of the village
        const x = VILLAGE.x + some(-9, 9), z = VILLAGE.z + some(-6, 8), y = [...Array(16).keys()].map(n => VILLAGE_LOW + n).find(y => stands(x, y, z) && world.land.sky[at(x, y, z)] === 15), p = { x: x + 0.5, y, z: z + 0.5 }
        if (y && !blocked(world, p, KINDS.golem.half, KINDS.golem.tall)) { add('golem', p.x, y, p.z); break }
      }
      TOWN.forEach(settler)
    },
    update(dt) {
      now += dt
      if (!game.players.length) return
      if ((clock += dt) > 0.4) { clock = 0; game.players.forEach(appear); nests() }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {   // nobody stands in anybody
        const p = list[i], q = list[j], dx = p.pos.x - q.pos.x; if (dx > 3 || dx < -3) continue
        const dz = p.pos.z - q.pos.z, r = p.half + q.half, d = Math.hypot(dx, dz)
        if (d < r && d > 1e-3 && Math.abs(p.pos.y - q.pos.y) < 1.5) { const k = (r - d) / d * 5 * dt * 6; p.v.x += dx * k; p.v.z += dz * k; q.v.x -= dx * k; q.v.z -= dz * k }
      }
      for (let i = list.length; i--;) {
        const m = list[i], near = game.near(m.pos), far = m.pos.distanceTo(near.me.pos)
        if (m.dying) {
          m.dying += dt / 0.7
          m.v.y -= 29 * dt; m.v.x *= 0.9; m.v.z *= 0.9
          move(world, m, dt, 0)
          if (m.dying > 1) {
            world.burst(m.pos.x - 0.5, m.pos.y, m.pos.z - 0.5, 0, 12, () => { const g = rnd(0.7, 1); return [g, g, g] })
            for (let n = 0; n < (m.splits || 0); n++) add(m.kind.splits, m.pos.x + rnd(-0.3, 0.3), m.pos.y + 0.1, m.pos.z + rnd(-0.3, 0.3), { angry: true })
            list.splice(i, 1)
          }
          continue
        }
        if (!game.hard() && !tame(m) || far > GONE && !m.kind.tame && !m.kind.folk || !tame(m) && !m.angry && !m.kind.burns && game.sky.day > 0.9 && far > 24 && Math.random() < dt / 20 || m.pos.y < -4) { list.splice(i, 1); continue }
        if (far > 70) continue   // too far to be seen: it waits
        const step = far > 36 ? 0.05 : 1 / 60   // from afar nobody sees the finer steps
        for (let left = Math.min(dt, 0.05); left > 1e-6; left -= step) { live(m, Math.min(left, step), near); if (m.dying) break }
      }
    },
    draw(time) {
      for (const m of list) {
        if (m.pos.distanceTo(game.eye) > 80) continue
        const look = world.light(Math.floor(m.pos.x), Math.min(H - 1, Math.floor(m.pos.y + m.tall * 0.6)), Math.floor(m.pos.z)), baby = m.baby > 0, puff = m.fuse ? 1 + 0.12 * m.fuse + 0.03 * Math.sin(time * 40) : 1
        if (m.fire > 0 && Math.random() < 0.3) world.burst(m.pos.x - 0.5, m.pos.y + rnd(0, m.tall), m.pos.z - 0.5, 0, 1, () => [1, rnd(0.4, 0.8), 0.1])
        if (m.kind.stares && Math.random() < 0.35) world.burst(m.pos.x - 0.5 + rnd(-0.5, 0.5), m.pos.y + rnd(0.2, 2.6), m.pos.z - 0.5 + rnd(-0.5, 0.5), 0, 1, () => [0.7, 0.2, 1])
        const shiver = m.kind.stares && m.angry ? 0.04 : 0
        bodies.figure(m.bare > 0 ? 'shorn' : m.skin || m.job || m.kind.model || m.name, shiver ? { x: m.pos.x + rnd(-shiver, shiver), y: m.pos.y, z: m.pos.z + rnd(-shiver, shiver) } : m.pos, m.fire > 0 ? [Math.max(look[0], 1), Math.max(look[1], 0.7), Math.max(look[2], 0.4)] : look, {
          yaw: m.yaw, head: [m.look[0], m.look[1]], walk: m.walk, stride: m.stride, age: time, swing: m.swing, both: m.kind.guards, size: (baby ? 0.55 : 1) * (m.kind.size || 1) * puff, big: baby ? 1.5 : 1, squash: m.kind.hops ? m.squash : 0,
          arms: m.kind.grabs || m.name === 'copper' && m.hold ? 'out' : m.kind.bow && m.angry ? 'aim' : null, hold: m.kind.bow ? 'bow' : m.kind.holds || m.hold || null, worn: m.name === 'copper' && m.angry ? WINGS : null, fly: m.glide, dive: m.look[1], flap: m.name === 'chicken' && !m.ground ? Math.abs(Math.sin(time * 22)) * 1.3 : 0,
          tilt: m.dying ? Math.min(1, m.dying * 1.6) * Math.PI / 2 : 0, flash: m.dying || m.sore > 0.1 ? -0.55 : m.fuse && Math.sin(m.fuse * m.fuse * 22) > 0 ? 0.6 : 0,
        })
      }
    },
  }
  return mobs
}
