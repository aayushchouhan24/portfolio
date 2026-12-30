import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { buildAtlas, ringGeometry } from './words.js'
import { createDice, setBody } from './setter.js'
import { EYES, EYE_SIZE, R0, ballGeometry, eyeGeometry } from './eye.js'
import { unpackShape } from './pack.js'
import { fly, sample } from './drone.js'
import { CENTRE, createTouch } from '../game/touch.js'
import { LEVELS, createPace, inner } from '../game/pace.js'
import { S, set, watch } from '../game/settings.js'
import { SmoothPass } from '../game/smooth.js'
import { SIGN, SPAWN } from '../world/spot.js'
import { course, wayIn } from '../world/arrival.js'
import { lean } from '../tilt.js'
import { BUILT, DIVE, DURATION, ENTER, LAND, READ, beat } from './story.js'

const [{ at: EYE, n: EYE_N }] = EYES   // the one we fly into
const TUNNEL = 0.9, FLARE = 0.12
// the next scene starts where the tunnel ends, level, facing the way we fly
const MOUTH = EYE.clone().addScaledVector(EYE_N, -TUNNEL), AHEAD = new THREE.Vector3(-EYE_N.x, 0, -EYE_N.z).normalize(), RIGHT = new THREE.Vector3(-AHEAD.z, 0, AHEAD.x)
const SCALE = 0.055, DOOR = [SPAWN[0], 58, SPAWN[2] + 77.5]   // the size of a block here, and where in the block world the tunnel ends: high over the sea
const there = (x, y, z) => MOUTH.clone().addScaledVector(RIGHT, (x - DOOR[0]) * SCALE).addScaledVector(AHEAD, (DOOR[2] - z) * SCALE).add(new THREE.Vector3(0, (y - DOOR[1]) * SCALE, 0)).toArray()
const EYES_UP = SPAWN[1] + 1.62
// where we stand when the film is over, and what we look at: wide screens with the map and the mountain both in view, tall ones right in front of the map
const post = aspect => aspect < 1 ? [[SIGN.x + SIGN.w / 2, EYES_UP, SIGN.z + 10.5], [SIGN.x + SIGN.w / 2, 31.4, SIGN.z]] : [[SPAWN[0], EYES_UP, SPAWN[2]], [SPAWN[0] + 1.6, 32.1, SIGN.z]]
const along = d => EYE.clone().addScaledVector(EYE_N, d).toArray()

const { smoothstep: smooth, clamp, degToRad, radToDeg } = THREE.MathUtils
const pulse = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d))

/** time, camera position, aim (a direction: steering by a point would whip round whenever that point is close), fov, roll */
function shots(groups, aspect) {
  // a move in front of a sentence: from/to are [across, up, away] in units of its half width
  const room = Math.max(1, 0.87 / aspect)   // tall screens stand further back so a line still fits
  const read = (g, t, [x, y, d], roll, look = 0.6) => {
    d *= room
    const at = g.centre.clone().addScaledVector(g.dir, d * g.half).addScaledVector(g.right, x * g.half).add(new THREE.Vector3(0, y * g.half, 0))
    const to = g.centre.clone().addScaledVector(g.right, x * g.half * look).add(new THREE.Vector3(0, y * g.half * look, 0))
    return [t, at.toArray(), to.toArray(), 34, roll]
  }
  const [back, side, front, chest] = groups
  const [stand, sight] = post(aspect), [x, y, z] = stand
  // One take. A slow crane shot while the body is being written, then the drop: from there it is a drone, never more than
  // an arm's length away.
  return [
    [0,        [0.5, -0.7, 1.35],   [0, -0.7, 0],         42, 0],
    [2.4,      [1.15, -0.5, 1.3],   [0, -0.45, 0],        42, 0],
    [4.8,      [2.0, 0.0, 0.1],     [0, 0.0, 0],          42, 0],
    [beat(15), [1.1, 0.35, -2.45],  [0, 0.05, 0],         42, 0],
    read(back, 7.72, [-0.5, 0.25, 2.4], 0.1),
    read(back, beat(20), [0, 0.05, 2.2], 0.02),
    read(back, beat(22), [0.4, 0, 2.6], -0.05),
    [beat(24), [-0.3, 0.42, -0.62], [-0.05, 0.25, -0.05], 48, 0],
    [beat(26), [-0.68, 0.14, -0.3], [-0.12, 0.12, 0.02],  44, 0],
    read(side, beat(27.3), [-0.45, 0.4, 2.6], -0.08),
    read(side, beat(30), [0, 0, 2.4], 0),
    read(side, beat(32.8), [0.45, -0.1, 2.6], 0.05),
    [beat(35), [-0.36, 0.03, 0.5],  [-0.12, 0.1, 0.1],   44, 0],
    read(front, beat(37), [-0.55, 0.2, 2.6], 0.07),
    read(front, beat(41), [0, 0, 2.2], 0),
    read(front, beat(44.8), [0.4, 0, 2.6], -0.04),
    [beat(47), [0.46, 0.24, 0.56],  [0.12, 0.36, 0.1],    44, 0],
    read(chest, beat(49), [-0.5, 0.25, 2.6], -0.08),
    read(chest, beat(52), [0, 0, 2.3], 0),
    read(chest, beat(55), [0.35, 0, 2.6], 0.04),
    [beat(57.6), [0.04, 0.6, 0.78], [-0.01, 0.72, 0.1],   38, 0],
    // straight down the line of sight, through the pupil at ENTER, never stopping
    [DIVE,       along(0.36),       along(-0.1),          34, 0],
    [27.75,      along(0.15),       along(-0.5),          34, 0],
    [ENTER,      along(0),          along(-0.9),          36, 0],
    [29.1,       along(-0.24),      along(-1.4),          52, 0.15],
    [DURATION,   along(-0.84),      along(-2.2),          80, 0.5],
    // daylight: down over the sea, low across the beach, up behind ourselves standing on the meadow, and into our own head
    [30.6,       there(SPAWN[0] + 2.5, 53, SPAWN[2] + 60),      there(SPAWN[0] - 2.5, 36, SPAWN[2] - 20),       80, 0.25],
    [32,         there(SPAWN[0] + 8, 35, SPAWN[2] + 34),      there(SPAWN[0] - 2.5, 34, SPAWN[2] - 14),       82, -0.22],
    [33.2,       there(x + 2.8, y + 1.5, z + 8), there(x, y - 0.4, z),     70, 0.05],
    [34.2,       there(x + 0.7, y + 0.5, z + 2.7), there(x + 0.1, y, z - 1), 68, 0],
    [LAND,       there(...stand),         there(...sight),          70, 0],
  ].map(([t, from, to, ...rest]) => { const d = to.map((x, c) => x - from[c]), l = Math.hypot(...d); return [t, from, d.map(x => x / l), ...rest] })
}

const wordVertex = /* glsl */ `
  attribute vec3 aPos, aNrm, aTan, aBend, aCol;
  attribute vec4 aRect, aSeed, aMeta;   // aMeta: width, height, layer, reading time (-1 word, -2 word of a sentence, -3 never lands)
  uniform float uFilm, uFocus, uBlur, uHush, uTint;
  uniform highp sampler2D uTouch;
  uniform int uTouchWidth;
  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vCol, vWorld;
  varying float vVis, vSoft;
  ${CENTRE}

  void main() {
    vUv = uv;
    vRect = aRect;
    bool hero = aMeta.w > 0.0;
    float lone = step(aMeta.w, -2.5);

    float off, k, broken;
    vec3 c = centre(aPos, aSeed, aMeta.w, off, k, broken);
    vec4 touch = texelFetch(uTouch, ivec2(gl_InstanceID % uTouchWidth, gl_InstanceID / uTouchWidth), 0);   // offset, warmth
    c += touch.xyz;

    float loose = smoothstep(0.0, 0.3, off);
    vec3 bit = normalize(cross(aNrm, aTan));
    vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec2 q = position.xy * aMeta.xy;
    float turn = clamp(dot(touch.xyz, bit) / (aMeta.x + 0.004) * (aSeed.z - 0.5) * 1.6, -0.7, 0.7);   // pushed words tip a little
    q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    float grow = mix(1.0, (0.012 + 0.012 * aSeed.y * aSeed.y) / aMeta.y, loose);
    float speed = 4.0 * k * (1.0 - k);
    vec3 flat_ = (camR * q.x + camU * q.y) * grow;
    vec3 world = c + mix(aTan * q.x + aBend * q.x * q.x * 0.5 + bit * q.y, flat_, loose);

    // light: white key from front left, a second one from behind right, folds stay deep
    vec3 V = normalize(cameraPosition - world);
    float face = dot(aNrm, V);
    vec3 n = normalize(aNrm);
    float key = pow(max(dot(n, normalize(vec3(-0.5, 0.55, 0.68))), 0.0), 1.7);
    float back = pow(max(dot(n, normalize(vec3(0.55, 0.35, -0.75))), 0.0), 1.7);
    float side = pow(max(dot(n, normalize(vec3(-0.95, 0.1, -0.25))), 0.0), 2.0);
    float edge = pow(1.0 - clamp(face, 0.0, 1.0), 3.0);
    float calm = smoothstep(0.63, 0.67, aPos.y);   // the head keeps its true colours: no sparks, even tone
    float lit = mix(0.3 + 1.25 * key + 1.05 * back + 0.75 * side, 0.2 + 1.05 * key + 0.55 * back + 0.4 * side, calm);
    vec3 body = aCol * lit * (0.55 + 0.75 * mix(aSeed.x, 0.62, calm)) + aCol * edge * mix(0.5, 0.25, calm) + mix(vec3(0.5, 0.6, 1.0), vec3(1.0, 0.95, 0.9), calm) * pow(key, 5.0) * 0.35 * min(1.0, 0.1 + 2.5 * max(aCol.r, max(aCol.g, aCol.b)));   // dark hair stays dark

    // skin: light wraps round it, shadows turn warm and red instead of black, a soft shine on top
    if (aCol.r > aCol.g * 1.8 && aCol.g > aCol.r * 0.1 && aMeta.z < 0.5) {
      vec3 h = normalize(V + normalize(vec3(-0.5, 0.55, 0.68)));
      float wrap = pow(clamp(dot(n, normalize(vec3(-0.5, 0.55, 0.68))) * 0.62 + 0.38, 0.0, 1.0), 1.25);
      float shade = 0.1 + 1.15 * wrap + 0.35 * back + 0.25 * side + 0.2 * clamp(face, 0.0, 1.0);
      body = aCol * mix(vec3(0.42, 0.2, 0.16), vec3(1.0), smoothstep(0.0, 0.75, shade)) * shade * (0.86 + 0.28 * aSeed.x);
      body += vec3(1.0, 0.86, 0.74) * (0.3 * pow(max(dot(n, h), 0.0), 22.0) + 0.08 * edge) * min(aCol.r * 1.7, 1.0);
    }

    // glow: some words burn all the time, a bright band keeps running up the body, whole sentences shine
    float spark = (hero ? 0.0 : step(0.93, aSeed.z)) * (0.5 + 0.5 * sin(uTime * (1.2 + 2.0 * aSeed.y) + aSeed.w * 40.0));
    float band = exp(-pow((aPos.y + 0.12 * sin(atan(aPos.z, aPos.x) * 2.0) - (fract(uTime * 0.16) * 3.2 - 1.6)) * 9.0, 2.0));
    vec3 hot = mix(aCol, vec3(1.0), 0.35);
    body += hot * (spark * 1.9 + band * 1.1 * (0.3 + aSeed.x) + (aMeta.w < -1.5 ? 0.7 : 0.0)) * (1.0 - 0.85 * calm) * (0.35 + lit * 0.6);
    if (aMeta.z > 0.5) body = aCol * vec3(0.35, 0.3, 0.55) * (0.05 + 0.3 * lit) * (1.0 - 0.55 * calm);
    vec3 neon = aCol * (0.7 + 1.5 * pow(aSeed.y, 3.0) + 0.5 * speed);

    vCol = mix(body * (hero ? 1.0 : 1.0 - 0.6 * uHush), neon, loose);
    if (hero) {   // ordinary small print until the camera reads it, then it burns
      float since = uFilm - aMeta.w;
      vCol = mix(vCol, mix(vec3(1.0), aCol, 0.12) * (0.9 + 0.5 * exp(-max(since, 0.0) * 3.5)), smoothstep(-0.12, 0.1, since) * (1.0 - loose));
    }
    // everything begins white; colour seeps in word by word
    float bare = 1.0 - smoothstep(aSeed.y * 0.6, aSeed.y * 0.6 + 0.4, uTint);
    vCol = mix(vCol, vec3(0.92, 0.95, 1.0) * (0.25 + 0.75 * dot(vCol, vec3(0.3, 0.5, 0.2))), bare);
    // warmed by the pointer
    vec3 ember = mix(vCol / (max(vCol.r, max(vCol.g, vCol.b)) + 0.05), vec3(1.0, 0.93, 0.8), 0.45);
    if (aMeta.z < 0.5) vCol += ember * touch.w * touch.w * (0.9 + 0.5 * aSeed.y) * (1.0 - 0.45 * calm) * (hero ? 0.15 : 0.8);
    vWorld = world;

    float dist = distance(cameraPosition, world);
    vVis = mix(step(0.02, face), 1.0, loose);                       // the far side is hidden, not covered by a body
    vVis *= smoothstep(0.1, 0.25, (dist - 0.45 * step(uBurst, 0.0)) + (1.0 - loose));            // nothing flies through the lens
    float flyer = step(fract(aSeed.x * 57.0), 0.45);   // the others simply appear in place
    float idle = step(fract(aSeed.x * 57.0), 0.045) * 0.9;   // a few hang in the air until they are called
    vVis *= max(max(lone, idle), mix(smoothstep(0.8, 1.0, k), smoothstep(0.02, 0.4, k), flyer));
    vVis *= 1.0 - lone * 0.6;
    if (!hero) vVis *= 1.0 - smoothstep(0.0, 0.25, broken) * step(0.2, fract(aSeed.w * 31.0));   // the burst has air in it
    if (aMeta.z > 0.5) vVis *= 1.0 - loose;
    vSoft = hero ? 0.0 : clamp((abs(dist - uFocus) / uFocus - 0.3) * uBlur, 0.0, 2.6);
    gl_Position = vVis < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`

// the dive clears everything the camera can see through the pupil; uDive: distance left to it, 0 before the dive
const CONE = /* glsl */ `
  bool inCone(vec3 p, float extra) {
    float d = dot(p - uEye, uEyeN);
    return uDive > 0.0 && d < 0.012 + extra && length(p - uEye - d * uEyeN) < ${R0} + extra + max(-d, 0.0) * max(${FLARE}, ${R0} / uDive);
  }`

const wordFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uEye, uEyeN;
  uniform float uDive;
  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vCol, vWorld;
  varying float vVis, vSoft;
  ${CONE}
  void main() {
    if (inCone(vWorld, 0.0)) discard;
    vec2 at = mix(vRect.xy, vRect.zw, vec2(gl_FrontFacing ? vUv.x : 1.0 - vUv.x, vUv.y));   // never mirrored
    vec2 px = fwidth(at) * 4096.0;
    float lod = max(0.0, log2(max(px.x, px.y)));
    float a = texture2D(uMap, at, vSoft).r * (1.0 + lod * 0.32);   // keep thin strokes alive in small mips
    float w = 0.12 + 0.12 * vSoft;
    a = smoothstep(0.44 - w, 0.44 + w, a) * vVis;
    if (a < 0.03) discard;
    gl_FragColor = vec4(vCol * (1.0 - 0.18 * vSoft), a);
  }`

/** Draws the sheet with all words. The pack's fonts must be registered already; nothing else is needed, so it is done while the rest still comes in. */
export function setSheet(faces) { const sheet = buildAtlas(READ.flatMap(g => g.lines.flat())); return { ...sheet, texture: sheet.draw(faces) } }
/** shape: what loadPack() returned, sheet: setSheet()'s. */
export async function createIntro(canvas, shape, sheet, broken) {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.debug.checkShaderErrors = import.meta.env.DEV && location.hash === '#shaders'   // only when asked: each question about a shader waits until the card has done all its work: up to 0.4 s on a weak one
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#020106')
  const camera = new THREE.PerspectiveCamera(34, 1, 0.003, 30)


  const { position, index, parts } = await unpackShape(shape)
  const { big, latin, world: others, sentences, names, texture } = sheet, everyWord = [...latin, ...others]
  let n = 0
  const groups = READ.map(g => ({ ...g, lines: g.lines.map(l => l.map(w => ({ rect: big[n++], at: beat(w[2]) }))) }))
  const [text, atlas] = await Promise.all([setBody({ position, index, parts, rects: { latin, world: others, sentences, names }, groups: groups.map(g => ({ ...g, dir: new THREE.Vector3(...g.dir).normalize().toArray() })), scale: matchMedia('(max-width: 700px)').matches ? 1.35 : 1, seed: 24 }), texture])
  atlas.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const { roll: random } = createDice(text.seed), base = new THREE.PlaneGeometry(1, 1, 4, 1), geometry = new THREE.InstancedBufferGeometry(), skin = new THREE.BufferGeometry()
  geometry.index = base.index; geometry.setAttribute('position', base.attributes.position); geometry.setAttribute('uv', base.attributes.uv); geometry.instanceCount = text.count
  for (const [k, [array, size]] of Object.entries(text.attributes)) geometry.setAttribute(k, new THREE.InstancedBufferAttribute(array, size))
  for (const [k, array] of [['position', position], ['normal', text.normal], ['aCover', text.cover]]) skin.setAttribute(k, new THREE.BufferAttribute(array, 3))
  skin.setIndex(new THREE.BufferAttribute(index, 1))
  groups.forEach((g, i) => { const { centre, dir, right, half } = text.groups[i]; Object.assign(g, { centre: new THREE.Vector3(...centre), dir: new THREE.Vector3(...dir), right: new THREE.Vector3(...right), half }) })
  for (const g of groups) { const times = g.lines.flat().map(w => w.at); g.from = Math.min(...times); g.to = Math.max(...times) }
  let drone

  const uniforms = {
    uTime: { value: 0 }, uFilm: { value: 0 }, uAssemble: { value: 0 }, uBurst: { value: 0 }, uDive: { value: 0 }, uFocus: { value: 1 }, uBlur: { value: 0 }, uHush: { value: 0 }, uTint: { value: 0 }, uTouch: { value: null }, uTouchWidth: { value: 0 },
    uMap: { value: atlas }, uEye: { value: EYE }, uEyeN: { value: EYE_N },
  }
  const words = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms, vertexShader: wordVertex, fragmentShader: wordFragment, side: THREE.DoubleSide, alphaToCoverage: true,
  }))
  words.frustumCulled = false
  const touch = createTouch(renderer, geometry, { uAssemble: uniforms.uAssemble, uBurst: uniforms.uBurst, uTime: uniforms.uTime })
  uniforms.uTouchWidth.value = touch.width
  // Draws nothing. It only marks depth just under the words, so the far side of the body does not show through; where the pointer has pushed them away it lets go.
  const mask = new THREE.Mesh(skin, new THREE.ShaderMaterial({
    uniforms, colorWrite: false,
    vertexShader: `attribute vec3 aCover; uniform highp sampler2D uTouch; uniform int uTouchWidth; varying vec3 vWorld; varying float vGone;
      float pushed(float w) { int i = int(w); return length(texelFetch(uTouch, ivec2(i % uTouchWidth, i / uTouchWidth), 0).xyz); }
      void main() { vGone = (pushed(aCover.x) + pushed(aCover.y) + pushed(aCover.z)) / 3.0; vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position - normalize(normal) * (position.y > 0.62 ? 0.0045 : 0.013), 1.0); }`,
    fragmentShader: `uniform vec3 uEye, uEyeN; uniform float uDive; varying vec3 vWorld; varying float vGone; ${CONE} void main() { if (vGone > 0.008 || inCone(vWorld, 0.003)) discard; gl_FragColor = vec4(0.0); }`,
  }))
  mask.renderOrder = -1
  scene.add(mask, words)

  // Eyes: all text, with a real hole for a pupil.
  const glow = () => new THREE.ShaderMaterial({
    uniforms: { uMap: uniforms.uMap, uOpacity: { value: 1 }, uFar: { value: 9 } }, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; varying vec3 vC; varying float vD; void main() { vUv = uv; vC = color; vec4 p = modelViewMatrix * vec4(position, 1.0); vD = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D uMap; uniform float uOpacity, uFar; varying vec2 vUv; varying vec3 vC; varying float vD; void main() { gl_FragColor = vec4(vC, texture2D(uMap, vUv).r * uOpacity * exp(-vD / uFar)); }',
  })
  const irisMat = glow()
  const eyes = EYES.map(({ at, n, x, y, inner }) => {
    const g = new THREE.Group()
    g.position.copy(at)
    g.scale.setScalar(EYE_SIZE)
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n))
    const ball = new THREE.Mesh(ballGeometry(inner), new THREE.MeshBasicMaterial({ color: '#0a0707' }))
    ball.position.z = -0.0003
    g.add(ball, new THREE.Mesh(eyeGeometry(everyWord, random, inner), irisMat))
    scene.add(g)
    return g
  })

  // Behind the pupil: a widening tunnel of words, and at its end the next scene.
  const rings = []
  for (let z = -0.002; z > -TUNNEL;) { const r = R0 + -z * FLARE, h = r * (0.22 + 0.26 * random()); z -= h * 1.02; rings.push({ r, h, z, wall: true, color: ['#e0a884', '#c4cedd', '#b9656a', '#ffffff', '#8b93a3'][rings.length % 5] }) }
  const tunnelMat = glow()
  tunnelMat.vertexShader = tunnelMat.vertexShader.replace('vC = color;', `vC = color; float r = ${R0} - position.z * ${FLARE};`).replace('vD = -p.z;', 'vD = -p.z; vC *= smoothstep(0.35, 1.5, vD / r);')   // gone before it is close enough to blur
  const tunnel = new THREE.Group()
  tunnel.position.copy(EYE)
  tunnel.lookAt(EYE.clone().add(EYE_N))
  // The tunnel's wall draws nothing but hides what is outside, so the next scene shows only through the opening.
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.06, (R0 + TUNNEL * FLARE) * 1.06, TUNNEL, 64, 1, true).rotateX(Math.PI / 2).translate(0, 0, -TUNNEL / 2), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }))
  wall.renderOrder = -2
  tunnel.add(new THREE.Mesh(ringGeometry(rings, everyWord, random), tunnelMat), wall)
  scene.add(tunnel)
  let there = null, sounds = false   // there: the worlds behind the gate, if that is where we are
  const glimpse = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).translate(0, 0, -TUNNEL), new THREE.ShaderMaterial({ uniforms: { uPic: { value: null }, uRes: { value: new THREE.Vector2() } }, side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D uPic; uniform vec2 uRes; void main() { vec3 c = texture2D(uPic, gl_FragCoord.xy / uRes).rgb; gl_FragColor = vec4(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), 1.0); }' }))
  let world = null, shine = null, guest = null, ready = false, stage = 0   // guest: we, already standing there while the film runs; stage: how many steps of load() are done, of STAGES
  /** What must not hold up the way in for longer than this. */
  const within = (what, ms) => Promise.race([what, new Promise(r => setTimeout(r, ms))])
  /** The files of the block world, in two bites, or the picture stands still while all of it starts. */
  const code = async () => { await import('../game/bodies.js'); await new Promise(requestAnimationFrame); return import('../game/place.js') }
  async function load(withSound) {
    const place = await code(); stage = 1
    place.knock()
    const w = place.createWorld(renderer.capabilities.getMaxAnisotropy(), SCALE, matchMedia('(pointer: coarse)').matches)
    w.group.rotation.y = Math.atan2(-AHEAD.x, -AHEAD.z)
    w.group.position.fromArray(DOOR).multiplyScalar(-SCALE).applyQuaternion(w.group.quaternion).add(MOUTH)
    w.group.updateMatrixWorld()
    w.group.visible = false
    const { updateMatrixWorld } = w.group; w.group.updateMatrixWorld = function (force) { if (this.visible) updateMatrixWorld.call(this, force) }   // nobody sees it while the film runs: hundreds of pieces need not be placed anew in every frame
    scene.add(w.group)
    shine = place.createShine(w, renderer); composer.insertPass(shine.pass, 2)
    world = w
    await w.ready; stage = 2
    const old = new Set(w.group.children), [stand, sight] = post(camera.aspect), way = new THREE.Vector3(...stand).sub(own.fromArray(sight))
    guest = place.createPlayer(w, canvas, camera, { eye: new THREE.Vector3(...stand), yaw: Math.atan2(way.x, way.z), pitch: -Math.atan2(way.y, Math.hypot(way.x, way.z)) })
    guest.renderer = renderer
    // the journey sees the island through this
    const look = (pose, dt, screen) => { player.watch = pose; composer.renderToScreen = screen; film(LAND, before, dt); composer.renderToScreen = true; player.watch = null; return composer.readBuffer.texture }, mine = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), fov: 70 }
    guest.island = { view: (pose, dt) => look(pose, dt, false), show: (pose, dt) => { look(pose, dt, true) }, home(at) { mine.fov = Math.min(130, drone(LAND)[6] * guest.zoom); return guest.own(mine, at) }, fall: (at, ship) => guest.fall(at, ship), back: stop => guest.comeBack(stop), me: yes => { guest.shown = yes }, group: w.group, light: w.light, burst: p => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 + (i % 5) * 0.4; w.burst(p.x + Math.sin(a) * r, p.y + 0.15, p.z + Math.cos(a) * r, w.get(Math.floor(p.x), Math.floor(p.y - 0.5), Math.floor(p.z)), 2) } } }
    w.fresh.push(...w.group.children.filter(o => !old.has(o)))
    await within(guest.live, 20000); stage = 3   // we fly into the world as it is now, not as it was made, and to where we are in it. Until then the film waits in the tunnel
    aim(0); sounds = withSound
    await within(w.around(goal.outer), 10000); stage = 4   // only now the land is drawn, with all that was changed there
    if (guest.trip) {   // we are not on the island at all: the tunnel ends in the world we are in
      there = await within(guest.gate.made(), 15000)
      if (there) { there.resume(guest.trip); glimpse.material.uniforms.uPic.value = there.beyond; tunnel.add(glimpse) } else guest.resume(null)
    }
    stage = 5; await within(shine.warm(own.copy(goal.outer), camera), 10000); stage = 6
    for (let n = 0; n < 200 && w.fresh.some(strange); n++) await new Promise(requestAnimationFrame)   // whoever skips the film must not be the first to see any of it
    ready = true
    guest.code().catch(() => {})   // only the file: it is made once we have settled in
    if (withSound) place.loadSounds()   // last: the way in must not wait for them
  }

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })), dark = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.55, 0.85)
  const first = new SmoothPass(scene, camera); composer.addPass(first)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  const measure = () => {
    if (first.sharp.samples !== inner.edges) { first.sharp.samples = inner.edges; first.sharp.dispose() }
    bloom.enabled = !!inner.glow
    composer.setPixelRatio(renderer.getPixelRatio() * inner.by)
    composer.setSize(innerWidth, innerHeight)
  }
  const pace = createPace(measure)
  const resize = () => {
    const w = innerWidth, h = innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, S.fine ? inner.most : 1))
    renderer.setSize(w, h, false)
    measure()
    camera.aspect = w / h
    const keys = shots(groups, w / h)
    drone = fly(t => sample(t, keys), LAND)
  }
  addEventListener('resize', resize)
  /** A word for the whole picture. It turns the single switches of the options as well; whoever wants can still turn each of them after it. */
  watch(key => {
    if (key && key !== 'quality') return
    if (key) { const to = LEVELS[S.quality]; set('tried', false); set('shaders', to ? !!to[1] : !matchMedia('(pointer: coarse)').matches); set('view', to ? to[7] : 0); set('fine', true) }
    pace.choose(); resize()
  })

  const at = new THREE.Vector3(), dir = new THREE.Vector3(), axis = new THREE.Vector3()
  const seen = new THREE.Vector3(), back = new THREE.Quaternion(), own = new THREE.Vector3(), body = new THREE.Vector3(), last = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
  let before = 0, gone = false, player = null
  // ---- the film ends in our own head, wherever the world has us: under the open sky it comes down right there, into a house or a cave it flies on by the door
  const goal = { key: '', outer: new THREE.Vector3(), eye: new THREE.Vector3(), yaw: 0, pitch: 0, side: 0, way: null, long: 0 }   // outer: where the flight comes down; side: from where it comes, as the way it looks in the end; way: the points from there to our eye; null: there is no way
  const now = { outer: new THREE.Vector3(), side: 0 }   // what the island is laid out for just now
  let walked = 0, quick = 1, flown = false, calm = false   // calm: the island lies as it should
  const usual = () => { const [stand, sight] = post(camera.aspect), x = sight[0] - stand[0], y = sight[1] - stand[1], z = sight[2] - stand[2]; return { stand, yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) } }
  /** Lays the island out so that the film, which always flies the same way, comes down where we are. It is asked in every frame: should the world move us meanwhile, the film still ends there. dt: 0: at once. */
  function aim(dt) {
    const { stand, yaw, pitch } = usual(), spot = guest.spot, key = JSON.stringify([spot, stand]), g = world.group
    if (key !== goal.key) {
      goal.key = key; walked = 0
      if (spot) goal.eye.fromArray(spot.at).y += EYES_UP - SPAWN[1]; else goal.eye.fromArray(stand)
      goal.yaw = spot?.look?.[0] ?? yaw; goal.pitch = spot?.look?.[1] ?? pitch
      goal.way = wayIn(world.get, goal.eye.toArray())?.map(p => new THREE.Vector3(...p)) ?? null
      if (goal.way) goal.outer.copy(goal.way[0]); else { goal.outer.copy(goal.eye); while (goal.outer.y < 64 && !world.get(...goal.outer.toArray().map(Math.floor))) goal.outer.y++; while (goal.outer.y < 64 && !wayIn(world.get, goal.outer.toArray())) goal.outer.y++; goal.outer.y += 2 }
      goal.long = goal.way ? goal.way.reduce((n, p, i) => i ? n + p.distanceTo(goal.way[i - 1]) : 0, 0) : 0
      const to = goal.way?.[1], want = to && Math.hypot(to.x - goal.outer.x, to.z - goal.outer.z) > 0.6 ? Math.atan2(goal.outer.x - to.x, goal.outer.z - to.z) : goal.yaw
      const line = []; for (let t = DURATION + 0.3; t < LAND - 0.3; t += 0.06) line.push(new THREE.Vector3(...drone(t)))
      goal.side = course(world.get, want, side => { lay(goal.outer, side, stand, yaw); return line.map(p => g.worldToLocal(seen.copy(p)).toArray()) })
    }
    const by = Math.atan2(Math.sin(goal.side - now.side), Math.cos(goal.side - now.side)), k = !dt || now.outer.distanceTo(goal.outer) + Math.abs(by) < 0.01 ? 1 : 1 - Math.exp(-5 * dt)
    now.outer.lerp(goal.outer, k); now.side += by * k
    lay(now.outer, now.side, stand, yaw)
    return k === 1
  }
  function lay(outer, side, stand, yaw) {
    const g = world.group, base = Math.atan2(-AHEAD.x, -AHEAD.z)
    g.quaternion.setFromAxisAngle(UP, base); g.position.fromArray(DOOR).multiplyScalar(-SCALE).applyQuaternion(g.quaternion).add(MOUTH)
    axis.fromArray(stand).multiplyScalar(SCALE).applyQuaternion(g.quaternion).add(g.position)   // where the film ends by itself
    g.quaternion.setFromAxisAngle(UP, base + yaw - side); g.position.copy(axis).sub(seen.copy(outer).multiplyScalar(SCALE).applyQuaternion(g.quaternion)); g.updateWorldMatrix(false, false)
  }
  /** Seconds the last stretch takes, from where the flight came down to our own eye. */
  const stretch = () => goal.way ? goal.long && Math.max(0.9, Math.min(4.5, goal.long / 7)) : 1.8
  /** The last moments: the camera leaves the flight for our own eye, exactly. */
  function settle(t, dt) {
    const near = smooth(t, 33.5, LAND), all = stretch()
    last.copy(world.group.quaternion).multiply(back.setFromEuler(new THREE.Euler(goal.pitch, goal.yaw, 0, 'YXZ')))
    if (t <= LAND) { camera.position.lerp(own.copy(all ? now.outer : goal.eye).applyMatrix4(world.group.matrixWorld), near); if (!all) camera.quaternion.slerp(last, near); at.copy(camera.position) }
    if (t < LAND || !all) return
    walked = Math.min(all, walked + dt * quick); const k = walked / all, e = k * k * (3 - 2 * k)
    if (goal.way) {   // in by the door
      const on = far => { for (let i = 1; i < goal.way.length; i++) { const a = goal.way[i - 1], b = goal.way[i], l = a.distanceTo(b); if (far <= l || i === goal.way.length - 1) return new THREE.Vector3().lerpVectors(a, b, l ? Math.min(1, far / l) : 1); far -= l } }
      const here = on(e * goal.long), ahead = on(Math.min(goal.long, e * goal.long + 1.6)); camera.position.copy(here).applyMatrix4(world.group.matrixWorld)
      if (ahead.distanceTo(here) > 0.3) { back.copy(camera.quaternion); camera.up.set(0, 1, 0); camera.lookAt(ahead.applyMatrix4(world.group.matrixWorld)); camera.quaternion.slerp(back, 1 - smooth(k, 0, 0.3)) }
      camera.quaternion.slerp(last, smooth(k, 0.55, 1))
    } else {   // walled in: dark while it goes through the rock
      canvas.style.opacity = k < 1 ? Math.abs(1 - 2 * k) : ''
      if (k >= 0.5) { camera.position.copy(goal.eye).applyMatrix4(world.group.matrixWorld); camera.quaternion.copy(last) }
    }
    at.copy(camera.position)
  }
  const strange = m => known.get(m.material ?? m) !== 2   // the card has no shader for it yet
  const known = new WeakMap()   // materials of the block world: 1: their shader is being built, 2: done
  /** t: seconds into the film (0 while waiting at the gate); clock: free-running seconds. */
  function render(t, clock) {
    if (lost) return
    const began = performance.now(); try { picture(t, clock) } finally { busy = performance.now() - began }
  }
  let busy = 0   // ms our own work on the last picture took
  function picture(t, clock) {
    if (t && pace.tick((clock - before) * 1000, busy)) player?.say('Shaders are off, so that it runs smoothly. Video Settings has the switch')
    if (player?.away?.render) { const dt = Math.max(0, clock - before); before = clock; player.away.render(dt); return }   // on the way through the gate
    film(t, clock, Math.min(0.1, Math.max(0, clock - before)))
    before = clock
  }
  function film(t, clock, dt) {
    const s = drone(t)
    const fov = s[6]   // the player's own is put on it below
    at.fromArray(s, 0)
    dir.fromArray(s, 3)
    const landed = smooth(t, DURATION, LAND)
    if (player) {
      player.update(dt)
      at.copy(player.eye).applyMatrix4(world.group.matrixWorld)
    }
    const near = player ? -99 : axis.copy(at).sub(EYE).dot(EYE_N), dive = Math.max(0, (t - DIVE) / (DURATION - DIVE))   // near: distance left to the pupil; once it is us, the film's tunnel and its dark are behind us wherever we go
    // tall screens: widen so the same width of the subject stays in frame
    const lens = Math.min(130, player?.watch?.fov ?? fov * (player?.zoom ?? 1))
    if (player) player.lens = lens
    camera.fov = camera.aspect < 1 ? 2 * radToDeg(Math.atan(Math.tan(degToRad(lens / 2)) * Math.min(1.75 - 0.45 * landed, 1 / camera.aspect))) : lens
    camera.position.copy(at)
    camera.up.set(0, 1, 0)
    if (player) camera.quaternion.multiplyQuaternions(world.group.quaternion, player.turn)
    else {
      camera.lookAt(axis.copy(at).add(dir)); camera.rotateZ(s[7])
      const [yaw, pitch] = lean(dt), k = 1 - smooth(t, DIVE - 1.5, DIVE - 0.2)   // a phone that is turned: we look round what is before us. The way into the eye stays straight
      if (k && (yaw || pitch)) {
        const far = Math.min(...groups.map(g => g.centre.distanceTo(at)), 1.2); axis.copy(at).addScaledVector(dir, far)
        camera.rotateY(yaw * k); camera.rotateX(pitch * k)
        camera.position.copy(axis).add(own.set(0, 0, far).applyQuaternion(camera.quaternion)); at.copy(camera.position)
      }
    }
    if (guest && ready && !player) { if (t > DURATION && t < LAND) flown = true; const still = aim(t > DURATION - 0.3 ? dt : 0); if (t > DURATION) { guest.seen = true; settle(t, dt) } calm = still }
    camera.near = t > DIVE ? clamp(-near * 0.04, 0.0004, SCALE * 0.05) : 0.003
    if (player?.watch?.near) camera.near = player.watch.near * SCALE   // through an opening: nothing that stands before it
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    const inside = dive > 0 && near < 0.0005
    uniforms.uTime.value = clock
    uniforms.uFilm.value = t
    uniforms.uAssemble.value = t / BUILT
    uniforms.uBurst.value = pulse(t, beat(21.9), beat(23.5), beat(24), beat(26.6))
    uniforms.uDive.value = dive && Math.max(near, 1e-4)
    uniforms.uFocus.value = Math.min(...groups.map(g => g.centre.distanceTo(at) * 1.05), 1.2)
    uniforms.uBlur.value = smooth(t, 7.2, 8) * (1 - uniforms.uBurst.value) * 3 * (1 - smooth(t, 25.6, 26.6))
    uniforms.uHush.value = Math.max(...groups.map(g => pulse(t, g.from - 0.7, g.from, g.to + 0.5, g.to + 1.1)))
    uniforms.uTint.value = smooth(t, 0.1, 1.8)
    if (!inside && !gone) uniforms.uTouch.value = touch.update(camera, dt)
    if (there && !player && t > DIVE) {
      if (-near >= TUNNEL - 0.004 || t >= LAND) { close(); player.resume(there); there = null; return player.away.render(0) }   // out of the tunnel: from here on it is that world's picture
      renderer.getDrawingBufferSize(glimpse.material.uniforms.uRes.value).multiplyScalar(inner.by).floor(); there.glimpse(Math.min(dt, 0.05), LAND - t)
    }
    if (world) world.group.visible = inside && !there
    if (inside && world) world.fresh.length = 0
    else if (world?.fresh.length) {   // one piece a frame, out of sight: all at once would cost a beat at the pupil
      const first = Math.max(0, world.fresh.findIndex(strange)), m = world.fresh[first], was = [m.visible, m.frustumCulled], kind = m.material ?? m, built = known.get(kind)   // a group has none of its own
      renderer.setRenderTarget(dark)
      if (!built) { known.set(kind, 1); renderer.compileAsync(m, camera).then(() => known.set(kind, 2)) }   // the card builds its shader by itself; asking for it at once would make us wait
      if (built === 2) {
        m.visible = true; m.frustumCulled = false
        renderer.render(m, camera);
        [m.visible, m.frustumCulled] = was
        world.fresh.splice(first, 1)
      }
      renderer.setRenderTarget(null)
    }
    if (guest && !player) guest.wait(dt, inside && world.group.worldToLocal(seen.copy(at)))
    if (inside && world && !player && !there) {   // we stand there already, until the camera is in our head
      const { bodies } = world, inHead = world.group.worldToLocal(seen.copy(at)).distanceTo(goal.eye) < 0.75
      bodies.begin()
      if (!inHead) bodies.figure(guest?.model || 'me', body.copy(goal.eye).setY(goal.eye.y - EYES_UP + SPAWN[1]), world.light(...goal.eye.toArray().map(Math.floor)), { ...guest?.gear, yaw: goal.yaw, head: [0, -goal.pitch], age: clock })
      guest?.draw(dt)
      bodies.end()
    }
    if (inside && world && !there) world.update(clock, dt, world.group.worldToLocal(seen.copy(at)), smooth(-near, 0.02, 0.45), innerHeight * renderer.getPixelRatio() * inner.by)
    const out = smooth(near === -99 ? 1 : -near, 0.2, TUNNEL), glow = S.shaders && !!world
    bloom.strength = 0.38 * (1 - out) + (glow ? 0.15 * out : 0); bloom.threshold = 0.85 + (glow ? 0.2 * out : 0); if (gone) bloom.enabled = glow && !!inner.glow   // plain daylight needs none
    if (shine) { if (inside && !there) shine.update(world.group.worldToLocal(seen.copy(at)), camera); else shine.pass.enabled = false }
    words.visible = !inside
    mask.visible = !inside && t > BUILT && uniforms.uBurst.value < 0.01
    irisMat.uniforms.uOpacity.value = smooth(t, 6.2, 7.2) * (1 - smooth(uniforms.uBurst.value, 0, 0.1))
    eyes.forEach((g, i) => { g.visible = !inside && irisMat.uniforms.uOpacity.value > 0 && axis.copy(at).sub(g.position).dot(EYES[i].n) > 0 })
    tunnel.visible = dive > 0 && -near < TUNNEL + 0.1
    tunnelMat.uniforms.uOpacity.value = 1 - smooth(near, 0.01, 0.16)
    tunnelMat.uniforms.uFar.value = 0.1 + 0.7 * smooth(-near, 0, 0.6)
    if (player && !player.away) player.gate.update(dt, renderer)
    if (player?.away?.render && !player.watch) return player.away.render(0)   // just gone through: this moment is already the other world's
    player?.portrait(renderer)
    composer.render()
  }

  /** The film is over: it is us now. */
  function close(withSound = sounds) {
    gone = true; pace.land()
    delete world.group.updateMatrixWorld; world.group.updateMatrixWorld(true)
    for (const o of [scene, world.group]) { o.updateMatrix(); o.matrixAutoUpdate = false }   // from here on the island lies still: else the place of every piece of land is worked out again in every frame
    atlas.dispose(); atlas.image.close?.()
    const turn = back.copy(world.group.quaternion).invert().multiply(there ? last.copy(world.group.quaternion).multiply(back.setFromEuler(new THREE.Euler(goal.pitch, goal.yaw, 0, 'YXZ'))) : camera.quaternion), look = new THREE.Euler().setFromQuaternion(turn, 'YXZ')
    player = guest
    player.arrive({ eye: there ? goal.eye.clone() : world.group.worldToLocal(camera.position.clone()), yaw: look.y, pitch: look.x }, withSound)
    touch.dispose()
    for (const o of [words, mask, tunnel, ...eyes]) { scene.remove(o); o.traverse(m => { m.geometry?.dispose(); m.material?.dispose() }) }
  }

  // what the film shows later is drawn once now, behind the glass, or each piece would cost a beat when it comes
  let lost = false   // the card has dropped everything: a driver that starts anew, a phone short of memory
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!lost) { lost = true; player?.game.link.save(); broken?.() } })
  renderer.setRenderTarget(dark)
  await renderer.compileAsync(scene, camera)
  renderer.setRenderTarget(dark); renderer.render(scene, camera); renderer.setRenderTarget(null)
  render(0, 0)
  return {
    render,
    /** Fetches the block world. Call it once the film runs; ready turns true when there is land to stand on. */
    load, code, get ready() { return ready }, get stage() { return stage },
    /** Whoever wants to play does not wait for the landing. */
    hurry() { quick = 6 },
    /** The film is over for good: free the body, hand over the controls. */
    leave(withSound) {
      if (gone) return
      if (flown && !(calm && walked >= stretch())) return   // not in our own head yet
      walked = stretch(); aim(0); render(LAND, before)   // whoever skipped the film has not been here yet
      if (gone) return   // that picture was already the one of another world: we are there
      close(withSound)
    },
  }
}
