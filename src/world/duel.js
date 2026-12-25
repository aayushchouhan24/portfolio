// Two in the white world or on the streets of the manga world, one against the other, seen from the side. The page moves its own fighter and says which blow it starts; whether it lands, and what it costs, is decided here.
const { abs, hypot, max, min } = Math
/** wind: seconds until it lands; long: until one can do something else; far: how far it reaches; hurt: of 100; stun: how long who is hit can do nothing; push: how fast they slide back; wear: what it takes from a guard of 100; at: a high blow goes over who crouches, a middle one finds them, a low one has to be guarded crouching or jumped over, one from above has to be guarded standing.
 *  up: throws them up, and they can be hit on the way down; fell: throws them on their back; round: goes round, so that a step to the side does not help; open: how long who struck it stands open when it was guarded; after: only as the next blow after one of these. */
export const MOVES = [
  { wind: 0.12, long: 0.36, far: 1.95, hurt: 6, stun: 0.26, push: 1.6, wear: 8, at: 'high' },                              // jab
  { wind: 0.27, long: 0.68, far: 2.4, hurt: 12, stun: 0.42, push: 5, wear: 26, at: 'mid' },                                // kick
  { wind: 0.34, long: 0.8, far: 2.2, hurt: 10, stun: 0.4, push: 2.6, wear: 20, at: 'low', fell: true, round: true, open: 0.3 },   // sweep
  { wind: 0.28, long: 0.6, far: 1.8, hurt: 12, stun: 0.95, push: 1.6, wear: 32, at: 'mid', up: true, open: 0.55 },       // uppercut
  { wind: 0.12, long: 0.5, far: 2.2, hurt: 9, stun: 0.42, push: 3.4, wear: 26, at: 'above' },                              // flying kick: jump and strike
  { wind: 0.2, long: 0.46, far: 2.1, hurt: 6, stun: 0.32, push: 2, wear: 10, at: 'high', after: [0] },                     // cross
  { wind: 0.22, long: 0.6, far: 2, hurt: 10, stun: 0.4, push: 6, wear: 24, at: 'mid' },                                    // elbow
  { wind: 0.44, long: 0.95, far: 3, hurt: 16, stun: 0.5, push: 7, wear: 45, at: 'mid', fell: true },                       // long boot
  { wind: 0.36, long: 0.9, far: 2.35, hurt: 14, stun: 0.5, push: 4, wear: 30, at: 'high', fell: true, round: true, open: 0.2, after: [5] },   // round kick
  { wind: 0.2, long: 0.7, far: 1.5, hurt: 16, stun: 0.5, push: 3, wear: 0, at: 'grab', fell: true },                       // throw
  { wind: 0.28, long: 0.7, far: 2.1, hurt: 8, stun: 0.4, push: 5, wear: 20, at: 'mid' },                                   // kick-up: from the floor
]
export const JAB = 0, KICK = 1, SWEEP = 2, UPPER = 3, FLY = 4, CROSS = 5, ELBOW = 6, BOOT = 7, ROUND_KICK = 8, THROW = 9, RISE = 10
export const HOLD = 0.6, ASIDE = [0.04, 0.38], AGAIN = 0.8   // seconds one has to tear loose from a throw; from when to when a step to the side saves one, and when the next one can come
export const HEAVY = 0.7, LYING = 0.55   // seconds in the air, and on the floor
/** What a button strikes. what: 'hit' or 'kick'; ahead, low, air, floor: how they stand; last: the blow this one follows at once, or -1. */
export function blowOf(what, { ahead, low, air, floor, last = -1 }) {
  if (floor) return what === 'kick' ? RISE : -1
  if (air) return FLY
  if (what === 'hit') return low ? UPPER : last === JAB ? CROSS : last === CROSS || ahead ? ELBOW : JAB
  return low ? SWEEP : last === CROSS ? ROUND_KICK : ahead ? BOOT : KICK
}
/** How a guard takes a blow, by what they do: 1 it holds, 0 it does not. And whether the blow finds them at all, y: how high they are. */
export const holds = (act, at) => +(act === GUARD && at !== 'low' || act === LOW && at === 'low'), finds = (act, at, y) => !((at === 'high' || at === 'grab') && (act === CROUCH || act === LOW) || at === 'low' && y > 0.45)
export const STAND = 20, GUARD = 21, CROUCH = 22, LOW = 23, LEAP = 24   // what a fighter does, as the page tells it
export const WIDE = 5, START = 1.6, FIRST = 2.6, ROUND = 45, WINS = 2, NEAR = 6   // half the ring, where they begin, seconds before the first blow, a round, rounds to win, from how far one can ask
/** What a guard is worth again, `since` seconds after it was worn down to v. */
export const guardOf = (v, since) => min(100, v + max(0, since - 0.8) * 25)
export const QUICK = 0.08, CHAIN = 0.45, THROWS = [0.6, 0.5, 0.4]   // how much sooner a blow lands that follows a jab or a cross; how long it can follow; THROWS: what a blow is still worth on somebody in the air: the first, the second, the third
const BROKEN = 1.1   // how long who lost their guard stands open
const WHITE = 1000, STREETS = 2000, READY = 1.8, OVER = 2.8, PATIENCE = 12, FAST = 7.5

/** players: all who are here; now(): seconds; send(p, ...): tells one of them at once; news(text, place): tells all who are in the same place. */
export function createDuels({ players, now, send, news }) {
  const all = []
  const here = p => players.includes(p) && p.gone && [WHITE, STREETS].includes(p.trip?.[0])
  const both = (d, ...m) => d.who.forEach(p => { if (players.includes(p)) send(p, 'duel', ...m) })
  const spot = (d, i) => { const [x, , z] = d.who[i].trip[1]; return max(-WIDE, min(WIDE, (x - d.x) * d.dx + (z - d.z) * d.dz)) }
  const fresh = () => ({ hp: 100, free: 0, stun: 0, up: 0, down: 0, blow: null, juggled: 0, guard: 100, kept: 0, chain: 0, last: -1, side: -9, floored: false })
  function begin(a, b) {
    // where they stand, but never at the book; the one who reads sits in the background
    let x = (a.trip[1][0] + b.trip[1][0]) / 2, z = (a.trip[1][2] + b.trip[1][2]) / 2, far = hypot(x, z)
    if (far < 0.1) { x = 0; z = far = 1 }
    const place = a.trip[0]; let k = min(44, max(16, far)) / far, way = 1
    if (place === STREETS) {   // across the nearest of the eight streets, or that side of the square. One looks on from the middle, where there is room
      const to = Math.round(Math.atan2(x, -z) / (Math.PI / 4)) * Math.PI / 4; k = min(200, max(10, far)) / far; x = Math.sin(to) * far; z = -Math.cos(to) * far; way = -1
    }
    const d = { place, who: [a, b], x: x * k, z: z * k, dx: way * z / far, dz: way * -x / far, won: [0, 0], n: 0, f: [fresh(), fresh()] }
    all.push(d); a.duel = b.duel = d; a.dare = b.dare = null
    d.who.forEach((p, i) => send(p, 'duel', 'go', i, d.who[1 - i].id, [a.name, b.name], [d.x, d.z, d.dx, d.dz].map(v => Math.round(v * 1000) / 1000)))
    round(d, FIRST)
  }
  function round(d, wait) { d.n++; d.f = [fresh(), fresh()]; d.hold = null; d.part = 'ready'; d.till = now() + wait; both(d, 'round', d.n, d.won) }
  function end(d, winner) {
    all.splice(all.indexOf(d), 1); for (const p of d.who) p.duel = null
    both(d, 'end', winner); if (winner >= 0) news(`${d.who[winner].name} won against ${d.who[1 - winner].name}`, d.place)
  }
  /** winner: 0, 1, or -1 when nobody was better. */
  function over(d, winner, how) { if (winner >= 0) d.won[winner]++; d.part = 'over'; d.till = now() + OVER; d.hold = null; d.f.forEach(f => { f.blow = null }); both(d, 'over', winner, d.won, how) }
  /** What a hit costs is told to both. up: 1 thrown up, 2 off their feet, 3 lying already; counter: it caught them while they struck. */
  const told = (d, i, guarded, up, kind, counter = 0) => both(d, 'hit', 1 - i, d.f.map(f => f.hp), guarded, up, kind, d.f.map(f => Math.round(guardOf(f.guard, now() - f.kept))), counter)
  const fall = (o, t) => { o.up = t + HEAVY; o.down = o.stun = o.up + LYING; o.floored = false }
  function land(d, i) {
    const f = d.f[i], o = d.f[1 - i], { kind } = f.blow, m = MOVES[kind], t = now(), act = d.who[1 - i].trip[2], y = d.who[1 - i].trip[1][1], flying = o.up > t, lies = !flying && o.down > t, aside = t - o.side
    f.blow = null
    if (abs(spot(d, i) - spot(d, 1 - i)) > m.far + 0.15) return
    if (lies) {   // on the floor only a low blow finds them, and only once
      if (m.at !== 'low' || o.floored) return
      o.floored = true; o.hp = max(0, o.hp - Math.ceil(m.hurt / 2)); told(d, i, 0, 3, kind); if (!o.hp) over(d, i, 'ko'); return
    }
    if (!flying && (!m.round && aside > ASIDE[0] && aside < ASIDE[1] || !finds(act, m.at, y))) return
    if (m.at === 'grab') {
      if (flying || y > 0.45 || o.stun > t) return
      if (o.blow?.kind === THROW) { o.blow = null; return loose(d) }   // both at once
      f.free = o.free = f.stun = o.stun = t + HOLD + 0.1; o.blow = null; d.hold = { by: i, till: t + HOLD }; return both(d, 'grab', i)
    }
    const able = o.stun <= t && o.free <= t && !flying
    let guarded = able ? holds(act, m.at) : 0, counter = 0
    if (guarded) { o.guard = guardOf(o.guard, t - o.kept) - m.wear; o.kept = t; if (o.guard <= 0) { guarded = 2; o.guard = 100; o.stun = t + BROKEN } else if (m.open) f.stun = t + m.open }   // nobody hides behind their arms for ever
    else {
      if (flying && o.juggled >= THROWS.length) return
      counter = +(!flying && !!o.blow)
      o.hp = max(0, o.hp - Math.round(m.hurt * (flying ? THROWS[o.juggled++] : counter ? 1.25 : 1))); o.blow = null; o.stun = t + m.stun + 0.12 * counter
      if (m.up || m.fell || flying) { if (!flying) o.juggled = m.up ? 0 : THROWS.length; fall(o, t) }
    }
    if (kind === JAB || kind === CROSS) { f.chain = t + CHAIN; f.last = kind }
    told(d, i, guarded, guarded ? 0 : flying || m.up ? 1 : m.fell ? 2 : 0, kind, counter)
    if (!o.hp) over(d, i, 'ko')
  }
  /** Out of a throw again: they stand apart. */
  function loose(d) { const t = now(); d.hold = null; for (const f of d.f) { f.blow = null; f.free = f.stun = t + 0.3 } both(d, 'loose') }
  function thrown(d) { const { by } = d.hold, t = now(), o = d.f[1 - by]; d.hold = null; o.hp = max(0, o.hp - MOVES[THROW].hurt); o.juggled = THROWS.length; fall(o, t); d.f[by].stun = 0; d.f[by].free = t + 0.45; told(d, by, 0, 2, THROW); if (!o.hp) over(d, by, 'ko') }
  return {
    all,
    /** p asks o for a fight; when o has asked already, it begins. */
    dare(p, o) {
      if (!o || o === p || p.duel || o.duel || !here(p) || !here(o) || p.trip[0] !== o.trip[0] || hypot(p.trip[1][0] - o.trip[1][0], p.trip[1][2] - o.trip[1][2]) > NEAR) return
      if (o.dare?.who === p && now() - o.dare.at < PATIENCE) return begin(o, p)
      if (p.dare?.who === o && now() - p.dare.at < 3) return
      p.dare = { who: o, at: now() }; send(o, 'duel', 'ask', p.id, p.name)
    },
    yield(p) { const d = p.duel; if (d) end(d, 1 - d.who.indexOf(p)) },
    /** p starts a blow. A little is given to who is far away. */
    strike(p, kind) {
      const d = p.duel, m = MOVES[kind], i = d?.who.indexOf(p), t = now(), f = d?.f[i]
      if (d?.part === 'fight' && !d.hold && f.blow && f.blow.at <= t + 0.06) land(d, i)   // the next one of a chain: their page has seen this one land already
      if (!d || !m || d.part !== 'fight') return
      if (d.hold) { if (kind === THROW && d.hold.by !== i) loose(d); return }
      const chained = t < f.chain && kind !== JAB && kind !== FLY && kind !== THROW && kind !== RISE, y = p.trip?.[1][1]
      if (m.after && !(chained && m.after.includes(f.last)) || kind === FLY && !(y > 0)) return
      if (kind === RISE) { if (t < f.up + 0.1 - 0.06 || t > f.down + 0.2 || f.stun > f.down) return; f.down = f.stun = t } else if (t < max(chained ? 0 : f.free, f.stun, f.down) - 0.06) return
      f.free = t + m.long; f.chain = 0; f.side = -9; f.blow = { kind, at: t + m.wind - (chained ? QUICK : 0) }; send(d.who[1 - i], 'duel', 'move', i, kind)
    },
    /** p steps out of the line. */
    step(p) {
      const d = p.duel, i = d?.who.indexOf(p), t = now(), f = d?.f[i]
      if (d?.part !== 'fight' || d.hold || t < max(f.free, f.stun, f.down) - 0.06 || t - f.side < AGAIN - 0.06 || p.trip?.[1][1] > 0.45) return
      f.side = t; f.free = t + 0.3; send(d.who[1 - i], 'duel', 'aside', i)
    },
    /** Where p says they are: no faster than legs go. was: the place before, or null. */
    moved(p, was) {
      const d = p.duel, t = now(), far = min(0.25, t - (p.steps ?? t)) * FAST + 0.4   // standing still saves up no leap
      p.steps = t
      if (d?.part !== 'fight' || !was || !p.trip) return
      const a = p.trip[1], x = a[0] - was[1][0], z = a[2] - was[1][2], went = hypot(x, z)
      if (went > far) { a[0] = was[1][0] + x / went * far; a[2] = was[1][2] + z / went * far }
    },
    update() {
      const t = now()
      for (const d of [...all]) {
        const gone = d.who.findIndex(p => !here(p) || p.trip[0] !== d.place)
        if (gone >= 0) end(d, here(d.who[1 - gone]) ? 1 - gone : -1)
        else if (d.part === 'ready') { if (t >= d.till) { d.part = 'fight'; d.till = t + ROUND; both(d, 'fight', ROUND) } }
        else if (d.part === 'over') { if (t >= d.till) { const best = d.won.findIndex(n => n >= WINS); if (best >= 0 || d.n >= 5) end(d, best >= 0 ? best : d.won[0] === d.won[1] ? -1 : +(d.won[1] > d.won[0])); else round(d, READY) } }
        else {
          if (d.hold && t >= d.hold.till) thrown(d)
          const due = d.hold || d.part !== 'fight' ? [] : [0, 1].filter(i => d.f[i].blow && d.f[i].blow.at <= t).sort((a, b) => d.f[a].blow.at - d.f[b].blow.at)
          for (const i of due) if (d.part === 'fight' && !d.hold && d.f[i].blow) land(d, i)
          if (d.part === 'fight' && t >= d.till) over(d, d.f[0].hp === d.f[1].hp ? -1 : +(d.f[1].hp > d.f[0].hp), 'time')
        }
      }
    },
  }
}
