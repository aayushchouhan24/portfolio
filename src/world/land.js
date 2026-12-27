// The block world as plain data: what is where, how light falls, and which faces can be seen. No three.js, so the worker can run it too.
import { inTown } from './leafvillage.js'
import { SEA, SIGN, SPAWN } from './spot.js'
import { settle } from './places.js'
import { sight } from './sight.js'
import { CRATER, MAIN, SKY, WIDE, hash, island, isleOf, kindOf, mainland, noise, onSky, rough, smooth } from './island.js'
import { groundOf, wilds } from './isles.js'

export const W = WIDE, H = 112, CHUNK = 32   // CHUNK: larger pieces are fewer to draw, which is what a phone is slow at
export const SUN = [-0.5, 0.7, 0.5].map(v => v / Math.hypot(0.5, 0.7, 0.5))

export const TILE = Object.fromEntries('grassTop grassSide dirt stone cobble sand logSide logTop leaves planks brick glass lamp water snow snowSide coal gold bedrock weed poppy dandelion crack0 crack1 crack2 crack3 iron tableTop tableSide torch campfire farmland sprout wheat1 wheat2 wheat3 carrots3 potatoes3 lava wool furnaceTop furnaceSide furnaceFront furnaceLit chestTop chestSide chestFront ladder diamond emerald obsidian gravel tntTop tntSide doorLow doorHigh fire bookshelf clay sandstone sandstoneTop ice sapling copper redstone lapis deepslate cobbledDeep grassLow grassHigh cactusSide cactusTop cane vine deadbush cobweb sponge wetsponge pumpkinSide pumpkinTop melonSide melonTop stem1 stem2 beets3 lantern blanket ironBlock goldBlock diamondBlock emeraldBlock redstoneBlock lapisBlock copperBlock coalBlock rawIronBlock rawCopperBlock rawGoldBlock portal enderTop enderSide enderFront memory memoryTop lilac purple red orange yellow lime blue cyan black gray skinny brown pink cherry needles stonebricks neon neonpink scaffoldTop scaffoldSide netherrack netherBricks soulSand magma glowstone quartz quartzBlock ancientDebris basalt packedIce mossyCobblestone mycelium myceliumSide redCap brownCap capStem prismarine seaLantern spawner netheriteBlock hayTop haySide canopy redMushroom brownMushroom enchanterTop enchanterSide kelp seagrass coralPink coralYellow coralBlue coralRed fanPink fanYellow seaPickle shellTop shellSide rooftile cliffstone carvedstone darkplanks redplaster claytile'.split(' ').map((n, i) => [n, i]))
/** The sides a block can look to, as numbers into SIDES. Blocks with a front come four times, one for each. */
export const FACING = [0, 1, 4, 5]
const turned = (name, tiles, front, more) => FACING.map((face, i) => ({ name: name + (i || ''), tiles, front, face, ...more }))
const door = (name, tile, more) => FACING.map((face, i) => ({ name: name + (i || ''), tiles: [tile], face: more ? [5, 4, 0, 1][i] : face, see: true, thin: true, soft: more, slab: !more }))
const crop = (name, tiles) => tiles.map((t, i) => ({ name: name + i, tiles: [t], see: true, soft: true, plant: true }))
const cut = (name, tiles, boxes, more) => ({ name, tiles, boxes, see: true, ...more })
/** The part of a cell towards a side, `deep` sixteenths thick, from y0 to y1. */
const against = (side, deep, y0 = 0, y1 = 16) => ({ 0: [16 - deep, y0, 0, 16, y1, 16], 1: [0, y0, 0, deep, y1, 16], 4: [0, y0, 16 - deep, 16, y1, 16], 5: [0, y0, 0, 16, y1, deep] })[side]
const faced = (name, tiles, boxes, more) => FACING.map((face, i) => cut(name + (i || ''), tiles, boxes(face), { face, ...more }))
const swap = ([a, b, c, d, e, f, ...t]) => [c, b, a, f, e, d, ...t]   // the same box, lying the other way
/** Half a bed: its two legs at the end towards `side`, the frame, and what lies on it. */
const bedHalf = (side, ...on) => { const x = side < 2, [a, , b, c, , d] = against(side, 3); return [[a, 0, b, x ? c : 3, 3, x ? 3 : d, 'planks'], [x ? a : 13, 0, x ? 13 : b, c, 3, d, 'planks'], [0, 3, 0, 16, 5, 16, 'planks'], ...on] }
const pillow = side => { const [a, , b, c, , d] = against(side, 7), x = side < 2; return [a + (side === 1 || !x ? 1 : 0) + (x ? 0 : 1), 9, b + (side === 5 || x ? 1 : 0) + (x ? 1 : 0), c - (side === 0 || !x ? 1 : 0) - (x ? 0 : 1), 10, d - (side === 4 || x ? 1 : 0) - (x ? 1 : 0), 'wool'] }
const POST = [6, 0, 6, 10, 16, 10], GATE = [[0, 5, 7, 2, 16, 9], [14, 5, 7, 16, 16, 9]], SHUT = [...GATE, [2, 6, 7, 14, 9, 9], [2, 12, 7, 14, 15, 9], [6, 9, 7, 10, 12, 9]], AJAR = [...GATE, ...[0, 14].flatMap(x => [[x, 6, 9, x + 2, 9, 16], [x, 12, 9, x + 2, 15, 16]])], BOARD = [[7, 0, 7, 9, 8, 9], [1, 7, 7, 15, 15, 9]]
// tiles: [top, side, bottom] or one for all. boxes: its shape in sixteenths of a cell, [x, y, z, x, y, z, its own tile], if it is not a full block. high: how high it stops us, if that is more than we see. stands: falls when what is under it goes. climb: a way up. see: light and sight pass. soft: we walk through it. plant: drawn as two crossed cards.
// thin: a card on the wall behind it. slab: only as thick as that card. tall: how high we bump into it, 1 if not given. How hard they are to break is in items.js.
export const BLOCKS = [
  { name: 'air', see: true, soft: true },
  { name: 'Grass', tiles: ['grassTop', 'grassSide', 'dirt'] },
  { name: 'Dirt', tiles: ['dirt'] },
  { name: 'Stone', tiles: ['stone'] },
  { name: 'Cobblestone', tiles: ['cobble'] },
  { name: 'Sand', tiles: ['sand'] },
  { name: 'Log', tiles: ['logTop', 'logSide', 'logTop'] },
  { name: 'Leaves', tiles: ['leaves'], see: true },
  { name: 'Planks', tiles: ['planks'] },
  { name: 'Brick', tiles: ['brick'] },
  { name: 'Glass', tiles: ['glass'], see: true },
  { name: 'Lamp', tiles: ['lamp'], glow: 15 },
  { name: 'Water', tiles: ['water'], see: true, soft: true },
  { name: 'Snow', tiles: ['snow'] },
  { name: 'Coal', tiles: ['coal'] },
  { name: 'Gold', tiles: ['gold'] },
  { name: 'Bedrock', tiles: ['bedrock'] },
  { name: 'Weed', tiles: ['weed'], see: true, soft: true, plant: true },
  { name: 'Poppy', tiles: ['poppy'], see: true, soft: true, plant: true },
  { name: 'Dandelion', tiles: ['dandelion'], see: true, soft: true, plant: true },
  { name: 'Wall', tiles: ['planks'] }, { name: 'Post', tiles: ['logTop', 'logSide', 'logTop'] },   // hold up the map
  { name: 'Iron', tiles: ['iron'] },
  { name: 'Table', tiles: ['tableTop', 'tableSide', 'planks'] },
  { name: 'Torch', tiles: ['torch'], see: true, soft: true, plant: true, glow: 14 },
  { name: 'Campfire', tiles: ['campfire'], see: true, plant: true, glow: 15, tall: 0.44 },
  { name: 'Farmland', tiles: ['farmland', 'dirt', 'dirt'], tall: 0.94 },
  ...crop('Wheat', ['sprout', 'wheat1', 'wheat2', 'wheat3']), ...crop('Carrots', ['sprout', 'sprout', 'wheat1', 'carrots3']), ...crop('Potatoes', ['sprout', 'sprout', 'wheat1', 'potatoes3']),
  { name: 'Lava', tiles: ['lava'], see: true, soft: true, glow: 15 },
  { name: 'Wool', tiles: ['wool'] },
  { name: 'LogX', tiles: ['logSide'], ends: 0 }, { name: 'LogZ', tiles: ['logSide'], ends: 4 },   // lying
  ...turned('Furnace', ['furnaceTop', 'furnaceSide', 'furnaceTop'], 'furnaceFront'),
  ...turned('Lit', ['furnaceTop', 'furnaceSide', 'furnaceTop'], 'furnaceLit', { glow: 13 }),
  ...turned('Chest', ['chestTop', 'chestSide', 'chestTop'], 'chestFront'),
  ...turned('Ladder', ['ladder'], 'ladder', { see: true, soft: true, thin: true, climb: true }),
  ...[1, 2, 3, 4, 5, 6, 7].map(n => ({ name: 'Flow' + n, tiles: ['water'], see: true, soft: true })), { name: 'Falls', tiles: ['water'], see: true, soft: true },   // running water: how far from its source
  ...[2, 4, 6].map(n => ({ name: 'Lava' + n, tiles: ['lava'], see: true, soft: true, glow: 15 })), { name: 'LavaFalls', tiles: ['lava'], see: true, soft: true, glow: 15 },
  { name: 'Diamond', tiles: ['diamond'] }, { name: 'Emerald', tiles: ['emerald'] }, { name: 'Obsidian', tiles: ['obsidian'] }, { name: 'Gravel', tiles: ['gravel'] }, { name: 'TNT', tiles: ['tntTop', 'tntSide', 'tntTop'] }, { name: 'Bookshelf', tiles: ['planks', 'bookshelf', 'planks'] },
  { name: 'Fire', tiles: ['fire'], see: true, soft: true, plant: true, glow: 15 },
  ...door('DoorA', 'doorLow'), ...door('DoorB', 'doorHigh'), ...door('DoorC', 'doorLow', true), ...door('DoorD', 'doorHigh', true),   // lower and upper half: closed, then open
  { name: 'Clay', tiles: ['clay'] }, { name: 'Sandstone', tiles: ['sandstoneTop', 'sandstone', 'sandstoneTop'] }, { name: 'Ice', tiles: ['ice'] },
  { name: 'Copper', tiles: ['copper'] }, { name: 'Redstone', tiles: ['redstone'] }, { name: 'Lapis', tiles: ['lapis'] }, { name: 'Deepslate', tiles: ['deepslate'] }, { name: 'CobbledDeepslate', tiles: ['cobbledDeep'] },
  ...[['Sapling', 'sapling'], ['TallGrassA', 'grassLow'], ['TallGrassB', 'grassHigh'], ['SugarCane', 'cane'], ['DeadBush', 'deadbush'], ['Cobweb', 'cobweb', { web: true }]].map(([name, tile, more]) => ({ name, tiles: [tile], see: true, soft: true, plant: true, ...more })),
  ...turned('Vine', ['vine'], 'vine', { see: true, soft: true, thin: true, climb: true }),
  cut('Cactus', ['cactusTop', 'cactusSide', 'cactusTop'], [[1, 0, 1, 15, 16, 15]], { stands: true }), cut('SnowLayer', ['snow'], [[0, 0, 0, 16, 2, 16]], { soft: true, plant: true }),
  cut('Fence', ['planks'], [POST], { high: 24, fence: true }), cut('Gate', ['planks'], SHUT, { high: 24, fence: true }), cut('GateX', ['planks'], SHUT.map(swap), { high: 24, fence: true }), cut('GateOpen', ['planks'], AJAR, { soft: true, fence: true }), cut('GateOpenX', ['planks'], AJAR.map(swap), { soft: true, fence: true }),
  ...faced('Stairs', ['planks'], face => [[0, 0, 0, 16, 8, 16], against(face ^ 1, 8, 8)]), cut('Slab', ['planks'], [[0, 0, 0, 16, 8, 16]]),
  ...faced('Trapdoor', ['planks'], () => [[0, 0, 0, 16, 3, 16]]), ...faced('TrapdoorOpen', ['planks'], face => [against(face ^ 1, 3)]),
  cut('Sign', ['planks'], BOARD, { soft: true, stands: true }), cut('SignX', ['planks'], BOARD.map(swap), { soft: true, stands: true }),
  ...faced('BedA', ['blanket'], face => bedHalf(face ^ 1, [0, 5, 0, 16, 9, 16])),
  ...faced('BedB', ['blanket'], face => bedHalf(face, against(face ^ 1, 8, 5, 9), against(face, 8, 5, 9).concat('wool'), pillow(face))),   // foot and head; it looks the way from foot to head
  cut('Lantern', ['lantern'], [[5, 0, 5, 11, 7, 11], [6, 7, 6, 10, 9, 10]], { stands: true, glow: 15 }),
  { name: 'Sponge', tiles: ['sponge'] }, { name: 'WetSponge', tiles: ['wetsponge'] },
  ...crop('Stem', ['sprout', 'stem1', 'stem2']), { name: 'Pumpkin', tiles: ['pumpkinTop', 'pumpkinSide', 'pumpkinTop'] }, ...crop('Vines', ['sprout', 'stem1', 'stem2']), { name: 'Melon', tiles: ['melonTop', 'melonSide', 'melonTop'] },   // the last stage is the fruit
  ...crop('Beets', ['sprout', 'sprout', 'stem1', 'beets3']),
  ...['iron', 'gold', 'diamond', 'emerald', 'redstone', 'lapis', 'copper', 'coal', 'rawIron', 'rawCopper', 'rawGold'].map(n => ({ name: n[0].toUpperCase() + n.slice(1) + 'Block', tiles: [n + 'Block'] })),
  ...turned('EnderChest', ['enderTop', 'enderSide', 'enderTop'], 'enderFront', { glow: 7 }), cut('Memory', ['memoryTop', 'memory'], [[1, 0, 1, 15, 2, 15], [2, 2, 2, 14, 3, 14], [3, 3, 3, 13, 12, 13], [2, 12, 2, 14, 13, 14], [1, 13, 1, 15, 15, 15]], { glow: 12 }),   // Memory: a piece of the story, hidden on the island
  { name: 'PortalX', tiles: ['portal'], see: true, soft: true, glow: 11 }, { name: 'PortalZ', tiles: ['portal'], see: true, soft: true, glow: 11 },   // the frame runs along x, or along z
  ...'Lilac Purple Red Orange Yellow Lime Blue Cyan Black Gray Skinny Brown Pink'.split(' ').map(name => ({ name, tiles: [name.toLowerCase()] })),   // dyed wool
  { name: 'Cherry', tiles: ['cherry'], see: true }, { name: 'Needles', tiles: ['needles'], see: true }, { name: 'StoneBricks', tiles: ['stonebricks'] }, { name: 'Neon', tiles: ['neon'], glow: 14 }, { name: 'NeonPink', tiles: ['neonpink'], glow: 14 }, cut('StoneSlab', ['stonebricks'], [[0, 0, 0, 16, 8, 16]]),
]
/** What the buildings on the island are made of instead of the real thing: it looks the same and is good for nothing. [name of the real block, what the fake is called] */
export const FAKES = [['IronBlock', 'Fake iron'], ['GoldBlock', 'Fake gold'], ['DiamondBlock', 'Fake diamond'], ['EmeraldBlock', 'Fake emerald'], ['RedstoneBlock', 'Fake redstone'], ['LapisBlock', 'Fake lapis lazuli'], ['CopperBlock', 'Fake copper'], ['CoalBlock', 'Fake coal'], ['RawIronBlock', 'Fake raw iron'], ['RawCopperBlock', 'Fake raw copper'], ['RawGoldBlock', 'Fake raw gold'], ['Obsidian', 'Fake obsidian']]
for (const [name] of FAKES) BLOCKS.push({ ...BLOCKS.find(b => b.name === name), name: 'Fake' + name })   // new blocks go to the end: a kept world knows them by number
BLOCKS.push(cut('Scaffold', ['scaffoldTop', 'scaffoldSide'], [[0, 14, 0, 16, 16, 16], ...[[0, 0], [14, 0], [0, 14], [14, 14]].map(([x, z]) => [x, 0, z, x + 2, 14, z + 2]), [2, 8, 0, 14, 10, 1], [2, 8, 15, 14, 10, 16], [0, 8, 2, 1, 10, 14], [15, 8, 2, 16, 10, 14]]))   // the copper golems stand on it: repair.js
BLOCKS.push(...[['Netherrack'], ['NetherBricks'], ['SoulSand'], ['Magma', { glow: 6 }], ['Glowstone', { glow: 15 }], ['Quartz'], ['QuartzBlock'], ['AncientDebris'], ['Basalt'], ['PackedIce'], ['MossyCobblestone'], ['Mycelium', {}, ['mycelium', 'myceliumSide', 'dirt']], ['RedCap'], ['BrownCap'], ['CapStem'], ['Prismarine'], ['SeaLantern', { glow: 15 }], ['Spawner', { see: true, glow: 3 }], ['NetheriteBlock'], ['Hay', {}, ['hayTop', 'haySide']], ['Canopy', { see: true }],
  ['RedMushroom', { see: true, soft: true, plant: true }], ['BrownMushroom', { see: true, soft: true, plant: true, glow: 1 }]].map(([name, more, tiles = [name[0].toLowerCase() + name.slice(1)]]) => ({ name, tiles, ...more })),
  cut('Enchanter', ['enchanterTop', 'enchanterSide', 'obsidian'], [[0, 0, 0, 16, 12, 16]], { glow: 7 }))   // what the other islands are made of
const SUNK = { see: true, soft: true, plant: true, wet: true }   // wet: it stands in water, and is water to whoever swims
BLOCKS.push(...[['Kelp', SUNK], ['Seagrass', SUNK], ['CoralPink'], ['CoralYellow'], ['CoralBlue'], ['CoralRed'], ['FanPink', SUNK], ['FanYellow', SUNK], ['SeaPickle', { ...SUNK, glow: 9 }]].map(([name, more]) => ({ name, tiles: [name[0].toLowerCase() + name.slice(1)], ...more })))
BLOCKS.push({ name: 'ShellBox', tiles: ['shellTop', 'shellSide', 'shellTop'] }, { name: 'FakeTNT', tiles: ['tntTop', 'tntSide', 'tntTop'] }, { name: 'RoofTile', tiles: ['rooftile'] }, { name: 'CliffStone', tiles: ['cliffstone'] }, { name: 'CarvedStone', tiles: ['carvedstone'] }, { name: 'DarkPlanks', tiles: ['darkplanks'] }, cut('RoofSlab', ['rooftile'], [[0, 0, 0, 16, 8, 16]]), cut('BrickSlab', ['brick'], [[0, 0, 0, 16, 8, 16]]), cut('CyanSlab', ['cyan'], [[0, 0, 0, 16, 8, 16]]))   // FakeTNT: never burns nor goes off
BLOCKS.push({ name: 'RedPlaster', tiles: ['redplaster'] }, { name: 'ClayTile', tiles: ['claytile'] }, cut('ClaySlab', ['claytile'], [[0, 0, 0, 16, 8, 16]]), cut('StoneStairs', ['stonebricks'], [[0, 0, 0, 16, 8, 16], against(0, 8, 8)]))   // the round hall of the Hidden Leaf Village
export const ID = Object.fromEntries(BLOCKS.map((b, i) => [b.name.toLowerCase(), i]))
const FAKE = new Map(FAKES.map(([name]) => [ID[name.toLowerCase()], ID['fake' + name.toLowerCase()]]))
export const AIR = ID.air
const { water: WATER, bedrock: BEDROCK } = ID
/** What grows on trees: light falls through it, dimmed. */
export const LEAFY = Uint8Array.from(BLOCKS, b => +/^(Leaves|Cherry|Needles|Canopy)$/.test(b.name))
/** Water by block: 0 a source, 1 to 7 steps from it, 8 falling, -1 no water. */
export const LEVEL = Int8Array.from(BLOCKS, b => b.name === 'Water' || b.wet ? 0 : b.name === 'Falls' ? 8 : /^Flow/.test(b.name) ? +b.name[4] : -1)
/** The same for lava, and for either of them. */
export const HEAT = Int8Array.from(BLOCKS, b => b.name === 'Lava' ? 0 : b.name === 'LavaFalls' ? 8 : /^Lava\d/.test(b.name) ? +b.name[4] : -1)
const FLUID = Uint8Array.from(BLOCKS, (_, i) => LEVEL[i] >= 0 ? 1 : HEAT[i] >= 0 ? 2 : 0)
/** How high water or lava stands in its cell, with no water above it. */
export const brim = id => (8 - ((FLUID[id] > 1 ? HEAT : LEVEL)[id] & 7)) / 9
/** Whether light and looks go through a block. */
export const SEEN = Uint8Array.from(BLOCKS, b => +!!b.see)
const SEE = SEEN, PLANT = Uint8Array.from(BLOCKS, b => +!!b.plant), THIN = Uint8Array.from(BLOCKS, b => +!!b.thin), GLOW = Uint8Array.from(BLOCKS, b => b.glow || 0)
/** The tile on each of the six sides. */
export const TILES = BLOCKS.map(({ tiles: t, front, face, ends }) => t && [0, 1, 2, 3, 4, 5].map(side => TILE[side === face && front ? front : side >> 1 === ends / 2 ? 'logTop' : side === 2 ? t[0] : side === 3 ? t[2] ?? t[0] : t[1] ?? t[0]]))

// ---- shapes that are not a full block
const CUT = Uint8Array.from(BLOCKS, b => +!!b.boxes), WHOLE = [0, 0, 0, 16, 16, 16]
const RAILS = { 0: [[10, 6, 7, 16, 9, 9], [10, 12, 7, 16, 15, 9]], 1: [[0, 6, 7, 6, 9, 9], [0, 12, 7, 6, 15, 9]], 4: [[7, 6, 10, 9, 9, 16], [7, 12, 10, 9, 15, 16]], 5: [[7, 6, 0, 9, 9, 6], [7, 12, 0, 9, 15, 6]] }
BLOCKS[ID.fence].show = [[6, 0, 0, 10, 16, 4], [6, 0, 12, 10, 16, 16], [7, 6, 4, 9, 9, 12], [7, 12, 4, 9, 15, 12]]   // in a slot and in the hand
/** Every box there is, by number: the faces name theirs. Number 0 is the full block. */
export const BOXES = [WHOLE]
const boxNumber = new Map([[WHOLE.join(), 0]]), numberOf = box => { const k = box.slice(0, 6).join(); if (!boxNumber.has(k)) { boxNumber.set(k, BOXES.length); BOXES.push(box.slice(0, 6)) } return boxNumber.get(k) }
for (const box of [...BLOCKS.flatMap(b => b.boxes || []), ...Object.values(RAILS).flat()]) numberOf(box)
/** The boxes of the block at x, y, z, in sixteenths. A fence reaches out to what is beside it. */
export function boxesAt(get, x, y, z) {
  const id = get(x, y, z), { boxes } = BLOCKS[id]
  if (id !== ID.fence) return boxes || [WHOLE]
  return [...boxes, ...FACING.flatMap(side => { const [i, , k] = SIDES[side].n, n = get(x + i, y, z + k); return BLOCKS[n].fence || !SEE[n] ? RAILS[side] : [] })]
}
/** Whether a block hides the side of its neighbour. Farmland is a little lower than what stands beside it. side: the way from the neighbour to it. */
const hides = (id, side) => !SEE[id] && (id !== ID.farmland || side === 2 || side === 3)
const NOTHING = [], unit = b => b.slice(0, 6).map(v => v / 16)
const FIRM = BLOCKS.map(b => b.soft ? NOTHING : (b.slab ? [against([0, 1, 4, 5][FACING.indexOf(b.face)] ^ 1, 3)] : b.boxes || [[0, 0, 0, 16, 16 * (b.tall ?? 1), 16]]).map(([a, y, c, d, e, f]) => unit([a, y, c, d, b.high || e, f])))
/** What stops a body there: boxes in cells, from the corner of its own. */
export const firmAt = (get, x, y, z) => { const id = get(x, y, z); return id === ID.fence ? boxesAt(get, x, y, z).map(([a, , c, d, , f]) => unit([a, 0, c, d, 24, f])) : FIRM[id] }

export const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < W && y < H
export const at = (x, y, z) => x + z * W + y * W * W
/** How far the open sea goes on past the last blocks. There one can sail and swim, but nothing is kept there, so nobody can build. */
export const ROAM = 96
/** How far beyond the border there is something to see, and the islets out there: from the west, from the north, how wide, how high, what grows. Nobody can build on them. */
export const BEYOND = 136
const ISLETS = [[-34, 96, 15, 12, 'pine'], [-70, 190, 22, 19, 'pine'], [-28, 330, 11, 6, 'palm'], [-84, 402, 26, 24, 'oak'], [-52, 500, 13, 9, 'oak'], [70, -40, 16, 13, 'pine'], [170, -78, 25, 26, 'pine'], [292, -34, 12, 7, 'oak'], [392, -66, 21, 18, 'oak'], [486, -42, 14, 11, 'palm'], [548, 60, 14, 9, 'palm'], [592, 150, 25, 22, 'oak'], [560, 330, 16, 13, 'oak'], [600, 412, 24, 25, 'pine'], [548, 486, 12, 7, 'palm'], [66, 548, 13, 8, 'palm'], [150, 590, 24, 21, 'oak'], [262, 552, 12, 8, 'palm'], [350, 588, 22, 17, 'palm'], [452, 554, 15, 12, 'oak'], [-86, -70, 26, 25, 'pine'], [594, -78, 27, 23, 'oak'], [-76, 588, 24, 18, 'palm'], [596, 590, 26, 24, 'pine']]
/** What is out there: the sea over a bed that goes on from ours, in hills and hollows, and islets that stand out of it. blocks: a function, for the page has them only later. Returns what is at x, y, z; high(x, z): how high the ground is; real: the same without the border. */
export function offing(blocks) {
  const N = W + 2 * BEYOND, tall = new Int16Array(N * N).fill(-1), low = b => b.soft || b.plant || b.see; let woods
  const known = new Map(), rim = (x, z) => { const c = x + z * W; let y = known.get(c); if (y === undefined) { y = SEA; while (y > 0 && low(BLOCKS[blocks()[at(x, y, z)]])) y--; known.set(c, y) } return y }
  /** The height our own bed has at the border, seen from far blocks outside: the farther, the more of the border counts, or each bump of the last row would run on as a ridge. */
  const shelf = (x, z, far) => { const m = min(40, far), side = x < 0 || x >= W, up = z < 0 || z >= W, a = max(0, min(W - 1, x)), b = max(0, min(W - 1, z)); let sum = 0, n = 0; for (let d = -m; d <= m; d++) { const w = m + 1 - abs(d); if (side) { sum += w * rim(a, max(0, min(W - 1, b + d))); n += w } if (up) { sum += w * rim(max(0, min(W - 1, a + d)), b); n += w } } return sum / n }
  const high = (x, z) => {
    if (x < -BEYOND || z < -BEYOND || x >= W + BEYOND || z >= W + BEYOND) return 13
    const c = x + BEYOND + (z + BEYOND) * N; if (tall[c] >= 0) return tall[c]
    const far = max(-x, -z, x - W + 1, z - W + 1); if (far < 1) return tall[c] = rim(x, z)
    const t = min(1, far / (22 + 46 * rough(x + 700, z + 700, 26))), e = t * t * (3 - 2 * t), out = 1 - smooth(BEYOND - 30, BEYOND - 4, far)
    let h = min(SEA, shelf(x, z, far) + ((rough(x + 800, z + 700, 13) - 0.5) * 9 + (rough(x + 700, z + 800, 5) - 0.5) * 3) * min(1, far / 10)) * (1 - e) + (13 + ((rough(x + 900, z + 900, 34) - 0.5) * 20 + (rough(x + 700, z + 900, 9) - 0.5) * 5) * out) * e
    for (const [a, b, r, up] of ISLETS) { const d = hypot(x - a, z - b); if (d > r * 1.9) continue; const k = d / r + (rough(x + 900, z + 900, 8) - 0.5) * 0.5; h = max(h, k < 1 ? SEA + 1 + up * (1 - k * k) ** 1.3 + (rough(x + 800, z + 900, 5) - 0.5) * 3 * (1 - k) : SEA + 1 - (k - 1) * 22) }
    return tall[c] = max(2, min(far < 30 ? SEA + 30 : 60, round(h)))
  }
  const grow = () => {   // trees, a cell each
    woods = new Map()
    for (const [a, b, r, , kind] of ISLETS) for (let n = 0; n < r * 0.9; n++) {
      const x = floor(a + (hash(n, 91, a + 900) - 0.5) * r * 1.5), z = floor(b + (hash(n, 92, b + 900) - 0.5) * r * 1.5), h = high(x, z); if (h < SEA + 2 || max(-x, -z, x - W + 1, z - W + 1) < 8) continue
      for (const [i, y, k, id] of kind === 'oak' ? tree(x, h + 1, z, 4 + n % 3) : grove(kind, x, h + 1, z)) { const c = `${i},${y},${k}`; if (y > high(i, k) && (id === ID.log || !woods.has(c))) woods.set(c, id) }
    }
    return woods
  }
  const real = (x, y, z) => {
    if (y >= H) return ID.air
    if (y < 0) return ID.bedrock
    const h = high(x, z); if (y > h) return (y > SEA && (woods || grow()).get(`${x},${y},${z}`)) || (y > SEA ? ID.air : ID.water)
    if (h <= SEA + 1) return y === h && rough(x + 900, z + 900, 12) > 0.6 ? ID.gravel : ID.sand
    return y < h - 2 || h > SEA + 16 && rough(x + 900, z + 900, 6) > 0.5 || hash(x >> 1, 93, z >> 1) < 0.08 ? ID.stone : y === h ? ID.grass : ID.dirt
  }
  return Object.assign((x, y, z) => y < H && max(-x, -z, x - W + 1, z - W + 1) > ROAM ? ID.bedrock : real(x, y, z), { high, real, woods: () => woods || grow() })
}

// ---- the shape of the land
const { min, max, hypot, floor, abs, round } = Math
/** A tree with its foot at x, y, z: [[x, y, z, id], ...]. */
export function tree(x, y0, z, trunk) {
  const cells = []
  for (let y = trunk - 2; y <= trunk + 1; y++) {
    const r = y < trunk ? 2 : 1
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (!(abs(i) === r && abs(j) === r && (y > trunk || hash(x + i, y, z + j) < 0.5))) cells.push([x + i, y0 + y, z + j, ID.leaves])
  }
  for (let y = 0; y < trunk; y++) cells.push([x, y0 + y, z, ID.log])
  return cells
}
/** The other trees: 'jungle', a thick trunk with two crowns; 'pine', a cone; 'blossom', a wide pink crown; 'palm', a bent trunk with a star on top. */
export function grove(kind, x, y0, z) {
  const cells = [], r = hash(x, 21, z), put = (i, y, k, id) => cells.push([x + i, y0 + y, z + k, id])
  if (kind === 'pine') {
    const high = 8 + floor(r * 5)
    for (let y = 2; y <= high; y++) { const w = y === high ? 0 : min(3, ((high - y) * 0.42 + 0.4) * ((high - y) % 2 ? 1 : 0.62)); for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (hypot(i, k) <= w + 0.35) put(i, y, k, ID.needles) }
    for (let y = 0; y < high; y++) put(0, y, 0, ID.log)
  } else if (kind === 'jungle') {
    const high = 8 + floor(r * r * 9), big = high > 11
    for (const [y0, wide] of [[high, big ? 4 : 3], ...(big ? [[high - 5, 2.6]] : [])]) for (let y = -1; y <= 1; y++) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (hypot(i, k) <= wide - max(0, y) * 1.4 - 0.4 * hash(x + i, y, z + k)) put(i, y0 + y, k, ID.canopy)
    for (let y = 0; y < high; y++) { put(0, y, 0, ID.log); if (big) { put(1, y, 0, ID.log); put(0, y, 1, ID.log); put(1, y, 1, ID.log) } }
  } else if (kind === 'blossom') {
    const high = 5 + floor(r * 2)
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) for (let y = -2; y <= 2; y++) if ((i * i + k * k) / 15 + (y + (hypot(i, k) > 3 ? 1 : 0)) ** 2 / 4.6 + hash(x + i, y, z + k) * 0.3 < 1.12) put(i, high + y, k, ID.cherry)
    for (let y = 0; y < high + 1; y++) put(0, y, 0, ID.log)
    for (const [i, k] of r < 0.5 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) put(i, high - 2, k, i ? ID.logx : ID.logz)
  } else {
    const high = 7 + floor(r * 3), dx = r < 0.5 ? 1 : -1, lean = y => round(y * y / high / high * 2.4) * dx, cx = lean(high)
    for (let y = 0; y < high; y++) put(lean(y), y, 0, ID.log)
    put(cx, high, 0, ID.leaves)
    for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let n = 1; n < (i && k ? 3 : 5); n++) put(cx + i * n, high - floor(n * n / 7), k * n, ID.leaves)
  }
  return cells
}


const BARE = new Set(['ember', 'dunes', 'shroom', 'sea'])   // no trees
export const ORES = new Set([ID.coal, ID.iron, ID.gold, ID.diamond, ID.emerald, ID.copper, ID.redstone, ID.lapis, ID.quartz, ID.ancientdebris])
/**
 * Where ore lies: a map from cell to block. The numbers in `salt` are the server's secret, so nobody can work out from the page what is under their feet.
 * blocks: an island without ore; only its own stone turns to ore.
 */
export function scatter(blocks, [a, b, c], from = 1, to = SKY.y + 8) {   // from, to: only these layers
  const ores = new Map(); isles ||= Array.from({ length: W * W }, (_, i) => isleOf(i % W, floor(i / W)))
  for (let i = W * W * from; i < W * W * to; i++) {
    if (i === W * W * 46 && to > SKY.y - 20) i = W * W * (SKY.y - 20)   // nothing between the mountains and the sky
    if (!blocks[i] || isles[i % LAYER] === 'sea') continue
    const deep = blocks[i] === ID.deepslate
    const hell = blocks[i] === ID.netherrack
    if (!deep && !hell && blocks[i] !== ID.stone) continue
    const x = i % W, z = floor(i / W) % W, y = floor(i / W / W), r = hash((x >> 1) ^ a, (y >> 1) ^ b, (z >> 1) ^ c)
    if (hash(x ^ c, y ^ a, z ^ b) > 0.7) continue
    if (y > 45) { if (onSky(x, y, z)) { if (r < 0.018) ores.set(i, ID.lapis); else if (r > 0.982) ores.set(i, ID.gold) } continue }   // so high only the island in the sky has any
    if (hell) { if (r < 0.03) ores.set(i, ID.quartz); else if (r > 0.98) ores.set(i, ID.gold); continue }
    if (!mainland(x, z)) {   // each island has something the others have less of, and all of them more than the first
      const kind = isles[i % LAYER], id = kind === 'ember' && y < 14 && r > 0.6 && r < 0.606 ? ID.ancientdebris : kind === 'frost' && (r > 0.8 && r < 0.812 ? ID.emerald : r > 0.55 && r < 0.565 && y < 30 ? ID.lapis : y < 14 && r > 0.7 && r < 0.706 && ID.diamond) || kind === 'jungle' && (r > 0.98 && y < 30 ? ID.gold : r > 0.2 && r < 0.222 && y < 20 ? ID.redstone : y < 14 && r > 0.7 && r < 0.706 && ID.diamond) || kind === 'dunes' && r > 0.97 && y < 26 && ID.gold || kind === 'ember' && y < 14 && r > 0.7 && r < 0.708 && ID.diamond
      if (id) { ores.set(i, id); continue }
    }
    let id = r < 0.022 ? ID.coal : r > 0.45 && r < 0.475 ? ID.iron : r > 0.99 && y < 26 ? ID.gold : r > 0.7 && r < 0.7035 && y < 14 ? ID.diamond : r > 0.8 && r < 0.808 && y > 28 ? ID.emerald : r > 0.3 && r < 0.318 && y > 10 ? ID.copper : r > 0.2 && r < 0.216 && y < 16 ? ID.redstone : r > 0.55 && r < 0.558 && y < 26 ? ID.lapis : 0
    if (!id && x > 113 && x < 146 && z > 43 && z < 72 && y < 18 && r > 0.6 && r < 0.69 && AROUND.some(([i, j, k]) => blocks[at(x + i, y + j, z + k)] === AIR)) id = r < 0.63 ? ID.diamond : r < 0.65 ? ID.gold : ID.iron   // riches in the walls of the hall
    if (id) ores.set(i, id)
  }
  return ores
}

let isles = null   // which island each column belongs to
/** Which cells people built, not nature: 1 for each. Filled by generate. */
export let built = null
const WILD = /^(air|grass|dirt|sand|water|lava|cobweb|obsidian|fire)$/   // what the builders also lay down, but nobody would miss
const lasts = (id, y) => +!(WILD.test(BLOCKS[id].name.toLowerCase()) && !(id === ID.obsidian && y > SEA) || BLOCKS[id].plant && id !== ID.torch && id !== ID.campfire)

/** The island, without ore: see scatter. */
/** The land in one number: a page and a world that made different ones must not play together, we would walk into hills that only one of them has. */
export function markOf(blocks) { const all = new Uint32Array(blocks.buffer, blocks.byteOffset, blocks.length >> 2); let h = 2166136261; for (let i = 0; i < all.length; i++) h = Math.imul(h ^ all[i], 16777619); return h >>> 0 }
export function generate() {
  built = new Uint8Array(W * W * H)
  const blocks = new Uint8Array(W * W * H), { tall, road, pad, land, bare } = island(), kinds = Array.from({ length: W * W }, (_, i) => kindOf(i % W, floor(i / W)))
  const top = (x, z) => tall[min(W - 1, max(0, x)) + min(W - 1, max(0, z)) * W]
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const h = top(x, z), steep = max(abs(top(x - 1, z) - top(x + 1, z)), abs(top(x, z - 1) - top(x, z + 1))) > 3, snow = h > 43 + 5 * hash(x, 7, z), beach = h <= SEA + 1 || kinds[x + z * W] === 'desert', clay = h < SEA && h > SEA - 7 && rough(x + 200, z, 11) > 0.6, ice = snow && rough(x, z + 90, 8) > 0.62
    const kind = kinds[x + z * W], own = !mainland(x, z), lake = kind === 'ember' && hypot(x - CRATER.x, z - CRATER.z) < CRATER.r + 2
    if (kind === 'sea' || kind === 'oni') { for (let y = 0, c = at(x, 0, z); y <= max(h, SEA); y++, c += LAYER) blocks[c] = y > h ? WATER : y ? groundOf({ x, y, z, h, kind: 'sea', rough, hash, ID }) : BEDROCK; continue }
    for (let y = 0; y <= max(h, SEA, lake ? CRATER.y : 0); y++) {
      let b = AIR
      if (y > h) b = lake && y > SEA ? ID.lava : kind === 'frost' && y === SEA && rough(x, z, 13) > 0.5 ? ID.ice : WATER
      else if (y === 0) b = BEDROCK
      else if (own) b = groundOf({ x, y, z, h, kind, steep, bare: bare[x + z * W], rough, hash, ID })
      else if (y > h - 4 && !(steep && h > SEA + 5)) b = beach ? (clay ? ID.clay : ID.sand) : y < h ? (h > 38 ? ID.stone : ID.dirt) : snow ? (ice ? ID.ice : ID.snow) : ID.grass
      else {
        b = ID.stone
        const ore = hash(x >> 1, (y >> 1) + 900, z >> 1)
        if (hash(x, y, z) < 0.7 && ore > 0.6 && ore < 0.625) b = ID.gravel
        if (beach && y > h - 8) b = ID.sandstone
      }
      // caves: where two noises are both near their middle, long tunnels run. Never into the sea.
      if (y > 1 && y <= h && !(bare[x + z * W] && y > 32) && (h > SEA + 3 && min(road[x + z * W], pad[x + z * W] + 6) > 16 || y < h - 5)) {
        const p = noise(x / 13, y / 8, z / 13) - 0.5, q = noise(x / 13 + 70, y / 8, z / 13 + 70) - 0.5
        const hall = noise(x / 19 + 9, y / 9, z / 19 + 30)   // and here and there a tunnel opens into a hall
        if (p * p + q * q < 0.0055 || hall > 0.8 && h - y > 6) b = y < 7 ? ID.lava : AIR; else if (y < 8 && p * p + q * q < 0.0085 && b === ID.stone && hash(x, y, z + 9) < 0.15) b = ID.obsidian
      }
      blocks[at(x, y, z)] = b
    }
  }
  const hands = { get: (x, y, z) => inside(x, y, z) ? blocks[at(x, y, z)] : BEDROCK, put: (x, y, z, id) => { if (id !== ID.obsidian || y > SEA) id = FAKE.get(id) ?? id; if (inside(x, y, z)) { blocks[at(x, y, z)] = id; built[at(x, y, z)] = lasts(id, y) } }, top, hash, ID }
  settle(hands)
  wilds(hands)
  {   // whatever stands beside a column that rests on the ground, and itself hangs in the air by a few blocks, gets a foundation of its own stuff
    const foot = new Int16Array(W * W), gap = new Uint8Array(W * W), full = id => id && !BLOCKS[id].soft && !BLOCKS[id].plant && !BLOCKS[id].see, free = id => !id || BLOCKS[id].soft && !(FLUID[id] > 1)
    for (let c = 14 * LAYER; c < 70 * LAYER; c++) { const i = c % LAYER; if (foot[i] || !built[c] || bare[i] === 1 || !full(blocks[c])) continue; const under = blocks[c - LAYER]; if (full(under) || !free(under)) { foot[i] = -1; if (full(under) && !built[c - LAYER]) foot[i] = -floor(c / LAYER); continue } foot[i] = floor(c / LAYER); let g = c - LAYER; while (g > LAYER && free(blocks[g])) g -= LAYER; gap[i] = min(99, foot[i] - floor(g / LAYER) - 1); if (!full(blocks[g])) gap[i] = 99 }
    for (let z = 6; z < W - 6; z++) for (let x = 6; x < W - 6; x++) {
      const i = x + z * W, y = foot[i]; if (y < 1 || gap[i] > 12) continue
      let wall = 1; while (wall < 5 && full(blocks[i + (y + wall) * LAYER])) wall++; if (wall < 5) continue
      let near = false; for (let k = -6; k <= 6 && !near; k++) for (let j = -6; j <= 6; j++) if (foot[i + j + k * W] === -y) { near = true; break }
      if (near) for (let n = 1; n <= gap[i]; n++) { const c = i + (y - n) * LAYER; blocks[c] = blocks[i + y * LAYER]; built[c] = 1 }
    }
  }
  for (let i = 0; i < W * W * 13; i++) if (blocks[i] === ID.stone) { const x = i % W, y = floor(i / W / W), z = floor(i / W) % W; if (y < 8 + hash(x, 11, x < MAIN && z < MAIN ? x + z * MAIN + y * MAIN * MAIN : i) * 4) blocks[i] = ID.deepslate }   // the deep. The first island is numbered as it was when it was all there was
  /** How much room there is around: 0 on the road or on level ground. */
  const clear = (x, z) => min(road[x + z * W] - 3, pad[x + z * W], x > SIGN.x - 8 && x < SIGN.x + SIGN.w + 4 && z > SIGN.z - 5 && z < SPAWN[2] + 9 ? 0 : 99)
  for (let x = SIGN.x - 1; x <= SIGN.x + SIGN.w; x++) {
    const post = x < SIGN.x || x === SIGN.x + SIGN.w, roof = floor(SIGN.y + SIGN.h)
    for (let y = min(roof, top(x, SIGN.z - 1)); y <= roof + post; y++) { const c = at(x, y, SIGN.z - 1); blocks[c] = y > roof ? ID.lamp : post ? ID.post : ID.wall; built[c] = 1 }
  }
  for (let gz = 0; gz < W; gz += 6) for (let gx = 0; gx < W; gx += 6) {
    const x = gx + floor(hash(gx, 1, gz) * 6), z = gz + floor(hash(gx, 2, gz) * 6)
    const kind = kinds[x + z * W], thick = smooth(0.42, 0.62, rough(x, z, 30))
    if (x < 6 || z < 6 || x > W - 7 || z > W - 7 || clear(x, z) < (kind === 'blossom' ? 1.5 : 3.5) || kind === 'desert' || BARE.has(kind) || hash(gx, 3, gz) > (kind === 'jungle' ? 0.86 : kind === 'frost' ? 0.05 + 0.4 * thick : kind === 'blossom' ? 0.75 : kind === 'pine' ? 0.1 + 0.7 * thick : kind === 'peaks' ? 0.3 * thick : kind === 'swamp' ? 0.34 : kind === 'palm' ? 0.22 : kind === 'plain' ? 0.06 : 0.03 + 0.65 * thick)) continue
    const h = top(x, z), trunk = 4 + floor(hash(gx, 4, gz) * 3)
    if (![ID.grass, kind === 'palm' && ID.sand, kind === 'frost' && ID.snow].includes(blocks[at(x, h, z)]) || h > 44 && !bare[x + z * W] || blocks[at(x, h + 1, z)]) continue
    for (const [i, y, k, id] of /^(oak|plain|swamp)$/.test(kind) ? tree(x, h + 1, z, trunk) : grove(/^(frost|peaks)$/.test(kind) ? 'pine' : kind, x, h + 1, z)) if (inside(i, y, k) && (id === ID.log || !blocks[at(i, y, k)])) blocks[at(i, y, k)] = id
    if (kind === 'palm') continue
    if (kind === 'oak' && hash(gx, 6, gz) > 0.75 || kind === 'jungle' || kind === 'swamp') FACING.forEach((side, i) => { const [a, , c] = SIDES[side].n; if (hash(x + a, 8, z + c) > 0.4) for (let y = h + 2; y < h + trunk - 1; y++) if (!blocks[at(x + a, y, z + c)]) blocks[at(x + a, y, z + c)] = ID.vine + i })
    blocks[at(x, h, z)] = ID.dirt
  }
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    const h = top(x, z), c = at(x, h + 1, z), r = hash(x, 5, z)
    const wild = kinds[x + z * W]
    if (h < SEA - 4 && blocks[c] === WATER && !BLOCKS[blocks[at(x, h, z)]].soft) {   // what grows under water: reefs where it is warm and not too deep, woods of kelp, meadows of grass
      const cold = wild === 'frost' || wild === 'ember', reef = !cold && h > 8 && rough(x + 80, z + 500, 20) > 0.62, kelp = rough(x + 300, z, 16) > 0.6
      if (reef && r < 0.62) {
        const id = ID.coralpink + floor(rough(x + 9, z + 9, 5) * 7.99) % 4, high = r < 0.12 ? 3 : r < 0.3 ? 2 : r < 0.5 ? 1 : 0
        for (let y = 1; y <= high && h + y < SEA - 1; y++) if (blocks[at(x, h + y, z)] === WATER) blocks[at(x, h + y, z)] = id
        const on = at(x, h + high + 1, z); if (h + high + 1 < SEA && blocks[on] === WATER) blocks[on] = r % 0.03 < 0.004 ? ID.seapickle : r % 0.02 < 0.01 ? ID.fanpink : ID.fanyellow
      } else if (kelp && r < 0.3) for (let y = h + 1, to = min(SEA - 1, h + 3 + floor(hash(x, 15, z) * 9)); y <= to && blocks[at(x, y, z)] === WATER; y++) blocks[at(x, y, z)] = ID.kelp
      else if (wild !== 'ember' && r > (rough(x, z + 60, 12) > 0.5 ? 0.72 : 0.96)) blocks[c] = ID.seagrass
      continue
    }
    if (wild === 'sea' || wild === 'ember') continue
    if (wild === 'shroom') { if (blocks[at(x, h, z)] === ID.mycelium && !blocks[c] && r < 0.05) blocks[c] = r < 0.02 ? ID.redmushroom : ID.brownmushroom; continue }
    if (wild === 'frost') { if (!blocks[c] && blocks[at(x, h, z)] === ID.dirt) blocks[c] = ID.snowlayer; continue }
    if (blocks[c] || road[x + z * W] < 3 || x >= SIGN.x && x < SIGN.x + SIGN.w && z >= SIGN.z && z < SIGN.z + 3 || pad[x + z * W] < 0 && kinds[x + z * W] !== 'blossom') continue
    const on = blocks[at(x, h, z)], near = FACING.map(side => SIDES[side].n).filter(([i, , k]) => inside(x + i, h, z + k)), shore = near.some(([i, , k]) => blocks[at(x + i, h, z + k)] === WATER)
    if ((shore || on === ID.sand) && inTown(x, z)) continue
    if (shore && (on === ID.grass || on === ID.sand) && rough(x + 40, z, 7) > 0.68 && r < 0.5) { for (let y = 0; y < 2 + floor(r * 3); y++) blocks[at(x, h + 1 + y, z)] = ID.sugarcane; continue }
    if (on === ID.sand && h >= SEA) {
      if (r < 0.006 && clear(x, z) > 3 && near.every(([i, , k]) => !blocks[at(x + i, h + 1, z + k)])) for (let y = 0; y < 1 + floor(r * 480); y++) blocks[at(x, h + 1 + y, z)] = ID.cactus
      else if (r > 0.993) blocks[c] = ID.deadbush
      continue
    }
    if (h > 38 && !bare[x + z * W] && h > 40 + 3 * hash(x, 9, z) && [ID.grass, ID.stone].includes(on)) { blocks[c] = ID.snowlayer; continue }
    if (on !== ID.grass) continue
    if (r > 0.13 && r < 0.14 && !blocks[c + W * W]) { blocks[c] = ID.tallgrassa; blocks[c + W * W] = ID.tallgrassb; continue }
    if (r > 0.2 && r < 0.26 && rough(x, z + 700, 9) > 0.62) { blocks[c] = rough(x + 90, z, 30) > 0.5 ? ID.pumpkin : ID.melon; continue }
    const flowers = rough(x + 60, z + 20, 12) > 0.62 ? 0.12 : 0.004   // they stand in patches
    if (r < (wild === 'jungle' ? 0.3 : 0.07)) blocks[c] = ID.weed; else if (r > 1 - flowers / 2) blocks[c] = ID.poppy; else if (r > 1 - flowers) blocks[c] = ID.dandelion
  }
  return blocks
}

// ---- light: 15 in the open, one less with every step into the dark; lamps the same, in a channel of their own
const AROUND = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const PASS = Uint8Array.from(BLOCKS, (_, b) => FLUID[b] || LEAFY[b] ? 2 : 1), LAYER = W * W
/** Works out sky and lamp light afresh between the columns x0..x1, z0..z1, from what is in there and what shines in from outside. */
export function relight({ blocks, sky, lamp }, x0 = 0, z0 = 0, x1 = W - 1, z1 = W - 1) {
  const spread = (light, queue) => {
    for (let n = 0; n < queue.length; n++) {
      const c = queue[n], x = c % W, z = floor(c / W) % W, y = floor(c / (W * W)), l = light[c]
      if (l < 2) continue
      for (const [i, j, k] of AROUND) {
        const a = x + i, b = y + j, d = z + k
        if (a < x0 || a > x1 || d < z0 || d > z1 || b < 0 || b >= H) continue
        const to = at(a, b, d), id = blocks[to]
        if (SEE[id] && light[to] < l - PASS[id]) { light[to] = l - PASS[id]; queue.push(to) }
      }
    }
  }
  const down = [], glow = [], wide = x1 - x0 + 1, from = new Uint8Array(wide * (z1 - z0 + 1)).fill(15)   // from: what comes down each column so far
  let roof = 0   // above it all is in full light
  for (let y = H - 1; y >= 0; y--) for (let z = z0, k = 0; z <= z1; z++) for (let x = x0, c = at(x0, y, z); x <= x1; x++, c++, k++) {
    const id = blocks[c]
    if (y === SKY.y - 26 && from[k] < 13 && onSky(x, SKY.y, z)) from[k] = 13   // the island in the sky hangs so high that it is day below it
    if (id) { if (!SEE[id]) from[k] = 0; else if (PASS[id] > 1) from[k] = max(0, from[k] - 2); if (!roof && from[k] < 15) roof = y; if (GLOW[id]) glow.push(c) }
    sky[c] = from[k]; lamp[c] = GLOW[id]
  }
  // only where a neighbour gets more from it than it has: the open sea is no work
  const gains = (n, l) => SEE[blocks[n]] && sky[n] < l - PASS[blocks[n]]
  for (let y = 0; y <= min(H - 1, roof + 1); y++) for (let z = z0; z <= z1; z++) for (let x = x0, c = at(x0, y, z); x <= x1; x++, c++) {
    const l = sky[c]
    if (l > 1 && (x < x1 && gains(c + 1, l) || x > x0 && gains(c - 1, l) || z < z1 && gains(c + W, l) || z > z0 && gains(c - W, l) || y && gains(c - LAYER, l) || y < H - 1 && gains(c + LAYER, l))) down.push(c)
  }
  for (let y = 0; y < H; y++) {   // from outside
    const edge = (x, z) => { if (inside(x, y, z)) { const c = at(x, y, z); if (sky[c] > 1) down.push(c); if (lamp[c] > 1) glow.push(c) } }
    for (let x = x0; x <= x1; x++) { edge(x, z0 - 1); edge(x, z1 + 1) }
    for (let z = z0; z <= z1; z++) { edge(x0 - 1, z); edge(x1 + 1, z) }
  }
  spread(sky, down)
  spread(lamp, glow)
}

/** Walks the grid from a point. visit(x, y, z, face) returns true to stop. */
export function walk([ox, oy, oz], [dx, dy, dz], far, visit) {
  let x = floor(ox), y = floor(oy), z = floor(oz), face = null
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz), step = (o, d, s) => s ? ((s > 0 ? floor(o) + 1 : floor(o)) - o) / d : Infinity
  let tx = step(ox, dx, sx), ty = step(oy, dy, sy), tz = step(oz, dz, sz)
  for (;;) {
    if (visit(x, y, z, face)) return true
    const t = min(tx, ty, tz)
    if (t > far) return false
    if (t === tx) { x += sx; tx += 1 / abs(dx); face = [-sx, 0, 0] } else if (t === ty) { y += sy; ty += 1 / abs(dy); face = [0, -sy, 0] } else { z += sz; tz += 1 / abs(dz); face = [0, 0, -sz] }
  }
}

// ---- faces. For each side: normal, the direction the picture runs right, and up (right x up = normal)
export const SIDES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
]
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]], SHADE = [0.42, 0.62, 0.82, 1]
export const STRIDE = 20, WET_STRIDE = 24   // bytes per face: x % 16 + 16 (tile / 32) + 128 under water, y % 64 + 64 thin + 128 flag, z + 32 if y > 63 + 128 if x > 15, side + 8 (tile % 32); then sky, sun and lamp light for its four corners; then for water how high it stands there and the two numbers of its chunk, for the rest the number of its box, the chunk and a free byte
/** The solid faces lie in the order of the sides they look to, so that those turned away from us are one end of the list and need not be drawn. In the middle what may be seen from both sides, at the end what cannot be seen from the light (sight.js). */
export const ORDER = [3, 5, 0, 6, 1, 4, 7], ANY = 3   // 6: from both sides and up, 7: hidden
const PLACE = [2, 4, ANY, 0, 5, 1]

/** All faces of one chunk that can be seen: { solid, water }, both Uint8Array, and parts: for each part of ORDER how many faces it has, the lowest and the highest y, and the outermost plane from where one of it can be seen. */
export function mesh(land, cx, cz) {
  const { blocks, sky, lamp } = land
  const X = cx * CHUNK, Z = cz * CHUNK, solids = ORDER.map(() => []), water = [], { reach } = land
  const hidden = (x, y, z) => reach && inside(x, y, z) && !reach[at(x, y, z)]
  const get = (x, y, z) => inside(x, y, z) ? blocks[at(x, y, z)] : y > SEA ? AIR : BEDROCK
  // each cell is asked for many times whether the sun reaches it, so remember: 0 unknown, 1 no, 2 yes. edit() forgets what it changes
  const known = land.sunny ??= new Uint8Array(blocks.length)
  let hit
  /** How high the water stands where four cells meet: they share it, so the surface has no steps. */
  const rim = (x, y, z, kind) => {
    let sum = 0, n = 0
    for (const [i, k] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const id = get(x + i, y, z + k)
      if (FLUID[id] === kind) { if (FLUID[get(x + i, y + 1, z + k)] === kind) return 1; const h = brim(id), w = h > 0.8 ? 10 : 1; sum += h * w; n += w } else if (SEE[id]) n++
    }
    return sum / n
  }
  const lit = (x, y, z) => {
    const c = at(x, y, z)
    if (!known[c]) {
      hit = false
      walk([x + 0.5, y + 0.5, z + 0.5], SUN, 70, (a, b, d) => { if (!inside(a, b, d)) return true; if (y < SKY.y - 26 && b >= SKY.y - 26 && onSky(a, SKY.y, d)) return false; const id = blocks[at(a, b, d)]; return hit = !SEE[id] || (LEAFY[id] && (a !== x || b !== y || d !== z)) })
      known[c] = hit ? 1 : 2
    }
    return known[c] - 1
  }
  for (let y = 0; y < H; y++) for (let z = Z; z < Z + CHUNK; z++) for (let x = X; x < X + CHUNK; x++) {
    const b = blocks[at(x, y, z)]
    if (!b) continue
    const solid = solids[SEE[b] && hidden(x, y, z) ? 6 : ANY]
    if (CUT[b]) {
      const c = at(x, y, z), l = [sky[c] * 17, lit(x, y, z) * 255, lamp[c] * 17].flatMap(v => [v, v, v, v])
      for (const box of boxesAt(get, x, y, z)) for (let side = 0; side < 6; side++) {
        const { n } = SIDES[side], k = side >> 1, tile = box[6] ? TILE[box[6]] : TILES[b][side]
        if (box[side & 1 ? k : k + 3] === (side & 1 ? 0 : 16) && hides(get(x + n[0], y + n[1], z + n[2]), side)) continue
        solid.push((x - X & 15) + 16 * (tile >> 5), y & 63, z - Z + (y >> 6) * 32 + (x - X & 16) * 8, side + 8 * (tile & 31), ...l, numberOf(box), cx, cz, 0)
      }
      continue
    }
    if (PLANT[b] || THIN[b]) {
      const c = at(x, y, z), l = [sky[c] * 17, lit(x, y, z) * 255, lamp[c] * 17]
      for (const side of THIN[b] ? [BLOCKS[b].face] : [6, 7]) solid.push((x - X & 15) + 16 * (TILES[b][0] >> 5) + (FLUID[b] ? 128 : 0), (y & 63) + 64 * THIN[b], z - Z + (y >> 6) * 32 + (x - X & 16) * 8, side + 8 * (TILES[b][0] & 31), ...l.flatMap(v => [v, v, v, v]), 0, cx, cz, 0)
      if (!FLUID[b]) continue   // the water it stands in
    }
    if (b === ID.portalx || b === ID.portalz) {   // one sheet through the middle, seen from both sides (world.js)
      const c = at(x, y, z), side = b === ID.portalx ? 4 : 0, tile = TILES[b][0]
      water.push((x - X & 15) + 16 * (tile >> 5), y & 63, z - Z + (y >> 6) * 32 + (x - X & 16) * 8, side + 8 * (tile & 31), ...[sky[c] * 17, 0, 255].flatMap(v => [v, v, v, v]), ...CORNERS.map(([, j]) => j > 0 ? 255 : 0), cx, cz, 0, 0)
      continue
    }
    for (let side = 0; side < 6; side++) {
      const { n, u, v } = SIDES[side], fx = x + n[0], fz = z + n[2], f = get(fx, y + n[1], fz), wet = FLUID[b] > 0, lid = !SEE[f] && (wet ? side === 2 : !hides(f, side)), low = lid && !wet   // lid: a block right above water that does not reach it. low: farmland beside us, over which our upper rim is seen
      if (!SEE[f] && !lid || f === b || wet && FLUID[f] === FLUID[b]) continue
      const fy = low ? y + 1 : lid ? y : y + n[1], out = wet ? water : SEE[b] ? solid : solids[hidden(fx, fy, fz) ? 6 : b === ID.farmland ? ANY : PLACE[side]], light = [], dark = []
      for (const [i, j] of CORNERS) {
        // the four cells that meet at this corner, in front of the face
        const s1 = [fx + u[0] * i, fy + u[1] * i, fz + u[2] * i], s2 = [fx + v[0] * j, fy + v[1] * j, fz + v[2] * j], s3 = [s1[0] + v[0] * j, s1[1] + v[1] * j, s1[2] + v[2] * j]
        const g1 = get(...s1), g2 = get(...s2), g3 = get(...s3), h1 = !SEE[g1], h2 = !SEE[g2], h3 = !SEE[g3] || (h1 && h2)
        let a = 0, s = 0, o = 0, k = 0
        const take = (px, py, pz) => { k++; if (py >= H || !inside(px, py, pz)) { a += 15; s++ } else { const c = at(px, py, pz); a += sky[c]; o += lamp[c]; s += lit(px, py, pz) } }
        take(fx, fy, fz)
        if (!h1) take(...s1)
        if (!h2) take(...s2)
        if (!h3) take(...s3)
        const ao = wet ? 1 : SHADE[h1 && h2 ? 0 : 3 - h1 - h2 - h3]
        dark.push(ao)
        light.push([a / k * 17 * ao, s / k * 255 * (0.5 + 0.5 * ao), o / k * 17 * (0.4 + 0.6 * ao)])
      }
      const flag = !wet && dark[0] + dark[2] < dark[1] + dark[3]   // split along the other diagonal
      const tile = wet && PLANT[b] ? TILE.water : TILES[b][side]
      out.push((x - X & 15) + 16 * (tile >> 5) + (LEVEL[f] >= 0 ? 128 : 0), (y & 63) + (flag ? 128 : 0) + (b === ID.farmland && side === 2 ? 64 : 0), z - Z + (y >> 6) * 32 + (x - X & 16) * 8, side + 8 * (tile & 31))
      for (let c = 0; c < 3; c++) for (const l of light) out.push(l[c])
      if (wet) for (const [i, j] of CORNERS) out.push(n[1] + v[1] * j > 0 ? rim(x + (1 + n[0] + u[0] * i + v[0] * j) / 2, y, z + (1 + n[2] + u[2] * i + v[2] * j) / 2, FLUID[b]) * 255 : 0)
      else out.push(0)
      out.push(cx, cz, 0); if (wet) out.push(0)
    }
  }
  const parts = new Int16Array(ORDER.length * 4), solid = new Uint8Array(solids.reduce((n, s) => n + s.length, 0))
  solids.forEach((s, i) => {
    let low = H, high = 0, edge = ORDER[i] & 1 ? -1 : 999   // looking to +x, a face is seen from beyond its own plane; the first plane counts, or the last for -x
    for (let f = 0; f < s.length; f += STRIDE) {
      const y = (s[f + 1] & 63) + 2 * (s[f + 2] & 32), side = s[f + 3] & 7, p = side < 2 ? X + (s[f] & 15) + 16 * (s[f + 2] >> 7) : side < 4 ? y : Z + (s[f + 2] & 31)
      low = min(low, y); high = max(high, y + 1); edge = side & 1 ? max(edge, p) : min(edge, p + 1)
    }
    parts.set([s.length / STRIDE, low, high, edge], i * 4)
    solid.set(s, solids.slice(0, i).reduce((n, o) => n + o.length, 0))
  })
  return { solid, water: Uint8Array.from(water), parts }
}

// ---- seen from above
const GROUND = { cliffstone: [132, 130, 126], carvedstone: [164, 160, 154], rooftile: [48, 134, 98], redplaster: [178, 66, 48], stonestairs: [122, 122, 122], claytile: [198, 108, 48], clayslab: [208, 118, 56], roofslab: [56, 146, 108], slab: [150, 112, 66], darkplanks: [98, 66, 37], netherrack: [112, 44, 44], netherbricks: [52, 24, 30], soulsand: [84, 64, 52], magma: [190, 84, 30], glowstone: [250, 210, 120], quartzblock: [236, 232, 226], basalt: [72, 72, 80], coralpink: [220, 100, 160], coralyellow: [224, 200, 70], coralblue: [60, 90, 210], coralred: [200, 50, 60], packedice: [130, 172, 240], mossycobblestone: [106, 124, 92], mycelium: [128, 112, 124], redcap: [196, 44, 40], browncap: [150, 112, 82], prismarine: [96, 156, 146], canopy: [48, 116, 36], hay: [200, 168, 50], grass: [118, 158, 74], dirt: [134, 96, 67], sand: [219, 199, 142], snow: [240, 244, 246], leaves: [66, 108, 48], log: [96, 70, 42], planks: [176, 138, 84], brick: [156, 82, 66], lamp: [250, 208, 110], glass: [196, 222, 228], wall: [150, 60, 40], post: [150, 60, 40], water: [122, 160, 164], lava: [226, 98, 28], farmland: [104, 72, 48], wool: [236, 236, 236], table: [150, 110, 64], chest: [160, 112, 50], gravel: [150, 142, 136], tnt: [200, 60, 44], bookshelf: [176, 138, 84], lilac: [183, 163, 224], purple: [122, 62, 190], red: [190, 44, 40], orange: [232, 128, 40], yellow: [244, 204, 62], lime: [112, 190, 50], blue: [58, 84, 176], cyan: [40, 160, 170], black: [30, 30, 36], gray: [92, 96, 104], skinny: [214, 162, 124], brown: [92, 62, 40], pink: [238, 140, 178], cherry: [244, 176, 206], needles: [44, 84, 58], stonebricks: [132, 132, 134], stoneslab: [140, 140, 142], neon: [90, 240, 255], neonpink: [255, 110, 220], portalx: [150, 70, 220], ironblock: [220, 220, 220], goldblock: [246, 208, 64], diamondblock: [95, 226, 218], logx: [96, 70, 42], logz: [96, 70, 42], clay: [160, 166, 178], sandstone: [216, 203, 155], ice: [150, 190, 245], cactus: [84, 128, 50], pumpkin: [214, 122, 28], melon: [110, 146, 40], slab: [176, 138, 84], stairs: [176, 138, 84], stairs1: [176, 138, 84], stairs2: [176, 138, 84], stairs3: [176, 138, 84], fence: [176, 138, 84], sponge: [200, 196, 74], deepslate: [80, 80, 84], obsidian: [28, 20, 40], memory: [190, 120, 255], enderchest: [24, 44, 48], portalx: [110, 40, 190], portalz: [110, 40, 190], ironblock: [220, 220, 220], goldblock: [248, 212, 70], diamondblock: [110, 230, 224] }
const COLOR = BLOCKS.map((b, i) => GROUND[FLUID[i] ? ['', 'water', 'lava'][FLUID[i]] : b.name.toLowerCase().replace(/^fake/, '')] || [140, 140, 136])
/** The highest block of a column that is not a plant. */
export const summit = (blocks, x, z) => { let y = H - 1; while (y && (!blocks[at(x, y, z)] || PLANT[blocks[at(x, y, z)]] || THIN[blocks[at(x, y, z)]])) y--; return y }
/** Colour of a column on a map: a step up from the north is lit, a step down in shade. */
export function above(blocks, x, z) {
  const y = summit(blocks, x, z), rise = z ? y - summit(blocks, x, z - 1) : 0, k = rise > 0 ? 1.1 : rise < 0 ? 0.84 : 1
  let deep = 0; while (deep < 14 && y > deep && LEVEL[blocks[at(x, y - deep, z)]] >= 0) deep++   // the sea is darker where it is deep
  return COLOR[blocks[at(x, y, z)]].map(v => v * (deep ? 1.12 - deep * 0.03 : k))
}
/** The world outside from above, as far as one can swim: four bytes a block, from -ROAM on; nothing where the world itself lies. out: offing(). */
export function around(out) {
  const N = W + 2 * ROAM, dots = new Uint8ClampedArray(N * N * 4), crowns = new Map()
  for (const [c, id] of out.woods()) { const [x, y, z] = c.split(',').map(Number), k = `${x},${z}`; if (!(crowns.get(k)?.[0] >= y)) crowns.set(k, [y, id]) }
  for (let z = -ROAM, o = 0; z < W + ROAM; z++) for (let x = -ROAM; x < W + ROAM; x++, o += 4) {
    if (inside(x, 0, z)) continue
    const h = out.high(x, z), crown = h > SEA && crowns.get(`${x},${z}`), top = (a, b) => out.high(a, b) > SEA && crowns.get(`${a},${b}`)?.[0] || Math.max(SEA, out.high(a, b))
    const rise = top(x, z) - top(x, z - 1), k = h < SEA ? 1.12 - min(14, SEA - h) * 0.03 : rise > 0 ? 1.1 : rise < 0 ? 0.84 : 1
    dots.set([...COLOR[h < SEA ? ID.water : crown ? crown[1] : out.real(x, h, z)].map(v => v * k), 255], o)
  }
  return dots
}

/** Changes blocks: [[x, y, z, id], ...], close together. Returns the chunks (x + z * 100) to draw again, near at once, far when there is time, and box: between which columns the light may be another. */
export function edit(land, cells) {
  const { blocks, sky, lamp } = land, xs = cells.map(c => c[0]), zs = cells.map(c => c[2]), near = new Set(), far = new Set(), shades = id => !SEE[id] || LEAFY[id]
  const cast = cells.filter(([x, y, z, id]) => shades(blocks[at(x, y, z)]) !== shades(id))
  for (const [x, y, z, id] of cells) blocks[at(x, y, z)] = id
  const x0 = max(0, min(...xs) - 15), x1 = min(W - 1, max(...xs) + 15), z0 = max(0, min(...zs) - 15), z1 = min(W - 1, max(...zs) + 15)
  const touch = (set, x, z) => { for (const i of [-1, 1]) for (const k of [-1, 1]) if (inside(x + i, 0, z + k)) set.add(floor((x + i) / CHUNK) + floor((z + k) / CHUNK) * 100) }
  const was = part(land, [x0, z0, x1, z1])
  relight(land, x0, z0, x1, z1)
  for (let y = 0, n = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0, c = at(x0, y, z); x <= x1; x++, c++, n++) if (sky[c] !== was.sky[n] || lamp[c] !== was.lamp[n]) touch(far, x, z)
  for (const [x, , z] of cells) touch(near, x, z)
  if (land.reach) sight(land, x0, z0, x1, z1, cells, c => touch(near, c % W, floor(c / W) % W))   // what comes in sight must be drawn together with the hole
  if (land.sunny) for (const [x, y, z] of cast) for (let d = 0; d < 71 && y - SUN[1] * d > -1.5; d += 0.5) {   // all cells that saw the sun past it
    const a = floor(x + 0.5 - SUN[0] * d), b = floor(y + 0.5 - SUN[1] * d), c = floor(z + 0.5 - SUN[2] * d)
    for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (let i = -1; i < 2; i++) if (inside(a + i, b + j, c + k)) land.sunny[at(a + i, b + j, c + k)] = 0
  }
  for (const [x, y, z] of cast) {
    for (let d = 1; d < y / SUN[1]; d++) touch(far, floor(x + 0.5 - SUN[0] * d), floor(z + 0.5 - SUN[2] * d))   // where its shadow falls
  }
  return { near: [...near], far: [...far].filter(k => !near.has(k)), box: [x0, z0, x1, z1] }
}
/** The light between some columns, cut out: { sky, lamp }. And how it gets into another copy of the world. */
export function part({ sky, lamp }, [x0, z0, x1, z1]) {
  const wide = x1 - x0 + 1, size = wide * (z1 - z0 + 1) * H, out = { sky: new Uint8Array(size), lamp: new Uint8Array(size) }
  for (let y = 0, n = 0; y < H; y++) for (let z = z0; z <= z1; z++, n += wide) { const c = at(x0, y, z); out.sky.set(sky.subarray(c, c + wide), n); out.lamp.set(lamp.subarray(c, c + wide), n) }
  return out
}
export function patch(land, [x0, z0, x1, z1], { sky, lamp }) {
  const wide = x1 - x0 + 1
  for (let y = 0, n = 0; y < H; y++) for (let z = z0; z <= z1; z++, n += wide) { const c = at(x0, y, z); land.sky.set(sky.subarray(n, n + wide), c); land.lamp.set(lamp.subarray(n, n + wide), c) }
}
