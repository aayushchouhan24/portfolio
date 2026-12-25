// What gets broken on the island is put back. Ten minutes later copper golems come on foot: one for a small hole, more for a large one or for several places. They walk, climb on scaffolding they bring along, set one block after the other, take the scaffolding down again, and swear at whoever did it.
import { BLOCKS, H, HEAT, ID, LEVEL, W, at } from './land.js'
import { SIGN } from './spot.js'
import { blocked } from './body.js'

const { ceil, floor, hypot, max, min, random } = Math, REACH = 4.6, ONCE = 500   // how far their arms go, how many blocks they look at together
const CREW = 6, EACH = 30, PLACE = 20   // golems at once, blocks for each of them (three at most in one place), how far apart two places are
const PACE = 0.35, LOOK = 6000   // seconds from block to block; cells a way is looked for in
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const xyz = c => [c % W, floor(c / W / W), floor(c / W) % W], any = list => list[floor(random() * list.length)]
const lost = id => !id || id === ID.fire || id === ID.scaffold || LEVEL[id] >= 0 || HEAT[id] >= 0, source = id => !LEVEL[id] || !HEAT[id]
const halves = id => /^(Door|Bed|Tallgrass)/i.test(BLOCKS[id].name), loose = id => BLOCKS[id].soft || BLOCKS[id].plant || BLOCKS[id].stands
const CURSES = [
  who => `Curse you, ${who}! I had just swept here!`, who => `${who} broke this. Shame, shame, shame!`, who => `May your boots fill with sand, ${who}!`,
  who => `${who} breaks. I repair. Every single time!`, who => `May a creeper follow you home, ${who}!`, who => `I am made of copper, ${who}, not of patience!`,
  who => `${who}! May your bread always be stale!`, who => `Who does this? ${who} does this. Bah!`, who => `May every chest you open be empty, ${who}!`,
]
/** What he says about somebody: the name of a player, 'a creeper', or '' when nobody knows. */
export const curse = who => { const text = any(CURSES)(!who ? 'you vandal' : who.replace(/^an? /, 'stupid ')); return text[0].toUpperCase() + text.slice(1) }

/** game: { world, mobs, players, sfx, time }. plain: the island as it was made, built: which cells of it people made, clock() -> ms, wait() -> ms until they come. */
export function createRepair(game, { plain, built, clock, wait }) {
  const { world, mobs } = game, broken = new Map(), poles = new Map()   // cell: [when, who], the oldest first; cell of scaffolding: what was there before
  let crew = [], beat = 0, due = [], places = []
  const near = (x, y, z, far) => game.players.some(p => !p.gone && hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < far)
  const inCell = ({ pos, half, tall }, x, y, z) => x + 1 > pos.x - half && x < pos.x + half && z + 1 > pos.z - half && z < pos.z + half && y + 1 > pos.y + 0.05 && y < pos.y + tall
  const grounded = g => g.v.y < 2 && blocked(world, { x: g.pos.x, y: g.pos.y - 0.12, z: g.pos.z }, g.half, 0.1)   // firm ground under the feet: the flag of the body flickers while it rests
  const spark = p => world.burst(p.x - 0.5, p.y + 0.7, p.z - 0.5, 0, 22, () => [1, 0.55, 0.3], 1.2)
  const cellOf = ({ pos }) => [floor(pos.x), floor(pos.y + 0.5), floor(pos.z)]   // on a slab too
  const far = (g, c) => { const [x, y, z] = xyz(c); return hypot(x + 0.5 - g.pos.x, y + 0.5 - g.pos.y - 0.7, z + 0.5 - g.pos.z) }

  // ---- blocks
  const thump = (x, y, z, id) => { if (near(x, y, z, 24)) { world.burst(x, y, z, id, 5); if (!lost(id) || id === ID.scaffold) game.sfx.block(id, 0.6, 'break', { x: x + 0.5, y: y + 0.5, z: z + 0.5 }) } }
  /** Puts a cell back, with its other half. Returns false when somebody stands in it. */
  function mend(c) {
    const [x, y, z] = xyz(c), id = plain[c], is = world.get(x, y, z)
    if (is === id || !lost(is) && !built[c]) { broken.delete(c); return true }   // somebody has built here meanwhile: that stays
    if (!BLOCKS[id].soft) {
      if (game.players.some(p => !p.gone && inCell(p.me, x, y, z))) return false
      const there = mobs.list.filter(m => inCell(m, x, y, z))
      if (there.some(m => crew.includes(m) && blocked(world, { x: m.pos.x, y: y + 1.01, z: m.pos.z }, m.half, m.tall))) return false
      for (const m of there) m.pos.y = y + 1.01
    }
    const cells = [c]
    if (halves(id)) for (const d of [1, -1, W, -W, W * W, -W * W]) if (broken.has(c + d) && halves(plain[c + d])) cells.push(c + d)
    world.set(cells.map(c => [...xyz(c), plain[c]]))
    for (const c of cells) { broken.delete(c); poles.delete(c) }
    thump(x, y, z, id)
    return true
  }
  /** What somebody steps on up there: the block that belongs there, or else scaffolding. */
  function prop(x, y, z) {
    const c = at(x, y, z), was = world.get(x, y, z)
    if (!lost(was)) return true
    if (broken.has(c) && !loose(plain[c]) && !lost(plain[c])) return mend(c)
    if (game.players.some(p => !p.gone && inCell(p.me, x, y, z))) return false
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
  function route([sx, sy, sz], c, build = true) {
    const [tx, ty, tz] = xyz(c), off = (x, y, z) => hypot(tx - x, ty - y - 0.2, tz - z), there = (x, y, z) => off(x, y, z) < REACH - 0.4 && !(x === tx && z === tz && (y === ty || y + 1 === ty))
    const cost = new Map(), from = new Map(), rows = [], add = (x, y, z, n, back, put) => {
      if (x < 1 || z < 1 || x > W - 2 || z > W - 2 || y < 1 || y > H - 4) return
      const k = at(x, y, z); if (cost.get(k) <= n) return
      cost.set(k, n); from.set(k, [back, put]); (rows[floor(n + max(0, off(x, y, z) - REACH) * 1.3)] ??= []).push([k, n])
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
    const next = () => { g.way.shift(); g.slow = 0 }
    if (put) {
      const [a, h, b, up] = put
      if (up) {   // straight up: a jump, and something under the feet
        if (off > 0.12 && grounded(g)) { g.to = [x + 0.5, y, z + 0.5]; return true }
        g.to = null; g.v.x = g.v.z = 0
        if (g.pos.y >= y) { if (prop(a, h, b)) { g.pos.y = y + 1e-3; g.v.y = 0; g.swing = 1; next() } } else if (grounded(g)) g.v.y = 9.2
        return true
      }
      if (!firm(a, h, b)) { g.to = null; g.at = Math.atan2(g.pos.x - x - 0.5, g.pos.z - z - 0.5); if ((g.rest -= dt) > 0) return true; g.rest = PACE; g.swing = 1; if (!prop(a, h, b)) return true }
    }
    if (!put && !firm(x, y - 1, z)) { g.way = g.to = null; return false }
    g.to = [x + 0.5, y, z + 0.5]
    if (off < 0.2 && Math.abs(g.pos.y - y) < 0.62) next()
    return true
  }

  // ---- the crew
  /** A new one comes, some steps from what is broken, where one can walk from. */
  function come(c) {
    const [x, y, z] = xyz(c), kind = { half: 0.4, tall: 1.4 }
    let tries = 3
    for (let i = 0; i < 80 && tries; i++) {
      const wide = i < 50 ? 6 + random() * 6 : 1 + random() * 5, turn = random() * 6.283, a = floor(x + Math.cos(turn) * wide), b = floor(z + Math.sin(turn) * wide)
      let h = min(H - 5, y + 5); const low = max(2, y - 14); while (h > low && !stands(a, h, b)) h--
      if (h <= low || a < 2 || b < 2 || a > W - 3 || b > W - 3 || blocked(world, { x: a + 0.5, y: h, z: b + 0.5 }, kind.half, kind.tall)) continue
      tries--
      const way = route([a, h, b], c); if (!way) continue
      const g = mobs.add('copper', a + 0.5, h, b + 0.5)
      Object.assign(g, { way, target: c, slow: 0, fails: 0, rest: 0, idle: 0, speech: crew.length * 3, who: broken.get(c)[1] }); crew.push(g)
      spark(g.pos); game.sfx('open', 0.7, g.pos)
      return true
    }
    return false
  }
  function leave(g) { spark(g.pos); const i = mobs.list.indexOf(g); if (i >= 0) mobs.list.splice(i, 1); crew = crew.filter(o => o !== g); if (!crew.length) for (const c of [...poles.keys()]) unprop(c) }
  // what stands on something comes after it, and they build from below
  const order = (g, c) => (loose(plain[c]) ? 1e3 : 0) + floor(c / W / W) * 3 + far(g, c)
  let looked = false   // one search for a way in a moment is enough
  function work(g, dt) {
    if (go(g, dt)) { g.at = null; g.idle = 0; return }
    if ((g.rest -= dt) > 0 || !grounded(g)) return
    g.rest = PACE
    const act = c => { const [x, , z] = xyz(c); g.at = Math.atan2(g.pos.x - x - 0.5, g.pos.z - z - 0.5); g.swing = 1; g.idle = g.fails = 0 }
    const mine = due.filter(c => broken.has(c) && far(g, c) < 45), hand = mine.filter(c => far(g, c) < REACH).sort((a, b) => order(g, a) - order(g, b)), [fx, fy, fz] = cellOf(g)
    for (const c of hand) { const [x, y, z] = xyz(c), who = broken.get(c)[1]; if (x === fx && z === fz && (y === fy || y === fy + 1)) continue; if (mend(c)) { g.who = who; g.target = null; return act(c) } }
    if (looked) { g.rest = 0; return }
    if (mine.length) {
      const taken = crew.filter(o => o !== g && o.target).map(o => xyz(o.target)), crowd = c => { const [x, y, z] = xyz(c); return taken.some(t => hypot(t[0] - x, t[1] - y, t[2] - z) < 4) ? 8 : 0 }
      let c = null, best = Infinity; for (const o of mine) { const n = order(g, o) + crowd(o); if (n < best) { best = n; c = o } }
      looked = true; g.target = c; g.way = route([fx, fy, fz], c); g.slow = 0; g.at = null
      if (g.way?.length) return
      if (g.way && !(xyz(c)[0] === fx && xyz(c)[2] === fz)) return   // somebody stands where the block belongs: we wait
      if (++g.fails > 3) { g.fails = 0; if (!mend(c)) leave(g) }   // no way leads there, not even with scaffolding: it is put back all the same. Whoever has walled himself in goes, and the hole is closed after him
      return
    }
    // all is whole: the scaffolding comes down, from above
    let c = null, high = -1; for (const o of poles.keys()) if (far(g, o) < REACH + 0.6 && floor(o / W / W) > high) { high = floor(o / W / W); c = o }
    if (c !== null) { unprop(c); act(c); g.rest = PACE / 2; return }
    for (const o of poles.keys()) if (far(g, o) < 45 && (c === null || far(g, o) < far(g, c))) c = o
    if (c !== null) { looked = true; g.way = route([fx, fy, fz], c, false); g.slow = 0; if (!g.way?.length) unprop(c); return }
    g.at = null; if ((g.idle += PACE) > 6) leave(g)
  }
  /** What is due, by place, and whether there are hands enough. */
  function plan() {
    const now = clock(); due = []; places = []
    for (const [c, [when]] of broken) { if (now - when < wait() || due.length >= ONCE) break; due.push(c) }
    for (const c of due) {
      const [x, y, z] = xyz(c); let p = places.find(p => hypot(p.x - x, p.y - y, p.z - z) < PLACE)
      if (!p) places.push(p = { x, y, z, cells: [] }); p.cells.push(c)
    }
    let quick = 40
    for (const p of places) if (!near(p.x, p.y, p.z, 60)) for (const c of p.cells) if (quick-- > 0) mend(c)   // nobody looks: it is done quickly
    for (const g of crew) if (!near(...g.pos.toArray(), 70)) leave(g)
    due = due.filter(c => broken.has(c))
    let next = null, most = 0
    for (const p of places) { if (!near(p.x, p.y, p.z, 60)) continue; const n = p.cells.filter(c => broken.has(c)).length, lack = min(3, ceil(n / EACH)) - crew.filter(g => hypot(g.pos.x - p.x, g.pos.y - p.y, g.pos.z - p.z) < PLACE + 14).length; if (n && lack > most) { most = lack; next = p } }
    if (next && crew.length < CREW) { const c = next.cells.filter(c => broken.has(c)).sort((a, b) => a - b)[0]; if (!come(c) && !crew.length) mend(c) }   // nowhere to stand
  }
  /** The map hangs on its wall whenever that is whole, whoever made it so. */
  function rehang() {
    if (world.sign.visible) return
    for (let i = SIGN.x; i < SIGN.x + SIGN.w; i++) for (let j = floor(SIGN.y); j < SIGN.y + SIGN.h; j++) { const id = world.get(i, j, SIGN.z - 1); if (BLOCKS[id].soft || BLOCKS[id].plant || id === ID.scaffold) return }
    world.hang()
  }
  return {
    broken, poles, get golem() { return crew[0] ?? null }, get crew() { return crew },
    /** A cell is something else now. */
    note(c, id) {
      if (id === ID.scaffold) return
      poles.delete(c)
      if (id === plain[c]) broken.delete(c)
      else if (lost(id) && plain[c] && plain[c] !== ID.fire && (!lost(plain[c]) || source(plain[c])) && !broken.has(c)) broken.set(c, [clock(), world.culprit || ''])
    },
    update(dt) {
      crew = crew.filter(g => mobs.list.includes(g))
      if ((beat -= dt) <= 0) { beat = max(0, beat + 0.25); rehang(); plan() }
      looked = false
      for (const g of [...crew]) { work(g, dt); talk(g, dt) }
    },
    /** ms until they come, or null when nothing is broken. */
    get next() { const [first] = broken.values(); return first ? max(0, first[0] + wait() - clock()) : null },
    /** Whatever is broken now is due at once. */
    hurry() { for (const b of broken.values()) b[0] = 0 },
    clear() { broken.clear(); poles.clear(); crew = [] },
  }
  /** Somebody is near: he tells them what he thinks of whoever did it. */
  function talk(g, dt) {
    const { x, y, z } = g.pos
    if (!near(x, y, z, 11)) { g.says = ''; return }
    if ((g.speech -= dt) > 0) return
    g.speech = 8; g.says = curse(g.who); game.sfx('villager', 0.6, g.pos)
  }
}
