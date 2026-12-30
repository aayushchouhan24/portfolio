// The pages that tell the story: the book, what people say, and the memories.
import { make } from './make.js'
import { nextStory } from '../world/feats.js'
import { LINKS, SECRETS, TELLERS, pages, talkOf } from '../world/tale.js'
import { project } from './relics.js'
import { icon } from './tiles.js'
import { lesson } from './lesson.js'
import { ITEMS } from '../world/items.js'
import { portrait } from './faces.js'
import { cover } from './tiles.js'


/** game: { sfx, found, tale, first }. go: as in menu.js. Returns the windows by name, each a function that builds one. */
export function createBook(go, game, touch) {
  const button = (text, act) => { const b = make('button', '', text); b.onclick = () => { game.sfx('click', 0.6); act() }; return b }
  let open = 0
  function guide() {
    const found = SECRETS.filter(s => game.found.has(s.id)).length, half = SECRETS.length / 2
    const list = (from, to) => make('ul', '', ...SECRETS.slice(from, to).map(s => {
      const has = game.found.has(s.id), li = make('li', has ? 'has' : '', make('b', '', s.area), make('span', '', has ? s.title : `${s.hint}.`))
      if (has) { const b = make('button', '', ...li.childNodes); b.onclick = () => { game.tale = s.id; game.first = false; game.sfx('click', 0.6); go('memory') }; li.append(b) }
      return li
    }))
    const all = [...pages(touch).map(([title, ...text]) => [title, ...text.map(t => make('p', '', t))]),
      [`My story, ${found} of ${SECRETS.length}`, list(0, half)], ['More of my story', list(half), ...(found === SECRETS.length ? [make('p', '', 'You found them all. The elytra and the rockets are yours.')] : [])],
      ['Find me', ...LINKS.map(([text, href]) => { const a = make('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a })]]
    const page = make('section'), back = button('Back', () => turn(-1)), next = button('Next', () => turn(1)), count = make('span', 'count'), box = make('div', 'tome', page, make('div', 'leaf', back, count, next), button('Close', () => go()))
    box.lastChild.className = 'done'
    const turn = by => {
      open = Math.max(0, Math.min(all.length - 1, open + by))
      const [title, ...rest] = all[open]
      page.replaceChildren(make('h2', '', title), ...rest)
      page.scrollTop = 0
      count.textContent = `${open + 1} of ${all.length}`
      back.disabled = !open; next.disabled = open === all.length - 1
    }
    turn(0)
    box.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (by) turn(by) })
    return box
  }
  function talk() {
    if (game.tale === 'goku') return lesson(go, game, touch)
    const who = TELLERS.find(t => t.id === game.tale) || TELLERS[0], text = make('p'), next = button('Next', () => step()), name = make('h2', '', who.name)
    const cast = who.id === 'leafhokage' && !game.slots.some(s => s?.id === 'snakescroll') && game.parts, part = cast ? { says: cast.mine ? [`You go as ${ITEMS[`part${cast.mine}`].name}. Stay close to ${cast.by}!`] : [`${cast.by} goes after Orochimaru. You can go along, as one of the three.`, 'But know this: the more of you come, the stronger he and Kabuto fight. Who will you be?'], keys: ['c0', 'c1'] } : talkOf(who, { missions: game.missions, has: id => game.slots.some(s => s?.id === id), beaten: n => game.stats[`slew_${n}`] > 0 }), { ask } = part, state = ask ? game.missions[ask.mission] || 0 : 0, lines = part.says.map((text, i) => [text, part.keys[i]]), said = ask && { yes: [ask.yes, 'yes'], no: [ask.no, 'no'], done: [ask.done, 'done'] }
    let pace = 2, all = state === 2 ? [said.done] : state === 1 ? [said.yes] : lines, at = -1, typing = 0   // who has said yes hears it once more, and whoever is back from it is thanked
    const answers = make('div', 'answers'), say = list => { clearInterval(typing); typing = 0; all = list; at = -1; answers.hidden = true; next.hidden = false; step() }
    const step = () => {
      if (typing) { clearInterval(typing); typing = 0; text.textContent = all[at][0]; return }   // impatient: the whole line at once
      if (++at >= all.length) return go()
      const [line, key] = all[at], last = at === all.length - 1, picks = cast && last && all === lines, asks = last && ask && (all === lines || all[0] === said.yes && state === 1)
      let n = 0
      pace = 2; if (part.hands && last) game.swap(who.id)
      const voice = /^(yes|no|done)$/.test(key) ? who.id : part.voice; if (voice) game.sfx.speech?.(`v.${voice}.${key}`).then(long => { if (long && all[at]?.[0] === line) pace = Math.max(0.4, (line.length - n) / (long * 0.85 / 0.024)) })   // always, and the one before stops; the words appear as fast as they are said
      next.textContent = last ? 'Goodbye' : 'Next'
      if (asks) {   // yes or no; who is on the way already may still give it up
        const answer = yes => { if (!yes || state !== 1) game.mission(ask.mission, yes); if (!yes) game.seek = null; if (yes && state === 1) return go(); say([said[yes ? 'yes' : 'no']]) }
        answers.replaceChildren(button(state ? 'On my way' : "Yes, I'm in", () => answer(true)), button(state ? 'Give up' : 'Not now', () => answer(false))); answers.hidden = false; next.hidden = true
      }
      if (picks) {   // whom they will be; nobody is there twice
        const be = id => { const { name, power } = ITEMS[`part${id}`]; game.part(id); say([[`${name} it is. ${touch ? 'Gold 1' : 'R'}: ${power.short}. ${touch ? 'Gold 2' : 'X'}: ${power.second.short}. When it is over you are yourself again.`, 'c2']]) }
        answers.replaceChildren(...cast.mine ? [button('On my way', () => go()), button('Be myself again', () => { game.part(''); go() })] : [button('Myself', () => { game.parts = null; go('talk') }), ...['sai', 'sakura', 'naruto'].map(id => { const b = button(cast.taken[id] ? `${ITEMS[`part${id}`].name}: ${cast.taken[id]}` : ITEMS[`part${id}`].name, () => be(id)); b.disabled = !!cast.taken[id]; return b })]); answers.hidden = false; next.hidden = true
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { text.textContent = line; return }
      text.textContent = ''
      typing = setInterval(() => { text.textContent = line.slice(0, Math.ceil(n += pace)); if (n >= line.length) { clearInterval(typing); typing = 0 } }, 24)
    }
    answers.hidden = true
    step()
    const bye = button('Close', () => { clearInterval(typing); go() })
    const box = make('div', 'talk', make('i', 'who', portrait(who.skin)), make('section', '', name, text), make('nav', '', next, answers, bye))
    box.style.setProperty('--planks', cover('planks', 0.35)); box.style.setProperty('--dark', cover('planks', 0.82))
    box.onclick = e => { if (!e.target.closest('button') && (typing || answers.hidden)) step() }   // a tap on the words goes on too
    return box
  }
  /** A station of the story: pictures on one side, what it is on the other, and the way to the next. */
  function memory() {
    const s = SECRETS.find(s => s.id === game.tale) || SECRETS[0], left = SECRETS.filter(o => !game.found.has(o.id)), next = left.find(o => SECRETS.indexOf(o) > SECRETS.indexOf(s)) || left[0], some = make('div', 'thumbs')
    let big = new Image()
    big.alt = ''
    const frame = make('div', 'frame', big)
    const label = make('figcaption')
    const show = (id, b) => { for (const o of some.children) o.ariaPressed = o === b; project(id).then(p => { if (b.ariaPressed !== 'true') return; const film = /\.mp4/.test(p.anim), now = film ? Object.assign(document.createElement('video'), { muted: true, loop: true, autoplay: true, playsInline: true, poster: p.shot, src: p.anim }) : new Image(); if (!film) { now.alt = ''; now.style.background = `url(${p.shot}) center/cover`; now.src = p.anim || p.shot; now.onerror = () => { now.onerror = null; now.src = p.shot } } const shape = (w, h) => { if (w && now === big) frame.style.setProperty('--ar', w / h) }, small = b.firstChild; now.onload = now.onloadedmetadata = () => shape(now.videoWidth || now.naturalWidth, now.videoHeight || now.naturalHeight); big.replaceWith(now); big = now; shape(small.naturalWidth, small.naturalHeight); const to = p.open || p.code, a = make(to ? 'a' : 'span', '', p.title); if (to) { a.href = to; a.target = '_blank'; a.rel = 'noopener' } label.replaceChildren(a, make('span', '', p.kind || '')) }) }
    for (const id of s.pics) { const t = new Image(), b = make('button', '', t); project(id).then(p => { t.src = p.shot; t.alt = p.title }); b.onclick = () => show(id, b); some.append(b) }
    show(s.pics[0], some.firstElementChild)
    const out = ([text, href]) => { if (!href.includes(':')) return button(text, () => { if (href !== 'gate') return go(href); go(); game.projects() }); const a = make('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a }
    /** Lines with an item in front. What has more to say opens, one at a time. */
    const list = rows => make('ol', '', ...rows.map(([when, what, where, item, more]) => {
      const line = [make('i', '', Object.assign(new Image(), { src: icon(item), alt: '' })), make('time', '', when), make('b', '', what), ...(where ? [make('span', '', where)] : [])]
      if (!more) return make('li', '', ...line)
      const d = make('details', '', make('summary', '', ...line), make('p', '', more)); d.name = 'road'; d.ontoggle = () => { if (d.open) { game.sfx('click', 0.4); d.scrollIntoView({ block: 'nearest' }) } }
      return make('li', 'more', d)
    }))
    const soon = nextStory(game.found), dots = make('div', 'dots', ...SECRETS.map(o => make('i', game.found.has(o.id) ? 'has' : ''))); dots.role = 'img'; dots.ariaLabel = `${game.found.size} of ${SECRETS.length} stations found`
    const on = button(next ? `Next: ${next.area}` : 'To my projects', () => { game.guide = next?.id; go(); if (!next) game.projects() }), stay = button('Close', () => go())
    on.className = 'main'
    return make('div', 'station',
      make('figure', '', frame, label, some),
      make('section', '', make('small', '', s.area), make('h2', '', s.title), make('p', '', s.text),
        ...(s.facts ? [make('div', 'facts', ...s.facts.map(([n, what]) => make('div', '', make('b', '', n), make('span', '', what))))] : []),
        ...(s.story ? [make('h3', '', 'Work experience')] : []), ...(s.rows ? [list(s.rows)] : []), ...(s.story ? [make('h3', '', s.story[0]), list(s.story[1])] : []),
        ...(s.chips ? [make('div', 'chips', ...s.chips.map(c => make('span', '', c)))] : []),
        make('nav', '', ...s.links.map(out))),
      make('footer', '', make('div', '', dots, make('span', '', next ? `${next.hint}. ${soon ? `Read ${soon.more} more and get ${soon.gift}.` : ''}` : 'You found every station. Next we fly to the purple gate.')), stay, on))
  }
  return { guide, talk, memory }
}
