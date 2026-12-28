// The caves: great halls under the hills, each with something in it, wide passages between them and ramps that lead down from the light. Everything can be walked: no floor rises more than a block at a time, and nothing is lower than three.
import { hash, noise, smooth } from './island.js'
import { SEA } from './spot.js'

const { abs, ceil, floor, hypot, max, min, round, sqrt, PI, sin, cos } = Math, GRID = 50
/** Every hall, once the land is made: { x, y, z, r, theme, door: where one goes in, or null }. */
export const HALLS = []
export const THEMES = ['crystal', 'lava', 'mushroom', 'lake', 'ruin', 'hoard']

/** land: { top(x, z), kinds, clear(x, z): how far from roads and houses, bare, blocks, at, put(x, y, z, id), ID, W, soft(id) } */
export function dig({ top, kinds, clear, bare, blocks, at, put, ID, W, near, made }) {
  const NO = new Set(['sea', 'oni']), inside = (x, z) => x > 4 && z > 4 && x < W - 5 && z < W - 5
  /** The lowest ground near a column: what lies under it by four is never open to the sea or the air. */
  const low = (x, z) => { let l = 99; for (let i = -2; i <= 2; i += 2) for (let k = -2; k <= 2; k += 2) l = min(l, NO.has(kinds[x + i + (z + k) * W]) ? 0 : top(x + i, z + k)); return l }
  const air = (x, y, z) => { if (blocks[at(x, y, z)] !== ID.bedrock && !made(x, y, z) && !made(x, y + 1, z)) blocks[at(x, y, z)] = 0 }
  /** Rock under our feet, whatever was there. */
  const floorAt = (x, y, z) => { const c = at(x, y, z), b = blocks[c]; if (!b || b === ID.water || b === ID.lava || b === ID.gravel || b === ID.sand) blocks[c] = ID.stone }
  HALLS.length = 0
  for (let gz = 0; gz < W; gz += GRID) for (let gx = 0; gx < W; gx += GRID) for (let n = 0; n < 6; n++) {
    const x = floor(gx + 8 + hash(gx + n, 71, gz) * (GRID - 16)), z = floor(gz + 8 + hash(gx, 72, gz + n) * (GRID - 16)); if (!inside(x - 22, z - 22) || !inside(x + 22, z + 22)) continue
    let roof = 99, r = 11 + floor(hash(gx, 73, gz) * 6); for (let a = 0; a < 12; a++) for (const k of [0, 0.55, 1]) roof = min(roof, low(floor(x + cos(a * PI / 6) * r * k), floor(z + sin(a * PI / 6) * r * k)))
    if (roof < SEA + 1 || near(x, z)) continue
    HALLS.push({ x, y: 5 + floor(hash(gx, 74, gz) * 3), z, r, door: null, links: 0 }); break
  }
  HALLS.forEach((h, i) => h.theme = THEMES[i * 5 % THEMES.length])   // next to each other lie different ones
  for (const { x, y, z, r } of HALLS) for (let i = -r - 5; i <= r + 5; i++) for (let k = -r - 5; k <= r + 5; k++) {
    const a = x + i, c = z + k, d = hypot(i, k) / (r * (0.78 + 0.5 * noise(a / 9, y, c / 9))); if (d >= 1) continue
    const l = low(a, c) - 4, high = min(l, y + 3 + sqrt(1 - d * d) * (9 + 7 * noise(a / 8 + 40, 3, c / 8))); if (l < y + 4) continue
    floorAt(a, y, c); for (let h = y + 1; h <= high; h++) air(a, h, c)
    // stone that has grown from the roof, and what has grown to meet it
    if (d > 0.35 && hash(a, 75, c) < 0.035) { const long = 1 + floor(hash(a, 76, c) * 4); for (let h = 0; h < long; h++) if (high - h > y + 5) blocks[at(a, floor(high) - h, c)] = ID.stone; if (d > 0.6) for (let h = 1; h <= min(3, long); h++) blocks[at(a, y + h, c)] = ID.stone }
  }
  /** A passage: way(t) -> [x, y of the floor, z]. open: it may break through the ground. Dry runs only look whether there is room. */
  const bore = (way, long, wide, open, dry) => {
    const steps = max(1, ceil(long * 1.4)), list = Array.from({ length: steps + 1 }, (_, i) => way(i / steps).map(round))
    for (const [x, y, z] of list) { if (!inside(x - 5, z - 5) || !inside(x + 5, z + 5)) return false; const l = low(x, z); if (NO.has(kinds[x + z * W]) || (open ? l <= SEA || bare[x + z * W] || clear(x, z) < 7 : l - 4 < y + 4)) return false }
    /* houses, old walls and the like stand already: go round them */ for (const [x, y, z] of list) for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (let h = 0; h < 5; h++) if (y && made(x + i, y + h, z + k)) return false
    if (dry) return true
    const cells = new Map()   // each column once, with the floor of the place on the way nearest to it
    for (const [x, y, z] of list) for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) { const a = x + i, c = z + k, d = hypot(i, k) / (wide * (0.85 + 0.4 * noise(a / 5, 8, c / 5))), key = a + c * W, had = cells.get(key); if (d < 1 && !(had && had[1] <= d)) cells.set(key, [y, d]) }
    for (const [key, [y, d]] of cells) { const a = key % W, c = floor(key / W), t = top(a, c), high = y + 2.6 + sqrt(1 - d * d) * 2.6; if (!open && low(a, c) - 4 < y + 3) continue; if (y <= t) { const was = blocks[at(a, y, c)]; if (was) floorAt(a, y, c); else if (!blocks[at(a, y - 1, c)]) blocks[at(a, y, c)] = ID.stone } for (let h = y + 1; h <= high; h++) if (h <= t || open) air(a, h, c) }
    return true
  }
  const joined = new Set()
  HALLS.forEach((h, i) => { for (const o of HALLS.map((o, j) => [hypot(o.x - h.x, o.z - h.z), j]).filter(([d, j]) => j !== i && d < 105).sort((a, b) => a[0] - b[0]).slice(0, 3)) {
    const [d, j] = o, key = min(i, j) + ',' + max(i, j), b = HALLS[j]; if (joined.has(key)) continue
    for (const bend of [0.22, -0.22, 0.42, -0.42, 0]) { const mx = (h.x + b.x) / 2 - (b.z - h.z) * bend, mz = (h.z + b.z) / 2 + (b.x - h.x) * bend, way = t => [(1 - t) ** 2 * h.x + 2 * t * (1 - t) * mx + t * t * b.x, h.y + (b.y - h.y) * smooth(0.25, 0.75, t), (1 - t) ** 2 * h.z + 2 * t * (1 - t) * mz + t * t * b.z]; if (bore(way, d * 1.2, 2.9, false, true)) { bore(way, d * 1.2, 2.9, false); joined.add(key); h.links++; b.links++; break } }
  } })
  // down from the light: a ramp that turns a little, with a lantern at its mouth
  HALLS.forEach((h, i) => { for (let n = 0; n < 24 && !h.door; n++) for (const pitch of [0.42, 0.5]) {
    const a = (n * 7 % 24 + hash(i, 77, 3)) / 24 * 2 * PI, turn = n % 2 ? 0.012 : -0.012, spot = s => { const b = a + turn * s; return [h.x + cos(b) * s, h.z + sin(b) * s] }, from = h.r * 0.6; let long = 0; for (let s = from; s < 78; s++) { const [x, z] = spot(s).map(round); if (!inside(x, z)) break; if (h.y + (s - from) * pitch >= top(x, z)) { long = s; break } } if (!long) continue
    const way = t => { const s = from + (long - from) * t, [x, z] = spot(s); return [x, h.y + (s - from) * pitch, z] }
    const mouth = t => { const s = from + (long - from) * t; return s }, fits = Array.from({ length: 40 }, (_, q) => way(0.45 + q / 40 * 0.55)).every(([x, , z]) => bore(() => [x, 0, z], 0, 1, true, true)) && Array.from({ length: 90 }, (_, q) => way(q / 90).map(round)).every(([x, y, z]) => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (let h = 0; h < 5; h++) if (made(x + i, y + h, z + k)) return false; return hypot(x - h.x, z - h.z) < h.r * 1.4 || y + 2 >= top(x, z) || !!blocks[at(x, y + 1, z)] }) && Array.from({ length: 30 }, (_, q) => way(q / 30 * 0.45)).every(([x, y, z]) => { const [p, o] = [round(x), round(z)]; return inside(p, o) && low(p, o) > SEA - 1 })
    if (!fits || !mouth(1)) continue
    bore(way, long - from, 3, true); const [x, y, z] = way(0.99).map(round); h.door = [x, y + 1, z]
    for (const s of [0.4, 0.62, 0.82]) { const [p, q, o] = way(s).map(round), b = a + PI / 2; for (let k = 4; k > 1; k--) { const u = round(p + cos(b) * k), w = round(o + sin(b) * k); if (!blocks[at(u, q + 1, w)] && blocks[at(u, q, w)]) { put(u, q + 1, w, ID.lantern); break } } }
    break
  } })
  for (const h of HALLS) if (h.door || h.links) furnish(h)

  /** What there is to find. */
  function furnish({ x, y, z, r, theme }) {
    const free = (a, c) => !blocks[at(a, y + 1, c)] && !blocks[at(a, y + 2, c)] && blocks[at(a, y, c)], roofOf = (a, c) => { let h = y + 1; while (h < y + 20 && !blocks[at(a, h, c)]) h++; return h }
    const around = (n, near_, far, run) => { for (let i = 0; i < n; i++) { const t = i * 2.4 + hash(x, 80 + i, z) * 0.8, k = r * (near_ + (far - near_) * hash(x + i, 81, z)), a = round(x + cos(t) * k), c = round(z + sin(t) * k); if (free(a, c)) run(a, c, i) } }
    const disc = (R, run) => { for (let i = -ceil(R) - 1; i <= R + 1; i++) for (let k = -ceil(R) - 1; k <= R + 1; k++) { const d = hypot(i, k) + noise((x + i) / 4, 2, (z + k) / 4) * 2 - 1; if (d < R + 1) run(x + i, z + k, d) } }
    const chest = (a, c, h = y + 1) => { put(a, h - 1, c, ID.stonebricks); put(a, h, c, ID.chest) }
    /** Lamps under the roof, so that it is dim and never black. */
    const glow = (n, id) => around(n, 0.1, 0.8, (a, c) => { const h = roofOf(a, c); if (h < y + 19 && h > y + 4) { put(a, h - 1, c, id); if (hash(a, 82, c) < 0.5 && h > y + 6) put(a, h - 2, c, id) } })
    if (theme === 'crystal') {   // spires of light that stand in groups
      around(16, 0.25, 0.85, (a, c, i) => { const high = 2 + floor(hash(a, 83, c) * 5), id = [ID.packedice, ID.sealantern, ID.quartzblock, ID.purple][i % 4]; for (let h = 1; h <= high && y + h < roofOf(a, c) + h; h++) put(a, y + h, c, h === high && i % 2 ? ID.sealantern : id); for (const [p, q] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (hash(a + p, 84, c + q) < 0.7) for (let h = 1; h < high * 0.6; h++) if (!blocks[at(a + p, y + h, c + q)]) put(a + p, y + h, c + q, id) })
      glow(12, ID.sealantern); chest(x, z)
    } else if (theme === 'lava') {   // a lake of fire, an island in it and a bridge across
      disc(r * 0.6, (a, c, d) => { if (!blocks[at(a, y, c)]) return; const isle = hypot(a - x, c - z) < 2.6, bridge = abs(c - z) < 1.6; if (isle || bridge) { put(a, y, c, isle ? ID.obsidian : ID.netherbricks); put(a, y - 1, c, ID.basalt) } else if (d < r * 0.6) { put(a, y - 1, c, ID.basalt); blocks[at(a, y, c)] = ID.lava } else put(a, y, c, hash(a, 85, c) < 0.4 ? ID.magma : ID.basalt) })
      glow(5, ID.glowstone); chest(x, z)
    } else if (theme === 'mushroom') {
      disc(r * 0.95, (a, c) => { if (free(a, c)) { put(a, y, c, ID.mycelium); if (hash(a, 86, c) < 0.1) put(a, y + 1, c, hash(a, 87, c) < 0.5 ? ID.redmushroom : ID.brownmushroom) } })
      around(7, 0.25, 0.7, (a, c, i) => { const high = min(4 + floor(hash(a, 88, c) * 4), roofOf(a, c) - y - 3), id = i % 2 ? ID.redcap : ID.browncap; if (high < 3) return; for (let h = 1; h <= high; h++) put(a, y + h, c, ID.capstem); for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) if (abs(p) + abs(q) < 4) for (const h of abs(p) === 2 || abs(q) === 2 ? [high] : [high + 1]) if (!blocks[at(a + p, y + h, c + q)]) put(a + p, y + h, c + q, id); put(a + 1, y + high, c, ID.glowstone) })
      glow(8, ID.glowstone); chest(x, z)
    } else if (theme === 'lake') {   // still water that shines from below
      disc(r * 0.62, (a, c, d) => { if (!blocks[at(a, y, c)]) return; if (d < r * 0.62) { put(a, y - 2, c, hash(a, 89, c) < 0.12 ? ID.sealantern : ID.clay); blocks[at(a, y - 1, c)] = blocks[at(a, y, c)] = ID.water } else put(a, y, c, ID.clay) })
      disc(2.2, (a, c) => { put(a, y - 1, c, ID.mossycobblestone); put(a, y, c, ID.mossycobblestone) }); around(10, 0.75, 0.95, (a, c, i) => put(a, y + 1, c, i % 2 ? ID.brownmushroom : ID.lantern)); glow(9, ID.glowstone); chest(x, z)
    } else if (theme === 'ruin') {   // somebody lived down here once
      const old = (a, c) => hash(a, 90, c) < 0.4 ? ID.mossycobblestone : ID.stonebricks; disc(r * 0.55, (a, c) => { if (blocks[at(a, y, c)]) put(a, y, c, old(a, c)) })
      for (let i = 0; i < 8; i++) { const a = round(x + cos(i * PI / 4) * r * 0.5), c = round(z + sin(i * PI / 4) * r * 0.5), roof = roofOf(a, c), high = i % 3 === 1 ? 2 + floor(hash(a, 91, c) * 3) : roof - y - 1; for (let h = 1; h <= high; h++) put(a, y + h, c, h % 4 === 2 ? ID.stonebricks : old(a + h, c)); if (i % 3 === 1) put(a, y + high + 1, c, ID.lantern) }
      for (const [a, c] of [[x - 1, z], [x + 1, z]]) chest(a, c); put(x, y + 1, z, ID.lantern); around(8, 0.6, 0.95, (a, c, i) => put(a, y + 1, c, i % 3 ? ID.cobweb : ID.bookshelf)); glow(4, ID.glowstone)
    } else {   // what is left of something very large, and what it lay on
      for (let i = -3; i <= 3; i++) { const c = z + i * 2, w = 4 - abs(i) * 0.6; for (let t = 0; t <= 16; t++) { const a = round(x + cos(t / 16 * PI) * w), h = y + 1 + round(sin(t / 16 * PI) * (5 - abs(i) * 0.5)); if (!blocks[at(a, h, c)]) put(a, h, c, ID.quartzblock) } }
      disc(3, (a, c, d) => { if (!blocks[at(a, y + 1, c)]) { put(a, y + 1, c, hash(a, 92, c) < 0.75 ? ID.goldblock : ID.glowstone); if (d < 1 && !blocks[at(a, y + 2, c)]) put(a, y + 2, c, ID.goldblock) } }); chest(x + round(r * 0.5), z); glow(6, ID.glowstone)
    }
  }
}
