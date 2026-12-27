// The buildings of the Hidden Leaf Village, after Aayush's own plans: the gate with its two towers, the round mansion, houses, the noodle shop, the tea house, the smithy, the clinic and the training dome. Called by leafvillage.js, which lays the ground and turns it all so that the gate looks west.
const { abs, atan2, floor, hypot, max, min, round, sqrt, PI } = Math
/** The crest: a paper lantern with its flame cut out. x, y from the middle, r: how far it reaches. */
export const crest = (x, y, r) => { const a = abs(x) / r * 3.5, b = y / r * 3.5, up = abs(b); return up > 3.6 ? false : up > 2.5 ? a < 0.7 : up > 1.55 ? a < 1.6 : a < 2.6 && (b > 1.2 || a > (b > 0.6 ? 0.65 : 1.15)) }
/** Where they stand: [what, to the left as one comes in, away from the middle to the mountain, how wide, how deep, where the front looks: [i, k]]. */
export const LOTS = [['noodles', 12, -11, 14, 12, [-1, 0]], ['tea', -13, -12, 16, 16, [1, 0]], ['clinic', -36, 21, 20, 16, [1, 0]], ['smithy', -61, 3, 18, 12, [1, 0]]]
export const HALL = { i: 0, k: 24, r: 18 }, WING = [17, 4], DOME = { i: 56, k: 0, r: 13 }, GATE = { k: -50, side: 22 }, LOOKOUTS = [[30, 37]]
/** at: [x, y, z] of the middle, put and get in its own frame: +x left, +z to the mountain. hash, ID. */
export function village({ x, y, z, put: set, get, hash, ID }) {
  const { air: AIR, log: WOOD, darkplanks: DARK, planks: FLOOR, wool: WHITE, claytile: ROOF, clayslab: HALF, stonebricks: BRICK, cobblestone: COB, mossycobblestone: MOSS, fence: RAIL, lantern: LAMP, glowstone: GLOW, glass: GLASS } = ID
  const rock = (a, h, b) => { const n = hash(a, h + 40, b); return n < 0.14 ? COB : n < 0.24 ? MOSS : BRICK }
  const loose = id => !id || id === ID.water || id === ID.leaves || id === ID.needles || id === ID.log || id === ID.weed
  /** A place of its own: across from the left corner as one looks at the front, up from the ground, in from the front. Clears the air, and founds it. */
  const lot = (i, k, w, d, [fi, fk], tall = 24, [ROOF, HALF] = [ID.claytile, ID.clayslab], pad = 2) => {
    const D = [-fi, -fk], R = [-D[1], D[0]], at = (p, q) => [x + round(i + R[0] * (p - (w - 1) / 2) + D[0] * (q - (d - 1) / 2)), z + round(k + R[1] * (p - (w - 1) / 2) + D[1] * (q - (d - 1) / 2))]
    const put = (p, h, q, id) => { const [a, b] = at(p, q); set(a, y + h, b, id) }, see = (p, h, q) => { const [a, b] = at(p, q); return get(a, y + h, b) }
    const box = (p0, h0, q0, p1, h1, q1, id) => { for (let h = h0; h <= h1; h++) for (let q = q0; q <= q1; q++) for (let p = p0; p <= p1; p++) { const is = typeof id === 'function' ? id(p, h, q) : id; if (is !== undefined) put(p, h, q, is) } }
    /** What hangs on a wall or has a face, turned to [across, in]. */
    const to = (id, r, n) => { const a = R[0] * r + D[0] * n, b = R[1] * r + D[1] * n; return id + (a > 0 ? 0 : a < 0 ? 1 : b > 0 ? 2 : 3) }
    box(-pad, 1, -pad, w - 1 + pad, tall, d - 1 + pad, AIR); box(-pad, 0, -pad, w - 1 + pad, 0, d - 1 + pad, ID.grass); box(-pad, -4, -pad, w - 1 + pad, -1, d - 1 + pad, (p, h, q) => loose(see(p, h, q)) ? ID.dirt : undefined); box(0, -5, 0, w - 1, 0, d - 1, (p, h, q) => { const [a, b] = at(p, q); return rock(a, h, b) })
    const walls = (p0, q0, p1, q1, h0, n, low = WHITE) => box(p0, h0, q0, p1, h0 + n - 1, q1, (p, h, q) => {
      const e = p === p0 || p === p1, f = q === q0 || q === q1, u = h - h0; if (!e && !f) return AIR
      const s = e ? q - q0 : p - p0, long = e ? q1 - q0 : p1 - p0, m = s % 4; if (e && f || u === n - 1 || !m && long - s > 2) return WOOD
      return u && u < n - 1 && m === 2 && long - s > 1 ? GLASS : u ? WHITE : low })
    const floorAt = (p0, q0, p1, q1, h) => box(p0, h, q0, p1, h, q1, FLOOR), climb = (p, q, h0, h1) => { for (let h = h0; h <= h1; h++) put(p, h, q, to(ID.ladder, 0, -1)) }
    const door = (p, h, q, wide = 1) => box(p, h, q, p + wide - 1, h + 1, q, AIR)
    /** Eaves around a wall: a slope of half steps. */
    const eaves = (p0, q0, p1, q1, h, out = 2) => box(p0 - out, h - 1, q0 - out, p1 + out, h + 1, q1 + out, (p, u, q) => { const a = max(p0 - p, p - p1), b = max(q0 - q, q - q1), e = max(a, b); if (e < 1) return; const top = h * 2 + 2 - e, lies = floor(top / 2); return u === lies - (top % 2 ? 0 : 1) ? top % 2 ? HALF : ROOF : undefined })
    /** A gable along the front, white between dark beams at its ends, a thin edge, then even steps up to the ridge. */
    const gable = (p0, q0, p1, q1, h) => { const mid = floor((q1 - q0) / 2); for (let n = 0; n <= mid; n++) { for (const q of [q0 + n, q1 - n]) { if (n) box(p0, h + n - 1, q, p1, h + n - 1, q, ROOF); box(p0, h + n, q, p1, h + n, q, n === mid ? ROOF : HALF) }
      if (n) for (const p of [p0 + 1, p1 - 1]) box(p, h + n - 1, q0 + n + 1, p, h + n - 1, q1 - n - 1, (_, u, q) => q === q0 + n + 1 || q === q1 - n - 1 || abs(q - (q0 + q1) / 2) < 1 ? WOOD : WHITE) } }
    const hip = (p0, q0, p1, q1, h) => { for (let n = 0; p0 + n <= p1 - n && q0 + n <= q1 - n; n++) box(p0 + n, h + n, q0 + n, p1 - n, h + n, q1 - n, (p, _, q) => p === p0 + n || p === p1 - n || q === q0 + n || q === q1 - n || p1 - p0 - n * 2 < 3 ? ROOF : undefined) }
    const rail = (p0, q0, p1, q1, h) => box(p0, h, q0, p1, h, q1, (p, _, q) => p === p0 || p === p1 || q === q0 || q === q1 ? RAIL : undefined)
    const flag = (p, h, q, color, sign, r = 3) => box(p - r, h - r, q, p + r, h + r, q, (a, u) => crest(a - p, u - h, r + 0.4) ? sign : color)
    return { at, put, see, box, to, walls, floorAt, climb, door, eaves, gable, hip, rail, flag }
  }
  const BUILD = {
    // a small one: one or two storeys, each a little smaller than the one below, eaves between them
    home({ put, box, walls, floorAt, eaves, gable, to }, w, d, two) {
      const m = w >> 1, e = w - 3, back = d - 3, school = w > 12, sleep = h => { put(2, h, back, to(ID.beda, 1, 0)); put(3, h, back, to(ID.bedb, 1, 0)) }
      walls(1, 1, w - 2, d - 2, 1, 4, DARK); floorAt(2, 2, e, back, 0); put(m, 0, 3, ID.red); put(m, 1, 1, to(ID.doora, 0, -1)); put(m, 2, 1, to(ID.doorb, 0, -1)); put(m + 1, 3, 0, LAMP); put(m, 4, d >> 1, LAMP)
      if (two) { eaves(1, 1, w - 2, d - 2, 5, 1); floorAt(1, 1, w - 2, d - 2, 5); walls(1, 1, w - 2, d - 2, 6, 4); gable(0, 0, w - 1, d - 1, 10); for (let h = 1; h < 6; h++) put(e, h, back, to(ID.ladder, 0, -1)); put(m, 9, d >> 1, LAMP); if (!school) sleep(6); put(2, 6, 2, to(ID.chest, 1, 0)); put(e, 6, 2, ID.bookshelf) } else gable(0, 0, w - 1, d - 1, 5)
      if (school) { for (const h of [1, 6]) { for (let p = 4; p < w - 4; p += 2) for (const q of [3, 5]) if (q < back && p !== m) put(p, h, q, ID.slab); box(4, h + 1, back, w - 5, h + 2, back, ID.black); put(2, h, back, ID.bookshelf) } return }
      put(2, 1, 2, ID.bookshelf); put(e, 1, 2, ID.table); if (two) { put(2, 1, back, to(ID.furnace, 0, -1)); if (d > 7) put(2, 1, back - 1, to(ID.chest, 1, 0)) } else { sleep(1); put(e, 1, back, to(ID.chest, 0, -1)) }
    },
    // open on three sides: counter, stools, a kitchen at the back, blue cloth under the eaves; a stall beside it
    noodles({ put, box, walls, eaves, gable, to }) {
      for (const p of [1, 7, 12]) for (const q of [1, 10]) box(p, 1, q, p, 4, q, WOOD); box(1, 1, 9, 12, 4, 10, (p, h, q) => q === 10 ? h === 4 || p % 11 === 1 ? WOOD : WHITE : AIR)
      box(2, 1, 4, 11, 1, 8, (p, _, q) => q === 4 || p === 2 || p === 11 && q < 8 ? DARK : AIR); box(3, 2, 4, 10, 2, 4, p => p % 3 ? undefined : ID.stoneslab); for (let p = 3; p < 11; p += 2) put(p, 1, 2, ID.slab)
      for (const p of [4, 5]) put(p, 1, 9, to(ID.lit, 0, -1)); put(7, 1, 9, ID.campfire); put(9, 1, 9, to(ID.chest, 0, -1)); box(3, 3, 9, 10, 3, 9, p => p % 2 ? ID.stoneslab : undefined)
      box(0, 5, 0, 13, 5, 11, WOOD); box(1, 4, 0, 12, 4, 0, p => p % 3 === 1 ? ID.blue : p % 3 === 2 ? ID.blue : WHITE); gable(-1, -1, 14, 12, 5); for (const p of [3, 10]) { put(p, 4, 3, LAMP); put(p, 4, 7, LAMP) }
      for (const p of [-1, 14]) { box(p, 1, -1, p, 3, -1, RAIL); put(p, 4, -1, LAMP) }
    },
    // eight-sided, a terrace with a lookout on the roof, a yellow awning over red cushions
    tea({ put, box, climb, door, to }) {
      const c = 7.5, oct = (p, q) => max(abs(p - c), abs(q - c), (abs(p - c) + abs(q - c)) / 1.42), ring = (r, h0, h1, id) => box(-1, h0, -1, 16, h1, 16, (p, h, q) => { const d = oct(p, q); return d <= r ? id(p, h, q, r - d) : undefined })
      const shell = (r, h0) => ring(r, h0, h0 + 3, (p, h, q, in_) => { if (in_ >= 1) return AIR; const u = h - h0, turn = round(atan2(p - c, q - c) * 6); return u === 3 || turn % 4 === 0 ? WOOD : u === 0 ? DARK : abs(turn % 4) === 2 ? GLASS : WHITE })
      ring(6.6, 0, 0, () => FLOOR); shell(6.6, 1); ring(8.6, 5, 5, (p, h, q, in_) => in_ < 1.1 ? HALF : in_ < 2.2 ? ROOF : FLOOR); ring(7.5, 6, 6, (p, h, q, in_) => in_ < 1.6 ? HALF : undefined); shell(5.6, 6); ring(7.4, 10, 10, (p, h, q, in_) => in_ < 1.8 ? ROOF : FLOOR); ring(5.8, 11, 11, (p, h, q, in_) => in_ < 1 ? RAIL : AIR)
      box(6, 11, 6, 9, 13, 9, (p, h, q) => p > 6 && p < 9 && q > 6 && q < 9 ? AIR : DARK); box(5, 14, 5, 10, 14, 10, (p, h, q) => p > 5 && p < 10 && q > 5 && q < 10 ? ROOF : HALF); box(6, 15, 6, 9, 15, 9, HALF); box(7, 15, 7, 8, 15, 8, ROOF); door(7, 11, 6, 2); put(4, 11, 9, ID.table); put(11, 11, 9, LAMP)
      door(7, 1, 1, 2); climb(8, 12, 1, 5); box(8, 1, 13, 8, 5, 13, WOOD); climb(8, 11, 6, 10); box(8, 6, 12, 8, 10, 12, WOOD); put(7, 4, 7, LAMP); put(7, 9, 7, LAMP); box(4, 1, 8, 5, 1, 10, ID.stoneslab); for (const [p, q] of [[4, 5], [11, 5], [11, 8]]) { put(p, 1, q, DARK); put(p, 2, q, LAMP); put(p, 1, q + 1, ID.red) } box(5, 6, 5, 10, 6, 8, (p, h, q) => (p === 5 || p === 10) ? ID.red : p === 7 && q === 6 ? DARK : undefined); put(10, 1, 10, to(ID.chest, 0, -1))
      box(0, 3, -2, 5, 3, 0, p => p % 2 ? ID.yellow : WHITE); for (const p of [0, 5]) box(p, 1, -2, p, 2, -2, RAIL); for (const p of [1, 4]) put(p, 1, -1, ID.red); put(2, 1, -1, ID.slab); put(3, 1, -1, ID.slab)
      for (const p of [1, 14]) put(p, 4, 1, LAMP); for (const p of [10, 11, 12, 13]) put(p, 1, 0, p % 2 ? ID.leaves : ID.poppy)
    },
    // a workshop with a tall chimney, open sheds at both sides
    smithy({ put, box, walls, floorAt, door, gable, to }) {
      walls(4, 2, 13, 10, 1, 5, COB); floorAt(5, 3, 12, 9, 0); gable(3, 1, 14, 11, 6); door(8, 1, 2, 2); put(8, 5, 6, LAMP)
      for (const [a, b] of [[0, 3], [14, 17]]) { box(a, 5, 1, b, 5, 10, (p, _, q) => (a ? p < 16 : p > 1) ? ROOF : undefined); box(a, 4, 1, b, 4, 10, p => (a ? p > 15 : p < 2) ? ROOF : undefined); for (const q of [1, 10]) box(a ? 17 : 0, 1, q, a ? 17 : 0, 3, q, WOOD) }
      box(1, 1, 0, 3, 15, 2, (p, h, q) => p === 2 && q === 1 ? h === 15 ? ID.campfire : h === 14 ? ID.hay : h < 3 ? ID.magma : COB : p === 2 && q === 0 && h < 3 ? h === 1 ? ID.magma : AIR : hash(p, h, q) < 0.4 ? BRICK : COB)
      put(1, 1, 5, ID.ironblock ? ID.fakeironblock : COB); put(2, 1, 5, ID.stoneslab); box(1, 0, 7, 2, 0, 9, ID.water); box(15, 1, 9, 16, 2, 9, (p, h) => h === 1 ? DARK : RAIL); put(15, 1, 4, ID.fakeironblock); put(16, 1, 6, ID.fakecoalblock); put(6, 1, 9, to(ID.lit, 0, -1)); put(7, 1, 9, to(ID.lit, 0, -1)); put(11, 1, 9, to(ID.chest, 0, -1)); put(10, 1, 9, ID.table)
    },
    // white, with a wing towards the street, beds inside and herbs in the windows
    clinic({ put, box, walls, floorAt, climb, door, gable, to }) {
      for (const h of [1, 6]) { walls(1, 6, 18, 14, h, 5); walls(1, 1, 8, 7, h, 5); box(2, h, 6, 7, h + 3, 7, AIR); floorAt(2, 7, 17, 13, h - 1); floorAt(2, 2, 7, 6, h - 1) }
      gable(0, 5, 19, 15, 11); for (let n = 0; n < 5; n++) for (const p of [n, 9 - n]) { if (n) box(p, 10 + n, 0, p, 10 + n, 5 + n, ROOF); box(p, 11 + n, 0, p, 11 + n, 5 + n, n < 4 ? HALF : ROOF); if (n > 1) box(p, 11, 1, p, 9 + n, 1, n === 4 ? WOOD : WHITE) }
      door(12, 1, 6, 2); climb(16, 13, 1, 6); put(13, 5, 10, LAMP); put(13, 10, 10, LAMP); put(4, 5, 4, LAMP); put(4, 10, 4, LAMP); put(11, 3, 5, LAMP); put(14, 3, 5, LAMP)
      for (const h of [1, 6]) { for (const p of [3, 6, 9]) { put(p, h, 12, to(ID.beda, 0, 1)); put(p, h, 13, to(ID.bedb, 0, 1)); put(p + 1, h, 13, h > 1 ? ID.bookshelf : ID.stoneslab) } put(14, h, 13, to(ID.chest, 0, -1)); put(15, h, 11, ID.table) } for (const p of [3, 5]) { put(p, 1, 3, ID.grass); put(p, 2, 3, p === 3 ? ID.poppy : ID.dandelion) }
      box(-1, 6, 1, -1, 9, 3, (p, h, q) => h === 9 ? RAIL : h === 7 || q === 2 ? ID.lime : WHITE); put(15, 1, 8, to(ID.chest, 0, -1))
    },
    /** A tower: a rough foot, a slimmer shaft that vines climb, an open deck under a tiled hat. */
    tower({ at, put, see, box, floorAt, climb, door, hip, rail, flag, to }, tall, signs) {
      const deck = tall - 11
      box(0, 1, 0, 9, 7, 9, (p, h, q) => { const [a, b] = at(p, q), e = p === 0 || p === 9 || q === 0 || q === 9; return e ? h < 3 + hash(a >> 1, 95, b >> 1) * 6 ? rock(a, h, b) : AIR : p === 1 || p === 8 || q === 1 || q === 8 ? rock(a, h, b) : AIR })
      box(1, 8, 1, 8, deck - 1, 8, (p, h, q) => { const [a, b] = at(p, q); return p === 1 || p === 8 || q === 1 || q === 8 ? rock(a, h, b) : AIR }); box(0, deck - 1, 0, 9, deck - 1, 9, (p, _, q) => p % 9 && q % 9 ? undefined : WOOD); box(-1, deck, -1, 10, deck, 10, DARK); rail(-1, -1, 10, 10, deck + 1)
      for (const h of [0, 6, 11]) floorAt(2, 2, 7, 7, h); put(2, 1, 7, to(ID.chest, 0, -1)); put(2, 1, 4, ID.table); put(2, 7, 6, to(ID.beda, 0, 1)); put(2, 7, 7, to(ID.bedb, 0, 1)); put(2, 7, 3, ID.bookshelf); put(2, 12, 5, ID.hay); put(2, 12, 6, ID.hay); put(4, 10, 5, LAMP); climb(7, 7, 1, deck); door(4, 1, 0, 2); door(4, 1, 1, 2); put(4, 5, 5, LAMP)
      for (const p of [1, 8]) for (const q of [1, 8]) box(p, deck + 1, q, p, deck + 4, q, WOOD); box(1, deck + 5, 1, 8, deck + 5, 8, (p, _, q) => p === 1 || p === 8 || q === 1 || q === 8 ? WOOD : undefined); hip(-1, -1, 10, 10, deck + 5); box(4, deck + 11, 4, 5, deck + 11, 5, ROOF); put(4, deck + 12, 4, GLOW); put(4, deck + 13, 4, HALF)
      for (const p of [-1, 10]) for (const q of [-1, 10]) put(p, deck + 4, q, LAMP); put(4, deck + 4, 4, LAMP)
      for (const s of signs) if (s === 'front') flag(4, deck - 5, 0, ID.red, WHITE); else box(s > 0 ? 9 : 0, deck - 8, 1, s > 0 ? 9 : 0, deck - 2, 7, (_, h, q) => crest(q - 4, h - deck + 5, 3.4) ? WHITE : ID.red)
      for (let n = 0; n < 150; n++) { const side = n % 4, s = floor(hash(n, 96, tall) * 8) + 1, from = deck - 2 - floor(hash(n, 97, tall) * (deck - 5)), long = 3 + floor(hash(n, 98, tall) * 7), [r, d] = [[0, -1], [0, 1], [-1, 0], [1, 0]][side]; for (let h = from; h > from - long && h > 0; h--) for (const off of [0, -1]) { const p = r ? r < 0 ? off : 9 - off : s, q = d ? d < 0 ? off : 9 - off : s; if (see(p, h, q) === AIR && [BRICK, COB, MOSS].includes(see(p - r, h, q - d))) put(p, h, q, hash(n, h, 99) < 0.6 ? ID.leaves : to(ID.vine, r, d)) } }
    },
  }
  // ---- the round hall: three drums of red plaster, each under a ring of clay tiles, a flat top with six bent pillars, and a smaller round wing on either hand. In the frame of the village
  {
    const { i, k, r } = HALL, RED = ID.redplaster, a = x + i, b = z + k, ringOf = (u, v) => (h0, h1, far, id) => { const n = Math.ceil(far); for (let h = h0; h <= h1; h++) for (let q = -n; q <= n; q++) for (let p = -n; p <= n; p++) { const d = hypot(p, q); if (d <= far) { const is = typeof id === 'function' ? id(p, h, q, d) : id; if (is !== undefined) set(a + u + p, y + h, b + v + q, is) } } }
    const spoke = (p, q, d, every) => abs(atan2(p, -q) * d / every - round(atan2(p, -q) * d / every)) * every < 0.55, put = (p, h, q, id) => set(a + p, y + h, b + q, id)
    /** A round storey that narrows towards its top: pale pillars around it if `pale`, small deep windows at the heights `lit`. */
    const drum = (disc, h0, h1, far, thin, lit, pale) => disc(h0, h1, far, (p, h, q, d) => { const R = far - (h - h0) * thin; if (d > R) return; if (d <= R - 1.25) return AIR; return pale && spoke(p, q, d, 6) ? ID.sandstone : h === h1 ? WOOD : lit.includes(h) && spoke(p, q, d, 3) ? GLASS : RED })
    /** A ring of tiles, from high at its inner side down to its rim, in half steps. */
    const tiles = (disc, inner, outer, high, low) => { const top = d => round(2 * (low + (high - low) * (outer - d) / (outer - inner))) / 2; disc(floor(low) - 1, Math.ceil(high), outer, (p, h, q, d) => { if (d < inner) return; const t = top(d), f = floor(t); return h < f && h >= f - 2 ? ID.claytile : h === f && t > f ? ID.clayslab : undefined }) }
    const main = ringOf(0, 0); main(1, 40, r + 3, AIR); main(0, 0, r + 4, (p, h, q, d) => d > r - 1 ? ID.sandstone : BRICK); main(-6, -1, r, (p, h, q) => loose(get(a + p, y + h, b + q)) ? BRICK : undefined)
    for (const s of [-1, 1]) {   // the wings: a round room with a door of its own, a garden on the roof
      const u = s * WING[0], v = WING[1], wing = ringOf(u, v); wing(-6, -1, 7.5, (p, h, q) => loose(get(a + u + p, y + h, b + v + q)) ? BRICK : undefined); wing(1, 24, 8.6, AIR); wing(0, 0, 8.6, (p, h, q, d) => d > 6 ? ID.sandstone : FLOOR)
      drum(wing, 1, 6, 7.4, 0.08, [4], true); wing(7, 7, 6.6, FLOOR); drum(wing, 8, 12, 5.6, 0.1, [10], false); wing(13, 13, 5.2, ID.sandstone); tiles(wing, 5.4, 8.6, 9.5, 7); wing(14, 14, 5.2, (p, h, q, d) => d > 4.2 ? RAIL : undefined)
      wing(14, 14, 3.4, (p, h, q, d) => d > 2.4 ? ID.leaves : ID.grass); wing(15, 17, 3.2, (p, h, q, d) => d < 3.3 - (h - 15) * 0.8 ? ID.leaves : undefined)
      for (let q = -8; q < -4; q++) for (const p of [-1, 0, 1]) { for (let h = 1; h < 4; h++) put(u + p, h, v + q, AIR); put(u + p, 0, v + q, ID.sandstone) } for (let p = -2; p <= 2; p++) { put(u + p, 4, v - 8, ID.claytile); put(u + p, 5, v - 8, ID.clayslab); put(u + p, 4, v - 7, ID.sandstone) } for (const p of [-2, 2]) for (let h = 1; h < 4; h++) put(u + p, h, v - 8, ID.sandstone)
      for (let h = 1; h < 14; h++) { put(u, h, v + 5, WOOD); put(u, h, v + 4, ID.ladder + 3) } put(u, 6, v, LAMP); put(u, 12, v, LAMP)
      // on the left hand the library, on the right the archive of lanterns
      wing(1, 3, 5.6, (p, h, q, d) => d > 4.7 && q > -3 && abs(p) > 1 ? s > 0 ? ID.bookshelf : h % 2 ? DARK : (p + q) % 2 ? LAMP : AIR : undefined); put(u - 1, 1, v, ID.table); put(u + 1, 1, v, DARK); put(u + 1, 2, v, LAMP); put(u - 2, 1, v, ID.slab); put(u + 2, 1, v, ID.slab)
      wing(8, 8, 3.4, (p, h, q, d) => d > 2.6 && q < 2 && (p + q) % 2 === 0 ? s > 0 ? ID.bookshelf : ID.hay : undefined); put(u + 2, 8, v + 2, ID.chest1)
    }
    drum(main, 1, 7, 16, 0.12, [4, 5], true); main(8, 8, 15, FLOOR); drum(main, 9, 16, 13, 0.1, [11, 14], false); main(17, 17, 12, FLOOR); drum(main, 18, 25, 9, 0.12, [22], false); main(26, 26, 8.4, ID.sandstone); tiles(main, 12.6, r, 11, 8); tiles(main, 8.6, 14.4, 20, 16.5)
    main(27, 27, 8.4, (p, h, q, d) => d > 7.4 ? RAIL : undefined); for (let n = 0; n < 6; n++) { const w = (n + 0.5) * PI / 3; for (let h = 26; h < 33; h++) { const far = h < 30 ? 8.2 : h < 32 ? 7.4 : 6.4; for (const turn of [-0.07, 0.07]) put(round(Math.sin(w + turn) * far), h, round(Math.cos(w + turn) * far), ID.quartzblock) } }
    main(0, 0, 14.6, (p, h, q, d) => abs(p) < 2 && q < 4 ? ID.red : d > 13 ? DARK : FLOOR)
    // the sign: the lantern in a round frame of pale stone between two posts, over the way in
    for (let p = -5; p <= 5; p++) for (let h = 17; h < 26; h++) { const d = hypot(p, h - 20.5); for (let q = -10; q > -12; q--) if (d < 4.6) put(p, h, q, d > 3.4 ? ID.quartzblock : crest(p, h - 20.5, 3) ? ID.black : RED); if (abs(p) === 5 && h > 17) for (let q = -10; q > -12; q--) put(p, h, q, h === 25 ? ID.stoneslab : ID.quartzblock) }
    // the way in: a step, pale posts, red doors that stand open, a lintel of tiles
    for (let q = -18; q < -13; q++) for (let p = -3; p <= 3; p++) { put(p, 0, q, abs(p) < 2 ? ID.red : ID.sandstone); for (let h = 1; h < 6; h++) if (abs(p) < 3) put(p, h, q, AIR) } for (const p of [-3, 3]) for (let q = -17; q < -14; q++) for (let h = 1; h < 7; h++) put(p, h, q, ID.quartzblock); for (const p of [-2, 2]) put(p, 5, -16, LAMP)
    for (const s of [-1, 1]) for (let n = 11; n < 15; n++) for (let h = 1; h < 4; h++) { const p = round(s * WING[0] * n / 17.5), q = round(WING[1] * n / 17.5); for (const o of [0, 1]) if (n < 14 || h < 4) put(p, h, q + o, AIR) }   // through the walls into the wings
    // up by the ladder at the back, through every floor onto the roof
    for (let h = 1; h < 27; h++) { put(0, h, 7, WOOD); put(0, h, 6, ID.ladder + 3) }
    // below: a desk before shelves, benches, pillars that carry the floor
    for (let n = 0; n < 8; n++) { const p = round(Math.sin((n + 0.5) * PI / 4) * 9), q = round(Math.cos((n + 0.5) * PI / 4) * 9); for (let h = 1; h < 8; h++) put(p, h, q, WOOD); put(p + (p > 0 ? -1 : 1), 6, q, LAMP) }
    for (let p = -3; p <= 3; p++) { put(p, 1, 2, abs(p) === 3 ? WOOD : DARK); if (p % 3 === 0 && p) put(p, 2, 2, LAMP) } put(0, 1, 4, ID.slab); for (let p = -6; p <= 6; p++) if (abs(p) > 1) for (let h = 1; h < 4; h++) put(p, h, 11, ID.bookshelf); for (const s of [-1, 1]) { for (let q = -9; q < -3; q++) put(s * 5, 1, q, ID.slab); put(s * 5, 1, -10, ID.leaves); put(s * 4, 1, 10, ID.chest3) }
    // the hall of the council: a round table, seats about it, banners on the wall
    main(9, 9, 6, (p, h, q, d) => q > 4 ? undefined : d > 2.2 && d < 3.4 ? DARK : d < 1 ? LAMP : d > 4.6 && d < 5.6 && (p + q) % 2 === 0 ? ID.slab : undefined); for (const s of [-1, 1]) { for (let h = 10; h < 15; h++) for (const q of [-1, 0, 1]) put(s * 11, h, q, h === 14 ? WOOD : q === 0 && h > 10 ? ID.yellow : ID.red); for (let p = 4; p < 8; p++) for (let h = 9; h < 12; h++) put(s * p, h, 8, ID.bookshelf); put(s * 5, 15, 0, LAMP) } put(0, 15, 0, LAMP)
    // the room of whoever keeps the lantern: a desk to the window, shelves, a bed behind
    for (let p = -2; p <= 2; p++) put(p, 18, -4, DARK); put(-2, 19, -4, LAMP); put(2, 19, -4, ID.bookshelf); put(0, 18, -3, ID.slab); for (const s of [-1, 1]) for (let q = -2; q < 3; q++) for (let h = 18; h < 21; h++) put(s * 6, h, q, ID.bookshelf); put(-4, 18, 4, ID.beda + 2); put(-4, 18, 5, ID.bedb + 2); put(4, 18, 4, ID.chest3); put(4, 18, 2, ID.enchanter); put(0, 24, 0, LAMP)
    set(a + 6, y + 1, b + 8, ID.chest2)
  }
  // ---- the training dome: a ring of stone, ribs with glass between them, open at the top; water runs over its shoulder
  {
    const { i, k, r } = DOME, a = x + i, b = z + k
    for (let q = -r - 3; q <= r + 3; q++) for (let p = -r - 3; p <= r + 3; p++) { const d = hypot(p, q); if (d > r + 2.5) continue; for (let h = 1; h < 26; h++) set(a + p, y + h, b + q, AIR); for (let h = -6; h < 0; h++) if (loose(get(a + p, y + h, b + q))) set(a + p, y + h, b + q, d < r ? BRICK : ID.dirt); set(a + p, y, b + q, d > r ? ID.grass : d < 9 ? abs(d - 5) < 0.5 || abs(p) < 0.5 && d < 5 ? ID.sandstone : ID.sand : BRICK)
      if (d > r) continue; const turn = atan2(p, q) / PI * 8, rib = abs(turn - round(turn)) * d / 2.6 < 0.42
      if (d > r - 2) for (let h = 1; h < 8; h++) set(a + p, y + h, b + q, h === 7 && d > r - 1 ? rib ? BRICK : ID.stoneslab : !rib && h > 2 && h < 6 && d > r - 1 && round(turn * 2) % 2 ? MOSS : rock(a + p, h, b + q)); else if (d > r - 5) for (let h = 1; h <= floor(d - r + 5.5); h++) set(a + p, y + h, b + q, BRICK)
      for (let h = 7; h < 22; h++) { const e = hypot(d, h - 7); if (e < r - 1.6 || e > r - 0.4 || d < 3.2 || !rib && h !== 12 && d > 4.6) continue; set(a + p, y + h, b + q, rib || h === 12 || h === 17 || d < 4.6 ? h === 12 || h === 17 ? ID.prismarine : hash(p, h, q) < 0.3 ? MOSS : BRICK : h > 12 && h < 16 ? GLASS : rock(a + p, h, b + q)) } }
    for (let p = 0; p < 7; p++) for (let q = -2; q <= 2; q++) for (let h = 1; h < 6 - (abs(q) === 2); h++) set(a - r + p - 1, y + h, b + q, abs(q) === 2 && p < 2 ? BRICK : AIR); for (const s of [-3, 3]) { set(a - r, y + 5, b + s, LAMP); set(a - r + 4, y + 4, b + s, LAMP) }
    for (let p = -2; p <= 2; p++) { const lip = b - r; for (let q = 0; q < 3; q++) { set(a + p, y + 7, lip + q, BRICK); set(a + p, y + 8, lip + q, abs(p) === 2 ? BRICK : ID.water) } if (abs(p) < 2) for (let h = 1; h < 9; h++) set(a + p, y + h, lip - 1, ID.falls); for (let q = -4; q < 0; q++) { set(a + p, y - 1, lip + q, BRICK); set(a + p, y, lip + q, abs(p) === 2 || q === -4 ? BRICK : ID.water) } }
    for (const [p, q] of [[-4, -4], [-4, 4], [4, 0]]) { set(a + p, y + 1, b + q, WOOD); set(a + p, y + 2, b + q, ID.hay) } set(a + 6, y + 1, b + 5, ID.chest2)
  }
  for (const [what, i, k, w, d, front] of LOTS) BUILD[what](lot(i, k, w, d, front, 22))
  for (const [i, k] of LOOKOUTS) BUILD.tower(lot(i, k, 10, 10, [i < 0 ? 1 : -1, 0], 32), 26, ['front', 1, -1])
  // ---- the way in: two towers, a wall with plaster between dark posts, the gate with its own roof and the crest on pale cloth
  {
    const { k, side } = GATE
    const g = lot(0, k, 34, 7, [0, -1], 20), { at, put, box, rail } = g
    box(0, 1, 2, 33, 7, 4, (p, h, q) => { const s = min(p, 33 - p), [a, b] = at(p, q); return s > 8 ? AIR : h < 3 ? rock(a, h, b) : s % 4 === 0 || h === 7 ? WOOD : q === 3 ? COB : WHITE }); for (const [p0, p1] of [[-1, 8], [25, 34]]) { box(p0, 8, 1, p1, 8, 5, (p, _, q) => q === 1 || q === 5 ? HALF : ROOF); box(p0, 9, 2, p1, 9, 4, (p, _, q) => q === 3 ? ROOF : HALF); box(p0, 10, 3, p1, 10, 3, HALF) }
    box(8, 1, 0, 25, 9, 6, (p, h, q) => { const s = min(p - 8, 25 - p), [a, b] = at(p, q); return s < 4 ? rock(a, h, b) : AIR }); box(7, 8, -1, 26, 9, 7, (p, h, q) => q === -1 || q === 7 ? h === 9 ? WOOD : undefined : h === 9 ? DARK : p > 11 && p < 22 ? q === 0 || q === 6 ? WOOD : undefined : undefined)
    box(9, 10, 1, 24, 11, 5, (p, h, q) => h === 11 ? WOOD : BRICK); for (let n = 0; n < 6; n++) box(6 + n, 12 + (n >> 1), -2 + n, 27 - n, 12 + (n >> 1), 8 - n, n % 2 ? ROOF : HALF)
    box(10, 15, 3, 23, 15, 3, p => p < 12 || p > 21 ? ROOF : HALF)
    for (const p of [13, 20]) put(p, 8, 3, LAMP); for (const p of [10, 11, 22, 23]) for (const q of [-1, 7]) put(p, 7, q, p % 2 ? LAMP : RAIL); for (const p of [8, 9, 24, 25]) { put(p, 1, -1, ID.leaves); put(p, 2, -1, p % 2 ? ID.poppy : undefined ?? AIR) }
    for (const s of [-side, side]) BUILD.tower(lot(s, k, 10, 10, [0, -1], 32, undefined, 0), 28, ['front'])   // after the gate: clearing its place would cut their walls open
    for (const p of [-1, 34]) box(p, 1, 2, p, 7, 4, (_, h, q) => { const [a, b] = at(p, q); return g.see(p, h, q) === AIR ? rock(a, h, b) : undefined })
  }
  /** One more small house. */
  return { home: (i, k, w, d, front, two, tiles) => BUILD.home(lot(i, k, w, d, front, 16, tiles, 0), w, d, two) }
}
