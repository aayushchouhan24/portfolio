// What powers look like: fire, ice, lightning, sand, poison, blades of air. Three calls to the graphics card, whatever goes on: soft puffs, flat shapes and spikes. Each is written once, when it begins; from then on the card moves it by the clock alone.
import * as THREE from 'three'

const { PI, random, sin, cos, min, max, floor, hypot, atan2 } = Math, rnd = (a, b) => a + random() * (b - a), FIRE = 0, SMOKE = 1, SPARK = 2, SHARD = 3
const WARN = 0, RING = 1, SLASH = 2, BOLT = 3, PILLAR = 4, DOME = 5, CRACK = 6, ORB = 7, BEAM = 8, BLADE = 9
/** The elements of SHOTS in world/lords.js, and more. hot: its light, dim: what it burns out to, dust: what it stirs up, puff: what it is made of. */
const EL = [null,
  { hot: [2.6, 1.15, 0.28], dim: [0.5, 0.06, 0.01], dust: [0.1, 0.085, 0.08], puff: FIRE }, { hot: [0.75, 1.5, 2.2], dim: [0.3, 0.6, 0.95], dust: [0.75, 0.9, 1], puff: SMOKE }, { hot: [1.3, 0.85, 0.4], dim: [0.3, 0.2, 0.12], dust: [0.36, 0.29, 0.21], puff: SMOKE },
  { hot: [1.3, 1.8, 3], dim: [0.35, 0.4, 1], dust: [0.35, 0.4, 0.55], puff: SPARK }, { hot: [1.7, 1.25, 0.6], dim: [0.5, 0.36, 0.17], dust: [0.72, 0.55, 0.31], puff: SMOKE }, { hot: [0.6, 2.2, 0.4], dim: [0.1, 0.4, 0.08], dust: [0.2, 0.52, 0.14], puff: SMOKE },
  { hot: [1.5, 1.8, 1.9], dim: [0.4, 0.5, 0.55], dust: [0.6, 0.65, 0.68], puff: SPARK }, { hot: [1.1, 0.3, 2], dim: [0.12, 0.02, 0.2], dust: [0.035, 0.015, 0.06], puff: SMOKE }, { hot: [2.6, 0.8, 1.2], dim: [0.55, 0.05, 0.16], dust: [0.2, 0.1, 0.12], puff: FIRE }, { hot: [0.5, 1.2, 2.8], dim: [0.04, 0.12, 0.6], dust: [0.08, 0.09, 0.13], puff: FIRE }, { hot: [0.9, 1.9, 2.8], dim: [0.2, 0.5, 1], dust: [0.7, 0.85, 1], puff: SPARK }, { hot: [0.8, 2.3, 0.45], dim: [0.12, 0.4, 0.08], dust: [0.26, 0.36, 0.14], puff: SMOKE },
  { hot: [2.8, 0.16, 0.12], dim: [0.3, 0, 0], dust: [0.06, 0.008, 0.012], puff: SMOKE }, { hot: [0.55, 2.2, 0.85], dim: [0.08, 0.5, 0.2], dust: [0.5, 0.9, 0.58], puff: SMOKE }]
const NOISE = /* glsl */ `
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.0), f.x), f.y); }
  float fbm(vec2 p) { return n2(p) * 0.6 + n2(p * 2.1 + 7.3) * 0.28 + n2(p * 4.3 + 3.1) * 0.12; }`

/** world: createWorld()'s, still being built: its group and make(). few: on a phone. */
export function createVfx({ group, make, few }) {
  let now = 0
  const all = [], look = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }   // light is added, smoke covers: both in one picture
  /** n things that are written over in turn. parts: how many vec4 each has. */
  const pool = (n, geometry, parts, vertex, fragment, order, how = look) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index; g.setAttribute('position', geometry.attributes.position); if (geometry.attributes.normal) g.setAttribute('normal', geometry.attributes.normal)
    const at = parts.map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a }); g.instanceCount = n
    const m = new THREE.Mesh(g, make(`${parts.map(k => `attribute vec4 ${k};`).join('')}\n${vertex}`, fragment, how)); m.frustumCulled = false; m.renderOrder = order; m.visible = false; group.add(m); all.push(m)
    let next = 0, until = 0, from = n, to = 0
    return {
      add(life, ...rows) { rows.forEach((r, i) => at[i].set(r, next * 4)); from = min(from, next); to = max(to, next + 1); next = (next + 1) % n; until = max(until, now + life) },
      send() { m.visible = until > now; if (to <= from) return; for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(from * 4, (to - from) * 4); a.needsUpdate = true } from = n; to = 0 },
    }
  }
  const quad = new THREE.PlaneGeometry(2, 2)
  const puffs = pool(few ? 800 : 2600, quad, ['aFrom', 'aGo', 'aLook', 'aTint', 'aEnd'], /* glsl */ `
    // aFrom: where, when. aGo: how fast, how long. aLook: size at first and at last, kind, chance. aTint: its light, how it falls. aEnd: its light at last, how much the air holds it
    varying vec2 vUv; varying vec4 vLook, vC, vE; varying vec3 vAt;
    void main() {
      float t = uTime - aFrom.w, k = t / aGo.w;
      if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float hold = max(aEnd.w, 0.01); vec3 p = aFrom.xyz + aGo.xyz * (1.0 - exp(-hold * t)) / hold; p.y -= 0.5 * aTint.w * t * t;
      vAt = p; vUv = position.xy; vLook = vec4(k, t, aLook.zw); vC = aTint; vE = aEnd;
      float size = mix(aLook.x, aLook.y, 1.0 - (1.0 - k) * (1.0 - k)) * length(modelMatrix[0].xyz); vec4 eye = viewMatrix * modelMatrix * vec4(p, 1.0); vec2 q = position.xy;
      if (aLook.z > 1.5) { vec3 v = mat3(viewMatrix) * (aGo.xyz * exp(-hold * t) - vec3(0.0, aTint.w * t, 0.0)); float fast = length(v.xy); vec2 d = fast > 0.01 ? v.xy / fast : vec2(0.0, 1.0); q = d * q.y * (aLook.z > 2.5 ? 2.2 : 1.0 + min(fast * 0.35, 7.0)) + vec2(d.y, -d.x) * q.x; }
      else { float a = aLook.w * 6.283 + t * (aLook.w - 0.5) * 1.6; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; }
      eye.xy += q * size; gl_Position = projectionMatrix * eye;
    }`, common => /* glsl */ `
    ${common} ${NOISE}
    varying vec2 vUv; varying vec4 vLook, vC, vE; varying vec3 vAt;
    void main() {
      float k = vLook.x, r = length(vUv), kind = vLook.z, close = 0.12 + 0.88 * smoothstep(0.8, 6.0, distance(vAt, uEye)); if (r > 1.0) discard;   // close: right before our eyes it must not blind us
      vec3 c; float add, cover;
      if (kind < 0.5) {   // a flame: eaten away from its edge, white hot at first, red at last, then smoke
        float n = fbm(vUv * 1.7 + vec2(vLook.w * 40.0, vLook.w * 17.0 - vLook.y * 1.7)), body = (1.0 - r * r) * 1.25 - n * 0.75 - k * k * 0.75; if (body < 0.0) discard;
        float heat = clamp(body * 1.9 * (1.1 - k), 0.0, 1.0);
        c = mix(vE.rgb, vC.rgb, smoothstep(0.05, 0.5, heat)); c = mix(c, vec3(dot(vC.rgb, vec3(0.42))) + vC.rgb * 0.55, smoothstep(0.55, 1.0, heat));
        add = smoothstep(0.0, 0.16, body) * (1.0 - smoothstep(0.75, 1.0, k)); cover = add * 0.55;
      } else if (kind < 1.5) {   // smoke, mist, dust: covers what is behind it, lighter on top
        float n = fbm(vUv * 1.5 + vec2(vLook.w * 31.0, vLook.w * 13.0 + vLook.y * 0.35)), body = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.95);
        add = body * smoothstep(0.0, 0.08, k) * pow(1.0 - k, 1.3) * 0.75; cover = add; c = mix(vC.rgb, vE.rgb, k) * (0.65 + 0.75 * n) * (0.35 + 0.65 * clamp(dot(uAmb + uBeam * 0.6, vec3(0.4)), 0.25, 1.2));
      } else if (kind < 2.5) {   // a spark
        add = pow(1.0 - r, 2.2) * (1.0 - k * k); cover = 0.0; c = mix(vC.rgb, vE.rgb, k) * 1.7;
      } else {   // a splinter that turns in the light
        float d = abs(vUv.x) * 1.5 + abs(vUv.y); if (d > 1.0) discard;
        add = 1.0 - smoothstep(0.75, 1.0, k); cover = add; c = vC.rgb * (0.55 + 0.75 * step(0.0, vUv.x) + 1.4 * pow(max(0.0, sin(vLook.y * 13.0 + vLook.w * 40.0)), 10.0));
      }
      gl_FragColor = vec4(far(c, vAt) * add, cover) * close;
    }`, 4)
  const shapes = pool(few ? 90 : 220, quad, ['aFrom', 'aU', 'aV', 'aTint'], /* glsl */ `
    // aFrom: where, when. aU, aV: its two halves; how long, which. aTint: its light, chance
    varying vec2 vUv; varying vec4 vLook, vC; varying vec3 vAt;
    void main() {
      float t = uTime - aFrom.w, k = t / aU.w, kind = aV.w;
      if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 u = aU.xyz, v = aV.xyz, p;
      if (kind > 2.5 && kind < 4.5 || kind > 7.5) { vec3 to = uEye - aFrom.xyz, side = cross(v, to); u = side / max(length(side), 0.001) * aU.x; }   // stands along v and turns to us
      if (kind > 4.5 && kind < 5.5 || kind > 6.5 && kind < 7.5) { u = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * aU.x; v = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * aU.x; }
      p = aFrom.xyz + u * position.x + v * position.y; vAt = p; vUv = position.xy; vLook = vec4(k, t, kind, aTint.w); vC = vec4(aTint.rgb, length(v) / max(length(u), 0.01));
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
    }`, common => /* glsl */ `
    ${common} ${NOISE}
    varying vec2 vUv; varying vec4 vLook, vC; varying vec3 vAt;
    float line(float x, float w) { x = abs(x); return w / (x + w) * smoothstep(1.0, 0.0, x); }
    void main() {
      float k = vLook.x, t = vLook.y, kind = vLook.z, seed = vLook.w, r = length(vUv), a = atan(vUv.y, vUv.x), add = 0.0, cover = 0.0; vec3 c = vC.rgb;
      if (kind < 0.5) {   // here it will strike: it fills until it does
        if (r > 1.0) discard; add = smoothstep(0.86, 0.93, r) * smoothstep(1.0, 0.96, r) * 1.1 + step(r, k) * (0.16 + 0.35 * smoothstep(k - 0.16, k, r)) + 0.09; add *= smoothstep(0.0, 0.08, k) * (0.8 + 0.2 * sin(t * 24.0)); cover = add * 0.35;
      } else if (kind < 1.5) {   // a shock that runs outward
        float at = 1.0 - (1.0 - k) * (1.0 - k), n = fbm(vec2(a * 3.0, r * 3.0 + seed * 9.0)); add = smoothstep(at - 0.32, at, r + (n - 0.5) * 0.12) * smoothstep(at + 0.03, at, r) * (1.0 - k) * 1.5; cover = add * 0.2;
      } else if (kind < 2.5) {   // the trail of a blade, from one side to the other
        float way = (a + 2.2) / 4.4, head = min(1.0, k * 2.6), in_ = way / max(head, 0.01); if (way < 0.0 || way > head || r > 1.0) discard;
        float thin = mix(0.72, 0.97, 1.0 - sin(way * 3.1416)), body = smoothstep(thin - 0.22, 1.0, r) * smoothstep(1.0, 0.985, r), n = fbm(vec2(a * 2.0 - t * 5.0, r * 14.0));
        add = body * pow(in_, 1.4) * (1.0 - smoothstep(0.4, 1.0, k)) * (0.6 + n); c = mix(c, vec3(2.2), smoothstep(0.93, 1.0, r) * in_); cover = add * 0.25;
      } else if (kind < 3.5) {   // lightning: another way every moment
        float y = vUv.y * vC.w, step_ = floor(t * 22.0) + seed * 50.0, x = vUv.x + ((n2(vec2(y * 0.55, step_)) - 0.5) * 0.9 + (n2(vec2(y * 2.3, step_ + 9.0)) - 0.5) * 0.3) * (1.0 - pow(abs(vUv.y), 6.0)), z = vUv.x + (n2(vec2(y * 0.9, step_ + 31.0)) - 0.5) * 1.6;
        add = (line(x, 0.035) * 1.6 + line(z, 0.012) * 0.7 * step(0.3, h2(vec2(floor(y * 0.7), step_)))) * smoothstep(1.0, 0.7, abs(vUv.x)) * (1.0 - k) * (0.55 + 0.45 * h2(vec2(step_, 3.0))); c = mix(c, vec3(3.0), line(x, 0.02));
      } else if (kind < 4.5) {   // a column of light, or of flames
        float n = fbm(vec2(vUv.x * 2.0 + seed * 9.0, vUv.y * vC.w * 0.6 - t * 3.6)), body = 1.0 - abs(vUv.x) * (1.1 + 0.5 * vUv.y) - n * 0.65; add = smoothstep(0.0, 0.45, body) * smoothstep(1.0, 0.2, vUv.y) * sin(min(1.0, k * 4.0) * 1.57) * (1.0 - smoothstep(0.55, 1.0, k)); c = mix(c * 0.6, c * 1.5 + 0.3, smoothstep(0.3, 0.8, body)); cover = add * 0.3;
      } else if (kind < 5.5) {   // a room: nothing but its skin is seen
        if (r > 1.0) discard; float grow = min(1.0, k * 6.0); r /= grow; if (r > 1.0) discard; add = (pow(r, 7.0) * 0.55 + 0.035 + 0.12 * smoothstep(0.55, 0.8, fbm(vUv * 3.0 + t * 0.3))) * (1.0 - smoothstep(0.8, 1.0, k));
      } else if (kind < 6.5) {   // the ground bursts, and what is below glows for a while
        if (r > 1.0) discard; vec2 q = vUv * 3.2 + seed * 20.0; float n = abs(fbm(q) - 0.47) + abs(fract(a * 1.4324 + fbm(q * 0.6) * 0.8) - 0.5) * r * 0.22, rip = smoothstep(0.055 * (1.05 - r), 0.0, n), out_ = smoothstep(1.0, 0.45, r) * (1.0 - smoothstep(0.55, 1.0, k));
        cover = (rip * 0.85 + 0.28 * smoothstep(1.0, 0.0, r)) * out_; add = rip * out_ * pow(1.0 - k, 2.0) * 1.3;
      } else if (kind < 7.5) {   // a ball of it
        if (r > 1.0) discard; float n = fbm(vec2(a * 1.6 + t * 2.0, r * 2.6 - t * 3.0) + seed * 9.0); add = pow(max(0.0, 1.0 - r), 1.5) * (0.7 + 0.9 * n) * 1.5; c = mix(c, c * 0.5 + 1.8, smoothstep(0.5, 0.1, r)); cover = smoothstep(0.6, 0.2, r) * 0.6; add *= 1.0 - smoothstep(0.85, 1.0, k); cover *= 1.0 - smoothstep(0.85, 1.0, k);
      } else if (kind > 8.5) {   // a sword of light: its point runs ahead, its end follows
        float y = vUv.y * 0.5 + 0.5, head = min(1.0, k * 2.6), tail = smoothstep(0.3, 1.0, k), in_ = (y - tail) / max(head - tail, 0.01); if (in_ < 0.0 || in_ > 1.0) discard;
        float wide = 0.62 * smoothstep(0.0, 0.18, in_) * pow(1.0 - in_, 0.45) + 0.02, x = abs(vUv.x), guard_ = smoothstep(0.035, 0.0, abs(in_ - 0.16)) * step(x, 0.8), n = fbm(vec2(vUv.y * vC.w * 1.6 - t * 14.0, vUv.x * 3.0 + seed * 9.0));
        add = smoothstep(wide, wide * 0.35, x) * (0.8 + n) + guard_ * 0.9 + line(vUv.x, 0.05) * 0.35; add *= 1.0 - smoothstep(0.7, 1.0, k); c = mix(c, vec3(2.8), smoothstep(wide * 0.45, 0.0, x)); cover = add * 0.3;
      } else {   // a ray: thin while it aims, then wide
        float on = step(0.42, k), n = fbm(vec2(vUv.y * vC.w * 1.4 - t * 26.0, vUv.x * 2.0)), w = on * (1.0 - smoothstep(0.75, 1.0, k)); add = mix(line(vUv.x, 0.02) * 0.45, (smoothstep(0.75, 0.0, abs(vUv.x) + n * 0.3) * 1.5 + line(vUv.x, 0.12)) * w, on); c = mix(c, vec3(2.6), on * smoothstep(0.28, 0.0, abs(vUv.x))); cover = add * 0.2 * on;
      }
      if (add + cover < 0.004) discard; if (kind > 2.5 && (kind < 5.5 || kind > 6.5)) { float close = 0.1 + 0.9 * smoothstep(1.0, 8.0, distance(vAt, uEye)); add *= close; cover *= close; }
      gl_FragColor = vec4(kind > 5.5 && kind < 6.5 ? c * add + 0.02 * cover : far(c, vAt) * add, min(cover, 1.0));
    }`, 3)
  const spikes = pool(few ? 80 : 280, new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0.5, 0).toNonIndexed(), ['aFrom', 'aLean', 'aTint'], /* glsl */ `
    // aFrom: where, when. aLean: the way it points and how high, how long. aTint: its colour, how much light goes through
    varying vec3 vN, vAt; varying vec4 vC; varying float vUp;
    void main() {
      float t = uTime - aFrom.w, k = t / aLean.w; if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float tall = length(aLean.xyz), out_ = min(1.0, t / 0.11); out_ = out_ * (1.0 + 0.25 * sin(out_ * 3.1416)); out_ *= 1.0 - smoothstep(0.8, 1.0, k);
      vec3 y = aLean.xyz / tall, x = normalize(cross(y, vec3(0.31, 0.2, 0.93))), z = cross(x, y); mat3 turn = mat3(x, y, z); float wide = tall * 0.17;
      vec3 p = aFrom.xyz + turn * (position * vec3(wide, tall, wide) + vec3(0.0, (out_ - 1.0) * tall, 0.0)); vAt = p; vUp = position.y; vC = aTint; vN = normalize(turn * normalize(normal * vec3(1.0, 0.3, 1.0)));
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
    }`, common => /* glsl */ `
    ${common}
    varying vec3 vN, vAt; varying vec4 vC; varying float vUp;
    void main() {
      if (distance(vAt, uEye) < 1.3) discard;   // who is caught still sees out
      vec3 n = normalize(vN), d = normalize(uEye - vAt), flat_ = normalize(cross(dFdx(vAt), dFdy(vAt))); if (dot(flat_, d) < 0.0) flat_ = -flat_;
      float sun = max(0.0, dot(flat_, uSun)), rim = pow(1.0 - abs(dot(flat_, d)), 2.0); vec3 light = uAmb + uBeam * sun * 0.9 + 0.12;
      vec3 c = vC.rgb * mix(light, vec3(0.55) + light * 0.6, vC.a) * (0.7 + 0.45 * vUp) + vC.a * (rim * vec3(0.5, 0.9, 1.3) + pow(max(0.0, dot(reflect(-d, flat_), uSun)), 30.0) * 1.6);
      gl_FragColor = vec4(far(c, vAt), 1.0);
    }`, 0, { side: THREE.DoubleSide })

  // solid lumps that fly in a bow and tumble: rock, burning rock, ice
  const lumps = pool(few ? 40 : 90, new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), ['aFrom', 'aTo', 'aTint', 'aMore'], /* glsl */ `
    // aFrom: where, when. aTo: to where, how long. aTint: its colour, how much it glows. aMore: how large, how high the bow, chance, how much light goes through
    varying vec3 vAt, vOwn; varying vec4 vC; varying float vIce;
    void main() {
      float t = uTime - aFrom.w, k = t / aTo.w; if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      float still = step(distance(aFrom.xyz, aTo.xyz), 0.01), a = aMore.z * 6.28 + (1.0 - still) * t * (3.0 + aMore.z * 4.0), c = cos(a), s = sin(a); mat3 turn = mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0) * mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
      float n = fract(sin(dot(floor(position * 7.0 + 0.5), vec3(12.9, 78.2, 37.7))) * 43758.5); vOwn = position * (0.75 + 0.4 * n); float size = aMore.x * min(1.0, t * 7.0) * (1.0 - still * smoothstep(0.9, 1.0, k));
      vAt = mix(aFrom.xyz, aTo.xyz, k) + vec3(0.0, 4.0 * k * (1.0 - k) * aMore.y, 0.0) + turn * vOwn * size * mix(vec3(1.0), vec3(0.75, 1.5, 0.75), aMore.w); vC = aTint; vIce = aMore.w; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(vAt, 1.0);
    }`, common => /* glsl */ `
    ${common} ${NOISE}
    varying vec3 vAt, vOwn; varying vec4 vC; varying float vIce;
    void main() {
      if (distance(vAt, uEye) < 2.2) discard;   // nobody looks at one from the inside
      vec3 d = normalize(uEye - vAt), n = normalize(cross(dFdx(vAt), dFdy(vAt))); if (dot(n, d) < 0.0) n = -n;
      vec3 light = uAmb + uBeam * max(0.0, dot(n, uSun)) * 0.9 + 0.12; float spots = fbm(vOwn.xy * 4.0 + vOwn.z * 3.0), rip = smoothstep(0.09, 0.0, abs(spots - 0.48));
      vec3 c = vC.rgb * light * (0.7 + 0.6 * spots) + vC.a * (vec3(2.6, 0.9, 0.15) * rip + vec3(0.5, 0.1, 0.02)) + vIce * (pow(1.0 - abs(dot(n, d)), 2.0) * vec3(0.5, 0.9, 1.3) + 0.12);
      gl_FragColor = vec4(far(c, vAt), 1.0);
    }`, 0, { side: THREE.DoubleSide })

  // ---- what they are put together from
  const lump = (from, to, secs, size, el, bow = 0, late = 0) => lumps.add(secs + late, [...from, now + late], [...to, secs], [...(el === 2 ? [0.55, 0.8, 1] : el === 3 ? [0.4, 0.37, 0.33] : el === 5 ? [0.85, 0.6, 0.28] : [0.13, 0.1, 0.1]), el === 1 ? 1 : 0], [size, bow, random(), el === 2 ? 1 : 0])
  const puff = (kind, x, y, z, vx, vy, vz, life, a, b, hot, dim, fall = 0, hold = 1.5, late = 0) => puffs.add(life + late, [x, y, z, now + late], [vx, vy, vz, life], [a, b, kind, random()], [...hot, fall], [...dim, hold])
  const shape = (kind, x, y, z, u, v, life, tint, late = 0) => shapes.add(life + late, [x, y, z, now + late], [...u, life], [...v, kind], [...tint, random()])
  const disc = (kind, x, y, z, r, life, tint, late) => shape(kind, x, y + 0.06 + random() * 0.03, z, [r, 0, 0], [0, 0, r], life, tint, late)
  const spike = (x, y, z, lean, life, el, late = 0) => { const ice = el === 2, g = rnd(0.75, 1.1), c = ice ? [0.5, 0.8, 1] : el === 5 ? [0.85, 0.6, 0.28] : el === 8 ? [0.1, 0.05, 0.16] : el === 7 ? [0.88, 0.86, 0.78] : el === 12 ? [0.3, 0.2, 0.1] : [0.34, 0.3, 0.27]; spikes.add(life + late, [x, y, z, now + late], [...lean, life], [...c.map(v => v * g), ice ? 1 : 0]) }
  /** Some of an element, thrown about. fast: how fast, up: how much of that upward. */
  const throws = (el, x, y, z, n, r, fast, up = 0.5, size = 0.5, late = 0) => {
    const { hot, dim, dust, puff: kind } = EL[el]
    for (let i = 0; i < n; i++) {
      const t = rnd(0, 2 * PI), k = Math.sqrt(random()), vx = cos(t) * fast * k, vz = sin(t) * fast * k, vy = fast * up * rnd(0.3, 1.2), a = [x + cos(t) * r * k, y + rnd(0, 0.3), z + sin(t) * r * k]
      if (kind === FIRE) puff(FIRE, ...a, vx, vy + 1, vz, rnd(0.45, 0.95), size * rnd(0.6, 1), size * rnd(1.4, 2.1), hot, dim, -2, 2.4, late)
      else if (kind === SMOKE) puff(SMOKE, ...a, vx, vy * 0.6, vz, rnd(0.7, 1.5), size * rnd(0.5, 0.9), size * rnd(1.6, 2.6), dust, dust.map(v => v * 0.8), -0.3, 2.6, late)
      if (kind !== SMOKE || i % 2) puff(el === 2 || el === 3 ? SHARD : SPARK, ...a, vx * 1.6, vy * 1.8 + 1, vz * 1.6, rnd(0.35, 0.9), size * rnd(0.09, 0.2), size * 0.04, el === 3 ? [0.45, 0.36, 0.27] : hot, dim, el === 4 ? 4 : 11, 0.8, late)
    }
  }
  const smoke = (x, y, z, n, r, size, tint = [0.1, 0.09, 0.09], late = 0) => { for (let i = 0; i < n; i++) { const t = rnd(0, 2 * PI); puff(SMOKE, x + cos(t) * r * random(), y + rnd(0, 0.5), z + sin(t) * r * random(), cos(t) * 1.2, rnd(0.6, 2), sin(t) * 1.2, rnd(1, 2.1), size * 0.6, size * rnd(1.6, 2.4), tint, tint, -0.4, 1.4, late + rnd(0, 0.1)) } }
  const live = new Map()   // what hangs on somebody: `${name}${uid}` -> { left, ... }
  const hang = (name, uid, secs, more) => live.set(name + uid, { name, uid, left: secs, long: secs, due: 0, ...more })
  /** What flies through the air on its own: a ball that falls, or the great one that first grows. */
  const loose = []
  let crowd = []
  /** Where the mouth of a dragon is as it is drawn just now: what the server says is only nearly right. */
  const from = (uid, x, y, z) => { const v = crowd.find(m => m.uid === uid)?.mouth; return v && hypot(v.x - x, v.y - y, v.z - z) < 14 ? [v.x, v.y, v.z] : [x, y, z] }
  /** What leaves the mouth: a flash, and some of it in all directions. */
  const spit = (x, y, z, el) => { shape(ORB, x, y, z, [2.4, 0, 0], [0, 1, 0], 0.25, EL[el].hot); throws(el, x, y, z, few ? 5 : 12, 0.3, 6, 0.5, 0.8) }
  const FX = {
    /** A ring runs along the ground, up to r. As fast as in roam() of world/mobs.js. */
    wave(x, y, z, r, secs, el) {
      const { hot, dim, dust, puff: kind } = EL[el], n = few ? 26 : 56; disc(RING, x, y, z, r, secs, hot.map(v => v * 1.5)); disc(RING, x, y + 0.25, z, r, secs, hot); disc(CRACK, x, y, z, r * 0.5, 2.4, hot)
      for (let i = 0; i < n; i++) { const t = i / n * 2 * PI, c = cos(t), s = sin(t), fast = r * 2 / secs; puff(kind === FIRE ? FIRE : SMOKE, x + c * 0.6, y + 0.3, z + s * 0.6, c * fast, rnd(0.2, 1), s * fast, secs * 0.92, 0.35, rnd(0.9, 1.3), kind === FIRE ? hot : dust, kind === FIRE ? dim : dust, -0.3, 1.25 / secs); if (i % 2) puff(SPARK, x + c * 0.6, y + 0.4, z + s * 0.6, c * fast, rnd(1, 3), s * fast, secs * 0.8, 0.12, 0.04, hot, dim, 3, 1.25 / secs) }
    },
    /** Something falls out of the sky to a place one can see beforehand. */
    meteor(x, y, z, r, secs, el, soft) { FX.warn(x, y, z, r, secs, el, soft); const lean = rnd(-3, 3); loose.push({ from: [x + lean, y + 17, z + rnd(-3, 3)], to: [x, y + 0.4, z], left: 0.55, wait: max(0, secs - 0.55), long: 0.55, el, size: 0.75 })
      if (r < 2.5) return   // a large one: a rock that comes from far up, or is torn out of the ground first
      const fly = min(secs, 0.9), over = [x + lean * 3, y + 26, z + rnd(-8, 8)]
      if (el === 3) { const s = rnd(1.1, 1.7), out = [x + lean * 1.6, y - 1, z + rnd(-4, 4)], up = [out[0], y + 11, out[2]]; lump(out, up, max(0.3, secs - 0.45), s, 3); lump(up, [x, y + 0.6, z], 0.45, s, 3, 0, max(0.3, secs - 0.45)); throws(3, out[0], y + 0.2, out[2], 6, 1, 4, 1.2, 0.6) } else lump(over, [x, y + 0.6, z], fly, rnd(1.1, 1.8), el, 0, secs - fly)
    },
    /** Something thrown in a bow from a mouth to a place on the ground. */
    lob(x, y, z, X, Y, Z, r, secs, el, uid, bow = 7, size = 0.9) { const at = from(uid, x, y, z); spit(...at, el); lump(at, [X, Y + 0.4, Z], secs, size, el, bow); loose.push({ from: at, to: [X, Y + 0.4, Z], left: secs, long: secs, wait: 0, el, size: size * 0.9, bow }) },
    /** Up into the sky. */
    toss(x, y, z, X, Y, Z, el, uid) { const at = from(uid, x, y, z); spit(...at, el); lump(at, [X, Y, Z], 0.9, 1.1, el); loose.push({ from: at, to: [X, Y, Z], left: 0.9, long: 0.9, wait: 0, el, size: 1 }) },
    /** A moment of a ray that goes on and on. */
    ray(x, y, z, X, Y, Z, el, uid, late = 0) {
      [x, y, z] = from(uid, x, y, z)
      const { hot, dim, dust, puff: kind } = EL[el], d = hypot(X - x, Y - y, Z - z) || 1, way = [(X - x) / d, (Y - y) / d, (Z - z) / d]
      shape(BEAM, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [el === 1 ? 3 : 2.2, 0, 0], [(X - x) / 2, (Y - y) / 2, (Z - z) / 2], 0.6, hot, late - 0.26); shape(ORB, X, Y, Z, [3, 0, 0], [0, 1, 0], 0.22, hot, late); shape(ORB, x, y, z, [2.4, 0, 0], [0, 1, 0], 0.2, hot, late)
      for (let i = 0, n = few ? 9 : 26; i < n; i++) { const k = random() * d * 0.8, s = () => rnd(-0.5, 0.5) * (0.4 + k * 0.06); puff(kind === FIRE ? FIRE : SMOKE, x + way[0] * k + s(), y + way[1] * k + s(), z + way[2] * k + s(), way[0] * 16, way[1] * 16, way[2] * 16, rnd(0.25, 0.5), 0.5, rnd(1.2, 2.2), kind === FIRE ? hot : dust, kind === FIRE ? dim : dust, 0, 1, late) }
      throws(el, X, Y, Z, few ? 4 : 9, 0.6, 5, 1, 0.9, late); if (Y < y) { disc(CRACK, X, Y - 0.5, Z, 2.6, 2.4, hot, late); if (el === 2) FX.freeze(X, Y - 0.7, Z, 1.2) }
    },
    /** Ice that grows where the cold has been. */
    freeze(x, y, z, r) { for (let i = 0; i < 3; i++) { const t = rnd(0, 2 * PI), k = rnd(0.2, 1) * r, h = rnd(0.8, 2.2); spike(x + cos(t) * k, y, z + sin(t) * k, [cos(t) * h * 0.4, h, sin(t) * h * 0.4], rnd(1.8, 3.2), 2) } },
    /** A moment of a storm out of a mouth: narrow there, wide where it arrives. */
    gust(x, y, z, X, Y, Z, el, uid) {
      [x, y, z] = from(uid, x, y, z)
      const { hot, dim, dust } = EL[el], d = hypot(X - x, Y - y, Z - z) || 1, way = [(X - x) / d, (Y - y) / d, (Z - z) / d], fast = d * 1.9
      shape(ORB, x, y, z, [2.6, 0, 0], [0, 1, 0], 0.2, hot)
      for (let i = 0, n = few ? 16 : 46; i < n; i++) { const s = () => rnd(-0.22, 0.22) * fast, v = [way[0] * fast + s(), way[1] * fast + s() * 0.7, way[2] * fast + s()], life = rnd(0.55, 0.8), k = random() * 0.1; if (i % 3) puff(SMOKE, x + v[0] * k, y + v[1] * k, z + v[2] * k, ...v, life, 0.5, rnd(2, 3.4), dust, dust, 0, 0.9); else puff(SHARD, x + v[0] * k, y + v[1] * k, z + v[2] * k, ...v, life, 0.16, 0.1, hot, dim, 2, 0.6) }
      const t = rnd(0, 2 * PI), r = rnd(0, 0.13 * d); FX.freeze(X + cos(t) * r, Y - 0.7, Z + sin(t) * r, 1.6)
    },
    /** What holds somebody: roots, or a block of ice around them. */
    holds(x, y, z, secs, el) {
      for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI, h = el === 2 ? rnd(2.2, 3.4) : rnd(1.6, 2.6), k = el === 2 ? 0.95 : el === 5 ? 1.7 : 1.3; spike(x + cos(t) * k, y - 0.1, z + sin(t) * k, [cos(t) * h * (el === 2 ? 0.08 : -0.38), h, sin(t) * h * (el === 2 ? 0.08 : -0.38)], secs, [2, 5, 7, 8].includes(el) ? el : 12, i * 0.02) }
      disc(CRACK, x, y, z, 2.6, secs + 0.6, EL[el].hot); throws(el, x, y + 0.3, z, 10, 0.8, 3, 1, 0.5)
    },
    /** Its foot comes down. */
    tread(x, y, z, k) { for (let i = 0; i < 6; i++) { const t = rnd(0, 2 * PI); puff(SMOKE, x + cos(t) * k * 0.5, y + 0.1, z + sin(t) * k * 0.5, cos(t) * 2, 0.4, sin(t) * 2, 0.9, 0.3, 1.1, [0.42, 0.37, 0.32], [0.3, 0.27, 0.24], -0.2, 2.6) } },
    /** The greatest: it grows above him, then it comes down. */
    doom(x, y, z, X, Y, Z, secs, el) { loose.push({ from: [x, y, z], to: [X, Y + 0.6, Z], left: secs, long: secs, wait: 0, el, size: 3.4, grows: 0.62 }); for (let i = 0; i < 4; i++) disc(RING, X, Y, Z, 5.5, 0.6, EL[el].hot, i * secs / 4) },
    /** A moment of a wave of sand as wide as the place. */
    surge(x, y, z, vx, vz, half) { const { dust } = EL[5], d = hypot(vx, vz) || 1; for (let i = 0, n = few ? 16 : 44; i < n; i++) { const s = rnd(-half, half), up = random() ** 1.5 * 3.6, k = rnd(0.7, 1.15); puff(SMOKE, x + vz / d * s, y + up, z - vx / d * s, vx * (0.9 + up * 0.08), rnd(0, 2.5), vz * (0.9 + up * 0.08), rnd(0.4, 0.7), 0.9, 1.7, dust.map(v => v * k), dust.map(v => v * k * 0.8), 2, 0.4); if (i % 5 === 0) spike(x + vz / d * s, y - 0.2, z - vx / d * s, [vx * 0.16, rnd(2, 3.4), vz * 0.16], 0.45, 5) } },
    /** One turn of a whirlwind. */
    whirl(x, y, z, el, big = 1) { const { hot, dim, dust, puff: kind } = EL[el]; if (big > 1) for (let i = 0; i < (few ? 6 : 14); i++) { const up = rnd(0, 11), r = 0.8 + up * 0.38, t = rnd(0, 2 * PI), v = 9 + up; puff(SHARD, x + cos(t) * r, y + up, z + sin(t) * r, -sin(t) * v, 2, cos(t) * v, 0.6, 0.26, 0.2, el === 5 ? [0.75, 0.56, 0.3] : i % 3 ? [0.16, 0.42, 0.08] : [0.36, 0.22, 0.1], el === 5 ? [0.5, 0.36, 0.2] : [0.1, 0.25, 0.05], 0, 1.6) }
      for (let i = 0, n = (few ? 7 : 15) * big; i < n; i++) { const up = i / n * 5.5 * big, r = 0.4 * big + up * 0.32, t = rnd(0, 2 * PI), c = cos(t), s = sin(t), v = 5 + up; puff(kind === FIRE ? FIRE : SMOKE, x + c * r, y + up, z + s * r, -s * v, 1.6, c * v, 0.42, 0.4 + up * 0.06, 0.75 + up * 0.12, kind === FIRE ? hot : dust, kind === FIRE ? dim : dust.map(v => v * 0.8), 0, 2); if (i % 3 === 0) puff(SPARK, x + c * r, y + up, z + s * r, -s * v * 1.4, 2, c * v * 1.4, 0.45, 0.1, 0.03, hot, dim, 0, 1.5) } },
    /** The place where something is about to come down. */
    warn(x, y, z, r, secs, el, soft) { if (soft) { disc(CRACK, x, y, z, r * 1.2, secs * 1.8, EL[el].hot); throws(el === 1 ? 1 : 3, x, y, z, 4, r * 0.5, 2, 1, 0.35); return }   // from a dragon: the ground only cracks and glows
      disc(WARN, x, y, z, r, secs, el === 2 ? [0.6, 1.2, 1.8] : el === 4 ? [1.1, 1.2, 2.2] : el === 6 ? [0.7, 1.8, 0.4] : el === 8 ? [1.2, 0.3, 1.8] : [2, 0.5, 0.15]) },
    strike(x, y, z, el, r = 1.6) {
      const { hot } = EL[el]
      if (el === 4) { for (let i = 0; i < 2; i++) shape(BOLT, x, y + 11, z, [2.4, 0, 0], [rnd(-1.5, 1.5), 11, rnd(-1.5, 1.5)], rnd(0.28, 0.45), hot); shape(PILLAR, x, y + 3, z, [r * 0.9, 0, 0], [0, 3.4, 0], 0.4, hot); shape(ORB, x, y + 0.6, z, [r * 1.5, 0, 0], [0, 1, 0], 0.22, hot) }
      else if (el === 2 || el === 3 || el === 5 || el === 12) for (let i = 0; i < 9; i++) { const t = i ? rnd(0, 2 * PI) : 0, k = i ? rnd(0.3, 1) : 0, h = (i ? rnd(0.9, 1.9) : 2.9) * r * 0.7; spike(x + cos(t) * k * r * 0.8, y - 0.1, z + sin(t) * k * r * 0.8, [cos(t) * k * h * 0.5, h, sin(t) * k * h * 0.5], rnd(0.9, 1.4), el, i * 0.012) }
      else shape(PILLAR, x, y + 2.6, z, [r * 1.1, 0, 0], [0, 2.9, 0], 0.75, hot)
      throws(el, x, y + 0.2, z, few ? 7 : 13, r * 0.6, 4.5, 1, 0.5 * r / 1.6); disc(CRACK, x, y, z, r * 1.5, 2.6, hot); disc(RING, x, y, z, r * 2, 0.4, hot)
    },
    /** Somebody heavy comes down. */
    slam(x, y, z, r, el) { const { hot, dust } = EL[el]; disc(RING, x, y, z, r * 1.35, 0.55, hot); disc(RING, x, y, z, r, 0.75, dust.map(v => v * 1.6), 0.06); disc(CRACK, x, y, z, r * 0.95, 3.4, hot); const n = few ? 10 : 22; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI; puff(SMOKE, x + cos(t) * 0.8, y + 0.2, z + sin(t) * 0.8, cos(t) * r * 3, rnd(0.3, 1.2), sin(t) * r * 3, rnd(0.7, 1.3), 0.35, rnd(0.9, 1.5), [0.42, 0.37, 0.32], [0.3, 0.27, 0.24], -0.2, 3.2) } throws(el === 1 || el > 8 ? el : 3, x, y + 0.2, z, 12, 1.5, 6, 1, 0.55) },
    burst(x, y, z, el, size = 1) { const { hot } = EL[el]; shape(ORB, x, y, z, [size * 1.7, 0, 0], [0, 1, 0], 0.24, hot); throws(el, x, y, z, floor((few ? 8 : 15) * min(1.6, size)), 0.2, 5 * size, 0.7, 0.5 * size); if (el === 1 || el > 8) smoke(x, y, z, 4, 0.5, 0.7 * size, undefined, 0.15) },
    /** A blade goes round. how: 0 to the left, 1 to the right, 2 from above. */
    slash(x, y, z, yaw, r, el, how) {
      const fx = -sin(yaw), fz = -cos(yaw), sx = cos(yaw), sz = -sin(yaw), { hot, dim } = EL[el], side = how === 1 ? -1 : 1, up = how === 2
      shape(SLASH, x, y, z, up ? [fx * r, 0, fz * r] : [fx * r, -0.12 * r, fz * r], up ? [0, -r, 0] : [sx * r * side, 0.22 * r, sz * r * side], up ? 0.42 : 0.36, hot)
      for (let i = 0; i < 9; i++) { const t = rnd(-1.1, 1.1), c = cos(t) * r * 0.9, s = sin(t) * r * 0.9, p = up ? [x + fx * c, y + s, z + fz * c] : [x + fx * c + sx * s, y, z + fz * c + sz * s]; puff(EL[el].puff === FIRE ? FIRE : SPARK, ...p, fx * 4 + sx * side * 3, rnd(0, 2), fz * 4 + sz * side * 3, rnd(0.25, 0.5), EL[el].puff === FIRE ? 0.35 : 0.07, EL[el].puff === FIRE ? 0.7 : 0.03, hot, dim, 3, 2, 0.05) }
    },
    /** A ray that first aims and then strikes. */
    beam(x, y, z, X, Y, Z, el, secs) { const { hot } = EL[el]; shape(BEAM, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [0.85, 0, 0], [(X - x) / 2, (Y - y) / 2, (Z - z) / 2], secs, hot); for (let i = 0; i < 10; i++) { const k = i / 9; throws(el, x + (X - x) * k, y + (Y - y) * k - 0.3, z + (Z - z) * k, 2, 0.4, 2, 1, 0.4, secs * 0.45) } },
    /** A power that flies from one to another. */
    punch(x, y, z, X, Y, Z, el) { const { hot } = EL[el], d = hypot(X - x, Y - y, Z - z) || 1, n = min(16, floor(d * 2) + 4); if (el === 4) shape(BOLT, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [0.9, 0, 0], [(X - x) / 2, (Y - y) / 2, (Z - z) / 2], 0.35, hot); else for (let i = 0; i < n; i++) { const k = i / n; throws(el, x + (X - x) * k, y + (Y - y) * k, z + (Z - z) * k, 1, 0.15, 1.2, 0.4, 0.5 + k * 0.3, k * 0.16) } shape(ORB, X, Y, Z, [1.6, 0, 0], [0, 1, 0], 0.25, hot, 0.16); throws(el, X, Y, Z, 12, 0.3, 6, 0.6, 0.6, 0.17) },
    // ---- the powers one wins
    /** Lightning out of a clear sky: one great bolt, small ones all around it, and it runs on over the ground. X, Y, Z: the hand that called it. */
    thunder(x, y, z, X, Y, Z) {
      const { hot, dim } = EL[4], gold = [2.8, 2.1, 0.6]; shape(BOLT, (X + x) / 2, Y + 6, (Z + z) / 2, [0.7, 0, 0], [(x - X) / 2, 6, (z - Z) / 2], 0.25, gold); shape(ORB, X, Y, Z, [1.4, 0, 0], [0, 1, 0], 0.25, gold)
      for (let i = 0; i < 4; i++) shape(BOLT, x, y + 14, z, [i ? 2.2 : 4, 0, 0], [rnd(-2, 2), 14, rnd(-2, 2)], rnd(0.35, 0.6), i % 2 ? gold : hot, 0.06 + i * 0.05)
      for (let i = 0; i < 7; i++) { const t = i / 7 * 2 * PI + rnd(0, 0.5), r = rnd(2.6, 5), a = cos(t) * r, b = sin(t) * r; shape(BOLT, x + a, y + 5, z + b, [1.1, 0, 0], [rnd(-1, 1), 5, rnd(-1, 1)], 0.3, hot, 0.12 + i * 0.045); shape(BOLT, x + a / 2, y + 0.35, z + b / 2, [0.6, 0, 0], [a / 2, 0.15, b / 2], 0.4, i % 2 ? gold : hot, 0.1 + i * 0.03) }
      shape(PILLAR, x, y + 5, z, [2.4, 0, 0], [0, 5.4, 0], 0.55, hot, 0.05); shape(ORB, x, y + 1, z, [6, 0, 0], [0, 1, 0], 0.2, gold, 0.05); disc(RING, x, y, z, 6.5, 0.45, gold, 0.06); disc(RING, x, y, z, 4, 0.6, hot, 0.14); disc(CRACK, x, y, z, 4.6, 3.2, hot, 0.05)
      for (let i = 0, n = few ? 16 : 44; i < n; i++) { const t = rnd(0, 2 * PI), v = rnd(4, 12); puff(SPARK, x, y + 0.4, z, cos(t) * v, rnd(3, 11), sin(t) * v, rnd(0.4, 0.9), 0.13, 0.03, i % 2 ? gold : hot, dim, 14, 0.8, 0.06) } smoke(x, y, z, few ? 3 : 7, 1.6, 1, [0.12, 0.12, 0.15], 0.2)
    },
    /** Blue fire out of the mouth, with two flames that wind around it. */
    dragonfire(x, y, z, X, Y, Z) {
      const { hot, dim } = EL[10], d = hypot(X - x, Y - y, Z - z) || 1, w = [(X - x) / d, (Y - y) / d, (Z - z) / d], l = hypot(w[0], w[2]) || 1, s = [w[2] / l, 0, -w[0] / l], u = [w[1] * s[2], w[2] * s[0] - w[0] * s[2], -w[1] * s[0]], pale = [1.4, 2.2, 3]
      shape(BEAM, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [2.6, 0, 0], [(X - x) / 2, (Y - y) / 2, (Z - z) / 2], 0.8, hot, -0.2); shape(ORB, x, y, z, [2, 0, 0], [0, 1, 0], 0.4, pale)
      for (let i = 0, n = few ? 26 : 84; i < n; i++) { const k = i / n, a = k * d * 1.5 + (i % 2) * PI, r = 0.35 + k * 1.3, o = [0, 1, 2].map(j => s[j] * cos(a) * r + u[j] * sin(a) * r), v = 9; puff(FIRE, x + w[0] * d * k + o[0], y + w[1] * d * k + o[1], z + w[2] * d * k + o[2], w[0] * v + o[0] * 2, w[1] * v + o[1] * 2, w[2] * v + o[2] * 2, rnd(0.4, 0.7), 0.35 + k * 0.5, 0.9 + k * 0.9, i % 5 ? hot : pale, dim, -2, 2, k * 0.28) }
      for (let i = 1; i < 4; i++) { const k = i / 4 * d; shape(RING, x + w[0] * k, y + w[1] * k, z + w[2] * k, s.map(v => v * (1 + i * 0.6)), u.map(v => v * (1 + i * 0.6)), 0.35, pale, i * 0.08) }
      FX.burst(X, Y, Z, 10, 2.4); throws(10, X, Y, Z, few ? 8 : 22, 0.8, 8, 0.8, 1.1, 0.26); disc(RING, X, Y - 0.4, Z, 4.5, 0.5, hot, 0.26); disc(CRACK, X, Y - 0.5, Z, 3, 2.6, hot, 0.26)
    },
    /** A black hole over the ground: all runs into it, then it lets go. */
    darkness(x, y, z, r) {
      const { hot, dim } = EL[8], black = [0.012, 0.004, 0.02], late = 0.55; disc(CRACK, x, y, z, r * 0.9, 2.6, hot); shape(DOME, x, y + 0.5, z, [r * 0.8, 0, 0], [0, 1, 0], 0.9, hot.map(v => v * 0.8))
      for (let i = 0, n = few ? 40 : 120; i < n; i++) { const t = rnd(0, 2 * PI), k = r * rnd(0.35, 1), c = cos(t), s = sin(t), v = k / late, by = i % 3 === 0; puff(by ? SPARK : SMOKE, x + c * k, y + rnd(0.1, 1.6), z + s * k, -c * v - s * v * 0.7, rnd(0.6, 2.4), -s * v + c * v * 0.7, late, by ? 0.09 : 0.8, by ? 0.14 : 0.3, by ? hot : black, by ? dim : black, 0, 0.1, rnd(0, 0.18)) }
      loose.push({ from: [x, y + 3, z], to: [x, y + 3, z], left: late + 0.1, long: late + 0.1, wait: 0, el: 8, size: 1.6 })
      for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI; spike(x + cos(t) * r * 0.55, y - 0.2, z + sin(t) * r * 0.55, [-cos(t) * 1.4, 3, -sin(t) * 1.4], 1.1, 8, late + i * 0.012) }
      disc(RING, x, y, z, r, 0.5, hot, late); disc(RING, x, y, z, r * 0.6, 0.7, [2, 0.6, 2.8], late + 0.08); shape(ORB, x, y + 2.4, z, [6, 0, 0], [0, 1, 0], 0.3, hot, late); throws(8, x, y + 1.5, z, few ? 10 : 26, 0.6, 12, 0.6, 1, late)
    },
    /** A storm of sand that runs ahead, far wide of us. */
    sandstorm(x, y, z, dx, dz, far) {
      const { hot, dust } = EL[5]; disc(RING, x, y, z, 3, 0.4, hot)
      for (let i = 0, n = few ? 60 : 190; i < n; i++) { const k = i / n * far, wide = 1.2 + k * 0.13, t = rnd(0, 2 * PI), up = random() ** 1.4 * (2 + k * 0.32), r = wide * (0.5 + up * 0.16), c = cos(t), s = sin(t), g = rnd(0.7, 1.15); puff(SMOKE, x + dx * k + c * r, y + up, z + dz * k + s * r, dx * 9 - s * 7, rnd(0.5, 2.6), dz * 9 + c * 7, rnd(0.5, 0.9), 0.6, 1.5, dust.map(v => v * g), dust.map(v => v * g * 0.8), 1, 1, k * 0.035); if (i % 4 === 0) puff(SHARD, x + dx * k + c * r, y + up, z + dz * k + s * r, dx * 14 - s * 9, 2, dz * 14 + c * 9, 0.6, 0.16, 0.1, [0.8, 0.6, 0.32], dust, 3, 0.8, k * 0.035) }
      for (let i = 1; i < 8; i++) { const k = i / 7 * far; for (const s of [-1, 1]) spike(x + dx * k + dz * s * (0.8 + k * 0.1), y - 0.2, z + dz * k - dx * s * (0.8 + k * 0.1), [dx * 1.4 + dz * s * 0.6, 1.4 + k * 0.14, dz * 1.4 - dx * s * 0.6], 0.9, 5, k * 0.035) }
      disc(CRACK, x + dx * far * 0.55, y, z + dz * far * 0.55, 4, 2.4, hot, 0.3); FX.slam(x + dx * far, y, z + dz * far, 3.4, 5)
    },
    /** The gourd lets go: a ring of sand rises and falls outward. */
    sandburst(x, y, z, r) { const { dust } = EL[5]; FX.wave(x, y, z, r, 0.8, 5); for (const [k, h, late] of [[1.7, 2.6, 0], [3.6, 2, 0.1], [5.8, 1.4, 0.22]]) for (let i = 0, n = floor(k * (few ? 3 : 5)); i < n; i++) { const t = (i + rnd(0, 0.6)) / n * 2 * PI; spike(x + cos(t) * k, y - 0.2, z + sin(t) * k, [cos(t) * h * 0.7, h, sin(t) * h * 0.7], 0.9, 5, late) } for (let i = 0; i < (few ? 14 : 40); i++) { const t = rnd(0, 2 * PI), v = rnd(4, 9); puff(SMOKE, x + cos(t), y + rnd(0.2, 2), z + sin(t), cos(t) * v, rnd(1, 4), sin(t) * v, rnd(0.7, 1.3), 0.6, 1.9, dust, dust.map(v => v * 0.75), 4, 1.6) } },
    /** Sand steps in front of whoever wears the gourd. dx, dz: from where the blow comes, or none: all around. whole: it held. */
    sandwall(x, y, z, dx, dz, whole) {
      const { hot, dust } = EL[5], round = !dx && !dz, at = Math.atan2(dz, dx)
      for (let i = 0, n = round ? 12 : 7; i < n; i++) { const t = round ? i / n * 2 * PI : at + (i - 3) * 0.3, h = round ? 2 : 2.7 - Math.abs(i - 3) * 0.32; spike(x + cos(t) * 1.25, y - 0.15, z + sin(t) * 1.25, [-cos(t) * 0.25, h, -sin(t) * 0.25], whole ? 0.75 : 0.35, 5, i % 2 * 0.03) }
      for (let i = 0, n = few ? 10 : 26; i < n; i++) { const t = round ? rnd(0, 2 * PI) : at + rnd(-1, 1), g = rnd(0.75, 1.1); puff(SMOKE, x - cos(t) * 0.5, y + rnd(0.6, 1.5), z - sin(t) * 0.5, cos(t) * 5, rnd(0, 1.4), sin(t) * 5, rnd(0.4, 0.8), 0.25, 0.85, dust.map(v => v * g), dust.map(v => v * g * 0.8), 2, 4) }
      if (!round) shape(RING, x + dx * 1.5, y + 1.1, z + dz * 1.5, [-dz * 1.3, 0, dx * 1.3], [0, 1.3, 0], 0.3, hot); if (!whole) throws(5, x + dx, y + 1, z + dz, few ? 6 : 16, 0.8, 6, 0.7, 0.6)
    },
    /** One sword of light: it stands over the open book, then flies. i: which of the five, -2 to 2. */
    sword(x, y, z, X, Y, Z, late, i) {
      const { hot, dim } = EL[14], gold = [2.6, 2.2, 1], d = hypot(X - x, Z - z) || 1, sx = (Z - z) / d, sz = -(X - x) / d, a = [x + sx * i * 0.5, y + 1.1 - Math.abs(i) * 0.15, z + sz * i * 0.5], w = [X - a[0], Y - a[1], Z - a[2]], l = hypot(...w) || 1, go = 0.24 + late, n = w.map(v => v / l)
      if (!i) { shape(ORB, x, y, z, [1.7, 0, 0], [0, 1, 0], 0.6, hot); disc(RING, x, y, z, 1.6, 0.5, gold); shape(PILLAR, x, y + 1.6, z, [0.8, 0, 0], [0, 1.7, 0], 0.7, hot) }
      shape(BLADE, a[0], a[1] + 0.5, a[2], [0.32, 0, 0], [sx * i * 0.16, 1, sz * i * 0.16], go + 0.12, hot, late * 0.5); for (let j = 0; j < 4; j++) puff(SHARD, x, y, z, rnd(-2, 2), rnd(2, 5), rnd(-2, 2), rnd(0.6, 1.1), 0.13, 0.1, [0.9, 0.85, 0.65], [0.7, 0.66, 0.5], 4, 1.4, late)
      shape(BLADE, (a[0] + X) / 2, (a[1] + Y) / 2, (a[2] + Z) / 2, [0.75, 0, 0], w.map(v => v / 2), 0.42, i % 2 ? gold : hot, go)
      for (let j = 0, m = few ? 5 : 12; j < m; j++) { const k = j / m; puff(SPARK, a[0] + w[0] * k, a[1] + w[1] * k, a[2] + w[2] * k, n[0] * 5 + rnd(-1, 1), rnd(-0.5, 1.5), n[2] * 5 + rnd(-1, 1), rnd(0.3, 0.6), 0.09, 0.02, j % 3 ? hot : gold, dim, 1, 1.5, go + k * 0.14) }
      const hit = go + 0.15, t = Math.atan2(-n[0], -n[2]), q = rnd(0.7, 1.1) * (i % 2 ? 1 : -1), r = 2.1, g = [cos(t), 0, -sin(t)]; shape(SLASH, X, Y, Z, [g[0] * r * cos(q), r * sin(q), g[2] * r * cos(q)], [-g[0] * r * sin(q), r * cos(q), -g[2] * r * sin(q)], 0.4, i % 2 ? hot : gold, hit); shape(ORB, X, Y, Z, [1.7, 0, 0], [0, 1, 0], 0.2, hot, hit); throws(14, X, Y, Z, few ? 3 : 7, 0.2, 6, 0.6, 0.45, hit)
    },
    /** The book takes its owner somewhere else: a light that closes over them, and leaves that fly up. */
    blink(x, y, z) {
      const { hot, dim } = EL[14], gold = [2.6, 2.2, 1]; shape(PILLAR, x, y + 2, z, [1.3, 0, 0], [0, 2.8, 0], 0.7, hot); shape(ORB, x, y + 1, z, [3.4, 0, 0], [0, 1, 0], 0.28, gold); disc(RING, x, y, z, 3, 0.5, hot); disc(RING, x, y, z, 1.8, 0.7, gold, 0.1); for (let i = 0; i < 3; i++) shape(RING, x, y + 0.5 + i * 0.7, z, [1.5 - i * 0.3, 0, 0], [0, 0, 1.5 - i * 0.3], 0.5, i % 2 ? gold : hot, i * 0.09)
      for (let i = 0, n = few ? 18 : 46; i < n; i++) { const t = i / n * 6 * PI, up = i / n * 2.4, r = 0.9 - up * 0.2; puff(i % 3 ? SPARK : SHARD, x + cos(t) * r, y + up, z + sin(t) * r, -sin(t) * 4, rnd(1.5, 4), cos(t) * 4, rnd(0.5, 1), i % 3 ? 0.09 : 0.15, 0.04, i % 2 ? hot : gold, dim, -1, 1.6, i / n * 0.2) }
    },
    gather: (uid, el, secs) => hang('gather', uid, secs, { el }), breath: (uid, el, secs, far = 12) => hang('breath', uid, secs, { el, far }), dash: (uid, el, secs) => hang('dash', uid, secs, { el }),
    room(uid, r, secs) { hang('room', uid, secs, { r, new: true }) }, pull(uid, r, secs) { hang('pull', uid, secs, { r }) },
  }
  /** Where the mouth of a dragon is, or the hands of a man: [x, y, z], and the way it looks. */
  const front = m => { if (m.mouth) return [m.mouth.x, m.mouth.y, m.mouth.z, -sin(m.yaw), -cos(m.yaw)]; const k = (m.kind.size || 1) / 16, fx = -sin(m.yaw), fz = -cos(m.yaw), [ahead, up] = m.kind.maw || (m.kind.beast ? [30, 27] : [8, 24]), f = ahead * k, h = up * k; return [m.pos.x + fx * f, m.pos.y + h, m.pos.z + fz * f, fx, fz] }
  /** So many a second, whatever the pace of the page: how many now. */
  const due = (h, dt, rate) => { h.due = (h.due || 0) + dt * rate * (few ? 0.5 : 1); const n = floor(h.due); h.due -= n; return min(n, 12) }
  const HANG = {
    gather(h, m, dt) { const { hot, dim } = EL[h.el], [x, y, z] = front(m), r = 1.2 + (m.kind.size || 1); if (m.kind.beast && (h.glow = (h.glow ?? 0) - dt) < 0) { h.glow = 0.05; shape(ORB, x, y, z, [0.5 + 2.6 * (1 - h.left / h.long), 0, 0], [0, 1, 0], 0.1, hot) }   // it glows in its throat
      for (let n = due(h, dt, 46); n--;) { const t = rnd(0, 2 * PI), u = rnd(-1, 1), c = Math.sqrt(1 - u * u), d = [cos(t) * c * r, u * r, sin(t) * c * r]; puff(SPARK, x + d[0], y + d[1], z + d[2], -d[0] * 2.6, -d[1] * 2.6, -d[2] * 2.6, 0.36, 0.05, 0.12, hot, hot, 0, 0.1); if (n % 3 === 0 && EL[h.el].puff !== SPARK) puff(EL[h.el].puff, x, y, z, rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1), 0.4, 0.2, 0.55, EL[h.el].puff === FIRE ? hot : EL[h.el].dust, EL[h.el].puff === FIRE ? dim : EL[h.el].dust) } },
    breath(h, m, dt) {
      const { hot, dim, dust, puff: kind } = EL[h.el], [x, y, z, fx, fz] = front(m), k = (m.kind.size || 1) / 1.9, down = -sin(m.look?.[1] || 0) || -0.25, fast = h.far * 1.55
      for (let n = due(h, dt, 110); n--;) {
        const s = () => rnd(-0.11, 0.11) * fast, back = random() * dt, v = [fx * fast + s(), down * fast + s(), fz * fast + s()], p = [x + v[0] * back, y + v[1] * back, z + v[2] * back], life = rnd(0.6, 0.95)
        if (kind === FIRE) puff(FIRE, ...p, ...v, life, 0.28 * k, rnd(1.5, 2.3) * k, hot, dim, -1.5, 1.1); else { puff(SMOKE, ...p, ...v, life, 0.25 * k, rnd(1.3, 2.1) * k, dust, dust, 0, 1.1); if (n % 2) puff(h.el === 2 ? SHARD : SPARK, ...p, ...v, life, 0.1, 0.06, hot, dim, 3, 1) }
        if (kind === FIRE && random() < 0.16) puff(SPARK, ...p, v[0], v[1] + 2, v[2], life * 1.3, 0.07, 0.03, hot, dim, 5, 0.9)
      }
    },
    dash(h, m, dt) { const { hot, dim, dust, puff: kind } = EL[h.el], tall = m.tall; for (let n = due(h, dt, 70); n--;) { const p = [m.pos.x + rnd(-0.5, 0.5) * m.half * 2, m.pos.y + rnd(0.1, 0.9) * tall, m.pos.z + rnd(-0.5, 0.5) * m.half * 2]; if (kind === SPARK) puff(SPARK, ...p, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), 0.4, 0.13, 0.03, hot, dim); else puff(kind, ...p, 0, rnd(0.2, 1.2), 0, rnd(0.35, 0.7), 0.4, 0.9, kind === FIRE ? hot : dust, kind === FIRE ? dim : dust) } },
    room(h, m) { if (h.new) { h.new = false; shape(DOME, m.pos.x, m.pos.y + 1, m.pos.z, [h.r, 0, 0], [0, 1, 0], h.long, [0.35, 0.85, 1.5]); disc(RING, m.pos.x, m.pos.y, m.pos.z, h.r, 0.5, [0.5, 1.1, 1.8]) } },
    /** Everything around is drawn in and turns black. */
    pull(h, m, dt) { for (let n = due(h, dt, 80); n--;) { const t = rnd(0, 2 * PI), r = rnd(0.5, 1) * h.r, c = cos(t), s = sin(t); puff(SMOKE, m.pos.x + c * r, m.pos.y + rnd(0.05, 0.6), m.pos.z + s * r, -c * r * 1.7 - s * 3, 0.1, -s * r * 1.7 + c * 3, 0.55, 0.7, 0.25, [0.03, 0.012, 0.05], [0.02, 0.005, 0.03], 0, 0.1); if (n % 4 === 0) puff(SPARK, m.pos.x + c * r, m.pos.y + rnd(0.3, 1.8), m.pos.z + s * r, -c * r * 1.7, 0, -s * r * 1.7, 0.5, 0.05, 0.09, [1.2, 0.3, 2.2], [0.5, 0.1, 1], 0, 0.1) } },
  }
  /** What flies. Each looks like what it is made of, and leaves some of it behind. */
  function trail(a, dt) {
    const { x, y, z } = a.pos, { hot, dim, dust, puff: kind } = EL[a.fire] || EL[1], h = a.trail ??= {}, vx = a.v.x * 0.25, vy = a.v.y * 0.25, vz = a.v.z * 0.25
    for (let n = due(h, dt, 60); n--;) {
      const s = () => rnd(-0.12, 0.12)
      if (kind === FIRE) puff(FIRE, x + s(), y + s(), z + s(), vx, vy + 0.6, vz, rnd(0.25, 0.5), 0.32, 0.16, hot, dim, -2)
      else if (kind === SMOKE) puff(SMOKE, x + s(), y + s(), z + s(), vx, vy, vz, rnd(0.35, 0.7), 0.2, 0.5, dust, dust)
      else puff(SPARK, x + s(), y + s(), z + s(), vx + s() * 9, vy + s() * 9, vz + s() * 9, 0.25, 0.12, 0.03, hot, dim)
    }
    if ((h.glow = (h.glow ?? 0) - dt) < 0 && a.fire !== 3 && a.fire !== 5) { h.glow = 0.05; shape(ORB, x + a.v.x * 0.03, y + a.v.y * 0.03, z + a.v.z * 0.03, [a.fire === 4 ? 0.75 : 0.5, 0, 0], [0, 1, 0], 0.09, hot) }
  }
  /** Moves what is loose, and lets it burn. */
  function drift(h, dt) {
    if ((h.wait -= dt) > 0) return true
    if ((h.left -= dt) < 0) return false
    const { hot, dim, dust, puff: kind } = EL[h.el], k = 1 - h.left / h.long, go = h.grows ? max(0, (k - h.grows) / (1 - h.grows)) ** 2 : k, size = h.grows ? h.size * min(1, k / h.grows * 1.05) : h.size, [x, y, z] = h.from.map((v, i) => v + (h.to[i] - v) * go + (i === 1 && h.bow ? 4 * go * (1 - go) * h.bow : 0))
    if ((h.glow = (h.glow ?? 0) - dt) < 0) { h.glow = 0.05; shape(ORB, x, y, z, [size, 0, 0], [0, 1, 0], 0.11, hot); if (h.grows) shape(ORB, x, y, z, [size * 1.5, 0, 0], [0, 1, 0], 0.11, hot.map(v => v * 0.4)); if (h.el === 4 && h.grows && random() < 0.5) shape(BOLT, x, y, z, [1.2, 0, 0], [rnd(-1, 1) * size * 1.4, rnd(-1, 1) * size * 1.4, rnd(-1, 1) * size * 1.4], 0.2, hot) }
    for (let n = due(h, dt, h.grows ? 70 : 42); n--;) { const t = rnd(0, 2 * PI), u = rnd(-1, 1), c = Math.sqrt(1 - u * u), r = size * (h.grows && !go ? 1.9 : 0.5), d = [cos(t) * c * r, u * r, sin(t) * c * r], back = h.grows && !go ? -2.2 : 0.6; puff(kind === FIRE ? FIRE : n % 2 ? SPARK : kind, x + d[0], y + d[1], z + d[2], d[0] * back, d[1] * back, d[2] * back, 0.4, kind === FIRE ? size * 0.45 : 0.14, kind === FIRE ? size * 0.2 : size * 0.3, kind === SMOKE && !(n % 2) ? dust : hot, kind === SMOKE && !(n % 2) ? dust : dim) }
    return true
  }
  const zaps = [], skin = (b, up = random()) => { const t = rnd(0, 2 * PI), r = b.half * rnd(0.8, 1.25); return [b.pos.x + cos(t) * r, b.pos.y + up * b.tall, b.pos.z + sin(t) * r] }   // where lightning has just struck; a point on somebody
  /** Flames from the feet to the hair, embers, smoke over the head and their own light. */
  function ablaze(b, dt) {
    const { hot, dim } = EL[1], k = min(3, max(0.7, b.half / 0.3)), h = b.burn_ ??= {}
    for (let n = due(h, dt, b.low ? 14 : 46); n--;) { const p = skin(b, b.low ? rnd(0, 0.25) : random() ** 1.3 * 0.95); puff(FIRE, ...p, rnd(-0.3, 0.3), rnd(1.1, 2.3) * k ** 0.5, rnd(-0.3, 0.3), rnd(0.35, 0.65), rnd(0.3, 0.44) * k ** 0.7, 0.1, hot, dim, -1.5, 0.8); if (n % 3 === 0) puff(SPARK, ...p, rnd(-1, 1), rnd(2, 4), rnd(-1, 1), rnd(0.5, 1), 0.05, 0.02, hot, dim, 1.5, 0.8); if (n % 5 === 0 && !b.low) smoke(b.pos.x, b.pos.y + b.tall, b.pos.z, 1, b.half, 0.4 * k) }
    if ((h.glow = (h.glow ?? 0) - dt) < 0 && !b.low) { h.glow = 0.07; shape(ORB, b.pos.x, b.pos.y + b.tall * 0.45, b.pos.z, [b.tall * rnd(0.75, 0.95), 0, 0], [0, 1, 0], 0.12, hot.map(v => v * 0.16)) }
  }
  /** What lightning leaves for a moment: it runs over them. */
  function crackles(b, dt) {
    const { hot, dim } = EL[4], h = b.volt_ ??= {}, k = min(3, max(0.8, b.half / 0.3))
    if ((h.next = (h.next ?? 0) - dt) < 0) { h.next = 0.05; for (let i = 0; i < 2; i++) { const [x, y, z] = skin(b), [X, Y, Z] = skin(b); shape(BOLT, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [0.3 * k, 0, 0], [(X - x) / 2, (Y - y) / 2 || 0.1, (Z - z) / 2], 0.12, hot) } if (!b.low) shape(ORB, b.pos.x, b.pos.y + b.tall * 0.5, b.pos.z, [b.tall * 0.8, 0, 0], [0, 1, 0], 0.08, hot.map(v => v * 0.2)) }
    for (let n = due(h, dt, 34); n--;) puff(SPARK, ...skin(b), rnd(-3, 3), rnd(-1, 3), rnd(-3, 3), rnd(0.2, 0.4), 0.08, 0.02, hot, dim, 6, 0.8)
  }
  const AURA = { asta2: 13, yuno2: 14 }
  return {
    all,
    play(name, ...a) {
      FX[name]?.(...a); const el = { strike: 3, burst: 3, slam: 4, punch: 6 }[name]
      if (el && a[el] === 4) { const [x, y, z] = name === 'punch' ? a.slice(3) : a; zaps.push({ x, y, z, r: name === 'slam' ? a[3] : name === 'strike' ? (a[4] || 1.6) + 0.6 : 1.4 }) }
    },
    /** Once a frame. time: the clock of the shaders. */
    /** folk: the people one sees, { pos, half, tall, fire }; with `low` only their feet burn, for we look out of their head. */
    update(time, dt, mobs, arrows, eye, folk = []) {
      now = time; crowd = mobs
      for (const b of [...mobs, ...folk]) {
        if (b.hid || b.kind?.boat || b.pos.distanceTo(eye) > 60) continue
        if (zaps.some(z => hypot(z.x - b.pos.x, z.z - b.pos.z) < z.r + b.half && z.y > b.pos.y - 1.5 && z.y < b.pos.y + b.tall + 2)) b.zapped = 0.9
        if (b.fire === true || b.fire > 0) ablaze(b, dt)
        if ((b.zapped -= dt) > 0) crackles(b, dt)
      }
      zaps.length = 0
      for (const [key, h] of live) { const m = mobs.find(m => m.uid === h.uid); if (!m || m.dying || (h.left -= dt) < 0) { live.delete(key); continue } HANG[h.name](h, m, dt) }
      for (let i = loose.length; i--;) if (!drift(loose[i], dt)) loose.splice(i, 1)
      for (const a of arrows) if (a.fire && !a.over && !a.still) trail(a, dt)
      for (const m of mobs) {   // what burns or crackles about them all the time
        const el = AURA[m.skin] || m.kind.el; if (!el || m.dying || m.hid || m.sleeps || m.pos.distanceTo(eye) > 45) continue
        const { hot, dim, dust, puff: kind } = EL[el], k = m.kind.size || 1, h = m.air_ ??= {}
        if (m.name === 'shukaku') for (let n = due(m.land_ ??= {}, dt, 60); n--;) {   // sand runs off him all the time, and the wind drives it past us
          if (n % 2) { const t = rnd(0, 2 * PI), r = m.half * rnd(0.8, 1.5); puff(SMOKE, m.pos.x + cos(t) * r, m.pos.y + rnd(0.35, 1.1) * m.tall * 1.5, m.pos.z + sin(t) * r, 0, -2, 0, 1.1, 0.35, 0.7, dust, dust, 7, 0.2) } else puff(SPARK, eye.x + rnd(-14, 4), eye.y + rnd(-2, 5), eye.z + rnd(-12, 12), rnd(7, 11), rnd(-0.5, 0.5), rnd(-1, 2), 1.2, 0.05, 0.04, [0.8, 0.62, 0.36], [0.6, 0.45, 0.25], 0, 0.1)
        }
        if (m.kind.beast) for (let n = due(m.land_ ??= {}, dt, el === 2 ? 70 : 26); n--;) {   // its land has an air of its own: snow, embers, leaves
          const p = [eye.x + rnd(-15, 15), eye.y + (el === 1 ? rnd(-3, 5) : rnd(1, 10)), eye.z + rnd(-15, 15)]
          if (el === 1) puff(SPARK, ...p, rnd(-1, 1), rnd(0.8, 2.4), rnd(-1, 1), 2.4, 0.07, 0.02, hot, dim, 0, 0.2); else if (el === 2) puff(SPARK, ...p, rnd(1, 3), -3, rnd(-1, 1), 2.4, 0.09, 0.08, [0.75, 0.85, 1], [0.7, 0.8, 1], 0, 0.1); else puff(SHARD, ...p, rnd(-1, 1.5), -1, rnd(-1, 1), 3, 0.13, 0.12, [0.2, 0.5, 0.1], [0.3, 0.4, 0.1], 0, 0.3)
        }
        if (el === 4 && m.kind.lord && random() < dt * 5) { const [x, y, z] = skin(m), [X, Y, Z] = skin(m); shape(BOLT, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, [0.35 * k, 0, 0], [(X - x) / 2, (Y - y) / 2 || 0.1, (Z - z) / 2], 0.14, hot) }
        for (let n = due(h, dt, AURA[m.skin] ? 26 : m.kind.lord ? el === 1 || el === 4 ? 22 : 9 : 4); n--;) { const t = rnd(0, 2 * PI), p = [m.pos.x + cos(t) * m.half, m.pos.y + rnd(0.2, 1) * m.tall, m.pos.z + sin(t) * m.half]; if (kind === SMOKE) puff(SMOKE, ...p, 0, el === 2 ? -0.5 : 0.3, 0, 1.1, 0.12 * k, 0.4 * k, dust, dust); else puff(SPARK, ...p, rnd(-0.6, 0.6), rnd(0.6, 1.8), rnd(-0.6, 0.6), rnd(0.5, 1), 0.05 * k, 0.02, hot, dim, -1) }
      }
      puffs.send(); shapes.send(); spikes.send(); lumps.send()
    },
  }
}
