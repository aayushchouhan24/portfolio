// The stuff the gate and the slide behind it are made of: dark violet space with threads of light that the stream draws long.
export const PLASMA = /* glsl */ `
  float phash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float pnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(phash(i), phash(i + vec3(1, 0, 0)), f.x), mix(phash(i + vec3(0, 1, 0)), phash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(phash(i + vec3(0, 0, 1)), phash(i + vec3(1, 0, 1)), f.x), mix(phash(i + vec3(0, 1, 1)), phash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float ridge(vec3 p) { return 1.0 - abs(2.0 * pnoise(p) - 1.0); }
  // p.xy: round the stream, p.z: along it. Light, as it leaves the wall
  vec3 plasma(vec3 p, float fine) {
    float bend = pnoise(p * vec3(1.3, 1.3, 1.1) + 3.0) - 0.5; p.xy += bend * 0.45; p.z += bend * 0.9;
    float cloud = smoothstep(0.34, 0.8, pnoise(p * vec3(1.9, 1.9, 1.5) + 11.0)), a = ridge(p * vec3(4.0, 4.0, 1.6) + 5.0), b = ridge(p * vec3(10.0, 10.0, 2.6) + 9.0), c = fine > 0.0 ? ridge(p * vec3(25.0, 25.0, 5.0) + 1.0) : 0.5;
    float clump = 0.5 + 0.95 * pnoise(p * vec3(7.0, 7.0, 15.0) + 2.0);
    float glow = clump * (pow(a, 5.0) * 0.75 + pow(b, 6.0) * (0.25 + 0.8 * a) * 0.8 + fine * pow(c, 7.0) * (0.2 + b) * 0.6) * (0.16 + 1.35 * cloud);
    vec3 col = mix(vec3(0.008, 0.001, 0.04), vec3(0.055, 0.007, 0.25), cloud * 0.8 + a * a * 0.2);
    return col + vec3(0.3, 0.035, 1.05) * glow * 0.75 + vec3(1.1, 0.32, 1.1) * pow(glow, 2.6) * 0.62;
  }`
