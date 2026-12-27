// What F3 is held for, as in Minecraft: hitboxes, the borders of the chunks, the switch between the modes, and the two columns of numbers.
import * as THREE from 'three'
import { H } from '../world/land.js'
import { boxesOf } from '../world/lords.js'

const $ = id => document.getElementById(id), PIECE = 16   // a chunk as everybody knows it; ours to draw are two by two of them
const MODES = [['creative', 'Creative Mode', 'grass'], ['survival', 'Survival Mode', 'iron_sword'], ['spectator', 'Spectator Mode', 'enderpearl']]
/** With F3 held: what each key does. The page shows it with F3 + Q. */
export const HELP = [['F3 + B', 'Show hitboxes'], ['F3 + C', 'Copy location as a /tp command'], ['F3 + D', 'Clear chat'], ['F3 + G', 'Show chunk borders'], ['F3 + H', 'Item ids in tooltips'], ['F3 + I', 'Copy what you look at'], ['F3 + N', 'Last mode and spectator, for operators'], ['F3 + F4', 'Choose the mode, for operators'], ['F3 + Q', 'Show this list']]

/** game: { mode, staff() }; icon(id) -> a picture; play(mode); say(text); line(text): into the chat; copy: { at(), aimed() } -> commands, or nothing. */
export function createDebug({ group, game, icon, play, say, line, clear, copy, toggle }) {
  const lines = (n, dash) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false })); m.frustumCulled = m.visible = false; group.add(m); return m }
  const MOST = 6000, boxes = lines(MOST), borders = lines(1200), red = [1, 0, 0], white = [1, 1, 1], blue = [0.1, 0.2, 1], yellow = [1, 1, 0], cyan = [0, 0.7, 0.7]
  let n = 0, into = null, was = '', used = false, pick = -1, last = 'creative'
  const seg = (a, b, c) => { if (n + 1 > into.geometry.attributes.position.count / 2) return; const { position, color } = into.geometry.attributes; position.setXYZ(n * 2, ...a); position.setXYZ(n * 2 + 1, ...b); color.setXYZ(n * 2, ...c); color.setXYZ(n * 2 + 1, ...c); n++ }
  const begin = m => { into = m; n = 0 }, end = () => { into.geometry.setDrawRange(0, n * 2); for (const k of ['position', 'color']) into.geometry.attributes[k].needsUpdate = true }
  const ring = (x, y, z, h, c) => { const p = [[x - h, y, z - h], [x + h, y, z - h], [x + h, y, z + h], [x - h, y, z + h]]; p.forEach((a, i) => seg(a, p[(i + 1) % 4], c)); return p }
  const cage = (x, y, z, h, tall, c) => { const low = ring(x, y, z, h, c), top = ring(x, y + tall, z, h, c); low.forEach((a, i) => seg(a, top[i], c)) }
  const body = b => {
    for (const { pos: p, half, tall } of boxesOf(b)) cage(p.x, p.y, p.z, half, tall, white)
    if (b.eye === undefined) return
    const { x, y, z } = b.pos, e = y + b.eye, c = Math.cos(b.pitch || 0); ring(x, e, z, b.half, red); seg([x, e, z], [x - Math.sin(b.yaw) * c * 2, e + Math.sin(b.pitch || 0) * 2, z - Math.cos(b.yaw) * c * 2], blue)
  }
  function chunk(cx, cz) {
    const x = cx * PIECE, z = cz * PIECE, E = PIECE
    begin(borders)
    for (let i = -1; i <= 2; i++) for (let k = -1; k <= 2; k++) if (i < 0 || k < 0 || i > 1 || k > 1) seg([x + i * E, 0, z + k * E], [x + i * E, H, z + k * E], red)
    for (let i = 0; i <= E; i += 2) { const c = i % E ? i % 4 ? yellow : cyan : blue; for (const s of [0, E]) { seg([x + i, 0, z + s], [x + i, H, z + s], c); seg([x + s, 0, z + i], [x + s, H, z + i], c) } }
    for (let y = 0; y <= H; y += 2) { const c = y % 16 ? y % 8 ? yellow : cyan : blue; seg([x, y, z], [x + E, y, z], c); seg([x + E, y, z], [x + E, y, z + E], c); seg([x + E, y, z + E], [x, y, z + E], c); seg([x, y, z + E], [x, y, z], c) }
    end()
  }
  const show = () => {
    $('modes').hidden = pick < 0; if (pick < 0) return
    $('modes').replaceChildren(Object.assign(document.createElement('b'), { textContent: MODES[pick][1] }), Object.assign(document.createElement('div'), {}), Object.assign(document.createElement('small'), { innerHTML: '[ <u>F4</u> ] Next' }))
    $('modes').children[1].append(...MODES.map(([, name, art], i) => { const b = document.createElement('i'); b.title = name; if (i === pick) b.className = 'on'; b.append(Object.assign(new Image(), { src: icon(art), alt: '' })); return b }))
  }
  const to = mode => { if (mode !== game.mode) { last = game.mode; play(mode) } }
  const allowed = () => game.staff() || (say('You do not have permission to change the mode'), false)
  const self = {
    hitboxes: false, borders: false, ids: false,
    /** F3 is down and another key joins it. Returns whether it means something. */
    key(code) {
      const flip = (k, text) => { self[k] = !self[k]; line(`[Debug]: ${text}: ${self[k] ? 'shown' : 'hidden'}`) }, put = (text, done) => text && navigator.clipboard?.writeText(text).then(() => line(`[Debug]: ${done}`), () => {})
      const does = { KeyB: () => flip('hitboxes', 'Hitboxes'), KeyG: () => flip('borders', 'Chunk borders'), KeyH: () => flip('ids', 'Advanced tooltips'), KeyD: clear, KeyC: () => put(copy.at(), 'Copied location to clipboard'), KeyI: () => put(copy.aimed(), 'Copied what you look at to clipboard'),
        KeyN: () => { if (allowed()) to(game.mode === 'spectator' ? last === 'spectator' ? 'creative' : last : 'spectator') }, KeyQ: () => { for (const [k, text] of HELP) line(`${k} = ${text}`) },
        F4() { if (!allowed()) return; pick = pick < 0 ? Math.max(0, MODES.findIndex(m => m[0] === (last === game.mode ? game.mode === 'creative' ? 'survival' : 'creative' : last))) : (pick + 1) % MODES.length; show() } }[code]
      if (!does) return false
      used = true; does(); return true
    },
    down() { used = false },
    /** F3 is let go: the mode that was chosen counts; with nothing else pressed it shows or hides the numbers. */
    up() { if (pick >= 0) { to(MODES[pick][0]); pick = -1; show() } else if (!used) toggle(); used = false },
    /** The page lost the keys: nothing is chosen. */
    drop() { pick = -1; used = true; show() },
    get choosing() { return pick >= 0 },
    /** Each frame. bodies() -> [{ pos, half, tall, eye, yaw, pitch, kind }]; at: where we stand. */
    draw(at, bodies) {
      boxes.visible = self.hitboxes; borders.visible = self.borders
      if (self.hitboxes) { begin(boxes); for (const b of bodies()) body(b); end() }
      if (self.borders) { const c = [Math.floor(at.x / PIECE), Math.floor(at.z / PIECE)]; if (String(c) !== was) { was = String(c); chunk(...c) } }
    },
    /** The cross becomes the three axes while the numbers are shown. */
    axes(on, yaw, pitch) {
      $('aim').classList.toggle('axes', on); if (!on) return
      const s = Math.sin(yaw), c = Math.cos(yaw), u = Math.sin(pitch), k = Math.cos(pitch); [[c, s * u], [0, k], [-s, c * u]].forEach(([x, y], i) => { const l = $('axes').children[i]; l.setAttribute('x2', x * 14); l.setAttribute('y2', -y * 14) })
    },
    /** left, right: lines, '' for a gap. */
    text(left, right) { for (const [id, all] of [['debug', left], ['debug2', right]]) $(id).replaceChildren(...all.filter(l => l || l === '').flatMap(l => [Object.assign(document.createElement('span'), { textContent: l }), '\n'])) },
  }
  return self
}
