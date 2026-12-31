// The menus that stop the game: pause, options and statistics, laid out like Minecraft's.
import { make } from './make.js'
import { createBook } from './book.js'
import { withGoogle } from './google.js'
import { HELP } from './debug.js'
import { S, reset, set } from './settings.js'
import { stationOf } from '../world/stations.js'
import { MAIL, SECRETS, SPONSOR } from '../world/tale.js'
import { FEATS } from '../world/feats.js'
import { icon } from './tiles.js'
import { powersPage } from './lesson.js'
import { ITEMS } from '../world/items.js'

/** The pages with the login. */
export const LOGIN = ['account', 'login']
const LATER = 'Connecting to the shared world...'
/** Which menu Esc leads back to. */
export const BACK = { pause: null, group: 'pause', mode: 'pause', feats: 'pause', powers: 'pause', chart: null, guide: null, talk: null, memory: null, write: 'memory', account: 'pause', login: 'name', online: 'pause', stats: 'options', options: 'pause', sounds: 'options', video: 'options', controls: 'options', name: null }
const KEYS = [['W A S D', 'Walk'], ['Mouse', 'Look'], ['Left click', 'Mine, hit'], ['Right click', 'Build, use, eat'], ['Space', 'Jump'], ['Shift', 'Sneak, leave boat'], ['Ctrl or W twice', 'Sprint'], ['C', 'Dodge, when somebody fights you'], ['E', 'Inventory'], ['1 to 9, wheel', 'Choose item'], ['Q', 'Drop'], ['M, or hold Caps Lock', 'Map'], ['Tab', 'Who is online'], ['T', 'Chat'], ['/', 'Commands'], ['F6', 'Free camera, for operators'], ['F', 'Swap hands'], ['R', 'First power of your fruit or book'], ['X', 'Its second power'], ['Right click, book in a hand', 'Its first power'], ['Double right click', 'Its second power'], ['G', 'Fight a beaten boss again'], ['V', 'Talk to who is near'], ['F5', 'Change view'], ['F1', 'Hide interface'], ['F2', 'Screenshot'], ['F3', 'Debug screen'], ...HELP, ['F11', 'Fullscreen'], ['Esc', 'Game menu']]
const PADS = [['Left stick', 'Walk, press it to sprint'], ['Right stick', 'Look, press it to change view'], ['RT', 'Mine, hit'], ['LT', 'Build, use, eat'], ['A', 'Jump'], ['B', 'Sneak, leave boat'], ['X', 'Map'], ['Y', 'Inventory'], ['LB, RB', 'Choose item'], ['Up', 'Free camera'], ['Down', 'Drop'], ['Left', 'Talk to who is near'], ['Right', 'Swap hands'], ['Start', 'Game menu'], ['In a window', 'A takes, X half, Y moves it all, B closes']]
const THUMBS = [['Left thumb', 'Walk'], ['Right thumb', 'Look'], ['Gyroscope', 'Turn the phone to look'], ['Push it far', 'Sprint'], ['Left thumb, on wings', 'Left or right: barrel roll'], ['Mine, Attack, Use', 'What the cross points at'], ['Shield', 'Hold it up'], ['Gold buttons', 'Your two powers'], ['Tap', 'Use, hit'], ['Hold', 'Mine, eat'], ['Sneak', 'Tap or hold'], ['Three dots', 'Inventory'], ['Camera', 'Change view'], ['Speech bubble', 'Chat'], ['Round arrow', 'Upright or wide'], ['Microphone', 'Talk to who is near']]

export async function fullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen()
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  await navigator.keyboard?.lock?.(['Escape'])   // so Esc opens our menu instead of leaving the full screen
}

/** go(what): opens a menu or a window, nothing: back to the game. game: { sfx, stats, sky, link, name, who, found, leave() }. trip: in the worlds behind the gate: { title(), first(button): what is in the first menu there, keys: rows for the controls }. Its options are only those that change something there. */
export function createMenu(go, game, touch, trip) {
  const button = (text, act, wide) => { const b = make('button', wide ? 'wide' : '', text); b.onclick = () => { game.sfx('click', 0.6); act(b) }; return b }
  const slider = (key, text, min, max, wide) => {
    const input = Object.assign(make('input'), { type: 'range', min, max, value: S[key] }), label = make('span'), say = () => { label.textContent = text(S[key]); input.ariaLabel = label.textContent }
    input.oninput = () => { set(key, +input.value); say() }
    input.onchange = () => game.sfx('click', 0.6)
    say()
    return make('label', wide ? 'slide wide' : 'slide', input, label)
  }
  const cycle = (key, text, choices) => {   // choices: [value, name]
    const at = () => Math.max(0, choices.findIndex(([v]) => v === S[key])), say = b => { b.textContent = `${text}: ${choices[at()][1]}` }
    const b = button('', b => { set(key, choices[(at() + 1) % choices.length][0]); say(b) })
    say(b)
    return b
  }
  const ON = [[true, 'ON'], [false, 'OFF']], percent = name => v => `${name}: ${v ? `${v}%` : 'OFF'}`
  const full = () => document.fullscreenEnabled ? [button(`Fullscreen: ${document.fullscreenElement ? 'ON' : 'OFF'}`, () => fullscreen().catch(() => {}))] : []
  const table = rows => make('dl', 'wide', ...rows.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]))
  const time = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map(n => String(n).padStart(2, '0')).join(':')
  const shared = () => game.link.where === 'shared'
  const book = createBook(go, game, touch)
  const field = (name, more) => Object.assign(make('input'), { placeholder: name, ariaLabel: name, required: true, ...more }), NAME = { maxLength: 16, pattern: '[A-Za-z0-9_ ]{2,16}', title: 'Two to sixteen letters or numbers' }
  /** Before the first step into a world: who are we? Closing it keeps the name we were given. */
  const christen = () => {
    const there = () => shared() || game.link.where === 'alone'
    const note = make('p', 'wide note'), text = field('Your name', { ...NAME, value: game.typed || '', autocomplete: 'nickname', autocapitalize: 'words', spellcheck: false, enterKeyHint: 'go' }), form = make('form', 'write wide', text)
    note.role = 'status'
    game.unnamed = why => { note.textContent = why; text.select() }
    form.onsubmit = e => { e.preventDefault(); note.textContent = there() ? 'One moment...' : LATER; game.link.name(text.value.trim()) }
    text.oninput = () => { game.typed = text.value }   // the world may come only now, and with it this page anew
    if (!touch) setTimeout(() => text.focus(), 20)
    return [make('p', 'wide', `This is how others see you. If you skip it, you are ${game.name}.`), form, button('Join World', () => form.requestSubmit(), true), button('Log In', () => go('login')), button('Skip for now', () => go()), note]
  }
  /** Who we are: with an ID and a password or with Google our things are ours on every device. */
  const account = () => {
    const { me } = game.link, { as, google, linked } = me, note = make('p', 'wide note')
    note.role = 'status'
    const here = shared(), draft = game.draft   // what they have typed so far: when the world comes this page is made anew
    draft.waits = !here
    const out = button('Log Out', () => { if (here) go(); game.link.out(); if (!here) go('account') }, !here)
    if (!here && game.link.banned) return [make('p', 'wide', 'You were sent out of the shared world for good.')]
    if (game.link.where === 'elsewhere') return [make('p', 'wide', 'You are playing on another device or in another window.'), button('Play Here', () => { go(); game.link.join() }, true), ...(as ? [out] : [])]
    const ask = (...what) => {
      note.textContent = shared() ? 'One moment...' : LATER
      if (shared()) game.link.send(['account', ...what])
    }
    game.refused = text => { draft.kind = ''; note.textContent = text }
    if (!here) { note.textContent = LATER; game.link.join(() => note.isConnected) }
    if (as && !here) return [make('p', 'wide', as === 'google' ? 'Logged in with Google' : `Logged in as ${as}`), note, out]
    if (as) {
      Object.assign(draft, { id: '', pass: '', kind: '' })
      const text = field('Your name', { value: game.name, ...NAME }), form = make('form', 'write wide', text)
      form.onsubmit = e => { e.preventDefault(); note.textContent = 'One moment...'; game.link.name(text.value.trim()) }
      game.unnamed = why => { note.textContent = why }
      return [make('p', 'wide', as === 'google' ? 'Logged in with Google' : `Logged in as ${as}${linked ? '. Google is connected' : ''}`), form, ...(google && !linked ? [withGoogle('Connect Google', me, note, word => ask('link', word), () => game.sfx('click', 0.6))] : []), button('Save Name', () => form.requestSubmit()), out, note]
    }
    const id = field('ID', { maxLength: 16, minLength: 3, pattern: '[A-Za-z0-9_ ]{3,16}', title: 'Letters, numbers or _', autocomplete: 'username', autocapitalize: 'none', spellcheck: false }), pass = field('Password', { type: 'password', maxLength: 128, autocomplete: 'current-password' }), form = make('form', 'write wide', id, pass)
    let kind = 'in'
    id.value = draft.id; pass.value = draft.pass
    form.oninput = () => { draft.id = id.value; draft.pass = pass.value }
    const enter = as => () => { kind = as; pass.autocomplete = as === 'new' ? 'new-password' : 'current-password'; form.requestSubmit() }
    form.onsubmit = e => { e.preventDefault(); draft.kind = kind; ask(kind, id.value.trim(), pass.value) }
    form.append(Object.assign(make('button'), { hidden: true }))   // Enter logs in
    const list = [make('p', 'wide', 'Without an account your things are kept only in this browser. With one you have them on every device. A new one takes along what you carry now.'), form, button('Log In', enter('in')), button('Create Account', enter('new')), note]
    if (here && draft.kind) { kind = draft.kind; draft.kind = ''; ask(kind, draft.id.trim(), draft.pass) }   // they pressed the button before the world was there
    if (google && here) list.splice(-1, 0, withGoogle('Continue with Google', me, note, word => ask('google', word), () => game.sfx('click', 0.6)))
    if (!touch) setTimeout(() => (id.value ? pass : id).focus(), 20)
    return list
  }
  /** A message to Aayush. It is read behind /admin; without the shared world there is only the mail. */
  const letter = () => {
    const note = make('p', 'wide note'), text = Object.assign(make('textarea'), { placeholder: 'What do you have in mind?', ariaLabel: 'Your message', required: true, maxLength: 1000, rows: 5, value: game.letter || '' }), back = Object.assign(field('How can I reach you?', { maxLength: 100, required: false, autocomplete: 'email', autocapitalize: 'none' }), { ariaLabel: 'Your mail or another way to reach you' }), form = make('form', 'write wide', text, back)
    note.role = 'status'
    const send = button('Send', () => form.requestSubmit())
    text.oninput = () => { game.letter = text.value }   // it stays when they look away
    form.onsubmit = e => {
      e.preventDefault()
      if (!text.value.trim()) return
      if (!shared()) { note.textContent = 'The shared world is not here right now. Use the mail button instead.'; return }
      send.disabled = true; note.textContent = 'One moment...'; game.link.send(['letter', text.value, back.value])
    }
    game.answered = why => { send.disabled = false; note.textContent = why || 'It is with me now. Thank you!'; if (!why) { text.value = game.letter = ''; game.sfx('level', 0.4) } }
    if (!touch) setTimeout(() => text.focus(), 20)
    return [make('p', 'wide', 'Only I read this. Leave a mail or a name if you want an answer.'), form, send, button('Use Your Mail App', () => { location.href = `mailto:${MAIL}?body=${encodeURIComponent(text.value)}` }), note]
  }
  const chart = () => {
    const c = game.chart(i => { game.sfx('click', 0.6); game.visit(i); go() }), { here, near, far } = game.station(), name = i => stationOf(i).area, tap = touch ? 'Tap' : 'Click'
    return make('div', 'atlas', c, make('footer', '', make('p', '', here < 0 ? `You can only fly from a station. The nearest is ${name(near)}, ${far} blocks away.` : `You are at ${name(here)}. ${tap} another number to fly there.`), button('Close', () => go())))
  }
  const players = () => shared() ? [button(`Players: ${game.online.count()}`, () => go('online')), button(`Party: ${game.talk.group || 'None'}`, () => go('group'))] : [], quit = () => button('Save and Quit', () => { game.link.save(); setTimeout(() => location.reload(), 400) }, true)
  const sponsor = () => button('Sponsor Me', () => open(SPONSOR, '_blank', 'noopener'), true)
  /** Parties: who is in one hears the others from anywhere, and fights lords with them. */
  const group = () => {
    if (!shared()) return [make('p', 'wide', 'Parties work in the shared world.')]
    const { talk } = game, box = make('div', 'groups wide'), WORD = { maxLength: 32, required: false, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'go' }, note = make('p', 'wide note'), text = field('Name of a new party', { ...NAME, autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }), word = field('Password, if you want one', WORD), form = make('form', 'write wide', text, word)
    note.role = 'status'; talk.refused = why => { note.textContent = why }
    let opening = '', typed = ''   // the group whose password is being typed: the list is made anew whenever somebody joins one
    const ask = name => { const key = field(`Password of ${name}`, { ...WORD, required: true, value: typed }), f = make('form', 'write', key); key.oninput = () => { typed = key.value }; f.onsubmit = e => { e.preventDefault(); note.textContent = ''; talk.join(name, key.value.trim()) }; f.append(button(`Join ${name}`, () => f.requestSubmit())); f.lastChild.type = 'button'; setTimeout(() => key.focus(), 20); return f }
    let was = talk.group
    const draw = talk.changed = () => {
      if (talk.group !== was) { was = talk.group; opening = typed = note.textContent = '' }
      const mine = talk.groups.find(g => g[0] === talk.group), others = talk.groups.filter(g => g !== mine)
      box.replaceChildren(
        ...(mine ? [make('p', '', `You are in ${mine[0]}: ${mine[1].join(', ')}`), button(`Your Microphone: ${talk.on ? 'On' : 'Off'}`, async () => { if (talk.on) talk.leave(); else await talk.press(); draw() }), button(`Nearby Players: ${S.nearby ? 'On' : 'Off'}`, () => { talk.nearby(); draw() }), button('Leave the Party', () => talk.join(''))] : []),
        ...others.map(([name, who, locked]) => { if (locked && opening === name) return ask(name); const b = button(`Join ${name} (${who.length} of 8)${locked ? ', Password' : ''}`, () => { note.textContent = ''; if (locked) { opening = name; typed = ''; draw() } else talk.join(name) }); b.title = who.join(', '); b.disabled = who.length > 7; return b }))
    }
    form.onsubmit = e => { e.preventDefault(); note.textContent = ''; talk.join(text.value.trim(), word.value.trim()); text.value = word.value = '' }
    draw()
    return [make('p', 'wide', 'A party hears each other from anywhere and fights bosses together. For each more of you at the fight, a boss gains his full health again and hits half as hard again. You still talk with players near you, unless you turn that off.'), box, note, form, button('Create Party', () => form.requestSubmit(), true)]
  }
  /** What one can achieve, how far one is, and what it brings. Reading about Aayush comes first. */
  const feats = () => {
    const picture = id => Object.assign(new Image(), { src: icon(id), alt: '' }), bar = (n, of) => { const e = make('progress'); e.max = of; e.value = n; e.ariaLabel = `${n} of ${of}`; return e }
    const row = f => {
      const has = game.feats.has(f.id), n = has ? f.of : Math.min(f.of, Math.floor(f.count(game))), what = make('p', '', make('b', '', f.name), make('span', '', f.text))
      if (!has && f.of > 1) what.append(make('span', 'far', bar(n, f.of), `${n}/${f.of}`))
      return make('li', has ? 'has' : '', make('i', '', picture(f.item)), what, make('ul', '', ...f.gift.map(([id, n]) => make('li', '', picture(id), `${n > 1 ? `${n} ` : ''}${ITEMS[id].name}`))))
    }
    const part = (title, all) => [make('h3', 'wide', title, make('span', '', `${all.filter(f => game.feats.has(f.id)).length} / ${all.length}`)), make('ul', 'feats wide', ...all.map(row))]
    const i = SECRETS.findIndex(s => !game.found.has(s.id)), total = make('div', 'total wide', bar(game.feats.size, FEATS.length), make('span', '', `${game.feats.size} of ${FEATS.length} done`))
    return [total, ...part('My story: the best rewards', FEATS.filter(f => f.story)), ...(i < 0 ? [] : [button(`Next Station: ${SECRETS[i].area}`, () => { go(); game.visit(i) }, true)]), ...part('Adventure', FEATS.filter(f => !f.story))]
  }
  const debug = () => button(`Debug Screen: ${game.numbers() ? 'ON' : 'OFF'}`, () => { game.numbers(true); go('options') })
  const first = b => { b.classList.add('first'); return b }, pairs = all => { if (all.length % 2) all.at(-1).classList.add('wide'); return all }   // what has a key or a button of its own on the screen is not in the menu as well
  const PAGES = {
    feats: ['Achievements', feats],
    powers: ['Powers', () => [powersPage(game, touch)]],
    group: ['Party', group],
    write: ['Send a Message', letter],
    pause: ['Game Menu', () => [
      make('p', 'wide', shared() ? `${game.who} ${game.who === 1 ? 'player' : 'players'} here. What you build stays` : game.link.where === 'elsewhere' ? 'You are playing on another device' : 'Your own world. This browser keeps it'),
      first(button('Back to Game', () => go(), true)), ...(!shared() && !game.link.banned ? [button(game.link.where === 'elsewhere' ? 'Play Here' : 'Join the Shared World', () => { go(); game.link.join() }, true)] : []),
      ...(game.leave ? [button('Go to the Projects', () => { go(); game.projects() }, true)] : []),
      ...pairs([
        button(`Achievements: ${game.feats.size}/${FEATS.length}`, () => go('feats')), button('Powers', () => go('powers')), ...(shared() ? players().slice(touch ? 0 : 1) : []),
        ...(game.staff() ? [button(`Mode: ${game.mode[0].toUpperCase()}${game.mode.slice(1)}`, () => go('mode'))] : []), ...(touch && game.staff() ? [button('Free Camera', () => { go(); game.float() })] : []),
        button('Account', () => go('account')), button('Options...', () => go('options')), button('Sponsor Me', () => open(SPONSOR, '_blank', 'noopener')),
      ]),
      quit(),
      ...(touch ? [] : [make('p', 'wide keys', ...[['E', 'Inventory'], ['M', 'Map'], ['T', 'Chat'], ['Tab', 'Players'], ['F3', 'Debug'], ...(game.staff() ? [['F6', 'Free camera']] : [])].map(([key, what]) => make('span', '', make('kbd', '', key), what)))]),
    ]],
    mode: ['Game Mode', () => ['survival', 'creative', 'spectator'].map(m => button(`${m[0].toUpperCase()}${m.slice(1)}`, () => { go(); game.play(m) }, true))],
    account: ['Account', account], login: ['Log In', account],
    name: ['Enter Your Name', christen],
    online: ['Players', () => [make('p', 'wide', game.online.count()), Object.assign(game.online.list(), { className: 'folk wide' })]],
    options: ['Options', () => trip ? [button('Sounds...', () => go('sounds')), button('Controls...', () => go('controls')), debug(), ...full()] : [
      slider('fov', v => `FOV: ${v === 70 ? 'Normal' : v === 110 ? 'Quake Pro' : v}`, 30, 110), shared() ? Object.assign(button('Difficulty: Normal', () => {}), { disabled: true, title: 'The shared world has one for everybody' }) : cycle('difficulty', 'Difficulty', [[0, 'Peaceful'], [1, 'Easy'], [2, 'Normal'], [3, 'Hard']]),
      button('Sounds...', () => go('sounds')), button('Video Settings...', () => go('video')), button('Controls...', () => go('controls')), button('Statistics', () => go('stats')), debug(), ...full(),
    ]],
    sounds: ['Sound Options', () => [slider('master', percent('Master Volume'), 0, 100, true), ...(trip ? [] : [slider('blocks', percent('Blocks'), 0, 100), slider('creatures', percent('Creatures'), 0, 100), slider('weather', percent('Rain and Water'), 0, 100)]), slider('you', percent('You'), 0, 100), slider('voice', percent('Voices of Others'), 0, 100), button(`Hear Other Players: ${S.hear ? 'On' : 'Off'}`, () => { set('hear', !S.hear); go('sounds') }), button(`Your Microphone: ${game.talk.on ? 'On' : 'Off'}`, async () => { if (game.talk.on) game.talk.leave(); else await game.talk.press(); go('sounds') }), make('p', 'note', 'Voices go straight from browser to browser. Whoever you talk with could find out your internet address.')]],
    video: ['Video Settings', () => [Object.assign(cycle('quality', 'Quality', [['auto', 'Auto'], ['ultra', 'Ultra'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['potato', 'Potato']]), { title: 'Auto follows what this machine can draw smoothly' }), cycle('fine', 'Graphics', [[true, 'Fancy'], [false, 'Fast']]), cycle('shaders', 'Shaders', ON), cycle('view', 'Render Distance', [[0, 'Auto'], [4, '4 chunks'], [6, '6 chunks'], [8, '8 chunks'], [10, '10 chunks'], [14, '14 chunks'], [20, '20 chunks']]), cycle('smooth', 'Max Framerate', [[false, '60 fps'], [true, 'Unlimited']]), slider('bright', v => `Brightness: ${v ? v === 100 ? 'Bright' : `+${v}%` : 'Moody'}`, 0, 100), cycle('bob', 'View Bobbing', ON), cycle('gui', 'GUI Scale', [[0, 'Auto'], [2, 'Small'], [3, 'Normal'], [4, 'Large']]), ...full()]],
    controls: ['Controls', () => [
      slider('speed', v => `Sensitivity: ${v === 200 ? 'HYPERSPEED!!!' : v ? `${v}%` : '*yawn*'}`, 0, 200), cycle('invert', touch ? 'Invert Look' : 'Invert Mouse', ON), ...(trip ? [] : [cycle('hop', 'Auto-Jump', ON), ...(touch ? [] : [slider('wings', v => `Elytra Mouse: ${v}%`, 10, 200)]), cycle('roll', 'Barrel Roll', ON), cycle('chase', 'Auto 3rd Person', ON)]),
      ...(touch ? [make('p', 'wide', 'Gyroscope: turn the phone to look'), cycle('gyro', 'Gyroscope', ON), slider('tilt', v => `Sensitivity: ${v}%`, 10, 300), ...(trip ? [] : [button('Move and Resize Buttons', () => { go(); game.arrange() }, true)])] : trip ? [] : [cycle('sneak', 'Sneak', [[false, 'Hold'], [true, 'Toggle']]), cycle('run', 'Sprint', [[false, 'Hold'], [true, 'Toggle']])]), table(trip ? trip.keys() : document.body.classList.contains('pad') ? PADS : touch ? THUMBS : KEYS),
      button('Reset All Options', () => { reset(); go('controls') }, true),
    ]],
    stats: ['Statistics', () => { const s = game.stats; return [table([['Time played', time(s.time)], ['Days', game.sky.days + 1], ['Distance walked', `${Math.round(s.walked)} blocks`], ['Jumps', s.jumps], ['Blocks mined', s.mined], ['Blocks placed', s.placed], ['Things crafted', s.crafted], ['Creatures killed', s.killed], ['Deaths', s.deaths]])] }],
  }
  if (trip) PAGES.pause = [trip.title, () => [...trip.first(button), ...players(), button('Options...', () => go('options'), true), sponsor(), quit()]]
  return what => { if (what === 'chart') return chart(); if (book[what]) return book[what](); const [title, parts] = PAGES[what]; return make('div', 'menu', make('h2', '', what === 'pause' && trip ? title() : title), ...parts(), ...(BACK[what] ? [button('Done', () => go(BACK[what]), true)] : [])) }
}
