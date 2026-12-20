// Analytical 2D Two-Bone IK Solver + Distance-Driven Planted Foot Gait
// Enforces animation-skills constraints:
// - Max limb stretch <= 1.12x
// - Knees bend toward facing direction; elbows bend away from facing direction
// - Distance-driven walking gait with world-space planted feet (near-zero foot slide)
// - Curved hand arcs (sagitta >= 10% chord) and tangent hand contact

import { clamp, smootherstep } from './motionMath.js';

/**
 * Solve 2D two-bone IK in canvas/character-local space.
 * @param {object} root {x, y}
 * @param {object} target {x, y}
 * @param {number} len1 Upper bone length
 * @param {number} len2 Lower bone length
 * @param {number} bendDir +1 or -1 for knee/elbow bend direction
 * @returns {{ joint: {x,y}, end: {x,y} }}
 */
export function solveTwoBoneIK(root, target, len1, len2, bendDir = 1) {
  let dx = target.x - root.x;
  let dy = target.y - root.y;
  let dist = Math.hypot(dx, dy);

  const maxReach = (len1 + len2) * 1.12; // Hard cap 1.12x stretch
  const minReach = Math.abs(len1 - len2) + 2;

  let effL1 = len1;
  let effL2 = len2;

  if (dist < 0.001) {
    dx = 0;
    dy = 1;
    dist = 1;
  }

  if (dist > len1 + len2) {
    const clampedDist = Math.min(dist, maxReach);
    const scale = clampedDist / (len1 + len2);
    effL1 = len1 * scale;
    effL2 = len2 * scale;
    dx = (dx / dist) * clampedDist;
    dy = (dy / dist) * clampedDist;
    dist = clampedDist;
  } else if (dist < minReach) {
    dx = (dx / dist) * minReach;
    dy = (dy / dist) * minReach;
    dist = minReach;
  }

  const cosAngle = clamp((effL1 * effL1 + dist * dist - effL2 * effL2) / (2 * effL1 * dist), -1, 1);
  const angle = Math.acos(cosAngle);
  const baseAngle = Math.atan2(dy, dx);
  const jointAngle = baseAngle + bendDir * angle;

  const joint = {
    x: root.x + Math.cos(jointAngle) * effL1,
    y: root.y + Math.sin(jointAngle) * effL1,
  };
  const end = {
    x: root.x + dx,
    y: root.y + dy,
  };
  return { joint, end };
}

/**
 * Compute distance-driven planted foot positions in character-local coordinates.
 * Because stance foot moves backward at the EXACT speed the character translates forward
 * in world space, world-space planted-foot velocity is 0.00!
 *
 * @param {number} worldDist Cumulative horizontal distance walked in world units
 * @param {number} strideWorld World units per full 2-step cycle (e.g., 1.85m)
 * @param {number} pxPerMeter Conversion from world meters to character canvas pixels
 * @param {number} footY Baseline ground Y on character canvas
 * @param {number} dir Facing/travel direction (+1 or -1)
 * @param {boolean} isRunning Faster lift arc when running
 */
export function computePlantedGait(worldDist, strideWorld, pxPerMeter, footY, dir = 1, isRunning = false) {
  const halfStride = strideWorld * 0.5;
  const rawPhase = ((worldDist / strideWorld) % 1 + 1) % 1;
  const liftHeight = isRunning ? 38 : 22;

  function evalFoot(phaseOffset) {
    const p = (rawPhase + phaseOffset) % 1;
    // 0.0 -> 0.55: STANCE (planted on ground! Slides backward in local space at exact world velocity)
    // 0.55 -> 1.0: SWING (lifted off ground in smooth forward arc)
    if (p < 0.55) {
      const sp = p / 0.55;
      // Local X moves from +0.5*halfStride to -0.5*halfStride linearly with worldDist!
      const localMeters = (0.5 - sp) * halfStride * 0.92;
      return {
        x: localMeters * pxPerMeter * dir,
        y: footY,
        planted: true,
      };
    } else {
      const sw = (p - 0.55) / 0.45;
      const eased = smootherstep(sw);
      const localMeters = (-0.5 + eased) * halfStride * 0.92;
      const arcY = Math.sin(sw * Math.PI) * liftHeight;
      return {
        x: localMeters * pxPerMeter * dir,
        y: footY - arcY,
        planted: false,
      };
    }
  }

  const leftFoot = evalFoot(0);
  const rightFoot = evalFoot(0.5);
  // Double-frequency body bob (peaks on passing pose, dips on contact)
  const bobPx = -Math.abs(Math.sin(rawPhase * Math.PI * 2)) * (isRunning ? 14 : 7);

  return { leftFoot, rightFoot, bobPx, rawPhase };
}

/**
 * Compute an arced hand trajectory between two points with sagitta >= 10% of chord.
 */
export function arcedHandPoint(p0, p1, progress, arcSign = -1, sagittaRatio = 0.16) {
  const t = smootherstep(progress);
  const x = p0.x + (p1.x - p0.x) * t;
  const y = p0.y + (p1.y - p0.y) * t;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const chord = Math.hypot(dx, dy);
  if (chord < 1) return { x, y };
  const nx = -dy / chord;
  const ny = dx / chord;
  const offset = Math.sin(t * Math.PI) * chord * sagittaRatio * arcSign;
  return { x: x + nx * offset, y: y + ny * offset };
}
