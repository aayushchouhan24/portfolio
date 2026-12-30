// The gate to the projects. What stands behind it is really there: the journey is made when we come near, for it costs many frames, and then drawn from our own eye and shown in the frame, so that walking in is only walking.
import { inner } from './pace.js'
import * as THREE from 'three'
import { ID } from '../world/land.js'
import { PLASMA } from './plasma.js'
import { PORTAL } from '../world/spot.js'
import { sideOf } from '../world/fall.js'

const SETTLE = 1.5, NEAR = 56, LOOK = 24, RIM = 0.16, CLOSE = 16   // CLOSE: whoever has only just come, or has a slow machine, gets the journey made no sooner than this near, for it stops the picture again and again
const weak = () => inner.lean || inner.by < 0.7
const MID = new THREE.Vector3(PORTAL.x + PORTAL.w / 2, PORTAL.y + PORTAL.h / 2, PORTAL.z + 0.5), WIDE = PORTAL.w - 2, HIGH = PORTAL.h - 2
/** player: { eye, turn, lens, away, head, third: seen from outside, chase: a camera that follows us in, pace: how fast we fly into the gate, 0: we walk. The eye alone cannot tell, one uneven frame and we would stand up in the middle of the flight }. fetch(): makes the journey. renew(): starts the page again where we stand; false: it just did. go(from, v): we are through. */
export function createGate({ world, player, fetch, renew, go, say }) {
  const u = { uPic: { value: null }, uRes: { value: new THREE.Vector2() }, uReal: { value: 0 }, uT: { value: 0 }, uShape: { value: new THREE.Vector2(WIDE, HIGH) }, uRound: { value: 0 }, uShow: world.uniforms.uShow }
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uPic; uniform vec2 uRes, uShape; uniform float uReal, uT, uRound, uShow; varying vec2 vUv;
      ${PLASMA}
      void main() {
        vec2 p = (vUv - 0.5) * uShape; float r = length(p), a = atan(p.y, p.x), edge = uRound > 0.5 ? uShape.x * 0.5 - r : min(uShape.x * 0.5 - abs(p.x), uShape.y * 0.5 - abs(p.y));
        float wild = pnoise(vec3(p * 1.7, uT * 0.9)) * 0.6 + pnoise(vec3(p * 5.0, uT * 1.6)) * 0.4;
        if (uRound > 0.5 && edge < wild * 0.16) discard;
        // from afar: the whirl, painted
        float deep = 1.0 / (r + 0.35), w = a + deep * 2.6 + r * 0.25 - uT * 0.32;
        vec3 far = plasma(vec3(cos(w), sin(w), deep * 0.9 - uT * 0.22), 1.0) * 1.7 + vec3(0.75, 0.25, 1.3) * exp(-r * 2.6) * 0.8;
        vec3 c = texture2D(uPic, gl_FragCoord.xy / uRes).rgb; c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
        c = mix(far, c, uReal);
        // the rim burns: light licks inwards from the frame
        float fire = smoothstep(0.95, 0.0, edge + (wild - 0.5) * 1.5), hot = smoothstep(0.34, 0.0, edge + (wild - 0.5) * 0.5);
        c += (vec3(0.42, 0.07, 1.4) * fire * fire + vec3(1.5, 0.6, 1.5) * hot * hot * (0.4 + wild)) * mix(1.0, 0.75, uReal);
        gl_FragColor = vec4(c * uShow, 1.0);
      }` }))
  world.group.add(pane); world.lone.push(pane)
  // its light on the floor, and square sparks that drift out of it
  const ADD = { uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...ADD,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uShow; ${PLASMA} void main() { float d = abs(vP.y), k = exp(-d * 0.75) * smoothstep(2.3 + d * 0.55, 1.2 + d * 0.2, abs(vP.x)) * smoothstep(4.5, 3.0, d), run = 0.6 + 0.6 * pnoise(vec3(vP * vec2(1.6, 0.7) + vec2(0.0, uT * 0.5), uT * 0.6)); gl_FragColor = vec4(vec3(0.5, 0.13, 1.25) * k * run * 0.85 * uShow, 1.0); }` }))
  pool.position.set(MID.x, PORTAL.y + 1.03, MID.z)
  const SPARKS = 70, bit = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1, 1, 1)); bit.instanceCount = SPARKS
  bit.setAttribute('aRnd', new THREE.InstancedBufferAttribute(Float32Array.from({ length: SPARKS * 4 }, Math.random), 4))
  const sparks = new THREE.Mesh(bit, new THREE.ShaderMaterial({ uniforms: u, vertexShader: `attribute vec4 aRnd; varying float vL; uniform float uT; void main() {
      float t = fract(aRnd.w + uT * (0.05 + 0.09 * aRnd.z)), side = aRnd.z > 0.5 ? 1.0 : -1.0, a = uT * (0.5 + aRnd.x) + aRnd.y * 6.283; vec3 at = vec3((aRnd.x - 0.5) * (4.0 + 3.0 * t), (aRnd.y - 0.5) * 5.0 + t * 1.2, side * (0.1 + t * 3.4)); at.xy += vec2(sin(a), cos(a * 0.8)) * 0.35 * t;
      vec3 q = position * (0.035 + 0.06 * aRnd.y * aRnd.y) * smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.6, t); q.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xz; q.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.yz;
      vL = 0.75 + 0.35 * normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(at + q, 1.0); }`,
    fragmentShader: 'varying float vL; uniform float uShow; void main() { gl_FragColor = vec4(vec3(1.0, 0.5, 1.25) * vL * uShow, 1.0); }' }))
  sparks.position.copy(MID); sparks.frustumCulled = false; world.group.add(pool, sparks)
  let journey = null, making = null, there = false, look = 0, real = 0, sweep = 0, before = null, time = 0, here = 0, failed = 0, outdated = false   // here: seconds we have been on the island; outdated: the site is there but our page cannot get this part of it any more, for a newer one took its place
  const pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 70 }, back = new THREE.Quaternion(), v = new THREE.Vector3(), old = new THREE.Vector3(), aim = new THREE.Vector3(), AROUND = new THREE.Quaternion(0, 1, 0, 0), at = new THREE.Vector3()
  const make = () => making ??= fetch().then(j => { journey = j; outdated = false; u.uPic.value = j.beyond }).catch(async e => {
    console.error(e); failed++
    outdated = await window.fetch('/', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false)
    setTimeout(() => { making = null }, Math.min(30, 2 ** failed) * 1000)
  })
  /** We stand before it and there is nothing behind it. */
  const wait = () => { if (!outdated || !renew()) say(failed ? 'The gate does not answer. It opens as soon as it does' : 'The gate is opening') }
  /** Our eye, as the journey counts: the opening at its origin, we go toward -z. */
  const from = () => { back.copy(pane.quaternion).invert(); pose.position.copy(player.eye).sub(pane.position).applyQuaternion(back); pose.quaternion.copy(back).multiply(player.turn); pose.fov = player.lens; return pose }
  const local = p => p.clone().sub(pane.position).applyQuaternion(back.copy(pane.quaternion).invert())
  let came = 1   // the side on which we stood a moment ago
  /** Seen from behind: we are through, and fly already; the camera comes after us. */
  const lead = (p, to) => { if (player.pace) { if (!v.lengthSq()) v.copy(to).sub(player.eye); v.setLength(Math.min(45, player.pace)) } const fast = v.length() > 8.5; journey.lead(local(p), fast ? Math.min(32, v.length()) : Math.min(8, v.length())); player.chase = { fast, long: fast ? Math.max(0.12, player.eye.distanceTo(to || p) / v.length()) : 0.85, position: player.eye.clone(), quaternion: player.turn.clone(), a: player.eye.clone(), q: player.turn.clone(), to, t: 0 } }
  const rest = () => { pane.visible = there; pane.position.copy(MID).setZ(MID.z + 0.03); pane.quaternion.identity(); pane.scale.set(WIDE, HIGH, 1); u.uShape.value.set(WIDE, HIGH); u.uRound.value = u.uReal.value = 0 }
  const enter = () => { const p = from(); v.applyQuaternion(back); const j = journey; real = 0; sweep = 0; before = null; rest(); player.chase = null; go(j, p, v) }
  return {
    pane,
    /** Whether one can fly right in. */
    get ready() { return there && !!journey && !sweep },
    /** The worlds behind it, made; nothing if they did not load. */
    async made() { await make(); return journey },
    /** Opens before us, wherever we are, and comes over us. */
    async open() { if (sweep || player.away) return; sweep = 1e-4; await make(); if (!journey) { sweep = 0; wait() } },
    /** After the player moved: the eye is where it will look from. */
    update(dt, renderer) {
      time += dt; u.uT.value = time % 1000
      const { eye } = player; if (!player.away) here += dt; if (dt > 0) v.copy(eye).sub(old).divideScalar(dt).clampLength(0, 45); old.copy(eye)
      if ((look -= dt) < 0) { look = 0.4; there = world.get(PORTAL.x + 2, PORTAL.y + 2, PORTAL.z) === ID.portalx }
      const far = eye.distanceTo(MID)
      pool.visible = there; sparks.visible = there && far < 60
      if (here > SETTLE && !player.away && far < (here > 10 && !weak() ? NEAR : CLOSE)) make()
      let see = false
      if (sweep && journey) {
        sweep = Math.min(1, sweep + dt / 1.25); aim.set(0, 0, -1).applyQuaternion(player.turn)
        const s = sweep * sweep * (3 - 2 * sweep), d = (player.third ? 6 : 3.4) * (1 - s) + 0.1, wide = 0.2 + 6.2 * Math.min(1, sweep * 1.7) * (1 - 0.35 * s)
        pane.position.copy(eye).addScaledVector(aim, d); pane.quaternion.copy(player.turn); pane.scale.set(wide, wide, 1); u.uShape.value.set(wide, wide); u.uRound.value = 1; pane.visible = see = true; real = 1
        if (player.third && !player.chase && d < player.head.distanceTo(eye)) { v.copy(aim).multiplyScalar(4); lead(player.head) }
        if (sweep >= 1) { v.copy(aim).multiplyScalar(4); return enter() }
      } else {
        const c = player.chase, who = player.third ? player.head : eye, side = c ? c.side : sideOf(who.z - MID.z, before === null ? 0 : came)
        came = side
        rest(); pane.position.setZ(MID.z + side * 0.03); if (side < 0) pane.quaternion.copy(AROUND)
        aim.set(0, 0, -1).applyQuaternion(player.turn); see = there && !!journey && !player.away && far < (weak() ? 8 : LOOK) && at.copy(MID).sub(eye).dot(aim) > -3
        real = Math.max(0, Math.min(1, real + (see ? dt : -dt) * 1.6))
        const gap = (who.z - MID.z) * side, inside = Math.abs(who.x - MID.x) < WIDE / 2 && Math.abs(who.y - MID.y) < HIGH / 2
        if (c) {   // straight in: from standing faster and faster, out of a flight as fast as we came
          c.t += dt; const k = Math.min(1, c.t / c.long); c.position.lerpVectors(c.a, c.to, c.fast ? k : k * k * (1.6 - 0.6 * k)); c.quaternion.copy(c.q).slerp(c.end, k * k * (3 - 2 * k))
          if ((eye.z - MID.z) * side < RIM) return enter()
        } else if (there && inside && !player.away && !player.game.life?.dead) {
          if (journey && gap < RIM && (before === null || before > 0)) {
            if (!player.third || (eye.z - MID.z) * side < RIM) return enter()
            lead(who, who.clone().setZ(MID.z - side * 0.1)); Object.assign(player.chase, { side, end: side > 0 ? new THREE.Quaternion() : AROUND })
          }
          if (!journey && gap < 0.6) wait()
        }
        before = inside ? gap : null
      }
      u.uReal.value = real
      if (see) { renderer.getDrawingBufferSize(u.uRes.value).multiplyScalar(inner.by).floor(); journey.peek(from(), dt) }
    },
  }
}
