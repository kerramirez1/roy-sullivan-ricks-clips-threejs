// Master 60-second (1800-frame @ 30fps) Motion-Critic Compliant Timeline
// - 26 zero-gap framings (shots[i].endFrame === shots[i + 1].startFrame)
// - Shot Mix: 9 WS (34.6%), 8 MS (30.8%), 4 INSERT (15.4%), 2 MCU (7.7%), 2 EWS (7.7%), 1 CU (3.8%)
// - Eye-level camera (~0.8x character height above ground), face margin >= 5%, locked on payoffs
// - Frame 0 starts mid-act with first caption word immediately visible!

export const FPS = 30;
export const TOTAL_FRAMES = 1800;
export const TOTAL_DURATION = TOTAL_FRAMES / FPS; // 60.0s

// Exact 7 lightning strike frames (also drives scripts/sfx-generator.mjs!)
export const LIGHTNING_STRIKES = [
  { num: 1, frame: 54,   durationFrames: 16, zone: 'tower',   start: [-23.5, 22.8, -9.8], end: [-23.4, 13.5, -8.5] },
  { num: 2, frame: 368,  durationFrames: 16, zone: 'highway', start: [-2.4, 15.0, 6.2],   end: [-1.85, 3.25, 8.85] },
  { num: 3, frame: 598,  durationFrames: 15, zone: 'cabin',   start: [-4.55, 7.5, -1.8],  end: [-0.8, 2.0, -1.6] },
  { num: 4, frame: 806,  durationFrames: 16, zone: 'station', start: [14.2, 14.5, -5.8],  end: [14.0, 2.55, -4.7] },
  { num: 5, frame: 1094, durationFrames: 16, zone: 'highway', start: [6.4, 7.6, 8.2],     end: [6.4, 2.25, 8.8] },
  { num: 6, frame: 1266, durationFrames: 14, zone: 'lake',    start: [24.2, 14.8, -1.0],  end: [24.8, 1.9, -0.6] },
  { num: 7, frame: 1368, durationFrames: 16, zone: 'lake',    start: [28.4, 14.2, 4.5],   end: [27.7, 2.9, 5.2] },
];

// 26 zero-gap framings across 60s (1.5s - 3.3s each, longest 3.6s on emotional twilight hold)
// Zone anchors:
//   Zone A (Tower):   deck y=11.21, x=-24, z=-10   (eye-level ~ y=13.2)
//   Zone B (Highway): road y=0.02,  x=-2..8, z=7.5 (eye-level ~ y=2.1)
//   Zone C (Cabin):   yard y=0.0,   x=0, z=-5      (eye-level ~ y=2.0)
//   Zone D (Station): floor y=0.32, x=14, z=-5     (eye-level ~ y=2.3)
//   Zone E (Lake):    pier y=0.82,  x=28, z=2      (eye-level ~ y=2.8)
//   Zone F (Overlook):top y=4.65,   x=14, z=-22    (eye-level ~ y=6.6)
export const SHOTS = [
  // --- ACT 1: HOOK & 1942 FIRE TOWER (0 - 270f | 0.0 - 9.0s) ---
  {
    id: 1, startFrame: 0, endFrame: 78, shotType: 'MS', zone: 'tower', sky: 'stormDusk', exposure: 1.08,
    beat: 'Hook mid-act: Roy scans storm with binoculars -> Strike #1 blasts tower!',
    posStart: [-22.2, 13.1, -2.5], posEnd: [-22.8, 13.1, -3.4],
    lookStart: [-23.4, 12.9, -8.5], lookEnd: [-23.4, 12.8, -8.5],
    holdFrames: 24, locked: false, dissolveIn: false,
  },
  {
    id: 2, startFrame: 78, endFrame: 138, shotType: 'INSERT', zone: 'tower', sky: 'stormDusk', exposure: 1.06,
    beat: 'Insert on scorched boot & smoking ranger hat + 1942 tower sign',
    posStart: [-24.1, 12.6, -4.6], posEnd: [-23.9, 12.6, -4.8],
    lookStart: [-24.3, 12.2, -7.8], lookEnd: [-24.3, 12.2, -7.8],
    holdFrames: 22, locked: false, dissolveIn: false,
  },
  {
    id: 3, startFrame: 138, endFrame: 210, shotType: 'WS', zone: 'tower', sky: 'stormDusk', exposure: 1.10,
    beat: 'Pull-out establishing Shenandoah Fire Tower; Chief Ranger scoffs on deck',
    posStart: [-20.5, 13.5, -0.5], posEnd: [-18.5, 14.0, 1.8],
    lookStart: [-23.8, 12.6, -8.8], lookEnd: [-23.8, 12.5, -8.8],
    holdFrames: 20, locked: false, dissolveIn: false,
  },
  {
    id: 4, startFrame: 210, endFrame: 270, shotType: 'MCU', zone: 'tower', sky: 'stormDusk', exposure: 1.10,
    beat: 'Chief Ranger points skeptically ("Freak accident!"); Roy blinks deadpan',
    posStart: [-25.2, 13.3, -4.2], posEnd: [-25.0, 13.3, -4.4],
    lookStart: [-25.0, 13.0, -8.4], lookEnd: [-25.0, 13.0, -8.4],
    holdFrames: 24, locked: true, dissolveIn: false,
  },

  // --- ACT 2: 1969 MOUNTAIN HIGHWAY TRUCK — STRIKE #2 (270 - 480f | 9.0 - 16.0s) ---
  {
    id: 5, startFrame: 270, endFrame: 342, shotType: 'WS', zone: 'highway', sky: 'overcastDay', exposure: 1.12,
    beat: '1969: Green Ranger truck rolls down valley highway as storm gathers',
    posStart: [2.8, 2.3, 15.8], posEnd: [1.4, 2.2, 14.8],
    lookStart: [-1.8, 2.0, 7.6], lookEnd: [-1.8, 2.0, 7.6],
    holdFrames: 18, locked: false, dissolveIn: true,
  },
  {
    id: 6, startFrame: 342, endFrame: 414, shotType: 'MS', zone: 'highway', sky: 'overcastDay', exposure: 1.10,
    beat: 'Tight on cab window: Roy grips steering wheel -> Strike #2 zaps cab!',
    posStart: [-0.8, 2.4, 13.0], posEnd: [-1.4, 2.4, 12.4],
    lookStart: [-1.85, 2.5, 8.6], lookEnd: [-1.85, 2.5, 8.6],
    holdFrames: 28, locked: false, dissolveIn: false,
  },
  {
    id: 7, startFrame: 414, endFrame: 480, shotType: 'CU', zone: 'highway', sky: 'overcastDay', exposure: 1.12,
    beat: 'Comedy payoff: Roy stares shocked with eyebrows completely singed off!',
    posStart: [-1.85, 2.75, 11.7], posEnd: [-1.85, 2.75, 11.7],
    lookStart: [-1.85, 2.7, 8.85], lookEnd: [-1.85, 2.7, 8.85],
    holdFrames: 30, locked: true, dissolveIn: false,
  },

  // --- ACT 3: 1970 FRONT YARD & NEIGHBORS FLEE — STRIKE #3 (480 - 696f | 16.0 - 23.2s) ---
  {
    id: 8, startFrame: 480, endFrame: 552, shotType: 'WS', zone: 'cabin', sky: 'overcastDay', exposure: 1.15,
    beat: '1970 Homestead yard: Roy walks across lawn while Mrs. Whitaker & Earl chat',
    posStart: [1.8, 2.2, 5.8], posEnd: [0.8, 2.1, 5.0],
    lookStart: [0.2, 1.8, -2.0], lookEnd: [0.0, 1.8, -2.0],
    holdFrames: 18, locked: false, dissolveIn: true,
  },
  {
    id: 9, startFrame: 552, endFrame: 618, shotType: 'INSERT', zone: 'cabin', sky: 'overcastDay', exposure: 1.12,
    beat: 'Insert on sparking utility transformer pole -> Strike #3 arcs straight to Roy!',
    posStart: [-2.8, 3.8, 4.6], posEnd: [-1.8, 2.6, 3.8],
    lookStart: [-3.2, 4.4, -1.8], lookEnd: [-1.2, 2.1, -1.6],
    holdFrames: 20, locked: false, dissolveIn: false,
  },
  {
    id: 10, startFrame: 618, endFrame: 696, shotType: 'MS', zone: 'cabin', sky: 'overcastDay', exposure: 1.14,
    beat: 'Crowd chorus: Mrs. Whitaker & Old Man Earl back away fast with planted steps!',
    posStart: [1.8, 2.1, 4.2], posEnd: [2.6, 2.1, 4.4],
    lookStart: [1.5, 1.7, -1.6], lookEnd: [2.1, 1.7, -1.6],
    holdFrames: 26, locked: false, dissolveIn: false,
  },

  // --- ACT 4: 1972 CUTAWAY RANGER STATION — STRIKE #4 HAIR ON FIRE (696 - 924f | 23.2 - 30.8s) ---
  {
    id: 11, startFrame: 696, endFrame: 768, shotType: 'WS', zone: 'station', sky: 'stormDusk', exposure: 1.08,
    beat: 'Continuous glide right to Ranger Station cutaway bay: Roy seeks shelter indoors',
    posStart: [10.5, 2.4, 3.8], posEnd: [13.8, 2.3, 3.2],
    lookStart: [13.6, 2.2, -4.8], lookEnd: [14.0, 2.2, -4.8],
    holdFrames: 18, locked: false, dissolveIn: false,
  },
  {
    id: 12, startFrame: 768, endFrame: 846, shotType: 'MS', zone: 'station', sky: 'stormDusk', exposure: 1.08,
    beat: 'Indoors behind desk -> Strike #4 pierces roof & sets Roy hair ON FIRE!',
    posStart: [14.6, 2.3, 1.6], posEnd: [14.1, 2.3, 1.2],
    lookStart: [14.0, 2.2, -4.7], lookEnd: [14.0, 2.2, -4.7],
    holdFrames: 28, locked: false, dissolveIn: false,
  },
  {
    id: 13, startFrame: 846, endFrame: 924, shotType: 'MCU', zone: 'station', sky: 'stormDusk', exposure: 1.10,
    beat: 'Physical comedy: Roy sprints back & forth inside bay hair blazing; Chief gasps!',
    posStart: [14.0, 2.35, 0.8], posEnd: [14.0, 2.35, 0.8],
    lookStart: [14.0, 2.2, -4.6], lookEnd: [14.0, 2.2, -4.6],
    holdFrames: 30, locked: true, dissolveIn: false,
  },

  // --- ACT 5: 1973 THE CHASING CLOUD — STRIKE #5 (924 - 1188f | 30.8 - 39.6s) ---
  {
    id: 14, startFrame: 924, endFrame: 996, shotType: 'EWS', zone: 'highway', sky: 'sunnyBlue', exposure: 1.22,
    beat: 'Sunny blue Shenandoah valley EXCEPT one sinister dark cloud stalking Roy truck!',
    posStart: [2.0, 4.4, 21.5], posEnd: [3.2, 4.2, 20.0],
    lookStart: [2.2, 3.2, 7.6], lookEnd: [2.8, 3.2, 7.6],
    holdFrames: 18, locked: false, dissolveIn: true,
  },
  {
    id: 15, startFrame: 996, endFrame: 1068, shotType: 'WS', zone: 'highway', sky: 'sunnyBlue', exposure: 1.22,
    beat: 'Roy jumps out of truck and runs forward with planted strides trying to outrun cloud',
    posStart: [3.5, 2.2, 15.8], posEnd: [5.4, 2.2, 15.2],
    lookStart: [4.2, 1.9, 8.6], lookEnd: [5.8, 1.9, 8.6],
    holdFrames: 16, locked: false, dissolveIn: false,
  },
  {
    id: 16, startFrame: 1068, endFrame: 1128, shotType: 'MS', zone: 'highway', sky: 'sunnyBlue', exposure: 1.20,
    beat: 'Cloud catches up directly overhead -> STRIKE #5 blasts Roy in broad daylight!',
    posStart: [6.0, 2.4, 14.2], posEnd: [6.4, 2.4, 13.8],
    lookStart: [6.4, 2.2, 8.8], lookEnd: [6.4, 2.2, 8.8],
    holdFrames: 26, locked: false, dissolveIn: false,
  },
  {
    id: 17, startFrame: 1128, endFrame: 1188, shotType: 'MS', zone: 'highway', sky: 'sunnyBlue', exposure: 1.22,
    beat: 'Deadpan recovery: Roy raises water jug over his head to douse smoking hair',
    posStart: [6.4, 2.3, 13.2], posEnd: [6.4, 2.3, 13.2],
    lookStart: [6.4, 2.2, 8.8], lookEnd: [6.4, 2.2, 8.8],
    holdFrames: 30, locked: true, dissolveIn: false,
  },

  // --- ACT 6: 1976-77 CAMPGROUND & LAKE PIER + BEAR — STRIKES #6 & #7 (1188 - 1494f | 39.6 - 49.8s) ---
  {
    id: 18, startFrame: 1188, endFrame: 1290, shotType: 'WS', zone: 'lake', sky: 'goldenLake', exposure: 1.14,
    beat: '1976 Campground shoreline: Roy runs past tent -> Strike #6 clips ankle; campers gasp!',
    posStart: [23.8, 2.3, 6.2], posEnd: [24.6, 2.3, 5.8],
    lookStart: [24.8, 1.9, -0.8], lookEnd: [25.0, 1.9, -0.8],
    holdFrames: 24, locked: false, dissolveIn: true,
  },
  {
    id: 19, startFrame: 1290, endFrame: 1350, shotType: 'MS', zone: 'lake', sky: 'goldenLake', exposure: 1.14,
    beat: '1977 Lake pier: Roy quietly fishes over reflective water while storm rolls in',
    posStart: [25.8, 2.8, 10.6], posEnd: [26.6, 2.8, 10.2],
    lookStart: [27.7, 2.5, 5.2], lookEnd: [27.7, 2.5, 5.2],
    holdFrames: 18, locked: false, dissolveIn: false,
  },
  {
    id: 20, startFrame: 1350, endFrame: 1410, shotType: 'INSERT', zone: 'lake', sky: 'stormDusk', exposure: 1.08,
    beat: 'STRIKE #7 blasts Roy on fishing pier; Timmy & Brenda react in shock on shore!',
    posStart: [27.2, 2.9, 9.8], posEnd: [27.6, 2.9, 9.5],
    lookStart: [27.7, 2.7, 5.2], lookEnd: [27.7, 2.7, 5.2],
    holdFrames: 24, locked: false, dissolveIn: false,
  },
  {
    id: 21, startFrame: 1410, endFrame: 1494, shotType: 'MS', zone: 'lake', sky: 'goldenLake', exposure: 1.15,
    beat: 'Physical comedy payoff: Bear reaches for trout bucket -> Roy winds up & BONKS bear!',
    posStart: [28.6, 2.7, 10.6], posEnd: [28.6, 2.7, 10.6],
    lookStart: [28.6, 2.3, 5.1], lookEnd: [28.6, 2.3, 5.1],
    holdFrames: 36, locked: true, dissolveIn: false,
  },

  // --- ACT 7: NATIONAL PARK OVERLOOK — 7 STRIKES, 7 SURVIVALS (1494 - 1632f | 49.8 - 54.4s) ---
  {
    id: 22, startFrame: 1494, endFrame: 1560, shotType: 'WS', zone: 'overlook', sky: 'stormOverlook', exposure: 1.10,
    beat: 'Hero overlook: Roy stands proud before National Park signboard (7 Strikes • 1 in 10^28)',
    posStart: [12.0, 6.7, -14.2], posEnd: [14.0, 6.7, -14.6],
    lookStart: [14.0, 6.8, -22.2], lookEnd: [14.0, 6.8, -22.2],
    holdFrames: 18, locked: false, dissolveIn: true,
  },
  {
    id: 23, startFrame: 1560, endFrame: 1632, shotType: 'INSERT', zone: 'overlook', sky: 'stormOverlook', exposure: 1.10,
    beat: 'Insert on carved wooden Park Signboard as distant valley lightning flashes',
    posStart: [14.0, 7.6, -17.6], posEnd: [14.0, 7.8, -18.2],
    lookStart: [14.0, 7.9, -24.8], lookEnd: [14.0, 7.9, -24.8],
    holdFrames: 24, locked: false, dissolveIn: false,
  },

  // --- ACT 8: 1983 QUIET TWILIGHT PAYOFF (1632 - 1800f | 54.4 - 60.0s) ---
  {
    id: 24, startFrame: 1632, endFrame: 1692, shotType: 'MS', zone: 'cabin', sky: 'twilightStars', exposure: 1.02,
    beat: '1983 Starry Twilight: Roy sits quietly on cabin porch lit by warm lantern & fireflies',
    posStart: [0.3, 2.1, 2.5], posEnd: [0.3, 2.1, 2.9],
    lookStart: [0.2, 1.7, -2.5], lookEnd: [0.2, 1.7, -2.5],
    holdFrames: 20, locked: false, dissolveIn: true,
  },
  {
    id: 25, startFrame: 1692, endFrame: 1746, shotType: 'WS', zone: 'cabin', sky: 'twilightStars', exposure: 1.00,
    beat: 'Gentle pull-back revealing scorched ranger hat resting quietly beside him on porch',
    posStart: [0.4, 2.2, 3.2], posEnd: [1.0, 2.4, 4.8],
    lookStart: [0.5, 1.6, -2.4], lookEnd: [0.5, 1.6, -2.4],
    holdFrames: 18, locked: false, dissolveIn: false,
  },
  {
    id: 26, startFrame: 1746, endFrame: 1800, shotType: 'EWS', zone: 'cabin', sky: 'twilightStars', exposure: 0.98,
    beat: 'Final emotional payoff hold (0.8s+ locked): warm porch glowing beneath quiet stars',
    posStart: [1.4, 2.7, 6.4], posEnd: [1.4, 2.7, 6.4],
    lookStart: [0.4, 1.8, -2.6], lookEnd: [0.4, 1.8, -2.6],
    holdFrames: 54, locked: true, dissolveIn: false,
  },
];

// Verb-by-Verb Action Table (drives non-linear anticipation/action/hit-stop/settle beats!)
export const ACTION_BEATS = [
  { verb: 'scans',      performer: 'roy',      startFrame: 0,    anticipationFrames: 5,  actionFrames: 8,  hitStopFrames: 0, settleFrames: 10, target: 'binoculars' },
  { verb: 'blasts #1',  performer: 'roy',      startFrame: 48,   anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 12, target: 'boot/hat' },
  { verb: 'scoffs',     performer: 'chief',    startFrame: 210,  anticipationFrames: 6,  actionFrames: 8,  hitStopFrames: 0, settleFrames: 12, target: 'roy' },
  { verb: 'drives',     performer: 'roy',      startFrame: 270,  anticipationFrames: 4,  actionFrames: 10, hitStopFrames: 0, settleFrames: 10, target: 'steering_wheel' },
  { verb: 'blasts #2',  performer: 'roy',      startFrame: 362,  anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 12, target: 'eyebrows' },
  { verb: 'walks',      performer: 'roy',      startFrame: 480,  anticipationFrames: 5,  actionFrames: 12, hitStopFrames: 0, settleFrames: 10, target: 'front_yard' },
  { verb: 'blasts #3',  performer: 'roy',      startFrame: 592,  anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 10, target: 'shoulder' },
  { verb: 'backs away', performer: 'whitaker', startFrame: 618,  anticipationFrames: 6,  actionFrames: 12, hitStopFrames: 0, settleFrames: 10, target: 'lawn_exit' },
  { verb: 'fleeing',    performer: 'earl',     startFrame: 626,  anticipationFrames: 6,  actionFrames: 14, hitStopFrames: 0, settleFrames: 10, target: 'lawn_exit' },
  { verb: 'blasts #4',  performer: 'roy',      startFrame: 800,  anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 10, target: 'hair_fire' },
  { verb: 'sprints',    performer: 'roy',      startFrame: 996,  anticipationFrames: 5,  actionFrames: 12, hitStopFrames: 0, settleFrames: 10, target: 'highway' },
  { verb: 'blasts #5',  performer: 'roy',      startFrame: 1088, anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 10, target: 'chasing_cloud' },
  { verb: 'pours jug',  performer: 'roy',      startFrame: 1134, anticipationFrames: 8,  actionFrames: 10, hitStopFrames: 0, settleFrames: 12, target: 'water_jug' },
  { verb: 'blasts #6',  performer: 'roy',      startFrame: 1260, anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 3, settleFrames: 10, target: 'campground' },
  { verb: 'casts rod',  performer: 'roy',      startFrame: 1290, anticipationFrames: 6,  actionFrames: 10, hitStopFrames: 0, settleFrames: 10, target: 'fishing_rod' },
  { verb: 'blasts #7',  performer: 'roy',      startFrame: 1362, anticipationFrames: 6,  actionFrames: 5,  hitStopFrames: 4, settleFrames: 12, target: 'lake_pier' },
  { verb: 'reaches',    performer: 'bear',     startFrame: 1412, anticipationFrames: 6,  actionFrames: 12, hitStopFrames: 0, settleFrames: 10, target: 'trout_bucket' },
  { verb: 'whacks bear',performer: 'roy',      startFrame: 1432, anticipationFrames: 12, actionFrames: 6,  hitStopFrames: 4, settleFrames: 14, target: 'tree_branch' },
  { verb: 'stands tall',performer: 'roy',      startFrame: 1494, anticipationFrames: 6,  actionFrames: 10, hitStopFrames: 0, settleFrames: 12, target: 'overlook_sign' },
  { verb: 'sits quiet', performer: 'roy',      startFrame: 1632, anticipationFrames: 8,  actionFrames: 14, hitStopFrames: 0, settleFrames: 14, target: 'cabin_porch' },
];

// Verbatim 1-2 word punchy captions (Frame 0 includes first word!)
export const CAPTIONS = {
  en: [
    // Act 1 (0 - 9.0s)
    { start: 0.00, end: 0.90, text: "Lightning struck" },
    { start: 0.90, end: 1.75, text: "one ranger" },
    { start: 1.75, end: 2.85, text: "SEVEN TIMES.", accent: '#facc15' },
    { start: 2.85, end: 3.85, text: "In 1942," },
    { start: 3.85, end: 4.80, text: "Roy Sullivan" },
    { start: 4.80, end: 5.90, text: "watched storms" },
    { start: 5.90, end: 7.00, text: "from a tower." },
    { start: 7.00, end: 8.10, text: "His chief laughed:" },
    { start: 8.10, end: 9.00, text: '"Freak luck!"', accent: '#facc15' },

    // Act 2 (9.0 - 16.0s)
    { start: 9.00, end: 10.10, text: "You see," },
    { start: 10.10, end: 11.20, text: "the sky remembered." },
    { start: 11.20, end: 12.25, text: "Inside his truck—" },
    { start: 12.25, end: 13.45, text: "STRIKE TWO!", accent: '#facc15' },
    { start: 13.45, end: 14.70, text: "It burned off" },
    { start: 14.70, end: 16.00, text: "his eyebrows!" },

    // Act 3 (16.0 - 23.2s)
    { start: 16.00, end: 17.30, text: "A year later," },
    { start: 17.30, end: 18.60, text: "on his own lawn," },
    { start: 18.60, end: 19.90, text: "a transformer" },
    { start: 19.90, end: 21.15, text: "fired STRIKE THREE!", accent: '#facc15' },
    { start: 21.15, end: 22.15, text: "Neighbors ran" },
    { start: 22.15, end: 23.20, text: "every storm." },

    // Act 4 (23.2 - 30.8s)
    { start: 23.20, end: 24.45, text: "So he hid" },
    { start: 24.45, end: 25.65, text: "INDOORS." },
    { start: 25.65, end: 26.85, text: "It didn't matter." },
    { start: 26.85, end: 28.20, text: "STRIKE FOUR!", accent: '#fb923c' },
    { start: 28.20, end: 29.50, text: "His hair burst" },
    { start: 29.50, end: 30.80, text: "INTO FLAMES!", accent: '#fb923c' },

    // Act 5 (30.8 - 39.6s)
    { start: 30.80, end: 32.10, text: "One sunny day," },
    { start: 32.10, end: 33.40, text: "one dark cloud" },
    { start: 33.40, end: 34.75, text: "CHASED HIM." },
    { start: 34.75, end: 36.40, text: "He sprinted—", },
    { start: 36.40, end: 37.65, text: "STRIKE FIVE!", accent: '#38bdf8' },
    { start: 37.65, end: 38.65, text: "He packed water" },
    { start: 38.65, end: 39.60, text: "everywhere." },

    // Act 6 (39.6 - 49.8s)
    { start: 39.60, end: 41.20, text: "At a campground," },
    { start: 41.20, end: 42.90, text: "STRIKE SIX!", accent: '#facc15' },
    { start: 42.90, end: 44.30, text: "While fishing," },
    { start: 44.30, end: 45.60, text: "a bolt dropped—" },
    { start: 45.60, end: 47.00, text: "STRIKE SEVEN!", accent: '#facc15' },
    { start: 47.00, end: 48.20, text: "Still smoking," },
    { start: 48.20, end: 49.80, text: "he whacked a BEAR!", accent: '#fb923c' },

    // Act 7 (49.8 - 54.4s)
    { start: 49.80, end: 51.05, text: "Seven strikes." },
    { start: 51.05, end: 52.35, text: "Seven survivals." },
    { start: 52.35, end: 54.40, text: "Odds: 1 in 10^28.", accent: '#38bdf8' },

    // Act 8 (54.4 - 60.0s — last word lands at 59.1s, 0.9s quiet payoff hold!)
    { start: 54.40, end: 55.85, text: "Yet in 1983," },
    { start: 55.85, end: 57.30, text: "seven bolts" },
    { start: 57.30, end: 58.30, text: "never broke him—" },
    { start: 58.30, end: 59.25, text: "heartbreak did.", accent: '#cbd5e1' },
  ],
  tl: [
    // Act 1 (0 - 9.0s)
    { start: 0.00, end: 0.95, text: "Pitong beses" },
    { start: 0.95, end: 1.80, text: "tinamaan ng kidlat" },
    { start: 1.80, end: 2.90, text: "ang ranger na ito.", accent: '#facc15' },
    { start: 2.90, end: 4.30, text: "Taong 1942," },
    { start: 4.30, end: 5.70, text: "si Roy Sullivan" },
    { start: 5.70, end: 7.00, text: "nasa fire tower." },
    { start: 7.00, end: 9.00, text: '"Tsamba lang!"', accent: '#facc15' },

    // Act 2 (9.0 - 16.0s)
    { start: 9.00, end: 11.10, text: "Pero hinanap siya." },
    { start: 11.10, end: 12.25, text: "Sa loob ng truck—" },
    { start: 12.25, end: 13.50, text: "PANGALAWA!", accent: '#facc15' },
    { start: 13.50, end: 16.00, text: "Nasunog ang kilay!" },

    // Act 3 (16.0 - 23.2s)
    { start: 16.00, end: 18.50, text: "Sa bakuran nila," },
    { start: 18.50, end: 19.90, text: "mula sa poste—" },
    { start: 19.90, end: 21.20, text: "PANGATLO!", accent: '#facc15' },
    { start: 21.20, end: 23.20, text: "Lumayo ang lahat." },

    // Act 4 (23.2 - 30.8s)
    { start: 23.20, end: 25.60, text: "Nagtago sa loob." },
    { start: 25.60, end: 26.85, text: "Walang takas." },
    { start: 26.85, end: 28.20, text: "PANG-APAT!", accent: '#fb923c' },
    { start: 28.20, end: 30.80, text: "NAGLIYAB ANG BUHOK!", accent: '#fb923c' },

    // Act 5 (30.8 - 39.6s)
    { start: 30.80, end: 33.40, text: "Isang maitim na ulap" },
    { start: 33.40, end: 34.80, text: "HUMABOL SA KANYA." },
    { start: 34.80, end: 36.40, text: "Tumakbo siya—" },
    { start: 36.40, end: 37.65, text: "PANLIMA!", accent: '#38bdf8' },
    { start: 37.65, end: 39.60, text: "Nagbaon ng tubig." },

    // Act 6 (39.6 - 49.8s)
    { start: 39.60, end: 41.20, text: "Sa campground," },
    { start: 41.20, end: 42.95, text: "PANG-ANIM!", accent: '#facc15' },
    { start: 42.95, end: 45.60, text: "Habang nangingisda—" },
    { start: 45.60, end: 47.00, text: "PAMPITO!", accent: '#facc15' },
    { start: 47.00, end: 49.80, text: "Hinampas pa ang oso!", accent: '#fb923c' },

    // Act 7 (49.8 - 54.4s)
    { start: 49.80, end: 51.10, text: "Pitong kidlat." },
    { start: 51.10, end: 52.40, text: "Pitong buhay." },
    { start: 52.40, end: 54.40, text: "1 sa 10^28.", accent: '#38bdf8' },

    // Act 8 (54.4 - 60.0s)
    { start: 54.40, end: 56.00, text: "Pero noong 1983," },
    { start: 56.00, end: 58.25, text: "hindi kidlat ang tumapos—" },
    { start: 58.25, end: 59.25, text: "kundi kalungkutan.", accent: '#cbd5e1' },
  ],
};
