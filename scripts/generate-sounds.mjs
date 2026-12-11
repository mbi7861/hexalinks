#!/usr/bin/env node
/**
 * Synthesises the site's UI sounds into public/sounds/*.wav.
 *
 * Every sound is generated from maths — no samples, no licensing questions —
 * and kept deliberately soft: short sine tones with fast attacks for hover and
 * click, filtered noise for the page-transition whoosh, and a seamless pad for
 * the optional ambient loop (every partial completes a whole number of cycles
 * across the loop, so it repeats without a click).
 *
 *   npm run sounds:generate
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "public", "sounds");
const TAU = Math.PI * 2;

function encodeWav(samples, sampleRate) {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * bytesPerSample, 28);
  buffer.writeUInt16LE(bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * bytesPerSample);
  }
  return buffer;
}

/** Render `seconds` of audio from a per-sample function f(t, i). */
function render(seconds, sampleRate, f) {
  const length = Math.round(seconds * sampleRate);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) out[i] = f(i / sampleRate, i, length);
  return out;
}

/** Attack/decay envelope: linear attack, exponential decay. */
const envelope = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));

/** Tiny fade at both ends so no sound starts or stops with a click. */
function declick(samples, sampleRate, ms = 4) {
  const n = Math.round((ms / 1000) * sampleRate);
  for (let i = 0; i < n && i < samples.length; i += 1) {
    const g = i / n;
    samples[i] *= g;
    samples[samples.length - 1 - i] *= g;
  }
  return samples;
}

// Deterministic noise so regenerating produces identical files.
let seed = 1337;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

const SR = 44100;

const sounds = {
  /** A barely-there glassy tick. */
  hover: () =>
    declick(
      render(0.06, SR, (t) => {
        const f = 2300 - t * 5000;
        return Math.sin(TAU * f * t) * envelope(t, 0.002, 0.012) * 0.16;
      }),
      SR
    ),

  /** Two-partial soft click with a little body. */
  click: () =>
    declick(
      render(0.12, SR, (t) => {
        const e = envelope(t, 0.0015, 0.028);
        return (Math.sin(TAU * 880 * t) * 0.6 + Math.sin(TAU * 1320 * t) * 0.3 + Math.sin(TAU * 220 * t) * 0.25) * e * 0.34;
      }),
      SR
    ),

  /** Band-passed noise sweeping up then settling — the page transition. */
  whoosh: () => {
    const duration = 0.9;
    let low = 0;
    let band = 0;
    return declick(
      render(duration, SR, (t) => {
        const p = t / duration;
        // Cutoff rises to a peak around 40% then falls away.
        const cutoff = 260 + Math.sin(Math.PI * Math.min(1, p * 1.25)) * 2600;
        const fq = 2 * Math.sin((Math.PI * cutoff) / SR);
        const input = noise();
        const high = input - low - 0.55 * band;
        band += fq * high;
        low += fq * band;
        const amp = Math.sin(Math.PI * Math.pow(p, 0.7)) ** 2;
        return band * amp * 0.5;
      }),
      SR,
      20
    );
  },

  /** Rising two-note chime: sound on. */
  on: () => chime([659.25, 987.77]),

  /** Falling two-note chime: sound off. */
  off: () => chime([987.77, 659.25]),
};

function chime(notes) {
  const step = 0.085;
  return declick(
    render(0.5, SR, (t) =>
      notes.reduce((sum, freq, n) => {
        const local = t - n * step;
        if (local < 0) return sum;
        const e = envelope(local, 0.004, 0.11);
        return sum + (Math.sin(TAU * freq * local) + Math.sin(TAU * freq * 2 * local) * 0.18) * e * 0.2;
      }, 0)
    ),
    SR
  );
}

/** Seamless 8-second pad at a low sample rate — it is all low frequencies. */
function ambient() {
  const sampleRate = 22050;
  const loop = 8;
  // Each frequency is k / loop Hz, so every partial wraps exactly at the loop point.
  const partials = [
    { f: 880 / loop, a: 0.32 }, // 110 Hz  A2
    { f: 1320 / loop, a: 0.2 }, // 165 Hz  ≈ E3
    { f: 1761 / loop, a: 0.13 }, // 220.1 Hz, a hair sharp — slow beating against A3
    { f: 1760 / loop, a: 0.13 },
    { f: 2640 / loop, a: 0.06 }, // 330 Hz
  ];
  return render(loop, sampleRate, (t) => {
    // Breathing swell: two cycles per loop.
    const swell = 0.75 + 0.25 * Math.sin((TAU * 2 * t) / loop);
    const tone = partials.reduce((sum, p) => sum + Math.sin(TAU * p.f * t) * p.a, 0);
    return tone * swell * 0.16;
  });
}

await mkdir(OUT_DIR, { recursive: true });
for (const [name, build] of Object.entries(sounds)) {
  const file = path.join(OUT_DIR, `${name}.wav`);
  await writeFile(file, encodeWav(build(), SR));
  console.log(`wrote ${path.relative(process.cwd(), file)}`);
}
const ambientFile = path.join(OUT_DIR, "ambient.wav");
await writeFile(ambientFile, encodeWav(ambient(), 22050));
console.log(`wrote ${path.relative(process.cwd(), ambientFile)}`);
