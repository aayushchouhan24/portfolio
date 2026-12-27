// Whatever can walk about can be drawn: a kind without a body stops the whole page.
import assert from 'node:assert/strict'
import { KINDS } from '../src/world/mobs.js'
import { MODELS } from '../src/game/bodies.js'
import { TELLERS } from '../src/world/tale.js'

// a villager is drawn as what they work as, a teller as who they are
for (const [name, kind] of Object.entries(KINDS)) if (!['villager', 'teller'].includes(name)) assert(Array.isArray(MODELS[kind.model || name]), `${name} has no body`)
for (const t of TELLERS) assert(Array.isArray(MODELS[t.skin]), `${t.name} has no body`)
for (const [name, parts] of Object.entries(MODELS)) for (const p of parts) assert(p.tiles.every(t => Number.isInteger(t)), `${name} wears a skin that does not exist`)
console.log(`figures ok: ${Object.keys(MODELS).length} bodies, the largest has ${Math.max(...Object.values(MODELS).map(m => m.length))} boxes`)
