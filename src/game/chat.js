// The chat: what one writes everybody on the island reads. A line that begins with / is a command. T opens it, or /, Tab completes, the arrow up brings back what was typed before.
import { ITEMS } from '../world/items.js'
import { SUMMON } from '../world/commands.js'

const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
const KEPT = 60, SHOWN = 9000   // lines, and ms until one fades

/** game: { names() -> who is here, run(text), chat(text), closed() }. */
export function createChat(game) {
  const list = make('ol'), hints = make('ul'), input = Object.assign(make('input'), { maxLength: 200, ariaLabel: 'Chat', placeholder: 'Say something, or / for commands', autocomplete: 'off', spellcheck: false, enterKeyHint: 'send' }), form = make('form', '', hints, input), root = make('div', '', list, form)
  root.id = 'chat'; list.role = 'log'; form.hidden = true
  document.getElementById('hud').append(root)
  let commands = [], open = false, typed = [], at = 0, could = [], turn = -1
  /** What could stand where we are typing, and how the command goes. */
  function think(text) {
    if (text[0] !== '/') return { lines: [], could: [] }
    const words = text.replace(/^\//, '').match(/"[^"]*"?|\S+|\s(?=$)/g) || [''], last = /\s$/.test(text) ? '' : words.at(-1), begin = text.slice(0, text.length - last.length)
    const fits = (all, put = s => s) => all.filter(s => put(s).toLowerCase().startsWith(last.toLowerCase())).map(s => begin + put(s))
    if (words.length === 1 && !/\s$/.test(text)) return { lines: commands.filter(([n]) => n.startsWith(last)).map(([n, args]) => `/${n} ${args}`), could: commands.filter(([n]) => n.startsWith(last)).map(([n]) => `/${n}`) }
    const known = commands.find(([n]) => n === words[0]), want = (known?.[1].match(/<[^>]*>|\[[^\]]*\]|\S+/g) || [])[words.filter(w => w.trim()).length - (last ? 2 : 1)] || ''
    const all = /player/.test(want) ? fits(game.names(), s => /\s/.test(s) ? `"${s}"` : s) : /item/.test(want) ? fits(Object.keys(ITEMS)) : /creature/.test(want) ? fits(SUMMON) : fits(want.replace(/[<>[\]]/g, '').split('|').filter(s => /^[a-z]+$/.test(s) && !['text', 'count'].includes(s)))
    return { lines: known ? [`/${known[0]} ${known[1]}`, ...(last || all.length < 9 ? all.map(s => s.slice(begin.length)) : [])] : [], could: all }
  }
  function draw() { const t = think(input.value); could = t.could; turn = -1; hints.replaceChildren(...t.lines.slice(0, 8).map((l, i) => { const li = make('li', '', l); li.onpointerdown = e => { e.preventDefault(); const s = could[t.lines.length === could.length ? i : i - 1]; if (s) { input.value = `${s} `; draw() } }; return li })) }
  const self = {
    get open() { return open },
    set commands(all) { commands = all },
    /** start: what stands there already. */
    show(start = '') { open = true; form.hidden = false; root.classList.add('open'); input.value = start; at = typed.length; draw(); input.focus(); list.scrollTop = list.scrollHeight },
    hide() { if (!open) return; open = false; form.hidden = true; root.classList.remove('open'); input.blur(); game.closed() },
    /** Something for us to read. loud: from an operator, or about us. */
    line(text, loud) { const li = make('li', loud ? 'loud' : '', text); list.append(li); if (list.childElementCount > KEPT) list.firstChild.remove(); setTimeout(() => li.classList.add('old'), SHOWN); list.scrollTop = list.scrollHeight },
  }
  form.onsubmit = e => { e.preventDefault(); const text = input.value.trim(); if (text && text !== '/') { if (typed.at(-1) !== text) typed.push(text); if (text[0] === '/') game.run(text); else game.chat(text) } self.hide() }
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
