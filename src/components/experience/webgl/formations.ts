/**
 * Particle formations for the site backdrop. Each route has one; the particles
 * morph between them on navigation.
 *
 * All generators are deterministic (seeded) so a formation looks the same on
 * every visit, and every one returns exactly `count` points.
 */

export type Formation = "dust" | "sphere" | "wave" | "helix" | "ring";

/** Which formation each brand route shows. Anything else falls back to dust. */
export const ROUTE_FORMATIONS: Record<string, Formation> = {
  "/": "dust",
  "/services": "sphere",
  "/projects": "wave",
  "/about": "helix",
  "/contact": "ring",
  "/privacy": "sphere",
  "/cookies": "sphere",
  "/terms": "sphere",
};

export function formationForPath(pathname: string): Formation {
  if (pathname.startsWith("/portfolio/")) return "wave";
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return "helix";
  return ROUTE_FORMATIONS[pathname] ?? "dust";
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Generator = (count: number, random: () => number) => Float32Array;

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

const generators: Record<Formation, Generator> = {
  /** Loose field filling the view — the ambient state. */
  dust: (count, random) => {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      out[i * 3] = (random() - 0.5) * 13;
      out[i * 3 + 1] = (random() - 0.5) * 8.5;
      out[i * 3 + 2] = -3.5 + random() * 5;
    }
    return out;
  },

  /** Fibonacci sphere with a slightly thick shell. */
  sphere: (count, random) => {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = GOLDEN * i;
      const r = 1.95 + (random() - 0.5) * 0.12;
      out[i * 3] = Math.cos(theta) * radius * r;
      out[i * 3 + 1] = y * r;
      out[i * 3 + 2] = Math.sin(theta) * radius * r;
    }
    return out;
  },

  /** Undulating surface, tilted toward the camera. */
  wave: (count, random) => {
    const out = new Float32Array(count * 3);
    const cols = Math.ceil(Math.sqrt(count * 1.6));
    const rows = Math.ceil(count / cols);
    const tilt = -0.95;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    for (let i = 0; i < count; i += 1) {
      const u = (i % cols) / (cols - 1);
      const v = Math.floor(i / cols) / Math.max(rows - 1, 1);
      const x = (u - 0.5) * 6.4 + (random() - 0.5) * 0.02;
      const z = (v - 0.5) * 4.6;
      const y = Math.sin(x * 1.25) * 0.32 + Math.cos(z * 1.6 + x * 0.4) * 0.26;
      out[i * 3] = x;
      out[i * 3 + 1] = y * cos - z * sin;
      out[i * 3 + 2] = y * sin + z * cos;
    }
    return out;
  },

  /** Double helix with rungs. */
  helix: (count, random) => {
    const out = new Float32Array(count * 3);
    const strands = Math.floor(count * 0.72);
    const turns = 3.2;
    const height = 5.2;
    for (let i = 0; i < count; i += 1) {
      if (i < strands) {
        const t = (i % (strands / 2)) / (strands / 2);
        const phase = i < strands / 2 ? 0 : Math.PI;
        const angle = t * Math.PI * 2 * turns + phase;
        const jitter = (random() - 0.5) * 0.08;
        out[i * 3] = Math.cos(angle) * (1.1 + jitter);
        out[i * 3 + 1] = (t - 0.5) * height;
        out[i * 3 + 2] = Math.sin(angle) * (1.1 + jitter);
      } else {
        // Rungs: points spread along the chord between the two strands.
        const t = Math.floor(random() * 26) / 25;
        const angle = t * Math.PI * 2 * turns;
        const along = random() * 2 - 1;
        out[i * 3] = Math.cos(angle) * 1.1 * along;
        out[i * 3 + 1] = (t - 0.5) * height;
        out[i * 3 + 2] = Math.sin(angle) * 1.1 * along;
      }
    }
    return out;
  },

  /** Torus — an open ring. */
  ring: (count, random) => {
    const out = new Float32Array(count * 3);
    const major = 1.85;
    for (let i = 0; i < count; i += 1) {
      const u = random() * Math.PI * 2;
      const v = random() * Math.PI * 2;
      const minor = 0.3 + random() * 0.08;
      const x = (major + minor * Math.cos(v)) * Math.cos(u);
      const y = (major + minor * Math.cos(v)) * Math.sin(u);
      const z = minor * Math.sin(v);
      // Tilt so it reads as a ring, not a line.
      out[i * 3] = x;
      out[i * 3 + 1] = y * 0.42 - z * 0.9;
      out[i * 3 + 2] = y * 0.9 + z * 0.42;
    }
    return out;
  },
};

const cache = new Map<string, Float32Array>();

export function buildFormation(name: Formation, count: number): Float32Array {
  const key = `${name}:${count}`;
  let positions = cache.get(key);
  if (!positions) {
    positions = generators[name](count, rng(name.length * 7919 + count));
    cache.set(key, positions);
  }
  return positions;
}
