// What can be typed after a slash: a little for everybody, the rest for operators and for the admin page. Strangers type these: nothing in here may be believed.
import { ITEMS } from './items.js'
import { ROAM, H, W } from './land.js'
import { KINDS } from './mobs.js'

const TIMES = { day: 1000, noon: 6000, night: 13000, midnight: 18000 }, CROWD = 200   // no more creatures than this by command
export const SUMMON = Object.keys(KINDS).filter(k => !['copper', 'teller', 'villager', 'boat', 'bobber'].includes(k))
/** Name, what comes after it, what it does. */
export const COMMANDS = {
  help: ['', 'Lists the commands'],
  kill: ['', 'You die, and wake up where you live'],
  list: ['', 'Who is here'],
}
export const OPERATOR = {
  gamemode: ['<survival|creative|spectator> [player]', 'Changes how somebody plays'],
  give: ['<player> <item> [count]', 'Gives things'],
  clear: ['[player]', 'Empties a bag, all but the book and the ender chest'],
  tp: ['<player|x y z> [player|x y z]', 'Takes you there, or the first one to the second'],
  time: ['set <day|noon|night|midnight|0-24000>', 'Changes the time'],
  weather: ['<clear|rain>', 'Changes the weather'],
  summon: ['<creature> [x y z]', 'Makes a creature'],
  heal: ['[player]', 'Fills hearts and hunger'],
  say: ['<text>', 'Tells everybody something'],
  kill: ['[player]', 'Kills you, or somebody'],
  kick: ['<player>', 'Sends somebody out; they may come back'],
  ban: ['<player>', 'Sends somebody out for good; the admin page takes it back'],
}
/** Names with a space in them, put in quotes where somebody left those out; phones write curly ones. */
export function quoted(text, names) {
  const wide = names.filter(n => /^\w+( +\w+)+$/.test(n)).sort((a, b) => b.length - a.length)
  text = text.replace(/[\u201c\u201d]/g, '"')
  return wide.length ? text.replace(new RegExp(`"[^"]*"?|(?<!\\S)(?:${wide.join('|')})(?!\\S)`, 'gi'), m => m[0] === '"' ? m : `"${m}"`) : text
}
const plain = s => s.toLowerCase().replace(/^minecraft:/, '').replace(/[^a-z0-9]/g, '')
const NAMES = new Map(Object.values(ITEMS).flatMap(it => [[plain(it.name), it.id], [plain(it.id), it.id]]))
class Wrong extends Error {}
const wrong = text => { throw new Wrong(text) }

/** world: { game, players, place(p, pos), send(what, ...) }. staff: { kick(p), ban(p) }, where there is somebody to do it. */
export function createCommands({ game, players, place, mode: play, send, staff = {} }) {
  /** Somebody who is here, by name. Names are not theirs alone, so two of the same name are nobody. */
  function who(name, me) {
    if (!name || name === '@s') return me || wrong('Say which player')
    const found = players.filter(p => p.name.toLowerCase() === name.toLowerCase())
    return found.length > 1 ? wrong(`${found.length} players are called ${name}`) : found[0] || wrong(`Nobody here is called ${name}`)
  }
  const here = p => p.gone ? wrong(`${p.name} is not on the island right now`) : p.life.dead ? wrong(`${p.name} is dead right now`) : p.asleep ? wrong(`${p.name} is asleep right now`) : p
  /** Three numbers; ~ counts from where `from` stands. out: how far past the border it may lie. */
  const spot = (list, from, out = 0) => {
    if (list.length !== 3) wrong('A place is three numbers: x y z')
    const at = list.map((s, i) => { const m = /^(~?)(-?\d{0,4}(?:\.\d{1,3})?)$/.exec(s); if (!m || !m[1] && !m[2] || m[1] && !from) wrong(`${s} is not a number`); return +(m[2] || 0) + (m[1] ? from.toArray()[i] : /^-?\d+$/.test(m[2]) && i !== 1 ? 0.5 : 0) })
    return at.every(Number.isFinite) && at[0] > 0.5 - out && at[0] < W - 0.5 + out && at[2] > 0.5 - out && at[2] < W - 0.5 + out && at[1] >= 1 && at[1] < H + 30 ? at : wrong('That place is not on the island')
  }
  const DO = {
    help: (p, a, op) => Object.entries({ ...COMMANDS, ...(op ? OPERATOR : {}) }).map(([n, [args, text]]) => `/${n}${args && ` ${args}`}: ${text}`),
    list: () => `${players.length} here: ${players.map(p => p.name).join(', ')}`,
    kill(p, [name], op) { const o = here(op ? who(name, p) : p); o.life.kill(o === p ? 'gave up' : 'was killed by a command'); return o !== p && `${o.name} died` },
    gamemode(p, [mode, name]) {
      const to = new Map([['survival', 'survival'], ['s', 'survival'], ['0', 'survival'], ['creative', 'creative'], ['c', 'creative'], ['1', 'creative'], ['spectator', 'spectator'], ['sp', 'spectator'], ['3', 'spectator']]).get(mode) || wrong('Survival, creative or spectator?'), o = who(name, p)
      if (o.soar) wrong(`${o.name} is flying right now`)
      play(o, to)
      return `${o.name} plays in ${to} mode`
    },
    give(p, [name, item, count = '1']) {
      const o = here(who(name, p)), id = NAMES.get(plain(item || '')) || wrong(`There is no ${item || 'such thing'}`), n = +count
      if (!Number.isInteger(n) || n < 1 || n > 2304) wrong('How many? 1 to 2304')
      let got = 0, over = 0
      while (got < n && !over) { const s = { id, n: Math.min(n - got, ITEMS[id].max) }; got += s.n; over = o.take(s) }
      if (over) o.drop({ id, n: over })   // the bag is full: the rest of this stack falls at their feet, and no more come
      return `${o.name} got ${got} ${ITEMS[id].name}`
    },
    clear(p, [name]) { const o = who(name, p); if (o.box) o.shut(); o.slots.forEach((s, i) => { if (s && !['guide', 'enderchest', 'map'].includes(s.id)) o.slots[i] = null }); return `${o.name} carries nothing any more` },
    tp(p, a) {
      const number = s => /^[~\d.-]+$/.test(s || ''), first = number(a[0]) ? p || wrong('Say which player') : who(a[0]), rest = number(a[0]) ? a : a.slice(1), one = rest.length ? first : p || wrong('Where to?')
      const to = rest.length ? number(rest[0]) ? spot(rest, one.me.pos, ROAM) : here(who(rest.join(' '))).me.pos.toArray() : here(first).me.pos.toArray()
      here(one); if (one.box) one.shut(); one.busy = one.mine = null; place(one, to)
      return `${one.name} is at ${to.map(n => Math.floor(n)).join(' ')}`
    },
    time(p, [set, t]) { const n = TIMES[t] ?? (/^\d+$/.test(t || '') ? +t : -1); if (set !== 'set' || n < 0 || n > 24000) wrong('/time set day, noon, night, midnight or 0 to 24000'); game.sky.time = n % 24000 / 24000; return `The time is ${t}` },
    weather(p, [w]) { if (!['clear', 'rain'].includes(w)) wrong('Clear or rain?'); if (game.sky.raining !== (w === 'rain')) game.sky.next = 0; return w === 'rain' ? 'It begins to rain' : 'The sky clears up' },
    summon(p, [kind, ...at]) {
      if (!SUMMON.includes(kind)) wrong(`Creatures: ${SUMMON.join(', ')}`)
      if (game.mobs.list.length >= CROWD) wrong('There are too many creatures already')
      const to = at.length ? spot(at, p?.me.pos) : here(p || wrong('Say where: x y z')).me.pos.toArray()
      game.mobs.add(kind, ...to); return `A ${kind} is here`
    },
    heal(p, [name]) { const o = here(who(name, p)); Object.assign(o.life, { hp: 20, food: 20, sat: 20, fire: 0, air: 15 }); return `${o.name} is well` },
    say(p, a) { const text = a.join(' ').replace(/[^\p{L}\p{N}\p{P}\p{Zs}\p{S}]/gu, '').slice(0, 160).trim() || wrong('Say what?'); send('line', `[${p ? p.name : 'Aayush'}] ${text}`, 1) },
    kick(p, [name]) { const o = who(name || wrong('Say which player')); (staff.kick || wrong('You are alone here'))(o); return `${o.name} was sent out` },
    ban(p, [name]) { const o = who(name || wrong('Say which player')); if (o === p) wrong('Not yourself'); (staff.ban || wrong('You are alone here'))(o); return `${o.name} was sent out for good` },
  }
  /** p: who types, or null for the admin page. Returns the answer, as lines. */
  return function run(p, text) {
    const [name = '', ...a] = (quoted(String(text).slice(0, 200), players.map(p => p.name)).trim().replace(/^\//, '').match(/"[^"]*"|\S+/g) || []).map(s => s.replace(/^"|"$/g, '')), op = !p || p.op, known = o => Object.hasOwn(o, name)
    try {
      if (!known(COMMANDS) && !(op && known(OPERATOR))) return [known(OPERATOR) ? 'Only operators can do that' : `There is no /${name.slice(0, 20)}. /help lists what there is`]
      return [DO[name](p, a, op)].flat().filter(Boolean)
    } catch (e) { if (e instanceof Wrong) return [e.message]; throw e }
  }
}
