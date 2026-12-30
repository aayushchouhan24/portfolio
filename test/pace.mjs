// node test/pace.mjs: the picture gets coarser while a machine is too slow, and is fine again once it is not. No browser needed.
import assert from 'node:assert/strict'

Object.assign(globalThis, { matchMedia: () => ({ matches: false }), document: { hidden: false } })
const { LEVELS, createPace, inner } = await import('../src/game/pace.js'), { S, reset, set } = await import('../src/game/settings.js')
/** cost(share of the full resolution, shaders): ms a frame takes. play(s): so many seconds of it; returns how much of them the picture was at its finest, and the changes. */
function machine(cost, landed = true) {
  reset(); inner.by = 1
  const pace = createPace(() => { changes++ }); let changes = 0
  if (landed) pace.land()
  return { pace, set cost(f) { cost = f }, play(s) { let t = 0, full = 0; changes = 0; while (t < s * 1000) { const ms = Math.max(1000 / 60, cost(inner.by, S.shaders)); pace.tick(ms); t += ms; if (inner.by === 1) full += ms } return { full: full / t, changes } } }
}
const fast = () => 8, weak = (by, shaders) => (shaders ? 34 : 24) * by * by

{ const m = machine(fast); assert.deepEqual(m.play(60), { full: 1, changes: 0 }, 'a fast machine is left alone') }
{   // something else had the card for a while: this is what left the picture soft until the page was loaded again
  const m = machine(fast); m.cost = (by, shaders) => weak(by, shaders) * 1.6; m.play(8); assert(inner.by < 1, 'coarser while it is slow')
  m.cost = fast; m.play(90); assert.equal(inner.by, 1, 'and fine again after it'); assert.equal(m.play(60).changes, 0)
}
{   // too weak for good: it may try again, but not all the time
  const m = machine(weak); m.play(60); assert(inner.by < 1); const { full, changes } = m.play(600)
  assert(full < 0.05, `too often too slow: ${full}`); assert(changes < 20, `restless: ${changes}`)
}
{   // coarser helped once and then no more: it stays there, but not for good
  const m = machine(by => by === 1 ? 45 : 30); m.play(20); assert(inner.by < 1); m.cost = fast; m.play(90); assert.equal(inner.by, 1, 'not stuck where it gave up')
}
{ const m = machine(() => 33); m.play(30); assert.equal(inner.by, 1, 'a screen at 30: a coarser picture would not help'); assert(S.shaders) }
{ const m = machine((by, shaders) => weak(by, shaders) * 1.6, false); m.play(10); assert(S.shaders, 'the film keeps its shaders'); m.cost = fast; m.pace.land(); m.play(90); assert.equal(inner.by, 1) }
{   // it crawls, every frame longer than a quarter of a second: down to the least within seconds, before the world is drawn
  const m = machine((by, shaders) => shaders ? 700 * by : 300 * by, false); m.play(15); assert.equal(inner.by, 0.5, 'a crawl counts'); assert(!S.shaders, 'and has no shaders'); assert(inner.far < 1)
}
{   // the processor is slow, not the card: a coarser picture is no help, fewer things in it are
  const m = machine(() => 40); for (let t = 0; t < 20e3; t += 40) m.pace.tick(40, 34); assert(inner.lean && inner.by === 1 && inner.far === 0.5 && !S.shaders, 'as little as possible to draw')
  for (let t = 0; t < 20e3; t += 16) m.pace.tick(16, 3); assert(!inner.lean, 'and all of it again when there is time')
}
{ const m = machine(fast); for (let i = 0; i < 20; i++) { m.pace.tick(900); m.play(3) } assert.equal(inner.by, 1, 'single hitches do not count') }
{   // a quality that was chosen stays, however slow it is; Auto takes over again when asked to
  const m = machine(() => 60); for (const q in LEVELS) { set('quality', q); m.pace.choose(); m.play(30); assert.equal(inner.by, LEVELS[q][0], `${q} stays`) }
  set('quality', 'auto'); m.pace.choose(); assert.equal(inner.by, 1); m.cost = weak; m.play(20); assert(inner.by < 1, 'Auto follows the machine')
}
console.log('pace ok')
