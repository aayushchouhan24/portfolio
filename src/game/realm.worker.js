// The world just for us, while the shared one does not answer. This browser keeps it: the island as we left it, our things, where we stood and what time it was.
import { createRealm } from '../world/realm.js'

let realm, p, hard = 2, still = false, last = 0, n = 0, saving = false
const early = []
/** One box in the browser's own database. A private window may refuse: then nothing is kept. */
const box = (mode, run) => new Promise(done => {
  try {
    const ask = indexedDB.open('island', 1)
    ask.onupgradeneeded = () => ask.result.createObjectStore('own')
    ask.onerror = () => done(null)
    ask.onsuccess = () => { const db = ask.result, t = db.transaction('own', mode), got = run(t.objectStore('own')); t.oncomplete = () => { db.close(); done(got.result) }; t.onerror = t.onabort = () => { db.close(); done(null) } }
  } catch { done(null) }
})
async function save() { if (!realm || saving) return; saving = true; await box('readwrite', s => s.put({ world: realm.keep(), me: realm.profile(p) }, 'world')); saving = false; postMessage([['saved']]) }
async function begin(name, spot, landed) {
  const old = await box('readonly', s => s.get('world')), make = memory => createRealm({ hard: () => hard, memory })
  let me = old?.me
  try { realm = make(old?.world); p = realm.join(me || null, news => postMessage(news), name || me?.name || `Guest${1000 + Math.floor(Math.random() * 9000)}`, landed || !me?.pos ? spot : null) } catch (e) { console.error(e); realm = make(); p = realm.join(null, news => postMessage(news), name || 'Player', spot) }   // kept by an older version
  if (!landed && me?.trip) realm.resume(p, me.trip)
  last = performance.now()
  setInterval(() => { const now = performance.now(), dt = (now - last) / 1000; last = now; if (!still) realm.update(dt); if (++n % 2) realm.post(); if (n % 200 === 0) save() }, 50)
  for (const wish of early.splice(0)) hear(wish)
}
function hear(wish) {
  const [what, a, b, c] = wish
  if (what === 'hi') begin(a, b, c)
  else if (what === 'hard') hard = a
  else if (!realm) early.push(wish)
  else if (what === 'save') save()
  else if (what === 'name') { p.name = String(a).slice(0, 16) || 'Player'; p.tell('named', p.name) }
  else { if (what === 'menu') still = !!a; realm.hear(p, wish) }   // a menu stops this world
}
onmessage = ({ data }) => hear(data)
