// The ship that takes us home: ink, with a beam of colour. Its hatch is an opening on the sky of the block world.
import * as THREE from 'three'
import { inked } from './ink.js'

export const HATCH = 2.3
export function createShip(stage) {
  const group = new THREE.Group(), trash = [], keep = o => (trash.push(o), o), add = (g, m, y = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.y = y; group.add(o); return o }
  const hull = keep(inked({ tone: 0.94, shade: 0.7, side: THREE.DoubleSide, body: 'float a = fract(atan(vN.z, vN.x) * 2.546); if (abs(vN.y) < 0.93) t *= mix(1.0, 0.5, step(abs(a - 0.5), 0.03)); t = max(t, 0.74 * step(vN.y, 0.0) * mix(1.0, 0.3, step(abs(a - 0.5), 0.03)));' })), dark = keep(inked({ tone: 0.05 })), color = (c, more = {}) => keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT; varying vec3 vP; void main() { ${c} }`, ...more }))
  // the shell, turned on a lathe, open below
  add(new THREE.LatheGeometry([[HATCH, 0], [HATCH + 0.35, -0.25], [5.4, 0.5], [8.2, 1.35], [8.5, 1.7], [8.2, 2.05], [4.9, 2.9], [3.4, 3.2]].map(p => new THREE.Vector2(...p)), 56), hull)
  add(new THREE.TorusGeometry(8.4, 0.16, 8, 64).rotateX(Math.PI / 2), dark, 1.7); add(new THREE.TorusGeometry(HATCH + 0.12, 0.16, 8, 48).rotateX(Math.PI / 2), dark, -0.08); add(new THREE.TorusGeometry(3.4, 0.14, 8, 48).rotateX(Math.PI / 2), dark, 3.2)
  add(new THREE.SphereGeometry(3.35, 32, 12, 0, 6.2832, 0, Math.PI / 2), color('float a = step(0.78, sin(vP.x * 1.3 + vP.y * 2.2)); gl_FragColor = vec4(mix(vec3(0.35, 0.8, 1.0), vec3(1.0), a), 1.0);'), 3.2)
  const lights = Array.from({ length: 14 }, (_, i) => { const m = add(new THREE.SphereGeometry(0.34, 12, 8), color('float k = 0.5 + 0.5 * sin(uT * 7.0 + ' + (i * 0.9).toFixed(1) + '); gl_FragColor = vec4(mix(vec3(0.95, 0.12, 0.2), vec3(1.0, 0.85, 0.2), step(0.5, k)), 1.0);'), 0.98), a = i / 14 * Math.PI * 2; m.position.x = Math.cos(a) * 7; m.position.z = Math.sin(a) * 7; return m })
  const pane = add(new THREE.CircleGeometry(HATCH + 0.05, 48).rotateX(Math.PI / 2), color('float r = length(vP.xz) / 2.35, k = 0.5 + 0.5 * sin(r * 14.0 - uT * 9.0); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.3, 0.85, 1.0), smoothstep(0.2, 1.0, r) * (0.5 + 0.5 * k)), 1.0);'), 0.02)
  // the beam is printed in dots, so that ink shows through
  const beam = add(new THREE.CylinderGeometry(HATCH, 3.4, 1, 40, 1, true).translate(0, -0.5, 0), color('float s = fract(vP.y * 9.0 + uT * 1.7); vec2 q = fract(gl_FragCoord.xy / 7.0) - 0.5; float fill = 0.16 + 0.2 * smoothstep(0.55, 1.0, s); if (length(q) > fill * 1.35) discard; gl_FragColor = vec4(mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.95, 0.5), step(0.93, s)), 1.0);', { depthWrite: false })); beam.renderOrder = 2   // without depth the ink draws no outlines round its dots
  const paints = [beam, pane, ...lights].map(m => m.material)
  group.traverse(o => { o.frustumCulled = false }); group.visible = false
  return { group, pane, beam, tick(t) { paints.forEach(m => { m.uniforms.uT.value = t }) }, dispose() { trash.forEach(o => o.dispose()) } }
}

/** The same ship as it is in the block world: built of blocks. lit: the light of the place. */
export function createBlockShip() {
  const group = new THREE.Group(), trash = [], keep = o => (trash.push(o), o), lit = { value: new THREE.Color(1, 1, 1) }, uT = { value: 0 }, cells = []
  const put = (x, y, z, r, g, b, glow = 0) => cells.push([x, y, z, r, g, b, glow])
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
    const r = Math.hypot(x, z), rib = (x === 0 || z === 0 || Math.abs(x) === Math.abs(z)) && r > 3, hull = rib ? [0.13, 0.11, 0.2] : (x + z) % 2 ? [0.5, 0.51, 0.58] : [0.44, 0.45, 0.53]
    if (r < 2.5) put(x, 0, z, 0.55, 0.95, 1.1, 1); else if (r < 3.6) put(x, 0, z, 0.1, 0.08, 0.17); else if (r < 6.2) put(x, 0, z, ...hull)
    if (r >= 5.4 && r < 8.7) { const lamp = r > 6.4 && r < 7.6 && (x * 7 + z * 11) % 3 === 0; if (lamp) put(x, 1, z, ...((x + z) % 2 ? [1.1, 0.75, 0.2] : [1.1, 0.16, 0.24]), 2); else put(x, 1, z, ...hull) }
    if (r >= 7.6 && r < 9.3) put(x, 2, z, 0.16, 0.13, 0.25); else if (r >= 4.6 && r < 7.6) put(x, 2, z, ...hull)
    if (r >= 3.4 && r < 5.4) put(x, 3, z, ...hull)
    if (r < 3.4 && r >= 2.4) for (const y of [3, 4]) put(x, y, z, 0.35, 0.75, 0.95, y === 4 ? 0.6 : 0.3); if (r < 2.9) put(x, 5, z, 0.45, 0.85, 1.0, 0.7); if (r < 1.5) put(x, 6, z, 0.6, 0.92, 1.0, 0.8)
  }
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), hull = keep(new THREE.InstancedMesh(box, keep(new THREE.ShaderMaterial({ uniforms: { uLit: lit, uT }, vertexShader: 'attribute vec4 aLook; varying vec4 vL; varying vec3 vN, vAt; varying vec2 vUv; void main() { vL = aLook; vUv = uv; vN = normal; vAt = instanceMatrix[3].xyz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uLit; uniform float uT; varying vec4 vL; varying vec3 vN, vAt; varying vec2 vUv; void main() { vec2 px = floor(vUv * 16.0); float grain = fract(sin(dot(px + vAt.xz * 17.0 + vAt.y * 5.0, vec2(127.1, 311.7))) * 43758.5), edge = step(15.0, max(px.x, px.y)) + step(max(-px.x, -px.y), -0.5) - 1.0; float side = vN.y > 0.5 ? 1.0 : vN.y < -0.5 ? 0.55 : abs(vN.x) > 0.5 ? 0.66 : 0.82; vec3 c = pow(vL.rgb, vec3(1.6)) * (0.86 + 0.2 * grain) * (1.0 - 0.18 * max(0.0, edge)); float on = vL.a > 1.5 ? 0.55 + 0.6 * step(0.0, sin(uT * 6.0 + atan(vAt.z, vAt.x) * 2.0)) : vL.a; gl_FragColor = vec4(mix(c * side * max(uLit, vec3(0.12)), c * (0.75 + 0.5 * on), min(on, 1.0)), 1.0); }' })), cells.length)), M = new THREE.Matrix4()
  hull.geometry.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(cells.flatMap(c => c.slice(3))), 4)); cells.forEach(([x, y, z], i) => hull.setMatrixAt(i, M.makeTranslation(x, y + 0.5, z)))
  group.add(hull); hull.frustumCulled = false; group.visible = false
  return { group, lit, tick(t) { uT.value = t }, dispose() { trash.forEach(o => o.dispose()) } }
}
