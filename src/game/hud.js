// Hearts, hunger, armour, air and experience above the bar, and the chips of what works on us. Drawn anew only when something changed.
import { levelCost } from '../world/items.js'
import { CURSE, EFFECTS } from '../world/life.js'
import { icon } from './tiles.js'

const $ = id => document.getElementById(id)
const HEART = ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], FOOD = ['...###.', '..#####', '..#####', '..####.', '.o.#...', 'oo.....', '.o.....']
const PLATE = ['##...##', '#######', '#######', '.#####.', '.#####.', '.#####.', '.......'], AIR = ['..###..', '.#...#.', '#.o...#', '#.....#', '#.....#', '.#...#.', '..###..']
const TINT = { speed: '#7cc8f0', slowness: '#6a7a94', strength: '#d8443a', weakness: '#8a8a92', regeneration: '#f07ab0', poison: '#6ab84c', fireresistance: '#f0962c', waterbreathing: '#4a78d8', jumpboost: '#6ae08a', slowfalling: '#f0e6d2', resistance: '#b08a5a' }

/** What the curse mark does at that stage, in words. */
export const curseSays = n => `+${3 * CURSE.strength[n - 1]} damage, ${20 * CURSE.speed[n - 1]}% faster, ${20 * CURSE.resistance[n - 1]}% less damage taken`

/** spent(): how long until the curse mark can keep us alive again, '' if it can now. */
export function createHud(life, spent = () => '') {
  const canvas = $('stats'), g = canvas.getContext('2d'), chips = $('effects')
  let last = '', lastChips = '', blink = 0, wave = 0, hp = life.hp, shown = 0
  const stamp = (shape, x, y, color, from = 0, to = 7) => shape.forEach((row, j) => { for (let i = from; i < to; i++) if (row[i] !== '.') { g.fillStyle = row[i] === 'o' ? '#fff' : color; g.fillRect(x + i, y + j, 1, 1) } })
  const cell = (shape, x, y, color, full, rim = '#000', empty = '#33201e') => {   // full: 0, 1 or 2 halves
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) shape.forEach((row, b) => { for (let a = 0; a < 7; a++) if (row[a] !== '.') { g.fillStyle = rim; g.fillRect(x + a + i, y + b + j, 1, 1) } })
    stamp(shape, x, y, empty)
    if (full) shape === FOOD ? stamp(shape, x, y, color, full > 1 ? 0 : 4) : stamp(shape, x, y, color, 0, full > 1 ? 7 : 4)
    if (full && shape === HEART) { g.fillStyle = '#ffb8b0'; g.fillRect(x + 1, y + 1, 1, 1) }
  }
  return dt => {
    if (life.hp !== hp) { if (life.hp < hp) blink = 0.6; else wave = 1; hp = life.hp }
    blink = Math.max(0, blink - dt); wave = Math.max(0, wave - dt * 1.6)
    const armor = life.armor(), air = life.air < 15 ? Math.ceil(life.air / 1.5) : -1, on = Math.floor(blink * 8) % 2, hop = wave ? Math.floor((1 - wave) * 12) : -1, poor = life.hp <= 4 && !life.dead ? Math.floor(shown += dt * 8) : 0
    const heart = life.has('poison') ? '#8a9a2c' : '#e3241c', key = [life.hp, life.food, armor, air, on, hop, poor, life.xp, life.level, heart].join()
    if (key !== last) {
      last = key
      g.clearRect(0, 0, 184, 30)
      for (let i = 0; i < 10; i++) {
        const x = 2 + i * 8, right = 175 - i * 8, half = n => Math.max(0, Math.min(2, Math.ceil(n) - i * 2))
        cell(HEART, x, 12 - (hop === i) - (poor ? (poor * 7 + i * 5) % 3 >> 1 : 0), heart, half(life.hp), on ? '#fff' : '#000')
        cell(FOOD, right, 12, '#b8722e', half(life.food))
        if (armor) cell(PLATE, x, 2, '#d8dade', half(armor), '#000', '#3a3a3e')
        if (air > i) stamp(AIR, right, 2, '#8ac8f8')
      }
      g.fillStyle = '#000'; g.fillRect(1, 23, 182, 5)
      g.fillStyle = '#2c3a1c'; g.fillRect(2, 24, 180, 3)
      g.fillStyle = '#8ae83a'; g.fillRect(2, 24, Math.floor(180 * life.xp / levelCost(life.level)), 3)
      $('level').textContent = life.level || ''
    }
    const list = [...life.effects].map(([name, e]) => [name, `${EFFECTS[name]}${e.strength ? ` ${e.strength + 1}` : ''}`, `${Math.floor(e.left / 60)}:${String(Math.floor(e.left % 60)).padStart(2, '0')}`]), { curse } = life, chipKey = String([curse, curse && spent(), ...list])
    if (chipKey !== lastChips) {
      lastChips = chipKey
      const tag = (name, cls, ...kids) => { const e = document.createElement(name); if (cls) e.className = cls; e.append(...kids); return e }
      const mark = curse ? [tag('span', `curse c${curse}`, Object.assign(new Image(), { src: icon('cursemark'), alt: '' }), tag('div', '', tag('b', '', `Curse mark, stage ${curse}`), tag('small', '', curseSays(curse)), tag('small', '', curse < 3 ? `Stage ${curse + 1}: a fight brings you to ${CURSE.below[curse - 1] / 2} hearts` : 'It has spread all the way'), ...curse > 1 ? [tag('small', '', 'Fades when the fight is over')] : [], tag('small', '', 'Falls, fire and water do not count'), tag('small', '', spent() ? `It has saved your life. Again in 1 Minecraft day (${spent()})` : 'Saves your life once per Minecraft day: ready')))] : []
      chips.replaceChildren(...mark, ...list.map(([name, text, left]) => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = TINT[name]; s.append(i, `${text} ${left}`); return s }))
    }
  }
}
