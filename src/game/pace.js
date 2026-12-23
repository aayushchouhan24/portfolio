// Any machine: the picture gets as fine as this one can draw it smoothly. A little coarser when frames come late, finer again when there is time.
import { S, set } from './settings.js'

const WINDOW = 48, HURRY = 20, LATE = 21, EASY = 18   // frames looked at together; ms a frame takes on average when we are too slow, and when there is room
const STEPS = [[1, 1], [0.8, 1], [0.8, 0], [0.65, 0], [0.5, 0]]   // how much of the full resolution, and whether the shaders may stay
/** The canvas always keeps its size: a browser shows it black for a moment when that changes. What is drawn before the last step is this much smaller. */
export const inner = { by: 1 }
export function createPace(apply) {
  let sum = 0
  const frames = [], tight = new Set()
  let at = 0, wait = 0, calm = 0, before = 0, vain = 0, still = false, off = false, best = 0, landed = false
  const go = n => { at = n; inner.by = STEPS[n][0]; calm = 0; wait = 20; const shaders = STEPS[n][1] || !landed; if (off && shaders) { off = false; set('shaders', true) } else if (!shaders && S.shaders && !S.tried) { off = true; set('shaders', false) } apply() }
  return {
    /** Once per frame that was drawn. ms: since the one before. Returns true when the shaders were just turned off for good. */
    tick(ms) {
      if (still || document.hidden || ms > 250 || ms <= 0) { frames.length = sum = 0; return false }
      if (wait-- > 0) return false
      sum += ms
      if (frames.push(ms) < WINDOW && !(frames.length === HURRY && sum > HURRY * 32)) return false   // very slow: do not look on for long
      const mean = frames.sort((a, b) => a - b).slice(0, -4).reduce((a, b) => a + b, 0) / (frames.length - 4)   // single hitches say nothing about the resolution
      frames.length = sum = 0
      if (before) {   // did the last step help?
        const helped = mean < before * 0.93
        if (!helped && ++vain === 1) best = at - 1
        if (helped) vain = 0
        before = 0
        if (vain > 1) { still = true; go(best); return false }   // something else sets the pace: a screen at 30, or the processor. Then rather a fine picture
        if (off && helped) { off = false; set('tried', true); return true }
      }
      if (mean > LATE && at < STEPS.length - 1) { tight.add(at); before = mean; go(at + (!landed && STEPS[at + 1][0] === STEPS[at][0] ? 2 : 1)) }   // the film needs the shaders: that step would change nothing
      else if (mean < EASY && at && STEPS[at - 1][1] === STEPS[at][1] && !tight.has(at - 1) && ++calm > 20) go(at - 1)
      return false
    },
    /** The film is over. What was too much until now may have been the loading. */
    land() { landed = true; tight.clear(); still = false; vain = before = 0; if (at) go(at) },
  }
}
