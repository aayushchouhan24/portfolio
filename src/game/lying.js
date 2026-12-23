// The game on a phone that is held upright: the picture and everything on it lie on their side, top to the right, so nobody has to unlock anything to play it wide.
// The interface does the same in style.css, under the same condition.
const phone = globalThis.matchMedia?.('(pointer: coarse)').matches
export const lying = () => phone && innerWidth <= 600 && innerWidth < innerHeight
/** A point of the screen as the interface sees it. */
export const point = (x, y) => lying() ? [y, innerWidth - x] : [x, y]
