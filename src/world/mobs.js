// Animals and monsters. Few at a time, and simple minds: one map of ways to us serves every hunter.
import * as THREE from 'three'
import { BLOCKS, H, HEAT, ID, W, at, inside, LEVEL } from './land.js'
import { SEA, SPAWN } from './spot.js'
import { HOME, inTown } from './leafvillage.js'
import { MISSIONS, NEEDS } from './tale.js'
import { ISLES, MAIN, ONI, SHIP, SKY, island, isleOf, onOni, onSky } from './island.js'
import { HAMLETS, LAIRS, NESTS, POSTS } from './isles.js'
import { ACTS, CALLS, ESCORTS, FOES, FRIENDS, LORDS, PAIRS, PEOPLE, boxesOf, leaves, mightOf, STORY } from './lords.js'
import { createFinale } from './finale.js'
import { dayLeft } from './sky.js'
import { partOf } from './items.js'
import { VILLAGE } from './places.js'
import { levelOf } from './charms.js'
import { RESTOCK, cry, hello } from './trade.js'
import { blocked, cellOf, move, rayBox, sees, stream, wet } from './body.js'

const some = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), rnd = (a, b) => a + Math.random() * (b - a)
const WINGS = [null, { id: 'elytra' }]   // what a copper golem wears that is after somebody
const HERD = 16, FISH = 9, NEAR = 18, FAR = 40, GONE = 64, AWAY = 170, VILLAGE_LOW = 24   // AWAY: from how far a dragon is seen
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
  ...LORDS, ...FOES, ...FRIENDS, ...ESCORTS, ...STORY,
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
/** The same creature on the side an operator chose for it: 1: a friend, who goes along and strikes monsters, 2: a foe of the players, 0: as it always is. The page asks this too, for the colour of a name. */
const SIDED = new Map(), NO = { ally: undefined, lord: undefined, folk: undefined, safe: undefined, guards: undefined, sees: undefined, calm: undefined, tame: undefined, food: undefined, stares: undefined, clone: undefined }
export function sided(name, side) {
  const k = KINDS[name], key = name + side; if (!side || (side === 1 ? k.ally : k.sees && !k.calm)) return k
  if (!SIDED.has(key)) {
    const hit = k.hit || k.deals?.[1] || Math.max(2, Math.min(8, Math.round(k.hp / 8))), el = k.power?.el ?? k.shot ?? 7, called = k.called || `a ${name}`
    SIDED.set(key, side === 1 ? { ...k, ...NO, ally: true, folk: true, safe: true, guards: 26, with: '', called, hit: undefined, arts: undefined, shoots: undefined, burns: undefined, becomes: undefined, half2: undefined, splits: undefined, pace: Math.max(k.pace, 3.6), deals: [hit, hit + 3], rest: 1.2, reach: 0.8, power: { from: k.lord || k.arts || k.shoots ? 16 : 0, every: 4, el, deals: [hit + 2, hit * 2 + 2], word: '' }, cries: [], shouts: [''] }
      : { ...k, ...NO, called, sees: 26, hit, pace: Math.max(k.pace, 3), moves: undefined, ...(k.ally ? { voice: 'man', speaks: null, el, shot: el, xp: 20, arts: k.holds ? ['combo', 'step'] : ['combo', 'volley'] } : {}) })
  }
  return SIDED.get(key)
}
const UP = new THREE.Vector3(0, 1, 0)
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]

/** Where only those belong whom the story put there: on Onigashima, in the Hidden Leaf Village and aboard the ship of the straw hats. No animals and no monsters of the wild; fish may swim by, and the caves far below the village stay what they are. */
export const quiet = (x, y, z) => Math.hypot(x - ONI.x, z - ONI.z) < ONI.r + 8 || inTown(x, z) && y > HOME.y - 6 || Math.abs(x - SHIP.x) < 25 && Math.abs(z - SHIP.z) < 13
/** Whether it is a monster of the wild that nobody called: it may not walk in there either. */
const stray = m => !!m.kind.sees && !m.kind.lord && !m.kind.ally && !m.kind.clone && !FOES[m.name] && !m.post && !m.summoned
/** The people of the Hidden Leaf Village speak, each with their own voice (tools/voices.json), instead of humming. */
export const ninja = m => !!m.skin?.startsWith('ninja')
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

  const chat = {}   // until when nobody else of a kind speaks
  const fx = (name, ...a) => game.fx?.(name, ...a), voice = (m, how) => m.job && ninja(m) ? how === 'say' ? null : `v.${m.skin}.hurt` : m.kind.voice ? `${m.kind.voice}.${how}` : m.kind.sound, elOf = m => m.kind.shot || 7
  /** How much health a lord has against that many: as much again for each more of a party. How hard he hits, see mightOf. */
  const full = m => m.kind.hp * (m.party || 1)
  /** by: the player who did it, or null. */
  function die(m, by) {
    if (m.dying) return
    m.dying = 0.001
    if (by) by.stats.killed++
    m.v.multiplyScalar(0.3)
    if (m.kind.splits) m.splits = some(2, 3)
    if (m.kind.becomes) {   // he was only the first half of it
      const n = add(m.kind.becomes, m.seat[0], m.seat[1], m.seat[2], { lair: m.lair, seat: m.seat, with: m.with, side: m.side, hitAt: m.hitAt, cried: m.cried, party: m.party, hp: full({ kind: KINDS[m.kind.becomes], party: m.party }), yaw: m.yaw, angry: true, next: 2.8, act: { move: 'guard', left: 2.4 }, cast: true }); lift(n); n.high = n.pos.y; const el = elOf(m); if (n.kind.drake) { n.glide = true; n.aloft = 12 }   // a dragon rises out of him at once
      for (let i = 0; i < 5; i++) { const x = n.pos.x + rnd(-3, 3), z = n.pos.z + rnd(-3, 3); fx(n.kind.drake || m.kind.drake ? 'strike' : 'whirl', x, n.pos.y, z, n.kind.drake || m.kind.drake ? 4 : el, 2) } if (n.kind.turns) fx('dragonrise', n.pos.x, n.pos.y, n.pos.z, 8); fx('burst', m.pos.x, m.pos.y + 1, m.pos.z, el, 4); game.sfx('boom', 1, n.pos, game.eye); if (['patolli', 'gaara'].includes(m.name)) { m.spoke = 0; speak(m, 'fall'); n.hails = true; n.spoke = now + 5 } greet(n); return   // his last words first, and only then the other one speaks
    }
    if (m.post && !list.some(o => o !== m && o.post === m.post && !o.dying)) back.set(m.post, now + 240)   // both of them
    if (m.kind.lord) {
      for (const p of game.players) {
        p.tell('line', `${m.kind.title} has fallen${by ? `. ${by.name} struck the last blow` : ''}`, 1)
        if (p.gone || p.me.pos.distanceTo(m.pos) > 72) continue
        if (!m.lair) { game.bequeath?.(p, m); continue }   // called up by an operator
        if (!m.with?.has(p)) continue   // who only stood by keeps their own fight
        const { xp, loot } = won(p, m.lair) ? KINDS.pirate : m.kind, again = won(p, m.lair) && m.kind.fruit ? leaves(m.kind.fruit) : []; // who has won before gets no more than for anybody they meet on the way
        p.stats[`slew_${m.name}`] = 1; p.life.gain(xp); p.beat?.(m.name)
        for (const [id, n] of [...loot(m), ...again]) if (n) { const left = p.take({ id, n }); if (left) p.drop({ id, n: left }) }
      }
      if (m.lair) back.set(m.lair, now + 60)   // he is soon back in his place, for whoever has not beaten him
    }
    if (voice(m, 'die')) game.sfx(voice(m, 'die'), m.kind.lord ? 0.6 : 1, m.pos, game.eye)
    if (m.part) finale?.rests(m)
    m.spoke = 0; speak(m, 'fall'); if (m.kind.speaks && Math.random() < 0.2 && now > (chat[m.kind.speaks] || 0)) { chat[m.kind.speaks] = now + 20; game.sfx(`v.${m.kind.speaks}.die`, 1, m.pos, game.eye) }
    if (m.baby > 0 || m.kind.lord && m.lair) return   // each of those who beat a lord has had their own share
    const more = m.kind.lord ? 0 : levelOf(by?.hand(), 'looting')
    for (const [id, n] of m.kind.loot(m)) if (n) game.drops.item({ id: m.fire > 0 && COOKED[id] || id, n: n + some(0, more) }, a.copy(m.pos).setY(m.pos.y + 0.4))
    if (by) game.drops.xp(m.kind.xp, a)
  }
  const COOKED = { beef: 'steak', porkchop: 'cookedporkchop', mutton: 'cookedmutton', chicken: 'cookedchicken' }

  function boom(m) { m.dying = 1; explode(a.copy(m.pos).setY(m.pos.y + 0.8).clone(), 3, 'a creeper', LEVEL[cellOf(world, m.pos, 0.3)] < 0) }
  /** at: the middle, R: how far the ground goes, dry: under water nothing breaks. */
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
      if (far < wide) p.struck(Math.round((1 - far / wide) * 28 * (sees(world, c, b) ? 1 : 0.35)), who, c, 1.6, null, null, 'blown up')
    }
    for (const o of list) if (!o.dying && !(o.kind.lord && o.lair) && o.pos.distanceTo(c) < wide - 1) mobs.hurt(o, 14 * (1 - o.pos.distanceTo(c) / wide), b.copy(o.pos).sub(c).normalize(), 1.2)
  }

  // ---- who appears
  let clock = 0
  function appear() {
    const { road, pad } = island()   // only who runs the world needs it: working it out takes a while
    const p = game.players[some(0, game.players.length - 1)], me = p.me.pos, count = f => list.reduce((n, m) => n + (f(m) && m.pos.distanceTo(me) < GONE ? 1 : 0), 0), turn = rnd(0, 6.283), far = rnd(NEAR, FAR), x = Math.floor(me.x + Math.cos(turn) * far), z = Math.floor(me.z + Math.sin(turn) * far)
    if (x < 2 || z < 2 || x > W - 3 || z > W - 3) return
    const ys = []
    const high = me.y > SKY.y - 14, over = onSky(x, SKY.y, z)   // who walks on the island in the sky meets who lives there, who walks below it does not
    if (high && Math.hypot(x - SKY.town.x, z - SKY.town.z) < 25) return   // the village up there is safe
    for (let y = 2; y < H - 2; y++) if ((!over || high === y > SKY.y - 14) && stands(x, y, z)) ys.push(y)
    const isle = high && over ? 'sky' : Math.hypot(x - ISLES.west.x, z - ISLES.west.z) < 40 ? 'west' : isleOf(x, z), aloft = isle === 'sky' || isle === 'oni', { crowd } = game.rules, night = game.sky.day < 0.4 && Math.random() < 0.7, y = night && !aloft ? ys.at(-1) : ys[some(0, ys.length - 1)], cave = roofed(x, y, z)   // who lurks in the caves is counted apart: else those nobody sees would leave the land above empty
    if (game.players.some(o => o.me.pos.distanceTo(b.set(x, isle === 'oni' && y ? y : me.y, z)) < NEAR - 1)) return
    const own = PEOPLE[isle], level = own && ys.filter(y => (isle !== 'oni' || y > ONI.y - 12) && (aloft || y > SEA && !roofed(x, y, z)) && (isle !== 'west' || Math.abs(y - me.y) < 12))   // where they may stand: a cave below must not take their turn.
    // who belongs to this island: two or three in one place, never in the hall of a lord nor in a village, and nobody while a lord fights there
    if (level?.length && game.hard() && p.awake && Math.random() < own.often) {
      const y = level[some(0, level.length - 1)]
      const by = (o, far) => Math.hypot(o.x - x, o.z - z) < far && Math.abs(o.y - y) < 7
      if (list.reduce((n, m) => n + (FOES[m.name] && by(m.pos, 16) ? 1 : 0), 0) < 2 && count(m => FOES[m.name]) < Math.min(crowd, 9) && !LAIRS.some(l => by({ x: l.at[0], y: l.at[1], z: l.at[2] }, 14)) && !HAMLETS.some(h => Math.hypot(h.x - x, h.z - z) < 22) && !arena(x, y, z)) { const name = pick(own.who), { half, tall } = KINDS[name]; if (!blocked(world, { x: x + 0.5, y, z: z + 0.5 }, half, tall)) add(name, x + 0.5, y, z + 0.5) }
      if (aloft || isle === 'west') return
    }
    if (game.hard() && ys.length && p.awake && isle !== 'shroom' && !aloft && !quiet(x, y, z) && !arena(x, y, z) && count(m => !tame(m) && !m.post && roofed(m.pos.x, m.pos.y, m.pos.z) === cave) < (cave ? crowd / 2 : crowd)) {
      if (dark(x, y, z) <= (isle === 'ember' ? 11 : 6) && !(isle === 'main' && y > SEA && Math.min(road[x + z * W], pad[x + z * W] + 6) < 14)) {   // the road and what stands by it are safe
        const r = Math.random(), usual = r < 0.34 ? 'zombie' : r < 0.55 ? 'skeleton' : r < 0.7 ? 'creeper' : r < 0.83 ? 'spider' : r < 0.94 ? 'enderman' : 'slime', wild = isle === 'ember' ? ['magmacube', 'blaze', 'witherskeleton', 'magmacube'][some(0, 3)] : { dunes: { zombie: 'husk', slime: 'husk' }, frost: { skeleton: 'stray', spider: 'stray' } }[isle]?.[usual], name = wild || usual; if (!blocked(world, { x: x + 0.5, y, z: z + 0.5 }, KINDS[name].half, KINDS[name].tall)) add(name, x + 0.5, y, z + 0.5) }
    }
    const top = ys.findLast(y => GRAZE[world.get(x, y - 1, z)] && dark(x, y, z) > 8), grazing = top ? count(m => m.kind.tame) : HERD   // also under trees
    if (grazing < HERD && !quiet(x, top, z) && Math.random() < (grazing < 6 ? 0.4 : 0.05)) herd(x, top, z, GRAZE[world.get(x, top - 1, z)][some(0, 3)])
    const wet = y => LEVEL[world.get(x, y, z)] >= 0
    if (!ys.includes(24) && wet(22) && wet(21)) {
      let bed = 21; while (bed > 1 && wet(bed - 1)) bed--
      const r = Math.random(), y = some(bed, 21), deep = bed < 17
      if (game.hard() && p.awake && isle !== 'main' && deep && r < 0.12 && !quiet(x, SEA, z)) { if (count(m => m.name === 'drowned') < crowd / 2) add('drowned', x + 0.5, bed, z + 0.5) }
      else if (count(m => m.kind.swims && !m.kind.sees) < FISH) add(deep && r < 0.25 ? 'squid' : deep && r < 0.32 ? 'dolphin' : isle !== 'frost' && isle !== 'ember' && r < 0.62 ? 'tropicalfish' : r < 0.85 ? 'cod' : 'salmon', x + 0.5, y + 0.3, z + 0.5)
    }
  }
  const pick = list => list[some(0, list.length - 1)]
  /** The lord who fights near there, if there is one: nobody else meddles with it. */
  const arena = (x, y, z) => list.find(m => m.kind.lord && m.fight > 0 && !m.dying && Math.hypot(m.pos.x - x, m.pos.z - z) < (m.lair?.floats ? 24 : 36) && Math.abs(m.pos.y - y) < (m.lair?.floats ? 10 : 40))
  const GRAZE = { [ID.grass]: ['cow', 'sheep', 'pig', 'chicken'], [ID.mycelium]: Array(4).fill('mooshroom'), [ID.snow]: ['sheep', 'polarbear', 'cow', 'polarbear'] }
  /** The rooms under the ground and the cages of fire: whoever comes near is not alone for long. And those who rule somewhere, who are back some time after they fell. */
  const back = new Map()
  let townAt = 0, turns = 0
  const TOWN = ['farmer', 'smith', 'mason', 'fletcher', 'butcher', 'librarian', 'cleric']
  /** Somebody for the village on the first island. */
  function settler(job, i = 0) {
    for (let tries = 0; tries < 40; tries++) {
      const x = VILLAGE.x + some(-9, 9), z = VILLAGE.z + some(-6, 8), y = [...Array(16).keys()].map(n => VILLAGE_LOW + n).find(y => stands(x, y, z) && world.land.sky[at(x, y, z)] === 15)
      if (y) { add('villager', x + 0.5, y, z + 0.5, { job, gap: 3 + i * 4 }); return }
    }
  }
  function nests() {
    const by = (x, y, z, far, after, lair) => game.players.find(p => onTier(lair, p.me.pos.y) && p.awake && !p.life.dead && !p.life.god && !won(p, lair) && !spent(p, lair) && may(p, lair) && (!after || p.stats[`slew_${after}`]) && Math.hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < far)
    if (game.hard()) for (const n of NESTS) {
      const [x, y, z, name] = n
      if (now < (n.next || 0) || quiet(x, y, z) || !by(x, y, z, 14) || world.get(x, y, z) !== ID.spawner) continue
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
      for (let k = 0; k < 40; k++) { const i = h.x + some(-7, 7), l = h.z + some(-7, 7); if (stands(i, h.y + 1, l) && world.land.sky[at(i, h.y + 1, l)] === 15) { add('villager', i + 0.5, h.y + 1, l + 0.5, { job, by: h, gap: 5, ...(h.look && { skin: `${h.look}${job}` }) }); break } }
    }
    if (game.hard()) for (const lair of LAIRS) {
      const { wake } = lair, name = !lair.first || list.some(m => m.name === lair.name && m.lair === lair) ? lair.name : list.find(m => m.lair === lair && !m.dying && LORDS[m.name]?.becomes)?.name || lair.first; let [x, y, z] = lair.at
      if (now < (back.get(lair) || 0) || !game.players.some(p => Math.hypot(p.me.pos.x - x, p.me.pos.z - z) < (KINDS[name].beast ? AWAY - 20 : GONE - 8))) continue   // all of them are always there; a dragon is seen from far away
      if (lair.open) { y = H - 3; while (y > 2 && !stands(x, y, z)) y-- } else if (KINDS[name].beast) while (y < H - 12 && !free(x, y, z)) y++
      let m = list.find(m => m.name === name && m.lair === lair)
      const { after } = KINDS[name], who = NEEDS[lair.name] && by(x, y, z, wake, after, lair)   // those of a mission come for whoever was sent to them; all others only fight who challenges them
      if (!m) { m = add(name, x + 0.5, y, z + 0.5, { lair, seat: [x + 0.5, y, z + 0.5], sleeps: true, yaw: lair.look ?? Math.PI }); lift(m); m.high = m.pos.y; m.seat[1] = m.pos.y }   // sleeps: he fights nobody and only walks about, or flies
      if (!m.sleeps) {   // nobody left to fight: back to sleep, and it is the first one of the two again
        if (!m.dying && !m.side?.size && !(m.fight > 0) && m.alone > 4) calms(m); continue
      }
      if (!who) {   // who has beaten him before and is sent to him by a mission need not ask for another fight, but one a day is all there is
        const sent = game.players.find(p => p.wants?.includes(lair.name) && p.awake && !p.life.dead && won(p, lair) && onTier(lair, p.me.pos.y) && Math.hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < wake)
        if (sent && spent(sent, lair)) dreams(m, sent); else if (sent) { mobs.rematch(sent); continue }
        for (const p of game.players) if (!may(p, lair) && p.awake && !p.life.dead && onTier(lair, p.me.pos.y) && Math.hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < wake) pleads(m, p)
        for (const p of game.players) if ((after || spent(p, lair)) && p.awake && !p.life.dead && Math.hypot(p.me.pos.x - m.pos.x, p.me.pos.z - m.pos.z) < 9) dreams(m, p); continue }
      enter(m, who); rouse(m)
    }
    if (game.hard()) for (const post of POSTS) {   // two together, each time others
      const [x, y, z, who] = post, off = p => Math.hypot(p.me.pos.x - x, p.me.pos.z - z)
      if (now < (back.get(post) || 0) || !game.players.some(p => off(p) < 44) || game.players.some(p => off(p) < 9 && Math.abs(p.me.pos.y - (y || p.me.pos.y)) < 5) || list.some(m => m.post === post) || arena(x, y || 34, z)) continue
      for (const name of who || pick(PAIRS.filter(two => !list.some(m => two[0] === m.name)))) for (let n = 0; n < 40; n++) {
        const i = x + some(-3, 3), l = z + some(-3, 3); let h = y || H - 3; if (!y) while (h > 2 && !stands(i, h, l)) h--
        if (stands(i, h, l) && !(LEVEL[world.get(i, h, l)] >= 0) && !blocked(world, { x: i + 0.5, y: h, z: l + 0.5 }, KINDS[name].half, KINDS[name].tall)) { add(name, i + 0.5, h, l + 0.5, { post }); break }
      }
    }
    for (const [i, [name, { with: rival, early }]] of Object.entries(FRIENDS).entries()) {   // our friends: they come running once somebody fights the lord they are after
      const { at: [x, ground, z] } = LAIRS.find(l => l.name === rival), lord = list.find(m => m.name === rival) || early && list.find(m => foeOf(FRIENDS[name], m.name))
      if (!lord || lord.dying || !(lord.fight > 5 + i % 2 * 4) || now < (away.get(name) || 0) || list.some(m => m.name === name && (!m.escort || m.pos.distanceTo(lord.pos) < 50))) continue
      const near = game.near(lord.pos), ways = waysTo(near), open = LAIRS.find(l => l.name === rival).open
      for (let k = 0; k < 60; k++) { const t = rnd(0, 6.283), far = rnd(8, 14), c = Math.floor(x + Math.cos(t) * far), e = Math.floor(z + Math.sin(t) * far), y = open ? [0, 1, -1, 2, -2, 3, -3].map(u => Math.floor(lord.seat[1]) + u).find(y => stands(c, y, e)) : ground; if (stands(c, y, e) && ways.has(key(c, y, e)) && near.me.pos.distanceTo(a.set(c, y, e)) > 6) { add(name, c + 0.5, y, e + 0.5, { home: [x + 0.5, ground, z + 0.5], door: [c + 0.5, e + 0.5], says: pick(FRIENDS[name].shouts), speech: 3 }); break } }
    }
  }
  /** Those a mission sends with somebody: they are there as long as it lasts, and say their lines one after the other. voice: under which name they are recorded for this. */
  const VOICE = { naruto: 'withnaruto', kakashi: 'kakashi', strawhat: 'shipluffy', anbu: 'lastanbu' }, LINES = { anbu: { call: 'Shinobi! The Hokage needs you. Come to her office as soon as possible!' }, naruto: { join: "A mission together? Yes! Let's go!", way: "Gaara is my friend. We're bringing him back.", there: 'There he is! Stay close to me!', done: 'We did it! Ramen is on me!' }, kakashi: { join: "Sorry I'm late. I got lost on the road of life.", done: 'Not bad. Not bad at all.' }, strawhat: { meet: 'You made it. Queen is first. Go get him!', done: 'We won! Time for a party!' } }
  const tells = (m, what) => { m.says = LINES[m.name][what]; m.speech = 4.5; m.quoted = now + 4.5; game.sfx(`v.${VOICE[m.name]}.${what}`, 1, m.pos, game.eye) }
  const sent = (p, name) => { const { x, y, z } = p.me.pos, m = add(name, x, y, z, { escort: p, home: [x, y, z], speech: 0 }); if (beside(m, p.me, 1.5, 4, m.kind.power?.el ?? 7)) return m; list.splice(list.indexOf(m), 1); return null }
  function company() {
    for (const m of list) if (m.escort && m.leaves) { m.bye = now + m.leaves; m.leaves = 0 }
    for (const m of list) if (m.escort && (!game.players.includes(m.escort) || (m.bye ? now > m.bye : !m.escort.called?.includes(m.name)))) { fx('burst', m.pos.x, m.pos.y + 0.8, m.pos.z, 7, 0.6); m.pos.y = -9 }
    for (const p of game.players) {
      if (!p.awake || p.life.dead || !p.me.ground) continue
      for (const name of p.called || []) if (now > (p.waits?.[name] || 0) && !list.some(m => m.name === name && m.escort === p && m.pos.y > -5)) sent(p, name)
      const cue = p.cues?.[0]; if (!cue || now < (cue.at ??= now + (cue.after ?? 4.8))) continue
      const m = list.find(m => m.name === cue.who && m.escort === p && m.pos.y > -5) || (cue.comes ? sent(p, cue.who) : null)
      if (cue.comes && !m && (cue.tries = (cue.tries || 0) + 1) < 60) { cue.at = now + 2; continue }   // no ground to stand on just now
      if (cue.comes && m && !p.called?.includes(m.name)) m.bye = now + 9   // the ANBU stays until the Hokage has her answer
      if (m) { tells(m, cue.what); if (m.name === 'anbu') { p.tell('line', `ANBU: ${LINES.anbu.call}`, 1); p.tell('say', LINES.anbu.call) } }
      p.cues.shift()
    }
    const out = new Set(game.players.flatMap(p => p.absent || [])); for (const m of list) if (m.tale) m.hid = out.has(m.tale)   // who walks with somebody is not at home
  }
  /** What the last chapter needs. Only who runs the world plays it. */
  const finale = game.place ? createFinale({ list, add, fx, beside, full, now: () => now, players: () => game.players, place: game.place, part: p => partOf(p.slots), left: () => dayLeft(game.sky), plays: game.plays, leads: game.leads, borrow: game.borrow, release: game.release, win: game.win, spent: (p, lair) => spent(p, lair), get: world.get, rubble: ID.cobblestone, earth: ID.dirt, soft: (x, y, z) => !!BLOCKS[world.get(Math.floor(x), Math.floor(y), Math.floor(z))].soft, scene: (players, secs, name, ...a) => { for (const p of players) { p.safe = Math.max(p.safe, game.time + secs + 1); p.tell('scene', name, ...a.map(v => Math.round(v * 100) / 100)) } }, hp: name => KINDS[name].hp, far: at => o => Math.hypot(o.x - at[0], o.y - at[1], o.z - at[2]),
    sfx: (name, pos) => game.sfx(name, 1, pos, game.eye), ground: (x, z) => { x = Math.floor(x); z = Math.floor(z); let y = 23; while (y < 50 && !stands(x, y, z)) y++; return y } }) : null
  /** The fight is over and he has not lost it: he is well again, whoever he was at first, and leaves everybody alone. Who died there can fetch their things. */
  const calms = m => { if (m.lair?.first && m.name !== m.lair.first) { fx('burst', m.pos.x, m.pos.y + 1, m.pos.z, elOf(m), 2); m.hp = m.kind.hp; m.pos.y = -9; return } m.sleeps = true; m.side = m.with = m.act = m.turn = m.to = null; m.angry = m.cast = m.hid = false; m.hp = m.kind.hp; m.party = 1; m.fight = m.stage = m.daze = m.alone = 0; if (!m.kind.beast) m.glide = false; if (Math.hypot(m.pos.x - m.seat[0], m.pos.z - m.seat[2]) > 30) { m.pos.set(...m.seat); m.v.set(0, 0, 0) } m.high = m.pos.y }
  /** Nobody to fight: he goes from place to place around his seat, and stands a while at each. Returns which way and how fast. */
  function stroll(m, dt) {
    const { pos, seat: [sx, sy, sz] } = m, wide = m.lair?.open ? 15 : 7
    if (pos.y < sy - 7) { pos.set(sx, sy, sz); m.v.set(0, 0, 0); m.high = sy; m.to = null }
    if ((m.pause = (m.pause ?? rnd(0, 3)) - dt) > 0) return [null, 0]
    if (m.to && (m.walks -= dt) > 0 && Math.hypot(m.to[0] - pos.x, m.to[1] - pos.z) > 0.9) return [Math.atan2(-(m.to[0] - pos.x), -(m.to[1] - pos.z)), Math.min(2.2, m.kind.pace * 0.55)]
    if (m.to) { m.to = null; m.pause = rnd(1.5, 5); return [null, 0] }
    for (let n = 0; n < 14; n++) {
      const t = rnd(0, 6.283), r = wide * Math.sqrt(Math.random()), x = Math.floor(sx + Math.cos(t) * r), z = Math.floor(sz + Math.sin(t) * r), y = [0, 1, -1, 2, -2, 3, -3].map(u => Math.floor(pos.y + 0.1) + u).find(y => stands(x, y, z)); if (y === undefined || Math.hypot(x - pos.x, z - pos.z) < 2.5) continue
      if (!blocked(world, { x: x + 0.5, y, z: z + 0.5 }, m.half, Math.min(m.tall, 4)) && sees(world, a.copy(pos).setY(pos.y + 1.6), b.set(x + 0.5, y + 1.6, z + 0.5))) { m.to = [x + 0.5, z + 0.5]; m.walks = 14; return [null, 0] }
    }
    m.pause = 3; return [null, 0]
  }
  /** The fight begins. */
  const rouse = m => { m.sleeps = false; m.alone = 0; m.angry = true; m.next = 2.6; m.act = { move: 'guard', left: 1.8 }; m.cast = true; greet(m) }
  /** What a lord says in words, see tools/voices.json. Never two things at once. */
  /** What somebody mutters or shouts: now and then in words, one of a kind at a time, otherwise with the throat only. */
  const mutter = (m, volume) => { const who = m.kind.speaks; if (who && m.angry && now > (m.spoke || 0) && now > (chat[who] || 0)) { m.spoke = now + rnd(45, 90); chat[who] = now + 20; game.sfx(`v.${who}.say`, 1, m.pos, game.eye) } else if (!who || Math.random() < 0.4) game.sfx(voice(m, 'say'), volume, m.pos, game.eye) }
  const speak = (m, what, rest = 5) => { if (m.kind.lord && now > (m.spoke || 0)) { if (m.name === 'azure' && what !== 'say') return; m.spoke = now + rest; game.sfx(`v.${m.name === 'azure' ? 'shuten' : m.name}.${what}`, 1, m.pos, game.eye) } }
  function greet(m) { game.sfx(voice(m, 'roar'), 0.6, m.pos, game.eye); speak(m, 'wake'); fx('slam', m.pos.x, m.pos.y, m.pos.z, m.kind.beast ? 11 : 5, elOf(m)); for (const p of game.players) if (p.me.pos.distanceTo(m.pos) < 44) p.tell('line', m.kind.turns || `${m.kind.title} ${m.kind.beast ? 'has seen you' : 'wakes'}`, 1) }
  /** What is said in a fight: he and those who came to help take turns, and each goes through all of their lines. One at a time, or the page would leave one out. */
  function talk(m) {
    if (now < (m.talks ??= now + (m.hails ? 5 : 7))) return
    m.talks = now + rnd(8.5, 10.5)
    if (m.hails) { m.hails = false; m.spoke = 0; return speak(m, 'wake') }
    const pals = list.filter(o => o.kind.ally && !o.dying && foeOf(o.kind, m.name, o.escort)), turn = m.told = (m.told || 0) + 1
    if (!pals.length || turn % 2) { m.spoke = 0; return speak(m, 'say') }
    const o = pals[(turn / 2 - 1) % pals.length], said = m.cried ??= {}, n = said[o.name] = ((said[o.name] ?? -1) + 1) % o.kind.cries.length
    o.says = o.kind.cries[n]; o.speech = 4; o.quoted = now + 4; game.sfx(`v.${o.name}.cry${n}`, 1, o.pos, game.eye)
  }
  /** Whether this is the one a friend came for, in any of his shapes. walks: they came with us and are there from the first of them on. */
  const foeOf = (kind, name, walks) => name === kind.with || !!walks && LORDS[name]?.becomes === kind.with || !!kind.early && (name === kind.early || LORDS[name]?.becomes === kind.with)
  const away = new Map()   // which friend is gone, and until when
  /** Whether somebody was sent to this lord, or has beaten him already. Who needs no mission is there for everybody. */
  const may = (p, lair) => !NEEDS[lair?.name] || won(p, lair) || p.missions?.[NEEDS[lair.name]] > 0
  /** He does not fight whom nobody sent, and says who has to: their page leads them there. */
  const pleads = (m, p) => { if (!p.once(`plea ${m.lair.name}`, 14)) return; const id = NEEDS[m.lair.name]; p.tell('line', `${m.kind.called}: ${MISSIONS[id].plea}`, 1); p.tell('say', `${m.kind.called}: ${MISSIONS[id].plea}`); p.tell('seek', id); p.tell('sfx', `v.last${m.lair.name}.refuse`) }
  /** What is asleep cannot be hurt, and says whose turn it is. */
  const dreams = (m, p) => { if (!may(p, m.lair)) return pleads(m, p); const { title, after, called } = m.kind; if (p.once('dreams', 25)) p.tell('line', spent(p, m.lair) ? tomorrow(m) : won(p, m.lair) ? `You have beaten ${called} already. Choose Fight Again if you want another fight` : after ? `${title} does not fight you yet. Defeat ${LORDS[after].called} first` : `${title} only fights who challenges him. Choose Challenge`, 1) }
  /** The end of a line in the water. */
  function bob(m, dt) {
    const p = m.by
    if (!p || p.line !== m || !game.players.includes(p) || p.gone || p.life.dead || p.hand()?.id !== 'fishingrod' || p.me.pos.distanceTo(m.pos) > 22) { m.pos.y = -9; if (p?.line === m) p.line = null; return }
    if (m.bite > 0) { if ((m.bite -= dt) <= 0) { m.wait = rnd(4, 14); m.pos.y += 0.3 } return }
    if ((m.wait -= dt * (game.sky.rain > 0.5 ? 1.4 : 1)) < 0) { m.bite = 1.4; m.pos.y -= 0.3; game.sfx('splash', 1, m.pos, game.eye); world.burst(m.pos.x - 0.5, m.pos.y, m.pos.z - 0.5, 0, 14, () => [0.6, 0.8, 1]) }
  }
  function herd(x, y, z, name) {
    for (let i = 0, n = some(2, 3); i < n; i++) { const p = { x: x + 0.5 + rnd(-2, 2), y: y + 1.1, z: z + 0.5 + rnd(-2, 2) }; if (!quiet(p.x, p.y, p.z) && !blocked(world, p, KINDS[name].half, KINDS[name].tall)) add(name, p.x, p.y, p.z) }
  }

  const roofed = (x, y, z) => inside(x = Math.floor(x), y = Math.floor(y), z = Math.floor(z)) && world.land.sky[at(x, y, z)] < 15
  /** Who is large does not fit wherever one can stand: up until nothing is in the way. */
  const lift = m => { for (let n = 0; n < 12 && blocked(world, m.pos, m.half, m.tall); n++) m.pos.y = Math.floor(m.pos.y) + 1.01 }
  /** An enderman is somewhere else at once: near `to`, or anywhere around. Returns whether it found a place. */
  function blink(m, to = m.pos, wide = 14) {
    for (let n = 0; n < 24; n++) {
      const x = Math.floor(to.x + rnd(-wide, wide)), z = Math.floor(to.z + rnd(-wide, wide))
      if (x < 2 || z < 2 || x > W - 3 || z > W - 3) continue
      for (let y = Math.min(H - 4, Math.floor(to.y) + 7), low = Math.max(2, y - 14); y > low; y--) {
        if (!stands(x, y, z) || !free(x, y + 2, z) || game.sky.rain > 0.5 && !roofed(x, y + 2, z) && n < 16 || blocked(world, { x: x + 0.5, y, z: z + 0.5 }, m.half, m.tall)) continue
        for (const p of [m.pos.clone(), m.pos.set(x + 0.5, y, z + 0.5)]) { if (m.kind.lord) { fx('strike', p.x, p.y, p.z, 4, 1); game.sfx('bolt', 0.8, p, game.eye) } else { world.burst(p.x - 0.5, p.y + 1.2, p.z - 0.5, 0, 24, () => [0.75, 0.25, 1], 1.4); game.sfx('warp', 0.8, p, game.eye) } }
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

  /** Something thrown at somebody: fire, ice, a rock. aside: how far past them, in radians. */
  /** How far its body reaches to where we stand: a dragon is much longer than what it bumps into walls with. */
  const giant = kind => kind.size >= 4, girth = m => giant(m.kind) ? m.kind.size : m.half
  /** Where the mouth of a dragon is, or the hands of somebody else, as vfx.js draws it. */
  const mouth = m => { const k = (m.kind.size || 1) / 16, [f, up] = m.kind.maw || (m.kind.beast ? [30, 27] : [8, 24]); return new THREE.Vector3(m.pos.x - Math.sin(m.yaw) * f * k, m.pos.y + up * k, m.pos.z - Math.cos(m.yaw) * f * k) }
  function hurl(m, p, aside = 0, fast = 15) {
    const from = m.kind.beast ? mouth(m) : a.copy(m.pos).setY(m.pos.y + m.tall * 0.75).clone(), aim = b.copy(p.head).sub(from), t = aim.length() / fast
    aim.y += 7 * t * t
    game.drops.arrow(from, aim.normalize().multiplyScalar(fast).applyAxisAngle(UP, aside), 5, m, false, m.kind.shot || 1); game.sfx(m.kind.shot ? ['cast', 'fire', 'ice', 'rock', 'zap', 'sand', 'spit', 'whoosh', 'dark', 'fire', 'fire'][m.kind.shot] : 'flint', 1, m.pos, game.eye)
  }
  /** Whom a lord fights: the nearest who can be fought and is not too far from where the lord belongs. */
  const onTier = (lair, y) => !lair?.tier || y >= lair.tier[0] && y < lair.tier[1]
  /** Everybody fights a lord until they have beaten him, and after that only if they ask for it. Either way once a day. */
  const won = (p, lair) => !!lair && p.stats[`slew_${lair.name}`] > 0, spent = (p, lair) => !!lair && p.stats[`day_${lair.name}`] === game.sky.days + 1, tomorrow = m => `You have fought ${m.kind.called} already. You can fight again in 1 Minecraft day (${dayLeft(game.sky)})`
  /** Whose fight it is: side holds who began it and their party. Nobody else can hurt him until it is over. */
  const ours = (m, p) => [...m.side].some(o => o === p || p.key && o.key === p.key || p.group && o.group === p.group)
  /** Why somebody may not fight him now, or nothing. */
  const barred = (m, p) => m.side?.size ? ours(m, p) ? '' : `${[...m.side][0].name} is fighting ${m.kind.called}. Join their party to help` : spent(p, m.lair) ? tomorrow(m) : won(p, m.lair) ? `You have beaten ${m.kind.called} already. Choose Fight Again beside him` : ''
  /** They are in it now, whoever begins it with all of their party who are there, and it was their fight for today. */
  function enter(m, p) { if (m.side?.has(p)) return; const all = m.side?.size ? [p] : party(p, m); m.side ??= new Set(); for (const o of all) { m.side.add(o); o.stats[`day_${m.lair.name}`] = game.sky.days + 1 } }
  const LAZY = 10   // seconds after our last blow until our friends stop hurting a lord and begin to weaken
  const BACK_IN = 10   // seconds to come back into the arena before the fight is lost
  /** In his arena, or right beside him if he has come out after us. From anywhere else nobody hurts him. */
  const within = (m, p) => reaches(m, p) && (Math.hypot(p.me.pos.x - m.seat[0], p.me.pos.z - m.seat[2]) < m.kind.sees + 8 || p.me.pos.distanceTo(m.pos) < 14 + girth(m))
  const lairOf = m => m.lair || LAIRS.find(l => l.name === m.name || l.first === m.name || l.name === LORDS[m.name]?.becomes)
  /** Those of somebody's party who are at the place of a lord, themselves included. */
  const party = (p, m) => { const [x, , z] = m.seat || m.pos.toArray(); return game.players.filter(o => o === p || p.group && o.group === p.group && o.awake && !o.life.dead && !o.life.god && onTier(m.lair, o.me.pos.y) && Math.hypot(o.me.pos.x - x, o.me.pos.z - z) < 48) }
  /** The more of a party stand against him, the stronger he is. Who leaves in the middle of it does not make him weaker, and what he has lost stays lost. */
  function muster(m) {
    if (now < (m.counted || 0)) return
    m.counted = now + 1; const was = m.party || 1; let all = []
    for (const p of m.with || []) if (p.group && !p.gone) { const us = party(p, m); if (us.length > all.length) all = us }
    if (all.length <= was) return
    m.hp *= all.length / was; m.party = all.length
    for (const p of all) p.tell('line', `Your party of ${all.length}: ${m.kind.called} has ${all.length} times the health and hits ${mightOf(m)} times as hard`, 1)
  }
  /** How far from his place he goes after us: a good deal farther once the fight is on, and farther still for a while after somebody has hurt him. */
  const leash = m => { const l = m.lair, on = m.fight > 0 || m.hunt > now, wild = m.kind.beast || !l || l.open; return m.kind.sees + (on ? l?.floats ? 4 : wild ? 26 : 8 : 0) + (m.hunt > now ? l?.floats ? 2 : wild ? 20 : 6 : 0) }
  /** Whether he can get at somebody. Who builds a tower in the middle of a fight is not out of it. */
  function reaches(m, p) { const { pos } = p.me, [x, y, z] = m.seat ??= m.pos.toArray(), up = pos.y - y, on = m.fight > 0 || m.hunt > now; return onTier(m.lair, pos.y) && (m.lair?.floats ? up > -9 && up < (on ? 26 : 9) : Math.abs(up) < 40) && Math.hypot(pos.x - x, pos.z - z) < leash(m) }
  function rival(m) { let best = null, near = leash(m) + (m.fight > 0 ? 12 : 0), mine = m.lair; for (const p of game.players) if (p.awake && !p.life.dead && !p.life.god && (mine ? within(m, p) && !barred(m, p) && !(m.part && p.me.pos.y < m.seat[1] - 7) : reaches(m, p))) { const d = p.me.pos.distanceTo(m.pos); if (d < near) { near = d; best = p } } if (!best) return null; if (mine) enter(m, best); (m.with ??= new Set()).add(best); return best }
  /** Where somebody will be in some seconds if they run on like this. */
  const ahead = (p, secs) => { const { x, y, z } = p.me.pos, w = runs.get(p), far = w ? Math.min(8, Math.hypot(w.x, w.z) * secs * 0.8) / (Math.hypot(w.x, w.z) || 1) : 0; return { x: x + (w?.x || 0) * far, y, z: z + (w?.z || 0) * far } }
  const runs = new WeakMap()   // how fast each of us runs
  const puff = (m, up = 1, size = 1) => fx('burst', m.pos.x, m.pos.y + up, m.pos.z, elOf(m), size)
  /** Places where something is about to strike: one sees them for a second, then it comes down there or up from below. */
  const marks = []
  /** el: one of the elements, wide: how far around it hurts. */
  const mark = (m, x, y, z, left, more) => { const k = { m, x, y, z, left, el: elOf(m), wide: 1.7, deal: 7, ...more }; marks.push(k); if (k.from) fx('lob', k.from.x, k.from.y, k.from.z, x, y, z, k.wide, left, k.el, m.uid, k.bow, k.size); else fx(k.falls ? 'meteor' : 'warn', x, y, z, k.wide, left, k.el, !!m.kind.beast) }
  /** They run along the ground, one after the other, from him to somebody and beyond. */
  function line(m, p, { n = 7, step = 1.7, aside = 0, wide = 1.3, deal = 6, first = 0.45, pace = 0.09, el = elOf(m) } = {}) { const { pos } = m, t = Math.atan2(p.me.pos.z - pos.z, p.me.pos.x - pos.x) + aside; for (let i = 1; i <= n; i++) { const x = pos.x + Math.cos(t) * (m.half + i * step), z = pos.z + Math.sin(t) * (m.half + i * step), y = [0, -1, 1, -2, 2].map(u => Math.floor(pos.y + 0.1) + u).find(y => floor(Math.floor(x), y, Math.floor(z)) && free(Math.floor(x), y, Math.floor(z))); if (y === undefined) break; mark(m, x, y, z, first + i * pace, { wide, deal, el }) } }
  function strikes(m, sky) {
    for (const p of game.players) if (p.awake && !p.life.dead && p.me.pos.distanceTo(m.pos) < 26) for (let n = 0; n < 3 + (m.stage || 0) * 2; n++) { const { x, y, z } = n % 2 ? p.me.pos : ahead(p, 1), far = n ? rnd(2, 6) : 0, t = rnd(0, 6.283); mark(m, x + Math.cos(t) * far, y, z + Math.sin(t) * far, 1.1 + n * 0.12, { el: sky ? 4 : elOf(m) === 6 ? 6 : elOf(m) === 2 ? 2 : 3 }) }
  }
  /** What runs on by itself: rings that widen along the ground (one jumps over them) and whirlwinds that wander after us. */
  const roams = []
  const ring = (m, wide, secs, deal) => { const { x, y, z } = m.pos; roams.push({ m, x, y, z, wide, secs, deal, t: 0, el: elOf(m), hit: new Set() }); fx('wave', x, y, z, wide, secs, elOf(m)) }
  function roam(dt) {
    for (let i = roams.length; i--;) {
      const k = roams[i], { m, el, hit } = k; k.t += dt; if (k.t > k.secs || m.dying) { roams.splice(i, 1); continue }
      if (k.front) {   // a wall of sand from one side of the place to the other: who stands high enough stays dry
        k.x += k.vx * dt; k.z += k.vz * dt; if ((k.tick = (k.tick || 0) - dt) < 0) { k.tick = 0.15; fx('surge', k.x, k.y, k.z, k.vx, k.vz, k.front); const fast = Math.hypot(k.vx, k.vz); for (let n = 0; n < 2; n++) { const s = rnd(-k.front, k.front); scar(m, k.x + k.vz / fast * s, k.y, k.z - k.vx / fast * s, 1.6) } }
        for (const p of game.players) { const { pos } = p.me, x = pos.x - k.x, z = pos.z - k.z, fast = Math.hypot(k.vx, k.vz), on = (x * k.vx + z * k.vz) / fast, side = Math.abs(x * k.vz - z * k.vx) / fast; if (!hit.has(p) && Math.abs(on) < 1.3 && side < k.front && pos.y < k.y + 3) { hit.add(p); if (p.struck(k.deal, m.kind.called, a.set(k.x, k.y, k.z), 0.5, m)) { harm(p, el); p.tell('push', k.vx, 8, k.vz); p.knock = 1.4; p.tell('dust') } } }
      } else if (k.wide) {
        const at = k.t / k.secs, r = k.wide * (1 - (1 - at) ** 2)   // as vfx.js draws it
        for (const p of game.players) { const { pos } = p.me, d = Math.hypot(pos.x - k.x, pos.z - k.z); if (!hit.has(p) && d < r && d > r - 1.6) { if (Math.abs(pos.y - k.y) < 0.8 && p.firm !== false) { hit.add(p); if (p.struck(k.deal, m.kind.called, a.set(k.x, k.y, k.z), 1.8, m)) harm(p, el) } } }
      } else {
        const p = game.near(a.set(k.x, k.y, k.z)), { pos } = p.me, d = Math.hypot(pos.x - k.x, pos.z - k.z) || 1, turn = Math.min(1, dt * 1.6), at = [0, 1, -1, 2, -2].map(u => k.y + u).find(y => floor(Math.floor(k.x), y, Math.floor(k.z)) && free(Math.floor(k.x), y, Math.floor(k.z)))
        k.vx += ((pos.x - k.x) / d * 4.4 - k.vx) * turn; k.vz += ((pos.z - k.z) / d * 4.4 - k.vz) * turn; k.x += k.vx * dt; k.z += k.vz * dt; if (at !== undefined) k.y = at
        if ((k.tick = (k.tick || 0) - dt) < 0) { k.tick = 0.15; fx('whirl', k.x, k.y, k.z, el, k.big || 1); if (Math.random() < 0.3) scar(m, k.x, k.y, k.z, 0.9 + (k.big || 1) * 0.5) }
        if (k.blinds && k.t > (k.dust || 0)) { k.dust = k.t + 1.4; for (const p of game.players) if (Math.hypot(p.me.pos.x - k.x, p.me.pos.z - k.z) < 11) p.tell('dust') }
        for (const p of game.players) if (!(hit.has(p) && k.again > k.t) && Math.hypot(p.me.pos.x - k.x, p.me.pos.z - k.z) < 1.5 * (k.big || 1) && Math.abs(p.me.pos.y - k.y - 1.5) < 3 * (k.big || 1)) { hit.add(p); k.again = k.t + 1.5; if (p.struck(k.deal, m.kind.called, a.set(k.x, k.y, k.z), 0.3, m)) { harm(p, el); p.tell('push', k.vx, 12, k.vz); p.knock = 1.4 } }
      }
    }
  }
  // ---- what the lords break: the ground, trees and walls that were always there, seldom what people put there. The golems bring it back when the fight is over, see repair.js
  /** A bowl in the ground, r wide, flat enough to walk out of. deep: how much of it goes, wild: trees and walls around it go as well. */
  function scar(m, x, y, z, r, deep = 0.5, wild = r > 3) {
    if (!m.kind.lord || !(r > 0.8)) return
    x = Math.floor(x); y = Math.floor(y + 0.1); z = Math.floor(z); const cells = [], n = Math.ceil(r), solid = (i, j, k) => { const o = BLOCKS[world.get(i, j, k)]; return !o.soft && !o.plant }
    for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) {
      const d = Math.hypot(i, k) / (r + rnd(-0.4, 0.3)); if (d >= 1) continue
      let h = y + 2; while (h > y - 5 && !solid(x + i, h, z + k)) h--
      if (h <= y - 5 || h > y + 1) h = y - 1
      const down = Math.max(d < 0.4 ? 1 : 0, Math.round((1 - d * d) * r * deep))
      for (let u = 0; u < down && solid(x + i, h - u - 1, z + k) && solid(x + i, h - u - 2, z + k); u++) cells.push([x + i, h - u, z + k])   // never through a floor
      if (wild && !m.lair?.floats) for (let u = 1; u < r * 0.9; u++) if (Math.hypot(i, u, k) < r * 0.8) cells.push([x + i, h + u, z + k])
    }
    game.scar?.(cells, m.kind.title)
  }
  /** He strikes away what somebody hides on or behind. Whoever built up out of his reach falls. */
  function topple(m, p) {
    const { x, y, z } = p.me.pos, X = Math.floor(x), Z = Math.floor(z), top = Math.floor(y - 0.05), base = Math.floor(m.glide ? Math.min(m.seat[1], y) : Math.min(m.pos.y + 0.1, y)), cells = []; m.swing = 1   // he may stand on our roof
    if (top - base > 1) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (let h = top; h >= base; h--) {
      const thin = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => BLOCKS[world.get(X + i + a, h, Z + k + b)].soft).length
      if (h > top - 3 || thin > 1) cells.push([X + i, h, Z + k])
    } else { const from = a.copy(m.pos).setY(m.pos.y + Math.min(m.tall * 0.6, 2)), way = b.copy(p.head).sub(from), far = Math.min(m.glide ? 32 : 14, way.length()), at = from.clone(); way.normalize(); for (let d = 0; d < far; d += 0.7) { at.addScaledVector(way, 0.7); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (at.y + j > base) cells.push([Math.floor(at.x) + i, Math.floor(at.y) + j, Math.floor(at.z) + k]) } }
    fx('punch', m.pos.x, m.pos.y + m.tall * 0.6, m.pos.z, x, Math.max(base + 1, y - 2), z, elOf(m)); for (let h = base; h <= top; h += 3) fx('burst', x, h, z, elOf(m), 1.4); fx('slam', x, base, z, 3, elOf(m)); game.sfx('boom', 1, p.me.pos, game.eye)
    game.scar?.(cells, m.kind.title, true)
  }
  /** Something is in his way and he is too large to go round it: he walks through. Who is no giant only breaks what people have put before him. */
  function plough(m, way, all) {
    const r = m.half + 0.4, x = m.pos.x - Math.sin(way) * 1.1, z = m.pos.z - Math.cos(way) * 1.1, low = Math.floor(m.pos.y + 0.1) + 1, cells = []
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let k = Math.floor(z - r); k <= Math.floor(z + r); k++) for (let h = low - (giant(m.kind) ? 0 : 1); h <= low + m.tall; h++) cells.push([i, h, k])
    game.scar?.(cells, m.kind.title, Math.hypot(x - m.seat[0], z - m.seat[2]) < m.kind.sees, !all && !giant(m.kind)); game.sfx('slam', 0.7, m.pos, game.eye); fx('burst', x, m.pos.y + m.tall * 0.4, z, 3, 1.6)
  }
  function fall(dt) {
    roam(dt)
    for (let i = marks.length; i--;) {
      const k = marks[i], { m, x, y, z, el, wide } = k, sky = el === 4
      if ((k.left -= dt) > 0) continue
      marks.splice(i, 1); scar(m, x, y, z, wide, k.doom ? 0.6 : 0.5); if (k.doom) { fx('slam', x, y, z, wide, el); game.sfx('boom', 1, a.set(x, y, z), game.eye) } game.sfx(sky ? 'bolt' : el === 2 ? 'ice' : el === 5 ? 'sand' : el === 3 ? 'rock' : 'fire', 0.7, a.set(x, y, z), game.eye); fx('strike', x, y, z, el, wide)
      for (const p of game.players) if (Math.hypot(p.me.pos.x - x, p.me.pos.z - z) < wide && p.me.pos.y > y - 1.5 && p.me.pos.y < y + (sky ? 8 : k.doom ? 5 : 2) && p.struck(k.deal, m.kind.called, a.set(x, y, z), k.holds ? 0 : 1.2, m)) { harm(p, el); if (k.holds) { p.life.effect('slowness', k.holds, 6); fx('holds', p.me.pos.x, p.me.pos.y, p.me.pos.z, k.holds, el) } }
    }
  }
  /** What an element does besides hurting. */
  const harm = (p, el) => { if (el === 2) p.tell('chill'); if (el === 1 || el > 8 && el < 12) p.life.fire = Math.max(p.life.fire, 3); else if (el === 2 || el === 5) p.life.effect('slowness', 3); else if (el === 6) p.life.effect('poison', 4) }
  /** What a friend takes from somebody. From a lord all of it, and as much more as he has for a party, until together they took a third of what he has; from then on a quarter, and never the last blow, for the victory is ours. They only hurt him while we fight too. */
  function aid(foe, deals) { if (foe.conjured) return void mobs.hurt(foe, some(...deals)); if (foe.kind.lord && now - (foe.hitAt ?? -99) > LAZY) return; const deal = some(...deals), least = foe.part && !foe.kind.lord ? Math.min(Math.ceil(deal / 3), Math.ceil(foe.hp) - 1) : foe.kind.lord ? Math.min(Math.ceil(deal * (foe.party || 1) / ((foe.aided || 0) < full(foe) / 3 ? 1 : 4)), Math.ceil(foe.hp) - 1) : deal; if (least > 0) { foe.aided = (foe.aided || 0) + least; mobs.hurt(foe, least) } }
  const SIGNERS = new Set(['naruto', 'kakashi', 'sasuke', 'sai'])
  /** The power of a friend: it flies to him, or they leap at him. Around the surgeon everything is in his room, and what is in there he cuts wherever it stands. */
  function unleash(m, foe) {
    const { power } = m.kind, { sore } = foe, from = a.copy(m.pos).setY(m.pos.y + 1.2).clone(), to = b.copy(foe.pos).setY(foe.pos.y + foe.tall * 0.55).clone()
    if (!sees(world, from, to)) { m.power = 1; return }
    if (SIGNERS.has(m.name) && !(m.signs > now - 1)) { m.signs = now + 0.5; m.power = 0.5; m.cast = true; return }   // the hands first
    m.power = power.every + rnd(0, 1.5); m.swing = 1; if (!(m.quoted > now)) { m.says = power.word; m.speech = 1.6; if (ESCORTS[m.name]) game.sfx(`v.${m.name}.power`, 1, m.pos, game.eye) } game.sfx('whoosh', 1, m.pos, game.eye)
    if (power.springs) { const t = 0.55; m.v.set((to.x - from.x) / t * 0.8, Math.max(7, 7 + (foe.pos.y - m.pos.y) / t), (to.z - from.z) / t * 0.8) }
    if (power.room) { fx('room', m.uid, 7, 2.6); for (const how of [0, 1, 2]) fx('slash', to.x, to.y, to.z, m.yaw + how, 2.2, 7, how) } else if (power.el === 7) for (const how of [0, 1]) fx('slash', from.x + (to.x - from.x) * 0.6, from.y + 0.4, from.z + (to.z - from.z) * 0.6, Math.atan2(-(to.x - from.x), -(to.z - from.z)), 3.4, 7, how); else fx('punch', from.x, from.y, from.z, to.x, to.y, to.z, power.el)
    game.sfx('smack', 0.9, foe.pos, game.eye)
    aid(foe, power.deals); if (!foe.dying) foe.sore = sore
  }
  /** Through him, around him, or a cut that flies: the same for all who fight with a sword, each in their own colour. */
  const thrust = el => [0.75, 12, (m, foe, act, k) => {   // through him, all three blades at once
      if (act.t < 0.25) return k.stay()
      if (k.at(0.25)) { act.go = k.mid.clone().sub(m.pos).setLength(23); fx('dash', m.uid, el, 0.45); game.sfx('blade', 1, m.pos, game.eye) }
      m.v.copy(act.go); if (k.every(0.07)) fx('slash', m.pos.x, m.pos.y + 1, m.pos.z, m.yaw, 1.8, el, some(0, 1))
      if (!act.hit && k.near < 1.6) { act.hit = true; for (const how of [0, 1, 2]) fx('slash', k.mid.x, k.mid.y, k.mid.z, m.yaw, 3, el, how); k.hit() }
    }]
  const spin = (el, air) => [1.3, 7, (m, foe, act, k) => { k.go(k.mid.x, k.mid.y, k.mid.z, 6); if (k.every(0.16)) { fx('whirl', m.pos.x, m.pos.y, m.pos.z, air, 1.4); fx('slash', m.pos.x, m.pos.y + 1.2, m.pos.z, m.yaw + act.t * 9, 3, el, some(0, 1)); if (k.near < 3 && (act.n = (act.n || 0) + 1) % 2) k.hit() } }]
  const cut = (el, air, big = 2.4) => [1.2, 22, (m, foe, act, k) => {   // a cut that flies
      k.stay(); if (k.at(0.35)) { m.swing = 1; act.from = m.pos.clone().setY(m.pos.y + 1.2); act.way = k.mid.clone().sub(act.from); act.far = act.way.length(); act.way.normalize(); game.sfx('blade', 1, m.pos, game.eye) }
      if (!act.from || act.hit) return
      const d = (act.t - 0.35) * 28, { x, y, z } = b.copy(act.from).addScaledVector(act.way, Math.min(d, act.far)); if (k.every(0.05)) { fx('slash', x, y, z, m.yaw, big, el, 2); fx('slash', x, y, z, m.yaw, big * 0.9, air, act.n = 1 - (act.n || 0)) }
      if (d > act.far) { act.hit = true; fx('burst', x, y, z, el, big * 0.85); k.hit() }
    }]
  /** What the pirates who help us can do: [seconds, from how far, what happens in each moment]. k: { dt, at(t): just now it is t seconds old, every(t), hit(): it costs him something, near: how far from his skin, mid: the middle of him, go(x, y, z, fast): straight there }. */
  const CREW = {
    onigiri: thrust(12), bullthrust: thrust(13), zephyr: thrust(14), tatsumaki: spin(12, 7), hurricane: spin(13, 8), phoenix: cut(12, 7), blackslash: cut(13, 8, 3), crescent: cut(14, 7, 2.8), divider: cut(13, 8, 6.5),
    /** A whirlwind stands up under him. */
    tornado: [1.8, 18, (m, foe, act, k) => { k.stay(); if (k.at(0.1)) { m.swing = 1; game.sfx('whoosh', 1, m.pos, game.eye) } if (act.t > 0.3 && k.every(0.13)) { fx('whirl', foe.pos.x, foe.pos.y, foe.pos.z, 14, 1.6); fx('slash', k.mid.x, k.mid.y, k.mid.z, act.t * 11, 3, 14, some(0, 1)); if ((act.n = (act.n || 0) + 1) % 5 === 1) k.hit() } }],
    /** Kick after kick against the air, round him and above him. */
    skywalk: [1.5, 99, (m, foe, act, k) => { const t = now * 0.9 + m.uid, far = foe.half + 3.4; k.go(foe.pos.x + Math.cos(t) * far, k.mid.y + 1 + Math.sin(now * 2.1), foe.pos.z + Math.sin(t) * far, 8); if (k.every(0.24)) { fx('burst', m.pos.x, m.pos.y, m.pos.z, 7, 0.3); game.sfx('swing', 0.4, m.pos, game.eye) } }],
    diable: [1.4, 9, (m, foe, act, k) => { const d = Math.hypot(m.pos.x - foe.pos.x, m.pos.z - foe.pos.z) || 1, far = foe.half + 1; k.go(foe.pos.x + (m.pos.x - foe.pos.x) / d * far, k.mid.y - 0.8, foe.pos.z + (m.pos.z - foe.pos.z) / d * far, 15); if (act.t > 0.25 && k.near < 2 && k.every(0.13)) { k.spark(1, 0.7); game.sfx('smack', 0.8, foe.pos, game.eye); if ((act.n = (act.n || 0) + 1) % 3 === 1) k.hit() } }],
    concasse: [1.6, 11, (m, foe, act, k) => {   // up, over and over, and down on his head with the heel
      if (act.t < 0.6) { k.go(foe.pos.x, foe.pos.y + foe.tall + 3.5, foe.pos.z, 13); if (k.every(0.12)) fx('burst', m.pos.x, m.pos.y + 0.6, m.pos.z, 1, 0.5); return }
      if (act.hit) return k.go(m.pos.x + act.away.x, m.pos.y + 2, m.pos.z + act.away.z, 7)
      if (!act.fell) { act.fell = true; fx('dash', m.uid, 1, 0.5) } k.go(k.mid.x, k.mid.y, k.mid.z, 24)
      if (k.near < 1.2 || m.ground) { act.hit = true; act.left = 0.35; act.away = new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw)).multiplyScalar(4); fx('slam', foe.pos.x, foe.pos.y, foe.pos.z, 3.5, 1); k.spark(1, 2.4); game.sfx('slam', 0.9, foe.pos, game.eye); k.hit() }
    }],
    party: [1.3, 8, (m, foe, act, k) => { k.go(k.mid.x, foe.pos.y + foe.tall * 0.6, k.mid.z, k.near < 1 ? 0.5 : 12); if (k.every(0.11)) { fx('slash', m.pos.x, m.pos.y + 1.6, m.pos.z, act.t * 15, 2.4, 1, 0); if (k.near < 2.2 && (act.n = (act.n || 0) + 1) % 3 === 1) { k.hit(); game.sfx('smack', 0.8, foe.pos, game.eye) } } }],
    /** Whatever is in his room changes places as he likes. */
    shambles: [1.5, 12, (m, foe, act, k) => {
      k.stay(); if (k.at(0.01)) fx('room', m.uid, 8, 1.6)
      for (const t of [0.4, 0.8, 1.2]) if (k.at(t)) { beside(m, foe, 0.8, 2.2, 7); m.yaw = Math.atan2(-(foe.pos.x - m.pos.x), -(foe.pos.z - m.pos.z)); m.swing = 1; game.sfx('whoosh', 0.8, m.pos, game.eye); for (const how of [0, 1]) fx('slash', k.mid.x, k.mid.y, k.mid.z, m.yaw + how, 2.6, 11, how); k.hit() }
    }],
    gamma: [0.95, 9, (m, foe, act, k) => { if (act.t < 0.3) return k.stay(); if (act.hit) return k.stay(); if (k.at(0.3)) fx('dash', m.uid, 11, 0.5); k.go(k.mid.x, k.mid.y - 0.8, k.mid.z, 19); if (k.near < 1.1) { act.hit = true; k.spark(11, 2.2); k.spark(12, 1.6); game.sfx('zap', 1, m.pos, game.eye); k.hit() } }],
    takt: [1.6, 16, (m, foe, act, k) => {   // stones rise out of the ground around him and close in
      k.stay(); if (k.at(0.1)) { fx('room', m.uid, 8, 1.5); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, x = foe.pos.x + Math.cos(t) * 5, z = foe.pos.z + Math.sin(t) * 5; fx('strike', x, foe.pos.y, z, 3, 0.9); fx('lob', x, foe.pos.y + 0.5, z, foe.pos.x, k.mid.y, foe.pos.z, 1.2, 0.95, 3, 0, 5, 0.9) } game.sfx('rock', 1, foe.pos, game.eye) }
      if (k.at(1.05)) { fx('slam', foe.pos.x, foe.pos.y, foe.pos.z, 3.5, 3); game.sfx('slam', 0.9, foe.pos, game.eye); k.hit() }
    }],
    /** Scrap flies to his arm until it is as large as he is. */
    gibson: [1.4, 9, (m, foe, act, k) => { if (act.t < 0.8 && k.near > 2) k.walk(7); else k.stay(); if (act.t < 0.6 && k.every(0.1)) fx('burst', m.pos.x + rnd(-1.5, 1.5), m.pos.y + rnd(1, 3), m.pos.z + rnd(-1.5, 1.5), 8, 0.35); if (k.at(0.8)) m.swing = 1; if (k.at(0.95) && k.near < 5) { fx('slam', foe.pos.x, foe.pos.y, foe.pos.z, 4, 8); k.spark(3, 2.4); game.sfx('boom', 0.7, foe.pos, game.eye); k.hit() } }],
    repel: [1.2, 16, (m, foe, act, k) => { k.stay(); if (act.t > 0.25 && k.every(0.12)) { const h = m.pos.y + 1.4; fx('punch', m.pos.x, h, m.pos.z, k.mid.x + rnd(-0.7, 0.7), k.mid.y + rnd(-0.9, 0.9), k.mid.z + rnd(-0.7, 0.7), 7); game.sfx('smack', 0.6, foe.pos, game.eye); if ((act.n = (act.n || 0) + 1) % 3 === 1) k.hit() } }],
    railgun: [1.5, 20, (m, foe, act, k) => { k.stay(); if (k.at(0.1)) { fx('beam', m.pos.x, m.pos.y + 1.4, m.pos.z, k.mid.x, k.mid.y, k.mid.z, 8, 1.3); game.sfx('charge', 0.9, m.pos, game.eye) } if (k.at(0.75)) { game.sfx('beam', 1, m.pos, game.eye); k.spark(8, 3); k.spark(4, 2); k.hit() } }],
    /** So many fists that one sees only their traces. */
    gatling: [1.6, 7, (m, foe, act, k) => { if (k.near > 2.5) k.walk(7); else k.stay(); if (act.t > 0.15 && k.near < 6 && k.every(0.08)) { k.spark(m.skin ? 7 : 1, 0.45); if ((act.n = (act.n || 0) + 1) % 2) game.sfx('smack', 0.6, foe.pos, game.eye); if (act.n % 6 === 1) k.hit() } }],
    redhawk: [1.1, 14, (m, foe, act, k) => { if (act.t < 0.35) { k.stay(); if (k.every(0.08)) fx('burst', m.pos.x, m.pos.y + 1.2, m.pos.z, 1, 0.5); return } if (act.hit) return k.stay(); k.go(k.mid.x, k.mid.y - 0.6, k.mid.z, 17); if (k.near < 3) { act.hit = true; m.swing = 1; fx('punch', m.pos.x, m.pos.y + 1.2, m.pos.z, k.mid.x, k.mid.y, k.mid.z, 1); k.spark(1, 3); game.sfx('boom', 0.6, foe.pos, game.eye); k.hit() } }],
    elephant: [1.5, 9, (m, foe, act, k) => { if (act.t < 0.8 && k.near > 2.5) k.walk(7); else k.stay(); if (k.at(0.8)) m.swing = 1; if (k.at(0.95) && k.near < 5) { fx('slam', foe.pos.x, foe.pos.y, foe.pos.z, 3.6, 7); k.spark(7, 2.6); game.sfx('slam', 1, foe.pos, game.eye); k.hit() } }],
    bajrang: [2.2, 14, (m, foe, act, k) => {   // a fist as large as a house, out of the sky
      if (act.t < 1.3) { k.go(foe.pos.x + Math.sin(m.yaw) * 5, foe.pos.y + foe.tall + 4, foe.pos.z + Math.cos(m.yaw) * 5, 11); if (k.every(0.12)) fx('burst', m.pos.x + rnd(-2, 2), m.pos.y + rnd(2, 5), m.pos.z + rnd(-2, 2), 4, 0.5) } else k.go(k.mid.x + Math.sin(m.yaw) * 4, k.mid.y + 2, k.mid.z + Math.cos(m.yaw) * 4, 12)
      if (k.at(1.35)) m.swing = 1; if (k.at(1.5)) { fx('slam', foe.pos.x, foe.pos.y, foe.pos.z, 7, 4); k.spark(7, 4); game.sfx('boom', 1, foe.pos, game.eye); k.hit() }
    }],
    lightning: [1.2, 18, (m, foe, act, k) => { k.go(m.pos.x, Math.max(m.pos.y, foe.pos.y + 3), m.pos.z, 4); if (k.at(0.2)) fx('punch', m.pos.x, m.pos.y + 12, m.pos.z, m.pos.x, m.pos.y + 2.4, m.pos.z, 4); if (k.at(0.65)) { m.swing = 1; fx('punch', m.pos.x, m.pos.y + 2, m.pos.z, k.mid.x, k.mid.y, k.mid.z, 4); k.spark(4, 2.4); game.sfx('bolt', 0.8, foe.pos, game.eye); k.hit() } }],
  }
  /** A friend is all at once near somebody, on ground that bears. */
  function beside(m, foe, near, wide, el) { for (let n = 0; n < 30; n++) { const t = rnd(0, 6.283), far = foe.half + rnd(near, wide), x = Math.floor(foe.pos.x + Math.cos(t) * far), z = Math.floor(foe.pos.z + Math.sin(t) * far), y = [0, 1, -1, 2, -2, -3, -4, -5, -6].map(u => Math.floor(foe.pos.y + 0.1) + u).find(y => stands(x, y, z) && !blocked(world, { x: x + 0.5, y, z: z + 0.5 }, m.half, m.tall)); if (y === undefined) continue; const { pos } = m, clone = m.name === 'shadow'; if (!clone) fx('burst', pos.x, pos.y + 1, pos.z, 7, 0.6); pos.set(x + 0.5, y, z + 0.5); m.v.set(0, 0, 0); m.high = y; if (clone) fx('poof', pos.x, y, pos.z, 1); else fx('burst', pos.x, y + 1, pos.z, el, 0.8); return true } }
  /** One moment of a friend who fights with moves of his own. Returns whether it says where he goes; if not he walks up to him and strikes. */
  function crew(m, foe, dt) {
    const { kind, pos, v } = m, two = kind.second && foe.name === kind.with && kind.second, { moves, flies } = two || kind
    if (two && m.skin !== two.skin) { m.skin = two.skin; m.says = two.says; m.speech = 2.5; m.act = null; fx('burst', pos.x, pos.y + 1, pos.z, 7, 3); fx('wave', pos.x, pos.y, pos.z, 7, 0.9, 7); game.sfx('boom', 0.6, pos, game.eye) }
    const mid = foe.pos.clone().setY(foe.pos.y + foe.tall * 0.55), near = Math.max(0, Math.hypot(mid.x - pos.x, Math.max(0, Math.abs(mid.y - pos.y - 0.9) - foe.tall * 0.4), mid.z - pos.z) - foe.half - m.half), fall = () => { v.y = Math.max(-50, v.y - 29 * dt) }
    m.turn = Math.atan2(-(mid.x - pos.x), -(mid.z - pos.z)); m.high = pos.y
    if (!m.act) {
      if ((m.next = (m.next ?? rnd(0.5, 1.5)) - dt) > 0) return false
      const can = Object.keys(moves).filter(k => k !== m.did && near < CREW[k][1]), clear = sees(world, a.copy(pos).setY(pos.y + 1.2), mid); if (!flies && !(can.length && clear)) return false   // on foot, until he is near enough
      const move = flies && (m.did !== 'skywalk' && m.did || !can.length || !clear) ? 'skywalk' : pick(can); m.act = { move, left: CREW[move][0], t: 0, tick: 0 }; m.did = move
      if (moves[move]) { if (!(m.quoted > now)) { m.says = moves[move]; m.speech = 1.8 } game.sfx('whoosh', 0.8, pos, game.eye) }
    }
    const { act } = m, was = act.t; act.t += dt; act.left -= dt; act.tick -= dt
    CREW[act.move][2](m, foe, act, {
      dt, mid, near, at: t => was < t && act.t >= t, every: t => act.tick < 0 && !!(act.tick = t),
      hit() { const { sore } = foe; aid(foe, kind.deals); if (!foe.dying) foe.sore = sore },
      spark(el, size) { fx('burst', mid.x + rnd(-1, 1) * foe.half * 0.7 + Math.sin(m.turn) * foe.half * 0.6, mid.y + rnd(-0.3, 0.3) * foe.tall, mid.z + rnd(-1, 1) * foe.half * 0.7 + Math.cos(m.turn) * foe.half * 0.6, el, size) },
      go(x, y, z, fast) { v.lerp(b.set(x - pos.x, y - pos.y, z - pos.z).multiplyScalar(8).clampLength(0, fast), Math.min(1, dt * 9)) }, stay() { v.x *= 0.8; v.z *= 0.8; fall() }, walk(fast) { v.x = -Math.sin(m.turn) * fast; v.z = -Math.cos(m.turn) * fast; if (m.wall && m.ground) v.y = 8.6; fall() },
    })
    if (act.left < 0) { m.act = null; m.next = flies ? 0 : rnd(0.7, 1.6) }
    return true
  }
  /** n times one after the other, out of its mouth, at the nearest of us. */
  const spits = (m, move, n, every, one, sound) => { m.act = { move, left: n * every + 0.25, tick: 0, every, n, i: 0, one, sound }; m.cast = true }
  /** Something it throws from its mouth to where somebody stands, or as far beside it. */
  const lob = (m, p, far, secs, more) => { const t = rnd(0, 6.283), { x, y, z } = ahead(p, secs); mark(m, x + Math.cos(t) * far, y, z + Math.sin(t) * far, secs, { from: mouth(m), ...more }) }
  const ray = (m, p, move, fast) => { const t = rnd(0, 6.283), { x, y, z } = p.me.pos; m.act = { move, left: 2.4 + m.stage * 0.5, tick: 0, ray: fast + m.stage * 0.2, at: new THREE.Vector3(x + Math.cos(t) * 5, y + 0.6, z + Math.sin(t) * 5) }; m.cast = true; game.sfx('beam', 1, m.pos, game.eye); if (elOf(m) === 1) game.sfx('breath', 1, m.pos, game.eye) }
  /** One moment of a ray: it goes after the nearest of us, and what it meets it burns or freezes. */
  function sweeps(m, act, p, dt) {
    const { at } = act, to = p.me.pos, el = elOf(m); a.set(to.x - at.x, to.y + 0.6 - at.y, to.z - at.z); at.addScaledVector(a, Math.min(1, act.ray * dt / (a.length() || 1))); m.turn = Math.atan2(-(at.x - m.pos.x), -(at.z - m.pos.z))
    if ((act.tick -= dt) > 0) return
    act.tick = 0.15; const from = mouth(m), way = at.clone().sub(from), far = Math.min(34, way.length() + 1.5), end = from.clone(); way.normalize(); let d = 0
    while (d < far && (d < 2 || BLOCKS[world.get(Math.floor(end.x), Math.floor(end.y), Math.floor(end.z))].soft)) { end.addScaledVector(way, 0.5); d += 0.5 }
    if ((act.cuts = (act.cuts || 0) + 1) % 3 === 0) scar(m, end.x, end.y, end.z, 1.8)
    fx(act.gust ? 'gust' : 'ray', from.x, from.y, from.z, end.x, end.y, end.z, el, m.uid)
    for (const o of game.players) { const off = b.copy(o.me.pos).setY(o.me.pos.y + 0.9).sub(from), along = Math.max(0, Math.min(d, off.dot(way))); if (o.awake && !o.life.dead && off.addScaledVector(way, -along).length() < (act.gust ? 1.5 + along * 0.13 : 1.7) && o.struck(act.gust ? 4 : 6, m.kind.called, from, 0.4, m)) { harm(o, el); if (el === 2) o.life.effect('slowness', 2, 2) } }
  }
  const MOVES = {   // what follows when he has raised his arms
    topple,
    volley(m, p) { const n = m.stage ? 2 : 1; for (let i = -n; i <= n; i++) hurl(m, p, i * 0.17) },
    nova(m, p) { for (let i = 0; i < 12; i++) hurl(m, p, i / 12 * 6.283) },
    /** He roars and throws back whoever is near. The strongest he has comes next. */
    rise(m) {
      game.sfx(voice(m, 'roar'), 1, m.pos, game.eye); fx('slam', m.pos.x, m.pos.y, m.pos.z, 6, elOf(m)); for (const p of game.players) if (p.me.pos.distanceTo(m.pos) < 5) { b.copy(p.me.pos).sub(m.pos).setY(0).normalize(); p.tell('push', b.x * 9, 4, b.z * 9); p.knock = 1.2 }
      m.last = m.kind.last[0]; m.next = 0.7
    },
    leap(m, p) {
      const to = p.me.pos, off = Math.hypot(to.x - m.pos.x, to.z - m.pos.z), t = Math.max(0.75, Math.min(1.25, off / 11))
      m.v.set((to.x - m.pos.x) / t, 14.5 * t + Math.max(0, to.y - m.pos.y) / t, (to.z - m.pos.z) / t); m.act = { move: 'land', left: 2, air: 0 }; fx('dash', m.uid, 3, 0.25); game.sfx('whoosh', 1, m.pos, game.eye)
    },
    /** A breath of fire, ice or sand. */
    breath(m) { m.act = { move: 'stream', left: 1.3 + m.stage * 0.3, tick: 0 }; fx('breath', m.uid, elOf(m), m.act.left, 13); game.sfx(elOf(m) === 2 ? 'ice' : elOf(m) === 5 ? 'sand' : 'breath', 1, m.pos, game.eye) },
    /** Straight at somebody, on foot or down from the sky. */
    charge(m, p) { const go = b.copy(p.me.pos).sub(m.pos); if (!m.glide) go.y = 0; go.normalize().multiplyScalar(m.glide ? 17 : 12); m.act = { move: 'rush', left: m.glide ? 1.5 : 0.9, go: go.clone(), hit: new Set() }; m.swing = 1; fx('dash', m.uid, elOf(m), m.act.left); game.sfx('whoosh', 1, m.pos, game.eye) },
    dive(m, p) { MOVES.charge(m, p) },
    /** All around him at once. */
    tail(m) { m.swing = 1; quake(m) },
    spikes(m) { strikes(m, false) },
    bolts(m) { strikes(m, true) },
    /** Under the ground, and up again below somebody. */
    burrow(m) { fx('slam', m.pos.x, m.pos.y, m.pos.z, 4, elOf(m)); game.sfx('slam', 0.7, m.pos, game.eye); m.hid = true; m.act = { move: 'under', left: 1.7, tick: 0 } },
    /** Three blows. He steps after us before each, the last one comes late and goes deep. A step aside or back at the right time, and it misses. */
    combo(m, p) { m.act = { move: 'combo1', left: 0.02, n: 0 }; blow(m, p) },
    /** A ray, straight from him through somebody: first it only aims. */
    beam(m, p) {
      const from = a.copy(m.pos).setY(m.pos.y + m.tall * 0.72).clone(), way = b.copy(p.me.pos).setY(p.me.pos.y + 0.8).sub(from).normalize().clone(), to = from.clone(); let far = 0
      while (far < 24 && BLOCKS[world.get(Math.floor(to.x), Math.floor(to.y), Math.floor(to.z))].soft) { to.addScaledVector(way, 0.5); far += 0.5 }
      m.act = { move: 'beam', left: 0.62, from, way, far, fired: true }; m.cast = true; fx('beam', from.x, from.y, from.z, to.x, to.y, to.z, m.kind.els?.beam ?? elOf(m), 1.3); game.sfx('charge', 1, m.pos, game.eye)
    },
    /** A cut that runs on through the ground. */
    wave(m, p) { m.swing = 1; fx('slash', m.pos.x, m.pos.y + m.tall * 0.45, m.pos.z, m.yaw, 3.4, elOf(m), 2); game.sfx('blade', 1, m.pos, game.eye); for (const aside of m.stage ? [-0.35, 0, 0.35] : [0]) line(m, p, { n: 9, wide: 1.4, deal: 7, first: 0.3, pace: 0.07, aside }) },
    /** He strikes the ground: rings run outward, one after the other. */
    shock(m) { m.swing = 1; fx('slam', m.pos.x, m.pos.y, m.pos.z, 4, elOf(m)); game.sfx('slam', 1, m.pos, game.eye); ring(m, 13, 1.5, 8); if (m.stage) m.act = { move: 'shock', left: 0.75, more: m.stage } },
    /** It rains fire, ice, rock: on us, and all around. */
    rain(m) { for (const p of game.players) if (p.awake && !p.life.dead && p.me.pos.distanceTo(m.pos) < 30) for (let n = 0, all = 9 + m.stage * 4; n < all; n++) { const far = n % 3 ? rnd(2, 8) : rnd(0, 1.5), t = rnd(0, 6.283); mark(m, p.me.pos.x + Math.cos(t) * far, p.me.pos.y, p.me.pos.z + Math.sin(t) * far, 0.9 + n * 0.15, { falls: true, wide: 1.9, deal: 8 }) } },
    /** The greatest he has: it grows above him for all to see, then it comes down where somebody stood. */
    doom(m, p) { const { x, y, z } = ahead(p, 1), left = 2.3 - m.stage * 0.2; const el = m.kind.els?.doom ?? elOf(m); mark(m, x, y, z, left, { wide: 5.5, deal: 15, doom: true, el }); fx('doom', m.pos.x, m.pos.y + m.tall + 3, m.pos.z, x, y, z, left, el); game.sfx('charge', 1, m.pos, game.eye); m.act = { move: 'doom', left, fired: true, spent: true }; m.cast = true },
    /** Whirlwinds that come after us. */
    twister(m) { for (let i = 0, n = 2 + (m.stage > 1); i < n; i++) { const t = m.yaw + (i - (n - 1) / 2) * 1.1, x = -Math.sin(t), z = -Math.cos(t); roams.push({ m, x: m.pos.x + x * (m.half + 1.5), y: Math.floor(m.pos.y + 0.1), z: m.pos.z + z * (m.half + 1.5), vx: x * 6, vz: z * 6, secs: 5.5, t: 0, deal: 6, el: elOf(m), hit: new Set() }) } game.sfx('whoosh', 1, m.pos, game.eye) },
    /** A dragon flies straight over us, and all below it burns. */
    strafe(m, p) { const go = b.copy(p.me.pos).sub(m.pos).setY(0).normalize().multiplyScalar(16); m.act = { move: 'strafe', left: 2.1, tick: 0, go: go.clone(), high: p.me.pos.y + 7, on: true }; fx('breath', m.uid, elOf(m), 2, 9); game.sfx('breath', 1, m.pos, game.eye) },
    /** Gone, and there behind somebody, his arm already raised. */
    step(m, p) {
      const { pos } = p.me, was = m.pos.clone(), t = Math.atan2(pos.z - was.z, pos.x - was.x)
      for (const [turn, far] of [[0, 2.6], [0.6, 2.6], [-0.6, 2.6], [1.4, 3], [-1.4, 3], [3.14, 3]]) {
        const x = pos.x + Math.cos(t + turn) * far, z = pos.z + Math.sin(t + turn) * far, y = [0, 1, -1].map(u => Math.floor(pos.y + 0.1) + u).find(y => stands(Math.floor(x), y, Math.floor(z)))
        if (y === undefined || blocked(world, { x, y: y + 0.01, z }, m.half, m.tall) || !sees(world, a.set(x, y + 1.2, z), p.head)) continue   // never through a wall: nobody would find the way back
        fx('burst', was.x, was.y + 1.4, was.z, elOf(m), 1.3); m.pos.set(x, y + 0.01, z); m.v.set(0, 0, 0); m.high = y; m.yaw = Math.atan2(-(pos.x - x), -(pos.z - z)); fx('burst', x, y + 1.4, z, elOf(m), 1.3); game.sfx('whoosh', 1, m.pos, game.eye); break
      }
      m.act = { move: 'combo1', left: 0.55 }
    },
    // ---- the dragons: whatever they do comes out of their mouths, and one sees it come
    /** The forest: rocks spat high into the air. */
    stonefall(m) { spits(m, 'stonefall', 5 + m.stage * 2, 0.3, (p, i) => lob(m, p, i % 2 * 3, 1.35, { bow: 11, size: 1.7, wide: 2.4, deal: 10 }), 'rock') },
    /** A breath of leaves that turns into a whirlwind. */
    vortex(m, p) { m.act = { move: 'vortex', left: 1.1 }; m.act.ends = () => { const from = mouth(m); for (let i = 0, n = 1 + (m.stage > 1); i < n; i++) { const t = m.yaw + (i - (n - 1) / 2) * 1.2, x = -Math.sin(t), z = -Math.cos(t); roams.push({ m, big: 2, x: from.x + x * 2, y: Math.floor(m.pos.y + 0.1), z: from.z + z * 2, vx: x * 9, vz: z * 9, secs: 6, t: 0, deal: 8, el: 12, hit: new Set() }) } }; m.cast = true; fx('breath', m.uid, 12, 1.1, 14); game.sfx('breath', 1, m.pos, game.eye) },
    /** Green light to the ground where we stand, and roots grow out of it. */
    snare(m) { spits(m, 'snare', 2 + m.stage, 0.55, p => { const from = mouth(m), { x, y, z } = p.me.pos; fx('ray', from.x, from.y, from.z, x, y + 0.2, z, 12, m.uid); mark(m, x, y, z, 0.6, { wide: 1.9, deal: 4, holds: 1.8, el: 12 }) }, 'beam') },
    /** It breathes into the ground before it, and from there the ground bursts. */
    quake(m, p) { const from = mouth(m), x = m.pos.x - Math.sin(m.yaw) * 8, z = m.pos.z - Math.cos(m.yaw) * 8, y = m.pos.y; m.act = { move: 'quake', left: 0.7 }; m.cast = true; for (let i = 0; i < 3; i++) fx('ray', from.x, from.y, from.z, x, y, z, 12, m.uid, i * 0.2); m.act.ends = () => { fx('slam', x, y, z, 5, 3); game.sfx('boom', 1, m.pos, game.eye); for (const aside of [-0.5, -0.17, 0.17, 0.5]) line(m, p, { n: 9, step: 2.2, wide: 1.6, deal: 9, first: 0.15, pace: 0.08, aside }) } },
    /** The volcano: balls of fire up into the sky, and then they come back. */
    meteors(m) { spits(m, 'meteors', 7 + m.stage * 3, 0.17, (p, i) => { const from = mouth(m), t = rnd(0, 6.283), far = i % 3 ? rnd(2, 8) : 0, { x, y, z } = p.me.pos; fx('toss', from.x, from.y, from.z, from.x + rnd(-6, 6), from.y + 28, from.z + rnd(-6, 6), 1, m.uid); mark(m, x + Math.cos(t) * far, y, z + Math.sin(t) * far, 1.5, { falls: true, wide: 2.5, deal: 10 }) }, 'fire') },
    /** Fire from its mouth that never stops for two seconds, and follows us a little slower than we can run. */
    inferno(m, p) { ray(m, p, 'inferno', 5) },
    lava(m) { spits(m, 'lava', 5 + m.stage * 2, 0.2, (p, i) => lob(m, p, i ? 4 : 0, 0.95, { bow: 4, size: 1.1, wide: 2.2, deal: 9 }), 'fire') },
    crash(m, p) { MOVES.charge(m, p); m.act.blast = true; m.act.go.multiplyScalar(1.35); fx('breath', m.uid, 1, 1.4, 13); game.sfx('breath', 1, m.pos, game.eye) },
    // the ice
    frostbeam(m, p) { ray(m, p, 'frostbeam', 4.6) },
    shards(m) { spits(m, 'shards', 4 + m.stage * 2, 0.24, p => { for (const aside of [-0.1, 0, 0.1]) hurl(m, p, aside + rnd(-0.03, 0.03), 25) }, 'ice') },
    /** A storm out of its mouth: as wide as a house where it arrives, and it leaves everything white. */
    blizzard(m, p) { ray(m, p, 'blizzard', 4); m.act.left += 0.8; m.act.gust = true },
    prison(m) { spits(m, 'prison', 1 + m.stage, 0.8, p => lob(m, p, 0, 0.95, { bow: 1.5, size: 1.6, wide: 1.9, deal: 5, holds: 2.2 }), 'ice') },
    // Shukaku: the desert does what he wants
    gigaball(m, p) { lob(m, p, 0, 1.5, { bow: 7, size: 3, wide: 4.5, deal: 13 }); m.swing = 1; game.sfx('sand', 1, m.pos, game.eye) },
    /** Walls of sand close around each of us. */
    sandprison(m) { m.swing = 1; for (const p of game.players) if (p.awake && !p.life.dead && p.me.pos.distanceTo(m.pos) < 30) mark(m, p.me.pos.x, p.me.pos.y, p.me.pos.z, 0.9, { wide: 1.9, deal: 5, holds: 2.4 }) },
    sandstorm(m) { const x = -Math.sin(m.yaw), z = -Math.cos(m.yaw); roams.push({ m, big: 2.6, blinds: true, x: m.pos.x + x * 5, y: Math.floor(m.pos.y + 0.1), z: m.pos.z + z * 5, vx: x * 5, vz: z * 5, secs: 8, t: 0, deal: 7, el: 5, hit: new Set() }); game.sfx('sand', 1, m.pos, game.eye) },
    tsunami(m, p) { const x = p.me.pos.x - m.pos.x, z = p.me.pos.z - m.pos.z, d = Math.hypot(x, z) || 1; m.swing = 1; roams.push({ m, front: 14, x: m.pos.x, y: m.pos.y, z: m.pos.z, vx: x / d * 9, vz: z / d * 9, secs: 3.4, t: 0, deal: 11, el: 5, hit: new Set() }); game.sfx('sand', 1, m.pos, game.eye); game.sfx('boom', 0.8, m.pos, game.eye) },
    /** Small ones of himself, who run after us until they fall apart. */
    clones(m) { for (let n = list.filter(o => o.kind.clone).length; n < 3 + m.stage; n++) for (let k = 0; k < 20; k++) { const t = rnd(0, 6.283), x = Math.floor(m.pos.x + Math.cos(t) * 5), z = Math.floor(m.pos.z + Math.sin(t) * 5), y = [0, 1, -1, 2, -2].map(u => Math.floor(m.pos.y + 0.1) + u).find(y => stands(x, y, z)); if (y === undefined) continue; add('sandclone', x + 0.5, y, z + 0.5, { angry: true, fades: now + 14 }); fx('strike', x + 0.5, y, z + 0.5, 5, 1.2); break } game.sfx('sand', 1, m.pos, game.eye) },
    // Baroque Works
    bomb(m, p) { m.swing = 1; const { x, y, z } = p.me.pos; mark(m, x, y, z, 0.95, { from: mouth(m), bow: 3, size: 0.45, wide: 2, deal: 6 }) },
    /** Up, and down again as heavy as a house. */
    crush(m, p) { const { x, y, z } = p.me.pos; m.v.set((x - m.pos.x) * 1.5, 14.5, (z - m.pos.z) * 1.5); mark(m, x, y, z, 1.05, { wide: 2.2, deal: 8 }); game.sfx('whoosh', 0.8, m.pos, game.eye) },
    wax(m, p) { m.swing = 1; const { x, y, z } = p.me.pos; mark(m, x, y, z, 0.9, { from: mouth(m), bow: 2, size: 0.5, wide: 1.7, deal: 3, holds: 1.6 }) },
    /** Hands grow out of the ground and hold us. */
    arms(m, p) { const { x, y, z } = p.me.pos; mark(m, x, y, z, 0.85, { wide: 1.8, deal: 5, holds: 1.8 }) },
    /** Nothing gets away from it. At its end it all comes out again. */
    hole(m) { m.act = { move: 'hole', left: 3.2, tick: 0, on: true, wide: 15, near: 4.5, deal: 12 }; m.cast = true; fx('pull', m.uid, 13, 3.2); game.sfx('dark', 1, m.pos, game.eye) },
    // what those can do who ate a fruit
    fist(m, p) { m.swing = 1; for (const t of [-0.12, 0, 0.12]) hurl(m, p, t) },
    line(m, p) { m.swing = 1; line(m, p) },
    frost(m) { fx('slam', m.pos.x, m.pos.y, m.pos.z, 4.5, 2); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; fx('strike', m.pos.x + Math.cos(t) * 2.6, m.pos.y, m.pos.z + Math.sin(t) * 2.6, 2, 1) } game.sfx('ice', 1, m.pos, game.eye); for (const p of game.players) if (p.me.pos.distanceTo(m.pos) < 4.2 && p.firm !== false && p.struck(5, m.kind.called, m.pos, 1, m)) harm(p, 2) },
    pull(m) { const wide = m.kind.lord ? 14 : 8; m.act = { move: 'pull', left: 1.4, tick: 0, on: true, wide, near: 3, deal: m.kind.lord ? 9 : 6 }; m.cast = true; fx('pull', m.uid, wide, 1.4); game.sfx('dark', 1, m.pos, game.eye) },
    flash(m, p) { if (blink(m, p.me.pos, 5)) { lift(m); MOVES.volley(m, p) } },
  }
  /** What pulls us in, and bursts at the end. Returns whether it is over. */
  function draws(m, act, dt) {
    const { pos } = m
    if ((act.tick -= dt) < 0) { act.tick = 0.1; for (const o of game.players) { const d = o.me.pos.distanceTo(pos); if (o.awake && !o.life.dead && !o.life.god && d < act.wide && d > m.half + 1) { b.copy(pos).sub(o.me.pos).setY(0).normalize(); o.tell('push', b.x * 1.6, 0, b.z * 1.6); o.knock = Math.max(o.knock, 0.4) } } }
    if (act.left > 0) return false
    m.act = null; m.cast = false; scar(m, pos.x, pos.y, pos.z, act.near); fx('slam', pos.x, pos.y, pos.z, act.near + 0.4, elOf(m)); game.sfx('slam', 0.9, pos, game.eye); for (const o of game.players) if (o.me.pos.distanceTo(pos) < act.near + m.half && o.struck(act.deal, m.kind.called, pos, 2.4, m)) harm(o, 2)
    return true
  }
  /** The next blow of the three. */
  function blow(m, p) {
    const { act, pos, kind } = m, how = act.n, wide = m.half + (kind.lord ? 2.3 : 1.3) + (how === 2 ? 0.5 : 0), way = Math.atan2(-(p.me.pos.x - pos.x), -(p.me.pos.z - pos.z)); m.swing = 1; m.cast = false
    fx('slash', pos.x, pos.y + m.tall * 0.5, pos.z, m.yaw, wide + 0.3, elOf(m), how); game.sfx('blade', kind.lord ? 1 : 0.7, pos, game.eye)
    for (const o of game.players) { const x = o.me.pos.x - pos.x, z = o.me.pos.z - pos.z, off = Math.hypot(x, z), ahead = (-Math.sin(m.yaw) * x - Math.cos(m.yaw) * z) / (off || 1); if (off < wide && ahead > (how === 2 ? 0.75 : 0.25) && Math.abs(o.me.pos.y - pos.y) < 2.6 && o.struck(kind.hit * (how === 2 ? 1.2 : 0.8), kind.called, pos, how === 2 ? 2.2 : 1, m)) { game.sfx('smack', 1, pos, game.eye); if (kind.curse) o.life.effect(...kind.curse) } }
    if (how === 2) { if (kind.lord) { scar(m, pos.x - Math.sin(m.yaw) * wide * 0.7, pos.y, pos.z - Math.cos(m.yaw) * wide * 0.7, 1.9); fx('slam', pos.x - Math.sin(m.yaw) * wide * 0.7, pos.y, pos.z - Math.cos(m.yaw) * wide * 0.7, 2.4, elOf(m)); game.sfx('slam', 0.8, pos, game.eye) } m.act = null; m.next = 1.7 - (m.stage || 0) * 0.35; m.wait = 0.8; return }
    const t = Math.min(7, Math.max(0, Math.hypot(p.me.pos.x - pos.x, p.me.pos.z - pos.z) - m.half - 1) * 3); m.v.x -= Math.sin(way) * t; m.v.z -= Math.cos(way) * t
    m.act = { move: `combo${how + 2}`, left: how ? 0.85 : 0.5, n: how + 1 }
  }
  /** He has had enough for a moment: he goes down on one knee, and everything hurts him more. */
  function stagger(m) { m.daze = 0; m.act = { move: 'dazed', left: 3 }; m.cast = m.hid = false; m.next = 1; game.sfx('stagger', 1, m.pos, game.eye); fx('burst', m.pos.x, m.pos.y + m.tall * 0.8, m.pos.z, 7, 1.4) }
  /** What pirates and those with a power do between their steps: they raise their arms, and then it comes. Returns whether they are at it. */
  function artful(m, p, dt, flat, clear) {
    const { kind, pos, v } = m, act = m.act
    if (act) {
      act.left -= dt; m.high = pos.y
      if (act.move === 'rush') { v.x = act.go.x; v.z = act.go.z; for (const o of game.players) if (!act.hit.has(o) && o.awake && Math.hypot(o.me.pos.x - pos.x, o.me.pos.z - pos.z) < 1.2 && Math.abs(o.me.pos.y - pos.y) < 1.8) { act.hit.add(o); if (o.struck(kind.hit, kind.called, pos, 1.4, m)) harm(o, elOf(m)) } if (act.left < 0 || m.wall) m.act = null; return true }
      if (act.left < 0) { if (/combo/.test(act.move)) { if (!act.begun && act.n) blow(m, p); else MOVES.combo(m, p) } else { m.cast = false; m.act = null; MOVES[act.move](m, p) } }
      return true
    }
    if ((m.next = (m.next ?? rnd(0.5, 1.5)) - dt) > 0 || !clear || !m.ground || !m.may) return false
    const [first, second] = kind.arts, move = kind.keeps ? flat < 4.5 && second !== 'nova' ? second : Math.random() < 0.7 ? first : second : flat < 3 ? first : flat < 9 ? second : null; if (!move || flat > 14) return false
    m.next = rnd(1.8, 3); m.act = { move: move === 'combo' ? 'combo1' : move, left: move === 'combo' ? 0.35 : 0.6 }; m.cast = move !== 'combo'; if (m.cast) fx('gather', m.uid, elOf(m), 0.6); if (Math.random() < 0.5) mutter(m, 0.8)
    return true
  }
  /** He comes down: whoever stands near is struck, whoever jumps in time is not. */
  function quake(m) {
    const wide = (giant(m.kind) ? 6 : 3.9) + m.half; game.sfx('slam', 1, m.pos, game.eye); fx('slam', m.pos.x, m.pos.y, m.pos.z, wide + 0.6, elOf(m)); scar(m, m.pos.x, m.pos.y, m.pos.z, wide * 0.6, 0.35)
    for (const p of game.players) { const off = Math.hypot(p.me.pos.x - m.pos.x, p.me.pos.z - m.pos.z), up = p.me.pos.y - m.pos.y; if (off < wide && up > -1.5 && up < 1 && p.firm !== false) p.struck(Math.max(4, Math.round(11 - off * 1.5)), m.kind.called, m.pos, 2.2, m) }
  }
  /** A dragon nobody disturbs flies wide rounds over its land, now higher, now lower, and roars from time to time. */
  function patrol(m, dt) {
    if (!m.kind.wings) {   // on foot, between the trees
      const { pos, v, seat: [sx, , sz] } = m; m.glide = false; m.round = (m.round ?? rnd(0, 6.283)) + dt * 0.1; const x = sx + Math.cos(m.round) * 11 - pos.x, z = sz + Math.sin(m.round) * 11 - pos.z, off = Math.hypot(x, z) || 1, pace = Math.min(m.kind.pace * 0.7, off)
      v.set(x / off * pace, m.wall && m.ground ? 8.6 : Math.max(-50, v.y - 29 * dt), z / off * pace); m.turn = off > 1 ? Math.atan2(-x, -z) : null; if (m.ground) m.high = pos.y
      if ((m.cries = (m.cries ?? rnd(5, 20)) - dt) < 0) { m.cries = rnd(18, 40); game.sfx(voice(m, 'roar'), 0.8, pos, game.eye) }
      return true
    }
    const { pos, v, seat: [sx, sy, sz] } = m; m.glide = true; m.aloft = 9; m.high = pos.y; m.round = (m.round ?? rnd(0, 6.283)) + dt * 0.24
    const wide = 24 + Math.sin(now * 0.11 + sx) * 9, i = sx + Math.cos(m.round) * wide, k = sz + Math.sin(m.round) * wide; let land = sy; for (const u of [0.35, 0.7, 1]) { const x = Math.floor(pos.x + (i - pos.x) * u), z = Math.floor(pos.z + (k - pos.z) * u); let h = Math.min(H - 2, Math.floor(pos.y) + 14); while (h > land && BLOCKS[world.get(x, h, z)].soft) h--; land = Math.max(land, h) }   // over whatever stands in the way
    const to = b.set(i, Math.min(H - 6, Math.max(sy + 15 + Math.sin(now * 0.31 + sz) * 5, land + 9)), k).sub(pos), off = to.length()
    v.lerp(to.clampLength(0, Math.min(11, 5 + off * 0.4)), Math.min(1, dt * 1.4)); if (m.wall) v.y = 7
    m.turn = Math.atan2(-v.x, -v.z); if ((m.cries = (m.cries ?? rnd(5, 20)) - dt) < 0) { m.cries = rnd(18, 40); game.sfx(voice(m, 'roar'), 0.8, pos, game.eye) }
    return true
  }
  /** What brings him to somebody who keeps out of his reach. */
  const closer = (m, clear) => { const { kind } = m; return elOf(m) === 5 ? 'burrow' : kind.beast ? 'charge' : clear && kind.far.concat(kind.near).includes('step') ? 'step' : 'leap' }
  const BLIND = /leap|rain|spikes|bolts|burrow|step|doom|shock|stonefall|vortex|snare|quake|meteors|lava|blizzard|prison|shards/   // what he can do without seeing us
  /** How a lord fights: he raises his arms before everything he does, so one can see it come. The weaker he gets, the faster he is and the more he can do; at 60 and 30 percent he roars, and the worst he can do comes at once. Alone he goes back to where he belongs and gets well. Who has wings circles above us for a while and then comes down, where swords reach him. Returns whether he moves by himself just now. */
  function reign(m, foe, dt) {
    const { pos, v, kind } = m, act = m.act, [sx, sy, sz] = m.seat
    if (kind.beast && m.ground && !m.glide && (m.tread = (m.tread || 0) + Math.hypot(v.x, v.z) * dt) > 3.4) { m.tread = 0; fx('tread', pos.x, pos.y, pos.z, kind.size); game.sfx('slam', 0.35, pos, game.eye) }   // one feels it walk
    m.stage ??= 0; m.turn = null; if (foe) { if (kind.beast && !m.fight) { greet(m); m.aloft ??= 7; m.next ??= 1.5 } m.fight = (m.fight || 0) + dt; muster(m) } m.daze = Math.max(0, (m.daze || 0) - full(m) * 0.008 * dt)
    if (m.lair?.floats && pos.y < sy - 7) { pos.set(sx, sy, sz); v.set(0, 0, 0); m.high = sy; m.act = null; m.glide = m.cast = m.hid = false }
    if (!foe) {
      if (m.hid) { pos.set(sx, sy, sz); m.hid = m.cast = false }
      m.act = null; m.cast = false; m.alone = (m.alone || 0) + dt; const side = m.side?.size ? [...m.side].filter(p => !p.gone) : []
      if (m.alone > 0.5 && m.fight && !m.warned) { m.warned = true; for (const p of side) p.tell('line', `Come back to ${kind.called} within ${BACK_IN} seconds, or the fight is lost`, 1) }
      if (m.alone > (m.side ? BACK_IN + 2 : 4)) { for (const p of side) p.tell('line', `The fight is lost. ${tomorrow(m)}`, 1); m.side = null; if (m.fight) m.with = null; m.fight = m.aided = 0; m.hp /= m.party || 1; m.party = 1; m.hp = Math.min(kind.hp, m.hp + 20 * dt); if (m.hp === kind.hp) m.stage = 0; if (m.lair && !m.part) { calms(m); return false } }
      if (kind.beast && (m.alone < 8 || !m.lair)) return patrol(m, dt)
      const off = Math.hypot(sx - pos.x, sz - pos.z); if (!m.glide && kind.wings && m.alone > 2 && (off > 3 || pos.y < sy - 3)) { m.glide = true; v.y = 6 }
      if (!m.glide) return false
      if (off < 2 && (m.ground || pos.y < sy + 1.5)) return m.glide = false
      v.lerp(b.set(sx - pos.x, sy + Math.min(8, off) - pos.y, sz - pos.z).clampLength(0, 8), Math.min(1, dt * 3)); if (m.wall) v.y = 6; m.turn = off > 2 ? Math.atan2(-v.x, -v.z) : m.lair?.look ?? Math.PI; m.high = pos.y
      return true
    }
    m.alone = 0; m.warned = false; m.angry = true; talk(m)
    const to = foe.me.pos, off = Math.hypot(to.x - pos.x, to.z - pos.z), up = to.y - pos.y, toward = Math.atan2(-(to.x - pos.x), -(to.z - pos.z))
    // out of his reach: too far, too high up, behind a wall. apart: for how long already
    const firm = m.ground || wet(world, pos, 0.3) || HEAT[cellOf(world, pos, 0.3)] >= 0   // who wades in lava has no ground under him, and strikes all the same
    const high = up > 2.4 && foe.firm !== false && !m.glide, apart = off > girth(m) + 5 || high
    m.apart = apart && !m.glide ? (m.apart || 0) + dt : 0; m.tore = (m.tore || 0) - dt
    if (act) {
      act.left -= dt; m.high = pos.y
      if (act.move === 'under') {   // below us, until he breaks out
        const y = [0, -1, -2, -3, 1].map(u => Math.floor(to.y + 0.1) + u).find(y => stands(Math.floor(to.x), y, Math.floor(to.z))) ?? sy; v.set(0, 0, 0)
        if ((act.tick -= dt) < 0) { act.tick = 0.12; act.at = [pos.x + (to.x - pos.x) * 0.35, y, pos.z + (to.z - pos.z) * 0.35]; if (act.left > 0.45) pos.set(act.at[0], y - m.tall - 1, act.at[2]); fx('burst', pos.x, y + 0.2, pos.z, elOf(m), 0.8) }
        if (act.left < 0) { pos.y = y + 0.05; lift(m); m.hid = false; m.act = null; m.next = 2 - m.stage * 0.4; v.y = 7; quake(m); for (const p of game.players) if (p.me.pos.distanceTo(pos) < 2.6) p.struck(6, kind.called, pos, 1.5, m) }
        return true
      }
      if (act.move === 'rush') {
        v.copy(act.go); if (!m.glide) v.y = Math.min(0, v.y - 9); m.turn = Math.atan2(-v.x, -v.z)
        for (const p of game.players) if (!act.hit.has(p) && p.awake && !p.life.dead && Math.hypot(p.me.pos.x - pos.x, p.me.pos.z - pos.z) < girth(m) + 1 && Math.abs(p.me.pos.y - pos.y) < 2.8) { act.hit.add(p); p.struck(kind.hit, kind.called, pos, 2.4, m) }
        if (act.left < 0 || m.wall || m.glide && (m.ground || pos.y < to.y - 0.5)) { m.act = null
          if (act.blast) { scar(m, pos.x, pos.y, pos.z, 5); fx('slam', pos.x, pos.y, pos.z, 9, elOf(m)); fx('burst', pos.x, pos.y + 1, pos.z, elOf(m), 4); game.sfx('boom', 1, pos, game.eye); ring(m, 14, 1.4, 7); for (const p of game.players) if (!act.hit.has(p) && p.me.pos.distanceTo(pos) < 6.5 && p.struck(10, kind.called, pos, 2.4, m)) harm(p, elOf(m)) }
          m.next = 1.4 - m.stage * 0.3; if (!m.glide) { v.x *= 0.2; v.z *= 0.2 } if (m.glide) v.set(v.x * 0.4, 8, v.z * 0.4) }
        return true
      }
      if (m.glide) v.multiplyScalar(Math.exp(-3 * dt)); else { v.y = Math.max(-50, v.y - 29 * dt); if (act.move !== 'land') { v.x *= 0.8; v.z *= 0.8 } }
      m.turn = act.move === 'land' || act.move === 'dazed' || act.fired || /combo/.test(act.move) && act.left < 0.16 ? null : toward
      if (act.one) { if ((act.tick -= dt) < 0 && act.i < act.n) { act.tick = act.every; act.one(foe, act.i++); game.sfx(act.sound, 0.9, pos, game.eye) } if (act.left < 0) { m.act = null; m.cast = false; m.next = 1.4 - m.stage * 0.3 } return true }
      if (act.ends) { if (act.left < 0) { m.act = null; m.cast = false; m.next = 1.6 - m.stage * 0.3; act.ends() } return true }
      if (act.ray) { sweeps(m, act, foe, dt); if (act.left < 0) { m.act = null; m.cast = false; m.next = 1.8 - m.stage * 0.4 } return true }
      if (act.move === 'strafe' && act.on) {
        v.set(act.go.x, (act.high - pos.y) * 2, act.go.z); if (m.wall) v.y = 8; m.turn = Math.atan2(-v.x, -v.z)
        if ((act.tick -= dt) < 0) { act.tick = 0.13; const x = pos.x + act.go.x * 0.3, z = pos.z + act.go.z * 0.3, y = [2, 1, 0, -1, -2, -3, -4].map(u => Math.floor(to.y + 0.1) + u).find(y => floor(Math.floor(x), y, Math.floor(z)) && free(Math.floor(x), y, Math.floor(z))); if (y !== undefined) mark(m, x, y, z, 0.45, { wide: 2.1, deal: 7 }) }
        if (act.left < 0) { m.act = null; m.next = 1.4 - m.stage * 0.3 } return true
      }
      if (act.on) { if (draws(m, act, dt)) m.next = 1.5 - m.stage * 0.3; return true }
      if (act.spent) { if (act.left < 0) { m.act = null; m.cast = false; m.next = 1.2 } return true }
      if (act.move === 'shock' && act.more) { if (act.left < 0) { const more = act.more - 1; ring(m, 13, 1.5, 8); game.sfx('slam', 0.8, pos, game.eye); m.swing = 1; m.act = more ? { move: 'shock', left: 0.75, more } : null; m.next = 1.3 } return true }
      if (act.move === 'dazed' || act.move === 'guard') { if (act.left < 0) { m.act = null; m.cast = false } return true }
      if (act.fired) { if (act.left < 0) { m.act = null; m.cast = false; m.next = 1.6 - m.stage * 0.3; game.sfx('beam', 1, pos, game.eye); { const { x, y, z } = a.copy(act.from).addScaledVector(act.way, act.far); scar(m, x, y, z, 2.4); fx('burst', x, y, z, elOf(m), 1.8) } for (const p of game.players) { const d = b.copy(p.me.pos).setY(p.me.pos.y + 0.9).sub(act.from), along = Math.max(0, Math.min(act.far, d.dot(act.way))); if (d.addScaledVector(act.way, -along).length() < 1.1 && p.struck(9, kind.called, pos, 1.6, m)) harm(p, elOf(m)) } } return true }
      if (/combo/.test(act.move)) { if (act.left < 0) { if (act.n === undefined) MOVES.combo(m, foe); else blow(m, foe) } return true }
      if (act.move === 'land') { if ((act.air += dt) > 0.15 && m.ground || act.left < 0) { m.act = null; m.next = 1.6 - m.stage * 0.4; m.wait = 0.5; quake(m) } return true }
      if (act.move === 'stream') { if ((act.tick -= dt) < 0) { act.tick = 0.3; const way = m.glide ? b.copy(to).sub(pos).normalize() : b.set(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)); for (const p of game.players) { const d = a.copy(p.me.pos).sub(pos), far = d.length(); if (far < 14 && d.dot(way) > far * 0.86 - 1 && sees(world, a.copy(pos).setY(pos.y + m.tall * 0.75), p.head) && p.struck(5, kind.called, pos, 1, m)) harm(p, elOf(m)) } } if (act.left < 0) { m.act = null; m.cast = false; m.next = rnd(2, 3) - m.stage * 0.5 } return true }
      if (act.left < 0) { m.act = null; m.cast = false; m.next = rnd(1.3, 2.2) - m.stage * 0.45; MOVES[act.move](m, foe); if (act.move === 'volley' && m.stage > 1 && !act.again) { m.act = { move: 'volley', left: 0.4, again: true }; m.cast = true } }
      return true
    }
    /** One of these, but not what he did last. */
    const other = moves => { const rest = moves.filter(k => k !== m.did); return pick(rest.length ? rest : moves) }
    const begin = (move, left) => { m.did = move; const word = CALLS[m.name]?.[move]; if (word) for (const p of game.players) if (p.me.pos.distanceTo(pos) < 40) p.tell('call', word, m.uid); m.act = { move: move === 'combo' ? 'combo1' : move, left }; m.cast = move !== 'combo'; m.wait = left; if (['leap', 'charge', 'dive', 'tail', 'burrow', 'combo'].includes(move)) game.sfx(voice(m, 'say'), 0.9, pos, game.eye); else { game.sfx('charge', 0.8, pos, game.eye); fx('gather', m.uid, move === 'bolts' ? 4 : elOf(m), left) } }, stage = m.hp < full(m) * 0.3 ? 2 : m.hp < full(m) * 0.6 ? 1 : 0
    if (stage > m.stage) { m.stage = stage; begin('rise', 0.8); return true }
    if (!m.glide && m.tore < 0 && (high && off < 16 && m.apart > 0.8 || firm && off < girth(m) + 6 && (m.shut = sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.75), foe.head) ? 0 : (m.shut || 0) + dt) > 2)) { m.shut = 0; m.tore = 2.2; begin('topple', 0.55); return true }
    if (!m.glide && firm && m.apart > 2.6 && off > girth(m) + 5) { m.apart = 0; const clear = sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.75), foe.head); if (kind.wings && kind.beast && !roofed(pos.x, pos.y + m.tall, pos.z)) m.down = -1; else { begin(closer(m, clear), 0.4); return true } }
    if (m.glide && m.tore < 0) {   // from the air: nobody sits out his rounds on a tower or under a roof
      m.shut = foe.firm !== false && (up + 12 > 0 && roofed(to.x, to.y + 1, to.z) || BLOCKS[world.get(Math.floor(to.x), Math.floor(to.y) - 3, Math.floor(to.z) + 1)].soft && to.y - sy > 3) ? (m.shut || 0) + dt : 0
      if (m.shut > 3) { m.shut = 0; m.tore = 3; begin('topple', 0.7); return true }
    }
    if (m.last && m.next < 0.1) { const move = m.last; m.last = null; begin(move, 0.7); return true }
    if (kind.wings && !m.glide && (m.down = (m.down ?? 0) - dt) < 0 && (m.ground || m.down < -3) && !roofed(pos.x, pos.y + m.tall, pos.z)) { m.glide = true; m.aloft = rnd(7, 10); m.next = 1.2; v.y = 10; game.sfx('flap', 1, pos, game.eye); fx('slam', pos.x, pos.y, pos.z, 4, 3) }
    if (m.glide) {
      m.high = pos.y
      if ((m.aloft -= dt) < 0) { const t = 0.9; m.glide = false; m.down = rnd(10, 14); v.set((to.x - pos.x) / t * 0.8, Math.min(2, up), (to.z - pos.z) / t * 0.8).clampLength(0, 16); m.act = { move: 'land', left: 3, air: 0 }; return true }
      const man = !kind.beast && !kind.drake, t = Math.atan2(pos.z - to.z, pos.x - to.x) + (man ? 0.5 : 0.7), wide = kind.beast ? 17 : man ? 8 : 13, high = Math.min(H - 5, to.y + (kind.beast ? 10 : 6.5) + Math.sin(now * 0.9) * 1.5); v.lerp(b.set(to.x + Math.cos(t) * wide - pos.x, (high - pos.y) * 1.5, to.z + Math.sin(t) * wide - pos.z).clampLength(0, kind.beast ? 13 : man ? 5.5 : 11), Math.min(1, dt * (man ? 1.6 : 2.5))); if (m.wall) v.y = man ? 4 : 7
      m.turn = man ? toward : Math.atan2(-v.x, -v.z)   // a man with wings hangs in the air and looks at us, a dragon flies its rounds
      if ((m.next -= dt) < 0) begin(sees(world, a.copy(pos).setY(pos.y + m.tall * 0.75), foe.head) || kind.beast ? other(kind.air) : 'rain', 0.6)
      return true
    }
    if ((m.next = (m.next ?? 1.5) - dt * (off > 12 ? 1.7 : 1)) > 0) return false
    if (m.next < -5) { fx('burst', pos.x, pos.y + 1.4, pos.z, elOf(m), 1.3); pos.set(sx, sy, sz); v.set(0, 0, 0); m.high = sy; m.next = 0.6; return false }   // stuck somewhere: gone, and there he is
    if (!firm) return false
    const clear = sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.75), foe.head), r = Math.random()
    if (!clear && up < 1.6) return false   // on foot around the corner
    if (off > (giant(kind) ? 8 : 4) || up > 1.6) { const can = clear ? kind.far : kind.far.filter(k => BLIND.test(k)); begin(m.stage && r < 0.28 ? other(kind.last) : can.length ? other(can) : kind.beast ? other(kind.far) : 'rain', 0.6) } else begin(m.stage && r < 0.28 ? other(kind.last) : other(kind.near), 0.55)
    return true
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
    if (m.quiet < 0 && !m.says && far < 5 && p.awake && !p.life.dead && m.scared < 0) { m.quiet = rnd(25, 50); say(hello(m.job, p.name, game.sky.day < 0.3)); game.sfx(ninja(m) ? `v.${m.skin}.hello` : 'villager', 0.6, m.pos, game.eye) }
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
    // a roof is over it and no way on: to the nearest open sky, and from there straight up
    m.stuck = m.flown && m.flown.distanceTo(pos) < dt * 1.5 ? (m.stuck || 0) + dt : 0; m.flown = (m.flown || pos.clone()).copy(pos)
    if (m.stuck > 0.4) {
      m.stuck = 0; m.veer = rnd(0, 6.283); let d = 4
      find: for (const r of [2, 4, 6, 9, 12]) for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, x = pos.x + Math.cos(t) * r, z = pos.z + Math.sin(t) * r; if (!roofed(x, pos.y + 1, z) && sees(world, a.copy(pos).setY(pos.y + 0.7), { x, y: pos.y + 0.7, z })) { m.veer = t; d = r + 1; break find } }
      m.aside = 0.8 + d / pace
    }
    if ((m.aside = (m.aside || 0) - dt) > 0.8) aim.set(Math.cos(m.veer), 0, Math.sin(m.veer)); else if (m.aside > 0) aim.set(0, 1, 0)
    v.lerp(aim.normalize().multiplyScalar(pace), Math.min(1, dt * 5))
    m.look[1] = Math.asin(Math.max(-1, Math.min(1, v.y / (v.length() || 1)))); m.high = pos.y
    return true
  }
  function live(m, dt, near) {
    if (m.led) return   // finale.js moves it
    if (m.kind.boat) return drift(m, dt)
    if (m.kind.bob) return bob(m, dt)
    if (m.fades && (now > m.fades || !list.some(o => o.name === 'shukaku' && !o.dying))) { fx('burst', m.pos.x, m.pos.y + 1, m.pos.z, 5, 1); m.pos.y = -9; return }
    if (m.kind.lord) m.says = m.sleeps || !(m.fight > 0) ? '' : `${m.kind.title} ${Math.ceil(m.hp / m.kind.hp * (m.kind.shows || m.kind.hp))} / ${(m.kind.shows || m.kind.hp) * (m.party || 1)} ${m.act?.move === 'dazed' ? 100 : Math.floor((m.daze || 0) / (full(m) * 0.15) * 100)}`
    if (m.cast && m.signs < now) m.cast = false   // the signs are made, whether he is still there or not
    const calm = m.sleeps && m.kind.lord && !m.part; if (m.sleeps && !calm) { m.sore -= dt; if ((m.gap -= dt) < 0) { m.gap = rnd(3, 5); if (!m.part) game.sfx('snore', 0.8, m.pos, game.eye) } m.v.x = m.v.z = 0; m.v.y -= 29 * dt; move(world, m, dt, 0); return }
    if (m.kind.ally && m.says && (m.speech -= dt) < 0) m.says = ''
    if ((m.numb -= dt) > 0) { m.sore -= dt; m.act = null; m.v.x = m.v.z = 0; m.v.y = m.kind.swims ? 0 : m.v.y - 29 * dt; move(world, m, dt, 0); return }   // held by ice, wax or arms
    const { kind, pos, v } = m, match = kind.lord && !calm ? rival(m) : null, p = m.foe ?? match ?? near, me = p.me, far = pos.distanceTo(me.pos), water = wet(world, pos, 0.3), cell = cellOf(world, pos, 0.2)
    m.sore -= dt; m.swing = Math.max(0, m.swing - dt * 3); m.wait -= dt; m.rest -= dt; m.love -= dt; m.scared -= dt
    if (m.baby > 0) m.baby -= dt
    if (m.bare > 0) m.bare -= dt
    if (m.name === 'chicken' && !(m.baby > 0) && (m.lay = (m.lay ?? rnd(120, 360)) - dt) < 0) { m.lay = rnd(240, 480); game.drops.item({ id: 'egg', n: 1 }, a.copy(pos).setY(pos.y + 0.2).clone()); game.sfx('pickup', 0.4, pos, game.eye) }
    if ((m.gap -= dt) < 0) { m.gap = calm ? rnd(18, 45) : rnd(6, 18); if (voice(m, 'say') && kind.sound !== 'creeper' && !kind.guards) mutter(m, 0.7) }
    const lava = HEAT[cell] >= 0
    if (kind.fireproof) m.fire = 0; else if (lava) m.fire = 5; else if (cell === ID.campfire || cell === ID.fire) m.fire = Math.max(m.fire, 2); else if (water || game.sky.rain > 0.5) m.fire = 0
    if (kind.burns && game.sky.day > 0.75 && !water && !game.sky.raining && world.land.sky[at(Math.floor(pos.x), Math.floor(pos.y + 1), Math.floor(pos.z))] === 15) m.fire = Math.max(m.fire, 1.5)
    if (m.fire > 0) { m.fire -= dt; if ((m.hot -= dt) < 0) { m.hot = 1; game.sfx('burn', 0.6, pos, game.eye); mobs.hurt(m, lava ? 4 : 2, null, 0, lava ? null : m.lit) } } else m.lit = null
    if (m.dying) return

    if (m.job) live2(m, dt, p, far)

    // whom does it mind?
    let pace = 0, goal = null
    const prey = !calm && (!kind.lord || match) && p.awake && !p.life.dead && !p.life.god && !(m.kept && me.pos.z > m.home[2] + 9 && !(partOf(p.slots) && me.pos.y < 20)) && (kind.sees || kind.guards || m.foe && 100)   // kept: Kabuto has enough to do in his room, and leaves alone whoever does not come in. Those who play one of the three he goes after
    if (kind.stares) {
      const open = game.sky.rain > 0.5 && !roofed(pos.x, pos.y + 2, pos.z)
      if ((water || open) && (m.damp = (m.damp || 0) - dt) < 0) { m.damp = 0.5; m.angry = false; mobs.hurt(m, 1); if (m.dying) return }
      const eyes = a.copy(pos).setY(pos.y + 2.65), d = p.head.distanceTo(eyes), met = prey && !m.angry && d < kind.sees && p.aim && b.copy(eyes).sub(p.head).divideScalar(d).dot(p.aim) > 1 - 0.03 / Math.max(1, d) && sees(world, eyes, p.head)
      m.met = met ? (m.met || 0) + dt : 0
      if (m.met > 0.25) { m.met = 0; m.angry = true; game.sfx('stare', 1, pos, game.eye) }
      if (m.angry && (m.jump = (m.jump ?? 3) - dt) < 0) { m.jump = rnd(2.5, 5); if (far > 7) blink(m, me.pos, 4) }
      if (!m.angry && game.sky.day > 0.75 && !roofed(pos.x, pos.y + 2, pos.z) && Math.random() < dt / 6) blink(m)
    } else if (kind.sees && !kind.calm && prey && !m.angry && far < kind.sees && (m.think -= dt) < 0) { m.think = 0.5; m.angry = (m.name !== 'spider' || dark(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z)) < 9) && sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.85), p.head) }
    if (m.conjured && kind.sees && !kind.ally && !kind.lord && prey && !m.angry && far < kind.sees && sees(world, a.copy(pos).setY(pos.y + kind.tall * 0.85), p.head)) m.angry = true
    if (m.angry && (!prey || far > prey * 1.6)) m.angry = false
    if (m.waits) m.angry = false
    if (kind.sees && !kind.lord && !kind.calm && !kind.clone && !m.conjured) { const lord = m.away > now ? m.leaves : arena(pos.x, pos.y, pos.z); if (lord && !(m.away > now)) { m.away = now + 1; m.leaves = lord } if (lord) { m.angry = false; m.act = null; m.cast = false; m.scared = 0.5; m.think = 1; m.going = Math.atan2(lord.pos.x - pos.x, lord.pos.z - pos.z) + (m.wall ? rnd(-1.5, 1.5) : 0) } }   // while a lord fights, everybody else keeps out of it
    let foe = null
    if (m.escort) m.home = m.escort.me.pos.toArray()
    if (kind.guards && (!kind.ally || m.escort || m.hunts || list.some(o => foeOf(kind, o.name) && !o.dying && !o.alone && !o.sleeps))) if (m.hunts) { for (const o of list) if (m.hunts.includes(o.name) && !o.dying && !o.hid && !o.guarded && Math.abs(o.pos.y - pos.y) < 9 && o.pos.distanceTo(pos) < (foe ? foe.pos.distanceTo(pos) : 34)) foe = o } else for (const o of list) if (o.kind.sees && !o.dying && !o.hid && o.name !== 'creeper' && (kind.ally ? (foeOf(kind, o.name, m.escort) ? !o.alone && !o.sleeps && (!m.escort || o.side?.has(m.escort)) : o.conjured ? true : o.kind.lord ? m.name === 'shadow' && !o.sleeps && !!o.side?.has(m.escort) : Math.abs(o.pos.y - pos.y) < 4) && Math.hypot(o.pos.x - m.home[0], o.pos.z - m.home[2]) < 20 && o.pos.y > m.home[1] - 5 : Math.abs(o.pos.y - pos.y) < 4) && o.pos.distanceTo(pos) < (foe ? foe.pos.distanceTo(pos) : kind.guards)) foe = o
    if (m.angry) {
      const flat = Math.hypot(me.pos.x - pos.x, me.pos.z - pos.z), level = Math.abs(me.pos.y - pos.y) < 1.6, clear = kind.shoots || m.name === 'creeper' ? sees(world, a.copy(pos).setY(pos.y + 1.6), p.head) : level
      goal = kind.swims && water ? Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)) : toward(m, p); pace = (kind.chase || kind.pace) + (m.stage || 0) * 0.8; if (kind.lord) pace = Math.max(pace, Math.min(7.4, pace + (flat - girth(m) - 3) * 0.4))   // faster than we run, until he is near
      const face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z))
      if (kind.shoots && clear) {
        if (kind.still) pace = 0; else if (flat < 5) { goal = face + Math.PI; pace *= 0.8 } else if (flat < 11) pace = 0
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
      if (kind.arts) { m.face = m.act?.move === 'rush' || /combo/.test(m.act?.move) && m.act.left < 0.12 ? m.yaw : face; if (artful(m, p, dt, flat, sees(world, a.copy(pos).setY(pos.y + 1.6), p.head))) pace = 0; else if (!m.may && flat < 8) { goal = flat < 6 ? face + Math.PI : face + (m.uid % 2 ? 1.5 : -1.5); pace *= 0.6 } else if (kind.keeps && flat < kind.keeps) { goal = face + Math.PI; pace *= 0.8 } else if (kind.keeps && flat < kind.keeps + 4) { goal = face + (m.uid % 2 ? 1.5 : -1.5); pace *= 0.55 } else if (!kind.keeps && m.next > 0.4 && flat < 3.4) { goal = face + (m.uid % 2 ? 1.6 : -1.6); pace *= 0.6 } }   // it goes round us while it waits
      if (m.name === 'creeper') {
        if (flat < 3 && level && clear || m.fuse > 0 && flat < 5 && clear) { if (!m.fuse) game.sfx('fuse', 1, pos, game.eye); m.fuse += dt; pace = 0; if (m.fuse > 1.5) return boom(m) } else m.fuse = Math.max(0, m.fuse - dt)
      } else if (kind.hit && !kind.shoots && !kind.arts && flat < girth(m) + (kind.lord ? 1.6 : 0.95) && level && m.wait < 0 && !m.act) { m.wait = 1 - (m.stage || 0) * 0.15; m.swing = 1; if (p.struck(kind.hit, kind.called || `a ${m.name}`, pos, kind.guards || kind.lord ? 2 : 1, m) && kind.curse) p.life.effect(...kind.curse); if (kind.guards) game.sfx('golemhit', 1, pos, game.eye); if (kind.lord) { fx('slash', pos.x, pos.y + m.tall * 0.5, pos.z, m.yaw, m.half + 2, elOf(m), some(0, 1)); game.sfx('smack', 1, pos, game.eye) } }
      if (m.name === 'spider' && flat > 2 && flat < 4.5 && m.ground && m.wait < -0.6) { m.wait = 0.2; v.set(-Math.sin(face) * 6, 6, -Math.cos(face) * 6) }
    } else if (foe) {   // it walks up to a monster and throws it into the air
      goal = m.face = Math.atan2(-(foe.pos.x - pos.x), -(foe.pos.z - pos.z)); pace = kind.pace * 1.6
      const off = Math.hypot(foe.pos.x - pos.x, foe.pos.z - pos.z)
      if (kind.ally && foe.kind.lord && !foe.conjured) {   // while we fight he gets well, and if we only run he loses heart: a little more than a minute, and he falls
        m.hp = Math.min(kind.hp, m.hp + kind.hp * dt * (now - (foe.hitAt ?? -99) > LAZY ? -1 / 75 : 1 / 12))
        if (m.hp <= 0) { for (const q of foe.side || []) if (!q.gone) q.tell('line', `${kind.called} has fallen. Your friends need you to fight as well`, 1); fx('burst', pos.x, pos.y + 0.8, pos.z, 7, 0.8); game.sfx('smack', 1, pos, game.eye); if (m.escort) (m.escort.waits ??= {})[m.name] = now + 90; else away.set(m.name, now + 90); pos.y = -9; return }
      }
      if (kind.ally) { m.idle = 0; if (foe.kind.lord && !m.says && Math.random() < dt / 60) { m.speech = 3; m.says = pick(kind.shouts) } if ((m.power = (m.power ?? rnd(1, 3)) - dt) < 0 && !kind.moves && m.ground && foe.pos.distanceTo(pos) < kind.power.from) unleash(m, foe) }
      if (kind.ally && off > m.half + foe.half + 0.7 + kind.reach) {   // a wall in between: round it, the way we came, and if that leads nowhere they are simply there
        if (!m.spot || Math.hypot(pos.x - m.spot[0], pos.z - m.spot[1]) > 1.5) { m.spot = [pos.x, pos.z]; m.stuck = 0 } else m.stuck += dt
        if (m.stuck > 1) goal = m.face = toward(m, game.near(foe.pos))
        if (m.stuck > 5) { m.spot = null; beside(m, foe, 2, 4, kind.power.el) }
      } else if (kind.ally) m.spot = null
      if (kind.ally && off < m.half + foe.half + 0.7 + kind.reach) {   // the blow of a friend never takes ours away from us, nor the last one against a lord
        pace = 0; if (m.wait < 0) { m.wait = kind.rest; m.swing = 1; const { sore } = foe; aid(foe, kind.deals); if (!foe.dying) foe.sore = sore; game.sfx('smack', 0.7, pos, game.eye); if (kind.holds) fx('slash', pos.x, pos.y + 1.1, pos.z, m.yaw, 1.6 + kind.reach, 7, some(0, 1)); else fx('burst', foe.pos.x - Math.sin(m.yaw) * -foe.half, foe.pos.y + 1.2, foe.pos.z + Math.cos(m.yaw) * foe.half, kind.power.el, 0.4) }
      } else if (off < m.half + foe.half + 0.7) {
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
        if ((m.think -= dt) < 0) { m.think = rnd(2, 7); m.going = Math.random() < 0.55 || kind.swims ? rnd(0, 6.283) : null; const here = m.job && m.by || VILLAGE; if (kind.folk && !m.made && Math.hypot(pos.x - here.x, pos.z - here.z) > 13) m.going =  Math.atan2(-(here.x - pos.x), -(here.z - pos.z)) + rnd(-0.6, 0.6); if (m.post && Math.hypot(pos.x - m.post[0], pos.z - m.post[2]) > 6) m.going = Math.atan2(pos.x - m.post[0], pos.z - m.post[2]) }
        if (m.going !== null) { goal = m.going; pace = kind.pace * 0.7 }
        if (kind.lord && !calm) { const x = m.seat[0] - pos.x, z = m.seat[2] - pos.z, off = Math.hypot(x, z); if (off <= 1 || Math.abs(off - (m.left ?? 1e9)) > 0.5) { m.left = off; m.lost = 0 } else if ((m.lost += dt) > 6) { fx('burst', pos.x, pos.y + 1.4, pos.z, elOf(m), 1.3); pos.fromArray(m.seat); m.v.set(0, 0, 0); m.high = pos.y; m.left = null; m.lost = 0 }   // a wall is in the way: gone, and there he is
          goal = off > 1 ? Math.atan2(-x, -z) : null; pace = off > 1 ? kind.pace : 0; m.face = off > 1 ? null : m.lair?.look ?? Math.PI }   // alone he waits where he belongs and looks to the door
        if (m.home) { pace = 0; goal = null; if (far < 16) goal = m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)); else if (Math.hypot(pos.x - m.home[0], pos.z - m.home[2]) > 1) { goal = Math.atan2(-(m.home[0] - pos.x), -(m.home[2] - pos.z)); pace = kind.pace } }   // who tells a story stays where people find them, and minds whoever is near
        if (kind.works) { goal = m.to ? Math.atan2(-(m.to[0] - pos.x), -(m.to[2] - pos.z)) : null; pace = m.to ? Math.min(kind.pace, 0.5 + 5 * Math.hypot(m.to[0] - pos.x, m.to[2] - pos.z)) : 0; if (!m.to && m.at != null) m.face = m.at; else if (!m.to && m.swing < 0.05 && far < 8) m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)) }
        if (p.trading() === m) { goal = m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)); pace = 0 }
      }
    }
    if (calm) { m.angry = false; m.face = null; if (!kind.beast) [goal, pace] = stroll(m, dt) }
    // no walking into water, off cliffs or into fire for fun
    if (goal !== null && pace && !kind.swims && !kind.works && !m.angry && m.ground) {
      const x = Math.floor(pos.x - Math.sin(goal) * (m.half + 0.7)), z = Math.floor(pos.z - Math.cos(goal) * (m.half + 0.7)), y = Math.floor(pos.y + 0.1)
      if (![1, 0, -1, -2].some(u => floor(x, y + u, z)) || LEVEL[world.get(x, y, z)] >= 0 || LEVEL[world.get(x, y - 1, z)] >= 0 || world.get(x, y, z) === ID.campfire || world.get(x, y, z) === ID.fire || HEAT[world.get(x, y - 1, z)] >= 0) { m.going = goal + Math.PI + rnd(-0.8, 0.8); pace = 0 }
    }

    // and its body
    if (m.escort) {   // who was told to come with us stays close; whoever cannot follow, over water or up a ladder, is simply there again
      const q = m.escort.me, off = Math.hypot(q.pos.x - pos.x, q.pos.z - pos.z), high = Math.abs(q.pos.y - pos.y)
      m.lag = !foe && (off > 5 || high > 3) ? (m.lag || 0) + dt : 0
      if (off > 26 || high > 20 || m.lag > 4) { pace = 0; if ((m.hop = (m.hop || 0) - dt) < 0) { m.hop = 1; if (beside(m, q, 1.5, 4, kind.power?.el ?? 7)) m.lag = 0 } }
      else if (!foe) { const near = off < 3.2, to = Math.atan2(-(q.pos.x - pos.x), -(q.pos.z - pos.z)); goal = near ? null : toward(m, m.escort); pace = near ? 0 : off > 8 ? 7 : kind.pace * 1.3; m.face = near ? to : null }
    } else if (m.part) { if (m.waits) { pace = 0; goal = null; m.face = Math.atan2(-(me.pos.x - pos.x), -(me.pos.z - pos.z)) } else if (!foe && kind.ally) { const q = me.pos, off = Math.hypot(q.x - pos.x, q.z - pos.z); pace = off > 5 && Math.abs(q.y - pos.y) < 6 ? kind.pace : 0; goal = pace ? toward(m, p) : null }
    } else if (kind.ally) {   // when it is over they walk back to where they came from, and are gone. Who was thrown off the island is gone too, and comes back in a while
      const [hx, hz] = m.door, off = Math.hypot(hx - pos.x, hz - pos.z), leave = () => { away.set(m.name, now + 8); m.pos.y = -9 }
      if (pos.y < m.home[1] - 6) return leave()
      if (!foe && (m.idle = (m.idle || 0) + dt) > 2.5) { if (off < 1.2 || m.idle > 14) { fx('burst', pos.x, pos.y + 0.8, pos.z, 7, 0.5); return leave() } goal = Math.atan2(-(hx - pos.x), -(hz - pos.z)); pace = kind.pace * 1.3; m.face = null }
    }
    if (kind.lord && m.angry && goal !== null && pace && !m.act && !m.glide && !m.hid) {   // he gets no farther: through it, or he is simply there
      if (m.wall || blocked(world, pos, m.half, m.tall)) { if ((m.pushes = (m.pushes || 0) + dt) > 0.35) { m.pushes = 0; plough(m, goal, m.stuck > 0.7) } }
      if (!m.spot || Math.hypot(pos.x - m.spot[0], pos.z - m.spot[1]) > 1.5 || Math.hypot(me.pos.x - pos.x, me.pos.z - pos.z) < girth(m) + 3 && sees(world, a.copy(pos).setY(pos.y + m.tall * 0.75), p.head)) { m.spot = [pos.x, pos.z]; m.stuck = 0 } else if ((m.stuck += dt) > 2) { m.spot = null; if (blocked(world, pos, m.half, m.tall)) lift(m); else if (!giant(kind)) beside(m, p.me, 1.6, 4, elOf(m)); else { m.act = { move: closer(m), left: 0.4 }; m.cast = true } }
    }
    const flies = m.foe ? soar(m, p, dt) : kind.moves ? foe?.kind.lord ? crew(m, foe, dt) : m.act = m.turn = null : calm ? kind.beast && patrol(m, dt) : kind.lord && reign(m, match, dt), face = m.turn ?? m.face ?? goal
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
        if (m.ground) { v.x *= 0.7; v.z *= 0.7; if (goal !== null && (m.hop = (m.hop ?? rnd(0.3, 1.2)) - dt) < 0) { m.hop = m.angry || foe ? rnd(0.3, 0.8) : rnd(0.8, 2.2); m.squash = 0.7; v.set(px, 7.6, pz); game.sfx('slime', 0.5, pos, game.eye) } }
      } else { v.x += (px - v.x) * grip; v.z += (pz - v.z) * grip }
      if (kind.hovers) { const up = m.angry ? Math.min(me.pos.y + 2.2 + Math.sin(now * 1.3 + m.uid) * 0.8, pos.y + 2) - pos.y : -1; v.y += (Math.max(-2, Math.min(2.5, up * 1.5)) - v.y) * Math.min(1, dt * 5); m.high = pos.y }
      else v.y = water ? v.y + ((wet(world, pos, m.tall * 0.6) ? 3 : 0) - v.y) * dt * 6 : Math.max(m.name === 'chicken' ? -2 : -50, v.y - 29 * dt)
      if (m.wall && pace) { if (kind.climbs) v.y = 3; else if ((m.ground || water && kind.lord) && !kind.hops && !(kind.ally && blocked(world, { x: pos.x - Math.sin(goal) * 0.6, y: pos.y + 1.15, z: pos.z - Math.cos(goal) * 0.6 }, m.half, m.tall))) v.y = 8.6 }
    }
    if (m.ground || water) m.high = pos.y; else m.high = Math.max(m.high, pos.y)
    if (kind.lord && !m.hid && !m.glide) for (const q of game.players) {   // nobody stands inside us: too near, and he steps back
      const x = pos.x - q.me.pos.x, z = pos.z - q.me.pos.z, near = Math.hypot(x, z), room = girth(m) + (giant(kind) ? 1 : 1.5)
      if (near < room && near > 0.01 && Math.abs(q.me.pos.y - pos.y) < 3 && !q.life.dead) { const out = Math.max(0, (room - near) * 9 - (v.x * x + v.z * z) / near); v.x += x / near * out; v.z += z / near * out }
    }
    if (!m.hid) move(world, m, dt, 0.6)
    if (m.ground && m.high - pos.y > 3.5 && m.name !== 'chicken' && !kind.climbs && !kind.guards && !kind.lord) { const fell = m.high - pos.y - 3; m.high = pos.y; mobs.hurt(m, fell) }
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
    list, add, explode, get finale() { return finale },
    /** The fights that go on: each is closed off, see fence() in realm.js. x, z, r, y, h: the dome over it, see dome.js, low: how far down it goes, side: who is in it, ours(p): whether they may come in, for their party is. */
    rings: () => list.filter(m => m.kind.lord && m.side?.size && m.fight > 0 && !m.sleeps && !m.dying && !(m.part && finale?.run?.part > 5)).map(m => {
      const [x, y, z] = m.seat, l = m.lair, r = l?.ring || m.kind.sees + 7, low = m.part ? -99 : l?.tier?.[0] ?? (l?.floats ? y - 8 : -99)
      return { ...(m.part ? { x: 282, z: 462, r: 34, y: 33, h: 30 } : { x, z, r, y: y + 5, h: l?.tier ? Math.max(5, l.tier[1] - y - 5) : r }), low, hue: m.kind.hue || [1, 0.6, 0.3], called: m.kind.called, side: m.side, ours: p => ours(m, p) }
    }),
    /** The shadow clones of somebody. */
    shadows: p => list.filter(m => m.name === 'shadow' && m.escort === p && m.pos.y > -5 && !m.dying),
    /** n of them step out of the smoke around somebody, and are gone after so many seconds. */
    split(p, n, secs) { for (let i = 0; i < n; i++) { const { x, y, z } = p.me.pos, m = add('shadow', x, y, z, { escort: p, home: [x, y, z], speech: 0, skin: partOf(p.slots) || `who:${p.name}`, bye: now + secs }); if (!beside(m, p.me, 1.4, 3.4, 11)) list.splice(list.indexOf(m), 1) } },
    /** An operator calls one up. conjured: whatever it is, it can be killed; a foe goes for the players at once, a friend for every monster and also for a lord who was called up. A lord belongs where he appears, for he has no hall there; a friend goes along with whoever called, for ten minutes. side: see `sided`. */
    summon(name, x, y, z, p, side = 0) { const kind = sided(name, side), { ally, lord } = kind, m = add(name, x, y, z, { kind, turned: side, summoned: true, conjured: true, ...(ally && p ? { escort: p, home: [x, y, z], speech: 0, bye: now + 600 } : {}) }); lift(m); m.high = m.pos.y; if (lord) m.seat = m.pos.toArray(); return m },
    /** One of them, or all, are smoke again. */
    vanish(m) { fx('poof', m.pos.x, m.pos.y, m.pos.z, 1); m.pos.y = -9 },
    /** The lord near somebody whom they may challenge now, for the first time or again. The page asks this too, for its button. */
    past: ({ stats, missions, me: { pos } }) => list.find(m => { const l = m.kind.lord && m.sleeps && !m.dying && !m.part && lairOf(m), { after } = m.kind; return l && !spent({ stats }, l) && (won({ stats }, l) || may({ stats, missions }, l) && (!after || stats[`slew_${after}`] > 0)) && onTier(l, pos.y) && Math.min(Math.hypot(m.pos.x - pos.x, m.pos.z - pos.z), Math.hypot(l.at[0] - pos.x, l.at[2] - pos.z)) < l.wake && Math.abs(m.pos.y - pos.y) < (m.kind.beast ? 60 : 9) }),
    /** Whether we have beaten him before. */
    again: m => won(game, lairOf(m)),
    /** They challenge him, and with them whoever of their party is there. */
    rematch(p) {
      const m = mobs.past(p); if (!p.awake || p.life.dead || p.life.god) return
      if (!m) return
      if (!game.hard()) return p.tell('line', 'Nobody fights in a peaceful world', 1)
      enter(m, p); rouse(m)
    },
    /** The first one a ray meets: { mob, far }, or null. */
    along(o, d, reach, not) {
      let best = null
      for (const m of list) { if (m === not || m.dying || m.hid || m.kind.bob) continue; for (const k of boxesOf(m)) { const far = rayBox(o, d, k.pos, k.half + 0.1, k.tall); if (far <= reach && (!best || far < best.far)) best = { mob: m, far } } }
      return best
    },
    /** No arrow hits an enderman. */
    dodge: m => !!m.kind.stares && blink(m),
    /** push: the way it is knocked, and how hard. Returns whether it felt it. */
    hurt(m, amount, push, hard = 0.4, by = null) {
      if (m.kind.safe && !m.conjured || m.dying || m.hid || m.sore > 0 && push) return false
      if (m.sleeps) { if (by) dreams(m, by); return false }
      if (m.kind.lord && m.lair && by) {
        const why = barred(m, by); if (why) { if (by.once('barred', 6)) by.tell('line', why, 1); return false }
        if (!within(m, by)) { if (by.once('toofar', 4)) by.tell('line', `${m.kind.title} does not feel that from outside the arena. Come closer`, 1); return false }
        m.hunt = now + 12; m.hitAt = now; enter(m, by)
        if (by.me.pos.distanceTo(m.pos) > (m.kind.beast || m.glide ? 30 : 14) + girth(m)) { amount *= 0.5; m.next = Math.min(m.next ?? 1, 0.3) }   // from afar it does half as much, and he answers at once
        (m.with ??= new Set()).add(by)
      }
      if (by?.life && m.kind.sees) by.life.fights()
      if (m.kind.lord && m.act?.move === 'dazed') amount *= 1.5; else if (m.kind.lord && by && (m.daze = (m.daze || 0) + amount) > full(m) * 0.15 && !m.glide && m.hp > amount) stagger(m)
      if (m.kind.boat) {
        m.hp -= Math.max(1, amount); m.sore = 0.4
        game.sfx.block(ID.planks, 0.8, m.hp > 0 ? 'dig' : 'break', m.pos)
        if (m.hp <= 0) { m.rider?.alight(); world.burst(m.pos.x - 0.5, m.pos.y + 0.2, m.pos.z - 0.5, ID.planks, 20); if (!by?.life.god) game.drops.item({ id: 'boat', n: 1 }, a.copy(m.pos).setY(m.pos.y + 0.4)); m.pos.y = -9 }
        return true
      }
      if (m.part && finale) { amount = finale.bears(m, amount); if (!(amount > 0)) { m.sore = 0.2; return true } }
      m.hp -= amount
      m.sore = 0.4
      if (push && !m.kind.guards && !m.kind.lord) { m.v.x += push.x * hard * 13; m.v.z += push.z * hard * 13; if (!m.kind.swims) m.v.y = Math.max(m.v.y, 5) }
      game.sfx(m.kind.voice ? 'smack' : 'hit', 0.7, m.pos, game.eye); if (by && m.kind.voice) fx('burst', m.pos.x + (by.me.pos.x - m.pos.x) * 0.3, m.pos.y + Math.min(m.tall * 0.6, 2), m.pos.z + (by.me.pos.z - m.pos.z) * 0.3, 7, Math.min(1, 0.35 + amount / 30))
      if (voice(m, 'hurt') && (!m.kind.lord || Math.random() < 0.35)) game.sfx(voice(m, 'hurt'), 0.8, m.pos, game.eye)
      if (by && m.job) for (const g of list) if (g.kind.guards && !g.made && g.pos.distanceTo(m.pos) < 20) g.angry = true   // the village has a guard
      if (m.kind.guards) { if (by && !m.made && !(m.conjured && m.kind.ally)) m.angry = true } else if (tame(m) && !m.kind.calm) { m.scared = 5; m.think = 0; m.love = 0 } else if (by) m.angry = true
      if (m.hp <= 0) die(m, by); else if (m.kind.stares && Math.random() < 0.4) blink(m)
      return true
    },
    /** Sets it on fire. by: whose work it is if it burns to death. */
    ignite(m, seconds, by) { if (m.kind.fireproof || m.kind.safe && !m.conjured || m.kind.boat) return; m.fire = Math.max(m.fire, seconds); m.lit = by },
    /** Gives it food. Returns whether it took it. */
    feed(m, id) {
      if (m.kind.guards && id === 'iron' && !m.kind.ally && m.hp < 100 && !m.dying) { m.hp = Math.min(100, m.hp + 25); game.sfx.block(ID.ironblock, 0.8, 'break', m.pos); return true }   // an ingot mends it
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
      for (const p of game.players) { const w = runs.get(p), { x, z } = p.me.pos; if (!w) { runs.set(p, { x: 0, z: 0, at: [x, z] }); continue } const k = Math.min(1, dt * 5), far = Math.hypot(x - w.at[0], z - w.at[1]) / (dt || 1), cut = far > 12 ? 0 : 1; w.x += ((x - w.at[0]) / (dt || 1) * cut - w.x) * k; w.z += ((z - w.at[1]) / (dt || 1) * cut - w.z) * k; w.at = [x, z] }
      fall(dt)
      if (now > turns) {   // no more than two go for the same one of us at a time: the others wait around them until it is their turn
        turns = now + 1; const after = new Map()
        for (const m of list) if (m.kind.arts) { m.may = false; if (m.angry && !m.dying) { const p = game.near(m.pos); after.set(p, [...after.get(p) || [], m]) } }
        for (const [p, all] of after) for (const m of all.sort((q, r) => !!r.act - !!q.act || q.pos.distanceTo(p.me.pos) - r.pos.distanceTo(p.me.pos)).slice(0, 2)) m.may = true
      }
      if ((clock += dt) > 0.4) { clock = 0; game.players.forEach(appear); nests(); company(); finale?.update() } finale?.tick(dt)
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
        if (m.side?.size && far > 60) { reign(m, null, dt); continue }   // whoever is in a fight with him has flown far away: he waits as long as they have to come back
        if (!m.part && (!game.hard() && !tame(m) || far > (m.kind.beast ? AWAY : GONE) && !m.kind.tame && !m.kind.folk || !tame(m) && !m.angry && !m.kind.burns && !m.kind.beast && game.sky.day > 0.9 && far > 24 && Math.random() < dt / 20 || m.kind.ally && far > GONE) || m.pos.y < -4 && !m.hid || !m.part && stray(m) && quiet(m.pos.x, m.pos.y, m.pos.z)) { list.splice(i, 1); continue }
        if (!m.part && !m.escort && far > (m.kind.beast ? AWAY : 70)) continue   // too far to be seen: it waits
        const step = far > 36 ? 0.05 : 1 / 60   // from afar nobody sees the finer steps
        for (let left = Math.min(dt, 0.05); left > 1e-6; left -= step) { live(m, Math.min(left, step), near); if (m.dying) break }
      }
    },
    /** sees(pos, size): whether that can be in the picture; without it all are drawn. */
    draw(time, sees) {
      for (const m of list) {
        if (m.name === 'shadow' && Math.hypot(m.pos.x - game.eye.x, m.pos.z - game.eye.z) < 0.95 && Math.abs(m.pos.y + 1 - game.eye.y) < 1.5) continue   // our own clone does not stand in our eyes
        if (m.hid || world.bodies.least && !m.sign && !m.kind.lord || m.pos.distanceTo(game.eye) > (m.kind.beast ? AWAY : 80) || sees && !m.kind.beast && !sees(m.pos, 1.5 + m.tall + 2 * (m.kind.size || 1))) continue
        const look = world.light(Math.floor(m.pos.x), Math.min(H - 1, Math.floor(m.pos.y + m.tall * 0.6)), Math.floor(m.pos.z)), baby = m.baby > 0, puff = m.fuse ? 1 + 0.12 * m.fuse + 0.03 * Math.sin(time * 40) : 1
        if (m.fire > 0 && Math.random() < 0.3) world.burst(m.pos.x - 0.5, m.pos.y + rnd(0, m.tall), m.pos.z - 0.5, 0, 1, () => [1, rnd(0.4, 0.8), 0.1])
        if (m.kind.stares && Math.random() < 0.35) world.burst(m.pos.x - 0.5 + rnd(-0.5, 0.5), m.pos.y + rnd(0.2, 2.6), m.pos.z - 0.5 + rnd(-0.5, 0.5), 0, 1, () => [0.7, 0.2, 1])
        if (m.name === 'blaze') {   // smoke, and embers when it is about to throw
          if (Math.random() < 0.12) world.burst(m.pos.x - 0.5 + rnd(-0.4, 0.4), m.pos.y + rnd(0.6, 2), m.pos.z - 0.5 + rnd(-0.4, 0.4), 0, 1, () => { const g = rnd(0.12, 0.3); return [g, g, g] })
          if (Math.random() < (m.angry ? 0.35 : 0.06)) world.burst(m.pos.x - 0.5 + rnd(-0.5, 0.5), m.pos.y + rnd(0.2, 1.6), m.pos.z - 0.5 + rnd(-0.5, 0.5), 0, 1, () => [1, rnd(0.45, 0.85), 0.12])
        }
        const shiver = m.kind.stares && m.angry ? 0.04 : 0
        if (m.kind.lord) look.forEach((v, i) => { look[i] = Math.max(v, 0.6) })   // never lost in the dark of his hall
        bodies.figure(m.bare > 0 ? 'shorn' : m.skin || m.job || m.kind.model || (m.kind.half2 && (([, hp, most] = []) => hp < most * 0.6)(/(\d+) \/ (\d+)/.exec(m.said || m.says) || undefined) ? m.kind.half2 : m.name), shiver ? { x: m.pos.x + rnd(-shiver, shiver), y: m.pos.y, z: m.pos.z + rnd(-shiver, shiver) } : m.pos, m.fire > 0 ? [Math.max(look[0], 1), Math.max(look[1], 0.7), Math.max(look[2], 0.4)] : look, { self: m,
          yaw: m.yaw, head: [m.look[0], m.look[1]], walk: m.walk, stride: m.stride, age: time, swing: m.swing, both: m.kind.guards && !m.kind.ally, off: m.kind.off, open: m.angry, beat: m.kind.wings && m.glide, mix: m.mix, kind: m.kind, climb: m.climb, bank: m.bank, run: m.run, lie: m.sleeps && !m.kind.lord, size: (baby ? 0.55 : 1) * (m.kind.size || 1) * puff, big: baby ? 1.5 : 1, squash: m.kind.hops ? m.squash : 0,
          arms: m.cast ? 'up' : m.kind.grabs || m.name === 'copper' && m.hold ? 'out' : m.kind.bow && m.angry ? 'aim' : null, hold: m.kind.bow ? 'bow' : m.kind.holds || m.hold || null, worn: m.name === 'copper' && m.angry ? WINGS : null, fly: m.glide && !m.kind.wings, dive: m.look[1], flap: m.name === 'chicken' && !m.ground ? Math.abs(Math.sin(time * 22)) * 1.3 : 0,
          tilt: m.dying ? Math.min(1, m.dying * 1.6) * Math.PI / 2 : 0, flash: m.dying || m.sore > 0.1 ? -0.55 : m.fuse && Math.sin(m.fuse * m.fuse * 22) > 0 ? 0.6 : 0,
        })
        if (m.sleeps && m.kind.lord && game.stats?.[`slew_${lairOf(m)?.name}`] > 0) {   // whom we have beaten sees stars, on our page only
          const size = m.kind.size || 1; if (m.kind.beast) { const { pos, tall } = boxesOf(m)[3]; a.copy(pos).setY(pos.y + tall + size * 0.12) } else a.set(m.pos.x, m.pos.y + m.tall + 0.2, m.pos.z)
          bodies.figure('dizzy', a, [1, 1, 1], { yaw: 0, age: time, size: Math.min(4, size * 0.9) })
        }
      }
    },
  }
  return mobs
}
