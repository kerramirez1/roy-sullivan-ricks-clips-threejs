// Deterministic 3D Lightning Bolts, Rain, Fireflies & Impact Camera Shake
// Zero unseeded Math.random -> zero temporal flicker (motion-critic p99 < 5.0 gate).

import * as THREE from 'three';
import { seededRand } from './motionMath.js';

export class LightningBolt3D {
  constructor() {
    this.group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.segments = [];
    this.branches = [];
    const segGeo = new THREE.CylinderGeometry(0.10, 0.13, 1, 6);
    const glowGeo = new THREE.CylinderGeometry(0.38, 0.44, 1, 6);

    for (let i = 0; i < 16; i++) {
      const seg = new THREE.Group();
      seg.add(new THREE.Mesh(segGeo, coreMat));
      seg.add(new THREE.Mesh(glowGeo, glowMat));
      this.group.add(seg);
      this.segments.push(seg);
    }

    const brGeo = new THREE.CylinderGeometry(0.05, 0.08, 1, 5);
    for (let i = 0; i < 8; i++) {
      const br = new THREE.Mesh(brGeo, coreMat);
      this.group.add(br);
      this.branches.push(br);
    }

    // Non-shadow-casting practical lightning flash light (honors One-Shadow rule!)
    this.flashLight = new THREE.PointLight(0x93c5fd, 0, 65, 1.3);
    this.flashLight.castShadow = false;
    this.group.add(this.flashLight);

    const ringGeo = new THREE.RingGeometry(0.28, 1.8, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.impactRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    this.group.add(this.impactRing);
    this.group.visible = false;
  }

  _place(obj, a, b) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    obj.position.copy(a).addScaledVector(dir, 0.5);
    obj.scale.set(1, Math.max(len, 0.01), 1);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  update(startPos, endPos, intensity, frameSeed) {
    if (intensity <= 0.01) {
      this.group.visible = false;
      this.flashLight.intensity = 0;
      return;
    }
    this.group.visible = true;
    // Hold jagged shape for 2 frames so bolt reads crisply without harsh flicker
    const step = Math.floor(frameSeed / 2);
    const pts = [];
    const N = this.segments.length;
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const p = new THREE.Vector3().lerpVectors(startPos, endPos, f);
      if (i > 0 && i < N) {
        const spread = Math.sin(f * Math.PI) * 1.9;
        p.x += (seededRand(step * 31 + i * 7) - 0.5) * 2 * spread;
        p.z += (seededRand(step * 53 + i * 11) - 0.5) * 1.2 * spread;
      }
      pts.push(p);
    }

    for (let i = 0; i < N; i++) {
      this._place(this.segments[i], pts[i], pts[i + 1]);
      const thick = (1 - (i / N) * 0.42) * (0.65 + intensity * 0.6);
      this.segments[i].scale.x = thick;
      this.segments[i].scale.z = thick;
    }

    for (let b = 0; b < this.branches.length; b++) {
      const idx = 2 + (b * 2) % (N - 3);
      const origin = pts[idx];
      const tip = origin.clone().add(
        new THREE.Vector3(
          (seededRand(step * 19 + b * 13) - 0.5) * 4.8,
          -1.6 - seededRand(step * 29 + b * 5) * 2.5,
          (seededRand(step * 41 + b * 3) - 0.5) * 2.6
        )
      );
      this._place(this.branches[b], origin, tip);
      this.branches[b].visible = intensity > 0.35;
    }

    this.flashLight.position.copy(endPos).add(new THREE.Vector3(0, 2.5, 2.0));
    this.flashLight.intensity = intensity * 14;
    this.impactRing.position.copy(endPos).add(new THREE.Vector3(0, 0.14, 0));
    this.impactRing.scale.setScalar(0.55 + (1 - intensity) * 2.5);
    this.impactRing.material.opacity = intensity * 0.8;
  }
}

export class RainSystem3D {
  constructor(count = 360) {
    this.count = count;
    const positions = new Float32Array(count * 6);
    this.seeds = [];
    for (let i = 0; i < count; i++) {
      this.seeds.push({
        x: (seededRand(i * 3 + 1) - 0.5) * 34,
        y: seededRand(i * 3 + 2) * 26,
        z: (seededRand(i * 3 + 3) - 0.5) * 28,
        speed: 20 + seededRand(i * 7 + 4) * 10,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.42 })
    );
  }

  update(t, center, opacity = 0.4) {
    this.lines.visible = opacity > 0.02;
    if (!this.lines.visible) return;
    this.lines.material.opacity = opacity;
    const arr = this.lines.geometry.attributes.position.array;
    for (let i = 0; i < this.count; i++) {
      const s = this.seeds[i];
      const y = ((s.y - t * s.speed) % 26 + 26) % 26 + center.y - 6;
      const x = center.x + s.x - (26 - (y - center.y)) * 0.06;
      const z = center.z + s.z;
      const idx = i * 6;
      arr[idx] = x; arr[idx + 1] = y; arr[idx + 2] = z;
      arr[idx + 3] = x - 0.15; arr[idx + 4] = y - 1.25; arr[idx + 5] = z;
    }
    this.lines.geometry.attributes.position.needsUpdate = true;
  }
}

export class Fireflies3D {
  constructor(count = 72) {
    this.count = count;
    const pos = new Float32Array(count * 3);
    this.seeds = [];
    for (let i = 0; i < count; i++) {
      this.seeds.push({
        x: (seededRand(i * 11 + 1) - 0.5) * 18,
        y: 0.6 + seededRand(i * 11 + 2) * 6.5,
        z: (seededRand(i * 11 + 3) - 0.5) * 14,
        phase: seededRand(i * 11 + 4) * Math.PI * 2,
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xfde68a, size: 0.20, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending,
      })
    );
  }

  update(t, center, visible = false) {
    this.points.visible = visible;
    if (!visible) return;
    const arr = this.points.geometry.attributes.position.array;
    for (let i = 0; i < this.count; i++) {
      const s = this.seeds[i];
      arr[i * 3] = center.x + s.x + Math.sin(t * 0.9 + s.phase) * 0.7;
      arr[i * 3 + 1] = center.y + s.y + Math.cos(t * 1.1 + s.phase) * 0.45;
      arr[i * 3 + 2] = center.z + s.z + Math.sin(t * 0.7 + s.phase) * 0.6;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

export function getStrikeIntensity(frame, strike) {
  const df = frame - strike.frame;
  if (df < 0 || df > strike.durationFrames) return 0;
  const p = df / strike.durationFrames;
  // Crisp double-flicker strike envelope
  if (p < 0.22) return 1.0;
  if (p < 0.35) return 0.28;
  if (p < 0.64) return 0.94;
  return Math.max(0, 1 - (p - 0.64) / 0.36);
}

export function getCameraShake(frame, strikes) {
  let amp = 0;
  for (const s of strikes) {
    const df = frame - s.frame;
    if (df >= 0 && df < 16) {
      amp = Math.max(amp, (1 - df / 16) * 0.34);
    }
  }
  if (amp <= 0) return { x: 0, y: 0 };
  return {
    x: Math.sin(frame * 2.8) * amp,
    y: Math.cos(frame * 3.4) * amp * 0.75,
  };
}
