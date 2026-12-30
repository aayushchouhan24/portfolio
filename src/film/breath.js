let since = 0
const door = new MessageChannel()
/** Awaited inside long work: every few ms it lets the browser draw a frame and hear a click. */
export async function breath(most = 7) {
  if (performance.now() - since < most) return
  await new Promise(r => { door.port1.onmessage = r; door.port2.postMessage(0) })   // scheduler.yield() comes back before the picture is drawn: eight frames a second while it goes on
  since = performance.now()
}
