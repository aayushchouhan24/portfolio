// A name always gives the same look, and two names do not share one.
import assert from 'node:assert/strict'
import { AAYUSH, lookOf } from '../src/world/looks.js'

const plain = l => JSON.stringify({ ...l, key: 0 }), seen = new Set(), n = 9000
for (let i = 1000; i < 1000 + n; i++) { const l = lookOf(`Guest${i}`); seen.add(plain(l)); for (const [size, at, bone, c] of l.parts) assert(size.length === 3 && at.length === 3 && /^(head|spine|(arm|leg)[LR])$/.test(bone) && /^#[0-9a-f]{6}$/.test(c), JSON.stringify([size, at, bone, c])) }
assert.equal(seen.size, n, 'every guest looks different')
const once = plain(lookOf('Muskan')); for (let i = 0; i < 500; i++) lookOf(`x${i}`); assert.equal(plain(lookOf('Muskan')), once, 'and always the same')
assert.equal(lookOf('Aayush').key, 'aayush'); for (const [size, at, bone, c] of lookOf('Aayush').parts) assert(size.length === 3 && at.length === 3 && /^(head|spine|(arm|leg)[LR])$/.test(bone) && /^#[0-9a-f]{6}$/.test(c)); assert.equal(lookOf('Aayush Chouhan'), AAYUSH); assert.equal(lookOf('Techno Aayush').key, 'ten'); assert.notEqual(lookOf('Harsh'), AAYUSH)
console.log('looks ok')
