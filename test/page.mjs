// npm run test:page: the page itself, in a real browser without a window: through the film into the world, then the scroll for Tsunade, which every other test missed. CHROME names the browser, SOFT=1 draws without a graphics card.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WebSocket } from 'ws'

const PORT = 5239, soft = process.env.SOFT || process.env.CI, chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync), rest = ms => new Promise(r => setTimeout(r, ms))
if (!chrome) { console.log('page: no Chrome here, nothing tested'); process.exit(process.env.CI ? 1 : 0) }
const dir = mkdtempSync(join(tmpdir(), 'page-')), site = spawn(process.execPath, ['tools/try.mjs'], { env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] }), web = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--window-size=900,600', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...soft ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [], 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
const done = async (code, text) => { console.log(text); site.kill(); web.kill(); await rest(500); try { rmSync(dir, { recursive: true, force: true }) } catch {} process.exit(code) }
setTimeout(done, soft ? 420e3 : 100e3, 1, 'page: took too long')
try {
  const devtools = new Promise(r => { let all = ''; web.stderr.on('data', d => { const at = /ws:\/\/[^/]+/.exec(all += d); if (at) r(at[0].slice(5)) }) }); await new Promise(r => site.stdout.on('data', d => /Open/.test(d) && r()))
  const host = await devtools, tab = (await (await fetch(`http://${host}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl), waits = new Map(), wrong = []; let id = 0; await new Promise(r => ws.on('open', r))
  ws.on('message', m => { const d = JSON.parse(m); if (d.id) waits.get(d.id)(d.result); else if (d.method === 'Runtime.exceptionThrown') wrong.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text) })
  const send = (method, params = {}) => new Promise(r => { waits.set(++id, r); ws.send(JSON.stringify({ id, method, params })) }), js = async e => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value, until = async (what, e, ms = soft ? 200e3 : 60e3) => { for (const end = Date.now() + ms; Date.now() < end; await rest(200)) if (await js(e)) return; assert.fail(`${what}; the page shows: ${(await js('document.body.innerText'))?.slice(0, 300)}`) }
  const press = text => js(`(() => { const b = [...document.querySelectorAll('.talk button')].find(b => b.textContent === '${text}' && b.offsetParent); b?.click(); return !!b })()`), tell = code => js(`__try.send(['cmd', ${JSON.stringify('!' + code)}])`)
  await send('Runtime.enable'); await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `let held = null; const tell = () => setTimeout(() => document.dispatchEvent(new Event('pointerlockchange'))); Object.defineProperty(document, 'pointerLockElement', { get: () => held }); Element.prototype.requestPointerLock = function () { held = this; tell(); return Promise.resolve() }; document.exitPointerLock = () => { held = null; tell() }; Document.prototype.hasFocus = () => true; localStorage.name = 'Tester'; localStorage.settings = JSON.stringify({ master: 0, quality: 'potato' })` })   // nobody's mouse is taken
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` })
  await until('the first page is ready', `!!document.querySelector('#gate.ready') && !document.getElementById('enter').inert`); await js(`document.getElementById('sound').click()`)
  await until('the film can be skipped', `(() => { const s = document.getElementById('skip'); if (!s || s.hidden) return !!document.getElementById('hud') && !document.getElementById('hud').hidden; s.click(); return false })()`); await until('we are in the world', `!!window.__try && !document.getElementById('hud').hidden`)
  await rest(2500); await tell(`p.safe = Infinity; p.slots[5] = { id: 'snakescroll', n: 1 }; const t = game.mobs.list.find(m => m.tale === 'leafhokage'); place(p, [t.pos.x + 2, t.pos.y, t.pos.z]); return 'there'`); await rest(2500)
  await tell(`p.tell('talk', 'leafhokage'); return 1`); await until('Tsunade speaks', `/Give me that scroll/.test(document.querySelector('.talk p')?.textContent)`); await press('Next'); await rest(300); await until('and says what to do', `/letter to Jiraiya/.test(document.querySelector('.talk p')?.textContent)`)
  const bag = `document.body.textContent.match(/BAG [\\w,]*!/g)?.at(-1) || ''`; let has = ''; for (let i = 0; i < 20 && !/letter/.test(has); i++) { await tell(`return 'BAG ' + p.slots.map(s => s?.id || '').filter(Boolean).join() + '!'`);   // the chat is hidden behind the window, but there
    await rest(600); has = await js(bag) } assert(/tsunadeletter/.test(has) && !/snakescroll/.test(has), `she takes the scroll and gives the letter: ${has}`)
  assert.deepEqual(wrong, [], 'nothing went wrong on the page'); await done(0, 'page ok')
} catch (e) { await done(1, `page: ${e.message}`) }
