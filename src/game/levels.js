const GAME_MODES = {
  random: {
    alphabet: 'abcdefghijklmnopqrstuvwxyz',
    getLevels() {
      return splitIntoLevels(shuffleArray([...'abcdefghijklmnopqrstuvwxyz']), 4);
    },
  },
  sequential: {
    alphabet: 'abcdefghijklmnopqrstuvwxyz',
    levels: [
      ['g','f','e','d','c','b','a'],
      ['h','i','j','k','l','m','n'],
      ['u','t','s','r','q','p','o'],
      ['v','w','x','y','z'],
    ],
  },
  qwerty: {
    alphabet: 'abcdefghijklmnopqrstuvwxyz',
    getLevels() {
      const order = ['q','w','e','r','t','y','u','i','o','p','a','s','d','f','g','h','j','k','l','z','x','c','v','b','n','m'];
      return splitIntoLevels(shuffleArray([...order]), 4);
    },
  },
  lithuanian: {
    alphabet: 'ąčęėįšųūž',
    getLevels() {
      const letters = shuffleArray(['ą','č','ę','ė','į','š','ų','ū','ž']);
      return [letters.slice(0, 5), letters.slice(5)];
    },
  },
};

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function splitIntoLevels(arr, count) {
  const size = Math.min(count, arr.length);
  const base = Math.floor(arr.length / size);
  const remainder = arr.length % size;
  const result = [];
  let offset = 0;
  for (let i = 0; i < size; i++) {
    const length = base + (i < remainder ? 1 : 0);
    result.push(arr.slice(offset, offset + length));
    offset += length;
  }
  return result;
}

// ─── Level data (built from current mode) ───

const LEVEL_TEMPLATES = [
  { acornX: 1380, acornSpacing: 160, acornY: 170, sqYOffset: 450, sqXOffset: 0, mirror: false },
  { acornX: 1380, acornSpacing: 160, acornY: 200, sqYOffset: 450, sqXOffset: 0, mirror: true },
  { acornX: 1380, acornSpacing: 160, acornY: 200, sqYOffset: 550, sqXOffset: 0, mirror: false },
  { acornX: 1150, acornSpacing: 160, acornY: 200, sqYOffset: 550, sqXOffset: 0, mirror: true },
];
const LEVEL_ART_FILE = {
  frost:'christmas/frostberry_oak-day-snow.jpg', lantern:'christmas/moonlit_hollow-night-snow.jpg', pumpkin:'pumpkin-hollow/pumpkin_hollow-twilight-clear.jpg',
  'winter-dawn':'christmas/frosty_dawn-morning-snow.jpg', 'winter-village':'christmas/christmas_village-twilight-snow.jpg',
  'winter-cabin':'christmas/lantern_cabin-evening-snow.jpg',
  spring:'cherry_blossom-day-clear.jpg', summer:'linden-dawn-clear.jpg', autumn:'beech-sunset-clear.jpg',
  rain:'stormy_hollow-night-rain.jpg', moon:'firefly_moon-night-clear.jpg', 'pink-sun':'christmas/rosegold_frost-sunset-snow.jpg',
  'pink-rose':'weeping_cherry-dawn-clear.jpg', 'halloween-fog':'pumpkin-hollow/crooked_tree-twilight-clear.jpg',
  'halloween-rain':'black_willow-night-rain.jpg', 'halloween-night':'pumpkin-hollow/gnarled_tree-night-clear.jpg',
  'halloween-morning':'pumpkin-hollow/misty_morning-morning-clear.jpg'
};

// Artwork and geometry travel together when a route changes.
const TREES = Object.fromEntries(LEVEL_TEMPLATES.map((layout, i) => [
  'oak'+i, {...layout, name:['Meadow Oak','Golden Oak','Autumn Canopy','Lakeside Oak'][i], family:['Meadow Oak','Golden Oak','Autumn Canopy','Lakeside Oak'][i], file:['meadow_oak-day-clear.jpg','golden_oak-day-clear.jpg','autumn_canopy-day-clear.jpg','japanese_black_pine-night-clear.jpg'][i]}
]));
// Every pose in a skin shares one ground point: the midpoint between Pip's feet.
const PIP_GROUND_ANCHOR_Y = 110;
const PIP_GROUND_ANCHOR_X_RATIO = {classic:.38,christmas:.41};

for (const [id,name,perch,mirror] of [
  ['frost','Frostberry Oak',690,false], ['lantern','Moonlit Hollow',670,true], ['pumpkin','Pumpkin Hollow',710,false]
]) {
  TREES[id] = {name,family:name,file:LEVEL_ART_FILE[id] || id+'.jpg', acornX:1290,acornSpacing:160,acornY:160,sqYOffset:perch-160-PIP_GROUND_ANCHOR_Y,sqXOffset:0,mirror};
}
for (const [id, name] of [
  ['winter-dawn', 'Frosty Dawn'], ['winter-village', 'Christmas Village'],
  ['winter-cabin', 'Lantern Cabin'], ['spring', 'Blossom Grove'],
  ['summer', 'Summer Canopy'], ['autumn', 'Autumn Glow'],
  ['rain', 'Stormy Hollow'], ['moon', 'Firefly Moon'],
  ['pink-sun', 'Rosegold Frost'], ['pink-rose', 'Pink Birch']
]) {
  TREES[id] = {name, family:name, file: LEVEL_ART_FILE[id] || id + '.jpg', acornX:1290, acornSpacing:160,
    acornY:160, sqYOffset:420, sqXOffset:0, mirror:false};
}
TREES.oak0.perch = [[0,690],[400,700],[800,710],[1200,710],[1600,600]];
TREES.oak1.perch = [[0,720],[400,710],[800,690],[1200,720],[1600,720]];
TREES.oak2.perch = [[0,690],[180,690],[320,740],[460,725],[600,755],[750,735],[900,695],[1050,705],[1200,710],[1350,680],[1450,650],[1600,650]];
TREES.oak3.perch = [[0,740],[400,760],[800,770],[1200,780],[1600,720]];
// Trace the walkable surface in each illustrated scene.
TREES.frost.perch = [[0, 665], [300, 650], [800, 665], [1200, 665], [1600, 590]];
TREES.pumpkin.perch = [[0,730],[200,725],[400,700],[520,703],[700,730],[850,728],[1050,705],[1200,710],[1350,730],[1500,700],[1600,680]];
TREES['winter-dawn'].perch = [[0,710],[200,710],[350,708],[500,710],[700,730],[850,718],[1050,738],[1200,730],[1400,700],[1600,690]];
// Trace the top of the snowy branch so Pip stays grounded across the village.
TREES['winter-village'].perch = [[0, 695], [300, 687], [800, 700], [1200, 711], [1400, 699], [1600, 635]];
// Perch heights use the 1600 × 900 canvas and follow the illustrated snow line.
TREES['pink-sun'].perch = [[0, 680], [400, 610], [800, 700], [1200, 680], [1600, 620]];
TREES['pink-rose'].perch = [[0, 720], [400, 670], [800, 730], [1200, 680], [1600, 630]];
// Optional scene-wide foot-height correction in canvas pixels (negative = up).
// Example: TREES['winter-village'].squirrelOffsetY = -12;
// Each scene has a fixed time and weather. Variants reuse the artwork and geometry.
const WINTER_IDS = ['frost', 'lantern', 'winter-dawn', 'winter-village',
  'winter-cabin', 'pink-sun', 'oak0-day-snow', 'summer-day-snow', 'crystal-fir'];
const HALLOWEEN_IDS = ['pumpkin', 'halloween-fog', 'halloween-night', 'halloween-morning', 'dead-oak'];
for (const [id, name, condition] of [
  ['halloween-fog', 'Foggy Hollow', 'clear'], ['halloween-rain', 'Rainy Hollow', 'rain'],
  ['halloween-night', 'Midnight Hollow', 'clear'], ['halloween-morning', 'Misty Morning', 'clear']
]) {
  TREES[id] = {name, family:name, file:LEVEL_ART_FILE[id], acornX:1290, acornSpacing:160, acornY:160,
    sqYOffset:420, sqXOffset:0, weather:condition, mirror:false};
}
const SCENE_TIME = {
  oak0:'Day', oak1:'Day', oak2:'Day', oak3:'Sunset', frost:'Day',
  lantern:'Night', pumpkin:'Twilight', 'winter-dawn':'Morning',
  'winter-village':'Twilight',
  'winter-cabin':'Evening', spring:'Day', summer:'Day', autumn:'Evening',
  rain:'Night', moon:'Night', 'pink-sun':'Sunset', 'pink-rose':'Dawn',
  'halloween-fog':'Twilight', 'halloween-rain':'Night', 'halloween-night':'Night',
  'halloween-morning':'Morning'
};
for (const [baseId, condition] of [['oak0','snow'], ['oak0','rain'], ['spring','rain'], ['summer','snow']]) {
  const base = TREES[baseId];
  const id = baseId + '-day-' + condition;
  const variantFiles = {
    'oak0-day-snow':'christmas/norway_spruce-morning-snow.jpg', 'oak0-day-rain':'ancient_oak-morning-rain.jpg',
    'spring-day-rain':'japanese_maple-night-rain.jpg', 'summer-day-snow':'christmas/silver_fir-twilight-clear.jpg'
  };
  TREES[id] = {...base, artId:baseId, file:variantFiles[id], weather:condition};
}
// Redesigned scenes have independent artwork and placement, even where an old ID
// originated as a weather variant. Keep IDs stable for saved selections.
for (const [id, family, file, time, perch] of [
  ['spring','Cherry Blossom','cherry_blossom-day-clear.jpg','Day',[[0,720],[300,715],[800,725],[1200,725],[1600,650]]],
  ['spring-day-rain','Japanese Maple','japanese_maple-night-rain.jpg','Night',[[0,720],[300,715],[800,720],[1200,720],[1600,650]]],
  ['oak0-day-snow','Norway Spruce','christmas/norway_spruce-morning-snow.jpg','Morning',[[0,720],[300,715],[800,720],[1200,720],[1600,680]]],
  ['summer','Linden','linden-dawn-clear.jpg','Dawn',[[0,720],[300,710],[800,720],[1200,720],[1600,650]]],
  ['summer-day-snow','Silver Fir','christmas/silver_fir-twilight-clear.jpg','Twilight',[[0,720],[300,710],[800,720],[1200,720],[1600,650]]],
  ['halloween-rain','Black Willow','black_willow-night-rain.jpg','Night',[[0,720],[300,710],[800,720],[1200,720],[1600,680]]],
  ['autumn','Beech','beech-sunset-clear.jpg','Sunset',[[0,720],[300,710],[800,720],[1200,720],[1600,650]]],
  ['oak3','Japanese Black Pine','japanese_black_pine-night-clear.jpg','Night',[[0,720],[300,710],[800,720],[1200,720],[1600,680]]],
  ['oak0-day-rain','Ancient Oak','ancient_oak-morning-rain.jpg','Morning',[[0,720],[300,710],[800,720],[1200,720],[1600,650]]],
  ['pink-rose','Weeping Cherry','weeping_cherry-dawn-clear.jpg','Dawn',[[0,720],[300,710],[800,720],[1200,720],[1600,650]]],
]) {
  Object.assign(TREES[id], {family, file, artId:id, perch, mirror:false});
  SCENE_TIME[id] = time;
}
for (const [id, family, file, time, perch] of [
  ['crystal-fir','Crystal Fir','christmas/crystal_fir-night-snow.jpg','Night',[[0,700],[180,680],[350,700],[520,715],[700,730],[880,700],[1050,730],[1200,735],[1400,700],[1600,680]]],
  ['dead-oak','Dead Oak','pumpkin-hollow/dead_oak-night-clear.jpg','Night',[[0,690],[200,670],[350,710],[500,690],[700,720],[900,705],[1100,700],[1250,710],[1450,700],[1600,680]]],
  ['chestnut','Chestnut','chestnut-day-rain.jpg','Day',[[0,710],[200,700],[350,715],[500,710],[700,740],[850,735],[1000,715],[1200,720],[1400,710],[1600,690]]],
]) {
  TREES[id] = {family, file, artId:id, acornX:1290, acornSpacing:160, acornY:160,
    sqYOffset:420, sqXOffset:0, mirror:false, perch};
  SCENE_TIME[id] = time;
}
// Approximate traces for the reshaped artwork; refine in the placement editor.
TREES['crystal-fir'].perch = [[0,670],[150,680],[300,730],[500,770],[700,780],[900,765],[1100,720],[1300,700],[1450,710],[1600,730]];
TREES['dead-oak'].perch = [[0,780],[200,765],[400,715],[600,675],[750,660],[900,675],[1100,735],[1250,750],[1400,710],[1600,670]];
TREES.chestnut.perch = [[0,720],[200,740],[400,760],[600,760],[800,755],[1000,725],[1200,710],[1400,670],[1600,650]];
// New ground-level clearings and the remaining redesigned woodland scenes.
for (const [id, family, file, time, perch] of [
  ['oak0','Meadow Oak','meadow_oak-day-clear.jpg','Day',[[0,735],[300,730],[600,725],[900,730],[1200,725],[1600,730]]],
  ['oak1','Maple','maple-morning-clear.jpg','Morning',[[0,735],[300,745],[600,760],[900,760],[1200,745],[1600,730]]],
  ['moon','Firefly Oak','firefly_oak-night-clear.jpg','Night',[[0,735],[300,745],[600,755],[900,755],[1200,740],[1600,720]]],
  ['halloween-fog','Crooked Tree','pumpkin-hollow/crooked_tree-twilight-clear.jpg','Twilight',[[0,710],[300,690],[600,685],[900,710],[1200,740],[1600,700]]],
  ['halloween-night','Gnarled Tree','pumpkin-hollow/gnarled_tree-night-clear.jpg','Night',[[0,720],[300,715],[600,725],[900,720],[1200,710],[1600,690]]],
  ['rain','Lantern Tree','lantern_tree-night-rain.jpg','Night',[[0,710],[300,710],[600,720],[900,720],[1200,710],[1600,690]]],
]) {
  Object.assign(TREES[id], {family, file, artId:id, perch, mirror:false});
  SCENE_TIME[id] = time;
}
// These branch traces were authored before their artwork was normalized to face left.
for (const id of ['oak0','oak1','oak2','chestnut','crystal-fir','dead-oak']) {
  TREES[id].perch = TREES[id].perch.map(([x,y])=>[CFG.W-x,y]).reverse();
}
function sceneArtworkUrl(file) {
  const version='20261211-jpeg-backgrounds';
  return `assets/levels/${file}?v=${version}`;
}
function pipEntryX(facingRight, targetX) {
  const sideOffset = CFG.sqSize * 0.45;
  return Math.max(0, Math.min(CFG.W, targetX + (facingRight ? -sideOffset : sideOffset)));
}
for (const [id, tree] of Object.entries(TREES)) {
  tree.artId ||= id;
  const namedWeather = tree.file.match(/-(clear|snow|rain)\.jpg$/i)?.[1];
  tree.weather = namedWeather || tree.weather || (WINTER_IDS.includes(id) ? 'snow' : 'clear');
  const sceneTime = SCENE_TIME[id] || SCENE_TIME[id.split('-day-')[0]] || 'Day';
  tree.sceneTime = sceneTime;
  const weatherName = tree.weather[0].toUpperCase() + tree.weather.slice(1);
  tree.name = `${tree.family} - ${sceneTime} - ${weatherName}`;
}
const ROUTES = {
  classic: Object.entries(TREES)
    .filter(([, tree]) => !/^(christmas|pumpkin-hollow)\//i.test(tree.file || ''))
    .map(([id]) => id),
  winter: [...new Set([...WINTER_IDS, ...Object.entries(TREES)
    .filter(([, tree]) => tree.weather === 'snow')
    .map(([id]) => id)])],
  pumpkin: HALLOWEEN_IDS,
  journey: Object.keys(TREES)
};

const treeNameCollator = new Intl.Collator('en', {sensitivity: 'base', numeric: true});
function sortedTreeEntries() {
  return Object.entries(TREES).sort(([, a], [, b]) =>
    treeNameCollator.compare(a.family || a.name, b.family || b.name) ||
    treeNameCollator.compare(a.sceneTime || '', b.sceneTime || '') ||
    treeNameCollator.compare(a.weather || '', b.weather || ''));
}

// The project defaults drive every normal editor and game view.
const recoveringPlacementDraft = location.protocol === 'file:' &&
  document.getElementById('saveDefaults') &&
  new URLSearchParams(location.search).has('recoverDraft');
const PLACEMENT_STORAGE_KEY = 'acorn-rush-placement-v1';
function readPlacementSettings() {
  try {
    const data = JSON.parse(localStorage.getItem(PLACEMENT_STORAGE_KEY) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch (_) { return {}; }
}
const localPlacementSettings = recoveringPlacementDraft ? readPlacementSettings() : {};
const placementDefaults = typeof PLACEMENT_DEFAULTS === 'object' && PLACEMENT_DEFAULTS ? PLACEMENT_DEFAULTS : {};
function mergePipSnowAnchors(base = {}, local = {}) {
  base = base && typeof base === 'object' ? base : {};
  local = local && typeof local === 'object' ? local : {};
  const merged = {};
  for (const skin of ['classic', 'christmas']) {
    merged[skin] = {};
    const poses = new Set([...Object.keys(base[skin] || {}), ...Object.keys(local[skin] || {})]);
    for (const pose of poses) merged[skin][pose] = {...(base[skin]?.[pose] || {}), ...(local[skin]?.[pose] || {})};
  }
  return merged;
}
function mergePipWeatherPlacements(base = {}, local = {}) {
  base=base&&typeof base==='object'?base:{};local=local&&typeof local==='object'?local:{};
  const merged={};
  for(const skin of ['classic','christmas']){
    merged[skin]={};const poses=new Set([...Object.keys(base[skin]||{}),...Object.keys(local[skin]||{})]);
    for(const pose of poses){const placements=Array.isArray(local[skin]?.[pose])?local[skin][pose]:base[skin]?.[pose];if(Array.isArray(placements))merged[skin][pose]=placements.map(item=>({...item,anchor:Array.isArray(item.anchor)?[...item.anchor]:item.anchor}));}
  }
  return merged;
}
const placementSettings = {
  ...placementDefaults,
  ...localPlacementSettings,
  trees: {...(placementDefaults.trees || {}), ...(localPlacementSettings.trees || {})},
  animationBounds: {...(placementDefaults.animationBounds || {}), ...(localPlacementSettings.animationBounds || {})},
  assetSizes: {...(placementDefaults.assetSizes || {}), ...(localPlacementSettings.assetSizes || {})},
  acornMotion: {...(placementDefaults.acornMotion || {}), ...(localPlacementSettings.acornMotion || {})},
  pipSnowAnchors: mergePipSnowAnchors(placementDefaults.pipSnowAnchors, localPlacementSettings.pipSnowAnchors),
  pipRainAnchors: mergePipSnowAnchors(placementDefaults.pipRainAnchors, localPlacementSettings.pipRainAnchors),
  pipSnowEffects: mergePipSnowAnchors(placementDefaults.pipSnowEffects, localPlacementSettings.pipSnowEffects),
  pipRainEffects: mergePipSnowAnchors(placementDefaults.pipRainEffects, localPlacementSettings.pipRainEffects),
  pipWeatherConditions: Object.fromEntries(['clear','rain','snow'].map(weather=>[weather,Object.fromEntries(['snow','rain','breath'].map(kind=>[kind,mergePipWeatherPlacements(placementDefaults.pipWeatherConditions?.[weather]?.[kind],localPlacementSettings.pipWeatherConditions?.[weather]?.[kind])]))])),
  pipSnowPlacements: mergePipWeatherPlacements(placementDefaults.pipSnowPlacements,localPlacementSettings.pipSnowPlacements),
  pipRainPlacements: mergePipWeatherPlacements(placementDefaults.pipRainPlacements,localPlacementSettings.pipRainPlacements),
  animations: {...placementDefaults.animations, ...localPlacementSettings.animations},
  assetSettings: {...(placementDefaults.assetSettings || {}), ...(localPlacementSettings.assetSettings || {})},
  assetPresets: Object.fromEntries([...new Set([...Object.keys(placementDefaults.assetPresets || {}), ...Object.keys(localPlacementSettings.assetPresets || {})])]
    .map(id => [id, {...(placementDefaults.assetPresets?.[id] || {}), ...(localPlacementSettings.assetPresets?.[id] || {})}])),
  assetDefinitions: {...(placementDefaults.assetDefinitions || {}), ...(localPlacementSettings.assetDefinitions || {})},
  assetAnchors: {...(placementDefaults.assetAnchors || {}), ...(localPlacementSettings.assetAnchors || {})},
  assetFrameAnchors: Object.fromEntries([...new Set([...Object.keys(placementDefaults.assetFrameAnchors || {}), ...Object.keys(localPlacementSettings.assetFrameAnchors || {})])].map(id => {
    const defaults=placementDefaults.assetFrameAnchors?.[id]||[],local=localPlacementSettings.assetFrameAnchors?.[id]||[];
    return [id,Array.from({length:Math.max(defaults.length,local.length)},(_,index)=>{
      const anchor=local[index]??defaults[index];
      return Array.isArray(anchor)&&anchor.length===2&&anchor.every(Number.isFinite)?[...anchor]:null;
    })];
  })),
  assetDefinitionsRemoved: [...new Set([...(placementDefaults.assetDefinitionsRemoved || []), ...(localPlacementSettings.assetDefinitionsRemoved || [])])]
};
// Water splash sheets contain the first and last frame only. Migrate saved
// settings made with the old three-frame sheets to the new two-frame indexes.
const waterSplashAssetIds = new Set(['waterSplash','waterSplashArc','waterSplashFan']);
const migrateWaterSplashFrameList=frames=>Array.isArray(frames)?[...new Set(frames.map(frame=>Number(frame)>1?1:Number(frame)).filter(frame=>Number.isInteger(frame)&&frame>=0&&frame<2))]:[0,1];
for(const id of waterSplashAssetIds){
  placementSettings.animations[id] ||= {};
  placementSettings.animations[id].pipFrames=migrateWaterSplashFrameList(placementSettings.animations[id].pipFrames);
  const anchors=placementSettings.assetFrameAnchors[id];
  if(Array.isArray(anchors)&&anchors.length>2)placementSettings.assetFrameAnchors[id]=[anchors[0],anchors[2]];
}
function migrateWaterSplashFrames(placements){
  if(!Array.isArray(placements))return;
  for(const item of placements){
    if(!item)continue;
    if(Array.isArray(item.playFrames))item.playFrames=migrateWaterSplashFrameList(item.playFrames);
    if(item.phaseStart>1)item.phaseStart=1;
  }
}
for(const kind of ['rain'])for(const weather of Object.values(placementSettings.pipWeatherConditions||{})){
  for(const placements of Object.values(weather?.[kind]||{})){
    if(Array.isArray(placements))migrateWaterSplashFrames(placements);
    else if(placements&&typeof placements==='object')for(const list of Object.values(placements))migrateWaterSplashFrames(list);
  }
}
for(const poses of Object.values(placementSettings.pipRainPlacements||{}))
  for(const list of Object.values(poses||{}))migrateWaterSplashFrames(list);
for(const level of Object.values(placementSettings.trees||{}))for(const item of level.decorations||[])
  if(waterSplashAssetIds.has(item.asset)&&item.phaseStart>1)item.phaseStart=1;
for(const id of waterSplashAssetIds){
  for(const preset of Object.values(placementSettings.assetPresets[id]||{})){
    if(preset?.settings?.phaseStart>1)preset.settings.phaseStart=1;
  }
}
// Earlier cloud effects used the breath2 key. Keep their saved settings and placements.
if(placementSettings.animations.breath2){
  placementSettings.animations.breath={...placementSettings.animations.breath,...placementSettings.animations.breath2};
  delete placementSettings.animations.breath2;
}
for(const poses of Object.values(placementSettings.pipBreath?.placements||{})){
  for(const list of Object.values(poses)){
    if(Array.isArray(list))for(const item of list)if(item)item.variant='breath';
  }
}
function pipWeatherSpeedMultiplier(){
  const speed=Number(placementSettings.pipWeatherSpeed??100);
  return Math.max(25,Math.min(300,Number.isFinite(speed)?speed:100))/100;
}
for (const id of placementSettings.assetDefinitionsRemoved) delete placementSettings.assetDefinitions[id];
if (Number.isFinite(placementSettings.acornSize)) CFG.acornSize = Math.max(100, Math.min(300, placementSettings.acornSize));
placementSettings.acornDisappearGap = normalizeAcornDisappearGap(placementSettings.acornDisappearGap);
function normalizeAcornDisappearGap(value) {
  return Number.isFinite(value) ? Math.max(-60, Math.min(180, Math.round(value))) : 0;
}
function scaledAcornFont() { return CFG.acornFont.replace(/(\d+(?:\.\d+)?)px/, (_, px) => `${Math.round(Number(px) * CFG.acornSize / 210)}px`); }
function scaledAcornLetterY() { return CFG.acornLetterY * CFG.acornSize / 210; }
function scaledAcornLetterX(mirrored = false) { return (mirrored ? -5 : 5) * CFG.acornSize / 210; }
function scaledAcornLetterWidth() { return 64 * CFG.acornSize / 210; }
for (const [id, override] of Object.entries(placementSettings.trees || {})) {
  if (!TREES[id] || !override || typeof override !== 'object') continue;
  for (const key of ['acornY', 'acornSpacing', 'acornCenterX', 'squirrelOffsetY', 'maxAcorns', 'backgroundOpacity']) {
    if (Number.isFinite(override[key])) TREES[id][key] = override[key];
  }
  if (Array.isArray(override.perch) && override.perch.length >= 2 &&
      override.perch.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) &&
      override.perch.every((p, i, a) => !i || p[0] > a[i - 1][0])) TREES[id].perch = override.perch;
  if (Array.isArray(override.decorations)) TREES[id].decorations = override.decorations;
}
// The squirrel's horizontal offset is shared across every scene. Direction mirroring is applied in app.js.
placementSettings.squirrelXOffset = Number.isFinite(placementSettings.squirrelXOffset)
  ? Math.max(-150, Math.min(150, Math.round(placementSettings.squirrelXOffset)))
  : 0;
for (const tree of Object.values(TREES)) tree.sqXOffset = placementSettings.squirrelXOffset;

function acornMotionAt(index,time) {
  const motion=placementSettings.acornMotion||{},seconds=(Number(time)||0)/1000;
  const value=(key,fallback)=>Number.isFinite(Number(motion[key]))?Number(motion[key]):fallback;
  const bobAmplitude=value('bobAmplitude',3),bobSpeed=value('bobSpeed',.45);
  const shakeAmplitude=value('shakeAmplitude',0),shakeSpeed=value('shakeSpeed',3);
  const rotationAmplitude=value('rotationAmplitude',0),alternating=(index%2)*Math.PI;
  const bobPhase=seconds*Math.PI*2*bobSpeed+alternating;
  const shakePhase=seconds*Math.PI*2*shakeSpeed+index*1.7;
  return {
    x:Math.sin(shakePhase)*shakeAmplitude,
    y:Math.sin(bobPhase)*bobAmplitude,
    rotation:Math.sin(bobPhase)*rotationAmplitude*Math.PI/180
  };
}

const PIP_POSES = [
  {id:'idle', label:'Idle', files:{classic:'assets/squirrels/classic/classic-idle.png', christmas:'assets/squirrels/christmas/christmas-idle.png'}},
  {id:'annoyed-up', label:'Annoyed · leg up', files:{classic:'assets/squirrels/classic/classic-annoyed-leg-up.png', christmas:'assets/squirrels/christmas/christmas-annoyed-leg-up.png'}},
  {id:'annoyed-down', label:'Annoyed · leg down', files:{classic:'assets/squirrels/classic/classic-annoyed-leg-down.png', christmas:'assets/squirrels/christmas/christmas-annoyed-leg-down.png'}},
  {id:'eat-1', label:'Eating · 1', files:{classic:'assets/squirrels/classic/classic-eat-1.png', christmas:'assets/squirrels/christmas/christmas-eat-1.png'}},
  {id:'eat-2', label:'Eating · 2', files:{classic:'assets/squirrels/classic/classic-eat-2.png', christmas:'assets/squirrels/christmas/christmas-eat-2.png'}},
  {id:'eat-3', label:'Eating · 3', files:{classic:'assets/squirrels/classic/classic-eat-3.png', christmas:'assets/squirrels/christmas/christmas-eat-3.png'}},
  {id:'bonk', label:'Dazed', files:{classic:'assets/squirrels/classic/classic-bonk.png', christmas:'assets/squirrels/christmas/christmas-bonk.png'}},
  {id:'fly', label:'Flying', files:{classic:'assets/squirrels/classic/classic-fly.png', christmas:'assets/squirrels/christmas/christmas-fly.png'}},
  {id:'thumbs-up', label:'Thumbs up', files:{classic:'assets/squirrels/classic/classic-thumbs-up.png', christmas:'assets/squirrels/christmas/christmas-thumbs-up.png'}},
  {id:'dont-give-up', label:'Don’t give up', files:{classic:'assets/squirrels/classic/classic-dont-give-up.png', christmas:'assets/squirrels/christmas/christmas-dont-give-up.png'}},
];
const PIP_SNOW_ANCHOR_DEFAULTS = {
  classic: {
    idle:{head:[.34,.164],tail:[.738,.167]},
    'annoyed-up':{head:[.34,.18],tail:[.738,.167]},
    'annoyed-down':{head:[.34,.18],tail:[.738,.167]},
    'thumbs-up':{head:[.34,.17],tail:[.738,.167]},
    'dont-give-up':{head:[.34,.17],tail:[.738,.167]},
  },
  christmas: {
    idle:{head:[.48,.052],tail:[.72,.144]},
    'annoyed-up':{head:[.47,.127],tail:[.72,.156]},
    'annoyed-down':{head:[.47,.127],tail:[.72,.156]},
    'thumbs-up':{head:[.48,.112],tail:[.72,.145]},
    'dont-give-up':{head:[.48,.098],tail:[.72,.15]},
  },
};
const PIP_RAIN_ANCHOR_DEFAULTS = {
  classic: {
    idle:{head:[.36,.2],tail:[.74,.19]},
    'annoyed-up':{head:[.36,.2],tail:[.74,.19]},
    'annoyed-down':{head:[.36,.2],tail:[.74,.19]},
    'thumbs-up':{head:[.36,.2],tail:[.74,.19]},
    'dont-give-up':{head:[.36,.2],tail:[.74,.19]},
  },
  christmas: {
    idle:{head:[.48,.1],tail:[.72,.17]},
    'annoyed-up':{head:[.47,.16],tail:[.72,.18]},
    'annoyed-down':{head:[.47,.16],tail:[.72,.18]},
    'thumbs-up':{head:[.48,.15],tail:[.72,.17]},
    'dont-give-up':{head:[.48,.14],tail:[.72,.18]},
  },
};
function getPipSnowAnchor(skin, pose, part) {
  const valid = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
  const configured = placementSettings.pipSnowAnchors?.[skin]?.[pose]?.[part];
  if (valid(configured)) return [...configured];
  const defaults = PIP_SNOW_ANCHOR_DEFAULTS[skin] || PIP_SNOW_ANCHOR_DEFAULTS.classic;
  const base = defaults[pose]?.[part] || defaults.idle?.[part];
  return [...base];
}
function getPipRainAnchor(skin, pose, part) {
  const valid = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
  const configured = placementSettings.pipRainAnchors?.[skin]?.[pose]?.[part];
  if (valid(configured)) return [...configured];
  const defaults = PIP_RAIN_ANCHOR_DEFAULTS[skin] || PIP_RAIN_ANCHOR_DEFAULTS.classic;
  return [...(defaults[pose]?.[part] || defaults.idle?.[part])];
}
function getPipWeatherEffect(kind, skin, pose, part) {
  const source=kind==='rain'?placementSettings.pipRainEffects:placementSettings.pipSnowEffects;
  const value=source?.[skin]?.[pose]?.[part]||{};
  return {
    enabled:value.enabled!==false,
    scale:Number.isFinite(value.scale)?Math.max(.3,Math.min(4,value.scale)):1,
    rotation:Number.isFinite(value.rotation)?Math.max(-180,Math.min(180,value.rotation)):0,
  };
}
const legacyPipSnowStyle=placementSettings.pipSnowStyle||Object.values(placementSettings.trees||{}).map(tree=>tree?.squirrelSnowStyle).find(style=>style==='fluffy'||style==='powder')||'powder';
function pipSnowVariant(item){
  if(item.variant==='fluffy'||item.variant==='powder')return item.variant;
  return legacyPipSnowStyle;
}
function assetAppearance(id){
  const style=placementSettings.animations[id]||{};
  const saved=placementSettings.assetSettings[id]||{};
  return {opacity:style.opacity??saved.opacity??1,saturation:style.saturation??saved.saturation??100};
}
function pipPlacementVariant(kind,item){
  if(kind==='snow')return pipSnowVariant(item);
  if(kind==='rain')return item.variant==='narrow'?'narrow':'standard';
  return 'breath';
}
function samePipAnimation(kind,a,b){
  return a.id===b.id&&pipPlacementVariant(kind,a)===pipPlacementVariant(kind,b);
}
function pipSharedAnimationSettings(item){
  return {
    size:Number.isFinite(item.size)?Math.max(20,Math.min(180,item.size)):86,
    scale:Number.isFinite(item.scale)?Math.max(.3,Math.min(4,item.scale)):1,
    scaleX:Number.isFinite(item.scaleX)?Math.max(.25,Math.min(2,item.scaleX)):1,
    scaleY:Number.isFinite(item.scaleY)?Math.max(.25,Math.min(2,item.scaleY)):1,
    rotation:Number.isFinite(item.rotation)?Math.max(-180,Math.min(180,item.rotation)):0,
    animationSpeed:item.animationSpeed??100,
    phaseStart:Number.isFinite(item.phaseStart)?Math.max(0,Math.floor(item.phaseStart)):0,
    playFrames:Array.isArray(item.playFrames)?[...item.playFrames]:undefined,
  };
}
function resolvePipAnimationSettings(kind,skin,weather,item,legacy){
  if(!weather)return pipSharedAnimationSettings(item);
  const scoped=placementSettings.pipWeatherConditions?.[weather]?.[kind]?.[skin];
  // Old copies may have different settings. The first saved pose in pose order supplies shared values.
  for(const poses of [scoped,legacy]){
    if(!poses)continue;
    for(const {id} of PIP_POSES){
      if(poses===legacy&&Array.isArray(scoped?.[id]))continue;
      const list=poses[id];
      if(!Array.isArray(list))continue;
      const match=list.find(entry=>entry?.id!=null&&Array.isArray(entry.anchor)&&samePipAnimation(kind,{...entry,id:String(entry.id)},item));
      if(match)return pipSharedAnimationSettings(match);
    }
  }
  return pipSharedAnimationSettings(item);
}
function readStoredPipPlacements(stored,kind,skin,weather,legacy){
  return stored.filter(item=>item&&Array.isArray(item.anchor)&&item.anchor.length===2&&item.anchor.every(Number.isFinite))
    .map((item,index)=>{
      const variant=pipPlacementVariant(kind,item);
      const id=String(item.id||(kind==='breath'?`breath-${index+1}`:`effect-${index+1}`));
      const appearanceId=kind==='rain'?(variant==='narrow'?'waterSplashArc':'waterSplash'):variant;
      return {
        id,variant,anchor:[...item.anchor],
        ...resolvePipAnimationSettings(kind,skin,weather,{...item,id,variant},legacy),
        ...assetAppearance(appearanceId),
      };
    });
}
function getPipWeatherPlacements(kind,skin,pose,weather){
  const scoped=weather&&placementSettings.pipWeatherConditions?.[weather]?.[kind]?.[skin]?.[pose];
  if(weather&&!Array.isArray(scoped)&&weather!==kind)return [];
  const key=kind==='rain'?'pipRainPlacements':'pipSnowPlacements';
  const legacy=weather&&weather!==kind?null:placementSettings[key]?.[skin];
  const stored=Array.isArray(scoped)?scoped:legacy?.[pose];
  if(Array.isArray(stored))return readStoredPipPlacements(stored,kind,skin,weather,legacy);
  return ['head','tail'].flatMap(part=>{
    const appearance=getPipWeatherEffect(kind,skin,pose,part);if(!appearance.enabled)return [];
    const anchor=kind==='rain'?getPipRainAnchor(skin,pose,part):getPipSnowAnchor(skin,pose,part);
    return [{id:`legacy-${part}`,legacyPart:part,variant:kind==='snow'?pipSnowVariant({}):'standard',anchor,saturation:100,...resolvePipAnimationSettings(kind,skin,weather,{id:`legacy-${part}`,variant:kind==='snow'?pipSnowVariant({}):'standard',size:part==='head'?86:76,scale:appearance.scale,rotation:appearance.rotation},legacy),...assetAppearance(kind==='snow'?pipSnowVariant({}):'waterSplash')}];
  });
}
function getPipBreathPlacements(skin,pose,settings=placementSettings.pipBreath||{},weather){
  const scoped=weather&&placementSettings.pipWeatherConditions?.[weather]?.breath?.[skin]?.[pose];
  const legacy=settings.placements?.[skin];
  const stored=Array.isArray(scoped)?scoped:legacy?.[pose];
  if(Array.isArray(stored))return readStoredPipPlacements(stored,'breath',skin,weather,legacy);
  const annoyed=pose.startsWith('annoyed');
  const anchor=settings.anchors?.[skin]?.[pose]||(skin==='christmas'?(annoyed?[.39,.47]:[.28,.46]):(annoyed?[.38,.49]:[.22,.49]));
  return [{id:'legacy-breath',variant:'breath',anchor:[...anchor],saturation:100,...resolvePipAnimationSettings('breath',skin,weather,{id:'legacy-breath',variant:'breath'},legacy),...assetAppearance("breath")}];
}
// Upgrade earlier per-scene offsets into shared pose anchors once.
for (const override of Object.values(placementSettings.trees || {})) {
  const legacy = override?.snowAnchorOffsets;
  if (!legacy || typeof legacy !== 'object') continue;
  for (const skin of ['classic', 'christmas']) for (const part of ['head', 'tail']) {
    const offset = legacy[skin]?.[part];
    if (!Array.isArray(offset) || offset.length !== 2 || !offset.every(Number.isFinite)) continue;
    for (const {id} of PIP_POSES) {
      const pose = placementSettings.pipSnowAnchors[skin][id] ||= {};
      if (pose[part]) continue;
      const base = PIP_SNOW_ANCHOR_DEFAULTS[skin][id]?.[part] || PIP_SNOW_ANCHOR_DEFAULTS[skin].idle[part];
      pose[part] = [base[0] + offset[0], base[1] + offset[1]];
    }
  }
}

const spriteFrameMetricsCache = new WeakMap();
const spriteEdgeFadeCache = new WeakMap();
const spriteCurveCache = new WeakMap();
const sceneSnowAssets = new Set(['snowShelf','snowDrift','snowCluster']);
const pipRainAssetIds = new Set(['waterSplash','waterSplashArc']);
const defaultSnowBottomFade = 35;
const SCENE_DECORATION_CURVE_BEND_RATIO = 1.2;
const snowFrameCache = new WeakMap();

function snowBottomFade(id) {
  const pipRain=pipRainAssetIds.has(id);
  if (!sceneSnowAssets.has(id)&&!pipRain) return 0;
  const settingId=pipRain?'waterSplash':id;
  const length = Number(placementSettings.animations[settingId]?.bottomFade ?? placementSettings.animations[id]?.bottomFade ?? placementSettings.assetSettings[settingId]?.bottomFade ?? defaultSnowBottomFade);
  return Number.isFinite(length) ? Math.max(0, Math.min(100, Math.round(length))) : defaultSnowBottomFade;
}

function drawDecorationSprite(target, image, bounds, x, y, width, height, bottomFade = 0, curve = 0, edgeFade = null) {
  let source=image,sourceBounds=bounds;
  if(bottomFade){
    let frames=snowFrameCache.get(image);
    if(!frames)snowFrameCache.set(image,frames=new Map());
    const key=[bounds.x,bounds.y,bounds.width,bounds.height,bottomFade].join(',');
    let masked=frames.get(key);
    if(!masked){
      masked=document.createElement('canvas');
      masked.width=Math.ceil(bounds.width);masked.height=Math.ceil(bounds.height);
      const maskContext=masked.getContext('2d');
      maskContext.drawImage(image,bounds.x,bounds.y,bounds.width,bounds.height,0,0,masked.width,masked.height);
      // Soften the sprite in isolation so the mask cannot erase the scene behind it.
      const fadeStart=masked.height*(1-bottomFade/100),gradient=maskContext.createLinearGradient(0,fadeStart,0,masked.height);
      gradient.addColorStop(0,'black');gradient.addColorStop(.25,'rgba(0,0,0,.84)');
      gradient.addColorStop(.75,'rgba(0,0,0,.16)');gradient.addColorStop(1,'transparent');
      maskContext.globalCompositeOperation='destination-in';maskContext.fillStyle=gradient;maskContext.fillRect(0,0,masked.width,masked.height);
      // Bound the number of frames kept while the editor slider is dragged.
      if(frames.size>=24)frames.delete(frames.keys().next().value);
      frames.set(key,masked);
    }
    source=masked;sourceBounds={x:0,y:0,width:masked.width,height:masked.height};
  }
  if(edgeFade){
    let frames=spriteEdgeFadeCache.get(image);
    if(!frames)spriteEdgeFadeCache.set(image,frames=new Map());
    const fadeWidth=Math.max(1,Math.round(Number(edgeFade.width)||0));
    const yStart=Math.max(0,Math.min(1,Number(edgeFade.yStart)||0));
    const yEnd=Math.max(yStart,Math.min(1,Number(edgeFade.yEnd)||1));
    const feather=Math.max(1,Number(edgeFade.feather)||1);
    const key=[bounds.x,bounds.y,bounds.width,bounds.height,bottomFade,fadeWidth,yStart,yEnd,feather].join(',');
    let masked=frames.get(key);
    if(!masked){
      masked=document.createElement('canvas');
      masked.width=Math.ceil(sourceBounds.width);masked.height=Math.ceil(sourceBounds.height);
      const maskContext=masked.getContext('2d');
      maskContext.drawImage(source,sourceBounds.x,sourceBounds.y,sourceBounds.width,sourceBounds.height,0,0,masked.width,masked.height);
      const smoothstep=(start,end,value)=>{const t=Math.max(0,Math.min(1,(value-start)/(end-start||1)));return t*t*(3-2*t);};
      const fadeEnd=Math.min(masked.height,yEnd*masked.height),fadeStart=Math.min(fadeEnd,yStart*masked.height),featherPx=Math.max(1,feather);
      // Local-file images cannot be read back with getImageData. Build an
      // independent alpha mask and composite it without reading sprite pixels.
      const fadeTop=Math.max(0,Math.floor(fadeStart));
      const fadeMask=document.createElement('canvas');
      fadeMask.width=Math.min(masked.width,fadeWidth);
      fadeMask.height=Math.min(masked.height,Math.ceil(fadeEnd))-fadeTop;
      if(fadeMask.width>0&&fadeMask.height>0){
        const fadeContext=fadeMask.getContext('2d');
        const pixels=fadeContext.createImageData(fadeMask.width,fadeMask.height),data=pixels.data;
        for(let py=0;py<fadeMask.height;py++){
          const spriteY=fadeTop+py+.5;
          const vertical=smoothstep(fadeStart,fadeStart+featherPx,spriteY)*(1-smoothstep(fadeEnd-featherPx,fadeEnd,spriteY));
          for(let px=0;px<fadeMask.width;px++){
            const horizontal=smoothstep(0,fadeWidth,px+.5);
            data[(py*fadeMask.width+px)*4+3]=Math.round(255*(1-horizontal)*vertical);
          }
        }
        fadeContext.putImageData(pixels,0,0);
        maskContext.globalCompositeOperation='destination-out';
        maskContext.drawImage(fadeMask,0,fadeTop);
      }
      if(frames.size>=24)frames.delete(frames.keys().next().value);
      frames.set(key,masked);
    }
    source=masked;sourceBounds={x:0,y:0,width:masked.width,height:masked.height};
  }
  const bend=Math.max(-100,Math.min(100,Number(curve)||0))/100*height*SCENE_DECORATION_CURVE_BEND_RATIO;
  if(Math.abs(bend)<.01){target.drawImage(source,sourceBounds.x,sourceBounds.y,sourceBounds.width,sourceBounds.height,x,y,width,height);return;}
  let frames=spriteCurveCache.get(source);
  if(!frames)spriteCurveCache.set(source,frames=new Map());
  const amount=Math.max(-100,Math.min(100,Number(curve)||0))/100;
  const key=[sourceBounds.x,sourceBounds.y,sourceBounds.width,sourceBounds.height,amount].join(',');
  let warped=frames.get(key);
  if(!warped){
    const sw=sourceBounds.width,sh=sourceBounds.height;
    const sourceBend=amount*sh*SCENE_DECORATION_CURVE_BEND_RATIO;
    // Rasterize once at up to twice the source resolution. Integer-width columns
    // share exact edges; shearing each column joins the curve continuously rather
    // than stepping between vertically displaced, overlapping rectangles.
    const resolution=Math.min(2,2048/Math.max(sw,sh+Math.abs(sourceBend)));
    const rasterWidth=Math.max(1,Math.ceil(sw*resolution)),scale=rasterWidth/sw;
    const padding=2,top=padding-Math.min(0,sourceBend*scale);
    const canvas=document.createElement('canvas');
    canvas.width=rasterWidth;
    canvas.height=Math.ceil((sh+Math.abs(sourceBend))*scale)+padding*2;
    const context=canvas.getContext('2d');
    for(let column=0;column<rasterWidth;column++){
      const start=sourceBend*scale*Math.sin(Math.PI*column/rasterWidth);
      const end=sourceBend*scale*Math.sin(Math.PI*(column+1)/rasterWidth);
      context.setTransform(1,end-start,0,1,column,top+start);
      context.drawImage(source,sourceBounds.x+column/scale,sourceBounds.y,1/scale,sh,0,0,1,sh*scale);
    }
    warped={canvas,scale,top};
    // Keep animation frames hot without retaining every slider position.
    if(frames.size>=12)frames.delete(frames.keys().next().value);
    frames.set(key,warped);
  }
  target.drawImage(warped.canvas,x,y-warped.top/warped.scale*height/sourceBounds.height,
    width,warped.canvas.height/warped.scale*height/sourceBounds.height);
}

const SPRITE_FRAME_BOUNDS = {
  'water-splash-animated.png': {width:724,height:1448,frames:[[171,627,375,92],[93,1078,528,363]]},
  'water-splash-arc-animated.png': {width:724,height:1448,frames:[[288,578,194,121],[269,1024,407,339]]},
  'water-splash-fan-animated.png': {width:1024,height:1024,frames:[[331,399,371,97],[50,747,929,244]]},
  'snow-branch-pile-animated.png': {width:1536,height:1024,frames:[[145,187,1247,68],[134,461.333,1271,131],[125,727.667,1286,217]]},
  'snow-drift-animated.png': {width:1235,height:1274,frames:[[364,319,497,83],[262,619.667,684,156],[146,906.333,921,271]]},
  'snow-cluster-animated.png': {width:1024,height:1536,frames:[[281,397,462,114],[225,797,567,224],[46,1167,933,354]]},
  'pip-snow-powder-animated.png': {width:1024,height:1536,frames:[[294,353,437,129],[208,697,609,234],[108,1073,807,366]]},
  'pip-snow-fluffy-animated.png': {width:1024,height:1536,frames:[[309,328,392,152],[183,700,645,242],[61,1088,895,360]]},
  // Match the editor's alpha > 32 crops without pixel readback, which local-file
  // browsers can block. Saved anchors and edge fades refer to these cropped boxes.
  'black-web-spider-animated.png': {width:724,height:2172,frames:[[192,0,340,538],[185,724,354,579],[183,1448,358,642]]},
  'christmas-bear-wave-animated.png': {width:724,height:2172,frames:[[165,31,395,651],[165,755,405,651],[165,1479,395,651]]},
  'christmas-bunny-wave-animated.png': {width:724,height:2172,frames:[[221,120,281,520],[212,844,300,520],[219,1568,286,520]]},
  'christmas-reindeer-wave-animated.png': {width:724,height:2172,frames:[[165,31,382,666],[133,760,389,660],[165,1479,380,665]]},
  'cozy-holly-lights-animated.png': {width:724,height:2172,frames:[[82,256,560,211],[82,976,560,219],[82,1704,560,212]]},
  'frost-floater-animated.png': {width:724,height:2172,frames:[[146,95,431,480],[138,819,447,480],[126,1543,471,480]]},
  'pumpkin-bat-animated.png': {width:724,height:2172,frames:[[51,176,620,368],[49,869,622,428],[52,1625,618,367]]},
  'pumpkin-skeleton-animated.png': {width:724,height:2172,frames:[[205,120,313,520],[204,844,315,520],[202,1568,320,520]]},
  'santa-sleigh-team-animated.png': {width:724,height:2172,frames:[[22,318,680,82],[22,1046,680,80],[22,1769,680,81]]},
  'snowbell-ghost-animated.png': {width:724,height:2172,frames:[[152,95,419,480],[152,819,419,480],[173,1543,378,480]]},
  'web-spider-animated.png': {width:724,height:2172,frames:[[192,0,342,515],[195,724,335,549],[190,1448,346,587]]},
  'woodland-fox-animated.png': {width:861,height:1827,frames:[[252,41,363,517],[236,643,424,522],[253,1261,366,515]]},
  'woodland-hedgehog-animated.png': {width:861,height:1827,frames:[[235,170,374,339],[234,750,374,350],[235,1368,374,341]]},
  'woodland-mushrooms-animated.png': {width:861,height:1827,frames:[[232,165,399,347],[232,766,399,355],[231,1376,400,355]]},
  'woodland-owl-animated.png': {width:861,height:1827,frames:[[205,59,442,489],[205,651,442,508],[205,1283,442,489]]},
  'woodland-squirrel-animated.png': {width:724,height:2172,frames:[[179,126,402,516],[179,850,475,515],[56,1574,423,515]]},
  'woodland-wildflowers-animated.png': {width:861,height:1827,frames:[[223,143,391,425],[243,705,398,434],[210,1323,393,424]]},
  // Use one stable full-frame box for every mouse pose to prevent crop jitter.
  'woodland-mouse-animated.png': {width:724,height:2172,frames:[[0,0,724,724],[0,724,724,724],[0,1448,724,724]]},
};
function spriteFrameMetrics(image, frameCount = 1) {
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return null;
  const fileName=image.src.split(/[?#]/)[0].split('/').pop();
  const custom=image.__spriteFrameMetrics;
  if(custom&&custom.frameCount===frameCount&&custom.width===image.naturalWidth&&custom.height===image.naturalHeight)return custom.metrics;
  let byCount=spriteFrameMetricsCache.get(image);
  if(byCount?.has(frameCount))return byCount.get(frameCount);
  const saved=placementSettings.animationBounds?.[fileName];
  const known=saved||EXPANSION_SPRITE_FRAME_BOUNDS[fileName]||SPRITE_FRAME_BOUNDS[fileName];
  if(known&&known.width===image.naturalWidth&&known.height===image.naturalHeight&&known.frames?.length===frameCount){
    const frames=known.frames.map(([x,y,width,height])=>({x,y,width,height}));
    const metrics={frameHeight:image.naturalHeight/frameCount,frames,
      maxWidth:Math.max(...frames.map(frame=>frame.width)),maxHeight:Math.max(...frames.map(frame=>frame.height))};
    if(!byCount)spriteFrameMetricsCache.set(image,byCount=new Map());
    byCount.set(frameCount,metrics);return metrics;
  }
  if (!byCount) spriteFrameMetricsCache.set(image, byCount = new Map());
  const frameHeight = image.naturalHeight / frameCount;
  const scratch = document.createElement('canvas');
  scratch.width = image.naturalWidth;
  scratch.height = Math.ceil(frameHeight);
  const scratchCtx = scratch.getContext('2d', {willReadFrequently:true});
  const frames = [];
  let maxWidth = 0, maxHeight = 0;
  const fullFrames = () => ({
    frameHeight,
    frames: Array.from({length:frameCount},(_,frame)=>({x:0,y:frame*frameHeight,width:image.naturalWidth,height:frameHeight})),
    maxWidth:image.naturalWidth,
    maxHeight:frameHeight,
  });
  if (!scratchCtx) {
    const metrics=fullFrames();byCount.set(frameCount,metrics);return metrics;
  }
  for (let frame = 0; frame < frameCount; frame++) {
    scratchCtx.clearRect(0, 0, scratch.width, scratch.height);
    scratchCtx.drawImage(image, 0, frame * frameHeight, image.naturalWidth, frameHeight, 0, 0, scratch.width, frameHeight);
    let pixels;
    try { pixels = scratchCtx.getImageData(0, 0, scratch.width, scratch.height).data; }
    catch (_) {
      const metrics=fullFrames();byCount.set(frameCount,metrics);return metrics;
    }
    let minX=scratch.width, minY=scratch.height, maxX=-1, maxY=-1;
    for (let p=3; p<pixels.length; p+=4) if (pixels[p] > 32) {
      const index=(p-3)/4, x=index%scratch.width, y=Math.floor(index/scratch.width);
      if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    }
    const bounds=maxX<0?{x:0,y:0,width:image.naturalWidth,height:frameHeight}:{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1};
    frames.push({...bounds,y:frame*frameHeight+bounds.y});
    maxWidth=Math.max(maxWidth,bounds.width);maxHeight=Math.max(maxHeight,bounds.height);
  }
  const metrics={frameHeight,frames,maxWidth,maxHeight};
  byCount.set(frameCount,metrics);
  return metrics;
}

// Alpha bounds in the source PNGs, so transparent padding cannot shift poses.
const PIP_VISUAL_BOUNDS = {
  'classic-annoyed-leg-down.png':[992,992,127,166,915,852],
  'classic-annoyed-leg-up.png':[992,992,149,166,915,852],
  'classic-bonk.png':[992,992,44,44,918,852],
  'classic-dont-give-up.png':[992,992,155,162,916,858],
  'classic-eat-1.png':[992,992,116,164,917,851],
  'classic-eat-2.png':[992,992,135,92,893,878],
  'classic-eat-3.png':[992,992,57,161,915,852],
  'classic-fly.png':[992,992,49,160,911,819],
  'classic-idle.png':[992,992,117,164,916,851],
  'classic-thumbs-up.png':[992,992,57,165,915,850],
  'christmas-annoyed-leg-down.png':[1254,1254,175,149,1141,1063],
  'christmas-annoyed-leg-up.png':[1254,1254,181,160,1145,1082],
  'christmas-bonk.png':[1254,1254,77,59,1136,1096],
  'christmas-dont-give-up.png':[1254,1254,185,125,1149,1091],
  'christmas-eat-1.png':[1254,1254,148,144,1140,1084],
  'christmas-eat-2.png':[1254,1254,166,27,1136,1120],
  'christmas-eat-3.png':[1254,1254,94,148,1138,1085],
  'christmas-fly.png':[1254,1254,115,73,1182,1151],
  'christmas-idle.png':[1254,1254,194,64,1171,1161],
  'christmas-thumbs-up.png':[1254,1254,71,52,1174,1154],
};
function pipSpritePlacement(image,drawSize,anchorY) {
  const width=image?.naturalWidth||drawSize,height=image?.naturalHeight||drawSize;
  const name=image?.src?.split(/[?#]/)[0].split('/').pop();
  const data=PIP_VISUAL_BOUNDS[name];
  const bottom=data&&data[0]===width&&data[1]===height?data[5]:height;
  const scale=drawSize/width;
  const skin=name?.startsWith('christmas-')?'christmas':'classic';
  const anchorX=width*(PIP_GROUND_ANCHOR_X_RATIO[skin]??.38);
  return {left:-anchorX*scale,top:anchorY-bottom*scale,scale};
}

// Use the first frame's visible bounds so animation does not make depth flicker.
function decorationInFrontOfPip(item, asset, image, anchor, feetY) {
  if (!asset || asset.renderer || item.asset === 'cozyHollyLights' || !image?.naturalWidth) return false;
  const metrics = spriteFrameMetrics(image, asset.frames || 1);
  if (!metrics) return false;
  const bounds = metrics.frames[0], scale = (item.width || asset.width) / image.naturalWidth;
  const width = bounds.width * scale, height = bounds.height * scale;
  const angle = item.rotation || 0, sin = Math.sin(angle), cos = Math.cos(angle);
  const x1 = -anchor[0] * width, x2 = (1 - anchor[0]) * width;
  const y1 = -anchor[1] * height, y2 = (1 - anchor[1]) * height;
  const mirror = item.mirrorX ? -1 : 1;
  const bottom = item.y + Math.max(...[x1, x2].flatMap(x => [y1, y2].map(y => mirror * x * sin + y * cos)));
  return bottom > feetY;
}

// Both acorn sprites have the same visible tip relative to the 992 px canvas.
const ACORN_TIP_Y_RATIO = 984 / 992 - .5;
function acornTipX(x, mirrored = false) {
  return x + (mirrored ? -1 : 1) * CFG.acornSize * (563 / 992 - .5);
}
const ACORN_DROP_STEP_MS = 1000 / 60;
const ACORN_IMPACT_DISTANCE = 15;
const ACORN_FALL_REMAINING = .85;
function acornBonkTargetY(pipY) {
  return pipY + CFG.sqHeadY + 10;
}
function correctAcornTargetY(pipY) {
  return acornBonkTargetY(pipY) - placementSettings.acornDisappearGap;
}
function acornDisappearY(pipY) {
  return correctAcornTargetY(pipY) - ACORN_IMPACT_DISTANCE + CFG.acornSize * ACORN_TIP_Y_RATIO;
}
function acornFallY(startY, targetY, elapsed) {
  return targetY + (startY - targetY) * ACORN_FALL_REMAINING ** (elapsed / ACORN_DROP_STEP_MS);
}
function acornDropDuration(startY, targetY) {
  const distance = Math.max(ACORN_IMPACT_DISTANCE, targetY - startY);
  return Math.log(distance / ACORN_IMPACT_DISTANCE) / -Math.log(ACORN_FALL_REMAINING) * ACORN_DROP_STEP_MS;
}
function drawAcornCutoffDot(ctx, x, y) {
  ctx.save();
  ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);
  ctx.fillStyle='#c4a0ff';ctx.fill();
  ctx.strokeStyle='#31271b';ctx.lineWidth=4;ctx.stroke();
  ctx.restore();
}

function decorationPulseScale(item,pulse){
  if(item.pulseEnabled===false)return 1;
  const amount=Math.max(0,Math.min(150,Number(item.pulseAmount??40)))/100;
  return 1+amount*(pulse-.5);
}
const DECORATION_PULSE_PERIOD = 2600;
const DECORATION_FRAME_MS = 650;
function proceduralDecorationTime(id,item,time,includeEmpty=true,period=DECORATION_PULSE_PERIOD) {
  const elapsed=Math.max(0,time)*animationRate(id,item);
  if(!includeEmpty||placementSettings.animations[id]?.emptyFrame!==true)return elapsed;
  const position=animationFramePosition(id,period/DECORATION_FRAME_MS,0,elapsed/DECORATION_FRAME_MS);
  return position===null?null:position*DECORATION_FRAME_MS;
}
function drawProceduralDecoration(target,item,asset,time,animate=true,includeEmpty=true) {
  if(!target||!item||!asset?.renderer)return;
  item={...asset.defaultSettings,...item};
  const id=item.asset||asset.renderer;
  const elapsed=animate?proceduralDecorationTime(id,item,time,includeEmpty,asset.period||DECORATION_PULSE_PERIOD):0;
  if(elapsed===null)return;
  const size=Math.max(1,Number(item.width)||asset.width||120),radius=size/2;
  const fade=Math.max(0,Math.min(100,Number(item.edgeFade??asset.defaultFade??70)))/100;
  const color=String(item.color||asset.defaultColor||(asset.renderer==='star'?'#ffffff':'#ffe16a'));
  const hex=color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  const rgb=hex?(hex.length===3?hex.split('').map(value=>parseInt(value+value,16)):hex.match(/../g).map(value=>parseInt(value,16))):[255,225,106];
  const period=asset.period||DECORATION_PULSE_PERIOD,position=elapsed+(Number(item.pulseOffset)||0);
  const phase=(animationLoops(id)?position%period:Math.min(position,period))/period*Math.PI*2;
  const pulse=(Math.sin(phase)+1)/2;
  const active=item.pulseEnabled!==false;
  const alpha=active?.72+.28*pulse:1,scale=decorationPulseScale(item,pulse);
  const {opacity,saturation}=assetAppearance(id);
  target.save();
  target.filter=`saturate(${saturation}%)`;
  target.translate(item.x||0,item.y||0);
  target.rotate(Number(item.rotation)||0);
  if(item.mirrorX)target.scale(-1,1);
  const anchor=asset.anchor||[.5,.5];target.translate((.5-anchor[0])*size,(.5-anchor[1])*size);
  target.scale(scale,scale);
  target.globalAlpha*=opacity*alpha;
  const [red,green,blue]=rgb;
  if(asset.renderer==='softLight'){
    const gradient=target.createRadialGradient(0,0,0,0,0,radius);
    gradient.addColorStop(0,`rgba(${red},${green},${blue},.78)`);
    gradient.addColorStop(Math.max(.12,.72-fade*.48),`rgba(${red},${green},${blue},.56)`);
    gradient.addColorStop(1,`rgba(${red},${green},${blue},0)`);
    target.fillStyle=gradient;
    target.beginPath();target.arc(0,0,radius,0,Math.PI*2);target.fill();
  }else if(asset.renderer==='star'){
    const gradient=target.createRadialGradient(0,0,radius*.04,0,0,radius);
    gradient.addColorStop(0,`rgba(${red},${green},${blue},1)`);
    gradient.addColorStop(Math.max(.15,.83-fade*.45),`rgba(${red},${green},${blue},.9)`);
    gradient.addColorStop(1,`rgba(${red},${green},${blue},${Math.max(0,1-fade*1.35)})`);
    target.fillStyle=gradient;
    target.beginPath();
    for(let i=0;i<8;i++){
      const angle=-Math.PI/2+i*Math.PI/4;
      const pointRadius=i%2===0?radius:radius*.055;
      const x=Math.cos(angle)*pointRadius,y=Math.sin(angle)*pointRadius;
      if(i===0)target.moveTo(x,y);else target.lineTo(x,y);
    }
    target.closePath();target.fill();
  }else{
    drawAtmosphericDecoration(target,asset.renderer,radius,rgb,fade,phase,active&&animate);
  }
  target.restore();
}


const PIP_BREATH_SIZES=[.68,.9,1.08], PIP_BREATH_HEIGHTS=[0,-4,-18];
function pipBreathBaseScale(settings){
  return Math.max(.3,Math.min(2,Number(settings.size??100)/100));
}
function pipBreathCloud(settings,frame,progress){
  const drift=settings.move!==false?Math.max(0,Number(settings.drift??8))*progress:0;
  const x=frame===0?0:-5-frame*7-drift,y=PIP_BREATH_HEIGHTS[frame];
  return {x,y,angle:frame===0?0:Math.atan2(-y,-x),scale:PIP_BREATH_SIZES[frame]};
}
function pipBreathExtent(settings,getAnchor){
  const extent={left:0,right:0,top:0,bottom:0};
  for(let frame=0;frame<PIP_BREATH_SIZES.length;frame++){
    const start=pipBreathCloud(settings,frame,0),end=pipBreathCloud(settings,frame,1);
    const [ax,ay]=getAnchor(frame);
    // The Bezier control points enclose the cloud path. Include its shadow.
    for(const x of [-103,2])for(const y of [-48,36]){
      const px=(x+(1-ax)*100)*start.scale,py=(y+(.6-ay)*75)*start.scale;
      const phase=Math.atan2(py,px);
      const angles=[end.angle,start.angle];
      for(let quadrant=-2;quadrant<=4;quadrant++){
        const angle=quadrant*Math.PI/2-phase;
        if(angle>end.angle&&angle<start.angle)angles.push(angle);
      }
      for(const angle of angles){
        const rx=px*Math.cos(angle)-py*Math.sin(angle),ry=px*Math.sin(angle)+py*Math.cos(angle);
        extent.left=Math.min(extent.left,end.x+rx);
        extent.right=Math.max(extent.right,start.x+rx);
        extent.top=Math.min(extent.top,start.y+ry);
        extent.bottom=Math.max(extent.bottom,start.y+ry);
      }
    }
  }
  return extent;
}

// Shared between the game and placement editor; coordinates follow Pip's sprite.
function drawPipColdBreath(context,time,skin,pose,size,left,top,settings={},previewFrame=null,weather=null,elapsedFor=null) {
  if(settings.enabled===false)return;
  for(const placement of getPipBreathPlacements(skin,pose,settings,weather)){
    const unit=size/312,baseScale=pipBreathBaseScale(settings);
    const x=left+placement.anchor[0]*size+(Number(settings.x)||0)*unit;
    const y=top+placement.anchor[1]*size+(Number(settings.y)||0)*unit;
    const id=placement.variant||'breath';
    const playback=pipPlayback(id,placement,3,elapsedFor?elapsedFor(id,placement):time,2800/3);
    if(!playback.frames.length||(previewFrame===null&&playback.empty))continue;
    const span=.54+.23*(playback.frames.length-1);
    const cycle=Math.min(1,playback.position/playback.frames.length+.035)*span;
    context.save();context.translate(x,y);context.rotate((placement.rotation||0)*Math.PI/180);context.scale(unit*baseScale*(placement.scale||1)*(placement.scaleX||1),unit*baseScale*(placement.scale||1)*(placement.scaleY||1));context.filter=`saturate(${(placement.saturation??100)/100})`;
    context.strokeStyle='#fff';context.lineWidth=4;context.lineCap='round';context.lineJoin='round';
    context.shadowColor='rgba(61,105,137,.45)';context.shadowBlur=2;
    // Bottom, middle, and top start in order, then each fades independently.
    for(const [order,i] of playback.frames.entries()){
      if(previewFrame!==null&&i!==previewFrame)continue;
      const progress=previewFrame===null?(cycle-order*.23)/.54:.5;
      if(progress<0||progress>=1)continue;
      const pulse=Math.sin(Math.PI*progress);
      context.save();context.globalAlpha*=.96*Math.max(0,Math.min(1,Number(placement.opacity??1)))*pulse;
      if(previewFrame===null){
        const cloud=pipBreathCloud(settings,i,progress);
        context.translate(cloud.x,cloud.y);
        context.rotate(cloud.angle);
        context.scale(cloud.scale,cloud.scale);
      }
      const anchor=placementSettings.assetFrameAnchors?.breath?.[i]||[1,.6];
      context.translate((1-anchor[0])*100,(.6-anchor[1])*75);
      context.fillStyle='#fff';context.beginPath();
      context.moveTo(0,0);
      context.bezierCurveTo(-15,-4,-22,-9,-30,-16);
      context.bezierCurveTo(-24,-37,-43,-45,-53,-31);
      context.bezierCurveTo(-66,-46,-85,-31,-80,-16);
      context.bezierCurveTo(-101,-8,-92,17,-73,14);
      context.bezierCurveTo(-64,34,-42,27,-40,14);
      context.bezierCurveTo(-26,12,-13,6,0,0);
      context.fill();context.restore();
    }
    context.restore();
  }
}

function animationLoops(id){
  return placementSettings.animations[id]?.loop!==false;
}
function createPipVisibilityClock(){
  let active=new Map();
  return (elapsed,skin,weather)=>{
    const previous=active;
    active=new Map();
    return (id,placement)=>{
      if(animationLoops(id))return elapsed;
      const key=JSON.stringify([skin,weather,id,placement.id]);
      const start=Math.min(elapsed,active.get(key)??previous.get(key)??elapsed);
      active.set(key,start);
      return elapsed-start;
    };
  };
}
function animationRate(id,item={}){
  const globalSpeed=placementSettings.animations[id]?.speed??100;
  const instanceSpeed=item.animationSpeed??100;
  return Math.max(.1,Math.min(3,globalSpeed/100))*Math.max(.1,Math.min(6,instanceSpeed/100));
}
function pipPlaybackFrames(id,item,count){
  const enabled=item.playFrames??placementSettings.animations[id]?.pipFrames;
  return Array.from({length:count},(_,i)=>i).filter(i=>!Array.isArray(enabled)||enabled.includes(i));
}
function animationEmptyFrameDelay(id){
  return Math.max(1,Math.min(5,Math.round(Number(placementSettings.animations[id]?.emptyFrameDelay)||1)));
}
function animationFramePosition(id,count,start,steps,includeEmpty=true){
  const loop=animationLoops(id);
  if(!includeEmpty||placementSettings.animations[id]?.emptyFrame!==true){
    const cursor=start+steps;
    return loop?cursor%count:Math.min(count,cursor);
  }
  const delay=animationEmptyFrameDelay(id);
  // Keep the initial blank even when a later artwork frame is selected as the start.
  const cycle=steps<delay?steps:loop?(start+steps)%(count+delay):start+steps;
  return cycle<delay?null:Math.min(count,cycle-delay);
}
function pipPlayback(id,item,count,elapsed,duration,includeEmpty=true){
  const frames=pipPlaybackFrames(id,item,count);
  if(!frames.length)return {frames,position:0,frame:-1};
  const loop=animationLoops(id);
  let start=frames.findIndex(index=>index>=(item.phaseStart||0));
  if(start<0)start=loop?0:frames.length-1;
  const steps=Math.max(0,elapsed)*animationRate(id,item)*pipWeatherSpeedMultiplier()/duration;
  const position=animationFramePosition(id,frames.length,start,steps,includeEmpty);
  if(position===null)return {frames,position:0,frame:-1,empty:true};
  return {frames,position,frame:frames[Math.min(frames.length-1,Math.floor(position))]};
}
function pipSpriteFrame(id,item,asset,elapsed){
  return pipPlayback(id,item,asset.frames||1,elapsed,asset.animation==='accumulate'?3000:650).frame;
}
function decorationAnimationFrame(item,asset,elapsed,id=item.asset,includeEmpty=true){
  const count=Math.max(1,Number(asset.frames)||1);
  const start=Math.max(0,Math.min(count-1,Math.floor(Number(item.phaseStart)||0)));
  const duration=asset.frameMs||(asset.animation==='accumulate'?3000:DECORATION_FRAME_MS);
  const steps=Math.max(0,elapsed)*animationRate(id,item)/duration;
  const position=animationFramePosition(id,count,start,steps,includeEmpty);
  return position===null?-1:Math.min(count-1,Math.floor(position));
}
