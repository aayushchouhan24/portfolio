// The last chapter: Orochimaru in his hideout, and everybody who has a part in it. mobs.js runs the fights as always; this says who stands where, who turns into whom and when it is over.
import { HIDEOUT, inHideout } from './hideout.js'

/** What is said, by whom. Each is recorded under v.last<name>.<what>. */
export const SAID = {
  sasuke: { met: "You're late, Naruto.", joins: 'Fine. We end him together.', free: 'Get out... of my head!', kirin: 'Vanish with the thunder. Kirin!' },
  orochimaru: { met: 'Visitors. How delightful.', roof: "Let's have some fresh air!", calls: 'Rise, Hokage of the past!', takes: 'Sasuke... your body is mine!', taken: 'At last, these eyes!', dies: 'No! I cannot die!' },
  kabuto: { met: 'Lord Orochimaru is busy. Play with me.', falls: 'Impossible...' },
  sakura: { met: 'Leave Kabuto to us!', heals: "Sasuke, hold still, I'll heal you!", falls: 'Sasuke... why...' },
  sai: { met: "I'll paint his ending.", falls: "I'm down... keep going." },
  naruto: { met: "Sasuke... this time I'm bringing you home!", shouts: 'Get out of his body, Orochimaru!', done: 'Welcome back, Sasuke.' },
  hashirama: { met: 'Forgive me. My body is not my own.', falls: 'Thank you. I can rest.' },
  tobirama: { met: "Defend yourself. I can't hold back.", falls: 'Well fought.' },
}
/** Down to how much of his health each part of the fight goes. In the third he stays above it until the two he called have fallen. */
const ENDS = { 1: 0.8, 2: 0.1, 3: 0.5, 4: 0.1, 5: 0.2 }
const PATIENCE = 180   // seconds he waits outside for somebody who stays below: others want to fight him too
const LAIR = { name: 'orochimaru', at: HIDEOUT.boss, wake: 26, open: true, look: HIDEOUT.look }

/** stage: what this needs of mobs.js, see there. */
export function createFinale(stage) {
  const { list, add, fx, sfx, beside, full } = stage, { hall, side, gate, seal, breach, door } = HIDEOUT
  let run = null, open = null, torn = null   // run: the fight that goes on, open: whether the way down is there, torn: what was where the roof is gone
  const alive = m => m && list.includes(m) && m.pos.y > -5 && !m.dying, who = name => run?.cast.find(m => m.name === name && alive(m)), after = (secs, does) => run.queue.push([Math.max(stage.now(), run.queue.at(-1)?.[0] || 0) + secs, does])
  const played = name => run.players.some(p => stage.part(p) === name)   // by a friend: then they are not here themselves, and only in a film somebody stands in for them
  const say = (m, what, as = m?.name) => { if (!m && !(as && played(as))) return; const words = SAID[as][what]; if (m) { m.says = words; m.speech = 4; m.quoted = stage.now() + 4 } for (const p of run.players) p.tell('sfx', `v.last${as}.${what}`), p.tell('line', `${as[0].toUpperCase() + as.slice(1)}: ${words}`, 1) }
  const gone = (m, el = 7) => { if (alive(m)) { fx('burst', m.pos.x, m.pos.y + 0.8, m.pos.z, el, 0.8); drop(m) } }
  /** Out of the world at once. */
  const drop = m => { m.hid = false; m.pos.y = -9; if (list.includes(m)) list.splice(list.indexOf(m), 1) }
  /** Somebody comes in near a place. hunts: whom they go for. */
  const enter = (name, at, more) => { const m = add(name, at.x, at.y, at.z, { part: true, home: [at.x, at.y, at.z], speech: 0, ...more }); beside(m, { pos: at, half: 0.3 }, 1, 4, m.kind.el ?? 7); m.home = m.pos.toArray(); run.cast.push(m); return m }
  /** One of the three for a film, whoever plays them. */
  const role = (name, at) => who(name) || (played(name) ? enter(name, at, { hunts: [], double: true }) : null)
  const moves = (m, at, hunts) => { if (!alive(m)) return; beside(m, { pos: at, half: 1 }, 2, 6, 7); m.home = m.pos.toArray(); m.hunts = hunts }

  /** Somebody stands at a place and looks at another one, and does nothing else for so many seconds. */
  const poses = (m, at, to, secs) => { if (!m) return; m.pos.copy(at); m.high = at.y; m.v.set(0, 0, 0); m.home = at.toArray(); m.numb = secs; m.act = null; m.cast = false; m.yaw = Math.atan2(-(to.x - at.x), -(to.z - at.z)) }
  /** A place about so far from another one, as level as can be, with nothing in between. way: where to look first. */
  const open_ = (from, far, way = Math.PI, not = null) => {
    let best = null, least = Infinity
    for (let i = 0; i < 16; i++) { const a = way + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 8, x = from.x + Math.cos(a) * far, z = from.z + Math.sin(a) * far, y = stage.ground(x, z); let bad = Math.abs(y - from.y) * 2 + i * 0.1 + (not && Math.hypot(x - not.x, z - not.z) < 3 ? 99 : 0); for (let k = 0.1; k <= 1; k += 0.1) for (const h of [0.4, 1.5, 2.6]) if (!stage.soft(from.x + (x - from.x) * k, from.y + (y - from.y) * k + h, from.z + (z - from.z) * k)) bad += 1.5; if (bad < least) { least = bad; best = from.clone().set(x, y, z) } }
    return best
  }
  /** Somebody runs along a line of places, in so many seconds. */
  const runs = (m, way, secs) => { if (!alive(m)) return; const long = [0]; for (let i = 1; i < way.length; i++) long.push(long[i - 1] + way[i].distanceTo(way[i - 1])); m.led = { way, long, secs, done: 0 } }
  /** Up the rubble that hideout.js lays like a winding stair, from where he stands. */
  const stair = from => { const way = [from.clone()]; for (let n = 1; n < 21; n++) { const a = n / 22 * Math.PI * 2 - Math.PI; way.push(from.clone().set(hall.x + 0.5 + Math.cos(a) * 3.6, hall.y + 1 + n, hall.z + 0.5 + Math.sin(a) * 3.6)) } return way }
  /** One leap out of the hole and over it. */
  const leap = (from, to) => Array.from({ length: 13 }, (_, i) => { const at = from.clone().lerp(to, i / 12); at.y += Math.sin(i / 12 * Math.PI) * 3.5; return at })
  /** The film runs, see game/scenes.js: nobody is hurt and nobody moves but those who are told to. */
  const films = (name, secs, ...a) => { const { boss } = run; boss.guarded = true; boss.act = null; for (const m of [...run.cast, boss]) if (alive(m)) { m.numb = secs; m.act = null } run.till = stage.now() + secs; stage.scene(run.players, secs, name, ...a) }
  const xyz = p => [p.x, p.y, p.z]
  /** Where a film up there begins: he may have gone after somebody into the depth, or into the water. */
  const above = m => Math.abs(m.pos.y - run.up.y) > 2 || Math.hypot(m.pos.x - hall.x - 10, m.pos.z - hall.z) > 9 || Math.hypot(m.pos.x - hall.x, m.pos.z - hall.z) < 9 ? run.up.clone() : m.pos.clone().setY(run.up.y)

  /** Who of those who began it is here now. Whose line broke comes back as somebody new with the same key, takes their own place again, and is who they played. */
  function present() {
    const here = stage.players(); run.all = run.all.map(p => { const same = !here.includes(p) && p.key && here.find(o => o.key === p.key); if (!same) return p; if (run.cast_.get(p.key)) stage.plays(same, run.cast_.get(p.key)); stage.borrow(same); return same })
    for (const p of run.boss.side || []) if (here.includes(p) && !run.all.includes(p)) run.all.push(p)
    run.players = run.all.filter(p => here.includes(p)); for (const p of run.players) if (p.key) run.cast_.set(p.key, stage.part(p)); if (run.players.length) run.last = stage.now()
  }
  /** He and the two with him wait in the hall, for those who were sent. */
  function wait(p) {
    const [x, y, z] = HIDEOUT.boss, boss = add('orochimaru', x + 0.5, y, z + 0.5, { lair: LAIR, seat: [x + 0.5, y, z + 0.5], yaw: LAIR.look, part: true })
    run = { part: 0, boss, cast: [], queue: [], players: [p], cast_: new Map() }; const at = (a, b) => boss.pos.clone().set(x - a, y, z + b)
    enter('sasuke', at(3, 6), { hunts: [], waits: true }); enter('kabuto', at(3, -6), { waits: true, kept: true })
  }
  /** He has seen us. Those who came along take on the other one, and he whom they came for stands with us. */
  function begin() {
    const { boss } = run; run.part = 1; run.all = [...boss.side]; run.last = stage.now(); present(); boss.floor = 1
    const kabuto = who('kabuto'), sasuke = who('sasuke'), room = boss.pos.clone().set(side.x + 0.5, side.y, side.z + 0.5); kabuto.waits = sasuke.waits = false; kabuto.pos.copy(room); kabuto.home = room.toArray(); sasuke.hunts = ['orochimaru']
    for (const p of run.players) stage.borrow(p); [['naruto', 0, 4.4], ['sakura', -1.7, 5.4], ['sai', 1.7, 5.4]].forEach(([name, x, z]) => poses(enter(name, room.clone().setZ(room.z + 3), { hunts: ['kabuto'], double: played(name) }), room.clone().set(room.x + x, room.y, room.z + z), room, 11.4))
    kabuto.party = run.players.length; kabuto.hp = full(kabuto); if (kabuto.party > 1) for (const p of run.players) p.tell('line', `Kabuto is ${kabuto.party} times as strong against ${kabuto.party} of you`, 1)
    films('meet', 11.6); poses(kabuto, room.clone().setZ(room.z - 1.5), room.clone().setZ(room.z + 4), 11.4); poses(boss, boss.pos.clone(), run.players[0].me.pos, 11.4); poses(sasuke, sasuke.pos.clone(), run.players[0].me.pos, 11.4);
    for (const [secs, name, what] of [[0.4, 'orochimaru', 'met'], [3.8, 'naruto', 'met'], [4.9, 'sasuke', 'met'], [2.6, 'kabuto', 'met'], [5.7, 'sakura', 'met'], [2.8, 'sai', 'met'], [2.2, 'sasuke', 'joins']]) after(   // each as long as the one before talks
      secs, () => say(name === 'orochimaru' ? boss : who(name), what, name))
  }
  /** The roof goes and leaves a way up. He runs up there, the one who hunts him close behind, and so do we. Whoever is not up there with us yet he waits for in the open: see update(). */
  function roof() {
    const { boss } = run; run.part = 2; run.queue.length = 0; boss.act = null; poses(boss, boss.pos.clone().set(hall.x + 4, hall.y, hall.z + 0.5), hallway(), 10); const up_ = boss.pos.clone().set(hall.x + 12.5, stage.ground(hall.x + 12, hall.z), hall.z + 0.5); films('roof', 10, hall.x + 0.5, hall.y, hall.z + 0.5, ...xyz(up_)); say(boss, 'roof'); fx('gather', boss.uid, 8, 2.3)
    after(2.4, () => {
      const flat = field(up_.y), was = new Map(); for (const [x, y, z] of [...breach, ...flat]) if (!was.has(`${x},${y},${z}`)) was.set(`${x},${y},${z}`, [x, y, z, stage.get(x, y, z)]); torn = [...was.values()]; stage.place(flat); stage.place(breach); fx('blowout', hall.x + 0.5, hall.y, hall.z + 0.5, up_.y); sfx('boom', boss.pos); sfx('thunder', boss.pos); for (const p of run.players) p.tell('push', 0, 9, 0)
      boss.seat = up_.toArray(); run.up = up_; run.holds = true
    })
    const s = who('sasuke'), by = up_.clone().set(hall.x + 9.5, up_.y, hall.z - 2.5), lands = (m, at, to) => { if (!alive(m)) return; m.led = null; poses(m, at, to, 2); fx('slam', at.x, at.y, at.z, m === boss ? 8 : 4, 3); sfx('slam', at) }
    after(0.6, () => { runs(boss, stair(boss.pos), 4.2); sfx('whoosh', boss.pos) }); after(0.9, () => { if (s) runs(s, stair(s.pos), 4); })
    after(0.4, () => run.players.filter(p => !p.gone && !p.life.dead && !p.watching).forEach((p, i) => {   // and we after both of them, one behind the other
      const from = boss.pos.clone().copy(p.me.pos), way = stair(from), z = hall.z + 0.5 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.4, to = from.clone().set(hall.x + 7.4, stage.ground(hall.x + 7.4, z), z), later = Math.min(i, 4) * 0.15; stage.leads(p, [[[xyz(from), xyz(from)], 0.01 + later], [way.map(xyz), 4.1], [leap(way.at(-1), to).map(xyz), 0.8]]); p.tell('say', 'After him!')
    }))
    after(2.9, () => { runs(boss, leap(boss.pos, up_), 0.9); sfx('whoosh', boss.pos) }); after(0.7, () => { if (s) runs(s, leap(s.pos, by), 0.8) })
    after(0.2, () => lands(boss, up_, hallway())); after(0.6, () => lands(s, by, up_))
  }
  /** What the blast leaves above: a round field, flat and open, where nothing stands between two who fight. */
  const field = top => {
    const cells = []; for (let x = hall.x - 5; x <= hall.x + 25; x++) for (let z = hall.z - 14; z <= hall.z + 14; z++) {
      if (Math.hypot(x - hall.x - 10, z - hall.z) > 13.5) continue
      for (let y = top; y < top + 28; y++) if (stage.get(x, y, z)) cells.push([x, y, z, 0]); if (Math.hypot(x - hall.x, z - hall.z) < 8.5) continue
      for (let y = top - 1; y > top - 5 && stage.soft(x, y, z); y--) cells.push([x, y, z, stage.earth])
    } return cells
  }
  const hallway = () => ({ x: hall.x - 6, z: hall.z + 0.5 })   // whence one comes to him
  /** Two who were laid to rest long ago fight for him, and he is whole again. */
  function calls() {
    const { boss, up } = run; run.part = 3; run.queue.length = 0; boss.act = null; boss.hp = full(boss); boss.aided = 0
    const one = open_(up, 4.4, Math.PI - 0.62), spots = [one, open_(up, 4.4, Math.PI + 0.62, one)], face = up.clone().set(up.x - 12, up.y, up.z); poses(boss, up, face, 12); boss.cast = true; films('calls', 12, ...xyz(up), ...xyz(spots[0]), ...xyz(spots[1])); say(boss, 'calls'); fx('gather', boss.uid, 8, 1.4)
    after(1.4, () => { boss.cast = false; for (const s of spots) { fx('coffin', s.x, s.y, s.z, Math.atan2(face.x - up.x, 0)); sfx('boom', s) } })
    after(1.3, () => { ['hashirama', 'tobirama'].forEach((name, i) => poses(enter(name, spots[i], { angry: true, hp: stage.hp(name) * (boss.party || 1) }), spots[i], { x: spots[i].x - 9, z: spots[i].z }, 9.3)); run.called = true; moves(who('naruto'), run.players[0].me.pos, ['hashirama', 'tobirama', 'orochimaru']); const n = who('naruto'); if (n) n.numb = 9.3; const s = who('sasuke'); if (s) s.hunts = ['orochimaru', 'hashirama', 'tobirama'] })
    after(0.95, () => say(who('hashirama'), 'met')); after(4.1, () => say(who('tobirama'), 'met'))
  }
  /** Out of his own body and into another one. */
  function takes() {
    const { boss } = run; run.part = 5; run.queue.length = 0; boss.guarded = true; boss.act = null; 
    boss.pos.copy(above(boss)); const sasuke = who('sasuke') || enter('sasuke', run.up), spot = open_(boss.pos, 7), snake = enter('orosnake', boss.pos, { led: { to: sasuke, secs: 4.7 }, hid: true }); poses(boss, boss.pos.clone(), spot, 99); poses(sasuke, spot, boss.pos, 99); films('takes', 9.6, boss.pos.x, boss.pos.y + 1.6, boss.pos.z, spot.x, spot.y + 1.45, spot.z); say(boss, 'takes'); sasuke.hunts = []; fx('gather', boss.uid, 8, 1.8)
    after(1.8, () => { fx('serpent', boss.pos.x, boss.pos.y + 1.6, boss.pos.z, spot.x, spot.y + 1.45, spot.z, 2.9, 1.5, 1); fx('burst', boss.pos.x, boss.pos.y + 1.6, boss.pos.z, 8, 1) }); after(0.6, () => { boss.hid = true; fx('edo', boss.pos.x, boss.pos.y, boss.pos.z) }); const n = who('naruto'); if (n) n.hunts = []
    after(2.2, () => { drop(snake); fx('possess', sasuke.pos.x, sasuke.pos.y, sasuke.pos.z); sfx('thunder', sasuke.pos) })
    after(0.6, () => { const at = sasuke.pos.clone(), { seat, side, party, hitAt } = boss, was = boss.with; const { yaw } = sasuke; drop(sasuke); drop(boss); run.boss = add('sasukecursed', at.x, at.y, at.z, { lair: LAIR, seat, side, with: was, party, hitAt, part: true, angry: true, fight: 1, next: 2 }); run.boss.hp = full(run.boss); run.boss.yaw = yaw; run.boss.numb = 4.4; run.boss.guarded = true; if (n) n.hunts = ['sasukecursed']; say(run.boss, 'taken', 'orochimaru'); run.lap = 0 })
  }
  /** While we fight him the others finish theirs, and one of them pays for it. */
  const LAPS = [[0.75, () => { const k = who('kabuto'), s = who('sai'); say(k, 'falls'); after(1.4, () => gone(k, 8)); after(1.2, () => { say(s, 'falls'); if (s) s.sleeps = true }) }],
    [0.55, () => {
      const b = run.boss, s = role('sakura', b.pos), n = role('naruto', b.pos); if (!s || !n) return; b.pos.copy(above(b)); while (run.queue.length) run.queue.shift()[1](); const near = open_(b.pos, 1.9), far = open_(b.pos, 8.5, Math.atan2(near.z - b.pos.z, near.x - b.pos.x) + 0.7), at = b.pos.clone()
      films('rage', 14, ...xyz(near), ...xyz(at), ...xyz(far)); poses(s, near, at, 14); poses(b, at, near, 14); poses(n, far, at, 14); n.hunts = []; say(s, 'heals'); fx('healing', ...xyz(near), ...xyz(at)); run.rage = true
      after(4.2, () => { b.swing = 1; fx('slash', at.x, at.y + 1, at.z, b.yaw, 3, 8, 0); fx('burst', s.pos.x, s.pos.y + 1, s.pos.z, 8, 1.6); sfx('smack', s.pos); s.sleeps = true; say(s, 'falls') })
      after(4.1, () => { say(n, 'shouts'); fx('cloak', n.uid, 5.4) })
      after(3.35, () => { const hit = n.pos.clone().lerp(at, 1 - 1.5 / Math.max(2, n.pos.distanceTo(at))); fx('ragehit', ...xyz(n.pos), ...xyz(at)); sfx('whoosh', n.pos); n.led = { at: hit, secs: 0.34 } })
      after(0.34, () => { n.led = null; n.swing = 1; n.hunts = ['sasukecursed']; sfx('boom', at); sfx('thunder', at); run.hit = true; run.rage = false; b.hp = Math.min(b.hp, full(b) * 0.3) })
    }]]
  /** He throws him out, and there is no body left to flee into. */
  function ends() {
    const { boss } = run; run.part = 6; run.queue.length = 0; boss.act = null; let snake, sasuke; boss.pos.copy(above(boss)); const n = role('naruto', boss.pos), here = boss.pos.clone(), away = open_(here, 13), by = open_(here, 2.6, Math.atan2(away.z - here.z, away.x - here.x) + 1.3); if (n) { n.hunts = []; poses(n, by, here, 99) }
    poses(boss, here, away, 99); films('kirin', 16.6, ...xyz(here), ...xyz(away)); say(boss, 'free', 'sasuke'); fx('possess', ...xyz(here))
    after(3.3, () => { snake = enter('orosnake', here, { led: { at: away, secs: 6.7 }, hid: true }); snake.pos.copy(here); snake.led = { at: away, secs: 6.7 }; sasuke = enter('sasuke', here, { hunts: [], waits: true }); poses(sasuke, here, away, 13.3); drop(boss); fx('burst', here.x, here.y + 1.2, here.z, 8, 3); fx('slam', here.x, here.y, here.z, 5, 8); fx('serpent', here.x, here.y + 0.4, here.z, away.x, away.y + 0.4, away.z, 6.7, 0, 0); sfx('boom', here); say(snake, 'dies', 'orochimaru') })
    after(3.9, () => { say(sasuke, 'kirin'); sasuke.cast = true; fx('gather', sasuke.uid, 4, 2.8); fx('kirin', ...xyz(away), 2.9); sfx('thunder', here) }); after(1.6, () => sfx('thunder', away))
    after(1.3, () => { sfx('thunder', away); sfx('boom', away); drop(snake); sasuke.cast = false; stage.win(boss, run.players) })
    after(3.3, () => { if (n) poses(n, by, here, 9); poses(sasuke, here, by, 9); say(n || who('naruto'), 'done') }); after(12, () => clear())
  }
  /** All of it is over, or it starts again another day. */
  function clear() { if (!run) return; for (const m of run.cast) gone(m); gone(run.boss); const { players } = run; run = null; for (const p of players) stage.release(p) }

  return {
    /** How much of a blow counts: none while he is out of reach, and never more than this part of the story lets him fall. */
    bears(m, amount) {
      if (m.kept) { if (m.hp - amount >= 1) return amount; if (run && ['naruto', 'sakura', 'sai'].some(played)) { say(m, 'falls'); m.kept = false; gone(m, 8) } return 0 }   // friends who came for him can beat him
      if (!run || m !== run.boss) return amount
      if (m.guarded || run.part === 0) return 0
      const most = full(m), least = most * (run.part === 5 ? run.hit ? ENDS[5] : 0.3 : ENDS[run.part]); if (m.hp - amount > least) return amount
      const left = Math.max(0, m.hp - least); if (run.part === 1) roof(); else if (run.part === 2) calls(); else if (run.part === 4) takes(); else if (run.part === 5 && run.hit) ends(); else return left
      return run?.part === 3 ? 0 : left
    },
    get run() { return run },
    /** Whether that is a part of the way up: nobody breaks it, and no blow does. What people put there themselves does not count. */
    firm: (x, y, z) => !!torn && !run?.shut && Math.abs(x - hall.x) < 7 && Math.abs(z - hall.z) < 7 && breach.some(c => c[3] && c[0] === x && c[1] === y && c[2] === z && stage.get(x, y, z) === c[3]),
    /** Every moment. */
    tick(dt) {
      if (run?.till && stage.now() >= run.till) { run.till = 0; for (const m of [...run.cast]) if (m.double) { gone(m); run.cast.splice(run.cast.indexOf(m), 1) } if (run.part < 6 && !run.holds) run.boss.guarded = false }   // the film is over
      for (const m of run ? [run.boss, ...run.cast] : []) if (m.led?.way && alive(m)) {
        const { led } = m, { way, long } = led; led.done = Math.min(1, led.done + dt / led.secs); const far = led.done * long.at(-1); let i = 1; while (i < way.length - 1 && long[i] < far) i++
        const was = m.pos.clone(); m.pos.lerpVectors(way[i - 1], way[i], (far - long[i - 1]) / (long[i] - long[i - 1] || 1)); m.v.set(0, 0, 0); m.high = m.pos.y; m.walk += m.pos.distanceTo(was) * 2; m.stride = 1; m.yaw = Math.atan2(-(way[i].x - way[i - 1].x), -(way[i].z - way[i - 1].z))
      } else if (m.led && alive(m)) { const { led } = m, to = led.to ? led.to.pos.clone().setY(led.to.pos.y + 1.3) : led.at, k = Math.min(1, dt / Math.max(dt, led.secs)); led.secs -= dt; m.yaw = Math.atan2(-(to.x - m.pos.x), -(to.z - m.pos.z)); m.pos.lerp(to, k); if (led.to) m.pos.y += Math.sin(Math.min(1, led.secs) * 3.1) * dt * 2 }
      while (run?.queue.length && stage.now() >= run.queue[0][0]) run.queue.shift()[1]()
    },
    /** Now and then: who comes, and whether the ground is open for them. */
    update() {
      const sent = stage.players().filter(p => p.missions?.oro === 1), near = sent.some(p => Math.hypot(p.me.pos.x - door[0], p.me.pos.z - door[2]) < 48 || inHideout(p.me.pos.x, p.me.pos.y, p.me.pos.z)), inside = stage.players().some(p => inHideout(p.me.pos.x, p.me.pos.y, p.me.pos.z)), wants = near || !!run || !!open && inside
      if (wants !== open) { if (open !== null || !wants) stage.place(wants ? gate : seal); else stage.place(gate); if (wants && open !== null) { fx('slam', door[0], door[1], door[2], 9, 8); sfx('boom', { x: door[0], y: door[1], z: door[2], distanceTo: stage.far(door) }) } open = wants }
      if (torn && !run && !stage.players().some(p => Math.hypot(p.me.pos.x - hall.x, p.me.pos.z - hall.z) < 26)) { stage.place(torn); torn = null }
      if (!run) { const p = sent.find(p => p.awake && !p.life.dead && p.me.pos.y < 24 && Math.hypot(p.me.pos.x - hall.x, p.me.pos.z - hall.z) < 44 && inHideout(p.me.pos.x, p.me.pos.y, p.me.pos.z)); if (p) { if (stage.spent(p, LAIR)) { if (p.once('hiding', 20)) p.tell('line', `Orochimaru has gone into hiding. He is back in 1 Minecraft day (${stage.left()})`, 1) } else wait(p) } return }
      const { boss } = run
      if (run.part === 0) { if (boss.side?.size) begin(); else if (!sent.some(p => p.me.pos.y < 24 && Math.hypot(p.me.pos.x - hall.x, p.me.pos.z - hall.z) < 60)) clear(); return }
      present(); if (stage.now() - run.last > 12) return clear()   // all of them have left the game
      if (run.part < 6 && (!boss.guarded || run.holds) && !boss.side?.size) return clear()   // the fight is lost
      if (run.up && run.part < 6 && !run.till) {   // from now on it is fought outside: he strikes nobody below, and does not come down again
        const here = run.players.filter(p => !p.gone && p.awake && !p.life.dead && Math.hypot(p.me.pos.x - hall.x, p.me.pos.z - hall.z) < 70); if (here.length) run.near = stage.now()
        if (!run.holds) run.since = stage.now(); const waits = stage.now() - (run.since ??= stage.now()); if (waits > PATIENCE - 60 && !run.warned) { run.warned = true; for (const p of here) p.tell('line', 'Orochimaru waits one more minute. Go up the stairs, or the fight is lost', 1) }
        if (run.holds && (stage.now() - (run.near ?? stage.now()) > 12 || waits > PATIENCE)) { for (const p of run.players) p.tell('line', `The fight is lost. Orochimaru is back in 1 Minecraft day (${stage.left()})`, 1); return clear() }
        if (run.holds ? here.some(p => p.me.pos.y > run.up.y - 1.5) : !here.length || here.some(p => p.me.pos.y > run.up.y - 7)) { if (run.holds) { run.holds = boss.guarded = false; boss.next = 2; for (const m of [boss, ...run.cast]) if (m.pos.y > 20) m.numb = 0 } }
        else { run.holds = boss.guarded = true; for (const m of [boss, ...run.cast]) if (m.pos.y > 20) { m.numb = 1; m.act = null; m.cast = false } for (const p of here) if (p.once('climb', 15)) p.tell('line', 'Orochimaru waits outside. Go up the stairs', 1) }
        if (boss.pos.y < run.up.y - 7) { boss.hid = boss.glide = false; boss.act = null; beside(boss, { pos: run.up, half: 0.3 }, 0, 3, 8) }
      }
      if (run.part > 1 && run.part < 6 && run.up && !run.shut && run.players.every(p => p.me.pos.y > 25 && Math.hypot(p.me.pos.x - hall.x, p.me.pos.z - hall.z) > 7)) { run.shut = true; stage.place(torn.filter(([x, y, z]) => y > 20 && y < stage.ground(hall.x + 9, z) && Math.hypot(x - hall.x, z - hall.z) < 6.3).map(([x, y, z]) => [x, y, z, stage.rubble])); sfx('slam', boss.pos) }   // everybody is up: nobody falls down there again in the middle of the fight
      if (run.part === 3 && run.called && !who('hashirama') && !who('tobirama')) run.part = 4
      if (run.part === 5 && run.lap !== undefined && run.lap < LAPS.length && boss.hp <= full(boss) * LAPS[run.lap][0]) LAPS[run.lap++][1]()
    },
    /** One of those he called has fallen. */
    rests(m) { if (run && SAID[m.name]?.falls) say(m, 'falls') },
  }
}
