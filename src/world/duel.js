// Two in the white world or on the streets of the manga world, one against the other, seen from the side. The page moves its own fighter and says which blow it starts; whether it lands, and what it costs, is decided here.
const { abs, hypot, max, min } = Math
/** wind: seconds until it lands; long: until one can do something else; far: how far it reaches; hurt: of 100; stun: how long who is hit can do nothing; push: how fast they slide back; at: a high blow goes over who crouches, a middle one finds them, a low one has to be guarded crouching or jumped over, one from above has to be guarded standing, a soft one any guard stops.
 *  up: throws them up, and they can be hit on the way down; catch: does so when it catches them striking; fell: throws them on their back; round: goes round, so that a step to the side does not help; open: how long who struck it stands open when it was guarded; hop: off the ground with it; rage: only once in a round, by who has little left. */
export const MOVES = [
  { wind: 0.12, long: 0.36, far: 1.95, hurt: 5, stun: 0.3, push: 1.6, at: 'high' },                                      // 1: left jab
  { wind: 0.25, long: 0.62, far: 2.3, hurt: 11, stun: 0.42, push: 4, at: 'mid' },                                        // 3: side kick
  { wind: 0.36, long: 0.85, far: 2.2, hurt: 11, stun: 0.4, push: 2.6, at: 'low', fell: true, round: true, open: 0.5 },   // db+4: sweep
  { wind: 0.25, long: 0.6, far: 1.85, hurt: 12, stun: 0.95, push: 1.6, at: 'mid', up: true, open: 0.5 },                 // df+2: uppercut
  { wind: 0.12, long: 0.5, far: 2.2, hurt: 10, stun: 0.42, push: 3.4, at: 'above' },                                     // a kick out of a jump
  { wind: 0.17, long: 0.46, far: 2.1, hurt: 7, stun: 0.34, push: 2, at: 'high' },                                        // 2: right straight
  { wind: 0.24, long: 0.6, far: 2, hurt: 11, stun: 0.42, push: 5, at: 'mid', catch: true },                              // b+2, 1,2,1: elbow
  { wind: 0.38, long: 0.9, far: 2.9, hurt: 16, stun: 0.5, push: 7, at: 'mid', fell: true, open: 0.15 },                  // f+4: long boot
  { wind: 0.34, long: 0.85, far: 2.35, hurt: 15, stun: 0.5, push: 4, at: 'high', fell: true, round: true, open: 0.2 },   // b+4, 1,2,4: spinning kick
  { wind: 0.2, long: 0.7, far: 1.5, hurt: 16, stun: 0.5, push: 3, at: 'grab', fell: true },                              // 1+3: throw
  { wind: 0.28, long: 0.7, far: 2.1, hurt: 8, stun: 0.4, push: 5, at: 'mid' },                                           // from the floor
  { wind: 0.19, long: 0.58, far: 2.25, hurt: 9, stun: 0.4, push: 2.4, at: 'high', catch: true },                         // 4: high kick
  { wind: 0.2, long: 0.44, far: 1.95, hurt: 6, stun: 0.32, push: 1.6, at: 'mid' },                                       // df+1: blow to the body
  { wind: 0.21, long: 0.54, far: 2.2, hurt: 8, stun: 0.36, push: 2.6, at: 'mid' },                                       // df+3, df+4: front kick
  { wind: 0.15, long: 0.4, far: 1.8, hurt: 4, stun: 0.3, push: 1.4, at: 'soft' },                                        // d+1: jab from a crouch
  { wind: 0.27, long: 0.6, far: 2.1, hurt: 6, stun: 0.32, push: 1.4, at: 'low', open: 0.25 },                            // d+3, d+4: low kick
  { wind: 0.27, long: 0.72, far: 1.95, hurt: 13, stun: 0.95, push: 1.6, at: 'mid', up: true, open: 0.5, hop: 4.6 },      // uf+4: hop kick
  { wind: 0.26, long: 0.75, far: 2.6, hurt: 15, stun: 0.5, push: 6, at: 'mid', fell: true, open: 0.25 },                 // f,f+2: lunging fist
  { wind: 0.36, long: 0.85, far: 3, hurt: 18, stun: 0.5, push: 7, at: 'mid', fell: true, open: 0.1, hop: 4 },            // f,f+3, f,f+4: flying side kick
  { wind: 0.24, long: 0.7, far: 1.9, hurt: 13, stun: 0.5, push: 8, at: 'mid', fell: true, open: 0.35 },                  // 1+2: both palms
  { wind: 0.23, long: 0.6, far: 2.05, hurt: 9, stun: 0.42, push: 3, at: 'high', round: true },                           // b+1: back of the fist
  { wind: 0.2, long: 0.7, far: 1.5, hurt: 16, stun: 0.5, push: 3, at: 'grab', fell: true },                              // 2+4: throw over the shoulder
  { wind: 0.33, long: 1.1, far: 2.7, hurt: 32, stun: 0.6, push: 8, at: 'mid', fell: true, open: 0.8, rage: true },       // df+1+2: with the last strength
]
export const JAB = 0, KICK = 1, SWEEP = 2, UPPER = 3, FLY = 4, CROSS = 5, ELBOW = 6, BOOT = 7, ROUND_KICK = 8, THROW = 9, RISE = 10, HIGH = 11, BODY = 12, FRONT = 13, DUCKED = 14, SHIN = 15, HOPKICK = 16, LUNGE = 17, FLYING = 18, PALMS = 19, BACKFIST = 20, SHOULDER = 21, RAGE = 22
export const HOLD = 0.6, ASIDE = [0.04, 0.38], AGAIN = 0.5   // seconds one has to tear loose from a throw; from when to when a step to the side saves one, and when the next one can come
export const HEAVY = 0.7, LYING = 0.55   // seconds in the air, and on the floor
/** What can follow a blow at once, before one stands again: the strings. A jab follows a jab only once. */
export const NEXT = { [JAB]: [JAB, CROSS, KICK, HIGH], [CROSS]: [ELBOW, KICK, ROUND_KICK], [BODY]: [CROSS], [FRONT]: [HIGH], [SHIN]: [HIGH], [BACKFIST]: [CROSS] }
/** Two buttons at once: what the first one began is dropped for it. */
export const BOTH = [THROW, SHOULDER, PALMS, RAGE], LIMBS = [JAB, CROSS, KICK, HIGH, BODY, FRONT, DUCKED, SHIN, ELBOW, BOOT, BACKFIST, SWEEP, UPPER, ROUND_KICK, LUNGE, FLYING, HOPKICK]
/** What a button strikes. what: 1 and 2 the left and the right fist, 3 and 4 the left and the right foot, 12, 13 and 24 two at once; dir: where the stick is, as seen by who strikes: '', f, b, d, u and what lies between; dash: just after f, f; rising: just up from a crouch; air, floor: how they are; last: the blow this one follows at once, or -1; rage: they have it. */
export function blowOf(what, { dir = '', dash, rising, air, floor, last = -1, rage } = {}) {
  const foot = what === 3 || what === 4
  if (floor) return foot ? RISE : -1
  if (air) return what > 4 ? -1 : FLY
  if (what === 13) return THROW
  if (what === 24) return SHOULDER
  if (what === 12) return rage ? RAGE : PALMS
  if (last === JAB && !/^[db]/.test(dir)) return [, JAB, CROSS, KICK, HIGH][what]
  if (last === CROSS && !/^[db]/.test(dir)) return [, ELBOW, -1, KICK, ROUND_KICK][what]
  if (last === BODY && what === 2 || last === BACKFIST && what === 2) return CROSS
  if ((last === FRONT || last === SHIN) && what === 4) return HIGH
  if (dir[0] === 'u') return foot ? HOPKICK : what === 1 ? JAB : CROSS
  if (dash && !/^[db]/.test(dir)) return foot ? FLYING : LUNGE
  if (rising && dir[0] !== 'd') return foot ? FRONT : what === 2 ? UPPER : BODY
  if (dir === 'df') return foot ? FRONT : what === 2 ? UPPER : BODY
  if (dir === 'db' && what === 4) return SWEEP
  if (dir[0] === 'd') return foot ? SHIN : DUCKED
  if (dir === 'b') return [, BACKFIST, ELBOW, KICK, ROUND_KICK][what]
  if (dir === 'f') return [, JAB, CROSS, KICK, BOOT][what]
  return [, JAB, CROSS, KICK, HIGH][what]
}
/** Which button tears one loose from a throw: the fist it began with. */
export const loosens = kind => kind === SHOULDER ? 2 : 1
/** How a guard takes a blow, by what they do: 1 it holds, 0 it does not. And whether the blow finds them at all, y: how high they are. */
export const holds = (act, at) => +(act === GUARD && at !== 'low' || act === LOW && (at === 'low' || at === 'soft')), finds = (act, at, y) => !((at === 'high' || at === 'grab') && (act === CROUCH || act === LOW) || at === 'low' && y > 0.45)
export const STAND = 20, GUARD = 21, CROUCH = 22, LOW = 23, LEAP = 24   // what a fighter does, as the page tells it
export const WIDE = 5, START = 1.6, FIRST = 2.6, ROUND = 60, WINS = 3, NEAR = 6   // half the ring, where they begin, seconds before the first blow, a round, rounds to win, from how far one can ask
export const WAIT = 45, FURY = 25   // seconds a fight waits for somebody whose line broke; from how little on the last strength comes
export const QUICK = 0.08, CHAIN = 0.45, THROWS = [0.7, 0.6, 0.5, 0.4, 0.3]   // how much sooner a blow lands that follows another in a string; how long it can follow; THROWS: what a blow is still worth on somebody in the air: the first, the second and so on
const WHITE = 1000, STREETS = 2000, READY = 1.8, OVER = 2.8, PATIENCE = 12, FAST = 9.5, SILENT = 4   // SILENT: seconds without a word, and somebody counts as away

/** players: all who are here; now(): seconds; send(p, ...): tells one of them at once; news(text, place): tells all who are in the same place. */
export function createDuels({ players, now, send, news }) {
  const all = []
  /** Their line broke, or their page sleeps. */
  const away = p => !players.includes(p) || now() - (p.heard ?? now()) > SILENT
  const here = p => players.includes(p) && p.gone && [WHITE, STREETS].includes(p.trip?.[0])
  const both = (d, ...m) => d.who.forEach(p => { if (players.includes(p)) send(p, 'duel', ...m) })
  const spot = (d, i) => { const [x, , z] = d.who[i].trip[1]; return max(-WIDE, min(WIDE, (x - d.x) * d.dx + (z - d.z) * d.dz)) }
  const fresh = () => ({ hp: 100, free: 0, stun: 0, up: 0, down: 0, blow: null, juggled: 0, chain: 0, last: -1, twice: false, side: -9, floored: false, spent: false })
  function begin(a, b) {
    // where they stand, but never at the book; the one who reads sits in the background
    let x = (a.trip[1][0] + b.trip[1][0]) / 2, z = (a.trip[1][2] + b.trip[1][2]) / 2, far = hypot(x, z)
    if (far < 0.1) { x = 0; z = far = 1 }
    const place = a.trip[0]; let k = min(44, max(16, far)) / far, way = 1
    if (place === STREETS) {   // across the nearest of the eight streets, or that side of the square. One looks on from the middle, where there is room
      const to = Math.round(Math.atan2(x, -z) / (Math.PI / 4)) * Math.PI / 4; k = min(200, max(10, far)) / far; x = Math.sin(to) * far; z = -Math.cos(to) * far; way = -1
    }
    const d = { place, who: [a, b], x: x * k, z: z * k, dx: way * z / far, dz: way * -x / far, won: [0, 0], n: 0, f: [fresh(), fresh()], keys: [a.key, b.key], names: [a.name, b.name], wait: null, long: ROUND }
    all.push(d); a.duel = b.duel = d; a.dare = b.dare = null; a.heard = b.heard = undefined
    d.who.forEach((_, i) => begun(d, i)); round(d, FIRST)
  }
  const begun = (d, i) => send(d.who[i], 'duel', 'go', i, d.who[1 - i].id, d.names, [d.x, d.z, d.dx, d.dz].map(v => Math.round(v * 1000) / 1000))
  function round(d, wait) { d.n++; d.long = ROUND; d.f = [fresh(), fresh()]; d.hold = null; d.part = 'ready'; d.till = now() + wait; both(d, 'round', d.n, d.won) }
  /** One of them is away: nothing goes on, and nobody has won by it. */
  function pause(d, i) { d.wait = { part: d.part, left: max(1, d.till - now()), till: now() + WAIT }; d.part = 'wait'; d.hold = null; both(d, 'wait', i, WAIT) }
  /** Both are there again: from where they stood, after a moment to get ready. */
  function resume(d) {
    const { part, left } = d.wait; d.wait = null
    if (part === 'over') { d.part = 'over'; d.till = now() + 1; return }
    if (part === 'fight') d.long = left
    d.f = d.f.map(f => ({ ...fresh(), hp: f.hp, spent: f.spent })); d.part = 'ready'; d.till = now() + READY; both(d, 'round', d.n, d.won, d.f.map(f => f.hp))
  }
  function end(d, winner, why) {
    all.splice(all.indexOf(d), 1); for (const p of d.who) p.duel = null
    both(d, 'end', winner, why); if (winner >= 0) news(`${d.names[winner]} won against ${d.names[1 - winner]}`, d.place)
  }
  /** winner: 0, 1, or -1 when nobody was better. */
  function over(d, winner, how) { if (winner >= 0) d.won[winner]++; d.part = 'over'; d.till = now() + OVER; d.hold = null; d.f.forEach(f => { f.blow = null }); both(d, 'over', winner, d.won, how) }
  /** What a hit costs is told to both. up: 1 thrown up, 2 off their feet, 3 lying already; counter: it caught them while they struck. */
  const told = (d, i, guarded, up, kind, counter = 0) => both(d, 'hit', 1 - i, d.f.map(f => f.hp), guarded, up, kind, [100, 100], counter)   // [100, 100]: what older pages take for the guards
  const fall = (o, t) => { o.up = t + HEAVY; o.down = o.stun = o.up + LYING; o.floored = false }
  function land(d, i) {
    const f = d.f[i], o = d.f[1 - i], { kind } = f.blow, m = MOVES[kind], t = now(), act = d.who[1 - i].trip[2], y = d.who[1 - i].trip[1][1], flying = o.up > t, lies = !flying && o.down > t, aside = t - o.side
    f.blow = null; if (NEXT[kind]) { f.chain = t + CHAIN; f.last = kind }   // a string goes on even when it hits nothing
    if (abs(spot(d, i) - spot(d, 1 - i)) > m.far + 0.15) return
    if (lies) {   // on the floor only a low blow finds them, and only once
      if (m.at !== 'low' || o.floored) return
      o.floored = true; o.hp = max(0, o.hp - Math.ceil(m.hurt / 2)); told(d, i, 0, 3, kind); if (!o.hp) over(d, i, 'ko'); return
    }
    if (!flying && (!m.round && aside > ASIDE[0] && aside < ASIDE[1] || !finds(act, m.at, y))) return
    if (m.at === 'grab') {
      if (flying || y > 0.45 || o.stun > t) return
      if (MOVES[o.blow?.kind]?.at === 'grab') { o.blow = null; return loose(d) }   // both at once
      f.free = o.free = f.stun = o.stun = t + HOLD + 0.1; o.blow = null; d.hold = { by: i, kind, till: t + HOLD, tried: false }; return both(d, 'grab', i, kind)
    }
    const able = o.stun <= t && o.free <= t && !flying
    const guarded = able ? holds(act, m.at) : 0; let counter = 0
    if (guarded) { if (m.open) f.stun = t + m.open }
    else {
      if (flying && o.juggled >= THROWS.length) return
      counter = +(!flying && !!o.blow)
      o.hp = max(0, o.hp - Math.round(m.hurt * (flying ? THROWS[o.juggled++] : counter ? 1.2 : 1) * (f.hp <= FURY ? 1.1 : 1))); o.blow = null; o.stun = t + m.stun + 0.12 * counter
      const up = m.up || counter && m.catch; if (up || m.fell || flying) { if (!flying) o.juggled = up ? 0 : THROWS.length; fall(o, t) }
    }
    told(d, i, guarded, guarded ? 0 : flying || m.up || counter && m.catch ? 1 : m.fell ? 2 : 0, kind, counter)
    if (!o.hp) over(d, i, 'ko')
  }
  /** Out of a throw again: they stand apart. */
  function loose(d) { const t = now(); d.hold = null; for (const f of d.f) { f.blow = null; f.free = f.stun = t + 0.3 } both(d, 'loose') }
  function thrown(d) { const { by, kind } = d.hold, t = now(), o = d.f[1 - by]; d.hold = null; o.hp = max(0, o.hp - MOVES[THROW].hurt); o.juggled = THROWS.length; fall(o, t); d.f[by].stun = 0; d.f[by].free = t + 0.45; told(d, by, 0, 2, kind); if (!o.hp) over(d, by, 'ko') }
  return {
    all,
    /** p asks o for a fight; when o has asked already, it begins. */
    dare(p, o) {
      if (!o || o === p || p.duel || o.duel || !here(p) || !here(o) || p.trip[0] !== o.trip[0] || hypot(p.trip[1][0] - o.trip[1][0], p.trip[1][2] - o.trip[1][2]) > NEAR) return
      if (o.dare?.who === p && now() - o.dare.at < PATIENCE) return begin(o, p)
      if (p.dare?.who === o && now() - p.dare.at < 3) return
      p.dare = { who: o, at: now() }; send(o, 'duel', 'ask', p.id, p.name)
    },
    /** Giving up. Who has waited for the other one may go, and nobody has lost. */
    yield(p) { const d = p.duel; if (d) end(d, d.wait ? -1 : 1 - d.who.indexOf(p), d.wait ? 'away' : 'gave up') },
    /** Somebody is here again after their line broke. Returns whether a fight waited for them. */
    back(p) {
      const d = p.key && !p.duel && all.find(d => d.place === p.trip?.[0] && d.keys.some((k, i) => k === p.key && !players.includes(d.who[i]))), i = d ? d.keys.indexOf(p.key) : -1
      if (!d) return false
      if (!d.wait) pause(d, i)
      d.who[i].duel = null; d.who[i] = p; p.duel = d; p.dare = null; p.heard = undefined
      d.who.forEach((q, k) => { if (players.includes(q)) begun(d, k) }); if (away(d.who[1 - i])) send(p, 'duel', 'wait', 1 - i, Math.ceil(d.wait.till - now())); return true
    },
    /** Their page is awake, and hears whether it is still in a fight. */
    awake(p) { p.heard = now(); if (p.trip) send(p, 'duel', p.duel ? 'here' : 'none') },
    /** p starts a blow. A little is given to who is far away. */
    strike(p, kind) {
      const d = p.duel, m = MOVES[kind], i = d?.who.indexOf(p), t = now(), f = d?.f[i]
      const swap = BOTH.includes(kind) && !!f?.blow && LIMBS.includes(f.blow.kind) && t - f.blow.from < 0.1
      if (d?.part === 'fight' && !d.hold && !swap && f.blow && f.blow.at <= t + 0.06) land(d, i)   // the next one of a chain: their page has seen this one land already
      if (!d || !m || d.part !== 'fight') return
      if (d.hold) { if (d.hold.by !== i && !d.hold.tried && (kind === JAB || kind === CROSS)) { d.hold.tried = true; if (kind === (loosens(d.hold.kind) === 2 ? CROSS : JAB)) loose(d) } return }   // one try, with the right hand
      const chained = t < f.chain && NEXT[f.last].includes(kind) && !(kind === JAB && f.twice), y = p.trip?.[1][1]
      if (kind === FLY && !(y > 0) || m.rage && (f.spent || f.hp > FURY)) return
      if (kind === RISE) { if (t < f.up + 0.1 - 0.06 || t > f.down + 0.2 || f.stun > f.down) return; f.down = f.stun = t } else if (t < max(chained || swap ? 0 : f.free, f.stun, f.down) - 0.06) return
      f.free = t + m.long; f.chain = 0; f.twice = chained && kind === JAB; f.side = -9; if (m.rage) f.spent = true; f.blow = { kind, from: t, at: t + m.wind - (chained ? QUICK : 0) }; send(d.who[1 - i], 'duel', 'move', i, kind)
    },
    /** p steps out of the line. way: -1 away from who looks on, 1 toward them. */
    step(p, way) {
      const d = p.duel, i = d?.who.indexOf(p), t = now(), f = d?.f[i]
      if (d?.part !== 'fight' || d.hold || t < max(f.free, f.stun, f.down) - 0.06 || t - f.side < AGAIN - 0.06 || p.trip?.[1][1] > 0.45) return
      f.side = t; f.free = t + 0.3; send(d.who[1 - i], 'duel', 'aside', i, way === -1 ? -1 : 1)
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
        const lost = d.who.findIndex(away), gone = d.who.findIndex(p => !away(p) && (!here(p) || p.trip[0] !== d.place))
        if (gone >= 0) end(d, d.wait || lost >= 0 ? -1 : 1 - gone, 'left')
        else if (lost >= 0) { if (!d.wait) pause(d, lost); else if (t > d.wait.till) end(d, -1, 'away') }
        else if (d.wait) resume(d)
        else if (d.part === 'ready') { if (t >= d.till) { d.part = 'fight'; d.till = t + d.long; both(d, 'fight', Math.ceil(d.long)) } }
        else if (d.part === 'over') { if (t >= d.till) { const best = d.won.findIndex(n => n >= WINS); if (best >= 0 || d.n >= WINS * 2 + 1) end(d, best >= 0 ? best : d.won[0] === d.won[1] ? -1 : +(d.won[1] > d.won[0])); else round(d, READY) } }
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
