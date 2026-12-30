// The bag, the crafting table, the furnace, the chest and the map: everything that opens in front of the world.
import { make } from './make.js'
import { BACK, COOK, ITEMS, POWER, RECIPES, WORN, usesOf } from '../world/items.js'
import { CHARMS, SHELVES, charms, levelOf, titleOf } from '../world/charms.js'
import { icon } from './tiles.js'
import { RANKS, STOCK, TRADES, rankFor, rankOf } from '../world/trade.js'

const $ = id => document.getElementById(id)
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
export const TITLES = { bag: 'Inventory', table: 'Crafting table', furnace: 'Furnace', chest: 'Chest', ender: 'Ender Chest', shell: 'Shulker Box', guide: 'The book', talk: 'Talk', powers: 'Powers', memory: 'About Aayush', people: 'Players', group: 'Party', feats: 'Achievements', name: 'Your name', account: 'Account', login: 'Log in', write: 'Send a message', trade: 'Villager', enchant: 'Enchanting table', map: 'Map of the island', chart: 'Map of the island', sign: 'Sign', pause: 'Game menu', options: 'Options', sounds: 'Sound options', video: 'Video settings', controls: 'Controls', stats: 'Statistics' }

/** Shows a stack in a slot. Does nothing if it shows it already. */
export function paint(el, stack) {
  const uses = stack && usesOf(stack), key = stack ? `${stack.id},${stack.n},${stack.wear || 0},${JSON.stringify(stack.up) || ''}` : ''
  if (el.key === key) return
  el.key = key
  el.replaceChildren(); el.classList.toggle('charmed', !!stack?.up)
  el.ariaLabel = stack ? `${ITEMS[stack.id].name}, ${stack.n}` : 'Empty'
  if (!stack) return
  const img = new Image()
  if (stack.up) el.style.setProperty('--pic', `url(${icon(stack.id)})`)
  img.src = icon(stack.id); img.alt = ''; img.draggable = false
  el.append(img)
  if (stack.n > 1) el.append(make('b', '', stack.n))
  if (uses && stack.wear) { const left = 1 - stack.wear / uses, u = make('u'); u.style.cssText = `--left:${left};--hue:${left * 120}`; el.append(u) }
}

/** game: { slots, known, life, sfx, bag, move(op), closed(kind), paper() }. move does one of bag.js's moves, here and in the shared world. */
export function createScreens(game) {
  const { slots, bag } = game, root = $('screen'), panel = $('panel'), tip = $('tip'), hand = $('carried')
  let kind = null, box = null, cells = [], over = null, doll = null, press = null, bars = null, list = null, listKey = '', reading = false, tab = 0, gourd = null

  // ---- the parts of a window
  /** name: a slot as bag.js calls it. */
  const cell = (name, more = {}) => {
    const el = make('button', `slot ${more.cls || ''}`), c = { name, el, get out() { return name === 'out' }, get stack() { return name === 'out' ? bag.product() || null : (c => c && c.list[c.i])(bag.cell(name)) } }
    el.cell = c
    cells.push(c)
    return el
  }
  const pin = (el, x, y) => { el.style.setProperty('--x', x); el.style.setProperty('--y', y); return el }   // in Minecraft's own pixels: the corner of the thing in the slot
  const row = (of, from, n, x, y, wide = 9, more) => range(0, n).map(i => pin(cell(of + (from + i), more), x + i % wide * 18, y + Math.floor(i / wide) * 18))
  const label = (text, x, y) => pin(make('h2', '', text), x, y)
  const bench = (n, x, y, ax, ay, ox, oy, cls) => [...row('g', 0, n * n, x, y, n), pin(make('i', 'arrow'), ax, ay), pin(cell('out', { cls }), ox, oy)]
  const ghost = (el, id) => { el.style.setProperty('--ghost', `url(${icon(id)})`); return el }
  /** The two parts every window ends with: the bag and the bar. */
  const own = () => [...row('s', 9, 27, 8, 84), ...row('s', 0, 9, 8, 142)]
  /** For an admin: whether others see what they wear. */
  const veil = () => {
    const b = pin(make('button', 'veil'), 78, 7), tell = () => { b.ariaPressed = !!game.bare; b.tip = [game.bare ? 'Armour hidden' : 'Armour shown', 'Others see only your wings. It protects you either way.']; b.ariaLabel = 'Hide armour' }
    b.onclick = () => { game.hide(!game.bare); tell() }; tell(); return b
  }
  /** For whoever has the gourd: large on the back, or small at the hip. */
  const flask = () => {
    const b = pin(make('button', 'flask'), 128, 62), tell = () => { b.ariaPressed = !!game.hip; b.tip = [game.hip ? 'Gourd: small, at the hip' : 'Gourd: large, on the back', 'Click to change how you carry it.']; b.ariaLabel = 'Small gourd at the hip' }
    b.style.backgroundImage = `url(${icon('sandgourd')})`; b.onclick = () => { game.hang(!game.hip); tell() }; tell(); return b
  }
  const book = () => { const b = pin(make('button', 'book'), 0, 0); b.tip = ['Recipe book']; b.ariaLabel = 'Recipe book'; b.onclick = () => { reading = !reading; b.ariaExpanded = reading; list.hidden = !reading; refresh() }; b.ariaExpanded = reading; return b }
  const TABS = [['Building blocks', 'grass', it => it.block], ['Tools and combat', 'iron_sword', it => it.tool || it.armor && !/^storm/.test(it.id) || it.shield || it.bow || it.lighter || it.id === 'arrow' || it.id === 'map'], ['Food', 'apple', it => it.eat], ['Powers', 'thunderfruit', it => it.power || it.once || it.mark || /^storm/.test(it.id)], ['Ingredients', 'iron', () => true], ['Inventory', 'chest', null]]

  /** The recipes we know something about; a click lays one out. */
  function recipes() {
    const { can, cost } = bag
    const best = new Map()
    for (const r of RECIPES) if (r.shape.flat().some(id => id && game.known.has(id)) && (!ITEMS[r.id].mark || game.known.has('cursemark')) && (!best.has(r.id) || can(r))) best.set(r.id, r)
    const all = [...best.values()].map(r => [r, can(r)]).sort((a, b) => b[1] - a[1]), key = all.map(([r, ok]) => r.id + ok).join()
    if (key === listKey && list.childElementCount) return
    listKey = key
    list.replaceChildren(...all.map(([r, ok]) => {
      const b = make('button', `slot ${ok ? '' : 'poor'}`), c = cost(r)
      paint(b, { id: r.id, n: r.n })
      b.tip = [ITEMS[r.id].name, Object.entries(c).map(([id, n]) => `${n} ${ITEMS[id].name.toLowerCase()}`).join(', '), ...(r.shape.length > bag.wide || r.shape[0].length > bag.wide ? ['Needs a crafting table'] : [])]
      b.ariaLabel = b.tip.join('. ')
      b.onclick = e => { game.move(['lay', RECIPES.indexOf(r), +e.shiftKey]); game.sfx('click'); refresh() }   // with Shift: as many as there is stuff for
      return b
    }))
    if (!all.length) list.append(make('p', '', 'Recipes show up here as you find things. Start with a tree.'))
  }
  /** Creative mode: everything there is. A click takes one, with Shift a full stack goes into the bag. */
  function everything() {
    if (list.childElementCount) return
    const all = Object.values(ITEMS).filter(it => !it.part), stuff = all.filter(it => TABS.findIndex(t => t[2]?.(it)) === tab), fill = Math.max(45, Math.ceil(stuff.length / 9) * 9) - stuff.length
    list.replaceChildren(...stuff.map(({ id, name, max, power, once }) => {
      const b = make('button', 'slot')
      paint(b, { id, n: 1 })
      b.tip = [name, ...power ? [`${power.short || 'Use'}: ${power.text}`, power.hits, ...power.second ? [`${power.second.short}: ${power.second.text}`, power.second.hits] : [], 'Never used up'] : once ? [once.text, once.hits, 'Works once and is gone'] : []]
      b.ariaLabel = name
      b.onclick = e => {
        game.move(['any', id, +e.shiftKey])
        game.sfx('click', 0.6)
        refresh()
      }
      return b
    }), ...range(0, fill).map(() => make('span', 'slot')))
  }
  const offers = job => TRADES[job].slice(1).map((d, i) => {
    const b = make('button', 'deal'), [take, cost, give, n, up] = d, sides = [make('span', 'slot'), make('span', 'slot')]
    paint(sides[0], { id: take, n: cost }); paint(sides[1], { id: give, n, up })
    b.append(sides[0], make('i', 'arrow'), sides[1])
    b.ariaLabel = `${cost} ${ITEMS[take].name} for ${n} ${ITEMS[give].name}`
    b.says = [`${n} ${ITEMS[give].name}`, `for ${cost} ${ITEMS[take].name.toLowerCase()}`, ...Object.entries(up || {}).map(([id, l]) => titleOf(id, l))]
    b.deal = d; b.no = i + 1; b.sides = sides
    b.onclick = e => { game.sfx(game.move(['deal', i + 1, +e.shiftKey]) ? 'villager' : 'click', 0.7); refresh() }
    return b
  })

  const count = id => slots.slice(0, 36).reduce((sum, s) => sum + (s?.id === id ? s.n : 0), 0)
  /** The three rows of the enchanting table. */
  function tellOffers() {
    const { slots: [on], offers: all = [], shelves = 0 } = bag.box, lapis = count('lapis'), { level, god } = game.life
    panel.querySelector('.shelves').textContent = `Shelves ${shelves}/${SHELVES}`
    panel.querySelectorAll('.offer').forEach((b, i) => {
      const o = on && all[i], short = o && !god && (level < o.asks ? `You need level ${o.asks}` : lapis < o.pays ? `You need ${o.pays} lapis lazuli` : ''), names = o ? Object.entries(o.gives).map(([id, l]) => titleOf(id, l)) : []
      const text = o ? [names[0], names.length > 1 ? `+${names.length - 1}` : '', `Lv ${o.asks}`] : [i === 1 ? !on ? 'Put something on the table' : charms(on) && all.length ? 'Nothing more to add' : '' : '', '', '']
      const key = text.join() + short
      b.tip = o ? [names[0], CHARMS[Object.keys(o.gives)[0]].text, ...names.slice(1), `Costs ${o.pays} level${o.pays > 1 ? 's' : ''} and ${o.pays} lapis lazuli`, ...short ? [short] : []] : null
      if (b.key === key) return
      b.key = key; b.disabled = !o; b.classList.toggle('poor', !o || !!short); b.replaceChildren(...text.map(t => make('span', '', t))); b.ariaLabel = o ? b.tip.join('. ') : text[0] || 'No offer'
    })
  }
  const offer = i => { const b = pin(make('button', 'offer'), 44, 17 + i * 18); b.onclick = () => { game.move(['charm', i]); refresh() }; return b }

  function refresh() {
    if (!kind) return
    if (gourd) gourd.hidden = slots[BACK]?.id !== 'sandgourd'
    if (kind === 'trade' && bag.box) {
      const done = bag.box.done || 0, rank = rankOf(done), next = RANKS[rank + 1]
      panel.querySelector('.rank').textContent = next ? `${RANKS[rank][0]} ${done}/${next[1]}` : RANKS[rank][0]
      for (const b of panel.querySelectorAll('.deal')) {
        const late = rankFor(b.no) > rank, out = (bag.box.sold?.[b.no] || 0) >= STOCK
        b.classList.toggle('poor', late || out || count(b.deal[0]) < b.deal[1]); b.classList.toggle('late', late)
        for (const s of b.sides) s.tip = late ? [`For ${RANKS[rankFor(b.no)][0]}s`, 'Trade more with this villager'] : out ? [...b.says, 'Sold out. Come back later'] : b.says
      }
    }
    if (kind === 'enchant' && bag.box) tellOffers()
    for (const c of cells) paint(c.el, c.stack)
    paint(hand, bag.carried)
    hand.hidden = !bag.carried
    if (list && !list.hidden) list.className === 'all' ? everything() : recipes()
    if (bars && bag.box) { bars[0].style.setProperty('--done', bag.box.burn / bag.box.full); bars[1].style.setProperty('--done', bag.box.cook / COOK) }
    const s = over?.cell?.stack, text = over?.tip || (s && !bag.carried ? [ITEMS[s.id].name, ...about(s), ...game.tools?.ids ? [`island:${s.id}`] : []] : null)
    tip.hidden = !text
    if (text && tip.key !== String(text)) { tip.key = String(text); tip.replaceChildren(...text.map((t, i) => make(i ? 'span' : 'b', '', t))) }
  }
  const about = s => {
    const it = ITEMS[s.id], uses = usesOf(s), lines = []
    if (s.n > 1) lines.push(`${s.n} of them`)
    if (s.up) lines.push(...Object.entries(s.up).map(([id, l]) => titleOf(id, l)))
    if (it.drink) lines.push('Hold right click to drink'); else if (it.eat) lines.push(`Fills ${it.eat[0] / 2} hunger`)
    if (it.tool) lines.push(`${it.tool.hit + (levelOf(s, 'sharpness') && (levelOf(s, 'sharpness') + 1) / 2)} attack damage`)
    if (it.armor && s.id !== 'stormwings') lines.push(`${it.armor.points} armour${it.armor.tough ? `, ${it.armor.tough} toughness` : ''}`)
    if (uses) lines.push(`${uses - (s.wear || 0)} of ${uses} uses left`)
    if (s.id === 'map' || s.id === 'guide') lines.push('Right click with it in hand to read it')
    if (s.id === 'shellbox') { const all = (s.in || []).filter(Boolean); lines.push(all.length ? `Holds ${all.length} things` : 'Keeps what is in it when you take it along', ...all.slice(0, 5).map(o => `${o.n > 1 ? `${o.n} x ` : ''}${ITEMS[o.id].name}`), ...(all.length > 5 ? [`and ${all.length - 5} more`] : [])) }
    if (it.once) lines.push(it.once.text, it.once.hits, 'Right click, from either hand', 'Works once and is gone')
    const two = it.power?.second
    if (it.power) lines.push(it.power.text, ...(it.power.eaten ? ['Right click to eat it, then:', `R: ${it.power.short}`] : two ? [`Right click: ${it.power.short}`] : ['Right click with it in hand', 'On the back its sand stops what would hurt you']), it.power.hits, `Rests for ${it.power.every} s`, ...(two ? [`${it.power.eaten ? 'X' : 'Double right click'}: ${two.short}`, two.text, two.hits, `Rests for ${two.every} s`] : []), ...(two && !it.power.eaten ? ['Works in either hand'] : []))
    if (s.id === 'storm_chestplate') lines.push('Jump twice to fly', 'It never wears out')
    if (s.id === 'stormwings') lines.push('Worn over a chestplate or in its place', 'Jump twice to fly', 'It never wears out')
    if (it.from) lines.push(`From: ${it.from}${it.once ? ', 6 times in 10' : /^true/.test(s.id) ? ', once in 100' : ''}`)
    if (s.id === 'enderchest') lines.push('Only you see what is inside')
    return lines
  }

  const screens = {
    get kind() { return kind },
    get data() { return box },
    refresh,
    /** The canvas for our own picture, while it is open, and the mouse for it to look at. */
    get doll() { return doll }, mouse: { x: 0, y: 0 },
    /** what: 'bag', 'table', 'furnace' (with the furnace), 'chest' (with its slots) 'map', or a menu with what builds it (menu.js). */
    open(what, data) {
      if (kind && kind !== what) screens.close(true)
      kind = what; box = data; cells = []; bars = list = doll = null; over = press = null; listKey = ''
      const body = make('div', 'body')
      if (typeof data === 'function') body.append(data())   // a menu
      else if (what === 'map') {
        const { canvas, links } = game.paper(), view = make('div', 'paper', canvas)
        for (const [href, l, t, r, b] of links) { const a = make('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.ariaLabel = new URL(href).hostname; a.style.cssText = `left:${l * 100}%;top:${t * 100}%;width:${(r - l) * 100}%;height:${(b - t) * 100}%`; view.append(a) }
        body.append(view)
      } else if (what === 'sign') {
        const text = Object.assign(make('input'), { value: data.text, maxLength: 60, ariaLabel: 'Text on the sign', placeholder: 'Write on the sign' }), form = make('form', 'write', text)
        form.onsubmit = e => { e.preventDefault(); screens.close() }
        body.append(form)
        setTimeout(() => text.focus())
      } else {
        const god = what === 'bag' && game.life.god, all = god && TABS[tab][2], gui = make('div', 'gui')
        if (all) {
          list = make('div', 'all')
          gui.classList.add('wide')
          gui.append(label(TABS[tab][0], 8, 6), list, ...row('s', 0, 9, 9, 112))
        } else {
          if (what === 'bag') {
            doll = pin(make('canvas', 'doll'), 26, 8)
            doll.ariaHidden = true
            gui.append(...WORN.map((slot, i) => ghost(pin(cell(`s${36 + i}`), 8, 8 + 18 * i), `iron_${slot}`)), doll, ghost(pin(cell('s40'), 77, 62), 'shield'), ghost(pin(cell(`s${BACK}`), 77, 26), 'stormwings'), ghost(pin(cell(`s${POWER}`), 77, 44), 'powersign'), ...game.admin ? [veil()] : [],
              label('Crafting', 97, 8), ...bench(2, 98, 18, 134, 28, 154, 28), pin(book(), 104, 61), gourd = flask())
          }
          if (what === 'table') gui.append(label('Crafting', 29, 6), ...bench(3, 30, 17, 90, 35, 124, 35, 'big'), pin(book(), 5, 34))
          if (what === 'furnace') {
            bars = [pin(make('i', 'flame'), 57, 36), pin(make('i', 'arrow'), 80, 35)]
            gui.append(pin(make('h2', 'mid', 'Furnace'), 0, 6), ...row('b', 0, 1, 56, 17), ...bars, ...row('b', 1, 1, 56, 53), ...row('b', 2, 1, 116, 35, 9, { cls: 'big' }))
          }
          if (what === 'trade') gui.append(label(TRADES[box.job][0], 8, 6), pin(make('h2', 'rank'), 76, 6), pin(make('div', 'deals', ...offers(box.job)), 8, 17))
          if (what === 'enchant') gui.append(label('Enchant', 8, 6), pin(make('h2', 'shelves'), 96, 6), pin(cell('b0'), 17, 35), ...range(0, 3).map(offer))
          if (what === 'chest' || what === 'ender' || what === 'shell') gui.append(label(TITLES[what], 8, 6), ...row('b', 0, 27, 8, 18))
          if (what !== 'bag') gui.append(label('Inventory', 8, 72.5))
          gui.append(...own())
          if (bag.grid.length) { list = make('div', 'recipes'); list.hidden = !reading; body.append(list) }
        }
        if (god) gui.prepend(...TABS.map(([name, id], i) => {
          const b = make('button', 'tab')
          paint(b, { id, n: 1 })
          b.ariaLabel = name; b.ariaPressed = i === tab; b.tip = [name]
          b.style.setProperty('--n', i)
          b.onclick = () => { tab = i; screens.open('bag'); game.sfx('click', 0.6) }
          return b
        }))
        body.append(gui)
      }
      const shut = make('button', 'shut', 'Close')
      shut.onclick = () => screens.close()
      panel.replaceChildren(body)
      if (typeof data === 'function') setTimeout(() => body.querySelector('button').focus()); else panel.append(shut)
      panel.ariaLabel = TITLES[what]
      panel.dataset.kind = what
      root.hidden = false
      refresh()
    },
    /** again: another one opens at once. */
    close(again) {
      if (!kind) return
      const was = kind
      if (kind === 'sign') box.done(panel.querySelector('input').value)
      kind = doll = null
      hand.hidden = tip.hidden = root.hidden = true
      panel.replaceChildren()
      game.closed(was, again)
    },
    /** A key while a window is open: numbers swap with the bar, Q drops. Returns whether it was one. */
    key(e) {
      const c = over?.cell, n = /^Digit([1-9])$/.exec(e.code)
      if (!c || c.out || !(n || e.code === 'KeyQ')) return false
      game.move(n ? ['key', c.name, n[1] - 1] : ['toss', c.name, +e.ctrlKey])
      refresh()
      return true
    },
  }

  const follow = e => { const { clientX: x, clientY: y } = e; screens.mouse.x = x; screens.mouse.y = y; hand.style.translate = `${x}px ${y}px`; tip.style.translate = `${Math.min(x + 16, $('hud').clientWidth - 240)}px ${Math.max(8, y - 30)}px` }
  const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.slot,.offer')
  root.addEventListener('pointerdown', e => {
    follow(e)
    const el = under(e), c = el?.cell
    over = el
    if (!c) { if (bag.carried && !panel.contains(e.target)) game.move(['out', +(e.button !== 2)]); else if (e.target === root && typeof box !== 'function') screens.close(); refresh(); return }
    e.preventDefault()
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)   // a finger is held by what it touched first
    const had = !!bag.carried
    game.move(['click', c.name, e.shiftKey ? 2 : e.button === 2 ? 1 : 0])
    press = !had && bag.carried ? c : null   // picked up in this press: letting go elsewhere puts it there
    if (bag.carried || had) game.sfx('click', 0.6)
    refresh()
  })
  root.addEventListener('pointermove', e => { follow(e); const el = under(e); if (el !== over) { over = el; refresh() } })
  addEventListener('pointerup', e => {
    if (!kind) return
    const c = under(e)?.cell
    if (press && c && c !== press && bag.carried && !c.out) game.move(['click', c.name, 0])
    press = null
    if (e.pointerType !== 'mouse') over = null
    refresh()
  })
  root.addEventListener('click', e => { if (!e.detail && e.target.cell) { game.move(['click', e.target.cell.name, e.shiftKey ? 2 : 0]); refresh() } })   // from the keyboard
  return screens
}
