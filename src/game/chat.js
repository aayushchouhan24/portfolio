// The chat: what one writes everybody on the island reads. A line that begins with / is a command. T opens it, or /, Tab completes, the arrow up brings back what was typed before.
import { make } from './make.js'
import { ITEMS } from '../world/items.js'
import { PLACES, SUMMON, quoted } from '../world/commands.js'
import { EFFECTS } from '../world/life.js'
import { ID } from '../world/land.js'

const KEPT = 60, SHOWN = 9000   // lines, and ms until one fades

/** What could stand where somebody is typing: [{ show, put: the whole line with it, or '' for how the command goes }]. commands: [name, what comes after it]. */
export function suggest(text, commands, names) {
  if (text[0] !== '/') return []
  if (!/\s/.test(text)) return commands.filter(([n]) => n.startsWith(text.slice(1).toLowerCase())).map(([n, args]) => ({ show: `/${n} ${args}`.trim(), put: `/${n}` }))
  text = quoted(text, names)
  const parts = [...text.matchAll(/"[^"]*"?|\S+/g)], known = commands.find(([n]) => `/${n}` === parts[0][0].toLowerCase())
  if (!known) return []
  const wants = known[1].match(/<[^>]*>|\[[^\]]*\]|\S+/g) || [], ends = parts.at(-1).index + parts.at(-1)[0].length === text.length, low = s => s.toLowerCase()
  let at = parts.length - (ends && parts.length > 1 ? 1 : 0), from = parts[at]?.index ?? text.length
  for (let i = 1; i < at; i++) if (/player/.test(wants[i - 1]) && names.some(n => low(n).startsWith(low(text.slice(parts[i].index))))) { at = i; from = parts[i].index }   // the first half of a name with a space in it
  const want = wants[at - 1] || '', typed = low(text.slice(from).replace(/"/g, ''))
  const all = /player/.test(want) ? [...new Set(names)] : /item/.test(want) ? typed ? Object.keys(ITEMS).filter(id => !ITEMS[id].part) : [] : /creature/.test(want) ? SUMMON : /effect/.test(want) ? Object.keys(EFFECTS) : /place/.test(want) ? PLACES : /block/.test(want) ? typed ? Object.keys(ID).filter(k => /^[a-z]+$/.test(k)) : [] : want.replace(/[<>[\]]/g, '').split('|').filter(s => /^[a-z]+$/.test(s) && !['text', 'count', 'seconds', 'level', 'points'].includes(s))
  const fit = all.filter(s => low(s).startsWith(typed)), more = typed ? all.filter(s => !fit.includes(s) && low(s).includes(typed)) : []
  return [{ show: `/${known[0]} ${known[1]}`.trim(), put: '' }, ...[...fit, ...more].map(s => ({ show: s, put: text.slice(0, from) + (/\s/.test(s) ? `"${s}"` : s) }))]
}
/** game: { touch, names() -> who is here, run(text), chat(text), closed() }. */
export function createChat(game) {
  const list = make('ol'), hints = make('ul'), input = Object.assign(make('input'), { maxLength: 200, ariaLabel: 'Chat', placeholder: 'Say something, or / for commands', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'send' }), send = make('button', '', 'Send'), slash = Object.assign(make('button', '', '/'), { type: 'button', ariaLabel: 'Commands' }), shut = Object.assign(make('button', '', 'X'), { type: 'button', ariaLabel: 'Close the chat' }), form = make('form', '', hints, input, ...game.touch ? [slash, send, shut] : []), root = make('div', '', list, form)
  root.id = 'chat'; list.role = 'log'; form.hidden = true
  root.onmousedown = e => { if (e.target !== input) e.preventDefault() }   // a tap beside the input leaves the keyboard where it is
  shut.onclick = () => self.hide()
  slash.onclick = () => { input.value = '/'; draw(); input.focus() }   // hard to find on the keyboard of a phone
  if (game.touch) window.visualViewport?.addEventListener('resize', () => { list.scrollTop = list.scrollHeight })
  document.getElementById('hud').append(root)
  let commands = [], open = false, typed = [], at = 0, could = [], turn = -1
  function draw() {
    const text = input.value, all = suggest(text, commands, game.names()), choice = all.filter(h => h.put), how = all.filter(h => !h.put)
    if (game.touch && !/\s/.test(text) && text) choice.unshift(...typed.filter(t => /^\/\S+ ./.test(t) && t.startsWith(text)).slice(-3).reverse().map(t => ({ show: t, put: t })))   // a phone has no arrow up for what was sent before
    could = choice.map(h => h.put); turn = -1
    hints.replaceChildren(...(game.touch ? [...choice.slice(0, 30), ...how] : [...how, ...choice.slice(0, 8)]).map(h => { const li = make('li', h.put ? '' : 'how', h.show); if (h.put) li.onclick = () => { input.value = `${h.put} `; draw(); input.focus() }; return li })); hints.scrollLeft = 0
  }
  const self = {
    get open() { return open },
    set commands(all) { commands = all }, get commands() { return commands },
    /** start: what stands there already. */
    show(start = '') { open = true; form.hidden = false; root.classList.add('open'); input.value = start; at = typed.length; draw(); input.focus(); list.scrollTop = list.scrollHeight },
    hide() { if (!open) return; open = false; form.hidden = true; root.classList.remove('open'); input.blur(); game.closed() },
    clear() { list.replaceChildren() },
    /** Something for us to read. loud: from an operator, or about us. */
    line(text, loud) { const li = make('li', loud ? 'loud' : '', text); list.append(li); if (list.childElementCount > KEPT) list.firstChild.remove(); setTimeout(() => li.classList.add('old'), SHOWN); list.scrollTop = list.scrollHeight },
  }
  form.onsubmit = e => { e.preventDefault(); const text = input.value.trim(); if (commands.some(([n, args]) => text === `/${n}` && args[0] === '<')) { input.value = `${text} `; return draw() }   // half a command: what may follow stands there
    if (text && text !== '/') { if (typed.at(-1) !== text) typed.push(text); if (text[0] === '/') game.run(text); else game.chat(text) } self.hide() }
  input.oninput = draw
  input.onblur = () => self.hide()
  input.onkeydown = e => {
    e.stopPropagation()   // the game does not hear what we write
    if (e.key === 'Escape') { e.preventDefault(); self.hide() }
    else if (e.key === 'Tab') { e.preventDefault(); if (could.length) { turn = (turn + (e.shiftKey ? could.length - 1 : 1)) % could.length; input.value = could[turn] } }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(typed.length, at + (e.key === 'ArrowUp' ? -1 : 1))); input.value = typed[at] || ''; draw() }
  }
  return self
}
