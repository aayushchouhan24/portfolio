// Pages of a manga, no two alike: drawn scenes, lettering, and the projects themselves printed in dots.
import * as THREE from 'three'
import { whole } from '../game/motion.js'

export const SHEET = { across: 6, down: 4 }, OPENS = 7   // the page whose middle panel is the way in, see PANEL in white.js
const INK = '#111118', PAPER = '#fffdf6', CRIES = ['ドン!', 'BOOM', 'धड़ाम', 'ゴゴゴ', 'POW!', 'भागो', 'ザワ', 'CLICK', 'バキッ', 'WHOOSH']
const blob = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const path = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)) }
const rays = (g, r, x, y, from, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = from * (1 + r() * 0.6); g.lineWidth = r() * 2.4; path(g, [x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a) * 500, y + Math.sin(a) * 500]); g.stroke() } }
const dots = (g, x, y, w, h, size, k) => { for (let j = 0; j < h / size; j++) for (let i = 0; i < w / size; i++) { const v = k(i * size / w, j * size / h); if (v > 0.04) blob(g, x + (i + (j % 2) / 2) * size, y + j * size, size * 0.62 * Math.sqrt(v)) } }
const DRAW = [
  (g, r, w, h) => { rays(g, r, w * 0.5, h * 0.5, 34, 60); const k = h / 95, l = (...p) => { path(g, ...p.map(([a, b]) => [w * 0.48 + a * k, h * 0.52 + b * k])); g.stroke() }, e = (r() - 0.5) * 24; g.lineWidth = 5.5 * k; blob(g, w * 0.48 + e * k, h * 0.52 - 26 * k, 9 * k); l([e, -18], [0, 10]); l([0, 10], [-14, 22], [-24 - r() * 12, 38]); l([0, 10], [16, 18], [26 + r() * 14, 30 - r() * 22]); l([e * 0.8, -11], [20, -14 + r() * 8], [40, -20 + r() * 14]); l([e * 0.8, -11], [-14, 0], [-8, 12]) },   // a fighter
  (g, r, w, h) => { g.fillRect(0, 0, w, h); g.fillStyle = PAPER; for (let i = 0; i < 40; i++) blob(g, r() * w, r() * h * 0.6, r() * 1.4); blob(g, w * 0.72, h * 0.3, h * 0.17); g.fillStyle = INK; for (let i = 0; i < 12; i++) { const x = i / 11 * w, t = h * (0.25 + r() * 0.4); g.fillStyle = '#000'; g.fillRect(x - w * 0.06, h - t, w * 0.1, t); g.fillStyle = PAPER; for (let j = 0; j < 12; j++) if (r() < 0.4) g.fillRect(x - w * 0.045 + (j % 3) * w * 0.028, h - t + 5 + Math.floor(j / 3) * 9, w * 0.014, 4) } },   // a town at night
  (g, r, w, h) => { const x = w / 2, y = h * 0.52, k = Math.min(w / 2.5, h / 1.35); g.beginPath(); g.ellipse(x, y, k, k * 0.42, 0, 0, 7); g.lineWidth = 7; g.stroke(); blob(g, x, y, k * 0.36); g.fillStyle = PAPER; blob(g, x + k * 0.13, y - k * 0.14, k * 0.1); g.fillStyle = INK; for (let i = -5; i < 6; i++) { path(g, [x + i * k * 0.16, y - k * 0.42 * Math.sqrt(1 - (i * 0.16) ** 2)], [x + i * k * 0.2, y - k * 0.66]); g.lineWidth = 3; g.stroke() } path(g, [x - k, y - k * 0.62], [x + k, y - k * 0.86]); g.lineWidth = 10; g.stroke() },   // an eye
  (g, r, w, h) => { dots(g, 0, 0, w, h * 0.6, 7, (a, b) => 0.6 * (1 - b)); g.fillStyle = PAPER; blob(g, w * 0.3, h * 0.35, h * 0.2); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = INK; path(g, [0, h], [w * 0.25, h * 0.6], [w * 0.4, h * 0.75], [w * 0.68, h * 0.3], [w, h * 0.85], [w, h]); g.fill(); g.fillStyle = PAPER; path(g, [w * 0.68, h * 0.3], [w * 0.6, h * 0.47], [w * 0.66, h * 0.43], [w * 0.7, h * 0.5], [w * 0.78, h * 0.47]); g.fill() },   // a mountain
  (g, r, w, h) => { const x = w * 0.5, y = h * 0.5, k = h / 100; dots(g, 0, 0, w, h, 8, a => 0.35 * a); g.fillStyle = PAPER; g.lineWidth = 4; for (const [a, b, c, d] of [[-22, -34, 44, 34], [-30, 4, 60, 34], [-44, 6, 10, 28], [34, 6, 10, 28]]) { g.fillRect(x + a * k, y + b * k, c * k, d * k); g.strokeRect(x + a * k, y + b * k, c * k, d * k) } g.fillStyle = INK; blob(g, x - 9 * k, y - 18 * k, 5 * k); blob(g, x + 9 * k, y - 18 * k, 5 * k); g.fillRect(x - 10 * k, y - 8 * k, 20 * k, 3 * k); path(g, [x, y - 34 * k], [x, y - 46 * k]); g.stroke(); blob(g, x, y - 47 * k, 3 * k) },   // a robot
  (g, r, w, h) => { g.lineWidth = 9; path(g, [0, h * 0.2], [w * 0.4, h * 0.34], [w * 0.75, h * 0.24], [w, h * 0.4]); g.stroke(); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, k = 3 + r() * 6; g.save(); g.translate(x, y); g.rotate(r() * 6); g.fillStyle = r() < 0.5 ? INK : PAPER; for (let p = 0; p < 5; p++) { g.rotate(1.2566); g.beginPath(); g.ellipse(0, -k * 0.8, k * 0.45, k * 0.8, 0, 0, 7); g.fill(); g.lineWidth = 1; g.stroke() } g.restore() } },   // blossom
  (g, r, w, h) => { g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = PAPER; rays(g, r, w * 0.5, h * 0.5, 40, 50); path(g, [w * 0.15, h * 0.9], [w * 0.8, h * 0.12], [w * 0.86, h * 0.18], [w * 0.22, h * 0.96]); g.fill(); g.lineWidth = 8; path(g, [w * 0.1, h * 0.72], [w * 0.36, h * 0.98]); g.stroke() },   // a sword
  (g, r, w, h) => { const n = Math.floor(w / 13); g.font = '700 11px Consolas, monospace'; g.fillRect(0, 0, w, h); g.fillStyle = PAPER; for (let y = 14; y < h; y += 14) { let x = 10 + Math.floor(r() * 3) * 12; while (x < w - 16) { const l = 10 + r() * 40; if (r() < 0.8) g.fillRect(x, y - 6, Math.min(l, w - 10 - x), 5); x += l + 7; if (r() < 0.25) break } } return n },   // code
]
/** A sheet of pages. shots: pictures of projects, put in as they come. */
export function createPages(shots) {
  const W = 340, H = 480, { across, down } = SHEET, c = Object.assign(document.createElement('canvas'), { width: across * W, height: down * H }), g = c.getContext('2d'), t = new THREE.CanvasTexture(c), small = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }), sg = small.getContext('2d', { willReadFrequently: true }), waiting = [], gone = new AbortController()
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
  let file = 0
  for (let n = 0; n < across * down; n++) {
    let s = n * 7919 + 131; const r = () => (s = s * 16807 % 2147483647) / 2147483647, X = n % across * W, Y = Math.floor(n / across) * H
    g.fillStyle = PAPER; g.fillRect(X, Y, W, H); g.lineCap = g.lineJoin = 'round'
    const plan = [[0.42, 0.3, 0.28], [0.3, 0.42, 0.28], [0.56, 0.44], [0.26, 0.26, 0.48], [1], [0.34, 0.66]][n % 6], inner = H - 28 - (plan.length - 1) * 7
    let y = Y + 14, panel = 0
    for (const share of plan) {
      const tall = inner * share, cut = share > 0.6 || share === 0.42 && n % 6 === 1 ? [1] : r() < 0.45 ? [1] : [0.34 + r() * 0.32]; if (cut[0] < 1) cut.push(1 - cut[0])
      let x = X + 14
      for (const part of cut) {
        const wide = (W - 28 - (cut.length - 1) * 7) * part, art = DRAW[(n * 3 + panel * 5 + Math.floor(r() * 2)) % DRAW.length], shot = (n + panel) % 2 === 0 && shots.length
        g.save(); g.beginPath(); g.rect(x, y, wide, tall); g.clip(); g.translate(x, y); g.strokeStyle = g.fillStyle = INK
        if (shot) { dots(g, 0, 0, wide, tall, 8, (a, b) => 0.5 * b); waiting.push([shots[file++ % shots.length], x, y, wide, tall]) } else art(g, r, wide, tall)
        g.restore()
        if (r() < 0.4 && !shot) { g.save(); g.translate(x + wide * (0.3 + r() * 0.4), y + tall * (0.2 + r() * 0.6)); g.rotate(-0.25 + r() * 0.4); g.font = `italic 900 ${Math.min(58, wide * 0.24)}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.lineWidth = 9; g.strokeStyle = PAPER; g.strokeText(CRIES[(n + panel) % CRIES.length], 0, 0); g.fillStyle = INK; g.fillText(CRIES[(n + panel) % CRIES.length], 0, 0); g.restore() }
        g.lineWidth = 3.5; g.strokeStyle = INK; g.strokeRect(x, y, wide, tall)
        x += wide + 7; panel++
      }
      y += tall + 7
    }
  }
  // the pictures come one after another and are printed in dots
  ;(async () => {
    const got = new Map()
    for (const [url, x, y, w, h] of waiting) {
      if (gone.signal.aborted) return
      try {
        if (!got.has(url)) got.set(url, await createImageBitmap(await (await fetch(whole(url), { signal: gone.signal })).blob()))
        const im = got.get(url), S = 5, a = small.width = Math.ceil(w / S), b = small.height = Math.ceil(h / S), k = Math.max(a / im.width, b / im.height)
        sg.drawImage(im, (a - im.width * k) / 2, (b - im.height * k) / 2, im.width * k, im.height * k)
        const d = sg.getImageData(0, 0, a, b).data; g.save(); g.beginPath(); g.rect(x + 2, y + 2, w - 4, h - 4); g.clip(); g.fillStyle = PAPER; g.fillRect(x, y, w, h); g.fillStyle = INK
        for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const o = (j * a + i) * 4, v = 1 - (d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11) / 255, q = Math.max(0, Math.min(1, (v - 0.12) * 1.25)); if (q > 0.93) g.fillRect(x + i * S, y + j * S, S + 0.5, S + 0.5); else if (q > 0.03) blob(g, x + (i + 0.5) * S, y + (j + 0.5) * S, S * 0.68 * Math.sqrt(q)) }
        g.restore(); t.needsUpdate = true
      } catch { /* the drawn dots stay */ }
      await new Promise(f => setTimeout(f, 30))
    }
    got.forEach(b => b.close())
  })()
  return { map: t, dispose() { gone.abort(); t.dispose() } }
}
