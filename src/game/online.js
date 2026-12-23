// Who else is in the shared world: the list while Tab is held and in the menu, and the number under the small map.
import { head } from './head.js'

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
/** game: { folk: [id, name, where, x, z] of the others, name, me }. away(): whether we are behind the gate. where: 0 on the island, 1 behind the gate, 2 not to be seen just now. */
export function createOnline(game, away) {
  const box = document.getElementById('online'), line = document.getElementById('folks'), signal = document.getElementById('line'), touch = document.body.classList.contains('touch')
  const shared = () => game.link.where === 'shared', count = () => `${game.folk.length + 1} online`
  const far = ([, , where, x, z]) => where === 1 ? 'At the projects' : where === 2 ? 'Away' : away() ? 'On the island' : (n => `${n} block${n === 1 ? '' : 's'} away`)(Math.round(Math.hypot(x - game.me.pos.x, z - game.me.pos.z)))
  const row = (name, where) => make('li', '', head(name), make('b', '', name || 'Guest'), make('span', '', where))
  const list = () => make('ul', 'folk', row(game.name, 'You'), ...game.folk.map(f => row(f[1], far(f))))
  const self = {
    list, count,
    /** The others who can be seen on a map, as { name, pos }. Who is near moves smoothly. */
    others: near => game.folk.filter(f => !f[2]).map(([id, name, , x, z]) => ({ name, pos: near.find(o => o.uid === id)?.pos || { x, z } })),
    show(yes) { box.hidden = !yes || !shared(); if (!box.hidden) box.replaceChildren(make('p', '', count()), list()) },
    /** Somebody came, went or moved. */
    told() { line.hidden = !shared(); line.textContent = touch ? count() : `${count()} (Tab)`; if (!box.hidden) self.show(true) },
  }
  setInterval(() => {
    const { ping, loss } = game.link.line
    signal.hidden = !shared() || ping === null
    if (signal.hidden) return
    signal.textContent = `${ping} ms, ${loss}% loss`; signal.className = loss > 5 || ping > 300 ? 'bad' : loss || ping > 180 ? 'fair' : ''
  }, 1000)
  return self
}
