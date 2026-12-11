/**
 * GLSL for the backdrop.
 *
 * Both materials output premultiplied colour over a transparent canvas, which
 * the page's white background shows through — so the washes tint the page
 * instead of painting a coloured rectangle over it.
 */

/** Ashima Arts / Stefan Gustavson simplex noise (MIT). */
const SIMPLEX_3D = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/* ─────────────────────────────── Aurora wash ────────────────────────────── */

export const auroraVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const auroraFragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uScroll;
uniform float uAspect;
uniform vec2 uPointer;
uniform float uIntensity;
varying vec2 vUv;

${SIMPLEX_3D}

const vec3 BRAND = vec3(0.898, 0.106, 0.137);
const vec3 DEEP = vec3(0.710, 0.071, 0.106);
const vec3 SOFT = vec3(1.0, 0.769, 0.0);

float wash(vec2 p, vec2 centre, float radius) {
  float d = length(p - centre) / radius;
  return exp(-d * d * 2.2);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  float t = uTime * 0.05;

  // Domain warp — the washes breathe and bend instead of sliding as discs.
  vec2 warp = vec2(
    snoise(vec3(p * 1.1, t)),
    snoise(vec3(p * 1.1 + 17.0, t))
  );
  p += warp * 0.09;

  // Three washes, each drifting on its own cycle and travelling with scroll —
  // the same composition as the original CSS backdrop, now alive.
  vec2 c1 = vec2(0.02 * uAspect + sin(t * 2.1) * 0.08, 0.86 - uScroll * 0.7 + cos(t * 1.7) * 0.05);
  vec2 c2 = vec2(1.02 * uAspect + cos(t * 1.6) * 0.07, 0.34 + uScroll * 0.55 + sin(t * 2.4) * 0.05);
  vec2 c3 = vec2(0.46 * uAspect + sin(t * 1.3) * 0.12, -0.12 + uScroll * 0.35);
  vec2 pointer = vec2(uPointer.x * uAspect, uPointer.y);

  float a1 = wash(p, c1, 0.78) * 0.09;
  float a2 = wash(p, c2, 0.66) * 0.07;
  float a3 = wash(p, c3, 0.6) * 0.11;
  float a4 = wash(p, pointer, 0.32) * 0.04;

  vec3 colour = BRAND * a1 + DEEP * a2 + SOFT * a3 + BRAND * a4;
  float alpha = (a1 + a2 + a3 + a4) * uIntensity;
  colour *= uIntensity;

  // Dither so the soft gradients never band.
  float grain = (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(colour + grain, alpha);
}
`;

/* ──────────────────────────────── Particles ─────────────────────────────── */

export const particleVertex = /* glsl */ `
attribute vec3 aTo;
attribute vec4 aRandom;

uniform float uTime;
uniform float uMix;
uniform float uScatter;
uniform float uPixelRatio;
uniform float uSize;
uniform vec3 uPointer;

varying float vAlpha;
varying float vTint;

${SIMPLEX_3D}

void main() {
  // Staggered morph: each particle leaves at its own moment.
  float m = clamp((uMix - aRandom.x * 0.35) / 0.65, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 pos = mix(position, aTo, m);

  // Continuous flow through a noise field.
  float t = uTime * 0.12;
  vec3 flow = vec3(
    snoise(pos * 0.42 + vec3(t, 0.0, 0.0)),
    snoise(pos * 0.42 + vec3(0.0, t, 11.0)),
    snoise(pos * 0.42 + vec3(23.0, 0.0, t))
  );
  pos += flow * (0.05 + uScatter * 0.9);

  // Scrolling away from the hero disperses the formation outward.
  vec3 dir = normalize(pos + (aRandom.xyz - 0.5) * 0.6 + vec3(0.0001));
  pos += dir * uScatter * (1.2 + aRandom.y * 3.8);

  // The pointer pushes particles aside.
  vec3 away = pos - uPointer;
  float d = length(away);
  pos += normalize(away + vec3(0.0001)) * (1.0 - smoothstep(0.0, 1.3, d)) * 0.55;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float size = uSize * (0.45 + aRandom.z * 1.1);
  gl_PointSize = size * uPixelRatio * (7.0 / -mv.z);

  vAlpha = (0.38 + aRandom.w * 0.62) * (1.0 - uScatter * 0.5);
  vTint = aRandom.z;
}
`;

export const particleFragment = /* glsl */ `
precision highp float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying float vAlpha;
varying float vTint;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float disc = 1.0 - smoothstep(0.12, 0.5, d);
  if (disc < 0.01) discard;
  vec3 colour = mix(uColorA, uColorB, vTint);
  float alpha = disc * vAlpha * uOpacity;
  gl_FragColor = vec4(colour * alpha, alpha);
}
`;
