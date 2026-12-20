// Reusable 2.5D Hybrid Stickman Rig Engine (animation-skills compliant)
// - Proportions: ~3 head diameters tall; slightly taller-than-wide round head with subtle jaw asymmetry
// - Rounded bean body with flat clothing inside one silhouette + redrawn #1b1622 outline
// - True analytical TwoBoneIK limbs with max stretch 1.12x, distance-driven planted feet,
//   tangent black-circle hands, and zero linear easing!
// - Full Cast Diversity: unique combination of build, headScale, hat/hair, palette, pattern,
//   facial hair, glasses, accessory, posture, and unsynchronized blink/breath phaseSeed.

import * as THREE from 'three';
import { evaluateMovingHold, volumeSquashStretch, lerp, clamp } from './motionMath.js';
import { solveTwoBoneIK, computePlantedGait } from './TwoBoneIK.js';
import { blendFaceParams, drawExpressionFace } from './FacialExpressionController.js';

const INK = '#1b1622';

function drawRoundedBean(ctx, w, h) {
  // Narrow rounded bean torso with NO straight horizontal edges
  const hw = w * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.bezierCurveTo(hw * 1.05, -h, hw * 1.12, -h * 0.55, hw * 0.94, -h * 0.14);
  ctx.bezierCurveTo(hw * 0.86, 6, -hw * 0.86, 6, -hw * 0.94, -h * 0.14);
  ctx.bezierCurveTo(-hw * 1.12, -h * 0.55, -hw * 1.05, -h, 0, -h);
  ctx.closePath();
}

function drawInkLimb(ctx, root, joint, end, width = 12, color = INK) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(joint.x, joint.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

function drawHandCircle(ctx, pt, radius = 11, color = INK) {
  // Small rounded black circle hand (tangent contact rule)
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export class StickmanCharacter {
  constructor(profile = {}) {
    this.profile = {
      id: profile.id || 'roy',
      height: profile.height || 2.55,
      headScale: profile.headScale || 1.0,    // 0.92 - 1.08
      bodyWidth: profile.bodyWidth || 1.0,    // 0.92 - 1.08
      shirtColor: profile.shirtColor || '#657a52',
      accentColor: profile.accentColor || '#4a613c',
      pantsColor: profile.pantsColor || '#2d3728',
      pattern: profile.pattern || 'ranger',   // 'ranger' | 'coat' | 'polka' | 'plaid' | 'stripes' | 'poncho'
      hat: profile.hat || 'ranger',           // 'ranger' | 'peaked' | 'straw' | 'cap' | 'none'
      hatColor: profile.hatColor || '#8d7b56',
      hair: profile.hair || 'side-tufts',     // 'side-tufts' | 'bun' | 'bald-tufts' | 'spiky' | 'curly-bob'
      hairColor: profile.hairColor || '#4a3222',
      mustache: profile.mustache || null,
      glasses: profile.glasses || null,
      accessory: profile.accessory || null,   // 'badge' | 'cane' | 'camera' | 'backpack' | 'apron'
      phaseSeed: profile.phaseSeed ?? 1.0,
      isBear: profile.isBear || false,
    };

    this.canvas = document.createElement('canvas');
    this.canvas.width = 640;
    this.canvas.height = 896;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;

    const aspect = this.canvas.width / this.canvas.height;
    const h = this.profile.height;
    const geo = new THREE.PlaneGeometry(h * aspect, h);
    // Anchor at bottom-center (y = 0 is EXACT ground plane)
    geo.translate(0, h * 0.5, 0);

    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = false;

    // Ground contact shadow disc (always grounded at feet!)
    const shadowGeo = new THREE.CircleGeometry(0.58 * this.profile.bodyWidth, 20);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x16132b,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.025;

    this.group = new THREE.Group();
    this.group.add(this.mesh);
    this.group.add(this.contactShadow);

    // Pixels per world meter on canvas (character height = ~770px inside 896px canvas)
    this.pxPerMeter = 740 / h;
  }

  /**
   * Deterministic per-frame character update.
   */
  update(state = {}) {
    if (this.profile.isBear) {
      this._drawBear(state);
    } else {
      this._drawStickman(state);
    }
    this.texture.needsUpdate = true;
  }

  _drawStickman(s) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    const t = s.time || 0;
    const hold = evaluateMovingHold(t, this.profile.phaseSeed);
    const facing = s.facing ?? 1; // +1 right, -1 left
    const viewNarrow = s.threeQuarter ? 0.84 : 1.0; // Side/3-4 narrows body ~16-20%, face stays front!
    const pose = s.pose || 'idle';
    const shocked = s.electrocuted || false;
    const isXray = shocked && Math.floor(t * 24) % 2 === 0;
    const soot = clamp(s.soot || 0, 0, 1);
    const hatOn = s.hatOn ?? (this.profile.hat !== 'none');
    const hairFire = s.hairFire || false;
    const smokeHat = s.smokeHat || false;
    const noBrows = s.noBrows || false;

    const { sx, sy } = volumeSquashStretch((s.squash || 0) + hold.breath * 0.5);
    const jitterX = shocked ? Math.sin(t * 88 + this.profile.phaseSeed) * 8 : 0;
    const jitterY = shocked ? Math.cos(t * 102 + this.profile.phaseSeed) * 5 : 0;

    // Ground line on canvas
    const footY = H - 46;
    const isWalking = pose === 'walk' || pose === 'run' || pose === 'panic';
    const isSitting = pose === 'sit' || pose === 'drive';
    const isCrouch = pose === 'crouch';

    // Distance-driven gait with ZERO foot sliding!
    let leftFoot, rightFoot, bobPx = 0;
    if (isWalking) {
      const gait = computePlantedGait(
        s.walkDist || 0,
        pose === 'run' || pose === 'panic' ? 2.2 : 1.65,
        this.pxPerMeter,
        footY,
        facing,
        pose === 'run' || pose === 'panic'
      );
      leftFoot = gait.leftFoot;
      rightFoot = gait.rightFoot;
      bobPx = gait.bobPx;
    } else if (isSitting) {
      leftFoot = { x: 26 * facing, y: footY - 14 };
      rightFoot = { x: 64 * facing, y: footY - 14 };
    } else if (isCrouch) {
      leftFoot = { x: -42, y: footY };
      rightFoot = { x: 42, y: footY };
    } else {
      // Widely spaced classic Rick's Clips standing stance
      leftFoot = { x: -34, y: footY };
      rightFoot = { x: 34, y: footY };
    }

    // Proportions (~3 head diameters tall -> headR ~102, total ~720px)
    const headR = 100 * this.profile.headScale;
    const torsoH = 186;
    const torsoW = 108 * this.profile.bodyWidth * viewNarrow;

    const crouchDrop = isCrouch ? 58 : isSitting ? 88 : 0;
    const leanX = (s.lean || 0) * 32 * facing + (pose === 'run' || pose === 'panic' ? 18 * facing : 0);
    const hipY = footY - 210 + crouchDrop + bobPx;
    const shoulderY = hipY - torsoH + 14;
    const headY = shoulderY - headR * 1.03;

    ctx.save();
    // Apply volume-preserving squash & stretch pivoted at ground (footY)
    ctx.translate(W * 0.5 + jitterX, footY + jitterY);
    ctx.scale(sx, sy);
    ctx.translate(0, -footY);

    const limbColor = isXray ? '#bae6fd' : INK;
    const legLen1 = 112;
    const legLen2 = 112;
    const kneeDir = facing; // Knees always bend toward facing!

    // --- 1. LEGS via TwoBoneIK (planted feet!) ---
    const hipL = { x: -20 + leanX * 0.3, y: hipY };
    const hipR = { x: 20 + leanX * 0.3, y: hipY };
    const ikL = solveTwoBoneIK(hipL, leftFoot, legLen1, legLen2, kneeDir);
    const ikR = solveTwoBoneIK(hipR, rightFoot, legLen1, legLen2, kneeDir);

    drawInkLimb(ctx, hipL, ikL.joint, ikL.end, 13, limbColor);
    drawInkLimb(ctx, hipR, ikR.joint, ikR.end, 13, limbColor);
    this._drawShoe(ctx, ikL.end, facing, limbColor);
    this._drawShoe(ctx, ikR.end, facing, limbColor);

    // --- 2. ARMS TARGETS (with TwoBoneIK + Tangent Hand Contact) ---
    const shL = { x: -torsoW * 0.44 + leanX, y: shoulderY + 18 };
    const shR = { x: torsoW * 0.44 + leanX, y: shoulderY + 18 };
    const armLen1 = 84;
    const armLen2 = 82;
    const elbowDir = -facing; // Elbows bend away from facing

    const armSwing = isWalking ? Math.sin((s.walkDist || 0) * 3.8) * 52 : hold.armSway * 260;
    const actionP = s.actionProgress ?? 0; // 0..1 evaluated via anticipation/action/overshoot/settle!

    let targetL = { x: shL.x - 28 - armSwing * 0.65, y: shL.y + 126 + Math.abs(armSwing) * 0.15 };
    let targetR = { x: shR.x + 28 + armSwing * 0.65, y: shR.y + 126 + Math.abs(armSwing) * 0.15 };

    if (shocked || pose === 'panic') {
      const flail = Math.sin(t * 22 + this.profile.phaseSeed) * 28;
      targetL = { x: shL.x - 86 + flail, y: shL.y - 78 };
      targetR = { x: shR.x + 86 - flail, y: shR.y - 78 };
    } else if (pose === 'binoculars') {
      targetL = { x: shL.x - 22, y: shL.y + 112 };
      // Right hand lifts binoculars to eyes smoothly with actionProgress
      targetR = {
        x: lerp(shR.x + 36, 46 * facing, clamp(actionP, -0.2, 1.15)),
        y: lerp(shR.y + 100, headY + 14, clamp(actionP, -0.2, 1.15)),
      };
    } else if (pose === 'drive') {
      // Both hands firmly gripping steering wheel
      targetL = { x: 76 * facing, y: shoulderY + 34 };
      targetR = { x: 96 * facing, y: shoulderY + 52 };
    } else if (pose === 'point') {
      targetL = { x: shL.x - 24, y: shL.y + 118 };
      targetR = {
        x: lerp(shR.x + 28, shR.x + 132 * facing, clamp(actionP, -0.2, 1.15)),
        y: lerp(shR.y + 96, shR.y - 12, clamp(actionP, -0.2, 1.15)),
      };
    } else if (pose === 'pour') {
      // Water jug raised high over head pouring water!
      targetL = { x: shL.x - 26, y: shL.y + 115 };
      targetR = {
        x: lerp(shR.x + 56 * facing, 78 * facing, clamp(actionP, -0.2, 1.15)),
        y: lerp(shR.y + 42, headY - headR - 36, clamp(actionP, -0.2, 1.15)),
      };
    } else if (pose === 'fish') {
      // Holding fishing rod forward with gentle cast bob
      const bob = Math.sin(t * 2.8) * 10;
      targetL = { x: 64 * facing, y: shoulderY + 62 + bob };
      targetR = { x: 108 * facing, y: shoulderY + 46 + bob };
    } else if (pose === 'whack') {
      // Big comic wind-up -> fast downward branch whack -> overshoot/settle!
      // actionP goes from 0 -> -0.25 (anticipation back) -> +1.12 (impact!) -> 1.0
      const angle = lerp(-2.25, 0.32, actionP);
      const radius = 132;
      targetR = {
        x: shR.x + Math.cos(angle) * radius * facing,
        y: shR.y + Math.sin(angle) * radius,
      };
      targetL = { x: shL.x - 32 * facing, y: shL.y + 102 };
    } else if (pose === 'gasp') {
      // Hands raised near cheeks (crowd chorus reaction!)
      const p = clamp(actionP, 0, 1.1);
      targetL = { x: lerp(shL.x - 26, -68, p), y: lerp(shL.y + 115, headY + 48, p) };
      targetR = { x: lerp(shR.x + 26, 68, p), y: lerp(shR.y + 115, headY + 48, p) };
    } else if (pose === 'sit') {
      targetL = { x: -24, y: hipY + 12 };
      targetR = { x: 34 * facing, y: hipY + 10 };
    }

    const backArmIsL = facing >= 0;
    const ikArmL = solveTwoBoneIK(shL, targetL, armLen1, armLen2, elbowDir);
    const ikArmR = solveTwoBoneIK(shR, targetR, armLen1, armLen2, elbowDir);

    // Draw back arm behind torso
    if (backArmIsL) {
      drawInkLimb(ctx, shL, ikArmL.joint, ikArmL.end, 12, limbColor);
      drawHandCircle(ctx, ikArmL.end, 11, limbColor);
    } else {
      drawInkLimb(ctx, shR, ikArmR.joint, ikArmR.end, 12, limbColor);
      drawHandCircle(ctx, ikArmR.end, 11, limbColor);
    }

    // Optional backpack behind torso (Timmy)
    if (this.profile.accessory === 'backpack' && !isXray) {
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-torsoW * 0.72 * facing - 22, shoulderY + 16, 44, 110, 18);
      ctx.fill();
      ctx.stroke();
    }

    // --- 3. BEAN TORSO (Clothing clipped inside single bean silhouette + bold ink redrawn) ---
    const torsoTilt = (s.lean || 0) * 0.14 * facing + (pose === 'run' || pose === 'panic' ? 0.11 * facing : 0);
    ctx.save();
    ctx.translate(leanX * 0.7, hipY + 4);
    ctx.rotate(torsoTilt);

    if (isXray) {
      ctx.fillStyle = '#09111f';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 8;
      drawRoundedBean(ctx, torsoW, torsoH);
      ctx.fill();
      ctx.stroke();
      // Glowing ribcage
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(0, -torsoH + 22);
      ctx.lineTo(0, -24);
      for (let i = 0; i < 4; i++) {
        const ry = -torsoH + 44 + i * 28;
        ctx.moveTo(-torsoW * 0.30, ry);
        ctx.quadraticCurveTo(0, ry - 9, torsoW * 0.30, ry);
      }
      ctx.stroke();
    } else {
      // Clip clothing inside bean silhouette
      ctx.save();
      drawRoundedBean(ctx, torsoW, torsoH);
      ctx.clip();

      // Base garment fill
      ctx.fillStyle = this.profile.shirtColor;
      ctx.fillRect(-torsoW, -torsoH - 10, torsoW * 2, torsoH + 25);

      // Trousers bottom zone
      ctx.fillStyle = this.profile.pantsColor;
      ctx.fillRect(-torsoW, -54, torsoW * 2, 70);

      // Pattern details by character role
      if (this.profile.pattern === 'ranger') {
        // White collar + brown tie + belt + pockets
        ctx.fillStyle = this.profile.accentColor;
        ctx.beginPath();
        ctx.moveTo(-34, -torsoH);
        ctx.lineTo(0, -torsoH + 48);
        ctx.lineTo(34, -torsoH);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-24, -torsoH);
        ctx.lineTo(0, -torsoH + 34);
        ctx.lineTo(24, -torsoH);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#5c3a21';
        ctx.beginPath();
        ctx.moveTo(-7, -torsoH + 26);
        ctx.lineTo(7, -torsoH + 26);
        ctx.lineTo(10, -80);
        ctx.lineTo(0, -64);
        ctx.lineTo(-10, -80);
        ctx.closePath();
        ctx.fill();

        // Utility belt + gold buckle
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(-torsoW, -58, torsoW * 2, 20);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-13, -56, 26, 16);

        // Gold Ranger Badge
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(24, -torsoH + 62, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (this.profile.pattern === 'coat') {
        // Chief Ranger double-breasted coat + brass buttons
        ctx.fillStyle = this.profile.accentColor;
        ctx.fillRect(-torsoW, -torsoH, torsoW * 2, 40);
        ctx.fillStyle = '#facc15';
        [-14, 14].forEach((bx) => {
          [-126, -94, -64].forEach((by) => {
            ctx.beginPath();
            ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
            ctx.fill();
          });
        });
      } else if (this.profile.pattern === 'polka') {
        // Cardigan + white apron
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-34, -108, 68, 118);
        ctx.fillStyle = '#fecdd3';
        for (let r = 0; r < 3; r++) {
          for (let c = -1; c <= 1; c++) {
            ctx.beginPath();
            ctx.arc(c * 24, -152 + r * 26, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (this.profile.pattern === 'plaid') {
        // Plaid shirt + denim overalls
        ctx.strokeStyle = this.profile.accentColor;
        ctx.lineWidth = 8;
        for (let y = -170; y < -40; y += 26) {
          ctx.beginPath(); ctx.moveTo(-torsoW, y); ctx.lineTo(torsoW, y); ctx.stroke();
        }
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-torsoW, -94, torsoW * 2, 108);
        ctx.fillRect(-30, -172, 15, 90);
        ctx.fillRect(15, -172, 15, 90);
      } else if (this.profile.pattern === 'stripes') {
        ctx.fillStyle = this.profile.accentColor;
        for (let y = -168; y < -52; y += 26) {
          ctx.fillRect(-torsoW, y, torsoW * 2, 12);
        }
      } else if (this.profile.pattern === 'poncho') {
        ctx.fillStyle = this.profile.accentColor;
        ctx.beginPath();
        ctx.moveTo(-torsoW, -90);
        ctx.lineTo(0, -42);
        ctx.lineTo(torsoW, -90);
        ctx.lineTo(torsoW, 12);
        ctx.lineTo(-torsoW, 12);
        ctx.closePath();
        ctx.fill();
      }

      // Soot/scorch marks after lightning strikes
      if (soot > 0.1) {
        ctx.fillStyle = `rgba(18, 18, 26, ${soot * 0.52})`;
        ctx.beginPath();
        ctx.ellipse(-18, -102, 24, 15, 0.3, 0, Math.PI * 2);
        ctx.ellipse(22, -74, 18, 12, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // end clip

      // Redraw crisp bold outer silhouette outline
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      drawRoundedBean(ctx, torsoW, torsoH);
      ctx.stroke();

      // Camera around neck (Tourist Brenda)
      if (this.profile.accessory === 'camera') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-18, -torsoH + 8);
        ctx.lineTo(0, -torsoH + 74);
        ctx.lineTo(18, -torsoH + 8);
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(-20, -torsoH + 64, 40, 26, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(0, -torsoH + 77, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    // --- 4. HEAD (Slightly taller-than-wide with subtle jaw asymmetry, always front-facing!) ---
    ctx.save();
    const headTilt = (s.headTilt || 0) + hold.headDriftRad + (pose === 'panic' ? Math.sin(t * 16) * 0.07 : 0);
    ctx.translate(leanX * 1.15, headY);
    ctx.rotate(headTilt);

    // Hair on fire! (Strike #4 & #5)
    if (hairFire && !isXray) {
      for (let i = -2; i <= 2; i++) {
        const fh = 68 + Math.sin(t * 20 + i * 1.9) * 20;
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#ef4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(i * 22 - 18, -headR + 14);
        ctx.quadraticCurveTo(i * 26, -headR - fh, i * 16 + 16, -headR + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -headR - 10, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back hair styles (bun / curly bob)
    if (!isXray && this.profile.hair === 'bun') {
      ctx.fillStyle = this.profile.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(-headR * 0.55, -headR * 0.85, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (!isXray && this.profile.hair === 'curly-bob') {
      ctx.fillStyle = this.profile.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      [-headR * 0.9, headR * 0.9].forEach((hx) => {
        ctx.beginPath();
        ctx.arc(hx, 8, 30, 0, Math.PI * 2);
        ctx.arc(hx * 0.92, -32, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    // Main oversized head (slightly taller than wide + subtle organic jaw)
    ctx.fillStyle = isXray ? '#09111f' : soot > 0.55 ? '#e7e5e4' : '#ffffff';
    ctx.strokeStyle = isXray ? '#67e8f9' : INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 0.96, headR * 1.03, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Side hair tufts / spiky hair
    if (!isXray) {
      ctx.fillStyle = this.profile.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      if (this.profile.hair === 'side-tufts' || this.profile.hair === 'bald-tufts') {
        ctx.beginPath();
        ctx.arc(-headR * 0.88, -16, 17, -Math.PI * 0.5, Math.PI * 0.6);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(headR * 0.88, -16, 17, Math.PI * 0.4, Math.PI * 1.5);
        ctx.fill(); ctx.stroke();
      } else if (this.profile.hair === 'spiky') {
        ctx.beginPath();
        ctx.moveTo(-64, -headR * 0.72);
        ctx.lineTo(-42, -headR * 1.18);
        ctx.lineTo(-14, -headR * 0.88);
        ctx.lineTo(12, -headR * 1.22);
        ctx.lineTo(38, -headR * 0.85);
        ctx.lineTo(62, -headR * 0.72);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }

    // Soot cheek smudges
    if (soot > 0.25 && !isXray) {
      ctx.fillStyle = `rgba(28, 25, 36, ${soot * 0.36})`;
      ctx.beginPath();
      ctx.ellipse(-44, 24, 22, 12, -0.3, 0, Math.PI * 2);
      ctx.ellipse(38, 30, 16, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Continuous Blendable Facial Expression
    const faceParams = blendFaceParams(s.exprFrom || s.expr || 'deadpan', s.expr || 'deadpan', s.exprBlend ?? 1.0);
    drawExpressionFace(ctx, faceParams, {
      t,
      blinkClosed: hold.blinkClosed,
      lookX: (s.lookX ?? 0) + hold.eyeDartX,
      lookY: s.lookY ?? 0,
      noBrows,
      mustache: this.profile.mustache,
      glasses: this.profile.glasses,
      ink: INK,
      headR,
      isXray,
    });

    // Hats (unique silhouette per character!)
    if (hatOn && !isXray) {
      this._drawHat(ctx, headR, t, pose, soot, smokeHat);
    }

    ctx.restore(); // end head

    // --- 5. FRONT ARM + TANGENT-CONTACT HELD PROPS ---
    const frontArm = backArmIsL ? ikArmR : ikArmL;
    const frontSh = backArmIsL ? shR : shL;
    drawInkLimb(ctx, frontSh, frontArm.joint, frontArm.end, 12, limbColor);

    // Draw held props with tangent contact at hand center (ZERO penetration or floating gap!)
    const hand = frontArm.end;
    if (pose === 'binoculars' && !isXray) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(hand.x - 10, hand.y - 16, 48 * facing, 26, 8);
      ctx.fill();
      ctx.stroke();
    } else if (pose === 'pour' && !isXray) {
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(facing > 0 ? -2.05 : 2.05);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-26, -34, 52, 62, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Deterministic water stream splashing onto Roy's head
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        const drop = ((t * 145 + i * 24) % 52);
        ctx.beginPath();
        ctx.moveTo(hand.x - 28 * facing - i * 11 * facing, hand.y + 12);
        ctx.lineTo(hand.x - 42 * facing - i * 14 * facing, hand.y + 44 + drop);
        ctx.stroke();
      }
    } else if (pose === 'fish' && !isXray) {
      // Rod handle sits tangentially right inside hand circle
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hand.x - 16 * facing, hand.y + 16);
      ctx.quadraticCurveTo(hand.x + 84 * facing, hand.y - 84, hand.x + 156 * facing, hand.y - 164);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hand.x + 156 * facing, hand.y - 164);
      ctx.lineTo(hand.x + 162 * facing, footY - 12);
      ctx.stroke();
    } else if (pose === 'whack' && !isXray) {
      // Sturdy tree branch gripped at hand circle, swinging cleanly in arc!
      const angle = lerp(-2.25, 0.32, actionP);
      const bx = hand.x + Math.cos(angle) * 146 * facing;
      const by = hand.y + Math.sin(angle) * 146;
      ctx.strokeStyle = '#5c3a21';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hand.x - Math.cos(angle) * 18 * facing, hand.y - Math.sin(angle) * 18);
      ctx.lineTo(bx, by);
      ctx.stroke();
      // Branch outline & tiny twig fork
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hand.x, hand.y);
      ctx.lineTo(bx, by);
      ctx.stroke();
    } else if (this.profile.accessory === 'cane' && !isXray) {
      // Old Man Earl's cane planted cleanly on ground!
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hand.x, hand.y);
      ctx.lineTo(hand.x + 12 * facing, footY);
      ctx.stroke();
    }

    // Draw front hand circle ON TOP of prop grip so hand visibly clasps it!
    drawHandCircle(ctx, hand, 11.5, limbColor);

    // Electric arcs during lightning strike
    if (shocked) {
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 5;
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2 + t * 18;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 90, shoulderY + Math.sin(ang) * 90);
        ctx.lineTo(Math.cos(ang + 0.28) * 150, shoulderY + Math.sin(ang + 0.28) * 150);
        ctx.lineTo(Math.cos(ang) * 205, shoulderY + Math.sin(ang) * 205);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawHat(ctx, headR, t, pose, soot, smokeHat) {
    ctx.save();
    const hatBob = pose === 'panic' ? Math.sin(t * 18) * 5 - 10 : 0;
    ctx.translate(0, -headR + 12 + hatBob);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;

    if (this.profile.hat === 'ranger') {
      // Classic 4-dent Smokey Bear campaign hat
      ctx.fillStyle = soot > 0.4 ? '#6e644b' : this.profile.hatColor;
      ctx.beginPath();
      ctx.moveTo(-74, 2);
      ctx.lineTo(-42, -70);
      ctx.quadraticCurveTo(0, -84, 42, -70);
      ctx.lineTo(74, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#3b2414';
      ctx.fillRect(-66, -16, 132, 15);
      ctx.strokeRect(-66, -16, 132, 15);

      ctx.fillStyle = soot > 0.4 ? '#5a523d' : '#7b6a48';
      ctx.beginPath();
      ctx.roundRect(-120, -4, 240, 21, 10);
      ctx.fill();
      ctx.stroke();

      if (smokeHat) {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.ellipse(24, -40, 15, 11, 0.2, 0, Math.PI * 2);
        ctx.fill();
        for (let k = 0; k < 3; k++) {
          const p = (t * 1.3 + k * 0.33) % 1;
          ctx.fillStyle = `rgba(210, 215, 225, ${(1 - p) * 0.72})`;
          ctx.beginPath();
          ctx.arc(24 + Math.sin(p * 6 + k) * 15, -52 - p * 84, 10 + p * 20, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (this.profile.hat === 'peaked') {
      // Chief Ranger peaked cap
      ctx.fillStyle = this.profile.hatColor;
      ctx.beginPath();
      ctx.moveTo(-72, 4);
      ctx.lineTo(-82, -46);
      ctx.quadraticCurveTo(0, -68, 82, -46);
      ctx.lineTo(72, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-78, -2, 168, 18, 9);
      ctx.fill();
      ctx.stroke();
    } else if (this.profile.hat === 'straw') {
      // Tilted farmer straw hat
      ctx.rotate(-0.12);
      ctx.fillStyle = this.profile.hatColor;
      ctx.beginPath();
      ctx.ellipse(0, 6, 118, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 2, 58, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.profile.hat === 'cap') {
      // Backwards baseball cap
      ctx.fillStyle = this.profile.hatColor;
      ctx.beginPath();
      ctx.arc(0, 8, 78, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-118, -4, 64, 16, 8);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawShoe(ctx, pt, dir = 1, color = INK) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(pt.x + dir * 10, pt.y - 3, 21, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawBear(s) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    const t = s.time || 0;
    const hold = evaluateMovingHold(t, 41);
    const bonked = s.bonked || false;
    const { sx, sy } = volumeSquashStretch((s.squash || 0) + hold.breath);

    ctx.save();
    ctx.translate(W * 0.5, H - 46);
    ctx.scale(sx * (s.facing < 0 ? -1 : 1), sy);

    ctx.fillStyle = '#27272a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;

    // Planted legs
    const step = s.walkDist ? Math.sin(s.walkDist * 4) * 28 : 0;
    drawInkLimb(ctx, { x: -48, y: -120 }, { x: -56 - step * 0.4, y: -62 }, { x: -52 - step, y: -6 }, 26, '#18181b');
    drawInkLimb(ctx, { x: 48, y: -120 }, { x: 56 + step * 0.4, y: -62 }, { x: 52 + step, y: -6 }, 26, '#18181b');

    // Chunky body
    ctx.beginPath();
    ctx.ellipse(0, -210, 114, 126, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Reaching paw toward trout bucket
    const pawReach = s.reach || 0;
    drawInkLimb(
      ctx,
      { x: 64, y: -230 },
      { x: 112 + pawReach * 28, y: -200 },
      { x: 138 + pawReach * 60, y: -162 - pawReach * 22 },
      22,
      '#18181b'
    );

    // Head & ears
    ctx.save();
    ctx.translate(0, -342);
    ctx.rotate(bonked ? -0.22 : hold.headDriftRad);
    ctx.beginPath();
    ctx.arc(-62, -52, 26, 0, Math.PI * 2);
    ctx.arc(62, -52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tan muzzle
    ctx.fillStyle = '#a88c6c';
    ctx.beginPath();
    ctx.ellipse(16, 18, 42, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(28, 6, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (wide shocked when bonked!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-22, -22, bonked ? 20 : 12, 0, Math.PI * 2);
    ctx.arc(28, -22, bonked ? 20 : 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-20, -22, 5.5, 0, Math.PI * 2);
    ctx.arc(30, -22, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Dizzy stars when bonked
    if (bonked) {
      ctx.fillStyle = '#facc15';
      for (let i = 0; i < 3; i++) {
        const a = t * 8.5 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 72, -104 + Math.sin(a) * 18, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
  }
}
