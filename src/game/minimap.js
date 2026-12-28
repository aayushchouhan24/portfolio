import { keepApart } from './apart.js'
import { face } from './faces.js'
import { head, headOf } from './head.js'
import { PORTAL, SEA as TIDE, SIGN, VILLAGE } from '../world/spot.js'
import { GATE } from '../world/stations.js'
import { ISLES, ONI, ROADS, SKY, WIDE, follow } from '../world/island.js'
import { HAMLETS, LAIRS } from '../world/isles.js'
import { H, LEVEL, ROAM, W } from '../world/land.js'
import { LORDS } from '../world/lords.js'

/** What the maps show of the world: blocks from the west, from the north, across. */
export const LAND = { from: 20, low: 7, size: 222 }, SEA = { from: -ROAM, low: -ROAM, size: WIDE + 2 * ROAM }
const ACROSS = 56, DOTS = 4   // blocks from edge to edge, pixels to a block

const diamond = (g, x, z, r, color) => { for (const [s, c] of [[r + r / 3, '#000'], [r, color]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, z - s); g.lineTo(x + s, z); g.lineTo(x, z + s); g.lineTo(x - s, z); g.fill() } }
/** The road of the story as a line on a map: g draws in blocks. */
export function drawRoad(g, color, wide, dash) {
  g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; g.setLineDash(dash)
  g.beginPath()
  for (const way of ROADS.slice(0, -3)) { let first = true; follow(way, 2, (x, z) => { if (first) g.moveTo(x, z); else g.lineTo(x, z); first = false }) }
  g.stroke(); g.setLineDash([])
}
/** The land of each lord on the map: [who, from the west, from the north, how far it goes]. The four of Onigashima share one, which has no name of its own, and stand side by side in it. */
export const REALMS = LAIRS.map(({ name, at: [x, , z] }) => { const i = ['blueoni', 'redoni', 'ogress', 'shuten'].indexOf(name); return i < 0 ? [name, x, z, name === 'earthdragon' ? 27 : name === 'thornking' ? 20 : LORDS[name].beast ? 34 : name === 'emberlord' ? 22 : name === 'shukaku' || name === 'crocodile' ? 15 : 26] : [name, ONI.x + (i % 2 ? 17 : -17), ONI.z + (i > 1 ? 17 : -17), 0] }).concat([['', ONI.x, ONI.z, 40]])
// where a name stands beside its island, so that none covers another one or a face: [to the east, to the south]
const ASIDE = { ember: [0, 34], dunes: [0, 30], frost: [0, 28], jungle: [0, -34], meadow: [0, 24], petal: [0, 22], acre: [0, 22], west: [0, 34], rock: [8, 82], oni: [0, 46], shroom: [0, 20], harbour: [0, 20], middle: [0, 18], peaks: [0, 20] }
// how thick each place is on the big map. To ask the height of every column takes a third of a second, so it is done once, a few rows at a time
// shortcut: land that players build into the sea stays thin until the page loads again, ask those columns anew if anybody minds
let sheer = null
function veil(world, rows = Infinity) {
  const { from, low, size } = SEA
  if (!sheer) { const c = Object.assign(document.createElement('canvas'), { width: size, height: size }); sheer = { c, z: 0, dots: c.getContext('2d').createImageData(size, size) } }
  const { c, dots } = sheer; if (!dots) return c
  for (let o = sheer.z * size * 4 + 3; sheer.z < size && rows-- > 0; sheer.z++) {
    const z = sheer.z
    for (let x = 0; x < size; x++, o += 4) { const a = x + from, b = z + low; if (a < 0 || b < 0 || a >= W || b >= W) { dots.data[o] = world.high(a, b) < TIDE ? 30 : 205; continue } let y = H - 1; while (y > 0 && !world.get(a, y, b)) y--; dots.data[o] = LEVEL[world.get(a, y, b)] >= 0 ? 30 : 205 }
  }
  if (sheer.z === size) { c.getContext('2d').putImageData(dots, 0, 0); sheer.dots = null }
  return c
}
/** Gets the big map ready while one plays, so that it opens at once. */
export function unroll(world) { if (world.paint()) veil(world, 6); if (!sheer || sheer.dots) setTimeout(() => unroll(world), 50) }

/** The whole world on one sheet: the islands by name, the lords by their faces in their own lands, the road, the chapters by number, the gate, us and the others. Whose name is not written says it when one points at them. here: the station we stand at, or -1: only from there one can fly. go(i): somebody chose a station; the gate is the last. warp(x, z): only operators have it; wherever they click, there they are. */
export function bigMap(world, us, go) {
  const { pos, yaw, people, marks, names, here, crew = [], warp } = us
  const root = document.createElement('div'), canvas = document.createElement('canvas'), K = 2, { from, low, size } = SEA, side = size * K, g = canvas.getContext('2d')
  root.className = here < 0 ? 'chart afoot' : 'chart'; canvas.width = canvas.height = side
  g.imageSmoothingEnabled = false
  // one sees the world through it: the land thinly, the sea barely
  const thin = Object.assign(document.createElement('canvas'), { width: size, height: size }), t = thin.getContext('2d')
  t.drawImage(world.outer, 0, 0); t.drawImage(world.above, -from, -low)
  t.globalCompositeOperation = 'destination-in'; t.drawImage(veil(world), 0, 0)
  g.drawImage(thin, 0, 0, side, side)
  g.setTransform(K, 0, 0, K, -from * K, -low * K); g.lineCap = 'round'
  for (const [name, x, z, r] of REALMS) if (r) { const c = (LORDS[name]?.hue || [1, 0.35, 0.2]).map(v => Math.round(v * 255)); g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = `rgba(${c},.26)`; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0008'; g.stroke(); g.lineWidth = 1.6; g.strokeStyle = `rgb(${c})`; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]) }
  drawRoad(g, '#0008', 3.4, []); drawRoad(g, '#ffe58a', 1.5, [3, 3.4])
  for (const { x, z } of HAMLETS) { g.fillStyle = '#000'; g.fillRect(x - 3.5, z - 1.5, 7, 6); g.beginPath(); g.moveTo(x - 5.5, z - 0.5); g.lineTo(x, z - 6.5); g.lineTo(x + 5.5, z - 0.5); g.fill(); g.fillStyle = '#ffe0a0'; g.fillRect(x - 2.5, z - 1, 5, 4.5); g.fillStyle = '#d05a3a'; g.beginPath(); g.moveTo(x - 3.8, z - 1); g.lineTo(x, z - 5); g.lineTo(x + 3.8, z - 1); g.fill() }
  g.save(); g.translate(Math.max(from + 4, Math.min(from + size - 4, pos.x)), Math.max(low + 4, Math.min(low + size - 4, pos.z))); g.scale(4 / K, 4 / K); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -5); g.lineTo(3.4, 3.6); g.lineTo(0, 1.8); g.lineTo(-3.4, 3.6); g.closePath(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore()
  const pin = (x, z, tag, cls, text, more) => { const e = Object.assign(document.createElement(tag), { className: x > from + size * 0.76 ? `${cls} far` : cls }, more); e.style.left = `${Math.max(0, Math.min(100, (x - from) / size * 100))}%`; e.style.top = `${Math.max(0, Math.min(100, (z - low) / size * 100))}%`; for (const [t, c] of text) e.append(Object.assign(document.createElement(t), { textContent: c })); root.append(e); return e }
  root.append(canvas)
  const at = (i, name) => i === here ? { cls: ' here', name, more: { disabled: true, ariaLabel: `${name}: you are here` } } : { cls: '', name, more: { onclick: () => go(i), ariaLabel: here < 0 ? `Show the way to ${name}` : `Fly to ${name}` } }
  for (const [key, i] of [...Object.entries(ISLES), ['sky', SKY]]) { const [east, south] = ASIDE[key] || [0, 0]; pin(i.x + east, i.z + south, 'p', key === 'sky' ? 'pin plain high' : 'pin plain', [['span', i.name]]) }
  marks.forEach((m, i) => { const { cls, name, more } = at(i, names[i]); pin(m.x, m.z, 'button', `pin tip${m.has ? ' has' : ''}${m.to ? ' to' : ''}${cls}`, [['b', i + 1], ['span', name]], more) })
  const gate = at(GATE, 'My projects'); pin(PORTAL.x + 3, PORTAL.z - 2, 'button', `pin tip gate${gate.cls}`, [['b', ''], ['span', gate.name]], gate.more)
  for (const [name, x, z] of REALMS) if (name) { const { title, sub } = LORDS[name]; pin(x, z, 'button', 'pin tip lord', [['span', title]], { type: 'button', ariaLabel: `${title}, ${sub}` }).prepend(face(name)) }
  crew.forEach(([x, z], i) => pin(x, z, 'p', 'pin golem', [['b', ''], ['span', i ? '' : `${crew.length} golem${crew.length === 1 ? '' : 's'}`]]))
  for (const p of people) pin(p.pos.x, p.pos.z, 'p', 'pin one', [['span', p.name]]).prepend(head(p.name))
  keepApart(root, '.plain', 'button.pin b, button.pin canvas')
  if (warp) {
    root.classList.add('warp'); root.title = 'Click anywhere to teleport'
    root.addEventListener('click', e => { if (!e.detail) return; e.stopPropagation(); e.preventDefault(); const box = canvas.getBoundingClientRect(); warp(from + (e.clientX - box.left) / box.width * size, low + (e.clientY - box.top) / box.height * size) }, true)   // detail 0: a key on a pin, which still does what the pin does
  }
  return root
}

/** The corner map: north is up, we are the arrow in the middle. Returns draw(pos, yaw, people, marks, crew). crew: [x, z] of every copper golem. marks: { x, z, has, to } the stations; the one we are led to stays at the rim. */
export function createMinimap(world) {
  const canvas = document.querySelector('#map canvas'), g = canvas.getContext('2d'), cells = [...document.querySelectorAll('#map b')]
  const size = canvas.width = canvas.height = ACROSS * DOTS
  let deep   // the colour of the open sea, which goes on past the edge of the picture
  g.imageSmoothingEnabled = false
  return (pos, yaw, people = [], marks = [], crew = []) => {
    if (!world.above) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = deep ??= `rgb(${world.above.getContext('2d').getImageData(1, 1, 1, 1).data.slice(0, 3)})`
    g.fillRect(0, 0, size, size)
    g.setTransform(DOTS, 0, 0, DOTS, size / 2 - pos.x * DOTS, size / 2 - pos.z * DOTS)
    if (Math.min(pos.x, pos.z, W - pos.x, W - pos.z) < ACROSS / 2) g.drawImage(world.outer, -ROAM, -ROAM)
    g.drawImage(world.above, 0, 0)
    g.fillStyle = '#e0342a'
    g.fillRect(SIGN.x - 1, SIGN.z - 1.5, SIGN.w + 2, 2)   // the wall with the big map
    g.fillStyle = '#b04cf0'
    g.fillRect(PORTAL.x - 1, PORTAL.z - 1, 8, 3)   // the gate to the projects
    for (const m of marks) if (m.to || Math.max(Math.abs(m.x - pos.x), Math.abs(m.z - pos.z)) < ACROSS / 2 - 3) {   // only what is near, and the next one at the rim
      const half = ACROSS / 2 - 4, k = m.to ? Math.min(1, half / Math.max(Math.abs(m.x - pos.x), Math.abs(m.z - pos.z), 1)) : 1, r = m.to ? 2.6 : 1.4
      diamond(g, pos.x + (m.x - pos.x) * k, pos.z + (m.z - pos.z) * k, r, m.has ? '#ffc24a' : m.to ? '#fff36b' : '#c78bff')
    }
    for (const [x, z] of crew) {   // whoever is far off is at the rim
      const dx = x + 0.5 - pos.x, dz = z + 0.5 - pos.z, k = Math.min(1, (ACROSS / 2 - 3) / Math.max(Math.abs(dx), Math.abs(dz), 1)), a = pos.x + dx * k, b = pos.z + dz * k
      g.fillStyle = '#000'; g.fillRect(a - 2, b - 2, 4, 4); g.fillStyle = '#ff8a4c'; g.fillRect(a - 1.4, b - 1.4, 2.8, 2.8)
    }
    for (const p of people) {   // their heads; who is farther off is at the rim, and paler
      const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z, k = Math.min(1, (ACROSS / 2 - 4) / Math.max(Math.abs(dx), Math.abs(dz), 1)), x = pos.x + dx * k, z = pos.z + dz * k
      g.globalAlpha = k < 1 ? 0.65 : 1
      g.fillStyle = '#000'; g.fillRect(x - 3.5, z - 3.5, 7, 7); g.drawImage(headOf(p.name), x - 3, z - 3, 6, 6)
    }
    g.globalAlpha = 1
    g.setTransform(1, 0, 0, 1, size / 2, size / 2)
    g.rotate(-yaw)
    g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath()
    g.lineWidth = 5; g.strokeStyle = '#000'; g.stroke()
    g.fillStyle = '#fff'; g.fill();
    [pos.x, pos.y + 0.01, pos.z].forEach((v, i) => { const s = String(Math.floor(v)); if (cells[i].textContent !== s) cells[i].textContent = s })
  }
}
