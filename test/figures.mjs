// Whatever can walk about can be drawn: a kind without a body stops the whole page.
import assert from 'node:assert/strict'
import { KINDS } from '../src/world/mobs.js'
import { MODELS, MOST, modelOf } from '../src/game/bodies.js'
import { TELLERS } from '../src/world/tale.js'

// a villager is drawn as what they work as, a teller as who they are
for (const [name, kind] of Object.entries(KINDS)) if (!['villager', 'teller'].includes(name)) assert(Array.isArray(MODELS[kind.model || name]), `${name} has no body`)
for (const t of TELLERS) assert(Array.isArray(MODELS[t.skin]), `${t.name} has no body`)
for (const [name, parts] of Object.entries(MODELS)) for (const p of parts) assert(p.tiles.every(t => Number.isInteger(t)), `${name} wears a skin that does not exist`)
for (const name of ['Aayush', 'Techno Aayush', 'Harsh', 'Mummy', ...Array.from({ length: 200 }, (_, i) => `Guest${1000 + i * 37}`)]) { const all = MODELS[modelOf(name)]; if (/Aayush/.test(name)) for (const p of all) if (!p.role && p.size[2] < 0.5 && p.tint?.every(v => v === 1)) assert(p.size[0] < 0.65, `a stroke of the sign is ${p.size[0]} wide`) }   // nothing swells: the sign on the jacket stays readable
// two boxes of one joint with a face in the same plane flicker: `settled` in world/looks.js keeps them apart
{ const at = (p, s, a) => p.off[a] + (p.role || p.chain ? 0 : p.pivot[a]) + s * p.size[a] / 2, look = p => JSON.stringify([p.tiles, p.tint, p.glow])
  for (const [name, parts] of Object.entries(MODELS)) { const joints = Map.groupBy(parts.filter(p => !p.ring && !p.lean3 && p.book === undefined), p => JSON.stringify([p.role, !p.role && !p.chain || p.pivot, p.chain, p.leg])); let much = 0
    for (const all of joints.values()) all.forEach((p, n) => { for (const q of all.slice(0, n)) if (look(p) !== look(q)) for (const [a, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) { if (Math.abs(at(p, s, a) - at(q, s, a)) > 0.03) continue; const lo = [u, v].map(e => Math.max(at(p, -1, e), at(q, -1, e))), hi = [u, v].map(e => Math.min(at(p, 1, e), at(q, 1, e))); if (hi.some((h, i) => h - lo[i] < 0.06) || all.some(c => c !== p && c !== q && at(c, s, a) * s > at(p, s, a) * s + 0.03 && at(c, -s, a) * s < at(p, s, a) * s && [u, v].every((e, i) => at(c, -1, e) <= lo[i] + 0.01 && at(c, 1, e) >= hi[i] - 0.01))) continue; much += (hi[0] - lo[0]) * (hi[1] - lo[1]) } })
    assert(much < 1.5, `${name} flickers: ${much}`) } }
assert(MOST >= 12 * Math.max(...Object.values(MODELS).map(m => m.length)), 'one of us, four clones and a crowd fit into one picture: or the last one loses his hair')
console.log(`figures ok: ${Object.keys(MODELS).length} bodies, the largest has ${Math.max(...Object.values(MODELS).map(m => m.length))} boxes`)
