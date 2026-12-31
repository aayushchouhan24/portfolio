// The world as it really is, with everybody in it. Runs on the server, and in the page when no server answers. Players only send wishes; what happens is decided here.
import * as THREE from 'three'
import { BLOCKS, H, HEAT, ID, LEVEL, ORES, ROAM, SIDES, W, at, built, generate, inside, markOf, offing, relight, scatter } from './land.js'
import { ACTS, LORDS, mightOf, reachOf } from './lords.js'
import { createGifts } from './gifts.js'
import { BACK, ITEMS, POWER, breakTime, mighty, offhand, stow, wear, winged, carried, wingsOnly, marked, partOf, PARTS } from './items.js'
import { PORTAL, SIGN, SPAWN } from './spot.js'
import { ONI, MAIN, SKY, mainland, updraft } from './island.js'
import { carry } from './before.js'
import { inTown } from './leafvillage.js'
import { MISSIONS, PEOPLE_BEATEN, SECRETS, TELLERS } from './tale.js'
import { FEATS } from './feats.js'
import { GATE, STOPS, course, bendOf, over, plunge, plungeOf, skyOver, stationAt, stationOf, stopAt } from './stations.js'
import { landing } from './landing.js'
import { blocked, burns, cellOf, sees, wet } from './body.js'
import { irons } from './looks.js'
import { createBag } from './bag.js'
import { createDrops } from './drops.js'
import { createDuels } from './duel.js'
import { createGround } from './ground.js'
import { createRepair } from './repair.js'
import { domeAt } from './dome.js'
import { track } from './track.js'
import { COMMANDS, OPERATOR, createCommands } from './commands.js'
import { createHands } from './hands.js'
import { createLife, obituary } from './life.js'
import { knock } from './knock.js'
import { best, charmsOf, levelOf } from './charms.js'
import { createMobs } from './mobs.js'
import { createSky, dayLeft } from './sky.js'

/** Which world this is. A kept one with another word is not taken over: say how it is moved in moved(). */
const STAMP = 'land.1', ISLANDS = 'isles.1', OLD = /^\d+\.4$/   // OLD: one island, made anew every 12 hours
/** A world kept earlier, in the numbers of today: what people built on the first island is still theirs. */
function moved(memory) {
  if (!memory || memory.epoch === STAMP) return memory
  if (memory.epoch === ISLANDS) return { ...memory, epoch: STAMP, moves: true }
  if (!OLD.test(memory.epoch)) return null
  const to = c => at(c % MAIN, floor(c / MAIN / MAIN), floor(c / MAIN) % MAIN), keys = list => (list || []).map(([c, ...is]) => [to(c), ...is])
  return { ...memory, epoch: STAMP, cells: Uint32Array.from(memory.cells, v => to(floor(v / 256)) * 256 + v % 256), ...Object.fromEntries(['chests', 'ovens', 'signs'].map(k => [k, keys(memory[k])])), broken: memory.broken && keys(memory.broken) }
}
/** What the admin page can set: [usual, least, most]. golem: seconds until the copper golem comes, ore: minutes until new ore grows, monsters: 0 none to 3 hard, crowd: how many of them around each player, heal and loot: days until ruins on the other islands stand again and chests hold something new, blasts, fire, fights and keep: 1 if explosions break blocks, fire spreads, players can hurt each other and the dead keep their bag. */
const RULES_OF = { golem: [600, 10, 86400], ore: [60, 1, 720], monsters: [2, 0, 3], crowd: [10, 2, 24], heal: [3, 1, 30], loot: [3, 1, 30], blasts: [1, 0, 1], fire: [1, 0, 1], fights: [1, 0, 1], keep: [0, 0, 1] }
const TIGHT = 2 ** 24   // cells from here on, 64 blocks up and higher, do not fit into 32 bits together with what is in them
const SPARED = 5   // seconds nothing can hurt somebody who just got the controls
const TALL = { stand: 1.8, sneak: 1.5, flat: 0.6, sit: 1.2, glide: 0.6 }, EYE = { stand: 1.62, sneak: 1.27, flat: 0.4, sit: 1.05, glide: 0.4 }, POSES = ['stand', 'sneak', 'flat', 'sit', 'glide'], SECOND = 40, SEEN = 72, AFAR = 400, BEASTS = new Set(Object.keys(LORDS).filter(n => LORDS[n].beast)), NIGHT = 3.2
const { PI, abs, floor, hypot, max, min } = Math, r2 = v => Math.round(v * 100) / 100, num = v => typeof v === 'number' && Number.isFinite(v), whole = Number.isInteger
const secret = () => [0, 0, 0].map(() => crypto.getRandomValues(new Uint32Array(1))[0] | 0)

const TALKERS = 7   // how many voices one hears at once: each is a line of its own from browser to browser
let made = null
/** The land as it was made. The same every time and nobody writes on it, so once is enough; a server does it before the first visitor comes. */
export const prepare = () => made ??= generate()
/**
 * options: { hard() -> 0..3, staff: { kick(p), ban(p) } for operators, lights() -> { sky, lamp } if somebody else works out the light, clock() -> ms, memory: a world kept earlier, rules: see RULES_OF }
 * on: { came(p): somebody stands in one of the worlds for the first time since they joined, died(p) }
 * What comes back: join, leave, hear, update, keep.
 */
export function createRealm({ on = {}, staff, lights, clock = Date.now, memory, rules: given, hard } = {}) {
  const rules = Object.fromEntries(Object.entries(RULES_OF).map(([k, [usual]]) => [k, usual])), oreTime = () => floor(clock() / rules.ore / 60e3)
  /** Takes over what is known and in range. Returns whether all of it was. */
  const obey = wish => Object.entries(wish || {}).map(([k, v]) => { const of = Object.hasOwn(RULES_OF, k) && RULES_OF[k], ok = of && Number.isInteger(v) && v >= of[1] && v <= of[2]; if (ok) rules[k] = v; return ok }).every(Boolean)
  obey(given); hard ??= () => rules.monsters
  memory = moved(memory)
  let hour = oreTime(), ores = new Map(), shown = new Set()
  const plain = prepare(), mark = markOf(plain)
  const blocks = plain.slice(), changed = new Set(), players = [], light = lights ? null : { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }, dirty = []
  let uid = 1
  const stone = c => plain[c]   // what a hidden ore looks like from outside
  const send = (type, ...what) => { for (const p of players) p.tell(type, ...what) }
  const near = (pos, far, f) => { for (const p of players) if (p !== game.quiet && p.me.pos.distanceTo(pos) < far) f(p) }

  const outside = offing(() => blocks)
  const world = {
    get: (x, y, z) => inside(x, y, z) ? blocks[at(x, y, z)] : outside(x, y, z),
    culprit: '',   // who is breaking something just now
    /** Part of what was built on the island: water washes none of it away. */
    built: (x, y, z) => inside(x, y, z) && !!built[at(x, y, z)],
    /** What was there at first, and whether it still is. */
    plain: (x, y, z) => inside(x, y, z) ? plain[at(x, y, z)] : 0, first: (x, y, z) => { const c = at(x, y, z); return inside(x, y, z) && (blocks[c] === plain[c] || ores.has(c)) },
    get land() { const l = light || lights(); return { blocks, sky: l.sky, lamp: l.lamp } },
    sign: { visible: true },
    hang() { world.sign.visible = true; send('hang', true) },
    burst(x, y, z, id, count, paint, wide) { near(t1.set(x, y, z), 40, p => p.tell('burst', r2(x), r2(y), r2(z), id, count, paint ? paint().map(r2) : 0, wide ?? 1)) },
    set(cells) {
      const news = []
      for (const [x, y, z, id] of cells) {
        const c = at(x, y, z)
        if (!inside(x, y, z) || blocks[c] === id) continue
        blocks[c] = id
        ores.delete(c); shown.delete(c)
        if (id === plain[c]) changed.delete(c); else changed.add(c)
        if (!world.scene) repair?.note(c, id)   // scene: the story moves the ground, and nobody mends that
        news.push(x, y, z, id)
      }
      if (!news.length) return
      for (let i = 0; i < news.length; i += 4) if (BLOCKS[news[i + 3]].see) for (const { n } of SIDES) {   // what comes to light
        const x = news[i] + n[0], y = news[i + 1] + n[1], z = news[i + 2] + n[2], c = at(x, y, z)
        if (inside(x, y, z) && ores.has(c) && !shown.has(c)) { shown.add(c); news.push(x, y, z, blocks[c]) }
      }
      if (light) for (let i = 0; i < news.length; i += 4) {
        const x = news[i], z = news[i + 2], box = dirty.find(d => x > d[0] - 9 && x < d[2] + 9 && z > d[1] - 9 && z < d[3] + 9)
        if (box) { box[0] = min(box[0], x); box[1] = min(box[1], z); box[2] = max(box[2], x); box[3] = max(box[3], z) } else dirty.push([x, z, x, z])
      }
      if (world.sign.visible && cells.some(([x, y, z]) => z === SIGN.z - 1 && x >= SIGN.x && x < SIGN.x + SIGN.w && y >= floor(SIGN.y) && y < SIGN.y + SIGN.h)) { world.sign.visible = false; send('unhang') }
      send('set', news)
      ground?.wake(cells)
    },
  }
  const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), mid = (x, y, z) => new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5)
  const sfx = (name, vol = 1, pos) => { if (pos) near(pos, reachOf(name) * 1.2, p => p.tell('sfx', name, r2(vol), r2(pos.x), r2(pos.y), r2(pos.z))) }
  sfx.block = (id, vol, how, pos) => { if (pos) near(pos, 24, p => p.tell('block', id, r2(vol), how, r2(pos.x), r2(pos.y), r2(pos.z))) }
  const NOBODY = { me: { pos: new THREE.Vector3(0, -999, 0) }, head: new THREE.Vector3(0, -999, 0), life: { dead: 'away' }, hand: () => null, trading: () => null, awake: false }
  const HUNG = ['gather', 'breath', 'dash', 'room', 'pull', 'cloak']   // these hang on a creature: the number of it comes first
  const game = {
    /** Something to see, see game/vfx.js. */
    fx(name, ...a) { const at = HUNG.includes(name) ? mobs.list.find(m => m.uid === a[0])?.pos : t2.set(a[0], a[1], a[2]); if (at) near(at, 64, p => p.tell('fx', name, ...a.map(v => typeof v === 'number' ? r2(v) : v))) },
    /** A Rasengan grows in the hand of a creature, as `spin` below does for a player. */
    spin(m, secs, big = 0) { near(m.pos, 64, p => p.tell('spin', m.uid, 1, r2(secs), big)) },
    world, sfx, players, clock, quiet: null, time: 0, hard, rules, uid: () => uid++,
    near(pos) { let best = NOBODY, far = Infinity; for (const p of players) { const d = p.me.pos.distanceToSquared(pos); if (d < far && !p.life.dead && p.awake) { best = p; far = d } } return best === NOBODY && players[0] || best },
    /** For finale.js: blocks that change with the story, those who walked with somebody and take their part in it now, and what one gets for all of it. */
    place(cells) { world.scene = true; world.set(cells); world.scene = false }, borrow(p) { p.called = []; for (const m of mobs.list) if (m.escort === p) m.pos.y = -9 }, release(p) { plays(p, ''); sends(p) }, parts: p => parts(p), plays: (p, who) => plays(p, who), leads: (p, legs) => takes(p, legs),
    win(m, all) { for (const p of all) if (players.includes(p) && !p.gone) { if (p.missions.oro !== 1) { p.life.gain(900); p.tell('line', 'You helped to bring Sasuke home', 1); continue }   // the story is still before them
      p.stats.slew_orochimaru = 1; p.life.gain(900); p.beat('orochimaru'); for (const id of ['cursemark', 'snakescroll']) if (!p.slots.some(s => s?.id === id) && !(id === 'cursemark' && p.known.has(id))) { const left = p.take({ id, n: 1 }); if (left) p.drop({ id, n: left }) } p.tell('line', 'You bear the curse mark now. Bring his scroll to Tsunade', 1); p.tell('seek', 'oro') } },
    blast: (cells, who) => ground.blast(cells, who), scar: (...a) => ground.scar(...a), wounds: () => repair.wounds.size, bequeath: (p, m) => bequeath(p, m),
    /** Whether something lies in a chest or a furnace. */
    holds: c => !!(ground.chests.get(c)?.some(Boolean) || ground.ovens.get(c)?.slots.some(Boolean)),
    write(k, p) { if (p) { p.signs = k; p.tell('write', k, '') } },
  }
  let ground = null, repair = null
  const gifts = game.gifts = createGifts({ players, given: (...a) => on.given?.(...a) })
  const sky = game.sky = createSky(null), drops = game.drops = createDrops(game), mobs = game.mobs = createMobs(game)
  ground = createGround(game)
  repair = createRepair(game, { plain, built, clock, wait: () => rules.golem * 1e3, heals: () => rules.heal * 864e5 })
  const hands = createHands(Object.assign(game, { ground }))

  // ---- ore: only what can be seen is ever told to anybody
  const open = c => { const x = c % W, z = floor(c / W) % W, y = floor(c / W / W); return SIDES.some(({ n }) => BLOCKS[world.get(x + n[0], y + n[1], z + n[2])].see) }
  const TOP = SKY.y + 8   // no ore above
  let layer = TOP, slow = 0   // growing: the next layer. All at once would hold up a small server for seconds
  /** New ore in new places, between two layers. Holes that people dug stay holes. */
  function grow(from = 1, to = TOP) {
    const here = c => c >= from * W * W && c < to * W * W, before = [...shown].filter(here), fresh = []
    for (const c of ores.keys()) if (here(c)) { blocks[c] = stone(c); ores.delete(c); shown.delete(c) }
    for (const [c, id] of scatter(plain, secret(), from, to)) if (blocks[c] === plain[c] && !built[c]) { ores.set(c, id); blocks[c] = id }
    for (const c of ores.keys()) if (here(c) && open(c)) { shown.add(c); fresh.push(c) }
    const news = []
    for (const c of new Set([...before, ...fresh])) news.push(c % W, floor(c / W / W), floor(c / W) % W, blocks[c] === ores.get(c) && !shown.has(c) ? stone(c) : blocks[c])
    if (players.length && news.length) send('set', news)
  }
  /** Everything that is not as it was made, for somebody who comes in: [how many cells on from the last one, id, ...]. What people build stays for good, so this only grows: it has to be short. */
  const difference = () => { const out = [], cells = Float64Array.from(new Set([...changed, ...shown])).sort(); let last = 0; for (const c of cells) { out.push(c - last, blocks[c]); last = c } return out }

  /** The first island as it was made, with everybody still on it. Only the admin page asks for this: by itself nothing is ever made anew, and the other islands never are. */
  function renew() {
    const back = [], main = c => mainland(c % W, floor(c / W) % W)
    for (const c of changed) if (main(c)) { blocks[c] = plain[c]; back.push(c % W, floor(c / W / W), floor(c / W) % W, plain[c]); changed.delete(c) }
    repair.clear()
    for (const list of [ground.chests, ground.ovens, ground.crops, ground.signs, ground.due]) for (const c of list.keys()) if (main(c)) list.delete(c)
    for (const p of players) p.alight()
    drops.clear(); const boats = mobs.list.filter(m => m.kind.boat && !mainland(m.pos.x, m.pos.z)); mobs.list.length = 0; mobs.list.push(...boats)
    world.sign.visible = true
    for (const p of players) if (p.box) p.shut()
    send('set', back); send('hang', true)
    grow(); settle()
    if (light) relight(light)
    for (const p of players) { keepsakes(p); if (blocked(world, p.me.pos, 0.3, 1.8)) place(p, SPAWN) }
  }
  function settle() {
    mobs.settle()
    for (const t of TELLERS) {
      const [x, z] = t.at
      let y = t.y || H - 2
      while (!t.y && y > 1 && (BLOCKS[world.get(floor(x), y - 1, floor(z))].soft || BLOCKS[world.get(floor(x), y - 1, floor(z))].see)) y--
      mobs.add('teller', x, y, z, { tale: t.id, called: t.name, skin: t.skin, home: [x, y, z] })
    }
  }

  // ---- what is kept while nobody runs the server
  /** Everything about the world, as plain data. */
  const keep = () => { const all = [...changed].filter(c => !ores.has(c) && !repair.poles.has(c)); return { epoch: STAMP, cells: Uint32Array.from(all.filter(c => c < TIGHT), c => c * 256 + blocks[c]), high: all.filter(c => c >= TIGHT).map(c => [c, blocks[c]]), chests: [...ground.chests], due: [...ground.due], ovens: [...ground.ovens], signs: [...ground.signs], broken: [...repair.broken].map(([c, [when, who]]) => [c, when, who]), wild: [...repair.wild], tidy: 3, boats: mobs.list.filter(m => m.kind.boat && m.pos.y > 0).map(m => [...m.pos.toArray(), m.yaw].map(r2)), time: sky.time, days: sky.days } }
  if (memory) {
    if (memory.moves) memory = carry(memory, blocks, plain, changed)
    // cactus and cane that grew before the land was changed would stand on water, in the air or in a street: from the ground up, whichever has lost its soil goes. Once, the town is cleared of them too
    const weeds = new Set([ID.cactus, ID.sugarcane]), rootless = (c, id) => weeds.has(id) && c >= W * W && (memory.tidy !== 3 && inTown(c % W, floor(c / W) % W) || !(id === ID.cactus ? [ID.sand, id] : [ID.sand, ID.grass, ID.dirt, id]).includes(blocks[c - W * W]))
    const kept = [...Array.from(memory.cells, v => [floor(v / 256), v % 256]), ...memory.high || []]; for (const [c, id] of kept) if (c < blocks.length && !weeds.has(id) && BLOCKS[id] && id !== ID.scaffold) blocks[c] = id
    for (const [c, id] of kept.sort((a, b) => a[0] - b[0])) { if (rootless(c, id)) continue; if (c < blocks.length && BLOCKS[id] && id !== ID.scaffold) { blocks[c] = id; changed.add(c); if (mainland(c % W, floor(c / W) % W) ? !memory.broken : !memory.wild) repair.note(c, id) } }
    for (const [c, when, who] of memory.broken || []) if (changed.has(c)) { repair.broken.set(c, [when, who]); if (!mainland(c % W, floor(c / W) % W)) repair.wounds.add(c) }
    for (const [c, when] of memory.wild || []) if (changed.has(c)) repair.wild.set(c, when)
    for (const k of ['chests', 'ovens', 'signs', 'due']) for (const [a, b] of memory[k] || []) ground[k].set(a, b)
    if (!memory.due) for (const c of ground.chests.keys()) if (/^Chest/.test(BLOCKS[plain[c]].name)) ground.due.set(c, clock() + 864e5)   // kept before chests filled again
    if (!(memory.tidy >= 2)) for (const c of changed) if (blocks[c] && mainland(c % W, floor(c / W) % W)) repair.note(c, blocks[c])   // kept before the stations, or the roads as well, were cleared of what others put there
    if (memory.tidy !== 3) for (const c of changed) if (!blocks[c] && !mainland(c % W, floor(c / W) % W)) repair.note(c, 0)   // holes dug in the old land that now gape in what was built there since
    sky.time = memory.time; sky.days = memory.days; world.sign.visible = repair.whole()
  }
  if (light) relight(light)
  grow(); settle()
  if (memory) for (const [x, y, z, yaw] of memory.boats || []) { let h = y; while (h < H && blocked(world, { x, y: h, z }, 0.6, 0.6)) h++; mobs.add('boat', x, h, z, { yaw }) }

  // ---- players
  const KEPT = ['guide', 'enderchest', 'map', 'elytra', 'rocket', 'stormwings', 'storm_chestplate', 'storm_curseplate', 'cursemark', 'snakescroll', 'tsunadeletter', ...Object.keys(ITEMS).filter(id => ITEMS[id].power)], KIT = [['wooden_sword', 1], ['wooden_pickaxe', 1], ['wooden_axe', 1], ['wooden_shovel', 1], ['bread', 16]]   // what one begins with, once
  /** Everybody has the book, the map and a chest of their own, always; an admin only the chest. In the bag lie the few things one begins with, once for everybody; the chest is empty. */
  function keepsakes(p) {
    const has = id => [...p.slots, p.bag.carried, ...p.bag.grid].some(s => s?.id === id)
    for (const i of [SECOND, POWER]) { const s = p.slots[i]; if (!s || ITEMS[s.id].mark || (i === POWER ? mighty(s.id) : offhand(s.id))) continue; p.slots[i] = null; const left = p.take(s); if (left) p.drop({ ...s, n: left }) }   // from when a fruit could be held, and the gourd was a power
    if (p.admin) p.slots.forEach((s, i) => { if (s?.id === 'guide' || s?.id === 'map') p.slots[i] = null })   // whoever runs the place knows it: both are in the menu too
    for (const [id, i] of [['enderchest', 7], ...(p.admin ? [] : [['guide', 8], ['map', 6]])]) if (!has(id)) { if (!p.slots[i]) p.slots[i] = { id, n: 1 }; else p.take({ id, n: 1 }) }
    if (!p.kit) { p.kit = true; for (const [id, n] of KIT) p.take({ id, n }) }
  }
  // enchanted as high as it goes, for creative mode has it only plain; the arrow is for Infinity
  const BEST = [...['netherite_sword', 'netherite_pickaxe', 'netherite_axe', 'netherite_shovel', 'netherite_hoe', 'netherite_helmet', 'storm_curseplate', 'netherite_leggings', 'netherite_boots', 'bow', 'shield', 'fishingrod', 'shears', 'arrow', 'cursemark', 'clonescroll'].map(id => [id, 1]), ['goldenapple', 64], ['goldenapple', 64]]
  const FORMER = new Set(['netherite_chestplate', 'elytra', 'rocket', 'goldencarrot', 'steak', 'enderpearl', 'firework', 'torch', 'potion_strength', 'potion_speed', 'potion_regeneration', 'potion_fireproof', 'netherite', 'diamond'])   // what else lay in it before
  /** An admin always finds a full box of the best there is in their ender chest, whatever became of the last one. */
  function stock(p) {
    if (!p.admin) return
    const names = new Set(BEST.map(([id]) => id)), held = s => s?.id === 'shellbox' ? (s.in || []).filter(Boolean) : null, ours = s => held(s)?.every(o => names.has(o.id)); if (p.ender.some(s => ours(s) && held(s).length === BEST.length)) return
    const last = s => held(s)?.length > 8 && held(s).every(o => names.has(o.id) || o.id === 'storm_chestplate')   // from before the curse was worked into the breastplate
    const old = s => last(s) || held(s)?.length === 27 && held(s).every(o => names.has(o.id) || FORMER.has(o.id)), used = p.ender.findIndex(s => ours(s) || old(s)), i = used >= 0 ? used : p.ender.indexOf(null)   // the one that was used is filled again, a full one of the former kind too; one with things of their own stays as it is
    if (i >= 0) p.ender[i] = { id: 'shellbox', n: 1, in: Array.from({ length: 27 }, (_, k) => BEST[k] ? stackOf({ id: BEST[k][0], n: BEST[k][1], up: best(BEST[k][0]) }) : null) }
  }
  /** Puts somebody somewhere. Until the page says it heard so, nothing it says about its place counts. */
  function place(p, pos, refused) {
    const [x, y, z] = Array.isArray(pos) ? pos : [pos.x, pos.y, pos.z]
    if (!refused) p.unseat?.()
    p.me.pos.set(x, y, z); p.pin = ++p.pins; p.soar = null
    if (!refused) { p.high = p.base = y; p.air = 0 }   // being sent back is no landing
    p.head.set(x, y + EYE.stand, z)
    p.tell('back', r2(x), y, r2(z), p.pin)
  }
  /** The gourd on their back: its sand steps between them and whatever hurts them, until it has taken as much as it can. It gathers again once they are left alone. Returns what still gets through. */
  const SAND = 40, INSIDE = /starved|drowned|poisoned|suffocated|out of the world/
  function shelter(p, n, why, from) {
    if (p.slots[BACK]?.id !== 'sandgourd' || p.life.god || INSIDE.test(why) || !(n > 0)) return n
    const { sand = SAND, at = -99 } = p.gourd || {}, has = min(SAND, sand + max(0, game.time - at - 4) * 5), took = min(has, n)
    if (sand > 0 && game.time - at < 0.5) return 0   // fire and lava ask sixty times a second: one blow at a time, as without it
    p.gourd = { sand: has - took, at: game.time }
    if (took > 0 && p.once('sandwall', 0.12)) { t2.copy(from || p.me.pos).sub(p.me.pos).setY(0); if (t2.lengthSq() > 0.01) t2.normalize(); else t2.set(0, 0, 0); const { x, z } = t2; game.fx('sandwall', p.me.pos.x, p.me.pos.y, p.me.pos.z, x, z, has > took ? 1 : 0, irons(p.name)); sfx('sandwall', 0.8, p.head) }
    if (took >= has && p.once('sandless', 6)) p.tell('line', 'The sand is spent. It gathers again when nothing hits you', 1)
    return n - took
  }
  /** Pays for what they have achieved, one thing a second. */
  function honour(p) {
    if (p.firm && (p.me.pos.x > W / 2 || p.me.pos.z > W / 2)) p.stats.far = 1
    const f = FEATS.find(f => !p.feats.has(f.id) && f.count(p) >= f.of)
    if (!f) { const late = FEATS.find(f => p.feats.has(f.id) && f.gift.some(([id]) => ITEMS[id].power && !p.known.has(id)))?.gift.find(([id]) => ITEMS[id].power); if (late) { p.known.add(late[0]); if (p.take({ id: late[0], n: 1 })) p.drop({ id: late[0], n: 1 }); p.sfx('level'); p.tell('say', `You got: ${ITEMS[late[0]].name}`) } return }   // who had won before there was such a thing gets it now
    p.feats.add(f.id); p.life.gain(10); p.sfx('level')
    for (const [id, n, up, wear] of f.gift) { const s = { id, n, ...(up ? { up: charmsOf(id, up) } : {}), ...(wear ? { wear } : {}) }, left = p.take(s); p.known.add(id); if (left) p.drop({ ...s, n: left }) }   // known: given is given, also when it falls to the ground because the bag is full
    p.tell('feat', f.id)
  }
  /** A lord with a power whom an operator called up has fallen near them: whoever never had it gets it. Who gave theirs away, or lost it, does not get another one. In his own place their feat pays it, once. */
  function bequeath(p, m) {
    const id = FEATS.find(f => f.id === m.name)?.gift.find(([id]) => ITEMS[id].power)?.[0]
    if (!id || p.known.has(id) || [...p.slots, ...p.ender, p.bag.carried].some(s => s?.id === id)) return
    p.known.add(id)
    if (p.take({ id, n: 1 })) p.drop({ id, n: 1 })
    p.sfx('level'); p.tell('say', `You got: ${ITEMS[id].name}`)
  }
  const slotsOf = list => Array.from({ length: POWER + 1 }, (_, i) => stackOf(list?.[i]))
  const stackOf = s => s && typeof s.id === 'string' && Object.hasOwn(ITEMS, s.id) && !ITEMS[s.id].part && s.n > 0 ? { id: s.id, n: min(ITEMS[s.id].max, floor(s.n)), ...(s.wear > 0 ? { wear: s.wear } : {}), ...(up => up && { up })(charmsOf(s.id, s.up)), ...(s.id === 'shellbox' && Array.isArray(s.in) ? { in: Array.from({ length: 27 }, (_, i) => s.in[i]?.id === 'shellbox' ? null : stackOf(s.in[i])) } : {}) } : null
  /** Where they wake up: beside their bed if it still stands. */
  function bedside(p) {
    const h = p.home
    if (h && /^Bed/.test(BLOCKS[world.get(...h)].name)) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]]) { const to = { x: h[0] + 0.5 + i, y: h[1] + (i || k ? 0 : 0.6), z: h[2] + 0.5 + k }; if (!blocked(world, to, 0.3, 1.8) && HEAT[cellOf(world, to)] < 0) return [to.x, to.y, to.z] }
    const top = [...SPAWN]
    while (blocked(world, { x: top[0], y: top[1], z: top[2] }, 0.3, 1.8) && top[1] < H) top[1]++
    return top
  }

  /** known: what was kept about them, or nothing. post(list of news): how to reach them. at: where their page has them standing already. key: the same whenever they come. op: whether they are an operator now. */
  function join(known, post, name, at, op = false, key = null, admin = false) {
    const slots = slotsOf(known?.slots), when = new Map()
    const p = {
      id: uid++, key, name, admin, bare: admin && !!known?.bare, hip: !!known?.hip, stock: () => stock(p), flown: 0, slots, post, news: [], told: new Map(), last: {}, known: new Set(known?.known || []), ender: slotsOf(known?.ender).slice(0, 27), kit: !!known?.kit, looted: new Set(known?.looted || []), seed: whole(known?.seed) ? known.seed : floor(Math.random() * 2 ** 31), missions: Object.fromEntries(Object.keys(MISSIONS).map(id => [id, [1, 2].includes(known?.missions?.[id]) ? known.missions[id] : 0])), beat: name => beaten(p, name), found: new Set(known?.found || []), feats: new Set(known?.feats || []), home: known?.home || null,
      stats: { time: 0, walked: 0, jumps: 0, mined: 0, placed: 0, crafted: 0, killed: 0, deaths: 0, charmed: 0, treasure: 0, gate: 0, far: 0, group: 0, ...known?.stats },
      me: { pos: new THREE.Vector3(), v: new THREE.Vector3(), half: 0.3, tall: 1.8, ground: true }, head: new THREE.Vector3(), aim: new THREE.Vector3(0, 0, -1), yaw: 0, pitch: 0, pose: 'stand', flags: 0, slot: 0,
      watching: false, group: '', far: false, groups: '', firm: true, falling: false, run: false, high: 0, base: 0, air: 0, legs: 1, movedAt: 0, knock: 0, flew: -9, blow: null, pins: 0, pin: 0, mine: null, early: 0, busy: null, struckAt: -9, seq: 0, box: null, signs: null, asleep: 0, calm: 99, safe: 0, fresh: true, menu: 0, came: false, fit: 5, bruised: -9, gone: false, trip: null, been: null, jump: null, soar: null, stood: 0, mates: new Map(), hulls: new Map(), duel: null, dare: null, voice: 0, ears: new Map(),
      /** Nothing can hurt them: they are on their way in and have no hands yet, or got them just now. fresh: until their page says that they have the controls, or they do something. */
      get spared() { return p.fresh || p.menu === 2 || !!p.soar || game.time < p.safe },
      get awake() { return !p.gone && !p.watching && !p.fresh && !p.soar && p.menu !== 2 && !(p.menu && p.calm > 8) },
      tell: (...e) => { p.news.push(e) }, sfx: (n, vol = 1) => p.tell('sfx', n, vol), hand: () => slots[p.slot], trading: () => p.bag.kind === 'trade' ? p.bag.box : null,
      /** Not more often than every `gap` seconds. */
      once(what, gap) { if (game.time - (when.get(what) ?? -99) < gap) return false; when.set(what, game.time); return true },
      take(s) { if (carried(s.id) && !slots[BACK]) { slots[BACK] = { ...s }; p.known.add(s.id); return 0 } if (mighty(s.id) && !slots[POWER]) { slots[POWER] = { ...s }; p.known.add(s.id); return 0 } const n = stow(slots, s, Array(36).keys()); if (n < s.n) p.known.add(s.id); return n },
      drop(s) { drops.item(s, t1.copy(p.head).setY(p.head.y - 0.35), p.aim.clone().multiplyScalar(6).add(new THREE.Vector3(0, 1.5, 0)), 1.6, key); sfx('swing', 1, p.head) },
      /** by: the player it came from. how: what the chat says was done to who dies of it. Returns whether it hurt. */
      struck(hit, who, from, push = 1, mob, by, how = 'slain') {
        if (p.spared || by && !rules.fights || (by ? p.gone : !p.awake)) return false   // a menu does not save anybody from another player
        if (p.life.dead) return false
        if (!by && game.time - (p.dodged ?? -9) < 0.42) { if (p.once('slip', 0.3)) { p.sfx('dodge'); p.tell('slip'); if (mob?.kind.lord) mob.daze = (mob.daze || 0) + mob.kind.hp * (mob.party || 1) * 0.03 } return false }
        const h = hard(); hit *= mightOf(mob) * (mob?.kind.lord ? 1.25 : 1)
        if (h < 2) hit = min(hit / 2 + 1, hit); else if (h > 2) hit *= 1.5
        t1.copy(from).sub(p.me.pos).setY(0).normalize()
        if (p.busy?.kind === 'shield' && slots[p.busy.i]?.id === 'shield' && t1.x * p.aim.x + t1.z * p.aim.z > 0) {
          sfx('shield', 1, p.head)
          if (wear(slots, p.busy.i, Math.ceil(hit))) p.sfx('broke')
          if (mob) mobs.hurt(mob, 0.01, t1.clone().negate(), 0.5)
          return false
        }
        p.blow = by && { by, hard: push > 1 }
        const hurt = p.life.hurt(hit, `was ${how} by ${who}`, from, by ? by !== p : how !== 'blown up' || /creeper/i.test(who)); if (by && by !== p) by.life.fights()   // our own powder is no fight
        p.blow = null
        if (!hurt) return false
        if (push > 1 && !by) p.tell('push', 0, 4, 0)
        if (mob || by && how === 'slain') {   // thorns
          let back = 0
          for (let i = 36; i < 40; i++) if (Math.random() < 0.15 * levelOf(slots[i], 'thorns')) back += 1 + floor(Math.random() * 4)
          if (back) mob ? mobs.hurt(mob, back, t1.clone().negate(), 0.3, mob.kind.lord ? p : null) : by.life.hurt(back, `was killed trying to hurt ${p.name}`)
        }
        if (by) flush(p)
        if (by && p.life.dead) by.stats.killed++
        return true
      },
      open(kind, box, where) { p.bag.open(kind, box); p.box = { kind, where }; p.tell('open', kind, look(p), where || 0) },
      shut() { p.bag.close(); p.box = null; p.tell('shut') },
      rest(t) { rest(p, t) },
      boat: null,
      /** Into a boat, if nobody sits in it. */
      board(m) {
        if (m.rider || p.boat || p.asleep) return false
        place(p, m.pos)
        p.boat = m; m.rider = p; p.busy = p.mine = null
        p.tell('ride', m.uid, r2(m.yaw))
        return true
      },
      /** The seat is empty again; where they stand is somebody else's business. */
      unseat() { if (!p.boat) return; p.boat.rider = null; p.boat.v.set(0, 0, 0); p.boat = null; p.tell('ride', 0, 0) },
      /** Out of the boat, onto land if there is some beside it. */
      alight() {
        const m = p.boat
        if (!m) return
        let best = null
        for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (const up of [0, 1, 2]) {
          const to = { x: floor(m.pos.x) + 0.5 + i, y: floor(m.pos.y) + up, z: floor(m.pos.z) + 0.5 + k }, far = hypot(to.x - m.pos.x, to.z - m.pos.z)
          if (far > 0.9 && far < (best?.far ?? 2.4) && !blocked(world, to, 0.3, 1.8) && blocked(world, { ...to, y: to.y - 0.1 }, 0.3, 0.1) && !burns(world, to, 0.1)) best = { ...to, far }
        }
        const top = [1, -1].map(i => ({ x: m.pos.x + Math.cos(m.yaw) * 1.2 * i, y: m.pos.y, z: m.pos.z - Math.sin(m.yaw) * 1.2 * i })).find(to => !blocked(world, to, 0.3, 1.8)) || { x: m.pos.x, y: m.pos.y + 0.6, z: m.pos.z }
        place(p, best || (blocked(world, top, 0.3, 1.8) ? m.pos.clone() : top))
      },
      /** They are an animal for so many seconds: everybody sees it. still: without running ahead. */
      become(what, secs, still = 0) { if (still && p.form?.what === what && p.form.till > game.time + secs) return; p.form = { what, till: game.time + secs }; for (const o of players) o.tell('form', p.id, what, secs, o === p ? 1 : 0, still) },
      /** How they stand while a power leaves them: the others near see it, their own page knows. */
      pose_(how) { if (how) near(p.head, 48, o => { if (o !== p) o.tell('wave', p.id, how) }) },
      /** A Rasengan grows in their hand for so many seconds; 0: it is gone. */
      spin(secs, big = 0) { near(p.me.pos, 64, o => o.tell('spin', o === p ? 0 : p.id, 0, secs, big)) },
      /** Where a pearl of theirs landed. book: true, or which sound instead. */
      warp(pos, book = false, carry = null) {   // carry: how their page shows the way there, see CARRY in shows.js
        if (!players.includes(p) || p.gone || p.asleep || p.life.dead || pos.x < 1 - ROAM || pos.z < 1 - ROAM || pos.x > W + ROAM - 1 || pos.z > W + ROAM - 1 || pos.y < 0) return
        for (const up of [0, -0.4, -0.9, -1.4, 0.5, 1]) for (const [i, k] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) {
          const to = { x: pos.x + i, y: pos.y + up, z: pos.z + k }
          if (blocked(world, to, 0.3, 1.8) || !sees(world, t1.set(to.x, to.y + 0.9, to.z), pos)) continue
          for (const at of [p.me.pos.clone(), pos.clone()]) { if (book === true) game.fx('blink', at.x, at.y, at.z); else if (!book) world.burst(at.x - 0.5, at.y + 0.5, at.z - 0.5, 0, 24, () => [0.2, 0.9, 0.7], 1.2); sfx(book === true ? 'blink' : book || 'warp', book && book !== true ? 0.5 : 1, at) }
          if (carry) { p.safe = max(p.safe, game.time + 1.6); p.tell('carry', ...carry) }
          place(p, to); if (!book) p.life.hurt(5, 'fell')
          return true
        }
        return false
      },
      remember(x, y, z) {
        const s = SECRETS.find(s => s.x === x && s.y === y && s.z === z)
        if (!s) return
        const first = !p.found.has(s.id)
        p.found.add(s.id)
        if (first) { p.life.gain(12); p.sfx('level'); world.burst(x, y + 0.6, z, 0, 20, () => [1, 0.8, 0.4]); if (p.found.size === SECRETS.length) { const n = p.take({ id: 'diamond', n: 12 }); if (n) p.drop({ id: 'diamond', n }); p.tell('line', 'You found every station! Half worn wings and 64 rockets are yours: jump, then jump again in the air. Use a rocket to fly faster', 1) } }
        p.tell('memory', s.id, first)
      },
    }
    p.life = createLife(slots, {
      hurt(from) {
        p.calm = 0
        if (p.asleep) rise(p)
        let v = 0
        if (p.blow) {   // from another player: who is struck and who sees it hear of it now, not with the next post
          v = knock(from, p.me.pos, p.blow.hard); p.knock = 1.2; p.tell('hurt', v); flush(p)
          near(p.head, 40, o => { if (o !== p && !o.gone) { o.tell('struck', p.id, v); flush(o) } })
          return
        }
        if (from) { t2.copy(p.me.pos).sub(from).setY(0).normalize(); v = [r2(t2.x * 7), 5, r2(t2.z * 7)]; p.knock = 1.2 }
        p.tell('hurt', v)
        near(p.head, 24, o => { if (o !== p) o.tell('sfx', 'hurt', 1, r2(p.head.x), r2(p.head.y), r2(p.head.z)) })
      },
      saves() { if (!marked(slots) || p.stats.day_mark === sky.days + 1) return false; p.stats.day_mark = sky.days + 1; p.safe = game.time + 3; game.fx('burst', p.me.pos.x, p.me.pos.y + 1, p.me.pos.z, 8, 4); sfx('boom', 0.6, p.me.pos); p.tell('line', `The curse mark kept you alive. It can do so again in 1 Minecraft day (${dayLeft(sky)})`, 1); p.tell('say', 'The curse mark kept you alive'); return true }, die(cause) {
        if (p.show) { p.me.pos.set(...p.show.back); p.show = null; p.watching = p.life.god = false }   // who only watched a fight dies where they stood, not in there
        p.unseat(); p.stats.deaths++; p.bag.close(); p.box = null; p.busy = p.mine = null
        const spot = p.me.pos.clone().setY(p.me.pos.y + 0.6), xp = min(100, p.life.level * 7 + min(6, p.life.xp)), { level, xp: rest } = p.life; let saved = 0   // what they wear, have in the other hand, on the back and as their power stays on them
        if (!rules.keep) slots.forEach((s, i) => { if (s && i < 36 && ITEMS[s.id].power?.eaten) { const n = stow(p.ender, s, p.ender.keys()); slots[i] = n ? { ...s, n } : null; if (!n) saved++ } })   // the great fruits lie safe in their ender chest, but for the one that is eaten; if there is no room they stay in the bag
        if (saved) p.tell('line', `${saved > 1 ? `Your ${saved} fruits are` : 'Your fruit is'} in your ender chest`, 1)
        if (!rules.keep) slots.forEach((s, i) => { if (s && i < 36 && !KEPT.includes(s.id)) { drops.item(s, spot, new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 2, (Math.random() - 0.5) * 6), 1.5); slots[i] = null } })
        if (rules.keep) p.spoils = [level, rest]; else drops.xp(xp, spot)
        p.tell('die', cause)
        if (p.once('obituary', 3)) send('line', obituary(p.name, cause))   // nobody fills the chat with /kill
        on.died?.(p)
      },
      broke: () => p.sfx('broke'), level: () => p.sfx('level'),
    })
    const { hurt } = p.life; p.life.hurt = (n, why, from, foe) => { if (p.spared || p.life.dead || !(n = shelter(p, n, why, from))) return false; return hurt(n, why, from, foe) }   // not by monsters, nor a fall, fire or water
    if (known?.life) { const l = known.life; for (const [k, top] of [['hp', 20], ['food', 20], ['sat', 20], ['xp', 1e6], ['level', 1000]]) if (num(l[k])) p.life[k] = max(k === 'hp' ? 1 : 0, min(top, l[k])) }
    p.bag = createBag(p); gifts.follow(p)
    keepsakes(p)
    players.push(p); sends(p)
    const spot = at && at.length === 3 && at.every(num) && !blocked(world, { x: at[0], y: at[1], z: at[2] }, 0.3, 1.8) ? at : at ? bedside({ ...p, home: null }) : known?.pos && (known.epoch === STAMP || known.epoch === ISLANDS && mainland(known.pos[0], known.pos[2]) || OLD.test(known.epoch)) && known.pos.every(num) && !blocked(world, { x: known.pos[0], y: known.pos[1], z: known.pos[2] }, 0.3, 1.8) ? known.pos : bedside(p), facing = spot === known?.pos && known.look?.length === 2 && known.look.every(num) ? known.look : null
    if (facing) [p.yaw, p.pitch] = facing
    p.tell('hello', { id: p.id, name, land: mark, cells: difference(), signs: [...ground.signs], sign: world.sign.visible, found: [...p.found], feats: [...p.feats], missions: p.missions, look: facing, admin: p.admin, bare: p.bare, hip: p.hip })
    p.life.god = known?.life?.god === true || op && known?.life?.god === 'op'   // as they left; an operator's own creative mode ends with the role, even if they lost it while away
    p.watching = p.life.god && (known.life.watching === true || op && known.life.watching === 'op')
    role(p, op)
    place(p, spot)
    if (at) { p.news.at(-1).push(1); p.legs = 1.5 }   // they walked on while they waited for us
    return p
  }
  /** They left us in another world, so that is where they are: the same body, not a new one at the gate. trip: as it was kept. Only for pages that can take them there. */
  function resume(p, trip) {
    if (!Array.isArray(trip) || trip.length !== 2 || !whole(trip[0]) || trip[0] !== 1000 && !(trip[0] >= 2000 && trip[0] < 3000) || !Array.isArray(trip[1]) || trip[1].length !== 4 || !trip[1].every(v => num(v) && abs(v) < 2000)) return
    p.gate = p.me.pos.toArray(); p.gone = true; p.been = trip; p.tell('resume', trip)
  }
  function leave(p) {
    const i = players.indexOf(p)
    if (i < 0) return
    p.unseat(); p.bag.close()
    players.splice(i, 1)
  }
  /** What is kept about somebody. Things on their way between two slots are put back first. life.god: false, 'op' for an operator in creative mode, true for somebody an operator put there. life.watching: the same for spectators, who have god as well. */
  const profile = p => { const loose = [p.bag.carried, ...p.bag.grid, p.bag.kind === 'enchant' && p.bag.box.slots[0]].filter(Boolean), slots = p.slots.map((s, i) => i === POWER && partOf(p.slots) ? p.stash : s).map(s => s && { ...s }); for (const s of loose) stow(slots, s, Array(36).keys()); return { name: p.name, slots, bare: p.bare, hip: p.hip, ender: p.ender, kit: p.kit, known: [...p.known], looted: [...p.looted], seed: p.seed, found: [...p.found], feats: [...p.feats], missions: p.missions, home: p.home, stats: p.stats, life: { hp: p.life.dead ? 20 : p.life.hp, food: p.life.dead ? 20 : p.life.food, sat: p.life.sat, xp: p.life.xp, level: p.life.level, god: !p.show && p.life.god && (p.op ? 'op' : true), watching: !p.show && p.watching && (p.op ? 'op' : true) }, pos: p.life.dead ? null : p.show ? p.show.back : p.gone ? p.gate : p.jump?.to || p.soar?.to || p.me.pos.toArray(), look: [p.yaw, p.pitch], trip: p.gone ? p.been : null, epoch: STAMP } }

  // ---- beds: the night passes as soon as one of them sleeps
  function rest(p, { x, y, z }) {
    p.home = [x, y, z]
    if (sky.time < 0.52 || sky.time > 0.97) return p.tell('say', 'You can sleep only at night. You will wake up here from now on')
    if (mobs.list.some(m => m.kind.sees && !m.dying && m.pos.distanceTo(p.me.pos) < 9)) return p.tell('say', 'You cannot rest now, there are monsters near')
    p.asleep = 0.001
    p.tell('sleep', x, y, z, world.get(x, y, z))
  }
  function rise(p, morning = false) { if (!p.asleep) return; p.asleep = 0; p.tell('rise', morning); place(p, bedside(p)) }

  // ---- walking: the page moves its own player, and we check that legs could have done it
  const FLUID = (x, y, z) => cellOf(world, { x, y, z })
  function go(p, [x, y, z, yaw, pitch, pose, flags, course]) {
    if (![x, y, z, yaw, pitch].every(num) || !POSES[pose] || !whole(flags) || p.pin || p.life.dead || p.asleep || p.gone || p.soar || p.led || (pose === 3) !== !!p.boat || pose === 4 && !winged(p.slots)) return
    const { pos } = p.me, dt = min(2, game.now() - p.movedAt), beat = min(dt, 0.1), far = hypot(x - pos.x, z - pos.z), up = y - pos.y, god = p.life.god, tall = TALL[POSES[pose]], to = { x, y, z }, wings = pose === 4
    p.movedAt = game.now()
    if (wings && !god && (p.flown += dt) > 1) { const s = p.slots[37]; p.flown = 0; if (s?.id === 'elytra' && p.slots[BACK]?.id !== 'stormwings' && Math.random() < 1 / (1 + levelOf(s, 'unbreaking'))) s.wear = (s.wear || 0) + 1 }
    if (far > 0.05) arrived(p)
    p.run = !!(flags & 1) && p.life.food > 6
    const pace = p.boat ? 9 : wings ? 45 : (god ? 24 : p.run ? 7.8 : 5.4) * max(0.2, 1 + 0.2 * p.life.has('speed') - 0.15 * p.life.has('slowness')) + (p.knock > 0 ? 9 : 0)
    p.legs = min(max(1.5, p.legs), p.legs + dt) - far / pace   // seconds of walking they have saved up: a late message may bring a longer step
    if (p.watching) { if (p.legs < -0.35 || x < -ROAM || z < -ROAM || x > W + ROAM || z > W + ROAM || y < 1 || y > H + 40) { p.legs = min(0.1, p.legs + far / pace); return place(p, pos.clone(), true) } }
    const cell = FLUID(x, y + 0.2, z), held = updraft(x, y, z) || BLOCKS[cell].climb || cell === ID.cobweb || wet(world, to, 0.02) || HEAT[cell] >= 0 || BLOCKS[FLUID(x, y + 0.01, z)].climb || BLOCKS[FLUID(x, y + 1, z)].climb
    const firm = blocked(world, { x, y: y - 0.12, z }, 0.3, 0.3)
    let bad = p.legs < -0.35 || y > H + 40 || !god && (x < -ROAM - 1 || z < -ROAM - 1 || x > W + ROAM + 1 || z > W + ROAM + 1)
    if (!p.watching && blocked(world, to, 0.27, tall - 0.1) && !blocked(world, pos, 0.27, 0.5)) bad = true
    for (let n = Math.ceil(hypot(far, up) / 0.2), i = 1; i < n && !bad && !p.watching; i++) bad = blocked(world, { x: pos.x + (x - pos.x) * i / n, y: pos.y + up * i / n + 0.62, z: pos.z + (z - pos.z) * i / n }, 0.04, 0.05) && !blocked(world, pos, 0.27, 0.5)   // straight through a wall
    if (!god && !firm && !held && !wings) {
      p.air += beat   // a page that stutters lives a tenth of a second a frame at most: its jump takes longer by our clock
      if (y > p.base + 1.45 + 0.6 * p.life.has('jumpboost') + (p.knock > 0 ? 3 : 0)) bad = true   // higher than a jump
      if (p.air > 1 && p.knock <= 0 && !p.life.has('slowfalling') && up > -2 * beat) bad = true   // hanging in the air
    }
    if (bad) {
      p.legs = min(0.1, p.legs + far / pace)
      if (p.air > 1) { let low = pos.y; while (low > 0 && !blocked(world, { x: pos.x, y: low - 0.12, z: pos.z }, 0.3, 0.3)) low -= 0.1; const fell = floor(p.high - low - 3); place(p, [pos.x, low, pos.z]); if (fell > 0) p.life.hurt(fell, 'fell'); return }   // down to the ground: nobody hangs in the air
      return place(p, pos.clone(), true)
    }
    if (firm || held || god || wings) { p.base = y; p.air = 0 }
    p.falling = up < -0.02
    if (p.firm && !firm && up > 0.05 && !held && !p.watching) { p.stats.jumps++; p.life.tired += p.run ? 0.2 : 0.05 }
    if (held || god || p.life.has('slowfalling') || wings && !firm && up > -10 * max(dt, 0.05)) p.high = y   // on wings only a dive ends in a hard landing
    else if (firm) { const fell = floor(p.high - y - 3 - p.life.has('jumpboost')); p.high = y; if (fell >= 1 && p.awake) p.life.hurt(fell, 'fell') } else p.high = max(p.high, y)
    p.firm = firm
    if (!p.watching) p.stats.walked += far
    if (p.run) p.life.tired += far * (wet(world, to, 0.4) ? 0.01 : 0.1)
    pos.set(x, y, z); p.me.tall = tall; p.pose = POSES[pose]; p.flags = flags & 7; p.rolled = pose === 4 ? flags >> 3 & 63 : 0; p.yaw = yaw % (Math.PI * 2); p.pitch = max(-1.56, min(1.56, pitch))
    if (p.boat) { p.boat.pos.set(x, y, z); if (num(course)) p.boat.yaw = course % (Math.PI * 2) }
    p.head.set(x, y + EYE[p.pose], z)
    p.aim.set(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch))
    if (p.knock > 0 && game.now() - p.flew > 0.025) { p.flew = game.now(); near(pos, 40, o => { if (o !== p && !o.gone && o.told.has(`p${p.id}`)) { o.tell('spot', p.id, r2(x), r2(y), r2(z)); flush(o) } }) }   // thrown back: everybody near sees every step of it at once
  }
  game.now = () => clock() / 1000

  /** survival, creative or spectator: only commands of operators come here. A spectator flies through walls, is seen by nobody and touches nothing. */
  function mode(p, to) {
    const god = to !== 'survival', was = p.watching
    p.watching = to === 'spectator'
    if (p.watching && !was) { rise(p); p.unseat(); if (p.box) p.shut(); p.busy = p.mine = p.line = null }
    if (p.life.god !== god) { p.life.god = god; p.high = p.base = p.me.pos.y; p.air = 0; if (god && !p.show) mobs.calm() }
    if (was && !p.watching && !p.gone && !p.life.dead) { const { x, y, z } = p.me.pos; let up = y; while (up < H + 30 && blocked(world, { x, y: up, z }, 0.3, 1.8)) up = floor(up) + 1; if (up !== y) place(p, [x, up, z]) }   // not left inside of a wall
  }

  /** They have the controls: from now on the seconds count in which nothing can hurt them. */
  function arrived(p) { if (p.fresh || p.menu === 2) p.safe = max(p.safe, game.time + SPARED); p.fresh = false; if (p.menu === 2) p.menu = 0; land(p) }
  /** The jump from the ship is over: they stand where it let them down. */
  function land(p) { if (!p.jump) return; const [x, y, z] = p.jump.to; p.jump = null; p.me.pos.set(x, y, z); p.head.set(x, y + EYE.stand, z); p.high = p.base = y; p.air = 0; p.movedAt = game.now() }
  /** Says it now, not with the next post. */
  const flush = p => { if (p.news.length) { const news = p.news; p.news = []; p.post(news) } }
  const duels = createDuels({ players, now: () => game.time, send(p, ...m) { p.tell(...m); flush(p) }, news(text, place) { for (const q of players) if (q.trip?.[0] === place) q.tell('news', text) } })

  /** Now they are really here: no longer in the film, nor asked for their name. */
  const landed = p => { if (!p.came) { p.came = true; on.came?.(p) } }
  /** One wish of a player: [what, ...]. Strangers send these: nothing in here may be believed. */
  function hear(p, wish) {
    if (!Array.isArray(wish) || !players.includes(p)) return
    const [what, ...a] = wish, alive = !p.life.dead && !p.asleep && !p.gone
    if (what === 'go') { if (p.menu !== 2) landed(p); return go(p, a) }
    if (what === 'ok') { if (a[0] === p.pin) { p.pin = 0; p.movedAt = game.now() } return }
    if (what === 'menu') { if (!a[0]) arrived(p); else if (p.menu === 2 && a[0] !== 2) { p.fresh = true; land(p) } p.menu = a[0] === 2 ? 2 : +!!a[0]; if (p.menu !== 2) landed(p); return }   // the film is over but the mouse not caught yet: still no controls
    if (what === 'again') { if (p.life.dead) { p.life.revive(); if (p.spoils) { [p.life.level, p.life.xp] = p.spoils; p.spoils = null } p.life.fire = 0; p.gone = false; p.trip = p.been = p.jump = null; p.safe = game.time + SPARED; keepsakes(p); place(p, bedside(p)); p.tell('born'); mobs.calm(); for (const m of mobs.list) if (m.kind.sees && m.pos.distanceTo(p.me.pos) < 20 && !players.some(o => o !== p && o.me.pos.distanceTo(m.pos) < 30)) m.pos.y = -9 } return }
    if (what === 'rise') { if (p.asleep) rise(p); return }
    if (what === 'voice') { p.voice = a[0] === 1 || a[0] === 2 ? a[0] : 0; p.far = a[1] === 0; if (!p.voice) p.ears.clear(); return }
    if (what === 'group') {   // a party, 'group' on the wire: they talk to it wherever it is, fight lords with it, see muster in mobs.js, and still to who is near unless they do not want that; '' leaves it
      const name = typeof a[0] === 'string' ? a[0].trim().replace(/ +/g, ' ') : '', is = name && players.find(o => o !== p && o.group.toLowerCase() === name.toLowerCase())?.group || name, tell = (group, text) => { for (const o of players) if (group && o !== p && o.group === group) o.tell('line', text) }
      const no = text => p.tell('nogroup', text), pass = typeof a[1] === 'string' ? a[1].trim().slice(0, 32) : ''
      if (is === p.group) return
      if (name && !/^[A-Za-z0-9_ ]{2,16}$/.test(name)) return no('Two to sixteen letters or numbers')
      if (!p.once('group', 0.5)) return no('Not so fast')
      if (is && players.filter(o => o.group === is).length > TALKERS) return no('This party is full')
      if (is && players.some(o => o.group === is)) { if (locks.has(is) && locks.get(is) !== pass) return no(pass ? 'Wrong password' : 'This party needs a password') } else if (is && pass) locks.set(is, pass)   // whoever is first says whether there is one
      tell(p.group, `${p.name} left the party`); p.group = is; tell(is, `${p.name} joined the party`); voices(); return
    }
    if (what === 'rtc') {   // two who hear each other arrange their line. What they say to each other about it is theirs: we only see to it that nobody else is bothered
      const o = p.voice && typeof a[1] === 'string' && a[1].length <= 7000 && players.find(o => o.id === a[0])
      if (o && o.voice && p.ears.has(o.id) && o.ears.has(p.id)) o.tell('rtc', p.id, a[1])
      return
    }
    if (what === 'said') {   // a piece of their voice, for those near them whom no straight line reaches. It goes on at once
      if (p.voice === 1 && Array.isArray(a[0]) && a[0].length <= TALKERS && typeof a[1] === 'string' && a[1].length <= 700) for (const id of new Set(a[0])) { const o = p.ears.has(id) && players.find(o => o.id === id); if (o && o.ears.has(p.id)) o.post([['said', p.id, a[1]]]) }
      return
    }
    if (what === 'trip' && !p.gone && !p.pin && a[0] && p.menu === 2 && p.calm > 8 && alive) depart(p, true)   // their page is in another world and we missed that they left: nobody of them stays behind
    if (what === 'trip') {   // where they are behind the gate: [world: 0 between them, 1 white, 2 paper; room, x, y, z, turn, what they do]
      if (p.gone && [0, 1, 2].includes(a[0]) && a.length === 7 && a.every(num) && [a[1], a[6]].every(n => whole(n) && n >= 0 && n < 1000) && a.slice(2, 5).every(v => abs(v) < 2000)) {
        const place = a[0] && a[0] * 1000 + a[1]
        if (place !== (p.trip?.[0] ?? 0)) p.mates.clear()   // their page starts afresh there as well
        const was = p.trip
        if (place === 2000 && was?.[0] === 2000 && !stepped(p, was, a.slice(2, 5))) return   // nobody leaps from one end of the town to the other
        p.trip = place ? [place, a.slice(2, 6).map(r2), a[6]] : null; p.stood = game.time; if (place) { p.been = p.trip.slice(0, 2); landed(p); if (p.fresh) { p.fresh = false; p.safe = game.time + SPARED } }   // who comes back there tells it once they have the controls
        if (p.soar) { const { stop: [x, z] } = p.soar; if (place !== 2000 || hypot(a[2] - x, a[4] - z) < 1 && a[3] < 0.1) p.soar = null; else p.been = [2000, [x, 0, z, p.trip[1][3]]] }   // a line that breaks on the way: then they are where they were going
        if (place && !p.duel) duels.back(p)   // a fight may still wait for them
        const o = p.duel?.who.find(o => o !== p); duels.moved(p, was)
        if (o && p.trip) { const row = [p.id, p.name, ...p.trip[1], p.trip[2]]; o.mates.set(p.id, row.join()); o.tell('mates', place, [row], []); flush(o) }   // who fights them sees it at once
      }
      return
    }
    if (what === 'soar') return hop(p, a[0])
    if (what === 'dare') return p.soar || p.watching || players.some(o => o.id === a[0] && (o.soar || o.fresh)) ? undefined : duels.dare(p, players.find(o => o.id === a[0]))
    if (what === 'watch') return p.gone ? undefined : watch(p)
    if (what === 'strike') return duels.strike(p, a[0])
    if (what === 'aside') return duels.step(p, a[0])
    if (what === 'here') return duels.awake(p)
    if (what === 'yield') return duels.yield(p)
    if (what === 'blow') {   // a fight behind the gate: nobody dies there, the fifth blow throws one off one's feet
      const o = players.find(o => o.id === a[0] && o !== p && o.gone && o.trip), at = p.gone && p.trip
      if (!o || !at || o.fresh || game.time < o.safe || p.duel || o.duel || p.soar || o.soar || o.trip[0] !== at[0] || game.time - p.struckAt < 0.2 || hypot(at[1][0] - o.trip[1][0], at[1][1] - o.trip[1][1], at[1][2] - o.trip[1][2]) > 5) return
      p.struckAt = game.time; if (game.time - o.bruised > 6) o.fit = 5
      o.bruised = game.time; const hard = --o.fit <= 0; if (hard) o.fit = 5
      o.tell('blow', p.id, hard)
      if (hard) for (const q of players) if (q.trip?.[0] === at[0]) q.tell('news', `${o.name} was knocked out by ${p.name}`)
      return
    }
    if (what === 'back') { const to = dropAt(a); if (p.gone || to && p.calm > 8 && !p.life.dead && !p.asleep) {   // even when we missed that they left: the map may take them there too
      p.gone = false; p.trip = p.been = null; p.mates.clear(); p.safe = game.time + SPARED; place(p, to || p.gate); p.jump = to && { to, till: game.time + 20, end: game.time + 90, seen: false } } return }
    if (what === 'fall') {   // on the rim of the ship and down from it: it is they who fall, and everybody sees it. Only over the place where they may land, and nothing they do counts until they stand
      const d = p.jump, ship = a.splice(4)   // the ship they ride or just left: where it is and how it is turned
      if (d) d.till = min(game.time + 20, d.end)   // a slow machine takes longer over it
      if (d && p.menu === 2 && a.length === 4 && a.every(num) && hypot(a[0] - d.to[0], a[2] - d.to[2]) < AFAR && a[1] > d.to[1] - 1.5 && a[1] < d.to[1] + 160) { d.seen = true; p.me.pos.set(a[0], a[1], a[2]); p.head.set(a[0], a[1] + EYE.stand, a[2]); p.yaw = a[3] % (PI * 2); p.pitch = 0; p.pose = 'stand' }
      if (d) d.ship = ship.length === 7 && ship.every(num) && hypot(ship[0] - d.to[0], ship[2] - d.to[2]) < AFAR && abs(ship[1] - d.to[1]) < 200 && ship.slice(3).every(v => abs(v) <= 1.001) ? ship : null
      return
    }
    if (whole(a.at(-1)) && what !== 'mine' && what !== 'slot') p.seq = a.at(-1)   // which of their moves this is, so they know which answer fits
    if (!alive || p.soar && !['slot', 'chat', 'cmd', 'move', 'shut'].includes(what) && !(what === 'gate' && p.soar.way.into && game.time - p.soar.at > p.soar.way.long - 1)) return   // in flight one has no hands
    if (p.watching && !['slot', 'chat', 'cmd', 'gate'].includes(what)) return   // a spectator has no hands either
    if (what !== 'gate' && what !== 'slot') { arrived(p); landed(p) }   // whoever does something is here, whatever they say. Every page tells its slot as soon as it is let in, long before the film is over
    switch (what) {
      case 'slot': if (whole(a[0]) && a[0] >= 0 && a[0] < 9 && a[0] !== p.slot) { p.slot = a[0]; p.busy = p.mine = null; p.struckAt = game.time } break
      case 'swap': if (p.slots[p.slot] && !offhand(p.slots[p.slot].id)) break; [p.slots[p.slot], p.slots[SECOND]] = [p.slots[SECOND], p.slots[p.slot]]; p.busy = null; break
      case 'toss': hands.toss(p, !!a[0]); break
      case 'mine': if (a.length === 3 && a.every(whole)) hands.begin(p, a); break
      case 'dig': if (a.slice(0, 3).every(whole) && !hands.dig(p, a)) fix(p, a); break
      case 'use': if (p.once('use', 0.05)) { if (!hands.use(p, a[0], !!a[1], !!a[2]) && a[0]) fix(p, a[0]) } else if (a[0]) fix(p, a[0]); if (p.swung !== game.time) wave(p); break
      case 'power': hands.power(p, a[0] ? a[0] === 2 : undefined); break
      case 'other': hands.other(p, a[0] === 2, !!a[1]); break
      case 'touch': if (p.once('use', 0.05)) hands.touch(p, a[0]); break
      case 'alight': p.alight(); break
      case 'hit': wave(p); if (!hands.hit(p, a[0], a[1] === 'p') && a[1] === 'p') { p.tell('miss', a[0]); flush(p) } break   // their page shows a blow before we have said yes
      case 'wave': wave(p); break
      case 'dodge': if (p.awake && !p.life.dead && !p.boat && p.once('dodge', 0.6) && mobs.list.some(m => (m.kind.lord && !m.sleeps || m.kind.arts) && m.pos.distanceTo(p.me.pos) < 32)) { p.dodged = game.time; p.knock = max(p.knock, 0.4) } break
      case 'rematch': if (p.once('rematch', 1)) mobs.rematch(p); break
      case 'start': hands.start(p, a[0]); break
      case 'stop': hands.stop(p); break
      case 'hip': p.hip = !!a[0]; break   // the gourd small at the hip instead of on the back
      case 'bare': if (p.admin) p.bare = !!a[0]; break   // an admin shows themselves without what they wear; it protects them all the same
      case 'bag': if (!p.bag.kind) { p.bag.open('bag'); p.box = { kind: 'bag' } } break
      case 'shut': if (p.box) { if (['chest', 'ender', 'shell'].includes(p.box.kind)) sfx('shut', 1, p.head); p.bag.close(); p.box = null } break
      case 'move': if (Array.isArray(a[0])) a[0][0] === 'charm' ? hands.charm(p, a[0][1]) : p.bag.move(a[0]); break
      case 'write': { const k = p.signs, text = typeof a[0] === 'string' ? a[0].replace(/[^\p{L}\p{N}\p{P}\p{Zs}\p{S}]/gu, '').slice(0, 60).trim() : ''; p.signs = null; if (k !== null && /^Sign/.test(BLOCKS[blocks[k]].name)) { ground.signs.set(k, text); send('sign', k, text) } break }
      case 'cmd': if (typeof a[0] === 'string') for (const l of p.once('cmd', 0.3) ? run(p, a[0]) : ['Not so fast']) p.tell('line', l); break
      case 'chat': {   // to everybody, as plain letters
        const text = typeof a[0] === 'string' ? a[0].slice(0, 200).replace(/[^\p{L}\p{M}\p{N}\p{P}\p{Zs}\p{S}\u200d]/gu, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').trim() : ''
        if (!text) break
        if (p.once('chat', 1)) send('line', `<${p.name}> ${text}`); else p.tell('line', 'Not so fast')
        break
      }
      case 'mission': {   // yes or no to somebody who stands before them
        const M = Object.hasOwn(MISSIONS, a[0]) && MISSIONS[a[0]], by = M && mobs.list.find(m => m.tale === M.by)
        if (!by || by.pos.distanceTo(p.me.pos) > 9 || p.missions[a[0]] === 2 || !!a[1] === (p.missions[a[0]] === 1) && (a[0] !== 'oro' || a[1])) break   // a no to the last one counts as well: the ANBU waits for it
        if (a[0] === 'oro' && !PEOPLE_BEATEN.every(n => p.stats[`slew_${n}`])) break
        if (a[0] === 'oro' && !a[1]) p.stats.no_oro = 1
        p.missions[a[0]] = a[1] ? 1 : 0; p.cues = a[1] && a[0] === 'gaara' ? [{ who: 'naruto', what: 'join', after: 4 }, { who: 'kakashi', what: 'join' }, { who: 'naruto', what: 'way', after: 9 }] : []
        sends(p); p.tell('mission', p.missions); if (a[1]) p.tell('line', M.title, 1); if (a[1] && a[0] === 'oro') p.tell('line', 'Friends in your party can come along as Naruto, Sakura or Sai. They choose here, at Tsunade', 1)
        break
      }
      case 'part': {   // they go along to Orochimaru as Naruto, Sakura or Sai, or as themselves again
        const by = mobs.list.find(m => m.tale === 'leafhokage'), may = parts(p), who = PARTS.includes(a[0]) ? a[0] : ''
        if (!by || by.pos.distanceTo(p.me.pos) > 9 || p.life.dead || who && (!may || may.taken[who])) break
        plays(p, who); break
      }
      case 'hand': {   // the scroll for a letter, the letter for another scroll
        const swaps = { leafhokage: ['snakescroll', 'tsunadeletter'], leafjiraiya: ['tsunadeletter', 'clonescroll'] }, [need, gift] = Object.hasOwn(swaps, a[0]) ? swaps[a[0]] : [], by = need && mobs.list.find(m => m.tale === a[0]), i = need ? p.slots.findIndex(s => s?.id === need) : -1
        if (!by || i < 0 || by.pos.distanceTo(p.me.pos) > 9) break
        p.slots[i] = null; if (ITEMS[gift]) { const left = p.take({ id: gift, n: 1 }); if (left) p.drop({ id: gift, n: left }); p.sfx('level'); p.tell('say', `You got: ${ITEMS[gift].name}`); p.known.add(gift) } if (gift === 'tsunadeletter') p.tell('seek', 'letter')
        break
      }
      case 'visit': visit(p, a[0], a[1] === 1); break
      case 'gate': if (p.closed) { p.tell('say', 'No way out until the fight is over'); break } if (a[0] === 1 && p.calm > 8 || atGate(p.me.pos)) depart(p, a[0] === 1); break
    }
  }
  /** The others of their party. */
  const band = p => p.group ? players.filter(o => o !== p && o.group === p.group) : []
  const leads = o => o.missions.oro === 1 && !partOf(o.slots)
  /** Whom somebody can play, and why: a friend in their party goes after Orochimaru, and the fight has not begun. */
  function parts(p) { const lead = band(p).find(leads); return lead && !(mobs.finale?.run?.part > 0) ? { by: lead.name, mine: partOf(p.slots), taken: Object.fromEntries(band(p).filter(o => partOf(o.slots)).map(o => [partOf(o.slots), o.name])) } : null }
  /** They are one of the three now, or themselves again. Their own power lies aside for as long. */
  function plays(p, who) {
    const was = partOf(p.slots); if (was === who) return
    for (const c of mobs.shadows(p)) mobs.vanish(c); p.tell('clones', 0, 0)
    if (was) { p.slots[POWER] = p.stash || null; p.stash = null }
    if (who) { p.stash = p.slots[POWER]; p.slots[POWER] = { id: `part${who}`, n: 1 } }
    const { x, y, z } = p.me.pos, it = who && ITEMS[`part${who}`]; game.fx('burst', x, y + 1, z, 11, 2.4); sfx('whoosh', 1, p.me.pos)
    p.tell('say', who ? `You are ${it.name} now. R: ${it.power.short}, X: ${it.power.second.short}` : 'You are yourself again'); if (who) for (const o of band(p)) o.tell('line', `${p.name} comes along as ${it.name}`, 1)
  }
  /** Who walks with them now, and who is not at home for that. */
  function sends(p) { const on = Object.entries(MISSIONS).filter(([id]) => p.missions[id] === 1).map(([, M]) => M); p.called = on.flatMap(M => M.with).filter(n => !band(p).some(o => partOf(o.slots) === n)); if (p.sentFor && !p.missions.oro && !p.stats.no_oro) p.called.push('anbu'); p.absent = on.flatMap(M => M.gone || []); p.wants = on.map(M => M.steps.at(-1)[0]) }
  /** They have beaten somebody: a mission may end with it. */
  function beaten(p, name) {
    for (const [id, M] of Object.entries(MISSIONS)) if (p.missions[id] === 1 && M.steps.at(-1)[0] === name) {
      p.missions[id] = 2; for (const m of mobs.list) if (m.escort === p) m.leaves = 18   // seconds: they have something to say yet
      p.cues = id === 'oro' ? [] : M.with.length ? [{ who: 'naruto', what: 'done', after: 6 }, { who: 'kakashi', what: 'done' }] : [{ who: 'strawhat', what: 'done', after: 6, comes: true }]
      sends(p); p.tell('mission', p.missions); p.tell('line', `${M.title.replace('Mission: ', 'Mission done: ')}`, 1)
    }
  }
  /** Words that wait for a place: near Gaara, and on Onigashima. */
  function arrive(p) {
    const inRun = mobs.finale?.run?.players.includes(p); if (partOf(p.slots) && !inRun && !band(p).some(leads)) plays(p, '')
    if (p.missions.oro === 1 && !inRun) { const key = band(p).map(o => partOf(o.slots)).join(); if (key !== (p.cast ?? '')) { p.cast = key; sends(p) } }   // whom a friend plays does not walk with us as well
    if (mobs.list.some(m => m.side?.has(p) && !m.dying)) p.life.fights(3)
    if (!p.missions.oro && !p.sentFor && !p.stats.no_oro && p.me.ground && !p.cues?.length && PEOPLE_BEATEN.every(n => p.stats[`slew_${n}`])) { p.sentFor = true; sends(p); p.cues = [{ who: 'anbu', what: 'call', after: 3, comes: true }]; p.tell('seek', 'oro') }
    const { x, y, z } = p.me.pos, once = what => { if (p.said?.has(what)) return false; (p.said ??= new Set()).add(what); return true }
    if (p.missions.gaara === 1 && hypot(x - 232, z - 316) < 34 && once('gaara')) p.cues = [{ who: 'naruto', what: 'there', after: 0.5 }]
    if (p.missions.kaido === 1 && !p.stats.slew_blueoni && hypot(x - ONI.x, z - ONI.z) < ONI.r && y > ONI.y - 3 && once('kaido')) p.cues = [{ who: 'strawhat', what: 'meet', after: 1, comes: true }]
  }
  /** A fight with a lord is closed: whoever is in it stays until it is won or lost, however they try to get away, and nobody else comes in but their party. Who dies wakes up at home, and may come back. Their own page stops them at the dome; only who gets past it all the same is put back, to where they were a moment ago. */
  function fence(p, rings) {
    const { x, y, z } = p.me.pos, { show } = p; if (show && !p.watching) p.show = null
    const free = p.gone || p.life.dead || p.life.god || p.fresh || p.menu === 2 || p.jump || p.soar, seen = p.show && rings.find(r => r.x === show.x && r.z === show.z); if (p.show && !seen) return unwatch(p)
    const mine = !free && rings.find(r => r.side.has(p)), ring = seen || mine || !free && rings.find(r => !r.ours(p) && domeAt(r, x, y, z, 40) < 1) || null, how = seen ? 2 : mine ? 1 : 0, key = ring ? [ring.x, ring.z, ring.r, how].join() : ''
    if (key !== (p.ring || '')) { p.ring = key; p.held = p.stood = null; p.tell('ring', ...(ring ? [ring.x, ring.z, ring.r, ring.y, ring.h, r2(max(ring.low, ring.y - 22)), ring.hue, how] : [])); if (mine) p.tell('line', `The arena is closed: nobody gets out until ${ring.called} is beaten, or you are`, 1) }
    p.closed = !!(mine || seen); if (!ring || p.pin) return
    const inside = domeAt(ring, x, y, z, how ? 2.5 : -2.5) < 1 && (y > ring.low || how === 2)
    if (inside === !!how) { p.held = [x, y, z]; if (p.firm) p.stood = p.held } else if (p.held && (how || hypot(x - p.held[0], z - p.held[2]) < 9)) { place(p, y <= ring.low && p.stood || p.held); if (p.once('fence', 3)) p.tell('say', how ? 'No way out until the fight is over' : `${[...ring.side][0].name} is fighting ${ring.called} in there`) }   // who was inside already when it began may walk out
  }
  /** A film takes them along: both sides know the way, and what their page says about their place does not count until they are there. */
  function takes(p, legs) { legs = legs.map(([way, secs]) => [way.map(c => c.map(r2)), secs]); p.unseat(); if (p.box) p.shut(); p.busy = p.mine = null; p.led = { way: track(legs), from: game.time }; p.tell('led', legs) }
  function led(p) {
    const { way, from } = p.led, t = game.time - from; if (p.life.dead || p.gone) { p.led = null; return }
    const [x, y, z, yaw] = way.at(t); p.me.pos.set(x, y, z); p.head.set(x, y + EYE.stand, z); p.yaw = yaw; p.high = p.base = y; p.air = 0; p.pose = 'stand'; if (t >= way.long) { p.led = null; place(p, way.end) }
  }
  /** They stand before a dome that is closed for them and want to see the fight: they fly about in it as a spectator, whom nobody sees and nothing touches, until it is over or they have seen enough. Then they stand where they stood. */
  function watch(p) {
    if (p.show) return unwatch(p)
    const { x, y, z } = p.me.pos, ring = mobs.rings().find(r => !r.side.has(p) && domeAt(r, x, y, z, 14) < 1); if (!ring || !p.awake || p.life.dead || p.life.god || p.asleep || p.pin || p.boat || !p.once('watch', 1)) return
    p.show = { x: ring.x, z: ring.z, back: p.held || [x, y, z] }; mode(p, 'spectator'); const k = min(1, ring.r * 0.8 / hypot(x - ring.x, z - ring.z)); place(p, [ring.x + (x - ring.x) * k, min(ring.y + ring.h * 0.4, max(y + 3, ring.y)), ring.z + (z - ring.z) * k])
    p.tell('line', `You watch ${[...ring.side].map(o => o.name).join(', ')} against ${ring.called}. Nobody sees you`, 1)
  }
  function unwatch(p) { const { back } = p.show; p.show = null; mode(p, 'survival'); place(p, back) }
  /** From the station they stand at to another one, through the air: it is they who fly, everybody sees it, and nothing can hurt them on the way. From nowhere else, and to nowhere else; only to the gate one may fly from anywhere. through: not down before it, but right in, if there is a way. */
  function visit(p, i, through) {
    const no = text => p.tell('say', text), { pos } = p.me, from = stationAt(pos)
    if (p.pin || p.soar || !p.once('visit', 0.3)) return
    if (p.closed) return no('No way out until the fight is over')
    if (!whole(i) || i < 0 || i > GATE || from < 0 && i !== GATE) return no('You can only fly from one station to another')
    if (i === from && !(through && i === GATE)) return no('You are at this station')
    if (p.calm <= 8) return no('You were just hurt. Wait a moment, then fly')
    if (p.air || p.pose === 'glide' || p.boat) return no('Stand on the ground first, then fly')
    if (!skyOver(world.get, pos)) return no('There is a roof over you. Step out under the open sky')
    const spot = landing(world.get, stationOf(i))
    if (!spot) return no('That station is built over. There is no room to land')
    if (p.box) p.shut(); p.busy = p.mine = null
    const at = pos.toArray(), into = through && i === GATE && plungeOf(world.get, at)
    if (into) { p.soar = { to: spot.at, yaw: spot.yaw, at: game.time, way: plunge(at, ...into) }; p.tell('soar', at.map(r2), spot.at, into[0], r2(spot.yaw), 0, into[1]); return flush(p) }
    if (i === from) return no('You are at this station')
    const top = over(world.get, at, spot.at), bend = bendOf(world.get, at, spot.at, top)
    p.soar = { to: spot.at, yaw: spot.yaw, at: game.time, way: course(at, spot.at, top, bend) }
    p.tell('soar', at.map(r2), spot.at, top, r2(spot.yaw), bend); flush(p)
  }
  /** One more moment of a flight over the island. */
  function soar(p) {
    const { way, at, to, yaw } = p.soar, t = game.time - at
    if (t >= way.long + (way.into ? 2.5 : 0)) { p.pose = 'stand'; p.me.tall = TALL.stand; p.yaw = yaw; p.pitch = 0; p.safe = game.time + SPARED; place(p, to); return }   // into the gate: their page tells us when they are through, and if it never does they come down before it
    for (const [when, sound, loud] of [[way.up, 'swing', 1], [way.down, 'land', 0.7]]) if (t >= when && !(p.soar.told >= when)) { p.soar.told = when; sfx(sound, loud, p.head) }
    const [x, y, z] = way.at(t); p.me.pos.set(x, y, z); p.head.set(x, y + EYE.glide, z); p.high = p.base = y; p.air = 0; p.pose = way.low(t) ? 'sneak' : 'glide'; p.me.tall = TALL[p.pose]; p.yaw = way.facing(t, yaw); p.pitch = way.low(t) ? 0 : way.slope(t) * 1.4
  }
  /** The same on the streets of the drawn world. There their page moves them: we say whether they may, and what it tells us has to lie on the way. */
  function hop(p, i) {
    const no = text => p.tell('news', text), at = p.trip?.[1]
    if (!p.gone || !at || p.duel || p.soar || !p.once('visit', 0.3)) return
    const from = p.trip[0] === 2000 && at[1] < 0.3 ? stopAt(at[0], at[2]) : -1
    if (!STOPS[i] || from < 0) return no('You can only fly from one station to another')
    if (i === from) return no('You are at this station')
    if (game.time - p.bruised < 8) return no('You were just hit. Wait a moment, then fly')
    p.dare = null; p.soar = { from: [at[0], at[2]], stop: STOPS[i], till: game.time + 8 }
    p.tell('soar', i); flush(p)
  }
  /** Whether legs, or a flight we allowed, can have brought them from one point of the streets to another. Only for who was there before: whoever comes in or out of a room is where they say. */
  function stepped(p, was, [x, , z]) {
    if (p.soar?.stop) {
      const { from: [a, b], stop: [c, d] } = p.soar, far = hypot(c - a, d - b) ** 2, k = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / far))
      return hypot(x - a - (c - a) * k, z - b - (d - b) * k) < 3
    }
    return !!p.duel || hypot(x - was[1][0], z - was[1][2]) < 9 + 26 * (game.time - p.stood)
  }
  /** They leave the island, body and all. here: from where they stand, not through the gate. */
  function depart(p, here) { p.stats.gate++; p.gate = here && !p.air ? p.me.pos.toArray() : besideGate(p.me.pos.distanceTo(PORTAL) < 8 ? { ...p.me.pos, z: PORTAL.z + 4 } : p.me.pos); p.unseat(); if (p.soar) p.gate = p.soar.to; p.gone = true; p.been = p.jump = p.soar = null; p.busy = p.mine = null; if (p.box) p.shut(); p.tell('gate') }
  /** A gate is within a few steps: what we know of their place is a little old. */
  const atGate = ({ x, y, z }) => { for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) for (let k = -3; k <= 3; k++) { const id = FLUID(x + i, y + j + 0.3, z + k); if (id === ID.portalx || id === ID.portalz) return true } return false }
  /** Where the ship lets somebody down: any firm open ground near a place of the story, as their page asks. Or where they walk out of the gate. */
  const dropAt = a => {
    const [x, y, z] = a, to = { x, y, z }
    if (a.length !== 3 || !a.every(num) || !SECRETS.some(s => hypot(s.x - x, s.z - z) < 12 && abs(s.y - y) < 5) && !(hypot(PORTAL.x + 3 - x, PORTAL.z + 0.5 - z) < 7 && abs(PORTAL.y + 1 - y) < 2.5)) return null
    return !blocked(world, to, 0.3, 1.8) && blocked(world, { ...to, y: y - 0.2 }, 0.3, 0.2) ? a : null
  }
  /** Where somebody stands who comes back through a gate: beside it. */
  const besideGate = ({ x, y, z }) => { for (let r = 1; r < 5; r++) for (const [i, k] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const to = { x: floor(x) + 0.5 + i, y: floor(y + 0.1), z: floor(z) + 0.5 + k }; if (!blocked(world, to, 0.3, 1.8) && blocked(world, { ...to, y: to.y - 0.2 }, 0.3, 0.2) && r > 1 && !/^Portal/.test(BLOCKS[world.get(floor(to.x), to.y, floor(to.z))].name)) return [to.x, to.y, to.z] } return [...SPAWN] }
  /** Tells a page how the blocks around a refused wish really are. */
  function fix(p, t) {
    const news = []
    if (!Array.isArray(t) || !t.slice(0, 3).every(whole)) return
    for (let i = -1; i < 2; i++) for (let j = -1; j < 3; j++) for (let k = -1; k < 2; k++) { const x = t[0] + i, y = t[1] + j, z = t[2] + k, c = at(x, y, z); if (inside(x, y, z)) news.push(x, y, z, ores.has(c) && !shown.has(c) ? stone(c) : blocks[c]) }
    if (news.length) p.tell('set', news)
  }
  const wave = p => { p.swung = game.time; near(p.head, 40, o => { if (o !== p) o.tell('wave', p.id) }) }

  // ---- what everybody is told, ten times a second
  /** What stands open in front of somebody, as plain data. */
  const look = p => { const { kind, box } = p.bag; return kind === 'furnace' ? { slots: box.slots, burn: r2(box.burn), full: box.full, cook: r2(box.cook), xp: r2(box.xp) } : kind === 'trade' ? { job: box.job, id: box.uid, sold: box.sold || {}, done: p.stats[`with_${box.job}`] || 0 } : kind === 'enchant' ? { slots: box.slots, ...hands.table(p) } : box }
  const flag = (...on) => on.reduce((n, v, i) => n + (v ? 1 << i : 0), 0)
  function rows() {
    const out = []
    for (const p of players) if (!p.gone && !p.watching && (p.menu !== 2 || p.jump?.seen) && !p.life.dead) out.push([p.me.pos, ['p', p.id, p.name, r2(p.me.pos.x), r2(p.me.pos.y), r2(p.me.pos.z), r2(p.yaw), r2(p.pitch), POSES.indexOf(p.pose), flag(p.life.fire > 0, p.busy?.kind === 'shield', p.busy?.kind === 'bow', p.asleep, p.calm < 0.4, p.spared || p.life.god, ...[p.slot, SECOND, 36, 37, 38, 39].map(i => p.slots[i]?.up), [POWER, SECOND, p.slot].some(i => p.slots[i]?.id === 'grimoire'), p.slots[BACK]?.id === 'sandgourd', seen(p)[4]?.id === 'stormwings', p.hip) + (p.rolled || 0) * 65536 + p.life.curse * 4194304 + PARTS.indexOf(partOf(p.slots)) * 16777216, p.slots[p.slot]?.id || 0, p.slots[SECOND]?.id || 0, ...seen(p).slice(0, 4).map(s => s?.id || 0)], p])
    for (const m of mobs.list) out.push([m.pos, ['m', m.uid, m.name, m.skin || m.job || 0, r2(m.pos.x), r2(m.pos.y), r2(m.pos.z), r2(m.yaw), r2(m.look[0]), r2(m.look[1]), flag(m.baby > 0, m.bare > 0, m.fire > 0, m.dying, m.sore > 0, m.swing > 0.6, m.angry, m.ground, m.glide, m.cast, m.hid, m.sleeps) + 4096 * max(0, ACTS.indexOf(m.act?.move)), m.fuse ? r2(m.fuse) : 0, m.tale ? m.called : m.kind.ally ? `${m.says || ''}#${Math.ceil(m.hp / m.kind.hp * 20) * 5}` : m.says || 0, ...(m.hold || m.turned ? [m.hold || 0] : []), ...(m.turned ? [m.turned] : [])]])
    for (const o of drops.items) out.push([o.pos, ['i', o.uid, o.stack.id, o.stack.n, r2(o.pos.x), r2(o.pos.y), r2(o.pos.z), ...(o.stack.up ? [1] : [])]])
    for (const o of drops.orbs) out.push([o.pos, ['o', o.uid, o.n, r2(o.pos.x), r2(o.pos.y), r2(o.pos.z)]])
    for (const o of drops.arrows) out.push([o.pos, ['a', o.uid, r2(o.pos.x), r2(o.pos.y), r2(o.pos.z), r2(o.v.x), r2(o.v.y), r2(o.v.z), o.fire ? 1 + o.fire : +o.pearl, +!!o.stuck]])
    return out
  }
  /** Who hears whom: voice is 1 for who talks and 2 for who only listens. The nearest few in the same world, some steps before they can hear each other, so that the line stands by then. Who is connected stays so a little farther out.
   *  Who is in a group hears all of it, wherever they are, and who is near as well; far: only the group. */
  const locks = new Map()   // the passwords of the groups: only here, and only while somebody is in them
  function voices() {
    const all = players.filter(p => p.voice), where = p => p.gone ? p.trip?.[0] : 0, spot = p => p.gone ? p.trip[1] : [p.me.pos.x, p.me.pos.y, p.me.pos.z], pairs = []
    all.forEach((p, i) => { for (const o of all.slice(i + 1)) { if (p.voice !== 1 && o.voice !== 1) continue; if (p.group && p.group === o.group) { pairs.push([-1, p, o]); continue } if (p.group && p.far || o.group && o.far) continue; if (where(p) === undefined || where(p) !== where(o)) continue; const a = spot(p), b = spot(o), d = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < (p.ears.has(o.id) ? 40 : 34)) pairs.push([d, p, o]) } })
    const next = new Map(all.map(p => [p, new Map()]))
    for (const [, p, o] of pairs.sort((a, b) => a[0] - b[0])) if (next.get(p).size < TALKERS && next.get(o).size < TALKERS) { const more = p.group && p.group === o.group ? [1] : []; next.get(p).set(o.id, [o.name, ...more]); next.get(o).set(p.id, [p.name, ...more]) }
    for (const [p, ears] of next) { if (ears.size !== p.ears.size || [...ears].some(([id, who]) => String(p.ears.get(id)) !== String(who))) p.tell('near', [...ears].map(([id, [name, ...more]]) => [id, name, +(p.id < id), ...more])); p.ears = ears }
    const groups = new Map(); for (const p of players) if (p.group) groups.set(p.group, [...groups.get(p.group) || [], p.name])
    for (const name of locks.keys()) if (!groups.has(name)) locks.delete(name)
    for (const p of players) if (groups.get(p.group)?.length > 1) p.stats.group = 1
    const list = [...groups].map(([name, who]) => [name, who, +locks.has(name)]), text = JSON.stringify(list); for (const p of players) if (p.groups !== text + p.group) { if (p.groups || p.group || list.length) p.tell('groups', list, p.group); p.groups = text + p.group }
  }
  let posts = 0
  function post() {
    if (posts++ % 5 === 0) voices()
    for (const p of players) {   // the ships in the sky: seen from everywhere on the island
      for (const o of players) if (o !== p && !p.gone && o.jump?.ship && p.hulls.get(o.id) !== o.jump.ship) { p.hulls.set(o.id, o.jump.ship); p.tell('ship', o.id, o.jump.ship) }
      for (const id of p.hulls.keys()) if (p.gone || !players.some(o => o.id === id && o.jump?.ship)) { p.hulls.delete(id); p.tell('ship', id, 0) }
    }
    const all = rows().map(([pos, row, who]) => [pos, row, who, row[0] + row[1], row.join()])   // the same words for everybody who sees it
    for (const p of players) {
      if (!p.gone) {
        const there = new Set(), fresh = []
        for (const [pos, row, who, key, text] of all) {
          if (who === p || pos.distanceTo(p.me.pos) > (who?.jump || who?.soar || BEASTS.has(row[2]) ? AFAR : SEEN)) continue
          there.add(key)
          if (p.told.get(key) !== text) { p.told.set(key, text); fresh.push(row) }
        }
        const off = [...p.told.keys()].filter(k => !there.has(k))
        for (const k of off) p.told.delete(k)
        if (fresh.length || off.length) p.tell('now', fresh, off)
      } else {   // on the journey: who else is in the same place there
        const there = new Set(), fresh = []
        if (p.trip) for (const o of players) if (o !== p && o.trip && o.trip[0] === p.trip[0]) {
          const row = [o.id, o.name, ...o.trip[1], o.trip[2]], text = row.join()
          there.add(o.id)
          if (p.mates.get(o.id) !== text) { p.mates.set(o.id, text); fresh.push(row) }
        }
        const off = [...p.mates.keys()].filter(k => !there.has(k))
        for (const k of off) p.mates.delete(k)
        if (fresh.length || off.length) p.tell('mates', p.trip?.[0] ?? 0, fresh, off)
        // for the map of the drawn world: who is in its other rooms, or on its streets while we are in one
        if (!(p.trip?.[0] >= 2000)) p.last.town = ''
        else if (p.once('town', 1)) {
          const rows = players.filter(o => o !== p && o.trip?.[0] >= 2000 && o.trip[0] !== p.trip[0]).map(o => [o.id, o.name, o.trip[0] - 2000, Math.round(o.trip[1][0]), Math.round(o.trip[1][2])]), text = JSON.stringify(rows)
          if (p.last.town !== text) { p.last.town = text; p.tell('town', rows) }
        }
      }
      const l = p.life, own = {
        slots: p.slots, more: [p.bag.carried, p.bag.grid, p.box && look(p)], seq: p.seq,
        life: [r2(l.hp), l.food, r2(l.sat), Math.ceil(l.air * 2) / 2, Math.ceil(l.fire), l.xp, l.level, l.god, p.asleep ? 1 : 0, [...l.effects].map(([n, e]) => [n, Math.ceil(e.left), e.strength]), +p.watching, r2(l.wounds)],
        sky: [Math.round(sky.time * 200) / 200, sky.days, sky.raining], stats: p.once('stats', 2) ? p.stats : undefined, known: p.known.size, who: players.length,
        folk: p.once('folk', 1) ? players.filter(o => o !== p).map(o => { const where = o.gone ? 1 : o.watching || o.menu === 2 || o.life.dead ? 2 : 0; return [o.id, o.name, where, ...where ? [] : [Math.round(o.me.pos.x), Math.round(o.me.pos.z)]] }) : undefined,   // everybody, for the list and the maps
        crew: p.once('crew', 0.5) ? repair.crew.map(g => [Math.round(g.pos.x), Math.round(g.pos.z)]) : undefined,   // the copper golems at work
      }, you = {}
      let any = false
      for (const k in own) { if (own[k] === undefined) continue; const text = JSON.stringify(own[k]); if (p.last[k] !== text) { p.last[k] = text; you[k] = k === 'known' ? [...p.known] : own[k]; any = true } }
      if (any) p.tell('you', structuredClone(you))
      flush(p)
    }
  }

  const run = createCommands({ game, players, place, mode, send, staff })
  /** What others see them wear. */
  const seen = p => p.bare || partOf(p.slots) ? wingsOnly(p.slots) : [36, 37, 38, 39, BACK].map(i => p.slots[i])
  /** Makes somebody an operator, or no longer. Their page hears what they can type. */
  function role(p, op) {
    if (p.op && !op) mode(p, 'survival')
    p.op = op
    p.tell('commands', Object.entries({ ...COMMANDS, ...(op ? OPERATOR : {}) }).map(([n, [args]]) => [n, args]))
  }

  let beat = 0
  return {
    /** Changes some of the rules at once. Returns whether all of them were fine. */
    tune(wish) { const ok = obey(wish); hour = oreTime(); return ok },
    rules, repair, run, role, game, players, join, resume, leave, hear, profile, keep, renew, grow, post,
    update(dt) {
      dt = min(dt, 0.1)
      game.time += dt
      if (oreTime() !== hour) { hour = oreTime(); layer = 1; send('say', 'New ore has grown under the islands') }
      if (layer < TOP && ++slow % 5 === 0) { grow(layer, layer + 1); layer++ }
      if (!players.length) return
      sky.update(dt)
      duels.update(); const rings = mobs.rings(); for (const p of players) fence(p, rings)
      for (const p of players) {
        if (p.jump && game.time > p.jump.till) land(p)   // their page went silent on the way down
        p.early = max(0, p.early - dt * 0.05); p.knock -= dt; p.calm += dt
        if (p.awake && !p.life.dead) {
          const { pos } = p.me, h = cellOf(world, p.head), b = BLOCKS[h], top = world.land.sky[at(max(0, min(W - 1, floor(pos.x))), max(0, min(H - 1, floor(p.head.y))), max(0, min(W - 1, floor(pos.z))))] === 15
          p.stats.time += dt
          if (!hard()) p.life.food = min(20, p.life.food + dt)   // peaceful: nobody goes hungry
          p.life.update(dt, { head: wet(world, p.head) ? 'water' : !b.soft && !b.see ? 'solid' : '', lava: burns(world, pos, 0.2), fire: [ID.campfire, ID.fire].includes(cellOf(world, pos, 0.2)), water: wet(world, pos, 0.4) || sky.rain > 0.6 && top, deep: pos.y < -6 })
          { const { curse } = p.life, was = p.cursed; p.cursed = curse; if (curse > was && p.once('curse', 2)) { const { x, y, z } = pos; if (curse > 2) game.fx('possess', x, y, z); else game.fx('burst', x, y + 1, z, 8, 1 + curse); sfx(curse > 2 ? 'boom' : 'whoosh', 0.7, pos); p.tell('say', `Curse mark: stage ${curse}`) } }   // it spreads
          if ([[0.37, 0], [-0.37, 0], [0, 0.37], [0, -0.37], [0, 0]].some(([i, k]) => [-0.05, 0.6, 1.4].some(up => world.get(floor(pos.x + i), floor(pos.y + up), floor(pos.z + k)) === ID.cactus))) p.life.hurt(1, 'was pricked to death')
          if (p.pose === 'stand' && p.firm && world.get(floor(pos.x), floor(pos.y - 0.1), floor(pos.z)) === ID.magma) p.life.hurt(1, 'burned')   // on tiptoe it does nothing
        }
        if (p.box) { const w = p.box.where, t = p.bag.box; if (w && (hypot(w[0] - p.me.pos.x, w[1] - p.me.pos.y, w[2] - p.me.pos.z) > 8 || !world.get(...w)) || p.box.kind === 'trade' && (t.dying || !mobs.list.includes(t) || t.pos.distanceTo(p.me.pos) > 7) || ['chest', 'furnace', 'shell'].includes(p.box.kind) && !ground.stands(t)) p.shut() }
        if (p.asleep) p.asleep += dt
        if (p.awake && !p.life.dead && !p.gone && !p.soar && !p.jump && p.once('feats', 1)) { honour(p); arrive(p) }
        if (p.led) led(p)
        if (p.soar && !p.gone) soar(p); else if (p.soar && game.time > p.soar.till) p.soar = null
      }
      const down = players.filter(p => p.asleep && !p.gone && !p.life.dead)
      const sleeper = down.find(p => p.asleep > NIGHT)   // one is enough: whoever is awake sees the sun come up
      if (sleeper) { for (const p of players) if (!p.asleep) p.tell('say', `${sleeper.name} slept until morning`); sky.time = 0.015; sky.days++; if (sky.raining) sky.next = 0; mobs.calm(); for (const p of down) rise(p, true) }
      ground.update(dt)
      repair.update(dt)
      hands.update()
      mobs.update(dt)
      drops.update(dt)
      if (light && dirty.length && (beat += dt) > 0.25) { beat = 0; for (const [x0, z0, x1, z1] of dirty.splice(0, 6)) relight(light, max(0, x0 - 15), max(0, z0 - 15), min(W - 1, x1 + 15), min(W - 1, z1 + 15)) }
    },
  }
}
