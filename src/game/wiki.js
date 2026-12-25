// Where each sound is on minecraft.wiki: 'Name*4' stands for Name1.ogg to Name4.ogg. Only links: nothing of it is on our site. Sounds missing here play our own.
const HOME = 'https://minecraft.wiki/images/'
const set = (name, step, dig, brk) => ({ [`${name}.step`]: step, [`${name}.dig`]: dig, [`${name}.break`]: brk })
const LIST = {
  ...set('stone', 'Stone_hit*6', 'Stone_mining*6', 'Stone_dig*4'), ...set('ore', 'Stone_hit*6', 'Stone_mining*6', 'Stone_dig*4'), ...set('wood', 'Wood_hit*6', 'Wood_mining*6', 'Wood_dig*4'),
  ...set('grass', 'Grass_hit*6', 'Grass_mining*6', 'Grass_dig*4'), ...set('dirt', 'Gravel_hit*4', 'Gravel_mining*4', 'Gravel_dig*4'), ...set('sand', 'Sand_hit*5', 'Sand_mining*5', 'Sand_dig*4'),
  ...set('snow', 'Snow_dig*4', 'Snow_dig*4', 'Snow_dig*4'), ...set('cloth', 'Cloth_dig*4', 'Cloth_dig*4', 'Cloth_dig*4'), ...set('scaffold', 'Scaffolding_hit*7', 'Scaffolding_dig*4', 'Scaffolding_dig*4'), ...set('glass', 'Stone_hit*6', 'Stone_mining*6', 'Glass_dig*3'),
  hurt: 'Player_hurt*3', die: 'Player_hurt*3', eat: 'Eat*3', burp: 'Burp', land: 'Fall_damage_small', splash: 'Water_splash*2', swim: 'Swim*4', surface: 'Exiting_water*3',
  swing: 'Weak_attack*4', hit: 'Strong_attack*6', crit: 'Critical_attack*3', shield: 'Shield_block*5', broke: 'Random_break', bow: 'Bow_shoot', rocket: 'Firework_launch', stuck: 'Arrow_hit*4',
  pickup: 'Pop', love: 'Pop', craft: 'Click', click: 'Click', xp: 'Successful_hit', level: 'Random_levelup', chest: 'Chest_open', shut: 'Chest_close*3', open: 'Door_open', close: 'Door_close',
  furnace: 'Furnace_fire_crackle*5', burn: 'Fire', fizz: 'Fizz', fuse: 'Fuse', boom: 'Explosion*4', flint: 'Flint_and_steel_click', lava: 'Lava_pop', fill: 'Fill_water_bucket*3', pour: 'Empty_water_bucket*3',
  rain: 'Rain*4', stream: 'Water*2',
  golem: 'Iron_golem_hurt*2', golemhit: 'Iron_golem_throw', copper: 'Copper_Trapdoor_toggle*4', copperup: 'Copper_Door_toggle*3', copperstep: 'Copper_step*6', portal: 'Nether_portal_ambient',
  villager: 'Villager_idle*3', cow: 'Cow_idle*4', pig: 'Pig_idle*3', sheep: 'Sheep*3', hen: 'Chicken_idle*3', zombie: 'Zombie_idle*3', skeleton: 'Skeleton_idle*3', spider: 'Spider_idle*4', slime: 'Slime_small*5', creeper: 'Creeper_hurt*4',
  enderman: 'Enderman_idle*5', stare: 'Enderman_stare', warp: 'Teleport*1', row: 'Boat_paddle_water*1',
}
/** Sounds we have no recording of our own for, and which of ours plays then. */
export const INSTEAD = { 'scaffold.step': 'wood.step', 'scaffold.dig': 'wood.dig', 'scaffold.break': 'wood.break', copper: 'ore.break', copperup: 'open', copperstep: 'stone.step', golem: 'ore.break', golemhit: 'hit', enderman: 'villager', stare: 'fizz', warp: 'love', row: 'swim', rocket: 'fizz' }
/** The addresses of every sound's takes. */
export const WIKI = Object.fromEntries(Object.entries(LIST).map(([name, what]) => { const [file, n] = what.split('*'); return [name, n ? Array.from({ length: +n }, (_, i) => `${HOME}${file}${i + 1}.ogg`) : [`${HOME}${file}.ogg`]] }))
