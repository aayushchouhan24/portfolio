// Moving pictures for the 3D worlds: video loops, and animated images, which no canvas plays by itself.
const wait = ms => new Promise(r => setTimeout(r, ms))

/** The address of a picture just as it was uploaded. Without this ImageKit sends whatever does not come from an <img> as GIF or JPEG: several times larger, and worse to look at. */
export const whole = file => /^https:\/\/ik\.imagekit\.io\/[^?]+\.webp$/.test(file) ? `${file}?tr=orig-true` : file

/**
 * Plays a file. show(image, width, height, first) is called with every new picture. Returns what stops it.
 * A browser that cannot take an animated image apart (no ImageDecoder) shows nothing: keep the still picture until the first call.
 */
export function play(file, show) {
  let on = true, first = true
  const put = (image, w, h) => { if (on) { show(image, w, h, first); first = false } }
  if (/\.mp4/.test(file)) {
    const v = Object.assign(document.createElement('video'), { crossOrigin: 'anonymous', muted: true, loop: true, playsInline: true, src: file })
    const later = () => { if (on) v.requestVideoFrameCallback ? v.requestVideoFrameCallback(next) : setTimeout(next, 60) }, next = () => { put(v, v.videoWidth, v.videoHeight); later() }
    v.onloadeddata = () => { v.play().catch(() => {}); later() }   // not at once: before the first frame is shown it is black
    return () => { on = false; v.onloadeddata = null; v.pause(); v.removeAttribute('src'); v.load() }
  }
  const stop = new AbortController()
  ;(async () => {
    if (!('ImageDecoder' in window)) return
    const r = await fetch(whole(file), { signal: stop.signal })
    if (!r.ok) return
    const decoder = new ImageDecoder({ data: r.body, type: r.headers.get('content-type').split(';')[0] })
    await decoder.tracks.ready
    try {
      for (let i = 0; on; i++) {
        const { frameCount, animated } = decoder.tracks.selectedTrack
        if (decoder.complete && i >= frameCount) i = 0
        const { image } = await decoder.decode({ frameIndex: i }).catch(e => { if (e instanceof RangeError) return {}; throw e })
        if (!image) { i = -1; await wait(100); continue }   // that was the last one
        const long = Math.max(30, (image.duration || 1e5) / 1000)
        put(image, image.displayWidth, image.displayHeight)
        image.close()
        if (!animated) break
        await wait(long)
      }
    } finally { decoder.close() }
  })().catch(e => { if (on) console.warn(`${file} does not play: ${e.message}`) })
  return () => { on = false; stop.abort() }
}
