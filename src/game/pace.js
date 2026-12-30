// Any machine: the picture gets as fine as this one can draw it smoothly. A little coarser when frames come late, finer again when there is time.
import { S, set } from './settings.js'

const WINDOW = 48, HURRY = 20, LATE = 21, EASY = 18, CALM = 6, AGAIN = 20e3, SELDOM = 300e3   // frames looked at together; ms a frame takes on average when we are too slow, and when there is room; good windows before a finer picture; ms until one that was too much is tried again, twice as long each time, and at most
const STEPS = [[1, 1, 1, 4, 30, 2], [0.85, 1, 1, 2, 22, 2], [0.7, 1, 0.8, 2, 16, 3], [0.7, 0, 0.8, 2, 14, 3], [0.6, 0, 0.65, 0, 10, 3], [0.5, 0, 0.5, 0, 8, 3]]   // how much of the full resolution, whether the shaders may stay, how much of the render distance if that is on Auto, points an edge is smoothed from, steps through a cloud, and every how manieth frame the shadows are drawn
const LEAN = [1, 0, 0.5, 0, 8, 4, , , 0]   // the processor is what is slow: as fine as ever, but as little as possible to draw
/** What Quality in the options sets: a row as in STEPS, then the finest pixel ratio, the render distance and whether bright things glow. 'auto' is none of them: there the steps above follow what this machine can do. */
export const LEVELS = { ultra: [1, 1, 1, 4, 30, 1, 2, 14, 1], high: [1, 1, 1, 4, 30, 2, 1.75, 10, 1], medium: [0.85, 1, 1, 2, 20, 2, 1.25, 8, 1], low: [0.8, 0, 1, 2, 12, 3, 1, 6, 1], potato: [0.55, 0, 1, 0, 6, 3, 1, 4, 0] }
/** The canvas always keeps its size: a browser shows it black for a moment when that changes. What is drawn before the last step is this much smaller. */
export const inner = { by: 1, far: 1, edges: 4, puffs: 30, every: 2, most: 1.75, glow: 1, lean: false }
const wear = ([by, , far, edges, puffs, every, most = 1.75, , glow = 1]) => Object.assign(inner, { by, far, edges, puffs, every, most, glow, lean: false })
export function createPace(apply) {
  let sum = 0, work = 0, stalls = 0   // stalls: frames in a row that took longer than a quarter of a second
  const END = STEPS.length - 1, frames = [], tight = new Map()   // what was too much: step -> { till, for }
  let at = 0, wait = 0, calm = 0, before = 0, vain = 0, still = false, off = false, best = 0, last = 0, landed = false, now = 0, since = 0
  /** The next step that changes something: in the film the shaders stay, unless it crawls: then the world must not be drawn with them at all, for a weak card breaks down. And whoever has none loses none. */
  const next = by => { let n = at + by; while (STEPS[n + by] && STEPS[n][0] === STEPS[at][0] && (!landed || !S.shaders && !off)) n += by; return n }
  const go = n => { at = n; since = now; wear(STEPS[n]); if (!landed && n < END) inner.far = 1; calm = 0; wait = 20; const shaders = STEPS[n][1] || !landed && n < END; if (off && shaders) { off = false; set('shaders', true) } else if (!shaders && S.shaders && !S.tried) { off = true; set('shaders', false) } apply() }
  return {
    /** Quality was chosen in the options. */
    choose() { frames.length = sum = 0; tight.clear(); still = false; vain = before = calm = 0; if (S.quality === 'auto') return go(0); off = false; at = 0; wear(LEVELS[S.quality]); inner.lean = !LEVELS[S.quality][1]; apply() },
    /** Once per frame that was drawn. ms: since the one before. busy: how much of that we worked ourselves. Returns true when the shaders were just turned off for good. */
    tick(ms, busy = 0) {
      if (S.quality !== 'auto' || document.hidden || ms <= 0) { frames.length = sum = stalls = 0; return false }
      stalls = ms > 250 ? stalls + 1 : 0
      if (stalls && stalls < 3) { frames.length = sum = 0; return false }   // a hitch or two. More of them are how this machine draws
      ms = Math.min(ms, 1000)
      now += ms
      if ((wait -= Math.max(1, ms / 50)) > 0) return false
      sum += ms; work += busy
      if (frames.push(ms) < WINDOW && !(frames.length === HURRY && sum > HURRY * 32) && !(frames.length === 8 && sum > 8 * 120)) return false   // very slow: do not look on for long
      const mean = frames.sort((a, b) => a - b).slice(0, -4).reduce((a, b) => a + b, 0) / (frames.length - 4)   // single hitches say nothing about the resolution
      const own = work / sum; frames.length = sum = work = 0
      if (before) {   // did the last step help?
        const helped = mean < before * 0.93
        if (!helped && ++vain === 1) best = last
        if (helped) vain = 0
        before = 0
        if (vain > 1) {   // something else sets the pace: a screen at 30, then rather a fine picture; or the processor
          still = true; go(best); if (!(own > 0.55 && landed)) return false
          wear(LEAN); inner.lean = true; const had = S.shaders; if (had) { set('shaders', false); set('tried', true) } apply(); return had
        }
        if (off && helped) { off = false; set('tried', true); return true }
      }
      if (mean > LATE && !still && at < END) { const long = Math.min(SELDOM, (tight.get(at)?.for || AGAIN / 2) * 2); tight.set(at, { till: now + long, for: long }); before = mean; last = at; go(mean > 100 ? END : next(1)) }
      else if (mean < EASY && at && !(tight.get(next(-1))?.till > now) && ++calm > CALM) { still = false; vain = 0; go(next(-1)) }   // what slowed us down may be over
      else if (inner.lean && own * mean < 5 && ++calm > CALM) go(at)   // plenty of time again
      if (now - since > 60e3) tight.delete(at)   // it goes well here by now
      return false
    },
    /** The film is over. What was too much until now may have been the loading. */
    land() { landed = true; tight.clear(); still = false; vain = before = 0; if (at) go(at) },
  }
}
