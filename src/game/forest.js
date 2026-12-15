const testParams = new URLSearchParams(location.search);
const requestedTestScene = testParams.get('testScene');
const testSceneId = Object.hasOwn(TREES, requestedTestScene) ? requestedTestScene : null;
function readTestNumber(key, min, max) {
  const raw = testParams.get(key);
  if (!raw?.trim()) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : null;
}
const testLevelOptions = testSceneId ? {
  background: readTestNumber('testBackground', 0, 100),
  skin: testParams.get('testSkin'),
  direction: testParams.get('testDirection'),
  speed: (readTestNumber('testSpeed', 50, 200) ?? 100) / 100,
  fallCrunch: testParams.get('testFallCrunch') !== '0',
  showCutoffDot: testParams.get('testCutoffDot') === '1',
} : null;

const world = document.querySelector('#world');
const activity = document.querySelector('#activity');
const modes = document.querySelector('#modeSelect');
for (const option of modes.options) {
  if (!['words', 'story'].includes(option.value)) activity.append(option.cloneNode(true));
}
let selectedPath = 'letters';
function selectPath(path) {
  selectedPath = path;
  for (const button of document.querySelectorAll('[data-path]')) {
    button.setAttribute('aria-pressed', String(button.dataset.path === path));
  }
  document.querySelector('#letterOptions').hidden = path !== 'letters';
  document.querySelector('#wordOptions').hidden = path !== 'words';
  document.querySelector('#storyOptions').hidden = path !== 'story';
  document.querySelector('#hudStory').hidden = path !== 'story';
  document.querySelector('#hudWords').hidden = path !== 'words';
  document.querySelector('#pathHint').textContent = {
    letters:'Follow the golden acorn from branch to branch.',
    words:'Spell each word by gathering its acorns in order.',
    story:'Follow Pip through a woodland tale, one word at a time.'
  }[path];
  document.querySelector('#startBtn').textContent = 'PLAY';
  modes.value = path === 'letters' ? activity.value : path;
  updatePlayButton();
}
document.querySelectorAll('[data-path]').forEach(button => button.onclick = () => selectPath(button.dataset.path));
activity.onchange = () => selectPath('letters');
selectPath('letters');
let winterSkin = true;
const portrait = document.querySelector('#portrait');
const portraitPreview = document.querySelector('#portraitPreview');
const skinImage = isWinter => isWinter
  ? 'assets/squirrels/christmas/christmas-idle.png'
  : 'assets/squirrels/classic/classic-idle.png';
function alignPortraitAnchor(image, scale, bottomGap) {
  if (!image.complete || !image.naturalWidth) return;
  const size = Number.parseFloat(getComputedStyle(image).width) || image.clientWidth;
  if (!size) return;
  const placement = pipSpritePlacement(image, size * scale, size * scale);
  image.style.setProperty('--pip-anchor-x', `${placement.left + size * scale / 2}px`);
  image.style.setProperty('--pip-anchor-y', `${placement.top}px`);
  image.style.setProperty('--pip-anchor-bottom-gap', `${bottomGap}px`);
  image.style.setProperty('--pip-anchor-scale', scale);
}
function alignPortraits() {
  const scale = winterSkin ? 1 : 1.09;
  portrait.style.setProperty('--portrait-scale', scale);
  alignPortraitAnchor(portrait, scale, 0);
  alignPortraitAnchor(portraitPreview, 1, 91);
}
portrait.addEventListener('load', alignPortraits);
portraitPreview.addEventListener('load', alignPortraits);
new ResizeObserver(alignPortraits).observe(document.querySelector('.portrait-stage'));
alignPortraits();
function changeSkin(direction) {
  const previousImage = portrait.src;
  winterSkin = !winterSkin;
  savePreferences();
  portraitPreview.src = previousImage;
  portrait.src = skinImage(winterSkin);
  portrait.alt = winterSkin ? 'Pip wearing a Santa hat and knitted scarf' : 'Classic woodland squirrel';
  document.querySelector('#skinName').textContent = winterSkin ? 'Santa Pip' : 'Classic Pip';
  const scale = winterSkin ? 1 : 1.09;
  alignPortraits();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    portrait.animate([
      {opacity:0,transform:`translateX(calc(-50% + ${direction * 40}px)) scale(${scale * .9})`},
      {opacity:1,transform:`translateX(-50%) scale(${scale})`}
    ],{duration:320,easing:'cubic-bezier(.2,.75,.25,1)'});
}
document.querySelector('#prevSkin').onclick = () => changeSkin(-1);
document.querySelector('#nextSkin').onclick = () => changeSkin(1);
const lists = document.querySelector('#lists');
const stories = document.querySelector('#stories');
const wordListCount = document.querySelector('#wordListCount');
const storyCount = document.querySelector('#storyCount');
const storyHudSelect = document.querySelector('#storyHudSelect');
const mainPage = document.querySelector('#bookMain');
const editor = document.querySelector('#bookEditor');
const editorChoice = document.querySelector('#editorChoice');
const entries = document.querySelector('#entries');
const entryWordLength = document.querySelector('#entryWordLength');
const listName = document.querySelector('#listName');
const editorMessage = document.querySelector('#editorMessage');
const deleteConfirm = document.querySelector('#deleteConfirm');
let editorKind = 'words';
let tale = '';
function getActiveStory() { return tale; }
const defaultWords = [
  ['Winter words', ['snow', 'pine', 'frost', 'bell', 'star']],
  ['Žodžiai', ['riešutas', 'uoga', 'lapas', 'pelė', 'šokis']],
];
const defaultStories = [
  ['Pip and the little bird', 'Pip sees a light. A little bird sits by the oak. Pip brings a nut and they rest.'],
  ['Pipas ir žvaigždė', 'Į mišką krito maža žvaigždė. Pipas ją rado ir užkopė į eglę, kad grąžintų ją į dangų.'],
  ['Stebuklingas kankorėžis', 'Kalėdų naktį voveraitė rado stebuklingą kankorėžį. Pasodinusi jo sėklelę sniege, išaugino spindinčią eglutę, kuri visiems miško žvėreliams dovanojo šilumą ir džiaugsmą.'],
  
];
const STORY_WORD_PATTERN = /[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+/g;
const STORY_TEXT_PATTERN = /^[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+(?:[.,!?]*\s+[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+)*[.,!?]*$/;
const STORY_LIBRARY_KEY = 'acorn.stories';
const HIDDEN_DEFAULT_STORIES_KEY = 'acorn.hiddenDefaultStories';
const HIDDEN_DEFAULT_WORDS_KEY = 'acorn.hiddenDefaultWordLists';
const defaultWordNames = new Set(defaultWords.map(([name]) => name));
const legacyDefaultWordNames = new Set(['Winter words']);
const defaultStoryNames = new Set(defaultStories.map(([name]) => name));
const legacyDefaultStoryNames = new Set(['Pip and the little bird']);
function storyWords(text) {
  return text.normalize('NFC').match(STORY_WORD_PATTERN) || [];
}

function validWords(words) {
  return Array.isArray(words) && words.length > 0 && words.every(word => typeof word === 'string' && /^[a-ząčęėįšųūž]{1,20}$/.test(word));
}
function validStory(story) {
  if (typeof story !== 'string') return false;
  const normalized = story.normalize('NFC').trim();
  const words = storyWords(normalized);
  return STORY_TEXT_PATTERN.test(normalized) && words.length > 0 && words.every(word => word.length <= 20);
}
function loadWordLibrary() {
  let savedEntries = [];
  let hasSavedLibrary = false;
  let hiddenNames = new Set();
  let hasHiddenNames = false;
  try {
    const saved = localStorage.getItem('acorn.wordLists');
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        hasSavedLibrary = true;
        savedEntries = parsed.filter(item => Array.isArray(item) && typeof item[0] === 'string' &&
          item[0].trim() && validWords(item[1]));
      }
    }
    const hidden = localStorage.getItem(HIDDEN_DEFAULT_WORDS_KEY);
    if (hidden !== null) {
      const parsed = JSON.parse(hidden);
      if (Array.isArray(parsed)) {
        hasHiddenNames = true;
        hiddenNames = new Set(parsed.filter(name => typeof name === 'string'));
      }
    }
  } catch (_) {}

  // Preserve older players' choice to delete the original built-in list.
  if (hasSavedLibrary && !hasHiddenNames) {
    for (const name of legacyDefaultWordNames) {
      if (!savedEntries.some(([savedName]) => savedName === name)) hiddenNames.add(name);
    }
  }

  const library = new Map(defaultWords.filter(([name]) => !hiddenNames.has(name)));
  for (const [name, words] of savedEntries) {
    if (!hiddenNames.has(name)) library.set(name, words);
  }
  return {library, hiddenNames};
}
const {library: packs, hiddenNames: hiddenDefaultWordNames} = loadWordLibrary();
function saveWordLibrary(library, hiddenNames) {
  localStorage.setItem(HIDDEN_DEFAULT_WORDS_KEY, JSON.stringify([...hiddenNames]));
  localStorage.setItem('acorn.wordLists', JSON.stringify([...library]));
}
function loadStoryLibrary() {
  let savedEntries = [];
  let hasSavedLibrary = false;
  let hiddenNames = new Set();
  let hasHiddenNames = false;
  try {
    const saved = localStorage.getItem(STORY_LIBRARY_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        hasSavedLibrary = true;
        savedEntries = parsed.filter(item => Array.isArray(item) && typeof item[0] === 'string' &&
          item[0].trim() && validStory(item[1]));
      }
    }
    const hidden = localStorage.getItem(HIDDEN_DEFAULT_STORIES_KEY);
    if (hidden !== null) {
      const parsed = JSON.parse(hidden);
      if (Array.isArray(parsed)) {
        hasHiddenNames = true;
        hiddenNames = new Set(parsed.filter(name => typeof name === 'string'));
      }
    }
  } catch (_) {}

  // Older versions saved the entire visible library. Missing built-ins in that
  // saved list therefore represent stories the player chose to delete.
  if (hasSavedLibrary && !hasHiddenNames) {
    for (const name of legacyDefaultStoryNames) {
      if (!savedEntries.some(([savedName]) => savedName === name)) hiddenNames.add(name);
    }
  }

  const library = new Map(defaultStories.filter(([name]) => !hiddenNames.has(name)));
  for (const [name, story] of savedEntries) {
    if (!hiddenNames.has(name)) library.set(name, story);
  }
  return {library, hiddenNames};
}
const {library: storyPacks, hiddenNames: hiddenDefaultStoryNames} = loadStoryLibrary();
function saveStoryLibrary(library, hiddenNames) {
  localStorage.setItem(HIDDEN_DEFAULT_STORIES_KEY, JSON.stringify([...hiddenNames]));
  localStorage.setItem(STORY_LIBRARY_KEY, JSON.stringify([...library]));
}
const entryLabel = document.querySelector('#entryLabel');
function routeAcornLimit() {
  const route = ROUTES[world.value] || ROUTES.journey || [];
  const fallback = Number.isInteger(placementSettings.maxAcorns) ? placementSettings.maxAcorns : 10;
  const limits = route.map(id => {
    const value = Number.isInteger(TREES[id]?.maxAcorns) ? TREES[id].maxAcorns : fallback;
    return Math.max(1, Math.min(26, value));
  });
  return limits.length ? Math.min(...limits) : Math.max(1, Math.min(26, fallback));
}
function hasWordOverLimit(text, limit) {
  return storyWords(text).some(word => word.length > limit);
}
function updateCurrentWordLength() {
  const text = entries.value;
  const cursor = entries.selectionStart ?? text.length;
  let length = 0;
  for (const match of text.matchAll(/[A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž]+/g)) {
    const start = match.index;
    const end = start + match[0].length;
    if (cursor >= start && cursor <= end) {
      length = match[0].length;
      break;
    }
    if (cursor < start) break;
  }
  entryWordLength.textContent = `Length: ${length}`;
}
function updateStoryReviewIndicator() {
  const limit = routeAcornLimit();
  const selectedStory = storyPacks.get(stories.value) || '';
  const selectedNeedsReview = hasWordOverLimit(selectedStory, limit);
  const editingStory = editorKind === 'story' && !editor.hidden;
  const editorStory = editingStory ? entries.value : (storyPacks.get(editorChoice.value) || '');
  const editorNeedsReview = editingStory && hasWordOverLimit(editorStory, limit);
  const warning = `Needs review: a word exceeds the ${limit}-acorn capacity of a level on this woodland route.`;
  const mark = (element, needsReview) => {
    if (!element) return;
    element.classList.toggle('story-needs-review', needsReview);
    if (needsReview) element.dataset.tooltip = warning;
    else delete element.dataset.tooltip;
  };
  mark(stories, selectedNeedsReview);
  mark(storyHudSelect, selectedNeedsReview);
  mark(editorChoice, editorKind === 'story' && hasWordOverLimit(storyPacks.get(editorChoice.value) || '', limit));
  mark(entries, editorNeedsReview);
  mark(entryLabel, editorNeedsReview);
}

function fillChoices(select, library, selected, emptyLabel) {
  select.replaceChildren(...Array.from(library.keys(), name => {
    return new Option(name, name);
  }));
  if (!library.size) select.add(new Option(emptyLabel, ''));
  select.value = library.has(selected) ? selected : (library.keys().next().value || '');
}

const hoverTooltip = document.querySelector('#hoverTooltip');
const HOVER_TARGETS = 'button, select, input, textarea, label, [role="button"], .key, [data-tooltip]';
function hoverTarget(node) {
  return node instanceof Element ? node.closest(HOVER_TARGETS) : null;
}
function labelTooltipText(label) {
  if (!label) return '';
  const clone = label.cloneNode(true);
  clone.querySelectorAll('input, select, button, textarea, output, .toggle-wrap, .toggle-slider').forEach(node => node.remove());
  return clone.textContent.trim().replace(/\s+/g, ' ');
}
function hoverTextFor(target) {
  if (target.classList?.contains('layout-placeholder')) return '';
  const tooltipLabel = target.matches('input, textarea') ? target.labels?.[0] : null;
  const visibleName = target.matches('select')
    ? target.selectedOptions[0]?.textContent.trim() || ''
    : target.matches('label')
      ? labelTooltipText(target)
      : target.matches('input, textarea')
        ? labelTooltipText(tooltipLabel) || target.placeholder || ''
        : target.textContent.trim().replace(/\s+/g, ' ');
  const candidates = [
    target.dataset.tooltip,
    tooltipLabel?.dataset.tooltip,
    target.title,
    target.matches('select') ? '' : target.getAttribute('aria-label'),
  ].map(text => text?.trim()).filter(Boolean);
  const normalize = text => text.replace(/\s+/g, ' ').toLocaleLowerCase();
  const detail = candidates.find(text => normalize(text) !== normalize(visibleName)) || '';
  if (target.matches('select')) return [visibleName, detail].filter(Boolean).join(' — ');
  if (visibleName && target.scrollWidth > target.clientWidth) {
    return [visibleName, detail].filter(Boolean).join(' — ');
  }
  return detail;
}
function showHoverTooltip(target) {
  const text = hoverTextFor(target);
  if (!text) return hideHoverTooltip();
  hoverTooltip.textContent = text;
  hoverTooltip.hidden = false;
  const rect = target.getBoundingClientRect();
  const tooltipRect = hoverTooltip.getBoundingClientRect();
  const left = Math.max(12, Math.min(rect.left, innerWidth - tooltipRect.width - 12));
  const top = rect.top > tooltipRect.height + 12
    ? rect.top - tooltipRect.height - 8
    : rect.bottom + 8;
  hoverTooltip.style.left = `${left}px`;
  hoverTooltip.style.top = `${top}px`;
  if (target !== document.activeElement) return;
  target.setAttribute('aria-describedby', 'hoverTooltip');
}
function hideHoverTooltip() {
  hoverTooltip.hidden = true;
  document.querySelector('[aria-describedby="hoverTooltip"]')?.removeAttribute('aria-describedby');
}
document.addEventListener('pointerover', event => {
  const target = hoverTarget(event.target);
  if (!target || target.contains(event.relatedTarget)) return;
  showHoverTooltip(target);
});
document.addEventListener('pointerout', event => {
  const target = hoverTarget(event.target);
  if (target && !target.contains(event.relatedTarget)) hideHoverTooltip();
});
document.addEventListener('focusin', event => {
  const target = hoverTarget(event.target);
  if (target) showHoverTooltip(target);
});
document.addEventListener('focusout', event => {
  const target = hoverTarget(event.target);
  if (target && !target.contains(event.relatedTarget)) hideHoverTooltip();
});
document.addEventListener('change', event => {
  const target = hoverTarget(event.target);
  if (target) showHoverTooltip(target);
});
document.addEventListener('pointermove', event => {
  const target = hoverTarget(event.target);
  if (target?.matches('select') && !hoverTooltip.hidden && hoverTooltip.textContent !== hoverTextFor(target)) {
    showHoverTooltip(target);
  }
});
document.addEventListener('pointerdown', hideHoverTooltip);
window.addEventListener('scroll', hideHoverTooltip, true);
function refreshLibraries(wordName = lists.value, storyName = stories.value) {
  fillChoices(lists, packs, wordName, 'No lists yet');
  fillChoices(document.querySelector('#wordHudSelect'), packs, lists.value, 'No lists yet');
  fillChoices(stories, storyPacks, storyName, 'No stories yet');
  fillChoices(storyHudSelect, storyPacks, stories.value, 'No stories yet');
  wordListCount.textContent = '(' + packs.size + ' word ' + (packs.size === 1 ? 'list' : 'lists') + ')';
  storyCount.textContent = '(' + storyPacks.size + ' ' + (storyPacks.size === 1 ? 'story' : 'stories') + ')';
  updateStoryReviewIndicator();
  updatePlayButton();
}
function hasPlayableContent(mode) {
  if (mode === 'words') return packs.has(lists.value);
  if (mode === 'story') return storyPacks.has(stories.value);
  return true;
}
function updatePlayButton() {
  const button = document.querySelector('#startBtn');
  if (button) button.disabled = !hasPlayableContent(selectedPath);
}
GAME_MODES.words = {
  alphabet: 'abcdefghijklmnopqrstuvwxyząčęėįšųūž',
  getLevels() {
    const words = [...(packs.get(lists.value) || [])];
    return (document.querySelector('#shuffleWords').checked ? shuffleArray(words) : words).map(word => [...word]);
  }
};
GAME_MODES.story = {
  alphabet: 'abcdefghijklmnopqrstuvwxyząčęėįšųūž',
  getLevels() {
    tale = (storyPacks.get(stories.value) || '').normalize('NFC');
    return storyWords(tale).map(word => [...word.toLowerCase()]);
  }
};
refreshLibraries('Winter words', defaultStories[0][0]);

function showEditor(kind) {
  editorKind = kind;
  mainPage.hidden = true;
  editor.hidden = false;
  document.querySelector('#editorTitle').textContent = kind === 'words' ? 'Word lists' : 'Stories';
  document.querySelector('#entryLabel').textContent = kind === 'words' ?
    'Words, one per line (1–20 letters)' : 'Story (English or Lithuanian, up to 20 letters per word)';
  refreshEditor(kind === 'words' ? lists.value : stories.value);
  document.querySelector('#editorBack').focus();
}
function refreshEditor(selected) {
  const library = editorKind === 'words' ? packs : storyPacks;
  fillChoices(editorChoice, library, selected, 'New item');
  const item = library.get(editorChoice.value);
  listName.value = editorChoice.value;
  entries.value = item ? (editorKind === 'words' ? item.join('\n') : item) : '';
  editorMessage.textContent = '';
  deleteConfirm.hidden = true;
  document.querySelector('#deleteEntry').disabled = !item;
  updateCurrentWordLength();
  updateStoryReviewIndicator();
}
function closeEditor() {
  editor.hidden = true;
  mainPage.hidden = false;
  deleteConfirm.hidden = true;
  (editorKind === 'words' ? document.querySelector('#manage') : document.querySelector('#manageStory')).focus();
}
document.querySelector('#manage').onclick = () => showEditor('words');
document.querySelector('#manageStory').onclick = () => showEditor('story');
document.querySelector('#editorBack').onclick = closeEditor;
editorChoice.onchange = () => refreshEditor(editorChoice.value);
entries.addEventListener('input', () => {
  updateCurrentWordLength();
  updateStoryReviewIndicator();
});
for (const event of ['click', 'keyup', 'select', 'focus'])
  entries.addEventListener(event, updateCurrentWordLength);
world.addEventListener('change', updateStoryReviewIndicator);
document.querySelector('#newEntry').onclick = () => {
  editorChoice.value = '';
  listName.value = '';
  entries.value = '';
  editorMessage.textContent = '';
  deleteConfirm.hidden = true;
  document.querySelector('#deleteEntry').disabled = true;
  updateCurrentWordLength();
  updateStoryReviewIndicator();
  listName.focus();
};
document.querySelector('#deleteEntry').onclick = () => {
  document.querySelector('#deleteConfirmText').textContent = `Delete this ${editorKind === 'words' ? 'list' : 'story'}?`;
  deleteConfirm.hidden = false;
};
document.querySelector('#cancelDelete').onclick = () => { deleteConfirm.hidden = true; };
document.querySelector('#confirmDelete').onclick = () => {
  const library = editorKind === 'words' ? packs : storyPacks;
  const next = new Map(library);
  const name = editorChoice.value;
  next.delete(name);
  const nextHiddenWords = new Set(hiddenDefaultWordNames);
  const nextHidden = new Set(hiddenDefaultStoryNames);
  if (editorKind === 'words' && defaultWordNames.has(name)) nextHiddenWords.add(name);
  if (editorKind === 'story' && defaultStoryNames.has(name)) nextHidden.add(name);
  try {
    if (editorKind === 'words') saveWordLibrary(next, nextHiddenWords);
    else saveStoryLibrary(next, nextHidden);
  }
  catch { editorMessage.textContent = 'Could not save your changes in this browser.'; return; }
  library.delete(name);
  if (editorKind === 'words') {
    hiddenDefaultWordNames.clear();
    for (const hiddenName of nextHiddenWords) hiddenDefaultWordNames.add(hiddenName);
  } else {
    hiddenDefaultStoryNames.clear();
    for (const hiddenName of nextHidden) hiddenDefaultStoryNames.add(hiddenName);
  }
  refreshLibraries();
  refreshEditor('');
  savePreferences();
};
document.querySelector('#saveList').onclick = () => {
  const name = listName.value.trim();
  const library = editorKind === 'words' ? packs : storyPacks;
  const value = editorKind === 'words' ? entries.value.trim().toLowerCase().split(/\s+/) : entries.value.trim().normalize('NFC').replace(/\s+/g, ' ');
  if (!name || !(editorKind === 'words' ? validWords(value) : validStory(value))) {
    editorMessage.textContent = editorKind === 'words' ?
      'Add a name and English or Lithuanian words of 1–20 letters.' :
      'Add a name and an English or Lithuanian story with words of up to 20 letters.';
    return;
  }
  if (library.has(name) && name !== editorChoice.value) {
    editorMessage.textContent = 'That name is already in use.';
    return;
  }
  const next = new Map(library);
  const nextHiddenWords = new Set(hiddenDefaultWordNames);
  const nextHidden = new Set(hiddenDefaultStoryNames);
  if (editorChoice.value && editorChoice.value !== name) {
    next.delete(editorChoice.value);
    if (editorKind === 'words' && defaultWordNames.has(editorChoice.value)) nextHiddenWords.add(editorChoice.value);
    if (editorKind === 'story' && defaultStoryNames.has(editorChoice.value)) nextHidden.add(editorChoice.value);
  }
  next.set(name, value);
  if (editorKind === 'words' && defaultWordNames.has(name)) nextHiddenWords.delete(name);
  if (editorKind === 'story' && defaultStoryNames.has(name)) nextHidden.delete(name);
  try {
    if (editorKind === 'words') saveWordLibrary(next, nextHiddenWords);
    else saveStoryLibrary(next, nextHidden);
  }
  catch { editorMessage.textContent = 'Could not save your changes in this browser.'; return; }
  library.clear();
  for (const [itemName, itemValue] of next) library.set(itemName, itemValue);
  if (editorKind === 'words') {
    hiddenDefaultWordNames.clear();
    for (const hiddenName of nextHiddenWords) hiddenDefaultWordNames.add(hiddenName);
  } else {
    hiddenDefaultStoryNames.clear();
    for (const hiddenName of nextHidden) hiddenDefaultStoryNames.add(hiddenName);
  }
  if (editorKind === 'words') refreshLibraries(name, stories.value);
  else refreshLibraries(lists.value, name);
  refreshEditor(name);
  editorMessage.textContent = 'Saved!';
  savePreferences();
};
lists.addEventListener('change', () => { refreshLibraries(); savePreferences(); });
document.querySelector('#wordHudSelect').addEventListener('change', event => { refreshLibraries(event.target.value, stories.value); savePreferences(); });
stories.addEventListener('change', () => { refreshLibraries(lists.value, stories.value); savePreferences(); });
storyHudSelect.addEventListener('change', () => { refreshLibraries(lists.value, storyHudSelect.value); savePreferences(); });
let environmentOpacity = 0.8;
const flakes = Array.from({length: 100}, (_, i) => ({
  x: Math.random(), y: Math.random(), near: i % 4 === 0,
  phase: Math.random() * Math.PI * 2
}));
function makeRainLayer(count, phase) {
  return Array.from({length: count}, (_, i) => {
    const spread = (i + .5) / count;
    const vertical = (i * .618033988749895 + phase) % 1;
    const jitter = Math.sin((i + 1) * 127.1 + phase * 311.7) * .32;
    return {x: (spread + jitter / count + 1) % 1, y: vertical};
  });
}
const rainLayers = {background: makeRainLayer(110, .17), foreground: makeRainLayer(56, .63)};
function drawWinter(ctx, time, width, height, foreground = false) {
  ctx.save();
  for (const f of flakes) {
    if (f.near !== foreground) continue;
    const speed = f.near ? .095 : .032;
    ctx.fillStyle = f.near ? '#f3faffba' : '#cce8ff88';
    ctx.beginPath();
    ctx.arc(f.x*width + 18*Math.sin(time*.0006+f.phase),(f.y*height+time*speed)%height,f.near?5:2,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
function drawRain(ctx, time, width, height, foreground = false) {
  ctx.save();
  ctx.strokeStyle = foreground ? 'rgba(220, 244, 255, .55)' : 'rgba(190, 225, 245, .35)';
  ctx.lineWidth = foreground ? 2.5 : 1.4;
  const offset = (time * .04) % width;
  const speed = foreground ? .72 : .38;
  for (const drop of (foreground ? rainLayers.foreground : rainLayers.background)) {
    const x = ((drop.x * width - offset) % width + width) % width;
    const y = (drop.y * height + time * speed) % height;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x - (foreground ? 8 : 4), y + (foreground ? 26 : 14)); ctx.stroke();
  }
  ctx.restore();
}

// Subtle atmospheric lighting is separate from the illustrated tree artwork.
function drawEnvironmentLight(ctx, time, width, height, treeId) {
  const night = ['lantern', 'moon', 'rain', 'halloween-night', 'halloween-rain'].includes(treeId);
  const day = ['frost', 'winter-dawn', 'spring', 'summer'].includes(treeId);
  ctx.save();
  if (day) {
    const glow = ctx.createRadialGradient(width * .68, height * .2, 0, width * .68, height * .2, width * .28);
    glow.addColorStop(0, 'rgba(255, 242, 204, .15)');
    glow.addColorStop(1, 'rgba(255, 242, 204, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
  if (night) {
    for (let i = 0; i < 16; i++) {
      const x = width * (.27 + ((i * 47) % 65) / 100);
      const y = height * (.08 + ((i * 31) % 35) / 100);
      const alpha = .15 + .35 * (1 + Math.sin(time * .0014 + i * 2.1)) / 2;
      ctx.fillStyle = 'rgba(255, 246, 202, ' + alpha + ')';
      ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 2.2 : 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Flickering warm light follows the actual painted windows, not the weather.
  const windows = {
    lantern: [[.049,.187,48], [.056,.435,66], [.197,.445,18], [.273,.548,15], [.92,.47,18]],
    'winter-village': [[.128,.33,52], [.252,.59,24], [.405,.72,13], [.844,.61,20]]
  }[treeId] || [];
  for (let i = 0; i < windows.length; i++) {
    const [px, py, radius] = windows[i];
    const x = px * width, y = py * height;
    const alpha = .08 + .035 * (1 + Math.sin(time * .002 + i * 1.7)) / 2;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, 'rgba(255, 206, 93, ' + alpha + ')');
    glow.addColorStop(1, 'rgba(255, 177, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

function drawSquirrelWeather(ctx, time, x, y, size, mirrored, weatherType) {
  const direction = mirrored ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction * size / 312, size / 312);
  if (weatherType === 'rain') {
    ctx.strokeStyle = 'rgba(220, 245, 255, .8)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    // Three staggered drops land around the head, tail and branch.
    const points = [[-38, -112], [72, -103], [-105, 110], [105, 110]];
    points.forEach(([px, py], index) => {
      const progress = ((time + index * 190) % 850) / 850;
      if (progress > .25) return;
      const radius = progress * 32;
      ctx.globalAlpha = (1 - progress * 4) * sceneEnvironmentOpacity();
      ctx.beginPath(); ctx.moveTo(px - radius, py - radius * .4); ctx.lineTo(px - radius - 4, py - radius - 3);
      ctx.moveTo(px + radius, py - radius * .4); ctx.lineTo(px + radius + 4, py - radius - 3); ctx.stroke();
    });
  }
  ctx.restore();
}
let bellContext;
function ringBell() {
  if (!window.AudioContext) return;
  bellContext ||= new AudioContext();
  for (const hz of [880,1320]) {
    const tone=bellContext.createOscillator(), gain=bellContext.createGain();
    tone.frequency.value=hz;
    gain.gain.setValueAtTime(.055,bellContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001,bellContext.currentTime+.8);
    tone.connect(gain); gain.connect(bellContext.destination); tone.start(); tone.stop(bellContext.currentTime+.8);
  }
}

const themeSelect = document.querySelector('#themeSelect');
function applyTheme(value) {
  const theme = value === 'light' || value === 'default' ? 'light' : 'dark';
  document.body.dataset.theme = theme;
  themeSelect.value = theme;
}
try {
  applyTheme(localStorage.getItem('acorn.theme'));
} catch (_) {
  applyTheme('dark');
}
themeSelect.addEventListener('change', () => {
  applyTheme(themeSelect.value);
  try { localStorage.setItem('acorn.theme', themeSelect.value); } catch (_) {}
});

// Settings are optional: the game remains playable when browser storage is disabled.
function savePreferences() {
  if (testLevelOptions) return;
  try {
    const treeControl=document.querySelector('#treeSelect');
    const selectedTree=treeControl?.value||treeControl?.dataset.savedTreeId||'';
    if(treeControl&&selectedTree)treeControl.dataset.savedTreeId=selectedTree;
    localStorage.setItem('acorn.preferences', JSON.stringify({
      path: selectedPath, activity: activity.value, skin: winterSkin,
      world: world.value,
      list: lists.value, story: stories.value, shuffle: document.querySelector('#shuffleWords').checked,
      learner: document.querySelector('#learnerToggle').checked,
      fastMuncher: document.querySelector('#fastMuncherToggle').checked,
      tree: selectedTree,
    }));
  } catch {}
}
function restorePreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem('acorn.preferences') || '{}');
    const treeControl=document.querySelector('#treeSelect');
    if(treeControl&&typeof saved.tree==='string')treeControl.dataset.savedTreeId=saved.tree;
    if ([...activity.options].some(o => o.value === saved.activity)) activity.value = saved.activity;
    if ([...world.options].some(o => o.value === saved.world)) world.value = saved.world;
    if ([...lists.options].some(o => o.value === saved.list)) lists.value = saved.list;
    if ([...stories.options].some(o => o.value === saved.story)) refreshLibraries(lists.value, saved.story);
    document.querySelector('#shuffleWords').checked = saved.shuffle === true;
    if (typeof saved.learner === 'boolean') document.querySelector('#learnerToggle').checked = saved.learner;
    document.querySelector('#fastMuncherToggle').checked = saved.fastMuncher === true;
    if (saved.skin === false && winterSkin) changeSkin(-1);
    else if (saved.skin === true && !winterSkin) changeSkin(1);
    selectPath(['letters', 'words', 'story'].includes(saved.path) ? saved.path : 'letters');
  } catch {}
}
restorePreferences();
if (testLevelOptions?.skin === 'classic' && winterSkin) changeSkin(-1);
else if (testLevelOptions?.skin === 'christmas' && !winterSkin) changeSkin(1);
setBackgroundOpacity(testLevelOptions?.background ?? 80, false);
savePreferences();
for (const element of [activity, world, lists, document.querySelector('#shuffleWords'), document.querySelector('#learnerToggle'), document.querySelector('#fastMuncherToggle')]) {
  element.addEventListener('change', savePreferences);
}
document.querySelectorAll('[data-path]').forEach(button => button.addEventListener('click', savePreferences));

function setBackgroundOpacity(value, persist = true) {
  environmentOpacity = Math.max(0, Math.min(100, Math.round(Number(value) / 5) * 5)) / 100;
  const slider = document.querySelector('#backgroundOpacity');
  slider.value = String(Math.round(environmentOpacity * 100));
  document.querySelector('#opacityValue').textContent = slider.value + '%';
  if (persist) savePreferences();
}
function showBookPage(page) {
  mainPage.hidden = page !== 'main';
  editor.hidden = page !== 'editor';
  document.querySelector('#bookSettings').hidden = page !== 'settings';
}
document.querySelector('#settingsOpen').addEventListener('click', () => showBookPage('settings'));
document.querySelector('#settingsBack').addEventListener('click', () => showBookPage('main'));
document.querySelector('#backgroundOpacity').addEventListener('input', event => setBackgroundOpacity(event.target.value));
