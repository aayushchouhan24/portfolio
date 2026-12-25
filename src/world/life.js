// Being alive: hearts, hunger, air, fire, effects, experience. No picture in here.
import { ITEMS, WORN, levelCost, wear } from './items.js'
import { SPARE } from './knock.js'

export const EFFECTS = { speed: 'Speed', slowness: 'Slowness', strength: 'Strength', weakness: 'Weakness', regeneration: 'Regeneration', poison: 'Poison', fireresistance: 'Fire resistance', waterbreathing: 'Water breathing', jumpboost: 'Jump boost', slowfalling: 'Slow falling', resistance: 'Resistance' }
const BARE = new Set(['fell', 'drowned', 'starved', 'poisoned', 'suffocated', 'fell out of the world', 'burned'])   // armour does not help
// what the chat says when somebody dies, where it is not the cause itself
const TOLD = { fell: 'fell from a high place', starved: 'starved to death', poisoned: 'died of poison', suffocated: 'suffocated in a wall', burned: 'burned to death', 'swam in lava': 'tried to swim in lava', 'stood in the fire': 'went up in flames' }
export const obituary = (name, cause) => `${name} ${TOLD[cause] || cause}`
const FULL = { hp: 20, food: 20, sat: 5, tired: 0, air: 15, fire: 0, dead: null }

/** slots: our things; 36 to 39 are worn. on: { hurt(from, amount, cause), die(cause), broke(), level() } */
export function createLife(slots, on) {
  let safe = 0, heal = 0, starve = 0, breath = 0
  const life = {
    ...FULL, xp: 0, level: 0, god: false, effects: new Map(),   // god: creative mode, only for operators and whom they put there: only the void hurts; effects: name -> { left, strength, tick }
    armor: () => WORN.reduce((n, _, i) => n + (slots[36 + i] ? ITEMS[slots[36 + i].id].armor.points : 0), 0),
    /** Strength of an effect, 1 and up; 0 if it is not there. */
    has: name => (life.effects.get(name)?.strength ?? -1) + 1,
    effect(name, seconds, strength = 0) {
      const now = life.effects.get(name)
      if (!now || now.strength < strength || now.left < seconds) life.effects.set(name, { left: seconds, strength, tick: 0 })
    },
    /** Hurts us, unless we were hurt just now. from: where it came from, for the push. Returns whether it did. */
    hurt(amount, cause, from) {
      if (life.dead || safe > 0 || amount <= 0 || life.god && cause !== 'fell out of the world') return false
      if (life.has('fireresistance') && /burned|lava|fire/.test(cause)) return false
      if (!BARE.has(cause)) {
        amount *= 1 - Math.min(20, life.armor()) * 0.04
        for (let i = 36; i < 40; i++) amount *= 1 - 0.03 * (slots[i]?.up || 0)
        for (let i = 36; i < 40; i++) if (wear(slots, i)) on.broke()
      }
      amount *= Math.max(0, 1 - 0.2 * life.has('resistance'))
      if (amount < 0.05) return false
      life.hp = Math.max(0, life.hp - Math.max(0.5, Math.round(amount * 2) / 2))
      life.tired += 0.1
      safe = SPARE
      on.hurt(from, amount, cause)
      if (!life.hp) { life.dead = cause; on.die(cause) }
      return true
    },
    /** Whatever they wear, and in any mode. */
    kill(cause) { if (life.dead) return; life.hp = 0; life.dead = cause; on.die(cause) },
    eat({ eat: [food, sat], effects = [], cures }) {
      if (cures) life.effects.clear()
      life.food = Math.min(20, life.food + food)
      life.sat = Math.min(life.food, life.sat + sat)
      for (const [name, seconds, strength, chance] of effects) if (Math.random() < chance) life.effect(name, seconds, strength)
    },
    gain(points) {
      life.xp += points
      while (life.xp >= levelCost(life.level)) { life.xp -= levelCost(life.level++); on.level() }
    },
    /** around: { head: 'water' | 'solid' | '', lava, fire, water, deep }. */
    update(dt, { head, lava, fire, water, deep }) {
      if (life.dead) return
      safe -= dt
      if (life.god) { life.tired = life.fire = 0; life.air = 15; if (deep) life.hurt(4, 'fell out of the world'); return }
      for (const [name, e] of life.effects) {
        e.tick += dt
        const every = name === 'regeneration' ? 2.5 / 2 ** e.strength : name === 'poison' ? 1.25 / 2 ** e.strength : Infinity
        if (e.tick >= every) { e.tick -= every; if (name === 'regeneration') life.hp = Math.min(20, life.hp + 1); else if (life.hp > 1) life.hurt(1, 'poisoned') }
        if ((e.left -= dt) <= 0) life.effects.delete(name)
      }
      // food goes as we work, and gives hearts back
      while (life.tired >= 4) { life.tired -= 4; if (life.sat > 0) life.sat = Math.max(0, life.sat - 1); else life.food = Math.max(0, life.food - 1) }
      const quick = life.food === 20 && life.sat > 0
      heal = life.hp < 20 && life.food >= 18 ? heal + dt : 0
      if (heal >= (quick ? 0.5 : 4)) { heal = 0; life.hp = Math.min(20, life.hp + 1); life.tired += 6 }
      starve = life.food ? 0 : starve + dt
      if (starve >= 4) { starve = 0; if (life.hp > 1) life.hurt(1, 'starved') }
      if (head === 'water' && !life.has('waterbreathing')) {
        life.air = Math.max(0, life.air - dt)
        if (!life.air && (breath += dt) >= 1) { breath = 0; life.hurt(2, 'drowned') }
      } else { life.air = Math.min(15, life.air + dt * 6); breath = 0 }
      if (head === 'solid') life.hurt(1, 'suffocated')
      if (lava) { life.hurt(4, 'swam in lava'); life.fire = 15 } else if (fire) { life.hurt(1, 'stood in the fire'); life.fire = Math.max(life.fire, 3) }
      if (water) life.fire = 0
      if (life.fire > 0) { const before = Math.ceil(life.fire); life.fire -= dt; if (Math.ceil(life.fire) < before) life.hurt(1, 'burned') }
      if (deep) life.hurt(4, 'fell out of the world')
    },
    /** Alive again. Returns the experience left behind. */
    revive() {
      const lost = Math.min(100, life.level * 7)
      Object.assign(life, FULL, { xp: 0, level: 0 })
      life.effects.clear()
      safe = 2
      return lost
    },
  }
  return life
}
