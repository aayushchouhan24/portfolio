// node test/survival.mjs: the rules that can be checked without a picture.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { ITEMS, RECIPES, RULES, SMELT, breakTime, loot, match, newFurnace, smelt, stow, wear, winged } from '../src/world/items.js'

for (const r of RECIPES) { assert(ITEMS[r.id], r.id); for (const id of r.shape.flat()) assert(!id || ITEMS[id], `${r.id} needs ${id}`) }
for (const [from, [to]] of Object.entries(SMELT)) assert(ITEMS[from] && ITEMS[to], from)
L.BLOCKS.forEach((b, i) => { if (RULES[i]) for (let n = 0; n < 60; n++) for (const s of RULES[i].drop()) assert(ITEMS[s.id] && s.n > 0, b.name); else assert(L.LEVEL[i] >= 0 || L.HEAT[i] >= 0 || ['air', 'Bedrock'].includes(b.name), b.name) })
for (const it of Object.values(ITEMS)) if ('block' in it) assert(L.BLOCKS[it.block], it.id)
// recipes: anywhere in the grid, mirrored, nothing extra
assert.equal(match([null, null, null, 'log'], 2).id, 'planks')
assert.equal(match(['planks', 'planks', null, 'planks', 'stick', null, null, 'stick', null], 3).id, 'wooden_axe')
assert.equal(match(['planks', 'planks', null, 'stick', 'planks', null, 'stick', null, null], 3).id, 'wooden_axe')
assert.equal(match(['log', 'dirt', null, null], 2), undefined)
for (const r of RECIPES) { const g = Array(9).fill(null); r.shape.forEach((row, y) => row.forEach((id, x) => { g[x + y * 3] = id })); assert.equal(match(g, 3).id, r.id) }
{ const s = Array(43).fill(null); s[37] = { id: 'storm_chestplate', n: 1 }; assert(winged(s), 'the storm chestplate flies'); assert.equal(ITEMS.storm_chestplate.armor.points, ITEMS.netherite_chestplate.armor.points, 'and protects') }
// tools: stone by hand gives nothing, iron wants stone
assert.equal(loot(L.ID.stone, null).length, 0)
assert.equal(loot(L.ID.stone, { id: 'wooden_pickaxe' })[0].id, 'cobblestone')
assert.equal(loot(L.ID.iron, { id: 'wooden_pickaxe' }).length, 0)
assert.equal(loot(L.ID.iron, { id: 'stone_pickaxe' })[0].id, 'rawiron')
assert.equal(loot(L.ID.leaves, { id: 'shears' })[0].id, 'leaves')
assert.equal(breakTime(L.ID.bedrock), Infinity)
assert(breakTime(L.ID.stone, null) > breakTime(L.ID.stone, { id: 'wooden_pickaxe' }) && breakTime(L.ID.stone, { id: 'wooden_pickaxe' }) > breakTime(L.ID.stone, { id: 'iron_pickaxe' }))
// stacks
const s = [{ id: 'dirt', n: 60 }, null]
assert.equal(stow(s, { id: 'dirt', n: 10 }), 0); assert.deepEqual(s.map(x => x.n), [64, 6])
assert.equal(stow(s, { id: 'dirt', n: 100 }), 42)
const t = [{ id: 'wooden_axe', n: 1, wear: 57 }]; assert(!wear(t, 0)); assert(wear(t, 0)); assert.equal(t[0], null)
// furnace: one coal is eight pieces
const f = newFurnace(); f.slots = [{ id: 'ironore', n: 10 }, { id: 'coal', n: 1 }, null]
for (let i = 0; i < 2000; i++) smelt(f, 0.05)
assert.equal(f.slots[2].n, 8); assert.equal(f.slots[0].n, 2); assert.equal(f.slots[1], null)
// land: lighting a part again gives what lighting everything gives
const blocks = L.generate(), land = { blocks, sky: new Uint8Array(blocks.length), lamp: new Uint8Array(blocks.length) }
L.relight(land); const sky = land.sky.slice(), lamp = land.lamp.slice(); L.relight(land, 60, 60, 90, 90)
assert(sky.every((v, i) => v === land.sky[i]) && lamp.every((v, i) => v === land.lamp[i]))
const n = {}; for (const b of blocks) n[L.BLOCKS[b].name] = (n[L.BLOCKS[b].name] || 0) + 1
assert(n.Lava > 50 && ![...L.ORES].some(id => n[L.BLOCKS[id].name]), 'ore is not in what everybody gets')
for (const [, id] of L.scatter(blocks, [1, 2, 3])) n[L.BLOCKS[id].name] = (n[L.BLOCKS[id].name] || 0) + 1
assert(n.Iron > 200); assert(L.BLOCKS.length < 256)
assert(L.mesh(land, 5, 6).solid.length % L.STRIDE === 0)
console.log('ok', n)
// what the buildings are made of looks like riches and is worth nothing; the real thing lies in the ground
{
  const riches = L.FAKES.map(([name]) => name).filter(name => name !== 'Obsidian'); for (const name of riches) assert(!n[name], `${name} in a building`)
  assert(n.FakeIronBlock > 1000 && n.FakeGoldBlock > 100 && n.FakeDiamondBlock > 10 && n.FakeCopperBlock && n.FakeRawIronBlock && n.FakeObsidian > 50)
  blocks.forEach((id, c) => { if (id === L.ID.obsidian) assert(!L.built[c], 'real obsidian only in the caves') })
  for (const [name] of L.FAKES) {
    const real = name.toLowerCase(), id = `fake${real}`, pick = { id: 'diamond_pickaxe' }
    assert.deepEqual(L.TILES[L.ID[id]], L.TILES[L.ID[real]], 'looks the same'); assert.deepEqual(loot(L.ID[id], pick), [{ id, n: 1 }]); assert.equal(loot(L.ID[id], null).length, 0); assert.equal(breakTime(L.ID[id], pick), breakTime(L.ID[real], pick)); assert(!RULES[L.ID[id]].xp)
    assert.match(ITEMS[id].name, /^Fake /); assert(!RECIPES.some(r => r.id === id || r.shape.flat().includes(id))); assert(!SMELT[id] && !ITEMS[id].fuel && !Object.values(SMELT).some(([to]) => to === id)); assert.equal(loot(L.ID[real], pick)[0].id, real, 'what players build themselves stays real')
    for (let k = 1; k <= 9; k++) assert(!match(Array.from({ length: 9 }, (_, i) => i < k ? id : null), 3))
  }
  const { TRADES } = await import('../src/world/trade.js'); assert(!JSON.stringify(TRADES).includes('fake'))
}
// life: food heals, hunger starves but does not kill, air runs out, armour helps
{
  const { createLife } = await import('../src/world/life.js')
  const slots = Array(41).fill(null), on = { hurt() {}, die() {}, broke() {}, level() {} }, calm = { head: '' }
  const run = (l, s, a = calm) => { for (let i = 0; i < s * 20; i++) l.update(0.05, a) }
  let l = createLife(slots, on); l.hurt(10, 'fell'); assert.equal(l.hp, 10); run(l, 60); assert(l.hp > 14)
  l = createLife(slots, on); l.food = l.sat = 0; run(l, 200); assert.equal(l.hp, 1); assert(!l.dead)
  l = createLife(slots, on); run(l, 14, { head: 'water' }); assert.equal(l.hp, 20); run(l, 30, { head: 'water' }); assert.equal(l.dead, 'drowned'); l.revive(); assert.equal(l.hp, 20)
  slots[37] = { id: 'iron_chestplate', n: 1 }; l = createLife(slots, on); l.hurt(10, 'zombie'); assert(Math.abs(l.hp - 10.48) < 0.01, `iron chestplate: ${l.hp}`); assert.equal(slots[37].wear, 2)
  // the numbers of Minecraft: armour, toughness, protection. What is better costs less, down to the last level
  {
    const took = (m, up, hit, cause) => { const s = Array(41).fill(null); if (m) ['helmet', 'chestplate', 'leggings', 'boots'].forEach((part, i) => { s[36 + i] = { id: `${m}_${part}`, n: 1, up } }); const l = createLife(s, on); l.hurt(hit, cause); return 20 - l.hp }, near = (a, b) => assert(Math.abs(a - b) < 0.01, `${a}, not ${b}`), max = { protection: 4 }
    near(took(null, null, 3, 'zombie'), 3); near(took('iron', null, 3, 'zombie'), 3 * (1 - (15 - 1.5) / 25)); near(took('diamond', null, 3, 'zombie'), 3 * (1 - (20 - 12 / 16) / 25)); near(took('diamond', max, 3, 'zombie'), 3 * (1 - (20 - 12 / 16) / 25) * 0.36)
    assert(took('netherite', max, 8, 'x') < took('diamond', max, 8, 'x')); near(took('netherite', max, 5, 'burned'), 5 * 0.36); near(took('diamond', { fireprotection: 4 }, 5, 'burned'), 1); near(took('diamond', { protection: 4, featherfalling: 4 }, 10, 'fell'), 10 * 0.2 ); near(took('diamond', max, 5, 'starved'), 5)
  }
  // the table: always something, never twice the same kind of guard, better with shelves and nothing past the highest level
  {
    const { CHARMS, charmsOf, offers } = await import('../src/world/charms.js'); let most = 0
    for (let seed = 0; seed < 300; seed++) for (const id of ['diamond_sword', 'netherite_chestplate', 'bow', 'fishingrod', 'iron_pickaxe', 'shield']) for (const shelves of [0, 15]) offers({ id, n: 1 }, shelves, seed).forEach((o, i) => { if (!o) return; assert(o.asks >= 1 && o.asks <= 30 && o.pays === i + 1); if (!shelves) assert(o.asks <= 8); assert.deepEqual(charmsOf(id, o.gives), o.gives); const kinds = Object.keys(o.gives).map(c => CHARMS[c].one).filter(Boolean); assert.equal(new Set(kinds).size, kinds.length); most = Math.max(most, o.gives.sharpness || 0) })
    assert(most >= 4, `sharpness ${most}`); assert.deepEqual(offers({ id: 'dirt', n: 1 }, 15, 1), [null, null, null]); assert.deepEqual(charmsOf('diamond_sword', 3), { sharpness: 3, unbreaking: 3 }); assert.equal(charmsOf('diamond_sword', { protection: 4, x: 1, sharpness: -1 }), null)
  }
  l = createLife(slots, on); l.effect('fireresistance', 30); run(l, 5, { head: '', lava: true }); assert.equal(l.hp, 20)
  l.gain(7); assert.equal(l.level, 1)
  // bodies: a step up, no walking off an edge, landing on a low block
  const { move } = await import('../src/world/body.js')
  const at = (x, y) => y < 0 ? L.ID.stone : y === 0 && x === 3 ? L.ID.campfire : y === 0 && x === 6 ? L.ID.stone : L.ID.air, world = { get: (x, y) => at(x, y) }
  const b = { pos: { x: 0.5, y: 0, z: 0.5 }, v: { x: 0, y: 0, z: 0 }, half: 0.3, tall: 1.8, ground: true }
  let high = 0
  for (let i = 0; i < 600; i++) { b.v.x = 3; b.v.y -= 0.24; move(world, b, 1 / 120); high = Math.max(high, b.pos.y) }
  assert(high > 0.43 && high < 0.46, `climbed ${high}`); assert(b.pos.x < 5.7 && b.pos.x > 5.6 && b.wall, `stopped at ${b.pos.x}`)
  const ledge = { get: (x, y) => y < 0 && x < 2 ? L.ID.stone : L.ID.air }, c = { ...b, pos: { x: 0.5, y: 0, z: 0.5 }, v: { x: 0, y: 0, z: 0 }, ground: true }
  for (let i = 0; i < 300; i++) { c.v.x = 2; c.v.y = -0.24; move(ledge, c, 1 / 120, 0.6, true) }
  assert(c.pos.x > 2 && c.pos.x < 2.31 && c.pos.y > -0.01, `edge ${c.pos.x} ${c.pos.y}`)
}
{ // shapes: a slab is a step, a fence stops a jump and joins its neighbour, a ray goes over a slab
  const { move, rayBlock } = await import('../src/world/body.js'), { ID } = L
  const on = row => ({ get: (x, y, z) => y < 0 ? ID.stone : y === 0 && z === 0 ? row[x] || 0 : 0 }), walkOn = (world, up = 0) => { const b = { pos: { x: 0.5, y: up, z: 0.5 }, v: { x: 0, y: 0, z: 0 }, half: 0.3, tall: 1.8, ground: !up }; for (let i = 0; i < 400; i++) { b.v.x = 3; b.v.y = up ? 0 : b.v.y - 0.24; move(world, b, 1 / 120) } return b.pos }
  assert(walkOn(on({ 2: ID.slab, 3: ID.stairs1, 4: ID.stone })).x > 9, 'up the stairs'); assert(walkOn(on({ 3: ID.fence }), 1.4).x < 3.1); assert(walkOn(on({ 3: ID.fence }), 1.6).x > 9); assert(walkOn(on({ 3: ID.gateopenx })).x > 9); assert(walkOn(on({ 3: ID.gatex })).x < 3.2)
  assert.equal(L.boxesAt(on({ 1: ID.fence, 2: ID.fence, 3: ID.stone }).get, 2, 0, 0).length, 5)
  const o = { x: 0, y: 0.8, z: 0.5 }, d = { x: 1, y: 0, z: 0 }; assert.equal(rayBlock(on({ 2: ID.slab }), o, d, 2, 0, 0), null); assert.deepEqual(rayBlock(on({ 2: ID.stone }), o, d, 2, 0, 0)[1].map(Number), [-1, 0, 0])
  L.TILES.forEach((t, i) => assert(!t || t.every(n => n >= 0), `a side without a picture: ${L.BLOCKS[i].name}`))
  for (const b of L.BLOCKS) for (const box of b.boxes || []) assert(box.slice(0, 6).every(v => v >= 0 && v <= 16) && [0, 1, 2].every(i => box[i] < box[i + 3]), b.name)
}
console.log('life ok')
// water: spreads seven cells on the flat, falls, goes for the hole, dries up, fills itself in between two sources
{
  const { createWater } = await import('../src/world/water.js'), G = 5, cells = new Map(), washed = []
  const get = (x, y, z) => cells.get(L.at(x, y, z)) ?? (y < G ? L.ID.stone : L.ID.air)
  let water
  const set = list => { for (const [x, y, z, id] of list) cells.set(L.at(x, y, z), id); water.wake(list) }
  water = createWater({ get, set, washed: (...a) => washed.push(a[3]), hiss() {} })
  const run = n => { while (n--) water.update(0.3) }, wetAt = (...c) => L.LEVEL[get(...c)], count = () => [...cells.values()].filter(id => L.LEVEL[id] >= 0).length
  set([[40, G, 43, L.ID.torch], [40, G, 40, L.ID.water]]); run(20)
  assert.deepEqual([1, 4, 7, 8].map(d => wetAt(40 + d, G, 40)), [1, 4, 7, -1]); assert.equal(count(), 113); assert.deepEqual(washed, [L.ID.torch])
  set([[40, G, 40, L.ID.air]]); run(40); assert.equal(count(), 0)
  set([[40, G, 40, L.ID.water], [43, G - 1, 40, L.ID.air]]); run(20)
  assert.equal(wetAt(43, G - 1, 40), 8); assert.equal(wetAt(38, G, 40), -1, 'it goes for the hole only'); assert.equal(wetAt(42, G, 40), 2)
  cells.clear(); set([[40, G + 6, 40, L.ID.stone], [40, G + 7, 40, L.ID.water]]); run(40); assert.equal(wetAt(41, G + 3, 40), 8); assert.equal(wetAt(42, G, 40), 1)
  cells.clear(); set([[40, G - 1, 40, L.ID.water], [41, G - 1, 40, L.ID.air], [42, G - 1, 40, L.ID.water]]); run(5); assert.equal(wetAt(41, G - 1, 40), 0)
  // the sea runs into a pit beside it, stops at its own level, and the land's light and faces stay in step
  const { stream, wet } = await import('../src/world/body.js')
  cells.clear(); set([[40, G, 40, L.ID.water]]); run(20)
  assert.deepEqual(stream({ get }, { x: 42.5, y: G, z: 40.5 }), { x: 1, z: 0 }); assert(wet({ get }, { x: 40.5, y: G, z: 40.5 }, 0.8) && !wet({ get }, { x: 46.5, y: G, z: 40.5 }, 0.4))
  const sea = blocks.findIndex((b, i) => b === L.ID.water && i % L.W === 20), m = L.mesh(land, 0, 0); assert(sea > 0 && m.water.length && m.water.length % L.WET_STRIDE === 0)
}
// lava: creeps four cells, turns to obsidian or cobblestone where water meets it
{
  const { createLava, createWater } = await import('../src/world/water.js'), G = 5, cells = new Map(), get = (x, y, z) => cells.get(L.at(x, y, z)) ?? (y < G ? L.ID.stone : L.ID.air)
  const io = { get, set: list => { for (const [x, y, z, id] of list) cells.set(L.at(x, y, z), id); runs.forEach(r => r.wake(list)) }, washed() {}, hiss() {} }, runs = [createWater(io), createLava(io)]
  const run = n => { while (n--) runs.forEach(r => r.update(1.1)) }
  io.set([[40, G, 40, L.ID.lava]]); run(12)
  assert.deepEqual([1, 2, 3, 4].map(d => L.HEAT[get(40 + d, G, 40)]), [2, 4, 6, -1])
  io.set([[46, G, 40, L.ID.water]]); run(12)
  const made = [...cells.values()]; assert(made.includes(L.ID.cobblestone) || made.includes(L.ID.obsidian), 'they meet')
  cells.clear(); io.set([[40, G, 40, L.ID.lava], [41, G, 40, L.ID.water]]); run(3); assert.equal(get(40, G, 40), L.ID.obsidian)
}
// what the villagers trade exists, and the places people built are there
{
  const { TRADES } = await import('../src/world/trade.js'), { MODELS } = await import('../src/game/bodies.js').catch(() => ({}))
  for (const [job, [, ...deals]] of Object.entries(TRADES)) { if (MODELS) assert(MODELS[job], job); for (const [a, , b] of deals) assert(ITEMS[a] && ITEMS[b], `${job}: ${a}, ${b}`) }
  const has = name => Object.entries(n).some(([k, v]) => k.startsWith(name) && v)
  for (const what of ['Chest', 'DoorA', 'DoorB', 'Diamond', 'Obsidian', 'Gravel', 'Emerald', 'Bookshelf', 'Furnace', 'Clay', 'Sandstone', 'Ice', 'Copper', 'Redstone', 'Lapis', 'Deepslate', 'TallGrassA', 'Dandelion', 'Cactus', 'SugarCane', 'Vine', 'DeadBush', 'SnowLayer', 'Fence', 'Gate', 'BedA', 'BedB', 'Cobweb', 'WetSponge', 'Pumpkin', 'Melon']) assert(has(what), what)
}
console.log('water ok')
// every sound the game asks for is there, and no two takes overlap
{
  const { readFileSync, readdirSync } = await import('node:fs'), src = new URL('../src/', import.meta.url), clips = JSON.parse(readFileSync(new URL('game/sounds.json', src)))
  const code = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL(f, src), 'utf8')).join('\n')
  const asked = [...code.matchAll(/\bsfx\('(\w+)'/g), ...code.matchAll(/ sound: '(\w+)'/g)].map(m => m[1])
  assert(asked.length > 40, 'found the calls')
  asked.push('ore.dig', 'ore.break', 'rain', 'stream')
  for (const what of ['stone', 'wood', 'grass', 'dirt', 'sand', 'snow', 'glass', 'cloth']) for (const how of ['step', 'dig', 'break']) asked.push(`${what}.${how}`)
  const { INSTEAD, WIKI } = await import('../src/game/wiki.js')
  const kin = JSON.parse(readFileSync(new URL('game/kin.json', src))), foes = { ...JSON.parse(readFileSync(new URL('game/foes.json', src))), ...kin }, { LORDS, FOES } = await import('../src/world/lords.js'), spoken = JSON.parse(readFileSync(new URL('game/voices.json', src))), { FRIENDS } = await import('../src/world/lords.js')
  for (const name of Object.keys(LORDS)) if (name !== 'azure') for (const what of ['wake', 'say', 'fall']) assert(spoken[name]?.[what]?.length, `${name} does not speak: ${what}`)
  for (const [name, { speaks }] of Object.entries(FOES)) if (speaks) for (const what of ['say', 'die']) assert(spoken[speaks]?.[what]?.length, `${name} does not speak: ${what}`)
  { let end = 0; for (const [from, long] of Object.values(kin).flat()) { assert(from >= end && long > 0.02); end = from + long } }
  for (const [name, { cries }] of Object.entries(FRIENDS)) cries.forEach((_, n) => assert(spoken[name]?.[`cry${n}`]?.length, `${name} does not speak: cry${n}`))
  for (const [name, { voice, lord }] of Object.entries({ ...LORDS, ...FOES })) for (const how of ['say', 'hurt', 'die', ...lord ? ['roar'] : []]) assert(foes[`${voice}.${how}`]?.length, `${name} has no voice: ${how}`)
  for (const name of new Set(asked)) if (name !== 'portal' && name !== 'battle') assert((foes[name] || spoken.powers[name] || clips[INSTEAD[name] || name])?.length, `no recording: ${name}`)
  for (const name of Object.keys(clips)) assert(WIKI[name]?.every(u => /^https:\/\/minecraft\.wiki\/images\/\w+\.ogg$/.test(u)), `no link: ${name}`)
  let end = 0
  for (const [from, long] of Object.values(clips).flat()) { assert(from >= end && long > 0.02); end = from + long }
}
console.log('sound ok')
{ // the memories do not stand side by side
  const { SECRETS } = await import('../src/world/tale.js')
  // each on dry ground that carries it, in the open, with room to walk up to it
  const get = (x, y, z) => blocks[L.at(x, y, z)]
  for (const s of SECRETS) {
    for (const row of [...s.rows || [], ...s.story?.[1] || []]) assert(ITEMS[row[3]], `${s.id}: ${row[0]} has an item in front of it`)
    assert(!L.BLOCKS[get(s.x, s.y - 1, s.z)].see && s.y > 25, `${s.id} hangs or drowns`)
    const free = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([i, k]) => [0, 1].every(j => !get(s.x + i, s.y + j, s.z + k)) && !L.BLOCKS[get(s.x + i, s.y - 1, s.z + k)].soft); assert(free.length > 2, `${s.id} is hemmed in`)
  }
  for (const [i, a] of SECRETS.entries()) for (const b of SECRETS.slice(0, i)) assert(Math.hypot(a.x - b.x, a.z - b.z) > 30, `${a.id} and ${b.id} are too close`)
}
// every picture is drawn, and a lit frame of obsidian becomes a portal
{
  const { ART, fillTiles, tileTexture } = await import('../src/game/tiles.js'), painted = fillTiles((await import('../src/game/paint.js')).data), { portal } = await import('../src/world/ground.js'), pixels = tileTexture(1).image.data
  for (const [name, n] of Object.entries(ART)) assert(name === 'none' || pixels.subarray(n * 1024, n * 1024 + 1024).some((v, i) => i % 4 === 3 && v), `${name} is blank`)
  const frame = (wide, high, gap) => (x, y, z) => z !== 5 || x < 0 || y < 0 || x > wide + 1 || y > high + 1 ? L.ID.stone : x === gap && y === 0 ? L.ID.dirt : x === 0 || y === 0 || x === wide + 1 || y === high + 1 ? L.ID.obsidian : L.ID.air
  assert.equal(portal(frame(2, 3), 2, 3, 5).length, 6)
  assert.equal(portal(frame(4, 5), 1, 1, 5).length, 20)
  assert.equal(portal(frame(2, 3, 0), 1, 1, 5).length, 6)   // a corner may be anything
  assert.equal(portal(frame(2, 3, 1), 1, 1, 5), null)
  assert.equal(portal(frame(1, 3), 1, 1, 5), null)
  assert.equal(portal(() => L.ID.air, 1, 30, 5), null)
  console.log('portal ok')
}
