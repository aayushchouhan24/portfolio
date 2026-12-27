import { createVfx } from './vfx.js'
import * as THREE from 'three'
import { ANY, BLOCKS, BOXES, CHUNK, H, ID, ORDER, SEEN, SIDES, STRIDE, SUN, TILE, W, WET_STRIDE, ROAM, above, at, brim, inside, offing, patch, walk } from '../world/land.js'
import { SEA, SIGN } from '../world/spot.js'
import { ONI, SKY } from '../world/island.js'
import { createBodies, shade } from './bodies.js'
import { drawSign } from './sign.js'
import { inner } from './pace.js'
import { S } from './settings.js'
import { chip, tileTexture } from './tiles.js'

/**
 * The place behind the eye, and the site's only scene: a block world to walk, mine and build in. One unit is one block.
 * land.worker.js makes it and works out every change. Only the chunks around the eye are here, as far as the render distance goes.
 */
const CLOUDS = SKY.y - 6   // how high the clouds hang: whoever stands on the island in the sky looks down on them
const THICK = 16, FOOT = SKY.y - 26, HID = SKY.y - 36, SEEN_FROM = SKY.y - 18   // how thick they are; where the island in the sky begins; from below HID nobody sees it, from SEEN_FROM on all of it: it would stand before the sun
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
  /** Whether something belongs to the island in the sky. */
  bool lofty(vec3 p) { return p.y > ${FOOT}.0 && distance(p.xz, vec2(${SKY.x}.0, ${SKY.z}.0)) < ${SKY.r + 32}.0; }
  bool hidden(vec3 p) { return uEye.y < ${HID}.0 && lofty(p); }
  vec3 haze(vec3 c, vec3 p) {
    float d = distance(p, uEye);
    if (uSunk > 1.5) return mix(vec3(0.95, 0.26, 0.03), c, exp(-d * 1.6)) * uShow;
    if (uSunk > 0.5) return mix(vec3(0.02, 0.12, 0.3) * (1.0 - 0.85 * uNight), c * vec3(0.45, 0.75, 1.0), exp(-d * 0.075)) * uShow;
    return mix(uHaze + glow((p - uEye) / max(d, 0.01)), c, exp(-pow(d / (165.0 - 75.0 * uRain), 2.0)) * (1.0 - smoothstep(uView * 0.68, uView * 0.98, distance(p.xz, uEye.xz)))) * uShow;
  }
  /** What the air makes of a colour at p. The island in the sky comes out of the blue as one rises to it. */
  vec3 far(vec3 c, vec3 p) {
    c = haze(c, p); float there = smoothstep(${HID}.0, ${SEEN_FROM}.0, uEye.y);
    return there < 1.0 && uSunk < 0.5 && lofty(p) ? mix(skyColor(normalize(p - uEye)) * uShow, c, there) : c;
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
  /** The way the sea slopes: five sizes of waves, each turned against the last so that no pattern shows. calm: how much is left of the small ones, which only flicker from afar. */
  vec2 swell(vec2 q, float t, float calm) {
    vec2 g = vec2(0.0); float k = 0.11;
    for (int o = 0; o < 5; o++) { float s = 0.2 * pow(2.1, float(o)); vec2 a = q * s + t * (0.25 + 0.2 * float(o)), b = q.yx * s - t * (0.3 + 0.15 * float(o)) + 31.7; g += k * (vec2(wave(a, 4096.0), wave(b, 4096.0)) + vec2(wave(b + 9.1, 4096.0), wave(a + 5.3, 4096.0)) - 1.0) * (o < 2 ? 1.0 : calm); q = mat2(0.8, 0.6, -0.6, 0.8) * q; k *= 1.08; }
    return g;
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
      if (uFine > 0.5 && tile == ${TILE.water} && vN.y > 0.5) {   // real water: small waves, the sky in it, and the sun
        vec2 p = vAt.xz; float t = uTime, calm = 1.0 / (1.0 + away * 0.03);
        vec2 g = swell(p, t, calm);   // once for both views: worked out twice, it was too much for some graphics drivers
        if (uSunk > 0.5) {   // from below: the sky through a round window, and beyond its rim only the deep
          vec3 look = normalize(vAt - uEye); float rim = smoothstep(0.6, 0.74, dot(look, normalize(vec3(g.x, 1.0, g.y))));
          vec3 sky = skyColor(look) * 1.25 + uBeam * 5.0 * pow(max(dot(normalize(look + vec3(g.x, 0.0, g.y) * 0.5), uRay), 0.0), 60.0);
          gl_FragColor = vec4(far(mix(vec3(0.016, 0.2, 0.3) * (uAmb + uBeam * 0.5), sky * vRaw.x, rim), vAt), 0.94);
          return;
        }
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(uEye - vAt), r = reflect(-v, n); r.y = abs(r.y);
        float sun = sunAt(vAt + vec3(0.0, 0.05, 0.0), vRaw.x), open = vRaw.x * vRaw.x, f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0), up = length(uRay);
        float slope = dot(g, uRay.xz + vec2(0.35, 0.2)) * 1.6, crest = smoothstep(0.1, 0.42, length(g)) * calm;   // the side of a wave that looks to the light is brighter, and light shines through its top: so one sees waves from straight above too
        vec3 body = vec3(0.01, 0.11, 0.15) * (uAmb * 1.5 * open + uBeam * 0.6 * sun * up) * clamp(1.0 - 3.2 * slope, 0.3, 2.6) + vec3(0.03, 0.3, 0.28) * uBeam * sun * up * crest * 0.35 + vec3(0.9, 0.5, 0.2) * 0.18 * pow(max(vRaw.y, 0.0), 2.4);
        vec2 q = (p + vec2(t * 1.1, 0.0) + r.xz * (${CLOUDS}.0 - vAt.y) / max(r.y, 0.05));   // the clouds of the sky, see below
        float cloud = smoothstep(0.52 - 0.24 * uRain, 0.68 - 0.24 * uRain, wave(q * 0.0125, 4096.0) * 0.6 + wave(q * 0.031 + 40.0, 4096.0) * 0.4) * smoothstep(0.05, 0.25, r.y);
        vec3 back = (mix(skyColor(r), vec3(0.95, 0.98, 1.0) * mix(1.0, 0.055, uNight) * (1.0 - 0.42 * uRain), 0.8 * cloud) + glow(r)) * open, light = uBeam * sun * (22.0 * pow(max(dot(r, uRay), 0.0), 500.0) + (0.6 + 0.7 * uNight) * pow(max(dot(r, uRay), 0.0), mix(28.0, 12.0, uNight)) * calm);
        back += uAmb * open * 0.9 * max(0.0, -slope); f = clamp(f + 0.35 * max(0.0, -slope), 0.0, 0.94);   // the sky lies on the backs of the waves, also from above
        gl_FragColor = vec4(far(mix(body, back, f) + light * (0.25 + f), vAt), clamp(0.42 + 0.58 * f + 0.25 * crest + dot(light, vec3(0.2)), 0.0, 1.0));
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
      float under = ${BRIM.toFixed(3)} - vAt.y;
      if (uFine > 0.5 && vSunk > 0.5 && under > 0.0) {   // light that the waves gather dances on the floor, and foam runs up the shore
        float open = vRaw.x * vRaw.x, net = ripple(vAt.xz * 7.0 + vAt.y * 3.0, uTime * 1.5) * (1.0 - smoothstep(25.0, 70.0, away));
        lit += c.rgb * uBeam * length(uRay) * net * (vN.y > 0.5 ? 1.5 : 0.5) * exp(-under * 0.16) * open;
        if (vN.y > 0.5 && under < 1.6) lit = mix(lit, vec3(0.85, 0.95, 1.0) * (uAmb * 1.3 + uBeam * 0.6) * open, 0.75 * smoothstep(0.5, 0.75, wave(vAt.xz * 2.2 + uTime * 0.25, 4096.0) * 0.6 + 0.4 * sin(uTime * 0.9 + wave(vAt.xz * 0.3, 4096.0) * 9.0)));
      }
      if (uSunk < 0.5 && vSunk > 0.5) {   // the sea swallows its floor: red first, and the more of it we look through
        if (uFine > 0.5) { vec3 d = normalize(vAt - uEye); float path = max(0.0, under) / sqrt(1.0 - 0.56 * (1.0 - d.y * d.y)); lit = mix(vec3(0.008, 0.085, 0.13) * (uAmb * 1.5 + uBeam * 0.6), lit, exp(-path * vec3(0.42, 0.17, 0.13))); }
        else lit = mix(vec3(0.01, 0.1, 0.17), lit, exp(min(0.0, -under) * 0.45));
      }
      gl_FragColor = vec4(far(lit, vAt), 1.0);
    #endif
  }`

let maker = null
/** The worker that makes the land. It may be asked for before there is a world to put it in; what it says first waits here. */
export const landMaker = () => {
  if (!maker) { maker = new Worker(new URL('./land.worker.js', import.meta.url), { type: 'module' }); maker.first = new Promise((ok, no) => { maker.onmessage = ok; maker.onerror = no }) }
  return maker
}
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
        if (uFine > 0.5 && side == 2 && tile == ${TILE.water}) { vec2 w = p.xz + uCorner.xz + vec2((across & 15) + 16 * (int(aFace.z) >> 7), int(aFace.z) & 31); p.y -= 0.035 + 0.035 * sin(uTime * 1.3 + w.x * 0.7 + w.y * 0.4) * cos(uTime * 0.9 + w.y * 0.8 - w.x * 0.3); }   // it laps
      #endif
      #ifdef WET
        if (tile == ${TILE.portal}) p -= N[side] * 0.5;
      #endif
      p += vec3((across & 15) + 16 * (int(aFace.z) >> 7), (int(aFace.y) & 63) + 2 * (int(aFace.z) & 32), int(aFace.z) & 31);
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
      #ifdef CASTS
        if (uEye.y < ${SEEN_FROM}.0 && lofty(vAt)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // nor does its shadow fall on the land
      #endif
      if (hidden(vAt)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`
  // one for all chunks: what changes from chunk to chunk is in the faces, so the card keeps its state, and three.js draws the near ones first
  const stuff = [false, true].map(wet => make(face, surface, { side: THREE.DoubleSide, transparent: wet, defines: wet ? { WET: 1 } : {} }))
  /** The same faces, only as something that stands in the light. */
  const caster = make(face, 'precision highp sampler2DArray; uniform sampler2DArray uTiles; varying vec3 vUv; void main() { if (texture(uTiles, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }', { side: THREE.DoubleSide, colorWrite: false, defines: { CASTS: 1 } })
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

  let clear = 1e9   // how far the land stands without a hole
  const told = new THREE.Vector3(1e9, 0, 0), waits = []   // what the worker knows of where the eye is; who waits for the land around it
  /** How far we see, in blocks. */
  const view = () => (S.view || (touch ? 6 : 10)) * 16 * (S.view ? 1 : inner.far)
  function follow(eye, asks = 0) { told.set(eye.x, view(), eye.z); worker.postMessage({ eye: eye.toArray(), range: view(), asks }) }
  function drop(key) {
    for (const m of chunks.get(key) || []) { group.remove(m); for (const g of m.userData.lists || [m.geometry]) g?.dispose(); const i = world.fresh.indexOf(m); if (i >= 0) world.fresh.splice(i, 1) }
    chunks.delete(key)
  }
  // ---- the open sea around it, out to the haze
  const APRON = 40, R = 480, ring = (y, out = 0) => {   // out: how far from the border it begins
    const shape = new THREE.Shape([[-R, -R], [W + R, -R], [W + R, W + R], [-R, W + R]].map(p => new THREE.Vector2(...p)))
    shape.holes.push(new THREE.Path([[-out, -out], [-out, W + out], [W + out, W + out], [W + out, -out]].map(p => new THREE.Vector2(...p))))
    return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2).translate(0, y, 0)
  }
  /** Four walls along the edge of the world, from y0 up to y1. Without the box's lid and floor: they would lie across every cave at that height. */
  const fence = (y0, y1) => { const g = new THREE.BoxGeometry(W + 2 * ROAM, y1 - y0, W + 2 * ROAM).translate(W / 2, (y0 + y1) / 2, W / 2); return g.setIndex([...g.index.array].filter((_, i) => i < 12 || i > 23)) }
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

  // ---- the sky: a square sun, and clouds
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), make('varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', /* glsl */ `
    ${common}
    varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
    const float STEPS = ${touch ? 6 : 11}.0;
    /** How thick a cloud is at p, h: from its foot 0 to its head 1. */
    float heap(vec2 p, float h) {
      p.x += uTime * 1.1; float big = soft(p * 0.0125) * 0.6 + soft(p * 0.031 + 40.0) * 0.4, need = 0.54 - 0.24 * uRain + 0.2 * h * h;
      if (big < need - 0.12) return 0.0;
      float fine = soft(p * 0.085 + vec2(h, -h) * 0.7) * 0.62 + soft(p * 0.21 + h * 1.6) * 0.38;
      return smoothstep(0.0, 0.16, big + (fine - 0.5) * 0.26 - need) * smoothstep(0.0, 0.1, h) * smoothstep(1.0, 0.8, h);
    }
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
      // the clouds: soft heaps with a flat foot. The look goes through their layer in a few steps and gathers what is in the way
      float low = ${CLOUDS}.0 - uEye.y, high = low + ${THICK}.0, into = max(d.y > 0.0 ? low / d.y : high / d.y, 0.0), out_ = d.y > 0.0 ? high / d.y : low / d.y;
      if (out_ > into && into < 900.0 && abs(d.y) > 0.012) {
        float len = min(out_ - into, 110.0) / STEPS, t = into + len * (0.25 + 0.5 * hash(gl_FragCoord.xy)), left = 1.0, day = 1.0 - uNight, dusk = smoothstep(0.42, 0.02, abs(uSun.y)) * (1.0 - uRain); vec3 sum = vec3(0.0);
        for (float i = 0.0; i < STEPS && left > 0.03; i++, t += len) {
          float h = (d.y * t - low) / ${THICK}.0; vec2 p = uEye.xz + d.xz * t; float dens = heap(p, h);
          if (dens < 0.01) continue;
          float a = 1.0 - exp(-dens * len * 0.42), lit = clamp(0.42 + 0.5 * h + 0.75 * (dens - heap(p + uSun.xz * 9.0, h + 0.22)), 0.0, 1.0);   // its head and the side to the sun are bright
          vec3 white = mix(vec3(0.6, 0.7, 0.86), vec3(1.05, 1.04, 1.02), lit); white = mix(white, vec3(1.0, 0.62, 0.45) * (0.5 + 0.65 * lit), dusk * 0.65) + vec3(0.35, 0.3, 0.2) * day * (1.0 - uRain) * pow(max(dot(d, uSun), 0.0), 10.0) * (1.0 - 0.6 * dens);
          sum += white * a * left; left *= 1.0 - a;
        }
        float shown = smoothstep(900.0, 300.0, into) * smoothstep(0.012, 0.09, abs(d.y)); c = mix(c, c * left + sum * mix(1.0, 0.055, uNight) * (1.0 - 0.42 * uRain), shown);
      }
      gl_FragColor = vec4(mix(c, uSunk > 1.5 ? vec3(0.95, 0.26, 0.03) : vec3(0.02, 0.12, 0.3) * (1.0 - 0.85 * uNight), min(uSunk, 1.0)) * uShow, 1.0);
    }`, { side: THREE.BackSide, depthWrite: false }))
  sky.frustumCulled = false
  sky.renderOrder = -1
  group.add(sky, spread(ring(FLOOR + 1, APRON), TILE.sand, false), spread(ring(BRIM), TILE.water, true))
  /** The bed of our sea goes on beyond the border, as high as it is there, and then slopes to the one far out; under it a wall closes the side of the last blocks. */
  function apron() {
    const rim = [], at = [], index = [], bands = [0, 0, 1, 3, 7, 14, 25, APRON]
    for (let s = 0; s < 4; s++) for (let i = 0; i < W; i++) rim.push(s === 0 ? [i, 0] : s === 1 ? [W, i] : s === 2 ? [W - i, W] : [0, W - i])
    const high = rim.map(([x, z]) => { const a = Math.min(W - 1, x), b = Math.min(W - 1, z); let y = SEA; while (y > 0 && (c => BLOCKS[c].soft || BLOCKS[c].plant || BLOCKS[c].see)(world.get(a, y, b))) y--; return y + 1 })
    const low = high.map((h, i) => Math.min(h, high.at(i - 1), high[(i + 1) % high.length]))   // never over the edge of the last block
    bands.forEach((d, b) => rim.forEach(([x, z], i) => { const k = (W / 2 + d) / (W / 2), t = d / APRON, e = t * t * (3 - 2 * t); at.push(W / 2 + (x - W / 2) * k, b ? (low[i] - 0.01) * (1 - e) + (FLOOR + 1) * e + 0.35 * Math.sin(x * 0.31 + z * 0.17 + d) * Math.min(1, d / 7) * (1 - e) : 0, W / 2 + (z - W / 2) * k) }))
    const n = rim.length
    for (let b = 0; b + 1 < bands.length; b++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [p, q, r, s] = [b * n + i, b * n + j, b * n + n + i, b * n + n + j]; index.push(p, q, r, q, s, r) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index)
    const m = spread(g, TILE.sand, false); group.add(m); world.fresh.push(m)
  }
  // ---- the border: nobody gets any farther. The sea goes on behind it; only who touches it sees a breath of light
  const border = new THREE.Mesh(fence(-64, H + 160), make('varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', /* glsl */ `
    ${common}
    varying vec3 vAt;
    void main() {
      if (abs(vAt.y - ${((H + 96) / 2).toFixed(1)}) > ${((H + 160 + 64) / 2 - 0.1).toFixed(1)}) discard;
      float near = 1.0 - smoothstep(0.6, 4.5, distance(vAt, uEye));
      if (near < 0.01) discard;
      gl_FragColor = vec4(vec3(0.13, 0.72, 0.95) * uShow, near * near * 0.16);
    }`, { side: THREE.DoubleSide, transparent: true, depthWrite: false }))
  border.frustumCulled = false; border.renderOrder = 4
  group.add(border)

  const vfx = createVfx({ group, make, few: touch })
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

  // ---- the cloud of light that winds around Onigashima, from the horns down to the tip of the rock: puffs that drift along it and lick upward like flames. The graphics card moves them, all in one call
  const puffs = (n, ball, way, dark, light, bright) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1)
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => i % 4 ? Math.random() : i / 4 / n), 4)); g.instanceCount = n
    g.boundingSphere = ball
    const m = new THREE.Mesh(g, make(/* glsl */ `
      attribute vec4 aSeed;   // x: where on the way, 0 at the top; the rest by chance
      varying vec2 vUv; varying vec3 vPuff, vAt;
      void main() {
        ${way}
        vec4 eye = viewMatrix * at; eye.xy += position.xy * size * step(0.01, body) * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * eye;
      }`, common => /* glsl */ `
      ${common}
      varying vec2 vUv; varying vec3 vPuff, vAt;
      void main() {
        vec2 q = (floor((vUv * 0.5 + 0.5) * 8.0) + 0.5) / 4.0 - 1.0;   // eight pixels wide, like everything here
        float lump = fract(sin(dot(floor(q * 4.0) + floor(vPuff.z * 90.0), vec2(12.9898, 78.233))) * 43758.5453), d = length(q) + lump * 0.3;
        if (d > 1.05) discard;
        vec3 c = mix(mix(${dark}, ${light}, clamp(1.05 - d + 0.3 * q.y, 0.0, 1.0)), ${bright}, vPuff.x * (0.55 + 0.45 * lump));
        gl_FragColor = vec4(far(c, vAt), vPuff.y * mix(0.5, 0.8, vPuff.x) * smoothstep(1.05, 0.65, d));
      }`, { transparent: true, depthWrite: false }))
    m.renderOrder = 2; group.add(m); return m
  }
  const halo = puffs(touch ? 1500 : 3000, new THREE.Sphere(new THREE.Vector3(0, -5, 0), 42), /* glsl */ `
        float s = pow(fract(aSeed.x + uTime * 0.0035), 0.86), life = fract(aSeed.y + uTime * (0.12 + 0.1 * aSeed.z)), core = step(0.62, aSeed.w);
        float a = s * 26.7 + 2.4, far = s < 0.26 ? mix(37.0, 43.0, smoothstep(0.0, 0.26, s)) : mix(43.0, 7.0, pow((s - 0.26) / 0.74, 1.25));
        float body = smoothstep(0.0, 0.03, s) * smoothstep(1.0, 0.95, s) * smoothstep(-0.92, -0.45, sin(s * 41.0 + 1.0) + 0.35 * sin(s * 97.0));   // it breaks off here and there, and thins out before it does
        float lick = max(0.0, sin(s * 190.0 + uTime * 0.7) * 0.6 + sin(s * 83.0 - uTime * 0.4) * 0.6);
        float size = mix(1.35, 0.8, core) * (0.55 + 0.65 * aSeed.z) * (0.4 + 0.6 * body) * (1.15 - 0.55 * life);
        vec3 p = vec3(cos(a), 0.0, sin(a)) * (far + (aSeed.z - 0.5) * mix(1.6, 0.5, core));
        p.y = mix(3.0, -21.0, s) + (aSeed.w - 0.5) * 1.1 + sin(a * 2.0 + uTime * 0.25) * 0.5 + (1.0 - core) * life * (0.8 + 2.6 * lick);
        vec4 at = modelMatrix * vec4(p, 1.0); vAt = p + vec3(${ONI.x}.5, ${ONI.y}.0, ${ONI.z}.5); vUv = position.xy; vPuff = vec3(core, body * smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.6, life), aSeed.y);`, 'vec3(0.13, 0.06, 0.42)', 'vec3(0.42, 0.27, 1.0)', 'vec3(0.95, 0.72, 1.75)'); halo.position.set(ONI.x + 0.5, ONI.y, ONI.z + 0.5)
  // ---- the wind that carries people up to the island in the sky: white wisps that wind upward
  const rise = SKY.y - SEA + 4, gale = puffs(touch ? 260 : 520, new THREE.Sphere(new THREE.Vector3(0, rise / 2, 0), rise / 2 + 4), /* glsl */ `
        float s = fract(aSeed.x + uTime * (0.07 + 0.05 * aSeed.z)), life = fract(aSeed.y + uTime * 0.3), core = step(0.7, aSeed.w), body = smoothstep(0.0, 0.05, s) * smoothstep(1.0, 0.93, s);
        float a = s * 34.0 + floor(aSeed.y * 3.0) * 2.0944 + aSeed.z * 0.7, size = mix(0.5, 0.26, core) * (0.6 + aSeed.z);
        vec3 p = vec3(cos(a) * (1.7 + aSeed.w * 0.8), s * ${rise.toFixed(1)}, sin(a) * (1.7 + aSeed.w * 0.8));
        vec4 at = modelMatrix * vec4(p, 1.0); vAt = p + vec3(${SKY.lift.x}.5, ${SEA}.0, ${SKY.lift.z}.5); vUv = position.xy; vPuff = vec3(core, smoothstep(2.0, 7.0, distance(vAt, uEye)) * body * smoothstep(0.0, 0.15, life) * smoothstep(1.0, 0.6, life), aSeed.y);`, 'vec3(0.62, 0.78, 0.95)', 'vec3(0.92, 0.97, 1.0)', 'vec3(1.25, 1.12, 0.7)'); gale.position.set(SKY.lift.x + 0.5, SEA, SKY.lift.z + 0.5)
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

  const outside = offing(() => world.land.blocks)
  /** Light in a cell as a colour. */
  function light(x, y, z) {
    x = Math.max(0, Math.min(W - 1, x)); z = Math.max(0, Math.min(W - 1, z)); if (!world.land || !inside(x, y, z)) return [1, 1, 1]
    const c = at(x, y, z), s = (world.land.sky[c] / 15) ** 2, l = (world.land.lamp[c] / 15) ** 2.4, [r, g, b] = world.tint
    return [s * r + 1.25 * l + 0.03, s * 0.97 * g + 0.72 * l + 0.03, s * 0.9 * b + 0.32 * l + 0.03].map(v => Math.max(v, v + (1 - (1 - Math.min(v, 1)) ** 4 - v) * uniforms.uBright.value * 0.6))
  }

  const world = {
    vfx,
    fresh: [...vfx.all, sky, outline, cracks, specks, halo, gale, bodies.mesh, ...group.children.filter(m => m.geometry.type === 'ShapeGeometry')],   // not yet known to the graphics card
    group, uniforms, outline, cracks, bodies, make, burst, light, sign, sheet,
    tint: [1, 1, 1],   // the colour of the light from above, by the hour
    /** While the shadows are drawn everything wears another material. way: to the light; nothing when it is over. */
    casting(way) {
      if (way) pick(side => way.getComponent(side >> 1) * (side & 1 ? -1 : 1) <= 0, false); else aim()   // the light first meets what looks to it, and never what is hidden
      for (const m of [bodies.mesh, ...[...chunks.values()].map(c => c[0])]) { const o = m.material; if (way) { m.userData.lit = o; m.material = m.userData.shadow } else m.material = m.userData.lit }
    },
    paper: null,   // the map as a canvas
    hung: true,
    lone: [sign, halo, gale],   // things without haze of their own: gone where the land is gone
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
    get(x, y, z) { return inside(x, y, z) ? world.land.blocks[at(x, y, z)] : outside(x, y, z) },
    /** Whether it is part of what was built on the island: that stays. */
    built: (x, y, z) => inside(x, y, z) && !!world.land.built[at(x, y, z)],
    /** Changes blocks: [[x, y, z, id], ...], close together. We bump into them at once and see them a blink later. */
    set(cells) {
      cells = cells.filter(([x, y, z]) => inside(x, y, z))
      for (const [x, y, z, id] of cells) world.land.blocks[at(x, y, z)] = id
      worker.postMessage(cells)
      if (sign.visible && cells.some(([x, y, z]) => z === SIGN.z - 1 && x >= SIGN.x && x < SIGN.x + SIGN.w && y >= Math.floor(SIGN.y) && y < SIGN.y + SIGN.h)) sign.visible = false   // nothing left to hang on
      world.changed?.(cells)
      for (const [x, , z] of cells) { old.add(x + z * W); if (z + 1 < W) old.add(x + z * W + W) }   // its shade reaches the next one south
    },
    /** Resolves when all the land around a place is there. */
    around: eye => new Promise(done => { waits.push(done); follow(eye, waits.length) }),
    /** dt: seconds since the last frame, eye: the camera in blocks. */
    update(time, dt, eye, show, height) {
      uniforms.uTime.value = time
      uniforms.uShow.value = show
      uniforms.uEye.value.copy(eye)
      { const { uView } = uniforms, far = Math.min(view(), Math.max(40, clear)); uView.value = far < uView.value ? Math.max(far, uView.value - 400 * dt) : Math.min(far, uView.value + 90 * dt) }   // the haze steps back as the land comes, so nobody sees a hole
      if (old.size) { const g = world.above.getContext('2d'); let n = 400; for (const c of old) { g.fillStyle = `rgb(${above(world.land.blocks, c % W, Math.floor(c / W))})`; g.fillRect(c % W, Math.floor(c / W), 1, 1); old.delete(c); if (!--n) break } }   // who comes in brings thousands of changes: all at once would stop the picture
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
  const worker = landMaker(), old = new Set()   // old: columns of the map that have changed
  /** Resolves once there is land to stand on. */
  world.ready = new Promise((ready, fail) => {
    const hear = ({ data: { chunks = [], gone, settled, map, light, hole, ...land } }) => {
      if (hole !== undefined) { clear = hole; return }
      gone?.forEach(drop)
      for (const c of chunks) show(c.key, c)
      for (let i = 0; i < settled; i++) waits[i]()
      if (map) {
        world.land = land
        world.above = Object.assign(document.createElement('canvas'), { width: W, height: W })
        world.above.getContext('2d').putImageData(new ImageData(map, W, W), 0, 0)
        hang(); apron()
        ready()
      } else for (const l of light || []) patch(world.land, l.box, l)
    }
    worker.first.then(hear, e => fail(new Error(`The world could not be made: ${e.message}`)))
    worker.onmessage = hear   // nothing more comes before it is told where the eye is
  })
  return world
}
