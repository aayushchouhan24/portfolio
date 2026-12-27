// node test/siege.mjs [lords]: no lord can be cheated: neither from far away, nor from a tower, nor from behind a wall. He never gets stuck, breaks the ground but nothing anybody keeps, golems bring it back, and everybody beats him only once.
import assert from 'node:assert/strict'
import { BLOCKS, ID, at } from '../src/world/land.js'
import { createRealm } from '../src/world/realm.js'
import { LAIRS } from '../src/world/isles.js'
import { FRIENDS, LORDS } from '../src/world/lords.js'

const only = process.argv[2]?.split(',')
for (const lair of LAIRS) {
  if (only && !only.includes(lair.name)) continue
  let now = 1e12, realm, world, mobs, p, struck = 0, told = []
  const begin = () => {
    realm = createRealm({ clock: () => now }); ({ world, mobs } = realm.game); told = []; p = realm.join(null, n => told.push(...n), 'Ada'); realm.hear(p, ['ok', p.pin]); realm.hear(p, ['menu', 0]); p.fresh = false; struck = 0
    for (const n in LORDS) if (n !== lair.name) p.stats[`slew_${n}`] = 1
    const { struck: real } = p; p.struck = (...a) => { const is = real(...a); if (is) struck++; return is }
  }
  const stand = (x, y, z) => { p.me.pos.set(x, y, z); p.head.set(x, y + 1.62, z); p.high = p.base = y; p.air = 0; p.life.hp = 20; p.life.dead = null; p.safe = 0; p.life.fire = 0; p.firm = true }
  const hard = (x, y, z) => { const b = BLOCKS[world.get(Math.floor(x), y, Math.floor(z))]; return b.name !== 'Air' && !b.soft && !b.plant }, ground = (x, y, z) => { let h = Math.floor(y) + 3; while (h > 2 && !hard(x, h - 1, z)) h--; return h }
  const tick = () => { now += 50; realm.update(0.05); if (told.length > 4000) told.length = 0 }
  let [x, y, z] = lair.at; const name = lair.name
  /** The lord himself, awake, with the fight on. */
  const wake = () => {
    begin(); [x, y, z] = lair.at; if (lair.open) { y = 78; while (!hard(x, y - 1, z)) y-- }
    const m = mobs.add(name, x + 0.5, ground(x, y, z) + 0.1, z + 0.5, { lair, seat: [x + 0.5, ground(x, y, z), z + 0.5], angry: true, next: 1 })
    for (let n = 0; n < 40; n++) { stand(x + 5.5, ground(x + 5, y, z), z + 0.5); tick() } assert(m.fight > 0, `${name} fights`); return m
  }
  const line = []
  { // from as far as he is said to see, and somewhat more
    const m = wake(), far = lair.floats || !lair.open && !LORDS[name].beast ? 11 : 40, dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([i, k]) => Math.abs(ground(x + i * far, y, z + k * far) - y) < 4); struck = 0; const tr=[]; let took = 99
    const [i, k] = dirs[0] || [1, 0]; for (let n = 0; n < 15 * 20 && took > 15; n++) { stand(x + i * far + 0.5, ground(x + i * far, y, z + k * far), z + k * far + 0.5); if (n % 30 === 0) { m.sore = 0; mobs.hurt(m, 3, null, 0, p) } tick(); if([20,60,130,200].includes(n)){const q=m.pos;console.log('AT',n,(q.x-x).toFixed(2),(q.y-y).toFixed(2),(q.z-z).toFixed(2),'half',m.half,'tall',m.tall,'wall',m.wall,'v',m.v.toArray().map(e=>e.toFixed(1)).join(),'me',p.me.pos.x-x,p.me.pos.y-y);for(let h=4;h>=-5;h--)console.log(String(h).padStart(3),Array.from({length:18},(_,i)=>{const id=world.get(x-3+i,y+h,z);return !id?'.':BLOCKS[id].soft?',':BLOCKS[id].name[0]}).join(''))} if (n%10===0) tr.push([m.act?.move||'-',(m.pos.x-x-.5).toFixed(1),(m.pos.y-y).toFixed(1),(m.pos.z-z-.5).toFixed(1),+!!m.ground,m.apart?.toFixed(1),m.next?.toFixed(1)].join(',')); if (struck) took = n / 20 } if(took>14)console.log('DIR',i,k,'\n'+tr.join(' | '))
    assert(took < 14, `${name} gets whoever shoots from ${far} away`); console.log('ok far',took); process.exit(0)
    stand(x + 0.5, y, z > 256 ? z - 120 : z + 120); const hp = m.hp; if (!mobs.hurt(m, 50, null, 0, p)) assert.equal(m.hp, hp); else assert.fail(`${name} is hurt from 120 away`)
  }
  { // up on a tower of cobblestone, over and over
    const m = wake(); const i = Math.floor(x + 4), k = Math.floor(z), g = ground(i, y, k), tall = lair.tier ? 6 : 9; if (lair.name === 'emberlord' && hard(i, g + 5, k)) line.push('roof'); const cells = []; for (let h = 0; h < tall; h++) if (!world.get(i, g + h, k) || BLOCKS[world.get(i, g + h, k)].plant) cells.push([i, g + h, k, ID.cobblestone]); world.set(cells); struck = 0; let fell = 99, up = g + tall
    for (let n = 0; n < 25 * 20 && fell > 25; n++) { if (!world.get(i, up - 1, k)) fell = n / 20; stand(i + 0.5, up, k + 0.5); tick() }
    assert(fell < 20, `${name} brings the tower down`); line.push(`tower ${fell.toFixed(1)} s, struck ${struck}`)
  }
  { // walled in: a hut of stone around us
    const m = wake(), i = Math.floor(x + 5), k = Math.floor(z), g = ground(i, y, k), cells = []; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let h = 0; h < 3; h++) if ((a || c || h === 2) && !hard(i + a, g + h, k + c)) cells.push([i + a, g + h, k + c, ID.cobblestone]); world.set(cells); m.pos.set(x - 1, ground(x - 1, y, z), z + 0.5)
    let open = 99; for (let n = 0; n < 25 * 20 && open > 25; n++) { stand(i + 0.5, g, k + 0.5); tick(); if (cells.some(([a, b, c]) => !world.get(a, b, c))) open = n / 20 } assert(open < 20, `${name} opens the hut`); line.push(`hut ${open.toFixed(1)} s`)
  }
  { // running rounds: he comes along, and what he breaks is mended afterwards
    const m = wake(), wide = lair.floats || !lair.open && !LORDS[name].beast ? 7 : 20, chest = [x + 2, ground(x + 2, y, z + 2), z + 2], house = [x - 3, ground(x - 3, y, z), z]; world.set([[...chest, ID.chest], [...house, ID.brick]]); let still = 0, worst = 0, last = m.pos.clone(), near = 0, all = 0
    for (let n = 0; n < 45 * 20; n++) { const t = n / 90 * 20 / wide, a = x + 0.5 + Math.cos(t) * wide, b = z + 0.5 + Math.sin(t) * wide; stand(a, ground(a, y, b), b); m.hp = m.kind.hp * (n < 300 ? 1 : 0.5); tick(); const d = m.pos.distanceTo(p.me.pos); all++; if (d < 13) near++; if (m.act || m.glide || d < 8 || m.pos.distanceTo(last) > 1) { last.copy(m.pos); still = 0 } else worst = Math.max(worst, still += 0.05) }
    assert(worst < 4, `${name} stands still for ${worst.toFixed(1)} s`); assert.equal(world.get(...chest), ID.chest, 'a chest stays'); const holes = realm.repair.wounds.size, wounds = [...realm.repair.wounds], drops = realm.game.drops.items.length; assert(holes > 8, `${name} breaks the ground: ${holes}`); assert(holes < 1100)
    const kept = createRealm({ clock: () => now, memory: JSON.parse(JSON.stringify(realm.keep(), (k, v) => k === 'cells' ? [...v] : v)) }); assert.equal(kept.repair.wounds.size, realm.repair.wounds.size, 'known after a restart')
    // his fall: each has a share of their own, once
    const bob = realm.join(null, () => {}, 'Bob'); bob.fresh = false; bob.me.pos.copy(p.me.pos); m.sore = 0; m.hid = false; m.act = null; p.slots.fill(null); stand(m.pos.x + 3, m.pos.y, m.pos.z); mobs.hurt(m, 9999, null, 0, p); assert.equal(p.stats[`slew_${name}`], 1); assert(p.slots.filter(Boolean).length > 1, 'their share is in the bag'); assert(!bob.stats[`slew_${name}`], 'who only stood by has not won'); realm.leave(bob); assert.equal(realm.game.drops.items.length, drops, 'nothing for others to pick up')
    const golems = new Set(); let whole = 0; for (let n = 0; n < 400 * 20 && !whole; n++) { p.life.god = true; stand(x + 14.5, ground(x + 14, y, z) + 6, z + 0.5); tick(); for (const g of realm.repair.crew) golems.add(g); if (!realm.repair.wounds.size) whole = n / 20 } p.life.god = false
    const open = wounds.filter(c => world.land.blocks[c] !== world.plain(c % 512, Math.floor(c / 512 / 512), Math.floor(c / 512) % 512)).length
    line.push(`near ${Math.round(near / all * 100)}%, still ${worst.toFixed(1)} s, ${holes} holes, ${golems.size} golems, whole after ${whole || 'never: ' + realm.repair.wounds.size} s`); assert(whole, `${name}: mended`); assert(golems.size, 'by golems'); assert.equal(world.get(...chest), ID.chest)
    // never again for the same one, but for somebody else
    now += 0; const again = mobs.list.find(m => m.name === name) || mobs.add(name, x + 0.5, y + 1, z + 0.5, { lair, seat: [x + 0.5, y, z + 0.5] }); for (let n = 0; n < 40; n++) { stand(x + 5.5, ground(x + 5, y, z), z + 0.5); tick() } assert(!again.fight, `${name} leaves alone who has beaten him`); again.sore = 0; assert(!mobs.hurt(again, 50, null, 0, p), 'and cannot be farmed'); delete p.stats[`slew_${name}`]; for (let n = 0; n < 40; n++) { stand(x + 5.5, ground(x + 5, y, z), z + 0.5); tick() } assert(again.fight > 0, 'whoever is new to him has their fight')
  }
  console.log(name.padEnd(12), line.join(', '))
}
console.log('siege ok'); process.exit()
