// What Goku explains: the far islands, who rules them, every power and the best armour. And the page with all the powers, which is in the menu as well.
import { make } from './make.js'
import { ITEMS, RECIPES } from '../world/items.js'
import { LESSON, PEOPLE_BEATEN } from '../world/tale.js'
import { CURSE } from '../world/life.js'
import { LORDS } from '../world/lords.js'
import { cover, icon } from './tiles.js'
import { face, whole } from './faces.js'

const pic = (id, cls = '') => Object.assign(new Image(), { src: icon(id), alt: '', className: cls, draggable: false }), key = text => make('kbd', '', text)
const GROUPS = [['Bosses leave these', ['thunderfruit', 'dragonfruit', 'darkfruit', 'sandfruit', 'pterafruit', 'brachiofruit', 'soulfruit', 'grimoire', 'sandgourd']], ['Fruits of the pirates', Object.keys(ITEMS).filter(id => ITEMS[id].once)], ['Forbidden', ['cursemark', 'clonescroll']], ['Armour', ['stormwings', 'storm_chestplate', 'storm_curseplate']]]
const HUES = { thunderfruit: '#8fc4ff', dragonfruit: '#5a8cff', darkfruit: '#a06af0', sandfruit: '#e8b860', pterafruit: '#ff7a3a', brachiofruit: '#8ad85a', soulfruit: '#ff9ad0', grimoire: '#7ae0a0', sandgourd: '#d8a860', flamefruit: '#ff8a3a', icefruit: '#8adcff', sparkfruit: '#ffe05a', smilefruit: '#ffb04a', ancientfruit: '#8ac860', bladefruit: '#c8d4e4', thornfruit: '#e07aa8', waxfruit: '#f4ead0', bombfruit: '#ff6a4a', kilofruit: '#ffd84a', molefruit: '#c89a6a', handfruit: '#ff9ac8', stormwings: '#8fc4ff', storm_chestplate: '#8fc4ff', cursemark: '#a03aff', clonescroll: '#ff9a3a', storm_curseplate: '#a03aff' }
/** Things of the last chapter. Until it is open to somebody they cannot even read the names, and where they come from nobody ever says. */
const FORBIDDEN = new Set(['cursemark', 'clonescroll', 'storm_curseplate']), RUNES = 'ABCDEFGHJKLMNOPRSTUVXYZabcdefghkmnopqrsuvxyz0123456789#%&?!$'
const knows = (game, id) => !FORBIDDEN.has(id) || game.missions?.oro > 0 || PEOPLE_BEATEN.every(n => game.stats?.[`slew_${n}`] > 0)
/** A text nobody can read: other letters all the time, as long as it is on the page. */
function scrambled(tag, cls, long) {
  const e = make(tag, `${cls} scrambled`), roll = () => { e.textContent = Array.from({ length: long }, (_, i) => i % 9 === 8 ? ' ' : RUNES[Math.floor(Math.random() * RUNES.length)]).join('') }; roll(); e.ariaLabel = 'Unknown'
  let seen = false; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = setInterval(() => { seen ||= e.isConnected; if (seen && !e.isConnected) clearInterval(t); else roll() }, 80); setTimeout(() => { if (!seen) clearInterval(t) }, 5000) }
  return e
}

/** The crafting grid, filled, with what comes out of it and where its parts are from. */
export function recipeOf(id) {
  const { shape } = RECIPES.find(r => r.id === id), all = shape.flat(), count = {}; for (const o of all) if (o) count[o] = (count[o] || 0) + 1
  const from = { stormwings: 'Beat all 3 dragons, not only one', diamondblock: '9 diamonds each', goldblock: '9 gold ingots each', netheriteblock: '9 netherite ingots each', storm_chestplate: 'With your storm wings in it', blazerod: 'Blazes drop them', enderpearl: 'Endermen drop them' }
  return make('div', 'forge',
    make('div', 'grid', ...all.map((o, i) => { const s = make('i', '', ...(o ? [pic(o)] : [])); s.style.setProperty('--n', i); return s })), make('b', 'to', '\u25b6'), make('i', 'made', pic(id)),
    make('ul', '', ...Object.entries(count).map(([o, n]) => make('li', '', pic(o), make('b', '', `${n} x ${ITEMS[o].name}`), make('span', '', from[o] || '')))))
}

const bar = (cls, title, n, of, says) => { const b = make('p', `bar ${cls}`, make('span', '', title), make('i'), make('b', '', says)); b.style.setProperty('--k', Math.min(1, n / of)); return b }
/** One thing a power can do: its key, what it does, and three bars. */
function act(o, name, button) {
  const deals = [...o.hits.matchAll(/(\d+) \+ \d+%/g)].reduce((n, [, k]) => n + +k, 0) * +(/of (\d+) swords|(\d+) times/.exec(o.hits)?.slice(1).find(Boolean) || 1)
  return make('div', 'act', make('h4', '', key(button), name), make('p', '', o.text), bar('hit', 'Damage', deals, 28, o.hits.replace('Damage: ', '')), ...(o.holds ? [bar('hold', 'Holds', o.holds, 11, `${o.holds} s`)] : []), ...(o.every ? [bar('rest', 'Cooldown', o.every, 60, `${o.every} s`)] : []))
}

/** The three stages of the curse mark. */
const stages = () => ['It lies on your neck and arm.', 'It spreads over your whole body, and your eyes change.', 'Your skin turns dark, and two hands grow out of your back.'].map((text, i) => {
  const [two, three] = CURSE.below, when = [`More than ${two / 2} hearts`, `${two / 2} hearts or less`, `${three / 2} hearts or less`][i]
  return make('div', 'act', make('h4', '', key(`Stage ${i + 1}`), when), make('p', '', text), bar('hit', 'Damage', CURSE.strength[i], 3, `+${3 * CURSE.strength[i]} on every blow`), bar('hold', 'Speed', CURSE.speed[i], 3, `${20 * CURSE.speed[i]}% faster`), bar('rest', 'Shield', CURSE.resistance[i], 2, `${20 * CURSE.resistance[i]}% less damage`))
})

/** All the powers there are: a picture for each, and whatever one chooses in full. */
export function powersPage(game, touch) {
  const R = touch ? 'Gold 1' : 'R', X = touch ? 'Gold 2' : 'X', full = make('section', 'power'), pick = []
  const show = id => {
    for (const b of pick) b.ariaPressed = b.of === id
    full.style.setProperty('--hue', HUES[id])
    if (!knows(game, id)) { full.replaceChildren(make('header', 'sealed', make('i', '', pic(id)), make('div', '', scrambled('h3', '', ITEMS[id].name.length), make('p', '', 'Nobody will tell you what this is. Not yet.'))), scrambled('p', 'how', 52), scrambled('p', 'how', 44), scrambled('p', 'how', 61)); full.scrollTop = 0; return }
    const it = ITEMS[id], best = ITEMS[`true${id}`] || it, { power } = best, head = make('header', '', make('i', '', pic(id)), make('div', '', make('h3', '', best.name), make('p', '', it.from ? `From: ${it.from}` : 'Nobody says where it comes from')))
    const how = it.once ? [make('p', 'how', make('b', '', it.name), ' drops 6 times in 10. Right click: it does the first attack once and is gone.'), make('p', 'how best', make('b', '', best.name), ' drops once in 100. Eat it and you keep both attacks for good.')]
      : power?.eaten ? [make('p', 'how best', 'Right click to eat it. It stays, and you have both attacks for good.')] : id === 'grimoire' ? [make('p', 'how best', 'Works in either hand, together with a fruit you have eaten.')] : id === 'sandgourd' ? [make('p', 'how best', 'On your back its sand stops what would hurt you, until it is spent.')]
        : id === 'clonescroll' ? [make('p', 'how best', 'Works in your left hand only. It never wears out.')] : id === 'cursemark' ? [make('p', 'how best', 'Put it into any armour slot, your other hand, on your back or with your powers. The less health you have, the further it spreads.'), make('p', 'how', 'Stage 1 is always there. Only blows in a fight wake stages 2 and 3: no fall, fire, lava or water. 12 s after the last blow they wear off. Once per Minecraft day (10 minutes) the mark keeps you alive when you would die.')] : id === 'storm_curseplate' ? [make('p', 'how best', 'The storm chestplate with the curse mark in it: 10 armour, 4 toughness, wings, and all three stages of the mark. Your other slots stay free. It never wears out.')] : [make('p', 'how best', id === 'stormwings' ? 'Goes on your back, over a chestplate. Jump twice to fly. It never wears out.' : 'Netherite armour and storm wings in one: 8 armour, 3 toughness. Jump twice to fly. It never wears out and can be enchanted.')]
    const [one, two] = power?.eaten || touch && id === 'clonescroll' ? [R, X] : ['Right click', 'Double right click']
    full.replaceChildren(head, ...how, ...(power ? [make('div', 'acts', act(power, power.short || 'Burst', touch && one !== R ? 'Use' : one), ...(power.second ? [act(power.second, power.second.short, touch && one !== R ? 'Use twice' : two)] : []))] : id === 'cursemark' ? [make('div', 'acts', ...stages())] : /^storm_/.test(id) ? [recipeOf(id)] : [])); full.scrollTop = 0
  }
  const list = make('nav', '', ...GROUPS.flatMap(([title, ids]) => [make('h3', '', title), make('div', '', ...ids.map(id => { const b = make('button', '', pic(id)); b.type = 'button'; b.of = id; b.ariaLabel = b.title = knows(game, id) ? ITEMS[id].name : '???'; b.classList.toggle('sealed', !knows(game, id)); b.style.setProperty('--hue', HUES[id]); b.onclick = () => { game.sfx('click', 0.5); show(id) }; pick.push(b); return b }))]))
  show('thunderfruit')
  return make('div', 'powers wide', list, full)
}

/** The light behind him: rays and rings in large dots, on the grass he stands on. */
function rays() {
  const W = 50, H = 110, c = Object.assign(document.createElement('canvas'), { width: W, height: H, className: 'rays', ariaHidden: 'true' }), g = c.getContext('2d')
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = x - 24.5, b = y - 68, far = Math.hypot(a, b * 0.72), ray = Math.floor((Math.atan2(b, a) + Math.PI) / Math.PI * 14) & 1
    g.fillStyle = far < 13 ? '#fff0a8' : far < 19 ? '#ffd95a' : far < 25 ? ray ? '#ffc03c' : '#ffad2c' : ray ? '#ff9a2a' : '#ee7a16'; g.fillRect(x, y, 1, 1)
  }
  return c
}
/** Goku's window: he stands on the left and talks, what he talks about is on the right. */
export function lesson(go, game, touch) {
  const button = (text, act, cls) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = () => { game.sfx('click', 0.6); act() }; return b }
  const boss = (name, where, ...gifts) => { const { title, hue } = LORDS[name], c = make('li', game.stats[`slew_${name}`] ? 'has' : '', face(name), make('div', '', make('b', '', title), make('span', '', where)), make('div', 'gifts', ...gifts.map(id => pic(id)))); c.style.setProperty('--hue', `rgb(${(hue || [1, 0.5, 0.2]).map(v => Math.round(v * 255))})`); return c }
  const step = (n, art, title, text) => { const s = make('li', '', make('div', 'art', ...art), make('b', '', title), make('span', '', text)); s.style.setProperty('--n', n); return s }
  // the dragons are one task: each alone gives no wings
  const trio = () => {
    const beaten = ['firedragon', 'frostdragon', 'earthdragon'].filter(d => game.stats[`slew_${d}`]).length
    return make('li', 'trio', make('h3', '', 'Beat ALL 3 dragons to get the storm wings'), make('ul', '', boss('firedragon', 'Ember Wastes'), boss('frostdragon', 'Drum Island'), boss('earthdragon', 'Elf Forest')), make('b', 'to', '\u25b6'), make('div', 'prize', pic('stormwings'), make('b', '', 'Storm wings'), make('span', '', beaten === 3 ? 'All 3 beaten' : `${beaten} of 3 beaten`)))
  }
  const STAGE = {
    map() {
      const m = game.chart(() => {}), way = (id, name, text) => make('li', '', pic(id), make('b', '', name), make('span', '', text)); m.inert = true
      return make('div', 'world', m, make('ul', '', way('boat', 'By boat', 'Five planks make one. Slow, but anybody can do it.'), way('elytra', 'On wings', 'Read all twelve stations about Aayush for your first pair.'), way('enderpearl', 'Up to Skypiea', 'A strong wind goes up beside the Old Swamp. Step into it.')))
    },
    bosses: () => make('ul', 'bosses', boss('thundergod', 'Skypiea', 'thunderfruit'), boss('blueoni', 'Onigashima', 'brachiofruit'), boss('redoni', 'Onigashima', 'pterafruit'), boss('ogress', 'Onigashima', 'soulfruit'), boss('shuten', 'Onigashima', 'dragonfruit'), boss('blackbeard', 'Hachinosu', 'darkfruit'), boss('crocodile', 'Alabasta', 'sandfruit'), boss('shukaku', 'Alabasta', 'sandgourd'), boss('thornking', 'Elf Forest', 'grimoire'), trio()),
    eat: () => make('ol', 'steps', step(0, [pic('dragonfruit')], 'Win it', 'A boss gives it to you'), step(1, [pic('dragonfruit'), key(touch ? 'Use' : 'Right click')], 'Eat it', 'It goes into its own slot'), step(2, [key(touch ? 'Gold 1' : 'R')], 'First attack', 'It hits where you look'), step(3, [key(touch ? 'Gold 2' : 'X')], 'Second attack', 'It has a cooldown of its own')),
    powers: () => powersPage(game, touch),
    armour: () => make('div', 'forges', make('h3', '', ITEMS.storm_chestplate.name), recipeOf('storm_chestplate'), ...(knows(game, 'storm_curseplate') ? [make('h3', '', ITEMS.storm_curseplate.name), recipeOf('storm_curseplate')] : [scrambled('h3', '', ITEMS.storm_curseplate.name.length), make('p', '', 'There is one that is better still. I am not allowed to talk about it.')])),
    fight: () => make('ol', 'steps', step(0, touch ? [pic('iron_boots')] : [key('C')], 'Dodge', touch ? 'Step aside when he raises his arms' : 'Press it as the blow comes'), step(1, [pic('diamond_sword')], 'Come close', 'From far away you do half the damage'), step(2, [face('goku'), face('naruto')], 'Bring friends', 'Make a party in the menu'), step(3, [pic('goldenapple')], 'Eat well', 'Golden apples save lives')),
  }
  const line = make('p', 'says'), stage = make('div', 'stage'), title = make('h2'), dots = make('nav', 'tabs', ...LESSON.map((l, i) => { const b = button(l.short, () => turn(i)); b.prepend(pic(['map', 'thunderfruit', 'smilefruit', 'grimoire', 'storm_chestplate', 'diamond_sword'][i])); return b })), back = button('Back', () => turn(at - 1)), next = button('Next', () => at === LESSON.length - 1 ? go() : turn(at + 1), 'main')
  let at = -1, typing = 0, told = 0, pace = 2
  const turn = i => {
    at = Math.max(0, Math.min(LESSON.length - 1, i)); const { title: name, shows, says } = LESSON[at]
    title.textContent = name; stage.className = `stage on-${shows}`; stage.replaceChildren(STAGE[shows]()); stage.scrollTop = 0; back.disabled = !at; next.textContent = at === LESSON.length - 1 ? 'Let\'s go!' : 'Next'
    ;[...dots.children].forEach((b, k) => { b.ariaPressed = k === at })
    clearInterval(typing); line.ariaLabel = says; pace = 2; told = matchMedia('(prefers-reduced-motion: reduce)').matches ? says.length : 0; line.textContent = says.slice(0, told)
    // he speaks, and the words appear as fast as he says them; without sound they just appear
    const page = at; game.sfx.speech?.(`v.goku.l${at}`).then(long => { if (long && page === at) pace = (says.length - told) / (long / 0.024) })
    let seen = false; typing = setInterval(() => {   // it goes on until the window is closed, to silence him then
      seen ||= line.isConnected; if (seen && !line.isConnected) { clearInterval(typing); game.sfx.speech?.(); return }
      if (told < says.length) line.textContent = says.slice(0, Math.ceil(told += pace))
    }, 24)
  }
  line.onclick = () => { told = LESSON[at].says.length; line.textContent = LESSON[at].says }   // impatient: the whole line at once
  turn(0)
  const box = make('div', 'lesson', make('aside', '', rays(), ...Array.from({ length: 9 }, (_, i) => { const s = make('i', 'spark'); s.style.setProperty('--n', i); return s }), whole('goku'), make('i', 'ground')), make('main', '', make('header', '', title, dots), stage), make('footer', '', face('goku'), make('div', '', make('b', '', 'Goku'), line), make('div', '', button('Close', () => go()), back, next)))
  for (const [name, tile, shade] of [['--dirt', 'dirt', 0.72], ['--grass', 'grassSide', 0]]) box.style.setProperty(name, cover(tile, shade))
  box.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (by) turn(at + by) })
  return box
}
