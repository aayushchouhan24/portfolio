// The line to the shared world. While nobody answers there, the same world runs here in a thread of its own, just for us.
// Where it may be: VITE_REALM names the main machine and then the spare one, with a comma between. At home it is beside the page.
const HOMES = (import.meta.env.VITE_REALM || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/realm`).split(',')
const QUICK = 3500, STAY = 4   // ms the main machine has to answer before we ask the spare one; tries at it when the line broke, for it may only be starting anew
const PATIENCE = 4500, COMING = 15e3, AGAIN = 20e3, SOON = 3000, FRESH = 60e3   // ms until we start alone, and once the machine has said that the world is on its way; between two tries; between two while the film still runs or somebody waits; how long alone until we have settled in

/** A free machine sleeps when nobody is there and needs a minute to wake: called while the film runs. */
export async function knock() { if (import.meta.env.VITE_REALM) for (const home of HOMES) try { await fetch(home.replace(/^ws/, 'http'), { mode: 'no-cors', signal: AbortSignal.timeout(home === HOMES.at(-1) ? 90e3 : QUICK) }); return } catch {} }
const kept = (key, value) => { try { if (value !== undefined) localStorage.setItem(key, value); return localStorage.getItem(key) || '' } catch { return '' } }   // private windows may refuse
const browser = () => { try { return kept('browser') || kept('browser', crypto.randomUUID()) } catch { return '' } }   // a random word for this browser, the same whoever logs in

/** Calls what after so many ms in which the page could hear an answer: a phone that builds the world stands still for seconds, and the answer that lies there must not count as late. Returns how to stop it. */
function after(ms, what) { let was = performance.now(); const t = setInterval(() => { const now = performance.now(); ms -= Math.min(200, now - was); was = now; if (ms <= 0) { clearInterval(t); what() } }, 100); return () => clearInterval(t) }
/** on: { hear(event), state(where), spot() -> where we stand, landed() -> we see the world: a minute later it is no longer changed for another without asking }. where: 'shared', 'alone', 'lost' or 'elsewhere' (open in another window). state hears why as well: 'kicked' or 'banned'. */
export function createLink(on) {
  let ws = null, own = null, where = '', patience = () => {}, retry = 0, landed = false, home = 0, stay = 0
  let want = null, from = 0   // whether somebody still waits to go in, asked at every try; when we began to play alone
  let hang = null, answers = false   // ends the line from our side; whether this one answers our pings
  let cut = null, since = 0   // why the line broke last, as a number of the browser
  const pings = []   // { at, back: ms until the answer, gone: its line broke }, the last half minute
  const gone = () => kept('gone').split(' ').filter(Boolean)   // logins that the world still has to end
  const go = (to, why) => { if (to !== where) { where = to; on.state(to, why) } }
  /** We play alone and may stay there: the shared world does not take us away without asking. */
  const settled = () => !!own && on.landed() && !want?.() && performance.now() > from + FRESH
  const link = {
    /** How we are known: { as: '' for a guest, 'google' or our ID, google: the id of the site at Google or '', nonce, linked: whether Google opens our account }. */
    me: { as: kept('realm') && kept('as'), google: '', nonce: '', linked: false },   // as: from the last time, until the world says it
    get where() { return where },
    /** How good the line is: { ping: ms there and back, loss: percent of the last half minute that came late, by more than a second, or never; cut: why it broke last }. */
    get line() {
      const now = performance.now(), done = pings.filter(p => p.back || p.gone || now - p.at > 1000), quick = pings.filter(p => p.back).slice(-5).map(p => p.back).sort((a, b) => a - b)
      return { ping: quick.length ? Math.round(quick[quick.length >> 1]) : null, loss: done.length ? Math.round(done.filter(p => !p.back || p.back > 1000).length / done.length * 100) : 0, cut }
    },
    /** The shared world answers, though we play alone. */
    ready: false,
    /** We were sent out for good. */
    banned: false,
    send(wish) { if (where === 'shared') { if (ws.readyState === 1) ws.send(JSON.stringify(wish)) } else own?.postMessage(wish) },
    /** Asks for a name. The world says whether we have it. */
    name(text) { link.send(['name', text]) },
    /** What we are called when we come again; '' if we never chose. */
    get called() { return kept('name') }, set called(name) { kept('name', name) },
    /** Logs out. Without the world this browser forgets the login at once, and the world ends it when it answers. */
    out() {
      if (where === 'shared' && ws.readyState === 1) return link.send(['account', 'out'])
      if (link.me.as) kept('gone', [...gone(), kept('realm')].join(' '))
      kept('realm', kept('guest')); kept('guest', ''); kept('name', ''); kept('as', '')
      link.me = { ...link.me, as: '', linked: false }
    },
    /** Our own world is written down, now. */
    save() { own?.postMessage(['save']) },
    /** Goes in as soon as the shared world answers. still: whether they want that then. */
    join(still = () => true) { want = still; link.ready = false; dial() },
  }
  function alone(why) {
    link.banned = why === 'banned'
    if (where === 'shared' || own) return
    from = why ? -Infinity : performance.now()   // who was sent out goes back in only when they ask
    own = new Worker(new URL('./realm.worker.js', import.meta.url), { type: 'module' })
    own.onmessage = ({ data }) => { for (const e of data) on.hear(e) }
    own.postMessage(['hi', kept('name'), on.spot(), on.landed()])
    go('alone', why)
    if (why !== 'banned') retry = setTimeout(dial, SOON)
  }
  function dial() {
    clearTimeout(retry)
    if (ws) return
    let mine = false, over = false; answers = false
    const s = ws = new WebSocket(HOMES[home]), slow = home < HOMES.length - 1 ? after(QUICK, () => s.close()) : () => {}
    s.onopen = () => {
      slow()
      if (settled()) { link.ready = true; on.state(where); s.close(); return }
      own?.postMessage(['save'])
      s.send(JSON.stringify(['hi', kept('realm') || null, kept('name'), +!landed, landed && cut ? cut.code : null, 1, browser()]))
    }
    s.onmessage = ({ data }) => {
      for (const e of JSON.parse(data)) {
        if (e[0] === 'bye') return end({ code: e[1] })
        if (e[0] === 'pong') { answers = true; const p = pings.find(p => !p.back && !p.gone); if (p) p.back = performance.now() - p.at; continue }   // they come back in order
        if (e[0] === 'wait') { if (!own) { patience(); patience = after(COMING, () => alone()) } continue }
        if (e[0] === 'ended') { kept('gone', gone().filter(w => w !== e[1]).join(' ')); continue }
        if (e[0] !== 'key') { on.hear(e); continue }
        const sent = kept('realm'), guest = kept('guest')   // guest: who we are when nobody is logged in here, kept only while somebody is
        if (!e[2]) {   // we go out and come in again as somebody else
          if (e[1]) { if (!link.me.as) kept('guest', sent) } else kept('guest', '')
          kept('realm', e[1] || guest); kept('name', ''); continue
        }
        if (!e[2].as && guest && e[1] !== sent) { kept('realm', guest); kept('guest', ''); return end({ code: 4011 }) }   // the login has run out
        if (gone().includes(e[1])) return end({ code: 4011 })   // logged out while this line was on its way
        kept('realm', e[1]); kept('as', e[2].as)
        for (const word of gone()) s.send(JSON.stringify(['account', 'end', word]))
        link.me = e[2]
        mine = landed = true; stay = STAY; since = performance.now()
        patience()
        own?.terminate(); own = null
        link.ready = link.banned = false; want = null
        go('shared')
      }
    }
    s.onclose = end
    hang = end
    function end({ code }) {
      if (over) return
      over = true; s.onmessage = null; s.close()
      ws = null; slow()
      for (const p of pings) if (!p.back) p.gone = true
      if (mine) cut = { code, after: Math.round((performance.now() - since) / 1000) }
      if (code === 4009) return go('elsewhere')
      if (code === 4011) { want = () => true; return dial() }
      if (code === 4013 || code === 4014) { patience(); if (where === 'shared') where = 'lost'; return alone(code === 4013 ? 'kicked' : 'banned') }   // sent out: on in a world of our own
      if (mine) { home = 0; go('lost'); patience(); patience = after(PATIENCE * 3, () => alone()); retry = setTimeout(dial, code === 1012 ? 1000 : 100) }   // 1012: it starts anew, that takes a moment
      else if (home === 0 && stay > 0 && --stay) retry = setTimeout(dial, 1000)
      else if (home < HOMES.length - 1) { home++; dial() }
      else { home = 0; retry = setTimeout(dial, where === 'lost' ? 2000 : settled() ? AGAIN : SOON) }
    }
  }
  setInterval(() => { if (where !== 'shared' || ws?.readyState !== 1) return; pings.push({ at: performance.now(), back: 0 }); if (pings.length > 30) pings.shift(); ws.send('["ping"]'); if (answers && pings.filter(p => !p.back && !p.gone).length > 6) hang({ code: 4000 }) }, 1000)   // 4000: silent for six seconds
  patience = after(PATIENCE, () => alone())
  dial()
  return link
}
