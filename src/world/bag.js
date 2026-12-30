// Moving things between slots: the bag, crafting, chests, furnaces, trade. The server does it for real; the page does the same at once, so that a click is felt.
import { BACK, ITEMS, POWER, RECIPES, SMELT, mighty, match, offhand, stow, carried } from './items.js'
import { STOCK, TEACHES, TRADES, rankFor, rankOf } from './trade.js'
import { charms } from './charms.js'

const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i)
export const HOT = range(0, 9), BAG = range(9, 36)
const OWN = [...HOT, ...BAG]
const cost = r => { const c = {}; for (const id of r.shape.flat()) if (id) c[id] = (c[id] || 0) + 1; return c }

/** who: { slots, known, stats, life: { god, gain }, sfx, drop(stack) }. */
export function createBag(who) {
  const { slots } = who
  const bag = { kind: null, grid: [], wide: 2, box: null, carried: null }
  const put = (to, i, stack) => { to[i] = stack && stack.n > 0 ? stack : null }
  const back = stack => { const left = stow(slots, stack, [...BAG, ...HOT]); if (left) who.drop({ ...stack, n: left }) }
  const inside = () => Array.isArray(bag.box) ? bag.box : bag.box?.slots   // of a chest or furnace
  const count = id => OWN.reduce((n, i) => n + (slots[i]?.id === id ? slots[i].n : 0), 0)
  const room = r => { let n = 0; for (const i of OWN) n += !slots[i] ? ITEMS[r.id].max : slots[i].id === r.id && !slots[i].wear ? ITEMS[r.id].max - slots[i].n : 0; return n >= r.n }
  const paid = () => { const f = bag.box, n = Math.floor(f.xp) + (Math.random() < f.xp % 1); f.xp = 0; if (n) { who.life.gain(n); who.sfx('xp') } }

  /** A slot by its name: s12 our own, g3 the grid, b7 what stands open, out: what is made. */
  function cell(name) {
    if (name === 'out') return bag.grid.length ? { out: true } : null
    const [, of, no] = /^([sgb])(\d{1,2})$/.exec(name) || [], i = +no, list = { s: slots, g: bag.grid, b: inside() }[of]
    if (!list || i >= list.length || list === slots && ITEMS[slots[i]?.id]?.part) return null   // whom somebody plays cannot be taken out
    const armor = of === 's' && i > 35 && i < 40, oven = of === 'b' && bag.kind === 'furnace'
    return { list, i, paid: oven && i === 2, can: of === 's' && i === 40 ? s => offhand(s.id) || s.id === 'cursemark' : of === 's' && i === BACK ? s => carried(s.id) || s.id === 'cursemark' : of === 's' && i === POWER ? s => mighty(s.id) || s.id === 'cursemark' : armor ? s => ITEMS[s.id].armor?.slot === i - 36 || s.id === 'cursemark' : oven && i === 1 ? s => !!ITEMS[s.id].fuel : of === 'b' && bag.kind === 'enchant' ? charms : of === 'b' && bag.kind === 'shell' ? s => s.id !== 'shellbox' : null }
  }
  const product = () => bag.grid.length ? match(bag.grid.map(s => s && s.id), bag.wide) : null
  function craft() {
    const r = product()
    if (!r) return null
    const up = bag.grid.find(s => s?.up)?.up
    bag.grid.forEach((s, i) => { if (s && !--s.n) bag.grid[i] = null })
    who.sfx('craft', 0.7)
    who.known.add(r.id)
    who.stats.crafted += r.n
    return { id: r.id, n: r.n, ...(up ? { up } : {}) }
  }
  /** Shift-click: to wherever it belongs. */
  function quick(c) {
    if (c.out) { for (let r = product(), n = 0; r && product() === r && room(r) && n < 64; n++) back(craft()); return }
    const s = c.list[c.i]
    if (!s) return
    const it = ITEMS[s.id], send = (to, where) => { const left = stow(to, s, where); put(c.list, c.i, { ...s, n: left }) }
    if (c.list !== slots || c.i > 35) { if (c.paid) paid(); send(slots, [...BAG, ...HOT]) }
    else if (bag.kind === 'chest' || bag.kind === 'ender' || bag.kind === 'shell' && s.id !== 'shellbox') send(bag.box, bag.box.keys())
    else if (bag.kind === 'enchant' && charms(s) && !bag.box.slots[0]) send(bag.box.slots, [0])
    else if (bag.kind === 'furnace' && SMELT[s.id]) send(bag.box.slots, [0])
    else if (bag.kind === 'furnace' && it.fuel) send(bag.box.slots, [1])
    else if (bag.kind === 'bag' && carried(s.id) && !slots[BACK]) send(slots, [BACK])
    else if (bag.kind === 'bag' && mighty(s.id) && !slots[POWER]) send(slots, [POWER])
    else if (bag.kind === 'bag' && it.armor && !slots[36 + it.armor.slot]) send(slots, [36 + it.armor.slot])
    else send(slots, c.i < 9 ? BAG : HOT)
  }
  const alike = (a, b) => a.id === b.id && !a.wear && !b.wear
  function left(c) {
    const { carried } = bag
    if (c.out) {
      const r = product()
      if (r && (!carried || carried.id === r.id && carried.n + r.n <= ITEMS[r.id].max)) { const made = craft(); if (carried) carried.n += made.n; else bag.carried = made }
      return
    }
    const s = c.list[c.i]
    if (!carried) { if (s) { if (c.paid) paid(); bag.carried = s; c.list[c.i] = null }; return }
    if (c.paid) { if (s && alike(s, carried) && carried.n + s.n <= ITEMS[s.id].max) { paid(); carried.n += s.n; c.list[c.i] = null }; return }
    if (c.can && !c.can(carried)) return
    if (s && alike(s, carried) && ITEMS[s.id].max > 1) { const k = Math.min(carried.n, ITEMS[s.id].max - s.n); s.n += k; carried.n -= k; if (!carried.n) bag.carried = null }
    else { c.list[c.i] = carried; bag.carried = s }
  }
  function right(c) {
    if (c.out || c.paid) return left(c)
    const s = c.list[c.i], { carried } = bag
    if (!carried) { if (s) { const n = Math.ceil(s.n / 2); bag.carried = { ...s, n }; put(c.list, c.i, { ...s, n: s.n - n }) }; return }
    if (c.can && !c.can(carried)) return
    if (!s) c.list[c.i] = { ...carried, n: 1 }
    else if (alike(s, carried) && s.n < ITEMS[s.id].max) s.n++
    else return left(c)
    if (!--carried.n) bag.carried = null
  }
  function lay(r) {
    if (product() !== r) empty()
    const { grid, wide } = bag, take = id => { for (const i of [...BAG, ...HOT]) if (slots[i]?.id === id) { const one = { ...slots[i], n: 1 }; if (!--slots[i].n) slots[i] = null; return one } }
    r.shape.forEach((row, y) => row.forEach((id, x) => { const i = x + y * wide, one = id && (!grid[i] || grid[i].n < ITEMS[id].max) && take(id); if (one) { if (grid[i]) grid[i].n++; else grid[i] = one } }))
  }
  const empty = () => bag.grid.forEach((s, i) => { if (s) back(s); bag.grid[i] = null })
  /** One deal with a villager: the box says how well we know them and what they are out of. Returns whether it was made. */
  function deal(d, no) {
    const [take, owed0, give, n, up] = d, { box } = bag, key = `with_${box.job}`, rank = rankFor(no), sold = box.sold ??= {}
    if (count(take) < owed0 || rankOf(who.stats[key] || 0) < rank || (sold[no] || 0) >= STOCK) return false
    let owed = owed0
    for (const i of [...BAG, ...HOT]) if (owed && slots[i]?.id === take) { const k = Math.min(owed, slots[i].n); owed -= k; put(slots, i, { ...slots[i], n: slots[i].n - k }) }
    back({ id: give, n, ...(up ? { up: { ...up } } : {}) })
    sold[no] = (sold[no] || 0) + 1; who.stats[key] = (who.stats[key] || 0) + TEACHES[rank]
    who.known.add(give)
    who.life.gain(2)
    return true
  }

  return Object.assign(bag, {
    cell, product, cost,
    /** Whether a recipe fits the grid and there is stuff for it, what lies in the grid included. */
    can(r) {
      const lying = id => bag.grid.reduce((n, s) => n + (s?.id === id ? s.n : 0), 0)
      return r.shape.length <= bag.wide && r.shape[0].length <= bag.wide && Object.entries(cost(r)).every(([id, n]) => count(id) + lying(id) >= n)
    },
    affords(r) {
      const same = product() === r, lying = id => same ? 0 : bag.grid.reduce((n, s) => n + (s?.id === id ? s.n : 0), 0)
      return r.shape.length <= bag.wide && r.shape[0].length <= bag.wide && Object.entries(cost(r)).every(([id, n]) => count(id) + lying(id) >= n) && !(same && bag.grid.some(s => s && s.n >= ITEMS[s.id].max))
    },
    /** kind: bag, table, furnace, chest, ender, shell (a shulker box, which takes no other one), enchant or trade. box: its slots, the furnace, or who trades. */
    open(kind, box = null) { bag.close(); bag.kind = kind; bag.box = box; bag.wide = kind === 'table' ? 3 : 2; bag.grid = kind === 'bag' || kind === 'table' ? Array(bag.wide ** 2).fill(null) : [] },
    close() { empty(); if (bag.carried) back(bag.carried); if (bag.kind === 'enchant' && bag.box.slots[0]) { back(bag.box.slots[0]); bag.box.slots[0] = null } bag.carried = bag.kind = bag.box = null; bag.grid = [] },
    /**
     * One move. Whatever comes in is checked here, because it comes from strangers.
     * ['click', cell, 0 | 1 | 2 (right, shift)], ['key', cell, slot of the bar], ['toss', cell, all], ['out', all] what we carry, ['lay', recipe, all], ['deal', number, all], ['any', item, all] in creative mode. Returns whether it was one.
     */
    move([op, a, b]) {
      if (!bag.kind) return false
      if (op === 'out') { const { carried } = bag; if (!carried) return false; const n = b || a ? carried.n : 1; who.drop({ ...carried, n }); if (!(carried.n -= n)) bag.carried = null; return true }
      if (op === 'lay') { const r = Number.isInteger(a) && RECIPES[a]; if (!r || !bag.grid.length) return false; for (let n = b ? 64 : 1; n-- && bag.affords(r);) lay(r); return true }
      if (op === 'deal') { const d = bag.kind === 'trade' && Number.isInteger(a) && a > 0 && TRADES[bag.box.job]?.[a]; if (!d) return false; let made = 0; while (deal(d, a) && ++made < (b ? 64 : 1)); return made > 0 }
      if (op === 'any') {
        if (!who.life.god || typeof a !== 'string' || !Object.hasOwn(ITEMS, a) || ITEMS[a].part) return false
        const { max } = ITEMS[a], { carried } = bag
        if (b) stow(slots, { id: a, n: max }, OWN); else if (carried && carried.id !== a) bag.carried = null; else if (carried) carried.n = Math.min(max, carried.n + 1); else bag.carried = { id: a, n: 1 }
        return true
      }
      const c = typeof a === 'string' && cell(a)
      if (!c) return false
      if (op === 'click') { (b === 2 ? quick : b === 1 ? right : left)(c); return true }
      if (c.out) return false
      const s = c.list[c.i]
      if (op === 'key' && Number.isInteger(b) && b >= 0 && b < 9) { if (c.paid || slots[b] && c.can && !c.can(slots[b])) return false; c.list[c.i] = slots[b]; slots[b] = s; return true }
      if (op === 'toss' && s) { if (c.paid) paid(); const n = b ? s.n : 1; who.drop({ ...s, n }); put(c.list, c.i, { ...s, n: s.n - n }); return true }
      return false
    },
  })
}
