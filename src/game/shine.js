// The "Shaders" setting: shadows the sun throws as it goes, and what lies over the picture: rays, glow, richer colours.
import * as THREE from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'
import { inner } from './pace.js'
import { S } from './settings.js'

const SIZE = 2048, AROUND = 60, DEEP = 130   // the shadow picture: pixels, and how many blocks around us and along the light it holds
/** Layer of everything that throws a shadow. */
export const CASTS = 1

export function createShine(world, renderer) {
  const { group, uniforms: u } = world, target = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: new THREE.DepthTexture(SIZE, SIZE) }), depth = target.depthTexture
  depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter
  renderer.initRenderTarget(target); u.uDepth.value = depth
  const cam = new THREE.OrthographicCamera(), scale = group.scale.x, L = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(), spin = group.quaternion, HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  Object.assign(cam, { left: -AROUND * scale, right: AROUND * scale, top: AROUND * scale, bottom: -AROUND * scale, near: 0, far: 2 * DEEP * scale }); cam.updateProjectionMatrix(); cam.layers.set(CASTS)

  const material = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uAt: { value: new THREE.Vector2() }, uRay: { value: 0 }, uTone: { value: new THREE.Vector3() } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform vec2 uAt; uniform float uRay; uniform vec3 uTone; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        if (uRay > 0.003) {   // what is brighter than white, the sun itself, smears away from it unless something stands before it
          vec2 step_ = (uAt - vUv) * 0.92 / 28.0, p = vUv + step_ * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          float sum = 0.0, k = 1.0;
          for (int i = 0; i < 28; i++) { vec3 s = textureLod(tDiffuse, clamp(p, 0.0, 1.0), 0.0).rgb; sum += clamp(min(s.r, s.g) - 1.6, 0.0, 3.0) * k * step(abs(p.x - 0.5), 0.5) * step(abs(p.y - 0.5), 0.5); p += step_; k *= 0.965; }
          c += uTone * sum * uRay / 28.0;
        }
        c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.05));
        c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.16);
        c = mix(c, 0.72 + 0.28 * (1.0 - exp((0.72 - c) / 0.28)), step(0.72, c));   // bright things keep their colour
        vec2 q = vUv - 0.5; gl_FragColor = vec4(c * (1.0 - 0.42 * dot(q, q)), 1.0);
      }`,
  }), quad = new FullScreenQuad(material)
  /** The last touch on the picture. */
  class Finish extends Pass { render(r, write, read) { material.uniforms.tDiffuse.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); quad.render(r) } }
  const pass = new Finish(), at = new THREE.Vector3(); let turn = 0
  return {
    pass,
    /** Has the card build all that the shadows and the world need, while nobody looks. */
    async warm(eye, camera) {
      if (!S.shaders) return
      world.casting(u.uSun.value); renderer.setRenderTarget(target); const done = Promise.all([renderer.compileAsync(group, cam), renderer.compileAsync(new THREE.Mesh(quad._mesh.geometry, material), cam)]); renderer.setRenderTarget(null); world.casting()
      await done
      const seen = group.visible
      renderer.setRenderTarget(target); quad.render(renderer)
      group.visible = true; this.update(eye, camera); group.visible = seen
    },
    /** Before the picture is drawn. eye: in blocks. */
    update(eye, camera) {
      u.uFine.value = +S.shaders; pass.enabled = S.shaders
      if (!S.shaders) return
      const sun = u.uSun.value, day = sun.y >= 0
      L.copy(sun).multiplyScalar(day ? 1 : -1).normalize()
      u.uRay.value.copy(L).multiplyScalar(THREE.MathUtils.smoothstep(Math.abs(sun.y), 0.02, 0.16))
      if (turn++ % inner.every === 0) {   // not every frame: the land stands still, and half the work is saved
      up.set(0, 0, 1).applyQuaternion(spin); cam.up.copy(up)
      group.localToWorld(mid.copy(eye)); cam.position.copy(L).applyQuaternion(spin).multiplyScalar(DEEP * scale).add(mid); cam.lookAt(mid); cam.updateMatrixWorld()
      u.uShade.value.multiplyMatrices(HALF, cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(group.matrixWorld)
      world.casting(L); renderer.setRenderTarget(target); renderer.clear(); renderer.render(group, cam); renderer.setRenderTarget(null); world.casting()
      }
      // where the sun stands in the picture
      at.copy(sun).applyQuaternion(spin); const front = at.dot(camera.getWorldDirection(mid)); at.add(camera.position).project(camera)
      material.uniforms.uAt.value.set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5)
      material.uniforms.uRay.value = u.uSunk.value > 0.5 ? 0 : 0.4 * THREE.MathUtils.smoothstep(front, 0.15, 0.6) * THREE.MathUtils.smoothstep(sun.y, -0.06, 0.05) * (1 - u.uRain.value) * u.uShow.value
      material.uniforms.uTone.value.copy(u.uBeam.value).normalize()
    },
  }
}
