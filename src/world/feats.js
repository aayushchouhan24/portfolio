// Achievements: what one can do here, and what one gets for it, once. The world decides and pays; the page shows how far one is, by the same rules.
import { ITEMS } from './items.js'
import { LORDS } from './lords.js'

const read = w => w.found.size, stat = key => w => w.stats[key] || 0, has = id => w => +w.known.has(id)
const slew = (...names) => w => names.filter(n => w.stats[`slew_${n}`]).length   // mobs.js notes it for whoever was near when a lord fell
const beat = (lord, name, item, ...gift) => ({ id: lord, name, text: `Defeat ${LORDS[lord].called}`, item, count: slew(lord), of: 1, gift })
/** item: its picture. count(who): how far they are, of: how far it takes. gift: [thing, how many, how far enchanted, how far worn]. story: for reading about Aayush. who: { stats, found, known }. */
export const FEATS = [
  { id: 'met', story: true, name: 'Nice to Meet You', text: 'Read one station about me', item: 'book', count: read, of: 1, gift: [['bread', 8], ['iron', 4]] },
  { id: 'friend', story: true, name: 'Getting to Know Me', text: 'Read 3 stations about me', item: 'map', count: read, of: 3, gift: [['iron_pickaxe', 1, 1]] },
  { id: 'half', story: true, name: 'Half the Story', text: 'Read 6 stations about me', item: 'bookshelf', count: read, of: 6, gift: [['diamond', 3], ['goldenapple', 2]] },
  { id: 'close', story: true, name: 'Almost Family', text: 'Read 9 stations about me', item: 'emerald', count: read, of: 9, gift: [['diamond_chestplate', 1, 1]] },
  { id: 'whole', story: true, name: 'The Whole Story', text: 'Read all 12 stations about me', item: 'elytra', count: read, of: 12, gift: [['diamond_sword', 1, 2], ['firework', 64], ['elytra', 1, 0, 216]] },
  { id: 'gate', name: 'Through the Gate', text: 'Visit my projects', item: 'enderpearl', count: stat('gate'), of: 1, gift: [['enderpearl', 4]] },
  { id: 'dig', name: 'Can You Dig It', text: 'Mine 100 blocks', item: 'stone_pickaxe', count: stat('mined'), of: 100, gift: [['torch', 32]] },
  { id: 'build', name: 'Home Sweet Home', text: 'Place 100 blocks', item: 'planks', count: stat('placed'), of: 100, gift: [['glass', 32], ['lantern', 4]] },
  { id: 'walk', name: 'Long Way Round', text: 'Walk 5000 blocks', item: 'iron_boots', count: stat('walked'), of: 5000, gift: [['apple', 16]] },
  { id: 'hunt', name: 'Monster Trouble', text: 'Defeat 20 creatures', item: 'bow', count: stat('killed'), of: 20, gift: [['arrow', 32]] },
  { id: 'shine', name: 'Diamonds!', text: 'Get a diamond', item: 'diamond', count: has('diamond'), of: 1, gift: [['lapis', 6]] },
  { id: 'charm', name: 'It Glows', text: 'Enchant something at the table', item: 'enchanter', count: stat('charmed'), of: 1, gift: [['lapis', 9]] },
  { id: 'far', name: 'New Land', text: 'Set foot on the big continent', item: 'boat', count: stat('far'), of: 1, gift: [['goldenapple', 1]] },
  { id: 'dug', name: 'X Marks the Spot', text: 'Open a buried treasure', item: 'chest', count: stat('treasure'), of: 1, gift: [['emerald', 6]] },
  { id: 'group', name: 'Better Together', text: 'Be in a party with somebody', item: 'poppy', count: stat('group'), of: 1, gift: [['apple', 8]] },
  beat('emberlord', 'Out Like a Candle', 'blazerod', ['scrap', 2], ['goldenapple', 1]),
  beat('firedragon', 'Too Hot to Handle', 'blazepowder', ['blazerod', 4], ['goldenapple', 1]),
  beat('frostdragon', 'Cold Feet', 'packedice', ['lapis', 12], ['goldenapple', 1]),
  beat('earthdragon', 'Solid Ground', 'emeraldblock', ['emerald', 8], ['goldenapple', 1]),
  { id: 'dragons', name: 'Dragon Tamer', text: 'Defeat all three dragons', item: 'stormwings', count: slew('firedragon', 'frostdragon', 'earthdragon'), of: 3, gift: [['stormwings', 1], ['rocket', 1]] },
  beat('thornking', 'Crown and Thorns', 'grimoire', ['grimoire', 1], ['emerald', 12]),
  beat('crocodile', 'Out of Business', 'sandfruit', ['sandfruit', 1], ['gold', 16], ['goldenapple', 2]),
  beat('shukaku', 'Sand in My Shoes', 'sandgourd', ['sandgourd', 1], ['gold', 16]),
  beat('blackbeard', 'Lights On', 'darkfruit', ['darkfruit', 1], ['shell', 2]),
  beat('redoni', 'Clipped Wings', 'pterafruit', ['pterafruit', 1], ['shell', 1], ['goldenapple', 1]),
  beat('blueoni', 'Iron Will', 'brachiofruit', ['brachiofruit', 1], ['shell', 1], ['goldenapple', 1]),
  beat('ogress', 'No Sweet Talk', 'soulfruit', ['soulfruit', 1], ['shell', 1], ['goldenapple', 1]),
  beat('shuten', 'The King Is Down', 'dragonfruit', ['dragonfruit', 1], ['shell', 2]),
  { id: 'oni', name: 'Peace on the Island', text: 'Defeat all four lords of Onigashima', item: 'shellbox', count: slew('redoni', 'blueoni', 'ogress', 'shuten'), of: 4, gift: [['shellbox', 1], ['netherite', 4]] },
  beat('thundergod', 'Calm After the Storm', 'thunderfruit', ['thunderfruit', 1], ['diamond', 6]),
]
export const giftOf = f => f.gift.map(([id, n]) => n > 1 ? `${n} x ${ITEMS[id].name}` : ITEMS[id].name).join(', ')
/** What reading on brings next: { more: how many stations, gift: as text, first: only the first of it }, or nothing. */
export const nextStory = found => { const f = FEATS.find(f => f.story && f.of > found.size); return f && { more: f.of - found.size, gift: giftOf(f), first: giftOf({ gift: f.gift.slice(0, 1) }) } }
