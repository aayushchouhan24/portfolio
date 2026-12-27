// Any machine: the picture gets as fine as this one can draw it smoothly. A little coarser when frames come late, finer again when there is time.
import { S, set } from './settings.js'

const WINDOW = 48, HURRY = 20, LATE = 21, EASY = 18, CALM = 6, AGAIN = 20e3, SELDOM = 300e3   // frames looked at together; ms a frame takes on average when we are too slow, and when there is room; good windows before a finer picture; ms until one that was too much is tried again, twice as long each time, and at most
const STEPS = [[1, 1, 1, 4, 30, 2], [0.85, 1, 1, 2, 22, 2], [0.7, 1, 0.8, 2, 16, 3], [0.7, 0, 0.8, 2, 14, 3], [0.6, 0, 0.65, 0, 10, 3], [0.5, 0, 0.5, 0, 8, 3]]   // how much of the full resolution, whether the shaders may stay, how much of the render distance if that is on Auto, points an edge is smoothed from, steps through a cloud, and every how manieth frame the shadows are drawn
/** What Quality in the options sets: a row as in STEPS, then the finest pixel ratio, the render distance and whether bright things glow. 'auto' is none of them: there the steps above follow what this machine can do. */
export const LEVELS = { ultra: [1, 1, 1, 4, 30, 1, 2, 14, 1], high: [1, 1, 1, 4, 30, 2, 1.75, 10, 1], medium: [0.85, 1, 1, 2, 20, 2, 1.25, 8, 1], low: [0.8, 0, 1, 2, 12, 3, 1, 6, 1], potato: [0.55, 0, 1, 0, 6, 3, 1, 4, 0] }
/** The canvas always keeps its size: a browser shows it black for a moment when that changes. What is drawn before the last step is this much smaller. */
export const inner = { by: 1, far: 1, edges: 4, puffs: 30, every: 2, most: 1.75, glow: 1 }
const wear = ([by, , far, edges, puffs, every, most = 1.75, , glow = 1]) => Object.assign(inner, { by, far, edges, puffs, every, most, glow })
export function createPace(apply) {
  let sum = 0
  const frames = [], tight = new Map()   // what was too much: step -> { till, for }
  let at = 0, wait = 0, calm = 0, before = 0, vain = 0, still = false, off = false, best = 0, last = 0, landed = false, now = 0, since = 0
  /** The next step that changes something: in the film the shaders stay, and whoever has none loses none. */
  const next = by => { let n = at + by; while (STEPS[n + by] && STEPS[n][0] === STEPS[at][0] && (!landed || !S.shaders && !off)) n += by; return n }
  const go = n => { at = n; since = now; wear(STEPS[n]); if (!landed) inner.far = 1; calm = 0; wait = 20; const shaders = STEPS[n][1] || !landed; if (off && shaders) { off = false; set('shaders', true) } else if (!shaders && S.shaders && !S.tried) { off = true; set('shaders', false) } apply() }
  return {
    /** Quality was chosen in the options. */
    choose() { frames.length = sum = 0; tight.clear(); still = false; vain = before = calm = 0; if (S.quality === 'auto') return go(0); off = false; at = 0; wear(LEVELS[S.quality]); apply() },
    /** Once per frame that was drawn. ms: since the one before. Returns true when the shaders were just turned off for good. */
    tick(ms) {
      if (S.quality !== 'auto' || document.hidden || ms > 250 || ms <= 0) { frames.length = sum = 0; return false }
      now += ms
      if (wait-- > 0) return false
      sum += ms
      if (frames.push(ms) < WINDOW && !(frames.length === HURRY && sum > HURRY * 32)) return false   // very slow: do not look on for long
      const mean = frames.sort((a, b) => a - b).slice(0, -4).reduce((a, b) => a + b, 0) / (frames.length - 4)   // single hitches say nothing about the resolution
      frames.length = sum = 0
      if (before) {   // did the last step help?
        const helped = mean < before * 0.93
        if (!helped && ++vain === 1) best = last
        if (helped) vain = 0
        before = 0
        if (vain > 1) { still = true; go(best); return false }   // something else sets the pace: a screen at 30, or the processor. Then rather a fine picture
        if (off && helped) { off = false; set('tried', true); return true }
      }
      if (mean > LATE && !still && at < STEPS.length - 1) { const long = Math.min(SELDOM, (tight.get(at)?.for || AGAIN / 2) * 2); tight.set(at, { till: now + long, for: long }); before = mean; last = at; go(next(1)) }
      else if (mean < EASY && at && !(tight.get(next(-1))?.till > now) && ++calm > CALM) { still = false; vain = 0; go(next(-1)) }   // what slowed us down may be over
      if (now - since > 60e3) tight.delete(at)   // it goes well here by now
      return false
    },
    /** The film is over. What was too much until now may have been the loading. */
    land() { landed = true; tight.clear(); still = false; vain = before = 0; if (at) go(at) },
  }
}
