// The manga world: a square, eight streets, a wall for every project. We are a stick fighter with a scarf. Every wall is made of particles: they make way for whoever walks in, and behind it is the room of that project.
import { createGrains } from './grains.js'
import * as THREE from 'three'
import { AAYUSH } from '../world/looks.js'
import { CLIP, HEAVY, POSES, createFighters, createGear, createScarf, fit, hang, inked, pictured, printed, run, sheet, wrap } from './ink.js'
import { DOES } from './duel.js'
import { CHAPTERS, FIRST, R, ROW, WALL, longOf, streetOf } from './plan.js'
import { createShip } from './ship.js'
import { STOPS, course, stopAt } from '../world/stations.js'
import { NOISE, createCarry, createLook, ease, glass, smooth, through } from './stage.js'

const HALF = 5.3, HIGH = 7, WIDE = 6.4, TALL = 4, MID = 2.06, ROOM = { x: 8, z: 8, high: 7.6 }, SCREEN = { w: 9.6, h: 5.4, y: 4.5 }
const { sin, cos, hypot, min, max, floor, random, PI, sign, abs } = Math
const WORDS = [['ドン!', '#ff1f3d'], ['BOOM', '#ffb400'], ['धड़ाम', '#ff5a1f'], ['POW!', '#ff1f3d'], ['バキッ', '#00a8ff']]
const ACTS = ['', 'up', 'down', 'dash', 'jab', 'cross', 'kick', 'float', 'hurt', 'soar'], SOAR = ACTS.indexOf('soar')   // what we do, as the others are told: its place in here
export async function createManga(projects, few, tone, stage, mates, pause) {
  const PORT = { at: new THREE.Vector3(0, 19, 18), way: new THREE.Vector3(0, -0.62, -1).normalize(), up: new THREE.Vector3(0, 1, 0) }, look2 = createLook({ ink: 1, clear: new THREE.Color(1, 1, 1) })
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 420), trash = [], keep = o => (trash.push(o), o), V = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0)
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), plane = keep(new THREE.PlaneGeometry(1, 1)), black = keep(inked({ tone: 0.05 })), paper = keep(inked({ tone: 1, shade: 0.3 })), grey = keep(inked({ tone: 0.8 }))
  const add = (to, geometry, material, x, y, z, w = 1, h = 1, d = 1, turn = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.scale.set(w, h, d); m.rotation.y = turn; to.add(m); return m }

  // ---- the sky and the ground
  const sky = add(scene, keep(new THREE.SphereGeometry(200, 32, 16)), keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform float uT; ${NOISE} void main() { vec3 d = normalize(vD); float t = 1.0;
      float cloud = fbm(vec3(d.xz / max(d.y + 0.16, 0.05) * 1.5 + uT * 0.02, 2.0)); t -= 0.42 * smoothstep(0.52, 0.72, cloud) * smoothstep(0.02, 0.2, d.y);
      vec2 s = vec2(atan(d.x, -d.z), d.y - 0.36); float r = length(s); t = min(t, mix(1.0, 0.03, 1.0 - smoothstep(0.17, 0.173, r)));   // a black sun over the first street
      float ray = step(0.5, fract(atan(s.y, s.x) * 6.366)); if (r > 0.19 && r < 0.62) t = min(t, 1.0 - 0.38 * ray * smoothstep(0.62, 0.2, r));
      gl_FragColor = vec4(vec3(t), 0.0); }` })), 0, 0, 0)
  sky.renderOrder = -1
  add(scene, keep(new THREE.PlaneGeometry(700, 700).rotateX(-PI / 2)), keep(inked({ body: 'vec2 g = abs(fract(vAt.xz / 4.0) - 0.5); float r = length(vAt.xz); if (r < 19.6) { float a = abs(fract(atan(vAt.z, vAt.x) * 5.093) - 0.5); t = min(t, 1.0 - 0.3 * step(0.25, a) * step(7.5, r) * step(r, 18.6)); t *= mix(1.0, 0.1, step(abs(r - 7.4), 0.07) + step(abs(r - 18.7), 0.12)); } else t *= mix(1.0, 0.72, step(0.488, max(g.x, g.y)));' })), 0, 0, 0)
  const title = keep(sheet(1024, 1024, (g, w) => { g.fillStyle = '#0b0b0f'; g.textAlign = 'center'; fit(g, 'AAYUSH', w / 2, 470, 860, 330); g.fillStyle = '#777'; fit(g, `${projects.length} PROJECTS`, w / 2, 600, 700, 120); g.fillStyle = '#0b0b0f'; fit(g, 'CHOOSE A STREET', w / 2, 700, 520, 70) }))
  add(scene, plane, keep(inked({ uniforms: { uMap: { value: title } }, body: 't *= texture2D(uMap, vUv).r; if (t > 0.8) discard;', polygonOffset: true, polygonOffsetFactor: -2 })), 0, 0.02, 0, 12.6, 12.6).rotation.x = -PI / 2

  // the stations one can fly from: a ring on the ground, before each street and in the middle, where it is painted already
  const spot = keep(sheet(512, 512, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.strokeStyle = g.fillStyle = '#0b0b0f'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 204, 0, 7); g.stroke(); g.textAlign = 'center'; fit(g, 'STATION', 256, 400, 250, 70); g.beginPath(); g.moveTo(256, 90); g.lineTo(352, 214); g.lineTo(294, 214); g.lineTo(294, 310); g.lineTo(218, 310); g.lineTo(218, 214); g.lineTo(160, 214); g.closePath(); g.fill() })), mark = keep(inked({ uniforms: { uMap: { value: spot } }, body: 't *= texture2D(uMap, vUv).r; if (t > 0.8) discard;', polygonOffset: true, polygonOffsetFactor: -2 }))
  STOPS.forEach(([x, z], i) => { if (i) add(scene, plane, mark, x, 0.02, z, 5.6, 5.6).rotation.set(-PI / 2, 0, -(i - 1) * PI / 4) })

  // ---- streets
  const walls = [], frames = [], streets = []
  for (const [k, [id, name, sound]] of CHAPTERS.entries()) {
    await pause()
    const list = streetOf(id), turn = -k * PI / 4, long = longOf(list.length), g = new THREE.Group()
    g.rotation.y = turn
    scene.add(g)
    for (const s of [-1, 1]) add(g, box, paper, s * (WALL + 0.3), HIGH / 2, -(20 + long) / 2, 0.6, HIGH, long - 20)
    for (const s of [-1, 1]) add(g, box, black, s * (WALL + 0.3), HIGH + 0.15, -(20 + long) / 2, 0.9, 0.3, long - 20)
    add(g, box, paper, 0, HIGH / 2, -long - 0.3, 13.2, HIGH, 0.6)
    // the gate
    for (const s of [-1, 1]) { add(g, box, black, s * 5.7, 4.6, -20.4, 0.7, 9.2, 0.7); add(g, box, grey, s * 5.7, 0.35, -20.4, 1.1, 0.7, 1.1) }
    add(g, box, black, 0, 9.3, -20.4, 14.6, 0.6, 1); add(g, box, black, 0, 7.5, -20.4, 12.6, 0.4, 0.6)
    const sign = keep(sheet(1024, 180, (c, w, h) => { c.fillStyle = k ? '#0b0b0f' : '#e4122f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; fit(c, name.toUpperCase(), 36, h / 2 + 6, 560, 120); c.textAlign = 'right'; c.font = `900 96px ${HEAVY}`; c.fillText(sound, w - 170, h / 2 + 6); c.fillStyle = k ? '#ffcf33' : '#0b0b0f'; fit(c, String(list.length), w - 34, h / 2 + 6, 110, 110) }))
    add(g, plane, keep(printed(sign)), 0, 8.4, -20, 9.6, 1.69)
    const end = keep(sheet(1024, 512, (c, w) => { c.fillStyle = '#0b0b0f'; c.textAlign = 'center'; fit(c, 'TO BE CONTINUED', w / 2, 290, 900, 150) }))
    add(g, plane, keep(inked({ uniforms: { uMap: { value: end } }, body: 't *= texture2D(uMap, vUv).r;' })), 0, 3.4, -long + 0.03, 9, 4.5)
    list.forEach((p, i) => {
      const s = i % 2 ? 1 : -1, z = -(FIRST + floor(i / 2) * ROW), at = new THREE.Vector3(s * (WALL - 0.13), MID, z).applyAxisAngle(UP, turn), out = new THREE.Vector3(-s, 0, 0).applyAxisAngle(UP, turn)
      frames.push([s * WALL, z, turn])
      const material = keep(pictured(WIDE / TALL, 1)), m = add(g, plane, material, s * (WALL - 0.13), MID, z, WIDE, TALL, 1, -s * PI / 2)
      const name = add(g, plane, null, s * (WALL - 0.16), 4.72, z, WIDE, 0.8, 1, -s * PI / 2)
      name.visible = false
      walls.push({ p, at, out, m, material, name, street: k, local: [s, z], turn, n: i + 1 })
    })
    streets.push({ turn, long, name })
  }
  for (let k = 0; k < 8; k++) {   // between the gates
    const a = V.set(-6, 0, -20).applyAxisAngle(UP, -k * PI / 4).clone(), b = P.set(6, 0, -20).applyAxisAngle(UP, -(k - 1) * PI / 4).clone(), l = a.distanceTo(b), turn = Math.atan2(-(b.z - a.z), b.x - a.x)
    add(scene, box, paper, (a.x + b.x) / 2, HIGH / 2, (a.z + b.z) / 2, l, HIGH, 0.6, turn); add(scene, box, black, (a.x + b.x) / 2, HIGH + 0.15, (a.z + b.z) / 2, l, 0.3, 0.9, turn)
  }
  const boxes = (list, material) => { const m = keep(new THREE.InstancedMesh(box, material, list.length)); list.forEach(([x, y, z, w, h, d, turn], i) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.set(w, h, d)))); m.frustumCulled = false; scene.add(m); return m }
  boxes(frames.map(([x, z, turn]) => { V.set(x - sign(x) * 0.04, 0, z).applyAxisAngle(UP, turn); return [V.x, MID, V.z, 0.14, TALL + 0.36, WIDE + 0.36, turn] }), black)
  const town = []
  for (let k = 0; k < 8; k++) for (let i = 0; i < (few ? 14 : 26); i++) {   // a city of ink behind the walls
    const r = 34 + i * (few ? 8 : 4.6) + random() * 3, room = r * 0.4 - 9; if (room < 1) continue
    const w = 4 + random() * min(7, room), h = 9 + random() * 13 + i * 0.5, a = -(k + 0.5) * PI / 4, off = (random() * 2 - 1) * max(0, room - w / 2)
    V.set(off, 0, -r).applyAxisAngle(UP, a); town.push([V.x, h / 2, V.z, w, h, w, a])
  }
  boxes(town, keep(inked({ tone: 0.95, shade: 0.75, body: 'vec2 w = abs(fract(vec2(vAt.x + vAt.z, vAt.y) / vec2(1.7, 2.1)) - 0.5); if (abs(vN.y) < 0.5 && vAt.y > 8.0) t = min(t, mix(1.0, 0.12, step(w.x, 0.22) * step(w.y, 0.26)));' })))

  await pause()
  // ---- everybody
  const fighters = keep(createFighters(1)), crowd = keep(createFighters(4)), many = few ? 8 : 16, others = keep(createFighters(many)), scarf = keep(createScarf()), gear = keep(createGear(many + 1)), hero = { pos: new THREE.Vector3(0, 9, 9), v: new THREE.Vector3(), turn: 0, tone: 0.03, thick: 1, phase: 0, fast: 0, jumps: 0, dash: 0, act: null, combo: 0, floor: false, hurt: 0 }
  const foes = Array.from({ length: 4 }, (_, i) => ({ home: new THREE.Vector3(sin(i * 1.7 + 0.9) * 11, 0, cos(i * 1.7 + 0.9) * 11), pos: new THREE.Vector3(), v: new THREE.Vector3(), turn: 0, tone: 0.5, thick: 1.15, hp: 3, hurt: 0, gone: 0, angry: false, wait: 1 + i * 0.4, act: 0 }))
  foes.forEach(f => f.pos.copy(f.home))
  const crew = new THREE.Group()   // all that is where we are; on the other side of an opening it is drawn a second time
  crew.matrixAutoUpdate = false
  crew.add(...fighters.meshes, ...others.meshes, scarf.mesh, gear.mesh); scene.add(crew, ...crowd.meshes)

  await pause()
  // ---- ink that splashes, and words that hit
  const BLOBS = 150, blobs = keep(new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 1)), keep(inked({ tone: 0.03, shade: 0 })), BLOBS)), drops = Array.from({ length: BLOBS }, () => ({ pos: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), size: 0, life: 0 }))
  blobs.frustumCulled = false; crew.add(blobs)
  let nextDrop = 0
  const splash = (at, n, force, size = 0.11) => { for (let i = 0; i < n; i++) { const d = drops[nextDrop++ % BLOBS]; d.pos.copy(at); d.v.set(random() * 2 - 1, random() * 1.6, random() * 2 - 1).multiplyScalar(force * (0.4 + random())); d.size = size * (0.4 + random()); d.life = 0.7 + random() * 0.8 } }
  const words = WORDS.map(([text, color]) => { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }), g = c.getContext('2d'); g.translate(256, 128); g.rotate(-0.12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `italic 900 150px ${HEAVY}`; g.lineWidth = 34; g.strokeStyle = '#0b0b0f'; g.strokeText(text, 0, 0, 440); g.lineWidth = 16; g.strokeStyle = '#fff'; g.strokeText(text, 0, 0, 440); g.fillStyle = color; g.fillText(text, 0, 0, 440); return keep(printed(keep(new THREE.CanvasTexture(c)))) })
  const cries = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(plane, words[0]); m.visible = false; m.frustumCulled = false; crew.add(m); return { m, t: 9, size: 1 } })
  const cry = (at, size = 1.9, word = floor(random() * WORDS.length)) => { const c = cries.reduce((a, b) => a.t > b.t ? a : b); c.t = 0; c.size = size; c.m.material = words[word]; c.m.position.copy(at); c.roll = random() * 0.5 - 0.25; }

  await pause()
  // ---- the pictures are made of fine grains; who walks through one pushes them aside
  const grains = keep(createGrains(stage.renderer, WIDE, TALL, few ? 0.02 : 0.0115)), tiles = grains.mesh, RODS = Array.from({ length: 11 }, () => [new THREE.Vector3(), new THREE.Vector3(), 0])
  // while one of us, or the lens, is behind it, the picture is on frosted glass, with the same grains. uPic: how much of it is left
  const iced = { uMap: { value: null }, uFit: { value: new THREE.Vector2(1, 1) }, uHas: { value: 1 }, uGrain: { value: null }, uStir: { value: 0 }, uPic: { value: 1 } }, ice = keep(glass(stage, { uniforms: iced, head: 'uniform float uHas, uStir, uPic; uniform sampler2D uMap, uGrain; uniform vec2 uFit;', fragment: `
    float away = 0.0; if (uStir > 0.0) { vec3 off = texelFetch(uGrain, ivec2(vUv * vec2(textureSize(uGrain, 0))), 0).xyz; away = step(4e-6, dot(off, off)); }   // this grain is away: one sees right through
    if (away < 0.5) {
      vec2 px = gl_FragCoord.xy / uRes, cell = floor(vAt.xy * vec2(${WIDE.toFixed(1)}, ${TALL.toFixed(1)}) / 0.0115); float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), wide = uRes.y / uRes.x; vec3 sum = vec3(0.0);
      for (int i = 0; i < 10; i++) { float a = float(i) * 2.4 + h * 6.283, r = 0.009 * sqrt((float(i) + h) / 10.0); vec3 t = texture2D(uWin, clamp(px + vec2(cos(a) * wide, sin(a)) * r, 0.0, 1.0)).rgb; sum += t; }
      vec3 pic = mix(vec3(0.8), pow(textureLod(uMap, vec2(gl_FrontFacing ? vAt.x : -vAt.x, vAt.y) * uFit + 0.5, 0.0).rgb, vec3(0.4545)), uHas);
      c = mix(sum / 10.0, vec3(0.93, 0.96, 1.0), 0.16 + 0.1 * h); c = pow(mix(c, pic, uPic), vec3(1.0 / 2.2)); open = 0.0;
    }` })), pane = new THREE.Mesh(plane, ice); pane.scale.set(WIDE, TALL, 1); pane.position.z = -0.015
  const opening = new THREE.Group(); opening.add(tiles, pane); opening.visible = false; scene.add(opening)

  await pause()
  // ---- names are painted once, pictures are fetched for the walls near us
  const name = ({ p, ...w }) => {
    w.name.material = keep(printed(sheet(768, 96, (g, W, H) => { g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, W, H); g.fillStyle = '#e4122f'; g.fillRect(0, 0, 92, H); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; fit(g, String(w.n), 46, H / 2 + 4, 80, 64); g.textAlign = 'left'; fit(g, p.title.toUpperCase(), 116, H / 2 + 4, W - 140, 66) })))
  }
  const dress = w => { w.off = hang(w.material, w.p.shot); w.name.visible = w.on = true }
  const strip = w => { w.stop?.(); w.stop = null; w.off?.(); w.off = null; w.name.visible = false; w.on = false }

  // ---- where one can walk
  const toStreet = (p, k, to) => to.copy(p).applyAxisAngle(UP, k * PI / 4)
  const nearest = p => ((Math.round(Math.atan2(p.x, -p.z) / (PI / 4)) % 8) + 8) % 8
  const L = new THREE.Vector3()
  const slot = (x, y) => abs(x) < WIDE / 2 - 0.3 && y < TALL - 1.6
  /** Keeps us in the street or in the room. Through the opening one may go: then it returns true. */
  function hold(p, was, edge = HALF) {
    if (inside) {
      const door = slot(p.x, p.y)
      if (p.z > ROOM.z && door) return true
      p.x = max(-ROOM.x + 0.6, min(ROOM.x - 0.6, p.x)); p.z = max(-ROOM.z + 1.9, min(door ? 99 : ROOM.z - 0.4, p.z)); return false
    }
    if (link) { V.copy(p).applyMatrix4(link.step.m); if (slot(V.x, p.y)) { if (V.z < ROOM.z) return true; if (V.z < ROOM.z + 1.5) return false } }
    if (hypot(p.x, p.z) < R) return false
    let k = nearest(p)
    if (was && hypot(was.x, was.z) >= R + 1) k = nearest(was)
    toStreet(p, k, L)
    const y = p.y
    if (abs(L.x) > edge + 0.5 && hypot(was.x, was.z) < R + 0.3) { const l = R / hypot(p.x, p.z); p.x *= l; p.z *= l; return false }
    L.x = max(-edge, min(edge, L.x)); L.z = max(-streets[k].long + 0.8, L.z)
    p.copy(L.applyAxisAngle(UP, -k * PI / 4)).setY(y)
    return false
  }
  const inRoom = p => abs(p.x) < ROOM.x - 0.3 && abs(p.z) < ROOM.z - 0.3 && p.y < ROOM.high - 0.4 && p.y > 0.1
  const inStreet = p => { if (p.y < 0.1) return false; if (hypot(p.x, p.z) < R - 0.2 || p.y > HIGH + 1 && hypot(p.x, p.z) < R + 6) return true; const k = nearest(p); toStreet(p, k, L); return abs(L.x) < WALL - 0.45 && L.z > -streets[k].long + 0.4 }
  /** Can the camera be here, when it looks at us through the opening? cross: where its line goes through the wall. */
  const pass = v => abs(v.x) < WIDE / 2 - 0.12 && v.y > 0.12 && v.y < TALL - 0.1
  function free(p, from) {
    if (!link) return inStreet(p)
    const q = inside ? L.copy(p) : L.copy(p).applyMatrix4(link.step.m), o = inside ? P2.copy(from) : P2.copy(from).applyMatrix4(link.step.m), here = o.z < ROOM.z, there = q.z < ROOM.z
    if (here !== there) { o.lerp(q, (ROOM.z - o.z) / (q.z - o.z)); if (!pass(o)) return false }
    if (abs(q.z - ROOM.z) < 0.35 && pass(q)) return true
    return there ? inRoom(q) : inStreet(P2.copy(q).applyMatrix4(link.step.back))
  }
  const P2 = new THREE.Vector3()

  // ---- a room
  let inside = null, link = null   // inside: the room we are in; link: the wall we are near, and what is behind it
  function room(w) {
    const { p } = w, s = new THREE.Scene(), own = [], mine = o => (own.push(o), o), offs = [], { x: X, z: Z, high: H } = ROOM
    const wall = mine(inked({ tone: 0.97, side: THREE.BackSide, body: 'if (abs(vN.y) < 0.5) { t *= mix(1.0, 0.15, step(vAt.y, 0.35)); t = min(t, 1.0 - 0.28 * smoothstep(5.2, 7.6, vAt.y)); } else if (vN.y < 0.0) { vec2 g = abs(fract(vAt.xz / 2.0) - 0.5); t *= mix(1.0, 0.68, step(0.485, max(g.x, g.y))); }' }))
    add(s, box, wall, 0, H / 2, 0, X * 2, H, Z * 2)
    add(s, box, black, 0, SCREEN.y, -Z + 0.08, SCREEN.w + 0.5, SCREEN.h + 0.5, 0.16)
    const screen = mine(pictured(SCREEN.w / SCREEN.h, 1)), moving = p.film || p.anim
    add(s, plane, screen, 0, SCREEN.y, -Z + 0.18, SCREEN.w, SCREEN.h)
    offs.push(hang(screen, p.shot))
    add(s, box, black, 0, 0.45, -Z + 1.1, 7, 0.9, 0.9); add(s, box, paper, 0, 0.93, -Z + 1.1, 7.3, 0.08, 1.1)   // the desk under it
    // who it is
    const about = mine(sheet(1024, 1024, (g, W, h) => {
      g.fillStyle = '#e4122f'; g.fillRect(0, 0, W, 210); g.fillStyle = '#fff'; g.textBaseline = 'middle'; fit(g, p.title.toUpperCase(), 48, 112, W - 96, 130); g.textBaseline = 'alphabetic'
      g.fillStyle = '#0b0b0f'; fit(g, p.kind, 48, 292, W - 96, 52, HEAVY, '700'); let size = 50, lines
      do { g.font = `600 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`; lines = wrap(g, p.text, W - 96) } while (lines.length * size * 1.32 > 460 && (size -= 2))
      lines.forEach((l, i) => g.fillText(l, 48, 380 + i * size * 1.32))
      let tx = 48, ty = h - 122; g.font = `700 36px ${HEAVY}`
      for (const t of p.tags || []) { const l = g.measureText(t).width + 36; if (tx + l > W - 40) { tx = 48; ty += 62 } if (ty > h - 40) break; g.fillStyle = '#0b0b0f'; g.fillRect(tx, ty, l, 50); g.fillStyle = '#fff'; g.fillText(t, tx + 18, ty + 38); tx += l + 14 }
      g.strokeStyle = '#0b0b0f'; g.lineWidth = 16; g.strokeRect(8, 8, W - 16, h - 16)
    }))
    add(s, plane, mine(printed(about)), -X + 0.05, 3.5, -1.6, 5.4, 5.4, 1, PI / 2)
    // its photos
    const photos = (p.more?.length ? p.more : [p.shot]).slice(0, 4), one = photos.length < 2
    photos.forEach((file, i) => {
      const w2 = one ? 6.4 : 3.9, h2 = w2 / 1.6, z = one ? -1.6 : -3.7 + (i % 2) * 4.3, y = one ? 3.5 : 5.1 - floor(i / 2) * 2.85, m = mine(pictured(1.6, 1))
      add(s, box, black, X - 0.04, y, z, 0.12, h2 + 0.24, w2 + 0.24); add(s, plane, m, X - 0.11, y, z, w2, h2, 1, -PI / 2); offs.push(hang(m, file))
    })
    // the way out: the same opening, seen from here
    const sign = mine(sheet(768, 128, (g, W, h) => { g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, W, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'WALK OUT', W / 2, h / 2 + 5, 600, 96) }))
    const back = new THREE.Mesh(plane, ice); back.position.set(0, MID, Z - 0.02); back.scale.set(WIDE, TALL, 1); s.add(back)
    for (const [x, y, w2, h2] of [[0, MID + TALL / 2 + 0.1, WIDE + 0.4, 0.2], [-WIDE / 2 - 0.1, MID, 0.2, TALL], [WIDE / 2 + 0.1, MID, 0.2, TALL]]) add(s, plane, black, x, y, Z - 0.03, w2, h2, 1, PI)
    add(s, plane, mine(printed(sign)), 0, 4.75, Z - 0.03, 4.4, 0.74, 1, PI)
    return { scene: s, wall: w, p, screen, back, live() { if (moving) offs.push(run(screen, moving)); this.live = () => {} }, off() { offs.reverse().forEach(f => f()); own.forEach(o => { o.uniforms?.uMap?.value?.dispose(); o.dispose() }) } }
  }
  function open(w) {
    if (link?.wall === w) return
    if (link) { link.room.off(); link.wall.material.uniforms.uStir.value = link.wall.material.uniforms.uGlass.value = 0; iced.uPic.value = 1 }
    link = w && { wall: w, room: room(w), step: through({ at: P2.copy(w.at).setY(0).clone(), way: w.out.clone().negate(), up: UP }, { at: new THREE.Vector3(0, 0, ROOM.z), way: new THREE.Vector3(0, 0, -1), up: UP }) }
    opening.visible = !!w
    if (w) { opening.position.copy(w.at); opening.rotation.y = Math.atan2(w.out.x, w.out.z); grains.reset() }
  }
  /** We step through the opening: the same movement, in the other world. */
  function cross() {
    const m = inside ? link.step.back : link.step.m, q = inside ? link.step.bq : link.step.q, turn = 2 * Math.atan2(q.y, q.w)
    for (const v of [hero.pos, look, eye]) v.applyMatrix4(m)
    hero.v.applyQuaternion(q); hero.turn += turn; view.yaw += turn; scarf.step(m); drops.forEach(d => { d.life = 0 })
    inside = inside ? null : link.room; inside?.live(); tone(inside ? 'page' : 'leave', 0.8)
  }

  // ---- the hero's fists
  const MOVES = [['jab', 0.3, 5], ['cross', 0.3, 6], ['kick', 0.42, 9]]
  function hit() {
    if (hero.hurt > 0) return
    if (hero.act && hero.act.t < hero.act.long * 0.55) { hero.next = true; return }
    hero.combo = hero.since < 0.6 ? (hero.combo + 1) % 3 : 0
    const [name, long, force] = MOVES[hero.combo]
    hero.act = { name, long, force, t: 0, done: false }; hero.since = 0
    const o = mates.before(hero.pos, view.yaw, 3.4) || mates.before(hero.pos, hero.turn, 3.4); if (o) hero.turn = Math.atan2(hero.pos.x - o.pos.x, hero.pos.z - o.pos.z)
    tone('swish', 0.7)
  }
  function strike(a) {
    a.done = true
    const o = mates.before(hero.pos, hero.turn, 3)   // another visitor: the world decides what it does to them
    if (o) { o.sore = 0.35; self.punch(o); P.copy(o.pos).setY(o.pos.y + 1.4); splash(P, 14, 4); cry(P.setY(P.y + 0.7), 1.7); tone('hit', 0.8); slow = 0.05; shake = 0.12 }
    for (const f of inside ? [] : foes) {
      if (f.gone) continue
      V.copy(f.pos).sub(hero.pos); const far = hypot(V.x, V.z)
      if (far > 2.3 || abs(V.y) > 1.6 || far > 0.6 && (-sin(hero.turn) * V.x - cos(hero.turn) * V.z) / far < 0.25) continue
      f.hp--; f.hurt = 0.45; f.angry = true; V.setY(0).normalize(); f.v.set(V.x * a.force, f.hp ? 2.6 : 7, V.z * a.force * (f.hp ? 1 : 1.6)); if (!f.hp) f.gone = 1e-3
      P.copy(f.pos).setY(f.pos.y + 1.4); splash(P, f.hp ? 14 : 40, f.hp ? 4 : 7); cry(P.setY(P.y + 0.7), f.hp ? 1.7 : 2.9)
      tone(f.hp ? 'hit' : 'kapow', 0.8); slow = f.hp ? 0.07 : 0.16; shake = f.hp ? 0.12 : 0.3
    }
  }

  // ---- where we came from: the hole in the paper stays open, high over the square. From behind it is not there, so that nothing hangs before us as we come out
  const portU = { uT: { value: 0 }, uOpen: { value: 1 }, uMap: { value: null } }, port = add(scene, keep(new THREE.PlaneGeometry(17, 17)), keep(new THREE.ShaderMaterial({ uniforms: portU, vertexShader: 'varying vec2 vP, vSide; void main() { vP = position.xy / 6.0; vec3 e = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vSide = (position.xy - e.xy) / max(length(e), 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP, vSide; uniform float uT, uOpen; uniform sampler2D uMap; ${NOISE}
      float ink(vec2 at) { return dot(pow(texture2D(uMap, at).rgb, vec3(1.0 / 2.2)), vec3(0.3, 0.59, 0.11)); }
      void main() {
        float r = length(vP) / max(uOpen, 0.001), a = atan(vP.y, vP.x), torn = noise(vec3(cos(a) * 5.0, sin(a) * 5.0, 2.0)) * 0.2 + noise(vec3(cos(a) * 16.0, sin(a) * 16.0, 5.0)) * 0.12; if (r > 1.06 + torn) discard;
        vec2 at = clamp(vP * 0.47 + 0.5 + vSide * 0.05, 0.002, 0.998), o = vec2(0.0035, 0.0); vec3 c = pow(texture2D(uMap, at).rgb, vec3(1.0 / 2.2)); float l = ink(at), line = length(vec2(ink(at + o) - ink(at - o), ink(at + o.yx) - ink(at - o.yx)));
        float red = step(0.35, c.r) * step(c.g * 1.7, c.r) * step(c.b * 1.5, c.r), t = l > 0.86 ? 1.0 : l > 0.5 ? 0.8 : l > 0.2 ? 0.52 : 0.04;
        if (l > 0.86) t = 1.0 - 0.3 * step(0.5, fract(a * 6.366 + 0.02 * sin(uT * 5.0))) * smoothstep(0.42, 0.95, r);   // rays behind who reads
        t = mix(t, 0.02, step(0.16, line)); c = mix(vec3(t), vec3(0.78, 0.02, 0.06), red * step(line, 0.3));
        c = mix(c, vec3(1.0), step(0.94 + torn * 0.3, r)); c = mix(c, vec3(0.03), step(1.0 + torn * 0.8, r)); gl_FragColor = vec4(c, red * step(line, 0.3) * step(r, 0.94));
      }` })), ...PORT.at.toArray()); port.lookAt(PORT.at.x + PORT.way.x, PORT.at.y + PORT.way.y, PORT.at.z + PORT.way.z)

  // ---- the ship
  const ship = keep(createShip(stage)); scene.add(ship.group)

  // the crack in the sky, and the pieces that fall out of it
  const RIFT = { w: 190, h: 130, far: 205 }, riftU = { uCrack: { value: 0 }, uOpen: { value: 0 } }, crack = add(scene, keep(new THREE.PlaneGeometry(RIFT.w, RIFT.h)), keep(glass(stage, { uniforms: riftU, head: `uniform float uCrack, uOpen; vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); }`, fragment: `
    vec2 p = vAt.xy, q = p / 8.5 + 0.25 * sin(p.yx * 0.21), n = floor(q), f = fract(q), mr, mg, id; float md = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + h2(n + g) * 0.9 - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    id = n + mg; md = 8.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), r = g + h2(n + g) * 0.9 - f; if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
    vec2 at = (id + h2(id) * 0.9) * 8.5; float far = length(at * vec2(0.68, 1.0)), here = length(p * vec2(0.68, 1.0)), gone = step(far + 15.0 * h2(id + 7.0).x, uOpen * 48.0), wide = 0.05 + 0.07 * smoothstep(60.0, 0.0, here);
    float cracked = step(far + 12.0 * h2(id + 3.0).y, uCrack * 58.0), hair = step(md, wide * 0.45);
    if (gone > 0.5) { if (md < wide * 0.55 && far > uOpen * 48.0 * (0.52 + 0.3 * h2(id + 5.0).x)) { c = vec3(0.97); open = 0.0; } }   // through; near the rim cracks still hang in the air
    else if (cracked > 0.5) { open = 0.0; float dots = step(length(fract(p * 1.6) - 0.5), 0.3 * smoothstep(0.1, 0.9, h2(id).x)); c = vec3(md < wide * 1.25 ? 0.985 : 0.045 + 0.16 * dots); }
    else { if (hair < 0.5 || here > uCrack * 58.0 * (0.5 + 0.6 * h2(id + 3.0).x)) discard; c = vec3(0.04); open = 0.0; }` })), 0, 0, 0)
  crack.visible = false; crack.frustumCulled = false
  const SHARDS = few ? 40 : 90, shards = boxes(Array.from({ length: SHARDS }, () => [0, -99, 0, 0, 0, 0, 0]), keep(inked({ tone: 0.98, shade: 0.8 }))), piece = Array.from({ length: SHARDS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: new THREE.Vector3(), a: random() * 6, d: random() }))
  const rocks = boxes(Array.from({ length: SHARDS }, () => [0, -99, 0, 0, 0, 0, 0]), black); shards.visible = rocks.visible = false
  // what it sounds like, in the letters of a manga
  const roar = keep(printed(keep(sheet(512, 512, g => { g.clearRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.translate(256, 262); g.transform(1, -0.12, -0.16, 1, 0, 0); g.font = `900 340px ${HEAVY}`; g.lineWidth = 92; g.strokeStyle = '#fff'; g.strokeText('ゴ', 0, 0); g.lineWidth = 50; g.strokeStyle = g.fillStyle = '#0b0b0f'; g.strokeText('ゴ', 0, 0); g.fillText('ゴ', 0, 0) })), { fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; void main() { vec4 c = texture2D(uMap, vUv); if (c.a < 0.5) discard; gl_FragColor = vec4(c.rgb, 1.0); }' }))   // no haze: it is a sound
  const roars = [[-74, 27, 30], [-88, 1, 24], [-72, -20, 18], [73, 29, 28], [87, 4, 23], [73, -18, 17]].map(at => { const o = add(scene, plane, roar, 0, 0, 0); o.visible = false; o.at = at; return o })

  let fresh = false, low = 0, soar = null, robe = AAYUSH, time = 0, slow = 0, shake = 0, close = null, seen = 0, using = false, blurs = 0, auto = null, punch = 0, asleep = true, leaving = null, camIn = false, wasGap = 9, release = null
  const view = { yaw: 0, pitch: -0.12, far: 5.4, now: 5.4, up: 0 }, eye = new THREE.Vector3(), look = new THREE.Vector3(0, 6, 0), pick = [], carry = createCarry(), A = new THREE.Vector3(), B = new THREE.Vector3(), other = new THREE.PerspectiveCamera(62, 1, 0.1, 420), old = new THREE.Vector3(), vel = new THREE.Vector3()
  /** The streets as a ring for two, see duel.js. */
  const ring = {
    get free() { return !asleep && !inside && !leaving && !soar && !using && !auto && !camIn }, get pos() { return hero.pos },
    sound(what) { tone({ swing: 'swish', off: 'jump' }[what] || what, 0.6) },
    landed(at, hard) { splash(at, hard ? 30 : 12, hard ? 6 : 4); cry(at.setY(at.y + 1.2), hard ? 1.7 : 1.1); tone(hard ? 'kapow' : 'hit', 0.8); shake = hard ? 0.25 : 0.1 },
    begin() { hero.act = null; hero.next = false; hero.v.set(0, 0, 0); hero.flip = hero.hurt = hero.dash = hero.fast = 0; open(null) },
    done() { hero.pos.y = 0; hero.v.set(0, 0, 0); hero.fast = hero.flip = hero.hurt = hero.jumps = 0; hero.floor = true; view.yaw = hero.turn; view.pitch = -0.12; release = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov }; look.copy(hero.pos).setY(1.65) },
    put(who, name, { at, turn, y, tip, down, walk, run, gone }, speed, dt) {
      const f = who || hero; let to = name; f.pos.copy(at).setY(y - 0.8 * down); f.turn = turn
      if (walk) { const w = fighters.run(gone * PI * 2, walk), p = POSES[name]; to = { ...p, hips: [0, p.hips[1] * 0.4], legL: w.legL.map((v, n) => v + p.legL[n] * 0.25), legR: w.legR.map((v, n) => v + p.legR[n] * 0.25) } }
      fighters.pose(f, to, speed, dt); f.now.flip = ease(f.now.flip, -tip, 14, dt); if (name === 'stance') f.now.hips[1] += sin(time * 5) * 0.002
    },
    glide(at, phase, dt) { hero.pos.copy(at); fighters.pose(hero, fighters.run(phase * PI * 2, 1), 20, dt) },
  }
  const self = {
    ring, duel: null,
    rift: { at: new THREE.Vector3(), way: new THREE.Vector3(), up: UP }, camera, view, hero, walls, streets, look: look2, PORT, ship, SCREEN, ROOM, vel, portal: port,
    get scene() { return camIn && link ? link.room.scene : scene },
    get near() { return inside || leaving ? null : close }, get inside() { return inside }, get camIn() { return camIn }, get busy() { return !!leaving || !!soar }, get leaving() { return leaving },
    get using() { return using }, set using(v) { using = v },
    street() { return inside || leaving || hypot(hero.pos.x, hero.pos.z) < R + 1 ? null : streets[nearest(hero.pos)] },
    enter() { if (close && !inside && !leaving && !soar) auto = { t: 0, to: close, into: true } },
    leave() { if (inside && !leaving) { using = false; auto = { t: 0, into: false } } },
    /** Everything there is to draw here, one room as well. That room stays, so that its shaders do too. */
    async warm(pause) {
      for (const w of walls) { await pause(); name(w) }
      const spare = room(walls[0]); hero.pos.set(0, 0, 0); RODS.forEach(r => { r[0].set(0, 0, 0); r[1].set(0, 0, 0) }); self.update(0, null)
      await stage.warm(scene, camera, pause); await stage.warm(spare.scene, camera, pause); await pause(); grains.reset(); grains.update(1 / 60, RODS); self.reset()
    },
    /** As if nobody had been here. */
    reset() {
      open(null); CLIP.value.set(0, 0, 0, 1); inside = leaving = auto = close = soar = null; using = camIn = false; asleep = true; slow = shake = blurs = punch = 0; wasGap = 9; fresh = false; low = 0; walls.forEach(w => { if (w.on) strip(w) })
      hero.pos.set(0, 9, 9); hero.v.set(0, 0, 0); Object.assign(hero, { turn: 0, act: null, next: false, fast: 0, floor: false, hurt: 0, flip: 0 }); Object.assign(view, { yaw: 0, pitch: -0.12, now: 5.4, up: 0 }); look.set(0, 6, 0); eye.set(0, 0, 0); drops.forEach(d => { d.life = 0 })
      ship.group.visible = ship.beam.visible = crack.visible = shards.visible = rocks.visible = false; roars.forEach(o => { o.visible = false }); riftU.uCrack.value = riftU.uOpen.value = 0; portU.uOpen.value = 1; crew.matrix.identity(); crew.matrixWorldNeedsUpdate = true
    },
    /** For the others: the room we are in (0: the streets), where, which way we look and what we do. */
    get state() { return asleep || leaving?.in ? null : [inside ? walls.indexOf(inside.wall) + 1 : 0, hero.pos.x, hero.pos.y, hero.pos.z, hero.turn, self.duel?.on ? self.duel.does : hero.does || 0] },
    punch() {},   // set by the journey: a blow for another visitor
    wear(l) { robe = l; scarf.dye(l.mark) },
    /** Somebody hit us. from: where they stand; hard: off our feet. */
    struck(from, hard) {
      if (asleep || leaving || using || soar) return
      const h = hero; h.turn = Math.atan2(h.pos.x - from.x, h.pos.z - from.z); h.act = auto = null; h.next = false; h.dash = 0; h.hurt = hard ? 0.95 : 0.4; h.fast = hard ? -13 : -6; h.v.y = hard ? 7.5 : 2.6; h.floor = false; h.jumps = 2; h.flip = hard ? 1e-3 : 0
      shake = hard ? 0.35 : 0.14; P.copy(h.pos).setY(h.pos.y + 1.4); splash(P, hard ? 36 : 12, hard ? 7 : 4); cry(P.setY(P.y + 0.7), hard ? 2.9 : 1.7); tone(hard ? 'kapow' : 'hit', 0.8)
    },
    /** We fall in through the page. */
    arrive() { fresh = true; portU.uOpen.value = 1.6; splash(PORT.at, few ? 24 : 50, 9, 0.2); tone('shatter', 0.5); asleep = false; hero.pos.copy(PORT.at).setY(PORT.at.y - 0.95); hero.v.set(0, 1.6, 0); hero.fast = 11; hero.turn = view.yaw = 0; view.pitch = -0.16; hero.jumps = 2; hero.floor = false; look.copy(hero.pos).setY(hero.pos.y + 0.6) },
    take(pose, v, long = 1.25) { carry.take(pose, v, camera, long) },
    /** At which station of the streets we stand, or -1: the square is the first, then come the gates of the streets. */
    get stop() { return inside || leaving || asleep || soar || hero.pos.y > 0.2 ? -1 : stopAt(hero.pos.x, hero.pos.z) },
    /** The world lets us fly to another station: up over the gates, across and down into the other street. */
    soar(i) {
      if (!STOPS[i] || asleep || leaving || using || inside || soar || self.duel?.on) return
      const h = hero, [x, z] = STOPS[i]; open(null); auto = close = null; Object.assign(h, { act: null, next: false, fast: 0, hurt: 0, flip: 0, dash: 0, jumps: 2, floor: false }); h.v.set(0, 0, 0)
      const from = h.pos.toArray(), way = course(from, [x, 0, z], 11.5)   // over the gates, and under the hole in the sky
      soar = { way, t: 0, turn: i ? streets[i - 1].turn : way.yaw }; splash(h.pos, 26, 6); cry(V.copy(h.pos).setY(1.4), 2.4, 1); tone('dash', 0.8); shake = 0.14
    },
    /** Whether something stands there, for who flies through: walls, the beams of the gates, the town behind the streets, the hole in the sky. middle: the middle of the street beside us. */
    get middle() { if (hypot(hero.pos.x, hero.pos.z) < R) return hero.pos; const k = nearest(hero.pos), p = toStreet(hero.pos, k, new THREE.Vector3()); p.x = 0; return p.applyAxisAngle(UP, -k * PI / 4) },
    solid(x, y, z) {
      if (hypot(x, y - PORT.at.y, z - PORT.at.z) < 9.5) return true
      const r = hypot(x, z); if (r < R - 0.6) return false
      const k = nearest(P2.set(x, y, z)); toStreet(P2, k, L); const wide = abs(L.x), far = -L.z, long = streets[k].long
      if (wide < WALL - 0.4) return abs(far - 20.4) < 1.6 ? y > 6.4 && y < 10.6 || wide > 4.7 : abs(far - long) < 1.5 && y < 8 || far > long + 1.5 && y < 36
      return y < (r < 29 ? 11 : wide < WALL + 1.5 ? 9 : 38)
    },
    /** We are here already. room: we were in one; then we stand before its picture. */
    stand(x, z, turn, room) {
      const w = walls[room - 1]; asleep = false; hero.pos.set(x, 0, z); if (w) { hero.pos.copy(w.at).addScaledVector(w.out, 6).setY(0); turn = Math.atan2(w.out.x, w.out.z) }
      hero.v.set(0, 0, 0); hero.fast = hero.jumps = 0; hero.floor = true; hero.turn = view.yaw = turn; look.copy(hero.pos).setY(1.65)
    },
    /** The ship comes for us. */
    depart() { if (leaving || asleep || soar) return; if (inside) { self.leave(); auto.then = true; return } leaving = { t: 0, at: null }; hero.act = null; tone('call', 0.8) },
    /** The other side of the opening, if one can see it: the scene and its camera. */
    get beyond() {
      if (leaving || !link || !(grains.stirred || camIn || iced.uPic.value < 1)) return null
      link.step[camIn ? 'home' : 'pose'](camera, other); return { scene: camIn ? scene : link.room.scene, camera: other }
    },
    /** Sets the stage for one side: we are drawn where we are, and what is behind the wall is left out. */
    set(s) {
      const street = s === scene; s.add(crew)
      crew.matrix.identity(); if (street && inside) crew.matrix.copy(link.step.back); else if (!street && !inside) crew.matrix.copy(link.step.m)
      crew.matrixWorldNeedsUpdate = true
      if (street && camIn) CLIP.value.set(link.wall.out.x, 0, link.wall.out.z, 0.05 - link.wall.at.dot(link.wall.out)); else CLIP.value.set(0, 0, 0, 1)
      if (link) { link.room.back.visible = camIn && !street; pane.visible = !camIn }
      sky.position.copy(street && camIn ? other.position : camera.position)
    },
    /** input: { x, y, run, dx, dy, jump, hit, dash }; none: nobody is here yet */
    update(real, input) {
      const dt = real * (slow > 0 ? 0.06 : 1), h = hero
      slow -= real; time += real; shake = max(0, shake - real * 1.1); punch = max(0, punch - real * 1.6); sky.material.uniforms.uT.value = time; portU.uT.value = time; portU.uOpen.value = ease(portU.uOpen.value, leaving ? 0 : 1, 6, real); port.visible = portU.uOpen.value > 0.02
      const duel = self.duel?.on, can = !using && !leaving && !asleep && !duel && !soar
      input ||= { x: 0, y: 0, dx: 0, dy: 0 }
      const facing = can && link && (inside ? !camIn : camIn || auto?.into)   // in or out, the lens hangs straight behind us until it is through as well
      if (facing) { const o = link.wall.out, to = inside ? 0 : camIn && !auto?.into ? Math.atan2(-o.x, -o.z) : Math.atan2(o.x, o.z); view.yaw += Math.atan2(sin(to - view.yaw), cos(to - view.yaw)) * (1 - Math.exp(-5 * real)); view.pitch = ease(view.pitch, -0.08, 4, real) }
      if (can) { view.yaw -= input.dx; view.pitch = max(-1.1, min(0.5, view.pitch - input.dy)) }

      // us
      let l = can ? min(1, hypot(input.x, input.y)) : 0, way = Math.atan2(-input.x, -input.y) + view.yaw
      if (auto) {   // shown the way: into the wall, or out again
        auto.t += real; const done = auto.into ? inside && h.pos.z < ROOM.z - 6.4 : !inside && V.copy(h.pos).sub(link.wall.at).dot(link.wall.out) > 2.2
        if (done || l > 0.1 && auto.t > 0.2 || auto.t > 4) { const then = auto.then; auto = null; if (then) self.depart() } else { const [x, z] = auto.into ? inside ? [0, 0] : [auto.to.at.x - auto.to.out.x, auto.to.at.z - auto.to.out.z] : inside ? [0, ROOM.z + 2] : [h.pos.x + link.wall.out.x, h.pos.z + link.wall.out.z]; way = Math.atan2(h.pos.x - x, h.pos.z - z); l = 0.62 }
      }
      const was = P.copy(h.pos).clone()
      h.since = (h.since ?? 9) + dt; h.dash -= dt; h.hurt -= dt
      if (can && input.jump && !inside && h.jumps < 2) { h.v.y = h.jumps ? 8.6 : 9.4; h.jumps++; h.floor = false; h.flip = h.jumps === 2 ? 1e-3 : 0; tone(h.jumps === 2 ? 'flip' : 'jump', 0.5); if (h.jumps === 2) splash(h.pos, 6, 2, 0.07) }
      if (can && input.dash && h.dash < -0.35) { h.dash = 0.24; if (l > 0.1) h.turn = way; splash(V.copy(h.pos).setY(h.pos.y + 0.8), 8, 2.5, 0.07); tone('dash', 0.6) }
      if (can && input.hit) hit()
      if (soar) {   // from one station to another
        const { way, turn } = soar, t = soar.t = min(way.long, soar.t + real), late = t > way.long - 0.5, to = late ? turn : way.yaw, k = 1 - Math.exp(-(late ? 10 : 8) * real)
        h.pos.fromArray(way.at(t)); for (const [o, key] of [[h, 'turn'], [view, 'yaw']]) o[key] += Math.atan2(sin(to - o[key]), cos(to - o[key])) * k
        view.pitch = ease(view.pitch, -0.2, 5, real); h.flip = (1 - way.slope(t)) * PI / -2 * 0.94
        if (t >= way.long) { soar = null; h.pos.y = 0; h.v.set(0, 0, 0); h.flip = h.jumps = h.fast = 0; h.floor = true; splash(h.pos, 30, 6); cry(V.copy(h.pos).setY(1.2), 2.6, 0); tone('land', 0.9); shake = 0.2 }
      } else if (!asleep && !leaving?.up && !duel) {
        low -= dt; const speed = h.hurt > 0 || low > 0 ? 0 : h.dash > 0 ? 24 : h.act ? 1.5 : l * (input.run && !auto ? 12.5 : 8.6) * (inside ? 0.55 : 1)
        h.fast = ease(h.fast, speed, h.dash > 0 ? 40 : h.floor ? 10 : 1.6, dt)
        if (l > 0.05 && h.dash <= 0 && h.hurt <= 0) h.turn += Math.atan2(sin(way - h.turn), cos(way - h.turn)) * (1 - Math.exp(-(h.act ? 5 : 13) * dt))
        h.pos.x -= sin(h.turn) * h.fast * dt; h.pos.z -= cos(h.turn) * h.fast * dt
        h.v.y -= (h.v.y > 0 ? 22 : 30) * dt; h.pos.y += h.v.y * dt
        if (h.pos.y <= 0) { if (!h.floor && h.v.y < -9) { splash(h.pos, 16, 3.5); shake = 0.12; if (h.v.y < -13) cry(V.copy(h.pos).setY(1.2), 2.6, 0); tone('land', 0.7); if (fresh) { low = 0.75; shake = 0.4; slow = 0.06; h.fast = 0; splash(h.pos, few ? 30 : 70, 9, 0.16) } fresh = false } h.pos.y = 0; h.v.y = 0; h.jumps = 0; h.floor = true; h.flip = 0 } else h.floor = false
        if (hold(h.pos, was)) cross()
      }
      if (h.act) { h.act.t += dt; if (!h.act.done && h.act.t > h.act.long * 0.3) { strike(h.act); if (close && !inside && wasGap < 2.8) punch = 1 } if (h.act.t > h.act.long) { h.act = null; if (h.next) { h.next = false; hit() } } }
      if (h.flip && !soar) { h.flip += dt * 13; if (h.flip > PI * 2) h.flip = 0 }
      const before = h.phase
      h.phase += h.fast * dt * 1.55
      if (h.floor && h.fast > 1 && floor(before / PI) !== floor(h.phase / PI)) tone('step', 0.4)
      if (duel) self.duel.update(real, input)
      else {
      const pose = soar ? soar.way.low(soar.t) ? 'duck' : 'soar' : leaving?.up ? 'float' : h.hurt > 0 ? 'hurt' : low > 0 ? 'duck' : h.act ? h.act.name : h.dash > 0 ? 'dash' : !h.floor ? h.v.y > 0 ? 'up' : 'down' : h.fast > 0.4 ? fighters.run(h.phase, min(1, h.fast / 8), smooth(h.fast, 9.2, 11.8)) : h.since < 3 ? 'guard' : null
      h.does = Math.max(0, ACTS.indexOf(pose))
      fighters.pose(h, pose, h.act ? 28 : leaving?.up ? 5 : 15, dt)
      h.now.flip = h.flip || 0
      if (!pose || pose === 'guard') h.now.hips[1] += sin(time * 2.4) * 0.0016
      }
      if (leaving) board(real)

      // they who train on the square
      fighters.begin(); crowd.begin(); gear.begin()
      const neck = asleep || leaving?.in ? null : fighters.draw(h); if (neck) gear.draw(h, robe)
      for (const f of duel ? [] : foes) {   // they leave the square to the two
        f.hurt -= dt; f.wait -= dt
        if (f.gone) { f.gone += dt; f.spin = (f.spin || 0) + dt * 9; if (f.gone > 4.5) { Object.assign(f, { gone: 0, hp: 3, angry: false, hurt: 0, spin: 0 }); f.pos.copy(f.home).setY(8); f.v.set(0, 0, 0); splash(V.copy(f.home).setY(8), 10, 2) } }
        V.copy(h.pos).sub(f.pos); const far = inside || asleep ? 99 : hypot(V.x, V.z), to = Math.atan2(-V.x, -V.z), chase = f.angry && !f.gone && f.hurt < 0 && far < 14 && far > 1.7 && hypot(h.pos.x, h.pos.z) < R
        if (far < 14 && !f.gone) f.turn += Math.atan2(sin(to - f.turn), cos(to - f.turn)) * min(1, dt * 7)
        if (chase) { f.v.x = -sin(f.turn) * 4.2; f.v.z = -cos(f.turn) * 4.2; f.phase = (f.phase || 0) + dt * 7 } else { const k = Math.exp(-(f.pos.y > 0.01 ? 0.4 : 6) * dt); f.v.x *= k; f.v.z *= k }
        f.v.y -= 24 * dt; f.pos.addScaledVector(f.v, dt); if (f.pos.y < 0) { f.pos.y = 0; f.v.y = 0 }
        const r = hypot(f.pos.x, f.pos.z); if (r > R - 0.6) { f.pos.x *= (R - 0.6) / r; f.pos.z *= (R - 0.6) / r }
        if (f.angry && !f.gone && far < 1.9 && f.wait < 0 && f.hurt < 0) { f.wait = 1.6 + random() * 1.4; f.act = 0.34 }
        if (f.act > 0) { f.act -= dt; if (f.act < 0.2 && !f.told) { f.told = true; if (far < 2.1 && h.dash < 0 && h.floor) { h.hurt = 0.3; h.fast = -5; h.act = null; shake = 0.1; tone('hit', 0.6); splash(V.copy(h.pos).setY(1.3), 5, 3) } } } else f.told = false
        if (f.gone > 1.1) continue
        fighters.pose(f, f.gone || f.hurt > 0 ? 'hurt' : f.act > 0 ? 'cross' : chase ? fighters.run(f.phase, 0.6) : 'guard', 14, dt)
        f.now.flip = f.gone ? -f.spin : 0
        crowd.draw(f)
      }
      fighters.end(); crowd.end()
      // and the visitors who are where we are
      mates.update(real, crew, camera, 2.2); others.begin()
      for (const m of mates.list.slice(0, many)) {
        const foe = self.duel?.foe === m.id, f = foe ? m.twin ??= { pos: m.pos.clone(), tone: m.tone, thick: m.thick, now: structuredClone(m.now) } : m
        m.phase += m.fast * real * 1.55
        if (foe) self.duel.foes(m, f, real); else { m.twin = null; others.pose(m, m.sore > 0 ? 'hurt' : DOES[m.act] || ACTS[m.act] || (m.fast > 0.4 ? others.run(m.phase, min(1, m.fast / 8), smooth(m.fast, 9.2, 11.8)) : null), DOES[m.act] ? 26 : 15, real); m.now.flip = ease(m.now.flip, m.act === 30 ? -1.5 : m.act === SOAR ? -1.45 * min(1, m.fast / 12) : 0, 12, real) }
        if (!m.scarf) { m.scarf = createScarf(m.look.mark); crew.add(m.scarf.mesh) }
        m.scarf.update(others.draw(f), real, time + m.id); gear.draw(f, m.look)
      }
      others.end(); gear.end()
      scarf.mesh.visible = !!neck
      if (neck) scarf.update(neck, dt, time)

      // ink and words
      drops.forEach((d, i) => { if (d.life > 0) { d.life -= dt; d.v.y -= 13 * dt; d.pos.addScaledVector(d.v, dt); if (d.pos.y < 0.03) { d.pos.y = 0.03; d.v.set(0, 0, 0) } } const k = d.life > 0 ? d.size * min(1, d.life * 3) : 0, flat = d.pos.y < 0.04; blobs.setMatrixAt(i, M.compose(d.pos, Q.identity(), S.set(flat ? k * 1.8 : k, flat ? 0.02 : k, flat ? k * 1.8 : k))) })
      blobs.instanceMatrix.needsUpdate = true
      for (const c of cries) { c.t += real; c.m.visible = c.t < 0.75; if (c.m.visible) { const k = c.t < 0.09 ? c.t / 0.09 * 1.35 : 1.35 - 0.35 * smooth(c.t, 0.09, 0.2); c.m.position.y += real * 0.5; c.m.scale.set(c.size * 2 * k, c.size * k * (1 - smooth(c.t, 0.6, 0.75)), 1); c.m.quaternion.copy(camera.quaternion).multiply(Q.setFromAxisAngle(V.set(0, 0, 1), c.roll)) } }

      // which wall we stand at, and what hangs on those we pass
      if (!inside) {
        close = null
        const at = hypot(h.pos.x, h.pos.z) > R - 2 && !leaving && !duel && !soar
        for (const w of walls) {
          const d = hypot(w.at.x - h.pos.x, w.at.z - h.pos.z); w.d = d
          w.m.visible = d < 110
          if (d < 46 && !w.on) { if ((seen += real) > 0.03) { dress(w); seen = 0 } } else if (d > 62 && w.on) strip(w)
          if (at && d < 5.2 && (!close || d < close.d)) close = w
        }
        pick.length = 0; if (at) for (const w of walls) if (w.d < 9 && w.on && w.p.anim) pick.push(w)
        pick.sort((a, b) => a.d - b.d); pick.length = min(pick.length, few ? 1 : 2)
        for (const w of walls) { const want = pick.includes(w); if (want && !w.stop && w.material.uniforms.uHas.value) w.stop = run(w.material, w.p.anim); else if (!want && w.stop && w.d > 11) { w.stop(); w.stop = null } }
        if (!camIn) { if (close && close !== link?.wall && V.copy(h.pos).sub(close.at).dot(close.out) < 4.4) open(close); else if (link && (link.wall.d > 13 || !link.wall.on)) open(null) }
      }
      film(real)

      // whatever of us is in the wall moves the grains there, and so does the lens
      if (link) {
        const u = link.wall.material.uniforms, g = grains.look, put = (v, p) => { v.copy(p); if (inside) v.applyMatrix4(link.step.back); return opening.worldToLocal(v) }; opening.updateMatrixWorld()
        g.uMap.value = u.uMap.value; g.uFit.value.copy(u.uFit.value); g.uHas.value = u.uHas.value
        h.rods.forEach(([a, b, r], i) => { const o = RODS[i]; put(o[0], a); put(o[1], b); o[2] = r + 0.012 })
        B.copy(camera.position); if (camIn) B.applyMatrix4(link.step.back); opening.worldToLocal(B); RODS[10][0].copy(B); RODS[10][1].copy(B); RODS[10][2] = 0.3
        const k = iced.uPic; k.value = max(0.3, min(1, k.value + (inside || camIn ? -real / 0.35 : real / 0.5))); u.uGlass.value = +(k.value < 1); iced.uMap.value = u.uMap.value; iced.uFit.value.copy(u.uFit.value); iced.uHas.value = u.uHas.value
        wasGap = put(A, V.copy(h.pos).setY(h.pos.y + 1)).z; grains.update(real, RODS); u.uGrain.value = iced.uGrain.value = grains.map; u.uStir.value = iced.uStir.value = +grains.stirred; g.uBack.value = +(B.z < 0)
      }
      blurs = ease(blurs, leaving ? 0 : h.dash > 0 || soar ? 1 : h.fast > 10.5 && h.floor ? 0.35 : 0, 10, real)
      look2.lines = using ? 0 : blurs; look2.flash = slow > 0.09 ? 0.7 : 0
    },
    dispose() { open(null); CLIP.value.set(0, 0, 0, 1); inside = null; walls.forEach(w => { if (w.on) strip(w) }); trash.forEach(o => { o.uniforms?.uMap?.value?.dispose?.(); o.dispose() }) },
  }
  /** The camera: behind us, and where the opening is, still on its other side. */
  function film(real) {
    const h = hero, c = cos(view.pitch); camera.up.set(0, 1, 0)
    if (using) {
      const f = 40 * PI / 360, d = max(SCREEN.h / 2 / Math.tan(f) / 0.84, SCREEN.w / 2 / Math.tan(f) / camera.aspect / 0.96)
      eye.lerp(V.set(0, SCREEN.y - 0.16, -ROOM.z + 0.18 + d), 1 - Math.exp(-7 * real)); look.lerp(V.set(0, SCREEN.y - 0.16, -ROOM.z), 1 - Math.exp(-7 * real)); camera.fov = ease(camera.fov, 40, 7, real); camera.position.copy(eye); camera.lookAt(look); camIn = true; return
    }
    if (leaving) return   // the ship has the camera
    if (self.duel?.on) { self.duel.film(eye, look, camera, real); camera.position.copy(eye).add(P.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(shake)); camera.lookAt(look); old.copy(camera.position); camIn = false; return }
    const high = (inside ? 2 : 1.65) + h.pos.y * (inside ? 0 : asleep || soar ? 1 : 0.75)
    look.x = ease(look.x, h.pos.x, 22, real); look.z = ease(look.z, h.pos.z, 22, real); look.y = ease(look.y, high, soar ? 20 : 9, real); view.up = ease(view.up, inside ? 0.7 : 0, 4, real)
    const far = inside ? 5 : view.far + (soar ? 3.2 : h.pos.y > 1 ? 0.8 : 0), dir = V.set(sin(view.yaw) * c, -sin(view.pitch), cos(view.yaw) * c).clone()
    let got = 0.8; for (let i = 1; i <= 14; i++) { const d = far * i / 14; if (d > 0.8 && !free(P.copy(look).addScaledVector(dir, d), look)) break; got = max(got, d) }
    // the same distance behind us all the way through the opening: free() lets it look through there and nowhere else
    view.now = ease(view.now, got, got < view.now ? 26 : 5, real)
    eye.copy(look).addScaledVector(dir, view.now); eye.y = max(0.3, eye.y)
    camera.position.copy(eye).add(P.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(shake)); camera.lookAt(look.x, look.y + view.up, look.z)
    camera.fov = ease(camera.fov, inside ? 54 : 62 + (h.dash > 0 || soar ? 14 : h.fast > 10 && h.floor ? 5 : 0), 5, real)
    if (release) { carry.take(release, V.set(0, 0, 0), camera, 0.9); release = null }
    carry.apply(camera, real)
    if (real > 0) vel.copy(camera.position).sub(old).divideScalar(real); old.copy(camera.position)
    // on which side is it?
    camIn = !!inside
    if (link) { V.copy(camera.position); if (!inside) V.applyMatrix4(link.step.m); const gap = V.z - ROOM.z; P2.set(0, 0, -1).applyQuaternion(camera.quaternion); if (!inside) P2.applyQuaternion(link.step.q); const there = gap < (P2.z < 0 ? 0.05 : -0.05) && (!!inside || abs(V.x) < ROOM.x && V.z > -ROOM.z); camera.near = abs(gap) < 0.7 ? 0.02 : 0.1; look2.near = 0.1 / camera.near; if (there !== !!inside) link.step[inside ? 'home' : 'pose'](camera, camera); camIn = there }
  }
  /** The ship: it comes, takes us up its beam, and is off over the town, so fast that the sky cracks. We fly after it, through the crack. */
  const GO = 4.35, path = (b, d, out) => out.copy(b.at).addScaledVector(b.f, d).addScaledVector(b.side, sin(d * 0.021) * 13 * smooth(d, 0, 60) * (1 - smooth(d, 120, 180))).setY(17 + 27 * smooth(d, -4, 85))
  function board(real) {
    const b = leaving, g = ship.group; b.t += real; const t = b.t
    if (!b.at) {
      b.at = hero.pos.clone().setY(0); b.eye = camera.position.clone(); b.look = look.clone(); b.q = camera.quaternion.clone(); hero.fast = 0; g.visible = true
      b.f = new THREE.Vector3(-sin(view.yaw), 0, -cos(view.yaw)); b.side = new THREE.Vector3(-b.f.z, 0, b.f.x); self.rift.way.copy(b.f); path(b, RIFT.far, self.rift.at); crack.position.copy(self.rift.at); crack.lookAt(P.copy(self.rift.at).sub(b.f)); riftU.uCrack.value = riftU.uOpen.value = 0
    }
    const k = 1 - (1 - min(1, t / 1.7)) ** 3, high = 17 + sin(time * 1.6) * 0.15 * (1 - smooth(t, 3, 4)), z = max(0, t - GO), wind = smooth(t, GO - 0.6, GO - 0.05), d = z ? 34 * z + 33 * z * z : 0
    if (!z) { g.position.set(b.at.x + sin(k * 4) * 34 * (1 - k), high + 60 * (1 - k), b.at.z - 46 * (1 - k)).addScaledVector(b.f, -3.4 * wind); g.rotation.set(0.35 * (1 - k), time * 0.5, sin(k * 5) * 0.4 * (1 - k)); b.turn = g.rotation.y; if (wind) g.quaternion.premultiply(Q.setFromAxisAngle(b.side, 0.3 * wind)) }
    else { path(b, d - 3.4 * (1 - smooth(z, 0, 0.25)), g.position); path(b, d + 5, A); path(b, d + 12, B); const bank = (B.sub(A).dot(b.side) - A.sub(g.position).dot(b.side)) * 0.16; g.quaternion.setFromAxisAngle(UP, b.turn + z * 5).premultiply(Q.setFromAxisAngle(b.side, 0.3 - 0.62 * smooth(z, 0, 0.5))).premultiply(Q.setFromAxisAngle(b.f, bank)) }
    ship.tick(time * (1 + 2 * wind))
    ship.beam.visible = t > 1.55 && !b.in; ship.beam.scale.set(1, max(0.01, (high - 0.02) * smooth(t, 1.55, 1.95)), 1)
    if (t > 1.6 && !b.on) { b.on = true; tone('beam', 0.8); tone.loop('hum', 0.4); shake = 0.15 }
    if (t > 2 && !b.in) {
      b.up = true; const r = t - 2; hero.v.set(0, 0, 0); hero.floor = false; hero.turn += real * 3.2 * r; hero.pos.x = ease(hero.pos.x, b.at.x, 6, real); hero.pos.z = ease(hero.pos.z, b.at.z, 6, real); hero.pos.y = 5.6 * r * r + 0.7 * r * smooth(r, 0, 0.6)
      if (random() < 0.4) splash(V.copy(hero.pos).setY(hero.pos.y + random()), 1, 1.2, 0.06)
      if (hero.pos.y > high - 1.2) { b.in = true; hero.pos.y = 16; tone('taken', 0.7); shake = 0.1 }
    }
    if (z && !b.off) { b.off = true; tone('zoom', 0.7); tone.loop('hum', 0.7); shake = 0.3; splash(V.copy(g.position), 40, 12, 0.3) }
    b.rush = z > 0.05; b.spin = b.turn + z * 5 - view.yaw
    // the sky gives way
    crack.visible = t > GO - 0.5; riftU.uCrack.value = 1 - (1 - smooth(t, GO - 0.45, GO + 0.75)) ** 2; riftU.uOpen.value = smooth(z, 0.62, 1.75); b.window = riftU.uOpen.value > 0.02
    if (crack.visible && !b.cracked) { b.cracked = true; tone('crack', 0.8) }
    if (b.window) {
      if (!b.broken) { b.broken = true; tone('shatter', 1); shake = 0.35; piece.forEach(s => { const a = random() * 6.283, r = random() ** 0.6 * 42; s.p.copy(self.rift.at).addScaledVector(b.side, cos(a) * r).addScaledVector(UP, sin(a) * r * 0.7); s.r = r; s.v.copy(b.f).multiplyScalar(-(24 + random() * 60)).addScaledVector(b.side, cos(a) * (8 + random() * 20)).addScaledVector(UP, sin(a) * (8 + random() * 16)); s.s.set(1.5 + random() * 5, 1.5 + random() * 4, 0.25) }) }
      shards.visible = true; piece.forEach((s, i) => { const on = riftU.uOpen.value * 48 > s.r; if (on) { s.p.addScaledVector(s.v, real); s.a += real * (1 + s.d * 5) } const dark = i % 3 === 0; Q.setFromEuler(E.set(s.a, s.a * 0.7 + s.d * 9, 0)); shards.setMatrixAt(i, M.compose(s.p, Q, on && !dark ? s.s : S.setScalar(0))); rocks.setMatrixAt(i, M.compose(s.p, Q, on && dark ? S.setScalar(s.s.y * 0.5) : S.setScalar(0))) }); shards.instanceMatrix.needsUpdate = rocks.instanceMatrix.needsUpdate = true; rocks.visible = true
    }
    roars.forEach((o, i) => { const k = t - GO - 0.1 - (i % 3) * 0.14, pop = k > 0 ? 1 + 0.5 * Math.exp(-k * 9) * cos(k * 22) : 0; o.visible = k > 0; if (k > 0) { o.position.copy(self.rift.at).addScaledVector(b.side, o.at[0]).addScaledVector(UP, o.at[1]).addScaledVector(b.f, -4); o.lookAt(P.copy(o.position).sub(b.f)); o.scale.setScalar(o.at[2] * pop * (1 + 0.04 * sin(time * 40 + i))) } })
    // the camera: low, to see it come and take us; then up behind it, and after it
    const back = A.copy(b.f).negate(), low = smooth(t, 0, 1.5), rise = smooth(t, 2.7, GO + 0.1)
    V.copy(b.at).addScaledVector(back, 6.4).addScaledVector(b.side, -1.9 - 1.5 * smooth(t, 1.6, 3.4)).setY(0.45); eye.lerpVectors(b.eye, V, low)
    path(b, d - 25 - 9 * smooth(z, 0, 0.5) + 14 * smooth(z, 0.8, 1.9), P); P.y += 5.2 - 2.4 * smooth(z, 0.7, 1.7); const over = eye.y + (P.y - eye.y) * (1 - (1 - rise) ** 1.8); eye.lerp(P, rise).setY(over); if (z) eye.copy(P)   // up first, then back: over the gates of the streets
    camera.position.copy(eye).add(P2.set(sin(time * 47), sin(time * 39), sin(time * 43)).multiplyScalar(0.02 * smooth(t, 1.6, 2.6) + shake + 0.12 * smooth(z, 0, 0.3)))
    P.copy(hero.pos).setY(hero.pos.y + 1.4 + 3.1 * smooth(t, 0.2, 1.4) * (1 - smooth(t, 2.2, 3.2))); V.copy(P).lerp(P2.copy(g.position).addScaledVector(b.f, 14 * rise), smooth(t, 2.8, 3.8)); if (z) { path(b, d + 14, V); V.lerp(self.rift.at, 0.45 * smooth(z, 0.3, 1.2)) }
    camera.up.set(0, 1, 0); camera.lookAt(V); if (t < 0.9) camera.quaternion.slerp(b.q, 1 - smooth(t, 0, 0.9))
    camera.fov = ease(camera.fov, 62 + 14 * smooth(t, 0.2, 1.4) - 8 * rise + 26 * smooth(z, 0, 0.5) - 18 * smooth(z, 1.2, 2), 6, real); b.gone = V.copy(self.rift.at).sub(camera.position).dot(b.f) < 0.3
    if (real > 0) vel.copy(camera.position).sub(old).divideScalar(real); old.copy(camera.position); camIn = false
  }
  return self
}
