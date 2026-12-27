// node test/monuments.mjs [palace|village|castle]: what was built on the other islands is mended by golems too, and plants kept from an older land do not stand in the air or in the streets.
import assert from 'node:assert/strict'
import * as L from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'

const { ID } = L
function island() {
  const w = { now: 0, crew: 0 }; w.realm = createRealm({ clock: () => 1e12 + w.now, rules: { golem: 10, monsters: 0 } }); w.p = w.realm.join(null, () => {}, 'Muskan'); w.p.life.god = true; w.world = w.realm.game.world
  return w
}
const dig = (w, cell) => w.realm.game.ground.dig([cell], null, false, w.p)
/** Lets time go by, the player hanging where they are. Returns the seconds it took. */
const run = (w, s, until) => { const at = w.p.me.pos.clone(); for (let i = 0; i < s * 20; i++) { w.now += 50; w.p.life.hp = 20; w.p.me.pos.copy(at); w.realm.update(0.05); w.crew = Math.max(w.crew, w.realm.repair.crew.length); if (until?.()) return i / 20 } return s }
{   // plants kept from before the land was changed: none stands on water, in the air or in the streets of the village, and the street under one is whole again
  const memory = createRealm({ clock: () => 1e12 }).keep(), g = L.generate(), blocks = g.blocks || g, top = (x, z) => { let y = L.H - 2; while (!blocks[L.at(x, y, z)] || L.BLOCKS[blocks[L.at(x, y, z)]].soft || L.BLOCKS[blocks[L.at(x, y, z)]].plant) y--; return y }
  let dry; for (let x = 20; x < 240 && !dry; x++) for (let z = 20; z < 240 && !dry; z++) { const y = top(x, z); if (blocks[L.at(x, y, z)] === ID.sand && !blocks[L.at(x, y + 1, z)] && !blocks[L.at(x, y + 2, z)]) dry = [x, y + 1, z] }
  const street = [390, 28, 252], sea = [2, 25, 2], air = [100, 90, 100], kept = [[...street, ID.sugarcane], [...sea, ID.cactus], [...air, ID.cactus], [...dry, ID.cactus], [dry[0], dry[1] + 1, dry[2], ID.cactus]], load = tidy => createRealm({ clock: () => 1e12, memory: { ...memory, tidy, cells: Uint32Array.from(kept, ([x, y, z, id]) => L.at(x, y, z) * 256 + id) } }).game.world
  const w = load(2); assert.equal(w.get(...street), blocks[L.at(...street)], 'the street is whole'); assert.notEqual(w.get(...sea), ID.cactus); assert.notEqual(w.get(...air), ID.cactus); assert.equal(w.get(...dry), ID.cactus, 'on sand it stays'); assert.equal(w.get(dry[0], dry[1] + 1, dry[2]), ID.cactus, 'and what grew on it')
}
{   // monuments on the other islands: golems come there too, but not into what somebody has made their home
  for (const [name, x, z] of [['palace', 308, 286], ['village', 408, 276], ['castle', 428, 384]].filter(([name]) => !process.argv[2] || name === process.argv[2])) {
    const w = island(); let hole = null
    for (let r = 0; r < 14 && !hole; r++) for (let i = -r; i <= r && !hole; i++) for (let k = -r; k <= r && !hole; k++) { let y = L.H - 2; while (y && (!w.world.get(x + i, y, z + k) || L.BLOCKS[w.world.get(x + i, y, z + k)].plant)) y--; const c = L.at(x + i, y, z + k); if (L.built[c] && L.BLOCKS[w.world.get(x + i, y, z + k)].tiles && !L.BLOCKS[w.world.get(x + i, y, z + k)].see) hole = [x + i, y, z + k] }
    assert(hole, `${name}: something built`); const was = w.world.get(...hole)
    w.p.me.pos.set(hole[0] + 9, hole[1] + 5, hole[2]); run(w, 1); dig(w, hole); assert(w.realm.repair.wild.has(L.at(...hole)), name)
    run(w, 5); assert.equal(w.world.get(...hole), 0, `${name}: not yet`); const long = run(w, 150, () => w.world.get(...hole) === was); assert.equal(w.world.get(...hole), was, `${name} is whole again`); assert(w.crew, 'by a golem'); console.log(`${name}: ${long.toFixed(0)} s`)
    const [a, b, c] = hole; run(w, 1); dig(w, hole); w.world.set([[a, b + 2, c, ID.brick]]); run(w, 40); assert.equal(w.world.get(...hole), 0, `${name}: somebody lives here`)
  }
}
console.log('monuments ok')
process.exit(0)
