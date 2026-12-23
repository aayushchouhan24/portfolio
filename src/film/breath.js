let since = 0
/** Awaited inside long work: every 16 ms it lets the browser draw a frame and hear a click. */
export async function breath() {
  if (performance.now() - since < 16) return
  await (globalThis.scheduler?.yield?.() ?? new Promise(r => setTimeout(r)))
  since = performance.now()
}
