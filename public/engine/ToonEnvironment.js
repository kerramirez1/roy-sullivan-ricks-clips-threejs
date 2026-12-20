// Persistent Textured 3D Shenandoah World (animation-skills compliant)
// All 6 zones live in ONE continuous 3D valley so the camera glides & reframes cleanly
// without disconnected teleport cuts:
//   Zone A (West Ridge, x=-24, y=4.0, z=-10): 1942 Fire Lookout Tower (Strike #1)
//   Zone B (Valley Highway, x=-8..10, y=0, z=7): 1969 Mountain Road & 3D Ranger Truck (Strike #2 & #5)
//   Zone C (Homestead Yard, x=0, y=0, z=-5): 1970 Front Yard, Cabin & Sparking Transformer (Strike #3 & 1983 Ending)
//   Zone D (Ranger Station Bay, x=14, y=0, z=-5): 1972 Open-Front Cutaway Station Interior (Strike #4)
//   Zone E (Campground & Lake Pier, x=28, y=0, z=2): 1976-77 Reflective Lake, Pier, Tent & Bear (Strikes #6 & #7)
//   Zone F (High Overlook Cliff, x=14, y=4.5, z=-22): National Park Signboard Overlooking Entire Valley

import * as THREE from 'three';
import { seededRand } from './motionMath.js';

const INK_HEX = 0x181527;

/**
 * Luminance-tinted procedural canvas texture generator with subtle mottle & bump grain
 * (ensures ZERO blank flat-colored surfaces!).
 */
function makeLuminanceTexture({
  type = 'wood',
  tint = '#7c5333',
  grain = '#4a311c',
  mottle = 0.08,
  repeat = [1, 1],
  size = 256,
}) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, size, size);

  // Subtle luminance mottle patches
  for (let i = 0; i < 65; i++) {
    const x = seededRand(i * 13 + 1) * size;
    const y = seededRand(i * 13 + 2) * size;
    const r = 10 + seededRand(i * 13 + 3) * 34;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(255,255,255,${mottle * 0.45})`
      : `rgba(18,16,30,${mottle * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = grain;
  if (type === 'wood') {
    ctx.lineWidth = 3;
    for (let y = 0; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 42; i++) {
      const y = (i * 11) % size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.33, y + 4, size * 0.66, y - 4, size, y);
      ctx.stroke();
    }
  } else if (type === 'shingles') {
    ctx.lineWidth = 2.5;
    for (let row = 0; row < 8; row++) {
      const y = row * (size / 8);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
      const offset = (row % 2) * 16;
      for (let x = offset; x < size; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + size / 8); ctx.stroke();
      }
    }
  } else if (type === 'stone') {
    ctx.lineWidth = 3;
    for (let i = 0; i < 28; i++) {
      const x = seededRand(i * 7 + 5) * size;
      const y = seededRand(i * 7 + 9) * size;
      const w = 26 + seededRand(i * 7 + 11) * 44;
      const h = 18 + seededRand(i * 7 + 17) * 28;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,15,25,0.10)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }
  } else if (type === 'ground3layer') {
    // 3-layer blended dual-scale meadow + soil + pebble speckles to break tiling!
    for (let i = 0; i < 180; i++) {
      const x = seededRand(i * 19 + 3) * size;
      const y = seededRand(i * 19 + 7) * size;
      const rad = 2 + seededRand(i * 19 + 11) * 14;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(62, 114, 52, 0.28)' :
        i % 3 === 1 ? 'rgba(104, 82, 54, 0.22)' :
        'rgba(180, 198, 120, 0.14)';
      ctx.beginPath();
      ctx.ellipse(x, y, rad * 1.4, rad * 0.8, seededRand(i * 5) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'road') {
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(seededRand(i * 3) * size, seededRand(i * 3 + 1) * size, 3, 3);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(14, 0, 7, size);
    ctx.fillRect(size - 21, 0, 7, size);
    ctx.fillStyle = '#facc15';
    for (let y = 10; y < size; y += 64) {
      ctx.fillRect(size * 0.5 - 5, y, 10, 34);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParkSignTexture(lines) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 384;
  const ctx = c.getContext('2d');
  // Textured routed park board
  ctx.fillStyle = '#4a2e19';
  ctx.fillRect(0, 0, 640, 384);
  ctx.strokeStyle = '#331e0f';
  ctx.lineWidth = 3;
  for (let y = 16; y < 384; y += 28) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
  }
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 604, 348);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, idx) => {
    ctx.fillStyle = line.color || '#fef08a';
    ctx.font = `900 ${line.size || 44}px "Arial Black", Impact, sans-serif`;
    ctx.fillText(line.text, 320, line.y || 95 + idx * 82);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePainterlySkyTexture(topHex, midHex, horizonHex, cloudAlpha = 0.35, stars = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1.0, horizonHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  if (stars) {
    for (let i = 0; i < 120; i++) {
      const sx = seededRand(i * 11 + 1) * 512;
      const sy = seededRand(i * 11 + 2) * 290;
      const sr = 0.8 + seededRand(i * 11 + 3) * 1.6;
      ctx.fillStyle = `rgba(255, 250, 230, ${0.4 + seededRand(i * 7) * 0.6})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Soft painterly cloud bands
  if (cloudAlpha > 0.02) {
    for (let i = 0; i < 24; i++) {
      const cx = seededRand(i * 17 + 4) * 512;
      const cy = 110 + seededRand(i * 17 + 8) * 220;
      const rx = 45 + seededRand(i * 17 + 12) * 85;
      const ry = 14 + seededRand(i * 17 + 16) * 24;
      ctx.fillStyle = `rgba(241, 245, 249, ${cloudAlpha * (0.4 + seededRand(i * 5) * 0.6)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Selective ink helper: adds inverted-hull outline on rounded hero props
 * OR crisp EdgesGeometry lines on architectural hero boxes.
 */
function addHeroInk(mesh, mode = 'edges', scaleExpand = 1.035) {
  if (mode === 'hull') {
    const hull = new THREE.Mesh(
      mesh.geometry,
      new THREE.MeshBasicMaterial({ color: INK_HEX, side: THREE.BackSide })
    );
    hull.scale.setScalar(scaleExpand);
    mesh.add(hull);
  } else {
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, 28),
      new THREE.LineBasicMaterial({ color: INK_HEX })
    );
    mesh.add(edges);
  }
  return mesh;
}

export function createStormCloud(scale = 1, dark = true) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: dark ? 0x334155 : 0xf1f5f9,
    roughness: 0.96,
    emissive: dark ? 0x161c2e : 0x1e293b,
    emissiveIntensity: dark ? 0.35 : 0.08,
  });
  const puffs = [
    [0, 0, 0, 2.0],
    [-1.85, -0.25, 0.35, 1.55],
    [1.95, -0.2, -0.2, 1.65],
    [-0.85, 0.7, -0.35, 1.4],
    [1.0, 0.62, 0.4, 1.38],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    m.position.set(x * scale, y * scale, z * scale);
    g.add(m);
  }
  return g;
}

export function createRangerTruck() {
  const truck = new THREE.Group();
  const bodyTex = makeLuminanceTexture({ type: 'stone', tint: '#3f6b3e', grain: '#2b4a2a', mottle: 0.06 });
  const greenMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.55, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.62,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.75 });

  const chassis = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.25, 2.5), greenMat), 'edges');
  chassis.position.set(0, 1.25, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  truck.add(chassis);

  const cab = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.38, 2.34), greenMat), 'edges');
  cab.position.set(0.15, 2.48, 0);
  cab.castShadow = true;
  truck.add(cab);

  // Glass (NO ink per Cartoon Shorts Kit rule!)
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.90, 2.02), glassMat);
  windshield.position.set(0.18, 2.50, 0);
  truck.add(windshield);

  // Steering wheel inside cab for physical grip contact
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), darkMat);
  steering.position.set(0.85, 2.15, 0.55);
  steering.rotation.y = Math.PI * 0.45;
  truck.add(steering);

  const bumper = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 2.62), chromeMat), 'edges');
  bumper.position.set(2.86, 0.92, 0);
  truck.add(bumper);

  // Emissive headlights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-0.85, 0.85].forEach((z) => {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), headMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(2.83, 1.35, z);
    truck.add(hl);
  });

  // 4 Hero Wheels with selective inverted-hull ink
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.44, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.47, 12);
  hubGeo.rotateX(Math.PI / 2);
  [
    [-1.75, 0.62, 1.24],
    [1.75, 0.62, 1.24],
    [-1.75, 0.62, -1.24],
    [1.75, 0.62, -1.24],
  ].forEach(([x, y, z]) => {
    const wg = new THREE.Group();
    const tire = addHeroInk(new THREE.Mesh(wheelGeo, darkMat), 'hull', 1.05);
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    wg.add(tire, hub);
    wg.position.set(x, y, z);
    truck.add(wg);
    wheels.push(wg);
  });

  truck.userData.wheels = wheels;
  return truck;
}

/**
 * Builds ONE persistent textured Shenandoah National Park world containing all 6 zones.
 */
export function buildPersistentShenandoahWorld(scene) {
  const root = new THREE.Group();

  // --- SPLIT SKY DOME (Painterly clouds + multiple lighting presets) ---
  const skyTextures = {
    stormDusk: makePainterlySkyTexture('#1e293b', '#334155', '#64748b', 0.35, false),
    overcastDay: makePainterlySkyTexture('#475569', '#64748b', '#94a3b8', 0.42, false),
    sunnyBlue: makePainterlySkyTexture('#1d4ed8', '#38bdf8', '#bae6fd', 0.38, false),
    goldenLake: makePainterlySkyTexture('#1e3a8a', '#3b82f6', '#fdba74', 0.32, false),
    stormOverlook: makePainterlySkyTexture('#1e1b4b', '#312e81', '#6366f1', 0.45, false),
    twilightStars: makePainterlySkyTexture('#090d1f', '#172042', '#312e81', 0.10, true),
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(145, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTextures.stormDusk, side: THREE.BackSide, fog: false })
  );
  root.add(skyDome);

  // --- STRICT ONE-SHADOW KEY LIGHT RULE ---
  // ONLY keyLight has castShadow = true! All fills & practicals have castShadow = false.
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
  keyLight.position.set(16, 28, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.03;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 95;
  const sd = 20;
  keyLight.shadow.camera.left = -sd;
  keyLight.shadow.camera.right = sd;
  keyLight.shadow.camera.top = sd;
  keyLight.shadow.camera.bottom = -sd;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // Soft cool sky/ground fill (<= 0.5x key, castShadow = false -> violet-blue shadows, never muddy brown!)
  const hemiFill = new THREE.HemisphereLight(0xc7d2fe, 0x3b3556, 0.85);
  scene.add(hemiFill);

  // Shared procedural textured materials (zero untextured flat colors!)
  const woodTex = makeLuminanceTexture({ type: 'wood', tint: '#7d5333', grain: '#4c301a', repeat: [2, 2] });
  const cabinWoodTex = makeLuminanceTexture({ type: 'wood', tint: '#8d5f3c', grain: '#57371f', repeat: [3, 2] });
  const darkWoodTex = makeLuminanceTexture({ type: 'wood', tint: '#5a3a22', grain: '#362112', repeat: [2, 2] });
  const shingleTex = makeLuminanceTexture({ type: 'shingles', tint: '#7f2424', grain: '#481313', repeat: [3, 3] });
  const stoneTex = makeLuminanceTexture({ type: 'stone', tint: '#646266', grain: '#3f3d44', repeat: [3, 2] });
  const groundTex = makeLuminanceTexture({ type: 'ground3layer', tint: '#3f7339', grain: '#2a4f25', repeat: [22, 22] });
  const roadTex = makeLuminanceTexture({ type: 'road', tint: '#334155', grain: '#1e293b', repeat: [1, 18] });

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
  const cabinMat = new THREE.MeshStandardMaterial({ map: cabinWoodTex, roughness: 0.86 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.90 });
  const shingleMat = new THREE.MeshStandardMaterial({ map: shingleTex, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92 });

  // --- 3-LAYER DUAL-SCALE DISPLACED TERRAIN (NO ink on ground!) ---
  const groundGeo = new THREE.PlaneGeometry(180, 140, 32, 24);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    // Keep acting strip (x: -16..34, z: -12..14) level at y=0 for planted-foot accuracy!
    const inFlat = gx > -16 && gx < 36 && gz > -12 && gz < 16;
    if (!inFlat) {
      const ridge = Math.max(0, Math.sin(gx * 0.08) * 2.2 + Math.cos(gz * 0.07) * 2.0) * 1.4;
      posAttr.setY(i, ridge);
    }
  }
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(
    groundGeo,
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 })
  );
  ground.position.set(6, -0.02, -4);
  ground.receiveShadow = true;
  root.add(ground);

  // Layered distant Blue Ridge mountain silhouettes (horizon never flat!)
  const mtnNearMat = new THREE.MeshStandardMaterial({ color: 0x2d4a5e, roughness: 0.96 });
  const mtnFarMat = new THREE.MeshStandardMaterial({ color: 0x253252, roughness: 0.96 });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 66 + (i % 3) * 14;
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(18 + (i % 4) * 5, 22 + (i % 3) * 11, 7),
      i % 2 === 0 ? mtnNearMat : mtnFarMat
    );
    m.position.set(8 + Math.cos(ang) * dist, 8, -4 + Math.sin(ang) * dist);
    root.add(m);
  }

  // --- INSTANCED PINE FOREST (Fast draw calls, NO ink on trees, sparse safe margins!) ---
  const treeCoords = [];
  for (let i = 0; i < 64; i++) {
    const tx = -42 + seededRand(i * 11 + 1) * 92;
    const tz = -34 + seededRand(i * 11 + 2) * 54;
    // Keep acting lanes, highway, cabin yard, and lake water clear of obstructing trunks!
    const nearRoad = Math.abs(tz - 7.5) < 5.2 && tx > -18 && tx < 24;
    const nearCabin = Math.abs(tx - 0) < 7.5 && Math.abs(tz + 3.5) < 6.5;
    const nearStation = Math.abs(tx - 14) < 7.0 && Math.abs(tz + 3.5) < 6.5;
    const nearLake = tx > 21 && tz > -6 && tz < 14;
    const nearTower = Math.abs(tx + 24) < 5.5 && Math.abs(tz + 10) < 5.5;
    const nearOverlook = Math.abs(tx - 14) < 7.0 && Math.abs(tz + 22) < 6.5;
    if (nearRoad || nearCabin || nearStation || nearLake || nearTower || nearOverlook) continue;
    treeCoords.push({ x: tx, z: tz, s: 0.85 + seededRand(i * 11 + 3) * 0.55, yaw: seededRand(i * 7) * Math.PI * 2 });
  }
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.28, 2.0, 7),
    darkWoodMat,
    treeCoords.length
  );
  const cone1Inst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.55, 2.5, 7),
    new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.88 }),
    treeCoords.length
  );
  const cone2Inst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.12, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x25693c, roughness: 0.88 }),
    treeCoords.length
  );
  const dummy = new THREE.Object3D();
  treeCoords.forEach((tc, idx) => {
    dummy.position.set(tc.x, 1.0 * tc.s, tc.z);
    dummy.rotation.set(0, tc.yaw, 0);
    dummy.scale.setScalar(tc.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tc.x, 2.4 * tc.s, tc.z);
    dummy.updateMatrix();
    cone1Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tc.x, 3.8 * tc.s, tc.z);
    dummy.updateMatrix();
    cone2Inst.setMatrixAt(idx, dummy.matrix);
  });
  trunkInst.castShadow = true;
  cone1Inst.castShadow = true;
  root.add(trunkInst, cone1Inst, cone2Inst);

  // =========================================================================
  // ZONE A: 1942 FIRE LOOKOUT TOWER ON WEST RIDGE (x = -24, z = -10)
  // =========================================================================
  const towerZone = new THREE.Group();
  towerZone.position.set(-24, 0, -10);

  const ridgeMound = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 11.5, 4.0, 12), stoneMat);
  ridgeMound.position.y = 2.0;
  ridgeMound.receiveShadow = true;
  towerZone.add(ridgeMound);

  // 4 timber legs from ridge (y=4.0) up to deck (y=11.0)
  [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([lx, lz]) => {
    const leg = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.2, 0.36), woodMat), 'edges');
    leg.position.set(lx, 7.5, lz);
    leg.castShadow = true;
    towerZone.add(leg);
  });
  const towerDeck = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.42, 6.2), woodMat), 'edges');
  towerDeck.position.y = 11.0;
  towerDeck.receiveShadow = true;
  towerDeck.castShadow = true;
  towerZone.add(towerDeck);

  // Railings
  [
    [0, 11.95, 2.98, 6.2, 0.15, 0.15],
    [0, 11.95, -2.98, 6.2, 0.15, 0.15],
    [2.98, 11.95, 0, 0.15, 0.15, 6.2],
    [-2.98, 11.95, 0, 0.15, 0.15, 6.2],
  ].forEach(([x, y, z, w, h, d]) => {
    const r = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), darkWoodMat), 'edges');
    r.position.set(x, y, z);
    towerZone.add(r);
  });

  const towerCabin = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.9, 2.6), cabinMat), 'edges');
  towerCabin.position.set(0, 12.65, -1.3);
  towerCabin.castShadow = true;
  towerZone.add(towerCabin);

  const towerRoof = addHeroInk(new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.7, 4), shingleMat), 'edges');
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.position.set(0, 14.95, -1.3);
  towerZone.add(towerRoof);

  const lightningRod = addHeroInk(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.08, 2.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    ),
    'hull', 1.15
  );
  lightningRod.position.set(0, 16.5, -1.3);
  towerZone.add(lightningRod);

  // Physical routed wooden tower plaque
  const towerSign = addHeroInk(
    new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.0, 0.12),
      new THREE.MeshStandardMaterial({
        map: makeParkSignTexture([
          { text: 'SHENANDOAH TOWER', size: 34, y: 120, color: '#fef08a' },
          { text: 'EST. 1942', size: 48, y: 245, color: '#ffffff' },
        ]),
      })
    ),
    'edges'
  );
  towerSign.position.set(-1.6, 12.0, 3.08);
  towerZone.add(towerSign);

  const towerCloud = createStormCloud(1.65, true);
  towerCloud.position.set(0.5, 22.5, 0);
  towerZone.add(towerCloud);
  root.add(towerZone);

  // =========================================================================
  // ZONE B: VALLEY MOUNTAIN HIGHWAY + 3D RANGER TRUCK (z = 7.5)
  // =========================================================================
  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 54),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.84 })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.rotation.z = Math.PI / 2;
  roadMesh.position.set(2, 0.02, 7.5);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  const rangerTruck = createRangerTruck();
  rangerTruck.position.set(-2, 0.02, 7.5);
  root.add(rangerTruck);

  const chasingCloud = createStormCloud(1.35, true);
  chasingCloud.position.set(0, 8.2, 6.8);
  chasingCloud.visible = false;
  root.add(chasingCloud);

  // =========================================================================
  // ZONE C: RANGER HOMESTEAD CABIN & FRONT YARD (x = 0, z = -5)
  // =========================================================================
  const cabinZone = new THREE.Group();
  cabinZone.position.set(0, 0, -5);

  const cabinWalls = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 5.4), cabinMat), 'edges');
  cabinWalls.position.set(0, 2.2, -1.6);
  cabinWalls.castShadow = true;
  cabinWalls.receiveShadow = true;
  cabinZone.add(cabinWalls);

  const cabinRoof = addHeroInk(new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.5, 4), shingleMat), 'edges');
  cabinRoof.rotation.y = Math.PI / 4;
  cabinRoof.position.set(0, 5.65, -1.6);
  cabinZone.add(cabinRoof);

  const porch = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.36, 2.4), woodMat), 'edges');
  porch.position.set(0, 0.18, 2.3);
  porch.receiveShadow = true;
  cabinZone.add(porch);

  const cabinWin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.45),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  cabinWin.position.set(-1.9, 2.55, 1.12);
  cabinZone.add(cabinWin);

  const cabinDoor = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 0.16), darkWoodMat), 'edges');
  cabinDoor.position.set(1.1, 1.38, 1.12);
  cabinZone.add(cabinDoor);

  // Utility transformer pole (Strike #3 jumped from nearby transformer!)
  const pole = addHeroInk(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 9.2, 8), darkWoodMat), 'edges');
  pole.position.set(-5.2, 4.6, 3.2);
  pole.castShadow = true;
  cabinZone.add(pole);

  const transformer = addHeroInk(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 1.25, 12),
      new THREE.MeshStandardMaterial({ map: stoneTex, color: 0x94a3b8, metalness: 0.45, roughness: 0.45 })
    ),
    'hull', 1.05
  );
  transformer.position.set(-4.55, 7.4, 3.2);
  cabinZone.add(transformer);

  // Practical warm porch lantern (castShadow = false per one-shadow rule!)
  const porchLantern = new THREE.PointLight(0xfbbf24, 1.8, 13);
  porchLantern.position.set(-1.6, 3.1, 2.7);
  porchLantern.castShadow = false;
  cabinZone.add(porchLantern);

  // Scorched ranger hat resting on porch for 1983 Twilight Payoff
  const porchHat = new THREE.Group();
  const hBrim = addHeroInk(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 14), woodMat), 'hull', 1.06);
  const hCrown = addHeroInk(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.32, 12), woodMat), 'hull', 1.06);
  hCrown.position.y = 0.17;
  porchHat.add(hBrim, hCrown);
  porchHat.position.set(1.45, 0.40, 2.55);
  porchHat.visible = false;
  cabinZone.add(porchHat);

  root.add(cabinZone);

  // =========================================================================
  // ZONE D: 1972 CUTAWAY RANGER STATION INTERIOR BAY (x = 14, z = -5)
  // =========================================================================
  const stationZone = new THREE.Group();
  stationZone.position.set(14, 0, -5);

  const stFloor = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 5.4), woodMat), 'edges');
  stFloor.position.set(0, 0.16, 0);
  stFloor.receiveShadow = true;
  stationZone.add(stFloor);

  // Open-front cutaway walls so camera sees right inside!
  const backWall = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 0.35), cabinMat), 'edges');
  backWall.position.set(0, 2.36, -2.55);
  backWall.receiveShadow = true;
  stationZone.add(backWall);

  [-3.65, 3.65].forEach((wx) => {
    const sw = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.4, 5.2), cabinMat), 'edges');
    sw.position.set(wx, 2.36, 0);
    sw.castShadow = true;
    stationZone.add(sw);
  });

  const stRoof = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 6.0), shingleMat), 'edges');
  stRoof.position.set(0, 4.72, 0);
  stationZone.add(stRoof);

  // Station wooden desk + Shenandoah wall map + hanging ceiling bulb
  const desk = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.15), darkWoodMat), 'edges');
  desk.position.set(-1.4, 0.85, -1.1);
  desk.castShadow = true;
  stationZone.add(desk);

  const wallSign = addHeroInk(
    new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.25, 0.14),
      new THREE.MeshStandardMaterial({
        map: makeParkSignTexture([
          { text: 'RANGER STATION', size: 40, y: 135, color: '#fef08a' },
          { text: '1972 • STRIKE #4', size: 38, y: 245, color: '#ffffff' },
        ]),
      })
    ),
    'edges'
  );
  wallSign.position.set(0, 5.35, 2.9);
  stationZone.add(wallSign);

  const stationLamp = new THREE.PointLight(0xfde68a, 2.2, 12);
  stationLamp.position.set(0, 3.9, 0);
  stationLamp.castShadow = false;
  stationZone.add(stationLamp);

  root.add(stationZone);

  // =========================================================================
  // ZONE E: 1976-77 CAMPGROUND & REFLECTIVE LAKE PIER (x = 28, z = 2)
  // =========================================================================
  const lakeZone = new THREE.Group();
  lakeZone.position.set(28, 0, 2);

  // Reflective lake water (NO ink on water!)
  const lakeWater = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.16,
      metalness: 0.45,
    })
  );
  lakeWater.rotation.x = -Math.PI / 2;
  lakeWater.position.set(3.5, 0.04, 2.5);
  lakeWater.receiveShadow = true;
  lakeZone.add(lakeWater);

  // Textured wooden fishing pier
  const pierDeck = addHeroInk(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.34, 9.2), woodMat), 'edges');
  pierDeck.position.set(0, 0.65, 1.5);
  pierDeck.receiveShadow = true;
  pierDeck.castShadow = true;
  lakeZone.add(pierDeck);

  [-1.85, 1.85].forEach((px) => {
    [-2.5, 1.5, 5.4].forEach((pz) => {
      const pile = addHeroInk(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.6, 8), darkWoodMat), 'edges');
      pile.position.set(px, 0.1, pz);
      lakeZone.add(pile);
    });
  });

  // Silver trout bucket on pier (Bear's target!)
  const bucket = addHeroInk(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.25, 0.56, 12),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.3 })
    ),
    'hull', 1.06
  );
  bucket.position.set(1.25, 1.10, 4.2);
  lakeZone.add(bucket);

  // Campground tent on shoreline (Strike #6)
  const tentMat = new THREE.MeshStandardMaterial({
    map: makeLuminanceTexture({ type: 'stone', tint: '#d97706', grain: '#92400e', mottle: 0.08 }),
    roughness: 0.88,
  });
  const tent = addHeroInk(new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.3, 4), tentMat), 'edges');
  tent.rotation.y = Math.PI / 4;
  tent.position.set(-4.5, 1.15, -3.2);
  tent.castShadow = true;
  lakeZone.add(tent);

  const lakeCloud = createStormCloud(1.65, true);
  lakeCloud.position.set(0.5, 14.2, 2.5);
  lakeZone.add(lakeCloud);

  root.add(lakeZone);

  // =========================================================================
  // ZONE F: HIGH RIDGE OVERLOOK SIGNBOARD (x = 14, y = 4.5, z = -22)
  // =========================================================================
  const overlookZone = new THREE.Group();
  overlookZone.position.set(14, 0, -22);

  const cliffRock = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 10.5, 4.5, 10), stoneMat);
  cliffRock.position.y = 2.25;
  cliffRock.receiveShadow = true;
  overlookZone.add(cliffRock);

  const overlookGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 6.9, 0.3, 10),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94 })
  );
  overlookGrass.position.y = 4.5;
  overlookGrass.receiveShadow = true;
  overlookZone.add(overlookGrass);

  [-2.2, 2.2].forEach((px) => {
    const post = addHeroInk(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.8, 8), darkWoodMat), 'edges');
    post.position.set(px, 6.7, -2.8);
    overlookZone.add(post);
  });

  const oddsBoard = addHeroInk(
    new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.95, 0.24),
      new THREE.MeshStandardMaterial({
        map: makeParkSignTexture([
          { text: 'ROY SULLIVAN', size: 46, y: 88, color: '#ffffff' },
          { text: '7 STRIKES • 7 SURVIVALS', size: 38, y: 186, color: '#facc15' },
          { text: 'ODDS: 1 IN 10^28', size: 44, y: 286, color: '#38bdf8' },
        ]),
      })
    ),
    'edges'
  );
  oddsBoard.position.set(0, 8.15, -2.8);
  oddsBoard.castShadow = true;
  overlookZone.add(oddsBoard);

  root.add(overlookZone);
  scene.add(root);

  return {
    root,
    skyDome,
    skyTextures,
    keyLight,
    hemiFill,
    roadTex,
    rangerTruck,
    chasingCloud,
    towerCloud,
    lakeCloud,
    porchLantern,
    porchHat,
    stationLamp,
  };
}
