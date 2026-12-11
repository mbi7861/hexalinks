import type { OfferingGlyph } from "@/data/offerings";

/**
 * Lottie animations, built in code.
 *
 * Authoring these as data (rather than exported After Effects JSON) keeps them
 * in the brand palette, tiny, and editable in a code review. The helpers below
 * cover the small subset of the Lottie schema the site uses: shape layers with
 * rectangles, ellipses and polylines, strokes/fills, trim paths and keyframed
 * transforms.
 */

type RGBA = [number, number, number, number];
type Easing = { i: { x: number; y: number }; o: { x: number; y: number } };

const hex = (value: string, alpha = 1): RGBA => {
  const n = parseInt(value.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha];
};

export const LOTTIE_COLORS = {
  ink: hex("#242424"),
  inkDim: hex("#5E5E5E"),
  brand: hex("#E51B23"),
  deep: hex("#B5121B"),
};

/** The house curve, cubic-bezier(0.16, 1, 0.3, 1). */
const EXPO: Easing = { o: { x: 0.16, y: 1 }, i: { x: 0.3, y: 1 } };
const SINE: Easing = { o: { x: 0.37, y: 0 }, i: { x: 0.63, y: 1 } };

const fixed = (k: unknown) => ({ a: 0, k });

function keyframes(frames: [time: number, value: number[]][], easing: Easing = SINE) {
  return {
    a: 1,
    k: frames.map(([t, s], index) =>
      index < frames.length - 1 ? { t, s, i: easing.i, o: easing.o } : { t, s }
    ),
  };
}

function groupTransform(overrides: Record<string, unknown> = {}) {
  return {
    ty: "tr",
    p: fixed([0, 0]),
    a: fixed([0, 0]),
    s: fixed([100, 100]),
    r: fixed(0),
    o: fixed(100),
    sk: fixed(0),
    sa: fixed(0),
    ...overrides,
  };
}

const rect = (center: [number, number], size: unknown, radius = 0) => ({
  ty: "rc",
  d: 1,
  p: fixed(center),
  s: size,
  r: fixed(radius),
});

const ellipse = (center: [number, number], diameter: [number, number]) => ({
  ty: "el",
  d: 1,
  p: fixed(center),
  s: fixed(diameter),
});

/** Straight-segment path through the given points. */
const polyline = (points: [number, number][], closed = false) => ({
  ty: "sh",
  ks: fixed({
    i: points.map(() => [0, 0]),
    o: points.map(() => [0, 0]),
    v: points,
    c: closed,
  }),
});

const stroke = (color: RGBA, width: number) => ({
  ty: "st",
  c: fixed(color),
  o: fixed(100),
  w: fixed(width),
  lc: 2,
  lj: 2,
  ml: 4,
});

const fill = (color: RGBA) => ({ ty: "fl", c: fixed(color), o: fixed(100), r: 1 });

const trim = (end: unknown) => ({ ty: "tm", s: fixed(0), e: end, o: fixed(0), m: 1 });

function group(items: unknown[], transform: Record<string, unknown> = {}) {
  return { ty: "gr", it: [...items, groupTransform(transform)] };
}

function composition({
  width,
  height,
  frames,
  shapes,
}: {
  width: number;
  height: number;
  frames: number;
  shapes: unknown[];
}) {
  return {
    v: "5.7.4",
    fr: 60,
    ip: 0,
    op: frames,
    w: width,
    h: height,
    ddd: 0,
    assets: [],
    layers: [
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: "shapes",
        sr: 1,
        ks: {
          o: fixed(100),
          r: fixed(0),
          p: fixed([0, 0, 0]),
          a: fixed([0, 0, 0]),
          s: fixed([100, 100, 100]),
        },
        ao: 0,
        shapes,
        ip: 0,
        op: frames,
        st: 0,
        bm: 0,
      },
    ],
  };
}

/* ───────────────────────────── Sound toggle ───────────────────────────── */

/**
 * Four equaliser bars. Each bar starts and ends on its resting height, so
 * frame 0 is a still equaliser — what the toggle freezes on while sound is
 * off — and the loop is seamless.
 */
export function soundBarsAnimation(color: RGBA = LOTTIE_COLORS.ink) {
  const frames = 72;
  const heights = [
    [6, 12, 4, 14, 6],
    [11, 5, 15, 7, 11],
    [8, 14, 5, 11, 8],
    [4, 9, 13, 6, 4],
  ];
  const times = [0, 18, 36, 54, frames];

  const shapes = heights.map((sequence, bar) =>
    group(
      [
        rect([0, 0], keyframes(times.map((t, i) => [t, [2.4, sequence[i]]]), SINE), 1.2),
        fill(color),
      ],
      { p: fixed([5.4 + bar * 4.4, 12]) }
    )
  );

  return composition({ width: 24, height: 24, frames, shapes });
}

/* ────────────────────────────── Scroll cue ────────────────────────────── */

/** A mouse outline whose wheel dot drops and fades, on a loop. */
export function scrollCueAnimation(color: RGBA = LOTTIE_COLORS.inkDim) {
  const frames = 96;
  const wheel = group(
    [rect([0, 0], fixed([2.2, 6]), 1.1), fill(LOTTIE_COLORS.brand)],
    {
      p: keyframes([
        [0, [14, 12]],
        [52, [14, 22]],
        [frames, [14, 22]],
      ], EXPO),
      o: keyframes([
        [0, [0]],
        [10, [100]],
        [44, [100]],
        [60, [0]],
        [frames, [0]],
      ]),
    }
  );
  const body = group([rect([14, 20], fixed([20, 32]), 10), stroke(color, 1.4)]);
  return composition({ width: 28, height: 40, frames, shapes: [wheel, body] });
}

/* ─────────────────────────── Service glyph draw ─────────────────────────── */

type Primitive = unknown;

/** The same line drawings as ServiceGlyph, on its 44×44 grid. */
const GLYPH_PRIMITIVES: Record<OfferingGlyph, Primitive[][]> = {
  truck: [
    [rect([16, 20], fixed([24, 16]), 1.5)],
    [polyline([[28, 16], [35, 16], [40, 22], [40, 28], [28, 28]], true)],
    [ellipse([11, 31], [6, 6]), ellipse([33, 31], [6, 6])],
    [polyline([[4, 38], [40, 38]])],
  ],
  route: [
    [ellipse([10, 34], [6, 6])],
    [polyline([[13, 32], [22, 29], [17, 21], [27, 17], [31, 13]])],
    [ellipse([34, 10], [6, 6])],
    [polyline([[6, 40], [14, 40]]), polyline([[30, 40], [38, 40]])],
  ],
  document: [
    [rect([22, 22], fixed([24, 32]), 3)],
    [polyline([[15, 14], [29, 14]]), polyline([[15, 20], [29, 20]])],
    [polyline([[15, 26], [23, 26]])],
    [polyline([[24, 32], [27, 35], [32, 29]])],
  ],
  invoice: [
    [rect([22, 22], fixed([28, 32]), 3)],
    [polyline([[22, 11], [22, 33]])],
    [polyline([[27, 15], [19, 15], [17, 18], [19, 21], [25, 23], [27, 26], [25, 29], [17, 29]])],
  ],
  people: [
    [ellipse([16, 15], [10, 10])],
    [polyline([[6, 35], [8, 28], [16, 24], [24, 28], [26, 35]])],
    [ellipse([31, 17], [8, 8])],
    [polyline([[28, 24], [33, 24], [38, 28], [39, 33]])],
  ],
  shield: [
    [polyline([[22, 5], [36, 10], [36, 22], [22, 39], [8, 22], [8, 10]], true)],
    [polyline([[16, 21], [20, 25], [28, 16]])],
  ],
  calendar: [
    [rect([22, 24], fixed([30, 28]), 3)],
    [polyline([[7, 17], [37, 17]])],
    [polyline([[15, 6], [15, 12]]), polyline([[29, 6], [29, 12]])],
    [polyline([[16, 27], [20, 31], [28, 23]])],
  ],
  headset: [
    [polyline([[9, 24], [9, 18], [13, 11], [22, 8], [31, 11], [35, 18], [35, 24]])],
    [rect([10, 27], fixed([6, 10]), 2), rect([34, 27], fixed([6, 10]), 2)],
    [polyline([[34, 32], [31, 37], [24, 37]])],
  ],
  neural: [
    [ellipse([8, 14], [5, 5])],
    [ellipse([8, 30], [5, 5])],
    [ellipse([22, 22], [5, 5])],
    [ellipse([36, 12], [5, 5])],
    [ellipse([36, 32], [5, 5])],
    [
      polyline([[10.4, 15.2], [19.6, 20.8]]),
      polyline([[10.4, 28.8], [19.6, 23.2]]),
      polyline([[24.4, 20.9], [33.6, 13.1]]),
      polyline([[24.4, 23.1], [33.6, 30.9]]),
    ],
  ],
  browser: [
    [rect([22, 22], fixed([32, 26]), 3)],
    [polyline([[6, 17], [38, 17]])],
    [ellipse([11, 13], [2, 2]), ellipse([15, 13], [2, 2])],
    [polyline([[13, 24], [23, 24]]), polyline([[13, 29], [31, 29]])],
  ],
  device: [
    [rect([22, 22], fixed([18, 34]), 4)],
    [polyline([[19, 10], [25, 10]])],
    [polyline([[18, 22], [26, 22]]), polyline([[18, 27], [23, 27]])],
    [ellipse([22, 34], [2.4, 2.4])],
  ],
  grid: [
    [rect([13, 13], fixed([14, 14]), 2.5)],
    [rect([31, 13], fixed([14, 14]), 7)],
    [rect([13, 31], fixed([14, 14]), 7)],
    [rect([31, 31], fixed([14, 14]), 2.5)],
  ],
  database: [
    [ellipse([22, 10], [26, 9])],
    [polyline([[9, 10], [9, 34]]), polyline([[35, 10], [35, 34]])],
    [ellipse([22, 22], [26, 9])],
    [ellipse([22, 34], [26, 9])],
  ],
  blocks: [
    [polyline([[22, 5], [36, 13], [36, 31], [22, 39], [8, 31], [8, 13]], true)],
    [
      polyline([[22, 5], [22, 21]]),
      polyline([[22, 21], [8, 13]]),
      polyline([[22, 21], [36, 13]]),
      polyline([[22, 21], [22, 39]]),
    ],
  ],
};

/**
 * Each stroke of the glyph draws itself in sequence across the timeline. The
 * site scrubs this with ScrollTrigger rather than playing it, so the drawing
 * follows the scroll position.
 */
export function glyphDrawAnimation(glyph: OfferingGlyph, color: RGBA = LOTTIE_COLORS.brand) {
  const frames = 120;
  const parts = GLYPH_PRIMITIVES[glyph];
  const span = frames / (parts.length + 1.5);

  const shapes = parts.map((primitives, index) => {
    const start = Math.round(index * span);
    const end = Math.round(start + span * 2.2);
    const draw = trim(keyframes([[start, [0]], [Math.min(end, frames), [100]]], EXPO));

    return group([...primitives, draw, stroke(color, 0.9)]);
  });

  return composition({ width: 44, height: 44, frames, shapes });
}
