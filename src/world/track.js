/** A way somebody is taken along, the same for the world and for their page. legs: [[[x, y, z], ...], seconds] one after the other. Returns { long: seconds in all, end, at(t): [x, y, z, which way they look] }. */
export function track(legs) {
  const all = legs.map(([way, secs]) => { const far = [0]; for (let i = 1; i < way.length; i++) far.push(far[i - 1] + Math.hypot(...way[i].map((v, k) => v - way[i - 1][k]))); return { way, secs, far } }), long = all.reduce((n, l) => n + l.secs, 0)
  return { long, end: all.at(-1).way.at(-1), at(t) {
    let n = 0; while (n < all.length - 1 && t >= all[n].secs) t -= all[n++].secs
    const { way, secs, far } = all[n], gone = Math.max(0, Math.min(1, t / secs)) * far.at(-1); let i = 1; while (i < way.length - 1 && far[i] < gone) i++
    const a = way[i - 1], b = way[i], k = (gone - far[i - 1]) / (far[i] - far[i - 1] || 1); return [...a.map((v, j) => v + (b[j] - v) * k), Math.atan2(a[0] - b[0], a[2] - b[2])]
  } }
}
