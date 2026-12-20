// Automated Motion-Critic Pre-Flight Linter (run before rendering!)
// Checks P0 timeline continuity, framing count (25-30/60s), shot mix, locked payoffs,
// acting beat minimum durations (>= 4f), and frame-0 first caption word.

import { FPS, TOTAL_FRAMES, TOTAL_DURATION, SHOTS, ACTION_BEATS, CAPTIONS } from '../public/timeline.js';

const errors = [];
const warnings = [];

// 1. P0 Check: Zero shot gaps or overlaps
if (SHOTS[0].startFrame !== 0) {
  errors.push(`P0: Shot 1 starts at frame ${SHOTS[0].startFrame}, expected 0`);
}
for (let i = 0; i < SHOTS.length - 1; i++) {
  if (SHOTS[i].endFrame !== SHOTS[i + 1].startFrame) {
    errors.push(`P0: Timeline gap/overlap between Shot ${SHOTS[i].id} (end ${SHOTS[i].endFrame}) and Shot ${SHOTS[i + 1].id} (start ${SHOTS[i + 1].startFrame})`);
  }
}
const last = SHOTS[SHOTS.length - 1];
if (last.endFrame !== TOTAL_FRAMES) {
  errors.push(`P0: Last shot ends at ${last.endFrame}, expected TOTAL_FRAMES=${TOTAL_FRAMES}`);
}

// 2. Framing count & shot mix (target 25-30 per 60s)
const framingsPer60 = (SHOTS.length / TOTAL_DURATION) * 60;
if (framingsPer60 < 24 || framingsPer60 > 32) {
  warnings.push(`Framing density is ${framingsPer60.toFixed(1)}/60s (target 25-30/60s)`);
}
const mix = {};
for (const s of SHOTS) {
  mix[s.shotType] = (mix[s.shotType] || 0) + 1;
  const durSec = (s.endFrame - s.startFrame) / FPS;
  if (durSec > 6.0) {
    warnings.push(`Shot ${s.id} is ${durSec.toFixed(2)}s (> 6.0s max)`);
  }
  if (!s.locked && (s.endFrame - s.startFrame) - (s.holdFrames || 0) < 15) {
    warnings.push(`Shot ${s.id} camera ease span < 15 frames`);
  }
}

// 3. Acting beats >= 4f (no jerky sub-4f segments)
for (const b of ACTION_BEATS) {
  if (b.anticipationFrames < 4) errors.push(`Beat "${b.verb}" anticipationFrames=${b.anticipationFrames} (< 4f)`);
  if (b.actionFrames < 4) errors.push(`Beat "${b.verb}" actionFrames=${b.actionFrames} (< 4f)`);
  if (b.settleFrames < 5) errors.push(`Beat "${b.verb}" settleFrames=${b.settleFrames} (< 5f)`);
}

// 4. Frame 0 caption check
for (const lang of ['en', 'tl']) {
  const firstCue = CAPTIONS[lang]?.[0];
  if (!firstCue || firstCue.start > 0.05) {
    errors.push(`Caption track "${lang}" missing immediate frame-0 first word!`);
  }
}

console.log('=== MOTION-CRITIC PRE-FLIGHT LINT ===');
console.log(`Duration: ${TOTAL_DURATION.toFixed(2)}s (${TOTAL_FRAMES} frames @ ${FPS}fps)`);
console.log(`Framings: ${SHOTS.length} (${framingsPer60.toFixed(1)} / 60s)`);
console.log('Shot Mix:', Object.entries(mix).map(([k, v]) => `${k}:${v} (${((v / SHOTS.length) * 100).toFixed(0)}%)`).join(' | '));
console.log(`Action Beats mapped: ${ACTION_BEATS.length}`);

if (warnings.length) {
  console.log('\nWarnings:');
  warnings.forEach((w) => console.log('  WARN:', w));
}

if (errors.length) {
  console.error('\nFAIL - Blocking defects found:');
  errors.forEach((e) => console.error('  ERR:', e));
  process.exit(1);
}

console.log('\nPASS - Zero P0 timeline/acting/caption defects detected.');
