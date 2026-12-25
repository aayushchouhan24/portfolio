import { head, headOf } from './head.js'
import { PORTAL, SIGN, VILLAGE } from '../world/spot.js'
import { GATE } from '../world/stations.js'
import { ISLES, ROADS, WIDE, follow, mainland } from '../world/island.js'
import { HAMLETS } from '../world/isles.js'
import { H, LEVEL } from '../world/land.js'

/** What the maps show of the world: blocks from the west, from the north, across. */
export const LAND = { from: 20, low: 7, size: 222 }, SEA = { from: 0, low: 0, size: WIDE }
const ACROSS = 56, DOTS = 4   // blocks from edge to edge, pixels to a block

const diamond = (g, x, z, r, color) => { for (const [s, c] of [[r + r / 3, '#000'], [r, color]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, z - s); g.lineTo(x + s, z); g.lineTo(x, z + s); g.lineTo(x - s, z); g.fill() } }
/** The road of the story as a line on a map: g draws in blocks. */
export function drawRoad(g, color, wide, dash) {
  g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; g.setLineDash(dash)
  g.beginPath()
  for (const way of ROADS.slice(0, -3)) { let first = true; follow(way, 2, (x, z) => { if (first) g.moveTo(x, z); else g.lineTo(x, z); first = false }) }
  g.stroke(); g.setLineDash([])
}
/** The whole island on one sheet: the road, the chapters by number and name, the gate, us and the others. here: the station we stand at, or -1: only from there one can fly. go(i): somebody chose a station; the gate is the last. */
export function bigMap(world, us, go, all = !mainland(us.pos.x, us.pos.z)) {   // all: the whole sea with every island, instead of the first one from near
  const { pos, yaw, people, marks, names, here, crew = [] } = us
  const root = document.createElement('div'), canvas = document.createElement('canvas'), K = all ? 2 : 4, { from, low, size } = all ? SEA : LAND, side = size * K, g = canvas.getContext('2d')
  root.className = here < 0 ? 'chart afoot' : 'chart'; canvas.width = canvas.height = side
  g.imageSmoothingEnabled = false
  // one sees the world through it: the land thinly, the sea barely
  const thin = Object.assign(document.createElement('canvas'), { width: size, height: size }), t = thin.getContext('2d')
  t.drawImage(world.above, -from, -low)
  const dots = t.getImageData(0, 0, size, size)
  for (let z = 0, o = 3; z < size; z++) for (let x = 0; x < size; x++, o += 4) { let y = H - 1; while (y > 0 && !world.get(x + from, y, z + low)) y--; dots.data[o] = LEVEL[world.get(x + from, y, z + low)] >= 0 ? 30 : 165 }
  t.putImageData(dots, 0, 0)
  g.drawImage(thin, 0, 0, side, side)
  g.setTransform(K, 0, 0, K, -from * K, -low * K); if (all) g.lineCap = 'round'
  drawRoad(g, '#0008', 3.4, []); drawRoad(g, '#ffe58a', 1.5, [3, 3.4])
  g.save(); g.translate(pos.x, pos.z); g.scale(4 / K, 4 / K); g.rotate(-yaw); g.beginPath(); g.moveTo(0, -5); g.lineTo(3.4, 3.6); g.lineTo(0, 1.8); g.lineTo(-3.4, 3.6); g.closePath(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore()
  const pin = (x, z, tag, cls, text, more) => { const e = Object.assign(document.createElement(tag), { className: x > from + size * 0.76 ? `${cls} far` : cls }, more); e.style.left = `${(x - from) / size * 100}%`; e.style.top = `${(z - low) / size * 100}%`; for (const [t, c] of text) e.append(Object.assign(document.createElement(t), { textContent: c })); root.append(e) }
  root.append(canvas, Object.assign(document.createElement('button'), { className: 'zoom', type: 'button', textContent: all ? 'First Island' : 'All Islands', onclick: () => root.replaceWith(bigMap(world, us, go, !all)) }))
  const at = (i, name) => i === here ? { cls: ' here', name, more: { disabled: true, ariaLabel: `${name}: you are here` } } : { cls: '', name, more: { onclick: () => go(i), ariaLabel: here < 0 ? `Show the way to ${name}` : `Fly to ${name}` } }
  if (!all) crew.forEach(([x, z], i) => pin(x, z, 'p', 'pin golem', [['b', ''], ['span', i ? '' : `${crew.length} golem${crew.length === 1 ? '' : 's'}`]]))
  for (const p of people) { pin(p.pos.x, p.pos.z, 'p', 'pin one', [['span', p.name]]); root.lastChild.prepend(head(p.name)) }
  if (all) {
    for (const i of Object.values(ISLES)) pin(i.x, i.z - (i.r < 32 ? 0 : i.r * 0.55), 'p', `pin plain${i.r < 32 ? ' small' : ''}`, [['span', i.name]])
    for (const h of HAMLETS) pin(h.x, h.z, 'p', 'pin plain small', [['span', 'Village']])
    pin(128, 60, 'p', 'pin plain', [['span', 'The first island']])
    return root
  }
  marks.forEach((m, i) => { const { cls, name, more } = at(i, names[i]); pin(m.x, m.z, 'button', `pin${m.has ? ' has' : ''}${m.to ? ' to' : ''}${cls}`, [['b', i + 1], ['span', name]], more) })
  const gate = at(GATE, 'My projects'); pin(PORTAL.x + 3, PORTAL.z - 2, 'button', `pin gate${gate.cls}`, [['b', ''], ['span', gate.name]], gate.more); pin(VILLAGE.x, VILLAGE.z + 12, 'p', 'pin plain', [['span', 'Village']])
  return root
}

/** The corner map: north is up, we are the arrow in the middle. Returns draw(pos, yaw, people, marks, crew). crew: [x, z] of every copper golem. marks: { x, z, has, to } the stations; the one we are led to stays at the rim. */
export function createMinimap(world) {
  const canvas = document.querySelector('#map canvas'), g = canvas.getContext('2d'), cells = [...document.querySelectorAll('#map b')]
  const size = canvas.width = canvas.height = ACROSS * DOTS
  g.imageSmoothingEnabled = false
  return (pos, yaw, people = [], marks = [], crew = []) => {
    if (!world.above) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#5b86a8'
    g.fillRect(0, 0, size, size)
    g.setTransform(DOTS, 0, 0, DOTS, size / 2 - pos.x * DOTS, size / 2 - pos.z * DOTS)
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
