// Everything that moves is made of boxes, and all boxes go to the graphics card in one call.
import * as THREE from 'three'
import { BLOCKS, TILE, TILES } from '../world/land.js'
import { ITEMS } from '../world/items.js'
import { ART } from './tiles.js'
import { apart, lookOf } from '../world/looks.js'

const MOST = 2000, PX = 1 / 16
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
const me = person(['hair', 'haired', 'skin', 'face'], 'hoodie', ['hoodie', 'sleeve', 'skin', 'sleeve'], 'jeans')
const villager = robe => [
  box([8, 10, 8], [0, 24, 0], [0, 5, 0], ['villager', 'villager', 'villager', 'villagerFace'], 'head'), box([2, 4, 2], [0, 24, 0], [0, 2, 5], 'nose', 'head'),
  box([8.4, 18, 6.4], [0, 15, 0], [0, 0, 0], robe), box([8, 4, 4], [0, 19, 3.6], [0, 0, 0], ['villager', robe, robe, 'villager']), box([4, 6, 4.4], [-6, 20, 1.6], [0, 0, 0], robe), box([4, 6, 4.4], [6, 20, 1.6], [0, 0, 0], robe),
  box([4, 12, 4], [-2, 12, 0], [0, -6, 0], 'jeans', 'legA'), box([4, 12, 4], [2, 12, 0], [0, -6, 0], 'jeans', 'legB'),
]
export const MODELS = {
  ...Object.fromEntries(['Farmer', 'Smith', 'Mason', 'Fletcher', 'Butcher', 'Fisher', 'Cleric', 'Librarian'].map(n => [n.toLowerCase(), villager(`robe${n}`)])),
  me: [...me, box([8.6, 3, 8.6], [0, 24, 0], [0, 7.2, -0.2], 'hair', 'head'), box([8.6, 7, 2], [0, 24, 0], [0, 4, -3.6], 'hair', 'head'), box([7, 5, 2.6], [0, 22, -2.6], [0, 0, 0], 'hoodie'),
    box([3.4, 2, 3.4], [-6, 22, 0], [0, -10.4, 0], 'skin', 'armA'), box([3.4, 2, 3.4], [6, 22, 0], [0, -10.4, 0], 'skin', 'armB'),
    box([4.4, 3, 5.4], [-2, 12, 0], [0, -10.6, 0.6], 'shoe', 'legA'), box([4.4, 3, 5.4], [2, 12, 0], [0, -10.6, 0.6], 'shoe', 'legB')],
  zombie: person(['zombie', 'zombie', 'zombie', 'zombieFace'], 'rag', 'zombie', 'jeans'),
  skeleton: person(['boneSkin', 'boneSkin', 'boneSkin', 'skull'], 'boneSkin', 'boneSkin', 'boneSkin', 2),
  husk: person(['husk', 'husk', 'husk', 'huskFace'], 'husk', 'husk', 'leatherTrim'), stray: person(['stray', 'stray', 'stray', 'strayFace'], 'stray', 'stray', 'stray', 2), witherskeleton: person(['wither', 'wither', 'wither', 'witherFace'], 'wither', 'wither', 'wither', 2),
  emberlord: [...person(['wither', 'wither', 'wither', 'lordFace'], 'netheriteSkin', 'netheriteSkin', 'wither'), ...[[-4, 2.4], [0, 4], [4, 2.4]].map(([x, h]) => box([1.6, h, 1.6], [0, 24, 0], [x * 0.85, 8 + h / 2, 3], 'goldenSkin', 'head')), box([9, 1.6, 9], [0, 24, 0], [0, 7.6, 0], 'goldenTrim', 'head'), box([13, 3, 5.6], [0, 22.5, 0], [0, 0, 0], 'goldenSkin'), { ...box([3, 3, 1], [0, 18, 2.2], [0, 0, 0], 'magma'), glow: true }],
  blaze: [box([8, 8, 8], [0, 20, 0], [0, 4, 0], ['blaze', 'blaze', 'blaze', 'blazeFace'], 'head'), ...[[4, 7, 14, 0], [4, 5.4, 9, 0.8], [4, 3.6, 4, 0.4]].flatMap(([n, far, y, turn]) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * 6.283; return { ...box([2, 8, 2], [Math.cos(a) * far, y + 2, Math.sin(a) * far], [0, 0, 0], 'blaze'), glow: true } }))],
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

/** The left wing, hanging from its hinge: sheets that narrow to the tip, ribs between them and a strut along the outer edge. [size, middle, whether it is trim] */
const WING = [4.4, 4.6, 4.9, 4.9, 3.6].flatMap((w, i) => [[[w, 4, 0.7], [-w / 2, -2 - i * 4]], ...i % 2 ? [[[w - 0.1, 0.35, 0.9], [-w / 2, -4 - i * 4], 1]] : i === 4 ? [[[w, 0.9, 0.9], [-w / 2, -19.8], 1]] : []]).concat([[[0.9, 20.4, 1.3], [-0.2, -10.1], 1]])
/** Both wings folded: one cape, narrower at its end. */
const CAPE = [[[9, 17, 0.7], [0, -8.5]], [[6.4, 2.6, 0.7], [0, -18.3]], [[7.2, 0.8, 1.1], [0, -19.6], 1], ...[-1, 1].flatMap(i => [[[0.8, 17, 1.1], [i * 4.5, -8.5], 1], [[1.9, 0.8, 1.1], [i * 3.95, -17], 1], [[0.8, 2.6, 1.1], [i * 3.2, -18.3], 1]])]

const JOINT = { head: [[0, 24, 0], 'head'], spine: [[0, 18, 0]], armL: [[6, 22, 0], 'armB'], armR: [[-6, 22, 0], 'armA'], legL: [[2, 12, 0], 'legB'], legR: [[-2, 12, 0], 'legA'] }
/** The figure of a player: which of the MODELS it is, made when somebody of that name is first seen. */
export function modelOf(name) {
  const look = lookOf(name), key = look.own ? 'me' : `@${look.key}`
  if (MODELS[key]) return key
  const part = (size, at, bone, c, tiles = 'blank') => { const [pivot, role] = JOINT[bone], t = new THREE.Color(c); return { ...box(size, pivot, at.map((v, i) => v - pivot[i]), tiles, role), tint: [t.r, t.g, t.b] } }, pair = (size, [x, y, z], bone, c) => [part(size, [x, y, z], `${bone}L`, c), part(size, [-x, y, z], `${bone}R`, c)]
  MODELS[key] = [
    part([8, 8, 8], [0, 28, 0], 'head', look.skin), part([8, 8, 0.1], [0, 28, 4.03], 'head', '#ffffff', ['none', 'none', 'none', look.face ? `${look.key}Face` : 'eyes']),
    ...look.beard ? [part([8.1, 8, 0.1], [0, 28, 4.07], 'head', look.hair, ['none', 'none', 'none', 'beard'])] : [],
    part([8, 12, 4], [0, 18, 0], 'spine', look.top), ...pair([4, 12, 4], [6, 18, 0], 'arm', look.sleeve), ...pair([4.2, 2.8, 4.2], [6, 13.3, 0], 'arm', look.skin),
    ...pair([4, 11.8, 4], [2, 6.1, 0], 'leg', look.bare ? look.skin : look.pants), ...pair([4.4, 3, 5.4], [2, 1.5, 0.6], 'leg', look.shoe), ...apart(look.parts).map(p => part(...p)),
  ]
  const rgb = c => new THREE.Color(c).toArray(), w = look.wings
  if (w) MODELS[key].wings = { sheet: rgb(w.sheet), edge: rgb(w.edge), sign: w.sign.map(([size, at, c]) => [size, at, rgb(c)]) }
  return key
}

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
      gl_Position = projectionMatrix * modelViewMatrix * at;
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
  const place = (out, base, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => out.multiplyMatrices(base, T.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)))
  const add = (m, [top, side, bottom, front], [r, gr, b], flash = 0, whole = false) => {
    if (caught) { caught.push({ m: m.clone(), tiles: [whole ? -top - 1 : top, side, bottom, front], light: [r, gr, b], role: limb }); return }
    if (n >= MOST) return
    mesh.setMatrixAt(n, m)
    tiles.setXYZW(n, whole ? -top - 1 : top, side, bottom, front)
    light.setXYZW(n++, r, gr, b, flash)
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
    figure(name, pos, look, o = {}) {
      const size = (o.size ?? 1) * PX, s = Math.cos(o.walk || 0) * (o.stride || 0) * 1.4, p1 = o.swing ? 1 - o.swing : 0, hit = o.swing ? 1 - (1 - p1) ** 4 : 0, twist = o.swing ? Math.sin(Math.sqrt(p1) * Math.PI * 2) * 0.2 : 0, age = o.age || 0
      root.compose(P.set(pos.x, pos.y, pos.z), Q.setFromEuler(E.set(0, (o.yaw || 0) + Math.PI, o.tilt || 0, 'YXZ')), S.setScalar(size))
      const crawl = o.swim === 'crawl' && o.flat, tread = o.swim === 'tread', stroke = (o.walk || 0) * 0.55
      if (crawl) { place(root, root.clone(), 0, 3, 0, Math.PI / 2 - (o.dive || 0)); place(root, root.clone(), 0, -14, 0, 0, Math.sin(stroke) * 0.3) }   // turning about the middle, rolling with each stroke
      else if (o.fly && !o.rest) { place(root, root.clone(), 0, 3, 0, Math.PI / 2 - (o.dive || 0)); place(root, root.clone(), 0, -14, 0, 0, -(o.roll || 0)) }
      else if (o.flat) place(root, root.clone(), 0, 3, -14, Math.PI / 2)   // lying: crawling
      if (o.lie) place(root, root.clone(), 0, 3, 16, -Math.PI / 2)   // on the back, in bed
      if (o.squash) root.scale(S.set(1 / Math.sqrt(o.squash), o.squash, 1 / Math.sqrt(o.squash)))
      const nod = o.head?.[1] || 0, blow = o.swing ? Math.sin(hit * Math.PI) * 1.2 + Math.sin(p1 * Math.PI) * (0.7 - nod) * 0.75 : 0, sway = Math.cos(age * 1.8) * 0.05 + 0.05, breath = Math.sin(age * 1.34) * 0.05
      for (const p of MODELS[name]) {
        let rx = 0, ry = 0, rz = 0, up = 0, fwd = 0, k = 1
        const r = p.role
        if (o.worn?.[0] && r === 'head' && p.size[0] !== 8 && p.size[2] > 0.2) continue   // hair does not fit under a helmet
        if (o.worn?.[1] && !r && p.size[1] !== 12 && name !== 'copper' && (o.worn[1].id !== 'elytra' || p.pivot[2] + p.off[2] < -2.4)) continue   // nor a bag under wings, or anything on a shirt under a breastplate
        if (r === 'head') { ry = o.flat || o.fly ? 0 : (o.head?.[0] || 0); rx = o.flat || o.fly ? -1.2 : (o.head?.[1] || 0); k = o.big || 1 }
        else if (r === 'legA') rx = s; else if (r === 'legB') rx = -s
        else if (r === 'armA') { rx = (o.arms ? -1.5 + (o.arms === 'aim' ? nod : 0) : o.up ? -1.5 : -s * 0.714 * (o.hold ? 0.5 : 1) - (o.hold ? 0.314 : 0)) - blow + breath; ry = o.arms === 'aim' ? 0.1 + (o.head?.[0] || 0) : twist * 2; rz = -sway + Math.sin(p1 * Math.PI) * 0.4 * !!o.swing }
        else if (r === 'armB') { rx = o.arms ? -1.5 + (o.arms === 'aim' ? nod : 0) : o.guard ? -0.95 : o.up ? -1.5 : s * 0.714 * (o.off ? 0.5 : 1) - (o.off ? 0.314 : 0) - breath - (o.both ? blow : 0); ry = o.arms === 'aim' ? -0.5 + (o.head?.[0] || 0) : o.guard ? -0.5 : twist; rz = sway }
        else if (!r) ry = twist
        else if (r === 'webA' || r === 'webB') { rz = p.lean; ry = p.fan + (r === 'webA' ? s : -s) * 0.45 }
        else if (r === 'tail') ry = Math.sin((o.walk || 0) * 1.3) * 0.5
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
        if (o.rest) rx = ry = rz = up = fwd = 0
        limb = r || ''; place(joint, root, p.pivot[0], p.pivot[1] + up, p.pivot[2] + fwd, rx, ry, rz)
        add(place(M, joint, p.off[0] * k, p.off[1] * k, p.off[2] * k, 0, 0, 0, p.size[0] * k, p.size[1] * k, p.size[2] * k), p.tiles, p.glow ? GLOW : p.tint ? dye(look, p.tint) : look, o.flash || 0)
        if (o.worn && (p.first ??= MODELS[name].find(q => q.role === r) === p)) for (let slot = 0; slot < 4; slot++) {   // what we wear, once for each joint
          const piece = o.worn[slot], plates = piece && PLATES[slot][r || 'body']
          if (piece?.id === 'elytra') {   // one cape down the back, or two wings spread from the spine; a sign sits in the middle of either
            if (!r) {
              limb = 'back'
              const low = name === 'copper' ? 2.6 : 0, mine = MODELS[name].wings, sheets = (list, i, k) => { for (const [[w, h, d], [x, y], trim] of list) { const wide = w > 1 ? k : 1; add(place(M, hand, i * x * wide, y, 0, 0, 0, 0, w * wide, h, d), all(mine ? 'blank' : trim ? 'elytraTrim' : 'elytraSkin'), mine ? dye(look, trim ? mine.edge : mine.sheet) : look, o.flash || 0) } }
              if (o.fly) for (const i of [-1, 1]) { place(hand, joint, i * 0.4, 5 - low, -2.9 - low / 2, 0.06, i * 0.14, i * 1.42); sheets(WING, i, 1.75) }
              place(hand, joint, 0, (o.fly ? 6.4 : 5.4) - low, -3 - low / 2, o.fly ? 0.03 : 0.12)
              if (!o.fly) sheets(CAPE, 1, 1)
              for (const [size, [x, y], c] of mine?.sign || []) add(place(M, hand, x, y, 0, 0, 0, 0, ...size), all('blank'), dye(look, c), o.flash || 0)
            }
          } else if (plates) { const m = piece.id.split('_')[0], side = /A$/.test(r) ? -1 : 1; for (const [[w, h, d], [x, y, z], trim] of plates) add(place(M, joint, x * side * k, y * k, z * k, 0, 0, 0, w * k, h * k, d * k), all(`${m}${trim ? 'Trim' : 'Skin'}`), look, (o.flash || 0) + (piece.up ? 4 : 0)) }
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
