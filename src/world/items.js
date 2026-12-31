// The rules of survival as plain data: things, what breaks into what, recipes, and how stacks move. No picture, no page, so node can test it.
import { BLOCKS, FACING, FAKES, ID } from './land.js'

// ---- things. A stack is { id, n, wear }. max: how many in one slot. art: its tile, if it is not a block.
export const ITEMS = {}
const thing = (id, name, more = {}) => { ITEMS[id] = { id, name, max: 64, art: id, ...more } }
const block = (id, name, more) => thing(id, name, { block: ID[id], art: null, ...more })   // more.block: when it goes by another name
block('grass', 'Grass block'); block('dirt', 'Dirt'); block('stone', 'Stone'); block('cobblestone', 'Cobblestone'); block('sand', 'Sand'); block('snow', 'Snow block')
block('log', 'Log', { fuel: 15 }); block('planks', 'Planks', { fuel: 15 }); block('leaves', 'Leaves'); block('brick', 'Bricks'); block('glass', 'Glass'); block('lamp', 'Lamp'); block('wool', 'Wool', { fuel: 5 })
block('ironore', 'Iron ore', { block: ID.iron }); block('goldore', 'Gold ore', { block: ID.gold }); block('diamondore', 'Diamond ore', { block: ID.diamond }); block('emeraldore', 'Emerald ore', { block: ID.emerald })
block('obsidian', 'Obsidian'); block('gravel', 'Gravel'); block('tnt', 'TNT'); block('faketnt', 'Dud bomb'); block('rooftile', 'Green roof tile'); block('roofslab', 'Green roof slab'); block('brickslab', 'Brick slab'); block('cyanslab', 'Cyan slab'); block('redplaster', 'Red plaster'); block('claytile', 'Clay roof tile'); block('clayslab', 'Clay roof slab'); block('darkplanks', 'Dark planks', { fuel: 15 }); block('cliffstone', 'Cliff stone'); block('carvedstone', 'Carved stone'); block('bookshelf', 'Bookshelf', { fuel: 15 })
for (const [id, name] of [['lilac', 'Lilac wool'], ['purple', 'Purple wool'], ['red', 'Red wool'], ['orange', 'Orange wool'], ['yellow', 'Yellow wool'], ['lime', 'Lime wool'], ['blue', 'Blue wool'], ['cyan', 'Cyan wool'], ['black', 'Black wool'], ['gray', 'Gray wool'], ['skinny', 'Sand wool'], ['brown', 'Brown wool'], ['pink', 'Pink wool'], ['cherry', 'Cherry leaves'], ['needles', 'Pine needles'], ['stonebricks', 'Stone bricks'], ['stoneslab', 'Stone slab'], ['neon', 'Neon block'], ['neonpink', 'Pink neon block']]) block(id, name)
block('enderchest', 'Ender chest'); thing('guide', 'Aayush’s book', { max: 1 })
block('table', 'Crafting table', { fuel: 15 }); block('furnace', 'Furnace'); block('chest', 'Chest', { fuel: 15 })
block('clay', 'Clay'); block('sandstone', 'Sandstone'); block('ice', 'Ice'); block('deepslate', 'Deepslate'); block('cobbleddeepslate', 'Cobbled deepslate'); block('copperore', 'Copper ore', { block: ID.copper }); block('redstoneore', 'Redstone ore', { block: ID.redstone }); block('lapisore', 'Lapis lazuli ore', { block: ID.lapis })
// solid blocks of what comes out of the ground: [made of, name, seconds, level of the pickaxe]
const SOLID = [['iron', 'Block of iron', 5, 1], ['gold', 'Block of gold', 3, 2], ['diamond', 'Block of diamond', 5, 2], ['emerald', 'Block of emerald', 5, 2], ['redstone', 'Block of redstone', 5, 0], ['lapis', 'Block of lapis lazuli', 3, 1], ['copper', 'Block of copper', 3, 1], ['coal', 'Block of coal', 5, 0], ['rawiron', 'Block of raw iron', 5, 1], ['rawcopper', 'Block of raw copper', 5, 1], ['rawgold', 'Block of raw gold', 5, 2], ['netherite', 'Block of netherite', 50, 3]]
for (const [of, name] of SOLID) block(`${of}block`, name, of === 'coal' ? { fuel: 800 } : {})
for (const [real, name] of FAKES) block(`fake${real.toLowerCase()}`, name)   // no recipe, no furnace and no villager takes these
block('cactus', 'Cactus'); block('pumpkin', 'Pumpkin'); block('melon', 'Melon'); block('snowlayer', 'Snow'); block('sponge', 'Sponge'); block('wetsponge', 'Wet sponge'); block('lantern', 'Lantern')
for (const [id, name, at = id] of [['fence', 'Oak fence'], ['gate', 'Oak fence gate'], ['stairs', 'Oak stairs'], ['slab', 'Oak slab'], ['trapdoor', 'Oak trapdoor'], ['sign', 'Oak sign']]) block(id, name, { block: ID[at], fuel: 15 })
block('bed', 'Bed', { block: ID.beda, art: 'bedItem', max: 1 })
for (const [id, name, art = id] of [['torch', 'Torch'], ['campfire', 'Campfire'], ['ladder', 'Ladder'], ['poppy', 'Poppy'], ['dandelion', 'Dandelion'], ['sapling', 'Oak sapling'], ['sugarcane', 'Sugar cane', 'cane'], ['vine', 'Vines'], ['deadbush', 'Dead bush'], ['cobweb', 'Cobweb']]) block(id, name, { art })
block('door', 'Door', { block: ID.doora, art: 'doorItem', fuel: 10 })
thing('stick', 'Stick', { fuel: 5 }); thing('coal', 'Coal', { art: 'coalLump', fuel: 80 }); thing('charcoal', 'Charcoal', { art: 'coalLump', fuel: 80 })
thing('iron', 'Iron ingot', { art: 'ironIngot' }); thing('gold', 'Gold ingot', { art: 'goldIngot' }); thing('diamond', 'Diamond', { art: 'gem' }); thing('emerald', 'Emerald', { art: 'greenGem' }); thing('flint', 'Flint')
// pours: what a full bucket holds, back: what is left when it is used up
thing('bucket', 'Bucket', { max: 16 }); thing('waterbucket', 'Water bucket', { max: 1, pours: ID.water, back: 'bucket' }); thing('lavabucket', 'Lava bucket', { max: 1, pours: ID.lava, back: 'bucket', fuel: 1000 })
thing('flint_and_steel', 'Flint and steel', { max: 1, lighter: { uses: 64 } })
for (const [id, name, art] of [['leather', 'Leather'], ['feather', 'Feather'], ['bone', 'Bone'], ['string', 'String'], ['gunpowder', 'Gunpowder'], ['slimeball', 'Slimeball'], ['arrow', 'Arrow'], ['wheat', 'Wheat'], ['redstone', 'Redstone dust', 'redstoneDust'], ['lapis', 'Lapis lazuli', 'lapisGem'], ['copper', 'Copper ingot', 'copperIngot'], ['rawiron', 'Raw iron'], ['rawcopper', 'Raw copper'], ['rawgold', 'Raw gold'], ['ironnugget', 'Iron nugget'], ['goldnugget', 'Gold nugget'],
  ['clayball', 'Clay ball'], ['claybrick', 'Brick'], ['snowball', 'Snowball'], ['bonemeal', 'Bone meal'], ['paper', 'Paper'], ['book', 'Book'], ['sugar', 'Sugar'], ['egg', 'Egg'], ['bowl', 'Bowl']]) thing(id, name, art && { art })
thing('compass', 'Compass'); thing('clock', 'Clock')
thing('map', 'Map of the island', { max: 1 }); thing('enderpearl', 'Ender pearl', { max: 16 }); thing('boat', 'Oak boat', { max: 1, fuel: 60 })
thing('seeds', 'Wheat seeds', { crop: ID.wheat0 }); thing('beetrootseeds', 'Beetroot seeds', { crop: ID.beets0 }); thing('pumpkinseeds', 'Pumpkin seeds', { crop: ID.stem0 }); thing('melonseeds', 'Melon seeds', { crop: ID.vines0 })

// ---- what the other islands are made of
for (const [id, name] of [['netherrack', 'Netherrack'], ['netherbricks', 'Nether bricks'], ['soulsand', 'Soul sand'], ['magma', 'Magma block'], ['glowstone', 'Glowstone'], ['quartzblock', 'Block of quartz'], ['ancientdebris', 'Ancient debris'], ['basalt', 'Basalt'], ['packedice', 'Packed ice'], ['mossycobblestone', 'Mossy cobblestone'], ['mycelium', 'Mycelium'], ['redcap', 'Red mushroom block'], ['browncap', 'Brown mushroom block'], ['capstem', 'Mushroom stem'], ['prismarine', 'Prismarine'], ['sealantern', 'Sea lantern'], ['hay', 'Hay bale'], ['canopy', 'Jungle leaves'], ['enchanter', 'Enchanting table']]) block(id, name)
block('quartzore', 'Quartz ore', { block: ID.quartz }); block('redmushroom', 'Red mushroom', { art: 'redMushroom' }); block('brownmushroom', 'Brown mushroom', { art: 'brownMushroom' })
for (const [id, name, more] of [['quartz', 'Quartz', { art: 'quartzGem' }], ['netherite', 'Netherite ingot', { art: 'netheriteIngot' }], ['scrap', 'Netherite scrap'], ['netherbrick', 'Nether brick'], ['glowstonedust', 'Glowstone dust'], ['blazerod', 'Blaze rod', { fuel: 120 }], ['blazepowder', 'Blaze powder'], ['magmacream', 'Magma cream'], ['bottle', 'Glass bottle'], ['waterbottle', 'Water bottle', { max: 1 }]]) thing(id, name, more)
for (const [id, name] of [['coralpink', 'Brain coral block'], ['coralyellow', 'Horn coral block'], ['coralblue', 'Tube coral block'], ['coralred', 'Fire coral block']]) block(id, name)
for (const [id, name, art = id] of [['kelp', 'Kelp'], ['seagrass', 'Seagrass'], ['fanpink', 'Brain coral fan', 'fanPink'], ['fanyellow', 'Horn coral fan', 'fanYellow'], ['seapickle', 'Sea pickle', 'seaPickle']]) block(id, name, { art })
thing('inksac', 'Ink sac'); thing('fishingrod', 'Fishing rod', { max: 1, rod: { uses: 64 } })
/** Potions: [name, effect, seconds, strength, what goes in, colour]. Made at the crafting table: blaze powder, that, and a bottle of water. */
export const POTIONS = [['speed', 'Potion of swiftness', 'speed', 180, 1, 'sugar', '#7cc8f0'], ['strength', 'Potion of strength', 'strength', 180, 0, 'glowstonedust', '#d8443a'], ['healing', 'Potion of healing', 'regeneration', 5, 3, 'melonslice', '#f0304a'], ['regeneration', 'Potion of regeneration', 'regeneration', 45, 0, 'goldenapple', '#f07ab0'], ['fireproof', 'Potion of fire resistance', 'fireresistance', 180, 0, 'magmacream', '#f0962c'], ['breath', 'Potion of water breathing', 'waterbreathing', 180, 0, 'cod', '#4a78d8'], ['leap', 'Potion of leaping', 'jumpboost', 180, 1, 'slimeball', '#6ae08a'], ['feather', 'Potion of slow falling', 'slowfalling', 90, 0, 'feather', '#f0e6d2']].map(([id, ...more]) => [`potion_${id}`, ...more])
for (const [id, name, effect, seconds, strength] of POTIONS) thing(id, name, { max: 1, eat: [0, 0], drink: true, back: 'bottle', effects: [[effect, seconds, strength, 1]] })

// ---- food: [hunger, saturation], then [effect, seconds, strength, chance]
const food = (id, name, eat, more) => thing(id, name, { eat, ...more })
food('apple', 'Apple', [4, 2.4]); food('goldenapple', 'Golden apple', [4, 9.6], { effects: [['regeneration', 10, 1, 1], ['resistance', 60, 0, 1]] })
food('bread', 'Bread', [5, 6]); food('carrot', 'Carrot', [3, 3.6], { crop: ID.carrots0 }); food('potato', 'Potato', [1, 0.6], { crop: ID.potatoes0 }); food('bakedpotato', 'Baked potato', [5, 6])
food('beef', 'Raw beef', [3, 1.8]); food('steak', 'Steak', [8, 12.8]); food('porkchop', 'Raw porkchop', [3, 1.8]); food('cookedporkchop', 'Cooked porkchop', [8, 12.8])
food('chicken', 'Raw chicken', [2, 1.2], { effects: [['poison', 6, 0, 0.3]] }); food('cookedchicken', 'Cooked chicken', [6, 7.2]); food('mutton', 'Raw mutton', [2, 1.2]); food('cookedmutton', 'Cooked mutton', [6, 9.6])
food('cod', 'Raw cod', [2, 0.4]); food('cookedcod', 'Cooked cod', [5, 6]); food('salmon', 'Raw salmon', [2, 0.4]); food('cookedsalmon', 'Cooked salmon', [6, 9.6])
food('beetroot', 'Beetroot', [1, 1.2]); food('beetrootsoup', 'Beetroot soup', [6, 7.2], { max: 1, back: 'bowl' }); food('goldencarrot', 'Golden carrot', [6, 14.4]); food('melonslice', 'Melon slice', [2, 1.2]); food('poisonouspotato', 'Poisonous potato', [2, 1.2], { effects: [['poison', 5, 0, 0.6]] }); food('spidereye', 'Spider eye', [2, 3.2], { effects: [['poison', 5, 0, 1]] })
food('driedkelp', 'Dried kelp', [1, 0.6]); food('mushroomstew', 'Mushroom stew', [6, 7.2], { max: 1, back: 'bowl' }); food('milk', 'Milk', [0, 0], { max: 1, back: 'bucket', cures: true }); food('rottenflesh', 'Rotten flesh', [4, 0.8], { effects: [['weakness', 20, 0, 0.8]] })

// ---- tools and armour. level: what they can break, speed: how fast, hit: damage, pace: blows a second, uses: until they break
export const MATTER = { wooden: { of: 'planks', name: 'Wooden', level: 0, speed: 2, uses: 59, more: 0, fuel: 10 }, stone: { of: 'cobblestone', name: 'Stone', level: 1, speed: 4, uses: 131, more: 1 }, iron: { of: 'iron', name: 'Iron', level: 2, speed: 6, uses: 250, more: 2 }, diamond: { of: 'diamond', name: 'Diamond', level: 3, speed: 8, uses: 1561, more: 3 }, golden: { of: 'gold', name: 'Golden', level: 0, speed: 12, uses: 32, more: 0 }, netherite: { of: 'netherite', name: 'Netherite', level: 3, speed: 9, uses: 2031, more: 4 } }
const KINDS = { pickaxe: { hit: 2, pace: 1.2, shape: ['###', ' | ', ' | '] }, axe: { hit: 7, pace: 1, shape: ['##', '#|', ' |'] }, shovel: { hit: 2.5, pace: 1, shape: ['#', '|', '|'] }, sword: { hit: 4, pace: 1.6, shape: ['#', '#', '|'] }, hoe: { hit: 1, pace: 2, shape: ['##', ' |', ' |'] } }
const ARMOR = { helmet: ['###', '# #'], chestplate: ['# #', '###', '###'], leggings: ['###', '# #', '# #'], boots: ['# #', '# #'] }
export const WORN = Object.keys(ARMOR)
export const RECIPES = []
const recipe = (id, n, shape, key) => RECIPES.push({ id, n, shape: shape.map(row => [...row].map(c => key[c] || null)) })
recipe('planks', 4, ['L'], { L: 'log' })
recipe('stick', 4, ['P', 'P'], { P: 'planks' })
recipe('table', 1, ['PP', 'PP'], { P: 'planks' })
for (const [m, { of, name, level, speed, uses, more, fuel }] of Object.entries(MATTER)) for (const [kind, { hit, pace, shape }] of Object.entries(KINDS)) {
  thing(`${m}_${kind}`, `${name} ${kind}`, { max: 1, fuel, tool: { kind, level, speed, uses, pace: kind === 'hoe' ? Math.min(4, more + 1) : kind === 'axe' ? { wooden: 0.8, stone: 0.8, iron: 0.9 }[m] || 1 : pace, hit: kind === 'hoe' ? 1 : kind === 'axe' ? { stone: 9, iron: 9, diamond: 9, netherite: 10 }[m] || 7 : hit + more } })
  if (m === 'netherite') recipe(`${m}_${kind}`, 1, ['DN'], { D: `diamond_${kind}`, N: of }); else recipe(`${m}_${kind}`, 1, shape, { '#': of, '|': 'stick' })
}
for (const [m, name, points, uses] of [['leather', 'Leather', [1, 3, 2, 1], [55, 80, 75, 65]], ['iron', 'Iron', [2, 6, 5, 2], [165, 240, 225, 195]], ['diamond', 'Diamond', [3, 8, 6, 3], [363, 528, 495, 429]], ['golden', 'Golden', [2, 5, 3, 1], [77, 112, 105, 91]], ['netherite', 'Netherite', [3, 8, 6, 3], [407, 592, 555, 481]]]) WORN.forEach((slot, i) => {
  thing(`${m}_${slot}`, `${name} ${slot}`, { max: 1, armor: { slot: i, points: points[i], tough: { diamond: 2, netherite: 3 }[m] || 0, uses: uses[i] } })   // tough: how well it holds against hard blows
  if (m === 'netherite') recipe(`${m}_${slot}`, 1, ['DN'], { D: `diamond_${slot}`, N: m }); else recipe(`${m}_${slot}`, 1, ARMOR[slot], { '#': MATTER[m]?.of || m })
})
// wings, worn like a chestplate until they are worn out; those for all three dragons go over any armour or in its place, and last for ever. Rockets, and one that is never used up
thing('elytra', 'Elytra', { max: 1, armor: { slot: 1, points: 0, uses: 432 } }); thing('stormwings', 'Storm wings', { max: 1, armor: { slot: 1, points: 0 } }); thing('storm_chestplate', 'Netherite storm chestplate', { max: 1, armor: { slot: 1, points: 8, tough: 3 } }); thing('firework', 'Firework rocket'); thing('storm_curseplate', 'Cursed storm chestplate', { max: 1, mark: true, armor: { slot: 1, points: 10, tough: 4 } }); thing('cursemark', 'Curse mark', { max: 1, mark: true }); thing('snakescroll', "Orochimaru's scroll", { max: 1 }); thing('tsunadeletter', 'Letter to Jiraiya', { max: 1 }); thing('rocket', 'Endless rocket', { max: 1 })
thing('shell', 'Shulker Shell'); block('shellbox', 'Shulker Box', { max: 1 })   // a chest one can carry with all that is in it: a stack with `in`, 27 slots
/** Whether somebody with these things can fly. Worn out wings have one use left, for somebody to mend them. */
/** Where the storm wings are worn over whatever the chest wears; they fit the chest itself too. */
export const BACK = 41
/** Where the power of a lord is kept, to be used without holding it. */
export const POWER = 42
/** What the other hand can use: what one eats, looks at, sets down as a light, shoots or holds up. A book or a gourd goes there too; a fruit is eaten, so nobody holds one. */
export const offhand = id => { const it = ITEMS[id]; return !!(it.shield || it.power && !it.power.eaten || it.once || it.eat) || /^(torch|lantern|lamp|map|guide|compass|clock|arrow|rocket|firework|enderpearl)$/.test(id) }
/** Whether a right click with this in the hand is for this alone: then the other hand keeps still, or whoever holds the button with a fishing rod would raise their shield. */
export const acts = id => { const it = ITEMS[id]; return !!it && (!!(it.power || it.once || it.pours || it.lighter || it.armor) || /^(fishingrod|bucket|bottle|boat|compass|clock|guide|map|enderpearl|rocket|firework|bonemeal)$/.test(id)) }
/** What is seen on somebody who hides their armour: only wings, those of the storm breastplate too. The five that are worn, the back last. */
export const wingsOnly = slots => { const storm = slots[BACK]?.id === 'stormwings' || /^storm/.test(slots[37]?.id); return [null, !storm && slots[37]?.id === 'elytra' ? slots[37] : null, null, null, storm ? { id: 'stormwings', n: 1 } : null] }
/** What goes on the back, and what into the slot of the powers: the gourd is worn, the fruits and the book are powers. */
export const carried = id => id === 'stormwings' || id === 'sandgourd', mighty = id => !!ITEMS[id].power && !carried(id) && id !== 'clonescroll'   // the scroll is for the left hand alone
/** Between two attacks with any powers, in seconds. What takes you somewhere or holds them does not count, see strikes below. */
export const GAP = 5
/** Rests, in seconds: what takes you somewhere 5 to 14, what holds them 35 to 60. An attack is written here as 12 to 22 and rests 1.6 times as long, see below. */
/** What the greatest lords leave. It never wears out, but needs a rest of so many seconds. eaten: a fruit, which works in the slot of the powers only. second: what it does while one sneaks, and its own rest. What they do is in hands.js. */
for (const [id, name, every, text, more] of [
  ['thunderfruit', 'Thunder Fruit', 16, 'Lightning strikes where you look', { eaten: true, short: 'Thunder', pose: 'rain', second: { every: 6, short: 'Flash', pose: 'step', text: 'You become lightning: you flash ahead through everything' } }],
  ['dragonfruit', 'Dragon Fruit', 15, 'You become the azure dragon and breathe blue fire', { eaten: true, short: 'Breath', pose: 'breath', second: { every: 22, short: 'Dragon', pose: 'doom', text: 'You come out of the ground as the dragon, wind up into the air and roar: blue flames burn all around you' } }],
  ['darkfruit', 'Dark Fruit', 16, 'A black hole draws in monsters and crushes them', { eaten: true, short: 'Void', pose: 'pull', second: { every: 16, short: 'Quake', pose: 'fist', text: 'You strike the air and it breaks: what stands ahead is thrown away' } }],
  ['sandfruit', 'Sand Fruit', 13, 'A sandstorm runs ahead of you', { eaten: true, short: 'Storm', pose: 'twister', second: { every: 16, short: 'Blades', pose: 'wave', text: 'Three blades of sand cut through the ground' } }],
  ['pterafruit', 'Pteranodon Fruit', 15, 'You become a pteranodon, shoot ahead and set all on your way on fire', { eaten: true, short: 'Dive', pose: 'phoenix', second: { every: 17, short: 'Wildfire', pose: 'doom', text: 'As the pteranodon you beat your burning wings once. For 8 s you can take a lot' } }],
  ['brachiofruit', 'Brachio Fruit', 17, 'You become a brachiosaur: your long neck comes down like a hammer', { eaten: true, short: 'Hammer', pose: 'fist', second: { every: 15, short: 'Laser', pose: 'breath', text: 'As the brachiosaur you shoot a ray out of your mouth through everybody in line' } }],
  ['soulfruit', 'Soul Fruit', 16, 'A living sun drops where you look, then a living cloud strikes the same place', { eaten: true, short: 'Homies', pose: 'rain', second: { every: 18, short: 'Souls', pose: 'pull', text: 'You tear at the souls of everybody around you. Each one heals you by a heart, up to 4' } }],
  ['sandgourd', 'Sand Gourd', 20, 'Throws monsters back, and sand protects you', { pose: 'nova' }],
  ['grimoire', 'Four-Leaf Grimoire', 16, 'Five swords of light find the monsters around you', { short: 'Swords', pose: 'volley', second: { every: 5, short: 'Leap', pose: 'step', text: 'The book takes you where you look' } }],
  ['clonescroll', 'Scroll of shadow clones', 8, 'A Rasengan into whoever stands before you. With clones out, all of you strike at once', { short: 'Rasengan', pose: 'palm', second: { every: 26, short: 'Clones', pose: 'cross', text: 'Four shadow clones fight beside you for 20 s. Do it again to change places with the one you look at' } }],
  // what a friend can do who goes along to Orochimaru as one of these three: it lies in the slot of the powers as long as that lasts, see plays() in realm.js
  ['partsakura', 'Sakura', 13, 'Your fist breaks the ground, and everybody around it flies', { part: 'sakura', eaten: true, short: 'Shannaro', pose: 'fist', second: { every: 20, short: 'Heal', pose: 'seal', text: 'You heal yourself and your party around you by 4 hearts' } }],
  ['partsai', 'Sai', 13, 'Three lions of ink run ahead of you', { part: 'sai', eaten: true, short: 'Ink lions', pose: 'seal', second: { every: 35, short: 'Ink bird', pose: 'seal', text: 'A bird of ink flies ahead and binds whom it meets for 6 s' } }]]) { const { part, ...power } = more; thing(id, name, { max: 1, ...(part ? { part } : {}), power: { every, text, ...power } }) }
{ const { every, text, short, pose, second } = ITEMS.clonescroll.power; thing('partnaruto', 'Naruto', { max: 1, part: 'naruto', power: { every, text, eaten: true, short, pose, second: { ...second } } }) }   // his moves are those of the scroll
/** The fruits of those who serve the lords: eaten, they do once what their owner could, and are gone. pose: how one stands while it happens, see bodies.js. */
for (const [id, name, pose, text] of [['flamefruit', 'Flame Fruit', 'fist', 'Throws a great ball of fire'], ['icefruit', 'Ice Fruit', 'nova', 'Freezes everything around you for 8 s'], ['sparkfruit', 'Spark Fruit', 'volley', 'Lightning jumps from foe to foe'], ['smilefruit', 'SMILE', 'nova', 'Half a lion, you charge and bite. For 20 s you run fast, jump high and hit harder'], ['ancientfruit', 'Ancient Fruit', 'shock', 'As a Spinosaurus you charge and bite. For 15 s you hit harder and can take a lot'],
  ['bladefruit', 'Blade Fruit', 'phoenix', 'Three blades fly ahead'], ['thornfruit', 'Thorn Fruit', 'spikes', 'Thorns shoot out of the ground around you'], ['waxfruit', 'Wax Fruit', 'line', 'Wax pours where you look and holds everybody there for 11 s'], ['bombfruit', 'Bomb Fruit', 'fist', 'It goes off where you look'], ['kilofruit', 'Kilo Fruit', 'shock', 'You float up and come down where you look, ten thousand kilos heavy'], ['molefruit', 'Mole Fruit', 'spikes', 'You dig under the ground and burst out up to 11 blocks ahead as a mole'], ['handfruit', 'Flower Fruit', 'pull', 'Arms hold your foes for 7 s, and two giant hands crush the nearest']]) thing(id, name, { max: 16, once: { pose, text } })
/** The same fruits as they grew on the tree: once in a hundred times. They are eaten like those of the lords, stay, and can do two things: what the small one does, and one more. */
for (const [id, [every, short, second]] of Object.entries({
  flamefruit: [14, 'Fireball', { every: 20, short: 'Pillar', pose: 'rain', text: 'A tower of fire stands up where you look' }],
  icefruit: [45, 'Freeze', { every: 40, short: 'Bird', pose: 'repel', text: 'A bird of ice flies ahead and freezes whom it meets for 7 s' }],
  sparkfruit: [12, 'Chain', { every: 22, short: 'Storm', pose: 'doom', text: 'Lightning strikes around you again and again' }],
  smilefruit: [35, 'Lion', { every: 35, short: 'Roar', pose: 'breath', text: 'A giant lion roars: whoever stands ahead is thrown back and stunned for 5 s' }],
  ancientfruit: [40, 'Spino', { every: 16, short: 'Tail', pose: 'tail', text: 'As the Spinosaurus you turn around, and your tail sweeps all away' }],
  bladefruit: [15, 'Blades', { every: 20, short: 'Ring', pose: 'twister', text: 'Swords spin around the place where you stand' }],
  thornfruit: [13, 'Thorns', { every: 16, short: 'Row', pose: 'spikes', text: 'A row of thorns runs through the ground ahead' }],
  waxfruit: [60, 'Wax', { every: 18, short: 'Fist', pose: 'fist', text: 'A giant fist of wax strikes ahead' }],
  bombfruit: [18, 'Bomb', { every: 18, short: 'Chain', pose: 'line', text: 'Five blasts run ahead of you' }],
  kilofruit: [20, 'Slam', { every: 14, short: 'Feather', pose: 'leap', text: 'You weigh one kilo for 12 s: you run fast, jump high and fall softly' }],
  molefruit: [9, 'Dig', { every: 18, short: 'Claws', pose: 'wave', text: 'You become a mole, and your giant paws tear up what stands ahead' }],
  handfruit: [45, 'Arms', { every: 16, short: 'Slap', pose: 'repel', text: 'A giant arm slaps everybody ahead away' }],
})) thing(`true${id}`, `True ${ITEMS[id].name}`, { max: 1, power: { every, text: ITEMS[id].once.text, eaten: true, short, pose: ITEMS[id].once.pose, second } })
/** A blow of a power also takes so many percent of all the health a monster has (of a lord as he is for one alone): else it would mean nothing to the great ones. */
export const share = n => n >= 10 ? 10 : n >= 7 ? 5 : 3
/** What they do to each monster they meet, in the points of a sword: the first thing, then the second. The blows themselves are in hands.js; test/powers.mjs holds the two together. */
const HOLDS = { waxfruit: [11], icefruit: [8, 7], handfruit: [7], smilefruit: [0, 5], partsai: [0, 6] }   // for how many seconds they hold whom they hit; no lord is held
const burning = s => `, then it burns for ${s} s`
for (const [id, first, second] of [['thunderfruit', '#14', '#11'], ['dragonfruit', `#12${burning(4)}`, `#13${burning(5)}`], ['darkfruit', '#12', '#13'], ['sandfruit', '#11', '#13'], ['pterafruit', `#14${burning(5)}`, `#13${burning(5)}`], ['brachiofruit', '#17', '#14'], ['soulfruit', `#10, then #8 from the cloud${burning(4)}`, '#13'], ['sandgourd', '#10'], ['grimoire', '#5 for each of 5 swords', ''], ['clonescroll', '#15', ''], ['partnaruto', '#15', ''], ['partsakura', '#17', ''], ['partsai', '#13', '#11'],
  ['flamefruit', `#12${burning(5)}`, `#9, again #7${burning(5)}`], ['icefruit', '#12', '#11'], ['sparkfruit', '#10', '#9 for each bolt'], ['smilefruit', '#7, then a bite of #8', '#12'], ['ancientfruit', '#8, then a bite of #10', '#14'], ['bladefruit', '#14', '#6, 4 times'],
  ['thornfruit', '#11', '#14'], ['waxfruit', '#8', '#15'], ['bombfruit', '#16', '#12 for each blast'], ['kilofruit', '#17', ''], ['molefruit', '#4 on the way, #13 where you come out', '#15'], ['handfruit', '#13, further away #7', '#13']]) {
  const says = n => n ? `Damage: ${n.replace(/#(\d+)/g, (_, k) => `${k} + ${share(+k)}%`).replace('%', '% of its health')}` : 'No damage', { power, once } = ITEMS[id], great = ITEMS[`true${id}`]?.power
  const attack = (o, n, holds, moves) => { o.strikes = !!n && !holds && !moves; if (o.strikes && o.every < 30 && id !== 'sandgourd') o.every = Math.round(o.every * 1.6) }
  for (const o of [power, once, great]) if (o) { attack(o, first, HOLDS[id]?.[0], id === 'molefruit'); if (o.second) attack(o.second, second, HOLDS[id]?.[1], o.second.pose === 'step'); o.hits = says(first); o.holds = HOLDS[id]?.[0]; if (o.second) { o.second.hits = says(second); o.second.holds = HOLDS[id]?.[1] } }
}
/** Where one gets them, for whoever asks. */
for (const [id, from] of Object.entries({ thunderfruit: 'Enel, on Skypiea', dragonfruit: 'Kaido, on Onigashima', darkfruit: 'Blackbeard, on Hachinosu', sandfruit: 'Crocodile, in Alabasta', pterafruit: 'King, on Onigashima', brachiofruit: 'Queen, on Onigashima', soulfruit: 'Big Mom, on Onigashima', sandgourd: 'Shukaku, in Alabasta', grimoire: 'Licht, in the Elf Forest', stormwings: 'Beat all 3 dragons, one is not enough', storm_chestplate: 'The crafting table',   // the mark, what is made of it and the scroll of clones are not in here: nobody says where they come from
  flamefruit: 'Flame users, in the Ember Wastes', icefruit: 'Ice users, on Drum Island', sparkfruit: 'Lightning users, on Skypiea, and Big Mom when you beat her again', smilefruit: 'SMILE users, on Onigashima', ancientfruit: 'Dinosaur users, on Onigashima, and King or Queen when you beat them again', bladefruit: 'Mr. 1, in Alabasta', thornfruit: 'Miss Doublefinger, in Alabasta', waxfruit: 'Mr. 3, in Alabasta', bombfruit: 'Mr. 5, in Alabasta', kilofruit: 'Miss Valentine, in Alabasta', molefruit: 'Miss Merry Christmas, in Alabasta', handfruit: 'Miss All Sunday, in Alabasta' })) for (const it of [ITEMS[id], ITEMS[`true${id}`]]) if (it) it.from = from
/** Whom of the three somebody plays, or ''. */
export const partOf = slots => ITEMS[slots[POWER]?.id]?.part || '', PARTS = ['', 'naruto', 'sakura', 'sai']
/** Whether they bear the mark: in any slot that is worn, in the other hand, on the back or with the powers, or worked into the breastplate. */
export const marked = slots => [36, 37, 38, 39, 40, BACK, POWER].some(i => ITEMS[slots[i]?.id]?.mark)
export const winged = slots => slots[BACK]?.id === 'stormwings' || slots[37]?.id === 'stormwings' || /^storm_/.test(slots[37]?.id) || slots[37]?.id === 'elytra' && (slots[37].wear || 0) < ITEMS.elytra.armor.uses - 1
thing('shield', 'Shield', { max: 1, shield: { uses: 336 } })
thing('bow', 'Bow', { max: 1, bow: { uses: 384 } })
thing('shears', 'Shears', { max: 1, tool: { kind: 'shears', level: 0, speed: 5, uses: 238, pace: 4, hit: 1 } })
const RING = ['###', '# #', '###']
recipe('chest', 1, RING, { '#': 'planks' }); recipe('boat', 1, ['P P', 'PPP'], { P: 'planks' }); recipe('furnace', 1, RING, { '#': 'cobblestone' })
recipe('torch', 4, ['C', '|'], { C: 'coal', '|': 'stick' }); recipe('torch', 4, ['C', '|'], { C: 'charcoal', '|': 'stick' })
recipe('campfire', 1, [' | ', '|C|', 'LLL'], { '|': 'stick', C: 'coal', L: 'log' }); recipe('campfire', 1, [' | ', '|C|', 'LLL'], { '|': 'stick', C: 'charcoal', L: 'log' })
recipe('door', 3, ['PP', 'PP', 'PP'], { P: 'planks' }); recipe('bucket', 1, ['I I', ' I '], { I: 'iron' }); recipe('bookshelf', 1, ['PPP', 'LLL', 'PPP'], { P: 'planks', L: 'book' })
recipe('tnt', 1, ['GSG', 'SGS', 'GSG'], { G: 'gunpowder', S: 'sand' })
for (const shape of [['IF'], ['I', 'F'], ['F', 'I'], ['I ', ' F'], [' F', 'I ']]) recipe('flint_and_steel', 1, shape, { I: 'iron', F: 'flint' })
recipe('arrow', 4, ['F', '|', 'W'], { F: 'flint', '|': 'stick', W: 'feather' })
recipe('ladder', 3, ['| |', '|||', '| |'], { '|': 'stick' })
recipe('shellbox', 1, ['S', 'C', 'S'], { S: 'shell', C: 'chest' }); recipe('firework', 3, ['PG'], { P: 'paper', G: 'gunpowder' })
recipe('shield', 1, ['PIP', 'PPP', ' P '], { P: 'planks', I: 'iron' })
recipe('bow', 1, [' |S', '| S', ' |S'], { '|': 'stick', S: 'string' })
recipe('bread', 1, ['WWW'], { W: 'wheat' })
recipe('goldenapple', 1, ['###', '#A#', '###'], { '#': 'gold', A: 'apple' })
recipe('brick', 1, ['BB', 'BB'], { B: 'claybrick' })
for (const [id, n, shape, key] of [['clay', 1, ['##', '##'], 'clayball'], ['sandstone', 1, ['##', '##'], 'sand'], ['snow', 1, ['##', '##'], 'snowball'], ['snowlayer', 6, ['###'], 'snow'], ['wool', 1, ['##', '##'], 'string'], ['melon', 1, ['###', '###', '###'], 'melonslice'], ['paper', 3, ['###'], 'sugarcane'], ['sugar', 1, ['#'], 'sugarcane'], ['bonemeal', 3, ['#'], 'bone'], ['pumpkinseeds', 4, ['#'], 'pumpkin'], ['melonseeds', 1, ['#'], 'melonslice'],
  ['bowl', 4, ['# #', ' # '], 'planks'], ['stairs', 4, ['#  ', '## ', '###'], 'planks'], ['slab', 6, ['###'], 'planks'], ['trapdoor', 2, ['###', '###'], 'planks'], ['ironnugget', 9, ['#'], 'iron'], ['iron', 1, ['###', '###', '###'], 'ironnugget'], ['goldnugget', 9, ['#'], 'gold'], ['gold', 1, ['###', '###', '###'], 'goldnugget'], ['shears', 1, [' #', '# '], 'iron']]) recipe(id, n, shape, { '#': key })
for (const [of] of SOLID) { recipe(`${of}block`, 1, ['###', '###', '###'], { '#': of }); recipe(of, 9, ['#'], { '#': `${of}block` }) }
recipe('fence', 3, ['P|P', 'P|P'], { P: 'planks', '|': 'stick' }); recipe('gate', 1, ['|P|', '|P|'], { P: 'planks', '|': 'stick' }); recipe('sign', 3, ['PPP', 'PPP', ' | '], { P: 'planks', '|': 'stick' })
recipe('bed', 1, ['WWW', 'PPP'], { W: 'wool', P: 'planks' }); recipe('lantern', 1, ['NNN', 'NTN', 'NNN'], { N: 'ironnugget', T: 'torch' })
recipe('book', 1, ['PP', 'PL'], { P: 'paper', L: 'leather' }); recipe('compass', 1, [' I ', 'IRI', ' I '], { I: 'iron', R: 'redstone' }); recipe('clock', 1, [' G ', 'GRG', ' G '], { G: 'gold', R: 'redstone' }); recipe('map', 1, ['PPP', 'PCP', 'PPP'], { P: 'paper', C: 'compass' })
recipe('goldencarrot', 1, ['NNN', 'NCN', 'NNN'], { N: 'goldnugget', C: 'carrot' }); recipe('beetrootsoup', 1, ['BBB', 'BBB', ' O '], { B: 'beetroot', O: 'bowl' })
recipe('storm_curseplate', 1, ['NMN', 'DCD', 'BEB'], { M: 'cursemark', C: 'storm_chestplate', N: 'netheriteblock', D: 'diamondblock', B: 'blazerod', E: 'enderpearl' }); recipe('storm_chestplate', 1, ['D D', 'DWD', 'GNG'], { D: 'diamondblock', W: 'stormwings', G: 'goldblock', N: 'netheriteblock' }); recipe('netherite', 1, ['SSS', 'SGG', 'GG '], { S: 'scrap', G: 'gold' }); recipe('blazepowder', 2, ['R'], { R: 'blazerod' }); recipe('magmacream', 1, ['BS'], { B: 'blazepowder', S: 'slimeball' }); recipe('bottle', 3, ['G G', ' G '], { G: 'glass' })
for (const [id, , , , , what] of POTIONS) recipe(id, 1, ['P', 'X', 'B'], { P: 'blazepowder', X: what, B: 'waterbottle' })
recipe('enchanter', 1, [' B ', 'DOD', 'OOO'], { B: 'book', D: 'diamond', O: 'obsidian' }); recipe('fishingrod', 1, ['  |', ' |S', '| S'], { '|': 'stick', S: 'string' }); recipe('mushroomstew', 1, ['RM', 'O '], { R: 'redmushroom', M: 'brownmushroom', O: 'bowl' })
for (const [id, n, shape, of] of [['glowstone', 1, ['##', '##'], 'glowstonedust'], ['quartzblock', 1, ['##', '##'], 'quartz'], ['netherbricks', 1, ['##', '##'], 'netherbrick'], ['stonebricks', 4, ['##', '##'], 'stone'], ['stoneslab', 6, ['###'], 'stonebricks'], ['basalt', 4, ['##', '##'], 'cobbleddeepslate'], ['packedice', 1, ['###', '###', '###'], 'ice'], ['hay', 1, ['###', '###', '###'], 'wheat'], ['wheat', 9, ['#'], 'hay']]) recipe(id, n, shape, { '#': of })
recipe('black', 1, ['WI'], { W: 'wool', I: 'inksac' }); recipe('mossycobblestone', 1, ['CV'], { C: 'cobblestone', V: 'vine' })
for (const { id, n, shape } of RECIPES.filter(r => r.shape.flat().includes('cobblestone'))) RECIPES.push({ id, n, shape: shape.map(row => row.map(c => c === 'cobblestone' ? 'cobbleddeepslate' : c)) })   // the deep stone does as well
recipe('lamp', 1, [' G ', 'GTG', ' G '], { G: 'glass', T: 'torch' })

/** What a crafting grid makes: a recipe, or undefined. grid: item names or null, row by row. */
export function match(grid, wide) {
  const at = grid.map((id, i) => id && [i % wide, Math.floor(i / wide)]).filter(Boolean)
  if (!at.length) return
  const xs = at.map(a => a[0]), ys = at.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1
  return RECIPES.find(({ shape }) => shape.length === h && shape[0].length === w && [false, true].some(flip => shape.every((row, y) => row.every((id, x) => id === (grid[x0 + (flip ? w - 1 - x : x) + (y0 + y) * wide] || null)))))
}

// ---- the furnace: what becomes what, and the experience in it
export const SMELT = {
  beef: ['steak', 0.35], porkchop: ['cookedporkchop', 0.35], chicken: ['cookedchicken', 0.35], mutton: ['cookedmutton', 0.35], cod: ['cookedcod', 0.35], salmon: ['cookedsalmon', 0.35], potato: ['bakedpotato', 0.35],
  ironore: ['iron', 0.7], goldore: ['gold', 1], diamondore: ['diamond', 1], emeraldore: ['emerald', 1], rawiron: ['iron', 0.7], rawgold: ['gold', 1], rawcopper: ['copper', 0.7], copperore: ['copper', 0.7], redstoneore: ['redstone', 0.7], lapisore: ['lapis', 0.2], clayball: ['claybrick', 0.3], wetsponge: ['sponge', 0.15], cobbleddeepslate: ['deepslate', 0.1], sand: ['glass', 0.1], cobblestone: ['stone', 0.1], log: ['charcoal', 0.15], ancientdebris: ['scrap', 2], kelp: ['driedkelp', 0.1], netherrack: ['netherbrick', 0.1], quartzore: ['quartz', 0.2],
}
export const COOK = 10   // seconds for one
export const newFurnace = () => ({ slots: [null, null, null], burn: 0, full: 1, cook: 0, xp: 0 })
/** Runs a furnace for dt seconds. Returns whether it burns. slots: in, fuel, out. */
export function smelt(f, dt) {
  const [ore, fuel, out] = f.slots, to = ore && SMELT[ore.id], fits = to && (!out || (out.id === to[0] && out.n < ITEMS[to[0]].max))
  if (f.burn <= 0 && fits && fuel && ITEMS[fuel.id].fuel) {
    f.burn = f.full = ITEMS[fuel.id].fuel
    if (!--fuel.n) f.slots[1] = ITEMS[fuel.id].back ? { id: ITEMS[fuel.id].back, n: 1 } : null
  }
  const lit = f.burn > 0
  f.burn = Math.max(0, f.burn - dt)
  if (!fits) f.cook = 0
  else if (lit) {
    f.cook += dt
    if (f.cook >= COOK) {
      f.cook -= COOK
      if (out) out.n++; else f.slots[2] = { id: to[0], n: 1 }
      if (!--ore.n) f.slots[0] = null
      f.xp += to[1]
    }
  } else f.cook = Math.max(0, f.cook - dt * 2)
  return f.burn > 0
}

// ---- breaking. hard: seconds are 1.5 times this, tool: what is faster, need: the tool is a must, of at least this level, shear: what shears bring home
const drop = (id, n = 1) => () => [{ id, n }], some = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), none = () => []
const crops = (kind, food, seed) => [0, 1, 2, 3].map(i => [kind + i, { hard: 0, drop: () => i < 3 ? [{ id: seed, n: 1 }] : [{ id: food, n: food === seed ? some(2, 4) : 1 }, ...(food === seed ? [] : [{ id: seed, n: some(1, 3) }]), ...(food === 'potato' && Math.random() < 0.02 ? [{ id: 'poisonouspotato', n: 1 }] : [])] }])
const all = (name, rule) => FACING.map((_, i) => [name + (i || ''), rule])
const BREAK = {
  grass: { hard: 0.6, tool: 'shovel', drop: drop('dirt') }, dirt: { hard: 0.5, tool: 'shovel', drop: drop('dirt') }, farmland: { hard: 0.6, tool: 'shovel', drop: drop('dirt') }, sand: { hard: 0.5, tool: 'shovel', drop: drop('sand') }, snow: { hard: 0.3, tool: 'shovel', need: 0, drop: drop('snowball', 4) }, snowlayer: { hard: 0.1, tool: 'shovel', need: 0, drop: drop('snowball') }, clay: { hard: 0.6, tool: 'shovel', drop: drop('clayball', 4) },
  stone: { hard: 1.5, tool: 'pickaxe', need: 0, drop: drop('cobblestone') }, cobblestone: { hard: 2, tool: 'pickaxe', need: 0, drop: drop('cobblestone') }, brick: { hard: 2, tool: 'pickaxe', need: 0, drop: drop('brick') },
  coal: { hard: 3, tool: 'pickaxe', need: 0, xp: [0, 2], drop: drop('coal') }, iron: { hard: 3, tool: 'pickaxe', need: 1, xp: [0, 1], drop: drop('rawiron') }, gold: { hard: 3, tool: 'pickaxe', need: 2, xp: [1, 2], drop: drop('rawgold') }, diamond: { hard: 3, tool: 'pickaxe', need: 2, xp: [3, 7], drop: drop('diamond') }, emerald: { hard: 3, tool: 'pickaxe', need: 2, xp: [3, 7], drop: drop('emerald') }, obsidian: { hard: 50, tool: 'pickaxe', need: 3, drop: drop('obsidian') },
  sandstone: { hard: 0.8, tool: 'pickaxe', need: 0, drop: drop('sandstone') }, deepslate: { hard: 3, tool: 'pickaxe', need: 0, drop: drop('cobbleddeepslate') }, cobbleddeepslate: { hard: 3.5, tool: 'pickaxe', need: 0, drop: drop('cobbleddeepslate') }, ice: { hard: 0.5, tool: 'pickaxe', drop: none },
  copper: { hard: 3, tool: 'pickaxe', need: 1, xp: [0, 1], drop: () => [{ id: 'rawcopper', n: some(2, 5) }] }, redstone: { hard: 3, tool: 'pickaxe', need: 2, xp: [1, 5], drop: () => [{ id: 'redstone', n: some(4, 5) }] }, lapis: { hard: 3, tool: 'pickaxe', need: 1, xp: [2, 5], drop: () => [{ id: 'lapis', n: some(4, 9) }] },
  ...Object.fromEntries(SOLID.map(([of, , hard, need]) => [`${of}block`, { hard, tool: 'pickaxe', need, drop: drop(`${of}block`) }])), shellbox: { hard: 1.5, drop: drop('shellbox') }, ...Object.fromEntries(all('enderchest', { hard: 0.8, drop: drop('enderchest') })), memory: { hard: Infinity, drop: none }, portalx: { hard: Infinity, drop: none }, portalz: { hard: Infinity, drop: none },   // a portal goes with its frame
  ...Object.fromEntries([['netherrack', 0.4], ['netherbricks', 2], ['magma', 0.5], ['quartzblock', 0.8], ['basalt', 1.25], ['mossycobblestone', 2], ['prismarine', 1.5]].map(([id, hard]) => [id, { hard, tool: 'pickaxe', need: 0, drop: drop(id) }])), quartz: { hard: 3, tool: 'pickaxe', need: 0, xp: [2, 5], drop: drop('quartz') }, ancientdebris: { hard: 30, tool: 'pickaxe', need: 3, drop: drop('ancientdebris') }, enchanter: { hard: 5, tool: 'pickaxe', need: 0, drop: drop('enchanter') }, spawner: { hard: 5, tool: 'pickaxe', need: 0, xp: [15, 40], drop: () => [{ id: 'emerald', n: 1 }] },
  ...Object.fromEntries(['coralpink', 'coralyellow', 'coralblue', 'coralred'].map(id => [id, { hard: 1.5, tool: 'pickaxe', need: 0, drop: drop(id) }])), ...Object.fromEntries(['kelp', 'fanpink', 'fanyellow', 'seapickle'].map(id => [id, { hard: 0, drop: drop(id) }])), seagrass: { hard: 0, shear: 'seagrass', drop: () => [] },
  soulsand: { hard: 0.5, tool: 'shovel', drop: drop('soulsand') }, mycelium: { hard: 0.6, tool: 'shovel', drop: drop('dirt') }, packedice: { hard: 0.5, tool: 'pickaxe', drop: drop('packedice') }, glowstone: { hard: 0.3, drop: () => [{ id: 'glowstonedust', n: some(2, 4) }] }, sealantern: { hard: 0.3, drop: drop('sealantern') }, hay: { hard: 0.5, tool: 'hoe', drop: drop('hay') }, canopy: { hard: 0.2, tool: 'hoe', shear: 'canopy', drop: () => Math.random() < 0.05 ? [{ id: 'sapling', n: 1 }] : [] },
  ...Object.fromEntries([['redcap', 'redmushroom'], ['browncap', 'brownmushroom']].map(([id, what]) => [id, { hard: 0.2, tool: 'axe', shear: id, drop: () => [{ id: what, n: some(0, 2) }].filter(s => s.n) }])), capstem: { hard: 0.2, tool: 'axe', drop: drop('capstem') }, redmushroom: { hard: 0, drop: drop('redmushroom') }, brownmushroom: { hard: 0, drop: drop('brownmushroom') },
  sapling: { hard: 0, drop: drop('sapling') }, sugarcane: { hard: 0, drop: drop('sugarcane') }, deadbush: { hard: 0, shear: 'deadbush', drop: () => Math.random() < 0.67 ? [{ id: 'stick', n: some(1, 2) }] : [] }, cobweb: { hard: 4, tool: 'sword', need: 0, shear: 'cobweb', drop: drop('string') }, tallgrassa: { hard: 0, drop: () => Math.random() < 0.14 ? [{ id: 'seeds', n: 1 }] : [] }, tallgrassb: { hard: 0, drop: none },
  cactus: { hard: 0.4, drop: drop('cactus') }, sponge: { hard: 0.6, tool: 'hoe', drop: drop('sponge') }, wetsponge: { hard: 0.6, tool: 'hoe', drop: drop('wetsponge') }, pumpkin: { hard: 1, tool: 'axe', drop: drop('pumpkin') }, melon: { hard: 1, tool: 'axe', drop: () => [{ id: 'melonslice', n: some(3, 7) }] }, lantern: { hard: 3.5, tool: 'pickaxe', need: 0, drop: drop('lantern') },
  scaffold: { hard: 0.2, drop: none }, fence: { hard: 2, tool: 'axe', drop: drop('fence') }, slab: { hard: 2, tool: 'axe', drop: drop('slab') }, ...Object.fromEntries([...['gate', 'gatex', 'gateopen', 'gateopenx'].map(n => [n, { hard: 2, tool: 'axe', drop: drop('gate') }]), ...['sign', 'signx'].map(n => [n, { hard: 1, tool: 'axe', drop: drop('sign') }]), ...[0, 1, 2].flatMap(i => [['stem' + i, 'pumpkinseeds'], ['vines' + i, 'melonseeds']].map(([n, seed]) => [n, { hard: 0, drop: drop(seed) }]))]),
  gravel: { hard: 0.6, tool: 'shovel', drop: () => [{ id: Math.random() < 0.1 ? 'flint' : 'gravel', n: 1 }] }, tnt: { hard: 0, drop: drop('tnt') }, faketnt: { hard: 1.5, drop: none }, rooftile: { hard: 2, tool: 'pickaxe', drop: drop('rooftile') }, cliffstone: { hard: 1.5, tool: 'pickaxe', drop: drop('cliffstone') }, ...Object.fromEntries(['roofslab', 'brickslab', 'cyanslab', 'redplaster', 'claytile', 'clayslab'].map(id => [id, { hard: 2, tool: 'pickaxe', drop: drop(id) }])), stonestairs: { hard: 1.5, tool: 'pickaxe', need: 0, drop: drop('stonebricks') }, darkplanks: { hard: 2, tool: 'axe', drop: drop('darkplanks') }, carvedstone: { hard: 1.5, tool: 'pickaxe', drop: drop('carvedstone') }, bookshelf: { hard: 1.5, tool: 'axe', drop: drop('book', 3) }, fire: { hard: 0, drop: none },
  log: { hard: 2, tool: 'axe', drop: drop('log') }, logx: { hard: 2, tool: 'axe', drop: drop('log') }, logz: { hard: 2, tool: 'axe', drop: drop('log') }, post: { hard: 2, tool: 'axe', drop: drop('log') }, planks: { hard: 2, tool: 'axe', drop: drop('planks') }, wall: { hard: 2, tool: 'axe', drop: drop('planks') },
  leaves: { hard: 0.2, tool: 'hoe', shear: 'leaves', drop: () => Math.random() < 0.05 ? [{ id: 'sapling', n: 1 }] : Math.random() < 0.06 ? [{ id: 'apple', n: 1 }] : Math.random() < 0.05 ? [{ id: 'stick', n: some(1, 2) }] : [] },
  ...Object.fromEntries('lilac purple red orange yellow lime blue cyan black gray skinny brown pink'.split(' ').map(id => [id, { hard: 0.8, shear: id, drop: drop(id) }])), ...Object.fromEntries(['cherry', 'needles'].map(id => [id, { hard: 0.2, tool: 'hoe', shear: id, drop: () => Math.random() < 0.05 ? [{ id: 'sapling', n: 1 }] : [] }])), stonebricks: { hard: 1.5, tool: 'pickaxe', need: 0, drop: drop('stonebricks') }, stoneslab: { hard: 1.5, tool: 'pickaxe', need: 0, drop: drop('stoneslab') }, neon: { hard: 0.3, drop: drop('neon') }, neonpink: { hard: 0.3, drop: drop('neonpink') },
  glass: { hard: 0.3, drop: none }, lamp: { hard: 0.3, drop: drop('lamp') }, wool: { hard: 0.8, shear: 'wool', drop: drop('wool') }, table: { hard: 2.5, tool: 'axe', drop: drop('table') }, torch: { hard: 0, drop: drop('torch') }, campfire: { hard: 2, tool: 'axe', drop: drop('charcoal', 2) },
  weed: { hard: 0, drop: () => { const r = Math.random(); return r < 0.14 ? [{ id: 'seeds', n: 1 }] : r < 0.17 ? [{ id: 'carrot', n: 1 }] : r < 0.2 ? [{ id: 'potato', n: 1 }] : r < 0.22 ? [{ id: 'beetrootseeds', n: 1 }] : [] } }, poppy: { hard: 0, drop: drop('poppy') }, dandelion: { hard: 0, drop: drop('dandelion') },
  ...Object.fromEntries([...crops('wheat', 'wheat', 'seeds'), ...crops('beets', 'beetroot', 'beetrootseeds'), ...all('stairs', { hard: 2, tool: 'axe', drop: drop('stairs') }), ...all('trapdoor', { hard: 3, tool: 'axe', drop: drop('trapdoor') }), ...all('trapdooropen', { hard: 3, tool: 'axe', drop: drop('trapdoor') }), ...all('beda', { hard: 0.2, drop: drop('bed') }), ...all('bedb', { hard: 0.2, drop: none }), ...all('vine', { hard: 0.2, tool: 'axe', shear: 'vine', drop: none }), ...crops('carrots', 'carrot', 'carrot'), ...crops('potatoes', 'potato', 'potato'), ...all('furnace', { hard: 3.5, tool: 'pickaxe', need: 0, drop: drop('furnace') }), ...all('lit', { hard: 3.5, tool: 'pickaxe', need: 0, drop: drop('furnace') }), ...all('chest', { hard: 2.5, tool: 'axe', drop: drop('chest') }), ...all('doora', { hard: 3, tool: 'axe', drop: drop('door') }), ...all('doorb', { hard: 3, tool: 'axe', drop: none }), ...all('doorc', { hard: 3, tool: 'axe', drop: drop('door') }), ...all('doord', { hard: 3, tool: 'axe', drop: none }), ...all('ladder', { hard: 0.4, tool: 'axe', drop: drop('ladder') })]),
}
for (const [real] of FAKES) { const id = real.toLowerCase(); BREAK[`fake${id}`] = { ...BREAK[id], drop: drop(`fake${id}`) } }   // as hard as the real one
/** The rule for every block, by its number. Undefined: it cannot be broken. */
export const RULES = BLOCKS.map(b => BREAK[b.name.toLowerCase()])
const fits = (rule, tool) => rule.need === undefined || (tool?.kind === rule.tool && tool.level >= rule.need)
/** Seconds to break a block with a stack in hand; Infinity for bedrock, water and the like. */
export function breakTime(id, stack) {
  const rule = RULES[id], tool = stack && ITEMS[stack.id].tool
  return rule ? rule.hard * (fits(rule, tool) ? 1.5 : 5) / (tool && (tool.kind === rule.tool || tool.kind === 'shears' && rule.shear) ? tool.speed + (stack.up?.efficiency ? stack.up.efficiency ** 2 + 1 : 0) : 1) : Infinity
}
/** What falls out of it. */
export function loot(id, stack) {
  if (stack?.id === 'shears' && RULES[id].shear) return [{ id: RULES[id].shear, n: 1 }]
  if (!fits(RULES[id], stack && ITEMS[stack.id].tool)) return []
  const list = RULES[id].drop(), luck = stack?.up?.fortune
  if (luck && ORES.has(id) && id !== ID.ancientdebris) for (const s of list) s.n *= Math.max(1, Math.floor(Math.random() * (luck + 2)))
  else if (luck && /^(Wheat|Beets|Carrots|Potatoes)3$/.test(BLOCKS[id].name)) for (const s of list) s.n += Math.floor(Math.random() * (luck + 1))
  return list
}

// ---- stacks
/** Puts a stack into slots, first onto its like, then into free ones. Returns how many are left over. where: the slots to use, in order. */
export function stow(slots, stack, where = slots.keys()) {
  const { max } = ITEMS[stack.id], list = [...where]
  let n = stack.n
  for (const i of list) { const s = slots[i]; if (n && s && s.id === stack.id && s.n < max) { const k = Math.min(n, max - s.n); s.n += k; n -= k } }
  for (const i of list) if (n && !slots[i]) { const k = Math.min(n, max); slots[i] = { ...stack, n: k }; n -= k }
  return n
}
/** One more use of a tool or a piece of armour in slots[i]. Returns true if that broke it. */
export function wear(slots, i, by = 1) {
  const s = slots[i], it = s && ITEMS[s.id], uses = s && usesOf(s)
  const firm = s?.up?.unbreaking || 0
  if (!uses || firm && Math.random() < (it.armor ? 0.4 : 1) * firm / (firm + 1)) return false
  s.wear = (s.wear || 0) + by
  if (s.wear < uses) return false
  slots[i] = null
  return true
}
export const usesOf = s => { const it = ITEMS[s.id]; return (it.tool || it.armor || it.shield || it.bow || it.lighter || it.rod)?.uses }
/** Experience needed to get from a level to the next. */
export const levelCost = l => l < 16 ? 2 * l + 7 : l < 31 ? 5 * l - 38 : 9 * l - 158
