// Synthesizes a synchronized 60s stereo 44.1kHz WAV SFX track (fallback procedural foley).
// Tip: For best Motion-Critic audio realism, replace individual hits with CC0 Freesound/Wikimedia files.

import fs from 'node:fs';
import path from 'node:path';
import { FPS, TOTAL_DURATION, LIGHTNING_STRIKES } from '../public/timeline.js';

const SAMPLE_RATE = 44100;
const NUM_SAMPLES = Math.ceil(TOTAL_DURATION * SAMPLE_RATE);
const left = new Float32Array(NUM_SAMPLES);
const right = new Float32Array(NUM_SAMPLES);

let seed = 2026;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
}

// 1. Subtle storm rain bed + calm night breeze for Act 8 (54.4s - 60.0s)
let lpL = 0, lpR = 0;
for (let i = 0; i < NUM_SAMPLES; i++) {
  const t = i / SAMPLE_RATE;
  const cutoff = t > 54.4 ? 0.025 : 0.13;
  lpL += (rand() - lpL) * cutoff;
  lpR += (rand() - lpR) * cutoff;

  let gain = 0.095;
  if (t >= 30.8 && t <= 39.6) gain = 0.035;
  if (t >= 47.0 && t <= 49.8) gain = 0.035;
  if (t >= 54.4) gain = 0.05;

  const env = Math.min(1, t / 0.4) * Math.min(1, (TOTAL_DURATION - t) / 1.0);
  left[i] = lpL * gain * env;
  right[i] = lpR * gain * env;
}

// 2. Seven frame-exact lightning snaps + rolling thunder rumbles
for (const st of LIGHTNING_STRIKES) {
  const startIdx = Math.floor((st.frame / FPS) * SAMPLE_RATE);
  const boomLen = Math.floor(2.1 * SAMPLE_RATE);
  let rL = 0, rR = 0;
  for (let j = 0; j < boomLen; j++) {
    const idx = startIdx + j;
    if (idx >= NUM_SAMPLES) break;
    const dt = j / SAMPLE_RATE;
    const crackEnv = dt < 0.16 ? Math.exp(-dt * 28) : 0;
    const crack = (rand() * 0.72 + Math.sin(2 * Math.PI * 240 * dt) * 0.28) * crackEnv * 0.68;
    const rumEnv = Math.exp(-dt * 1.9) * Math.min(1, dt / 0.05);
    rL += (rand() - rL) * 0.025;
    rR += (rand() - rR) * 0.025;
    const sub = Math.sin(2 * Math.PI * (50 - dt * 11) * dt) * Math.exp(-dt * 3.1) * 0.34;
    left[idx] += crack + (rL * 1.35 + sub) * rumEnv;
    right[idx] += crack * 0.92 + (rR * 1.35 + sub) * rumEnv;
  }
}

// 3. Comic wood-branch bonk on bear contact frame (frame 1450 = 48.33s!)
{
  const startIdx = Math.floor((1450 / FPS) * SAMPLE_RATE);
  const len = Math.floor(0.28 * SAMPLE_RATE);
  for (let j = 0; j < len; j++) {
    const idx = startIdx + j;
    if (idx >= NUM_SAMPLES) break;
    const dt = j / SAMPLE_RATE;
    const freq = 350 * Math.exp(-dt * 10) + 115;
    const sig = Math.sin(2 * Math.PI * freq * dt) * Math.exp(-dt * 15) * 0.52;
    left[idx] += sig;
    right[idx] += sig;
  }
}

const outDir = path.resolve('output');
fs.mkdirSync(outDir, { recursive: true });
const wavPath = path.join(outDir, 'sfx.wav');

const dataSize = NUM_SAMPLES * 4;
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataSize, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataSize, 40);

let offset = 44;
for (let i = 0; i < NUM_SAMPLES; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), offset);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), offset + 2);
  offset += 4;
}

fs.writeFileSync(wavPath, buf);
console.log(`Generated 60s synchronized SFX track: ${wavPath} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
