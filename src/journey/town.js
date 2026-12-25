// The maps of the drawn world: a small one in the corner, where north is up and we are the arrow in the middle, and the whole town, where one chooses the station to fly to. Both show who else is here.
import { lookOf } from '../world/looks.js'
import { INK, RED, drawChart, nameAt, outOf, paintTown, spotOn, streets, walls } from './chart.js'
import { WALL, titleOf } from './plan.js'
import { STOPS, stopAt } from '../world/stations.js'

const ACROSS = 74, DOTS = 4, SIDE = 1080, { abs, max, min } = Math   // the small map: metres from edge to edge, pixels to a metre; the large one: pixels
const looks = new Map(), scarf = name => { if (!looks.has(name)) looks.set(name, lookOf(name).mark); return looks.get(name) }
const arrow = (g, r) => { g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.4); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * 0.6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = RED; g.fill() }

/** open(): the large one is wanted; fly(i): somebody chose another station, see STOPS in stations.js. */
export function createTown({ manga, mates, make, open, fly }) {
  const sheet = (w, h = w) => { const c = make('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
  const reach = max(...streets.map(s => s.long)) + 8, [land, l] = sheet(2 * reach * DOTS), [small, g] = sheet(ACROSS * DOTS), name = make('span'), kbd = make('kbd', { textContent: 'M' }); kbd.dataset.pad = 'Up'
  l.setTransform(DOTS, 0, 0, DOTS, reach * DOTS, reach * DOTS); paintTown(l)
  const mini = make('button', { type: 'button', className: 'mini', hidden: true, ariaLabel: 'Map', onclick: e => { e.stopPropagation(); open() } }, small, make('b', {}, name, kbd))
  let far = [], page = null, beat = 0

  /** A point of the town that stands for a room: behind its wall. */
  const wallSpot = room => { const w = walls[room - 1]; return w && outOf(w.street, w.s * (WALL + 2), w.z) }
  const room = () => manga.inside ? manga.walls.indexOf(manga.inside.wall) + 1 : 0
  /** Everybody else: { id, name, room, x, z }. Who is where we are glides, of the others we hear once a second. */
  function people() {
    const here = room(), near = mates.list.map(m => ({ id: m.id, name: m.name, room: here, x: m.pos.x, z: m.pos.z }))
    return [...near, ...far.filter(o => !near.some(m => m.id === o.id))]
  }
  function corner() {
    const here = room(), { hero, streets: all } = manga, [x, z] = here ? wallSpot(here) : [hero.pos.x, hero.pos.z], half = ACROSS / 2
    const text = (here ? all[manga.inside.wall.street] : manga.street())?.name || 'The square'; if (name.textContent !== text) name.textContent = text
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9d9df'; g.fillRect(0, 0, small.width, small.width)
    g.setTransform(DOTS, 0, 0, DOTS, (half - x) * DOTS, (half - z) * DOTS); g.drawImage(land, -reach, -reach, 2 * reach, 2 * reach)
    for (const o of people()) {   // who is farther off is at the rim, and paler
      const [a, b] = o.room ? wallSpot(o.room) || [0, 0] : [o.x, o.z], k = min(1, (half - 5) / max(abs(a - x), abs(b - z), 1))
      g.globalAlpha = k < 1 ? 0.6 : 1
      for (const [r, c] of [[4.2, '#fff'], [3.5, INK], [1.9, scarf(o.name)]]) { g.fillStyle = c; g.beginPath(); g.arc(x + (a - x) * k, z + (b - z) * k, r, 0, 7); g.fill() }
    }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, half * DOTS, half * DOTS)
    if (!here) g.rotate(-hero.turn)
    arrow(g, 19)
  }
  const stations = ['The square', ...streets.map(s => s.name)]
  const put = (e, [u, v]) => { e.style.left = `${u * 100}%`; e.style.top = `${v * 100}%` }
  /** The people on the large one. Those in one room share a pin. */
  function pins() {
    const here = room(), rows = people(), seen = new Set(), { hero } = manga
    const show = (key, at, text, color, cls = '') => {
      seen.add(key); let e = page.pins.get(key)
      if (!e) { e = make('p', { className: `one ${cls}` }, make('i'), make('span')); page.pins.set(key, e); page.map.append(e) }
      put(e, at); e.classList.toggle('west', at[0] > 0.6 && text.length > 8); e.firstChild.style.background = color; if (e.lastChild.textContent !== text) e.lastChild.textContent = text; return e
    }
    const rooms = new Map()
    for (const o of rows) if (o.room) rooms.set(o.room, [...rooms.get(o.room) || [], o]); else show(o.id, spotOn(0, o.x, o.z), o.name, scarf(o.name))
    for (const [n, list] of rooms) if (walls[n - 1]) show(`room ${n}`, spotOn(n, 0, 0), `${list.map(o => o.name).join(', ')} in ${titleOf(n)}`, scarf(list[0].name))
    const us = show('us', spotOn(here, hero.pos.x, hero.pos.z), 'You', '', 'us'); us.firstChild.style.rotate = `${here ? 0 : -hero.turn}rad`
    for (const [key, e] of page.pins) if (!seen.has(key)) { e.remove(); page.pins.delete(key) }
    const text = rows.length ? `${rows.length} other ${rows.length === 1 ? 'player' : 'players'} here` : 'Nobody else is here right now'; if (page.count.textContent !== text) page.count.textContent = text
    stops(here)
  }
  /** The stations: from one of them one can fly to any other, from elsewhere to none. */
  function stops(room) {
    const { stop, hero: { pos } } = manga, near = stopAt(pos.x, pos.z, Infinity)
    const text = stop >= 0 ? `You are at ${stations[stop]}. Choose another station to fly there` : room ? 'You can only fly from station to station. Leave the room first' : `You can only fly from station to station. The nearest is ${stations[near]}, ${Math.round(Math.hypot(pos.x - STOPS[near][0], pos.z - STOPS[near][1]))} steps away`
    if (page.how.textContent !== text) page.how.textContent = text
    page.ways.forEach((b, i) => { const here = i === stop; b.disabled = stop < 0 || here; b.classList.toggle('here', here) })
  }
  return {
    mini,
    /** Who is in another room or on the streets while we are not: rows of [id, name, room, x, z]. */
    hear(rows) { far = rows.map(([id, name, room, x, z]) => ({ id, name, room, x, z })) },
    /** The large one, made anew each time. shut(): away with it. */
    page(shut) {
      const [paper, p] = sheet(SIDE); drawChart(p, SIDE)
      const map = make('div', { className: 'plan' }, paper), count = make('p', { role: 'status' })
      const how = make('span'), ways = stations.map((name, i) => {
        const b = make('button', { type: 'button', className: i === 1 ? 'way red' : i ? 'way' : 'way mid', textContent: name, onclick: e => { e.stopPropagation(); fly(i) } }), [u, v, left, above] = i ? nameAt(i - 1) : [...spotOn(0, 0, 0), 0.5, 0.5]
        put(b, [u, v]); b.style.translate = `${-100 * left}% ${-100 * above}%`; map.append(b); return b
      })
      page = { map, count, how, ways, shut, pins: new Map() }; pins()
      return make('div', { className: 'town' }, map, make('footer', {}, count, how, make('button', { type: 'button', textContent: 'Close', onclick: e => { e.stopPropagation(); shut() } })))
    },
    /** Each frame we are here. busy: a fight has begun, the large one goes. */
    tick(busy) { beat++; if (busy && page?.map.isConnected) page.shut(); if (!mini.hidden && beat % 2) corner(); if (page?.map.isConnected && beat % 6 === 0) pins() },
    reset() { far = []; page = null; mini.hidden = true },
  }
}
