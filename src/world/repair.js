// What gets broken on the island is put back, and what the lords break on the others. Ten minutes later copper golems come on foot: one for a small hole, more for a large one or for several places. Only they mend: nothing comes back while no golem is there to set it. They come on foot from where nobody looks, climb on scaffolding they bring along, set one block after the other against what stands, take the scaffolding down again, and swear at whoever did it. What is broken before their eyes they mend at once; whoever goes on after three warnings has them at his throat.
import { BLOCKS, H, HEAT, ID, LEVEL, ORES, W, at } from './land.js'
import { ITEMS } from './items.js'
import { SIGN } from './spot.js'
import { ROADS, follow, mainland } from './island.js'
import { GATE, stationOf } from './stations.js'
import { blocked, sees } from './body.js'

const { ceil, floor, hypot, max, min, random } = Math, REACH = 3.6, FAR = 18, ONCE = 500   // how far their arms go, how far where nobody can get any nearer, how many blocks they look at together
const CREW = 14, EACH = 30, MOST = 8, PLACE = 20   // golems at once, blocks for each of them, how many at most in one place, how far apart two places are
const ROUND = 45   // how far they go from where they are: all that is broken there they mend, however fresh it is
const GUARD = 20, SITE = 8, SWEEP = 2.5, GRUDGE = 600, RAGE = 60, WARNINGS = 3   // how near they have to be to see what somebody breaks, how near it has to be to what they work on for them to mind, seconds that count as one offence, that they remember it, and that they are after somebody
const PACE = 0.45, LOOK = 6000   // seconds from block to block; cells a way is looked for in
const OURS = 14, ROADSIDE = 4, WILD = /^(Wheat|Carrots|Potatoes|Beets|Stem|Vines|Farmland|Grass|Dirt|Weed|TallGrass|SnowLayer|Lit|Sapling|Poppy|Dandelion|Ice|Snow$)/   // how far around a station and from the middle of a road is ours; what comes and goes by itself
const CALM = 8e3   // ms after the last blow of a lord until they come
const ALONE = 48   // how far away everybody has to be before the other islands heal
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const xyz = c => [c % W, floor(c / W / W), floor(c / W) % W], any = list => list[floor(random() * list.length)]
const lost = id => !id || id === ID.fire || id === ID.scaffold || LEVEL[id] >= 0 || HEAT[id] >= 0, source = id => !LEVEL[id] || !HEAT[id]
const halves = id => /^(Door|Bed|Tallgrass)/i.test(BLOCKS[id].name), loose = id => BLOCKS[id].soft || BLOCKS[id].plant || BLOCKS[id].stands
const ITEM = BLOCKS.map(({ name }, id) => { const plain = name.toLowerCase().replace(/([abcd]?\d|open|x|z)+$/, ''); return id && (Object.keys(ITEMS).find(k => ITEMS[k].block === id) || { wall: 'planks', post: 'log' }[name.toLowerCase()] || ITEMS[plain]?.block && plain) || null })   // what a block is in the hand; one that is turned looks like one that is not
const CURSES = [
  who => `Curse you, ${who}! I had just swept here!`, who => `${who} broke this. Shame, shame, shame!`, who => `May your boots fill with sand, ${who}!`,
  who => `${who} breaks. I repair. Every single time!`, who => `May a creeper follow you home, ${who}!`, who => `I am made of copper, ${who}, not of patience!`,
  who => `${who}! May your bread always be stale!`, who => `Who does this? ${who} does this. Bah!`, who => `May every chest you open be empty, ${who}!`,
]
/** What he says about somebody: the name of a player, 'a creeper', or '' when nobody knows. */
export const curse = who => { const text = any(CURSES)(!who ? 'you vandal' : who.replace(/^an? /, 'stupid ')); return text[0].toUpperCase() + text.slice(1) }

/** game: { world, mobs, players, sfx, time }. plain: the island as it was made, built: which cells of it people made, clock() -> ms, wait() -> ms until they come, heals() -> ms until what is broken on the other islands comes back. */
export function createRepair(game, { plain, built, clock, wait, heals: days }) {
  const { world, mobs } = game, broken = new Map(), wild = new Map(), poles = new Map(), wounds = new Set()   // wounds: which of the broken cells are on the other islands: those a lord broke. They come for them as soon as the fight is over; wild: the same on the other islands, cell: when; cell: [when, who], the oldest first; cell of scaffolding: what was there before
  const guilty = new Map()   // name: [when they broke something before their eyes and were warned, how often]
  let crew = [], beat = 0, pause = 0, missed = 0, due = [], places = [], pits = new Set()
  // the stations, the gate, the wall with the map and the roads: what others put there is cleared away again, elsewhere on the island everybody builds as they like
  const kept = new Uint8Array(W * W)   // from which height on, plus one: under a road and under a bridge people may build
  for (const way of ROADS) follow(way, 1, (px, pz, y) => { for (let z = floor(pz - ROADSIDE); z <= pz + ROADSIDE; z++) for (let x = floor(px - ROADSIDE); x <= px + ROADSIDE; x++) if (hypot(x + 0.5 - px, z + 0.5 - pz) <= ROADSIDE) kept[x + z * W] = min(kept[x + z * W] || 255, floor(y) - 1) })
  for (const [px, pz, r] of [...Array.from({ length: GATE + 1 }, (_, i) => stationOf(i)).map(s => [s.x, s.z, OURS]), [SIGN.x + SIGN.w / 2, SIGN.z, 9]]) for (let z = floor(pz - r); z <= pz + r; z++) for (let x = floor(px - r); x <= px + r; x++) if (x >= 0 && z >= 0 && mainland(x, z) && hypot(x + 0.5 - px, z + 0.5 - pz) <= r) kept[x + z * W] = 1
  /** Whether somebody put that there who had no business to. Not what grows, opens or burns by itself, and no chest or furnace with something in it. */
  const alien = (c, id) => !!id && kept[c % (W * W)] > 0 && c / W / W >= kept[c % (W * W)] - 1 && id !== plain[c] && (!lost(id) || LEVEL[id] === 0 || HEAT[id] === 0) && !ORES.has(id) && !WILD.test(BLOCKS[id].name) && (!plain[c] || ITEM[id] !== ITEM[plain[c]]) && !game.holds?.(c)
  let hit = -Infinity, fights = []   // when a lord broke something last, and who fights just now
  const closed = c => { broken.delete(c); wounds.delete(c) }
  const near = (x, y, z, far) => game.players.some(p => !p.gone && hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < far)
  const inCell = ({ pos, half, tall }, x, y, z) => x + 1 > pos.x - half && x < pos.x + half && z + 1 > pos.z - half && z < pos.z + half && y + 1 > pos.y + 0.05 && y < pos.y + tall
  const grounded = g => g.v.y < 2 && blocked(world, { x: g.pos.x, y: g.pos.y - 0.12, z: g.pos.z }, g.half, 0.1)   // firm ground under the feet: the flag of the body flickers while it rests
  const spark = p => world.burst(p.x - 0.5, p.y + 0.7, p.z - 0.5, 0, 22, () => [1, 0.55, 0.3], 1.2)
  const cellOf = ({ pos }) => [floor(pos.x), floor(pos.y + 0.5), floor(pos.z)]   // on a slab too
  const far = (g, c) => { const [x, y, z] = xyz(c); return hypot(x + 0.5 - g.pos.x, y + 0.5 - g.pos.y - 0.7, z + 0.5 - g.pos.z) }

  /** Whether a player looks that way. */
  const watched = (x, y, z) => game.players.some(p => { if (p.gone) return false; const a = x - p.head.x, b = y - p.head.y, c = z - p.head.z, l = hypot(a, b, c); return l < 7 || l < 60 && (a * p.aim.x + b * p.aim.y + c * p.aim.z) / l > 0.35 })
  /** Something this block can be set against. */
  const holdsOn = c => { const [x, y, z] = xyz(c); return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([i, j, k]) => { const id = world.get(x + i, y + j, z + k); return !lost(id) && !BLOCKS[id].plant }) }

  /** Whether what lies below it comes first: no hole is covered while it is open, or they would bury themselves in it. */
  const covers = c => pits.has(c - W * W) && broken.has(c - W * W) && !loose(plain[c - W * W]) && !lost(plain[c - W * W])
  const EYE = { x: 0, y: 0, z: 0 }, AIM = { x: 0, y: 0, z: 0 }
  /** Whether eyes over that point see the cell: nobody builds through a wall. */
  const visible = (x, y, z, c) => { const [a, b, d] = xyz(c); EYE.x = x; EYE.y = y + 1.2; EYE.z = z; AIM.x = a + 0.5; AIM.y = b + 0.5; AIM.z = d + 0.5; if (!lost(world.get(a, b, d))) { const l = hypot(EYE.x - AIM.x, EYE.y - AIM.y, EYE.z - AIM.z) || 1; for (const k of ['x', 'y', 'z']) AIM[k] += (EYE[k] - AIM[k]) / l * min(l, 0.88) } return sees(world, EYE, AIM) }

  // ---- blocks
  const thump = (x, y, z, id) => { if (near(x, y, z, 24)) { world.burst(x, y, z, id, 5); if (!lost(id) || id === ID.scaffold) game.sfx.block(id, 0.6, 'break', { x: x + 0.5, y: y + 0.5, z: z + 0.5 }) } }
  /** Whoever stands where a block is to go steps up onto it. Returns false when that cannot be. */
  function lift(x, y, z) {
    if (game.players.some(p => !p.gone && inCell(p.me, x, y, z))) return false
    const there = mobs.list.filter(m => inCell(m, x, y, z))
    if (there.some(m => crew.includes(m) && blocked(world, { x: m.pos.x, y: y + 1.01, z: m.pos.z }, m.half, m.tall))) return false
    for (const m of there) m.pos.y = y + 1.01
    return true
  }
  /** Puts a cell back, with its other half. Returns false when somebody stands in it. */
  function mend(c) {
    const [x, y, z] = xyz(c), id = plain[c], is = world.get(x, y, z)
    if (is === id || !lost(is) && !built[c] && !alien(c, is)) { closed(c); return true }   // somebody has built here meanwhile: that stays
    if (!BLOCKS[id].soft && !lift(x, y, z)) return false
    const cells = [c]
    if (halves(id)) for (const d of [1, -1, W, -W, W * W, -W * W]) if (broken.has(c + d) && halves(plain[c + d])) cells.push(c + d)
    world.set(cells.map(c => [...xyz(c), plain[c]]))
    for (const c of cells) { closed(c); poles.delete(c) }
    thump(x, y, z, id || is)
    return true
  }
  /** What somebody steps on up there: the block that belongs there, or else scaffolding. */
  function prop(x, y, z) {
    const c = at(x, y, z), was = world.get(x, y, z)
    if (!lost(was) || was === ID.scaffold) return true   // another one of us was quicker
    if (broken.has(c) && !loose(plain[c]) && !lost(plain[c]) && !covers(c)) return mend(c)
    if (crew.some(g => inCell(g, x, y, z)) || !lift(x, y, z)) return false   // not into one of us: he goes on in a moment
    poles.set(c, was); world.set([[x, y, z, ID.scaffold]]); thump(x, y, z, ID.scaffold)
    return true
  }
  function unprop(c) { const was = poles.get(c), [x, y, z] = xyz(c); poles.delete(c); if (world.get(x, y, z) === ID.scaffold) { world.set([[x, y, z, was]]); thump(x, y, z, ID.scaffold) } }

  // ---- the way there
  const firm = (x, y, z) => { const id = world.get(x, y, z), b = BLOCKS[id]; return !b.soft && !b.plant && !b.high && id !== ID.cactus && id !== ID.campfire }
  const open = (x, y, z) => { const id = world.get(x, y, z); return BLOCKS[id].soft && LEVEL[id] < 0 && HEAT[id] < 0 && id !== ID.fire }
  const holds = (x, y, z) => { const id = world.get(x, y, z); return !id || LEVEL[id] >= 0 }
  const stands = (x, y, z) => firm(x, y - 1, z) && open(x, y, z) && open(x, y + 1, z)
  /** From a cell to where the arms reach cell c without standing in it: [[x, y, z, what has to be propped up first], ...], or null. build: whether scaffolding may be used. */
  function route([sx, sy, sz], c, build = true, arm = REACH) {
    const [tx, ty, tz] = xyz(c), off = (x, y, z) => hypot(tx - x, ty - y - 0.2, tz - z), there = (x, y, z) => off(x, y, z) < arm - 0.4 && !(x === tx && z === tz && (y === ty || y + 1 === ty)) && (arm >= FAR || visible(x + 0.5, y, z + 0.5, c))
    const cost = new Map(), from = new Map(), rows = [], add = (x, y, z, n, back, put) => {
      if (x < 1 || z < 1 || x > W - 2 || z > W - 2 || y < 1 || y > H - 4) return
      const k = at(x, y, z); if (cost.get(k) <= n) return
      cost.set(k, n); from.set(k, [back, put]); (rows[floor(n + max(0, off(x, y, z) - arm) * 1.3)] ??= []).push([k, n])
    }
    add(sx, sy, sz, 0, -1, null)
    let seen = 0
    for (let r = 0; r < rows.length; r++) for (let i = 0; i < (rows[r]?.length ?? 0); i++) {
      const [k, n] = rows[r][i], [x, y, z] = xyz(k); if (cost.get(k) < n) continue
      if (there(x, y, z)) { const way = []; for (let s = k; from.get(s)[0] >= 0; s = from.get(s)[0]) way.unshift([...xyz(s), from.get(s)[1]]); return way }
      if (++seen > LOOK) return null
      for (const [i, j] of SIDES) {
        const a = x + i, b = z + j
        if (!open(a, y + 1, b)) continue
        if (open(a, y, b)) {
          if (firm(a, y - 1, b)) { add(a, y, b, n + 1, k, null); continue }
          for (let u = 1; u < 4 && open(a, y - u, b); u++) if (firm(a, y - u - 1, b)) { add(a, y - u, b, n + 1 + u, k, null); break }
          if (build && holds(a, y - 1, b)) add(a, y, b, n + 5, k, [a, y - 1, b])
        } else if (firm(a, y, b) && open(a, y + 2, b) && open(x, y + 2, z)) add(a, y + 1, b, n + 2, k, null)
      }
      if (build && holds(x, y, z) && open(x, y + 2, z)) add(x, y + 1, z, n + 4, k, [x, y, z, true])
    }
    return null
  }
  /** One moment on the way. Returns whether they are still on it. */
  function go(g, dt) {
    const step = g.way?.[0]
    if (!step) { g.to = null; return false }
    const [x, y, z, put] = step, off = hypot(x + 0.5 - g.pos.x, z + 0.5 - g.pos.z)
    if ((g.slow += dt) > 3) { g.way = g.to = null; g.fails++; return false }   // something is in the way by now
    if (!open(x, y, z)) { g.way = g.to = null; return false }   // it was filled meanwhile: another way, at once
    const next = () => { g.way.shift(); g.slow = 0 }
    if (put) {
      const [a, h, b, up] = put
      if (up) {   // straight up: a jump, and something under the feet
        if (off > 0.12 && grounded(g)) { g.to = [x + 0.5, y, z + 0.5]; return true }
        g.to = null; g.v.x = g.v.z = 0
        if (g.pos.y >= y) { if (prop(a, h, b)) { g.pos.y = y + 1e-3; g.v.y = 0; g.swing = 1; g.hold = 'stick'; next() } } else if (grounded(g)) g.v.y = 9.2
        return true
      }
      if (!firm(a, h, b)) { g.to = null; g.at = Math.atan2(g.pos.x - x - 0.5, g.pos.z - z - 0.5); g.eyes = [a + 0.5, h + 0.5, b + 0.5]; g.hold = 'stick'; if ((g.rest -= dt) > 0) return true; g.rest = PACE; g.swing = 1; if (!prop(a, h, b)) return true }
    }
    if (!put && !firm(x, y - 1, z)) { g.way = g.to = null; return false }
    g.to = [x + 0.5, y, z + 0.5]
    if (off < 0.2 && Math.abs(g.pos.y - y) < 0.62) next()
    return true
  }

  // ---- whoever breaks it again
  /** Somebody broke something before the eyes of these: three warnings, then they come for them. */
  function offend(who, by) {
    const p = game.players.find(p => !p.gone && p.name === who), now = clock(); if (!p) return
    const last = guilty.get(who), [at, told] = last && now - last[0] < GRUDGE * 1e3 ? last : [-Infinity, 0]
    if (now - at <= SWEEP * 1e3) return
    if (told < WARNINGS) {
      guilty.set(who, [now, told + 1]); for (const g of crew) g.says = ''
      const left = WARNINGS - told - 1
      by[0].says = left ? `Hands off, ${who}! Warning ${told + 1} of ${WARNINGS}!` : `Hands off, ${who}! Once more and we come for you!`; by[0].speech = 8; game.sfx('copper', 1, by[0].pos)
      p.tell('say', `The copper golems saw that. Warning ${told + 1} of ${WARNINGS}${left ? '' : ': break it again and they will kill you'}`)
    } else if (!p.life.god && !p.life.dead) for (const g of by) if (!g.foe) { Object.assign(g, { foe: p, angry: true, rage: RAGE, way: null, to: null, at: null, hold: null, target: null }); game.sfx('copperup', 1, g.pos) }
  }
  /** Whether he is still after somebody. The chase itself is that of every hunter: mobs.js. */
  function chase(g, dt) {
    if (!g.foe) return false
    if (g.angry && !g.foe.gone && !g.foe.life.dead && (g.rage -= dt) > 0) return true
    if (g.foe.life.dead) { guilty.delete(g.foe.name); if (!crew.some(o => o.says)) { g.says = `That is what you get, ${g.foe.name}!`; g.speech = 8 } }
    g.foe = null; g.angry = g.glide = false; g.fails = 0
    if (!grounded(g) || !mainland(g.pos.x, g.pos.z)) { leave(g); return true }   // the chase has led it into the air or out to sea
    return false
  }

  // ---- the crew
  /** A new one comes, some steps from what is broken, where one can walk from and nobody looks. arm: how far it has to reach. */
  function come(c, arm) {
    const [x, y, z] = xyz(c), kind = { half: 0.4, tall: 1.4 }
    let tries = 3
    for (let i = 0; i < 80 && tries; i++) {
      const wide = i < 50 ? 9 + random() * 9 : 1 + random() * 8, turn = random() * 6.283, a = floor(x + Math.cos(turn) * wide), b = floor(z + Math.sin(turn) * wide)
      let h = min(H - 5, y + max(5, floor(arm))); const low = max(2, y - 14); while (h > low && !stands(a, h, b)) h--
      if (h <= low || a < 2 || b < 2 || a > W - 3 || b > W - 3 || blocked(world, { x: a + 0.5, y: h, z: b + 0.5 }, kind.half, kind.tall) || i < 65 && (watched(a + 0.5, h + 0.7, b + 0.5) || world.land.sky[at(a, h + 1, b)] < 8)) continue   // from the open, not out of a cave
      tries--
      const way = route([a, h, b], c, true, arm); if (!way) continue
      const g = mobs.add('copper', a + 0.5, h, b + 0.5)
      Object.assign(g, { arm, way, target: c, hold: ITEM[plain[c]], tread: 0, past: null, slow: 0, fails: 0, rest: 0, idle: 0, speech: crew.length * 3, who: broken.get(c)[1] }); crew.push(g)
      spark(g.pos); game.sfx('copperup', 0.8, g.pos)
      return true
    }
    return false
  }
  function leave(g) { spark(g.pos); game.sfx('copperup', 0.6, g.pos); const i = mobs.list.indexOf(g); if (i >= 0) mobs.list.splice(i, 1); crew = crew.filter(o => o !== g); if (!crew.length) for (const c of [...poles.keys()]) unprop(c) }
  // what stands on something comes after it, and they build from below
  const order = (g, c) => (loose(plain[c]) ? 1e3 : 0) + (holdsOn(c) && !covers(c) ? 0 : 500) + floor(c / W / W) * (plain[c] ? 3 : -3) + far(g, c)   // what has to go goes from above
  let looked = false   // one search for a way in a moment is enough
  function work(g, dt) {
    if (chase(g, dt)) return
    if (go(g, dt)) { g.at = null; g.idle = 0; return }
    if ((g.rest -= dt) > 0 || !grounded(g)) return
    g.rest = PACE * (0.8 + random() * 0.5) * (wounds.size ? 0.4 : 1)   // a whole battlefield: they hurry
    const act = c => { const [x, y, z] = xyz(c); g.eyes = [x + 0.5, y + 0.5, z + 0.5]; g.at = Math.atan2(g.pos.x - x - 0.5, g.pos.z - z - 0.5); g.swing = 1; g.idle = g.fails = g.vain = 0 }
    const [fx, fy, fz] = cellOf(g), mine = due.filter(c => broken.has(c) && far(g, c) < ROUND), fits = c => holdsOn(c) && !covers(c), some = mine.some(fits), hand = mine.filter(c => far(g, c) < g.arm && (g.arm <= REACH || c === g.target) && (!some || fits(c)) && (g.arm >= FAR || visible(fx + 0.5, g.pos.y, fz + 0.5, c))).sort((a, b) => order(g, a) - order(g, b))
    for (const c of hand) { const [x, y, z] = xyz(c), who = broken.get(c)[1]; if (x === fx && z === fz && (y === fy || y === fy + 1)) continue; if (mend(c)) { g.who = who; g.target = null; g.last = c; g.arm = REACH; g.hold = ITEM[plain[c]]; return act(c) } }
    if (looked) { g.rest = 0; return }
    if (mine.length) {
      if (g.fails > 8 || (g.vain = (g.vain || 0) + 1) > 25) return leave(g)   // he is stuck between the others, or two in one pit keep changing places: somebody else goes on
      g.off = false
      const taken = crew.filter(o => o !== g && o.target).map(o => xyz(o.target)), crowd = c => { const [x, y, z] = xyz(c); return taken.some(t => hypot(t[0] - x, t[1] - y, t[2] - z) < 4) ? 8 : 0 }
      let c = null, best = Infinity; for (const o of mine) { const n = order(g, o) + crowd(o) + (o === g.shun ? 40 : 0); if (n < best) { best = n; c = o } }
      looked = true; g.target = c; g.hold = ITEM[plain[c]]; g.way = route([fx, fy, fz], c, true, g.arm); g.slow = 0; g.at = null
      if (g.way?.length) return
      if (g.way && !(xyz(c)[0] === fx && xyz(c)[2] === fz)) { g.shun = c; return }   // somebody stands where the block belongs: another one first
      if (++g.fails > 1) { g.fails = 0; if (g.way || g.arm >= FAR) leave(g); else g.arm = FAR }   // no way leads there, not even with scaffolding, or it is closed in on all sides: this one block he sets from afar. Whoever has walled himself in goes, and the next one closes the hole after him
      return
    }
    // all is whole: the scaffolding comes down, from above
    g.hold = null
    let c = null, high = -1; for (const o of poles.keys()) if (far(g, o) < REACH + 0.6 && floor(o / W / W) > high) { high = floor(o / W / W); c = o }
    if (c !== null) { unprop(c); act(c); g.rest = PACE / 2; return }
    for (const o of poles.keys()) if (far(g, o) < 45 && (c === null || far(g, o) < far(g, c))) c = o
    if (c !== null) { looked = true; g.way = route([fx, fy, fz], c, false); g.slow = 0; if (!g.way?.length) unprop(c); return }
    if (!g.off) { g.off = looked = true; for (let i = 0; i < 12; i++) { const turn = random() * 6.283, a = floor(fx + Math.cos(turn) * 16), b = floor(fz + Math.sin(turn) * 16); let h = min(H - 5, fy + 5); while (h > max(2, fy - 8) && !stands(a, h, b)) h--; if (a > 2 && b > 2 && a < W - 3 && b < W - 3 && stands(a, h, b) && (g.way = route([fx, fy, fz], at(a, h, b), false))) { g.slow = 0; return } } }   // his work is done: off he walks
    g.at = null; if ((g.idle += PACE) > 6 && !watched(g.pos.x, g.pos.y + 0.7, g.pos.z) || g.idle > 25) leave(g)   // he goes when nobody looks
  }
  /** What is due, by place, and whether there are hands enough. */
  function plan() {
    const now = clock(); due = []; places = []; fights = mobs.list.filter(m => m.kind.lord && m.fight > 0 && !m.dying)
    for (const g of [...crew]) if (fights.some(m => m.pos.distanceTo(g.pos) < 64) && !mainland(g.pos.x, g.pos.z)) leave(g)   // not between the two
    for (const [c, [when]] of broken) { if (due.length >= ONCE) break; const [x, y, z] = xyz(c); if (wounds.has(c) ? now - hit < CALM || fights.some(m => hypot(m.pos.x - x, m.pos.z - z) < 64) : now - when < wait() && !crew.some(g => hypot(g.pos.x - x, g.pos.y - y, g.pos.z - z) < ROUND)) continue; if (near(x, y, z, 60)) due.push(c) }
    pits = new Set(due)   // where nobody is it stays broken until somebody comes, and then a golem does
    for (const c of due) {
      const [x, y, z] = xyz(c); let p = places.find(p => hypot(p.x - x, p.y - y, p.z - z) < PLACE)
      if (!p) places.push(p = { x, y, z, cells: [] }); p.cells.push(c)
    }
    for (const g of crew) if (!g.foe && !near(...g.pos.toArray(), 70)) leave(g)
    let next = null, most = 0
    for (const p of places) { const n = p.cells.length, lack = min(MOST, ceil(n / EACH)) - crew.filter(g => hypot(g.pos.x - p.x, g.pos.y - p.y, g.pos.z - p.z) < PLACE + 14).length; if (n && lack > most) { most = lack; next = p } }
    if (next && crew.length < CREW && now >= pause) { const low = next.cells.sort((a, b) => a - b), c = missed ? any(low) : low[0]; if (come(c, missed > 3 ? FAR : REACH)) missed = 0; else { missed++; pause = now + 1500 } }   // nowhere to stand: somewhere else in a moment, and in the end from farther away
  }
  /** The map hangs on its wall whenever that is whole, whoever made it so. */
  const whole = () => {
    for (let i = SIGN.x; i < SIGN.x + SIGN.w; i++) for (let j = floor(SIGN.y); j < SIGN.y + SIGN.h; j++) { const id = world.get(i, j, SIGN.z - 1); if (BLOCKS[id].soft || BLOCKS[id].plant || id === ID.scaffold) return false }
    return true
  }
  /** What people of old built on the other islands is mended by golems as well, once somebody is there to see it and the usual time is over: from then on it is a wound like those of the lords. Where somebody has built since, it stays as it is. */
  function reach() {
    const now = clock(); let n = 0
    for (const [c, when] of wild) {
      const [x, y, z] = xyz(c); if (n >= 200) break
      if (!near(x, y, z, 60) || now - when < wait() && !crew.some(g => hypot(g.pos.x - x, g.pos.y - y, g.pos.z - z) < ROUND)) continue
      n++; wild.delete(c); if (lost(world.get(x, y, z)) && !lived(x, y, z)) { broken.set(c, [when, '']); wounds.add(c) }
    }
  }
  let heals = 0
  /** On the other islands what people of old built comes back by itself, days later and while nobody is near. Where somebody has built since, everything stays as it is: that is their home now. */
  function heal(after = days()) {
    const now = clock(), cells = []
    let seen = 0
    for (const [c, when] of wild) {
      if (now - when < after || cells.length >= 60 || ++seen > 2000) break
      const [x, y, z] = xyz(c)
      if (near(x, y, z, ALONE)) continue
      wild.delete(c)
      if (lost(world.get(x, y, z)) && !lived(x, y, z)) cells.push([x, y, z, plain[c]])
    }
    let n = 0; if (now - hit > 6e4) for (const c of wounds) { if (cells.length >= 60 || ++n > 2000) break; const [x, y, z] = xyz(c); if (near(x, y, z, ALONE)) continue; if (lost(world.get(x, y, z))) cells.push([x, y, z, plain[c]]); else closed(c) }   // everybody is gone and no golem has a reason to come: it closes by itself
    if (cells.length) world.set(cells)
  }
  /** Whether somebody put something down around here. */
  function lived(x, y, z) {
    for (let j = max(0, y - 4); j <= min(H - 1, y + 4); j++) for (let k = max(0, z - 4); k <= min(W - 1, z + 4); k++) for (let i = max(0, x - 4); i <= min(W - 1, x + 4); i++) { const id = world.get(i, j, k), was = plain[at(i, j, k)]; if (id !== was && !lost(id) && !ORES.has(id) && !WILD.test(BLOCKS[id].name) && (!was || ITEM[id] !== ITEM[was])) return true }   // a door that stands open is no home
    return false
  }
  return {
    broken, wild, poles, wounds, whole, get golem() { return crew[0] ?? null }, get crew() { return crew },
    /** A cell is something else now. */
    note(c, id) {
      if (id === ID.scaffold) return
      if (!mainland(c % W, floor(c / W) % W)) {   // what a lord broke is a wound at once, the rest becomes one later: see reach()
        poles.delete(c)
        if (world.wound) { if (plain[c] && lost(id) && !lost(plain[c])) { hit = clock(); wild.delete(c); broken.set(c, [hit, world.culprit]); wounds.add(c) } return }
        if (wounds.has(c)) { if (!lost(id) || id === plain[c]) closed(c); return }
        if (!built[c]) return
        if (!lost(id) || id === plain[c]) wild.delete(c); else if (plain[c] && plain[c] !== ID.fire && (!lost(plain[c]) || source(plain[c])) && !wild.has(c)) wild.set(c, clock())
        return
      }
      poles.delete(c)
      if (id === plain[c] || lost(id) && !plain[c] && !alien(c, id)) broken.delete(c)
      else if (alien(c, id)) { if (!broken.has(c)) broken.set(c, [clock(), world.culprit || '']) }
      else if (lost(id) && plain[c] && plain[c] !== ID.fire && (!lost(plain[c]) || source(plain[c])) && !broken.has(c)) {
        const at = xyz(c), by = crew.filter(g => hypot(g.pos.x - at[0], g.pos.y - at[1], g.pos.z - at[2]) < GUARD)
        broken.set(c, [by.length ? 0 : clock(), world.culprit || ''])   // before their eyes: that is mended at once
        const minds = by.filter(g => [g.target, g.last].some(c => { if (c == null) return false; const [x, y, z] = xyz(c); return hypot(x - at[0], y - at[1], z - at[2]) <= SITE }))   // elsewhere it is only mended
        if (minds.length && world.culprit) offend(world.culprit, minds)   // a creeper is no player: nobody is blamed for it
      }
    },
    update(dt) {
      crew = crew.filter(g => mobs.list.includes(g))
      if ((beat -= dt) <= 0) { beat = max(0, beat + 0.25); if (!world.sign.visible && whole()) world.hang(); plan() }
      if ((heals -= dt) <= 0) { heals = 1; heal(); reach() }
      looked = false
      for (const g of [...crew]) { work(g, dt); talk(g, dt); tread(g) }
    },
    /** ms until they come, or null when nothing is broken. */
    get next() { const first = [...broken].find(([c]) => !wounds.has(c))?.[1]; return first ? max(0, first[0] + wait() - clock()) : null },
    /** Where the oldest hole is that waits for a player to come near, or null when they can start: nobody mends where nobody is. */
    get lonely() { const first = [...broken.keys()].find(c => !wounds.has(c)); return first === undefined || crew.length || due.length ? null : xyz(first) },
    /** Whatever is broken now is due at once. */
    hurry() { for (const b of broken.values()) b[0] = 0; for (const [c, when] of wild) wild.set(c, min(when, clock() - wait())) },
    /** The other islands heal now, wherever nobody is near. */
    rebuild() { for (const c of wild.keys()) wild.set(c, 0) },
    clear() { for (const c of [...broken.keys()]) if (!wounds.has(c)) broken.delete(c); poles.clear(); guilty.clear(); crew = [] },
  }
  /** Copper feet are heard. */
  function tread(g) {
    const { x, z } = g.pos; if (g.past && grounded(g)) g.tread += hypot(x - g.past[0], z - g.past[1]); g.past = [x, z]
    if (g.tread > 0.8) { g.tread = 0; game.sfx('copperstep', 0.35, g.pos) }
  }
  /** Somebody is near: he tells them what he thinks of whoever did it. */
  function talk(g, dt) {
    const { x, y, z } = g.pos
    if (!near(x, y, z, 11)) { g.says = ''; return }
    if ((g.speech -= dt) < 4) g.says = ''
    if (g.speech > 0 || crew.some(o => o.says)) return   // one at a time
    g.speech = 8 + random() * 6; g.says = curse(g.who); game.sfx('copper', 0.6, g.pos)
  }
}
