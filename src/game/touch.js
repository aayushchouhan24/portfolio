import * as THREE from 'three'

/** Shared by the words and by their physics: where a word is before the pointer touches it, on its way in or settled. */
export const CENTRE = /* glsl */ `
  uniform float uAssemble, uBurst, uTime;
  // off: 1 far away, 0 on its line; landed: 0 waiting, 1 in place
  vec3 centre(vec3 home, vec4 seed, float kind, out float off, out float landed, out float broken) {
    float lone = step(kind, -2.5);
    // Every word has its own moment, speed and starting place; lower ones tend to go first.
    float start = (home.y + 0.95) / 1.9 * 0.62 + seed.x * 0.22;
    landed = clamp((uAssemble - start) / (0.06 + 0.1 * seed.y), 0.0, 1.0) * (1.0 - lone);
    broken = kind > 0.0 ? 0.0 : uBurst * (0.1 + 0.9 * seed.y);
    off = max(pow(1.0 - landed, 3.0), broken * 0.4);
    // the flight: from somewhere in the surrounding dark, sideways along a shallow curve, onto its line
    float ang = seed.z * 6.2832 + 0.05 * uTime * (seed.w - 0.5) * (1.0 + 3.0 * lone);
    vec3 from = home * (1.0 - lone) + vec3(cos(ang), 0.0, sin(ang)) * (0.55 + 1.9 * fract(seed.w * 7.3) + lone * 0.6);
    from.y = home.y + (seed.w - 0.5) * 0.45 + 0.02 * sin(uTime * 0.6 + seed.x * 40.0);
    vec3 curve = cross(normalize(from - home + 1e-5), vec3(0.0, 1.0, 0.0)) * (seed.x - 0.5) * 1.3;
    return mix(home, from, off) + curve * off * (1.0 - off);
  }`

const WIDTH = 256, HZ = 90

/**
 * Every word is a small weight on a soft spring. The pointer is a moving pocket of air: it drags words along with it, parts
 * them, and warms them; let go and they swing back. Runs on the GPU: one texel per word holds its offset and warmth, another its speed.
 */
export function createTouch(renderer, geometry, shared) {
  const count = geometry.instanceCount, height = Math.ceil(count / WIDTH), size = WIDTH * height * 4
  const home = new Float32Array(size), seed = new Float32Array(size), { aPos, aMeta, aSeed } = geometry.attributes
  for (let i = 0; i < count; i++) { home.set([aPos.getX(i), aPos.getY(i), aPos.getZ(i), aMeta.getW(i)], i * 4) }
  seed.set(aSeed.array)
  const data = array => { const t = new THREE.DataTexture(array, WIDTH, height, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t }
  const target = () => new THREE.WebGLRenderTarget(WIDTH, height, { count: 2, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
  let now = target(), next = target()
  const uniforms = {
    ...shared, uHome: { value: data(home) }, uSeed: { value: data(seed) }, uOffset: { value: null }, uSpeed: { value: null }, uStep: { value: 1 / HZ },
    uFrom: { value: new THREE.Vector3() }, uRay: { value: new THREE.Vector3() }, uMove: { value: new THREE.Vector3() }, uReach: { value: 0 }, uHold: { value: 0 }, uHit: { value: 0 },
  }
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      precision highp float;
      precision highp sampler2D;
      uniform sampler2D uHome, uSeed, uOffset, uSpeed;
      uniform vec3 uFrom, uRay, uMove;   // eye, direction under the pointer, how that direction moves per second
      uniform float uStep, uReach, uHold, uHit;
      layout(location = 0) out vec4 offset;
      layout(location = 1) out vec4 speed;
      ${CENTRE}
      void main() {
        ivec2 at = ivec2(gl_FragCoord.xy);
        vec4 home = texelFetch(uHome, at, 0), seed = texelFetch(uSeed, at, 0);
        vec4 o = texelFetch(uOffset, at, 0), v = texelFetch(uSpeed, at, 0);
        float a, b, c;
        vec3 p = centre(home.xyz, seed, home.w, a, b, c) + o.xyz - uFrom;
        float depth = max(dot(p, uRay), 0.0);
        vec3 away = p - uRay * depth;
        float reach = uReach * depth + 1e-5;                  // the same size on screen, near or far
        // no visible rim: a long soft falloff, uneven from word to word and drifting
        vec3 q = away / reach;
        float ragged = 0.65 + 0.6 * seed.y + 0.28 * sin(q.x * 3.1 + q.y * 2.3 + uTime * 0.9) * sin(q.y * 3.7 - q.z * 2.9 - uTime * 0.7);
        float near = exp(-dot(q, q) * ragged * ragged * 1.6) * uHold * step(1e-4, depth);
        float wide = exp(-dot(q, q) * 0.22) * uHit * step(1e-4, depth);

        float light = 0.12 + 1.35 * seed.x * seed.x;           // a few fly, most follow, heavy ones hardly stir: no clean hole opens
        vec3 wind = uMove * depth, side = away / (length(away) + 0.15 * reach);
        // eddies: neighbours are carried round different ways
        float eddy = sin(q.x * 2.3 + q.z * 1.7 + uTime * 0.8) + sin(q.y * 2.9 - q.x * 1.3 - uTime * 0.6);
        side = normalize(side + cross(uRay, side) * eddy * 0.9 + 1e-5) * length(side);
        vec3 force = near * light * (wind * 9.0 + side * reach * (9.0 + 20.0 * min(1.5, length(wind) / reach * 0.25)) - uRay * reach * 9.0);
        force += wide * light * (side * 90.0 - uRay * 45.0) * reach;
        float stiff = 34.0 + 30.0 * seed.z;                   // a second or so of soft swing
        v.xyz += (force - o.xyz * stiff - v.xyz * (4.2 + 2.0 * seed.w)) * uStep;
        o.xyz += v.xyz * uStep;
        float far = length(o.xyz), most = reach * 0.9;
        if (depth > 0.0 && far > most && far * 0.5 < reach) o.xyz *= mix(1.0, most / far, 0.2);
        float warm = clamp(near * (0.5 + 0.35 * length(wind) / reach) + wide * 0.8, 0.0, 1.0);
        o.w += (warm - o.w) * (1.0 - exp(-uStep * (warm > o.w ? 9.0 : 1.3)));   // lights quickly, cools slowly
        offset = o;
        speed = v;
      }`,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), scene = new THREE.Scene(), flat = new THREE.Camera()
  quad.frustumCulled = false
  scene.add(quad)
  for (const t of [now, next]) { renderer.setRenderTarget(t); renderer.clear() }
  renderer.setRenderTarget(null)

  // the pointer itself has weight, so the pocket glides
  const mouse = new THREE.Vector2(), glide = new THREE.Vector2(), ray = new THREE.Vector3(), last = new THREE.Vector3()
  let held = 0, hit = 0, known = false, left = 0
  const move = e => {
    mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
    if (!known) { glide.copy(mouse); known = true }
    held = 1
  }
  const press = e => { move(e); hit = 1 }
  const lift = e => { if (e.pointerType !== 'mouse') { held = 0; known = false } }
  const leave = () => { held = 0; known = false }
  addEventListener('pointermove', move)
  addEventListener('pointerdown', press)
  addEventListener('pointerup', lift)
  addEventListener('pointercancel', lift)
  document.documentElement.addEventListener('pointerleave', leave)

  return {
    width: WIDTH,
    /** Advances the words by dt seconds and returns the texture with their offsets (xyz) and warmth (w). */
    update(camera, dt) {
      left = Math.min(left + dt, 4 / HZ)
      const steps = Math.floor(left * HZ)
      left -= steps / HZ
      if (steps) {
        const span = steps / HZ
        glide.lerp(mouse, 1 - Math.exp(-span * 16))
        uniforms.uHold.value += (held - uniforms.uHold.value) * (1 - Math.exp(-span * 6))
        // measured against the view, so a flying camera does not count as a moving hand
        const before = last.set(ray.x, ray.y, -1).applyQuaternion(camera.quaternion)
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), x = glide.x * tan * camera.aspect, y = glide.y * tan
        uniforms.uRay.value.set(x, y, -1).applyQuaternion(camera.quaternion)
        uniforms.uMove.value.copy(uniforms.uRay.value).sub(before).divideScalar(span).clampLength(0, 6 * tan)
        uniforms.uRay.value.normalize()
        ray.set(x, y, -1)
        uniforms.uFrom.value.copy(camera.position)
        uniforms.uReach.value = tan * 0.34 * Math.min(1, 0.6 + camera.aspect * 0.4)
      }
      for (let i = 0; i < steps; i++) {
        uniforms.uHit.value = hit
        hit *= 0.8
        uniforms.uOffset.value = now.textures[0]
        uniforms.uSpeed.value = now.textures[1]
        renderer.setRenderTarget(next)
        renderer.render(scene, flat);
        [now, next] = [next, now]
      }
      renderer.setRenderTarget(null)
      return now.textures[0]
    },
    dispose() {
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', press)
      removeEventListener('pointerup', lift)
      removeEventListener('pointercancel', lift)
      document.documentElement.removeEventListener('pointerleave', leave)
      now.dispose(); next.dispose(); material.dispose(); quad.geometry.dispose()
      uniforms.uHome.value.dispose(); uniforms.uSeed.value.dispose()
    },
  }
}
