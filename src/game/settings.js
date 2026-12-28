// What the player chose in the options. Kept in this browser.
const PLAIN = { fov: 70, difficulty: 2, speed: 100, wings: 50, gyro: true, tilt: 100, invert: false, sneak: false, run: false, hop: true, roll: true, rolled: false, chase: false, fine: true, shaders: !matchMedia('(pointer: coarse)').matches, tried: false, gone: false, view: 0, quality: 'auto', smooth: !matchMedia('(pointer: coarse)').matches, bright: 0, bob: true, gui: 0, master: 100, blocks: 100, creatures: 100, weather: 100, you: 100, voice: 100, nearby: true, hear: true }
const watchers = [], keep = () => { try { localStorage.setItem('settings', JSON.stringify(S)) } catch {} }   // private windows may refuse
export const S = { ...PLAIN }
const GRADES = ['auto', 'ultra', 'high', 'medium', 'low', 'potato']
try { const kept = JSON.parse(localStorage.getItem('settings')) || {}; for (const k in PLAIN) if (typeof kept[k] === typeof PLAIN[k]) S[k] = kept[k]; if (!GRADES.includes(S.quality)) S.quality = 'auto' } catch {}
if (!S.tilt) { S.gyro = false; S.tilt = 100 }   // it once was off by a sensitivity of nothing
/** Calls f now and after every change. */
export const watch = f => { watchers.push(f); f() }
export const set = (key, value) => { S[key] = value; keep(); watchers.forEach(f => f(key)) }
export const reset = () => { Object.assign(S, PLAIN); keep(); watchers.forEach(f => f('fine')) }
