/** Keeps the names on a map apart, at every size it is shown in: whichever would cover another one, or something in `solid`, moves up or down to the nearest free place. root: the map, names, solid: selectors in it. */
export function keepApart(root, names, solid) {
  const lay = () => {
    const all = [...root.querySelectorAll(names)], box = root.getBoundingClientRect(), k = box.width / root.offsetWidth; if (!all.length || !box.width) return
    for (const e of all) e.style.marginTop = ''
    const taken = solid ? [...root.querySelectorAll(solid)].map(e => e.getBoundingClientRect()) : [], rects = all.map(e => e.getBoundingClientRect())
    rects.forEach((r, i) => {
      const step = r.height / 4, free = y => r.top + y >= box.top && r.bottom + y <= box.bottom && !taken.some(t => r.left < t.right + 4 && r.right > t.left - 4 && r.top + y < t.bottom + 1 && r.bottom + y > t.top - 1)
      let to = 0; for (let n = 0; n < 60; n++) { const y = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * step; if (free(y)) { to = y; break } }
      if (to) all[i].style.marginTop = `${to / k}px`
      taken.push({ left: r.left, right: r.right, top: r.top + to, bottom: r.bottom + to })
    })
  }
  new ResizeObserver(lay).observe(root); document.fonts.ready.then(lay)
}
