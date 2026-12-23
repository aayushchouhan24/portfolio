// The line to the shared world. While nobody answers there, the same world runs here in a thread of its own, just for us.
// Where it may be: VITE_REALM names the main machine and then the spare one, with a comma between. At home it is beside the page.
const HOMES = (import.meta.env.VITE_REALM || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/realm`).split(',')
const QUICK = 3500, STAY = 4   // ms the main machine has to answer before we ask the spare one; tries at it when the line broke, for it may only be starting anew
const PATIENCE = 4500, AGAIN = 20e3, SOON = 3000   // ms until we start alone; between two tries; between two while the film still runs

/** A free machine sleeps when nobody is there and needs a minute to wake: called while the film runs. */
export async function knock() { if (import.meta.env.VITE_REALM) for (const home of HOMES) try { await fetch(home.replace(/^ws/, 'http'), { mode: 'no-cors', signal: AbortSignal.timeout(home === HOMES.at(-1) ? 90e3 : QUICK) }); return } catch {} }
const kept = (key, value) => { try { if (value !== undefined) localStorage.setItem(key, value); return localStorage.getItem(key) || '' } catch { return '' } }   // private windows may refuse

/** on: { hear(event), state(where), spot() -> where we stand, landed() -> we see the world: from then on it is not changed for another without asking }. where: 'shared', 'alone', 'lost' or 'elsewhere' (open in another window). state hears why as well: 'kicked' or 'banned'. */
export function createLink(on) {
  let ws = null, own = null, where = '', patience = 0, retry = 0, landed = false, home = 0, stay = 0
  const go = (to, why) => { if (to !== where) { where = to; on.state(to, why) } }
  const link = {
    /** How we are known: { as: '' for a guest, 'google' or our ID, google: the id of the site at Google or '', nonce }. */
    me: { as: '', google: '', nonce: '' },
    get where() { return where },
    /** The shared world answers, though we play alone. */
    ready: false,
    send(wish) { if (where === 'shared') { if (ws.readyState === 1) ws.send(JSON.stringify(wish)) } else own?.postMessage(wish) },
    name(text) { kept('name', text); link.send(['name', text]) },
    /** Our own world is written down, now. */
    save() { own?.postMessage(['save']) },
    join() { link.ready = false; dial(true) },
  }
  function alone(why) {
    if (where === 'shared' || own) return
    own = new Worker(new URL('./realm.worker.js', import.meta.url), { type: 'module' })
    own.onmessage = ({ data }) => { for (const e of data) on.hear(e) }
    own.postMessage(['hi', kept('name'), on.spot(), on.landed()])
    go('alone', why)
    if (why !== 'banned') retry = setTimeout(dial, SOON)
  }
  /** sure: the player asked for it, so go in at once. */
  function dial(sure) {
    clearTimeout(retry)
    if (ws) return
    let mine = false
    const s = ws = new WebSocket(HOMES[home]), slow = home < HOMES.length - 1 && setTimeout(() => s.close(), QUICK)
    s.onopen = () => {
      clearTimeout(slow)
      if (own && sure !== true && on.landed()) { link.ready = true; on.state(where); s.close(); return }   // we have settled in: only when asked
      s.send(JSON.stringify(['hi', kept('realm') || null, kept('name'), +!landed]))
    }
    s.onmessage = ({ data }) => {
      for (const e of JSON.parse(data)) {
        if (e[0] !== 'key') { on.hear(e); continue }
        kept('realm', e[1])
        if (!e[2]) { kept('name', ''); continue }   // we go out and come in again as somebody else
        link.me = e[2]
        mine = landed = true; stay = STAY
        clearTimeout(patience)
        own?.terminate(); own = null
        link.ready = false
        go('shared')
      }
    }
    s.onclose = ({ code }) => {
      ws = null; clearTimeout(slow)
      if (code === 4009) return go('elsewhere')
      if (code === 4011) return dial(true)
      if (code === 4013 || code === 4014) { clearTimeout(patience); if (where === 'shared') where = 'lost'; return alone(code === 4013 ? 'kicked' : 'banned') }   // sent out: on in a world of our own
      if (mine) { home = 0; go('lost'); patience = setTimeout(() => alone(), PATIENCE * 2); retry = setTimeout(dial, 1000) }
      else if (home === 0 && stay > 0 && --stay) retry = setTimeout(dial, 1000)
      else if (home < HOMES.length - 1) { home++; dial(sure) }
      else { home = 0; retry = setTimeout(dial, where === 'lost' ? 2000 : on.landed() ? AGAIN : SOON) }
    }
  }
  patience = setTimeout(() => alone(), PATIENCE)
  dial()
  return link
}
