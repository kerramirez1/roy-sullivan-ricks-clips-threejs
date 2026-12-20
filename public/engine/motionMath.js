// Deterministic animation math utilities (zero linear character easing, zero unseeded Math.random)
// Strictly implements animation-skills timing curves: smootherstep, anticipation, overshoot/settle,
// volume-preserving squash & stretch, and two-wave incommensurate moving holds.

export const FPS = 30;

export function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

// Smooth S-curve with 25-40% ease in/out (Cartoon Shorts Kit standard)
export function smootherstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function easeOutCubic(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t) {
  const x = clamp(t, 0, 1);
  return x * x * x;
}

export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutPower4(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 4);
}

// Controlled overshoot (default 10%) with damped spring settle
export function easeOvershootSettle(t, overshoot = 0.10) {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  if (x < 0.58) {
    const p = smootherstep(x / 0.58);
    return p * (1 + overshoot);
  }
  const s = (x - 0.58) / 0.42;
  const damp = Math.exp(-s * 4.2) * Math.cos(s * Math.PI * 1.5);
  return 1 + overshoot * damp;
}

/**
 * Full 4-phase action beat evaluator (in frames at 30fps):
 *   Phase 1: Anticipation (moves opposite by -amp, holds briefly)
 *   Phase 2: Fast action (snaps from -amp to 1 + overshoot)
 *   Phase 3: Hit-stop hold (optional 3-4f freeze on peak impact)
 *   Phase 4: Damped settle back to 1.0
 */
export function evaluateActionBeat(frame, {
  startFrame,
  anticipationFrames = 6,
  actionFrames = 5,
  hitStopFrames = 0,
  settleFrames = 10,
  anticipationAmp = 0.18,
  overshootAmp = 0.10,
}) {
  const f = frame - startFrame;
  if (f <= 0) return 0;

  if (f < anticipationFrames) {
    const p = smootherstep(f / anticipationFrames);
    return -anticipationAmp * p;
  }

  const fAct = f - anticipationFrames;
  if (fAct < actionFrames) {
    const p = easeOutCubic(fAct / actionFrames);
    return lerp(-anticipationAmp, 1 + overshootAmp, p);
  }

  const fStop = fAct - actionFrames;
  if (fStop < hitStopFrames) {
    return 1 + overshootAmp;
  }

  const fSettle = fStop - hitStopFrames;
  if (fSettle < settleFrames) {
    const p = fSettle / settleFrames;
    const damp = Math.exp(-p * 3.8) * Math.cos(p * Math.PI * 1.25);
    return 1 + overshootAmp * damp;
  }

  return 1.0;
}

/**
 * Volume-preserving squash & stretch (sx * sy === 1.0).
 * Pivot stays at character feet/contact point.
 */
export function volumeSquashStretch(impactAmount) {
  const a = clamp(impactAmount, -0.25, 0.25);
  const sy = 1 - a;
  const sx = 1 / sy;
  return { sx, sy };
}

/**
 * Continuous living moving-hold generator (prevents any frozen frames >= 5f).
 * Uses two incommensurate sine waves + per-character phase seed so crowds never synchronize.
 */
export function evaluateMovingHold(t, phaseSeed = 0) {
  // Breathing 1-2% over ~2.7s + secondary 4.3s incommensurate wave
  const breath = Math.sin(t * 2.31 + phaseSeed * 1.7) * 0.012 + Math.sin(t * 1.47 + phaseSeed * 3.1) * 0.006;
  // Subtle head drift 1-3 degrees
  const headDriftRad = (Math.sin(t * 1.13 + phaseSeed * 2.3) * 1.8 + Math.cos(t * 0.71 + phaseSeed * 4.1) * 1.1) * (Math.PI / 180);
  // Subtle shoulder/arm micro-sway
  const armSway = Math.sin(t * 1.85 + phaseSeed * 5.2) * 0.045 + Math.cos(t * 0.93 + phaseSeed * 1.3) * 0.025;
  // Unsynchronized blink every 2.4 - 4.8 seconds (duration ~6 frames = 0.20s)
  const blinkPeriod = 2.6 + seededRand(phaseSeed + 7) * 2.1;
  const blinkPhase = ((t + seededRand(phaseSeed + 19) * blinkPeriod) % blinkPeriod);
  let blinkClosed = 0;
  if (blinkPhase < 0.20) {
    blinkClosed = Math.sin((blinkPhase / 0.20) * Math.PI);
  }
  // Eye dart every 1.4-2.8s (1-3 frames quick shift)
  const dartIdx = Math.floor((t + phaseSeed * 0.37) / 1.9);
  const dartTarget = (seededRand(dartIdx * 17 + phaseSeed * 31) - 0.5) * 0.45;
  const dartFrac = clamp(((t + phaseSeed * 0.37) % 1.9) / 0.09, 0, 1);
  const prevDart = (seededRand((dartIdx - 1) * 17 + phaseSeed * 31) - 0.5) * 0.45;
  const eyeDartX = lerp(prevDart, dartTarget, smootherstep(dartFrac));

  return {
    breath,
    headDriftRad,
    armSway,
    blinkClosed,
    eyeDartX,
  };
}

/**
 * Evaluate a multi-keyframe scalar or object track with zero linear interpolation.
 * Keys: [{ frame, value, ease? }]
 */
export function sampleKeyframes(frame, keys, defaultVal = 0) {
  if (!keys || keys.length === 0) return defaultVal;
  if (frame <= keys[0].frame) return keys[0].value;
  if (frame >= keys[keys.length - 1].frame) return keys[keys.length - 1].value;

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(1, b.frame - a.frame);
      const raw = (frame - a.frame) / span;
      let p;
      if (b.ease === 'snap') p = easeOutCubic(raw);
      else if (b.ease === 'overshoot') p = easeOvershootSettle(raw, b.overshoot ?? 0.11);
      else if (b.ease === 'in') p = easeInCubic(raw);
      else if (b.ease === 'out') p = easeOutCubic(raw);
      else p = smootherstep(raw); // Never linear!
      return lerp(a.value, b.value, p);
    }
  }
  return defaultVal;
}
