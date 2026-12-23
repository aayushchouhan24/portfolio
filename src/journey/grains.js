// A picture that is made of grains with weight. They hang on springs in their places; arms, legs and head push them away and they swing back. All of it is worked out on the graphics card.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

const MOST = 11, STEP = 0.05   // bodies at once; how far one may go between two looks, or a thin arm would jump over a grain
/** wide, tall: of the picture; size: of a grain. */
export function createGrains(renderer, wide, tall, size) {
  const W = Math.round(wide / size), H = Math.round(tall / size), all = () => Array.from({ length: MOST }, () => new THREE.Vector4()), vectors = () => Array.from({ length: MOST }, () => new THREE.Vector3())
  let now, next
  const targets = [0, 1].map(() => new THREE.WebGLRenderTarget(W, H, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }))
  ;[now, next] = targets
  const u = { uOff: { value: null }, uSpeed: { value: null }, uA: { value: all() }, uB: { value: all() }, uVA: { value: vectors() }, uVB: { value: vectors() }, uN: { value: 0 }, uDt: { value: 0 }, uT: { value: 0 } }
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oOff; layout(location = 1) out vec4 oSpeed;
      uniform sampler2D uOff, uSpeed; uniform vec4 uA[${MOST}], uB[${MOST}]; uniform vec3 uVA[${MOST}], uVB[${MOST}]; uniform int uN; uniform float uDt, uT;
      vec3 dice(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx) - 0.5; }
      void main() {
        ivec2 id = ivec2(gl_FragCoord.xy); vec3 off = texelFetch(uOff, id, 0).xyz, v = texelFetch(uSpeed, id, 0).xyz, h = dice(gl_FragCoord.xy + 503.0), home = vec3(gl_FragCoord.xy * ${size} - vec2(${wide.toFixed(2)}, ${tall.toFixed(2)}) * 0.5, 0.0); bool held = false;
        for (int i = 0; i < uN; i++) {   // each limb is a rod with round ends
          vec3 p = home + off, a = uA[i].xyz, ab = uB[i].xyz - a; float k = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0), r = uA[i].w * (1.0 + 0.35 * h.x); vec3 d = p - a - ab * k; float l = length(d);
          if (l < r) {
            vec3 go = mix(uVA[i], uVB[i], k), n = normalize(d * vec3(1.5, 1.5, 0.7) + h * r * 0.5 + 1e-5); held = true;
            off += n * (r - l); float into = dot(v - go, n); if (into < 0.0) v -= n * into; v += (go - v) * (0.16 + 0.12 * h.y);   // pushed aside, and dragged along a little
          }
        }
        float far = length(off); if (far > 0.55) { off *= 0.55 / far; v *= 0.5; }
        if (far > 0.0005 || held) {
          if (far > 0.02) v += (vec3(sin(uT * 3.1 + home.y * 9.0 + h.x * 5.0), cos(uT * 2.7 + home.x * 8.0 + h.y * 5.0), sin(uT * 2.3 + home.x * 7.0)) * 0.7 - vec3(0.0, 0.9, 0.0)) * uDt * min(1.0, far * 8.0);
          v += (-off * (24.0 + 16.0 * h.z) - v * (6.2 + 2.5 * h.x)) * uDt; off += v * uDt;
          if (!held && length(off) < 0.0022 && dot(v, v) < 0.0012) { off = v = vec3(0.0); }
        }
        oOff = vec4(off, 1.0); oSpeed = vec4(v, 1.0);
      }` }))
  // the grains that are not in their places
  const plane = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.attributes.position = plane.attributes.position; g.instanceCount = W * H
  const look = { uOff: { value: null }, uMap: { value: null }, uFit: { value: new THREE.Vector2(1, 1) }, uHas: { value: 1 }, uBack: { value: 0 } }   // uBack: seen from the room
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: look,
    vertexShader: /* glsl */ `uniform sampler2D uOff, uMap; uniform vec2 uFit; uniform float uHas, uBack; varying vec2 vIn; varying vec3 vC;
      void main() {
        ivec2 id = ivec2(gl_InstanceID % ${W}, gl_InstanceID / ${W}); vec3 off = texelFetch(uOff, id, 0).xyz; if (dot(off, off) < 4e-6) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vIn = position.xy * 2.0; vec2 at = (vec2(id) + 0.5) / vec2(${W}.0, ${H}.0) - 0.5, uv = at; if (uBack > 0.5) uv.x = -uv.x;
        vC = mix(vec3(0.8), pow(textureLod(uMap, uv * uFit + 0.5, 0.0).rgb, vec3(0.4545)), uHas) * (1.0 + 0.25 * clamp(off.y * 4.0, -0.6, 1.0));
        vec4 p = modelViewMatrix * vec4(at * vec2(${wide.toFixed(2)}, ${tall.toFixed(2)}) + off.xy, off.z, 1.0); p.xy += position.xy * ${size} * mix(1.4, 1.0, min(1.0, length(off) * 20.0)) * smoothstep(0.12, 0.45, -p.z); gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: 'varying vec2 vIn; varying vec3 vC; void main() { if (dot(vIn, vIn) > 1.0) discard; gl_FragColor = vec4(min(vC, 1.0), 1.0); }' }))
  mesh.frustumCulled = false
  const was = Array.from({ length: MOST }, () => [new THREE.Vector3(), new THREE.Vector3()]); let known = 0, rest = 9, time = 0
  const grains = {
    mesh, look, size: new THREE.Vector2(W, H),
    /** Where each grain is, for the wall: it has a hole where one is away. */
    get map() { return now.textures[0] },
    /** Seconds until all have settled: while above 0 one may look through. */
    get stirred() { return rest < 2.6 },
    reset() { for (const t of targets) { renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear() } renderer.setRenderTarget(null); known = 0; rest = 9 },
    /** bodies: [[from, to, thickness], …] in the plane's own space: z is before it. */
    update(dt, bodies) {
      time += dt; const near = bodies.some(([a, b, r]) => a.z * b.z < 0 || Math.min(Math.abs(a.z), Math.abs(b.z)) < r + 0.03 || known && a.z * was[0][0].z < 0); rest = near ? 0 : rest + dt
      if (rest < 2.6 && dt > 0) {
        let far = 0; if (known !== bodies.length) bodies.forEach(([a, b], i) => { was[i][0].copy(a); was[i][1].copy(b) })
        bodies.forEach(([a, b], i) => { far = Math.max(far, a.distanceTo(was[i][0]), b.distanceTo(was[i][1])) }); if (far > 1.5) { far = 0; bodies.forEach(([a, b], i) => { was[i][0].copy(a); was[i][1].copy(b) }) }   // not walked: put there
        const steps = Math.max(1, Math.min(7, Math.ceil(far / STEP))), target = renderer.getRenderTarget()
        u.uN.value = bodies.length; u.uDt.value = Math.min(dt, 0.04) / steps; u.uT.value = time
        for (let s = 1; s <= steps; s++) {
          bodies.forEach(([a, b, r], i) => { const k = s / steps, A = u.uA.value[i], B = u.uB.value[i], [p, q] = was[i]; A.set(p.x + (a.x - p.x) * k, p.y + (a.y - p.y) * k, p.z + (a.z - p.z) * k, r); B.set(q.x + (b.x - q.x) * k, q.y + (b.y - q.y) * k, q.z + (b.z - q.z) * k, r); u.uVA.value[i].copy(a).sub(p).divideScalar(dt).clampLength(0, 9); u.uVB.value[i].copy(b).sub(q).divideScalar(dt).clampLength(0, 9) })
          u.uOff.value = now.textures[0]; u.uSpeed.value = now.textures[1]; renderer.setRenderTarget(next); quad.render(renderer); [now, next] = [next, now]
        }
        renderer.setRenderTarget(target)
      }
      bodies.forEach(([a, b], i) => { was[i][0].copy(a); was[i][1].copy(b) }); known = bodies.length; look.uOff.value = now.textures[0]; mesh.visible = grains.stirred
    },
    dispose() { targets.forEach(t => t.dispose()); quad.material.dispose(); quad.dispose(); g.dispose(); plane.dispose(); mesh.material.dispose() },
  }
  return grains
}
