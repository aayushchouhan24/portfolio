// The stick under the left thumb: a ring that shows where to put it, goes to wherever the thumb lands, and turns gold when it is pushed far enough to run.
const make = (cls, ...kids) => { const e = document.createElement('div'); e.className = cls; e.append(...kids); return e }

/** How far the thumb goes for full speed, in pixels, and how many times as far to run. */
export const REACH = 46, RUN = 1.45
/** root: what it lies in. Returns { down(x, y), move(dx, dy, far), up() }: the first in pixels of the root, the others as parts of REACH. */
export function createStick(root) {
  const knob = make('knob'), ring = make('stick', knob)
  ring.ariaHidden = 'true'
  root.prepend(ring)
  return {
    down(x, y) { Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, bottom: 'auto', translate: '-50% -50%' }); ring.classList.add('on') },
    move(dx, dy, far) { knob.style.translate = `${dx * REACH}px ${dy * REACH}px`; ring.classList.toggle('run', far > RUN && dy < -0.3) },
    up() { Object.assign(ring.style, { left: '', top: '', bottom: '', translate: '' }); knob.style.translate = ''; ring.classList.remove('on', 'run') },
  }
}
