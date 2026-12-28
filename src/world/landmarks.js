// Twelve great things along the road, one for each chapter of the story, no two alike. Plain data, run by the worker and the server.
import { PLACES as P } from './island.js'
import { SEA } from './spot.js'

const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math

/** Builds them all. Returns where the stand of each station goes: { id: [x, y, z] }. */
/** The keys of the giant macropad, low to high: whoever steps on one plays it (play.js). */
export const NOTES = ['neon', 'neonpink', 'yellow', 'orange', 'red', 'lilac', 'cyan', 'wool', 'pink', 'blue']
export function landmarks({ get, put, top, hash, ID }) {
  const of = (id, x, y, z) => typeof id === 'function' ? id(x, y, z) : id
  /** Everything between two corners. An id, or a function of the place that gives one (undefined: leave it). */
  const box = (x0, y0, z0, x1, y1, z1, id) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const b = of(id, x, y, z); if (b !== undefined) put(x, y, z, b) } }
  const line = ([a, b, c], [d, e, f], id, thick = 0) => { const n = max(1, Math.ceil(hypot(d - a, e - b, f - c) * 1.5)); for (let i = 0; i <= n; i++) { const t = i / n, x = round(a + (d - a) * t), y = round(b + (e - b) * t), z = round(c + (f - c) * t); box(x, y, z, x + thick, y + thick, z, id) } }
  /** A round slice. inner: hollow inside that far. */
  const disc = (x, y, z, r, id, inner = -1) => { for (let i = -Math.ceil(r); i <= r + 1; i++) for (let k = -Math.ceil(r); k <= r + 1; k++) { const far = hypot(i, k); if (far <= r + 0.3 && far > inner) { const b = of(id, x + i, y, z + k); if (b !== undefined) put(x + i, y, z + k, b) } } }
  const lamp = (x, y, z, high = 2) => { box(x, y, z, x, y + high - 1, z, ID.fence); put(x, y + high, z, ID.lantern) }
  const brick = (x, y, z) => hash(x, y, z) < 0.14 ? ID.cobblestone : ID.stonebricks
  const spots = {}

  { // ---- About me: Aayush, one block for every dot of him, with his hands down and his eyes on whoever lands
    const { x, y, z: pz } = P.start, z = pz - 3, b = (x0, y0, z0, x1, y1, z1, id) => box(x + x0, y + y0, z + z0, x + x1, y + y1, z + z1, id)
    disc(x, y, z + 2, 10, (i, _, k) => (hypot(i - x, k - z - 2) > 9 ? ID.gravel : (i + k) % 2 ? ID.stonebricks : ID.stone))
    b(-9, 1, -5, 8, 1, 4, ID.stonebricks); b(-8, 2, -4, 7, 2, 3, ID.purple); b(-8, 2, 3, 7, 2, 3, ID.neon)
    // his glasses and the sign on his chest are too fine for blocks: play.js draws them
    const trousers = (i, h, k) => hash(i, h, k) < 0.3 ? ID.stone : ID.gray, dark = (i, h, k) => hash(i, h, k) < 0.3 ? ID.fakecoalblock : ID.black
    for (const s of [-5, 1]) { b(s, 3, -2, s + 3, 3, 4, ID.wool); b(s, 4, -2, s + 3, 4, 3, ID.wool); b(s, 4, -2, s + 3, 4, -1, ID.black); b(s + 1, 5, 2, s + 2, 5, 2, ID.black); b(s, 5, -2, s + 3, 9, 1, trousers); b(s, 6, -2, s + 3, 6, 1, ID.stone) }
    b(-4, 10, -2, 3, 14, 1, trousers); b(-1, 10, 1, 0, 12, 1, ID.air); b(-1, 10, -2, 0, 11, 1, ID.air)   // legs apart
    for (const s of [-6, 5]) { b(s, 7, -1, s, 9, 0, trousers); b(s, 9, -1, s, 9, 0, ID.stone) }   // the pockets on the thighs
    b(-4, 15, -2, 3, 26, 1, dark); b(-1, 15, 1, 0, 25, 1, ID.wool); b(-1, 26, 1, 0, 26, 1, ID.skinny)   // the jacket, open over the shirt
    for (const s of [-4, 1]) { b(s, 15, 2, s + 2, 26, 2, dark); b(s, 15, 2, s + 2, 15, 2, ID.gray) }
    b(-4, 23, 2, -4, 23, 2, ID.ironblock); b(-3, 22, 2, -2, 22, 2, ID.ironblock)
    ;['..#.##..', '.#..#.#.', '#..##..#', '.#.#..#.', '..##.#..'].forEach((row, j) => [...row].forEach((d, i) => { if (d === '#') b(3 - i, 21 - j, -3, 3 - i, 21 - j, -3, ID.wool) }))   // </> on his back
    b(-4, 24, -4, 3, 26, -3, dark); b(-3, 23, -3, 2, 23, -3, ID.gray); b(-5, 27, -3, 4, 27, 0, dark)   // the hood
    // hands in his pockets: the elbows stand out, and back
    for (const s of [-1, 1]) { const arm = (from, y0, z0, wide, y1, z1, id) => s > 0 ? b(from, y0, z0, from + wide - 1, y1, z1, id) : b(-from - wide, y0, z0, -from - 1, y1, z1, id)
      arm(4, 24, -2, 4, 26, 1, dark); arm(4, 21, -2, 5, 23, 1, dark); arm(5, 18, -3, 5, 20, 1, dark); arm(5, 16, -2, 4, 17, 2, dark); arm(4, 14, -1, 4, 15, 2, ID.gray); arm(4, 12, 0, 3, 13, 2, ID.skinny); arm(4, 23, -2, 5, 23, 1, ID.ironblock); arm(5, 18, -3, 5, 18, 1, ID.ironblock) }
    b(-4, 27, -4, 3, 34, 3, ID.skinny)
    b(-4, 27, 0, 3, 27, 3, dark); b(-4, 28, 1, -4, 28, 3, dark); b(3, 28, 1, 3, 28, 3, dark); b(-3, 28, 3, -3, 28, 3, dark); b(2, 28, 3, 2, 28, 3, dark); b(-2, 29, 3, 1, 29, 3, dark); b(-1, 28, 3, 0, 28, 3, ID.brown)   // the beard, and the mouth in it
    b(-1, 30, 4, 0, 30, 4, ID.skinny)
    for (const s of [-5, 4]) { b(s, 30, -1, s, 31, 0, ID.skinny); b(s, 33, -4, s, 36, 3, dark); b(s, 32, -4, s, 32, 0, dark); b(s, 28, -4, s, 31, -2, dark) }
    b(-5, 27, -5, 4, 36, -5, dark); b(-4, 35, -4, 3, 36, 3, dark); b(-4, 37, -4, 3, 37, 3, dark)
    for (let i = -5; i <= 4; i++) b(i, [32, 33, 33, 34, 33, 34, 34, 33, 33, 32][i + 5], 4, i, 36, 4, dark)   // a fringe, longest at the temples
    for (let i = -4; i <= 3; i++) for (let k = -4; k <= 3; k++) if (hash(i, 9, k) < 0.45 && hypot(i + 0.5, k + 0.5) < 4) b(i, 38, k, i, 38, k, dark)
    spots.start = [x, y + 1, pz + 5]
  }

  { // ---- Off the screen: a red gate, a tower with three roofs, a deck over the pond among cherry trees
    const { x, y, z } = P.well
    const torii = (tx, tz, w, high, along) => {
      const at = (a, h, id, t = 0) => along ? box(tx, y + h, tz + a, tx + t, y + h, tz + a, id) : box(tx + a, y + h, tz, tx + a, y + h, tz + t, id)
      for (const s of [-w, w]) for (let h = 1; h <= high; h++) at(s, h, h === 1 ? ID.black : ID.red)
      for (let a = -w - 1; a <= w + 1; a++) at(a, high - 2, ID.red)
      for (let a = -w - 3; a <= w + 3; a++) { const up = abs(a) > w + 1 ? 1 : 0; at(a, high + up, ID.red); at(a, high + 1 + up, ID.black) }
      at(0, high - 1, ID.goldblock)
    }
    torii(x + 13, z, 4, 9, true); torii(x - 11, z - 7, 3, 7, true)
    const px = x + 1, pz = z - 9
    for (let n = 0; n < 3; n++) {
      const w = 4 - n, b = y + 1 + n * 5
      box(px - w, b, pz - w, px + w, b + 3, pz + w, (i, h, k) => { const ex = abs(i - px) === w, ez = abs(k - pz) === w; return ex && ez ? ID.red : !ex && !ez ? ID.air : n && h === b + 1 && (abs(i - px) + abs(k - pz) - w) % 2 === 0 ? ID.lamp : n ? h === b + 3 ? ID.red : ID.wool : h === b + 3 ? ID.red : ID.air })
      box(px - w - 2, b + 4, pz - w - 2, px + w + 2, b + 4, pz + w + 2, ID.black)
      for (const i of [-1, 1]) for (const k of [-1, 1]) { put(px + i * (w + 2), b + 5, pz + k * (w + 2), ID.black); put(px + i * (w + 2), b + 3, pz + k * (w + 2), ID.lantern) }
      box(px - w - 1, b + 4, pz - w - 1, px + w + 1, b + 4, pz + w + 1, n < 2 ? ID.planks : ID.black)
    }
    box(px, y + 16, pz, px, y + 19, pz, ID.goldblock); box(px - 4, y, pz - 4, px + 4, y, pz + 4, ID.planks); put(px, y + 1, pz, ID.campfire)
    const dx = x - 5, dz = z + 5   // the deck
    box(dx - 3, y, dz - 3, dx + 3, y, dz + 3, (i, _, k) => max(abs(i - dx), abs(k - dz)) === 3 ? ID.logx : ID.planks); box(dx + 3, y, dz - 1, dx + 9, y, dz + 1, ID.planks)
    for (const [i, k] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) { for (let h = y - 1; h > 15 && [ID.air, ID.water].includes(get(dx + i, h, dz + k)); h--) put(dx + i, h, dz + k, ID.log); lamp(dx + i, y + 1, dz + k, 1) }
    for (let i = -2; i <= 2; i++) { put(dx - 3, y + 1, dz + i, ID.fence); put(dx + i, y + 1, dz + 3, ID.fence) }
    spots.well = [dx, y + 1, dz]
  }

  { // ---- Toolbox: a windmill, an anvil and a pickaxe for giants
    const { x, y, z } = P.field, mx = x - 5, mz = z - 6
    for (let h = 1; h <= 16; h++) disc(mx, y + h, mz, 5 - h * 0.13, (i, _, k) => h < 5 ? brick(i, h, k) : h % 5 === 0 ? ID.log : ID.wool, h < 16 ? 3.9 - h * 0.13 : -1)
    for (let h = 0; h < 5; h++) disc(mx, y + 17 + h, mz, 4 - h, h % 2 ? ID.brick : ID.red)
    box(mx - 1, y + 1, mz + 3, mx + 1, y + 3, mz + 5, ID.air)
    for (const s of [-3, 3]) box(mx + s, y + 10, mz + 1, mx + s, y + 11, mz + 2, ID.lamp)
    const hz = mz + 6, hy = y + 13
    box(mx, hy, mz + 3, mx, hy, hz, ID.log); put(mx, hy, hz + 1, ID.goldblock)
    for (let n = 0; n < 4; n++) { const a = PI / 4 + n * PI / 2, c = cos(a), s = sin(a); for (let r = 1; r <= 12; r++) for (let w = 0; w < 4; w++) if (!w || r > 3) put(round(mx + c * r - s * w), round(hy + s * r + c * w), hz, w ? r % 4 === 3 || w === 3 ? ID.planks : ID.wool : ID.log) }
    line([x + 4, y + 1, z - 6], [x + 11, y + 11, z - 6], ID.brown, 1); box(x + 4, y + 1, z - 5, x + 5, y + 1, z - 5, ID.dirt)   // the pickaxe
    for (let t = -8; t <= 8; t += 0.5) { const l = hypot(7, 10), ux = 7 / l, uy = 10 / l, d = -t * t / 15; const px = x + 11 + uy * t + ux * d, py = y + 12 - ux * t + uy * d; box(round(px), round(py), z - 6, round(px) + 1, round(py) + (abs(t) < 5 ? 1 : 0), z - 5, abs(t) > 6.5 ? ID.cyan : ID.diamondblock) }
    const ax = x + 1, az = z + 11
    box(ax - 4, y + 1, az - 2, ax + 4, y + 1, az + 2, ID.gray); box(ax - 2, y + 2, az - 1, ax + 2, y + 3, az + 1, ID.gray); box(ax - 5, y + 4, az - 2, ax + 4, y + 5, az + 2, ID.gray); box(ax + 5, y + 5, az - 1, ax + 7, y + 5, az + 1, ID.gray)
    box(ax - 2, y + 6, az, ax + 2, y + 6, az, ID.neonpink)   // glowing iron
    disc(x + 3, y, z + 3, 3, ID.stonebricks)
    spots.field = [x + 3, y + 1, z + 3]
  }

  { // ---- Career: a high bridge over the fjord, a pair of pillars for every step of the way
    const { x } = P.bridge, y = 32, z0 = 90, z1 = 126, flags = [ID.lime, ID.cyan, ID.lilac, ID.orange, ID.red]
    for (let z = z0; z <= z1; z++) {
      const u = ((z - z0) % 9) / 9 * 2 - 1, pier = (z - z0) % 9 === 0, belly = pier ? 20 : floor(4 * (1 - sqrt(max(0, 1 - u * u)))) + 1
      for (let i = -3; i <= 3; i++) {
        for (let h = y - 1; h >= y - belly && h > 2; h--) { if (pier && h < SEA && ![ID.air, ID.water].includes(get(x + i, h, z))) break; put(x + i, h, z, brick(x + i, h, z)) }
        put(x + i, y, z, abs(i) === 3 ? ID.stonebricks : abs(i) < 2 ? ID.planks : ID.log); box(x + i, y + 1, z, x + i, y + 5, z, ID.air)
        if (abs(i) === 3 && z > z0 && z < z1) put(x + i, y + 1, z, pier ? ID.stonebricks : ID.fence)
      }
      if (pier) for (const s of [-4, 4]) { for (let h = top(x + s, z); h < y; h++) put(x + s, h, z, brick(x + s, h, z)); box(x + s, y, z, x + s, y + 6, z, ID.stonebricks); put(x + s, y + 7, z, ID.lamp); box(x + s, y + 3, z + 1, x + s, y + 5, z + 1, flags[4 - (z - z0) / 9]) }
    }
    const cx = x + 7, cz = 108   // a balcony in the middle
    for (let h = y - 5; h <= y; h++) disc(cx, h, cz, 5 - (y - h) * 0.8, h === y ? ID.planks : brick)
    for (let a = 0; a < 40; a++) { const i = round(cos(a / 20 * PI) * 5), k = round(sin(a / 20 * PI) * 5); if (i > -3) put(cx + i, y + 1, cz + k, ID.fence) }
    box(x + 3, y + 1, cz - 2, x + 4, y + 7, cz + 2, ID.air); box(x + 3, y, cz - 2, x + 5, y, cz + 2, ID.planks); lamp(cx + 4, y + 1, cz, 1)
    spots.bridge = [cx + 1, y + 1, cz]
  }

  { // ---- Sheryians: a classroom under the sky, with a board nobody can miss
    const { x, y, z } = P.gate, bz = z - 12, sz = z - 6
    box(x - 13, y + 1, bz, x + 13, y + 14, bz, (i, h) => i === x - 13 || i === x + 13 || h === y + 1 || h === y + 14 ? ID.orange : ID.black)
    box(x - 13, y + 1, bz - 1, x + 13, y + 14, bz - 1, ID.planks)
    const glyphs = ['...#.....#..#...', '..#.....#....#..', '.#......#.....#.', '#......#.......#', '.#.....#......#.', '..#...#......#..', '...#..#.....#...'], left = x - 8
    glyphs.forEach((row, r) => [...row].forEach((c, i) => { if (c === '#') box(left + i, y + 11 - r, bz + 1, left + i, y + 11 - r, bz + 1, i < 4 ? ID.neon : i > 10 ? ID.neon : ID.neonpink) }))
    for (const s of [-15, 15]) { for (let h = 1; h <= 12; h++) disc(x + s, y + h, bz, 1, ID.wool); box(x + s - 2, y + 13, bz - 2, x + s + 2, y + 13, bz + 2, ID.stonebricks); box(x + s - 1, y + 14, bz - 1, x + s + 1, y + 15, bz + 1, ID.lamp) }
    box(x - 10, y + 1, bz + 2, x + 10, y + 1, bz + 5, ID.planks); box(x - 10, y + 1, bz + 6, x + 10, y + 1, bz + 6, ID.slab)
    box(x - 6, y + 2, bz + 3, x - 5, y + 2, bz + 3, ID.bookshelf)
    disc(x, y, sz + 5, 14, (i, _, k) => k > bz + 6 ? hypot(i - x, k - sz) % 4 < 1 ? ID.stonebricks : undefined : undefined)
    for (const r of [8, 11, 14]) for (let a = 0; a <= 90; a++) { const t = a / 90 * PI, i = round(cos(t) * r), k = round(sin(t) * r * 0.95); if (abs(i) > 2 && k > 2) { put(x + i, y + 1, sz + k, ID.slab); if (abs(i) % 4 === 0) put(x + i, y + 1, sz + k, ID.planks) } }
    spots.gate = [x, y + 1, sz + 4]
  }

  { // ---- Systems: racks full of lights around a core of glass
    const { x, y, z } = P.hall, cz = z - 3
    disc(x, y, z, 11.5, (i, _, k) => hypot(i - x, k - z) > 10.4 ? ID.neon : (i + k) % 2 ? ID.black : ID.gray)
    for (const s of [-1, 1]) for (const k of [-8, -4, 0]) {
      const rx = x + s * (k === -8 ? 6 : 8), rz = z + k, high = 6 + (k + 8) % 3
      box(rx - 1, y + 1, rz - 1, rx + 1, y + high, rz, (i, h, c) => c === rz && h % 2 === 0 ? [ID.neon, ID.lime, ID.black, ID.black, ID.neonpink, ID.neon][floor(hash(i, h, c) * 6)] : ID.black)
      put(rx, y + high + 1, rz, ID.ironblock)
      line([rx, y, rz], [x, y, cz], k ? ID.blue : ID.orange)
    }
    for (let h = 1; h <= 15; h++) { disc(x, y + h, cz, 2.2, h === 1 || h === 15 ? ID.ironblock : ID.glass, h === 1 || h === 15 ? -1 : 1.5); disc(x, y + h, cz, 1.2, h > 1 && h < 15 ? ID.air : ID.ironblock); if (h > 1 && h < 15) for (const p of [0, PI]) put(round(x + cos(h * 0.8 + p)), y + h, round(cz + sin(h * 0.8 + p)), p ? ID.neonpink : ID.neon) }
    disc(x, y + 16, cz, 3.4, ID.gray); disc(x, y + 17, cz, 1.4, ID.neon)
    spots.hall = [x, y + 1, z + 4]
  }

  { // ---- 3D and shaders: a cube within a cube, floating over the highest point
    const { x, y, z } = P.summit
    disc(x, y, z, 7, (i, _, k) => { const r = hypot(i - x, k - z); return r > 6.2 ? ID.stonebricks : r > 4 && r < 5 ? ID.neon : ID.stone })
    const cube = (r, id) => { const cy = y + 9; for (let a = -r; a <= r; a++) for (const s of [-r, r]) for (const t of [-r, r]) { put(x + a, cy + s, z + t, id); put(x + s, cy + a, z + t, id); put(x + s, cy + t, z + a, id) } }
    cube(6, ID.neon); cube(3, ID.neonpink)
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) for (const n of [4, 5]) put(x + i * n, y + 9 + j * n, z + k * n, ID.lilac)
    spots.summit = [x, y + 1, z]
  }

  { // ---- Security: a fortress, and in its yard a lock as big as a house
    const { x, y, z } = P.mine, w = 13
    box(x - w, y + 1, z - w, x + w, y + 7, z + w, (i, h, k) => { const ex = w - abs(i - x), ez = w - abs(k - z), e = min(ex, ez); return e < 2 && h < y + 7 ? brick(i, h, k) : e === 0 && (i + k) % 2 === 0 ? ID.stonebricks : undefined })
    for (const i of [-w, w]) for (const k of [-w, w]) { for (let h = 1; h <= 11; h++) disc(x + i, y + h, z + k, 3, (a, b, c) => h > 6 && h < 9 && (a === x + i || c === z + k) ? ID.black : brick(a, b, c)); for (let h = 0; h < 5; h++) disc(x + i, y + 12 + h, z + k, 4 - h, ID.red) ; put(x + i, y + 17, z + k, ID.goldblock) }
    box(x - 4, y + 1, z + w - 2, x + 4, y + 9, z + w + 1, (i, h, k) => abs(i - x) < 3 && h < y + 6 ? ID.air : h === y + 9 ? (i + k) % 2 ? ID.stonebricks : undefined : brick(i, h, k))
    box(x - 2, y + 5, z + w, x + 2, y + 5, z + w, ID.fence); for (const s of [-4, 4]) box(x + s, y + 4, z + w + 2, x + s, y + 7, z + w + 2, ID.red)
    box(x - 11, y, z - 11, x + 11, y, z + w + 1, (i, _, k) => abs(i - x) < 2 || k === z + 2 ? ID.stonebricks : ID.gravel)
    const lz = z - 4
    box(x - 5, y + 1, lz - 1, x + 5, y + 8, lz + 1, (i, h) => (abs(i - x) === 5) && (h === y + 1 || h === y + 8) ? ID.air : ID.goldblock)
    box(x - 1, y + 4, lz + 2, x + 1, y + 6, lz + 2, ID.black); box(x, y + 2, lz + 2, x, y + 4, lz + 2, ID.black)
    for (let a = 0; a <= 40; a++) { const t = a / 40 * PI; box(round(x + cos(t) * 3.5), round(y + 10 + sin(t) * 4), lz - 1, round(x + cos(t) * 3.5), round(y + 10 + sin(t) * 4), lz, ID.ironblock) }
    for (const s of [-3, 4]) box(x + s, y + 9, lz - 1, x + s, y + 10, lz, ID.ironblock)
    for (const s of [-8, 8]) { box(x + s, y + 1, z + 4, x + s, y + 1, z + 4, ID.stonebricks); put(x + s, y + 2, z + 4, ID.lantern) }
    spots.mine = [x, y + 1, z + 3]
  }

  { // ---- AI: the head of a machine, sunk into the desert, awake
    const { x, y, z } = P.west, hz = z - 3
    box(x - 8, y - 1, hz - 6, x + 8, y + 12, hz + 6, (i, h, k) => { const a = abs(i - x), b = abs(k - hz), c = h - y - 5; return (a / 8.4) ** 4 + (b / 6.4) ** 4 + (c / 7.6) ** 4 > 1 ? undefined : hash(i, h, k) < 0.07 ? ID.rawironblock : h === y + 9 ? ID.gray : ID.ironblock })
    box(x - 6, y + 4, hz + 6, x + 6, y + 7, hz + 6, ID.black)
    for (const s of [-1, 1]) { box(x + s * 4 - 1, y + 5, hz + 6, x + s * 4 + 1, y + 6, hz + 6, ID.neon); for (let r = 0; r < 2; r++) for (let j = -2 + r; j <= 2 - r; j++) for (let k = -2 + r; k <= 2 - r; k++) if (abs(j) + abs(k) < 4) put(x + s * (9 + r), y + 5 + j, hz + k, ID.copperblock) }
    box(x - 3, y + 1, hz + 6, x + 3, y + 2, hz + 6, (i, h) => (i - x) % 2 ? ID.gray : ID.neonpink)
    box(x, y + 13, hz, x, y + 17, hz, ID.gray); box(x - 1, y + 18, hz - 1, x + 1, y + 19, hz + 1, ID.neonpink)
    ;[[9, 4], [11, 6], [13, 6], [15, 5]].forEach(([i, high], n) => { box(x + i, y - 1, z + 8, x + i, y + high, z + 9, (a, h) => (h - y) % 3 === 2 ? ID.gray : ID.ironblock); box(x + i, y + high, z + 10, x + i, y + high, z + 10, ID.ironblock) })   // a hand
    box(x + 7, y - 1, z + 10, x + 7, y + 2, z + 11, ID.ironblock)
    disc(x, y, z + 9, 3, ID.sandstone)
    spots.west = [x, y + 1, z + 9]
  }

  { // ---- Hardware: a circuit board to walk on
    const { x, y, z } = P.north
    box(x - 13, y, z - 11, x + 13, y, z + 11, (i, _, k) => { const e = abs(i - x) === 13 || abs(k - z) === 11; return e ? ID.goldblock : (i * 7 + k * 3) % 23 === 0 ? ID.ironblock : ID.lime })
    const track = (...p) => { for (let n = 1; n < p.length; n++) line([x + p[n - 1][0], y, z + p[n - 1][1]], [x + p[n][0], y, z + p[n][1]], ID.goldblock) }
    track([-4, -7], [-8, -7], [-8, -2], [-11, -2]); track([-4, -5], [-6, -5], [-6, 2], [-2, 2]); track([4, -7], [9, -7], [9, -3]); track([4, -5], [7, -5], [7, 2], [3, 2]); track([-1, -3], [-1, 1]); track([2, -3], [2, 0], [11, 0], [11, 8]); track([-11, 3], [-11, 9])
    box(x - 3, y + 1, z - 9, x + 3, y + 2, z - 4, (i, h, k) => h === y + 2 && i === x - 2 && k === z - 5 ? ID.wool : ID.black)   // the chip and its legs
    for (let i = -3; i <= 3; i += 2) for (const k of [-10, -3]) put(x + i, y + 1, z + k, ID.ironblock)
    for (let k = -9; k <= -4; k += 2) for (const i of [-4, 4]) put(x + i, y + 1, z + k, ID.ironblock)
    for (const [i, k, h, id] of [[-10, -6, 7, ID.blue], [-10, 5, 5, ID.purple], [11, -8, 9, ID.blue]]) { for (let j = 1; j <= h; j++) disc(x + i, y + j, z + k, 1.6, j === h ? ID.ironblock : j === h - 1 ? ID.black : id) }
    for (const [i, id] of [[8, ID.neon], [11, ID.neonpink]]) { box(x + i, y + 1, z - 3, x + i, y + 3, z - 3, ID.ironblock); box(x + i, y + 4, z - 3, x + i + 1, y + 6, z - 2, id) }
    box(x - 7, y, z + 3, x + 7, y, z + 9, ID.black)   // ten keys and a dial, flat, so one can walk on them
    const keys = NOTES.map(n => ID[n])
    keys.forEach((id, n) => { const i = x - 7 + n % 5 * 3, k = z + 4 + floor(n / 5) * 3; box(i, y, k, i + 1, y, k + 1, id) })
    for (let j = 1; j < 3; j++) disc(x + 10, y + j, z + 5, 1.2, j === 1 ? ID.gray : ID.ironblock)
    spots.north = [x, y + 1, z + 1]
  }

  { // ---- Open source: a ship under full sail, ready to leave with anybody
    const { x, z } = P.wreck, deck = 27, long = 15
    for (let k = -long; k <= long; k++) {
      const u = k > 0 ? k / long : k / long * 0.72, wide = 4.6 * sqrt(max(0, 1 - abs(u) ** 2.4))
      for (let h = 20; h <= deck + 1; h++) {
        const w = round(wide * min(1, 0.45 + (h - 20) * 0.11) + (k > 10 ? (h - 24) * 0.12 : 0)); if (w < 0) continue
        for (let i = -w; i <= w; i++) {
          const side = abs(i) === w || h === 20 || k === -long
          put(x + i, h, z + k, h === deck + 1 ? side && !(i === -w && abs(k) < 2) ? ID.fence : ID.air : h === deck ? side ? ID.logz : ID.planks : side ? h === deck - 1 ? ID.goldblock : h < 23 ? ID.brown : ID.planks : ID.air)
        }
      }
    }
    box(x - 3, deck + 1, z - long, x + 3, deck + 3, z - long + 5, (i, h, k) => abs(i - x) === 3 || k === z - long || k === z - long + 5 ? (h === deck + 2 && (i + k) % 2 ? ID.glass : ID.planks) : ID.air); box(x - 4, deck + 4, z - long, x + 4, deck + 4, z - long + 5, ID.brown); box(x, deck + 1, z - long + 5, x, deck + 2, z - long + 5, ID.air)
    for (const [k, high] of [[-6, 20], [7, 22]]) {
      box(x, deck + 1, z + k, x, deck + high, z + k, ID.log)
      for (const [h0, h1, w] of [[6, 12, 6], [14, 19, 4]]) { box(x - w - 1, deck + h1 + 1, z + k, x + w + 1, deck + h1 + 1, z + k, ID.logx); box(x - w, deck + h0, z + k + 1, x + w, deck + h1, z + k + 3, (i, h, c) => c - z - k === 1 + round(1.6 * sin((h - deck - h0) / (h1 - h0) * PI)) ? h0 === 6 && k > 0 && hypot(i - x, h - deck - 9) < 2.4 ? ID.orange : ID.wool : undefined) }
      box(x, deck + high + 1, z + k, x, deck + high + 1, z + k + 3, ID.orange); put(x, deck + high + 2, z + k, ID.goldblock)
    }
    line([x, deck + 1, z + long], [x, deck + 5, z + long + 7], ID.log); for (const s of [-3, 3]) lamp(x + s, deck + 1, z + 10, 1)
    for (let i = 204; i < x - 3; i++) for (let k = -2; k <= 2; k++) { if (top(i, z + k) >= deck) continue; put(i, deck, z + k, abs(k) === 2 ? ID.log : ID.planks); box(i, deck + 1, z + k, i, deck + 3, z + k, ID.air); if (abs(k) === 2 && i % 4 === 0) { for (let h = max(16, top(i, z + k)); h < deck; h++) put(i, h, z + k, ID.log); if (i % 8 === 0) lamp(i, deck + 1, z + k, 2) } }   // the pier
    spots.wreck = [x + 1, deck + 1, z]
  }

  { // ---- Say hello: a lighthouse at the end of the land
    const { x, y, z } = P.south, tz = z - 4
    for (let h = 1; h <= 17; h++) disc(x, y + h, tz, 4 - h * 0.09, floor((h - 1) / 3) % 2 ? ID.wool : ID.red, h < 17 ? 2.9 - h * 0.09 : -1)
    box(x - 1, y + 1, tz + 2, x + 1, y + 3, tz + 4, ID.air); put(x, y + 1, tz, ID.lantern)
    disc(x, y + 18, tz, 4.2, ID.stonebricks); disc(x, y + 19, tz, 4.2, ID.fence, 3.6)
    for (let h = 19; h <= 22; h++) { disc(x, y + h, tz, 2.4, ID.glass, 1.6); disc(x, y + h, tz, 1.4, ID.lamp) }
    for (let h = 0; h < 3; h++) disc(x, y + 23 + h, tz, 3.4 - h * 1.2, ID.red)
    disc(x, y, z + 4, 3.4, ID.planks); for (const s of [-3, 3]) lamp(x + s, y + 1, z + 6, 2)
    spots.south = [x, y + 1, z + 4]
  }
  return spots
}
