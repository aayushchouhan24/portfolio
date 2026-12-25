// A fight between two, in the white world or on the streets of the manga world, seen from the side: how it is asked for, how the fighters move, the camera and the bars. What a blow does is decided in world/duel.js; here it is only shown.
import * as THREE from 'three'
import { lying, point } from '../game/lying.js'
import { AGAIN, BACKFIST, BODY, BOTH, CROSS, CROUCH, DUCKED, FLY, FRONT, FURY, GUARD, HEAVY, HIGH, HOLD, JAB, KICK, LEAP, LIMBS, LOW, LYING, MOVES, NEXT, QUICK, RAGE, RISE, SHIN, SHOULDER, STAND, START, THROW, WAIT, WIDE, WINS, blowOf, finds, holds, loosens } from '../world/duel.js'
import { stride } from './hero.js'
import { POSES as INK } from './ink.js'
import { PARTNER, createPartner } from './partner.js'
import { ease, smooth } from './stage.js'

const { abs, atan2, exp, hypot, max, min, sin, tan } = Math, HURT = 29, THROWN = 30, HELD = 38, ASIDE = 39, DODGE = 0.42   // DODGE: seconds a step to the side takes
// arms: forward, outward, twist, elbow; legs: forward, outward, twist, knee, toes
const STANCE = t => ({ hips: [0, 0, 0], turn: [0, 0.55, 0], spine: [0.2 + sin(t * 5) * 0.03, 0.1, 0], head: [-0.05, -0.55, 0], armL: [1.05 + sin(t * 5) * 0.05, 0.05, 0, 1.75], armR: [0.7 - sin(t * 5) * 0.05, 0.1, 0, 2.05], legL: [0.55 + sin(t * 5) * 0.03, 0.1, 0, 0.62, 0.02], legR: [-0.38, 0.14, 0, 0.5, -0.3] })
const WALL = { turn: [0, 0.4, 0], spine: [0.1, 0, 0], head: [0.28, -0.3, 0], armL: [1.55, -0.2, 0, 2.3], armR: [1.5, -0.2, 0, 2.3], legL: [0.35, 0.1, 0, 0.6, 0.1], legR: [-0.5, 0.14, 0, 0.55, -0.3] }
const DUCK = { turn: [0, 0.45, 0], spine: [0.5, 0, 0], head: [-0.35, -0.4, 0], armL: [1.2, 0.05, 0, 1.9], armR: [0.9, 0.1, 0, 2.1], legL: [1.7, 0.18, 0, 2.1, 0.35], legR: [0.75, 0.2, 0, 2.15, -0.4] }, SHELL = { ...DUCK, spine: [0.7, 0, 0], armL: [1.7, -0.2, 0, 2.2], armR: [1.6, -0.2, 0, 2.2] }
const HOP = { spine: [0.35, 0, 0], head: [-0.2, 0, 0], armL: [0.6, 0.6, 0, 1.2], armR: [0.6, 0.6, 0, 1.2], legL: [1.5, 0.1, 0, 2, -0.2], legR: [1.1, 0.1, 0, 2.1, -0.3] }
const REEL = { spine: [-0.55, 0.25, 0], head: [-0.5, 0.2, 0], armL: [0.8, 0.8, 0, 0.5], armR: [0.4, 0.95, 0, 0.6], legL: [0.6, 0.1, 0, 0.7, 0], legR: [-0.2, 0.12, 0, 0.55, 0] }, FLUNG = { spine: [-0.45, 0, 0], head: [-0.4, 0, 0], armL: [2.2, 0.7, 0, 0.3], armR: [2, 0.8, 0, 0.4], legL: [0.8, 0.15, 0, 0.6, -0.4], legR: [0.45, 0.2, 0, 0.8, -0.4] }
const WON = t => ({ hips: [0, 0, 0], spine: [-0.12, 0, 0], head: [-0.2, 0, 0], armR: [2.95, 0.12, 0, 0.15 + abs(sin(t * 5)) * 0.35], armL: [0.1, 0.55, 0, 1.6], legL: [0.12, 0.16, 0, 0.05, 0.05], legR: [-0.1, 0.16, 0, 0.05, 0] })
const JABBED = { spine: [0.25, -0.35, 0], turn: [0, 0.35, 0], armL: [1.62, -0.05, 0, 0.02], armR: [0.7, 0.1, 0, 2.1], legL: [0.75, 0.08, 0, 0.6, 0], legR: [-0.6, 0.1, 0, 0.25, -0.5] }, CROSSED = { spine: [0.25, 0.55, 0], turn: [0, 0.3, 0], armR: [1.62, -0.1, 0, 0.02], armL: [0.8, 0.1, 0, 2.1], legL: [0.75, 0.08, 0, 0.7, 0], legR: [-0.65, 0.1, 0, 0.3, -0.6] }
const POSES = {
  wall: WALL, duck: DUCK, shell: SHELL, hop: HOP, reel: REEL, flung: FLUNG, jab: JABBED, cross: CROSSED,
  knee: { spine: [-0.1, 0.3, 0], turn: [0, 0.2, 0], armL: [0.9, 0.3, 0, 1.5], armR: [0.3, 0.5, 0, 1.3], legR: [1.6, 0.05, 0, 2.1, -0.2], legL: [-0.02, 0.06, 0, 0.2, 0] },
  kick: { spine: [-0.5, 0.35, 0], turn: [0, 0.2, 0], head: [0.35, 0, 0], armL: [0.7, 0.5, 0, 1.2], armR: [-0.4, 0.6, 0, 0.7], legR: [1.72, 0.02, 0, 0.02, 0.2], legL: [-0.12, 0.06, 0, 0.12, 0] },
  sweep: { spine: [0.45, 0.5, 0], turn: [0, 0.2, 0], head: [-0.3, -0.3, 0], armL: [0.3, 0.7, 0, 0.7], armR: [-0.5, 0.6, 0, 0.5], legL: [1.75, 0.2, 0, 2.3, 0.4], legR: [1.42, 0, 0, 0.04, 0.2] },
  dip: { ...DUCK, armR: [-0.5, 0.15, 0, 1.3], spine: [0.7, 0.4, 0] },
  upper: { spine: [-0.25, -0.4, 0], turn: [0, 0.1, 0], head: [-0.35, 0, 0], armR: [2.9, -0.05, 0, 0.35], armL: [0.2, 0.3, 0, 1.4], legL: [0.3, 0.08, 0, 0.15, -0.4], legR: [-0.25, 0.1, 0, 0.1, -0.6] },
  fly: { spine: [-0.3, 0.3, 0], turn: [0, 0.2, 0], head: [0.25, 0, 0], armL: [0.7, 0.6, 0, 1.2], armR: [-0.5, 0.7, 0, 0.6], legL: [1.1, 0.1, 0, 2.2, -0.3], legR: [1.35, 0.02, 0, 0.02, 0.2] },
}
/** The same, from the poses of the drawn world. */
const block = p => ({ hips: [0, 0, 0], turn: [0, 0.2, 0], spine: [p.lean, (p.twist || 0) * 0.6, p.roll || 0], head: [-(p.nod || 0), 0, 0], armL: [p.armL[0], -p.armL[1], 0, p.armL[2]], armR: [p.armR[0], p.armR[1], 0, p.armR[2]], legL: [p.legL[0], -p.legL[1], 0, p.legL[2], 0], legR: [p.legR[0], p.legR[1], 0, p.legR[2], 0] })
for (const n in INK) POSES[n] ??= block(INK[n])
Object.assign(POSES, { lp: JABBED, rp: CROSSED })
const pose = (name, t) => name === 'stance' ? STANCE(t) : name === 'won' ? WON(t) : POSES[name]
/** Each blow: how one draws back, how it lands, how high, the number others are told, and what it is called. In the order of MOVES. */
const BLOWS = [
  ['stance', 'lp', 1.45, 25, 'Jab'], ['kneeL', 'side', 1.15, 26, 'Side kick'], ['shell', 'sweep', 0.35, 27, 'Sweep'], ['dip', 'upper', 1.7, 28, 'Uppercut'], ['hop', 'fly', 1.4, 31, 'Fly kick'], ['stance', 'rp', 1.5, 32, 'Straight'], ['cock', 'elbow', 1.3, 33, 'Elbow'], ['chamber', 'boot', 1.2, 34, 'Long boot'],
  ['coil', 'round', 1.65, 35, 'Spin kick'], ['stance', 'grab', 1.2, 36, 'Throw'], ['shell', 'rise', 1.1, 37, 'Kick up'], ['knee', 'high', 1.6, 40, 'High kick'], ['dipL', 'body', 1.1, 41, 'Body blow'], ['knee', 'front', 1, 42, 'Front kick'], ['duck', 'ducked', 0.95, 43, 'Low jab'], ['knee', 'shin', 0.45, 44, 'Low kick'],
  ['hop', 'hopkick', 1.6, 45, 'Hop kick'], ['cock', 'lunge', 1.2, 46, 'Lunge'], ['hop', 'spear', 1.3, 47, 'Flying kick'], ['cock', 'palms', 1.2, 48, 'Palms'], ['coil', 'backfist', 1.5, 49, 'Back fist'], ['stance', 'grab', 1.2, 50, 'Over throw'], ['coil', 'blaze', 1.3, 51, 'Rage'],
], DUCKS = [2, DUCKED]   // DUCKS: after these one is still down
/** What a fighter does, by the number their page tells: the name of the pose. */
export const DOES = { [STAND]: 'stance', [GUARD]: 'wall', [CROUCH]: 'duck', [LOW]: 'shell', [LEAP]: 'hop', [HURT]: 'reel', [THROWN]: 'flung', [HELD]: 'held', [ASIDE]: 'aside', ...Object.fromEntries(BLOWS.map(([, hit, , n]) => [n, hit])) }
/** Two that hold on: which throw it is. */
const throws = kind => MOVES[kind]?.at === 'grab', TAP = 0.14, TWICE = 0.26, CHORD = 0.06   // seconds: a direction let go sooner was a tap; between two taps; between two buttons that count as one press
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

/** mates: who is here; manga.ring: see manga.js; act: { jump(), guard(held) } for fingers; who(): our name; paused(): a menu is open; stick: the left thumb, { id: null when it is up, x, y: where it came down, dx, dy }. */
export function createDuel({ root, white, manga, mates, make, touch, send: world, tone, act, stick, who, paused }) {
  const rings = [whiteRing(white), manga.ring], C = new THREE.Vector3(), D = new THREE.Vector3(), from = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3()
  const fresh = () => ({ s: 0, y: 0, v: 0, push: 0, kind: -1, t: 0, side: 0, does: STAND, stun: 0, up: -1, h: 0, gone: 0, due: Infinity, slide: null, aside: -1, way: 1, low: false })
  let ring = rings[0], on = false, part = '', t = 0, time = 0, i = 0, foe = null, names = [], f = [fresh(), fresh()], left = 0, stop = 0, winner = -1, vy = 0, free = 0, want = [], lost = 0, held = '', dir = '', across = { is: 0, at: -9, was: 0 }, upright = { is: 0, at: -9, used: true }, rush = { way: 0, till: -9, run: false }, ducked = 0, risen = -9, heard = 0, answers = false, called = 0, was = '', spent = false, tried = false, twice = false, chain = 0, leap = 0, sure = 0, guess = null, last = -1, hold = null, dodge = 0, combo = 0, partner = null, level = 0, again = 0, row = 0, before = null, asked = null, waits = null, target = null, first = true

  /** To the world, or to who practises with us. */
  const send = wish => { if (partner) partner.tell(wish); else world(wish) }

  // ---- the bars
  const kbd = (text, pad) => { const e = make('kbd', { textContent: text }); e.dataset.pad = pad; return e }
  const side = () => { const name = make('b'), bar = make('u'), late = make('s'), wins = make('em'), note = make('p', { className: 'note', hidden: true }); return { note, box: make('div', {}, name, make('i', {}, late, bar), make('div', { className: 'line' }, wins, note)), name, bar, late, wins } }
  const L = side(), R = side(), sides = [L, R], clock = make('span', { className: 'clock' }), word = make('strong', { hidden: true }), quit = make('button', { type: 'button', className: 'quit' }, kbd('Q', 'R3'), make('span', { textContent: 'Give up' })), you = make('div', { className: 'you', textContent: 'You', hidden: true })
  const buzz = ms => { if (touch) navigator.vibrate?.(ms) }
  const pad = (text, cls, does, up) => { const b = make('button', { type: 'button', textContent: text, className: cls, onpointerdown(e) { e.preventDefault(); e.stopPropagation(); if (up) try { b.setPointerCapture(e.pointerId) } catch {} does() } }); if (up) b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; return b }
  const limbs = [1, 2, 3, 4].map(n => pad('', `limb n${n}`, () => self.press(n))), grip = pad('Throw', 'grip', () => self.press(13)), force = pad('Palms', 'force', () => self.press(12)), knob = make('u'), thumb = make('div', { className: 'thumb' }, knob)
  /** What the buttons do right now stands on them. */
  const name = (b, text) => { if (b.textContent !== text) b.textContent = text }
  const help = make('button', { type: 'button', textContent: 'Moves', onclick(e) { e.stopPropagation(); self.moves() } }), list = make('div', { className: 'moves', hidden: true, onclick(e) { e.stopPropagation(); self.moves(false) } })
  const hud = make('div', { className: 'duel', hidden: true }, L.box, clock, R.box, word, make('div', { className: 'ends' }, quit, help), list, you, ...touch ? [thumb, make('div', { className: 'blows' }, pad('Step', 'step', () => self.step(1)), grip, force, pad('Guard', 'guard', () => act.guard(true), () => act.guard(false)), ...limbs)] : [])
  word.setAttribute('role', 'status'); R.box.className = 'right'
  const button = make('button', { type: 'button', className: 'ask', hidden: true, onclick(e) { e.stopPropagation(); self.dare() } })
  quit.onclick = e => { e.stopPropagation(); self.quit() }
  const calm = () => { sure = 0; quit.classList.remove('red'); quit.lastChild.textContent = part === 'wait' ? 'Leave' : 'Give up' }
  root.append(hud, button)
  const shout = (text, long) => { word.textContent = text; word.classList.toggle('long', text.length > 8); word.hidden = false; for (const a of word.getAnimations()) a.cancel(); word.animate([{ opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, offset: 0.12 }, { opacity: 1, scale: 1, offset: 0.85 }, { opacity: 0, scale: 1 }], { duration: long, easing: 'ease-out' }).onfinish = () => { word.hidden = true } }
  /** A word that stays, while nothing goes on. */
  const still = text => { for (const a of word.getAnimations()) a.cancel(); word.textContent = text; word.classList.add('long'); word.hidden = false }
  /** A word under the bars of one of the two: what just happened to them, or what they did. */
  const note = (k, text) => { const e = sides[k].note; e.textContent = text; e.hidden = false; for (const a of e.getAnimations()) a.cancel(); e.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: 0.1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], 1300).onfinish = () => { e.hidden = true } }
  const health = hp => (health.now = hp).forEach((v, k) => { sides[k].bar.style.scale = sides[k].late.style.scale = `${v / 100} 1`; sides[k].bar.classList.toggle('low', v <= FURY) })
  health.now = [100, 100]
  const wins = won => won.forEach((n, k) => { sides[k].wins.textContent = '★'.repeat(n) + '☆'.repeat(max(0, WINS - n)) })

  // ---- a star where a blow lands
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, map: (() => { const e = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = e.getContext('2d'); for (const [r, c] of [[62, '#0b0b0f'], [52, '#ffcf33'], [30, '#fff']]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10, q = r * (k % 2 ? 0.55 : 0.85 + 0.15 * sin(k * 7)); g.lineTo(64 + Math.cos(a) * q, 64 + sin(a) * q) } g.fill() } const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; return m })() }))
  star.visible = false; star.renderOrder = 9; rings[0].scene.add(star)
  let flash = 1, big = 1

  const facing = k => k ? -1 : 1, turnOf = k => atan2(-D.x * facing(k), -D.z * facing(k))
  const mate = () => mates.list.find(m => m.id === foe)
  /** The pose of a fighter, us or them. */
  function show(o, k, body, dt) {
    let name, speed = 18, tip = 0, down = 0, walk = 0, y = o.y, deep = 0
    if (o.up >= 0) {
      const q = min(1, o.up / HEAVY), rise = smooth(o.up, HEAVY + LYING * 0.45, HEAVY + LYING), ko = part === 'over' || part === 'end'
      y = o.h * (1 - q) + (o.low ? 1.5 : 4.6) * q * (1 - q); name = rise && !ko ? 'duck' : 'flung'; tip = 1.5 * smooth(q, 0, 0.55) * (ko ? 1 : 1 - rise); down = tip / 1.5 * smooth(q, 0.5, 1); speed = 14
    } else if (part === 'end' && winner === k) name = 'won'
    else if (hold) { name = hold.by === k ? 'grab' : 'held'; speed = 22; if (hold.by !== k) y = 0.06 + abs(sin(time * 22)) * 0.03 }
    else if (throws(o.kind) && o.t > MOVES[o.kind].wind + HOLD * 0.5) { name = o.kind === SHOULDER ? 'over' : 'hurl'; speed = 26 }
    else if (o.stun > 0) { name = 'reel'; speed = 30 }
    else if (o.aside >= 0) { name = 'aside'; speed = 26; deep = sin(min(1, o.aside / DODGE) * Math.PI) * 0.95 * o.way }
    else if (o.kind >= 0) { const m = MOVES[o.kind], [back, hit] = BLOWS[o.kind], wait = o.kind === JAB || o.kind === DUCKED ? 0.13 : 0.2; name = o.t < m.wind * 0.6 ? back : o.t < m.wind + wait ? hit : DUCKS.includes(o.kind) ? 'duck' : 'stance'; speed = o.t < m.wind * 0.6 ? 20 : o.t < m.wind + wait ? 36 : 15 }
    else if (y > 0.05) name = 'hop'
    else {
      name = DOES[o.does] || 'stance'
      if (abs(o.v) > 0.4 && o.does !== CROUCH && o.does !== LOW) { o.gone += o.v * facing(k) * dt / 1.5; walk = min(1, abs(o.v) / 3) * 0.8 }
    }
    ring.put(body, name, { at: P.set(C.x + D.x * o.s + D.z * deep, C.y, C.z + D.z * o.s - D.x * deep), turn: turnOf(k), y, tip, down, walk, run: smooth(abs(o.v), 4, 7) * 0.5, gone: o.gone }, speed, dt)
  }
  const pass = (o, dt) => { o.t += dt; o.stun -= dt; if (o.aside >= 0 && (o.aside += dt) > DODGE) o.aside = -1; if (o.kind >= 0 && o.t > MOVES[o.kind].long) o.kind = -1; if (o.up >= 0 && (o.up += dt) > HEAVY + LYING && part === 'fight') o.up = -1; o.push *= exp(-7 * dt) }
  const start = (o, kind, quick) => { o.kind = kind; o.t = 0; o.aside = -1; o.due = MOVES[kind].wind - (quick ? QUICK : 0); ring.sound('swing') }
  /** What a blow looks like where it lands. k: who is hit. */
  function impact(k, guarded, up, kind, counter = 0) {
    const o = f[k], m = MOVES[kind], y = BLOWS[kind][2], push = -facing(k) * m.push * (guarded ? 0.6 : 1)
    buzz(k === i ? guarded === 1 ? 12 : 45 : guarded ? 8 : 18); V.copy(C).addScaledVector(D, o.s + facing(k) * 0.35).setY(y + (o.up >= 0 ? 0.5 : 0))
    if (k === i) o.push = push; else o.slide = { push, from: o.s, t: 0, late: null, off: 0, w: 1 }
    star.position.copy(V); flash = 0; big = guarded ? 0.45 : up ? 1.5 : 0.7 + m.hurt * 0.035; stop = guarded ? 0.03 : up ? 0.11 : 0.06
    if (guarded === 1) { if (m.open) { f[1 - k].stun = m.open; f[1 - k].kind = -1; if (k !== i) free = m.open } return ring.sound('step') }
    if (up === 3) return ring.landed(V, false)
    combo = combo && (o.stun > 0 || o.up >= 0) ? combo + 1 : 1; if (combo > 1) note(1 - k, `${combo} hits`); else if (counter) note(1 - k, 'Counter!')
    o.aside = -1
    o.kind = -1; o.stun = m.stun + 0.12 * counter; if (k === i) { want = []; free = 0 }
    if (up) { o.low = up === 2; o.h = max(0, o.up >= 0 && o.up < HEAVY ? 0.8 : o.y); o.up = 0; o.y = 0; if (k === i) vy = 0 }
    ring.landed(V, up || m.hurt > 9 || counter)
  }
  /** Our blow lands: we see it now. The word of the world comes a little later, with what it cost; if it says something else, that holds. */
  function reach(kind) {
    if (NEXT[kind]) { chain = time + 0.36; last = kind }
    const o = f[1 - i], m = MOVES[kind]
    if (part !== 'fight' || throws(kind) || o.up >= 0 || o.aside >= 0 || abs(o.s - f[i].s) > m.far || !finds(o.does, m.at, o.y)) return
    const guarded = o.stun <= 0 && o.kind < 0 ? holds(o.does, m.at) : 0
    const up = guarded ? 0 : m.up ? 1 : m.fell ? 2 : 0
    impact(1 - i, guarded, up, kind); guess = { kind, guarded, up, till: time + 0.6 }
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
  const off = () => { if (!on) return; on = false; hud.hidden = true; star.visible = false; list.hidden = true; if (partner) { partner = null; mates.take(mates.place, [], [PARTNER]); again = time + 12 } else before = foe; foe = null; word.hidden = true; act.guard(false); ring.done() }
  /** Nothing goes on: k is away. */
  const halt = (k, long) => { part = 'wait'; t = 0; left = long; hold = null; limbs.forEach(b => b.classList.remove('now')); want = []; f.forEach(o => { o.kind = -1; o.stun = 0; o.aside = -1; o.v = o.push = o.y = 0; o.slide = null; if (o.up >= 0) o.up = HEAVY + LYING - 0.01 }); vy = 0; calm(); still(k === i ? 'Reconnecting' : `Waiting for ${names[k]}`) }

  const HEAR = {
    ask(id, name) { asked = { id, name, till: time + 12 }; tone('page', 0.6); buzz([30, 60, 30]) },
    go(k, id, who, [x, z, dx, dz]) {
      const here = on ? ring : rings.find(r => r.free); if (!here) return send(['yield'])
      ring = here
      on = first = true; i = k; foe = id; names = who; C.set(x, 0, z); D.set(dx, 0, dz); asked = waits = null; lost = 0; winner = -1; heard = called = time; rush.till = -9; t = 0; part = 'ready'; from.copy(ring.pos).setY(0)
      sides.forEach((s, n) => { s.name.replaceChildren(make('span', { textContent: who[n] }), ...n === k ? [make('small', { textContent: 'You' })] : []) }); chain = leap = 0; act.guard(false); calm(); hud.hidden = false; ring.begin()
    },
    /** hp: when it goes on after somebody was away. */
    round(n, won, hp) { if (!on) return; part = 'ready'; t = 0; calm(); if (!hp) spent = false; hold = null; last = -1; combo = dodge = 0; limbs.forEach(b => b.classList.remove('now')); f = [fresh(), fresh()]; from.copy(ring.pos).setY(0); free = vy = 0; want = []; rush.till = -9; health(hp || [100, 100]); wins(won); clock.textContent = ''; shout(hp ? 'On we go!' : `Round ${n}`, 1500); tone('page', 0.7) },
    fight(long) { if (!on) return; part = 'fight'; t = 0; left = long; shout('Fight!', 800); tone('kapow', 0.6) },
    move(k, kind) { if (on && k !== i) { if (kind === RISE) f[k].up = -1; start(f[k], kind) } },
    /** The world still knows of our fight, or it does not: then nobody is left here alone. */
    here() { answers = true; heard = time; if (on && part === 'cut') part = was },
    none() { answers = true; if (on && !partner && part !== 'end') HEAR.end(-1, 'lost') },
    /** One of us is away. The fight waits for them so many seconds. */
    wait(k, long) { if (on && part !== 'end') halt(k, long) },
    aside(k, way = 1) { if (on && k !== i) { f[k].aside = 0; f[k].way = way; f[k].kind = -1; ring.sound('swing') } },
    /** One has hold of the other: who is held can still tear loose. */
    grab(by, kind = THROW) {
      if (!on) return
      tried = false; hold = { by, kind, t: 0 }; f.forEach(o => { o.kind = -1; o.stun = 0; o.aside = -1; o.slide = null; o.push = 0 }); want = []; free = HOLD; ring.sound('step'); buzz(by === i ? 15 : 60)
      if (by !== i) { const n = loosens(kind), key = document.body.classList.contains('pad') ? ' XY'[n] : ' UI'[n]; note(i, touch && key.length && !document.body.classList.contains('pad') ? 'Get loose!' : `${key} to get loose!`); limbs[n - 1].classList.add('now') }
    },
    loose() { if (!on) return; hold = null; limbs.forEach(b => b.classList.remove('now')); f.forEach((o, k) => { o.kind = -1; o.stun = 0.3; o.push = 0; if (k === i) o.push = -facing(k) * 4 }); free = 0.3; note(i, 'Loose!'); ring.sound('swing'); stop = 0.05 },
    hit(k, hp, guarded, up, kind, _, counter = 0) {
      if (!on) return
      health(hp)
      const said = k !== i && guess?.kind === kind && time < guess.till ? guess : null; if (k !== i) guess = null
      if (throws(kind)) { hold = null; limbs.forEach(b => b.classList.remove('now')); f[1 - k].kind = kind; f[1 - k].t = MOVES[kind].wind + HOLD * 0.5 + 0.01; if (k !== i) free = 0.45 }
      if (said?.guarded === guarded && said.up === up) { if (counter) note(1 - k, 'Counter!'); return }   // as we saw it
      if (said) { f[k].stun = 0; f[k].slide = null; f[k].up = -1 }
      impact(k, guarded, up, kind, counter)
    },
    over(w, won, how) { if (!on) return; part = 'over'; t = 0; winner = w; hold = null; limbs.forEach(b => b.classList.remove('now')); first = false; wins(won); if (how === 'ko') buzz(120); shout(how === 'ko' ? 'K.O.' : w < 0 ? 'Draw' : 'Time', 1900); tone('slam', 0.8); if (how === 'ko' && w >= 0 && f[1 - w].up < 0) { f[1 - w].up = 0; f[1 - w].h = 0; f[1 - w].low = true } },
    /** why: 'left' or 'gave up', 'away': nobody came back, 'lost': the world knows nothing of it any more. */
    end(w, why) { if (!on) return; part = 'end'; t = 0; winner = w; hold = null; if (partner && w === i) level = min(4, level + 1); clock.textContent = ''; shout(why === 'lost' ? 'The fight is off' : why === 'away' ? 'Nobody won' : why && w === i ? `${names[1 - i]} ${why}` : w < 0 ? 'Draw' : w === i ? 'You win!' : `${names[w]} wins`, 2700); tone('win', 0.7) },
  }
  /** Asks the world now and then whether our fight goes on. When it is silent, our own line is broken: that is said, and nobody stands there for ever. */
  function line() {
    if (time > called + 1) { called = time; world(['here']) }
    if (answers && part !== 'end' && part !== 'cut' && time > heard + 3.5) { was = part; const h = left; halt(i, WAIT); part = 'cut'; if (was === 'wait') left = h }
  }
  /** Where the stick is, as a word like 'df', and what was tapped with it. A tap twice ahead or back is a dash, one up or down a step aside; held up it is a jump. */
  function steer({ x, y }, fw) {
    const far = hypot(x, y), a = far < 0.4 ? -1 : (Math.round(atan2(y, x * fw) / (Math.PI / 4)) + 8) % 8   // 0 ahead, 2 down, 4 back, 6 up
    dir = a < 0 ? '' : ['f', 'df', 'd', 'db', 'b', 'ub', 'u', 'uf'][a]
    const h = dir === 'f' ? fw : dir === 'b' ? -fw : 0, v = dir[0] === 'u' ? -1 : dir[0] === 'd' ? 1 : 0
    if (h !== across.is) { if (h) { if (h === across.was && time - across.at < TWICE) rush = { way: h, till: time + (h === fw ? 0.2 : 0.16), run: h === fw }; across.was = h; across.at = time } else rush.run = false; across.is = h }
    if (v !== upright.is) { if (!v && !upright.used && time - upright.at < TAP) self.step(upright.is); upright.is = v; upright.at = time; upright.used = !v || dir.length > 1 }
    if (v < 0 && !upright.used && time - upright.at >= TAP || v < 0 && dir.length > 1 && time - upright.at > TAP && time - upright.at < TAP + 0.05 && !want.length) { upright.used = true; leap = time + 0.15 }
  }
  const self = {
    get on() { return on }, get foe() { return on ? foe : null }, get part() { return part },
    hear(what, ...a) { HEAR[what]?.(...a) },
    /** For the others: see world/duel.js. */
    get does() { const o = f[i]; return o.up >= 0 ? THROWN : hold ? hold.by === i ? BLOWS[hold.kind][3] : HELD : o.stun > 0 ? HURT : o.aside >= 0 ? ASIDE : o.kind >= 0 ? BLOWS[o.kind][3] : o.does },
    /** We ask who is near, or say yes to who asked us. */
    dare() { if (!on && !target) return self.practise(); if (!on && target && waits?.id !== target.id) { send(['dare', target.id]); if (asked?.id !== target.id) waits = { id: target.id, till: time + 12 } } },
    /** A fight with a partner of paper, here on the page. */
    practise() {
      const r = rings.find(r => r.free); if (on || partner || !r) return
      again = 0; asked = waits = null; const early = []; let hear = (...m) => early.push(m)
      partner = createPartner({ me: { name: who(), place: r === rings[0] ? 1000 : 2000, at: [r.pos.x, 0, r.pos.z, 0] }, level, hear: (...m) => hear(...m) })
      hear = (...m) => HEAR[m[0]]?.(...m.slice(1)); for (const m of early) hear(...m)
      if (!on) partner = null
    },
    get practising() { return !!partner },
    /** All that one can do, on a sheet. A fight with a partner waits meanwhile. */
    moves(open = list.hidden) {
      if (!on) return
      list.hidden = !open; if (!open) return
      const pads = document.body.classList.contains('pad'), [A, B, X, Y] = pads ? ['X', 'Y', 'A', 'B'] : touch ? ['L fist', 'R fist', 'L foot', 'R foot'] : ['U', 'I', 'J', 'K'], to = i ? '←' : '→', off = i ? '→' : '←', down = i ? '↙' : '↘', back = i ? '↘' : '↙', up = i ? '↖' : '↗'
      const it = (keys, name, more) => make('li', {}, make('span', {}, ...keys.map(k => make('code', { textContent: k }))), make('b', { textContent: name }), make('small', { textContent: more }))
      list.replaceChildren(make('h3', { textContent: 'Moves' }), make('ul', {},
        it([A, B, A], 'Jab, straight, elbow', 'High, high, middle'), it([A, B, Y], 'Jab, straight, spin kick', 'The last one is high: crouch under it'), it([X], 'Side kick', 'Middle: finds who crouches'), it([Y], 'High kick', 'Throws them up if it catches them striking'),
        it([down, B], 'Uppercut', 'Throws them up: go on hitting them in the air'), it([up, X, Y], 'Hop kick', 'Either foot. Over low blows, and throws them up'), it([down, A, B], 'Body blow, straight', 'Middle, high'), it([down, Y, Y], 'Front kick, high kick', 'Middle, high'),
        it(['↓', A], 'Low jab', 'From a crouch, quick'), it(['↓', X, Y], 'Low kick, high kick', 'Low, then high'), it([back, Y], 'Sweep', 'Low. Knocks down'),
        it([off, A, B], 'Back fist, straight', 'Catches a step aside'), it([off, B], 'Elbow', 'Throws them up if it catches them striking'), it([off, Y], 'Spin kick', 'Knocks down'), it([to, Y], 'Long boot', 'Far. Knocks down'),
        it([to, to, B], 'Lunging fist', 'From far away'), it([to, to, Y], 'Flying kick', 'From even farther'),
        it(pads ? ['RB'] : touch ? ['Throw'] : [`${A}+${X}`, 'O'], 'Throw', `Goes through a guard. Crouch under it, or press ${A} to get loose`), it(pads ? ['LB'] : [`${B}+${Y}`], 'Over the shoulder', `Press ${B} to get loose`),
        it(pads ? ['RT'] : touch ? ['Palms'] : [`${A}+${B}`, 'P'], 'Both palms', `Knocks down. With ${FURY} or less left it is your rage, once a round`),
        it([off], 'Hold: guard', 'Stops high and middle blows'), it([back], 'Hold: guard low', 'Stops low blows'), it([`${to} ${to}`, `${off} ${off}`], 'Dash, dash back', 'Tap twice. Hold the second one to run'), it(['Tap ↑', 'Tap ↓'], 'Step aside', 'Past what goes straight ahead'), it(['Hold ↑'], 'Jump', 'A foot in the air: flying kick'), it([X, Y], 'Kick up', 'While you lie on the floor. Left or right rolls away')), make('p', { textContent: touch && !pads ? 'Tap to go on' : pads ? 'View to go on' : 'H to go on' }))
    },
    /** A button goes down: 1 and 2 the fists, 3 and 4 the feet, 13, 24 and 12 two at once. */
    press(n) {
      if (!on || part !== 'fight') return
      const now = { n, dir, dash: time < rush.till + 0.2 && rush.way === facing(i), rising: ducked <= 0 && time < risen, at: time }, was = want.at(-1) || held
      upright.used = true
      if (was && time - was.at < CHORD) { const both = { 12: 12, 13: 13, 24: 24 }[[was.n, n].sort().join('')]; if (both) { if (was === held) held = ''; else want.pop(); want.push({ ...now, n: both }); return } }
      want.push(now); if (want.length > 3) want.shift()
    },
    /** Out of the line. way: -1 away from who looks on, 1 toward them. */
    step(way) { const o = f[i]; if (on && part === 'fight' && !hold && o.stun <= 0 && o.up < 0 && free <= 0 && !o.y && dodge <= 0) { o.aside = 0; o.way = way; dodge = AGAIN; free = 0.3; o.kind = -1; send(['aside', way]); ring.sound('off') } },
    /** Giving up asks once more: the button is near the thumbs. now: it has been asked already. */
    quit(now) { if (!on || part === 'end') return; if (part === 'cut') return off(); if (now || part === 'wait' || sure > 0) { calm(); send(['yield']) } else { sure = 2.5; quit.classList.add('red'); quit.lastChild.textContent = 'Really give up?' } },
    stop() { if (on) off(); asked = waits = target = null; again = 0; button.hidden = true },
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
      const once = free && !on && !target && time < again; button.hidden = !target && !once
      if (once) { const [w, h] = lying() ? [innerHeight, innerWidth] : [innerWidth, innerHeight], text = level ? 'Practise again, harder' : 'Practise again'; button.style.translate = `calc(${w / 2}px - 50%) calc(${h * 0.62}px - 50%)`; if (button.lastChild?.textContent !== text) { button.replaceChildren(kbd('G', 'Y'), make('span', { textContent: text })); button.classList.remove('red') } }
      if (!target) return
      target.sign.visible = false; V.copy(target.pos).setY(target.pos.y + 2.45).project(camera)
      const back = V.z > 1 ? -1 : 1, [x, y] = point((V.x * back + 1) / 2 * innerWidth, (1 - V.y * back) / 2 * innerHeight), [w, h] = lying() ? [innerHeight, innerWidth] : [innerWidth, innerHeight]
      button.style.translate = `calc(${max(150, min(w - 150, back < 0 ? x < w / 2 ? 0 : w : x)).toFixed(1)}px - 50%) calc(${max(130, min(h - 40, back < 0 ? h / 2 : y)).toFixed(1)}px - 100%)`   // whoever stands behind us is at the side
      const text = asked?.id === target.id ? `Fight ${target.name}!` : waits?.id === target.id ? `Waiting for ${target.name}` : `${before === target.id ? 'Rematch' : 'Challenge'} ${target.name}`
      if (button.lastChild?.textContent !== text) { button.replaceChildren(kbd('G', 'Y'), make('span', { textContent: text })); button.classList.toggle('red', asked?.id === target.id) }
    },
    get hint() { return !first || part !== 'ready' && (part !== 'fight' || t > 5) ? '' : document.body.classList.contains('pad') ? 'X Y fists, A B feet. Hold back to guard, tap up or down to step aside, RB throws. View shows all moves' : touch ? 'Four buttons: left and right fist, left and right foot. Hold back to guard. Tap Moves for all of them' : 'U I fists, J K feet. Hold back to guard, tap W or S to step aside, U+J throws. H shows all moves' },
    /** In place of walking. */
    update(dt, input) {
      if (partner && (paused() || !list.hidden)) dt = 0
      else if (partner) { const r = ring === rings[0] ? white.state : manga.state, at = r && partner.update(dt, r.slice(1)); if (at && ((row += dt) > 0.05 || !mate())) { row = 0; mates.take(mates.place, [at], []) } if (!on) return }
      time += dt; t += dt; const o = f[i], other = f[1 - i], fw = facing(i), m = mate()
      if (stop > 0) { stop -= dt; dt = 0 } else if (part === 'over' && t < 0.9) dt *= 0.35
      if (!partner) line()
      if (part === 'wait' || part === 'cut') { const s = String(max(0, Math.ceil(left - t))); if (clock.textContent !== s) clock.textContent = s; if (part === 'cut' && t > WAIT) return off() }
      if (m) { lost = 0; V.copy(m.pos).sub(C); const s = slid(other, V.dot(D), dt); if (dt > 0) other.v = ease(other.v, (s - other.s) / dt, 12, dt); other.s = s; other.y = other.up >= 0 ? 0 : max(0, m.pos.y); other.does = m.act >= STAND && m.act <= LEAP ? m.act : STAND } else if (partner || !answers) { if ((lost += dt) > 3) return off() }   // a world that does not say whether the fight goes on
      if (hold) hold.t += dt; if (combo && other.stun <= 0 && other.up < 0 && o.stun <= 0 && o.up < 0) combo = 0; dodge -= dt
      const due = o.kind >= 0 && o.t < o.due; pass(o, dt); if (due && o.kind >= 0 && o.t >= o.due) reach(o.kind); pass(other, dt); free -= dt; if (sure > 0 && (sure -= dt) <= 0) calm()
      if (part === 'fight') { left -= dt; const text = String(max(0, Math.ceil(left))); if (clock.textContent !== text) clock.textContent = text }
      if (part === 'ready') {
        const k = smooth(t, 0, 0.9), far = from.distanceTo(V.copy(C).addScaledVector(D, -fw * START))
        o.s = -fw * START; o.v = 0; o.does = STAND
        show(o, i, null, dt); if (k < 1 && far > 0.3) ring.glide(V.copy(C).addScaledVector(D, o.s).lerp(from, 1 - k), k * far / 3, dt)
      } else {
        const able = part === 'fight' && !hold && o.stun <= 0 && o.up < 0, can = able && free <= 0
        steer(input, fw); const back = dir[0] === 'b' || dir === 'db' || dir === 'ub', low = dir[0] === 'd'
        if (low && !o.y) { ducked += dt; risen = time + 0.22 } else if (ducked) { if (ducked < 0.2) risen = -9; ducked = 0 }
        const floor = part === 'fight' && o.up > HEAVY + 0.1
        if (input.hit) self.press(1); if (input.dash) self.press(2)   // the mouse
        while (want.length && time > want[0].at + 0.34) want.shift()
        if (hold && hold.by !== i && want.length) { const { n } = want.shift(); if (!tried && n < 3) { tried = true; send(['strike', n === 1 ? JAB : CROSS]) } want = [] }
        if (input.jump) leap = time + 0.15
        if (can && time < leap && !o.y) { vy = 6.6; leap = 0; ring.sound('off') }
        if (vy || o.y) { vy -= 22 * dt; o.y = max(0, o.y + vy * dt); if (!o.y) { vy = 0; ring.sound('step') } }
        if (floor && !o.rolled && abs(input.x) > 0.6) { o.rolled = true; o.push = Math.sign(input.x) * 7 } else if (!floor) o.rolled = false
        const next = time < chain ? last : -1, rage = !spent && health.now[i] <= FURY
        if (want.length) {
          const w = want[0], kind = blowOf(w.n, { dir: w.dir, dash: w.dash, rising: w.rising, air: o.y > 0.05 && o.kind < 0, floor, last: next, rage }), follows = able && next >= 0 && NEXT[next].includes(kind) && !(kind === JAB && twice), swap = BOTH.includes(kind) && LIMBS.includes(o.kind) && o.t < CHORD + 0.02 && part === 'fight' && !hold && o.stun <= 0
          if (kind >= 0 && (kind === RISE ? floor : kind === FLY ? can && o.y > 0.25 : !o.y && (can || follows) || swap)) {
            if (kind === RISE) o.up = -1; if (kind === RAGE) spent = true; if (swap) { vy = 0; o.y = 0 } else if (MOVES[kind].hop) vy = MOVES[kind].hop
            chain = 0; last = -1; dodge = min(dodge, 0.3); rush.till = min(rush.till, time); start(o, kind, follows); twice = follows && kind === JAB; free = MOVES[kind].long; send(['strike', kind]); held = w; want.shift()
          }
        }
        const idle = part === 'fight' && !hold && o.aside < 0 && o.kind < 0 && o.stun <= 0 && o.up < 0
        if (idle && !o.y) { const dashes = time < rush.till, go = low || input.guard || abs(input.x) < 0.2 ? 0 : back ? 2.6 : rush.run || input.run ? 6.2 : 3.2, guards = (back || input.guard) && !(dashes && rush.way === -fw); o.v = dashes && !low ? rush.way * 8.6 : ease(o.v, Math.sign(input.x) * go, 16, dt); o.does = low ? guards ? LOW : CROUCH : guards ? GUARD : STAND } else if (!o.y) o.v = ease(o.v, o.kind >= 0 && o.t < MOVES[o.kind].wind ? fw * (throws(o.kind) ? 2.6 : [17, 18].includes(o.kind) ? 5 : 1.4) : 0, 14, dt)
        if (o.y) o.does = LEAP; else if (!idle) o.does = STAND
        o.s = max(-WIDE, min(WIDE, o.s + (o.v + o.push) * dt)); if (m && part === 'fight') { const gap = hold ? 0.8 : 1.15; o.s = i ? max(o.s, min(WIDE, other.s + gap)) : min(o.s, max(-WIDE, other.s - gap)); if (hold && hold.by === i) o.s = ease(o.s, other.s - fw * gap, 14, dt) }
        show(o, i, null, dt)
        if (touch) { const at = { dir, dash: time < rush.till + 0.2 && rush.way === fw, rising: ducked <= 0 && time < risen, air: o.y > 0.05 && o.kind < 0, floor, last: next, rage }; limbs.forEach((b, n) => name(b, hold && hold.by !== i ? 'Loose!' : BLOWS[max(0, blowOf(n + 1, at))][4])); name(force, rage ? 'Rage!' : 'Palms'); force.classList.toggle('now', rage) }
        sides[i].box.classList.toggle('rage', rage)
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
      const far = max(touch ? 6 : 4.4, min(15, (abs(b - a) / 2 + edge + (touch && f.some(o => o.up >= 0) ? 0.5 : 0)) / (tan(0.3665) * wide))) * (part === 'over' && winner >= 0 ? 0.82 : hold ? 0.86 : 1), k = 1 - exp(-(part === 'ready' ? 4.5 : 8) * dt)
      V.copy(C).addScaledVector(D, (a + b) / 2); aim.lerp(V.setY((touch && A < 1 && !lying() ? 0.3 : 1.2) + 0.25 * max(f[0].y, f[1].y)), k)
      V.x -= D.z * far; V.z += D.x * far; V.y = 1.3 + far * 0.05; eye.lerp(V, k)
      you.hidden = lying() || !(part === 'ready' && t > 0.5 || part === 'fight' && t < 1.5); if (you.hidden) return
      V.copy(C).addScaledVector(D, f[i].s).setY(f[i].y + 2.15).project(camera); const [x, y] = point((V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight); you.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 100%)`
    },
  }
  return self
}
