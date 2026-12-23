// What gets broken on the island is put back. Ten minutes later a copper golem comes, sets one block after the other, and swears at whoever did it.
import { BLOCKS, H, HEAT, ID, LEVEL, W, at } from './land.js'
import { SIGN } from './spot.js'
import { blocked } from './body.js'

const { floor, hypot } = Math, REACH = 5, ONCE = 500   // how far his arms go, how many blocks he looks at together
const xyz = c => [c % W, floor(c / W / W), floor(c / W) % W], any = list => list[floor(Math.random() * list.length)]
const lost = id => !id || id === ID.fire || LEVEL[id] >= 0 || HEAT[id] >= 0, source = id => !LEVEL[id] || !HEAT[id]
const halves = id => /^(Door|Bed|Tallgrass)/i.test(BLOCKS[id].name)
const CURSES = [
  who => `Curse you, ${who}! I had just swept here!`, who => `${who} broke this. Shame, shame, shame!`, who => `May your boots fill with sand, ${who}!`,
  who => `${who} breaks. I repair. Every single time!`, who => `May a creeper follow you home, ${who}!`, who => `I am made of copper, ${who}, not of patience!`,
  who => `${who}! May your bread always be stale!`, who => `Who does this? ${who} does this. Bah!`, who => `May every chest you open be empty, ${who}!`,
]
/** What he says about somebody: the name of a player, 'a creeper', or '' when nobody knows. */
export const curse = who => { const text = any(CURSES)(!who ? 'you vandal' : who.replace(/^an? /, 'stupid ')); return text[0].toUpperCase() + text.slice(1) }

/** game: { world, mobs, players, sfx, time }. plain: the island as it was made, built: which cells of it people made, clock() -> ms, wait() -> ms until he comes. */
export function createRepair(game, { plain, built, clock, wait }) {
  const { world, mobs } = game, broken = new Map()   // cell: [when, who], the oldest first
  let golem = null, beat = 0, idle = 0, stuck = 0, speech = 0, best = Infinity
  const near = (x, y, z, far) => game.players.some(p => !p.gone && hypot(p.me.pos.x - x, p.me.pos.y - y, p.me.pos.z - z) < far)
  const inCell = ({ pos, half, tall }, x, y, z) => x + 1 > pos.x - half && x < pos.x + half && z + 1 > pos.z - half && z < pos.z + half && y + 1 > pos.y + 0.05 && y < pos.y + tall
  const fits = (x, y, z) => { const b = BLOCKS[world.get(floor(x), y - 1, floor(z))]; return y > 1 && !b.soft && !b.plant && LEVEL[world.get(floor(x), y, floor(z))] < 0 && !blocked(world, { x, y, z }, golem?.half ?? 0.4, golem?.tall ?? 1.4) }
  const spark = p => world.burst(p.x - 0.5, p.y + 0.7, p.z - 0.5, 0, 22, () => [1, 0.55, 0.3], 1.2)
  /** He is there at once, on firm ground close by. Returns whether there was any. */
  function appear([x, y, z]) {
    let spot = null, far = Infinity
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) for (let j = 3; j >= -4; j--) { const d = hypot(i, j, k) + (i || k ? 0 : 3); if (d < far && y + j < H - 2 && fits(x + i + 0.5, y + j, z + k + 0.5)) { spot = [x + i + 0.5, y + j, z + k + 0.5]; far = d } }
    if (!spot) return false
    if (golem) { spark(golem.pos); golem.pos.set(...spot); golem.v.set(0, 0, 0) } else golem = mobs.add('copper', ...spot)
    spark(golem.pos); game.sfx('open', 0.7, golem.pos); stuck = 0; best = Infinity
    return true
  }
  function leave() { spark(golem.pos); const i = mobs.list.indexOf(golem); if (i >= 0) mobs.list.splice(i, 1); golem = null }
  /** Puts a cell back, with its other half. Returns false when somebody stands in it. */
  function mend(c) {
    const [x, y, z] = xyz(c), id = plain[c], is = world.get(x, y, z)
    if (is === id || !lost(is) && !built[c]) { broken.delete(c); return true }   // somebody has built here meanwhile: that stays
    if (!BLOCKS[id].soft) {
      if (game.players.some(p => !p.gone && inCell(p.me, x, y, z))) return false
      for (const m of mobs.list) if (m !== golem && inCell(m, x, y, z)) m.pos.y = y + 1.01
    }
    const cells = [c]
    if (halves(id)) for (const d of [1, -1, W, -W, W * W, -W * W]) if (broken.has(c + d) && halves(plain[c + d])) cells.push(c + d)
    world.set(cells.map(c => [...xyz(c), plain[c]]))
    for (const c of cells) broken.delete(c)
    if (near(x, y, z, 24)) { world.burst(x, y, z, id, 5); if (!lost(id)) game.sfx.block(id, 0.6, 'break', { x: x + 0.5, y: y + 0.5, z: z + 0.5 }) }
    if (z === SIGN.z - 1 && !world.sign.visible) {   // the map hangs again when its wall is whole
      let whole = true
      for (let i = SIGN.x; i < SIGN.x + SIGN.w; i++) for (let j = floor(SIGN.y); j < SIGN.y + SIGN.h; j++) whole &&= world.get(i, j, z) === plain[at(i, j, z)]
      if (whole) world.hang()
    }
    return true
  }
  return {
    broken, get golem() { return golem },
    /** A cell is something else now. */
    note(c, id) {
      if (id === plain[c]) broken.delete(c)
      else if (lost(id) && plain[c] && plain[c] !== ID.fire && (!lost(plain[c]) || source(plain[c])) && !broken.has(c)) broken.set(c, [clock(), world.culprit || ''])
    },
    update(dt) {
      if (golem && !mobs.list.includes(golem)) golem = null
      if ((beat -= dt) > 0) return
      beat += 0.25; if (beat < 0) beat = 0
      const now = clock(), due = []
      for (const [c, [when]] of broken) { if (now - when < wait() || due.length >= ONCE) break; due.push(c) }
      if (!due.length) { if (golem) { golem.to = null; if ((idle += 0.25) > 8) leave() } return talk() }
      idle = 0
      const [gx, gy, gz] = golem ? [golem.pos.x, golem.pos.y + 0.7, golem.pos.z] : xyz(due[0]), far = c => { const [x, y, z] = xyz(c); return hypot(x + 0.5 - gx, y + 0.5 - gy, z + 0.5 - gz) }
      const seen = near(...xyz(due[0]), 60) || golem && near(gx, gy, gz, 60)
      if (!seen) { if (golem) leave(); for (const c of due.slice(0, 40)) mend(c); return }   // nobody looks: it is done quickly
      // what stands on something comes after it, and he builds from below
      const order = c => (BLOCKS[plain[c]].soft || BLOCKS[plain[c]].plant || BLOCKS[plain[c]].stands ? 1e3 : 0) + floor(c / W / W) * 4 + far(c), hand = golem ? due.filter(c => far(c) < REACH).sort((a, b) => order(a) - order(b)) : []
      let left = 1 + floor(due.length / 60), did = false
      for (const c of hand) { const who = broken.get(c)[1], [x, , z] = xyz(c); if (!mend(c)) continue; did = true; golem.who = who; golem.swing = 1; golem.face = Math.atan2(gx - x - 0.5, gz - z - 0.5); if (!--left) break }
      if (did) { golem.to = null; stuck = 0; best = Infinity; if (blocked(world, golem.pos, golem.half, golem.tall)) appear(golem.pos.toArray().map(floor)) }
      else {
        let next = null, d = Infinity
        for (const c of due) { const f = far(c); if (f < d && !hand.includes(c)) { d = f; next = c } }
        if (next === null) golem.to = null
        else if (!golem || d > 20 || stuck > 2.5) { if (!appear(xyz(next))) mend(next); if (golem) golem.who = broken.get(next)?.[1] ?? golem.who }   // nowhere to stand: it is put back all the same
        else { const [x, y, z] = xyz(next); golem.to = [x + 0.5, y, z + 0.5]; if (d < best - 0.2) { best = d; stuck = 0 } else stuck += 0.25 }
      }
      talk()
    },
    /** ms until he comes, or null when nothing is broken. */
    get next() { const [first] = broken.values(); return first ? Math.max(0, first[0] + wait() - clock()) : null },
    /** Whatever is broken now is due at once. */
    hurry() { for (const b of broken.values()) b[0] = 0 },
    clear() { broken.clear(); golem = null },
  }
  /** Somebody is near: he tells them what he thinks of whoever did it. */
  function talk() {
    if (!golem) return
    const { x, y, z } = golem.pos
    if (!near(x, y, z, 11)) { golem.says = ''; speech = 0; return }
    if ((speech -= 0.25) > 0) return
    speech = 5; golem.says = curse(golem.who); game.sfx('villager', 0.8, golem.pos)
  }
}
