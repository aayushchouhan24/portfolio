// The dome over a fight with a lord: an upright wall around it up to the height y, and from there on a vault that closes h higher. The same for the world and for the page.
/** How far out a place is: under 1 it is inside. d: { x, z, r, y, h }, more: metres to make it wider. */
export const domeAt = (d, x, y, z, more = 0) => { const flat = Math.hypot(x - d.x, z - d.z) / (d.r + more); return y > d.y ? Math.hypot(flat, (y - d.y) / (d.h + more)) : flat }
