/**
 * GLSL for the footer: a flowmap simulation (the pointer smears velocity into
 * a decaying buffer) and the footer surface itself — a liquid background plus
 * the "Hexalinks" wordmark rendered as flowing liquid metal.
 */

/** Ashima Arts / Stefan Gustavson 2D simplex noise (MIT). */
const SIMPLEX_2D = /* glsl */ `
vec3 permute2(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute2(permute2(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`;

export const quadVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/* ─────────────────────────────── Flowmap ─────────────────────────────── */

export const flowFragment = /* glsl */ `
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uMouse;
uniform vec2 uVelocity;
uniform float uFalloff;
uniform float uDissipation;
uniform float uAspect;
varying vec2 vUv;

void main() {
  vec4 color = texture2D(uPrev, vUv) * uDissipation;
  vec2 cursor = vUv - uMouse;
  cursor.x *= uAspect;
  float strength = 1.0 - pow(1.0 - min(1.0, length(uVelocity)), 3.0);
  vec3 stamp = vec3(uVelocity, strength);
  float falloff = 1.0 - smoothstep(0.0, uFalloff, length(cursor));
  color.rgb = mix(color.rgb, stamp, vec3(falloff * step(0.0001, strength)));
  gl_FragColor = vec4(color.rgb, 1.0);
}
`;

/* ───────────────────────────── Footer surface ───────────────────────────── */

/**
 * Liquid surface. Two palettes, chosen at compile time:
 *  - default:      the brand-red footer with warm chrome lettering
 *  - LIGHT_THEME:  pale paper with soft red currents and warm-chrome lettering
 *                  (the admin panel — keeps text on top perfectly readable)
 */
export const liquidFragment = /* glsl */ `
precision highp float;
uniform sampler2D uText;
uniform sampler2D uFlow;
uniform vec2 uRes;
uniform vec4 uTextRect;
uniform vec2 uPointer;
uniform float uTime;
uniform float uReveal;
uniform float uHover;
/** Where the letters' base sits in the padded text box (0 top – 1 bottom). */
uniform float uMirror;
varying vec2 vUv;

${SIMPLEX_2D}

// The brand gradient used by .nx-gradient-text ("move" in the home hero):
// #B5121B → #EE3B1F (40%) → #E51B23.
const vec3 DEEP = vec3(0.710, 0.071, 0.106);
const vec3 MID = vec3(0.933, 0.231, 0.122);
const vec3 BRAND = vec3(0.898, 0.106, 0.137);
const vec3 SOFT = vec3(1.0, 0.769, 0.0);
const vec3 PEARL = vec3(1.0, 0.97, 0.92);
const vec3 PAPER = vec3(0.969, 0.969, 0.961);
const vec3 PAPER_TINT = vec3(0.984, 0.937, 0.910);
/** Darkens the background only — the wordmark keeps its own colours. Keep in sync with Footer.tsx. */
const float BACKGROUND_SHADE = 0.88;

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amplitude * snoise(p);
    p = p * 2.02 + 13.7;
    amplitude *= 0.5;
  }
  return value;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float textAlpha(vec2 local) {
  return texture2D(uText, vec2(local.x, 1.0 - local.y)).a;
}

/** Brand gradient at position g (0–1). Must match the SVG lip in Footer.tsx. */
vec3 brandGradient(float g) {
  return g < 0.4 ? mix(DEEP, MID, g / 0.4) : mix(MID, BRAND, (g - 0.4) / 0.6);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;

  vec3 flow = texture2D(uFlow, vUv).rgb;
  vec2 drag = flow.rg * flow.b;

  // ───── Liquid background, inside the brand gradient ─────
  // A ~100° sweep like the CSS gradient: mostly left → right, a touch of top → bottom.
  float sweep = clamp(vUv.x * 0.9 + (1.0 - vUv.y) * 0.1, 0.0, 1.0);
  vec3 base = brandGradient(sweep);

  float t = uTime * 0.05;
  vec2 p = vec2(vUv.x * aspect, vUv.y) * 1.3 + drag * 0.08;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  float f = fbm(p + 2.2 * q + vec2(1.7, 9.2) + t * 0.6);

  float ribbon = pow(1.0 - abs(sin((f * 2.0 + q.x) * 3.14159)), 16.0);
  vec2 toPointer = (px - uPointer) / uRes.y;

#ifdef LIGHT_THEME
  base = mix(PAPER, PAPER_TINT, sweep);
  vec3 col = base;
  col = mix(col, SOFT, smoothstep(0.0, 0.85, -f) * 0.26);                    // soft gold currents
  col = mix(col, BRAND, smoothstep(0.4, 1.15, f + length(q) * 0.4) * 0.09); // faint brand crests
  col = mix(col, BRAND, ribbon * 0.05);
  col = mix(col, SOFT, exp(-length(toPointer) * 4.5) * 0.3 * uHover);
#else
  vec3 col = base;
  col = mix(col, DEEP * 0.82, smoothstep(0.05, 0.85, -f) * 0.4);       // darker currents
  col = mix(col, SOFT, smoothstep(0.35, 1.1, f + length(q) * 0.4) * 0.24); // light crests
  col += PEARL * ribbon * 0.05;
  col = mix(col, SOFT, exp(-length(toPointer) * 5.0) * 0.28 * uHover);
  col *= BACKGROUND_SHADE;
#endif

  // ───── Liquid wordmark ─────
  vec2 local = (px - uTextRect.xy) / uTextRect.zw;
  // Flow is stored y-up; the text's local space runs top-down.
  vec2 dragPx = vec2(drag.x, -drag.y) * 26.0;
  vec2 tuv = local - dragPx / uTextRect.zw;

  // Idle surface wobble, so the letters are never perfectly still.
  float wobble = snoise(vec2(local.x * 3.2 + uTime * 0.22, local.y * 1.8 - uTime * 0.18));
  tuv += vec2(wobble * 0.003, wobble * 0.02);

  // Reveal: the letters rise out of a moving waterline.
  float settle = 1.0 - uReveal;
  tuv.y -= settle * 0.55;
  tuv.x += sin(local.y * 12.0 + uTime * 2.4) * 0.01 * settle;

  // Soft shadow under the letters gives them depth on the red.
  float shadow = textAlpha(tuv - vec2(-0.004, -0.045)) * 0.5 + textAlpha(tuv - vec2(-0.008, -0.08)) * 0.3;
#ifdef LIGHT_THEME
  col = mix(col, DEEP, shadow * 0.1 * uReveal);
#else
  col = mix(col, DEEP * 0.7, shadow * 0.32 * uReveal);
#endif

  // Refraction split: faint at rest, opening up only while the liquid moves.
  float split = 0.0007 + length(dragPx) / uTextRect.z * 0.28 + settle * 0.006;
  float aR = textAlpha(tuv + vec2(split, 0.0));
  float aG = textAlpha(tuv);
  float aB = textAlpha(tuv - vec2(split, 0.0));

  // Warm chrome: pale-gold to white bands that flow and bend with the drag.
  float surface = snoise(local * vec2(4.0, 2.0) + dragPx * 0.02 + vec2(uTime * 0.12, -uTime * 0.08));
  float band = local.y * 1.35 + surface * 0.42 + length(dragPx) * 0.012 - uTime * 0.045;
  float s = abs(fract(band) * 2.0 - 1.0);
#ifdef LIGHT_THEME
  // Blue chrome: deep → brand → pearl highlight.
  vec3 metal = mix(DEEP, BRAND, smoothstep(0.0, 0.5, s));
  metal = mix(metal, PEARL, smoothstep(0.62, 0.82, s));
  metal = mix(metal, SOFT, smoothstep(0.9, 1.0, s));
#else
  vec3 metal = mix(vec3(1.0, 0.82, 0.55), PEARL, smoothstep(0.1, 0.6, s));
  metal = mix(metal, vec3(1.0), smoothstep(0.72, 0.92, s));
  metal = mix(metal, BRAND, (1.0 - smoothstep(0.0, 0.2, s)) * 0.5);
#endif

  // Moving gloss streak and a lit top edge.
  float streakLine = local.y - 0.34 - surface * 0.12 - sin(local.x * 2.6 + uTime * 0.45) * 0.09;
  float streak = pow(max(0.0, 1.0 - abs(streakLine) * 10.0), 3.0);
  float edge = clamp(aG - textAlpha(tuv + vec2(0.0, 0.012)), 0.0, 1.0);
  vec3 textColour = min(metal + streak * 0.35 + edge * 0.4, vec3(1.0));

  // Fringes stay in the brand family rather than raw red/yellow.
  float body = min(aR, min(aG, aB));
  float fringe = max(aR, max(aG, aB)) - body;
  col = mix(col, textColour, body);
#ifdef LIGHT_THEME
  col = mix(col, mix(BRAND, SOFT, clamp(aB - aR * 0.5, 0.0, 1.0)), clamp(fringe, 0.0, 1.0) * 0.8);
#else
  col = mix(col, mix(PEARL, SOFT, clamp(aB - aR * 0.5, 0.0, 1.0)), clamp(fringe, 0.0, 1.0) * 0.8);
#endif

  // Rippling reflection in the "pool" below the letters.
  float below = local.y - uMirror;
  if (below > 0.0 && below < 0.3 && local.x > -0.05 && local.x < 1.05) {
    vec2 mirror = vec2(tuv.x, 2.0 * uMirror - tuv.y);
    mirror.x += sin(below * 90.0 - uTime * 3.0) * 0.004;
    mirror.y += sin(below * 60.0 - uTime * 2.2) * 0.01;
    float reflection = textAlpha(mirror) * pow(1.0 - below / 0.3, 2.0) * 0.18 * uReveal;
#ifdef LIGHT_THEME
    col = mix(col, BRAND, reflection * 0.7);
#else
    col = mix(col, PEARL, reflection);
#endif
  }

  vec2 centred = (vUv - 0.5) * vec2(aspect * 0.55, 1.0);
#ifdef LIGHT_THEME
  col = mix(col, PAPER_TINT, smoothstep(0.6, 1.4, length(centred)) * 0.35);
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
#else
  // Gentle vignette toward the deep end of the palette.
  col = mix(col, DEEP * 0.85, smoothstep(0.6, 1.4, length(centred)) * 0.3);
  // The very top blends into the plain gradient the SVG lip is filled with.
  col = mix(col, base * BACKGROUND_SHADE, smoothstep(0.92, 1.0, vUv.y));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.025;
#endif
  gl_FragColor = vec4(col, 1.0);
}
`;
