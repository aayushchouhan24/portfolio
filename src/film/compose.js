// The body set in words, all of it numbers in and numbers out: typeset.worker.js does it beside the page, and the page itself where there is no such thing.
import * as THREE from 'three'
import { createDice } from './dice.js'
import { typeset } from './typeset.js'

/** { position, index, parts, rects: see words.js, groups, scale, seed } -> { attributes: { name: [array, size] }, count, normal, cover, groups, seed } */
export async function compose({ position, index, parts, rects, groups, scale, seed }) {
  const skin = new THREE.BufferGeometry(), dice = createDice(seed)
  skin.setAttribute('position', new THREE.BufferAttribute(position, 3)); skin.setIndex(new THREE.BufferAttribute(index, 1)); skin.computeVertexNormals()
  const told = groups.map(g => ({ ...g, dir: new THREE.Vector3(...g.dir) })), { geometry } = await typeset(skin, parts, rects, told, { random: dice.roll, scale })
  const attributes = {}; for (const [k, a] of Object.entries(geometry.attributes)) if (a.isInstancedBufferAttribute) attributes[k] = [a.array, a.itemSize]
  return { attributes, count: geometry.instanceCount, normal: skin.attributes.normal.array, cover: skin.attributes.aCover.array, groups: told.map(g => ({ centre: g.centre.toArray(), dir: g.dir.toArray(), right: g.right.toArray(), half: g.half })), seed: dice.seed }
}
