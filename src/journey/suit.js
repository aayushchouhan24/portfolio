// The body one has on the island, with all one wears and holds, over the joints of hero.js: so it is the same person who goes through the gate, and there we see them change.
import * as THREE from 'three'
import { picture } from '../game/tiles.js'

const BEND = { armB: ['armL', 'foreL', 17, 2.1], armA: ['armR', 'foreR', 17, 2.1], legB: ['legL', 'shinL', 6.4, 2], legA: ['legR', 'shinR', 6.4, 2], '': ['spine', 'hips', 14, 2.6] }, STIFF = { head: 'head', back: 'spine', inA: 'foreR', inB: 'foreL' }
/** boxes: what bodies.capture() gives. joints: their names in the order of the skeleton. Returns { geometry, map }. */
export function buildSuit(boxes, joints) {
  boxes = boxes.flatMap(b => b.tiles[0] < 0 && b.tiles[2] < 0 ? Array.from({ length: 8 }, (_, i) => ({ ...b, m: b.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, (i + 0.5) / 8 - 0.5)).scale(new THREE.Vector3(1, 1, 1 / 8)) })) : b)   // a flat thing in the hand is a pile of its picture: so it is as thick as it should be
  const layers = [...new Set(boxes.flatMap(({ tiles: [a, b, c, d] }) => [a < 0 ? -a - 1 : a, b, Math.abs(c), d]))], wide = Math.ceil(Math.sqrt(layers.length)), sheet = Object.assign(document.createElement('canvas'), { width: wide * 16, height: wide * 16 }), g = sheet.getContext('2d')
  layers.forEach((l, i) => g.drawImage(picture(l), i % wide * 16, Math.floor(i / wide) * 16))
  const pos = [], nor = [], uvs = [], hue = [], mine = [], bones = [], weights = [], ix = [], P = new THREE.Vector3(), N = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Matrix3()
  for (const { m, tiles: [top, side, under, front], light, role } of boxes) {
    size.setFromMatrixScale(m); turn.getNormalMatrix(m)
    const whole = top < 0, slab = whole && under < 0, bend = BEND[role], b = new THREE.BoxGeometry(1, 1, 1, 1, bend && size.y > 4 ? 8 : 1, 1), first = pos.length / 3, { position: p, normal: n, uv } = b.attributes
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), layer = slab ? front : ny > 0.5 ? whole ? -top - 1 : top : ny < -0.5 ? Math.abs(under) : nz > 0.5 || nz < -0.5 && whole ? front : side
      const full = whole || nz > 0.5 && front !== side, u = full ? slab && nz < 0 ? 1 - uv.getX(i) : uv.getX(i) : uv.getX(i) * Math.min(1, (Math.abs(nx) > 0.5 ? size.z : size.x) / 16), v = full ? uv.getY(i) : uv.getY(i) * Math.min(1, (Math.abs(ny) > 0.5 ? size.z : size.y) / 16), at = layers.indexOf(layer)
      uvs.push((at % wide + 0.002 + u * 0.996) / wide, 1 - (Math.floor(at / wide) + 0.998 - v * 0.996) / wide)
      P.fromBufferAttribute(p, i).applyMatrix4(m); N.fromBufferAttribute(n, i).applyMatrix3(turn).normalize()
      pos.push(P.x, P.y, P.z); nor.push(N.x, N.y, N.z); hue.push(...light); mine.push(+/^(arm|in)/.test(role))
      if (bend) { const k = THREE.MathUtils.smoothstep(-P.y, -bend[2] - bend[3], -bend[2] + bend[3]); bones.push(joints.indexOf(bend[0]), joints.indexOf(bend[1]), 0, 0); weights.push(1 - k, k, 0, 0) } else { bones.push(joints.indexOf(STIFF[role]), 0, 0, 0); weights.push(1, 0, 0, 0) }
    }
    const { array } = b.index
    for (let i = 0; i < array.length; i += 3) if (!slab || Math.abs(n.getZ(array[i])) > 0.5) ix.push(first + array[i], first + array[i + 1], first + array[i + 2])
    b.dispose()
  }
  const geometry = new THREE.BufferGeometry()
  for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uvs, 2], ['color', hue, 3], ['aMine', mine, 1], ['skinWeight', weights, 4]]) geometry.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4)); geometry.setIndex(ix)
  return { geometry, map: Object.assign(new THREE.CanvasTexture(sheet), { colorSpace: THREE.SRGBColorSpace, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }) }
}
