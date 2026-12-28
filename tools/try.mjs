// node tools/try.mjs: the game on this computer with a panel of buttons, to look at every power, lord and cave. A world of its own in the browser: no server, no database, nothing of it ever goes live.
import { createServer } from 'vite'
import conf from '../vite.config.js'

const PORT = 5230
const swaps = {
  '/game/play.js': [['\n  return player\n', '\n  window.__try = link\n  return player\n']],
  '/game/realm.worker.js': [['!me?.pos ? spot : null)', '!me?.pos ? spot : null, true, null, true)'], ['  last = performance.now()\n', '  realm.role(p, true); last = performance.now()\n']],
  '/world/realm.js': [["p.once('cmd', 0.3) ? ", 'true ? ']],
  '/world/commands.js': [['return function run(p, text) {', `return function run(p, text) { if (String(text)[0] === '!') try { return [new Function('p', 'game', 'LAIRS', 'HALLS', 'place', 'ground', String(text).slice(1))(p, game, LAIRS, HALLS, place, (x, z) => { let y = H - 3; while (y > 2 && (!game.world.get(x, y - 1, z) || BLOCKS[game.world.get(x, y - 1, z)].soft)) y--; return y })].filter(Boolean).map(String) } catch (e) { return ['Test: ' + e.message] }`]],
}
const spy = { name: 'try', enforce: 'pre',
  transform(code, id) { const at = Object.keys(swaps).find(k => id.split('?')[0].endsWith(k)); if (!at) return; code = code.replace(/\r\n/g, '\n'); for (const [a, b] of swaps[at]) { if (!code.includes(a)) throw new Error(`try.mjs: ${at} no longer has ${a}`); code = code.replace(a, () => b) } return code },
  transformIndexHtml: (html, { path }) => /^\/(index\.html)?$/.test(path) ? [{ tag: 'script', attrs: { type: 'module' }, children: `(${panel})()`, injectTo: 'body' }] : undefined }

function panel() {
  const lords = { emberlord: '', firedragon: '', frostdragon: '', earthdragon: '', patolli: '', gaara: '', crocodile: '', blackbeard: '', blueoni: '', redoni: 'blueoni', ogress: 'redoni', kaido: 'ogress', thundergod: '' }
  const slot = id => `!const i = ${'POWER'}; p.slots[i] = { id: '${id}', n: 1 }; return 'R, then X: ${id}'`.replace('POWER', '42'), SAY = { patolli: 'Patolli, Licht', gaara: 'Gaara, Shukaku', kaido: 'Kaido (3 forms)', blueoni: 'Queen', redoni: 'King', ogress: 'Big Mom', thundergod: 'Enel' }
  const groups = {
    'Help me': [['Nothing hurts me', "!p.safe = p.safe === Infinity ? 0 : Infinity; return p.safe ? 'Nothing hurts you' : 'You can be hurt again'"], ['Boss almost dead', "!let n = 0; for (const m of game.mobs.list) if (m.kind.lord && !m.sleeps && !m.dying) { m.hp = Math.min(m.hp, 5); n++ } return n ? 'One blow is enough' : 'No boss is awake'"], ['Day', 'time set day'], ['Night', 'time set night'], ['Heal', 'heal'], ['Best gear', ['give @s netherite_sword', 'give @s stormwings', 'give @s shield', 'give @s netherite_chestplate']], ['Remove monsters', 'removeall']],
    'Powers (R first, X second)': ['thunderfruit', 'dragonfruit', 'darkfruit', 'sandfruit', 'pterafruit', 'brachiofruit', 'soulfruit', 'grimoire', 'sandgourd'].map(id => [id, slot(id)]),
    'True fruits (R first, X second)': ['flamefruit', 'icefruit', 'sparkfruit', 'smilefruit', 'ancientfruit', 'bladefruit', 'thornfruit', 'waxfruit', 'bombfruit', 'kilofruit', 'molefruit', 'handfruit'].map(id => [id, slot('true' + id)]),
    'Things to hit': [['5 zombies', Array.from({ length: 5 }, (_, i) => `!const x = -Math.sin(p.yaw), z = -Math.cos(p.yaw); game.mobs.add('zombie', p.me.pos.x + x * 8 + z * (${i} - 2) * 2, p.me.pos.y + 0.5, p.me.pos.z + z * 8 - x * (${i} - 2) * 2)`)]],
    'One-use fruits (right click)': [['Book in other hand (right click, double)', "!p.slots[40] = { id: 'grimoire', n: 1 }; return 'Right click, then double right click'"], ['All 12, 16 of each', ['flamefruit', 'icefruit', 'sparkfruit', 'smilefruit', 'ancientfruit', 'bladefruit', 'thornfruit', 'waxfruit', 'bombfruit', 'kilofruit', 'molefruit', 'handfruit'].map(id => `give @s ${id} 16`)]],
    'Those who drop them': ['firemage', 'icemage', 'stormmage', 'lionman', 'spino', 'mr1', 'mr3', 'mr5', 'allsunday'].map(n => [n, `!game.mobs.add('${n}', p.me.pos.x - Math.sin(p.yaw) * 6, p.me.pos.y + 0.5, p.me.pos.z - Math.cos(p.yaw) * 6)`]),
    'Bosses': Object.entries(lords).map(([n, after]) => [SAY[n] || n, `!const l = LAIRS.find(l => l.name === '${n}' || l.first === '${n}' || '${n}' === 'patolli' && l.name === 'thornking'); delete p.stats['slew_' + l.name]; ${after ? `p.stats.slew_${after} = 1;` : ''} const [x, y, z] = l.at, a = x + 8, c = z + 3; place(p, [a + 0.5, l.open ? ground(a, c) : y + 0.2, c + 0.5])`]),
    'Kaido, straight to': [['Dragon', '!game.mobs.add("azure", p.me.pos.x + 9, p.me.pos.y + 1, p.me.pos.z)'], ['Half dragon', '!game.mobs.add("shuten", p.me.pos.x + 9, p.me.pos.y + 1, p.me.pos.z)']],
    'Caves': ['crystal', 'lava', 'mushroom', 'lake', 'ruin', 'hoard'].map(t => [t, `!const h = HALLS.find(h => h.theme === '${t}' && h.door); for (let i = -4; i < 5; i++) for (let k = 5; k < 9; k++) if (!game.world.get(h.x + i, h.y + 1, h.z + k) && !game.world.get(h.x + i, h.y + 2, h.z + k)) return place(p, [h.x + i + 0.5, h.y + 1.2, h.z + k + 0.5])`]).concat([['Walk in from outside', "!const h = HALLS.find(h => h.theme === 'mushroom' && h.door), [x, y, z] = h.door; place(p, [x + 0.5, ground(x, z) + 0.2, z + 0.5])"]]),
  }
  const box = document.createElement('div'), open = document.createElement('button'), list = document.createElement('div'); box.append(open, list); open.textContent = 'Test panel'; box.hidden = true; box.id = 'try'
  Object.assign(box.style, { position: 'fixed', left: '8px', top: '8px', zIndex: 9999, maxWidth: '230px', maxHeight: '92vh', overflow: 'auto', font: '13px/1.3 sans-serif', color: '#fff', background: '#111d', padding: '6px' }); list.hidden = innerWidth < 1000
  const css = b => Object.assign(b.style, { margin: '2px', padding: '6px 8px', background: '#2c4a7a', color: '#fff', border: 0, cursor: 'pointer', font: 'inherit' }); css(open); open.onclick = e => { e.stopPropagation(); list.hidden = !list.hidden; open.blur() }
  const run = async all => { for (const c of [all].flat()) { window.__try?.send(['cmd', c]); await new Promise(r => setTimeout(r, 60)) } }
  for (const [title, all] of Object.entries(groups)) { const h = document.createElement('div'); h.textContent = title; h.style.margin = '8px 2px 2px'; list.append(h); for (const [name, what] of all) { const b = document.createElement('button'); b.textContent = name; css(b); b.onclick = e => { e.stopPropagation(); b.blur(); run(what) }; list.append(b) } }
  for (const kind of ['pointerdown', 'mousedown', 'touchstart']) box.addEventListener(kind, e => e.stopPropagation())
  document.body.append(box); setInterval(() => { box.hidden = !window.__try || document.getElementById('hud').hidden || !!document.pointerLockElement }, 200)
}
const server = await createServer({ ...conf, configFile: false, root: new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), cacheDir: 'node_modules/.vite-try', worker: { format: 'es', plugins: () => [spy] }, plugins: [...conf.plugins.filter(p => p.name !== 'realm'), spy], server: { port: PORT, strictPort: true, host: '127.0.0.1', hmr: false } })
await server.listen(); console.log(`Open http://127.0.0.1:${PORT}/`)
