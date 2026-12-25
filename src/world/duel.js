// Two in the white world or on the streets of the manga world, one against the other, seen from the side. The page moves its own fighter and says which blow it starts; whether it lands, and what it costs, is decided here.
const { abs, hypot, max, min } = Math
/** wind: seconds until it lands; long: until one can do something else; far: how far it reaches; hurt: of 100; stun: how long who is hit can do nothing; push: how fast they slide back; wear: what it takes from a guard of 100. A high blow goes over who crouches, a low one has to be guarded crouching or jumped over, one from above has to be guarded standing. */
export const MOVES = [
  { wind: 0.12, long: 0.36, far: 1.95, hurt: 6, stun: 0.27, push: 2.4, wear: 12, at: 'high' },              // punch
  { wind: 0.27, long: 0.68, far: 2.4, hurt: 13, stun: 0.42, push: 5, wear: 34, at: 'mid' },                  // kick
  { wind: 0.26, long: 0.66, far: 2.2, hurt: 8, stun: 0.36, push: 2.6, wear: 22, at: 'low' },                   // sweep: crouch and kick
  { wind: 0.2, long: 0.82, far: 1.8, hurt: 11, stun: 0.95, push: 2.2, wear: 40, at: 'mid', up: true },       // uppercut: crouch and punch. Throws them up, and they can be hit on the way down
  { wind: 0.12, long: 0.5, far: 2.2, hurt: 9, stun: 0.42, push: 3.4, wear: 26, at: 'above' },        // flying kick: jump and strike
]
export const FLY = 4   // the blow that is struck in the air
/** How a guard takes a blow, by what they do: 1 it holds, 0 it does not. And whether the blow finds them at all, y: how high they are. */
export const holds = (act, at) => +(act === GUARD && at !== 'low' || act === LOW && at === 'low'), finds = (act, at, y) => !(at === 'high' && (act === CROUCH || act === LOW) || at === 'low' && y > 0.45)
export const STAND = 20, GUARD = 21, CROUCH = 22, LOW = 23, LEAP = 24   // what a fighter does, as the page tells it
export const WIDE = 5, START = 1.6, FIRST = 2.6, ROUND = 45, WINS = 2, NEAR = 6   // half the ring, where they begin, seconds before the first blow, a round, rounds to win, from how far one can ask
/** What a guard is worth again, `since` seconds after it was worn down to v. */
export const guardOf = (v, since) => min(100, v + max(0, since - 0.8) * 25)
export const QUICK = 0.12
const BROKEN = 1.1, CHAIN = 0.45   // how long who lost their guard stands open; how long a punch that landed may go on into another blow, and how much sooner that one lands
const WHITE = 1000, STREETS = 2000, READY = 1.8, OVER = 2.8, PATIENCE = 12, FAST = 7.5, HEAVY = 0.7, LYING = 0.55

/** players: all who are here; now(): seconds; send(p, ...): tells one of them at once; news(text, place): tells all who are in the same place. */
export function createDuels({ players, now, send, news }) {
  const all = []
  const here = p => players.includes(p) && p.gone && [WHITE, STREETS].includes(p.trip?.[0])
  const both = (d, ...m) => d.who.forEach(p => { if (players.includes(p)) send(p, 'duel', ...m) })
  const spot = (d, i) => { const [x, , z] = d.who[i].trip[1]; return max(-WIDE, min(WIDE, (x - d.x) * d.dx + (z - d.z) * d.dz)) }
  const fresh = () => ({ hp: 100, free: 0, stun: 0, up: 0, down: 0, blow: null, juggled: 0, guard: 100, kept: 0, chain: 0 })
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
  function round(d, wait) { d.n++; d.f = [fresh(), fresh()]; d.part = 'ready'; d.till = now() + wait; both(d, 'round', d.n, d.won) }
  function end(d, winner) {
    all.splice(all.indexOf(d), 1); for (const p of d.who) p.duel = null
    both(d, 'end', winner); if (winner >= 0) news(`${d.who[winner].name} won against ${d.who[1 - winner].name}`, d.place)
  }
  /** winner: 0, 1, or -1 when nobody was better. */
  function over(d, winner, how) { if (winner >= 0) d.won[winner]++; d.part = 'over'; d.till = now() + OVER; d.f.forEach(f => { f.blow = null }); both(d, 'over', winner, d.won, how) }
  function land(d, i) {
    const f = d.f[i], o = d.f[1 - i], { kind } = f.blow, m = MOVES[kind], t = now(), act = d.who[1 - i].trip[2], y = d.who[1 - i].trip[1][1], flying = o.up > t
    f.blow = null
    if (abs(spot(d, i) - spot(d, 1 - i)) > m.far + 0.15 || o.down > t && !flying) return
    const able = o.stun <= t && o.free <= t && !flying
    if (!flying && !finds(act, m.at, y)) return
    let guarded = able ? holds(act, m.at) : 0
    if (guarded) { o.guard = guardOf(o.guard, t - o.kept) - m.wear; o.kept = t; if (o.guard <= 0) { guarded = 2; o.guard = 100; o.stun = t + BROKEN } }   // nobody hides behind their arms for ever
    else {
      if (flying && ++o.juggled > 3) return
      o.hp = max(0, o.hp - (flying ? Math.ceil(m.hurt / 2) : m.hurt)); o.blow = null; o.stun = t + m.stun
      if (m.up || flying) { o.up = t + HEAVY; o.down = o.stun = o.up + LYING; if (!flying) o.juggled = 0 }
      if (!kind) f.chain = t + CHAIN
    }
    both(d, 'hit', 1 - i, d.f.map(f => f.hp), guarded, !guarded && (m.up || flying) ? 1 : 0, kind, d.f.map(f => Math.round(guardOf(f.guard, t - f.kept))))
    if (!o.hp) over(d, i, 'ko')
  }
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
    /** p starts a blow. */
    strike(p, kind) {
      const d = p.duel, m = MOVES[kind], i = d?.who.indexOf(p), t = now(), f = d?.f[i]
      if (d?.part === 'fight' && f.blow && f.blow.at <= t + 0.06) land(d, i)   // the next one of a chain: their page has seen this one land already
      const chained = kind && kind !== FLY && t < f?.chain
      if (!m || d?.part !== 'fight' || t < max(chained ? 0 : f.free, f.stun, f.down) - 0.06 || kind === FLY && !(p.trip?.[1][1] > 0)) return   // a little is given to who is far away
      f.free = t + m.long; f.chain = 0; f.blow = { kind, at: t + m.wind - (chained ? QUICK : 0) }; send(d.who[1 - i], 'duel', 'move', i, kind)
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
          const due = [0, 1].filter(i => d.f[i].blow && d.f[i].blow.at <= t).sort((a, b) => d.f[a].blow.at - d.f[b].blow.at)
          for (const i of due) if (d.part === 'fight' && d.f[i].blow) land(d, i)
          if (d.part === 'fight' && t >= d.till) over(d, d.f[0].hp === d.f[1].hp ? -1 : +(d.f[1].hp > d.f[0].hp), 'time')
        }
      }
    },
  }
}
