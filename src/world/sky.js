// Time and weather. a runs once round in a day: 0 sunrise, a quarter noon, a half sunset.
import * as THREE from 'three'
import { SUN, W, summit } from './land.js'

export const DAY = 600   // seconds from one sunrise to the next
/** How long until the next day begins, in words of our own time: a day here is ten minutes. */
export const secondsLeft = sky => Math.max(1, Math.ceil((1 - sky.time) * DAY)), dayLeft = sky => { const s = secondsLeft(sky); return `${s > 59 ? `${Math.floor(s / 60)} min ` : ''}${s % 60} s left` }
const START = Math.asin(SUN[1]) / Math.PI / 2   // the film ends with the sun where the shadows were baked
const EAST = new THREE.Vector3(SUN[0], 0, SUN[2]).normalize(), { smoothstep: smooth, lerp } = THREE.MathUtils
const color = (...c) => new THREE.Vector3(...c), DROPS = 900

/** world: null where nobody looks, on the server. */
export function createSky(world, make) {
  const u = world?.uniforms, mix = new THREE.Vector3()
  const look = { haze: [color(0.56, 0.74, 0.93), color(0.95, 0.5, 0.27), color(0.012, 0.02, 0.05)], zenith: [color(0.09, 0.27, 0.74), color(0.12, 0.16, 0.42), color(0.002, 0.004, 0.018)], amb: [color(0.34, 0.45, 0.66), color(0.3, 0.27, 0.36), color(0.028, 0.042, 0.095)], beam: [color(1.02, 0.86, 0.64), color(0.9, 0.42, 0.16), color(0.03, 0.045, 0.1)] }
  const sky = {
    time: START, days: 0, day: 1, rain: 0, raining: false, next: 240 + Math.random() * 240,
    /** 0..15: how much of the light from above is gone. */
    get dark() { return Math.round(11 * (1 - sky.day) + 2 * sky.rain * sky.day) },
    update(dt, eye) {
      sky.time += dt / DAY
      if (sky.time >= 1) { sky.time--; sky.days++ }
      if ((sky.next -= dt) < 0) { sky.raining = !sky.raining; sky.next = sky.raining ? 50 + Math.random() * 60 : 200 + Math.random() * 300; if (sky.raining) begin() }
      sky.rain += Math.sign(+sky.raining - sky.rain) * Math.min(dt / 6, Math.abs(+sky.raining - sky.rain))
      const a = sky.time * Math.PI * 2, up = Math.sin(a)
      sky.day = smooth(up, -0.18, 0.2)
      if (!world) return
      const low = Math.exp(-((up - 0.02) ** 2) / 0.016), grey = 0.55 * sky.rain
      for (const [name, [day, dusk, night]] of Object.entries(look)) {
        mix.copy(night).lerp(day, sky.day).lerp(dusk, name === 'zenith' || name === 'amb' ? low * 0.5 : low * 0.85)
        if (grey) { const g = (mix.x + mix.y + mix.z) / 3 * 0.75; mix.set(lerp(mix.x, g, grey), lerp(mix.y, g, grey), lerp(mix.z, g * 1.05, grey)) }
        u[{ haze: 'uHaze', zenith: 'uZenith', amb: 'uAmb', beam: 'uBeam' }[name]].value.copy(mix)
      }
      u.uBeam.value.multiplyScalar((1 - 0.8 * sky.rain) * (0.25 + 0.75 * smooth(Math.abs(up), 0, 0.3)))
      u.uSun.value.copy(EAST).multiplyScalar(Math.cos(a)).setY(up)
      u.uNight.value = 1 - sky.day
      u.uRain.value = sky.rain
      if (rain) { rain.visible = sky.rain > 0.01 }
      const l = sky.day * (1 - 0.3 * sky.rain)
      world.tint = [lerp(0.09, 1, l), lerp(0.12, 1, l), lerp(0.24, 1, l)]
    },
    /** Something was built or dug: the rain falls to the new ground. */
    changed(cells) { if (rain) { for (const [x, , z] of cells) tops[x + z * W] = summit(world.land.blocks, x, z); rain.material.uniforms.uTop.value.needsUpdate = true } },
  }
  let rain = null, tops
  function begin() {
    if (rain || !world) return
    tops = new Uint8Array(W * W)
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) tops[x + z * W] = summit(world.land.blocks, x, z)
    const map = new THREE.DataTexture(tops, W, W, THREE.RedFormat)
    map.needsUpdate = true
    const g = new THREE.BufferGeometry(), at = new Float32Array(DROPS * 6)
    for (let i = 0; i < DROPS; i++) { const p = [Math.random(), Math.random(), Math.random()]; at.set([...p, ...p], i * 6) }
    g.setAttribute('position', new THREE.BufferAttribute(at, 3))
    const m = make(/* glsl */ `
      uniform sampler2D uTop; varying float vA;
      void main() {
        const vec3 BOX = vec3(30.0, 22.0, 30.0);
        vec3 p = mod(position * BOX - vec3(0.0, uTime * 21.0, 0.0) - uEye, BOX) + uEye - BOX * 0.5;
        float ground = texture2D(uTop, (floor(p.xz) + 0.5) / ${W}.0).r * 255.0 + 1.0;
        vA = p.y > ground || p.x < 0.0 || p.z < 0.0 || p.x > ${W}.0 || p.z > ${W}.0 ? 1.0 : 0.0;
        p.y += float(gl_VertexID & 1) * 0.55;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`, common => `${common} varying float vA; void main() { if (vA < 0.99) discard; gl_FragColor = vec4((uHaze * 0.7 + 0.12) * uShow, 0.5 * uRain); }`, { transparent: true, depthWrite: false })
    m.uniforms = { ...m.uniforms, uTop: { value: map } }
    rain = new THREE.LineSegments(g, m)
    rain.frustumCulled = false
    world.group.add(rain)
  }
  return sky
}
