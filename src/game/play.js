// Us in the block world: legs, eyes, hands and what they show. We walk by ourselves; everything else is decided by realm.js, here or on the server, and what we do is shown at once.
import * as THREE from 'three'
import { BLOCKS, H, HEAT, ID, LEVEL, ROAM, SEEN, SIDES, W, TILE, inside, boxesAt, walk } from '../world/land.js'
import { angles, flight, soaring, righting, tumble } from './flight.js'
import { GAP, BACK as BEHIND, ITEMS, POWER, acts, breakTime, carried, offhand, partOf, winged, wingsOnly } from '../world/items.js'
import { createBag } from '../world/bag.js'
import { CALM, HAND, UNSEEN, back, chain, createBodies, holds, lay, modelOf } from './bodies.js'
import { lookOf } from '../world/looks.js'
import { icon } from './icons.js'
import { createArrange, rotate } from './arrange.js'
import { REACH as THUMB, RUN, createStick } from './stick.js'
import { blocked, cellOf, glide, move, rayBlock, rayBox, stream, wet } from '../world/body.js'
import { knock as blow, thrown as hurl } from '../world/knock.js'
import { createRelics } from './relics.js'
import { createBoards } from './boards.js'
import { createChat } from './chat.js'
import { createCrowd } from './crowd.js'
import { createShips } from './ships.js'
import { createOnline } from './online.js'
import { createDrops } from '../world/drops.js'
import { plan } from '../world/ground.js'
import { BEASTS, CARRY, along, createShows } from './shows.js'
import { createScene } from './scenes.js'
import { createRing } from './ring.js'
import { track } from '../world/track.js'
import { createHud } from './hud.js'
import { createLife } from '../world/life.js'
import { createDebug } from './debug.js'
import { BACK, createMenu, fullscreen, LOGIN } from './menu.js'
import { inner } from './pace.js'
import { bigMap, createMinimap } from './minimap.js'
import { createMobs } from '../world/mobs.js'
import { createMoved } from './moved.js'
import { createLink } from './net.js'
import { createScreens, paint } from './screens.js'
import { S, set, watch } from './settings.js'
import { tilts } from '../tilt.js'
import { createSky, secondsLeft } from '../world/sky.js'
import { createSound } from './sound.js'
import { createTalk } from './talk.js'
import { SKY, gustAt, updraft } from '../world/island.js'
import { PORTAL, SIGN, SPAWN } from '../world/spot.js'
import { createGate } from './gate.js'
import { NOTES } from '../world/landmarks.js'
import { crown, toss, tossed, under as clear } from '../world/fall.js'
import { landing } from '../world/landing.js'
import { SECRETS } from '../world/tale.js'
import { FEATS, giftOf, nextStory } from '../world/feats.js'
import { GATE, course, plunge, stationAt, stationOf } from '../world/stations.js'
import { crumb, icon as iconOf } from './tiles.js'
import { pixelFont } from './letters.js'
/** Windows in which one reads or writes: no monster comes for us meanwhile. */
const READS = new Set(['talk', 'memory', 'guide', 'write', 'name', 'login', 'account'])

const $ = id => document.getElementById(id), { lerp } = THREE.MathUtils
const REACH = 5, ARM = 3.4, STEP = 1 / 120, SECOND = 40   // SECOND: the slot of the other hand
const TALL = { stand: 1.8, sneak: 1.5, flat: 0.6, sit: 1.2, glide: 0.6 }, EYE = { stand: 1.62, sneak: 1.27, flat: 0.4, sit: 1.05, glide: 0.4 }
const MOVES = { KeyW: 'ahead', ArrowUp: 'ahead', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'sneak', ShiftRight: 'sneak', ControlLeft: 'run', ControlRight: 'run' }
new FontFace('Pixel', pixelFont()).load().then(f => document.fonts.add(f))   // here, not in the style sheet: the start screen does not need it
const STROKE = Math.PI / 2.66 / 0.55, FILM = 'film', ALONE = 'Connecting to the shared world. Until then you play alone'
const POSES = ['stand', 'sneak', 'flat', 'sit', 'glide'], VIEWS = ['first', 'back', 'front']

/** The arm of the three whom a friend can play. */
const CAST = { naruto: { sleeve: '#f0801a', skin: '#f4c8a0' }, sakura: { sleeve: '#f4c8b0', skin: '#f4c8b0' }, sai: { sleeve: '#23232c', skin: '#efe2d8' } }
/** The curse mark on our own arm: from which stage on, where, and how large, in sixteenths. */
/** The signs our two hands make, right and left: where, how the arm is turned and tipped, how many fingers are out. The cross is the one for shadow clones. */
const SEALS = {
  cross: [[[0.08, -0.27, -0.9, 6, -30, 2], [-0.13, -0.12, -1.0, -80, -38, 2]]],
  seal: [[[0.11, -0.24, -1, 14, -40, 2], [-0.11, -0.24, -1, -14, -40, 2]], [[0.08, -0.15, -1, 72, -38, 0], [-0.08, -0.3, -0.94, -10, -36, 1]], [[0.1, -0.2, -1, 6, -40, 1], [-0.1, -0.2, -1, -6, -40, 1]]],
}
const CREEPS = [[1, 0.9, 6.4, 0, 1, 3, 4.8], [1, 0, 8.4, -0.8, 4.8, 2.4, 1], [1, -0.7, 10.6, 0, 0.9, 2.4, 4.7], [2, -1, 7.2, 0, 0.8, 2.6, 4.8], [2, 0, 5.6, 1, 4.8, 3, 0.8], [2, 0, 10.9, 0.9, 4.7, 1.6, 0.8], [3, 0, 9.4, 0, 4.9, 0.6, 4.9], [3, 1, 11.4, 0, 0.7, 1.5, 4.7], [3, 0, 7.6, 0, 4.9, 0.5, 4.9]]
/** Someone standing in the world. from: { eye, yaw, pitch }, where the film will leave us. Until arrive() the film is running: the world is live, but we have no hands yet. */
export function createPlayer(world, canvas, camera, from) {
  let withSound = false, given = null, gaze = null, trip = null, falling = false, met; const live = new Promise(r => { met = r })   // given: where the world has us standing, gaze: and looking, [yaw, pitch], if it knows; trip: the other world we are in instead; falling: the ship has let us go; live: it has told us how it looks
  const slots = Array(POWER + 1).fill(null)   // 0..8 the bar, 9..35 the bag, 36..39 worn, 40 the other hand, 41 the storm wings, 42 the power of a lord
  const me = { pos: from.eye.clone().setY(from.eye.y - EYE.stand), v: new THREE.Vector3(), half: 0.3, tall: TALL.stand, ground: false }, { pos, v } = me
  const head = from.eye.clone(), eye = from.eye.clone(), aim = new THREE.Vector3(0, 0, -1), turn = new THREE.Quaternion(), headTurn = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), cursor = new THREE.Vector3(), t1 = new THREE.Vector3()
  const root = new THREE.Matrix4(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), F = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1)
  let yaw = from.yaw, pitch = from.pitch, body = yaw, left = 0, walked = 0, sway = 0, eyeUp = EYE.stand, high = pos.y, pose = 'stand', edged = -9, blown = false, lift = 0, lifting = 0, crawl = false, running = false, flying = false, wings = false, burn = 0, hopped = 0, tapped = 0, clock = 0
  const lag = { x: yaw, y: pitch }   // the hands come a little after the head
  let shown, changed = 0, equip = 0, calmly = 0, up1 = 0   // calmly: seconds in which our hand rises slowly, for we are just back in our head; what our hand shows, and how far it is up
  const flown = new THREE.Vector3(), air = flight(), drawn = {}, shot = { on: false }, spun = { q: null, x: 0, y: 0, vx: 0, vy: 0, side: 0, left: 0, roll: 0, turn: 0, vturn: 0 }   // how our body and wings move while we fly
  const LATE = 1.7, trail = new THREE.Vector3()   // seconds before the end from which the camera turns to the station; where the camera believes we are
  let homing = 0, whole = true   // homing: 0 to 1, how far the camera is on its way back into our head; whole: it is still outside of us
  let soar = null, behind = 0   // our flight between two stations: { way, t, to, yaw, pin: the word of the world that we are there }, and how far the camera has fallen back for it
  let slot = 0, view = 0, held = false, zoom = 1, swing = 0, tilt = 0, bare = false
  let target = null, prey = null, mining = false, mined = 0, mineKey = '', stage = -1, using = false, again = 0, chew = 0, bite = 0, pull = 0, guard = false, since = 9, flew = -9, fallen = 0, home = null, asleep = 0, bed = null, sign = '', signAt = 0, knock = 0, soaked = false, heardAt = 0
  let ghost = false   // a spectator, see mode() in realm.js
  let free = null   // the free camera: { pos, v, yaw, pitch }. We stay where we are
  let peeks = false   // the map is open only while its key is held
  /** How heavy a power feels, when, and where in what it is told its place stands. */
  const WEIGHT = { rasenhit: [0.6, 0.3], thunder: [0.85, 0.16], boltstep: [0.7, 0.42, 3], pteradive: [0.6, 0.55], firewings: [0.8, 0.45], neckslam: [1, 0.62], dinobeam: [0.5, 0.7, 3], homies: [0.75, 0.75, 3], souls: [0.4, 0.3], arms: [0.8, 0.98, 4], burrow: [0.8, 0.85, 3], kilo: [1, 0.9], pounce: [0.8, 0], firetower: [0.7, 0.3], lionroar: [0.8, 0.38], tailsweep: [0.8, 0.42], waxfist: [0.8, 0.4], moleclaws: [0.75, 0.34], slap: [0.7, 0.5], thornrow: [0.4, 0.1], change: [0.5, 0], dragonfire: [0.45, 0.2], dragonrise: [0.8, 1], darkness: [0.95, 1.05], seaquake: [1, 0.06], sandstorm: [0.4, 0.3], spada: [0.55, 0.05], fireball: [0.55, 0.3, 3], icefield: [0.4, 0], beast: [0.6, 0], stomp: [0.85, 0], blast: [0.8, 0], blades: [0.3, 0], sandburst: [0.45, 0], doom: [0.5, 0] }
  let lunge = null   // see its handler: who we shoot at, until when
  let kick = 0   // the lens widens for a moment
  let form = null   // the animal we are for a while: { what, born, ends }
  let carry = null   // see CARRY in shows.js
  let slide = null   // we changed places with a clone: the eye glides there from where it was, whichever view we have
  let filmed = null   // the scene that runs, see scenes.js: it has the camera, and we stand still
  let casts = '', cast = 0, bitten = 0   // the stance of a power, and how much of it is left
  const rests = {}   // when each power is ready again
  let thrown = -9, came = 0, debug = false, frames = 0, counted = 0, fps = 0
  let seq = 0, truth = {}, signs = new Map(), told = '', toldAt = 0, away = null, born = 0, shut = false   // truth: what the world last said about us; shut: it shut the window, not we
  const MORNING = 3.4   // seconds in bed until the sun is up
  const keys = {}, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0, far: 0 }, look = { id: null }
  const touch = matchMedia('(pointer: coarse)').matches, ring = touch ? createStick($('hud')) : null
  if (touch && window.visualViewport) {   // what the keyboard leaves us to see: the chat and every page with a field fit into that
    const eye = window.visualViewport, page = document.documentElement, fit = () => {
      const typing = eye.height < page.clientHeight * 0.75, was = page.classList.contains('typing')
      page.style.setProperty('--seen', `${Math.round(eye.height)}px`); page.style.setProperty('--off', `${Math.round(eye.offsetTop)}px`); page.classList.toggle('typing', typing)
      if (typing && !was) document.activeElement?.scrollIntoView({ block: 'nearest' })
    }
    eye.addEventListener('resize', fit); eye.addEventListener('scroll', fit); fit()
  }
  const sfx = createSound(), wake = () => { if (withSound && navigator.userActivation?.hasBeenActive !== false) { sfx.wake(); withSound = false } }   // browsers allow sound only after a click

  const plain = world.land.blocks.slice()   // the island as it was made: what the world tells us is what differs
  const life = createLife(slots, {})   // only holds the numbers: they come from the world
  const known = new Set(), game = {
    world, sfx, me, eye, head, life, turn, slots, known, awake: false, players: [], found: new Set(), feats: new Set(), missions: {}, mission: (id, yes) => act('mission', id, yes), swap: id => act('hand', id), part: who => act('part', who), parts: null, name: '', draft: { id: '', pass: '', kind: '', waits: false }, who: 1, folk: [], crew: [], stats: { time: 0, walked: 0, jumps: 0, mined: 0, placed: 0, crafted: 0, killed: 0, deaths: 0 },
    hand: () => slots[slot],
    paper: () => ({ canvas: world.paper, links: world.links, island: world.island }),
    /** One move in the bag: here at once, and for real where the world is. Returns whether it was one. */
    move(op) { const done = bag.move(op); act('move', op); return done },
    closed(kind, more) {
      if (kind === 'name' && !more) link.called = game.name
      if (bag.kind) { bag.close(); if (!shut) act('shut') }
      if (kind === 'chest' || kind === 'ender' || kind === 'shell') sfx('shut')
      if (!more && !touch && !life.dead) grab()
    },
  }
  const bag = game.bag = createBag({ slots, known, stats: { crafted: 0 }, life: { get god() { return life.god }, gain() {} }, sfx, drop() { sfx('swing') } })
  const sky = game.sky = createSky(world, world.make), drops = game.drops = createDrops(game), mobs = game.mobs = createMobs(game), crowd = createCrowd(game), relics = createRelics(game, touch), boards = createBoards(world), screens = createScreens(game), hud = createHud(life, () => game.stats.day_mark === game.sky.days + 1 ? secondsLeft(game.sky) : 0), minimap = createMinimap(world)
  const touched = new Set()   // cells that were ever unlike the island as it was made
  world.changed = cells => { for (const [x, y, z] of cells) touched.add(x + z * W + y * W * W); sky.changed(cells) }

  // ---- the line to the world
  let ride = null   // the boat we sit in: { id, yaw, turn: how fast it turns, beat }
  let lastStop = -1, crawling = false, returning = false   // on the way back through the sky
  const ships = createShips(world)   // of the others, on their way home
  const moved = createMoved(() => link.join(), sfx)
  const link = game.link = createLink({ hear, spot: () => pos.toArray(), landed: () => player.away !== FILM || player.seen, state(where, why) {
    if (where === 'alone') { link.send(['hard', S.difficulty]); if (link.ready) say('The shared world is here again. You can join it in the menu'); else if (why) chat.line(why === 'banned' ? 'You were sent out for good. This world is just for you' : 'You were sent out. This world is just for you; the menu takes you back', 1); else say(ALONE) }
    if (where === 'lost') setTimeout(() => { if (link.where === 'lost') say('The line is broken. Trying again') }, 2500)   // mostly it is back before anybody notices
    if (where === 'elsewhere') { still(); moved.show() } else moved.hide()
    if (where !== 'shared') { away = null; game.talk?.near([]) }
  } })
  /** Tells the world what we do. The number at the end comes back with the answer. */
  /** What one sees of what we wear: only wings, if an admin hides the rest. */
  const body_ = () => partOf(slots) || modelOf(game.name), dress = () => Object.assign(game.bare || partOf(slots) ? wingsOnly(slots) : [36, 37, 38, 39, BEHIND].map(i => slots[i]), { curse: life.curse })
  const gourd = () => slots[BEHIND]?.id === 'sandgourd' && (game.hip ? 'hip' : 'gourd')
  game.hang = on => { game.hip = on; act('hip', on) }
  game.hide = on => { game.bare = on; act('bare', on) }
  const arena = createRing(world); let walled = -9   // the wall around a fight; when we last ran against it
  let towed = null   // the way a film takes us, see track.js
  let shadows = 0   // until when our clones are out
  const act = (...wish) => { if (link.where === 'shared' || link.where === 'alone') link.send([...wish, ++seq]) }
  const put = flat => { const cells = []; for (let i = 0; i < flat.length; i += 4) if (world.get(flat[i], flat[i + 1], flat[i + 2]) !== flat[i + 3]) cells.push(flat.slice(i, i + 4)); if (cells.length) world.set(cells); if (hung && !world.sign.visible) world.hang() }   // we dug at its wall and were not allowed to: the map hangs there still
  let hung = false   // whether the map hangs, as the world has it
  const spot = (x, y, z) => new THREE.Vector3(x, y, z)
  $('guest').append(Object.assign(document.createElement('b'), { textContent: 'You play as a guest' }), touch ? 'Tap to keep your things' : 'Your things stay in this browser only. Press Esc, then Account, to keep them everywhere.')
  document.addEventListener('visibilitychange', () => { if (document.hidden) link.save() })
  addEventListener('pagehide', () => link.save())
  /** What was achieved is shown one after the other, once nothing else is open. */
  const cheer = []; let cheered = false, invited = false
  setInterval(() => {
    if (!cheer.length || cheered || !playing() || document.hidden) return
    const [item, name, ...lines] = cheer.shift(), box = $('feat'); cheered = true
    box.replaceChildren(Object.assign(new Image(), { src: iconOf(item), alt: '' }), ...[['b', name], ...lines.map(l => ['span', l])].map(([tag, textContent]) => Object.assign(document.createElement(tag), { textContent })))
    box.hidden = false; setTimeout(() => { box.hidden = true; cheered = false }, 5000)
  }, 300)
  /** Whoever has read nothing yet is asked to, once a visit. */
  function invite() { if (invited) return; invited = true; setTimeout(() => { if (!game.found.size) cheer.push(['book', 'Read about me first', 'Follow the yellow arrow to the first station', `Your reward: ${nextStory(game.found).gift}`]) }, 20000) }
  const HEAR = {
    hello(h) {
      game.admin = !!h.admin; game.bare = !!h.bare; game.hip = !!h.hip
      if (h.land !== world.land.mark[0] && renew()) return   // the world was made anew with other land than ours. Not twice in a minute: then the page is the newer one, and the world follows it
      const asking = LOGIN.includes(screens.kind) && (game.draft.waits || !link.me.as) && screens.kind   // they were about to log in
      if (!asking) game.draft.kind = game.draft.pass = ''
      crowd.clear(); ships.clear(); game.talk.back(); if (screens.kind) { shut = true; screens.close(true); shut = false }
      gaze = h.look; trip = null; ride = null; me.half = 0.3; seq = 0; truth = {}; away = null; signs = new Map(h.signs)
      Object.assign(game, { name: h.name, found: new Set(h.found), feats: new Set(h.feats), missions: h.missions || {} }); invite()
      if (life.dead) back2life()
      if (asleep) { asleep = 0; canvas.style.opacity = '' }
      const { blocks } = world.land, want = new Map(), cells = []
      for (const c of touched) want.set(c, plain[c])
      for (let i = 0, c = 0; i < h.cells.length; i += 2) want.set(c += h.cells[i], h.cells[i + 1])
      for (const [c, id] of want) if (blocks[c] !== id) cells.push([c % W, Math.floor(c / W / W), Math.floor(c / W) % W, id])
      if (cells.length) world.set(cells)
      soar = null
      link.send(['slot', slot])
      if (player.away) { link.send(['menu', away = 2]); if (player.away !== FILM && !returning) act('gate', 1); player.away.again?.() }   // at once, not with the next frame: a hidden window draws none, and our body would stand on the island
      hung = h.sign; world.hang(!!h.sign)
      met(); if (asking && !(asking === 'login' && link.me.as)) go(asking); else askName()
    },
    resume(at) { if (player.away === FILM && !player.seen) trip = at; else if (!player.away || player.away === FILM) link.send(['back']) },   // we play on the island already: then that is where we are
    named(name) { game.name = link.called = name; if (screens.kind === 'name') go(); else if (LOGIN.includes(screens.kind)) go('pause') },
    unnamed(why) { if (screens.kind === 'name' || LOGIN.includes(screens.kind)) game.unnamed?.(why); else say(why) },
    account(text) { game.refused?.(text) },
    letter(why) { game.answered?.(why) },
    linked() { link.me.linked = true; if (screens.kind === 'account') go('account') },
    back(x, y, z, pin, soft) {
      if (soar) { if (soar.t < soar.way.long && soar.t > soar.way.long - 1 && Math.hypot(x - soar.to[0], z - soar.to[2]) < 0.1) { soar.pin = pin; return } alight(x, z) }   // its clock is a little ahead: we come down first
      if (player.away === FILM) { given = [x, y, z]; pos.set(x, y, z) }
      else if (!soft || Math.hypot(pos.x - x, pos.z - z) > 6 || Math.abs(pos.y - y) > 4) { pos.set(x, y, z); v.set(0, 0, 0); high = y }
      link.send(['ok', pin]); told = ''
    },
    form(id, what, secs, ours, still) { if (!ours) return crowd.form(id, what, secs, clock, still); form = { what, still, born: still && form?.what === what && form.ends > clock ? form.born : clock, ends: clock + secs }; if (still !== 1) Object.assign(dash, { until: clock + 0.95, next: clock + 1.2, x: -Math.sin(yaw) * 12.5, z: -Math.cos(yaw) * 12.5 }) },
    /** A power takes us along: we are there already, and see how we get there. */
    /** A great moment: for as long as it lasts the camera is not ours. */
    scene(name, ...a) {
      if (player.away || life.dead || free) return; if (screens.kind) go()
      filmed = createScene(name, a, { who: n => mobs.list.reduce((best, m) => m.name === n && !m.dying && !m.hid && (!best || m.pos.distanceTo(pos) < best.pos.distanceTo(pos)) ? m : best, null), room }); if (!filmed) return
      still(); carry = null; sfx.hush?.(); $('scene').hidden = false; $('scene').querySelector('p').replaceChildren(); document.body.classList.add('filmed')
    },
    carry(how, h = 0) { if (how === 'leaf') slide = { from: pos.clone(), t: 0 }; else if (CARRY[how] && !player.away) carry = { ...CARRY[how], h, t: 0, from: pos.clone(), at: pos.clone() } },
    set: put,
    hang() { hung = true; world.hang() },
    unhang() { hung = false; world.hang(false) },
    /** Something to see, see vfx.js. What is heavy shakes us. */
    /** A Rasengan grows in the hand of somebody for so many seconds: who: 0: ours. mob: it is a creature. secs 0: it is gone. */
    spin(who, mob, secs, big) { const b = mob ? mobs.list.find(m => m.uid === who) : who ? crowd.people.find(o => o.uid === who) : self; if (!b) return; if (secs) { b.spin = { t: 0, secs, big, seed: Math.random() }; b.palm = null } else if (b.spin) b.spin.gone ??= 0 },
    /** We shoot ahead, at a creature if it is given, for at most so many seconds. */
    lunge(uid, secs) { lunge = { uid, until: clock + secs }; kick = 1 },
    fx(name, ...a) { if (player.away) return; shows.play(name, ...a); world.vfx.play(name, ...a); if (name === 'slam') quake = Math.max(quake, Math.min(1, a[3] / 5) * Math.max(0, 1 - Math.hypot(a[0] - pos.x, a[1] - pos.y, a[2] - pos.z) / Math.max(20, a[3] * 5))); else if (WEIGHT[name]) { const [heavy, late, i = 0] = WEIGHT[name], near = Math.max(0, 1 - Math.hypot(a[i] - pos.x, a[i + 1] - pos.y, a[i + 2] - pos.z) / 34); setTimeout(() => { quake = Math.max(quake, heavy * near); kick = Math.max(kick, heavy * near) }, late * 1000) } else if (name === 'tread') quake = Math.max(quake, 0.3 * Math.max(0, 1 - Math.hypot(a[0] - pos.x, a[2] - pos.z) / 24)) },
    /** The cold: frost grows in from the edges of what we see. */
    dust() { const f = $('dust'); f.hidden = false; f.getAnimations().forEach(a => a.cancel()); f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.9, offset: 0.6 }, { opacity: 0 }], 2600) },
    chill() { const f = $('chill'); f.hidden = false; f.getAnimations().forEach(a => a.cancel()); f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0 }], 3200) },
    slip() { slipped = 0.5; $('slip').hidden = false; $('slip').getAnimations().forEach(a => a.cancel()); $('slip').animate([{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1.05, offset: 0.2 }, { opacity: 0, scale: 1.1 }], 700) },
    sfx(name, vol, x, y, z) { if (x === undefined) sfx(name, vol); else sfx(name, vol, spot(x, y, z), eye) },
    block(id, vol, how, x, y, z) { sfx.block(id, vol, how, spot(x, y, z), eye) },
    burst(x, y, z, id, n, color, wide) { world.burst(x, y, z, id, n, color ? () => color : undefined, wide) },
    now: (rows, gone) => crowd.now(rows, gone),
    mates: (place, rows, gone) => player.away?.mates?.take(place, rows, gone),
    town: rows => player.away?.town?.(rows),
    soar(...a) { if (player.away) player.away.soar?.(a[0]); else takeOff(...a) },
    blow: (id, hard) => player.away?.struck?.(id, hard),
    duel: (...m) => player.away?.duel?.hear(...m),
    news: text => player.away?.news?.(text),
    near: people => game.talk.near(people),
    rtc: (id, text) => game.talk.hear(id, text),
    said: (id, text) => game.talk.said(id, text),
    groups: (list, mine) => game.talk.grouped(list, mine),
    nogroup: text => screens.kind === 'group' ? game.talk.refused?.(text) : say(text),
    feat(id) { const f = FEATS.find(f => f.id === id); if (!f) return; game.feats.add(id); cheer.push([f.item, f.name, f.text, `You got ${giftOf(f)}`]) },
    ship: (id, row) => ships.now(id, row),
    wave: (id, how) => crowd.wave(id, how),   // how: one of the stances of bodies.js, while a power leaves them
    you: adopt,
    say: text => say(text),
    line(text, loud) { chat.line(text, loud); const [, who, words] = filmed && /^([A-Z][a-z]+): (.+)/.exec(text) || []; if (!words) return; const p = $('scene').querySelector('p'), b = Object.assign(document.createElement('b'), { textContent: who }); p.replaceChildren(b, words); setTimeout(() => b.parentNode === p && p.replaceChildren(), 5500) },   // said, and gone again
    /** A lord calls out what he does. */
    call(text) { const c = $('call'); c.textContent = text; c.getAnimations().forEach(a => a.cancel()); c.animate([{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, offset: 0.75 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 1700, easing: 'ease-out', fill: 'forwards' }) },
    commands(all) { chat.commands = all },
    hurt(push) { land(); sfx('hurt'); tilt = 1; $('hurt').animate([{ opacity: 0.55 }, { opacity: 0 }], 450); if (push) { hurl(v, push); flew = clock; running = false } },
    struck(id, push) { const o = crowd.people.find(o => o.uid === id); if (o && crowd.struck(id, push)) sfx('hurt', 1, o.pos, eye) },
    miss: id => crowd.miss(id),
    spot: (...at) => crowd.spot(...at),
    ride(id, course) {
      if (id) { ride = { id, yaw: course, turn: 0, beat: 0 }; me.half = 0.6; me.tall = TALL.sit; pose = 'sit'; crawl = crawling = running = false; keys.sneak = false; say(touch ? 'Tap Sneak to get out' : 'Press Shift to get out') } else if (ride) { ride = null; me.half = 0.3; pose = 'stand'; high = pos.y }
    },
    push(x, y, z) { v.x += x; v.y += y; v.z += z },
    die, born: back2life,
    open(kind, box) { bag.open(kind, box); show(kind, box) },
    shut() { if (bag.kind) { shut = true; screens.close(); shut = false } },
    write(k, text) { show('sign', { text, done(text) { act('write', text) } }) },
    sign(k, text) { signs.set(k, text); sign = '' },
    talk(id) { game.tale = id; go('talk') },
    led(legs) { still(); wings = flying = false; ride = null; towed = { way: track(legs), t: 0 } },   // a film takes us along
    ring(...a) { arena.set(...a); if (a[2]) sfx('charge', 0.7) },   // a fight is closed off, or open again
    parts(may) { game.parts = may },   // whom of the three we could play for a friend, told before Tsunade speaks
    mission(all) { game.missions = all; if (all.oro === 1) sfx.warm?.() },
    clones(n, secs) { shadows = n ? performance.now() + secs * 1000 : 0 },
    seek(id) { game.seek = { id, till: performance.now() + 3e5 } },   // a lord sent us to somebody: the line under the small map leads there for a while
    memory(id, first) { game.found.add(id); game.tale = id; game.first = first; go('memory') },
    sleep: lieDown,
    rise() { if (bed && asleep) { asleep = MORNING; bed.was = [bed.yaw, 0]; bed.stood = null } },
    gate() { game.gate?.() },
  }
  function hear([what, ...a]) { if (!player.away || what !== 'sfx' && what !== 'block') HEAR[what]?.(...a) }   // the film and the worlds behind the gate have their own sound
  /** Our own state, as the world has it. What we moved about ourselves counts until it has seen all of that. */
  function adopt(you) {
    Object.assign(truth, you)
    if (you.known) for (const id of you.known) known.add(id)
    if (you.stats) Object.assign(game.stats, you.stats)
    if (you.who) game.who = you.who
    if (you.folk) { game.folk = you.folk; online.told() }
    if (you.crew) { game.crew = you.crew; const n = you.crew.length; $('crew').hidden = !n; $('crew').textContent = `${n} golem${n === 1 ? '' : 's'}${touch ? '' : ' at work'}` }
    if (you.sky) { const [time, days, raining] = you.sky, off = Math.abs(sky.time - time); if (off > 0.008 && off < 0.992) sky.time = time; sky.days = days; sky.next = raining === sky.raining ? Infinity : -1 }
    if (you.life) {
      const [hp, food, sat, air, fire, xp, level, god, , effects, spirit, wounds = 0] = you.life, was = life.god, been = ghost
      Object.assign(life, { hp, food, sat, air, fire, xp, level, god })
      life.effects.clear(); life.wounds = wounds
      for (const [name, left, strength] of effects) life.effects.set(name, { left, strength })
      ghost = !!spirit
      if (ghost !== been) { flying = wings = false; v.set(0, 0, 0); high = pos.y; keys.sneak = false; release(); $('hud').classList.toggle('ghost', ghost) }
      if (god !== was || ghost !== been) { game.mode = ghost ? 'spectator' : god ? 'creative' : 'survival'; flying = false; high = pos.y; sfx('level'); say(`${ghost ? 'Spectator' : god ? 'Creative' : 'Survival'} mode`) }
      if (god !== was) { $('hud').classList.toggle('creative', god); bars() }   // bars names what is in slot 6 first, so that it does not talk over this
    }
    if (truth.seq !== seq || !(you.slots || you.more || 'seq' in you)) return
    truth.slots?.forEach((s, i) => { slots[i] = s && { ...s } })
    const [carried, grid, box] = truth.more || []
    if (!bag.kind || !truth.more) return
    bag.carried = carried && { ...carried }
    bag.grid.forEach((_, i) => { bag.grid[i] = grid[i] ? { ...grid[i] } : null })
    if (Array.isArray(box) && Array.isArray(bag.box)) box.forEach((s, i) => { bag.box[i] = s && { ...s } }); else if (box && bag.box) Object.assign(bag.box, box, box.slots && { slots: box.slots.map(s => s && { ...s }) })
  }
  /** Where we are and how we look, about twelve times a second. */
  function report(dt) {
    const idle = player.away || screens.kind === 'name' || screens.kind === 'login' ? 2 : +!game.awake   // 2: in the film, still choosing a name or on the way back from another world, not on the island yet: nobody sees or touches us
    if (idle !== away) { away = idle; link.send(['menu', idle]) }
    if (player.away && player.away !== FILM) { if (!returning && (toldAt += dt) > 2) { toldAt = 0; act('gate', 1) } return }   // nobody of us stays behind on the island, not even after the line broke
    if ((toldAt += dt) >= (clock - flew < 0.6 ? 0.03 : 0.08)) tellSpot()   // in the air from a blow more often: the others watch
  }
  function tellSpot() {
    if (life.dead || asleep || player.away || soar) return
    const n = k => Math.round(k * 1000) / 1000, row = ['go', n(pos.x), n(pos.y), n(pos.z), n(yaw), n(pitch), POSES.indexOf(pose), +running + (spun.q ? 32 + Math.round(Math.atan2(Math.sin(spun.left), Math.cos(spun.left)) / Math.PI * 31) << 3 : 0), ride ? n(ride.yaw) : 0], text = row.join()
    if (text === told && toldAt < 1) return
    told = text; toldAt = 0
    link.send(row)
  }

  // ---- moving
  const pad = SECRETS.findIndex(s => s.id === 'north') * 3   // where the land says that board stands
  let keyed = 0
  const under = () => world.get(Math.floor(pos.x), Math.floor(pos.y - 0.1), Math.floor(pos.z)) || ID.dirt
  const fits = tall => !blocked(world, pos, me.half, tall)
  /** One step in the boat: ahead and back with the oars, left and right turn it. We look where it turns. */
  function row() {
    const on = k => +(!!keys[k] && !life.dead && !screens.kind && !free), ahead = Math.max(-1, Math.min(1, on('ahead') - on('back') - (screens.kind || free ? 0 : stick.dy))), side = Math.max(-1, Math.min(1, on('left') - on('right') - (screens.kind || free ? 0 : stick.dx)))
    if (on('sneak')) { keys.sneak = false; act('alight'); return }
    let depth = 0
    while (depth < 1 && wet(world, pos, depth + 0.02)) depth += 0.04
    const k = 1 - Math.exp(-(depth ? 1.5 : 6) * STEP), pace = depth ? (ahead > 0 ? 8 : 2.6) * ahead : ahead * 1.2, s = depth ? stream(world, pos) : { x: 0, z: 0 }
    ride.turn += (side * (depth ? 2 : 0.8) - ride.turn) * (1 - Math.exp(-5 * STEP))
    ride.yaw += ride.turn * STEP; yaw += ride.turn * STEP
    v.x += (-Math.sin(ride.yaw) * pace + s.x * 1.4 - v.x) * k
    v.z += (-Math.cos(ride.yaw) * pace + s.z * 1.4 - v.z) * k
    v.y = depth ? v.y + (Math.min(2.5, (depth - 0.12) * 6) - v.y) * (1 - Math.exp(-6 * STEP)) : Math.max(-50, v.y - 29 * STEP)
    move(world, me, STEP, 0)
    running = false; high = pos.y; sway += -sway * 8 * STEP; lift = lifting = 0
    const pull = Math.max(Math.abs(ahead), Math.abs(side) * 0.6), before = Math.floor(ride.beat)
    ride.beat += pull * STEP * 1.1
    if (depth && Math.floor(ride.beat) !== before) { sfx('row', 0.5); for (const i of [-1, 1]) world.burst(pos.x - 0.5 + Math.cos(ride.yaw) * i * 1.3, pos.y, pos.z - 0.5 - Math.sin(ride.yaw) * i * 1.3, ID.water, 4, undefined, 0.4) }
    ride.stride = (ride.stride || 0) + (pull - (ride.stride || 0)) * 6 * STEP
  }
  /** Through everything, as the free camera, but it is we who go. */
  function hover() {
    const on = k => +(!!keys[k] && !screens.kind && !free), idle = screens.kind || free, x = on('right') - on('left') + (idle ? 0 : stick.dx), z = on('back') - on('ahead') + (idle ? 0 : stick.dy), l = Math.max(1, Math.hypot(x, z)), s = Math.sin(yaw), c = Math.cos(yaw)
    v.lerp(t1.set((x * c + z * s) / l, on('jump') - on('sneak'), (z * c - x * s) / l).multiplyScalar(on('run') || stick.far > RUN ? 20 : 10), 1 - Math.exp(-9 * STEP))
    const was = { x: pos.x, y: pos.y, z: pos.z }; pos.addScaledVector(v, STEP); fenced(was); pos.set(Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.x)), Math.max(1.5, Math.min(H + 30, pos.y)), Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.z)))
    pose = 'stand'; me.tall = TALL.stand; me.ground = running = crawl = crawling = false; high = pos.y; lift = lifting = 0; sway -= sway * 8 * STEP
  }
  function step() {
    if (ride) return row()
    if (ghost) return hover()
    const on = k => +(!!keys[k] && !life.dead && !free)
    let x = on('right') - on('left') + stick.dx, z = on('back') - on('ahead') + stick.dy
    if (life.dead || screens.kind || free) x = z = 0
    const l = Math.hypot(x, z)
    if (l > 1) { x /= l; z /= l }
    const s = Math.sin(yaw), c = Math.cos(yaw), wx = x * c + z * s, wz = z * c - x * s, at = cellOf(world, pos, 0.2), swim = !flying && wet(world, pos, pose === 'flat' ? 0.1 : 0.4), wade = !flying && wet(world, pos, 0.05), lava = HEAT[at] >= 0, climb = BLOCKS[at].climb || BLOCKS[cellOf(world, pos, 0.01)].climb, web = !flying && [cellOf(world, pos, 0.1), cellOf(world, pos, 1)].includes(ID.cobweb)
    const low = on('sneak') && !screens.kind, sneak = low && !flying, jump = on('jump') && !screens.kind, busy = chew > 0 || pull > 0 || guard, gust = !flying && !life.dead && updraft(pos.x, pos.y, pos.z)

    // on wings: until there is ground, water or anything else to hold on to
    if (wings && (gust || me.ground || swim || lava || climb || web || flying || life.dead || !winged(slots))) { wings = false; burn = 0; v.y = Math.min(v.y, 8) }
    if (wings) {
      pose = 'glide'; me.tall = TALL.glide; crawl = crawling = running = false; keyed = 0
      burn = Math.max(0, burn - STEP); glide(v, aim, STEP, burn > 0); const was = { x: pos.x, y: pos.y, z: pos.z }; move(world, me, STEP, 0); fenced(was)
      pos.x = Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.x)); pos.z = Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.z)); pos.y = Math.min(H + 30, pos.y)
      high = v.y > -10 ? pos.y : Math.max(high, pos.y); lift = lifting = 0; sway -= sway * 8 * STEP
      if (me.ground) { if (me.hit > 9) sfx('land', 0.7); sfx.block(under(), 0.5, 'step'); high = pos.y; tellSpot() }
      return
    }

    // the auto-jump: only over what one jump clears
    const over = p => !blocked(world, p, me.half, TALL.stand), hop = S.hop && me.ground && me.wall && l > 0.5 && !low && !flying && !swim && over({ x: pos.x, y: pos.y + 1.05, z: pos.z }) && over({ x: pos.x + wx * 0.35, y: pos.y + 1.05, z: pos.z + wz * 0.35 })

    // running: Ctrl, or W twice; not backwards, not when hungry
    running = (running || on('run') || stick.far > RUN) && z < -0.3 && !sneak && !busy && life.food > 6 && (hop || !(me.wall && me.ground))
    if (l < 0.1) running = false

    // swimming: flat in the water as soon as we go ahead where it is deep, until there is ground under us again
    crawling = swim && l > 0.3 && z < 0.3 && !low && (crawling ? !blocked(world, { x: pos.x, y: pos.y - 0.7, z: pos.z }, me.half, 0.3) || wet(world, pos, 0.9) : wet(world, pos, 0.9))
    let depth = 0; if (swim) while (depth < 2.6 && wet(world, pos, depth + 0.05)) depth += 0.05   // of our feet
    // a rim one block above the water, as the well has: a stronger push, just enough to get over it
    const rim = swim && me.wall && l > 0.1 && depth < 1.7, edge = up => blocked(world, { x: pos.x + wx * 0.35 / l, y: pos.y + depth + up, z: pos.z + wz * 0.35 / l }, me.half, up > 1 ? TALL.sneak : 0.3), brink = rim && edge(0.5) && !edge(1.2)
    const ashore = S.hop && swim && me.wall && l > 0.5 && depth < 1.7 && (brink || over({ x: pos.x, y: pos.y + 1.3, z: pos.z }) && over({ x: pos.x + wx * 0.35, y: pos.y + 1.3, z: pos.z + wz * 0.35 }))

    // how tall we are: low when sneaking, flat under a low roof or swimming
    if (sneak && me.wall && me.ground) { const p = { x: pos.x + wx * 0.35, y: pos.y, z: pos.z + wz * 0.35 }; if (!blocked(world, p, me.half, TALL.flat) && blocked(world, p, me.half, TALL.sneak)) crawl = true }
    if (!sneak && fits(TALL.stand)) crawl = false
    const want = crawl || crawling ? 'flat' : sneak && !swim ? 'sneak' : 'stand'
    pose = want === 'stand' && fits(TALL.stand) ? 'stand' : want !== 'flat' && fits(TALL.sneak) ? 'sneak' : 'flat'
    me.tall = TALL[pose]

    let pace = lava ? 1.3 : swim ? (running ? 5.6 : crawling ? 3.6 : 2.2) : pose !== 'stand' ? 1.3 : running ? 5.8 : 4.4
    pace *= Math.max(0, 1 + 0.2 * life.has('speed') - 0.15 * life.has('slowness')) * (busy ? 0.35 : 1)
    const k = 1 - Math.exp(-(me.ground ? (under() === ID.ice ? 1.8 : 14) : swim || lava ? 5 : 3.5) * STEP)
    if (flying) pace = running ? 21 : 11
    else if (wade && !swim) pace *= 0.7
    if (web) { pace *= 0.2; high = pos.y }
    const run = wade ? stream(world, pos) : { x: 0, z: 0 }   // the current takes us along
    v.x += (wx * pace + run.x * 1.4 - v.x) * k
    v.z += (wz * pace + run.z * 1.4 - v.z) * k
    if (clock < dash.until) { v.x = dash.x; v.z = dash.z }
    if (lunge) {   // straight to them, wherever they go meanwhile, and we stop an arm before them
      const m = mobs.list.find(m => m.uid === lunge.uid && !m.dying), left = lunge.until - clock, x = m ? m.pos.x - pos.x : -Math.sin(yaw), z = m ? m.pos.z - pos.z : -Math.cos(yaw), d = Math.hypot(x, z) || 1, gap = m ? d - m.half - 1.1 : 4, fast = left > 0 ? Math.max(0, Math.min(34, gap / Math.max(left, 0.06))) : 0
      v.x = x / d * fast; v.z = z / d * fast; if (m && Math.abs(m.pos.y - pos.y) > 0.6) v.y = Math.max(-20, Math.min(12, (m.pos.y - pos.y) / Math.max(left, 0.1))); if (left <= 0) lunge = null
    }
    if (flying) v.y += ((jump - low) * 7.5 - v.y) * (1 - Math.exp(-10 * STEP))
    else if (swim || lava) {
      const to = jump ? (lava ? 1.8 : 3.4) : sneak ? -3 : crawling ? (depth < 2.5 && aim.y > -0.4 ? Math.max(-2, Math.min(2.6, (depth - 0.26) * 6)) : aim.y * pace) : lava ? -1 : depth < 2.5 ? Math.max(-1.2, Math.min(2, (depth - 1.35) * 3)) : -0.9   // at the surface we stay there, unless we look down
      v.y += (to - v.y) * (1 - Math.exp(-5 * STEP))
      if (me.wall && jump || ashore) v.y = brink && depth < 0.7 ? Math.sqrt(58 * (depth + 1.25)) : 6   // climb out onto the shore
    } else if (climb && !me.ground || climb && (jump || l > 0.1)) {
      v.y = jump || (me.wall && l > 0.1) ? 2.6 : sneak ? 0 : Math.max(-2.8, v.y - 29 * STEP)
    } else {
      const slow = life.has('slowfalling') && v.y < 0
      v.y = Math.max(slow ? -2.5 : -50, v.y - 29 * STEP)
      if (me.ground && (jump || hop)) {
        v.y = 9 + 1.1 * life.has('jumpboost')
        if (running) { v.x += wx * 1.4; v.z += wz * 1.4 }
        me.ground = false
        sfx.block(under(), 0.25, 'step')
      }
      if (slow) high = pos.y
    }
    if (gust) { v.y += ((sneak ? -14 : Math.max(-3, Math.min(27, (SKY.y + 2.8 - pos.y) * 5))) - v.y) * (1 - Math.exp(-6 * STEP)); high = pos.y; const way = !sneak && gustAt(pos.x, pos.y, pos.z); if (way) { v.x = way[0]; v.z = way[1] } if (!blown) say('The wind carries you. Sneak to go down'); blown = true } else if (me.ground) blown = false
    if (web) v.y = Math.max(-1, Math.min(v.y, 1.5))   // it holds us
    const stood = me.ground, was = { x: pos.x, y: pos.y, z: pos.z }
    if (v.y > 0) me.ground = false
    move(world, me, STEP, me.ground ? 0.6 : 0, sneak && pose !== 'flat'); fenced(was)
    if (stood && me.ground && pos.y > was.y + 0.01) lift = Math.min(1, lift + pos.y - was.y)   // up a step: the eye comes after
    if (!stood && me.ground) tellSpot()   // the world must hear of every landing: who hops on at once would seem to hang in the air
    if (Math.min(pos.x, pos.z, W - pos.x, W - pos.z) < 0.9 - ROAM) { if (clock - edged > 4) say('The world border: nobody gets any farther'); edged = clock }
    lifting += (-324 * lift - 36 * lifting) * STEP; lift = Math.max(0, lift + lifting * STEP); if (!lift) lifting = 0
    if (flying) {
      pos.x = Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.x)); pos.z = Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, pos.z)); pos.y = Math.min(H + 30, pos.y)   // there is nothing past the edge
      high = pos.y
      if (me.ground) flying = false
    } else if (swim || lava || climb || wet(world, pos, 0.02)) high = pos.y
    else if (me.ground) {
      if (me.hit > 9) { if (me.hit > 13) sfx('land', 0.7); sfx.block(under(), 0.5, 'step') }
      high = pos.y
    } else high = Math.max(high, pos.y)

    if (me.ground) {   // the giant macropad: every key has its note
      const id = under(), n = stood && id === keyed || !(Math.hypot(pos.x - world.land.memories[pad], pos.z - world.land.memories[pad + 2]) < 18) ? -1 : NOTES.findIndex(k => ID[k] === id)
      if (n >= 0) { sfx.note(n); world.burst(pos.x, pos.y + 0.1, pos.z, id, 14, undefined, 0.8) }
      keyed = id
    }
    const far = Math.hypot(pos.x - was.x, pos.z - was.z), going = Math.hypot(v.x, v.z)
    if (me.ground && going > 0.5 || swim && going > 1) {
      const beat = swim ? STROKE : 1.67, before = Math.floor(walked / beat)
      walked += far
      if (Math.floor(walked / beat) !== before) { if (swim) { sfx('swim', running ? 0.8 : 0.55); if (depth < 1 && view) world.burst(pos.x - Math.sin(yaw) * 0.7, pos.y + depth, pos.z - Math.cos(yaw) * 0.7, ID.water, 5, undefined, 0.5) } else if (pose === 'stand') sfx.block(under(), 0.22, 'step') }
    } else if (climb && Math.abs(v.y) > 1) walked += Math.abs(v.y) * STEP
    else if (!me.ground && !swim && !climb && !flying && !wings && going > 0.5) walked += far   // in a jump the legs go on, but nobody hears a step
    sway += ((me.ground ? Math.min(1, going / 4.4) : 0) * S.bob - sway) * 8 * STEP
  }

  const fenced = was => { if (arena.stops(pos, v, was, me.tall, me.ground) && !(clock - walled < 3)) { walled = clock; sfx('shield', 0.5); if (arena.mine < 2) say(arena.mine ? 'The arena is closed until the fight is over' : 'A fight goes on in there') } }
  /** We fly to another station: the world has said yes, and knows the way as well as we do. */
  function takeOff(from, to, top, yaw, bend, reach) { land(); still(); wings = flying = false; soar = { way: reach ? plunge(from, top, reach) : course(from, to, top, bend), t: 0, since: performance.now(), to, yaw, pin: 0, speed: 0, sink: 0 } }
  /** One more moment of our flight between two stations. */
  function fly(dt) {
    const { way, to } = soar, was = soar.t, t = soar.t = Math.min(way.long, (performance.now() - soar.since) / 1000), late = !way.into && t > way.long - LATE, turn = (late ? soar.yaw : way.heading(t)) - yaw, k = 1 - Math.exp(-(late ? 5.5 * Math.min(1, (t - way.long + LATE) / 0.8) : t < 1 || way.into ? 5 : 0) * dt), bent = late ? 0 : way.heading(t) - way.heading(was), [x, y, z] = way.at(t)
    if (was < way.up && t >= way.up) world.burst(pos.x - 0.5, pos.y, pos.z - 0.5, under(), 24, undefined, 1.2)
    if (dt) { soar.speed = Math.hypot(x - pos.x, y - pos.y, z - pos.z) / dt; soar.sink = Math.abs(y - pos.y) / dt }
    pos.set(x, y, z); v.set(0, 0, 0); high = pos.y; pose = way.low(t) ? 'sneak' : 'glide'; me.tall = TALL[pose]
    yaw += Math.atan2(Math.sin(bent), Math.cos(bent)) + Math.atan2(Math.sin(turn), Math.cos(turn)) * k; pitch += ((late ? -0.08 : way.into && t > way.long / 2 ? -0.1 : -0.2 - 0.25 * Math.min(1, soar.sink / 30)) - pitch) * k   // it turns with the curve, and on the way we may still look around
    if (was < way.down && t >= way.down) { soar.hit = true; world.burst(x - 0.5, y, z - 0.5, under(), 30, undefined, 1.6) }
    if (t < way.long || !soar.pin) return   // down already, and the world has not said so yet: it will in a moment
    link.send(['ok', soar.pin]); alight(to[0], to[2])
  }
  /** Down again, at the other station or wherever the world wants us instead. */
  function alight(x, z) { const { to, hit } = soar; soar = null; pose = 'stand'; me.tall = TALL.stand; told = ''; if (Math.hypot(x - to[0], z - to[2]) > 0.1) return; pos.fromArray(to); high = pos.y; if (!hit) world.burst(pos.x - 0.5, pos.y, pos.z - 0.5, under(), 30, undefined, 1.6) }

  /** The free camera, on and off. Whoever is hurt, dies or lies down is back in their body. */
  const staff = () => (chat.commands || []).some(([n]) => n === 'gamemode')   // operators only: it sees more than a player should
  const land = () => { if (free) { free = null; still() } }
  function float() {
    if (free) return land()
    if (!staff()) return
    if (life.dead || asleep || player.away) return
    still(); free = { pos: eye.clone(), v: new THREE.Vector3(), yaw, pitch: Math.max(-1.55, Math.min(1.55, pitch)) }
    if (VIEWS[view] === 'front') { free.yaw += Math.PI; free.pitch = -free.pitch }
    say(touch ? 'Free camera. View brings you back' : 'Free camera. F6 brings you back')
  }
  function drift(dt) {
    const on = k => +!!keys[k], x = on('right') - on('left') + stick.dx, z = on('back') - on('ahead') + stick.dy, l = Math.max(1, Math.hypot(x, z)), s = Math.sin(free.yaw), c = Math.cos(free.yaw), pace = on('run') || stick.far > RUN ? 32 : 12
    free.v.lerp(t1.set((x * c + z * s) / l, on('jump') - on('sneak'), (z * c - x * s) / l).multiplyScalar(pace), 1 - Math.exp(-9 * dt))
    free.pos.addScaledVector(free.v, dt)
    free.pos.set(Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, free.pos.x)), Math.max(1, Math.min(H + 60, free.pos.y)), Math.max(0.5 - ROAM, Math.min(W + ROAM - 0.5, free.pos.z)))
  }

  /** Water that runs, fire that burns and lava that boils near by, and us going in and out of the water. */
  function nearby(dt) {
    const now = wet(world, pos, 0.4)
    if (soaked && !now && !wet(world, pos, 0.05)) { soaked = false; sfx('surface', 0.4) } else if (now) { if (!soaked) { sfx('splash', Math.min(0.9, 0.2 + Math.abs(v.y) * 0.07)); if (v.y < -4) world.burst(pos.x, pos.y + 0.6, pos.z, ID.water, 26, undefined, 1.2) } soaked = true }
    if ((heardAt -= dt) > 0) return
    heardAt = 0.3
    const [x, y, z] = [head.x, head.y, head.z].map(Math.floor), R = 6
    let runs = 0, near = R, lava = null, gate = R + 1, fire = R + 1, camp = R + 1
    for (let i = -R; i <= R; i++) for (let j = -4; j <= 4; j++) for (let k = -R; k <= R; k++) {
      const id = world.get(x + i, y + j, z + k)
      if (LEVEL[id] > 0) { runs++; near = Math.min(near, Math.hypot(i, j, k)) } else if (id === ID.portalx || id === ID.portalz) { gate = Math.min(gate, Math.hypot(i, j, k)); if (Math.random() < 0.12) world.burst(x + i, y + j + 0.4, z + k, id, 1) } else if (id === ID.fire) fire = Math.min(fire, Math.hypot(i, j, k)); else if (id === ID.campfire) camp = Math.min(camp, Math.hypot(i, j, k)); else if (HEAT[id] >= 0 && Math.random() < 0.02) lava = [i, j, k]
    }
    sfx.loop('stream', runs ? 0.4 * (1 - near / (R + 1)) * Math.min(1, 0.4 + runs / 20) : 0)
    sfx.loop('portal', 0.35 * Math.max(0, 1 - gate / (R + 1)))
    sfx.loop('burn', life.fire > 0 && !life.dead ? 0.6 : 0.6 * Math.max(0, 1 - fire / (R + 1)))
    sfx.loop('furnace', 0.7 * Math.max(0, 1 - camp / (R + 1)))   // the crackle of a campfire
    if (lava && Math.random() < 0.25) sfx('lava', 0.6, new THREE.Vector3(x + lava[0], y + lava[1], z + lava[2]), eye)
  }

  /** A sign we look at is read. */
  function feel(dt) {
    const text = target && /^Sign/.test(BLOCKS[target.id].name) ? signs.get(target.x + target.z * W + target.y * W * W) || '' : ''
    signAt -= dt
    if (text && (text !== sign || signAt < 0)) { say(text); signAt = 1.2 } else if (!text && sign) say('')
    sign = text
  }

  // ---- what we look at
  function find() {
    target = null
    let far = REACH
    walk(head.toArray(), aim.toArray(), REACH, (x, y, z, face) => {
      const id = world.get(x, y, z)
      if (!id || LEVEL[id] >= 0 && !BLOCKS[id].wet || HEAT[id] >= 0 || y < 0 || x < 0 || z < 0 || x >= W || z >= W) return false
      const hit = face && rayBlock(world, head, aim, x, y, z)
      if (!hit || hit[0] > REACH) return false   // it goes past a post, over a slab
      target = { x, y, z, id, face: hit[1] || face }
      far = hit[0]
      return true
    })
    const most = Math.min(ARM, target && !BLOCKS[target.id].soft ? far : ARM), mob = mobs.along(head, aim, most, ride && mobs.list.find(m => m.uid === ride.id))
    let near = mob?.far ?? most
    prey = mob?.mob || null
    for (const o of crowd.people) { const d = rayBox(head, aim, o.pos, o.half + 0.1, o.tall); if (d <= near) { near = d; prey = o } }   // the others too
  }

  // ---- hands
  /** What we look at, as the world wants to hear it: the block and the side. */
  const spotOf = t => t && [t.x, t.y, t.z, Math.max(0, SIDES.findIndex(({ n }) => n.every((v, i) => v === t.face?.[i])))]
  function attack() {
    if (asleep || free || ghost) return
    const full = since * (ITEMS[slots[slot]?.id]?.tool?.pace || 4) > 0.9
    swing = 1; since = 0
    if (!prey) { sfx('swing'); act('wave'); return }
    act('hit', prey.uid, prey.kind ? 'm' : 'p')
    if (!prey.kind && crowd.open(prey, head) && crowd.struck(prey.uid, blow(pos, prey.pos, running && full))) sfx('hurt', 1, prey.pos, eye)   // seen and heard at once; the world still decides
    running = false
  }
  function mine(dt) {
    const mineIt = target && !prey && inside(target.x, target.y, target.z), time = mineIt ? breakTime(target.id, slots[slot]) * (life.god && breakTime(target.id) < Infinity ? 0 : 1) * (wet(world, head) ? 5 : 1) * (me.ground || wet(world, pos, 0.4) || BLOCKS[cellOf(world, pos, 0.2)].climb ? 1 : 5) : Infinity
    if (!mining || time === Infinity) { mined = 0; stage = -1; mineKey = ''; return }
    const key = `${target.x},${target.y},${target.z},${slot}`
    if (key !== mineKey) { mineKey = key; mined = knock = 0; stage = -1; if (time) link.send(['mine', target.x, target.y, target.z]) }
    if (again > 0) return
    mined += dt / Math.max(time, 1e-3)
    if (swing <= 0.5) swing = 1
    const now = Math.min(3, Math.floor(mined * 4))
    if ((knock -= dt) <= 0) { knock = 0.23; sfx.block(target.id, 0.4, 'dig') }
    if (now !== stage) { stage = now; if (now) world.burst(target.x, target.y, target.z, target.id, 3) }
    if (mined < 1) return
    const { id, x, y, z } = target
    world.set([[x, y, z, BLOCKS[id].wet ? ID.water : ID.air]])   // at once; the world says so a blink later, or puts it back
    world.burst(x, y, z, id, 26); sfx.block(id, 0.8, 'break')
    act('dig', x, y, z)
    if (time) again = 0.12; else if (life.god) again = 0.25
    mined = 0; stage = -1; target = null; mineKey = ''
  }
  const OPENS = /^(Table|Chest|EnderChest|ShellBox|Furnace|Lit|Door|Gate|Trapdoor|Bed|Sign|Memory|Enchanter)(?!rock)/
  /** Whether what we hold, or our bare hand, means something to a creature. */
  const minds = (m, id) => !!(m.name === 'boat' || m.tale || m.job && m.name !== 'shadow' || id && m.kind?.food?.includes(id) || id === 'shears' && m.name === 'sheep' || id === 'bucket' && /^(cow|mooshroom)$/.test(m.name) || id === 'bowl' && m.name === 'mooshroom' || id === 'iron' && m.name === 'golem')
  /** Right click. first: just pressed, not held on. */
  /** Opens the station we point at. */
  const read = () => { const at = !prey && relics.aimed(head, aim); if (at) { swing = 1; act('use', at, 1, 0) } return !!at }
  let busied = false   // this click has already done something
  function use(first) {
    if (first) busied = false
    if (first && (busied = read())) return
    if (first && prey && minds(prey, slots[slot]?.id)) { swing = 1; busied = true; act('touch', prey.uid); return }
    if (first && target && !keys.sneak && OPENS.test(BLOCKS[target.id].name)) { swing = 1; act('use', spotOf(target), 1, 0); busied = true; return }
    if (slots[slot] && useItem(slot, first)) { busied = true; return }
    if (!busied && !acts(slots[slot]?.id) && slots[SECOND] && !(touch && (ITEMS[slots[SECOND].id].shield || inOff()))) useItem(SECOND, first)   // the other hand only when this one had nothing to do since the button went down
  }
  /** We lie down in a bed: the world has allowed it. */
  function lieDown(x, y, z, id) {
    const b = BLOCKS[id], [i, , k] = SIDES[b.face].n, foot = /^BedA/.test(b.name) ? 0 : -1   // from foot to head
    land()
    home = [x, y, z]
    bed = { x: x + 0.5 + i * (foot + 0.5), y: y + 9 / 16, z: z + 0.5 + k * (foot + 0.5), i, k, yaw: Math.atan2(i, k), was: [yaw, pitch], stood: head.clone() }
    asleep = 0.001
    still(); v.set(0, 0, 0)
  }
  /** One night: we lie down, it gets dark, the sun comes up, we get up. Moves the head. */
  function sleep(dt) {
    if (life.dead) { asleep = 0; canvas.style.opacity = ''; return }
    asleep = bed.stood ? Math.min(MORNING, asleep + dt) : asleep + dt   // it stays dark until the world says that we are up
    if (asleep > MORNING + 1.2) { asleep = 0; canvas.style.opacity = ''; return }
    const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }, down = bed.stood ? ease(asleep / 1.1) : 1 - ease((asleep - MORNING - 0.2) / 1), out = VIEWS[view] !== 'first', [y0, p0] = bed.was, by = Math.atan2(Math.sin(bed.yaw - y0), Math.cos(bed.yaw - y0))
    canvas.style.opacity = bed.stood ? 1 - ease((asleep - 1.2) / 1.8) : ease((asleep - MORNING) / 0.9)
    yaw = y0 + by * down
    pitch = p0 + ((out ? -0.5 : 0.5) - p0) * down   // from the pillow we look up, from outside down on us
    head.copy(bed.stood || head).lerp(t1.set(bed.x + bed.i * 0.72, bed.y + (out ? 1.1 : 0.3), bed.z + bed.k * 0.72), down)
  }
  const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
  /** What a compass and a clock say. */
  function tell(id) {
    if (id === 'clock') { const m = Math.floor((sky.time * 24 + 6) % 24 * 60); return say(`Day ${sky.days + 1}, ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`) }
    const [x, , z] = home || SPAWN, dx = x - pos.x, dz = z - pos.z, far = Math.round(Math.hypot(dx, dz))
    say(far < 3 ? 'You are home' : `Home is ${far} blocks ${WINDS[(Math.round(Math.atan2(dx, -dz) / Math.PI * 4) + 8) % 8]}`)
  }
  /** Whether a power is ready; from now on it rests. */
  let freely = 0   // when creative mode last used a power: no rest there, only a held key must not fire every frame
  let nextHit = 0   // when any power may attack again
  const soonest = o => { const left = o.strikes && !life.god ? nextHit - clock : 0; if (left > 0) say(`Next attack in ${Math.ceil(left)} s`); return left > 0 }
  function rested(id, second = false) {
    if (life.god) { if (clock - freely < 0.3) return false; freely = clock; return true }
    const two = second && ITEMS[id].power.second, what = two ? `${id}2` : id, left = (rests[what] || 0) - clock, o = two || ITEMS[id].power, { every } = o
    if (left > 0) { say(`Ready in ${Math.ceil(left)} s`); return false }
    if (soonest(o)) return false
    if (o.strikes) nextHit = clock + GAP
    rests[what] = clock + every
    for (const b of [...slots[POWER]?.id === id ? [...two ? [] : [boxes[10]], $(two ? 'power2' : 'power1')] : [], ...slots[SECOND]?.id === id ? [$(two ? 'off2' : 'off1')] : []]) b.animate(b.id ? [{ clipPath: 'inset(0)' }, { clipPath: 'inset(100% 0 0)' }] : [{ height: '100%' }, { height: 0 }], { duration: every * 1000, pseudoElement: '::after' })
    return true
  }
  const strikes = how => { casts = how; cast = 1 }, signing = () => cast > 0.4 && !!SEALS[casts]
  /** The book, in either hand: one click is its first power, two quick ones its second. */
  let turning = 0
  const fire = (id, main, two) => {
      turning = 0; if (!id || slots[main ? slot : SECOND]?.id !== id || asleep || free || ghost || soar || carry || life.dead || signing() || !(id === 'clonescroll' && !main && performance.now() < shadows) && !rested(id, two)) return   // with clones out the scroll does other things, and those need no rest
      strikes((two ? ITEMS[id].power.second : ITEMS[id].power).pose); if (!CALM.has(casts)) swing = 1; act('other', two ? 2 : 1, +main)
  }
  function leaf(i) {
    const { id } = slots[i], main = i !== SECOND
    if (turning) { clearTimeout(turning); fire(id, main, true) } else turning = setTimeout(fire, 260, id, main, false)   // the first power waits this long for a second click
    return true
  }
  /** The power in its own slot. n: 1 or 2. */
  const unleash = n => { const two = n === 2, id = slots[POWER]?.id; if (asleep || free || ghost || soar || carry || life.dead || signing()) return; if (!id) return say('No power yet: beat a boss for its fruit, then eat it'); if (id === 'partnaruto' && performance.now() < shadows || rested(id, two)) { strikes((two && ITEMS[id].power.second || ITEMS[id].power).pose); if (!CALM.has(casts)) swing = 1; act('power', two && ITEMS[id].power.second ? 2 : 1) } }
  function useItem(i, first) {
    const { id } = slots[i], it = ITEMS[id], done = () => { swing = 1; act('use', spotOf(target), +first, +!!keys.sneak); return true }
    if (it.shield) { guard = true; act('start', i); return true }
    if (it.bow) { if (!life.god && !slots.slice(0, 36).some(s => s?.id === 'arrow') && slots[SECOND]?.id !== 'arrow') return false; if (!pull) { pull = 0.001; act('start', i) } return true }
    if (it.eat && !(it.crop && target?.id === ID.farmland)) { if (life.food >= 20 && !it.cures && !it.drink && !it.effects?.some(e => e[0] === 'regeneration')) return false; if (!chew) { chew = 0.001; bite = i; act('start', i) } return true }
    if (it.crop) return target?.id === ID.farmland && !world.get(target.x, target.y + 1, target.z) && done()
    if (!first && !it.block) return false
    if (id === 'compass' || id === 'clock') { swing = 1; tell(id); return true }
    if (id === 'guide') { go('guide'); return true }
    if (id === 'map') { if (!world.sign.visible && target?.z === SIGN.z - 1 && target.face?.[2] === 1) return done(); show('map'); return true }
    if (id === 'boat' || id === 'bottle' || id === 'fishingrod') return done()
    if (id === 'enderpearl') { if (clock - thrown < 1) return false; thrown = clock; return done() }
    if (it.once) { if (clock - bitten < (life.god ? 0.3 : 1) || soonest(it.once)) return false; bitten = clock; if (it.once.strikes) nextHit = clock + GAP; strikes(it.once.pose); return done() }
    if (it.power?.eaten) return done()   // into the slot of the powers
    if (it.power?.second) return leaf(i)
    if (it.power) { if (!rested(id)) return false; strikes(it.power.pose); return done() }
    if (carried(id)) return !slots[BEHIND] && done()
    if (id === 'rocket' || id === 'firework') { if (!wings) { say('Jump, then jump again in the air to fly'); return false } if (burn > 0.6) return false; burn = 1.2; return done() }
    if (it.armor) return !slots[36 + it.armor.slot] && done()
    if (id === 'bucket') return done()
    if (it.tool?.kind === 'hoe') return [ID.grass, ID.dirt].includes(target?.id) && done()
    if (it.pours || it.lighter || id === 'bonemeal') return !!target && done()
    if (!it.block || !target) return false
    const cells = plan(world.get, id, target, aim, (x, y, z) => ![me, ...mobs.list, ...crowd.people].some(({ pos: p, half, tall }) => x + 1 > p.x - half && x < p.x + half && z + 1 > p.z - half && z < p.z + half && y + 1 > p.y + 1e-3 && y < p.y + tall))
    if (!cells) return false
    done()   // it counts from where we look now
    world.set(cells)
    sfx.block(cells[0][3], 0.7, 'break')
    if (!life.god && !--slots[i].n) slots[i] = null
    return true
  }
  /** The power of what lies in the other hand: on a phone it has two buttons of its own. */
  const inOff = () => { const { power } = ITEMS[slots[SECOND]?.id] || {}; return power?.second && !power.eaten ? power : null }
  /** The shield alone, whatever else the hands hold: its own button on a phone. */
  const shielding = () => [slot, SECOND].find(i => slots[i] && ITEMS[slots[i].id].shield)
  function raise() { const i = shielding(); if (i === undefined || asleep || free || ghost || soar) return; guard = true; act('start', i) }
  function press() { if (asleep || free || ghost || soar) return; using = true; again = 0.25; use(true) }
  function release() {
    if (chew || pull || guard) act('stop')
    using = guard = false; chew = pull = 0
  }
  function hands(dt) {
    since += dt; again -= dt
    if (using && !chew && !pull && !guard && again < 0) { again = 0.22; use(false) }
    const at = ITEMS[slots[slot]?.id], off = ITEMS[slots[SECOND]?.id]
    if (guard && !at?.shield && !off?.shield) guard = false
    if (pull) { if (!at?.bow && !off?.bow) pull = 0; else pull += dt }
    if (chew) {
      const it = ITEMS[slots[bite]?.id], before = chew
      if (!it?.eat || bite !== slot && bite !== SECOND) chew = 0
      else {
        chew += dt
        if (Math.floor(before / 0.2) !== Math.floor(chew / 0.2)) { sfx('eat'); t1.copy(head).addScaledVector(aim, 0.45); world.burst(t1.x - 0.5, t1.y - 0.72, t1.z - 0.5, 0, 4, () => crumb(it.art), 0.2) }
        if (chew > 1.6) { act('stop'); chew = 0; again = 0.5 }
      }
    }
    mine(dt)
  }

  // ---- the bar
  const bar = $('bar'), boxes = Array.from({ length: 11 }, (_, i) => {
    const b = document.createElement('button')
    b.className = i === 10 ? 'slot off pow' : i === 9 ? 'slot off' : 'slot'
    b.onclick = () => { if (i < 9) choose(i); else if (i === 9) swap(); else unleash(1); b.blur() }
    return b
  })
  bar.replaceChildren(...boxes, ...touch ? [$('open')] : [])
  let named = null
  /** What the power, the other hand and the thing in the hand do, and with which key: beside the bar, for a while after something changed. */
  const usage = () => {
    if (touch) return []
    const rows = [], a = ITEMS[slots[POWER]?.id], b = ITEMS[slots[SECOND]?.id], c = ITEMS[slots[slot]?.id]
    if (a?.power) { rows.push(['R', a.power.short]); if (a.power.second) rows.push(['X', a.power.second.short]) }
    const hand = o => { if (o?.power?.eaten) rows.push(['Right click', 'Eat it: it becomes your power']); else if (o?.power) { rows.push(['Right click', o.power.short || o.power.text]); if (o.power.second) rows.push(['Double right click', o.power.second.short]) } else if (o?.once) rows.push(['Right click', o.once.text]) }
    hand(c?.power || c?.once ? c : b)   // the hand in front goes first, as the click does
    return rows
  }
  let told_ = ''
  function teach() {
    const rows = usage(), key = JSON.stringify(rows), box = $('usage'); if (key === told_) return; told_ = key
    box.replaceChildren(...rows.map(([k, what]) => { const p = document.createElement('p'); p.append(Object.assign(document.createElement('kbd'), { textContent: k }), what); return p })); box.getAnimations().forEach(a => a.cancel()); if (rows.length) box.animate([{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: 9000, fill: 'forwards' })
  }
  function choose(i) {
    i = (i + 9) % 9
    if (i !== slot) { slot = i; since = 0; link.send(['slot', i]) }
    boxes.forEach((b, n) => { if (n < 9) b.setAttribute('aria-pressed', n === slot) })
    chew = pull = 0; guard = false
  }
  const say = text => { const p = $('name'); p.textContent = text; p.getAnimations().forEach(a => a.cancel()); if (text) p.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], 2000) }
  /** Jump, pressed: twice in a row takes off or lands in creative mode. */
  function hop() {
    if (free || ghost || soar) return
    const now = performance.now()
    if (life.god && now - hopped < 300) { flying = !flying; v.y = 0; high = pos.y; hopped = 0; return }
    hopped = now
    if (!me.ground && !wings && !updraft(pos.x, pos.y, pos.z) && !ride && !flying && !life.dead && !asleep && winged(slots)) { wings = true; burn = 0; sfx('swing') }
  }
  const swap = () => { if (soar || ghost) return; if (slots[slot] && !offhand(slots[slot].id)) return say('That does not go into the other hand'); [slots[slot], slots[SECOND]] = [slots[SECOND], slots[slot]]; release(); act('swap'); sfx('click', 0.6) }
  function bars() {
    boxes.forEach((b, i) => paint(b, slots[i === 10 ? POWER : i === 9 ? SECOND : i]))
    boxes[9].hidden = !slots[SECOND] || touch && !!inOff(); boxes[10].hidden = !slots[POWER] || touch && !!ITEMS[slots[POWER].id].power   // on a phone the round buttons show those already
    const s = slots[slot], id = s ? `${slot}${s.id}` : ''
    if (id !== named) { named = id; say(s ? ITEMS[s.id].name : '') }
  }
  function toss(whole) {
    const s = slots[slot]
    if (!s || soar || ghost) return
    if (!(s.n -= whole ? s.n : 1)) slots[slot] = null
    act('toss', +!!whole)
    sfx('swing')
    swing = 1
  }

  // ---- windows and death
  // Browsers refuse the mouse for a second or so after Esc has freed it, and while Esc is still down it would be lost again: so we keep asking.
  let until = 0, wanted = false, esc = false, paused = 0
  const gamepad = () => document.body.classList.contains('pad'), ours = () => held || gamepad()   // a controller needs no hold of the mouse
  const grab = () => { if (touch || gamepad()) return; until = performance.now() + 2500; wanted = true; ask() }
  function ask() {
    if (held || !playing() || performance.now() > until) return
    if (!esc) canvas.requestPointerLock()?.catch?.(() => {})
    setTimeout(ask, esc ? 50 : 300)
  }
  const go = what => { if (what) show(what, BACK[what] === undefined ? undefined : () => page(what)); else screens.close() }, page = createMenu(go, game, touch)
  /** Who has only the name the world made up for them is asked for theirs, once, before they are really here. */
  const askName = () => { if (!player.away && !trip && !link.me.as && /^(Guest\d{4}|Player)$/.test(game.name) && link.called !== game.name) go('name') }
  const online = game.online = createOnline(game, () => player.away)
  /** Operators: onto whatever is highest there. The world itself checks that they may. */
  const warp = (x, z) => { x = Math.max(2 - ROAM, Math.min(W + ROAM - 3, Math.floor(x))); z = Math.max(2 - ROAM, Math.min(W + ROAM - 3, Math.floor(z))); let y = H - 1; while (y > 1 && !world.get(x, y, z)) y--; go(); act('cmd', `/tp ${x} ${y + 1} ${z}`) }
  game.chart = pick => bigMap(world, { pos, yaw, people: online.others(crowd.people), marks: relics.marks, crew: game.crew, names: SECRETS.map(s => s.area), here: stationAt(pos), warp: staff() && warp, places: game.missions?.oro === 1 ? [[173, 442, "Orochimaru's hideout"]] : [] }, pick)
  { const { memories: m } = world.land; SECRETS.forEach((s, i) => Object.assign(s, { x: m[i * 3], y: m[i * 3 + 1], z: m[i * 3 + 2] })) }   // the island is built in a worker: here nobody has written down yet where its stations are
  /** Where one can fly from: the station we stand at, or -1, and the nearest one with the blocks to it. */
  game.station = () => { const near = stationAt(pos, Infinity), s = stationOf(near); return { here: stationAt(pos), near, far: Math.round(Math.hypot(s.x - pos.x, s.z - pos.z)) } }
  /** A station on the map: from another one we fly there, from anywhere else we are shown the way. */
  game.visit = i => { if (ghost && i !== GATE) return say('Not in spectator mode'); if (i === GATE) return game.projects(); const { here } = game.station(); if (i === here) return; if (SECRETS[i]) game.guide = SECRETS[i].id; if (here >= 0) act('visit', i); else say(SECRETS[i] ? `The arrow leads you to ${SECRETS[i].area}` : 'The purple gate is behind the village') }
  /** Whether something at p, as big as r, can be in the picture. What throws a shadow counts while it is near: the shadow falls before us. */
  const inSight = (p, r) => { const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, far = Math.hypot(x, y, z); if (far < (S.shaders ? 30 : 4) + r) return true; if (inner.lean && far > 40 + r) return false; const { x: a, y: b, z: c } = t1.set(0, 0, -1).applyQuaternion(turn), wide = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + 0.12 + Math.asin(Math.min(1, r / far)); return (x * a + y * b + z * c) / far > Math.cos(Math.min(Math.PI, wide)) }
  /** The journey as a file, long before anybody comes to the gate: a newer version of the site may take it away from under us at any time. */
  const code = () => import('../journey/journey.js')
  let renewing = false
  /** Starts the page again, right where we stand and without the film, see main.js. Not twice in a minute: then it is not the page. */
  function renew() {
    if (renewing) return true
    try { if (Date.now() - (+sessionStorage.renewed || 0) < 60000) return false; sessionStorage.renewed = Date.now(); sessionStorage.again = withSound ? 'sound' : 'mute' } catch { return false }
    renewing = true; still(); link.save(); say('The gate is opening'); setTimeout(() => location.reload(), 400)
    return true
  }
  /** How we look right now, for the other side of the gate: the same body with all it wears and holds, cape shut and wings open, the light on it, how far its legs are apart and its arms are raised. */
  function us() {
    const worn = dress(), hold = slots[slot]?.id, off = slots[SECOND]?.id, name = body_(), key = [name, ...worn.map(w => w?.id), worn.curse, hold, off].join(), look = o => ({ get boxes() { return world.bodies.capture(name, { worn, hold, off, ...o }) } })
    return { shut: Object.assign(look({}), { key }), open: Object.assign(look({ fly: true }), { key: `${key},open` }), light: lightAt(head), step: soar ? 0 : Math.cos(walked * 2.66) * Math.min(1, Math.hypot(v.x, v.z) / 5) * 1.4, hold: [hold ? 0.314 : 0, off ? 0.314 : 0] }
  }
  /** The gate takes us: seen from behind first, then the journey has the picture until it brings us back. */
  const gate = createGate({
    world, player: { get eye() { return eye }, get turn() { return turn }, get lens() { return player.lens }, get away() { return player.away }, get head() { return head }, get third() { return VIEWS[view] !== 'first' || !!soar }, get pace() { return soar?.way.into ? soar.way.rush : 0 }, get chase() { return player.chase }, set chase(c) { player.chase = c }, game }, say,
    async fetch() {
      const { createJourney } = await code()
      return createJourney({ renderer: player.renderer, canvas, sfx, touch, options: S, island: player.island, who: () => game.name, numbers: game.numbers, vitals, us, send: wish => link.send(wish), menu: (go, trip) => createMenu(go, game, touch, trip), onEnd() { player.away = null; equip = 0; calmly = 1; falling = false; still(); if (!held && !touch) until = 0; askName() } })
    },
    renew,
    go(journey, from, v) { set('gone', true); if (soar) { act('gate', 1); soar = null; behind = 0; pose = 'stand'; me.tall = TALL.stand } else act('gate'); link.send(['menu', away = 2]); still(); for (const n of ['rain', 'stream', 'portal', 'burn', 'furnace']) sfx.loop(n, 0); if (screens.kind) { shut = true; screens.close(true); shut = false } returning = false; free = null; player.away = journey; journey.enter(from, v) },
  })
  game.gate = () => { land(); if (!player.away) gate.open() }   // called through the menu, the opening comes to us
  game.leave = () => act('gate', 1)
  /** To the projects: the gate opens before us, wherever we stand, as soon as there is something behind it. */
  game.projects = async () => {
    if (player.away || life.dead || soar) return
    land(); if (!gate.ready) say('The gate is opening')
    if (!await gate.made()) return gate.open()   // it says why not
    if (!player.away && !life.dead && !soar) game.leave()
  }
  game.talk = createTalk({
    send: wish => link.send(wish), say, shared: () => link.where === 'shared', typing: () => !player.away && (chat.open || screens.kind === 'sign' || screens.kind === 'name' || LOGIN.includes(screens.kind)),
    /** Where somebody is, seen from us: see voice.js. */
    where(id) {
      const { mates } = player.away || {}, o = mates ? mates.list.find(o => o.id === id) : crowd.people.find(o => o.uid === id), us = mates ? mates.me : pos, way = mates ? mates.way : yaw
      if (!o || !us) return null
      const x = o.pos.x - us.x, y = o.pos.y - us.y, z = o.pos.z - us.z, s = Math.sin(way), c = Math.cos(way), l = Math.hypot(x, y, z)
      let walls = 0, within = false
      if (!mates && l > 1 && l < 30) walk([us.x, us.y + EYE.stand, us.z], [x / l, y / l, z / l], l, (i, j, k) => { const solid = !SEEN[world.get(i, j, k)]; if (solid && !within) walls++; within = solid; return walls > 1 })   // however thick, it is one wall
      return { x: x * c - z * s, y, z: x * s + z * c, walls }
    },
  }, touch)
  const chat = createChat({ touch, names: () => [game.name, ...game.folk.map(f => f[1])], run: text => act('cmd', text), chat: text => act('chat', text), closed() { if (!touch && playing()) grab() } })
  /** The line for commands. */
  const command = start => { if (!playing()) return; still(); chat.show(start); if (held) document.exitPointerLock() }
  const arrange = touch ? createArrange($('hud'), sfx) : null
  game.arrange = () => { still(); arrange.start() }
  game.command = command; game.float = float; game.play = mode => act('cmd', `/gamemode ${mode}`); game.mode = 'survival'; game.staff = staff; game.numbers = turn => { if (turn) numbers(); return debug }
  const pause = () => { if (playing()) { paused = performance.now(); go('pause') } }
  const still = () => { for (const k in keys) keys[k] = false; mining = running = false; stick.dx = stick.dy = stick.far = 0; stick.id = null; ring?.up(); release() }
  const openBag = () => { if (soar || ghost) return; act('bag'); bag.open('bag'); show('bag') }
  function show(kind, data) { still(); screens.open(kind, data); if (held) document.exitPointerLock() }
  function die(cause) {
    land(); chat.hide(); arrange?.stop()
    life.dead = cause; life.hp = 0
    shut = true; screens.close(true); shut = false
    still()
    sfx('die')
    fallen = 0.001
    $('cause').textContent = `You ${/^was |^swam|^stood/.test(cause) ? cause.replace(/^was /, 'were ') : /^(fell|burned)/.test(cause) ? cause.replace(/^burned/, 'burned to death') : cause}.`
    setTimeout(() => { if (!life.dead) return; $('dead').hidden = false; if (held) document.exitPointerLock(); $('again').focus() }, 900)
  }
  $('again').onclick = () => { $('dead').hidden = true; act('again'); if (!touch) grab() }
  /** We stand again. The world says where. */
  function back2life() { $('dead').hidden = true; life.dead = null; flying = wings = false; fallen = tilt = 0; yaw = from.yaw; pitch = 0; v.set(0, 0, 0); high = pos.y }

  // ---- the mouse: free, it clicks the links on the map; any other click takes hold of it to look around
  const pointed = e => cursor.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).applyMatrix4(camera.projectionMatrixInverse).normalize().applyQuaternion(turn)
  const visit = (d, at = eye) => { const to = world.link(at, d); if (to) open(to, '_blank', 'noopener'); return !!to }
  const playing = () => !life.dead && !screens.kind && !player.away && !chat.open && !arrange?.open
  document.addEventListener('pointerlockchange', () => { const had = held
    held = document.pointerLockElement === canvas
    if (held) { until = 0; wanted = false; if (chat.open) document.exitPointerLock(); return }
    still()
    if (had && playing()) { if (performance.now() < until) ask(); else pause() }   // a window that was shut before the mouse was free wants it back
  })
  document.addEventListener('fullscreenchange', () => { if (/^(pause|options|video)$/.test(screens.kind)) go(screens.kind) })
  addEventListener('blur', () => { still(); online.show(false) })
  addEventListener('keyup', e => { if (e.code === 'Tab') online.show(false) })
  addEventListener('beforeunload', e => { if (held && !renewing) e.preventDefault() })   // Ctrl to run and W to walk is also how a browser closes a tab

  addEventListener('keydown', e => {
    wake()
    if (e.code === 'Escape') {
      esc = true
      if (e.repeat || life.dead || performance.now() - paused < 200) return   // the same press that freed the mouse
      e.preventDefault()
      if (!screens.kind) pause(); else go(BACK[screens.kind])
      return
    }
    if (life.dead || e.metaKey || e.altKey || player.away) return
    if (filmed) { if (e.code === 'Enter') filmed.skip(); return }
    if (asleep && e.code === 'Space') { act('rise'); return }
    if (e.code === 'CapsLock') { if (!e.repeat && playing()) { go('chart'); peeks = true } return }   // the map, for as long as it is held
    if (screens.kind === 'chart' && e.code === 'KeyM') { go(); return }
    if (e.code === 'F2') { e.preventDefault(); if (!e.repeat) shoot(); return }
    if (e.code === 'F11') { e.preventDefault(); if (!e.repeat) (document.fullscreenElement ? document.exitFullscreen() : fullscreen()).catch(() => {}); return }
    if (screens.kind === 'sign' || screens.kind in BACK) return   // we are writing, or in a menu
    if (e.code === 'F3') { e.preventDefault(); if (!e.repeat) { f3 = true; tools.down() } return }
    if (f3 && !e.repeat && tools.key(e.code)) { e.preventDefault(); return }
    if (screens.kind) { if (screens.key(e)) e.preventDefault(); else if (e.code === 'KeyE') { screens.close(); e.preventDefault() } return }
    if (e.ctrlKey && !ours() && !/^Control/.test(e.code)) return   // the browser's own
    if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey) return dodge()
    const to = MOVES[e.code]
    if (to) {
      if (to === 'ahead' && !e.repeat) { if (performance.now() - tapped < 300) running = true; tapped = performance.now() }
      if (to === 'jump' && !e.repeat) hop()
      if (S[to] === true) { if (!e.repeat) keys[to] = !keys[to] } else keys[to] = true   // held down, or one press on and one off
    } else if (/^Digit[1-9]$/.test(e.code)) { if (!e.repeat) choose(+e.code[5] - 1) }
    else if (e.repeat && e.code !== 'KeyQ') { if (!ours()) return }
    else if (e.code === 'KeyE') openBag()
    else if (e.code === 'KeyQ') toss(e.ctrlKey)
    else if (e.code === 'KeyM') go('chart')
    else if (e.code === 'Tab' && ours()) online.show(true)
    else if (e.code === 'KeyF') swap()
    else if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !$('rematch').hidden) rematch()
    else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) unleash(1)
    else if (e.code === 'KeyX' && !e.ctrlKey && !e.metaKey) { if (!slots[POWER] || ITEMS[slots[POWER].id].power.second) unleash(2) }
    else if (e.key === '/' || e.code === 'KeyT') { e.preventDefault(); command(e.key === '/' ? '/' : '') }
    else if (e.code === 'F6') float()
    else if (e.code === 'F5') look3()
    else if (e.code === 'F1') { bare = !bare; $('hud').classList.toggle('bare', bare) }
    else if (!ours()) return
    if (e.code !== 'Escape' && !/^F1[12]$/.test(e.code) && !(e.ctrlKey && e.code === 'KeyR')) e.preventDefault()
  })
  addEventListener('blur', () => { f3 = false; tools.drop() })
  addEventListener('keyup', e => { if (e.code === 'F3' && f3) { f3 = false; tools.up() } if (e.code === 'CapsLock' && peeks) { peeks = false; if (screens.kind === 'chart') go() } if (e.code === 'Escape') esc = false; const to = MOVES[e.code]; if (to && S[to] !== true) keys[to] = false })
  let f3 = false   // F3 is held
  const numbers = () => { debug = !debug; $('debug').hidden = $('debug2').hidden = !debug; if (debug) debugText() }
  const tools = createDebug({ group: world.group, game, icon: iconOf, toggle: numbers, say, line: t => chat.line(t), clear: () => chat.clear(), play: mode => act('cmd', `/gamemode ${mode}`), copy: { at: () => `/tp ${[pos.x, pos.y, pos.z].map(v => v.toFixed(2)).join(' ')}`, aimed: () => prey ? prey.name : target && `${BLOCKS[target.id].name} ${target.x} ${target.y} ${target.z}` } })
  game.tools = tools
  /** F2: the picture as it is now, without the interface, into the downloads. */
  function shoot(was = player.renderer?.info.render.frame) {
    requestAnimationFrame(() => {
      if (player.renderer?.info.render.frame === was) return shoot(was)   // nothing was drawn in this one, and an old picture is gone by now
      canvas.toBlob(b => { if (!b) return; const a = document.createElement('a'), d = new Date(), two = n => String(n).padStart(2, '0'); a.download = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.png`; a.href = URL.createObjectURL(b); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); chat.line(`Saved screenshot as ${a.download}`) })
    })
  }
  const look3 = () => { if (free) return land(); view = (view + 1) % 3 }
  /** Turns our look: to the left and up, in radians. */
  const face = (left, up) => { if (life.dead || asleep || player.away || (soar ? soar.t > soar.way.long - LATE : behind && !shot.on && VIEWS[view] === 'first')) return;   // a camera that is on its way into our head ends where we look: until it is there nobody turns that
    if (spun.q && !free) { spun.turn += left; spun.y += up; return }
    const to = p => Math.max(-1.55, Math.min(1.55, p + up)); if (free) { free.yaw += left; free.pitch = to(free.pitch) } else { yaw += left; pitch = to(pitch) } }
  const steer = (x, y, k) => { k *= Math.max(0.05, S.speed / 100) * (wings && !touch && !free ? S.wings / 100 : 1); if (spun.q && !free && !touch) { spun.x -= x * k; spun.y += (S.invert ? y : -y) * k; return } face(-x * k, (S.invert ? y : -y) * k) }
  tilts((yaw, pitch) => { if (touch && S.gyro && playing()) face(yaw * S.tilt / 100 * zoom, pitch * S.tilt / 100 * zoom) })   // the phone is turned: the look goes along, one to one
  addEventListener('mousemove', e => {
    if (held && !filmed) steer(e.movementX, e.movementY, 0.0022 * zoom)
    else if (!touch) canvas.style.cursor = playing() && world.link(eye, pointed(e)) ? 'pointer' : ''
  })
  addEventListener('mousedown', e => {
    if (filmed) return
    if (touch && e.isTrusted || !playing()) return
    wake()
    if (!ours()) { if (e.target === canvas && !visit(pointed(e))) grab(); return }
    if (e.button === 0) strike()
    if (e.button === 2) press()
  })
  let aimed = 0   // a short click on a link opens it; holding on breaks the wall it hangs on
  const strike = () => { if (free || ghost || soar) return; if (read()) return; if (prey) return attack(); aimed = performance.now(); mining = true; if (!target) attack() }
  addEventListener('mouseup', e => { if (e.button === 0) { if (mining && ours() && performance.now() - aimed < 250) visit(aim, head); mining = false } if (e.button === 2) release() })
  addEventListener('contextmenu', e => e.preventDefault())
  addEventListener('wheel', e => { if (e.deltaY && playing()) choose(slot + Math.sign(e.deltaY)) }, { passive: true })

  // ---- a controller, see pad.js
  const PAD = { A: 'Space', B: 'ShiftLeft', Y: 'KeyE', X: 'KeyM', RS: 'F5', RT: 0, LT: 2, up: 'F6', down: 'KeyQ', left: 'KeyV', right: 'KeyF', start: 'Escape', back: 'Escape' }
  addEventListener('pad', e => {
    if (!playing()) return
    e.preventDefault()
    const { x, y, rx, ry, dt, run, hit, keys: send } = e.detail
    if (stick.id === null) { stick.dx = x; stick.dy = y; stick.far = run ? 2 : 0 }
    if (rx || ry) steer(rx * Math.hypot(rx, ry), ry * Math.hypot(rx, ry), 3.6 * dt * zoom)
    if (hit('LB') || hit('RB')) choose(slot + (hit('RB') ? 1 : -1))
    send($('rematch').hidden ? PAD : { ...PAD, X: 'KeyG' })
  })

  // ---- fingers: below on the left one walks, everywhere else one looks; a tap hits, builds or uses, holding still mines, eats or draws. The buttons do the same for thumbs that would rather press
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', e => {
    if (filmed) return
    if (e.pointerType === 'mouse' || !playing()) return
    wake()
    const { clientX: x, clientY: y } = e
    if (stick.id === null && x < innerWidth * 0.45 && y > innerHeight * (innerWidth < innerHeight ? 0.45 : 0.2)) { Object.assign(stick, { id: e.pointerId, x, y }); ring?.down(x, y) }
    else if (look.id === null) Object.assign(look, { id: e.pointerId, x, y, far: 0, timer: setTimeout(() => { if (look.far > 10) return; const it = ITEMS[slots[slot]?.id]; if (it?.eat && life.food < 20 || it?.bow || it?.shield) press(); else mining = true; look.long = true }, 260), long: false })
  })
  addEventListener('pointermove', e => {
    const { clientX: px, clientY: py } = e
    if (e.pointerId === stick.id) {
      const x = (px - stick.x) / THUMB, y = (py - stick.y) / THUMB, l = Math.hypot(x, y), k = Math.max(1, l), still = l < 0.15   // a thumb that only rests there does not walk
      stick.dx = still ? 0 : x / k; stick.dy = still ? 0 : y / k; stick.far = l
      ring?.move(x / k, y / k, l)
    } else if (e.pointerId === look.id) {
      const x = px - look.x, y = py - look.y
      look.far += Math.hypot(x, y); look.x = px; look.y = py
      steer(x, y, 0.006)
    }
  })
  const up = e => {
    if (e.pointerId === stick.id) { if (e.type === 'pointerup' && stick.far * THUMB < 10) visit(pointed(e)); stick.id = null; stick.dx = stick.dy = stick.far = 0; ring?.up() }
    if (e.pointerId === look.id) {
      clearTimeout(look.timer)
      look.id = null
      if (!look.long && look.far < 10 && e.type === 'pointerup' && playing() && !free && !ghost && !soar && !visit(pointed(e))) { if (prey && !minds(prey, slots[slot]?.id)) attack(); else use(true); release() }
      mining = false; release()
    }
  }
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
  /** A button for a thumb: held as long as it is down, and one can look around with it meanwhile. */
  const thumb = (id, down, up = () => {}, tap) => {   // tap: only when the thumb goes up again without having slid: what costs something is not let loose by looking around
    const b = $(id)
    let x = 0, y = 0, on = null, slid = 0
    if (!b.querySelector('img')) b.prepend(icon(id))
    b.onpointerdown = e => { if (on !== null || !playing()) return; wake(); on = e.pointerId; x = e.clientX; y = e.clientY; slid = 0; b.setPointerCapture(on); b.classList.add('down'); down?.(e.timeStamp) }
    b.onpointermove = e => { if (e.pointerId !== on) return; if ((slid += Math.hypot(e.clientX - x, e.clientY - y)) > 14 && tap) b.classList.remove('down'); steer(e.clientX - x, e.clientY - y, 0.006); x = e.clientX; y = e.clientY }
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = e => { if (e.pointerId !== on) return; on = null; b.classList.remove('down'); if (tap && e.type === 'pointerup' && slid <= 14 && playing()) tap(); up(e.timeStamp) }
  }
  const hovers = () => flying || ghost || !!free
  let was = false, pressed = 0
  thumb('jump', () => { hop(); keys.jump = true }, () => { keys.jump = false })
  thumb('sneak', t => { was = keys.sneak; pressed = t; keys.sneak = true }, t => { keys.sneak = !!keys.sneak && !hovers() && !was && t - pressed < 250 })   // a tap: on or off; held: as long as it is
  thumb('dodge', dodge, () => {})
  thumb('mine', strike, () => { mining = false })
  thumb('use', press, release)
  thumb('guard', raise, release)
  for (const n of [1, 2]) { thumb(`power${n}`, null, undefined, () => unleash(n)); thumb(`off${n}`, null, undefined, () => fire(slots[SECOND]?.id, false, n === 2)) }
  const words = { mine: '', use: '', power1: '', power2: '', off1: '', off2: '' }, OPEN = [[/^Enchanter/, 'Use'], [/^Bed/, 'Sleep'], [/^(Sign|Memory)/, 'Read'], [/./, 'Open']]
  /** The buttons say what they would do right now. */
  function tellThumbs() {
    const it = ITEMS[slots[slot]?.id], what = target && BLOCKS[target.id].name, mind = prey && minds(prey, slots[slot]?.id)
    const now = {
      mine: it?.tool?.kind === 'sword' ? 'Attack' : prey && !mind ? 'Hit' : 'Mine',
      use: mind ? prey.tale ? 'Talk' : prey.job ? 'Trade' : prey.name === 'boat' ? 'Ride' : 'Use' : !prey && relics.aimed(head, aim) ? 'Read' : what && !keys.sneak && OPENS.test(what) ? OPEN.find(([r]) => r.test(what))[1] : it?.eat && life.food < 20 || it?.once ? 'Eat' : it?.bow ? 'Draw' : it?.block && target ? 'Place' : /^(map|guide)$/.test(slots[slot]?.id) ? 'Read' : 'Use',
    }
    if (words.mine !== now.mine) { const b = $('mine'); if ((words.mine || 'Mine') === 'Mine' !== (now.mine === 'Mine')) b.querySelector('svg').replaceWith(icon(now.mine === 'Mine' ? 'mine' : 'hit')) }
    for (const [name, i, power] of [['power', POWER, slots[POWER] && ITEMS[slots[POWER].id].power], ['off', SECOND, inOff()]]) for (const n of [1, 2]) { const b = $(name + n), key = n === 1 ? power : power?.second; now[name + n] = key?.short || ''; b.hidden = !key; if (key && b.shows !== slots[i].id) { b.shows = slots[i].id; b.querySelector('img').src = iconOf(b.shows) } }
    $('guard').hidden = shielding() === undefined
    for (const k in now) if (words[k] !== now[k]) $(k).lastElementChild.textContent = words[k] = now[k]
    $('use').lastElementChild.classList.toggle('tells', now.use !== 'Use')
  }
  $('map').onclick = e => { if (playing()) go(e.target.id === 'folks' ? 'online' : 'chart') }
  for (const id of ['open', 'view', 'pause', 'write', 'turn']) $(id).append(icon(id))
  $('guest').onclick = () => { if (playing()) go('account') }
  $('open').onclick = () => { if (playing()) openBag() }
  $('view').onclick = look3
  $('write').onclick = () => command('')
  $('turn').onclick = async () => { if (!await rotate()) say('Turn the phone itself: this browser does not do it') }
  $('pause').onclick = pause

  watch(key => {
    world.uniforms.uBright.value = S.bright / 100
    sfx.levels()
    if (S.gui) $('hud').style.setProperty('--g', `${S.gui}px`); else $('hud').style.removeProperty('--g')
    if (key === 'difficulty') link.send(['hard', S.difficulty])
    if (key === 'fine') dispatchEvent(new Event('resize'))   // intro.js picks the resolution
  })
  document.body.classList.toggle('touch', touch)
  choose(0)

  // ---- drawing ourselves
  const lightAt = p => world.light(Math.floor(p.x), Math.min(H - 1, Math.floor(p.y)), Math.floor(p.z))
  /** Everything with a hitbox, for F3 + B. In first person not our own: we would look out of it. */
  const solids = () => [...mobs.list.filter(m => !m.hid).map(m => ({ pos: m.pos, half: m.half, tall: m.tall, kind: m.kind, sleeps: m.sleeps, yaw: m.yaw, eye: m.kind.boat ? undefined : m.tall * 0.85 })), ...[...crowd.people, ...(VIEWS[view] === 'first' && !free ? [] : [{ pos, half: 0.3, tall: me.tall, yaw, pitch }])].map(p => ({ pos: p.pos, kind: {}, half: 0.3, tall: p.tall || 1.8, yaw: p.yaw, pitch: p.pitch, eye: (p.tall || 1.8) * 0.9 })), ...[...drops.items, ...drops.orbs, ...drops.arrows].map(o => ({ pos: o.pos, kind: {}, half: o.half || 0.125, tall: o.tall || 0.25 }))]
  const shows = createShows({ bodies: world.bodies, light: (x, y, z) => world.light(x, Math.min(H - 1, y), z), play: (name, ...a) => world.vfx.play(name, ...a), few: touch }); world.shows = shows
  const self = { pos, half: 0.3, tall: 1.8, zapped: 0 }   // ourselves, for what burns on us
  const book = () => [POWER, SECOND, slot].some(i => slots[i]?.id === 'grimoire') ? 'grimoire' : null
  /** A stance that comes at once and goes softly. */
  const stance = (how, left) => left > 0 && how ? { [how]: Math.min(1, (1 - left) * 9, left * 2.6) } : undefined
  function drawMe(bob) {
    const look = lightAt(head), it = slots[slot], off = slots[SECOND], { bodies } = world, burn = life.fire > 0 ? [1.1, 0.75, 0.45] : look
    world.sheet.visible = false
    if (filmed && partOf(slots)) return   // somebody stands in for us
    if (player.watch && !player.shown || player.chase || ghost) return   // a camera of its own looks; or we are through the gate already
    if (carry && head && carry.at.distanceTo(eye) > 2.6) {
      if (carry.hide?.(carry.t)) return
      if (form && !form.over) return shows.body(form.what, carry.at, burn, { ...form, yaw, pitch, walk: walked * 2.66, stride: 0, swing, age: clock })
      bodies.figure(body_(), carry.at, burn, { yaw, head: [0, -pitch * 0.5], age: clock, swing, mix: stance(casts, cast), stride: 0, hold: it?.id, off: off?.id, worn: dress(), flash: carry.flash?.(carry.t) || 0, book: book(), gourd: gourd() }); return
    }
    if (carry) return
    if (filmed) { const a = filmed.at, b = filmed.eye, d = t1.copy(b).sub(a), k = Math.max(0, Math.min(1, ((pos.x - a.x) * d.x + (pos.z - a.z) * d.z) / (d.x * d.x + d.z * d.z || 1))); if (Math.hypot(a.x + d.x * k - pos.x, a.z + d.z * k - pos.z) < 1.1) return }   // we do not stand in our own picture
    if (form && !form.over && (clock > form.ends || life.dead)) { form.over = true; if (!life.dead) { shows.play('change', pos.x, pos.y, pos.z, BEASTS[form.what].big || 0); sfx('whoosh', 0.7) } }
    if (form && (clock > form.ends + 0.35 || life.dead)) form = null   // the camera comes back when we are ourselves again, so that it does not fly through the beast
    const beast = form && !form.over && !asleep && !ride && !soar && !wings && { ...form, yaw: body, pitch, turn: Math.atan2(Math.sin(yaw - body), Math.cos(yaw - body)), walk: walked * 2.66, stride: Math.min(1, Math.hypot(v.x, v.z) / 5), swing, age: clock }
    if (beast && (free || VIEWS[view] !== 'first' || behind || form.out > 0.4) && head.distanceTo(eye) > 0.7) return shows.body(form.what, { x: pos.x, y: pos.y - lift, z: pos.z }, burn, beast)
    if ((free || filmed || VIEWS[view] !== 'first' || behind || form?.out) && (behind && !soar && !shot.on && VIEWS[view] === 'first' ? whole : head.distanceTo(eye) > (slide ? 1.7 : 0.7)) || life.dead) {
      if (asleep && (!bed.stood || asleep > 0.5) && asleep < MORNING + 0.4) { bodies.figure(body_(), bed, burn, { yaw: bed.yaw, lie: true, age: clock, worn: dress() }); return }
      if (ride) { const m = mobs.list.find(m => m.uid === ride.id), at = m || ride; bodies.figure(body_(), { x: pos.x, y: pos.y - 0.55, z: pos.z }, burn, { yaw: ride.yaw, sit: true, head: [Math.max(-1.5, Math.min(1.5, Math.atan2(Math.sin(yaw - ride.yaw), Math.cos(yaw - ride.yaw)))), -pitch], walk: at.walk, stride: at.stride, swing, age: clock, worn: dress(), flash: tilt > 0.3 ? -0.45 : 0 }); return }
      const still = life.dead || flying ? 0 : Math.hypot(v.x, v.z)
      bodies.figure(body_(), { x: pos.x, y: pos.y - lift, z: pos.z }, burn, {
        yaw: soar && pose === 'glide' ? soar.way.facing(soar.t, soar.yaw) : wings ? yaw : body, fly: wings || !!soar && pose === 'glide' || air.in > 0.25, wing: air, head: [Math.atan2(Math.sin(yaw - body), Math.cos(yaw - body)), -pitch], walk: walked * 2.66, stride: wings || soar ? 0 : Math.min(1, still / 5), swing, age: clock, mix: self.spin ? holds(self.spin) : stance(casts, cast), up: it?.id === 'map', crouch: pose === 'sneak', flat: pose === 'flat', swim: wet(world, pos, 0.1) && !flying && (pose === 'flat' ? 'crawl' : !me.ground && wet(world, pos, 0.9) && 'tread'), dive: soar && pose === 'glide' ? soar.way.slope(soar.t) * 1.4 : wings || wet(world, pos, 0.8) ? pitch : 0,
        hold: it?.id, off: off?.id, holdUp: it?.up, offUp: off?.up, guard: guard && off?.id === 'shield', arms: pull ? 'aim' : null, worn: dress(), tilt: Math.min(1, fallen * 1.6) * Math.PI / 2, flash: tilt > 0.3 || life.dead ? -0.45 : 0, book: book(), gourd: gourd(),
      })
      return
    }
    if (book() && !asleep && !free && !soar) bodies.figure('grimoire', { x: pos.x, y: pos.y - lift, z: pos.z }, look, { yaw, age: clock, swing, eyes: { y: eye.y - pos.y + lift, pitch, wide: camera.aspect * Math.tan(camera.fov * Math.PI / 360) } })
    if (asleep || free || slide && VIEWS[view] !== 'first') return   // under the blanket, outside of ourselves, or the eye glides right through us
    // the hands, moved the way they move in Minecraft: in a space of its own before the eye, made for a lens of 70 degrees
    const wide = camera.aspect, lens = Math.tan(camera.fov * Math.PI / 360) / Math.tan(35 * Math.PI / 180) * HAND, half = 0.504 * wide, narrow = Math.max(0, 0.62 - half)
    const p = swing ? 1 - swing : 0, q = Math.sqrt(p), sin = a => Math.sin(a * Math.PI), step = 0.1 * sway
    const hang = side => {   // where a hand hangs, with the swing of our steps and a little behind our turns
      root.compose(eye, turn, ONE).multiply(M.makeScale(lens, lens, HAND))
      const arm = crawling ? walked * 2.66 * 0.55 + (side > 0 ? 0 : Math.PI) : 0
      const push = cast > 0 && !CALM.has(casts) ? Math.sin(Math.min(1, (1 - cast) * 1.25) ** 0.6 * Math.PI) : 0   // both hands go into a power
      return chain(root).t(-side * 0.16 * push, 0.13 * push, -0.3 * push).t(0, crawling ? Math.sin(arm) * 0.16 : 0, crawling ? Math.cos(arm) * 0.18 : 0).x((lag.y - pitch) * 5.7).y((lag.x - yaw) * 5.7).t(Math.sin(bob) * step * 0.5, -Math.abs(Math.cos(bob)) * step, 0).z(Math.sin(bob) * step * 3).x(Math.abs(Math.cos(bob - 0.2)) * step * 5).t(-side * narrow, 0, 0)
    }
    const arm = (at, side, long) => {   // the box of an arm, from the shoulder down. long: held far out, and the picture must not show where it ends
      const dress = CAST[partOf(slots)] || lookOf(game.name), far = life.curse, dark = far > 2 ? look.map((v, i) => v * [0.6, 0.55, 0.74][i]) : look, piece = (y, l, wide, art, color) => bodies.own(M.copy(at.m).multiply(M2.makeTranslation(-side * 6 / 16, y / 16, 0)).scale(t1.set(wide / 16, l / 16, wide / 16)), art, art === 'skin' ? dark : look, dress.own ? null : color)
      for (let y = 4.6; y > (long ? -24 : 0); y -= 9.2) piece(y, 9.2, 4.1, 'sleeve', dress.sleeve); piece(9.8, 1.2, 4.5, 'hoodie', dress.sleeve); piece(11.2, 1.8, 3.8, 'skin', dress.skin)
      for (const [from, x, y, z, w, l, d] of CREEPS) if (far >= from) { const beat = from > 1 ? 0.5 + 0.5 * Math.sin(clock * 3 + y) : 0; bodies.own(M.copy(at.m).multiply(M2.makeTranslation((-side * 6 + x) / 16, y / 16, z / 16)).scale(t1.set(w / 16, l / 16, d / 16)), 'blank', beat ? [1, 1, 1] : look, beat ? `rgb(${40 + beat * 90 | 0},${6 + beat * 14 | 0},${60 + beat * 150 | 0})` : '#1a0626') }
    }
    if (beast) return
    /** A hand of ours at x, y, z, its arm turned and tipped, with that many fingers held out. */
    const hand = (side, [x, y, z, roll, tip, fingers = 0], lower = 0) => {
      const at = hang(0).t(x, y - lower, z).z(roll).x(tip).s(0.82).t(side * 6 / 16, -11 / 16, 0), { skin } = CAST[partOf(slots)] || lookOf(game.name); arm(at, side, true)
      for (const [x, l, k] of [[-0.95, 4.6, 0.9], [0.95, 5, 1]].slice(0, fingers)) bodies.own(chain(F.copy(at.m)).t((-side * 6 + x) / 16, 11.6 / 16, 0).x(-tip * 0.9).t(0, l / 32, 0).s(1.55 / 16, l / 16, 1.5 / 16).m, 'skin', look.map(v => v * k), CAST[partOf(slots)]?.own ? null : skin)   // straight up, however the arm leans
    }
    if (cast > 0 && SEALS[casts] && !self.spin) {
      const t = (1 - cast) * 0.95, all = SEALS[casts], lower = 0.75 * ((1 - Math.min(1, t / 0.12)) ** 2 + Math.max(0, (t - 0.52) / 0.14) ** 2), n = Math.min(all.length - 1, Math.floor(t / 0.5 * all.length)), snap = Math.max(0, 1 - (t - n * 0.5 / all.length) / 0.07) * 0.05   // each sign closes with a small clap
      if (t < 0.66) { all[n].forEach((h, i) => hand(i ? -1 : 1, [h[0] + (i ? -snap : snap), ...h.slice(1)], lower)); return }
    }
    if (self.spin) {   // it grows over our right hand, the left one is out of the way; then the arm goes out
      const { t, secs, big, gone = 0 } = self.spin, up = 1 - (1 - Math.min(1, t * 6)) ** 3 - back(gone), go = gone ? 1 : Math.min(1, Math.max(0, (t - secs) / 0.1)), form = Math.min(1, t / secs), shake = Math.sin(t * 61) * (gone ? 0.016 : 0.004) * form
      arm(hang(1).t(lerp(0.5, 0.2, go) + shake, lerp(-1.05, lerp(-0.47, -0.3, go), up), lerp(-0.85, -1.25, go)).z(lerp(14, 6, go)).x(lerp(-62, -84, go)).y(180).t(6 / 16, -11 / 16, 0), 1, true)
      const at = hang(1).t(lerp(0.42, 0.14, go) + shake, lerp(-0.9, lerp(-0.24, -0.1, go), up) + (big - 1) * 0.06, lerp(-0.98, -1.5, go)); self.palm = { at: t1.setFromMatrixPosition(at.m).toArray(), size: 0.19 * lens * Math.min(1, 0.6 + half * 0.65) }   // smaller on an upright phone, or it hides whom one strikes
      const off = Math.max(0, form - 0.8) * 5 + 1 - Math.min(1, t * 5); if (off < 0.98) hand(-1, [0.02 - narrow + Math.cos(t * 17) * 0.06 - (big - 1) * 0.14 * form, -0.13 + Math.sin(t * 17) * 0.07, -1.02, -48, -56], off * 0.8)   // the left hand shapes it, round and round
      return
    }
    const show = (id, side, main) => {
      if (UNSEEN.has(id)) { if (!main) return; id = undefined }
      const s = main ? p : 0, r = main ? q : 0, down = main ? equip - 1 : 0, busy = main === (bite === slot)
      if (id === 'map') {   // held up in both hands; it rises as we look down
        const w = Math.min(1.25, half * 1.75), up = 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, 1.1 + pitch * 1.27))) * 0.5
        const paper = () => hang(0).t(0, 0.1 * sin(s), -0.4 * sin(r)).t(0, 0.06 + down * 1.2 - up * 0.1, -0.72).x(up * -34)
        for (const hand of [-1, 1]) arm(paper().t(hand * (w / 2 - 0.36), 0.1, 0).y(90).y(92).x(45).z(hand * -41).t(hand * 0.3, -1.1, 0.45), hand)
        const m = world.sheet
        m.matrixAutoUpdate = false
        m.matrix.copy(paper().x(sin(r) * 20).s(w / SIGN.w).m)
        m.matrixWorldNeedsUpdate = true
        m.material.uniforms.uLook.value.set(...look.map(c => Math.min(1, c + 0.12)))
        m.visible = true
        return
      }
      const at = hang(side), up = main ? slots[slot]?.id === id && slots[slot]?.up : off?.up
      if (!id) {
        if (!main) return
        at.t(0.64 - 0.3 * sin(r), 0.4 * sin(r * 2) - 0.6 + down * 0.6, -0.72 - 0.4 * sin(s)).y(45).y(sin(r) * 70).z(sin(s * s) * -20)
        arm(at.t(-1, 3.6, 3.5).z(120).x(200).y(-135).t(5.6, 0, 0), 1)
        return
      }
      if (id === 'shield') { up1 += ((guard ? 1 : 0) - up1) * 0.25; at.t(side * lerp(0.66, 0.34, up1), lerp(-0.56, -0.36, up1) + down * 0.6, lerp(-0.95, -0.85, up1)).y(side * lerp(-38, -14, up1)).x(lerp(-6, 0, up1)).z(side * lerp(-10, 3, up1)).s(0.46); bodies.thing(at.m, id, look, null, up); return }
      if (chew && busy) {   // to the mouth, and chewing
        const done = Math.min(1, chew / 1.6), k = 1 - (1 - done) ** 27
        if (done > 0.2) at.t(0, Math.abs(Math.cos(chew * 20 / 4 * Math.PI)) * 0.1, 0)
        at.t(side * k * (0.6 + narrow), k * -0.42, 0).y(side * k * 90).x(k * 10).z(side * k * 30)
      } else at.t(-side * 0.4 * sin(r), 0.2 * sin(r * 2), -0.2 * sin(s))
      at.t(side * 0.56, -0.52 + down * 0.6, -0.72)
      if (pull && id === 'bow') {
        const k = Math.min(1, (pull * pull + 2 * pull) / 3)
        at.t(side * -0.2, 0.14, -0.2).x(-13.9).y(side * 35.3).z(side * -9.8)
        if (k > 0.1) at.t(0, Math.sin((pull * 20 - 0.1) * 1.3) * (k - 0.1) * 0.004, 0)
        at.t(0, 0, k * 0.04).s(0.8, 0.8, 0.8 + k * 0.1).y(side * -45)
      } else at.y(side * (45 - 20 * sin(s * s))).z(side * sin(r) * -20).x(sin(r) * -80).y(side * -45)
      if (id === 'bow' && !pull) at.s(0.82)
      bodies.thing(lay(at.m, id, 'eye'), id, look, id === 'bow' && pull && `bow${pull < 0.6 ? 0 : pull < 0.9 ? 1 : 2}`, up)
    }
    show(shown, 1, true)
    if (shown !== 'map') show(off?.id, -1, false)
  }

  // ---- a fight: a step aside, a card with a name, the ground that shakes
  const dash = { until: 0, next: 0, x: 0, z: 0 }, jolt = new THREE.Quaternion()
  let quake = 0, slipped = 0, rival = 0, fighting = 0
  const near_ = () => mobs.list.some(m => (m.kind.lord && !m.sleeps || m.kind.arts) && !m.dying && m.pos.distanceTo(pos) < 30)
  /** A fight with the lord before us: nobody has one who does not ask for it, but those of a mission. */
  let faced = 0   // how long we have looked at him
  /** Whether we stand before a lord and look at him: merely walking about near him asks nothing. For a dragon in the sky it is enough to be in its land. */
  const facing = m => { if (!m) { faced = 0; return false } const x = m.pos.x - eye.x, y = m.pos.y + Math.min(m.tall, 2) / 2 - eye.y, z = m.pos.z - eye.z, d = Math.hypot(x, y, z); faced = m.kind.beast || d < 11 + m.half * 2 && (x * -Math.sin(yaw) * Math.cos(pitch) + y * Math.sin(pitch) + z * -Math.cos(yaw) * Math.cos(pitch)) / d > 0.9 ? faced + 1 : 0; if (faced > 3) $('rematch').firstElementChild.textContent = mobs.again(m) ? 'Fight Again' : `Challenge ${m.kind.called}`; return faced > 3 }
  const asks = () => arena.mine === 2 ? 'Stop Watching' : !ghost && arena.before(pos) ? 'Watch the Fight' : ''   // what the button says before a dome that is closed for us
  const rematch = () => { act(asks() ? 'watch' : 'rematch'); $('rematch').hidden = true }
  $('rematch').onclick = e => { e.stopPropagation(); $('rematch').blur(); rematch() }
  /** We throw ourselves aside, or back: for a moment nothing hits us. Only where there is somebody to fight. */
  function dodge() {
    if (clock < dash.next || life.dead || ride || asleep || flying || ghost || free || soar || !me.ground || !near_()) return
    const f = (keys.ahead ? 1 : 0) - (keys.back ? 1 : 0) - (stick.id !== null || stick.far ? stick.dy : 0), s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + (stick.id !== null || stick.far ? stick.dx : 0), l = Math.hypot(f, s), [a, b] = l > 0.2 ? [f / l, s / l] : [-1, 0]
    Object.assign(dash, { until: clock + 0.22, next: clock + 0.68, x: (-Math.sin(yaw) * a + Math.cos(yaw) * b) * 11.5, z: (-Math.cos(yaw) * a - Math.sin(yaw) * b) * 11.5 }); sfx('whoosh', 0.5); link.send(['dodge'])
  }
  /** The name of who stands before us, large, for a moment. */
  function card(title, text = '') { const c = $('card'); c.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text })); c.hidden = false; c.getAnimations().forEach(a => a.cancel()); c.animate([{ opacity: 0, letterSpacing: '.3em' }, { opacity: 1, letterSpacing: '.08em', offset: 0.18 }, { opacity: 1, letterSpacing: '.06em', offset: 0.75 }, { opacity: 0, letterSpacing: '.04em' }], { duration: 3600, easing: 'ease-out' }).onfinish = () => { c.hidden = true } }
  /** How far from o along d there is nothing in the way, up to far. */
  const room = (o, d, far) => { const most = far; walk(o.toArray(), d.toArray(), far + 0.3, (x, y, z) => { const b = BLOCKS[world.get(x, y, z)]; if (b.soft || b.plant) return false; far = Math.min(far, Math.max(0.1, rayBox(o, d, { x: x + 0.5, y, z: z + 0.5 }, 0.5, 1) - 0.3)); return true }); return Math.min(most, far) }
  /** While we strike as a beast the camera goes out to its side, where one sees it and whom it hits, and comes back after it. */
  function hunt() {
    if (free || carry || soar || ride || wings || asleep || life.dead || player.chase || player.watch) return
    const B = BEASTS[form.what], k = along.soft(Math.max(0, Math.min(1, (clock - form.born) / 0.18, (form.ends + 0.35 - clock) / 0.35))), far = B.far * Math.min(1.5, Math.max(1, 1.2 / camera.aspect)), look = ([side, down]) => new THREE.Quaternion().setFromEuler(euler.set(-down, yaw + side, 0)), out = q => new THREE.Vector3(0, 0, 1).applyQuaternion(q)
    const o = new THREE.Vector3(pos.x, pos.y - lift + 0.4, pos.z); o.y += room(o, new THREE.Vector3(0, 1, 0), B.up - 0.4); const on = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); o.addScaledVector(on, room(o, on, B.ahead))
    if (!form.side || room(o, out(look(form.side)), far) < far * 0.6) form.side = [...form.side ? [form.side] : [], ...[B.down || 0.2, 0.65, 1].flatMap(down => [[B.side, down], [-B.side, down]])].map(way => [way, room(o, out(look(way)), far)]).reduce((a, b) => b[1] > a[1] + 1 ? b : a)[0]
    const q = look(form.side), d = out(q); eye.lerp(o.addScaledVector(d, room(o, d, far)), k); turn.slerp(q, k); form.out = k
  }
  /** The film is over: we look out of our own eyes again. */
  function cutBack() { filmed = null; $('scene').hidden = true; document.body.classList.remove('filmed'); dusk = 0.35 }
  $('scene').querySelector('button').onclick = () => filmed?.skip()
  let dusk = 0   // how long the black between the film and the world still lasts
  /** What lies over the picture, and how the light of the day bends to the story. */
  function mood(dt) {
    if (!filmed && !dusk) return
    const { uniforms: u } = world, veil = $('scene').firstElementChild, storm = filmed?.storm || 0; dusk = filmed ? 0 : Math.max(0, dusk - dt)
    if (filmed) { const { dark, flash } = filmed; veil.style.background = dark > flash ? '#000' : '#eef4ff'; veil.style.opacity = Math.max(dark, flash) }
    if (storm) { u.uRain.value = Math.max(u.uRain.value, storm); u.uBeam.value.multiplyScalar(1 - 0.86 * storm); u.uAmb.value.multiplyScalar(1 - 0.62 * storm); u.uHaze.value.multiplyScalar(1 - 0.72 * storm); u.uZenith.value.multiplyScalar(1 - 0.8 * storm) }
  }
  /** Where the camera stands: in the head, or as far behind or before it as there is room. */
  function film(dt) {
    if (player.chase) { eye.copy(player.chase.position); turn.copy(player.chase.quaternion); return }
    if (filmed && dt && !filmed.run(dt)) cutBack()
    if (filmed) { eye.copy(filmed.eye); turn.copy(filmed.turn); return }
    if (free) { eye.copy(free.pos); turn.setFromEuler(euler.set(free.pitch, free.yaw, 0)); return }
    turn.copy(headTurn)
    eye.copy(head)
    if (slide) {
      const way = slide.from.clone().sub(pos), far = way.length(); if (far > 0.01 || slide.t) slide.t += dt; const k = Math.min(1, slide.t / 0.3)
      if (k === 1 || life.dead || soar || far > 0.4 && room(head, way.clone().divideScalar(far), far) < far - 0.4) slide = null; else eye.addScaledVector(way, 1 - k * k * (3 - 2 * k))   // through no wall
    }
    if (carry) {   // from outside, a little above: this is worth seeing
      carry.t += dt; const { t, long, from } = carry; if (t >= long || life.dead || soar) carry = null; else {
        carry.at.lerpVectors(from, pos, carry.k(t)); carry.at.y += carry.up(t, carry.h) - lift
        const out = Math.min(1, t / 0.16, (long - t) / 0.2), k = out * out * (3 - 2 * out), far0 = carry.back * k
        const mid = (at, part) => new THREE.Vector3(at.x, at.y + eyeUp + (carry.eye || 0) * part, at.z)
        const back = (side, down) => new THREE.Vector3(0, 0, 1).applyQuaternion(turn.setFromEuler(euler.set(down, yaw + side, 0)))
        if (!carry.pick) {   // which way round there is room for the camera, at the start as well as at the end
          const down = Math.max(-0.65, Math.min(-0.36, pitch * 0.4 - 0.36)); let best = -1
          for (const tip of [down, -0.75, -1.05]) for (const side of [carry.side, -carry.side]) { const d = back(side, tip), got = Math.min(room(mid(from, 1), d, carry.back), room(mid(pos, 1), d, carry.back)); if (got > best + 1) { best = got; carry.pick = [side, tip] } }
        }
        const d = back(carry.pick[0] * Math.min(1, t / 0.3, (long - t) / 0.3), carry.pick[1]), o = mid(t1.copy(carry.at).setY(Math.max(from.y + (pos.y - from.y) * carry.k(t), carry.at.y)), k), far = room(o, d, far0)
        eye.copy(o).addScaledVector(d, far); if (k < 1) turn.slerp(headTurn, 1 - k); return
      }
    }
    const kind = VIEWS[view]
    if (!soar && !behind && !(air.in > 0.02 && (kind !== 'first' || shot.on))) trail.copy(head)
    else {   // on a flight it follows us a little late: we shoot ahead, and it catches up
      trail.lerp(head, 1 - Math.exp(-6 * dt)); const lag = trail.clone().sub(head); eye.addScaledVector(lag, 2.2 / (2.2 + lag.length()) * shot.on ? Math.min(0.75, behind / 5) : Math.max(Math.min(1, behind / 3), air.in * 0.75))
    }
    if (kind === 'first' && !life.dead && !behind) return
    if (kind === 'front' && !soar) turn.multiply(new THREE.Quaternion(0, 1, 0, 0))
    const d = t1.set(0, 0, 1).applyQuaternion(turn).clone()
    let far = life.dead ? 3 : kind === 'first' ? behind : Math.max(4 + air.in * (0.6 + air.rush), behind)   // in flight we see ourselves, whatever we look through otherwise
    for (const [i, j] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {   // four corners of the lens
      const o = [i, j, 0], from = new THREE.Vector3(...o).applyQuaternion(turn).add(eye)
      walk(from.toArray(), d.toArray(), far, (x, y, z) => { const b = BLOCKS[world.get(x, y, z)]; if (b.soft || b.plant) return false; far = Math.min(far, Math.max(0.1, rayBox(from, d, { x: x + 0.5, y, z: z + 0.5 }, 0.5, 1) - 0.1)); return true })
    }
    whole = true
    const over = air.in > 0.02 && !soar; if (over && (kind !== 'first' || shot.on)) { let up = (shot.on ? Math.min(1, behind / 4.4) : air.in) * 0.9; const o = eye.clone().addScaledVector(d, far); const rise = over && spun.q ? new THREE.Vector3(0, 1, 0).applyQuaternion(headTurn) : new THREE.Vector3(0, 1, 0); walk(o.toArray(), rise.toArray(), up + 0.3, (x, y, z) => { const b = BLOCKS[world.get(x, y, z)]; if (b.soft || b.plant) return false; up = Math.max(0, Math.min(up, (rayBox(o, rise, { x: x + 0.5, y, z: z + 0.5 }, 0.5, 1) ?? 0) - 0.3)); return true }); eye.addScaledVector(rise, up) }   // over our own wings
    if (kind === 'first' && !soar && !shot.on && !life.dead) { const [left, high, seen] = crown(homing, d.y * far), to = eye.y + high; eye.lerp(head, 1 - left); eye.x += d.x * far * left; eye.z += d.z * far * left; eye.y = to; whole = seen } else eye.addScaledVector(d, far)
    if (!wet(world, head)) for (let i = 0; i < 30 && wet(world, eye, -0.15); i++) eye.y += 0.1   // we swim at the surface: the camera stays above it too
  }

  /** The first lines of it, in every world. */
  const vitals = fps => { const heap = performance.memory?.usedJSHeapSize; return [`${fps} fps`, heap && `Memory: ${Math.round(heap / 1048576)} MB`, `World: ${link.where === 'shared' ? `shared, ${game.who} online` : 'alone'}`, link.where === 'shared' && `Ping: ${link.line.ping ?? '-'} ms, loss: ${link.line.loss}%${link.line.cut ? `, last cut: ${link.line.cut.code} after ${link.line.cut.after} s` : ''}`].filter(Boolean) }
  /** What F3 shows, twice a second. */
  function debugText() {
    const f = v => v.toFixed(3), [x, y, z] = [pos.x, pos.y, pos.z].map(Math.floor), c = x + z * W + Math.max(0, Math.min(H - 1, Math.floor(head.y))) * W * W, { sky: open, lamp } = world.land, turned = ((-yaw * 180 / Math.PI + 180) % 360 + 540) % 360 - 180
    const dir = [['south', '+Z'], ['west', '-X'], ['north', '-Z'], ['east', '+X']][((Math.round(turned / 90) % 4) + 4) % 4], minutes = Math.floor((sky.time * 24 + 6) % 24 * 60), count = f => mobs.list.filter(f).length
    const gl = player.renderer?.getContext(), card = gl?.getExtension('WEBGL_debug_renderer_info'), low = [x, y, z].map(v => (v % 16 + 16) % 16), heap = performance.memory
    tools.text([
      ...vitals(fps).filter(l => !/^Memory/.test(l)),
      `Creatures: ${count(m => !m.kind.boat)}, boats: ${count(m => m.kind.boat)}, things: ${drops.items.length}`,
      '',
      `XYZ: ${f(pos.x)} / ${f(pos.y)} / ${f(pos.z)}`,
      `Block: ${x} ${y} ${z} [${low.join(' ')}]`,
      `Chunk: ${Math.floor(x / 16)} ${Math.floor(y / 16)} ${Math.floor(z / 16)}`,
      `Facing: ${dir[0]} (towards ${dir[1]}) (${turned.toFixed(1)} / ${(-pitch * 180 / Math.PI).toFixed(1)})`,
      `Speed: ${Math.hypot(v.x, v.z).toFixed(2)} blocks a second`,
      `Light: ${Math.max(open[c] - Math.round(sky.dark), lamp[c], 0) || 0} (${open[c] ?? 15} sky, ${lamp[c] ?? 0} block)`,
      `Day ${sky.days + 1}, ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}${sky.raining ? ', rain' : ''}`,
      `Mode: ${game.mode}`,
      '',
      `Hitboxes: ${tools.hitboxes ? 'shown' : 'hidden'} [F3+B], chunk borders: ${tools.borders ? 'shown' : 'hidden'} [F3+G]`,
      'For help: press F3 + Q',
    ], [
      heap && `Mem: ${Math.round(heap.usedJSHeapSize / heap.jsHeapSizeLimit * 100)}% ${Math.round(heap.usedJSHeapSize / 1048576)}/${Math.round(heap.jsHeapSizeLimit / 1048576)}MB`,
      `CPU: ${navigator.hardwareConcurrency || '?'}x`,
      '',
      `Display: ${canvas.width}x${canvas.height}`,
      card && gl.getParameter(card.UNMASKED_RENDERER_WEBGL).replace(/^ANGLE \([^,]*, | \(0x.*| Direct3D.*/g, ''),
      'WebGL 2',
      ...target ? ['', `Targeted Block: ${target.x}, ${target.y}, ${target.z}`, BLOCKS[target.id].name] : [],
      ...prey ? ['', 'Targeted Entity', prey.name] : [],
    ])
  }

  let doll = null
  /** Our picture in the bag. It is drawn in a corner of the big canvas and copied from there before the world is drawn over it. */
  function portrait(renderer) {
    const to = screens.doll
    if (!to) return
    if (!doll) {
      const bodies = createBodies(world.make), { material } = bodies.mesh
      material.uniforms = { ...world.uniforms, uSunk: { value: 0 } }
      material.fragmentShader = material.fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(1.0 / 2.2)); }')   // here no later step does it
      doll = { bodies, scene: new THREE.Scene().add(bodies.mesh), camera: new THREE.OrthographicCamera(-0.82, 0.82, 1.17, -1.17, 0.1, 10) }
    }
    const k = renderer.getPixelRatio(), w = 147, h = 210, at = to.getBoundingClientRect(), mx = at.x + at.width / 2, my = at.y + at.height / 2, x = Math.atan((screens.mouse.x - mx) / 120), y = Math.atan((screens.mouse.y - my + to.offsetHeight * 0.25) / 120), feet = t1.copy(head).setY(head.y - 1)
    if (to.width !== Math.round(w * k)) { to.width = Math.round(w * k); to.height = Math.round(h * k) }
    doll.camera.position.set(feet.x, feet.y + 1.02, feet.z + 4)
    doll.bodies.begin()
    doll.bodies.figure(body_(), feet, [1, 1, 1], { yaw: Math.PI + x * 0.35, head: [x * 0.35, y * 0.35], age: clock, hold: slots[slot]?.id, off: slots[SECOND]?.id, holdUp: slots[slot]?.up, offUp: slots[SECOND]?.up, worn: dress(), book: book(), gourd: gourd() })
    doll.bodies.end()
    renderer.setViewport(0, 0, w, h)
    renderer.render(doll.scene, doll.camera)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
    to.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - to.height, to.width, to.height, 0, 0, to.width, to.height)
  }

  /** One of the places of the story, another one each time, and where one can stand beside it. */
  function pick() {
    const m = world.land.memories, left = SECRETS.map((_, i) => i).filter(i => i !== lastStop); let stop = null
    let any = null
    while (!stop && left.length) {   // only where nothing stands in the way of who comes out of the sky
      lastStop = left.splice(Math.floor(Math.random() * left.length), 1)[0]; const s = landing(world.get, { x: m[lastStop * 3], y: m[lastStop * 3 + 1], z: m[lastStop * 3 + 2] })
      any ||= s; if (s && tossed(world.get, s.at, s.yaw) && clear(world.get, s.at, s.yaw)) stop = s
    }
    return stop || any
  }
  const player = {
    portrait, say,
    eye, turn, game, gate, code, get model() { return body_() }, get gear() { return { worn: dress(), hold: slots[slot]?.id, off: slots[SECOND]?.id } }, watch: null, lens: 70,   // watch: { position, quaternion, fov }: the journey looks at the island from there
    /** Where our own eye will be when we stand at `at`, whoever watches. */
    own(out, at) { const e = eye.clone(), q = turn.clone(), h = head.clone(); head.copy(at).y += EYE.stand; headTurn.setFromEuler(euler.set(pitch, yaw, 0)); film(0); out.position.copy(eye); out.quaternion.copy(turn); out.head = head.clone(); out.third = VIEWS[view] !== 'first'; eye.copy(e); turn.copy(q); head.copy(h); return out },
    /** On the ship and down from it: this is where we are, for everybody. */
    fall(at, ship) { falling = true; pos.copy(at); v.set(0, 0, 0); high = pos.y; if (clock - toldAt > 0.08 || clock < toldAt) { toldAt = clock; link.send(['fall', ...pos.toArray().map(k => Math.round(k * 1000) / 1000), Math.round(yaw * 1000) / 1000, ...ship ? [...ship.position.toArray(), ...ship.quaternion.toArray()].map(k => Math.round(k * 1000) / 1000) : []]) } },
    /** The world we are in instead of the island, as it was kept: [place, [x, y, z, turn]], or null. */
    get trip() { return trip },
    /** We go on there. Without a journey (it did not load) we come back to the gate. */
    resume(journey) { trip = null; if (!journey) return link.send(['back']); still(); returning = false; player.away = journey; journey.begin() },
    shown: false,   // the island draws us although the journey has the camera
    chase: null,   // { position, quaternion }: we went through the gate and the camera follows on its own, see gate.js
    /** We are on our way back. Returns where we will land and which way we look: beside one of the places of the story, another one each time. The world confirms it later. */
    comeBack(stop = pick()) { returning = true; if (view === 2) view = 1
      if (stop) { wings = false; pos.fromArray(stop.at); v.set(0, 0, 0); high = pos.y; yaw = body = lag.x = stop.yaw; pitch = lag.y = -0.06 }
      away = 2; link.send(['menu', 2]); link.send(['back', ...pos.toArray()]); const at = pos.toArray(); return { at: pos.clone(), yaw, arc: tossed(world.get, at, yaw) || toss(at, yaw) } },
    /** Where the world has us, and which way we look there: { at, look }, or null while it has not said so. The film ends there, see intro.js. */
    get spot() { return given && { at: given, look: gaze } },
    seen: false,   // the film shows the world already: from then on it is not changed for another
    away: FILM,   // where we are instead: still in the film, or on the journey through the gate
    live,
    /** One frame of the film. from: where it looks from, in blocks, if it sees the world: then draw() between begin and end of the bodies. */
    wait(dt, from) { clock += dt; report(dt); crowd.update(dt); ships.update(dt, clock); if (from) eye.copy(from); sky.update(dt, eye); sky.next = Infinity },
    draw(dt) { mobs.draw(clock); drops.draw(clock); crowd.draw(clock); relics(clock, dt) },
    /** The film is over: from here on it is us. at: { eye, yaw, pitch }, exactly where it ended. */
    arrive(at, sound) {
      Object.assign(from, at)
      withSound = sound
      player.away = null; came = clock
      if (given) pos.fromArray(given); else pos.copy(at.eye).setY(at.eye.y - EYE.stand)   // where we left; the film lands there, see intro.js
      v.set(0, 0, 0); head.copy(at.eye); eye.copy(at.eye); high = pos.y; told = ''
      yaw = body = lag.x = at.yaw; pitch = lag.y = at.pitch
      $('hud').hidden = false
      if (link.where === 'alone') say(ALONE)
      askName()
    },
    get zoom() { return filmed ? filmed.lens / 70 : zoom * S.fov / 70 * (1 + 0.09 * kick * kick + 0.16 * air.rush * air.in) },
    /** Lives dt seconds. Afterwards eye and turn say where we look from, in blocks. */
    update(dt) {
      const real = Math.min(dt, 0.1), stop = (screens.kind in BACK || !!arrange?.open) && link.where === 'alone'   // a menu stops the world only where nobody else is in it: among others we fall, glide and burn on
      dt = stop ? 0 : Math.min(dt, 0.1)
      clock += dt
      game.awake = !stop && !READS.has(screens.kind) && (ours() || touch || !!screens.kind || chat.open || !!life.dead)   // the mouse let go: the world waits for us
      left = Math.min(left + dt, 0.1)
      while (left >= STEP) { if (!asleep && !player.chase && !falling && !soar && !carry && !filmed && !towed) step(); left -= STEP }
      if (towed && dt) {   // on our own legs, as fast as he is
        const [x, y, z, way] = towed.way.at(towed.t += dt), far = Math.hypot(x - pos.x, z - pos.z); v.set((x - pos.x) / dt, 0, (z - pos.z) / dt); walked += far * 0.6; pos.set(x, y, z); yaw = body = way; pitch = 0; pose = 'stand'; me.tall = TALL.stand; high = y
        if (towed.t >= towed.way.long || life.dead) { towed = null; v.set(0, 0, 0); told = '' }
      }
      if (soar && !player.chase) fly(real)
      if (soar) { behind += ((soar.way.into && soar.t > soar.way.long - 1 ? 4.5 : 7.5) - behind) * (1 - Math.exp(-(soar.way.into ? 4 : 6) * real)); homing = 0; shot.on = false }
      else if (wings && S.chase && VIEWS[view] === 'first' && !life.dead && !free) { shot.on = true; homing = 0; behind += (4.4 + air.rush * 1.2 - behind) * (1 - Math.exp(-2.6 * real)) }   // on wings the camera glides out of our head, if one wants that
      else if (shot.on) { behind *= Math.exp(-3.2 * real); if (behind < 0.25 || VIEWS[view] !== 'first') { behind = 0; shot.on = false } }
      else if (behind) {
        if (VIEWS[view] === 'first') homing = Math.min(1, homing + real / 1.5); else behind *= Math.exp(-7 * real)
        if (homing === 1 || behind < 0.3) behind = 0
      }
      const bob = walked / 2.1 * Math.PI
      eyeUp += (EYE[pose] - eyeUp) * Math.min(1, dt * 14)
      head.set(pos.x, pos.y - lift + eyeUp + Math.abs(Math.sin(bob)) * 0.05 * sway, pos.z)
      if (asleep) sleep(dt)
      tilt = Math.max(0, tilt - dt * 3)
      if (life.dead) fallen = Math.min(1, fallen + dt)
      if (wings && S.roll && !life.dead) {   // free flight: the mouse rolls and pulls up, A and D push the nose aside. With thumbs the right one steers, as always, and the stick rolls
        if (!spun.q) { spun.q = new THREE.Quaternion().setFromEuler(euler.set(pitch, yaw, 0)); spun.x = spun.y = spun.vx = spun.vy = spun.side = spun.turn = spun.vturn = 0; if (!S.rolled) { set('rolled', true); say(touch ? 'Left thumb sideways: barrel roll' : 'Mouse left and right: roll. Up and down: loop. A and D: steer. To turn it off: Options, Barrel Roll') } }
        if (dt) {
          const soft = 1 - Math.exp(-13 * dt), on = k => +(!!keys[k] && !screens.kind && !free); spun.vx += spun.x; spun.vy += spun.y; spun.vturn += spun.turn; spun.x = spun.y = spun.turn = 0; const turned = spun.vturn * soft; spun.vturn -= turned; const dx = spun.vx * soft, dy = spun.vy * soft; spun.vx -= dx; spun.vy -= dy   // a hand that stops does not stop the body at once
          spun.side += ((on('left') - on('right')) * 1.1 - spun.side) * (1 - Math.exp(-5 * dt))
          const push = touch && !screens.kind && !free && Math.abs(stick.dx) > 0.3 ? stick.dx - Math.sign(stick.dx) * 0.3 : 0; spun.roll += (-push * 7 - spun.roll) * (1 - Math.exp(-9 * dt))
          const roll = touch ? spun.roll * dt + (push || Math.abs(dy) > 0.002 ? 0 : righting(spun.left, pitch, dt)) : Math.abs(dx) > 1e-4 ? dx * 1.5 : 0
          ;[yaw, pitch, spun.left] = tumble(spun.q, dt, dy, roll, spun.side * dt + turned); lag.x = body = yaw; lag.y = pitch
        }
      } else if (spun.q) { spun.q = null; pitch = Math.max(-1.55, Math.min(1.55, pitch)) } else if (dt) spun.left *= Math.exp(-9 * dt)   // back on the feet the view rights itself
      { const up = (wings || !!soar && pose === 'glide') && !life.dead, y = soar ? soar.way.facing(soar.t, soar.yaw) : yaw; if (soar && dt) t1.copy(pos).sub(flown).divideScalar(dt).clampLength(0, 60); soaring(air, dt, up, soar ? t1 : v, y, soar ? soar.way.slope(soar.t) * 1.4 : pitch, burn > 0, spun.q ? spun.left : undefined); flown.copy(pos); if (up) world.vfx.wake(drawn, dt, air, pos, y) }
      headTurn.setFromEuler(euler.set(pitch, yaw, Math.sin(bob) * 0.003 * sway + Math.sin(tilt * Math.PI) * 0.09 + (spun.q ? 0 : spun.left + (air.in > 0.01 ? air.lean * air.in * 0.2 : 0))))
      if (spun.q) headTurn.copy(spun.q)
      aim.set(0, 0, -1).applyQuaternion(headTurn)
      const going = Math.hypot(v.x, v.z), way = going > 1 ? Math.atan2(-v.x, -v.z) : body, back = Math.cos(way - yaw) < -0.1 ? Math.PI : 0, turnTo = form ? yaw : going > 1 ? way + back : body   // the body follows the feet, then the head; a beast strikes where we look
      body += Math.atan2(Math.sin(turnTo - body), Math.cos(turnTo - body)) * Math.min(1, dt * 9)
      const ahead = Math.atan2(Math.sin(yaw - body), Math.cos(yaw - body))
      if (Math.abs(ahead) > 0.85) body = yaw - Math.sign(ahead) * 0.85

      // the world and what is in it
      if (free) drift(dt)
      film(dt); if (form) hunt()
      slipped = Math.max(0, slipped - dt); kick = Math.max(0, kick - dt * 3.2); if ((quake = Math.max(0, quake - dt * 2.2)) && !player.chase && !free && !filmed) { const q = quake * quake * 0.07; turn.multiply(jolt.setFromEuler(euler.set(q * Math.sin(clock * 71), q * Math.sin(clock * 57 + 2), q * Math.sin(clock * 63 + 4)))) }
      if (player.watch) { eye.copy(player.watch.position); turn.copy(player.watch.quaternion) }
      const flow = stop ? 0 : real
      report(real)
      sky.update(flow, eye); mood(real)
      if (sky.next !== Infinity) sky.next = Infinity   // the weather is the world's
      if (game.awake) {
        sfx.right.x = Math.cos(yaw); sfx.right.z = -Math.sin(yaw)
        nearby(dt)
      } else for (const n of ['stream', 'portal', 'burn', 'furnace']) sfx.loop(n, 0)
      sfx.loop('rain', soar ? 0.3 * Math.min(1, soar.t * 3, (soar.way.long - soar.t) * 4) : flow && sky.rain > 0.05 ? sky.rain * ((world.land.sky[Math.max(0, Math.min(W - 1, Math.floor(pos.x))) + Math.max(0, Math.min(W - 1, Math.floor(pos.z))) * W + Math.min(H - 1, Math.floor(head.y)) * W * W] ?? 15) === 15 ? 0.18 : 0.05) : 0)   // softer under a roof
      crowd.update(flow); ships.update(flow, clock)
      const boat = ride && mobs.list.find(m => m.uid === ride.id)
      if (boat) { boat.pos.copy(pos); boat.to.copy(pos); boat.t = 1; boat.yaw = boat.turned = ride.yaw; boat.walk = ride.beat * Math.PI * 2; boat.stride = ride.stride || 0 }   // ours is where we are, not where the world last saw it
      if (life.dead || screens.kind || asleep || free || ghost || soar) { target = prey = null; mining = false; stage = -1 } else { find(); hands(dt); feel(dt) }
      if (screens.kind) screens.refresh()

      // and how it looks
      const wetEye = cellOf(world, eye)
      world.uniforms.uSunk.value = HEAT[wetEye] >= 0 ? 2 : +wet(world, eye)
      const on = !!target && !prey && breakTime(target.id, null) < Infinity && (ours() || touch) && !bare
      world.outline.visible = on
      world.cracks.visible = on && stage >= 0 && mined > 0
      if (on) {
        const all = boxesAt(world.get, target.x, target.y, target.z), low = [0, 1, 2].map(i => Math.min(...all.map(b => b[i])) / 16), top = [3, 4, 5].map(i => Math.max(...all.map(b => b[i])) / 16)
        world.outline.position.set(target.x + (low[0] + top[0]) / 2, target.y + (low[1] + top[1]) / 2, target.z + (low[2] + top[2]) / 2)
        world.outline.scale.set(top[0] - low[0], top[1] - low[1], top[2] - low[2])
        world.cracks.scale.copy(world.outline.scale)
        world.cracks.position.copy(world.outline.position)
        world.cracks.material.uniforms.uStage.value = TILE.crack0 + Math.max(0, stage)
      }
      cast = Math.max(0, cast - real / 0.95); swing = Math.max(0, swing - real / 0.3)   // to its end, also when a window has stopped the world: or the arm hangs in the air
      const inHand = slots[slot]?.id, tool = ITEMS[inHand]?.tool; let up = shown !== inHand || changed !== slot ? 0 : 0.8 + 0.2 * Math.min(1, since * (tool?.pace || 4)) ** 3
      if (behind || soar) up = 0   // the hand rises when we are back in our head, and sinks before the gate
      else if (gate.ready && Math.abs(pos.x - PORTAL.x - PORTAL.w / 2) < 2.5) up *= Math.max(0, Math.min(1, (Math.abs(pos.z - PORTAL.z - 0.5) - 0.3) / 0.9))   // only at the very last, for our own arms take over inside, see flight.js
      calmly = behind || soar ? 1 : Math.max(0, calmly - dt); const pace = calmly ? 2.5 : 8
      equip += Math.max(-dt * 8, Math.min(dt * pace, up - equip))
      if (equip < 0.05 && !up) { shown = inHand; changed = slot }
      const late = 1 - Math.exp(-dt * 14)
      lag.x += (yaw - lag.x) * late; lag.y += (pitch - lag.y) * late
      zoom += ((soar ? 1 + 0.26 * Math.min(1, soar.speed / 70) : pull ? 1 - 0.16 * Math.min(1, pull) : running && going > 4.5 ? 1.1 : 1) - zoom) * Math.min(1, dt * (soar ? 4 : 9))
      self.fire = life.fire > 0 && !life.dead; self.curse = life.curse; arena.draw(dt, eye); self.low = head.distanceTo(eye) < 0.7; self.yaw = yaw; self.tall = me.tall; world.vfx.update(world.uniforms.uTime.value, dt, mobs.list, drops.arrows, eye, [self, ...crowd.people])
      world.bodies.begin(); world.bodies.least = filmed ? 0.55 : 0
      drawMe(bob); mobs.draw(clock, inSight); drops.draw(clock); crowd.draw(clock); shows.draw(flow); relics(clock, dt); if (!(frames % 12)) boards(signs, eye)
      world.bodies.end()
      tools.axes(debug && !bare, yaw, pitch); tools.draw(pos, solids)
      minimap(pos, yaw, online.others(crowd.people), relics.marks, game.crew)
      bars(); hud(dt); if (touch) { if (!(frames % 6)) tellThumbs(); if ($('sneak').ariaPressed !== String(!!keys.sneak)) $('sneak').ariaPressed = !!keys.sneak }
      const lord = !(frames % 6) && mobs.list.find(m => m.kind.lord && !m.dying && m.said && m.pos.distanceTo(pos) < 40)
      if (!(frames % 6) && ($('boss').hidden = !lord) === false) { const [, name, hp, most, daze] = /(.*) (\d+) \/ (\d+) (\d+)/.exec(lord.said); $('boss').style.setProperty('--daze', daze / 100); $('boss').classList.toggle('dazed', lord.doing === 'dazed'); if (lord.uid !== rival) { rival = lord.uid; card(name, lord.kind.sub) } if ($('boss').ariaLabel !== name) $('boss').firstElementChild.textContent = $('boss').ariaLabel = name; if (most > 9999) $('boss').firstElementChild.textContent = `${name}  ${hp} / ${most}`; $('boss').style.setProperty('--hp', hp / most); $('boss').ariaValueNow = hp; $('boss').ariaValueMax = most }
      if (rival && !lord && !(frames % 6)) { const m = mobs.list.find(m => m.uid === rival); if (m?.dying) { rival = 0; card('Victory', `${m.kind.title} has fallen`) } else if (!m || m.pos.distanceTo(pos) > 60) rival = 0 }
      if (!(frames % 6)) { fighting = lord ? 1 : 0; const foes = near_(); if (touch) $('dodge').hidden = !foes; const show = asks(); if (show) $('rematch').firstElementChild.textContent = show; $('rematch').hidden = !playing() || life.dead || !!free || !!soar || !show && (ghost || !facing(mobs.past(game))) }
      sfx.loop('battle', fighting && !life.dead ? 0.42 : 0)
      frames++
      if ((counted += real) > 0.5) { fps = Math.round(frames / counted); frames = counted = 0; if (debug) debugText() }
      $('free').hidden = !(wanted && !ours() && playing() && performance.now() > until - 1900)
      $('aim').hidden = !(ours() || touch) || !playing() || VIEWS[view] === 'front' || !!free || ghost
      $('aim').style.setProperty('--ready', Math.min(1, since * (ITEMS[slots[slot]?.id]?.tool?.pace || 4)))
      const as = link.me.as || link.where !== 'shared' && link.where !== 'alone' || !!screens.kind || touch && clock - came > 15   // on a small screen it has said so soon
      if ($('guest').hidden !== !!as) $('guest').hidden = !!as
      if (!(frames % 6)) teach()
      $('fire').hidden = !(life.fire > 0) || view > 0 || !!free
    },
  }
  return player
}
