// Master Deterministic Three.js Story Engine (Roy Sullivan V2 — animation-skills compliant)
// - One persistent textured Shenandoah National Park 3D world
// - 7 completely unique characters (zero clones!) with TwoBoneIK planted feet & tangent prop grips
// - 26 zero-gap framings via CinematicCamera
// - Exposes window.seekToFrame(frame), window.seekTo(sec), and window.getAuditTelemetry(frame)

import * as THREE from 'three';
import { FPS, TOTAL_FRAMES, TOTAL_DURATION, SHOTS, LIGHTNING_STRIKES, ACTION_BEATS, CAPTIONS } from './timeline.js';
import { clamp, lerp, smootherstep, easeOutCubic, evaluateActionBeat } from './engine/motionMath.js';
import { StickmanCharacter } from './engine/StickmanCharacter.js';
import { buildPersistentShenandoahWorld } from './engine/ToonEnvironment.js';
import { CinematicCamera } from './engine/CinematicCamera.js';
import { AnimatedCaption } from './engine/AnimatedCaption.js';
import { LightningBolt3D, RainSystem3D, Fireflies3D, getStrikeIntensity, getCameraShake } from './engine/fx.js';

const params = new URLSearchParams(window.location.search);
const isRenderMode = params.get('render') === '1';
let showCaptions = params.get('captions') !== '0';
let captionLang = params.get('lang') === 'tl' ? 'tl' : 'en';
let showSafeGuide = params.get('guide') === '1';

if (!isRenderMode) {
  document.body.classList.add('preview-mode');
}

const webglCanvas = document.getElementById('webgl');
const hudCanvas = document.getElementById('hud');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x181c2e);
scene.fog = new THREE.FogExp2(0x3a4a63, 0.0095);

const camera = new THREE.PerspectiveCamera(48, 9 / 16, 0.1, 240);
const camRig = new CinematicCamera(camera);
const captionOverlay = new AnimatedCaption(hudCanvas);

// Build ONE persistent textured 3D world (strict One-Shadow Key Light enforced inside!)
const env = buildPersistentShenandoahWorld(scene);

// --- 7 COMPLETELY UNIQUE CHARACTERS (Zero clones! >= 3 distinct traits each) ---
const cast = {
  roy: new StickmanCharacter({
    id: 'roy', height: 2.55, headScale: 1.02, bodyWidth: 1.02,
    shirtColor: '#657a52', accentColor: '#4a613c', pantsColor: '#2d3728',
    pattern: 'ranger', hat: 'ranger', hatColor: '#8d7b56',
    hair: 'side-tufts', hairColor: '#4a3222', phaseSeed: 1.1,
  }),
  chief: new StickmanCharacter({
    id: 'chief', height: 2.72, headScale: 1.06, bodyWidth: 1.07,
    shirtColor: '#2c4033', accentColor: '#1d2d23', pantsColor: '#1e293b',
    pattern: 'coat', hat: 'peaked', hatColor: '#2c4033',
    hair: 'side-tufts', hairColor: '#64748b', mustache: 'handlebar', glasses: 'round', phaseSeed: 3.7,
  }),
  whitaker: new StickmanCharacter({
    id: 'whitaker', height: 2.38, headScale: 0.94, bodyWidth: 0.95,
    shirtColor: '#be123c', accentColor: '#fecdd3', pantsColor: '#4c0519',
    pattern: 'polka', hat: 'none', hair: 'bun', hairColor: '#cbd5e1',
    glasses: 'cat-eye', accessory: 'apron', phaseSeed: 6.3,
  }),
  earl: new StickmanCharacter({
    id: 'earl', height: 2.48, headScale: 0.97, bodyWidth: 0.92,
    shirtColor: '#b45309', accentColor: '#78350f', pantsColor: '#1e3a8a',
    pattern: 'plaid', hat: 'straw', hatColor: '#eab308',
    hair: 'bald-tufts', hairColor: '#e2e8f0', accessory: 'cane', phaseSeed: 9.2,
  }),
  timmy: new StickmanCharacter({
    id: 'timmy', height: 2.08, headScale: 1.05, bodyWidth: 0.92,
    shirtColor: '#facc15', accentColor: '#1e3a8a', pantsColor: '#334155',
    pattern: 'stripes', hat: 'cap', hatColor: '#0d9488',
    hair: 'spiky', hairColor: '#c2410c', accessory: 'backpack', phaseSeed: 12.8,
  }),
  brenda: new StickmanCharacter({
    id: 'brenda', height: 2.50, headScale: 0.99, bodyWidth: 0.98,
    shirtColor: '#f97316', accentColor: '#ea580c', pantsColor: '#1f2937',
    pattern: 'poncho', hat: 'none', hair: 'curly-bob', hairColor: '#9a3412',
    glasses: 'sunglasses', accessory: 'camera', phaseSeed: 15.4,
  }),
  bear: new StickmanCharacter({
    id: 'bear', height: 2.45, headScale: 1.0, bodyWidth: 1.15,
    isBear: true, phaseSeed: 21.0,
  }),
};

Object.values(cast).forEach((c) => scene.add(c.group));

// FX
const boltMain = new LightningBolt3D();
const boltBg1 = new LightningBolt3D();
const boltBg2 = new LightningBolt3D();
scene.add(boltMain.group, boltBg1.group, boltBg2.group);

const rain = new RainSystem3D(360);
const fireflies = new Fireflies3D(72);
scene.add(rain.lines, fireflies.points);

// Viewport sizing
function setViewportSize() {
  const rect = webglCanvas.parentElement.getBoundingClientRect();
  const w = Math.max(2, Math.round(rect.width));
  const h = Math.max(2, Math.round(rect.height));
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  hudCanvas.width = w;
  hudCanvas.height = h;
}
setViewportSize();
window.addEventListener('resize', setViewportSize);

function getShotAtFrame(frame) {
  const f = clamp(Math.floor(frame), 0, TOTAL_FRAMES - 1);
  for (const s of SHOTS) {
    if (f >= s.startFrame && f < s.endFrame) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

function getBeatProgress(frame, verbName) {
  const beat = ACTION_BEATS.find((b) => b.verb === verbName);
  if (!beat) return 0;
  return evaluateActionBeat(frame, beat);
}

// Compute 6-8f dark dissolve alpha at zone-switch shot boundaries
function getDissolveAlpha(frame, shot) {
  const half = 4; // 8-frame dissolve total (4f out + 4f in)
  if (shot.dissolveIn && frame - shot.startFrame < half) {
    return 1 - smootherstep((frame - shot.startFrame) / half);
  }
  const nextShot = SHOTS.find((s) => s.startFrame === shot.endFrame);
  if (nextShot && nextShot.dissolveIn && shot.endFrame - frame <= half) {
    return smootherstep((half - (shot.endFrame - frame)) / half);
  }
  return 0;
}

// --- MAIN DETERMINISTIC FRAME EVALUATOR ---
function seekToFrame(rawFrame) {
  const frame = clamp(rawFrame, 0, TOTAL_FRAMES - 1);
  const t = frame / FPS;
  const shot = getShotAtFrame(frame);

  // Hide secondary characters outside their active zones (no random popping mid-shot!)
  Object.values(cast).forEach((c) => (c.group.visible = false));
  cast.roy.group.visible = true;
  env.chasingCloud.visible = false;
  env.porchHat.visible = false;
  boltMain.update(new THREE.Vector3(), new THREE.Vector3(), 0, frame);
  boltBg1.update(new THREE.Vector3(), new THREE.Vector3(), 0, frame);
  boltBg2.update(new THREE.Vector3(), new THREE.Vector3(), 0, frame);

  // Active lightning strike intensity & strike count
  let strikeCount = 0;
  let globalFlash = 0;
  for (const st of LIGHTNING_STRIKES) {
    if (frame >= st.frame) strikeCount = st.num;
    const inten = getStrikeIntensity(frame, st);
    if (inten > 0.01) {
      globalFlash = Math.max(globalFlash, inten);
      boltMain.update(
        new THREE.Vector3(...st.start),
        new THREE.Vector3(...st.end),
        inten,
        frame
      );
    }
  }

  // Sky & atmosphere presets per shot
  env.skyDome.material.map = env.skyTextures[shot.sky] || env.skyTextures.stormDusk;
  renderer.toneMappingExposure = shot.exposure || 1.12;

  const fogHex = {
    stormDusk: 0x334155,
    overcastDay: 0x64748b,
    sunnyBlue: 0x7dd3fc,
    goldenLake: 0x60a5fa,
    stormOverlook: 0x312e81,
    twilightStars: 0x0f172a,
  }[shot.sky] || 0x334155;
  scene.fog.color.setHex(fogHex);

  let rainOpacity = 0.0;
  let showFireflies = false;

  // =========================================================================
  // ZONE A: 1942 FIRE LOOKOUT TOWER (frames 0 - 270)
  // =========================================================================
  if (shot.zone === 'tower') {
    rainOpacity = 0.44;
    const hit1 = getStrikeIntensity(frame, LIGHTNING_STRIKES[0]);
    const post1 = frame >= LIGHTNING_STRIKES[0].frame;
    const scanP = getBeatProgress(frame, 'scans');
    const scoffP = getBeatProgress(frame, 'scoffs');

    cast.roy.group.position.set(-23.4, 11.21, -8.5);
    cast.roy.update({
      time: t,
      facing: 1,
      pose: hit1 > 0.1 ? 'panic' : post1 ? 'idle' : 'binoculars',
      actionProgress: scanP,
      exprFrom: post1 ? 'shocked' : 'focused',
      expr: hit1 > 0.1 ? 'shocked' : post1 ? 'grimace' : 'focused',
      exprBlend: clamp((frame - 70) / 8, 0, 1),
      electrocuted: hit1 > 0.12,
      squash: hit1 > 0.2 ? 0.18 : 0,
      smokeHat: post1,
      soot: post1 ? 0.35 : 0,
      lookX: post1 ? -0.35 : 0.25,
    });

    // Chief Ranger Miller standing on tower deck scoffing at Roy!
    cast.chief.group.visible = true;
    cast.chief.group.position.set(-25.3, 11.21, -8.3);
    cast.chief.update({
      time: t,
      facing: 1,
      pose: frame >= 210 ? 'point' : 'idle',
      actionProgress: scoffP,
      exprFrom: 'skeptical',
      expr: frame >= 210 ? 'smug' : hit1 > 0.1 ? 'shocked' : 'skeptical',
      exprBlend: clamp((frame - 210) / 6, 0, 1),
      lookX: 0.45,
    });

    env.towerCloud.position.x = 0.5 + Math.sin(t * 0.45) * 0.8;
  }

  // =========================================================================
  // ZONE B: MOUNTAIN HIGHWAY + TRUCK (1969 Strike #2 & 1973 Chasing Cloud #5)
  // =========================================================================
  else if (shot.zone === 'highway') {
    const isAct5 = frame >= 924;

    if (!isAct5) {
      // --- ACT 2: 1969 Strike #2 inside truck ---
      rainOpacity = 0.42;
      const hit2 = getStrikeIntensity(frame, LIGHTNING_STRIKES[1]);
      const post2 = frame >= LIGHTNING_STRIKES[1].frame;
      const speed = post2 ? Math.max(0, 1 - (frame - LIGHTNING_STRIKES[1].frame) / 28) : 1;

      env.roadTex.offset.y = -t * 1.15 * (post2 ? 0.25 : 1);
      env.rangerTruck.userData.wheels.forEach((w) => (w.rotation.z = -t * 7.5 * speed));
      const bounce = Math.sin(t * 16) * 0.045 * speed;
      env.rangerTruck.position.set(-2.0, 0.02 + bounce, 7.5);
      env.rangerTruck.rotation.z = post2 && frame < 405 ? 0.055 * (1 - (frame - 368) / 37) : 0;

      cast.roy.group.position.set(-1.85, 0.92 + bounce, 8.85);
      cast.roy.update({
        time: t,
        facing: 1,
        pose: 'drive',
        exprFrom: 'focused',
        expr: hit2 > 0.1 || post2 ? 'shocked' : 'focused',
        exprBlend: clamp((frame - 368) / 4, 0, 1),
        electrocuted: hit2 > 0.12,
        squash: hit2 > 0.2 ? 0.16 : 0,
        noBrows: post2, // Iconic burned-off eyebrows gag!
        smokeHat: post2,
        soot: post2 ? 0.52 : 0.18,
      });
    } else {
      // --- ACT 5: 1973 Sunny Valley + Single Stalking Cloud (Strike #5) ---
      rainOpacity = 0.0;
      const hit5 = getStrikeIntensity(frame, LIGHTNING_STRIKES[4]);
      const post5 = frame >= LIGHTNING_STRIKES[4].frame;
      const drivePhase = frame < 996;
      const pourPhase = frame >= 1128;

      const truckX = drivePhase ? lerp(-1.5, 2.2, smootherstep((frame - 924) / 72)) : 2.2;
      env.rangerTruck.position.set(truckX, 0.02, 7.5);
      env.rangerTruck.rotation.z = 0;
      env.rangerTruck.userData.wheels.forEach((w) => (w.rotation.z = drivePhase ? -t * 9.0 : 0));
      env.roadTex.offset.y = drivePhase ? -t * 1.4 : -(996 / FPS) * 1.4;

      // Distance-driven sprinting across highway with planted feet!
      const sprintDist = drivePhase ? 0 : lerp(0, 3.2, easeOutCubic(clamp((frame - 996) / 72, 0, 1)));
      const royX = drivePhase ? truckX + 0.15 : 3.2 + sprintDist;
      const royY = drivePhase ? 0.92 : 0.02;
      const royZ = drivePhase ? 8.85 : 8.8;
      const pourP = getBeatProgress(frame, 'pours jug');

      cast.roy.group.position.set(royX, royY, royZ);
      cast.roy.update({
        time: t,
        facing: 1,
        threeQuarter: !drivePhase && !pourPhase,
        pose: pourPhase ? 'pour' : drivePhase ? 'drive' : post5 ? 'panic' : 'run',
        walkDist: sprintDist,
        actionProgress: pourP,
        exprFrom: post5 ? 'panic' : 'focused',
        expr: pourPhase ? 'exhausted' : hit5 > 0.1 || post5 ? 'panic' : 'panic',
        exprBlend: clamp((frame - 1128) / 8, 0, 1),
        electrocuted: hit5 > 0.12,
        squash: hit5 > 0.2 ? 0.20 : 0,
        hatOn: !post5,
        hairFire: post5 && !pourPhase,
        soot: post5 ? 0.78 : 0.35,
        lookY: -0.35,
      });

      // Sinister stalking cloud tracks Roy relentlessly!
      env.chasingCloud.visible = true;
      const cloudX = lerp(royX - 2.6, royX, smootherstep(clamp((frame - 924) / 160, 0, 1)));
      env.chasingCloud.position.set(cloudX, 8.1 + Math.sin(t * 2.6) * 0.2, 8.2);
    }
  }

  // =========================================================================
  // ZONE C: HOMESTEAD CABIN & FRONT YARD (1970 Strike #3 & 1983 Twilight Ending)
  // =========================================================================
  else if (shot.zone === 'cabin') {
    const isEnding = frame >= 1632;
    if (!isEnding) {
      rainOpacity = 0.18;
      const hit3 = getStrikeIntensity(frame, LIGHTNING_STRIKES[2]);
      const post3 = frame >= LIGHTNING_STRIKES[2].frame;

      // Roy walks across lawn (distance-driven planted feet!), then crouches on Strike #3!
      const walkDist = lerp(0, 1.4, smootherstep(clamp((frame - 480) / 72, 0, 1)));
      cast.roy.group.position.set(-2.2 + walkDist, 0.0, -1.6);
      cast.roy.update({
        time: t,
        facing: 1,
        threeQuarter: frame < 552,
        pose: hit3 > 0.1 ? 'panic' : post3 ? 'crouch' : frame < 552 ? 'walk' : 'idle',
        walkDist,
        exprFrom: 'deadpan',
        expr: hit3 > 0.1 ? 'shocked' : post3 ? 'grimace' : 'deadpan',
        exprBlend: clamp((frame - 598) / 5, 0, 1),
        electrocuted: hit3 > 0.12,
        squash: hit3 > 0.2 ? 0.18 : 0,
        smokeHat: post3,
        soot: post3 ? 0.58 : 0.25,
      });

      // Crowd chorus: Mrs. Whitaker & Old Man Earl flee with independent distance-driven strides!
      cast.whitaker.group.visible = true;
      const wDist = post3 ? lerp(0, 2.8, smootherstep(clamp((frame - 618) / 70, 0, 1))) : 0;
      cast.whitaker.group.position.set(1.2 + wDist, 0.0, -1.5);
      cast.whitaker.update({
        time: t,
        facing: 1,
        threeQuarter: wDist > 0.05,
        pose: wDist > 0.05 ? 'run' : post3 ? 'gasp' : 'idle',
        walkDist: wDist,
        actionProgress: clamp((frame - 602) / 10, 0, 1),
        expr: post3 ? 'panic' : 'deadpan',
        lookX: post3 ? -0.45 : -0.2,
      });

      cast.earl.group.visible = true;
      const eDist = post3 ? lerp(0, 2.1, smootherstep(clamp((frame - 626) / 68, 0, 1))) : 0;
      cast.earl.group.position.set(2.9 + eDist, 0.0, -2.2);
      cast.earl.update({
        time: t,
        facing: 1,
        threeQuarter: eDist > 0.05,
        pose: eDist > 0.05 ? 'walk' : 'idle',
        walkDist: eDist,
        expr: post3 ? 'shocked' : 'skeptical',
        lookX: -0.4,
      });
    } else {
      // --- ACT 8: 1983 QUIET STARRY TWILIGHT ENDING ---
      rainOpacity = 0.0;
      showFireflies = true;
      env.porchHat.visible = true;

      cast.roy.group.position.set(0.15, 0.36, -2.45);
      cast.roy.update({
        time: t,
        facing: 1,
        pose: 'sit',
        expr: 'sad',
        hatOn: false,
        soot: 0.22,
        headTilt: 0.08,
        lookY: 0.25,
      });
    }
  }

  // =========================================================================
  // ZONE D: 1972 CUTAWAY RANGER STATION INTERIOR (Strike #4 Hair on Fire)
  // =========================================================================
  else if (shot.zone === 'station') {
    rainOpacity = 0.45;
    const hit4 = getStrikeIntensity(frame, LIGHTNING_STRIKES[3]);
    const post4 = frame >= LIGHTNING_STRIKES[3].frame;

    // Distance-driven back-and-forth panic run inside cutaway bay!
    const runT = post4 ? (frame - LIGHTNING_STRIKES[3].frame) / FPS : 0;
    const runX = post4 ? Math.sin(runT * 3.8) * 1.9 : 0;
    const runDist = post4 ? runT * 4.5 : 0;
    const runFacing = post4 ? (Math.cos(runT * 3.8) >= 0 ? 1 : -1) : 1;

    cast.roy.group.position.set(14.0 + runX, 0.32, -4.7);
    cast.roy.update({
      time: t,
      facing: runFacing,
      threeQuarter: post4,
      pose: post4 ? 'panic' : 'idle',
      walkDist: runDist,
      expr: post4 || hit4 > 0.1 ? 'panic' : 'focused',
      electrocuted: hit4 > 0.12,
      squash: hit4 > 0.2 ? 0.18 : 0,
      hatOn: !post4,
      hairFire: post4,
      soot: post4 ? 0.72 : 0.32,
    });

    // Chief Ranger Miller reacts in jaw-dropped shock beside desk!
    cast.chief.group.visible = true;
    cast.chief.group.position.set(11.6, 0.32, -4.4);
    cast.chief.update({
      time: t,
      facing: 1,
      pose: post4 ? 'gasp' : 'idle',
      actionProgress: clamp((frame - 812) / 10, 0, 1),
      expr: post4 ? 'shocked' : 'skeptical',
      lookX: 0.45,
    });
  }

  // =========================================================================
  // ZONE E: 1976-77 CAMPGROUND & LAKE PIER + BEAR (Strikes #6 & #7)
  // =========================================================================
  else if (shot.zone === 'lake') {
    const isCampground = frame < 1290;
    const hit6 = getStrikeIntensity(frame, LIGHTNING_STRIKES[5]);
    const hit7 = getStrikeIntensity(frame, LIGHTNING_STRIKES[6]);
    const post7 = frame >= LIGHTNING_STRIKES[6].frame;
    const bearAct = frame >= 1410;

    rainOpacity = bearAct ? 0.0 : 0.32;

    if (isCampground) {
      // Strike #6 at shoreline campground + Camper Timmy & Tourist Brenda chorus!
      const runDist = lerp(0, 2.2, smootherstep(clamp((frame - 1188) / 76, 0, 1)));
      cast.roy.group.position.set(23.0 + runDist, 0.0, -0.6);
      cast.roy.update({
        time: t,
        facing: 1,
        threeQuarter: true,
        pose: hit6 > 0.1 ? 'panic' : frame >= 1266 ? 'crouch' : 'run',
        walkDist: runDist,
        expr: frame >= 1266 || hit6 > 0.1 ? 'shocked' : 'panic',
        electrocuted: hit6 > 0.12,
        squash: hit6 > 0.2 ? 0.16 : 0,
        smokeHat: frame >= 1266,
        soot: 0.72,
      });

      cast.timmy.group.visible = true;
      cast.timmy.group.position.set(26.2, 0.0, -1.6);
      cast.timmy.update({
        time: t, facing: -1,
        pose: frame >= 1268 ? 'gasp' : 'idle',
        actionProgress: clamp((frame - 1268) / 8, 0, 1),
        expr: frame >= 1268 ? 'shocked' : 'deadpan',
      });

      cast.brenda.group.visible = true;
      cast.brenda.group.position.set(27.5, 0.0, -2.0);
      cast.brenda.update({
        time: t, facing: -1,
        pose: frame >= 1272 ? 'gasp' : 'idle',
        actionProgress: clamp((frame - 1272) / 9, 0, 1),
        expr: frame >= 1272 ? 'panic' : 'deadpan',
      });
    } else {
      // Strike #7 on fishing pier + Physical Comedy Bear Bonk!
      const whackP = getBeatProgress(frame, 'whacks bear');
      const bearReachP = getBeatProgress(frame, 'reaches');
      const bearBonked = frame >= 1450; // Exact contact frame of Roy's branch swing!

      cast.roy.group.position.set(27.7, 0.82, 5.2);
      cast.roy.update({
        time: t,
        facing: 1,
        pose: bearAct ? 'whack' : hit7 > 0.1 ? 'panic' : 'fish',
        actionProgress: whackP,
        expr: bearAct ? 'furious' : hit7 > 0.1 ? 'shocked' : post7 ? 'exhausted' : 'deadpan',
        electrocuted: hit7 > 0.12,
        squash: hit7 > 0.2 ? 0.18 : (frame >= 1448 && frame <= 1453 ? 0.12 : 0),
        smokeHat: post7,
        soot: post7 ? 0.85 : 0.65,
      });

      if (bearAct) {
        cast.bear.group.visible = true;
        const approach = smootherstep(clamp((frame - 1410) / 28, 0, 1));
        const retreat = bearBonked ? smootherstep(clamp((frame - 1454) / 36, 0, 1)) : 0;
        const bx = bearBonked ? lerp(29.35, 31.3, retreat) : lerp(30.9, 29.35, approach);
        cast.bear.group.position.set(bx, 0.82, 5.0);
        cast.bear.update({
          time: t,
          facing: -1,
          walkDist: bearBonked ? retreat * 2.0 : approach * 1.5,
          reach: bearBonked ? 0 : clamp(bearReachP, 0, 1),
          bonked: bearBonked,
          squash: frame >= 1450 && frame <= 1455 ? 0.22 : 0,
        });
      }

      // Background shoreline campers reacting on shore!
      cast.timmy.group.visible = true;
      cast.timmy.group.position.set(25.2, 0.0, 0.2);
      cast.timmy.update({
        time: t, facing: 1, pose: post7 ? 'gasp' : 'idle',
        actionProgress: clamp((frame - 1372) / 8, 0, 1),
        expr: post7 ? 'shocked' : 'deadpan',
      });
    }
  }

  // =========================================================================
  // ZONE F: HIGH RIDGE OVERLOOK SIGNBOARD (frames 1494 - 1632)
  // =========================================================================
  else if (shot.zone === 'overlook') {
    rainOpacity = 0.22;
    cast.roy.group.position.set(14.0, 4.65, -21.2);
    cast.roy.update({
      time: t,
      facing: 1,
      pose: 'idle',
      expr: 'proud',
      smokeHat: true,
      soot: 0.72,
    });

    // Rhythmic distant valley bolts illuminating the silhouette!
    const p1 = Math.max(0, Math.sin(t * 6.5) - 0.58) * 2.3;
    const p2 = Math.max(0, Math.sin(t * 6.5 + 2.3) - 0.58) * 2.3;
    boltBg1.update(new THREE.Vector3(4, 20, -30), new THREE.Vector3(4.5, 2, -29), p1, frame);
    boltBg2.update(new THREE.Vector3(24, 20, -31), new THREE.Vector3(23.5, 2, -30), p2, frame + 3);
    globalFlash = Math.max(globalFlash, p1 * 0.2, p2 * 0.2);
  }

  // --- LIGHTING (Strict One-Shadow Key Light tracks active zone!) ---
  const shake = getCameraShake(frame, LIGHTNING_STRIKES);
  const { pos: camPos, look: camLook } = camRig.evaluate(frame, shot, shake);

  // Move key light frustum with active acting zone so crisp shadows always wrap characters
  env.keyLight.target.position.copy(camLook);
  env.keyLight.position.set(camLook.x + 12, camLook.y + 22, camLook.z + 14);
  env.keyLight.target.updateMatrixWorld();

  if (shot.sky === 'twilightStars') {
    // Moonlit night still reads crisply: key moon up, warm porch lantern dominant!
    env.keyLight.color.setHex(0x93c5fd);
    env.keyLight.intensity = 0.72;
    env.hemiFill.intensity = 0.34; // <= 0.5x key!
    env.porchLantern.intensity = 4.6;
  } else {
    env.keyLight.color.setHex(0xfff5e4);
    env.keyLight.intensity = 1.85 + globalFlash * 1.4;
    env.hemiFill.intensity = 0.82; // <= 0.5x key!
    env.porchLantern.intensity = 1.4;
  }

  // Face characters cleanly toward camera horizontally (always front-facing, never distorted!)
  Object.values(cast).forEach((c) => {
    if (c.group.visible) {
      c.mesh.lookAt(camPos.x, c.group.position.y, camPos.z);
    }
  });

  rain.update(t, camLook, rainOpacity);
  fireflies.update(t, camLook, showFireflies);

  renderer.render(scene, camera);

  // Render HUD overlay (verbatim captions + dark-ground dissolve + flash)
  const capList = CAPTIONS[captionLang] || CAPTIONS.en;
  const activeCue = capList.find((c) => t >= c.start && t < c.end) || null;
  captionOverlay.render(t, {
    showCaptions,
    captionCue: activeCue,
    flashIntensity: globalFlash,
    dissolveAlpha: getDissolveAlpha(frame, shot),
    safeGuide: showSafeGuide,
  });

  return shot;
}

// --- AUTOMATED MOTION-CRITIC TELEMETRY (Projected Face Margin + One-Shadow Assertion) ---
function getAuditTelemetry(frame) {
  const shot = seekToFrame(frame);
  camera.updateMatrixWorld();

  // 1. Assert One-Shadow rule across entire scene graph!
  let shadowLightCount = 0;
  scene.traverse((obj) => {
    if (obj.isLight && obj.castShadow) shadowLightCount++;
  });

  // 2. Project Roy's head center & top into normalized screen coords (0..1) to verify face margin >= 5%!
  const headWorld = cast.roy.group.position.clone().add(new THREE.Vector3(0, cast.roy.profile.height * 0.82, 0));
  const ndc = headWorld.project(camera);
  const sx = (ndc.x + 1) * 0.5;
  const sy = (1 - ndc.y) * 0.5;
  const minMargin = Math.min(sx, 1 - sx, sy, 1 - sy);

  return {
    frame,
    shotId: shot.id,
    shotType: shot.shotType,
    zone: shot.zone,
    shadowLightCount,
    royFaceScreen: { x: Number(sx.toFixed(3)), y: Number(sy.toFixed(3)) },
    minFaceMargin: Number(minMargin.toFixed(3)),
  };
}

window.seekToFrame = seekToFrame;
window.seekTo = (sec) => seekToFrame(Math.round(sec * FPS));
window.getAuditTelemetry = getAuditTelemetry;
window.TOTAL_FRAMES = TOTAL_FRAMES;
window.TOTAL_DURATION = TOTAL_DURATION;
window.FPS = FPS;
window.SHOTS = SHOTS;

seekToFrame(0);
window.SCENE_READY = true;

// --- INTERACTIVE LOCAL PREVIEW CONTROLS ---
if (!isRenderMode) {
  const playBtn = document.getElementById('playBtn');
  const scrubber = document.getElementById('scrubber');
  const timeLabel = document.getElementById('timeLabel');
  const shotBadge = document.getElementById('shotBadge');
  const langBtn = document.getElementById('langBtn');
  const capBtn = document.getElementById('capBtn');
  const guideBtn = document.getElementById('guideBtn');

  scrubber.max = String(TOTAL_FRAMES - 1);
  let playing = false;
  let curFrame = 0;
  let lastNow = performance.now();

  const updateUI = (shot) => {
    scrubber.value = String(Math.round(curFrame));
    timeLabel.textContent = `f${Math.round(curFrame)} (${(curFrame / FPS).toFixed(2)}s)`;
    if (shotBadge && shot) {
      shotBadge.textContent = `Shot ${shot.id}/26 [${shot.shotType}] • ${shot.zone}`;
    }
  };

  playBtn.addEventListener('click', () => {
    playing = !playing;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    lastNow = performance.now();
  });
  scrubber.addEventListener('input', () => {
    curFrame = Number(scrubber.value);
    updateUI(seekToFrame(curFrame));
  });
  langBtn.addEventListener('click', () => {
    captionLang = captionLang === 'en' ? 'tl' : 'en';
    langBtn.textContent = captionLang.toUpperCase();
    updateUI(seekToFrame(curFrame));
  });
  capBtn.addEventListener('click', () => {
    showCaptions = !showCaptions;
    capBtn.textContent = `Captions: ${showCaptions ? 'ON' : 'OFF'}`;
    updateUI(seekToFrame(curFrame));
  });
  guideBtn.addEventListener('click', () => {
    showSafeGuide = !showSafeGuide;
    guideBtn.textContent = `Safe: ${showSafeGuide ? 'ON' : 'OFF'}`;
    updateUI(seekToFrame(curFrame));
  });

  function loop(now) {
    requestAnimationFrame(loop);
    if (!playing) return;
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    curFrame = (curFrame + dt * FPS) % TOTAL_FRAMES;
    updateUI(seekToFrame(curFrame));
  }
  updateUI(getShotAtFrame(0));
  requestAnimationFrame(loop);
}
