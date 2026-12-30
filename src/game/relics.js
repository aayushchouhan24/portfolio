// The memories, seen: over each wooden stand floats a crystal in two turning frames, with a ring of signs; a beam of light shows each from afar. One that was read turns to gold and rests.
import { S } from './settings.js'
import { inner } from './pace.js'
import * as THREE from 'three'
import { play } from './motion.js'
import { icon } from './tiles.js'
import { PORTAL } from '../world/spot.js'
import { PLACES } from '../world/island.js'
import { ID } from '../world/land.js'
import { SECRETS, MISSIONS, TELLERS } from '../world/tale.js'
import { nextStory } from '../world/feats.js'

let all = null
/** A project of the showcase by its name there. */
export const project = async id => (await (all ??= import('../journey/projects.json'))).default.find(p => p.id === id)
const UP = new THREE.Vector3(0, 1, 0)
/** A canvas as a picture in the world. */
function painted(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c)
  draw(c.getContext('2d'))
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
function lines(g, text, wide) { const out = ['']; for (const w of text.split(' ')) { const next = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (g.measureText(next).width > wide && out.at(-1)) out.push(w); else out[out.length - 1] = next } return out }
/** The name that floats over a station. */
const nameplate = text => { const g = document.createElement('canvas').getContext('2d'); g.font = '64px Pixel, monospace'; const w = Math.ceil(g.measureText(text).width) + 40; return [w / 88, painted(w, 88, g => { g.fillStyle = '#0d0718c0'; g.fillRect(0, 0, w, 88); g.fillStyle = '#ffd97a'; g.fillRect(0, 82, w, 6); g.font = '64px Pixel, monospace'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 20, 44) })] }
const WIDE = 1540, HIGH = 1.5, BROAD = HIGH * WIDE / 640   // a board: its picture's width, and how large it stands in the world
/** What a station says at a glance, as a window of the game. film: the plane before it on which its picture moves. That has a small texture of its own: to send the whole board to the graphics card with every picture made phones stutter. */
function board(s, touch, film) {
  const W = WIDE, H = 640, END = H - 84, shot = Object.assign(new Image(), { crossOrigin: 'anonymous' })   // from the CDN: without this a canvas may not become a texture
  let g, name = '', size = '', at = null, stop = null, file = ''
  const write = (text, x, y, size, color) => { g.font = `${size}px Pixel, monospace`; g.fillStyle = color; g.fillText(text, x, y) }
  /** A sunken field, as a slot has it. */
  const slot = (x, y, w, h, fill = '#8b8b8b') => { g.fillStyle = '#373737'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x + 6, y + 6, w - 6, h - 6); g.fillStyle = fill; g.fillRect(x + 6, y + 6, w - 12, h - 12) }
  /** The whole picture, never cut: the field is as large as the picture is, its name stands below. */
  const put = (image, wide, tall) => {
    const k = Math.min(792 / wide, 495 / tall), w = Math.round(wide * k), h = Math.round(tall * k), x = 46 + (792 - w >> 1), y = 46 + (495 - h >> 1)
    if (size !== (size = `${w} ${h}`)) { g.fillStyle = '#c6c6c6'; g.fillRect(40, 40, 804, 565); slot(x - 6, y - 6, w + 12, h + 70, '#100010'); write(name, x + 16, y + h + 13, 32, '#fff') }
    at = [x, y, w, h]; g.drawImage(image, x, y, w, h); t.needsUpdate = true
  }
  const move = (image, wide, tall, first) => {
    const video = image instanceof HTMLVideoElement, m = film.material
    if (first) {
      if (Math.abs(at[2] / at[3] - wide / tall) > 0.01) put(image, wide, tall)   // another shape than the still picture
      const [x, y, w, h] = at
      film.position.set(((x + w / 2) / W - 0.5) * BROAD, (0.5 - (y + h / 2) / H) * HIGH, 0.002); film.scale.set(w / W * BROAD, h / H * HIGH, 1)
      m.map = video ? new THREE.VideoTexture(image) : painted(w, h, () => {}); m.map.colorSpace = THREE.SRGBColorSpace; m.map.generateMipmaps = false; m.map.minFilter = THREE.LinearFilter; m.map.needsUpdate = true; m.needsUpdate = !video
      film.visible = true
    }
    if (!video) { const c = m.map.image; c.getContext('2d').drawImage(image, 0, 0, c.width, c.height); m.map.needsUpdate = true }   // a video brings its pictures itself
  }
  const t = painted(W, H, on => {
    g = on
    for (const [c, ...r] of [['#000', 0, 0, W, H], ['#fff', 8, 8, W - 16, H - 16], ['#555', 16, 16, W - 24, H - 24], ['#c6c6c6', 16, 16, W - 32, H - 32]]) { g.fillStyle = c; g.fillRect(...r) }
    slot(40, 40, 804, 565, '#100010')
    g.textBaseline = 'top'; write(s.area, 884, 44, 36, '#5b2a9e')
    let y = 92
    g.font = '52px Pixel, monospace'
    for (const l of lines(g, s.title, 620)) { write(l, 884, y, 52, '#3f3f3f'); y += 58 }
    y += 16
    if (s.facts) for (const [i, [n, what]] of s.facts.slice(0, 3).entries()) {
      const x = 884 + i % 2 * 318, at = y + (i >> 1) * 146
      g.fillStyle = '#100010'; g.fillRect(x, at, 304, 134); g.fillStyle = '#3b1a8f'; for (const r of [[4, 4, 296, 4], [4, 126, 296, 4], [4, 4, 4, 126], [296, 4, 4, 126]]) g.fillRect(x + r[0], at + r[1], r[2], r[3])
      write(n, x + 20, at + 14, 48, '#ffff55'); g.font = '24px Pixel, monospace'; for (const [k, l] of lines(g, what, 268).entries()) write(l, x + 20, at + 68 + k * 26, 24, '#d0d0d0')
    } else if (s.rows) for (const [when, what, , item] of s.rows) {   // as many as there is room for: the rest is in the window
      g.font = '26px Pixel, monospace'; const all = lines(g, what, 540), tall = Math.max(72, 32 + all.length * 28); if (y + tall > END) break
      const top = y, image = new Image(); slot(884, top, 64, 64); image.onload = () => { g.imageSmoothingEnabled = false; g.drawImage(image, 892, top + 8, 48, 48); g.imageSmoothingEnabled = true; t.needsUpdate = true }; image.src = icon(item)
      write(when, 964, top, 26, '#5b2a9e'); for (const [k, l] of all.entries()) write(l, 964, top + 30 + k * 28, 26, '#3f3f3f'); y += tall + 8
    } else { g.font = '30px Pixel, monospace'; for (const l of lines(g, s.text, 620)) { if (y + 38 > END) break; write(l, 884, y, 30, '#3f3f3f'); y += 38 } }
    write(touch ? 'Tap to read more' : 'Click to read more', 884, H - 68, 32, '#2a6a14')
  })
  let still = false
  shot.onload = () => { still = true; put(shot, shot.width, shot.height) }
  project(s.pics[0]).then(p => { name = p.title; file = p.anim; shot.src = p.shot })
  /** Plays only while somebody looks. */
  t.run = on => { if (!on) { if (stop) { stop(); stop = null; if (film.visible) film.material.map.dispose(); film.visible = false } } else if (!stop && still && file) stop = play(file, move) }
  return t
}

const FAR = 70, BEAM = 90
const GLOW = 'varying vec2 vUv; varying vec3 vAt; varying vec3 vN; void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * p; }'

/** The twelve edges of a cube, as bars. */
function frame(size, bar) {
  const p = [], n = [], ix = []
  for (const axis of [0, 1, 2]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const w = [bar, bar, bar], at = [0, 0, 0]
    w[axis] = size + bar; at[(axis + 1) % 3] = a * size / 2; at[(axis + 2) % 3] = b * size / 2
    const g = new THREE.BoxGeometry(...w).translate(...at), k = p.length / 3
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); ix.push(...[...g.index.array].map(i => i + k))
    g.dispose()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix)
  return g
}
/** A ring of signs, as a picture: rows of small squares, no letters of any language. */
function signs() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 8 }), g = c.getContext('2d')
  g.fillStyle = '#fff'
  let seed = 5
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let s = 0; s < 32; s++) for (let x = 0; x < 3; x++) for (let y = 0; y < 6; y++) if (rnd() < 0.52) { g.fillRect(s * 8 + x, y + 1, 1, 1); g.fillRect(s * 8 + 5 - x, y + 1, 1, 1) }
  const t = new THREE.CanvasTexture(c)
  t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false
  return t
}

/** game: { world, found, eye, turn, me, guide }. guide: the station we are led to. Returns the drawing: call it every frame. */
const AT = new THREE.Vector3(PLACES.start.x, PLACES.start.y + 3, PLACES.start.z - 3)
export function createRelics(game, touch) {
  const { world } = game
  const map = signs(), outer = frame(0.62, 0.055), inner = frame(0.44, 0.045), core = new THREE.OctahedronGeometry(0.21), ring = new THREE.CylinderGeometry(0.72, 0.72, 0.13, 48, 1, true), beam = new THREE.CylinderGeometry(0.16, 0.16, BEAM, 12, 1, true).translate(0, BEAM / 2, 0), halo = new THREE.PlaneGeometry(2.6, 2.6)
  const motes = new THREE.BufferGeometry(), N = 26
  motes.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: N * 3 }, Math.random), 3))
  const blank = new THREE.Texture(), dark = new THREE.VideoTexture(document.createElement('video')); dark.colorSpace = THREE.SRGBColorSpace   // so that the shaders of the boards are made while the page loads, not when we first stand before one
  const all = SECRETS.map((s, i) => {
    const { id } = s
    const g = new THREE.Group(), u = { uT: { value: 0 }, uColor: { value: new THREE.Color() }, uLight: { value: 1 }, uMap: { value: map }, uSize: { value: 1 }, uBeam: { value: 0 } }
    const make = (fragmentShader, more, vertexShader = GLOW) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: `uniform float uT, uLight; uniform vec3 uColor; uniform sampler2D uMap; varying vec2 vUv; varying vec3 vAt, vN; ${fragmentShader}`, ...more })
    const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }
    const glass = make('void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vAt))); gl_FragColor = vec4(mix(uColor * 0.55, vec3(1.0), 0.75 * f * f) * (0.7 + 0.3 * vN.y), 1.0); }')
    const a = new THREE.Mesh(outer, glass), b = new THREE.Mesh(inner, glass)
    const heart = new THREE.Mesh(core, make('void main() { float f = abs(dot(normalize(vN), normalize(vAt))); gl_FragColor = vec4(mix(uColor * 1.3, vec3(1.35), f * f * (0.55 + 0.25 * sin(uT * 3.0))), 1.0); }'))
    const band = new THREE.Mesh(ring, make('void main() { float s = texture2D(uMap, vec2(vUv.x * 1.0, vUv.y)).r; gl_FragColor = vec4(uColor * 1.4 + 0.3, s * uLight * (0.35 + 0.65 * smoothstep(0.35, 1.0, sin(vUv.x * 25.1 - uT * 1.5) * 0.5 + 0.8))); }', light))
    const ray = new THREE.Mesh(beam, make('uniform float uBeam; void main() { float side = abs(dot(normalize(vN), normalize(vAt))); gl_FragColor = vec4(mix(uColor * 1.15, vec3(1.0), pow(side, 6.0) * 0.75), uBeam * side * side * (1.0 - smoothstep(0.35, 1.0, vUv.y)) * (0.62 + 0.14 * sin(vUv.y * 160.0 - uT * 5.0))); }', { ...light, blending: THREE.NormalBlending, side: THREE.FrontSide }))
    const glow = new THREE.Mesh(halo, make('void main() { float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(uColor, pow(max(0.0, 1.0 - r), 2.4) * 0.55); }', light))
    const dust = new THREE.Points(motes, make('void main() { vec2 c = abs(gl_PointCoord - 0.5); gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.5), vUv.x * uLight * step(max(c.x, c.y), 0.5)); }', light, `uniform float uT, uSize; varying vec2 vUv; varying vec3 vAt, vN;
      void main() { float k = fract(position.x + uT * (0.1 + position.y * 0.12)), a = position.z * 6.283 + k * 5.0, r = mix(1.15, 0.12, k * k); vUv = vec2(sin(k * 3.1416)); vAt = vN = vec3(0.0);
        vec4 p = modelViewMatrix * vec4(cos(a) * r, k * 1.7 - 0.6, sin(a) * r, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = 0.022 * length(modelMatrix[0].xyz) * uSize * projectionMatrix[1][1] / -p.z; }`))
    for (const m of [band, ray, glow, dust]) m.renderOrder = 2
    g.add(a, b, heart, band, glow, dust); world.group.add(ray)
    const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: blank, transparent: true, depthWrite: false })), card = new THREE.Mesh(new THREE.PlaneGeometry(BROAD, HIGH), new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false })), film = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false }))
    film.renderOrder = 4; card.add(film)
    plate.renderOrder = card.renderOrder = 3
    ray.visible = g.visible = plate.visible = card.visible = false
    g.traverse(o => { o.frustumCulled = false })
    world.group.add(g, plate, card)
    return { s, id, plate, card, film, board: null, near: 0, g, a, b, heart, band, ray, glow, u, turn: i * 1.7, rest: 0, set: false }
  })
  const fresh = new THREE.Color('#a566ff'), read = new THREE.Color('#ffc24a'), q = new THREE.Quaternion()
  const to = new THREE.Vector3(), quest = document.getElementById('quest')
  let told = ''
  /** Leads to the next station, then to the gate: a line under the small map. */
  function lead() {
    const left = all.filter(r => !game.found.has(r.id))
    let next = left.find(r => r.id === game.guide)
    if (!next) { next = left.find(r => all.indexOf(r) > all.findIndex(o => o.id === game.tale)) || left[0]; game.guide = next?.id }
    const at = next ? next.g.position : to.set(PORTAL.x + 1, PORTAL.y, PORTAL.z), [mx, mz] = [at.x - game.me.pos.x, at.z - game.me.pos.z]; let dx = mx, dz = mz
    relics.marks = all.map(r => ({ x: r.g.position.x, z: r.g.position.z, has: game.found.has(r.id), to: r === next }))
    const task = Object.entries(MISSIONS).find(([id]) => game.missions?.[id] === 1)?.[1], step = task?.steps.find(([who], i) => i === task.steps.length - 1 || !game.stats?.[`slew_${who}`])
    const has = id => game.slots?.some(s => s?.id === id), errand = has('snakescroll') ? { by: 'leafhokage', find: ['Scroll for Tsunade', 'Leaf Village, top of the round hall'] } : has('tsunadeletter') ? { by: 'leafjiraiya', find: ['Letter for Jiraiya', 'By the gate of the Leaf Village'] } : null
    const seek = errand || (game.seek && MISSIONS[game.seek.id] && !game.missions?.[game.seek.id] && performance.now() < game.seek.till ? MISSIONS[game.seek.id] : null), deep = !seek && task === MISSIONS.oro && (game.me.pos.y < 24 || game.me.pos.x > 240), goal = seek ? TELLERS.find(t => t.id === seek.by).at : deep ? [275, 462] : step?.[2]
    if (goal) { dx = goal[0] - game.me.pos.x; dz = goal[1] - game.me.pos.z }   // a mission goes before the story
    const story = nextStory(game.found), text = seek ? `${seek.find[0]}|${Math.round(Math.hypot(dx, dz))} blocks|${seek.find[1]}` : step ? `${task.title}|${Math.round(Math.hypot(dx, dz))} blocks|${deep ? game.mobs.list.some(m => /^(orochimaru|sasukecursed)$/.test(m.name) && m.pos.y > 20) ? 'He is outside, up the stairs' : 'He waits in the last room' : step[1]}` : `${next ? `${all.indexOf(next) + 1}. ${next.s.area}` : 'The gate to my projects'}|${Math.round(Math.hypot(dx, dz))} blocks|${story ? `Read ${story.more} more: ${story.first}` : ''}`
    if (text !== told) { told = text; const [a, b, c] = text.split('|'); quest.replaceChildren(quest.firstElementChild, ...[['b', a], ['span', b], ['small', c]].map(([tag, t]) => Object.assign(document.createElement(tag), { textContent: t }))) }
    const e = new THREE.Euler().setFromQuaternion(game.turn, 'YXZ')
    quest.firstElementChild.style.rotate = `${e.y - Math.atan2(-dx, -dz)}rad`
  }
  const relics = (time, dt) => {
    if (world.get(AT.x, AT.y + 34, AT.z - 1) && game.eye.distanceTo(AT) < 220) world.bodies.figure('statue', AT, world.light(AT.x, AT.y + 31, AT.z + 6), { size: 16, yaw: -Math.PI, rest: true })   // the glasses on the great Aayush, see landmarks.js
    const { memories } = world.land || {}
    quest.hidden = !memories || S.gone && game.found.size === all.length   // who has seen everything and was behind the gate needs no arrow to it
    if (!memories) return
    all.forEach((r, i) => {
      if (!r.set) { r.g.position.set(memories[i * 3] + 0.5, memories[i * 3 + 1] + 1.6, memories[i * 3 + 2] + 0.5); r.set = true; r.rest = +game.found.has(r.id) }
      const far = r.g.position.distanceTo(game.eye)
      // every station sends up its light: the next one the brightest, one that was read in gold
      const next = r.id === game.guide, wide = (next ? 1.7 : 1) * (1 + far * 0.02)
      r.ray.position.copy(r.g.position); r.ray.scale.set(wide, 1, wide); r.ray.visible = far > 2.5
      r.u.uBeam.value = (next ? 1 : r.rest > 0.5 ? 0.45 : 0.7) * Math.min(1, (far - 2.5) / 6)
      r.u.uT.value = time % 1000; r.u.uColor.value.copy(fresh).lerp(read, r.rest)
      r.g.visible = far < FAR
      // from afar its name, from close by its board
      const { plate, card } = r, bigger = Math.max(1, far / 9)
      r.near = Math.max(0, Math.min(1, r.near + (far < 6.5 ? dt : -dt) * 3.2))
      plate.visible = far < (r.id === game.guide ? FAR : 34) && r.near < 0.5
      if (plate.visible) {
        if (!plate.wide) [plate.wide, plate.material.map] = nameplate(`${i + 1}. ${r.s.area}`)
        plate.position.copy(r.g.position); plate.position.y += 0.75 + 0.3 * bigger
        plate.scale.set(0.34 * bigger * plate.wide, 0.34 * bigger, 1)
        plate.material.opacity = 1 - r.near * 2
      }
      card.visible = r.near > 0.01
      r.board?.run(card.visible && far < 9)
      if (card.visible) {
        if (!r.board) { r.film.visible = false; r.board = card.material.map = board(r.s, touch, r.film) }
        const k = 1 - (1 - r.near) ** 3
        card.position.copy(r.g.position); card.position.y = memories[i * 3 + 1] + 1.86 + Math.sin(time * 1.1) * 0.03
        card.quaternion.setFromAxisAngle(UP, Math.atan2(game.eye.x - card.position.x, game.eye.z - card.position.z)); card.rotateX(-0.05)
        card.scale.set(0.6 + 0.4 * k, k, 1)
      }
      if (!r.g.visible) return
      r.rest += Math.max(-dt, Math.min(dt * 0.8, +game.found.has(r.id) - r.rest))
      const near = Math.max(0, 1 - far / 6), calm = r.rest
      r.turn += dt * (1.1 + near * 2.4) * (1 - calm * 0.65)
      r.g.scale.setScalar(1 - 0.6 * r.near)   // it rises and makes room for the board
      r.g.position.y = memories[i * 3 + 1] + 1.62 + 1.4 * r.near + Math.sin(time * 1.6 + i) * 0.07 + near * 0.08
      r.a.rotation.set(0.615, r.turn, 0.785, 'YXZ'); r.b.rotation.set(-0.615, -r.turn * 1.6, 0.785, 'YXZ'); r.heart.rotation.y = r.turn * 2.2
      r.heart.scale.setScalar(1 + 0.08 * Math.sin(time * 3 + i) + near * 0.15)
      r.band.rotation.set(0.16 * Math.sin(time * 0.7 + i), -r.turn * 0.45, 0.16 * Math.cos(time * 0.6)); r.band.scale.setScalar(1 + near * 0.12)
      r.glow.quaternion.copy(q.copy(game.turn))
      r.u.uT.value = time % 1000; r.u.uSize.value = innerHeight * Math.min(devicePixelRatio, 1.75) * inner.by
      r.u.uColor.value.copy(fresh).lerp(read, calm)
      r.u.uLight.value = 1 - calm * 0.65
    })
    lead()
  }
  relics.marks = []
  /** The stand whose crystal or board we point at, as a block to use; or nothing. */
  relics.aimed = (head, aim) => {
    for (const [i, r] of all.entries()) {
      if (r.near < 0.5 || r.g.position.distanceTo(head) > 4.4) continue
      const { memories } = world.land, block = [...memories.slice(i * 3, i * 3 + 3), 2]
      if (to.copy(r.g.position).sub(head).cross(aim).length() < 0.4 && to.copy(r.g.position).sub(head).dot(aim) > 0) return block
      r.card.updateMatrix()
      const back = r.card.matrix.clone().invert(), a = to.copy(head).applyMatrix4(back), d = aim.clone().transformDirection(back), k = -a.z / d.z
      if (k > 0 && Math.abs(a.x + d.x * k) < BROAD / 2 && Math.abs(a.y + d.y * k) < HIGH / 2) return block
    }
  }
  return relics
}
