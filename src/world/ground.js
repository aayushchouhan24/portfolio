// What we do to the ground: digging, building, blasts, water running in, crops growing, furnaces burning.
import * as THREE from 'three'
import { BLOCKS, FACING, H, HEAT, ID, LEVEL, SIDES, W, at, inside, tree } from './land.js'
import { ITEMS, RULES, loot, newFurnace, smelt } from './items.js'
import { SIGN } from './spot.js'
import { VILLAGE } from './places.js'
import { SHIP, isleOf, mainland, onSky } from './island.js'
import { charmsOf } from './charms.js'
import { HAMLETS, MONUMENTS, TREASURES } from './isles.js'
import { createLava, createWater } from './water.js'

const { floor, hypot } = Math
const nameOf = id => BLOCKS[id].name, kindOf = id => nameOf(id).toLowerCase().replace(/\d$/, '')
const OPEN = new Set([ID.air, ID.weed, ID.fire, ID.snowlayer, ID.deadbush, ...LEVEL.keys().filter(id => LEVEL[id] >= 0 || HEAT[id] >= 0)]), SOIL = new Set([ID.grass, ID.dirt, ID.farmland]), LAYS = ['furnace', 'chest', 'enderchest', 'door', 'stairs', 'trapdoor', 'bed']   // LAYS: turns to us
const BURNS = /^(log|logx|logz|planks|leaves|canopy|hay|wool|bookshelf|weed|tnt|door[abcd]|fence|gate(open)?x?|stairs|slab|trapdoor(open)?|signx?|bed[ab]|sapling|tallgrass[ab]|deadbush|vine|sugarcane)$/, FIRES = 60   // FIRES: more never burn at once, or the island would go
// what lies in the chests people left: [thing, least, most, how often]
export const LOOT = {
  village: [['bread', 1, 4, 0.8], ['apple', 1, 5, 0.7], ['emerald', 1, 4, 0.6], ['iron', 1, 5, 0.5], ['wheat', 3, 10, 0.5], ['carrot', 2, 6, 0.3], ['bucket', 1, 1, 0.3], ['iron_pickaxe', 1, 1, 0.2], ['iron_sword', 1, 1, 0.2], ['obsidian', 2, 5, 0.2], ['leather', 1, 4, 0.4], ['paper', 2, 7, 0.4], ['book', 1, 3, 0.3], ['sapling', 1, 3, 0.4], ['shears', 1, 1, 0.2]],
  wreck: [['emerald', 3, 8, 0.9], ['gold', 3, 9, 0.8], ['iron', 3, 9, 0.8], ['diamond', 1, 3, 0.6], ['map', 1, 1, 0.3], ['gunpowder', 2, 6, 0.6], ['tnt', 1, 2, 0.4], ['iron_helmet', 1, 1, 0.3], ['iron_boots', 1, 1, 0.3], ['flint_and_steel', 1, 1, 0.5], ['rottenflesh', 2, 6, 0.4], ['lapis', 4, 10, 0.6], ['compass', 1, 1, 0.4], ['clock', 1, 1, 0.3]],
  room: [['bread', 1, 3, 0.6], ['iron', 1, 4, 0.6], ['gold', 1, 4, 0.4], ['bone', 1, 6, 0.6], ['gunpowder', 1, 6, 0.5], ['string', 1, 6, 0.5], ['bucket', 1, 1, 0.3], ['redstone', 2, 6, 0.4], ['goldenapple', 1, 1, 0.25], ['diamond', 1, 2, 0.2], ['enderpearl', 1, 2, 0.3], ['iron_sword', 1, 1, 0.2, 1]],
  ship: [['paper', 2, 8, 0.5], ['potato', 2, 6, 0.5], ['wheat', 4, 12, 0.5], ['emerald', 1, 5, 0.6], ['lapis', 2, 8, 0.5], ['iron', 1, 5, 0.7], ['gold', 1, 5, 0.5], ['compass', 1, 1, 0.3], ['fishingrod', 1, 1, 0.4, 1], ['potion_breath', 1, 1, 0.5], ['diamond', 1, 1, 0.2], ['tnt', 1, 2, 0.3]],
  monument: [['gold', 4, 12, 0.9], ['diamond', 2, 5, 0.8], ['emerald', 2, 7, 0.7], ['prismarine', 8, 24, 0.6], ['sealantern', 2, 6, 0.6], ['sponge', 1, 3, 0.7], ['potion_breath', 1, 1, 0.7], ['goldenapple', 1, 2, 0.5], ['diamond_sword', 1, 1, 0.2, 3], ['diamond_helmet', 1, 1, 0.2, 2], ['scrap', 1, 2, 0.3]],
  treasure: [['gold', 4, 14, 1], ['emerald', 4, 10, 0.9], ['diamond', 2, 6, 0.9], ['goldenapple', 1, 2, 0.6], ['scrap', 1, 2, 0.35], ['tnt', 1, 3, 0.4], ['cod', 2, 5, 0.5], ['potion_breath', 1, 1, 0.5], ['iron_sword', 1, 1, 0.4, 2], ['diamond_pickaxe', 1, 1, 0.2, 2], ['prismarine', 4, 12, 0.4]],
  dunes: [['gold', 2, 7, 0.9], ['emerald', 1, 5, 0.6], ['diamond', 1, 3, 0.4], ['bone', 3, 8, 0.7], ['rottenflesh', 3, 7, 0.7], ['spidereye', 1, 3, 0.4], ['goldenapple', 1, 2, 0.4], ['golden_sword', 1, 1, 0.3, 2], ['golden_helmet', 1, 1, 0.3, 1], ['potion_strength', 1, 1, 0.3], ['book', 1, 3, 0.4]],
  jungle: [['emerald', 1, 4, 0.7], ['gold', 2, 6, 0.7], ['diamond', 1, 3, 0.5], ['melonslice', 2, 6, 0.6], ['arrow', 6, 20, 0.6], ['bow', 1, 1, 0.4, 2], ['potion_leap', 1, 1, 0.4], ['potion_healing', 1, 1, 0.4], ['slimeball', 1, 4, 0.5], ['diamond_axe', 1, 1, 0.12, 1]],
  frost: [['coal', 2, 8, 0.7], ['apple', 1, 4, 0.6], ['emerald', 1, 4, 0.5], ['lapis', 4, 12, 0.7], ['book', 1, 3, 0.6], ['iron_chestplate', 1, 1, 0.3, 1], ['diamond', 1, 3, 0.4], ['diamond_shovel', 1, 1, 0.12, 2], ['potion_fireproof', 1, 1, 0.5], ['potion_feather', 1, 1, 0.4], ['goldencarrot', 1, 3, 0.4]],
  ember: [['gold', 3, 9, 0.8], ['quartz', 4, 12, 0.7], ['obsidian', 2, 6, 0.6], ['diamond', 1, 4, 0.6], ['scrap', 1, 2, 0.35], ['blazerod', 1, 2, 0.4], ['golden_chestplate', 1, 1, 0.3, 2], ['diamond_sword', 1, 1, 0.15, 2], ['potion_fireproof', 1, 1, 0.5], ['goldenapple', 1, 2, 0.4], ['magmacream', 1, 3, 0.4]],
  oni: [['shell', 1, 2, 0.4], ['netherite', 1, 1, 0.08], ['goldenapple', 1, 2, 0.5], ['diamond', 1, 4, 0.6], ['gold', 3, 10, 0.8], ['iron', 2, 8, 0.6], ['steak', 2, 6, 0.5], ['arrow', 6, 20, 0.5], ['potion_strength', 1, 1, 0.3], ['iron_sword', 1, 1, 0.3, 2]],
  sky: [['shell', 1, 2, 0.5], ['netherite', 1, 1, 0.1], ['goldenapple', 1, 2, 0.5], ['diamond', 2, 5, 0.7], ['gold', 4, 12, 0.9], ['lapis', 4, 12, 0.6], ['firework', 4, 12, 0.5], ['potion_feather', 1, 1, 0.4], ['enderpearl', 1, 3, 0.4]],
  galley: [['steak', 2, 6, 0.8], ['bread', 2, 6, 0.7], ['cookedcod', 2, 6, 0.6], ['apple', 2, 6, 0.6], ['melonslice', 2, 6, 0.4], ['gold', 3, 10, 0.8], ['goldnugget', 4, 16, 0.6], ['shell', 1, 1, 0.2], ['map', 1, 1, 0.3], ['compass', 1, 1, 0.3]],
}
/** Which of the lists a chest is filled from. */
export const lootAt = (x, y, z) => { const isle = isleOf(x, z); if (onSky(x, y, z)) return 'sky'; if (isle === 'oni' && y >= 30) return 'oni'; if (Math.abs(x - SHIP.x) <= 30 && Math.abs(z - SHIP.z) <= 12) return 'galley'; if (hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r || HAMLETS.some(h => y > h.y && hypot(x - h.x, z - h.z) < h.r + 5)) return 'village'; if (MONUMENTS.some(m => hypot(x - m.x, z - m.z) < 20)) return 'monument'; if (TREASURES.some(t => t[0] === x && t[1] === y && t[2] === z)) return 'treasure'; return isle === 'main' ? 'wreck' : isle === 'sea' ? 'ship' : y < 17 || isle === 'oni' ? 'room' : LOOT[isle] ? isle : 'room' }
const RIPE = /^(Wheat|Carrots|Potatoes|Beets|Stem|Vines)[0-2]$/
const stands = id => (BLOCKS[id].plant || BLOCKS[id].stands) && !BLOCKS[id].web   // needs something under it
const DRY = [ID.grass, ID.dirt, ID.sand]
/** Whether a plant or the like can stand at x, y, z. */
function rooted(get, id, x, y, z) {
  const kind = kindOf(id), below = get(x, y - 1, z)
  if (/^(poppy|dandelion|sapling|tallgrassa)$/.test(kind)) return SOIL.has(below)
  if (BLOCKS[id].wet) return LEVEL[get(x, y, z)] === 0 && (kind === 'kelp' && below === ID.kelp || !BLOCKS[below].soft && !BLOCKS[below].plant)
  if (kind === 'deadbush') return below === ID.sand
  if (kind === 'cactus') return below === ID.sand || below === ID.cactus
  if (kind === 'sugarcane') return below === ID.sugarcane || DRY.includes(below) && FACING.some(side => LEVEL[get(x + SIDES[side].n[0], y - 1, z + SIDES[side].n[2])] >= 0)
  return !BLOCKS[below].soft && !BLOCKS[below].plant
}
/** The cells a thing would fill, [[x, y, z, id], ...], or null if it cannot stand there. target: what we look at, aim: which way we look, free(x, y, z): nobody stands there. */
export function plan(get, item, target, aim, free) {
  let id = ITEMS[item].block, { x, y, z, face } = target
  const solid = (x, y, z) => { const b = BLOCKS[get(x, y, z)]; return !b.soft && !b.plant }
  if (item === 'slab' && target.id === ID.slab && face[1] > 0) return free(x, y + 0.5, z) ? [[x, y, z, ID.planks]] : null   // two make a whole one
  if (!OPEN.has(target.id)) { x += face[0]; y += face[1]; z += face[2] }
  if (!inside(x, y, z) || y >= H - 1 || !OPEN.has(get(x, y, z)) || id === get(x, y, z)) return null
  const b = BLOCKS[id], toUs = FACING.indexOf(Math.abs(aim.x) > Math.abs(aim.z) ? (aim.x > 0 ? 1 : 0) : aim.z > 0 ? 5 : 4), along = toUs < 2   // along: we look along x
  if (stands(id) && !rooted(get, id, x, y, z)) return null
  if (item === 'ladder' || item === 'vine') { const i = FACING.findIndex(s => SIDES[s].n.every((v, n) => v === face[n])); if (i < 0 || !solid(target.x, target.y, target.z)) return null; id += i }
  if (LAYS.includes(item)) id += item === 'bed' ? toUs ^ 1 : toUs
  if (item === 'log' && !face[1]) id = face[0] ? ID.logx : ID.logz
  if (item === 'gate' && along) id = ID.gatex
  if (item === 'sign' && along) id = ID.signx
  const cells = [[x, y, z, id]]
  if (item === 'door') { if (!OPEN.has(get(x, y + 1, z)) || y >= H - 2 || !solid(x, y - 1, z)) return null; cells.push([x, y + 1, z, id - ID.doora + ID.doorb]) }
  if (item === 'bed') {
    const [i, , k] = SIDES[FACING[toUs ^ 1]].n
    if (!inside(x + i, y, z + k) || !OPEN.has(get(x + i, y, z + k)) || !solid(x, y - 1, z) || !solid(x + i, y - 1, z + k) || !free(x + i, y, z + k)) return null
    cells.push([x + i, y, z + k, id - ID.beda + ID.bedb])
  }
  return b.soft || free(x, y, z) ? cells : null
}
const hangs = ([x, y, z]) => z === SIGN.z - 1 && x >= SIGN.x && x < SIGN.x + SIGN.w && y >= floor(SIGN.y) && y < SIGN.y + SIGN.h

/** The cells inside a frame of obsidian around x, y, z, as [x, y, z, id], or null. 2 to 21 wide, 3 to 21 high, corners do not matter. */
export function portal(get, x, y, z) {
  const inner = id => id === ID.air || id === ID.fire
  for (const [i, k, id] of [[1, 0, ID.portalx], [0, 1, ID.portalz]]) {
    let low = y, a = x, c = z, wide = 0, high = 0
    while (y - low < 21 && inner(get(a, low - 1, c))) low--
    for (let n = 0; n < 21 && inner(get(a - i, low, c - k)); n++) { a -= i; c -= k }
    while (wide < 22 && inner(get(a + i * wide, low, c + k * wide))) wide++
    while (high < 22 && inner(get(a, low + high, c))) high++
    if (wide < 2 || wide > 21 || high < 3 || high > 21) continue
    const cells = []
    let whole = true
    for (let w = -1; w <= wide; w++) for (let h = -1; h <= high; h++) {
      const edgeW = w < 0 || w === wide, edgeH = h < 0 || h === high, c0 = [a + i * w, low + h, c + k * w], is = get(...c0)
      if (edgeW && edgeH) continue
      if (edgeW || edgeH) whole &&= is === ID.obsidian; else { whole &&= inner(is); cells.push([...c0, id]) }
    }
    if (whole) return cells
  }
  return null
}

/** game: { world, drops, mobs, sky, sfx, players, write(key, by) }. by: the player who does it. */
const KEEPS = /Chest|Bed[AB]|Spawner|Portal|Door|Enchanter|Sign|Memory|Furnace|Lit|Table|Shell|Scaffold/   // no blow of a lord breaks these
export function createGround(game) {
  const { world } = game, chests = new Map(), ovens = new Map(), crops = new Map(), due = new Map(), fires = new Map(), fuses = new Map(), signs = new Map(), key = (x, y, z) => at(x, y, z), mid = (x, y, z) => new THREE.Vector3(x + 0.5, y + 0.3, z + 0.5)
  const solid = (x, y, z) => { const b = BLOCKS[world.get(x, y, z)]; return !b.soft && !b.plant }
  const grow = (c, slow = 18) => crops.set(key(...c), { c, left: slow * (1 + Math.random() * 1.4) })
  const set = cells => {
    const hung = world.sign.visible
    world.set(cells)
    if (hung && !world.sign.visible) game.drops.item({ id: 'map', n: 1 }, new THREE.Vector3(SIGN.x + SIGN.w / 2, SIGN.y + 1, SIGN.z + 0.4), new THREE.Vector3(0, 2, 1.5))   // the wall gave way: the map is ours
  }
  /** As set, and the golem knows whom to swear at. */
  const blame = (who, cells) => { world.culprit = who || ''; set(cells); world.culprit = '' }
  const io = {
    get: (x, y, z) => { const id = world.get(x, y, z); return BLOCKS[id].plant && world.built(x, y, z) ? ID.stone : id }, set,   // it washes no lights away that belong here
    washed(x, y, z, id, lava) { if (!lava) for (const s of loot(id, null)) game.drops.item(s, mid(x, y, z)) },
    hiss: (x, y, z) => game.sfx('fizz', 0.7, mid(x, y, z), game.eye),
  }, runs = [createWater(io), createLava(io)]
  const DAY = 864e5, later = () => game.clock() + (game.rules.loot + Math.random()) * DAY
  const stock = (slots, x, y, z) => { for (const [id, least, most, often, up] of LOOT[lootAt(x, y, z)]) { const i = floor(Math.random() * 27); if (Math.random() < often && !slots[i]) slots[i] = { id, n: least + floor(Math.random() * (most - least + 1)), ...(up ? { up: charmsOf(id, up) } : {}) } } }   // up: enchanted
  /** The slots of a chest. In one that was always here somebody finds something, once: whoever comes again finds what others left. Three to four days after that there is something for the next one who was never there. What people keep in it stays, and one that is a good part full gets nothing. */
  function chestAt(x, y, z, p) {
    const k = key(x, y, z)
    if (!chests.has(k)) { chests.set(k, Array(27).fill(null)); due.set(k, 0) }
    const slots = chests.get(k)
    if (p && game.clock() >= due.get(k) && !p.looted.has(k) && slots.filter(Boolean).length < 7) { stock(slots, x, y, z); due.set(k, later()); p.looted.add(k) }
    return slots
  }
  function ovenAt(x, y, z) { const k = key(x, y, z); if (!ovens.has(k)) ovens.set(k, { ...newFurnace(), c: [x, y, z] }); return ovens.get(k) }
  const around = (x, y, z) => SIDES.map(({ n }) => [x + n[0], y + n[1], z + n[2]])
  const fuel = c => inside(...c) && BURNS.test(kindOf(world.get(...c)))
  /** Sets fire to an empty cell, if there is something for it to stand on or eat. */
  function kindle(x, y, z, who = '', age = 0) {
    if (!inside(x, y, z) || world.get(x, y, z) && kindOf(world.get(x, y, z)) !== 'weed' || !solid(x, y - 1, z) && !around(x, y, z).some(fuel)) return false
    set([[x, y, z, ID.fire]])
    fires.set(key(x, y, z), { c: [x, y, z], left: 3 + Math.random() * 4, who, age })
    return true
  }
  const light = (c, left = 4, who = '') => { if (!fuses.has(key(...c))) { fuses.set(key(...c), { c, left, who }); game.sfx('fuse', 1, mid(...c), game.eye) } }
  /** Takes blocks away. stack: what we hold, or null for a blast, which leaves only some of it behind. who: the name of whoever did it. */
  function dig(cells, stack, blast = false, by = null, who = by?.name) {
    const gone = new Map(), queue = [...cells]
    while (queue.length) {
      const [x, y, z] = queue.pop(), id = world.get(x, y, z), k = key(x, y, z)
      if (!inside(x, y, z) || gone.has(k) || !RULES[id] || game.mobs?.finale?.firm(x, y, z)) continue
      gone.set(k, [x, y, z, id])
      if (stands(world.get(x, y + 1, z)) || /^door[ac]$/.test(kindOf(world.get(x, y + 1, z)))) queue.push([x, y + 1, z])   // what stood on it
      if (/^door/.test(kindOf(id))) queue.push([x, y + (/[ac]$/.test(kindOf(id)) ? 1 : -1), z])   // its other half
      if (id === ID.obsidian || id === ID.fakeobsidian || id === ID.portalx || id === ID.portalz) for (const c of around(x, y, z)) { const n = world.get(...c); if (n === ID.portalx && c[2] === z || n === ID.portalz && c[0] === x) queue.push(c) }   // a portal goes with its frame
      if (kindOf(id) === 'tallgrassb') queue.push([x, y - 1, z])
      if (/^bed/.test(kindOf(id))) { const [i, , j] = SIDES[BLOCKS[id].face].n, way = kindOf(id) === 'beda' ? 1 : -1; if (/^bed/.test(kindOf(world.get(x + i * way, y, z + j * way)))) queue.push([x + i * way, y, z + j * way]) }
      for (const side of FACING) { const [i, , j] = SIDES[side].n, l = world.get(x + i, y, z + j); if (/^(ladder|vine)$/.test(kindOf(l)) && BLOCKS[l].face === side) queue.push([x + i, y, z + j]) }   // what hung on it
    }
    if (!gone.size) return
    const edits = [], first = gone.values().next().value, free = by?.life.god && !blast || blast === 'bare'   // nothing falls out when all is free
    for (const [k, [x, y, z, id]] of gone) {
      edits.push([x, y, z, BLOCKS[id].wet || id === ID.ice && !free && !blast && world.get(x, y - 1, z) ? ID.water : ID.air])   // ice melts where it breaks
      if (id === ID.shellbox) { const box = chests.get(k) || []; if (!free || box.some(Boolean)) game.drops.item({ id: 'shellbox', n: 1, in: box.map(s => s && { ...s }) }, mid(x, y, z)); box.fill(null) }   // whole, whatever breaks it; who has it open sees it empty
      else if (!free && (!blast || Math.random() < 0.35)) for (const s of loot(id, blast ? { id: 'iron_pickaxe', n: 1 } : stack)) game.drops.item(s, mid(x, y, z))
      const xp = RULES[id].xp
      if (xp && !blast && !free && loot(id, stack).length) game.drops.xp(xp[0] + floor(Math.random() * (xp[1] - xp[0] + 1)), mid(x, y, z))
      for (const store of [kindOf(id) === 'chest' && chestAt(x, y, z, by), ovens.get(k)?.slots]) for (const s of store || []) if (s) game.drops.item(s, mid(x, y, z))
      if (kindOf(id) === 'chest' && world.built(x, y, z)) chests.set(k, Array(27).fill(null)); else chests.delete(k)   // the golem brings the chest back, not what was in it
      ovens.delete(k); crops.delete(k); fires.delete(k); fuses.delete(k); signs.delete(k)
    }
    if (!blast) { world.burst(first[0], first[1], first[2], first[3], 26); game.sfx.block(first[3], 0.8, 'break', mid(...first)) }
    blame(who, edits)
  }

  /** A sapling becomes a tree, if there is room for it. */
  function sprout(x, y, z) {
    const trunk = 4 + floor(Math.random() * 3), room = (i, j, k) => { const kind = kindOf(world.get(i, j, k)); return inside(i, j, k) && (!world.get(i, j, k) || kind === 'leaves' || kind === 'vine' || BLOCKS[world.get(i, j, k)].plant) }
    for (let j = 1; j <= trunk; j++) if (!room(x, y + j, z)) return false
    set(tree(x, y, z, trunk).filter(([i, j, k, id]) => room(i, j, k) && (id === ID.log || !world.get(i, j, k))))
    crops.delete(key(x, y, z))
    return true
  }
  /** A dry sponge drinks the water around it: 65 cells, seven steps far. */
  function soak(x, y, z) {
    const queue = [[x, y, z, 0]], seen = new Set([key(x, y, z)]), drunk = []
    for (let n = 0; n < queue.length && drunk.length < 65; n++) for (const c of around(...queue[n])) {
      if (queue[n][3] > 6 || !inside(...c) || seen.has(key(...c)) || LEVEL[world.get(...c)] < 0) continue
      seen.add(key(...c)); drunk.push([...c, ID.air]); queue.push([...c, queue[n][3] + 1])
    }
    if (drunk.length) { set([[x, y, z, ID.wetsponge], ...drunk]); game.sfx('fill', 0.7, mid(x, y, z), game.eye) }
  }
  /** Cactus and sugar cane near us grow by themselves, to three high. */
  function creep(dt) {
    for (let n = Math.floor(dt * 500 + Math.random()); n--;) {
      const { x: a, y: b, z: c } = game.players[floor(Math.random() * game.players.length)].me.pos, x = floor(a + (Math.random() - 0.5) * 60), y = floor(b + (Math.random() - 0.5) * 24), z = floor(c + (Math.random() - 0.5) * 60), id = inside(x, y, z) && world.get(x, y, z)
      if (id !== ID.cactus && id !== ID.sugarcane || y >= H - 2 || world.get(x, y + 1, z) || world.get(x, y - 2, z) === id && world.get(x, y - 1, z) === id) continue
      if (id === ID.cactus && FACING.some(side => solid(x + SIDES[side].n[0], y + 1, z + SIDES[side].n[2]))) continue
      set([[x, y + 1, z, id]])
    }
  }

  return {
    dig, signs, key, chests, ovens, crops, due,
    /** Bone meal on what we look at: crops and saplings grow, grass brings flowers. */
    nourish({ x, y, z, id }) {
      const kind = nameOf(id), k = key(x, y, z)
      if (id === ID.sapling) { if (Math.random() < 0.45) sprout(x, y, z) }
      else if (RIPE.test(kind)) { set([[x, y, z, id + 1]]); if (!crops.has(k)) grow([x, y, z]) }
      else if (id === ID.grass) {
        const cells = []
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const h of [y + 1, y, y - 1]) if (Math.random() < 0.4 && inside(x + i, h + 1, z + j) && world.get(x + i, h, z + j) === ID.grass && !world.get(x + i, h + 1, z + j)) { const r = Math.random(); cells.push([x + i, h + 1, z + j, r < 0.8 ? ID.weed : r < 0.9 ? ID.poppy : ID.dandelion]); break }
        if (!cells.length) return false
        set(cells)
      } else return false
      world.burst(x, y + 0.6, z, 0, 10, () => [0.35, 0.9, 0.3])
      return true
    },
    wake: cells => runs.forEach(r => r.wake(cells)),
    /** Something burst. Stone holds a little better. */
    blast(cells, who) {
      for (const c of cells) if (world.get(...c) === ID.tnt) light(c, 0.4 + Math.random() * 0.5, who)
      if (game.rules.blasts) dig(cells.filter(([x, y, z]) => RULES[world.get(x, y, z)] && world.get(x, y, z) !== ID.tnt && Math.random() > RULES[world.get(x, y, z)].hard / 14), null, true, null, who)
    },
    /** What a lord breaks: nothing is left of it, for the golems bring it back. too: also what people put there, only: nothing but that. Never where something is kept, nor beside water or lava, which would run in, nor deeper than three blocks. */
    scar(cells, who, too = false, only = false) {
      if (!game.rules.blasts || game.wounds() > 900) return
      const mine = [], theirs = []
      for (const c of cells) {
        const [x, y, z] = c, id = world.get(x, y, z); if (!id || !inside(x, y, z) || !RULES[id] || KEEPS.test(BLOCKS[id].name) || ovens.has(key(x, y, z)) || chests.has(key(x, y, z))) continue
        if (!world.first(x, y, z)) { if (too) theirs.push(c); continue }
        if (only || id === ID.obsidian || mainland(x, z)) continue
        const above = world.get(x, y + 1, z), deep = world.plain(x, y + 2, z)   // two deep at most: one must be able to climb out
        if (above && !world.first(x, y + 1, z) || world.plain(x, y + 1, z) && deep && !world.get(x, y + 2, z) && !BLOCKS[deep].soft && !BLOCKS[deep].plant || around(x, y, z).some(o => LEVEL[world.get(...o)] >= 0 || HEAT[world.get(...o)] >= 0)) continue
        mine.push(c)
      }
      if (theirs.length) dig(theirs, null, true, null, who)
      if (mine.length) { world.wound = true; dig(mine, null, 'bare', null, who); world.wound = false }
    },
    /** Puts a block down, see plan. Returns whether it did. */
    build(item, target, aim, free, by, stack) {
      const cells = plan(world.get, item, target, aim, free)
      if (!cells) return false
      const [x, y, z, id] = cells[0]
      if (item === 'chest') { chests.set(key(x, y, z), Array(27).fill(null)); due.delete(key(x, y, z)) }
      if (item === 'shellbox') chests.set(key(x, y, z), Array.from({ length: 27 }, (_, i) => stack?.in?.[i] || null))
      if (item === 'furnace') ovens.set(key(x, y, z), { ...newFurnace(), c: [x, y, z] })
      set(cells)
      if (item === 'sapling') grow([x, y, z], 60)
      if (item === 'pumpkin') for (const [i, k] of [[1, 0], [0, 1]]) {   // a pumpkin on a T of four iron blocks: a golem
        const body = [[x, y - 1, z], [x, y - 2, z], [x + i, y - 1, z + k], [x - i, y - 1, z - k]]
        if (!body.every(c => world.get(...c) === ID.ironblock)) continue
        set([[x, y, z, ID.air], ...body.map(c => [...c, ID.air])])
        for (const c of body) world.burst(...c, ID.ironblock, 12)
        game.mobs.add('golem', x + 0.5, y - 2, z + 0.5, { made: true })
        break
      }
      if (item === 'sponge') soak(x, y, z)
      if (item === 'sign') game.write?.(key(x, y, z), by)
      game.sfx.block(id, 0.7, 'break', mid(x, y, z))
      return true
    },
    /** What opens at a block: ['chest', slots], or null. */
    opens({ x, y, z, id }, p) {
      const kind = kindOf(id)
      return kind === 'table' ? ['table'] : kind === 'chest' ? ['chest', chestAt(x, y, z, p)] : kind === 'shellbox' ? ['shell', chests.get(key(x, y, z)) || chests.set(key(x, y, z), Array(27).fill(null)).get(key(x, y, z))] : kind === 'furnace' || kind === 'lit' ? ['furnace', ovenAt(x, y, z)] : null
    },
    /** Opens or shuts a door. Returns whether it was one. */
    swing({ x, y, z, id }) {
      const kind = kindOf(id), other = { gate: ID.gateopen, gateopen: ID.gate, gatex: ID.gateopenx, gateopenx: ID.gatex, trapdoor: id - ID.trapdoor + ID.trapdooropen, trapdooropen: id - ID.trapdooropen + ID.trapdoor }[kind]
      if (other) { set([[x, y, z, other]]); game.sfx(BLOCKS[other].soft || kind === 'trapdoor' ? 'open' : 'close', 0.8, mid(x, y, z), game.eye); return true }
      if (!/^door/.test(kind)) return false
      const shut = /[ab]$/.test(kind), by = (ID.doorc - ID.doora) * (shut ? 1 : -1), low = /[ac]$/.test(kind) ? y : y - 1
      set([low, low + 1].filter(h => /^door/.test(kindOf(world.get(x, h, z)))).map(h => [x, h, z, world.get(x, h, z) + by]))
      game.sfx(shut ? 'open' : 'close', 0.8, mid(x, y, z), game.eye)
      return true
    },
    /** Flint and steel on what we look at. */
    ignite({ x, y, z, id, face }, who) {
      if (id === ID.tnt) { light([x, y, z], 4, who); return true }
      const gate = portal(world.get, x + face[0], y + face[1], z + face[2])
      if (gate) { set(gate); return true }
      return kindle(x + face[0], y + face[1], z + face[2], who)
    },
    /** Empties a bucket. what: a source of water or lava. */
    pour(what, { x, y, z, id, face }, who) {
      if (!OPEN.has(id)) { x += face[0]; y += face[1]; z += face[2] }
      if (!inside(x, y, z) || y >= H - 1 || !OPEN.has(world.get(x, y, z)) && !BLOCKS[world.get(x, y, z)].plant) return false
      dropPlant(x, y, z, who)
      blame(who, [[x, y, z, what]])
      return true
    },
    /** Fills one from a source. */
    scoop(x, y, z, who) { blame(who, [[x, y, z, ID.air]]) },
    /** Whether what was opened is still there. */
    stands: data => [...chests.values(), ...ovens.values()].includes(data),
    till({ x, y, z, id }) { if (id !== ID.grass && id !== ID.dirt || world.get(x, y + 1, z) && !BLOCKS[world.get(x, y + 1, z)].plant) return false; dropPlant(x, y + 1, z); set([[x, y, z, ID.farmland]]); game.sfx.block(ID.dirt, 0.7, 'break', mid(x, y, z)); return true },
    sow(crop, { x, y, z, id }) { if (id !== ID.farmland || world.get(x, y + 1, z)) return false; set([[x, y + 1, z, crop]]); grow([x, y + 1, z]); game.sfx.block(ID.weed, 0.5, 'dig', mid(x, y, z)); return true },
    /** Hangs the map back on its wall, if there is one again. */
    hang({ x, y, z, face }) {
      if (world.sign.visible || face[2] !== 1 || !hangs([x, y, z])) return false
      for (let i = SIGN.x; i < SIGN.x + SIGN.w; i++) for (let j = floor(SIGN.y); j < SIGN.y + SIGN.h; j++) if (!solid(i, j, SIGN.z - 1)) return false
      world.hang()
      game.sfx('stuck', 0.8, mid(x, y, z))
      return true
    },
    update(dt) {
      for (const r of runs) r.update(dt)
      creep(dt)
      for (const [k, f] of fires) {
        const [x, y, z] = f.c
        if (world.get(x, y, z) !== ID.fire) { fires.delete(k); continue }
        if ((f.left -= dt * (game.sky.rain > 0.5 ? 4 : 1)) > 0) continue
        const eats = around(x, y, z).filter(fuel), c = eats[floor(Math.random() * eats.length)]
        if (c && Math.random() < 0.6) {
          if (world.get(...c) === ID.tnt) light(c, 4, f.who); else dig([c], null, true, null, f.who || 'a fire')
          if (game.rules.fire && fires.size < FIRES && f.age < 9) for (const n of around(...c)) if (Math.random() < 0.3) kindle(...n, f.who, f.age + 1)   // it goes nine steps far, or the woods would burn for ever
        }
        if (c && Math.random() < 0.5) f.left = 2 + Math.random() * 3; else { fires.delete(k); set([[x, y, z, ID.air]]) }
      }
      for (const [k, f] of fuses) {
        const [x, y, z] = f.c
        if (world.get(x, y, z) !== ID.tnt) { fuses.delete(k); continue }
        if (Math.random() < dt * 14) world.burst(x, y + 0.7, z, 0, 2, () => Math.random() < 0.5 ? [1, 0.8, 0.3] : [0.6, 0.6, 0.6])
        if ((f.left -= dt) > 0) continue
        fuses.delete(k)
        world.set([[x, y, z, ID.air]])
        game.mobs.explode(new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5), 4, 'TNT', true, f.who || 'TNT')
      }
      for (const [k, o] of ovens) {
        const lit = smelt(o, dt), id = world.get(...o.c), is = kindOf(id) === 'lit'
        if (lit !== is) world.set([[...o.c, id + (lit ? ID.lit - ID.furnace : ID.furnace - ID.lit)]])
        if (lit && Math.random() < dt * 1.5) game.sfx('furnace', 1, mid(...o.c), game.eye)
      }
      for (const [k, crop] of crops) {
        const [x, y, z] = crop.c, id = world.get(x, y, z), young = id === ID.sapling
        if (!young && !RIPE.test(nameOf(id))) { crops.delete(k); continue }
        if (Math.max(world.land.lamp[k], world.land.sky[k] - game.sky.dark) < 9) continue   // too dark to grow
        let near = 1
        if (crop.left < 1) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (LEVEL[world.get(x + i, y - 1, z + j)] >= 0) near = 2   // water near by: twice as fast
        if ((crop.left -= dt) > 0) continue
        if (young) { if (!sprout(x, y, z)) crop.left = 30; continue }
        world.set([[x, y, z, id + 1]])
        crop.left = (18 + Math.random() * 25) / near
      }
    },
  }
  function dropPlant(x, y, z, who) { if (BLOCKS[world.get(x, y, z)].plant) dig([[x, y, z]], null, false, null, who) }
}
