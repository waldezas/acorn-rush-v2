// © Acorn-Rush v2 — free game. Donation appreciated. Do not redistribute for profit.
const fullscreenToggle = document.getElementById('fullscreenToggle');
if (fullscreenToggle && document.documentElement.requestFullscreen && document.exitFullscreen) {
  fullscreenToggle.hidden = false;
  function syncFullscreenToggle() {
    const active = !!document.fullscreenElement;
    const label = active ? 'Exit fullscreen' : 'Enter fullscreen';
    fullscreenToggle.setAttribute('aria-pressed', String(active));
    fullscreenToggle.setAttribute('aria-label', label);
    fullscreenToggle.title = label;
  }
  fullscreenToggle.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('Fullscreen could not be changed.', error);
    }
    fullscreenToggle.blur();
  });
  document.addEventListener('fullscreenchange', syncFullscreenToggle);
  syncFullscreenToggle();
}
const canvas = document.getElementById('gameCanvas');
const gameContainer = document.querySelector('.game-container');
const sceneWrapper = document.querySelector('.canvas-wrapper');
function syncFullscreenToolbarWidth() {
  if (!document.fullscreenElement) {
    gameContainer.style.removeProperty('--fullscreen-scene-width');
    return;
  }
  const bounds = sceneWrapper.getBoundingClientRect();
  const sceneWidth = Math.min(bounds.width, bounds.height * canvas.width / canvas.height);
  gameContainer.style.setProperty('--fullscreen-scene-width', `${sceneWidth}px`);
}
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(syncFullscreenToolbarWidth).observe(sceneWrapper);
}
document.addEventListener('fullscreenchange', () => requestAnimationFrame(syncFullscreenToolbarWidth));
window.addEventListener('resize', syncFullscreenToolbarWidth);
const ctx = canvas.getContext('2d');
const W = CFG.W, H = CFG.H;

// ─── Game modes ───
let MODE_ALPHABET = GAME_MODES.random.alphabet.split('');
let LEVELS = (() => { const ll = GAME_MODES.random.getLevels(); return LEVEL_TEMPLATES.map((t, i) => ({ ...t, letters: ll[i] })); })();
let TOTAL_ACORNS = LEVELS.reduce((sum, l) => sum + l.letters.length, 0);
let overallAcornIndex = 0;
const FRAME_MS = 1000 / 60;
const FLY_DURATION = CFG.flyDur * FRAME_MS;
const EAT_DURATION = CFG.eatDur * FRAME_MS;
const BONK_DURATION = CFG.bonkDur * FRAME_MS;
const ENCOURAGEMENT_DURATION = CFG.encourageDur * FRAME_MS;
const HOP_DURATION = CFG.hopDur * FRAME_MS;
const ANNOYED_SWITCH_DURATION = CFG.annoyedSwitchInterval * FRAME_MS;
const CORRECT_THRESHOLDS = [3, 4, 5, 6, 7];
const LEVEL_COMPLETE_DELAY = CFG.lvlDelay * FRAME_MS;
const STORY_WORDS_PER_SCENE = 3;
const STORY_MATERIALIZE_DURATION = 240;
const STORY_DROP_DURATION = 680;
const STORY_HOP_DISTANCE = 160;
const STORY_SHAKE_DURATION = 260;

// ─── State ───
const S = { TITLE: 0, FLYING: 1, WAITING: 2, EATING: 3, BONKED: 4, LEVEL_COMPLETE: 5, WIN: 6, STORY_HOP: 7 };
let state = S.TITLE;
let levelIndex = 0;

// Stats — simple acorn count
let levelStats = { correct: 0, total: 0 };
let overallStats = { correct: 0, total: 0 };

// ─── Determined Learner bonus level state ───
let wrongLetters = [];
let bonusLevels = [];
let bonusLevelIndex = 0;
let isBonusLevel = false;
let bonusStats = { correct: 0, total: 0 };
let regularStats = null;
let masteredLetters = new Set();

// ─── Sound & Music config ───
const SND = {
  music: {tracks: []},
  sfx: {
    clank:  [
      { file: 'assets/audio/pip_sounds/clank-01.mp3', vol: 1 },
      { file: 'assets/audio/pip_sounds/clank-02.mp3', vol: 1 },
      { file: 'assets/audio/pip_sounds/clank-03.mp3', vol: 1 },
    ],
    wrong:  { file: 'assets/audio/pip_sounds/wrong.mp3', vol: 1 },
    angry:  { file: 'assets/audio/pip_sounds/angry.mp3', vol: 1 },
    eat:    { file: 'assets/audio/pip_sounds/eat.mp3', vol: 1 },
    whoosh: { file: 'assets/audio/pip_sounds/whoosh2.mp3', vol: 1 },
    finish: { file: 'assets/audio/pip_sounds/finish-screen-sound.mp3', vol: 1 },
    sparkle: { file: 'assets/audio/pip_sounds/sparkle.mp3', vol: 1 },
    encourage: { file: 'assets/audio/pip_sounds/encourage.mp3', vol: 1 },
  },
};

// ─── Audio setup ───
function deferredAudio(file) {
  const audio = new Audio();
  audio.preload = 'none';
  audio.src = file;
  return audio;
}
const finishSound = deferredAudio(SND.sfx.finish.file);
const wrongSound = deferredAudio(SND.sfx.wrong.file);
const angrySound = deferredAudio(SND.sfx.angry.file);
const eatSound = deferredAudio(SND.sfx.eat.file);
const whooshSound = deferredAudio(SND.sfx.whoosh.file);
const sparkleSound = deferredAudio(SND.sfx.sparkle.file);
const encourageSound = deferredAudio(SND.sfx.encourage.file);
const clankSounds = SND.sfx.clank.map(c => deferredAudio(c.file));

const MUSIC_FADE_MS = 3000;
const MUSIC_ORDER_KEY = 'acorn-rush-music-order';
const SOUND_MODE_KEY = 'acorn-rush-sound-mode';
const MENU_MUSIC_ENABLED_KEY = 'acorn-rush-menu-music-enabled';
const MENU_MUSIC_FILE = 'assets/audio/music/menu/sonican-whimsical-curious-music.mp3?v=20261211-vbr';
const MENU_MUSIC_VOLUME = .5;
const MENU_MUSIC_REPEAT_DELAY_MS = 15000;
const MENU_MUSIC_RETURN_DELAY_MS = 5000;
const MENU_ONLY_AUDIO_FILES = new Set(['nut-crack-click', 'nut-crack-click.mp3', 'sonican-whimsical-curious-music.mp3']);
const trackSelect = document.getElementById('trackSelect');
const musicOrderToggle = document.getElementById('musicOrderToggle');
const menuMusic = new Audio(MENU_MUSIC_FILE);
menuMusic.preload = 'auto';
menuMusic.loop = false;
menuMusic.volume = 0;
let menuMusicRepeatTimer = 0;
let menuMusicStartTimer = 0;
let menuMusicStartAt = 0;
let menuMusicRequest = 0;
let musicOrderMode = 'random';
try{if(localStorage.getItem(MUSIC_ORDER_KEY)==='sequential')musicOrderMode='sequential';}catch(_){}
let musicFadeFrame = 0;
let fadingAudio = null;
const musicTracks = [];
let currentTrack = 0;
let bgMusic = null;
let musicTracksReady = false;
function registerMusicTrack(track) {
  const file=typeof track?.file==='string'?track.file.replace(/\\/g,'/'):'';
  const fileName=file.split('/').pop().toLowerCase();
  if(!file||/(?:^|\/)menu(?:\/|$)/i.test(file)||MENU_ONLY_AUDIO_FILES.has(fileName)||SND.music.tracks.some(existing=>{
    const existingFile=existing.file.replace(/\\/g,'/');
    return existingFile.toLowerCase()===file.toLowerCase()||existingFile.split('/').pop().toLowerCase()===fileName;
  }))return;
  const normalized={...track,file,vol:Number(track.vol)||.5,label:track.label||file.split('/').pop()};
  SND.music.tracks.push(normalized);
  const audio=new Audio();
  audio.preload='none';
  audio.src=normalized.file;
  audio.loop=false;audio.volume=normalized.vol;
  audio.addEventListener('timeupdate',()=>{
    if(audio!==bgMusic||soundMode!==2||musicFadeFrame||!Number.isFinite(audio.duration))return;
    if(audio.duration-audio.currentTime<=MUSIC_FADE_MS/1000+.25)advanceMusicAutomatically();
  });
  audio.addEventListener('ended',()=>{if(audio===bgMusic&&soundMode===2&&!musicFadeFrame)advanceMusicAutomatically();});
  musicTracks.push(audio);
  if (musicTracksReady) refreshMusicTrackOptions();
}
MUSIC_TRACK_MANIFEST.forEach(track=>registerMusicTrack(track));
currentTrack=musicTracks.length?Math.floor(Math.random()*musicTracks.length):0;
bgMusic=musicTracks[currentTrack]||null;
trackSelect.value=String(currentTrack);
function updateMusicOrderControl() {
  const shuffled=musicOrderMode==='random';
  musicOrderToggle.setAttribute('aria-pressed',String(shuffled));
  musicOrderToggle.textContent=shuffled?'🔀':'⇥';
  musicOrderToggle.title=shuffled?'Shuffle on. Play in list order':'List order. Turn shuffle on';
}
updateMusicOrderControl();
function availableMusicIndices() {
  const winterOnly = world.value === 'winter';
  return musicTracks.map((_,index)=>index).filter(index => {
    if (!winterOnly) return true;
    const file = SND.music.tracks[index]?.file || '';
    return /[\\/]christmas[\\/]/i.test(file);
  });
}
function refreshMusicTrackOptions(switchInvalidTrack = true) {
  const available=availableMusicIndices();
  const selected=available.includes(currentTrack)?currentTrack:(available[0]??-1);
  trackSelect.replaceChildren(...available.map(index=>new Option(SND.music.tracks[index].label,String(index))));
  trackSelect.disabled=available.length===0;
  if(selected>=0)trackSelect.value=String(selected);
  if(selected>=0&&selected!==currentTrack){
    if(musicTracksReady&&switchInvalidTrack)switchTrack(selected);
    else {currentTrack=selected;bgMusic=musicTracks[selected];}
  }
}
function randomTrackIndex() {
  const available=availableMusicIndices();
  if(available.length<2)return currentTrack;
  const choices=available.filter(index=>index!==currentTrack);
  return choices[Math.floor(Math.random()*choices.length)];
}
function cancelMusicFade() {
  if(musicFadeFrame)cancelAnimationFrame(musicFadeFrame);
  musicFadeFrame=0;
  if(fadingAudio&&fadingAudio!==bgMusic){fadingAudio.pause();fadingAudio.currentTime=0;fadingAudio.volume=SND.music.tracks[musicTracks.indexOf(fadingAudio)]?.vol??.5;}
  if(bgMusic){const index=musicTracks.indexOf(bgMusic);bgMusic.volume=SND.music.tracks[index]?.vol??.5;}
  fadingAudio=null;
}
async function discoverMusicTracks() {
  const localHost=['127.0.0.1','localhost'].includes(location.hostname);
  const urls=localHost&&location.protocol==='http:'
    ? [new URL('/music-tracks',location.origin).href]
    : Array.from({length:20},(_,index)=>`http://127.0.0.1:${47639+index}/music-tracks`);
  for(const url of urls){
    try{
      const response=await fetch(url);
      if(!response.ok)continue;
      const tracks=await response.json();
      if(Array.isArray(tracks))tracks.forEach(registerMusicTrack);
      return;
    }catch(_){/* The checked-in manifest remains the offline fallback. */}
  }
}
discoverMusicTracks();

function playRandomClank() {
  if (soundMode === 0) return;
  const idx = Math.floor(Math.random() * clankSounds.length);
  clankSounds[idx].currentTime = 0;
  clankSounds[idx].play().catch(() => {});
}

let soundMode = CFG.soundOn ? 2 : 0; // 2 = music+sfx, 1 = sfx only, 0 = mute
try {
  const savedSoundMode = localStorage.getItem(SOUND_MODE_KEY);
  if (savedSoundMode !== null && [0, 1, 2].includes(Number(savedSoundMode))) soundMode = Number(savedSoundMode);
} catch (_) {}
const SOUND_ICONS = ['🔇', '🎵', '🔊'];
const soundToggle = document.getElementById('soundToggle');
const menuMusicToggle = document.getElementById('menuMusicToggle');
const fastMuncherToggle = document.getElementById('fastMuncherToggle');
const supportButton = document.getElementById('supportButton');
const winSupportButton = document.getElementById('winSupportButton');
let supportTrigger = supportButton;
const supportOverlay = document.getElementById('supportOverlay');
const supportFrame = document.getElementById('supportFrame');
let menuMusicEnabled = true;
try {
  const savedMenuMusic = localStorage.getItem(MENU_MUSIC_ENABLED_KEY);
  if (savedMenuMusic !== null) menuMusicEnabled = savedMenuMusic === 'true';
} catch (_) {}
menuMusicToggle.checked = menuMusicEnabled;
function updateSoundControl() {
  const labels = [
    'Sound off. Click to enable music and sounds',
    'Music off, sound effects on. Click to mute',
    'Music and sound effects on. Click for sound effects only',
  ];
  soundToggle.textContent = SOUND_ICONS[soundMode];
  soundToggle.setAttribute('aria-label', labels[soundMode]);
  soundToggle.title = labels[soundMode];
}
updateSoundControl();
musicTracksReady=true;
refreshMusicTrackOptions(false);

function shouldPlayMenuMusic() {
  return menuMusicEnabled && soundMode === 2 && (!supportOverlay.hidden || (state === S.TITLE && !gameStartPending));
}
function stopMenuMusic() {
  menuMusicRequest++;
  if (menuMusicRepeatTimer) clearTimeout(menuMusicRepeatTimer);
  menuMusicRepeatTimer = 0;
  menuMusic.pause();
  menuMusic.currentTime = 0;
  menuMusic.volume = MENU_MUSIC_VOLUME;
}
function cancelScheduledMenuMusicStart() {
  if (menuMusicStartTimer) clearTimeout(menuMusicStartTimer);
  menuMusicStartTimer = 0;
  menuMusicStartAt = 0;
}
function scheduleMenuMusicStart(delayMs) {
  cancelScheduledMenuMusicStart();
  menuMusicStartAt = Date.now() + delayMs;
  menuMusicStartTimer = setTimeout(() => {
    menuMusicStartTimer = 0;
    menuMusicStartAt = 0;
    startMenuMusic();
  }, delayMs);
}
async function startMenuMusic() {
  if (!shouldPlayMenuMusic() || !menuMusic.paused) return;
  const remainingDelay = menuMusicStartAt - Date.now();
  if (remainingDelay > 0) {
    if (!menuMusicStartTimer) {
      menuMusicStartTimer = setTimeout(() => {
        menuMusicStartTimer = 0;
        menuMusicStartAt = 0;
        startMenuMusic();
      }, remainingDelay);
    }
    return;
  }
  if (menuMusicStartTimer) clearTimeout(menuMusicStartTimer);
  menuMusicStartTimer = 0;
  menuMusicStartAt = 0;
  if (menuMusicRepeatTimer) clearTimeout(menuMusicRepeatTimer);
  menuMusicRepeatTimer = 0;
  const request = ++menuMusicRequest;
  menuMusic.currentTime = 0;
  menuMusic.volume = MENU_MUSIC_VOLUME;
  try { await menuMusic.play(); } catch (_) { return; }
  if (request !== menuMusicRequest || !shouldPlayMenuMusic()) {
    menuMusic.pause();
    menuMusic.currentTime = 0;
    return;
  }
}
menuMusicToggle.addEventListener('change', () => {
  menuMusicEnabled = menuMusicToggle.checked;
  try { localStorage.setItem(MENU_MUSIC_ENABLED_KEY, String(menuMusicEnabled)); } catch (_) {}
  if (shouldPlayMenuMusic()) startMenuMusic();
  else stopMenuMusic();
});
menuMusic.addEventListener('ended', () => {
  if (!shouldPlayMenuMusic()) return;
  if (menuMusicRepeatTimer) clearTimeout(menuMusicRepeatTimer);
  menuMusicRepeatTimer = setTimeout(() => {
    menuMusicRepeatTimer = 0;
    startMenuMusic();
  }, MENU_MUSIC_REPEAT_DELAY_MS);
});
document.addEventListener('pointerdown', () => { if (shouldPlayMenuMusic()) startMenuMusic(); }, true);
document.addEventListener('keydown', () => { if (shouldPlayMenuMusic()) startMenuMusic(); }, true);

function playSFX(sound) {
  if (soundMode === 0) return;
  sound.currentTime = 0;
  sound.play().catch(() => {});
}
const menuClickSound = new Audio('assets/audio/music/menu/nut-crack-click.mp3');
menuClickSound.preload = 'auto';
document.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse') return;
  const target = event.target;
  const control = target.closest?.('button, a[href], select, input, label, .toggle-wrap, .toggle-slider, [role="button"], summary');
  if (!control || control === soundToggle) return;
  const label = target.closest?.('label');
  const checkbox = target.matches?.('input[type="checkbox"]') ? target :
    label?.control?.matches?.('input[type="checkbox"]') ? label.control :
    target.closest?.('.toggle-wrap')?.querySelector('input[type="checkbox"]');
  if (checkbox) return;
  playSFX(menuClickSound);
}, true);
document.addEventListener('click', event => {
  if (event.detail === 0 || !event.target.matches?.('input[type="checkbox"]')) return;
  playSFX(menuClickSound);
}, true);
function openSupportOverlay() {
  supportOverlay.hidden = false;
  supportOverlay.setAttribute('aria-hidden', 'false');
  cancelMusicFade();
  musicTracks.forEach(track => track.pause());
  cancelScheduledMenuMusicStart();
  startMenuMusic();
  if (!supportFrame.hasAttribute('src')) supportFrame.src = 'src/support.html?embedded=1&v=20261211-jpeg-backgrounds';
}
function closeSupportOverlay() {
  supportOverlay.hidden = true;
  supportOverlay.setAttribute('aria-hidden', 'true');
  if (state !== S.TITLE || gameStartPending) {
    stopMenuMusic();
    if (state !== S.TITLE && soundMode === 2) bgMusic?.play().catch(() => {});
  }
  supportTrigger.focus({preventScroll:true});
}
for (const button of [supportButton, winSupportButton]) button.addEventListener('click', event => {
  event.preventDefault();
  supportTrigger = button;
  openSupportOverlay();
});
window.addEventListener('message', event => {
  if (event.source !== supportFrame.contentWindow || event.data?.type !== 'acorn-support-close') return;
  closeSupportOverlay();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || supportOverlay.hidden) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeSupportOverlay();
}, true);

function switchTrack(index) {
  if(!musicTracks.length)return;
  const nextIndex=Math.max(0,Math.min(musicTracks.length-1,index));
  if(nextIndex===currentTrack)return;
  const previous=bgMusic;
  cancelMusicFade();
  currentTrack=nextIndex;bgMusic=musicTracks[currentTrack];
  trackSelect.value=String(currentTrack);
  if (!hoverTooltip.hidden && (trackSelect.matches(':hover') || document.activeElement === trackSelect)) showHoverTooltip(trackSelect);
  const next=bgMusic,targetVolume=SND.music.tracks[currentTrack].vol??.5;
  next.currentTime=0;
  if(soundMode!==2 || state===S.TITLE || !supportOverlay.hidden){previous?.pause();next.pause();next.volume=targetVolume;return;}
  const previousVolume=previous&&!previous.paused?previous.volume:0;
  next.volume=0;
  next.play().catch(()=>{next.volume=targetVolume;});
  fadingAudio=previous&&previous!==next&&!previous.paused?previous:null;
  const started=performance.now();
  const fade=(now)=>{
    if(bgMusic!==next){cancelMusicFade();return;}
    const progress=Math.max(0,Math.min(1,(now-started)/MUSIC_FADE_MS));
    next.volume=targetVolume*progress;
    if(fadingAudio)fadingAudio.volume=previousVolume*(1-progress);
    if(progress<1){musicFadeFrame=requestAnimationFrame(fade);return;}
    if(fadingAudio){fadingAudio.pause();fadingAudio.currentTime=0;const previousIndex=musicTracks.indexOf(fadingAudio);fadingAudio.volume=SND.music.tracks[previousIndex]?.vol??.5;}
    fadingAudio=null;musicFadeFrame=0;
  };
  musicFadeFrame=requestAnimationFrame(fade);
}
function advanceMusicAutomatically() {
  if(!musicTracks.length)return;
  const available=availableMusicIndices();
  if(!available.length)return;
  const useRandom=musicOrderMode==='random';
  const currentPosition=available.indexOf(currentTrack);
  const next=useRandom?randomTrackIndex():available[(currentPosition+1)%available.length];
  if(next!==currentTrack)switchTrack(next);
}
trackSelect.addEventListener('change',()=>{
  switchTrack(Number(trackSelect.value));
  trackSelect.blur();
});
musicOrderToggle.addEventListener('click',()=>{
  musicOrderMode=musicOrderMode==='random'?'sequential':'random';
  try{localStorage.setItem(MUSIC_ORDER_KEY,musicOrderMode);}catch(_){}
  updateMusicOrderControl();
  musicOrderToggle.blur();
});
soundToggle.addEventListener('click', () => {
  if (soundMode === 2) soundMode = 1;
  else if (soundMode === 1) soundMode = 0;
  else soundMode = 2;
  updateSoundControl();
  try { localStorage.setItem(SOUND_MODE_KEY, String(soundMode)); } catch (_) {}
  if (soundMode === 0 || soundMode === 1) {
    cancelMusicFade();musicTracks.forEach((track,index)=>{track.pause();track.volume=SND.music.tracks[index]?.vol??.5;});
    stopMenuMusic();
  } else if (state === S.TITLE || !supportOverlay.hidden) {
    startMenuMusic();
  } else {
    bgMusic?.play().catch(() => {});
  }
  playSFX(menuClickSound);
});

const treeSelect = document.getElementById('treeSelect');
const hudWorldIcons = document.getElementById('hudWorldIcons');
function updateWorldIcons() {
  for (const icon of hudWorldIcons.children) {
    icon.hidden = world.value !== 'journey' && icon.dataset.worldIcon !== world.value;
  }
}
updateWorldIcons();
world.addEventListener('change',()=>{
  updateTreeSelect();
  refreshMusicTrackOptions();
  updateWorldIcons();
  if(state===S.TITLE)transitionMenuBackgroundToSelectedWorld();
});
const backToEditorButton = document.getElementById('backToEditor');
const testModeIndicator = document.getElementById('testModeIndicator');
if(backToEditorButton && testSceneId){
  const editorIcon = document.querySelector('link[rel="icon"]');
  if(editorIcon)editorIcon.href='src/acorn-icon-editor.ico';
  testModeIndicator.hidden=false;
  backToEditorButton.hidden=false;
  backToEditorButton.addEventListener('click',()=>{
    location.href=`EDITOR/editor.html?scene=${encodeURIComponent(testSceneId)}`;
  });
}
if (testLevelOptions && document.getElementById('testFlipControls')) {
  document.getElementById('testFlipControls').hidden = false;
  for (const [id, property] of [['flipLevel', 'artMirrored'], ['flipPip', 'mirror']]) {
    const button = document.getElementById(id);
    button.addEventListener('click', () => {
      const level = getLevel();
      if (!level || state === S.TITLE || state === S.WIN) return;
      level[property] = !level[property];
      Object.assign(level, levelSceneLayout(TREES[level.treeId], level.letters.length, level));
      button.setAttribute('aria-pressed', String(level[property]));
      button.blur();
      startFlying();
    });
  }
}
let selectedStartTreeId = TREES[testSceneId] ? testSceneId : '';
let startTreeSelectedByUser = false;
const helpBtn = document.getElementById('helpBtn');
const helpOverlay = document.getElementById('helpOverlay');
const helpClose = document.getElementById('helpClose');

treeSelect.addEventListener('change', () => {
  if (state === S.TITLE || state === S.WIN) {
    selectedStartTreeId = treeSelect.value;
    startTreeSelectedByUser = !!selectedStartTreeId;
    savePreferences();
    return;
  }
  const selectedTreeId = treeSelect.value || shuffleArray([...(ROUTES[world.value] || ROUTES.journey)])[0];
  treeSelect.value = selectedTreeId;
  const tree = TREES[selectedTreeId];
  const level = getLevel();
  if (!tree || !level) return;
  const resume = (state !== S.FLYING || resumeAfterFlight) && acorns.length > 0 && currentAcornIndex < acorns.length;
  const remainingLevels = isBonusLevel ? bonusLevels.slice(bonusLevelIndex + 1) : LEVELS.slice(levelIndex + 1);
  const readingMode = modeSelect.value === 'words' || modeSelect.value === 'story';
  if (isStoryRound()) {
    level.mirror = !level.mirror;
  } else if (readingMode) {
    level.mirror = true;
    for (const next of remainingLevels) next.mirror = true;
    lastPipDirection = true;
  } else {
    level.mirror = !level.mirror;
    level.letters.reverse();
    let previousDirection = level.mirror;
    for (const next of remainingLevels) {
      const nextDirection = !previousDirection;
      if (next.mirror !== nextDirection) {
        next.mirror = nextDirection;
        next.letters.reverse();
      }
      previousDirection = nextDirection;
    }
    lastPipDirection = previousDirection;
  }
  const layout = levelSceneLayout(tree, isStoryRound() ? 1 : level.letters.length, level);
  Object.assign(level, tree, {
    ...layout, treeId:selectedTreeId, perch:tree.perch, decorations:tree.decorations,
    squirrelOffsetY:tree.squirrelOffsetY, backgroundOpacity:tree.backgroundOpacity,
  });
  acorns.forEach((acorn, i) => {
    if (acorn.storyReward) {
      const {x, y} = storyWordPosition();
      acorn.x = acorn.startX = x;
      acorn.y = acorn.startY = y;
      return;
    }
    const index = level.mirror ? i : acorns.length - 1 - i;
    acorn.x = acorn.startX = level.acornX - (acorns.length - 1 - index) * level.acornSpacing;
    acorn.y = acorn.startY = level.acornY;
    acorn.animating = false;
    acorn.animType = null;
    acorn.scale = 1;
  });
  startFlying(resume, true);
  syncHUD();
});
helpBtn.addEventListener('click', () => helpOverlay.classList.add('show'));
helpClose.addEventListener('click', () => helpOverlay.classList.remove('show'));
helpOverlay.addEventListener('click', (e) => {
  if (e.target === helpOverlay) helpOverlay.classList.remove('show');
});

// Squirrel
let sq = {
  x: 400, y: 350,
  targetX: 400, targetY: 350,
  mouthOpen: false, chompTimer: 0,
  dazed: false, dazedTimer: 0,
  flyProgress: 0,
  flyOut: 0,
  hopElapsed: 0,
  hopDuration: 0,
};

const SQ_IMAGES = {
  normal: { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-idle.png' },
  eat:    { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-eat-1.png' },
  eat2:   { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-eat-2.png' },
  eat3:   { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-eat-3.png' },
  bonk:   { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-bonk.png' },
  fly:    { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-fly.png' },
  thumbsup:  { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-thumbs-up.png' },
  dontgiveup: { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-dont-give-up.png' },
};

const SANTA_IMAGES = {
  normal: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-idle.png' },
  eat: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-eat-1.png' },
  eat2: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-eat-2.png' },
  eat3: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-eat-3.png' },
  bonk: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-bonk.png' },
  fly: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-fly.png' },
  thumbsup: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-thumbs-up.png' },
  dontgiveup: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-dont-give-up.png' },
  annoyedUp: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-annoyed-leg-up.png' },
  annoyedDown: { img: new Image(), loaded: false, file: 'assets/squirrels/christmas/christmas-annoyed-leg-down.png' },
};

const ANNOYED_IMAGES = [
  { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-annoyed-leg-up.png' },
  { img: new Image(), loaded: false, file: 'assets/squirrels/classic/classic-annoyed-leg-down.png' },
];

// A single request per image, shared by menu, gameplay and background prefetch.
const imageRequests = new WeakMap();
function requestImage(image, file) {
  if (!image || !file) return Promise.resolve();
  if (imageRequests.has(image)) return imageRequests.get(image);
  const request = new Promise(resolve => {
    let timer;
    const finish = () => { clearTimeout(timer); resolve(); };
    image.addEventListener('load', finish, {once:true});
    image.addEventListener('error', finish, {once:true});
    timer = setTimeout(finish, 15000);
    image.src = file;
    if (image.complete) finish();
  });
  imageRequests.set(image, request);
  return request;
}
function loadSquirrelImages() {
  const entries = winterSkin ? Object.values(SANTA_IMAGES) : [...Object.values(SQ_IMAGES), ...ANNOYED_IMAGES];
  return Promise.all(entries.map(entry => {
    entry.img.onload = () => { entry.loaded = true; };
    return requestImage(entry.img, entry.file);
  }));
}

// ─── Acorn image ───
const ACORN_IMG = new Image();
let acornImgLoaded = false;
ACORN_IMG.onload = () => { acornImgLoaded = true; };
ACORN_IMG.onerror = () => { acornImgLoaded = false; };

const SNOWY_ACORN_IMG = new Image();
let snowyAcornLoaded = false;
SNOWY_ACORN_IMG.onload = () => { snowyAcornLoaded = true; };
SNOWY_ACORN_IMG.onerror = () => { snowyAcornLoaded = false; };


// ─── Level background images ───
const LEVEL_BGS = Object.fromEntries(Object.entries(TREES).map(([id,tree]) => [
  id, {img:new Image(),loaded:false,file:sceneArtworkUrl(tree.file)}
]));

function loadLevelBg(id) {
  const entry = LEVEL_BGS[id];
  if (!entry) return Promise.resolve();
  entry.img.onload = () => { entry.loaded = true; };
  entry.img.onerror = () => { entry.loaded = false; };
  return requestImage(entry.img, entry.file);
}

function getLevelBg() {
  return LEVEL_BGS[getLevel()?.treeId] || null;
}

const POSTER_IMG = new Image();
let posterLoaded = false;
POSTER_IMG.onload = () => { posterLoaded = true; };
POSTER_IMG.onerror = () => { posterLoaded = false; };

const MENU_WORLD_SCENES = {journey:'oak0',classic:'oak0-day-rain',winter:'lantern',pumpkin:'halloween-night'};
const menuSceneForWorld = () => MENU_WORLD_SCENES[world.value] || MENU_WORLD_SCENES.journey;
let menuBackgroundSceneId = menuSceneForWorld();
let menuBackgroundTransition = null;
let menuBackgroundRequest = 0;
const MENU_BACKGROUND_FADE_MS = 350;
async function transitionMenuBackgroundToSelectedWorld() {
  const nextSceneId = menuSceneForWorld();
  const request = ++menuBackgroundRequest;
  if (nextSceneId === menuBackgroundSceneId) return;
  // Keep the current scene visible until the chosen background is ready.
  prepareScene(TREES[nextSceneId], nextSceneId);
  await prepareMenuBackground(nextSceneId);
  if (request !== menuBackgroundRequest || state !== S.TITLE || menuSceneForWorld() !== nextSceneId) return;
  const showWhenReady = () => {
    if (request !== menuBackgroundRequest || state !== S.TITLE || menuSceneForWorld() !== nextSceneId || !menuBackgroundReady(nextSceneId)) return;
    menuBackgroundTransition = {from:menuBackgroundSceneId, to:nextSceneId, started:performance.now()};
    menuBackgroundSceneId = nextSceneId;
  };
  if (!menuBackgroundReady(nextSceneId)) {
    // The request helper has a timeout, but the image can still arrive later.
    const image = nextSceneId === 'lantern' ? POSTER_IMG : LEVEL_BGS[nextSceneId]?.img;
    image?.addEventListener('load', showWhenReady, {once:true});
    return;
  }
  showWhenReady();
}
function prepareMenuBackground(id) {
  return id === 'lantern'
    ? requestImage(POSTER_IMG, sceneArtworkUrl('christmas/moonlit_hollow-night-snow.jpg'))
    : loadLevelBg(id);
}
function menuBackgroundReady(id) {
  return id === 'lantern' ? posterLoaded : !!LEVEL_BGS[id]?.loaded;
}
function menuBackgroundScene(sceneId) {
  return sceneId==='lantern' ? {...TREES.lantern,treeId:'lantern'} : {...TREES[sceneId],treeId:sceneId};
}
function currentMenuBackgroundTransition() {
  if(!menuBackgroundTransition)return null;
  const progress=Math.max(0,Math.min(1,(performance.now()-menuBackgroundTransition.started)/MENU_BACKGROUND_FADE_MS));
  if(progress>=1){menuBackgroundTransition=null;return null;}
  return {...menuBackgroundTransition,progress};
}
function menuBackgroundMirrored(sceneId) {
  return sceneId === 'lantern' || (!LEVEL_BGS[sceneId]?.loaded && posterLoaded);
}
function drawMenuBackgroundImage(sceneId,opacity) {
  if(opacity<=0)return;
  ctx.save();
  ctx.globalAlpha*=opacity;
  if(menuBackgroundMirrored(sceneId)){ctx.translate(W,0);ctx.scale(-1,1);}
  if(sceneId==='lantern'){
    if(posterLoaded)ctx.drawImage(POSTER_IMG,0,0,W,H);
    else {ctx.fillStyle='#87CEEB';ctx.fillRect(0,0,W,H);}
  }else{
    const bg=LEVEL_BGS[sceneId];
    if(bg?.loaded)ctx.drawImage(bg.img,0,0,W,H);
    else if(posterLoaded)ctx.drawImage(POSTER_IMG,0,0,W,H);
    else {ctx.fillStyle='#87CEEB';ctx.fillRect(0,0,W,H);}
  }
  ctx.restore();
}
function drawMenuBackgroundAtmosphere(level,time,opacity) {
  if(opacity<=0)return;
  ctx.save();
  ctx.globalAlpha*=opacity;
  drawEnvironmentLight(ctx,time,W,H,level?.artId||level?.treeId||'');
  if(level?.weather==='snow')drawWinter(ctx,time,W,H);
  if(level?.weather==='rain')drawRain(ctx,time,W,H);
  ctx.restore();
}

// Acorns for current level
let acorns = [];
let particles = [];
let stars = [];
let shakeTimer = 0;

// Animation timers
let flyTimer = 0, eatTimer = 0, bonkTimer = 0, levelCompleteTimer = 0;
let idleTimer = 0;
let flyParticleAccum = 0;
const IDLE_THRESHOLD = CFG.idleThreshold * FRAME_MS;
let animatingAcorn = null;
let currentAcornIndex = 0;
let wrongStreak = 0;
let correctStreak = 0;
let correctThresholdIndex = 0;
let encouragementTimer = 0;
let encouragementType = '';
let pendingEncouragement = '';
let queuedEarlyKey = null;
let storyTypedCount = 0;
let storyMistakeTimer = 0;
let storyShakeTimer = 0;
let storyHopStartX = 0;

function isStoryRound() {
  return modeSelect.dataset.prev === 'story' && !isBonusLevel;
}

function isLetterActivity() {
  return ['random', 'sequential', 'qwerty', 'lithuanian'].includes(modeSelect.value);
}

function resetStoryWord() {
  storyTypedCount = 0;
  storyMistakeTimer = 0;
  storyShakeTimer = 0;
}

function showStoryEncouragement() {
  if (!isStoryRound() || !pendingEncouragement) return;
  encouragementTimer = ENCOURAGEMENT_DURATION;
  encouragementType = pendingEncouragement;
  pendingEncouragement = '';
  if (encouragementType === 'thumbsup') playSFX(sparkleSound);
}

function storyWordPosition() {
  const level = getLevel();
  const step = levelIndex % STORY_WORDS_PER_SCENE;
  return {
    x: W / 2 + (step - 1) * STORY_HOP_DISTANCE * (level.mirror ? 1 : -1),
    y: Math.max(110, Math.min(230, level.acornY)),
  };
}

function startStoryHop() {
  state = S.STORY_HOP;
  storyHopStartX = sq.x;
  sq.hopElapsed = 0;
  sq.hopDuration = HOP_DURATION;
  sq.targetX = Math.max(CFG.sqSize / 2, Math.min(W - CFG.sqSize / 2,
    sq.x + (getLevel().mirror ? 1 : -1) * STORY_HOP_DISTANCE));
  sq.targetY = squirrelYForX(getLevel(), sq.targetX);
  sq.mouthOpen = false;
  sq.chompTimer = 0;
  sq.flyOut = 0;
}

function updateStoryHop(dt) {
  sq.hopElapsed = Math.min(sq.hopElapsed + dt, sq.hopDuration);
  const progress = sq.hopElapsed / sq.hopDuration;
  sq.x = lerp(storyHopStartX, sq.targetX, easeInOutCubic(progress));
  sq.y = squirrelYForX(getLevel(), sq.x);
  if (progress >= 1) {
    sq.hopDuration = 0;
    nextLevel();
  }
}

function storyAcornHandPosition() {
  // Match the acorn held in the first eating pose, using the same foot anchor.
  const skin = winterSkin ? 'christmas' : 'classic';
  const image = (winterSkin ? SANTA_IMAGES : SQ_IMAGES).eat.img;
  const placement = pipSpritePlacement(image, CFG.sqSize, PIP_GROUND_ANCHOR_Y);
  const localX = placement.left + CFG.sqSize * (skin === 'christmas' ? .28 : .27);
  return {
    x: sq.x + (squirrelFacesRight() ? -localX : localX),
    y: sq.y + placement.top + CFG.sqSize * .61,
  };
}

function getCurrentAcorn() {
  if (currentAcornIndex < acorns.length) return acorns[currentAcornIndex];
  return null;
}

function sqXOff(level) {
  return level.mirror ? -level.sqXOffset : level.sqXOffset;
}

function squirrelYForX(level, x) {
  if (!level.perch) return level.acornY + level.sqYOffset + (level.squirrelOffsetY || 0);
  if (level.artMirrored) x = W - x;
  const points = level.perch;
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      return lerp(y0, y1, Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))) - PIP_GROUND_ANCHOR_Y + (level.squirrelOffsetY || 0);
    }
  }
  return points[points.length - 1][1] - PIP_GROUND_ANCHOR_Y + (level.squirrelOffsetY || 0);
}

function positionSquirrelForCurrentAcorn() {
  const acorn = getCurrentAcorn();
  if (!acorn) return;
  const level = getLevel();
  const nextX = Math.max(CFG.sqSize / 2, Math.min(W - CFG.sqSize / 2, acorn.x + sqXOff(level)));
  if (testLevelOptions?.fallCrunch !== false && Math.abs(nextX - sq.targetX) > 1) {
    sq.hopElapsed = 0;
    sq.hopDuration = HOP_DURATION;
  }
  sq.targetX = nextX;
  sq.targetY = squirrelYForX(level, nextX);
}

// ─── DOM refs ───
const acornDisplay = document.getElementById('acornDisplay');
const totalAcornsDisplay = document.getElementById('totalAcornsDisplay');
const accuracyDisplay = document.getElementById('accuracyDisplay');
const winOverlay = document.getElementById('winOverlay');
const winAccuracy = document.getElementById('winAccuracy');
const startOverlay = document.getElementById('startOverlay');
const keyboardRow = document.getElementById('keyboardRow');

// ─── Keyboard ───
const keyEls = {};

const QWERTY_ROWS = [
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l'],
  ['z','x','c','v','b','n','m'],
];
const LITHUANIAN_PHYSICAL_KEYS = {ą:'1',č:'2',ę:'3',ė:'4',į:'5',š:'6',ų:'7',ū:'8',ž:'='};
const LITHUANIAN_KEY_LAYOUT = [
  {symbol:'~'},
  ...['ą','č','ę','ė','į','š','ų','ū'].map(letter=>({letter})),
  {symbol:'('}, {symbol:')'}, {symbol:'-'}, {letter:'ž'},
];

function rebuildKeyboard() {
  keyboardRow.innerHTML = '';
  const isWordsLayout = modeSelect && modeSelect.value === 'words';
  keyboardRow.classList.toggle('lithuanian-layout', modeSelect?.value === 'lithuanian');
  keyboardRow.classList.toggle('word-forest-layout', isWordsLayout);
  Object.keys(keyEls).forEach(k => delete keyEls[k]);

  const isQwertyLayout = modeSelect && modeSelect.value === 'qwerty';

  if (isQwertyLayout || isWordsLayout) {
    const rows = isWordsLayout ? [MODE_ALPHABET] : QWERTY_ROWS;
    rows.forEach((rowChars, ri) => {
      const row = document.createElement('div');
      row.className = 'kbd-row' + (ri > 0 ? ' indent-' + ri : '');
      rowChars.forEach(ch => {
        const el = document.createElement('div');
        el.className = 'key';
        el.dataset.key = ch;
        el.textContent = ch.toUpperCase();
        row.appendChild(el);
        keyEls[ch] = el;
      });
      keyboardRow.appendChild(row);
    });
  } else if (modeSelect?.value === 'lithuanian') {
    const row = document.createElement('div');
    row.className = 'kbd-row';
    LITHUANIAN_KEY_LAYOUT.forEach(({letter,symbol}) => {
      const el = document.createElement('div');
      el.className = 'key';
      if (letter) {
        el.dataset.key = letter;
        el.dataset.layoutKey = LITHUANIAN_PHYSICAL_KEYS[letter];
        el.textContent = letter.toUpperCase();
        keyEls[letter] = el;
      } else {
        el.classList.add('layout-placeholder');
        el.textContent = symbol;
        el.setAttribute('aria-hidden','true');
      }
      row.appendChild(el);
    });
    keyboardRow.appendChild(row);
  } else {
    const row = document.createElement('div');
    row.className = 'kbd-row';
    MODE_ALPHABET.forEach(ch => {
      const el = document.createElement('div');
      el.className = 'key';
      el.dataset.key = ch;
      el.textContent = ch.toUpperCase();
      row.appendChild(el);
      keyEls[ch] = el;
    });
    keyboardRow.appendChild(row);
  }
  // Re-apply mastered class to keys that were mastered in bonus rounds
  for (const ch of masteredLetters) {
    const el = keyEls[ch];
    if (el) el.classList.add('mastered');
  }
}
function updateKeyboard(levelLetters) {
  const active = new Set(levelLetters);
  MODE_ALPHABET.forEach(ch => {
    const el = keyEls[ch];
    if (el) {
      const guessed = el.classList.contains('eaten') || el.classList.contains('missed') || el.classList.contains('mastered');
      el.classList.remove('highlight', 'pressed', 'wrong', 'active');
      if (active.has(ch) || guessed) el.classList.add('active');
      if (masteredLetters.has(ch)) el.classList.add('mastered');
    }
  });
}

function highlightKey(ch, type) {
  const el = keyEls[ch];
  if (!el) return;
  el.classList.remove('highlight', 'pressed', 'wrong');
  if (type) el.classList.add(type);
}

// ─── Helpers ───
function lerp(a, b, t) { return a + (b - a) * t; }

function rand(min, max) { return min + Math.random() * (max - min); }

function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// ─── Level setup ───
function getLevel() { return isBonusLevel ? bonusLevels[bonusLevelIndex] : LEVELS[levelIndex]; }
let lastPipDirection = null;
let lastArtworkDirection = null;
let artworkDirectionRun = 0;
function chooseLevelDirections(forceLeftToRight = false) {
  const direction = testLevelOptions?.direction;
  const mirror = forceLeftToRight || (testLevelOptions
    ? direction === 'mirror'
    : lastPipDirection === null ? Math.random() < .5 : !lastPipDirection);
  lastPipDirection = mirror;
  return {mirror, artMirrored: false};
}
function chooseArtworkDirection() {
  let artMirrored = Math.random() < .5;
  if (artworkDirectionRun >= 3 && artMirrored === lastArtworkDirection) {
    artMirrored = !artMirrored;
  }
  artworkDirectionRun = artMirrored === lastArtworkDirection ? artworkDirectionRun + 1 : 1;
  lastArtworkDirection = artMirrored;
  return artMirrored;
}
function levelSceneLayout(tree, count, {mirror, artMirrored}) {
  const acornSpacing = Math.min(tree.acornSpacing, 1380 / Math.max(1, count - 1));
  const center = tree.acornCenterX ?? W / 2;
  return {
    mirror, artMirrored, acornSpacing,
    acornX: (artMirrored ? W - center : center) + (count - 1) * acornSpacing / 2,
  };
}
function sceneEnvironmentOpacity() {
  if(testLevelOptions?.background != null)return environmentOpacity;
  const override=getLevel()?.backgroundOpacity;
  return Number.isFinite(override)?Math.max(0,Math.min(100,override))/100:environmentOpacity;
}

function generateAcorns() {
  const level = getLevel();
  if (isStoryRound()) {
    const {x, y} = storyWordPosition();
    return [{x, y, startX: x, startY: y, letter: '', mirrored: false,
      eaten: false, animating: false, animType: null, storyReward: true}];
  }
  const count = level.letters.length;
  const rightmostX = level.acornX;
  const startX = rightmostX - (count - 1) * level.acornSpacing;

  const acorns = level.letters.map((letter, i) => {
    const x = startX + i * level.acornSpacing;
    return {
      x, y: level.acornY,
      letter,
      mirrored: Math.random() > 0.5,
      eaten: false,
      animating: false,
      animType: null,
      startX: x, startY: level.acornY,
    };
  });

  if (!level.mirror) acorns.reverse();
  return acorns;
}

// ─── Flying ───
let resumeAfterFlight = false;
function startFlying(resume = false, forceFlight = false, preserveArtwork = false) {
  storyShakeTimer = 0;
  resumeAfterFlight = resume;
  state = S.FLYING;
  flyTimer = 0;
  sq.hopDuration = 0;
  idleTimer = 0;
  if (forceFlight || testLevelOptions?.fallCrunch !== false) {
    whooshSound.playbackRate = testLevelOptions?.speed ?? 1;
    playSFX(whooshSound);
  }
  sq.mouthOpen = false;
  sq.chompTimer = 0;
  sq.dazed = false;
  sq.dazedTimer = 0;
  animatingAcorn = null;
  particles = [];
  stars = [];
  shakeTimer = 0;
  flyParticleAccum = 0;
  encouragementTimer = 0;
  encouragementType = '';
  if (!isStoryRound()) pendingEncouragement = '';
  // Fly toward first acorn (rightmost normally, leftmost when mirrored)
  const level = getLevel();
  prepareScene(level);
  if (level?.weather === 'snow') requestImage(SNOWY_ACORN_IMG, 'assets/gameplay/acorn-snowy.png');
  if (!testLevelOptions) {
    if (!preserveArtwork) {
      level.artMirrored = isStoryRound() && levelIndex > 0
        ? !LEVELS[levelIndex - 1].artMirrored : chooseArtworkDirection();
    }
    Object.assign(level, levelSceneLayout(TREES[level.treeId], isStoryRound() ? 1 : level.letters.length, level));
    if (resume) {
      acorns.forEach((acorn, i) => {
        if (acorn.storyReward) {
          const {x, y} = storyWordPosition();
          acorn.x = acorn.startX = x;
          acorn.y = acorn.startY = y;
          return;
        }
        const index = level.mirror ? i : acorns.length - 1 - i;
        acorn.x = acorn.startX = level.acornX - (acorns.length - 1 - index) * level.acornSpacing;
      });
    }
  }
  sq.y = CFG.sqFlyStartY;
  const firstAcornX = isStoryRound() ? storyWordPosition().x : resume ? acorns[currentAcornIndex].x : level.mirror
    ? level.acornX - (level.letters.length - 1) * level.acornSpacing
    : level.acornX;
  sq.targetX = Math.max(CFG.sqSize / 2, Math.min(W - CFG.sqSize / 2, firstAcornX + sqXOff(level)));
  sq.targetY = squirrelYForX(level, sq.targetX);
  sq.x = pipEntryX(level.mirror, sq.targetX);
  sq.flyProgress = 0;
  if (!forceFlight && testLevelOptions?.fallCrunch === false) {
    updateFlying(FLY_DURATION);
    sq.flyOut = 0;
  }
}

function updateFlying(dt) {
  flyTimer += dt;
  sq.flyProgress = flyTimer / FLY_DURATION;
  if (sq.flyProgress >= 1) {
    sq.flyProgress = 1;
    sq.x = sq.targetX;
    sq.y = sq.targetY;
    if (!resumeAfterFlight) {
      acorns = generateAcorns();
      currentAcornIndex = 0;
    }
    resumeAfterFlight = false;
    positionSquirrelForCurrentAcorn();
    state = S.WAITING;
    sq.flyOut = 1;
    updateKeyboard(getLevel().letters);
    showStoryEncouragement();
    syncHUD();
    return;
  }
  flyParticleAccum += dt;
  if (flyParticleAccum >= 3 * FRAME_MS) {
    flyParticleAccum -= 3 * FRAME_MS;
    spawnParticles(sq.x - 20, sq.y + 10, 'rgba(255,255,255,0.5)', 1);
  }
  const t = easeInOutCubic(sq.flyProgress);
  const arc = Math.sin(sq.flyProgress * Math.PI) * CFG.sqFlyArc;
  sq.x = lerp(pipEntryX(getLevel().mirror, sq.targetX), sq.targetX, t);
  sq.y = lerp(CFG.sqFlyStartY, sq.targetY, t) - arc;
}

// ─── Eating ───
function startEating(acorn) {
  state = S.EATING;
  eatTimer = 0;
  acorn.animating = true;
  acorn.animType = 'eat';
  acorn.scale = 1;
  acorn.dropY = acorn.y;
  acorn.dropLanded = false;
  animatingAcorn = acorn;
  wrongStreak = 0;
  correctStreak++;
  if (correctThresholdIndex < CORRECT_THRESHOLDS.length && correctStreak >= CORRECT_THRESHOLDS[correctThresholdIndex]) {
    pendingEncouragement = 'thumbsup';
    correctStreak = 0;
    correctThresholdIndex++;
  }
  if (!acorn.storyReward && testLevelOptions?.fallCrunch !== false) playSFX(eatSound);
  // Track mastered keys during bonus rounds
  if (isBonusLevel) {
    masteredLetters.add(acorn.letter);
    const el = keyEls[acorn.letter];
    if (el) { el.classList.remove('eaten', 'missed'); el.classList.add('mastered'); }
  }
  if(testLevelOptions?.fallCrunch === false){
    updateEating(0, true);
    updateEating(EAT_DURATION);
  }
}

function updateEating(dt, skipDrop = false) {
  eatTimer += dt;
  const a = animatingAcorn;
  if (!a) {
    if (eatTimer >= EAT_DURATION) {
      if (currentAcornIndex >= acorns.length) {
        if (isStoryRound()) {
          startStoryHop();
          return;
        }
        state = S.LEVEL_COMPLETE;
        levelCompleteTimer = 0;
      } else {
        positionSquirrelForCurrentAcorn();
        updateKeyboard(getLevel().letters);
        state = S.WAITING;
      }
      if (pendingEncouragement) {
        encouragementTimer = ENCOURAGEMENT_DURATION;
        encouragementType = pendingEncouragement;
        pendingEncouragement = '';
        playSFX(sparkleSound);
      }
    }
    return;
  }

  if (a.storyReward) {
    if (!skipDrop && eatTimer < STORY_MATERIALIZE_DURATION + STORY_DROP_DURATION) return;
    a.eaten = true;
    a.animating = false;
    animatingAcorn = null;
    currentAcornIndex++;
    overallAcornIndex++;
    eatTimer = 0;
    sq.dazed = false;
    sq.mouthOpen = true;
    sq.chompTimer = EAT_DURATION;
    const hand = storyAcornHandPosition();
    spawnParticles(hand.x, hand.y, '#FFD700', 14);
    if (testLevelOptions?.fallCrunch !== false) playSFX(eatSound);
    syncHUD();
    return;
  }

  const targetY = correctAcornTargetY(sq.y);
  const endY = targetY - ACORN_IMPACT_DISTANCE;
  if (!skipDrop && a.y < endY && !a.dropLanded) {
    a.dropY = acornFallY(a.dropY, targetY, dt);
    a.dropLanded = a.dropY >= endY;
    return;
  }

  a.eaten = true;
  a.animating = false;
  levelStats.correct++;
  levelStats.total++;
  if (!isBonusLevel) {
    overallStats.correct++;
    overallStats.total++;
    overallAcornIndex++;
  }
  if(testLevelOptions?.fallCrunch !== false){
    sq.mouthOpen = true;
    sq.chompTimer = EAT_DURATION;
    spawnParticles(sq.x + 28, sq.y - 10, '#FFD700', 14);
  }
  keyEls[a.letter]?.classList.add('eaten');
  animatingAcorn = null;
  currentAcornIndex++;
  eatTimer = 0;
  syncHUD();
}

// ─── Bonk ───
function startBonking(acorn) {
  state = S.BONKED;
  bonkTimer = 0;
  acorn.animating = true;
  acorn.animType = 'bonk';
  acorn.scale = 1;
  animatingAcorn = acorn;
  wrongStreak++;
  correctStreak = 0;
  correctThresholdIndex = 0;
  if (wrongStreak >= 3) {
    pendingEncouragement = 'dontgiveup';
    wrongStreak = 0;
  }
  levelStats.total++;
  if (!isBonusLevel) {
    overallStats.total++;
    wrongLetters.push(acorn.letter);
  }
  shakeTimer = 12 * FRAME_MS;
  sq.dazed = false;
  sq.dazedTimer = 0;
  keyEls[acorn.letter]?.classList.add('missed');
  syncHUD();
}

function updateBonking(dt) {
  bonkTimer += dt;
  const a = animatingAcorn;
  if (!a) {
    if (bonkTimer >= BONK_DURATION) {
      if (currentAcornIndex >= acorns.length) {
        state = S.LEVEL_COMPLETE;
        levelCompleteTimer = 0;
      } else {
        positionSquirrelForCurrentAcorn();
        updateKeyboard(getLevel().letters);
        state = S.WAITING;
      }
      if (pendingEncouragement) {
        encouragementTimer = ENCOURAGEMENT_DURATION;
        encouragementType = pendingEncouragement;
        pendingEncouragement = '';
        playSFX(encourageSound);
      }
    }
    return;
  }

  const targetY = acornBonkTargetY(sq.y);
  a.y = acornFallY(a.y, targetY, dt);

  if (Math.abs(a.y - targetY) < ACORN_IMPACT_DISTANCE) {
    a.eaten = true;
    a.animating = false;
    sq.dazed = true;
    sq.dazedTimer = BONK_DURATION;
    spawnStars(sq.x, sq.y - 30);
    animatingAcorn = null;
    currentAcornIndex++;
    bonkTimer = 0;
    syncHUD();
    return;
  }
}

// ─── Stars (dazed effect) ───
function spawnStars(x, y) {
  for (let i = 0; i < 8; i++) {
    stars.push({
      x, y,
      vx: rand(-3, 3), vy: rand(-5, -1),
      life: rand(30 * FRAME_MS, 45 * FRAME_MS),
      maxLife: 45 * FRAME_MS,
      size: 4 + rand(0, 6),
      rotation: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.2, 0.2),
    });
  }
}

function updateStars(dt) {
  for (let i = stars.length - 1; i >= 0; i--) {
    const s = stars[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.1;
    s.rotation += s.rotSpeed;
    s.life -= dt;
    if (s.life <= 0) stars.splice(i, 1);
  }
}

function drawStars() {
  ctx.save();
  for (const s of stars) {
    const alpha = s.life / s.maxLife;
    ctx.globalAlpha = alpha;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rotation);
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    const sz = s.size;
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * sz, Math.sin(a) * sz);
    }
    ctx.closePath();
    ctx.fill();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── Particles ───
function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: rand(-5, 5), vy: rand(-6, 2),
      life: rand(25 * FRAME_MS, 45 * FRAME_MS),
      maxLife: 45 * FRAME_MS,
      size: 2 + rand(0, 5),
      color,
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.2;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    const alpha = p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ─── Input ───
function handleStoryKey(key) {
  const expected = getLevel().letters[storyTypedCount];
  levelStats.total++;
  overallStats.total++;
  if (key !== expected) {
    highlightKey(key, 'wrong');
    playSFX(wrongSound);
    wrongLetters.push(expected);
    storyMistakeTimer = 1400;
    storyShakeTimer = STORY_SHAKE_DURATION;
    correctStreak = 0;
    correctThresholdIndex = 0;
    wrongStreak++;
    if (wrongStreak >= 3) {
      wrongStreak = 0;
      encouragementTimer = ENCOURAGEMENT_DURATION;
      encouragementType = 'dontgiveup';
    }
    syncHUD();
    return;
  }
  storyTypedCount++;
  wrongStreak = 0;
  storyMistakeTimer = 0;
  levelStats.correct++;
  overallStats.correct++;
  sq.dazed = false;
  sq.dazedTimer = 0;
  highlightKey(key, 'highlight');
  playRandomClank();
  if (storyTypedCount === getLevel().letters.length) {
    storyShakeTimer = 0;
    encouragementTimer = 0;
    encouragementType = '';
    startEating(getCurrentAcorn());
  }
  syncHUD();
}

function handleKeyDown(e) {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const hudControl = e.target.closest?.('.hud select, .hud button, .hud input');
  if (hudControl && e.key.length === 1 && state !== S.TITLE && state !== S.WIN) {
    e.preventDefault();
    hudControl.blur();
  } else if (e.target.closest?.('input, textarea, select, dialog, button')) return;
  idleTimer = 0;
  const key = e.key.toLowerCase();

  // Detect keyboard layout from actual typing
  if (modeSelect.value === 'lithuanian') {
    const isLtChar = 'ąčęėįšųūž'.includes(key);
    if (isLtChar) {
      cachedLayout = 'lt';
    } else if (e.code === 'Semicolon') {
      cachedLayout = key === 'ą' ? 'lt' : 'other';
    } else if (e.code === 'Quote') {
      cachedLayout = (key === 'ž' || key === 'č') ? 'lt' : 'other';
    }
    updateLayoutIndicator();
  }

  if (!MODE_ALPHABET.includes(key)) {
    if (key.length === 1) e.preventDefault();
    return;
  }
  e.preventDefault();

  const el = keyEls[key];
  if (el) el.classList.add('pressed');

  if (state === S.TITLE || state === S.WIN || confirmOverlay.classList.contains('show') || helpOverlay.classList.contains('show')) return;
  const fastMuncherEnabled = fastMuncherToggle?.checked === true;
  if (isStoryRound()) {
    if (state === S.WAITING && storyShakeTimer <= 0) {
      handleStoryKey(key);
    } else if (fastMuncherEnabled && (state === S.EATING || state === S.STORY_HOP)) {
      // Let fast typists finish Pip's current munch and hop before their timers expire.
      if (state === S.EATING) {
        if (animatingAcorn) updateEating(0, true);
        updateEating(EAT_DURATION);
      }
      if (state === S.STORY_HOP) updateStoryHop(HOP_DURATION);
      if (state === S.WAITING && storyShakeTimer <= 0) handleStoryKey(key);
      else if (state !== S.WIN && state !== S.TITLE) queuedEarlyKey ||= {key: e.key, code: e.code};
    }
    return;
  }
  // Remember one early key while the encouragement pose finishes.
  if (fastMuncherEnabled && isLetterActivity() && encouragementTimer > 0) {
    queuedEarlyKey ||= {key: e.key, code: e.code};
    const minimumRemaining = Math.max(0, 300 - (ENCOURAGEMENT_DURATION - encouragementTimer));
    encouragementTimer = Math.min(encouragementTimer, minimumRemaining);
    return;
  }
  if ((state === S.EATING || state === S.BONKED) && !fastMuncherEnabled) return;
  if (state === S.EATING) {
    if (animatingAcorn) updateEating(0, true);
    updateEating(EAT_DURATION);
  } else if (state === S.BONKED) {
    if (animatingAcorn) { animatingAcorn.y = acornBonkTargetY(sq.y); updateBonking(0); }
    updateBonking(BONK_DURATION);
    sq.dazed = false;
  }
  if (isLetterActivity() && encouragementTimer > 0) return;
  if (state === S.LEVEL_COMPLETE) nextLevel();
  if (state === S.FLYING) updateFlying(FLY_DURATION);

  if (state === S.WAITING) {
    const current = getCurrentAcorn();
    if (!current) return;
    if (key === current.letter) {
      highlightKey(key, 'highlight');
      playRandomClank();
      if (['frost','lantern'].includes(LEVELS[levelIndex]?.treeId) && soundMode && currentAcornIndex === acorns.length-1) ringBell();
      startEating(current);
    } else {
      highlightKey(key, 'wrong');
      playSFX(wrongSound);
      setTimeout(() => playSFX(angrySound), 500);
      if (['words','story'].includes(modeSelect.dataset.prev) && !isBonusLevel) {
        levelStats.total++;
        overallStats.total++;
        wrongLetters.push(current.letter);
        correctStreak = 0;
        correctThresholdIndex = 0;
        wrongStreak++;
        if (wrongStreak >= 3) {
          wrongStreak = 0;
          encouragementTimer = ENCOURAGEMENT_DURATION;
          encouragementType = 'dontgiveup';
          playSFX(encourageSound);
        }
        sq.dazed = true;
        sq.dazedTimer = BONK_DURATION;
        syncHUD();
      } else startBonking(current);
    }
    return;
  }

  // During animations, ignore input
  if (state === S.WIN) return;
}

function handleKeyUp(e) {
  const key = e.key.toLowerCase();
  if (!MODE_ALPHABET.includes(key)) return;
  const el = keyEls[key];
  if (el) el.classList.remove('pressed');

  setTimeout(() => {
    const el2 = keyEls[key];
    if (el2) el2.classList.remove('highlight', 'wrong');
  }, 200);
}

document.addEventListener('keydown', handleKeyDown, true);
document.addEventListener('keyup', handleKeyUp);

// ─── Drawing ───

function weatherForCurrentTree() {
  return getLevel()?.weather || 'clear';
}

const SCENE_DECORATION_ASSETS = {
  waterSplash: {file:'assets/decorations/water-splash-animated.png', width:260, frames:2, animation:'loop', opacity:.68},
  waterSplashArc: {file:'assets/decorations/water-splash-arc-animated.png', width:250, frames:2, animation:'loop', opacity:.68},
  waterSplashFan: {file:'assets/decorations/water-splash-fan-animated.png', width:360, frames:2, animation:'loop', opacity:.68},
  snowShelf: {file:'assets/decorations/snow-branch-pile-animated.png', width:520, frames:3, animation:'accumulate'},
  snowDrift: {file:'assets/decorations/snow-drift-animated.png', width:300, frames:3, animation:'accumulate'},
  snowCluster: {file:'assets/decorations/snow-cluster-animated.png', width:320, frames:3, animation:'accumulate'},
  softLight: {renderer:'softLight',width:240,defaultColor:'#ffe16a',defaultFade:78},
  star: {renderer:'star',width:150,defaultColor:'#ffffff',defaultFade:32},
  pumpkinSkeleton: {file:'assets/decorations/custom/pumpkin-skeleton-animated.png',width:250,frames:3,animation:'loop',anchor:[.5,1]},
  pumpkinBat: {file:'assets/decorations/custom/pumpkin-bat-animated.png',width:200,frames:3,animation:'loop',anchor:[.5,.5]},
  frostFloater: {file:'assets/decorations/custom/frost-floater-animated.png',width:170,frames:3,animation:'loop',anchor:[.5,0]},
  snowbellGhost: {file:'assets/decorations/custom/snowbell-ghost-animated.png',width:170,frames:3,animation:'loop',anchor:[.5,0]},
  webSpider: {file:'assets/decorations/custom/web-spider-animated.png',width:150,frames:3,animation:'loop',anchor:[.5,0]},
  blackWebSpider: {file:'assets/decorations/custom/black-web-spider-animated.png',width:150,frames:3,animation:'loop',anchor:[.5,0]},
  santaSleigh: {file:'assets/decorations/custom/santa-sleigh-team-animated.png',width:760,frames:3,animation:'loop',anchor:[.5,.5]},
  cozyHollyLights: {file:'assets/decorations/custom/cozy-holly-lights-animated.png',width:520,frames:3,animation:'loop',anchor:[.5,.5],opacity:.8},
  christmasBunny: {file:'assets/decorations/custom/christmas-bunny-wave-animated.png',width:250,frames:3,animation:'loop',anchor:[.5,1]},
  christmasBear: {file:'assets/decorations/custom/christmas-bear-wave-animated.png',width:260,frames:3,animation:'loop',anchor:[.5,1]},
  christmasReindeer: {file:'assets/decorations/custom/christmas-reindeer-wave-animated.png',width:260,frames:3,animation:'loop',anchor:[.5,1]},
  woodlandSquirrel: {file:'assets/decorations/custom/woodland-mouse-animated.png',width:240,frames:3,animation:'loop',anchor:[.5,.87]},
  woodlandOwl: {file:'assets/decorations/custom/woodland-owl-animated.png',width:230,frames:3,animation:'loop',anchor:[.458145,.830266],edgeFade:{width:150,yStart:.78,yEnd:.96,feather:10}},
  woodlandFox: {file:'assets/decorations/custom/woodland-fox-animated.png',width:250,frames:3,animation:'loop',anchor:[.5,1]},
  woodlandHedgehog: {file:'assets/decorations/custom/woodland-hedgehog-animated.png',width:230,frames:3,animation:'loop',anchor:[.5,1]},
  woodlandMushrooms: {file:'assets/decorations/custom/woodland-mushrooms-animated.png',width:240,frames:3,animation:'loop',anchor:[.5,1]},
  woodlandWildflowers: {file:'assets/decorations/custom/woodland-wildflowers-animated.png',width:260,frames:3,animation:'loop',anchor:[.483376,1]},
};
Object.assign(SCENE_DECORATION_ASSETS,EXPANSION_DECORATION_ASSETS,placementSettings.assetDefinitions||{});
if(SCENE_DECORATION_ASSETS.woodlandOwl)SCENE_DECORATION_ASSETS.woodlandOwl.edgeFade||={width:150,yStart:.78,yEnd:.96,feather:10};
for(const [id,anchor] of Object.entries(placementSettings.assetAnchors||{}))if(SCENE_DECORATION_ASSETS[id])SCENE_DECORATION_ASSETS[id].anchor=anchor;
function sceneDecorationAnchor(id,frame,asset){
  const saved=placementSettings.assetFrameAnchors?.[id]?.[frame];
  return Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite)?saved:asset?.anchor||(asset?.renderer?[.5,.5]:[.5,1]);
}
const PIP_SNOW_ASSETS = {
  powder: {file:'assets/decorations/pip-snow-powder-animated.png',animation:'accumulate',frames:3},
  fluffy: {file:'assets/decorations/pip-snow-fluffy-animated.png',animation:'accumulate',frames:3},
};
const PIP_SNOW_IMAGES = Object.fromEntries(Object.keys(PIP_SNOW_ASSETS).map(id => [id, new Image()]));
let sceneDecorationAnimationStarts = new WeakMap();
let sceneDecorationAnimationSceneId = null;
function sceneDecorationElapsed(item,time){
  if (!sceneDecorationAnimationStarts.has(item)) sceneDecorationAnimationStarts.set(item, time);
  return Math.max(0,time-sceneDecorationAnimationStarts.get(item));
}
const SCENE_DECORATION_IMAGES = Object.fromEntries(Object.entries(SCENE_DECORATION_ASSETS).map(([id, asset]) => {
  if(!asset.file)return [id,null];
  const image = new Image();
  return [id, image];
}));
function prepareScene(level, id = level?.treeId) {
  if (!level) return Promise.resolve();
  const requests = [loadLevelBg(id)];
  if (id === 'lantern') requests.push(requestImage(POSTER_IMG, sceneArtworkUrl('christmas/moonlit_hollow-night-snow.jpg')));
  const decorationIds = new Set((level.decorations || []).map(item => item.asset));
  if (level.weather === 'rain') { decorationIds.add('waterSplash'); decorationIds.add('waterSplashArc'); }
  for (const assetId of decorationIds) {
    const asset = SCENE_DECORATION_ASSETS[assetId];
    if (asset?.file) requests.push(requestImage(SCENE_DECORATION_IMAGES[assetId], asset.file));
  }
  if (level.weather === 'snow') for (const [variant, asset] of Object.entries(PIP_SNOW_ASSETS)) {
    requests.push(requestImage(PIP_SNOW_IMAGES[variant], asset.file));
  }
  return Promise.all(requests);
}
let scenePrefetchGeneration = 0;
async function prefetchRoute(levels) {
  const generation = ++scenePrefetchGeneration;
  const unique = [...new Map(levels.map(level => [level.treeId, level])).values()];
  // Backgrounds are small and needed immediately at a transition. Fetch up to
  // two ahead independently of the larger decoration sheets.
  let next = 0;
  async function backgrounds() {
    while (generation === scenePrefetchGeneration && next < unique.length) {
      await loadLevelBg(unique[next++].treeId);
    }
  }
  await Promise.all([backgrounds(), backgrounds()]);
  for (const level of unique) {
    if (generation !== scenePrefetchGeneration) return;
    await prepareScene(level);
  }
}

function drawSceneDecorations(level, time, sceneOpacity=1, foreground=null) {
  const sceneId=level?.treeId || '';
  if(sceneId!==sceneDecorationAnimationSceneId){sceneDecorationAnimationSceneId=sceneId;sceneDecorationAnimationStarts=new WeakMap();}
  for (const item of level?.decorations || []) {
    const asset=SCENE_DECORATION_ASSETS[item.asset];
    if(asset?.renderer){if(foreground===true)continue;ctx.save();ctx.globalAlpha*=sceneOpacity;drawProceduralDecoration(ctx,item,{...asset,anchor:sceneDecorationAnchor(item.asset,0,asset)},sceneDecorationElapsed(item,time));ctx.restore();continue;}
    const image = SCENE_DECORATION_IMAGES[item.asset];
    if (!image?.complete || !image.naturalWidth) continue;
    const metrics=spriteFrameMetrics(image,asset.frames||1);if(!metrics)continue;
    if(item.anchor!=='bottom'){
      const first=metrics.frames[0],scale=(item.width||asset.width)/image.naturalWidth;
      item.y+=(first.y+first.height-metrics.frameHeight/2)*scale;item.anchor='bottom';
    }
    const inFront=decorationInFrontOfPip(item,asset,image,sceneDecorationAnchor(item.asset,0,asset),sq.y+PIP_GROUND_ANCHOR_Y);
    if(foreground!==null && inFront!==foreground)continue;
    const frame=decorationAnimationFrame(item,asset,sceneDecorationElapsed(item,time));
    if(frame<0)continue;
    const width = item.width || asset.width;
    const bounds=metrics.frames[frame],scale=width/image.naturalWidth,drawWidth=bounds.width*scale,drawHeight=bounds.height*scale;
    const {opacity,saturation}=assetAppearance(item.asset);
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation || 0);
    if(item.mirrorX)ctx.scale(-1,1);
    ctx.globalAlpha = sceneOpacity*opacity*(asset.opacity??1);
    ctx.filter = `saturate(${saturation}%)`;
    const anchor=sceneDecorationAnchor(item.asset,frame,asset);
    drawDecorationSprite(ctx,image,bounds,-anchor[0]*drawWidth,-anchor[1]*drawHeight,drawWidth,drawHeight,snowBottomFade(item.asset),item.curve||0,asset.edgeFade);
    ctx.restore();
  }
}
function drawGameAnchoredFrame(image,asset,frame,x,y,width,alpha=1,scaleMode='maxVisible',anchor=asset?.anchor||[.5,1],bottomFade=0){
  const metrics=spriteFrameMetrics(image,asset.frames||1);if(!metrics)return;
  const bounds=metrics.frames[Math.max(0,Math.min(metrics.frames.length-1,frame))];
  const scale=scaleMode==='source'?width/image.naturalWidth:width/metrics.maxWidth;
  const drawWidth=bounds.width*scale,drawHeight=bounds.height*scale;
  ctx.save();ctx.globalAlpha*=alpha;
  drawDecorationSprite(ctx,image,bounds,x-anchor[0]*drawWidth,y-anchor[1]*drawHeight,drawWidth,drawHeight,bottomFade);
  ctx.restore();
}

function drawAcorn(acorn, scale, motion = null) {
  const s = scale || 1;
  const acornSize = CFG.acornSize;
  const half = acornSize / 2;

  ctx.save();
  ctx.translate(acorn.x + (motion?.x || 0), acorn.y + (motion?.y || 0));
  ctx.rotate(motion?.rotation || 0);
  ctx.scale(s, s);

  const activeAcornImage = weatherForCurrentTree() === 'snow' && snowyAcornLoaded ? SNOWY_ACORN_IMG : ACORN_IMG;
  if (activeAcornImage.complete && activeAcornImage.naturalWidth) {
    // Mirror only the acorn image, not the letter
    if (acorn.mirrored) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(activeAcornImage, -half, -half, acornSize, acornSize);
      ctx.restore();
    } else {
      ctx.drawImage(activeAcornImage, -half, -half, acornSize, acornSize);
    }
  } else {
    // Fallback oval
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.ellipse(0, 2, half, half * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Letter overlay (always readable, never flipped)
  ctx.fillStyle = '#FFF';
  ctx.font = scaledAcornFont();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 4;
  ctx.fillText(acorn.letter.toUpperCase(), scaledAcornLetterX(acorn.mirrored), scaledAcornLetterY(), scaledAcornLetterWidth());
  ctx.shadowBlur = 0;

  ctx.restore();
}

function targetPulse() { return 0.6 + Math.sin(frameTime * 0.006) * 0.4; }
function nextTypingTarget() {
  if (state === S.FLYING || state === S.LEVEL_COMPLETE || state === S.TITLE || state === S.WIN) return null;
  if (isStoryRound()) {
    return state === S.WAITING ? {letter: getLevel().letters[storyTypedCount]} : null;
  }
  return acorns[currentAcornIndex + (animatingAcorn ? 1 : 0)] || null;
}

function drawStoryWord() {
  const reward = acorns[0];
  if (!reward) return;
  if (state === S.EATING) {
    if (reward.eaten) return;
    const materialize = Math.min(1, eatTimer / STORY_MATERIALIZE_DURATION);
    const fall = Math.max(0, Math.min(1, (eatTimer - STORY_MATERIALIZE_DURATION) / STORY_DROP_DURATION));
    const hand = storyAcornHandPosition();
    ctx.save();
    ctx.globalAlpha = materialize;
    drawAcorn({...reward,
      x: lerp(reward.startX, hand.x, fall * fall),
      y: lerp(reward.startY, hand.y, fall * fall),
    }, lerp(.35, 1, materialize) * lerp(1, .34, fall));
    ctx.restore();
    return;
  }
  if (state !== S.WAITING) return;

  const word = getLevel().storyWord || '';
  const {x, y} = storyWordPosition();
  ctx.save();
  ctx.font = 'bold 78px "Varela Round", sans-serif';
  const fontSize = Math.min(78, 78 * 1120 / Math.max(1, ctx.measureText(word).width));
  ctx.font = `bold ${fontSize}px "Varela Round", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#233629';
  ctx.shadowBlur = 9;
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#233629';
  let left = x - ctx.measureText(word).width / 2;
  for (let i = 0; i < word.length; i++) {
    const width = ctx.measureText(word[i]).width;
    ctx.fillStyle = i < storyTypedCount ? '#bafa9a' : i === storyTypedCount ? '#ffde59' : '#fff9e9';
    ctx.strokeText(word[i], left, y);
    ctx.fillText(word[i], left, y);
    if (i === storyTypedCount) {
      ctx.fillStyle = '#ffde59';
      ctx.fillRect(left, y + fontSize * .65, width, 4);
    }
    left += width;
  }
  ctx.font = 'bold 25px "Varela Round", sans-serif';
  ctx.textAlign = 'center';
  const hint = storyMistakeTimer > 0 ? 'Try the highlighted letter' : 'Type the whole word';
  ctx.strokeText(hint, x, y + 85);
  ctx.fillStyle = '#fff9e9';
  ctx.fillText(hint, x, y + 85);
  ctx.restore();
}

function drawAcornsOnBranch() {
  if (isStoryRound()) {
    drawStoryWord();
    return;
  }
  const current = nextTypingTarget();
  const time = Date.now();
  if (testLevelOptions?.showCutoffDot) {
    const target = state === S.EATING ? (animatingAcorn || acorns[currentAcornIndex - 1]) : getCurrentAcorn();
    if (target) drawAcornCutoffDot(ctx, acornTipX(target.x, target.mirrored), acornDisappearY(sq.y));
  }

  for (let index = 0; index < acorns.length; index++) {
    const a = acorns[index];
    if (a.eaten) continue;
    if (a.animating) {
      if (a.animType === 'eat') {
        const endY = correctAcornTargetY(sq.y) - ACORN_IMPACT_DISTANCE;
        if (a.y < endY) drawAcorn({...a, y:a.dropLanded?endY:Math.min(a.dropY,endY)}, 1);
        continue;
      }
      if (a.animType === 'bonk') {
        ctx.save();
        ctx.translate(a.startX, a.startY);
        ctx.strokeStyle = '#FF0000';
        ctx.lineWidth = 30;
        ctx.lineCap = 'round';
        const s = CFG.acornSize * 0.35;
        ctx.beginPath();
        ctx.moveTo(-s, -s);
        ctx.lineTo(s, s);
        ctx.moveTo(s, -s);
        ctx.lineTo(-s, s);
        ctx.stroke();
        ctx.restore();
      }
      drawAcorn(a, 1);
      continue;
    }

    const motion=acornMotionAt(index,time);

    // Draw glow behind current target acorn
    if (a === current) {
      const pulse = targetPulse();
      ctx.save();
      ctx.translate(a.x+motion.x, a.y+motion.y);
      ctx.rotate(motion.rotation);
      const radius = CFG.acornGlowR * CFG.acornSize / 210;
      const gradient = ctx.createRadialGradient(0, 0, radius * 0.72, 0, 0, radius);
      gradient.addColorStop(0, `rgba(255, 215, 0, ${pulse * 0.3})`);
      gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.restore();
    }

    drawAcorn(a,1,motion);
  }
}

let pipAnimationStarted=0;
let gamePipVisibility=createPipVisibilityClock();
function squirrelDisplayY() {
  return sq.y - (sq.hopDuration > 0 ? Math.sin(Math.PI * sq.hopElapsed / sq.hopDuration) * 32 : 0);
}
function squirrelFacesRight() {
  const distance = sq.targetX - sq.x;
  return Math.abs(distance) > 1 ? distance > 0 : !!getLevel()?.mirror;
}
function drawSquirrelImage(time) {
  const sx = sq.x, sy = squirrelDisplayY();
  const facingRight = squirrelFacesRight();

  const isFlying = state === S.FLYING;
  const storyRound = isStoryRound();
  const isDazed = !storyRound && sq.dazed;
  const isEating = animatingAcorn?.animType !== 'eat' && (state === S.EATING || sq.mouthOpen);
  const flyEff = isFlying ? 1 : sq.flyOut; // 1 = full flying effect, 0 = normal
  const imgSize = lerp(CFG.sqSize, CFG.sqFlySize, flyEff);
  const half = imgSize / 2;

  // Pick which image to show
  let imgKey = 'normal';
  const poseSet = winterSkin ? SANTA_IMAGES : SQ_IMAGES;
  const isAnnoyed = state === S.WAITING && idleTimer >= IDLE_THRESHOLD;
  if (isFlying && poseSet.fly.loaded) imgKey = 'fly';
  else if (isDazed && poseSet.bonk.loaded) imgKey = 'bonk';
  else if (isEating && poseSet.eat.loaded) {
    const eatIdx = Math.min(Math.floor((eatTimer / EAT_DURATION) * 3), 2);
    imgKey = ['eat', 'eat2', 'eat3'][eatIdx];
    if (!poseSet[imgKey].loaded) imgKey = 'eat';
  }
  else if (isAnnoyed) imgKey = 'annoyed';

  if (encouragementTimer > 0) {
    const key = encouragementType;
    if (poseSet[key] && poseSet[key].loaded) imgKey = key;
  }

  const annoyedFrame = Math.floor(idleTimer / ANNOYED_SWITCH_DURATION) % 2;
  const entry = imgKey === 'annoyed'
    ? winterSkin ? SANTA_IMAGES[annoyedFrame ? 'annoyedDown' : 'annoyedUp'] : ANNOYED_IMAGES[annoyedFrame]
    : poseSet[imgKey];
  const img = entry.img;
  const loaded = entry.loaded;

  ctx.save();
  // Keep the shared foot anchor fixed while Pip rotates and scales in flight.
  const shakeX = storyRound && storyShakeTimer > 0
    ? Math.sin((STORY_SHAKE_DURATION - storyShakeTimer) * .08) * 4 * storyShakeTimer / STORY_SHAKE_DURATION : 0;
  ctx.translate(sx + shakeX, sy + PIP_GROUND_ANCHOR_Y);
  if (facingRight) ctx.scale(-1, 1);

  // Flying: tilt + scale (smooth transition)
  ctx.rotate(lerp(0, CFG.sqTilt, flyEff));
  ctx.scale(lerp(1, CFG.sqSx, flyEff), lerp(1, CFG.sqSy, flyEff));
  ctx.translate(0, -PIP_GROUND_ANCHOR_Y);

  // Dazed: wobble
  if (isDazed) {
    ctx.rotate(Math.sin(time * 0.3 / FRAME_MS) * 0.08);
  }

  // Draw the selected image (centered)
  if (loaded) {
    const compactPose = winterSkin && ['normal', 'fly', 'thumbsup'].includes(imgKey);
    const drawSize = winterSkin ? imgSize * (compactPose ? .82 : 1) : imgSize;
    const placement = pipSpritePlacement(img, drawSize, PIP_GROUND_ANCHOR_Y);
    const spriteTop = placement.top;
    const spriteLeft = placement.left;
    ctx.drawImage(img, spriteLeft, spriteTop, drawSize, drawSize);
    const poseId = imgKey === 'annoyed'
        ? annoyedFrame ? 'annoyed-down' : 'annoyed-up'
        : ({normal:'idle',eat:'eat-1',eat2:'eat-2',eat3:'eat-3',bonk:'bonk',fly:'fly',thumbsup:'thumbs-up',dontgiveup:'dont-give-up'}[imgKey] || 'idle');
    const elapsed=time-pipAnimationStarted,skinKey=winterSkin?'christmas':'classic',weather=weatherForCurrentTree();
    const elapsedFor=gamePipVisibility(elapsed,skinKey,weather);
    drawPipColdBreath(ctx,elapsed,skinKey,poseId,drawSize,spriteLeft,spriteTop,placementSettings.pipBreath,null,weather,elapsedFor);
    {
      // Place each cap against the sprite's own head and tail artwork. These
      // local coordinates inherit the same pose offset, scale and mirror as Pip.
      const sizeRatio=drawSize/CFG.sqSize;
      for(const placement of getPipWeatherPlacements('snow',skinKey,poseId,weatherForCurrentTree())){
        const style=pipSnowVariant(placement),asset=PIP_SNOW_ASSETS[style],snowImage=PIP_SNOW_IMAGES[style];
        if(!snowImage?.naturalWidth)continue;
        const placementElapsed=elapsedFor(style,placement);
        const useIdleAccumulation=animationLoops(style)&&placementSettings.animations[style]?.emptyFrame!==true
          &&weatherForCurrentTree()==='snow'&&squirrelSnow>0;
        const snowFrame=pipSpriteFrame(style,placement,asset,useIdleAccumulation?Math.min(placementElapsed,squirrelSnowElapsed):placementElapsed);
        if(snowFrame<0)continue;
        const [nx,ny]=placement.anchor;
        const x=spriteLeft+nx*drawSize,y=spriteTop+ny*drawSize+4*(drawSize/312);
        ctx.save();ctx.translate(x,y);ctx.rotate((placement.rotation||0)*Math.PI/180);ctx.scale(placement.scaleX||1,placement.scaleY||1);ctx.filter=`saturate(${(placement.saturation??100)/100})`;
        drawGameAnchoredFrame(snowImage,asset,snowFrame,0,0,(placement.size||86)*sizeRatio*(placement.scale||1),.96*(placement.opacity??1),'maxVisible',sceneDecorationAnchor(style,snowFrame,asset));
        ctx.restore();
      }
    }
    {
      for(const placement of getPipWeatherPlacements('rain',skinKey,poseId,weatherForCurrentTree())){
        const [nx,ny]=placement.anchor;
        const x=spriteLeft+nx*drawSize,y=spriteTop+ny*drawSize+4*(drawSize/312);
        const variant=placement.variant==='narrow'?'narrow':'standard',rainImage=SCENE_DECORATION_IMAGES[variant==='narrow'?'waterSplashArc':'waterSplash'],rainAsset=SCENE_DECORATION_ASSETS[variant==='narrow'?'waterSplashArc':'waterSplash'];
        const rainAssetId=variant==='narrow'?'waterSplashArc':'waterSplash';
        const rainFrame=pipSpriteFrame(rainAssetId,placement,rainAsset,elapsedFor(rainAssetId,placement));
        if(rainFrame<0)continue;
        if(rainImage?.complete&&rainImage.naturalWidth){ctx.save();ctx.translate(x,y);ctx.rotate((placement.rotation||0)*Math.PI/180);ctx.scale(placement.scaleX||1,placement.scaleY||1);ctx.filter=`saturate(${(placement.saturation??100)/100})`;drawGameAnchoredFrame(rainImage,rainAsset,rainFrame,0,0,(placement.size||86)*drawSize/312*(placement.scale||1),.9*(placement.opacity??1),'maxVisible',sceneDecorationAnchor(rainAssetId,rainFrame,rainAsset),snowBottomFade(rainAssetId));ctx.restore();}
      }
    }
    if (imgKey === 'dontgiveup') {
      if (winterSkin) {
        const reactionSize = drawSize;
        const signX = spriteLeft + reactionSize * (.5 - .13);
        // The text belongs inside the baked sign, centered at 68% of the sprite height.
        const signY = spriteTop + reactionSize * .68;
        ctx.save();
        ctx.translate(signX, signY);
        if (facingRight) ctx.scale(-1, 1);
        ctx.fillStyle = '#713a20';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold ' + Math.round(reactionSize * .055) + 'px "Varela Round", sans-serif';
        ctx.letterSpacing = Math.max(1, reactionSize * .012) + 'px';
        ctx.fillText("DON'T", 0, -reactionSize * .025);
        ctx.fillText('GIVE UP', 0, reactionSize * .045);
        ctx.restore();
      } else {
        // Re-letter both classic signs with the same friendly UI typeface as Santa Pip.
        const mirrored = facingRight;
        // The sprite is already mirrored by the canvas transform. Keep the
        // sign anchored to the same point in sprite coordinates.
        const signX = spriteLeft + imgSize * .363;
        const signY = spriteTop + imgSize * .657;
        ctx.save();
        ctx.translate(signX, signY);
        if (mirrored) ctx.scale(-1, 1);
        ctx.fillStyle = '#fffdf8';
        ctx.beginPath();
        ctx.roundRect(-imgSize * .163, -imgSize * .105, imgSize * .326, imgSize * .25, imgSize * .012);
        ctx.fill();
        ctx.fillStyle = '#713a20';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold ' + Math.round(imgSize * .057) + 'px "Varela Round", sans-serif';
        ctx.letterSpacing = Math.max(1, imgSize * .012) + 'px';
        ctx.fillText("DON'T", 0, -imgSize * .048);
        ctx.fillText('GIVE UP', 0, imgSize * .047);
        ctx.restore();
      }
    }
  } else {
    // Fallback rectangle
    ctx.fillStyle = '#B5651D';
    ctx.fillRect(-half, PIP_GROUND_ANCHOR_Y - imgSize, imgSize, imgSize);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(imgKey[0].toUpperCase(), 0, PIP_GROUND_ANCHOR_Y - imgSize / 2 + 2);
  }

  ctx.restore();
}

function drawFlyingTrail() {
  if (state !== S.FLYING) return;
  const sqX = sq.targetX;
  const sqY = sq.targetY;
  const trailCount = 8;
  for (let i = 1; i <= trailCount; i++) {
    const tt = sq.flyProgress - (i / trailCount) * 0.15;
    if (tt < 0) continue;
    const t = easeInOutCubic(tt);
    const arc = Math.sin(tt * Math.PI) * CFG.sqFlyArc;
    const tx = lerp(pipEntryX(getLevel().mirror, sqX), sqX, t);
    const ty = lerp(CFG.sqFlyStartY, sqY, t) - arc;
    const alpha = (1 - i / trailCount) * 0.3;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#A0724B';
    ctx.beginPath();
    ctx.arc(tx, ty, 6 * (1 - i / trailCount), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ─── HUD ───
function syncHUD() {
  const level = getLevel();
  const line = document.querySelector('#storyLine');
  line.hidden = modeSelect.value !== 'story' || isBonusLevel || state === S.WIN || state === S.TITLE;
  if (!line.hidden) {
    const words = getActiveStory().match(/\S+/g) || [];
    const mark = document.createElement('mark');
    mark.textContent = words[levelIndex];
    line.replaceChildren(words.slice(0,levelIndex).join(' ')+' ',mark,' '+words.slice(levelIndex+1).join(' '));
  }
  if (isBonusLevel) {
    acornDisplay.textContent = levelStats.correct;
    totalAcornsDisplay.textContent = level.letters.length;
  } else {
    acornDisplay.textContent = overallAcornIndex;
    totalAcornsDisplay.textContent = TOTAL_ACORNS;
  }
  treeSelect.value = getLevel()?.treeId || '';
  // Keep the main adventure result across trees and bonus practice until restart.
  const accuracyStats = regularStats || overallStats;
  const pct = accuracyStats.total > 0 ? Math.round(accuracyStats.correct / accuracyStats.total * 100) : 0;
  accuracyDisplay.textContent = accuracyStats.total > 0 ? `Accuracy: ${pct}%` : '';
  accuracyDisplay.hidden = accuracyStats.total <= 0;
}

// ─── Mode switching ───
const modeSelect = document.getElementById('modeSelect');
const layoutIndicator = document.getElementById('layoutIndicator');
const confirmOverlay = document.getElementById('confirmOverlay');
const confirmClose = document.getElementById('confirmClose');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');
let pendingMode = null;
let cachedLayout = null; // 'lt', 'other', null
modeSelect.dataset.prev = 'random';

function fitTreeSelect() {
  if (!treeSelect.options.length) return;
  const context = document.createElement('canvas').getContext('2d');
  const style = getComputedStyle(treeSelect);
  context.font = style.font;
  const letterSpacing = parseFloat(style.letterSpacing) || 0;
  const longest = Object.values(TREES).reduce((max, tree) => {
    const label = tree.name.trim();
    return Math.max(max, context.measureText(label).width + label.length * letterSpacing);
  }, 0);
  // Reserve space for both padding and the native dropdown arrow.
  treeSelect.style.width = `${Math.ceil(longest + 44)}px`;
}

document.fonts?.ready.then(fitTreeSelect);
window.addEventListener('resize', fitTreeSelect);

function updateTreeSelect() {
  const route=ROUTES[world.value]||ROUTES.journey;
  const available=new Set(route);
  const randomOption = new Option(state === S.TITLE ? 'Random Tree' : '', '');
  treeSelect.replaceChildren(randomOption, ...sortedTreeEntries()
    .filter(([id])=>testSceneId||available.has(id))
    .map(([id, tree]) => new Option(tree.name, id)));
  if(!testSceneId&&selectedStartTreeId&&!available.has(selectedStartTreeId)){
    selectedStartTreeId='';
    startTreeSelectedByUser=false;
  }
  treeSelect.value = state === S.TITLE || state === S.WIN ? selectedStartTreeId : (getLevel()?.treeId || '');
  fitTreeSelect();
}

updateTreeSelect();

function updateLayoutIndicator() {
  if (modeSelect.value !== 'lithuanian') {
    layoutIndicator.style.display = 'none';
    return;
  }
  layoutIndicator.style.display = 'inline-flex';
  if (cachedLayout === 'lt') {
    layoutIndicator.innerHTML = '<span class="layout-dot green"></span> LT';
  } else if (cachedLayout === 'other') {
    layoutIndicator.innerHTML = '<span class="layout-dot red"></span> <s>LT</s>';
  } else {
    layoutIndicator.innerHTML = '<span class="layout-dot gray"></span> LT?';
  }
}

async function detectKeyboardLayout() {
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
      const layout = await navigator.keyboard.getLayoutMap();
      const ltChars = ['ą','č','ę','ė','į','š','ų','ū','ž'];
      for (const [, char] of layout) {
        if (ltChars.includes(char)) { cachedLayout = 'lt'; break; }
      }
      if (cachedLayout === null) cachedLayout = 'other';
    }
  } catch {}
  if (cachedLayout === null) {
    const langs = navigator.languages || [navigator.language || ''];
    if (langs.some(l => l.startsWith('lt'))) cachedLayout = 'lt';
  }
  updateLayoutIndicator();
}

function applyMode(forceFlight = false, retainedScene = null) {
  const mode = pendingMode || modeSelect.value;
  if (!hasPlayableContent(mode)) {
    pendingMode = null;
    modeSelect.value = modeSelect.dataset.prev || 'random';
    state = S.TITLE;
    winOverlay.classList.remove('show');
    selectPath(mode);
    startOverlay.classList.add('show');
    return;
  }
  modeSelect.dataset.prev = mode;
  pendingMode = null;
  const config = GAME_MODES[mode];
  if (!['words', 'story'].includes(mode)) activity.value = mode;
  selectPath(['words', 'story'].includes(mode) ? mode : 'letters');
  savePreferences();
  MODE_ALPHABET = config.alphabet.split('');

  const route = ROUTES[world.value] || ROUTES.journey;
  const reading = mode === 'words' || mode === 'story';
  let groups = config.getLevels ? config.getLevels() : config.levels;
  const lettersToPlace = reading ? null : (mode === 'sequential' ? [...config.alphabet] : groups.flat());
  const requestedStartTreeId = retainedScene?.treeId || (testSceneId ? selectedStartTreeId :
    (startTreeSelectedByUser ? selectedStartTreeId : ''));
  startTreeSelectedByUser = false;
  const treeSequence = [];
  let treePool = [];
  function nextTree() {
    if (!treeSequence.length && requestedStartTreeId) return requestedStartTreeId;
    if (!treePool.length) {
      treePool = shuffleArray([...route]);
      const previousTree = treeSequence[treeSequence.length - 1];
      const lastIndex = treePool.length - 1;
      if (treePool.length > 1 && treePool[lastIndex] === previousTree) {
        [treePool[0], treePool[lastIndex]] = [treePool[lastIndex], treePool[0]];
      }
    }
    return treePool.pop();
  }
  if (reading) {
    for (let i = 0; i < groups.length; i++) {
      treeSequence.push(mode === 'story' && i % STORY_WORDS_PER_SCENE !== 0
        ? treeSequence[i - 1] : nextTree());
    }
  } else {
    groups = [];
    const globalMax = Number.isInteger(placementSettings.maxAcorns) ? Math.max(1, Math.min(26, placementSettings.maxAcorns)) : 10;
    const capacityFor = id => Math.min(12, Number.isInteger(TREES[id].maxAcorns)
      ? Math.max(1, TREES[id].maxAcorns) : globalMax);
    // Choose the tree count first, then reserve room for every remaining letter.
    const targetCount = lettersToPlace.length === 26 ? (Math.random() < .5 ? 3 : 4)
      : Math.min(2, lettersToPlace.length);
    for (let i = 0; i < targetCount; i++) treeSequence.push(nextTree());
    const capacities = treeSequence.map(capacityFor);
    // Honour unusually small editor capacities even if they require extra trees.
    while (capacities.reduce((sum, size) => sum + size, 0) < lettersToPlace.length) {
      const id = nextTree();
      treeSequence.push(id);
      capacities.push(capacityFor(id));
    }
    const minimums = capacities.map(limit => Math.min(limit, lettersToPlace.length === 26 ? 6 : 1));
    while (minimums.reduce((sum, size) => sum + size, 0) > lettersToPlace.length) {
      const index = minimums.findIndex(size => size > 1);
      if (index < 0) break;
      minimums[index]--;
    }
    capacities.forEach((limit, index) => {
      const futureCapacity = capacities.slice(index + 1).reduce((sum, size) => sum + size, 0);
      const futureMinimum = minimums.slice(index + 1).reduce((sum, size) => sum + size, 0);
      const low = Math.max(minimums[index], lettersToPlace.length - futureCapacity);
      const high = Math.min(limit, lettersToPlace.length - futureMinimum);
      const count = low + Math.floor(Math.random() * (high - low + 1));
      groups.push(lettersToPlace.splice(0, count));
    });
  }
  lastPipDirection = null;
  lastArtworkDirection = null;
  artworkDirectionRun = 0;
  const storyTextWords = mode === 'story' ? storyWords(getActiveStory()) : [];
  let storyDirections;
  LEVELS = groups.map((group,i) => {
    const treeId = treeSequence[i];
    const tree = TREES[treeId];
    const letters = [...group];
    if (mode === 'story' && i % STORY_WORDS_PER_SCENE === 0) {
      storyDirections = i === 0 && retainedScene ? retainedScene : chooseLevelDirections();
    }
    const directions = mode === 'story' ? {...storyDirections}
      : i === 0 && retainedScene ? retainedScene : chooseLevelDirections(reading);
    const {mirror} = directions;
    if (mode === 'sequential') {
      letters.sort();
      if (!mirror) letters.reverse();
    }
    const layout = levelSceneLayout(tree, mode === 'story' ? 1 : letters.length, directions);
    return {...tree,...layout,treeId,letters,storyWord:storyTextWords[i]};
  });

  TOTAL_ACORNS = mode === 'story' ? LEVELS.length : LEVELS.reduce((sum, l) => sum + l.letters.length, 0);

  updateTreeSelect();
  rebuildKeyboard();
  updateLayoutIndicator();
  if (mode === 'lithuanian') detectKeyboardLayout();
  startGame(0, forceFlight, retainedScene !== null);
}

function restartReadingContent(mode) {
  if (state === S.TITLE || modeSelect.dataset.prev !== mode) return;
  const level = getLevel();
  const retainedScene = level ? {
    treeId: level.treeId, mirror: level.mirror, artMirrored: level.artMirrored,
  } : null;
  applyMode(false, retainedScene);
}

// forest.js synchronizes the library selections before these handlers run.
document.getElementById('wordHudSelect').addEventListener('change', () => restartReadingContent('words'));
document.getElementById('storyHudSelect').addEventListener('change', () => restartReadingContent('story'));

function cancelModeChange() {
  modeSelect.value = modeSelect.dataset.prev || 'random';
  confirmOverlay.classList.remove('show');
  pendingMode = null;
}

modeSelect.addEventListener('change', () => {
  if (state === S.TITLE || state === S.WIN) {
    pendingMode = modeSelect.value;
    applyMode(true);
  } else {
    confirmOverlay.classList.add('show');
    pendingMode = modeSelect.value;
  }
});

confirmYes.addEventListener('click', () => {
  confirmOverlay.classList.remove('show');
  modeSelect.dataset.prev = pendingMode;
  applyMode(true);
  pendingMode = null;
});

confirmNo.addEventListener('click', cancelModeChange);
confirmClose.addEventListener('click', cancelModeChange);
confirmOverlay.addEventListener('click', (e) => {
  if (e.target === confirmOverlay) cancelModeChange();
});

// ─── Game flow ───
let gameStartPending = false;
async function startGame(treeIndex, forceFlight = false, replaceCurrentContent = false) {
  if (gameStartPending) return;
  queuedEarlyKey = null;
  const startingFromMenu = state === S.TITLE || state === S.WIN;
  const initialIndex = treeIndex !== undefined ? treeIndex : (CFG.levelOverride >= 1 && CFG.levelOverride <= LEVELS.length ? CFG.levelOverride - 1 : 0);
  // Start audio while the original player gesture is still active.
  if (startingFromMenu) {
    gameStartPending = true;
    for (const effect of [finishSound, wrongSound, angrySound, eatSound, whooshSound, sparkleSound, encourageSound, ...clankSounds]) { effect.preload = 'auto'; effect.load(); }
    cancelScheduledMenuMusicStart();
    stopMenuMusic();
    const button = document.getElementById('startBtn');
    const previousLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Loading…';
    await Promise.all([
      prepareScene(LEVELS[initialIndex]), loadSquirrelImages(),
      requestImage(ACORN_IMG, 'assets/gameplay/acorn.png'),
      ...(LEVELS[initialIndex]?.weather === 'snow' ? [requestImage(SNOWY_ACORN_IMG, 'assets/gameplay/acorn-snowy.png')] : [])
    ]);
    button.disabled = false;
    button.textContent = previousLabel;
    gameStartPending = false;
  }
  prefetchRoute(LEVELS.slice(initialIndex + 1));
  document.activeElement?.blur();
  state = S.FLYING;
  if (supportOverlay.hidden) {
    cancelScheduledMenuMusicStart();
    stopMenuMusic();
    if (soundMode === 2) bgMusic?.play().catch(() => {});
  }
  squirrelSnow = 0;
  squirrelSnowElapsed = 0;
  sceneDecorationAnimationStarts = new WeakMap();
  pipAnimationStarted=frameTime;
  gamePipVisibility=createPipVisibilityClock();
  sceneDecorationAnimationSceneId = null;
  if (treeIndex !== undefined) {
    levelIndex = treeIndex;
  } else if (CFG.levelOverride >= 1 && CFG.levelOverride <= LEVELS.length) {
    levelIndex = CFG.levelOverride - 1;
  } else {
    levelIndex = 0;
  }
  acorns = [];
  particles = [];
  stars = [];
  currentAcornIndex = 0;
  resetStoryWord();
  sq.y = CFG.sqFlyStartY;
  sq.mouthOpen = false;
  sq.dazed = false;
  sq.chompTimer = 0;
  sq.dazedTimer = 0;
  shakeTimer = 0;
  flyTimer = 0;
  sq.flyOut = 0;
  animatingAcorn = null;
  wrongStreak = 0;
  correctStreak = 0;
  correctThresholdIndex = 0;
  encouragementTimer = 0;
  encouragementType = '';
  pendingEncouragement = '';
  levelStats = { correct: 0, total: 0 };
  overallStats = { correct: 0, total: 0 };
  wrongLetters = [];
  bonusLevels = [];
  bonusLevelIndex = 0;
  isBonusLevel = false;
  bonusStats = { correct: 0, total: 0 };
  regularStats = null;
  masteredLetters = new Set();
  overallAcornIndex = 0;
  startOverlay.classList.remove('show');
  winOverlay.classList.remove('show');
  MODE_ALPHABET.forEach(ch => { const k = keyEls[ch]; if (k) k.className = 'key'; });
  startFlying(false, forceFlight, replaceCurrentContent);
  if (replaceCurrentContent && state === S.FLYING) updateFlying(FLY_DURATION);
  syncHUD();
}

function generateBonusLevels() {
  const groups = [];
  const treeCount = LEVELS.length;
  const reading = modeSelect.value === 'words' || modeSelect.value === 'story';
  for (let i = 0; i < wrongLetters.length; i += 7) {
    const treeIdx = Math.floor(Math.random() * treeCount);
    const base = LEVELS[treeIdx];
    const letters = wrongLetters.slice(i, i + 7);
    const tree = TREES[base.treeId];
    const layout = levelSceneLayout(tree, letters.length, chooseLevelDirections(reading));
    if (!layout.mirror) letters.reverse();
    groups.push({...tree, ...layout, letters, treeIdx, treeId:base.treeId});
  }
  return groups;
}

function nextLevel() {
  if (isBonusLevel) {
    bonusStats.correct += levelStats.correct;
    bonusStats.total += levelStats.total;
    bonusLevelIndex++;
    if (bonusLevelIndex >= bonusLevels.length) {
      win();
      return;
    }
    levelStats = { correct: 0, total: 0 };
    levelIndex = bonusLevels[bonusLevelIndex].treeIdx;
    startFlying();
    syncHUD();
    return;
  }

  const previousLevel = getLevel();
  levelIndex++;
  if (levelIndex >= LEVELS.length) {
    if (!['words', 'story'].includes(modeSelect.dataset.prev) && document.getElementById('learnerToggle').checked && wrongLetters.length > 0) {
      regularStats = { ...overallStats };
      bonusLevels = generateBonusLevels();
      bonusLevelIndex = 0;
      isBonusLevel = true;
      levelIndex = bonusLevels[0].treeIdx;
      levelStats = { correct: 0, total: 0 };
      startFlying();
      syncHUD();
      return;
    }
    win();
    return;
  }
  if (isStoryRound()) {
    resetStoryWord();
    if (levelIndex % STORY_WORDS_PER_SCENE !== 0) {
      const {letters, storyWord} = getLevel();
      Object.assign(getLevel(), previousLevel, {letters, storyWord});
      acorns = generateAcorns();
      currentAcornIndex = 0;
      idleTimer = 0;
      state = S.WAITING;
      positionSquirrelForCurrentAcorn();
      updateKeyboard(letters);
      showStoryEncouragement();
      syncHUD();
      return;
    }
    if (!testLevelOptions) getLevel().mirror = !previousLevel.mirror;
  }
  levelStats = { correct: 0, total: 0 };
  startFlying();
  syncHUD();
}

function win() {
  queuedEarlyKey = null;
  document.querySelector('#storyLine').hidden = true;
  if (isBonusLevel) {
    bonusStats.correct += levelStats.correct;
    bonusStats.total += levelStats.total;
  }
  state = S.WIN;
  shakeTimer = 0;
  storyShakeTimer = 0;
  playSFX(finishSound);
  const src = regularStats || overallStats;
  const pct = src.total > 0 ? Math.round(src.correct / src.total * 100) : 0;
  document.querySelector('#winOverlay .win-message').textContent = pct >= 90
    ? 'Amazing work! You’re an acorn superstar!'
    : pct >= 75 ? 'Great work! Pip is proud of you!'
    : pct >= 50 ? 'Well done! You’re getting stronger!'
    : 'You did it! Every try helps you grow!';
  const overallAccuracy = document.createElement('span');
  overallAccuracy.textContent = `Overall Accuracy: ${pct}%`;
  winAccuracy.replaceChildren(overallAccuracy);
  if (bonusStats.total > 0) {
    const bpct = Math.round(bonusStats.correct / bonusStats.total * 100);
    const bonusAccuracy = document.createElement('span');
    bonusAccuracy.textContent = `Bonus Accuracy: ${bpct}%`;
    winAccuracy.append(bonusAccuracy);
  }
  winOverlay.classList.add('show');
  document.getElementById('playAgainBtn').focus({preventScroll:true});
}

// ─── Update ───
let squirrelSnow = 0;
let squirrelSnowElapsed = 0;
function update(dt) {
  if (state === S.TITLE || state === S.WIN) {
    // Gameplay shake must not survive while its timer is paused on these screens.
    shakeTimer = 0;
    storyShakeTimer = 0;
    squirrelSnow = 0;
    squirrelSnowElapsed = 0;
    updateParticles(dt);
    updateStars(dt);
    return;
  }

  if (shakeTimer > 0) {
    shakeTimer -= dt;
    if (shakeTimer < 0) shakeTimer = 0;
  }
  if (storyMistakeTimer > 0) storyMistakeTimer = Math.max(0, storyMistakeTimer - dt);
  if (storyShakeTimer > 0) storyShakeTimer = Math.max(0, storyShakeTimer - dt);

  if (state === S.FLYING) {
    updateFlying(dt);
  }

  if (state === S.STORY_HOP) updateStoryHop(dt);
  if (state === S.EATING) updateEating(dt);
  if (state === S.BONKED) updateBonking(dt);

  if (weatherForCurrentTree() === 'snow' && state === S.WAITING &&
      Math.abs(sq.targetX - sq.x) < 3 && idleTimer > 2000) {
    squirrelSnow = Math.min(1, squirrelSnow + dt / 6000);
    squirrelSnowElapsed += dt;
  } else if (squirrelSnow > 0) {
    if (weatherForCurrentTree() === 'snow' && state !== S.FLYING && squirrelSnow > .1) {
      spawnParticles(sq.x, sq.y - 85, '#eafaff', Math.ceil(squirrelSnow * 10));
    }
    squirrelSnow = 0;
    squirrelSnowElapsed = 0;
  } else {
    squirrelSnowElapsed = 0;
  }

  // Smooth squirrel movement toward current acorn target
  if (state === S.WAITING || state === S.EATING || state === S.BONKED) {
    if (sq.hopDuration > 0) {
      sq.hopElapsed = Math.min(sq.hopElapsed + dt, sq.hopDuration);
      if (sq.hopElapsed >= sq.hopDuration) sq.hopDuration = 0;
    }
    const lerpFactor = 1 - Math.pow(1 - CFG.sqLerp, dt / FRAME_MS);
    sq.x += (sq.targetX - sq.x) * lerpFactor;
    if (getLevel().perch) {
      sq.y = squirrelYForX(getLevel(), sq.x);
    } else {
      sq.y += (sq.targetY - sq.y) * lerpFactor;
    }
    if (sq.flyOut > 0) sq.flyOut += (0 - sq.flyOut) * lerpFactor;
  }

  if (state === S.LEVEL_COMPLETE) {
    levelCompleteTimer += dt;
    if (levelCompleteTimer >= LEVEL_COMPLETE_DELAY && !(isLetterActivity() && encouragementTimer > 0)) {
      nextLevel();
    }
  }

  if (state === S.WAITING || state === S.EATING || state === S.BONKED) {
    if (sq.chompTimer > 0) {
      sq.chompTimer -= dt;
      if (sq.chompTimer <= 0) sq.mouthOpen = false;
    }
    if (sq.dazedTimer > 0) {
      sq.dazedTimer -= dt;
      if (sq.dazedTimer <= 0) sq.dazed = false;
    }
  }

  if (state === S.WAITING) idleTimer += dt;

  if (encouragementTimer > 0) {
    encouragementTimer -= dt;
    if (encouragementTimer <= 0) {
      encouragementTimer = 0;
      encouragementType = '';
    }
  }

  if (queuedEarlyKey && state === S.WAITING && encouragementTimer <= 0 &&
      !confirmOverlay.classList.contains('show') && !helpOverlay.classList.contains('show')) {
    const queued = queuedEarlyKey;
    queuedEarlyKey = null;
    const keyEl = keyEls[queued.key.toLowerCase()];
    const wasPressed = keyEl?.classList.contains('pressed');
    handleKeyDown({...queued, target: document.body, preventDefault() {}});
    if (!wasPressed) keyEl?.classList.remove('pressed');
  }

  updateParticles(dt);
  updateStars(dt);
}

// ─── Draw ───
let frameTime = 0;
let lastGameplayBackground = null;
function orientLevelArtwork() {
  if (!getLevel()?.artMirrored) return;
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
}

function draw(dt) {
  frameTime += dt;
  const backgroundIntensity=sceneEnvironmentOpacity();
  const menuTransition=state===S.TITLE?currentMenuBackgroundTransition():null;
  ctx.save();
  if(menuTransition)ctx.clearRect(0,0,W,H);

  // Shake
  if (shakeTimer > 0 && state !== S.TITLE && state !== S.WIN) {
    const intensity = (shakeTimer / FRAME_MS) * 0.4;
    ctx.translate(rand(-intensity, intensity), rand(-intensity, intensity));
  }

  if (state !== S.TITLE) {
    const bg = getLevelBg();
    ctx.save();
    if (bg?.loaded) {
      lastGameplayBackground = {img:bg.img, mirrored:!!getLevel()?.artMirrored};
    }
    if (lastGameplayBackground) {
      if (lastGameplayBackground.mirrored) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      ctx.drawImage(lastGameplayBackground.img, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#87CEEB';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  } else {
    if(menuTransition){
      drawMenuBackgroundImage(menuTransition.to,1);
      drawMenuBackgroundImage(menuTransition.from,1-menuTransition.progress);
    }else drawMenuBackgroundImage(menuBackgroundSceneId,1);
  }

  const sceneLevel = state === S.TITLE ? menuBackgroundScene(menuBackgroundSceneId) : getLevel();
  const currentWeather = sceneLevel?.weather || 'clear';
  if (state !== S.WIN) {
    if(state===S.TITLE){
      if(menuTransition){
        drawMenuBackgroundAtmosphere(menuBackgroundScene(menuTransition.from),frameTime,1-menuTransition.progress);
        drawMenuBackgroundAtmosphere(menuBackgroundScene(menuTransition.to),frameTime,menuTransition.progress);
      }else drawMenuBackgroundAtmosphere(sceneLevel,frameTime,1);
    }else{
      ctx.save();
      orientLevelArtwork();
      drawEnvironmentLight(ctx, frameTime, W, H, sceneLevel?.artId || '');
      ctx.restore();
      if (currentWeather === 'snow') drawWinter(ctx, frameTime, W, H);
      if (currentWeather === 'rain') drawRain(ctx, frameTime, W, H);
    }
  }
  if (state !== S.TITLE && backgroundIntensity < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - backgroundIntensity;
    ctx.fillStyle = '#fff9e9';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (state !== S.WIN) {
    if(state===S.TITLE){
      ctx.save();
      if(menuBackgroundMirrored(menuBackgroundSceneId)){ctx.translate(W,0);ctx.scale(-1,1);}
      drawSceneDecorations(sceneLevel,frameTime,menuTransition?.progress??1);
      ctx.restore();
    }
    else{
      ctx.save();
      orientLevelArtwork();
      drawSceneDecorations(sceneLevel, frameTime, 1, false);
      ctx.restore();
    }
  }
  // Bonus level label (on canvas, top center)
  if (isBonusLevel && state !== S.TITLE && state !== S.WIN) {
    ctx.save();
      ctx.font = 'bold 42px "Varela Round", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText('⭐ Bonus Tree').width;
    const ph = 56;
    const px = (W - tw - 40) / 2;
    const py = 30;
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(px, py, tw + 40, ph, ph / 2);
    ctx.fill();
    ctx.filter = 'none';
    ctx.fillStyle = '#FFF';
    ctx.fillText('⭐ Bonus Tree', W / 2, py + ph / 2);
    ctx.restore();
  }

  drawParticles();

  // Flying trail
  drawFlyingTrail();

  // Keep the encouragement sign visible above all scene decorations.
  const signInFront = encouragementTimer > 0 && encouragementType === 'dontgiveup' &&
    (winterSkin ? SANTA_IMAGES : SQ_IMAGES).dontgiveup.loaded;
  if (signInFront && state !== S.TITLE && state !== S.WIN) {
    ctx.save();
    orientLevelArtwork();
    drawSceneDecorations(sceneLevel, frameTime, 1, true);
    ctx.restore();
  }

  // Squirrel first (so acorns render on top)
  if (state !== S.TITLE && state !== S.WIN) {
    drawSquirrelImage(frameTime);
    if (state !== S.FLYING) {
      ctx.save();
      ctx.globalAlpha = backgroundIntensity;
      drawSquirrelWeather(ctx, frameTime, sq.x, sq.y, CFG.sqSize, squirrelFacesRight(), currentWeather);
      ctx.restore();
    }
  }

  if (!signInFront && state !== S.TITLE && state !== S.WIN) {
    ctx.save();
    orientLevelArtwork();
    drawSceneDecorations(sceneLevel, frameTime, 1, true);
    ctx.restore();
  }

  // Acorns on top of squirrel (above the branch, never hidden)
  if (state !== S.FLYING && state !== S.TITLE && state !== S.WIN) {
    drawAcornsOnBranch();
  }

  if (state !== S.WIN) {
    if(state===S.TITLE){
      const weatherLayers=menuTransition
        ? [{level:menuBackgroundScene(menuTransition.from),opacity:1-menuTransition.progress},{level:menuBackgroundScene(menuTransition.to),opacity:menuTransition.progress}]
        : [{level:sceneLevel,opacity:1}];
      for(const layer of weatherLayers){
        ctx.save();
        ctx.globalAlpha*=backgroundIntensity*layer.opacity;
        if(layer.level?.weather==='snow')drawWinter(ctx,frameTime,W,H,true);
        if(layer.level?.weather==='rain')drawRain(ctx,frameTime,W,H,true);
        ctx.restore();
      }
    }else{
      ctx.save();
      ctx.globalAlpha = backgroundIntensity;
      if (currentWeather === 'snow') drawWinter(ctx, frameTime, W, H, true);
      if (currentWeather === 'rain') drawRain(ctx, frameTime, W, H, true);
      ctx.restore();
    }
  }

  drawStars();

  ctx.restore();
}

// ─── Game loop ───
let lastTime = 0;
let requiredKeyElement = null;
function gameLoop(time) {
  const elapsed = lastTime === 0 ? FRAME_MS : Math.min(time - lastTime, 200);
  const dt = elapsed * (testLevelOptions?.speed ?? 1);
  lastTime = time;
  update(dt);
  const next = keyEls[nextTypingTarget()?.letter];
  if (next !== requiredKeyElement) {
    requiredKeyElement?.classList.remove('required-letter');
    next?.classList.add('required-letter');
    requiredKeyElement = next;
  }
  draw(dt);
  requiredKeyElement?.style.setProperty('--pulse', targetPulse().toFixed(3));
  requestAnimationFrame(gameLoop);
}

function returnToMenu() {
  cancelMusicFade();musicTracks.forEach((track,index)=>{track.pause();track.volume=SND.music.tracks[index]?.vol??.5;});
  state = S.TITLE;
  shakeTimer = 0;
  storyShakeTimer = 0;
  isBonusLevel = false;
  selectedStartTreeId='';
  startTreeSelectedByUser=false;
  winOverlay.classList.remove('show');
  document.querySelector('#storyLine').hidden = true;
  selectPath(selectedPath);
  updateTreeSelect();
  startOverlay.classList.add('show');
  scheduleMenuMusicStart(MENU_MUSIC_RETURN_DELAY_MS);
  document.getElementById('startBtn').focus({preventScroll:true});
}
document.querySelector('#homeBtn').onclick = returnToMenu;
document.querySelector('#winMenuBtn').onclick = returnToMenu;
// ─── Events ───
document.getElementById('startBtn').addEventListener('click', () => { try { applyMode(); } catch(e) { console.error(e); } });
document.getElementById('playAgainBtn').addEventListener('click', () => { try { applyMode(); } catch(e) { console.error(e); } });

// ─── Init ───
startOverlay.classList.add('show');
startMenuMusic();
rebuildKeyboard();
syncHUD();
updateKeyboard([]);
updateLayoutIndicator();
// Load the embedded support page once the first menu scene has had priority.
const prepareSupport = () => {
  if (!supportFrame.hasAttribute('src')) supportFrame.src = 'src/support.html?embedded=1&v=20261211-jpeg-backgrounds';
};
prepareScene(TREES[menuBackgroundSceneId], menuBackgroundSceneId);
prepareMenuBackground(menuBackgroundSceneId).then(() => {
  // Warm the other menu backgrounds as soon as the first scene is available.
  for (const id of new Set(Object.values(MENU_WORLD_SCENES))) {
    if (id !== menuBackgroundSceneId) prepareMenuBackground(id);
  }
  if ('requestIdleCallback' in window) requestIdleCallback(prepareSupport, {timeout:3000});
  else setTimeout(prepareSupport, 1000);
});
if (testSceneId && selectedStartTreeId) applyMode();
gameLoop(0);

// Fit controls using their rendered dimensions, including browser zoom and fonts.
const responsiveHud = document.querySelector('.hud');
const selectionGroup = document.getElementById('hudSelections');
const selectionHome = document.querySelector('.hud-left');
const selectionToggle = document.getElementById('hudExpand');
const selectionDrawer = document.createElement('div');
selectionDrawer.className = 'hud-selection-drawer';
selectionDrawer.hidden = true;
responsiveHud.after(selectionDrawer);
let selectionDrawerOpen = false;
let responsiveFrame = 0;
let selectionsCollapsed = null;
function scheduleResponsiveControls() {
  if (!responsiveFrame) responsiveFrame = requestAnimationFrame(() => {
    responsiveFrame = 0;
    fitResponsiveControls();
  });
}
function fitResponsiveControls() {
  const movingControls = [...responsiveHud.children];
  const before = movingControls.map(el => el.getBoundingClientRect());
  selectionHome.append(selectionGroup);
  const needed = [...responsiveHud.children].filter(el => el !== selectionToggle && !el.hidden)
    .reduce((sum, el) => sum + (el.classList.contains('hud-story-area')
      ? Math.max(155, [...el.children].filter(child => !child.hidden).reduce((w, child) => w + child.getBoundingClientRect().width + 6, 0))
      : el.getBoundingClientRect().width), 0) + 32;
  const collapsed = needed > responsiveHud.clientWidth - (selectionsCollapsed ? 48 : 24);
  selectionToggle.hidden = !collapsed;
  if (collapsed) selectionDrawer.append(selectionGroup);
  selectionDrawer.hidden = !collapsed || !selectionDrawerOpen;
  selectionToggle.setAttribute('aria-expanded', String(collapsed && selectionDrawerOpen));
  selectionToggle.setAttribute('aria-label', selectionDrawerOpen ? 'Hide game selections' : 'Show game selections');
  selectionToggle.textContent = selectionDrawerOpen ? '⌃' : '⌄';
  if (selectionsCollapsed !== null && collapsed !== selectionsCollapsed &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    movingControls.forEach((el, index) => {
      const after = el.getBoundingClientRect();
      if (!before[index].width || !after.width) return;
      el.animate([
        {transform:`translate(${before[index].left - after.left}px, ${before[index].top - after.top}px)`},
        {transform:'translate(0, 0)'}
      ], {duration:180, easing:'ease-out'});
    });
    if (collapsed) selectionToggle.animate([{opacity:0}, {opacity:1}], {duration:180});
  }
  selectionsCollapsed = collapsed;
  fitKeyStrip();
}
selectionToggle.addEventListener('click', () => {
  selectionDrawerOpen = !selectionDrawerOpen;
  scheduleResponsiveControls();
});
selectionDrawer.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    selectionDrawerOpen = false;
    selectionToggle.focus();
    scheduleResponsiveControls();
  }
});
function fitKeyStrip() {
  const width = Math.min(keyboardRow.clientWidth, canvas.getBoundingClientRect().width);
  for (const row of keyboardRow.children) {
    const keys = [...row.children];
    keys.forEach(key => key.classList.remove('width-hidden'));
    row.style.removeProperty('--key-fit-scale');
    if (!keys.length || !width) continue;
    const keyWidth = keys[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const budget = Math.max(keyWidth, width - keyWidth * 2);
    const inactive = keys.filter(key => !key.classList.contains('active') &&
      !key.classList.contains('required-letter') && !key.classList.contains('highlight'));
    const candidates = [];
    while (inactive.length) {
      candidates.push(inactive.shift());
      if (inactive.length) candidates.push(inactive.pop());
    }
    let visible = keys.length;
    for (const key of candidates) {
      if (visible * (keyWidth + gap) - gap <= budget) break;
      key.classList.add('width-hidden');
      visible--;
    }
    row.style.setProperty('--key-fit-scale', Math.min(1, budget / Math.max(1, visible * (keyWidth + gap) - gap)));
  }
}
const controlsResizeObserver = new ResizeObserver(scheduleResponsiveControls);
controlsResizeObserver.observe(gameContainer);
controlsResizeObserver.observe(responsiveHud);
document.addEventListener('change', scheduleResponsiveControls);
new MutationObserver(scheduleResponsiveControls).observe(accuracyDisplay, {childList:true, characterData:true, attributes:true, attributeFilter:['hidden']});
new MutationObserver(records => {
  if (records.some(record => record.type === 'childList' ||
    record.oldValue?.replace(/width-hidden/g, '').trim() !== record.target.className.replace(/width-hidden/g, '').trim())) scheduleResponsiveControls();
}).observe(keyboardRow, {subtree:true, childList:true, attributes:true, attributeOldValue:true, attributeFilter:['class']});
window.addEventListener('resize', scheduleResponsiveControls);
document.fonts?.ready.then(scheduleResponsiveControls);
scheduleResponsiveControls();

// Use the scene's dimensions rather than viewport breakpoints: the menu may be
// constrained by window height, fullscreen letterboxing, or browser zoom.
const titleBookOverlay = document.getElementById('startOverlay');
function fitTitleBook() {
  const {width, height} = titleBookOverlay.getBoundingClientRect();
  if (!width || !height) return;
  const scale = Math.min(1, Math.max(0, width - 32) / 920, Math.max(0, height - 64) / 650);
  titleBookOverlay.style.setProperty('--title-book-scale', scale);
}
new ResizeObserver(fitTitleBook).observe(titleBookOverlay);
window.addEventListener('resize', fitTitleBook);
fitTitleBook();
