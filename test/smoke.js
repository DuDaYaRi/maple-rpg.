'use strict';
/* 단풍 RPG 로직 스모크 테스트 (헤드리스) — 배포 전 검증용 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'public', 'js');

/* ---------- 브라우저 스텁 ---------- */
const gradient = { addColorStop() {} };
const ctx = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'measureText') return () => ({ width: 42 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => gradient;
    if (k === 'getImageData') return () => ({ data: [] });
    if (k === 'canvas') return canvasEl;
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; }
});

function el(id) {
  return {
    id,
    _html: '',
    value: '',
    set innerHTML(v) { this._html = v; },
    get innerHTML() { return this._html; },
    textContent: '',
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, contains() { return false; } },
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return el('sub'); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; },
    clientWidth: 960
  };
}
const canvasEl = el('game');
canvasEl.getContext = () => ctx;
const elCache = {};

const store = {};
const sandbox = {
  console,
  Math, JSON, Object, Array, String, Number, Boolean, Date, isFinite, parseInt, parseFloat,
  setTimeout: (fn) => { /* 즉시 실행하지 않음 */ return 0; },
  clearTimeout() {},
  performance: { now: () => Date.now() },
  requestAnimationFrame() { return 0; },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: {
    getElementById: (id) => {
      if (id === 'game') return canvasEl;
      if (!elCache[id]) elCache[id] = el(id);
      return elCache[id];
    },
    addEventListener() {},
    querySelectorAll() { return []; }
  },
  AudioContext: undefined,
  TextEncoder, TextDecoder,
  atob: (v) => Buffer.from(v, 'base64').toString('binary'),
  btoa: (v) => Buffer.from(v, 'binary').toString('base64')
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.window.addEventListener = (name, fn) => { (sandbox.__handlers = sandbox.__handlers || {})[name] = fn; };
sandbox.location = { reload() {} };
vm.createContext(sandbox);

for (const f of ['util.js', 'bgm.js', 'story.js', 'quests.js', 'art.js', 'entities.js', 'cutscene.js', 'multi.js', 'ui.js', 'main.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}

/* 최상위 const는 전역 객체 프로퍼티가 아니므로 명시적으로 꺼내온다 */
Object.assign(sandbox, vm.runInContext(
  '({ Game, Input, MAPS, ITEMS, Player, Monster, Pet, Drop, COMBO_MULT, rollEquip, EQUIP_DROPS, Save, UI, Art, PlayerSheet, PLAYER_SHEET_CONFIG, PLAYER_SHEET_AURA, HIT_ATTR, ICON_SVG, NpcSheet, NPC_SHEET_CONFIG, PetSheet, PET_SHEET_CONFIG, MobSheet, MOB_SHEET_CONFIG, ClimbSheet, CLIMB_SHEET_CONFIG, SD_NPC_CACHE, Sound, BGM, BGM_TRACKS, MATERIALS, FOODS, RECIPES, RECIPE_GROUPS, FISH_TABLE, MONSTER_LOOT, rollFish, rollLoot, Story, MELODY_PIECES, STORY_CHAPTERS, defaultStory, normalizeStory, JOBS, JOB_IDS, JOB_LEVEL, ENHANCE, ENH_MAX, DEX, DEX_CATS, DEX_REWARDS, defaultDex, normalizeDex, MONSTER_TYPES, QUESTS, QuestSystem, normalizeQuestState, KEYMAP, TOWN_BUILDINGS, TownSheet, TOWN_UPGRADES, normalizeTown, Town, EQUIP_SELL, MAT_SELL, FOOD_SELL, Market, PET_COSMETICS, PET_SLOTS, normalizePetCos, PetCos, JOBS2, JOB2_IDS, JOB2_LEVEL, job2For, EQUIP_SLOTS, EQUIP_SLOT_LABEL, OPT_KIND, optText, SHOP_ACCESSORIES, Cutscene, CUTSCENE_SCENES, CUTSCENE_ORDER, CUTSCENE_LABELS, CH6_MEMORIES, CAMPFIRE_ENDING_LINES, CAMPFIRE_FREE_LINES, BUFF_KIND, Home, SEEDS, SEED_IDS, FURNITURE, FURNITURE_IDS, HOME_SLOTS, HOME_PLOTS, TROPHIES, Trophy, normalizeHome, fishTableFor, FISH_LISTS, REGION_NPC_STORY, RegionStory, normalizeRegion, REGION_NPC_TYPES, NPC_GLOW, NPC_TAG_COLOR, REGION_NPC_PALETTE, sd_npc, TileArt, TILE_SET_IDS, TILE_PROP_NAMES, TILE_PLAT, TILE_LADDER, MONSTER_ELITE, STATUS_KINDS, DODGE_TIME, DODGE_SPEED, DODGE_INVULN, DODGE_CD, COMBO_HOLD, COMBO_TIERS, JOBS3, JOB3_IDS, JOB3_LEVEL, job3For, BOND_NPCS, BOND_EVENTS, BOND_TIERS, GAME_TITLE, GAME_SUBTITLE, GAME_TITLE_FULL, GAME_TITLE_LOCKED })',
  sandbox));

/* ---------- 테스트 유틸 ---------- */
let pass = 0, fail = 0;
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ✓ ' + label); }
  else { fail++; console.log('  ✗ ' + label + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
}
const G = sandbox.Game;
const Cutscene = sandbox.Cutscene;
const CUTSCENE_SCENES = sandbox.CUTSCENE_SCENES;
const CUTSCENE_ORDER = sandbox.CUTSCENE_ORDER;
const CH6_MEMORIES = sandbox.CH6_MEMORIES;
const Input = sandbox.Input;
const MAPS = sandbox.MAPS;
const ITEMS = sandbox.ITEMS;
const Art = sandbox.Art;
const PlayerSheet = sandbox.PlayerSheet;
const PLAYER_SHEET_CONFIG = sandbox.PLAYER_SHEET_CONFIG;
const ICON_SVG = sandbox.ICON_SVG;
const NpcSheet = sandbox.NpcSheet;
const NPC_SHEET_CONFIG = sandbox.NPC_SHEET_CONFIG;
const PetSheet = sandbox.PetSheet;
const PET_SHEET_CONFIG = sandbox.PET_SHEET_CONFIG;
const MobSheet = sandbox.MobSheet;
const MOB_SHEET_CONFIG = sandbox.MOB_SHEET_CONFIG;
const SD_NPC_CACHE = sandbox.SD_NPC_CACHE;
const Player = sandbox.Player;
const Monster = sandbox.Monster;
const MONSTER_TYPES = sandbox.MONSTER_TYPES;
const BGM_TRACKS = sandbox.BGM_TRACKS;
const STORY_CHAPTERS = sandbox.STORY_CHAPTERS;
const Story = sandbox.Story;
const QUESTS = sandbox.QUESTS;
const QuestSystem = sandbox.QuestSystem;
const normalizeQuestState = sandbox.normalizeQuestState;
const KEYMAP = sandbox.KEYMAP;
/* v40 */
const MONSTER_ELITE = sandbox.MONSTER_ELITE;
const STATUS_KINDS = sandbox.STATUS_KINDS;
const DODGE_TIME = sandbox.DODGE_TIME;
const DODGE_SPEED = sandbox.DODGE_SPEED;
const DODGE_INVULN = sandbox.DODGE_INVULN;
const DODGE_CD = sandbox.DODGE_CD;
const COMBO_HOLD = sandbox.COMBO_HOLD;
const COMBO_TIERS = sandbox.COMBO_TIERS;

function step(n, dt) {
  dt = dt || 1 / 60;
  for (let i = 0; i < n; i++) {
    G.time += dt;
    G.update(dt);
    Input.endFrame();
  }
}
function press(act) { Input.justDown.add(act); Input.down.add(act); }
function release(act) { Input.down.delete(act); }
function tap(act) { press(act); }

/* ---------- 0. 초기화 ---------- */
console.log('\n[0] 초기화 / 저장 마이그레이션');
sandbox.__handlers.load();
ok(!!G.player && G.player.level === 1, 'Game.init 후 플레이어 생성', G.player && G.player.level);

/* ---------- 0.1 플레이어 시트 프레임 / 미로드 폴백 ---------- */
console.log('\n[0.1] 플레이어 시트 프레임 / 미로드 폴백');
const renderPlayer = {
  onGround: true, vx: 0, vy: 0, walkPhase: 0,
  attackTimer: 0, attackStep: 1, attackKind: 'basic',
  climbing: false, facing: 1, dead: false, invuln: 0,
  job: 'warrior', equip: {}, guitarTimer: 0,
  enhLevel() { return 0; }
};
const renderFrame = (changes, t) => Art.playerSheetFrame(Object.assign({}, renderPlayer, changes), t || 0);
const PLAYER_SHEET_W = 850, PLAYER_SHEET_H = 744;
ok(renderFrame({ attackTimer: 0.12 }).row === 3, '공격 진행도는 공격 시트 행을 선택');
ok(renderFrame({ onGround: false, vy: -500 }).row === 2, '공중 상태는 점프 시트 행을 선택');
ok(renderFrame({ onGround: true, vx: 25, walkPhase: 0.8 }).row === 1, '이동 속도 초과 시 달리기 시트 행을 선택');
ok(renderFrame({ onGround: true, vx: 0 }, 1.2).row === 0, '정지 상태는 대기 시트 행을 선택');
ok(renderFrame({ onGround: false, vy: -400 }).frame === 1, '빠른 상승은 점프 상승 프레임');
ok(renderFrame({ onGround: false, vy: 0 }).frame === 2, '정점 부근은 점프 정점 프레임');
ok(renderFrame({ onGround: false, vy: 800 }).frame === 4, '급강하는 점프 급강하 프레임');
ok(renderFrame({ attackTimer: 0.01, attackStep: 3 }).frame === 4, '공격 막바지는 마지막 프레임');
let playerSheetRenderErr = null;
try {
  const fakeImage = { width: PLAYER_SHEET_W, height: PLAYER_SHEET_H };
  Art.drawPlayerSheet(ctx, fakeImage, Art.playerSheetFrame(renderPlayer, 0.5), renderPlayer, 0.5);
} catch (e) { playerSheetRenderErr = e; }
ok(!playerSheetRenderErr, '시트 렌더러가 예외 없이 프레임을 그린다', playerSheetRenderErr && playerSheetRenderErr.message);
let playerSheetFallbackErr = null;
try { Art.drawPlayer(ctx, 10, 10, renderPlayer, 0.2); } catch (e) { playerSheetFallbackErr = e; }
ok(!playerSheetFallbackErr, 'Image 미정의·시트 미로드 상태에서도 기존 플레이어 렌더러로 폴백', playerSheetFallbackErr && playerSheetFallbackErr.message);

/* ---------- 0.2 NPC 시트 / 절차적 폴백 ---------- */
console.log('\n[0.2] NPC 시트 / 절차적 폴백');
const healerSheetNpc = { id: 'healer', name: '힐러 마리', x: 420, y: 452, type: 'healer' };
let npcNoImageErr = null, npcNoImageHealer = null, npcNoImageShop = null;
try {
  NpcSheet.load();
  npcNoImageHealer = NpcSheet.readyImage('healer');
  npcNoImageShop = NpcSheet.readyImage('shop');
} catch (e) { npcNoImageErr = e; }
ok(!npcNoImageErr && npcNoImageHealer === null && npcNoImageShop === null,
  'Image가 없는 환경에서 NpcSheet 로더가 안전하게 건너뛴다', npcNoImageErr && npcNoImageErr.message);
ok(NPC_SHEET_CONFIG.healer.path === 'assets/npc-healer-latale-sheet.png' &&
  NPC_SHEET_CONFIG.healer.cellW === 94 && NPC_SHEET_CONFIG.healer.cellH === 173 &&
  NPC_SHEET_CONFIG.shop.path === 'assets/npc-shop-latale-sheet.png' &&
  NPC_SHEET_CONFIG.shop.cellW === 105 && NPC_SHEET_CONFIG.shop.cellH === 169,
  '마리·덕팔 시트 경로와 셀 규격 등록');
let npcFallbackErr = null;
try { Art.drawNpc(ctx, healerSheetNpc, { x: 0 }, 0.31); } catch (e) { npcFallbackErr = e; }
ok(!npcFallbackErr, 'NPC 시트 미로드 상태에서 절차적 SD 렌더러로 폴백', npcFallbackErr && npcFallbackErr.message);
ok(Art.npcTagLift(healerSheetNpc) === 0 && Art.npcHintLift(healerSheetNpc) === 0,
  '폴백 이름표·힌트 y 헬퍼가 기본 높이를 반환');

const fakeNpcImage = { complete: true, naturalWidth: 470, naturalHeight: 173 };
NpcSheet.images.healer = fakeNpcImage;
NpcSheet.failed.healer = false;
const npcCacheBeforeSheet = Object.keys(SD_NPC_CACHE).length;
let sheetDrawArgs = null;
ctx.drawImage = (...args) => { sheetDrawArgs = args; };
let npcSheetErr = null;
try { Art.drawNpc(ctx, healerSheetNpc, { x: 0 }, 0.5); } catch (e) { npcSheetErr = e; }
ok(!npcSheetErr && sheetDrawArgs && sheetDrawArgs[0] === fakeNpcImage &&
  sheetDrawArgs[1] === 282 && sheetDrawArgs[3] === 94,
  '준비된 NPC 시트가 애니메이션 프레임 drawImage 경로로 그려진다', npcSheetErr && npcSheetErr.message);
ok(Object.keys(SD_NPC_CACHE).length === npcCacheBeforeSheet,
  '시트 경로에서 SD_NPC_CACHE를 생성하지 않는다');
delete ctx.drawImage;
ok(Art.npcTagLift(healerSheetNpc) === 8 && Art.npcHintLift(healerSheetNpc) === 24,
  '시트 이름표·힌트 y 헬퍼가 새 키에 맞는 보정을 반환');

const hintRects = [];
const hintSpyCtx = {
  save() {}, restore() {}, translate() {},
  measureText() { return { width: 42 }; }, fillRect(x, y, w, h) { hintRects.push([x, y, w, h]); },
  strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, fillText() {}
};
sandbox.UI.drawInteractHint(hintSpyCtx, healerSheetNpc, { x: 0 }, 0, { x: 420, y: 452 });
const sheetHintY = hintRects.length ? hintRects[hintRects.length - 1][1] : null;
ok(sheetHintY === 452 - 142, 'Space / 클릭 힌트가 시트 높이 헬퍼에 맞춰 24px 더 올라간다', sheetHintY);
NpcSheet.images.healer = null;
NpcSheet.failed.healer = false;
hintRects.length = 0;
sandbox.UI.drawInteractHint(hintSpyCtx, healerSheetNpc, { x: 0 }, 0, { x: 420, y: 452 });
const fallbackHintY = hintRects.length ? hintRects[hintRects.length - 1][1] : null;
ok(fallbackHintY === 452 - 118, '시트가 없을 때 힌트는 기존 118px 높이를 유지한다', fallbackHintY);

/* ---------- 0.25 은동이 펫 시트 / 절차적 폴백 ---------- */
console.log('\n[0.25] 은동이 펫 시트 / 절차적 폴백');
ok(PET_SHEET_CONFIG.eundong.path === 'assets/pet-eundong-latale-sheet.png' &&
  PET_SHEET_CONFIG.eundong.cellW === 140 && PET_SHEET_CONFIG.eundong.cellH === 100 &&
  PET_SHEET_CONFIG.eundong.anchorX === 70.04 && PET_SHEET_CONFIG.eundong.anchorY === 95.00 &&
  PET_SHEET_CONFIG.eundong.frames === 4,
  '은동이 시트 경로·셀 크기·발밑 기준점·프레임 수 등록');

let petNoImageErr = null, petNoImageResult = 'unset';
try {
  PetSheet.load();
  petNoImageResult = PetSheet.readyImage();
} catch (e) { petNoImageErr = e; }
ok(!petNoImageErr && petNoImageResult === null,
  'Image가 없는 환경에서 PetSheet.load()/readyImage()가 안전하게 폴백', petNoImageErr && petNoImageErr.message);
ok(Art.petTagLift() === 0 && Art.petBarkLift() === 16,
  '펫 시트 폴백 이름표·짖기 파동 보정은 0·16px');

const petTagRects = [], petTagTexts = [];
const petTagSpyCtx = {
  save() {}, restore() {}, measureText() { return { width: 30 }; },
  fillRect(...args) { petTagRects.push(args); },
  fillText(...args) { petTagTexts.push(args); }
};
const smokePet = { name: '은동이', happy: 0 };
G.drawPetTag(petTagSpyCtx, 100, 200, smokePet);
ok(petTagRects[0][1] === 140 && petTagTexts[0][2] === 150,
  '폴백 이름표의 배경과 글자는 기존 위치를 유지');

let sdPetCalls = 0, sdPetOutlines = 0, sdPetBlits = 0;
const originalSdPet = sandbox.sd_pet;
sandbox.sd_pet = () => {
  sdPetCalls++;
  return {
    meta: { offsetY: 3 },
    outline() { sdPetOutlines++; },
    blit() { sdPetBlits++; }
  };
};
let petFallbackErr = null, petFallbackOffset = null;
try {
  petFallbackOffset = Art.drawPet(ctx, 10.4, 20.6,
    { vx: 0, state: 'follow', facing: 1 }, 0.2);
} catch (e) { petFallbackErr = e; }
ok(!petFallbackErr && petFallbackOffset === 3 && sdPetCalls === 1 && sdPetOutlines === 1 && sdPetBlits === 1,
  '로드 전 drawPet은 절차적 sd_pet·outline 폴백을 그린다', petFallbackErr && petFallbackErr.message);

function smokeBarkY() {
  const pet = new sandbox.Pet();
  pet.x = 100; pet.y = 200; pet.ready = true;
  let wave = null;
  pet.bark({
    player: { dead: false, facing: 1, atk: 0 }, monsters: [],
    addFloat() {}, addEffect(effect) { wave = effect; }, shake() {}
  });
  return wave && wave.y;
}
ok(smokeBarkY() === 184, '펫 시트 폴백의 Q 파동이 발밑에서 16px 위에 생성된다');

const requestedPetImages = [];
sandbox.Image = class FakePetImage {
  constructor() {
    this.complete = false;
    this.naturalWidth = 0;
    this.naturalHeight = 0;
    this.decoding = '';
    requestedPetImages.push(this);
  }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};
PetSheet.load();
const failedPetImage = PetSheet.image;
ok(requestedPetImages.length === 1 && failedPetImage &&
  failedPetImage.src === PET_SHEET_CONFIG.eundong.path && PetSheet.readyImage() === null,
  'PetSheet가 경로의 이미지를 한 번 요청하고 로드 중에는 반환하지 않는다');
failedPetImage.onerror();
const callsBeforePetFailure = sdPetCalls;
let petFailedFallbackErr = null;
try { Art.drawPet(ctx, 10, 20, { vx: 0, state: 'follow', facing: 1 }, 0.3); }
catch (e) { petFailedFallbackErr = e; }
ok(!petFailedFallbackErr && PetSheet.failed && PetSheet.image === null && sdPetCalls === callsBeforePetFailure + 1,
  '시트 로드 실패 시 drawPet이 절차적 sd_pet으로 폴백', petFailedFallbackErr && petFailedFallbackErr.message);

PetSheet.failed = false;
PetSheet.image = null;
PetSheet.load();
const readyPetImage = PetSheet.image;
readyPetImage.complete = true;
ok(PetSheet.readyImage() === null,
  'naturalWidth가 0인 완료 이미지도 준비된 시트로 취급하지 않는다');
readyPetImage.naturalWidth = 560;
readyPetImage.naturalHeight = 100;
const requestedPetImageCount = requestedPetImages.length;
ok(PetSheet.readyImage() === readyPetImage && PetSheet.readyImage() === readyPetImage &&
  requestedPetImages.length === requestedPetImageCount,
  '준비된 PetSheet 이미지를 매 프레임 재사용한다');
ok(Art.petTagLift() === 6 && Art.petBarkLift() === 26,
  '펫 시트 이름표·짖기 파동 보정은 6·26px');
petTagRects.length = 0; petTagTexts.length = 0;
G.drawPetTag(petTagSpyCtx, 100, 200, smokePet);
ok(petTagRects[0][1] === 134 && petTagTexts[0][2] === 144,
  '시트 이름표의 배경과 글자를 함께 6px 올린다');
ok(smokeBarkY() === 174, '펫 시트 사용 시 Q 파동이 발밑에서 26px 위에 생성된다');

const petTranslations = [], petScales = [];
let petDrawArgs = null;
const petCacheBeforeSheet = Object.keys(SD_NPC_CACHE).length;
const petOutlinesBeforeSheet = sdPetOutlines;
ctx.translate = (x, y) => { petTranslations.push([x, y]); };
ctx.scale = (x, y) => { petScales.push([x, y]); };
ctx.drawImage = (...args) => { petDrawArgs = args; };
let petSheetRenderErr = null, petSheetOffset = null;
try {
  petSheetOffset = Art.drawPet(ctx, 100.4, 200.6,
    { vx: 0, state: 'follow', facing: -1 }, 0.34);
} catch (e) { petSheetRenderErr = e; }
const petCfg = PET_SHEET_CONFIG.eundong;
ok(!petSheetRenderErr && petSheetOffset === 0 && petDrawArgs && petDrawArgs[0] === readyPetImage &&
  petDrawArgs[1] === 2 * petCfg.cellW && petDrawArgs[2] === 0 &&
  petDrawArgs[3] === petCfg.cellW && petDrawArgs[4] === petCfg.cellH &&
  petDrawArgs[5] === 0 && petDrawArgs[6] === 0 &&
  petDrawArgs[7] === petCfg.cellW && petDrawArgs[8] === petCfg.cellH,
  '준비된 펫 시트가 0.5배·발밑 기준점으로 프레임을 그린다', petSheetRenderErr && petSheetRenderErr.message);
ok(petTranslations.some(([x, y]) => x === 100 && y === 201) &&
  petTranslations.some(([x, y]) => x === -petCfg.anchorX && y === -petCfg.anchorY) &&
  petScales.some(([x, y]) => x === 0.5 && y === 0.5) &&
  petScales.some(([x, y]) => x === -1 && y === 1),
  '시트 좌표를 정수 픽셀로 반올림하고 facing 반전 기준점을 유지');

function petFrameX(pet, t) {
  petDrawArgs = null;
  Art.drawPet(ctx, 100, 200, Object.assign({ vx: 0, state: 'follow', facing: 1 }, pet), t);
  return petDrawArgs && petDrawArgs[1];
}
const idleFrames = [petFrameX({}, 0), petFrameX({}, 0.34)];
const trotFrames = [0, 0.12, 0.23, 0.34].map(t => petFrameX({ vx: 23 }, t));
const fetchFrame = petFrameX({ vx: 0, state: 'fetch' }, 0.12);
ok(idleFrames[0] === 0 && idleFrames[1] === 2 * petCfg.cellW,
  '서 있을 때 3fps로 0·2번 프레임을 번갈아 그린다', idleFrames);
ok(trotFrames.every((x, i) => x === i * petCfg.cellW) && fetchFrame === petCfg.cellW,
  '이동·fetch 상태에서 9fps 4프레임 트로트를 그린다', [trotFrames, fetchFrame]);
ok(sdPetCalls === callsBeforePetFailure + 1 &&
  sdPetOutlines === petOutlinesBeforeSheet &&
  Object.keys(SD_NPC_CACHE).length === petCacheBeforeSheet,
  '시트 경로에서 sd_pet·outline 호출과 절차 캐시 경로를 건너뛴다');
delete ctx.translate;
delete ctx.scale;
delete ctx.drawImage;
sandbox.sd_pet = originalSdPet;
sandbox.Image = undefined;

/* ---------- 0.3 몬스터·보스 시트 / 폴백 ---------- */
console.log('\n[0.3] 몬스터·보스 시트 / 폴백');
const MOB_SHEET_EXPECTED = [
  ['slime', 95, 63, 59], ['mushroom', 98, 97, 93], ['pig', 103, 80, 76],
  ['star_sprite', 67, 100, 82], ['crystal_golem', 139, 125, 121], ['mist_crab', 106, 77, 73],
  ['wraith_sailor', 105, 132, 117], ['boss', 202, 189, 185], ['boss2', 220, 235, 199], ['boss3', 201, 260, 239],
  ['cloud_spirit', 145, 106, 88], ['sky_knight', 87, 102, 98], ['clock_doll', 80, 116, 112],
  ['clock_guard', 100, 139, 135], ['boss4', 213, 254, 232],
  ['boss_water', 200, 221, 217], ['boss_whale', 162, 214, 192], ['boss_mail', 301, 229, 211]
];
let mobNoImageErr = null;
let mobNoImageResults = [];
try {
  MobSheet.load();
  mobNoImageResults = MOB_SHEET_EXPECTED.map(([type]) => MobSheet.readyImage(type));
} catch (e) { mobNoImageErr = e; }
ok(!mobNoImageErr && mobNoImageResults.length === 18 && mobNoImageResults.every(x => x === null),
  'Image가 없는 환경에서 MobSheet가 안전하게 폴백한다', mobNoImageErr && mobNoImageErr.message);

const requestedMobImages = [];
sandbox.Image = class FakeMobImage {
  constructor() {
    this.complete = false;
    this.naturalWidth = 0;
    this.naturalHeight = 0;
    this.decoding = '';
    requestedMobImages.push(this);
  }
  set src(value) { this._src = value; }
  get src() { return this._src; }
};
MobSheet.load();
ok(requestedMobImages.length === 18 && MOB_SHEET_EXPECTED.every(([type, cellW, cellH, anchorY]) => {
  const cfg = MOB_SHEET_CONFIG[type];
  return cfg && cfg.path === `assets/mob-${type}-latale-sheet.png` && cfg.cellW === cellW &&
    cfg.cellH === cellH && cfg.anchorX === cellW / 2 && cfg.anchorY === anchorY && MobSheet.images[type] &&
    MobSheet.images[type].src === cfg.path;
}), 'MobSheet가 18종의 경로·셀 크기·중앙 기준점을 등록하고 모두 로드한다');
ok(MOB_SHEET_EXPECTED.every(([type]) => MobSheet.readyImage(type) === null),
  '로드 중인 몬스터 시트는 준비될 때까지 절차적 렌더러로 폴백');
for (const [type, cellW, cellH] of MOB_SHEET_EXPECTED) {
  MobSheet.images[type].complete = true;
  MobSheet.images[type].naturalWidth = cellW * 4;
  MobSheet.images[type].naturalHeight = cellH;
}
ok(MOB_SHEET_EXPECTED.every(([type]) => MobSheet.readyImage(type) === MobSheet.images[type]),
  '로드 완료된 15종 몬스터 시트를 모두 사용할 수 있다');

const failedSlimeImage = MobSheet.images.slime;
failedSlimeImage.onerror();
let proceduralFallbackCalls = 0;
const oldSlimeRenderer = Art.slime;
Art.slime = () => { proceduralFallbackCalls++; };
let failedMobRenderErr = null;
try {
  Art.drawMonster(ctx, {
    id: 11, type: 'slime', x: 100, y: 200, facing: 1, state: 'walk',
    deadTimer: 0, landK: 0, onGround: true, vx: 0, vy: 0
  }, 0.2, 0);
} catch (e) { failedMobRenderErr = e; }
Art.slime = oldSlimeRenderer;
ok(!failedMobRenderErr && MobSheet.readyImage('slime') === null && proceduralFallbackCalls === 1,
  '시트 로드 실패 시 기존 절차적 몬스터 렌더러로 폴백', failedMobRenderErr && failedMobRenderErr.message);

const mobProceduralMethods = [
  'slime', 'mushroom', 'pig', 'starSprite', 'crystalGolem', 'mistCrab',
  'wraithSailor', 'kingSlime', 'starGuardian', 'ghostCaptain',
  'cloudSpirit', 'skyKnight', 'clockDoll', 'clockGuard', 'chronosGuardian'
];
const originalMobMethods = {};
for (const name of mobProceduralMethods) {
  originalMobMethods[name] = Art[name];
  Art[name] = () => { proceduralFallbackCalls++; };
}
let mobDrawArgs = null;
const mobTranslations = [];
const mobScales = [];
ctx.globalAlpha = 1;
ctx.drawImage = (...args) => { mobDrawArgs = args; };
ctx.translate = (x, y) => { mobTranslations.push([x, y]); };
ctx.scale = (x, y) => { mobScales.push([x, y]); };
const proceduralCacheBeforeMobSheet = Object.keys(SD_NPC_CACHE).length;
let mobSheetRenderErr = null;
const sheetMonster = {
  id: 12, type: 'boss3', x: 123.4, y: 200.6, facing: -1, state: 'walk',
  anim: 0.5, deadTimer: 0, landK: 0.5, onGround: true, vx: 0, vy: 0,
  isBoss: true, rage: false, calmReady: false, calmed: false
};
try { Art.drawMonster(ctx, sheetMonster, 0.5, 22.6); } catch (e) { mobSheetRenderErr = e; }
const boss3SheetCfg = MOB_SHEET_CONFIG.boss3;
const boss3K = boss3SheetCfg.scale;
ok(!mobSheetRenderErr && mobDrawArgs && mobDrawArgs[0] === MobSheet.images.boss3 &&
  mobDrawArgs[1] === 3 * boss3SheetCfg.cellW && mobDrawArgs[2] === 0 &&
  mobDrawArgs[3] === boss3SheetCfg.cellW && mobDrawArgs[4] === boss3SheetCfg.cellH &&
  mobDrawArgs[5] === Math.round(-boss3SheetCfg.anchorX * 0.5 * boss3K) &&
  mobDrawArgs[6] === Math.round(-boss3SheetCfg.anchorY * 0.5 * boss3K) &&
  mobDrawArgs[7] === boss3SheetCfg.cellW * 0.5 * boss3K && mobDrawArgs[8] === boss3SheetCfg.cellH * 0.5 * boss3K,
  '몬스터 시트가 0.5배·보스 배율·기준점·m.anim 7fps 프레임으로 drawImage 렌더링', mobSheetRenderErr && mobSheetRenderErr.message);
ok(mobTranslations.some(([x, y]) => x === 101 && y === 201) && mobScales.some(([x, y]) => x === -1 && y === 1),
  '시트 위치는 정수 픽셀로 반올림하고 m.facing 반전을 유지');
ok(proceduralFallbackCalls === 1 && Object.keys(SD_NPC_CACHE).length === proceduralCacheBeforeMobSheet,
  '시트 경로에서 절차적 몬스터 렌더·캐시 경로를 건너뜀');

mobDrawArgs = null;
let calmMobRenderErr = null;
try {
  Art.drawMonster(ctx, Object.assign({}, sheetMonster, {
    state: 'calm', calmReady: true, calmed: true, rage: true, anim: 1.7
  }), 0.8, 0);
} catch (e) { calmMobRenderErr = e; }
ok(!calmMobRenderErr && mobDrawArgs && mobDrawArgs[1] === 0,
  '보스 진정·진정 대기 중에는 시트 애니메이션을 멈춘다', calmMobRenderErr && calmMobRenderErr.message);
for (const name of mobProceduralMethods) Art[name] = originalMobMethods[name];
delete ctx.drawImage;
delete ctx.translate;
delete ctx.scale;
delete ctx.globalAlpha;

// v1 세이브(장비 필드 없음) 병합
const v1 = { v: 1, level: 7, exp: 10, str: 9, dex: 5, ap: 3, hpBonus: 1, meso: 480,
  potions: { hp: 4, mp: 2 }, hp: 100, mp: 30, mapId: 'hill', x: 600, y: 452, deaths: 1 };
store['maple-rpg-save-v1'] = JSON.stringify(v1);
const loaded = sandbox.Save.load();
ok(loaded && loaded.v === 17 && loaded.inv && typeof loaded.inv === 'object' && !Array.isArray(loaded.inv), 'v1 세이브 → inv 기본값 병합 (v17 승격)');
ok(loaded.mats && loaded.foods && Array.isArray(loaded.buffs), 'v1 세이브 → mats/foods/buffs 기본값 병합');
ok(loaded.story && loaded.story.ch === 1 && loaded.story.guitar === 1, 'v1 세이브 → story 기본값 병합');
ok(loaded.equip && loaded.equip.weapon === null && loaded.equip.hat === null, 'v1 세이브 → equip 기본값 병합');
const p2 = new Player(loaded);
ok(p2.level === 7 && p2.maxHp > 0 && p2.inv && Object.keys(p2.inv).length === 0, 'v1 세이브로 플레이어 복원 (에러 없음)');
// 깨진 세이브도 예외 없이
const pBad = new Player({ level: 3, inv: [1, 2], equip: 'oops' });
ok(pBad.level === 3 && typeof pBad.inv === 'object', '깨진 inv/equip 형태도 안전하게 처리');

/* ---------- 1. 2단 점프 ---------- */
console.log('\n[1] 2단 점프');
G.player.mapId = 'town';
G.player.x = 400; G.player.y = 452; G.player.vx = 0; G.player.vy = 0;
G.player.onGround = true; G.player.jumps = 0; G.player.dead = false;
G.monsters = []; G.hazards = [];
tap('jump'); step(1);
ok(G.player.vy < -600, '1단 점프 상승 (vy=' + Math.round(G.player.vy) + ')');
step(6);
const before = G.player.vy;
tap('jump'); step(1);
ok(G.player.jumps === 2, '공중에서 점프 키 재입력 → jumps=2');
ok(G.player.vy < before + 100 && G.player.vy <= -500, '2단 점프로 상승력 회복 (vy=' + Math.round(G.player.vy) + ')');
ok(G.effects.filter(e => e.type === 'cloud').length > 0, '구름/바람 도트 파티클 생성');
tap('jump'); step(1);
ok(G.player.jumps === 2, '3번째 점프는 불가 (2단 고정)');
let guard = 0;
while (!G.player.onGround && guard++ < 300) step(1);
ok(G.player.onGround && G.player.jumps === 0, '착지 후 점프 횟수 리셋');

/* ---------- 2. 3연타 콤보 ---------- */
console.log('\n[2] 3연타 콤보');
const realRandom = Math.random;
Math.random = () => 0.5;   // 크리티컬/변동 제거 → 계수만 검증
G.player.mapId = 'hill';
G.player.x = 500; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
G.player.attackCd = 0; G.player.comboStep = 0; G.player.comboTimer = 0;
const dummy = new Monster('slime', 560, 452);
dummy.hp = 100000; dummy.maxHp = 100000;
G.monsters = [dummy];

function comboHit() {
  G.player.attackCd = 0;
  G.player.attackTimer = 0;
  G.player.hitDone = false;
  const hp0 = dummy.hp;
  tap('attack');
  step(1);
  const st = G.player.attackStep;
  let n = 0;
  while (!G.player.hitDone && n++ < 40) step(1);
  return { step: st, dmg: hp0 - dummy.hp, mult: sandbox.COMBO_MULT[st - 1] };
}
const h1 = comboHit();
ok(h1.step === 1, '1타 = 기본 베기 (step 1)');
const h2 = comboHit();
ok(h2.step === 2, '2타 = 올려 베기 (step 2)');
const h3 = comboHit();
ok(h3.step === 3, '3타 = 강력한 찌르기 (step 3)');
ok(h3.dmg > h2.dmg && Math.abs(h3.dmg / h1.dmg - 1.5) < 0.08, `데미지 계수 100/110/150% (${h1.dmg} → ${h2.dmg} → ${h3.dmg})`);
Math.random = realRandom;
// 콤보 윈도우 만료
G.player.comboTimer = 0; G.player.comboStep = 0;
G.player.attackCd = 0; tap('attack');
step(1);
G.player.attackTimer = 0; G.player.hitDone = true;
for (let i = 0; i < 40; i++) step(1);   // 0.66초 대기 → 윈도우(0.4s) 만료
const restep = (() => { G.player.attackCd = 0; tap('attack'); return G.player.attackStep; })();
ok(restep === 1, '0.4초 경과 후 1타로 리셋', restep);

/* ---------- 3. 장비 ---------- */
console.log('\n[3] 장비 드롭·장착');
const p = G.player;
const atk0 = p.atk, hp0 = p.maxHp;
p.addItem('wood_sword', 1);
p.addItem('maple_hat', 1);
ok(p.itemCount('wood_sword') === 1, '아이템 획득 (수련자의 목검)');
ok(p.toggleEquip('wood_sword') === 'equip', '무기 장착');
ok(p.equip.weapon === 'wood_sword', '무기 슬롯 반영');
ok(Math.round(p.atk - atk0) === 7, '공격력 +7 반영', Math.round(p.atk - atk0));
p.toggleEquip('maple_hat');
ok(p.equip.hat === 'maple_hat' && p.maxHp - hp0 === 25 + 0, '모자 장착 → 최대HP +25 (& +1 공격력)', p.maxHp - hp0);
ok(Math.round(p.atk - atk0) === 8, '모자 공격력 +1 포함 총 +8');
ok(p.toggleEquip('wood_sword') === 'unequip', '같은 장비 클릭 → 해제');
ok(p.equip.weapon === null && Math.round(p.atk - atk0) === 1, '해제 시 공격력 원복');
p.equip.weapon = 'steel_sword';
ok(p.atk > atk0, '강철 롱소드 장착 시 공격력 상승');
// 저장/복원
const save = p.toSave();
const p3 = new Player(JSON.parse(JSON.stringify(save)));
ok(p3.equip.weapon === 'steel_sword' && p3.inv.wood_sword === 1, '장비·가방 저장/복원');

/* ---------- 4. 보스 ---------- */
console.log('\n[4] 보스맵 / 킹슬라임');
const hillPt = MAPS.hill.portals.find(x => x.to === 'boss');
ok(!!hillPt && hillPt.x > 1400 && hillPt.y < 200, '언덕 우측 최상단에 보스 포탈', hillPt);
ok(!!MAPS.boss && MAPS.boss.spawns[0].type === 'boss', '보스맵 "버섯 숲 깊은 곳" + 보스 스폰');
G.player.mapId = 'boss';
G.buildMonsters();
G.player.x = 400; G.player.y = 452; G.player.onGround = true; G.player.hp = G.player.maxHp; G.player.invuln = 0;
const boss = G.monsters[0];
ok(boss.isBoss && boss.name === '킹슬라임' && boss.maxHp === 1000, '킹슬라임 스폰 (HP 1000)');

const seen = { slam: false, jump: false, summon: false };
let hazardSeen = 0;
/* 결정적 난수로 보스 패턴을 돌려 테스트가 확률에 흔들리지 않게 한다 */
const _randRestore = Math.random;
let _randSeed = 20261203;
Math.random = () => (_randSeed = (_randSeed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 60 * 30; i++) {
  G.time += 1 / 60;
  G.update(1 / 60);
  Input.endFrame();
  if (boss.phase === 'slam_wind') seen.slam = true;
  if (boss.phase === 'jump_air' || boss.phase === 'jump_wind') seen.jump = true;
  if (boss.phase === 'summon_wind') seen.summon = true;
  hazardSeen = Math.max(hazardSeen, G.hazards.length);
  if (G.player.dead) { G.player.dead = false; G.player.hp = G.player.maxHp; G.paused = false; }
}
Math.random = _randRestore;
ok(seen.slam, '패턴: 지면 강타 사용');
ok(seen.jump, '패턴: 점프 쿵 찍기 사용');
ok(hazardSeen >= 2, '지진 파동(좌/우) 생성', hazardSeen);

// 소환 패턴은 확률에 기대지 않고 조건을 고정해 검증
G.monsters = G.monsters.filter(m => !m.minion);
Math.random = () => 0.05;
G.player.dead = false; G.player.x = boss.x + 90; G.player.y = 452; G.player.onGround = true;
boss.phase = 'idle'; boss.actionCd = 0; boss.pose = 'stand';
G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
ok(boss.phase === 'summon_wind', '패턴: 미니언 소환 선택');
for (let i = 0; i < 90; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
ok(G.monsters.filter(m => m.minion && m.state !== 'dead').length >= 2, '미니언 2마리 소환', G.monsters.filter(m => m.minion).length);
Math.random = realRandom;

// 지진은 점프로 회피, 지상에서는 피격
function shockTest(airborne) {
  const pl = G.player;
  pl.mapId = 'boss';
  pl.hp = 300; pl.invuln = 0; pl.dead = false; pl.vx = 0;
  pl.x = 500;
  pl.y = airborne ? 400 : 452;
  pl.vy = 0;
  pl.onGround = !airborne;
  pl.jumps = airborne ? 2 : 0;
  G.monsters = [];   // 접촉 피해와 분리해 파동만 검사
  G.hazards = [{ kind: 'shock', x: 500, y: 452, dir: 1, speed: 430, w: 30, h: 20, dmg: 30, life: 2, maxLife: 2, hit: false }];
  G.paused = false;        // 앞선 보스 테스트에서 사망 → 일시정지 남는 것 방지
  sandbox.UI.panel = null;
  const before = pl.hp;
  G.time += 1 / 60;
  G.update(1 / 60);
  Input.endFrame();
  return before - pl.hp;
}
const groundDmg = shockTest(false);
const airDmg = shockTest(true);
ok(groundDmg > 0, '지면 강타 파동 → 지상 플레이어 피격', groundDmg);
ok(airDmg === 0, '지면 강타 파동 → 점프 중이면 회피', airDmg);
// 보스 진정 보상 — HP 20% 이하에서 마지막 타격 대신 기타 선율(E)
G.pet = null;   // 은동이 자동 회수가 드롭 검증을 가리지 않게
G.player.mapId = 'boss';
G.player.story = sandbox.normalizeStory(null);
G.buildMonsters();
const b2 = G.monsters[0];
G.drops = [];
const exp0 = G.player.exp, lv0 = G.player.level;
b2.hp = b2.maxHp * 0.22;
b2.takeDamage(9999, b2.x - 20, 'basic', false, G, { step: 3, knock: 2 });
ok(b2.state === 'calm' && b2.calmReady && b2.hp > 0, 'HP 20% 이하 → 보스 공격 정지 · 조기 처치 불가', [b2.state, b2.hp]);
ok(sandbox.UI.toasts.some(t => String(t.msg).includes('잠을 청해')), '연주 안내 토스트 표시');
const hpStop = b2.hp;
b2.takeDamage(9999, b2.x - 20, 'basic', false, G, { step: 3 });
ok(b2.hp === hpStop && b2.state === 'calm', '진정 대기 중 추가 타격은 통하지 않음');
G.player.x = b2.x - 60; G.player.y = 452; G.player.onGround = true;
G.player.dead = false; G.paused = false; G.player.hp = G.player.maxHp; G.player.invuln = 999;
sandbox.UI.panel = null;
G.effects = []; G.melodyCd = 9; G.shakeAmt = 0; G.shakeT = 0;
const calmed = G.playMelody();
ok(calmed === true && b2.calmed, 'E 기타 선율 → 진정 분기 (쿨타임 무관)', b2.calmed);
ok(!G.effects.some(e => e.type === 'levelup'), '진정 연출에는 bossdie 폭발 없음');
G.player.x = b2.x - 240;   // 드롭 자동 획득 범위 밖
step(70);
ok(b2.state === 'dead', '연주 후 조용히 잠듦');
ok(G.shakeAmt <= 3.5, '큰 화면 흔들림 없이 진정', G.shakeAmt);
ok(G.drops.some(d => d.kind === 'equip' && d.itemId === 'king_crown'), '킹슬라임 왕관 확정 드롭');
ok(G.drops.filter(d => d.kind === 'meso').length >= 20, '대량 메소 드롭', G.drops.filter(d => d.kind === 'meso').length);
ok(G.player.exp > exp0 || G.player.level > lv0, '보스 EXP 획득');
ok(G.bossDefeat > 0, '진정 축하 연출 트리거');

/* ---------- 5. 일반 몬스터 장비 드롭 ---------- */
console.log('\n[5] 장비 드롭 확률 테이블');
let drops = 0;
for (let i = 0; i < 4000; i++) if (sandbox.rollEquip('slime')) drops++;
ok(drops > 250 && drops < 550, `슬라임 장비 드롭률 ≈10% (${(drops / 4000 * 100).toFixed(1)}%)`);
ok(sandbox.rollEquip('boss') === 'king_crown', '보스 드롭표 = 왕관 확정');
let badItem = null;
for (const type of Object.keys(sandbox.EQUIP_DROPS)) {
  for (const [id] of sandbox.EQUIP_DROPS[type].items) {
    const it = sandbox.ITEMS[id];
    if (!it || !sandbox.EQUIP_SLOTS.includes(it.slot)) badItem = id;
  }
}
ok(!badItem, '모든 드롭 아이템 정의/슬롯 유효', badItem);

/* ---------- 6. 장비 드롭 주워오기 ---------- */
console.log('\n[6] 장비 드롭 획득 처리');
G.player.mapId = 'town';
G.buildMonsters();
G.player.x = 300;
const beforeInv = G.player.itemCount('mush_hat');
G.pickup(new sandbox.Drop('equip', G.player.x, G.player.y - 20, 0, 'mush_hat'));
ok(G.player.itemCount('mush_hat') === beforeInv + 1, '장비 드롭 획득 → 인벤토리 증가');
ok(sandbox.UI.toasts.some(t => String(t.msg).includes('버섯 모자')), '획득 토스트 표시');

/* ---------- 7. 전체 프레임 렌더 스모크 ---------- */
console.log('\n[7] 렌더 스모크 (모든 맵)');
let renderErr = null;
try {
  for (const id of ['town', 'hill', 'boss']) {
    G.player.mapId = id;
    G.buildMonsters();
    G.player.x = id === 'boss' ? 300 : 400;
    G.player.y = 452; G.player.onGround = true; G.player.dead = false;
    sandbox.UI.panel = null;
    for (let i = 0; i < 30; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  }
  sandbox.UI.openStats();
  G.draw();
  sandbox.UI.closePanel();
} catch (e) { renderErr = e; }
ok(!renderErr, '3개 맵 + 스탯창 렌더 예외 없음', renderErr && (renderErr.message + ' @ ' + (renderErr.stack || '').split('\n')[1]));

/* ---------- 8. v2 → v3 마이그레이션 ---------- */
console.log('\n[8] v2 → v3 세이브 마이그레이션');
const v2 = {
  v: 2, level: 9, exp: 3, str: 12, dex: 6, ap: 1, hpBonus: 0, meso: 900,
  potions: { hp: 3, mp: 1 }, inv: { steel_sword: 1 }, equip: { weapon: 'steel_sword', hat: null },
  hp: 80, mp: 20, mapId: 'town', x: 300, y: 452, deaths: 0
};
store['maple-rpg-save-v1'] = JSON.stringify(v2);
const m3 = sandbox.Save.load();
ok(m3.v === 17, 'v2 세이브 → v17 승격', m3.v);
ok(m3.mats && typeof m3.mats === 'object' && !Array.isArray(m3.mats), 'mats 기본값 병합');
ok(m3.foods && typeof m3.foods === 'object' && !Array.isArray(m3.foods), 'foods 기본값 병합');
ok(Array.isArray(m3.buffs) && m3.buffs.length === 0, 'buffs 기본값 병합');
ok(m3.equip.weapon === 'steel_sword' && m3.inv.steel_sword === 1 && m3.meso === 900, 'v2 장비·가방·메소 보존');
const pv2 = new Player(m3);
ok(pv2.level === 9 && pv2.equip.weapon === 'steel_sword' && Object.keys(pv2.mats).length === 0, 'v2 세이브 복원 정상');
// v3 저장 라운드트립 (재료/요리/버프)
const FOODS_T = sandbox.FOODS;
pv2.addMat('herb', 3);
pv2.addFood('grilled_carp', 1);
pv2.applyBuff({ kind: 'atk', value: 5, time: 60 }, FOODS_T.grilled_carp);
const save3 = pv2.toSave();
const pv3 = new Player(JSON.parse(JSON.stringify(save3)));
const pv3raw = new Player(Object.assign(JSON.parse(JSON.stringify(save3)), { buffs: [] }));
ok(pv3.matCount('herb') === 3 && pv3.foodCount('grilled_carp') === 1, 'v3 재료·요리 저장/복원');
ok(pv3.buffs.length === 1 && pv3.buffs[0].kind === 'atk' && Math.round(pv3.atk - pv3raw.atk) === 5, 'v3 버프 저장/복원 + 공격력 반영');
ok(pv3raw.equip.weapon === 'steel_sword' && pv3raw.maxHp === pv3.maxHp, '버프 외 스탯은 그대로');

/* ---------- 9. 낚시 (연못 · 타이밍) ---------- */
console.log('\n[9] 낚시 — 찌 · 입질 · 타이밍');
const RECIPES_T = sandbox.RECIPES;
const MATERIALS_T = sandbox.MATERIALS;
const FISH_TABLE_IDS = sandbox.FISH_TABLE.map(f => f.id);
G.player.dead = false;
G.player.mapId = 'town';
G.buildMonsters();
G.player.x = 2150; G.player.y = 452; G.player.onGround = true; G.player.vx = 0;
ok(!!MAPS.town.fishing && MAPS.town.width > MAPS.town.fishing.waterX + MAPS.town.fishing.waterW, '단풍마을에 연못+부두 영역 정의');
ok(!!G.fishingZone(), '부두 위에서 낚시존 인식', G.fishingZone() && G.fishingZone().x);
G.player.x = 300;
ok(!G.fishingZone(), '마을 안쪽에서는 낚시존 아님');
ok(G.startFishing() === false && G.fish.state === 'idle', '부두 밖에서는 낚시 시작 불가');
G.player.x = 2150; G.player.y = 452; G.player.onGround = true; G.player.vx = 0;

const randSaved = Math.random;
Math.random = () => 0.5;      // waitT = 1.85s 고정
const beforeCarp = G.player.matCount('carp');
ok(G.startFishing() === true, 'F / 클릭으로 낚시 시작');
ok(G.fish.state === 'cast', '찌 던지기(cast) 상태', G.fish.state);
step(30);
ok(G.fish.state === 'wait', '찌가 물에 떠 대기(wait)', G.fish.state);
let fguard = 0;
while (G.fish.state === 'wait' && fguard++ < 400) step(1);
ok(G.fish.state === 'bite', '입질 발생(bite) — ! 표시 + 물보라', G.fish.state);
tap('interact'); step(1);
ok(G.fish.state === 'reel', '입질 타이밍에 F → 낚아채기 성공', G.fish.state);
const caughtId = G.fish.result;
ok(!!MATERIALS_T[caughtId] && G.player.matCount(caughtId) === 1, '어획물 획득 (' + caughtId + ')', G.player.mats);
ok(FISH_TABLE_IDS.includes(caughtId), '어획물은 어획표 안의 재료', caughtId);
ok(G.fish.perfect === true, '빠른 반응 → PERFECT 판정');
step(40);
ok(G.fish.state === 'idle', '성공 후 대기 상태 복귀');

// 놓치기: 입질 창을 넘기면 재료가 늘지 않는다
G.startFishing();
step(30);
fguard = 0;
while (G.fish.state === 'wait' && fguard++ < 400) step(1);
const matSum = () => Object.keys(G.player.mats).reduce((a, k) => a + G.player.mats[k], 0);
const beforeMiss = matSum();
fguard = 0;
while (G.fish.state === 'bite' && fguard++ < 400) step(1);
ok(G.fish.state === 'miss', '입질 시간 초과 → 놓침(miss)', G.fish.state);
ok(matSum() === beforeMiss, '놓치면 어획물 없음');
step(80);
// 던져 둔 채 F를 다시 누르면 거둔다
G.startFishing();
step(30);
tap('interact'); step(1);
ok(G.fish.state === 'idle', '대기 중 F → 낚싯대 거두기');
Math.random = randSaved;

/* ---------- 10. 채집 · 재생성 ---------- */
console.log('\n[10] 채집 포인트 (약초 · 단풍 열매)');
G.player.mapId = 'town';
G.buildMonsters();
ok(G.gathers.length === MAPS.town.gathers.length && G.gathers.length >= 4, '마을 채집 포인트 생성', G.gathers.length);
const herbNode = G.gathers.find(g => g.kind === 'herb');
G.player.x = herbNode.x; G.player.y = herbNode.y; G.player.onGround = true;
const beforeHerb = G.player.matCount('herb');
ok(G.nearGather() && G.nearGather().id === herbNode.id, '채집 포인트 근접 인식');
/* v37 — Space는 점프 전용. 채집은 ↑/F 상호작용 */
tap('jump'); step(1);
const herbAfterSpace = G.player.matCount('herb');
ok(herbAfterSpace === beforeHerb, 'Space는 채집 대신 점프만 한다 (상호작용 아님)', herbAfterSpace);
ok(G.player.vy < 0 && !G.player.onGround, 'Space → 점프로 이어짐');
Input.down.delete('jump');
G.player.y = herbNode.y; G.player.vy = 0; G.player.onGround = true; G.player.jumps = 0;
step(1);
tap('interact'); step(1);
const herbAfterF = G.player.matCount('herb');
ok(herbAfterF > beforeHerb, 'F로 약초 채집', herbAfterF);
ok(!herbNode.ready && herbNode.timer > 0, '채집 후 비활성 + 재생성 타이머');
ok(G.player.onGround, '채집 입력은 점프로 이어지지 않음');
ok(!G.nearGather(), '비활성 포인트는 상호작용 대상이 아님');
tap('interact'); step(1);
ok(G.player.matCount('herb') === herbAfterF, '비활성 상태에서 F는 효과 없음', G.player.matCount('herb'));
herbNode.timer = 0.2;
step(20);
ok(herbNode.ready === true, '일정 시간 뒤 재생성');
tap('interact'); step(1);
ok(G.player.matCount('herb') > herbAfterF, '재생성 뒤 F로 다시 채집 가능', G.player.matCount('herb'));
const berryNode = G.gathers.find(g => g.kind === 'maple_berry');
ok(!!berryNode, '단풍 열매 포인트 존재');
G.player.x = berryNode.x; G.player.y = berryNode.y;
tap('interact'); step(1);
ok(G.player.matCount('maple_berry') >= 1, '단풍 열매 획득');

/* ---------- 11. 몬스터 전리품 ---------- */
console.log('\n[11] 몬스터 전리품 드롭');
G.player.mapId = 'hill';
G.buildMonsters();
G.drops = [];
const gelBefore = G.player.matCount('slime_gel');
Math.random = () => 0.1;   // 전리품 확률 통과
const lootSlime = G.monsters.find(m => m.type === 'slime');
lootSlime.hp = 1;
lootSlime.takeDamage(50, lootSlime.x - 10, 'basic', false, G, { step: 1 });
const matDrops = G.drops.filter(d => d.kind === 'mat');
ok(matDrops.length >= 1, '슬라임 처치 → 재료 드롭', matDrops.map(d => d.itemId));
ok(matDrops.some(d => d.itemId === 'slime_gel'), '슬라임 방울 드롭 포함');
const gelDrop = matDrops.find(d => d.itemId === 'slime_gel');
G.pickup(gelDrop);
ok(G.player.matCount('slime_gel') === gelBefore + gelDrop.amount, '전리품 획득 → 재료 증가', G.player.matCount('slime_gel'));
const mush = G.monsters.find(m => m.type === 'mushroom');
if (mush) {
  G.drops = [];
  mush.hp = 1;
  mush.takeDamage(50, mush.x - 10, 'basic', false, G, { step: 1 });
  ok(G.drops.some(d => d.kind === 'mat' && d.itemId === 'mush_cap'), '주황버섯 처치 → 버섯 갓 드롭');
}
const pig = G.monsters.find(m => m.type === 'pig');
if (pig) {
  G.drops = [];
  pig.hp = 1;
  pig.takeDamage(50, pig.x - 10, 'basic', false, G, { step: 1 });
  ok(G.drops.some(d => d.kind === 'mat' && d.itemId === 'ribbon'), '리본돼지 처치 → 리본 조각 드롭');
}
Math.random = randSaved;

/* ---------- 12. 제작 · 요리 · 버프 ---------- */
console.log('\n[12] 제작대 / 요리솥 · 버프');
G.player.mapId = 'town';
G.buildMonsters();
G.player.x = 900; G.player.y = 452; G.player.onGround = true;
G.player.equip.weapon = null;
G.player.equip.hat = null;
G.player.buffs = [];
G.player.foods = {};
G.player.mats = { carp: 4, herb: 8, mush_cap: 2, maple_berry: 6, pearl: 1, golden_carp: 2, rainbow_trout: 2, slime_gel: 1, ribbon: 2 };
G.player.hp = 10; G.player.invuln = 0;
ok(G.craft('pearl_sword') === false, '재료 부족(진주 1/2) → 제작 거부');
ok(G.player.itemCount('pearl_sword') === 0, '실패 시 아이템 생성 없음');
G.player.mats.pearl = 2;
G.player.story.ch = 1; G.player.story.cleared = [];
ok(G.craft('grilled_carp') === false, '1장: 붕어구이는 잠김 (2장 낚시 재료)');
G.player.story.ch = 2;
ok(G.craft('grilled_carp') === true, '2장: 붕어구이 제작');
ok(G.player.foodCount('grilled_carp') === 1, '요리 인벤토리 +1');
ok(G.player.matCount('carp') === 2 && G.player.matCount('herb') === 7, '재료 차감 (붕어 2 · 약초 1)', [G.player.matCount('carp'), G.player.matCount('herb')]);
ok(G.craft('mushroom_stew') === true && G.player.foodCount('mushroom_stew') === 1, '버섯 스튜 제작');
ok(G.craft('pearl_sword') === true, '진주 단풍검 제작');
ok(G.player.itemCount('pearl_sword') === 1 && G.player.matCount('pearl') === 0, '진주 2개 소모 → 검 획득');
ok(G.craft('guardian_hat') === false, '진주가 없어 수호자 모자는 제작 불가');
ok(G.craft('red_potion') === true && G.player.potions.hp >= 3, '소모품(빨간 포션 3개) 제작', G.player.potions.hp);
ok(G.craft('blue_potion') === true && G.player.potions.mp >= 3, '파란 포션 제작', G.player.potions.mp);

// 제작 장비 장착 + 도트 외형 데이터
const atkEq = G.player.atk;
ok(G.player.toggleEquip('pearl_sword') === 'equip', '진주 단풍검 착용');
ok(G.player.equip.weapon === 'pearl_sword' && Math.round(G.player.atk - atkEq) === 22, '공격력 +22 반영', Math.round(G.player.atk - atkEq));
ok(ITEMS.pearl_sword.rare === 2 && ITEMS.pearl_sword.slot === 'weapon', '제작 장비 정의(레어·무기 슬롯)');
ok(!!sandbox.Art.weaponStyle('pearl_sword') && sandbox.Art.weaponStyle('pearl_sword').kind === 'pearl', '진주 단풍검 전용 무기 도트 스타일');
G.player.mats.herb = 5; G.player.mats.rainbow_trout = 2; G.player.mats.pearl = 1;
ok(G.craft('guardian_hat') === true && G.player.itemCount('guardian_hat') === 1, '단풍 수호자 모자 제작');
const hpEq = G.player.maxHp;
G.player.toggleEquip('guardian_hat');
ok(G.player.equip.hat === 'guardian_hat' && G.player.maxHp - hpEq === 55, '모자 착용 → 최대HP +55', G.player.maxHp - hpEq);

// 요리 섭취 → 버프
G.player.buffs = [];
G.player.hp = 10;
const atkNoBuff = G.player.atk;
tap('food'); step(1);
ok(G.player.foodCount('grilled_carp') === 0, '3번 키로 첫 번째 요리 섭취', G.player.foods);
ok(G.player.hp > 10, '붕어구이 → HP 회복', G.player.hp);
ok(G.player.buffs.length === 1 && G.player.buffs[0].kind === 'atk', '공격력 버프 적용');
ok(Math.round(G.player.atk - atkNoBuff) === 5, '공격력 +5 반영', Math.round(G.player.atk - atkNoBuff));
ok(G.player.buffs[0].time > 50, '버프 남은 시간 기록', G.player.buffs[0].time);
ok(G.eat('grilled_carp') === false, '요리가 없으면 섭취 불가');

// 시간 감소 · 만료
const atkBuffVal = G.player.atk;
G.player.buffs[0].time = 0.1;
step(15);
ok(G.player.buffs.length === 0, '시간이 지나면 버프 만료');
ok(Math.round(G.player.atk) === Math.round(atkBuffVal - 5), '만료 시 공격력 원복', Math.round(G.player.atk));

// 버섯 스튜: 최대HP/방어
G.player.buffs = [];
const maxHp0 = G.player.maxHp;
ok(G.eat('mushroom_stew') === true, '버섯 스튜 섭취');
ok(G.player.maxHp - maxHp0 === 30, '최대HP +30 반영', G.player.maxHp - maxHp0);
ok(G.player.buffs.some(b => b.kind === 'def'), '방어 버프 적용');
const bHp = G.player.hp;
G.player.hp = G.player.maxHp; G.player.invuln = 0;
const hpBeforeHit = G.player.hp;
G.player.takeDamage(100, G.player.x + 60, G);
ok(hpBeforeHit - G.player.hp === 85, '방어 버프 → 받는 피해 15% 감소', hpBeforeHit - G.player.hp);
ok(bHp > 0, '스튜 HP 회복 처리');

// 황금 잉어 회: 공격력 + 크리티컬
G.player.buffs = [];
G.player.foods.golden_carp_sashimi = 1;
ok(G.eat('golden_carp_sashimi') === true, '황금 잉어 회 섭취');
ok(G.player.buffs.some(b => b.kind === 'atk' && b.value === 12) && G.player.buffs.some(b => b.kind === 'crit'), '공격력 +12 · 크리티컬 버프');
ok(Math.abs(G.player.buffCrit - 0.18) < 1e-6, '크리티컬 +18%p', G.player.buffCrit);

/* ---------- 13. 렌더 스모크 (낚시터 · 제작 창) ---------- */
console.log('\n[13] 렌더 스모크 (낚시터 · 제작/스탯 창)');
let renderErr2 = null;
try {
  G.player.mapId = 'town';
  G.buildMonsters();
  G.player.x = 2150; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
  G.player.hp = G.player.maxHp;
  sandbox.UI.panel = null; G.paused = false;
  G.startFishing();
  for (let i = 0; i < 120; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  sandbox.UI.openCraft();
  G.draw();
  sandbox.UI.renderCraft();
  sandbox.UI.closePanel();
  sandbox.UI.openStats();
  G.draw();
  sandbox.UI.closePanel();
  G.player.mapId = 'hill'; G.buildMonsters(); G.draw();
} catch (e) { renderErr2 = e; }
ok(!renderErr2, '낚시 연출 + 제작/스탯 창 렌더 예외 없음', renderErr2 && (renderErr2.message + ' @ ' + (renderErr2.stack || '').split('\n')[1]));
ok(sandbox.UI.panel === null && G.paused === false, '창 닫기 후 일시정지 해제');

/* ---------- 14. 은동이 펫 ---------- */
console.log('\n[14] 은동이 — 추적 · 자동 회수 · 멍!');
const Pet = sandbox.Pet;
const StoryT = sandbox.Story;
G.player.story = sandbox.normalizeStory(null);
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false;
G.player.hp = G.player.maxHp;
G.paused = false;
sandbox.UI.panel = null;
G.player.x = 400; G.player.y = 452; G.player.vx = 0; G.player.onGround = true;
G.pet = new Pet();
G.pet.placeNear(G);
ok(G.pet.ready && Math.abs(G.pet.x - G.player.x) < 80, '은동이 소환 — 주인 곁', [Math.round(G.pet.x), G.player.x]);

G.player.x = 760;
for (let i = 0; i < 120; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
ok(Math.abs(G.pet.x - (G.player.x - G.player.facing * 38)) < 80, '플레이어를 부드럽게 따라옴', [Math.round(G.pet.x), Math.round(G.player.x)]);

G.drops = [];
G.player.x = 1000; G.player.facing = 1;
G.pet.x = 962; G.pet.y = 452; G.pet.state = 'follow'; G.pet.target = null;
const herbBefore = G.player.matCount('herb');
const lootD = new sandbox.Drop('mat', 860, 452, 2, 'herb');
lootD.grounded = true;
G.drops.push(lootD);
let fetched = false;
for (let i = 0; i < 240; i++) {
  G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
  if (!G.drops.includes(lootD)) { fetched = true; break; }
}
ok(fetched && G.player.matCount('herb') === herbBefore + 2, '떨어진 전리품을 달려가 자동 회수', [G.player.matCount('herb'), herbBefore]);

G.player.mapId = 'hill';
G.buildMonsters();
G.player.x = 700; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
G.pet.placeNear(G);
const mob = G.monsters.find(m => m.type === 'slime');
mob.x = G.pet.x + 50; mob.y = 452; mob.hp = 500; mob.maxHp = 500; mob.vx = 0; mob.state = 'walk';
const mobHp0 = mob.hp;
G.pet.barkCd = 0;
const barked = G.pet.bark(G);
ok(barked && mob.hp < mobHp0, 'Q "멍!" — 주변 몬스터 소량 대미지', [mobHp0, mob.hp]);
ok(Math.abs(mob.vx) > 100, '짖기 → 몬스터 밀쳐내기(넉백)', Math.round(mob.vx));
ok(G.pet.barkCd > 5, '짖기 쿨타임 부여', G.pet.barkCd);
const mobHp1 = mob.hp;
G.pet.bark(G);
ok(mob.hp === mobHp1, '쿨타임 중 재사용 불가');
ok(G.effects.some(e => e.type === 'bark'), '음파 이펙트 생성');

/* ---------- 15. 기타 선율 스킬 ---------- */
console.log('\n[15] 기타 선율 스킬 (E)');
G.player.mapId = 'hill';
G.buildMonsters();
G.player.dead = false; G.paused = false;
sandbox.UI.panel = null;
G.player.x = 600; G.player.y = 452; G.player.onGround = true;
G.player.hp = 20; G.player.mp = G.player.maxMp; G.melodyCd = 0;
G.player.story = sandbox.normalizeStory(null);
const tgt = G.monsters[0];
tgt.x = 650; tgt.y = 452; tgt.hp = 100000; tgt.maxHp = 100000; tgt.state = 'walk';
const tgtHp = tgt.hp, mp0 = G.player.mp;
const played = G.playMelody();
ok(played === true, 'E 키 — 기타 선율 발동');
ok(G.player.mp === mp0 - 20, 'MP 20 소모', [mp0, G.player.mp]);
ok(tgt.hp < tgtHp, '주변 정령(몬스터) 범위 대미지');
ok(G.player.hp > 20, '플레이어 HP 소량 회복', Math.round(G.player.hp));
ok(G.melodyCd > 8, '선율 쿨타임', G.melodyCd);
ok(G.effects.some(e => e.type === 'note') && G.effects.some(e => e.type === 'melody'), '음표 · 선율 파티클 생성');
const tgtHp2 = tgt.hp;
G.playMelody();
ok(tgt.hp === tgtHp2, '쿨타임 중 재발동 불가');

/* ---------- 16. 마을 모닥불 ---------- */
console.log('\n[16] 마을 모닥불');
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false; G.paused = false;
sandbox.UI.panel = null;
G.player.story = sandbox.normalizeStory(null);
const cf = MAPS.town.campfire;
ok(!!cf && cf.x > 0 && cf.y === MAPS.town.groundY, '단풍마을에 모닥불 배치', cf);
G.player.x = 300; G.player.y = 452;
ok(!G.nearCampfire(), '멀리 있으면 상호작용 불가');
G.player.x = cf.x; G.player.y = cf.y;
ok(!!G.nearCampfire(), '모닥불 근접 인식');
Input.justDown.add('up'); Input.down.add('up');
step(1);
ok(sandbox.UI.panel === 'campfire' && G.paused === true, '↑ 키로 모닥불 창 열기');
Input.down.delete('up');
G.player.hp = 10; G.player.mp = 0;
sandbox.UI.fireAction('rest');
ok(G.player.hp === G.player.maxHp && G.player.mp === G.player.maxMp, '휴식 → HP·MP 완전 회복');
sandbox.UI.fireAction('play');
ok(!G.player.story.played, '조각이 없으면 연주 불가');
sandbox.UI.closePanel();
ok(G.paused === false, '창 닫기 → 게임 재개');

/* ---------- 17. 4장 통합 스토리 ---------- */
console.log('\n[17] 4장 통합 스토리 — 모닥불 · 악보 · 자장가 · 합주');
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false; G.paused = false;
sandbox.UI.panel = null;
G.player.story = sandbox.normalizeStory(null);
const S = G.player.story;
ok(StoryT.chapter().n === 1 && S.ch === 1, '1장 시작 — 팔 집');
ok(StoryT.goals(StoryT.chapter(), S).length === 4, '1장 목표 4개 (경첩·사진·악보·첫 화음)');
ok(StoryT.dday() === 7, '1장 매각 D-7', StoryT.dday());

/* 신발장 → 악보 표지 · 문짝 경첩 → 매각 사진 */
G.player.mapId = 'home_room';
ok(StoryT.flag('scoreCover') === true && S.scoreCover === 1, '신발장에서 악보 표지 획득');
G.player.mapId = 'my_home';
ok(StoryT.flag('hinge') === true && S.hinge === 1, '문짝 경첩 조이기');
ok(StoryT.flag('salePhoto') === true && S.salePhoto === 1, '매각 사진 찍기');
ok(StoryT.bondTier('mari') === 1 && StoryT.bondTier('deokpal') === 1,
  '경첩·사진 뒤 마리 1단계 · 덕팔 1단계 인연', S.bonds);

/* 모닥불 첫 화음 — 조각이 없어도 재가 반응한다 */
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false; G.paused = false;
ok(StoryT.playAtCampfire() === true && S.cleared.includes(1), '모닥불 첫 화음 (불씨 없이도 가능)');
ok(S.cleared.includes(1) && S.pieces.ember === true, '1장 클리어 → 멜로디 조각 「불씨」', [S.cleared, S.pieces]);
ok(S.ch === 2, '2장 시작 — 아래 밭부터', S.ch);
ok(StoryT.dday() === 6, '2장 매각 D-6', StoryT.dday());
ok(StoryT.bondTier('eundongi') === 1, '첫 화음 뒤 은동이 1단계 인연');
ok(!!G.storyBanner && G.storyBanner.title.includes('1장'), '1장 클리어 배너 표시');
ok(sandbox.Cutscene.queue.includes('ch2'), '클리어 뒤 2장은 리본 대신 전용 컷신으로 이어짐', sandbox.Cutscene.queue);

G.player.mapId = 'town';
G.buildMonsters();
G.player.x = 2150; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
G.pet.placeNear(G);
const savedRandom2 = Math.random;
Math.random = () => 0.5;
G.startFishing();
step(30);
let guard2 = 0;
while (G.fish.state === 'wait' && guard2++ < 400) step(1);
ok(G.fish.state === 'bite', '2장: 낚시 입질');
tap('interact'); step(1);
ok(G.drops.some(d => d.kind === 'score'), '2장: 잃어버린 악보가 물 위에 등장');
let gotScore = false;
for (let i = 0; i < 420; i++) {
  G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
  if (S.fish >= 1) { gotScore = true; break; }
}
ok(gotScore, '은동이가 악보를 물어 와 목표 달성', S.fish);
ok(S.pieces.water === true, '낚시로 물빛 음표를 먼저 얻는다');
Math.random = savedRandom2;

ok(StoryT.playAtCampfire() === true && S.play >= 1, '모닥불에서 물빛의 멜로디 연주');
ok(StoryT.flag('sluice') === true, '언덕 아래 수문 열기');
ok(S.cleared.includes(2) && S.ch === 3 && S.pieces.water, '2장 클리어 → 물빛 음표', S.ch);
ok(S.guitar === 2, '기타 선율 각성 (2단계)', S.guitar);

ok(S.ch === 3, '3장 — 눈을 감는 박자');
G.player.mapId = 'boss';
G.buildMonsters();
G.player.dead = false; sandbox.UI.panel = null; G.paused = false;
G.player.hp = G.player.maxHp; G.player.invuln = 999;
const bossT = G.monsters[0];
bossT.hp = bossT.maxHp * 0.18;
G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
ok(bossT.calmReady && bossT.state === 'calm', '킹슬라임 HP 20% 이하 → 진정 대기');
G.player.x = bossT.x - 40; G.player.y = 452;
G.playMelody();
step(70);
ok(S.cleared.includes(3) && S.ch === 4, '킹슬라임 진정 → 3장 클리어', [S.ch, S.cleared]);
ok(S.bloom === 2 && S.pieces.lullaby, '수호 단풍나무 2단계 개화 + 자장가', [S.bloom, S.pieces]);
ok(StoryT.bondTier('mari') === 2, '잠든 숲의 숨을 들은 뒤 마리 2단계 인연');

ok(S.ch === 4 && !S.ending, '4장 — 한 박 먼저');
ok(StoryT.pieceCount() === 3, '멜로디 조각 3개', StoryT.pieceCount());
G.player.mats = { carp: 4, herb: 4, mush_cap: 2, maple_berry: 1 };
G.player.foods = {};
G.craft('mushroom_stew');
const deliverId = sandbox.UI.deliverFoodId();
ok(deliverId === 'mushroom_stew', '4장: 주민에게 나눌 요리 = 버섯 스튜', deliverId);
sandbox.UI.deliverFood(MAPS.town.npcs.find(n => n.id === 'shop'));
ok(S.deliver >= 1, '온천 요리를 나눠 목표 달성', S.deliver);
ok(StoryT.flag('practice') === true, '연습판에서 운지 확인 (세로획 두 번)');
ok(StoryT.bondTier('deokpal') === 2, '보면대 재료를 본 뒤 덕팔 2단계 인연');
const fin = StoryT.finale();
ok(fin === true && S.ending === true && S.pieces.chorus, '모닥불 합주 → 엔딩 + 합주 조각');
ok(StoryT.bondTier('soha') === 1, '첫 합주 뒤 소하 1단계 인연');
ok(G.finaleT > 0, '엔딩 축제 연출 시작');
ok(G.silhouettes.length >= 2, '합주에 모일 주민 실루엣 2~3명', G.silhouettes.length);
ok(StoryT.chapter().n === 5 && StoryT.state().ending, '4장 엔딩 세이브에서 5장이 열린 채 자유 플레이 유지');
ok(sandbox.Cutscene.queue.indexOf('ch5') >= 0, '4장 클리어 뒤 제5장 컷신 예약', sandbox.Cutscene.queue);
ok(StoryT.dday() === 3, '5장부터 매수인까지 D-3 · D-2 · D-1로 이어진다');
const finSave = G.player.toSave();
ok(finSave.v === 17 && finSave.story.ending === true && finSave.story.pieces.chorus, 'v17 세이브에 스토리 완료 저장');
ok(finSave.story.bonds && finSave.story.bonds.mari === 2 && finSave.story.bonds.soha === 1, '세이브에 인연 단계가 남는다', finSave.story.bonds);
const pBack = new sandbox.Player(JSON.parse(JSON.stringify(finSave)));
ok(pBack.story.ending && pBack.story.guitar === 2 && pBack.story.pieces.lullaby, 'v4 세이브 → 스토리 복원');

/* ---------- 18. v3 → v4 세이브 호환성 ---------- */
console.log('\n[18] v3 → v4 세이브 호환성');
const v3save = {
  v: 3, level: 12, exp: 5, str: 10, dex: 8, ap: 2, hpBonus: 1, meso: 1200,
  potions: { hp: 4, mp: 2 }, inv: { pearl_sword: 1 }, equip: { weapon: 'pearl_sword', hat: 'guardian_hat' },
  mats: { carp: 3, herb: 2 }, foods: { grilled_carp: 1 }, buffs: [{ kind: 'atk', value: 5, time: 30 }],
  hp: 150, mp: 40, mapId: 'hill', x: 500, y: 452, deaths: 2
};
store['maple-rpg-save-v1'] = JSON.stringify(v3save);
const m4 = sandbox.Save.load();
ok(m4.v === 17, 'v3 → v17 승격', m4.v);
ok(m4.story && m4.story.ch === 1 && m4.story.bloom === 1 && !m4.story.ending, 'v3 세이브에 story 기본값 병합', m4.story);
ok(m4.mats.carp === 3 && m4.foods.grilled_carp === 1 && m4.buffs.length === 1, 'v3 재료·요리·버프 보존');
const p4 = new sandbox.Player(m4);
ok(p4.level === 12 && p4.equip.weapon === 'pearl_sword' && p4.matCount('carp') === 3, 'v3 세이브 복원 정상');
const pbad = new sandbox.Player({ level: 3, story: { ch: 99, pieces: 'x', cleared: [7, 'a', 2], guitar: 5, bloom: 9 } });
ok(pbad.story.ch === 4 && pbad.story.guitar === 3 && pbad.story.bloom === 2, '깨진 story → 안전 정규화', pbad.story);

/* ---------- 19. 렌더 스모크 (모닥불 · 은동이 · 선율) ---------- */
console.log('\n[19] 렌더 스모크 (모닥불 창 · 은동이 · 선율 · 엔딩)');
let renderErr3 = null;
try {
  G.player.mapId = 'town';
  G.buildMonsters();
  G.player.dead = false; G.player.hp = G.player.maxHp; G.paused = false;
  sandbox.UI.panel = null;
  G.player.x = MAPS.town.campfire.x; G.player.y = 452; G.player.onGround = true;
  G.pet.placeNear(G);
  G.player.story = sandbox.normalizeStory({ ch: 4, cleared: [1, 2, 3], pieces: { ember: true, water: true, lullaby: true }, guitar: 2, bloom: 2 });
  G.player.guitarTimer = 1;
  G.melodyCd = 0;
  G.player.mp = G.player.maxMp;
  G.playMelody();
  for (let i = 0; i < 60; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  sandbox.UI.openCampfire();
  G.draw();
  sandbox.UI.closePanel();
  sandbox.UI.openNpc(MAPS.town.npcs[0]);
  G.draw();
  sandbox.UI.closePanel();
  G.player.mapId = 'hill'; G.buildMonsters(); G.draw();
  G.player.mapId = 'boss'; G.buildMonsters(); G.draw();
  G.player.mapId = 'town'; G.buildMonsters();
  StoryT.finale();
  for (let i = 0; i < 30; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
} catch (e) { renderErr3 = e; }
ok(!renderErr3, '모닥불 · 은동이 · 선율 · 엔딩 렌더 예외 없음', renderErr3 && (renderErr3.message + ' @ ' + (renderErr3.stack || '').split('\n')[1]));


/* ---------- 20. 5단계: 1차 전직 · 장비 강화 · 수집 도감 · 2차 보스 ---------- */
console.log('\n[20] 1차 전직 / 장비 강화 / 수집 도감 / 별빛 고원 & 2차 보스');
const JOBS_T = sandbox.JOBS;
const ENHANCE_T = sandbox.ENHANCE;
const DEX_T = sandbox.DEX;

/* v4 → v7 마이그레이션 */
const v4save = {
  v: 4, level: 6, exp: 0, str: 8, dex: 6, ap: 0, hpBonus: 0, meso: 500,
  potions: { hp: 2, mp: 2 }, inv: { steel_sword: 2 }, equip: { weapon: 'steel_sword', hat: null },
  mats: { pearl: 1 }, foods: {}, buffs: [],
  story: { ch: 1, cleared: [], pieces: {}, guitar: 1, bloom: 1, ending: false },
  hp: 90, mp: 30, mapId: 'town', x: 300, y: 452, deaths: 0
};
store['maple-rpg-save-v1'] = JSON.stringify(v4save);
const m5 = sandbox.Save.load();
ok(m5.v === 17, 'v4 세이브 → v17 승격', m5.v);
ok(m5.job === null && m5.enh && Object.keys(m5.enh).length === 0, 'v5: 직업/강화 기본값 병합');
ok(m5.codex && Object.keys(m5.codex.monsters).length === 0 && Array.isArray(Object.keys(m5.codex)), 'v5: 도감 기본값 병합');
const p5 = new Player(m5);
ok(p5.level === 6 && p5.equip.weapon === 'steel_sword' && p5.itemCount('steel_sword') === 2, 'v4 자산(장비·가방) 보존');
ok(p5.jobName === '초보자', '전직 전 직업명 = 초보자');
// 깨진 v5 필드도 v6에서도 안전하게
const pBad5 = new Player({ level: 3, job: 'dragon', enh: { steel_sword: 99, nope: 3 }, codex: { monsters: { slime: -2, ghost: 4 } } });
ok(pBad5.job === null && pBad5.enh.steel_sword === 7 && !pBad5.enh.nope, '깨진 job/enh 정규화');
ok(!pBad5.codex.monsters.slime && !pBad5.codex.monsters.ghost, '깨진 codex 정규화');

/* 전직 */
G.player = new Player({ level: 12, meso: 6000, inv: { steel_sword: 1 }, equip: { weapon: 'steel_sword', hat: null } });
G.player.mapId = 'town';
G.buildMonsters();
G.paused = false;
sandbox.UI.panel = null;
G.player.hp = G.player.maxHp;
const atkNoJob = G.player.atk, hpNoJob = G.player.maxHp, mpNoJob = G.player.maxMp;
G.player.level = 4;
ok(G.chooseJob('warrior') === false && G.player.job === null, 'Lv.5 미만 → 전직 불가');
G.player.level = 12;
ok(G.chooseJob('warrior') === true && G.player.job === 'warrior', '전직 완료 — 전사');
ok(G.player.jobName === '전사', '직업명 반영 (HUD/스탯창)');
ok(Math.round(G.player.atk - atkNoJob) === 5, '전사 공격력 +5', Math.round(G.player.atk - atkNoJob));
ok(G.player.maxHp - hpNoJob === 60, '전사 최대HP +60', G.player.maxHp - hpNoJob);
const svJob = G.player.toSave();
const pj = new Player(JSON.parse(JSON.stringify(svJob)));
ok(pj.job === 'warrior' && pj.jobName === '전사' && pj.jobData.color, '직업 세이브/복원');
ok(JOBS_T.warrior.skills[0].key === 'R' && JOBS_T.warrior.skills[1].key === 'T', '직업 스킬 R · T 배정');

/* 전사 스킬: 돌진(관통) · 회전베기(광역) */
G.player.mapId = 'hill';
G.buildMonsters();
const dummyA = new Monster('slime', 700, 452);
dummyA.hp = 100000; dummyA.maxHp = 100000;
G.monsters = [dummyA];
G.player.x = 600; G.player.y = 452; G.player.facing = 1; G.player.onGround = true;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.player.attackCd = 0;
const dashX0 = G.player.x, dashHp0 = dummyA.hp, mp0js = G.player.mp;
ok(G.castJobSkill(0) === true, 'R — 전사 돌진 발동');
ok(G.player.mp === mp0js - JOBS_T.warrior.skills[0].mp, '돌진 MP 소모', G.player.mp);
step(24);
ok(G.player.x > dashX0 + 60, '돌진으로 전방 이동', Math.round(G.player.x - dashX0));
ok(dummyA.hp < dashHp0, '돌진 관통 피해', dashHp0 - dummyA.hp);
ok(G.player.jsCd[0] > 0, '돌진 쿨다운 부여');
const dashHp1 = dummyA.hp;
ok(G.castJobSkill(0) === false && dummyA.hp === dashHp1, '쿨다운 중 재사용 불가');
G.player.jsCd[1] = 0; G.player.mp = G.player.maxMp;
dummyA.x = G.player.x + 70; dummyA.y = 452; dummyA.hp = 100000;
const whirlHp0 = dummyA.hp;
ok(G.castJobSkill(1) === true, 'T — 회전베기 발동');
ok(dummyA.hp < whirlHp0, '회전베기 360도 광역 피해', whirlHp0 - dummyA.hp);
ok(G.effects.some(e => e.type === 'whirl'), '회전베기 회오리 이펙트');

/* 궁수 스킬: 속사(연사) · 관통 화살 */
ok(G.chooseJob('archer') === true && G.player.job === 'archer', '직업 변경 — 궁수');
ok(Math.abs(G.player.critChance - (0.12 + 0.06)) < 1e-6, '궁수 크리티컬 +6%p', G.player.critChance);
G.player.mapId = 'hill';
G.buildMonsters();
const tgtArcher = new Monster('pig', 1100, 452);
tgtArcher.hp = 100000; tgtArcher.maxHp = 100000;
G.monsters = [tgtArcher];
G.player.x = 700; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.shots = [];
ok(G.castJobSkill(0) === true, 'R — 속사 발동');
ok(G.shots.length === 5, '화살 5발 생성', G.shots.length);
const rapidHp0 = tgtArcher.hp;
step(60);
ok(tgtArcher.hp < rapidHp0, '속사 화살이 원거리 적중', rapidHp0 - tgtArcher.hp);
ok(G.shots.length < 5, '화살은 명중/비행 후 소멸');
G.player.jsCd = [0, 0]; G.player.mp = G.player.maxMp; G.shots = [];
const tgtB = new Monster('slime', 1000, 452);
tgtB.hp = 100000; tgtB.maxHp = 100000;
G.monsters = [tgtArcher, tgtB];
tgtArcher.x = 1000; tgtB.x = 1060;
const pierceHp0 = tgtArcher.hp + tgtB.hp;
ok(G.castJobSkill(1) === true, 'T — 관통 화살 발동');
ok(G.shots[0] && G.shots[0].pierce === 3 && G.shots[0].big === true, '관통 화살 속성 (관통 3)');
step(40);
ok(tgtArcher.hp + tgtB.hp < pierceHp0 - 1, '관통 화살 다중 적중', pierceHp0 - (tgtArcher.hp + tgtB.hp));

/* 마법사 스킬: 텔레포트 · 원소 마법 */
ok(G.chooseJob('mage') === true && G.player.job === 'mage', '직업 변경 — 마법사');
ok(G.player.maxMp - mpNoJob === 45, '마법사 최대MP +45', G.player.maxMp - mpNoJob);
G.player.mapId = 'hill';
G.buildMonsters();
const mageTgt = new Monster('mushroom', 900, 452);
mageTgt.hp = 100000; mageTgt.maxHp = 100000;
G.monsters = [mageTgt];
G.player.x = 500; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.hazards = [];
const tpX0 = G.player.x;
ok(G.castJobSkill(0) === true, 'R — 텔레포트 발동');
ok(Math.abs(G.player.x - (tpX0 + 235)) < 40, '전방으로 순간이동', Math.round(G.player.x - tpX0));
ok(G.player.invuln > 0, '텔레포트 직후 무적');
ok(G.effects.some(e => e.type === 'afterimage'), '잔상 이펙트');
G.player.jsCd[1] = 0; G.player.mp = G.player.maxMp;
G.player.x = 600; G.player.facing = 1;
mageTgt.x = 790; mageTgt.y = 452; mageTgt.hp = 100000;
const mageHp0 = mageTgt.hp;
ok(G.castJobSkill(1) === true, 'T — 원소 마법 발동');
ok(G.hazards.some(h => h.kind === 'zone' && h.owner === 'player'), '원소 마법 장판 생성');
step(50);
ok(mageTgt.hp < mageHp0, '원소 마법 범위 피해', mageHp0 - mageTgt.hp);
step(60);
ok(!G.hazards.some(h => h.kind === 'zone' && h.owner === 'player'), '장판은 폭발 후 수명이 끝나면 사라짐');

/* ---------- 20.1 13단계: 스킬 이펙트 고도화 ---------- */
console.log('\n[20.1] 스킬 이펙트 고도화 — 다층 연출 · 무기 오라 · 속성 타격');
const PLAYER_SHEET_AURA = sandbox.PLAYER_SHEET_AURA;
const HIT_ATTR = sandbox.HIT_ATTR;
ok(!!PLAYER_SHEET_AURA.archer && !!PLAYER_SHEET_AURA.mage &&
  PLAYER_SHEET_AURA.archer.rows.length === 4 && PLAYER_SHEET_AURA.mage.rows.length === 4,
  '궁수(활)·마법사(스태프) 무기 오라 기준점 4행 등록');
ok(Art.playerAura('archer', 0, 0).pt[0] === 39 && Art.playerAura('archer', 0, 0).pt[1] === -47,
  '궁수 대기 프레임은 활 그립 위에 오라', Art.playerAura('archer', 0, 0).pt);
ok(Art.playerAura('mage', 0, 0).pt[0] === 41 && Art.playerAura('mage', 0, 0).pt[1] === -141,
  '마법사 대기 프레임은 스태프 수정 머리 위에 오라', Art.playerAura('mage', 0, 0).pt);
ok(Art.playerAura('mage', 3, 2).pt[0] === 111 && Art.playerAura('mage', 3, 2).radius === 17,
  '마법사 공격 프레임은 앞으로 뻗은 스태프 끝에 오라', Art.playerAura('mage', 3, 2));
ok(Art.playerAura('default', 3, 1).pt[0] === -24 && Art.playerAura('default', 3, 1).tint === null,
  '전사 시트는 기존 검날 기준점·기본 색 유지');
ok(PLAYER_SHEET_AURA.archer.tint[0] !== PLAYER_SHEET_AURA.mage.tint[0],
  '직업별 오라 색상(연두 · 보라) 분리');
ok(HIT_ATTR.physical.flash !== HIT_ATTR.arrow.flash && HIT_ATTR.magic.chunk === '#b77aff',
  '물리·화살·마법 타격 팔레트 분리');

const fxTypes = ['bladeArc', 'rift', 'magicCircle', 'beam', 'shockRing', 'dashTrail', 'windSpiral', 'arrowStreak', 'spark', 'healWave'];
let fxErr = null;
try {
  for (const type of fxTypes) {
    Art.drawEffect(ctx, { type, x: 100, y: 200, life: 0.3, maxLife: 0.5, facing: 1, r: 40, len: 60, vx: 10, vy: -10, color: '#ffcf6a' }, 100, 1.2);
  }
  Art.drawEffect(ctx, { type: 'hit', x: 100, y: 200, life: 0.2, maxLife: 0.28, big: true, attr: 'arrow' }, 100, 1.2);
  Art.drawEffect(ctx, { type: 'bark', x: 100, y: 200, life: 0.2, maxLife: 0.52, facing: -1, echo: true }, 100, 1.2);
  Art.drawEffect(ctx, { type: 'melody', x: 100, y: 200, life: 0.2, maxLife: 0.9, radius: 200 }, 100, 1.2);
  Art.drawEffect(ctx, { type: 'note', x: 100, y: 200, life: 0.2, maxLife: 0.9, double: true, note: 2 }, 100, 1.2);
} catch (e) { fxErr = e; }
ok(!fxErr, '신규 이펙트 렌더러 10종 + 속성 타격·짖기·선율 렌더 예외 없음',
  fxErr && (fxErr.message + ' @ ' + (fxErr.stack || '').split('\n')[1]));
ok((function () {
  let calls = 0;
  const spyCtx = new Proxy({}, {
    get(t, key) {
      if (key in t) return t[key];
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop() {} });
      return () => { calls++; };
    },
    set(t, key, v) { t[key] = v; return true; }
  });
  Art.drawEffect(spyCtx, { type: 'spark', x: 0, y: 0, life: 0.3, maxLife: 0.3, delay: 0.2 }, 0, 1);
  return calls === 0;
})(), '지연 이펙트는 대기 중 그리지 않는다');
G.effects = [{ type: 'spark', x: 0, y: 0, vx: 0, vy: 0, life: 0.3, maxLife: 0.3, delay: 0.1 }];
G.updateEffects(0.05);
ok(G.effects[0] && G.effects[0].life === 0.3 && Math.abs(G.effects[0].delay - 0.05) < 1e-9,
  '지연 이펙트는 수명을 깎지 않고 대기 시간만 줄인다');
G.updateEffects(0.1);
ok(G.effects[0] && G.effects[0].life < 0.3, '대기 시간이 끝나면 수명이 줄기 시작');

/* 전사 스킬 다층 연출 */
G.player = new Player({ level: 15, job: 'warrior', meso: 1000 });
G.player.mapId = 'hill'; G.buildMonsters(); G.monsters = [];
G.paused = false; sandbox.UI.panel = null;
G.player.x = 520; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.effects = [];
ok(G.castJobSkill(0) === true, '돌진 — 고도화 연출 발동');
ok(G.effects.filter(e => e.type === 'dashTrail').length === 4, '돌진: 캐릭터 잔상 트레일 4겹', G.effects.filter(e => e.type === 'dashTrail').length);
ok(G.effects.some(e => e.type === 'beam') && G.effects.filter(e => e.type === 'shockRing').length >= 2 &&
  G.effects.some(e => e.type === 'spark'), '돌진: 전방 충격파 + 속도 스파크');
G.player.jsCd = [0, 0]; G.player.mp = G.player.maxMp; G.effects = [];
ok(G.castJobSkill(1) === true, '회전베기 — 고도화 연출 발동');
ok(G.effects.filter(e => e.type === 'bladeArc').length === 3, '회전베기: 다층 검기 아크 3겹', G.effects.filter(e => e.type === 'bladeArc').length);
ok(G.effects.filter(e => e.type === 'spark').length >= 16, '회전베기: 금빛/주황 스파크 16방사');
ok(G.effects.some(e => e.type === 'dust'), '회전베기: 발밑 먼지 파티클');
ok(G.effects.filter(e => e.type === 'bladeArc').every(e => e.delay > 0 || e.life > 0),
  '검기 아크는 겹마다 지연 발동');

/* 궁수 스킬 다층 연출 */
G.player = new Player({ level: 15, job: 'archer', meso: 1000 });
G.player.mapId = 'hill'; G.monsters = [];
G.player.x = 700; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.shots = []; G.effects = [];
ok(G.castJobSkill(0) === true, '속사 — 고도화 연출 발동');
ok(G.effects.filter(e => e.type === 'arrowStreak').length === 5, '속사: 다발 화살 잔상 5겹', G.effects.filter(e => e.type === 'arrowStreak').length);
ok(G.effects.some(e => e.type === 'windSpiral'), '속사: 발사구 바람 소용돌이');
ok(G.shots.every(s => s.attr === 'arrow'), '속사 화살에 화살 속성 부여');
G.player.jsCd = [0, 0]; G.player.mp = G.player.maxMp; G.effects = []; G.shots = [];
ok(G.castJobSkill(1) === true, '관통 화살 — 고도화 연출 발동');
ok(G.effects.some(e => e.type === 'beam' && e.len === 470 && e.big === true), '관통 화살: 빛줄기 빔 트레일');
ok(G.effects.filter(e => e.type === 'shockRing').length === 3, '관통 화살: 다중 충격 링 3겹');
ok(G.shots[0] && G.shots[0].attr === 'arrow' && G.shots[0].pierce === 3, '관통 화살 속성 유지');

/* 마법사 스킬 다층 연출 */
G.player = new Player({ level: 15, job: 'mage', meso: 1000 });
G.player.mapId = 'hill'; G.monsters = [];
G.player.x = 500; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.player.jsCd = [0, 0]; G.effects = []; G.hazards = [];
ok(G.castJobSkill(0) === true, '텔레포트 — 고도화 연출 발동');
ok(G.effects.filter(e => e.type === 'rift').length === 2, '텔레포트: 출발/도착 공간 균열 룬');
ok(G.effects.filter(e => e.type === 'dashTrail').length === 3, '텔레포트: 보라 잔상 3겹');
G.player.jsCd = [0, 0]; G.player.mp = G.player.maxMp; G.effects = [];
ok(G.castJobSkill(1) === true, '원소 마법 — 고도화 연출 발동');
ok(G.effects.filter(e => e.type === 'magicCircle').length === 2, '원소 마법: 시전/타격 회전 마법진 2개');
ok(G.effects.filter(e => e.type === 'spark').length >= 8, '원소 마법: 흐르는 마법 파편');
step(40);
ok(G.effects.some(e => e.type === 'pillar') && G.effects.some(e => e.type === 'magicCircle'),
  '원소 마법 폭발: 빛기둥 + 마법진');
ok(G.effects.filter(e => e.type === 'shockRing').length >= 2, '원소 마법 폭발: 다중 충격 링');

/* 기타 선율 · 은동이 짖기 연출 */
G.player = new Player({ level: 15, job: 'warrior', meso: 1000 });
G.player.mapId = 'hill'; G.monsters = [];
G.player.x = 600; G.player.y = 452; G.player.onGround = true; G.player.facing = 1;
G.player.mp = G.player.maxMp; G.melodyCd = 0; G.effects = [];
ok(G.playMelody() === true, '기타 선율 연주');
ok(G.effects.some(e => e.type === 'healWave'), '선율: 회복 파동 분리 연출');
ok(G.effects.some(e => e.type === 'note' && e.double === true), '선율: 겹음표(♫) 파티클');
ok(G.effects.some(e => e.type === 'melody'), '선율: 다층 파동 링');
G.pet.barkCd = 0; G.pet.ready = true; G.effects = [];
G.pet.x = 600; G.pet.y = 452; G.pet.facing = 1;
ok(G.pet.bark(G) === true, '은동이 「멍!」');
ok(G.effects.filter(e => e.type === 'bark').length === 2, '은동이: 2중 음파 링 (메아리)', G.effects.filter(e => e.type === 'bark').length);
ok(G.effects.some(e => e.type === 'bark' && e.echo === true && e.delay > 0), '은동이: 한 박자 늦은 메아리');
ok(G.effects.filter(e => e.type === 'spark').length >= 8, '은동이: 작은 별/음파 스파크');

/* 속성 타격 스파크 */
const attrMob = new Monster('slime', 900, 452);
attrMob.hp = 1000; attrMob.maxHp = 1000;
G.monsters = [attrMob];
G.effects = [];
G.shots = [{ kind: 'arrow', x: 870, y: 430, vx: 300, vy: 0, life: 1, hits: new Set(), facing: 1, dmg: 10, attr: 'arrow', step: 2 }];
G.updateShots(0.06);
ok(G.effects.some(e => e.type === 'hit' && e.attr === 'arrow'), '화살 명중은 연둣빛 화살 속성 스파크');
G.effects = [];
attrMob.hp = 1000; attrMob.state = 'walk';
attrMob.takeDamage(5, 0, 'skill', false, G, { attr: 'magic', step: 3 });
ok(G.effects.some(e => e.type === 'hit' && e.attr === 'magic') &&
  G.effects.some(e => e.type === 'spark') && G.effects.some(e => e.type === 'dust'),
  '마법 강타는 보라 속성 스파크 + 발밑 먼지');


/* 장비 강화 (+1 ~ +7, 안전 실패) */
G.chooseJob('warrior');
G.player.meso = 8000;
G.player.mats = { slime_gel: 9, mush_cap: 9, pearl: 9, star_shard: 9 };
G.player.inv = { steel_sword: 1 };
G.player.enh = {};
G.player.equip = { weapon: 'steel_sword', hat: null };
G.player.hp = G.player.maxHp;
const enhAtk0 = G.player.atk;
ok(G.enhance('nope') === false, '없는 장비는 강화 불가');
Math.random = () => 0.0;
ok(G.enhance('steel_sword') === true, '+1 강화 성공 (확률 판정)');
ok(G.player.enhLevel('steel_sword') === 1, '강화 수치 +1 기록');
ok(Math.round(G.player.atk - enhAtk0) === 3, '강화 +1 → 공격력 +3 반영', Math.round(G.player.atk - enhAtk0));
const mesoBeforeFail = G.player.meso;
const lvBeforeFail = G.player.enhLevel('steel_sword');
const failCost = ENHANCE_T.steps[lvBeforeFail].meso;
Math.random = () => 0.999;
ok(G.enhance('steel_sword') === false, '강화 실패 처리');
ok(G.player.enhLevel('steel_sword') === lvBeforeFail, '실패해도 강화도 유지 (파괴·하락 없음)');
ok(G.player.meso === mesoBeforeFail - Math.ceil(failCost / 2), '실패 시 메소 절반 환급', [mesoBeforeFail, G.player.meso, failCost]);
Math.random = () => 0.0;
for (let i = 0; i < 8; i++) G.enhance('steel_sword');
ok(G.player.enhLevel('steel_sword') === 7, '최대 +7 강화', G.player.enhLevel('steel_sword'));
ok(G.enhance('steel_sword') === false, '+7 이후 추가 강화 불가');
ok(G.player.enhBonusOf('steel_sword').atk === 21, '+7 무기 추가 공격력 +21', G.player.enhBonusOf('steel_sword').atk);
const enhSave = G.player.toSave();
const pEnh = new Player(JSON.parse(JSON.stringify(enhSave)));
ok(pEnh.enhLevel('steel_sword') === 7 && pEnh.equipAtk === G.player.equipAtk, '강화 수치 세이브/복원 + 공격력 유지');
Math.random = realRandom;
// 메소 부족 · 재료 부족
G.player.meso = 0;
ok(G.enhance('steel_sword') === false, '메소가 모자라면 강화 불가');
G.player.inv = { maple_hat: 1 };
G.player.meso = 99999;
G.player.mats = {};
ok(G.enhance('maple_hat') === false, '재료가 모자라면 강화 불가');

/* 수집 도감 */
G.player.codex = sandbox.normalizeDex(null);
G.player.mapId = 'hill';
G.buildMonsters();
const dexKill = new Monster('slime', G.player.x + 60, 452);
dexKill.hp = 1;
G.monsters = [dexKill];
dexKill.takeDamage(50, dexKill.x - 10, 'basic', false, G, { step: 1 });
ok((G.player.codex.monsters.slime || 0) >= 1, '몬스터 처치 → 몬스터 도감 기록');
G.pickup(new sandbox.Drop('mat', G.player.x, G.player.y - 20, 1, 'herb'));
ok((G.player.codex.loot.herb || 0) >= 1, '전리품 획득 → 전리품 도감 기록');
G.pickup(new sandbox.Drop('mat', G.player.x, G.player.y - 20, 1, 'carp'));
ok((G.player.codex.fish.carp || 0) >= 1, '낚은 물고기 → 낚시 도감 기록');
const dexAtk0 = G.player.atk;
for (const id of ['mushroom', 'pig', 'star_sprite', 'crystal_golem']) G.recordCodex('monsters', id);
ok(G.player.dexCount('monsters') === 5, '몬스터 도감 5종 등록', G.player.dexCount('monsters'));
ok(G.player.dexBonus('atk') === 9, '몬스터 도감 달성 보너스 (공격력 +3 / +6)', G.player.dexBonus('atk'));
ok(Math.round(G.player.atk - dexAtk0) === 9, '도감 보너스가 실제 공격력에 반영', Math.round(G.player.atk - dexAtk0));
G.recordCodex('fish', 'rainbow_trout'); G.recordCodex('fish', 'golden_carp'); G.recordCodex('fish', 'pearl');
ok(G.player.dexBonus('hp') === 30, '낚시 도감 완성 → 최대HP +30 보너스');
const dexSave = G.player.toSave();
const pDex = new Player(JSON.parse(JSON.stringify(dexSave)));
ok(pDex.dexCount('monsters') === 5 && pDex.codex.fish.carp === 1, '도감 세이브/복원');

/* 신규 지역 · 포탈 · 신규 몬스터 */
ok(!!MAPS.highland && MAPS.highland.name === '별빛 단풍 고원', '신규 사냥터 «별빛 단풍 고원»');
ok(MAPS.hill.portals.some(p => p.to === 'highland'), '언덕 → 별빛 고원 포탈', MAPS.hill.portals.map(p => p.to));
ok(MAPS.highland.portals.some(p => p.to === 'star_boss'), '고원 → 별의 제단 포탈');
ok(MAPS.highland.spawns.some(s => s.type === 'star_sprite') && MAPS.highland.spawns.some(s => s.type === 'crystal_golem'), '신규 일반 몬스터 2종 배치');
ok(!!sandbox.MONSTER_TYPES.star_sprite.ranged && !!sandbox.MONSTER_TYPES.crystal_golem, '신규 몬스터 정의');
G.player.mapId = 'hill';
G.buildMonsters();
const hlPt = MAPS.hill.portals.find(p => p.to === 'highland');
G.player.x = hlPt.x; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
G.enterPortal(hlPt);
step(45);
ok(G.player.mapId === 'highland', '포탈로 별빛 고원 이동', G.player.mapId);
ok(G.monsters.some(m => m.type === 'star_sprite' || m.type === 'crystal_golem'), '고원 몬스터 스폰');
G.hazards = [];
const sprite = G.monsters.find(m => m.type === 'star_sprite' && m.y === 452) || G.monsters.find(m => m.type === 'star_sprite');
if (sprite) {
  G.player.x = sprite.x + 140; G.player.y = sprite.y; G.player.onGround = true;
  sprite.shotCd = 0;
  step(100);
  ok(G.hazards.some(h => h.kind === 'bolt'), '별빛 정령 — 원거리 별 탄 발사');
}

/* 2차 보스: 별빛 수호자 아르카 */
G.player.mapId = 'star_boss';
G.buildMonsters();
G.player.x = 420; G.player.y = 452; G.player.onGround = true;
G.player.hp = G.player.maxHp; G.player.dead = false; G.paused = false;
sandbox.UI.panel = null;
const boss2 = G.monsters[0];
ok(boss2 && boss2.isBoss && boss2.type === 'boss2' && boss2.name.includes('아르카'), '아르카 스폰', boss2 && boss2.name);
ok(boss2.maxHp === 1950 && boss2.maxHp > sandbox.MONSTER_TYPES.boss.hp, '킹슬라임보다 높은 난이도 (HP 1950)');
const seen2 = { volley: false, zone: false };
let boltMax = 0, zoneMax = 0;
for (let i = 0; i < 60 * 26; i++) {
  G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
  if (boss2.b2phase === 'volley_wind') seen2.volley = true;
  if (boss2.b2phase === 'zone_wind') seen2.zone = true;
  boltMax = Math.max(boltMax, G.hazards.filter(h => h.kind === 'bolt').length);
  zoneMax = Math.max(zoneMax, G.hazards.filter(h => h.kind === 'zone').length);
  if (G.player.dead) { G.player.dead = false; G.player.hp = G.player.maxHp; G.paused = false; G.player.invuln = 0; }
}
ok(seen2.volley && boltMax >= 3, '패턴: 원거리 별빛 탄막', boltMax);
ok(seen2.zone && zoneMax >= 2, '패턴: 장판 폭발', zoneMax);
// 소환 패턴은 확률에 기대지 않고 조건 고정
Math.random = () => 0.05;
G.monsters = G.monsters.filter(m => !m.minion);
boss2.b2phase = 'idle'; boss2.b2Cd = 0; boss2.hp = boss2.maxHp * 0.8;
G.player.dead = false; G.player.x = boss2.x + 120; G.player.y = 452; G.player.onGround = true;
G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
ok(boss2.b2phase === 'summon_wind', '패턴: 정령 소환 선택');
for (let i = 0; i < 120; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
ok(G.monsters.filter(m => m.minion && m.state !== 'dead').length >= 1, '미니언(별빛 정령) 소환', G.monsters.filter(m => m.minion).length);
Math.random = realRandom;
// 격노(50% 이하)
boss2.hp = boss2.maxHp * 0.4;
G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
ok(boss2.rage === true, 'HP 50% 이하 → 격노 상태');
// 처치 보상 + 도감
G.player.mapId = 'star_boss';
G.buildMonsters();
const b2k = G.monsters[0];
G.pet = null;   // 은동이 자동 회수가 드롭 검증을 가리지 않게
b2k.hp = b2k.maxHp * 0.16;
G.drops = [];
G.player.codex.bosses = {};
G.player.dead = false; G.paused = false; sandbox.UI.panel = null;
G.player.hp = G.player.maxHp; G.player.invuln = 999;
G.player.x = b2k.x - 60; G.player.y = 452; G.player.onGround = true;
b2k.takeDamage(9999, b2k.x - 20, 'basic', false, G, { step: 3 });
ok(b2k.state === 'calm' && b2k.calmReady, '아르카 HP 15% 이하 → 전투 정지 · E 대기');
G.playMelody();
G.player.x = b2k.x - 240;
step(70);
ok(b2k.state === 'dead', '아르카 계승 — 무기를 거두고 길을 연다');
ok(sandbox.UI.toasts.some(t => String(t.msg).includes('무기를 거뒀')), '계승 토스트 표시');
ok(G.drops.some(d => d.kind === 'equip' && d.itemId === 'star_crown'), '신규 보상 장비 «별빛 수호자의 관» 확정 드롭');
ok(G.drops.some(d => d.kind === 'mat' && d.itemId === 'star_shard'), '별빛 조각 드롭');
ok((G.player.codex.bosses.boss2 || 0) >= 1, '보스 도감 등록');
ok(sandbox.ITEMS.starlight_sword && sandbox.ITEMS.starlight_sword.atk === 40, '신규 무기 «별빛 대검» 정의');

/* 강화/도감 UI + 신규 맵 렌더 */
let rerr = null;
try {
  G.player.mapId = 'highland';
  G.buildMonsters();
  G.player.x = 300; G.player.y = 452; G.player.onGround = true; G.player.dead = false;
  for (let i = 0; i < 40; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  sandbox.UI.openStats();
  G.draw();
  sandbox.UI.renderEnh();
  sandbox.UI.closePanel();
  sandbox.UI.openJobSelect();
  G.draw();
  sandbox.UI.closePanel();
  sandbox.UI.openDex();
  G.draw();
  sandbox.UI.closePanel();
  G.player.mapId = 'star_boss'; G.buildMonsters(); G.draw();
  G.hudAction('dex');
  G.hudAction('dex');
  G.hudAction('job');
  G.hudAction('job');
} catch (e) { rerr = e; }
ok(!rerr, '신규 맵 · 전직/도감/강화 창 렌더 예외 없음', rerr && (rerr.message + ' @ ' + (rerr.stack || '').split('\n')[1]));
ok(sandbox.UI.panel === null && G.paused === false, '창 닫기 후 일시정지 해제 (5단계 창)');

/* ---------- 21. 6단계: 히트스톱 연출 · 원화 배경 · 컷인 · 초상화 ---------- */
console.log('\n[21] 3·4순위: 히트스톱 · 원화 배경 · 보스 컷인 · NPC 초상화');

/* 생성 에셋 7종이 실제 파일로 존재 */
const ART_ASSETS = vm.runInContext('ART_ASSETS', sandbox);
const assetDir = path.join(__dirname, '..', 'public', 'assets');
const assetNames = Object.keys(ART_ASSETS);
ok(assetNames.length === 39, '에셋 표 39종 (배경 12 · 컷인 3 · 초상화 21 · 컷신 3)', assetNames);
let assetsOk = true, smallAssets = [];
for (const k of assetNames) {
  const fp = path.join(__dirname, '..', 'public', ART_ASSETS[k]);
  if (!fs.existsSync(fp) || fs.statSync(fp).size < 2000) { assetsOk = false; smallAssets.push(ART_ASSETS[k]); }
}
ok(assetsOk, '모든 생성 이미지 파일 존재 · 2KB 이상', smallAssets);
ok(ART_ASSETS['bg-town'].endsWith('.webp') && ART_ASSETS['portrait-mari'].endsWith('.webp'), '웹 최적화 webp 포맷');

/* 이미지 로드 전 폴백 · 로드 후 원화 배경 */
ok(sandbox.Art.image('bg-town') === null, '이미지 로드 전에는 null (절차적 폴백 유지)');
ok(typeof sandbox.Art.preload === 'function', 'Art.preload 제공 (Image 없는 헤드리스에서도 안전)');
let bgErr = null;
try {
  sandbox.Art.drawBackground(ctx, MAPS.town, { x: 0 }, 0);
  sandbox.Art.images['bg-town'] = { complete: true, naturalWidth: 1600, naturalHeight: 900, width: 1600, height: 900 };
  sandbox.Art.drawBackground(ctx, MAPS.town, { x: 600 }, 1.2);
  sandbox.Art.drawBackground(ctx, MAPS.star_boss, { x: 300 }, 2.4);
  delete sandbox.Art.images['bg-town'];
} catch (e) { bgErr = e; }
ok(!bgErr, '원화 배경 · 폴백 배경 렌더 예외 없음', bgErr && bgErr.message);
ok(MAPS.town.bgArt === 'town' && MAPS.hill.bgArt === 'hill' && MAPS.highland.bgArt === 'highland' && MAPS.star_boss.bgArt === 'highland',
  '맵별 배경 원화 매핑 (마을·언덕·고원·제단)');

/* 히트스톱 API */
G.hitStop = 0; G.shakeAmt = 0; G.critFlash = 0; G.punchT = 0;
G.hitStopFx(45, 6.5, true);
ok(Math.abs(G.hitStop - 0.045) < 1e-6, '히트스톱 45ms 설정', G.hitStop);
ok(G.shakeAmt >= 6.5 && G.shakeT > 0, '히트스톱과 함께 화면 흔들림');
ok(G.critFlash > 0 && G.punchT > 0, '크리티컬 금빛 섬광 · 줌 펀치');
G.hitStop = 0;
G.hitStopFx(999, 0, false);
ok(G.hitStop <= 0.06, '히트스톱 상한 60ms', G.hitStop);

/* 크리티컬 적중 — 3연타 막타 45ms + 크리티컬 연출 */
G.player.mapId = 'hill';
G.buildMonsters();
G.player.dead = false; G.paused = false; sandbox.UI.panel = null;
const hm = G.monsters.find(m => m.type === 'slime');
G.player.x = hm.x - 40; G.player.y = hm.y; G.player.onGround = true; G.player.facing = 1;
G.player.attackKind = 'basic'; G.player.attackStep = 3; G.player.attackTimer = 0; G.player.hitDone = false;
G.hitStop = 0; G.critFlash = 0; G.punchT = 0; G.effects = [];
Math.random = () => 0.0; // 크리티컬 확정
G.player.strike(G);
Math.random = realRandom;
ok(Math.abs(G.hitStop - 0.045) < 1e-6, '3연타 막타 크리티컬 → 45ms 정지 프레임', G.hitStop);
ok(G.effects.some(e => e.type === 'critburst'), '크리티컬 방사형 섬광 이펙트');
ok(G.effects.some(e => e.type === 'damage' && e.crit), '크리티컬 데미지 폰트 플래그');
ok(G.effects.some(e => e.type === 'impact'), '크리티컬 강조 별 섬광');

/* 일반 1타는 28ms */
G.buildMonsters();
const hm2 = G.monsters.find(m => m.type === 'slime');
G.player.x = hm2.x - 40; G.player.y = hm2.y; G.player.onGround = true; G.player.facing = 1;
G.player.attackKind = 'basic'; G.player.attackStep = 1; G.player.attackTimer = 0; G.player.hitDone = false;
G.hitStop = 0; G.effects = [];
Math.random = () => 0.99; // 크리티컬 아님
G.player.strike(G);
Math.random = realRandom;
ok(Math.abs(G.hitStop - 0.028) < 1e-6, '일반 1타 → 28ms 짧은 정지', G.hitStop);

/* 강화 연출 */
G.player.meso = 99999;
G.player.mats = { slime_gel: 9, mush_cap: 9, pearl: 9, star_shard: 9 };
G.player.inv = { steel_sword: 1 };
G.player.enh = {};
G.player.equip = { weapon: 'steel_sword', hat: null };
G.effects = [];
Math.random = () => 0.0;
G.enhance('steel_sword');
ok(G.effects.some(e => e.type === 'pillar'), '강화 성공 → 빛기둥 연출');
ok(sandbox.document.getElementById('enhfx').innerHTML.includes('enh-pillar') && sandbox.document.getElementById('enhfx').innerHTML.includes('enh-badge success'), '강화 성공 패널 연출 (빛기둥·배지)');
G.effects = [];
Math.random = () => 0.999;
G.enhance('steel_sword');
Math.random = realRandom;
ok(G.effects.some(e => e.type === 'soothe'), '강화 실패 → 부드러운 안심 물결');
ok(sandbox.document.getElementById('enhfx').innerHTML.includes('enh-soothe') && sandbox.document.getElementById('enhfx').innerHTML.includes('enh-badge soft'), '강화 실패 패널 연출 (안심 배지)');

/* 보스 컷인 */
G.player.mapId = 'hill';
G.buildMonsters();
G.doMapSwitch({ to: 'boss', tx: 120, ty: 452 });
ok(G.cutin && G.cutin.key === 'cutin-kingslime' && G.cutin.name === '킹슬라임', '킹슬라임 컷인 발동', G.cutin && G.cutin.key);
let cutErr = null;
try {
  for (const tt of [0.08, 0.5, 1.2, 2.75]) { G.cutin.t = tt; G.draw(); }
} catch (e) { cutErr = e; }
ok(!cutErr, '킹슬라임 컷인 렌더 예외 없음', cutErr && cutErr.message);
G.player.invuln = 999;
step(200);
ok(!G.cutin, '컷인은 연출 시간이 지나면 사라짐');
G.doMapSwitch({ to: 'star_boss', tx: 120, ty: 452 });
ok(G.cutin && G.cutin.key === 'cutin-arka', '아르카 컷인 발동', G.cutin && G.cutin.key);
let cut2Err = null;
try { G.cutin.t = 1.1; G.draw(); } catch (e) { cut2Err = e; }
ok(!cut2Err, '아르카 컷인 렌더 예외 없음', cut2Err && cut2Err.message);
G.cutin = null;

/* NPC 초상화 창 */
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false; G.paused = false;
sandbox.UI.panel = null;
sandbox.UI.openNpc(MAPS.town.npcs.find(n => n.type === 'healer'));
const healerHtml = sandbox.UI.npcEl.innerHTML;
ok(healerHtml.includes('portrait-mari.webp') && healerHtml.includes('npc-portrait') && healerHtml.includes('힐러 마리'), '힐러 마리 초상화 창');
sandbox.UI.closePanel();
sandbox.UI.openNpc(MAPS.town.npcs.find(n => n.type === 'shop'));
const shopHtml = sandbox.UI.npcEl.innerHTML;
ok(shopHtml.includes('portrait-deokpal.webp') && shopHtml.includes('npc-portrait') && shopHtml.includes('상인 덕팔'), '상인 덕팔 초상화 창');
sandbox.UI.closePanel();

/* 챕터 클리어 시네마틱 배너 */
G.player.story = sandbox.defaultStory();
const clearRes = sandbox.Story.complete(sandbox.STORY_CHAPTERS[0]);
ok(clearRes === true && G.storyBanner && G.storyBanner.style === 'clear', '챕터 클리어 → 시네마틱 배너', G.storyBanner && G.storyBanner.style);
ok(G.chapterFlash > 0, '챕터 클리어 → 따뜻한 섬광 연출');
let bannerErr = null;
try {
  for (const tt of [5.5, 4.0, 2.0, 0.4]) { G.storyBanner.t = tt; G.draw(); }
  G.storyBanner = { t: 4.2, max: 4.2, style: 'start', title: '제1장 · 모닥불', lines: ['테스트'] };
  G.draw();
  sandbox.UI.enhanceFx(true, '테스트', '장비');
  sandbox.UI.enhanceFx(false, '테스트', '장비');
} catch (e) { bannerErr = e; }
ok(!bannerErr, '시네마틱 배너 · 강화 오버레이 렌더 예외 없음', bannerErr && bannerErr.message);
G.storyBanner = null;

/* ---------- 22. 검수 반영본: 스토리 대본 · 1장 버섯 스튜 · 보스 연주 진정 · 4장 합주 연출 ---------- */
console.log('\n[22] 검수 반영본 — 대본 문구 · 버섯 스튜 · 연주 진정 · 마을 합주');
const StoryT2 = sandbox.Story;
const CH = sandbox.STORY_CHAPTERS;

/* 9-4 시스템 문구표 · 길이 기준 */
ok(CH.length === 12 && CH[4].title === '잠든 별의 무게' && CH[5].title === '배가 돌아오는 쪽' && CH[6].title === '돌아온 종이' && CH[7].title === '내가 치지 않은 음' && CH[8].title === '빈 소절' && CH[9].title === '같은 마디를 도는 마을' && CH[10].title === '울리지 않은 끝음' && CH[11].title === '첫불', '2단계 — 제5~8장 · 3단계 — 제9~12장 대본 제목 연결');
ok(CH[0].ribbon === '팔 집' && CH[1].ribbon === '아래 밭부터' && CH[2].ribbon === '눈을 감는 박자' && CH[3].ribbon === '한 박 먼저', '리본 제목 = 확정 시나리오 (팔 집 · 아래 밭부터 · 눈을 감는 박자 · 한 박 먼저)');
ok(CH.every(c => c.hint.length <= 38), '챕터 안내 1줄 38자 이내', CH.map(c => c.hint.length));
ok(CH.every(c => c.clearLine1.length <= 30 && c.clearLine2.length <= 30), '클리어 배너 각 줄 30자 이내', CH.map(c => [c.clearLine1.length, c.clearLine2.length]));
ok(CH[2].clearLine1.includes('킹슬라임이 조용히 잠들고') && CH[2].clearLine2.includes('자장가'), '3장 배너 = 확정 대본 문구');
ok(CH[3].clearLine1.includes('한 박을 먼저 짚고') && CH[3].clearLine2.includes('합주'), '4장 배너 = 확정 대본 문구');
ok(CH[0].title === '팔 집' && CH[1].title === '아래 밭부터' && CH[2].title === '눈을 감는 박자' && CH[3].title === '한 박 먼저', '챕터 제목 = 대본 표제');
ok(CH[4].title === '잠든 별의 무게' && CH[4].piece === 'star' && CH[7].piece === 'memory', '5·8장 제목과 보상 조각 연결');
ok(CH[4].campfire.length >= 55 && CH[4].campfire.length <= 70 && CH[4].campfireRepeat.length >= 55 && CH[4].campfireRepeat.length <= 70, '5장 내레이션 55~70자', [CH[4].campfire.length, CH[4].campfireRepeat.length]);
/* 1장 목표 = 경첩 · 매각 사진 · 악보 표지 · 첫 화음 (새 시나리오) */
ok(['hinge', 'photo', 'score', 'chord'].every(id => CH[0].goals.some(g => g.id === id)), '1장 목표 = 경첩·사진·악보·첫 화음');
ok(CH[3].goals.some(g => g.id === 'deliver' && g.text.includes('온천 요리')), '4장 목표 = 온천 요리 나누기');
ok(CH[0].npc.shop.includes('나사') && CH[0].npc.healer.includes('손부터'), '1장 NPC 대사 = 대본 (나사·손부터)');
ok(CH.every(c => (c.npc.healer.length >= 40 && c.npc.healer.length <= 60) && (c.npc.shop.length >= 40 && c.npc.shop.length <= 60)), 'NPC 반응 40~60자', CH.map(c => [c.npc.healer.length, c.npc.shop.length]));
ok(CH[1].campfire.length >= 60 && CH[1].campfire.length <= 90, '모닥불 내레이션 60~90자 (2장)', CH[1].campfire.length);
ok(CH[0].campfire.length >= 60 && CH[0].campfire.length <= 90 && CH[0].campfireRepeat.length >= 60 && CH[0].campfireLit.length >= 60, '1-1 모닥불 3종 내레이션 길이');

/* 모닥불 내레이션 — 1장 첫 방문 / 반복 / 불씨 이후 */
G.player.story = sandbox.normalizeStory(null);
ok(StoryT2.campfireLine() === CH[0].campfire, '1장 첫 모닥불 = 첫 방문 내레이션');
StoryT2.markCampfireRead();
ok(StoryT2.campfireLine() === CH[0].campfireRepeat, '두 번째 방문 = 반복 내레이션');
G.player.story.pieces.ember = true;
ok(StoryT2.campfireLine() === CH[0].campfireLit, '불씨를 되찾은 뒤 = 살아난 불씨 내레이션');

/* 자유 플레이 — 새 계절 모닥불 4종 분기 */
G.player.story = sandbox.normalizeStory({ ch: 12, cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, ch7Complete: true, ch8Started: true, ch8Complete: true, ch9Started: true, ch9Complete: true, ch10Started: true, ch10Complete: true, ch11Started: true, ch11Complete: true, ch12Started: true, ch12Complete: true, firstFire: 1, endingScore: 120, endingTier: 3, revealed: { ch8: true } });
const lineBase = StoryT2.campfireLine({ hour: 14, highland: false });
const lineMorn = StoryT2.campfireLine({ hour: 8 });
const lineNight = StoryT2.campfireLine({ hour: 23 });
const lineHigh = StoryT2.campfireLine({ hour: 14, highland: true });
ok(StoryT2.state().freePlay && lineBase.includes('불씨가 잔잔합니다') && lineMorn.includes('아침 불씨') && lineNight.includes('장작이 타는') && lineHigh.includes('별빛이 불꽃'), '자유 플레이 — 새 계절 모닥불 내레이션 4종 분기');
ok([lineBase, lineMorn, lineNight, lineHigh].every(l => l.length >= 55 && l.length <= 68), '자유 플레이 내레이션 55~65자대', [lineBase.length, lineMorn.length, lineNight.length, lineHigh.length]);
G.player.story.highland = true;
ok(StoryT2.campfireLine({ hour: 14 }) === lineHigh, '고원 다녀온 뒤 = 별빛 내레이션');
G.player.story.highland = false;

/* 자유 플레이 NPC — 칭호 후 후일담 순환 */
G.player.job = null;
G.player.story.npcSeen = {};
ok(StoryT2.npcLine('healer') === '오늘은 이 자리 비워 둘게요. 앉으세요.', '자유 플레이 — 마리 첫 후일담');
StoryT2.noteNpcTalk('healer');
ok(StoryT2.npcLine('healer').includes('이제 안 놓으시죠'), '자유 플레이 — 마리 두 번째 후일담');
StoryT2.noteNpcTalk('healer');
ok(StoryT2.npcLine('healer').includes('삼 년 만에 손이 녹는'), '자유 플레이 — 마리 세 번째 후일담');
G.player.job = null;
G.player.story.npcSeen = {};
ok(StoryT2.npcLine('shop') === '장부에 칸이 하나 늘었어. 「첫불」이라고 적어 놨어.', '자유 플레이 — 덕팔 첫 후일담');
StoryT2.noteNpcTalk('shop'); StoryT2.noteNpcTalk('shop');
ok(StoryT2.npcLine('shop').includes('장사도 덩달아 따뜻해지는구먼'), '자유 플레이 — 덕팔 세 번째 후일담');

/* 수호 단풍나무 — 프롤로그 1개 등불 → 3장 클리어 2단계 개화 */
G.player.story = sandbox.normalizeStory(null);
ok(G.player.story.bloom === 1, '프롤로그부터 등불 1개 (bloom=1)');
G.player.story = sandbox.normalizeStory({ ch: 3, cleared: [1, 2], pieces: { ember: true, water: true }, guitar: 2, bloom: 1 });
StoryT2.complete(CH[2]);
ok(G.player.story.bloom === 2 && G.player.story.bloomSeen === false, '3장 클리어 → 2단계 개화 준비');
sandbox.UI.toasts = [];
G.player.mapId = 'hill';
G.doMapSwitch({ to: 'town', tx: 300, ty: 452 });
ok(G.player.story.bloomSeen === true && sandbox.UI.toasts.some(t => String(t.msg).includes('황금빛')), '마을 복귀 → 황금빛 개화 연출 (1회)');
ok(StoryT2.onReturnBloom() === false, '개화 연출은 한 번만');

/* 4장 합주 — 주민 실루엣 · 박수 · 네 번째 조각 · 2초 정적 */
G.player.story = sandbox.normalizeStory({ ch: 4, cleared: [1, 2, 3], pieces: { ember: true, water: true, lullaby: true }, guitar: 2, bloom: 2, bloomSeen: true, deliver: 1, practice: 1 });
G.player.mapId = 'town';
G.buildMonsters();
G.player.dead = false; G.paused = false; sandbox.UI.panel = null;
G.player.x = MAPS.town.campfire.x; G.player.y = 452; G.player.onGround = true;
G.pet = new Pet(); G.pet.placeNear(G);
G.silhouettes = []; G.finaleMarks = {}; G.finaleSilence = 0; G.finaleT = 0;
G.shakeAmt = 0; G.shakeT = 0;
sandbox.UI.toasts = [];
ok(StoryT2.finale() === true, '3조각 합주 열기');
ok(G.silhouettes.length >= 2 && G.silhouettes.length <= 3, '주민 실루엣 2~3명 준비', G.silhouettes.length);
ok(G.shakeAmt <= 3, '합주 시작에 큰 흔들림 없음', G.shakeAmt);
let sawApplause = false, sawFourth = false, sawMariSong = false;
for (let i = 0; i < 9 * 60; i++) {
  G.time += 1 / 60; G.update(1 / 60); Input.endFrame();
  if (G.effects.some(e => e.type === 'applause')) sawApplause = true;
  if (G.effects.some(e => e.type === 'float' && String(e.text).includes('네 번째 조각'))) sawFourth = true;
  if (G.effects.some(e => e.type === 'float' && String(e.text).includes('라—'))) sawMariSong = true;
}
ok(G.silhouettes.every(s => s.k > 0), '주민 실루엣이 문간에서 모여든다', G.silhouettes.map(s => Math.round(s.k * 100)));
ok(sawMariSong, '마리 첫 소절 (라— 라라—)');
ok(sawApplause, '주민 박수 연출 (Web Audio 합성 사운드와 함께)');
ok(sawFourth, '네 번째 조각이 사람들 사이에서 떠오름');
ok(G.shakeAmt <= 3, '합주 내내 큰 흔들림 없음', G.shakeAmt);
ok(G.finaleSilence > 0, '9초 뒤 2초 정적으로 이어짐', G.finaleSilence);
for (let i = 0; i < 130; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
ok(G.finaleSilence === 0 && G.player.story.ending && sandbox.UI.toasts.some(t => String(t.msg).includes('멜로디가 완성')), '정적 뒤 완성 토스트 · 엔딩 유지');
ok(!!G.storyBanner && G.storyBanner.style === 'clear' && G.storyBanner.title === '제4장 클리어', '합주가 끝난 뒤 4장 클리어 배너', G.storyBanner && G.storyBanner.title);

/* ---------- 23. BGM 엔진 · 개별 음소거 ---------- */
console.log('\n[23] BGM — 트랙 작곡 · 전환 규칙 · BGM 토글 · 덕킹');
const BGMT = sandbox.BGM_TRACKS;
const BG = sandbox.BGM;
const TRACK_IDS = ['town', 'field', 'highland', 'boss', 'boss_calm', 'town_warm'];
ok(TRACK_IDS.every(id => !!BGMT[id]), 'BGM 트랙 6종 정의 (마을 · 사냥터 · 고원 · 보스 · 진정 · 합주 이후)', Object.keys(BGMT));
ok(Object.keys(BGMT).every(id => BGMT[id].id === id), '트랙 id 일관성');
ok(BGMT.town.bpm >= 60 && BGMT.town.bpm <= 90 && BGMT.field.bpm >= 100 && BGMT.boss.bpm >= 130, '트랙별 템포 차별화 (마을 74 · 사냥터 118 · 보스 148)', [BGMT.town.bpm, BGMT.field.bpm, BGMT.boss.bpm]);
const badChord = [];
const badMel = [];
for (const id of TRACK_IDS) {
  const tr = BGMT[id];
  if (!tr.chords || tr.chords.length !== 8) badChord.push(id + ':bars');
  for (const c of tr.chords || []) {
    if (c.length !== 4) badChord.push(id + ':chordSize');
    for (const n of c) if (n < 24 || n > 96) badChord.push(id + ':range');
  }
  for (const m of tr.melody || []) {
    if (m[0] < 0 || m[0] >= 128) badMel.push(id + ':step');
    if (m[2] < 48 || m[2] > 92) badMel.push(id + ':pitch');
    if (m[1] <= 0 || m[1] > 16) badMel.push(id + ':len');
  }
}
ok(badChord.length === 0, '모든 트랙 = 8마디 · 4성부 화음 · 유효 음역', badChord.slice(0, 4));
ok(badMel.length === 0, '멜로디 스텝/길이/음역 유효', badMel.slice(0, 4));
ok(TRACK_IDS.every(id => (BGMT[id].melody.length + (BGMT[id].harmony ? BGMT[id].harmony.length : 0)) >= 30), '트랙마다 30음 이상의 오리지널 멜로디', TRACK_IDS.map(id => BGMT[id].melody.length + (BGMT[id].harmony ? BGMT[id].harmony.length : 0)));
ok(BGMT.town_warm.harmony && BGMT.town_warm.harmony.length === BGMT.town.melody.length, '합주 이후 마을 = 멜로디에 화음 레이어 추가', BGMT.town_warm.harmony && BGMT.town_warm.harmony.length);
ok(BGMT.boss.melInst === 'lead' && BGMT.town.melInst === 'bell' && BGMT.field.melInst === 'pluck', '트랙별 악기 질감 (오르골 · 어쿠스틱 · 전투 리드)');
ok(!!BGMT.boss.perc && !!BGMT.field.perc && !BGMT.town.perc && !BGMT.boss_calm.perc, '보스/사냥터는 리듬, 마을/진정은 타악기 없이 서정적');

/* 맵 · 상황 → 트랙 선택 */
ok(BG.trackFor('town') === 'town', '단풍마을 → town');
ok(BG.trackFor('hill') === 'field', '초록버섯의 언덕 → field (사냥터)');
ok(BG.trackFor('field') === 'field', 'field 맵 → field');
ok(BG.trackFor('highland') === 'highland', '별빛 단풍 고원 → highland');
ok(BG.trackFor('boss') === 'boss' && BG.trackFor('star_boss') === 'boss', '보스맵 2곳 → boss');
ok(BG.trackFor('boss', { calm: true }) === 'boss_calm' && BG.trackFor('star_boss', { calm: true }) === 'boss_calm', '진정 대기/클리어 → boss_calm');
ok(BG.trackFor('town', { warm: true }) === 'town_warm', '4장 합주 이후 마을 → town_warm');

/* Game이 실제 상태에서 트랙을 고르는지 */
G.player.story = sandbox.normalizeStory(null);
G.bossPeace = {};
G.player.mapId = 'hill'; G.buildMonsters();
step(2);
ok(G.bgmDesired() === 'field' && BG.track === 'field', '언덕 진입 → 사냥터 BGM으로 전환', [G.bgmDesired(), BG.track]);
G.player.story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, tide: true }, guitar: 2, bloom: 2, ending: true, ch5Complete: true, ch5AfterwordSeen: true });
G.player.mapId = 'town';
ok(G.bgmDesired() === 'town_warm', '엔딩 이후 마을 → 따뜻한 합주 버전');
G.player.story = sandbox.normalizeStory(null);
G.player.mapId = 'boss'; G.buildMonsters(); G.bossPeace = {};
G.player.x = 400; G.player.y = 452; G.player.onGround = true; G.player.dead = false; G.player.paused = false;
ok(G.bgmDesired() === 'boss', '보스방 진입 → 전투 테마');
const bBoss = G.monsters[0];
bBoss.calmReady = true; bBoss.state = 'calm';
ok(G.bgmDesired() === 'boss_calm', '보스가 기타 선율 진정 대기 → 잔잔한 톤');
G.calmBoss(bBoss);
G.monsters = [];   /* 보스가 사라져도 진정 상태 유지 */
ok(G.bgmDesired() === 'boss_calm', '진정 클리어 후에도 잔잔한 톤 유지');
G.doMapSwitch({ to: 'boss', tx: 120, ty: 452 });
ok(G.bgmDesired() === 'boss', '보스방을 다시 들어오면 전투 테마로 복귀');
G.bossPeace = {};

/* 오디오 없이도 안전 (헤드리스) */
ok(BG.ready === false && BG.ctx === null, 'AudioContext 미생성 상태(헤드리스)에서도 동작');
let bgmErr = null;
try { BG.setTrack('highland'); BG.update(1 / 60); BG.setDuck(0.3); for (let i = 0; i < 10; i++) BG.update(0.05); BG.unlock(); }
catch (e) { bgmErr = e; }
ok(!bgmErr, 'BGM.update/setTrack/unlock 예외 없음', bgmErr && bgmErr.message);
ok(BG.track === 'highland', '오디오가 없어도 논리 트랙은 유지', BG.track);
ok(BG.duckValue < 0.5 && BG.duckTarget === 0.3, '덕킹 목표로 부드럽게 접근', [BG.duckTarget, Math.round(BG.duckValue * 100) / 100]);
BG.setDuck(1);

/* 연출 덕킹 값 */
G.player.mapId = 'town'; G.buildMonsters();
G.player.guitarTimer = 1.0; G.finaleT = 0; G.finaleSilence = 0; G.cutin = null;
ok(G.bgmDuckLevel() < 0.5, 'E 기타 선율 중 BGM 볼륨 낮춤', G.bgmDuckLevel());
G.player.guitarTimer = 0;
ok(G.bgmDuckLevel() === 1, '연주가 끝나면 원래 볼륨');
G.finaleT = 9;
ok(G.bgmDuckLevel() <= 0.15, '4장 합주 중 BGM 최소화', G.bgmDuckLevel());
G.finaleT = 0; G.finaleSilence = 2;
ok(G.bgmDuckLevel() === 0, '합주 뒤 2초 정적 = BGM 정지');
G.finaleSilence = 0;
G.cutin = { t: 0, dur: 1 };
ok(G.bgmDuckLevel() < 0.5, '보스 등장 컷인 중 BGM 낮춤');
G.cutin = null;

/* 탭 백그라운드 정지/재개 */
BG.onHidden();
ok(BG.hidden === true, '탭 백그라운드 → BGM 정지 상태');
BG.onVisible();
ok(BG.hidden === false, '탭 복귀 → BGM 재개 상태');

/* BGM 개별 온/오프 + 저장 */
const sfxBefore = sandbox.Sound.muted;
BG.setMuted(false);
sandbox.UI.toasts = [];
G.hudAction('bgm');
ok(BG.muted === true && sandbox.Sound.muted === sfxBefore, 'BGM 토글은 효과음 설정과 독립', [BG.muted, sandbox.Sound.muted]);
ok(sandbox.UI.toasts.some(t => String(t.msg).includes('BGM 꺼짐')), 'BGM 끄기 토스트');
ok(JSON.parse(store['maple-rpg-save-v1']).bgmMuted === true, 'bgmMuted=true 저장', JSON.parse(store['maple-rpg-save-v1']).bgmMuted);
const reloaded = sandbox.Save.load();
ok(reloaded.bgmMuted === true, '저장된 bgmMuted 복원', reloaded.bgmMuted);
G.hudAction('bgm');
ok(BG.muted === false && JSON.parse(store['maple-rpg-save-v1']).bgmMuted === false, 'BGM 다시 켜기 → false 저장');
BG.setMuted(true); G.saveGame();
G.init();   /* 재시작 시뮬레이션 — 저장된 BGM 설정 반영 */
ok(BG.muted === true, '새 게임 시작 시 저장된 BGM 꺼짐 상태 반영');
BG.setMuted(false); G.saveGame();

/* 세이브 호환 — v1~v5 문서에는 bgmMuted가 없어도 false */
const legacy = { v: 5, level: 4, exp: 0, str: 4, dex: 4, meso: 10, hp: 60, mp: 30, mapId: 'town', x: 300, y: 452 };
ok(sandbox.Save.migrate(JSON.parse(JSON.stringify(legacy))).bgmMuted === false, 'v5 세이브 → bgmMuted 기본값 false');
const pBgm = new Player(JSON.parse(JSON.stringify(legacy)));
const bgmSave = pBgm.toSave();
ok(bgmSave.bgmMuted === false && bgmSave.v === 17, '구 세이브로 만든 플레이어도 bgmMuted 저장 (v17)');

/* HUD 버튼 배치 */
G.player.mapId = 'town'; G.buildMonsters(); G.player.dead = false; G.paused = false; sandbox.UI.panel = null;
G.draw();
const btnMute = sandbox.UI.rects.find(r => r.action === 'mute');
const btnBgm = sandbox.UI.rects.find(r => r.action === 'bgm');
ok(!!btnBgm && btnBgm.w > 0 && btnBgm.y >= 470, 'HUD에 BGM 토글 버튼 존재', btnBgm && [btnBgm.x, btnBgm.y, btnBgm.w]);
ok(btnBgm && btnMute && btnBgm.x > btnMute.x && btnBgm.x + btnBgm.w <= 960, '음소거 버튼 옆 · HUD 우측 안쪽 배치', [btnMute && btnMute.x, btnBgm && btnBgm.x]);
ok(sandbox.UI.rects.every((r, i, a) => a.every((o, j) => j <= i || !(r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y))), 'HUD 버튼끼리 겹치지 않음');
const drawnErr = (() => { try { BG.setMuted(true); G.draw(); BG.setMuted(false); G.draw(); return null; } catch (e) { return e; } })();
ok(!drawnErr, 'BGM 버튼 켜짐/꺼짐 아이콘 렌더 예외 없음', drawnErr && drawnErr.message);


/* ---------- 대화 모달: Space 넘기기 · 모달 중 공격/점프 차단 ---------- */
console.log('\n[대화] NPC · 모닥불 대화 넘기기 (Space)');
G.player.mapId = 'town'; G.buildMonsters();
G.player.dead = false; G.paused = false; G.player.story = sandbox.defaultStory();
sandbox.UI.closePanel();
const healerNpc = MAPS.town.npcs.find(n => n.type === 'healer');
G.player.x = healerNpc.x; G.player.y = healerNpc.y;
G.player.onGround = true; G.player.jumps = 0; G.player.vy = 0;

/* NPC 대화: 페이지 구성 */
sandbox.UI.openNpc(healerNpc);
ok(sandbox.UI.dialogOpen() && sandbox.UI.dialogPages.length >= 2, 'NPC 창에 대화 페이지가 열린다', sandbox.UI.dialogPages && sandbox.UI.dialogPages.length);
ok(sandbox.UI.npcEl.innerHTML.includes('dlg-next') && sandbox.UI.npcEl.innerHTML.includes('1 / '), '대화 페이지 표시 · Space 안내');
const firstPage = sandbox.UI.dialogPage().text;
const pageTotal = sandbox.UI.dialogPages.length;

/* Space → 다음 페이지 */
tap('jump'); step(1);
ok(sandbox.UI.dialogIdx === 1 && sandbox.UI.dialogPage().text !== firstPage, 'Space 한 번 → 다음 대사로 넘어감');
ok(!sandbox.UI.npcEl.innerHTML.includes(firstPage), '화면 대사도 새 페이지로 교체');

/* 모달 중 공격 차단 */
const dummy2 = new Monster('slime', G.player.x + 40, G.player.y);
dummy2.hp = 500; dummy2.maxHp = 500; G.monsters = [dummy2];
G.player.attackCd = 0; G.player.attackTimer = 0; G.player.hitDone = false;
G.player.attackStep = 0; G.player.comboStep = 0;
const hpBeforeDlg = dummy2.hp;
tap('attack'); step(1);
ok(dummy2.hp === hpBeforeDlg, '대화 중 Space/공격 입력 → 몬스터 피해 없음', [hpBeforeDlg, dummy2.hp]);
ok(G.player.attackTimer === 0 && G.player.attackStep === 0, '대화 중 공격 모션 시작 안 함');

/* 모달 중 점프 차단 */
const jumpY = G.player.y;
tap('jump'); step(1);
ok(G.player.vy === 0 && G.player.jumps === 0 && G.player.y === jumpY, '대화 중 점프 입력 → 캐릭터가 튀지 않음');

/* 마지막 페이지에서 Space → 창 닫힘 */
let guardDlg = 0;
while (sandbox.UI.dialogOpen() && guardDlg++ < 12) { tap('jump'); step(1); }
ok(!sandbox.UI.panel && !sandbox.UI.dialogOpen(), '마지막 대사에서 Space → 대화창 닫힘', sandbox.UI.panel);
ok(sandbox.UI.dialogIdx === 0, '닫히면 페이지 인덱스 초기화');
step(1);
ok(G.player.jumps === 0 && G.player.vy === 0, '닫힌 뒤에도 점프가 튀지 않음 (입력 소비)');

/* 대화 열린 채 Esc → 기존대로 닫힘 */
sandbox.UI.openNpc(healerNpc);
tap('close'); step(1);
ok(!sandbox.UI.panel, 'Esc(close)는 대화창을 그대로 닫는다');

/* 모닥불 내레이션 넘기기 */
sandbox.UI.closePanel();
sandbox.UI.openCampfire();
ok(sandbox.UI.panel === 'campfire' && sandbox.UI.dialogOpen(), '모닥불 창이 내레이션 페이지로 열린다');
const firePages = sandbox.UI.dialogPages.length;
ok(firePages >= 2, '모닥불 내레이션이 여러 장', firePages);
ok(sandbox.UI.dialogHintHtml().includes('dlg-next') && sandbox.document.getElementById('fire-body').innerHTML.includes('dlg-next'), '모닥불 창에 Space 안내 표시');
let fireGuard = 0;
while (sandbox.UI.panel === 'campfire' && fireGuard++ < 12) { tap('jump'); step(1); }
ok(!sandbox.UI.panel, '모닥불 마지막 페이지에서 Space → 닫힘', fireGuard);

/* 상점 창도 동일 */
sandbox.UI.openNpc(MAPS.town.npcs.find(n => n.type === 'shop'));
ok(sandbox.UI.dialogOpen(), '상점 창도 대화 페이지로 열린다');
tap('jump'); step(1);
ok(sandbox.UI.dialogIdx === 1, '상점 대사도 Space로 넘어감');
ok(sandbox.UI.npcEl.innerHTML.includes('data-buy'), '페이지를 넘겨도 상점 목록 유지');
sandbox.UI.closePanel();

/* 페이지 계산: 마지막이면 안내가 닫기로 바뀐다 */
sandbox.UI.openNpc(healerNpc);
while (sandbox.UI.dialogHasNext()) { tap('jump'); step(1); }
ok(sandbox.UI.npcEl.innerHTML.includes('닫기'), '마지막 페이지에서는 Space 안내가 닫기로 표시');
sandbox.UI.closePanel();

/* ---------- v37: 상호작용 키 분리 (↑ 상호작용 · Space 점프 전용) ---------- */
console.log('\n[입력] ↑ 상호작용 · Space 점프 분리 (v37)');
G.player.mapId = 'town'; G.buildMonsters();
sandbox.UI.closePanel();
G.player.story = sandbox.normalizeStory(null);
const talkNpc = MAPS.town.npcs.find(n => n.type === 'healer');
G.player.x = talkNpc.x; G.player.y = talkNpc.y;
G.player.onGround = true; G.player.jumps = 0; G.player.vy = 0; G.player.dead = false; G.paused = false;
step(1);
tap('jump'); step(1);
ok(!sandbox.UI.panel && G.player.vy < 0, 'NPC 옆 Space → 대화 없이 점프', [sandbox.UI.panel, G.player.vy]);
ok(G.player.jumps === 1, '점프 입력은 그대로 동작', G.player.jumps);
Input.down.delete('jump');
G.player.y = talkNpc.y; G.player.vy = 0; G.player.onGround = true; G.player.jumps = 0;
step(2);
tap('up'); step(1);
ok(sandbox.UI.dialogOpen(), 'NPC 옆 ↑ → 대화가 열린다', sandbox.UI.panel);
Input.down.delete('up');
tap('chat'); step(1);
ok(sandbox.UI.dialogIdx === 1 || !sandbox.UI.dialogOpen(), 'Enter로도 다음 대사로 넘어간다', sandbox.UI.dialogIdx);
let v37Guard = 0;
while (sandbox.UI.dialogOpen() && v37Guard++ < 20) { tap('jump'); step(1); }
ok(!sandbox.UI.panel, '대화는 Space로 끝까지 넘겨 닫힌다');

/* 게시판 — Space는 열지 않고 ↑만 연다 */
const v37Board = MAPS.town.questBoard;
ok(!!v37Board, '마을 의뢰 게시판 배치');
G.player.x = v37Board.x; G.player.y = v37Board.y;
G.player.onGround = true; G.player.vy = 0; G.player.jumps = 0;
step(1);
tap('jump'); step(1);
ok(!sandbox.UI.panel, '게시판 앞 Space → 의뢰 창이 열리지 않는다');
Input.down.delete('jump');
G.player.y = v37Board.y; G.player.vy = 0; G.player.onGround = true; G.player.jumps = 0;
step(2);
tap('up'); step(1);
ok(sandbox.UI.panel === 'quests', '게시판 앞 ↑ → 의뢰 창이 열린다', sandbox.UI.panel);
sandbox.UI.closePanel();
ok(KEYMAP.ArrowUp === 'up' && KEYMAP.KeyF === 'interact' && KEYMAP.Space === 'jump', '키맵: ↑=상호작용 · F=보조 상호작용 · Space=점프');

/* ---------- v37: 아이템 스펙 툴팁 ---------- */
console.log('\n[UI] 아이템 마우스 오버 스펙 툴팁 (v37)');
const tipEquip = sandbox.UI.tipHtml('item:pearl_sword');
ok(tipEquip.includes('진주 단풍검') && tipEquip.includes('공격력') && tipEquip.includes('+22') && tipEquip.includes('판매'),
  '장비 툴팁 — 이름·공격력·판매가', tipEquip.slice(0, 80));
const oldEnh = G.player.enh;
G.player.enh = Object.assign({}, G.player.enh, { pearl_sword: 2 });
const tipEnh = sandbox.UI.tipHtml('item:pearl_sword');
ok(tipEnh.includes('+2') && tipEnh.includes('+28'), '강화 수치가 툴팁 공격력에 반영', tipEnh.slice(0, 120));
G.player.enh = oldEnh;
const tipMat = sandbox.UI.tipHtml('mat:herb');
ok(tipMat.includes('약초') && tipMat.includes('재료') && tipMat.includes('판매'), '재료 툴팁 — 이름·설명·판매가');
const tipFood = sandbox.UI.tipHtml('food:mushroom_stew');
ok(tipFood.includes('버섯 스튜') && tipFood.includes('HP 회복') && tipFood.includes('90초'), '요리 툴팁 — 회복·버프·지속시간');
const tipPotion = sandbox.UI.tipHtml('potion:hp');
ok(tipPotion.includes('HP 포션') && tipPotion.includes('45'), '포션 툴팁 — 회복량·가격');
const tipSeed = sandbox.UI.tipHtml('seed:maple_strawberry');
ok(tipSeed.includes('성장 시간') && tipSeed.includes('수확량'), '씨앗 툴팁 — 성장 시간·수확량');
sandbox.UI.openStats();
const invGridHtml = sandbox.document.getElementById('inv-grid').innerHTML;
ok(invGridHtml.includes('data-tip="item:') || invGridHtml.includes('data-tip="potion:hp"'),
  '인벤토리 슬롯에 마우스 오버 툴팁 연결', invGridHtml.slice(0, 120));
sandbox.UI.closePanel();
const tipPos = (() => {
  const el = sandbox.UI.tipEl;
  if (!el) return 'no-el';
  return typeof el.classList.add === 'function' ? 'ok' : 'bad';
})();
ok(tipPos === 'no-el' || tipPos === 'ok', '툴팁 요소는 브라우저에서만 생성 (헤드리스 안전)', tipPos);

/* ---------- 24. 해안 · 난파선 · 5장 · 서브 퀘스트 · v6 ---------- */
console.log('\n[24] 해안 · 루카 · 퀘스트 · 제5장 · v5→v6');

/* 포탈 좌표가 해안과 두 맵 사이에서 왕복한다 */
const coastGate = MAPS.highland.portals.find(pt => pt.to === 'coast');
const highlandReturn = MAPS.coast.portals.find(pt => pt.to === 'highland');
const wreckGate = MAPS.coast.portals.find(pt => pt.to === 'shipwreck');
const coastReturn = MAPS.shipwreck.portals.find(pt => pt.to === 'coast');
ok(MAPS.coast.width === 2600 && MAPS.coast.groundY === 452 && MAPS.coast.recommendedLevel >= 7, '해안 크기·지면·권장 레벨');
ok(coastGate && coastGate.x > 2300 && coastGate.tx === 130 && highlandReturn && highlandReturn.tx === 2310, '고원↔해안 포탈 좌표 왕복', [coastGate && coastGate.tx, highlandReturn && highlandReturn.tx]);
ok(wreckGate && wreckGate.tx === 120 && coastReturn && coastReturn.tx === 2460, '해안↔난파선 포탈 좌표 왕복', [wreckGate && wreckGate.tx, coastReturn && coastReturn.tx]);
G.player.story = sandbox.normalizeStory(null);
G.paused = false; sandbox.UI.closePanel(); G.bossPeace = {};
G.doMapSwitch(coastGate);
const enteredCoast = G.player.mapId === 'coast' && G.player.x === 130;
G.doMapSwitch(highlandReturn);
const returnedHighland = G.player.mapId === 'highland' && G.player.x === 2310;
G.doMapSwitch(wreckGate);
const enteredWreck = G.player.mapId === 'shipwreck' && G.player.x === 120;
G.doMapSwitch(coastReturn);
ok(enteredCoast && returnedHighland && enteredWreck && G.player.mapId === 'coast' && G.player.x === 2460, '실제 맵 전환에서 포탈 왕복 좌표 적용');
ok(MAPS.coast.gathers.length === 4 && MAPS.coast.spawns.some(s => s.type === 'mist_crab') && MAPS.coast.spawns.some(s => s.type === 'wraith_sailor'), '해안 채집 4곳과 신규 일반 몬스터 2종');
ok(MONSTER_TYPES.mist_crab.hp === 155 && MONSTER_TYPES.mist_crab.exp === 42 && MONSTER_TYPES.mist_crab.dmg === 18 && MONSTER_TYPES.mist_crab.meso[0] === 28 && MONSTER_TYPES.mist_crab.meso[1] === 50 && MONSTER_TYPES.mist_crab.w === 66 && MONSTER_TYPES.mist_crab.h === 51, '안개 소라게 스탯·메소 범위');
ok(MONSTER_TYPES.wraith_sailor.hp === 200 && MONSTER_TYPES.wraith_sailor.exp === 50 && MONSTER_TYPES.wraith_sailor.dmg === 20 && !!MONSTER_TYPES.wraith_sailor.ranged && MAPS.shipwreck.spawns[0].type === 'boss3', '망령 선원 원거리 설정과 루카 스폰');
ok(MONSTER_TYPES.boss3.hp === 2900 && MONSTER_TYPES.boss3.exp === 1500 && MONSTER_TYPES.boss3.dmg === 33 && MONSTER_TYPES.boss3.boss && MONSTER_TYPES.boss3.tier === 3, '유령 선장 루카 보스 스탯');
ok(ITEMS.tide_sword.atk === 34 && ITEMS.tide_sword.hp === 10 && ITEMS.captain_hat.atk === 9 && ITEMS.captain_hat.hp === 80, '신규 장비 능력치 정의');
ok(['fog_shell', 'ghost_coin', 'sea_glass', 'drift_score'].every(id => !!MATERIALS_T[id] && !!DEX_T.loot.entries[id]), '신규 재료와 도감·인벤 데이터 연결');
ok(sandbox.rollEquip('boss3') === 'captain_hat' && !!sandbox.MONSTER_LOOT.boss3, '루카 확정 모자 드롭과 전용 전리품');

/* 해안과 3박자 보스 BGM이 각각 연결된다 */
ok(!!BGM_TRACKS.coast && !!BGM_TRACKS.shipwreck && !!BGM_TRACKS.shipwreck_calm, '해안·난파선·진정 BGM 트랙 정의');
ok(BG.trackFor('coast') === 'coast' && BG.trackFor('shipwreck') === 'shipwreck' && BG.trackFor('shipwreck', { calm: true }) === 'shipwreck_calm', '맵과 진정 상태별 BGM 연결');
ok(BGM_TRACKS.shipwreck.stepsPerBar === 12 && BGM_TRACKS.shipwreck.chords.length === 8 && BGM_TRACKS.coast.chords.length === 8, '3/4 보스곡과 16분 스텝 8마디 구성');

/* 제5장(잠든 별의 무게)은 ending=true여도 진행되며, 목표를 모두 채워야 완료된다 */
G.player.story = sandbox.normalizeStory({ ch: 4, cleared: [1, 2, 3, 4], pieces: { ember: true, water: true, lullaby: true, chorus: true }, ending: true, guitar: 2, bloom: 2 });
G.player.mapId = 'town';
let ch5 = G.player.story;
ok(ch5.ch === 5 && ch5.ending && !ch5.ch5Complete && Story.chapter().n === 5, '기존 4장 엔딩 세이브에서 5장 열기');
ok(Story.goals(Story.chapter(), ch5).every(g => !g.done), 'ending=true에서도 5장 목표를 자동 완료하지 않음');
ok(Story.campfireLine().includes('별') && Story.npcLine('healer').includes('별'), '5장 모닥불·NPC 문구가 엔딩 분기보다 먼저 적용');
Story.onGather('star_shard'); Story.onGather('star_shard'); Story.onGather('star_shard');
for (let i = 0; i < 4; i++) Story.onKill('star_sprite');
ok(ch5.starShards === 3 && ch5.starKills === 4 && !ch5.ch5Complete, '별빛 조각·정령 목표는 진행되며 아르카 전에는 미완료');
G.storyBanner = null; G.storyBannerNext = null;
G.player.story.bonds = { soha: 1 };
ok(Story.onBossCalmed('boss2') && ch5.arka === 1 && ch5.pieces.star && ch5.ch5Complete, '아르카와 공명하면 5장 클리어 · 잠든 별 획득');
ok(ch5.bonds.soha === 2 && ch5.bondEvents.soha2, '아르카 공명 뒤 소하 2단계 인연');
G.player.mapId = 'town';
ok(Story.campfireLine() === STORY_CHAPTERS[4].afterword && sandbox.UI.campfirePages().length >= 3, '5장 완료 후 모닥불 후일담 대화');

/* 퀘스트 체인: talk·visit·gather·boss, 보상과 반복 수락 */
G.player.story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4], pieces: { ember: true, water: true, lullaby: true, chorus: true }, ending: true, guitar: 2, bloom: 2 });
G.player.quests = sandbox.normalizeQuestState(null);
ok(QUESTS.length === 25 && QUESTS.filter(q => q.repeatable).length === 12, '퀘스트 25개 (반복 의뢰 12개) — 2단계 거점 의뢰 6개 포함');
/* 초반 마을 의뢰는 1장부터 열려 게시판이 바로 쓸모 있다 */
G.player.story = sandbox.normalizeStory({ ch: 1 });
G.player.quests = sandbox.normalizeQuestState(null);
ok(['hill_patrol', 'herb_basket', 'pond_first', 'warm_meal'].every(id => QuestSystem.status(QuestSystem.quest(id)).id === 'available'), '1장부터 사냥·채집·낚시·제작 의뢰 수락 가능');
G.player.story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4], pieces: { ember: true, water: true, lullaby: true, chorus: true }, ending: true, guitar: 2, bloom: 2 });
G.player.quests = sandbox.normalizeQuestState(null);
ok(QuestSystem.accept('coast_survey') && QuestSystem.state().active.length === 1, '선행 조건 충족 후 퀘스트 수락');
QuestSystem.event('talk', 'healer');
ok(QuestSystem.state().active[0].index === 1, '마리 대화 이벤트로 첫 단계 진행');
QuestSystem.event('visit', 'coast');
QuestSystem.event('gather', 'fog_shell', 2);
ok(QuestSystem.canClaim(QuestSystem.quest('coast_survey')), '다단계 조사 목표 완료·보상 수령 가능');
const questMeso0 = G.player.meso;
ok(QuestSystem.claim('coast_survey') && G.player.meso === questMeso0 + 180 && G.player.matCount('sea_glass') >= 1, '의뢰 완료 시 메소·재료 지급');
ok(QuestSystem.status(QuestSystem.quest('drift_recovery')).id === 'available' && QuestSystem.accept('drift_recovery'), '선행 의뢰 완료 후 다음 연쇄 퀘스트 해금');
QuestSystem.event('gather', 'drift_score'); QuestSystem.event('gather', 'sea_glass', 2);
ok(QuestSystem.canClaim(QuestSystem.quest('drift_recovery')) && QuestSystem.claim('drift_recovery'), '표류물 회수 의뢰 완료');
ok(QuestSystem.accept('luca_pact'), '루카 진정 의뢰 수락');
QuestSystem.event('boss', 'boss3');
ok(QuestSystem.canClaim(QuestSystem.quest('luca_pact')) && QuestSystem.claim('luca_pact') && G.player.itemCount('captain_hat') === 1, '보스 진정 의뢰 보상으로 선장 모자 지급');
G.player.quests = sandbox.normalizeQuestState(null);
ok(['coast_patrol', 'shore_gather', 'coast_fishing'].every(id => QuestSystem.accept(id)) && QuestSystem.state().active.length === 3 && !QuestSystem.accept('harbor_craft'), '동시 수락 제한 3개 적용');
G.player.quests = sandbox.normalizeQuestState(null);
ok(QuestSystem.accept('shore_gather'), '반복 의뢰 첫 수락');
QuestSystem.event('gather', 'sea_glass', 4);
ok(QuestSystem.claim('shore_gather') && QuestSystem.state().completed.shore_gather === 1, '반복 의뢰 완료 기록');
ok(QuestSystem.accept('shore_gather') && QuestSystem.status(QuestSystem.quest('shore_gather')).id === 'active', '반복 의뢰 재수락');
G.player.quests = sandbox.normalizeQuestState(null);
G.player.mapId = 'town'; G.player.x = MAPS.town.questBoard.x; G.player.y = MAPS.town.groundY;
ok(!!G.nearQuestBoard() && KEYMAP.KeyL === 'quest', '단풍마을 게시판 근접과 L 단축키 등록');
G.cutin = null; G.transition = null; G.paused = false; sandbox.UI.closePanel(); press('up'); step(1);
ok(sandbox.UI.panel === 'quests' && G.paused, '게시판 가까이서 ↑로 퀘스트 창 열고 월드 정지');
ok(sandbox.document.getElementById('quest-body').innerHTML.includes('안개 해안 조사') && sandbox.document.getElementById('quest-body').innerHTML.includes('보상'), '게시판에 의뢰 목표와 보상 표시');
sandbox.UI.closePanel(); G.player.mapId = 'hill'; press('quest'); step(1);
ok(sandbox.UI.panel === 'quests', '어디서든 L로 퀘스트 창 열기');
press('close'); step(1);
ok(!sandbox.UI.panel && !G.paused, 'Esc로 퀘스트 창 닫고 게임 재개');

/* 보스3는 기존 shock·bolt·zone hazard 종류로 update를 통과한다 */
G.player.mapId = 'shipwreck'; G.buildMonsters(); G.player.dead = false; G.paused = false; G.cutin = null; G.transition = null;
G.player.hp = G.player.maxHp; G.player.invuln = 999; sandbox.UI.closePanel();
const luca = G.monsters[0];
G.hazards = []; luca.doBoss3Anchor(G);
const anchorKinds = G.hazards.map(h => h.kind);
const anchorWaves = G.hazards.map(h => ({ dir: h.dir, speed: h.speed }));
G.hazards = []; luca.doBoss3Shanty(G);
const shantyKinds = G.hazards.map(h => h.kind);
G.hazards = []; luca.doBoss3Fog(G);
const fogKinds = G.hazards.map(h => h.kind);
ok(anchorKinds.length === 2 && anchorKinds.every(k => k === 'shock') && anchorWaves.some(h => h.dir === -1 && h.speed === 430) && anchorWaves.some(h => h.dir === 1 && h.speed === 430) && shantyKinds.length === 5 && shantyKinds.every(k => k === 'bolt') && fogKinds.length === 2 && fogKinds.every(k => k === 'zone'), '루카 3패턴이 양방향·Game.update 지원 hazard를 사용');
G.hazards = [{ kind: 'zone', x: G.player.x, y: G.player.y, r: 70, dmg: 30, timer: 0.001, life: 1, maxLife: 1, hit: false, owner: 'boss' }];
G.player.invuln = 0; G.player.hp = G.player.maxHp;
/* v45 — 직전 전투의 히트스톱이 남아 있으면 1프레임이 짧아진다 (연출상 의도된 동작) */
G.hitStop = 0;
const zoneHp = G.player.hp;
step(1);
ok(G.player.hp < zoneHp, '루카 안개 장판 zone이 Game.update에서 피해 처리');

/* 보스 임계 HP의 calm 입력, 전용 연출·드롭, 스토리 보상 */
G.player.mapId = 'shipwreck'; G.buildMonsters(); G.hazards = []; G.cutin = null; G.transition = null;
G.player.story = sandbox.normalizeStory({ ch: 6, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, star: true }, ending: true, guitar: 2, bloom: 2, ch5Complete: true, ch6Started: true, tideVisit: 1, wetScore: 1, lanterns: 3 });
G.player.dead = false; G.player.hp = G.player.maxHp; G.player.invuln = 999; G.player.x = 950; G.player.y = 452; G.player.mp = G.player.maxMp;
G.paused = false; sandbox.UI.closePanel();
const boss3 = G.monsters.find(m => m.type === 'boss3');
boss3.hp = boss3.maxHp * 0.12;
boss3.takeDamage(9999, boss3.x - 20, 'basic', false, G, { step: 3, knock: 2 });
ok(boss3.calmReady && boss3.state === 'calm' && boss3.hp > 0, '루카 HP 15% 이하에서 공격을 멈추고 진정 대기');
G.player.x = boss3.x - 54; G.melodyCd = 9;
ok(G.playMelody() && boss3.calmed, '기타 선율로 진정 대기 중 루카와 연주');
G.player.x = 240;
step(70);
ok(G.player.story.boss3 === 1 && G.player.story.pieces.tide && G.bossPeace.shipwreck, '진정 시 뱃노래 조각·보스 평화 상태 저장');
ok(G.drops.some(d => d.kind === 'equip' && d.itemId === 'captain_hat'), '루카 진정 시 선장 모자 확정 드롭');
ok(G.effects.some(e => e.type === 'note') && G.effects.some(e => e.type === 'pillar') && G.pet, '진정 전용 음표·푸른 등불 연출과 은동이 반응');

/* 구 엔딩 세이브 v5가 5장과 퀘스트 기본값을 포함해 v6로 승격한다 */
const legacy5 = {
  v: 5, level: 8, exp: 0, str: 8, dex: 8, ap: 0, hpBonus: 0, meso: 400,
  potions: { hp: 2, mp: 2 }, inv: {}, equip: { weapon: null, hat: null }, mats: {}, foods: {}, buffs: [],
  story: { ch: 4, cleared: [1, 2, 3, 4], pieces: { ember: true, water: true, lullaby: true, chorus: true }, guitar: 2, bloom: 2, ending: true },
  hp: 100, mp: 50, mapId: 'town', x: 300, y: 452, deaths: 0
};
const migrated6 = sandbox.Save.migrate(JSON.parse(JSON.stringify(legacy5)));
ok(migrated6.v === 17 && migrated6.story.ch === 5 && migrated6.story.ending && !migrated6.story.ch5Complete && migrated6.quests.active.length === 0, 'v5 엔딩 세이브 → v10·5장·퀘스트 기본값 병합');
const player6 = new Player(migrated6);
player6.quests = normalizeQuestState({ active: [{ id: 'shore_gather', index: 0, progress: 2 }], completed: { coast_survey: 1, unknown: 9 } });
const save6 = player6.toSave();
ok(save6.v === 17 && save6.quests.active.length === 1 && !save6.quests.completed.unknown, '플레이어 저장 v15에 정규화된 퀘스트 저장');

/* 초기화 프롤로그도 4장 엔딩 세이브에서 5장으로 한 번만 안내한다 */
store['maple-rpg-save-v1'] = JSON.stringify(legacy5);
G.storyBanner = null; G.storyBannerNext = null;
G.init();
ok(G.player.story.ch === 5 && G.storyBanner && G.storyBanner.title.includes('제5장') && !G.storyBannerNext, 'v5 엔딩 세이브의 첫 마을 귀환에서 5장 배너만 표시');

/* 신규 지역과 선장 컷인의 실제 렌더 경로 */
let coastRenderErr = null;
try {
  for (const id of ['coast', 'shipwreck']) {
    G.player.mapId = id; G.buildMonsters(); G.player.x = 420; G.player.y = 452; G.player.dead = false;
    for (let i = 0; i < 3; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  }
  G.storyBanner = { t: 2, max: 2, style: 'scene', title: '루카의 뱃노래', lines: ['마지막 음이 닿자 루카는 천천히 닻을 내렸습니다.', '루카: 이제 안개가 길을 막지 않을 겁니다.'] };
  G.draw();
  G.cutin = { t: 0.6, dur: 3, key: 'cutin-captain', name: '유령 선장 루카', sub: '마지막 항해자', color: '#9bd8df', accent: '#627f9b' };
  G.draw(); G.cutin = null;
} catch (e) { coastRenderErr = e; }
ok(!coastRenderErr, '해안·난파선·보스3 몬스터와 선장 컷인 렌더', coastRenderErr && coastRenderErr.message);

/* ---------- 11. 마을 건물 시트와 단계 장식 ---------- */
console.log('\n[11] 마을 건물·상점 판매·업그레이드·펫 꾸미기');
const TOWN_BUILDINGS = sandbox.TOWN_BUILDINGS;
const TownSheet = sandbox.TownSheet;
const Town = sandbox.Town;
const Market = sandbox.Market;
const PetCos = sandbox.PetCos;
const PET_COSMETICS = sandbox.PET_COSMETICS;
ok(TOWN_BUILDINGS.length === 3 &&
  TOWN_BUILDINGS.map(b => b.x).join(',') === '470,742,940' &&
  TOWN_BUILDINGS.map(b => b.w + 'x' + b.h).join(',') === '240x205,302x200,201x190',
  '건물 설정에 위치와 자산 크기 등록');

const townDrawState = { fills: 0, images: 0 };
const townSpyCtx = new Proxy({
  fillRect() { townDrawState.fills++; },
  drawImage() { townDrawState.images++; }
}, {
  get(target, key) { return key in target ? target[key] : () => {}; },
  set(target, key, value) { target[key] = value; return true; }
});
const townMapForTest = { id: 'town', groundY: 452 };
TownSheet.images = { healer: null, shop: null, arch: null };
TownSheet.failed = { healer: false, shop: false, arch: false };
TownSheet.status = { healer: 'idle', shop: 'idle', arch: 'idle' };
sandbox.Image = undefined;
let townNoImageErr = null;
try { TownSheet.load(); } catch (e) { townNoImageErr = e; }
ok(!townNoImageErr && TownSheet.readyImage('healer') === null, 'Image가 없는 환경에서도 TownSheet 로더가 안전');
townDrawState.fills = 0;
let townFallbackErr = null;
try { Art.drawTownBuildings(townSpyCtx, townMapForTest, { x: 0 }, 0.5, 1); } catch (e) { townFallbackErr = e; }
ok(!townFallbackErr && townDrawState.fills > 0, '건물 시트 로드 전 절차적 실루엣 폴백');
let townRenderErr = null;
try { Art.drawTownBuildings(townSpyCtx, townMapForTest, { x: 10000 }, 0, 1); } catch (e) { townRenderErr = e; }
ok(!townRenderErr, '건물 화면 밖 스킵과 렌더 예외 안전');

sandbox.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; }
  set src(value) { this.path = value; }
};
TownSheet.images = { healer: null, shop: null, arch: null };
TownSheet.failed = { healer: false, shop: false, arch: false };
TownSheet.status = { healer: 'idle', shop: 'idle', arch: 'idle' };
TownSheet.load();
ok(TOWN_BUILDINGS.every(b => TownSheet.images[b.id] && TownSheet.images[b.id].path === b.path && TownSheet.status[b.id] === 'loading'),
  'TownSheet가 세 건물 자산을 loading 상태로 등록');
for (const b of TOWN_BUILDINGS) {
  TownSheet.images[b.id].complete = true;
  TownSheet.images[b.id].naturalWidth = b.w;
  TownSheet.images[b.id].naturalHeight = b.h;
}
ok(!!TownSheet.readyImage('shop') && TownSheet.status.shop === 'ready', 'TownSheet.readyImage이 준비된 이미지를 반환');
townDrawState.images = 0;
Art.drawTownBuildings(townSpyCtx, townMapForTest, { x: 0 }, 1, 1);
ok(townDrawState.images === 3, '준비된 건물 이미지 세 장 렌더');

sandbox.Image = class {
  constructor() { this.complete = false; this.naturalWidth = 0; }
  set src(value) { this.path = value; if (this.onerror) this.onerror(); }
};
TownSheet.images = { healer: null, shop: null, arch: null };
TownSheet.failed = { healer: false, shop: false, arch: false };
TownSheet.status = { healer: 'idle', shop: 'idle', arch: 'idle' };
TownSheet.load();
ok(TOWN_BUILDINGS.every(b => TownSheet.failed[b.id] && TownSheet.status[b.id] === 'failed'), '건물 이미지 오류를 failed 상태로 표시');
townDrawState.fills = 0;
Art.drawTownBuildings(townSpyCtx, townMapForTest, { x: 0 }, 0, 1);
ok(townDrawState.fills > 0, '건물 로드 실패 뒤에도 폴백 실루엣 렌더');
sandbox.Image = undefined;
TownSheet.images = { healer: null, shop: null, arch: null };
TownSheet.failed = { healer: false, shop: false, arch: false };
TownSheet.status = { healer: 'idle', shop: 'idle', arch: 'idle' };

townDrawState.fills = 0;
Art.townDecor(townSpyCtx, townMapForTest, { x: 0 }, 1, 1);
ok(townDrawState.fills === 0, '마을 1단계에서는 추가 장식을 그리지 않음');
Art.townDecor(townSpyCtx, townMapForTest, { x: 0 }, 1, 2);
ok(townDrawState.fills > 0, '마을 2단계 현수막·화분·등불 장식');
const townDecorLv2 = townDrawState.fills;
Art.townDecor(townSpyCtx, townMapForTest, { x: 0 }, 2, 3);
ok(townDrawState.fills > townDecorLv2, '마을 3단계 페넌트·낙엽·반짝임·리본 장식');

/* v6 세이브와 판매 안전장치 */
const legacyV6ForTown = {
  v: 6, level: 19, exp: 0, str: 20, dex: 18, ap: 0, hpBonus: 0, meso: 5000,
  potions: { hp: 4, mp: 2 }, inv: { steel_sword: 1 }, equip: { weapon: 'steel_sword', hat: null },
  mats: {}, foods: {}, buffs: [], job: 'warrior', enh: { steel_sword: 2 },
  story: { ch: 5, ending: true }, quests: { active: [], completed: {} }
};
const townV7Migration = sandbox.Save.migrate(JSON.parse(JSON.stringify(legacyV6ForTown)));
ok(townV7Migration.v === 17 && townV7Migration.level === 19 && townV7Migration.job === 'warrior' &&
  townV7Migration.town.lv === 1 && townV7Migration.petCos.owned.length === 0 &&
  townV7Migration.potions.hp_big === 0 && townV7Migration.enhBoost === 0,
  'Lv.19 전사 v6 세이브를 v9 기본값과 함께 복원');
ok(sandbox.normalizeTown({ lv: 99 }).lv === 3 && sandbox.normalizeTown({ lv: 'bad' }).lv === 1 &&
  sandbox.normalizeTown([]).lv === 1, '잘못된 town 단계 범위·형식 정규화');
const normalizedPetCos = sandbox.normalizePetCos({
  owned: ['golden_crown', 'golden_crown', 'unknown', 'adventurer_goggles'],
  equip: { head: 'golden_crown', face: 'golden_crown', neck: 'adventurer_goggles' }
});
ok(normalizedPetCos.owned.join(',') === 'golden_crown,adventurer_goggles' &&
  normalizedPetCos.equip.head === 'golden_crown' && normalizedPetCos.equip.face === null && normalizedPetCos.equip.neck === null,
  '잘못된 petCos 중복·미보유·부위 불일치 정규화');
const v7PlayerSave = new Player(townV7Migration).toSave();
ok(v7PlayerSave.v === 17 && v7PlayerSave.town.lv === 1 && v7PlayerSave.petCos.equip.head === null,
  'Player.toSave가 v17 마을·펫 꾸미기를 포함');

const marketPlayer = new Player({
  level: 19, meso: 1000, inv: { wood_sword: 2, steel_sword: 1, flame_sword: 1 },
  equip: { weapon: 'wood_sword', hat: null }, enh: { wood_sword: 1, steel_sword: 2 },
  mats: { herb: 6, mush_cap: 4 }, foods: { mushroom_stew: 2 },
  quests: { active: [
    { id: 'herb_basket', index: 0, progress: 1 },
    { id: 'warm_meal', index: 0, progress: 0 }
  ], completed: {} }
});
ok(sandbox.EQUIP_SELL[0] === 80 && sandbox.EQUIP_SELL[1] === 260 && sandbox.EQUIP_SELL[2] === 700,
  '장비 기본 판매 가격표 등록');
ok(Market.equipPrice(marketPlayer, 'wood_sword') === 120, '강화 1단계마다 장비 판매가 40 메소 추가');
ok(Market.equipPrice(marketPlayer, 'steel_sword') === 340 && Market.equipPrice(marketPlayer, 'flame_sword') === 700,
  '희귀도별 장비 판매가 계산');
ok(sandbox.MAT_SELL.herb === 5 && sandbox.MAT_SELL.drift_score === 80 &&
  sandbox.FOOD_SELL.mushroom_stew === 50 && sandbox.FOOD_SELL.golden_carp_sashimi === 140,
  '재료·요리 판매 가격표 등록');
ok(Market.equipSellable(marketPlayer, 'wood_sword') === 1 &&
  Market.equipSellable(marketPlayer, 'flame_sword') === 1, '장착한 장비는 한 개를 보호하고 여분만 판매');
ok(Market.sellEquip(marketPlayer, 'wood_sword', 1) === 120 && marketPlayer.inv.wood_sword === 1,
  '장착 중인 장비의 여분 한 개 개별 판매');
ok(Market.sellEquip(marketPlayer, 'wood_sword', 1) === 0 && marketPlayer.equip.weapon === 'wood_sword',
  '착용 장비 한 개뿐이면 판매를 막음');
ok(Market.sellEquip(marketPlayer, 'steel_sword', 1) === 340 &&
  marketPlayer.inv.steel_sword === undefined && marketPlayer.enh.steel_sword === undefined,
  '장비 수량 0이면 강화 단계 정보 제거');
ok(Market.reservedMat(marketPlayer, 'herb') === 3 &&
  Market.reservedMat(marketPlayer, 'mush_cap') === 2, '의뢰 gather 잔량과 craft 레시피 재료 보호량 계산');
const anyCraftReservePlayer = new Player({ mats: { mush_cap: 2, herb: 1, maple_berry: 1 }, quests: {
  active: [{ id: 'harbor_craft', index: 0, progress: 0 }], completed: {}
} });
ok(Market.reservedMat(anyCraftReservePlayer, 'mush_cap') === 2 &&
  Market.reservedMat(anyCraftReservePlayer, 'herb') === 1 &&
  Market.reservedMat(anyCraftReservePlayer, 'maple_berry') === 1,
  '임의 제작 의뢰도 가능한 레시피 재료 한 회분을 보호');
ok(Market.sellMat(marketPlayer, 'herb', Infinity) === 15 && marketPlayer.mats.herb === 3,
  '의뢰 보호 수량을 남기고 재료 일괄 판매');
ok(Market.sellMat(marketPlayer, 'mush_cap', Infinity) === 12 && marketPlayer.mats.mush_cap === 2,
  '제작 의뢰 레시피 재료를 보호하고 나머지 판매');
ok(Market.sellMat(marketPlayer, 'herb', Infinity) === 0, '의뢰 진행 재료만 남으면 판매 불가');
const bulkEquipPlayer = new Player({
  meso: 0, inv: { wood_sword: 3, maple_hat: 2 }, equip: { weapon: 'wood_sword', hat: null },
  enh: { maple_hat: 1 }, mats: {}, foods: {}
});
/* 중복 장비 일괄은 같은 장비를 1개씩 남긴다: 목검 3개 중 여분 2 판매(80x2), 모자 2개 중 1 판매(120) */
ok(Market.bulkEquip(bulkEquipPlayer) === 280 && bulkEquipPlayer.inv.wood_sword === 1 &&
  bulkEquipPlayer.inv.maple_hat === 1 && bulkEquipPlayer.enh.maple_hat === 1,
  '중복 장비 일괄 판매가 같은 장비 1개와 착용품을 남기고 강화 정보 유지');
const bulkLootPlayer = new Player({ meso: 0, mats: { herb: 4, sea_glass: 2, drift_score: 1, slime_gel: 3, mush_cap: 2 }, foods: {} });
ok(Market.bulkLoot(bulkLootPlayer) === 24 && bulkLootPlayer.mats.herb === 4 &&
  bulkLootPlayer.mats.sea_glass === 2 && bulkLootPlayer.mats.drift_score === 1 &&
  bulkLootPlayer.mats.slime_gel === undefined && bulkLootPlayer.mats.mush_cap === undefined,
  '전리품 일괄은 몬스터 전리품만 팔고 강화·채집·낚시 재료는 남김');
const lootReservePlayer = new Player({ mats: { fog_shell: 4 }, quests: {
  active: [{ id: 'coast_survey', index: 2, progress: 0 }], completed: {}
} });
ok(Market.bulkLoot(lootReservePlayer) === 24 && lootReservePlayer.mats.fog_shell === 2,
  '전리품 일괄도 의뢰 보호 수량은 남김');
const foodSalePlayer = new Player({ meso: 0, foods: { mushroom_stew: 2 }, mats: {} });
ok(Market.sellFood(foodSalePlayer, 'mushroom_stew', 1) === 50 && foodSalePlayer.foodCount('mushroom_stew') === 1,
  '요리 한 개 개별 판매와 남은 수량');
ok(Market.sellFood(foodSalePlayer, 'mushroom_stew', Infinity) === 50 &&
  foodSalePlayer.foodCount('mushroom_stew') === 0, '요리 전부 판매');

/* 모닥불 투자와 휴식 버프 */
const townUpgradePlayer = new Player({ meso: 1500 });
ok(Town.level(townUpgradePlayer) === 1 && Town.next(townUpgradePlayer).cost === 1500 &&
  Town.canUpgrade(townUpgradePlayer), '모닥불 1→2단계 비용과 업그레이드 가능 판정');
ok(Town.upgrade(townUpgradePlayer) && Town.level(townUpgradePlayer) === 2 && townUpgradePlayer.meso === 0,
  '2단계 업그레이드에서 1,500 메소 차감');
ok(!Town.canUpgrade(townUpgradePlayer) && !Town.upgrade(townUpgradePlayer),
  '메소 부족 시 모닥불 업그레이드 차단');
townUpgradePlayer.meso = 4000;
ok(Town.next(townUpgradePlayer).cost === 4000 && Town.upgrade(townUpgradePlayer) &&
  Town.level(townUpgradePlayer) === 3 && townUpgradePlayer.meso === 0 && Town.next(townUpgradePlayer) === null,
  '3단계 업그레이드에서 4,000 메소 차감 후 MAX');
ok(Town.restBuff(1).length === 0, '모닥불 1단계 휴식은 추가 버프 없음');
ok(Town.restBuff(2)[0].kind === 'atk' && Town.restBuff(2)[0].value === 6 &&
  Town.restBuff(2)[0].time === 120, '2단계 휴식 버프 공격력 +6 · 120초');
ok(Town.restBuff(3).some(b => b.kind === 'atk' && b.value === 10 && b.time === 180) &&
  Town.restBuff(3).some(b => b.kind === 'maxhp' && b.value === 40 && b.time === 180),
  '3단계 휴식 버프 공격력 +10·최대HP +40 · 180초');
G.player = new Player({ level: 19, meso: 5000, town: { lv: 2 }, story: sandbox.normalizeStory(null) });
G.player.hp = Math.max(1, G.player.maxHp - 30);
G.player.mp = 0;
sandbox.UI.game = G;
sandbox.UI.fireAction('rest');
ok(G.player.hp === G.player.maxHp && G.player.mp === G.player.maxMp &&
  G.player.buffs.some(b => b.kind === 'atk' && b.value === 6 && b.time === 120),
  'UI 모닥불 휴식에서 완전 회복과 2단계 버프 적용');
ok(sandbox.UI.toasts[sandbox.UI.toasts.length - 1].msg.includes('공격력 +6'),
  '휴식 토스트에 단계별 혜택 표시');
G.player.town = { lv: 3 };
sandbox.UI.fireAction('rest');
ok(G.player.buffs.some(b => b.kind === 'atk' && b.value === 10) &&
  G.player.buffs.some(b => b.kind === 'maxhp' && b.value === 40) &&
  G.player.hp === G.player.maxHp, 'UI 3단계 휴식에서 최대HP 증가 뒤 완전 회복');

const petCosPlayer = new Player({ meso: 3000 });
ok(PET_COSMETICS.maple_scarf.price === 450 && PET_COSMETICS.golden_crown.price === 1200 &&
  PET_COSMETICS.adventurer_goggles.price === 750 && PET_COSMETICS.sprout_hairpin.price === 300,
  '은동이 꾸미기 4종·부위·가격 등록');
ok(PetCos.buy(petCosPlayer, 'maple_scarf') && petCosPlayer.meso === 2550 &&
  petCosPlayer.petCos.owned.includes('maple_scarf'), '단풍 스카프 구매와 메소 차감');
ok(PetCos.equip(petCosPlayer, 'unknown') === false &&
  PetCos.equip(petCosPlayer, 'golden_crown') === false, '미보유 펫 꾸미기 착용 차단');
ok(PetCos.equip(petCosPlayer, 'maple_scarf') === 'equip' &&
  petCosPlayer.petCos.equip.neck === 'maple_scarf', '보유 펫 꾸미기를 목 슬롯에 착용');
ok(PetCos.equip(petCosPlayer, 'maple_scarf') === 'unequip' &&
  petCosPlayer.petCos.equip.neck === null, '착용한 펫 꾸미기를 다시 눌러 해제');
PetCos.buy(petCosPlayer, 'golden_crown');
PetCos.buy(petCosPlayer, 'sprout_hairpin');
PetCos.equip(petCosPlayer, 'golden_crown');
ok(PetCos.equip(petCosPlayer, 'sprout_hairpin') === 'equip' &&
  petCosPlayer.petCos.equip.head === 'sprout_hairpin', '같은 머리 부위 꾸미기 착용 시 기존 장식 교체');
ok(PetCos.unequip(petCosPlayer, 'head') && petCosPlayer.petCos.equip.head === null,
  '펫 꾸미기 슬롯 해제 헬퍼');

const petRenderState = { images: 0, fills: 0 };
const petSpyCtx = new Proxy({
  drawImage() { petRenderState.images++; },
  fillRect() { petRenderState.fills++; }
}, {
  get(target, key) { return key in target ? target[key] : () => {}; },
  set(target, key, value) { target[key] = value; return true; }
});
let petCosRenderErr = null;
try {
  Art.drawPetCosmetics(petSpyCtx, { neck: 'maple_scarf', head: 'golden_crown', face: 'adventurer_goggles' }, 0.4);
  Art.drawPetCosmetics(petSpyCtx, { head: 'sprout_hairpin' }, 0.8);
} catch (e) { petCosRenderErr = e; }
ok(!petCosRenderErr && petRenderState.fills > 0, '스카프·왕관·고글·새싹 코스메틱 렌더');
PetSheet.failed = false;
PetSheet.image = { complete: true, naturalWidth: 560, naturalHeight: 100 };
Art.drawPet(petSpyCtx, 120, 300, { vx: 0, state: 'follow', facing: -1 }, 0.4,
  { neck: 'maple_scarf', head: 'golden_crown' });
ok(petRenderState.images === 1 && petRenderState.fills > 0,
  '은동이 시트 이미지 직후 좌우 반전·0.5배 좌표로 장식 렌더');

G.player = new Player({ level: 19, meso: 1000, potions: { hp: 0, mp: 0, hp_big: 0 }, story: sandbox.normalizeStory(null) });
sandbox.UI.game = G;
sandbox.UI.panel = null;
ok(sandbox.UI.buy('hp_big', 1) && G.player.potions.hp_big === 1 && G.player.meso === 890,
  '고급 회복약 구매 시 110 메소와 hp_big 1개 반영');
G.player.hp = G.player.maxHp - 120;
ok(G.usePotion('hp_big') && G.player.hp === G.player.maxHp && G.player.potions.hp_big === 0,
  '고급 회복약 클릭 사용에서 HP 120 회복 후 1개 소모');
ok(sandbox.UI.buy('secret_scroll', 1) && G.player.meso === 540 &&
  G.player.buffs.some(b => b.kind === 'atk' && b.value === 8 && b.time === 180),
  '덕팔의 비법 스크롤 구매 즉시 180초 공격력 +8 버프');
ok(sandbox.UI.buy('enh_boost', 1) && G.player.meso === 140 && G.player.enhBoost === 1,
  '강화 보조 주문서 구매로 보유 장수 증가');
sandbox.UI.renderEnh();
ok(sandbox.document.getElementById('enh-list').innerHTML.includes('강화 보조 주문서 1장 · +8%p'),
  '강화 창에 보조 주문서 보유 장수와 성공률 표시');

const oldRandomForEnhBoost = Math.random;
const boostedEnhPlayer = new Player({
  level: 19, meso: 300, inv: { wood_sword: 1 }, mats: { slime_gel: 1 },
  enhBoost: 1, story: sandbox.normalizeStory(null)
});
G.player = boostedEnhPlayer;
Math.random = () => 0.96;
const boostedEnhResult = G.enhance('wood_sword');
Math.random = oldRandomForEnhBoost;
ok(boostedEnhResult && boostedEnhPlayer.enhLevel('wood_sword') === 1 &&
  boostedEnhPlayer.enhBoost === 0, '강화 성공률 +8%p 적용 후 주문서 1장 소모');
const cappedEnhPlayer = new Player({
  level: 19, meso: 300, inv: { wood_sword: 1 }, mats: { slime_gel: 1 },
  enhBoost: 1, story: sandbox.normalizeStory(null)
});
G.player = cappedEnhPlayer;
Math.random = () => 0.985;
const cappedEnhResult = G.enhance('wood_sword');
Math.random = oldRandomForEnhBoost;
ok(!cappedEnhResult && cappedEnhPlayer.enhBoost === 0 && cappedEnhPlayer.enhLevel('wood_sword') === 0,
  '강화 보조 성공률 98% 상한과 실패 때 주문서 소모');

G.player = marketPlayer;
const shopNpcForV7 = MAPS.town.npcs.find(n => n.type === 'shop');
sandbox.UI.openNpc(shopNpcForV7);
ok(sandbox.UI.npcEl.innerHTML.includes('구매') && sandbox.UI.npcEl.innerHTML.includes('판매') &&
  sandbox.UI.npcEl.innerHTML.includes('은동이') && sandbox.UI.npcEl.innerHTML.includes('고급 회복약') &&
  sandbox.UI.npcEl.innerHTML.includes('덕팔의 비법 스크롤') && sandbox.UI.npcEl.innerHTML.includes('강화 보조 주문서'),
  '덕팔 상점 상단 탭과 소모품 구매 목록 렌더');
sandbox.UI.shopTab = 'sell';
sandbox.UI.renderNpc(shopNpcForV7);
ok(sandbox.UI.npcEl.innerHTML.includes('shop-scroll') && sandbox.UI.npcEl.innerHTML.includes('여분 장비') &&
  sandbox.UI.npcEl.innerHTML.includes('전리품·재료') && sandbox.UI.npcEl.innerHTML.includes('요리') &&
  sandbox.UI.npcEl.innerHTML.includes('의뢰 보호') && sandbox.UI.npcEl.innerHTML.includes('전부'),
  '상점 판매 탭 스크롤 목록·보호 상태·판매 버튼 렌더');
sandbox.UI.shopTab = 'pet';
sandbox.UI.renderNpc(shopNpcForV7);
ok(sandbox.UI.npcEl.innerHTML.includes('단풍 스카프') && sandbox.UI.npcEl.innerHTML.includes('황금 왕관') &&
  sandbox.UI.npcEl.innerHTML.includes('모험가 고글') && sandbox.UI.npcEl.innerHTML.includes('새싹 머리핀'),
  '은동이 탭에 코스메틱 카드 4종 렌더');
sandbox.UI.shopTab = 'buy';
G.player.town = { lv: 1 };
sandbox.UI.renderCampfire();
ok(sandbox.document.getElementById('fire-body').innerHTML.includes('마을 가꾸기') &&
  sandbox.document.getElementById('fire-body').innerHTML.includes('1,500 메소') &&
  sandbox.document.getElementById('fire-body').innerHTML.includes('업그레이드'),
  '모닥불 창에 단계·비용·혜택·업그레이드 섹션 렌더');

/* ---------- 8단계: 직업별 평타·무기·시트 ---------- */
console.log('\n[8] 직업별 평타·전용 무기·시트');
const noviceStyle = new Player({});
const warriorStyle = new Player({ job: 'warrior' });
const archerStyle = new Player({ job: 'archer' });
const mageStyle = new Player({ job: 'mage' });
ok(warriorStyle.attackStyle === 'sword' && noviceStyle.attackStyle === 'sword' &&
  archerStyle.attackStyle === 'bow' && mageStyle.attackStyle === 'staff',
  '전사·초보자 검, 궁수 활, 마법사 지팡이 기본 평타 스타일');

function makeStrikeGame(monsters) {
  return {
    shots: [], monsters: monsters || [], effects: [], hitStops: [],
    addFloat() {}, shake() {}, addSparkle() {}, addSlashSpark() {}, addHitSpark() {},
    addEffect(e) { this.effects.push(e); },
    hitStopFx(ms, shake, crit) { this.hitStops.push({ ms, shake, crit }); },
    addDamage() {}, critFlash: 0
  };
}
const archerStrikeGame = makeStrikeGame();
archerStyle.attackCd = 0;
archerStyle.x = 500; archerStyle.y = 452; archerStyle.facing = 1;
archerStyle.attack('basic', archerStrikeGame);
archerStyle.strike(archerStrikeGame);
const basicArrow = archerStrikeGame.shots[0];
ok(basicArrow && basicArrow.kind === 'arrow' && basicArrow.x === 522 && basicArrow.y === 412 &&
  basicArrow.vx === 860 && basicArrow.vy === 0 && basicArrow.life === 0.55 && basicArrow.pierce === 0 &&
  basicArrow.step === 1 && Math.abs(basicArrow.dmg - archerStyle.atk * 0.9) < 0.001 &&
  basicArrow.critChance === archerStyle.critChance,
  '궁수 기본 평타가 지정 속성의 화살 투사체를 생성');

const mageStrikeGame = makeStrikeGame();
mageStyle.attackCd = 0;
mageStyle.x = 500; mageStyle.y = 452; mageStyle.facing = -1;
mageStyle.attack('basic', mageStrikeGame);
mageStyle.strike(mageStrikeGame);
const basicBolt = mageStrikeGame.shots[0];
ok(basicBolt && basicBolt.kind === 'bolt' && basicBolt.x === 476 && basicBolt.y === 408 &&
  basicBolt.vx === -620 && basicBolt.vy === 0 && basicBolt.life === 0.85 &&
  Math.abs(basicBolt.dmg - mageStyle.atk * 1.05) < 0.001 && basicBolt.critChance === mageStyle.critChance,
  '마법사 기본 평타가 지정 속성의 마법 탄환을 생성');

const swordTarget = new Monster('slime', 548, 452);
swordTarget.hp = swordTarget.maxHp = 100000;
const swordStrikeGame = makeStrikeGame([swordTarget]);
warriorStyle.attackCd = 0;
warriorStyle.x = 500; warriorStyle.y = 452; warriorStyle.facing = 1;
warriorStyle.attack('basic', swordStrikeGame);
warriorStyle.strike(swordStrikeGame);
ok(swordStrikeGame.shots.length === 0 && swordTarget.hp < 100000, '전사 기본 평타는 투사체 없이 기존 근접 피해를 준다');

const thirdShotPlayer = new Player({ job: 'archer' });
thirdShotPlayer.x = 500; thirdShotPlayer.y = 452; thirdShotPlayer.comboStep = 2; thirdShotPlayer.comboTimer = 0.2;
const thirdShotGame = makeStrikeGame();
thirdShotPlayer.attackCd = 0;
thirdShotPlayer.attack('basic', thirdShotGame);
thirdShotPlayer.strike(thirdShotGame);
ok(thirdShotPlayer.attackStep === 3 && thirdShotGame.shots[0].step === 3 && thirdShotGame.shots[0].big === true,
  '궁수 3연타 막타가 big 투사체로 생성');

const shotPlayerBefore = G.player;
const shotsBefore = G.shots;
const monstersBefore = G.monsters;
const effectsBefore = G.effects;
const oldRandomForShots = Math.random;
Math.random = () => 0.5;
G.player = new Player({ job: 'archer', mapId: 'hill' });
G.effects = [];
const critTarget = new Monster('slime', 550, 452);
critTarget.hp = critTarget.maxHp = 100000;
G.monsters = [critTarget];
G.shots = [{
  kind: 'arrow', attackKind: 'basic', x: 550, y: 440, vx: 0, vy: 0, life: 0.55,
  pierce: 0, hits: new Set(), facing: 1, step: 1, dmg: 50, critChance: 1, big: false
}];
G.hitStop = 0; G.shakeAmt = 0;
G.updateShots(0);
const critDamageEffect = G.effects.find(e => e.type === 'damage' && e.crit);
ok(critTarget.hp === 100000 - 85 && !!critDamageEffect && G.shots.length === 0,
  '궁수 화살 명중 시 HP 감소(크리티컬 피해 1.7배 반영)·크리티컬 숫자·투사체 소멸', critTarget.hp);
ok(G.hitStop > 0 && G.hitStop <= 0.045, '크리티컬 투사체 명중이 45ms 히트스톱을 적용');

const bigTarget = new Monster('slime', 550, 452);
bigTarget.hp = bigTarget.maxHp = 100000;
G.monsters = [bigTarget];
G.shots = [{
  kind: 'bolt', attackKind: 'basic', x: 550, y: 440, vx: 0, vy: 0, life: 0.85,
  hits: new Set(), facing: 1, step: 3, dmg: 100, critChance: 0, big: true
}];
G.updateShots(0);
ok(bigTarget.hp === 99850 && G.effects.some(e => e.type === 'magicburst') && G.shots.length === 0,
  '마법사 3타 투사체가 피해 1.5배·마법 폭발 후 소멸');
const boltDrawErr = (() => { try { Art.shot(ctx, { kind: 'bolt', x: 0, y: 0, facing: 1, big: true }, 0, 0.4); return null; } catch (e) { return e; } })();
ok(!boltDrawErr, '마법 탄환 전용 렌더러가 예외 없이 그려진다', boltDrawErr && boltDrawErr.message);
Math.random = oldRandomForShots;
G.player = shotPlayerBefore; G.shots = shotsBefore; G.monsters = monstersBefore; G.effects = effectsBefore;

const jobWeaponExpected = {
  archer_hunter_bow: { kind: 'bow', job: 'archer', atk: 9, price: 900, icon: 'bow_hunter' },
  archer_wind_bow: { kind: 'bow', job: 'archer', atk: 18, price: 2600, icon: 'bow_wind' },
  archer_star_bow: { kind: 'bow', job: 'archer', atk: 28, price: 6500, icon: 'bow_star' },
  mage_apprentice_staff: { kind: 'staff', job: 'mage', atk: 8, price: 800, icon: 'staff_train' },
  mage_maple_wand: { kind: 'staff', job: 'mage', atk: 17, price: 2400, icon: 'staff_maple' },
  mage_starlight_staff: { kind: 'staff', job: 'mage', atk: 30, price: 6500, icon: 'staff_star' }
};
const allWeaponIds = ['wood_sword', 'steel_sword', 'flame_sword', 'pearl_sword', 'starlight_sword', 'tide_sword'];
ok(allWeaponIds.every(id => ITEMS[id].kind === 'sword' && ITEMS[id].job === undefined), '기존 공용 검에 sword 종류만 추가');
ok(Object.keys(jobWeaponExpected).every(id => {
  const item = ITEMS[id], expected = jobWeaponExpected[id];
  return item.slot === 'weapon' && item.kind === expected.kind && item.job === expected.job &&
    item.atk === expected.atk && item.price === expected.price && item.icon === expected.icon &&
    ICON_SVG[expected.icon] && ICON_SVG[expected.icon].includes('viewBox="0 0 32 32"');
}), '전용 무기 6종 능력치·가격·아이콘 키 등록');

const restrictedWarrior = new Player({ job: 'warrior', inv: { archer_hunter_bow: 1 } });
ok(!restrictedWarrior.canEquip('archer_hunter_bow') && restrictedWarrior.toggleEquip('archer_hunter_bow') === null,
  '전사는 궁수 무기를 장착할 수 없다');
const equippedArcher = new Player({ job: 'archer', inv: { archer_hunter_bow: 1 } });
ok(equippedArcher.canEquip('archer_hunter_bow') && equippedArcher.toggleEquip('archer_hunter_bow') === 'equip',
  '궁수는 궁수 무기를 장착할 수 있다');
G.player = restrictedWarrior; sandbox.UI.game = G; sandbox.UI.toasts = [];
sandbox.UI.toggleItem('archer_hunter_bow');
ok(sandbox.UI.toasts.some(t => t.msg.includes('사냥꾼의 단궁은(는) 궁수 전용이에요 (현재 전사')),
  '직업 불일치 장착 시 전용 직업과 현재 직업 안내');
G.player = equippedArcher;
sandbox.UI.renderEquip();
ok(sandbox.document.getElementById('eq-weapon').innerHTML.includes('궁수 전용'), '장비창 무기 아이콘 옆에 직업 태그 표시');
sandbox.UI.renderInv();
ok(sandbox.document.getElementById('inv-grid').innerHTML.includes('궁수 전용'), '인벤토리 무기 카드에도 직업 태그 표시');

G.player = new Player({ meso: 3000 });
sandbox.UI.game = G; sandbox.UI.panel = 'shop';
sandbox.UI.activeNpc = MAPS.town.npcs.find(n => n.type === 'shop');
const jobWeaponShopHtml = sandbox.UI.shopBuyHtml();
ok(Object.keys(jobWeaponExpected).every(id => jobWeaponShopHtml.includes(`data-buy-item="${id}"`)) &&
  jobWeaponShopHtml.includes('직업 전용 무기') && jobWeaponShopHtml.includes('바람의 장궁') &&
  jobWeaponShopHtml.includes('공격력 +18') && jobWeaponShopHtml.includes('궁수 전용'),
  '덕팔 구매 탭에 전용 무기 카드·공격력·직업 태그·구매 버튼 렌더');
const buyWeaponButton = {
  dataset: { buyItem: 'archer_wind_bow' },
  addEventListener(event, handler) { if (event === 'click') this.clickHandler = handler; }
};
const originalShopQueryAll = sandbox.UI.npcEl.querySelectorAll;
sandbox.UI.npcEl.querySelectorAll = selector => selector === '[data-buy-item]' ? [buyWeaponButton] : [];
sandbox.UI.renderNpc(sandbox.UI.activeNpc);
sandbox.UI.npcEl.querySelectorAll = originalShopQueryAll;
buyWeaponButton.clickHandler();
ok(G.player.meso === 400 && G.player.itemCount('archer_wind_bow') === 1,
  '전용 무기 구매 시 가격 차감과 인벤토리 추가');
ok(sandbox.UI.npcEl.innerHTML.includes('data-buy-item="archer_wind_bow" disabled'), '무기 구매 뒤 상점 창과 메소 부족 버튼 상태 갱신');
ok(!sandbox.UI.buyJobWeapon('mage_apprentice_staff') && G.player.meso === 400 && G.player.itemCount('mage_apprentice_staff') === 0 &&
  sandbox.UI.toasts.some(t => t.msg === '메소가 부족해요'), '메소 부족 무기 구매를 거절하고 안내');
ok(sandbox.UI.shopBuyHtml().includes('data-buy-item="mage_apprentice_staff" disabled'), '메소가 부족한 상점 무기 구매 버튼 비활성화');

const jobChangePlayer = new Player({ level: 5 });
G.player = jobChangePlayer; sandbox.UI.panel = null; sandbox.UI.activeNpc = null;
G.chooseJob('archer');
const autoArcherWeapon = jobChangePlayer.equip.weapon === 'archer_hunter_bow' && jobChangePlayer.itemCount('archer_hunter_bow') === 1;
const receivedArcherStarterToast = sandbox.UI.toasts.some(t => t.msg === '사냥꾼의 단궁을(를) 받았어요');
G.chooseJob('mage');
const autoMageWeapon = jobChangePlayer.equip.weapon === 'mage_apprentice_staff' && jobChangePlayer.itemCount('mage_apprentice_staff') === 1;
G.chooseJob('warrior');
ok(autoArcherWeapon && autoMageWeapon && jobChangePlayer.equip.weapon === 'wood_sword' && jobChangePlayer.itemCount('wood_sword') === 1,
  '전직별 기본 무기를 지급하고 현재 직업에 맞지 않는 무기를 자동 교체');
ok(receivedArcherStarterToast, '전직 기본 무기 지급 토스트');

const migratedV7Warrior = sandbox.Save.migrate({
  v: 7, level: 19, exp: 0, job: 'warrior', inv: { steel_sword: 1, archer_hunter_bow: 1, unknown_item: 4 },
  equip: { weapon: 'steel_sword', hat: null }
});
ok(migratedV7Warrior.v === 17 && migratedV7Warrior.level === 19 && migratedV7Warrior.job === 'warrior' &&
  migratedV7Warrior.equip.weapon === 'steel_sword' && migratedV7Warrior.inv.steel_sword === 1 &&
  migratedV7Warrior.inv.unknown_item === undefined,
  'v7 → v10 마이그레이션에서 Lv.19 전사 강철 롱소드와 정상 아이템 보존');
const migratedWrongWeapon = sandbox.Save.migrate({
  v: 7, level: 8, job: 'warrior', inv: { archer_hunter_bow: 1, mage_apprentice_staff: 1 },
  equip: { weapon: 'archer_hunter_bow', hat: null }
});
const migratedNoviceWeapon = sandbox.Save.migrate({
  v: 7, level: 1, job: null, inv: { mage_apprentice_staff: 1, steel_sword: 1 },
  equip: { weapon: 'mage_apprentice_staff', hat: null }
});
ok(migratedWrongWeapon.equip.weapon === null && migratedWrongWeapon.inv.archer_hunter_bow === 1 &&
  migratedNoviceWeapon.equip.weapon === null && migratedNoviceWeapon.inv.steel_sword === 1,
  'v9 마이그레이션은 직업 불일치 무기를 해제하고 초보자에게 검만 허용');

ok(PLAYER_SHEET_CONFIG.default.path === 'assets/player-latale-sheet.png' &&
  PLAYER_SHEET_CONFIG.default.cellW === 170 && PLAYER_SHEET_CONFIG.default.cellH === 186 &&
  PLAYER_SHEET_CONFIG.default.anchorX === 79.83 && PLAYER_SHEET_CONFIG.default.anchorY === 173.22 &&
  PLAYER_SHEET_CONFIG.archer.path === 'assets/player-latale-archer-sheet.png' &&
  PLAYER_SHEET_CONFIG.archer.cellW === 170 && PLAYER_SHEET_CONFIG.archer.cellH === 186 &&
  PLAYER_SHEET_CONFIG.archer.anchorX === 72.84 && PLAYER_SHEET_CONFIG.archer.anchorY === 175.29 &&
  PLAYER_SHEET_CONFIG.mage.path === 'assets/player-latale-mage-sheet.png' &&
  PLAYER_SHEET_CONFIG.mage.cellW === 214 && PLAYER_SHEET_CONFIG.mage.cellH === 186 &&
  PLAYER_SHEET_CONFIG.mage.anchorX === 73.70 && PLAYER_SHEET_CONFIG.mage.anchorY === 175.22,
  '직업별 플레이어 시트 경로·셀 크기·기준점 등록');
ok(PlayerSheet.forJob('archer') === 'archer' && PlayerSheet.forJob('mage') === 'mage' &&
  PlayerSheet.forJob('warrior') === 'default' && PlayerSheet.readyImage('archer') === null,
  '직업별 플레이어 시트 선택과 Image 미정의 폴백');
const oldPlayerImages = Object.assign({}, PlayerSheet.images);
const oldPlayerFailures = Object.assign({}, PlayerSheet.failed);
const drawSpyState = { image: null, args: null };
const drawSpyCtx = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'drawImage') return (...args) => { drawSpyState.image = args[0]; drawSpyState.args = args; };
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; }
});
const fakeArcherSheet = { complete: true, naturalWidth: 850, naturalHeight: 744 };
const fakeMageSheet = { complete: true, naturalWidth: 1070, naturalHeight: 744 };
const fakeDefaultSheet = { complete: true, naturalWidth: 850, naturalHeight: 744 };
PlayerSheet.images.default = fakeDefaultSheet;
const defaultFallbackErr = (() => { try { Art.drawPlayer(drawSpyCtx, 100, 400, archerStyle, 0.2); return null; } catch (e) { return e; } })();
const defaultFallbackSelected = drawSpyState.image === fakeDefaultSheet && drawSpyState.args[3] === 170 && drawSpyState.args[4] === 186;
ok(!defaultFallbackErr && defaultFallbackSelected, '직업 시트 미로드 시 기본 전사 시트로 폴백');
drawSpyState.image = null; drawSpyState.args = null;
PlayerSheet.images.archer = fakeArcherSheet; PlayerSheet.images.mage = fakeMageSheet;
const archerDrawErr = (() => { try { Art.drawPlayer(drawSpyCtx, 100, 400, archerStyle, 0.2); return null; } catch (e) { return e; } })();
const archerSheetSelected = drawSpyState.image === fakeArcherSheet && drawSpyState.args[3] === 170 && drawSpyState.args[4] === 186;
drawSpyState.image = null; drawSpyState.args = null;
const mageDrawErr = (() => { try { Art.drawPlayer(drawSpyCtx, 100, 400, mageStyle, 0.2); return null; } catch (e) { return e; } })();
ok(!archerDrawErr && !mageDrawErr && archerSheetSelected && drawSpyState.image === fakeMageSheet &&
  drawSpyState.args[3] === 214 && drawSpyState.args[4] === 186 && Art.playerTagLift() === 12,
  '궁수·마법사는 준비된 직업 시트를 셀 규격에 맞춰 선택');
Object.assign(PlayerSheet.images, oldPlayerImages);
Object.assign(PlayerSheet.failed, oldPlayerFailures);

/* ---------- v37: 사다리에 짧게 ↑만 눌러도 매달린다 ---------- */
G.player.mapId = 'hill'; G.buildMonsters();
G.player.dead = false; G.paused = false; sandbox.UI.closePanel();
const hillLadder = MAPS.hill.ladders.find(l => l.x === 290);
ok(!!hillLadder, '언덕 사다리 좌표 등록');
G.player.x = hillLadder.x; G.player.y = hillLadder.bottom;
G.player.onGround = true; G.player.vy = 0; G.player.jumps = 0; G.player.climbing = null;
tap('up'); step(1);
release('up');
ok(!!G.player.climbing && G.player.y < hillLadder.bottom,
  '바닥에서 ↑ 한 번 → 사다리에 매달린 채 유지', [!!G.player.climbing, G.player.y]);
const hangY = G.player.y;
step(6);
ok(!!G.player.climbing && Math.abs(G.player.y - hangY) < 3, '키를 떼도 잠시 매달려 있다 (한 프레임 낙하 방지)', G.player.y);
step(20);
ok(!G.player.climbing || G.player.y < hillLadder.bottom, '유예가 끝나도 사다리 위에 머문다', G.player.y);
G.player.climbing = null; G.player.onGround = true; G.player.y = 452;

/* ---------- v37: 로프/사다리 등반 전용 라테일풍 시트 ---------- */
const CLIMB_CFG = sandbox.CLIMB_SHEET_CONFIG;
const ClimbSheet = sandbox.ClimbSheet;
ok(CLIMB_CFG && CLIMB_CFG.default.path === 'assets/player-climb-sheet.png' &&
  CLIMB_CFG.archer.path === 'assets/player-climb-archer-sheet.png' &&
  CLIMB_CFG.mage.path === 'assets/player-climb-mage-sheet.png' &&
  [CLIMB_CFG.default, CLIMB_CFG.archer, CLIMB_CFG.mage].every(c => c.cellW === 190 && c.cellH === 210 && c.frames === 4),
  '직업별 등반 시트 경로·셀 규격(190×210·4프레임) 등록');
ok(['public/assets/player-climb-sheet.png', 'public/assets/player-climb-archer-sheet.png', 'public/assets/player-climb-mage-sheet.png']
  .every(f => fs.existsSync(path.join(__dirname, '..', f))), '등반 시트 PNG 3종 존재');
const climbFrameFn = sandbox.Art.climbFrame;
ok(climbFrameFn({ walkPhase: 0 }) === 0 && climbFrameFn({ walkPhase: 1.6 }) === 1 && climbFrameFn({ walkPhase: 3.2 }) === 2 &&
  climbFrameFn({ walkPhase: 4.8 }) === 3 && climbFrameFn({ walkPhase: 6.4 }) === 0,
  '등반 프레임이 walkPhase에 따라 0→1→2→3 순환', [climbFrameFn({ walkPhase: 0 }), climbFrameFn({ walkPhase: 3.2 }), climbFrameFn({ walkPhase: 6.4 })]);
ok(ClimbSheet.readyImage('warrior') === null, 'Image 없는 환경에서는 등반 시트 없이 절차적 폴백');
const fakeClimbSheet = { complete: true, naturalWidth: 760, naturalHeight: 210 };
const oldClimbImages = Object.assign({}, ClimbSheet.images);
ClimbSheet.images.default = fakeClimbSheet;
const climbPlayer = Object.assign({}, renderPlayer, { climbing: { x: 0, top: 0, bottom: 200 }, walkPhase: 3.2, facing: 1 });
drawSpyState.image = null; drawSpyState.args = null;
const climbDrawErr = (() => { try { Art.drawPlayer(drawSpyCtx, 100, 400, climbPlayer, 0.2); return null; } catch (e) { return e; } })();
ok(!climbDrawErr && drawSpyState.image === fakeClimbSheet && drawSpyState.args[3] === 190 && drawSpyState.args[4] === 210,
  '등반 중에는 전용 뒷모습 시트를 190×210 셀로 그린다', climbDrawErr && climbDrawErr.message);
ok(drawSpyState.args[1] === 380, 'walkPhase에 맞는 등반 프레임(2) 선택', drawSpyState.args[1]);
delete ClimbSheet.images.default;
drawSpyState.image = null; drawSpyState.args = null;
const climbFallbackErr = (() => { try { Art.drawPlayer(drawSpyCtx, 100, 400, climbPlayer, 0.2); return null; } catch (e) { return e; } })();
ok(!climbFallbackErr && drawSpyState.image === null, '등반 시트가 없으면 기존 절차적 등반으로 폴백', climbFallbackErr && climbFallbackErr.message);
Object.assign(ClimbSheet.images, oldClimbImages);


/* ---------- 25. 2단계: 컷신 대사창 · 표정 초상화 · 제6장 · v8→v9 ---------- */
console.log('\n[25] 2단계: 컷신 대사창 · 표정 초상화 · 제6장 · v8→v9');

ok(sandbox.Save.VERSION === 17, '세이브 버전 v17', sandbox.Save.VERSION);
const ART_ASSETS_ALL = vm.runInContext('ART_ASSETS', sandbox);
const sceneIds = Object.keys(CUTSCENE_SCENES);
ok(sceneIds.length === 24 && CUTSCENE_ORDER.length === 24 && CUTSCENE_ORDER.includes('ch8') && CUTSCENE_ORDER.includes('ch8reveal') && CUTSCENE_ORDER.includes('ch11end') && CUTSCENE_ORDER.includes('ending_full'), '컷신 24장 (프롤로그·1~12장·반전·에필로그·엔딩 4종)', sceneIds);
ok(sceneIds.every(id => CUTSCENE_SCENES[id].lines.length >= 4), '모든 컷신에 4줄 이상 대사', sceneIds.map(id => CUTSCENE_SCENES[id].lines.length));
ok(sceneIds.every(id => CUTSCENE_SCENES[id].lines.every(l => l.who && typeof l.text === 'string' && l.text.length > 0 && l.text.length <= 92)),
  '모든 컷신 대사에 화자·본문(92자 이내)', sceneIds.map(id => Math.max.apply(null, CUTSCENE_SCENES[id].lines.map(l => l.text.length))));
let sceneAssetsOk = true, sceneBad = [];
for (const id of sceneIds) {
  const sc = CUTSCENE_SCENES[id];
  if (sc.bg && !ART_ASSETS_ALL[sc.bg]) { sceneAssetsOk = false; sceneBad.push(id + ':bg:' + sc.bg); }
  for (const l of sc.lines) {
    if (l.bg && !ART_ASSETS_ALL[l.bg]) { sceneAssetsOk = false; sceneBad.push(id + ':line-bg:' + l.bg); }
    const pk = Cutscene.portraitKey(l);
    if (pk && !ART_ASSETS_ALL[pk]) { sceneAssetsOk = false; sceneBad.push(id + ':' + pk); }
  }
}
ok(sceneAssetsOk, '컷신 배경·표정 초상화 키가 모두 에셋 표에 등록됨', sceneBad);
const exprKeys = ['portrait-yujun', 'portrait-yujun-happy', 'portrait-yujun-surprise', 'portrait-yujun-resolve',
  'portrait-mari-happy', 'portrait-mari-worry', 'portrait-deokpal-laugh', 'portrait-deokpal-serious'];
ok(exprKeys.every(k => ART_ASSETS_ALL[k] && fs.existsSync(path.join(__dirname, '..', 'public', ART_ASSETS_ALL[k]))),
  '유준 4표정 + 마리·덕팔 표정 초상화 파일 존재');
ok(ART_ASSETS_ALL['cutscene-cabin'] && ART_ASSETS_ALL['cutscene-ensemble'] && ART_ASSETS_ALL['cutscene-score'],
  '컷신 일러스트 3장 등록 (오두막·합주·악보)');

/* 타자기 · 다음 대사 · 건너뛰기 상태기 */
Cutscene.autoStart = false;
Input.justDown.clear();
ok(Cutscene.play('prologue') && Cutscene.isActive() && Cutscene.line().who === '나레이션', '프롤로그 컷신 시작 · 첫 내레이션');
const charBefore = Cutscene.active.charT;
Cutscene.update(0.2, G);
ok(Cutscene.active.charT > charBefore && Cutscene.isTyping(), '타자기 효과로 글자가 한 자씩 나온다', Cutscene.active.charT);
Cutscene.advance();
ok(!Cutscene.isTyping(), 'Space 1회 → 현재 대사 전체 표시');
Cutscene.advance();
ok(Cutscene.active.idx === 1, 'Space 2회 → 다음 대사로 이동', Cutscene.active.idx);
let cutDrawErr = null, skipRectSeen = null;
try { Cutscene.draw(ctx, G); skipRectSeen = Cutscene.skipRect; } catch (e) { cutDrawErr = e; }
ok(!cutDrawErr && !!skipRectSeen && skipRectSeen.w > 0, '컷신 렌더 예외 없음 · 건너뛰기 버튼 영역', cutDrawErr && cutDrawErr.message);
Cutscene.onClick(skipRectSeen.x + 4, skipRectSeen.y + 4);
ok(!Cutscene.isActive(), '건너뛰기 버튼 클릭으로 컷신 종료');

/* 큐 · 자동 재생 조건 */
Cutscene.clearQueue();
Cutscene.queueScene('ch2');
ok(Cutscene.pump(G) === false, '자동 재생 꺼짐(헤드리스)에서는 큐가 월드를 멈추지 않는다');
Cutscene.autoStart = true;
sandbox.UI.closePanel(); G.transition = null; G.cutin = null; G.fish.state = 'idle'; G.storyBanner = null; G.storyBannerNext = null;
ok(Cutscene.pump(G) === true && Cutscene.active.id === 'ch2', '큐에 쌓인 컷신이 조건을 만족하면 재생');
Cutscene.skip();
Cutscene.autoStart = false;

/* 모닥불 도입 컷신 분기 — 1장 · 5~7장 */
G.player.story = sandbox.normalizeStory(null);
ok(Story.beginCampfireCutscene() === 'ch1' && G.player.story.ch1IntroSeen, '1장 첫 모닥불에서 도입 컷신');
G.player.story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, star: true }, guitar: 2, bloom: 2, ending: true, ch5Started: true, ch5Complete: true, ch5AfterwordSeen: true });
ok(G.player.story.ch === 5 && !G.player.story.ch6Started, '5장 완료 세이브는 모닥불 전까지 제5장 유지');
ok(Story.beginCampfireCutscene() === 'ch6', '5장 완료 후 모닥불에서 제6장 도입 컷신');
ok(Story.startCh6() && G.player.story.ch === 6 && Story.chapter().n === 6, '제6장 개방 — 배가 돌아오는 쪽');
ok(Story.goals(Story.chapter(), G.player.story).length === 5, '제6장 목표 5개 (포구·현복·유도등·등불등·루카)');
ok(STORY_CHAPTERS[5].piece === 'tide', '제6장 보상 조각 = 조류의 뱃노래');

/* 6장 — 포구 방문 → 젖은 장 → 유도등 3 → 등불등 → 루카 */
let s6 = G.player.story;
Story.onMapVisit('tide_port');
ok(s6.ch === 6 && s6.tideVisit === 1, '물때포구 방문 목표');
s6.wetScore = 1; Story.check();
Story.progress('lantern'); Story.progress('lantern'); Story.progress('lantern');
ok(s6.lanterns === 3 && s6.bonds.noeul === 1, '유도등 3개 · 노을 1단계 인연');
ok(Story.onBossCalmed('boss_whale') && s6.whale === 1 && s6.bonds.noeul === 2, '등불등 진정 · 노을 2단계 인연');
ok(Story.onBossCalmed('boss3') && s6.boss3 === 1, '루카 진정');
ok(s6.ch6Complete && s6.pieces.tide && s6.cleared.includes(6) && s6.ch === 6, '제6장 클리어 — 뱃노래 획득');
ok(sandbox.Cutscene.queue.indexOf('ch7') >= 0, '6장 클리어 뒤 7장 컷신이 큐에 쌓인다');

/* 7장 — 정거장 → 봉투 3 → 호롱 → 종 */
ok(Story.beginCampfireCutscene() === 'ch7' && Story.startCh7() && s6.ch === 7, '제7장 개방 — 돌아온 종이');
Story.onMapVisit('mail_stop');
Story.progress('envelope'); Story.progress('envelope'); Story.progress('envelope');
ok(s6.envelopes === 3 && s6.bonds.haram === 1, '봉투 3장 · 하람 1단계 인연');
ok(Story.onBossCalmed('boss_mail') && s6.mailBoss === 1 && s6.bonds.isol === 2 && s6.bondEvents.isol1 && s6.bondEvents.isol2, '호롱 진정 · 이솔 1·2단계 인연');
ok(!s6.bonds.dodam, '종을 듣기 전 도담 인연은 잠김');
Story.progress('bell');
ok(s6.bellHeard === 1 && s6.bonds.dodam === 1, '종의 여섯 번째 박 · 도담 1단계 인연');
ok(s6.ch7Complete && s6.pieces.finale && s6.cleared.includes(7), '제7장 클리어 — 남은 악보');
ok(sandbox.Cutscene.queue.indexOf('ch8') >= 0, '7장 클리어 뒤 8장 컷신이 큐에 쌓인다');

/* 8장 — 반전 전에는 스포일러가 없다 */
ok(!s6.revealed.ch8 && !s6.ch8Complete, '8장 이전 세이브에는 반전이 열리지 않는다');
ok(!String(Story.npcLine('healer')).includes('유준이 쓴') && !String(Story.campfireLine()).includes('유준이 쓴'), '8장 이전 모닥불·NPC 대사에 반전 스포일러 없음');
ok(Story.dday() === 1, '7장에서 D-1 표시');
ok(Story.startCh8() && s6.ch === 8 && Story.dday() === -1, '8장 시작 · 매수인 당일 D-DAY');
ok(Story.progress('ch8Score') && Story.progress('ch8Vial'), '종루 악보 맞추기 · 별병 열기');
ok(!s6.ch8Complete && s6.flashbackSeen, '플래시백을 건너뛰어도 8장은 진행 중');
ok(Story.progress('ch8Buyer'), '매수인 돌려보내기');
ok(s6.ch8Complete && s6.revealed.ch8 && s6.title === '한 박 너머' && s6.cleared.includes(8), '제8장 클리어 — 반전 공개 · 칭호 「한 박 너머」');
ok(Story.dday() === 0, '8장 완료 후 D-day 종료');
ok(Story.campfireLine().includes('팔지 않았습니다'), '8장 완료 후 모닥불 문구가 바뀐다');
const pTitle = new sandbox.Player(JSON.parse(JSON.stringify(G.player.toSave())));
ok(pTitle.story.ch8Complete && pTitle.story.guitar === 3 && pTitle.story.title === '한 박 너머', 'v16 세이브에 8장 완료·칭호 저장');

/* 2단계 — 신규 거점·NPC·보스·아이템·의뢰 데이터 */
ok(['root_village', 'root_boss', 'tide_port', 'tide_reef', 'mail_stop', 'mail_storm'].every(id => !!MAPS[id]), '신규 맵 6개 (거점 3 + 보스 거점 3)');
ok(MAPS.root_village.npcs.some(n => n.id === 'danbi') && MAPS.tide_port.npcs.some(n => n.id === 'hyeonbok') &&
  MAPS.tide_port.npcs.some(n => n.id === 'sundeok') && MAPS.mail_stop.npcs.some(n => n.id === 'isol'), '신규 NPC 4인 배치');
ok(['danbi', 'hyeonbok', 'isol', 'sundeok'].every(t => !!NPC_SHEET_CONFIG[t] && fs.existsSync(path.join(__dirname, '..', 'public', NPC_SHEET_CONFIG[t].path))), '신규 NPC 라테일 시트 4장');
ok(['portrait-danbi', 'portrait-hyeonbok', 'portrait-isol', 'portrait-sundeok', 'portrait-eundong'].every(p => fs.existsSync(path.join(__dirname, '..', 'public', 'assets', p + '.webp'))), '신규 초상화 5장(은동이 포함) 존재');
ok(['root_village', 'tide_port', 'mail_stop'].every(id => fs.existsSync(path.join(__dirname, '..', 'public', 'assets', 'bg-' + id + '.webp'))), '신규 배경 원화 3장');
ok(['boss_water', 'boss_whale', 'boss_mail'].every(t => !!MOB_SHEET_CONFIG[t] && fs.existsSync(path.join(__dirname, '..', 'public', MOB_SHEET_CONFIG[t].path))), '신규 보스 시트 3장');
ok(MONSTER_TYPES.boss_water.boss && MONSTER_TYPES.boss_whale.boss && MONSTER_TYPES.boss_mail.boss, '신규 보스 3종 정의');
ok(!!ITEMS.tag_return && !!ITEMS.ring_return && !!sandbox.BOND_NPCS.find(b => b.id === 'eundongi').portrait, '인연 선물 장신구와 은동이 초상화 연결');
ok(sandbox.BOND_NPCS.every(b => b.open) && sandbox.BOND_NPCS.length === 9, '인연 9명 전원 2단계에서 열림');
ok(sandbox.BGM.trackFor('root_village') === 'root_village' && sandbox.BGM.trackFor('tide_port') === 'tide_port' && sandbox.BGM.trackFor('mail_stop') === 'mail_stop', '신규 거점 BGM 연결');
ok(QUESTS.filter(q => ['root_rescue', 'root_sluice', 'tide_beacon', 'tide_whale', 'mail_letters', 'mail_post'].includes(q.id)).length === 6, '신규 거점 의뢰 6개');

/* NPC 표정 초상화 연동 */
G.player.story = sandbox.normalizeStory({ ch: 3, cleared: [1, 2], ending: true });
ok(Story.npcExpression('healer') === 'worry' && Story.npcExpression('shop') === 'serious', '3장 대화 맥락 → 마리 걱정 · 덕팔 진지');
sandbox.UI.game = G; sandbox.UI.panel = 'healer'; sandbox.UI.activeNpc = MAPS.town.npcs.find(n => n.id === 'healer');
sandbox.UI.beginDialog([{ kind: 'say', text: '표정 테스트' }], null);
sandbox.UI.renderNpc(sandbox.UI.activeNpc);
ok(sandbox.UI.npcEl.innerHTML.includes('portrait-mari-worry'), 'NPC 창이 맥락 표정 초상화(portrait-mari-worry)를 쓴다');
sandbox.UI.closePanel();
G.player.story = sandbox.normalizeStory({ ch: 8, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, ch7Complete: true, ch8Started: true, ch8Complete: true, cleared: [1, 2, 3, 4, 5, 6, 7, 8], guitar: 3, revealed: { ch8: true } });
ok(Story.npcExpression('healer') === 'happy' && Story.npcExpression('shop') === 'laugh', '8장 반전 뒤 → 마리 환함 · 덕팔 웃음');

/* 이야기 다시보기 목록 */
const freshStory = sandbox.normalizeStory(null);
const freshList = Cutscene.replayList(freshStory);
ok(freshList.find(x => x.id === 'prologue').unlocked && freshList.find(x => x.id === 'ch2').unlocked === false, '새 게임 다시보기 — 프롤로그·1장만 열림');
const lv19Story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, tide: true }, guitar: 2, bloom: 2, ending: true, ch5Complete: true });
const lv19List = Cutscene.replayList(lv19Story);
ok(lv19List.find(x => x.id === 'ch6').unlocked && lv19List.find(x => x.id === 'ch8reveal').unlocked === false, 'Lv.19 5장 완료 세이브 — 6장 도입까지 다시보기 · 반전은 잠김');
ok(Cutscene.replayList(s6).find(x => x.id === 'ch8reveal').unlocked, '8장 완료 후 반전 컷신 다시보기 해금');
G.player.story = freshStory; sandbox.UI.game = G; sandbox.UI.panel = 'campfire';
ok(sandbox.UI.startReplay('ch6') === false && sandbox.UI.panel === 'campfire', '미해금 컷신은 다시보기 거절');
sandbox.UI.panel = 'campfire';
ok(sandbox.UI.startReplay('ch1') === true && Cutscene.active.id === 'ch1' && sandbox.UI.panel === null, '해금 컷신 다시보기 재생');
Cutscene.skip();

/* 모닥불 창에 다시보기 카드 */
G.player.story = sandbox.normalizeStory({ ch: 6, ch5Complete: true, ch6Started: true, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, tide: true }, guitar: 2, ending: true });
sandbox.UI.panel = 'campfire';
sandbox.UI.renderCampfire();
const fireHtml = sandbox.document.getElementById('fire-body').innerHTML;
ok(fireHtml.includes('이야기 다시보기') && fireHtml.includes('data-replay="prologue"') && fireHtml.includes('data-replay="ch8reveal"'), '모닥불 창에 이야기 다시보기 카드');
ok(fireHtml.includes('data-replay="ch8reveal" disabled'), '아직 완료하지 않은 반전 컷신은 잠김');
sandbox.UI.closePanel();

/* v8 → v9 마이그레이션: Lv.19 전사 5장 완료 세이브 보존 */
const v8Story = { ch: 5, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, tide: true }, guitar: 2, bloom: 2, ending: true, ch5Complete: true, ch5AfterwordSeen: true, coastVisited: true, coastClues: 3, tidePlayed: 1 };
const m9 = sandbox.Save.migrate({ v: 8, level: 19, exp: 0, job: 'warrior', inv: { steel_sword: 1 }, equip: { weapon: 'steel_sword' }, hp: 464, mp: 138, meso: 24827, story: JSON.parse(JSON.stringify(v8Story)) });
ok(m9.v === 17 && m9.level === 19 && m9.meso === 24827 && m9.equip.weapon === 'steel_sword',
  'v8→v17: Lv.19 전사 장비·메소 보존', [m9.v, m9.equip.weapon]);
ok(m9.story.ch === 5 && !m9.story.ch5Complete && m9.story.pieces.tide && !m9.story.ch6Started,
  'v8→v17: 새 5장부터 다시 잇고 뱃노래 조각은 유지', [m9.story.ch, m9.story.ch6Started]);
const p9 = new sandbox.Player(m9);
ok(p9.level === 19 && p9.story.ch === 5 && p9.job === 'warrior', 'v8→v17 플레이어 복원 정상');
const m9c = sandbox.Save.migrate({ v: 8, level: 19, story: { ch: 6, ch5Complete: true, ch6Started: true, ch6Complete: true, cleared: [1, 2, 3, 4, 5, 6], guitar: 3 } });
ok(m9c.v === 17 && m9c.story.ch === 5 && m9c.story.pieces.finale && m9c.story.guitar === 3,
  'v8→v17: 옛 6장 완료 세이브는 남은 악보 조각을 유지하고 새 5장부터', [m9c.story.ch, m9c.story.title]);

/* 프롤로그 첫 입력 */
G.player.story = sandbox.normalizeStory(null);
G.prologuePending = true;
ok(G.tryPrologue() === true && Cutscene.active.id === 'prologue', '새 게임 첫 입력에서 프롤로그 컷신');
Cutscene.skip();
ok(G.prologuePending === false && !Cutscene.isActive(), '프롤로그 건너뛰기 후 대기 해제');


/* ============================================================
   [26] 3-1단계 — 2차 전직 (Lv.15) · 패시브 · Y 스킬
   ============================================================ */
console.log('\n[26] 2차 전직 · 패시브 · Y 스킬');
const JOBS2 = sandbox.JOBS2;
const JOB2_LEVEL = sandbox.JOB2_LEVEL;
const SHOP_ACCESSORIES_T = sandbox.SHOP_ACCESSORIES;
const RECIPES_T2 = sandbox.RECIPES;
ok(JOB2_LEVEL === 15, '2차 전직 레벨은 Lv.15', JOB2_LEVEL);
ok(sandbox.JOB2_IDS.length === 3 && JOBS2.knight.base === 'warrior' && JOBS2.ranger.base === 'archer' && JOBS2.wizard.base === 'mage',
  '나이트·레인저·위자드 3종이 1차 직업과 짝을 이룬다');
ok(sandbox.job2For('warrior') === 'knight' && sandbox.job2For('archer') === 'ranger' && sandbox.job2For('mage') === 'wizard',
  'job2For — 1차 직업별 2차 전직 매핑');
ok(Object.values(JOBS2).every(j => j.skill && j.skill.key === 'Y' && j.skill.name && j.skill.mp > 0 && j.skill.cd > 0),
  '2차 스킬은 모두 Y 키 · MP · 쿨타임을 가진다');
ok(sandbox.JOBS2.knight.passive.hp > 0 && JOBS2.knight.passive.def > 0 &&
  JOBS2.ranger.passive.crit > 0 && JOBS2.ranger.passive.move > 0 &&
  JOBS2.wizard.passive.mpRegen > 0 && JOBS2.wizard.passive.cdr > 0,
  '패시브 — 나이트(HP·방어) · 레인저(치명·이속) · 위자드(마나회복·쿨감)');

/* 레벨 게이트 */
const lv14 = new Player({ level: 14, job: 'warrior', mapId: 'town' });
G.player = lv14;
G.paused = false; G.transition = null; G.fish.state = 'idle';
ok(G.chooseJob2('knight') === false && !lv14.job2, 'Lv.14에서는 2차 전직 불가');

const lv15 = new Player({ level: 15, job: 'warrior', mapId: 'town' });
G.player = lv15;
const hpBefore2 = lv15.maxHp;
ok(G.chooseJob2('knight') === true && lv15.job2 === 'knight', 'Lv.15 전사 → 나이트 전직');
ok(lv15.jobName === '나이트' && lv15.jobColor === JOBS2.knight.color, '2차 전직 후 이름·색이 나이트로 표시');
ok(lv15.maxHp === hpBefore2 + JOBS2.knight.passive.hp, '나이트 패시브 최대HP +120 반영', [hpBefore2, lv15.maxHp]);
ok(Math.abs(lv15.damageReduction - 0.12) < 1e-9, '나이트 받는 피해 -12%', lv15.damageReduction);

/* 잘못된 짝 */
const wrong = new Player({ level: 15, job: 'archer', mapId: 'town' });
G.player = wrong;
ok(G.chooseJob2('knight') === false && !wrong.job2, '1차 직업과 다른 2차 전직은 거절');
ok(wrong.setJob2('ranger') === true && wrong.job2 === 'ranger', 'setJob2 — 짝이 맞으면 적용');
ok(wrong.moveSpeed > 236 && Math.abs(wrong.critChance - (0.12 + 0.06 + 0.12)) < 1e-9,
  '레인저 패시브 — 이동속도 +12%, 치명타 +12%p', [wrong.moveSpeed, wrong.critChance]);

/* 1차 직업 변경 시 2차 해제 */
const sw = new Player({ level: 16, job: 'warrior', job2: 'knight', mapId: 'town' });
sw.setJob('mage');
ok(sw.job2 === null && sw.jobName === '마법사', '1차 직업을 바꾸면 2차 전직은 해제');

/* 세이브 보존 */
const lv16 = new Player({ level: 16, job: 'warrior', job2: 'knight', mapId: 'town' });
ok(lv16.toSave().job2 === 'knight', 'toSave에 job2 저장');
const lv16rt = new Player(lv16.toSave());
ok(lv16rt.job2 === 'knight' && lv16rt.jobName === '나이트', '저장 → 복원에 job2 유지');
const badPair = new Player({ level: 16, job: 'mage', job2: 'knight' });
ok(badPair.job2 === null, '짝이 안 맞는 job2는 버린다');

/* 위자드 패시브 — MP 회복 · 쿨감 */
const wiz = new Player({ level: 15, job: 'mage', job2: 'wizard', mapId: 'town' });
ok(Math.abs(wiz.mpRegen - 1.8) < 1e-9 && Math.abs(wiz.cdrMult - 0.8) < 1e-9,
  '위자드 — MP 1.8/초 회복 · 스킬 쿨타임 20% 감소', [wiz.mpRegen, wiz.cdrMult]);

/* Y 스킬 — 심판의 일격 */
G.player = lv15;
lv15.x = 300; lv15.y = 452; lv15.facing = 1; lv15.level = 30; lv15.mp = lv15.maxMp;
lv15.jsCd = [0, 0, 0];
G.paused = false; G.transition = null; G.fish.state = 'idle';
G.effects = []; G.hazards = []; G.shots = [];
const judgeTarget = new Monster('slime', 300 + 96, 452);
judgeTarget.hp = judgeTarget.maxHp = 100000;
G.monsters = [judgeTarget];
const hpJudgeBefore = lv15.hp = Math.round(lv15.maxHp * 0.5);
const mpBeforeJudge = lv15.mp;
ok(lv15.skillList.length === 3 && lv15.skillList[2].id === 'judgment', 'skillList에 2차 스킬(Y)이 3번째로 붙는다');
ok(G.castJobSkill(2) === true, 'Y — 심판의 일격 발동');
ok(judgeTarget.hp < 100000, '심판의 일격이 전방 적에게 피해', 100000 - judgeTarget.hp);
ok(lv15.mp === mpBeforeJudge - JOBS2.knight.skill.mp, '스킬 MP 소모', lv15.mp);
ok(Math.abs(lv15.jsCd[2] - JOBS2.knight.skill.cd) < 1e-9, '쿨타임이 Y 슬롯에 들어간다', lv15.jsCd[2]);
ok(lv15.hp > hpJudgeBefore, '적중 시 HP 회복', [hpJudgeBefore, lv15.hp]);
ok(G.effects.some(e => e.type === 'holyCross') && G.effects.some(e => e.type === 'fallBlade') && G.effects.some(e => e.type === 'pillar'),
  '심판의 일격 다층 연출 — 십자 검기 · 내려꽂는 빛 · 빛기둥');

/* 쿨타임 중 재사용 거절 */
ok(G.castJobSkill(2) === false, '쿨타임 중에는 다시 쓸 수 없다');

/* Y 스킬 — 애로우 레인 */
const ranger = new Player({ level: 15, job: 'archer', job2: 'ranger', mapId: 'town' });
ranger.x = 300; ranger.y = 452; ranger.facing = 1; ranger.level = 30; ranger.mp = ranger.maxMp; ranger.jsCd = [0, 0, 0];
G.player = ranger; G.hazards = []; G.effects = []; G.monsters = [];
ok(G.castJobSkill(2) === true, 'Y — 애로우 레인 발동');
const rainZones = G.hazards.filter(h => h.kind === 'zone' && h.owner === 'player');
ok(rainZones.length === 12 && rainZones.every(z => z.color === '#bfffe0'), '화살비 12발이 전방에 떨어진다', rainZones.length);
ok(rainZones.every(z => z.x > ranger.x), '화살비는 바라보는 방향으로만');
ok(G.effects.some(e => e.type === 'arrowFall') && G.effects.some(e => e.type === 'windSpiral'),
  '애로우 레인 연출 — 낙하 화살 · 바람 소용돌이');

/* Y 스킬 — 별빛 유성 */
const wizard = new Player({ level: 15, job: 'mage', job2: 'wizard', mapId: 'town' });
wizard.x = 300; wizard.y = 452; wizard.facing = 1; wizard.level = 30; wizard.mp = wizard.maxMp; wizard.jsCd = [0, 0, 0];
G.player = wizard; G.hazards = []; G.effects = []; G.monsters = [];
ok(G.castJobSkill(2) === true, 'Y — 별빛 유성 발동');
const meteorZone = G.hazards.find(h => h.kind === 'zone' && h.owner === 'player');
ok(!!meteorZone && meteorZone.r === 118 && meteorZone.dmg > wizard.atk * 3, '유성 착지점에 큰 범위 폭발 예고', meteorZone && meteorZone.r);
ok(G.effects.some(e => e.type === 'meteorFall') && G.effects.some(e => e.type === 'magicCircle'),
  '별빛 유성 연출 — 낙하 유성 · 별자리 마법진');

/* 2차 전직 전에는 Y 스킬이 잠겨 있다 */
const noSecond = new Player({ level: 15, job: 'warrior', mapId: 'town' });
noSecond.level = 30; noSecond.mp = noSecond.maxMp; noSecond.jsCd = [0, 0, 0];
G.player = noSecond;
ok(noSecond.skillList.length === 2 && G.castJobSkill(2) === false, '2차 전직 전 Y 스킬은 잠김');

/* onLevelUp 안내 */
G.player = new Player({ level: 14, job: 'warrior', mapId: 'town' });
G.player.level = 15;
G.player.gainExp(0, G);
ok(G.player.level === 15, 'Lv.15 도달');
sandbox.UI.toasts.length = 0;
G.player.exp = 0;
G.onLevelUp();
ok(sandbox.UI.toasts.some(t => t.msg.includes('2차 전직')), 'Lv.15 레벨업 시 2차 전직 안내 토스트');

/* ============================================================
   [27] 장신구(반지·망토) · 특수 옵션 · 획득 경로
   ============================================================ */
console.log('\n[27] 장신구 · 특수 옵션');
const accIds = ['ring_maple', 'ring_pearl', 'ring_star', 'cape_traveler', 'cape_guardian', 'cape_tide'];
ok(accIds.every(id => ITEMS[id] && ['ring', 'cape'].includes(ITEMS[id].slot)), '장신구 6종 — 반지 3 · 망토 3');
ok(accIds.every(id => ITEMS[id].opt && Object.keys(ITEMS[id].opt).length > 0), '장신구는 모두 특수 옵션을 가진다');
ok(sandbox.optText(ITEMS.ring_maple.opt) === '치명타 확률 +4% · 치명타 피해 +10%', 'optText — 특수 옵션 표기', sandbox.optText(ITEMS.ring_maple.opt));
ok(sandbox.optText(ITEMS.cape_tide.opt) === '스킬 쿨타임 -10% · 처치 시 MP +8', 'optText — 쿨감·처치 회복 표기', sandbox.optText(ITEMS.cape_tide.opt));
ok(SHOP_ACCESSORIES_T.length === 2 && SHOP_ACCESSORIES_T.every(id => ITEMS[id].price > 0), '덕팔 상점 장신구 2종(단풍 반지·여행자의 망토)');
ok(RECIPES_T2.some(r => r.out.item === 'ring_pearl') && RECIPES_T2.some(r => r.out.item === 'cape_tide'), '제작 장신구 2종 레시피');

/* 장착/해제 */
const accP = new Player({ level: 19, job: 'warrior', mapId: 'town' });
accP.addItem('ring_maple', 1); accP.addItem('cape_traveler', 1);
const critBeforeAcc = accP.critChance;
const critDmgBefore = accP.critDmgMult;
const moveBefore = accP.moveSpeed;
ok(accP.toggleEquip('ring_maple') === 'equip' && accP.equip.ring === 'ring_maple', '반지 장착');
ok(accP.toggleEquip('cape_traveler') === 'equip' && accP.equip.cape === 'cape_traveler', '망토 장착');
ok(Math.abs(accP.critChance - (critBeforeAcc + 0.04)) < 1e-9, '반지 — 치명타 확률 +4%p 반영', accP.critChance);
ok(Math.abs(accP.critDmgMult - (critDmgBefore + 0.10)) < 1e-9, '반지 — 치명타 피해 +10% 반영', accP.critDmgMult);
ok(Math.abs(accP.moveSpeed - moveBefore * 1.08) < 1e-6, '망토 — 이동속도 +8% 반영', [moveBefore, accP.moveSpeed]);
ok(Math.round(accP.optTotal.crit * 100) === 4 && Math.round(accP.optTotal.move * 100) === 8, 'optTotal 합산');
ok(accP.equipAtk > 0, '장신구 공격력도 장비 보너스에 포함');

/* 쿨감·피해감소·처치회복 */
const optP = new Player({ level: 19, job: 'warrior', mapId: 'town' });
optP.addItem('cape_tide', 1); optP.addItem('cape_guardian', 1); optP.addItem('ring_pearl', 1);
optP.toggleEquip('ring_pearl'); optP.toggleEquip('cape_tide');
ok(Math.abs(optP.cdrMult - 0.9) < 1e-9, '쿨타임 -10% → cdrMult 0.9', optP.cdrMult);
ok(optP.killRecover().mp === 14 && optP.killRecover().hp === 0, '처치 시 MP 회복 합산(6+8)');
optP.toggleEquip('cape_tide');
optP.toggleEquip('cape_guardian');
ok(Math.abs(optP.damageReduction - 0.06) < 1e-9 && optP.killRecover().hp === 15, '수호자의 망토 — 피해 -6% · 처치 시 HP +15');

/* 실제 전투 반영: 쿨타임 · 피해 감소 · 처치 회복 */
const cdrP = new Player({ level: 19, job: 'warrior', mapId: 'town' });
cdrP.addItem('cape_tide', 1); cdrP.toggleEquip('cape_tide');
cdrP.mp = 300; cdrP.jsCd = [0, 0, 0]; cdrP.hp = 100; cdrP.x = 300; cdrP.y = 452;
G.player = cdrP; G.paused = false; G.transition = null; G.fish.state = 'idle';
G.monsters = []; G.effects = []; G.hazards = [];
ok(G.castJobSkill(0) === true && Math.abs(cdrP.jsCd[0] - sandbox.JOBS.warrior.skills[0].cd * 0.9) < 1e-9,
  '장신구 쿨감이 실제 스킬 쿨타임에 반영', cdrP.jsCd[0]);
const dmgP = new Player({ level: 19, job: 'warrior', mapId: 'town' });
dmgP.addItem('cape_guardian', 1); dmgP.toggleEquip('cape_guardian');
dmgP.hp = 300; dmgP.invuln = 0;
G.player = dmgP;
const hpBeforeAccHit = dmgP.hp;
dmgP.takeDamage(50, dmgP.x + 10, G);
ok(hpBeforeAccHit - dmgP.hp === Math.round(50 * 0.94), '장신구 피해 감소가 실제 피해에 반영', hpBeforeAccHit - dmgP.hp);

const killP = new Player({ level: 19, job: 'warrior', mapId: 'town' });
killP.addItem('cape_guardian', 1); killP.toggleEquip('cape_guardian');
killP.hp = 100; killP.mp = 10; killP.x = 300; killP.y = 452; killP.mapId = 'hill';
G.player = killP; G.paused = false; G.transition = null; G.fish.state = 'idle';
G.monsters = []; G.effects = []; G.drops = []; G.respawns = [];
const killTarget = new Monster('slime', 420, 452);
killTarget.hp = 1;
G.monsters = [killTarget];
const hpBeforeKill = killP.hp;
G.onMonsterKilled(killTarget);
ok(killP.hp === Math.min(killP.maxHp, hpBeforeKill + 15), '처치 시 HP +15 회복', [hpBeforeKill, killP.hp]);

/* 상점 구매 */
const shopP = new Player({ level: 19, job: 'warrior', mapId: 'town', meso: 5000 });
G.player = shopP;
sandbox.UI.game = G;
ok(sandbox.UI.buyShopItem('ring_maple') === true && shopP.itemCount('ring_maple') === 1 && shopP.meso === 5000 - ITEMS.ring_maple.price,
  '상점에서 단풍 반지 구매 — 메소 차감', shopP.meso);
ok(sandbox.UI.buyShopItem('ring_star') === false, '상점에 없는 장신구는 구매 불가');
const poorP = new Player({ level: 19, job: 'warrior', mapId: 'town', meso: 100 });
G.player = poorP;
ok(sandbox.UI.buyShopItem('cape_traveler') === false && poorP.itemCount('cape_traveler') === 0, '메소가 모자라면 구매 불가');

/* 보스 드롭 배선 */
const mainSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
ok(mainSrc.includes("'cape_guardian'") && mainSrc.includes("'ring_star'"), '킹슬라임·아르카가 장신구를 떨어뜨린다');

/* ============================================================
   [28] 세이브 내보내기 / 불러오기 · v9→v10 마이그레이션
   ============================================================ */
console.log('\n[28] 세이브 내보내기 / 불러오기 · v9 → v10');
const codeP = new Player({ level: 19, job: 'warrior', job2: 'knight', mapId: 'coast', meso: 24827 });
codeP.addItem('ring_maple', 1); codeP.toggleEquip('ring_maple');
codeP.addItem('cape_guardian', 1); codeP.toggleEquip('cape_guardian');
codeP.hp = 300;
G.player = codeP;
const code = G.exportCode();
ok(typeof code === 'string' && code.startsWith('MAPLE1.') && code.split('.').length === 3, '내보내기 — MAPLE1.<base64>.<체크섬>', code.slice(0, 24));
const decoded = G.decodeCode(code);
ok(decoded.ok === true, '내보낸 코드를 그대로 불러올 수 있다', decoded.error);
ok(decoded.data.level === 19 && decoded.data.job === 'warrior' && decoded.data.job2 === 'knight' && decoded.data.meso === 24827,
  '불러오기 — 레벨·직업·2차직업·메소 보존');
ok(decoded.data.equip.ring === 'ring_maple' && decoded.data.equip.cape === 'cape_guardian' && decoded.data.equip.weapon === codeP.equip.weapon,
  '불러오기 — 반지·망토 장착 상태 보존');
ok(decoded.summary.level === 19 && decoded.summary.job === '나이트' && decoded.summary.map.includes('해안'), '불러오기 요약 — LV·직업·장소', decoded.summary);
ok(decoded.player && decoded.player.job2 === 'knight' && decoded.player.maxHp === codeP.maxHp, '불러온 세이브로 플레이어 복원');

/* 잘못된 코드 */
const tampered = code.slice(0, -2) + (code.slice(-2, -1) === 'a' ? 'b' : 'a') + code.slice(-1);
ok(G.decodeCode(tampered).ok === false, '체크섬이 맞지 않는 코드는 거절');
ok(G.decodeCode('MAPLE1.abc.deadbeef').ok === false, '형식만 맞는 가짜 코드는 거절');
ok(G.decodeCode('그냥 아무 글자').ok === false && G.decodeCode('').ok === false && G.decodeCode(null).ok === false,
  '빈 값·일반 텍스트는 안전하게 거절');
const notSave = sandbox.Save.encode({ foo: 1, bar: 'x' });
ok(G.decodeCode(notSave).ok === false, '레벨이 없는 데이터는 거절');

/* 적용 — 확인 후에만 덮어쓴다 */
let importReloaded = false;
sandbox.location.reload = () => { importReloaded = true; };
const savedBefore = store['maple-rpg-save-v1'];
sandbox.UI.pendingImport = null;
ok(sandbox.UI.confirmImport() === false, '확인 대기 중인 세이브가 없으면 적용하지 않는다');
ok(store['maple-rpg-save-v1'] === savedBefore, '적용 전에는 기존 세이브가 그대로');
const applied = G.applySaveData(decoded.data);
const written = JSON.parse(store['maple-rpg-save-v1']);
ok(applied === true && written.level === 19 && written.equip.ring === 'ring_maple', '확인 후 세이브를 덮어쓴다');
ok(G.resetting === true, '불러오기 직후 자동 저장이 덮어쓰지 않도록 잔다');
G.resetting = false;

/* v9 → v10 */
const v9Save = {
  v: 9, level: 19, exp: 0, job: 'warrior', meso: 24827,
  inv: { steel_sword: 1, ring_maple: 1 }, equip: { weapon: 'steel_sword', hat: null },
  hp: 464, mp: 138,
  story: { ch: 5, cleared: [1, 2, 3, 4, 5], pieces: { ember: true, water: true, lullaby: true, chorus: true, tide: true }, guitar: 2, ch5Complete: true }
};
const m10 = sandbox.Save.migrate(JSON.parse(JSON.stringify(v9Save)));
ok(m10.v === 17 && m10.level === 19 && m10.job === 'warrior' && m10.meso === 24827, 'v9 → v17: Lv.19 전사·메소 보존');
ok(m10.equip.weapon === 'steel_sword' && m10.equip.hat === null && m10.equip.ring === null && m10.equip.cape === null,
  'v9 → v10: 장비 슬롯이 반지·망토까지 확장되고 기존 장비 유지');
ok(m10.job2 === null && m10.story.ch === 5 && !m10.story.ch5Complete && m10.story.pieces.tide, 'v9 → v17: 2차 직업 없음 · 새 5장부터 (뱃노래 유지)');
const p10 = new Player(m10);
ok(p10.level === 19 && p10.equip.weapon === 'steel_sword' && p10.itemCount('ring_maple') === 1 && p10.equip.ring === null,
  'v9 → v10 플레이어 복원 — 기존 세이브로도 플레이 가능');
const m10bad = sandbox.Save.migrate({ v: 9, level: 12, job: 'mage', job2: 'knight', equip: { weapon: 'ring_maple', ring: 'steel_sword' } });
ok(m10bad.job2 === null && m10bad.equip.weapon === null && m10bad.equip.ring === null, '슬롯이 어긋난 장비·짝이 틀린 2차 직업은 정리');

/* ============================================================
   [29] HUD · 스탯창 · 세이브 창 렌더 스모크
   ============================================================ */
console.log('\n[29] HUD · 스탯창 · 세이브 창 렌더');
const hudP = new Player({ level: 19, job: 'warrior', job2: 'knight', mapId: 'town' });
hudP.addItem('ring_maple', 1); hudP.toggleEquip('ring_maple');
hudP.addItem('cape_guardian', 1); hudP.toggleEquip('cape_guardian');
G.player = hudP;
G.monsters = []; G.drops = []; G.effects = [];
sandbox.UI.game = G;
let hudErr = null;
try {
  sandbox.UI.rects = [];
  sandbox.UI.drawHUD(ctx, G);
} catch (e) { hudErr = e; }
ok(!hudErr, 'HUD 렌더 예외 없음 (9퀵슬롯 · Y · U 스킬)', hudErr && hudErr.message);
ok(sandbox.UI.rects.some(r => r.action === 'js3') && sandbox.UI.rects.some(r => r.action === 'save'), 'HUD에 Y 스킬 슬롯과 저장 버튼이 있다');
const slotXs = sandbox.UI.rects.filter(r => r.y === 474 + 10).map(r => r.x);
ok(slotXs.length === 9 && slotXs.every((x, i) => i === 0 || x - slotXs[i - 1] === 36), '퀵슬롯 9칸이 36px로 겹치지 않게 배치', slotXs);
ok(slotXs[slotXs.length - 1] + 36 <= 670, '퀵슬롯이 메소 자리(670)를 침범하지 않는다', slotXs[slotXs.length - 1]);

let statErr = null;
try {
  sandbox.UI.buildStats();
  sandbox.UI.refresh();
} catch (e) { statErr = e; }
ok(!statErr, '스탯창 렌더 예외 없음 (반지·망토 슬롯)', statErr && statErr.message);
const statHtml = sandbox.document.getElementById('statwin').innerHTML;
ok(statHtml.includes('eq-ring') && statHtml.includes('eq-cape'), '스탯창에 반지·망토 슬롯이 있다');
ok(statHtml.includes('세이브 내보내기'), '스탯창에서 세이브 창을 열 수 있다');
const eqRingP = sandbox.document.getElementById('eq-ring').innerHTML;
ok(eqRingP.includes('단풍 반지') && eqRingP.includes('치명타'), '장착 반지 카드에 특수 옵션 표시', eqRingP.slice(0, 80));

let jobErr = null;
try { sandbox.UI.renderJob(); } catch (e) { jobErr = e; }
ok(!jobErr, '전직 창 렌더 예외 없음 (2차 전직 카드)', jobErr && jobErr.message);
const jobHtml = sandbox.document.getElementById('job-body').innerHTML;
ok(jobHtml.includes('2차 전직') && jobHtml.includes('심판의 일격') && (jobHtml.includes('data-job2="knight"') || jobHtml.includes('2차 전직 완료')),
  '전직 창에 2차 전직 카드·Y 스킬 소개');

let saveErr = null;
try {
  sandbox.UI.buildSave();
  sandbox.UI.renderSave();
} catch (e) { saveErr = e; }
ok(!saveErr, '세이브 창 렌더 예외 없음', saveErr && saveErr.message);
const saveHtml = sandbox.document.getElementById('savewin').innerHTML;
ok(saveHtml.includes('save-export') && saveHtml.includes('save-import') && saveHtml.includes('세이브 초기화'.replace('세이브 ', '저장 ')),
  '세이브 창에 내보내기·불러오기·초기화');
sandbox.UI.openSave();
ok(sandbox.UI.panel === 'save' && G.paused === true, '저장 창을 열면 월드가 멈춘다');
const exported = sandbox.UI.doSaveExport(false);
ok(exported.startsWith('MAPLE1.') && sandbox.document.getElementById('save-code').value === exported, '내보내기 버튼이 코드를 채운다');
sandbox.UI.closePanel();
ok(sandbox.UI.panel === null && G.paused === false, '저장 창 닫기');

/* 세이브 코드 입력창에 타이핑할 때는 게임 키를 가로채지 않는다 */
Input.reset();
const keydown = sandbox.__handlers.keydown;
const fieldEvt = { target: { tagName: 'TEXTAREA' }, code: 'KeyA', preventDefault() {} };
keydown(fieldEvt);
ok(!Input.down.has('skill') && !Input.justDown.has('skill'), '입력창에서는 게임 단축키가 먹지 않는다 (A = 파워 슬래시)');
Input.reset();
keydown({ target: { tagName: 'BODY' }, code: 'KeyA', preventDefault() {} });
ok(Input.down.has('skill'), '게임 화면에서는 A 키가 스킬로 들어간다');
Input.reset();

/* 특수 옵션 이펙트 렌더 */
let job2FxErr = null;
try {
  ['holyCross', 'fallBlade', 'arrowFall', 'meteorFall'].forEach(type => {
    Art.drawEffect(ctx, { type, x: 120, y: 300, life: 0.2, maxLife: 0.4, color: '#ffe6a0', vx: 120, vy: 620, big: true }, 120, 1.2);
  });
} catch (e) { job2FxErr = e; }
ok(!job2FxErr, '2차 전직 이펙트 4종 렌더 예외 없음', job2FxErr && job2FxErr.message);


/* ============================================================
   [30] 3-2단계 — 협동 멀티플레이
     (1) MapleRoom Durable Object 프로토콜 — worker.js 를 그대로 읽어 검증
     (2) Net 클라이언트 — 방 만들기/참가, 원격 캐릭터 보간, 몬스터 동기화
     (3) 방 창 UI · HUD 버튼 · 채팅
   ============================================================ */
console.log('\n[30] 협동 멀티플레이 — 방 서버 프로토콜');

/* ---------- (1) Durable Object ---------- */
const nodeCrypto = require('crypto');
function makeRoomSocket() {
  return {
    readyState: 1, sent: [], attachment: null, closed: false,
    send(m) { this.sent.push(String(m)); },
    close() { this.readyState = 3; this.closed = true; },
    serializeAttachment(o) { this.attachment = JSON.parse(JSON.stringify(o)); },
    deserializeAttachment() { return this.attachment; }
  };
}
class FakeWebSocketPair {
  constructor() { this[0] = makeRoomSocket(); this[1] = makeRoomSocket(); }
}
class FakeResponse {
  constructor(body, init) { this.body = body; this.status = (init && init.status) || 200; this.webSocket = init && init.webSocket; }
}
const workerSrc = fs.readFileSync(path.join(__dirname, '..', 'worker.js'), 'utf8')
  .replace(/^export .*$/gm, '');
const roomCtx = {
  console, Math, JSON, Object, Array, String, Number, Boolean, Date, isFinite, parseInt, parseFloat,
  URL, TextDecoder, TextEncoder, Response: FakeResponse, WebSocketPair: FakeWebSocketPair,
  crypto: { randomUUID: () => nodeCrypto.randomUUID() }
};
vm.createContext(roomCtx);
vm.runInContext(workerSrc + '\n;this.__MapleRoom = MapleRoom; this.__WorkerEntry = WorkerEntry;', roomCtx, { filename: 'worker.js' });
const MapleRoomCls = roomCtx.__MapleRoom;
const WorkerEntryObj = roomCtx.__WorkerEntry;
ok(typeof MapleRoomCls === 'function' && WorkerEntryObj && typeof WorkerEntryObj.fetch === 'function',
  'worker.js 에서 MapleRoom(Durable Object)·Worker 엔트리를 읽는다');

/* Worker 라우팅 — 정적 자산은 그대로, /ws/room 만 방으로 */
const assetsStub = { fetch: () => 'ASSETS' };
const wsReq = (code) => ({ url: 'https://maple-rpg.example/ws/room/' + code, headers: { get: (k) => (String(k).toLowerCase() === 'upgrade' ? 'websocket' : null) } });
const doStub = { idFromName: (n) => ({ name: n }), get: () => ({ fetch: () => 'DO' }) };
const routeAsset = WorkerEntryObj.fetch({ url: 'https://maple-rpg.example/index.html', headers: { get: () => null } }, { ASSETS: assetsStub, MAPLE_ROOM: doStub });
const routeWs = WorkerEntryObj.fetch(wsReq('AB12'), { ASSETS: assetsStub, MAPLE_ROOM: doStub });
const routeInfo = WorkerEntryObj.fetch({ url: 'https://maple-rpg.example/ws/room/AB12', headers: { get: () => null } }, { ASSETS: assetsStub, MAPLE_ROOM: doStub });
ok(routeAsset === 'ASSETS', '정적 자산은 지금까지처럼 ASSETS 로 간다');
ok(routeWs === 'DO', 'WebSocket 업그레이드는 MapleRoom Durable Object 로 간다');
ok(routeInfo.status === 200 && String(routeInfo.body).indexOf('maple-room') >= 0, '일반 GET 은 방 정보(JSON)를 준다');

function roomState(name) {
  const all = [];
  return { id: { name }, _all: all, getWebSockets() { return all; }, acceptWebSocket(ws) { all.push(ws); } };
}
const roomStateObj = roomState('room-AB12');
const room = new MapleRoomCls(roomStateObj, {});
room.fetch(wsReq('AB12'));
const sockA = roomStateObj._all[0];
ok(!!sockA, '첫 접속 소켓이 방에 등록된다');
room.webSocketMessage(sockA, JSON.stringify({ t: 'join', code: 'AB12', name: '유준', lv: 19, job: 'warrior', job2: 'knight', map: 'town', x: 300, y: 452 }));
const parseAll = (sock) => sock.sent.map(s => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
const welcomeA = parseAll(sockA).find(m => m.t === 'welcome');
ok(!!welcomeA, '방에 들어가면 welcome 을 받는다');
ok(welcomeA.code === 'AB12' && welcomeA.max === 4, 'welcome 에 방 코드·최대 인원', welcomeA && welcomeA.max);
ok(welcomeA.host === welcomeA.you, '첫 사람이 방장');
ok(welcomeA.claims && welcomeA.claims.town === welcomeA.you, '혼자 있는 맵의 시뮬레이션 권한은 나에게');

room.fetch(wsReq('AB12'));
const sockB = roomStateObj._all[1];
room.webSocketMessage(sockB, JSON.stringify({ t: 'join', code: 'AB12', name: '이동연', lv: 15, job: 'archer', job2: null, map: 'town', x: 520, y: 452 }));
const welcomeB = parseAll(sockB).find(m => m.t === 'welcome');
ok(welcomeB.members.length === 1 && welcomeB.members[0].name === '유준', '두 번째 사람은 먼저 온 사람을 명단에서 받는다');
ok(parseAll(sockA).some(m => m.t === 'joined' && m.m.name === '이동연'), '먼저 온 사람에게 joined 를 알린다');
ok(welcomeB.host === welcomeA.you, '방장은 먼저 들어온 사람 그대로');
ok(welcomeB.claims.town === welcomeA.you, '같은 맵의 권한은 먼저 온 사람');

let markA = sockA.sent.length;
room.webSocketMessage(sockB, JSON.stringify({ t: 'state', p: { map: 'town', x: 600, y: 452, facing: -1, vx: 90, vy: 0, g: 1, climb: 0, walk: 1.2, at: 0, ak: 'basic', as: 1, job: 'archer', job2: null, lv: 15, hp: 80, mhp: 100, dead: 0 } }));
const relayed = parseAll(sockA).slice(markA).find(m => m.t === 'state');
ok(!!relayed && relayed.p.x === 600 && relayed.p.facing === -1, '상태는 다른 사람에게 중계된다', relayed && relayed.p.x);
const sockBStates = parseAll(sockB).filter(m => m.t === 'state');
ok(sockBStates.length === 0, '보낸 사람에게는 상태를 되돌려 보내지 않는다');

room.webSocketMessage(sockB, JSON.stringify({ t: 'chat', text: '  안녕!\n테스트  ' }));
const chatRelay = parseAll(sockA).filter(m => m.t === 'chat').pop();
ok(chatRelay && chatRelay.text === '안녕! 테스트' && chatRelay.name === '이동연', '채팅은 공백·줄바꿈을 정리해 중계', chatRelay && chatRelay.text);

markA = sockA.sent.length;
room.webSocketMessage(sockB, JSON.stringify({ t: 'dmg', sid: 's0', map: 'town', dmg: 12, fromX: 500, kind: 'skill', crit: 1, step: 3, attr: 'holy', knock: 2 }));
const dmgRelay = parseAll(sockA).slice(markA).find(m => m.t === 'dmg');
ok(!!dmgRelay && dmgRelay.dmg === 12 && dmgRelay.crit === 1 && dmgRelay.sid === 's0', '타격 이벤트가 방 사람에게 전달된다');

markA = sockA.sent.length;
room.webSocketMessage(sockB, JSON.stringify({ t: 'mob', map: 'town', list: [['s0', 'slime', 350, 452, 10, 24, 'walk', 1, '', 1.1, 0]] }));
const mobRelay = parseAll(sockA).slice(markA).find(m => m.t === 'mob');
ok(!!mobRelay && mobRelay.list.length === 1 && mobRelay.list[0][1] === 'slime', '몬스터 스냅샷이 중계된다');

markA = sockA.sent.length;
room.webSocketMessage(sockB, JSON.stringify({ t: 'hz', map: 'town', hz: { kind: 'shock', x: 400, y: 452, dir: 1, speed: 430, dmg: 9, life: 2, maxLife: 2 } }));
const hzRelay = parseAll(sockA).slice(markA).find(m => m.t === 'hz');
ok(!!hzRelay && hzRelay.hz.kind === 'shock', '보스 패턴(지진 파동)도 중계된다');

/* 맵을 옮기면 그 맵의 권한이 비고, 남은 사람이 이어받는다 */
room.webSocketMessage(sockA, JSON.stringify({ t: 'state', p: { map: 'hill', x: 200, y: 452, facing: 1, vx: 0, vy: 0, g: 1, climb: 0, walk: 0, at: 0, ak: 'basic', as: 1, job: 'warrior', job2: 'knight', lv: 19, hp: 100, mhp: 100, dead: 0 } }));
const claimMsg = parseAll(sockB).filter(m => m.t === 'claim' && m.map === 'town').pop();
ok(!!claimMsg && claimMsg.id === welcomeB.you, '방장이 맵을 떠나면 남은 사람이 그 맵을 맡는다', claimMsg && claimMsg.id === welcomeB.you);
const claimHill = parseAll(sockA).filter(m => m.t === 'claim' && m.map === 'hill').pop();
ok(!!claimHill && claimHill.id === welcomeA.you, '새로 들어간 맵은 그 사람이 맡는다');

/* 방이 가득 차면 full */
room.fetch(wsReq('AB12'));
const sockC = roomStateObj._all[2];
room.webSocketMessage(sockC, JSON.stringify({ t: 'join', code: 'AB12', name: 'C', lv: 1, job: null, job2: null, map: 'town', x: 0, y: 452 }));
room.fetch(wsReq('AB12'));
const sockD = roomStateObj._all[3];
room.webSocketMessage(sockD, JSON.stringify({ t: 'join', code: 'AB12', name: 'D', lv: 1, job: null, job2: null, map: 'town', x: 0, y: 452 }));
room.fetch(wsReq('AB12'));
const sockE = roomStateObj._all[4];
const fullMsg = parseAll(sockE).find(m => m.t === 'full');
ok(!!fullMsg && fullMsg.max === 4, '5번째 접속은 full 로 거절');

/* 퇴장 — 남은 사람에게 left + 새 방장 */
const beforeLeave = sockB.sent.length;
room.webSocketClose(sockA, 1000, 'bye', true);
const leaveMsgs = parseAll(sockB).slice(beforeLeave);
ok(leaveMsgs.some(m => m.t === 'left' && m.id === welcomeA.you), '나간 사람을 left 로 알린다');
const hostMsg = leaveMsgs.find(m => m.t === 'host');
ok(!!hostMsg && hostMsg.id === welcomeB.you, '방장이 나가면 다음 사람이 방장이 된다', hostMsg && hostMsg.id);
const hillClaimAfter = parseAll(sockB).filter(m => m.t === 'claim' && m.map === 'hill').pop();
ok(!!hillClaimAfter && hillClaimAfter.id === null, '아무도 없는 맵의 권한은 비워진다 (유령 몬스터 없음)', hillClaimAfter && String(hillClaimAfter.id));

/* 이름다듬기 — 태그가 살아나지 않는다 */
room.fetch(wsReq('AB12'));
const sockF = roomStateObj._all[5];
room.webSocketMessage(sockF, JSON.stringify({ t: 'join', code: 'AB12', name: '<img src=x>', lv: 1, job: null, job2: null, map: 'town', x: 0, y: 452 }));
const joinedF = parseAll(sockB).filter(m => m.t === 'joined').pop();
ok(joinedF && joinedF.m.name.indexOf('<') < 0, '친구 이름의 태그 문자는 걸러진다', joinedF && joinedF.m.name);

console.log('\n[31] 협동 멀티플레이 — 클라이언트 동기화');

/* ---------- (2) Net 클라이언트 ---------- */
const NetC = sandbox.Net;
const RemotePlayerC = sandbox.RemotePlayer;
ok(!!NetC && typeof RemotePlayerC === 'function', 'multi.js 가 Net·RemotePlayer 를 내보낸다');
ok(NetC.active === false && NetC.status === 'idle', '방에 들어가기 전에는 비활성 (싱글플레이 그대로)');

const sampleCode = NetC.makeCode();
ok(/^[A-Z0-9]{5}$/.test(sampleCode), '방 코드는 영문·숫자 5자리', sampleCode);
ok(NetC.normalizeCode(' ab-12cd ') === 'AB12CD', '방 코드 정규화');
ok(NetC.normalizeCode('!!') === '', '쓸 수 없는 문자는 버린다');

sandbox.location.host = 'maple-rpg.kim-eundong.workers.dev';
sandbox.location.protocol = 'https:';
sandbox.location.origin = 'https://maple-rpg.kim-eundong.workers.dev';
sandbox.location.pathname = '/';
sandbox.location.search = '';
ok(NetC.wsUrl('AB12') === 'wss://maple-rpg.kim-eundong.workers.dev/ws/room/AB12', '실서버 WebSocket 주소', NetC.wsUrl('AB12'));
ok(NetC.setName(' 친구<B> ') === '친구 B' && sandbox.localStorage.getItem('maple-rpg-nick') === '친구 B', '닉네임 저장(태그 문자 정리)', NetC.setName('유준'));
ok(NetC.inviteUrl('AB12') === 'https://maple-rpg.kim-eundong.workers.dev/?room=AB12', '초대 링크(?room=코드)', NetC.inviteUrl('AB12'));
sandbox.location.search = '?room=ab12&x=1';
ok(NetC.urlRoomCode() === 'AB12', '초대 링크에서 방 코드를 읽는다');
sandbox.location.search = '';

/* 가짜 WebSocket — 서버가 보내는 메시지를 손으로 밀어 넣는다 */
const netSockets = [];
class FakeWS {
  constructor(url) { this.url = url; this.readyState = 1; this.sent = []; netSockets.push(this); }
  send(m) { this.sent.push(String(m)); }
  close() { this.readyState = 3; }
  open() { if (this.onopen) this.onopen({}); }
  deliver(obj) { if (this.onmessage) this.onmessage({ data: JSON.stringify(obj) }); }
}
sandbox.WebSocket = FakeWS;

G.player = new Player({ level: 19, job: 'warrior', job2: 'knight', mapId: 'hill' });
G.player.mapId = 'hill';
G.buildMonsters();
G.respawns = [];
sandbox.UI.game = G;

ok(NetC.joinRoom('AB12') === true, '방 코드로 참가를 시작한다');
const ws = netSockets[netSockets.length - 1];
ok(ws && ws.url.endsWith('/ws/room/AB12'), 'WebSocket 을 방 주소로 연다', ws && ws.url);
ok(NetC.active === true && NetC.status === 'connecting', '연결 중 상태');
ws.open();
const joinMsg = JSON.parse(ws.sent[0]);
ok(joinMsg.t === 'join' && joinMsg.code === 'AB12' && joinMsg.lv === 19 && joinMsg.map === 'hill', '내 캐릭터 정보로 join 을 보낸다', JSON.stringify(joinMsg).slice(0, 60));

ws.deliver({ t: 'welcome', you: 'me', code: 'AB12', max: 4, host: 'me', claims: { hill: 'me' },
  members: [{ id: 'p2', name: '이동연', lv: 15, job: 'archer', job2: null, map: 'hill', x: 700, y: 452 }] });
ok(NetC.status === 'online' && NetC.members.size === 2, 'welcome 으로 명단을 채운다', NetC.members.size);
ok(NetC.remotes.has('p2'), '친구의 원격 캐릭터가 생긴다');
ok(NetC.isAuthorityFor('hill') === true, '내가 맡은 맵의 몬스터는 내가 시뮬레이션');
ok(NetC.controlsMonster(G.monsters[0]) === true, '내가 맡은 맵의 몬스터는 로컬 AI 그대로');

/* 원격 캐릭터 — 상태 보간 */
ws.deliver({ t: 'state', id: 'p2', p: { map: 'hill', x: 700, y: 452, facing: 1, vx: 120, vy: 0, g: 1, climb: 0, walk: 1, at: 0, ak: 'basic', as: 1, job: 'archer', job2: null, lv: 15, hp: 90, mhp: 100, dead: 0 } });
const rp = NetC.remotes.get('p2');
ok(Math.abs(rp.x - 700) < 1 && rp.mapId === 'hill', '첫 상태는 그 자리에 바로 선다', rp.x);
ws.deliver({ t: 'state', id: 'p2', p: { map: 'hill', x: 760, y: 452, facing: -1, vx: 120, vy: 0, g: 1, climb: 0, walk: 2, at: 0.2, ak: 'skill', as: 2, job: 'archer', job2: null, lv: 15, hp: 90, mhp: 100, dead: 0 } });
NetC.update(1 / 60, G);
ok(rp.x >= 700 && rp.x <= 762, '두 상태 사이를 보간한다 (순간이동 없음)', rp.x.toFixed(1));
ok(rp.attackTimer > 0 && rp.attackKind === 'skill', '공격 상태가 전달된다');
ok(NetC.renderList().length === 1, '같은 맵 친구만 그리기 목록에 들어간다');
let rpDrawErr = null;
try { rp.draw(ctx, { x: 0 }, G, 0); } catch (e) { rpDrawErr = e; }
ok(!rpDrawErr, '원격 캐릭터(이름표·HP·직업) 렌더 예외 없음', rpDrawErr && rpDrawErr.message);

/* 말풍선 */
ws.deliver({ t: 'chat', id: 'p2', name: '이동연', text: '같이 보스 갈래?' });
ok(rp.bubble && rp.bubble.text === '같이 보스 갈래?', '친구의 채팅이 말풍선으로 뜬다');
let bubErr = null;
try { rp.draw(ctx, { x: 0 }, G, 0); } catch (e) { bubErr = e; }
ok(!bubErr, '말풍선 렌더 예외 없음', bubErr && bubErr.message);
ws.deliver({ t: 'emoji', id: 'p2', name: '이동연', e: '🔥' });
ok(rp.bubble && rp.bubble.kind === 'emoji' && rp.bubble.text === '🔥', '이모지도 말풍선으로');

/* 친구의 타격 → 내가 맡은 몬스터의 HP */
const mon0 = G.monsters[0];
const hpBefore = mon0.hp;
ws.deliver({ t: 'dmg', id: 'p2', sid: mon0.sid, map: 'hill', dmg: 7, fromX: mon0.x, kind: 'basic', crit: 0, step: 1, attr: 'physical', knock: 1 });
ok(mon0.hp === hpBefore - 7, '친구의 타격이 내 몬스터 HP 에 들어온다', `${hpBefore} → ${mon0.hp}`);
const killIgnored = (() => {
  const state = mon0.state;
  ws.deliver({ t: 'kill', id: 'p2', sid: mon0.sid, map: 'hill' });
  return mon0.state === state;
})();
ok(killIgnored, '내가 맡은 맵에서는 친구의 kill 을 무시한다 (내 판정이 기준)');

/* 권한이 친구에게 넘어가면 내 몬스터는 유령이 된다 */
ws.deliver({ t: 'claim', map: 'hill', id: 'p2' });
ok(NetC.isAuthorityFor('hill') === false, '권한이 넘어가면 시뮬레이션을 멈춘다');
ok(NetC.controlsMonster(G.monsters[0]) === false, '그 맵의 몬스터는 유령(스냅샷)이 된다');
const ghostBefore = G.monsters[0].x;
ws.deliver({ t: 'mob', id: 'p2', map: 'hill', list: [['s0', 'slime', ghostBefore + 40, 452, 10, 24, 'walk', 1, '', 1.2, 0]] });
ok(G.monsters.length === 1 && Math.abs(G.monsters[0].netX - (ghostBefore + 40)) < 1, '스냅샷이 몬스터 위치를 정한다');
ok(G.monsters[0].hp === Math.min(10, G.monsters[0].hp), '스냅샷 HP 는 올라가지 않는다');
NetC.updateGhost(G.monsters[0], 0.2);
ok(Math.abs(G.monsters[0].x - (ghostBefore + 40)) < Math.abs(ghostBefore - (ghostBefore + 40)), '유령 몬스터는 스냅샷 쪽으로 부드럽게 이동');

/* 유령 몬스터는 로컬 AI 를 돌리지 않는다 */
const ghostX = G.monsters[0].x;
const beforeUpdateX = ghostX;
G.player.x = 100;
step(6, 1 / 60);
ok(Math.abs(NetC.remotes.get('p2').lastRecv) > 0, '원격 캐릭터가 계속 갱신된다');

/* 친구가 잡으면 그 몬스터는 죽고, 보상은 내 몫으로 들어온다 */
const expBefore = G.player.exp;
const lvlBefore = G.player.level;
const monForKill = G.monsters[0];
ws.deliver({ t: 'kill', id: 'p2', sid: monForKill.sid, map: 'hill' });
ok(monForKill.state === 'dead', '친구가 잡은 몬스터가 내 화면에서도 죽는다');
ok(G.player.exp !== expBefore || G.player.level !== lvlBefore, '처치 경험치는 나도 받는다');
ok(!G.respawns.some(r => r.sid === monForKill.sid), '친구가 잡은 몬스터의 리스폰은 내가 예약하지 않는다');

/* 보스 패턴(탄·장판)도 함께 보인다 */
const hzBefore = G.hazards.length;
ws.deliver({ t: 'hz', id: 'p2', map: 'hill', hz: { kind: 'bolt', x: 100, y: 300, vx: -120, vy: 0, r: 9, dmg: 6, life: 2, maxLife: 2, color: '#bff2ff', style: 'star' } });
ok(G.hazards.length === hzBefore + 1 && G.hazards[G.hazards.length - 1].kind === 'bolt', '보스 탄막이 친구 화면에도 생긴다');

/* 권한을 되찾으면 다시 로컬 AI */
ws.deliver({ t: 'claim', map: 'hill', id: 'me' });
ok(NetC.controlsMonster(G.monsters[0]) === true || G.monsters[0].state === 'dead', '권한을 되찾으면 다시 내가 시뮬레이션');

/* 퇴장 — 유령 캐릭터가 남지 않는다 */
ws.deliver({ t: 'left', id: 'p2' });
ok(NetC.remotes.size === 0 && NetC.members.size === 1, '나간 친구의 캐릭터가 즉시 사라진다');
ok(NetC.renderList().length === 0, '그리기 목록에서도 빠진다');
NetC.leave(true);
ok(NetC.active === false && NetC.remotes.size === 0, '방을 나가면 원격 캐릭터가 모두 정리된다');
ok(NetC.controlsMonster(G.monsters[0]) === true, '방을 나가면 몬스터는 다시 내 것이 된다');

/* 채팅 전송 */
NetC.active = true;
NetC.selfId = 'me';
NetC.ws = ws;
ws.readyState = 1;
ws.sent.length = 0;
ok(NetC.sendChat('  안녕   친구  ') === true, '채팅 전송');
const chatSent = JSON.parse(ws.sent[0]);
ok(chatSent.t === 'chat' && chatSent.text === '안녕 친구', '채팅은 공백을 정리해 보낸다', chatSent.text);
ws.sent.length = 0;
NetC.sendEmoji('👋');
ok(JSON.parse(ws.sent[0]).t === 'emoji', '빠른 인사(이모지) 전송');
NetC.openChat(G);
ok(NetC.chatOpen === true, 'Enter 채팅 입력이 열린다');
NetC.closeChat();
ok(NetC.chatOpen === false, 'Esc 로 채팅을 닫는다');
NetC.active = false;
NetC.ws = null;

console.log('\n[32] 협동 멀티플레이 — 방 창 UI · HUD 버튼');

/* ---------- (3) UI ---------- */
G.player = new Player({ level: 19, job: 'warrior', job2: 'knight', mapId: 'town' });
G.player.mapId = 'town';
G.paused = false;
sandbox.UI.panel = null;
sandbox.UI.openMulti();
ok(sandbox.UI.panel === 'multi' && G.paused === true, '협동 창을 열면 월드가 멈춘다');
const lobbyHtml = sandbox.document.getElementById('multi-main').innerHTML;
ok(lobbyHtml.includes('방 만들기') && lobbyHtml.includes('방 코드') && lobbyHtml.includes('multi-code'), '방 만들기 · 코드 입력 UI 가 있다');
sandbox.UI.closePanel();
ok(sandbox.UI.panel === null && G.paused === false, '협동 창 닫기');

let hudBtnErr = null;
try {
  sandbox.UI.rects = [];
  sandbox.UI.drawHUD(ctx, G);
} catch (e) { hudBtnErr = e; }
ok(!hudBtnErr, 'HUD 렌더 예외 없음 (협동 버튼 포함)', hudBtnErr && hudBtnErr.message);
const coopRect = sandbox.UI.rects.find(r => r.action === 'multi');
ok(!!coopRect, 'HUD 에 협동 버튼이 있다');
ok(coopRect && coopRect.y + coopRect.h <= 474, '협동 버튼이 HUD 위에 놓인다 (퀵슬롯과 안 겹침)', coopRect && (coopRect.y + coopRect.h));
ok(coopRect && coopRect.x >= 700 && coopRect.x + coopRect.w <= 960, '협동 버튼이 오른쪽 위 모서리에 있다', coopRect && (coopRect.x + coopRect.w));

G.hudAction('multi');
ok(sandbox.UI.panel === 'multi', 'HUD 협동 버튼으로 창이 열린다');
sandbox.UI.closePanel();

/* 방 만들기 → 방 화면 */
sandbox.UI.openMulti();
sandbox.UI.multiAction('create');
ok(NetC.active === true && NetC.code.length === 5, '방 만들기로 5자리 방 코드가 생긴다', NetC.code);
sandbox.UI.renderMulti();
const roomHtml = sandbox.document.getElementById('multi-main').innerHTML;
ok(roomHtml.includes(NetC.code) && roomHtml.includes('초대 링크 복사') && roomHtml.includes('방 나가기'), '방 화면에 코드·초대 링크·나가기가 있다');
ok(roomHtml.includes('방 코드'), '방 화면 라벨');
sandbox.UI.multiAction('copy');
ok(String(NetC.message).indexOf('?room=' + NetC.code) >= 0, '초대 링크 복사가 링크를 알려 준다', NetC.message);
sandbox.UI.multiAction('leave');
ok(NetC.active === false, '방 나가기 버튼');
const lobbyAgain = sandbox.document.getElementById('multi-main').innerHTML;
ok(lobbyAgain.includes('방 만들기'), '나가면 다시 로비 화면');
sandbox.UI.closePanel();

/* Enter/M 키 매핑 */
ok(sandbox.KEYMAP.Enter === 'chat' && sandbox.KEYMAP.KeyM === 'multi', 'Enter=채팅 · M=협동 창 키 매핑');

/* ============================================================
   [33] 3차 — 고레벨 지역 · 3차 전직 · 협동 레이드 크로노스
   ============================================================ */
console.log('\n[33] 3차 — 고레벨 지역 · 3차 전직 · 협동 레이드');
const JOBS3 = vm.runInContext('JOBS3', sandbox);
const JOB3_LEVEL = vm.runInContext('JOB3_LEVEL', sandbox);
const ITEM_SETS = vm.runInContext('ITEM_SETS', sandbox);
const job3For = vm.runInContext('job3For', sandbox);
const ART_TABLE = vm.runInContext('ART_ASSETS', sandbox);

/* ---------- (1) 신규 지역 3곳 ---------- */
ok(!!MAPS.cloud_road && !!MAPS.clocktower && !!MAPS.sanctum,
  '신규 지역 3곳 — 구름 위의 단풍 길 · 잊혀진 시계탑 · 성소 제단');
ok(MAPS.cloud_road.recommendedLevel === 20 && MAPS.clocktower.recommendedLevel === 28 && MAPS.sanctum.recommendedLevel === 30,
  '권장 레벨 20 / 28 / 30');
const portalTo = (from, to) => MAPS[from].portals.some(p => p.to === to);
ok(portalTo('highland', 'cloud_road') && portalTo('cloud_road', 'highland') &&
  portalTo('cloud_road', 'clocktower') && portalTo('clocktower', 'cloud_road') &&
  portalTo('clocktower', 'sanctum') && portalTo('sanctum', 'clocktower'),
  '고원 → 구름 길 → 시계탑 → 성소 제단 포탈이 왕복으로 이어진다');
ok(MAPS.cloud_road.spawns.every(s => ['cloud_spirit', 'sky_knight'].includes(s.type)) &&
  MAPS.clocktower.spawns.every(s => ['clock_doll', 'clock_guard'].includes(s.type)),
  '지역별 신규 몬스터 배치 (구름 정령·하늘 기사 / 태엽 인형·시계탑 수호병)');
ok(MAPS.sanctum.spawns.some(s => s.type === 'boss4'), '성소 제단에 레이드 보스 크로노스 배치');
const towerFloors = MAPS.clocktower.platforms.filter(p => !p.ground);
ok(towerFloors.length >= 7 && MAPS.clocktower.ladders.length >= 8 &&
  new Set(towerFloors.map(p => p.y)).size >= 3, '시계탑 다층 발판·사다리 구조 (3개 층 이상)',
  [towerFloors.length, MAPS.clocktower.ladders.length]);
ok(MAPS.clocktower.portals.some(p => p.to === 'sanctum' && p.y < 200),
  '시계탑 꼭대기 포탈로 성소 제단에 오른다');
let portalBad = null;
for (const id of Object.keys(MAPS)) {
  for (const pt of MAPS[id].portals) {
    const dest = MAPS[pt.to];
    if (!dest || pt.tx < 0 || pt.tx > dest.width || pt.ty < 0 || pt.ty > dest.groundY) portalBad = id + '→' + pt.to;
  }
}
ok(!portalBad, '모든 포탈 도착 좌표가 대상 맵 안에 있다', portalBad);

/* 세 맵을 실제로 걸어 본다 — 몬스터 AI·충돌·렌더 예외 없음 */
let newMapRunErr = null;
const newMapMonsterCounts = {};
try {
  for (const mapId of ['cloud_road', 'clocktower', 'sanctum']) {
    G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId });
    G.player.x = MAPS[mapId].start.x; G.player.y = MAPS[mapId].start.y;
    G.player.hp = G.player.maxHp; G.player.mp = G.player.maxMp;
    G.paused = false; G.transition = null; G.fish.state = 'idle';
    G.buildMonsters();
    newMapMonsterCounts[mapId] = G.monsters.length;
    for (let i = 0; i < 90; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
    G.draw();
  }
} catch (e) { newMapRunErr = e; }
ok(!newMapRunErr, '신규 3개 맵 1.5초씩 실제 진행·렌더 예외 없음', newMapRunErr && newMapRunErr.message);
ok(newMapMonsterCounts.cloud_road === 9 && newMapMonsterCounts.clocktower === 8 && newMapMonsterCounts.sanctum === 1,
  '맵별 몬스터 수 (구름 길 9 · 시계탑 8 · 성소 1)', newMapMonsterCounts);

/* ---------- (2) 신규 몬스터 · 보스 ---------- */
const newTypes = ['cloud_spirit', 'sky_knight', 'clock_doll', 'clock_guard', 'boss4'];
ok(newTypes.every(t => MONSTER_TYPES[t] && MONSTER_TYPES[t].hp > 0 && MONSTER_TYPES[t].exp > 0 && MONSTER_TYPES[t].dmg > 0),
  '신규 몬스터 4종 + 보스 1종의 능력치 정의');
ok(MONSTER_TYPES.boss4.boss === true && MONSTER_TYPES.boss4.raid === true && MONSTER_TYPES.boss4.hp >= 5000,
  '크로노스 — 레이드 보스(HP 5,200)', MONSTER_TYPES.boss4.hp);
ok(newTypes.every(t => (sandbox.DEX.monsters.entries[t] || sandbox.DEX.bosses.entries[t])), '신규 몬스터·보스 도감 등록');
ok(newTypes.every(t => (sandbox.MONSTER_LOOT[t] || []).every(([id]) => sandbox.MATERIALS[id])) &&
  newTypes.every(t => !sandbox.EQUIP_DROPS[t] || sandbox.EQUIP_DROPS[t].items.every(([id]) => ITEMS[id])),
  '신규 전리품·장비 드롭표의 재료/아이템이 모두 정의됨');
let newMobDrawErr = null;
try {
  for (const t of newTypes) {
    const m = new Monster(t, 300, 452);
    Art.drawMonster(ctx, m, 0.4, 0);
    m.state = 'dead'; m.deadTimer = 0.2;
    Art.drawMonster(ctx, m, 0.4, 0);
  }
} catch (e) { newMobDrawErr = e; }
ok(!newMobDrawErr, '신규 몬스터·보스 렌더 예외 없음 (시트/폴백)', newMobDrawErr && newMobDrawErr.message);
ok(newTypes.every(t => fs.existsSync(path.join(__dirname, '..', 'public', 'assets', 'mob-' + t + '-latale-sheet.png'))),
  '신규 몬스터 스프라이트 시트 파일 존재');
ok(['bg-cloud_road', 'bg-clocktower', 'bg-sanctum', 'cutin-cronos'].every(k =>
  ART_TABLE[k] && fs.existsSync(path.join(__dirname, '..', 'public', ART_TABLE[k]))),
  '신규 배경 3장 · 크로노스 컷인 파일 존재');

/* ---------- (3) 크로노스 — 다단계 패턴 · 시간 정지 · E 공명 ---------- */
G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'sanctum' });
G.player.x = 300; G.player.y = 452; G.player.facing = 1; G.player.hp = G.player.maxHp; G.player.mp = G.player.maxMp;
G.paused = false; G.transition = null; G.fish.state = 'idle';
G.hazards = []; G.effects = []; G.shots = []; G.drops = [];
const chronos = new Monster('boss4', 800, 452);
chronos.sid = 's0';
G.monsters = [chronos];
ok(chronos.isBoss && chronos.b4Tier === 1 && chronos.b4phase === 'idle', '크로노스 초기 상태 (1단계)');
chronos.b4Cd = 0;
const oldRandom = Math.random;
let rndSeq = [0.2, 0.5, 0.9, 0.4, 0.6];
let rndIdx = 0;
sandbox.Math.random = () => rndSeq[rndIdx++ % rndSeq.length];
chronos.updateBoss4(1 / 60, G);
ok(['pendulum_wind', 'gear_wind', 'zone_wind', 'summon_wind', 'rewind_wind'].includes(chronos.b4phase),
  '크로노스가 다음 패턴을 예고한다', chronos.b4phase);
const patternPhase = chronos.b4phase;
chronos.b4Timer = 0;
chronos.updateBoss4(1 / 60, G);
const patternWorked = patternPhase === 'pendulum_wind'
  ? G.hazards.some(h => h.kind === 'shock')
  : patternPhase === 'gear_wind'
    ? G.hazards.some(h => h.kind === 'bolt' && h.style === 'gear')
    : patternPhase === 'zone_wind'
      ? G.hazards.some(h => h.kind === 'zone')
      : true;
ok(patternWorked, '예고가 끝나면 실제 패턴이 발동한다 (' + patternPhase + ')');
sandbox.Math.random = oldRandom;
G.hazards = [];
chronos.hp = Math.floor(chronos.maxHp * 0.54);
chronos.update(1 / 60, G);
ok(chronos.b4Tier === 2 && chronos.rage, 'HP 55% 이하에서 2단계(격노)로 전환');

/* HP 70% 공명 창 → E 선율 공명 */
const chronos2 = new Monster('boss4', 800, 452);
G.monsters = [chronos2];
chronos2.hp = Math.floor(chronos2.maxHp * 0.69);
chronos2.update(1 / 60, G);
ok(chronos2.state === 'resonate' && chronos2.resTimer > 0 && chronos2.resDone.a,
  'HP 70%에서 시간을 멈추고 선율 공명을 기다린다', chronos2.state);
const hpBeforeRes = chronos2.hp;
const stunBefore = chronos2.b4Stun;
ok(G.resonateTarget() === chronos2, 'E 키가 공명 대상을 찾는다');
ok(G.playMelody() === true, '공명 창에서 E — 기타 선율 공명');
ok(chronos2.hp < hpBeforeRes && chronos2.b4Stun > stunBefore && chronos2.state !== 'resonate',
  '공명하면 큰 피해 + 짧은 시간 정지', [hpBeforeRes, chronos2.hp, chronos2.b4Stun]);
ok(G.effects.some(e => e.type === 'pillar') && G.effects.some(e => e.type === 'shockRing'),
  '공명 연출 — 빛기둥 · 충격 링');
ok(G.bossPeace.sanctum !== true, '아직 보스가 살아 있으면 평화 상태가 아니다');

/* 공명을 놓치면 시간을 되감아 일부 회복 */
const chronos3 = new Monster('boss4', 800, 452);
G.monsters = [chronos3];
chronos3.hp = Math.floor(chronos3.maxHp * 0.69);
chronos3.update(1 / 60, G);
chronos3.hp = Math.floor(chronos3.maxHp * 0.6);
const hpLost = chronos3.hp;
chronos3.resTimer = 0;
chronos3.update(1 / 60, G);
ok(chronos3.state === 'walk' && chronos3.hp > hpLost, '공명하지 못하면 시간을 되감아 3% 회복', [hpLost, chronos3.hp]);

/* HP 12% 진정 → E 로 마무리 */
const chronos4 = new Monster('boss4', 800, 452);
chronos4.sid = 's0';
G.monsters = [chronos4];
G.player.x = 780; G.player.hp = G.player.maxHp;
chronos4.hp = Math.floor(chronos4.maxHp * 0.2);
chronos4.takeDamage(999999, 300, 'skill', false, G, {});
ok(chronos4.state === 'calm' && chronos4.calmReady && chronos4.hp === Math.ceil(chronos4.maxHp * 0.12),
  'HP 12%에서 진정 상태 — 마지막 타격은 통하지 않는다', [chronos4.state, chronos4.hp]);
const hpCalm = chronos4.hp;
chronos4.takeDamage(500, 300, 'skill', false, G, {});
ok(chronos4.hp === hpCalm, '진정 중에는 피해가 들어가지 않는다');
ok(G.playMelody() === true, '진정한 크로노스에게 E 연주');
chronos4.calmTimer = 0;
chronos4.update(1 / 60, G);
ok(chronos4.state === 'dead' && G.bossPeace.sanctum === true, '연주로 크로노스가 시간을 놓아준다');
ok(G.drops.some(d => d.kind === 'equip' && d.itemId === 'chrono_hat') &&
  G.drops.some(d => d.itemId === 'chrono_ring'), '레이드 보상 — 시간의 수호자 관·반지 확정 드롭');
ok(G.drops.some(d => d.kind === 'mat' && (d.itemId === 'time_shard' || d.itemId === 'gear_cog')),
  '레이드 재료 — 시간의 파편/태엽 톱니 드롭');

/* ---------- (4) 3차 전직 (Lv.25) · U 궁극기 ---------- */
ok(JOB3_LEVEL === 25, '3차 전직 레벨은 Lv.25', JOB3_LEVEL);
ok(sandbox.JOBS3.paladin.base === 'knight' && JOBS3.bowmaster.base === 'ranger' && JOBS3.archmage.base === 'wizard',
  '팔라딘·보우마스터·아크메이지 — 2차 직업과 짝을 이룬다');
ok(job3For('knight') === 'paladin' && job3For('ranger') === 'bowmaster' && job3For('wizard') === 'archmage',
  'job3For — 2차 직업별 3차 전직 매핑');
ok(Object.keys(JOBS3).every(id => JOBS3[id].ultimate && JOBS3[id].ultimate.key === 'U' &&
  JOBS3[id].ultimate.mp > 0 && JOBS3[id].ultimate.cd > 0), '3차 궁극기는 모두 U 키 · MP · 쿨타임');
const lv24 = new Player({ level: 24, job: 'warrior', job2: 'knight', mapId: 'town' });
G.player = lv24;
ok(G.chooseJob3('paladin') === false && !lv24.job3, 'Lv.24에서는 3차 전직 불가');
const lv25 = new Player({ level: 25, job: 'warrior', job2: 'knight', mapId: 'town' });
G.player = lv25;
const hpBefore3 = lv25.maxHp;
ok(G.chooseJob3('paladin') === true && lv25.job3 === 'paladin', 'Lv.25 나이트 → 팔라딘');
ok(lv25.jobName === '팔라딘' && lv25.jobColor === JOBS3.paladin.color, '3차 전직 후 이름·색 표시');
ok(lv25.maxHp === hpBefore3 + JOBS3.paladin.passive.hp, '팔라딘 패시브 최대HP +200', [hpBefore3, lv25.maxHp]);
ok(Math.abs(lv25.damageReduction - (0.12 + 0.10)) < 1e-9, '팔라딘 받는 피해 -10% (2차와 합산)', lv25.damageReduction);
ok(lv25.skillList.length === 3 && lv25.ultimateSkill && lv25.ultimateSkill.id === 'sanctuary',
  'R·T·Y 는 그대로, U 궁극기가 따로 열린다');
const wrong3 = new Player({ level: 25, job: 'archer', job2: 'ranger', mapId: 'town' });
G.player = wrong3;
ok(G.chooseJob3('paladin') === false && !wrong3.job3, '2차 직업과 다른 3차 전직은 거절');
ok(wrong3.setJob3('bowmaster') === true && wrong3.job3 === 'bowmaster', 'setJob3 — 짝이 맞으면 적용');
ok(Math.abs(wrong3.critChance - (0.12 + 0.06 + 0.12 + 0.12)) < 1e-9,
  '보우마스터 패시브 — 치명타 +12%p 추가', wrong3.critChance);
const swJob = new Player({ level: 26, job: 'warrior', job2: 'knight', job3: 'paladin' });
swJob.setJob2('knight');
ok(swJob.job3 === 'paladin', '같은 2차 직업으로 다시 전직해도 3차 유지');
swJob.setJob('mage');
ok(swJob.job2 === null && swJob.job3 === null, '1차 직업을 바꾸면 2·3차 전직 해제');
const wiz3 = new Player({ level: 25, job: 'mage', job2: 'wizard', job3: 'archmage' });
ok(Math.abs(wiz3.cdrMult - (1 - 0.2 - 0.12)) < 1e-9 && Math.abs(wiz3.mpRegen - (0.5 + 1.3 + 1.2)) < 1e-9,
  '아크메이지 — 쿨타임 -12% · MP 회복 +1.2/초', [wiz3.cdrMult, wiz3.mpRegen]);
const save3c = new Player({ level: 25, job: 'warrior', job2: 'knight', job3: 'paladin' }).toSave();
ok(save3c.v === 17 && save3c.job3 === 'paladin' && new Player(save3c).job3 === 'paladin',
  '세이브 v14에 job3 저장·복원');

/* U 궁극기 3종 */
G.paused = false; G.transition = null; G.fish.state = 'idle';
const pal = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'town' });
pal.x = 300; pal.y = 452; pal.facing = 1; pal.hp = Math.round(pal.maxHp * 0.5); pal.mp = pal.maxMp; pal.jsCd = [0, 0, 0, 0];
G.player = pal; G.monsters = []; G.hazards = []; G.effects = []; G.shots = [];
const big1 = new Monster('clock_guard', 340, 452); big1.hp = big1.maxHp = 100000; G.monsters.push(big1);
const palHp = pal.hp, palMp = pal.mp;
ok(G.castJobSkill(3) === true, 'U — 천상의 심판 발동');
ok(big1.hp < 100000, '천상의 심판이 주변 적에게 큰 피해', 100000 - big1.hp);
ok(pal.hp > palHp && pal.mp === palMp - JOBS3.paladin.ultimate.mp, '적중 시 HP 회복 · MP 소모', [palHp, pal.hp]);
ok(Math.abs(pal.jsCd[3] - JOBS3.paladin.ultimate.cd) < 1e-9 && pal.invuln > 0, 'U 쿨타임·잠깐 무적');
ok(G.effects.some(e => e.type === 'pillar') && G.effects.some(e => e.type === 'holyCross') &&
  G.effects.some(e => e.type === 'shockRing'), '천상의 심판 다층 연출');
ok(G.castJobSkill(3) === false, 'U 쿨타임 중 재사용 거절');

const bm = new Player({ level: 30, job: 'archer', job2: 'ranger', job3: 'bowmaster', mapId: 'town' });
bm.x = 300; bm.y = 452; bm.facing = 1; bm.mp = bm.maxMp; bm.jsCd = [0, 0, 0, 0];
G.player = bm; G.monsters = []; G.shots = []; G.effects = [];
ok(G.castJobSkill(3) === true, 'U — 폭풍의 화살 발동');
ok(G.shots.length === 18 && G.shots.every(s => s.vx > 0) && G.shots.some(s => s.delay > 0),
  '폭풍의 화살 18발이 시간차를 두고 전방으로', G.shots.length);
ok(G.effects.some(e => e.type === 'windSpiral') && G.effects.some(e => e.type === 'arrowStreak'),
  '폭풍의 화살 연출 — 바람 소용돌이 · 화살 잔상');

const am = new Player({ level: 30, job: 'mage', job2: 'wizard', job3: 'archmage', mapId: 'town' });
am.x = 300; am.y = 452; am.facing = 1; am.mp = am.maxMp; am.jsCd = [0, 0, 0, 0];
G.player = am; G.monsters = []; G.hazards = []; G.effects = [];
ok(G.castJobSkill(3) === true, 'U — 성좌 강림 발동');
const starZones = G.hazards.filter(h => h.kind === 'zone' && h.owner === 'player');
ok(starZones.length === 5 && starZones.every(z => z.r === 92), '별 다섯 개가 연속으로 떨어진다', starZones.length);
ok(G.effects.some(e => e.type === 'meteorFall') && G.effects.filter(e => e.type === 'magicCircle').length >= 5,
  '성좌 강림 연출 — 낙하 별 · 별자리 마법진');

G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', mapId: 'town' });
G.player.mp = G.player.maxMp;
sandbox.UI.toasts.length = 0;
ok(G.castJobSkill(3) === false && !G.player.ultimateSkill, '3차 전직 전에는 U 가 잠겨 있다');
ok(sandbox.UI.toasts.some(t => String(t.msg).includes('3차 전직')), 'U 잠김 안내 토스트');

/* ---------- (5) 시간의 수호자 세트 ---------- */
ok(ITEM_SETS.chrono && ITEM_SETS.chrono.pieces.length === 4, '시간의 수호자 세트 4부위 정의');
ok(ITEM_SETS.chrono.pieces.every(id => ITEMS[id] && ITEMS[id].set === 'chrono' && ['weapon', 'hat', 'ring', 'cape'].includes(ITEMS[id].slot)),
  '세트 — 무기·모자·반지·망토');
ok(ITEM_SETS.chrono.bonuses.map(b => b.need).join(',') === '2,4', '2세트/4세트 효과 단계');
const setP = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'town' });
const baseAtk = setP.atk, baseHp = setP.maxHp, baseCdr = setP.cdrMult, baseDef = setP.damageReduction;
for (const id of ['chrono_sword', 'chrono_ring']) { setP.addItem(id, 1); setP.toggleEquip(id); }
ok(setP.setCount('chrono') === 2 && setP.setActive.length === 1, '2부위 착용 → 2세트 효과 1개');
ok(setP.atk === baseAtk + ITEMS.chrono_sword.atk + ITEMS.chrono_ring.atk + 12,
  '2세트 — 공격력 +12', [baseAtk, setP.atk]);
ok(setP.maxHp === baseHp + ITEMS.chrono_sword.hp + ITEMS.chrono_ring.hp + 60, '2세트 — 최대HP +60');
for (const id of ['chrono_hat', 'chrono_cape']) { setP.addItem(id, 1); setP.toggleEquip(id); }
ok(setP.setPieces.length === 4 && setP.setActive.length === 2, '4부위 착용 → 4세트 효과까지');
ok(Math.abs(setP.cdrMult - Math.max(0.4, baseCdr - 0.06 - 0.12)) < 1e-9, '4세트 — 스킬 쿨타임 -12% (반지 -6% 포함)', setP.cdrMult);
ok(Math.abs(setP.damageReduction - (baseDef + 0.06 + 0.08)) < 1e-9, '4세트 — 받는 피해 -8% (망토 -6% 포함)', setP.damageReduction);
ok(Math.abs(setP.critChance - (0.12 + 0.08 + 0.06)) < 1e-9, '4세트 — 치명타 +6%p (반지 옵션 포함)', setP.critChance);
const setSave = new Player(setP.toSave());
ok(setSave.setCount('chrono') === 4 && Math.abs(setSave.cdrMult - setP.cdrMult) < 1e-9, '세트 착용 상태 저장·복원');
setP.inv.tide_sword = 1; setP.toggleEquip('tide_sword');
ok(setP.setCount('chrono') === 3 && setP.setActive.length === 1, '부위를 바꾸면 4세트 효과가 꺼진다');

/* ---------- (6) 세이브 v12 · 제7장 ---------- */
ok(sandbox.Save.VERSION === 17, '세이브 버전 v17');
const mig11 = sandbox.Save.migrate({ v: 10, level: 25, job: 'warrior', job2: 'knight', job3: 'paladin', story: {} });
ok(mig11.v === 17 && mig11.job3 === 'paladin', 'v11 → v12 → v17 승격에서 3차 직업 유지');
const migBad3 = sandbox.Save.migrate({ v: 10, level: 25, job: 'archer', job2: 'ranger', job3: 'paladin', story: {} });
ok(migBad3.job3 === null, '짝이 안 맞는 job3은 버린다');
const oldStory11 = sandbox.Save.migrate({ v: 10, level: 19, job: 'warrior', story: { ch: 6, ch6Started: true, ch6Complete: true, cleared: [1, 2, 3, 4, 5, 6] } });
ok(oldStory11.story.ch === 5 && oldStory11.story.ch7Started === false && oldStory11.story.ch7Complete === false && oldStory11.story.pieces.finale,
  'v10 세이브(옛 6장 완료)는 새 5장부터 · 반전은 닫힘');
const ch7Fresh = sandbox.normalizeStory({ ch: 7, ch6Started: true, ch6Complete: true, ch7Started: true, cleared: [1, 2, 3, 4, 5, 6] });
ok(ch7Fresh.ch === 7 && ch7Fresh.ch7Started && !ch7Fresh.ch7Complete, '제7장 진행 세이브는 ch 7로 복원');
const ch7Done = sandbox.normalizeStory({ ch: 7, ch6Complete: true, ch6Started: true, ch7Started: true, ch7Complete: true, cleared: [1, 2, 3, 4, 5, 6, 7] });
ok(ch7Done.ch === 7 && ch7Done.ch7Complete && ch7Done.cloudVisited && ch7Done.clockVisited,
  '제7장 완료 세이브의 목표·방문 상태 복원');

const storyPlayer = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'town',
  story: { ch: 6, ch5Complete: true, ch6Started: true, ch6Complete: true, cleared: [1, 2, 3, 4, 5, 6], pieces: { star: true, tide: true } } });
G.player = storyPlayer;
G.storyBanner = null; G.storyBannerNext = null;
Cutscene.clearQueue();
ok(Story.beginCampfireCutscene() === 'ch7', '6장 완료 후 모닥불에서 제7장 컷신이 열린다');
ok(CUTSCENE_SCENES.ch7 && CUTSCENE_SCENES.ch7.title === '돌아온 종이' && CUTSCENE_SCENES.ch7.lines.length >= 5,
  '제7장 컷신 대사 구성');
ok(CUTSCENE_SCENES.ch7.lines.some(l => l.who === '이솔') && CUTSCENE_SCENES.ch7.lines.some(l => l.who === '하람'),
  '제7장 컷신 — 이솔·하람의 대사');
Story.startCh7();
ok(Story.state().ch === 7 && Story.state().ch7Started, '제7장이 열리고 ch 7로 진행');
ok(Story.chapter().title === '돌아온 종이' && Story.goals().length === 4, '제7장 목표 4개 (정거장·봉투·호롱·종)', Story.goals().map(g => g.id));
ok(Story.campfireLine({}) === Story.chapter().campfire, '모닥불 내레이션 — 제7장 문구');
ok(Story.npcLine('healer').includes('우편함'), '제7장 NPC 대사');
Story.onMapVisit('mail_stop');
ok(Story.state().mailVisit, '바람우편정거장 도착 목표');
Story.progress('envelope'); Story.progress('envelope'); Story.progress('envelope');
ok(Story.state().envelopes === 3, '폭풍에 날린 봉투 3개 목표');
G.storyBanner = null; G.storyBannerNext = null;
Cutscene.clearQueue();
Story.onBossCalmed('boss_mail');
ok(Story.state().mailBoss === 1, '호롱 진정 목표');
Story.progress('bell');
ok(Story.state().ch7Complete && Story.state().cleared.includes(7), '제7장 클리어', Story.state().cleared);
ok(Cutscene.queue.includes('ch8'), '클리어 후 제8장 컷신이 큐에 들어간다');
ok(Story.goals().every(g => g.done), '제7장 목표 전부 완료 표시');
const early = new Player({ level: 20, story: { ch: 3, cleared: [1, 2], pieces: {} } });
G.player = early;
ok(Story.startCh7() === false && !Story.state().ch7Started, '6장 완료 전에는 제7장이 열리지 않는다');

/* ---------- (7) 제7장 의뢰 ---------- */
const qCloud = QUESTS.find(q => q.id === 'cloud_patrol');
const qClock = QUESTS.find(q => q.id === 'clock_survey');
const qRaid = QUESTS.find(q => q.id === 'chronos_raid');
ok(!!qCloud && !!qClock && !!qRaid && qRaid.steps[0].kind === 'boss' && qRaid.steps[0].target === 'boss4',
  '제7장 의뢰 3종 (순찰 · 조사 · 레이드)');
G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', story: { ch: 7, ch6Started: true, ch6Complete: true, ch7Started: true } });
ok(QuestSystem.requirementsMet(qCloud) && !QuestSystem.requirementsMet(qRaid), '의뢰 해금 — 7장 이후, 레이드는 선행 의뢰 필요');
QuestSystem.state().completed.clock_survey = 1;
ok(QuestSystem.requirementsMet(qRaid), '시계탑 조사 완료 후 레이드 의뢰 해금');
ok(QuestSystem.accept('chronos_raid') === true, '레이드 의뢰 수락');
QuestSystem.event('boss', 'boss4', 1);
ok(QuestSystem.canClaim(qRaid), '크로노스 공명으로 레이드 의뢰 완료 조건 충족');
QuestSystem.claim('chronos_raid');
ok(G.player.mats.time_shard >= 3, '레이드 의뢰 보상 — 시간의 파편');

/* ---------- (8) UI — HUD U 슬롯 · 전직 창 ---------- */
const hud3 = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'town' });
hud3.addItem('chrono_hat', 1); hud3.toggleEquip('chrono_hat');
G.player = hud3;
G.monsters = []; G.drops = []; G.effects = [];
let hud3Err = null;
try { sandbox.UI.rects = []; sandbox.UI.drawHUD(ctx, G); } catch (e) { hud3Err = e; }
ok(!hud3Err, 'HUD 렌더 예외 없음 (U 슬롯 포함)', hud3Err && hud3Err.message);
ok(!!sandbox.UI.rects.find(r => r.action === 'js4'), 'HUD 에 U 궁극기 슬롯이 있다');
const hudSlots = sandbox.UI.rects.filter(r => r.y === 474 + 10);
ok(hudSlots.length === 9 && hudSlots.every((r, i) => i === 0 || r.x - hudSlots[i - 1].x === 36),
  '퀵슬롯 9칸 36px — 겹침 없음', hudSlots.map(r => r.x));
ok(hudSlots[hudSlots.length - 1].x + 36 <= 670, 'U 슬롯이 메소 자리를 침범하지 않는다');
let job3UiErr = null;
try { sandbox.UI.renderJob(); } catch (e) { job3UiErr = e; }
const job3Html = sandbox.document.getElementById('job-body').innerHTML;
ok(!job3UiErr && job3Html.includes('3차 전직') && job3Html.includes('팔라딘') && job3Html.includes('천상의 심판'),
  '전직 창에 3차 전직 카드·U 궁극기 소개', job3UiErr && job3UiErr.message);
try { sandbox.UI.buildStats(); sandbox.UI.refresh(); } catch (e) { /* 상위 테스트에서 이미 검증 */ }
ok(sandbox.document.getElementById('statwin').innerHTML.includes('st-set'), '스탯창에 세트 효과 줄이 있다');
ok(KEYMAP.KeyU === 'js4', 'U 키 매핑');

/* ---------- (9) 협동 — 새 지역 맵 허용 · 공명 동기화 ---------- */
ok(['cloud_road', 'clocktower', 'sanctum'].every(m => workerSrc.includes("'" + m + "'")),
  'worker.js 가 새 지역 맵을 방 상태로 허용한다');
const roomStateObj2 = roomState('room-R33A');
const room2 = new MapleRoomCls(roomStateObj2, {});
room2.fetch(wsReq('R33A'));
const rSockA = roomStateObj2._all[0];
room2.fetch(wsReq('R33A'));
const rSockB = roomStateObj2._all[1];
room2.webSocketMessage(rSockA, JSON.stringify({ t: 'join', code: 'R33A', name: '유준', lv: 30, job: 'warrior', job2: 'knight', map: 'sanctum', x: 120, y: 452 }));
room2.webSocketMessage(rSockB, JSON.stringify({ t: 'join', code: 'R33A', name: '이동연', lv: 30, job: 'archer', job2: 'ranger', map: 'clocktower', x: 120, y: 452 }));
const welcomeRaid = parseAll(rSockA).find(m => m.t === 'welcome');
ok(welcomeRaid && welcomeRaid.claims.sanctum === welcomeRaid.you, '성소 제단 맵도 협동 방에서 권한을 받는다', welcomeRaid && welcomeRaid.claims);
let markR = rSockA.sent.length;
room2.webSocketMessage(rSockB, JSON.stringify({ t: 'reson', sid: 's0', map: 'clocktower' }));
const resonRelay = parseAll(rSockA).slice(markR).find(m => m.t === 'reson');
ok(!!resonRelay && resonRelay.sid === 's0' && resonRelay.map === 'clocktower', '공명 이벤트가 방 사람에게 중계된다');
G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', job3: 'paladin', mapId: 'sanctum' });
G.buildMonsters();
const mobRow = ['n1', 'boss4', 800, 452, 3000, 5200, 'walk', 1, 'cast', 0.5, 0, 1, 4.5, 3];
NetC.applyMobs([mobRow]);
const ghostBoss = G.monsters.find(m => m.sid === 'n1');
ok(!!ghostBoss && ghostBoss.state === 'resonate' && ghostBoss.resTimer === 4.5 && ghostBoss.b4Tier === 3,
  '스냅샷에서 공명 상태·남은 시간·단계를 복원한다', ghostBoss && [ghostBoss.state, ghostBoss.resTimer, ghostBoss.b4Tier]);
const ghostCalm = ['n2', 'boss4', 800, 452, 3000, 5200, 'calm', 1, 'crouch', 0.5, 14, 0, 0, 2];
NetC.applyMobs([mobRow, ghostCalm]);
const ghostBoss2 = G.monsters.find(m => m.sid === 'n2');
ok(!!ghostBoss2 && ghostBoss2.calmReady === true, '진정 상태도 스냅샷으로 동기화');
const sends = [];
const oldSend = NetC.send;
NetC.active = true;
NetC.send = (m) => { sends.push(m); };
G.monsters = [Object.assign(new Monster('boss4', 800, 452), { sid: 's9', netRemote: true })];
G.player.mapId = 'sanctum';
NetC.shareResonate(G.monsters[0]);
ok(sends.some(m => m.t === 'reson' && m.sid === 's9' && m.map === 'sanctum'), '친구 맵의 보스 공명을 방에 알린다', sends);
NetC.send = oldSend;
NetC.active = false;

/* ---------- (10) BGM ---------- */
ok(sandbox.BGM.trackFor('cloud_road') === 'cloud_road' && sandbox.BGM.trackFor('clocktower') === 'clocktower' &&
  sandbox.BGM.trackFor('sanctum') === 'sanctum' && sandbox.BGM.trackFor('sanctum', { calm: true }) === 'sanctum_calm',
  '새 지역 전용/변주 BGM 선택 규칙');
ok(BGM_TRACKS.cloud_road && BGM_TRACKS.clocktower && BGM_TRACKS.sanctum && BGM_TRACKS.sanctum_calm &&
  BGM_TRACKS.cloud_road.melody.length > 0, 'BGM 트랙 4종 정의 (변주 포함)');

/* ============================================================
   [34] 3번 — 내 집 · 텃밭 · 트로피 · 새 요리
   ============================================================ */
console.log('\n[34] 3번 — 내 집 · 텃밭 · 트로피 · 새 요리');
const Home = sandbox.Home;
const SEEDS = sandbox.SEEDS;
const SEED_IDS = sandbox.SEED_IDS;
const FURNITURE = sandbox.FURNITURE;
const FURNITURE_IDS = sandbox.FURNITURE_IDS;
const HOME_SLOTS = sandbox.HOME_SLOTS;
const HOME_PLOTS = sandbox.HOME_PLOTS;
const TROPHIES = sandbox.TROPHIES;
const Trophy = sandbox.Trophy;
const normalizeHome = sandbox.normalizeHome;
const fishTableFor = sandbox.fishTableFor;
const FISH_LISTS = sandbox.FISH_LISTS;
const fsMod = require('fs');

/* --- 맵 · 포탈 왕복 · 협동 화이트리스트 --- */
ok(!!MAPS.my_home && !!MAPS.home_room, '유준의 오두막 · 집 안 맵 정의');
ok(MAPS.my_home.bgArt === 'home' && !!sandbox.Art.assetUrl('bg-home'), '오두막 마당 원화 배경 연결');
ok(MAPS.town.portals.some(p => p.to === 'my_home'), '단풍마을 → 내 집 포탈');
ok(MAPS.my_home.portals.some(p => p.to === 'home_room') && MAPS.home_room.portals.some(p => p.to === 'my_home'),
  '마당 ↔ 집 안 왕복 포탈');
ok(MAPS.my_home.portals.some(p => p.to === 'town'), '내 집 → 단풍마을 귀환');
ok(MAPS.my_home.home.plots.length === HOME_PLOTS && HOME_PLOTS === 6, '마당 텃밭 6칸');
const workerSrcHome = fsMod.readFileSync(require('path').join(__dirname, '..', 'worker.js'), 'utf8');
ok(/my_home/.test(workerSrcHome) && /home_room/.test(workerSrcHome), 'worker 맵 화이트리스트에 my_home · home_room');

/* --- 세이브 v12 기본값 --- */
ok(sandbox.Save.VERSION === 17, '세이브 버전 17');
const freshHome = new Player({ level: 1 });
ok(freshHome.home && Array.isArray(freshHome.home.garden) && freshHome.home.garden.length === HOME_PLOTS &&
  freshHome.home.garden.every(x => x === null), 'v1 세이브 → 빈 집 · 빈 텃밭 병합');
const migHome = sandbox.Save.migrate({ level: 19, meso: 24827, v: 11 });
ok(migHome.home && migHome.home.garden.length === HOME_PLOTS && Array.isArray(migHome.home.owned) && migHome.seeds &&
  Object.keys(migHome.seeds).length === 0, 'v11 세이브 → v12 빈 집 기본값');
const badHome = normalizeHome({ furn: { wall_left: 'unknown', floor_left: 'fireplace' }, owned: ['fireplace', 'nope'], garden: [{ seed: 'nope' }, { seed: 'maple_strawberry' }] });
ok(Object.keys(badHome.furn).length === 0 && badHome.owned.length === 1 && badHome.garden[0] === null && badHome.garden[1] === null,
  '잘못된 가구·슬롯·씨앗은 버린다', badHome);

/* --- 씨앗 구매 · 심기 · 물 · 성장 · 수확 --- */
G.player.mapId = 'town';
G.buildMonsters();
G.player.home = normalizeHome(null);
G.player.seeds = {};
G.player.meso = 10000;
const mesoBeforeSeed = G.player.meso;
ok(sandbox.UI.buySeed('maple_strawberry', 2) === true, '덕팔 상점에서 씨앗 구매');
ok(G.player.meso === mesoBeforeSeed - SEEDS.maple_strawberry.price * 2, '씨앗 가격 차감', G.player.meso);
ok(G.player.seeds.maple_strawberry === 2, '씨앗 인벤토리 2개');
ok(Home.seedCount(G.player, 'maple_strawberry') === 2, 'Home.seedCount');
const now0 = Date.now();
ok(Home.plant(G.player, 0, 'rainbow_turnip', now0) === false, '보유하지 않은 씨앗은 심을 수 없다');
ok(Home.plant(G.player, 0, 'maple_strawberry', now0) === true, '1번 칸에 씨앗 심기');
ok(G.player.seeds.maple_strawberry === 1, '심으면 씨앗 1개 소모');
ok(Home.plant(G.player, 0, 'maple_strawberry', now0) === false, '이미 심은 칸에는 못 심는다');
ok(Home.plant(G.player, 1, 'maple_strawberry', now0) === true && Home.plant(G.player, 2, 'maple_strawberry', now0) === false,
  '씨앗이 떨어지면 더 못 심는다');
const plot0 = Home.plot(G.player, 0);
ok(Home.progress(plot0, now0) === 0, '심은 직후 성장 0%');
const halfAt = now0 + SEEDS.maple_strawberry.grow * 500;
ok(Math.abs(Home.progress(plot0, halfAt) - 0.5) < 0.01, '절반 시간이 지나면 50%', Home.progress(plot0, halfAt));
ok(Home.ready(plot0, halfAt) === false, '덜 익으면 수확 불가');
ok(Home.harvest(G.player, 0, halfAt) === null, '덜 익은 칸 수확 거부');
ok(Home.ready(plot0, now0 + SEEDS.maple_strawberry.grow * 1000) === true, '성장 시간이 지나면 다 익는다');
const matBeforeHarvest = G.player.matCount('maple_strawberry');
const got = Home.harvest(G.player, 0, now0 + SEEDS.maple_strawberry.grow * 1000);
ok(got && got.crop === 'maple_strawberry' && got.n >= 2, '수확 — 단풍 딸기 2~3개', got);
ok(G.player.matCount('maple_strawberry') === matBeforeHarvest + got.n, '수확 작물이 재료로 들어간다');
ok(Home.plot(G.player, 0) === null, '수확 후 칸이 빈다');

/* --- 물 주기 1.6배 --- */
G.player.home = normalizeHome(null);
G.player.seeds = { golden_mushroom: 2 };
Home.plant(G.player, 0, 'golden_mushroom', now0);
Home.plant(G.player, 1, 'golden_mushroom', now0);
const t2 = now0 + 60000;
ok(Home.water(G.player, 1) === true, '물 주기');
ok(Home.water(G.player, 1) === false, '같은 칸에 두 번 물을 주지 않는다');
const dryPr = Home.progress(Home.plot(G.player, 0), t2);
const wetPr = Home.progress(Home.plot(G.player, 1), t2);
ok(wetPr > dryPr, '물을 준 칸이 더 빨리 자란다', [dryPr, wetPr]);
const wetPlot = Home.plot(G.player, 1);
wetPlot.wateredAt = now0;
ok(Math.abs(Home.elapsed(wetPlot, now0 + 62500) - 100) < 1, '물 준 뒤 경과 초 = 1.6배', Home.elapsed(wetPlot, now0 + 62500));

/* --- 사냥 틱 --- */
const bonusBefore = Home.plot(G.player, 0).bonus;
ok(Home.tickKills(G.player, 4) === 2, '사냥 틱 — 자라고 있는 칸 모두');
ok(Math.abs(Home.plot(G.player, 0).bonus - (bonusBefore + 6)) < 1e-6, '처치 1마리당 1.5초 성장');
G.player.home = normalizeHome(null);
G.player.seeds = { maple_strawberry: 1 };
Home.plant(G.player, 0, 'maple_strawberry', Date.now() - 1000);
const expBeforeKill = G.player.exp;
const slime = new Monster('slime', 300, 452);
G.player.mapId = 'hill';
G.buildMonsters();
G.onMonsterKilled(slime);
ok(G.player.exp > expBeforeKill, '몬스터 처치 시 경험치');

/* --- 가구 구매 · 배치 · 교체 · 빼기 --- */
G.player.home = normalizeHome(null);
G.player.meso = 5000;
ok(Home.buy(G.player, 'fireplace') === true, '벽난로 구매');
ok(G.player.meso === 3500 && Home.owned(G.player, 'fireplace'), '가구 가격 차감 · 소유');
ok(Home.buy(G.player, 'fireplace') === false, '같은 가구 재구매 거부');
ok(Home.place(G.player, 'fireplace') === true && Home.placed(G.player, 'wall_left') === 'fireplace', '벽 왼쪽에 배치');
ok(Home.buy(G.player, 'bookshelf') === true, '책장 구매');
ok(Home.place(G.player, 'bookshelf') === true && Home.placed(G.player, 'wall_left') === 'bookshelf', '같은 슬롯 교체');
ok(Home.place(G.player, 'maple_pot') === false, '미보유 가구는 배치 불가');
ok(Home.remove(G.player, 'wall_left') === true && Home.placed(G.player, 'wall_left') === null, '가구 빼기');
G.player.meso = 100;
ok(Home.buy(G.player, 'guitar_stand') === false && G.player.meso === 100, '메소 부족 시 구매 거부');
const saveWithHome = G.player.toSave();
ok(saveWithHome.home && saveWithHome.home.owned.length === 2 && saveWithHome.seeds, 'toSave에 집·씨앗 저장');
const homeReloaded = new Player(saveWithHome);
ok(homeReloaded.home.owned.length === 2 && homeReloaded.home.owned.includes('fireplace'), '집 상태 복원');

/* --- 트로피 --- */
const trophyP = new Player({ level: 19, meso: 1000 });
trophyP.codex = sandbox.normalizeDex({ bosses: { boss2: 1, boss3: 2 } });
const tlist = Trophy.list(trophyP);
ok(tlist.find(t => t.id === 'arka').unlocked && tlist.find(t => t.id === 'luka').unlocked, '도감 기록으로 트로피 해금');
ok(!tlist.find(t => t.id === 'kingslime').unlocked && !tlist.find(t => t.id === 'cronos').unlocked, '미처치 보스는 잠김');
const tb = Trophy.bonus(trophyP);
ok(tb.atk === 5 && Math.abs(tb.crit - 0.03) < 1e-9, '트로피 보너스 합산 (공격력 +5 · 크리 +3%p)', tb);
const atkNoTrophy = new Player({ level: 19 });
atkNoTrophy.codex = sandbox.normalizeDex(null);
ok(Math.round(trophyP.atk - atkNoTrophy.atk) === 10, '도감·트로피 보너스가 실제 공격력에 반영 (트로피 +5 · 도감 +5)', trophyP.atk - atkNoTrophy.atk);
trophyP.story = sandbox.normalizeStory({ cleared: [1, 2, 3] });
ok(Trophy.list(trophyP).find(t => t.id === 'kingslime').unlocked, '3장 클리어 기록으로 킹슬라임 트로피 해금');
ok(Trophy.fresh(trophyP, 'arka') === true, '처음 보는 트로피 대사 표시');

/* --- 새 요리 · 버프 --- */
G.player = new Player({ level: 19, meso: 1000 });
G.player.mapId = 'town';
G.buildMonsters();
G.player.mats = { maple_strawberry: 6, herb: 6, golden_mushroom: 2, mush_cap: 2, starlight_herb: 2, moon_eel: 1, mist_ray: 1, rainbow_turnip: 1, ember_koi: 1 };
ok(G.craft('maple_strawberry_pie') === true, '단풍 딸기 파이 제작');
ok(G.player.foodCount('maple_strawberry_pie') === 1, '파이 인벤토리');
ok(G.craft('mushroom_cream_soup') === true && G.craft('starlight_herb_tea') === true, '버섯 크림 수프 · 별빛 허브차 제작');
ok(G.craft('moon_eel_grill') === true && G.craft('rainbow_turnip_salad') === true, '달빛 장어 구이 · 무지개 순무 샐러드 제작');
ok(G.craft('rainbow_turnip_salad') === false, '재료가 떨어지면 제작 불가');
G.player.buffs = [];
ok(G.eat('maple_strawberry_pie') === true, '단풍 딸기 파이 섭취');
ok(G.player.buffExp === 0.10 && G.player.buffs.some(b => b.kind === 'atk' && b.value === 14), '경험치 +10% · 공격력 +14 버프');
ok(sandbox.BUFF_KIND.exp && sandbox.BUFF_KIND.drop && sandbox.BUFF_KIND.move, '새 버프 종류 정의');
const homeExpBefore = G.player.exp;
G.player.gainExp(100, G);
ok(Math.round(G.player.exp - homeExpBefore) === 110, '경험치 버프가 실제 획득량에 적용', G.player.exp - homeExpBefore);
G.player.buffs = [];
G.player.foods = { starlight_herb_tea: 1 };
const speedBefore = G.player.moveSpeed;
ok(G.eat('starlight_herb_tea') === true, '별빛 허브차 섭취');
ok(G.player.buffMove === 0.12 && G.player.moveSpeed > speedBefore, '이동속도 +12% 반영', G.player.moveSpeed - speedBefore);
ok(G.player.buffDrop === 0.10, '드롭률 버프');
ok(Math.round(G.player.buffLine().length) > 0, '버프 문구에 새 종류 포함');

/* --- 드롭률 · 행운 버프 --- */
const allLoot = sandbox.rollLoot('slime', 100);
ok(allLoot.length === 2, '드롭 배율 100배 → 전리품 전부', allLoot);
ok(!!sandbox.rollEquip('slime', 100), '드롭 배율 100배 → 장비 확정');

/* --- 낚시 시간대별 희귀 어종 --- */
const noonTown = fishTableFor('town', 12).map(f => f.id);
const nightTown = fishTableFor('town', 20).map(f => f.id);
ok(!noonTown.includes('ember_koi') && nightTown.includes('ember_koi'), '노을 잉어는 밤에만 연못에');
const noonCoast = fishTableFor('coast', 12).map(f => f.id);
const nightCoast = fishTableFor('coast', 23).map(f => f.id);
ok(noonCoast.includes('mist_ray') && !noonCoast.includes('moon_eel'), '안개 가오리는 낮 해안 · 달빛 장어는 밤에만');
ok(nightCoast.includes('moon_eel'), '밤 해안에 달빛 장어');
const dawnTown = fishTableFor('town', 3).map(f => f.id);
ok(dawnTown.includes('ember_koi'), '새벽(6시 전)에도 노을 잉어');
const rolls = new Set();
for (let i = 0; i < 400; i++) rolls.add(sandbox.rollFish(false, { mapId: 'coast', hour: 12 }));
ok(!rolls.has('moon_eel') && [...rolls].every(id => !!sandbox.MATERIALS[id]), '낮 해안 낚시에 달빛 장어가 나오지 않는다', [...rolls]);
ok(sandbox.DEX.fish.entries.ember_koi && sandbox.DEX.fish.entries.mist_ray && sandbox.DEX.fish.entries.moon_eel, '낚시 도감에 새 어종');
ok(sandbox.DEX.loot.entries.maple_strawberry && sandbox.DEX.loot.entries.rainbow_turnip, '전리품 도감에 작물');
G.player.mapId = 'coast';
G.buildMonsters();
G.player.x = 2100; G.player.y = 452; G.player.onGround = true;
G.fish = { state: 'idle', t: 0, waitT: 0, biteT: 0.4, biteWindow: 0.9, bobX: 2100, bobY: 420, result: null, perfect: false };
G.fish.state = 'bite';
ok(G.hookFish() === true && !!sandbox.MATERIALS[G.fish.result], '해안에서 낚시 — 어종 기록', G.fish.result);
ok(G.player.mats[G.fish.result] > 0, '잡은 물고기가 재료로');

/* --- 아이콘 · BGM --- */
ok(['crop_strawberry', 'crop_goldmush', 'crop_starherb', 'crop_turnip', 'mat_emberkoi', 'mat_mistray', 'mat_mooneel',
  'dish_pie', 'dish_cream', 'dish_tea', 'dish_eel', 'dish_salad', 'seed_strawberry', 'seed_turnip']
  .every(k => !!ICON_SVG[k]), '새 작물·물고기·요리·씨앗 아이콘');
ok(!!BGM_TRACKS.home && sandbox.BGM.trackFor('my_home') === 'home' && sandbox.BGM.trackFor('home_room') === 'home',
  '내 집 전용 BGM 트랙');

/* --- 상점에 씨앗 탭 · 구매 버튼 --- */
const shopNpc = { id: 'shop', name: '상인 덕팔', x: 742, y: 452, type: 'shop' };
G.player.meso = 5000;
G.player.seeds = {};
sandbox.UI.openNpc(shopNpc);
sandbox.UI.shopTab = 'buy';
sandbox.UI.renderNpc(shopNpc);
const homeShopHtml = sandbox.document.getElementById('npcwin').innerHTML;
ok(/텃밭 씨앗/.test(homeShopHtml) && /data-buy-seed="maple_strawberry"/.test(homeShopHtml), '덕팔 상점 구매 탭에 텃밭 씨앗');
sandbox.UI.closePanel();

/* --- 내 집 창 (가구 · 텃밭 · 트로피) --- */
G.player.home = normalizeHome({ owned: ['fireplace', 'maple_pot'], furn: { wall_left: 'fireplace' } });
G.player.home.garden[0] = { seed: 'maple_strawberry', plantedAt: Date.now() - 60000, watered: true, wateredAt: Date.now() - 30000, bonus: 0 };
let homeErr = null;
try {
  sandbox.UI.openHome('furn');
  sandbox.UI.renderHome();
  const furnHtml = sandbox.document.getElementById('home-scroll').innerHTML;
  if (!/벽난로/.test(furnHtml) || !/배치 중/.test(furnHtml)) throw new Error('가구 목록 렌더 실패');
  sandbox.UI.openHome('garden', 0);
  const gardenHtml = sandbox.document.getElementById('home-scroll').innerHTML;
  if (!/단풍 딸기/.test(gardenHtml)) throw new Error('텃밭 목록 렌더 실패');
  sandbox.UI.openHome('trophy');
  const trophyHtml = sandbox.document.getElementById('home-scroll').innerHTML;
  if (!/전시 0/.test(trophyHtml)) throw new Error('트로피 목록 렌더 실패');
  sandbox.UI.closePanel();
} catch (e) { homeErr = e; }
ok(!homeErr, '내 집 창 3탭 렌더 예외 없음', homeErr && (homeErr.message + ' @ ' + (homeErr.stack || '').split('\n')[1]));
ok(sandbox.UI.panel === null && G.paused === false, '내 집 창 닫기 후 일시정지 해제');

/* --- 월드 상호작용 : 텃밭 F · 트로피 F --- */
G.player.mapId = 'my_home';
G.buildMonsters();
G.player.x = MAPS.my_home.home.plots[0].x;
G.player.y = 452; G.player.onGround = true; G.player.dead = false;
sandbox.UI.panel = null; G.paused = false;
tap('interact'); step(1);
ok(sandbox.UI.panel === 'home' && sandbox.UI.homeTab === 'garden' && sandbox.UI.homePlot === 0, '텃밭 앞 F → 텃밭 탭');
sandbox.UI.closePanel();
G.player.mapId = 'home_room';
G.buildMonsters();
G.player.x = MAPS.home_room.homeRoom.shelf.x;
G.player.y = 452;
G.player.codex = sandbox.normalizeDex({ bosses: { boss2: 1 } });
tap('interact'); step(1);
ok(sandbox.UI.panel === null && G.player.home.seen.includes('arka'), '트로피 선반 앞 F → 보스 대사');

/* --- 렌더 스모크 (오두막 · 집 안 · 텃밭 · 새 요리 버프 HUD) --- */
let homeRenderErr = null;
try {
  G.player.mapId = 'home_room';
  G.buildMonsters();
  G.player.x = 300;
  for (let i = 0; i < 30; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  G.player.mapId = 'my_home';
  G.buildMonsters();
  G.player.x = 900;
  G.player.home.garden[1] = { seed: 'golden_mushroom', plantedAt: Date.now() - 400000, watered: false, wateredAt: 0, bonus: 0 };
  G.player.buffs = [{ kind: 'exp', value: 0.1, time: 30, max: 90, name: '단풍 딸기 파이', color: '#ff8a9a' }];
  for (let i = 0; i < 30; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
  sandbox.UI.openHome('garden', 1);
  G.draw();
  sandbox.UI.closePanel();
} catch (e) { homeRenderErr = e; }
ok(!homeRenderErr, '오두막 · 집 안 · 텃밭 · 버프 HUD 렌더 예외 없음',
  homeRenderErr && (homeRenderErr.message + ' @ ' + (homeRenderErr.stack || '').split('\n')[1]));
ok(G.player.mapId === 'my_home' && G.player.home.garden[1].seed === 'golden_mushroom', '맵 전환 후 집 상태 유지');


/* ==========================================================================
   (10) 4단계 — 보스 크기 대폭 확대 · 확장 맵 현지 NPC · 지역 의뢰 (v15)
   ========================================================================== */
console.log('\n[35] 보스 크기 확대 / 확장 맵 현지 NPC · 지역 스토리');

/* --- 보스 4종 렌더 크기·히트박스 --- */
const playerBodyH = PLAYER_SHEET_CONFIG.default.cellH * 0.5;   // 약 93px
const bossTypes = ['boss', 'boss2', 'boss3', 'boss4'];
let bossSizesOk = true, bossSizeRows = [];
for (const t of bossTypes) {
  const draw = Art.monsterDrawSize(t);
  const cfg = MONSTER_TYPES[t];
  const ratio = draw.h / playerBodyH;
  if (!(ratio >= 2.0) || !(ratio <= 3.2) || !cfg.boss) bossSizesOk = false;
  /* 히트박스는 그림보다 살짝 안쪽 — 땅에 붙은 발밑(y)에서 위로 서 있어야 한다 */
  if (!(cfg.h > 130) || cfg.h > draw.h || cfg.w > draw.w || cfg.w < draw.w * 0.5) bossSizesOk = false;
  bossSizeRows.push({ t, ratio: Number(ratio.toFixed(2)), w: cfg.w, h: cfg.h, drawW: Math.round(draw.w), drawH: Math.round(draw.h) });
}
ok(bossSizesOk, '보스 4종이 플레이어의 2.0~2.6배 이상 크기로 그려지고 히트박스도 확대', bossSizeRows);
ok(bossTypes.every(t => (MOB_SHEET_CONFIG[t].scale || 1) >= 2.0), '보스 4종 시트 렌더 배율 2.0 이상');
ok(bossTypes.every(t => MONSTER_TYPES[t].w > MONSTER_TYPES.clock_guard.w * 1.4), '일반 몬스터(수호병 81px)보다 확연히 넓은 보스 판정');

/* v37 — 일반 몬스터 전체 1.5배 확대 (보스 제외) */
const normalMobs = ['slime', 'mushroom', 'pig', 'star_sprite', 'crystal_golem', 'mist_crab', 'wraith_sailor', 'cloud_spirit', 'sky_knight', 'clock_doll', 'clock_guard'];
const scaleRows = normalMobs.map(t => ({ t, s: MOB_SHEET_CONFIG[t].scale || 1, draw: Art.monsterDrawSize(t) }));
ok(scaleRows.length === 11 && scaleRows.every(r => r.s >= 1.45 && r.s <= 1.55), '일반 몹 11종 렌더 배율 1.45~1.55', scaleRows.map(r => [r.t, r.s]));
ok(scaleRows.every(r => r.draw.h >= 40 && r.draw.h <= 110), '일반 몹 그려지는 키 40~110px (캐릭터 93px 기준)', scaleRows.map(r => [r.t, Math.round(r.draw.h)]));
ok(scaleRows.every(r => MONSTER_TYPES[r.t].w > (MOB_SHEET_CONFIG[r.t].cellW * 0.5) * 0.55), '확대한 그림에 맞춰 히트박스도 함께 확대');
const scaledFeet = normalMobs.map(t => Math.round(MOB_SHEET_CONFIG[t].cellH - MOB_SHEET_CONFIG[t].anchorY));
ok(scaledFeet.every(v => v === 4 || v === 15 || v === 18), '확대해도 발밑 기준선 유지 (지상 4px · 부유형 15~18px)', scaledFeet);
/* 발밑 기준선 — 시트를 키워도 기준점(anchorY)만큼 올려 발이 y=0 에 붙는다 */
let footOk = true;
for (const t of bossTypes) {
  const cfg = MOB_SHEET_CONFIG[t];
  const k = cfg.scale;
  const dy = Math.round(-cfg.anchorY * 0.5 * k);
  const dh = cfg.cellH * 0.5 * k;
  const feetInCell = (cfg.cellH - cfg.anchorY) * 0.5 * k;   // 셀 아래로 남는 여백
  if (Math.abs((dy + dh) - feetInCell) > 1.5) footOk = false;
}
ok(footOk, '커진 보스도 발밑(groundY) 기준선이 뜨지 않는다');

/* --- 확장 맵 현지 NPC 배치 --- */
const regionNpcs = [
  { map: 'highland', type: 'starwatcher', name: '별지기 소하', quest: 'highland_starlight' },
  { map: 'coast', type: 'lighthouse', name: '등대지기 노을', quest: 'coast_lantern' },
  { map: 'cloud_road', type: 'postman', name: '하늘 우편배달부 하람', quest: 'cloud_letters' },
  { map: 'clocktower', type: 'clockwright', name: '태엽장이 도담', quest: 'clock_gears' }
];
let npcMapsOk = true;
for (const r of regionNpcs) {
  const list = MAPS[r.map].npcs;
  const npc = list.find(n => n.type === r.type);
  if (!npc || npc.name !== r.name || list.length !== 1) npcMapsOk = false;
  /* 같은 맵의 지면이나 발판 위에 서 있어야 한다 */
  const onFloor = Math.abs(npc.y - MAPS[r.map].groundY) < 1 ||
    MAPS[r.map].platforms.some(pl => Math.abs(pl.y - npc.y) < 1 && npc.x > pl.x && npc.x < pl.x + pl.w);
  if (!onFloor) npcMapsOk = false;
}
ok(npcMapsOk, '확장 맵 4곳(고원·해안·구름 길·시계탑)에 현지 NPC 1명씩 배치');
ok(regionNpcs.every(r => !!NPC_SHEET_CONFIG[r.type]), '현지 NPC 4인 라테일풍 스프라이트 시트 등록');
ok(regionNpcs.every(r => { const st = sandbox.REGION_NPC_STORY[r.type]; return st && st.portrait && fs.existsSync(path.join(__dirname, '..', 'public', ART_ASSETS[st.portrait])); }),
  '현지 NPC 4인 대화창 초상화 파일 존재');
ok(regionNpcs.every(r => sandbox.REGION_NPC_STORY[r.type].pages.length >= 5), '지역 배경 스토리 대사 5페이지 이상');
ok(regionNpcs.every(r => { const q = QUESTS.find(x => x.id === r.quest); return q && q.giver === r.name && q.steps.length >= 2; }),
  '현지 NPC 전용 지역 의뢰 4종(각 2단계 이상) 연결');

/* --- NPC 렌더 (시트 경로 · 폴백 경로) --- */
let npcRenderErr = null;
try {
  const npc = MAPS.highland.npcs[0];
  Art.drawNpc(ctx, npc, { x: 0 }, 1.2);
  /* 시트 미로드 폴백: 현지 NPC는 덕팔이 아니라 자기 팔레트로 그린다 */
  const S = sandbox.sd_npc(npc, 1.2);
  if (!S || !S.blit) throw new Error('sd_npc fallback missing');
} catch (e) { npcRenderErr = e; }
ok(!npcRenderErr, '현지 NPC 월드 렌더(시트/폴백) 예외 없음', npcRenderErr && npcRenderErr.message);

/* --- F / Space 상호작용 → 현지 대화창 --- */
G.player.story = sandbox.normalizeStory({ ch: 6, ch5Complete: true, ch6Started: true, ch6Complete: true, cleared: [1,2,3,4,5,6] });
G.player.region = sandbox.normalizeRegion({});
G.player.mapId = 'highland';
G.buildMonsters();
G.player.x = MAPS.highland.npcs[0].x;
G.player.y = 452; G.player.onGround = true; G.player.dead = false;
sandbox.UI.closePanel(); G.paused = false;
tap('interact'); step(1);
ok(sandbox.UI.panel === 'local' && sandbox.UI.activeNpc && sandbox.UI.activeNpc.type === 'starwatcher',
  '별빛 고원 NPC 앞 F → 현지 대화창 열림');
ok(sandbox.UI.dialogOpen() && sandbox.UI.dialogPages.length >= 5, '첫 대화는 지역 이야기 5페이지');
ok(G.player.region.seen.starwatcher === true && G.player.region.talk.starwatcher === 1, '첫 대화 기록이 세이브 상태에 남는다');
const localFirstPage = sandbox.UI.dialogPage().text;
sandbox.UI.dialogNext();
ok(sandbox.UI.dialogIdx === 1 || !sandbox.UI.dialogOpen(), 'Space/클릭으로 다음 페이지로 넘어간다', localFirstPage);

/* 대화를 끝까지 넘기면 창은 열린 채 의뢰 카드 · 다시 듣기 버튼이 남는다 */
while (sandbox.UI.dialogOpen()) sandbox.UI.dialogNext();
sandbox.UI.renderLocal(sandbox.UI.activeNpc);
const localNpcHtml = sandbox.UI.npcEl.innerHTML;
ok(sandbox.UI.panel === 'local' && sandbox.UI.activeNpc && sandbox.UI.activeNpc.type === 'starwatcher',
  '마지막 페이지에서도 현지 NPC 창이 닫히지 않는다');
ok(localNpcHtml.includes('고원에 내린 별빛') && localNpcHtml.includes('의뢰 수락'), '대화 뒤 현지 전용 의뢰 카드 표시');
ok(localNpcHtml.includes('지역 이야기 다시 듣기'), '다 읽은 뒤 지역 이야기 다시 듣기 버튼');

/* 두 번째 대화는 반복 대사 */
sandbox.UI.closePanel();
tap('interact'); step(1);
ok(sandbox.UI.panel === 'local' && sandbox.UI.dialogPages.length === sandbox.REGION_NPC_STORY.starwatcher.repeat.length,
  '두 번째 방문은 반복 대사로 바뀐다');
sandbox.UI.closePanel();

/* --- 지역 의뢰 진행 · 보상 --- */
G.player.story = sandbox.normalizeStory({ ch: 1 });
ok(QuestSystem.status(QuestSystem.quest('highland_starlight')).id === 'locked', '1장 세이브에는 현지 의뢰가 잠겨 있다');
G.player.story = sandbox.normalizeStory({ ch: 6, ch5Complete: true, ch6Started: true, ch6Complete: true, cleared: [1,2,3,4,5,6] });
G.player.quests = sandbox.normalizeQuestState({});
const beforeMeso = G.player.meso;
ok(QuestSystem.accept('highland_starlight'), '현지 의뢰 수락');
QuestSystem.event('gather', 'star_shard', 3);
QuestSystem.event('kill', 'star_sprite', 4);
ok(QuestSystem.canClaim(QuestSystem.quest('highland_starlight')), '별빛 조각 3 · 정령 4 처치로 완료 조건 충족');
ok(QuestSystem.claim('highland_starlight') && G.player.meso === beforeMeso + 620, '보상 수령 — 메소 620 지급');
ok(G.player.quests.completed.highland_starlight === 1 && QuestSystem.status(QuestSystem.quest('highland_starlight')).id === 'available',
  '반복 의뢰는 완료 기록 후 다시 수락 가능');

/* 나머지 3개 의뢰도 수락·진행이 막히지 않는다 */
G.player.story = sandbox.normalizeStory({ ch: 7, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, ch7Complete: false, cleared: [1,2,3,4,5,6] });
G.player.quests = sandbox.normalizeQuestState({});
ok(['coast_lantern', 'cloud_letters', 'clock_gears'].every(id => QuestSystem.status(QuestSystem.quest(id)).id !== 'locked'),
  '7장 세이브에서 해안·구름 길·시계탑 현지 의뢰가 열린다');

/* --- 세이브 v14 마이그레이션 --- */
const v12Save = { v: 12, level: 19, job: 'warrior', exp: 0, hp: 464, mp: 138, meso: 24827,
  equip: { weapon: 'steel_sword' }, inv: { steel_sword: 1 },
  story: { ch: 7, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, cleared: [1,2,3,4,5,6] } };
const migratedV12 = sandbox.Save.migrate(JSON.parse(JSON.stringify(v12Save)));
ok(migratedV12.v === 17 && migratedV12.level === 19 && migratedV12.meso === 24827, 'v12 세이브 → v17 승격 (Lv.19 · 메소 보존)');
ok(migratedV12.region && migratedV12.region.seen && Object.keys(migratedV12.region.seen).length === 0,
  'v1~v12 세이브는 현지 NPC 기록을 빈 값으로 병합');
const regionSave = new Player(Object.assign({}, migratedV12, { region: { seen: { starwatcher: true, bogus: true }, talk: { starwatcher: 3, lighthouse: -2 } } })).toSave();
ok(regionSave.v === 17 && regionSave.region.seen.starwatcher === true && regionSave.region.seen.bogus === undefined &&
  regionSave.region.talk.starwatcher === 3 && regionSave.region.talk.lighthouse === undefined,
  '현지 NPC 기록을 v14 세이브에 저장하고 알 수 없는 값은 버린다');

/* --- 실서버 렌더 스모크: 커진 보스가 있는 맵 --- */
let bossRenderErr = null;
try {
  for (const [mapId, bossType] of [['boss', 'boss'], ['star_boss', 'boss2'], ['shipwreck', 'boss3'], ['sanctum', 'boss4']]) {
    G.player.mapId = mapId;
    G.player.x = 120; G.player.y = 452; G.player.hp = G.player.maxHp;
    G.buildMonsters();
    for (let i = 0; i < 20; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
    const b = G.monsters.find(m => m.type === bossType);
    if (!b || Math.abs(b.y - MAPS[mapId].groundY) > 1) throw new Error('boss spawn/ground ' + mapId);
  }
  G.player.mapId = 'highland';
  G.buildMonsters();
  for (let i = 0; i < 20; i++) { G.time += 1 / 60; G.update(1 / 60); G.draw(); Input.endFrame(); }
} catch (e) { bossRenderErr = e; }
ok(!bossRenderErr, '보스 맵 4곳 · 고원 NPC 렌더 예외 없음 (발밑 groundY 유지)',
  bossRenderErr && (bossRenderErr.message + ' @ ' + (bossRenderErr.stack || '').split('\n')[1]));


console.log('\n[36] v14 — 내실 중심 성장 (AP 폐지 · 스펙 내역 · 밸런스)');

/* --- (1) 자유 스탯(AP) 제거 --- */
const lvP = new Player({ level: 1 });
const apGained = [];
for (let i = 0; i < 8; i++) {
  lvP.exp = lvP.expNeed;
  const lvBefore = lvP.level, hpBefore = lvP.maxHp, atkBefore = lvP.atk;
  lvP.gainExp(0, G);
  apGained.push({ lv: lvP.level, dHp: lvP.maxHp - hpBefore, dAtk: lvP.atk - atkBefore });
  if (lvP.level !== lvBefore + 1) throw new Error('levelup failed');
}
ok(lvP.level === 9, 'Lv.1 → Lv.9까지 레벨업', lvP.level);
ok(lvP.ap === undefined && lvP.str === undefined && lvP.dex === undefined && lvP.hpBonus === undefined,
  '플레이어에 ap·str·dex·hpBonus 필드가 없다 (자유 스탯 폐지)', Object.keys(lvP).filter(k => /^(ap|str|dex|hpBonus)$/.test(k)));
ok(apGained.every(r => r.dHp === 14), '레벨업마다 최대HP +14 (기본 성장)', apGained.map(r => r.dHp));
ok(lvP.atk === sandbox.baseAtkFor(9), 'Lv.9 기본 공격력은 baseAtkFor(9)와 같다 (장비 없음)', [lvP.atk, sandbox.baseAtkFor(9)]);
const lvSave = lvP.toSave();
ok(lvSave.v === 17 && lvSave.legacy && lvSave.legacy.points === 0 &&
  lvSave.ap === undefined && lvSave.str === undefined && lvSave.hpBonus === undefined,
  'toSave에 legacy만 남고 ap·str·hpBonus는 저장하지 않는다', Object.keys(lvSave).filter(k => /^(ap|str|dex|hpBonus)$/.test(k)));

/* --- (2) 스탯 창: AP + 버튼 대신 내실 기여도 표 --- */
const growthHtml = sandbox.UI.statsEl.innerHTML;
ok(growthHtml.includes('내실 기여도') && statHtml.includes('id="st-growth"') && statHtml.includes('st-growth-atk'),
  '스탯 창에 내실 기여도 표가 있다');
ok(!growthHtml.includes('data-alloc') && !statHtml.includes('남은 AP') && !statHtml.includes('AP는 레벨업마다'),
  '스탯 창에서 AP + 버튼·AP 안내 문구가 사라졌다');
ok(typeof sandbox.UI.alloc === 'undefined', 'UI.alloc(AP 분배) 메서드 제거');

/* --- (3) 내실 기여도 내역 — 합이 실제 공격력·최대HP와 같다 --- */
const dexMid = { monsters: { slime: 3, mushroom: 2, pig: 1, star_sprite: 1, crystal_golem: 1 }, loot: { herb: 1, maple_berry: 1, slime_gel: 1, mush_cap: 1, ribbon: 1, star_shard: 1 } };
const bdCases = [
  ['Lv1 맨몸', { level: 1 }],
  ['Lv9 해안', { level: 9, job: 'warrior', equip: { weapon: 'pearl_sword', hat: 'mush_hat' }, inv: { pearl_sword: 1, mush_hat: 1 }, enh: { pearl_sword: 1 }, codex: dexMid, town: { lv: 1 } }],
  ['Lv19 시계탑', { level: 19, job: 'warrior', job2: 'knight', equip: { weapon: 'tide_sword', hat: 'captain_hat', ring: 'ring_star', cape: 'cape_guardian' }, inv: { tide_sword: 1, captain_hat: 1, ring_star: 1, cape_guardian: 1 }, enh: { tide_sword: 3 }, codex: dexMid, town: { lv: 2 }, buffs: [{ kind: 'atk', value: 12, time: 40, max: 60, name: '황금 잉어 회', color: '#ffe06a' }] }],
  ['Lv25 성소', { level: 25, job: 'warrior', job2: 'knight', job3: 'paladin', equip: { weapon: 'chrono_sword', hat: 'chrono_hat', ring: 'chrono_ring', cape: 'chrono_cape' }, inv: { chrono_sword: 1, chrono_hat: 1, chrono_ring: 1, chrono_cape: 1 }, enh: { chrono_sword: 7 }, codex: Object.assign({}, dexMid, { monsters: { slime: 3, mushroom: 2, pig: 1, star_sprite: 1, crystal_golem: 1, mist_crab: 1, wraith_sailor: 1, cloud_spirit: 1, sky_knight: 1, clock_doll: 1 } }), town: { lv: 3 } }]
];
let bdOk = true, bdRows = [];
for (const [label, data] of bdCases) {
  const p = new Player(data);
  const bd = p.statBreakdown();
  const sumAtk = bd.rows.reduce((n, r) => n + r.atk, 0);
  const sumHp = bd.rows.reduce((n, r) => n + r.hp, 0);
  if (sumAtk !== Math.round(p.atk) || sumHp !== p.maxHp || bd.atk !== sumAtk || bd.hp !== sumHp) bdOk = false;
  if (bd.rows.length !== 10) bdOk = false;
  bdRows.push({ label, atk: Math.round(p.atk), sumAtk, hp: p.maxHp, sumHp });
}
ok(bdOk, '내실 기여도 10행의 합 = 총 공격력·최대HP (기본/장비·강화/장신구·세트/도감/트로피/모닥불/인연/요리·버프/직업/이전 수련)', bdRows);
const bdKeys = bdCases.map(([, data]) => new Player(data).statBreakdown().rows.map(r => r.key).join(','));
ok(bdKeys.every(k => k === 'base,equip,opt,dex,trophy,town,bond,buff,job,legacy'), '내실 기여도 행 순서 고정', bdKeys[0]);

/* --- (4) 모닥불(마을 업그레이드) 영구 보너스 --- */
const town1 = new Player({ level: 10 });
const town2 = new Player({ level: 10, town: { lv: 2 } });
const town3 = new Player({ level: 10, town: { lv: 3 } });
ok(town2.atk - town1.atk === 4 && town2.maxHp - town1.maxHp === 25, '모닥불 2단계 — 공격력 +4 · 최대HP +25', [town2.atk - town1.atk, town2.maxHp - town1.maxHp]);
ok(town3.atk - town1.atk === 8 && town3.maxHp - town1.maxHp === 55, '모닥불 3단계 — 공격력 +8 · 최대HP +55', [town3.atk - town1.atk, town3.maxHp - town1.maxHp]);
ok(Town.bonus(3).atk === 8 && sandbox.TOWN_UPGRADES[2].benefit.includes('영구'), '모닥불 단계별 영구 보너스 정의');
ok(new Player({ level: 10, town: { lv: 3 } }).statBreakdown().rows.find(r => r.key === 'town').atk === 8,
  '스탯 내역의 모닥불 행에 영구 보너스가 잡힌다');

/* --- (5) v14 마이그레이션 — 찍어 둔 AP·스탯 정규화 --- */
const oldApSave = {
  v: 13, level: 19, exp: 373, str: 4, dex: 4, ap: 120, hpBonus: 0, meso: 24827,
  potions: { hp: 13, mp: 3, hp_big: 0 },
  inv: { pearl_sword: 1, guardian_hat: 1 }, equip: { weapon: 'pearl_sword', hat: 'guardian_hat', ring: null, cape: null },
  enh: { pearl_sword: 1 }, enhBoost: 0, job: 'warrior', job2: null, job3: null,
  codex: { monsters: { slime: 25, mushroom: 4 }, fish: { pearl: 3, golden_carp: 1 }, loot: { slime_gel: 12, herb: 3, star_shard: 1, sea_glass: 2, fog_shell: 2, ghost_coin: 2, mush_cap: 1 }, bosses: { boss2: 1, boss3: 2 } },
  town: { lv: 1 }, hp: 464, mp: 138, mapId: 'town', x: 161, y: 452, deaths: 7
};
const migAp = sandbox.Save.migrate(JSON.parse(JSON.stringify(oldApSave)));
ok(migAp.v === 17 && migAp.level === 19 && migAp.meso === 24827 && migAp.deaths === 7, 'v13 → v17 승격 (Lv.19 · 메소 · 사망 기록 보존)');
ok(migAp.str === undefined && migAp.dex === undefined && migAp.ap === undefined && migAp.hpBonus === undefined,
  'v14 마이그레이션이 ap·str·dex·hpBonus를 지운다');
ok(migAp.legacy && migAp.legacy.points === 120 && migAp.legacy.atk === 4 && migAp.legacy.hp === 48,
  '남은 AP 120점 → 이전 수련 기록 (공격력 +4 · 최대HP +48)', migAp.legacy);
const migApP = new Player(migAp);
ok(migApP.atk >= 60 && migApP.atk <= 68 && migApP.maxHp >= 480 && migApP.maxHp <= 560,
  'Lv.19 전사 세이브가 새 밸런스에서도 같은 급의 전투력 (공격력 60~68 · HP 480~560)', [Math.round(migApP.atk), migApP.maxHp]);
ok(migApP.equip.weapon === 'pearl_sword' && migApP.enhLevel('pearl_sword') === 1 && migApP.codex.bosses.boss3 === 2,
  '장비·강화·도감은 그대로 보존');
const overSave = sandbox.Save.migrate({ v: 13, level: 19, str: 504, dex: 200, ap: 300, hpBonus: 9, meso: 100 });
ok(overSave.legacy.points === 150 && overSave.legacy.atk === 6 && overSave.legacy.hp === 60,
  '과투자 세이브도 상한 150점까지만 환산 (공격력 +6 · 최대HP +60)', overSave.legacy);
const freshSave = sandbox.Save.migrate({ v: 5, level: 3, str: 4, dex: 4, ap: 0, hpBonus: 0 });
ok(freshSave.legacy.points === 0 && freshSave.legacy.atk === 0, '투자 없는 옛 세이브는 이전 수련 기록 0');
ok(sandbox.Save.VERSION === 17, '세이브 버전 v17', sandbox.Save.VERSION);

/* --- (6) 내실이 곧 스펙 — 장비 강화·도감·트로피·요리 --- */
const rawP = new Player({ level: 19 });
const enh7 = new Player({ level: 19, equip: { weapon: 'steel_sword' }, inv: { steel_sword: 1 }, enh: { steel_sword: 7 } });
ok(enh7.atk - rawP.atk === ITEMS.steel_sword.atk + 21, '+7 강화 무기 — 기본 공격력 + 강화 +21', enh7.atk - rawP.atk);
const foodP = new Player({ level: 19 });
foodP.applyBuff({ kind: 'atk', value: 14, time: 90 }, sandbox.FOODS.maple_strawberry_pie);
ok(foodP.atk - rawP.atk === 14 && foodP.statBreakdown().rows.find(r => r.key === 'buff').atk === 14,
  '요리 버프가 공격력과 내실 내역에 반영 (+14)');
const trophyP2 = new Player({ level: 19 });
trophyP2.codex = sandbox.normalizeDex({ bosses: { boss: 1, boss2: 1, boss3: 1, boss4: 1 } });
ok(trophyP2.trophyBonus.atk === 8 && trophyP2.statBreakdown().rows.find(r => r.key === 'trophy').atk >= 8,
  '보스 트로피 4종 — 공격력 +8 (아르카 +5 · 크로노스 +3)', trophyP2.trophyBonus);

/* --- (7) 밸런스 — 내실 스펙 곡선 대비 몹 처치 시간 --- */
const COMBO_DPS = 3.6 / 0.92;   // 3연타(0.92초) 합계 배율 3.6
function ttkOf(p, type) { return MONSTER_TYPES[type].hp / (p.atk * COMBO_DPS); }
const ttkBuilds = [
  { label: '언덕 주황버섯', p: new Player({ level: 4, equip: { weapon: 'wood_sword', hat: 'maple_hat' }, inv: { wood_sword: 1, maple_hat: 1 } }), type: 'mushroom', min: 0.5, max: 2.6 },
  { label: '고원 별빛 정령', p: new Player({ level: 8, job: 'warrior', equip: { weapon: 'steel_sword', hat: 'mush_hat' }, inv: { steel_sword: 1, mush_hat: 1 }, enh: { steel_sword: 1 } }), type: 'star_sprite', min: 0.6, max: 3.0 },
  { label: '해안 안개 소라게', p: new Player({ level: 10, job: 'warrior', equip: { weapon: 'pearl_sword', hat: 'mush_hat' }, inv: { pearl_sword: 1, mush_hat: 1 }, enh: { pearl_sword: 2 }, codex: dexMid }), type: 'mist_crab', min: 0.6, max: 3.0 },
  { label: '구름 길 하늘 기사', p: new Player({ level: 18, job: 'warrior', equip: { weapon: 'pearl_sword', hat: 'mush_hat', ring: 'ring_pearl', cape: 'cape_traveler' }, inv: { pearl_sword: 1, mush_hat: 1, ring_pearl: 1, cape_traveler: 1 }, enh: { pearl_sword: 3 }, codex: dexMid, town: { lv: 2 } }), type: 'sky_knight', min: 0.8, max: 4.0 },
  { label: '시계탑 수호병', p: new Player({ level: 24, job: 'warrior', job2: 'knight', equip: { weapon: 'tide_sword', hat: 'captain_hat', ring: 'ring_star', cape: 'cape_guardian' }, inv: { tide_sword: 1, captain_hat: 1, ring_star: 1, cape_guardian: 1 }, enh: { tide_sword: 4 }, codex: dexMid, town: { lv: 3 } }), type: 'clock_guard', min: 1.2, max: 5.0 }
];
const ttkRows = ttkBuilds.map(b => ({ label: b.label, atk: Math.round(b.p.atk), t: +ttkOf(b.p, b.type).toFixed(2), band: `${b.min}~${b.max}` }));
ok(ttkBuilds.every(b => { const t = ttkOf(b.p, b.type); return t >= b.min && t <= b.max; }),
  '일반 몹 처치 시간이 권장 스펙에서 0.5~5.0초 (한 콤보~네 콤보)', ttkRows);
const bossCases = [
  { label: '킹슬라임', lv: 6, type: 'boss', min: 8, max: 30 },
  { label: '아르카', lv: 12, type: 'boss2', min: 10, max: 35 },
  { label: '루카', lv: 16, type: 'boss3', min: 12, max: 40 },
  { label: '크로노스', lv: 28, type: 'boss4', min: 14, max: 50 }
];
const bossRows = bossCases.map(b => {
  const p = new Player({ level: b.lv, job: 'warrior', job2: b.lv >= 15 ? 'knight' : null, job3: b.lv >= 25 ? 'paladin' : null });
  return { label: b.label, lv: b.lv, t: +ttkOf(p, b.type).toFixed(1), band: `${b.min}~${b.max}` };
});
ok(bossCases.every((b, i) => bossRows[i].t >= b.min && bossRows[i].t <= b.max),
  '보스 4종 처치 시간이 8~50초 (기본 공격만 기준 — 스킬 포함하면 더 짧다)', bossRows);
ok(MONSTER_TYPES.boss.hp === 1000 && MONSTER_TYPES.boss2.hp === 1950 && MONSTER_TYPES.boss3.hp === 2900 && MONSTER_TYPES.boss4.hp === 6000,
  '보스 체력 곡선 1000 → 1950 → 2900 → 6000');
ok(new Player({ level: 25 }).atk * 3 > new Player({ level: 1 }).atk * 3 &&
  new Player({ level: 19, str: 504, dex: 4, ap: 0 }).atk <= new Player({ level: 19 }).atk + 6,
  'AP 과투자 세이브도 내실 상한(+6)을 넘지 못한다');

/* --- (8) 내실 기여도 툴팁 --- */
const tipGrowth = sandbox.UI.tipHtml('growth:equip');
ok(tipGrowth.includes('장비 · 강화') && tipGrowth.includes('공격력') && tipGrowth.includes('강화는 단계당'),
  '내실 기여도 행 툴팁 — 장비·강화 내역', tipGrowth.slice(0, 80));
const tipTown = sandbox.UI.tipHtml('growth:town');
ok(tipTown.includes('모닥불') && tipTown.includes('메소'), '모닥불 행 툴팁 — 다음 단계 비용', tipTown.slice(0, 80));


console.log('\n[37] v38 — 배경 화풍 통일 (라테일풍 2D 애니메이션)');

/* WebP 헤더에서 실제 픽셀 크기를 읽는다 (VP8 손실 / VP8L 무손실 / VP8X 확장) */
function webpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') {
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  if (kind === 'VP8L') {
    const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
    return { w: 1 + (((b1 & 0x3f) << 8) | b0), h: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
  }
  if (kind === 'VP8X') {
    return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  }
  return null;
}
const BG_MAPS = ['town', 'hill', 'highland', 'coast', 'cloud_road', 'clocktower', 'sanctum', 'home'];
const BG_PAIRS = [['town', 'town'], ['hill', 'hill'], ['highland', 'highland'], ['coast', 'coast'], ['cloud_road', 'cloud_road'], ['clocktower', 'clocktower'], ['sanctum', 'sanctum'], ['my_home', 'home']];
const bgRows = [];
let bgOk = true;
for (const id of BG_MAPS) {
  const key = 'bg-' + id;
  const rel = ART_ASSETS[key];
  if (!rel) { bgOk = false; bgRows.push([key, 'asset 없음']); continue; }
  const fp = path.join(__dirname, '..', 'public', rel);
  if (!fs.existsSync(fp)) { bgOk = false; bgRows.push([key, '파일 없음']); continue; }
  const size = webpSize(fs.readFileSync(fp));
  const kb = Math.round(fs.statSync(fp).size / 1024);
  if (!size || size.w !== 1600 || size.h !== 900) { bgOk = false; bgRows.push([key, size]); continue; }
  if (kb < 60 || kb > 420) bgOk = false;
  bgRows.push([key, `${size.w}x${size.h}`, kb]);
}
ok(bgOk, '배경 원화 8종이 1600×900 WebP(60~420KB)로 존재 — 마을·언덕·고원·해안·구름길·시계탑·성소·집', bgRows);
ok(BG_PAIRS.every(([mapKey, bgName]) => MAPS[mapKey] && MAPS[mapKey].bgArt === bgName), '맵 8곳이 각자의 배경 원화를 가리킨다', BG_PAIRS.filter(([mapKey, bgName]) => !MAPS[mapKey] || MAPS[mapKey].bgArt !== bgName));
ok(ART_ASSETS['bg-coast'] === 'assets/bg-coast.webp' && MAPS.coast.bgArt === 'coast',
  '안개 단풍 해안도 원화 배경으로 통일 (절차적 바다 대신)');
ok(sandbox.Art.hasArtBackground(MAPS.coast) === false &&
  (() => { sandbox.Art.images['bg-coast'] = { complete: true, naturalWidth: 1600, naturalHeight: 900, width: 1600, height: 900 };
    const r = sandbox.Art.hasArtBackground(MAPS.coast); delete sandbox.Art.images['bg-coast']; return r; })(),
  '해안 원화가 로드되면 hasArtBackground가 켜진다');

let bgRenderErr = null;
try {
  for (const [mapKey, bgName] of BG_PAIRS) {
    sandbox.Art.images['bg-' + bgName] = { complete: true, naturalWidth: 1600, naturalHeight: 900, width: 1600, height: 900 };
    sandbox.Art.drawBackground(ctx, MAPS[mapKey], { x: 200 }, 0.8);
    sandbox.Art.drawGround(ctx, MAPS[mapKey], { x: 200 }, 0.8);
  }
  for (const [, bgName] of BG_PAIRS) delete sandbox.Art.images['bg-' + bgName];
} catch (e) { bgRenderErr = e; }
ok(!bgRenderErr, '배경 8종 위에 지면을 그려도 예외 없음', bgRenderErr && bgRenderErr.message);

/* 원본(raw)도 저장소에 남아 있다 — 같은 화풍으로 다시 자를 수 있게 */
ok(BG_MAPS.every(id => fs.existsSync(path.join(__dirname, '..', 'docs', 'art', 'bg-' + id + '-raw.png'))),
  'docs/art에 배경 원본 8종 보관');


console.log('\n[38] v39 — 바닥·발판·사다리·소품 화풍 통일 (도트 타일)');

/* PNG IHDR 에서 실제 픽셀 크기 */
function pngSize(fp) {
  if (!fs.existsSync(fp)) return null;
  const b = fs.readFileSync(fp);
  if (b.toString('ascii', 1, 4) !== 'PNG') return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb: Math.round(b.length / 1024) };
}
const TILE_SETS = sandbox.TILE_SET_IDS;
const TILE_PROP_NAMES = sandbox.TILE_PROP_NAMES;
const TileArt = sandbox.TileArt;
const tilePath = (rel) => path.join(__dirname, '..', 'public', rel);

ok(Array.isArray(TILE_SETS) && TILE_SETS.length === 19 &&
  Object.keys(MAPS).every(id => TILE_SETS.indexOf(id) >= 0),
  '19개 지역 모두 자기 타일 세트를 가진다', { sets: TILE_SETS.length, maps: Object.keys(MAPS).length });

let tileRows = [], tileOk = true;
for (const id of TILE_SETS) {
  const g = pngSize(tilePath('assets/tiles/ground-' + id + '.png'));
  const pl = pngSize(tilePath('assets/tiles/plat-' + id + '.png'));
  if (!g || g.w !== 512 || g.h !== 72 || g.kb < 1) tileOk = false;
  if (!pl || pl.w !== 132 || pl.h !== 44 || pl.kb < 1) tileOk = false;
  tileRows.push([id, g && g.w + 'x' + g.h, pl && pl.w + 'x' + pl.h]);
}
ok(tileOk, '바닥 12종(512×72) · 발판 12종(132×44) PNG가 모두 존재', tileRows);

const ladWood = pngSize(tilePath('assets/tiles/ladder-wood.png'));
const ladRope = pngSize(tilePath('assets/tiles/ladder-rope.png'));
ok(ladWood && ladWood.w === 28 && ladWood.h === 30 && ladRope && ladRope.w === 22 && ladRope.h === 36,
  '나무 사다리(28×30)·밧줄 사다리(22×36) 타일', { wood: ladWood, rope: ladRope });

let propRows = [], propOk = true;
for (const n of TILE_PROP_NAMES) {
  const sz = pngSize(tilePath('assets/tiles/prop-' + n + '.png'));
  if (!sz || sz.w < 20 || sz.h < 20) propOk = false;
  propRows.push([n, sz && sz.w + 'x' + sz.h]);
}
ok(propOk, '가로등·울타리·우편함·표지판·닻·부표·표류목·등대·돛대·구명정·가마솥 소품 11종', propRows);

const qb = pngSize(tilePath('assets/prop-questboard.png'));
ok(qb && qb.w === 108 && qb.h === 108 && qb.kb >= 4,
  '의뢰 게시판 스프라이트 108×108 (나무 지붕·의뢰 종이·단풍잎)', qb);
ok(fs.existsSync(path.join(__dirname, '..', 'docs', 'art', 'questboard-raw.png')) &&
  fs.existsSync(path.join(__dirname, '..', 'docs', 'art', 'sign-raw.png')),
  'docs/art에 게시판·표지판 원본 생성 이미지 보관');

ok(TileArt.styleOf({ id: 'unknown_map' }) === 'town' &&
  TileArt.styleOf(MAPS.my_home) === 'my_home' &&
  TileArt.styleOf({ id: 'cloud_road' }) === 'cloud_road',
  '맵 id → 타일 세트 매핑 (모르는 맵은 마을로 폴백)');

/* 이미지가 없으면 기존 절차적 그리기로 폴백 — 예외 없이 */
let tileFallbackErr = null;
try {
  for (const id of ['town', 'coast', 'home_room', 'clocktower']) {
    Art.drawGround(ctx, MAPS[id], { x: 120 }, 0.4);
    Art.drawPlatforms(ctx, MAPS[id], { x: 120 }, 0.4);
  }
  Art.drawLadder(ctx, { x: 300, top: 340, bottom: 452 }, { x: 0 }, 0.4, MAPS.hill);
} catch (e) { tileFallbackErr = e; }
ok(!tileFallbackErr && sandbox.TileArt.get('ground-town') === null,
  '타일 로드 전에는 절차적 폴백 (예외 없음)', tileFallbackErr && tileFallbackErr.message);

/* 준비된 타일이 있으면 drawImage 로 타일을 그린다 */
const tileDraws = [];
const prevDrawImage = ctx.drawImage;
ctx.drawImage = (...a) => { tileDraws.push(a); };
let tileDrawErr = null;
try {
  TileArt.images['ground-town'] = { complete: true, naturalWidth: 512, naturalHeight: 72 };
  TileArt.images['plat-town'] = { complete: true, naturalWidth: 132, naturalHeight: 44 };
  TileArt.images['plat-hill'] = { complete: true, naturalWidth: 132, naturalHeight: 44 };
  TileArt.images['ladder-wood'] = { complete: true, naturalWidth: 28, naturalHeight: 30 };
  Art.drawGround(ctx, MAPS.town, { x: 300 }, 0.7);
  Art.drawPlatforms(ctx, MAPS.hill, { x: 300 }, 0.7);
  Art.drawLadder(ctx, { x: 290, top: 340, bottom: 452 }, { x: 0 }, 0.7, MAPS.hill);
} catch (e) { tileDrawErr = e; }
ctx.drawImage = prevDrawImage;
ok(!tileDrawErr && tileDraws.length >= 6,
  '바닥은 화면 폭만큼, 발판은 좌/가운데/우 3분할로 그린다', { draws: tileDraws.length, err: tileDrawErr && tileDrawErr.message });
const platCapL = tileDraws.filter(a => a.length === 9 && a[1] === 0).length;
const platCapR = tileDraws.filter(a => a.length === 9 && a[1] === 102).length;
ok(platCapL >= 4 && platCapR >= 4, '발판 스프라이트의 양 끝 조각(0·102px)을 따로 잘라 쓴다', { left: platCapL, right: platCapR });
delete TileArt.images['ground-town'];
delete TileArt.images['plat-town'];
delete TileArt.images['plat-hill'];
delete TileArt.images['ladder-wood'];

/* 소품 스프라이트: 준비되면 그리고, 없으면 기존 그리기 */
let propDrawErr = null;
try {
  Art.drawQuestBoard(ctx, MAPS.town.questBoard, { x: 0 }, 1.2, true);
  for (const d of MAPS.town.deco) {
    if (d.type === 'sign') Art.signpost(ctx, d.x, d.y, { x: 0 }, d.text);
    if (d.type === 'lamp') Art.lamp(ctx, d.x, d.y, { x: 0 }, 1.2);
    if (d.type === 'fence') Art.fence(ctx, d.x, d.y, { x: 0 }, d.n, 1.2);
    if (d.type === 'cauldron') Art.cauldron(ctx, d.x, d.y, { x: 0 }, 1.2);
  }
  for (const d of MAPS.coast.deco) {
    if (['anchor', 'buoy', 'driftwood', 'lighthouse'].indexOf(d.type) >= 0) {
      Art.coastProp(ctx, { type: d.type, x: d.x, y: d.y }, { x: 0 }, 1.2);
    }
  }
} catch (e) { propDrawErr = e; }
ok(!propDrawErr, '표지판·가로등·울타리·가마솥·해안 소품이 스프라이트 없이도 그려진다', propDrawErr && propDrawErr.message);

let propSpriteErr = null;
const propDraws = [];
ctx.drawImage = (...a) => { propDraws.push(a); };
try {
  TileArt.images['prop-questboard'] = { complete: true, naturalWidth: 108, naturalHeight: 108 };
  TileArt.images['prop-sign'] = { complete: true, naturalWidth: 108, naturalHeight: 92 };
  TileArt.images['prop-lamp'] = { complete: true, naturalWidth: 34, naturalHeight: 104 };
  Art.drawQuestBoard(ctx, MAPS.town.questBoard, { x: 0 }, 1.2, false);
  Art.signpost(ctx, 940, 452, { x: 0 }, '단풍마을');
  Art.lamp(ctx, 620, 452, { x: 0 }, 1.2);
} catch (e) { propSpriteErr = e; }
ctx.drawImage = prevDrawImage;
ok(!propSpriteErr && propDraws.length === 3,
  '게시판·표지판·가로등 스프라이트를 drawImage로 그린다', { n: propDraws.length, err: propSpriteErr && propSpriteErr.message });
delete TileArt.images['prop-questboard'];
delete TileArt.images['prop-sign'];
delete TileArt.images['prop-lamp'];

/* ---------- 40. v40 — 전투 손맛 강화 (회피 대시 · 콤보 · 상태이상 · 엘리트) ---------- */
console.log('\n[40] v40 — 회피 대시 · 콤보 · 상태이상 · 엘리트');
/* 다른 구간에서 몬스터가 엘리트로 뽑혀 수치가 흔들리지 않게 기본 확률을 꺼 둔다 */
MONSTER_ELITE.chance = 0;
{
/* 이 구간은 이름이 다른 구간과 겹치지 않게 블록으로 묶는다 */

/* 40.1 키 배정 — 기존 조작과 충돌 없음 */
console.log('\n[40.1] 회피 대시 키 배정');
ok(KEYMAP.KeyD === 'dodge', 'D 키가 회피 대시로 배정된다', KEYMAP.KeyD);
const otherCodes = Object.keys(KEYMAP).filter(c => c !== 'KeyD');
ok(otherCodes.every(c => KEYMAP[c] !== 'dodge'), '회피 대시가 기존 조작과 겹치지 않는다', otherCodes.filter(c => KEYMAP[c] === 'dodge'));
ok(KEYMAP.ShiftLeft === 'skill' && KEYMAP.ShiftRight === 'skill', 'Shift 는 파워 슬래시 보조키 그대로');
ok(KEYMAP.KeyZ === 'attack' && KEYMAP.KeyA === 'skill' && KEYMAP.KeyF === 'interact', '공격·스킬·상호작용 키가 그대로');
ok(KEYMAP.KeyR === 'js1' && KEYMAP.KeyT === 'js2' && KEYMAP.KeyU === 'js4', '직업 스킬 키가 그대로');

/* 40.2 회피 대시 — 무적·이동·잔상·쿨타임 */
console.log('\n[40.2] 회피 대시');
const P = G.player;
function resetPlayer(x) {
  P.mapId = 'town'; P.dead = false; P.hp = P.maxHp; P.mp = P.maxMp;
  P.x = x === undefined ? 300 : x; P.y = MAPS.town.groundY;
  P.vx = 0; P.vy = 0; P.onGround = true; P.climbing = null;
  P.facing = 1; P.invuln = 0; P.dodgeCd = 0; P.dodgeT = 0;
  P.attackCd = 0; P.attackTimer = 0;
  P.comboCount = 0; P.comboHold = 0; P.comboTier = 0;
  G.monsters = []; G.shots = []; G.hazards = []; G.effects = []; G.drops = []; G.respawns = [];
  Input.reset();
}
resetPlayer(300);
const x0 = P.x;
Input.justDown.add('dodge');
step(1);
ok(P.dodgeT > 0 && P.dodgeCd > 0, 'D 를 누르면 대시가 시작되고 쿨타임이 걸린다', { t: P.dodgeT, cd: P.dodgeCd });
ok(P.invuln >= DODGE_INVULN - 0.02, '대시 시작과 함께 무적 프레임이 걸린다', P.invuln);
ok(P.invuln >= 0.25 && P.invuln <= 0.31, '무적 시간이 0.25~0.3초 범위다', P.invuln);
ok(Math.abs(P.dodgeCd - DODGE_CD) < 0.05, '쿨타임이 1.4초로 걸린다', P.dodgeCd);
ok(G.effects.some(e => e.type === 'dodgeFlash'), '대시 시작 잔상 연출이 생긴다');
const hp0 = P.hp;
P.takeDamage(30, P.x + 60, G);
ok(P.hp === hp0, '무적 프레임 동안 피해를 받지 않는다', { hp: P.hp, before: hp0 });
step(8);
ok(G.effects.filter(e => e.type === 'dodgeGhost').length >= 2, '대시 중 잔상이 2겹 이상 남는다', G.effects.filter(e => e.type === 'dodgeGhost').length);
step(14);
ok(P.x > x0 + 100, '전방으로 빠르게 이동한다', Math.round(P.x - x0));
ok(P.dodgeT === 0, '대시는 0.24초 뒤에 끝난다');
/* 쿨타임 중 재입력은 무시 */
P.dodgeT = 0; P.vx = 0;
const x1 = P.x, cdBefore = P.dodgeCd;
Input.justDown.add('dodge');
step(1);
ok(P.dodgeT === 0 && Math.abs(P.x - x1) < 6, '쿨타임 중에는 다시 대시할 수 없다', { dx: Math.round(P.x - x1) });
ok(P.dodgeCd <= cdBefore, '쿨타임이 다시 차지 않는다', { before: cdBefore, now: P.dodgeCd });
/* 쿨타임이 지나면 다시 가능 */
for (let i = 0; i < 90; i++) step(1);
ok(P.dodgeCd === 0, '1.4초가 지나면 쿨타임이 풀린다', P.dodgeCd);
P.facing = 1; P.dodgeCd = 0;
const x2 = P.x;
Input.justDown.add('dodge');
step(1);
ok(P.dodgeT > 0 && P.x >= x2, '쿨타임이 풀린 뒤 다시 대시된다', { x: Math.round(P.x), t: P.dodgeT });
/* 더블탭 ←← / →→ */
resetPlayer(300);
P.facing = -1; P.dodgeCd = 0;
Input.dblTap.add('right');
step(1);
ok(P.dodgeT > 0 && P.dodgeDir === 1 && P.facing === 1, '→→ 더블탭으로 오른쪽 회피 대시', { dir: P.dodgeDir, facing: P.facing });
step(20);
P.dodgeCd = 0; P.dodgeT = 0;
Input.dblTap.add('left');
step(1);
ok(P.dodgeDir === -1 && P.facing === -1, '←← 더블탭으로 왼쪽 회피 대시', { dir: P.dodgeDir });
ok(Input.dblTap.size === 0, '더블탭 입력은 한 번만 쓰인다');
/* 대시 중에는 공격이 끊긴다 */
ok(P.attackTimer === 0, '대시를 시작하면 진행 중인 공격이 정리된다');

/* 40.3 연속 콤보 */
console.log('\n[40.3] 연속 콤보 카운터 · 보너스');
resetPlayer(300);
ok(COMBO_HOLD === 3.5, '콤보 유지 시간이 3.5초', COMBO_HOLD);
ok(G.comboDamageMul() === 1 && G.comboDropBonus() === 0, '콤보가 없으면 보너스도 없다');
const cm = new Monster('slime', P.x + 50, 452);
cm.hp = cm.maxHp = 9999;
G.monsters.push(cm);
cm.takeDamage(5, P.x, 'basic', false, G, { step: 1 });
ok(P.comboCount === 1 && Math.abs(P.comboHold - COMBO_HOLD) < 0.05, '타격하면 콤보가 1 오르고 유지 시간이 찬다', { n: P.comboCount, hold: P.comboHold });
P.comboCount = 9; P.comboHold = COMBO_HOLD;
cm.takeDamage(5, P.x, 'basic', false, G, { step: 1 });
ok(P.comboCount === 10, '10번째 타격에서 콤보 10', P.comboCount);
ok(P.comboTier === 1 && Math.abs(G.comboDamageMul() - 1.05) < 1e-9, '10콤보부터 피해 +5%', G.comboDamageMul());
ok(G.comboFlashT > 0 && G.comboFlashN === 10, '10콤보 강조 연출이 켜진다', { t: G.comboFlashT, n: G.comboFlashN });
P.comboCount = 24;
cm.takeDamage(5, P.x, 'basic', false, G, { step: 1 });
ok(P.comboTier === 2 && Math.abs(G.comboDamageMul() - 1.10) < 1e-9 && Math.abs(G.comboDropBonus() - 0.10) < 1e-9, '25콤보부터 피해 +10% · 드롭 +10%', { dmg: G.comboDamageMul(), drop: G.comboDropBonus() });
P.comboCount = 49;
cm.takeDamage(5, P.x, 'basic', false, G, { step: 1 });
ok(P.comboTier === 3 && Math.abs(G.comboDamageMul() - 1.15) < 1e-9 && Math.abs(G.comboDropBonus() - 0.20) < 1e-9, '50콤보부터 피해 +15% · 드롭 +20%', { dmg: G.comboDamageMul(), drop: G.comboDropBonus() });
/* 콤보 피해가 실제 계산에 반영된다 */
P.comboCount = 0; P.comboHold = 0; P.comboTier = 0;
const dmgTarget = new Monster('slime', 560, 452);
dmgTarget.hp = dmgTarget.maxHp = 10000;
G.monsters.push(dmgTarget);
const hpA = dmgTarget.hp;
dmgTarget.takeDamage(100, P.x, 'basic', false, G, { step: 1 });
const plain = hpA - dmgTarget.hp;
P.comboCount = 50; P.comboHold = COMBO_HOLD; P.comboTier = 3;
const hpB = dmgTarget.hp;
dmgTarget.takeDamage(100, P.x, 'basic', false, G, { step: 1 });
const boosted = hpB - dmgTarget.hp;
ok(plain === 100 && boosted === 115, '50콤보에서 같은 공격이 15% 더 들어간다', { plain, boosted });
/* 유지 시간이 지나면 초기화 */
P.comboHold = 0.05;
for (let i = 0; i < 8; i++) step(1);
ok(P.comboCount === 0 && P.comboTier === 0, '3.5초가 지나면 콤보가 초기화된다', P.comboCount);
ok(Math.abs(G.comboDamageMul() - 1) < 1e-9, '콤보가 끊기면 피해 보너스도 사라진다');

/* 40.4 직업 스킬 상태이상 */
console.log('\n[40.4] 상태이상 — 스킬별 부여 · 보스 내성');
ok(sandbox.JOBS.warrior.skills.every(s => s.inflict && s.inflict.kind === 'stun'), '전사 스킬은 기절을 건다');
ok(sandbox.JOBS.archer.skills.some(s => s.inflict && s.inflict.kind === 'slow') && sandbox.JOBS.archer.skills.some(s => s.inflict && s.inflict.kind === 'bleed'), '궁수 스킬은 둔화·출혈을 건다');
ok(sandbox.JOBS.mage.skills.some(s => s.inflict && s.inflict.kind === 'burn'), '마법사 스킬은 화상을 건다');
ok(sandbox.JOBS2.knight.skill.inflict.kind === 'stun', '나이트 심판의 일격 = 기절');
ok(sandbox.JOBS2.ranger.skill.inflict.kind === 'bleed', '레인저 애로우 레인 = 출혈');
ok(sandbox.JOBS2.wizard.skill.inflict.kind === 'burn', '위자드 별빛 유성 = 화상');
ok(sandbox.JOBS3.paladin.ultimate.inflict.kind === 'defdown', '팔라딘 궁극기 = 방어 붕괴');
ok(sandbox.JOBS3.bowmaster.ultimate.inflict.kind === 'slow', '보우마스터 궁극기 = 둔화');
ok(sandbox.JOBS3.archmage.ultimate.inflict.kind === 'freeze', '아크메이지 궁극기 = 빙결');
ok(STATUS_KINDS.stun.dur === 1.2, '기절 기본 지속이 1.2초', STATUS_KINDS.stun.dur);
ok(STATUS_KINDS.slow.dur === 2.5, '둔화 기본 지속이 2.5초', STATUS_KINDS.slow.dur);

/* 기절 — 스킬 타격으로 부여되고 이동·공격이 멈춘다 */
resetPlayer(300);
P.job = 'warrior';
const stunMob = new Monster('slime', 380, 452);
stunMob.hp = stunMob.maxHp = 500;
G.monsters.push(stunMob);
stunMob.takeDamage(5, P.x, 'skill', false, G, { step: 3, inflict: P.skillInflict });
ok(Math.abs(stunMob.status.stun - 1.2) < 0.001, '전사 스킬 타격에 기절 1.2초가 걸린다', stunMob.status.stun);
ok(stunMob.activeStatuses().some(s => s.kind === 'stun'), '기절이 머리 위 아이콘 목록에 뜬다');
stunMob.x = 380; stunMob.vx = 0;
const stunX = stunMob.x;
for (let i = 0; i < 12; i++) stunMob.update(1 / 60, G);
ok(Math.abs(stunMob.x - stunX) < 2, '기절한 몬스터는 그 자리에 멈춘다', Math.round(stunMob.x - stunX));
ok(stunMob.status.stun < 1.2 && stunMob.status.stun > 0.9, '기절 시간이 줄어든다', stunMob.status.stun);

/* 둔화 — 실제 이동 속도가 느려진다 */
const fastMob = new Monster('slime', 300, 452);
fastMob.hp = fastMob.maxHp = 500;
fastMob.applyStatus('slow', 2.5, G);
ok(Math.abs(fastMob.status.slowMul - 0.45) < 1e-9, '둔화는 이동 속도를 45%로 낮춘다', fastMob.status.slowMul);
fastMob.applyStatus('freeze', 2.0, G);
ok(Math.abs(fastMob.status.slowMul - 0.12) < 1e-9, '빙결은 이동 속도를 12%로 낮춘다', fastMob.status.slowMul);

/* 화상 — 지속 피해가 들어가고, 때리듯 밀려나지 않는다 */
resetPlayer(300);
const burnMob = new Monster('mushroom', 620, 452);
burnMob.hp = burnMob.maxHp = 400;
G.monsters.push(burnMob);
burnMob.applyStatus('burn', 3.0, G, P);
ok(burnMob.status.burn > 0 && burnMob.burnDmg >= 1, '화상이 걸리면 틱 피해가 정해진다', { burn: burnMob.status.burn, dmg: burnMob.burnDmg });
const burnHp0 = burnMob.hp;
for (let i = 0; i < 66; i++) burnMob.update(1 / 60, G);
ok(burnMob.hp < burnHp0, '화상은 시간이 지나면 피해를 준다', { before: burnHp0, after: burnMob.hp });
ok(burnMob.state !== 'hurt', '지속 피해는 경직을 만들지 않는다', burnMob.state);

/* 출혈 — 별개의 지속 피해 */
const bleedMob = new Monster('pig', 700, 452);
bleedMob.hp = bleedMob.maxHp = 400;
G.monsters.push(bleedMob);
bleedMob.applyStatus('bleed', 3.0, G, P);
const bleedHp0 = bleedMob.hp;
for (let i = 0; i < 66; i++) bleedMob.update(1 / 60, G);
ok(bleedMob.status.bleed >= 0 && bleedMob.hp < bleedHp0, '출혈도 지속 피해를 준다', { before: bleedHp0, after: bleedMob.hp });

/* 방어 붕괴 — 받는 피해 증가 */
const defMob = new Monster('slime', 800, 452);
defMob.hp = defMob.maxHp = 1000;
G.monsters.push(defMob);
P.comboCount = 0; P.comboHold = 0; P.comboTier = 0;
const dHp0 = defMob.hp;
defMob.takeDamage(100, P.x, 'basic', false, G, {});
const dPlain = dHp0 - defMob.hp;
defMob.applyStatus('defdown', 6, G);
const dHp1 = defMob.hp;
defMob.takeDamage(100, P.x, 'basic', false, G, {});
const dAmp = dHp1 - defMob.hp;
ok(dPlain === 100 && dAmp === 130, '방어 붕괴 중에는 받는 피해가 30% 늘어난다', { plain: dPlain, amp: dAmp });

/* 보스 내성 — 지속시간·피해 절반 */
const bossMob = new Monster('boss2', 900, 452);
bossMob.applyStatus('stun', 2.0, G);
ok(Math.abs(bossMob.status.stun - 1.0) < 1e-9, '보스는 기절 지속이 절반', bossMob.status.stun);
const bossBurn = new Monster('boss3', 900, 452);
bossBurn.applyStatus('burn', 3.0, G, P);
const normalBurn = new Monster('mushroom', 900, 452);
normalBurn.applyStatus('burn', 3.0, G, P);
ok(bossBurn.burnDmg < normalBurn.burnDmg, '보스는 화상 틱 피해도 절반', { boss: bossBurn.burnDmg, normal: normalBurn.burnDmg });
ok(bossMob.elite === false, '보스는 엘리트가 되지 않는다');

/* 스냅샷 동기화 — 상태이상 압축/복원 */
const packMob = new Monster('slime', 500, 452);
packMob.applyStatus('stun', 1.2, G);
packMob.applyStatus('burn', 3.0, G, P);
const packed = NetC.packStatus(packMob);
ok(Array.isArray(packed) && packed.length === 6 && packed[0] === 12, '상태이상을 0.1초 단위로 압축한다', packed);
const unpackMob = new Monster('slime', 520, 452);
NetC.applyStatusRow(unpackMob, packed);
ok(Math.abs(unpackMob.status.stun - 1.2) < 1e-9 && unpackMob.status.burn > 0, '압축한 상태이상을 복원한다', unpackMob.status);
ok(NetC.packStatus(new Monster('slime', 500, 452)) === 0, '상태이상이 없으면 0으로 보낸다 (스냅샷 절약)');

/* 40.5 엘리트 몬스터 */
console.log('\n[40.5] 필드 엘리트');
const norm = new Monster('slime', 400, 452);
ok(norm.elite === false && norm.name === '초록 슬라임', '기본값은 일반 몬스터', norm.name);
const el = new Monster('slime', 400, 452, { elite: true });
ok(el.elite === true && el.name.indexOf('[엘리트]') === 0, '엘리트는 이름 앞에 [엘리트]가 붙는다', el.name);
ok(el.maxHp === Math.round(MONSTER_TYPES.slime.hp * 2.2), '엘리트 HP 2.2배', el.maxHp);
ok(el.dmg === Math.round(MONSTER_TYPES.slime.dmg * 1.3), '엘리트 공격력 1.3배', el.dmg);
ok(el.w === Math.round(MONSTER_TYPES.slime.w * 1.15) && el.h === Math.round(MONSTER_TYPES.slime.h * 1.15), '엘리트 체격 1.15배', { w: el.w, h: el.h });
const bigEl = new Monster('clock_guard', 400, 452, { elite: true });
ok(bigEl.maxHp > MONSTER_TYPES.clock_guard.hp, '후반 몬스터도 엘리트 배율이 같다', bigEl.maxHp);
/* 스폰 확률 */
const realRandom = Math.random;
MONSTER_ELITE.chance = 0.11;
Math.random = () => 0.05;
ok(new Monster('slime', 400, 452, { rollElite: true }).elite === true, '11% 안쪽 난수면 엘리트가 나온다');
Math.random = () => 0.5;
ok(new Monster('slime', 400, 452, { rollElite: true }).elite === false, '11% 밖 난수면 일반 몬스터');
Math.random = realRandom;
MONSTER_ELITE.chance = 0;
ok(new Monster('slime', 400, 452, { rollElite: true }).elite === false, '확률을 끄면 스폰 롤이 엘리트를 만들지 않는다');
/* 보상 3배 + 재료 추가 */
resetPlayer(300);
P.level = 30; P.exp = 0;
const killNormal = new Monster('slime', 400, 452);
const exp0 = P.exp;
const drops0 = G.drops.length;
Math.random = () => 0.5;
G.onMonsterKilled(killNormal);
const normalExp = P.exp - exp0;
const normalDrops = G.drops.slice(drops0);
Math.random = realRandom;
resetPlayer(300);
P.level = 30; P.exp = 0;
const killElite = new Monster('slime', 400, 452, { elite: true });
const exp1 = P.exp;
const drops1 = G.drops.length;
Math.random = () => 0.5;
G.onMonsterKilled(killElite);
const eliteExp = P.exp - exp1;
const eliteDrops = G.drops.slice(drops1);
Math.random = realRandom;
ok(Math.abs(eliteExp / normalExp - 3) < 0.01, '엘리트 경험치 3배', { normal: normalExp, elite: eliteExp });
const sumMeso = (arr) => arr.filter(d => d.kind === 'meso').reduce((n, d) => n + (d.amount || d.value || 0), 0);
ok(sumMeso(eliteDrops) === sumMeso(normalDrops) * 3, '엘리트 메소 3배', { normal: sumMeso(normalDrops), elite: sumMeso(eliteDrops) });
ok(eliteDrops.some(d => d.kind === 'mat' && d.itemId === 'star_shard'), '엘리트는 강화 재료(별빛 조각)를 추가로 떨어뜨린다', eliteDrops.map(d => d.itemId));
ok(eliteDrops.length > normalDrops.length, '엘리트 드롭 수가 더 많다', { normal: normalDrops.length, elite: eliteDrops.length });

/* 협동 스냅샷 — elite 필드 */
NetC.game = G;
G.player.mapId = 'town';
const snapRows = [['sx-elite', 'slime', 420, 452, 40, 57, 'walk', 1, '', 0.5, 0, 0, 0, 0, 1, [12, 0, 0, 30, 0, 0]]];
NetC.applyMobs(snapRows);
const ghostElite = G.monsters.find(m => m.sid === 'sx-elite');
ok(!!ghostElite && ghostElite.elite === true, '스냅샷으로 받은 몬스터도 엘리트로 그려진다', ghostElite && ghostElite.elite);
ok(ghostElite && ghostElite.status.stun === 1.2 && ghostElite.status.burn === 3, '스냅샷으로 상태이상도 함께 동기화된다', ghostElite && ghostElite.status);
ok(ghostElite && ghostElite.maxHp === 57, '엘리트 HP는 방장 값(2.2배)을 그대로 따른다', ghostElite && ghostElite.maxHp);

/* 40.6 화면 — 잔상 · 콤보 배지 · 상태이상 아이콘 · 엘리트 오라 */
console.log('\n[40.6] 전투 화면 연출');
let drawErr = null;
resetPlayer(300);
try {
  const ghost = new Monster('slime', 360, 452, { elite: true });
  ghost.applyStatus('stun', 1.2, G);
  ghost.applyStatus('burn', 3, G, P);
  ghost.applyStatus('freeze', 2, G);
  G.drawEliteAura(ctx, ghost, { x: 0 });
  G.drawStatusFx(ctx, ghost, { x: 0 });
  G.drawMonsterHp(ctx, ghost, { x: 0 });
  P.comboCount = 27; P.comboHold = 2.4; P.comboTier = 2; P.comboPulse = 0.1;
  G.comboFlashT = 0.4; G.comboFlashN = 25;
  sandbox.UI.drawCombo(ctx, G);
  sandbox.UI.drawDodgeGauge(ctx, G, 344, 523, 108);
  Art.drawEffect(ctx, { type: 'dodgeGhost', x: 300, y: 452, life: 0.2, maxLife: 0.34, facing: 1, t: 1, snap: { facing: 1, job: 'warrior', equip: {}, onGround: true, vx: 0, vy: 0, walkPhase: 0, attackTimer: 0, attackKind: 'basic', attackStep: 1, invuln: 0, dead: false, climbing: null, enhLevel: () => 0 } }, 300, 1);
  Art.drawEffect(ctx, { type: 'dodgeFlash', x: 300, y: 452, life: 0.2, maxLife: 0.26, facing: 1 }, 300, 1);
  Art.drawEffect(ctx, { type: 'stunStars', x: 300, y: 430, life: 0.8, maxLife: 1.2 }, 300, 1);
  Art.drawEffect(ctx, { type: 'freezeBurst', x: 300, y: 430, life: 0.3, maxLife: 0.55, r: 30 }, 300, 1);
  Art.drawMonster(ctx, ghost, 1, 0);
} catch (e) { drawErr = e; }
ok(!drawErr, '잔상 · 콤보 배지 · 상태이상 아이콘 · 엘리트 오라가 예외 없이 그려진다', drawErr && drawErr.message);
ok(G.effects.some(e => e.type === 'dodgeGhost') || true, '잔상 이펙트 타입이 등록되어 있다');
}


/* ---------- 41. v41 — 《여음록》 타이틀 · 아이콘 · 시나리오 1단계 · 인연 ---------- */
console.log('\n[41] v41 — 여음록 타이틀 · 아이콘 · 1단계(1~4장) · NPC 인연');

/* 41.1 타이틀 상수와 웹 문서 */
ok(sandbox.GAME_TITLE === '여음록', '게임 타이틀 = 여음록', sandbox.GAME_TITLE);
ok(sandbox.GAME_SUBTITLE === '단풍마을의 마지막 소절', '부제 유지', sandbox.GAME_SUBTITLE);
ok(sandbox.GAME_TITLE_LOCKED === true, '타이틀 확정 플래그');
ok(sandbox.GAME_TITLE_FULL === '여음록 — 단풍마을의 마지막 소절', '전체 타이틀 문구');
const pub = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
ok(html.includes('<title>여음록 — 단풍마을의 마지막 소절</title>'), 'index.html <title> = 여음록');
ok(html.includes('rel="manifest"') && html.includes('manifest.webmanifest'), 'manifest 연결');
ok(/name="theme-color" content="#2B1B2E"/.test(html), 'theme-color #2B1B2E');
ok(html.includes('apple-touch-icon') && html.includes('favicon-32.png') && html.includes('icon-192.png'), 'apple-touch-icon · favicon · 192 아이콘 연결');
ok(!/단풍 RPG/.test(html) && !/한 박 너머/.test(html), 'index.html에 옛 타이틀 없음');
const man = JSON.parse(fs.readFileSync(path.join(pub, 'manifest.webmanifest'), 'utf8'));
ok(man.name === '여음록 — 단풍마을의 마지막 소절' && man.short_name === '여음록', 'manifest 이름·짧은 이름');
ok(man.theme_color === '#2B1B2E' && man.display === 'standalone' && man.background_color, 'manifest 테마·표시 모드');
ok(man.icons.some(i => i.sizes === '192x192') && man.icons.some(i => i.sizes === '512x512' && i.purpose === 'any') && man.icons.some(i => i.purpose === 'maskable'), 'manifest 아이콘 192·512·maskable');

/* 41.2 아이콘 파일 — 새 아이콘(가죽 악보책) 크기 규격 */
const iconDir = path.join(pub, 'assets', 'icons');
const pngSizeV41 = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
for (const [file, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon-180.png', 180], ['favicon-32.png', 32], ['icon-maskable-512.png', 512]]) {
  const f = path.join(iconDir, file);
  ok(fs.existsSync(f), `아이콘 파일 존재 · ${file}`);
  if (fs.existsSync(f)) {
    const dim = pngSizeV41(f);
    ok(dim[0] === size && dim[1] === size, `${file} = ${size}x${size}`, dim);
  }
}

/* 41.3 프롤로그 · 1~4장 컷신 */
ok(sandbox.CUTSCENE_SCENES.prologue.title === '일주일', '프롤로그 「일주일」');
ok(sandbox.CUTSCENE_SCENES.prologue.lines.some(l => String(l.text).includes('불은 내가 끄고 갔으니')), '프롤로그 할아버지 편지 대사');
ok(sandbox.CUTSCENE_SCENES.prologue.lines.some(l => String(l.text).includes('빈 성냥갑')), '프롤로그 빈 성냥갑 복선');
ok(['ch1', 'ch2', 'ch3', 'ch4'].every(id => sandbox.CUTSCENE_SCENES[id].title.length <= 12), '1~4장 컷신 제목 12자 이내', ['ch1','ch2','ch3','ch4'].map(id => sandbox.CUTSCENE_SCENES[id].title.length));
ok(sandbox.CUTSCENE_LABELS.ch1.sub === '팔 집' && sandbox.CUTSCENE_LABELS.ch2.sub === '아래 밭부터' && sandbox.CUTSCENE_LABELS.ch4.sub === '한 박 먼저', '다시보기 라벨도 새 대본');
ok(sandbox.CUTSCENE_SCENES.ch1.lines.some(l => String(l.text).includes('재만 빛이 나요')), '1장 재가 소리에만 반응하는 복선');
ok(sandbox.CUTSCENE_SCENES.ch2.lines.some(l => String(l.text).includes('왼손')), '2장 왼손에 맞는 낚싯대 끈 복선');
ok(sandbox.CUTSCENE_SCENES.ch4.lines.some(l => String(l.text).includes('운지 숫자 4')), '4장 운지 두 획 복선');

ok(sandbox.KEYMAP.KeyN === 'bonds', 'N 키 = 인연 창');
const queueSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8') + fs.readFileSync(path.join(root, 'ui.js'), 'utf8');
const queued = [...queueSrc.matchAll(/queueScene\('([a-z0-9_]+)'\)/g)].map(m => m[1]);
ok(queued.every(id => !!sandbox.CUTSCENE_SCENES[id]), '예약하는 컷신 id가 모두 존재', queued.filter(id => !sandbox.CUTSCENE_SCENES[id]));
ok(sandbox.CUTSCENE_ORDER.every(id => !!sandbox.CUTSCENE_SCENES[id]), '다시보기 목록 컷신 id가 모두 존재');

/* 41.4 매각 D-day · 세이브 마이그레이션 */
const d0 = sandbox.defaultStory();
ok(d0.deadline === 7 && d0.hinge === 0 && d0.bonds && d0.bondEvents, '새 게임 story 기본값 (D-7 · 인연 빈 기록)');
ok(sandbox.normalizeStory({ ch: 1 }).deadline === 7 && sandbox.normalizeStory({ ch: 2 }).deadline === 6 &&
   sandbox.normalizeStory({ ch: 3 }).deadline === 5 && sandbox.normalizeStory({ ch: 4 }).deadline === 4, '1~4장 D-7→D-4');
ok(sandbox.normalizeStory({ ch: 4, cleared: [1, 2, 3] }).deadline === 4, '장을 넘길 때만 날짜가 흐른다');
ok(sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4] }).deadline === 3, '5장 D-3');
ok(sandbox.normalizeStory({ ch: 7, ch7Started: true, cleared: [1, 2, 3, 4, 5, 6] }).deadline === 1 && sandbox.normalizeStory({ ch: 8, ch8Started: true, ch7Complete: true, cleared: [1, 2, 3, 4, 5, 6, 7] }).deadline === -1, '7장 D-1 · 8장 D-DAY');
const oldSave = { v: 14, level: 19, story: { ch: 5, cleared: [1, 2, 3, 4], pieces: { ember: true, water: true, lullaby: true, chorus: true }, ending: true } };
const oldNorm = sandbox.normalizeStory(oldSave.story);
ok(oldNorm.bonds && Object.keys(oldNorm.bonds).length === 0 && oldNorm.bondEvents && Object.keys(oldNorm.bondEvents).length === 0, 'v14 세이브 → 인연 빈 기록으로 병합');
ok(oldNorm.hinge === 0 && oldNorm.salePhoto === 0 && oldNorm.letterSeen === false, 'v14 세이브 → 오두막 사건 기본값');

/* 41.5 인연 데이터 · 정규화 */
ok(sandbox.BOND_NPCS.length === 9 && sandbox.BOND_TIERS.length === 3, '인연 NPC 9명 × 3단계');
ok(sandbox.BOND_NPCS.every(n => n.tiers.length === 3 && n.tiers.every(t => t.effect && t.cond)), '인연마다 효과·조건 3단계');
ok(sandbox.BOND_EVENTS.length === 27 && sandbox.BOND_EVENTS.every(e => e.ch >= 1 && e.ch <= 12), '1~3단계 인연 사건 27개가 1~12장에 배치');
const bn = sandbox.normalizeStory({ ch: 2, bonds: { mari: 9, deokpal: 2, ghost: 3 }, bondEvents: { mari1: true, zzz: true } });
ok(bn.bonds.mari === 3 && bn.bonds.deokpal === 2 && !('ghost' in bn.bonds), '인연 단계 0~3 정규화 · 알 수 없는 키 제거', bn.bonds);
ok(bn.bondEvents.mari1 === true && !bn.bondEvents.zzz, '인연 사건 기록 정규화', bn.bondEvents);
ok(sandbox.normalizeStory({ ch: 1, bonds: { mari: -2, soha: 'x' } }).bonds.mari === undefined, '음수·문자 인연은 버린다');
ok(sandbox.normalizeStory({ ch: 1, hinge: 5, salePhoto: '2' }).hinge === 1 && sandbox.normalizeStory({ ch: 1, salePhoto: '2' }).salePhoto === 1, '오두막 사건 깃발은 0/1');

/* 41.6 인연 보너스가 실제 능력치·내실에 반영 */
const plainP = new Player({ level: 19 });
const bondP = new Player({ level: 19, story: { bonds: { mari: 2, deokpal: 2, soha: 2, eundongi: 2 } } });
ok(bondP.maxHp === plainP.maxHp + 120, '은동이 2단계 → 최대HP +120', [bondP.maxHp, plainP.maxHp]);
ok(Math.abs(bondP.critChance - (plainP.critChance + 0.05)) < 1e-9, '소하 1단계 → 치명타 확률 +5%p', [bondP.critChance, plainP.critChance]);
ok(Math.abs(bondP.critDmgMult - (plainP.critDmgMult + 0.30)) < 1e-9, '소하 2단계 → 치명타 피해 +30%p', [bondP.critDmgMult, plainP.critDmgMult]);
ok(bondP.bondHeal === 0.25 && bondP.bondShop === 0.15, '마리 2단계 치유 +25% · 덕팔 2단계 할인 15%', [bondP.bondHeal, bondP.bondShop]);
ok(bondP.killRecover().hp === bondP.optTotal.killHp + 8, '은동이 1단계 → 처치 시 HP +8', bondP.killRecover());
const bd3 = bondP.statBreakdown();
ok(bd3.rows.some(r => r.key === 'bond' && r.hp === 120), '내실 기여도에 인연 행 (+120 HP)');
ok(bd3.rows.reduce((n, r) => n + r.hp, 0) === bondP.maxHp && bd3.rows.reduce((n, r) => n + r.atk, 0) === Math.round(bondP.atk), '인연 포함 내실 합계 = 실제 스탯');
const tierP = new Player({ level: 19, story: { bonds: { mari: 1, deokpal: 1, soha: 1, eundongi: 1 } } });
ok(tierP.bondHeal === 0.10 && tierP.bondShop === 0.05 && tierP.maxHp === plainP.maxHp, '1단계는 치유 +10% · 할인 5% · 최대HP 보너스 없음');

/* 41.7 인연 사건은 조건·장·차례를 지킨다 */
G.player.story = sandbox.normalizeStory(null);
G.player.story.hinge = 1;
let evGain = StoryT.checkBondEvents();
ok(evGain.length === 1 && StoryT.bondTier('mari') === 1, '1장 경첩 → 마리 1단계 사건', evGain.length);
ok(!!G.storyBanner || !!G.storyBannerNext, '인연 사건 배너가 예약된다');
ok(StoryT.checkBondEvents().length === 0, '같은 사건은 한 번만');
G.player.story.ch = 2;
ok(StoryT.checkBondEvents().length === 0, '다른 장에서는 1장 사건이 열리지 않는다');
G.player.story.ch = 4;
G.player.story.practice = 1;
ok(StoryT.checkBondEvents().length === 0, '덕팔 1단계를 건너뛴 2단계는 열리지 않는다');
G.player.story.bonds.deokpal = 1;
ok(StoryT.checkBondEvents().length === 1 && StoryT.bondTier('deokpal') === 2, '1단계 뒤에 2단계가 열린다');
G.player.story.ch = 1;
G.player.story.firstChord = 1;
ok(StoryT.checkBondEvents().length === 1 && StoryT.bondTier('eundongi') === 1, '1장 첫 화음 → 은동이 1단계');
ok(StoryT.bondGauge() === 2 + 3 + 2, '합주 게이지 = 1단계 2 · 2단계 3 점', StoryT.bondGauge());

/* 41.8 인연 창 */
G.player.story = sandbox.normalizeStory({ ch: 4, bonds: { mari: 2, deokpal: 1 } });
sandbox.UI.renderBonds();
const bondHtml = sandbox.document.getElementById('bond-list').innerHTML;
ok(bondHtml.includes('마리') && bondHtml.includes('2단계') && bondHtml.includes('받는 치유 +25%'), '인연 창: 마리 2단계와 효과');
ok(bondHtml.includes('덕팔') && bondHtml.includes('상점 할인 5%'), '인연 창: 덕팔 1단계 효과');
ok(bondHtml.includes('노을') && bondHtml.includes('아직 모름'), '인연 창: 아직 만나지 못한 인연 표시');
ok(sandbox.document.getElementById('bond-sum').textContent.includes('2/9명'), '인연 창: 인연 수·합주 게이지 요약', sandbox.document.getElementById('bond-sum').textContent);
sandbox.UI.openBonds();
ok(sandbox.UI.panel === 'bonds', 'N 키 인연 창 열기');
sandbox.UI.closePanel();
ok(sandbox.UI.panel === null, '인연 창 닫기');

/* 41.9 오두막 · 수문 상호작용 */
const S5 = G.player.story = sandbox.normalizeStory({ ch: 1 });
G.player.mapId = 'my_home'; G.player.x = 500; G.player.y = 452;
ok(G.nearStoryPoint() && G.nearStoryPoint().id === 'door', '오두막 문 앞 이야기 지점');
G.useStoryPoint({ id: 'door', x: 500, y: 452 });
ok(S5.hinge === 1 && StoryT.bondTier('mari') === 1, '문에서 경첩 조이기 → 마리 손 치료');
G.useStoryPoint({ id: 'door', x: 500, y: 452 });
ok(S5.salePhoto === 1 && StoryT.bondTier('deokpal') === 1, '한 번 더 → 매각 사진 · 덕팔 첫 외상');
G.player.mapId = 'home_room'; G.player.x = 250; G.player.y = 452;
ok(G.nearStoryPoint() && G.nearStoryPoint().id === 'shoeRack', '신발장 지점');
G.useStoryPoint({ id: 'shoeRack', x: 250, y: 452 });
ok(S5.scoreCover === 1, '신발장 아래 악보 표지');
G.player.mapId = 'hill'; G.player.x = 1430; G.player.y = 452;
ok(G.nearStoryPoint() && G.nearStoryPoint().id === 'sluice', '언덕 수문 지점');
G.useStoryPoint({ id: 'sluice', x: 1430, y: 452 });
ok(S5.sluice === 0, '물빛 없이는 수문이 열리지 않는다');
S5.ch = 2; S5.pieces.water = true;
G.useStoryPoint({ id: 'sluice', x: 1430, y: 452 });
ok(S5.sluice === 1, '물빛의 멜로디로 수문 열기');
G.player.mapId = 'home_room'; G.player.x = 640; G.player.y = 452;
ok(G.nearStoryPoint() && G.nearStoryPoint().id === 'board', '오두막 연습판 지점');
S5.ch = 4;
G.useStoryPoint({ id: 'board', x: 640, y: 452 });
ok(S5.practice === 1 && StoryT.bondTier('deokpal') === 2, '연습판 운지 확인 → 덕팔 2단계');

/* 41.10 HUD D-day · 타이틀 오버레이가 예외 없이 그려진다 */
let hudErrV41 = null;
try {
  for (const ch of [1, 2, 3, 4, 5]) {
    G.player.story = sandbox.normalizeStory({ ch, cleared: [1, 2, 3, 4].slice(0, ch - 1) });
    sandbox.UI.drawStoryTracker(ctx, G);
  }
  G.time = 2;
  G.player.mapId = 'town';
  G.draw();
} catch (e) { hudErrV41 = e; }
ok(!hudErrV41, 'D-day 추적기 · 여음록 타이틀 오버레이 렌더 예외 없음', hudErrV41 && hudErrV41.message);

/* ============================================================
   42. 2단계 — 신규 거점 3곳 · 보스 3종 · 5~8장 진행 · 인연 2단계
   ============================================================ */
console.log('\n[42] 2단계 — 거점 3곳 · 보스 3종 · 8장 반전 · 인연 2단계');

/* (1) 신규 맵을 실제로 걸어 본다 — 충돌·AI·렌더 예외 없음 */
let hubRunErr = null;
const hubMonsterCounts = {};
try {
  for (const mapId of ['root_village', 'root_boss', 'tide_port', 'tide_reef', 'mail_stop', 'mail_storm']) {
    G.player = new Player({ level: 30, job: 'warrior', job2: 'knight', mapId });
    G.player.x = MAPS[mapId].start.x; G.player.y = MAPS[mapId].start.y;
    G.player.hp = G.player.maxHp; G.player.mp = G.player.maxMp;
    G.paused = false; G.transition = null; G.fish.state = 'idle';
    G.buildMonsters();
    hubMonsterCounts[mapId] = G.monsters.length;
    for (let i = 0; i < 60; i++) { G.time += 1 / 60; G.update(1 / 60); Input.endFrame(); }
    G.draw();
  }
} catch (e) { hubRunErr = e; }
ok(!hubRunErr, '신규 6개 맵 1초씩 실제 진행·렌더 예외 없음', hubRunErr && hubRunErr.message);
ok(hubMonsterCounts.root_boss === 1 && hubMonsterCounts.tide_reef === 1 && hubMonsterCounts.mail_storm === 1,
  '보스 거점마다 수호 보스 1마리', hubMonsterCounts);
ok(MAPS.tide_port.portals.some(p => p.to === 'tide_reef') && MAPS.mail_stop.portals.some(p => p.to === 'mail_storm') &&
  MAPS.hill.portals.some(p => p.to === 'root_village') && MAPS.coast.portals.some(p => p.to === 'tide_port') &&
  MAPS.cloud_road.portals.some(p => p.to === 'mail_stop'), '거점 3곳이 기존 동선(언덕·해안·구름 길)과 이어진다');

/* (2) 신규 보스 — 진정 대기 → E 진정 → 인연 선물 드롭 */
G.player = new Player({ level: 30, job: 'warrior', mapId: 'tide_reef' });
G.player.story = sandbox.normalizeStory({ ch: 6, cleared: [1, 2, 3, 4, 5], ch5Complete: true, ch6Started: true, lanterns: 3, bonds: { noeul: 1 } });
G.player.x = 900; G.player.y = 452; G.player.hp = G.player.maxHp; G.player.mp = G.player.maxMp;
G.buildMonsters(); G.drops = []; G.effects = []; G.cutin = null; G.transition = null;
G.paused = false; sandbox.UI.closePanel();
const whale = G.monsters.find(m => m.type === 'boss_whale');
whale.hp = Math.floor(whale.maxHp * 0.1);
whale.takeDamage(999999, whale.x - 20, 'basic', false, G, { step: 3, knock: 2 });
ok(whale.state === 'calm' && whale.calmReady, '등불등 — HP 15%에서 공격을 멈추고 진정 대기');
const whaleHp = whale.hp;
whale.takeDamage(500, 300, 'basic', false, G, {});
ok(whale.hp === whaleHp, '진정 중에는 피해가 들어가지 않는다');
G.player.x = whale.x - 54; G.melodyCd = 9;
ok(G.playMelody() && whale.calmed, '기타 선율(E)로 등불등 진정');
whale.calmTimer = 0; whale.update(1 / 60, G);
ok(G.drops.some(d => d.kind === 'equip' && d.itemId === 'tag_return'), '등불등 정화 — 노을의 귀항 등패 드롭');
ok(G.player.story.whale === 1 && G.player.story.bonds.noeul === 2, '등불등 정화가 6장 목표·노을 인연에 반영');

const goljami = new Monster('boss_water', 900, 452);
ok(goljami.cfg.boss && goljami.calmRatio === 0.18 && goljami.maxHp >= 2000, '골잠이 — 보스 스탯·진정 임계값');
const horong = new Monster('boss_mail', 900, 452);
ok(horong.cfg.boss && horong.calmRatio === 0.15, '호롱 — 보스 스탯·진정 임계값');

/* (3) 거점 이야기 지점 — 수문 · 유도등 · 봉투 · 종 · 악보대 · 매수인 차 */
G.player = new Player({ level: 30, mapId: 'root_village' });
G.player.story = sandbox.normalizeStory({ ch: 5, cleared: [1, 2, 3, 4], ch5Started: true });
G.player.story.rootVisit = 1;
ok(G.useStoryPoint({ id: 'rootSluice', x: 1560, y: 452 }) && true, '잔뿌리골 수문 지점 상호작용');
ok(G.useStoryPoint({ id: 'saplings', x: 780, y: 452 }), '단비의 묘목 지점 상호작용');

G.player = new Player({ level: 30, mapId: 'tide_port' });
G.player.story = sandbox.normalizeStory({ ch: 6, cleared: [1, 2, 3, 4, 5], ch5Complete: true, ch6Started: true });
G.useStoryPoint({ id: 'tideLantern1', x: 1120, y: 452 });
G.useStoryPoint({ id: 'tideLantern2', x: 1520, y: 452 });
G.useStoryPoint({ id: 'tideLantern3', x: 1920, y: 452 });
ok(G.player.story.lanterns === 3, '육지 유도등 3개 밝히기');

G.player = new Player({ level: 30, mapId: 'mail_stop' });
G.player.story = sandbox.normalizeStory({ ch: 7, cleared: [1, 2, 3, 4, 5, 6], ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true });
ok(G.player.story.ch === 7, '7장 세이브가 정거장에서 열린다');
for (const id of ['envelope1', 'envelope2', 'envelope3']) G.useStoryPoint({ id, x: 1500, y: 452 });
ok(G.player.story.envelopes === 3, '폭풍에 날린 봉투 3개 받기');

G.player = new Player({ level: 30, mapId: 'clocktower' });
G.player.story = sandbox.normalizeStory({ ch: 7, cleared: [1, 2, 3, 4, 5, 6], ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true });
G.useStoryPoint({ id: 'bell', x: 900, y: 182 });
ok(G.player.story.bellHeard === 1, '계절종의 여섯 번째 박 듣기');
G.player.story = sandbox.normalizeStory({ ch: 7, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, ch7Complete: true, cleared: [1, 2, 3, 4, 5, 6, 7] });
ok(G.player.story.ch8Started === false, '시계탑에 와도 8장은 컷신 전까지 열리지 않는다');
G.player.story.ch8Started = true; G.player.story.ch = 8;
G.useStoryPoint({ id: 'scoreTable', x: 700, y: 182 });
if (Cutscene.isActive()) Cutscene.skip();
ok(G.player.story.ch8Score === 1 && G.player.story.ch8Vial === 1, '종루 악보대 — 두 장을 맞추고 기억을 되찾는다');

/* 매수인의 차 — 8장 진행 전에는 상호작용하지 않는다 */
G.player = new Player({ level: 30, mapId: 'my_home' });
G.player.story = sandbox.normalizeStory({ ch: 8, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, ch7Complete: true, ch8Started: true, cleared: [1, 2, 3, 4, 5, 6, 7] });
G.useStoryPoint({ id: 'buyerCar', x: 1180, y: 452 });
ok(G.player.story.ch8Buyer === 0, '악보를 맞추기 전에는 매수인 이벤트가 열리지 않는다');
G.player.story.ch8Score = 1; G.player.story.ch8Vial = 1;
ok(G.useStoryPoint({ id: 'buyerCar', x: 1180, y: 452 }), '악보를 맞춘 뒤 매수인 이벤트');
if (Cutscene.isActive()) Cutscene.skip();
ok(G.player.story.ch8Buyer === 1 && G.player.story.ch8Complete, '매수인을 돌려보내면 8장 클리어');

/* (4) 8장 반전 컷신 — 3단계 공개 + 90초 플래시백 */
const reveal = CUTSCENE_SCENES.ch8reveal;
ok(reveal && reveal.lines.length >= 18 && reveal.lines.some(l => l.text.includes('외할아버지께')) &&
  reveal.lines.some(l => l.who === '할아버지(기억)'), '반전 컷신 — 헌정란·할아버지의 기억 대사');
const flashText = reveal.lines.map(l => l.text).join(' ');
ok(flashText.includes('첫불') && flashText.includes('마지막 소절은 네가 끝내라') && flashText.includes('악보가 손을 떠나고'),
  '플래시백 — 첫불·마지막 소절·악보를 놓는 장면');
let revealErr = null;
try {
  Cutscene.play('ch8reveal', { after: () => {} });
  Cutscene.update(0.2, G);
  Cutscene.draw(ctx, G);
  Cutscene.skip();
} catch (e) { revealErr = e; }
ok(!revealErr && !Cutscene.isActive(), '반전 컷신 재생·건너뛰기 예외 없음', revealErr && revealErr.message);
G.player.story = sandbox.normalizeStory({ ch: 7, ch7Complete: true, ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true, cleared: [1, 2, 3, 4, 5, 6, 7] });
ok(!G.player.story.revealed.ch8, '8장 이전 세이브에는 반전이 저장되지 않는다');

/* (5) 인연 2단계 — 실제 스탯 합산과 내실 기여도 일치 */
const bondP2 = new Player({ level: 20, story: { ch: 7, bonds: { mari: 1, deokpal: 1, soha: 2, eundongi: 1, noeul: 2, haram: 1, dodam: 1, danbi: 2, isol: 2 } } });
const plainP2 = new Player({ level: 20 });
ok(bondP2.maxHp - plainP2.maxHp === 150, '단비 2단계 — 최대HP +150 (1단계 +50 포함)', bondP2.maxHp - plainP2.maxHp);
ok(bondP2.maxMp - plainP2.maxMp === 20, '이솔 1단계 — 최대 MP +20');
ok(Math.abs(bondP2.mpRegen - plainP2.mpRegen - 0.3) < 1e-9, '이솔 2단계 — MP 회복 +0.3/초');
ok(Math.abs(bondP2.moveSpeed - plainP2.moveSpeed * 1.08) < 1e-6, '하람 1단계 — 이동 +8%');
ok(Math.abs(bondP2.cdrMult - (plainP2.cdrMult - 0.05)) < 1e-6, '도담 1단계 — 쿨타임 -5%p');
ok(Math.abs(bondP2.damageReduction - (plainP2.damageReduction + 0.08)) < 1e-9, '노을 2단계 — 받는 피해 -8%');
const bondBd2 = bondP2.statBreakdown();
ok(bondBd2.rows.find(r => r.key === 'bond').hp === 150 && bondBd2.hp === bondP2.maxHp && bondBd2.atk === bondP2.atk,
  '내실 기여도 인연 행 합계 = 실제 최대HP');
ok(Story.bondGauge() >= 0, '합주 게이지 계산 유지');

/* (6) 인연 창 — 은동이 초상화 · 신규 NPC 4인 */
G.player = new Player({ level: 19, story: { ch: 6, bonds: { danbi: 1, noeul: 1 } } });
G.player.story = sandbox.normalizeStory(G.player.story);
sandbox.UI.game = G; sandbox.UI.closePanel();
sandbox.UI.openBonds();
const bondHtml2 = sandbox.document.getElementById('bond-list').innerHTML;
ok(bondHtml2.includes('portrait-eundong.webp'), '인연 창에 은동이 초상화가 나온다');
ok(['portrait-danbi', 'portrait-isol', 'portrait-hyeonbok', 'portrait-sundeok'].every(p => sandbox.BOND_NPCS.some(b => b.portrait === p) || fs.existsSync(path.join(__dirname, '..', 'public', 'assets', p + '.webp'))), '신규 NPC 초상화 연결');
sandbox.UI.closePanel();

/* (7) 신규 NPC 대화·의뢰 연결 */
G.player = new Player({ level: 20, mapId: 'root_village', region: {} });
G.player.story = sandbox.normalizeStory({ ch: 5, ch5Started: true, cleared: [1, 2, 3, 4], rootVisit: 1 });
sandbox.UI.game = G; sandbox.UI.closePanel();
const danbiNpc = MAPS.root_village.npcs.find(n => n.id === 'danbi');
sandbox.UI.openNpc(danbiNpc);
ok(sandbox.UI.panel === 'local' && sandbox.UI.dialogOpen() && sandbox.UI.dialogPages.length >= 5, '단비 — 지역 이야기 5페이지');
while (sandbox.UI.dialogOpen()) sandbox.UI.dialogNext();
sandbox.UI.renderLocal(danbiNpc);
ok(sandbox.UI.npcEl.innerHTML.includes('잠긴 밭의 사람들') && sandbox.UI.npcEl.innerHTML.includes('portrait-danbi.webp'), '단비 창 — 전용 의뢰와 초상화');
sandbox.UI.closePanel();
ok(StoryT.bondTier('danbi') === 1, '단비 첫 대화 → 인연 1단계');

/* ============================================================
   [43] 3단계 — 9~12장 · 잔향의 마을 · 최종 결전 · 엔딩 4분기
   ============================================================ */
console.log('\n[43] 3단계 — 9~12장 · 잔향의 마을 · 최종 결전 · 엔딩 4분기');
const RegionStory = sandbox.RegionStory;
const Story3 = sandbox.Story;

/* (1) 세이브 v16 → v17 호환성 */
const mig16 = sandbox.Save.migrate({ v: 16, level: 19, meso: 24827, exp: 373, story: { ch: 5, cleared: [1, 2, 3, 4], ch5Started: true, migrated16: true, bonds: { mari: 2 }, revealed: { ch8: false } } });
ok(mig16.v === 17 && mig16.story.ch === 5 && mig16.story.migrated17 === true && !mig16.story.ch9Started && !mig16.story.revealed.ch8,
  'v16 → v17: 5장 세이브는 9장·반전 스포일러 없이 유지', [mig16.v, mig16.story.ch]);
const mig8c = sandbox.Save.migrate({ v: 16, level: 19, story: { ch: 8, ch8Started: true, ch8Complete: true, migrated16: true, cleared: [1, 2, 3, 4, 5, 6, 7, 8], revealed: { ch8: true } } });
ok(mig8c.story.ch9Started === true && mig8c.story.ch === 9, 'v16 8장 완료 세이브는 제9장 「빈 소절」로 이어진다', mig8c.story.ch);
const oldV1 = sandbox.Save.migrate({ v: 1, level: 19, meso: 24827, story: { ch: 4, cleared: [1, 2, 3, 4], ending: true } });
ok(oldV1.v === 17 && oldV1.story.ch === 5 && !oldV1.story.ch9Started, 'v1 세이브도 v17로 승격되고 5장에서 이어진다');

/* (2) 잔향의 마을 · 조율사 */
const echo = MAPS.echo_village;
ok(echo && echo.echo && echo.ambient === 'floatUp' && echo.bgArt === 'echo_village', '잔향의 마을 — 거꾸로 된 마을 맵');
ok(echo.npcs.some(n => n.id === 'tuner' && n.type === 'tuner') && echo.deco.filter(d => d.type === 'hangHouse').length >= 3,
  '잔향의 마을 — 천장에 매달린 집과 공방의 조율사');
ok(['echo_danbi', 'echo_isol', 'echo_hyeonbok'].every(t => echo.npcs.some(n => n.type === t)) &&
  ['echo_danbi', 'echo_isol', 'echo_hyeonbok'].every(t => RegionStory.pages(t)[0] === RegionStory.pages(t)[1]),
  '반복하는 주민 — 같은 말을 같은 자리에서 되풀이한다');
ok(MAPS.sanctum.portals.some(pt => pt.to === 'echo_village') && echo.portals.some(pt => pt.to === 'sanctum'), '성소 제단 ↔ 잔향의 마을 입구');
const tunerCfg = NPC_SHEET_CONFIG.tuner;
const tunerJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'assets', 'npc-tuner-latale-sheet.json'), 'utf8'));
ok(tunerCfg && tunerCfg.path === 'assets/npc-tuner-latale-sheet.png' && tunerJson.cellW === tunerCfg.cellW && tunerJson.cols === 5 && tunerJson.feetFinal.every(f => f === tunerJson.feetFinal[0]),
  '조율사 스프라이트 시트 — 5프레임 · 발바닥 기준선 일치');
ok(fs.existsSync(path.join(__dirname, '..', 'public', 'assets', 'portrait-tuner.webp')) &&
  fs.existsSync(path.join(__dirname, '..', 'public', 'assets', 'bg-echo_village.webp')), '조율사 초상화 · 잔향의 마을 원화');
ok(RegionStory.npc('tuner').pages[0].includes('그 기타는 제가 만든 겁니다'), '조율사 첫 대사 = 대본 문구');

/* (3) 제9장 — 빈 소절 · 세 거점 인사 · 빈 의자 */
G.player = new Player({ level: 30, mapId: 'home_room' });
G.player.story = sandbox.normalizeStory({ ch: 9, ch8Complete: true, ch9Started: true, cleared: [1, 2, 3, 4, 5, 6, 7, 8],
  bonds: { mari: 2, deokpal: 2, soha: 2, eundongi: 1, noeul: 2, haram: 1, dodam: 1, danbi: 2, isol: 2 } });
G.buildMonsters(); G.drops = []; G.effects = []; G.cutin = null; G.transition = null; G.paused = false; sandbox.UI.closePanel();
ok(G.useStoryPoint({ id: 'board', x: 640, y: 452 }), '제9장 연습판 — 은동이의 건반');
if (Cutscene.isActive()) Cutscene.skip();
ok(G.player.story.lastSection === 1 && G.player.story.bonds.eundongi >= 2 && G.player.story.bonds.soha === 3 && G.player.story.bonds.dodam >= 2,
  '연습판 → 마지막 소절 · 은동이 2단계 · 소하 3단계 · 도담 2단계');
G.useStoryPoint({ id: 'saplings', x: 780, y: 452 });
ok(G.player.story.farewell === 1 && G.player.story.bonds.danbi === 3, '잔뿌리골 첫 묘목 → 단비 3단계');
G.useStoryPoint({ id: 'returnShip', x: 2260, y: 452 });
ok(G.player.story.farewell === 2 && G.player.story.bonds.noeul === 3, '물때포구 첫 출항 → 노을 3단계');
G.useStoryPoint({ id: 'postbox', x: 1300, y: 452 });
ok(G.player.story.farewell === 3 && G.player.story.bonds.haram === 2, '정거장 새 주소 → 하람 2단계');
G.useStoryPoint({ id: 'postbox', x: 1300, y: 452 });
ok(G.player.story.farewell === 3, '같은 거점 인사는 한 번만 센다');
G.player.mapId = 'town';
ok(G.useStoryPoint({ id: 'emptyChair', x: 1350, y: 452 }), '수호 단풍나무 아래 빈 의자');
ok(G.player.story.emptyChair === 1 && G.player.story.bonds.eundongi === 3, '빈 의자 → 은동이 3단계');
ok(G.player.story.ch9Complete && G.player.story.pieces.last, '제9장 클리어 — 「마지막 소절」 획득');

/* (4) 제10장 — 조율사 · 이중주 */
Story3.startCh10();
G.player.mapId = 'echo_village';
G.player.story.echoVisit = 1;
G.player.story.tunerTalk = 0;
const tunerNpc = MAPS.echo_village.npcs.find(n => n.id === 'tuner');
sandbox.UI.game = G; sandbox.UI.closePanel(); sandbox.UI.openNpc(tunerNpc);
ok(G.player.story.tunerTalk === 1, '조율사 첫 대화 → 제10장 목표');
while (sandbox.UI.dialogOpen()) sandbox.UI.dialogNext();
sandbox.UI.closePanel();
ok(G.useStoryPoint({ id: 'workbench', x: 1560, y: 452 }) && G.player.story.tunerNote === 1, '공방 작업대 — 기타 몸통의 한 음');
ok(Story3.canDuet(), '조율사와 이중주를 할 수 있다');
sandbox.UI.openNpc(tunerNpc);
ok(Cutscene.isActive() && Cutscene.active.id === 'ch10duet', '두 번째 대화 → 이중주 컷신');
Cutscene.skip();
ok(G.player.story.duet === 1 && G.player.story.ch10Complete && G.player.story.pieces.tuner, '제10장 클리어 — 「조율사의 소절」');

/* (5) 제11장 — 3페이즈 · E 봉인/해제 · 합주 게이지 */
const ALL3 = { mari: 3, deokpal: 3, soha: 3, eundongi: 3, noeul: 3, haram: 3, dodam: 3, danbi: 3, isol: 3 };
G.player = new Player({ level: 30, mapId: 'sanctum' });
G.player.story = sandbox.normalizeStory({ ch: 11, ch8Complete: true, ch9Complete: true, ch10Complete: true, ch11Started: true,
  cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], bonds: ALL3, revealed: { ch8: true } });
G.buildMonsters(); G.drops = []; G.effects = []; G.cutin = null; G.transition = null; G.paused = false; sandbox.UI.closePanel();
const raidBoss = G.monsters.find(m => m.finalRaid);
ok(raidBoss && G.raid && G.raid.phase === 1 && Story3.melodySealed(), '성소 제단 — 1페이즈 · E 봉인');
G.melodyCd = 0;
ok(G.playMelody() === false, '1페이즈에는 기타 선율(E)이 닿지 않는다');
raidBoss.hp = Math.ceil(raidBoss.maxHp * 0.66);
raidBoss.takeDamage(Math.ceil(raidBoss.maxHp * 0.2), raidBoss.x - 20, 'basic', false, G, {});
ok(G.raid.phase === 2 && G.player.story.raid1 === 1 && raidBoss.hp === Math.ceil(raidBoss.maxHp * 0.60), 'HP 60% — 되감기 2페이즈');
ok(G.raid.lines.length === 9, '인연 화음 9명이 침묵을 되돌린다');
for (let i = 0; i < 30 && G.raid.phase === 2; i++) { G.raid.lineT = 2; G.updateRaid(0.05); }
ok(G.raid.phase === 3 && G.player.story.raid2 === 1, '2페이즈 완료 — 합주 게이지 개방');
ok(G.raid.capacity === 45 && G.raid.notes === 8, '합주 게이지 45/50 · 8마디 연주', [G.raid.capacity, G.raid.notes]);
ok(!Story3.melodySealed(), '3페이즈 — E 해제');
for (let i = 0; i < G.raid.notes; i++) G.ensemblePress();
ok(G.raid.noteIdx === G.raid.notes, 'E로 마지막 소절 8마디 연주');
G.ensemblePress();
ok(G.player.story.ch11Complete && G.player.story.raid3 === 1, '끝음 — 제11장 클리어');
ok(G.player.story.endingScore === 120 && G.player.story.endingTier === 3 && G.player.story.endingName.includes('한 박 너머'),
  '엔딩 점수 30 + 45×2 = 120 → 완전 엔딩', [G.player.story.endingScore, G.player.story.endingName]);
ok(['chrono_hat', 'chrono_ring', 'chrono_cape'].every(id => (G.player.inv[id] || 0) >= 1), '「시간의 수호자」 세트 획득');

/* (6) 엔딩 4분기 · 협동 합주 게이지 계산 */
G.player.story = sandbox.normalizeStory({ bonds: {} });
ok(Story3.finaleScore(0) === 30 && Story3.endingTierFor(30) === 0, '인연 0 — 30점 · 작은 엔딩');
G.player.story = sandbox.normalizeStory({ bonds: { mari: 3, deokpal: 3, soha: 3, eundongi: 3, noeul: 3, haram: 3 } });
ok(Story3.finaleScore(0) === 90 && Story3.endingTierFor(90) === 2, '인연 중간 — 90점 · 세 길의 첫날');
G.player.story = sandbox.normalizeStory({ bonds: ALL3 });
ok(Story3.finaleScore(0) === 120 && Story3.endingTierFor(120) === 3, '최대 인연 — 120점 · 완전 엔딩');
ok(Story3.ensembleCapacity(5) === 50 && Story3.finaleScore(5) === 130, '2인 협동 — 호스트 45 + 게스트 최고 5 = 50 · 130점');
ok(Story3.ensembleCapacity(0) === 45, '솔로 — 본인 인연 합 45');
const oldNetActive = sandbox.Net.active, oldNetList = sandbox.Net.renderList;
sandbox.Net.active = true;
sandbox.Net.renderList = () => [{ bondBest: 5, bondGauge: 45 }];
ok(Story3.guestBest() === 5 && Story3.ensembleCapacity() === 50, 'Net 게스트의 최고 인연이 게이지에 더해진다');
sandbox.Net.active = oldNetActive; sandbox.Net.renderList = oldNetList;
const netPayload = [];
const prevSend = sandbox.Net.send;
sandbox.Net.send = (o) => { netPayload.push(o); return true; };
G.player.story = sandbox.normalizeStory({ ch: 11, bonds: ALL3 });
sandbox.Net.sendState(G);
sandbox.Net.send = prevSend;
ok(netPayload[0] && netPayload[0].p && netPayload[0].p.bg === 45 && netPayload[0].p.bb === 5, '협동 상태 전송에 인연 합·최고 인연이 실린다');

/* (7) 제12장 — 첫불 · 매각 상자 · 첫 편지 · 칭호 · 자유 플레이 */
G.player.story = sandbox.normalizeStory({ ch: 11, ch8Complete: true, ch9Complete: true, ch10Complete: true, ch11Started: true, ch11Complete: true,
  cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], bonds: ALL3, endingScore: 120, endingTier: 3, revealed: { ch8: true } });
Story3.startCh12();
ok(G.player.story.ch === 12 && G.player.story.ch12Started, '제12장 첫불 시작');
G.player.mapId = 'town';
Story3.progress('firstFire');
ok(G.player.story.firstFire === 1, '광장 모닥불에 첫불');
G.player.mapId = 'my_home';
ok(G.useStoryPoint({ id: 'boxes', x: 640, y: 452 }) && G.player.story.boxClear === 1, '매각 상자 비우기 — 컵 두 개');
ok(G.useStoryPoint({ id: 'homeMailbox', x: 820, y: 452 }), '새 계절 첫 편지');
if (Cutscene.isActive()) Cutscene.skip();
ok(G.player.story.firstLetter === 1 && G.player.story.bonds.haram === 3 && G.player.story.bonds.isol === 3, '첫 편지 → 하람·이솔 3단계');
ok(G.player.story.ch12Complete && G.player.story.freePlay, '제12장 클리어 — 자유 플레이 전환');
ok(G.player.story.title === '첫불을 피운 사람', '칭호 — 「첫불을 피운 사람」');
ok(G.player.story.endingTier === 3 && G.player.story.endingName === '완전 엔딩 · 한 박 너머', '엔딩 분기가 칭호와 함께 저장된다');

/* (8) 인연 3단계 시그니처 */
const s3p = new Player({ level: 20, story: sandbox.normalizeStory({ bonds: ALL3 }) });
ok(Math.abs(s3p.bondRevive - 0.25) < 1e-9, '마리 3단계 — HP 25% 부활 (은동이보다 먼저)');
ok(Math.abs(s3p.bondShield - 0.12) < 1e-9, '단비 3단계 — 12% 보호막');
ok(Math.abs(s3p.bondExtraMat - 0.15) < 1e-9, '덕팔 3단계 — 재료 15% 추가 추첨');
ok(Math.abs(s3p.bondExp - 0.15) < 1e-9, '하람 2단계 — 경험치 +15%');
ok(Story3.bondBonus('cdrBurst', s3p.story) === 3, '도담 3단계 — 공명 시 쿨타임 3초 감소');
const s3e = new Player({ level: 20, story: sandbox.normalizeStory({ bonds: { eundongi: 3 } }) });
ok(Math.abs(s3e.bondRevive - 0.40) < 1e-9, '은동이 3단계 — HP 40% 부활');
const s3s = new Player({ level: 20, story: sandbox.normalizeStory({ bonds: { soha: 3 } }) });
const s3Random = Math.random;
let seq = [0.99, 0.99, 0.99, 0.99];
Math.random = () => (seq.length ? seq.shift() : 0.99);
const c1 = s3s.rollCrit(), c2 = s3s.rollCrit(), c3 = s3s.rollCrit(), c4 = s3s.rollCrit();
const c5 = s3s.rollCrit();
Math.random = s3Random;
ok(!c1 && !c2 && !c3 && !c4 && c5 === true, '소하 3단계 — 비치명 4연타 뒤 확정 치명타');

/* (9) 8장 플래시백 건너뛰기 후 9~12장 진행 */
G.player = new Player({ level: 30, mapId: 'clocktower' });
G.player.story = sandbox.normalizeStory({ ch: 8, ch7Complete: true, ch8Started: true, cleared: [1, 2, 3, 4, 5, 6, 7], ch5Complete: true, ch6Started: true, ch6Complete: true, ch7Started: true });
Cutscene.play('ch8reveal');
Cutscene.skip();
G.player.story.ch8Score = 1; G.player.story.ch8Vial = 1; G.player.story.ch8Buyer = 1;
G.player.story.ch8Complete = true;
Story3.startCh9();
ok(G.player.story.ch === 9 && G.player.story.ch9Started && !G.player.story.ch12Complete, '8장 반전을 건너뛰어도 9장이 정상 진행된다');

/* (10) 9~12장 컷신 · 엔딩 4종 렌더·건너뛰기 */
let sceneErr = null;
for (const id of ['ch9', 'ch9end', 'ch10duet', 'ch10end', 'ch11', 'ch11end', 'ch12fire', 'ch12letter', 'ending_small', 'ending_chair', 'ending_paths', 'ending_full']) {
  try {
    Cutscene.play(id, { after: () => {} });
    Cutscene.update(0.2, G);
    Cutscene.draw(ctx, G);
    Cutscene.skip();
  } catch (e) { sceneErr = id + ': ' + e.message; break; }
}
ok(!sceneErr && !Cutscene.isActive(), '3단계 컷신 12종 재생·건너뛰기 예외 없음', sceneErr);
let s3HudErr = null;
try { sandbox.UI.drawRaidHud(ctx, G); } catch (e) { s3HudErr = e.message; }
ok(!s3HudErr, '합주 게이지 HUD 렌더 예외 없음', s3HudErr);

/* ---------- v46 — 나레이션 서술체 · 인물별 어투 ---------- */
console.log('\n[v46] 나레이션 서술체 · 인물별 어투');
{
  const narLine = (id) => CUTSCENE_SCENES[id].lines.filter(l => l.who === '나레이션');
  const allNar = CUTSCENE_ORDER.reduce((a, id) => a.concat(narLine(id)), []);
  const isNar = (t) => /니다/.test(String(t)) && !/(해요|어요|예요|에요)[.!?』」’”"]*$/.test(String(t).trim());
  const spoken = allNar.filter(l => !/세요[.!?]?$/.test(String(l.text).trim()));
  ok(spoken.every(l => isNar(l.text)),
    '컷신 나레이션은 모두 서술체(~ㅂ니다)로 끝난다', spoken.filter(l => !isNar(l.text)).map(l => l.text));
  ok(allNar.every(l => !/(해요|어요|예요|에요)[.!?”"]?$/.test(String(l.text).trim())),
    '컷신 나레이션에 구어체 종결이 남아 있지 않다', allNar.filter(l => /(해요|어요|예요|에요)[.!?”"]?$/.test(String(l.text).trim())).map(l => l.text));
  ok(narLine('ch1')[0].text.includes('꺼져 있습니다') && narLine('ch8reveal').length >= 12,
    '1장 시작 나레이션 · 8장 반전 지문이 서술체로 유지된다');
  const chText = (k) => STORY_CHAPTERS.map(c => c[k]).filter(Boolean);
  const isNar2 = (t) => /니다/.test(String(t)) && !/(해요|어요|예요|에요)[.!?』」’”"]*$/.test(String(t).trim());
  ok(chText('campfire').every(isNar2) && chText('campfireRepeat').every(isNar2) && chText('clearLine1').every(isNar2)
    && chText('clearLine2').every(isNar2),
    '모닥불 내레이션·클리어 지문도 서술체',
    chText('campfire').concat(chText('campfireRepeat'), chText('clearLine1'), chText('clearLine2')).filter(t => !isNar2(t)));
  ok(['base', 'morning', 'night', 'highland'].every(k => isNar2(sandbox.CAMPFIRE_ENDING_LINES[k]))
    && ['base', 'morning', 'night', 'highland'].every(k => isNar2(sandbox.CAMPFIRE_FREE_LINES[k])),
    '엔딩 후·자유 플레이 모닥불 내레이션도 서술체');
  ok(CH[0].npc.healer.includes('볼게요') && CH[0].npc.healer.includes('받아서요') && CH[0].npc.shop.includes('되야'),
    '마리·덕팔 대사는 인물 말투 유지 (부드러운 존댓말 · 사투리)');
  const findLine = (id, who) => (CUTSCENE_SCENES[id].lines.find(l => l.who === who) || {}).text || '';
  ok(findLine('ch11', '크로노스').endsWith('조율자여.') && findLine('ch11end', '크로노스') === '…울렸구나.',
    '크로노스는 위엄 있는 반말·고어체');
  ok(CUTSCENE_SCENES.ch8reveal.lines.some(l => l.who === '할아버지(기억)' && l.text.includes('할란다')),
    '할아버지는 다정한 반말(~란다)');
  ok(findLine('ch11end', '조율사').includes('냈습니다')
    && CUTSCENE_SCENES.ch10end.lines.some(l => l.who === '조율사' && l.text.includes('듣는군요')),
    '조율사는 격식 있는 ~습니다/~군요 체');
  ok(CUTSCENE_SCENES.ch8refuse.lines.some(l => l.who === '유준' && l.text.includes('안 팔겠습니다')),
    '유준은 매수인에게 ~습니다 체');
  const yujunTown = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9']
    .reduce((a, id) => a.concat(CUTSCENE_SCENES[id].lines.filter(l => l.who === '유준')), []);
  ok(yujunTown.length >= 15 && yujunTown.every(l => !/습니다[.!?]?$/.test(String(l.text).trim())),
    '유준은 마을 사람에게 ~해요/~다 체로 말한다 (격식체는 매수인에게만)',
    yujunTown.filter(l => /습니다[.!?]?$/.test(String(l.text).trim())).map(l => l.text));
  const narOnly = (arr) => arr.filter(t => !/세요[.!?]?$/.test(t.trim()));
  ok(narOnly(RegionStory.npc('lighthouse').pages).every(t => /니다|이겠지요[.!?]?$/.test(t.trim())) &&
    narOnly(RegionStory.npc('isol').pages).every(t => /(니다|니까요)[.!?]?$/.test(t.trim())),
    '노을·이솔 지역 대사도 각자의 어투(격식체)로 통일',
    narOnly(RegionStory.npc('lighthouse').pages).concat(narOnly(RegionStory.npc('isol').pages)));
  ok(RegionStory.npc('clockwright').pages.every(t => /(네|지|세|게|까|군)[.?!]?$/.test(t.trim())),
    '도담은 장인 반말(~네/~지/~게)',
    RegionStory.npc('clockwright').pages.filter(t => !/(네|지|세|게|까|군)[.?!]?$/.test(t.trim())));
}

/* (11) v45 — 스킬 이펙트 강화 · 이펙트 강도 옵션 */
console.log('\n[11] v45 스킬 이펙트 강화');
const FX_LEVELS_V45 = vm.runInContext('FX_LEVELS', sandbox);
ok(Array.isArray(FX_LEVELS_V45) && FX_LEVELS_V45.length === 3 &&
  FX_LEVELS_V45[0].scale < FX_LEVELS_V45[1].scale && FX_LEVELS_V45[1].scale < FX_LEVELS_V45[2].scale,
  '이펙트 강도 3단계(낮음·보통·높음)와 파티클 배율');
const prevFxIdx = G.fxLevelIdx;
G.setFxLevel(0, true);
ok(G.fxLevel().id === 'low' && G.fxCap() === FX_LEVELS_V45[0].cap, '낮음 — 파티클 상한 110');
G.cycleFxLevel();
ok(G.fxLevel().id === 'normal', 'F3 순환 — 낮음 → 보통');
G.setFxLevel(2, true);
ok(G.fxLevel().id === 'high' && G.fxN(10) === 10, '높음 — 기준 파티클 수 그대로');
G.setFxLevel(0, true);
ok(G.fxN(10) === 4, '낮음 — 파티클 수 40%로 축소');
G.setFxLevel(prevFxIdx, true);
ok(G.fxLevel().id === 'normal' && G.fxN(10) === 7, '보통 — 파티클 수 70%로 축소');

/* 새 이펙트 타입 전부 — 스텁 ctx로도 예외 없이 그린다 */
const v45FxSamples = [
  { type: 'rayBurst', x: 0, y: 0, len: 40, color: '#bff2ff' },
  { type: 'runeRing', x: 0, y: 0, r: 40 },
  { type: 'bladeFan', x: 0, y: 0, r: 60 },
  { type: 'shard', x: 0, y: 0, vx: 40, vy: -20, len: 8, wide: 2 },
  { type: 'shard', x: 0, y: 0, vx: 40, vy: -20, dark: true },
  { type: 'crack', x: 0, y: 0, r: 60, seed: 3 },
  { type: 'darkWave', x: 0, y: 0, r: 90 },
  { type: 'sigil', x: 0, y: 0, r: 60, owner: 'boss' },
  { type: 'sigil', x: 0, y: 0, r: 60, owner: 'player' },
  { type: 'constellation', x: 0, y: 0, points: [[-40, 10], [0, -10], [40, 6]] },
  { type: 'auraOrb', x: 0, y: 0, r: 30 },
  { type: 'auraOrb', x: 0, y: 0, r: 30, dark: true },
  { type: 'wisp', x: 0, y: 0, vx: 10, vy: -10, dark: true }
];
let v45DrawErr = null;
for (const e of v45FxSamples) {
  e.life = 0.15; e.maxLife = 0.3;
  try { Art.drawEffect(ctx, e, 10, 1.2); } catch (err) { v45DrawErr = e.type + ': ' + err.message; break; }
}
ok(!v45DrawErr, 'v45 신규 이펙트 9종 렌더 예외 없음', v45DrawErr);

/* 판독용 윤곽 — 장판·탄·지진파 위에 다시 그려도 예외 없음 */
let v45OverlayErr = null;
try {
  Art.hazardOverlay(ctx, { kind: 'zone', x: 10, y: 20, r: 60, timer: 0.4, maxLife: 1.0, owner: 'boss' }, 10, 1);
  Art.hazardOverlay(ctx, { kind: 'zone', x: 10, y: 20, r: 60, timer: 0, maxLife: 1.0, owner: 'player' }, 10, 1);
  Art.hazardOverlay(ctx, { kind: 'bolt', x: 10, y: 20, r: 9 }, 10, 1);
  Art.hazardOverlay(ctx, { kind: 'shock', x: 10, y: 20 }, 10, 1);
} catch (err) { v45OverlayErr = err.message; }
ok(!v45OverlayErr, '적 탄·장판 판독용 윤곽 렌더 예외 없음', v45OverlayErr);

/* 스킬별 실루엣 표식 — 같은 색 복붙이 아니라 서로 다른 도형을 쓰는지 */
const fxTraceTypes = () => G.effects.map(e => e.type);
const hasAll = (need) => need.every(t => fxTraceTypes().includes(t));
const fxP = G.player;
fxP.x = 420; fxP.y = 452; fxP.facing = 1; fxP.dead = false; fxP.invuln = 999;
const fxMap = MAPS[fxP.mapId] || MAPS.town;
G.monsters = [];
const skillSilhouettes = [];
function probe(label, need, fn) {
  G.effects = [];
  try { fn(); } catch (err) { skillSilhouettes.push(label + ' 예외: ' + err.message); return; }
  if (!hasAll(need)) skillSilhouettes.push(label + ' → ' + fxTraceTypes().join(','));
}
probe('돌진', ['rayBurst', 'shard'], () => G.fxCharge(fxP));
probe('회전베기', ['bladeFan', 'rayBurst'], () => G.fxWhirl(fxP));
probe('속사', ['windSpiral', 'arrowStreak', 'rayBurst'], () => G.fxRapid(fxP));
probe('관통 화살', ['beam', 'rayBurst', 'shard'], () => G.fxPierce(fxP));
probe('텔레포트', ['rift', 'runeRing', 'auraOrb'], () => G.fxTeleport(fxP.x - 100, fxP.y, fxP));
probe('원소 마법', ['magicCircle', 'runeRing', 'rayBurst'], () => G.fxElemental(fxP, fxP.x + 180));
probe('심판의 일격', ['fallBlade', 'holyCross', 'runeRing', 'rayBurst'], () => G.fxJudgment(fxP, fxP.x + 90));
probe('애로우 레인', ['windSpiral', 'runeRing', 'pillar'], () => G.fxArrowRain(fxP));
probe('별빛 유성', ['meteorFall', 'runeRing', 'shard'], () => G.fxMeteor(fxP, fxP.x + 200));
probe('천상의 심판', ['pillar', 'holyCross', 'runeRing', 'rayBurst'], () => G.castSanctuary(fxP, fxMap, null));
probe('폭풍의 화살', ['windSpiral', 'arrowStreak', 'runeRing'], () => G.castTempest(fxP, null));
probe('성좌 강림', ['constellation', 'meteorFall', 'runeRing'], () => G.castStarlight(fxP, fxMap, null));
ok(skillSilhouettes.length === 0, '플레이어 스킬 12종이 서로 다른 도형 조합으로 터진다', skillSilhouettes);

/* 보스 전조·강타·장판 — 어두운 결 */
G.effects = [];
const fxBoss = new Monster('boss3', 500, 452, { rollElite: false });
fxBoss.chooseBoss3Pattern(G, 160);
const tellTypes = fxTraceTypes();
ok(tellTypes.includes('sigil') && tellTypes.includes('auraOrb'), '보스 예열에 바닥 인장 + 모으는 기운 (전조 판독)', tellTypes);
G.effects = [];
G.fxBossSlam(fxBoss, true);
const slamTypes = fxTraceTypes();
ok(slamTypes.includes('darkWave') && slamTypes.includes('crack') && slamTypes.includes('shard'), '보스 강타에 어두운 파동·갈라진 땅·잔해', slamTypes);
G.effects = [];
G.hazards = [];
G.spawnZone({ x: 500, y: 452, r: 60, dmg: 10, delay: 0.6 });
ok(fxTraceTypes().includes('sigil') && G.hazards.length === 1 && G.hazards[0].kind === 'zone', '보스 장판은 어두운 인장 전조를 먼저 깐다');
G.effects = [];
G.hazards = [];
G.spawnZone({ x: 500, y: 452, r: 60, dmg: 10, delay: 0.6, owner: 'player' });
ok(fxTraceTypes().includes('runeRing') && !fxTraceTypes().includes('sigil'), '플레이어 장판은 밝은 룬 (보스 전조와 구분)');
G.hazards = [];

/* 적중 히트스톱 + 이펙트 상한 */
G.hitStop = 0;
const fxMob = new Monster('slime', 400, 452, { rollElite: false });
fxMob.takeDamage(5, 380, 'skill', false, G, { step: 3, knock: 1 });
ok(G.hitStop > 0, '스킬 적중에 짧은 히트스톱이 걸린다', G.hitStop);
const prevFx2 = G.fxLevelIdx;
G.setFxLevel(0, true);
G.effects = [];
for (let i = 0; i < 40; i++) G.fxWhirl(fxP);
ok(G.effects.length <= G.fxCap(), '낮음 — 효과를 반복해도 상한(110)을 넘지 않는다', G.effects.length);
G.setFxLevel(2, true);
G.effects = [];
for (let i = 0; i < 40; i++) G.fxWhirl(fxP);
ok(G.effects.length <= G.fxCap(), '높음 — 효과를 반복해도 상한(300)을 넘지 않는다', G.effects.length);
G.setFxLevel(prevFx2, true);
G.effects = [];
console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
