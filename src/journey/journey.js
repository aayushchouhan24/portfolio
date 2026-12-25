// Through the gate and back in one shot: the slide, the white world, the manga world, the ship, the fall to the island. Where two worlds meet, the next one is seen through the opening before we are in it. It has the picture, the keys and the fingers until it ends.
import * as THREE from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js'
import './journey.css'
import projects from './projects.json'
import { lying, point } from '../game/lying.js'
import { BACK } from '../game/menu.js'
import { createDuel } from './duel.js'
import { createFlight } from './flight.js'
import { LONG, SEEN, createArrival, follow } from './arrival.js'
import { createHatch } from './hatch.js'
import { createHero } from './hero.js'
import { lookOf } from '../world/looks.js'
import { createMates } from './mates.js'
import { createManga } from './manga.js'
import { createPaper } from './paper.js'
import { CLIP } from './ink.js'
import { createBlockShip } from './ship.js'
import { createCarry, createStage, smooth, through } from './stage.js'
import { createTones } from './tones.js'
import { createTown } from './town.js'
import { createWhite } from './white.js'
import { tilts } from '../tilt.js'

const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyL: 'guard' }
const LIMBS = { KeyU: 1, KeyI: 2, KeyJ: 3, KeyK: 4, KeyO: 13, KeyN: 24, KeyP: 12 }   // in a fight, see duel.js
const frame = () => new Promise(r => requestAnimationFrame(r))
const SHOWCASE = 'https://projects.aayushchouhan.in', ALLOW = 'autoplay; fullscreen; camera; microphone; xr-spatial-tracking; cross-origin-isolated; gamepad'
// the menu in each world: its name, and what goes on
const WHERE = { flight: ['Between the Worlds', 'Keep Flying'], white: ['The White World', 'Back to the White World'], paper: ['Through the Page', 'Keep Falling'], manga: ['The Drawn World', 'Back to the Streets'] }
// and what one can do there: [with keys, with thumbs, with a pad, what it does]
const HELP = {
  flight: [['W A S D, mouse', 'Drag', 'Left stick', 'Steer'], ['Shift', '', '', 'Faster'], ['Space', '', 'A', 'Roll']],
  white: [['W A S D', 'Left thumb', 'Left stick', 'Run'], ['Mouse', 'Right thumb', 'Right stick', 'Look'], ['Shift', '', 'Press the left stick', 'Faster'], ['Space', 'Jump', 'A', 'Jump, twice for a flip'], ['Click', 'Tap', 'X', 'Hit'], ['G', 'Menu', 'Y', 'Ask for a fight, or practise when nobody is near']],
  paper: [],
  manga: [['W A S D', 'Left thumb', 'Left stick', 'Run'], ['Mouse', 'Right thumb', 'Right stick', 'Look'], ['Shift', '', 'Press the left stick', 'Faster'], ['Space', 'Jump', 'A', 'Jump, twice for higher'], ['Click', 'Tap', 'X', 'Hit'], ['Right click', 'Dash', 'B', 'Dash'], ['E', 'Enter', 'Y', 'Go into a picture, use its screen'], ['Q', 'Leave', 'B', 'Leave a room'], ['G', 'Menu', 'Y', 'Ask for a fight, or practise when nobody is near'], ['M', 'The small map', 'Up', 'Map: see who is here, fly from station to station'], ['Tab', 'All projects', 'Right', 'All projects'], ['B', 'Back to the island', 'Back', 'Call the ship']],
}
const UP = new THREE.Vector3(0, 1, 0), SMALL = 8   // SMALL: how much larger the world in the book is than the book
/** Made once, while the film runs, and kept: going through the gate again starts it anew. island: { view(pose, dt): draws the block world from there and gives its picture, show(pose, dt): the same on the screen, home(): where we stand and look, door(): the way in on foot, back(): we are on our way }. menu(go, trip): the menu of the game, see menu.js. onEnd: we stand there. */
export async function createJourney({ renderer, canvas, sfx, touch, options, island, who, send, menu: createMenu, onEnd }) {
  const tone = createTones(sfx), few = touch, keys = {}, once = {}, root = make('div', { id: 'trip', className: touch ? 'touch dark' : 'dark' }), hint = make('p', { className: 'hint', hidden: true })
  hint.setAttribute('role', 'status')
  let been = false
  try { been = !!localStorage.trip } catch {}   // no storage: like the first time
  const mates = createMates(), stage = createStage(renderer)
  await stage.prepare()
  const flight = await createFlight(renderer, few, stage, frame)
  await frame()
  const white = await createWhite(renderer, few, stage, projects, frame); await frame()
  const paper = createPaper(stage, few, white.pages); await frame()
  const manga = await createManga(projects, few, tone, stage, mates, frame); await frame()
  // the slide and the white world sound like the block world we come from; what is drawn sounds like pencil and paper
  const portal = v => sfx.loop('portal', v, 'you')
  const FLOOR = { land() { sfx.mine('boom', 0.7); sfx.mine('grass.step', 0.9) }, step() { sfx.mine('grass.step', 0.2) }, wind() { portal(0.45) }, off() { sfx.mine('swing', 0.7) }, swing() { sfx.mine('swing', 0.5) }, hit() { sfx.mine('hit', 0.9) }, hurt() { sfx.mine('hurt', 0.9) } }
  white.sound = what => FLOOR[what] ? FLOOR[what]() : tone(what, 0.7)
  white.aimed = (pos, way) => mates.before(pos, way, 3.2)
  white.punch = () => { const o = mates.before(white.hero.group.position, white.me.turn, 3.2); if (o) { o.sore = 0.3; white.landed(o.pos); send(['blow', o.id]) } }
  manga.punch = o => send(['blow', o.id])
  white.tell = text => { news = text; until = performance.now() + 4500 }
  paper.sound = () => tone('goo', 0.9)
  let part = 'gate', t = 0, time = 0, held = false, room = null, css = null, web = null, told = '', on = null
  const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, turn = { id: null, x: 0, y: 0, far: 0, dx: 0, dy: 0 }

  // ---- what lies over the picture
  const PADS = { Tab: 'Right', B: 'View', E: 'Y', Q: 'B', Esc: 'Start' }, padded = () => document.body.classList.contains('pad')
  const key = (k, text, does, cls = '') => { const b = make('button', { type: 'button', className: cls, onclick: e => { e.stopPropagation(); does() } }, text); if (k) { const it = make('kbd', { textContent: k }); it.dataset.pad = PADS[k]; b.append(it) } return b }
  const live = make('div', { className: 'live' }), bar = make('div', { className: 'bar', hidden: true }), top = make('div', { className: 'top', hidden: true }, key('Esc', 'Menu', () => go('pause')), key('Tab', 'All projects', () => openList()), key('B', 'Back to the island', () => home())), list = make('div', { className: 'list', hidden: true })
  const pads = make('div', { className: 'pads', hidden: true }, ...[['Dash', 'dash'], ['Jump', 'jump'], ['Enter', 'enter'], ['Hit', 'hit']].map(([text, k]) => { const b = make('button', { type: 'button', textContent: text, name: k, onpointerdown: e => { e.preventDefault(); if (k === 'enter') enter(); else once[k] = true } }); return b }))
  /** Only the buttons that do something here. */
  const fit = (...some) => { for (const b of pads.children) if (b.hidden === some.includes(b.name)) b.hidden = !b.hidden }
  const esc = make('div', { className: 'esc', hidden: true, tabIndex: -1, role: 'dialog', ariaLabel: 'Menu' })
  const cross = make('i', { className: 'cross', hidden: true })
  const town = createTown({ manga, mates, make, open: () => go('town'), fly(i) { go(); send(['soar', i]) } })   // whether we may is for the world to say
  root.append(cross, live, hint, town.mini, top, pads, bar, list, esc)
  const duel = white.duel = manga.duel = createDuel({ root, white, manga, mates, make, touch, send, tone, stick, act: { jump() { once.jump = true }, guard(held) { keys.guard = held } }, who, paused: () => !esc.hidden })
  let news = '', until = 0
  const say = text => { if (performance.now() < until) text = news; if (text === told) return; told = text; hint.hidden = !text; hint.textContent = text }
  // browsers refuse the mouse for a while after Esc: we keep asking, as in play.js
  let asking = 0, pressed = false
  const ask = () => { if (held || !open() || performance.now() > asking) return; if (!pressed) canvas.requestPointerLock()?.catch?.(() => {}); setTimeout(ask, pressed ? 50 : 300) }
  const grab = () => { if (touch || padded()) return; asking = performance.now() + 2500; ask() }, let_go = () => { if (document.pointerLockElement === canvas) document.exitPointerLock() }

  // ---- the menu, in the look of the world we are in
  let shown = '', shownIn = '', shownAt = 0
  const go = what => {
    if (!what) { esc.hidden = true; esc.replaceChildren(); grab(); return }
    if (!WHERE[part] || part === 'manga' && manga.busy || what === 'town' && (part !== 'manga' || duel.on || manga.using)) return
    shown = what; shownIn = part; shownAt = performance.now(); for (const k in keys) keys[k] = false
    esc.className = `esc in-${part}`; esc.replaceChildren(what === 'town' ? town.page(() => go()) : pageOf(what)); esc.hidden = false; esc.focus({ preventScroll: true }); let_go()
  }
  const pageOf = createMenu(go, {
    title: () => WHERE[part][0], keys: () => { const by = padded() ? 2 : touch ? 1 : 0; return [...HELP[part].filter(r => r[by]).map(r => [r[by], r[3]]), [['Esc', 'Menu', 'Start'][by], 'This menu']] },
    first: button => [button(WHERE[part][1], () => go(), true),
      ...duel.on ? [button('Fighting Moves', () => { go(); duel.moves(true) }), button('Give Up the Fight', () => { go(); duel.quit(true) })] : part === 'white' || part === 'manga' && !manga.inside && !manga.using ? [button('Practise Fighting', () => { go(); duel.practise() }, true)] : [],
      ...part === 'manga' && !duel.on ? [button('Map', () => go('town')), button('All Projects', () => { esc.hidden = true; openList() })] : [],
      button('Back to the Island', () => { go(); homeward = true; if (duel.on) duel.quit(true) }, true)],
  })
  // ---- home from the white world: the gate of the island opens before us, and we walk through it
  let homeward = false, exit = null
  const hatch = createHatch(stage), AHEAD = 6.5; white.scene.add(hatch.group)
  /** Somebody wants to go home: as soon as they can. Between two worlds they come to the next one first. */
  function goHome() {
    if (duel.on) return
    if (part === 'flight') skip()
    else if (part === 'manga' && !manga.busy && swoop <= 0) { homeward = false; home() }
    else if (part === 'white' && white.part === 'walk' && !exit && swoop <= 0 && !white.me.air) {
      homeward = false
      const { at, way, far, stop } = island.door(), { pos, yaw } = white.me, long = AHEAD + far + 1, near = Math.min(7, Math.hypot(pos.x, pos.z) * 0.98), dir = new THREE.Vector3()
      // straight on, unless the book or the end of the world is in the way
      let turn = Math.atan2(-pos.x, -pos.z)
      for (let i = 0; i < 16; i++) {
        const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4, x = -Math.sin(a), z = -Math.cos(a), k = Math.max(0, Math.min(long, -(pos.x * x + pos.z * z)))
        if (Math.hypot(pos.x + x * k, pos.z + z * k) >= near && Math.hypot(pos.x + x * long, pos.z + z * long) < 58) { turn = a; break }
      }
      dir.set(-Math.sin(turn), 0, -Math.cos(turn)); const from = pos.clone().setY(0), door = from.clone().addScaledVector(dir, AHEAD), to = new THREE.Vector3(...stop.at)
      exit = { from, at: door, way: dir, up: UP, turn, far, stop, to, off: to.clone().sub(at).addScaledVector(way, -far), t: 0, wait: 0, open: 0, gone: 0, out: false, stood: false }
      exit.step = through(exit, { at, way, up: UP }); white.leaving = true
      hatch.group.position.copy(door); hatch.group.rotation.y = turn; fallen.group.visible = saucer.group.visible = dent.visible = false; fallen.u.uGone.value = 0; island.group.add(cast); top.hidden = true; sfx.mine('portal', 0.5)
    }
  }
  /** Our steps are ours, only the way is set. */
  function walkOut(dt) {
    const e = exit, { me } = white, askew = Math.abs(Math.atan2(Math.sin(e.turn - me.yaw), Math.cos(e.turn - me.yaw))); e.wait += dt; if (askew < 0.03 || e.wait > 2) e.t += dt   // first we turn to where it will be
    e.open = Math.min(1, e.t / 1.3); hatch.set(e.open, time); portal(0.45 * e.open * (part === 'out' ? 0.4 : 1))
    const k = 1 - Math.exp(-4 * dt), late = Math.atan2(Math.sin(e.turn - me.yaw), Math.cos(e.turn - me.yaw)); me.yaw += late * k; me.pitch += (-0.04 - me.pitch) * k
    v.copy(me.pos).sub(e.from); e.gone = v.x * e.way.x + v.z * e.way.z
    white.close = smooth(e.gone, AHEAD, AHEAD + e.far)   // the lens keeps up, however few steps there are
    if (e.t > 1.1) { me.pos.x -= (v.x - e.way.x * e.gone) * k; me.pos.z -= (v.z - e.way.z * e.gone) * k }
    const left = AHEAD + e.far - e.gone; if (left < 0.5) e.stood = true
    return { x: 0, y: e.t > 1.2 && !e.stood ? -1 : 0, dx: 0, dy: 0 }
  }
  /** What of us is through the gate is on the island. From the first step on we are there for everybody. */
  function emerge() {
    const e = exit, through = e.gone - AHEAD, g = fallen.group; g.visible = through > -1.2
    fallen.copy(white.hero, e.step); g.visible = through > -1.2; g.position.addScaledVector(e.off, smooth(through, 0, e.far)); fallen.u.uFlat.value.setRGB(...island.light(Math.floor(g.position.x), Math.floor(g.position.y + 1), Math.floor(g.position.z)))
    if (through < 0) return
    if (!e.out) { e.out = true; tell(0, null); island.back(e.stop); sfx.mine('portal', 0.4) }
    island.fall(e.stood && part === 'out' && e.rest > 0.3 ? e.to : g.position)
  }
  /** How far off the opening is, by its nearest corner. */
  const depth = (camera, { at, way }) => { let d = 99; w0.set(0, 0, -1).applyQuaternion(camera.quaternion); for (const x of [-1, 1]) for (const y of [0, hatch.HIGH]) d = Math.min(d, v.copy(at).sub(camera.position).add(w.set(-way.z * x * hatch.WIDE / 2, y, way.x * x * hatch.WIDE / 2)).dot(w0)); return Math.max(0.05, d) }

  // ---- the showcase itself, as it is
  list.append(make('header', {}, make('span', { textContent: 'All projects' }), key('Esc', 'Back to the street', () => shut())))
  const openList = () => { if (part !== 'manga' || manga.busy || duel.on) return
    if (manga.using) use(false)
    if (list.childElementCount < 2) {
      const f = make('iframe', { src: `${SHOWCASE}/`, title: 'All projects of Aayush Chouhan', allow: ALLOW })
      addEventListener('message', e => { if (e.source === f.contentWindow && e.origin === SHOWCASE && e.data === 'shut') shut() })   // Escape was pressed in there
      list.append(f)
    }
    list.hidden = false; let_go(); list.lastChild.focus() }
  const shut = () => { list.hidden = true; grab() }

  // ---- the page of a project, alive on the screen of its room
  const page = p => { const f = make('iframe', { src: p.page, title: p.title, allow: ALLOW }); f.onload = () => setTimeout(() => f.classList.add('on'), 700); return f }
  function lit(p) {   // only when asked for: a whole site that starts takes the picture's time
    css ??= new CSS3DRenderer()
    const f = page(p); f.style.width = '1280px'; f.style.height = '720px'
    web = new CSS3DObject(f); web.element.style.pointerEvents = ''; web.scale.setScalar(manga.SCREEN.w / 1280); web.position.set(0, manga.SCREEN.y, -manga.ROOM.z + 0.2)
    web.world = new THREE.Scene().add(web); live.append(css.domElement)
  }
  const dim = () => { live.replaceChildren(); live.className = 'live'; web?.element.remove(); web = null; css = null }
  function use(on) { if (!room?.p.page) return
    if (!on) dim(); else if (touch) live.append(page(room.p)); else lit(room.p)
    manga.using = on; live.classList.toggle('use', on); if (on) let_go(); else grab(); dressBar() }
  function dressBar() {
    top.hidden = manga.using; bar.hidden = !room; if (!room) return
    const { p } = room, out = []
    if (manga.using) out.push(key('', 'Back to the room', () => use(false), 'red'))
    else { out.push(make('h2', { textContent: p.title })); if (p.page) out.push(key('E', 'Use the screen', () => use(true), 'red')) }
    if (p.open) out.push(make('a', { className: 'key', href: p.open, target: '_blank', rel: 'noopener', textContent: 'Open it' }))
    if (p.code) out.push(make('a', { className: 'key', href: p.code, target: '_blank', rel: 'noopener', textContent: 'Code' }))
    if (!manga.using) out.push(key('Q', 'Leave', () => manga.leave()))
    bar.replaceChildren(...out)
  }
  const enter = () => { if (part !== 'manga' || duel.on) return; if (manga.inside) { if (!manga.using) use(true) } else manga.enter() }

  /** The ship takes us back. */
  const home = () => { if (part !== 'manga' || manga.busy || duel.on) return; if (manga.using) use(false); top.hidden = pads.hidden = true; manga.depart() }

  // ---- keys, mouse, fingers
  const open = () => list.hidden && !manga.using && esc.hidden
  function listen() {
  on = new AbortController()
  const at = (el, what, f, more = {}) => el.addEventListener(what, f, { signal: on.signal, ...more })
  at(window, 'keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey && !/^Control/.test(e.code)) return
    if (e.code === 'Escape') pressed = true
    if (!esc.hidden) { if ((e.code === 'Escape' || e.code === 'KeyM' && shown === 'town') && !e.repeat && performance.now() - shownAt > 200) { go(BACK[shown]); e.preventDefault() } return }
    if (!list.hidden) { if (e.code === 'Escape' || e.code === 'Tab' && e.target === document.body) { shut(); e.preventDefault() } return }
    if (e.target !== document.body && e.target !== canvas && /^(Space|Enter|Tab)$/.test(e.code)) return   // a button has it
    if (KEYS[e.code]) keys[KEYS[e.code]] = true
    else if (e.repeat) return
    else if (duel.on && LIMBS[e.code]) duel.press(LIMBS[e.code])
    else if (e.code === 'Space') once.jump = true
    else if (e.code === 'ControlLeft' || e.code === 'KeyC' || e.code === 'KeyK') once.dash = true
    else if (e.code === 'KeyJ' || e.code === 'KeyF') once.hit = true
    else if (e.code === 'KeyE' || e.code === 'Enter') { if (part === 'flight') skip(); else enter() }
    else if (duel.on && e.code === 'KeyH') duel.moves()
    else if (e.code === 'KeyG' && (part === 'white' || part === 'manga')) duel.dare()
    else if (e.code === 'KeyQ' && duel.on) duel.quit()
    else if (e.code === 'KeyQ' && manga.inside && !manga.using) manga.leave()
    else if (e.code === 'Escape') { if (manga.using) use(false); else go('pause') }
    else if (e.code === 'Tab' && part === 'manga') openList()
    else if (e.code === 'KeyM' && part === 'manga') go('town')
    else if (e.code === 'KeyB' && part === 'manga') home()
    else return
    e.preventDefault()
  })
  at(window, 'pad', e => {   // a controller, see pad.js
    if (!open()) return
    e.preventDefault()
    const { x, y, rx, ry, dt, run, is, keys: send } = e.detail
    if (stick.id === null) { stick.dx = duel.on && (is.left || is.right) ? (is.right ? 1 : 0) - (is.left ? 1 : 0) : x; stick.dy = duel.on && (is.up || is.down) ? (is.down ? 1 : 0) - (is.up ? 1 : 0) : y; keys.run = run }
    turn.dx += rx * Math.hypot(rx, ry) * 3.4 * dt; turn.dy += ry * Math.hypot(rx, ry) * 2.6 * dt
    send(duel.on ? { X: 'KeyU', Y: 'KeyI', A: 'KeyJ', B: 'KeyK', RB: 'KeyO', LB: 'KeyN', RT: 'KeyP', LT: 'KeyL', RS: 'KeyQ', start: 'Escape', back: 'KeyH' } : { A: 'Space', X: 'KeyJ', RT: 'KeyJ', LT: 'KeyC', B: manga.inside ? 'KeyQ' : 'KeyC', Y: duel.near ? 'KeyG' : 'KeyE', start: 'Escape', right: 'Tab', up: 'KeyM', back: 'KeyB', left: 'KeyV' })
  })
  at(window, 'keyup', e => { if (e.code === 'Escape') pressed = false; if (KEYS[e.code]) keys[KEYS[e.code]] = false })
  at(window, 'blur', () => { for (const k in keys) keys[k] = false })
  at(document, 'pointerlockchange', () => { const had = held; held = document.pointerLockElement === canvas; if (held) asking = 0; else if (had && open()) go('pause') })
  at(window, 'mousemove', e => { if (held && open()) { turn.dx += e.movementX * 0.0022; turn.dy += e.movementY * 0.0022 } })
  on.signal.addEventListener('abort', tilts((yaw, pitch) => { if (touch && options.gyro && open()) { turn.dx -= yaw * options.tilt / Math.max(5, options.speed); turn.dy -= pitch * options.tilt / Math.max(5, options.speed) * (options.invert ? -1 : 1) } }))   // one to one: what the options do to a finger is taken out again
  at(window, 'mousedown', e => { if (touch || e.target !== canvas && !live.contains(e.target) || !open()) return; if (!held) return grab(); if (e.button === 0) once.hit = true; if (e.button === 2) once.dash = true })
  at(canvas, 'pointerdown', e => {
    if (e.pointerType === 'mouse' || !open()) return
    const [x, y] = point(e.clientX, e.clientY)
    if (x < (lying() ? innerHeight : innerWidth) * 0.42 && stick.id === null) Object.assign(stick, { id: e.pointerId, x, y }); else if (turn.id === null) Object.assign(turn, { id: e.pointerId, x, y, far: 0 })
  })
  at(window, 'pointermove', e => {
    if (e.pointerId !== stick.id && e.pointerId !== turn.id) return
    const [x, y] = point(e.clientX, e.clientY)
    if (e.pointerId === stick.id) { const dx = (x - stick.x) / 46, dy = (y - stick.y) / 46, k = Math.max(1, Math.hypot(dx, dy)); stick.dx = dx / k; stick.dy = dy / k; stick.far = k; if (duel.on) { stick.x = x - stick.dx * 46; stick.y = y - stick.dy * 46 } } else { turn.dx += (x - turn.x) * 0.006; turn.dy += (y - turn.y) * 0.006; turn.far += Math.hypot(x - turn.x, y - turn.y); turn.x = x; turn.y = y }
  })
  for (const what of ['pointerup', 'pointercancel']) at(window, what, e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0 } if (e.pointerId === turn.id) { if (turn.far < 10 && what === 'pointerup' && !duel.on) once.hit = true; turn.id = null } })
  }
  const skip = () => { if ((been || homeward) && flight.s > 20 && flight.s < flight.LONG - 90) flight.s = flight.LONG - 90 }
  const w0 = new THREE.Vector3(); let swoop = 0, coming = null   // seconds until the camera is down with us, and its flight, see arrival.js
  const input = () => {
    if (swoop > 0) { turn.dx = turn.dy = 0; for (const j in once) once[j] = false; return { x: 0, y: 0, dx: 0, dy: 0 } }
    const k = Math.max(0.05, options.speed / 100), i = { x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + stick.dx, y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + stick.dy, run: keys.run || stick.id !== null && (duel.on ? Math.abs(stick.dx) > 0.9 : stick.far > 1.5), guard: keys.guard, dx: turn.dx * k, dy: turn.dy * k * (options.invert ? -1 : 1), ...once }
    turn.dx = turn.dy = 0; for (const j in once) once[j] = false
    return open() ? i : { x: 0, y: 0, dx: 0, dy: 0 }
  }

  /** A world goes on, w: white or manga. As long as we are still on our way to ourselves the drone has the camera. */
  function approach(w, dt, i) {
    const { camera } = w; if (coming) camera.fov = coming.fov
    w.update(dt, i); if (!coming) return
    coming.fov = camera.fov; root.classList.toggle('coming', swoop > 0)
    if (swoop > 0) follow(coming.path, LONG - swoop, camera); else { coming = null; tone.loop('wind', 0) }
    w.lens = coming && camera.position
  }

  /** The others hear where we are, and we hear of them. where: 0 between the worlds, 1 white, 2 paper; state: see white.js and manga.js. */
  let sent = '', since = 0, does = 0, still = 0
  function tell(where, state, dt = 1) {
    const [room, ...rest] = state || [0, 0, 0, 0, 0, 0], place = state ? where * 1000 + room : 0
    if ((since += dt) < (duel.on ? rest[4] === does ? 0.05 : 0.02 : 0.1) && place === mates.place) return
    does = rest[4]; const past = since
    mates.place = place; since = 0; mates.me = state ? new THREE.Vector3(...rest) : null
    if (coming) return   // the first word from here says that we have the controls: until then, and a little longer, nobody can strike us
    const row = ['trip', state ? where : 0, room, ...rest.map(v => Math.round(v * 100) / 100)], text = row.join()
    if (text !== sent || (still += past) > 2) { sent = text; still = 0; send(row) }   // now and then again: the world may have missed it
  }
  /** We are home. All of it stays as it was made, for the next time. */
  function end() {
    if (manga.using) use(false)
    duel.stop(); dim(); on?.abort(); tone.quiet(); portal(0); sfx.hush(false); sfx.loop('rain', 0)
    island.group.remove(cast); renderer.setRenderTarget(null); document.body.classList.remove('trip'); root.remove(); island.me(false); onEnd()
    part = 'gate'; swoop = 0; coming = null; exit = null; homeward = false; hatch.set(0, 0); came = there = false; step = sky = fall = room = null; for (const k in keys) keys[k] = false
    root.className = touch ? 'touch dark' : 'dark'; town.reset(); top.hidden = pads.hidden = bar.hidden = list.hidden = esc.hidden = true; say(''); live.style.opacity = 0; fallen.u.uGone.value = 0
    tell(0, null); flight.reset(); white.reset(); paper.reset(); manga.reset()
  }

  const lens = camera => {
    camera.aspect = innerWidth / innerHeight
    if (camera.aspect < 1) camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (lying() ? 1 / camera.aspect : Math.min(1.3, 1 / camera.aspect))))
    if (lying()) camera.rotateZ(Math.PI / 2)
    camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  }
  /** Draws a world; behind: onto the glass of the one drawn after it. */
  const draw = (scene, camera, look, behind) => { const { fov } = camera, q = turned.copy(camera.quaternion); lens(camera); stage.draw(scene, camera, time, look, behind); if (!behind && web && room && manga.camIn) { const w = innerWidth, h = innerHeight; if (css.w !== w || css.h !== h) { css.setSize(w, h); css.w = w; css.h = h } css.render(web.world, camera) } camera.fov = fov; camera.quaternion.copy(q); camera.updateMatrixWorld() }
  const turned = new THREE.Quaternion(), pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 70 }, v = new THREE.Vector3(), w = new THREE.Vector3(), NONE = { x: 0, y: 0, dx: 0, dy: 0 }
  const down = through(flight.end, white.DOOR), START = { at: new THREE.Vector3(), way: new THREE.Vector3(0, 0, -1), up: UP }
  const past = (camera, o, near = 0.12) => w.copy(o.at).sub(camera.position).dot(o.way) < near
  let step = null, sky = null, fall = null, came = false, there = false, looks = 0
  const put = (camera, p) => { camera.position.copy(p.position); camera.quaternion.copy(p.quaternion); camera.fov = p.fov }

  // the island's end of it: the ship as it is there, and we, a block figure again
  const cast = new THREE.Group(), saucer = createBlockShip(), fallen = createHero(), F = new THREE.Vector3(), A = new THREE.Vector3(), C = new THREE.Vector3(), LEVEL = new THREE.Quaternion(), Y = new THREE.Vector3()
  cast.add(saucer.group, fallen.group); saucer.group.visible = true; fallen.u.uReal.value = 0; fallen.group.rotation.y = Math.PI
  // where we hit the ground: cracks in steps of a sixteenth of a block, and a ring of dust that runs out
  const hitU = { uT: { value: -1 }, uLit: saucer.lit }, dent = new THREE.Mesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: hitU, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT; uniform vec3 uLit; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main() { vec2 p = (floor(vP * 16.0) + 0.5) / 16.0; float r = length(p), a = atan(p.y, p.x), k = (a + (n(p * 1.6) - 0.5) * 1.1 / max(r, 0.5)) * 1.75, line = abs(fract(k) - 0.5) * r / 1.75, reach = 1.4 + 3.4 * h(vec2(floor(k), 3.0));
        float crack = step(line, 0.075 * max(0.0, 1.0 - r / reach) + 0.012) * step(r, reach * min(1.0, uT * 9.0)) + step(abs(r - 1.05 - 0.5 * (n(p * 3.0) - 0.5)), 0.04) * step(0.45, n(p * 2.0 + 9.0)), out_ = uT * 11.0 * exp(-uT * 1.5), ring = smoothstep(0.9, 0.0, abs(r - out_)) * max(0.0, 1.0 - uT * 1.8) * step(0.35, h(p * 16.0));
        float fade = smoothstep(2.6, 1.7, uT); gl_FragColor = vec4(mix(vec3(0.01, 0.005, 0.02), vec3(0.75, 0.68, 0.85) * uLit, step(crack, 0.5)), max(min(crack, 1.0) * 0.85, ring * 0.75) * fade); }` })); dent.visible = false; cast.add(dent)
  /** Where the crack is in the sky of the island: behind the gate and high, the village and the whole island before us. */
  function arrange({ at: to, yaw }) {
    F.copy(to); w.set(-Math.sin(yaw), 0, -Math.cos(yaw))   // the way we will look when we stand there
    const at = F.clone().addScaledVector(w, -150).add(v.set(w.z * 22, 64, -w.x * 22)), way = F.clone().addScaledVector(w, -34).setY(F.y + 34).sub(at).normalize()
    sky = { to: to.clone(), at, way, up: UP, yaw, ahead: w.clone(), side: new THREE.Vector3(-w.z, 0, w.x) }; fallen.group.visible = dent.visible = false; fallen.group.rotation.y = Math.atan2(-w.x, -w.z); dent.position.copy(F).y += 0.03; island.group.add(cast)
  }
  const HOVER = 23, JUMP = 2.7, HIT = JUMP + 1.3, RISE = HIT + 1.05, IN = RISE + 0.55, DONE = IN + 1.15
  const SPREAD = { legL: [0.5, 0.14, 0, 0.9, -0.3], legR: [-0.25, 0.14, 0, 0.7, -0.5], armL: [0.4, 1.35, 0, 0.3], armR: [0.4, 1.35, 0, 0.3], spine: [0.05, 0, 0], head: [0.3, 0, 0] }, SURF = { hips: [0, -3.4, 0], legL: [0.75, 0.3, 0, 1.0, 0.25], legR: [-0.1, 0.3, 0, 0.85, 0.35], armL: [0.5, 1.15, 0, 0.5], armR: [-0.35, 1.0, 0, 0.45], spine: [0.4, 0.2, 0], head: [-0.2, -0.15, 0] }, CROUCH = { hips: [0, -5, 0], legL: [1.0, 0.12, 0, 1.6, 0.4], legR: [0.7, 0.12, 0, 1.5, 0.4], armL: [-1.1, 0.35, 0, 0.3], armR: [-1.1, 0.35, 0, 0.3], spine: [0.7, 0, 0], head: [-0.4, 0, 0] }, DIVE = { legR: [0.7, 0.16, 0, 1.5, -0.4], legL: [0.95, 0.2, 0, 1.2, 0], spine: [0.2, 0, 0], head: [0.25, 0, 0], armR: [2.7, 0.3, 0, 0.5], armL: [-0.7, 1, 0, 0.3] }, KNEE = { legR: [-0.32, 0.12, 0, 1.72, -0.5], legL: [1.5, 0.3, 0, 1.75, 0.16], spine: [0.78, 0.22, 0], head: [0.2, -0.1, 0], armR: [1.05, 0.12, 0, 0.12], armL: [-1.05, 0.62, 0, 0.25] }, STAND = { armL: [0.05, 0.1, 0, 0.2], armR: [0.02, 0.1, 0, 0.2] }
  /** We stand on the rim of the ship, on its right, and look ahead. */
  function ride(s, dt, pose = SURF) { const g = fallen.group; g.visible = true; s.updateMatrixWorld(); g.position.set(6.4, 3, -1.5).applyQuaternion(s.quaternion).add(s.position); g.quaternion.copy(s.quaternion); fallen.body.rotation.set(0, 0, 0); island.fall(g.position, s); fallen.pose(pose, 10, dt); fallen.u.uFlat.value.copy(saucer.lit.value) }
  /** After the ship over the island; before the gate it stops and we jump off its rim. The camera stays behind us all the way: down, on the knee, up again, and forward into our own head, as at the end of the film. */
  function drop(dt) {
    const f = fall, T = f.t += dt, goal = island.home(sky.to), s = saucer.group, g = fallen.group, on = sky.ahead, side = sky.side, k = Math.min(1, T / (JUMP - 0.35)), e = 1 - (1 - k) ** 2.2, m = 1 - e, off = Math.max(0, T - JUMP)
    F.copy(goal.head); F.y -= 1.62; saucer.tick(T)
    // the ship stops so that we stand before the gate, only higher
    const over = Y.copy(F).addScaledVector(on, -9).setY(F.y + HOVER).addScaledVector(side, -6.4); A.copy(sky.way).multiplyScalar(70).add(f.from); C.copy(over).addScaledVector(on, -26).y += 9
    s.position.set(0, 0, 0).addScaledVector(f.from, m * m * m).addScaledVector(A, 3 * m * m * e).addScaledVector(C, 3 * m * e * e).addScaledVector(over, e * e * e).addScaledVector(on, 6 * off * off).y += Math.sin(T * 3) * 0.15 * k + 12 * off * off; s.position.addScaledVector(side, -26 * off * off)
    s.quaternion.copy(f.turn).slerp(LEVEL.setFromAxisAngle(UP, sky.yaw), smooth(k, 0.05, 0.6)); s.rotateOnWorldAxis(v.set(on.z, 0, -on.x), -0.42 * Math.sin(k * Math.PI) + 0.3 * smooth(off, 0, 0.5)); s.visible = off < 3
    // we
    const lit = island.light(Math.floor(F.x), Math.floor(F.y + 1), Math.floor(F.z)), q = Math.min(1, Math.max(0, T - JUMP) / (HIT - JUMP)), hit = T >= HIT, up = T > RISE - 0.35, us = v
    saucer.lit.value.setRGB(...lit); fallen.u.uFlat.value.setRGB(...lit)
    if (T < JUMP) { ride(s, dt, T > JUMP - 0.4 ? CROUCH : SURF); us.copy(g.position); (f.off ||= new THREE.Vector3()).copy(us) } else {
      if (!f.jumped) { f.jumped = true; sfx('swing', 0.8) }
      us.copy(f.off).lerp(F, 1 - (1 - q) ** 1.3); us.y = F.y + (f.off.y - F.y) * (1 - q ** 1.9) + 9 * q * (1 - q) ** 2; g.position.copy(us); g.quaternion.slerp(LEVEL.setFromAxisAngle(UP, sky.yaw), 1 - Math.exp(-6 * dt))
      fallen.body.rotation.set(hit ? 0 : -6.283 * smooth(q, 0.18, 0.66), 0, 0); fallen.pose(!hit ? q > 0.62 ? DIVE : SPREAD : up ? STAND : KNEE, !hit ? 11 : up ? 5 : 36, dt); if (hit) fallen.ground(1)
    }
    if (T >= JUMP) island.fall(hit ? F : us, s.visible ? s : null)   // it is we who fall: the island has us where this body is
    if (hit && !f.hit) { f.hit = true; f.shake = 1; dent.visible = true; dent.position.copy(F).y += 0.03; sfx('boom', 0.8); sfx('grass.step', 1); island.burst(F) }
    hitU.uT.value = T - HIT; f.shake = Math.max(0, (f.shake || 0) - dt * 1.6)
    // the camera
    const c = f.camera, near = 1 - smooth(us.y - F.y, 4, HOVER - 5), take = smooth(T, 1.1, JUMP - 0.1), down = smooth(T, JUMP, JUMP + 0.6), home = smooth(T, IN, DONE - 0.05), settle = smooth(T, HIT + 0.1, IN)
    A.copy(s.position).addScaledVector(sky.way, -f.back * (1 - 0.2 * k)).y += 3
    C.copy(us).addScaledVector(on, -10.5).y += 4.6; C.addScaledVector(side, 1.6); A.lerp(C, take)
    C.copy(us).addScaledVector(on, -(14 - 10.9 * near - 0.1 * settle)).y += 3.6 - 0.3 * near - 1.1 * settle; C.addScaledVector(side, 6.5 * Math.sin(Math.PI * Math.min(1, q * 1.25))); A.lerp(C, down)
    c.position.copy(A)
    C.copy(s.position).addScaledVector(sky.way, 9).lerp(Y.addScaledVector(on, 9).setY(F.y + HOVER - 8), take); w.copy(us).addScaledVector(on, 5 - 3.6 * near + 5 * settle).y += 0.6 + 0.7 * settle; C.lerp(w, down)
    c.up.set(0, 1, 0); c.lookAt(C); c.fov = goal.fov + 10 * (1 - near) * (1 - settle)
    if (home) { c.position.lerp(goal.position, home); c.quaternion.slerp(goal.quaternion, smooth(home, 0, 0.8)); c.fov += (goal.fov - c.fov) * home }
    f.carry.apply(c, dt); if (f.shake) c.position.add(v.set(Math.sin(T * 61), Math.sin(T * 73 + 1), Math.sin(T * 57 + 2)).multiplyScalar(f.shake ** 2 * 0.14))
    const gap = c.position.distanceTo(goal.head); if (goal.third) { const gone = smooth(T, IN, DONE - 0.3); island.me(gone > 0); fallen.u.uGone.value = gone; g.visible = gone < 1 }   // seen from behind we stay so: the figure of the island takes our place
    fallen.joints.head.scale.setScalar(Math.max(0.001, smooth(gap, 0.5, 1))); if (gap < 0.45) g.visible = false
    pose.position.copy(c.position); pose.quaternion.copy(c.quaternion); pose.fov = c.fov
    sfx.loop('rain', T < HIT ? 0.4 * smooth(T, 0, 0.5) * (1 - smooth(T, HIT - 0.3, HIT)) : 0)   // the air going by
    return T >= DONE
  }
  /** We look like our name says. */
  function dress() { const l = lookOf(who()); for (const h of [flight.hero, white.hero, fallen]) h.wear(l); paper.wear(l); manga.wear(l) }
  dress()
  // everything is drawn once now, unseen and a little at a time, or each world would stop us for a moment when it comes
  renderer.shadowMap.enabled = true   // the island throws its own, see shine.js
  await stage.warm(flight.scene, flight.camera, frame); hatch.set(1, 0); await stage.warm(white.scene, white.camera, frame); hatch.set(0, 0); await frame(); white.portrait(0); white.reset()
  await stage.warm(paper.scene, paper.camera, frame); await manga.warm(frame); await stage.warm(cast, manga.camera, frame); fallen.group.visible = dent.visible = false
  return {
    get part() { return part }, manga, white, paper, flight, stage, end, home, mates, duel,
    beyond: stage.beyond.texture,
    /** What is seen through the gate. from: { position, quaternion, fov }, as if the gate stood at the origin and we went toward -z. */
    peek(from, dt) { time += dt; if (flight.led) flight.update(dt, NONE); else flight.wait(dt); put(flight.camera, from); draw(flight.scene, flight.camera, flight.look, true) },
    /** Seen from behind we go in first, and the camera comes after us. at: our head, counted like from. */
    lead(at, speed) { flight.lead(at, speed) },
    /** The world is a new one to us, or we are new to it: it has to hear at once where we are. */
    again() { sent = ''; since = 9 },
    /** Another visitor hit us. hard: that was the last we could take. */
    struck(id, hard) { const m = mates.list.find(m => m.id === id); if (m) (part === 'white' ? white : manga).struck(m.pos, hard) },
    /** The world lets us fly to another station. */
    soar(i) { if (part === 'manga') manga.soar(i) },
    /** Who is elsewhere in the drawn world. */
    town: rows => town.hear(rows),
    news(text) { news = text; until = performance.now() + 4000 },
    /** We are in one of these worlds already: [place, [x, y, z, turn]], as the server kept it. The drone of the film brings the camera down to us; glimpse() draws that for whoever still looks from outside, begin() gives us the picture. */
    resume([place, [x, , z, turn]]) {
      const w = place < 2000 ? white : manga; part = place < 2000 ? 'white' : 'manga'; t = 0; dress(); came = there = false; w.stand(x, z, turn, place % 1000)
      for (let i = 0; i < 8; i++) w.update(0.05, NONE)   // the camera finds its place behind us
      const { camera } = w; camera.updateMatrixWorld()
      coming = { path: createArrival(w.solid, { at: part === 'white' ? white.me.pos : manga.hero.pos, position: camera.position, quaternion: camera.quaternion, fov: camera.fov }, part === 'white' ? 0.55 : 1, w.middle), fov: camera.fov }; swoop = LONG - SEEN
    },
    /** left: seconds until the film would have landed. */
    glimpse(dt, left) { time += dt; swoop = Math.min(LONG, left); const w = part === 'white' ? white : manga; approach(w, dt, NONE); if (part === 'white') renderer.shadowMap.needsUpdate = true; else { manga.camera.aspect = innerWidth / innerHeight; manga.set(manga.scene) } draw(w.scene, w.camera, w.look, true) },
    begin() {
      t = 0; root.classList.toggle('coming', !!coming); tone.loop('wind', 0.2); root.classList.remove('dark'); top.hidden = part === 'white' && !touch; top.classList.toggle('few', part === 'white')
      document.getElementById('intro').append(root); document.body.classList.add('trip'); listen(); held = document.pointerLockElement === canvas; sfx.hush(true)
    },
    /** We go in. v: our speed. */
    enter(from, speed) {
      part = 'flight'; t = 0; dress(); top.hidden = !touch; top.classList.add('few')
      document.getElementById('intro').append(root); document.body.classList.add('trip'); listen(); held = document.pointerLockElement === canvas
      sfx.hush(true); sfx.mine('portal', 0.5); portal(0.7); tone.load()
      flight.enter(from, speed)
    },
    render(dt) {
      if (!list.hidden || part === 'away') return   // the showcase covers it all
      if (!esc.hidden) { if (shownIn !== part) { if (WHERE[part]) go('pause'); else esc.hidden = true } if (part === 'flight' || part === 'paper') return }   // where we are alone all stands still
      dt = Math.min(dt, 0.05); t += dt; time += dt; swoop -= dt
      if (homeward) goHome()
      if (part === 'flight') {
        const i = input(); flight.update(dt, i)
        say(t < 1.2 ? '' : t < 7.5 ? touch ? 'Drag to steer' : padded() ? 'Steer with a stick, A rolls' : 'Steer: mouse or W A S D. Shift: faster. Space: roll' : been && flight.s > 20 && flight.s < flight.LONG - 90 && t < 12 ? touch ? '' : padded() ? 'Y: skip' : 'Enter: skip' : '')
        const close = flight.camAt > flight.LONG - 74
        if (flight.s >= flight.LONG) white.arrive()
        if (close) {
          if (white.part !== 'empty') { white.update(dt, i); flight.hero.copy(white.hero, down, true) } else { white.rest(dt); white.hero.copy(flight.hero, down) }
          down.pose(flight.camera, white.camera); renderer.shadowMap.needsUpdate = true; draw(white.scene, white.camera, white.look, true)
        }
        if (past(flight.camera, flight.end) && white.part !== 'empty') {   // the camera goes through
          down.pose(flight.camera, pose); part = 'white'; t = 0; root.classList.remove('dark'); say(''); portal(0); try { localStorage.trip = 1 } catch {}
          white.film(0); white.take(pose, v.copy(flight.vel).applyQuaternion(down.q)); white.film(1e-4)
          draw(white.scene, white.camera, white.look)
        } else draw(flight.scene, flight.camera, flight.look)
      } else if (part === 'white') {
        approach(white, dt, exit ? walkOut(dt) : input()); tell(1, white.gone || exit?.out ? null : white.state, dt); mates.update(dt, white.scene, white.camera, 2.3); white.company(dt, mates.list)
        pads.hidden = !touch || white.part !== 'walk' || !!exit; fit('jump', 'hit')
        duel.look(dt, white.camera); cross.hidden = white.part !== 'walk' || duel.on || !!exit; cross.classList.toggle('on', white.crew.near)
        say(duel.on ? duel.hint : exit || white.part !== 'walk' || t < 3 ? '' : touch ? 'Tap hits. Walk right up to the book to go on' : padded() ? 'A jumps, twice for a flip, X hits what you aim at, press the left stick to run. Walk right up to the book to go on' : held ? 'W A S D run, Shift faster, Space jump, twice for a flip, click hits what you aim at. Walk right up to the book to go on' : 'Click to look around')
        if (white.open > 0) {   // in the page, eight times smaller than it is to who goes in: the paper tunnel
          step = through(white.book, paper.MOUTH, SMALL)
          if (white.gone && !came) { came = true; duel.stop(); paper.start(white.hero); portal(0); tone('page', 0.8); tone.loop('wind', 0.35) }
          paper.update(dt, NONE); step.pose(white.camera, paper.camera); draw(paper.scene, paper.camera, paper.look, true)
        }
        if (exit && exit.open > 0.35) {   // the island, through its own gate
          emerge(); exit.step.pose(white.camera, pose); pose.near = depth(white.camera, exit); stage.u.uWin.value = island.view(pose, dt); pose.near = 0
          if (past(white.camera, exit, 0.06)) { part = 'out'; sfx.hush(false); root.classList.add('dark'); top.hidden = pads.hidden = cross.hidden = true; say(''); stage.u.uWin.value = stage.beyond.texture; island.show(pose, dt); return }
        }
        if (came && past(white.camera, white.book, 0.012)) {
          step.pose(white.camera, pose); part = 'paper'; t = 0; pads.hidden = true
          paper.update(0, NONE); paper.take(pose, v.copy(white.vel).applyQuaternion(step.q).multiplyScalar(SMALL)); paper.update(1e-4, NONE); draw(paper.scene, paper.camera, paper.look)
        } else draw(white.scene, white.camera, white.look)
        if (exit) stage.u.uWin.value = stage.beyond.texture
      } else if (part === 'out') {   // on the island, on our own feet: the last steps, and the camera comes into our head
        white.update(dt, walkOut(dt)); emerge(); exit.step.pose(white.camera, pose)
        if (exit.stood) exit.rest = (exit.rest || 0) + dt
        const goal = island.home(exit.to), k = smooth(exit.rest || 0, 0.15, 1.25); pose.position.lerp(goal.position, k); pose.quaternion.slerp(goal.quaternion, smooth(k, 0, 0.8)); pose.fov += (goal.fov - pose.fov) * k
        if (goal.third) { const gone = smooth(exit.rest || 0, 0.15, 0.95); island.me(gone > 0); fallen.u.uGone.value = gone; fallen.group.visible = gone < 1 }
        const gap = pose.position.distanceTo(goal.head); fallen.joints.head.scale.setScalar(Math.max(0.001, smooth(gap, 0.5, 1))); if (gap < 0.45) fallen.group.visible = false
        island.show(pose, dt); if (k >= 1) end()
      } else if (part === 'paper') {
        const i = input(); paper.update(dt, i); say(''); tell(0, null, dt)
        if (paper.s > paper.LONG - 30) {
          step = through(paper.END, manga.PORT)
          if (paper.out && !there) { there = true; manga.arrive(); tone.quiet() }
          manga.update(dt, there ? i : null); step.pose(paper.camera, manga.camera); manga.set(manga.scene); CLIP.value.set(manga.PORT.way.x, manga.PORT.way.y, manga.PORT.way.z, -manga.PORT.way.dot(manga.PORT.at)); draw(manga.scene, manga.camera, manga.look, true)   // nothing that stands behind the opening
        }
        if (there && past(paper.camera, paper.END)) {
          step.pose(paper.camera, pose); part = 'manga'; t = 0; top.hidden = false; top.classList.remove('few'); pads.hidden = !touch
          manga.update(0, NONE); manga.take(pose, v.copy(paper.vel).applyQuaternion(step.q).clampLength(0, 8)); manga.update(1e-4, NONE)
          manga.set(manga.scene); draw(manga.scene, manga.camera, manga.look)
        } else draw(paper.scene, paper.camera, paper.look)
      } else if (part === 'manga') {
        manga.camera.aspect = innerWidth / innerHeight
        approach(manga, dt, input()); tell(2, manga.state, dt); duel.look(dt, manga.camera)
        if (!manga.inside && manga.portal.visible && (looks = (looks + 1) % 3) === 0) manga.portal.material.uniforms.uMap.value = white.portrait(dt * 3)   // where we came from: somebody still sits there and reads
        if (manga.inside !== room) { dim(); room = manga.inside; dressBar() }
        const near = manga.near, go = manga.leaving
        if (near) fit('dash', 'jump', 'enter', 'hit'); else fit('dash', 'jump', 'hit')
        town.mini.hidden = duel.on || manga.using || !!go; town.tick(duel.on)
        say(duel.on ? duel.hint : room || go ? '' : near ? near.p.title : !touch && !held && !padded() ? 'Click to look around' : manga.stop > 0 ? touch ? 'A station. Open the map to fly to another one' : `A station. ${padded() ? 'Up' : 'M'} opens the map: fly to another one` : t > 2 && t < 18 ? padded() ? 'A twice jumps higher, B dashes, X hits. Walk into any picture' : touch ? 'Choose a street and walk into a picture' : 'W A S D run, Shift faster, Space twice jumps higher, right click dashes, click hits. Walk into any picture' : '')
        live.style.opacity = manga.camIn ? 1 : 0
        if (go?.window) {   // the sky has a crack, and the island is behind it
          if (!sky) { arrange(island.back()) }
          step = through(manga.rift, sky); step.pose(manga.camera, pose)
          saucer.group.position.copy(manga.ship.group.position).applyMatrix4(step.m); saucer.group.quaternion.copy(manga.ship.group.quaternion).premultiply(step.q).multiply(LEVEL.setFromAxisAngle(UP, -go.spin)); saucer.group.visible = true; ride(saucer.group, dt)
          if (go.gone) {
            part = 'drop'; sfx.hush(false); root.classList.add('dark'); town.mini.hidden = true; say(''); tone.quiet(); live.style.opacity = 0
            const camera = new THREE.PerspectiveCamera(); fall = { t: 0, camera, carry: createCarry(), look: new THREE.Vector3(), from: saucer.group.position.clone(), turn: saucer.group.quaternion.clone(), back: pose.position.distanceTo(saucer.group.position) }
            const was = { position: pose.position.clone(), quaternion: pose.quaternion.clone(), fov: pose.fov }; drop(0); fall.carry.take(was, v.copy(manga.vel).applyQuaternion(step.q), fall.camera, 1.2); drop(1e-4)
            island.show(pose, dt); return
          }
          stage.u.uWin.value = island.view(pose, dt)
        } else { const b = manga.beyond; if (b) { manga.set(b.scene); draw(b.scene, b.camera, manga.look, true) } }
        manga.set(manga.scene); draw(manga.scene, manga.camera, manga.look); stage.u.uWin.value = stage.beyond.texture
      } else if (part === 'drop') { const done = drop(dt); island.show(pose, dt); if (done) end() }
    },
  }
}
