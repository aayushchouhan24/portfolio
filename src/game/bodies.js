// Everything that moves is made of boxes, and all boxes go to the graphics card in one call.
import * as THREE from 'three'
import { BLOCKS, TILE, TILES } from '../world/land.js'
import { ITEMS } from '../world/items.js'
import { ART } from './tiles.js'
import { figures } from './figures.js'
import { AAYUSH, LAZY, settled, lookOf } from '../world/looks.js'
import { beatOf, hover } from './flight.js'

export const MOST = 8000, PX = 1 / 16   // MOST: boxes in one picture. Somebody dressed has up to 400, and five of him stand together with his clones
export const HAND = 0.2   // our own hands are drawn this much smaller and nearer: it looks the same, and they never touch a wall
const TURN = new THREE.Matrix4(), RAD = Math.PI / 180
/** Turns and moves a matrix step by step, in degrees. */
export const chain = m => ({
  m,
  t(x, y, z) { m.multiply(TURN.makeTranslation(x, y, z)); return this },
  x(a) { m.multiply(TURN.makeRotationX(a * RAD)); return this }, y(a) { m.multiply(TURN.makeRotationY(a * RAD)); return this }, z(a) { m.multiply(TURN.makeRotationZ(a * RAD)); return this },
  s(x, y = x, z = x) { m.multiply(TURN.makeScale(x, y, z)); return this },
})
// how things sit in a hand: turned, moved (sixteenths) and scaled. fist: seen from outside, eye: our own
const FLAT = { fist: [[0, 0, 0], [0, 3, 1], 0.55], eye: [[0, -90, 25], [1.13, 3.2, 1.13], 0.68] }
const POSE = { tool: { ...FLAT, fist: [[0, -90, 55], [0, 4, 0.5], 0.85] }, bow: { ...FLAT, fist: [[-80, -100, -40], [-1, -2, 2.5], 0.9] }, block: { fist: [[75, 45, 0], [0, 2.5, 0], 0.375], eye: [[0, 45, 0], [0, 0, 0], 0.4] }, flat: FLAT }
/** Lays a thing into the hand at m. */
export function lay(m, id, where) {
  const it = ITEMS[id], [[a, b, c], [x, y, z], s] = POSE[it.bow ? 'bow' : it.tool || id === 'stick' || id === 'bone' ? 'tool' : it.art || !it.block ? 'flat' : 'block'][where], k = where === 'fist' ? 16 : 1
  return chain(m).t(x * k / 16, y * k / 16, z * k / 16).x(a).y(b).z(c).s(s * k).m
}
const all = t => [t, t, t, t].map(n => ART[n]), box = (size, pivot, off, tiles, role) => ({ size, pivot, off, tiles: Array.isArray(tiles) ? tiles.map(n => ART[n]) : all(tiles), role })
const GLOW = [1.5, 1.5, 1.5], TINT = new THREE.Color()
// boxes in sixteenths of a block: size, the joint it turns in, its middle seen from there, tiles [top, side, bottom, front], what it does
const person = (head, body, arm, leg, thin = 4) => [
  box([8, 8, 8], [0, 24, 0], [0, 4, 0], head, 'head'), box([8, 12, 4], [0, 18, 0], [0, 0, 0], body),
  box([thin, 12, thin], [-4 - thin / 2, 22, 0], [0, -4, 0], arm, 'armA'), box([thin, 12, thin], [4 + thin / 2, 22, 0], [0, -4, 0], arm, 'armB'),
  box([thin, 12, thin], [-2, 12, 0], [0, -6, 0], leg, 'legA'), box([thin, 12, thin], [2, 12, 0], [0, -6, 0], leg, 'legB'),
]
const beast = (skin, head, legs, [w, h, l], [hw, hh, hl]) => [
  box([w, h, l], [0, legs + h / 2, 0], [0, 0, 0], skin), box([hw, hh, hl], [0, legs + h - 1, l / 2], [0, 1, hl / 2 - 1], [skin, skin, skin, head], 'head'),
  ...[[-1, 1, 'legA'], [1, 1, 'legB'], [-1, -1, 'legB'], [1, -1, 'legA']].map(([x, z, role]) => box([4, legs, 4], [x * (w / 2 - 2), legs, z * (l / 2 - 3)], [0, -legs / 2, 0], skin, role)),
]
const villager = robe => [
  box([8, 10, 8], [0, 24, 0], [0, 5, 0], ['villager', 'villager', 'villager', 'villagerFace'], 'head'), box([2, 4, 2], [0, 24, 0], [0, 2, 5], 'nose', 'head'),
  box([8.4, 18, 6.4], [0, 15, 0], [0, 0, 0], robe), box([8, 4, 4], [0, 19, 3.6], [0, 0, 0], ['villager', robe, robe, 'villager']), box([4, 6, 4.4], [-6, 20, 1.6], [0, 0, 0], robe), box([4, 6, 4.4], [6, 20, 1.6], [0, 0, 0], robe),
  box([4, 12, 4], [-2, 12, 0], [0, -6, 0], 'jeans', 'legA'), box([4, 12, 4], [2, 12, 0], [0, -6, 0], 'jeans', 'legB'),
]
export const MODELS = {
  ...figures(box),
  ...Object.fromEntries(['Farmer', 'Smith', 'Mason', 'Fletcher', 'Butcher', 'Fisher', 'Cleric', 'Librarian'].map(n => [n.toLowerCase(), villager(`robe${n}`)])),
  zombie: person(['zombie', 'zombie', 'zombie', 'zombieFace'], 'rag', 'zombie', 'jeans'),
  skeleton: person(['boneSkin', 'boneSkin', 'boneSkin', 'skull'], 'boneSkin', 'boneSkin', 'boneSkin', 2),
  husk: person(['husk', 'husk', 'husk', 'huskFace'], 'husk', 'husk', 'leatherTrim'), stray: person(['stray', 'stray', 'stray', 'strayFace'], 'stray', 'stray', 'stray', 2), witherskeleton: person(['wither', 'wither', 'wither', 'witherFace'], 'wither', 'wither', 'wither', 2),
  emberlord: [...person(['wither', 'wither', 'wither', 'lordFace'], 'lordPlate', 'lordPlate', 'lordPlate'),
    ...[-1, 1].map(s => ({ ...box([2.4, 1.1, 0.4], [0, 24, 0], [s * 2, 4.4, 4.05], 'magma', 'head'), glow: true })), ...[-1, 1].flatMap(s => [box([3, 2, 2], [0, 24, 0], [s * 5.4, 6, 0], 'horn', 'head'), box([1.8, 5, 1.8], [0, 24, 0], [s * 6.6, 9, 0], 'horn', 'head'), box([1.1, 3, 1.1], [0, 24, 0], [s * 6.2, 12.6, 0], 'horn', 'head')]),   // eyes and horns
    box([9, 1.8, 9], [0, 24, 0], [0, 8, 0], 'goldenTrim', 'head'), ...[[-3.6, 2.2, 3.9], [0, 4, 3.9], [3.6, 2.2, 3.9], [-3.6, 2.2, -3.9], [3.6, 2.2, -3.9]].map(([x, h, z]) => box([1.6, h, 1.2], [0, 24, 0], [x, 8.8 + h / 2, z], 'goldenSkin', 'head')), { ...box([1.6, 1.6, 0.5], [0, 24, 0], [0, 8, 4.6], 'magma', 'head'), glow: true },
    box([9.4, 5, 5.4], [0, 21, 0], [0, 0, 0], 'goldenSkin'), { ...box([3.4, 3.4, 0.6], [0, 20.6, 2.8], [0, 0, 0], 'magma'), glow: true }, ...[-1, 1].map(s => ({ ...box([0.7, 5, 0.4], [s * 2.2, 15.4, 2.1], [0, 0, 0], 'magma'), glow: true })), { ...box([8.6, 1.3, 4.6], [0, 12.6, 0], [0, 0, 0], 'magma'), glow: true },   // breastplate, its heart, cracks and a belt of embers
    box([11, 21, 0.7], [0, 23, -3.2], [0, -10.5, 0], 'lordCape'),
    ...[[-1, 'A'], [1, 'B']].flatMap(([s, r]) => [box([6.4, 4.4, 6.4], [s * 6, 22, 0], [s * 0.8, 1, 0], 'goldenTrim', `arm${r}`), box([1.6, 3.6, 1.6], [s * 6, 22, 0], [s * 2.6, 4.6, 0], 'horn', `arm${r}`), { ...box([4.5, 1.2, 4.5], [s * 6, 22, 0], [0, -6.6, 0], 'magma', `arm${r}`), glow: true }, box([4.6, 4.4, 4.8], [s * 2, 12, 0], [0, -9.6, 0.2], 'goldenTrim', `leg${r}`)])],
  // three rings of rods around nothing; each turns at its own pace and every rod rises and sinks: [far out, height, where it begins, turns (radians a second), how fast it bobs, how much later the next one does]
  blaze: [{ ...box([8, 8, 8], [0, 20, 0], [0, 4, 0], ['blaze', 'blaze', 'blaze', 'blazeFace'], 'head'), glow: true }, ...[[9, 22, 0, -3.6, 5, 0.5], [7, 17, 0.785, 1.9, 5, 0.5], [5, 9, 0.47, -3.1, 10, 0.75]].flatMap(ring => Array.from({ length: 4 }, (_, i) => ({ ...box([2, 8, 2], [0, 0, 0], [0, 0, 0], 'blazeStick'), glow: true, ring: [...ring, i] })))],
  magmacube: [{ ...box([8, 8, 8], [0, 4, 0], [0, 0, 0], ['magmaCube', 'magmaCube', 'magmaCube', 'magmaFace']) }], bobber: [box([3, 3, 3], [0, 1.5, 0], [0, 0, 0], ['redCap', 'bobber', 'blank', 'bobber'])],
  mooshroom: [...beast('mooshroom', 'mooshroomFace', 10, [12, 10, 18], [8, 8, 6]), ...[[-2, 5], [3, -1], [-3, -6]].flatMap(([x, z]) => [box([1.6, 3, 1.6], [x, 21.5, z], [0, 0, 0], 'capStem'), box([4.4, 2, 4.4], [x, 23.5, z], [0, 0, 0], 'redCap')])],
  golem: [box([8, 10, 8], [0, 33, 2], [0, 5, 0], ['golem', 'golem', 'golem', 'golemFace'], 'head'), box([2, 4, 2], [0, 33, 2], [0, 3, 5], 'nose', 'head'), box([18, 12, 11], [0, 27, 0], [0, 0, 0], 'golemRust'), box([9, 5, 6], [0, 18.5, 0], [0, 0, 0], 'golem'),
    box([4, 30, 6], [-11, 31, 0], [0, -12.5, 0], 'golemRust', 'armA'), box([4, 30, 6], [11, 31, 0], [0, -12.5, 0], 'golemRust', 'armB'), box([6, 16, 5], [-4, 16, 0], [0, -8, 0], 'golem', 'legA'), box([6, 16, 5], [5, 16, 0], [0, -8, 0], 'golem', 'legB')],
  copper: [box([12, 9, 10], [0, 12, 0], [0, 4.5, 0], ['copper', 'copper', 'copper', 'copperFace'], 'head'), box([3, 4.4, 2.6], [0, 12, 0], [0, 2.6, 6], 'copperDark', 'head'), box([2, 4, 2], [0, 12, 0], [0, 11, 0], 'copperDark', 'head'), box([4.4, 4, 4.4], [0, 12, 0], [0, 14.6, 0], 'copper', 'head'), box([10, 7, 7], [0, 8.5, 0], [0, 0, 0], 'copper'),
    ...[[-1, 'A'], [1, 'B']].flatMap(([s, r]) => [box([3.6, 10, 4.6], [s * 6.9, 11, 0], [0, -3.4, 0], 'copper', `arm${r}`), box([4.4, 3, 5.4], [s * 6.9, 11, 0], [0, -8, 0], 'copperDark', `arm${r}`), box([4.4, 5, 5], [s * 2.6, 5, 0], [0, -2.5, 0], 'copperDark', `leg${r}`)])],
  enderman: [box([8, 8, 8], [0, 39, 0], [0, 4, 0], 'ender', 'head'), ...[-1, 1].map(s => ({ ...box([3, 1, 0.4], [0, 39, 0], [s * 2.4, 3.6, 4.05], 'enderEye', 'head'), glow: true })), box([8, 12, 4], [0, 34, 0], [0, 0, 0], 'ender'),
    box([2, 30, 2], [-5, 39, 0], [0, -14, 0], 'ender', 'armA'), box([2, 30, 2], [5, 39, 0], [0, -14, 0], 'ender', 'armB'), box([2, 28, 2], [-2, 28, 0], [0, -14, 0], 'ender', 'legA'), box([2, 28, 2], [2, 28, 0], [0, -14, 0], 'ender', 'legB')],
  boat: [box([16, 2, 26], [0, 1.4, 0], [0, 0, 0], 'planks'), box([2, 7, 28], [-9, 4, 0], [0, 0, 0], 'planks'), box([2, 7, 28], [9, 4, 0], [0, 0, 0], 'planks'), box([16, 7, 2], [0, 4, 13], [0, 0, 0], 'planks'), box([16, 7, 2], [0, 4, -13], [0, 0, 0], 'planks'), box([16, 1.4, 4], [0, 5, -5], [0, 0, 0], 'planks'),
    ...[-1, 1].flatMap(s => [[[18, 1.6, 1.6], 5], [[6, 4, 1], 15]].map(([size, off]) => ({ ...box(size, [s * 9, 8.5, 1], [s * off, 0, 0], 'planks', s < 0 ? 'webA' : 'webB'), lean: -s * 0.5, fan: 0 })))],
  creeper: [box([8, 8, 8], [0, 18, 0], [0, 4, 0], ['creeper', 'creeper', 'creeper', 'creeperFace'], 'head'), box([8, 12, 4], [0, 12, 0], [0, 0, 0], 'creeper'), ...[[-2, 3, 'legA'], [2, 3, 'legB'], [-2, -3, 'legB'], [2, -3, 'legA']].map(([x, z, r]) => box([4, 6, 4], [x, 6, z], [0, -3, 0], 'creeper', r))],
  spider: [box([8, 8, 8], [0, 9, 3], [0, 0, 4], ['spider', 'spider', 'spider', 'spiderFace'], 'head'), box([6, 6, 6], [0, 9, 0], [0, 0, 0], 'spider'), box([10, 8, 12], [0, 9, -9], [0, 0, 0], 'spider'), ...[-1, 1].flatMap(s => [-3, -1, 1, 3].map((z, i) => ({ ...box([15, 1.6, 1.6], [s * 3, 8, z * 0.8], [s * 7, 0, 0], 'spider', i % 2 ? 'webA' : 'webB'), lean: -s * 0.62, fan: -s * z * 0.2 })))],
  slime: [box([8, 8, 8], [0, 4, 0], [0, 0, 0], ['slime', 'slime', 'slime', 'slimeFace'])],
  cow: [...beast('cow', 'cowFace', 10, [12, 10, 18], [8, 8, 6]), box([1.4, 3, 1.4], [0, 19, 9], [-4.6, 5, 1], 'horn', 'head'), box([1.4, 3, 1.4], [0, 19, 9], [4.6, 5, 1], 'horn', 'head')],
  pig: [...beast('pig', 'pigFace', 6, [10, 8, 16], [8, 8, 8]), box([4, 3, 1.4], [0, 13, 8], [0, -0.5, 7.6], ['pig', 'pig', 'pig', 'snout'], 'head')],
  sheep: beast('wool', 'sheepFace', 10, [11, 10, 16], [6, 7, 7]), shorn: beast('pelt', 'sheepFace', 10, [8, 8, 14], [6, 7, 7]),
  chicken: [box([6, 6, 8], [0, 8, 0], [0, 0, 0], 'hen'), box([4, 6, 3], [0, 9, 4], [0, 3, 0.5], ['hen', 'hen', 'hen', 'henFace'], 'head'), box([3, 1.6, 2], [0, 9, 4], [0, 3, 2.8], 'beak', 'head'), box([1, 4, 6], [-3.5, 11, 0], [0, -2, 0], 'hen', 'wingA'), box([1, 4, 6], [3.5, 11, 0], [0, -2, 0], 'hen', 'wingB'), box([1, 5, 1], [-1.5, 5, 0], [0, -2.5, 0], 'beak', 'legA'), box([1, 5, 1], [1.5, 5, 0], [0, -2.5, 0], 'beak', 'legB')],
  cod: [box([2, 4, 8], [0, 3, 0], [0, 0, 0], 'codSkin'), box([0.8, 4, 4], [0, 3, -4], [0, 0, -2], 'codSkin', 'tail')],
  drowned: person(['drowned', 'drowned', 'drowned', 'drownedFace'], 'rag', 'drowned', 'jeans'),
  guardian: [box([12, 12, 12], [0, 8, 0], [0, 0, 0], ['guardian', 'guardian', 'guardian', 'guardianFace']), ...[[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, -1, 0]].map(([x, y]) => box([x ? 6 : 1.6, y ? 6 : 1.6, 1.6], [x * 8.5, 8 + y * 8.5, 0], [0, 0, 0], 'spike')), box([3, 3, 8], [0, 8, -6], [0, 0, -4], 'guardian', 'tail'), box([1, 6, 5], [0, 8, -6], [0, 0, -10], 'spike', 'tail')],
  tropicalfish: [box([1.6, 5, 6], [0, 3, 0], [0, 0, 0], 'reefFish'), box([0.8, 5, 3], [0, 3, -3], [0, 0, -1.5], 'reefFish', 'tail'), box([0.6, 2, 3], [0, 6.2, 0], [0, 0, 0], 'reefFish')],
  squid: [box([10, 12, 10], [0, 14, 0], [0, 0, 0], ['squid', 'squid', 'squid', 'squidFace']), ...Array.from({ length: 8 }, (_, i) => box([1.8, 11, 1.8], [Math.cos(i * 0.785) * 4, 8, Math.sin(i * 0.785) * 4], [0, -5, 0], 'squid', i % 2 ? 'legA' : 'legB'))],
  dolphin: [box([8, 7, 13], [0, 5, 0], [0, 0, 0], 'dolphin'), box([7, 6, 6], [0, 5, 9], [0, 0, 0], ['dolphin', 'dolphin', 'dolphin', 'dolphinFace']), box([2, 2, 4], [0, 3.6, 14], [0, 0, 0], 'dolphin'), box([1, 4, 4], [0, 10, -1], [0, 0, 0], 'dolphin'), box([4, 4, 9], [0, 5, -6], [0, 0, -4], 'dolphin', 'tail'), box([10, 1, 4], [0, 5, -6], [0, 0, -10], 'dolphin', 'tail')],
  polarbear: [...beast('bear', 'bearFace', 10, [14, 12, 22], [8, 8, 8]), box([2, 2, 1], [0, 21, 11], [-3, 5.6, 4], 'bear', 'head'), box([2, 2, 1], [0, 21, 11], [3, 5.6, 4], 'bear', 'head')],
  salmon: [box([3, 5, 11], [0, 3, 0], [0, 0, 0], 'salmonSkin'), box([0.8, 5, 4], [0, 3, -5.5], [0, 0, -2], 'salmonSkin', 'tail')],
}

/** Armour: for each slot what sits on which joint, as [size, middle, whether it is trim]. Made for the left side, the right one is its mirror. */
export const PLATES = [
  { head: [[[9.4, 3, 9.4], [0, 7.3, 0]], [[9.9, 1, 9.9], [0, 5.5, 0], 1], [[1.6, 1.1, 10.2], [0, 9.1, 0], 1], [[1, 5.6, 5.6], [4.4, 2.6, -1.9]], [[1, 5.6, 5.6], [-4.4, 2.6, -1.9]], [[9, 5.4, 1], [0, 2.6, -4.5]], [[1.3, 1.6, 0.7], [0, 4.5, 4.7], 1]] },
  {
    body: [[[9, 7.6, 5.3], [0, 2.3, 0]], [[3.9, 3.4, 0.7], [2.2, 3.2, 2.8]], [[3.9, 3.4, 0.7], [-2.2, 3.2, 2.8]], [[6.4, 0.9, 5.9], [0, 5.9, 0], 1], [[8.8, 0.8, 5.5], [0, -1.7, 0], 1], [[8.7, 2, 5.1], [0, -3, 0]], [[1.4, 1.4, 0.7], [0, 0.4, 2.8], 1]],
    armA: 0, armB: [[[5.8, 3, 6], [0.5, 1, 0]], [[6.1, 0.8, 6.3], [0.5, -0.8, 0], 1], [[5, 2.6, 5.1], [0.1, -2.3, 0]]],
  },
  { body: [[[8.9, 1.7, 5], [0, -5, 0], 1], [[2, 2, 0.6], [0, -5, 2.6]]], legA: 0, legB: [[[4.5, 4.6, 4.8], [0.25, -2.6, 0]], [[4.4, 3, 4.6], [0.3, -6.3, 0]], [[4, 2.2, 1], [0.2, -5.4, 2.4], 1]] },
  { legA: 0, legB: [[[4.7, 3, 5], [0.43, -9, 0]], [[5, 0.9, 5.3], [0.5, -7.5, 0], 1], [[4.8, 3.4, 6.5], [0.45, -10.5, 0.8]], [[4.9, 1.3, 1.6], [0.57, -11.6, 3.4], 1]] },
]
for (const p of PLATES) for (const n of ['arm', 'leg']) if (p[`${n}B`]) p[`${n}A`] = p[`${n}B`]

/** The curse mark on the skin, for each joint: [from which stage on, size, place, 1: eyes]. It begins at the left of the neck. */
const INK = {
  head: [[1, [1.2, 2.2, 0.3], [3, 1, 4.1]], [1, [1, 1.2, 0.3], [1.9, 0.6, 4.1]], [1, [0.3, 3, 1.6], [4.1, 1.5, 1]], [1, [0.3, 1.6, 1.1], [4.1, 3.6, 2.4]], [2, [0.9, 2.4, 0.3], [3.4, 5.4, 4.1]], [2, [1.3, 0.8, 0.3], [-2.8, 0.9, 4.1]], [2, [0.9, 1.8, 0.3], [-3.4, 2.2, 4.1]], [2, [0.9, 1.4, 0.3], [1.3, 6.9, 4.1]], [2, [0.3, 3, 1.4], [-4.1, 2, 0]], [2, [1.7, 0.8, 0.3], [2, 4, 4.12], 1], [2, [1.7, 0.8, 0.3], [-2, 4, 4.12], 1], [3, [4.4, 1, 0.4], [0, 2.5, 4.14]], [3, [1.1, 2.6, 0.4], [0, 2.5, 4.16]], [3, [0.9, 1.6, 0.3], [-1.6, 6.8, 4.1]]],
  body: [[1, [2.6, 1, 0.3], [2.4, 4.8, 2.15]], [1, [1, 2.2, 0.3], [3.2, 3, 2.15]], [2, [1, 3, 0.3], [1.4, 1.8, 2.15]], [2, [0.9, 2.8, 0.3], [-1.6, 3.6, 2.15]], [2, [1.5, 0.9, 0.3], [-3, 1.4, 2.15]], [3, [1, 2.8, 0.3], [2.8, -2.4, 2.15]], [3, [1, 2.6, 0.3], [-2, -2, 2.15]]],
  armB: [[1, [0.3, 3, 1.4], [2.15, -0.6, 0]], [1, [0.3, 2, 1], [2.15, -3.8, 1.1]], [1, [1.2, 2.6, 0.3], [0.8, -2.4, 2.15]], [1, [0.9, 2, 0.3], [-0.6, -5, 2.15]], [2, [1, 3.2, 0.3], [0.9, -7.2, 2.15]], [2, [0.3, 3, 1.2], [2.15, -7, -0.6]], [3, [4.4, 0.7, 4.4], [0, -8.4, 0]]],
  armA: [[2, [0.3, 3, 1.4], [-2.15, -1.4, 0]], [2, [1.2, 2.6, 0.3], [-0.8, -3.4, 2.15]], [2, [0.3, 2.4, 1], [-2.15, -6, 1]], [3, [1, 3, 0.3], [0.6, -6.6, 2.15]], [3, [4.4, 0.7, 4.4], [0, -8.4, 0]]],
  legB: [[2, [1, 3, 0.3], [0.6, -3.6, 2.15]], [2, [0.3, 3, 1.2], [2.15, -5.6, 0]], [3, [0.9, 2.6, 0.3], [-0.7, -7, 2.15]]], legA: [[2, [1, 3, 0.3], [-0.6, -5, 2.15]], [3, [0.3, 3, 1.2], [-2.15, -3.6, 0]], [3, [0.9, 2.6, 0.3], [0.7, -7.6, 2.15]]],
}
const PALE = [null, null, [0.86, 0.82, 0.94], [0.6, 0.55, 0.74]]   // what becomes of the skin
/** The hands that grow out of the back in the end: how each finger stands and how long it is. */
const FINGERS = [[1.2, 10], [0.78, 14], [0.36, 15], [-0.06, 13], [-0.5, 9]]
const WINGED = new Set(['elytra', 'stormwings'])   // on the chest, but no breastplate
/** The colours of the feathers, from the long ones below to the short ones on top, and of the bone. The storm's shine by themselves. */
const FEATHERS = { elytra: { rows: [[0.115, 0.165, 0.225], [0.155, 0.22, 0.295], [0.21, 0.29, 0.375]], bone: [0.09, 0.125, 0.17] }, storm: { rows: [[0.05, 0.13, 0.62], [0.12, 0.3, 0.9], [0.4, 0.64, 1.05]], bone: [0.95, 0.5, 0.05], spark: [1.1, 1.2, 1.6], glows: true },
  // the same two for whoever has a sign of his own to wear on them: black with green edges, and the storm's with light running through the feathers
  elytraOwn: { rows: [[0.008, 0.012, 0.011], [0.014, 0.02, 0.018], [0.022, 0.03, 0.027]], bone: [0.02, 0.85, 0.01], tip: [0.02, 0.85, 0.01] },
  stormOwn: { rows: [[0.008, 0.013, 0.012], [0.008, 0.075, 0.018], [0.015, 0.3, 0.03]], bone: [0.05, 0.8, 0.02], tip: [0.05, 0.8, 0.02], spark: [0.6, 1.6, 0.5], veins: [0.03, 0.6, 0.02], glows: true },
  // Aayush: matt black with nothing on them but the sign; the storm's have white lightning, like the stripes of his jacket, that runs outwards from feather to feather
  elytraNight: { rows: [[0.006, 0.006, 0.007], [0.01, 0.01, 0.012], [0.015, 0.015, 0.018]], bone: [0.012, 0.012, 0.014], matt: true },
  stormNight: { rows: [[0.006, 0.006, 0.007], [0.012, 0.012, 0.014], [0.03, 0.03, 0.034]], bone: [0.4, 0.39, 0.41], tip: [0.8, 0.79, 0.84], spark: [1.7, 1.7, 1.8], veins: [0.75, 0.74, 0.8], glows: true, flows: true } }
/** How the joint j of a wing, a neck or a tail is turned: [x, y, z]. */
function bend(role, j, o, p) {
  const age = o.age || 0, s = role === 'fanA' ? -1 : 1, w = o.mix || NONE, air = w.air ?? +!!o.beat, bite = o.swing ? Math.sin((1 - o.swing) * Math.PI) : 0, rest = w.sleep || 0, wind = Math.max(w.breath || 0, w.volley || 0, w.bolts || 0, w.nova || 0, w.rise || 0, w.rain || 0, w.doom || 0, w.twister || 0), roar = w.guard || 0, spit = Math.max(w.stream || 0, w.strafe || 0), down = w.dazed || 0, walk = o.walk || 0, stride = (o.stride || 0) * (1 - air)
  if (role === 'limb') {   // hip, knee and ankle. Two by two across, the foot is lifted as it comes forward; in the air the legs trail behind, asleep they lie folded
    const f = p.leg, t = walk * 0.62 + (f.side * f.fore > 0 ? 0 : Math.PI), up = Math.max(0, Math.cos(t)) * stride, crouch = Math.max(w.leap || 0, w.land || 0, w.charge || 0, down) * 0.45 + rest * 1.05, a = f.fore > 0 ? [0.3, -0.6] : [-0.38, 0.76]
    const hip = a[0] * (1 + crouch * 1.6) - Math.sin(t) * 0.55 * stride, knee = a[1] * (1 + crouch * 1.6) + Math.sign(a[1]) * up * 0.85, ground = [hip, knee, -hip - knee + up * 0.5][j], fly = (f.fore > 0 ? [0.75, -1.5, 0.9] : [0.95, 0.35, 0.5])[j] + Math.sin(age * 2.4 + f.side + f.fore) * 0.07
    return [lerp(ground, fly, air), 0, j ? 0 : f.side * (0.06 + 0.1 * air)]
  }
  if (role === 'coil') return j ? [Math.sin(age * 1.7 - j * 0.62) * (0.1 + 0.012 * j) + roar * 0.05, Math.cos(age * 1.25 - j * 0.55) * (0.13 + 0.012 * j) + (w.tail || 0) * Math.sin(age * 9 - j * 0.45) * 0.24, 0] : [0, Math.sin(age * 1.25) * 0.1, 0]   // a long body swims: the wave runs from the shoulders to the tip
  if (role === 'tail') {   // each joint follows the one before a moment later: a wave that runs to the tip
    const whip = w.tail || 0
    return [lerp(j ? 0.065 : -0.2, Math.sin(age * 5 - j * 0.7 - 1) * 0.06, air) + rest * (j ? -0.02 : 0.12), Math.sin(age * 1.5 - j * 0.7) * (0.1 + 0.02 * j) * (1 - rest) + Math.sin(walk * 0.62 - j * 0.6) * 0.12 * stride + rest * 0.42 + whip * Math.sin(age * 9 - j * 0.45) * 0.38 + bite * 0.12, 0]
  }
  if (role === 'neck' || role === 'jaw') {
    if (j === 4) return [0.03 + 0.04 * Math.max(0, Math.sin(age * 1.3)) + bite * 0.75 + roar * 0.8 + spit * 0.72 + wind * 0.3 + down * 0.35, 0, 0]
    const curve = p.stiff ? [0, 0, 0, 0] : [-0.32, -0.06, 0.2, 0.26], load = [-0.42, -0.24, 0.3, 0.42][j], out = [0.38, 0.2, -0.12, -0.3][j]
    return [curve[j] * (1 - air * 0.8 - rest) + Math.sin(age * 1.3 - j * 0.7) * 0.035 + (o.head?.[1] || 0) * [0.1, 0.2, 0.3, 0.4][j] * (1 - rest) + (wind + (w.charge || 0) * 0.3) * load + (spit + bite * 1.3 + (w.rush || 0) * 0.7) * out + roar * [-0.35, -0.2, -0.1, -0.15][j] + down * [0.3, 0.2, 0.1, 0.2][j] + rest * [0.55, 0.1, -0.3, -0.35][j] - Math.sin(walk * 1.24) * 0.03 * stride, (o.head?.[0] || 0) * [0.2, 0.25, 0.27, 0.28][j] * (1 - rest) + rest * 0.42 + spit * Math.sin(age * 2.6 - j * 0.3) * 0.09 + roar * Math.sin(age * 11) * 0.035, 0]
  }
  // the wings: quick and wide on the way down, drawn in on the way up; the outer half follows. Sinking or shooting along they are held still
  const t = age * 5.4, hold = clamp01(((o.climb ?? 1) * -1 - 0.6) / 2.5), k = 1 - hold * 0.85, beat = Math.sin(t + Math.sin(t) * 0.35), later = Math.sin(t - 1.15), lift = Math.max(0, Math.cos(t - 0.5)), spread = Math.max(roar, wind * 0.75, (w.leap || 0) * 0.8, (w.land || 0), (w.combo1 || 0) * 0.5)
  const flying = j ? [0, s * lift * 0.3 * k, s * (later * 0.5 * k - lift * 0.45 * k - hold * 0.12)] : [Math.cos(t) * -0.22 * k, s * (lift * 0.2 * k - 0.05), s * (0.22 + beat * 0.72 * k + hold * 0.12)]
  const shut = j ? [0, s * 0.35, -s * (1.75 + Math.sin(age * 1.3) * 0.05)] : [0, s * (1.05 + rest * 0.15), s * (0.85 - rest * 0.35 - down * 0.4 + Math.sin(age * 1.3) * 0.04 + Math.sin(walk * 1.24) * 0.03 * stride)], wide = j ? [0, 0, s * (-0.35 + Math.sin(age * 9) * 0.05)] : [-0.1, s * 0.12, s * (0.75 + Math.sin(age * 9 + 1) * 0.06)]
  return shut.map((v, i) => lerp(lerp(v, wide[i], spread), flying[i], air))
}
const NONE = {}, STRAIGHT = [0, 0, 0], lerp = (a, b, k) => a + (b - a) * k, clamp01 = v => Math.max(0, Math.min(1, v))
/** How a person stands while they do one of ACTS of world/lords.js: root: [how high, leaning ahead, turned], arms and legs: [forward, turned, to the side]. What is left out stays as it is. */
const STANCE = {
  // the signs of the hands: crossed for the clones, or three in quick turn
  cross: { root: [-0.9, 0.06, 0], armA: [-1.5, 0, 0.62], armB: [-1.22, 0, -0.78], legA: [0.3, 0, -0.08], legB: [-0.3, 0, 0.08], head: [0.12] }, seal: { root: [-0.7, 0.05, 0], armA: t => [-1.2 - 0.22 * (Math.floor(t * 7) % 2), 0, 0.66], armB: t => [-1.2 - 0.11 * (Math.floor(t * 7) % 3), 0, -0.66], legA: [0.22], legB: [-0.22], head: [0.12] },
  palm: { root: [-1.4, 0.12, -0.2], armA: [-0.85, 0, -0.5], armB: [(t => -1.05 + Math.sin(t * 13) * 0.16), (t => 0.75 + Math.cos(t * 13) * 0.2), 0.1], legA: [0.4], legB: [-0.4], head: [0.1] }, thrust: { root: [-1.6, 0.4, 0.25], armA: [-1.75, 0, 0.05], armB: [0.8, 0, 0.35], legA: [0.8], legB: [-0.8], head: [-0.3] },
  combo1: { root: [-1, -0.05, 0.55], armA: [-2.3, 0.2, -0.7], armB: [-0.6, 0, 0.35], legA: [0.4], legB: [-0.4] }, combo2: { root: [-1.4, 0.12, -0.6], armA: [-1.3, 1.1, 0.3], armB: [0.5, 0, 0.5], legA: [-0.5], legB: [0.4] }, combo3: { root: [0.4, -0.24, 0], armA: [-2.95, 0, 0.2], armB: [-2.95, 0, -0.2], legA: [0.45], legB: [-0.3], head: [-0.15] },
  volley: { root: [0, -0.08, 0.35], armA: [-2.2, 0, -0.5], armB: [-1.4, 0, 0.1] }, fist: { root: [-0.8, -0.1, 0.6], armA: [0.9, 0, -0.3], armB: [-1.5, 0, 0], legA: [0.5], legB: [-0.45] }, leap: { root: [-3, 0.4, 0], armA: [0.9, 0, -0.4], armB: [0.9, 0, 0.4], legA: [-0.9], legB: [0.5], head: [-0.4] }, land: { root: [0, 0.35, 0], armA: [-2.9, 0, 0.1], armB: [-2.9, 0, -0.1], legA: [-1.1], legB: [0.6] },
  charge: { root: [-1.6, 0.35, 0.3], armA: [0.8, 0, -0.5], armB: [-0.9, 0, 0.3], legA: [0.6], legB: [-0.7], head: [-0.3] }, rush: { root: [-0.6, 0.55, 0], armA: [1.1, 0, -0.35], armB: [1.1, 0, 0.35], head: [-0.5] }, dive: { root: [0, 0.6, 0], armA: [1.2, 0, -0.3], armB: [1.2, 0, 0.3] }, breath: { root: [0, -0.28, 0], armA: [0.6, 0, -0.7], armB: [0.6, 0, 0.7], head: [-0.35] }, stream: { root: [0, 0.22, 0], armA: [0.7, 0, -0.6], armB: [0.7, 0, 0.6], head: [0.05] },
  beam: { root: [-0.6, 0.04, 0.2], armA: [-1.57, 0, 0], armB: [-1.35, 0.5, 0], legA: [0.35], legB: [-0.35] }, wave: { root: [0, -0.2, 0.3], armA: [-2.9, 0, 0], armB: [-2.7, 0, -0.25], legA: [0.4], legB: [-0.35] }, line: { root: [-2.4, 0.5, 0.2], armA: [-0.9, 0, -0.1], armB: [0.6, 0, 0.4], legA: [-1.1], legB: [0.7], head: [-0.4] }, frost: { root: [-2.6, 0.45, 0], armA: [-0.7, 0, -0.35], armB: [-0.7, 0, 0.35], legA: [-1.1], legB: [0.8], head: [-0.2] },
  spikes: { root: [-2.4, 0.5, 0], armA: [-1, 0, -0.2], armB: [-1, 0, 0.2], legA: [-1], legB: [0.7] }, pull: { root: [0, -0.12, 0], armA: [-1.3, 0, -1], armB: [-1.3, 0, 1], head: [-0.1] }, guard: { root: [0, -0.2, 0], armA: [-0.4, 0, -1.25], armB: [-0.4, 0, 1.25], head: [-0.55], legA: [0.2, 0, -0.2], legB: [-0.2, 0, 0.2] }, dazed: { root: [-5, 0.4, 0], armA: [0, 0, -0.1], armB: [-0.5, 0, 0.1], legA: [-1.5], legB: [1.25], head: [0.55] }, tail: { root: [-1, 0.1, 0], armA: [-1.5, 0, -1], armB: [-1.5, 0, 1] },
  shock: { root: [-2.6, 0.55, 0.3], armA: [-0.8, 0, -0.1], armB: [0.7, 0, 0.5], legA: [-1.1], legB: [0.8], head: [-0.35] }, rain: { root: [0, -0.22, 0], armA: [-2.9, 0, -0.45], armB: [-2.9, 0, 0.45], head: [-0.5] }, doom: { root: [1, -0.3, 0], armA: [-3, 0, 0.15], armB: [-3, 0, -0.15], legA: [0.25, 0, -0.2], legB: [-0.25, 0, 0.2], head: [-0.6] },
  twister: { root: [-0.6, -0.05, 0.7], armA: [-1.4, 0, -1.3], armB: [-1.4, 0, 1.3], legA: [0.4], legB: [-0.4] }, step: { root: [-2.2, 0.45, 0.4], armA: [0.9, 0, -0.3], armB: [-0.7, 0, 0.3], legA: [-0.8], legB: [0.7] }, hole: { root: [0, -0.15, 0], armA: [-1.5, 0, -1.2], armB: [0.2, 0, 0.5], head: [-0.2] },
  // the pirates who help us. A function of the time instead of numbers moves for as long as it lasts. roll: over and over about the middle, far: how much longer an arm becomes, grow: how much larger
  onigiri: { root: [-1, 0.4, 0], armA: [-1.45, 0, 0.75], armB: [-1.45, 0, -0.75], legA: [0.9], legB: [-0.7], head: [-0.3] }, tatsumaki: { root: [0, 0, t => t * 15 % ROUND], armA: [-1.5, 0, -1.2], armB: [-1.5, 0, 1.2], legA: [0.3, 0, -0.15], legB: [-0.3, 0, 0.15] }, phoenix: { root: [-1.4, 0.1, 0.9], armA: [-2.5, 0, -0.5], armB: [-1.9, 0, 0.2], legA: [0.6], legB: [-0.6] },
  skywalk: { root: [0, 0.14, 0], armA: [0.12, 0, -0.14], armB: [0.12, 0, 0.14], legA: t => [-0.75 + Math.sin(t * 13) * 0.75], legB: t => [-0.75 - Math.sin(t * 13) * 0.75] }, diable: { root: [0, -0.42, t => 0.35 + Math.sin(t * 9) * 0.3], armA: [0.2, 0, -0.5], armB: [0.2, 0, 0.5], legA: [0.5], legB: t => [-1.75 + Math.sin(t * 34) * 0.55, 0, Math.sin(t * 21) * 0.25] }, concasse: { root: [0, 0, 0], roll: t => t * 12 % ROUND, armA: [-0.4, 0, -0.9], armB: [-0.4, 0, 0.9], legA: [0.5], legB: [-1.5] }, party: { root: [0, 0, t => -t * 15 % ROUND], roll: () => Math.PI, armA: [-3, 0, -0.12], armB: [-3, 0, 0.12], legA: [0, 0, -1.35], legB: [0, 0, 1.35] },
  shambles: { root: [0, -0.05, 0.4], armA: [-1.6, 0, 0.1], armB: [-0.9, 0.3, 0.5], legA: [0.25], legB: [-0.25] }, gamma: { root: [-1, 0.42, 0.3], armA: [-1.75, 0, 0], armB: [0.7, 0, 0.4], legA: [0.8], legB: [-0.8], head: [-0.3] }, takt: { root: [0, -0.1, 0], armA: t => [-2.3 + Math.sin(t * 3) * 0.3, 0, -0.2], armB: [-0.5, 0, 0.6], head: [-0.15] },
  gibson: { root: [-0.8, -0.12, 0.7], armA: [0.3, 0, -0.9], armB: [-1, 0, 0.4], legA: [0.5], legB: [-0.5], grow: { armA: 1.1 } }, repel: { root: [0, -0.1, 0.2], armA: [-1.57, 0, 0], armB: [-1.45, 0, 0.35], legA: [0.35], legB: [-0.35] }, railgun: { root: [-0.6, 0.1, 0.15], armA: [-1.57, 0, 0.1], armB: [-1.5, 0, -0.35], legA: [0.6], legB: [-0.6], grow: { armA: 0.5 } },
  gatling: { root: [-1, 0.16, 0], armA: t => [-1.57 + Math.sin(t * 41) * 0.22, 0, 0.12 + Math.sin(t * 29) * 0.16], armB: t => [-1.57 + Math.cos(t * 37) * 0.22, 0, -0.12 - Math.cos(t * 31) * 0.16], legA: [0.55], legB: [-0.55], far: { armA: t => 2.4 * Math.max(0, Math.sin(t * 27)), armB: t => 2.4 * Math.max(0, -Math.sin(t * 27)) } }, redhawk: { root: [-0.6, 0.2, 0.7], armA: [1.1, 0, -0.35], armB: [-1.2, 0, 0], legA: [0.7], legB: [-0.6] }, elephant: { root: [-0.8, -0.15, 0.6], armA: [-2.7, 0, -0.4], armB: [-0.8, 0, 0.4], legA: [0.5], legB: [-0.5], grow: { armA: 1.7 } },
  bajrang: { root: [0, -0.2, 0.3], armA: [-2.75, 0, -0.2], armB: [-0.6, 0, 0.7], legA: [-0.7], legB: [0.4], grow: { armA: 4 }, head: [0.2] }, lightning: { root: [0, -0.25, 0.4], armA: [-2.9, 0, -0.3], armB: [-1.3, 0, 0.2], legA: [-0.6], legB: [0.4] },
}
STANCE.topple = STANCE.shock
Object.assign(STANCE, { bullthrust: STANCE.onigiri, hurricane: STANCE.tatsumaki, blackslash: STANCE.phoenix, divider: STANCE.phoenix, tornado: STANCE.rain, crescent: STANCE.repel, zephyr: STANCE.onigiri })
/** How somebody stands with a Rasengan in the hand: one hand shapes it over the other, then the arm goes out. */
export const holds = ({ t, secs, gone = 0 }) => { const go = gone ? 1 : clamp01((t - secs) / 0.12); return { palm: clamp01(t * 8) * (1 - go), thrust: go * (1 - back(gone)) } }
/** The sphere has left the hand so long ago: the arm stays in it while it bores, then it comes back. */
export const back = gone => clamp01((gone - 0.32) / 0.18)
/** With these nobody strikes with an arm. */
export const CALM = new Set(['palm', 'cross', 'seal'])
/** What is not seen in a hand: the book floats beside its owner, and whoever has the scroll knows it by heart. */
export const UNSEEN = new Set(['grimoire', 'clonescroll'])
const ROUND = Math.PI * 2, ACTIVE = Object.keys(STANCE), just = (v, t) => typeof v === 'function' ? v(t) : v || 0

const JOINT = { head: [[0, 24, 0], 'head'], spine: [[0, 18, 0]], armL: [[6, 22, 0], 'armB'], armR: [[-6, 22, 0], 'armA'], legL: [[2, 12, 0], 'legB'], legR: [[-2, 12, 0], 'legA'] }
/** The figure of a player: which of the MODELS it is, made when somebody of that name is first seen. */
export function modelOf(name) {
  const look = lookOf(name), key = `@${look.key}`
  if (!MODELS[key]) MODELS[key] = dressed(look)
  return key
}
/** The boxes of a look. */
function dressed(look) {
  const part = (size, at, bone, c, lean3, tiles = look.rough && c !== look.skin ? 'patched' : 'blank') => { const [pivot, role] = JOINT[bone], t = new THREE.Color(c); return { ...box(size, pivot, at.map((v, i) => v - pivot[i]), tiles, role), tint: [t.r, t.g, t.b], lean3 } }, pair = (size, [x, y, z], bone, c) => [part(size, [x, y, z], `${bone}L`, c), part(size, [-x, y, z], `${bone}R`, c)]
  const all = [
    part([8, 8, 8], [0, 28, 0], 'head', look.skin), part([8, 8, 0.1], [0, 28, 4.03], 'head', '#ffffff', undefined, ['none', 'none', 'none', look.face ? `${look.key}Face` : 'eyes']),
    ...look.beard && !look.face ? [part([8.1, 8, 0.1], [0, 28, 4.07], 'head', look.hair, undefined, ['none', 'none', 'none', 'beard'])] : [],
    part([8, 12, 4], [0, 18, 0], 'spine', look.top), ...look.bent ? look.bent.map(p => part(...p)) : [...pair([4, 12, 4], [6, 18, 0], 'arm', look.sleeve), ...pair([4.2, 2.8, 4.2], [6, 13.3, 0], 'arm', look.skin)],
    ...pair([4, 11.8, 4], [2, 6.1, 0], 'leg', look.bare ? look.skin : look.pants), ...pair([4.4, 3, 5.4], [2, 1.5, 0.6], 'leg', look.shoe), ...look.parts.map(p => ({ ...part(...p), extra: p[1][1], kept: p[2] === 'head' && p[1][1] < 29.3 && p[1][2] > 1 && p[3] !== look.hair })),
  ]
  const rgb = c => new THREE.Color(c).toArray(), w = look.wings
  if (w) all.wings = { sheet: rgb(w.sheet), edge: rgb(w.edge), set: w.set, sign: w.sign.map(([size, at, c]) => [size, at, rgb(c)]) }
  return settled(all)
}
for (const n in MODELS) settled(MODELS[n])
MODELS.me = dressed(LAZY)
// what his statue wears that no block is thin enough for: his glasses, and the sign on his jacket. A dot is a block there
MODELS.statue = MODELS.me.filter(p => { const [w, h, d] = p.size, z = p.pivot[2] + p.off[2]; return p.role === 'head' && z > 4.68 && z < 4.8 || p.role === 'head' && w === 0.2 && d === 4.6 || !p.role && w === 0.2 && h === 0.2 }).map(p => p.role ? { ...p, tiles: all('blank') } : { ...p, tiles: all('blank'), off: [p.off[0], p.off[1], p.off[2] + 0.72] })

/** For fragments: how much of the sun reaches a place, 0..1. sky: how open it is, for what lies outside the shadow picture. */
export const shade = /* glsl */ `
  precision highp sampler2DShadow;
  uniform sampler2DShadow uDepth;
  uniform mat4 uShade;
  float sunAt(vec3 p, float sky) {
    if (sky <= 0.02) return 0.0;
    vec3 q = (uShade * vec4(p, 1.0)).xyz; vec2 e = abs(q.xy * 2.0 - 1.0);
    float edge = smoothstep(0.86, 0.98, max(e.x, e.y)), sum = 0.0;
    if (edge < 1.0) { for (int i = -1; i < 2; i++) for (int k = -1; k < 2; k++) sum += textureLod(uDepth, vec3(q.xy + vec2(i, k) * 1.15 / 2048.0, q.z - 0.0004), 0.0); sum /= 9.0; }
    return mix(sum, 1.0, edge) * mix(1.0, smoothstep(0.75, 0.98, sky), edge) * smoothstep(0.02, 0.3, sky);
  }`

/** The gourd: large on the back, or small and without its strap at the left hip. iron: black and silver, for Aayush, whose sand is iron. */
const flask = (small, iron) => MODELS[`gourd${+small}${+iron}`] ??= (small ? MODELS.gourd.slice(0, 6) : MODELS.gourd).map((p, i) => ({ ...p, ...iron && { tint: new THREE.Color(['#29272d', '#343138', '#29272d', '#343138', '#bdb7bd', '#d8d3da', '#1a181d'][i]).toArray() }, ...small && { size: p.size.map(v => v * 0.4), off: [4.5 + (p.off[0] - 0.6) * 0.4, p.off[1] * 0.4 - 8.4, 2.5 + (p.off[2] + 6.2) * 0.4] } }))
const age_ = o => o.age || 0
export function createBodies(make) {
  const g = new THREE.BoxGeometry(1, 1, 1), tiles = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4), light = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4)
  g.setAttribute('aTiles', tiles)
  g.setAttribute('aLight', light)
  const shape = /* glsl */ `
    attribute vec4 aTiles, aLight;   // aTiles: top, side, bottom, front; top below zero: every side shows its whole tile
    varying vec3 vUv; centroid varying vec3 vAt, vIn, vWay; centroid varying vec4 vL; varying float vSlab;
    void main() {
      bool whole = aTiles.x < 0.0;
      vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), n = abs(normal);
      float tile = whole && aTiles.z < 0.0 ? aTiles.w : normal.y > 0.5 ? (whole ? -aTiles.x - 1.0 : aTiles.x) : normal.y < -0.5 ? abs(aTiles.z) : normal.z > 0.5 ? aTiles.w : normal.z < -0.5 && whole ? aTiles.w : aTiles.y;
      if (aTiles.z < 0.0) size /= ${HAND.toFixed(2)};
      vec2 cloth = n.x > 0.5 ? size.zy : n.y > 0.5 ? size.xz : size.xy;
      vUv = vec3(whole || normal.z > 0.5 && aTiles.w != aTiles.y ? uv : uv * cloth, tile);
      vec4 at = instanceMatrix * vec4(position, 1.0);
      vAt = at.xyz;
      vSlab = whole && aTiles.z < 0.0 ? 1.0 : 0.0; vIn = position + 0.5; vWay = vec3(0.0);
      if (vSlab > 0.5) { mat4 back = inverse(modelViewMatrix * instanceMatrix); vWay = isOrthographic ? -(back * vec4(0.0, 0.0, 1.0, 0.0)).xyz : position - back[3].xyz; }
      vec3 face = normalize(mat3(instanceMatrix) * normal / (size * size));
      vL = vec4(aLight.rgb * (0.72 + 0.28 * face.y + 0.1 * abs(face.x)), aLight.a);
      gl_Position = hidden(vAt) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * at;
    }`
  const mesh = new THREE.InstancedMesh(g, make(shape, common => /* glsl */ `
    ${common}
    ${shade}
    uniform sampler2DArray uTiles;
    varying vec3 vUv; centroid varying vec3 vAt, vIn, vWay; centroid varying vec4 vL; varying float vSlab;
    /** A flat thing is a slab cut out along its picture: we follow the eye through it to the first pixel that is there. */
    vec4 cut() {
      vec3 d = normalize(vWay), p = vIn + d * 1e-4;
      vec2 at = p.xy * 16.0, way = d.xy * 16.0, cell = floor(at), go = sign(way), per = 1.0 / max(abs(way), 1e-6), next = (go * (cell - at) + go * 0.5 + 0.5) * per;
      float out_ = (d.z > 0.0 ? 1.0 - p.z : p.z) / max(abs(d.z), 1e-6), shade = vIn.z < 1e-4 || vIn.z > 1.0 - 1e-4 ? 1.0 : vIn.y > 1.0 - 1e-4 ? 1.08 : 0.7;
      for (int i = 0; i < 34; i++) {
        if (min(cell.x, cell.y) < 0.0 || max(cell.x, cell.y) > 15.0) break;
        vec4 c = texelFetch(uTiles, ivec3(cell, int(vUv.z + 0.5)), 0);
        if (c.a >= 0.5) return vec4(c.rgb * shade, 1.0);
        bool side = next.x < next.y;
        if (min(next.x, next.y) > out_) break;
        if (side) { cell.x += go.x; next.x += per.x; shade = 0.7; } else { cell.y += go.y; next.y += per.y; shade = go.y < 0.0 ? 1.08 : 0.6; }
      }
      return vec4(0.0);
    }
    void main() {
      vec4 c = vSlab > 0.5 ? cut() : texture(uTiles, vUv);
      if (c.a < 0.5) discard;
      float sun = uFine > 0.5 ? 1.0 + (sunAt(vAt + uRay * 0.2, 1.0) - 0.6) * 0.75 * min(uBeam.g, 1.0) : 1.0;
      float charm = step(2.0, vL.a), flash = vL.a - 4.0 * charm;   // 4 more: enchanted, a sheen runs over it
      vec3 lit = mix(c.rgb * vL.rgb * sun, flash < 0.0 ? vec3(0.9, 0.05, 0.03) : vec3(1.0), abs(flash));   // red: hurt, white: about to burst
      if (charm > 0.5) { vec2 g = vSlab > 0.5 ? vIn.xy : vUv.xy; g = floor(g * 16.0) / 16.0; float run = pow(0.5 + 0.5 * sin((g.x + g.y * 0.6) * 7.0 - uTime * 1.3), 14.0) + 0.6 * pow(0.5 + 0.5 * sin((g.x * 0.5 - g.y) * 9.0 + uTime * 0.9), 18.0);
        lit += vec3(0.5, 0.25, 0.85) * (0.03 + 0.42 * run) * (0.3 + 0.7 * dot(c.rgb, vec3(0.33))) * clamp(dot(vL.rgb, vec3(0.33)), 0.35, 1.0); }   // thin bands on the pixels of the thing: what it is made of stays to be seen
      gl_FragColor = vec4(far(lit, vAt), 1.0);
    }`), MOST)
  mesh.frustumCulled = false
  mesh.userData.shadow = make(shape, 'precision highp sampler2DArray; uniform sampler2DArray uTiles; varying vec3 vUv; void main() { if (texture(uTiles, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }')
  mesh.count = 0
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), root = new THREE.Matrix4(), joint = new THREE.Matrix4(), hand = new THREE.Matrix4()
  let n = 0, caught = null, limb = ''   // caught: boxes go into this list instead of the picture; limb: what carries them
  const dyed = [0, 0, 0], dye = ([r, g, b], t) => { dyed[0] = r * t[0]; dyed[1] = g * t[1]; dyed[2] = b * t[2]; return dyed }
  const place = (out, base, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
    if (rx || ry || rz) return turned(out, base, x, y, z, rx, ry, rz, sx, sy, sz)
    const a = base.elements, o = out.elements   // most boxes do not turn: a quarter of the work
    const i = a[0] * x + a[4] * y + a[8] * z + a[12], j = a[1] * x + a[5] * y + a[9] * z + a[13], k = a[2] * x + a[6] * y + a[10] * z + a[14]
    o[0] = a[0] * sx; o[1] = a[1] * sx; o[2] = a[2] * sx; o[4] = a[4] * sy; o[5] = a[5] * sy; o[6] = a[6] * sy; o[8] = a[8] * sz; o[9] = a[9] * sz; o[10] = a[10] * sz; o[12] = i; o[13] = j; o[14] = k; o[3] = o[7] = o[11] = 0; o[15] = 1
    return out
  }
  const turned = (out, base, x, y, z, rx, ry, rz, sx, sy, sz) => out.multiplyMatrices(base, T.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)))
  /** What hangs on the back, or nothing; and how far folded wings stand off it: walking lifts them, so that arms and legs have room to swing. */
  const backOf = o => !o.worn ? null : o.worn[4]?.id === 'stormwings' ? 'storm' : o.worn[1]?.id === 'elytra' ? 'elytra' : /^storm/.test(o.worn[1]?.id) ? 'storm' : o.fly ? 'elytra' : null, lift = o => 0.12 + Math.min(1, o.stride || 0) * 0.32
  const WM = new THREE.Matrix4(), WH = new THREE.Matrix4()
  /** Wings of feathers on a back: spread in the air, else folded: the elytra to a cape of overlapping rows, the storm's to two wings that stand out behind the arms, longest at their outer edge. Those have bones of gold and lightning in them. */
  function feathers(kind, joint, look, o, age, low, sign, set = 'Own') {
    const { rows, bone, glows, spark, veins, tip, matt, flows } = FEATHERS[sign ? kind + set : kind], flash = o.flash || 0, lit = glows ? look.map(v => Math.max(v, 0.62)) : look, skin = all(matt ? 'blank' : 'elytraSkin'), run = (c, k) => { if (!flows) return c; const b = 0.3 + Math.max(0, Math.sin(age * 3.4 - k * 0.75)) ** 3 * 1.5; return c.map(v => v * b) }, plain = all('blank')
    const plate = (x, y, z, turn, w, h, d, c, tiles = skin, light = lit) => add(place(WM, WH, x, y, z, 0, 0, turn, w, h, d), tiles, dye(light, c), flash)
    const badge = (y, z, tilt) => { place(WH, joint, 0, y - low, z - low / 2, tilt); const beat = 1.15 + Math.sin(age * 3) * 0.35; for (const [size, [x, y], c] of sign) add(place(WM, WH, x, y, 0, 0, 0, 0, ...size), plain, glows && (flows || c[1] > 0.9 && c[0] < 0.5) ? dye([beat, beat, beat], c) : dye(look, c), flash) }
    if (!o.fly && !glows) {   // rows like shingles, each a little further out than the one below it
      place(WH, joint, 0, 6 - low, -2.8 - low / 2, lift(o) + Math.sin(age * 1.4) * 0.012)
      for (let j = 0; j < 6; j++) { const y = -j * 3.1, half = [4.6, 5.3, 5.8, 5.9, 5.4, 4.2][j], n = 5; for (let k = 0; k < n; k++) { const x = (k - 2) * half * 0.4, down = k % 2 ? 0.55 : 0, side = Math.abs(k - 2) * (j > 3 ? -0.7 : -0.25); plate(x, y - 2.3 - down - side, -(5 - j) * 0.16 - (k % 2) * 0.1, x * -0.012, half * 0.42, 4.6, 0.7, rows[(j + k) % 2 + (j < 2 ? 0 : 1)])
        if (tip && k % 4 === 0) plate(x + Math.sign(x) * half * 0.24, y - 2.3 - side, -(5 - j) * 0.16, x * -0.012, 0.8, 4.4, 1, tip, plain, look)   // the edge all round
        if (tip && j === 5) plate(x, y - 4.9 - down - side, 0, 0, half * 0.44, 0.8, 1, tip, plain, look) } }
      if (sign) badge(6, -3.6, lift(o))
      return
    }
    if (!o.fly) {
      const bolt = (list, z, w, c) => { for (let k = 1; k < list.length; k++) { const [x, y] = list[k - 1], [X, Y] = list[k]; plate((x + X) / 2, (y + Y) / 2, z, Math.atan2(X - x, y - Y), w, Math.hypot(X - x, Y - y) + w * 0.5, 0.6, c, plain, GLOW) } }
      const breath = Math.sin(age * 1.4) * 0.02
      for (const s of [-1, 1]) {
        place(WH, joint, 0, 5.4 - low, -3.1 - low / 2, lift(o), -s * 0.1, s * breath)
        for (let row = 0; row < 3; row++) for (let k = 0; k < 7 - row; k++) {
          const t = (k + row * 0.5) / 6, x = s * (0.7 + t * 6.2), a = s * (0.04 + t * 0.34), long = (8.5 + t * 8.5) * [1, 0.68, 0.36][row], y = 0.3 - t * 0.7, z = -row * 0.4 - (k % 2) * 0.13
          plate(x + Math.sin(a) * long / 2, y - Math.cos(a) * long / 2, z, a, 2.1, long, 0.4, rows[row].map(v => v * (k % 2 ? 0.88 : 1)))
          if (!row) plate(x + Math.sin(a) * (long + 0.7), y - Math.cos(a) * (long + 0.7), z, a, 1.2, 1.7, 0.36, tip ? run(tip, k) : rows[2], tip ? plain : skin, tip ? GLOW : lit)
          if (veins && !row && k % 2 === 0) plate(x + Math.sin(a) * long * 0.55, y - Math.cos(a) * long * 0.55, -0.12, a, 0.36, long * 0.85, 0.5, run(veins, k), plain, GLOW)
        }
        plate(s * 3.9, 0.1, -0.65, -s * 0.11, 8, 1.2, 1.9, bone, plain, GLOW); plate(s * 8.1, -1.5, -0.65, s * 0.38, 1.1, 3.4, 1.7, bone, plain, GLOW)   // the bone, bent down at its end
        const roll = Math.abs(Math.sin(Math.floor(age * 11 + s * 3) * 12.9898) * 43758.5453) % 1; if (roll > 0.75) bolt([[s * 4, -1.5], [s * 5.6, -4.5], [s * 4.8, -6.5], [s * 7, -11]], -1.35, 0.4, spark)
      }
      if (sign) { badge(7.2 - (lift(o) - 0.12) * 1.5, -4.4 - (lift(o) - 0.12) * -1.8, lift(o)); return }
      place(WH, joint, 0, 5.4 - low, -4.5 - low / 2, lift(o)); bolt([[0.9, 0.3], [-1.3, -4.4], [1.3, -4.8], [-0.5, -10.5]], 0, 1.3, bone)
      return
    }
    const f = o.wing || hover(age), n = 8, far = 4 + 6 * f.in, rise = 3.4, shiver = 0.02 + f.rush * 0.07
    for (const s of [-1, 1]) {
      const back = Math.min(1.1, f.sweep + Math.max(0, s * f.lean) * 0.28), up = beatOf(f) * 0.62 + s * f.twist * 0.5 + 0.1 - f.sweep * 0.12; place(WH, joint, s * 0.7, 4.6 - low, -4.4 - low / 2, -0.62 + beatOf(f, 0.6) * 0.16, s * up, -s * back * 0.85)   // the wing on the inside of a turn is drawn in
      const at = t => [s * t * far, Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) * rise], lean = t => s * (0.42 + t * 0.88) * (1 - back * 0.5), bow = t => -(beatOf(f, t) * 4.2 - f.rush * 1.6) * t * t   // the tips bend after the rest
      for (let row = 0; row < 3; row++) for (let k = 0; k < n - row; k++) {   // long ones, then two shorter rows over them
        const t = (k + row * 0.5) / (n - 1), [x, y] = at(t), a = lean(t) + Math.sin(age * 27 + k * 2.1 + s) * shiver * t, long = (9 + Math.sin(t * 2.4) * 5.5) * [1, 0.68, 0.38][row], wide = [2.7, 2.6, 2.5][row], z = bow(t) - row * 0.42 - (k % 2) * 0.14
        plate(x + Math.sin(a) * long / 2, y - Math.cos(a) * long / 2, z, a, wide, long, 0.4, rows[row])
        if (!row) plate(x + Math.sin(a) * (long + 0.5), y - Math.cos(a) * (long + 0.5), z, a, wide * 0.6, 1.4, 0.36, tip ? run(tip, k) : rows[glows ? 2 : 1], tip ? plain : skin, tip && glows ? GLOW : lit)   // its tip
        if (veins && !row && k % 2) plate(x + Math.sin(a) * long * 0.55, y - Math.cos(a) * long * 0.55, z - 0.14, a, 0.4, long * 0.85, 0.56, run(veins, k), plain, GLOW)
      }
      for (let k = 0; k < 4; k++) { const [x, y] = at(k / 4), [X, Y] = at((k + 1) / 4), a = Math.atan2(Y - y, X - x); plate((x + X) / 2, (y + Y) / 2, bow((k + 0.5) / 4) - 0.6, a, Math.hypot(X - x, Y - y) + 0.5, 1.2, 2.1, bone, plain, glows ? GLOW : look) }
      if (!glows) continue
      const beat = Math.floor(age * 11 + s * 3), roll = Math.abs(Math.sin(beat * 12.9898) * 43758.5453) % 1; if (roll > 0.45) {   // now and then a spark runs down a feather
        const t = 0.2 + (roll * 7 % 1) * 0.75, [x, y] = at(t), a = lean(t); for (let k = 0; k < 4; k++) { const d = 1.5 + k * 2.4, off = (k % 2 ? 0.7 : -0.7); plate(x + Math.sin(a) * d + off * 0.3, y - Math.cos(a) * d, bow(t) - 0.55, a + (k % 2 ? 0.55 : -0.55), 0.45, 2.9, 2, spark, plain, GLOW) }
      }
    }
    if (sign) badge(8, -5.4, -0.3)
    else if (glows) { place(WH, joint, 0, 5.6 - low, -5 - low / 2, -0.3); for (const [x, y, a, h] of [[0.5, -1.6, -0.3, 4], [-0.1, -3.9, 1.15, 2.4], [-0.3, -6.3, -0.3, 4.4]]) plate(x, y, 0, a, 1, h, 0.7, bone, plain, GLOW) }   // the lightning they hang on
  }
  const add = (m, [top, side, bottom, front], [r, gr, b], flash = 0, whole = false) => {
    if (caught) { caught.push({ m: m.clone(), tiles: [whole ? -top - 1 : top, side, bottom, front], light: [r, gr, b], role: limb }); return }
    if (n >= MOST) return
    mesh.setMatrixAt(n, m)
    tiles.setXYZW(n, whole ? -top - 1 : top, side, bottom, front)
    light.setXYZW(n++, r, gr, b, flash)
  }
  /** The curse mark on one joint; what is worn there lies under it. In the end two hands stand out of the back. */
  function inked(curse, part, joint, look, o, k) {
    const age = o.age || 0, slot = /arm|body/.test(part) ? 1 : /leg/.test(part) ? 2 : -1, out = o.worn[slot] && !WINGED.has(o.worn[slot].id) ? 1.2 : 0
    for (const [from, [w, h, d], [x, y, z], eye] of INK[part] || []) { if (from > curse) continue; const beat = 0.5 + 0.5 * Math.sin(age * 3 + y), glow = curse > 1 && from === curse; add(place(M, joint, (x + (w < 0.4 ? Math.sign(x) * out : 0)) * k, y * k, (z + (d < 0.5 ? out : 0)) * k, 0, 0, 0, w * k, h * k, d * k), all('blank'), eye ? dye(GLOW, [1.3, 0.85, 0.1]) : glow ? dye([1, 1, 1], [0.12 + beat * 0.4, 0.02 + beat * 0.05, 0.2 + beat * 0.65]) : dye(look, [0.08, 0.02, 0.12]), o.flash || 0) }
    if (part !== 'body' || curse < 3 || o.fly || o.flat) return
    limb = 'back'; const plain = all('blank'), skin = [0.2, 0.15, 0.27], web = [0.1, 0.05, 0.16]
    for (const s of [-1, 1]) {
      place(WH, joint, s * 1.6, 3.4, -2.7, 0, s * (0.5 + Math.sin(age * 1.5) * 0.09 + Math.min(1, o.stride || 0) * 0.3), s * 0.12)
      add(place(WM, WH, s * 2, 0.6, 0, 0, 0, s * 0.3, 4.6, 2.2, 1.6), plain, dye(look, skin), o.flash || 0); add(place(WM, WH, s * 5.4, 1.8, 0, 0, 0, s * 0.3, 4.6, 6, 1.5), plain, dye(look, skin), o.flash || 0)
      FINGERS.forEach(([a, long], i) => {
        const bone = (at, l, w, d, c, turn = a) => add(place(WM, WH, s * (5.4 + Math.cos(turn) * at), 1.8 + Math.sin(turn) * at, 0, 0, 0, s * turn, l, w, d), plain, dye(look, c), o.flash || 0)
        bone(2 + long / 2, long, 2, 1.7, skin); bone(2.8 + long, 2.6, 1, 1, [0.5, 0.42, 0.6]); const next = FINGERS[i + 1]; if (next) { const l = Math.min(long, next[1]) * 0.8; bone(2 + l / 4, l / 2, 3.4, 0.5, web, (a + next[0]) / 2); bone(2 + l * 0.72, l * 0.5, 5.2, 0.5, web, (a + next[0]) / 2) }
      })
    }
  }
  const bodies = {
    mesh, place,
    begin() { n = 0 },
    end() { mesh.count = n; for (const a of [mesh.instanceMatrix, tiles, light]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true } },
    /** A thing, one block big under the matrix. Flat ones are as thick as one of their pixels. */
    thing(m, id, look, art, up) {   // art: another picture of it, as a bow that is drawn; up: enchanted
      const it = ITEMS[id]
      if (it.art || !it.block) add(place(M, m, 0, 0, 0, 0, 0, 0, 1, 1, PX), [ART.none, ART.none, -1, ART[art || (it.art ?? id)]], look, up ? 4 : 0, true)
      else if (BLOCKS[it.block].boxes) for (const [a, b, c, d, e, f, own] of BLOCKS[it.block].show || BLOCKS[it.block].boxes) { const t = own ? Array(6).fill(TILE[own]) : TILES[it.block]; add(place(M, m, (a + d) / 32 - 0.5, (b + e) / 32 - 0.5, (c + f) / 32 - 0.5, 0, 0, 0, (d - a) / 16, (e - b) / 16, (f - c) / 16), [t[2], t[0], t[3], t[4]], look, 0, true) }
      else { const t = TILES[it.block]; add(m, [t[2], t[0], t[3], t[4]], look, 0, true) }
    },
    sheet(m, art, look) { add(m, [ART.none, ART.none, ART.none, ART[art]], look, 0, true) },
    cube(m, art, look, flash = 0) { add(m, all(art), look, flash) },
    /** A piece of our own arm. */
    own(m, art, look, color) { const t = ART[color ? 'blank' : art]; add(m, [t, t, -t, t], color ? dye(look, TINT.set(color).toArray()) : look) },
    /** The same figure as a list of boxes, in sixteenths, standing straight: see suit.js. */
    capture(name, o) { caught = []; bodies.figure(name, { x: 0, y: 0, z: 0 }, [1, 1, 1], { ...o, size: 16, yaw: -Math.PI, rest: true }); const list = caught; caught = null; return list },
    /** A creature. o: { yaw, head: [yaw, pitch], walk (phase), stride (0..1), swing (0..1 of a blow), arms ('out' | 'aim'), size, big: head size, tilt, flash, crouch, flat, flap, hold, off, worn } */
    least: 0,   // how dark somebody may be at most: in a film one sees the faces, in a cave too
    figure(name, pos, look, o = {}) {
      const { least } = this; if (least && look[0] > look[1] * 2.5) look = [1, 1, 1]; if (least && look[0] < least) { const more = least / Math.max(0.05, look[0]); look = look.map(v => Math.min(1, v * more)) }
      if (name.startsWith('who:')) name = modelOf(name.slice(4))   // a shadow clone looks like its owner
      const curse = o.worn?.curse || 0, flesh = PALE[curse] ? look.map((v, i) => v * PALE[curse][i]) : look, claws = curse > 2 && !o.fly && !o.flat
      if (o.worn?.some(w => w?.id === 'cursemark')) o = { ...o, worn: o.worn.map(w => w?.id === 'cursemark' ? null : w) }   // it lies on the skin, not over it
      if (UNSEEN.has(o.hold) || UNSEEN.has(o.off)) o = { ...o, hold: UNSEEN.has(o.hold) ? null : o.hold, off: UNSEEN.has(o.off) ? null : o.off }
      const size = (o.size ?? 1) * PX, s = Math.cos(o.walk || 0) * (o.stride || 0) * 1.4, p1 = o.swing ? 1 - o.swing : 0, hit = o.swing ? 1 - (1 - p1) ** 4 : 0, twist = o.swing ? Math.sin(Math.sqrt(p1) * Math.PI * 2) * 0.2 : 0, age = o.age || 0
      root.compose(P.set(pos.x, pos.y, pos.z), Q.setFromEuler(E.set(0, (o.yaw || 0) + Math.PI, o.tilt || 0, 'YXZ')), S.setScalar(size))
      const long = o.kind?.beast || o.kind?.drake, w = o.mix || NONE, on = long ? [] : ACTIVE.filter(a => w[a] > 0.01), much = Math.max(1, on.reduce((n, a) => n + w[a], 0)); let lean = 0   // much: one stance goes while the next one comes, and both together must not bend them twice as far
      if (o.kind?.wings && !long && w.air > 0.01 && o.run) { const calm = w.air * (1 - Math.min(1, much === 1 ? on.reduce((n, a) => n + w[a], 0) : 1) * 0.6); place(root, root.clone(), 0, 18 + Math.sin(age * 5.4) * 0.8 * w.air, 0, Math.max(-0.35, Math.min(1.05, o.run[0] * 0.085)) * calm, 0, Math.max(-0.4, Math.min(0.4, -o.run[1] * 0.06)) * calm); place(root, root.clone(), 0, -18, 0) }   // a man with wings lies down on the air the faster he goes, and tips to the side he drifts to
      if (long && o.mix) {   // the whole body goes along: up and down with each beat, into a turn, back before a leap
        const air = w.air || 0, t = age_(o), low = Math.max(w.leap || 0, w.charge || 0) * 1.5 + (w.dazed || 0) * 3 + (w.sleep || 0) * (o.kind.wings ? 8.5 : 0), pace = (o.stride || 0) * (1 - air)
        place(root, root.clone(), 0, -low + air * Math.cos(t * 5.4) * 1.3 + Math.abs(Math.sin((o.walk || 0) * 0.62)) * pace * 0.9, 0, air * clamp01((o.climb || 0) / 7) * -0.4 + air * clamp01((o.climb || 0) / -9) * 0.55 - (w.guard || 0) * 0.14 - (w.breath || 0) * 0.1 + (w.stream || 0) * 0.05 + (w.land || 0) * 0.12, (w.tail || 0) * Math.sin(t * 9) * 0.35, (o.bank || 0) * air + Math.sin((o.walk || 0) * 0.62) * pace * 0.035)
      }
      for (const a of on) { const [up, tip, turned] = STANCE[a].root, k = w[a] / much, over = STANCE[a].roll; lean += tip * k * (1 - (o.kind?.wings ? w.air || 0 : 0)); place(root, root.clone(), 0, up * k, 0, tip * k, a === 'tail' ? age * 12 * k : just(turned, age) * k); if (over) { place(root, root.clone(), 0, 16, 0, over(age) * k); place(root, root.clone(), 0, -16, 0) } }
      const crawl = o.swim === 'crawl' && o.flat, tread = o.swim === 'tread', stroke = (o.walk || 0) * 0.55
      if (crawl) { place(root, root.clone(), 0, 3, 0, Math.PI / 2 - (o.dive || 0)); place(root, root.clone(), 0, -14, 0, 0, Math.sin(stroke) * 0.3) }   // turning about the middle, rolling with each stroke
      else if (o.fly && !o.rest) { const f = o.wing, k = f ? f.in : 1; place(root, root.clone(), 0, 14 - 11 * k + (f ? beatOf(f, 0.5) * -1.6 : 0), 0, (Math.PI / 2 - (f?.dive ?? o.dive ?? 0)) * k); place(root, root.clone(), 0, -14, 0, 0, -(o.roll || 0) - (f ? f.bank * k : 0)) }   // it lies down on the air, and each beat lifts it a little
      else if (o.flat) place(root, root.clone(), 0, 3, -14, Math.PI / 2)   // lying: crawling
      if (o.lie) place(root, root.clone(), 0, 3, 16, -Math.PI / 2)   // on the back, in bed
      if (o.squash) root.scale(S.set(1 / Math.sqrt(o.squash), o.squash, 1 / Math.sqrt(o.squash)))
      const nod = o.head?.[1] || 0, blow = o.swing ? Math.sin(hit * Math.PI) * 1.2 + Math.sin(p1 * Math.PI) * (0.7 - nod) * 0.75 : 0, sway = Math.cos(age * 1.8) * 0.05 + 0.05, breath = Math.sin(age * 1.34) * 0.05
      for (const p of o.book || o.gourd ? [...MODELS[name], ...(o.book ? MODELS[o.book] : []), ...(o.gourd ? flask(o.gourd === 'hip', name === `@${AAYUSH.key}`) : [])] : MODELS[name]) {
        let rx = 0, ry = 0, rz = 0, up = 0, fwd = 0, k = 1
        const r = p.role
        if (o.worn?.[0] && r === 'head' && p.size[0] !== 8 && p.size[2] > 0.2 && !p.kept) continue   // hair does not fit under a helmet; a beard and glasses do
        if (o.worn && p.extra && (o.worn[1] && !WINGED.has(o.worn[1].id) && /arm/.test(r) && p.extra > 17 || o.worn[2] && /leg/.test(r) && p.extra > 4 || o.worn[3] && /leg/.test(r) && p.extra <= 4)) continue   // wide clothes would come through the plates
        if (o.worn?.[1] && !r && !p.pack && p.size[1] !== 12 && name !== 'copper' && (!WINGED.has(o.worn[1].id) || p.pivot[2] + p.off[2] < -2.4)) continue   // nor a bag under wings, or anything on a shirt under a breastplate
        if (o.worn?.[4]?.id === 'stormwings' && !r && !p.pack && p.size[1] !== 12 && p.pivot[2] + p.off[2] < -2.4) continue
        if (r === 'head') { ry = o.flat || o.fly ? 0 : (o.head?.[0] || 0); rx = o.flat || o.fly ? -1.2 : (o.head?.[1] || 0); k = o.big || 1 }
        else if (r === 'legA') rx = s; else if (r === 'legB') rx = -s
        else if (r === 'armA') { rx = (o.arms ? (o.arms === 'up' ? -2.7 : -1.5) + (o.arms === 'aim' ? nod : 0) : o.up ? -1.5 : -s * 0.714 * (o.hold ? 0.5 : 1) - (o.hold ? 0.314 : 0)) - blow + breath; ry = o.arms === 'aim' ? 0.1 + (o.head?.[0] || 0) : twist * 2; rz = -sway + Math.sin(p1 * Math.PI) * 0.4 * !!o.swing }
        else if (r === 'armB') { rx = o.arms ? (o.arms === 'up' ? -2.7 : -1.5) + (o.arms === 'aim' ? nod : 0) : o.guard ? -0.95 : o.up ? -1.5 : s * 0.714 * (o.off ? 0.5 : 1) - (o.off ? 0.314 : 0) - breath - (o.both ? blow : 0); ry = o.arms === 'aim' ? -0.5 + (o.head?.[0] || 0) : o.guard ? -0.5 : twist; rz = sway }
        else if (!r) ry = twist
        else if (r === 'webA' || r === 'webB') { rz = p.lean; ry = p.fan + (r === 'webA' ? s : -s) * 0.45 }
        else if (r === 'tail') ry = Math.sin((o.walk || 0) * 1.3) * 0.5
        else if (r === 'lid' || r === 'lid2') { up = (o.open ? 5 : 0.4 + Math.sin(age * 1.1) * 0.4) * (r === 'lid' ? 1 : 0.5); ry = o.open && r === 'lid' ? age * 1.2 : 0 }
        else if (r === 'wingA') rz = -(o.flap || 0); else if (r === 'wingB') rz = o.flap || 0
        if (crawl) {   // the front crawl: an arm pulls down through the water and comes back over it, the legs flutter
          const a = stroke + (r === 'armB' ? Math.PI : 0)
          if (r === 'armA' || r === 'armB') { rx = a - 0.5 * Math.sin(a); ry = 0; rz = (r === 'armA' ? -1 : 1) * (0.12 + 0.18 * Math.max(0, Math.sin(a))) }
          else if (r === 'legA' || r === 'legB') rx = Math.sin(stroke * 3 + (r === 'legA' ? 0 : Math.PI)) * 0.38
        } else if (tread && r !== 'head') {   // upright in the water: hands and feet keep us there
          const b = Math.sin(age * 2.6), side = r === 'armA' || r === 'legA' ? -1 : 1
          if (/arm/.test(r)) { rx = -0.45 + b * 0.2; rz = side * (0.75 + 0.3 * Math.cos(age * 2.6)) } else if (/leg/.test(r)) { rx = Math.sin(age * 3.2) * side * 0.42 - 0.1; rz = side * 0.08 }
        }
        if (o.sit && r) { if (/leg/.test(r)) { rx = -1.4; rz = r === 'legA' ? -0.16 : 0.16 } else if (/arm/.test(r)) rx = -0.95 + Math.sin((o.walk || 0) + (r === 'armA' ? 0 : 0.5)) * 0.4 * (o.stride || 0) }
        if (o.crouch) { if (r === 'head') { up = -4.2; fwd = 1 } else if (!r) { rx += 0.45; up = -2.6; fwd = -0.6 } else if (/arm/.test(r)) { up = -3.2; rx += 0.35 } else if (/leg/.test(r)) { fwd = -3.6 } }
        if (r && w.air && !long && o.kind?.wings) { if (r === 'legA' || r === 'legB') rx = lerp(rx, 0.32 + Math.sin(age * 2.3 + (r === 'legA' ? 0 : 1.4)) * 0.12, w.air); else if ((r === 'armA' || r === 'armB') && !o.swing) rx = lerp(rx, 0.25, w.air * 0.7) }   // hanging in the air the legs trail
        for (const a of on) { const to = just(STANCE[a][r], age); if (to) { const k = w[a] * (/arm/.test(r) && o.swing > 0.3 ? 0.25 : 1); rx = lerp(rx, just(to[0], age), k); ry = r === 'head' ? ry : lerp(ry, just(to[1], age), k); rz = lerp(rz, to[2] || 0, k) } }
        if (name === 'gaara' && !o.swing && (r === 'armA' || r === 'armB')) { const k = Math.max(0, 1 - on.reduce((n, a) => n + w[a], 0)); rx = lerp(rx, r === 'armA' ? -0.95 : -1.1, k); rz = lerp(rz, r === 'armA' ? 1 : -1, k) }   // he never lifts a hand
        if (lean && (r === 'legA' || r === 'legB')) rx -= lean   // the feet stay below
        if (p.kick && o.swing) rx = -Math.sin(p1 * Math.PI) * 1.9
        if (!o.fly && !o.flat && /arm/.test(r) && backOf(o)) rx = Math.min(rx, lift(o) + 0.06 + (o.crouch ? 0.45 : 0))
        if (!o.fly && !o.flat && !o.sit && /leg/.test(r) && backOf(o) === 'elytra') rx = Math.min(rx, lift(o) + 0.12)   // the cape reaches down to the heels
        if (o.fly && o.wing && !o.rest) {   // the head looks into the turn, the arms lie back in the wind, the legs trail and swing after it
          const f = o.wing, k = f.in, s = /A$/.test(r) ? -1 : 1, shake = Math.sin(age * 19 + s) * f.rush * 0.05
          if (r === 'head') { rx *= k; ry = f.lean * 0.4 * k }
          else if (/^arm/.test(r) && !o.swing && !on.length) { rx = lerp(rx, 0.18 + beatOf(f, 0.4) * 0.12 + shake, k); rz = lerp(rz, s * (0.34 - f.sweep * 0.24 + Math.max(0, -s * f.lean) * 0.35), k) }
          else if (/^leg/.test(r)) { rx = lerp(rx, 0.1 - beatOf(f, 1.6) * 0.22 + s * Math.sin(age * 2.1) * 0.07 + shake, k); rz = lerp(rz, (f.late - f.lean) * 0.5 + s * 0.05, k) }
        }
        if (o.rest) rx = ry = rz = up = fwd = 0
        limb = r || ''
        if (p.ring) { const [far, y, from, turns, pace, later, i] = p.ring, a = from + i * Math.PI / 2 + age * turns; place(joint, root, Math.cos(a) * far, y + Math.cos(age * pace + i * later), Math.sin(a) * far, 0, -a) }
        else if (p.book !== undefined) {   // an open book that hovers beside them, nods and turns a leaf now and then. Faster while its owner strikes
          const near = o.arms || o.swing ? 1 : 0, ours = !!o.book || name === 'grimoire', leaf = Math.max(0, Math.sin(age * (near ? 6 : 0.9))) ** 3
          if (o.eyes) { const dy = 0.5 + Math.sin(age * 1.7) * 0.5 + blow * 2, c = Math.cos(o.eyes.pitch), s = Math.sin(o.eyes.pitch); place(hand, root, 1.7 + 18.6 * Math.max(0.9, o.eyes.wide) + Math.sin(age * 0.8) * 0.4, o.eyes.y * 16 + dy * c + 25 * s, 25 * c - dy * s, 0.35 - o.eyes.pitch + Math.sin(age * 1.1) * 0.06 - blow * 0.3, 0.6 + Math.sin(age * 0.6) * 0.08, Math.sin(age * 1.3) * 0.06) }   // before our own eyes: at the left edge of the view and above the shield, wherever we look
          else if (ours) place(hand, root, 18.3 + Math.sin(age * 0.8) * 0.6, 18 + Math.sin(age * 1.7) * 0.9 + blow * 2, 9.8 + Math.cos(age * 0.8) * 0.5, 0.95 + Math.sin(age * 1.1) * 0.06 - blow * 0.3, 0.6 + Math.sin(age * 0.6) * 0.08, Math.sin(age * 1.3) * 0.06)   // beside its owner and a little ahead, open towards them
          else place(hand, root, 13 + Math.sin(age * 0.8) * 1.2, 23 + Math.sin(age * 1.7) * 1.3, 10 + Math.cos(age * 0.8), 0.25 + Math.sin(age * 1.1) * 0.08, 2.5 + Math.sin(age * 0.6) * 0.2, Math.sin(age * 1.3) * 0.08); hand.scale(S.set(0.9, 0.9, 0.9))
          place(joint, hand, 0, 0, 0, 0, p.book === 'leaf' ? 0.35 + leaf * 2.4 : p.book * (0.38 + Math.sin(age * 1.7) * 0.06), 0)
        }
        else if (p.chain) { joint.copy(root); for (let j = 0; j < p.chain.length; j++) { const [x, y, z, curl = 0] = p.chain[j], [a, b, c] = bend(r, j, o, p); place(joint, hand.copy(joint), x, y, z, a + curl, b, c) } if (r === 'jaw' && o.self) (o.self.mouth ??= new THREE.Vector3()).set(0, -0.5, 9).applyMatrix4(joint) }
        else place(joint, root, p.pivot[0], p.pivot[1] + up, p.pivot[2] + fwd, rx, ry, rz)
        let grown = 1, far = 1; for (const a of on) { const { grow, far: out } = STANCE[a]; if (grow?.[r]) grown += grow[r] * w[a] / much; if (out?.[r]) far += out[r](age) * w[a] / much }
        if (grown > 1.01) place(joint, hand.copy(joint), 0, 0, 0, 0, 0, 0, grown)
        if (p.far && o.swing) far += Math.sin(p1 * Math.PI) * p.far / grown   // an arm that stretches
        add(place(M, joint, p.off[0] * k, p.off[1] * k * far, p.off[2] * k, ...(p.lean3 || STRAIGHT), p.size[0] * k, p.size[1] * k * far, p.size[2] * k), p.tiles, p.glow ? p.tint ? dye(GLOW, p.tint) : GLOW : p.tint ? dye(flesh, p.tint) : flesh, o.flash || 0, p.whole)
        if (curse && (p.first ??= MODELS[name].find(q => q.role === r) === p)) inked(curse, r || 'body', joint, look, o, k)
        if (o.worn && (p.first ??= MODELS[name].find(q => q.role === r) === p)) for (let slot = 0; slot < 4; slot++) {   // what we wear, once for each joint
          const piece = o.worn[slot], plates = piece && !WINGED.has(piece.id) && PLATES[slot][r || 'body']
          const back = slot === 1 && !claws && backOf(o)   // over a breastplate, if there is one
          if (back && !r) { limb = 'back'; feathers(back, joint, look, o, age, name === 'copper' ? 2.6 : 0, MODELS[name].wings?.sign, MODELS[name].wings?.set) }
          if (plates) { const m = piece.id.split('_')[0], side = /A$/.test(r) ? -1 : 1, cursed = piece.id === 'storm_curseplate', beat = 0.7 + Math.sin(age * 2.4) * 0.35; if (cursed && !r) for (const [w, h, x, y] of [[4.4, 0.5, 0, 3.9], [4.4, 0.5, 0, -0.5], [0.5, 4.4, 2.2, 1.7], [0.5, 4.4, -2.2, 1.7], [1.1, 1.1, 0, 2.7], [1.1, 1.1, -1, 0.9], [1.1, 1.1, 1, 0.9]]) add(place(M, joint, x * k, y * k, 3.25 * k, 0, 0, 0, w * k, h * k, 0.4 * k), all('blank'), dye([beat, beat, beat], [0.95, 0.25, 1.7]), o.flash || 0)   // his seal on the breast
            for (const [[w, h, d], [x, y, z], trim] of plates) add(place(M, joint, x * side * k, y * k, z * k, 0, 0, 0, w * k, h * k, d * k), all(cursed && trim ? 'blank' : m === 'storm' ? trim ? 'goldenTrim' : 'netheriteSkin' : `${m}${trim ? 'Trim' : 'Skin'}`), cursed ? dye(trim ? [beat, beat, beat] : look, trim ? [0.42, 0.1, 0.75] : [0.72, 0.58, 0.9]) : look, (o.flash || 0) + (piece.up ? 4 : 0)) }
        }
        const held = (p.size[1] === 12 || p.size[1] === 10) && (r === 'armA' ? o.hold : r === 'armB' ? o.off : null)
        if (held) {
          if (held === 'shield') place(hand, joint, r === 'armA' ? -2.6 : 2.6, -7, 1, 0, Math.PI / 2, 0, 15)
          else if (p.size[1] === 10) lay(chain(hand.copy(joint)).x(90).y(180).t(-6.9, 0, -10).s(1.6).m, held, 'fist')   // a copper golem carries it before him with both arms
          else lay(chain(hand.copy(joint)).x(90).y(180).t(0, 2, -10).m, held, 'fist')
          limb = r === 'armA' ? 'inA' : 'inB'; bodies.thing(hand, held, look, held === 'bow' && o.arms === 'aim' && 'bow2', r === 'armA' ? o.holdUp : o.offUp)
        }
      }
    },
  }
  return bodies
}
