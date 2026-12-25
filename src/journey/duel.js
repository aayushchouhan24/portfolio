// A fight between two, in the white world or on the streets of the manga world, seen from the side: how it is asked for, how the fighters move, the camera and the bars. What a blow does is decided in world/duel.js; here it is only shown.
import * as THREE from 'three'
import { lying, point } from '../game/lying.js'
import { CROUCH, FLY, GUARD, LEAP, LOW, MOVES, QUICK, STAND, START, WIDE, finds, guardOf, holds } from '../world/duel.js'
import { stride } from './hero.js'
import { ease, smooth } from './stage.js'

const { abs, atan2, exp, hypot, max, min, sin, tan } = Math, HURT = 29, THROWN = 30, HEAVY = 0.7, LYING = 0.55, FLIES = 31
// arms: forward, outward, twist, elbow; legs: forward, outward, twist, knee, toes
const STANCE = t => ({ hips: [0, 0, 0], turn: [0, 0.55, 0], spine: [0.2 + sin(t * 5) * 0.03, 0.1, 0], head: [-0.05, -0.55, 0], armL: [1.05 + sin(t * 5) * 0.05, 0.05, 0, 1.75], armR: [0.7 - sin(t * 5) * 0.05, 0.1, 0, 2.05], legL: [0.55 + sin(t * 5) * 0.03, 0.1, 0, 0.62, 0.02], legR: [-0.38, 0.14, 0, 0.5, -0.3] })
const WALL = { turn: [0, 0.4, 0], spine: [0.1, 0, 0], head: [0.28, -0.3, 0], armL: [1.55, -0.2, 0, 2.3], armR: [1.5, -0.2, 0, 2.3], legL: [0.35, 0.1, 0, 0.6, 0.1], legR: [-0.5, 0.14, 0, 0.55, -0.3] }
const DUCK = { turn: [0, 0.45, 0], spine: [0.5, 0, 0], head: [-0.35, -0.4, 0], armL: [1.2, 0.05, 0, 1.9], armR: [0.9, 0.1, 0, 2.1], legL: [1.7, 0.18, 0, 2.1, 0.35], legR: [0.75, 0.2, 0, 2.15, -0.4] }, SHELL = { ...DUCK, spine: [0.7, 0, 0], armL: [1.7, -0.2, 0, 2.2], armR: [1.6, -0.2, 0, 2.2] }
const HOP = { spine: [0.35, 0, 0], head: [-0.2, 0, 0], armL: [0.6, 0.6, 0, 1.2], armR: [0.6, 0.6, 0, 1.2], legL: [1.5, 0.1, 0, 2, -0.2], legR: [1.1, 0.1, 0, 2.1, -0.3] }
const REEL = { spine: [-0.55, 0.25, 0], head: [-0.5, 0.2, 0], armL: [0.8, 0.8, 0, 0.5], armR: [0.4, 0.95, 0, 0.6], legL: [0.6, 0.1, 0, 0.7, 0], legR: [-0.2, 0.12, 0, 0.55, 0] }, FLUNG = { spine: [-0.45, 0, 0], head: [-0.4, 0, 0], armL: [2.2, 0.7, 0, 0.3], armR: [2, 0.8, 0, 0.4], legL: [0.8, 0.15, 0, 0.6, -0.4], legR: [0.45, 0.2, 0, 0.8, -0.4] }
const WON = t => ({ hips: [0, 0, 0], spine: [-0.12, 0, 0], head: [-0.2, 0, 0], armR: [2.95, 0.12, 0, 0.15 + abs(sin(t * 5)) * 0.35], armL: [0.1, 0.55, 0, 1.6], legL: [0.12, 0.16, 0, 0.05, 0.05], legR: [-0.1, 0.16, 0, 0.05, 0] })
const JAB = { spine: [0.25, -0.35, 0], turn: [0, 0.35, 0], armL: [1.62, -0.05, 0, 0.02], armR: [0.7, 0.1, 0, 2.1], legL: [0.75, 0.08, 0, 0.6, 0], legR: [-0.6, 0.1, 0, 0.25, -0.5] }, CROSS = { spine: [0.25, 0.55, 0], turn: [0, 0.3, 0], armR: [1.62, -0.1, 0, 0.02], armL: [0.8, 0.1, 0, 2.1], legL: [0.75, 0.08, 0, 0.7, 0], legR: [-0.65, 0.1, 0, 0.3, -0.6] }
const POSES = {
  wall: WALL, duck: DUCK, shell: SHELL, hop: HOP, reel: REEL, flung: FLUNG, jab: JAB, cross: CROSS,
  knee: { spine: [-0.1, 0.3, 0], turn: [0, 0.2, 0], armL: [0.9, 0.3, 0, 1.5], armR: [0.3, 0.5, 0, 1.3], legR: [1.6, 0.05, 0, 2.1, -0.2], legL: [-0.02, 0.06, 0, 0.2, 0] },
  kick: { spine: [-0.5, 0.35, 0], turn: [0, 0.2, 0], head: [0.35, 0, 0], armL: [0.7, 0.5, 0, 1.2], armR: [-0.4, 0.6, 0, 0.7], legR: [1.72, 0.02, 0, 0.02, 0.2], legL: [-0.12, 0.06, 0, 0.12, 0] },
  sweep: { spine: [0.45, 0.5, 0], turn: [0, 0.2, 0], head: [-0.3, -0.3, 0], armL: [0.3, 0.7, 0, 0.7], armR: [-0.5, 0.6, 0, 0.5], legL: [1.75, 0.2, 0, 2.3, 0.4], legR: [1.42, 0, 0, 0.04, 0.2] },
  dip: { ...DUCK, armR: [-0.5, 0.15, 0, 1.3], spine: [0.7, 0.4, 0] },
  upper: { spine: [-0.25, -0.4, 0], turn: [0, 0.1, 0], head: [-0.35, 0, 0], armR: [2.9, -0.05, 0, 0.35], armL: [0.2, 0.3, 0, 1.4], legL: [0.3, 0.08, 0, 0.15, -0.4], legR: [-0.25, 0.1, 0, 0.1, -0.6] },
  fly: { spine: [-0.3, 0.3, 0], turn: [0, 0.2, 0], head: [0.25, 0, 0], armL: [0.7, 0.6, 0, 1.2], armR: [-0.5, 0.7, 0, 0.6], legL: [1.1, 0.1, 0, 2.2, -0.3], legR: [1.35, 0.02, 0, 0.02, 0.2] },
}
const pose = (name, t) => name === 'stance' ? STANCE(t) : name === 'won' ? WON(t) : POSES[name]
/** Each blow: how one draws back, and how it lands. */
const BLOWS = [['jab', 'jab'], ['knee', 'kick'], ['shell', 'sweep'], ['dip', 'upper'], ['hop', 'fly']]
/** What a fighter does, by the number their page tells: the name of the pose. */
export const DOES = { [STAND]: 'stance', [GUARD]: 'wall', [CROUCH]: 'duck', [LOW]: 'shell', [LEAP]: 'hop', 25: 'jab', 26: 'kick', 27: 'sweep', 28: 'upper', [HURT]: 'reel', [THROWN]: 'flung', [FLIES]: 'fly' }
/** What others who look on see of a fighter, by the number their page tells. */
export const seen = (act, t) => DOES[act] && pose(DOES[act], t)

/** The white world as a ring. Every ring: free: we walk about there; pos: where we are; star: a blow shows one; begin(), done(); sound(what), landed(at, hard);
 *  put(body, name of a pose, { at, turn, y, tip: how far they lie back, down: how much of them is on the floor, walk, run, gone }, how fast, dt): body is one of the others, or null for us; glide(at, phase, dt): on the way to our place. */
function whiteRing(white) {
  const { me, hero } = white; let time = 0
  return {
    star: true, scene: white.scene, get free() { return white.part === 'walk' }, get pos() { return me.pos }, sound: what => white.sound(what),
    landed(at, hard) { white.landed(at.setY(0), hard) },
    begin() { me.y = me.vy = me.air = me.flip = 0; hero.body.rotation.set(0, 0, 0) },
    done() { hero.body.rotation.set(0, 0, 0); hero.group.position.y = 0; me.yaw = me.turn; me.vx = me.vz = me.y = me.vy = me.air = me.flip = me.blow = me.sore = me.jumps = me.want = 0; me.told = true; white.loose() },
    put(who, name, { at, turn, y, tip, down, walk, run, gone }, speed, dt) {
      time += dt / 2; const body = who || hero; let to = pose(name, time)
      if (walk) { const w = stride(gone, walk, run); to = { ...to, legL: w.legL.map((v, n) => v + to.legL[n] * 0.3), legR: w.legR.map((v, n) => v + to.legR[n] * 0.3) } }
      body.group.position.copy(at).setY(y - 0.66 * down); body.group.rotation.set(0, turn, 0); body.group.scale.setScalar(1)
      body.body.rotation.set(ease(body.body.rotation.x, tip, 14, dt), 0, 0); body.pose(to, speed, dt); if (y <= 0.02 && !tip) body.ground(1)
      if (!who) { me.pos.copy(at).setY(0); me.turn = turn; me.y = me.vx = me.vz = 0 }
    },
    glide(at, phase, dt) { me.pos.copy(at); hero.group.position.copy(at); hero.pose(stride(phase, 1, 1), 20, dt) },
  }
}

/** mates: who is here; manga.ring: see manga.js; act: { hit(), kick(), jump(), guard(held) } for fingers; stick: the left thumb, { id: null when it is up, x, y: where it came down, dx, dy }. */
export function createDuel({ root, white, manga, mates, make, touch, send, tone, act, stick }) {
  const rings = [whiteRing(white), manga.ring], C = new THREE.Vector3(), D = new THREE.Vector3(), from = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3()
  const fresh = () => ({ s: 0, y: 0, v: 0, push: 0, kind: -1, t: 0, side: 0, does: STAND, stun: 0, up: -1, h: 0, gone: 0, due: Infinity, slide: null })
  let ring = rings[0], on = false, part = '', t = 0, time = 0, i = 0, foe = null, names = [], f = [fresh(), fresh()], left = 0, stop = 0, winner = -1, vy = 0, free = 0, want = null, pressed = false, lost = 0, chain = 0, leap = 0, sure = 0, guess = null, before = null, asked = null, waits = null, target = null, first = true

  // ---- the bars
  const kbd = (text, pad) => { const e = make('kbd', { textContent: text }); e.dataset.pad = pad; return e }
  const side = () => { const name = make('b'), bar = make('u'), late = make('s'), wins = make('em'), wall = make('u'); return { box: make('div', {}, name, make('i', {}, late, bar), make('i', { className: 'wall' }, wall), wins), name, bar, late, wins, wall, guard: 100, kept: 0 } }
  const L = side(), R = side(), sides = [L, R], clock = make('span', { className: 'clock' }), word = make('strong', { hidden: true }), quit = make('button', { type: 'button', className: 'quit' }, kbd('Q', 'View'), make('span', { textContent: 'Give up' })), you = make('div', { className: 'you', textContent: 'You', hidden: true })
  const buzz = ms => { if (touch) navigator.vibrate?.(ms) }
  const pad = (text, cls, does, up) => { const b = make('button', { type: 'button', textContent: text, className: cls, onpointerdown(e) { e.preventDefault(); e.stopPropagation(); if (up) try { b.setPointerCapture(e.pointerId) } catch {} does() } }); if (up) b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; return b }
  const punch = pad('Punch', 'punch', act.hit), kick = pad('Kick', 'kick', act.kick), knob = make('u'), thumb = make('div', { className: 'thumb' }, knob)
  /** What the two buttons do right now stands on them. */
  const name = (b, text) => { if (b.textContent !== text) b.textContent = text }
  const hud = make('div', { className: 'duel', hidden: true }, L.box, clock, R.box, word, quit, you, ...touch ? [thumb, make('div', { className: 'blows' }, pad('Jump', 'jump', act.jump), kick, pad('Guard', 'guard', () => act.guard(true), () => act.guard(false)), punch)] : [])
  word.setAttribute('role', 'status'); R.box.className = 'right'
  const button = make('button', { type: 'button', className: 'ask', hidden: true, onclick(e) { e.stopPropagation(); self.dare() } })
  quit.onclick = e => { e.stopPropagation(); self.quit() }
  const calm = () => { sure = 0; quit.classList.remove('red'); quit.lastChild.textContent = 'Give up' }
  root.append(hud, button)
  const shout = (text, long) => { word.textContent = text; word.classList.toggle('long', text.length > 8); word.hidden = false; for (const a of word.getAnimations()) a.cancel(); word.animate([{ opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, scale: 1, offset: 0.85 }, { opacity: 0, scale: 1 }], { duration: long, easing: 'ease-out' }).onfinish = () => { word.hidden = true } }
  const health = hp => hp.forEach((v, k) => { sides[k].bar.style.scale = sides[k].late.style.scale = `${v / 100} 1`; sides[k].bar.classList.toggle('low', v <= 25) })
  const guards = (all, at = time) => all.forEach((v, k) => { sides[k].guard = v; sides[k].kept = at })
  const wins = won => won.forEach((n, k) => { sides[k].wins.textContent = '★'.repeat(n) + '☆'.repeat(2 - n) })

  // ---- a star where a blow lands
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, map: (() => { const e = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = e.getContext('2d'); for (const [r, c] of [[62, '#0b0b0f'], [52, '#ffcf33'], [30, '#fff']]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10, q = r * (k % 2 ? 0.55 : 0.85 + 0.15 * sin(k * 7)); g.lineTo(64 + Math.cos(a) * q, 64 + sin(a) * q) } g.fill() } const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; return m })() }))
  star.visible = false; star.renderOrder = 9; rings[0].scene.add(star)
  let flash = 1, big = 1

  const facing = k => k ? -1 : 1, turnOf = k => atan2(-D.x * facing(k), -D.z * facing(k))
  const mate = () => mates.list.find(m => m.id === foe)
  /** The pose of a fighter, us or them. */
  function show(o, k, body, dt) {
    let name, speed = 18, tip = 0, down = 0, walk = 0, y = o.y
    if (o.up >= 0) {
      const q = min(1, o.up / HEAVY), rise = smooth(o.up, HEAVY + LYING * 0.45, HEAVY + LYING), ko = part === 'over' || part === 'end'
      y = o.h * (1 - q) + 4 * 1.15 * q * (1 - q); name = rise && !ko ? 'duck' : 'flung'; tip = 1.5 * smooth(q, 0, 0.55) * (ko ? 1 : 1 - rise); down = tip / 1.5 * smooth(q, 0.5, 1); speed = 14
    } else if (part === 'end' && winner === k) name = 'won'
    else if (o.stun > 0) { name = 'reel'; speed = 30 }
    else if (o.kind >= 0) { const m = MOVES[o.kind], [back, hit] = BLOWS[o.kind]; name = o.t < m.wind * 0.55 ? back : o.t < m.wind + 0.13 ? !o.kind && o.side ? 'cross' : hit : o.kind === 2 ? 'duck' : 'stance'; speed = o.t < m.wind + 0.13 ? 34 : 15 }
    else if (y > 0.05) name = 'hop'
    else {
      name = DOES[o.does] || 'stance'
      if (abs(o.v) > 0.4 && o.does !== CROUCH && o.does !== LOW) { o.gone += o.v * facing(k) * dt / 1.5; walk = min(1, abs(o.v) / 3) * 0.8 }
    }
    ring.put(body, name, { at: P.copy(C).addScaledVector(D, o.s), turn: turnOf(k), y, tip, down, walk, run: smooth(abs(o.v), 4, 7) * 0.5, gone: o.gone }, speed, dt)
  }
  const pass = (o, dt) => { o.t += dt; o.stun -= dt; if (o.kind >= 0 && o.t > MOVES[o.kind].long) o.kind = -1; if (o.up >= 0 && (o.up += dt) > HEAVY + LYING && part === 'fight') o.up = -1; o.push *= exp(-7 * dt) }
  const start = (o, kind, quick) => { if (!kind) o.side ^= 1; o.kind = kind; o.t = 0; o.due = MOVES[kind].wind - (quick ? QUICK : 0); ring.sound('swing') }
  /** What a blow looks like where it lands. k: who is hit. */
  function impact(k, guarded, up, kind) {
    const o = f[k], m = MOVES[kind], y = [1.45, 1.15, 0.35, 1.7, 1.4][kind], push = -facing(k) * m.push * (guarded ? 0.6 : 1)
    buzz(k === i ? guarded === 1 ? 12 : 45 : guarded ? 8 : 18); V.copy(C).addScaledVector(D, o.s + facing(k) * 0.35).setY(y + (o.up >= 0 ? 0.5 : 0))
    if (k === i) o.push = push; else o.slide = { push, from: o.s, t: 0, late: null, off: 0, w: 1 }
    star.position.copy(V); flash = 0; big = guarded ? 0.45 : up ? 1.5 : 0.7 + m.hurt * 0.035; stop = guarded ? 0.03 : up ? 0.11 : 0.06
    if (guarded === 1) return ring.sound('step')
    if (guarded) { shout('Guard broken!', 900); o.kind = -1; o.stun = 1.1; big = 1.2; if (k === i) { want = null; free = 0 } return ring.landed(V, true) }
    if (k !== i && !kind) chain = time + 0.35
    o.kind = -1; o.stun = m.stun; if (k === i) { want = null; free = 0 }
    if (up) { o.h = max(0, o.up >= 0 && o.up < HEAVY ? 0.8 : o.y); o.up = 0; o.y = 0; if (k === i) vy = 0 }
    ring.landed(V, up || kind === 1)
  }
  /** Our blow lands: we see it now. The word of the world comes a little later, with what it cost; if it says something else, that holds. */
  function reach(kind) {
    const o = f[1 - i], m = MOVES[kind], s = sides[1 - i]
    if (part !== 'fight' || o.up >= 0 || abs(o.s - f[i].s) > m.far || !finds(o.does, m.at, o.y)) return
    const guarded = o.stun <= 0 && o.kind < 0 ? holds(o.does, m.at) : 0
    if (guarded && guardOf(s.guard, time - s.kept) <= m.wear) return   // it may break: that is for the world to say
    impact(1 - i, guarded, m.up ? 1 : 0, kind); guess = { kind, guarded, till: time + 0.6 }
  }
  /** Where the other one is shown while they slide back from a blow: ahead of the news, then led over to it. s: where the news has them. */
  function slid(o, s, dt) {
    const r = o.slide, way = q => r.push / 7 * (1 - exp(-7 * q)); if (!r) return s
    const gone = (s - r.from) * Math.sign(r.push); r.t += dt
    if (r.late === null && gone > 0.08) r.late = max(0, r.t + Math.log(1 - min(0.95, gone * 7 / abs(r.push))) / 7)
    if (r.late !== null) r.off = ease(r.off, s - r.from - way(r.t - r.late), 8, dt)
    if (r.late === null ? r.t > 0.6 : r.t - r.late > 0.45) r.w *= exp(-9 * dt)
    if (r.w < 0.01) o.slide = null
    return max(-WIDE, min(WIDE, s + (r.from + way(r.t) + r.off - s) * r.w))
  }
  const off = () => { if (!on) return; on = false; hud.hidden = true; star.visible = false; before = foe; foe = null; act.guard(false); ring.done() }

  const HEAR = {
    ask(id, name) { asked = { id, name, till: time + 12 }; tone('page', 0.6); buzz([30, 60, 30]) },
    go(k, id, who, [x, z, dx, dz]) {
      const here = rings.find(r => r.free); if (!here) return send(['yield'])
      ring = here
      on = first = true; i = k; foe = id; names = who; C.set(x, 0, z); D.set(dx, 0, dz); asked = waits = null; lost = 0; winner = -1
      sides.forEach((s, n) => { s.name.replaceChildren(make('span', { textContent: who[n] }), ...n === k ? [make('small', { textContent: 'You' })] : []) }); chain = leap = 0; act.guard(false); calm(); hud.hidden = false; ring.begin()
    },
    round(n, won) { if (!on) return; part = 'ready'; t = 0; f = [fresh(), fresh()]; from.copy(ring.pos).setY(0); free = vy = 0; want = null; health([100, 100]); guards([100, 100], -9); wins(won); clock.textContent = ''; shout(`Round ${n}`, 1500); tone('page', 0.7) },
    fight(long) { if (!on) return; part = 'fight'; t = 0; left = long; shout('Fight!', 800); tone('kapow', 0.6) },
    move(k, kind) { if (on && k !== i) start(f[k], kind) },
    hit(k, hp, guarded, up, kind, worn = [100, 100]) {
      if (!on) return
      health(hp); guards(worn)
      const said = k !== i && guess?.kind === kind && time < guess.till ? guess : null; if (k !== i) guess = null
      if (said?.guarded === guarded) return   // as we saw it
      if (said) { f[k].stun = 0; f[k].slide = null; f[k].up = -1 }
      impact(k, guarded, up, kind)
    },
    over(w, won, how) { if (!on) return; part = 'over'; t = 0; winner = w; first = false; wins(won); if (how === 'ko') buzz(120); shout(how === 'ko' ? 'K.O.' : w < 0 ? 'Draw' : 'Time', 1900); tone('slam', 0.8); if (how === 'ko' && w >= 0 && f[1 - w].up < 0) { f[1 - w].up = 0; f[1 - w].h = 0 } },
    end(w) { if (!on) return; part = 'end'; t = 0; winner = w; clock.textContent = ''; shout(w < 0 ? 'Draw' : w === i ? 'You win!' : `${names[w]} wins`, 2700); tone('win', 0.7) },
  }
  const self = {
    get on() { return on }, get foe() { return on ? foe : null }, get part() { return part },
    hear(what, ...a) { HEAR[what]?.(...a) },
    /** For the others: see world/duel.js. */
    get does() { const o = f[i]; return o.up >= 0 ? THROWN : o.stun > 0 ? HURT : o.kind >= 0 ? o.kind === FLY ? FLIES : 25 + o.kind : o.does },
    /** We ask who is near, or say yes to who asked us. */
    dare() { if (!on && target && waits?.id !== target.id) { send(['dare', target.id]); if (asked?.id !== target.id) waits = { id: target.id, till: time + 12 } } },
    /** Giving up asks once more: the button is near the thumbs. now: it has been asked already. */
    quit(now) { if (!on || part === 'end') return; if (now || sure > 0) { calm(); send(['yield']) } else { sure = 2.5; quit.classList.add('red'); quit.lastChild.textContent = 'Really give up?' } },
    stop() { if (on) off(); asked = waits = target = null; button.hidden = true },
    /** Somebody near could be asked. */
    get near() { return !!target && !on },
    /** Whom we could ask, while we walk about: it hangs over their head. */
    look(dt, camera) {
      const free = rings.find(r => r.free), me = free
      if (!on) time += dt
      if (asked && (time > asked.till || !mates.list.some(m => m.id === asked.id))) asked = null
      if (waits && time > waits.till) waits = null
      target = null
      if (free && !on) { let far = 5; for (const m of mates.list) { const d = hypot(m.pos.x - me.pos.x, m.pos.z - me.pos.z); if (d < (asked?.id === m.id ? 6 : far) && (m.act < STAND) && !(asked && target?.id === asked.id)) { target = m; far = d } } }
      button.hidden = !target; if (!target) return
      target.sign.visible = false; V.copy(target.pos).setY(target.pos.y + 2.45).project(camera)
      const back = V.z > 1 ? -1 : 1, [x, y] = point((V.x * back + 1) / 2 * innerWidth, (1 - V.y * back) / 2 * innerHeight), [w, h] = lying() ? [innerHeight, innerWidth] : [innerWidth, innerHeight]
      button.style.translate = `calc(${max(150, min(w - 150, back < 0 ? x < w / 2 ? 0 : w : x)).toFixed(1)}px - 50%) calc(${max(130, min(h - 40, back < 0 ? h / 2 : y)).toFixed(1)}px - 100%)`   // whoever stands behind us is at the side
      const text = asked?.id === target.id ? `Fight ${target.name}!` : waits?.id === target.id ? `Waiting for ${target.name}` : `${before === target.id ? 'Rematch' : 'Challenge'} ${target.name}`
      if (button.lastChild?.textContent !== text) { button.replaceChildren(kbd('G', 'Y'), make('span', { textContent: text })); button.classList.toggle('red', asked?.id === target.id) }
    },
    get hint() { return !first || part !== 'ready' && (part !== 'fight' || t > 5) ? '' : document.body.classList.contains('pad') ? 'X or RT punch, Y or LT kick, A jump, stick down crouches. Hold away from them to guard. Crouch or jump changes the blows' : touch ? 'Stick down crouches. Crouch or jump, and your blows change' : 'A D move, S crouch, W jump, J or click punch, K or right click kick. Hold L, or away from them, to guard. Crouch or jump changes the blows' },
    /** In place of walking. */
    update(dt, input) {
      time += dt; t += dt; const o = f[i], other = f[1 - i], fw = facing(i), m = mate()
      if (stop > 0) { stop -= dt; dt = 0 } else if (part === 'over' && t < 0.9) dt *= 0.35
      if (m) { lost = 0; V.copy(m.pos).sub(C); const s = slid(other, V.dot(D), dt); if (dt > 0) other.v = ease(other.v, (s - other.s) / dt, 12, dt); other.s = s; other.y = other.up >= 0 ? 0 : max(0, m.pos.y); other.does = m.act >= STAND && m.act <= LEAP ? m.act : STAND } else if ((lost += dt) > 3) return off()
      const due = o.kind >= 0 && o.t < o.due; pass(o, dt); if (due && o.kind >= 0 && o.t >= o.due) reach(o.kind); pass(other, dt); free -= dt; if (sure > 0 && (sure -= dt) <= 0) calm()
      sides.forEach(s => { const v = guardOf(s.guard, time - s.kept); s.wall.style.scale = `${v / 100} 1`; s.wall.classList.toggle('low', v < 35) })
      if (part === 'fight') { left -= dt; const text = String(max(0, Math.ceil(left))); if (clock.textContent !== text) clock.textContent = text }
      if (part === 'ready') {
        const k = smooth(t, 0, 0.9), far = from.distanceTo(V.copy(C).addScaledVector(D, -fw * START))
        o.s = -fw * START; o.v = 0; o.does = STAND
        show(o, i, null, dt); if (k < 1 && far > 0.3) ring.glide(V.copy(C).addScaledVector(D, o.s).lerp(from, 1 - k), k * far / 3, dt)
      } else {
        const able = part === 'fight' && o.stun <= 0 && o.up < 0, can = able && free <= 0, back = input.x * fw < -0.3, low = input.y > 0.45 && input.y > abs(input.x) * 0.7, up = (!touch || document.body.classList.contains('pad')) && input.y < -0.6   // a thumb that slips does not jump: there is a button
        if (input.hit) want = { kind: o.y ? FLY : low ? 3 : 0, till: time + 0.3 }; if (input.dash) want = { kind: o.y ? FLY : low ? 2 : 1, till: time + 0.3 }
        if (input.jump || up && !pressed) leap = time + 0.15; pressed = up
        if (can && time < leap && !o.y) { vy = 6.6; leap = 0; ring.sound('off') }
        if (vy || o.y) { vy -= 22 * dt; o.y = max(0, o.y + vy * dt); if (!o.y) { vy = 0; ring.sound('step') } }
        const flies = want?.kind === FLY
        if (want && time < want.till && (can || able && time < chain && want.kind && !flies) && (flies ? o.y > 0.25 : !o.y)) { const quick = !can; chain = 0; start(o, want.kind, quick); free = MOVES[want.kind].long; send(['strike', want.kind]); want = null }
        const idle = part === 'fight' && o.kind < 0 && o.stun <= 0 && o.up < 0
        if (idle && !o.y) { const go = low || input.guard || abs(input.x) < 0.2 ? 0 : back ? 2.9 : input.run ? 5.4 : 3.6, guards = back || input.guard; o.v = ease(o.v, Math.sign(input.x) * go, 16, dt); o.does = low ? guards ? LOW : CROUCH : guards ? GUARD : STAND } else if (!o.y) o.v = ease(o.v, o.kind >= 0 && o.t < MOVES[o.kind].wind ? fw * 1.4 : 0, 14, dt)
        if (o.y) o.does = LEAP; else if (!idle) o.does = STAND
        o.s = max(-WIDE, min(WIDE, o.s + (o.v + o.push) * dt)); if (m && part === 'fight') o.s = i ? max(o.s, min(WIDE, other.s + 1.15)) : min(o.s, max(-WIDE, other.s - 1.15))
        show(o, i, null, dt)
        if (touch) { name(punch, o.y ? 'Fly kick' : low ? 'Upper' : 'Punch'); name(kick, o.y ? 'Fly kick' : low ? 'Sweep' : 'Kick') }
      }
      if (touch) { const down = stick.id !== null; thumb.classList.toggle('on', down); thumb.style.left = down ? `${stick.x}px` : ''; thumb.style.top = down ? `${stick.y}px` : ''; knob.style.translate = `${stick.dx * 34}px ${stick.dy * 34}px` }
      flash += dt * 5; star.visible = ring.star && flash < 1; if (star.visible) star.scale.setScalar(big * (0.6 + 0.7 * flash)); star.material.rotation = big * 9; star.material.opacity = 1 - flash * flash
      if (part === 'end' && t > 3) off()
    },
    /** The other one of us two. body: their figure. */
    foes(m, body, dt) { m.sign.visible = false; show(f[1 - i], 1 - i, body, stop > 0 ? 0 : part === 'over' && t < 0.9 ? dt * 0.35 : dt) },
    /** From the side, near enough for both. */
    film(eye, aim, camera, dt) {
      const a = f[0].s, b = f[1].s, A = innerWidth / innerHeight, edge = !touch ? 1.25 : A >= 1 || lying() ? 1.75 : 1.15, wide = A >= 1 ? A : lying() ? 1 / A : min(1.3, 1 / A) * A
      camera.fov = ease(camera.fov, 42, 5, dt)
      const far = max(touch ? 6 : 4.4, min(15, (abs(b - a) / 2 + edge + (touch && f.some(o => o.up >= 0) ? 0.5 : 0)) / (tan(0.3665) * wide))) * (part === 'over' && winner >= 0 ? 0.82 : 1), k = 1 - exp(-(part === 'ready' ? 4.5 : 8) * dt)
      V.copy(C).addScaledVector(D, (a + b) / 2); aim.lerp(V.setY((touch && A < 1 && !lying() ? 0.3 : 1.2) + 0.25 * max(f[0].y, f[1].y)), k)
      V.x -= D.z * far; V.z += D.x * far; V.y = 1.3 + far * 0.05; eye.lerp(V, k)
      you.hidden = lying() || !(part === 'ready' && t > 0.5 || part === 'fight' && t < 1.5); if (you.hidden) return
      V.copy(C).addScaledVector(D, f[i].s).setY(f[i].y + 2.15).project(camera); const [x, y] = point((V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight); you.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 100%)`
    },
  }
  return self
}
