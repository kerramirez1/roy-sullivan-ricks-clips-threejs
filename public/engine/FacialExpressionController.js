// Continuous Blendable Facial Expression Controller
// Implements Cartoon Shorts Kit face system:
// - Continuous blendable parameter dictionaries (no jerky instant swaps except 2-3f snaps)
// - Pupils lead head turns
// - Heavy wedge eyebrows act strongly
// - Flushed red face gag, sweat drops, steam puffs, burned-off eyebrows gag
// - Subtle reaction mouths (no fake full lip-sync for external narrator)

import { lerp, smootherstep } from './motionMath.js';

export const FACE_PRESETS = {
  deadpan: {
    eyeOpen: 1.0, eyeWide: 0.0, eyeArc: 0.0,
    browAngle: 0.0, browLift: 0.0,
    mouthOpen: 0.0, mouthSmile: 0.0, mouthWide: 0.36, mouthAsym: 0.05, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
  focused: {
    eyeOpen: 0.85, eyeWide: 0.0, eyeArc: 0.0,
    browAngle: 0.25, browLift: -0.25,
    mouthOpen: 0.0, mouthSmile: -0.05, mouthWide: 0.30, mouthAsym: 0.12, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
  smug: {
    eyeOpen: 0.65, eyeWide: 0.0, eyeArc: 0.25,
    browAngle: -0.15, browLift: 0.2,
    mouthOpen: 0.0, mouthSmile: 0.65, mouthWide: 0.44, mouthAsym: 0.28, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
  skeptical: {
    eyeOpen: 0.78, eyeWide: 0.0, eyeArc: 0.0,
    browAngle: 0.32, browLift: 0.15,
    mouthOpen: 0.0, mouthSmile: -0.35, mouthWide: 0.38, mouthAsym: -0.25, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
  shocked: {
    eyeOpen: 1.0, eyeWide: 1.0, eyeArc: 0.0,
    browAngle: -0.45, browLift: 0.95,
    mouthOpen: 0.92, mouthSmile: -0.2, mouthWide: 0.56, mouthAsym: 0.0, mouthTeeth: 0.0,
    flushRed: 0.15, sweat: 0.8, steam: 0.0,
  },
  panic: {
    eyeOpen: 1.0, eyeWide: 1.0, eyeArc: 0.0,
    browAngle: -0.55, browLift: 1.0,
    mouthOpen: 1.0, mouthSmile: -0.4, mouthWide: 0.66, mouthAsym: 0.1, mouthTeeth: 0.35,
    flushRed: 0.45, sweat: 1.0, steam: 0.0,
  },
  grimace: {
    eyeOpen: 0.85, eyeWide: 0.2, eyeArc: 0.0,
    browAngle: 0.65, browLift: -0.35,
    mouthOpen: 0.58, mouthSmile: -0.2, mouthWide: 0.62, mouthAsym: 0.0, mouthTeeth: 1.0,
    flushRed: 0.55, sweat: 0.5, steam: 0.35,
  },
  furious: {
    eyeOpen: 0.9, eyeWide: 0.3, eyeArc: 0.0,
    browAngle: 0.85, browLift: -0.45,
    mouthOpen: 0.75, mouthSmile: -0.5, mouthWide: 0.66, mouthAsym: 0.08, mouthTeeth: 1.0,
    flushRed: 0.85, sweat: 0.2, steam: 1.0,
  },
  proud: {
    eyeOpen: 0.9, eyeWide: 0.0, eyeArc: 1.0,
    browAngle: -0.2, browLift: 0.35,
    mouthOpen: 0.18, mouthSmile: 0.88, mouthWide: 0.52, mouthAsym: 0.06, mouthTeeth: 0.2,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
  exhausted: {
    eyeOpen: 0.48, eyeWide: 0.0, eyeArc: 0.0,
    browAngle: -0.35, browLift: 0.15,
    mouthOpen: 0.22, mouthSmile: -0.45, mouthWide: 0.34, mouthAsym: -0.1, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.6, steam: 0.0,
  },
  sad: {
    eyeOpen: 0.72, eyeWide: 0.0, eyeArc: 0.0,
    browAngle: -0.52, browLift: 0.22,
    mouthOpen: 0.0, mouthSmile: -0.68, mouthWide: 0.36, mouthAsym: 0.0, mouthTeeth: 0.0,
    flushRed: 0.0, sweat: 0.0, steam: 0.0,
  },
};

export function blendFaceParams(fromName, toName, progress = 1.0) {
  const a = FACE_PRESETS[fromName] || FACE_PRESETS.deadpan;
  const b = FACE_PRESETS[toName] || FACE_PRESETS.deadpan;
  const p = smootherstep(progress);
  const out = {};
  for (const k of Object.keys(FACE_PRESETS.deadpan)) {
    out[k] = lerp(a[k], b[k], p);
  }
  return out;
}

export function drawExpressionFace(ctx, params, {
  t = 0,
  blinkClosed = 0,
  lookX = 0,
  lookY = 0,
  noBrows = false,
  mustache = null, // 'handlebar' | 'walrus' | null
  glasses = null,  // 'round' | 'cat-eye' | 'sunglasses' | null
  ink = '#1b1622',
  headR = 104,
  isXray = false,
}) {
  if (isXray) {
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(-28, -10, 19, 0, Math.PI * 2);
    ctx.arc(28, -10, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.strokeRect(-26, 28, 52, 22);
    for (let x = -13; x <= 13; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, 50);
      ctx.stroke();
    }
    return;
  }

  // Optional flushed red face gag (RicksClips Otis/angry gag)
  if (params.flushRed > 0.05) {
    const grad = ctx.createRadialGradient(0, 8, 12, 0, 8, headR * 0.96);
    grad.addColorStop(0, `rgba(239, 68, 68, ${params.flushRed * 0.35})`);
    grad.addColorStop(1, `rgba(220, 38, 38, ${params.flushRed * 0.58})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 0.95, headR * 1.01, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeY = -8;
  const eyeSep = 29;
  const pxShift = lookX * 9;
  const pyShift = lookY * 6;

  // --- EYES ---
  const effectiveOpen = Math.max(0.05, params.eyeOpen * (1 - blinkClosed * 0.95));
  if (params.eyeArc > 0.55 && blinkClosed < 0.5) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    [-eyeSep, eyeSep].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(ex + pxShift * 0.4, eyeY + 4, 15, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    });
  } else if (effectiveOpen < 0.22) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    [-eyeSep, eyeSep].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 13, eyeY);
      ctx.lineTo(ex + 13, eyeY);
      ctx.stroke();
    });
  } else if (params.eyeWide > 0.35) {
    const r = lerp(12, 23, params.eyeWide);
    [-eyeSep, eyeSep].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, r, r * effectiveOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + pxShift, eyeY + pyShift, lerp(8, 5.5, params.eyeWide), 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = ink;
    [-eyeSep, eyeSep].forEach((ex) => {
      ctx.beginPath();
      ctx.ellipse(ex + pxShift, eyeY + pyShift, 9.5, 11.5 * effectiveOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Subtle nose tick mark (RicksClips reference detail)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pxShift * 0.5, 10);
  ctx.quadraticCurveTo(pxShift * 0.5 + 6, 15, pxShift * 0.5 + 1, 19);
  ctx.stroke();

  // --- HEAVY WEDGE EYEBROWS ---
  if (!noBrows) {
    const browY = -34 - params.browLift * 14;
    const tilt = params.browAngle * 14;
    ctx.fillStyle = ink;
    // Left wedge brow
    ctx.beginPath();
    ctx.moveTo(-50, browY - tilt * 0.85 - 5);
    ctx.lineTo(-10, browY + tilt * 0.85 - 7);
    ctx.lineTo(-10, browY + tilt * 0.85 + 4);
    ctx.lineTo(-48, browY - tilt * 0.85 + 3);
    ctx.closePath();
    ctx.fill();
    // Right wedge brow
    ctx.beginPath();
    ctx.moveTo(50, browY - tilt * 0.85 - 5);
    ctx.lineTo(10, browY + tilt * 0.85 - 7);
    ctx.lineTo(10, browY + tilt * 0.85 + 4);
    ctx.lineTo(48, browY - tilt * 0.85 + 3);
    ctx.closePath();
    ctx.fill();
  } else {
    // Singed dotted smoke marks where eyebrows used to be (Strike #2!)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(-42, -33);
    ctx.lineTo(-14, -33);
    ctx.moveTo(14, -33);
    ctx.lineTo(42, -33);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // --- GLASSES (Cast diversity accessory) ---
  if (glasses === 'round') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-eyeSep, eyeY, 21, 0, Math.PI * 2);
    ctx.moveTo(-eyeSep + 21, eyeY);
    ctx.lineTo(eyeSep - 21, eyeY);
    ctx.moveTo(eyeSep + 21, eyeY);
    ctx.arc(eyeSep, eyeY, 21, 0, Math.PI * 2);
    ctx.stroke();
  } else if (glasses === 'cat-eye') {
    ctx.strokeStyle = '#be123c';
    ctx.lineWidth = 5.5;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(s * 10, eyeY);
      ctx.quadraticCurveTo(s * 30, eyeY - 18, s * 52, eyeY - 14);
      ctx.quadraticCurveTo(s * 44, eyeY + 14, s * 16, eyeY + 12);
      ctx.closePath();
      ctx.stroke();
    });
  } else if (glasses === 'sunglasses') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    [-eyeSep, eyeSep].forEach((ex) => {
      ctx.beginPath();
      ctx.roundRect(ex - 23, eyeY - 15, 46, 28, 9);
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(-8, eyeY - 4);
    ctx.lineTo(8, eyeY - 4);
    ctx.stroke();
  }

  // --- MOUTH (Up to ~68% face width) ---
  const mY = 40;
  const halfW = headR * 0.66 * params.mouthWide;
  const asym = params.mouthAsym * 10;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (params.mouthTeeth > 0.55) {
    // Classic RicksClips strain/anger tooth-grid mouth
    const h = lerp(18, 28, params.mouthOpen);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-halfW, mY - h * 0.5, halfW * 2, h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-halfW, mY);
    ctx.lineTo(halfW, mY);
    for (let x = -halfW * 0.5; x <= halfW * 0.5 + 1; x += halfW * 0.5) {
      ctx.moveTo(x, mY - h * 0.5);
      ctx.lineTo(x, mY + h * 0.5);
    }
    ctx.stroke();
  } else if (params.mouthOpen > 0.25) {
    const h = lerp(12, 34, params.mouthOpen);
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(asym * 0.3, mY + 2, halfW * 0.78, h * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle tongue highlight on wide scream
    if (params.mouthOpen > 0.7) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(asym * 0.3, mY + h * 0.35, halfW * 0.42, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const curve = params.mouthSmile * 22;
    ctx.beginPath();
    ctx.moveTo(-halfW, mY - curve * 0.25 + asym * 0.4);
    ctx.quadraticCurveTo(asym * 0.4, mY + curve, halfW, mY - curve * 0.25 - asym * 0.4);
    ctx.stroke();
  }

  // --- MUSTACHE ---
  if (mustache === 'handlebar') {
    ctx.fillStyle = '#52525b';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(-24, 14, -46, 30);
    ctx.quadraticCurveTo(-26, 36, 0, 29);
    ctx.quadraticCurveTo(26, 36, 46, 30);
    ctx.quadraticCurveTo(24, 14, 0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // --- SWEAT DROP ---
  if (params.sweat > 0.35) {
    const dropY = -36 + ((t * 42) % 30);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(headR * 0.72, dropY - 14);
    ctx.quadraticCurveTo(headR * 0.72 + 13, dropY + 5, headR * 0.72, dropY + 13);
    ctx.quadraticCurveTo(headR * 0.72 - 13, dropY + 5, headR * 0.72, dropY - 14);
    ctx.fill();
    ctx.stroke();
  }

  // --- STEAM PUFFS FROM EARS ---
  if (params.steam > 0.45) {
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 2; k++) {
        const sp = (t * 2.2 + k * 0.5) % 1;
        const sx = side * (headR + 12 + sp * 34);
        const sy = -10 - sp * 28;
        ctx.fillStyle = `rgba(241, 245, 249, ${(1 - sp) * 0.85 * params.steam})`;
        ctx.strokeStyle = `rgba(27, 22, 34, ${(1 - sp) * 0.6})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + sp * 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });
  }
}
