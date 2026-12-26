import * as THREE from 'three'
import { ANY, BLOCKS, BOXES, CHUNK, H, ID, ORDER, SEEN, SIDES, STRIDE, SUN, TILE, W, WET_STRIDE, above, at, brim, inside, patch, walk } from '../world/land.js'
import { SEA, SIGN } from '../world/spot.js'
import { createBodies, shade } from './bodies.js'
import { drawSign } from './sign.js'
import { inner } from './pace.js'
import { S } from './settings.js'
import { chip, tileTexture } from './tiles.js'

/**
 * The place behind the eye, and the site's only scene: a block world to walk, mine and build in. One unit is one block.
 * land.worker.js makes it and works out every change. Only the chunks around the eye are here, as far as the render distance goes.
 */
const FLOOR = 13, BRIM = SEA + brim(ID.water)   // the bottom and the top of the open sea
const vec = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`, list = (k, extra) => `vec3[8](${[...SIDES.map(s => s[k]), ...extra].map(vec).join(',')})`

const common = /* glsl */ `
  precision highp sampler2DArray;
  uniform float uTime, uShow, uScale, uSunk;   // uSunk: 1 with our head under water
  uniform vec3 uEye;                           // the camera, in blocks
  uniform float uView;                         // the render distance: haze hides where the land ends
  const vec3 SUN = ${vec(SUN)};
  uniform vec3 uHaze, uZenith, uAmb, uBeam, uSun;   // sky.js turns these with the hours
  uniform float uFine;   // 1: the shaders are on, see shine.js
  uniform vec3 uRay;     // the way to the sun or the moon, shorter while they rise and set
  uniform float uNight, uRain, uBright;   // uBright: from the options, lifts what is dark
  vec3 skyColor(vec3 d) { return mix(uHaze, uZenith, pow(clamp(d.y * 1.25 + 0.04, 0.0, 1.0), 0.62)); }
  /** The air around the sun. */
  vec3 glow(vec3 d) { float k = max(dot(d, uSun), 0.0); return uFine * uBeam * (1.0 - uNight) * (0.22 * pow(k, 6.0) + 0.45 * pow(k, 160.0)) * (1.0 - uRain); }
  vec3 lightOn(vec3 n, float sky, float sun, float lamp) {
    float s = sky * sky;
    vec3 l = uAmb * s * (0.72 + 0.28 * n.y) + uBeam * sun * max(dot(n, SUN), 0.0) + vec3(1.25, 0.72, 0.32) * pow(lamp, 2.4) + 0.012;
    return max(l, mix(l, 1.0 - pow(1.0 - min(l, 1.0), vec3(4.0)), uBright * 0.6));
  }
  vec3 far(vec3 c, vec3 p) {
    float d = distance(p, uEye);
    if (uSunk > 1.5) return mix(vec3(0.95, 0.26, 0.03), c, exp(-d * 1.6)) * uShow;
    if (uSunk > 0.5) return mix(vec3(0.02, 0.12, 0.3) * (1.0 - 0.85 * uNight), c * vec3(0.45, 0.75, 1.0), exp(-d * 0.075)) * uShow;
    return mix(uHaze + glow((p - uEye) / max(d, 0.01)), c, exp(-pow(d / (165.0 - 75.0 * uRain), 2.0)) * (1.0 - smoothstep(uView * 0.68, uView * 0.98, distance(p.xz, uEye.xz)))) * uShow;
  }`
const surface = /* glsl */ `
  ${common}
  ${shade}
  // centroid: read inside the face. Seen edge-on, a face would give its light far outside itself, and the glow makes a flash of that
  centroid varying vec3 vN, vRaw;   // the side and its light, for the shaders: sky, lamp, 1 if it is a plant
  uniform sampler2DArray uTiles;
  varying vec3 vUv; centroid varying vec3 vLight, vAt;
  centroid varying float vSunk;   // 1: water stands before this face
  // pictures that move are worked out here, pixel by pixel, sixteen to a block. The noise repeats every 16 blocks, like the chunks.
  float grain(vec2 p, float wrap) { p = mod(p, wrap); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float wave(vec2 p, float wrap) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grain(i, wrap), grain(i + vec2(1, 0), wrap), f.x), mix(grain(i + vec2(0, 1), wrap), grain(i + 1.0, wrap), f.x), f.y); }
  /** Bright lines that melt into each other, as light does on a floor under water. */
  float ripple(vec2 px, float t) {
    float a = wave(px / 4.0 + vec2(t * 0.55, t * 0.2), 64.0) + wave(px / 4.0 - vec2(t * 0.35, t * 0.5) + 17.0, 64.0), b = wave(px / 8.0 + vec2(-t * 0.25, t * 0.3) + 5.0, 32.0);
    return pow(1.0 - min(1.0, abs(a - 1.0) * 2.6), 2.0) * (0.35 + b);
  }
  /** Fire: x and y in pixels from the lower left corner, wide: how broad it burns. */
  vec4 flame(vec2 p, float wide) {
    float t = uTime * 9.0, seed = floor(vAt.x) * 3.0 + floor(vAt.z) * 7.0, side = abs(p.x - 7.5) / wide;
    float heat = 1.15 - p.y / 15.0 - side * side * 0.5 + (wave(vec2(p.x * 0.32 + seed, p.y * 0.22 - t * 0.5), 512.0) - 0.5) * 1.1 + (wave(vec2(p.x * 0.7 - seed, p.y * 0.4 - t * 0.8), 512.0) - 0.5) * 0.5;
    return vec4(heat > 1.05 ? vec3(1.0, 0.93, 0.6) : heat > 0.8 ? vec3(1.0, 0.72, 0.2) : heat > 0.58 ? vec3(0.96, 0.45, 0.08) : vec3(0.75, 0.2, 0.04), step(0.42, heat));
  }
  void main() {
    vec4 c = texture(uTiles, vUv);
    int tile = int(vUv.z + 0.5);
    float away = distance(vAt, uEye);
    #ifdef WET
      vec2 dot16 = floor(vUv.xy * 32.0);
      if (abs(vUv.z - ${TILE.portal}.0) < 0.5) {   // a nether portal: two layers of its picture turning through each other
        vec2 w = floor(vUv.xy * 16.0) / 16.0;
        float a = textureLod(uTiles, vec3(w + vec2(0.12 * sin(uTime * 0.7 + w.y * 6.283), uTime * 0.11), vUv.z), 0.0).g, b = textureLod(uTiles, vec3(w.yx - vec2(uTime * 0.07, 0.15 * cos(uTime * 0.5 + w.x * 6.283)), vUv.z), 0.0).g, k = a + b;
        gl_FragColor = vec4(far(mix(vec3(0.07, 0.004, 0.22), vec3(0.62, 0.2, 1.0), clamp(k * k * 1.6, 0.0, 1.0)), vAt), 0.72 + 0.2 * min(k, 1.0));
        return;
      }
      float fresnel = pow(1.0 - abs(normalize(uEye - vAt).y), 3.0);
      if (uFine > 0.5 && uSunk < 0.5 && tile == ${TILE.water} && vN.y > 0.5) {   // real water: small waves, the sky in it, and the sun
        vec2 p = vAt.xz; float t = uTime, calm = 1.0 / (1.0 + away * 0.03);
        vec2 g = vec2(0.0), q = p; float k = 0.1;   // four sizes of waves, each turned against the last so that no pattern shows
        for (int o = 0; o < 4; o++) { float s = 0.21 * pow(2.3, float(o)); vec2 a = q * s + t * (0.25 + 0.2 * float(o)), b = q.yx * s - t * (0.3 + 0.15 * float(o)) + 31.7; g += k * (vec2(wave(a, 4096.0), wave(b, 4096.0)) + vec2(wave(b + 9.1, 4096.0), wave(a + 5.3, 4096.0)) - 1.0) * (o < 2 ? 1.0 : calm); q = mat2(0.8, 0.6, -0.6, 0.8) * q; k *= 1.15; }
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(uEye - vAt), r = reflect(-v, n); r.y = abs(r.y);
        float sun = sunAt(vAt + vec3(0.0, 0.05, 0.0), vRaw.x), open = vRaw.x * vRaw.x, f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 body = vec3(0.012, 0.14, 0.2) * (uAmb * 1.5 * open + uBeam * 0.55 * sun * length(uRay)) + vec3(0.9, 0.5, 0.2) * 0.18 * pow(max(vRaw.y, 0.0), 2.4);
        vec3 back = (skyColor(r) + glow(r)) * open + uBeam * sun * 26.0 * pow(max(dot(r, uRay), 0.0), 420.0) + uBeam * sun * 0.5 * pow(max(dot(r, uRay), 0.0), 24.0) * calm;
        gl_FragColor = vec4(far(mix(body, back, min(f, 0.92)), vAt), 0.7 + 0.3 * f);
        return;
      }
      if (tile == ${TILE.lava}) {   // lava glows by itself: slow, with a skin that tears
        float t = floor(uTime * 8.0) / 8.0, k = 0.55 * wave(dot16 / 8.0 + t * 0.12, 32.0) + 0.45 * wave(dot16 / 4.0 - t * 0.17, 64.0);
        k = mix(floor(k * 7.0) / 7.0, 0.45, smoothstep(25.0, 80.0, away));
        gl_FragColor = vec4(far(mix(mix(vec3(0.42, 0.05, 0.01), vec3(1.0, 0.33, 0.03), smoothstep(0.2, 0.5, k)), vec3(1.5, 1.05, 0.3), smoothstep(0.5, 0.75, k)), vAt), 1.0);
        return;
      }
      float light = ripple(dot16, floor(uTime * 12.0) / 12.0), deep = wave(dot16 / 16.0 + uTime * 0.1, 16.0);
      light = mix(floor(light * 5.0 + 0.5) / 5.0, 0.22, smoothstep(18.0, 75.0, away));
      c.rgb = mix(mix(vec3(0.012, 0.13, 0.29), vec3(0.02, 0.2, 0.38), floor(deep * 4.0) / 4.0), vec3(0.2, 0.55, 0.72), light * 0.75);
      gl_FragColor = vec4(far(mix(c.rgb * vLight, uHaze * vLight, 0.55 * fresnel), vAt), 0.8 + 0.18 * fresnel);
    #else
      vec2 pixel = floor(fract(vUv.xy) * 16.0);
      if (tile == ${TILE.fire}) c = flame(pixel, 9.0);
      else if (tile == ${TILE.campfire} && pixel.y > 2.5) c = flame(pixel - vec2(0.0, 3.0), 5.0);
      if (c.a < mix(0.5, 0.15, smoothstep(12.0, 50.0, away))) discard;   // far leaves close up instead of thinning out
      vec3 lit = c.rgb * vLight;
      if (uFine > 0.5) {
        vec3 n = vN, v = normalize(vAt - uEye); bool plant = vRaw.z > 0.5; if (!plant && dot(n, v) > 0.0) n = -n;
        bool leafy = plant || tile == ${TILE.leaves} || tile == ${TILE.cherry} || tile == ${TILE.needles};
        float s = vRaw.x * vRaw.x, on = plant ? 0.75 * length(uRay) : max(dot(n, uRay), 0.0), sun = on > 0.0 || leafy ? sunAt(vAt + (plant ? uRay * 0.12 : n * 0.07), vRaw.x) : 0.0;   // what looks away from the sun needs no shadow
        vec3 l = uAmb * s * (0.74 + 0.26 * n.y) + uBeam * (0.84 + 2.0 * uNight) * sun * on + uBeam * sun * vec3(0.55, 0.7, 0.25) * (leafy ? 0.8 * pow(max(dot(v, uRay), 0.0), 4.0) : 0.0) + vec3(1.45, 0.78, 0.32) * pow(max(vRaw.y, 0.0), 2.2) + 0.01;
        lit = c.rgb * max(l, mix(l, 1.0 - pow(1.0 - min(l, 1.0), vec3(4.0)), uBright * 0.6));
        if (n.y > 0.5 && uRain > 0.02) { vec3 r = reflect(v, vec3(0.0, 1.0, 0.0)); lit = mix(lit * (1.0 - 0.25 * uRain * s), skyColor(r), uRain * s * (0.06 + 0.5 * pow(1.0 - abs(v.y), 4.0)) * (0.5 + 0.5 * wave(vAt.xz * 0.6, 512.0))); }   // wet ground
      }
      if (tile == ${TILE.fire} || tile == ${TILE.campfire} && pixel.y > 2.5) lit = c.rgb * 1.25;
      else if (tile == ${TILE.torch} || tile == ${TILE.lantern} || tile == ${TILE.lamp}) lit *= 0.94 + 0.1 * wave(vec2(uTime * 5.0, dot(floor(vAt), vec3(3.0, 5.0, 7.0))), 512.0);
      else if (tile == ${TILE.neon} || tile == ${TILE.neonpink}) lit = c.rgb * (0.95 + 0.4 * pow(0.5 + 0.5 * sin(dot(floor(vAt), vec3(0.45, 0.6, 0.45)) - uTime * 2.6), 3.0));   // light runs along it
      else if (tile == ${TILE.diamond} || tile == ${TILE.emerald} || tile == ${TILE.gold} || tile == ${TILE.diamondBlock} || tile == ${TILE.goldBlock} || tile == ${TILE.emeraldBlock}) {   // a glint now and then
        float g = grain(pixel + floor(vAt.xz) * 16.0, 4096.0);
        lit += c.rgb * step(0.94, g) * pow(max(0.0, sin(uTime * 1.6 + g * 900.0)), 24.0) * 1.6 * step(0.35, max(c.r, c.g));
      }
      if (uSunk < 0.5 && vSunk > 0.5) lit = mix(vec3(0.01, 0.1, 0.17), lit, exp(min(0.0, vAt.y - ${BRIM.toFixed(3)}) * 0.45));   // the sea swallows its floor
      gl_FragColor = vec4(far(lit, vAt), 1.0);
    #endif
  }`

export function createWorld(anisotropy, scale, touch) {
  const group = new THREE.Group()
  group.scale.setScalar(scale)
  const uniforms = { uTiles: { value: tileTexture(anisotropy) }, uTime: { value: 0 }, uShow: { value: 0 }, uScale: { value: scale }, uSunk: { value: 0 }, uView: { value: 160 }, uEye: { value: new THREE.Vector3() },
    uHaze: { value: new THREE.Vector3(0.56, 0.74, 0.93) }, uZenith: { value: new THREE.Vector3(0.09, 0.27, 0.74) }, uAmb: { value: new THREE.Vector3(0.34, 0.45, 0.66) }, uBeam: { value: new THREE.Vector3(1.02, 0.86, 0.64) }, uSun: { value: new THREE.Vector3(...SUN) }, uNight: { value: 0 }, uBright: { value: 0 }, uRain: { value: 0 },
    uFine: { value: 0 }, uRay: { value: new THREE.Vector3(...SUN) }, uShade: { value: new THREE.Matrix4() }, uDepth: { value: null }, uBoxes: { value: new THREE.DataTexture(Float32Array.from(BOXES.flatMap(b => [...b.slice(0, 3), 0, ...b.slice(3, 6), 0]), v => v / 16), 2, BOXES.length, THREE.RGBAFormat, THREE.FloatType) } }
  uniforms.uBoxes.value.needsUpdate = true
  const make = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader: common + vertexShader, fragmentShader: typeof fragmentShader === 'function' ? fragmentShader(common) : fragmentShader, ...more })

  // ---- faces: one small record each, the graphics card makes the square
  const face = /* glsl */ `
    attribute vec4 aFace, aSky, aSun, aLamp, aTall;   // aTall: water: its height at each corner, else x: the number of its box, yz: its chunk
    #ifdef WET
      attribute vec4 aChunk;
    #endif
    uniform highp sampler2D uBoxes;   // the low and the high corner of every box. As a table in here some phones read only zeros from it, and all blocks were gone
    varying vec3 vUv; centroid varying vec3 vLight, vAt;
    centroid varying float vSunk;
    centroid varying vec3 vN, vRaw;
    const vec3 N[8] = ${list('n', [[0, 1, 0], [0, 1, 0]])};
    const vec3 U[8] = ${list('u', [[0.7, 0, 0.7], [0.7, 0, -0.7]])};
    const vec3 V[8] = ${list('v', [[0, 1, 0], [0, 1, 0]])};
    void main() {
      #ifdef WET
        vec3 uCorner = vec3(aChunk.x, 0.0, aChunk.y) * ${CHUNK}.0;
      #else
        vec3 uCorner = vec3(aTall.y, 0.0, aTall.z) * ${CHUNK}.0;
      #endif
      int code = int(aFace.w), side = code & 7, across = int(aFace.x), tile = (code >> 3) + 32 * (across >> 4 & 7);
      vSunk = float(across >> 7);
      bool flag = aFace.y > 127.5, thin = (int(aFace.y) & 64) > 0;
      #ifdef WET
        int i = gl_VertexID;
      #else
        int i = (gl_VertexID + int(flag)) & 3;
      #endif
      vec2 q = vec2(i == 1 || i == 2, i > 1);
      vec3 p = side > 5 ? vec3(0.15, 0.0, side == 6 ? 0.15 : 0.85) + U[side] * q.x + V[side] * q.y : 0.5 + 0.5 * N[side] + U[side] * (q.x - 0.5) + V[side] * (q.y - 0.5);
      #ifndef WET
        if (side < 6) {   // its own box within the cell, and the part of the picture that lies there
          int box = int(aTall.x + 0.5);
          if (box > 0) p = mix(texelFetch(uBoxes, ivec2(0, box), 0).xyz, texelFetch(uBoxes, ivec2(1, box), 0).xyz, p);
          q = 0.5 + vec2(dot(p - 0.5, U[side]), dot(p - 0.5, V[side]));
          if (thin) p -= N[side] * (side == 2 ? 0.06 : 0.94);
        }
      #endif
      vUv = vec3(q, float(tile));
      #ifdef WET
        p.y = aTall[i];
      #endif
      #ifdef WET
        if (tile == ${TILE.portal}) p -= N[side] * 0.5;
      #endif
      p += vec3((across & 15) + 16 * (int(aFace.z) >> 7), int(aFace.y) & 63, int(aFace.z) & 127);
      vAt = (modelMatrix * vec4(p, 1.0)).xyz;   // for the sway's phase only
      if (side > 5) p.xz += q.y * 0.07 * vec2(sin(uTime * 1.7 + vAt.x * 60.0 + p.z), cos(uTime * 1.3 + vAt.z * 60.0));
      if (uFine > 0.5 && (tile == ${TILE.leaves} || tile == ${TILE.cherry} || tile == ${TILE.needles})) { vec3 w = p + uCorner; p += 0.035 * vec3(sin(uTime * 1.6 + w.x * 0.8 + w.z * 0.6), 0.5 * sin(uTime * 1.1 + w.x + w.y), cos(uTime * 1.3 + w.z * 0.9 + w.y * 0.5)); }   // wind
      #ifdef WET
        vec2 flow = side == 2 || side == 3 ? p.xz : vec2(p.x + p.z, p.y);
        vec2 down = vec2(aTall.x + aTall.w - aTall.y - aTall.z, aTall.z + aTall.w - aTall.x - aTall.y);   // the way the surface slopes
        float time = uTime * (tile == ${TILE.lava} ? 0.25 : 1.0);
        vUv.xy = tile == ${TILE.portal} ? flow : flow * 0.5 + (side != 2 ? vec2(0.0, time * 0.6) : length(down) > 0.05 ? -normalize(down) * time * 0.4 : vec2(time * 0.05, time * 0.035));
      #endif
      vN = side > 5 ? vec3(0.0, 1.0, 0.0) : N[side]; vRaw = vec3(aSky[i], aLamp[i], side > 5);
      vLight = lightOn(side > 5 ? normalize(SUN + vec3(0.0, 1.0, 0.0)) : N[side], aSky[i], aSun[i], aLamp[i]);
      vAt = p + uCorner;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`
  // one for all chunks: what changes from chunk to chunk is in the faces, so the card keeps its state, and three.js draws the near ones first
  const stuff = [false, true].map(wet => make(face, surface, { side: THREE.DoubleSide, transparent: wet, defines: wet ? { WET: 1 } : {} }))
  /** The same faces, only as something that stands in the light. */
  const caster = make(face, 'precision highp sampler2DArray; uniform sampler2DArray uTiles; varying vec3 vUv; void main() { if (texture(uTiles, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }', { side: THREE.DoubleSide, colorWrite: false })
  const square = new THREE.BufferAttribute(new Float32Array(12), 3), order = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1)
  const chunks = new Map()
  function show(key, data) {
    const corner = new THREE.Vector3(key % 100 * CHUNK, 0, Math.floor(key / 100) * CHUNK)
    if (!chunks.has(key)) chunks.set(key, [false, true].map(wet => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), stuff[+wet])
      m.position.copy(corner)
      if (!wet) { m.layers.enable(1); m.userData.shadow = caster }
      group.add(m)
      return m
    }))
    chunks.get(key).forEach((m, i) => {
      const bytes = new THREE.InstancedInterleavedBuffer(i ? data.water : data.solid, i ? WET_STRIDE : STRIDE)
      /** The faces from number `from` on. */
      const list = from => {
        const g = new THREE.InstancedBufferGeometry(), at = from * bytes.stride
        g.index = order
        g.setAttribute('position', square)
        g.setAttribute('aFace', new THREE.InterleavedBufferAttribute(bytes, 4, at))
        for (const [n, name] of ['aSky', 'aSun', 'aLamp'].entries()) g.setAttribute(name, new THREE.InterleavedBufferAttribute(bytes, 4, at + 4 + n * 4, true))
        g.setAttribute('aTall', new THREE.InterleavedBufferAttribute(bytes, 4, at + 16, !!i))
        if (i) g.setAttribute('aChunk', new THREE.InterleavedBufferAttribute(bytes, 4, at + 20))
        g.instanceCount = bytes.count - from
        return g
      }
      for (const g of m.userData.lists || [m.geometry]) g?.dispose()
      m.geometry = list(0)
      m.geometry.boundingSphere = ball(0, H)
      if (!i) cut(m, data.parts, list)
      m.visible = bytes.count > 0
      if (m.visible) world.fresh.push(m)
    })
  }
  const ball = (low, high) => new THREE.Sphere(new THREE.Vector3(CHUNK / 2, (low + high) / 2, CHUNK / 2), Math.hypot(CHUNK / 2, (high - low) / 2, CHUNK / 2) + 0.2)   // leaves sway a little
  /** Gets a chunk ready to be drawn in part: starts, where each part of ORDER begins; lists, a geometry for each start we needed, all on the same bytes. */
  function cut(m, parts, list) {
    const starts = [0]; for (let k = 0; k < ORDER.length; k++) starts.push(starts[k] + parts[k * 4])
    let low = H, high = 0; for (let k = 0; k < ORDER.length - 1; k++) { low = Math.min(low, parts[k * 4 + 1]); high = Math.max(high, parts[k * 4 + 2]) }
    m.geometry.boundingSphere = ball(0, H)
    Object.assign(m.userData, { parts, starts, list, lists: [m.geometry], open: ball(Math.min(low, high), high), whole: m.geometry.boundingSphere })
  }
  /** Draws of every chunk only the parts first to last (chosen by `turned`: whether a part looks away), and what is hidden from the light only with `all`. */
  function pick(turned, all) {
    const e = uniforms.uEye.value
    for (const [m] of chunks.values()) {
      const u = m.userData, { parts } = u; let first = 0, last = ORDER.length - 2
      if (all) last++; else { while (first < ANY && (!parts[first * 4] || turned(ORDER[first], parts[first * 4 + 3]))) first++; while (last > ANY && (!parts[last * 4] || turned(ORDER[last], parts[last * 4 + 3]))) last-- }
      const g = m.geometry = u.lists[first] ??= u.list(u.starts[first])
      g.instanceCount = u.starts[last + 1] - u.starts[first]
      g.boundingSphere = all ? u.whole : u.open
      m.visible = g.instanceCount > 0 && Math.hypot(m.position.x + CHUNK / 2 - e.x, m.position.z + CHUNK / 2 - e.z) < uniforms.uView.value + CHUNK * 0.71
    }
  }

  /** Only what we can see from where the camera is. In the dark ourselves, or inside a block, that may be everything. */
  function aim() {
    const e = uniforms.uEye.value, [x, y, z] = [e.x, e.y, e.z].map(Math.floor), c = at(x, y, z), { land } = world
    pick((side, edge) => side & 1 ? e.getComponent(side >> 1) >= edge : e.getComponent(side >> 1) <= edge, inside(x, y, z) && !(land?.sky[c] && SEEN[land.blocks[c]]))
  }

  const told = new THREE.Vector3(1e9, 0, 0), waits = []   // what the worker knows of where the eye is; who waits for the land around it
  /** How far we see, in blocks. */
  const view = () => (S.view || (touch ? 6 : 10)) * 16 * (S.view ? 1 : inner.far)
  function follow(eye, asks = 0) { uniforms.uView.value = view(); told.set(eye.x, view(), eye.z); worker.postMessage({ eye: eye.toArray(), range: view(), asks }) }
  function drop(key) {
    for (const m of chunks.get(key) || []) { group.remove(m); for (const g of m.userData.lists || [m.geometry]) g?.dispose(); const i = world.fresh.indexOf(m); if (i >= 0) world.fresh.splice(i, 1) }
    chunks.delete(key)
  }
  // ---- the open sea around it, out to the haze
  const R = 480, ring = y => {
    const shape = new THREE.Shape([[-R, -R], [W + R, -R], [W + R, W + R], [-R, W + R]].map(p => new THREE.Vector2(...p)))
    shape.holes.push(new THREE.Path([[0, 0], [0, W], [W, W], [W, 0]].map(p => new THREE.Vector2(...p))))
    return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2).translate(0, y, 0)
  }
  /** Four walls along the edge of the world, from y0 up to y1. Without the box's lid and floor: they would lie across every cave at that height. */
  const fence = (y0, y1) => { const g = new THREE.BoxGeometry(W, y1 - y0, W).translate(W / 2, (y0 + y1) / 2, W / 2); return g.setIndex([...g.index.array].filter((_, i) => i < 12 || i > 23)) }
  const spread = (g, tile, wet, uv = 'position.xz') => {
    const m = new THREE.Mesh(g, make(/* glsl */ `
      varying vec3 vUv; centroid varying vec3 vLight, vAt;
      centroid varying float vSunk;
      centroid varying vec3 vN, vRaw;
      void main() {
        vN = vec3(0.0, 1.0, 0.0); vRaw = vec3(${wet ? '1.0' : '0.05'}, 0.0, 0.0);
        vSunk = 1.0;
        vAt = position;
        vUv = vec3(${wet ? 'position.xz * 0.5 + vec2(uTime * 0.05, uTime * 0.035)' : uv}, ${tile.toFixed(1)});
        vLight = lightOn(vec3(0.0, 1.0, 0.0), ${wet ? '1.0, 1.0' : '0.05, 0.9'}, 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`, surface, { side: THREE.DoubleSide, transparent: wet, defines: wet ? { WET: 1 } : {} }))
    m.frustumCulled = false
    return m
  }

  // ---- the sky: a square sun and square clouds
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), make('varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', /* glsl */ `
    ${common}
    varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
    float cover(vec2 q) { return step(0.615 - 0.24 * uRain, soft(q * 0.21) * 0.62 + soft(q * 0.55 + 40.0) * 0.38); }
    void main() {
      vec3 d = normalize(vDir), c = skyColor(d) + glow(normalize(vec3(d.x, max(d.y, 0.0), d.z)));
      vec3 right = normalize(cross(SUN, vec3(0.0, 1.0, 0.0))), up = cross(right, uSun);   // the sun turns about this axis
      vec2 s = abs(vec2(dot(d, right), dot(d, up)));
      float clear = 1.0 - uRain;
      if (uNight > 0.02) {
        vec3 q = vec3(dot(d, right), dot(d, up), dot(d, uSun)) * 90.0, cell = floor(q);   // the stars go round with the sun
        float h = hash(cell.xy + cell.z * 17.0);
        c += vec3(0.8, 0.88, 1.0) * step(0.9965, h) * step(length(fract(q) - 0.5), 0.4) * uNight * uNight * clear * smoothstep(0.0, 0.25, d.y) * (0.5 + 0.5 * hash(cell.yz));
      }
      if (dot(d, uSun) > 0.0) c = mix(c + vec3(0.5, 0.36, 0.16) * exp(-length(s) * 5.0) * clear, vec3(1.0, 0.97, 0.82) * (1.0 + 3.0 * uFine), step(max(s.x, s.y), 0.055) * clear);
      else if (max(s.x, s.y) < 0.042) c = mix(c, vec3(0.78, 0.84, 0.95) * (hash(floor(s * 95.0) + 3.0) > 0.72 ? 0.72 : 1.0), clear * (0.25 + 0.75 * uNight));
      // the clouds: a layer of flat boxes. The look walks from box to box until one is in the way
      float low = 108.0 - uEye.y, high = low + 5.0, into = d.y > 0.0 ? low / d.y : high / d.y, out_ = d.y > 0.0 ? high / d.y : low / d.y; into = max(into, 0.0);
      if (out_ > into && into < 900.0 && abs(d.y) > 0.012) {
        const float SIZE = 11.0; vec2 drift = vec2(uTime * 1.1, 0.0), p = (uEye.xz + drift + d.xz * into) / SIZE, way = sign(d.xz), q = floor(p), inv = SIZE / max(abs(d.xz), vec2(1e-5)), next = (way * (q - p) + max(way, 0.0)) * inv + into; vec3 n = vec3(0.0, -sign(d.y), 0.0); float t = into, hit = -1.0;
        for (int i = 0; i < 22; i++) {
          if (cover(q) > 0.0) { hit = t; break; }
          bool x = next.x < next.y; t = x ? next.x : next.y; if (t > out_) break;
          if (x) { q.x += way.x; next.x += inv.x; n = vec3(-way.x, 0.0, 0.0); } else { q.y += way.y; next.y += inv.y; n = vec3(0.0, 0.0, -way.y); }
        }
        if (hit >= 0.0) {
          vec2 in_ = (uEye.xz + drift + d.xz * hit) / SIZE; float y = clamp((d.y * hit - low) / 5.0, 0.0, 1.0), day = 1.0 - uNight, dusk = smoothstep(0.42, 0.02, abs(uSun.y)) * (1.0 - uRain);
          float deep = cover(q + vec2(1, 0)) + cover(q - vec2(1, 0)) + cover(q + vec2(0, 1)) + cover(q - vec2(0, 1));   // the middle of a large one is a little darker than its rim
          float lit = n.y > 0.5 ? 1.0 : n.y < -0.5 ? 0.9 - 0.022 * deep : 0.9 + 0.08 * y + 0.08 * dot(n, uSun);
          vec3 white = mix(vec3(0.8, 0.87, 0.97), vec3(1.0, 1.0, 1.0), clamp((lit - 0.78) / 0.2, 0.0, 1.0)); white = mix(white, vec3(1.0, 0.66, 0.5) * (0.72 + 0.4 * max(dot(n, uSun), 0.0) + 0.12 * y), dusk * 0.62);
          white *= mix(1.0, 0.055, uNight) * (1.0 - 0.42 * uRain); c = mix(c, white * 1.06, 0.88 * smoothstep(900.0, 330.0, hit) * smoothstep(0.012, 0.05, abs(d.y)));
        }
      }
      gl_FragColor = vec4(mix(c, uSunk > 1.5 ? vec3(0.95, 0.26, 0.03) : vec3(0.02, 0.12, 0.3) * (1.0 - 0.85 * uNight), min(uSunk, 1.0)) * uShow, 1.0);
    }`, { side: THREE.BackSide, depthWrite: false }))
  sky.frustumCulled = false
  sky.renderOrder = -1
  // where the bed of our sea lies deeper than the one outside, one would look out through the gap between them
  group.add(sky, spread(ring(FLOOR + 1), TILE.sand, false), spread(fence(0, FLOOR + 0.99), TILE.sand, false, 'vec2(position.x + position.z, position.y)'), spread(ring(BRIM), TILE.water, true))
  // ---- the border: nobody gets any farther. One sees it from close by, as stripes that wander up a wall of light
  const border = new THREE.Mesh(fence(-64, H + 160), make('varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', /* glsl */ `
    ${common}
    varying vec3 vAt;
    void main() {
      if (abs(vAt.y - ${((H + 96) / 2).toFixed(1)}) > ${((H + 160 + 64) / 2 - 0.1).toFixed(1)}) discard;
      vec2 wall = floor(vec2(min(vAt.x, ${W}.0 - vAt.x) < 0.01 ? vAt.z : vAt.x, vAt.y) * 8.0) / 8.0;
      float near = 1.0 - smoothstep(3.0, 26.0, distance(vAt, uEye)), stripe = step(0.5, fract((wall.x + wall.y - uTime * 1.6) / 2.0));
      if (near < 0.01) discard;
      gl_FragColor = vec4(vec3(0.13, 0.72, 0.95) * uShow, near * near * (0.12 + 0.32 * stripe));
    }`, { side: THREE.DoubleSide, transparent: true, depthWrite: false }))
  border.frustumCulled = false; border.renderOrder = 4
  group.add(border)

  // ---- the block we look at, and its cracks
  const box = new THREE.BoxGeometry(1.004, 1.004, 1.004)
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: '#000', transparent: true, opacity: 0.55 }))
  const cracks = new THREE.Mesh(box, new THREE.ShaderMaterial({
    uniforms: { uTiles: uniforms.uTiles, uStage: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision highp sampler2DArray; uniform sampler2DArray uTiles; uniform float uStage; varying vec2 vUv; void main() { gl_FragColor = textureLod(uTiles, vec3(vUv, uStage), 0.0); }',
  }))
  outline.visible = cracks.visible = false
  group.add(outline, cracks)

  // ---- chips that fly off
  const CHIPS = 240, bits = Array.from({ length: CHIPS }, () => ({ v: new THREE.Vector3(), life: 0 })), dust = new THREE.BufferGeometry()
  dust.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CHIPS * 3), 3))
  dust.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(CHIPS * 4), 4))
  const specks = new THREE.Points(dust, new THREE.ShaderMaterial({
    uniforms: { uHeight: { value: 1 } },
    vertexShader: 'attribute vec4 aLook; uniform float uHeight; varying vec3 vC; void main() { vC = aLook.rgb; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = aLook.a * length(modelMatrix[0].xyz) * uHeight * projectionMatrix[1][1] / -p.z; }',
    fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }',
  }))
  specks.frustumCulled = false
  group.add(specks)
  let nextBit = 0
  /** Bits of a block fly off. paint: returns their colours, if they are not of a block, wide: how far apart they start. */
  function burst(x, y, z, id, count, paint = () => chip(id), wide = 1) {
    const look = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].map(([i, j, k]) => light(Math.floor(x + 0.5) + i, Math.floor(y + 0.5) + j, Math.floor(z + 0.5) + k)).reduce((a, b) => a.map((v, n) => Math.max(v, b[n])))   // it is dark inside the block itself
    while (count--) {
      const i = nextBit++ % CHIPS, c = paint().map((v, k) => v ** 2.2 * look[k])
      dust.attributes.position.setXYZ(i, ...[x, y, z].map(v => v + 0.5 + (Math.random() - 0.5) * wide))
      dust.attributes.aLook.setXYZW(i, ...c, (0.06 + 0.07 * Math.random()) * Math.max(0.4, wide))
      bits[i].v.set((Math.random() - 0.5) * 4, 1 + Math.random() * 3.5, (Math.random() - 0.5) * 4).multiplyScalar(0.4 + 0.6 * wide)
      bits[i].life = 0.4 + 0.5 * Math.random()
    }
  }

  // ---- the map on the wall
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), new THREE.ShaderMaterial({
    uniforms: { uShow: uniforms.uShow, uMap: { value: null }, uLook: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uShow; uniform vec3 uLook; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * uLook * uShow, 1.0); }',
  }))
  sign.position.set(SIGN.x + SIGN.w / 2, SIGN.y + SIGN.h / 2, SIGN.z + 0.03)
  sign.visible = false
  const sheet = new THREE.Mesh(sign.geometry, sign.material.clone())   // the same map in our hands
  sheet.material.uniforms.uShow = uniforms.uShow
  sheet.visible = false
  sheet.frustumCulled = false
  group.add(sign, sheet)
  async function hang() {
    const { image, links, island, canvas } = await drawSign(world.above, touch), map = new THREE.Texture(image)
    map.flipY = false
    map.needsUpdate = true
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = anisotropy
    sign.material.uniforms.uMap.value = sheet.material.uniforms.uMap.value = map
    world.paper = canvas
    sign.visible = world.hung
    world.links = links; world.island = island
    world.fresh.push(sign)
  }

  const bodies = createBodies(make)
  group.add(bodies.mesh)
  bodies.mesh.layers.enable(1)

  /** Light in a cell as a colour. */
  function light(x, y, z) {
    if (!world.land || !inside(x, y, z)) return [1, 1, 1]
    const c = at(x, y, z), s = (world.land.sky[c] / 15) ** 2, l = (world.land.lamp[c] / 15) ** 2.4, [r, g, b] = world.tint
    return [s * r + 1.25 * l + 0.03, s * 0.97 * g + 0.72 * l + 0.03, s * 0.9 * b + 0.32 * l + 0.03].map(v => Math.max(v, v + (1 - (1 - Math.min(v, 1)) ** 4 - v) * uniforms.uBright.value * 0.6))
  }

  const world = {
    fresh: [sky, outline, cracks, specks, bodies.mesh, ...group.children.filter(m => m.geometry.type === 'ShapeGeometry')],   // not yet known to the graphics card
    group, uniforms, outline, cracks, bodies, make, burst, light, sign, sheet,
    tint: [1, 1, 1],   // the colour of the light from above, by the hour
    /** While the shadows are drawn everything wears another material. way: to the light; nothing when it is over. */
    casting(way) {
      if (way) pick(side => way.getComponent(side >> 1) * (side & 1 ? -1 : 1) <= 0, false); else aim()   // the light first meets what looks to it, and never what is hidden
      for (const m of [bodies.mesh, ...[...chunks.values()].map(c => c[0])]) { const o = m.material; if (way) { m.userData.lit = o; m.material = m.userData.shadow } else m.material = m.userData.lit }
    },
    paper: null,   // the map as a canvas
    hung: true,
    lone: [sign],   // things without haze of their own: gone where the land is gone
    /** Whether the map hangs on its wall. It shows as soon as it is drawn. */
    hang(yes = true) { world.hung = yes; sign.visible = yes && !!world.paper },
    changed: null,   // called with the cells after every change
    links: [],
    above: null,   // the island on a canvas, a pixel a block
    /** The address under a ray, if it hits one of the map's links and nothing is in the way. */
    link(eye, d) {
      const t = (SIGN.z - eye.z) / d.z, x = (eye.x + d.x * t - SIGN.x) / SIGN.w, y = 1 - (eye.y + d.y * t - SIGN.y) / SIGN.h
      const hit = sign.visible && d.z < 0 && t > 0 && t < 24 && world.links.find(([, l, u, r, b]) => x > l && x < r && y > u && y < b)
      return hit && !walk(eye.toArray(), d.toArray(), t - 0.05, (a, b, c) => { const id = world.get(a, b, c); return !BLOCKS[id].soft && !BLOCKS[id].see }) ? hit[0] : null
    },
    land: null,   // { blocks, sky, lamp } once the worker has made them
    get(x, y, z) { return inside(x, y, z) ? world.land.blocks[at(x, y, z)] : y < 0 || (y < H && !(x >= 0 && z >= 0 && x < W && z < W)) ? ID.bedrock : ID.air },
    /** Whether it is part of what was built on the island: that stays. */
    built: (x, y, z) => inside(x, y, z) && !!world.land.built[at(x, y, z)],
    /** Changes blocks: [[x, y, z, id], ...], close together. We bump into them at once and see them a blink later. */
    set(cells) {
      for (const [x, y, z, id] of cells) world.land.blocks[at(x, y, z)] = id
      worker.postMessage(cells)
      if (sign.visible && cells.some(([x, y, z]) => z === SIGN.z - 1 && x >= SIGN.x && x < SIGN.x + SIGN.w && y >= Math.floor(SIGN.y) && y < SIGN.y + SIGN.h)) sign.visible = false   // nothing left to hang on
      world.changed?.(cells)
      const g = world.above.getContext('2d')
      for (const [x, , z] of cells) for (const n of [z, z + 1]) if (n < W) { g.fillStyle = `rgb(${above(world.land.blocks, x, n)})`; g.fillRect(x, n, 1, 1) }   // its shade reaches the next one south
    },
    /** Resolves when all the land around a place is there. */
    around: eye => new Promise(done => { waits.push(done); follow(eye, waits.length) }),
    /** dt: seconds since the last frame, eye: the camera in blocks. */
    update(time, dt, eye, show, height) {
      uniforms.uTime.value = time
      uniforms.uShow.value = show
      uniforms.uEye.value.copy(eye)
      if (world.land && (Math.hypot(eye.x - told.x, eye.z - told.z) > 6 || told.y !== view())) follow(eye)
      for (const m of world.lone) m.layers.mask = +(Math.hypot(m.position.x - eye.x, m.position.z - eye.z) < uniforms.uView.value * 0.85)
      aim()
      sky.position.set(eye.x, 0, eye.z)
      specks.material.uniforms.uHeight.value = height / 2
      const p = dust.attributes.position
      bits.forEach((b, i) => {
        if (b.life <= 0) return
        b.life -= dt
        b.v.y -= 18 * dt
        let y = p.getY(i) + b.v.y * dt
        if (world.land && !BLOCKS[world.get(Math.floor(p.getX(i)), Math.floor(y), Math.floor(p.getZ(i)))].soft) { y = p.getY(i); b.v.set(0, 0, 0) }
        p.setXYZ(i, p.getX(i) + b.v.x * dt, b.life > 0 ? y : -99, p.getZ(i) + b.v.z * dt)
        p.needsUpdate = dust.attributes.aLook.needsUpdate = true
      })
    },
  }
  const worker = new Worker(new URL('./land.worker.js', import.meta.url), { type: 'module' })
  /** Resolves once there is land to stand on. */
  world.ready = new Promise((ready, fail) => {
    worker.onerror = e => fail(new Error(`The world could not be made: ${e.message}`))
    worker.onmessage = ({ data: { chunks = [], gone, settled, map, light, ...land } }) => {
      gone?.forEach(drop)
      for (const c of chunks) show(c.key, c)
      for (let i = 0; i < settled; i++) waits[i]()
      if (map) {
        world.land = land
        world.above = Object.assign(document.createElement('canvas'), { width: W, height: W })
        world.above.getContext('2d').putImageData(new ImageData(map, W, W), 0, 0)
        hang()
        ready()
      } else for (const l of light || []) patch(world.land, l.box, l)
    }
  })
  return world
}
