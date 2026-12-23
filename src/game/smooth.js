// Edges are smoothed once: the scene is drawn into a target of its own, and everything after works on a flat copy. A pass that paints onto a smoothed target makes the card smooth the whole screen again, which halves the frame rate of a weak one.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'

const copy = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = min(max(texture2D(tDiffuse, vUv), 0.0), 60.0); }',   // one broken point would fill the glow
}))
/** Copies a picture, alpha and all. */
export function flatten(renderer, texture, to) {
  copy.material.uniforms.tDiffuse.value = texture
  renderer.setRenderTarget(to); copy.render(renderer)
}

/** The first pass of a composer whose own targets are not smoothed. */
export class SmoothPass extends RenderPass {
  sharp = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  setSize(w, h) { this.sharp.setSize(w, h) }
  render(renderer, write, read) { super.render(renderer, null, this.sharp); flatten(renderer, this.sharp.texture, read) }
}
