// The dome of light over a fight with a lord: who is in it stays in, everybody else stays out. The world says where it is (fence() in realm.js); here it is seen, and our own body stops at it.
import * as THREE from 'three'
import { domeAt } from '../world/dome.js'

const EDGE = 0.7
export function createRing(world) {
  const u = { uT: { value: 0 }, uUp: { value: 0 }, uHue: { value: new THREE.Color() }, uEye: { value: new THREE.Vector3() }, uHit: { value: new THREE.Vector4(0, 0, 0, 9) }, uMid: { value: new THREE.Vector3() }, uLong: { value: 1 } }
  const wall = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vAt; varying vec2 vUv; void main() { vUv = uv; vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
    fragmentShader: /* glsl */ `
      uniform float uT, uUp, uLong; uniform vec3 uHue, uEye, uMid; uniform vec4 uHit; varying vec3 vAt; varying vec2 vUv;   // vUv.y: metres along the wall and over the vault; uMid: x, z and how wide
      void main() {
        float grown = uUp * uLong; if (vUv.y > grown) discard;
        float slim = clamp(distance(vAt.xz, uMid.xy) / uMid.z, 0.02, 1.0), half_ = exp2(min(4.0, floor(log2(1.0 / slim) + 0.35))), cells = max(1.0, floor(6.2832 * uMid.z / 2.4 / 16.0)) * 16.0 / half_;   // towards the top half as many meshes, and again
        vec2 p = floor(vec2(vUv.x * cells, vUv.y / 2.4) * 20.0) / 20.0;   // in dots, as everything here; whole meshes all the way round
        vec2 net = fract(vec2(p.x + p.y, p.x - p.y)), of = floor(vec2(p.x + p.y, p.x - p.y)), off = min(net, 1.0 - net); float cell = fract(sin(dot(of, vec2(12.99, 78.23))) * 43758.5), blink = smoothstep(0.86, 1.0, sin(uT * (0.5 + cell) + cell * 40.0));
        float rim = 1.0 - smoothstep(0.03, 0.06, min(off.x, off.y));
        float near = smoothstep(16.0, 2.0, distance(vAt, uEye)), rise = pow(max(0.0, 1.0 - vUv.y / 20.0), 2.0), wave = exp(-abs(distance(vAt, uHit.xyz) - uHit.w * 9.0) * 1.2) * max(0.0, 1.0 - uHit.w * 1.1), top = smoothstep(1.2, 0.0, grown - vUv.y) * (1.0 - step(0.999, uUp)), run = smoothstep(0.93, 1.0, fract(vUv.y * 0.06 - uT * 0.16));
        float lit = rim * (0.24 + rise * 0.5 + near * 0.6 + run * 0.8 + wave * 2.0) + blink * 0.14 + top;
        gl_FragColor = vec4(uHue * (0.7 + lit * 1.3), clamp(0.04 + rise * 0.1 + lit * 0.75 + wave * 0.25, 0.0, 0.95));   // not light alone: before a bright sky one would not see it
      }` }))
  wall.frustumCulled = false; wall.visible = false; world.group.add(wall); world.lone?.push(wall)
  const n = new THREE.Vector3(); let ring = null, up = 0
  return {
    /** mine: 1 we are in the fight, 2 we watch it from inside, 0 we have to stay out. */
    get mine() { return ring ? ring.mine : -1 },
    /** Whether we stand before a dome that is closed for us. */
    before: pos => !!ring && ring.mine === 0 && domeAt(ring, pos.x, pos.y, pos.z, 12) < 1,
    /** x, z, r, y, h: see dome.js, low: from which height on it is drawn, hue. Nothing: it is over. */
    set(x, z, r, y, h, low, hue, mine) {
      if (!r) { ring = null; return }
      const same = ring && ring.x === x && ring.z === z && ring.r === r; ring = { x, z, r, y, h, mine }; u.uHue.value.setRGB(...hue); if (same) return
      const line = [[r, Math.min(low, y - 1)], [r, y], ...Array.from({ length: 24 }, (_, i) => { const t = (i + 1) / 24 * Math.PI / 2; return [Math.max(0.01, Math.cos(t) * r), y + Math.sin(t) * h] })], far = line.reduce((all, p, i) => [...all, i ? all[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0], []), shape = new THREE.LatheGeometry(line.map(p => new THREE.Vector2(...p)), 96), { uv } = shape.attributes
      for (let i = 0; i < uv.count; i++) uv.setY(i, far[i % line.length]); wall.geometry.dispose(); wall.geometry = shape; wall.position.set(x, 0, z); u.uMid.value.set(x, z, r); u.uLong.value = far.at(-1); up = 0
    },
    /** Our body does not go through it, not on foot and not through the air: it slides along. tall: how tall we are, firm: whether we stand on the ground, was: where we were a moment ago. Returns whether we ran against it. */
    stops(pos, v, was, tall, firm) {
      if (!ring) return false
      const inside = ring.mine > 0, more = inside ? -EDGE : EDGE, head = inside ? tall : 0, y = pos.y + head, q = domeAt(ring, pos.x, y, pos.z, more)
      if (inside ? q <= 1 || domeAt(ring, was.x, was.y, was.z, 3) > 1 : q >= 1 || domeAt(ring, was.x, was.y, was.z, more) < 0.97) return false
      const dx = pos.x - ring.x, dz = pos.z - ring.z, dy = Math.max(0, y - ring.y), R = ring.r + more, H = ring.h + more, flat = Math.hypot(dx, dz) / R
      if (firm && flat > 0.01) { const k = Math.sqrt(Math.max(0, 1 - Math.min(1, dy / H) ** 2)) / flat; pos.x = ring.x + dx * k; pos.z = ring.z + dz * k } else { pos.x = ring.x + dx / q; pos.z = ring.z + dz / q; if (dy) pos.y = ring.y + dy / q - head }
      n.set(dx / R / R, dy / H / H, dz / R / R).normalize(); const push = v.dot(n); if (inside ? push > 0 : push < 0) v.addScaledVector(n, -push)
      if (u.uHit.value.w < 0.5) return false
      u.uHit.value.set(pos.x + n.x * EDGE, pos.y + head * 0.6 + n.y * EDGE, pos.z + n.z * EDGE, 0); return true
    },
    draw(dt, eye) { up += ((ring ? 1 : 0) - up) * (1 - Math.exp(-(ring ? 1.8 : 4) * dt)); if (ring && up > 0.995) up = 1; wall.visible = up > 0.01; u.uUp.value = up; u.uT.value += dt; u.uHit.value.w += dt; u.uEye.value.copy(eye) },
  }
}
