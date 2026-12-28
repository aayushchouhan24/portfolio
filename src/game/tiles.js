// Every picture of the block world, drawn in code: 16 x 16 pixels, one layer each. Blocks first, then things to carry, then skins.
import { DataArrayTexture, LinearMipmapLinearFilter, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { BLOCKS, TILE, TILES } from '../world/land.js'
import { ITEMS, MATTER, POTIONS } from '../world/items.js'
import { lookOf } from '../world/looks.js'

const SKINS = 'none grain patched marks marks2 bow0 bow1 bow2 golem golemRust golemFace hoodie sleeve jeans shoe skin hair face haired zombie zombieFace rag boneSkin skull creeper creeperFace spider spiderFace slime slimeFace cow cowFace pig pigFace snout sheepFace hen henFace beak codSkin salmonSkin horn orb elytraSkin ironSkin leatherSkin diamondSkin ironTrim leatherTrim diamondTrim villager villagerFace nose robeFarmer robeSmith robeMason robeFletcher robeButcher pelt ender enderEye copper copperDark copperFace blank eyes beard aayushFace tenFace goldenSkin goldenTrim netheriteSkin netheriteTrim husk huskFace stray strayFace blaze blazeFace blazeStick magmaCube magmaFace wither witherFace lordFace lordPlate lordCape mooshroom mooshroomFace bobber robeFisher robeCleric robeLibrarian drowned drownedFace guardian guardianFace spike reefFish squid squidFace dolphin dolphinFace bear bearFace scale hide weave plume'.split(' ')
/** The layer of every picture, by name. */
export const ART = { ...TILE }
for (const name of [...Object.values(ITEMS).map(it => it.art).filter(Boolean), ...SKINS]) ART[name] ??= Object.keys(ART).length
const N = 16, COUNT = Object.keys(ART).length, data = new Uint8Array(N * N * 4 * COUNT)
let seed = 7
const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6d2b79f5 | 0; return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296 }
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
const any = list => list[Math.floor(rnd() * list.length)]
const byte = (tile, x, y) => ((N - 1 - y) * N + x + ART[tile] * N * N) * 4   // y runs down from the top
const put = (tile, x, y, color, a = 255) => { if (x >= 0 && y >= 0 && x < N && y < N) data.set([...hex(color), a], byte(tile, x, y)) }
const fill = (tile, pick) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = pick(x, y); if (c) put(tile, x, y, ...[c].flat()) } }
const copy = (from, to) => data.copyWithin(ART[to] * N * N * 4, ART[from] * N * N * 4, (ART[from] + 1) * N * N * 4)
const spots = (tile, colors, count, w = 2, h = 1) => { while (count--) { const x = Math.floor(rnd() * N), y = Math.floor(rnd() * N), c = any(colors); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (rnd() < 0.85) put(tile, (x + i) % N, (y + j) % N, c) } }

const STONE = ['#84868b', '#7c7e83', '#8c8e93']
fill('stone', () => any(STONE)); spots('stone', ['#707277', '#94969b'], 18, 4)
const GRASS = ['#5f9f3a', '#6bab41', '#569234', '#74b54a', '#639f3c'], DIRT = ['#855c3d', '#7a5236', '#8f6646', '#6f4a30'], SNOW = ['#f2f6fb', '#e8eef6', '#fafcff']
fill('grassTop', () => any(GRASS)); spots('grassTop', ['#4d862e', '#7fc054'], 16)
fill('dirt', () => any(DIRT)); spots('dirt', ['#5f3f29', '#9d7450'], 12)
for (const [tile, top] of [['grassSide', GRASS], ['snowSide', SNOW]]) {
  copy(tile === 'snowSide' ? 'stone' : 'dirt', tile)
  for (let x = 0; x < N; x++) for (let y = 0, deep = 3 + Math.floor(rnd() * 3); y < deep; y++) put(tile, x, y, y === deep - 1 && tile === 'grassSide' ? '#4a7f2d' : any(top))
}
fill('sand', () => any(['#e2d2a0', '#dccb96', '#e8d9aa'])); spots('sand', ['#cfbd86', '#efe3b8'], 14)
fill('snow', () => any(SNOW)); spots('snow', ['#dbe5f1'], 8, 3)
fill('bedrock', () => any(['#3a3a3f', '#55565c', '#26262a', '#6a6b72']))
{ // rounded stones in dark joints
  const at = Array.from({ length: 11 }, () => [rnd() * N, rnd() * N, any(['#8b8d92', '#777a80', '#9a9ca1', '#6d7076'])])
  fill('cobble', (x, y) => {
    const near = at.map(([a, b, c]) => { const dx = Math.min(Math.abs(x - a), N - Math.abs(x - a)), dy = Math.min(Math.abs(y - b), N - Math.abs(y - b)); return [Math.hypot(dx, dy), c, y - b] }).sort((p, q) => p[0] - q[0])
    return near[1][0] - near[0][0] < 0.9 ? '#4c4e53' : near[0][2] < -1.5 ? '#adafb4' : near[0][1]
  })
}
{ const bark = Array.from({ length: N }, () => any(['#5d4327', '#6b4e2e', '#4c361f', '#745534'])); fill('logSide', x => rnd() < 0.16 ? '#3f2c19' : bark[x]) }
fill('logTop', (x, y) => { const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return r > 7 ? '#5d4327' : Math.floor(r) % 2 ? '#b58d57' : '#9f7a48' })
fill('leaves', (x, y) => [any(['#3f7d2c', '#357026', '#4a8c34', '#2c5f20']), rnd() < 0.2 ? 0 : 255])
fill('planks', (x, y) => { const row = y >> 2, end = [3, 11, 6, 14][row]; return y % 4 === 3 || (x === end && y % 4 < 3) ? '#7d5c33' : any(row % 2 ? ['#b98f58', '#b2884f'] : ['#c19861', '#bb9159']) })
fill('rooftile', (x, y) => y % 4 === 3 ? '#1d5b40' : (x + (y >> 2) % 2 * 4) % 8 === 7 ? '#256b4b' : any(['#36906a', '#2f8560', '#3f9b73', '#338a65']))
fill('redplaster', (x, y) => any((x * 5 + y * 3) % 11 === 0 ? ['#a53d2c', '#ac4230'] : ['#b84a35', '#bd4e38', '#b34631']))   // brushed plaster
fill('claytile', (x, y) => y % 8 === 7 ? '#8a3f1a' : x % 4 === 3 ? '#a5521f' : x % 4 === 1 ? any(['#e08a42', '#d98040']) : any(['#cb7032', '#c66b2e', '#d07636']))   // round tiles in rows
fill('darkplanks', (x, y) => { const row = y >> 2, end = [3, 11, 6, 14][row]; return y % 4 === 3 || (x === end && y % 4 < 3) ? '#38230f' : any(row % 2 ? ['#5f4023', '#583a1f'] : ['#684729', '#624225']) })
for (const [t, tones, dark, light] of [['cliffstone', ['#a18a6c', '#998262', '#a99274', '#907a5c'], '#6e5b44', '#b9a383'], ['carvedstone', ['#bda37f', '#b59b77', '#c5ab88'], '#977f60', '#cfb794']]) {   // tan rock: grain, and the cracks between its lumps
  fill(t, () => any(tones)); spots(t, [light, tones[3] ?? dark], 16, 3)
  for (const [x, y, w, h] of [[0, 5, 6, 1], [6, 2, 1, 4], [7, 2, 5, 1], [11, 3, 1, 6], [4, 6, 1, 5], [5, 11, 7, 1], [12, 9, 4, 1], [9, 12, 1, 4]]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (rnd() < (t === 'cliffstone' ? 0.8 : 0.3)) put(t, x + i, y + j, dark)
}
fill('brick', (x, y) => y % 4 === 3 || (x + (y >> 2) % 2 * 4) % 8 === 7 ? '#b9ada3' : any(['#a34b3c', '#97432f', '#ae5645', '#9c4a3a']))
fill('glass', (x, y) => x % 15 === 0 || y % 15 === 0 ? '#d5eef5' : (x + y === 7 || x + y === 8 || x + y === 21) && x > 1 && y > 1 && x < 14 && y < 14 ? '#ffffff' : ['#cfeaf2', 0])
fill('lamp', (x, y) => x % 15 === 0 || y % 15 === 0 ? '#8a5a24' : x % 5 === 0 || y % 5 === 0 ? '#e09a3a' : any(['#ffe39a', '#fff1c4', '#ffd675']))
fill('water', (x, y) => any(['#1f6f9e', '#1c6794', '#2378a8'])); spots('water', ['#3f94c0', '#175a85'], 12, 4)
for (const [tile, c] of [['coal', ['#26272b', '#34363b']], ['iron', ['#d8a988', '#e9c3a8', '#b98a6c']], ['gold', ['#f6cf4e', '#ffe58a', '#d9a32b']], ['diamond', ['#5fe8e0', '#a8fbf5', '#35b8c0']], ['emerald', ['#2fd060', '#86f2a4', '#179a44']], ['copper', ['#d8764a', '#4fae8a', '#e89468']], ['redstone', ['#d81e14', '#ff4a3a', '#9a120c']], ['lapis', ['#2450c0', '#4a78e0', '#183a92']]]) { copy('stone', tile); for (let n = 0; n < 6; n++) { const x = 1 + Math.floor(rnd() * 12), y = 1 + Math.floor(rnd() * 12); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]]) if (rnd() < 0.85) put(tile, x + i, y + j, any(c)) } }
fill('weed', () => ['#4d862e', 0])
for (let n = 0; n < 9; n++) { let x = 1 + Math.floor(rnd() * 14); const tall = 5 + Math.floor(rnd() * 8); for (let y = 0; y < tall; y++) { put('weed', x, N - 1 - y, any(GRASS)); if (rnd() < 0.22) x += rnd() < 0.5 ? 1 : -1 } }
for (const [tile, petal, heart] of [['poppy', '#d8342b', '#3a1512'], ['dandelion', '#ffd93b', '#f0a818']]) {
  fill(tile, () => ['#4d862e', 0])
  for (let y = 7; y < N; y++) put(tile, 7, y, '#4a8130')
  put(tile, 8, 12, '#5b9a3c'); put(tile, 9, 11, '#5b9a3c'); put(tile, 6, 13, '#5b9a3c')
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) put(tile, 7 + i, 5 + j, i || j ? petal : heart)
}
{ // cracks: the same ones, growing
  const path = []
  for (let n = 0; n < 7; n++) { let x = 7.5, y = 7.5; const a = n / 7 * 6.28 + rnd(); for (let k = 0; k < 9; k++) { path.push([k, Math.round(x), Math.round(y)]); x += Math.cos(a) + rnd() - 0.5; y += Math.sin(a) + rnd() - 0.5 } }
  for (let s = 0; s < 4; s++) { fill(`crack${s}`, () => ['#000000', 0]); for (const [k, x, y] of path) if (k < 2 + s * 2.4) put(`crack${s}`, x, y, '#000000', 170) }
}

// ---- things built from the blocks above
fill('tableTop', (x, y) => x % 15 === 0 || y % 15 === 0 ? '#6b4a26' : x === 5 || x === 10 || y === 5 || y === 10 ? '#8a6435' : any(['#c19861', '#b98f58']))
copy('planks', 'tableSide')
for (let x = 0; x < N; x++) { put('tableSide', x, 0, '#6b4a26'); put('tableSide', x, 1, '#8a6435') }
for (let y = 4; y < 13; y++) { put('tableSide', 4, y, '#5d4327'); put('tableSide', 11, y, '#5d4327') }
for (const [x, y] of [[2, 4], [3, 4], [5, 4], [3, 5], [5, 5], [10, 5], [12, 4], [12, 5], [12, 6], [10, 4]]) put('tableSide', x, y, '#9a9ca1')
copy('cobble', 'furnaceTop'); copy('stone', 'furnaceSide'); spots('furnaceSide', ['#5d5f64', '#9a9ca1'], 10, 3)
for (let x = 0; x < N; x++) { put('furnaceSide', x, 0, '#5d5f64'); put('furnaceSide', x, 15, '#4c4e53') }
for (const lit of [0, 1]) {
  const t = lit ? 'furnaceLit' : 'furnaceFront'
  copy('furnaceSide', t)
  for (let y = 7; y < 14; y++) for (let x = 3; x < 13; x++) put(t, x, y, y === 7 || x === 3 || x === 12 ? '#4c4e53' : lit ? (y > 11 ? any(['#ff8a1e', '#ffb52e']) : rnd() < (y - 6) / 6 ? any(['#ff8a1e', '#ffd75a', '#e8591a']) : '#2a1812') : '#1c1c20')
  for (let x = 4; x < 12; x++) put(t, x, 3, '#3a3a3f')
}
for (const t of ['chestTop', 'chestSide', 'chestFront']) fill(t, (x, y) => x % 15 === 0 || y % 15 === 0 || (t !== 'chestTop' && y === 5) ? '#4f3517' : any(['#a5732f', '#9a6a2a', '#ad7b36']))
for (const [x, y] of [[7, 4], [8, 4], [7, 5], [8, 5], [7, 6], [8, 6]]) put('chestFront', x, y, y === 6 ? '#8b8d92' : '#d5d7db')
fill('ladder', (x, y) => x === 2 || x === 3 || x === 12 || x === 13 ? any(['#8a6435', '#9c7340']) : y % 4 === 1 ? any(['#b98f58', '#a87f4a']) : y % 4 === 2 && x > 3 && x < 12 ? '#6b4a26' : ['#000000', 0])
fill('farmland', (x, y) => y % 4 === 0 ? '#4a2f1c' : any(['#6a4428', '#5e3b23', '#734c2e']))
fill('lava', () => any(['#e8641a', '#f07c1f', '#d94f12'])); spots('lava', ['#ffc23d', '#ffdf73'], 12, 3); spots('lava', ['#a8300c'], 8, 3)
for (const [t, c] of Object.entries({ lilac: '#b9a4e4', purple: '#7a3ebe', red: '#be2c28', orange: '#e88028', yellow: '#f4cc3e', lime: '#70be32', blue: '#3a54b0', cyan: '#28a0aa', black: '#1e1e24', gray: '#5c6068', skinny: '#d6a27c', brown: '#4a3022', pink: '#ee8cb2' })) {
  const shade = k => '#' + hex(c).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('')
  fill(t, () => any([shade(1), shade(0.97), shade(1.04)])); spots(t, [shade(0.9)], 9, 2)
}
fill('cherry', () => [any(['#f6b4d2', '#f09cc2', '#fbd0e4', '#e688b2']), rnd() < 0.17 ? 0 : 255])
fill('needles', () => [any(['#24492f', '#1d3d28', '#2f5a3b', '#3a6a48']), rnd() < 0.16 ? 0 : 255])
fill('stonebricks', (x, y) => { const row = y >> 2 >> 1, a = (x + row * 8) & 15; return y % 8 === 7 || a % 8 === 7 && y % 8 < 7 && a === 7 ? '#5e5e60' : y % 8 === 0 || a === 0 ? '#a2a2a4' : any(['#868688', '#7e7e80', '#8e8e90']) })
for (const [t, a, b] of [['neon', '#e8feff', '#5cecff'], ['neonpink', '#fff0fc', '#ff66d8']]) fill(t, (x, y) => Math.min(x, y, 15 - x, 15 - y) < 2 ? b : a)
fill('scaffoldSide', x => any(['#d9b45e', '#cfa850', '#e2c070'])); fill('scaffoldTop', (x, y) => Math.min(x, y, 15 - x, 15 - y) < 2 ? any(['#cfa850', '#c49a42']) : (x + y) % 4 < 2 ? '#e6cd8c' : '#d6b86c')
fill('wool', (x, y) => any(['#f1f1f1', '#e6e6e6', '#fafafa'])); spots('wool', ['#d6d6d6'], 10, 2)

fill('obsidian', () => any(['#17101f', '#1f1530', '#120c1a'])); spots('obsidian', ['#3b2a5c', '#4d3a78', '#2a1d42'], 16, 2)
fill('gravel', () => any(['#8d8783', '#7b7571', '#9d9793', '#6b6663'])); spots('gravel', ['#a9a29c', '#5b5653', '#8a7468'], 22, 2, 2)
for (const t of ['tntSide', 'tntTop']) fill(t, x => x % 4 === 3 ? '#8f2418' : any(['#d8402c', '#c93824', '#e04a34']))
for (let y = 5; y < 11; y++) for (let x = 0; x < N; x++) put('tntSide', x, y, '#ece6dc')
for (const [x0, ...rows] of [[1, '###', '.#.', '.#.', '.#.'], [6, '#..#', '##.#', '#.##', '#..#'], [12, '###', '.#.', '.#.', '.#.']]) rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') put('tntSide', x0 + i, 6 + j, '#2a2420') })
for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x++) put('tntTop', x, y, '#8f2418')
for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) put('tntTop', x, y, '#2a2420')
for (const t of ['doorLow', 'doorHigh']) {
  copy('planks', t)
  for (let i = 0; i < N; i++) for (const [x, y] of [[0, i], [1, i], [14, i], [15, i], [7, i], [8, i], ...(t === 'doorHigh' ? [[i, 0], [i, 1]] : [[i, 14], [i, 15]])]) put(t, x, y, any(['#7d5c33', '#8a6435']))
}
for (const x0 of [2, 9]) for (let x = x0; x < x0 + 5; x++) for (let y = 3; y < 10; y++) if (x === x0 + 2 || y === 6) put('doorHigh', x, y, '#7d5c33'); else put('doorHigh', x, y, '#000000', 0)
for (const y of [1, 2]) put('doorLow', 13, y, '#3a3a3f')
fill('fire', () => ['#ff9a2c', 0])
for (let x = 0; x < N; x++) { const tall = 5 + Math.floor(rnd() * 10); for (let y = 0; y < tall; y++) if (y < tall - 3 || rnd() < 0.7) put('fire', x, 15 - y, y < tall * 0.35 ? any(['#fff0a0', '#ffe066']) : y < tall * 0.7 ? any(['#ffb52e', '#ff9a2c']) : any(['#f0701c', '#e8591a'])) }
copy('planks', 'bookshelf')
for (const y0 of [2, 9]) for (let x = 1; x < 15; x++) { const c = any(['#a3342a', '#2f6fa8', '#3f8a3a', '#c9a23a', '#7a4a9a', '#e6dcc4']), short = rnd() < 0.3; for (let y = 0; y < 6; y++) put('bookshelf', x, y0 + y, short && !y ? '#3a2815' : c) }

fill('clay', () => any(['#a0a6b2', '#9aa0ac', '#a7adb8'])); spots('clay', ['#8f95a2', '#b0b6c0'], 10, 4)
for (const t of ['sandstone', 'sandstoneTop']) { fill(t, () => any(['#ddd0a0', '#d8ca98', '#e3d7aa'])); spots(t, ['#cbbb84'], 6, 3) }
for (let x = 0; x < N; x++) for (const [y, c] of [[0, '#e9deb4'], [4, '#c4b27a'], [10, '#c9b880'], [15, '#b5a26a']]) if (rnd() < 0.9) put('sandstone', x, y, c)
fill('ice', () => any(['#8fb8f2', '#98c0f6', '#a3c8f8'])); for (const [x, y, l] of [[2, 11, 5], [8, 6, 5], [4, 5, 3], [11, 13, 3]]) for (let i = 0; i < l; i++) put('ice', x + i, y - i, '#d4e6fd')
fill('deepslate', (x, y) => any(y % 5 === 2 ? ['#3a3a40', '#424248'] : ['#4c4c52', '#525258', '#47474d'])); spots('deepslate', ['#5e5e66', '#38383d'], 14, 4)
{ copy('cobble', 'cobbledDeep'); const at = ART.cobbledDeep * N * N * 4; for (let i = 0; i < N * N * 4; i++) if (i % 4 < 3) data[at + i] *= i % 4 < 2 ? 0.56 : 0.6 }
fill('cactusSide', (x, y) => x % 4 === 1 ? (y % 4 === 1 ? '#e8e8c8' : '#3f7a24') : any(x % 4 === 3 ? ['#6aa63c', '#72ae44'] : ['#58942f', '#528c2b']))
fill('cactusTop', (x, y) => { const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return r > 6 ? '#3f7a24' : any(r > 4 ? ['#6aa63c', '#72ae44'] : ['#a4c86a', '#98be5e']) })
for (const [t, a, b] of [['sponge', ['#cfc94e', '#c4be44', '#d8d35c'], '#8f8a2a'], ['wetsponge', ['#a9a93c', '#9e9f36', '#b2b246'], '#5f6a24']]) { fill(t, () => any(a)); spots(t, [b], 15, 2, 2) }
fill('pumpkinSide', (x, y) => x % 5 === 0 ? any(['#b8600f', '#c06814']) : any(['#e0862a', '#d97c1e', '#e69034'])); for (let x = 0; x < N; x++) put('pumpkinSide', x, 15, '#a8560c')
fill('pumpkinTop', (x, y) => Math.round(Math.atan2(y - 7.5, x - 7.5) * 2.5) % 2 ? any(['#c86e16', '#d07418']) : any(['#e0862a', '#d97c1e'])); for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8], [8, 6]]) put('pumpkinTop', x, y, '#5f7a2a')
fill('melonSide', (x, y) => x % 4 === (y % 5 ? 0 : 1) ? any(['#a8b83c', '#98ac34']) : any(['#6a8f28', '#5f8424', '#749a30'])); fill('melonTop', (x, y) => any((x + y) % 5 < 2 ? ['#98ac34', '#a8b83c'] : ['#6a8f28', '#749a30']))
fill('lantern', (x, y) => y < 8 ? '#3f4450' : y === 8 || y === 15 || x < 6 || x > 9 ? any(['#4a505e', '#3a3f4a']) : any(['#ffd36a', '#ffe9a0', '#ffb63e']))
fill('blanket', () => any(['#b02a24', '#a82620', '#ba302a'])); spots('blanket', ['#982019'], 8, 3)

// ---- small pictures on nothing: strokes and blobs, then a dark rim
const clear = t => fill(t, () => ['#000000', 0])
const line = (t, x0, y0, x1, y1, c, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) put(t, Math.round(x0 + (x1 - x0) * i / (n || 1)) + k, Math.round(y0 + (y1 - y0) * i / (n || 1)), Array.isArray(c) ? any(c) : c) }
const blob = (t, cx, cy, rx, ry, c, lean = 0) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x - cx, b = y - cy + a * lean; if ((a / rx) ** 2 + (b / ry) ** 2 <= 1) put(t, x, y, Array.isArray(c) ? any(c) : c) } }
const solid = (t, x, y) => x >= 0 && y >= 0 && x < N && y < N && data[byte(t, x, y) + 3] > 0
const rim = (t, c) => { const edge = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!solid(t, x, y) && (solid(t, x - 1, y) || solid(t, x + 1, y) || solid(t, x, y - 1) || solid(t, x, y + 1))) edge.push([x, y]); for (const [x, y] of edge) put(t, x, y, c) }
const draw = (t, edge, paint) => { clear(t); paint(t); if (edge) rim(t, edge) }

draw('sprout', 0, t => { for (const x of [2, 6, 10, 14]) { line(t, x, 15, x, 12, '#4a8a2c'); put(t, x - 1, 12, '#6bb03f'); put(t, x + 1, 11, '#6bb03f') } })
for (const [i, tall, c] of [[1, 8, ['#5a9a36', '#6bab41']], [2, 11, ['#8aa93c', '#a3b04a']], [3, 13, ['#d9b04a', '#c99a35', '#e8c76a']]]) draw(`wheat${i}`, 0, t => { for (const x of [1, 4, 7, 10, 13]) { line(t, x, 15, x + (x % 2), 16 - tall, c); if (i === 3) blob(t, x, 5, 1.2, 3, ['#e8c76a', '#c99a35']) } })
for (const [t, c] of [['carrots3', '#f0862a'], ['potatoes3', '#c9a05a']]) draw(t, 0, () => { for (const x of [2, 7, 12]) { line(t, x, 13, x - 1, 7, ['#4a8a2c', '#6bb03f']); line(t, x, 13, x + 2, 8, ['#4a8a2c', '#5a9a36']); blob(t, x, 14, 1.2, 1.4, c) } })
for (const [i, tall] of [[1, 6], [2, 9]]) draw(`stem${i}`, 0, t => { line(t, 7, 15, 8, 16 - tall, ['#6a9a34', '#82a83c'], 2); line(t, 8, 13, 12, 10, '#6a9a34'); line(t, 7, 12, 3, 17 - tall, '#82a83c'); blob(t, 12, 9, 1.6, 1.4, ['#5a9a36', '#6bab41']); blob(t, 3, 16 - tall, 1.6, 1.4, ['#5a9a36', '#6bab41']) })
draw('beets3', 0, t => { for (const x of [2, 7, 12]) { line(t, x, 13, x - 1, 7, ['#3f8a34', '#a8303a']); line(t, x, 13, x + 2, 8, ['#4a9a3a', '#a8303a']); blob(t, x, 14, 1.4, 1.4, '#a02a34') } })
for (const [t, low] of [['grassLow', 0], ['grassHigh', 1]]) draw(t, 0, () => { for (const [x, lean, tall] of [[2, -1, 6], [4, 1, 12], [6, -1, 9], [8, 0, 14], [10, 1, 11], [12, -1, 13], [14, 1, 7]]) if (low) line(t, x, 15, x + lean, 16 - tall, GRASS); else line(t, x, 15, x, 0, GRASS) })
draw('sapling', 0, t => { line(t, 7, 15, 7, 8, ['#6b4e2e', '#7a5a36']); for (const [x, y, r] of [[7, 4, 3], [4, 7, 2.3], [11, 7, 2.3], [8, 9, 2]]) blob(t, x, y, r, r * 0.8, ['#3f7d2c', '#4a8c34', '#57a03e']) })
// solid blocks: [bright edge, dark edge, inside]. Iron and copper lie in sheets, the rest are cut like a gem
for (const [t, light, dark, inner] of [['ironBlock', '#f4f4f4', '#a8a8a8', ['#dedede', '#d6d6d6']], ['goldBlock', '#fff6a8', '#c8871e', ['#fbdc52', '#f6d040', '#fde878']], ['diamondBlock', '#d2fffa', '#2fa39c', ['#6ff0e6', '#5fe2da', '#8ff8f0']], ['emeraldBlock', '#a4f8bc', '#12802f', ['#3fdc6c', '#30c95c', '#5cea86']], ['redstoneBlock', '#f04a30', '#6e0a04', ['#b81c0c', '#a81408', '#cc2a16']], ['lapisBlock', '#4a78dc', '#122a6e', ['#2450b4', '#1e46a4', '#2c5cc4']], ['copperBlock', '#f0a07c', '#9a4a30', ['#c96e4e', '#c06546', '#d47c5a']], ['coalBlock', '#34353a', '#08080a', ['#17181b', '#1d1e22', '#121316']]])
  fill(t, (x, y) => x === 0 || y === 0 ? light : x === 15 || y === 15 ? dark : /iron|copper/.test(t) ? (y % 4 === 0 ? dark : y % 4 === 1 ? light : any(inner)) : /diamond|emerald|gold/.test(t) && (x === 3 || y === 3) && x > 2 && y > 2 && x < 13 && y < 13 ? light : /diamond|emerald|gold/.test(t) && (x === 12 || y === 12) && x > 2 && y > 2 && x < 13 && y < 13 ? dark : any(inner))
for (const [t, base, bits] of [['rawIronBlock', ['#b8937a', '#a9846c', '#c6a28a'], ['#e2c8b4', '#8c6a54']], ['rawCopperBlock', ['#b4603f', '#a65537', '#c26e4a'], ['#e08a64', '#5a9c7c']], ['rawGoldBlock', ['#e0a82e', '#d29a24', '#ecb83e'], ['#ffe070', '#a87018']]]) { fill(t, () => any(base)); spots(t, bits, 26, 2, 2) }
fill('portal', (x, y) => { const k = 0.5 + 0.5 * Math.sin((Math.hypot(x - 7.5, y - 7.5) - Math.atan2(y - 7.5, x - 7.5) * 1.3) * 1.35) * (0.6 + 0.4 * rnd()), h = v => Math.round(v).toString(16).padStart(2, '0'); return `#${h(70 + 130 * k)}${h(20 + 170 * k * k)}${h(140 + 110 * k)}` })
for (const t of ['enderTop', 'enderSide', 'enderFront']) fill(t, (x, y) => x % 15 === 0 || y % 15 === 0 || (t !== 'enderTop' && y === 5) ? '#0a1416' : any(['#16282c', '#1b3136', '#122226']))
for (const [x, y] of [[7, 4], [8, 4], [7, 5], [8, 5], [7, 6], [8, 6]]) put('enderFront', x, y, y === 6 ? '#1f8f6a' : '#4ff0b8')
for (const [x, y] of [[4, 4], [11, 4], [4, 11], [11, 11], [7, 7], [8, 8], [7, 8], [8, 7]]) put('enderTop', x, y, '#2fae86')
{ // the wooden stand of a memory: a plinth, a carved panel and a slab, with a thin line of gold at the top and at the bottom
  const oak = ['#4b2f1b', '#543621', '#442a17', '#5a3a23'], gold = '#c9973f', light = '#e8c26a', cut = '#241307', glow = '#b58bff'
  const grain = Array.from({ length: N }, () => any(oak))
  fill('memory', (x, y) => y === 2 || y === 13 ? (x % 4 ? gold : light) : y === 1 || y > 13 ? any(['#5f3e26', '#684529']) : y === 3 || y === 12 ? '#35200f' : grain[x])
  for (let x = 4; x < 12; x++) { put('memory', x, 4, cut); put('memory', x, 11, '#6d4a2d') }
  for (let y = 4; y < 12; y++) { put('memory', 4, y, cut); put('memory', 11, y, '#6d4a2d') }
  for (const [x, y] of [[7, 5], [8, 5], [6, 6], [9, 6], [5, 7], [10, 7], [5, 8], [10, 8], [6, 9], [9, 9], [7, 10], [8, 10]]) put('memory', x, y, cut)   // the carving
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) put('memory', x, y, glow)
  fill('memoryTop', (x, y) => { const e = Math.min(x, y, 15 - x, 15 - y), d = Math.hypot(x - 7.5, y - 7.5); return e < 2 ? any(['#5f3e26', '#684529']) : e === 2 ? ((x + y) % 4 ? gold : light) : d > 3.6 && d < 4.7 ? cut : d < 1.2 ? '#e3d0ff' : d < 2.2 ? glow : e === 3 && (x === y || x === 15 - y) ? cut : any(oak) })
}
draw('guide', '#1a0f2a', t => { for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) put(t, x, y, y > 10 ? '#f4ecff' : x < 5 ? '#4a2a86' : any(['#7a4ad0', '#8556dd'])); for (const [x, y] of [[8, 5], [7, 6], [8, 6], [9, 6], [8, 7], [8, 8]]) put(t, x, y, '#ffd86a') })
draw('cane', 0, t => { for (const x of [2, 7, 12]) for (let y = 0; y < 16; y++) for (let i = 0; i < 2; i++) put(t, x + i, y, (y + x) % 5 === 0 ? '#5f8f3a' : any(['#9acb6a', '#8abf5c'])); for (const [x, y] of [[4, 5], [5, 4], [9, 10], [10, 9], [1, 12], [11, 2]]) put(t, x, y, '#6aa844') })
draw('vine', 0, t => { for (const x of [1, 4, 8, 11, 14]) { const tall = 9 + Math.floor(rnd() * 7); for (let y = 0; y < tall; y++) { put(t, x, y, any(['#2f6a22', '#3a7a2a'])); if (y % 3 === 1) { put(t, x + 1, y, '#4a8c34'); put(t, x - 1, y + 1, '#3f7d2c') } } } })
draw('deadbush', 0, t => { const c = ['#8a5f2c', '#7a5226', '#9a6c36']; line(t, 7, 15, 7, 9, c); line(t, 7, 11, 2, 5, c); line(t, 7, 10, 12, 4, c); line(t, 7, 9, 6, 2, c); line(t, 4, 8, 1, 9, c); line(t, 10, 7, 14, 8, c); line(t, 9, 7, 9, 3, c) })
draw('cobweb', 0, t => { const c = ['#f0f0f0', '#dcdcdc']; line(t, 0, 0, 15, 15, c); line(t, 15, 0, 0, 15, c); line(t, 7, 0, 7, 15, c); line(t, 0, 8, 15, 8, c); for (const r of [3, 6]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { line(t, 7 + a * r, 8 + b * r, 7, 8 + b * (r + 1), c); line(t, 7 + a * r, 8 + b * r, 7 + a * (r + 1), 8, c) } })
draw('torch', 0, t => { line(t, 7, 15, 7, 7, '#8a6435'); line(t, 8, 15, 8, 7, '#6b4a26'); for (const [x, y, c] of [[7, 6, '#ffd75a'], [8, 6, '#ffb52e'], [7, 5, '#fff3b8'], [8, 5, '#ffe28a']]) put(t, x, y, c) })
draw('campfire', 0, t => { for (let y = 13; y < 16; y++) line(t, 1, y, 14, y, ['#5d4327', '#6b4e2e', '#4c361f']); for (let x = 3; x < 13; x++) { const top = 12 - Math.round((4.5 - Math.abs(x - 7.5)) * 1.7 * (0.7 + rnd() * 0.5)); for (let y = top; y < 13; y++) put(t, x, y, y > 10 ? '#fff0a0' : y > top + 2 ? '#ffb52e' : '#f0701c') } })

const HANDLE = ['#8a6435', '#7a5629'], HEAD = { wooden: ['#b98f58', '#a87f4a', '#c9a26a'], stone: ['#8b8d92', '#777a80', '#9a9ca1'], iron: ['#e4e6ea', '#cfd2d8', '#f6f7f9'], diamond: ['#4fe0d8', '#36c4c4', '#9df6f0'], golden: ['#f6cf4e', '#e0ac30', '#ffe58a'], netherite: ['#4a4248', '#3a3338', '#6a5f66'] }
for (const m of Object.keys(MATTER)) {
  const c = HEAD[m]
  draw(`${m}_pickaxe`, '#2b2118', t => { line(t, 3, 13, 11, 5, HANDLE); line(t, 5, 2, 10, 3, c); line(t, 5, 3, 11, 4, c); line(t, 11, 4, 13, 10, c); line(t, 12, 4, 13, 9, c) })
  draw(`${m}_axe`, '#2b2118', t => { line(t, 3, 13, 11, 4, HANDLE); blob(t, 8, 4, 3.4, 2.6, c, 0.6); blob(t, 11, 6, 2, 2.4, c) })
  draw(`${m}_shovel`, '#2b2118', t => { line(t, 3, 13, 10, 6, HANDLE); blob(t, 11, 4, 2.6, 2.6, c) })
  draw(`${m}_sword`, '#2b2118', t => { line(t, 2, 13, 4, 11, HANDLE); line(t, 3, 8, 7, 12, c[1]); line(t, 5, 10, 12, 3, c[0], 2); line(t, 6, 10, 13, 2, c[2]) })
  draw(`${m}_hoe`, '#2b2118', t => { line(t, 3, 13, 11, 5, HANDLE); line(t, 6, 3, 11, 3, c); line(t, 7, 4, 12, 4, c) })
}
// armour: [plain ones, light edge, dark edge, trim]
for (const [m, c, light, dark, trim] of [['leather', ['#9c5c36', '#955731', '#a3623b'], '#c07c50', '#6b3a1f', ['#5d3219', '#64371d']], ['iron', ['#c9ccd2', '#c3c6cd', '#cfd2d8'], '#f6f7f9', '#878b95', ['#7b808b', '#848994']], ['diamond', ['#4fd8cf', '#49d0c8', '#57dfd6'], '#c4fffa', '#1f9790', ['#1b827d', '#1f8b85']], ['golden', ['#f0c640', '#e8bc36', '#f6d050'], '#fff0a0', '#a8781a', ['#b8841e', '#c08c24']], ['netherite', ['#453d43', '#3e373c', '#4c444a'], '#7a6e76', '#1f1a1e', ['#8a5a3a', '#7e5034']]]) {
  /** A piece as a picture: is(x, y) says where it is, mark(x, y) where its trim runs. Lit from above on the left. */
  const icon = (slot, is, mark) => draw(`${m}_${slot}`, '#201a18', t => { const at = (x, y) => x > 0 && y > 0 && x < 15 && y < 15 && is(x < 8 ? x : 15 - x, y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y)) put(t, x, y, mark(x < 8 ? x : 15 - x, y) ? any(trim) : !at(x, y - 1) || !at(x - 1, y) ? light : !at(x, y + 1) || !at(x + 1, y) ? dark : any(c)) })
  icon('helmet', (x, y) => y >= 3 && y < 7 && x >= (y === 3 ? 4 : 3) || y >= 7 && y < 12 && x >= 3 && x < 6 || y === 2 && x === 7 || y > 6 && y < 9 && x === 7, (x, y) => x === 7 || y === 6)
  icon('chestplate', (x, y) => y >= 2 && y < 14 && (y < 4 ? x >= 2 && x < 6 : y < 7 ? x >= 1 : y < 12 ? x >= 4 : x >= 5), (x, y) => y === 11 || y === 4 && x > 4 || y === 6 && x < 4 || x === 7 && y > 7 && y < 10)
  icon('leggings', (x, y) => y >= 2 && y < 14 && x >= 4 && (y < 6 || x < 7), (x, y) => y === 3 || y === 9 && x < 7)
  icon('boots', (x, y) => y >= 4 && y < 13 && x < 7 && x >= (y < 9 ? 3 : 1), (x, y) => y === 5 || y === 12)
  fill(`${m}Skin`, () => any(c)); fill(`${m}Trim`, () => any(trim))
}
const plump = { apple: '#d8342b', goldenapple: '#f6cf4e' }
for (const [t, c] of Object.entries(plump)) draw(t, '#3a1512', () => { blob(t, 7.5, 9, 5, 4.6, c); put(t, 5, 7, '#ffffff'); put(t, 6, 6, '#ffd9d0'); line(t, 8, 4, 9, 2, '#6b4a26'); line(t, 10, 3, 11, 2, '#5a9a36') })
const cut = (t, meat, fat, edge) => draw(t, edge, () => { blob(t, 7.5, 8, 6.2, 4, fat, 0.35); blob(t, 7.5, 8, 5, 2.9, meat, 0.35); put(t, 6, 8, fat); put(t, 7, 8, fat) })
cut('beef', ['#c8322c', '#b82822'], '#f0b5a6', '#4a1512'); cut('steak', ['#7a4526', '#6a3a1f'], '#a5683c', '#2b170c')
cut('porkchop', ['#f08a8a', '#e87a7c'], '#fbd0c8', '#6e2e30'); cut('cookedporkchop', ['#c98a50', '#b87a42'], '#e8c08a', '#4a2c14')
cut('mutton', ['#d85048', '#c4403a'], '#f5d5c5', '#4a1512'); cut('cookedmutton', ['#8a5530', '#7a4826'], '#c08a58', '#2b170c')
for (const [t, c, edge] of [['chicken', ['#f3c3b0', '#eab09c'], '#7a4538'], ['cookedchicken', ['#c98440', '#b8742f'], '#4a2c14']]) draw(t, edge, () => { blob(t, 6, 6, 4.5, 4, c, -0.3); line(t, 9, 9, 12, 12, '#f2ead8', 2); put(t, 13, 12, '#f2ead8'); put(t, 12, 13, '#f2ead8') })
for (const [t, c, belly] of [['cod', '#b0946a', '#e2d2b0'], ['cookedcod', '#c8a060', '#ecd6a0'], ['salmon', '#c0483e', '#e8a090'], ['cookedsalmon', '#d8804a', '#f0b080']]) draw(t, '#3a2a20', () => { blob(t, 7, 8, 5.5, 2.8, c, 0.4); blob(t, 7, 9.5, 4, 1.2, belly, 0.4); line(t, 12, 3, 14, 5, c); line(t, 13, 6, 14, 7, c); line(t, 12, 5, 13, 6, c); put(t, 4, 9, '#111111') })
draw('rottenflesh', '#3a2012', t => { blob(t, 7.5, 8, 5.5, 4.4, ['#9a5a38', '#8a6a3a', '#7a4a2a'], 0.3); put(t, 6, 7, '#6a8a3a'); put(t, 9, 9, '#6a8a3a'); put(t, 10, 6, '#6a8a3a') })
draw('bread', '#4a2c14', t => { blob(t, 7.5, 8, 6.2, 3.6, ['#c08a42', '#b57f38'], 0.4); for (const x of [4, 7, 10]) line(t, x, 9 - (x - 7) * 0.4, x + 1, 6 - (x - 7) * 0.4, '#e8c07a') })
draw('carrot', '#5a2a0c', t => { for (let i = 0; i < 8; i++) blob(t, 4 + i, 12 - i, 0.6 + i * 0.22, 0.6 + i * 0.22, '#f0862a'); line(t, 12, 4, 14, 1, '#5a9a36'); line(t, 12, 4, 14, 4, '#4a8a2c'); line(t, 11, 3, 11, 1, '#5a9a36') })
draw('potato', '#5a3a1c', t => { blob(t, 7.5, 8, 5, 3.8, ['#c9a05a', '#bf9550'], 0.3); put(t, 5, 8, '#8a6435'); put(t, 9, 6, '#8a6435'); put(t, 10, 9, '#8a6435') })
draw('bakedpotato', '#3a200c', t => { blob(t, 7.5, 8, 5, 3.8, ['#a8702e', '#9a6426'], 0.3); blob(t, 7.5, 7, 2.6, 1.4, '#f2dc90', 0.3) })
draw('wheat', '#6a4a14', t => { for (const x of [0, 2, 4]) { line(t, 3 + x, 13, 8 + x, 4, ['#d9b04a', '#c99a35']); blob(t, 9 + x, 4, 1, 2.4, '#e8c76a') } })
draw('seeds', '#2a4a14', t => { for (const [x, y] of [[4, 6], [8, 4], [11, 7], [6, 10], [10, 11]]) blob(t, x, y, 1.1, 1.1, ['#7ab04a', '#9ac05a']) })
draw('stick', '#3a2812', t => line(t, 4, 13, 11, 4, HANDLE))
draw('coalLump', '#101012', t => { blob(t, 7.5, 8.5, 4.8, 4.2, ['#2c2d32', '#3a3c42', '#232428']); put(t, 6, 6, '#6a6c74') })
for (const [t, c, edge] of [['ironIngot', HEAD.iron, '#5a5c62'], ['goldIngot', ['#f6cf4e', '#ffe58a', '#eebf38'], '#7a5510']]) draw(t, edge, () => { blob(t, 7.5, 8, 6, 2.8, c, 0.4); line(t, 3, 9, 12, 5, c[2 % c.length]) })
for (const [t, c, edge] of [['gem', HEAD.diamond, '#125a60'], ['greenGem', ['#2fd060', '#1fb04c', '#86f2a4'], '#0c4a20']]) draw(t, edge, () => { blob(t, 7.5, 7.5, 5, 5, c); line(t, 5, 5, 7, 4, '#ffffff'); put(t, 4, 7, '#ffffff'); line(t, 6, 11, 10, 10, c[1]) })
draw('flint', '#101012', t => { blob(t, 7, 9, 4, 4, ['#3a3b42', '#2c2d33', '#4a4c55'], 0.5); line(t, 9, 5, 11, 3, '#5a5c66'); put(t, 6, 7, '#7a7c86') })
draw('flint_and_steel', '#1a1a1e', t => { line(t, 3, 3, 8, 3, HEAD.iron); line(t, 3, 3, 3, 8, HEAD.iron); line(t, 3, 8, 7, 8, HEAD.iron); put(t, 8, 4, '#cfd2d8'); blob(t, 11, 11, 2.6, 2.6, ['#3a3b42', '#4a4c55'], 0.4) })
for (const [t, c] of [['bucket', 0], ['waterbucket', ['#2f7fc0', '#4a9ad8']], ['lavabucket', ['#f07c1f', '#ffc23d']], ['milk', ['#ffffff', '#ecebe6']]]) draw(t, '#3a3b40', () => { for (let y = 5; y < 14; y++) { const w = 5 - Math.floor((y - 5) / 3); for (let x = 8 - w; x < 8 + w; x++) put(t, x, y, x < 7 ? '#d8dade' : any(['#b0b3ba', '#9ea1a8'])) } blob(t, 7.5, 5, 4.4, 1.5, c || '#55575e') })
draw('doorItem', '#4a3218', t => { for (let y = 1; y < 15; y++) for (let x = 4; x < 12; x++) if (!(y > 2 && y < 6 && x > 4 && x < 11 && x !== 7 && x !== 8)) put(t, x, y, x === 7 ? '#7d5c33' : any(['#c19861', '#b2884f'])); put(t, 10, 8, '#3a3a3f') })
draw('leather', '#3a200c', t => { blob(t, 7.5, 8, 5, 5, ['#a5623a', '#96572f']); for (const [x, y] of [[3, 3], [12, 3], [3, 13], [12, 13]]) blob(t, x, y, 1.6, 1.6, '#a5623a') })
draw('feather', '#8a8a92', t => { line(t, 3, 13, 12, 3, '#c8c8d0'); blob(t, 9, 6, 3.6, 2, '#ffffff', 1); line(t, 5, 11, 12, 3, '#d8d8e0') })
draw('bone', '#6a6a5a', t => { line(t, 4, 12, 11, 5, '#f0eee0', 2); for (const [x, y] of [[3, 11], [5, 13], [11, 3], [13, 5]]) blob(t, x, y, 1.1, 1.1, '#f8f6ea') })
draw('string', 0, t => { line(t, 3, 13, 6, 8, '#f0f0f0'); line(t, 6, 8, 9, 9, '#dcdcdc'); line(t, 9, 9, 12, 3, '#f0f0f0'); line(t, 3, 5, 7, 4, '#dcdcdc') })
draw('gunpowder', '#3a3a3f', t => { blob(t, 7.5, 11, 5, 2.6, ['#6a6b72', '#55565c', '#808288']); blob(t, 7.5, 9, 2.6, 2, ['#808288', '#6a6b72']) })
draw('elytra', '#3a3a46', t => { for (let y = 2; y < 14; y++) for (let x = 0; x < 6; x++) if (x >= (y - 6) * 0.7 - 1 && x <= 6 - Math.max(0, 4 - y)) for (const i of [7 - x, 8 + x]) put(t, i, y, any(['#a9a9bb', '#9c9caf', '#b6b6c6'])) })
{   // the shulker box: a purple lid with a raised rim that bites into the base with three teeth
  const LID = ['#976997', '#8f628f', '#9f709f'], LIGHT = '#b488b4', LOW = '#6d466d', GAP = '#3a223a', BASE = ['#835683', '#7b507b', '#8a5c8a']
  fill('shellTop', (x, y) => { const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) - 0.5; return r === 7 ? LOW : r === 6 ? (x + y < 15 ? LIGHT : any(LID)) : r === 4 ? (x + y < 15 ? LOW : LIGHT) : any(LID) })
  fill('shellSide', (x, y) => { const tooth = x < 4 || x > 11 || x > 5 && x < 10, seam = tooth ? 11 : 8; return y === 0 ? LIGHT : y === seam ? GAP : y < seam ? (y === seam - 1 ? LOW : x === 0 || x === 15 ? LOW : any(LID)) : y === 15 ? LOW : any(BASE) })
}
draw('shell', '#3a223a', t => { blob(t, 7.5, 8, 6, 5, ['#976997', '#8f628f', '#9f709f']); line(t, 4, 5, 9, 4, '#c29ac2'); line(t, 3, 7, 3, 9, '#b488b4'); for (const x of [4, 5, 9, 10]) line(t, x, 11, x, 13, '#6d466d') })
draw('stormwings', '#1a2440', t => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) line(t, 7.5 + s, 4 + i, 7.5 + s * (7 - i), 3 + i * 2.4, ['#8fb4ff', '#b8d0ff', '#6a8ce8'], 2); line(t, 8, 2, 7, 8, '#ffe07a'); line(t, 7, 8, 8, 13, '#ffe07a') })
draw('storm_chestplate', '#0e0c10', t => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(t, 7.5 + s * 3, 4 + i * 1.6, 7.5 + s * 7, 2 + i * 2.6, ['#8fb4ff', '#b8d0ff', '#6a8ce8'], 2); for (let y = 3; y < 14; y++) for (let x = 4; x < 12; x++) if (y > 4 || x < 6 || x > 9) put(t, x, y, y > 11 ? any(['#ffd94a', '#f4c430']) : x === 4 || y === 3 ? '#7a727c' : any(['#4a4248', '#3e373d', '#564d54'])); line(t, 8, 6, 7, 9, '#ffe07a'); line(t, 7, 9, 8, 11, '#ffe07a') })
// the powers of the great lords: a fruit covered with curls, and a gourd
for (const [name, edge, c, curl] of [['thunderfruit', '#5a4408', ['#ffe04a', '#f4c82a', '#fff09a'], '#9a6a10'], ['dragonfruit', '#101c4a', ['#4a7af0', '#3a62d8', '#7aa4ff'], '#1a2a7a'], ['darkfruit', '#0a0614', ['#5a3a86', '#482c70', '#7450a4'], '#1c0f30'], ['sandfruit', '#4a3410', ['#dcb878', '#c8a05c', '#ecd09a'], '#7a5426'], ['pterafruit', '#2a0c08', ['#4a3a40', '#3a2c32', '#5e4a50'], '#ff7a2a'], ['brachiofruit', '#16300e', ['#8ac85a', '#74b048', '#a8e078'], '#2e4a8a'], ['soulfruit', '#4a1238', ['#ffb0d8', '#f890c4', '#ffd4ea'], '#fff6c0'],
  ['flamefruit', '#4a1408', ['#ff8a2a', '#f06a1a', '#ffb04a'], '#a82a10'], ['icefruit', '#1a4a6a', ['#b8ecff', '#94dcf8', '#dcf8ff'], '#4a9ac8'], ['sparkfruit', '#1a2a5a', ['#a8c8ff', '#8ab0f8', '#e0ecff'], '#ffd83a'], ['smilefruit', '#4a1430', ['#f05a8a', '#e04478', '#ff86ac'], '#fff0f4'], ['ancientfruit', '#22300e', ['#7a9a4a', '#66863a', '#94b464'], '#38501a'],
  ['bladefruit', '#2a2e38', ['#b4bcc8', '#9ca4b2', '#d4dae2'], '#5a6270'], ['thornfruit', '#3a1420', ['#8a4a5a', '#763c4c', '#a4606e'], '#3a101c'], ['waxfruit', '#6a6040', ['#f4ecd0', '#e8dcb8', '#fffaea'], '#b8a878'], ['bombfruit', '#141416', ['#4a4a52', '#3c3c44', '#5e5e68'], '#ff6a2a'], ['kilofruit', '#5a4a10', ['#fff09a', '#f8e270', '#fff8c8'], '#c89a20'], ['molefruit', '#2e1c0e', ['#a87a4a', '#94683c', '#c0925e'], '#5a3818'], ['handfruit', '#4a1a4a', ['#f0a8e0', '#e08cd0', '#ffcaf2'], '#9a3a8a']]) for (const [id, rim] of [[name, edge], [`true${name}`, '#ffd23a']]) if (id === name || ITEMS[id]) draw(id, rim, t => { blob(t, 7.5, 9, 5.4, 5, c); for (const [x, y] of [[4, 6], [9, 6], [6, 10], [11, 11]]) { line(t, x, y, x + 2, y, curl); put(t, x + 2, y + 1, curl); line(t, x, y + 2, x + 1, y + 2, curl); put(t, x, y + 1, curl) } line(t, 7, 1, 8, 4, '#4a8a2a'); line(t, 9, 2, 11, 1, '#6ab03a'); if (id !== name) for (const [x, y] of [[2, 3], [13, 5], [13, 13]]) { put(t, x, y, '#fffbe0'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(t, x + a, y + b, '#ffd23a') } })   // the true ones have a rim of gold
draw('grimoire', '#2a2010', t => { for (let y = 2; y < 14; y++) for (let x = 3; x < 13; x++) put(t, x, y, x === 12 ? '#efe4c4' : x === 3 || y === 2 || y === 13 ? '#c79a3c' : any(['#d9d2bd', '#cfc7b0', '#e2dcca'])); for (const [x, y] of [[6, 5], [9, 5], [6, 8], [9, 8]]) blob(t, x, y + 0.5, 1.3, 1.3, ['#2f9d58', '#46c274']); line(t, 8, 9, 7, 12, '#1c6b3e') })
draw('powersign', '#3a3a3a', t => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = i % 2 ? 3.4 : 6.6; line(t, 7.5, 7.5, 7.5 + Math.cos(a) * r, 7.5 + Math.sin(a) * r, '#d8d8d8') } blob(t, 7.5, 7.5, 2.6, 2.6, ['#ffffff', '#f0f0f0']) })   // the empty place for a power: a star, for it may be a fruit, a gourd or a book
draw('sandgourd', '#4a3410', t => { blob(t, 7.5, 11, 4.6, 3.8, ['#d9b877', '#c8a462', '#e6c98c']); blob(t, 7.5, 5.6, 3, 2.8, ['#d9b877', '#c8a462', '#e6c98c']); line(t, 7, 1, 8, 2, '#7a5a2a'); line(t, 5, 8, 10, 8, '#a82a24'); for (const x of [5, 8, 10]) line(t, x, 10, x + 1, 13, '#3a4660') })
draw('firework', '#3b1512', t => { for (let y = 5; y < 11; y++) for (let x = 6; x < 10; x++) put(t, x, y, x % 2 ? '#d8d4cc' : '#4a78d8'); blob(t, 7.5, 3.6, 1.6, 1.4, '#2f5ab0'); line(t, 7, 11, 7, 14, '#8a6a3c') })
draw('rocket', '#3b1512', t => { for (let y = 3; y < 11; y++) for (let x = 6; x < 10; x++) put(t, x, y, (x + y) % 4 < 2 ? '#d8d4cc' : '#c7352b'); for (const [x, y] of [[7, 1], [8, 1], [6, 2], [7, 2], [8, 2], [9, 2]]) put(t, x, y, '#a3261f'); for (let y = 11; y < 15; y++) put(t, 7, y, '#8a6a3c') })
fill('elytraSkin', (x, y) => any(x === 7 || x === 8 ? ['#c3c9d2', '#bbc2cc'] : ['#e6eaef', '#dde2e9', '#eff2f5']))
draw('enderpearl', '#0c2a26', t => { blob(t, 7.5, 8, 5, 5, ['#1f6b5e', '#18584d', '#2a8272']); blob(t, 7.5, 8, 2.4, 2.4, ['#0f3b34', '#134a41']); for (const [x, y] of [[5, 5], [6, 5], [5, 6]]) put(t, x, y, '#b8f5e0') })
draw('boat', '#2b1c0e', t => { for (let y = 6; y < 12; y++) { const w = 7 - Math.max(0, y - 8); for (let x = 8 - w; x < 8 + w; x++) if (y > 7 || x < 3 || x > 12) put(t, x, y, y === 8 ? '#6b4e2c' : any(['#b08a50', '#9c7340', '#a57e48'])) } line(t, 11, 2, 5, 13, '#8a6435') })
draw('slimeball', '#2a5a1c', t => { blob(t, 7.5, 8.5, 4.6, 4.4, ['#7ac85a', '#6ab84c']); put(t, 6, 6, '#c8f0b0'); put(t, 5, 7, '#c8f0b0') })
draw('arrow', '#2b2118', t => { line(t, 4, 12, 11, 5, HANDLE); blob(t, 12, 4, 1.3, 1.3, '#c8cace'); line(t, 2, 12, 4, 14, '#f0f0f0'); line(t, 3, 11, 5, 13, '#d8d8d8') })
draw('bow', '#2b2118', t => { line(t, 12, 3, 5, 3, HANDLE); line(t, 5, 3, 2, 6, HANDLE); line(t, 2, 6, 2, 13, HANDLE); line(t, 12, 3, 2, 13, '#e8e8e8') })
for (const n of [0, 1, 2]) draw(`bow${n}`, '#2b2118', t => { line(t, 12, 3, 5, 3, HANDLE); line(t, 5, 3, 2, 6, HANDLE); line(t, 2, 6, 2, 13, HANDLE); const e = 8 + n; line(t, 12, 3, e, e + 1, '#e8e8e8'); line(t, 2, 13, e, e + 1, '#e8e8e8'); line(t, 2 + n, 3 + n, e, e + 1, '#b08a50'); blob(t, 1.5 + n, 2.5 + n, 1.2, 1.2, '#dfe3ea'); put(t, e, e, '#ffffff'); put(t, e - 1, e + 1, '#ffffff') })
draw('shield', '#1e1610', t => {   // dark boards in an iron rim, with a boss in the middle
  const wide = y => y < 10 ? 5 : [5, 4, 3, 2, 1][y - 10], inside = (x, y) => y > 0 && y < 15 && Math.abs(x - 7.5) < wide(y)
  for (let y = 1; y < 15; y++) for (let x = 2; x < 14; x++) if (inside(x, y)) {
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1), d = Math.hypot(x - 7.5, y - 6.5)
    put(t, x, y, edge ? x < 8 && y < 9 ? '#b9bec6' : '#7f858e' : d < 1 ? '#e2e5ea' : d < 2.2 ? '#8d939c' : x % 3 === 1 ? '#4a321c' : any(['#6b4a2a', '#75522f', '#624325']))
  }
})
draw('map', '#5a4426', t => { for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) put(t, x, y, '#e8d4a6'); blob(t, 7.5, 8, 4.4, 4, '#7aa0a4'); blob(t, 7, 8, 3, 2.8, ['#76a04a', '#6a9440']); put(t, 8, 9, '#c0281c'); put(t, 9, 8, '#c0281c') })

for (const [t, c, edge] of [['copperIngot', ['#d8764a', '#f0a07a', '#c2643a'], '#6a2e14']]) draw(t, edge, () => { blob(t, 7.5, 8, 6, 2.8, c, 0.4); line(t, 3, 9, 12, 5, c[1]) })
for (const [t, c, edge] of [['rawiron', ['#d8b098', '#c89a80', '#e8c8b4'], '#5a4030'], ['rawcopper', ['#d8764a', '#c2643a', '#4fae8a'], '#5a2a14'], ['rawgold', ['#f6cf4e', '#e0ac30', '#ffe58a'], '#7a5510']]) draw(t, edge, () => { blob(t, 6, 9, 4, 3.6, c); blob(t, 10, 7, 3.6, 3.2, c); put(t, 9, 5, c[2]) })
for (const [t, c, edge] of [['ironnugget', HEAD.iron, '#5a5c62'], ['goldnugget', ['#f6cf4e', '#ffe58a'], '#7a5510']]) draw(t, edge, () => blob(t, 7.5, 8, 2.8, 2.2, c, 0.4))
for (const [t, c, edge] of [['clayball', ['#a0a6b2', '#b0b6c0'], '#4e535e'], ['snowball', ['#ffffff', '#e8f0fa'], '#8a9ab0'], ['egg', ['#e8d8b8', '#f2e6cc'], '#7a6a4a']]) draw(t, edge, () => { blob(t, 7.5, 8.5, t === 'egg' ? 3.6 : 4.4, 4.6, c); put(t, 6, 6, '#ffffff') })
for (const [t, c, edge] of [['redstoneDust', ['#d81e14', '#a8120c', '#ff4a3a'], '#4a0806'], ['bonemeal', ['#f4f4ee', '#dcdcd4', '#ffffff'], '#7a7a70'], ['sugar', ['#ffffff', '#f0f0f4'], '#9a9aa6']]) draw(t, edge, () => { blob(t, 7.5, 11, 5, 2.6, c); blob(t, 7.5, 9, 2.8, 2, c) })
draw('lapisGem', '#101f52', t => { blob(t, 7.5, 8, 4.4, 4, ['#2450c0', '#3462d4', '#183a92'], 0.3); put(t, 6, 6, '#8aa8f4') })
draw('claybrick', '#4a1a12', t => blob(t, 7.5, 8, 6, 2.6, ['#a34b3c', '#b45c4a', '#97432f'], 0.4))
draw('paper', '#8a8a8a', t => { for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) if (Math.abs(x - y) < 7) put(t, x, y, y % 3 === 1 && x > 4 && x < 11 ? '#d8d8d4' : '#f6f6f2') })
draw('book', '#2a1a10', t => { for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) put(t, x, y, y > 10 ? '#f0ead8' : x < 5 ? '#6a3a20' : any(['#8a4a28', '#96532f'])) })
draw('bowl', '#2b1c0e', t => { for (let y = 7; y < 13; y++) { const w = 6 - Math.max(0, y - 9); for (let x = 8 - w; x < 8 + w; x++) put(t, x, y, y === 7 ? '#5d4327' : any(['#9c7340', '#8a6435'])) } })
draw('beetrootsoup', '#2b1c0e', t => { for (let y = 7; y < 13; y++) { const w = 6 - Math.max(0, y - 9); for (let x = 8 - w; x < 8 + w; x++) put(t, x, y, y < 9 && x > 3 && x < 12 ? '#a02a34' : any(['#9c7340', '#8a6435'])) } })
draw('beetroot', '#3a0c14', t => { blob(t, 7, 10, 3.8, 3.4, ['#a02a34', '#b43642']); line(t, 8, 7, 10, 2, ['#4a9a3a', '#a8303a']); line(t, 7, 7, 5, 2, ['#4a9a3a', '#a8303a']); put(t, 5, 9, '#d8606a') })
draw('goldencarrot', '#7a5510', t => { for (let i = 0; i < 8; i++) blob(t, 4 + i, 12 - i, 0.6 + i * 0.22, 0.6 + i * 0.22, ['#f6cf4e', '#ffe58a']); line(t, 12, 4, 14, 1, '#5a9a36'); line(t, 12, 4, 14, 4, '#4a8a2c') })
draw('poisonouspotato', '#3a4a1c', t => { blob(t, 7.5, 8, 5, 3.8, ['#b0b050', '#a2a848'], 0.3); for (const [x, y] of [[5, 8], [9, 6], [10, 9], [7, 10]]) put(t, x, y, '#5a7a2a') })
draw('melonslice', '#2a3a10', t => { for (let y = 5; y < 13; y++) for (let x = 2; x < 14; x++) { const d = Math.hypot(x - 7.5, y - 5); if (d < 7) put(t, x, y, d > 5.8 ? '#5f8424' : d > 4.9 ? '#d8e0a0' : (x * 3 + y * 5) % 11 ? any(['#e04a3a', '#d84234']) : '#2a1812') } })
draw('spidereye', '#2a0a10', t => { blob(t, 7.5, 8, 4.4, 4, ['#a8202a', '#8a1822']); blob(t, 6, 7, 1.6, 1.4, '#e89098'); put(t, 6, 7, '#1a0508'); line(t, 10, 11, 13, 13, '#8a1822') })
for (const [t, c] of [['beetrootseeds', ['#b89a6a', '#a88858']], ['pumpkinseeds', ['#f0e6c0', '#e0d4a8']], ['melonseeds', ['#4a4038', '#5a5046']]]) draw(t, '#2a2014', () => { for (const [x, y] of [[4, 6], [8, 4], [11, 7], [6, 10], [10, 11]]) blob(t, x, y, 1.1, 1.3, c) })
draw('shears', '#2b2b30', t => { line(t, 3, 3, 9, 9, HEAD.iron); line(t, 8, 2, 10, 8, HEAD.iron); blob(t, 11, 11, 2, 2, ['#8a8d96', '#7a7d86']); put(t, 11, 11, '#000000', 0); blob(t, 8, 12, 1.8, 1.8, ['#8a8d96', '#7a7d86']); put(t, 8, 12, '#000000', 0) })
for (const [t, ring, plate] of [['compass', ['#8a8d96', '#a8acb6'], '#4a4c55'], ['clock', ['#f6cf4e', '#e0ac30'], '#3a5fa8']]) draw(t, '#1c1c20', () => { blob(t, 7.5, 7.5, 6, 6, ring); blob(t, 7.5, 7.5, 4, 4, plate); if (t === 'compass') { line(t, 7, 7, 10, 4, '#e0281c'); line(t, 7, 8, 5, 10, '#e8e8ec') } else { for (let x = 4; x < 12; x++) for (let y = 8; y < 12; y++) if (Math.hypot(x - 7.5, y - 7.5) < 4) put(t, x, y, '#1a2348'); blob(t, 7.5, 5.5, 1.3, 1.3, '#ffe58a') } })
draw('bedItem', '#2b1c14', t => { for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) put(t, 2 + i, 11 - Math.floor(i / 2) - j + 1, j < 1 ? '#9c7340' : i > 7 ? '#f0f0f0' : any(['#b02a24', '#ba302a'])); put(t, 3, 13, '#8a6435'); put(t, 12, 8, '#8a6435') })

// ---- from the other islands
fill('netherrack', () => any(['#6e2a2a', '#7a3030', '#622424'])); spots('netherrack', ['#8c3c3a', '#4e1c1c'], 20, 3)
fill('netherBricks', (x, y) => y % 4 === 3 || (x + (y >> 2) % 2 * 4) % 8 === 7 ? '#1a0c10' : any(['#38191f', '#301419', '#402026']))
fill('soulSand', () => any(['#544033', '#4a382c', '#5e493b'])); for (const [x, y] of [[3, 4], [10, 3], [6, 10], [12, 11]]) for (const [i, j] of [[0, 0], [2, 0], [0, 2], [1, 2], [2, 2]]) put('soulSand', x + i, y + j, '#33251c')
fill('magma', () => any(['#4a2018', '#3e1a14', '#562a1c'])); spots('magma', ['#f08a1e', '#ffc23d', '#d8561a'], 22, 3)
fill('glowstone', () => any(['#d9a24a', '#c08836', '#f0c060'])); spots('glowstone', ['#fff0b0', '#ffe07a', '#8a5c24'], 26, 2, 2)
copy('netherrack', 'quartz'); for (let n = 0; n < 7; n++) { const x = 1 + Math.floor(rnd() * 12), y = 1 + Math.floor(rnd() * 12); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]]) if (rnd() < 0.85) put('quartz', x + i, y + j, any(['#f4eee6', '#e0d4c8', '#ffffff'])) }
fill('quartzBlock', (x, y) => x === 0 || y === 0 ? '#fbf8f4' : x === 15 || y === 15 ? '#cfc6bc' : any(['#ece6df', '#e8e1d9', '#f0ebe5']))
fill('ancientDebris', (x, y) => { const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return Math.floor(r) % 3 === 1 ? any(['#8a6a5c', '#7a5c50']) : any(['#5a4038', '#4c342e', '#644a40']) }); spots('ancientDebris', ['#c8a894'], 5)
fill('basalt', x => any(x % 4 === 1 ? ['#3a3a40', '#36363c'] : ['#54545c', '#4c4c54', '#5c5c64']))
fill('packedIce', () => any(['#7fa8ee', '#86aff2', '#90b6f4'])); spots('packedIce', ['#a8c8fa', '#6f98e2'], 10, 4)
copy('cobble', 'mossyCobblestone'); spots('mossyCobblestone', ['#5a7a3a', '#6a8c44', '#4c6a30'], 26, 3, 2)
fill('mycelium', () => any(['#7a6a72', '#86767e', '#6e5f68'])); spots('mycelium', ['#a294a0', '#5c4e58'], 18); copy('dirt', 'myceliumSide'); for (let x = 0; x < N; x++) for (let y = 0, deep = 3 + Math.floor(rnd() * 3); y < deep; y++) put('myceliumSide', x, y, any(['#7a6a72', '#86767e', '#6e5f68']))
fill('redCap', () => any(['#c42a26', '#b82420', '#ce322c'])); for (const [x, y, r] of [[4, 4, 2.2], [12, 6, 1.6], [7, 12, 2]]) blob('redCap', x, y, r, r, ['#f2e8e0', '#e6dad0'])
fill('brownCap', () => any(['#94704e', '#8a6846', '#9c7856'])); spots('brownCap', ['#a8865f'], 8, 2, 2); fill('capStem', x => any(x % 3 ? ['#d8d0c4', '#d0c8bc'] : ['#c4bbae']))
fill('prismarine', () => any(['#5f9c8e', '#6aa898', '#549082'])); spots('prismarine', ['#3f7468', '#86c4b4'], 18, 3)
fill('seaLantern', (x, y) => Math.min(x, y, 15 - x, 15 - y) < 1 ? '#8ab8b0' : any(['#d8f0e8', '#c4e4dc', '#eefaf6']))
fill('spawner', (x, y) => x % 5 === 0 || y % 5 === 0 ? any(['#2a3a44', '#22303a', '#334652']) : ['#101820', 0])
fill('netheriteBlock', (x, y) => x === 0 || y === 0 ? '#6a5f66' : x === 15 || y === 15 ? '#1f1a1e' : any(['#443c42', '#3c353a', '#4c444a']))
fill('hayTop', (x, y) => Math.floor(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5))) % 2 ? any(['#c8a02c', '#b89026']) : any(['#dcb840', '#e6c450'])); fill('haySide', (x, y) => y === 3 || y === 12 ? '#a83a24' : any(x % 3 ? ['#dcb840', '#d2ac36'] : ['#b89026']))
fill('canopy', () => [any(['#2f7a1e', '#286c18', '#3a8a26', '#1f5a14']), rnd() < 0.15 ? 0 : 255])
for (const [t, c] of [['redMushroom', ['#d0302a', '#e04038']], ['brownMushroom', ['#a07a56', '#8c6846']]]) draw(t, 0, () => { line(t, 7, 15, 7, 10, '#e0d6c8', 2); blob(t, 7.5, 9, 4, 2.6, c); if (t === 'redMushroom') for (const [x, y] of [[5, 8], [9, 7], [10, 10]]) put(t, x, y, '#ffffff') })
fill('enchanterTop', (x, y) => Math.min(x, y, 15 - x, 15 - y) < 2 ? any(['#1f1530', '#17101f']) : Math.abs(x - 7.5) < 4 && Math.abs(y - 7.5) < 3 ? (x === 7 || x === 8 ? '#c8b890' : (y + x) % 3 ? '#f2ead2' : '#8a7ab0') : any(['#a02a24', '#b03028'])); fill('enchanterSide', (x, y) => y < 7 ? any(['#a02a24', '#b03028', '#8e221e']) : any(['#1f1530', '#17101f', '#2a1d42'])); for (const x of [1, 14]) for (let y = 4; y < 9; y++) put('enchanterSide', x, y, '#5fe8e0')
for (const [t, c, edge] of [['netheriteIngot', HEAD.netherite, '#1a1518'], ['netherbrick', ['#48222a', '#38191f'], '#1a0c10']]) draw(t, edge, () => { blob(t, 7.5, 8, 6, 2.8, c, 0.4); line(t, 3, 9, 12, 5, c[2 % c.length]) })
draw('scrap', '#2a1c18', t => { blob(t, 6, 9, 3.6, 3, ['#7a5c50', '#8a6a5c', '#5a4038']); blob(t, 10, 7, 3, 2.6, ['#8a6a5c', '#c8a894']) })
draw('quartzGem', '#6a5a50', t => { blob(t, 6, 9, 3, 4, ['#f4eee6', '#e0d4c8'], 0.4); blob(t, 10, 7, 2.6, 4, ['#ffffff', '#ece2d8'], -0.3) })
for (const [t, c, edge] of [['glowstonedust', ['#ffe07a', '#d9a24a', '#fff0b0'], '#6a4a1a'], ['blazepowder', ['#ffb52e', '#f08a1e', '#ffe07a'], '#6a2e0a']]) draw(t, edge, () => { blob(t, 7.5, 11, 5, 2.6, c); blob(t, 7.5, 9, 2.8, 2, c) })
draw('blazerod', '#6a3a0a', t => line(t, 4, 13, 11, 3, ['#ffc23d', '#f0962c', '#ffe07a'], 2)); draw('magmacream', '#5a2a0a', t => { blob(t, 7.5, 8.5, 4.6, 4.4, ['#e8961e', '#c8b03a']); blob(t, 6, 8, 2, 2, '#ffd75a') })
for (const [t, c] of [['bottle', null], ['waterbottle', '#3f78d8'], ...POTIONS.map(p => [p[0], p[6]])]) draw(t, '#3a4450', () => { blob(t, 7.5, 10, 4.2, 3.8, '#c8dce6'); line(t, 7, 3, 7, 6, '#c8dce6', 2); line(t, 6, 2, 9, 2, '#a87a4a'); if (c) blob(t, 7.5, 10.6, 3.3, 2.7, c); else blob(t, 7.5, 10, 3.2, 2.8, '#e8f4fa'); put(t, 6, 8, '#ffffff') })
draw('fishingrod', '#2b2118', t => { line(t, 2, 13, 12, 3, HANDLE); line(t, 13, 3, 13, 11, '#e8e8e8'); put(t, 13, 12, '#c0281c') })
draw('mushroomstew', '#2b1c0e', t => { for (let y = 7; y < 13; y++) { const w = 6 - Math.max(0, y - 9); for (let x = 8 - w; x < 8 + w; x++) put(t, x, y, y < 9 && x > 3 && x < 12 ? any(['#c89a78', '#d8b090', '#b8433c']) : any(['#9c7340', '#8a6435'])) } })

// ---- from the sea
fill('kelp', () => ['#2f6a34', 0]); for (let y = 0; y < N; y++) { const x = 7 + Math.round(Math.sin(y / 16 * 6.283)); put('kelp', x, y, '#2f6a34'); put('kelp', x + 1, y, '#3c7f3a'); if (y % 4 < 2) for (let i = 2; i < 6; i++) put('kelp', y % 8 < 4 ? x + i : x + 1 - i, y + (i > 3), any(['#4a9440', '#3c7f3a', '#5aa84a'])) }
fill('seagrass', () => ['#3f8f3a', 0]); for (const [x, tall] of [[2, 8], [4, 12], [6, 10], [8, 14], [10, 9], [12, 12], [14, 7]]) for (let y = 0; y < tall; y++) put('seagrass', x + Math.round(Math.sin(y / 3 + x) * 0.8), 15 - y, any(['#3f8f3a', '#54a848', '#2f7a34']))
for (const [t, c] of [['Pink', ['#d8589c', '#c64a8c', '#e878b4']], ['Yellow', ['#dcc83c', '#ccb42e', '#ecdc60']], ['Blue', ['#3458d0', '#2a48b8', '#4a70e4']], ['Red', ['#b82a38', '#a4202e', '#cc3c48']]]) {
  fill(`coral${t}`, (x, y) => (x + Math.round(Math.sin(y / 2.5) * 2)) % 4 === 0 ? c[1] : any(c)); spots(`coral${t}`, [c[2], c[1]], 14, 2, 2)
  if (ART[`fan${t}`]) { const f = `fan${t}`; fill(f, () => [c[0], 0]); for (const a of [-1.1, -0.6, -0.2, 0.2, 0.6, 1.1]) for (let d = 0; d < 13; d += 0.5) { const x = Math.round(7.5 + Math.sin(a) * d), y = Math.round(15 - Math.cos(a) * d); put(f, x, y, any(c)); if (d > 6 && rnd() < 0.5) put(f, x + 1, y, any(c)) } }
}
fill('seaPickle', () => ['#6a7a3a', 0]); for (const [x, tall] of [[3, 6], [8, 9], [11, 5]]) for (let y = 0; y < tall; y++) for (let i = 0; i < 3; i++) put('seaPickle', x + i, 15 - y, y > tall - 3 ? '#d8f08a' : any(['#5a7a3a', '#6a8a44']))
draw('inksac', '#0a0a12', t => { blob(t, 7.5, 9, 4.4, 4, ['#23232e', '#2e2e3c']); line(t, 7, 3, 8, 5, '#3a3a4a', 2) }); fill('driedkelp', (x, y) => x > 2 && x < 13 && y > 2 && y < 13 ? any(['#2f3a24', '#3a462c', '#263020']) : ['#263020', 0])

// ---- skins. Faces fill their side of the head; the rest repeats like cloth.
const cloth = (t, colors, marks) => { fill(t, () => any(colors)); if (marks) spots(t, marks, 9, 2, 2) }
// grey, to be dyed: scales, skin or leather, cloth, feathers or hair
fill('grain', (x, y) => any((y + Math.round(Math.sin(x * 0.785) * 1.2) + 16) % 5 ? ['#f0f0f0', '#e6e6e6', '#ebebeb', '#dedede', '#f7f7f7'] : ['#d6d6d6', '#cecece', '#dedede']))   // loose sand with the ripples of the wind
for (const tile of ['marks', 'marks2']) {   // the same sand, and dark lines that wander over it
  copy('grain', tile)
  for (let n = 0; n < 4; n++) { let x = n * 4.1 + rnd() * 2, y = rnd() * N, way = rnd() * 6.28; for (let i = 0, long = 5 + rnd() * 5; i < long; i++) { put(tile, Math.floor(x + N) % N, Math.floor(y + N) % N, '#343c62'); way += (rnd() - 0.5) * 1.5; x += Math.cos(way); y += Math.sin(way) } }
}
fill('scale', (x, y) => { const row = y >> 2, a = (x + (row & 1) * 2) & 3, b = y & 3; return any(b === 3 || b === 2 && (a === 0 || a === 3) ? ['#a2a2a2', '#9a9a9a'] : b ? ['#e2e2e2', '#d8d8d8'] : ['#f6f6f6', '#eeeeee']) })
fill('hide', () => any(['#f2f2f2', '#e8e8e8', '#ececec', '#dedede'])); fill('weave', (x, y) => any((x + y) % 4 ? ['#ececec', '#e4e4e4'] : ['#d2d2d2', '#cacaca']) ); fill('plume', (x, y) => any((x + (y >> 2)) % 3 ? ['#eeeeee', '#e2e2e2'] : ['#bcbcbc', '#b4b4b4']))
const face = (t, base, dots) => { copy(base, t); for (const [x, y, w, h, c] of dots) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(t, x + i, y + j, c) }
clear('none')
cloth('hoodie', ['#b9a7dc', '#b19fd6', '#c0afe2']); cloth('sleeve', ['#a492cb', '#9d8bc5', '#ab9ad0']); cloth('jeans', ['#33415e', '#2e3b56', '#394867']); cloth('shoe', ['#2f9a52', '#2a8d4a', '#35a55b']); cloth('skin', ['#c98f68', '#c58a63', '#cd946d']); cloth('hair', ['#241a16', '#2c201a', '#1d1512'])
face('face', 'skin', [[0, 0, 16, 4, '#241a16'], [0, 4, 3, 2, '#2c201a'], [12, 4, 4, 1, '#2c201a'], [2, 6, 5, 1, '#d5d8de'], [9, 6, 5, 1, '#d5d8de'], [2, 10, 5, 1, '#d5d8de'], [9, 10, 5, 1, '#d5d8de'], [2, 7, 1, 3, '#d5d8de'], [6, 7, 1, 3, '#d5d8de'], [9, 7, 1, 3, '#d5d8de'], [13, 7, 1, 3, '#d5d8de'], [7, 7, 2, 1, '#d5d8de'], [3, 7, 3, 3, '#f3f0ea'], [10, 7, 3, 3, '#f3f0ea'], [4, 8, 2, 2, '#3a2418'], [10, 8, 2, 2, '#3a2418'], [7, 9, 2, 3, '#b87d58'], [5, 13, 6, 1, '#8f4f42'], [3, 12, 1, 1, '#a87452'], [12, 12, 1, 1, '#a87452']])
face('haired', 'skin', [[0, 0, 16, 7, '#241a16'], [0, 7, 5, 3, '#2c201a'], [7, 7, 9, 1, '#d5d8de']])
cloth('zombie', ['#5f9a4e', '#578f47', '#68a556'], ['#4a7a3c']); cloth('rag', ['#3a8f96', '#33838a', '#4199a0'], ['#2a6a70'])
face('zombieFace', 'zombie', [[2, 7, 4, 2, '#16240f'], [10, 7, 4, 2, '#16240f'], [6, 10, 4, 2, '#477a38'], [4, 13, 8, 1, '#2f5226']])
cloth('boneSkin', ['#d3d3cc', '#c8c8c0', '#dcdcd5'], ['#a8a8a0']); face('skull', 'boneSkin', [[2, 7, 4, 3, '#2a2a2a'], [10, 7, 4, 3, '#2a2a2a'], [7, 10, 2, 2, '#4a4a4a'], [3, 13, 10, 1, '#4a4a4a']])
cloth('creeper', ['#5fbf50', '#4fa943', '#74d165', '#8ade7c', '#3f8f36']); face('creeperFace', 'creeper', [[2, 4, 4, 4, '#0f1a0c'], [10, 4, 4, 4, '#0f1a0c'], [6, 8, 4, 5, '#0f1a0c'], [4, 10, 2, 5, '#0f1a0c'], [10, 10, 2, 5, '#0f1a0c']])
cloth('spider', ['#3a322c', '#322a26', '#443a33'], ['#26201c']); face('spiderFace', 'spider', [[2, 6, 3, 3, '#d02020'], [11, 6, 3, 3, '#d02020'], [6, 4, 2, 2, '#a01818'], [9, 4, 2, 2, '#a01818'], [5, 12, 2, 3, '#8a7a6a'], [9, 12, 2, 3, '#8a7a6a']])
cloth('slime', ['#76c85c', '#6abc50', '#82d468']); face('slimeFace', 'slime', [[2, 5, 4, 4, '#1c3a14'], [10, 5, 4, 4, '#1c3a14'], [8, 11, 3, 2, '#1c3a14']])
cloth('ender', ['#17131c', '#120f16', '#1d1824'], ['#0a080d']); cloth('enderEye', ['#e58cff', '#d873f7'])
cloth('copper', ['#d9794f', '#cf6f47', '#e58a5e'], ['#b85c38']); cloth('copperDark', ['#a8512f', '#9c4929', '#b45a36'], ['#7d3a20'])
for (const t of ['copper', 'copperDark']) for (let i = 0; i < 16; i++) for (const [x, y] of [[i, 0], [i, 15], [0, i], [15, i]]) put(t, x, y, '#5c2a18')
face('copperFace', 'copper', [[2, 5, 4, 5, '#5c2a18'], [10, 5, 4, 5, '#5c2a18'], [3, 6, 2, 3, '#1c0f0a'], [11, 6, 2, 3, '#1c0f0a'], [3, 6, 1, 1, '#8ff0d0'], [11, 6, 1, 1, '#8ff0d0'], [4, 12, 8, 1, '#5c2a18']])
cloth('patched', ['#ffffff', '#f4f4f4', '#e6e6e6', '#d8d8d8', '#c9c9c9'])   // the same with patches one can see
cloth('blank', ['#ffffff', '#f3f3f3', '#eaeaea'])   // cloth of any colour: bodies.js dyes it
clear('eyes'); for (const [x, y, w, h, c] of [[2, 6, 4, 1, '#2a1f1b'], [10, 6, 4, 1, '#2a1f1b'], [2, 7, 4, 2, '#f6f2ee'], [10, 7, 4, 2, '#f6f2ee'], [4, 7, 2, 2, '#2b1d16'], [10, 7, 2, 2, '#2b1d16'], [6, 12, 4, 1, '#8f4a40']]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put('eyes', x + i, y + j, c)
for (const [t, who] of [['aayushFace', 'Aayush'], ['tenFace', 'Techno Aayush']]) { clear(t); for (const [x, y, w, h, c] of lookOf(who).face) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(t, x + i, y + j, c) }
clear('beard'); for (const [x, y, w, h] of [[0, 9, 2, 7], [14, 9, 2, 7], [2, 13, 12, 3], [4, 10, 8, 1], [4, 11, 1, 2], [11, 11, 1, 2]]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put('beard', x + i, y + j, any(['#ffffff', '#e8e8e8']))
cloth('villager', ['#b98468', '#b27d61', '#c08b6f']); cloth('nose', ['#a86f55', '#a0684f'])
face('villagerFace', 'villager', [[2, 5, 12, 1, '#4a3020'], [2, 6, 4, 2, '#ffffff'], [10, 6, 4, 2, '#ffffff'], [4, 6, 2, 2, '#2c8a3a'], [10, 6, 2, 2, '#2c8a3a'], [5, 13, 6, 1, '#7a4a3a']])
for (const [t, a, b] of [['robeFarmer', '#8a6a3c', '#c9a94e'], ['robeSmith', '#4a4038', '#2a2622'], ['robeMason', '#5a4a40', '#a8a49c'], ['robeFletcher', '#5a4630', '#3f7a3a'], ['robeButcher', '#7a4a38', '#e8e4dc'], ['robeFisher', '#6a5a44', '#3a7a8c'], ['robeCleric', '#6a2a72', '#e0b83a'], ['robeLibrarian', '#e4dccc', '#a02a24']]) { fill(t, () => a); spots(t, [b], 5, 2, 3); for (let x = 6; x < 10; x++) for (let y = 0; y < N; y++) put(t, x, y, b) }
cloth('golem', ['#d8d0c6', '#cfc7bc', '#e0d9d0'], ['#bdb3a6']); copy('golem', 'golemRust'); spots('golemRust', ['#a8683e', '#8f9b86'], 5, 2, 1); for (const [x, y] of [[3, 0], [3, 1], [4, 2], [4, 3], [5, 4], [5, 5], [4, 6], [12, 9], [12, 10], [11, 11], [11, 12], [12, 13]]) { put('golemRust', x, y, '#5f8f3a'); if (y % 2) put('golemRust', x + 1, y, '#74a84a') }
face('golemFace', 'golem', [[2, 4, 12, 2, '#8d8276'], [2, 6, 4, 2, '#4a2a22'], [10, 6, 4, 2, '#4a2a22'], [3, 6, 2, 2, '#b02a20'], [11, 6, 2, 2, '#b02a20'], [4, 13, 8, 1, '#a59a8d']])
cloth('cow', ['#4a3324', '#432d1f', '#523a2a']); for (const [x, y, rx, ry] of [[3, 4, 3, 2.4], [12, 9, 3.4, 3], [5, 13, 2.4, 2]]) blob('cow', x, y, rx, ry, ['#e8e4dc', '#f2efe8'])
face('cowFace', 'cow', [[0, 0, 16, 16, '#4a3324'], [6, 0, 4, 9, '#f0ede6'], [1, 5, 4, 2, '#ffffff'], [11, 5, 4, 2, '#ffffff'], [3, 5, 2, 2, '#141414'], [11, 5, 2, 2, '#141414'], [3, 10, 10, 6, '#d8b0a0'], [4, 12, 2, 2, '#5a3a32'], [10, 12, 2, 2, '#5a3a32']])
cloth('pig', ['#f0a5a2', '#ea9a98', '#f5b0ac']); face('pigFace', 'pig', [[1, 5, 4, 2, '#ffffff'], [11, 5, 4, 2, '#ffffff'], [1, 5, 2, 2, '#1a1a1a'], [13, 5, 2, 2, '#1a1a1a']]); face('snout', 'pig', [[0, 0, 16, 16, '#e08886'], [2, 5, 3, 5, '#8a4644'], [11, 5, 3, 5, '#8a4644']])
face('sheepFace', 'wool', [[2, 3, 12, 13, '#d8b59c'], [2, 6, 4, 3, '#ffffff'], [10, 6, 4, 3, '#ffffff'], [4, 6, 2, 3, '#1a1a1a'], [10, 6, 2, 3, '#1a1a1a'], [6, 12, 4, 2, '#b88a78']])
cloth('pelt', ['#e2c4ae', '#dabaa2', '#e8ccb8']); cloth('hen', ['#fafafa', '#f0f0f0', '#e6e6ea']); face('henFace', 'hen', [[1, 4, 3, 3, '#1a1a1a'], [12, 4, 3, 3, '#1a1a1a']]); cloth('beak', ['#f0a830', '#e89c22']); cloth('horn', ['#d8d4c8', '#c8c4b6'])
cloth('codSkin', ['#a88c62', '#9c8058', '#b4986e'], ['#d8c8a4']); cloth('salmonSkin', ['#b8443c', '#a83a34', '#c44e44'], ['#5a6a50'])
cloth('husk', ['#b09a6a', '#a68f60', '#baa474'], ['#8a764c']); face('huskFace', 'husk', [[2, 7, 4, 2, '#1c1710'], [10, 7, 4, 2, '#1c1710'], [6, 10, 4, 2, '#8a764c'], [4, 13, 8, 1, '#5a4a2c']])
cloth('stray', ['#a8bcc4', '#9cb0b8', '#b4c8d0'], ['#7c929c']); face('strayFace', 'stray', [[2, 7, 4, 3, '#1c2a34'], [10, 7, 4, 3, '#1c2a34'], [7, 10, 2, 2, '#4a5c68'], [3, 13, 10, 1, '#4a5c68']])
cloth('blaze', ['#e0982a', '#d4841c', '#eeb03a'], ['#ffd968', '#a85a10'])
fill('blazeStick', (x, y) => any(y < 2 ? ['#fff3b0', '#ffe88a'] : y > 13 ? ['#a8480c', '#c25e10'] : x < 3 || x > 12 ? ['#d07818', '#c06a12'] : y > 9 ? ['#ea9a26', '#dc8a1e'] : ['#ffc840', '#ffd65a', '#f6b832']))   // white hot above, dying down below
face('blazeFace', 'blaze', [[1, 4, 6, 2, '#6e3408'], [9, 4, 6, 2, '#6e3408'], [5, 6, 2, 1, '#6e3408'], [9, 6, 2, 1, '#6e3408'], [2, 6, 3, 3, '#2a0e02'], [11, 6, 3, 3, '#2a0e02'], [3, 7, 2, 1, '#fff6d0'], [11, 7, 2, 1, '#fff6d0'], [6, 9, 4, 2, '#b8640e'], [3, 12, 10, 1, '#6e3408'], [4, 13, 8, 1, '#8a4a0c']])
cloth('magmaCube', ['#3a1410', '#2e100c', '#461a14'], ['#e8641a', '#ffb52e']); face('magmaFace', 'magmaCube', [[2, 5, 4, 3, '#ffc23d'], [10, 5, 4, 3, '#ffc23d'], [3, 11, 10, 2, '#f07c1f']])
cloth('wither', ['#2a2a2e', '#232327', '#323238'], ['#17171a']); face('witherFace', 'wither', [[2, 7, 4, 3, '#0a0a0c'], [10, 7, 4, 3, '#0a0a0c'], [7, 10, 2, 2, '#0a0a0c'], [3, 13, 10, 1, '#0a0a0c']]); face('lordFace', 'wither', [[1, 4, 6, 2, '#0a0a0c'], [9, 4, 6, 2, '#0a0a0c'], [7, 9, 2, 2, '#0a0a0c'], [2, 12, 12, 3, '#7a1f08'], ...[2, 5, 8, 11].map(x => [x, 12, 2, 1, '#d9d2c0']), ...[3, 6, 9, 12].map(x => [x, 14, 1, 1, '#d9d2c0'])])
cloth('lordPlate', ['#4a4650', '#403c46', '#56515e'], ['#2a272e', '#6e6878']); fill('lordCape', (x, y) => y > 13 && (x + y) % 3 ? any(['#ff8a2a', '#e0560f']) : any(x % 5 === 2 ? ['#4a0d10', '#420b0e'] : ['#7a161a', '#6c1216', '#861a1e']))
cloth('mooshroom', ['#a82620', '#9c201c', '#b42e26']); for (const [x, y, rx, ry] of [[3, 4, 3, 2.4], [12, 9, 3.4, 3], [5, 13, 2.4, 2]]) blob('mooshroom', x, y, rx, ry, ['#e8e4dc', '#f2efe8'])
face('mooshroomFace', 'mooshroom', [[0, 0, 16, 16, '#a82620'], [6, 0, 4, 9, '#f0ede6'], [1, 5, 4, 2, '#ffffff'], [11, 5, 4, 2, '#ffffff'], [3, 5, 2, 2, '#141414'], [11, 5, 2, 2, '#141414'], [3, 10, 10, 6, '#d8b0a0'], [4, 12, 2, 2, '#5a3a32'], [10, 12, 2, 2, '#5a3a32']]); fill('bobber', (x, y) => y < 8 ? '#d8342b' : '#f4f4f4')
cloth('drowned', ['#4a9a88', '#40907e', '#56a694'], ['#2f7060']); face('drownedFace', 'drowned', [[2, 7, 4, 2, '#8af0f0'], [10, 7, 4, 2, '#8af0f0'], [6, 10, 4, 2, '#2f7060'], [4, 13, 8, 1, '#1f4a42']])
cloth('guardian', ['#5f9c8e', '#558f82', '#6aa898'], ['#d88a4a', '#3f7468']); face('guardianFace', 'guardian', [[4, 4, 8, 8, '#e8e4dc'], [6, 6, 4, 4, '#c8302a'], [7, 7, 2, 2, '#2a0a0a']]); fill('spike', () => any(['#d88a4a', '#c87a3c', '#e49a5a']))
fill('reefFish', x => x % 6 < 2 ? '#f8f4ec' : any(['#f08a24', '#e87c18', '#f89a3a'])); cloth('squid', ['#3a5468', '#324a5c', '#425e74'], ['#28404e']); face('squidFace', 'squid', [[2, 9, 4, 4, '#f0f0f0'], [10, 9, 4, 4, '#f0f0f0'], [3, 10, 2, 2, '#101418'], [11, 10, 2, 2, '#101418']])
fill('dolphin', (x, y) => y < 10 ? any(['#8a9aac', '#8090a2', '#94a4b6']) : any(['#d8dee4', '#ccd4dc'])); face('dolphinFace', 'dolphin', [[1, 7, 3, 2, '#181c20'], [12, 7, 3, 2, '#181c20']])
cloth('bear', ['#f0f0ec', '#e6e6e0', '#f8f8f6'], ['#d4d4cc']); face('bearFace', 'bear', [[3, 6, 2, 2, '#181818'], [11, 6, 2, 2, '#181818'], [5, 9, 6, 5, '#d4d0c8'], [6, 9, 4, 2, '#1c1c1c']])
draw('orb', 0, t => { blob(t, 7.5, 7.5, 6.5, 6.5, ['#8ae83a', '#a8f050']); blob(t, 7.5, 7.5, 3.5, 3.5, '#f0ffb0') })

/** A few dots of colour from a thing, for crumbs. */
export function crumb(art) {
  for (;;) { const c = ART[art] * N * N * 4 + Math.floor(Math.random() * N * N) * 4; if (data[c + 3]) return [data[c] / 255, data[c + 1] / 255, data[c + 2] / 255] }
}

export function tileTexture(anisotropy) {
  const t = new DataArrayTexture(data, N, N, COUNT)
  Object.assign(t, { colorSpace: SRGBColorSpace, magFilter: NearestFilter, minFilter: LinearMipmapLinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, generateMipmaps: true, anisotropy, needsUpdate: true })
  return t
}

/** A random colour of a block, 0..1, as on screen. For chips and dust. */
export function chip(id) {
  const [top, side = top] = BLOCKS[id].tiles
  for (;;) { const c = byte(side, Math.floor(Math.random() * N), Math.floor(Math.random() * N)); if (data[c + 3]) return [data[c] / 255, data[c + 1] / 255, data[c + 2] / 255] }
}

/** One picture, as a canvas. */
export const picture = (layer, shade = 0) => {
  const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), f = c.getContext('2d', { willReadFrequently: true }), image = f.createImageData(N, N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const from = ((N - 1 - y) * N + x + layer * N * N) * 4, to = (y * N + x) * 4; for (let i = 0; i < 3; i++) image.data[to + i] = data[from + i] * (1 - shade); image.data[to + 3] = data[from + 3] }
  f.putImageData(image, 0, 0)
  return c
}
/** One picture as a value for a style, to cover a surface with. */
export const cover = (name, shade) => `url(${picture(ART[name], shade).toDataURL()})`
const icons = {}
/** Draws boxes seen from a corner. */
function drawBoxes(g, id) {
  const X = [1.75, 0.875], Z = [-1.75, 0.875], at = (x, y, z) => [32 + 1.75 * (x - z), 4 + 0.875 * (x + z) + 1.9 * (16 - y)]
  const side = (tile, shade, u, v, [x, y], a, b, w, h) => { g.setTransform(...u, ...v, x, y); g.drawImage(picture(tile, shade), a, b, w, h, 0, 0, w, h) }
  for (const [a, b, c, d, e, f, own] of [...BLOCKS[id].show || BLOCKS[id].boxes].sort((p, q) => p[1] - q[1] || p[0] + p[2] - q[0] - q[2])) {
    const t = own ? Array(6).fill(TILE[own]) : TILES[id]
    side(t[2], 0, X, Z, at(a, e, c), a, c, d - a, f - c); side(t[4], 0.2, X, [0, 1.9], at(a, e, f), a, 16 - e, d - a, e - b); side(t[0], 0.42, [1.75, -0.875], [0, 1.9], at(d, e, f), 16 - f, 16 - e, f - c, e - b)
  }
}
/** The address of a little picture of a thing, for a slot. Blocks are seen from a corner. */
export function icon(id) {
  if (icons[id]) return icons[id]
  const it = ITEMS[id]
  if (it?.art || !it) return icons[id] = picture(ART[it?.art ?? id]).toDataURL()
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = canvas.getContext('2d', { willReadFrequently: true })   // kept off the graphics card: reading it back from there stops the game
  const t = TILES[it.block]
  g.imageSmoothingEnabled = false
  if (BLOCKS[it.block].boxes) drawBoxes(g, it.block)
  else for (const [tile, shade, ...m] of [[t[2], 0, 1.75, 0.875, -1.75, 0.875, 32, 4], [t[0], 0.2, 1.75, 0.875, 0, 1.9, 4, 18], [t[4], 0.42, 1.75, -0.875, 0, 1.9, 32, 32]]) {
    g.setTransform(...m)
    g.drawImage(picture(tile, shade), 0, 0)
  }
  return icons[id] = canvas.toDataURL()
}
