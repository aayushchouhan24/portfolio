// Has the body set in words beside the page, so that the start button stays alive meanwhile. The worker is fetched early: it is needed the moment the shape is here.
export { createDice } from './dice.js'
let worker = null
try { worker = new Worker(new URL('./typeset.worker.js', import.meta.url), { type: 'module' }) } catch {}
/** See compose.js. */
export const setBody = async job => {
  try { return await new Promise((ok, no) => { if (!worker) throw new Error('no worker'); worker.onmessage = e => ok(e.data); worker.onerror = no; worker.postMessage(job) }) }
  catch (e) { console.warn('set on the page itself', e.message); return (await import('./compose.js')).compose(job) }
  finally { worker?.terminate(); worker = null }
}
