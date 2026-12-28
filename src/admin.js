// The admin page: who is in which of the three worlds and where, and everything the one it belongs to may do. The server checks each wish, see server/admin.js.
import { keepApart } from './game/apart.js'
import { withGoogle } from './game/google.js'
import { pixelFont } from './game/letters.js'
import { head, paintHead } from './game/head.js'
import { drawRoad } from './game/minimap.js'
import { drawWhite, spotInWhite } from './journey/blank.js'
import { drawTown, spotInTown, titleOf } from './journey/plan.js'
import { lookOf, tone } from './world/looks.js'
import { ISLES, SKY, WIDE, isleOf, mainland } from './world/island.js'
import { ROAM } from './world/land.js'

new FontFace('Pixel', pixelFont()).load().then(f => document.fonts.add(f))
// The machines the world may run on, as in game/net.js. Only the one that runs it answers.
const HOMES = (import.meta.env.VITE_REALM || `${location.origin}/realm`).split(',').map(h => `${h.replace(/^ws/, 'http')}/admin`), K = 4, VIEWS = { all: { from: [-ROAM, -ROAM], side: WIDE + 2 * ROAM }, first: { from: [20, 7], side: 222 } }   // pixels to a block; what the map of the island can show: the whole world, or the first island from near
const $ = id => document.getElementById(id), mapOf = world => $(world).querySelector('.map'), make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const box = (where, name, value) => { try { if (value === '') where.removeItem(name); else if (value) where.setItem(name, value); return where.getItem(name) } catch { return null } }   // private windows may refuse
let word = '', state = null, found = [], missing = '', noted = 0, island = null, charting = false, beat = 0, view = VIEWS.all, plain = null

async function ask(what, more, patience = 70e3) {
  let last = new Error('The server does not answer.')
  for (const home of HOMES) {
    let r, d
    try { r = await fetch(home, { method: 'POST', body: JSON.stringify({ word, do: what, ...more }), signal: AbortSignal.timeout(home === HOMES.at(-1) || what === 'map' ? patience : 6000) }); d = await r.json() } catch { continue }
    if (r.ok) return d
    last = Object.assign(new Error(d.error || `The server answered ${r.status}.`), { code: r.status })
    if (!d.elsewhere) break
  }
  throw last
}
const note = (text, bad = true) => { $('note').textContent = text; $('note').className = bad ? 'no' : ''; clearTimeout(noted); noted = setTimeout(() => { $('note').textContent = '' }, 6000) }
/** Does something and shows how things are then. */
const act = async (what, more) => { try { const d = await ask(what, more); if (d.world) show(d); return d } catch (e) { if (e.code === 401) leave('You were logged out.'); else note(e.message) } }
const button = (text, does, cls = '') => make('button', { type: 'button', textContent: text, className: cls, async onclick() { this.disabled = true; await does(); this.disabled = false } })
const run = async text => { const d = await act('run', { text }); if (!d) return; $('log').append(make('b', { textContent: `> ${text}\n` }), d.lines.map(l => `${l}\n`).join('')); toEnd() }
const toEnd = () => { $('log').scrollTop = $('log').scrollHeight }

/** A row of tabs, of which one shows what it controls. Returns choose(id of what to show). */
function tabs(list, then) {
  const all = [...list.children], choose = b => { for (const t of all) { const on = t === b; t.ariaSelected = on; t.tabIndex = on ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !on } then?.() }
  list.onclick = e => { const b = e.target.closest('button'); if (b) choose(b) }
  list.onkeydown = e => { const to = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!to) return; const b = all.at((all.indexOf(document.activeElement) + to) % all.length); choose(b); b.focus() }
  choose(all[0])
  return id => choose(all.find(t => t.getAttribute('aria-controls') === id))
}
const toWorld = tabs($('worlds'))
tabs($('parts'), toEnd)   // what is hidden cannot be scrolled

// ---- pictures: heads of people, dirt behind it all, the island from above
{   // the one who logs in here
  const g = $('me').getContext('2d'), l = lookOf('Aayush'), dot = (c, ...at) => { g.fillStyle = c; g.fillRect(...at) }
  g.scale(4, 4); paintHead(g, l, 4, 0); dot(l.top, 4, 8, 8, 12); dot('#ece6e4', 7, 9, 2, 11); dot('#b3adb3', 4, 11, 2, 1); dot('#ffffff', 10, 11, 1, 1)
  for (const x of [0, 12]) { dot(l.sleeve, x, 8, 4, 11); dot('#b3adb3', x, 10, 4, 1); dot('#b3adb3', x, 15, 4, 1); dot(l.skin, x, 19, 4, 1) }
  dot(l.pants, 4, 20, 8, 10); dot(tone(l.pants, 0.7), 8, 20, 1, 10); dot(l.shoe, 4, 30, 8, 1); dot('#ece6e4', 4, 31, 8, 1)
}
{
  const c = make('canvas', { width: 16, height: 16 }), g = c.getContext('2d'); let s = 7
  for (let i = 0; i < 256; i++) { s = s * 16807 % 2147483647; g.fillStyle = ['#2b1f16', '#241a12', '#1d150f', '#33251a', '#261b13'][s % 5]; g.fillRect(i % 16, i >> 4, 1, 1) }
  $('login').style.backgroundImage = `url(${c.toDataURL()})`
}
async function chart() {
  const { size, map } = await ask('map', {}, 40e3), raw = new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(map), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
  const from = make('canvas', { width: size, height: size }), p = from.getContext('2d'), dots = p.createImageData(size, size)
  for (let i = 0; i < size * size; i++) dots.data.set([raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2], 255], i * 4)
  p.putImageData(dots, 0, 0); plain = from; paint()
}
/** The map as it is now, one request at a time. As long as there is none at all it asks again soon: names on an empty sea tell nobody anything. */
async function redraw() {
  if (charting) return
  charting = true
  try { await chart() } catch { if (!plain && word) setTimeout(redraw, 3000) } finally { charting = false }
}
/** The part of the world that is wanted, with its road, and the names of the islands when it is all of it. */
function paint() {
  if (!plain) return
  const { from, side } = view, c = mapOf('island').querySelector('canvas'), g = c.getContext('2d')
  c.width = c.height = side * K; g.imageSmoothingEnabled = false
  g.setTransform(K, 0, 0, K, -from[0] * K, -from[1] * K); g.drawImage(plain, (WIDE - plain.width) / 2, (WIDE - plain.width) / 2); drawRoad(g, '#0006', 2.6, []); drawRoad(g, '#ffe58a', 1.1, [3, 3.4])
}
function toView(to) {
  view = to; $('zoom').textContent = view === VIEWS.all ? 'First island' : 'Whole world'; $('names').hidden = view !== VIEWS.all
  paint(); if (state) place(state)
}
$('zoom').onclick = () => toView(view === VIEWS.all ? VIEWS.first : VIEWS.all)
$('names').append(...[{ name: 'First island', x: 128, z: 128 }, ...Object.values(ISLES), SKY].map(({ name, x, z }) => { const e = make('li', { textContent: name }); e.style.left = `${(x + ROAM) / VIEWS.all.side * 100}%`; e.style.top = `${(z + ROAM) / VIEWS.all.side * 100}%`; return e }))
keepApart($('names'), 'li')
// the two worlds behind the gate never change: they are painted once
for (const [world, draw] of [['white', drawWhite], ['drawn', drawTown]]) { const c = mapOf(world).querySelector('canvas'); c.width = c.height = 888; draw(c.getContext('2d'), 888) }
/** The island somebody is on. */
function nameOf(x, z) {
  if (mainland(x, z)) return 'First island'
  if (isleOf(x, z) === 'sea') return 'At sea'
  return Object.values(ISLES).reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b).name
}
/** Where somebody is: { world, spot: 0 to 1 from the west and from the north on its map, text }. Without a world they are on their way between two. trip: see server/admin.js. */
function whereIs(p) {
  if (p.at) return { world: 'island', spot: [0, 1].map(i => (p.at[i * 2] - view.from[i]) / view.side), text: `${nameOf(p.at[0], p.at[2])}, ${p.hp / 2} hearts, at ${p.at.join(' ')}` }
  if (!p.trip) return { text: 'Behind the gate, between the worlds' }
  const [place, x, z] = p.trip, room = place % 1000
  return place < 2000 ? { world: 'white', spot: spotInWhite(x, z), text: 'In the White World' } : { world: 'drawn', spot: spotInTown(room, x, z), text: room ? `In the Drawn World, in the room of ${titleOf(room)}` : 'In the Drawn World' }
}
/** People on a map keep their own sign, so that it glides to where they are now. */
const signs = new Map()
function place({ here, world: { crew = [] } }) {
  const all = here.map(p => ({ p, ...whereIs(p) }))
  for (const t of $('worlds').children) { const n = all.filter(o => o.world === t.getAttribute('aria-controls')).length, b = t.querySelector('b'); b.textContent = n; b.className = n ? 'some' : '' }
  crew.forEach((at, i) => all.push({ p: { key: `golem ${i}`, name: 'Golem', golem: true }, world: 'island', spot: at.map((v, j) => (v - view.from[j]) / view.side) }))
  for (const [k, e] of signs) if (!all.some(o => o.p.key === k && o.world === e.world && o.p.name === e.lastChild.textContent)) { e.remove(); signs.delete(k) }
  for (const { p, world, spot } of all) if (world) {
    let e = signs.get(p.key)
    if (!e) { signs.set(p.key, e = make('span', { world }, p.golem ? make('i') : head(p.name), make('b', { textContent: p.name }))); mapOf(world).append(e) }
    const at = i => `${Math.max(2, Math.min(98, spot[i] * 100))}%`; e.style.left = at(0); e.style.top = at(1); e.hidden = world === 'island' && spot.some(s => s < 0 || s > 1)
  }
}
/** Turns to the map somebody is on and marks them there for a while. */
function seek(key) {
  const p = state.here.find(o => o.key === key), { world } = p ? whereIs(p) : {}, e = signs.get(key)
  if (!world || !e) return note('They are between two worlds right now.')
  if (e.hidden) toView(VIEWS.all)
  toWorld(world); e.classList.add('sought'); setTimeout(() => e.classList.remove('sought'), 5000); mapOf(world).scrollIntoView({ block: 'nearest' })
}

// ---- lists
function person(p, small, here) {
  const { op = false, banned = false, admin = p.owner } = state.roles.find(r => r.key === p.key) || {}, set = more => () => act('role', { key: p.key, op, banned, ...more })
  const text = make('div', {}, make('b', {}, p.name || 'No name', ...(admin ? [make('i', { textContent: 'Admin' })] : op ? [make('i', { textContent: 'Operator' })] : []), ...(banned ? [make('i', { textContent: 'Banned', className: 'no' })] : [])), make('small', { textContent: small })), find = here ? [button('Find on map', () => seek(p.key))] : []
  return make('li', {}, head(p.name), text, ...(admin ? find : [make('div', { className: 'row' }, ...find,
    ...(banned ? [] : [button(op ? 'Not operator' : 'Operator', set({ op: !op }))]), ...(here ? [button('Send out', () => act('kick', { key: p.key }))] : []),
    button(banned ? 'Let in' : 'Ban', banned ? set({ banned: false }) : () => confirm(`Ban ${p.name}? They cannot come back until you let them in.`) && set({ op: false, banned: true })(), banned ? '' : 'bad'))]))
}
/** Buttons stay the same while only the small text changes, so that none is replaced under a finger or loses the focus. */
function fill(list, rows, empty) {
  const key = JSON.stringify([rows.map(([p]) => [p.key, p.name]), state.roles])
  if (list.key === key) return rows.forEach(([, small], i) => { const e = list.children[i].querySelector('small'); if (e.textContent !== small) e.textContent = small })
  list.key = key; list.replaceChildren(...(rows.length ? rows.map(r => person(...r)) : empty ? [make('li', { className: 'none', textContent: empty })] : []))
}
function show(d) {
  state = d
  const { time, days, raining, creatures } = d.world, m = Math.floor((time * 24 + 6) % 24 * 60), two = n => String(n).padStart(2, '0')
  $('world').replaceChildren(make('b', { textContent: `Day ${days + 1}, ${two(Math.floor(m / 60))}:${two(m % 60)}${raining ? ', rain' : ''}` }), `. ${creatures} creatures.`)
  $('count').textContent = !d.here.length ? 'Nobody here' : d.here.length === 1 ? '1 player' : `${d.here.length} players`
  for (const [i, b] of [...$('sky').children].entries()) b.ariaPressed = raining === !i
  fill($('here'), d.here.map(p => [p, `${whereIs(p).text}. ${p.account ? 'Account' : 'Guest'}, ${p.minutes} min${p.spectator ? ', spectator' : p.creative ? ', creative' : ''}`, true]), 'Whoever comes in shows up here and on the map.')
  fill($('roles'), d.roles.map(r => [r, d.here.some(p => p.key === r.key) ? 'Here now' : 'Not here']), 'Nobody yet.')
  fill($('found'), found.map(p => [p, p.seen ? `Last here ${new Date(p.seen).toLocaleString()}` : 'Here now']), missing)
  $('sounds').textContent = d.wiki ? 'Visitors hear the sounds of minecraft.wiki.' : 'Visitors hear our own free sounds.'
  $('swap').textContent = d.wiki ? 'Use our own' : 'Use minecraft.wiki'
  for (const s of document.querySelectorAll('select')) {
    const v = d.rules[s.name]
    if (![...s.options].some(o => +o.value === v)) s.add(new Option(v, v))
    if (!s.disabled) s.value = v
  }
  const { broken, golem, working, lonely } = d.world, wait = Math.ceil(golem / 1000)
  $('broken').textContent = !broken ? 'The golem has nothing to mend.' : `${broken} broken. ${working ? 'He is at work.' : wait <= 0 && lonely ? `No player is near. He starts once somebody is within 60 blocks of ${lonely.join(' ')}.` : wait > 90 ? `He comes in ${Math.ceil(wait / 60)} min.` : `He comes in ${wait} s.`}`
  $('wild').textContent = d.world.wild ? `${d.world.wild} blocks missing there. Copper golems mend them when a player is near, or they come back by themselves. Where somebody has built, they stay open.` : 'Nothing is broken on the other islands.'
  place(d)
}
// ---- who came. Names and devices come from strangers: only ever as text
const long = s => s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`, PLACES = { island: 'Island', white: 'White World', drawn: 'Drawn World' }
/** 'Chrome on Android' of what a browser says about itself. */
const deviceOf = s => { const by = list => list.find(([, r]) => r.test(s))?.[0]; const a = by([['Edge', /Edg/], ['Opera', /OPR/], ['Samsung Internet', /Samsung/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]), b = by([['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android/], ['Windows', /Windows/], ['Mac', /Mac OS/], ['Linux', /Linux/]]); return a && b ? `${a} on ${b}` : a || b || s.slice(0, 60) }
function visit(v) {
  const line = text => make('small', { textContent: text }), been = Object.entries(PLACES).filter(([k]) => v.worlds[k] >= 1).map(([k, name]) => `${name} ${long(v.worlds[k])}`)
  return make('li', {}, head(v.name), make('div', {}, make('b', {}, v.name, make('i', { textContent: v.account ? 'Account' : 'Guest', className: v.account ? '' : 'guest' })),
    line([...been, ...(v.deaths ? [`died ${v.deaths} time${v.deaths > 1 ? 's' : ''}`] : []), ...(v.at ? [`last at ${v.at.slice(1).join(' ')} (${PLACES[v.at[0]]})`] : [])].join(', ')),
    ...(v.ip ? [line([v.ip, deviceOf(v.device), v.language.split(',')[0]].filter(Boolean).join(', '))] : [])),
    make('p', {}, `${clock(v.came)} to ${v.left ? clock(v.left) : 'now'}`, line(long(((v.left || Date.now()) - v.came) / 1000))))
}
const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), dayOf = t => new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })
let oldest = 0, paged = false
async function visits(older) {
  const d = await ask('visits', older ? { before: oldest } : {}, 9000)
  if (!older) $('visits').replaceChildren(...(d.visits.length ? [] : [make('p', { className: 'none', textContent: 'Nobody yet.' })]))
  for (const v of d.visits) {   // under the day they came
    const day = dayOf(v.came)
    if ($('visits').lastChild?.day !== day) $('visits').append(make('h2', { textContent: day === dayOf(Date.now()) ? 'Today' : day }), make('ul', { day }))
    $('visits').lastChild.append(visit(v))
  }
  oldest = d.visits.at(-1)?.came ?? oldest; paged = !!older; $('older').hidden = !d.more
}
$('older').onclick = async () => { $('older').disabled = true; await visits(true).catch(e => note(e.message)); $('older').disabled = false }
/** What people wrote to us: from strangers as well, only ever as text. */
function letters({ letters: all }) {
  $('letters').firstElementChild.replaceChildren(...(all.length ? all.map(l => make('li', {}, head(l.name), make('div', {}, make('b', {}, l.name), make('small', { textContent: `${dayOf(l.came)}, ${clock(l.came)}` }), make('p', { textContent: l.text }), ...(l.contact ? [/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.contact) ? make('a', { textContent: l.contact, href: `mailto:${encodeURIComponent(l.contact)}` }) : make('small', { textContent: l.contact })] : [])),
    button('Delete', async () => { if (!confirm(`Delete the message from ${l.name}?`)) return; const d = await act('drop', { id: l.id }); if (d) letters(d) }, 'bad'))) : [make('li', { className: 'none', textContent: 'No messages yet.' })]))
}
for (const s of document.querySelectorAll('select')) s.onchange = async () => { const v = +s.value; s.disabled = true; await act('tune', { rules: { [s.name]: v } }); s.disabled = false; s.value = state.rules[s.name] }
$('mend').onclick = () => act('mend')
$('rebuild').onclick = async () => { if (await act('rebuild')) note('They are being rebuilt.', false) }
$('tell').onsubmit = e => { e.preventDefault(); const t = e.target.text; run(`/say ${t.value.trim()}`); t.value = '' }
$('ore').onclick = async () => { if (await act('ore')) note('New ore has grown.', false) }
for (const [row, ...all] of [['time', ['Day', '/time set day'], ['Noon', '/time set noon'], ['Night', '/time set night']], ['sky', ['Rain', '/weather rain'], ['Clear', '/weather clear']]]) $(row).append(...all.map(([text, command]) => button(text, () => run(command))))
$('renew').onclick = async () => { if (confirm('Make the first island new? Everything people built or put into chests on it is gone. The other islands and what they carry stay.') && await act('renew')) { note('The first island is new.', false); chart().catch(() => {}) } }
$('swap').onclick = () => act('sounds', { wiki: !state.wiki })
$('type').onsubmit = e => { e.preventDefault(); const t = e.target.text; run(t.value.trim()); t.value = '' }
const seen = (list, text) => { found = list; missing = text; $('found').key = ''; show(state) }
$('search').onsubmit = async e => { e.preventDefault(); const d = await act('find', { text: e.target.text.value }); if (!d) return; seen(d.found, d.found.length ? '' : 'Nobody of that name was ever here.') }
$('search').oninput = e => { if (!e.target.value) seen([], '') }

// ---- in and out. Whoever plays in this browser as an admin is in at once, and the other way round: one login for both
async function open() {
  show(await ask('look'))
  const was = box(localStorage, 'realm'); if (was && was !== word && !box(localStorage, 'guest')) box(localStorage, 'guest', was)   // who logs out is that guest again, as in game/net.js
  box(localStorage, 'realm', word); box(localStorage, 'admin', ''); $('login').hidden = true; $('all').hidden = false; $('wait').textContent = ''
  const map = () => { redraw(); ask('letters', {}, 9000).then(letters, () => {}); if (!paged) visits().catch(() => {}) }; paged = false; map(); clearInterval(beat); clearInterval(island)
  beat = setInterval(() => { if (!document.hidden) ask('look', {}, 6000).then(show, e => { if (e.code === 401) leave('You were logged out.'); else $('world').replaceChildren(make('span', { className: 'no', textContent: 'The server does not answer. What you see may be old.' })) }) }, 3000); island = setInterval(() => { if (!document.hidden) map() }, 30000)
}
function leave(text = '') { clearInterval(beat); clearInterval(island); word = ''; $('all').hidden = true; $('login').hidden = false; $('wait').textContent = text; }
$('out').onclick = async () => { await ask('leave').catch(() => {}); if (box(localStorage, 'realm') === word) { box(localStorage, 'realm', box(localStorage, 'guest') || ''); for (const name of ['guest', 'name']) box(localStorage, name, '') } leave(); google() }
$('login').onsubmit = async e => {
  e.preventDefault()
  const f = e.target.elements, b = e.target.querySelector('button')
  b.disabled = true; $('wait').textContent = 'One moment. A sleeping server needs up to a minute.'
  try { word = (await ask('enter', { id: f.id.value, password: f.password.value })).word; f.password.value = ''; await open() } catch (e) { $('wait').textContent = e.message }
  b.disabled = false
}
/** Google's button, with a fresh nonce: each is good for one login. */
async function google() {
  const door = await ask('door').catch(() => null)
  if (door?.google) $('google').replaceChildren(withGoogle('Continue with Google', door, $('wait'), async token => {
    $('wait').textContent = 'One moment.'
    try { word = (await ask('google', { token, nonce: door.nonce })).word; await open() } catch (e) { $('wait').textContent = e.message; google() }
  }))
}
$('login').hidden = false
addEventListener('gamepadconnected', () => import('./pad.js'), { once: true })
for (const name of ['admin', 'realm']) if ($('all').hidden && (word = box(localStorage, name) || '')) { $('wait').textContent = 'One moment.'; try { await open() } catch (e) { word = ''; $('wait').textContent = e.code === 401 ? '' : e.message } }
if ($('all').hidden) google()
