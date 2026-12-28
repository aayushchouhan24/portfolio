// A name always gives the same look, and two names do not share one.
import assert from 'node:assert/strict'
import { apart, AAYUSH, lookOf } from '../src/world/looks.js'

const plain = l => JSON.stringify({ ...l, key: 0 }), seen = new Set(), n = 9000
for (let i = 1000; i < 1000 + n; i++) { const l = lookOf(`Guest${i}`); seen.add(plain(l)); for (const [size, at, bone, c] of l.parts) assert(size.length === 3 && at.length === 3 && /^(head|spine|(arm|leg)[LR])$/.test(bone) && /^#[0-9a-f]{6}$/.test(c), JSON.stringify([size, at, bone, c])) }
assert.equal(seen.size, n, 'every guest looks different')
const once = plain(lookOf('Muskan')); for (let i = 0; i < 500; i++) lookOf(`x${i}`); assert.equal(plain(lookOf('Muskan')), once, 'and always the same')
assert.equal(lookOf('Aayush').key, 'aayush'); for (const [size, at, bone, c] of lookOf('Aayush').parts) assert(size.length === 3 && at.length === 3 && /^(head|spine|(arm|leg)[LR])$/.test(bone) && /^#[0-9a-f]{6}$/.test(c)); assert.equal(lookOf('Aayush Chouhan'), AAYUSH); assert.equal(lookOf('Techno Aayush').key, 'ten'); assert.notEqual(lookOf('Harsh'), AAYUSH)
// no two parts of different colours share a plane, they would flicker; and nothing swells: the sign on the jacket stays readable
for (const name of ['Aayush', 'Techno Aayush', 'Harsh', 'Mummy', ...Array.from({ length: 200 }, (_, i) => `Guest${1000 + i * 37}`)]) {
  const parts = lookOf(name).parts, list = apart(parts)
  list.forEach(([s, a, b, c], i) => { assert(s[0] - parts[i][0][0] < 1, `${name} ${i} swells by ${s[0] - parts[i][0][0]}`); for (const [t, d, e, f] of list.slice(0, i)) if (b === e && c !== f) for (const k of [0, 1, 2]) for (const h of [-0.5, 0.5]) assert(Math.abs(a[k] + s[k] * h - d[k] - t[k] * h) > 0.02 || [1, 2].some(n => { const m = (k + n) % 3; return Math.abs(a[m] - d[m]) >= (s[m] + t[m]) / 2 }), `${name}: part ${i} flickers`) })
}
for (const [s] of ['Aayush', 'Techno Aayush'].flatMap(n => apart(lookOf(n).parts)).filter(p => p[3] === '#ffffff')) assert(s[0] < 0.65, `a stroke of the sign is ${s[0]} wide`)
console.log('looks ok')
