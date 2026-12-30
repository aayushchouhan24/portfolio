import { DIVE, DURATION, LAND } from './film/story.js'
import { decipher } from './film/decipher.js'
import { loadPack } from './film/pack.js'
import { feel } from './tilt.js'
import { S, set } from './game/settings.js'

const $ = id => document.getElementById(id)
const theme = new Audio()   // gets its file when the picture has loaded: that needs the bandwidth first
let asked, opened, again = null, whole = false, seen = false   // again: 'sound' or 'mute', when the page started itself anew (see play.js): nobody has to click then. The film runs until there is a world; whole: all of it, for they had not seen it yet. seen: a good part of it has run
try { again = sessionStorage.again || null; sessionStorage.removeItem('again'); if (again?.endsWith('film')) { whole = true; again = again.split(' ')[0] } } catch {}   // no storage: never

// Ctrl is how one runs and the wheel picks an item: together they would zoom the page. F5 changes the camera and would start it anew. The page without a picture keeps both
const game = () => !document.body.classList.contains('plain')
addEventListener('wheel', e => { if (e.ctrlKey && game()) e.preventDefault() }, { passive: false, capture: true })
addEventListener('keydown', e => { if (e.code === 'F5' && game()) e.preventDefault() }, true)

/** Phones play in full screen, and that needs a finger: call it in a tap. */
const phone = matchMedia('(pointer: coarse)').matches
const full = async () => { if (phone && !document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }) }

function fadeOut() {
  const step = setInterval(() => {
    theme.volume = Math.max(0, theme.volume - 0.02)
    if (!theme.volume) { theme.pause(); clearInterval(step) }
  }, 50)
}

addEventListener('gamepadconnected', () => import('./pad.js'), { once: true })   // it tells of itself with its first button

/** Something did not arrive. After an update of the site the files an open tab still wants are gone, and only a new start gets the new ones: so the page starts itself anew, and whoever was in the film already sees it from the start. The plain page is only for a browser that cannot draw, or when three starts in a row did not help. */
function restart(e) {
  console.error(e)
  let tries = 3   // no storage to count in: rather a page than going round for ever
  try { tries = +sessionStorage.tries || 0; sessionStorage.tries = tries + 1; if (asked !== undefined && tries < 3) sessionStorage.again = (asked ? 'sound' : 'mute') + (opened || seen ? '' : ' film') } catch {}
  if (tries >= 3 || !document.createElement('canvas').getContext('webgl2')) { try { sessionStorage.removeItem('tries') } catch {} return openSite(true) }
  setTimeout(() => location.reload(), tries * 3000)   // the first time at once
}

/** The graphics card dropped everything. The page starts anew where we stood; if it happens again within minutes, with less to draw, and in the end without a picture. On the way into the world the same picture would only bring it down again: there it is the least at once. */
function blind() {
  let n = 4
  const early = !opened || performance.now() - opened < 30e3
  try { const [times, at] = (sessionStorage.blind || '0 0').split(' ').map(Number); n = Date.now() - at < 3e5 ? times + 1 : 1; sessionStorage.blind = `${n} ${Date.now()}` } catch {}
  if (n > 3 || early && n > 1 && S.quality === 'potato') { document.exitPointerLock?.(); return openSite(true) }
  if (early || n > 1) set('quality', early || n > 2 ? 'potato' : 'low')
  setTimeout(restart, 700, new Error('the graphics card was lost'))   // our own world is being written down
}

/** The film flies on into the block world, which is the site. plain: there is no picture, show a page instead. */
function openSite(plain) {
  if (plain) { document.body.classList.add('plain'); $('site').hidden = false }
  if (opened) return
  opened = performance.now()
  $('skip').hidden = true
  if (!theme.paused) fadeOut()
  document.body.classList.remove('loading')
  $('gate').classList.add('off')
  setTimeout(() => $('gate').remove(), 1100)
}

async function start() {
  let lines = []
  const pack = loadPack(p => { for (const l of lines) l.progress(p * 0.85) })   // the site uses its fonts too

  // The buttons can be read, and clicked, once everything has arrived. The body is built behind the glass in the time it takes
  // to do so; whoever is faster sees the button stay lit, and gets in the moment it is ready.
  let begin
  const enter = withSound => {
    asked = withSound
    feel().catch(() => {})
    full().catch(() => {})
    $('enter').inert = true
    if (begin) return begin()
    $(withSound ? 'sound' : 'mute').ariaBusy = true
    if (withSound) { theme.play().catch(() => {}); theme.pause() }   // Safari only allows sound that was first asked for inside the click
  }
  $('sound').onclick = () => enter(true)
  $('mute').onclick = () => enter(false)
  const gate = pack.gate.then(() => {
    if (opened) return
    lines = [$('sound'), $('mute')].map(decipher)
    $('gate').classList.add('ready')
  })
  gate.catch(() => {})   // the same failure reaches pack.shape

  const film_ = import('./film/intro.js'), sheet = Promise.all([film_, pack.fonts]).then(([{ setSheet }, faces]) => setSheet(faces))
  sheet.catch(() => {})   // whoever waits for it hears of it
  const [{ createIntro }, shape] = await Promise.all([film_, pack.shape])
  theme.preload = 'auto'
  theme.src = 'https://ik.imagekit.io/technoaayush/portfolio/sound/theme.mp3'
  await gate
  Promise.all(lines.map(l => l.settle())).then(() => { if (!opened) $('enter').inert = false })
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))   // the last letters are under way before the heavy work
  if (again) import('./game/place.js').then(p => p.landMaker(), () => {})   // they have waited once already: the land is made meanwhile
  const intro = await createIntro($('gl'), shape, await sheet, blind)

  const HOLD = DURATION - 0.01   // the end of the tunnel, still dark
  let speed = 1, wanted = 1, hush   // the wheel turns the film faster or slower
  const RUSH = 2   // seconds a skip takes to reach the eye
  let rush = null   // { from, at }: where the skip began and how long it runs
  let last = 0, drift = 0, starved = false, sound = false, loading = false, failed = false
  /** A controller may start the film but not the music, for browsers want a key or a click for that: it joins in with the first one. */
  const late = () => { if (opened) return; theme.currentTime = film.t; theme.play().then(() => { sound = true }, () => {}) }
  const film = {
    t: 0, running: false,
    async play(withSound = true) {
      if (withSound) {   // blocked, missing or slow: the film still runs. A slow line may keep us waiting for ever, so the music joins in when it comes
        const plays = theme.play().then(() => true, () => false), soon = await Promise.race([plays, new Promise(r => setTimeout(r, 1500))])
        sound = !!soon; if (soon === undefined) plays.then(yes => { if (yes) late() })
      }
      if (withSound && !sound) for (const what of ['pointerdown', 'keydown']) addEventListener(what, e => { if (e.isTrusted && !sound) late() })
      film.running = true
      $('skip').hidden = false
    },
  }
  let eager = false   // they want to skip: the film runs on until there is a world to skip to
  const skip = () => { if (!film.running || opened || rush || eager || film.t > DIVE - RUSH) return; eager = true; $('skip').hidden = false; $('skip').disabled = true; $('skip').textContent = 'Loading…' }
  $('skip').onclick = skip
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat) skip() })
  addEventListener('wheel', e => {
    if (!film.running || opened || rush || e.ctrlKey) return
    wanted = Math.max(0.25, Math.min(4, wanted * 2 ** (-Math.max(-100, Math.min(100, e.deltaY * (e.deltaMode ? 33 : 1))) / 200)))
    const near = Math.abs(Math.log2(wanted)) < 0.12 ? 1 : wanted
    $('speed').textContent = `${+near.toFixed(near < 1 ? 2 : 1)}×`
    $('speed').classList.add('on')
    clearTimeout(hush); hush = setTimeout(() => $('speed').classList.remove('on'), 900)
  }, { passive: true })
  /** While they wait for the world. Far too long at the same step: something hangs for good, and only a new start helps. */
  let waited = 0, stage = 0
  const waiting = secs => {
    if (intro.stage !== stage) { stage = intro.stage; waited = 0 }
    $('skip').hidden = false; $('skip').disabled = true; $('skip').textContent = 'Loading…'
    if ((waited += Math.min(0.25, secs)) > 40 && !failed) { failed = new Error(`the world hangs at step ${stage}`); try { if (+sessionStorage.tries) set('quality', 'low') } catch {} }   // only what we see counts, not the time in the background
  }
  let hurry = false   // somebody presses a key or clicks while the camera still comes down on the island: it is there at once, and we are in control
  for (const what of ['keydown', 'pointerdown']) addEventListener(what, () => { if (opened && film.t >= DURATION) { hurry = true; intro.hurry() } })
  const loop = now => {
    if (!S.smooth && now - last < 10) return requestAnimationFrame(loop)   // a phone with a screen at 120 would only get hot
    if (!loading && (film.t || opened)) { loading = true; intro.load(asked).then(() => { try { sessionStorage.removeItem('tries') } catch {} }, e => { failed = e || true }) }   // nobody enters the block world before the film runs
    if (opened && film.t < DURATION) {   // no film: straight there, and until there is a world one sees that it is coming
      $('skip').hidden = intro.ready; $('skip').disabled = true
      if (intro.ready) { film.t = LAND; film.running = true }
    }
    if (eager && intro.ready && !rush && !opened) { eager = false; $('skip').hidden = true; if (film.t < DIVE - RUSH) { rush = { from: film.t, at: 0 }; wanted = speed = theme.playbackRate = 1 } }
    if (film.t > DIVE - RUSH && !eager) $('skip').hidden = true   // nothing left to skip
    if (rush && !opened) {   // the film races to the eye, and is at its own pace when it starts and when it gets there
      const was = rush.at, k = Math.min(1, (rush.at += Math.min(0.1, (now - last) / 1000)) / RUSH)
      film.t = rush.from + rush.at + (DIVE - RUSH - rush.from) * k * k * (3 - 2 * k)
      theme.volume = Math.abs(2 * k - 1)
      if (sound && was < RUSH / 2 && rush.at >= RUSH / 2) theme.currentTime = DIVE - RUSH + rush.at   // silent just now: the music jumps ahead
      if (k === 1) { rush = null; sound = false; theme.volume = 1 }   // from here the film no longer waits for the music: a slow line would hold it at the eye
    } else if (film.running) {
      // The music leads, but its clock ticks unevenly. Following it tick by tick shakes the picture, so only our pace bends toward it.
      const goal = opened ? hurry ? 5 : 1 : Math.abs(Math.log2(wanted)) < 0.12 ? 1 : wanted
      speed = Math.abs(goal - speed) < 0.01 ? goal : speed + (goal - speed) * Math.min(1, (now - last) / 120)
      if (theme.playbackRate !== speed) theme.playbackRate = speed
      let pace = 1
      if (sound && !opened && theme.readyState < 3) starved = true   // the music has run dry: the film does not wait for it
      else if (starved) { starved = false; if (sound && !opened && film.t - theme.currentTime > 0.5) theme.currentTime = film.t }
      else if (sound && !opened && !theme.paused) {
        const off = theme.currentTime - film.t
        if (Math.abs(off) > 0.25 * Math.max(1, speed)) { film.t += off; drift = 0 } else drift += (off - drift) * 0.03
        pace += Math.max(-0.03, Math.min(0.03, drift * 0.5))
      }
      film.t += (now - last) / 1000 * pace * speed
    }
    if (!intro.ready && (eager || film.t > HOLD || opened && film.t < DURATION)) waiting((now - last) / 1000)
    last = now
    if (!intro.ready && film.t > HOLD) film.t = HOLD   // a slow line: wait in the tunnel
    seen = film.t > 8
    if (failed && (!seen || opened || eager || film.t === HOLD)) return restart(failed)
    if (film.t >= DURATION) openSite()
    if (film.t >= LAND) {
      film.t = LAND
      intro.leave(asked)
    }
    intro.render(film.t, now / 1000)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)

  for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)   // the first frames compile shaders and stall: get them over with
  $('gl').classList.add('drawn')
  begin = () => {
    $('gate').classList.add('off')
    $('gate').inert = true
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return openSite()   // no film, straight to the world
    film.play(asked)
  }
  if (again && !opened) { asked = again === 'sound'; eager = !whole }
  if (asked !== undefined && !opened) begin()
  else intro.code().catch(() => {})   // they still look at the title: what starts the block world would else hold up the film. Only its files, nobody goes in yet
}

start().catch(restart)
