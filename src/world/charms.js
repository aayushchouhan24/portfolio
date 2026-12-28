// Enchantments, by the numbers of Minecraft's Java edition. A stack carries them as up: { sharpness: 3, unbreaking: 2 }.
import { ITEMS } from './items.js'

const DIGS = ['pickaxe', 'axe', 'shovel', 'hoe'], ARMOR = ['helmet', 'chestplate', 'leggings', 'boots'], LASTS = [...DIGS, 'sword', 'shears', 'bow', 'rod', 'shield', 'elytra', ...ARMOR]
/** most: the highest level, often: its weight in the draw, from: the cost at which its first level begins, step: how much more the next one asks, wide: how far past that it still comes, on: what it goes on. Of those with the same `one` a thing has only one. */
export const CHARMS = {
  protection: { name: 'Protection', most: 4, often: 10, from: 1, step: 11, wide: 11, on: ARMOR, one: 'guard', text: 'Less damage from nearly everything' },
  fireprotection: { name: 'Fire Protection', most: 4, often: 5, from: 10, step: 8, wide: 8, on: ARMOR, one: 'guard', text: 'Much less damage from fire and lava' },
  blastprotection: { name: 'Blast Protection', most: 4, often: 2, from: 5, step: 8, wide: 8, on: ARMOR, one: 'guard', text: 'Much less damage from explosions' },
  projectileprotection: { name: 'Projectile Protection', most: 4, often: 5, from: 3, step: 6, wide: 6, on: ARMOR, one: 'guard', text: 'Much less damage from arrows' },
  featherfalling: { name: 'Feather Falling', most: 4, often: 5, from: 5, step: 6, wide: 6, on: ['boots'], text: 'Less damage from a fall' },
  respiration: { name: 'Respiration', most: 3, often: 2, from: 10, step: 10, wide: 30, on: ['helmet'], text: '15 more seconds of air a level' },
  thorns: { name: 'Thorns', most: 3, often: 1, from: 10, step: 20, wide: 50, on: ARMOR, text: 'Sometimes hurts whoever strikes you' },
  sharpness: { name: 'Sharpness', most: 5, often: 10, from: 1, step: 11, wide: 20, on: ['sword', 'axe'], text: 'More damage' },
  knockback: { name: 'Knockback', most: 2, often: 5, from: 5, step: 20, wide: 50, on: ['sword'], text: 'Throws them farther back' },
  fireaspect: { name: 'Fire Aspect', most: 2, often: 2, from: 10, step: 20, wide: 50, on: ['sword'], text: 'Sets them on fire' },
  looting: { name: 'Looting', most: 3, often: 2, from: 15, step: 9, wide: 50, on: ['sword'], text: 'Creatures leave more behind' },
  efficiency: { name: 'Efficiency', most: 5, often: 10, from: 1, step: 10, wide: 50, on: [...DIGS, 'shears'], text: 'Digs faster' },
  fortune: { name: 'Fortune', most: 3, often: 2, from: 15, step: 9, wide: 50, on: DIGS, text: 'More out of ore and crops' },
  power: { name: 'Power', most: 5, often: 10, from: 1, step: 10, wide: 15, on: ['bow'], text: 'Arrows do more damage' },
  punch: { name: 'Punch', most: 2, often: 2, from: 12, step: 20, wide: 25, on: ['bow'], text: 'Arrows throw them farther back' },
  flame: { name: 'Flame', most: 1, often: 2, from: 20, step: 0, wide: 30, on: ['bow'], text: 'Arrows set them on fire' },
  infinity: { name: 'Infinity', most: 1, often: 1, from: 20, step: 0, wide: 30, on: ['bow'], one: 'endless', text: 'One arrow is enough' },
  luckofthesea: { name: 'Luck of the Sea', most: 3, often: 2, from: 15, step: 9, wide: 50, on: ['rod'], text: 'Better things on the line' },
  lure: { name: 'Lure', most: 3, often: 2, from: 15, step: 9, wide: 50, on: ['rod'], text: 'They bite sooner' },
  unbreaking: { name: 'Unbreaking', most: 3, often: 5, from: 5, step: 8, wide: 50, on: LASTS, text: 'Lasts longer' },
  mending: { name: 'Mending', most: 1, often: 2, from: 25, step: 25, wide: 50, on: LASTS, one: 'endless', text: 'Experience repairs it' },
}
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V']
export const titleOf = (id, level) => CHARMS[id].name + (CHARMS[id].most > 1 ? ` ${ROMAN[level]}` : '')
/** What a thing is, as `on` calls it, or nothing if it takes no enchantment. */
const sortOf = id => { const it = ITEMS[id]; return id === 'elytra' ? id : it.tool ? it.tool.kind : it.armor?.points ? ARMOR[it.armor.slot] : it.bow ? 'bow' : it.rod ? 'rod' : it.shield ? 'shield' : null }
export const charms = s => !!(s && sortOf(s.id))
/** The level of an enchantment on a stack, or 0. */
export const levelOf = (s, id) => s?.up?.[id] || 0
/** Only what there is, no higher than it goes. A number is how it was kept before: so far enchanted, whatever that meant. */
export function charmsOf(id, up) {
  const sort = sortOf(id)
  if (!sort || !up) return null
  if (typeof up === 'number') { const main = { sword: 'sharpness', bow: 'power', rod: 'luckofthesea' }[sort] || (DIGS.includes(sort) ? 'efficiency' : ARMOR.includes(sort) ? 'protection' : 'unbreaking'); up = { [main]: up, unbreaking: up } }
  const list = Object.entries(up).filter(([c, n]) => Object.hasOwn(CHARMS, c) && CHARMS[c].on.includes(sort) && n >= 1).map(([c, n]) => [c, Math.min(CHARMS[c].most, Math.floor(n))])
  return list.length ? Object.fromEntries(list) : null
}

/** All it can take, as high as it goes. */
export function best(id) {
  const up = {}, sort = sortOf(id)
  for (const [c, { on, one, most }] of Object.entries(CHARMS)) if (on.includes(sort) && !(one && Object.keys(up).some(o => CHARMS[o].one === one))) up[c] = most
  return up
}

// ---- the table
export const SHELVES = 15
// how well a material takes it
const TAKES = { wooden: 15, stone: 5, iron: 14, diamond: 10, golden: 22, netherite: 15, leather: 15, elytra: 15, storm: 15 }, WORN = { iron: 9, golden: 25 }
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
/** What may still come onto a stack at a cost: [id, level]. */
function open(s, cost) {
  const sort = sortOf(s.id), list = []
  for (const [id, c] of Object.entries(CHARMS)) {
    if (!c.on.includes(sort) || c.one && Object.keys(s.up || {}).some(o => o !== id && CHARMS[o].one === c.one)) continue
    let level = c.most
    while (level && !(cost >= c.from + c.step * (level - 1) && cost <= c.from + c.step * (level - 1) + c.wide)) level--
    if (level && level === levelOf(s, id)) level++   // twice the same makes one more, as on an anvil
    if (level > levelOf(s, id) && level <= c.most) list.push([id, level])
  }
  return list
}
/** The three offers for a stack: { asks: the level one needs, pays: levels and lapis, gives: { id: level } }, or null. seed: a player's own, new after every enchantment, so that nothing changes by taking the thing out and in. */
export function offers(s, shelves, seed) {
  if (!charms(s)) return [null, null, null]
  const roll = dice(seed), b = Math.min(SHELVES, shelves), base = 1 + Math.floor(roll() * 8) + (b >> 1) + Math.floor(roll() * (b + 1)), matter = s.id.split('_')[0], takes = (ITEMS[s.id].armor && WORN[matter]) || TAKES[matter] || 1
  return [Math.max(1, Math.floor(base / 3)), Math.floor(base * 2 / 3) + 1, Math.max(base, b * 2)].map((asks, i) => {
    if (asks <= i) return null   // it would cost more levels than it asks for
    const r = dice(seed + i * 7919 + [...s.id].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 0)), some = () => Math.floor(r() * (Math.floor(takes / 4) + 1))
    let cost = Math.max(1, Math.round((asks + 1 + some() + some()) * (1 + (r() + r() - 1) * 0.15))), list = open(s, cost), gives = {}
    for (let first = true; list.length && (first || r() < (cost + 1) / 50); first = false) {
      if (!first) cost >>= 1
      let at = r() * list.reduce((n, [id]) => n + CHARMS[id].often, 0)
      const [id, level] = list.find(([id]) => (at -= CHARMS[id].often) < 0) || list.at(-1)
      gives[id] = level
      list = list.filter(([o]) => o !== id && !(CHARMS[o].one && CHARMS[o].one === CHARMS[id].one))
    }
    return Object.keys(gives).length ? { asks, pays: i + 1, gives } : null
  })
}
