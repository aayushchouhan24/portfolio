// The bodies of magic: things with a volume, which one can walk around. Tubes that wind (fire, lightning, a storm, a dragon), balls (fire, a black hole, a shock), signs that lie or stand in the air, and swords of light. What the powers are made of; vfx.js has the puffs and sparks around them.
import * as THREE from 'three'

const { PI, random, sin, cos, min, max, hypot } = Math, rnd = (a, b) => a + random() * (b - a)
export const FLAME = 0, BOLT = 1, FUNNEL = 2, SHADOW = 3, CRESCENT = 4, LIGHT = 5, DRAGON = 6
export const FIREBALL = 0, VOID = 1, SHOCK = 2, PLASMA = 3
export const SWIRL = 0, RUNE = 1, GLASS = 2
const N3 = /* glsl */ `
  float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.0), f.x), f.y), f.z); }
  float f3(vec3 p) { return n3(p) * 0.58 + n3(p * 2.2 + 5.1) * 0.29 + n3(p * 4.7 + 9.7) * 0.13; }`
const HEART = 'vec3 vc_(vec3 c) { float m = max(0.01, max(c.r, max(c.g, c.b))); return mix(c / m, vec3(1.0), 0.62 * min(1.0, m)) * 1.5 * min(1.0, m); }'   // the hottest part: nearly white, but still of its own colour
const NEAR = /* glsl */ `float near_ = 0.06 + 0.94 * smoothstep(0.7, 4.5, distance(vAt, uEye)); add *= near_; cover *= near_; if (add + cover < 0.005) discard; c *= 1.35 / max(1.35, max(c.r, max(c.g, c.b))); add = min(add, 1.15); cover = max(cover, min(0.92, add * 0.72)); /* layers of one colour must stay that colour, not add up to white */ gl_FragColor = vec4(far(c, vAt) * add, min(cover, 1.0));`   // right before our eyes it must not blind us
const GONE = 'if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }'

/** Round the way it goes and along it: x, y on a circle, z from its beginning to its end; closer together at the end, where a head may be. */
function hose(round, along) {
  const g = new THREE.BufferGeometry(), pos = [], index = []
  for (let j = 0; j <= along; j++) for (let i = 0; i <= round; i++) { const a = i / round * 2 * PI; pos.push(cos(a), sin(a), 1 - (1 - j / along) ** 1.35) }
  for (let j = 0; j < along; j++) for (let i = 0; i < round; i++) { const a = i + j * (round + 1), b = a + round + 1; index.push(a, b, a + 1, b, b + 1, a + 1) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); return g
}
/** A sword along z, its point at 1: a blade with an edge on both sides, a guard and a grip. */
function steel() {
  const tris = [], tri = (...p) => tris.push(...p.flat()), ring = [[0.07, 0], [0, 0.022], [-0.07, 0], [0, -0.022]]
  ring.forEach(([x, y], i) => { const [X, Y] = ring[(i + 1) % 4]; tri([x, y, 0], [X, Y, 0], [X * 0.8, Y, 0.78]); tri([x, y, 0], [X * 0.8, Y, 0.78], [x * 0.8, y, 0.78]); tri([x * 0.8, y, 0.78], [X * 0.8, Y, 0.78], [0, 0, 1]) })
  for (const [w, h, d, z] of [[0.24, 0.035, 0.045, -0.02], [0.028, 0.028, 0.2, -0.14], [0.05, 0.05, 0.05, -0.26]]) { const b = new THREE.BoxGeometry(w * 2, h * 2, d * 2).toNonIndexed().getAttribute('position'); for (let i = 0; i < b.count; i++) tris.push(b.getX(i), b.getY(i), b.getZ(i) + z) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); return g
}

/** pool: how vfx.js makes many of one thing. now(): the clock of the shaders. few: on a phone. */
export function createMagic({ pool, now, few }) {
  const tubes = pool(few ? 44 : 110, hose(few ? 10 : 16, few ? 48 : 84), ['aFrom', 'aU', 'aV', 'aForm', 'aTint'], /* glsl */ `
    // aFrom: where, when. aU: its way, how long it lasts. aV: how fast it goes, which. aForm: how wide at first and at last, how wide it winds, how often. aTint: its light, chance
    varying vec3 vAt, vN; varying vec4 vC, vLook; varying vec2 vRound; ${N3}
    vec3 X, Y, Z; float t, k, kind, seed;
    vec3 path(float s) {
      if (kind > 3.5 && kind < 4.5) { float a = (s - 0.5) * 2.7; vec3 f = normalize(aV.xyz + vec3(0.0001)); return aU.xyz * sin(a) + f * length(aU.xyz) * 0.62 * cos(a); }
      vec3 p = aU.xyz * s; float wind = aForm.z, a = aForm.w * 6.2832 * s + seed * 6.2832;
      if (kind > 0.5 && kind < 1.5) { float st = floor(t * 24.0) + seed * 60.0, l = length(aU.xyz), e = sin(min(1.0, s * 6.0) * 1.57) * sin(min(1.0, (1.0 - s) * 6.0) * 1.57); vec2 j = vec2(n3(vec3(s * l * 0.55, st, 1.0)), n3(vec3(s * l * 0.55, st, 9.0))) - 0.5, q = vec2(n3(vec3(s * l * 2.1, st, 4.0)), n3(vec3(s * l * 2.1, st, 14.0))) - 0.5; return p + (X * (j.x * 2.4 + q.x * 0.8) + Z * (j.y * 2.4 + q.y * 0.8)) * wind * e; }
      if (kind > 1.5 && kind < 2.5) return p + (X * sin(s * 5.0 + t * 4.0 + seed * 6.0) + Z * cos(s * 4.0 + t * 3.3)) * wind * s;
      if (kind > 5.5) { wind *= 1.0 - 0.45 * s * s; a -= t * 2.2; } else a += t * 5.0 * sign(aForm.w + 0.001);
      return p + (X * cos(a) + Z * sin(a)) * wind * (kind > 5.5 ? 1.0 : smoothstep(0.0, 0.25, s));
    }
    void main() {
      t = uTime - aFrom.w; k = t / aU.w; kind = aV.w; seed = aTint.w; ${GONE}
      Y = normalize(aU.xyz + vec3(0.0001)); X = normalize(cross(Y, abs(Y.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))); Z = cross(X, Y);
      float s = position.z, at = s, wide; bool arc = kind > 3.5 && kind < 4.5, beast = kind > 5.5;
      if (beast) { float head = min(1.0, k * 1.9), tail = smoothstep(0.62, 1.0, k); at = mix(max(tail, head - 0.62), head, s); }
      vec3 c = path(at), d = normalize(path(min(1.0, at + 0.012)) - path(at - 0.012) + vec3(0.00001)), side = normalize(cross(d, abs(d.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), up = cross(side, d); vec2 q = position.xy;
      if (arc) { vec3 f = normalize(aV.xyz + vec3(0.0001)); up = normalize(c); side = normalize(cross(f, aU.xyz)); wide = aForm.x * pow(sin(s * 3.1416), 0.7) * (1.0 - smoothstep(0.7, 1.0, k)); q = vec2(q.y * 0.16, q.x > 0.0 ? q.x * 0.35 : q.x * aForm.y); }
      else {
        wide = mix(aForm.x, aForm.y, at); float n = f3(vec3(q * 1.4, s * length(aU.xyz) * 0.5 - t * 7.0 + seed * 20.0));
        if (kind < 0.5) wide *= (0.55 + 0.9 * n) * smoothstep(0.0, 0.08, s) * (1.0 - 0.75 * smoothstep(0.82, 1.0, s));
        else if (kind < 1.5) wide *= (1.0 - k) * (0.6 + 0.8 * h3(vec3(floor(t * 24.0), seed, 1.0)));
        else if (kind < 2.5) wide *= (0.8 + 0.4 * n) * smoothstep(0.0, 0.18, k) * (1.0 + 0.5 * smoothstep(0.75, 1.0, k));
        else if (kind < 3.5) wide *= (0.7 + 0.6 * n) * (1.0 - s * 0.85) * sin(min(1.0, k * 5.0) * 1.57) * (1.0 - smoothstep(0.75, 1.0, k));
        else if (beast) {   // from its thin tail over the back to the skull; the jaws stand open, two horns lean back
          float b = 1.0 - s; wide *= smoothstep(0.0, 0.55, s) * (0.86 + 0.14 * sin(s * 150.0)); float skull = exp(-pow((b - 0.045) / 0.022, 2.0)), snout = smoothstep(0.034, 0.0, b); wide *= 1.0 + 0.85 * skull - 0.62 * snout;
          if (b < 0.04) q.y = q.y + sign(q.y) * 1.15 * snout; float back = max(0.0, q.y); q.y += 0.55 * pow(back, 9.0) * (0.5 + 0.5 * sin(s * 150.0)) * smoothstep(0.06, 0.1, b);
          float horn = exp(-pow((b - 0.066) / 0.010, 2.0)) * smoothstep(0.72, 1.0, abs(dot(normalize(position.xy), normalize(vec2(sign(position.x) * 0.55, 0.83))))) * step(0.0, position.y); q += normalize(position.xy) * horn * 2.3;
        } else wide *= sin(min(1.0, k * 6.0) * 1.57) * (1.0 - smoothstep(0.6, 1.0, k));
      }
      vec3 out_ = side * q.x + up * q.y, p = aFrom.xyz + c + out_ * wide + (arc || kind > 1.5 && kind < 2.5 ? aV.xyz * t : vec3(0.0));
      vN = normalize(out_ + vec3(0.00001)); vAt = p; vRound = position.xy; vC = aTint; vLook = vec4(k, t, kind, at); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
    }`, common => /* glsl */ `
    ${common} ${N3} ${HEART}
    varying vec3 vAt, vN; varying vec4 vC, vLook; varying vec2 vRound;
    void main() {
      float k = vLook.x, t = vLook.y, kind = vLook.z, s = vLook.w, seed = vC.w, add, cover; vec3 d = normalize(uEye - vAt), c = vC.rgb; float face = abs(dot(normalize(vN), d)), rim = 1.0 - face;
      if (kind < 0.5) {   // fire that streams: white at its heart, torn at its edge
        float n = f3(vec3(vRound * 1.5, s * 9.0 - t * 9.0 + seed * 20.0)), body = face * 1.35 - n * 0.95 + 0.22 - k * k * 0.9; if (body < 0.0) discard;
        c = mix(vC.rgb * 0.45, vC.rgb, smoothstep(0.0, 0.35, body)); c = mix(c, vc_(vC.rgb), smoothstep(0.7, 1.45, body)); add = smoothstep(0.0, 0.2, body) * 0.85; cover = add * 0.55;
      } else if (kind < 1.5) { add = pow(face, 1.3) * 1.5; c = mix(c, vec3(3.4), smoothstep(0.45, 0.85, face)); cover = add * 0.4; }
      else if (kind < 2.5) {   // a storm: bands that race around it
        float a = atan(vRound.y, vRound.x), turn = t * 9.0 + seed * 6.0; vec2 w = vec2(cos(a + s * 7.0 - turn), sin(a + s * 7.0 - turn)); float n = f3(vec3(w * 1.7, s * 5.0 - t * 1.5)), band = smoothstep(0.42, 0.7, n + 0.12 * sin(s * 26.0 - t * 6.0 + a * 2.0));
        float fade = smoothstep(0.0, 0.15, k) * (1.0 - smoothstep(0.7, 1.0, k)) * smoothstep(1.0, 0.75, s); cover = (band * 0.8 + 0.12) * fade * (0.55 + 0.45 * rim); c *= (0.45 + 0.9 * n) * (0.4 + 0.75 * clamp(dot(uAmb + uBeam * 0.6, vec3(0.4)), 0.25, 1.2)); add = cover;
      } else if (kind < 3.5) { float n = f3(vec3(vRound * 1.6, s * 7.0 - t * 3.0)); cover = smoothstep(0.1, 0.5, face + n * 0.4) * (1.0 - smoothstep(0.8, 1.0, k)); add = 1.0; c = vC.rgb * (pow(rim, 2.2) * 1.5 + smoothstep(0.62, 0.8, n) * 0.6) * cover; }
      else if (kind < 4.5) {   // a blade of air or sand: bright at its edge, behind it all that it drags along
        float edge = vRound.x, n = f3(vec3(s * 12.0, edge * 2.5 + t * 6.0, seed * 9.0)), life = 1.0 - smoothstep(0.65, 1.0, k); add = (smoothstep(-0.1, 1.0, edge) * 1.5 + smoothstep(-1.0, 0.6, edge) * n * 0.9) * life; c = mix(c, vc_(vC.rgb), smoothstep(0.75, 1.0, edge)); cover = min(1.0, add) * 0.65;
      } else if (kind < 5.5) { float n = f3(vec3(vRound * 2.0, s * 14.0 - t * 16.0)); add = (pow(face, 1.5) * (0.75 + 0.6 * n) + pow(rim, 3.0) * 0.4) * (1.0 - smoothstep(0.7, 1.0, k)); c = mix(c, vc_(vC.rgb), smoothstep(0.7, 1.1, face * (0.7 + 0.5 * n))); cover = add * 0.35; }
      else {   // a dragon of flames: scales that glow between, and a burning back
        float a = atan(vRound.y, vRound.x), n = f3(vec3(vRound * 2.0, s * 26.0 - t * 5.0)), row = s * 190.0, scale = abs(sin(a * 5.0 + floor(row) * 1.57)) * (1.0 - fract(row) * 0.7), gone = smoothstep(0.7, 1.0, k); if (n < gone * 0.9) discard;
        c = mix(vC.rgb * 0.22, vC.rgb * 1.25, smoothstep(0.35, 0.95, scale * (0.5 + n))) + vC.rgb * pow(rim, 2.0) * 1.3 + vec3(1.6, 1.9, 2.4) * smoothstep(0.75, 1.0, vRound.y) * n; if (s > 0.0 && n < gone * 0.9 + 0.12) c = vec3(3.0); add = 1.0; cover = 1.0;
      }
      ${NEAR}
    }`, 3)
  const balls = pool(few ? 24 : 60, new THREE.IcosahedronGeometry(1, few ? 5 : 9), ['aFrom', 'aTo', 'aForm', 'aTint'], /* glsl */ `
    // aFrom: where, when. aTo: to where, how long. aForm: how large at first and at last, which. aTint: its light, chance
    varying vec3 vAt, vN, vOwn; varying vec4 vC; varying vec3 vLook; ${N3}
    void main() {
      float t = uTime - aFrom.w, k = t / aTo.w, kind = aForm.z; ${GONE}
      float size = mix(aForm.x, aForm.y, kind > 0.5 && kind < 1.5 ? sin(min(1.0, k * 2.2) * 1.57) : 1.0 - pow(1.0 - k, 3.0)); if (kind > 0.5 && kind < 1.5) size *= 1.0 - smoothstep(0.9, 1.0, k);
      vec3 p = position; if (kind < 0.5) p *= 0.72 + 0.62 * f3(position * 2.1 + vec3(aTint.w * 30.0, -t * 2.4, 0.0)); else if (kind > 2.5) p *= 0.9 + 0.2 * n3(position * 4.0 + t * 9.0);
      vAt = mix(aFrom.xyz, aTo.xyz, k) + p * size; vN = normalize(position); vOwn = position; vC = aTint; vLook = vec3(k, t, kind); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vAt, 1.0);
    }`, common => /* glsl */ `
    ${common} ${N3} ${HEART}
    varying vec3 vAt, vN, vOwn; varying vec4 vC; varying vec3 vLook;
    void main() {
      float k = vLook.x, t = vLook.y, kind = vLook.z, add, cover; vec3 d = normalize(uEye - vAt), c = vC.rgb; float face = abs(dot(normalize(vN), d)), rim = 1.0 - face;
      if (kind < 0.5) { float n = f3(vOwn * 2.6 + vec3(vC.w * 30.0, -t * 2.4, 0.0)), heat = 1.35 - n * 1.25 - k * 1.05; if (heat < -0.25) discard; c = mix(vec3(0.05, 0.045, 0.05), vC.rgb, smoothstep(-0.05, 0.4, heat)); c = mix(c, vc_(vC.rgb), smoothstep(0.65, 1.25, heat)); add = smoothstep(-0.25, 0.0, heat) * smoothstep(0.0, 0.35, face + 0.1) * (1.0 - smoothstep(0.7, 1.0, k)); cover = add * 0.85; }
      else if (kind < 1.5) { cover = 1.0; add = 1.0; c = vC.rgb * (pow(rim, 5.0) * 3.2 + pow(rim, 1.6) * 0.12 * f3(vOwn * 3.0 + t)); }   // nothing comes out of it but the light that runs round it
      else if (kind < 2.5) { float n = f3(vOwn * 5.0 + vC.w * 20.0); add = pow(rim, 2.6) * (0.5 + n) * pow(1.0 - k, 1.6) * 1.8; cover = add * 0.12; }
      else { float n = f3(vOwn * 4.0 + vec3(0.0, t * 3.0, vC.w * 20.0)), vein = smoothstep(0.07, 0.0, abs(n - 0.5)); add = (vein * 1.1 + pow(rim, 2.0) * 0.8 + 0.07) * (1.0 - smoothstep(0.7, 1.0, k)); c = mix(c, vc_(vC.rgb), vein * 0.7); cover = add * 0.3; }
      ${NEAR}
    }`, 3)
  const signs = pool(few ? 16 : 36, new THREE.PlaneGeometry(2, 2), ['aFrom', 'aU', 'aV', 'aTint'], /* glsl */ `
    // aFrom: where, when. aU, aV: its two halves; how long, which. aTint: its light, chance
    varying vec3 vAt; varying vec2 vUv; varying vec4 vC; varying vec3 vLook;
    void main() { float t = uTime - aFrom.w, k = t / aU.w; ${GONE} vAt = aFrom.xyz + aU.xyz * position.x + aV.xyz * position.y; vUv = position.xy; vC = aTint; vLook = vec3(k, t, aV.w); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vAt, 1.0); }`, common => /* glsl */ `
    ${common} ${N3} ${HEART}
    varying vec3 vAt; varying vec2 vUv; varying vec4 vC; varying vec3 vLook;
    float ring(float r, float at, float w) { return smoothstep(w, w * 0.3, abs(r - at)); }
    float star(vec2 p, float n, float turn, float size) { float a = atan(p.y, p.x) + turn, q = 6.2832 / n, b = mod(a, q) - q * 0.5; return ring(length(p) * cos(b) , size * cos(q * 0.5), 0.012); }
    void main() {
      float k = vLook.x, t = vLook.y, kind = vLook.z, r = length(vUv), a = atan(vUv.y, vUv.x), add, cover = 0.0; vec3 c = vC.rgb; if (r > 1.0) discard; float life = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.75, 1.0, k));
      if (kind < 0.5) {   // all runs in along a spiral, faster and hotter towards the middle
        float turn = a * 1.0 + 5.5 * log(r + 0.04) + t * 7.0; vec2 w = vec2(cos(turn), sin(turn)); float n = f3(vec3(w * 1.8, r * 5.0 + t * 4.0)), arm = smoothstep(0.32, 0.8, n) ; add = arm * smoothstep(1.0, 0.45, r) * smoothstep(0.1, 0.26, r) * life * (0.5 + 1.5 * smoothstep(0.75, 0.2, r)); c = mix(c, c * 0.4 + vec3(2.0, 1.5, 2.2), smoothstep(0.42, 0.18, r) * arm); cover = smoothstep(1.0, 0.3, r) * life * 0.6;
      } else if (kind < 1.5) {   // a circle of signs, which draws itself
        float drawn = step(fract((a + 3.1416) / 6.2832 + vC.w), k * 5.0), ticks = step(0.5, fract(a * 11.459 + t * 0.6)) * ring(r, 0.86, 0.035), cell = floor((a - t * 0.5) * 3.8197), glyph = step(0.45, h3(vec3(cell, floor(r * 34.0), floor(fract((a - t * 0.5) * 3.8197) * 6.0)))) * ring(r, 0.73, 0.055) * step(0.15, fract((a - t * 0.5) * 3.8197));
        float leaf = 0.0; vec2 p = vUv; float b = atan(p.y, p.x) + t * 0.35; float heart = 0.36 * (0.72 + 0.28 * abs(sin(b * 2.0)) + 0.14 * abs(cos(b * 4.0))) * smoothstep(0.02, 0.35, abs(sin(b * 2.0))); leaf = smoothstep(0.02, 0.0, abs(r - heart));
        add = (ring(r, 0.96, 0.022) + ring(r, 0.62, 0.016) + ticks * 0.8 + glyph * 0.9 + star(vUv, 4.0, t * 0.5, 0.62) + star(vUv, 4.0, t * 0.5 + 0.785, 0.62) + leaf * 1.2) * drawn + 0.10 * smoothstep(1.0, 0.0, r) + 0.25 * smoothstep(0.12, 0.0, abs(r - 0.96)); add *= life * 1.15; cover = add * 0.15;
      } else {   // the air breaks like glass, from one point outward
        vec2 p = vUv * 5.0 + vC.w * 30.0, i = floor(p), f = fract(p); float one = 9.0, two = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h3(vec3(i + g, 1.0)), h3(vec3(i + g, 7.0))); float l = length(g + o - f); if (l < one) { two = one; one = l; } else if (l < two) two = l; }
        float open = 1.0 - pow(1.0 - min(1.0, k * 4.5), 2.0), crack = smoothstep(0.09, 0.0, two - one), ray = smoothstep(0.08, 0.0, abs(fract(a * 1.7507 + n3(vec3(vUv * 4.0, vC.w * 9.0)) * 0.5) - 0.5) * r); add = (crack * (1.2 - r) + ray * 0.5 + smoothstep(0.3, 0.0, r) * 0.45 * (1.0 - k)) * step(r, open) * (1.0 - smoothstep(0.45, 1.0, k)) * 1.6; c = mix(c, vec3(2.8), crack * 0.6); cover = min(0.5, add * 0.4);
      }
      ${NEAR}
    }`, 3)
  const swords = pool(few ? 14 : 40, steel(), ['aFrom', 'aTo', 'aForm', 'aTint'], /* glsl */ `
    // aFrom: where it waits, when. aTo: where it strikes, how long. aForm: how large, how long it waits, how long it flies, chance. aTint: its light
    varying vec3 vAt, vOwn; varying vec4 vC; varying vec3 vLook;
    void main() {
      float t = uTime - aFrom.w, k = t / aTo.w; ${GONE}
      float wait = aForm.y, go = clamp((t - wait) / aForm.z, 0.0, 1.0), turn = smoothstep(0.25, 0.95, t / wait), size = aForm.x * sin(min(1.0, t / 0.16) * 1.57); vec3 way = aTo.xyz - aFrom.xyz, d = normalize(way);
      vec3 z = normalize(mix(vec3(0.0, 1.0, 0.0), d, turn) + vec3(0.0001)), x = normalize(cross(z, vec3(0.31, 0.2, 0.93))), y = cross(z, x); float spin = (1.0 - turn) * 5.0 + go * 3.0 + aForm.w * 6.28; vec3 u = x * cos(spin) + y * sin(spin), v = cross(z, u);
      vec3 own = position; own.z = (own.z - 0.75 * go) * (1.0 + 0.8 * go * (1.0 - go)); vAt = aFrom.xyz + vec3(0.0, sin(t * 5.0 + aForm.w * 6.0) * 0.06 * (1.0 - go), 0.0) - d * 0.5 * smoothstep(0.7, 1.0, t / wait) * (1.0 - go) + way * go * go + (u * own.x + v * own.y + z * own.z) * size; vOwn = position; vC = aTint; vLook = vec3(k, t, step(1.0, go)); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vAt, 1.0);
    }`, common => /* glsl */ `
    ${common} ${N3} ${HEART}
    varying vec3 vAt, vOwn; varying vec4 vC; varying vec3 vLook;
    void main() {
      vec3 d = normalize(uEye - vAt), n = normalize(cross(dFdx(vAt), dFdy(vAt))), c; float add = 1.0, cover = 1.0, k = vLook.x, rim = 1.0 - abs(dot(n, d)), blade = step(0.0, vOwn.z), gone = smoothstep(0.72, 1.0, k); if (n3(vOwn * 26.0) < gone) discard;
      float edge = smoothstep(0.35, 1.0, abs(vOwn.x) / 0.07), rune = step(0.6, n3(vec3(floor(vOwn.z * 34.0), 3.0, vC.w))) * step(abs(vOwn.x), 0.018) * step(vOwn.z, 0.7); c = mix(vec3(1.5, 1.35, 0.8) * (0.55 + 0.7 * rim), vC.rgb * (0.55 + 0.8 * rim + 1.1 * edge) + rune * vec3(1.6) + 0.25 * vC.rgb * smoothstep(0.0, 1.0, vOwn.z), blade); cover = 0.92;
      ${NEAR}
    }`, 3)

  /** The Rasengan: wind that runs round and round in a ball, along another way in each of its shells, white hot in the middle. Written anew every frame, for a hand carries it. */
  const orbs = pool(16, new THREE.PlaneGeometry(2, 2), ['aAt', 'aHow'], /* glsl */ `
    // aAt: where, how large. aHow: chance, how far it has formed, how long it has been there
    varying vec2 vUv; varying vec3 vAt, vX, vY, vZ; varying vec4 vHow;
    void main() {
      vUv = position.xy * 2.3; vAt = aAt.xyz; vHow = aHow; vX = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vY = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vZ = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
      vec4 eye = viewMatrix * modelMatrix * vec4(aAt.xyz, 1.0); eye.xy += vUv * aAt.w * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * eye;
    }`, common => /* glsl */ `
    ${common} ${N3}
    varying vec2 vUv; varying vec3 vAt, vX, vY, vZ; varying vec4 vHow;
    vec2 spun(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
    /** The threads of wind on one shell: long along the way they run, thin across it. */
    float threads(vec3 n, float shell, float t) {
      n.xy = spun(n.xy, shell * 2.1 + vHow.x * 6.0); n.yz = spun(n.yz, shell * 1.3 + t * 0.7); vec2 q = spun(n.xz, t * (13.0 + shell * 5.0) + n.y * 3.4);
      float a = n3(vec3(q * 1.3, n.y * 7.0 + shell * 9.0)), b = n3(vec3(q * 2.4, n.y * 15.0 + shell * 5.0)); return pow(1.0 - abs(2.0 * a - 1.0), 7.0) + 0.55 * pow(1.0 - abs(2.0 * b - 1.0), 9.0);
    }
    void main() {
      float t = vHow.z, form = vHow.y, r = length(vUv), cover = 0.0; vec3 c = vec3(0.0), deep = vec3(0.015, 0.13, 0.62), blue = vec3(0.08, 0.5, 1.25), pale = vec3(0.7, 1.1, 1.35);
      if (r < 1.0) {
        for (int i = 0; i < 3; i++) { float shell = float(i), R = 1.0 - shell * 0.24; if (r < R) { float z = sqrt(R * R - r * r); vec3 on = vX * vUv.x + vY * vUv.y; float front = threads((on + vZ * z) / R, shell, t), back = threads((on - vZ * z) / R, shell + 3.0, t); c += mix(blue, pale, shell * 0.4) * (front * 0.8 + back * 0.25) * smoothstep(0.0, 0.35, z / R + 0.12); } }
        float a = atan(vUv.y, vUv.x), arm = pow(0.5 + 0.5 * sin(3.0 * a + 8.5 * sqrt(r) - t * 27.0), 5.0) * (0.55 + 0.45 * sin(5.0 * a - 13.0 * r + t * 19.0)); c += pale * arm * smoothstep(0.08, 0.35, r) * smoothstep(1.0, 0.7, r) * 0.75;   // three arms that wind out of its heart
        c *= smoothstep(0.15, 0.8, form); c += deep * (0.55 + 0.45 * r * r) + blue * smoothstep(0.74, 0.98, r) * 0.7; cover = 0.7;
      }
      float heart = exp(-r * r * (30.0 - 7.0 * sin(t * 31.0))); c += vec3(1.25, 1.35, 1.4) * heart; cover = max(cover, heart);
      float edge = smoothstep(1.03, 0.97, r); c *= mix(0.0, 1.0, max(edge, step(1.0, r))); cover *= edge;
      if (r > 0.97) { float o = r - 0.97, a = atan(vUv.y, vUv.x) + log(r) * 3.4 - t * 15.0, n = n3(vec3(cos(a) * 1.6, sin(a) * 1.6, r * 2.0 - t * 3.0)); c += (blue * exp(-o * 4.2) * 0.55 + pale * pow(1.0 - abs(2.0 * n - 1.0), 6.0) * exp(-o * mix(1.2, 3.0, form)) * mix(1.0, 0.65, form)) * smoothstep(2.25, 1.5, r); }   // what flies off it, and its light on the air
      c *= smoothstep(0.0, 0.12, form); cover *= smoothstep(0.0, 0.12, form); if (max(c.b, cover) < 0.004) discard; gl_FragColor = vec4(far(min(c, vec3(1.45)), vAt), cover);
    }`, 5), grinds = [], round_ = []

  return {
    send() { tubes.send(); balls.send(); signs.send(); swords.send(); orbs.only(round_); round_.length = 0; orbs.send() },
    /** One picture of the sphere, for this frame alone. form: 0 to 1, t: how long it spins. */
    orb([x, y, z], size, form, t, seed) { if (round_.length < 16) round_.push([[x, y, z, size], [seed, form, t, 0]]) },
    /** It leaves the hand and bores on along w for so long: once a frame `grinding` draws those that do. */
    grind(at, w, size, long) { grinds.push({ at, w, size, long, t: 0, seed: random() }) },
    grinding(dt) { for (let i = grinds.length; i--;) { const g = grinds[i], k = (g.t += dt) / g.long; if (k > 1) { grinds.splice(i, 1); continue } this.orb(g.at.map((q, j) => q + g.w[j] * k * 0.35 + rnd(-0.03, 0.03) * k), g.size * (1 + 0.9 * k * k), 1, 3 + g.t * 1.4, g.seed) } },
    /** kind, from, its way, how wide at first and at last, how long, its light, { wind, turns: how it winds, go: where it goes to, late } */
    tube(kind, [x, y, z], way, a, b, life, tint, { wind = 0, turns = 0, go = [0, 0, 0], late = 0 } = {}) { tubes.add(life + late, [x, y, z, now() + late], [...way, life], [...go, kind], [a, b, wind, turns], [...tint, random()]) },
    ball(kind, [x, y, z], a, b, life, tint, { to = [x, y, z], late = 0, seed = random() } = {}) { balls.add(life + late, [x, y, z, now() + late], [...to, life], [a, b, kind, 0], [...tint, seed]) },
    sign(kind, [x, y, z], u, v, life, tint, late = 0) { signs.add(life + late, [x, y, z, now() + late], [...u, life], [...v, kind], [...tint, random()]) },
    sword([x, y, z], to, size, wait, fly, life, tint, late = 0) { swords.add(life + late, [x, y, z, now() + late], [...to, life], [size, wait, fly, random()], [...tint, random()]) },
  }
}

/** What each power looks like, put together from the bodies above and from what vfx.js throws about. */
export function powers({ M, FX, EL, puff, disc, throws, smoke, lump, lamp, few, SMOKE, FIRE, SPARK, SHARD, RING, CRACK, ORB, shape }) {
  const GOLD = [2.8, 2.1, 0.6], some = n => few ? Math.ceil(n * 0.35) : n, flat = r => [[r, 0, 0], [0, 0, r]]
  /** Two directions across a way: to the side and up. */
  const across = w => { const l = hypot(w[0], w[2]) || 1, s = [w[2] / l, 0, -w[0] / l]; return [s, [w[1] * s[2], w[2] * s[0] - w[0] * s[2], -w[1] * s[0]]] }
  const to = (a, b) => { const v = b.map((q, i) => q - a[i]), d = hypot(...v) || 1; return [v.map(q => q / d), d, v] }
  const sparks = (x, y, z, n, fast, hot, dim, late = 0, fall = 12) => { for (let i = 0; i < some(n); i++) { const t = rnd(0, 2 * PI), u = rnd(-0.3, 1), c = Math.sqrt(1 - u * u), v = fast * rnd(0.4, 1.1); puff(SPARK, x, y, z, cos(t) * c * v, u * v, sin(t) * c * v, rnd(0.35, 0.95), rnd(0.07, 0.15), 0.02, hot, dim, fall, 1, late) } }
  const dust = (x, y, z, n, r, fast, tint, late = 0) => { for (let i = 0; i < some(n); i++) { const t = i / some(n) * 2 * PI + rnd(0, 0.3), c = cos(t), s = sin(t), g = rnd(0.75, 1.15); puff(SMOKE, x + c * r, y + rnd(0.1, 0.5), z + s * r, c * fast, rnd(0.3, 1.8), s * fast, rnd(0.7, 1.4), 0.5, rnd(1.4, 2.4), tint.map(v => v * g), tint.map(v => v * g * 0.7), -0.2, 2.6, late) } }
  /** It goes off: a ball of fire that rolls up into smoke, a shock around it. */
  const blast = (x, y, z, r, el, late = 0) => { const { hot, dim } = EL[el]; M.ball(FIREBALL, [x, y, z], r * 0.25, r, 0.75, hot, { to: [x, y + r * 0.5, z], late }); M.ball(FIREBALL, [x + rnd(-1, 1) * r * 0.4, y + r * 0.2, z + rnd(-1, 1) * r * 0.4], r * 0.15, r * 0.65, 0.9, hot, { to: [x, y + r, z], late: late + 0.06 }); M.ball(SHOCK, [x, y, z], r * 0.4, r * 2.1, 0.5, hot, { late }); disc(CRACK, x, y - r * 0.15, z, r * 1.3, 3, hot, late); sparks(x, y, z, 34, r * 4.5, hot, dim, late); smoke(x, y + 0.4, z, some(7), r * 0.6, r * 0.55, [0.08, 0.075, 0.08], late + 0.2) }

  return {
    /** Lightning out of a clear sky. X, Y, Z: the hand that called it. */
    thunder(x, y, z, X, Y, Z) {
      const { hot, dim } = EL[4], late = 0.16; M.tube(BOLT, [X, Y, Z], [(x - X) * 0.2, 13, (z - Z) * 0.2], 0.1, 0.05, 0.3, GOLD, { wind: 0.5 }); M.ball(PLASMA, [X, Y, Z], 0.1, 0.7, 0.35, GOLD); M.sign(SWIRL, [x, y + 17, z], ...flat(9), 1.1, [0.5, 0.6, 1.3])
      for (let i = 0; i < 4; i++) M.tube(BOLT, [x, y - 0.2, z], [rnd(-2, 2), 18, rnd(-2, 2)], i ? 0.16 : 0.42, i ? 0.1 : 0.3, i ? 0.5 : 0.7, i % 2 ? GOLD : hot, { wind: i ? 1.5 : 0.9, late: late + i * 0.07 })
      for (let i = 0; i < some(9); i++) { const t = i / some(9) * 2 * PI + rnd(0, 0.5), r = rnd(3, 6), a = cos(t) * r, b = sin(t) * r; M.tube(BOLT, [x, y + 0.3, z], [a, rnd(-0.2, 1.6), b], 0.1, 0.03, 0.45, i % 2 ? GOLD : hot, { wind: 0.55, late: late + 0.04 + i * 0.03 }) }
      M.ball(PLASMA, [x, y + 0.8, z], 0.6, 3.4, 0.4, hot, { late }); M.ball(SHOCK, [x, y + 0.5, z], 1, 8, 0.55, GOLD, { late }); disc(RING, x, y, z, 7.5, 0.5, hot, late); disc(CRACK, x, y, z, 4.8, 3.4, GOLD, late); sparks(x, y + 0.5, z, 60, 13, GOLD, dim, late, 15); dust(x, y, z, 18, 1, 9, [0.3, 0.31, 0.37], late + 0.04)
    },
    /** We are the lightning: from here to there in one stroke. */
    boltstep(x, y, z, X, Y, Z) {
      const { hot, dim } = EL[4], a = [x, y, z], b = [X, Y, Z], [w, d, v] = to(a, b); for (let i = 0; i < 5; i++) M.tube(BOLT, a, v, i ? 0.07 : 0.24, i ? 0.07 : 0.24, i ? 0.6 : 0.45, i % 2 ? GOLD : hot, { wind: i ? 1.1 : 0.3, late: 0.27 + i * 0.035 }); M.tube(LIGHT, a, v, 0.55, 0.15, 0.45, [0.6, 0.8, 1.6], { late: 0.27 })
      for (let i = 0; i < 4; i++) M.tube(BOLT, [x, y - 0.6, z], [rnd(-1, 1), 13, rnd(-1, 1)], i ? 0.09 : 0.26, 0.12, 0.22, i % 2 ? GOLD : hot, { wind: 0.8, late: 0.04 + i * 0.05 }); disc(CRACK, x, y - 0.7, z, 2.6, 2.6, GOLD, 0.05); disc(CRACK, X, Y - 0.7, Z, 3.4, 3, GOLD, 0.42); disc(RING, X, Y - 0.7, Z, 5, 0.5, hot, 0.42); dust(X, Y - 0.8, Z, 14, 0.6, 7, [0.3, 0.31, 0.37], 0.43)
      for (const [p, late] of [[a, 0.05], [b, 0.41]]) { M.ball(PLASMA, p, 1.5, 0.3, 0.4, hot, { late }); M.ball(SHOCK, p, 0.5, 4, 0.4, GOLD, { late }); for (let i = 0; i < 5; i++) M.tube(BOLT, p, [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], 0.07, 0.02, 0.4, hot, { wind: 0.5, late: late + i * 0.04 }); sparks(...p, 26, 9, GOLD, dim, late) }
      for (let i = 0, n = some(26); i < n; i++) { const k = i / n * d; puff(SPARK, x + w[0] * k, y + w[1] * k, z + w[2] * k, rnd(-2, 2), rnd(-1, 2), rnd(-2, 2), rnd(0.4, 0.8), 0.1, 0.02, hot, dim, 3, 1, 0.28 + k / d * 0.14) }
    },
    /** Blue fire out of the mouth, and two flames that wind around it. */
    dragonfire(x, y, z, X, Y, Z) {
      const { hot, dim } = EL[10], a = [x, y, z], [w, d, v] = to(a, [X, Y, Z]), [s, u] = across(w), pale = [1.2, 2.1, 3.2]
      for (let i = 0; i < 4; i++) { M.tube(FLAME, a, v, 0.25, 2.3, 0.42, hot, { late: i * 0.17 }); M.tube(FLAME, a, v, 0.12, 0.8, 0.4, pale, { late: i * 0.17 + 0.04 }) } for (const n of [1, -1]) M.tube(LIGHT, a, v, 0.1, 0.22, 0.85, pale, { wind: 2.1, turns: n * 2.4 })
      M.ball(PLASMA, a, 0.4, 0.9, 0.7, pale); for (let i = 0; i < 3; i++) M.sign(RUNE, [x + w[0] * (1.2 + i * 2), y + w[1] * (1.2 + i * 2), z + w[2] * (1.2 + i * 2)], s.map(q => q * (0.9 + i * 0.5)), u.map(q => q * (0.9 + i * 0.5)), 0.85, hot, i * 0.05)
      for (let i = 0, n = some(80); i < n; i++) { const k = random(), a = rnd(0, 2 * PI), r = k * 1.6, o = [0, 1, 2].map(j => s[j] * cos(a) * r + u[j] * sin(a) * r), f = rnd(10, 18), late = rnd(0, 0.6); if (i % 3) puff(FIRE, x + w[0] * d * k + o[0], y + w[1] * d * k + o[1], z + w[2] * d * k + o[2], w[0] * f + o[0] * 2, w[1] * f + o[1] * 2 + 1, w[2] * f + o[2] * 2, rnd(0.3, 0.6), 0.3 + k * 0.5, 0.8 + k * 0.9, hot, dim, -2, 1.4, late); else puff(SPARK, x + w[0] * d * k + o[0], y + w[1] * d * k + o[1], z + w[2] * d * k + o[2], w[0] * f * 1.3 + o[0] * 3, w[1] * f + 2, w[2] * f * 1.3 + o[2] * 3, rnd(0.5, 1), 0.1, 0.02, pale, dim, 4, 0.8, late) }
      blast(X, Y, Z, 2.6, 10, 0.2); blast(X + rnd(-1, 1), Y, Z + rnd(-1, 1), 2, 10, 0.52)
    },
    /** Blue flames around the dragon that winds up in the middle of them: that is us, see shows.js. */
    dragonrise(x, y, z, r) {
      const { hot, dim } = EL[10]; M.sign(RUNE, [x, y + 0.12, z], ...flat(r), 2.2, hot); disc(CRACK, x, y, z, r, 3.4, hot)
      for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI, a = x + cos(t) * r * 0.8, b = z + sin(t) * r * 0.8; M.tube(FLAME, [a, y - 0.2, b], [cos(t + 1) * 0.8, rnd(4, 6.5), sin(t + 1) * 0.8], 0.95, 0.3, 0.9, hot, { late: 0.1 + i * 0.09 }) }
      M.ball(SHOCK, [x, y + 0.5, z], 1, r * 1.35, 0.7, hot, { late: 0.1 }); disc(RING, x, y, z, r * 1.2, 0.8, hot, 0.1); for (let i = 0, n = some(50); i < n; i++) { const t = i / n * 6 * PI, q = r * rnd(0.4, 1), up = rnd(0, 2); puff(i % 3 ? FIRE : SPARK, x + cos(t) * q, y + up, z + sin(t) * q, -sin(t) * 6, rnd(2, 7), cos(t) * 6, rnd(0.6, 1.2), i % 3 ? 0.5 : 0.1, i % 3 ? 1.2 : 0.02, hot, dim, -1, 1.2, i / n * 1.3) }
    },
    /** A black hole opens over the ground: all runs into it, then it lets go. */
    darkness(x, y, z, r) {
      const { hot, dim } = EL[8], late = 1.05, at = [x, y + 3.4, z], black = [0.012, 0.004, 0.02]; M.ball(VOID, at, 0.1, 1.55, late + 0.05, [1.5, 0.55, 2.6]); M.sign(SWIRL, at, [4.6, 0.9, 0], [0, -0.9, 4.6], late + 0.1, [1.6, 0.45, 2.4]); M.sign(SWIRL, [x, y + 0.12, z], ...flat(r), late + 0.25, [0.6, 0.12, 1.2]); disc(CRACK, x, y, z, r * 0.8, 3, hot)
      for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI, a = x + cos(t) * r * rnd(0.6, 0.95), b = z + sin(t) * r * rnd(0.6, 0.95); M.tube(SHADOW, [a, y - 0.3, b], [(x - a) * 0.8, 3.4, (z - b) * 0.8], 0.42, 0.1, late + 0.1, hot, { wind: 0.7, turns: 1.3, late: i * 0.03 }) }
      for (let i = 0, n = some(130); i < n; i++) { const t = rnd(0, 2 * PI), k = r * rnd(0.4, 1), c = cos(t), s = sin(t), go = 0.55, v = k / go, by = i % 2 === 0; puff(by ? SPARK : SMOKE, x + c * k, y + rnd(0.1, 1.6), z + s * k, -c * v - s * v * 0.6, rnd(2.5, 5.5), -s * v + c * v * 0.6, go, by ? 0.1 : 0.7, by ? 0.05 : 0.2, by ? hot : black, by ? dim : black, 0, 0.1, rnd(0, 0.5)) } for (let i = 0; i < some(10); i++) { const t = rnd(0, 2 * PI), k = r * rnd(0.4, 0.8); lump([x + cos(t) * k, y, z + sin(t) * k], at, 0.7, rnd(0.15, 0.35), 3, 0.6, rnd(0, 0.3)) }
      M.ball(PLASMA, at, 0.4, 3.6, 0.35, [2.2, 0.7, 3], { late }); M.ball(SHOCK, at, 1, r * 1.3, 0.6, [1.8, 0.6, 2.6], { late }); disc(RING, x, y, z, r * 1.1, 0.6, hot, late); for (let i = 0; i < some(10); i++) M.tube(BOLT, at, [rnd(-1, 1) * r * 0.8, -3.2, rnd(-1, 1) * r * 0.8], 0.1, 0.04, 0.4, [1.8, 0.5, 2.8], { wind: 0.8, late: late + i * 0.03 }); sparks(...at, 50, 13, hot, dim, late, 9); throws(8, x, y + 2, z, some(22), 0.6, 11, 0.6, 1, late)
    },
    /** A blow against the air itself: it breaks like glass, and the shock runs on. */
    seaquake(x, y, z, X, Y, Z) {
      const a = [x, y, z], [w, d] = to(a, [X, Y, Z]), [s, u] = across(w), white = [1.9, 2.3, 2.8], on = k => a.map((q, i) => q + w[i] * k); M.ball(PLASMA, a, 0.2, 1, 0.3, white)
      for (const [k, r, late] of [[1.6, 2.6, 0.06], [4.5, 3.6, 0.16], [8, 4.6, 0.28]]) if (k < d + 2) { const p = on(k), tilt = rnd(-0.25, 0.25); M.sign(GLASS, p, s.map((q, i) => (q + w[i] * tilt) * r), u.map(q => q * r), 1.05, white, late); M.ball(SHOCK, p, 0.5, r * 1.5, 0.5, white, { to: on(k + 3), late }) }
      for (let i = 0, n = some(60); i < n; i++) { const p = on(rnd(1, d)), q = rnd(0, 2 * PI), f = rnd(3, 9), o = [0, 1, 2].map(j => s[j] * cos(q) + u[j] * sin(q)); puff(i % 3 ? SHARD : SPARK, ...p, w[0] * 7 + o[0] * f, w[1] * 7 + o[1] * f + 2, w[2] * 7 + o[2] * f, rnd(0.6, 1.3), rnd(0.12, 0.3), 0.06, [0.8, 1, 1.2], [0.4, 0.5, 0.7], 9, 0.9, rnd(0.06, 0.3)) }
      for (let i = 1; i < 6; i++) { const p = on(i / 5 * d); dust(p[0], y - 1.4, p[2], 8, 0.6, 6, [0.42, 0.4, 0.38], 0.1 + i * 0.05); disc(CRACK, p[0], y - 1.5, p[2], 1.6 + i * 0.35, 3, [0.7, 0.8, 1], 0.1 + i * 0.05) }
    },
    /** A whirlwind of sand that runs ahead and grows. */
    sandstorm(x, y, z, dx, dz, far) {
      const { hot, dust: sand } = EL[5], go = [dx * far * 0.62, 0, dz * far * 0.62]; for (const [r, h, late] of [[3.4, 9, 0], [2.4, 11, 0.05], [1.3, 12, 0.1]]) M.tube(FUNNEL, [x + dx * 2, y - 0.3, z + dz * 2], [0, h, 0], 0.5, r, 1.6, sand.map(v => v * (r < 2 ? 1.5 : 1.1)), { wind: 0.8, go, late }); for (const n of [1, -1]) M.tube(FUNNEL, [x + dx * 3 + dz * n * 2.6, y - 0.2, z + dz * 3 - dx * n * 2.6], [0, 5, 0], 0.25, 1.4, 1.4, sand, { wind: 0.5, go, late: 0.15 })
      for (let i = 0, n = some(170); i < n; i++) { const late = i / n * 1.2, k = 2 + late * far * 0.62, t = rnd(0, 2 * PI), up = random() ** 1.4 * 6, r = 1 + up * 0.36, c = cos(t), s = sin(t), g = rnd(0.7, 1.2); puff(i % 4 ? SMOKE : SHARD, x + dx * k + c * r, y + up, z + dz * k + s * r, dx * 9 - s * 9, rnd(0.5, 3), dz * 9 + c * 9, rnd(0.5, 0.9), i % 4 ? 0.5 : 0.16, i % 4 ? 1.5 : 0.1, sand.map(v => v * g), sand.map(v => v * g * 0.75), 1, 0.9, late) }
      for (let i = 0; i < some(14); i++) { const k = rnd(2, far * 0.8), t = rnd(0, 2 * PI), late = k / far; lump([x + dx * k, y, z + dz * k], [x + dx * (k + 4) + cos(t) * 4, y + 0.3, z + dz * (k + 4) + sin(t) * 4], 0.8, rnd(0.15, 0.4), 5, rnd(1, 2), late) } disc(CRACK, x + dx * far * 0.5, y, z + dz * far * 0.5, 4, 2.6, hot, 0.4); M.ball(SHOCK, [x + dx * far, y + 1, z + dz * far], 1, 6, 0.5, hot, { late: 1.2 }); dust(x + dx * far, y, z + dz * far, 26, 1, 9, sand, 1.2)
    },
    /** Three great blades of sand that cut through the ground. */
    spada(x, y, z, dx, dz, far) {
      const { hot, dust: sand } = EL[5], fast = far / 0.62; for (let i = -1; i < 2; i++) { const a = i * 0.16, c = cos(a), s = sin(a), fx = dx * c - dz * s, fz = dz * c + dx * s, late = Math.abs(i) * 0.08, h = i ? 2.6 : 3.8; M.tube(CRESCENT, [x + fx, y + h * 0.55, z + fz], [i * -fz * 0.5, h, i * fx * 0.5], i ? 0.55 : 0.8, 3.4, 0.8, [1.9, 1.35, 0.6], { go: [fx * fast, 0, fz * fast], late }); for (let j = 1; j < 9; j++) { const k = j / 8 * far, when = late + k / fast; disc(CRACK, x + fx * k, y, z + fz * k, 1.5, 2.6, hot, when); for (const n of [1, -1]) for (let q = 0; q < some(4); q++) puff(q % 2 ? SHARD : SMOKE, x + fx * k, y + 0.1, z + fz * k, fx * 4 + fz * n * rnd(2, 6), rnd(2, 7), fz * 4 - fx * n * rnd(2, 6), rnd(0.6, 1.1), q % 2 ? 0.16 : 0.5, q % 2 ? 0.1 : 1.7, sand, sand.map(v => v * 0.75), q % 2 ? 12 : 3, 1.4, when) } }
      M.ball(SHOCK, [x + dx, y + 1, z + dz], 0.4, 3.5, 0.35, hot)
    },
    /** One sword of light: it comes out of a circle in the air, turns to its foe and flies. i: which of the five, -2 to 2. */
    sword(x, y, z, X, Y, Z, late, i) {
      const { hot, dim } = EL[14], [w] = to([x, 0, z], [X, 0, Z]), s = [w[2], 0, -w[0]], a = [x + s[0] * i * 1.1 - w[0] * 0.4, y + 2.1 - Math.abs(i) * 0.4, z + s[2] * i * 1.1 - w[2] * 0.4], tint = i % 2 ? GOLD : hot, wait = 0.5 + late, hit = wait + 0.16, b = [X, Y, Z], [n] = to(a, b)
      if (!i) { M.sign(RUNE, [x, y + 0.2, z], ...flat(1.5), 1.1, hot); M.ball(PLASMA, [x, y + 0.1, z], 0.1, 0.55, 0.7, hot); for (let j = 0; j < some(22); j++) puff(SHARD, x, y, z, rnd(-2, 2), rnd(2, 5), rnd(-2, 2), rnd(0.6, 1.2), 0.14, 0.1, [0.9, 0.85, 0.65], [0.7, 0.66, 0.5], 4, 1.4, rnd(0, 0.3)) }
      const [p, q] = across(n); M.sign(RUNE, a.map((v, j) => v - n[j] * 0.3), p.map(v => v * 0.75), q.map(v => v * 0.75), wait + 0.25, tint, late * 0.4); M.sword(a, b, 2.1, wait, 0.16, wait + 0.9, tint.map(v => v * 0.8)); M.tube(LIGHT, a, b.map((v, j) => v - a[j]), 0.03, 0.2, 0.32, tint, { late: wait + 0.05 })
      M.ball(SHOCK, b, 0.3, 2.6, 0.4, tint, { late: hit }); M.ball(PLASMA, b, 0.3, 1, 0.25, tint, { late: hit }); sparks(...b, 14, 8, tint, dim, hit)
    },
    /** The book takes its owner somewhere else. */
    blink(x, y, z) {
      const { hot, dim } = EL[14]; for (const [up, r, late] of [[0.1, 1.9, 0], [1.1, 1.4, 0.08], [2.1, 0.9, 0.16]]) M.sign(RUNE, [x, y + up, z], ...flat(r), 0.9, up > 1 && up < 2 ? GOLD : hot, late); M.tube(LIGHT, [x, y - 0.1, z], [0, 7, 0], 0.75, 0.2, 0.6, hot, { late: 0.08 }); for (const n of [1, -1]) M.tube(LIGHT, [x, y, z], [0, 3.6, 0], 0.05, 0.05, 0.8, n > 0 ? GOLD : hot, { wind: 1.2, turns: n * 2 }); M.ball(SHOCK, [x, y + 1, z], 0.4, 3.4, 0.45, hot, { late: 0.1 })
      for (let i = 0, n = some(46); i < n; i++) { const t = i / n * 6 * PI, up = i / n * 2.4, r = 1.1 - up * 0.2; puff(i % 3 ? SPARK : SHARD, x + cos(t) * r, y + up, z + sin(t) * r, -sin(t) * 4, rnd(1.5, 4), cos(t) * 4, rnd(0.5, 1), i % 3 ? 0.09 : 0.15, 0.04, i % 2 ? hot : GOLD, dim, -1, 1.6, i / n * 0.2) }
    },
    // ---- what the fruits do that work only once
    /** A ball of fire flies and goes off. */
    fireball(x, y, z, X, Y, Z, r) { const { hot, dim } = EL[1], a = [x, y, z], [w, d] = to(a, [X, Y, Z]), fly = 0.12 + d * 0.022; M.ball(FIREBALL, a, r * 0.28, r * 0.28, fly * 1.5, [2.8, 1.2, 0.3], { to: a.map((v, i) => v + w[i] * d * 1.5) }); for (let i = 0, n = some(40); i < n; i++) { const k = i / n; puff(i % 3 ? FIRE : SPARK, x + w[0] * d * k, y + w[1] * d * k, z + w[2] * d * k, rnd(-1, 1) + w[0] * 3, rnd(0, 2), rnd(-1, 1) + w[2] * 3, rnd(0.4, 0.8), i % 3 ? 0.7 : 0.1, i % 3 ? 0.3 : 0.02, hot, dim, -1, 1.5, k * fly) } blast(X, Y, Z, r, 1, fly) },
    /** Winter for a moment: ice grows outward, and the air is full of snow. */
    icefield(x, y, z, r) { const { hot, dim } = EL[2]; M.ball(SHOCK, [x, y + 0.5, z], 0.6, r * 1.1, 0.7, hot); M.sign(RUNE, [x, y + 0.12, z], ...flat(r * 0.7), 1.3, hot); disc(RING, x, y, z, r * 1.1, 0.7, hot); for (let i = 0; i < some(34); i++) { const k = Math.sqrt((i + 1) / some(34)) * r, t = i * 2.4; FX.freeze(x + cos(t) * k, y - 0.1, z + sin(t) * k, 0.9, k * 0.045) } for (let i = 0, n = some(90); i < n; i++) { const t = rnd(0, 2 * PI), v = rnd(4, r * 1.6); puff(i % 2 ? SMOKE : SPARK, x, y + rnd(0.2, 2), z, cos(t) * v, rnd(0, 2), sin(t) * v, rnd(0.7, 1.5), i % 2 ? 0.6 : 0.08, i % 2 ? 2 : 0.05, i % 2 ? EL[2].dust : hot, i % 2 ? EL[2].dust : dim, i % 2 ? 0 : 1, 1.6) } },
    /** Lightning jumps from one to the next: always from the last place to this one. */
    chain(x, y, z, X, Y, Z, late) { const { hot, dim } = EL[4], a = [x, y, z], v = to(a, [X, Y, Z])[2]; for (let i = 0; i < 3; i++) M.tube(BOLT, a, v, i ? 0.07 : 0.17, i ? 0.05 : 0.17, 0.45, i ? GOLD : hot, { wind: i ? 0.9 : 0.4, late: late + i * 0.05 }); M.ball(PLASMA, [X, Y, Z], 0.3, 1.2, 0.35, hot, { late }); sparks(X, Y, Z, 16, 7, GOLD, dim, late) },
    /** The animal in us roars. */
    beast(x, y, z, el) { const { hot, dim } = EL[el]; for (let i = 0; i < 3; i++) M.ball(SHOCK, [x, y + 1.2, z], 0.6, 5 + i * 1.6, 0.6, hot, { late: i * 0.13 }); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI; M.tube(LIGHT, [x + cos(t) * 0.7, y, z + sin(t) * 0.7], [0, 3.4, 0], 0.16, 0.03, 0.9, hot, { wind: 0.5, turns: 1.5, late: i * 0.05 }) } sparks(x, y + 1, z, 40, 8, hot, dim); dust(x, y, z, 20, 0.6, 7, [0.45, 0.4, 0.34]) },
    /** The ground breaks open around somebody who comes down hard. */
    stomp(x, y, z, r) { const { hot } = EL[3]; disc(CRACK, x, y, z, r, 3.6, hot); M.ball(SHOCK, [x, y + 0.3, z], 0.5, r * 1.3, 0.55, [1.6, 1.3, 0.9]); disc(RING, x, y, z, r * 1.2, 0.5, hot); dust(x, y, z, 34, 1, r * 1.7, [0.46, 0.4, 0.33]); for (let i = 0; i < some(20); i++) { const t = rnd(0, 2 * PI), k = rnd(0.3, 0.9) * r; lump([x + cos(t) * k * 0.4, y - 0.2, z + sin(t) * k * 0.4], [x + cos(t) * k * 1.3, y, z + sin(t) * k * 1.3], rnd(0.6, 1), rnd(0.2, 0.55), 3, rnd(1.5, 3.2)) } },
    /** Roots with thorns break out of the ground, ring after ring. */
    thorns(x, y, z, r) { const hot = [1.1, 0.35, 0.55]; disc(CRACK, x, y, z, r, 3, hot); for (let i = 0; i < some(20); i++) { const k = Math.sqrt((i + 1) / some(20)) * r, t = i * 2.4; M.tube(SHADOW, [x + cos(t) * k * 0.7, y - 0.4, z + sin(t) * k * 0.7], [cos(t) * 1.4, rnd(2, 3.6), sin(t) * 1.4], 0.42, 0.02, 1.2, hot, { wind: 0.35, turns: 0.6, late: k * 0.045 }) } dust(x, y, z, 24, 0.8, r * 1.4, [0.42, 0.34, 0.3]); M.ball(SHOCK, [x, y + 0.4, z], 0.5, r, 0.5, hot) },
    /** Blades of air, one after the other. */
    blades(x, y, z, dx, dy, dz, far) { const hot = [1.5, 1.9, 2.2], l = hypot(dx, dz) || 1, fast = far / 0.45; for (let i = 0; i < 3; i++) { const a = [-0.7, 0.75, 0.05][i], h = 2.1; M.tube(CRESCENT, [x + dx, y, z + dz], [dz / l * h * cos(a), h * sin(a), -dx / l * h * cos(a)], 0.42, 3, 0.55, hot, { go: [dx * fast, dy * fast, dz * fast], late: i * 0.12 }); for (let j = 0; j < some(14); j++) { const k = j / 14 * far; puff(SPARK, x + dx * k, y + dy * k, z + dz * k, rnd(-3, 3), rnd(-2, 3), rnd(-3, 3), rnd(0.3, 0.6), 0.08, 0.02, hot, [0.4, 0.5, 0.6], 3, 1, i * 0.12 + k / fast) } } },
    // ---- the great moments of a story, see scenes.js
    /** The roof of a hall goes: fire in the depth, then a column of it through the hole. */
    blowout(x, y, z, top) {
      const h = top - y; for (let i = 0; i < 4; i++) blast(x + rnd(-2, 2), y + 1 + h * i / 4, z + rnd(-2, 2), 4.2, i % 2 ? 8 : 1, i * 0.07); M.tube(FLAME, [x, y - 0.5, z], [0, h + 9, 0], 3.4, 1.6, 0.95, EL[1].hot, { late: 0.05 }); M.tube(FLAME, [x, y - 0.5, z], [0.6, h + 14, 0.4], 1.6, 0.6, 1.1, EL[8].hot, { late: 0.12 })
      M.ball(SHOCK, [x, top, z], 1, 15, 0.8, [2.4, 1.6, 1], { late: 0.22 }); disc(RING, x, top, z, 15, 0.8, EL[1].hot, 0.22); disc(CRACK, x, top, z, 11, 5, EL[8].hot, 0.22); dust(x, top, z, 44, 4, 11, [0.34, 0.29, 0.24], 0.25); dust(x, top + 1, z, 26, 2, 6, [0.24, 0.2, 0.18], 0.4); sparks(x, top, z, 90, 17, EL[1].hot, EL[1].dim, 0.2)
      for (let i = 0; i < some(26); i++) { const t = rnd(0, 2 * PI), k = rnd(0, 3.4); puff(SMOKE, x + cos(t) * k, top + rnd(0, 3), z + sin(t) * k, cos(t) * 1.4, rnd(2.5, 6), sin(t) * 1.4, rnd(2.2, 3.8), 1.8, rnd(3.6, 6), [0.17, 0.14, 0.14], [0.1, 0.09, 0.1], -0.3, 0.8, rnd(0.3, 1.1)) }
    },
    /** Something that should stay below comes up. */
    edo(x, y, z) {
      const hot = [1.5, 0.5, 2.4]; M.sign(RUNE, [x, y + 0.1, z], ...flat(2.7), 3, hot); disc(CRACK, x, y, z, 2.9, 6, hot); dust(x, y, z, 26, 0.9, 3.6, [0.3, 0.26, 0.24], 0.1); dust(x, y, z, 14, 0.8, 2, [0.22, 0.19, 0.2], 0.7)
      for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI; M.tube(SHADOW, [x + cos(t) * 1.4, y - 0.3, z + sin(t) * 1.4], [cos(t) * 0.5, rnd(1.6, 3), sin(t) * 0.5], 0.24, 0.05, 1.9, hot, { wind: 0.4, turns: 1.1, late: i * 0.05 }) }
      for (let i = 0; i < some(36); i++) { const t = rnd(0, 2 * PI), k = rnd(0.5, 1.6); puff(SHARD, x + cos(t) * k, y + 0.1, z + sin(t) * k, cos(t) * rnd(1, 4), rnd(3, 8), sin(t) * rnd(1, 4), rnd(0.6, 1.2), rnd(0.1, 0.26), 0.08, [0.3, 0.24, 0.18], [0.2, 0.16, 0.12], 15, 0.6, rnd(0, 0.9)) }
    },
    /** The lid has fallen: dust, and cold ash out of the dark. */
    lid(x, y, z) { dust(x, y, z, 22, 0.5, 5, [0.4, 0.36, 0.33]); for (let i = 0; i < some(26); i++) puff(SPARK, x + rnd(-1, 1), y + rnd(0.2, 2.6), z + rnd(-1, 1), rnd(-0.5, 0.5), rnd(0.2, 1), rnd(-0.5, 0.5), rnd(1.6, 3.4), 0.06, 0.03, [0.9, 0.86, 0.8], [0.3, 0.28, 0.3], -0.2, 0.5, rnd(0, 0.8)) },
    /** It is inside: the dark winds up around the body, then it breaks out. */
    possess(x, y, z) {
      const hot = [1.7, 0.4, 2.7], late = 0.5; M.sign(SWIRL, [x, y + 0.1, z], ...flat(3.6), 2.2, [1.1, 0.25, 1.9]); disc(CRACK, x, y, z, 4.2, 5, hot)
      for (let i = 0; i < 10; i++) { const t = i / 10 * 2 * PI, r = i % 2 ? 0.85 : 1.3; M.tube(SHADOW, [x + cos(t) * r, y - 0.2, z + sin(t) * r], [-cos(t) * r * 0.5, rnd(2.4, 3.6), -sin(t) * r * 0.5], 0.26, 0.06, 2.4, hot, { wind: 0.55, turns: 1.7, late: i * 0.04 }) }
      for (let i = 0; i < some(70); i++) { const t = rnd(0, 2 * PI), k = rnd(2, 4.5), go = 0.5; puff(i % 3 ? SPARK : SMOKE, x + cos(t) * k, y + rnd(0.2, 3), z + sin(t) * k, -cos(t) * k / go - sin(t) * 4, rnd(-0.5, 0.5), -sin(t) * k / go + cos(t) * 4, go, i % 3 ? 0.09 : 0.5, 0.05, i % 3 ? hot : [0.03, 0.01, 0.05], i % 3 ? [0.2, 0.03, 0.4] : [0.02, 0.01, 0.03], 0, 0.1, rnd(0, 0.3)) }
      M.ball(PLASMA, [x, y + 1.1, z], 0.3, 3, 0.45, hot, { late }); M.ball(SHOCK, [x, y + 1.1, z], 0.6, 9, 0.7, hot, { late }); disc(RING, x, y, z, 9, 0.7, hot, late); for (let i = 0; i < 9; i++) M.tube(BOLT, [x, y + 1.1, z], [rnd(-3, 3), rnd(-1, 2.6), rnd(-3, 3)], 0.1, 0.03, 0.4, hot, { wind: 0.8, late: late + i * 0.05 }); sparks(x, y + 1.1, z, 60, 9, hot, [0.2, 0.03, 0.4], late); dust(x, y, z, 20, 1, 7, [0.1, 0.06, 0.13], late)
    },
    /** Hands that heal: a green light, and motes that rise from it. */
    healing(x, y, z, X, Y, Z) { const hot = [0.4, 2.3, 0.9], at = [x + (X - x) * 0.45, y + 1.15 + (Y - y) * 0.5, z + (Z - z) * 0.45]; for (let i = 0; i < 6; i++) M.ball(PLASMA, at, 0.18, 0.34, 0.75, hot, { late: 0.5 + i * 0.55 }); for (let i = 0; i < some(70); i++) { const t = rnd(0, 2 * PI), k = rnd(0.1, 1.1); puff(SPARK, at[0] + cos(t) * k, at[1] - rnd(0, 0.9), at[2] + sin(t) * k, -cos(t) * 0.4, rnd(0.5, 1.4), -sin(t) * 0.4, rnd(0.7, 1.4), 0.07, 0.02, hot, [0.05, 0.4, 0.15], -0.4, 0.6, 0.4 + rnd(0, 3.1)) } M.sign(RUNE, [at[0], Y + 0.1, at[2]], ...flat(1.5), 3.6, [0.3, 1.5, 0.6], 0.3) },
    /** He has seen enough: a red streak across the field, a blue sphere at the end of it. */
    ragehit(x, y, z, X, Y, Z) {
      const a = [x, y + 1, z], b = [X, Y + 1.1, Z], [w, d, v] = to(a, b), [s, u] = across(w), red = [2.7, 0.5, 0.12], blue = [0.6, 1.6, 3], late = 0.34
      M.tube(FLAME, a, v, 0.5, 1.1, 0.7, red); M.tube(LIGHT, a, v, 0.12, 0.3, 0.45, [3, 1.2, 0.5]); for (let i = 1; i < 7; i++) { const k = i / 7; dust(x + v[0] * k, y + (Y - y) * k, z + v[2] * k, 6, 0.3, 4, [0.4, 0.34, 0.28], k * late); disc(CRACK, x + v[0] * k, y + (Y - y) * k, z + v[2] * k, 1.2, 4, red, k * late) }
      M.ball(PLASMA, b, 0.5, 2.6, 0.7, blue, { late }); M.sign(SWIRL, b, s.map(q => q * 3.6), u.map(q => q * 3.6), 0.9, blue, late); M.sign(SWIRL, b.map((q, i) => q + w[i] * 0.8), s.map(q => q * -2.4), u.map(q => q * 2.4), 0.8, [1.4, 2.2, 3], late + 0.04); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI, o = s.map((q, j) => q * cos(t) + u[j] * sin(t)); M.tube(CRESCENT, b, o.map(q => q * 2.6), 0.9, 1.4, 0.5, blue, { go: w.map(q => q * 0.01), late: late + 0.05 + i * 0.03 }) }
      M.ball(SHOCK, b, 0.8, 13, 0.8, [1.8, 2.2, 3], { late: late + 0.06 }); M.ball(SHOCK, b, 0.5, 7, 0.5, red, { late: late + 0.12 }); disc(RING, X, Y, Z, 12, 0.7, blue, late); disc(RING, X, Y, Z, 8, 0.9, red, late + 0.1); disc(CRACK, X, Y, Z, 8.5, 6, [1.2, 1.5, 2.6], late); sparks(X, Y + 1, Z, 110, 15, blue, [0.1, 0.3, 0.9], late); sparks(X, Y + 1, Z, 50, 11, red, [0.4, 0.04, 0], late); dust(X, Y, Z, 44, 1.4, 12, [0.42, 0.36, 0.3], late)
      for (let i = 0; i < some(20); i++) { const t = rnd(0, 2 * PI), k = rnd(3, 8); lump([X + cos(t), Y, Z + sin(t)], [X + cos(t) * k, Y, Z + sin(t) * k], rnd(0.8, 1.4), rnd(0.2, 0.6), 3, rnd(2, 5), late) }
    },
    /** The sphere has reached somebody at X, Y, Z: it bores into them along dx, dz, then lets go of all its wind at once. big: 1 is one of them. */
    rasenhit(X, Y, Z, dx, dz, big = 1) {
      const b = [X, Y, Z], w = [dx, 0, dz], [s, u] = across(w), hot = [0.45, 1.25, 2.6], pale = [1.5, 2.1, 2.8], dim = [0.05, 0.25, 0.8], late = 0.3, ring = t => s.map((q, j) => q * cos(t) + u[j] * sin(t)); M.grind(b, w, 0.3 * big, late)
      for (let i = 0; i < some(46 * big); i++) { const t = rnd(0, 2 * PI), o = ring(t), go = ring(t + 1.35), f = rnd(5, 10) * big; puff(SPARK, ...b.map((q, j) => q + o[j] * 0.28 * big), ...go.map((q, j) => q * f - w[j] * rnd(0.5, 3)), rnd(0.16, 0.34), rnd(0.04, 0.08), 0.015, i % 3 ? hot : pale, dim, 3, 1.5, rnd(0, late)) }   // thrown off sideways, as from a grindstone
      for (let i = 0; i < 6; i++) { const o = ring(i * 1.05 + 0.4); M.tube(CRESCENT, b, o.map(q => q * (0.7 + i * 0.12) * big), 0.12 * big, 1.1, 0.2, i % 2 ? hot : pale, { go: ring(i * 1.05 + 1.9).map(q => q * 0.01), late: i * 0.05 }) }
      const spiral = (on, r, life, tint, when) => M.sign(SWIRL, b.map((q, j) => q + w[j] * on), s.map(q => q * r * big), u.map(q => q * r * big), life, tint, when); spiral(-0.12, 0.95, 0.4, hot, 0); spiral(0.25, 2.3, 0.5, [0.7, 1.7, 3], late); spiral(1.5 * big, 1.7, 0.5, hot, late + 0.07); spiral(2.9 * big, 1.15, 0.45, hot, late + 0.14)   // the mark it leaves in the air, three deep
      for (const [r, long, turns] of [[1.15, 5.5, 0.15], [0.6, 7.5, 0.4]]) M.tube(FUNNEL, b, w.map(q => q * long * big), 0.22 * big, r * big, 0.6, r > 1 ? [0.5, 0.8, 1.15] : [0.9, 1.25, 1.5], { wind: turns, late }); for (let i = 0; i < 5; i++) { const o = ring(i * 1.257); M.tube(CRESCENT, b, o.map(q => q * 1.5 * big), 0.28 * big, 1.3, 0.36, i % 2 ? pale : hot, { go: w.map((q, j) => q * 7 + o[j] * 0.01), late: late + i * 0.02 }) }
      for (let i = 0; i < some(44 * big); i++) { const t = rnd(0, 2 * PI), o = ring(t), side = ring(t + 1.57), f = rnd(2, 6) * big, on = rnd(4, 13) * big; puff(SPARK, ...b, ...w.map((q, j) => q * on + o[j] * f + side[j] * 5), rnd(0.25, 0.6), rnd(0.05, 0.1), 0.02, i % 3 ? hot : pale, dim, 5, 1.4, late) }
      dust(X, Y - 0.9, Z, 14 * big, 0.6, 6 * big, [0.5, 0.52, 0.55], late); lamp(X, Y, Z, 7 * big, hot.map(q => q * 0.5), 0.5); if (big > 1.3) { disc(RING, X, Y - 0.9, Z, 6.5, 0.5, hot, late); disc(CRACK, X, Y - 0.9, Z, 4, 4, hot, late); for (let i = 0; i < some(12); i++) { const t = rnd(0, 2 * PI), k = rnd(2, 5); lump([X + cos(t), Y - 0.8, Z + sin(t)], [X + cos(t) * k + dx * 3, Y - 0.9, Z + sin(t) * k + dz * 3], rnd(0.7, 1.2), rnd(0.15, 0.4), 3, rnd(1.5, 3.5), late) } }
    },
    /** Off with it: what the feet tear up, and the air that flies past. far: how far to go. */
    rasenrush(x, y, z, dx, dz, far, big = 1) {
      const hot = [0.45, 1.25, 2.6], dim = [0.05, 0.25, 0.8]; disc(CRACK, x, y, z, 1.5 * big, 2.5, hot); dust(x, y, z, 16, 0.4, 5, [0.55, 0.56, 0.58])
      for (let i = 0; i < some(34); i++) { const k = rnd(0.5, far + 1.5), a = rnd(-1.7, 1.7), late = k / far * 0.22; puff(SPARK, x + dx * k - dz * a, y + rnd(0.2, 2.6), z + dz * k + dx * a, -dx * 9, 0, -dz * 9, rnd(0.14, 0.26), 0.05, 0.015, hot, dim, 0, 0.2, late) }
      for (let i = 0, n = Math.ceil(far * 1.2); i < n; i++) { const k = i / n; dust(x + dx * far * k, y, z + dz * far * k, 4, 0.2, 2.6, [0.5, 0.5, 0.5], k * 0.24) }
    },
    /** Somebody comes out of thin air, or was never there: one white cloud. */
    poof(x, y, z, size = 1) {
      for (let i = 0; i < some(34); i++) { const t = rnd(0, 2 * PI), u = rnd(-0.6, 1), c = Math.sqrt(1 - u * u), v = rnd(1.6, 4.6) * size, g = rnd(0.72, 0.95); puff(SMOKE, x + cos(t) * c * 0.25, y + 0.95 + u * 0.75, z + sin(t) * c * 0.25, cos(t) * c * v, u * v * 0.6 + 0.4, sin(t) * c * v, rnd(0.45, 0.95), 0.35 * size, rnd(0.8, 1.35) * size, [g, g, g * 1.03], [g * 0.8, g * 0.82, g * 0.88], -0.5, 3.4) }
    },
    /** The sky closes, a dragon of lightning winds out of it and comes down on X, Y, Z after so many seconds. */
    kirin(X, Y, Z, late) {
      const S = [X + 7, Y + 34, Z - 6], hot = [0.9, 1.5, 3], pale = [1.9, 2.3, 3], sky = some(24)
      M.sign(SWIRL, S, ...flat(34), late + 1.6, [0.35, 0.55, 1.2]); M.sign(SWIRL, [S[0], S[1] - 1.5, S[2]], ...flat(17), late + 1, [0.7, 1.1, 2.2], 0.6)
      for (let i = 0; i < some(90); i++) { const t = rnd(0, 2 * PI), k = 4 + 26 * Math.sqrt(random()), g = rnd(0.05, 0.13), w = rnd(0, late * 0.5); puff(SMOKE, S[0] + cos(t) * k, S[1] + rnd(-1.5, 3), S[2] + sin(t) * k, -sin(t) * 2.4, 0, cos(t) * 2.4, late + 3.6 - w, 4, rnd(7, 11), [g, g * 1.05, g * 1.3], [g * 0.7, g * 0.75, g], 0, 0.1, w) }
      for (let i = 0; i < sky; i++) { const t = rnd(0, 2 * PI), k = rnd(3, 24), at = [S[0] + cos(t) * k, S[1] - 1, S[2] + sin(t) * k]; M.tube(BOLT, at, [rnd(-13, 13), rnd(-3, 1), rnd(-13, 13)], 0.3, 0.12, 0.34, i % 3 ? hot : pale, { wind: 2.2, late: 0.3 + (i / sky) ** 0.6 * (late - 0.4) }) }
      const way = [X - S[0], Y - S[1], Z - S[2]], go = 3; M.tube(DRAGON, S, way, 1.6, 2.4, go, [0.9, 1.7, 3.2], { wind: 4.2, turns: 1.5, late: late - go / 1.9 }); for (let i = 0; i < 9; i++) { const k = i / 9; M.tube(BOLT, S.map((q, j) => q + way[j] * k * 0.8), way.map(q => q * 0.3 + rnd(-4, 4)), 0.22, 0.08, 0.4, pale, { wind: 1.8, late: late - 1.05 + k * 0.95 }) }
      const b = [X, Y + 0.8, Z]; M.tube(LIGHT, [X, Y - 1, Z], [2, 38, -1.6], 3.4, 2, 1.1, pale, { late }); for (let i = 0; i < 12; i++) { const t = rnd(0, 2 * PI), k = rnd(1, 8); M.tube(BOLT, [X + cos(t) * k, Y, Z + sin(t) * k], [7 - cos(t) * k + rnd(-6, 6), 34, -6 - sin(t) * k + rnd(-6, 6)], 0.34, 0.2, 0.45, i % 2 ? hot : pale, { wind: 2.4, late: late + 0.35 + i * 0.15 }) } for (let i = 0; i < 4; i++) M.tube(BOLT, [X, Y, Z], [7 + rnd(-3, 3), 34, -6 + rnd(-3, 3)], 0.6, 0.45, 0.5 + i * 0.12, pale, { wind: 2.6, late: late + i * 0.1 }); M.ball(PLASMA, b, 1, 11, 1.9, hot, { late }); M.ball(PLASMA, b, 0.6, 6.5, 1.5, pale, { late }); M.ball(PLASMA, b, 0.4, 3, 2.3, pale, { late: late + 0.1 })
      for (const [r, l, w] of [[26, 1.1, 0], [17, 0.9, 0.16], [30, 1.5, 0.34]]) { M.ball(SHOCK, b, 1.5, r, l, hot, { late: late + w }); disc(RING, X, Y, Z, r * 0.9, l, w ? hot : pale, late + w) } disc(CRACK, X, Y, Z, 15, 9, hot, late); blast(X, Y + 1, Z, 5, 4, late + 0.05)
      for (let i = 0; i < some(26); i++) { const t = rnd(0, 2 * PI), k = rnd(5, 15); M.tube(BOLT, [X, Y + 0.3, Z], [cos(t) * k, rnd(0, 2.5), sin(t) * k], 0.24, 0.05, 0.4, i % 2 ? hot : pale, { wind: 1.1, late: late + 0.05 + i * 0.07 }) }
      sparks(X, Y + 1, Z, 170, 24, pale, [0.2, 0.4, 1.4], late, 14); dust(X, Y, Z, 60, 2, 17, [0.3, 0.31, 0.36], late + 0.08); dust(X, Y + 1, Z, 34, 1.5, 9, [0.2, 0.21, 0.26], late + 0.3)
      for (let i = 0; i < some(34); i++) { const t = rnd(0, 2 * PI), k = rnd(4, 14); lump([X + cos(t) * 1.4, Y, Z + sin(t) * 1.4], [X + cos(t) * k, Y, Z + sin(t) * k], rnd(1, 1.9), rnd(0.25, 0.85), 3, rnd(3, 8), late) } for (let i = 0; i < some(30); i++) { const t = rnd(0, 2 * PI), k = rnd(0, 4); puff(SMOKE, X + cos(t) * k, Y + rnd(0, 2), Z + sin(t) * k, cos(t), rnd(2, 5), sin(t), rnd(2.4, 4), 1.8, rnd(4, 6.5), [0.24, 0.27, 0.36], [0.13, 0.14, 0.18], -0.3, 0.7, late + rnd(1, 2.1)) }
    },
    // ---- what goes with the bodies of shows.js
    petals(x, y, z, r) { for (let i = 0; i < some(26 + r * 10); i++) { const t = rnd(0, 2 * PI), k = r * Math.sqrt(random()), g = rnd(0.8, 1.15); puff(SHARD, x + cos(t) * k, y + rnd(0, 0.6), z + sin(t) * k, -sin(t) * 3, rnd(2, 6), cos(t) * 3, rnd(0.9, 1.9), rnd(0.12, 0.2), 0.1, [g, 0.55 * g, 0.72 * g], [0.8, 0.4, 0.55], 2.5, 1.5, rnd(0, 0.25)) } },
    /** Earth thrown up by who digs. */
    diggings(x, y, z, r) { dust(x, y, z, 6 + r * 6, r * 0.4, r * 2, [0.34, 0.25, 0.17]); for (let i = 0; i < some(4 + r * 5); i++) { const t = rnd(0, 2 * PI), k = rnd(0.2, 0.7) * r; lump([x + cos(t) * k * 0.4, y - 0.1, z + sin(t) * k * 0.4], [x + cos(t) * k * 2, y, z + sin(t) * k * 2], rnd(0.5, 0.9), rnd(0.1, 0.26), 3, rnd(1, 2.4)) } },
    /** Rings of air out of an open mouth. */
    roar(x, y, z, dx, dz) { for (let i = 0; i < 4; i++) M.ball(SHOCK, [x + dx, y, z + dz], 0.4, 2.4 + i * 0.7, 0.45, [1.3, 1.15, 0.8], { to: [x + dx * (4 + i), y, z + dz * (4 + i)], late: i * 0.08 }) },
    /** Jaws that close: two rows of slashes meet. */
    bite(x, y, z) { for (const n of [1, -1]) for (let i = -2; i < 3; i++) M.tube(LIGHT, [x + i * 0.55, y + n * 2.1, z + i * 0.2], [0, -n * 2, 0], 0.16, 0.02, 0.35, [2.4, 1.5, 0.7], { late: Math.abs(i) * 0.02 }); sparks(x, y, z, 34, 9, [2.6, 1.4, 0.5], [0.8, 0.25, 0.1]) },
    /** A tail that goes all the way round. */
    sweep(x, y, z, r) { for (let i = 0; i < some(40); i++) { const t = i / some(40) * 2 * PI, c = cos(t), s = sin(t); puff(SMOKE, x + c * r * 0.8, y + rnd(0.2, 1.6), z + s * r * 0.8, -s * 9 + c * 4, rnd(0.5, 2.5), c * 9 + s * 4, rnd(0.5, 0.9), 0.5, 1.7, [0.46, 0.4, 0.33], [0.3, 0.26, 0.22], 0, 1.6, i / some(40) * 0.42) } disc(RING, x, y, z, r * 1.25, 0.6, [1.5, 1.2, 0.8], 0.1); M.ball(SHOCK, [x, y + 0.8, z], 1, r * 1.2, 0.5, [1.3, 1.1, 0.8], { late: 0.12 }) },
    /** Wax that lands and splashes. */
    waxwork(x, y, z, r) { const pale = [0.95, 0.9, 0.76]; for (let i = 0; i < some(46); i++) { const t = rnd(0, 2 * PI), v = rnd(1, r * 1.5); puff(SHARD, x, y + 0.2, z, cos(t) * v, rnd(2, 6), sin(t) * v, rnd(0.5, 1), rnd(0.14, 0.34), 0.1, pale, pale.map(v => v * 0.85), 13, 0.6, rnd(0, 0.12)) } },
    waxbreak(x, y, z, r) { const pale = [0.95, 0.9, 0.76]; for (let i = 0; i < some(26); i++) { const t = rnd(0, 2 * PI); puff(SHARD, x + cos(t) * r, y + rnd(-0.5, 0.6), z + sin(t) * r, cos(t) * 3, rnd(1, 4), sin(t) * 3, rnd(0.5, 1), rnd(0.12, 0.26), 0.08, pale, pale.map(v => v * 0.8), 12, 0.7) } },
    /** One goes up like powder, another like ten thousand kilos. */
    blast(x, y, z, r, el) { blast(x, y, z, r, el) },
  }
}
