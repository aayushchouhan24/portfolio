// The Hidden Leaf Village, the village of the lantern ninja under the cliff on the east coast: the seven who kept its first lantern look down on the roofs, carved out of the mountain (crag() in island.js). All of it is blocks: one can climb it, and dig.
import { CRAG, ISLES, browAt, hash } from './island.js'
import { DOME, GATE, HALL, WING, LOOKOUTS, LOTS, village } from './village.js'

const { abs, atan2, floor, hypot, max, min, round, sin, sqrt } = Math
export const HOME = ISLES.meadow.flat[0]
/** Who looks down on the village, from the left as one sees them from the gate: the seven who kept its first lantern. u: the middle of the face, how high it lies says browAt(). */
export const PEOPLE = [
  { u: 72, hood: true, veil: true, stern: 1 },   // the scout
  { u: 48, bun: true, shut: true, long: true },   // the healer, with two pins in her hair
  { u: 24, elder: true, beard: true, stern: 0.4 },   // the founder
  { u: 0, helm: true, stern: 1.2, tash: true },   // the captain, a flame on the helmet
  { u: -24, grin: true, crop: true, stern: 1 },   // the smith behind a mask with tusks
  { u: -48, kasa: true, braids: true, shut: true },   // the ferrywoman under a hat of straw
  { u: -72, bob: true, flower: true },   // the youngest, who lights the lamps
]
const bump = (x, y, a, b) => Math.exp(-((x / a) ** 2) - (y / b) ** 2), step = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
const BIG = 1.5, egg = (x, y, a, b, n = 2.4) => 1 - (abs(x) / a) ** n - (abs(y) / b) ** n
/** One of them, carved: how far the stone stands out at a point, i to the side and j up from the middle of the face, in blocks and parts of blocks, and how light it is. null beside the head. */
export function carved(who, i, j) {
  i /= BIG; j /= BIG; const s = abs(i); if (s > 12.5 || j > 15 || j < -16) return null
  let out = -9, tone = 1; const lay = (v, t = 1) => { if (v > out) { out = v; tone = t } }, strand = (k, w = 0) => 0.28 * sin(k * 3.4 + w)
  const jaw = 6.2 - max(0, -j - 1) * (who.bob || who.long || who.kasa ? 0.36 : 0.27), ball = egg(s, j, jaw, 8.6)
  lay(egg(s, j + 9, 3.4, 5, 2) > 0 ? 2.4 * sqrt(egg(s, j + 9, 3.4, 5, 2)) : -9, 0.86)   // the neck
  { const c = egg(s, j + 13.5, 8.5 - max(0, j + 12) * 0.7, 4.4, 2.6); if (c > 0 && who.hood) lay(2.2 + 2.2 * sqrt(c) + 0.35 * sin(j * 2.4 + s * 0.9), 0.92) }   // the collar, in folds
  if (hypot((s - 6.3) / 0.9, (j - 0.2) / 1.9) < 1 && !who.hood) lay(2 - 0.8 * bump(s - 6.3, j - 0.2, 0.4, 0.9), 0.95)
  if (ball > 0) {
    let f = 6.4 * sqrt(ball), t = 1; const e = s - 2.5, tilt = (who.stern || 0) * 0.3, brow = j - 2.5 - tilt * (s - 2.3) + 0.09 * e * e, eye = j - 1.15 - tilt * 0.4 * e
    f += 1.05 * bump(e, brow, 1.9, 0.55) - 1.5 * bump(e, eye, 1.6, 0.85) + 0.95 * bump(e, eye, 1.15, 0.5)
    if (abs(eye + (who.shut ? 0.3 - 0.14 * e * e : -0.42 + 0.16 * e * e)) < 0.24 && abs(e) < 1.5) { f -= 0.4; t = 0.45 } else if (!who.shut && hypot(e, eye) < 0.42) { f -= 0.3; t = 0.5 } else if (abs(brow) < 0.36 && abs(e) < 1.8) t = 0.68
    if (j < 2.6 && j > -2.2) f += (0.7 + 1.7 * step(2.6, -1.3, j)) * Math.exp(-((s / (0.62 + 0.5 * step(1.2, -1.5, j))) ** 2)); f += 0.55 * bump(s - 1.05, j + 1.6, 0.5, 0.5)   // nose
    f += 0.6 * bump(s - 3.7, j + 0.9, 1.3, 1) - 0.45 * bump(s - 2.5 + (j + 3) * 0.25, j + 2.9, 0.4, 1.2) + 0.6 * bump(i, j + 6.6, 1.6, 0.9)   // cheeks and chin
    const mouth = j + 4 + (who.stern ? 0.05 : -0.05) * s * s; if (s < 2.5) f += 0.6 * bump(0, mouth - 0.5, 1, 0.42) + 0.75 * bump(0, mouth + 0.55, 1, 0.45); if (s < 2.2 && abs(mouth) < 0.24) { f -= 0.5; t = 0.48 }
    if (who.elder) { f -= 0.35 * bump(0, (j - 4.6) % 1.1 - 0.5, 1, 0.2) * step(4.5, 2, s) * (j > 3.6 && j < 7); if (e > 1.6 && abs(abs(eye) - 0.7) < 0.2) f -= 0.3 }
    if (who.elder && abs(brow - 0.1) < 0.6 && abs(e) < 2) f += 0.6 + strand(i)
    if ((who.beard || who.tash) && abs(j + 2.9 + s * 0.22) < 0.6 && s < 3.4) { f += 1 + strand(i, j); t = 0.84 }
    if (who.beard && (j < -5 || s > 3.5 + max(0, j + 4) * 0.45 && j < -0.5)) { f += 0.8 + strand(i, j * 0.3); t = 0.86 }
    if (who.veil && j < 0.4 + 0.5 * bump(s, 0, 1.2, 1)) { f = 6.4 * sqrt(ball) + 0.8 + 1.1 * bump(s, j + 1, 1.5, 2.4) + 0.3 * sin(j * 2.1 + s * 0.7); t = 0.88 }   // cloth over mouth and nose
    if (who.grin && j < 0.9 - 0.25 * max(0, s - 2)) {   // a mask of iron: a wide mouth, teeth, two tusks
      f = 6.4 * sqrt(ball) + 1.1 + 1.6 * bump(s, j + 0.6, 1.1, 1.3); t = 0.8; const lip = j + 3.9 - 0.08 * s * s
      if (abs(lip) < 1 && s < 3.7) { f += abs(lip) < 0.72 ? abs(lip) < 0.16 || (s * 1.25 + 0.5) % 1 < 0.2 ? -0.9 : -0.1 : 0.6; t = abs(lip) < 0.72 ? abs(lip) < 0.16 || (s * 1.25 + 0.5) % 1 < 0.2 ? 0.42 : 1 : 0.74 } if (hypot((s - 3) / 0.5, (j + 2.9) / 1.6) < 1) { f += 1.4; t = 1 } if (abs(j + 1.2 + s * 0.5) < 0.2) f -= 0.4 }
    lay(f, t)
  }
  // hair and what they wear
  const cap = (w, h, from, thick = 1) => { const c = egg(s, j - 0.4, w, h); return c > 0 && j > from ? 6.6 * sqrt(c) + thick : -9 }
  if (who.beard && j < -4.5) { const c = egg(s, j + 8, 4.6 - max(0, -j - 9) * 0.42, 7.6, 2.2); if (c > 0) lay(3 + 3.2 * sqrt(c) + strand(i, j * 0.35), 0.88) }
  if (who.elder) { lay(cap(6.9, 9.4, 5.6 - (s / 5.2) ** 3 * 2.2) + strand(i, j * 0.3), 0.85); if (s > 5.2 && s < 7.6 && j < 4 && j > -7) lay(2.6 + strand(s * 1.6, j * 0.25), 0.84); const k = egg(i, j - 11, 2.2, 2); if (k > 0) lay(4 * sqrt(k) + strand(i), 0.84) }
  if (who.bun) { lay(cap(7.2, 9.6, 4.9 - 0.28 * s - (i > 0 ? 0 : 0.9)) + strand(i + j * 0.6), 0.8); const k = egg(i, j - 11, 3.1, 2.7, 2); if (k > 0) lay(5 * sqrt(k) + strand(hypot(i, j - 11)), 0.8); for (const d of [-1, 1]) { const g = i * 0.72 * d + (j - 11) * 0.7; if (abs(g) < 0.36 && hypot(i, j - 11) < 6 && j > 8) lay(2.6); if (hypot(i - d * 4.2, j - 15.2 + 0.1) < 0.9) lay(3) } }
  if (who.long && s > 4.9 && s < 7.9 && j < 4 && j > -12) lay(2.9 + strand(s * 1.5, j * 0.2) - 0.1 * max(0, -j - 6), 0.8)
  if (who.crop) lay(cap(6.8, 9.3, 4.6 - (s / 5) ** 4 * 2, 1) + 0.7 * sin(i * 2.2 + floor(j)) * sin(j * 2.2), 0.78)
  if (who.bob) { lay(cap(7.6, 9.8, 3.9, 1.3) + strand(i), 0.8); if (s > 4.6 && s < 7.7 - max(0, -j - 5) * 0.5 && j < 5 && j > -7.6) lay(4.6 - 0.35 * max(0, s - 5.5) + strand(s * 1.4), 0.8) }
  if (who.flower) { const d = hypot(i - 6, j - 5.4), a = Math.atan2(j - 5.4, i - 6); if (d < 2.3 + 0.7 * Math.cos(a * 5)) lay(d < 0.9 ? 7.4 : 6.6 - d * 0.3, d < 0.9 ? 0.6 : 1) }
  if (who.hood) { const c = egg(s, j - 0.8, 8.6, 11, 2.2), hole = egg(s, j - 0.2, 5.3, 6.2, 2.2); if (c > 0 && hole < 0) lay(3 + 5.2 * sqrt(c) + 0.9 * Math.exp(hole * 5) + 0.3 * sin(s * 1.7 - j * 0.5), 0.92); if (hole < 0.12 && hole > 0) tone = 0.5; const w = egg(s, j + 11, 9.5, 4.2, 2.6); if (w > 0) lay(4 + 2.6 * sqrt(w) + 0.5 * sin(j * 2 + i * 0.5), 0.92) }
  if (who.helm) { const c = cap(7.8, 10.4, 4.1, 1.5); if (c > 0) lay(c + (abs(s % 2.4 - 1.2) < 0.2 ? 0.45 : 0), 0.9); if (abs(j - 4) < 0.75 && s < 7.8) lay(7.6 - s * 0.42, 1); if (s > 5.8 && s < 9.2 + min(0, j + 6) * 0.4 && j < 4.5 && j > -8) lay(4.6 - (s - 5.8) * 0.5, 0.86)
    const up = j - 5.2, wide = up < 0 || up > 9.4 ? 0 : 2.7 * sin(Math.PI * (up / 9.4) ** 0.62) + 0.3; if (abs(i - 0.7 * sin(up * 0.7)) < wide) lay(9.6 - up * 0.3 - 0.5 * abs(i) + (hypot(i, (up - 2.6) / 1.5) < 1.1 ? -1 : 0), 1) }
  if (who.kasa) { const up = j - 3.2, wide = 11.8 * (1 - up / 8.6) ; if (up > -0.5 && up < 8.6 && s < min(11.8, wide + 0.3)) lay(9.8 - up * 0.72 - 3.4 * (s / 11.8) ** 2 + (abs(up % 1.5 - 0.2) < 0.22 ? -0.45 : 0) + 0.18 * sin(i / (1.1 - up / 9.5) * 2.4), up < 0.1 ? 0.7 : 0.97) ; else if (up <= -0.5 && up > -1.7 && ball > 0) tone = 0.55 }
  if (who.braids && s > 5.6 && j < 3 && j > -13) { const m = 6.9 + 0.2 * sin(j), w = 1.25 - max(0, -j - 11) * 0.4, d = abs(s - m) / w; if (d < 1) lay(2.6 + 2.2 * sqrt(1 - d * d) - 0.6 * (abs((j + (s - m) * 0.8 + 30) % 1.7 - 0.85) > 0.65), j < -10.6 && j > -11.4 ? 0.6 : 0.82) }
  return out < -5 ? null : [out * 1.2, tone]
}
const HIVES = [[33, 7], [-60, 20]], LAKE = { i: 47, k: -29, r: 9 }, SPRING = { i: -30, k: -11, r: 4.5 }
/** Where the hives stand in the world: [x, y, z]. */
export const BEES = HIVES.map(([i, k]) => [HOME.x + k + 0.5, HOME.y + 2.5, HOME.z - i + 0.5])
/** Whether a place lies behind the wall, by so much. */
const walled = (i, k, by) => { const s = max(0, abs(i) - 28) / 46; return s < 1 && k > 4 - 55 * sqrt(1 - s * s) + by }
/** Whether a column of the world is in the town: no cactus or cane grows there. */
export const inTown = (a, b) => a < HOME.x + 48 && walled(HOME.z - b, a - HOME.x, -12)
/** A place in the village as one of the world: to the left of the lane, away from the gate. */
export const spotOf = (i, k) => [HOME.x + k + 0.5, HOME.z - i + 0.5]
/** The village (village.js) and the ground it stands on, and the seven in the cliff. It is drawn with the gate in the north and the guardians in the south, and laid down a quarter turned: the gate looks west to the land, the shore east. */
export function leafVillage({ get: see, put: lay, top, hash, ID }) {
  const { x, z, y } = HOME, ground = (a, b) => top(x + b - z, z - a + x), spin = new Map(['ladder', 'chest', 'furnace', 'lit', 'vine', 'beda', 'bedb', 'doora', 'doorb'].flatMap(n => [3, 2, 0, 1].map((to, i) => [ID[n] + i, ID[n] + to])))
  const get = (a, h, b) => see(x + b - z, h, z - a + x), put = (a, h, b, id) => lay(x + b - z, h, z - a + x, spin.get(id) ?? id)
  const fill = (x0, y0, z0, x1, y1, z1, id) => { for (let h = y0; h <= y1; h++) for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { const is = typeof id === 'function' ? id(a, h, b) : id; if (is !== undefined) put(a, h, b, is) } }
  const drum = (a, b, y0, y1, w, id) => { for (let h = y0; h <= y1; h++) { const far = typeof w === 'function' ? w(h) : w, n = Math.ceil(far); for (let k = -n; k <= n; k++) for (let i = -n; i <= n; i++) { const d = hypot(i, k); if (d <= far) { const is = typeof id === 'function' ? id(i, h, k, far - d) : id; if (is !== undefined) put(a + i, h, b + k, is) } } } }
  const { home } = village({ x, y, z, put, get, hash, ID }), homes = []
  /** Whether a building, or the way around the mansion, is there. */
  const taken = (i, k, by = 0) => hypot(i - HALL.i, k - HALL.k) < HALL.r + 4 + by || hypot(abs(i) - WING[0], k - HALL.k - WING[1]) < 10 + by || hypot(i - DOME.i, k - DOME.k) < DOME.r + 3 + by || LOTS.some(([, a, b, w, d, [turn]]) => abs(i - a) < (turn ? d : w) / 2 + 1 + by && abs(k - b) < (turn ? w : d) / 2 + 1 + by) || [...LOOKOUTS, [GATE.side, GATE.k], [-GATE.side, GATE.k]].some(([a, b]) => abs(i - a) < 7 + by && abs(k - b) < 7 + by) || abs(i) < 19 + by && abs(k - GATE.k) < 5 + by || homes.some(([a, b, w]) => abs(i - a) < w + by && abs(k - b) < w + by)
  /** The way in from the west, over the river and through the gate up to the mansion, and the paths from door to door. */
  const crust = (a, b) => { let h = y + 1; while (h > 8 && [ID.air, ID.weed, ID.water, ID.poppy, ID.dandelion].includes(get(a, h, b))) h--; return h }, worn = [ID.grass, ID.dirt, ID.sand, ID.gravel]
  const pave = (a, b, edge) => { const n = hash(a, 64, b); return edge ? n < 0.5 ? ID.stonebricks : ID.mossycobblestone : n < 0.6 ? ID.cobblestone : ID.stonebricks }, lamp = (a, h, b) => { put(a, h + 1, b, ID.log); put(a, h + 2, b, ID.log); put(a, h + 3, b, ID.lantern) }
  {
    const wet = []; for (let k = -88; k < -54; k++) for (let i = -5; i <= 5; i++) if (ground(x + i, z + k) < 25) { wet.push(k); break }
    const west = wet[0] - 1, east = wet.at(-1) + 1, bed = (i, k, h, id) => { const a = x + i, b = z + k; fill(a, h + 1, b, a, h + 7, b, ID.air); for (let g = h - 1; g > h - 9; g--) { const was = get(a, g, b); if (g < h - 3 && was !== ID.air && was !== ID.water) break; put(a, g, b, id === ID.grass ? ID.dirt : ID.cobblestone) } put(a, h, b, id) }
    for (let k = west; k <= east; k++) for (let i = -5; i <= 5; i++) { const a = x + i, b = z + k, e = abs(i); fill(a, 27, b, a, 32, b, ID.air); if (k === west || k === east) { bed(i, k, 26, pave(a, b, e > 3)); continue } put(a, 26, b, e === 5 ? ID.log : ID.planks); if (e === 5) { put(a, 27, b, ID.fence); if ((k - west) % 5 === 1) { for (let g = 25; g > 8 && [ID.air, ID.water, ID.weed].includes(get(a, g, b)); g--) put(a, g, b, ID.log); put(a, 28, b, ID.lantern) } } }   // a bridge that lies on both banks
    // on the far bank the way winds off and wears out: it follows the land, loses stone after stone to the ground, and its sides slope instead of standing up
    const wild = [...worn, ID.sandstone, ID.stone], long = 30, thin = [ID.air, ID.water, ID.weed, ID.deadbush, ID.cactus, ID.sugarcane, ID.poppy, ID.dandelion], lies = (a, b) => { let h = 48; while (h > 8 && thin.includes(get(a, h, b))) h--; return h }   // what lies there now: the palace next door heaped sand on the land after it was measured
    for (let n = 1, h = 26; n < long; n++) {
      const k = west - n, c = round(sin(n / 6) * n / 7), g = lies(x + c, z + k); if (n % 2 === 0) h += Math.sign(max(25, g) - h); const wide = 4.4 - n / 9
      for (let i = c - 10; i <= c + 10; i++) {
        const a = x + i, b = z + k, was = lies(a, b), skin = get(a, was, b), off = max(0, abs(i - c) - wide + hash(a, 66, b) * 1.4), far = floor(off * 0.8), at = min(max(was, h - far), h + far); if (!wild.includes(skin)) continue
        const own = [ID.grass, ID.sand].includes(skin) ? skin : ID.sand; if (at !== was) { for (let u = at + 1; u <= was + 2; u++) put(a, u, b, u > 24 ? ID.air : ID.water); for (let u = was; u <= at; u++) put(a, u, b, u < at && own === ID.grass ? ID.dirt : own) }
        if (at < 25) continue; const left = 1.25 - n / long - off * 0.5, luck = hash(a, 67, b)
        if (luck < left) put(a, at, b, off > 0.6 || n > 14 ? luck < left * 0.45 ? ID.mossycobblestone : luck < left * 0.7 ? ID.gravel : ID.cobblestone : pave(a, b, off > 0)); else if (off > 1.5 && hash(a, 68, b) < 0.07) put(a, at + 1, b, own === ID.grass ? ID.weed : ID.deadbush)
      }
      if (n === 4 || n === 13) { const a = x + c + (n === 4 ? 6 : -5), u = lies(a, z + k); if (u > 24 && wild.includes(get(a, u, z + k))) { put(a, u + 1, z + k, ID.fence); put(a, u + 2, z + k, ID.fence); put(a, u + 3, z + k, ID.lantern) } }
    }
    for (let k = east - 9; k <= east; k++) for (const s of [-1, 1]) for (let i = 6; i <= 18 + round(sin(k * 0.8 + s) * 3 + hash(k, 69, s)); i++) if (ground(x + s * i, z + k) > 27) bed(s * i, k, 26 + (i > 14) + (i > 18), ID.grass)   // no bank stands in the way of the view
    // two broad steps up to the gate, banks of grass beside them
    for (let k = east + 1; k < GATE.k - 3; k++) { const rise = m => m > GATE.k - 7 ? y : m > GATE.k - 10 ? y - 1 : 26, h = rise(k), first = k === GATE.k - 6 || k === GATE.k - 9; for (let i = -17; i <= 17; i++) { const e = abs(i), a = x + i, b = z + k; if (e > 12 + round(sin(k * 0.9 + (i > 0)) * 1.5 + hash(k, 70, i > 0 ? 1 : 0) + (k - east) * 0.5)) continue; const lie = e > 7 ? rise(k + round(sin(i * 0.55) * 1.6)) : h; bed(i, k, lie, e < 7 ? first ? ID.stonestairs : pave(a, b, e === 6) : ID.grass); if (e > 7 && hash(a, 61, b) < 0.4) put(a, lie + 1, b, hash(a, 62, b) < 0.15 ? ID.leaves : ID.weed) } if ((k - east) % 4 === 2) for (const s of [-7, 7]) lamp(x + s, h, z + k) }
    // a board with a map of the village (game/gatesigns.js draws it) beside the gate
    { const k = z + GATE.k - 4; for (let i = 8; i <= 13; i++) for (let h = 1; h < 7; h++) put(x + i, y + h, k, h === 6 ? ID.clayslab : i === 8 || i === 13 ? ID.log : h > 1 ? ID.darkplanks : ID.air); for (const i of [7, 14]) put(x + i, y + 6, k, ID.clayslab) }
  }
  const inside = (i, k, by = 3) => walled(i, k, by), sandy = (a, b) => { const n = hash(a, 65, b); return n < 0.6 ? ID.sand : ID.sandstone }, paved = new Set(), key = (i, k) => i + k * 1000
  for (let k = -51; k <= 44; k++) for (let i = -73; i <= 73; i++) if (inside(i, k) && !taken(i, k) && ground(x + i, z + k) === y && get(x + i, y, z + k) === ID.sand) put(x + i, y, z + k, ID.grass)
  for (let k = GATE.k - 3; k < HALL.k - HALL.r; k++) for (let i = -5; i <= 5; i++) { const a = x + i, b = z + k; if (!worn.includes(get(a, y, b)) && get(a, y, b) !== ID.stonebricks) continue; put(a, y, b, abs(i) === 5 ? ID.mossycobblestone : k < GATE.k + 6 ? pave(a, b) : sandy(a, b)); paved.add(key(i, k)) }
  for (const k of [-44, -34, -26, -18, -10, -2]) for (const s of [-5, 5]) if (get(x + s, y + 1, z + k) === ID.air) { put(x + s, y + 1, z + k, ID.fence); put(x + s, y + 2, z + k, ID.lantern) }
  const step = (i, k, wide) => { for (let p = -wide; p <= wide; p++) for (let q = -wide; q <= wide; q++) { const u = round(i) + p, v = round(k) + q, a = x + u, b = z + v; if (taken(u, v, -1) || !inside(u, v) || ground(a, b) !== y || ![ID.grass, ID.dirt, ID.gravel].includes(get(a, y, b))) continue; put(a, y, b, sandy(a, b)); if ([ID.weed, ID.poppy, ID.dandelion].includes(get(a, y + 1, b))) put(a, y + 1, b, ID.air); paved.add(key(u, v)) } }
  const along = (way, each) => { for (let n = 1; n < way.length; n++) { const [[a, b], [c, d]] = [way[n - 1], way[n]], long = Math.ceil(hypot(c - a, d - b) * 2); for (let t = 0; t <= long; t++) each(a + (c - a) * t / long, b + (d - b) * t / long) } }
  // the school north of the mansion: two houses and a field behind a low wall of brick, its gate to the town
  const YARD = { i0: 36, i1: 62, k0: 18, k1: 42 }; for (const [i, k, w, d, front, r] of [[43, 36, 14, 9, [0, -1], 7], [40, 25, 8, 7, [-1, 0], 4]]) { home(i, k, w, d, front, true); homes.push([i, k, r]) }
  for (let k = YARD.k0; k <= YARD.k1; k++) for (let i = YARD.i0; i <= YARD.i1; i++) { const a = x + i, b = z + k, rim = i === YARD.i0 || i === YARD.i1 || k === YARD.k0 || k === YARD.k1; if (taken(i, k, -1) || ground(a, b) !== y) continue; if (rim) { if (k === YARD.k0 && abs(i - 47) < 2) { put(a, y, b, sandy(a, b)); continue } put(a, y, b, ID.stonebricks); put(a, y + 1, b, ID.brick); put(a, y + 2, b, (i + k) % 4 ? ID.clayslab : ID.brick); continue }
    if (i > 51 && k > 20 && k < 40) { put(a, y, b, i === 52 || i === 61 || k === 21 || k === 39 || k === 30 ? ID.sandstone : ID.sand); put(a, y + 1, b, ID.air) } else if (abs(i - 47) < 2 && k < 31) { put(a, y, b, sandy(a, b)); put(a, y + 1, b, ID.air) } }
  const yard = (i, k, r) => i > YARD.i0 - r - 1 && i < YARD.i1 + r + 1 && k > YARD.k0 - r - 1 && k < YARD.k1 + r + 1
  // the streets: two lanes beside the main one on either hand, ways across, and a ring about the mansion
  for (const [wide, ...way] of [[1, [23, -35], [23, 2], [18, 8]], [1, [23, -21], [39, -19]], [1, [39, -19], [39, 13], [47, 17]], [1, [22, 14], [38, 13]], [1, [-23, -33], [-23, 3], [-18, 8]], [1, [-23, -21], [-37, -21]], [1, [-23, 3], [-42, 3], [-43, 9]], [1, [-37, -22], [-42, -8], [-42, 3], [-53, 3], [-53, -16]], [0, [-53, 3], [-54, 24]]]) along(way, (i, k) => step(i, k, wide))
  for (let t = -2.4; t < 2.4; t += 0.02) step(23 * sin(t), HALL.k - 23 * Math.cos(t), 1)
  for (let t = 0; t < 6.3; t += 0.03) step(DOME.i + 18 * sin(t), DOME.k + 18 * Math.cos(t), 1)
  // water in a bed of stone: the lake with its islet, the canal from it past the gate and around the right hand, and a warm spring
  const wet = new Set(), flood = (i, k, bridge) => { const a = x + i, b = z + k, way = paved.has(key(i, k)); if (wet.has(key(i, k)) || taken(i, k) || !inside(i, k, 2) || ground(a, b) !== y) return; put(a, y + 1, b, ID.air); put(a, y, b, way && bridge ? ID.planks : ID.air); put(a, y - 1, b, ID.water); put(a, y - 2, b, ID.water); put(a, y - 3, b, ID.stonebricks); if (!way || !bridge) paved.delete(key(i, k)); wet.add(key(i, k)); for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const h of [y - 1, y - 2]) if ([ID.dirt, ID.sand, ID.air].includes(get(a + p, h, b + q))) put(a + p, h, b + q, ID.stonebricks) }
  along([[40, -31], [32, -38], [24, -39.5], [-12, -39.5], [-24, -36], [-36, -28], [-44, -14], [-48, 4], [-49, 34]], (i, k) => { for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) if (hypot(p, q) < 2.5) flood(round(i) + p, round(k) + q, true) })
  for (const { i: u, k: v, r } of [LAKE, SPRING]) for (let k = v - 11; k <= v + 11; k++) for (let i = u - 11; i <= u + 11; i++) if (hypot(i - u, k - v) + (hash(i >> 1, 83, k >> 1) - 0.5) * 1.6 < r && (r < 5 || hypot(i - u + 1, k - v - 1) > 2.6)) flood(i, k, false)
  const dry = (i, k, r) => { for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) if (wet.has(key(i + p, k + q)) || ground(x + i + p, z + k + q) !== y || get(x + i + p, y, z + k + q) !== ID.grass) return false; return true }, bees = (i, k, r) => HIVES.some(([a, b]) => abs(a - i) < r + 3 && abs(b - k) < r + 3)
  // small houses along every street, the door to the nearest, most roofs brown
  const CLAY = [ID.claytile, ID.clayslab], ROOFS = [...Array(8).fill(CLAY), [ID.cyan, ID.cyanslab]]
  const near = (i, k, r) => { let best = null, far = 12; for (const to of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = r; n < far; n++) if (paved.has(key(i + to[0] * n, k + to[1] * n))) { far = n; best = to } return best && [best, far] }
  for (const [w, d, r, reach] of [[9, 8, 4, 5], [7, 7, 3, 4], [7, 7, 3, 6], [7, 6, 3, 11]]) for (let k = -47; k <= 42; k++) for (let i = -70; i <= 70; i++) {
    if (abs(i) < 6 + r || !inside(i, k, r + 3) || bees(i, k, r) || yard(i, k, r) || r > 3 && hash(i, 88, k) < 0.95 || taken(i, k, r) || !dry(i, k, r)) continue
    const to = near(i, k, r); if (!to || to[1] > reach) continue; const [[p, q], far] = to; home(i, k, w, d, [p, q], hash(i, 82, k) < (w > 7 ? 0.75 : 0.4), ROOFS[floor(hash(i, 84, k) * 9)]); for (let m = r; m < far; m++) step(i + p * m, k + q * m, 0); homes.push([i, k, r + 1])
  }
  // gardens in what room is left: beds behind a low fence
  for (let k = -46; k <= 34; k += 2) for (let i = -68; i <= 68; i += 2) { if (abs(i) < 12 || !inside(i, k, 6) || hash(i, 85, k) < 0.4 || yard(i, k, 3) || bees(i, k, 3) || taken(i, k, 2) || !dry(i, k, 3)) continue; homes.push([i, k, 3]); const crop = [ID.wheat3, ID.carrots3, ID.potatoes3][floor(hash(i, 86, k) * 3)]; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const a = x + i + p, b = z + k + q, e = max(abs(p), abs(q)) === 2; put(a, y, b, e ? ID.grass : p ? ID.farmland : ID.water); put(a, y + 1, b, e ? p || q > 0 ? ID.fence : ID.air : p ? crop : ID.air) } }
  // lanterns on posts beside the streets
  for (const at of paved) { const k = round(at / 1000), i = at - k * 1000, a = x + i, b = z + k; if (hash(a, 87, b) > 0.03) continue; for (const [p, q] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (get(a + p, y, b + q) === ID.grass && get(a + p, y + 1, b + q) === ID.air && !taken(i + p, k + q)) { put(a + p, y + 1, b + q, ID.fence); put(a + p, y + 2, b + q, ID.lantern); break } }
  // a low wall of rough stone from the towers around both flanks
  for (const s of [-1, 1]) for (let t = 0; t < 110; t++) { const w = t / 110 * 1.45, i = round(s * (28 + 46 * sin(w))), k = round(4 - 55 * Math.cos(w)), a = x + i, b = z + k, g = ground(a, b); if (g < 25 || g > 34 || taken(i, k, -1)) continue; for (const [p, q] of [[0, 0], [1, 0], [0, 1]]) for (let h = ground(a + p, b + q); h <= g + 3 - (t % 6 > 2); h++) put(a + p, h, b + q, hash(a + p, h, b + q) < 0.3 ? ID.mossycobblestone : ID.stonebricks) }
  for (let n = 0; n < 14; n++) { const i = round(sin(n * 0.449 + 0.22) * 28), k = HALL.k + round(Math.cos(n * 0.449 + 0.22) * 28), a = x + i, b = z + k, g = crust(a, b); if (taken(i, k, -2) || get(a, g, b) !== ID.grass || get(a, g + 1, b) === ID.log) continue; put(a, g + 1, b, ID.log); put(a, g + 2, b, ID.fence); put(a, g + 3, b, ID.lantern) }
  // cherry trees
  for (const [i, k] of [[31, 15], [-29, 18], [46, 18], [-49, 4], [12, -45], [-13, -46], [-50, -14], [60, 14], [24, -40], [-26, -40], [-20, 36], [18, 37], [44, -34], [-62, 8]]) { const a = x + i, b = z + k, g = ground(a, b); if (get(a, g, b) !== ID.grass || taken(i, k, 1)) continue; fill(a, g + 1, b, a, g + 5, b, ID.log); drum(a, b, g + 4, g + 9, h => 4.7 - abs(h - g - 5.8) * 0.8, (p, h, q) => get(a + p, h, b + q) === ID.air ? hash(a + p, h, b + q) < 0.08 ? undefined : ID.cherry : undefined) }
  // hives on legs with flowers around them. The bees are in game/world.js
  for (const [i, k] of HIVES) { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { put(x + i + a, y, z + k + b, ID.grass); put(x + i + a, y + 1, z + k + b, (a || b) && hash(a + i, 66, b + k) < 0.6 ? hash(b, 67, a + i) < 0.5 ? ID.poppy : ID.dandelion : ID.air) } put(x + i, y + 1, z + k, ID.fence); put(x + i, y + 2, z + k, ID.hay); put(x + i, y + 3, z + k, ID.stoneslab) }
  // trees between the houses, and a wood behind them that joins the one under the cliff
  for (let i = -96; i <= 96; i += 4) for (let k = -64; k <= 52; k += 4) {
    const u = i + floor(hash(i, 71, k) * 3), v = k + floor(hash(i, 72, k) * 3), a = x + u, b = z + v, wood = k > 44, g = ground(a, b); if (taken(u, v, 2) || yard(u, v, 1) || abs(u) < 18 && v < 0 || get(a, g, b) !== ID.grass || hash(i, 73, k) > (wood || abs(u) > 72 ? 0.9 : 0.45)) continue
    let free = true; for (let p = -3; p <= 3; p++) for (let q = -3; q <= 3; q++) for (let h = 2; h < 8; h += 2) if (![ID.air, ID.leaves, ID.needles].includes(get(a + p, g + h, b + q))) free = false
    if (!free) continue; const tall = 6 + floor(hash(i, 74, k) * 4), pine = (wood || abs(u) > 72) && hash(i, 75, k) < 0.6, leaf = pine ? ID.needles : ID.leaves
    drum(a, b, g + (pine ? 3 : tall - 2), g + tall + 2, h => pine ? (g + tall + 3 - h) * 0.42 + 0.4 : 3.3 - abs(h - g - tall) * 0.75, (p, h, q) => get(a + p, h, b + q) === ID.air ? leaf : undefined); fill(a, g + 1, b, a, g + tall, b, ID.log)
  }
  // the seven, out of the wall: each block of a face stands as far out as the carving does there, and the rock behind it is filled up
  const open = id => id === ID.air || id === ID.leaves || id === ID.needles || id === ID.log || id === ID.cherry
  for (const who of PEOPLE) for (let j = -24; j <= 23; j++) for (let i = -19; i <= 19; i++) {
    const c = carved(who, i, j); if (!c || c[0] < 0) continue
    const h = round(browAt(abs(who.u))) + j, south = CRAG.z - who.u - i, t = c[1], from = CRAG.x - round(c[0]); if (h > 108) continue
    const skin = t < 0.56 ? ID.soulsand : t < 0.89 ? ID.cliffstone : ID.carvedstone
    for (let p = from; p < CRAG.x + 14 && (p < CRAG.x || open(see(p, h, south))); p++) lay(p, h, south, p < from + 2 ? skin : ID.carvedstone)
    for (let p = from - 1; p > CRAG.x - 15; p--) if (open(see(p, h, south))) lay(p, h, south, ID.air)   // no tree before a face
  }
  // water: from its spring it runs west down the pillars, straight down where they end, until it meets the river
  const fall = (east, south, wide, to) => { let level = top(east, south); for (let k = -wide; k <= wide; k++) lay(east + 1, level + 1, south + k, ID.water)
    for (let p = east; p > to; p--) { const g = min(level, top(p, south)); for (let k = -wide; k <= wide; k++) { for (let h = g + 1; h <= level + 1; h++) lay(p, h, south + k, ID.falls); for (let h = level + 2; h < level + 6; h++) if (see(p, h, south + k) !== ID.falls) lay(p, h, south + k, ID.air); for (let h = min(g, top(p, south + k)); h > g - 3; h--) if (open(see(p, h, south + k))) lay(p, h, south + k, ID.cliffstone); for (const e of [-1, 1]) if (abs(k) === wide && open(see(p, g + 1, south + k + e)) && g > 30) lay(p, g + 1, south + k + e, ID.cliffstone) } level = g; if (g <= 24) break } }
  for (const s of [-1, 1]) fall(CRAG.x + 12, CRAG.z + s * CRAG.falls, 2, CRAG.x - 14)
}
