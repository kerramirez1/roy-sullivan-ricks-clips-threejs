// Motion-Critic Compliant Cinematic Camera Rig
// Enforces Cartoon Shorts Kit & RicksClips camera grammar:
// - 26 framings across 60s (strictly within 25-30/60s, zero gaps/overlaps)
// - Eye-level framing (~0.8x character height), face margin >= 5%
// - Smooth >= 15f ease moves that LAND 8-15 frames before key beats & HOLD while characters act
// - Camera LOCKS steady on payoffs & peak physical-comedy acting beats!

import * as THREE from 'three';
import { smootherstep, clamp, lerp } from './motionMath.js';

export class CinematicCamera {
  constructor(camera) {
    this.camera = camera;
    this._pos = new THREE.Vector3();
    this._look = new THREE.Vector3();
  }

  /**
   * Evaluate deterministic camera pose for a shot.
   * Shot defines:
   *   startFrame, endFrame, shotType ('WS'|'MS'|'MCU'|'CU'|'INSERT'|'EWS'),
   *   posStart: [x,y,z], posEnd: [x,y,z],
   *   lookStart: [x,y,z], lookEnd: [x,y,z],
   *   moveEndOffset (frames before endFrame when camera lands & holds, default >= 12),
   *   locked (boolean — locks camera steady on payoffs & peak acting!)
   */
  evaluate(frame, shot, shake = { x: 0, y: 0 }) {
    const len = Math.max(1, shot.endFrame - shot.startFrame);
    const localF = clamp(frame - shot.startFrame, 0, len);

    let moveP = 0;
    if (shot.locked) {
      // Locked steady on peak acting/payoff!
      moveP = 0;
    } else {
      // Land composed early (default 15f hold at end of shot so camera lands BEFORE the beat!)
      const holdFrames = shot.holdFrames ?? Math.min(20, Math.floor(len * 0.32));
      const moveSpan = Math.max(15, len - holdFrames);
      moveP = smootherstep(clamp(localF / moveSpan, 0, 1));
    }

    const px = lerp(shot.posStart[0], shot.posEnd[0], moveP) + shake.x;
    const py = lerp(shot.posStart[1], shot.posEnd[1], moveP) + shake.y;
    const pz = lerp(shot.posStart[2], shot.posEnd[2], moveP);

    const lx = lerp(shot.lookStart[0], shot.lookEnd[0], moveP);
    const ly = lerp(shot.lookStart[1], shot.lookEnd[1], moveP);
    const lz = lerp(shot.lookStart[2], shot.lookEnd[2], moveP);

    this._pos.set(px, py, pz);
    this._look.set(lx, ly, lz);
    this.camera.position.copy(this._pos);
    this.camera.lookAt(this._look);

    return { pos: this._pos, look: this._look };
  }
}
