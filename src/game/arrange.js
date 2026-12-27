// Where the buttons for thumbs lie. One can drag them about; every way to hold the phone has places of its own, kept in this browser.
const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
const PARTS = ['.stick', '#mine', '#use', '#sneak', '#dodge', '#jump', '#pause', '#view', '#talk', '#write', '#turn'], NEAR = 14   // NEAR: how far beside one a finger may land

/** root: the interface. Returns { open: whether they are being moved, start(), stop() }. */
export function createArrange(root, sfx) {
  let kept = {}, open = false, grip = null
  try { kept = JSON.parse(localStorage.getItem('thumbs')) || {} } catch {}
  const way = () => innerWidth < innerHeight ? 'tall' : 'wide', all = () => PARTS.map(s => [s, document.querySelector(s)]).filter(([, e]) => e)
  const say = make('p'), sheet = make('div', '', make('div', '', say))
  sheet.id = 'arrange'; sheet.hidden = true
  root.parentNode.append(sheet)
  /** Puts them where they were left. Places are shares of the screen, so that they hold on another one too. */
  function put() {
    say.textContent = `Drag the buttons (${way() === 'tall' ? 'upright' : 'wide'} screen)`
    for (const [s, e] of all()) {
      const at = kept[way()]?.[s]
      e.classList.toggle('moved', !!at)
      if (at) { e.style.setProperty('--x', `${at[0] * 100}%`); e.style.setProperty('--y', `${at[1] * 100}%`) }
    }
  }
  const box = e => (e.id === 'talk' ? e.firstElementChild : e).getBoundingClientRect()
  const self = {
    get open() { return open },
    start() { open = true; sheet.hidden = false; document.body.classList.add('arranging'); put() },
    stop() { if (!open) return; open = false; grip = null; sheet.hidden = true; document.body.classList.remove('arranging'); try { localStorage.setItem('thumbs', JSON.stringify(kept)) } catch {} },
  }
  const button = (text, act) => { const b = make('button', '', text); b.type = 'button'; b.onclick = () => { sfx('click', 0.6); act() }; return b }
  sheet.firstChild.append(button('Reset', () => { delete kept[way()]; put() }), button('Done', self.stop))
  sheet.onpointerdown = e => {
    if (e.target.closest('button') || grip) return
    let best = NEAR
    for (const [s, part] of all()) {
      const r = box(part), far = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom))
      if (far < best) { best = far; grip = { s, id: e.pointerId, w: r.width / 2, h: r.height / 2, dx: r.left + r.width / 2 - e.clientX, dy: r.top + r.height / 2 - e.clientY } }
    }
    if (grip) { sheet.setPointerCapture(e.pointerId); sheet.classList.add('drag') }
  }
  sheet.onpointermove = e => {
    if (e.pointerId !== grip?.id) return
    const inside = (v, half, size) => Math.max(half + 4, Math.min(size - half - 4, v)) / size;
    (kept[way()] ??= {})[grip.s] = [inside(e.clientX + grip.dx, grip.w, innerWidth), inside(e.clientY + grip.dy, grip.h, innerHeight)]
    put()
  }
  sheet.onpointerup = sheet.onpointercancel = e => { if (e.pointerId === grip?.id) { grip = null; sheet.classList.remove('drag') } }
  addEventListener('resize', () => { grip = null; put() })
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
