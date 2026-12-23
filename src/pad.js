// A game controller. Each frame a 'pad' event tells what it does; a world that is being played takes it (preventDefault). When nobody does, it moves a pointer over what can be clicked. Loaded once there is a controller.
const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'back', 'start', 'LS', 'RS', 'up', 'down', 'left', 'right'], { abs, hypot, max, min } = Math
const CLICKS = 'button,a[href],input,select,textarea,summary,[role=button],.slot'
let was = {}, is = {}, sent = new Map(), last = 0, run = false, using = false, x = innerWidth / 2, y = innerHeight / 2, shown = false, focused = null, layer = null, grip = null, on = null, anchor = null

const dot = Object.assign(document.createElement('div'), { popover: 'manual' })   // over dialogs too
dot.ariaHidden = 'true'
dot.style.cssText = 'position:fixed;inset:0 auto auto 0;margin:0;padding:0;width:26px;height:26px;border:3px solid #fff;border-radius:50%;background:#0006;box-shadow:0 0 0 2px #000;pointer-events:none;overflow:visible'
document.body.append(dot)

const key = (code, up) => (code === 'Escape' && document.activeElement?.closest?.('input,textarea') || document.body).dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, key: code.replace(/^Key/, '').replace('Space', ' '), bubbles: true, cancelable: true }))
const mouse = (button, up) => (document.getElementById('gl') || document.body).dispatchEvent(new MouseEvent(up ? 'mouseup' : 'mousedown', { button, bubbles: true, cancelable: true }))
const send = (what, up) => typeof what === 'number' ? mouse(what, up) : key(what, up)
const hit = n => is[n] && !was[n]
/** map: { button: code of a key, or number of a mouse button }. What was pressed is let go again, whoever has the pad by then. */
const keys = map => { for (const n in map) if (hit(n) && !sent.has(n)) { sent.set(n, map[n]); send(map[n]) } }

/** A stick without the slack in its middle. */
const stick = (a, b) => { const l = hypot(a, b), k = l < 0.16 ? 0 : min(1, (l - 0.16) / 0.8) / l; return [a * k, b * k] }
const at = () => document.elementFromPoint(x, y)
const middle = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r] }
const clickable = () => [...document.querySelectorAll(CLICKS)].map(e => [e, ...middle(e)]).filter(([e, a, b, r]) => r.width > 2 && !e.disabled && a >= 0 && b >= 0 && a <= innerWidth && b <= innerHeight && e.contains(document.elementFromPoint(a, b)))
const tell = (what, button, more) => at()?.dispatchEvent(new PointerEvent(what, { pointerId: 77, pointerType: 'mouse', button, buttons: what === 'pointerdown' ? 1 : 0, clientX: x, clientY: y, bubbles: true, cancelable: true, ...more }))
const slide = e => { const r = e.getBoundingClientRect(), lo = +e.min || 0, hi = +e.max || 100; set(e, lo + (hi - lo) * max(0, min(1, (x - r.x) / r.width))) }
const set = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }
function move(a, b, to = null) {
  anchor = to; x = max(1, min(innerWidth - 2, a)); y = max(1, min(innerHeight - 2, b)); tell('pointermove', -1)
  const e = at()?.closest('button,a[href]'); if (e && e !== document.activeElement) e.focus({ preventScroll: true, focusVisible: true }); focused = document.activeElement
}
/** On to the nearest thing that way. */
function jump(dx, dy) {
  const own = at()?.closest(CLICKS); let best = null, near = Infinity
  for (const [e, a, b, r] of clickable()) { if (e === own) continue; const u = (a - x) * dx + (b - y) * dy, v = dx ? max(0, r.top - y, y - r.bottom) : max(0, r.left - x, x - r.right), d = u + v * 2.2; if (u > 3 && d < near) { near = d; best = [a, b, e] } }
  if (best) move(...best); else at()?.closest('dialog,#panel,body')?.scrollBy?.({ top: dy * 200, left: dx * 200, behavior: 'smooth' })
}
function click(button, shiftKey) {
  const e = at(), to = e?.closest(CLICKS)
  if (to?.type === 'range') { grip = to; slide(to); return }
  to?.focus({ preventScroll: true }); tell('pointerdown', button, { shiftKey }); tell('pointerup', button, { shiftKey })
  if (!button) (e?.isConnected ? e : null)?.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: x, clientY: y, shiftKey, bubbles: true, cancelable: true, view: window }))
  focused = document.activeElement
}
function point(s) {
  const inside = document.activeElement?.tagName === 'IFRAME'   // another page has it: only the way back is ours
  const top = document.querySelector('dialog[open]')
  if (top && hit('B')) top.close(); else keys({ B: 'Escape', start: 'Escape' })
  if (hit('LB') || hit('RB')) document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: hit('LB') ? 100 : -100, bubbles: true }))
  const all = shown || s.any ? clickable() : [], show = !inside && all.length > 0 && using
  if (show && (!shown || document.activeElement !== focused)) {   // a new window: to what it offers first
    const a = document.activeElement, to = all.find(([e]) => e === a) || (shown ? null : all[0]); focused = a; if (to) move(to[1], to[2], to[0])
  }
  if (show !== shown || show && top !== layer) { if (shown) dot.hidePopover(); if (show) dot.showPopover(); shown = show; layer = top }
  if (!show) return
  if (anchor?.isConnected && !s.x && !s.y && !grip) { const [a, b] = middle(anchor); if (abs(a - x) + abs(b - y) > 1) move(a, b, anchor) }   // windows slide in and pages scroll: it stays on its button
  const range = at()?.closest('input[type=range]')
  if (s.x || s.y) { const k = (300 + 900 * hypot(s.x, s.y)) * s.dt; move(x + s.x * k, y + s.y * k) }
  if (grip) { slide(grip); if (!is.A) { grip.dispatchEvent(new Event('change', { bubbles: true })); grip = null } }
  if (range && (hit('left') || hit('right'))) { set(range, +range.value + (hit('left') ? -1 : 1) * ((+range.max || 100) - (+range.min || 0)) / 20); range.dispatchEvent(new Event('change', { bubbles: true })) } else for (const [n, a, b] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) if (hit(n)) jump(a, b)
  if (s.rx || s.ry) { anchor = null; let e = at(); while (e && !(e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; (e || document.scrollingElement).scrollBy({ left: 0, top: s.ry * 1300 * s.dt, behavior: 'instant' }) }
  if (hit('A')) click(0); if (hit('X')) click(2); if (hit('Y')) click(0, true)
  dot.style.translate = `${x - 13}px ${y - 13}px`; dot.style.scale = is.A ? 0.8 : 1
}
function beat(now) {
  requestAnimationFrame(beat)
  let pads = []; try { pads = [...navigator.getGamepads()].filter(p => p?.connected) } catch {}   // a frame that may not
  const busy = p => p.buttons.some(b => b.pressed) || p.axes.slice(0, 4).some(a => abs(a) > 0.3), p = pads.find(busy) || pads.find(p => p.index === on) || pads[0]
  const dt = min(0.05, (now - last) / 1000); last = now; was = is; is = {}
  if (p && document.hasFocus()) { on = p.index; NAMES.forEach((n, i) => { is[n] = p.buttons[i]?.pressed || p.buttons[i]?.value > 0.4 }) }
  for (const [n, what] of sent) if (!is[n]) { sent.delete(n); send(what, true) }
  if (!p) { if (using) { using = run = false; document.body.classList.remove('pad'); dispatchEvent(new CustomEvent('pad', { detail: { x: 0, y: 0, rx: 0, ry: 0, dt, any: false, run, is, hit, keys }, cancelable: true })) } if (shown) { dot.hidePopover(); shown = false } return }
  const [a, b] = stick(p.axes[0] || 0, p.axes[1] || 0), [rx, ry] = stick(p.axes[2] || 0, p.axes[3] || 0), any = busy(p)
  if (any && !using) { using = true; document.body.classList.add('pad') }
  if (hit('LS')) run = true; if (hypot(a, b) < 0.3) run = false   // one press runs until the stick is let go
  const s = { x: a, y: b, rx, ry, dt, any, run, is, hit, keys }
  if (dispatchEvent(new CustomEvent('pad', { detail: s, cancelable: true }))) point(s); else if (shown) { dot.hidePopover(); shown = false }
}
const other = e => { if (e.isTrusted && using && (e.type !== 'mousemove' || hypot(e.movementX, e.movementY) > 3)) { using = false; document.body.classList.remove('pad') } }
for (const what of ['mousemove', 'mousedown', 'keydown', 'touchstart']) addEventListener(what, other, { passive: true })
requestAnimationFrame(beat)
