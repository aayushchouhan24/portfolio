// A voice made small enough to go through the shared world: IMA ADPCM, 16000 samples a second, four bits each. Every browser can do it, and each piece can be read without the one before.
const STEPS = Int16Array.from({ length: 89 }, (_, i) => [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767][i])
const TURNS = [-1, -1, -1, -1, 2, 4, 6, 8], { max, min } = Math
/** One sample further. s: { at: the last sample, i: which step }. */
function on(s, code) {
  const step = STEPS[s.i], by = (step >> 3) + (code & 4 ? step : 0) + (code & 2 ? step >> 1 : 0) + (code & 1 ? step >> 2 : 0)
  s.at = max(-32768, min(32767, s.at + (code & 8 ? -by : by))); s.i = max(0, min(88, s.i + TURNS[code & 7]))
  return s.at
}
/** Returns squeeze(samples from -1 to 1, an even number) -> text. */
export function createSqueeze() {
  const s = { at: 0, i: 0 }
  return samples => {
    let text = String.fromCharCode(s.at & 255, s.at >> 8 & 255, s.i)
    const code = v => { const d = max(-1, min(1, v)) * 32767 - s.at, c = min(7, Math.floor(Math.abs(d) * 4 / STEPS[s.i])) | (d < 0 ? 8 : 0); on(s, c); return c }
    for (let k = 0; k < samples.length; k += 2) text += String.fromCharCode(code(samples[k]) | code(samples[k + 1]) << 4)
    return btoa(text)
  }
}
/** The samples again. Throws when it is no such text. */
export function unsqueeze(text) {
  const b = atob(text), s = { at: (b.charCodeAt(0) | b.charCodeAt(1) << 8) << 16 >> 16, i: min(88, b.charCodeAt(2)) }, out = new Float32Array(max(0, b.length - 3) * 2)
  for (let k = 3, o = 0; k < b.length; k++) { const c = b.charCodeAt(k); out[o++] = on(s, c & 15) / 32768; out[o++] = on(s, c >> 4) / 32768 }
  return out
}
