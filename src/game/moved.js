// We came in somewhere else: this page says so, over the island and the worlds behind the gate alike, and waits. It never goes back in by itself, or two devices would throw each other out in turns.
const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text })

/** back(): go in here again. */
export function createMoved(back, sfx) {
  const root = make('div', '', ''), menu = make('div', 'menu', ''), title = make('h2', '', 'You are now playing on another device'), text = make('p', 'wide', ''), here = make('button', 'wide', 'Play Here'), look = make('button', 'wide', 'Just Look Around')
  Object.assign(root, { id: 'moved', hidden: true, role: 'alertdialog', ariaModal: 'true', ariaLabel: title.textContent })
  text.role = 'status'
  here.type = look.type = 'button'
  menu.append(title, text, here, look); root.append(menu)
  document.getElementById('hud').after(root)
  const self = {
    show() {
      text.textContent = 'Or in another window. Your things are safe there.'; here.disabled = false; root.hidden = false
      if (document.pointerLockElement) document.exitPointerLock()
      here.focus()
    },
    hide() { root.hidden = true },
  }
  here.onclick = () => { sfx('click', 0.6); here.disabled = true; text.textContent = 'Connecting to the shared world...'; back() }
  look.onclick = () => { sfx('click', 0.6); self.hide() }
  for (const what of ['keydown', 'keyup']) addEventListener(what, e => {   // the game below hears nothing
    if (root.hidden) return
    e.stopImmediatePropagation()
    if (what === 'keydown' && e.code === 'Escape' && !e.repeat) { e.preventDefault(); self.hide() }
    if (what === 'keydown' && e.code === 'Tab') { e.preventDefault(); (document.activeElement === here || here.disabled ? look : here).focus() }
  }, true)
  return self
}
