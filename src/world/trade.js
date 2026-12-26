// What the villagers trade. Each deal: [what they take, how many, what they give, how many, how it is enchanted]. Emeralds are the money. Two deals for each rank: who trades with somebody more often gets to see more.
export const TRADES = {
  farmer: ['Farmer', ['wheat', 20, 'emerald', 1], ['emerald', 1, 'bread', 6], ['carrot', 15, 'emerald', 1], ['emerald', 1, 'apple', 4], ['potato', 15, 'emerald', 1], ['emerald', 1, 'pumpkin', 3], ['melon', 4, 'emerald', 1], ['emerald', 3, 'goldencarrot', 3], ['emerald', 8, 'goldenapple', 1], ['emerald', 10, 'diamond_hoe', 1, { efficiency: 3, fortune: 2 }]],
  smith: ['Smith', ['coal', 15, 'emerald', 1], ['emerald', 5, 'iron_helmet', 1], ['iron', 4, 'emerald', 1], ['emerald', 3, 'bucket', 1], ['emerald', 9, 'iron_chestplate', 1, { protection: 2 }], ['emerald', 5, 'shield', 1], ['diamond', 1, 'emerald', 1], ['emerald', 14, 'diamond_pickaxe', 1, { efficiency: 3, unbreaking: 2 }], ['emerald', 21, 'diamond_chestplate', 1, { protection: 3, unbreaking: 2 }], ['emerald', 18, 'diamond_sword', 1, { sharpness: 4, looting: 1 }]],
  mason: ['Mason', ['stone', 20, 'emerald', 1], ['emerald', 1, 'brick', 10], ['clay', 10, 'emerald', 1], ['emerald', 1, 'glass', 6], ['gold', 3, 'emerald', 1], ['emerald', 1, 'lamp', 2], ['quartz', 12, 'emerald', 1], ['emerald', 1, 'stonebricks', 8], ['emerald', 2, 'obsidian', 1], ['emerald', 1, 'quartzblock', 2]],
  fletcher: ['Fletcher', ['stick', 32, 'emerald', 1], ['emerald', 1, 'arrow', 16], ['flint', 10, 'emerald', 1], ['emerald', 2, 'bow', 1], ['string', 14, 'emerald', 1], ['emerald', 2, 'flint_and_steel', 1], ['feather', 24, 'emerald', 1], ['emerald', 8, 'bow', 1, { power: 2, unbreaking: 1 }], ['emerald', 16, 'bow', 1, { power: 4, punch: 1 }], ['emerald', 24, 'bow', 1, { power: 3, infinity: 1 }]],
  fisher: ['Fisher', ['string', 20, 'emerald', 1], ['emerald', 2, 'fishingrod', 1], ['cod', 8, 'emerald', 1], ['emerald', 2, 'boat', 1], ['salmon', 6, 'emerald', 1], ['emerald', 6, 'potion_breath', 1], ['kelp', 20, 'emerald', 1], ['emerald', 8, 'fishingrod', 1, { lure: 2, unbreaking: 2 }], ['emerald', 12, 'fishingrod', 1, { luckofthesea: 3, lure: 2 }], ['emerald', 16, 'iron_helmet', 1, { respiration: 3, protection: 2 }]],
  cleric: ['Cleric', ['rottenflesh', 24, 'emerald', 1], ['emerald', 1, 'redstone', 2], ['gold', 3, 'emerald', 1], ['emerald', 1, 'lapis', 1], ['redstone', 12, 'emerald', 1], ['emerald', 3, 'glowstone', 2], ['bone', 20, 'emerald', 1], ['emerald', 5, 'enderpearl', 1], ['emerald', 6, 'potion_healing', 1], ['emerald', 8, 'potion_regeneration', 1]],
  librarian: ['Librarian', ['paper', 24, 'emerald', 1], ['emerald', 3, 'bookshelf', 1], ['book', 4, 'emerald', 1], ['emerald', 1, 'lapis', 3], ['inksac', 5, 'emerald', 1], ['emerald', 2, 'map', 1], ['emerald', 5, 'clock', 1], ['emerald', 4, 'compass', 1], ['emerald', 24, 'enchanter', 1], ['emerald', 32, 'iron_pickaxe', 1, { mending: 1, unbreaking: 3 }]],
  butcher: ['Butcher', ['chicken', 14, 'emerald', 1], ['emerald', 1, 'cookedchicken', 6], ['porkchop', 7, 'emerald', 1], ['emerald', 1, 'cookedporkchop', 5], ['beef', 10, 'emerald', 1], ['emerald', 1, 'steak', 5], ['mutton', 7, 'emerald', 1], ['emerald', 1, 'cookedmutton', 6], ['leather', 6, 'emerald', 1], ['emerald', 7, 'leather_boots', 1, { featherfalling: 4 }]],
}
/** How well somebody knows a villager's trade: the name, and the experience with it that this takes. */
export const RANKS = [['Novice', 0], ['Apprentice', 10], ['Journeyman', 70], ['Expert', 150], ['Master', 250]]
export const rankOf = xp => RANKS.findLastIndex(([, from]) => xp >= from)
/** Which rank a deal takes, by its number in the list, and what it teaches. */
export const rankFor = n => (n - 1) >> 1
export const TEACHES = [2, 10, 20, 30, 30]
export const STOCK = 12, RESTOCK = 600   // how often a deal is made before they have to fetch more, and the seconds that takes them: twice a day

const any = list => list[Math.floor(Math.random() * list.length)]
const HELLO = {
  farmer: ['The wheat looks good this year', 'Hungry? I have fresh bread'], smith: ['Mind the sparks', 'Need steel? I have steel'], mason: ['Good stone, honest price', 'One brick after the other'], fletcher: ['Straight arrows, never bent', 'A good bow saves your boots'],
  fisher: ['The fish bite well in the rain', 'Smells like a storm'], cleric: ['Be well, traveller', 'Stay out of the dark'], librarian: ['Psst. I am reading', 'Fifteen shelves around a table. Trust me'], butcher: ['Fresh this morning', 'Bring me something to cook'],
}
export const hello = (job, who, night) => night ? any([`Go inside, ${who}. It is dark`, 'Did you hear that?']) : any([`Hello, ${who}!`, ...HELLO[job]])
export const cry = () => any(['Help! A monster!', 'Run!', 'Guard! Guard!'])
