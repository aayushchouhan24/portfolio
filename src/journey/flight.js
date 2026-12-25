// The way through the gate: a purple slide that winds down in a spiral, a hall with a tesseract, a tunnel of real blocks. At its end hangs the white world. We fly it ourselves.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PLASMA } from '../game/plasma.js'
import { ART, picture } from '../game/tiles.js'
import { createHero } from './hero.js'
import { NOISE, createCarry, createLook, ease, glass, smooth } from './stage.js'

// ---- the way itself, as a table: where it is and how it turns, every so far
const LONG = 350, FROM = -14, TO = LONG + 60, N = 1024, HALL = [152, 252], CUBE = 206, BLOCKS = 246, MOUTH = 6.6
const table = new Float32Array(N * 3 * 4)
{
  const STEPS = 16, d = (TO - FROM) / (N - 1) / STEPS, p = new THREE.Vector3(0, 0, -FROM), t = new THREE.Vector3(0, 0, -1), was = t.clone(), n = new THREE.Vector3(0, 1, 0), b = new THREE.Vector3()
  let yaw = 0
  for (let i = 0; i < N; i++) {
    b.crossVectors(t, n).normalize(); n.crossVectors(b, t).normalize()
    for (const [row, v] of [p, n, b].entries()) table.set([v.x, v.y, v.z, 0], (row * N + i) * 4)
    for (let k = 0; k < STEPS; k++) {
      const s = FROM + (i * STEPS + k) * d, wind = smooth(s, 12, 34) * (1 - smooth(s, 132, 156)), snake = smooth(s, 250, 280) * (1 - smooth(s, LONG - 62, LONG - 38))
      yaw -= (wind / 22 + snake * Math.sin((s - 250) * 0.045) / 24) * d
      const pitch = -0.24 * wind - snake * 0.34 * Math.sin((s - 250) * 0.062)
      t.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
      p.addScaledVector(t, d); was.copy(t)
    }
  }
}
const PLACE = /* glsl */ `
  uniform highp sampler2D uWay;
  void way(float s, out vec3 p, out vec3 n, out vec3 b) {
    float x = clamp((s - ${FROM.toFixed(1)}) / ${(TO - FROM).toFixed(1)}, 0.0, 1.0) * ${N - 1}.0; int i = int(x); float k = fract(x); int j = min(i + 1, ${N - 1});
    p = mix(texelFetch(uWay, ivec2(i, 0), 0).xyz, texelFetch(uWay, ivec2(j, 0), 0).xyz, k); n = mix(texelFetch(uWay, ivec2(i, 1), 0).xyz, texelFetch(uWay, ivec2(j, 1), 0).xyz, k); b = mix(texelFetch(uWay, ivec2(i, 2), 0).xyz, texelFetch(uWay, ivec2(j, 2), 0).xyz, k);
  }`
const read = (row, s, out) => { const x = Math.max(0, Math.min(N - 1.001, (s - FROM) / (TO - FROM) * (N - 1))), i = Math.floor(x), k = x - i, a = (row * N + i) * 4; return out.set(table[a] + (table[a + 4] - table[a]) * k, table[a + 1] + (table[a + 5] - table[a + 1]) * k, table[a + 2] + (table[a + 6] - table[a + 2]) * k) }
const wideAt = s => 3.5 + 1.7 * smooth(s, 2, 26) + 12 * smooth(s, HALL[0] - 12, HALL[0] + 34) - (17.2 - MOUTH) * smooth(s, LONG - 46, LONG - 2)

const CAM = [   // how far we are, then the camera behind us: [right, up, behind], what it looks at, lens, roll. At first we are in our own head, and leave it over the crown
  [0, [0.5, 0.5, 0.6], [0, 0, -10], 74, 0], [30, [0.75, 0.55, 0.9], [0, 0, -9], 80, 0], [70, [1.15, 0.8, 2.7], [0, 0, -9], 82, 0.06], [105, [1.5, 0.7, 3.4], [0, 0, -7], 76, 0.05], [150, [-1.0, 1.5, 4.6], [0, 0, -10], 80, -0.1],
  [186, [-3.0, -0.4, 2.6], [0, 0, -5], 70, 0.14], [216, [2.0, 1.7, 4.6], [0, 0, -12], 80, -0.12], [262, [0, 1.3, 4.3], [0, 0, -12], 88, 0], [290, [0, 1, 4.7], [0, 0, -14], 96, 0], [318, [0, 1.1, 4.8], [0, 0, -14], 90, 0], [LONG, [0, 1.2, 5], [0, -0.2, -12], 76, 0], [TO, [0, 1.2, 5], [0, -0.2, -12], 70, 0],
]
const RUSH = [[0, 7], [8, 15], [30, 24], [62, 30], [92, 27], [128, 31], [150, 40], [190, 32], [222, 34], [262, 52], [LONG - 52, 50], [LONG - 8, 27], [TO, 25]], CHANGE = [88, 134]
const along = (list, s) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] <= s) i++; return [i, Math.max(0, Math.min(1, (s - list[i][0]) / (list[i + 1][0] - list[i][0])))] }
const curve = (a, b, c, d, k) => { const m = (c - a) / 2, n = (d - b) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * c + (k3 - k2) * n }

/** pause: made a little in each frame, for the film is running. */
export async function createFlight(renderer, few, stage, pause) {
  const way = new THREE.DataTexture(table, N, 3, THREE.RGBAFormat, THREE.FloatType); way.needsUpdate = true
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, 0.04, 400), u = { uWay: { value: way }, uT: { value: 0 }, uAt: { value: 0 }, uFade: { value: 0 }, uLamp: { value: new THREE.Vector3() }, uUs: { value: new THREE.Vector3() }, uFast: { value: 0 }, uMorph: { value: 0 } }, trash = [way]
  const keep = o => (trash.push(o), o), ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment()
  await stage.ready(room, camera); await pause()
  const env = keep(pm.fromScene(room, 0.03)).texture
  pm.dispose(); room.dispose()
  scene.environment = env; scene.environmentIntensity = 0.4

  await pause()
  // the slide: a wall of glossy purple that is wound like a screw and runs
  const RINGS = 420, SIDES = few ? 40 : 72, pos = [], nor = [], data = [], tan = [], ix = [], P = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3()
  for (let i = 0; i <= RINGS; i++) {
    const s = -2 + (LONG + 2) * i / RINGS, r = wideAt(s); read(0, s, P); read(1, s, Nn); read(2, s, B); T.crossVectors(Nn, B)
    for (let j = 0; j <= SIDES; j++) { const a = j / SIDES * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); nor.push(-(B.x * x + Nn.x * y), -(B.y * x + Nn.y * y), -(B.z * x + Nn.z * y)); pos.push(P.x + (B.x * x + Nn.x * y) * r, P.y + (B.y * x + Nn.y * y) * r, P.z + (B.z * x + Nn.z * y) * r); tan.push(T.x, T.y, T.z); data.push(s, a, r) }
    if (i < RINGS) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; ix.push(a, b, a + 1, b, b + 1, a + 1) }
  }
  const slide = keep(new THREE.BufferGeometry()); slide.setIndex(ix)
  for (const [k, a] of [['position', pos], ['normal', nor], ['aTan', tan], ['aS', data]]) slide.setAttribute(k, new THREE.Float32BufferAttribute(a, 3))
  const tube = new THREE.Mesh(slide, keep(new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aTan, aS; varying vec3 vP, vN, vT, vS; void main() { vP = position; vN = normal; vT = aTan; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec3 vP, vN, vT, vS; uniform float uT, uAt; uniform vec3 uLamp, uUs; ${PLASMA}
      const float WIND = 0.19;
      vec3 at(float s, float a) { float w = a + s * WIND - uT * 0.25; return vec3(cos(w), sin(w), s * 0.05 - uT * 0.62); }
      void main() {
        float s = vS.x, a = vS.y, r = vS.z, d = distance(vP, cameraPosition);
        vec3 v = (cameraPosition - vP) / d, side = cross(vN, vT);
        // two sheets of it, one behind the other: that they slip past each other is what makes the wall deep
        float lean = max(0.22, dot(v, vN)), ds = -dot(v, vT) / lean, da = -dot(v, side) / lean / r, h = 0.42 * r;
        vec3 c = plasma(at(s, a), smoothstep(70.0, 25.0, d)) + plasma(at(s + ds * h, a + da * h) * vec3(1.35, 1.35, 1.2) + 21.0, 0.0) * 0.45;
        // small stars
        vec3 cell = vec3((a + s * WIND) * 9.0, s * 1.1 - uT * 2.0, 1.0); vec2 f = fract(cell.xy) - 0.5; float star = phash(vec3(floor(cell.xy), 7.0));
        c += vec3(1.9, 1.0, 2.3) * step(0.86, star) * smoothstep(0.14, 0.0, length(f + (vec2(phash(vec3(floor(cell.xy), 2.0)), phash(vec3(floor(cell.xy), 5.0))) - 0.5) * 0.5)) * smoothstep(60.0, 20.0, d);
        c *= 0.78 + 0.5 / (1.0 + pow(distance(vP, uUs), 2.0) * 0.03);
        // the far end glows
        float end = smoothstep(${LONG - 62}.0, ${LONG - 4}.0, s), dim = 1.0 - exp(-pow(max(0.0, d - 12.0) * 0.0155, 1.9));
        c = mix(c, mix(vec3(0.4, 0.09, 0.98) + c * 0.7, vec3(1.5, 1.4, 1.7), end), dim);
        c = mix(c, vec3(1.5, 1.45, 1.65), end * end * 0.92);
        gl_FragColor = vec4(c, 1.0);
      }`,
  })))
  tube.frustumCulled = false

  await pause()
  // sparks and threads of light that the stream carries
  const M = few ? 160 : 380, thread = keep(new THREE.InstancedBufferGeometry()), strip = keep(new THREE.PlaneGeometry(1, 1, 1, 10).rotateX(-Math.PI / 2))
  thread.index = strip.index; thread.attributes.position = strip.attributes.position
  thread.setAttribute('aRnd', new THREE.InstancedBufferAttribute(Float32Array.from({ length: M * 4 }, Math.random), 4)); thread.instanceCount = M
  const threads = new THREE.Mesh(thread, keep(new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, ...ADD,
    vertexShader: /* glsl */ `
      attribute vec4 aRnd; varying float vK, vS; varying vec4 vC; uniform float uT, uAt; ${PLACE}
      void main() {
        bool dust = false; float l = dust ? 0.12 + aRnd.w * 0.5 : mix(2.0, 9.0, aRnd.y), s = uAt - 10.0 + mod(aRnd.x * 110.0 - uAt + uT * (3.0 + 9.0 * aRnd.w), 110.0) + position.z * l;
        float hall = smoothstep(${HALL[0]}.0, ${HALL[0] + 40}.0, s), r = (1.0 + pow(aRnd.z, 0.6) * 3.3) * (1.0 + 2.2 * hall), a = aRnd.w * 6.283 - s * 0.17 + uT * 0.3;
        vec3 p, n, b; way(s, p, n, b);
        vec3 o = b * cos(a) + n * sin(a), t = n * cos(a) - b * sin(a);
        float w = dust ? 0.02 + 0.03 * aRnd.x : 0.014 + 0.02 * aRnd.x;
        vK = position.z + 0.5; vS = position.x * 2.0;
        vC = vec4(aRnd.x > 0.75 ? vec3(2.4, 2.0, 3.0) : mix(vec3(0.7, 0.3, 2.6), vec3(2.2, 0.35, 2.0), aRnd.w), 0.2) * vec4(vec3(1.0), 1.0 - smoothstep(${LONG - 60}.0, ${LONG - 20}.0, s));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + o * r + t * position.x * w * (1.0 + 2.0 * hall), 1.0);
      }`,
    fragmentShader: 'varying float vK, vS; varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, max(0.0, sin(vK * 3.1416)) * max(0.0, 1.0 - abs(vS)) * vC.a); }',
  })))
  threads.frustumCulled = false
  // square sparks: cubes that tumble in the stream; and those that close on us while we change
  const CUBES = few ? 260 : 620, SHELL = 110, cube = keep(new THREE.InstancedBufferGeometry().copy(keep(new THREE.BoxGeometry(1, 1, 1)))); cube.instanceCount = CUBES + SHELL
  cube.setAttribute('aRnd', new THREE.InstancedBufferAttribute(Float32Array.from({ length: (CUBES + SHELL) * 4 }, Math.random), 4))
  const cubes = new THREE.Mesh(cube, keep(new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: /* glsl */ `
      attribute vec4 aRnd; varying vec3 vC; uniform float uT, uAt, uFast, uMorph; uniform vec3 uUs; ${PLACE}
      void main() {
        bool shell = gl_InstanceID >= ${CUBES}; float s = uAt - 8.0 + mod(aRnd.x * 100.0 - uAt + uT * (2.0 + 5.0 * aRnd.w), 100.0), hall = smoothstep(${HALL[0]}.0, ${HALL[0] + 40}.0, s), turn = uT * (0.6 + 1.6 * aRnd.w) + aRnd.y * 6.283;
        float r = (1.5 + pow(aRnd.z, 0.7) * 2.9) * (1.0 + 2.0 * hall), a = aRnd.y * 6.283 - s * 0.19 + uT * 0.25, size = (0.028 + 0.1 * pow(aRnd.w, 4.0)) * (1.0 + 1.2 * hall);
        vec3 p, n, b, q = position; way(shell ? uAt : s, p, n, b); vec3 t = cross(b, n);
        q.xy = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q.xy; q.yz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q.yz;
        vec3 at = p + (b * cos(a) + n * sin(a)) * r; float k = clamp(uMorph * 1.7 - aRnd.x * 0.7, 0.0, 1.0);
        if (shell) { size = (0.05 + 0.09 * aRnd.w) * smoothstep(0.0, 0.15, k) * smoothstep(1.0, 0.86, k); a = aRnd.y * 6.283 + k * 7.0; r = mix(3.4, 0.32, k * k * (3.0 - 2.0 * k)); at = uUs + (b * cos(a) + n * sin(a)) * r + t * (aRnd.z - 0.5) * mix(5.0, 1.8, k); }
        vC = (aRnd.z > 0.8 ? vec3(1.7, 1.3, 1.9) : vec3(1.35, 0.48, 1.75)) * (0.7 + 0.4 * abs(normal.y) + 0.2 * abs(normal.x)) * (shell ? 1.25 : 1.0 - smoothstep(${LONG - 70}.0, ${LONG - 30}.0, s) * 0.2);
        gl_Position = projectionMatrix * viewMatrix * vec4(at + (b * q.x + n * q.y + t * q.z * (1.0 + (shell ? 0.0 : uFast * 1.8))) * size, 1.0);
      }`,
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }',
  })))
  cubes.frustumCulled = false

  await pause()
  // the tesseract: 32 edges and 24 faces that turn in four dimensions. We fly through its heart
  const corners = Array.from({ length: 16 }, (_, i) => [i & 1, i >> 1 & 1, i >> 2 & 1, i >> 3 & 1].map(b => b * 2 - 1)), edges = corners.flatMap((_, i) => [1, 2, 4, 8].flatMap(b => i & b ? [] : [[i, i | b]])), faces = corners.flatMap((_, i) => [[1, 2], [1, 4], [1, 8], [2, 4], [2, 8], [4, 8]].flatMap(([a, b]) => i & (a | b) ? [] : [[i, i | a, i | a | b, i | b]]))
  const wires = keep(new THREE.InstancedMesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.75, 2.4) })), edges.length + 16)), panes = new THREE.Mesh(keep(new THREE.BufferGeometry()), keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...ADD, vertexShader: 'attribute vec2 aAt; varying vec2 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vAt; void main() { vec2 e = abs(vAt - 0.5) * 2.0; float k = max(e.x, e.y); gl_FragColor = vec4(mix(vec3(0.25, 0.1, 0.9), vec3(1.2, 0.5, 2.4), pow(k, 5.0)), 0.09 + 0.4 * pow(k, 9.0)); }' })))
  const sheet = new Float32Array(faces.length * 12); panes.geometry.setAttribute('position', new THREE.BufferAttribute(sheet, 3)); panes.geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(faces.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]), 2)); panes.geometry.setIndex(faces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k)))
  wires.frustumCulled = panes.frustumCulled = false
  const X4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), heart = read(0, CUBE, new THREE.Vector3()), hn = read(1, CUBE, new THREE.Vector3()), hb = read(2, CUBE, new THREE.Vector3()), ht = new THREE.Vector3().crossVectors(hn, hb)
  function turnWires(t, us) {
    wires.visible = panes.visible = us > 100 && us < 280
    if (!wires.visible) return
    const p = t * 0.55, q = t * 0.34, pts = corners.map(([x, y, z, w]) => {
      const x2 = x * Math.cos(p) - w * Math.sin(p), w1 = x * Math.sin(p) + w * Math.cos(p), z2 = z * Math.cos(q) - w1 * Math.sin(q), w2 = z * Math.sin(q) + w1 * Math.cos(q), y2 = y * Math.cos(q * 0.7) - x2 * Math.sin(q * 0.7), x3 = y * Math.sin(q * 0.7) + x2 * Math.cos(q * 0.7), k = 6.4 * 2.6 / (3.2 - w2)
      return new THREE.Vector3().copy(heart).addScaledVector(hb, x3 * k).addScaledVector(hn, y2 * k).addScaledVector(ht, z2 * k)
    })
    edges.forEach(([a, b], i) => { D.copy(pts[b]).sub(pts[a]); const l = D.length(); wires.setMatrixAt(i, X4.compose(A.copy(pts[a]).add(pts[b]).multiplyScalar(0.5), Q.setFromUnitVectors(Z, D.divideScalar(l)), S.set(0.13, 0.13, l))) })
    pts.forEach((v, i) => wires.setMatrixAt(edges.length + i, X4.compose(v, Q.identity(), S.setScalar(0.42))))
    faces.forEach((f, i) => f.forEach((c, j) => pts[c].toArray(sheet, (i * 4 + j) * 3)))
    wires.instanceMatrix.needsUpdate = panes.geometry.attributes.position.needsUpdate = true
  }

  await pause()
  // the tunnel of blocks
  const COLS = 8, ROWS = few ? 34 : 60, STEP = 1.96, count = COLS * ROWS * 4, block = keep(new THREE.InstancedBufferGeometry().copy(keep(few ? new THREE.BoxGeometry(1, 1, 1) : new RoundedBoxGeometry(1, 1, 1, 1, 0.035)))), spot = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) spot.set([i % COLS, Math.floor(i / COLS) % ROWS, Math.floor(i / COLS / ROWS)], i * 3)
  block.setAttribute('aSpot', new THREE.InstancedBufferAttribute(spot, 3)); block.instanceCount = count
  const TILES = ['obsidian', 'deepslate', 'purple', 'obsidian', 'cobbledDeep', 'lilac', 'diamond', 'neonpink'], tiles = Object.assign(document.createElement('canvas'), { width: 1024, height: 128 }), tg = tiles.getContext('2d')
  tg.imageSmoothingEnabled = false; TILES.forEach((t, i) => tg.drawImage(picture(ART[t]), i * 128, 0, 128, 128))
  const skin = keep(new THREE.CanvasTexture(tiles)); skin.colorSpace = THREE.SRGBColorSpace; skin.magFilter = THREE.NearestFilter; skin.anisotropy = 8
  const stone = keep(new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.25 }))
  stone.onBeforeCompile = o => {
    Object.assign(o.uniforms, u, { uSkin: { value: skin } })
    o.vertexShader = `attribute vec3 aSpot; uniform float uT, uAt; varying vec4 vRnd; varying vec3 vIn; varying vec2 vPic; varying float vDay; ${PLACE} ${NOISE}
      ${o.vertexShader}`
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        float row = floor(uAt / ${STEP}) - 4.0 + aSpot.y, s = row * ${STEP};
        vRnd = vec4(hash(vec3(aSpot.x, row, aSpot.z)), hash(vec3(row, aSpot.z, aSpot.x + 9.0)), hash(vec3(aSpot.z, aSpot.x, row + 5.0)), 0.0);
        vec3 wp, wn, wb; way(s, wp, wn, wb); vec3 wt = cross(wb, wn);
        float band = floor(row / 5.0), t = uT * 0.4 + sin(band * 2.4) * 0.8, quarter = (floor(t) + smoothstep(0.5, 0.95, fract(t))) * 1.5708 * (mod(band, 2.0) < 1.0 ? 1.0 : -1.0);
        float turn = aSpot.z * 1.5708 + quarter + row * 0.016, cs = cos(turn), sn = sin(turn);
        vec3 ex = wb * cs + wn * sn, ey = wn * cs - wb * sn, ez = wt;
        vec3 objectNormal = ex * normal.x + ey * normal.y + ez * normal.z;`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vIn = position; vPic = uv; vDay = smoothstep(${LONG - 100}.0, ${LONG - 24}.0, s);
        float wave = 0.5 + 0.5 * sin(s * 0.16 + uT * 1.7 + aSpot.x * 0.8 + aSpot.z), open = smoothstep(${BLOCKS}.0, ${BLOCKS + 30}.0, s), tall = 0.9 + 3.4 * vRnd.x * vRnd.x * wave + wave;
        float away = 7.9 + (1.0 - open) * (3.0 + 16.0 * vRnd.y) + vDay * vDay * 5.0 * vRnd.y; bool gone = s < ${BLOCKS}.0 || s > ${LONG - 7}.0 || (1.0 - open) > 0.35 + vRnd.z * 0.65;
        vec3 q = position * vec3(1.9, tall, 1.9) + vec3((aSpot.x - ${(COLS - 1) / 2}) * 1.96, -away - 1.0 + tall * 0.5, 0.0);
        vec3 transformed = gone ? vec3(0.0) : wp + ex * q.x + ey * q.y + ez * q.z;`)
    o.fragmentShader = `uniform sampler2D uSkin; uniform float uT; varying vec4 vRnd; varying vec3 vIn; varying vec2 vPic; varying float vDay;\n${o.fragmentShader}`
      .replace('#include <color_fragment>', /* glsl */ `
        float kind = floor(vRnd.y * 7.99); vec4 pic = textureGrad(uSkin, vec2((kind + 0.004 + clamp(vPic.x, 0.0, 1.0) * 0.992) / 8.0, vPic.y), dFdx(vPic) * vec2(0.125, 1.0), dFdy(vPic) * vec2(0.125, 1.0));
        float turned = smoothstep(vRnd.z * 0.6, vRnd.z * 0.6 + 0.35, vDay);
        float light = dot(pic.rgb, vec3(0.4)); diffuseColor.rgb = mix(mix(pic.rgb, vec3(0.2, 0.05, 0.62) * (0.5 + 2.4 * light), 0.8) * (0.55 + 0.9 * vRnd.x), vec3(0.92, 0.91, 0.95), turned);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.1 + 0.4 * light, 0.5, turned);')
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        float pulse = 0.5 + 0.5 * sin(uT * 2.4 + vRnd.x * 40.0);
        totalEmissiveRadiance += ((vRnd.z > 0.9 ? vec3(1.2, 0.6, 1.6) * (0.3 + pulse) : vRnd.z > 0.72 ? vec3(0.22, 0.03, 0.75) * (0.4 + pulse) : vec3(0.02, 0.004, 0.08)) * (0.5 + light)) * (1.0 - turned);`)
  }
  const blocks = new THREE.Mesh(block, stone); blocks.frustumCulled = false

  await pause()
  // the end of it: a round opening on the white world
  const end = read(0, LONG, new THREE.Vector3()), endUp = read(1, LONG, new THREE.Vector3()), endWay = new THREE.Vector3().crossVectors(endUp, read(2, LONG, B)).normalize()
  const pane = new THREE.Mesh(keep(new THREE.CircleGeometry(MOUTH + 0.7, 64)), keep(glass(stage, { uniforms: { uFade: u.uFade }, head: 'uniform float uFade;', fragment: 'c = mix(vec3(1.0), c, uFade);' })))
  pane.position.copy(end); pane.quaternion.setFromRotationMatrix(X4.makeBasis(read(2, LONG, B), endUp, D.copy(endWay).negate()))

  await pause()
  const hero = createHero()
  scene.fog = new THREE.FogExp2('#6d2fd8', 0.012)
  const sun = new THREE.PointLight('#d9b8ff', 170, 120, 1.5), key = new THREE.PointLight('#b48cff', 13, 26, 1.7), fill = new THREE.HemisphereLight('#d9ccff', '#4a1fa0', 0.75)
  scene.add(tube, threads, cubes, wires, panes, blocks, pane, hero.group, sun, key, fill)

  const look = createLook({ light: 0.92, clear: new THREE.Color('#0c0226') }), carry = createCarry(), steer = { x: 0, y: 0, vx: 0, vy: 0 }, eye = new THREE.Vector3(), aim = new THREE.Vector3(), basis = new THREE.Matrix4(), night = new THREE.Color('#5a22d6'), day = new THREE.Color('#ffffff'), old = new THREE.Vector3(), vel = new THREE.Vector3()
  let s = 0, t = 0, moving = false, led = false, brought = 0,   // brought: how fast we came in
     fast = 0, seen = 0, roll = 0, tilt = 0
  const lit = new THREE.Color(1, 1, 1), WHITE = new THREE.Color(1, 1, 1), face = new THREE.Vector3(), over = new THREE.Vector3(), top = new THREE.Vector3(), mid = new THREE.Vector3(), there = new THREE.Vector3()
  const at = (x, y, behind, out) => { read(0, s - behind, out); return out.addScaledVector(read(2, s - behind, B), x).addScaledVector(read(1, s - behind, Nn), y) }
  const self = {
    scene, camera, look, hero, vel, LONG,
    end: { at: end, way: endWay, up: endUp },
    get s() { return s }, set s(v) { s = v }, get camAt() { return seen }, get speed() { return fast },
    /** What one sees through the gate before going in; the camera is placed by who calls. */
    wait(dt) { t += dt; turnWires(t, 0); u.uT.value = t; u.uAt.value = 0; read(0, 24, u.uLamp.value); u.uUs.value.set(0, 0, -200); u.uFast.value = u.uMorph.value = 0; hero.group.visible = false; blocks.visible = false; sun.position.copy(u.uLamp.value); look.blur = 0; look.shift = 0; look.bloom = 0.42 },
    /** from: the pose we come in with, v: our speed. */
    enter(from, v, us) { if (!led) self.lead(from.position, Math.min(8, v.length()), false, us); self.update(0, { x: 0, y: 0, dx: 0, dy: 0 }); carry.take(from, v, camera, 1.5) },
    /** We fly, and are not seen from inside: at: where our head came in. */
    lead(at, speed, behind = true, us) { if (us) { hero.suit(speed > 8.5 ? us.open : us.shut); lit.setRGB(...us.light); const w = us.step; hero.pose({ legL: [w, 0, 0, 0, 0], legR: [-w, 0, 0, 0, 0], armL: [-0.7 * w, 0, 0, 0], armR: [0.7 * w, 0, 0, 0] }, Infinity, 0) } s = 0; fast = brought = Math.max(3.6, speed); roll = tilt = 0; moving = true; led = behind; Object.assign(steer, { x: at.x, y: at.y, vx: 0, vy: 0 }) },
    reset() { moving = led = false; s = 0; hero.group.visible = false },
    get led() { return led },
    /** input: { x, y, run, dx, dy }: we steer, and push. */
    update(dt, input) {
      t += dt
      const [i, k0] = along(RUSH, s), want = Math.max(brought * (1 - smooth(s, 30, 110)), RUSH[i][1] + (RUSH[i + 1][1] - RUSH[i][1]) * k0) * (input.run && s < LONG - 60 ? 1.45 : 1)   // whoever flew in flies on as fast
      fast = ease(fast, want, 3, dt); if (moving) s = Math.min(TO - 8, s + fast * dt)
      // steering: right is right on the screen, however the way winds. We stay where we steer; the stream only holds us off the wall
      const free = smooth(s, 0, 5) * (1 - smooth(s, LONG - 40, LONG - 8)), open = smooth(s, HALL[0], HALL[0] + 30) * (1 - smooth(s, LONG - 90, LONG - 45)), room = 2.9 + 2.2 * open, most = 8.5 + 4 * open, c = Math.cos(tilt), n = Math.sin(tilt), ix = input.x * c + input.y * n, iy = input.x * n - input.y * c
      steer.vx = ease(steer.vx, ix * most * free, input.x || input.y ? 7 : 3.2, dt) + (input.dx * c + input.dy * n) * 15 * free; steer.vy = ease(steer.vy, iy * most * free, input.x || input.y ? 7 : 3.2, dt) + (input.dx * n - input.dy * c) * 15 * free
      const quick = Math.hypot(steer.vx, steer.vy); if (quick > 15) { steer.vx *= 15 / quick; steer.vy *= 15 / quick }
      steer.x = (steer.x + steer.vx * dt) * Math.exp(-dt * 9 * smooth(s, LONG - 40, LONG - 8)); steer.y = (steer.y + steer.vy * dt) * Math.exp(-dt * 9 * smooth(s, LONG - 40, LONG - 8))
      const off = Math.hypot(steer.x, steer.y); if (off > room) { const nx = steer.x / off, ny = steer.y / off, out = steer.vx * nx + steer.vy * ny, back = room + (off - room) * Math.exp(-14 * dt); steer.x = nx * back; steer.y = ny * back; if (out > 0) { steer.vx -= nx * out; steer.vy -= ny * out } }
      if (input.jump && !roll && s > 40) roll = 1e-3; if (roll && (roll += dt * 1.5) > 1) roll = 0   // Space: a barrel roll

      u.uT.value = t; u.uAt.value = s
      read(0, Math.min(LONG + 6, s + 26), u.uLamp.value); turnWires(t, s); blocks.visible = s > BLOCKS - 90
      const bright = smooth(s, LONG - 100, LONG - 14)
      scene.fog.color.copy(night).lerp(day, bright); scene.fog.density = 0.012 + 0.006 * bright; scene.environmentIntensity = 0.4 + 0.7 * bright; look.clear.set('#0c0226').lerp(day, bright)
      u.uFast.value = smooth(fast, 14, 56); const change = Math.max(0, Math.min(1, (s - CHANGE[0]) / (CHANGE[1] - CHANGE[0]))); u.uMorph.value = hero.u.uReal.value = change

      // us
      at(steer.x, steer.y, 0, hero.group.position); read(1, s, Nn); read(2, s, B); T.crossVectors(Nn, B); top.copy(Nn); mid.copy(hero.group.position)
      hero.group.quaternion.setFromRotationMatrix(basis.makeBasis(B, Nn, D.copy(T).negate())); const flew = brought > 8.5, lying = flew ? 1 : smooth(s, 3, 18); hero.group.position.addScaledVector(Nn, -1.62 + 0.72 * lying); hero.u.uFlat.value.copy(lit).lerp(WHITE, smooth(s, 0, 26))
      const f = Math.sin(t * 6.3) * 0.07, slow = Math.sin(t * 2.1) * 0.06, bank = steer.vx * 0.075, dive = smooth(s, 222, 270), reach = flew ? 1 : smooth(s, 0, 7), spin = smooth(roll, 0, 1) * 6.283, wonder = smooth(s, CHANGE[0] - 6, CHANGE[0] + 6) * (1 - smooth(s, CHANGE[1] - 4, CHANGE[1] + 14))
      hero.body.rotation.set((-1.42 + 0.95 * wonder) * lying + steer.vy * 0.05, -steer.vx * 0.025 + wonder * 0.55 * Math.sin((s - CHANGE[0]) * 0.07), -bank * lying - spin - smooth(s, 268, 300) * 6.283, 'ZXY')
      hero.pose({
        armL: [(0.5 + 0.75 * reach) * (1 - lying) + 2.5 * lying - f - wonder * 1.35, 0.14 + 0.3 * lying * (1 - smooth(s, 60, 90)) + wonder * 0.75, 0, 0.4 - 0.2 * lying + slow + wonder * 0.5], armR: [(0.6 + 0.9 * reach) * (1 - lying) + 2.6 * lying + f - dive * 2.8 - wonder * 1.2, 0.14 + 0.26 * lying * (1 - smooth(s, 60, 90)) + dive * 0.08 + wonder * 0.75, 0, 0.35 - 0.2 * lying - slow + wonder * 0.6],
        legL: [-0.12 * lying + f * 1.6 + wonder * 0.35, 0.06 + wonder * 0.12, 0, 0.18 - f + wonder * 0.5, -0.9 * lying], legR: [0.06 - f * 1.6 - wonder * 0.2, 0.08 + wonder * 0.12, 0, 0.42 * lying + f + wonder * 0.4, -0.9 * lying], head: [(-0.75 + wonder * 0.4) * lying - steer.vy * 0.04, -steer.vx * 0.05, 0], spine: [-0.16 * lying + f * 0.4 - wonder * 0.2, 0, bank * 0.4] }, flew ? 5 : 7, dt)
      const pull = 0.55 * smooth(s, 176, 204) * (1 - smooth(s, 214, 240)) + 0.5 * smooth(s, 272, 292) * (1 - smooth(s, 304, 326))
      hero.u.uT.value = t; hero.u.uPull.value = pull; hero.u.uWay.value.copy(T).negate(); hero.u.uFrom.value.copy(hero.group.position).addScaledVector(Nn, 0.9).addScaledVector(T, 0.6)
      hero.u.uRim.value.setRGB(0.8, 0.35, 1.6).multiplyScalar(1 - bright)
      key.position.copy(hero.group.position).addScaledVector(Nn, 3.2).addScaledVector(T, -2.4).addScaledVector(B, -2); u.uUs.value.copy(key.position); sun.position.copy(u.uLamp.value)
      u.uUs.value.copy(hero.group.position).addScaledVector(Nn, 1)

      // the camera: at first our own eyes. It slips back over the crown while we fly, and then hangs behind us
      const [j, k] = along(CAM, s), p = CAM[Math.max(0, j - 1)], q = CAM[j], r = CAM[j + 1], w = CAM[Math.min(CAM.length - 1, j + 2)], mix = get => curve(get(p), get(q), get(r), get(w), k), straight = 1 - smooth(s, 100, 150), out = Math.max(+led, smooth(s, 2, 24)), rise = smooth(out, 0, 0.35), slide = smooth(out, 0.25, 1), behind = (Math.max(0, mix(c => c[1][2])) * (1 - straight) + 3.8 * straight) * slide   // straight: until we have changed it hangs right behind our back and looks where we fly. From any other side it would be somebody else whom we watch
      seen = s - behind; hero.group.updateMatrixWorld(true); face.set(0, 4.6, 2.2); hero.joints.head.localToWorld(face)
      const near = 1 - 0.1 * smooth(s, 60, 120); at(mix(c => c[1][0]) + steer.x * near, mix(c => c[1][1]) + steer.y * near,   // nearly as far aside as we are, or it would look at us from below and from the side
         behind || mix(c => c[1][2]), over); over.lerp(there.copy(mid).addScaledVector(top, 1.25).addScaledVector(T, -3.8), straight)
      read(1, seen, camera.up); const ahead = -mix(c => c[2][2]); at(steer.x * (1 - 0.15 * out) + mix(c => c[2][0]), steer.y * (1 - 0.15 * out) + mix(c => c[2][1]), -ahead, aim); aim.lerp(there.copy(mid).addScaledVector(T, 10), straight)
      eye.lerpVectors(face, over, slide).addScaledVector(camera.up, 0.9 * rise * (1 - slide) + Math.sin(t * 7.7) * 0.018 * Math.min(1, fast / 40))
      tilt = ease(tilt, mix(c => c[4]) * (1 - straight) - steer.vx * 0.02, 6, dt || 1)
      camera.position.copy(eye); camera.lookAt(aim); camera.rotateZ(tilt); camera.fov = mix(c => c[3]) + (input.run ? 6 : 0)
      carry.apply(camera, dt)
      if (dt > 0) vel.copy(camera.position).sub(old).divideScalar(dt); old.copy(camera.position)
      hero.group.visible = s < LONG + 1.4 && t > 0; hero.u.uEyes.value = +(rise <= 0.8)   // from our head we see our own arms and what they hold. The camera leaves it upwards and slides back over us: we are whole from the first moment we are seen

      const rush = smooth(fast, 14, 56)
      fill.intensity = 0.75 + 1.3 * bright; look.blur = 0.01 + 0.07 * rush * (1 - bright); look.shift = 0.006 + 0.014 * rush * (1 - bright); look.bloom = 0.42 - 0.24 * bright
      u.uFade.value = smooth(seen, LONG - 74, LONG - 44)
    },
    dispose() { trash.forEach(o => o.dispose()); hero.dispose() },
  }
  return self
}
