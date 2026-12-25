// Somebody to practise with: a partner of paper who fights by the same rules as everybody, here on the page. With every win against them they get better.
import { BODY, BOOT, CROSS, CROUCH, ELBOW, FRONT, GUARD, HIGH, HOPKICK, JAB, KICK, LOW, LUNGE, MOVES, RISE, ROUND_KICK, SHIN, SHOULDER, STAND, START, SWEEP, THROW, UPPER, WIDE, createDuels, loosens } from '../world/duel.js'

export const PARTNER = -1   // their number among those who are here
const { exp, max, min, random } = Math, WALK = 3.2, STEP = 0.025
const STRINGS = [[JAB], [JAB, CROSS], [KICK], [BODY], [HIGH], [SHIN], [JAB, CROSS, ELBOW], [JAB, CROSS, ROUND_KICK], [BODY, CROSS], [FRONT, HIGH], [SHIN, HIGH], [ELBOW], [SWEEP], [UPPER], [BOOT], [LUNGE], [HOPKICK]]

/** me: { name, place, at: [x, y, z, turn] }, level: 0 for somebody new, 4 is hard; hear(what, ...): what the world would tell us of the fight. */
export function createPartner({ me, level, hear }) {
  const skill = min(1, 0.15 + level * 0.21), [x, , z] = me.at, one = (id, name, at) => ({ id, name, gone: true, trip: [me.place, at, STAND], duel: null, dare: null })
  const a = one(0, me.name, me.at), b = one(PARTNER, 'Sparring partner', [x + 1.4, 0, z, 0]), more = []
  let now = 100, s = START, push = 0, act = STAND, way = 0, wait = 1, till = 0, react = null, left = 0
  const duels = createDuels({ players: [a, b], now: () => now, news() {}, send(p, _, ...m) { if (p === a) hear(...m); else told(...m) } })
  const chance = k => random() < k, lay = () => { const d = a.duel; if (d) b.trip = [me.place, [d.x + d.dx * s, 0, d.z + d.dz * s, 0], act] }
  function told(what, ...m) {
    if (what === 'round') { s = START; push = way = 0; act = STAND; more.length = 0; react = null; wait = 0.7 - 0.4 * skill }
    else if (what === 'move' && chance(0.12 + 0.6 * skill)) react = { at: now + 0.13, kind: m[1] }
    else if (what === 'hit' && m[0] === 1) { push = MOVES[m[4]].push * (m[2] ? 0.6 : 1); more.length = 0 }
    else if (what === 'loose') push = 4
    else if (what === 'grab' && m[0] === 0 && chance(0.65 * skill)) react = { at: now + 0.35, kind: loosens(m[1]) === 2 || chance(0.25 * (1 - skill)) ? CROSS : JAB, loose: true }
  }
  function think(dt) {
    const d = a.duel; if (!d) return
    const f = d.f[1], [ax, , az] = a.trip[1], his = (ax - d.x) * d.dx + (az - d.z) * d.dz, gap = s - his
    push *= exp(-7 * dt); s += push * dt
    if (d.part === 'fight' && react?.loose && now > react.at) { duels.strike(b, react.kind); react = null }
    if (d.part !== 'fight' || d.hold || now < max(f.stun, f.down)) { act = STAND; way = 0; if (d.part === 'fight' && !d.hold && now > f.up + 0.25 && now < f.down && chance(skill * dt * 2) && gap < 2) duels.strike(b, RISE) }
    else if (more.length) { act = STAND; if (now < f.chain && now > f.chain - 0.34) duels.strike(b, more.shift()); else if (now > f.free) more.length = 0 }
    else if (now >= f.free) {
      if (react && now > react.at) { const { kind } = react, { at } = MOVES[kind]; react = null; if (gap < MOVES[kind].far + 0.4) { if (kind === BOOT && chance(0.5)) duels.step(b); else { act = at === 'low' ? LOW : at === 'grab' ? CROUCH : GUARD; till = now + 0.55; way = 0 } } }
      if (now > till) {
        act = STAND; wait -= dt
        if (wait <= 0) {
          wait = 0.25 + (1 - skill) * (0.4 + 0.7 * random()); way = 0
          if (gap > 1.8) { if (gap > 2.2 && gap < 3 && chance(0.12)) strike([BOOT]); else { way = -1; wait = 0.12 } }
          else if (gap < 1.6 && chance(a.trip[2] === GUARD ? 0.3 : 0.07)) strike([chance(0.5) ? THROW : SHOULDER])
          else if (chance(0.55 + 0.25 * skill)) strike(STRINGS[Math.floor(random() * (level ? STRINGS.length : 6))])
          else if (chance(0.5)) { act = chance(0.8) ? GUARD : LOW; till = now + 0.4 + 0.4 * random() }
          else if (chance(0.3)) duels.step(b); else { way = 1; wait = 0.3 }
        }
        s += way * WALK * dt
      }
    }
    s = max(his + 1.15, min(WIDE, s))
  }
  const strike = ([first, ...rest]) => { duels.strike(b, first); more.push(...rest) }
  duels.dare(a, b); duels.dare(b, a); lay()
  return {
    /** What we would tell the world. */
    tell([what, kind]) { if (what === 'strike') duels.strike(a, kind); else if (what === 'aside') duels.step(a); else if (what === 'yield') duels.yield(a) },
    /** trip: where we are and what we do, [x, y, z, turn, what]. Returns their row, as the world tells it of the others. */
    update(dt, trip) {
      const was = a.trip; a.trip = [me.place, trip.slice(0, 4), trip[4]]; now += dt; duels.moved(a, was)
      for (left += dt; left >= STEP; left -= STEP) think(STEP)
      lay(); duels.update()
      return [PARTNER, b.name, ...b.trip[1], act]
    },
  }
}
