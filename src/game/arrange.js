// Where the buttons for thumbs lie and how large they are. One can drag them about, or tap one and make it larger or smaller; every way to hold the phone has its own, kept in this browser.
import { make } from './make.js'
const PARTS = { '.stick': 'Stick', '#mine': 'Attack', '#use': 'Use', '#jump': 'Jump', '#sneak': 'Sneak', '#dodge': 'Dodge', '#guard': 'Shield', '#power1': 'Power 1', '#power2': 'Power 2', '#off1': 'Left hand 1', '#off2': 'Left hand 2', '#pause': 'Menu', '#view': 'Camera', '#talk': 'Voice', '#write': 'Chat', '#turn': 'Rotate' }
const NEAR = 14, KEY = 'thumbs2', LEAST = 0.6, MOST = 1.8   // NEAR: how far beside one a finger may land

/** root: the interface. Returns { open: whether they are being moved, start(), stop() }. */
export function createArrange(root, sfx) {
  let kept = {}, open = false, grip = null, chosen = ''   // kept[way]: { all: how large all are, [part]: { x, y, k: how large it is } }; chosen: whose size the bar changes, '': of all
  try { kept = JSON.parse(localStorage.getItem(KEY)) || {} } catch {}
  const way = () => innerWidth < innerHeight ? 'tall' : 'wide', all = () => Object.keys(PARTS).map(s => [s, document.querySelector(s)]).filter(([, e]) => e), mine = () => kept[way()] ??= {}
  const say = make('p'), sheet = make('div', '', make('div', '', say)), bar = sheet.firstChild
  sheet.id = 'arrange'; sheet.hidden = true
  root.parentNode.append(sheet)
  /** Puts them where they were left. Places are shares of the screen, so that they hold on another one too. */
  function put() {
    const now = kept[way()] || {}
    root.style.setProperty('--all', now.all || 1)
    for (const [s, e] of all()) {
      const { x, y, k = 1 } = now[s] || {}
      e.classList.toggle('moved', x !== undefined); e.classList.toggle('chosen', open && s === chosen)
      if (x !== undefined) { e.style.setProperty('--x', `${x * 100}%`); e.style.setProperty('--y', `${y * 100}%`) }
      e.style.setProperty('--k', k)
    }
    say.textContent = `${chosen ? PARTS[chosen] : 'Drag or tap a button. All'}: ${Math.round(((chosen ? now[chosen]?.k : now.all) || 1) * 100)}%`
  }
  /** One step larger or smaller. */
  function size(by) { const at = chosen ? mine()[chosen] ??= {} : mine(), key = chosen ? 'k' : 'all'; at[key] = Math.round(Math.max(LEAST, Math.min(MOST, (at[key] || 1) + by)) * 10) / 10; put() }
  const box = e => (e.id === 'talk' ? e.firstElementChild : e).getBoundingClientRect()
  const self = {
    get open() { return open },
    start() { open = true; chosen = ''; bar.style.left = bar.style.top = ''; sheet.hidden = false; document.body.classList.add('arranging'); put() },
    stop() { if (!open) return; open = false; grip = null; sheet.hidden = true; document.body.classList.remove('arranging'); put(); try { localStorage.setItem(KEY, JSON.stringify(kept)) } catch {} },
  }
  const button = (text, act, name) => { const b = make('button', '', text); b.type = 'button'; if (name) b.ariaLabel = name; b.onclick = () => { sfx('click', 0.6); act() }; return b }
  bar.append(button('-', () => size(-0.1), 'Smaller'), button('+', () => size(0.1), 'Larger'), button('Reset', () => { delete kept[way()]; chosen = ''; put() }), button('Done', self.stop))
  sheet.onpointerdown = e => {
    if (e.target.closest('button') || grip) return
    const hold = (r, s) => { grip = { s, id: e.pointerId, x: e.clientX, y: e.clientY, w: r.width / 2, h: r.height / 2, dx: r.left + r.width / 2 - e.clientX, dy: r.top + r.height / 2 - e.clientY } }
    if (bar.contains(e.target)) { hold(bar.getBoundingClientRect()); return sheet.setPointerCapture(e.pointerId) }   // the bar itself goes out of the way too
    let best = NEAR
    for (const [s, part] of all()) {
      const r = box(part), far = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom))
      if (r.width && far < best) { best = far; hold(r, s) }
    }
    chosen = grip?.s || ''; put(); if (grip) sheet.setPointerCapture(e.pointerId)
  }
  sheet.onpointermove = e => {
    if (e.pointerId !== grip?.id || !grip.moves && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 6) return   // a tap only chooses it
    grip.moves = true
    const inside = (v, half, size) => Math.max(half + 4, Math.min(size - half - 4, v)) / size, x = inside(e.clientX + grip.dx, grip.w, innerWidth), y = inside(e.clientY + grip.dy, grip.h, innerHeight)
    if (!grip.s) { bar.style.left = `${x * 100}%`; bar.style.top = `${y * 100}%`; return }
    sheet.classList.add('drag'); Object.assign(mine()[grip.s] ??= {}, { x, y })
    put()
  }
  sheet.onpointerup = sheet.onpointercancel = e => { if (e.pointerId === grip?.id) { grip = null; sheet.classList.remove('drag') } }
  addEventListener('resize', () => { grip = null; chosen = ''; bar.style.left = bar.style.top = ''; put() })
  put()
  return self
}

/** Turns the picture from upright to wide or back, whatever way the phone is held. Browsers allow it only in full screen, and iPhones not at all: false then. */
export async function rotate() {
  const to = innerWidth < innerHeight ? 'landscape' : 'portrait'
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    await screen.orientation.lock(to)
    return true
  } catch { return false }
}
