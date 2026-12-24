// world-data.js — biomes, settlements, landmarks, roads, quests, contracts.
// Pure data; everything deterministic from the world seed.

var HD = window.HD || (window.HD = {});

(function () {
  var BIOME_FOREST = 0;
  var BIOME_MEADOW = 1;
  var BIOME_DESERT = 2;
  var BIOME_SNOW = 3;
  var BIOME_COAST = 4;

  // Saturated palettes per biome: grass, foliage, rock, sand/water tint.
  HD.BIOMES = {
    0: { name: 'Emerald Pine Forest', id: 'forest', color: 0x2e7d32, deep: 0x1b5e20, rock: 0x5d6d4e, water: 0x1a5f7a, fog: 0x8fbc8f, heightBias: 0.2 },
    1: { name: 'Golden Meadow', id: 'meadow', color: 0x9acc65, deep: 0x7cb342, rock: 0x8d6e63, water: 0x26a69a, fog: 0xffecb3, heightBias: -0.2 },
    2: { name: 'Amber Desert', id: 'desert', color: 0xA04000, deep: 0xA04000, rock: 0x795548, water: 0xffab00, fog: 0xffecb3, heightBias: 0.0 },
    3: { name: 'Snow Mountains', id: 'snow', color: 0xeceff1, deep: 0xcfd8dc, rock: 0x78909c, water: 0x90caf9, fog: 0xeceff1, heightBias: 0.9 },
    4: { name: 'Turquoise Coast', id: 'coast', color: 0x80deea, deep: 0x4dd0e1, rock: 0x607d8b, water: 0x00bcd4, fog: 0xb2ebf2, heightBias: -0.4 },
  };

  HD.BIOME_IDS = ['forest', 'meadow', 'desert', 'snow', 'coast'];

  // Vegetation + prop density per biome.
  HD.PROPS = {
    forest: { trees: 0.0018, pines: 0.0022, rocks: 0.0006, flowers: 0.0012, grass: 0.02 },
    meadow: { trees: 0.0006, pines: 0.0002, rocks: 0.0003, flowers: 0.0035, grass: 0.03 },
    desert: { trees: 0.0, pines: 0.0, rocks: 0.0015, flowers: 0.0, grass: 0.002, cacti: 0.001 },
    snow: { trees: 0.0004, pines: 0.001, rocks: 0.001, flowers: 0.0, grass: 0.004 },
    coast: { trees: 0.0008, pines: 0.0, rocks: 0.0012, flowers: 0.001, grass: 0.015, reeds: 0.003 },
  };

  // Settlements: name, position, biome, roof colour, economy, distinct architecture.
  HD.SETTLEMENTS = [
    { name: 'Marlowe Homestead', pos: [-650, 0, -400], biome: 1, roof: 0xff9800, economy: 'farming', building: 'windmill' },
    { name: 'Pinehollow Camp', pos: [600, 20, 700], biome: 0, roof: 0x37474f, economy: 'lumber', building: 'sawmill' },
    { name: 'Sunscorch Post', pos: [1350, 10, -1250], biome: 2, roof: 0xff6f00, economy: 'trade', building: 'tents' },
    { name: 'Frostvein Mine', pos: [-900, 140, 1100], biome: 3, roof: 0x455a64, economy: 'mining', building: 'chimneys' },
    { name: 'Saltmere Port', pos: [-1400, 0, -1150], biome: 4, roof: 0x00acc1, economy: 'fishing', building: 'docks' },
    { name: 'Aurel Shrine Town', pos: [300, 180, -700], biome: 3, roof: 0x7e57c2, economy: 'faith', building: 'bell tower' },
  ];

  // Named landmarks visible from afar, each with a soft light pillar.
  HD.LANDMARKS = [
    { name: 'Dawn Bell Tower', pos: [300, 180, -700], type: 'shrine', color: 0xffd54f },
    { name: 'Windmill of Bells', pos: [-650, 40, -400], type: 'village', color: 0xffb300 },
    { name: 'Sunspire Lighthouse', pos: [-1520, 30, -1100], type: 'coast', color: 0xffd54f },
    { name: 'Observatory Dome', pos: [-700, 200, 1150], type: 'shrine', color: 0x9575cd },
    { name: 'Waterfall Shrine', pos: [-200, 60, 900], type: 'shrine', color: 0x4fc3f7 },
    { name: 'Sky Shrine Arena', pos: [450, 260, -650], type: 'arena', color: 0xe1bee7 },
    { name: 'Old Stone Ruins', pos: [1250, 60, -950], type: 'ruin', color: 0x795548 },
    { name: 'Ferry Dock', pos: [-1300, 5, -1200], type: 'port', color: 0x4db6ac },
  ];

  // The paved golden route connecting the settlements (polyline of waypoints).
  HD.GOLDEN_ROUTE = [
    [-1400, 0, -1150], [-900, 10, -900], [-650, 20, -400], [100, 60, -100],
    [300, 150, -600], [450, 260, -650], [700, 90, -400], [1350, 15, -1250],
  ];

  // River: runs from snow peaks through forest and meadow to lake and sea.
  HD.RIVER = [
    [-850, 150, 1200], [-400, 90, 700], [0, 40, 300], [-600, 10, -500], [-1350, 2, -1100],
  ];

  // Dirt paths connecting near settlements (segments).
  HD.DIRT_PATHS = [
    [[-650, 0, -400], [0, 40, 300]],
    [[-400, 90, 700], [-200, 60, 900]],
    [[1350, 10, -1250], [1100, 30, -900]],
    [[-1400, 0, -1150], [-1000, 5, -900]],
  ];

  // Cave mouths: dark arch openings in rock, treasure inside entrance.
  HD.CAVES = [
    { pos: [-300, 45, 850], radius: 14, depth: 40 },
    { pos: [1050, 35, -750], radius: 12, depth: 35 },
  ];

  // Enemy camps / points of interest.
  HD.CAMPS = [
    { name: 'Bandit Hollow', pos: [500, 10, 500], type: 'bandit' },
    { name: 'Dune Raiders', pos: [1200, 15, -1050], type: 'bandit' },
    { name: 'Frost Camp', pos: [-1050, 160, 1000], type: 'bandit' },
  ];

  // --- Main story: eight chapters, ringing the Eight Bells of Aurel ---
  HD.CHAPTERS = [
    { id: 1, title: 'The Dawn Bell', zone: 'meadow', task: 'Rise at the Windmill of Bells and ring the dawn bell.', bell: 'Windmill of Bells' },
    { id: 2, title: 'Pinehollow Pledge', zone: 'forest', task: 'Clear the bandit camp at Pinehollow and speak the camp elder.', bell: 'Observatory Dome' },
    { id: 3, title: 'Crossing the Water', zone: 'coast', task: 'Cross the river at Saltmere and meet the ferry captain.', bell: 'Sunspire Lighthouse' },
    { id: 4, title: 'Ember Wastes', zone: 'desert', task: 'Enter Sunscorch Post and learn the golem\'s weakness.', bell: 'Old Stone Ruins' },
    { id: 5, title: 'Frostvein Depths', zone: 'snow', task: 'Survive Frostvein Mine and wake the bell of winter.', bell: 'Frostvein Mine' },
    { id: 6, title: 'Waterfall Vigil', zone: 'forest', task: 'Climb to the Waterfall Shrine and ring its bell at high noon.', bell: 'Waterfall Shrine' },
    { id: 7, title: 'The Sky Approach', zone: 'snow', task: 'Ascend to the Sky Shrine arena beyond the snow peaks.', bell: 'Sky Shrine Arena' },
    { id: 8, title: 'The Eight Bells', zone: 'arena', task: 'Face the Gloom Warden and choose the dawn or the drift.', bell: 'Dawn Bell Tower' },
  ];

  // Sanity: ensure all chapter strings are proper assignments (defensive, no accidental typos at runtime).
  HD.CHAPTERS.forEach(function (c) {
    if (typeof c.task !== 'string') c.task = 'Reach the ' + c.bell + '.';
  });

  // Procedural side contracts from notice boards.
  HD.CONTRACT_TYPES = ['hunt', 'deliver', 'protect', 'fetch'];

  HD.DEFAULT_SEED = 7;
})();
